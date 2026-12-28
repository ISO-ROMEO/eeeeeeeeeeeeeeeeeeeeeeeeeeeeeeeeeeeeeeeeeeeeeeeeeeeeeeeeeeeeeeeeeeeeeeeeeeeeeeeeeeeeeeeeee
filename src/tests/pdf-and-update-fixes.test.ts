import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  evaluateAppUpdate,
  evaluateFirebaseAppUpdate,
  isNewerSemverVersion,
  type AppVersionInfo,
} from '../services/appUpdateChecker';

const root = process.cwd();

describe('PDF in-app viewer & semver/SHA update fixes', () => {
  const currentV2: AppVersionInfo = {
    nativeVersionCode: 2036,
    nativeVersionName: '2.0.0',
    otaVersionCode: 0,
    otaVersionName: '',
    effectiveVersionCode: 2036,
    effectiveVersionName: '2.0.0',
  };

  it('compares updates strictly by semver versionName, never by drifted versionCode', () => {
    expect(isNewerSemverVersion('2.0.0', '2.0.0')).toBe(false);
    expect(isNewerSemverVersion('2.0.1', '2.0.0')).toBe(true);
    expect(isNewerSemverVersion('1.9.9', '2.0.0')).toBe(false);

    // Same versionName (2.0.0) with higher CI run-number versionCode (2037 > 2036) => up_to_date
    const manifestEval = evaluateAppUpdate(currentV2, {
      schemaVersion: 1,
      appId: 'com.isoromeo.faridhussain.reader',
      versionName: '2.0.0',
      versionCode: 2037,
      minNativeVersionCode: 2000,
      builtAt: new Date().toISOString(),
    });
    expect(manifestEval.status).toBe('up_to_date');

    const fbEval = evaluateFirebaseAppUpdate(currentV2, {
      versionName: '2.0.0',
      versionCode: 2099,
      minNativeVersionCode: 2000,
      updatedAt: Date.now(),
    });
    expect(fbEval.status).toBe('up_to_date');

    // Strictly higher versionName (2.1.0) with lower versionCode (2000 < 2036) => update available
    const newerEval = evaluateAppUpdate(currentV2, {
      schemaVersion: 1,
      appId: 'com.isoromeo.faridhussain.reader',
      versionName: '2.1.0',
      versionCode: 2000,
      minNativeVersionCode: 2000,
      builtAt: new Date().toISOString(),
      updateStrategy: {
        deltaUiOnly: {
          artifact: 'FareedHusseinQuran-delta-web-v2.1.0.zip',
          estimatedBytes: 1_500_000,
          sha256: '  ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789  ',
        },
      },
    });
    expect(newerEval.status).toBe('delta_available');
    expect(newerEval.deltaSha256).toBe(
      'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789'
    );
  });

  it('hardens DeltaUpdatePlugin.java against CDN caching, bad redirects, HTML pages, and SHA mismatches', () => {
    const java = fs.readFileSync(
      path.join(root, 'scripts/android-native/DeltaUpdatePlugin.java'),
      'utf8'
    );
    expect(java).toContain('downloadWithShaRetry');
    expect(java).toContain('appendCacheBuster');
    expect(java).toContain('hasZipMagicBytes');
    expect(java).toContain('setUseCaches(false)');
    expect(java).toContain('Cache-Control');
    expect(java).toContain('Accept-Encoding');
    expect(java).toContain('ok200');
    expect(java).toContain('text/html');
    expect(java).toContain('فشل التحقق من سلامة الملف');
  });

  it('renders downloaded PDFs inside the app via pdfjs-dist instead of target=_blank blob links', () => {
    const reader = fs.readFileSync(path.join(root, 'src/components/InAppPdfReader.tsx'), 'utf8');
    expect(reader).toContain("from 'pdfjs-dist'");
    expect(reader).toContain('pdf.worker.min.mjs?url');
    expect(reader).toContain('GlobalWorkerOptions.workerSrc');
    expect(reader).toContain('<canvas');

    const booksPage = fs.readFileSync(path.join(root, 'src/pages/BooksPage.tsx'), 'utf8');
    expect(booksPage).toContain('InAppPdfReader');
    expect(booksPage).toContain('getCachedBookArrayBuffer');
    expect(booksPage).not.toContain('a.target = \'_blank\'');
    expect(booksPage).not.toContain('offlineBlobUrl');

    const store = fs.readFileSync(path.join(root, 'src/services/islamicLibraryStore.ts'), 'utf8');
    expect(store).toContain('getCachedBookArrayBuffer');
    expect(store).toContain('isPdfMagic');
    expect(store).toContain('isHtmlErrorResponse');
  });

  it('polishes AppUpdateModal to show distinct version labels, safe-area padding, and real artifact names', () => {
    const modal = fs.readFileSync(path.join(root, 'src/components/AppUpdateModal.tsx'), 'utf8');
    expect(modal).toContain('hasDistinctVersion');
    expect(modal).toContain('artifactDisplayName');
    expect(modal).toContain('var(--safe-bottom)');
    expect(modal).toContain('backdrop-blur-sm');
    expect(modal).toContain('isFullApk || Boolean(errorText)');
    expect(modal).not.toContain('→');
  });
});
