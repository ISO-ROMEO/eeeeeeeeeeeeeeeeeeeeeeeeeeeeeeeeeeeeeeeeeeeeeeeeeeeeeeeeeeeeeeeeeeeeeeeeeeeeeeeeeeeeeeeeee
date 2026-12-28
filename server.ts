import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { Readable } from 'node:stream';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

const execFileAsync = promisify(execFile);

dotenv.config();

const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'FareedHusseinQuran/2.0.0' } },
    })
  : null;

type UploadCategory = 'recitations' | 'adhan' | 'reels' | 'images';

interface FirebasePublicConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

const UPLOADS_ROOT = path.resolve(process.cwd(), 'public', 'uploads');
const BUNDLED_AUDIO_ROOT = path.resolve(process.cwd(), 'public', 'audio');

const ALLOWED_CATEGORIES: Record<UploadCategory, { exts: Set<string>; mimeFallback: string }> = {
  recitations: {
    exts: new Set(['.mp3', '.m4a', '.ogg', '.opus', '.wav', '.aac', '.webm']),
    mimeFallback: 'audio/mpeg',
  },
  adhan: {
    exts: new Set(['.mp3', '.m4a', '.ogg', '.opus', '.wav', '.aac', '.webm']),
    mimeFallback: 'audio/mpeg',
  },
  reels: {
    exts: new Set(['.mp4', '.webm', '.mov', '.m4v', '.jpg', '.jpeg', '.png', '.webp']),
    mimeFallback: 'video/mp4',
  },
  images: {
    exts: new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']),
    mimeFallback: 'image/webp',
  },
};

const EXT_TO_MIME: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.wav': 'audio/wav',
  '.webm': 'audio/webm',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

const BOOTSTRAP_OWNER_EMAIL = 'iso84268e@gmail.com';
const BOOTSTRAP_READER_EMAIL = 'fareedhosiensinger@gmail.com';

function loadFirebaseConfig(): FirebasePublicConfig | null {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as Partial<FirebasePublicConfig>;
    if (parsed.projectId && parsed.apiKey) {
      return {
        projectId: parsed.projectId,
        apiKey: parsed.apiKey,
        firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
      };
    }
  } catch {
    // Missing config file
  }
  return null;
}

const firebaseConfig = loadFirebaseConfig();

function isValidCategory(value: string): value is UploadCategory {
  return Object.prototype.hasOwnProperty.call(ALLOWED_CATEGORIES, value);
}

function sanitizeFileName(raw: string, category: UploadCategory): { safeName: string; ext: string } | null {
  const base = path.basename(String(raw || '').trim());
  const rawExt = path.extname(base).toLowerCase();
  if (!ALLOWED_CATEGORIES[category].exts.has(rawExt)) {
    return null;
  }
  const stem = base
    .slice(0, Math.max(0, base.length - rawExt.length))
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  const finalStem = stem || category;
  const suffix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  return {
    safeName: `${finalStem}-${suffix}${rawExt}`,
    ext: rawExt,
  };
}

function resolveSafeFilePath(category: UploadCategory, filename: string): string | null {
  const cleanName = path.basename(String(filename || '').trim());
  if (!cleanName || cleanName !== filename || !/^[a-zA-Z0-9._-]+$/.test(cleanName)) {
    return null;
  }
  const categoryDir = path.resolve(UPLOADS_ROOT, category);
  const resolved = path.resolve(categoryDir, cleanName);
  if (!resolved.startsWith(categoryDir + path.sep)) {
    return null;
  }
  return resolved;
}

