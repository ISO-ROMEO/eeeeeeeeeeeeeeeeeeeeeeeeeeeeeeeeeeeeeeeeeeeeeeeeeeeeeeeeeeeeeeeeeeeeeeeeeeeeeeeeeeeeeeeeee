import { describe, expect, it } from 'vitest';
import {
  generateEcdsaKeyPair,
  signManifest,
  verifyManifestSignature,
} from '../../scripts/sign-update-manifest.mjs';

describe('Update manifest ECDSA P-256 signing (S8)', () => {
  it('verifies validly signed manifests and rejects tampered payloads or wrong keys', () => {
    const pairA = generateEcdsaKeyPair();
    const pairB = generateEcdsaKeyPair();
    const manifest = {
      schemaVersion: 1,
      appId: 'com.isoromeo.faridhussain.reader',
      versionName: '2.0.1',
      versionCode: 2010,
      updateStrategy: {
        deltaUiOnly: {
          artifact: 'FareedHusseinQuran-delta-web-v2.0.1.zip',
          sha256: 'a'.repeat(64),
        },
      },
    };

    const signed = signManifest(manifest, pairA.privateKey);
    expect(signed.signature.algorithm).toBe('SHA256withECDSA');
    expect(verifyManifestSignature(signed, pairA.publicKey)).toBe(true);

    // Wrong public key must fail
    expect(verifyManifestSignature(signed, pairB.publicKey)).toBe(false);

    // Tampered sha256 or versionCode must fail
    expect(
      verifyManifestSignature(
        {
          ...signed,
          versionCode: 9999,
        },
        pairA.publicKey
      )
    ).toBe(false);

    // Unsigned manifest must fail
    expect(verifyManifestSignature(manifest, pairA.publicKey)).toBe(false);
  });
});
