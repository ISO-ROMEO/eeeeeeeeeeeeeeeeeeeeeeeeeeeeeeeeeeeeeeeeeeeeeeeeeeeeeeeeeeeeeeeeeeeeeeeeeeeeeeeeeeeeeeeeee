import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Trash2,
} from 'lucide-react';
import firestoreRulesText from '../../firestore.rules?raw';
import verifyEmailTemplateHtml from '../../public/email-templates/verify-email.html?raw';
import resetPasswordTemplateHtml from '../../public/email-templates/reset-password.html?raw';
import type {
  AppMakerConfig,
  AuditLogEntry,
  ErrorReportRecord,
  MakerChannel,
  MakerPlatform,
  OrphanAssetRecord,
  Recitation,
  UserProfile,
} from '../types';
import {
  BOOTSTRAP_READER_EMAIL,
  DEFAULT_APP_SHARE_LABEL,
  DEFAULT_APP_SHARE_MESSAGE,
  DEFAULT_APP_SHARE_URL,
  DEFAULT_MAKER_CONFIG,
  appendAuditLog,
  cacheMakerConfig,
  cacheReciterProfile,
  collection,
  db,
  deleteUserByOwner,
  deriveDisplayName,
  doc,
  fetchAuditLogs,
  getDocs,
  limit,
  normalizeMakerConfig,
  normalizeReciterProfile,
  query,
  refreshCurrentUserProfile,
  resendCurrentUserVerification,
  saveMakerConfig,
  saveReciterProfile,
  setUserReaderRole,
  updateDoc,
} from '../services/firebase';
import {
  dismissOrphanAssetRecord,
  fetchOrphanAssets,
  safeDeleteRecitation,
} from '../services/studioActions';
import { LEGAL_FONT_OPTIONS, getLegalFontOption } from '../services/legalConfig';
import { toArabicDigits } from '../utils/arabicNumbers';
import { syncDynamicAppIcon } from '../utils/dynamicAppIcon';
import { getEffectiveShareConfig, shareAppDownloadLink } from '../utils/shareApp';
import { MakerSignature } from '../brand';
import { SplashScreen } from '../components/SplashScreen';
import { ReciterImageEditor } from '../components/ReciterImageEditor';
import { OwnerAdhanManager } from '../components/OwnerAdhanManager';
import { ContentStudioManager } from '../components/ContentStudioManager';
import { LegalAdminEditor } from '../components/LegalAdminEditor';
import {
  deleteErrorReport,
  getLocalErrorReports,
  reportAppError,
  subscribeToOwnerErrorReports,
  updateErrorReportStatus,
} from '../services/errorReporter';
import {
  OwnerAuditTab,
  OwnerErrorAlertsTab,
  OwnerOrphansTab,
  OwnerRecitationsTab,
  OwnerUsersTab,
} from '../features/owner';
import {
  Button,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  ScreenHeader,
  Segmented,
  Select,
  Sheet,
  Slider,
  Surface,
  Switch,
} from '../design/ui';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';

type OwnerTab = 'maker' | 'errors' | 'legal' | 'users' | 'recitations' | 'content' | 'adhan' | 'orphans' | 'audit';

const PLATFORMS: Array<{ id: MakerPlatform; label: string; placeholder: string }> = [
  { id: 'email', label: 'البريد الإلكتروني', placeholder: 'name@example.com' },
  { id: 'telegram', label: 'تيليجرام', placeholder: 'https://t.me/username' },
  { id: 'whatsapp', label: 'واتساب', placeholder: 'https://wa.me/201...' },
  { id: 'youtube', label: 'يوتيوب', placeholder: 'https://youtube.com/@handle' },
  { id: 'instagram', label: 'إنستغرام', placeholder: 'https://instagram.com/handle' },
  { id: 'x', label: 'إكس (تويتر)', placeholder: 'https://x.com/handle' },
  { id: 'facebook', label: 'فيسبوك', placeholder: 'https://facebook.com/page' },
  { id: 'github', label: 'جيت هب', placeholder: 'https://github.com/username' },
  { id: 'website', label: 'موقع شخصي', placeholder: 'https://example.com' },
];

