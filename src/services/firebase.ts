import { registerPlugin } from '@capacitor/core';
import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  deleteUser,
  signOut,
  updateProfile,
  type ActionCodeSettings,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  persistentSingleTabManager,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  increment,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AdhanVoice,
  AppMakerConfig,
  AuditLogEntry,
  Recitation,
  RecitationTiming,
  ReciterProfile,
  UserProfile,
  UserRole,
} from '../types';
import { DEFAULT_ADHAN_VOICES, mergeAdhanVoices } from '../data/adhanVoices';
import {
  isDeletedBundledTombstone,
  syncLocallyDeletedBundledIds,
} from '../data/bundledRecitations';
import { getShareableAppUrl, isNativePlatform } from '../platform';
import { migrateLegacyTimings } from '../utils/quranSync';

export const app = initializeApp(firebaseConfig);

const configuredRecaptchaKey = (
  import.meta.env.VITE_RECAPTCHA_SITE_KEY ||
  (firebaseConfig as { recaptchaSiteKey?: string }).recaptchaSiteKey ||
  ''
).trim();

if (typeof window !== 'undefined' && configuredRecaptchaKey.length > 0) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(configuredRecaptchaKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    // Non-blocking if environment prevents App Check initialization
  }
}

export const auth = getAuth(app);
auth.languageCode = 'ar';

const databaseId =
  (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';
let initializedDb: Firestore;
try {
  initializedDb = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
      localCache: persistentLocalCache({
        tabManager: isNativePlatform()
          ? persistentSingleTabManager({})
          : persistentMultipleTabManager(),
      }),
    },
    databaseId
  );
} catch {
  // Fallback when persistent IndexedDB cache is blocked (private browsing / restricted WebView)
  try {
    initializedDb = initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      databaseId
    );
  } catch {
    initializedDb = getFirestore(app, databaseId);
  }
}
export const db = initializedDb;

async function testConnection(attempt = 1): Promise<void> {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      if (attempt < 2) {
        await new Promise((resolve) => window.setTimeout(resolve, 2500));
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
        return testConnection(attempt + 1);
      }
      console.warn('Cloud connection is currently unreachable; operating in offline mode.');
    }
  }
}
if (typeof window !== 'undefined') {
  window.setTimeout(() => {
    void testConnection();
  }, 1500);
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function getAuthActionCodeSettings(): ActionCodeSettings | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    const origin = window.location.origin;
    if (/^https?:\/\//i.test(origin)) {
      return {
        url: `${origin}/auth/action`,
        handleCodeInApp: false,
      };
    }
    const url = getShareableAppUrl();
    if (!/^https?:\/\//i.test(url)) return undefined;
    return {
      url,
      handleCodeInApp: false,
    };
  } catch {
    return undefined;
  }
}

export const BOOTSTRAP_OWNER_EMAIL = 'iso84268e@gmail.com';
export const BOOTSTRAP_READER_EMAIL = 'fareedhosiensinger@gmail.com';
const MAKER_CONFIG_CACHE_KEY = 'fareed_maker_config_cache_v1';

export const DEFAULT_APP_SHARE_URL =
  'https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/';
export const DEFAULT_APP_SHARE_LABEL = 'انشر الأجر';
export const DEFAULT_APP_SHARE_MESSAGE =
  'استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):';

export const DEFAULT_MAKER_CONFIG: AppMakerConfig = {
  makerTitle: 'بقلم إسلام رمضان',
  makerName: 'إسلام رمضان',
  copyrightText: '© ٢٠٢٦ — جميع الحقوق محفوظة',
  introCreditSubtext: 'تلاوات خاشعة برواية حفص عن عاصم',
  dedicationEnabled: true,
  dedicationText: 'على روح خال القارئ',
  dedicationSubtext:
    'اللهم ارحم خالي واغفر له، واجعل القرآن شفيعًا له، وبارك في أبي وأمي، واجزهما عني خير الجزاء، فقد كانا بعد فضل الله سببًا في تعليمي كتابه. 🤍',
  dedicationDurationMs: 3600,
  dedicationSubtextDurationMs: 6400,
  dedicationSubtextHoldMs: 1400,
  penWriteDurationMs: 4600,
  makerHoldDurationMs: 700,
  makerSlideDurationMs: 1350,
  reciterDurationMs: 4400,
  shareEnabled: true,
  shareButtonLabel: DEFAULT_APP_SHARE_LABEL,
  shareUrl: DEFAULT_APP_SHARE_URL,
  shareMessage: DEFAULT_APP_SHARE_MESSAGE,
  readingFontFamily: 'amiri_quran',
  channels: [],
  updatedAt: 0,
};

function readCachedMakerConfig(): AppMakerConfig {
  try {
    const raw = localStorage.getItem(MAKER_CONFIG_CACHE_KEY);
    if (!raw) return DEFAULT_MAKER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<AppMakerConfig>;
    return normalizeMakerConfig(parsed);
  } catch (err) {
    console.warn('Could not read cached maker config:', err instanceof Error ? err.message : String(err));
    return DEFAULT_MAKER_CONFIG;
  }
}

