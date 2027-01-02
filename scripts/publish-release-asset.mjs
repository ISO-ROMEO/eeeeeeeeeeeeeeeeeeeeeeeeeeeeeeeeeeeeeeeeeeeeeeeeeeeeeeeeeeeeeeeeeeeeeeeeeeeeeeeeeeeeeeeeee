#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ALLOWED_ASSET_RE =
  /\.(apk|ipa|exe|dmg|appimage)$|^update-manifest\.json$|^FareedHusseinQuran-delta-web.*\.zip$/i;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isAssetForVersion(name, appVersion) {
  const lower = String(name || '').toLowerCase();
  if (lower === 'update-manifest.json') return true;
  const ver = String(appVersion || '').trim().replace(/^v/i, '').toLowerCase();
  if (!ver) return true;
  const verRe = new RegExp(`(?:^|[^0-9a-z])v?${escapeRegex(ver)}(?:[^0-9a-z]|$)`, 'i');
  return verRe.test(lower);
}

export async function fetchWithRetry(url, options, label, attempts = 4) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      const r = await fetch(url, options);
      if (r.ok || r.status === 404) return r;
      if (r.status >= 500 || r.status === 429 || r.status === 409) {
        console.warn(`::warning::${label} attempt ${i}/${attempts} got HTTP ${r.status}; retrying...`);
        await sleep(1200 * i + Math.floor(Math.random() * 600));
        continue;
      }
      return r;
    } catch (err) {
      lastErr = err;
      console.warn(`::warning::${label} attempt ${i}/${attempts} network error: ${err.message}`);
      if (i < attempts) {
        await sleep(1200 * i + Math.floor(Math.random() * 600));
      }
    }
  }
  throw lastErr || new Error(`${label} failed after ${attempts} attempts`);
}

function buildHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'fareed-hussein-release-publisher',
  };
}

const DEFAULT_RELEASE_NOTES = 'تحسينات وإصلاح بعض الأخطاء';
const FORBIDDEN_NOTES_RE = /(?:ثغرة|ثغرات|أمان|امان|اختراق|security|vulnerability|vulnerabilities|cve-\d+)/i;

function loadReleaseNotes(appVersion) {
  const safeVer = String(appVersion || '').trim().replace(/^v/i, '');
  if (!safeVer) return DEFAULT_RELEASE_NOTES;
  const notesPath = path.resolve('release-notes', `v${safeVer}.md`);
  if (!fs.existsSync(notesPath)) return DEFAULT_RELEASE_NOTES;
  const raw = fs.readFileSync(notesPath, 'utf8').trim();
  if (!raw || FORBIDDEN_NOTES_RE.test(raw)) return DEFAULT_RELEASE_NOTES;
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 3);
  return lines.length > 0 ? lines.join('\n') : DEFAULT_RELEASE_NOTES;
}

async function ensureRelease({ repo, token, tag, targetCommitish, name, body }) {
  const headers = buildHeaders(token);
  const byTagUrl = `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`;

  for (let attempt = 1; attempt <= 5; attempt++) {
    const getRes = await fetchWithRetry(byTagUrl, { headers }, `Fetch release ${repo}@${tag}`);
    if (getRes.ok) return getRes.json();

    if (getRes.status === 404) {
      const createRes = await fetchWithRetry(
        `https://api.github.com/repos/${repo}/releases`,
        {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tag_name: tag,
            ...(targetCommitish ? { target_commitish: targetCommitish } : {}),
            name,
            body: body || DEFAULT_RELEASE_NOTES,
            draft: false,
            prerelease: false,
            make_latest: 'true',
          }),
        },
        `Create release ${repo}@${tag}`
      );
      if (createRes.ok) return createRes.json();
      const errText = await createRes.text();
      // Another platform job may have created the exact same tag concurrently
      if (createRes.status === 422 && /already_exists/i.test(errText)) {
        await sleep(1000 + Math.floor(Math.random() * 1200));
        continue;
      }
      if (createRes.status === 403 || createRes.status === 401) {
        console.error(
          `::error::Create release failed (${createRes.status}) on ${repo}. Verify token has Contents: Read and write permission.`
        );
      }
      throw new Error(`Create release failed on ${repo}: ${createRes.status} ${errText}`);
    }

    const errBody = await getRes.text();
    throw new Error(`Fetch release failed on ${repo}: ${getRes.status} ${errBody}`);
  }
  throw new Error(`Could not resolve or create release ${repo}@${tag} after concurrent retries.`);
}

