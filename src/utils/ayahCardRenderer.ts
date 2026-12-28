import { toArabicDigits } from './arabicNumbers';

export type AyahCardThemeId = 'ivory' | 'emerald' | 'obsidian' | 'sunset';
export type AyahCardFormat = 'post' | 'story';

export interface AyahCardTheme {
  id: AyahCardThemeId;
  label: string;
  canvasBg: string;
  bgInner: string;
  bgOuter: string;
  surfaceTop: string;
  surfaceBottom: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  accentDeep: string;
  borderOuter: string;
  borderInner: string;
  glow: string;
  watermarkAlpha: number;
  previewSwatch: string;
}

export const AYAH_CARD_THEMES: Record<AyahCardThemeId, AyahCardTheme> = {
  ivory: {
    id: 'ivory',
    label: 'العاج الملكي',
    canvasBg: '#F4EFE4',
    bgInner: '#FFFDF8',
    bgOuter: '#EAE1CF',
    surfaceTop: '#FFFDF9',
    surfaceBottom: '#F5EFE2',
    ink: '#17231E',
    muted: '#575E57',
    accent: '#0E5A4A',
    accentSoft: '#E6C97E',
    accentDeep: '#08392E',
    borderOuter: '#0E5A4A',
    borderInner: '#B9891F',
    glow: 'rgba(185, 137, 31, 0.14)',
    watermarkAlpha: 0.055,
    previewSwatch: 'linear-gradient(135deg, #FFFDF9 0%, #EFE6D3 55%, #0E5A4A 100%)',
  },
  emerald: {
    id: 'emerald',
    label: 'محراب الزمرد',
    canvasBg: '#07241D',
    bgInner: '#13604E',
    bgOuter: '#051A15',
    surfaceTop: '#0F4D3F',
    surfaceBottom: '#072B23',
    ink: '#FAF5E8',
    muted: '#C8D8D1',
    accent: '#F0CF79',
    accentSoft: '#FFF2C8',
    accentDeep: '#B58420',
    borderOuter: '#D8AB48',
    borderInner: 'rgba(248, 224, 152, 0.52)',
    glow: 'rgba(240, 207, 121, 0.18)',
    watermarkAlpha: 0.075,
    previewSwatch: 'linear-gradient(135deg, #177861 0%, #09352B 58%, #D8AB48 100%)',
  },
  obsidian: {
    id: 'obsidian',
    label: 'الليل الذهبي',
    canvasBg: '#0D0E10',
    bgInner: '#1F2024',
    bgOuter: '#07080A',
    surfaceTop: '#17191C',
    surfaceBottom: '#0C0D0F',
    ink: '#F7F1E2',
    muted: '#B8B09E',
    accent: '#E8C56E',
    accentSoft: '#FFF3CF',
    accentDeep: '#A6781C',
    borderOuter: '#D2A544',
    borderInner: 'rgba(232, 197, 110, 0.42)',
    glow: 'rgba(232, 197, 110, 0.16)',
    watermarkAlpha: 0.065,
    previewSwatch: 'linear-gradient(135deg, #24262B 0%, #0B0C0E 58%, #D2A544 100%)',
  },
  sunset: {
    id: 'sunset',
    label: 'شفق المساء',
    canvasBg: '#1D1214',
    bgInner: '#462624',
    bgOuter: '#140B0D',
    surfaceTop: '#311A1B',
    surfaceBottom: '#180E10',
    ink: '#FAF0E8',
    muted: '#D9BEB4',
    accent: '#F1C572',
    accentSoft: '#FFEDC2',
    accentDeep: '#BA6D3A',
    borderOuter: '#DF9A57',
    borderInner: 'rgba(241, 197, 114, 0.48)',
    glow: 'rgba(223, 154, 87, 0.20)',
    watermarkAlpha: 0.07,
    previewSwatch: 'linear-gradient(135deg, #542B28 0%, #1D1113 58%, #DF9A57 100%)',
  },
};

export interface AyahCardRenderInput {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
  reciterName: string;
  rewaya: string;
  shareUrl: string;
  themeId: AyahCardThemeId;
  format: AyahCardFormat;
  /** Optional overrides for non-Ayah cards (Duas, Azkar, quotes) */
  eyebrowText?: string;
  badgeLabel?: string;
  footerSubtitle?: string;
  wrapWithBrackets?: boolean;
}

function drawEightPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string,
  lineWidth: number,
  alpha = 1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

  for (let pass = 0; pass < 2; pass++) {
    ctx.save();
    ctx.rotate((pass * Math.PI) / 4);
    ctx.beginPath();
    ctx.rect(-outerR * 0.7, -outerR * 0.7, outerR * 1.4, outerR * 1.4);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR * 0.96 : innerR;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, innerR * 0.56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawCornerRosette(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  primary: string,
  secondary: string
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer brass halo diamond
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size, 0);
  ctx.lineTo(0, size);
  ctx.lineTo(-size, 0);
  ctx.closePath();
  ctx.fill();

  // Inner rotated square
  const inner = size * 0.58;
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(-inner, -inner);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(inner, inner);
  ctx.lineTo(-inner, inner);
  ctx.closePath();
  ctx.fill();

  // Center jewel dot
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSubtleGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  isDark: boolean
) {
  ctx.save();
  const count = 900;
  for (let i = 0; i < count; i++) {
    // Deterministic pseudo-random distribution for consistent artisanal look
    const x = ((i * 7919) % 10007) / 10007 * width;
    const y = ((i * 6271) % 9973) / 9973 * height;
    const r = (i % 3 === 0 ? 1.5 : 1);
    ctx.fillStyle = isDark ? 'rgba(255,244,210,0.032)' : 'rgba(28,36,30,0.028)';
    ctx.fillRect(x, y, r, r);
  }
  ctx.restore();
}