export function cacheMakerConfig(config: AppMakerConfig): void {
  try {
    localStorage.setItem(MAKER_CONFIG_CACHE_KEY, JSON.stringify(config));
  } catch (err) {
    console.warn('Could not persist maker config cache:', err instanceof Error ? err.message : String(err));
  }
}

export function normalizeMakerConfig(data: Partial<AppMakerConfig>): AppMakerConfig {
  const rawTitle = data.makerTitle || '';
  const normalizedTitle =
    !rawTitle || /\u0635\u064E?\u0646\u0652?\u0639\u064E?\u0629/.test(rawTitle)
      ? DEFAULT_MAKER_CONFIG.makerTitle
      : rawTitle;
  const clampMs = (v: unknown, fallback: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(min, Math.min(max, Math.round(v)))
      : fallback;

  return {
    ...DEFAULT_MAKER_CONFIG,
    ...data,
    makerTitle: normalizedTitle,
    dedicationEnabled:
      typeof data.dedicationEnabled === 'boolean'
        ? data.dedicationEnabled
        : DEFAULT_MAKER_CONFIG.dedicationEnabled,
    dedicationText:
      typeof data.dedicationText === 'string'
        ? data.dedicationText
        : DEFAULT_MAKER_CONFIG.dedicationText,
    dedicationSubtext:
      typeof data.dedicationSubtext === 'string'
        ? data.dedicationSubtext
        : DEFAULT_MAKER_CONFIG.dedicationSubtext,
    dedicationDurationMs: clampMs(
      data.dedicationDurationMs,
      DEFAULT_MAKER_CONFIG.dedicationDurationMs!,
      800,
      12000
    ),
    dedicationSubtextDurationMs: clampMs(
      data.dedicationSubtextDurationMs,
      DEFAULT_MAKER_CONFIG.dedicationSubtextDurationMs!,
      1200,
      20000
    ),
    dedicationSubtextHoldMs: clampMs(
      data.dedicationSubtextHoldMs,
      DEFAULT_MAKER_CONFIG.dedicationSubtextHoldMs!,
      400,
      8000
    ),
    penWriteDurationMs: clampMs(
      data.penWriteDurationMs,
      DEFAULT_MAKER_CONFIG.penWriteDurationMs!,
      600,
      8000
    ),
    makerHoldDurationMs: clampMs(
      data.makerHoldDurationMs,
      DEFAULT_MAKER_CONFIG.makerHoldDurationMs!,
      400,
      8000
    ),
    makerSlideDurationMs: clampMs(
      data.makerSlideDurationMs,
      DEFAULT_MAKER_CONFIG.makerSlideDurationMs!,
      350,
      3000
    ),
    reciterDurationMs: clampMs(
      data.reciterDurationMs,
      DEFAULT_MAKER_CONFIG.reciterDurationMs!,
      800,
      12000
    ),
    shareEnabled:
      typeof data.shareEnabled === 'boolean' ? data.shareEnabled : true,
    shareButtonLabel:
      typeof data.shareButtonLabel === 'string' && data.shareButtonLabel.trim()
        ? data.shareButtonLabel.trim().slice(0, 48)
        : DEFAULT_APP_SHARE_LABEL,
    shareUrl:
      typeof data.shareUrl === 'string' && data.shareUrl.trim()
        ? data.shareUrl.trim().slice(0, 512)
        : DEFAULT_APP_SHARE_URL,
    shareMessage:
      typeof data.shareMessage === 'string' && data.shareMessage.trim()
        ? data.shareMessage.trim().slice(0, 400)
        : DEFAULT_APP_SHARE_MESSAGE,
    readingFontFamily:
      data.readingFontFamily &&
      ['amiri', 'ibm_plex', 'amiri_quran', 'aref_ruqaa', 'reem_kufi', 'tajawal'].includes(
        data.readingFontFamily
      )
        ? data.readingFontFamily
        : 'amiri_quran',
    channels: Array.isArray(data.channels)
      ? [...data.channels].sort((a, b) => a.order - b.order)
      : [],
  };
}

const RECITER_PROFILE_CACHE_KEY = 'fareed_reciter_profile_cache_v1';

export const DEFAULT_RECITER_PROFILE: ReciterProfile = {
  name: 'القارئ فريد حسين',
  bio: 'قارئ لكتاب الله الكريم برواية حفص عن عاصم من طريق الشاطبية، يتميز بتلاواته الخاشعة الندية وتجويده المتقن.',
  avatarUrl: `${import.meta.env.BASE_URL || '/'}assets/images/reciter-portrait-512.webp`,
  portraitFocalPoint: { x: 50, y: 20 },
  socialLinks: {},
};

export function normalizeReciterProfile(data?: Partial<ReciterProfile>): ReciterProfile {
  const rawName = (data?.name || '').trim();
  const normalizedName = !rawName
    ? DEFAULT_RECITER_PROFILE.name
    : rawName
        .replace(/القارئ\s+الشيخ\s+/g, 'القارئ ')
        .replace(/^الشيخ\s+/, 'القارئ ');
  return {
    ...DEFAULT_RECITER_PROFILE,
    ...data,
    name: normalizedName,
    portraitFocalPoint: {
      x:
        typeof data?.portraitFocalPoint?.x === 'number' &&
        Number.isFinite(data.portraitFocalPoint.x)
          ? Math.max(0, Math.min(100, Math.round(data.portraitFocalPoint.x)))
          : 50,
      y:
        typeof data?.portraitFocalPoint?.y === 'number' &&
        Number.isFinite(data.portraitFocalPoint.y)
          ? Math.max(0, Math.min(100, Math.round(data.portraitFocalPoint.y)))
          : 20,
    },
    socialLinks: { ...(data?.socialLinks || {}) },
  };
}

export function cacheReciterProfile(profile: ReciterProfile): void {
  try {
    localStorage.setItem(RECITER_PROFILE_CACHE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.warn('Could not persist reciter profile cache:', err instanceof Error ? err.message : String(err));
  }
}

export function readCachedReciterProfile(): ReciterProfile {
  try {
    const raw = localStorage.getItem(RECITER_PROFILE_CACHE_KEY);
    if (!raw) return DEFAULT_RECITER_PROFILE;
    return normalizeReciterProfile(JSON.parse(raw) as Partial<ReciterProfile>);
  } catch (err) {
    console.warn('Could not read cached reciter profile:', err instanceof Error ? err.message : String(err));
    return DEFAULT_RECITER_PROFILE;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Resolves the user's effective role with explicit `roles/{uid}` override support
 * so the owner can demote or revoke even the bootstrap reader account.
 * All writes remain strictly enforced by `firestore.rules`.
 */
async function resolveRoleFromSnapshot(
  user: User,
  roleSnap: { exists: () => boolean; data: () => Record<string, unknown> | undefined } | null
): Promise<UserRole> {
  if (
    user.emailVerified === true &&
    user.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL
  ) {
    return 'owner';
  }

  if (roleSnap?.exists()) {
    const r = roleSnap.data()?.role;
    if (r === 'owner' || r === 'reader' || r === 'listener') {
      return r;
    }
  }

  if (user.emailVerified === true && user.email?.toLowerCase() === BOOTSTRAP_READER_EMAIL) {
    return 'reader';
  }

  try {
    const tokenResult = await user.getIdTokenResult();
    const claimRole = tokenResult.claims?.role;
    if (claimRole === 'owner' || claimRole === 'reader') {
      return claimRole;
    }
  } catch (err) {
    console.warn('Could not read ID token claims for role:', err instanceof Error ? err.message : String(err));
  }

  return 'listener';
}

export async function resolveUserRole(user: User): Promise<UserRole> {
  if (
    user.emailVerified === true &&
    user.email?.toLowerCase() === BOOTSTRAP_OWNER_EMAIL
  ) {
    return 'owner';
  }

  let roleSnap: { exists: () => boolean; data: () => Record<string, unknown> | undefined } | null = null;
  try {
    roleSnap = await getDoc(doc(db, 'roles', user.uid));
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code !== 'unavailable') {
      console.warn('Could not read roles/{uid} document:', code || err);
    }
  }

  return resolveRoleFromSnapshot(user, roleSnap);
}

export function subscribeToCurrentUserRole(
  user: User,
  onRoleChange: (role: UserRole) => void
): () => void {
  return onSnapshot(
    doc(db, 'roles', user.uid),
    async (roleSnap) => {
      const resolved = await resolveRoleFromSnapshot(user, roleSnap);
      onRoleChange(resolved);
    },
    (err) => {
      const code = (err as { code?: string })?.code;
      if (code !== 'permission-denied' && code !== 'unavailable') {
        console.warn('Role listener unavailable:', code || err.message);
      }
    }
  );
}

const PLACEHOLDER_USER_NAME = 'مستخدم كريم';

export function deriveDisplayName(
  rawName?: string | null,
  email?: string | null,
  fallbackName?: string | null
): string {
  const candidates = [rawName, fallbackName];
  for (const c of candidates) {
    const trimmed = (c || '').trim();
    if (trimmed && trimmed !== PLACEHOLDER_USER_NAME) {
      return trimmed;
    }
  }
  const emailPrefix = (email || '').split('@')[0]?.trim();
  if (emailPrefix) {
    return emailPrefix;
  }
  return PLACEHOLDER_USER_NAME;
}

export async function ensureUserProfile(
  user: User,
  explicitDisplayName?: string
): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const resolvedRole = await resolveUserRole(user);
  const providerId = user.providerData?.[0]?.providerId;
  const preferredName = deriveDisplayName(
    explicitDisplayName || user.displayName,
    user.email
  );

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      const effectiveRole: UserRole = resolvedRole;
      const nextName = deriveDisplayName(
        explicitDisplayName || user.displayName,
        user.email,
        existing.displayName
      );
      const needsNameBackfill =
        nextName !== PLACEHOLDER_USER_NAME &&
        (!existing.displayName || existing.displayName === PLACEHOLDER_USER_NAME);

      if (needsNameBackfill || (!existing.email && user.email)) {
        await updateDoc(userRef, {
          displayName: nextName,
          ...(user.email ? { email: user.email } : {}),
          ...(user.photoURL ? { photoURL: user.photoURL } : {}),
        }).catch((err) => {
          const code = (err as { code?: string })?.code;
          if (code !== 'unavailable') {
            console.warn('Could not backfill user profile:', code || err);
          }
        });
      }

      return {
        ...existing,
        uid: user.uid,
        email: user.email || existing.email,
        displayName: nextName,
        photoURL: user.photoURL || existing.photoURL,
        role: effectiveRole,
        emailVerified: user.emailVerified,
        providerId,
      };
    }

    const newProfile: UserProfile = {
      uid: user.uid,
      email: user.email,
      displayName: preferredName,
      photoURL: user.photoURL,
      role: 'listener',
      createdAt: Date.now(),
    };
    await setDoc(userRef, newProfile);
    return {
      ...newProfile,
      role: resolvedRole,
      emailVerified: user.emailVerified,
      providerId,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code !== 'unavailable') {
      console.warn('ensureUserProfile fell back to local auth state:', code || err);
    }
    return {
      uid: user.uid,
      email: user.email,
      displayName: preferredName,
      photoURL: user.photoURL,
      role: resolvedRole,
      emailVerified: user.emailVerified,
      providerId,
    };
  }
}