export const OwnerPage: React.FC = () => {
  const navigate = useNavigate();

  const user = useUserDataStore((s) => s.user);
  const setUser = useUserDataStore((s) => s.setUser);
  const settings = useUserDataStore((s) => s.settings);
  const recitations = usePlayerStore((s) => s.recitations);
  const reciterProfile = usePlayerStore((s) => s.reciterProfile);
  const setReciterProfile = usePlayerStore((s) => s.setReciterProfile);
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const setMakerConfig = usePlayerStore((s) => s.setMakerConfig);
  const showToast = useUiStore((s) => s.showToast);

  const isAuthorizedOwner = user?.role === 'owner';

  const [tab, setTab] = useState<OwnerTab>('maker');

  // Maker identity & splash state
  const [makerDraft, setMakerDraft] = useState<AppMakerConfig>(makerConfig);
  const [savingMaker, setSavingMaker] = useState(false);
  const [previewSplash, setPreviewSplash] = useState(false);
  const [newPlatform, setNewPlatform] = useState<MakerPlatform>('telegram');
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');

  // Reciter portrait & name state (Owner panel control)
  const [reciterNameDraft, setReciterNameDraft] = useState(reciterProfile.name);
  const [reciterAvatarDraft, setReciterAvatarDraft] = useState(reciterProfile.avatarUrl);
  const [reciterFocalX, setReciterFocalX] = useState(reciterProfile.portraitFocalPoint?.x ?? 50);
  const [reciterFocalY, setReciterFocalY] = useState(reciterProfile.portraitFocalPoint?.y ?? 20);
  const [savingReciter, setSavingReciter] = useState(false);

  // Users state
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [roleDocsMap, setRoleDocsMap] = useState<Record<string, 'owner' | 'reader' | 'listener'>>({});
  const [updatingRoleUid, setUpdatingRoleUid] = useState<string | null>(null);
  const [roleActionError, setRoleActionError] = useState<{
    code: string;
    detail: string;
  } | null>(null);
  const [copiedRules, setCopiedRules] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [deleteUserTarget, setDeleteUserTarget] = useState<UserProfile | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [refreshingVerify, setRefreshingVerify] = useState(false);

  // Recitations moderation state
  const [recFilter, setRecFilter] = useState<'all' | 'published' | 'needs_review' | 'draft'>('all');
  const [deleteTarget, setDeleteTarget] = useState<Recitation | null>(null);
  const [deletingRec, setDeletingRec] = useState(false);

  // Orphans state
  const [orphans, setOrphans] = useState<OrphanAssetRecord[]>([]);
  const [loadingOrphans, setLoadingOrphans] = useState(false);

  // Audit logs state
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Urgent Error Alerts state
  const [errorReports, setErrorReports] = useState<ErrorReportRecord[]>([]);
  const [loadingErrorReports, setLoadingErrorReports] = useState(false);
  const [busyErrorId, setBusyErrorId] = useState<string | null>(null);
  const [sendingTestAlert, setSendingTestAlert] = useState(false);
  const [localErrorCount, setLocalErrorCount] = useState<number>(() => getLocalErrorReports().length);
  const refreshTimerRef = useRef<number | null>(null);
  const copiedRulesTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
      if (copiedRulesTimerRef.current !== null) window.clearTimeout(copiedRulesTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setMakerDraft(makerConfig);
  }, [makerConfig]);

  useEffect(() => {
    setReciterNameDraft(reciterProfile.name);
    setReciterAvatarDraft(reciterProfile.avatarUrl);
    setReciterFocalX(reciterProfile.portraitFocalPoint?.x ?? 50);
    setReciterFocalY(reciterProfile.portraitFocalPoint?.y ?? 20);
  }, [reciterProfile]);

  const loadUsers = useCallback(() => {
    setLoadingUsers(true);
    setUsersError(null);
    Promise.all([
      getDocs(query(collection(db, 'users'), limit(200))),
      getDocs(query(collection(db, 'roles'), limit(200))).catch((err) => {
        console.warn('[OwnerPage] failed to fetch roles collection:', err);
        return null;
      }),
    ])
      .then(([usersSnap, rolesSnap]) => {
        const list = usersSnap.docs.map((d) => ({
          ...(d.data() as UserProfile),
          uid: (d.data() as UserProfile).uid || d.id,
        }));
        setUsersList(list);
        if (rolesSnap) {
          const map: Record<string, 'owner' | 'reader' | 'listener'> = {};
          rolesSnap.docs.forEach((d) => {
            const r = d.data()?.role;
            if (r === 'owner' || r === 'reader' || r === 'listener') {
              map[d.id] = r;
            }
          });
          setRoleDocsMap(map);
        }
      })
      .catch((err) => {
        console.warn('[OwnerPage] loadUsers failed:', err);
        const code = (err as { code?: string })?.code || 'unknown';
        setUsersError(
          `تعذر جلب قائمة المستخدمين (${code}). تحقق من إعدادات الحماية وصلاحية حساب المالك.`
        );
      })
      .finally(() => setLoadingUsers(false));
  }, []);

  const loadOrphans = useCallback(() => {
    setLoadingOrphans(true);
    fetchOrphanAssets(50)
      .then(setOrphans)
      .catch((err) => {
        console.warn('[OwnerPage] fetchOrphanAssets failed:', err);
        showToast('تعذر جلب قائمة الملفات اليتيمة حاليًا.', 'warning');
      })
      .finally(() => setLoadingOrphans(false));
  }, [showToast]);

  useEffect(() => {
    if (!isAuthorizedOwner) return;
    if (tab === 'users' && usersList.length === 0 && !usersError) {
      loadUsers();
    }
    if (tab === 'orphans') {
      loadOrphans();
    }
    if (tab === 'audit') {
      setLoadingLogs(true);
      fetchAuditLogs(40)
        .then(setAuditLogs)
        .catch((err) => {
          console.warn('[OwnerPage] fetchAuditLogs failed:', err);
          showToast('تعذر جلب سجل التدقيق حاليًا.', 'warning');
        })
        .finally(() => setLoadingLogs(false));
    }
  }, [isAuthorizedOwner, tab, usersList.length, usersError, loadUsers, loadOrphans, showToast]);

  useEffect(() => {
    if (!isAuthorizedOwner) return;
    setLoadingErrorReports(true);
    setLocalErrorCount(getLocalErrorReports().length);
    const unsub = subscribeToOwnerErrorReports(
      (list) => {
        setErrorReports(list);
        setLoadingErrorReports(false);
      },
      (err) => {
        console.warn('[OwnerPage] error reports subscription failed:', err);
        setLoadingErrorReports(false);
      }
    );
    return unsub;
  }, [isAuthorizedOwner]);

  const openErrorCount = useMemo(
    () => errorReports.filter((r) => r.status !== 'resolved').length,
    [errorReports]
  );

  const handleRefreshErrorReports = () => {
    setLocalErrorCount(getLocalErrorReports().length);
    setLoadingErrorReports(true);
    if (refreshTimerRef.current !== null) window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => setLoadingErrorReports(false), 350);
  };

  const handleSendTestErrorAlert = async () => {
    setSendingTestAlert(true);
    try {
      const created = await reportAppError({
        source: 'manual',
        severity: 'medium',
        error: new Error('تنبيه تجريبي من الديوان للتحقق من وصول إشعارات الأعطال للمالك بنجاح.'),
        userRole: 'owner',
        route: '/owner',
        skipIgnoreCheck: true,
        bypassRateLimit: true,
      });
      if (created) {
        setLocalErrorCount(getLocalErrorReports().length);
        showToast('تم إرسال التنبيه التجريبي إلى مركز تنبيهات المالك.', 'success');
      } else {
        showToast('تعذّر إرسال التنبيه التجريبي حاليًا.', 'warning');
      }
    } catch (err) {
      console.warn('[OwnerPage] send test error alert failed:', err);
      showToast('تعذّر إرسال التنبيه التجريبي حاليًا.', 'warning');
    } finally {
      setSendingTestAlert(false);
    }
  };

  const handleToggleErrorResolved = async (report: ErrorReportRecord) => {
    if (!user?.uid) return;
    const nextStatus = report.status === 'resolved' ? 'open' : 'resolved';
    setBusyErrorId(report.id);
    try {
      await updateErrorReportStatus(report.id, nextStatus, user.uid);
      showToast(
        nextStatus === 'resolved' ? 'تم تحديد العطل كمُصلح.' : 'تمت إعادة فتح التنبيه.',
        'success'
      );
    } catch (err) {
      console.warn('[OwnerPage] updateErrorReportStatus failed:', err);
      showToast('تعذّر تحديث حالة التنبيه حاليًا.', 'danger');
    } finally {
      setBusyErrorId(null);
    }
  };

  const handleDeleteErrorReport = async (report: ErrorReportRecord) => {
    setBusyErrorId(report.id);
    try {
      await deleteErrorReport(report.id);
      showToast('تم حذف سجل العطل.', 'success');
    } catch (err) {
      console.warn('[OwnerPage] deleteErrorReport failed:', err);
      showToast('تعذّر حذف سجل العطل حاليًا.', 'danger');
    } finally {
      setBusyErrorId(null);
    }
  };

  const handleClearResolvedErrors = async () => {
    const resolved = errorReports.filter((r) => r.status === 'resolved');
    if (resolved.length === 0) return;
    try {
      await Promise.all(resolved.map((r) => deleteErrorReport(r.id)));
      showToast('تم مسح التنبيهات المُصلحة.', 'success');
    } catch (err) {
      console.warn('[OwnerPage] clearResolvedErrors failed:', err);
      showToast('تعذّر مسح بعض التنبيهات المُصلحة.', 'warning');
    }
  };

  const totalListens = useMemo(
    () => recitations.reduce((acc, r) => acc + (r.listenCount || 0), 0),
    [recitations]
  );

  const filteredUsers = useMemo(
    () =>
      usersList.filter(
        (u) =>
          (u.displayName || '').toLowerCase().includes(userSearch.toLowerCase()) ||
          (u.email || '').toLowerCase().includes(userSearch.toLowerCase())
      ),
    [usersList, userSearch]
  );

  const filteredRecitations = useMemo(
    () =>
      recitations.filter((r) =>
        recFilter === 'all' ? true : (r.status || 'published') === recFilter
      ),
    [recitations, recFilter]
  );

  if (!isAuthorizedOwner || !user) {
    return (
      <div className="min-h-dvh flex flex-col">
        <ScreenHeader title="الديوان (لوحة المالك)" backTo="/more" />
        <div className="max-w-lg mx-auto px-4 py-12 w-full">
          <EmptyState
            icon={<AlertCircle className="w-7 h-7 text-[var(--danger)]" />}
            title="لوحة «الديوان» حصرية لمالك المشروع"
            description="هذه اللوحة مخصّصة لحساب مالك المشروع فقط."
            actionLabel="العودة للمزيد"
            onAction={() => navigate('/more')}
          />
        </div>
      </div>
    );
  }

  const handleAddChannel = () => {
    const val = newValue.trim();
    if (!val) return;
    if (newPlatform === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      showToast('يرجى إدخال بريد إلكتروني صحيح.', 'warning');
      return;
    }
    if (newPlatform !== 'email' && !/^https?:\/\/.+/i.test(val)) {
      showToast('يرجى إدخال رابط يبدأ بـ https:// أو http://', 'warning');
      return;
    }
    const platformLabel = PLATFORMS.find((p) => p.id === newPlatform)?.label || newPlatform;
    const ch: MakerChannel = {
      id: `ch-${Date.now()}`,
      platform: newPlatform,
      label: newLabel.trim() || platformLabel,
      value: val,
      visible: true,
      order: makerDraft.channels.length,
    };
    setMakerDraft((prev) => ({
      ...prev,
      channels: [...prev.channels, ch],
    }));
    setNewLabel('');
    setNewValue('');
  };

  const handleMoveChannel = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= makerDraft.channels.length) return;
    const copy = [...makerDraft.channels];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setMakerDraft((prev) => ({
      ...prev,
      channels: copy.map((c, i) => ({ ...c, order: i })),
    }));
  };

  const handleSaveMaker = async () => {
    setSavingMaker(true);
    const normalized = normalizeMakerConfig({
      ...makerDraft,
      updatedAt: Date.now(),
    });
    setMakerConfig(normalized);
    cacheMakerConfig(normalized);
    try {
      await saveMakerConfig(normalized, user.uid);
      showToast('تم حفظ خط المصحف والإهداء وأزمنة الافتتاحية وبطاقة الصانع في السحابة بنجاح.', 'success');
    } catch (err) {
      console.warn('[OwnerPage] saveMakerConfig failed:', err);
      showToast(
        'تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.',
        'warning'
      );
    } finally {
      setSavingMaker(false);
    }
  };

  const describeRoleError = (code: string): string => {
    if (code === 'permission-denied') {
      return 'إعدادات الحماية الحالية لا تسمح بتعديل الصلاحيات. تأكد من تحديث إعدادات الحماية ونشرها ثم أعد المحاولة.';
    }
    if (code === 'unauthenticated') {
      return 'انتهت جلسة تسجيل الدخول. سجّل الخروج ثم ادخل بحساب المالك مرة أخرى.';
    }
    if (code === 'unavailable') {
      return 'تعذر الاتصال بخوادم السحابة حاليًا. تحقق من الإنترنت ثم أعد المحاولة.';
    }
    if (code === 'failed-precondition') {
      return 'إعداد قاعدة البيانات غير مكتمل أو يرفض الطلب حاليًا.';
    }
    return 'السحابة رفضت حفظ تعديل الصلاحية. انسخ إعدادات الحماية المحدّثة ونفّذها ثم أعد المحاولة.';
  };

  const handleCopyFirestoreRules = async () => {
    try {
      await navigator.clipboard.writeText(firestoreRulesText);
      setCopiedRules(true);
      showToast('تم نسخ إعدادات الحماية المحدّثة للحافظة.', 'success');
      if (copiedRulesTimerRef.current !== null) window.clearTimeout(copiedRulesTimerRef.current);
      copiedRulesTimerRef.current = window.setTimeout(() => setCopiedRules(false), 2600);
    } catch (err) {
      console.warn('[OwnerPage] copy firestore rules failed:', err);
      showToast('تعذر النسخ التلقائي — يرجى المحاولة يدويًا.', 'warning');
    }
  };

  const handleToggleUserReaderRole = async (target: UserProfile, nextRole: 'reader' | 'listener') => {
    setUpdatingRoleUid(target.uid);
    setRoleActionError(null);
    const label = deriveDisplayName(target.displayName, target.email);
    try {
      await setUserReaderRole({
        targetUid: target.uid,
        targetEmail: target.email,
        targetName: label,
        nextRole,
        actorUid: user.uid,
      });
      setRoleDocsMap((prev) => ({ ...prev, [target.uid]: nextRole }));
      setUsersList((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: nextRole } : u))
      );
      showToast(
        nextRole === 'reader'
          ? `تمت ترقية ${label} إلى لوحة القارئ بنجاح.`
          : `تمت إعادة ${label} إلى صلاحية مستمع.`,
        'success'
      );
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      const detail = describeRoleError(code);
      setRoleActionError({ code, detail });
      showToast(`السحابة رفضت الترقية (${code}).`, 'warning');
    } finally {
      setUpdatingRoleUid(null);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!deleteUserTarget || !user) return;
    setDeletingUser(true);
    setRoleActionError(null);
    const label = deriveDisplayName(deleteUserTarget.displayName, deleteUserTarget.email);
    try {
      await deleteUserByOwner({
        targetUid: deleteUserTarget.uid,
        targetEmail: deleteUserTarget.email,
        targetName: label,
        actorUid: user.uid,
      });
      setUsersList((prev) => prev.filter((u) => u.uid !== deleteUserTarget.uid));
      setRoleDocsMap((prev) => {
        const next = { ...prev };
        if ((deleteUserTarget.email || '').trim().toLowerCase() === BOOTSTRAP_READER_EMAIL) {
          next[deleteUserTarget.uid] = 'listener';
        } else {
          delete next[deleteUserTarget.uid];
        }
        return next;
      });
      setDeleteUserTarget(null);
      showToast(`تمت إزالة ${label} من التطبيق وإلغاء صلاحياته بنجاح.`, 'success');
    } catch (err) {
      const code = (err as { code?: string })?.code || 'unknown';
      const detail = describeRoleError(code);
      setRoleActionError({ code, detail });
      showToast(`تعذر حذف المستخدم من السحابة (${code}).`, 'warning');
    } finally {
      setDeletingUser(false);
    }
  };

  const handleResendVerifyEmail = async () => {
    setSendingVerify(true);
    try {
      await resendCurrentUserVerification();
      showToast('تم إرسال رابط التوثيق إلى بريدك الإلكتروني.', 'success');
    } catch (err) {
      console.warn('[OwnerPage] resend verification failed:', err);
      showToast('تعذر إرسال رابط التوثيق حاليًا، يرجى المحاولة بعد دقيقة.', 'warning');
    } finally {
      setSendingVerify(false);
    }
  };

  const handleRefreshVerifyStatus = async () => {
    setRefreshingVerify(true);
    try {
      const refreshed = await refreshCurrentUserProfile();
      if (refreshed) {
        setUser(refreshed);
        showToast(
          refreshed.emailVerified
            ? 'تم التحقق من توثيق البريد الإلكتروني بنجاح.'
            : 'البريد لم يُوثّق بعد؛ افتح الرابط المرسل في بريدك ثم أعد التحديث.',
          refreshed.emailVerified ? 'success' : 'info'
        );
      }
    } catch (err) {
      console.warn('[OwnerPage] refresh verification status failed:', err);
      showToast('تعذر تحديث حالة الحساب حاليًا.', 'warning');
    } finally {
      setRefreshingVerify(false);
    }
  };

  const handleSaveReciterPortrait = async () => {
    setSavingReciter(true);
    const updated = normalizeReciterProfile({
      ...reciterProfile,
      name: reciterNameDraft.trim() || reciterProfile.name,
      avatarUrl: reciterAvatarDraft || reciterProfile.avatarUrl,
      portraitFocalPoint: { x: reciterFocalX, y: reciterFocalY },
    });
    setReciterProfile(updated);
    cacheReciterProfile(updated);
    syncDynamicAppIcon(updated.avatarUrl, updated.name);
    try {
      await saveReciterProfile(updated, user.uid);
      showToast('تم حفظ صورة القارئ وتحديث الأيقونة الحية بنجاح.', 'success');
    } catch (err) {
      console.warn('[OwnerPage] saveReciterProfile failed:', err);
      showToast(
        'تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.',
        'warning'
      );
    } finally {
      setSavingReciter(false);
    }
  };

  const handleResetSplashTimings = () => {
    setMakerDraft((p) => ({
      ...p,
      dedicationEnabled: true,
      dedicationText: DEFAULT_MAKER_CONFIG.dedicationText,
      dedicationSubtext: DEFAULT_MAKER_CONFIG.dedicationSubtext,
      dedicationDurationMs: DEFAULT_MAKER_CONFIG.dedicationDurationMs,
      dedicationSubtextDurationMs: DEFAULT_MAKER_CONFIG.dedicationSubtextDurationMs,
      dedicationSubtextHoldMs: DEFAULT_MAKER_CONFIG.dedicationSubtextHoldMs,
      penWriteDurationMs: DEFAULT_MAKER_CONFIG.penWriteDurationMs,
      makerHoldDurationMs: DEFAULT_MAKER_CONFIG.makerHoldDurationMs,
      makerSlideDurationMs: DEFAULT_MAKER_CONFIG.makerSlideDurationMs,
      reciterDurationMs: DEFAULT_MAKER_CONFIG.reciterDurationMs,
    }));
  };

  const hasDedicationSubtextDraft = Boolean((makerDraft.dedicationSubtext || '').trim());
  const totalSplashSec = (
    ((makerDraft.dedicationEnabled !== false && (makerDraft.dedicationText || '').trim()
      ? Math.round((makerDraft.dedicationDurationMs ?? 3600) * (hasDedicationSubtextDraft ? 0.88 : 1)) +
        (hasDedicationSubtextDraft
          ? 220 +
            (makerDraft.dedicationSubtextDurationMs ?? 6400) +
            (makerDraft.dedicationSubtextHoldMs ?? 1400)
          : 750) +
        650
      : 0) +
      (makerDraft.penWriteDurationMs ?? 4600) +
      160 +
      (makerDraft.makerHoldDurationMs ?? 700) +
      (makerDraft.makerSlideDurationMs ?? 1350) +
      (makerDraft.reciterDurationMs ?? 4400)) /
    1000
  ).toFixed(1);

  const subtextWriteSec = (makerDraft.dedicationSubtextDurationMs ?? 6400) / 1000;
  const subtextSpeedLabel =
    subtextWriteSec >= 8
      ? 'هادئة جدًا ومتأنية'
      : subtextWriteSec >= 5
        ? 'متوازنة ومريحة للقراءة'
        : 'سريعة';

  const handleUpdateRecStatus = async (
    rec: Recitation,
    nextStatus: 'published' | 'needs_review' | 'draft'
  ) => {
    try {
      await updateDoc(doc(db, 'recitations', rec.id), {
        status: nextStatus,
        updatedAt: Date.now(),
      });
      await appendAuditLog({
        actorUid: user.uid,
        action: 'UPDATE_RECITATION_STATUS',
        target: `recitations/${rec.id}`,
        summary: `تغيير حالة ${rec.surahName} إلى ${nextStatus}`,
      });
      showToast(`تم تحديث حالة ${rec.surahName}.`, 'success');
    } catch (err) {
      console.warn('[OwnerPage] updateDoc recitation status failed:', err);
      showToast('تعذر تغيير حالة التلاوة.', 'danger');
    }
  };

  const handleConfirmDeleteRec = async () => {
    if (!deleteTarget) return;
    setDeletingRec(true);
    try {
      await safeDeleteRecitation({ recitation: deleteTarget, actorUid: user.uid });
      if (deleteTarget.isBundled) {
        usePlayerStore
          .getState()
          .setRecitations(recitations.filter((r) => r.id !== deleteTarget.id));
        showToast(
          `تم حذف سورة ${deleteTarget.surahName.replace(/^سورة\s+/, '')} من التطبيق لجميع المستخدمين، ويمكن استعادتها من الاستوديو.`,
          'info'
        );
      } else {
        showToast(`تم حذف ${deleteTarget.surahName} وإدراج ملفها في طابور اليتامى.`, 'info');
      }
      setDeleteTarget(null);
    } catch (err) {
      console.warn('[OwnerPage] safeDeleteRecitation failed:', err);
      showToast('تعذر حذف التلاوة.', 'danger');
    } finally {
      setDeletingRec(false);
    }
  };

  const handleDismissOrphan = async (item: OrphanAssetRecord) => {
    try {
      await dismissOrphanAssetRecord(item.id);
      setOrphans((prev) => prev.filter((o) => o.id !== item.id));
      showToast('تمت إزالة السجل من طابور اليتامى.', 'success');
    } catch (err) {
      console.warn('[OwnerPage] dismissOrphanAssetRecord failed:', err);
      showToast('تعذر إزالة السجل.', 'danger');
    }
  };

  return (
    <div className="min-h-dvh flex flex-col w-full max-w-full overflow-x-clip">
      <ScreenHeader
        title="الديوان (لوحة المالك)"
        backTo="/more"
      />

      <div className="max-w-5xl w-full min-w-0 mx-auto px-4 py-4 space-y-5 overflow-x-clip">
        <Segmented
          fullWidth
          ariaLabel="أقسام الديوان"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'maker', label: 'التوقيع' },
            {
              value: 'errors',
              label:
                openErrorCount > 0
                  ? `التنبيهات (${settings.digitsMode === 'arabic' ? toArabicDigits(String(openErrorCount)) : openErrorCount})`
                  : 'التنبيهات',
            },
            { value: 'legal', label: 'الخصوصية والشروط' },
            { value: 'users', label: 'الأدوار' },
            { value: 'recitations', label: 'التلاوات' },
            { value: 'content', label: 'مِشكاة والأذكار' },
            { value: 'adhan', label: 'الأذان' },
            { value: 'orphans', label: 'اليتامى' },
            { value: 'audit', label: 'التدقيق' },
          ]}
        />

        {tab === 'errors' && (
          <OwnerErrorAlertsTab
            reports={errorReports}
            localCount={localErrorCount}
            loading={loadingErrorReports}
            digitsMode={settings.digitsMode}
            busyId={busyErrorId}
            sendingTest={sendingTestAlert}
            onRefresh={handleRefreshErrorReports}
            onSendTestAlert={handleSendTestErrorAlert}
            onToggleResolved={handleToggleErrorResolved}
            onDeleteReport={handleDeleteErrorReport}
            onClearResolved={handleClearResolvedErrors}
            onCopyReport={async (text) => {
              try {
                await navigator.clipboard.writeText(text);
                showToast('تم نسخ تقرير العطل الكامل.', 'success');
              } catch {
                showToast('تعذّر النسخ التلقائي على هذا المتصفح.', 'warning');
              }
            }}
          />
        )}
        {tab === 'legal' && user?.uid && <LegalAdminEditor actorUid={user.uid} />}
        {tab === 'content' && <ContentStudioManager />}
        {tab === 'adhan' && <OwnerAdhanManager />}

        {tab === 'maker' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <Surface variant="elevated" padding="lg" className="lg:col-span-7 space-y-4">
              <h2 className="font-amiri text-lg font-bold text-[var(--primary)]">
                هوية الصانع وقنوات التواصل الرسمية
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                    التوقيع الرسمي
                  </label>
                  <input
                    type="text"
                    value={makerDraft.makerTitle}
                    onChange={(e) =>
                      setMakerDraft((p) => ({ ...p, makerTitle: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                    اسم صاحب المشروع
                  </label>
                  <input
                    type="text"
                    value={makerDraft.makerName}
                    onChange={(e) =>
                      setMakerDraft((p) => ({ ...p, makerName: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                    العنوان الفرعي بالافتتاحية
                  </label>
                  <input
                    type="text"
                    value={makerDraft.introCreditSubtext || ''}
                    onChange={(e) =>
                      setMakerDraft((p) => ({ ...p, introCreditSubtext: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                    نص الحقوق
                  </label>
                  <input
                    type="text"
                    value={makerDraft.copyrightText}
                    onChange={(e) =>
                      setMakerDraft((p) => ({ ...p, copyrightText: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
                  />
                </div>
              </div>

              {/* Owner-Controlled Quran Reading Font */}
              <Surface variant="inset" padding="md" className="space-y-3 border-[color-mix(in_srgb,var(--gold)_38%,var(--line))]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[var(--primary)]">
                      خط قراءة المصحف المعتمد
                    </div>
                    <p className="text-xs text-[var(--ink-2)]">
                      صلاحية حصرية للمالك لتوحيد خط قراءة المصحف لدى جميع المستخدمين (يبقى التحكم في الحجم للمستخدم).
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--gold)]">
                    {getLegalFontOption(makerDraft.readingFontFamily || 'amiri_quran').label}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {LEGAL_FONT_OPTIONS.map((opt) => {
                    const active = (makerDraft.readingFontFamily || 'amiri_quran') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setMakerDraft((p) => ({ ...p, readingFontFamily: opt.id }))
                        }
                        className={`p-2.5 rounded-md border text-start transition-colors cursor-pointer space-y-1 ${
                          active
                            ? 'bg-[var(--primary-tint)] border-[var(--primary)] shadow-xs'
                            : 'bg-[var(--surface)] border-[var(--line)] hover:border-[var(--line-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold text-[var(--ink)] truncate">
                            {opt.label}
                          </span>
                          {active && <Check className="w-3.5 h-3.5 text-[var(--primary)] shrink-0" />}
                        </div>
                        <p
                          className="text-sm text-[var(--ink-2)] truncate"
                          style={{ fontFamily: opt.cssFamily }}
                        >
                          بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-md border border-[color-mix(in_srgb,var(--gold)_32%,var(--line))] bg-[var(--surface)] px-4 py-3 text-center">
                  <p
                    className="text-xl text-[var(--ink)] leading-[2.2]"
                    style={{
                      fontFamily: getLegalFontOption(makerDraft.readingFontFamily || 'amiri_quran')
                        .cssFamily,
                    }}
                  >
                    إِنَّآ أَعۡطَيۡنَٰكَ ٱلۡكَوۡثَرَ ﴿١﴾ فَصَلِّ لِرَبِّكَ وَٱنۡحَرۡ ﴿٢﴾
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-[var(--ink-2)]">
                    يُطبّق فورًا على المصحف وكافة شاشات الآيات لجميع المستخدمين بعد الحفظ.
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    loading={savingMaker}
                    onClick={() => void handleSaveMaker()}
                  >
                    تطبيق وحفظ الخط للجميع
                  </Button>
                </div>
              </Surface>

              {/* Dedication & Splash Sequence Controls */}
              <Surface variant="inset" padding="md" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[var(--primary)]">
                      الإهداء ومشهد الافتتاحية
                    </div>
                    <p className="text-xs text-[var(--ink-2)]">
                      يظهر الإهداء أولًا بالمنتصف، ثم يُكتب التوقيع بالقلم بالمنتصف وينزلق للأسفل ليظهر القارئ وصورته.
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[var(--gold)] tabular-nums">
                    المجموع: {toArabicDigits(totalSplashSec, settings.digitsMode)} ث
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--ink)]">
                      إظهار عبارة الإهداء قبل الافتتاحية
                    </div>
                    <p className="text-xs text-[var(--ink-2)]">
                      تُعرض منفردة في منتصف الشاشة قبل اسم الصانع والقارئ.
                    </p>
                  </div>
                  <Switch
                    checked={makerDraft.dedicationEnabled !== false}
                    onChange={(checked) =>
                      setMakerDraft((p) => ({ ...p, dedicationEnabled: checked }))
                    }
                    ariaLabel="إظهار عبارة الإهداء قبل الافتتاحية"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                    نص الإهداء (بمنتصف الصفحة)
                  </label>
                  <input
                    type="text"
                    value={makerDraft.dedicationText ?? ''}
                    onChange={(e) =>
                      setMakerDraft((p) => ({ ...p, dedicationText: e.target.value }))
                    }
                    placeholder="على روح خال القارئ"
                    className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                    النص الفرعي / الدعاء أسفل الإهداء
                  </label>
                  <textarea
                    rows={3}
                    value={makerDraft.dedicationSubtext ?? ''}
                    onChange={(e) =>
                      setMakerDraft((p) => ({ ...p, dedicationSubtext: e.target.value }))
                    }
                    placeholder="اكتب الدعاء أو النص الفرعي (تُكتب كل جملة على حدة بتتابع هادئ)..."
                    className="w-full p-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm leading-relaxed"
                  />
                  <p className="text-xs text-[var(--ink-2)] mt-1">
                    يُقسَّم النص تلقائيًا عند الفواصل العربية (،) أو السطر الجديد ليُكتب جملةً تلو الأخرى من اليمين إلى اليسار.
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        زمن كتابة الإهداء الرئيسي
                      </span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(
                          ((makerDraft.dedicationDurationMs ?? 3600) / 1000).toFixed(1),
                          settings.digitsMode
                        )}{' '}
                        ث
                      </span>
                    </div>
                    <Slider
                      ariaLabel="زمن كتابة الإهداء الرئيسي"
                      min={1.0}
                      max={12}
                      step={0.1}
                      value={(makerDraft.dedicationDurationMs ?? 3600) / 1000}
                      onChange={(val) =>
                        setMakerDraft((p) => ({
                          ...p,
                          dedicationDurationMs: Math.round(val * 1000),
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        زمن وسرعة كتابة النص الفرعي (الدعاء)
                      </span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(subtextWriteSec.toFixed(1), settings.digitsMode)} ث ·{' '}
                        {subtextSpeedLabel}
                      </span>
                    </div>
                    <Slider
                      ariaLabel="زمن وسرعة كتابة النص الفرعي"
                      min={1.5}
                      max={16}
                      step={0.2}
                      value={subtextWriteSec}
                      onChange={(val) =>
                        setMakerDraft((p) => ({
                          ...p,
                          dedicationSubtextDurationMs: Math.round(val * 1000),
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        وقفة قراءة الدعاء قبل الانتقال للتوقيع
                      </span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(
                          ((makerDraft.dedicationSubtextHoldMs ?? 1400) / 1000).toFixed(1),
                          settings.digitsMode
                        )}{' '}
                        ث
                      </span>
                    </div>
                    <Slider
                      ariaLabel="وقفة قراءة الدعاء"
                      min={0.5}
                      max={6}
                      step={0.1}
                      value={(makerDraft.dedicationSubtextHoldMs ?? 1400) / 1000}
                      onChange={(val) =>
                        setMakerDraft((p) => ({
                          ...p,
                          dedicationSubtextHoldMs: Math.round(val * 1000),
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        زمن كتابة «بقلم إسلام رمضان» بالريشة
                      </span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(
                          ((makerDraft.penWriteDurationMs ?? 4600) / 1000).toFixed(1),
                          settings.digitsMode
                        )}{' '}
                        ث
                      </span>
                    </div>
                    <Slider
                      ariaLabel="زمن كتابة الاسم بالريشة"
                      min={1.0}
                      max={10}
                      step={0.1}
                      value={(makerDraft.penWriteDurationMs ?? 4600) / 1000}
                      onChange={(val) =>
                        setMakerDraft((p) => ({
                          ...p,
                          penWriteDurationMs: Math.round(val * 1000),
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        وقفة قصيرة بالمنتصف بعد اكتمال الكتابة
                      </span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(
                          ((makerDraft.makerHoldDurationMs ?? 700) / 1000).toFixed(1),
                          settings.digitsMode
                        )}{' '}
                        ث
                      </span>
                    </div>
                    <Slider
                      ariaLabel="وقفة قصيرة بعد اكتمال الكتابة"
                      min={0.3}
                      max={5}
                      step={0.1}
                      value={(makerDraft.makerHoldDurationMs ?? 700) / 1000}
                      onChange={(val) =>
                        setMakerDraft((p) => ({
                          ...p,
                          makerHoldDurationMs: Math.round(val * 1000),
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        زمن سحب التوقيع للأسفل
                      </span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(
                          ((makerDraft.makerSlideDurationMs ?? 1350) / 1000).toFixed(1),
                          settings.digitsMode
                        )}{' '}
                        ث
                      </span>
                    </div>
                    <Slider
                      ariaLabel="زمن سحب التوقيع للأسفل"
                      min={0.5}
                      max={3}
                      step={0.1}
                      value={(makerDraft.makerSlideDurationMs ?? 1350) / 1000}
                      onChange={(val) =>
                        setMakerDraft((p) => ({
                          ...p,
                          makerSlideDurationMs: Math.round(val * 1000),
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[var(--ink)]">
                        زمن تفتّح صورة القارئ وكتابة اسمه
                      </span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        {toArabicDigits(
                          ((makerDraft.reciterDurationMs ?? 4400) / 1000).toFixed(1),
                          settings.digitsMode
                        )}{' '}
                        ث
                      </span>
                    </div>
                    <Slider
                      ariaLabel="زمن تفتّح صورة القارئ وكتابة اسمه"
                      min={1.8}
                      max={10}
                      step={0.1}
                      value={(makerDraft.reciterDurationMs ?? 4400) / 1000}
                      onChange={(val) =>
                        setMakerDraft((p) => ({
                          ...p,
                          reciterDurationMs: Math.round(val * 1000),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Play className="w-4 h-4" />}
                    onClick={() => setPreviewSplash(true)}
                  >
                    معاينة الافتتاحية كاملة
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<RotateCcw className="w-4 h-4" />}
                    onClick={handleResetSplashTimings}
                  >
                    استعادة الافتراضي
                  </Button>
                </div>
              </Surface>

              <Surface variant="inset" padding="md" className="space-y-3">
                <div className="text-xs font-semibold text-[var(--primary)]">
                  إضافة قناة تواصل
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Select
                    label="منصة التواصل"
                    ariaLabel="منصة التواصل"
                    value={newPlatform}
                    onChange={(v) => setNewPlatform(v as MakerPlatform)}
                    options={PLATFORMS.map((p) => ({ value: p.id, label: p.label }))}
                    className="bg-[var(--surface)]"
                  />
                  <input
                    type="text"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="الاسم الظاهر"
                    className="min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs"
                  />
                  <input
                    type="text"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder={PLATFORMS.find((p) => p.id === newPlatform)?.placeholder}
                    dir="ltr"
                    className="min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs"
                  />
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus className="w-4 h-4" />}
                  onClick={handleAddChannel}
                >
                  إضافة القناة
                </Button>
              </Surface>

              {makerDraft.channels.length > 0 && (
                <ListGroup title="القنوات المضافة">
                  {makerDraft.channels.map((ch, idx) => (
                    <ListRow
                      key={ch.id}
                      title={ch.label}
                      subtitle={ch.value}
                      trailing={
                        <div className="flex items-center gap-1">
                          <IconButton
                            label="لأعلى"
                            variant="ghost"
                            onClick={() => handleMoveChannel(idx, -1)}
                          >
                            <ArrowUp className="w-4 h-4" />
                          </IconButton>
                          <IconButton
                            label="لأسفل"
                            variant="ghost"
                            onClick={() => handleMoveChannel(idx, 1)}
                          >
                            <ArrowDown className="w-4 h-4" />
                          </IconButton>
                          <IconButton
                            label={ch.visible ? 'إخفاء' : 'إظهار'}
                            variant="ghost"
                            onClick={() =>
                              setMakerDraft((p) => ({
                                ...p,
                                channels: p.channels.map((c) =>
                                  c.id === ch.id ? { ...c, visible: !c.visible } : c
                                ),
                              }))
                            }
                          >
                            {ch.visible ? (
                              <Eye className="w-4 h-4 text-[var(--success)]" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </IconButton>
                          <IconButton
                            label="حذف القناة"
                            variant="ghost"
                            onClick={() =>
                              setMakerDraft((p) => ({
                                ...p,
                                channels: p.channels.filter((c) => c.id !== ch.id),
                              }))
                            }
                            className="text-[var(--danger)]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </IconButton>
                        </div>
                      }
                    />
                  ))}
                </ListGroup>
              )}

              <Surface variant="inset" padding="md" className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-md bg-gradient-to-b from-[#F4D98D] to-[#B78926] text-[#1A1305] flex items-center justify-center shrink-0 shadow-[0_3px_0_#7F5C13,inset_0_1px_0_rgba(255,255,255,0.6)]">
                      <Share2 className="w-4 h-4" strokeWidth={2.3} />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--ink)]">
                        زر مشاركة التطبيق
                      </div>
                      <div className="text-xs text-[var(--ink-2)]">
                        يتحكم في الزر الظاهر للجميع في الرئيسية وصفحة المزيد لإرسال رابط التنزيل
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={makerDraft.shareEnabled !== false}
                    onChange={(next) =>
                      setMakerDraft((p) => ({ ...p, shareEnabled: next }))
                    }
                    ariaLabel="إظهار زر مشاركة التطبيق"
                  />
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    نص زر المشاركة
                  </span>
                  <input
                    value={makerDraft.shareButtonLabel ?? DEFAULT_APP_SHARE_LABEL}
                    onChange={(e) =>
                      setMakerDraft((p) => ({
                        ...p,
                        shareButtonLabel: e.target.value,
                      }))
                    }
                    placeholder={DEFAULT_APP_SHARE_LABEL}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-semibold"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    رابط صفحة تنزيل التطبيق
                  </span>
                  <input
                    dir="ltr"
                    type="url"
                    value={makerDraft.shareUrl ?? DEFAULT_APP_SHARE_URL}
                    onChange={(e) =>
                      setMakerDraft((p) => ({ ...p, shareUrl: e.target.value }))
                    }
                    placeholder={DEFAULT_APP_SHARE_URL}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs font-mono text-start"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[var(--ink-2)]">
                    رسالة المشاركة المرافقة للرابط
                  </span>
                  <textarea
                    rows={2}
                    value={makerDraft.shareMessage ?? DEFAULT_APP_SHARE_MESSAGE}
                    onChange={(e) =>
                      setMakerDraft((p) => ({
                        ...p,
                        shareMessage: e.target.value,
                      }))
                    }
                    placeholder={DEFAULT_APP_SHARE_MESSAGE}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs leading-relaxed resize-y"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const cfg = getEffectiveShareConfig(makerDraft);
                      const outcome = await shareAppDownloadLink(makerDraft);
                      if (outcome === 'copied') {
                        showToast(`تم نسخ رابط المشاركة (${cfg.url})`, 'success');
                      } else if (outcome === 'shared') {
                        showToast('تم فتح نافذة المشاركة بنجاح', 'success');
                      } else if (outcome === 'failed') {
                        showToast('تعذرت المشاركة، تحقق من الرابط', 'warning');
                      }
                    }}
                    className="btn-3d-gold min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>تجربة المشاركة الآن</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMakerDraft((p) => ({
                        ...p,
                        shareEnabled: true,
                        shareButtonLabel: DEFAULT_APP_SHARE_LABEL,
                        shareUrl: DEFAULT_APP_SHARE_URL,
                        shareMessage: DEFAULT_APP_SHARE_MESSAGE,
                      }))
                    }
                    className="btn-3d-secondary min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>استعادة الرابط الرسمي</span>
                  </button>
                </div>
              </Surface>

              <Button
                variant="primary"
                fullWidth
                loading={savingMaker}
                onClick={handleSaveMaker}
              >
                حفظ ونشر بطاقة الصانع
              </Button>
            </Surface>

            <div className="lg:col-span-5 space-y-4">
              <Surface variant="default" padding="lg" className="text-center space-y-3">
                <div className="text-xs font-semibold text-[var(--ink-2)]">معاينة التوقيع</div>
                <MakerSignature
                  size="md"
                  label={makerDraft.makerTitle || 'بقلم إسلام رمضان'}
                />
                <p className="text-xs text-[var(--ink-2)]">
                  {makerDraft.introCreditSubtext}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {makerDraft.channels
                    .filter((c) => c.visible)
                    .map((c) => (
                      <span
                        key={c.id}
                        className="px-3 py-1 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold"
                      >
                        {c.label}
                      </span>
                    ))}
                </div>
                <p className="text-xs text-[var(--ink-2)] pt-2 border-t border-[var(--line)]">
                  {makerDraft.copyrightText}
                </p>
              </Surface>

              <Surface variant="elevated" padding="lg" className="space-y-4">
                <div>
                  <h3 className="font-amiri text-lg font-bold text-[var(--primary)]">
                    تغيير صورة القارئ واسمه
                  </h3>
                  <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                    تُحدَّث صورة القارئ فورًا داخل التطبيق وأيقونة المتصفح وشاشة القفل دون إعادة تثبيت. أما أيقونة الشاشة الرئيسية المثبّتة على الهاتف فيمنع أندرويد وآيفون استبدالها بصورة خارجية عن بُعد، وتُحدَّث مع إصدار APK الجديد الذي يُثبَّت الآن فوق النسخة السابقة كتحديث مباشر.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-2)] mb-1">
                    اسم القارئ الظاهر
                  </label>
                  <input
                    type="text"
                    value={reciterNameDraft}
                    onChange={(e) => setReciterNameDraft(e.target.value)}
                    placeholder="القارئ فريد حسين"
                    className="w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm"
                  />
                </div>

                <ReciterImageEditor
                  avatarUrl={reciterAvatarDraft}
                  altName={reciterNameDraft}
                  focalX={reciterFocalX}
                  focalY={reciterFocalY}
                  onAvatarChange={setReciterAvatarDraft}
                  onFocalXChange={setReciterFocalX}
                  onFocalYChange={setReciterFocalY}
                />

                <Button
                  variant="primary"
                  fullWidth
                  loading={savingReciter}
                  onClick={handleSaveReciterPortrait}
                >
                  حفظ صورة القارئ واسمه
                </Button>
              </Surface>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <OwnerUsersTab
            currentUser={user}
            users={filteredUsers}
            roleDocsMap={roleDocsMap}
            userSearch={userSearch}
            onUserSearchChange={setUserSearch}
            loadingUsers={loadingUsers}
            usersError={usersError}
            copiedRules={copiedRules}
            sendingVerify={sendingVerify}
            refreshingVerify={refreshingVerify}
            updatingRoleUid={updatingRoleUid}
            roleActionError={roleActionError}
            digitsMode={settings.digitsMode}
            onCopyRules={handleCopyFirestoreRules}
            onCopyText={async (text, successMsg, fallbackToast) => {
              try {
                await navigator.clipboard.writeText(text);
                showToast(successMsg, 'success');
              } catch {
                showToast(fallbackToast || text, fallbackToast ? 'warning' : 'info');
              }
            }}
            onResendVerify={handleResendVerifyEmail}
            onRefreshVerify={handleRefreshVerifyStatus}
            onLoadUsers={loadUsers}
            onToggleRole={handleToggleUserReaderRole}
            onRequestDeleteUser={setDeleteUserTarget}
            verifyEmailTemplateHtml={verifyEmailTemplateHtml}
            resetPasswordTemplateHtml={resetPasswordTemplateHtml}
          />
        )}

        {tab === 'recitations' && (
          <OwnerRecitationsTab
            recFilter={recFilter}
            onRecFilterChange={setRecFilter}
            recitations={filteredRecitations}
            digitsMode={settings.digitsMode}
            onUpdateStatus={handleUpdateRecStatus}
            onOpenSync={(id) => navigate(`/studio/sync/${id}`)}
            onRequestDelete={setDeleteTarget}
          />
        )}

        {tab === 'orphans' && (
          <OwnerOrphansTab
            orphans={orphans}
            loading={loadingOrphans}
            digitsMode={settings.digitsMode}
            onRefresh={loadOrphans}
            onDismiss={handleDismissOrphan}
          />
        )}

        {tab === 'audit' && (
          <OwnerAuditTab
            logs={auditLogs}
            loading={loadingLogs}
            totalListens={totalListens}
            digitsMode={settings.digitsMode}
          />
        )}
      </div>

      <Sheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد حذف التلاوة"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              إلغاء
            </Button>
            <Button variant="danger" loading={deletingRec} onClick={handleConfirmDeleteRec}>
              حذف نهائي
            </Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--ink)]">
          {deleteTarget?.isBundled ? (
            <>
              هل أنت متأكد من حذف تلاوة <strong>{deleteTarget.surahName}</strong> المضمّنة؟ ستُحذف من التطبيق لجميع المستخدمين ويمكن استعادتها لاحقًا من الاستوديو.
            </>
          ) : (
            <>
              هل أنت متأكد من حذف تلاوة <strong>{deleteTarget?.surahName}</strong> نهائيًا؟ سيُدرج مسار التخزين إن وُجد في طابور اليتامى.
            </>
          )}
        </p>
      </Sheet>

      <Sheet
        open={Boolean(deleteUserTarget)}
        onClose={() => setDeleteUserTarget(null)}
        title="تأكيد إزالة المستخدم"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setDeleteUserTarget(null)}>
              إلغاء
            </Button>
            <Button variant="danger" loading={deletingUser} onClick={handleConfirmDeleteUser}>
              إزالة وإلغاء الصلاحية
            </Button>
          </div>
        }
      >
        <div className="space-y-2 text-sm text-[var(--ink)] leading-relaxed">
          <p>
            هل أنت متأكد من إزالة <strong>{deleteUserTarget ? deriveDisplayName(deleteUserTarget.displayName, deleteUserTarget.email) : ''}</strong> ({deleteUserTarget?.email || deleteUserTarget?.uid}) من قائمة المستخدمين وإلغاء صلاحياته في السحابة؟
          </p>
          <p className="text-xs text-[var(--ink-2)]">
            ملاحظة: لحذف بيانات الدخول نهائيًا من نظام المصادقة، يمكنك أيضًا إزالة الحساب من لوحة إدارة الحسابات.
          </p>
        </div>
      </Sheet>
      {previewSplash && (
        <SplashScreen
          makerConfig={makerDraft}
          reciterProfile={reciterProfile}
          isPreview
          onDismiss={() => setPreviewSplash(false)}
        />
      )}
    </div>
  );
};
