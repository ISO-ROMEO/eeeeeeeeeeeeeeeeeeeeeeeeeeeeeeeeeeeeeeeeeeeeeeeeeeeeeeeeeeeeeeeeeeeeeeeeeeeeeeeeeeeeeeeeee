import { describe, expect, it } from 'vitest';
import {
  buildUniversalAppSchemeUrl,
  buildUniversalShareQuery,
  buildUniversalShareRoute,
  extractYouTubeId,
  parseUniversalShareParams,
  sanitizeSafeHttpsUrl,
} from '../utils/universalShare';

describe('universalShare security & round-trip parsing', () => {
  it('validates safe HTTPS URLs and rejects dangerous schemes', () => {
    expect(sanitizeSafeHttpsUrl('https://archive.org/download/test/a.mp3')).toBe(
      'https://archive.org/download/test/a.mp3'
    );
    expect(sanitizeSafeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeSafeHttpsUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeSafeHttpsUrl('http://insecure.example.com/file.mp3')).toBeNull();
    expect(sanitizeSafeHttpsUrl('not-a-url')).toBeNull();
  });

  it('extracts valid YouTube video IDs from raw IDs and URLs', () => {
    expect(extractYouTubeId('dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeId('https://www.youtube.com/shorts/abc123XYZ_-')).toBe('abc123XYZ_-');
    expect(extractYouTubeId('bad<script>')).toBeNull();
  });

  it('round-trips ayah links and custom scheme URLs', () => {
    const q = buildUniversalShareQuery({ type: 'ayah', surahNumber: 18, ayahNumber: 10 });
    const parsed = parseUniversalShareParams(new URLSearchParams(q));
    expect(parsed).toEqual({ type: 'ayah', surahNumber: 18, ayahNumber: 10 });
    expect(buildUniversalAppSchemeUrl({ type: 'ayah', surahNumber: 18, ayahNumber: 10 })).toBe(
      'com.isoromeo.faridhussain.reader://ayah/18/10'
    );
    expect(buildUniversalShareRoute({ type: 'ayah', surahNumber: 18, ayahNumber: 10 })).toBe(
      '/ayah/18/10'
    );
  });

  it('round-trips Islamiyat YouTube video links cleanly', () => {
    const item = {
      type: 'video' as const,
      videoId: 'dQw4w9WgXcQ',
      title: 'درس عن السكينة',
      author: 'الشيخ فلان',
    };
    const q = buildUniversalShareQuery(item);
    const parsed = parseUniversalShareParams(new URLSearchParams(q));
    expect(parsed).toEqual({
      type: 'video',
      videoId: 'dQw4w9WgXcQ',
      url: undefined,
      title: 'درس عن السكينة',
      author: 'الشيخ فلان',
    });
    expect(buildUniversalAppSchemeUrl(item).startsWith('com.isoromeo.faridhussain.reader://shared?')).toBe(
      true
    );
  });

  it('round-trips audio nasheed links and blocks unsafe audio URLs', () => {
    const safeItem = {
      type: 'nasheed' as const,
      title: 'نشيد يا طيبة',
      author: 'المنشد',
      audioUrl: 'https://archive.org/download/nasheed/track.mp3',
    };
    const parsed = parseUniversalShareParams(new URLSearchParams(buildUniversalShareQuery(safeItem)));
    expect(parsed).toMatchObject({
      type: 'nasheed',
      title: 'نشيد يا طيبة',
      author: 'المنشد',
      audioUrl: 'https://archive.org/download/nasheed/track.mp3',
    });

    const badParams = new URLSearchParams('type=nasheed&u=javascript:alert(1)');
    expect(parseUniversalShareParams(badParams)).toBeNull();
  });

  it('round-trips surah, reel, dua, azkar, and safe generic links', () => {
    expect(
      parseUniversalShareParams(
        new URLSearchParams(buildUniversalShareQuery({ type: 'surah', surahNumber: 36 }))
      )
    ).toMatchObject({ type: 'surah', surahNumber: 36 });

    const reelItem = { type: 'reel' as const, id: 'reel_abc_123' };
    expect(parseUniversalShareParams(new URLSearchParams(buildUniversalShareQuery(reelItem)))).toEqual(
      reelItem
    );
    expect(buildUniversalAppSchemeUrl(reelItem)).toBe(
      'com.isoromeo.faridhussain.reader://reels?id=reel_abc_123'
    );

    expect(
      parseUniversalShareParams(
        new URLSearchParams(
          buildUniversalShareQuery({
            type: 'dua',
            id: 'custom_1',
            title: 'دعاء',
            text: 'اللهم ارحمنا',
            source: 'حصن المسلم',
          })
        )
      )
    ).toMatchObject({
      type: 'dua',
      id: 'custom_1',
      title: 'دعاء',
      text: 'اللهم ارحمنا',
      source: 'حصن المسلم',
    });

    expect(
      parseUniversalShareParams(
        new URLSearchParams(
          buildUniversalShareQuery({
            type: 'azkar',
            categoryId: 'morning',
            id: 'm_1',
            title: 'أذكار الصباح',
          })
        )
      )
    ).toMatchObject({
      type: 'azkar',
      categoryId: 'morning',
      id: 'm_1',
      title: 'أذكار الصباح',
    });

    expect(
      parseUniversalShareParams(
        new URLSearchParams(
          buildUniversalShareQuery({
            type: 'link',
            url: 'https://example.com/lesson',
            title: 'مقال مفيد',
          })
        )
      )
    ).toMatchObject({
      type: 'link',
      url: 'https://example.com/lesson',
      title: 'مقال مفيد',
    });

    expect(parseUniversalShareParams(new URLSearchParams('type=link&u=javascript:void(0)'))).toBeNull();
  });
});