function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const candidate = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function formatDisplayHost(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.host}${parsed.pathname === '/' ? '' : parsed.pathname}`.replace(/\/$/, '');
  } catch {
    return 'iso-romeo.github.io/FARIED-DOWNLOADER-APP';
  }
}

export async function renderAyahCardCanvas(input: AyahCardRenderInput): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1400)),
      ]);
    } catch {
      // Continue with fallback fonts if font API rejects
    }
  }

  const theme = AYAH_CARD_THEMES[input.themeId] || AYAH_CARD_THEMES.emerald;
  const quranFontCss =
    (typeof document !== 'undefined'
      ? getComputedStyle(document.documentElement).getPropertyValue('--font-quran').trim()
      : '') || '"Amiri Quran", "Amiri", serif';
  const isDark = theme.id !== 'ivory';
  const isStory = input.format === 'story';

  const W = 1080;
  const H = isStory ? 1920 : 1350;
  const pad = 54;
  const cardX = pad;
  const cardY = isStory ? 96 : pad;
  const cardW = W - pad * 2;
  const cardH = isStory ? H - 192 : H - pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Rich layered outer backdrop
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.24, 60, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
  bgGrad.addColorStop(0, theme.bgInner);
  bgGrad.addColorStop(1, theme.bgOuter);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle corner ambiance glow
  const glowGrad = ctx.createRadialGradient(W * 0.5, cardY + cardH * 0.44, 40, W * 0.5, cardY + cardH * 0.44, 520);
  glowGrad.addColorStop(0, theme.glow);
  glowGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Main manuscript card with soft physical drop shadow
  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.58)' : 'rgba(9,45,36,0.18)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  cardGrad.addColorStop(0, theme.surfaceTop);
  cardGrad.addColorStop(1, theme.surfaceBottom);
  ctx.fillStyle = cardGrad;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 34);
  ctx.fill();
  ctx.restore();

  // Subtle artisanal paper/enamel texture clipped inside card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  drawSubtleGrain(ctx, W, H, isDark);

  // Top luminous crown highlight inside card
  const crownGrad = ctx.createRadialGradient(W * 0.5, cardY - 40, 20, W * 0.5, cardY + 60, 480);
  crownGrad.addColorStop(0, isDark ? 'rgba(248, 224, 152, 0.16)' : 'rgba(14, 90, 74, 0.08)');
  crownGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = crownGrad;
  ctx.fillRect(cardX, cardY, cardW, 560);

  // Centered sacred 8-point geometric watermark
  drawEightPointStar(
    ctx,
    W / 2,
    cardY + cardH * 0.48,
    isStory ? 340 : 285,
    isStory ? 235 : 196,
    theme.accent,
    2.5,
    theme.watermarkAlpha
  );
  ctx.restore();

  // 3. Double-hairline illuminated frame with ornamental corner rosettes
  ctx.save();
  ctx.strokeStyle = theme.borderOuter;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cardX + 18, cardY + 18, cardW - 36, cardH - 36, 22);
  ctx.stroke();

  ctx.strokeStyle = theme.borderInner;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(cardX + 34, cardY + 34, cardW - 68, cardH - 68, 14);
  ctx.stroke();

  const rInset = 34;
  drawCornerRosette(ctx, cardX + rInset, cardY + rInset, 16, theme.borderOuter, theme.surfaceTop);
  drawCornerRosette(ctx, cardX + cardW - rInset, cardY + rInset, 16, theme.borderOuter, theme.surfaceTop);
  drawCornerRosette(ctx, cardX + rInset, cardY + cardH - rInset, 16, theme.borderOuter, theme.surfaceTop);
  drawCornerRosette(ctx, cardX + cardW - rInset, cardY + cardH - rInset, 16, theme.borderOuter, theme.surfaceTop);
  ctx.restore();

  // 4. Header: Basmalah + Engraved Surah Cartouche
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const basmalahY = cardY + (isStory ? 180 : 122);
  const eyebrow = input.eyebrowText ?? 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
  ctx.fillStyle = theme.accent;
  ctx.font = `700 38px ${quranFontCss}`;
  ctx.fillText(eyebrow, W / 2, basmalahY);

  const badgeLabel =
    input.badgeLabel ?? `سورة ${input.surahName}  ·  الآية ${toArabicDigits(input.ayahNumber)}`;
  ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
  const measuredBadgeW = Math.ceil(ctx.measureText(badgeLabel).width) + 74;
  const badgeW = Math.min(cardW - 180, Math.max(360, measuredBadgeW));
  const badgeH = 58;
  const badgeX = (W - badgeW) / 2;
  const badgeY = basmalahY + (isStory ? 68 : 54);

  // Ornamental flanking lines
  ctx.save();
  ctx.strokeStyle = theme.borderInner;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cardX + 120, badgeY + badgeH / 2);
  ctx.lineTo(badgeX - 18, badgeY + badgeH / 2);
  ctx.moveTo(badgeX + badgeW + 18, badgeY + badgeH / 2);
  ctx.lineTo(cardX + cardW - 120, badgeY + badgeH / 2);
  ctx.stroke();
  ctx.restore();

  // Sculpted cartouche
  const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
  badgeGrad.addColorStop(0, isDark ? 'rgba(240, 207, 121, 0.22)' : theme.accent);
  badgeGrad.addColorStop(1, isDark ? 'rgba(181, 132, 32, 0.14)' : theme.accentDeep);
  ctx.fillStyle = badgeGrad;
  ctx.beginPath();
  ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 29);
  ctx.fill();

  ctx.strokeStyle = isDark ? theme.borderOuter : theme.accentSoft;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = isDark ? theme.accentSoft : '#FFFDF8';
  ctx.font = '600 26px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(badgeLabel, W / 2, badgeY + badgeH / 2 + 1);

  // 5. Monumental Ayah / Dua Calligraphy with automatic vertical/font fit
  const verseZoneTop = badgeY + badgeH + (isStory ? 110 : 76);
  const footerZoneH = isStory ? 290 : 230;
  const verseZoneBottom = cardY + cardH - footerZoneH;
  const verseZoneH = Math.max(260, verseZoneBottom - verseZoneTop);
  const maxTextW = cardW - 170;
  const bodyText =
    input.wrapWithBrackets === false ? input.text.trim() : `﴿ ${input.text.trim()} ﴾`;

  let fontSize = isStory ? 58 : 52;
  let lineHeight = fontSize * 1.92;
  let lines: string[] = [];

  for (; fontSize >= 28; fontSize -= 2) {
    ctx.font = `400 ${fontSize}px ${quranFontCss}`;
    lines = wrapArabicLines(ctx, bodyText, maxTextW);
    lineHeight = fontSize * (lines.length > 7 ? 1.68 : 1.88);
    if (lines.length * lineHeight <= verseZoneH) {
      break;
    }
  }

  ctx.fillStyle = theme.ink;
  ctx.font = `400 ${fontSize}px ${quranFontCss}`;
  const totalTextH = (lines.length - 1) * lineHeight;
  const firstLineY = verseZoneTop + verseZoneH / 2 - totalTextH / 2;

  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.35)' : 'rgba(14, 90, 74, 0.08)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 2;
  lines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, firstLineY + idx * lineHeight);
  });
  ctx.restore();

  // 6. Signature Divider + Reciter Attribution + Clean Link
  const divY = verseZoneBottom + 18;
  ctx.save();
  ctx.strokeStyle = theme.borderInner;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cardX + 130, divY);
  ctx.lineTo(W / 2 - 22, divY);
  ctx.moveTo(W / 2 + 22, divY);
  ctx.lineTo(cardX + cardW - 130, divY);
  ctx.stroke();
  ctx.globalAlpha = 1;
  drawCornerRosette(ctx, W / 2, divY, 10, theme.accent, theme.surfaceTop);
  ctx.restore();

  const sigY = divY + (isStory ? 84 : 68);
  ctx.fillStyle = theme.accent;
  ctx.font = '700 40px "Amiri", serif';
  ctx.fillText(input.reciterName, W / 2, sigY);

  ctx.fillStyle = theme.muted;
  ctx.font = '500 24px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    input.footerSubtitle ?? `رواية ${input.rewaya}  ·  تطبيق القارئ فريد حسين`,
    W / 2,
    sigY + 46
  );

  ctx.fillStyle = theme.accent;
  ctx.globalAlpha = 0.78;
  ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(formatDisplayHost(input.shareUrl), W / 2, sigY + 90);
  ctx.globalAlpha = 1;

  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}