async function publishAssetsToRepo({
  repo,
  token,
  tag,
  appVersion,
  filesDir,
  targetCommitish,
  cleanupOldReleases = false,
}) {
  const headers = buildHeaders(token);
  const currentFiles = fs
    .readdirSync(filesDir)
    .filter((f) => ALLOWED_ASSET_RE.test(f) && fs.statSync(path.join(filesDir, f)).isFile());

  if (currentFiles.length === 0) {
    console.warn(`::warning::No matching installer assets found in ${filesDir} for ${repo}.`);
    return;
  }

  let release = await ensureRelease({
    repo,
    token,
    tag,
    targetCommitish,
    name: `القارئ فريد حسين — ${tag}`,
    body: loadReleaseNotes(appVersion),
  });
  const uploadBase = String(release.upload_url || '').replace(/\{.*$/, '');
  const existing = Array.isArray(release.assets) ? release.assets : [];

  // Only remove stale assets from older versions; preserve other platforms' current-version files!
  for (const old of existing) {
    const oldName = String(old.name || '');
    if (!isAssetForVersion(oldName, appVersion)) {
      const del = await fetchWithRetry(
        `https://api.github.com/repos/${repo}/releases/assets/${old.id}`,
        { method: 'DELETE', headers },
        `Delete superseded asset ${oldName}`
      );
      if (del.ok || del.status === 404) {
        console.log(`Removed superseded/legacy asset: ${oldName}`);
      }
    }
  }

  for (const file of currentFiles) {
    const full = path.join(filesDir, file);
    const data = fs.readFileSync(full);
    let uploaded = false;

    for (let attempt = 1; attempt <= 4; attempt++) {
      const old = (Array.isArray(release.assets) ? release.assets : []).find((a) => a.name === file);
      if (old) {
        const del = await fetchWithRetry(
          `https://api.github.com/repos/${repo}/releases/assets/${old.id}`,
          { method: 'DELETE', headers },
          `Delete existing ${file}`
        );
        if (!del.ok && del.status !== 404) {
          console.warn(
            `::warning::Could not delete previous asset ${file} (HTTP ${del.status}); retrying upload.`
          );
        }
      }

      const up = await fetchWithRetry(
        `${uploadBase}?name=${encodeURIComponent(file)}`,
        {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type': 'application/octet-stream',
            'Content-Length': String(data.length),
          },
          body: data,
        },
        `Upload ${file}`
      );

      if (up.ok) {
        console.log(`Published ${file} (${data.length} bytes) to ${repo}@${tag}`);
        uploaded = true;
        break;
      }

      const body = await up.text();
      if (up.status === 422 && /already_exists/i.test(body) && attempt < 4) {
        // Re-fetch release metadata so we get the latest asset id before deleting/re-uploading
        const refreshed = await fetchWithRetry(
          `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`,
          { headers },
          `Refresh release ${repo}@${tag}`
        );
        if (refreshed.ok) release = await refreshed.json();
        await sleep(800 * attempt + Math.floor(Math.random() * 500));
        continue;
      }
      if (up.status === 403 || up.status === 401) {
        console.error(
          `::error::Upload ${file} failed (${up.status}) on ${repo}. Verify token has Contents: Read and write permission.`
        );
      }
      throw new Error(`Upload ${file} failed on ${repo}: ${up.status} ${body}`);
    }

    if (!uploaded) {
      throw new Error(`Upload ${file} failed on ${repo} after concurrent retries.`);
    }
  }

  if (cleanupOldReleases) {
    const listRes = await fetchWithRetry(
      `https://api.github.com/repos/${repo}/releases?per_page=100`,
      { headers },
      `List releases on ${repo}`
    );
    if (listRes.ok) {
      const allReleases = await listRes.json();
      for (const rel of Array.isArray(allReleases) ? allReleases : []) {
        if (rel.id === release.id || rel.tag_name === tag) continue;
        const delRel = await fetchWithRetry(
          `https://api.github.com/repos/${repo}/releases/${rel.id}`,
          { method: 'DELETE', headers },
          `Delete old release ${rel.tag_name}`
        );
        if (delRel.ok || delRel.status === 404) {
          console.log(`Replaced & removed old release: ${rel.tag_name}`);
        }
      }
    }
  }
}

function copyDirRecursive(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(src, dst, { recursive: true });
}

