#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_ID, computeVersionCode } from './configure-android-release.mjs';
import { signManifest } from './sign-update-manifest.mjs';

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function walkFiles(dir, baseDir = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, baseDir, out);
    } else if (entry.isFile()) {
      out.push({
        full,
        rel: path.relative(baseDir, full).replace(/\\/g, '/'),
        size: fs.statSync(full).size,
      });
    }
  }
  return out;
}

/**
 * Builds a pure, account-free update manifest and audio pack inventory.
 * Never includes credentials, tokens, user profiles, bookmarks, or private data.
 */
export function buildUpdateManifest({
  rootDir = process.cwd(),
  distDir = path.join(rootDir, 'dist'),
  env = process.env,
  signedForInPlaceUpdate = false,
  deltaZipName = 'FareedHusseinQuran-delta-web.zip',
  deltaSizeBytes = 0,
  deltaSha256 = '',
  fullApkName = 'FareedHusseinQuran-release.apk',
  fullApkSizeBytes = 0,
  fullApkSha256 = '',
} = {}) {
  const pkgPath = path.join(rootDir, 'package.json');
  const pkg = fs.existsSync(pkgPath)
    ? JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    : { version: '2.0.0' };

  const versionCode = computeVersionCode(env);
  const versionName = pkg.version || '2.0.0';

  const recitationsDir = fs.existsSync(path.join(distDir, 'audio/recitations'))
    ? path.join(distDir, 'audio/recitations')
    : path.join(rootDir, 'public/audio/recitations');

  const bundledSurahs = [];
  if (fs.existsSync(recitationsDir)) {
    for (const file of fs.readdirSync(recitationsDir).sort()) {
      const m = /^surah-(\d{1,3})\.(mp3|m4a|ogg|opus|wav)$/i.exec(file);
      if (!m) continue;
      const full = path.join(recitationsDir, file);
      const stat = fs.statSync(full);
      bundledSurahs.push({
        surahNumber: Number(m[1]),
        fileName: file,
        relativePath: `audio/recitations/${file}`,
        sizeBytes: stat.size,
        sha256: sha256File(full),
        bundled: true,
      });
    }
  }

  const isBrowserOnlyAsset = (rel) =>
    rel === 'download.html' ||
    rel.startsWith('assets/images/gallery/') ||
    rel.startsWith('assets/images/showcase/') ||
    rel.startsWith('assets/images/screens/');

  const allDistFiles = walkFiles(distDir);
  const webOnlyBytes = allDistFiles
    .filter(
      (f) =>
        !f.rel.startsWith('audio/') &&
        !f.rel.startsWith('assets/aistudio/') &&
        !isBrowserOnlyAsset(f.rel)
    )
    .reduce((sum, f) => sum + f.size, 0);
  const audioBytes = allDistFiles
    .filter((f) => f.rel.startsWith('audio/'))
    .reduce((sum, f) => sum + f.size, 0);

  const notesPath = path.join(rootDir, 'release-notes', `v${versionName}.md`);
  const forbiddenRe = /(?:ثغرة|ثغرات|أمان|امان|اختراق|security|vulnerability|vulnerabilities|cve-\d+)/i;
  let releaseNotes = 'تحسينات وإصلاح بعض الأخطاء';
  if (fs.existsSync(notesPath)) {
    const rawNotes = fs.readFileSync(notesPath, 'utf8').trim();
    if (rawNotes && !forbiddenRe.test(rawNotes)) {
      const noteLines = rawNotes.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 3);
      if (noteLines.length > 0) releaseNotes = noteLines.join('\n');
    }
  }

  return {
    schemaVersion: 1,
    appId: APP_ID,
    versionName,
    versionCode,
    minNativeVersionCode: Number(env.MIN_NATIVE_VERSION_CODE) || 2000,
    builtAt: new Date().toISOString(),
    releaseNotes,
    signedForInPlaceUpdate: Boolean(signedForInPlaceUpdate),
    includesUserAccounts: false,
    updateStrategy: {
      deltaUiOnly: {
        artifact: deltaZipName,
        estimatedBytes: deltaSizeBytes || webOnlyBytes,
        sha256: deltaSha256,
        excludes: [
          'audio/**',
          'assets/aistudio/**',
          'download.html',
          'assets/images/gallery/**',
          'assets/images/showcase/**',
          'assets/images/screens/**',
        ],
        note: 'Lightweight web/content update pack for UI, Quran text, Azkar, and feature updates without re-downloading bundled MP3 audio or browser-only gallery assets.',
      },
      fullNativeApk: {
        artifact: fullApkName,
        sizeBytes: fullApkSizeBytes,
        sha256: fullApkSha256,
        requiresSameSigningKey: true,
        note: signedForInPlaceUpdate
          ? 'Signed with persistent project keystore — installs directly over previous signed versions without uninstalling.'
          : 'Debug-signed build — Android requires uninstalling previous builds signed with a different key. Configure ANDROID_KEYSTORE_BASE64 secrets for seamless in-place updates.',
      },
    },
    sizeBreakdown: {
      webOnlyBytes,
      audioBytes,
      totalDistBytes: webOnlyBytes + audioBytes,
    },
    bundledSurahs,
  };
}