export async function setUserReaderRole(params: {
  targetUid: string;
  targetEmail?: string | null;
  targetName?: string | null;
  nextRole: 'reader' | 'listener';
  actorUid: string;
}): Promise<void> {
  const { targetUid, targetEmail, targetName, nextRole, actorUid } = params;
  if (!targetUid || targetUid === actorUid) {
    throw Object.assign(new Error('لا يمكن تعديل صلاحية حسابك الحالي من هنا.'), {
      code: 'invalid-argument',
    });
  }
  const now = Date.now();
  try {
    await setDoc(
      doc(db, 'roles', targetUid),
      {
        uid: targetUid,
        role: nextRole,
        updatedAt: now,
        updatedBy: actorUid,
      },
      { merge: true }
    );
  } catch (err) {
    const code = (err as { code?: string })?.code || 'unknown';
    const message = err instanceof Error ? err.message : String(err);
    console.error('Firestore Role Update Error:', {
      operationType: 'write',
      path: `roles/${targetUid}`,
      code,
      message,
      actorUid,
      targetUid,
      nextRole,
      actorEmail: auth.currentUser?.email,
      actorEmailVerified: auth.currentUser?.emailVerified,
    });
    throw err;
  }

  await setDoc(
    doc(db, 'users', targetUid),
    {
      uid: targetUid,
      role: nextRole,
      ...(targetEmail ? { email: targetEmail } : {}),
      ...(targetName ? { displayName: targetName } : {}),
      updatedAt: now,
    },
    { merge: true }
  ).catch((err) => {
    console.warn('Could not mirror role onto users/{uid} document:', {
      path: `users/${targetUid}`,
      code: (err as { code?: string })?.code || 'unknown',
    });
  });

  await appendAuditLog({
    actorUid,
    action: nextRole === 'reader' ? 'PROMOTE_READER' : 'DEMOTE_LISTENER',
    target: `roles/${targetUid}`,
    summary:
      nextRole === 'reader'
        ? `ترقية ${targetName || targetEmail || targetUid} إلى صلاحية القارئ`
        : `إعادة ${targetName || targetEmail || targetUid} إلى صلاحية مستمع`,
  });
}

