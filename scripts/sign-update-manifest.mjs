#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Produces deterministic canonical JSON bytes for signing/verifying update-manifest.json
 * (excluding the `signature` field itself so sign & verify always agree).
 */
export function canonicalizeManifestPayload(manifest) {
  const clone = { ...manifest };
  delete clone.signature;
  const sortKeys = (val) => {
    if (Array.isArray(val)) return val.map(sortKeys);
    if (val && typeof val === 'object') {
      const sorted = {};
      for (const k of Object.keys(val).sort()) {
        sorted[k] = sortKeys(val[k]);
      }
      return sorted;
    }
    return val;
  };
  return Buffer.from(JSON.stringify(sortKeys(clone)), 'utf8');
}

export function generateEcdsaKeyPair() {
  return crypto.generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

export function signManifest(manifest, privateKeyPem) {
  const payload = canonicalizeManifestPayload(manifest);
  const sig = crypto.sign('sha256', payload, privateKeyPem);
  return {
    ...manifest,
    signature: {
      algorithm: 'SHA256withECDSA',
      curve: 'P-256',
      value: sig.toString('base64'),
    },
  };
}

export function verifyManifestSignature(manifest, publicKeyPem) {
  if (!manifest || typeof manifest !== 'object') return false;
  const sigObj = manifest.signature;
  if (
    !sigObj ||
    sigObj.algorithm !== 'SHA256withECDSA' ||
    typeof sigObj.value !== 'string' ||
    !sigObj.value.trim()
  ) {
    return false;
  }
  try {
    const payload = canonicalizeManifestPayload(manifest);
    return crypto.verify('sha256', payload, publicKeyPem, Buffer.from(sigObj.value, 'base64'));
  } catch {
    return false;
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--keygen')) {
    const pair = generateEcdsaKeyPair();
    process.stdout.write(
      `=== UPDATE_SIGNING_KEY (keep secret in GitHub Secrets) ===\n${pair.privateKey}\n` +
      `=== UPDATE_PUBLIC_KEY (embed in APK / verification) ===\n${pair.publicKey}\n`
    );
    return;
  }

  const signIdx = args.indexOf('--sign');
  if (signIdx !== -1 && args[signIdx + 1]) {
    const manifestPath = path.resolve(args[signIdx + 1]);
    const privateKeyPem = (process.env.UPDATE_SIGNING_KEY || '').replace(/\\n/g, '\n').trim();
    if (!privateKeyPem) {
      console.error('Missing UPDATE_SIGNING_KEY env var.');
      process.exit(1);
    }
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const signed = signManifest(manifest, privateKeyPem);
    fs.writeFileSync(manifestPath, JSON.stringify(signed, null, 2) + '\n', 'utf8');
    console.log(`[sign-update-manifest] Signed ${manifestPath}`);
    return;
  }

  const verifyIdx = args.indexOf('--verify');
  if (verifyIdx !== -1 && args[verifyIdx + 1] && args[verifyIdx + 2]) {
    const manifest = JSON.parse(fs.readFileSync(path.resolve(args[verifyIdx + 1]), 'utf8'));
    const pubKey = fs.readFileSync(path.resolve(args[verifyIdx + 2]), 'utf8');
    const ok = verifyManifestSignature(manifest, pubKey);
    if (!ok) {
      console.error('[sign-update-manifest] INVALID signature.');
      process.exit(1);
    }
    console.log('[sign-update-manifest] Signature verified.');
    return;
  }

  console.error('Usage: --keygen | --sign <manifest.json> | --verify <manifest.json> <public.pem>');
  process.exit(1);
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main();
}