function tryCreateDeltaZip(distDir, outputZipPath) {
  if (!fs.existsSync(distDir)) return { created: false, sizeBytes: 0, sha256: '' };
  if (fs.existsSync(outputZipPath)) {
    fs.rmSync(outputZipPath, { force: true });
  }
  try {
    execFileSync(
      'zip',
      [
        '-r',
        '-q',
        outputZipPath,
        '.',
        '-x',
        'audio/*',
        'audio/**/*',
        'assets/aistudio/*',
        'assets/aistudio/**/*',
        'download.html',
        'assets/images/gallery/*',
        'assets/images/gallery/**/*',
        'assets/images/showcase/*',
        'assets/images/showcase/**/*',
        'assets/images/screens/*',
        'assets/images/screens/**/*',
      ],
      { cwd: distDir, stdio: 'ignore' }
    );
    const stat = fs.statSync(outputZipPath);
    return {
      created: true,
      sizeBytes: stat.size,
      sha256: sha256File(outputZipPath),
    };
  } catch (err) {
    console.warn(
      `[build-update-pack] Failed to create delta zip at ${outputZipPath}:`,
      err instanceof Error ? err.message : String(err)
    );
    return { created: false, sizeBytes: 0, sha256: '' };
  }
}

function main() {
  const rootDir = process.cwd();
  const distDir = path.join(rootDir, 'dist');
  const outArgIdx = process.argv.indexOf('--out');
  const outDir =
    outArgIdx !== -1 && process.argv[outArgIdx + 1]
      ? path.resolve(rootDir, process.argv[outArgIdx + 1])
      : path.join(rootDir, 'artifacts/android');

  fs.mkdirSync(outDir, { recursive: true });

  const signedForInPlaceUpdate =
    Boolean(process.env.KEYSTORE_BASE64 && process.env.KEYSTORE_PASS) ||
    (fs.existsSync(path.join(rootDir, 'android/app/release.keystore')) &&
      Boolean(process.env.KEYSTORE_PASS));

  const pkgPath = path.join(rootDir, 'package.json');
  const pkg = fs.existsSync(pkgPath)
    ? JSON.parse(fs.readFileSync(pkgPath, 'utf8'))
    : { version: '2.0.0' };
  const safeVersion = String(pkg.version || '2.0.0')
    .trim()
    .replace(/^v/i, '')
    .replace(/[^0-9A-Za-z._-]/g, '') || '2.0.0';

  const versionedApk = path.join(outDir, `FareedHusseinQuran-v${safeVersion}.apk`);
  const anyVersionedApk = fs
    .readdirSync(outDir)
    .find((f) => /^FareedHusseinQuran-v.+\.apk$/i.test(f));
  const primaryApk = path.join(outDir, 'FareedHusseinQuran.apk');
  const releaseApk = path.join(outDir, 'FareedHusseinQuran-release.apk');
  const debugApk = path.join(outDir, 'FareedHusseinQuran-debug.apk');
  const activeApk = fs.existsSync(versionedApk)
    ? versionedApk
    : anyVersionedApk
      ? path.join(outDir, anyVersionedApk)
      : fs.existsSync(primaryApk)
        ? primaryApk
        : fs.existsSync(releaseApk)
          ? releaseApk
          : fs.existsSync(debugApk)
            ? debugApk
            : null;

  const deltaZipName = `FareedHusseinQuran-delta-web-v${safeVersion}.zip`;
  const deltaZipPath = path.join(outDir, deltaZipName);
  // Replace any older delta zips so only the single latest update pack remains
  for (const f of fs.readdirSync(outDir)) {
    if (/^FareedHusseinQuran-delta-web.*\.zip$/i.test(f) && f !== deltaZipName) {
      fs.rmSync(path.join(outDir, f), { force: true });
    }
  }
  const zipRes = tryCreateDeltaZip(distDir, deltaZipPath);
  const fullApkSha256 = activeApk ? sha256File(activeApk) : '';

  const manifest = buildUpdateManifest({
    rootDir,
    distDir,
    env: process.env,
    signedForInPlaceUpdate,
    deltaZipName,
    deltaSizeBytes: zipRes.sizeBytes,
    deltaSha256: zipRes.sha256,
    fullApkName: activeApk ? path.basename(activeApk) : `FareedHusseinQuran-v${safeVersion}.apk`,
    fullApkSizeBytes: activeApk ? fs.statSync(activeApk).size : 0,
    fullApkSha256,
  });

  const rawSigningKey = String(process.env.UPDATE_SIGNING_KEY || '')
    .replace(/\\n/g, '\n')
    .trim();
  const finalManifest = rawSigningKey ? signManifest(manifest, rawSigningKey) : manifest;

  fs.writeFileSync(
    path.join(outDir, 'update-manifest.json'),
    JSON.stringify(finalManifest, null, 2),
    'utf8'
  );

  fs.writeFileSync(
    path.join(outDir, 'FareedHusseinQuran-audio-pack.json'),
    JSON.stringify(
      {
        schemaVersion: 1,
        appId: manifest.appId,
        versionName: manifest.versionName,
        versionCode: manifest.versionCode,
        includesUserAccounts: false,
        bundledSurahs: manifest.bundledSurahs,
      },
      null,
      2
    ),
    'utf8'
  );

  // Also place update-manifest.json inside dist/ when dist exists so web/PWA can read version metadata offline
  if (fs.existsSync(distDir)) {
    fs.writeFileSync(
      path.join(distDir, 'update-manifest.json'),
      JSON.stringify(finalManifest, null, 2),
      'utf8'
    );
  }

  console.log(
    JSON.stringify({
      ok: true,
      outDir,
      versionName: manifest.versionName,
      versionCode: manifest.versionCode,
      signedForInPlaceUpdate,
      deltaZipCreated: zipRes.created,
      deltaSizeBytes: zipRes.sizeBytes,
      fullApkSizeBytes: manifest.updateStrategy.fullNativeApk.sizeBytes,
      bundledSurahCount: manifest.bundledSurahs.length,
    })
  );
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main();
}
