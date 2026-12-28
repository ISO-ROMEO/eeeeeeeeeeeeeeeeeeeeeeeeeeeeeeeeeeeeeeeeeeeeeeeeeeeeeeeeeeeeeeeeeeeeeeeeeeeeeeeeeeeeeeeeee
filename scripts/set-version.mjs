#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

export function normalizeReleaseVersion(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const cleaned = raw.trim().replace(/^refs\/tags\//i, '').replace(/^v/i, '');
  if (!SEMVER_RE.test(cleaned)) {
    throw new Error(
      `Invalid release version "${raw}". Expected semver format like "2.1.0" or "v2.1.0".`
    );
  }
  return cleaned;
}

export function versionToCode(version, env = process.env) {
  const explicit = Number(env.ANDROID_VERSION_CODE);
  if (Number.isInteger(explicit) && explicit > 1) return explicit;
  const runNumber = Number(env.GITHUB_RUN_NUMBER);
  if (Number.isInteger(runNumber) && runNumber > 0) return 2000 + runNumber;
  const core = String(version || '2.0.0').split('-')[0].split('.');
  const major = Number(core[0]) || 2;
  const minor = Number(core[1]) || 0;
  const patch = Number(core[2]) || 0;
  return Math.max(2000, major * 1000 + minor * 100 + patch);
}

export function patchCargoTomlVersion(content, version) {
  return content.replace(
    /(\[package\](?:(?!\r?\n\[)[\s\S])*?\r?\nversion\s*=\s*")([^"]+)(")/,
    `$1${version}$3`
  );
}

export function patchDownloadHtmlVersion(html, version) {
  const v = version;
  let next = html;
  next = next.replace(/var currentVersion = '[^']+';/, `var currentVersion = '${v}';`);
  next = next.replace(/var MIN_RELEASE_VERSION = '[^']+';/, `var MIN_RELEASE_VERSION = '${v}';`);
  next = next.replace(
    /(id="primaryDownloadLabel"[^>]*>[^<]*?—\s*)v?[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?(<)/g,
    `$1v${v}$2`
  );
  next = next.replace(
    /(id="heroVersion"[^>]*>)[^<]+(<)/g,
    `$1${v}$2`
  );
  next = next.replace(
    /(id="metaVersion"[^>]*>)v?[^<]+(<)/g,
    `$1v${v}$2`
  );
  next = next.replace(
    /(id="footerVersion"[^>]*>)[^<]+(<)/g,
    `$1${v}$2`
  );
  next = next.replace(
    /FareedHusseinQuran-v[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?\.(apk|ipa|dmg|AppImage)/g,
    `FareedHusseinQuran-v${v}.$1`
  );
  next = next.replace(
    /FareedHusseinQuran-Setup-v[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?\.exe/g,
    `FareedHusseinQuran-Setup-v${v}.exe`
  );
  next = next.replace(
    /FareedHusseinQuran-delta-web-v[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?\.zip/g,
    `FareedHusseinQuran-delta-web-v${v}.zip`
  );
  return next;
}

export function applyVersionToWorkspace({
  rootDir = process.cwd(),
  version = '',
  dryRun = false,
  env = process.env,
} = {}) {
  const normalized = normalizeReleaseVersion(version);
  if (!normalized) {
    throw new Error('Release version is required.');
  }
  const updatedFiles = [];

  // 1. package.json
  const pkgPath = path.join(rootDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    const raw = fs.readFileSync(pkgPath, 'utf8');
    const pkg = JSON.parse(raw);
    if (pkg.version !== normalized) {
      pkg.version = normalized;
      if (!dryRun) {
        fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
      }
      updatedFiles.push('package.json');
    }
  }

  // 2. src-tauri/tauri.conf.json
  const tauriConfPath = path.join(rootDir, 'src-tauri/tauri.conf.json');
  if (fs.existsSync(tauriConfPath)) {
    const raw = fs.readFileSync(tauriConfPath, 'utf8');
    const conf = JSON.parse(raw);
    if (conf.version !== normalized) {
      conf.version = normalized;
      if (!dryRun) {
        fs.writeFileSync(tauriConfPath, `${JSON.stringify(conf, null, 2)}\n`, 'utf8');
      }
      updatedFiles.push('src-tauri/tauri.conf.json');
    }
  }

  // 3. src-tauri/Cargo.toml
  const cargoPath = path.join(rootDir, 'src-tauri/Cargo.toml');
  if (fs.existsSync(cargoPath)) {
    const raw = fs.readFileSync(cargoPath, 'utf8');
    const patched = patchCargoTomlVersion(raw, normalized);
    if (patched !== raw) {
      if (!dryRun) {
        fs.writeFileSync(cargoPath, patched, 'utf8');
      }
      updatedFiles.push('src-tauri/Cargo.toml');
    }
  }

  // 4. public/download.html
  const downloadHtmlPath = path.join(rootDir, 'public/download.html');
  if (fs.existsSync(downloadHtmlPath)) {
    const raw = fs.readFileSync(downloadHtmlPath, 'utf8');
    const patched = patchDownloadHtmlVersion(raw, normalized);
    if (patched !== raw) {
      if (!dryRun) {
        fs.writeFileSync(downloadHtmlPath, patched, 'utf8');
      }
      updatedFiles.push('public/download.html');
    }
  }

  return {
    version: normalized,
    tag: `v${normalized}`,
    versionCode: versionToCode(normalized, env),
    updatedFiles,
  };
}

function parseCliVersion(argv, rootDir) {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if ((arg === '--version' || arg === '-v' || arg === '--tag') && argv[i + 1]) {
      return argv[i + 1];
    }
    if (arg.startsWith('--version=')) return arg.slice('--version='.length);
    if (arg.startsWith('--tag=')) return arg.slice('--tag='.length);
    if (!arg.startsWith('-')) return arg;
  }
  const envVal = process.env.RELEASE_VERSION || process.env.RELEASE_TAG;
  if (envVal) return envVal;
  const pkgPath = path.join(rootDir, 'package.json');
  if (fs.existsSync(pkgPath)) {
    return JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version || '2.0.0';
  }
  return '2.0.0';
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const rootDir = process.cwd();
  const rawVer = parseCliVersion(args, rootDir);
  const result = applyVersionToWorkspace({ rootDir, version: rawVer, dryRun });
  if (args.includes('--github-output') && process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `version=${result.version}\ntag=${result.tag}\nversion_code=${result.versionCode}\n`,
      'utf8'
    );
  }
  console.log(JSON.stringify({ ok: true, dryRun, ...result }));
}