function buildGitAuthEnv(token) {
  const basic = Buffer.from(`x-access-token:${token}`, 'utf8').toString('base64');
  return {
    ...process.env,
    GIT_TERMINAL_PROMPT: '0',
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${basic}`,
  };
}

function updatePublicDownloadHub({ publicRepo, token, tag, appVersion, filesDir, platformLabel }) {
  const remoteUrl = `https://github.com/${publicRepo}.git`;
  const gitEnv = buildGitAuthEnv(token);
  const tmpBase = fs.mkdtempSync(path.join(os.tmpdir(), 'fh-dl-hub-'));
  const siteDir = path.join(tmpBase, 'site');

  try {
    let cloned = false;
    try {
      execFileSync('git', ['clone', '--depth', '1', '--branch', 'gh-pages', remoteUrl, siteDir], {
        stdio: 'pipe',
        env: gitEnv,
      });
      cloned = true;
    } catch (cloneErr) {
      const reason = cloneErr instanceof Error ? cloneErr.message : String(cloneErr);
      console.warn(`::warning::Could not clone existing gh-pages branch on ${publicRepo}; initializing fresh branch (${reason.slice(0, 180)}).`);
      fs.mkdirSync(siteDir, { recursive: true });
      execFileSync('git', ['init', '-b', 'gh-pages'], { cwd: siteDir, stdio: 'pipe' });
    }

    fs.mkdirSync(path.join(siteDir, 'assets', 'images'), { recursive: true });
    fs.mkdirSync(path.join(siteDir, '.well-known'), { recursive: true });

    const buildTs = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const buildEpoch = `${Date.now()}`;

    const rawDownloadHtml = fs.readFileSync(path.resolve('public/download.html'), 'utf8');
    const stampedHtml = rawDownloadHtml
      .replace(/__RELEASES_REPO__/g, publicRepo)
      .replace(/__BUILD_TIMESTAMP__/g, buildTs);
    fs.writeFileSync(path.join(siteDir, 'index.html'), stampedHtml, 'utf8');

    for (const file of [
      'app-icon-512.png',
      'apple-touch-icon.png',
      'icon.svg',
      'pwa-192x192.png',
      'auth-action.html',
    ]) {
      const src = path.resolve('public', file);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(siteDir, file));
      }
    }

    const emailPortraitSrc = path.resolve('public/assets/images/reciter-portrait-256.webp');
    if (fs.existsSync(emailPortraitSrc)) {
      fs.copyFileSync(emailPortraitSrc, path.join(siteDir, 'assets/images/reciter-portrait-256.webp'));
    }

    for (const folder of ['screens', 'showcase', 'gallery']) {
      copyDirRecursive(
        path.resolve('public/assets/images', folder),
        path.join(siteDir, 'assets/images', folder)
      );
    }

    // Preserve real assetlinks.json from Android when another platform publishes later
    const newAssetLinks = path.join(filesDir, 'assetlinks.json');
    const siteAssetLinks = path.join(siteDir, '.well-known/assetlinks.json');
    if (fs.existsSync(newAssetLinks)) {
      fs.copyFileSync(newAssetLinks, siteAssetLinks);
    } else if (!fs.existsSync(siteAssetLinks) && fs.existsSync(path.resolve('public/.well-known/assetlinks.json'))) {
      fs.copyFileSync(path.resolve('public/.well-known/assetlinks.json'), siteAssetLinks);
    }

    const aasaSrc = path.resolve('public/.well-known/apple-app-site-association');
    if (fs.existsSync(aasaSrc)) {
      fs.copyFileSync(aasaSrc, path.join(siteDir, '.well-known/apple-app-site-association'));
    }

    // Update manifest when Android publishes; otherwise keep only if it matches the current version
    const newManifest = path.join(filesDir, 'update-manifest.json');
    const siteManifest = path.join(siteDir, 'update-manifest.json');
    if (fs.existsSync(newManifest)) {
      fs.copyFileSync(newManifest, siteManifest);
    } else if (fs.existsSync(siteManifest)) {
      try {
        const existingManifest = JSON.parse(fs.readFileSync(siteManifest, 'utf8'));
        const existingVer = String(existingManifest.versionName || '').trim().replace(/^v/i, '');
        if (existingVer !== appVersion) {
          fs.rmSync(siteManifest, { force: true });
        }
      } catch (manifestErr) {
        console.warn(`::warning::Removing unreadable existing update-manifest.json on gh-pages: ${manifestErr?.message || manifestErr}`);
        fs.rmSync(siteManifest, { force: true });
      }
    }

    fs.writeFileSync(
      path.join(siteDir, 'build-info.json'),
      JSON.stringify({
        builtAt: buildTs,
        epochMs: Number(buildEpoch),
        version: appVersion,
        tag,
        lastPlatform: platformLabel,
        source: 'github-release',
      }) + '\n',
      'utf8'
    );
    fs.writeFileSync(path.join(siteDir, '.nojekyll'), '', 'utf8');

    execFileSync('git', ['config', 'user.name', 'github-actions[bot]'], { cwd: siteDir });
    execFileSync(
      'git',
      ['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'],
      { cwd: siteDir }
    );
    execFileSync('git', ['add', '-A'], { cwd: siteDir });
    execFileSync(
      'git',
      ['commit', '-m', `chore: publish ${platformLabel} for ${tag}`],
      { cwd: siteDir, stdio: 'pipe' }
    );

    if (cloned) {
      execFileSync('git', ['push', 'origin', 'gh-pages'], { cwd: siteDir, stdio: 'pipe', env: gitEnv });
    } else {
      execFileSync('git', ['push', '--force', remoteUrl, 'gh-pages'], { cwd: siteDir, stdio: 'pipe', env: gitEnv });
    }
    console.log(`Updated download hub on ${publicRepo}@gh-pages (${platformLabel}, ${tag})`);
    return true;
  } catch (err) {
    const stderr = err?.stderr ? String(err.stderr) : '';
    const msg = `${err?.message || ''} ${stderr}`;
    if (/nothing to commit/i.test(msg)) {
      console.log(`Download hub already up to date for ${platformLabel} (${tag}).`);
      return true;
    }
    if (/non-fast-forward|fetch first|rejected|failed to push/i.test(msg)) {
      return false;
    }
    throw err;
  } finally {
    fs.rmSync(tmpBase, { recursive: true, force: true });
  }
}