function setMediaHeaders(res: Response, filePath: string): void {
  const ext = path.extname(filePath).toLowerCase();
  const mime = EXT_TO_MIME[ext];
  if (mime) {
    res.setHeader('Content-Type', mime);
  }
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

async function verifyAdminCaller(req: Request): Promise<{ ok: true; uid: string; email: string } | { ok: false; status: number; message: string }> {
  const authHeader = String(req.headers.authorization || '');
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!idToken) {
    return { ok: false, status: 401, message: 'يجب تسجيل الدخول بحساب المالك أو القارئ لإدارة الملفات الصوتية.' };
  }
  if (!firebaseConfig) {
    return { ok: false, status: 500, message: 'إعدادات التحقق من الحساب غير متوفرة على الخادم.' };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(8000),
      }
    );
    if (!lookupRes.ok) {
      return { ok: false, status: 401, message: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول.' };
    }
    const lookupData = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = lookupData.users?.[0];
    const uid = user?.localId;
    const email = (user?.email || '').toLowerCase();
    const emailVerified = Boolean(user?.emailVerified);
    if (!uid) {
      return { ok: false, status: 401, message: 'تعذر التحقق من هوية المستخدم.' };
    }

    if (emailVerified && (email === BOOTSTRAP_OWNER_EMAIL || email === BOOTSTRAP_READER_EMAIL)) {
      return { ok: true, uid, email };
    }

    const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
    const roleRes = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${dbId}/documents/roles/${encodeURIComponent(uid)}`,
      {
        headers: { Authorization: `Bearer ${idToken}` },
        signal: AbortSignal.timeout(8000),
      }
    );
    if (roleRes.ok) {
      const roleDoc = (await roleRes.json()) as {
        fields?: { role?: { stringValue?: string } };
      };
      const role = roleDoc.fields?.role?.stringValue;
      if (role === 'owner' || role === 'reader') {
        return { ok: true, uid, email };
      }
    }

    return { ok: false, status: 403, message: 'الرفع والتعديل والحذف متاح فقط من لوحة الإدارة (المالك أو القارئ).' };
  } catch (err) {
    console.error('Admin verification error:', err);
    return { ok: false, status: 502, message: 'تعذر التحقق من الصلاحيات مؤقتاً.' };
  }
}

let recitationsVersionCache: {
  expiresAt: number;
  data: {
    version: number;
    count: number;
    files: Array<{ name: string; url: string; size: number; updatedAt: number }>;
  };
} | null = null;

function invalidateRecitationsVersionCache(): void {
  recitationsVersionCache = null;
}

async function scanRecitationsVersion(): Promise<{
  version: number;
  count: number;
  files: Array<{ name: string; url: string; size: number; updatedAt: number }>;
}> {
  if (recitationsVersionCache && Date.now() < recitationsVersionCache.expiresAt) {
    return recitationsVersionCache.data;
  }
  const dir = path.resolve(UPLOADS_ROOT, 'recitations');
  try {
    await fsp.mkdir(dir, { recursive: true });
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    const files: Array<{ name: string; url: string; size: number; updatedAt: number }> = [];
    let latestMs = 0;

    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!ALLOWED_CATEGORIES.recitations.exts.has(ext)) continue;
      const fullPath = path.join(dir, entry.name);
      const stat = await fsp.stat(fullPath);
      const updatedAt = Math.round(stat.mtimeMs);
      if (updatedAt > latestMs) latestMs = updatedAt;
      files.push({
        name: entry.name,
        url: `/uploads/recitations/${encodeURIComponent(entry.name)}`,
        size: stat.size,
        updatedAt,
      });
    }

    files.sort((a, b) => b.updatedAt - a.updatedAt);
    const data = {
      version: latestMs,
      count: files.length,
      files,
    };
    recitationsVersionCache = { data, expiresAt: Date.now() + 2000 };
    return data;
  } catch {
    return { version: 0, count: 0, files: [] };
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  await Promise.all(
    (Object.keys(ALLOWED_CATEGORIES) as UploadCategory[]).map((cat) =>
      fsp.mkdir(path.resolve(UPLOADS_ROOT, cat), { recursive: true }).catch(() => {})
    )
  );

  // Baseline security headers & scoped CORS for public media vs authenticated admin endpoints
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), payment=(), usb=()');

    const isAdminMutation =
      req.path.startsWith('/api/media/') || req.path.startsWith('/api/alignment/');
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/audio/')) {
      const origin = String(req.headers.origin || '');
      const isTrustedNativeOrigin =
        origin === 'capacitor://localhost' ||
        origin === 'ionic://localhost' ||
        origin === 'http://localhost' ||
        origin === 'https://localhost' ||
        origin === 'tauri://localhost' ||
        /^https?:\/\/localhost(?::\d+)?$/.test(origin) ||
        /^https?:\/\/127\.0\.0\.1(?::\d+)?$/.test(origin);

      if (isAdminMutation) {
        const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
        const sameOrigin = origin && host && (origin === `https://${host}` || origin === `http://${host}`);
        if (sameOrigin || isTrustedNativeOrigin) {
          res.setHeader('Access-Control-Allow-Origin', origin);
          res.setHeader('Vary', 'Origin');
        }
      } else {
        res.setHeader('Access-Control-Allow-Origin', '*');
      }
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-File-Name, Range');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Accept-Ranges, Content-Length');
      if (req.method === 'OPTIONS') {
        return res.status(204).end();
      }
    }
    return next();
  });

  // Serve uploaded media with explicit audio/video MIME headers & Range 206 support
  app.use(
    '/uploads',
    express.static(UPLOADS_ROOT, {
      acceptRanges: true,
      maxAge: '1h',
      setHeaders: (res, filePath) => {
        setMediaHeaders(res, filePath);
      },
    })
  );

  // Ensure bundled audio always has explicit Range + MIME headers
  app.use(
    '/audio',
    express.static(BUNDLED_AUDIO_ROOT, {
      acceptRanges: true,
      maxAge: '7d',
      setHeaders: (res, filePath) => {
        setMediaHeaders(res, filePath);
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      directUpload: true,
      alignmentConfigured: Boolean(process.env.ALIGNMENT_SERVICE_URL || process.env.GEMINI_API_KEY),
      geminiAlignmentConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  /**
   * Lightweight 5-second update checker endpoint (zero Firestore read cost).
   * Clients poll this when online to detect newly uploaded local recitations immediately.
   */
  app.get('/api/recitations/version', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const info = await scanRecitationsVersion();
    res.json(info);
  });

  /**
   * Streams a publicly shared Google Drive audio file with proper audio MIME type,
   * CORS headers, and HTTP Range (206 Partial Content) support so HTML5 <audio>
   * and offline fetch caching work seamlessly across all browsers and WebViews.
   */
  app.get('/api/gdrive/stream/:fileId', async (req, res) => {
    const fileId = String(req.params.fileId || '').trim();
    const requestedKindRaw = String(req.query.kind || '').trim().toLowerCase();
    const secFetchDest = String(req.headers['sec-fetch-dest'] || '').trim().toLowerCase();
    const requestedKind =
      requestedKindRaw === 'video' || secFetchDest === 'video'
        ? 'video'
        : requestedKindRaw === 'image' || secFetchDest === 'image'
          ? 'image'
          : 'audio';
    if (!/^[a-zA-Z0-9_-]{10,120}$/.test(fileId)) {
      return res.status(400).json({ error: 'معرّف الملف غير صالح.' });
    }

    const candidates = [
      `https://drive.usercontent.google.com/download?id=${encodeURIComponent(fileId)}&export=download&confirm=t`,
      `https://drive.google.com/uc?export=download&confirm=t&id=${encodeURIComponent(fileId)}`,
    ];

    const VIDEO_CHUNK_BYTES = 1536 * 1024; // 1.5 MB partial-content chunks for instant Mishkat streaming
    const rawRangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : '';
    let effectiveRange = rawRangeHeader;
    if (requestedKind === 'video') {
      const m = rawRangeHeader.match(/^bytes=(\d+)-(\d*)$/i);
      if (m) {
        const start = Number(m[1]);
        if (Number.isFinite(start) && start >= 0) {
          const reqEnd = m[2] ? Number(m[2]) : start + VIDEO_CHUNK_BYTES - 1;
          const clampedEnd = Math.min(
            Number.isFinite(reqEnd) && reqEnd >= start ? reqEnd : start + VIDEO_CHUNK_BYTES - 1,
            start + VIDEO_CHUNK_BYTES - 1
          );
          effectiveRange = `bytes=${start}-${clampedEnd}`;
        }
      } else {
        effectiveRange = `bytes=0-${VIDEO_CHUNK_BYTES - 1}`;
      }
    }
    const upstreamHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (compatible; FareedHusseinQuran/2.0.0)',
    };
    if (effectiveRange) {
      upstreamHeaders.Range = effectiveRange;
    }

    try {
      let upstream: globalThis.Response | null = null;
      let lastStatus = 502;

      for (const candidateUrl of candidates) {
        const resp = await fetch(candidateUrl, {
          method: 'GET',
          headers: upstreamHeaders,
          redirect: 'follow',
          signal: AbortSignal.timeout(15000),
        });
        lastStatus = resp.status;
        if (!resp.ok && resp.status !== 206) {
          continue;
        }
        const ctype = (resp.headers.get('content-type') || '').toLowerCase();
        if (ctype.includes('text/html')) {
          // Try extracting confirmation link from large-file interstitial (strictly allowlisted hosts)
          const html = await resp.text();
          let confirmUrl: URL | null = null;
          const actionMatch = html.match(/action=["'](https:\/\/drive\.usercontent\.google\.com\/download[^"']*)["']/i);
          if (actionMatch?.[1]) {
            try {
              const parsed = new URL(actionMatch[1].replace(/&amp;/g, '&'));
              if (parsed.protocol === 'https:' && parsed.hostname === 'drive.usercontent.google.com') {
                confirmUrl = parsed;
              }
            } catch {
              confirmUrl = null;
            }
          }
          if (confirmUrl) {
            const inputRe = /<input[^>]+name="([^"]+)"[^>]+value="([^"]*)"/gi;
            let m: RegExpExecArray | null;
            while ((m = inputRe.exec(html)) !== null) {
              confirmUrl.searchParams.set(m[1], m[2]);
            }
          } else {
            const linkMatch =
              html.match(/id=["']uc-download-link["'][^>]+href=["']([^"']+)["']/i) ||
              html.match(/href=["']([^"']*confirm=[^"']+)["']/i);
            if (linkMatch?.[1]) {
              try {
                const rawHref = linkMatch[1].replace(/&amp;/g, '&');
                const parsed = rawHref.startsWith('/')
                  ? new URL(rawHref, 'https://drive.google.com')
                  : new URL(rawHref);
                if (
                  parsed.protocol === 'https:' &&
                  (parsed.hostname === 'drive.usercontent.google.com' || parsed.hostname === 'drive.google.com')
                ) {
                  confirmUrl = parsed;
                }
              } catch {
                confirmUrl = null;
              }
            }
          }

          if (confirmUrl) {
            const confirmHeaders: Record<string, string> = { ...upstreamHeaders };
            // Forward upstream interstitial cookies ONLY back to the allowlisted Drive host (never to client)
            const setCookies =
              typeof (resp.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie === 'function'
                ? (resp.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
                : [];
            if (setCookies.length > 0) {
              confirmHeaders.Cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
            } else {
              const singleCookie = resp.headers.get('set-cookie');
              if (singleCookie) {
                confirmHeaders.Cookie = singleCookie.split(';')[0];
              }
            }
            const confirmed = await fetch(confirmUrl.toString(), {
              method: 'GET',
              headers: confirmHeaders,
              redirect: 'follow',
              signal: AbortSignal.timeout(15000),
            });
            const confType = (confirmed.headers.get('content-type') || '').toLowerCase();
            if ((confirmed.ok || confirmed.status === 206) && !confType.includes('text/html')) {
              upstream = confirmed;
              break;
            }
          }
          continue;
        }
        upstream = resp;
        break;
      }

      if (!upstream || !upstream.body) {
        return res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 502).json({
          error: 'تعذّر جلب الملف حاليًا. تأكد من أن المشاركة مضبوطة على «أي شخص لديه الرابط».',
        });
      }

      const ALLOWED_IMAGE_MIMES = new Set([
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/avif',
        'image/gif',
      ]);
      const ALLOWED_AUDIO_MIMES = new Set([
        'audio/mpeg',
        'audio/mp3',
        'audio/mp4',
        'audio/x-m4a',
        'audio/m4a',
        'audio/ogg',
        'audio/opus',
        'audio/wav',
        'audio/x-wav',
        'audio/aac',
        'audio/webm',
        'audio/flac',
      ]);
      const ALLOWED_VIDEO_MIMES = new Set([
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/x-m4v',
        'video/ogg',
        'video/3gpp',
        'video/3gpp2',
        'video/mpeg',
        'video/mp2t',
        'video/x-matroska',
        'video/x-msvideo',
        'video/avi',
      ]);

      const rawType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (rawType === 'image/svg+xml' || rawType === 'text/html' || rawType === 'application/xhtml+xml') {
        try {
          await upstream.body.cancel();
        } catch {
          // ignore
        }
        return res.status(415).json({ error: 'نوع الملف غير مدعوم للبث المباشر.' });
      }

      let mediaMime = '';
      if (ALLOWED_VIDEO_MIMES.has(rawType)) {
        mediaMime =
          rawType === 'video/x-m4v' || rawType === 'video/mp4'
            ? 'video/mp4'
            : rawType === 'video/avi' || rawType === 'video/x-msvideo'
              ? 'video/mp4'
              : rawType;
      } else if (ALLOWED_IMAGE_MIMES.has(rawType)) {
        mediaMime = rawType === 'image/jpg' ? 'image/jpeg' : rawType;
      } else if (ALLOWED_AUDIO_MIMES.has(rawType)) {
        if (rawType === 'audio/mp3') mediaMime = 'audio/mpeg';
        else if (rawType === 'audio/x-m4a' || rawType === 'audio/m4a') mediaMime = 'audio/mp4';
        else if (rawType === 'audio/x-wav') mediaMime = 'audio/wav';
        else mediaMime = rawType;
      } else if (!rawType || rawType === 'application/octet-stream') {
        const disp = upstream.headers.get('content-disposition') || '';
        if (/\.svgz?|\.html?|\.xhtml|\.js|\.mjs/i.test(disp)) {
          try {
            await upstream.body.cancel();
          } catch {
            // ignore
          }
          return res.status(415).json({ error: 'نوع الملف غير مدعوم للبث المباشر.' });
        }
        if (/\.mp4|\.m4v/i.test(disp)) mediaMime = 'video/mp4';
        else if (/\.mov/i.test(disp)) mediaMime = 'video/quicktime';
        else if (/\.3gp2?/i.test(disp)) mediaMime = 'video/3gpp';
        else if (/\.mkv/i.test(disp)) mediaMime = 'video/x-matroska';
        else if (/\.m4a/i.test(disp)) mediaMime = 'audio/mp4';
        else if (/\.ogg|\.opus/i.test(disp)) mediaMime = 'audio/ogg';
        else if (/\.wav/i.test(disp)) mediaMime = 'audio/wav';
        else if (/\.aac/i.test(disp)) mediaMime = 'audio/aac';
        else if (/\.webm/i.test(disp)) mediaMime = requestedKind === 'audio' ? 'audio/webm' : 'video/webm';
        else if (/\.png/i.test(disp)) mediaMime = 'image/png';
        else if (/\.webp/i.test(disp)) mediaMime = 'image/webp';
        else if (/\.avif/i.test(disp)) mediaMime = 'image/avif';
        else if (/\.jpe?g/i.test(disp)) mediaMime = 'image/jpeg';
        else if (requestedKind === 'video') mediaMime = 'video/mp4';
        else if (requestedKind === 'image') mediaMime = 'image/jpeg';
        else mediaMime = 'audio/mpeg';
      } else {
        try {
          await upstream.body.cancel();
        } catch {
          // ignore
        }
        return res.status(415).json({ error: 'نوع الملف غير مدعوم للبث المباشر.' });
      }

      res.status(upstream.status === 206 ? 206 : 200);
      res.setHeader('Content-Type', mediaMime);
      res.setHeader('Accept-Ranges', 'bytes');
      // NEVER persist Mishkat video chunks locally on client/proxy cache to save user device storage.
      if (requestedKind === 'video' || mediaMime.startsWith('video/')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, no-transform');
        res.setHeader('Pragma', 'no-cache');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');

      const contentLength = upstream.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      const contentRange = upstream.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);

      const nodeStream = Readable.fromWeb(upstream.body as import('node:stream/web').ReadableStream);
      const cleanup = () => {
        if (!nodeStream.destroyed) nodeStream.destroy();
      };
      req.on('close', cleanup);
      res.on('close', cleanup);
      nodeStream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      nodeStream.pipe(res);
    } catch (err) {
      console.error('Google Drive stream proxy error:', err);
      if (!res.headersSent) {
        return res.status(502).json({ error: 'تعذّر بث الملف حاليًا. حاول مرة أخرى.' });
      }
      res.end();
    }
  });

  /**
   * Direct server media upload (replaces Firebase Storage completely).
   * Restricted to verified Owner / Reader accounts matching firestore.rules.
   */
  const MAX_SERVER_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB streamed directly to disk (zero RAM buffer)

  app.post('/api/media/upload', async (req, res) => {
    const auth = await verifyAdminCaller(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.message });
    }

    const categoryRaw = String(req.query.category || '').trim();
    if (!isValidCategory(categoryRaw)) {
      return res.status(400).json({ error: 'تصنيف الملف غير صالح.' });
    }

    const originalName = String(req.query.filename || req.headers['x-file-name'] || '').trim();
    const sanitized = sanitizeFileName(originalName, categoryRaw);
    if (!sanitized) {
      return res.status(400).json({
        error: 'صيغة الملف غير مدعومة لهذا القسم.',
      });
    }

    const declaredLength = Number(req.headers['content-length'] || 0);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_SERVER_UPLOAD_BYTES) {
      return res.status(413).json({
        error:
          'حجم الملف يتجاوز الحد الأقصى للخادم (500 ميجابايت). استخدم التخزين السحابي لرفع الملفات حتى ٢ جيجابايت.',
      });
    }

    const categoryDir = path.resolve(UPLOADS_ROOT, categoryRaw);
    const targetPath = path.resolve(categoryDir, sanitized.safeName);
    if (!targetPath.startsWith(categoryDir + path.sep)) {
      return res.status(400).json({ error: 'مسار الملف غير آمن.' });
    }

    const tmpPath = `${targetPath}.tmp`;
    try {
      await fsp.mkdir(categoryDir, { recursive: true });
      const hash = crypto.createHash('sha256');
      let totalBytes = 0;
      let tooLarge = false;

      await new Promise<void>((resolve, reject) => {
        const ws = fs.createWriteStream(tmpPath);
        let settled = false;
        const fail = (err: Error) => {
          if (settled) return;
          settled = true;
          ws.destroy();
          reject(err);
        };

        req.on('data', (chunk: Buffer) => {
          totalBytes += chunk.length;
          if (totalBytes > MAX_SERVER_UPLOAD_BYTES) {
            tooLarge = true;
            req.unpipe(ws);
            fail(new Error('FILE_TOO_LARGE'));
            req.resume();
            return;
          }
          hash.update(chunk);
        });
        req.on('aborted', () => fail(new Error('UPLOAD_ABORTED')));
        req.on('error', fail);
        ws.on('error', fail);
        ws.on('finish', () => {
          if (!settled) {
            settled = true;
            resolve();
          }
        });

        req.pipe(ws);
      });

      if (tooLarge) {
        await fsp.unlink(tmpPath).catch(() => {});
        return res.status(413).json({
          error:
            'حجم الملف يتجاوز الحد الأقصى للخادم (500 ميجابايت). استخدم التخزين السحابي لرفع الملفات حتى ٢ جيجابايت.',
        });
      }

      if (totalBytes === 0) {
        await fsp.unlink(tmpPath).catch(() => {});
        return res.status(400).json({ error: 'الملف فارغ، يرجى اختيار ملف صالح.' });
      }

      // Best-effort maximum-efficiency media optimization using ffmpeg (keeps original if compression is not smaller)
      let finalPath = targetPath;
      let finalExt = sanitized.ext;
      let finalName = sanitized.safeName;
      let finalSize = totalBytes;
      let compressed = false;

      if (totalBytes > 64 * 1024) {
        const optBase = path.basename(targetPath, sanitized.ext);
        let optPath = '';
        let optExt = '';
        let ffmpegArgs: string[] | null = null;

        if (categoryRaw === 'recitations' || categoryRaw === 'adhan') {
          optExt = '.m4a';
          optPath = path.join(categoryDir, `${optBase}-opt${optExt}`);
          // Crystal-clear voice-optimized AAC 56k mono + faststart for low bandwidth & tiny offline storage
          ffmpegArgs = [
            '-y', '-loglevel', 'error', '-i', tmpPath,
            '-vn', '-ac', '1', '-ar', '32000', '-c:a', 'aac', '-b:a', '56k',
            '-movflags', '+faststart', optPath,
          ];
        } else if (categoryRaw === 'reels') {
          optExt = '.mp4';
          optPath = path.join(categoryDir, `${optBase}-opt${optExt}`);
          // Faststart moov atom at front + H.264 720p max + compact AAC audio for smooth chunked streaming
          ffmpegArgs = [
            '-y', '-loglevel', 'error', '-i', tmpPath,
            '-vf', "scale='min(720,iw)':-2",
            '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '28', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-ac', '1', '-b:a', '56k',
            '-movflags', '+faststart', optPath,
          ];
        } else if (categoryRaw === 'images') {
          optExt = '.webp';
          optPath = path.join(categoryDir, `${optBase}-opt${optExt}`);
          ffmpegArgs = [
            '-y', '-loglevel', 'error', '-i', tmpPath,
            '-vf', "scale='min(1280,iw)':-1:flags=lanczos",
            '-quality', '76', '-compression_level', '6', optPath,
          ];
        }

        if (ffmpegArgs && optPath) {
          try {
            await execFileAsync('ffmpeg', ffmpegArgs, { timeout: 120000 });
            const st = await fsp.stat(optPath);
            if (st.size > 512 && st.size < totalBytes) {
              const destName = `${optBase}${optExt}`;
              finalPath = path.join(categoryDir, destName);
              finalName = destName;
              finalExt = optExt;
              finalSize = st.size;
              await fsp.rename(optPath, finalPath);
              await fsp.unlink(tmpPath).catch(() => {});
              compressed = true;
            } else {
              await fsp.unlink(optPath).catch(() => {});
            }
          } catch {
            await fsp.unlink(optPath).catch(() => {});
          }
        }
      }

      if (!compressed) {
        await fsp.rename(tmpPath, targetPath);
      }
      if (categoryRaw === 'recitations') {
        invalidateRecitationsVersionCache();
      }

      const sha256 = compressed
        ? crypto.createHash('sha256').update(await fsp.readFile(finalPath)).digest('hex')
        : hash.digest('hex');
      const mime = EXT_TO_MIME[finalExt] || ALLOWED_CATEGORIES[categoryRaw].mimeFallback;

      return res.status(201).json({
        url: `/uploads/${categoryRaw}/${encodeURIComponent(finalName)}`,
        path: `uploads/${categoryRaw}/${finalName}`,
        filename: finalName,
        size: finalSize,
        originalSize: totalBytes,
        compressed,
        contentType: mime,
        sha256,
      });
    } catch (err) {
      await fsp.unlink(tmpPath).catch(() => {});
      if (err instanceof Error && err.message === 'FILE_TOO_LARGE') {
        return res.status(413).json({
          error:
            'حجم الملف يتجاوز الحد الأقصى للخادم (500 ميجابايت). استخدم التخزين السحابي لرفع الملفات حتى ٢ جيجابايت.',
        });
      }
      if (err instanceof Error && err.message === 'UPLOAD_ABORTED') {
        return res.status(499).json({ error: 'تم إلغاء رفع الملف قبل اكتماله.' });
      }
      console.error('Direct upload write error:', err);
      return res.status(500).json({ error: 'تعذر حفظ الملف على الخادم.' });
    }
  });

  /**
   * Direct media delete endpoint (Owner / Reader only).
   */
  app.delete('/api/media/:category/:filename', async (req, res) => {
    const auth = await verifyAdminCaller(req);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.message });
    }

    const categoryRaw = String(req.params.category || '').trim();
    const filenameRaw = String(req.params.filename || '').trim();
    if (!isValidCategory(categoryRaw)) {
      return res.status(400).json({ error: 'تصنيف الملف غير صالح.' });
    }

    const safePath = resolveSafeFilePath(categoryRaw, filenameRaw);
    if (!safePath) {
      return res.status(400).json({ error: 'اسم الملف غير صالح.' });
    }

    try {
      await fsp.unlink(safePath);
      if (categoryRaw === 'recitations') {
        invalidateRecitationsVersionCache();
      }
      return res.json({ deleted: true });
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'ENOENT') {
        return res.json({ deleted: false, missing: true });
      }
      console.error('Direct delete error:', err);
      return res.status(500).json({ error: 'تعذر حذف الملف من الخادم.' });
    }
  });

  app.use(express.json({ limit: '50mb' }));

  /**
   * Resolves a local recitation audio file safely inside /uploads or /audio (no path traversal or SSRF).
   */
  async function loadLocalAudioForAlignment(
    audioUrl: string
  ): Promise<{ buffer: Buffer; mimeType: string } | null> {
    if (typeof audioUrl !== 'string') return null;
    const cleanUrl = audioUrl.split('?')[0].split('#')[0].trim();
    if (!cleanUrl.startsWith('/uploads/') && !cleanUrl.startsWith('/audio/')) {
      return null;
    }

    const isUploads = cleanUrl.startsWith('/uploads/');
    const baseRoot = isUploads ? UPLOADS_ROOT : BUNDLED_AUDIO_ROOT;
    let relRaw = '';
    try {
      relRaw = decodeURIComponent(cleanUrl.slice(isUploads ? '/uploads/'.length : '/audio/'.length));
    } catch {
      return null;
    }
    const resolved = path.resolve(baseRoot, relRaw);
    if (!resolved.startsWith(baseRoot + path.sep)) {
      return null;
    }

    try {
      const stat = await fsp.stat(resolved);
      if (!stat.isFile() || stat.size === 0 || stat.size > 18 * 1024 * 1024) {
        return null;
      }
      const buffer = await fsp.readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      return {
        buffer,
        mimeType: EXT_TO_MIME[ext] || 'audio/mpeg',
      };
    } catch {
      return null;
    }
  }

  /**
   * Server-side AI speech-to-text Quran forced alignment using Gemini 3.5 Transcribe + Gemini Helium.
   * Requires verified Owner / Reader Firebase ID token.
   */
  app.post('/api/alignment/gemini', async (req, res) => {
    const auth = await verifyAdminCaller(req);
    if (!auth.ok) {
      return res.status(auth.status).json({
        aligned: false,
        code: 'UNAUTHORIZED',
        message: auth.message,
      });
    }

    if (!audioAi) {
      return res.status(503).json({
        aligned: false,
        code: 'GEMINI_NOT_CONFIGURED',
        message:
          'خدمة المحاذاة التلقائية غير مفعّلة على الخادم حاليًا. يمكنك استخدام التتبع الصوتي الحيّ داخل استوديو التزامن الآن.',
      });
    }

    const { recitationId, surahNumber, audioUrl, verses, audioBase64, mimeType: rawMimeType } = req.body ?? {};
    if (!recitationId || !surahNumber || !Array.isArray(verses) || verses.length === 0) {
      return res.status(400).json({
        aligned: false,
        code: 'INVALID_REQUEST',
        message: 'بيانات السورة أو الآيات غير مكتملة للمحاذاة.',
      });
    }

    let base64Audio = '';
    let mimeType = 'audio/mpeg';

    if (typeof audioBase64 === 'string' && audioBase64.length > 0) {
      if (audioBase64.length > 26 * 1024 * 1024) {
        return res.status(413).json({
          aligned: false,
          code: 'AUDIO_TOO_LARGE',
          message: 'حجم الملف الصوتي كبير جدًا للمحاذاة الفورية (الحد الأقصى ~18 ميجابايت). يمكنك استخدام التتبع الصوتي الحيّ داخل الاستوديو.',
        });
      }
      base64Audio = audioBase64;
      mimeType =
        typeof rawMimeType === 'string' && rawMimeType.startsWith('audio/')
          ? rawMimeType
          : 'audio/mpeg';
    } else if (typeof audioUrl === 'string' && audioUrl.length > 0) {
      const localAudio = await loadLocalAudioForAlignment(audioUrl);
      if (!localAudio) {
        return res.status(400).json({
          aligned: false,
          code: 'AUDIO_UNAVAILABLE',
          message:
            'تعذر قراءة الملف الصوتي مباشرة من الخادم (أو حجمه يتجاوز 18 ميجابايت). اختر ملف الصوت من جهازك أو استخدم التتبع الصوتي الحيّ داخل الاستوديو.',
        });
      }
      base64Audio = localAudio.buffer.toString('base64');
      mimeType = localAudio.mimeType;
    } else {
      return res.status(400).json({
        aligned: false,
        code: 'MISSING_AUDIO',
        message: 'يرجى تحديد الملف الصوتي لإجراء المحاذاة التلقائية.',
      });
    }

    try {
      // Step 1: Verbatim Arabic transcription via gemini-3.5-transcribe
      const transcribeInteraction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: base64Audio,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: 'اكتب تفريغًا صوتيًا عربيًا حرفيًا ودقيقًا لكل ما يقرؤه القارئ من الاستعاذة والبسملة والآيات القرآنية مع علامات التوقيت بالثواني إن أمكن.',
          },
        ],
        store: false,
      });

      const heardTranscript = (transcribeInteraction.output_text || '').trim();

      // Step 2: Align heard recitation with exact Uthmanic verses in strict JSON
      const versesPayload = (verses as Array<{ id: number; text: string; words?: string[] }>)
        .slice(0, 286)
        .map((v) => ({
          ayahNumber: Number(v.id),
          text: String(v.text || ''),
        }));

      const alignInteraction = await audioAi.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'audio',
            data: base64Audio,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: [
              `قم بمحاذاة هذه التلاوة القرآنية (سورة رقم ${Number(surahNumber)}) بدقة عالية على مستوى الملي ثانية.`,
              'التفريغ الصوتي الأولي للتلاوة:',
              heardTranscript || '(غير متاح — اعتمد على الصوت مباشرة)',
              '',
              'النص القرآني المعتمد بالترتيب:',
              JSON.stringify(versesPayload),
              '',
              'أعد فقط JSON يطابق المخطط المطلوب، مع مقاطع متسلسلة غير متداخلة (istiazah أو basmalah إن قُرئت، ثم كل ayah بالترتيب مع startMs و endMs بالملي ثانية). لا تتخطَّ أي آية تُقرأ في الصوت، وتأكد أن endMs > startMs وأن كل مقطع يبدأ عند أو بعد نهاية المقطع السابق.',
            ].join('\n'),
          },
        ],
        system_instruction:
          'أنت خبير محاذاة صوتية للقرآن الكريم. استمع بدقة شديدة إلى الصوت الفعلي وحدد بداية ونهاية كل آية (وكل كلمة متى أمكن) بالملي ثانية دون تداخل زمني.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              segments: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    kind: { type: 'string', enum: ['istiazah', 'basmalah', 'ayah', 'pause'] },
                    ayahNumber: { type: 'integer' },
                    startMs: { type: 'integer' },
                    endMs: { type: 'integer' },
                    confidence: { type: 'number' },
                  },
                  required: ['kind', 'startMs', 'endMs'],
                },
              },
            },
            required: ['segments'],
          },
        },
      });

      const rawJson = (alignInteraction.output_text || '').trim();
      const parsed = JSON.parse(rawJson || '{"segments":[]}') as {
        segments?: Array<{
          kind?: string;
          ayahNumber?: number;
          startMs?: number;
          endMs?: number;
          confidence?: number;
        }>;
      };

      const rawSegments = Array.isArray(parsed.segments) ? parsed.segments : [];
      if (rawSegments.length === 0) {
        return res.status(422).json({
          aligned: false,
          code: 'NO_SEGMENTS_RETURNED',
          message: 'لم يتم استخراج مقاطع زمنية واضحة من التسجيل. جرّب التتبع الصوتي الحيّ داخل الاستوديو.',
        });
      }

      // Sanitize monotonic non-overlapping segments strictly
      let lastEnd = 0;
      const cleanSegments = rawSegments
        .map((seg, idx) => {
          const kind =
            seg.kind === 'istiazah' || seg.kind === 'basmalah' || seg.kind === 'pause'
              ? seg.kind
              : 'ayah';
          const startMs = Math.max(lastEnd, Math.max(0, Math.round(Number(seg.startMs) || 0)));
          const endMs = Math.max(startMs + 200, Math.round(Number(seg.endMs) || startMs + 500));
          lastEnd = endMs;
          const conf = Number(seg.confidence);
          return {
            id: `ai-seg-${idx}`,
            kind,
            ayahNumber: kind === 'ayah' && Number.isFinite(Number(seg.ayahNumber)) ? Number(seg.ayahNumber) : undefined,
            startMs,
            endMs,
            confidence: Number.isFinite(conf) ? Math.min(0.98, Math.max(0.55, conf)) : 0.86,
            source: 'auto_aligned' as const,
          };
        })
        .filter((s) => s.endMs > s.startMs);

      const confidenceAvg = cleanSegments.length
        ? Number((cleanSegments.reduce((acc, s) => acc + s.confidence, 0) / cleanSegments.length).toFixed(2))
        : 0.85;

      return res.json({
        aligned: true,
        transcript: heardTranscript,
        message: `تمت المحاذاة التلقائية (${cleanSegments.length} مقطعًا). راجعها مع الموجة الصوتية ثم اضغط حفظ.`,
        timing: {
          version: 3,
          recitationId: String(recitationId),
          surahNumber: Number(surahNumber),
          quranVersion: 'hafs-uthmani-v1',
          timingMode: 'verse',
          source: 'auto_aligned',
          confidenceAvg,
          segments: cleanSegments,
          updatedAt: Date.now(),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Gemini alignment error:', msg);
      if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)) {
        return res.status(403).json({
          aligned: false,
          code: 'GEMINI_KEY_ERROR',
          message: 'تعذر التحقق من إعدادات خدمة المحاذاة التلقائية على الخادم.',
        });
      }
      if (/429|RESOURCE_EXHAUSTED/i.test(msg)) {
        return res.status(429).json({
          aligned: false,
          code: 'GEMINI_QUOTA_ERROR',
          message: 'تم تجاوز حصة طلبات المحاذاة مؤقتًا. حاول لاحقًا أو استخدم التتبع الصوتي الحيّ داخل الاستوديو.',
        });
      }
      return res.status(502).json({
        aligned: false,
        code: 'GEMINI_ALIGNMENT_FAILED',
        message: 'تعذر إتمام المحاذاة الصوتية التلقائية حاليًا. يمكنك استخدام التتبع الصوتي الحيّ داخل الاستوديو.',
      });
    }
  });

  /**
   * Real forced-alignment bridge.
   * Forwards alignment jobs to an external WhisperX / wav2vec2 / MFA microservice
   * configured via ALIGNMENT_SERVICE_URL (never fabricates proportional timings).
   */
  app.post('/api/alignment/process', async (req, res) => {
    const auth = await verifyAdminCaller(req);
    if (!auth.ok) {
      return res.status(auth.status).json({
        aligned: false,
        code: 'UNAUTHORIZED',
        message: auth.message,
      });
    }

    const alignmentUrlRaw = process.env.ALIGNMENT_SERVICE_URL;
    if (!alignmentUrlRaw) {
      return res.status(501).json({
        aligned: false,
        code: 'ALIGNER_NOT_CONFIGURED',
        message:
          'خدمة المحاذاة الخارجية غير مضبوطة حاليًا. استخدم زر «مزامنة تلقائية» أو «التتبع الصوتي الحيّ» داخل الاستوديو.',
      });
    }

    let alignmentBase: URL;
    try {
      alignmentBase = new URL(alignmentUrlRaw);
      if (alignmentBase.protocol !== 'https:' && alignmentBase.protocol !== 'http:') {
        throw new Error('Invalid scheme');
      }
    } catch {
      return res.status(500).json({
        aligned: false,
        code: 'INVALID_ALIGNER_URL',
        message: 'رابط خدمة المحاذاة الخارجية غير صالح.',
      });
    }

    try {
      const { recitationId, surahNumber, audioUrl, verses } = req.body ?? {};
      if (!recitationId || !surahNumber || !audioUrl || !Array.isArray(verses)) {
        return res.status(400).json({
          aligned: false,
          code: 'INVALID_REQUEST',
          message: 'بيانات طلب المحاذاة غير مكتملة.',
        });
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (process.env.ALIGNMENT_SERVICE_SECRET) {
        headers.Authorization = `Bearer ${process.env.ALIGNMENT_SERVICE_SECRET}`;
      }

      const endpoint = new URL('/align', alignmentBase.toString().replace(/\/?$/, '/'));
      const upstream = await fetch(endpoint.toString(), {
        method: 'POST',
        headers,
        body: JSON.stringify({ recitationId, surahNumber, audioUrl, verses }),
        signal: AbortSignal.timeout(45000),
      });

      const body = await upstream.json();
      return res.status(upstream.status).json(body);
    } catch (error) {
      console.error('Alignment service error:', error);
      return res.status(502).json({
        aligned: false,
        code: 'ALIGNMENT_UPSTREAM_FAILED',
        message: 'تعذر إتمام المحاذاة عبر الخادم الخارجي. راجع سجل الخدمة.',
      });
    }
  });

  // =========================================================================
  // Free Islamic YouTube RSS Auto-Sync API (zero paid keys required)
  // Optional YOUTUBE_API_KEY enriches exact durations & view counts.
  // =========================================================================
  const VERIFIED_ISLAMIYAT_CHANNELS = [
    { id: 'UCGQbOgvYf1sYCm4eIRCis5A', name: 'الشيخ زين خير الله', defaultCategory: 'zain' },
    { id: 'UC91r0dk-tkV_1S7NrE-W7aw', name: 'د. هشام عصمت', defaultCategory: 'hesham' },
    { id: 'UCWjCSGhmSGu0VLf2mPFS0Kg', name: 'الشيخ د. عثمان الخميس', defaultCategory: 'fatwa' },
    { id: 'UC_FFy2YxiElNMba-t-6VwTA', name: 'الشيخ أمجد سمير', defaultCategory: 'lessons' },
    { id: 'UC7AbKZa30XPMInZIsViiBOQ', name: 'الشيخ أحمد السيد', defaultCategory: 'lessons' },
    { id: 'UCch6Y4YgssEzMa4Q5zw4xjw', name: 'الشيخ سمير مصطفى', defaultCategory: 'lessons' },
    { id: 'UCDsTgzLxgYrlj_RoDVQrheQ', name: 'م. علاء حامد', defaultCategory: 'lessons' },
    { id: 'UCASAOTD6fMPEg8jmO4nPblQ', name: 'الشيخ سعيد الكملي', defaultCategory: 'lessons' },
    { id: 'UCqkx1-ja55sqH0xQeSB7kzA', name: 'الشيخ عبد الرزاق البدر', defaultCategory: 'lessons' },
    { id: 'UC2hgUdruvEzm4-sxTWrP2zg', name: 'د. عبد الرحمن ذاكر الهاشمي', defaultCategory: 'lessons' },
    { id: 'UCKUOmGXE9Ytlc2EzpGqimtw', name: 'د. عمر عبد الكافي', defaultCategory: 'lessons' },
    { id: 'UCijSEIUA72pyzSNOf_lx5ng', name: 'الشيخ محمد متولي الشعراوي', defaultCategory: 'tafseer' },
    { id: 'UCET_yD8OFwj8m4DptN1bMsQ', name: 'د. فاضل السامرائي (لمسات بيانية)', defaultCategory: 'tafseer' },
    { id: 'UC7naRnmAOTwDPu738W2SljQ', name: 'د. محمد راتب النابلسي', defaultCategory: 'tafseer' },
    { id: 'UCKtLDrh3IgxwcZtxiTvOQAA', name: 'د. أيمن رشدي سويد', defaultCategory: 'tafseer' },
    { id: 'UCKDK5qGWUJ1X1zSy-CO7mMw', name: 'الشيخ سعد العتيق', defaultCategory: 'khutab' },
    { id: 'UCfpli4VHoS12syPkPxHl7XA', name: 'الشيخ صالح المغامسي', defaultCategory: 'khutab' },
    { id: 'UCah56qawts736uNxZA3inLQ', name: 'الشيخ أحمد عامر', defaultCategory: 'seerah' },
    { id: 'UCpPZKwayH_pWPF20Ls0hgVw', name: 'الشيخ نبيل العوضي', defaultCategory: 'seerah' },
    { id: 'UCXUvEserWrkCnt1D3jPEfFg', name: 'الشيخ بدر المشاري', defaultCategory: 'khutab' },
    { id: 'UCPuLTQ4ftEgpxfdSlN3Guhg', name: 'د. حازم شومان', defaultCategory: 'khutab' },
    { id: 'UCwttCEi9Fq1DgTd5Anil6rQ', name: 'مصطفى حسني', defaultCategory: 'lessons' },
    { id: 'UCahYlNszeMy_PHffYvgAOHg', name: 'د. إياد قنيبي', defaultCategory: 'lessons' },
    { id: 'UCkL2vNPCvXU1niLe7KhKFXg', name: 'الشيخ مصطفى العدوي', defaultCategory: 'fatwa' },
    { id: 'UCLrj2x8j1akKb6HdCbrk8pg', name: 'مؤسسة وعي (د. نايف نهار)', defaultCategory: 'podcast' },
    { id: 'UC2qcjzOEX3lxE73cyroWdiw', name: 'بودكاست وعي', defaultCategory: 'podcast' },
    { id: 'UC7mCgzz-LYRt-a3mCvUbccg', name: 'بودكاست بدون ورق', defaultCategory: 'podcast' },
    { id: 'UC5Tdzct1NlgjX1CsmnGuWGg', name: 'ياسر الحزيمي', defaultCategory: 'podcast' },
    { id: 'UCmMcOjsVehVlEOteyrhjI2Q', name: 'الشيخ مشاري راشد العفاسي', defaultCategory: 'recitations' },
    { id: 'UCfimgqx1TcWuLkgcrm2Rkdw', name: 'الشيخ ماهر المعيقلي', defaultCategory: 'recitations' },
    { id: 'UCHk_JjLaI5jBoLzkmQgVYIA', name: 'الشيخ منصور السالمي', defaultCategory: 'recitations' },
    { id: 'UCqZSw3NuqHGfe7p7TvSubvQ', name: 'تلاوات د. ياسر الدوسري', defaultCategory: 'recitations' },
    { id: 'UCeH0M5ZjsNE1BDBs-AeH4sA', name: 'إسلام ويب', defaultCategory: 'fatwa' },
    { id: 'UCOll3M-P7oKs5cSrQ9ytt6g', name: 'قناة زاد الفضائية', defaultCategory: 'fatwa' },
    { id: 'UC_Ds7nedV3NqYf0zhpYti4A', name: 'أحمد الشقيري', defaultCategory: 'podcast' },
  ] as const;

  const ISLAMIYAT_CHANNEL_ALLOWLIST = new Set<string>(VERIFIED_ISLAMIYAT_CHANNELS.map((c) => c.id));
  const CHANNEL_DEFAULT_CATEGORY = new Map<string, string>(
    VERIFIED_ISLAMIYAT_CHANNELS.map((c) => [c.id, c.defaultCategory])
  );

  interface ServerYouTubeVideo {
    videoId: string;
    channelId: string;
    author: string;
    title: string;
    description: string;
    publishedAt: string;
    updatedAt: string;
    thumbnailUrl: string;
    watchUrl: string;
    views: number;
    durationSec?: number;
    isShort: boolean;
    category: string;
    categories: string[];
  }

  const BLOCKED_CONTENT_REGEX =
    /\b(gameplay|minecraft|fortnite|pubg|valorant|naruto|anime|official\s+music\s+video|remix|tiktok\s+dance|casino|betting|poker|lottery|premiere\s+league|champions\s+league|transfer\s+news|goals?\s+and\s+highlights|movie\s+trailer|official\s+trailer|prank)\b|مهرجان\s+شعبي|اغنية\s+جديدة|أغنية\s+جديدة|رقص\s+شرقي|فيلم\s+كامل|مسلسل\s+كامل|ملخص\s+مباراة|أهداف\s+المباراة|مراهنات|قمار|أنمي|ببجي|ماين\s*كرافت/i;

  function decodeXmlEntities(raw: string): string {
    return raw
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, (_m, n) => {
        const code = Number(n);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
      })
      .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
      })
      .trim();
  }

  function isSafeIslamicVideo(title: string, description: string): boolean {
    const combined = `${title} ${description.slice(0, 400)}`;
    if (!title.trim()) return false;
    return !BLOCKED_CONTENT_REGEX.test(combined);
  }

  function classifyIslamicVideo(channelId: string, title: string, description: string, isShort: boolean): string[] {
    const cats = new Set<string>();
    const def = CHANNEL_DEFAULT_CATEGORY.get(channelId);
    if (def) cats.add(def);
    if (channelId === 'UCGQbOgvYf1sYCm4eIRCis5A') cats.add('zain');
    if (channelId === 'UC91r0dk-tkV_1S7NrE-W7aw') {
      cats.add('hesham');
      cats.add('seerah');
    }
    if (isShort) cats.add('shorts');

    const text = `${title} ${description.slice(0, 300)}`.toLowerCase();
    if (/خطبة|خطب\s+الجمعة|الجمعة|منبر|khutbah/i.test(text)) cats.add('khutab');
    if (/تفسير|تدبر|سورة|القرآن\s+الكريم|تجويد|قرآن|مخارج\s+الحروف/i.test(text)) cats.add('tafseer');
    if (/السيرة|النبي|صلى\s+الله\s+عليه\s+وسلم|الصحابة|غزوة|الرسول|الهجرة/i.test(text)) cats.add('seerah');
    if (/فتوى|فتاوى|سؤال|حكم\s+شرعي|ما\s+حكم|هل\s+يجوز|أحكام|استفتاء|فقه/i.test(text)) cats.add('fatwa');
    if (/تلاوة|تلاوات|قراءة\s+خاشعة|مصحف|بصوت\s+الشيخ|سورة\s+.{2,20}(مشاري|ماهر|ياسر|منصور|فريد)/i.test(text)) {
      cats.add('recitations');
    }
    if (/بودكاست|بدون\s+ورق|وعي|حوار|لقاء|podcast/i.test(text)) cats.add('podcast');
    if (/درس|محاضرة|دروس|سلسلة|شرح|العقيدة|مقارنة\s+أديان|شبهات|مناظرة|الرد\s+على|رقائق|موعظة/i.test(text)) {
      cats.add('lessons');
    }
    return Array.from(cats);
  }

  function parseIsoDurationSec(iso: string): number | undefined {
    const m = String(iso || '').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
    if (!m) return undefined;
    const h = Number(m[1] || 0);
    const min = Number(m[2] || 0);
    const s = Number(m[3] || 0);
    const total = h * 3600 + min * 60 + s;
    return total > 0 ? total : undefined;
  }

  function parseYouTubeAtomFeed(xml: string, fallbackChannelId: string): ServerYouTubeVideo[] {
    const entries: ServerYouTubeVideo[] = [];
    const entryRe = /<entry>([\s\S]*?)<\/entry>/gi;
    let match: RegExpExecArray | null;

    while ((match = entryRe.exec(xml)) !== null) {
      const block = match[1];
      const videoIdMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/i);
      const videoId = (videoIdMatch?.[1] || '').trim();
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) continue;

      const channelIdMatch = block.match(/<yt:channelId>([^<]+)<\/yt:channelId>/i);
      const channelId = (channelIdMatch?.[1] || fallbackChannelId).trim();

      const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = decodeXmlEntities(titleMatch?.[1] || '');

      const authorMatch = block.match(/<author>[\s\S]*?<name[^>]*>([\s\S]*?)<\/name>/i);
      const author = decodeXmlEntities(authorMatch?.[1] || '');

      const descMatch = block.match(/<media:description[^>]*>([\s\S]*?)<\/media:description>/i);
      const description = decodeXmlEntities(descMatch?.[1] || '').slice(0, 1200);

      const pubMatch = block.match(/<published>([^<]+)<\/published>/i);
      const updMatch = block.match(/<updated>([^<]+)<\/updated>/i);
      const publishedAt = (pubMatch?.[1] || updMatch?.[1] || '').trim();
      const updatedAt = (updMatch?.[1] || publishedAt).trim();

      const linkMatch = block.match(/<link[^>]+rel="alternate"[^>]+href="([^"]+)"/i);
      const rawWatchUrl = (linkMatch?.[1] || `https://www.youtube.com/watch?v=${videoId}`).trim();

      const viewsMatch = block.match(/<media:statistics[^>]+views="(\d+)"/i);
      const views = Number(viewsMatch?.[1] || 0);

      const isShort =
        /\/shorts\//i.test(rawWatchUrl) ||
        /#shorts?\b|#شورتس\b|مقطع\s+قصير/i.test(`${title} ${description.slice(0, 200)}`);

      if (!isSafeIslamicVideo(title, description)) continue;

      const categories = classifyIslamicVideo(channelId, title, description, isShort);
      const primaryCategory = categories.find((c) => c !== 'shorts') || CHANNEL_DEFAULT_CATEGORY.get(channelId) || 'lessons';

      entries.push({
        videoId,
        channelId,
        author,
        title,
        description,
        publishedAt,
        updatedAt,
        thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
        watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
        views: Number.isFinite(views) ? views : 0,
        isShort,
        category: primaryCategory,
        categories,
      });
    }

    return entries;
  }

  const YOUTUBE_CACHE_TTL_MS = 10 * 60 * 1000;
  const FORCE_REFRESH_COOLDOWN_MS = 15 * 1000;
  const channelFeedCache = new Map<string, { expiresAt: number; videos: ServerYouTubeVideo[] }>();
  let aggregateFeedCache: {
    expiresAt: number;
    syncedAt: string;
    source: 'rss' | 'youtube-api';
    videos: ServerYouTubeVideo[];
  } | null = null;
  let lastForceRefreshAt = 0;
  let bundledIslamiyatSnapshotCache: ServerYouTubeVideo[] | null = null;

  function loadBundledIslamiyatSnapshotServer(): ServerYouTubeVideo[] {
    if (bundledIslamiyatSnapshotCache) return bundledIslamiyatSnapshotCache;
    try {
      const snapPath = path.resolve(process.cwd(), 'public', 'data', 'islamiyat-feed.json');
      if (!fs.existsSync(snapPath)) return [];
      const raw = JSON.parse(fs.readFileSync(snapPath, 'utf8')) as {
        videos?: ServerYouTubeVideo[];
      };
      const list = Array.isArray(raw?.videos)
        ? raw.videos.filter(
            (v) =>
              v &&
              typeof v.videoId === 'string' &&
              ISLAMIYAT_CHANNEL_ALLOWLIST.has(v.channelId) &&
              typeof v.title === 'string' &&
              v.title.trim().length > 0
          )
        : [];
      bundledIslamiyatSnapshotCache = list;
      return list;
    } catch {
      return [];
    }
  }

  async function fetchSingleChannelRss(channelId: string, force = false): Promise<ServerYouTubeVideo[]> {
    const cached = channelFeedCache.get(channelId);
    if (!force && cached && Date.now() < cached.expiresAt) {
      return cached.videos;
    }
    const url = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
    try {
      const resp = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; FareedHusseinIslamiyat/1.0)',
          Accept: 'application/atom+xml,application/xml,text/xml;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!resp.ok) {
        return cached?.videos || [];
      }
      const xml = await resp.text();
      const videos = parseYouTubeAtomFeed(xml, channelId);
      channelFeedCache.set(channelId, {
        expiresAt: Date.now() + YOUTUBE_CACHE_TTL_MS,
        videos,
      });
      return videos;
    } catch {
      return cached?.videos || [];
    }
  }

  async function enrichVideosWithYouTubeApi(videos: ServerYouTubeVideo[]): Promise<boolean> {
    const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
    if (!apiKey || videos.length === 0) return false;
    try {
      let enrichedAny = false;
      for (let i = 0; i < videos.length; i += 50) {
        const chunk = videos.slice(i, i + 50);
        const ids = chunk.map((v) => v.videoId).join(',');
        const apiUrl =
          `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics` +
          `&id=${encodeURIComponent(ids)}&key=${encodeURIComponent(apiKey)}`;
        const resp = await fetch(apiUrl, { signal: AbortSignal.timeout(10000) });
        if (!resp.ok) continue;
        const data = (await resp.json()) as {
          items?: Array<{
            id?: string;
            contentDetails?: { duration?: string };
            statistics?: { viewCount?: string };
          }>;
        };
        const map = new Map<string, { durationSec?: number; views?: number }>();
        for (const item of data.items || []) {
          if (!item.id) continue;
          const dur = item.contentDetails?.duration ? parseIsoDurationSec(item.contentDetails.duration) : undefined;
          const vc = item.statistics?.viewCount ? Number(item.statistics.viewCount) : undefined;
          map.set(item.id, { durationSec: dur, views: Number.isFinite(vc) ? vc : undefined });
        }
        for (const video of chunk) {
          const info = map.get(video.videoId);
          if (!info) continue;
          if (info.durationSec !== undefined) {
            video.durationSec = info.durationSec;
            if (info.durationSec <= 65 && !video.isShort) {
              video.isShort = true;
              if (!video.categories.includes('shorts')) video.categories.push('shorts');
            }
          }
          if (info.views !== undefined && info.views > video.views) {
            video.views = info.views;
          }
          enrichedAny = true;
        }
      }
      return enrichedAny;
    } catch {
      return false;
    }
  }

  async function syncAllVerifiedChannels(force = false, subsetIds?: string[]) {
    const targetIds =
      subsetIds && subsetIds.length > 0
        ? subsetIds.filter((id) => ISLAMIYAT_CHANNEL_ALLOWLIST.has(id))
        : VERIFIED_ISLAMIYAT_CHANNELS.map((c) => c.id);

    const isFullFeed = !subsetIds || subsetIds.length === 0;
    const allowForce = force && Date.now() - lastForceRefreshAt >= FORCE_REFRESH_COOLDOWN_MS;
    if (allowForce) {
      lastForceRefreshAt = Date.now();
    }

    if (isFullFeed && !allowForce && aggregateFeedCache && Date.now() < aggregateFeedCache.expiresAt) {
      return {
        videos: aggregateFeedCache.videos,
        syncedAt: aggregateFeedCache.syncedAt,
        totalChannels: VERIFIED_ISLAMIYAT_CHANNELS.length,
        source: aggregateFeedCache.source,
        cached: true,
      };
    }

    const batchSize = 6;
    const all: ServerYouTubeVideo[] = [];
    for (let i = 0; i < targetIds.length; i += batchSize) {
      const batch = targetIds.slice(i, i + batchSize);
      const results = await Promise.all(batch.map((id) => fetchSingleChannelRss(id, allowForce)));
      for (const list of results) {
        for (const v of list) all.push(v);
      }
    }

    const dedup = new Map<string, ServerYouTubeVideo>();
    for (const v of all) {
      if (!dedup.has(v.videoId)) dedup.set(v.videoId, v);
    }
    const targetSet = new Set(targetIds);
    const snapshotFallback = loadBundledIslamiyatSnapshotServer();
    for (const v of snapshotFallback) {
      if (targetSet.has(v.channelId) && !dedup.has(v.videoId)) {
        dedup.set(v.videoId, v);
      }
    }
    const merged = Array.from(dedup.values()).sort((a, b) => {
      const ta = Date.parse(a.publishedAt) || 0;
      const tb = Date.parse(b.publishedAt) || 0;
      return tb - ta;
    });

    const enriched = await enrichVideosWithYouTubeApi(merged);
    const source: 'rss' | 'youtube-api' = enriched ? 'youtube-api' : 'rss';
    const syncedAt = new Date().toISOString();

    if (isFullFeed && merged.length > 0) {
      aggregateFeedCache = {
        expiresAt: Date.now() + YOUTUBE_CACHE_TTL_MS,
        syncedAt,
        source,
        videos: merged,
      };
    }

    return {
      videos: merged,
      syncedAt,
      totalChannels: targetIds.length,
      source,
      cached: false,
    };
  }

  app.get('/api/islamiyat/youtube-feed', async (req, res) => {
    const channelId = String(req.query.channelId || '').trim();
    if (!/^UC[A-Za-z0-9_-]{22}$/.test(channelId) || !ISLAMIYAT_CHANNEL_ALLOWLIST.has(channelId)) {
      return res.status(400).json({ error: 'معرّف القناة غير صالح أو غير مدرج ضمن القنوات الإسلامية المعتمدة.' });
    }
    const force = req.query.force === '1' || req.query.force === 'true';
    const liveVideos = await fetchSingleChannelRss(channelId, force && Date.now() - lastForceRefreshAt >= FORCE_REFRESH_COOLDOWN_MS);
    const videos =
      liveVideos.length > 0
        ? liveVideos
        : loadBundledIslamiyatSnapshotServer().filter((v) => v.channelId === channelId);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      channelId,
      videos,
      syncedAt: new Date().toISOString(),
      source: 'rss',
    });
  });

  app.get('/api/islamiyat/feed', async (req, res) => {
    const requestedForce = req.query.force === '1' || req.query.force === 'true';
    const force = requestedForce && Date.now() - lastForceRefreshAt >= FORCE_REFRESH_COOLDOWN_MS;
    const rawIds = typeof req.query.channelIds === 'string' ? req.query.channelIds : '';
    const subsetIds = rawIds
      ? rawIds
          .split(',')
          .map((s) => s.trim())
          .filter((id) => /^UC[A-Za-z0-9_-]{22}$/.test(id) && ISLAMIYAT_CHANNEL_ALLOWLIST.has(id))
          .slice(0, 50)
      : undefined;

    const payload = await syncAllVerifiedChannels(force, subsetIds);
    res.setHeader('Cache-Control', 'no-store');
    return res.json(payload);
  });

  const islamiyatSyncRateMap = new Map<string, number[]>();
  const ISLAMIYAT_SYNC_WINDOW_MS = 60_000;
  const ISLAMIYAT_SYNC_MAX_PER_WINDOW = 6;

  app.post('/api/islamiyat/sync', async (req, res) => {
    const now = Date.now();
    const ip =
      String(req.headers['x-forwarded-for'] || '')
        .split(',')[0]
        .trim() ||
      req.socket.remoteAddress ||
      'unknown';

    if (islamiyatSyncRateMap.size > 500) {
      for (const [key, stamps] of islamiyatSyncRateMap) {
        const recent = stamps.filter((t) => now - t < ISLAMIYAT_SYNC_WINDOW_MS);
        if (recent.length === 0) islamiyatSyncRateMap.delete(key);
        else islamiyatSyncRateMap.set(key, recent);
      }
    }

    const recentHits = (islamiyatSyncRateMap.get(ip) || []).filter(
      (t) => now - t < ISLAMIYAT_SYNC_WINDOW_MS
    );
    if (recentHits.length >= ISLAMIYAT_SYNC_MAX_PER_WINDOW) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({
        error: 'تم إرسال طلبات تحديث متكررة خلال وقت قصير. يرجى الانتظار دقيقة ثم المحاولة مجددًا.',
      });
    }
    recentHits.push(now);
    islamiyatSyncRateMap.set(ip, recentHits);

    const payload = await syncAllVerifiedChannels(true);
    res.setHeader('Cache-Control', 'no-store');
    return res.json(payload);
  });

  app.get('/api/islamiyat/search', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 120);
    if (q.length < 2) {
      return res.json({ videos: [], source: 'rss' });
    }
    const feed = await syncAllVerifiedChannels(false);
    const norm = q
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي');

    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي');

    const matched = feed.videos.filter(
      (v) =>
        normalize(v.title).includes(norm) ||
        normalize(v.author).includes(norm) ||
        normalize(v.description).includes(norm)
    );

    const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
    if (!apiKey) {
      const liveExtras = await fetchYouTubeLiveIslamicVideos(q);
      const seen = new Set(matched.map((v) => v.videoId));
      const combined = [...matched];
      for (const item of liveExtras) {
        if (!seen.has(item.videoId)) {
          seen.add(item.videoId);
          combined.push(item);
        }
      }
      return res.json({ videos: combined.slice(0, 80), source: liveExtras.length > 0 ? 'live-search' : 'rss' });
    }

    try {
      const islamicQuery = `${q} إسلام`;
      const apiUrl =
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=25` +
        `&safeSearch=strict&relevanceLanguage=ar&q=${encodeURIComponent(islamicQuery)}` +
        `&key=${encodeURIComponent(apiKey)}`;
      const resp = await fetch(apiUrl, { signal: AbortSignal.timeout(10000) });
      if (!resp.ok) {
        return res.json({ videos: matched.slice(0, 60), source: 'rss' });
      }
      const data = (await resp.json()) as {
        items?: Array<{
          id?: { videoId?: string };
          snippet?: {
            channelId?: string;
            channelTitle?: string;
            title?: string;
            description?: string;
            publishedAt?: string;
            thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
          };
        }>;
      };
      const seen = new Set(matched.map((v) => v.videoId));
      const extras: ServerYouTubeVideo[] = [];
      for (const item of data.items || []) {
        const videoId = item.id?.videoId;
        const sn = item.snippet;
        if (!videoId || !sn?.title || seen.has(videoId)) continue;
        // Restrict API augmentation to verified official channels only
        if (!sn.channelId || !ISLAMIYAT_CHANNEL_ALLOWLIST.has(sn.channelId)) continue;
        if (!isSafeIslamicVideo(sn.title, sn.description || '')) continue;
        seen.add(videoId);
        const isShort = /#shorts?\b|#شورتس\b/i.test(`${sn.title} ${sn.description || ''}`);
        const categories = classifyIslamicVideo(sn.channelId, sn.title, sn.description || '', isShort);
        extras.push({
          videoId,
          channelId: sn.channelId,
          author: decodeXmlEntities(sn.channelTitle || ''),
          title: decodeXmlEntities(sn.title),
          description: decodeXmlEntities(sn.description || ''),
          publishedAt: sn.publishedAt || '',
          updatedAt: sn.publishedAt || '',
          thumbnailUrl: sn.thumbnails?.high?.url || `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
          watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
          views: 0,
          isShort,
          category: categories.find((c) => c !== 'shorts') || 'lessons',
          categories,
        });
      }
      await enrichVideosWithYouTubeApi(extras);
      return res.json({ videos: [...matched, ...extras].slice(0, 60), source: 'youtube-api' });
    } catch {
      return res.json({ videos: matched.slice(0, 60), source: 'rss' });
    }
  });

  const ISLAMIC_DISCOVERY_QUERIES = [
    'الشيخ زين خير الله دروس ومواعظ',
    'خطب الجمعة مؤثرة الشيخ محمد حسان',
    'تفسير القرآن الكريم الشيخ الشعراوي',
    'دروس السيرة النبوية كاملة',
    'فتاوى شرعية الشيخ ابن عثيمين وابن باز',
    'تلاوات خاشعة مبكية قرآن كريم',
    'بودكاست إسلامي هادف وعي',
    'دروس علمية فقه وعقيدة',
    'رقائق ومواعظ الشيخ محمد راتب النابلسي',
    'قصص الصحابة والتابعين مؤثرة',
    'شرح أسماء الله الحسنى',
    'دروس الشيخ صالح المغامسي مؤثرة',
    'دروس الشيخ سعيد الكملي',
    'تفسير سورة البقرة وآل عمران',
    'مقاطع إسلامية قصيرة مؤثرة',
    'تلاوة نادرة الشيخ عبد الباسط والمنشاوي',
  ] as const;

  const ISLAMIC_REQUIRED_HINT_RE =
    /قر[آا]ن|تلاو|خطب|تفسير|سير[ةه]|حديث|فتو|شيخ|إسلام|اسلام|صلا[ةه]|ذكر|دعاء|فقه|عقيد[ةه]|رقائق|صحاب|رمضان|زكا|صوم|حج|الله|النبي|محمد|زين\s*خير|زين\s*نور|الشعراوي|العثيمين|ابن\s*باز|النابلسي|المغامسي|العريفي|بديع|حسان|يعقوب|الشنقيطي|الكملي|عبد\s*الباسط|المنشاوي|الحصري|العفاسي|موعظ|درس\s+علمي|توب[ةه]|آخرة|الجنة|إيمان|ايمان|بودكاست/;

  async function fetchYouTubeLiveIslamicVideos(rawQuery: string): Promise<ServerYouTubeVideo[]> {
    const cleanQ = rawQuery.trim().slice(0, 100);
    if (cleanQ.length < 2) return [];
    const hasHint = ISLAMIC_REQUIRED_HINT_RE.test(cleanQ);
    const searchStr = hasHint ? cleanQ : `${cleanQ} إسلامي`;
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchStr)}`;
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          'Accept-Language': 'ar,en;q=0.8',
        },
        signal: AbortSignal.timeout(9000),
      });
      if (!resp.ok) return [];
      const html = await resp.text();
      const marker = 'var ytInitialData = ';
      const startIdx = html.indexOf(marker);
      if (startIdx === -1) return [];
      const jsonStart = startIdx + marker.length;
      const endIdx = html.indexOf(';</script>', jsonStart);
      if (endIdx === -1) return [];
      const data = JSON.parse(html.slice(jsonStart, endIdx)) as unknown;
      const renderers: Record<string, unknown>[] = [];
      collectYtVideoRenderers(data, renderers);

      const seen = new Set<string>();
      const results: ServerYouTubeVideo[] = [];
      for (const vr of renderers) {
        const videoId = typeof vr.videoId === 'string' ? vr.videoId.trim() : '';
        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId) || seen.has(videoId)) continue;
        const title = extractYtText(vr.title);
        const author = extractYtText(vr.ownerText || vr.longBylineText || vr.shortBylineText);
        if (!title || !isSafeIslamicVideo(title, author) || !isSafeNasheedContent(title, author)) continue;
        if (!ISLAMIC_REQUIRED_HINT_RE.test(`${title} ${author}`)) continue;
        seen.add(videoId);

        let browseChannelId = '';
        const ownerObj = (vr.ownerText || vr.longBylineText) as {
          runs?: Array<{ navigationEndpoint?: { browseEndpoint?: { browseId?: string } } }>;
        } | undefined;
        const candidateId = ownerObj?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId;
        if (typeof candidateId === 'string' && /^UC[A-Za-z0-9_-]{22}$/.test(candidateId)) {
          browseChannelId = candidateId;
        }

        const isShort = /#shorts?\b|#شورتس\b/i.test(title);
        const categories = classifyIslamicVideo(browseChannelId, title, author, isShort);
        const rawViews = extractYtText(vr.viewCountText || vr.shortViewCountText);
        const numericViews = Number(rawViews.replace(/[^\d]/g, '')) || 0;

        results.push({
          videoId,
          channelId: browseChannelId,
          author: author || 'قناة إسلامية',
          title,
          description: '',
          publishedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
          watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
          views: numericViews,
          isShort,
          category: categories.find((c) => c !== 'shorts') || 'lessons',
          categories,
        });
        if (results.length >= 28) break;
      }
      return results;
    } catch {
      return [];
    }
  }

  app.get('/api/islamiyat/discover', async (req, res) => {
    const rawRound = Math.max(0, Math.floor(Number(req.query.round || 0) || 0));
    const q = ISLAMIC_DISCOVERY_QUERIES[rawRound % ISLAMIC_DISCOVERY_QUERIES.length];
    const videos = await fetchYouTubeLiveIslamicVideos(q);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      round: rawRound,
      query: q,
      videos,
      discoveredAt: new Date().toISOString(),
    });
  });

  // =========================================================================
  // Live Islamic Nasheeds Multi-Source Hub (YouTube RSS + YT Search + Archive.org + iTunes)
  // Zero paid keys required — instant access to newest releases & millions of tracks.
  // =========================================================================
  const VERIFIED_NASHEED_CHANNELS = [
    { id: 'UCBq5hp6DvwWam2XOXw6lYJA', name: 'ماهر زين' },
    { id: 'UCB9Iev_eM4rQBlaaVr0qVxw', name: 'حمود الخضر' },
    { id: 'UCzVyRGnKoxIXPxnx31ZfiOQ', name: 'مسعود كرتس' },
    { id: 'UCtwhxgYhV5VorOo4dpKZaAA', name: 'محمد المقيط' },
    { id: 'UCmMcOjsVehVlEOteyrhjI2Q', name: 'مشاري راشد العفاسي' },
    { id: 'UC7bnVgeIcag3TwHlk7nGtKA', name: 'مصطفى عاطف' },
    { id: 'UCa2J8_c_If1B7qC3H3bbK9g', name: 'محمد يوسف' },
    { id: 'UCVfsCXH49iiSF8o1ctgH7xA', name: 'أحمد بو خاطر' },
    { id: 'UCMBNjDVgy1lc_FyePVg60_Q', name: 'سامي يوسف' },
    { id: 'UCiX_LCk0-fpEiAkp_CuL2QQ', name: 'عبد الله المهداوي' },
    { id: 'UCHk_JjLaI5jBoLzkmQgVYIA', name: 'منصور السالمي' },
    { id: 'UCuRjIwyf33-VNeyNxWcstYg', name: 'Awakening Music' },
  ] as const;

  const NASHEED_SAFETY_BLOCK_RE =
    /\b(gameplay|minecraft|fortnite|pubg|valorant|naruto|anime|remix|tiktok\s+dance|casino|betting|poker|lottery|premiere\s+league|champions\s+league|transfer\s+news|movie\s+trailer|prank|isis|daesh|al-?qaeda|taliban|jihadist)\b|داعش|تنظيم\s+الدولة|اقتحامات|الاقتحمات|تفجير|قصف|كتائب|سرايا|جهادية|مجزرة|إرهاب|ارهاب|قتال|مهرجان\s+شعبي|رقص\s+شرقي|فيلم\s+كامل|مسلسل\s+كامل|ملخص\s+مباراة|مراهنات|قمار|أنمي|ببجي|ماين\s*كرافت|شاهد\s+أولًا\s+بيان|يزور\s+حاكم|يفتتح|أخبار\s+عاجلة/i;

  function isSafeNasheedContent(title: string, extra = ''): boolean {
    const t = String(title || '').trim();
    if (t.length < 2) return false;
    return !NASHEED_SAFETY_BLOCK_RE.test(`${t} ${extra.slice(0, 400)}`);
  }

  function safeHttpsUrl(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    try {
      const u = new URL(raw);
      return u.protocol === 'https:' ? u.toString() : '';
    } catch {
      return '';
    }
  }

  interface ServerNasheedYouTubeItem {
    videoId: string;
    channelId?: string;
    author: string;
    title: string;
    publishedAt: string;
    publishedText?: string;
    lengthText?: string;
    viewsText?: string;
    thumbnailUrl: string;
    watchUrl: string;
    isNew?: boolean;
  }

  interface ServerNasheedArchiveItem {
    identifier: string;
    title: string;
    creator: string;
    downloads: number;
    addedDate?: string;
  }

  interface ServerNasheedItunesItem {
    trackId: number;
    title: string;
    artist: string;
    album: string;
    previewUrl: string;
    artworkUrl: string;
    releaseDate?: string;
    durationSec?: number;
  }

  let nasheedLatestCache: {
    expiresAt: number;
    syncedAt: string;
    youtubeLatest: ServerNasheedYouTubeItem[];
    archiveLatest: ServerNasheedArchiveItem[];
    archiveTotal: number;
    totalChannels: number;
  } | null = null;
  let lastNasheedForceAt = 0;

  function collectYtVideoRenderers(node: unknown, out: Record<string, unknown>[], depth = 0): void {
    if (!node || depth > 24 || out.length >= 40) return;
    if (Array.isArray(node)) {
      for (const item of node) {
        collectYtVideoRenderers(item, out, depth + 1);
        if (out.length >= 40) return;
      }
      return;
    }
    if (typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
        out.push(obj.videoRenderer as Record<string, unknown>);
        return;
      }
      for (const val of Object.values(obj)) {
        collectYtVideoRenderers(val, out, depth + 1);
        if (out.length >= 40) return;
      }
    }
  }

  function extractYtText(field: unknown): string {
    if (!field || typeof field !== 'object') return '';
    const f = field as { simpleText?: string; runs?: Array<{ text?: string }> };
    if (typeof f.simpleText === 'string') return f.simpleText.trim();
    if (Array.isArray(f.runs)) return f.runs.map((r) => r.text || '').join('').trim();
    return '';
  }

  async function fetchYouTubeLiveNasheedSearch(query: string): Promise<ServerNasheedYouTubeItem[]> {
    const qLower = query.toLowerCase();
    const hasHint = /نشيد|اناشيد|أناشيد|ابتهال|انشاد|إنشاد|مديح|nasheed|anashid|ibtihal|salawat|قصيدة|موشح|تواشيح/.test(qLower);
    const searchStr = hasHint ? query : `${query} نشيد اسلامي`;
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchStr)}`;
    try {
      const resp = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
          'Accept-Language': 'ar,en;q=0.8',
        },
        signal: AbortSignal.timeout(9000),
      });
      if (!resp.ok) return [];
      const html = await resp.text();
      const marker = 'var ytInitialData = ';
      const startIdx = html.indexOf(marker);
      if (startIdx === -1) return [];
      const jsonStart = startIdx + marker.length;
      const endIdx = html.indexOf(';</script>', jsonStart);
      if (endIdx === -1) return [];
      const data = JSON.parse(html.slice(jsonStart, endIdx)) as unknown;
      const renderers: Record<string, unknown>[] = [];
      collectYtVideoRenderers(data, renderers);

      const seen = new Set<string>();
      const results: ServerNasheedYouTubeItem[] = [];
      for (const vr of renderers) {
        const videoId = typeof vr.videoId === 'string' ? vr.videoId.trim() : '';
        if (!/^[A-Za-z0-9_-]{11}$/.test(videoId) || seen.has(videoId)) continue;
        const title = extractYtText(vr.title);
        const author = extractYtText(vr.ownerText || vr.longBylineText || vr.shortBylineText);
        if (!isSafeNasheedContent(title, author)) continue;
        seen.add(videoId);
        const publishedText = extractYtText(vr.publishedTimeText);
        const lengthText = extractYtText(vr.lengthText);
        const viewsText = extractYtText(vr.shortViewCountText || vr.viewCountText);
        results.push({
          videoId,
          author,
          title,
          publishedAt: '',
          publishedText,
          lengthText,
          viewsText,
          thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
          watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
        });
        if (results.length >= 24) break;
      }
      return results;
    } catch {
      return [];
    }
  }

  async function fetchArchiveNasheedSearch(
    rawQuery: string,
    sort: 'addeddate' | 'downloads' = 'downloads',
    rows = 20
  ): Promise<{ items: ServerNasheedArchiveItem[]; totalFound: number }> {
    const safe = rawQuery.replace(/["'()]/g, ' ').trim();
    const query = safe
      ? `mediatype:audio AND (${safe}) AND (اناشيد OR أناشيد OR نشيد OR ابتهالات OR تواشيح OR مديح OR انشاد OR إنشاد OR nasheed OR anashid)`
      : `mediatype:audio AND (اناشيد OR أناشيد OR نشيد OR ابتهالات OR تواشيح OR مديح OR انشاد OR إنشاد)`;
    const params = new URLSearchParams();
    params.set('q', query);
    params.append('fl[]', 'identifier');
    params.append('fl[]', 'title');
    params.append('fl[]', 'creator');
    params.append('fl[]', 'downloads');
    params.append('fl[]', 'addeddate');
    params.append('sort[]', sort === 'addeddate' ? 'addeddate desc' : 'downloads desc');
    params.set('rows', String(Math.min(30, Math.max(5, rows))));
    params.set('output', 'json');
    try {
      const resp = await fetch(`https://archive.org/advancedsearch.php?${params.toString()}`, {
        signal: AbortSignal.timeout(9000),
      });
      if (!resp.ok) return { items: [], totalFound: 0 };
      const json = (await resp.json()) as {
        response?: {
          numFound?: number;
          docs?: Array<{
            identifier?: string;
            title?: string;
            creator?: string | string[];
            downloads?: number;
            addeddate?: string;
          }>;
        };
      };
      const totalFound = Number(json?.response?.numFound || 0);
      const items: ServerNasheedArchiveItem[] = [];
      for (const doc of json?.response?.docs || []) {
        const identifier = String(doc.identifier || '').trim();
        const title = String(doc.title || '').trim();
        const creatorRaw = Array.isArray(doc.creator) ? doc.creator[0] : doc.creator;
        const creator = String(creatorRaw || 'أرشيف إسلامي').trim();
        if (!identifier || !isSafeNasheedContent(title, creator)) continue;
        items.push({
          identifier,
          title,
          creator,
          downloads: Number(doc.downloads || 0),
          addedDate: typeof doc.addeddate === 'string' ? doc.addeddate : undefined,
        });
      }
      return { items, totalFound };
    } catch {
      return { items: [], totalFound: 0 };
    }
  }

  async function fetchItunesNasheedSearch(rawQuery: string): Promise<ServerNasheedItunesItem[]> {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(rawQuery)}&media=music&limit=16`;
      const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!resp.ok) return [];
      const json = (await resp.json()) as {
        results?: Array<{
          trackId?: number;
          trackName?: string;
          artistName?: string;
          collectionName?: string;
          previewUrl?: string;
          artworkUrl100?: string;
          releaseDate?: string;
          trackTimeMillis?: number;
        }>;
      };
      const items: ServerNasheedItunesItem[] = [];
      for (const r of json?.results || []) {
        const previewUrl = safeHttpsUrl(r.previewUrl);
        const title = String(r.trackName || '').trim();
        const artist = String(r.artistName || '').trim();
        if (!previewUrl || !r.trackId || !isSafeNasheedContent(title, `${artist} ${r.collectionName || ''}`)) continue;
        items.push({
          trackId: Number(r.trackId),
          title,
          artist,
          album: String(r.collectionName || '').trim(),
          previewUrl,
          artworkUrl: safeHttpsUrl(r.artworkUrl100),
          releaseDate: typeof r.releaseDate === 'string' ? r.releaseDate : undefined,
          durationSec: typeof r.trackTimeMillis === 'number' ? Math.round(r.trackTimeMillis / 1000) : undefined,
        });
      }
      return items;
    } catch {
      return [];
    }
  }

  app.get('/api/nasheeds/latest', async (req, res) => {
    const force = req.query.force === '1' || req.query.force === 'true';
    const allowForce = force && Date.now() - lastNasheedForceAt >= FORCE_REFRESH_COOLDOWN_MS;
    if (allowForce) lastNasheedForceAt = Date.now();

    if (!allowForce && nasheedLatestCache && Date.now() < nasheedLatestCache.expiresAt) {
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ ...nasheedLatestCache, cached: true });
    }

    const nowMs = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    const [ytFeeds, archiveRes] = await Promise.all([
      Promise.all(VERIFIED_NASHEED_CHANNELS.map((c) => fetchSingleChannelRss(c.id, allowForce))),
      fetchArchiveNasheedSearch('', 'addeddate', 20),
    ]);

    const nameById = new Map<string, string>(VERIFIED_NASHEED_CHANNELS.map((c) => [c.id, c.name]));
    const seen = new Set<string>();
    const youtubeLatest: ServerNasheedYouTubeItem[] = [];

    for (const list of ytFeeds) {
      for (const v of list) {
        if (seen.has(v.videoId)) continue;
        if (!isSafeNasheedContent(v.title, v.description)) continue;
        seen.add(v.videoId);
        const pubMs = Date.parse(v.publishedAt) || 0;
        youtubeLatest.push({
          videoId: v.videoId,
          channelId: v.channelId,
          author: v.author || nameById.get(v.channelId) || 'منشد رسمي',
          title: v.title,
          publishedAt: v.publishedAt,
          thumbnailUrl: v.thumbnailUrl,
          watchUrl: v.watchUrl,
          isNew: pubMs > 0 && nowMs - pubMs <= thirtyDaysMs,
        });
      }
    }

    youtubeLatest.sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0));

    const payload = {
      expiresAt: Date.now() + YOUTUBE_CACHE_TTL_MS,
      syncedAt: new Date().toISOString(),
      youtubeLatest: youtubeLatest.slice(0, 60),
      archiveLatest: archiveRes.items,
      archiveTotal: archiveRes.totalFound,
      totalChannels: VERIFIED_NASHEED_CHANNELS.length,
    };
    if (youtubeLatest.length > 0 || archiveRes.items.length > 0) {
      nasheedLatestCache = payload;
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.json({ ...payload, cached: false });
  });

  app.get('/api/nasheeds/search', async (req, res) => {
    const q = String(req.query.q || '').trim().slice(0, 100);
    const sort = req.query.sort === 'new' ? 'addeddate' : 'downloads';
    if (q.length < 2) {
      return res.json({
        query: q,
        youtube: [],
        archive: [],
        archiveTotal: 0,
        itunes: [],
        searchedAt: new Date().toISOString(),
      });
    }

    const [ytRes, archRes, itunesRes] = await Promise.allSettled([
      fetchYouTubeLiveNasheedSearch(q),
      fetchArchiveNasheedSearch(q, sort, 24),
      fetchItunesNasheedSearch(q),
    ]);

    const youtube = ytRes.status === 'fulfilled' ? ytRes.value : [];
    const archive = archRes.status === 'fulfilled' ? archRes.value.items : [];
    const archiveTotal = archRes.status === 'fulfilled' ? archRes.value.totalFound : 0;
    const itunes = itunesRes.status === 'fulfilled' ? itunesRes.value : [];

    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      query: q,
      youtube,
      archive,
      archiveTotal,
      itunes,
      searchedAt: new Date().toISOString(),
    });
  });

  // ---------- App Update Proxy (eliminates CORS & guarantees versioned filenames) ----------
  const APP_RELEASES_REPO =
    process.env.PUBLIC_RELEASES_REPO && /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(process.env.PUBLIC_RELEASES_REPO.trim())
      ? process.env.PUBLIC_RELEASES_REPO.trim()
      : 'ISO-ROMEO/FARIED-DOWNLOADER-APP';

  const ALLOWED_RELEASE_HOSTS = new Set([
    'github.com',
    'api.github.com',
    'objects.githubusercontent.com',
    'release-assets.githubusercontent.com',
  ]);

  type UpdatePlatformKey = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'delta';

  const PLATFORM_ASSET_SPEC: Record<
    UpdatePlatformKey,
    { canonical: string; ext: string; prefix: string; contentType: string }
  > = {
    android: {
      canonical: 'FareedHusseinQuran.apk',
      ext: '.apk',
      prefix: 'FareedHusseinQuran-v',
      contentType: 'application/vnd.android.package-archive',
    },
    ios: {
      canonical: 'FareedHusseinQuran.ipa',
      ext: '.ipa',
      prefix: 'FareedHusseinQuran-v',
      contentType: 'application/octet-stream',
    },
    windows: {
      canonical: 'FareedHusseinQuran-Setup.exe',
      ext: '.exe',
      prefix: 'FareedHusseinQuran-Setup-v',
      contentType: 'application/vnd.microsoft.portable-executable',
    },
    macos: {
      canonical: 'FareedHusseinQuran.dmg',
      ext: '.dmg',
      prefix: 'FareedHusseinQuran-v',
      contentType: 'application/x-apple-diskimage',
    },
    linux: {
      canonical: 'FareedHusseinQuran.AppImage',
      ext: '.AppImage',
      prefix: 'FareedHusseinQuran-v',
      contentType: 'application/octet-stream',
    },
    delta: {
      canonical: 'FareedHusseinQuran-delta-web.zip',
      ext: '.zip',
      prefix: 'FareedHusseinQuran-delta-web-v',
      contentType: 'application/zip',
    },
  };

  function sanitizeVersionToken(raw: unknown): string {
    const cleaned = String(raw || '')
      .trim()
      .replace(/^v/i, '')
      .replace(/[^0-9A-Za-z._-]/g, '');
    return cleaned.slice(0, 32) || '2.0.0';
  }

  function versionToCodeFallback(versionName: string): number {
    const parts = versionName.split('.').map((p) => Number.parseInt(p, 10));
    if (parts.length >= 3 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
      return parts[0] * 1000 + parts[1] * 100 + parts[2];
    }
    if (parts.length === 2 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
      return parts[0] * 1000 + parts[1] * 100;
    }
    return 2000;
  }

  function buildVersionedAssetFilename(platform: UpdatePlatformKey, versionName: string): string {
    const spec = PLATFORM_ASSET_SPEC[platform];
    const safeVer = sanitizeVersionToken(versionName);
    return `${spec.prefix}${safeVer}${spec.ext}`;
  }

  function isAllowedReleaseHttpsUrl(raw: unknown): raw is string {
    if (typeof raw !== 'string') return false;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === 'https:' && ALLOWED_RELEASE_HOSTS.has(parsed.hostname.toLowerCase());
    } catch {
      return false;
    }
  }

  function readLocalAppVersion(): string {
    try {
      const pkgRaw = fs.readFileSync(path.join(process.cwd(), 'package.json'), 'utf8');
      const pkg = JSON.parse(pkgRaw) as { version?: string };
      return sanitizeVersionToken(pkg.version || '2.0.0');
    } catch {
      return '2.0.0';
    }
  }

  interface CachedLatestUpdate {
    fetchedAt: number;
    payload: {
      ok: boolean;
      source: 'release-api' | 'local-manifest' | 'fallback';
      versionName: string;
      versionCode: number;
      minNativeVersionCode: number;
      publishedAt: string | null;
      releaseNotes: string;
      assets: Record<
        UpdatePlatformKey,
        {
          available: boolean;
          filename: string;
          canonicalName: string;
          sizeBytes: number;
          sha256: string;
          upstreamUrl: string;
          downloadUrl: string;
        }
      >;
    };
  }

  let appUpdateCache: CachedLatestUpdate | null = null;
  const APP_UPDATE_CACHE_MS = 5 * 60 * 1000;

  async function resolveLatestAppUpdate(forceRefresh = false): Promise<CachedLatestUpdate['payload']> {
    if (!forceRefresh && appUpdateCache && Date.now() - appUpdateCache.fetchedAt < APP_UPDATE_CACHE_MS) {
      return appUpdateCache.payload;
    }

    const baseDl = `https://github.com/${APP_RELEASES_REPO}/releases/latest/download`;
    const localVersionName = readLocalAppVersion();
    const localVersionCode = versionToCodeFallback(localVersionName);
    let versionName = localVersionName;
    let versionCode = localVersionCode;
    let minNativeVersionCode = versionCode;
    let publishedAt: string | null = null;
    let releaseNotes = '';
    let source: CachedLatestUpdate['payload']['source'] = 'fallback';
    let deltaSha256 = '';

    const assetMap = {} as CachedLatestUpdate['payload']['assets'];
    (Object.keys(PLATFORM_ASSET_SPEC) as UpdatePlatformKey[]).forEach((key) => {
      const spec = PLATFORM_ASSET_SPEC[key];
      assetMap[key] = {
        available: true,
        filename: buildVersionedAssetFilename(key, versionName),
        canonicalName: spec.canonical,
        sizeBytes: 0,
        sha256: '',
        upstreamUrl: `${baseDl}/${spec.canonical}`,
        downloadUrl: `/api/app-update/download/${key}`,
      };
    });

    // 1. Try local manifest if present (built during CI/deploy)
    for (const candidate of [
      path.join(process.cwd(), 'dist', 'update-manifest.json'),
      path.join(process.cwd(), 'public', 'update-manifest.json'),
    ]) {
      try {
        if (!fs.existsSync(candidate)) continue;
        const m = JSON.parse(fs.readFileSync(candidate, 'utf8')) as {
          versionName?: string;
          versionCode?: number;
          minNativeVersionCode?: number;
          builtAt?: string;
          updateStrategy?: {
            deltaUiOnly?: { estimatedBytes?: number; sha256?: string };
            fullNativeApk?: { sizeBytes?: number };
          };
        };
        if (m.versionName) {
          const candidateVer = sanitizeVersionToken(m.versionName);
          if (versionToCodeFallback(candidateVer) >= versionCode) {
            versionName = candidateVer;
          }
        }
        if (typeof m.versionCode === 'number' && Number.isFinite(m.versionCode)) {
          versionCode = Math.max(versionCode, Math.round(m.versionCode));
        }
        if (typeof m.minNativeVersionCode === 'number' && Number.isFinite(m.minNativeVersionCode)) {
          minNativeVersionCode = Math.max(localVersionCode, Math.round(m.minNativeVersionCode));
        }
        if (m.builtAt) publishedAt = String(m.builtAt);
        if (m.updateStrategy?.deltaUiOnly?.estimatedBytes) {
          assetMap.delta.sizeBytes = Math.round(m.updateStrategy.deltaUiOnly.estimatedBytes);
        }
        if (m.updateStrategy?.deltaUiOnly?.sha256) {
          deltaSha256 = String(m.updateStrategy.deltaUiOnly.sha256);
          assetMap.delta.sha256 = deltaSha256;
        }
        if (m.updateStrategy?.fullNativeApk?.sizeBytes) {
          assetMap.android.sizeBytes = Math.round(m.updateStrategy.fullNativeApk.sizeBytes);
        }
        source = 'local-manifest';
        break;
      } catch {
        // ignore invalid local manifest
      }
    }

    // 2. Fetch live release metadata from the official releases API server-side
    try {
      const apiRes = await fetch(`https://api.github.com/repos/${APP_RELEASES_REPO}/releases/latest`, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'FareedHusseinQuran-UpdateProxy/2.0.0',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (apiRes.ok) {
        const rel = (await apiRes.json()) as {
          tag_name?: string;
          published_at?: string;
          body?: string;
          assets?: Array<{ name?: string; size?: number; browser_download_url?: string }>;
        };
        if (rel.tag_name) {
          const candidateVer = sanitizeVersionToken(rel.tag_name);
          const candidateCode = versionToCodeFallback(candidateVer);
          if (candidateCode >= versionCode) {
            versionName = candidateVer;
            versionCode = Math.max(versionCode, candidateCode);
          }
        }
        if (rel.published_at) publishedAt = String(rel.published_at);
        if (rel.body) releaseNotes = String(rel.body).trim().slice(0, 1200);
        if (Array.isArray(rel.assets)) {
          for (const asset of rel.assets) {
            const lower = String(asset.name || '').toLowerCase();
            let key: UpdatePlatformKey | null = null;
            if (lower.endsWith('.apk')) key = 'android';
            else if (lower.endsWith('.ipa')) key = 'ios';
            else if (lower.endsWith('.exe')) key = 'windows';
            else if (lower.endsWith('.dmg')) key = 'macos';
            else if (lower.endsWith('.appimage')) key = 'linux';
            else if (lower.includes('delta-web') && lower.endsWith('.zip')) key = 'delta';
            if (key && isAllowedReleaseHttpsUrl(asset.browser_download_url)) {
              assetMap[key].upstreamUrl = asset.browser_download_url;
              assetMap[key].available = true;
              if (typeof asset.size === 'number' && asset.size > 0) {
                assetMap[key].sizeBytes = Math.round(asset.size);
              }
            }
          }
        }
        source = 'release-api';
      }
    } catch {
      // Keep local manifest / canonical fallback without failing caller
    }

    // 3. Always try fetching remote update-manifest.json for exact versionCode & sha256
    try {
      const mRes = await fetch(`${baseDl}/update-manifest.json`, {
        headers: { 'User-Agent': 'FareedHusseinQuran-UpdateProxy/2.0.0' },
        signal: AbortSignal.timeout(6000),
      });
      if (mRes.ok) {
        const m = (await mRes.json()) as {
          versionName?: string;
          versionCode?: number;
          minNativeVersionCode?: number;
          builtAt?: string;
          updateStrategy?: {
            deltaUiOnly?: { estimatedBytes?: number; sha256?: string };
            fullNativeApk?: { sizeBytes?: number };
          };
        };
        if (m.versionName) {
          const candidateVer = sanitizeVersionToken(m.versionName);
          if (versionToCodeFallback(candidateVer) >= versionCode) {
            versionName = candidateVer;
          }
        }
        if (typeof m.versionCode === 'number' && Number.isFinite(m.versionCode)) {
          versionCode = Math.max(versionCode, Math.round(m.versionCode));
        }
        if (typeof m.minNativeVersionCode === 'number' && Number.isFinite(m.minNativeVersionCode)) {
          minNativeVersionCode = Math.max(localVersionCode, Math.round(m.minNativeVersionCode));
        }
        if (m.builtAt && !publishedAt) publishedAt = String(m.builtAt);
        if (m.updateStrategy?.deltaUiOnly?.estimatedBytes) {
          assetMap.delta.sizeBytes = Math.round(m.updateStrategy.deltaUiOnly.estimatedBytes);
        }
        if (m.updateStrategy?.deltaUiOnly?.sha256) {
          assetMap.delta.sha256 = String(m.updateStrategy.deltaUiOnly.sha256);
        }
        if (m.updateStrategy?.fullNativeApk?.sizeBytes && assetMap.android.sizeBytes === 0) {
          assetMap.android.sizeBytes = Math.round(m.updateStrategy.fullNativeApk.sizeBytes);
        }
      }
    } catch {
      // Non-fatal
    }

    // Ensure every filename includes the resolved version string
    (Object.keys(PLATFORM_ASSET_SPEC) as UpdatePlatformKey[]).forEach((key) => {
      assetMap[key].filename = buildVersionedAssetFilename(key, versionName);
    });

    const payload: CachedLatestUpdate['payload'] = {
      ok: true,
      source,
      versionName,
      versionCode,
      minNativeVersionCode,
      publishedAt,
      releaseNotes,
      assets: assetMap,
    };

    appUpdateCache = { fetchedAt: Date.now(), payload };
    return payload;
  }

  app.get('/api/app-update/latest', async (req: Request, res: Response) => {
    try {
      const force = req.query.refresh === '1';
      const data = await resolveLatestAppUpdate(force);
      res.setHeader('Cache-Control', 'public, max-age=120');
      return res.json(data);
    } catch {
      return res.status(502).json({
        ok: false,
        error: 'تعذر جلب معلومات التحديث الآن.',
      });
    }
  });

  app.get('/api/app-update/download/:platform', async (req: Request, res: Response) => {
    const rawPlat = String(req.params.platform || '').trim().toLowerCase();
    if (!(rawPlat in PLATFORM_ASSET_SPEC)) {
      return res.status(400).json({ error: 'منصة التنزيل غير مدعومة.' });
    }
    const platform = rawPlat as UpdatePlatformKey;
    const spec = PLATFORM_ASSET_SPEC[platform];

    try {
      const latest = await resolveLatestAppUpdate(false);
      const asset = latest.assets[platform];
      const upstreamUrl = isAllowedReleaseHttpsUrl(asset?.upstreamUrl)
        ? asset.upstreamUrl
        : `https://github.com/${APP_RELEASES_REPO}/releases/latest/download/${spec.canonical}`;
      const filename = buildVersionedAssetFilename(platform, latest.versionName);

      // Try streaming with versioned Content-Disposition filename so browsers never rename to duplicates
      const upstream = await fetch(upstreamUrl, {
        headers: { 'User-Agent': 'FareedHusseinQuran-UpdateProxy/2.0.0' },
        redirect: 'follow',
        signal: AbortSignal.timeout(25000),
      });

      if (!upstream.ok || !upstream.body) {
        return res.redirect(302, upstreamUrl);
      }

      const safeContentType = spec.contentType;
      res.setHeader('Content-Type', safeContentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      const contentLen = upstream.headers.get('content-length');
      if (contentLen && /^\d+$/.test(contentLen)) {
        res.setHeader('Content-Length', contentLen);
      }

      const reader = upstream.body.getReader();
      req.on('close', () => {
        reader.cancel().catch(() => {});
      });

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) res.write(Buffer.from(value));
      }
      return res.end();
    } catch {
      const fallbackUrl = `https://github.com/${APP_RELEASES_REPO}/releases/latest/download/${spec.canonical}`;
      if (!res.headersSent) {
        return res.redirect(302, fallbackUrl);
      }
      return res.end();
    }
  });

  // Explicit JSON 404 for unknown API or media paths (prevents returning HTML SPA fallback)
  app.all(['/api/*', '/uploads/*', '/audio/*'], (_req, res) => {
    res.status(404).json({ error: 'المسار غير موجود.' });
  });

  // Express JSON error handler for oversized uploads or malformed JSON payloads
  app.use((err: { type?: string; status?: number }, req: Request, res: Response, next: express.NextFunction) => {
    if (res.headersSent) return next(err);
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      return res.status(413).json({ error: 'حجم الملف يتجاوز الحد المسموح به للرفع.' });
    }
    if (err?.type === 'entity.parse.failed' || err?.status === 400) {
      return res.status(400).json({ error: 'صيغة الطلب المرسل غير صالحة.' });
    }
    if (req.path.startsWith('/api/')) {
      return res.status(500).json({ error: 'حدث خطأ داخلي في الخادم.' });
    }
    return next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.ENABLE_HMR === 'true',
        ws: process.env.ENABLE_HMR === 'true' ? {} : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
