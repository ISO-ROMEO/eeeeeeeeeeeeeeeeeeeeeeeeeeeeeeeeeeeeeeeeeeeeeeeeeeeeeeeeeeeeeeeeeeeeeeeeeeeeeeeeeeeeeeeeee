import { describe, expect, it } from 'vitest';
import { isChunkLoadError } from '../utils/lazyWithRetry';

describe('lazyWithRetry helpers', () => {
  it('detects dynamic import and chunk loading failures', () => {
    expect(
      isChunkLoadError(
        new TypeError('Failed to fetch dynamically imported module: https://example.com/src/pages/ReelsPage.tsx')
      )
    ).toBe(true);
    expect(isChunkLoadError(new Error('ChunkLoadError: Loading chunk 12 failed'))).toBe(true);
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(true);
  });

  it('ignores unrelated runtime errors', () => {
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
    expect(isChunkLoadError('PERMISSION_DENIED')).toBe(false);
  });
});
