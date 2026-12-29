import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ExternalLink,
  Eye,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Type,
} from 'lucide-react';
import type { LegalConfig, LegalFontId } from '../types';
import {
  DEFAULT_LEGAL_CONFIG,
  LEGAL_FONT_OPTIONS,
  LEGAL_MAX_LIMITS,
  fetchLegalConfig,
  getLegalFontOption,
  saveLegalConfig,
} from '../services/legalConfig';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  Button,
  Segmented,
  Sheet,
  Slider,
  Surface,
  Switch,
} from '../design/ui';
import { useUiStore } from '../stores';
import { LegalDocumentView } from './LegalDocumentView';

interface LegalAdminEditorProps {
  actorUid: string;
}

export const LegalAdminEditor: React.FC<LegalAdminEditorProps> = ({ actorUid }) => {
  const navigate = useNavigate();
  const showToast = useUiStore((s) => s.showToast);

  const [draft, setDraft] = useState<LegalConfig>(DEFAULT_LEGAL_CONFIG);
  const [activeDoc, setActiveDoc] = useState<'privacy' | 'terms'>('privacy');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchLegalConfig()
      .then((loaded) => {
        if (alive) setDraft(loaded);
      })
      .catch((err) => {
        console.warn('[LegalAdminEditor] fetchLegalConfig failed:', err);
        if (alive) {
          showToast('تعذّر تحميل النسخة السحابية الحالية — أعد المحاولة قبل الحفظ.', 'danger');
        }
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [showToast]);

  const isPrivacy = activeDoc === 'privacy';
  const currentTitle = isPrivacy ? draft.privacyTitle : draft.termsTitle;
  const currentSubtitle = (isPrivacy ? draft.privacySubtitle : draft.termsSubtitle) ?? '';
  const currentBody = isPrivacy ? draft.privacyBody : draft.termsBody;

  const updateCurrentField = (
    field: 'title' | 'subtitle' | 'body',
    value: string
  ) => {
    setDraft((prev) => {
      if (isPrivacy) {
        if (field === 'title') return { ...prev, privacyTitle: value };
        if (field === 'subtitle') return { ...prev, privacySubtitle: value };
        return { ...prev, privacyBody: value };
      }
      if (field === 'title') return { ...prev, termsTitle: value };
      if (field === 'subtitle') return { ...prev, termsSubtitle: value };
      return { ...prev, termsBody: value };
    });
  };

  const handleInsertSectionHeading = () => {
    const snippet = '\n\n## عنوان البند الجديد\nاكتب تفاصيل هذا البند هنا بوضوح واختصار.\n';
    updateCurrentField('body', `${currentBody.trimEnd()}${snippet}`.slice(0, LEGAL_MAX_LIMITS.body));
  };

  const handleResetDefaults = () => {
    setDraft({
      ...DEFAULT_LEGAL_CONFIG,
      updatedAt: draft.updatedAt,
    });
    showToast('تمت استعادة الصياغة الافتراضية داخل المحرر — اضغط حفظ لاعتمادها.', 'info');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await saveLegalConfig(
        {
          privacyTitle: draft.privacyTitle,
          privacySubtitle: draft.privacySubtitle,
          privacyBody: draft.privacyBody,
          termsTitle: draft.termsTitle,
          termsSubtitle: draft.termsSubtitle,
          termsBody: draft.termsBody,
          fontFamily: draft.fontFamily,
          fontSizeScale: draft.fontSizeScale,
          showOrnamentFrame: draft.showOrnamentFrame,
          contactEmail: draft.contactEmail,
          effectiveDateLabel: draft.effectiveDateLabel,
        },
        actorUid
      );
      setDraft(saved);
      showToast('تم حفظ ونشر سياسة الخصوصية وشروط الاستخدام بنجاح.', 'success');
    } catch (err) {
      console.warn('[LegalAdminEditor] saveLegalConfig failed:', err);
      const msg = err instanceof Error ? err.message : '';
      showToast(
        msg || 'تعذّر الحفظ في السحابة. تأكد من إعدادات الحماية وصلاحية حساب المالك.',
        'danger'
      );
    } finally {
      setSaving(false);
    }
  };

  const activeFont = getLegalFontOption(draft.fontFamily);
  const publicPath = isPrivacy ? '/privacy' : '/terms';

  return (
    <div className="space-y-5">
      {/* Intro & Quick Actions */}
      <Surface variant="elevated" padding="lg" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-amiri text-xl font-bold text-[var(--primary)]">
              محرر المخطوطة القانونية (الخصوصية والشروط)
            </h2>
            <p className="text-xs text-[var(--ink-2)] leading-relaxed">
              تُعرض هذه الوثائق بأسلوب المخطوطات الفنية في{' '}
              <span dir="ltr" className="font-mono text-[var(--ink)]">/privacy</span>{' '}
              و{' '}
              <span dir="ltr" className="font-mono text-[var(--ink)]">/terms</span>{' '}
              وداخل نوافذ التطبيق، ويمكنك التحكم في النص الكامل ونوع الخط وحجمه والإطار الزخرفي.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              icon={<Eye className="w-4 h-4" />}
              onClick={() => setPreviewOpen(true)}
            >
              معاينة المخطوطة
            </Button>
            <Button
              size="sm"
              variant="gold"
              icon={<ExternalLink className="w-4 h-4" />}
              onClick={() => navigate(publicPath)}
            >
              فتح الصفحة
            </Button>
          </div>
        </div>

        {/* Font Family Gallery */}
        <div className="pt-3 border-t border-[var(--line)] space-y-3">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
              <Type className="w-4 h-4 text-[var(--gold)]" />
              <span>نوع الخط الافتراضي للصفحة</span>
            </label>
            <span className="text-xs text-[var(--ink-2)]">{activeFont.label}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {LEGAL_FONT_OPTIONS.map((font) => {
              const selected = draft.fontFamily === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({ ...p, fontFamily: font.id as LegalFontId }))
                  }
                  className={`p-3.5 rounded-md border text-start transition-all cursor-pointer space-y-1.5 ${
                    selected
                      ? 'bg-[var(--primary)]/10 border-[var(--primary)] shadow-sm'
                      : 'bg-[var(--surface-2)]/55 border-[var(--line)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--primary)]">
                      {font.label}
                    </span>
                    {selected && (
                      <Sparkles className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
                    )}
                  </div>
                  <p
                    className="text-base text-[var(--ink)] leading-snug"
                    style={{ fontFamily: font.cssFamily }}
                  >
                    {font.sample}
                  </p>
                  <p className="text-xs text-[var(--ink-2)] leading-snug">
                    {font.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scale Slider, Ornament Toggle & Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)]">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--ink)]">حجم الخط الافتراضي</span>
              <span className="text-[var(--gold)] font-semibold">
                {toArabicDigits(Math.round((draft.fontSizeScale ?? 1.05) * 100))}٪
              </span>
            </div>
            <Slider
              min={LEGAL_MAX_LIMITS.fontScaleMin}
              max={LEGAL_MAX_LIMITS.fontScaleMax}
              step={0.05}
              value={draft.fontSizeScale ?? 1.05}
              onChange={(val) => setDraft((p) => ({ ...p, fontSizeScale: val }))}
              ariaLabel="حجم الخط الافتراضي لصفحة الخصوصية والشروط"
            />
          </div>

          <div className="flex items-center justify-between gap-3 rounded-md bg-[var(--surface-2)]/60 border border-[var(--line)] px-4 py-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-[var(--ink)]">
                الإطار الزخرفي للمخطوطة
              </p>
              <p className="text-xs text-[var(--ink-2)]">
                زوايا أرابيسك هندسية وحدود مزدوجة ذهبية ناعمة
              </p>
            </div>
            <Switch
              checked={draft.showOrnamentFrame !== false}
              onChange={(checked) =>
                setDraft((p) => ({ ...p, showOrnamentFrame: checked }))
              }
              ariaLabel="تفعيل الإطار الزخرفي للمخطوطة"
            />
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--ink-2)]">
              تاريخ السريان / آخر تحديث ظاهر
            </span>
            <input
              type="text"
              maxLength={LEGAL_MAX_LIMITS.effectiveDateLabel}
              value={draft.effectiveDateLabel ?? ''}
              onChange={(e) =>
                setDraft((p) => ({ ...p, effectiveDateLabel: e.target.value }))
              }
              placeholder="مثال: ديسمبر ٢٠٢٦"
              className="w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--ink-2)]">
              بريد التواصل الرسمي (اختياري)
            </span>
            <input
              type="email"
              dir="ltr"
              maxLength={LEGAL_MAX_LIMITS.contactEmail}
              value={draft.contactEmail ?? ''}
              onChange={(e) =>
                setDraft((p) => ({ ...p, contactEmail: e.target.value }))
              }
              placeholder="contact@example.com"
              className="w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-xs font-mono text-[var(--ink)] text-start"
            />
          </label>
        </div>
      </Surface>

      {/* Document Text Editor */}
      <Surface variant="elevated" padding="lg" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <Segmented
            value={activeDoc}
            onChange={setActiveDoc}
            ariaLabel="اختيار الوثيقة للتعديل"
            className="w-full sm:w-auto sm:min-w-[300px]"
            fullWidth
            options={[
              { value: 'privacy', label: 'سياسة الخصوصية' },
              { value: 'terms', label: 'شروط الاستخدام' },
            ]}
          />

          <Button
            size="sm"
            variant="secondary"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={handleInsertSectionHeading}
          >
            إضافة بند جديد
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--ink-2)]">
              عنوان الوثيقة
            </span>
            <input
              type="text"
              maxLength={LEGAL_MAX_LIMITS.title}
              value={currentTitle}
              onChange={(e) => updateCurrentField('title', e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]"
              style={{ fontFamily: activeFont.cssFamily }}
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--ink-2)]">
              الوصف الافتتاحي أسفل العنوان
            </span>
            <input
              type="text"
              maxLength={LEGAL_MAX_LIMITS.subtitle}
              value={currentSubtitle}
              onChange={(e) => updateCurrentField('subtitle', e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]"
            />
          </label>
        </div>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--ink-2)]">
              نص الوثيقة (ابدأ السطر بـ <span dir="ltr" className="font-mono text-[var(--primary)]">## </span> لإنشاء بند مرقّم في الفهرس)
            </span>
            <span className="text-[var(--ink-2)]">
              {toArabicDigits(currentBody.length)} / {toArabicDigits(LEGAL_MAX_LIMITS.body)}
            </span>
          </div>
          <textarea
            rows={14}
            maxLength={LEGAL_MAX_LIMITS.body}
            value={currentBody}
            onChange={(e) => updateCurrentField('body', e.target.value)}
            disabled={loading}
            className="w-full p-4 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] leading-relaxed resize-y focus:outline-none focus:border-[var(--primary)]"
            style={{
              fontFamily: activeFont.cssFamily,
              fontSize: `${Math.round(16 * Math.min(1.2, draft.fontSizeScale ?? 1.05))}px`,
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            variant="primary"
            icon={<Save className="w-4 h-4" />}
            loading={saving}
            disabled={loading}
            onClick={handleSave}
          >
            حفظ ونشر الوثيقتين
          </Button>

          <Button
            variant="secondary"
            icon={<RotateCcw className="w-4 h-4" />}
            disabled={saving}
            onClick={handleResetDefaults}
          >
            استعادة الصياغة الافتراضية
          </Button>
        </div>
      </Surface>

      {/* Live Manuscript Preview Sheet */}
      <Sheet
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        fullScreen
        title="معاينة المخطوطة القانونية"
      >
        <LegalDocumentView
          activeDoc={activeDoc}
          onSwitchDoc={setActiveDoc}
          configOverride={draft}
          compact
          isPreview
        />
      </Sheet>
    </div>
  );
};
