import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Cloud,
  CloudOff,
  Film,
  Image as ImageIcon,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type { ReelCategory, ReelItem } from '../types';
import { SURAHS_META } from '../data/quranData';
import {
  REEL_CATEGORY_META,
  createReel,
  probeVideoDurationSec,
  updateReelMetadata,
  uploadReelMediaToDrive,
} from '../services/communityContent';
import {
  MAX_DRIVE_IMAGE_BYTES,
  MAX_DRIVE_VIDEO_BYTES,
  buildGoogleDrivePreviewEmbedUrl,
  connectGoogleDrive,
  disconnectGoogleDrive,
  extractGoogleDriveFileId,
  formatByteLimitArabic,
  getGoogleDriveConnectionState,
  isGoogleDriveUrl,
  resolveGoogleDriveThumbnailUrl,
  runInitialSilentDriveRestoreOnce,
  subscribeGoogleDriveConnection,
  type GoogleDriveConnectionState,
} from '../services/googleDriveStore';
import { formatMediaUploadError } from '../services/mediaUpload';
import { Button, IconButton, Segmented, Select, Sheet, Surface } from '../design/ui';
import { useUiStore, useUserDataStore } from '../stores';

interface ReelUploadSheetProps {
  open: boolean;
  onClose: () => void;
  editingReel?: ReelItem | null;
  onSaved?: (reelId: string) => void;
}