export async function updateUserDisplayNameByOwner(
  targetUid: string,
  displayName: string,
  actorUid: string
): Promise<void> {
  const cleanName = displayName.trim();
  if (!cleanName) throw new Error('الاسم لا يمكن أن يكون فارغًا.');
  await updateDoc(doc(db, 'users', targetUid), {
    displayName: cleanName,
    updatedAt: Date.now(),
  });
  await appendAuditLog({
    actorUid,
    action: 'UPDATE_USER_NAME',
    target: `users/${targetUid}`,
    summary: `تحديث اسم المستخدم إلى ${cleanName}`,
  });
}

export async function deleteUserByOwner(params: {
  targetUid: string;
  targetEmail?: string | null;
  targetName?: string | null;
  actorUid: string;
}): Promise<void> {
  const { targetUid, targetEmail, targetName, actorUid } = params;
  if (!targetUid || targetUid === actorUid) {
    throw Object.assign(new Error('لا يمكن حذف حسابك الحالي من هنا.'), {
      code: 'invalid-argument',
    });
  }
  const normalizedEmail = (targetEmail || '').trim().toLowerCase();
  const now = Date.now();
  try {
    if (normalizedEmail === BOOTSTRAP_READER_EMAIL) {
      // Keep an explicit listener override so the bootstrap reader email cannot re-activate reader access.
      await setDoc(
        doc(db, 'roles', targetUid),
        {
          uid: targetUid,
          role: 'listener',
          updatedAt: now,
          updatedBy: actorUid,
        },
        { merge: true }
      );
    } else {
      await deleteDoc(doc(db, 'roles', targetUid)).catch((err) => {
        const code = (err as { code?: string })?.code;
        if (code && code !== 'not-found') {
          throw err;
        }
      });
    }
    await deleteDoc(doc(db, 'users', targetUid));
  } catch (err) {
    const code = (err as { code?: string })?.code || 'unknown';
    console.error('Firestore User Delete Error:', {
      operationType: 'delete',
      path: `users/${targetUid}`,
      code,
      actorUid,
      targetUid,
    });
    throw err;
  }

  await appendAuditLog({
    actorUid,
    action: 'DELETE_USER_PROFILE',
    target: `users/${targetUid}`,
    summary: `إزالة حساب ${targetName || targetEmail || targetUid} من قائمة المستخدمين وإلغاء صلاحياته`,
  });
}