async function updatePublicDownloadHubWithRetry(opts) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const ok = updatePublicDownloadHub(opts);
    if (ok) return;
    console.warn(
      `::warning::Concurrent gh-pages push detected (${opts.platformLabel}), retrying (${attempt}/6)...`
    );
    await sleep(1500 * attempt + Math.floor(Math.random() * 1200));
  }
  throw new Error(`Failed updating ${opts.publicRepo}@gh-pages after 6 concurrent push retries.`);
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY || '';
  const githubToken = process.env.GITHUB_TOKEN || '';
  const publicRepo = process.env.PUBLIC_RELEASES_REPO || 'ISO-ROMEO/FARIED-DOWNLOADER-APP';
  const publicToken = process.env.PUBLIC_RELEASES_TOKEN || '';
  const tag = (process.env.RELEASE_TAG || '').trim();
  const appVersion = (process.env.APP_VER || '').trim().replace(/^v/i, '');
  const platformLabel = (process.env.PLATFORM_LABEL || 'platform').trim();
  const filesDir = path.resolve(process.env.RELEASE_FILES_DIR || 'installers-only');
  const cleanupOldReleases = process.env.CLEANUP_OLD_RELEASES === 'true';

  if (!tag || !appVersion) {
    throw new Error('RELEASE_TAG and APP_VER are required.');
  }
  if (!fs.existsSync(filesDir)) {
    throw new Error(`Release files directory does not exist: ${filesDir}`);
  }

  // 1) Publish immediately to this repository's GitHub Release
  if (repo && githubToken) {
    await publishAssetsToRepo({
      repo,
      token: githubToken,
      tag,
      appVersion,
      filesDir,
      cleanupOldReleases: false,
    });
  } else {
    console.warn('::warning::GITHUB_REPOSITORY or GITHUB_TOKEN missing; skipping current-repo release publish.');
  }

  // 2) Mirror download hub & platform installer immediately to public releases repo
  if (!publicToken) {
    console.log(`PUBLIC_RELEASES_TOKEN not configured; skipping public mirror to ${publicRepo}.`);
    return;
  }

  await updatePublicDownloadHubWithRetry({
    publicRepo,
    token: publicToken,
    tag,
    appVersion,
    filesDir,
    platformLabel,
  });

  await publishAssetsToRepo({
    repo: publicRepo,
    token: publicToken,
    tag,
    appVersion,
    filesDir,
    targetCommitish: 'gh-pages',
    cleanupOldReleases,
  });
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`::error::${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
