import fs from 'node:fs';
import path from 'node:path';

const FORBIDDEN_RE = /(?:ثغرة|ثغرات|أمان|امان|اختراق|security|vulnerability|vulnerabilities|cve-\d+)/i;

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
  const version = String(pkg.version || '2.0.0').trim();
  const relPath = path.join('release-notes', `v${version}.md`);
  const fullPath = path.resolve(relPath);

  if (!fs.existsSync(fullPath)) {
    console.warn(`[release-notes] Missing ${relPath} — default fallback will be used.`);
    process.exit(0);
  }

  const content = fs.readFileSync(fullPath, 'utf8').trim();
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    console.error(`[release-notes] ${relPath} is empty.`);
    process.exit(1);
  }
  if (lines.length > 3) {
    console.error(`[release-notes] ${relPath} has ${lines.length} lines (max 3 allowed per U1).`);
    process.exit(1);
  }
  const match = content.match(FORBIDDEN_RE);
  if (match) {
    console.error(`[release-notes] Forbidden word "${match[0]}" found in ${relPath} (U3). Move security details to SECURITY_NOTES.md.`);
    process.exit(1);
  }

  console.log(`[release-notes] OK: ${relPath} (${lines.length} lines).`);
}

main();