interface NativeGoogleAuthBridge {
  signIn(options?: { webClientId?: string; promptSelectAccount?: boolean }): Promise<{
    idToken?: string;
    email?: string;
    displayName?: string;
    photoUrl?: string;
  }>;
  requestDriveAccessToken?: (options?: {
    webClientId?: string;
    scope?: string;
    email?: string;
    interactive?: boolean;
  }) => Promise<{
    accessToken?: string;
    email?: string;
    expiresInSec?: number;
  }>;
  signOut(options?: { webClientId?: string }): Promise<void>;
}

export const NativeGoogleAuth = registerPlugin<NativeGoogleAuthBridge>('NativeGoogleAuth');

interface NativeGoogleAuthPlugin {
  initialize?: (opts?: Record<string, unknown>) => Promise<void>;
  signIn?: (opts?: Record<string, unknown>) => Promise<{ authentication?: { idToken?: string }; idToken?: string }>;
  login?: (opts: { provider: string; options?: Record<string, unknown> }) => Promise<{ result?: { idToken?: string } }>;
  signInWithGoogle?: () => Promise<{ credential?: { idToken?: string }; idToken?: string }>;
}

function mapNativeGoogleAuthError(nativeErr: unknown): Error & { code?: string } {
  const code = String((nativeErr as { code?: string })?.code || '').toUpperCase();
  const msg = String((nativeErr as { message?: string })?.message || '').toLowerCase();

  if (code === 'CANCELLED' || code.includes('CANCEL') || msg.includes('cancel') || msg.includes('dismiss')) {
    const cancelErr = new Error('تم إلغاء تسجيل الدخول بحساب Google.') as Error & { code?: string };
    cancelErr.code = 'auth/popup-closed-by-user';
    return cancelErr;
  }
  if (code === 'DEVELOPER_ERROR' || code === 'MISSING_ID_TOKEN' || msg.includes('developer_error')) {
    const devErr = new Error(
      'تعذّر التحقق من توقيع نسخة أندرويد للدخول السريع؛ يمكنك الدخول فورًا بالبريد الإلكتروني وكلمة المرور.'
    ) as Error & { code?: string };
    devErr.code = 'auth/google-sha1-mismatch';
    return devErr;
  }
  if (code === 'PLAY_SERVICES_UNAVAILABLE') {
    const gmsErr = new Error(
      'خدمات تسجيل الدخول السريع غير متوفرة أو تحتاج إلى تحديث على هذا الجهاز؛ يمكنك الدخول فورًا بالبريد الإلكتروني وكلمة المرور.'
    ) as Error & { code?: string };
    gmsErr.code = 'auth/play-services-unavailable';
    return gmsErr;
  }
  if (code === 'NETWORK_ERROR' || msg.includes('network')) {
    const netErr = new Error('تعذر الاتصال بخدمة تسجيل الدخول، يرجى التحقق من اتصال الإنترنت.') as Error & { code?: string };
    netErr.code = 'auth/network-request-failed';
    return netErr;
  }
  const err = new Error('تعذر إتمام تسجيل الدخول حاليًا.') as Error & { code?: string };
  err.code = code ? `auth/${code.toLowerCase()}` : 'auth/google-native-failed';
  return err;
}

async function tryNativeGoogleIdToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  const webClientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '';

  // 0. Built-in NativeGoogleAuthPlugin (Google Play Services account picker)
  try {
    const res = await NativeGoogleAuth.signIn({
      webClientId,
      promptSelectAccount: true,
    });
    if (res?.idToken) return res.idToken;
  } catch (err) {
    const code = String((err as { code?: string })?.code || '').toUpperCase();
    const msg = String((err as { message?: string })?.message || '').toLowerCase();
    const isUnimplemented =
      code === 'UNIMPLEMENTED' ||
      code === 'UNAVAILABLE' ||
      msg.includes('not implemented');
    if (!isUnimplemented) {
      throw err;
    }
  }

  const plugins = (window as unknown as {
    Capacitor?: { Plugins?: Record<string, NativeGoogleAuthPlugin | undefined> };
  }).Capacitor?.Plugins;
  if (!plugins) return null;

  // 1. @capacitor-firebase/authentication
  if (plugins.FirebaseAuthentication?.signInWithGoogle) {
    const res = await plugins.FirebaseAuthentication.signInWithGoogle();
    const token = res?.credential?.idToken || res?.idToken;
    if (token) return token;
  }

  // 2. @codetrix-studio/capacitor-google-auth
  if (plugins.GoogleAuth?.signIn) {
    if (plugins.GoogleAuth.initialize && webClientId) {
      await plugins.GoogleAuth.initialize({
        clientId: webClientId,
        scopes: ['profile', 'email'],
        grantOfflineAccess: false,
      }).catch((err) => {
        console.warn('[firebase] GoogleAuth.initialize warning:', err instanceof Error ? err.message : String(err));
      });
    }
    const res = await plugins.GoogleAuth.signIn();
    const token = res?.authentication?.idToken || res?.idToken;
    if (token) return token;
  }

  // 3. @capgo/capacitor-social-login
  if (plugins.SocialLogin?.login) {
    if (plugins.SocialLogin.initialize && webClientId) {
      await plugins.SocialLogin.initialize({
        google: { webClientId },
      }).catch((err) => {
        console.warn('[firebase] SocialLogin.initialize warning:', err instanceof Error ? err.message : String(err));
      });
    }
    const res = await plugins.SocialLogin.login({ provider: 'google', options: {} });
    const token = res?.result?.idToken;
    if (token) return token;
  }

  return null;
}

