/**
 * Lightweight browser-native compression utilities for minimizing offline storage
 * and bandwidth (gzip for text/JSON caches + WebP/JPEG resizing for cover images).
 * Never caches raw video payloads locally.
 */

const GZIP_PREFIX = 'gz1:';

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function supportsGzipStreams(): boolean {
  return (
    typeof CompressionStream === 'function' &&
    typeof DecompressionStream === 'function'
  );
}

export async function compressTextForStorage(raw: string): Promise<string> {
  if (!raw || raw.length < 256 || !supportsGzipStreams()) return raw;
  try {
    const encoder = new TextEncoder();
    const cs = new CompressionStream('gzip');
    const writer = cs.writable.getWriter();
    const writeDone = writer.write(encoder.encode(raw)).then(() => writer.close());
    const compressedBuf = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    await writeDone;
    const encoded = `${GZIP_PREFIX}${uint8ToBase64(compressedBuf)}`;
    // Keep compressed output only if genuinely smaller than raw text
    return encoded.length < raw.length ? encoded : raw;
  } catch (err) {
    console.warn('[compression] compressTextForStorage failed:', err);
    return raw;
  }
}

export async function decompressTextFromStorage(stored: string): Promise<string> {
  if (!stored || !stored.startsWith(GZIP_PREFIX)) return stored;
  if (!supportsGzipStreams()) return '';
  try {
    const payload = base64ToUint8(stored.slice(GZIP_PREFIX.length));
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    const writeDone = writer.write(payload as BufferSource).then(() => writer.close());
    const decompressedBuf = await new Response(ds.readable).arrayBuffer();
    await writeDone;
    return new TextDecoder().decode(decompressedBuf);
  } catch (err) {
    console.warn('[compression] decompressTextFromStorage failed:', err);
    return '';
  }
}

export async function compressImageBlob(
  file: Blob,
  options: { maxDim?: number; quality?: number } = {}
): Promise<Blob> {
  const maxDim = options.maxDim ?? 960;
  const quality = options.quality ?? 0.72;
  if (typeof document === 'undefined' || typeof createImageBitmap !== 'function') {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap.close();
      return file;
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();

    const webp = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', quality)
    );
    if (webp && webp.size > 0 && webp.size < file.size) {
      return webp;
    }
    const jpeg = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality)
    );
    if (jpeg && jpeg.size > 0 && jpeg.size < file.size) {
      return jpeg;
    }
    return file;
  } catch (err) {
    console.warn('[compression] compressImageBlob failed:', err);
    return file;
  }
}