export const ReelUploadSheet: React.FC<ReelUploadSheetProps> = ({
  open,
  onClose,
  editingReel = null,
  onSaved,
}) => {
  const user = useUserDataStore((s) => s.user);
  const showToast = useUiStore((s) => s.showToast);

  const isEditing = Boolean(editingReel);

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<ReelCategory>('recitation');
  const [surahNumber, setSurahNumber] = useState<string>('');
  const [ayahRange, setAyahRange] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [videoStoragePath, setVideoStoragePath] = useState<string | undefined>(undefined);
  const [durationSec, setDurationSec] = useState<number>(0);

  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbUrl, setThumbUrl] = useState('');
  const [thumbStoragePath, setThumbStoragePath] = useState<string | undefined>(undefined);

  const [driveState, setDriveState] = useState<GoogleDriveConnectionState>(() =>
    getGoogleDriveConnectionState()
  );
  const [connectingDrive, setConnectingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [capturingCover, setCapturingCover] = useState(false);
  const [uploadStage, setUploadStage] = useState<'video' | 'thumb' | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUseEmbed, setPreviewUseEmbed] = useState(false);

  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);

  const videoPreviewObjectUrl = useMemo(
    () => (videoFile ? URL.createObjectURL(videoFile) : ''),
    [videoFile]
  );
  const thumbPreviewObjectUrl = useMemo(
    () => (thumbFile ? URL.createObjectURL(thumbFile) : ''),
    [thumbFile]
  );

  useEffect(() => {
    const unsubscribe = subscribeGoogleDriveConnection((next) => {
      setDriveState(next);
    });
    if (open) {
      void runInitialSilentDriveRestoreOnce();
    }
    return unsubscribe;
  }, [open]);

  useEffect(() => {
    return () => {
      if (videoPreviewObjectUrl) URL.revokeObjectURL(videoPreviewObjectUrl);
    };
  }, [videoPreviewObjectUrl]);

  useEffect(() => {
    return () => {
      if (thumbPreviewObjectUrl) URL.revokeObjectURL(thumbPreviewObjectUrl);
    };
  }, [thumbPreviewObjectUrl]);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setDriveError(null);
    setUploadProgress(null);
    setUploadStage(null);
    setVideoFile(null);
    setThumbFile(null);

    if (editingReel) {
      setTitle(editingReel.title);
      setCaption(editingReel.caption || '');
      setCategory(editingReel.category || 'recitation');
      setSurahNumber(editingReel.surahNumber ? String(editingReel.surahNumber) : '');
      setAyahRange(editingReel.ayahRange || '');
      setStatus(editingReel.status === 'draft' ? 'draft' : 'published');
      setVideoUrl(editingReel.videoUrl || '');
      setVideoStoragePath(editingReel.videoStoragePath);
      setDurationSec(editingReel.durationSec || 0);
      setThumbUrl(editingReel.thumbnailUrl || '');
      setThumbStoragePath(editingReel.thumbnailStoragePath);
    } else {
      setTitle('');
      setCaption('');
      setCategory('recitation');
      setSurahNumber('');
      setAyahRange('');
      setStatus('published');
      setVideoUrl('');
      setVideoStoragePath(undefined);
      setDurationSec(0);
      setThumbUrl('');
      setThumbStoragePath(undefined);
    }
  }, [open, editingReel]);

  const handleConnectDrive = async (switchAccount = false) => {
    setConnectingDrive(true);
    setDriveError(null);
    setErrorMsg(null);
    try {
      const next = await connectGoogleDrive({ switchAccount });
      setDriveState(next);
      if (next.connected) {
        showToast(
          `تم ربط المساحة السحابية بنجاح${next.email ? ` (${next.email})` : ''}.`,
          'success'
        );
      }
    } catch (err) {
      console.warn('[ReelUploadSheet] Google Drive connect failed:', err);
      const msg = err instanceof Error ? err.message : 'تعذر ربط المساحة السحابية.';
      setDriveError(msg);
    } finally {
      setConnectingDrive(false);
    }
  };

  const handleDisconnectDrive = () => {
    disconnectGoogleDrive();
    setDriveError(null);
    showToast('تم فصل المساحة السحابية من هذه الجلسة.', 'info');
  };

  const handlePickVideo = async (file?: File) => {
    if (!file) return;
    const isVideoMime = file.type ? file.type.startsWith('video/') : false;
    const isVideoExt = /\.(mp4|webm|mov|m4v|ogv|ogg|3gp|mkv)$/i.test(file.name);
    if (!isVideoMime && !isVideoExt) {
      setErrorMsg('يرجى اختيار ملف فيديو صالح (مثل MP4 أو WebM أو MOV).');
      return;
    }
    if (file.size > MAX_DRIVE_VIDEO_BYTES) {
      setErrorMsg(`حجم الفيديو يتجاوز الحد المسموح (${formatByteLimitArabic(MAX_DRIVE_VIDEO_BYTES)}).`);
      return;
    }
    setErrorMsg(null);
    setVideoFile(file);
    const dur = await probeVideoDurationSec(file);
    setDurationSec(dur);
  };

  const handlePickThumb = (file?: File) => {
    if (!file) return;
    const isImageMime = file.type ? file.type.startsWith('image/') : false;
    const isImageExt = /\.(jpe?g|png|webp|avif|gif)$/i.test(file.name);
    if (!isImageMime && !isImageExt) {
      setErrorMsg('يرجى اختيار ملف صورة صالح (مثل JPG أو PNG أو WebP).');
      return;
    }
    if (file.size > MAX_DRIVE_IMAGE_BYTES) {
      setErrorMsg(
        `حجم صورة الغلاف يتجاوز الحد المسموح (${formatByteLimitArabic(MAX_DRIVE_IMAGE_BYTES)}).`
      );
      return;
    }
    setErrorMsg(null);
    setThumbFile(file);
  };

  const handleCaptureCoverFrame = async () => {
    const vid = previewVideoRef.current;
    if (!vid || vid.videoWidth === 0 || vid.videoHeight === 0) {
      setErrorMsg('انتظر تحميل معاينة الفيديو أولًا ثم اضغط التقاط الغلاف.');
      return;
    }
    setCapturingCover(true);
    setErrorMsg(null);
    try {
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(vid.videoWidth, vid.videoHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vid.videoWidth * scale);
      canvas.height = Math.round(vid.videoHeight * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('تعذر إنشاء صورة الغلاف.');
      ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', 0.86)
      );
      if (!blob) throw new Error('تعذر حفظ اللقطة. جرّب رفع صورة غلاف يدويًا.');

      const frameFile = new File([blob], `mishkah-cover-${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      setThumbFile(frameFile);
      showToast('تم التقاط صورة الغلاف من اللقطة الحالية.', 'success');
    } catch (err) {
      console.warn('[ReelUploadSheet] Cover frame capture failed:', err);
      setErrorMsg('تعذر التقاط لقطة من هذا الرابط الخارجي (قيود CORS). يمكنك رفع صورة غلاف يدويًا.');
    } finally {
      setCapturingCover(false);
    }
  };

  const handleSubmit = async () => {
    if (!user || (user.role !== 'owner' && user.role !== 'reader')) return;
    if (!title.trim()) {
      setErrorMsg('يرجى كتابة عنوان للمقطع.');
      return;
    }
    if (!videoFile && !/^https:\/\/.+/i.test(videoUrl.trim())) {
      setErrorMsg('اختر ملف فيديو لرفعه إلى المساحة السحابية أو أدخل رابطًا مباشرًا يبدأ بـ https://');
      return;
    }

    const needsDriveUpload = Boolean(videoFile || thumbFile);
    if (needsDriveUpload && !driveState.connected) {
      setErrorMsg(
        driveState.needsReconnect
          ? `انتهت جلسة التخزين المؤقتة للحساب (${driveState.rememberedEmail}). اضغط «تجديد الربط» أعلاه لرفع المقطع مباشرة إلى المساحة السحابية.`
          : 'يرجى ربط المساحة السحابية أولًا من البطاقة أعلاه لرفع الفيديو وصورة الغلاف مباشرة إلى مجلد مِشكاة.'
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      let finalVideoUrl = videoUrl.trim();
      let finalVideoPath = videoStoragePath;
      let finalDuration = durationSec;

      if (videoFile) {
        setUploadStage('video');
        setUploadProgress(1);
        const uploaded = await uploadReelMediaToDrive(
          videoFile,
          videoFile.name,
          'video',
          (pct) => setUploadProgress(pct)
        );
        finalVideoUrl = uploaded.url;
        finalVideoPath = uploaded.storagePath;
        if (!finalDuration) {
          finalDuration = await probeVideoDurationSec(videoFile);
        }
      } else if (!finalDuration && finalVideoUrl) {
        finalDuration = await probeVideoDurationSec(finalVideoUrl);
      }

      let finalThumbUrl = thumbUrl.trim();
      let finalThumbPath = thumbStoragePath;
      if (thumbFile) {
        setUploadStage('thumb');
        setUploadProgress(1);
        const uploadedThumb = await uploadReelMediaToDrive(
          thumbFile,
          thumbFile.name,
          'thumb',
          (pct) => setUploadProgress(pct)
        );
        finalThumbUrl = uploadedThumb.url;
        finalThumbPath = uploadedThumb.storagePath;
      }

      const parsedSurah = surahNumber ? Number(surahNumber) : null;

      if (editingReel) {
        await updateReelMetadata({
          reelId: editingReel.id,
          title,
          caption,
          category,
          surahNumber: parsedSurah,
          ayahRange,
          videoUrl: finalVideoUrl,
          videoStoragePath: finalVideoPath,
          thumbnailUrl: finalThumbUrl,
          thumbnailStoragePath: finalThumbPath,
          durationSec: finalDuration,
          status,
          actorUid: user.uid,
        });
        showToast('تم تحديث بيانات المقطع مع الحفاظ على جميع التفاعلات.', 'success');
        onSaved?.(editingReel.id);
      } else {
        const newId = await createReel({
          title,
          caption,
          category,
          surahNumber: parsedSurah,
          ayahRange,
          videoUrl: finalVideoUrl,
          videoStoragePath: finalVideoPath,
          thumbnailUrl: finalThumbUrl,
          thumbnailStoragePath: finalThumbPath,
          durationSec: finalDuration,
          status,
          author: user,
        });
        showToast(
          needsDriveUpload
            ? 'تم رفع المقطع إلى المساحة السحابية ونشره في مِشكاة بنجاح.'
            : 'تم نشر المقطع في مِشكاة بنجاح.',
          'success'
        );
        onSaved?.(newId);
      }
      onClose();
    } catch (err) {
      console.warn('[ReelUploadSheet] Failed to save/upload reel:', err);
      const message =
        err instanceof Error && /[\u0600-\u06FF]/.test(err.message)
          ? err.message
          : formatMediaUploadError(err, 'video');
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
      setUploadStage(null);
      setUploadProgress(null);
    }
  };

  const activePreviewSrc =
    videoPreviewObjectUrl || (/^https:\/\/.+/i.test(videoUrl.trim()) ? videoUrl.trim() : '');
  const activeThumbSrc =
    thumbPreviewObjectUrl ||
    resolveGoogleDriveThumbnailUrl(thumbStoragePath || thumbUrl.trim());
  const isExternalDrivePreview = !videoPreviewObjectUrl && isGoogleDriveUrl(activePreviewSrc);
  const previewDriveFileId = useMemo(
    () => (!videoPreviewObjectUrl ? extractGoogleDriveFileId(videoStoragePath || activePreviewSrc) : null),
    [videoPreviewObjectUrl, videoStoragePath, activePreviewSrc]
  );

  useEffect(() => {
    setPreviewUseEmbed(false);
  }, [activePreviewSrc, open]);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={isEditing ? 'تعديل مقطع في مِشكاة' : 'نشر مقطع جديد في مِشكاة'}
      footer={
        <Button
          variant="primary"
          fullWidth
          loading={submitting}
          onClick={handleSubmit}
        >
          {submitting && uploadProgress !== null
            ? uploadStage === 'thumb'
              ? `جاري رفع صورة الغلاف (${uploadProgress}%)`
              : `جاري رفع الفيديو (${uploadProgress}%)`
            : isEditing
              ? 'حفظ التعديلات بأمان'
              : videoFile || thumbFile
                ? 'رفع والنشر في مِشكاة'
                : 'نشر في مِشكاة'}
        </Button>
      }
    >
      <div className="space-y-4">
        {/* Cloud Storage Connection Card */}
        <Surface variant="inset" padding="md" className="space-y-2.5 border border-[var(--line)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              {driveState.connected ? (
                <Cloud className="w-4 h-4 text-[var(--primary)] shrink-0 mt-0.5" />
              ) : (
                <CloudOff className="w-4 h-4 text-[var(--ink-2)] shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--ink)]">
                  {driveState.connected
                    ? 'متصل بالمساحة السحابية (رفع مِشكاة مفعّل)'
                    : driveState.needsReconnect
                      ? 'يلزم تجديد جلسة المساحة السحابية'
                      : 'ربط المساحة السحابية لرفع مقاطع مِشكاة'}
                </div>
                <p className="text-xs text-[var(--ink-2)] mt-0.5 leading-relaxed">
                  {driveState.connected
                    ? `الحساب: ${driveState.email || 'الحساب المرتبط'} · تُحفظ الفيديوهات والأغلفة في مجلد مِشكاة برابط مشاركة عام مجاني.`
                    : driveState.needsReconnect
                      ? `الحساب المحفوظ: ${driveState.rememberedEmail} · اضغط «تجديد الربط» لإكمال الرفع فورًا.`
                      : 'تُرفع مقاطع مِشكاة وصور الغلاف مباشرة على مساحتك السحابية دون استهلاك مساحة الخادم.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {driveState.connected ? (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={connectingDrive}
                    onClick={() => void handleConnectDrive(true)}
                  >
                    تبديل الحساب
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleDisconnectDrive}>
                    فصل
                  </Button>
                </>
              ) : driveState.needsReconnect ? (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={connectingDrive}
                    onClick={() => void handleConnectDrive(false)}
                  >
                    تجديد الربط
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={connectingDrive}
                    onClick={() => void handleConnectDrive(true)}
                  >
                    تبديل
                  </Button>
                </>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  loading={connectingDrive}
                  onClick={() => void handleConnectDrive(true)}
                >
                  ربط المساحة السحابية
                </Button>
              )}
            </div>
          </div>

          {driveError && (
            <div className="text-xs font-semibold text-[var(--danger)] bg-[var(--danger-tint)] border border-[var(--danger)]/30 rounded-sm px-2.5 py-1.5">
              {driveError}
            </div>
          )}
        </Surface>

        {isEditing && (
          <Surface
            variant="inset"
            padding="sm"
            className="flex items-start gap-2 text-xs text-[var(--primary)]"
          >
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              حماية التفاعلات مفعّلة: تعديل العنوان أو الوصف أو الفيديو لا يمس المشاهدات أو الإعجابات أو الحفظ أو التعليقات إطلاقًا.
            </span>
          </Surface>
        )}

        {errorMsg && (
          <Surface
            variant="default"
            padding="sm"
            className="bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold"
          >
            {errorMsg}
          </Surface>
        )}

        <div>
          <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            عنوان المقطع *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: تلاوة مؤثرة من سورة مريم"
            maxLength={160}
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
            الوصف أو الخاطرة
          </label>
          <textarea
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="أضف نص الآيات أو رسالة روحية قصيرة..."
            maxLength={1500}
            className="w-full p-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
              التصنيف
            </label>
            <Select
              label="التصنيف"
              ariaLabel="تصنيف المقطع"
              value={category}
              onChange={(v) => setCategory(v as ReelCategory)}
              options={REEL_CATEGORY_META.map((c) => ({ value: c.id, label: c.label }))}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
              الحالة
            </label>
            <Segmented
              fullWidth
              value={status}
              onChange={setStatus}
              options={[
                { value: 'published', label: 'منشور' },
                { value: 'draft', label: 'مسودة' },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
              ربط بسورة من المصحف (اختياري)
            </label>
            <Select
              label="ربط بسورة من المصحف"
              ariaLabel="ربط بسورة من المصحف"
              searchable
              searchPlaceholder="ابحث باسم السورة أو رقمها..."
              value={surahNumber}
              onChange={(v) => setSurahNumber(v)}
              options={[
                { value: '', label: 'بدون ربط' },
                ...SURAHS_META.map((s) => ({
                  value: String(s.number),
                  label: `${s.number}. ${s.name}`,
                })),
              ]}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
              الآيات
            </label>
            <input
              type="text"
              value={ayahRange}
              onChange={(e) => setAyahRange(e.target.value)}
              placeholder="مثال: 1-12"
              className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs"
            />
          </div>
        </div>

        {/* Video Upload to Cloud Storage / URL + Live Preview */}
        <Surface variant="inset" padding="md" className="space-y-2.5">
          <div className="text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5">
            <Film className="w-4 h-4 text-[var(--primary)]" />
            <span>ملف الفيديو العمودي (يُرفع سحابيًا حتى ٢ ج.ب)</span>
          </div>

          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            className="hidden"
            onChange={(e) => handlePickVideo(e.target.files?.[0])}
          />

          {videoFile ? (
            <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-sm bg-[var(--surface)] border border-[var(--line)]">
              <span className="text-xs font-semibold text-[var(--primary)] truncate">
                {videoFile.name}
                {durationSec > 0 ? ` · ${durationSec} ث` : ''}
              </span>
              <IconButton
                label="إزالة الفيديو"
                variant="ghost"
                onClick={() => {
                  setVideoFile(null);
                  if (videoInputRef.current) videoInputRef.current.value = '';
                }}
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              fullWidth
              icon={<Upload className="w-4 h-4" />}
              onClick={() => videoInputRef.current?.click()}
            >
              اختيار فيديو من الجهاز (رفع سحابي)
            </Button>
          )}

          <input
            type="url"
            dir="ltr"
            value={videoUrl}
            onChange={(e) => {
              setVideoUrl(e.target.value);
              if (!e.target.value.trim()) setVideoStoragePath(undefined);
            }}
            placeholder="أو رابط فيديو مباشر https://..."
            className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs"
          />

          {submitting && uploadStage === 'video' && uploadProgress !== null && (
            <div className="space-y-1">
              <div className="w-full h-2 rounded-full bg-[var(--surface-2)] overflow-hidden">
                <div
                  className="h-full bg-[var(--primary)] transition-all duration-150"
                  style={{ width: `${Math.max(2, uploadProgress)}%` }}
                />
              </div>
              <p className="text-xs font-semibold text-[var(--primary)] text-center tabular-nums">
                جاري الرفع إلى المساحة السحابية: {uploadProgress}%
              </p>
            </div>
          )}

          {activePreviewSrc && (
            <div className="space-y-2 pt-1">
              {previewUseEmbed && previewDriveFileId ? (
                <iframe
                  src={buildGoogleDrivePreviewEmbedUrl(previewDriveFileId)}
                  title={title || 'معاينة الفيديو'}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="w-full h-56 rounded-sm bg-[var(--canvas)] border border-[var(--line)]"
                />
              ) : (
                <video
                  ref={previewVideoRef}
                  src={activePreviewSrc}
                  controls
                  playsInline
                  preload="metadata"
                  crossOrigin={
                    videoPreviewObjectUrl || isExternalDrivePreview ? undefined : 'anonymous'
                  }
                  onError={() => {
                    if (previewDriveFileId) {
                      console.warn('[ReelUploadSheet] Direct video preview failed, falling back to Drive embed:', previewDriveFileId);
                      setPreviewUseEmbed(true);
                    }
                  }}
                  className="w-full max-h-56 rounded-sm bg-[var(--canvas)] border border-[var(--line)] object-contain"
                />
              )}
              {videoFile && (
                <Button
                  variant="ghost"
                  size="sm"
                  fullWidth
                  loading={capturingCover}
                  icon={<Camera className="w-4 h-4" />}
                  onClick={handleCaptureCoverFrame}
                >
                  التقاط صورة الغلاف من اللقطة الحالية
                </Button>
              )}
            </div>
          )}
        </Surface>

        {/* Optional Cover Thumbnail (uploaded to Cloud Storage) + Preview */}
        <Surface variant="inset" padding="md" className="space-y-2.5">
          <div className="text-xs font-semibold text-[var(--ink)] flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-[var(--gold)]" />
            <span>صورة الغلاف (اختياري — تُرفع سحابيًا)</span>
          </div>

          <input
            ref={thumbInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handlePickThumb(e.target.files?.[0])}
          />

          {activeThumbSrc && (
            <div className="flex items-center gap-3 p-2 rounded-sm bg-[var(--surface)] border border-[var(--line)]">
              <img
                src={activeThumbSrc}
                alt="معاينة صورة الغلاف"
                referrerPolicy="no-referrer"
                className="w-12 h-16 rounded-sm object-cover border border-[var(--line)] shrink-0"
              />
              <span className="flex-1 text-xs font-semibold text-[var(--ink)] truncate">
                {thumbFile ? thumbFile.name : 'صورة الغلاف الحالية'}
              </span>
              <IconButton
                label="إزالة الصورة"
                variant="ghost"
                onClick={() => {
                  setThumbFile(null);
                  setThumbUrl('');
                  setThumbStoragePath(undefined);
                  if (thumbInputRef.current) thumbInputRef.current.value = '';
                }}
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>
          )}

          <Button
            variant="ghost"
            size="sm"
            fullWidth
            icon={<ImageIcon className="w-4 h-4" />}
            onClick={() => thumbInputRef.current?.click()}
          >
            {activeThumbSrc ? 'تغيير صورة الغلاف' : 'اختيار صورة غلاف (رفع سحابي)'}
          </Button>
        </Surface>
      </div>
    </Sheet>
  );
};