const GOOGLE_REDIRECT_PENDING_KEY = 'fareed_google_redirect_pending_v1';

function setGoogleRedirectPending(pending: boolean): void {
  try {
    if (pending) {
      sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, '1');
    } else {
      sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
    }
  } catch {
    // ignore storage errors in restricted WebViews
  }
}

function isGoogleRedirectPending(): boolean {
  try {
    return sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === '1';
  } catch {
    return false;
  }
}

export const loginWithGoogle = async () => {
  if (isNativePlatform()) {
    try {
      const idToken = await tryNativeGoogleIdToken();
      if (idToken) {
        const credential = GoogleAuthProvider.credential(idToken);
        const result = await signInWithCredential(auth, credential);
        return ensureUserProfile(result.user);
      }
    } catch (nativeErr) {
      throw mapNativeGoogleAuthError(nativeErr);
    }

    const err = new Error(
      'تسجيل الدخول السريع غير متاح في هذه النسخة القديمة؛ يرجى تحديث التطبيق لأحدث إصدار أو الدخول بالبريد الإلكتروني وكلمة المرور.'
    ) as Error & { code?: string };
    err.code = 'auth/native-google-unsupported';
    throw err;
  }
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return ensureUserProfile(result.user);
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      setGoogleRedirectPending(true);
      try {
        await signInWithRedirect(auth, googleProvider);
      } catch (redirectErr) {
        setGoogleRedirectPending(false);
        throw redirectErr;
      }
      return null;
    }
    throw err;
  }
};

export const completeGoogleRedirectLogin = async (): Promise<UserProfile | null> => {
  if (isNativePlatform()) return null;
  if (!isGoogleRedirectPending()) return null;
  try {
    const result = await getRedirectResult(auth);
    if (result?.user) {
      return ensureUserProfile(result.user);
    }
    return null;
  } catch {
    return null;
  } finally {
    setGoogleRedirectPending(false);
  }
};

export const loginWithEmail = async (email: string, password: string) => {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return ensureUserProfile(result.user);
};

async function sendVerificationEmailSafe(targetUser: User): Promise<void> {
  const settings = getAuthActionCodeSettings();
  if (settings) {
    try {
      await sendEmailVerification(targetUser, settings);
      return;
    } catch {
      // Fall back without continue URL if current domain isn't authorized yet in Firebase Console
    }
  }
  await sendEmailVerification(targetUser);
}

export const registerWithEmail = async (
  email: string,
  password: string,
  displayName: string
) => {
  const cleanName = deriveDisplayName(displayName, email);
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName: cleanName });
  await sendVerificationEmailSafe(result.user).catch((err) => {
    console.warn('[firebase] verification email send warning:', err instanceof Error ? err.message : String(err));
  });
  return ensureUserProfile(result.user, cleanName);
};

export const resendCurrentUserVerification = async () => {
  const current = auth.currentUser;
  if (!current) throw new Error('يرجى تسجيل الدخول أولًا.');
  await sendVerificationEmailSafe(current);
};

export const refreshCurrentUserProfile = async (): Promise<UserProfile | null> => {
  const current = auth.currentUser;
  if (!current) return null;
  await current.reload();
  await current.getIdToken(true).catch((err) => {
    console.warn('[firebase] token refresh warning:', err instanceof Error ? err.message : String(err));
  });
  return ensureUserProfile(current);
};

export const requestPasswordReset = async (email: string) => {
  const settings = getAuthActionCodeSettings();
  if (settings) {
    try {
      await sendPasswordResetEmail(auth, email, settings);
      return;
    } catch {
      // Fall back without continue URL if current domain isn't authorized yet
    }
  }
  await sendPasswordResetEmail(auth, email);
};

export const logoutUser = async () => {
  if (isNativePlatform()) {
    const webClientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '';
    await NativeGoogleAuth.signOut({ webClientId }).catch((err) => {
      console.warn('[firebase] NativeGoogleAuth.signOut warning:', err instanceof Error ? err.message : String(err));
    });
  }
  await signOut(auth);
};

