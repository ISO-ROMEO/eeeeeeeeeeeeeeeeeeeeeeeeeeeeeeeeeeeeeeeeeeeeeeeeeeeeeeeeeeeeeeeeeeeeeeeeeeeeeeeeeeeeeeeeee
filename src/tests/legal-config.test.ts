import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LEGAL_CONFIG,
  LEGAL_FONT_OPTIONS,
  LEGAL_MAX_LIMITS,
  getLegalFontOption,
  normalizeLegalConfig,
  parseLegalSections,
} from '../services/legalConfig';

const ROOT = resolve(__dirname, '../..');
const readText = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8');

describe('legalConfig service & typography options', () => {
  it('provides 6 distinct bundled Arabic font choices with safe fallback', () => {
    expect(LEGAL_FONT_OPTIONS).toHaveLength(6);
    const ids = new Set(LEGAL_FONT_OPTIONS.map((f) => f.id));
    expect(ids).toEqual(
      new Set(['amiri', 'ibm_plex', 'amiri_quran', 'aref_ruqaa', 'reem_kufi', 'tajawal'])
    );
    expect(getLegalFontOption('reem_kufi').cssFamily).toContain('Reem Kufi');
    expect(getLegalFontOption('unknown_font').id).toBe('amiri');
  });

  it('normalizes invalid font IDs, clamps font size scale, and restores blank required titles', () => {
    const normalized = normalizeLegalConfig({
      privacyTitle: '   ',
      termsTitle: '',
      privacyBody: 'نص صالح',
      termsBody: '',
      fontFamily: 'invalid_font' as never,
      fontSizeScale: 9.9,
      showOrnamentFrame: false,
      contactEmail: '  info@example.com  ',
    });

    expect(normalized.privacyTitle).toBe(DEFAULT_LEGAL_CONFIG.privacyTitle);
    expect(normalized.termsTitle).toBe(DEFAULT_LEGAL_CONFIG.termsTitle);
    expect(normalized.privacyBody).toBe('نص صالح');
    expect(normalized.termsBody).toBe(DEFAULT_LEGAL_CONFIG.termsBody);
    expect(normalized.fontFamily).toBe('amiri');
    expect(normalized.fontSizeScale).toBe(LEGAL_MAX_LIMITS.fontScaleMax);
    expect(normalized.showOrnamentFrame).toBe(false);
    expect(normalized.contactEmail).toBe('info@example.com');

    expect(normalizeLegalConfig({ fontSizeScale: 0.1 }).fontSizeScale).toBe(
      LEGAL_MAX_LIMITS.fontScaleMin
    );
  });

  it('parses markdown-like headings into numbered chapters as plain text without HTML injection', () => {
    const sections = parseLegalSections(
      'مقدمة تمهيدية.\n\n## البند الأول\nفقرة أولى <script>alert(1)</script>\n\nفقرة ثانية.\n\n### البند الثاني\nتفاصيل.'
    );
    expect(sections).toHaveLength(3);
    expect(sections[0].heading).toBeNull();
    expect(sections[0].paragraphs).toEqual(['مقدمة تمهيدية.']);
    expect(sections[1].heading).toBe('البند الأول');
    expect(sections[1].paragraphs).toEqual([
      'فقرة أولى <script>alert(1)</script>',
      'فقرة ثانية.',
    ]);
    expect(sections[2].heading).toBe('البند الثاني');
    expect(sections[2].paragraphs).toEqual(['تفاصيل.']);
  });

  it('ships Firestore rules & blueprint guards for appConfig/legal', () => {
    const rules = readText('firestore.rules');
    expect(rules).toContain('function isValidLegalConfig(data)');
    expect(rules).toContain("docId == 'legal' && isValidLegalConfig(request.resource.data)");

    const blueprint = readText('firebase-blueprint.json');
    expect(blueprint).toContain('"LegalConfig"');
    expect(blueprint).toContain('"fontFamily"');
  });

  it('imports only the 3 approved fontsource families (IBM Plex Sans Arabic, Amiri Quran, Reem Kufi)', () => {
    const main = readText('src/main.tsx');
    expect(main).toContain("@fontsource/reem-kufi/600.css");
    expect(main).toContain("@fontsource/amiri-quran/400.css");
    expect(main).toContain("@fontsource/ibm-plex-sans-arabic/400.css");
    expect(main).toContain("@fontsource/ibm-plex-sans-arabic/600.css");
    expect(main).not.toContain("@fontsource/tajawal");
    expect(main).not.toContain("@fontsource/aref-ruqaa");
  });

  it('pins macOS GitHub Actions workflows to macos-15 to prevent macos-latest queue starvation', () => {
    const ios = readText('.github/workflows/ios.yml');
    const desktop = readText('.github/workflows/desktop.yml');
    const release = readText('.github/workflows/release.yml');
    expect(ios).toContain('runs-on: macos-15');
    expect(ios).not.toContain('macos-latest');
    expect(desktop).toContain('macos-15');
    expect(desktop).not.toContain('macos-latest');
    expect(release).toContain('macos-15');
    expect(release).not.toContain('macos-latest');
  });

  it('locks legal and Quran font-family controls strictly to the Owner and applies Quran font globally', () => {
    const legalView = readText('src/components/LegalDocumentView.tsx');
    expect(legalView).not.toContain('readerFontOverride');
    expect(legalView).not.toContain('LEGAL_FONT_OPTIONS');
    expect(legalView).toContain('{activeFont.label}');

    const app = readText('src/App.tsx');
    expect(app).toContain("document.documentElement.style.setProperty('--font-quran', fontOpt.cssFamily)");
    expect(app).toContain('makerConfig.readingFontFamily');

    const ownerPage = readText('src/pages/OwnerPage.tsx');
    expect(ownerPage).toContain("const isAuthorizedOwner = user?.role === 'owner';");
    expect(ownerPage).toContain('تطبيق وحفظ الخط للجميع');
    expect(ownerPage).toContain('onClick={() => void handleSaveMaker()}');

    const ayahCard = readText('src/utils/ayahCardRenderer.ts');
    expect(ayahCard).toContain("getPropertyValue('--font-quran')");
    expect(ayahCard).not.toContain('ctx.font = `400 ${fontSize}px "Amiri Quran"');

    const rules = readText('firestore.rules');
    expect(rules).toContain('allow write: if isOwner() && (');
    expect(rules).toContain("docId == 'maker'");
    expect(rules).toContain("docId == 'legal' && isValidLegalConfig(request.resource.data)");
  });
});