export const deleteCurrentUserAccount = async () => {
  const current = auth.currentUser;
  if (!current) throw new Error('لا يوجد مستخدم مسجّل حاليًا.');
  const uid = current.uid;
  await deleteDoc(doc(db, 'users', uid)).catch((err) => {
    const code = (err as { code?: string })?.code;
    if (code !== 'not-found') {
      console.warn('Could not delete user profile document before account deletion:', code || err);
    }
  });
  await deleteUser(current);
};

export function subscribeToRecitations(
  onData: (recitations: Recitation[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'recitations'), orderBy('surahNumber', 'asc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: Recitation[] = [];
      const tombstoneIds: string[] = [];
      snapshot.forEach((docSnap) => {
        const raw = docSnap.data() as Recitation;
        if (isDeletedBundledTombstone(raw)) {
          tombstoneIds.push(docSnap.id);
          list.push({
            ...raw,
            id: docSnap.id,
          });
          return;
        }
        const normalizedTiming: RecitationTiming | undefined =
          raw.timing && (raw.timing.version === 2 || raw.timing.version === 3)
            ? raw.timing
            : migrateLegacyTimings(docSnap.id, raw.surahNumber, raw.verseTimings);
        list.push({
          ...raw,
          id: docSnap.id,
          timing: normalizedTiming,
        });
      });
      if (!snapshot.metadata.fromCache) {
        syncLocallyDeletedBundledIds(tombstoneIds);
      }
      onData(list);
    },
    (err) => {
      console.warn('Recitations snapshot unavailable:', err.code || err.message);
      if (onError) onError(err);
    }
  );
}

export function subscribeToReciterProfile(onData: (profile: ReciterProfile) => void) {
  onData(readCachedReciterProfile());
  return onSnapshot(
    doc(db, 'settings', 'reciterProfile'),
    (snap) => {
      if (snap.exists()) {
        const normalized = normalizeReciterProfile(snap.data() as Partial<ReciterProfile>);
        cacheReciterProfile(normalized);
        onData(normalized);
      } else {
        onData(readCachedReciterProfile());
      }
    },
    (err) => {
      const code = (err as { code?: string })?.code;
      if (code !== 'unavailable') {
        console.warn('Reciter profile snapshot unavailable:', code || err.message);
      }
      onData(readCachedReciterProfile());
    }
  );
}

export async function saveReciterProfile(
  profile: ReciterProfile,
  actorUid: string
): Promise<ReciterProfile> {
  const normalized = normalizeReciterProfile(profile);
  cacheReciterProfile(normalized);
  await setDoc(doc(db, 'settings', 'reciterProfile'), normalized, { merge: true });
  await appendAuditLog({
    actorUid,
    action: 'UPDATE_RECITER_PROFILE',
    target: 'settings/reciterProfile',
    summary: `تحديث صورة وسيرة القارئ (${normalized.name})`,
  });
  return normalized;
}

export function subscribeToMakerConfig(onData: (config: AppMakerConfig) => void) {
  onData(readCachedMakerConfig());
  return onSnapshot(
    doc(db, 'appConfig', 'maker'),
    (snap) => {
      if (snap.exists()) {
        const normalized = normalizeMakerConfig(snap.data() as Partial<AppMakerConfig>);
        cacheMakerConfig(normalized);
        onData(normalized);
      } else {
        onData(readCachedMakerConfig());
      }
    },
    (err) => {
      const code = (err as { code?: string })?.code;
      if (code !== 'unavailable') {
        console.warn('Maker config snapshot unavailable:', code || err.message);
      }
      onData(readCachedMakerConfig());
    }
  );
}

export async function saveMakerConfig(
  config: AppMakerConfig,
  actorUid: string
): Promise<void> {
  const payload = normalizeMakerConfig({
    ...config,
    updatedAt: Date.now(),
  });
  cacheMakerConfig(payload);
  await setDoc(doc(db, 'appConfig', 'maker'), payload);
  await appendAuditLog({
    actorUid,
    action: 'UPDATE_MAKER_CONFIG',
    target: 'appConfig/maker',
    summary: `تحديث بطاقة الصانع والافتتاحية (${payload.channels.length} قنوات)`,
  });
}

export async function incrementRecitationListenCount(recitationId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'recitations', recitationId), {
      listenCount: increment(1),
    });
  } catch {
    // Silent if offline or rules reject
  }
}

export async function saveRecitationTimingV2(
  recitationId: string,
  timing: RecitationTiming,
  actorUid?: string
): Promise<void> {
  const version: 2 | 3 = timing.version === 3 ? 3 : 2;
  const payload: RecitationTiming = {
    ...timing,
    version,
    recitationId,
    updatedAt: Date.now(),
    updatedBy: actorUid,
  };
  await setDoc(doc(db, 'recitations', recitationId, 'timings', `v${version}`), payload);
  await updateDoc(doc(db, 'recitations', recitationId), {
    timing: payload,
    updatedAt: Date.now(),
  });
  if (actorUid) {
    await appendAuditLog({
      actorUid,
      action: version === 3 ? 'SAVE_TIMINGS_V3' : 'SAVE_TIMINGS_V2',
      target: `recitations/${recitationId}`,
      summary: `حفظ توقيتات (${payload.timingMode}) لعدد ${payload.segments.length} مقطعًا`,
    });
  }
}

export async function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), {
      ...entry,
      timestamp: Date.now(),
    });
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code !== 'unavailable') {
      console.warn('Audit log write failed:', code || err);
    }
  }
}

export async function fetchAuditLogs(maxEntries = 30): Promise<AuditLogEntry[]> {
  try {
    const q = query(
      collection(db, 'auditLogs'),
      orderBy('timestamp', 'desc'),
      limit(maxEntries)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AuditLogEntry, 'id'>),
    }));
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code !== 'unavailable') {
      console.warn('Audit log fetch failed:', code || err);
    }
    return [];
  }
}

const AUDIO_EXT_MIME_MAP: Record<string, string> = {
  mp3: 'audio/mpeg',
  mpeg: 'audio/mpeg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  opus: 'audio/opus',
  wav: 'audio/wav',
  flac: 'audio/flac',
  webm: 'audio/webm',
};

const IMAGE_EXT_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
};

export function resolveAudioContentType(file: Blob | File, pathOrName = ''): string {
  const name = pathOrName || (file instanceof File ? file.name : '');
  const ext = name.match(/\.([a-z0-9]+)(?:$|[?#])/i)?.[1]?.toLowerCase() || '';
  const rawType = (file.type || '').trim().toLowerCase();
  if (rawType === 'application/ogg') return 'application/ogg';
  // On some browsers/OSes, .m4a reports as video/mp4 or application/octet-stream
  if (ext && AUDIO_EXT_MIME_MAP[ext] && (!rawType || rawType === 'application/octet-stream' || (ext === 'm4a' && rawType === 'video/mp4'))) {
    return AUDIO_EXT_MIME_MAP[ext];
  }
  if (rawType.startsWith('audio/')) return rawType;
  if (ext && AUDIO_EXT_MIME_MAP[ext]) return AUDIO_EXT_MIME_MAP[ext];
  return 'audio/mpeg';
}

export function resolveImageContentType(file: Blob | File, extHint = 'webp'): string {
  const rawType = (file.type || '').trim().toLowerCase();
  if (rawType.startsWith('image/')) return rawType;
  const cleanExt = extHint.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return IMAGE_EXT_MIME_MAP[cleanExt] || 'image/webp';
}

export { formatMediaUploadError } from './mediaUpload';

export function subscribeToAdhanVoices(onChange: (voices: AdhanVoice[]) => void): () => void {
  const q = query(collection(db, 'adhanVoices'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const cloudList: AdhanVoice[] = snapshot.docs.map((d) => {
        const data = d.data() as Omit<AdhanVoice, 'id'>;
        return {
          ...data,
          id: d.id,
        };
      });
      onChange(mergeAdhanVoices(cloudList));
    },
    (err) => {
      const code = (err as { code?: string })?.code;
      if (code !== 'unavailable') {
        console.warn('Adhan voices snapshot unavailable:', code || err.message);
      }
      onChange(DEFAULT_ADHAN_VOICES);
    }
  );
}

export async function saveAdhanVoice(voice: AdhanVoice): Promise<void> {
  const refDoc = doc(db, 'adhanVoices', voice.id);
  const now = Date.now();
  const payload: Record<string, unknown> = {
    name: voice.name.trim().slice(0, 120),
    audioUrl: voice.audioUrl.trim().slice(0, 2048),
    category: voice.category || 'custom',
    enabled: voice.enabled !== false,
    isDefault: Boolean(voice.isDefault),
    isBuiltIn: Boolean(voice.isBuiltIn),
    updatedAt: now,
  };
  if (voice.muezzin?.trim()) payload.muezzin = voice.muezzin.trim().slice(0, 120);
  if (voice.location?.trim()) payload.location = voice.location.trim().slice(0, 160);
  if (voice.storagePath) payload.storagePath = voice.storagePath;
  if (voice.createdAt) {
    payload.createdAt = voice.createdAt;
  } else {
    payload.createdAt = now;
  }
  await setDoc(refDoc, payload, { merge: true });
}

export async function setDefaultAdhanVoiceInCloud(
  targetVoice: AdhanVoice,
  allVoices: AdhanVoice[]
): Promise<void> {
  const now = Date.now();
  const tasks: Array<Promise<void>> = [];
  for (const v of allVoices) {
    if (v.id === targetVoice.id) {
      tasks.push(saveAdhanVoice({ ...v, isDefault: true, enabled: true, updatedAt: now }));
    } else if (v.isDefault) {
      tasks.push(saveAdhanVoice({ ...v, isDefault: false, updatedAt: now }));
    }
  }
  await Promise.all(tasks);
}

export async function deleteAdhanVoice(voice: AdhanVoice): Promise<void> {
  await deleteDoc(doc(db, 'adhanVoices', voice.id));
  if (voice.storagePath?.startsWith('uploads/')) {
    const { deleteMediaFile } = await import('./mediaUpload');
    await deleteMediaFile(voice.storagePath).catch((err) => {
      const code = (err as { code?: string })?.code;
      if (code !== 'not-found') {
        console.warn('Could not delete adhan voice media file:', voice.storagePath, code || err);
      }
    });
  }
}

export {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
};
