import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  appendAuditLog,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { deleteMediaFile, uploadMediaFile } from './mediaUpload';
import {
  GOOGLE_DRIVE_REELS_FOLDER_NAME,
  deleteGoogleDriveFile,
  isGoogleDriveStoragePath,
  uploadMediaFileToDrive,
} from './googleDriveStore';
import type {
  CustomDhikrItem,
  ReelCategory,
  ReelComment,
  ReelItem,
  TasbeehCategory,
  TasbeehPhrase,
  UserProfile,
} from '../types';
import {
  getCachedLikedReelIds,
  getDeviceId,
  hasCachedReelShare,
  hasCachedReelView,
  markCachedReelShare,
  markCachedReelView,
  setCachedReelLike,
} from '../utils/deviceId';

export const MISHKAH_APP_DISPLAY_NAME = 'القارئ فريد حسين';

export const BUILT_IN_TASBEEH_PHRASES: TasbeehPhrase[] = [
  // تسبيح وحمد
  {
    id: 'builtin_subhanallah',
    text: 'سُبْحَانَ اللَّهِ',
    fadl: 'مفتاح تسبيح دبر الصلاة (٣٣ مرة)، ومن قالها مئة مرة كُتبت له ألف حسنة أو حُطّت عنه ألف خطيئة (صحيح مسلم)',
    defaultTarget: 33,
    category: 'tasbeeh',
    order: 1,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_alhamdulillah',
    text: 'الْحَمْدُ لِلَّهِ',
    fadl: 'تملأ الميزان، وهي مع «سبحان الله» تملآن ما بين السماوات والأرض (صحيح مسلم)',
    defaultTarget: 33,
    category: 'tasbeeh',
    order: 2,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_allahuakbar',
    text: 'اللَّهُ أَكْبَرُ',
    fadl: 'من الباقيات الصالحات وأحب الكلام إلى الله، ويُختم بها تسبيح دبر كل صلاة أربعًا وثلاثين مرة (صحيح مسلم)',
    defaultTarget: 34,
    category: 'tasbeeh',
    order: 3,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_subhanallah_wabihamdihi',
    text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    fadl: 'من قالها في يوم مائة مرة حُطَّت خطاياه وإن كانت مثل زبد البحر',
    defaultTarget: 100,
    category: 'tasbeeh',
    order: 4,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_tasbeeh_azim',
    text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    fadl: 'كلمتان خفيفتان على اللسان ثقيلتان في الميزان حبيبتان إلى الرحمن',
    defaultTarget: 100,
    category: 'tasbeeh',
    order: 5,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_baqiyat',
    text: 'سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ وَلَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ',
    fadl: 'أحب الكلام إلى الله، وهنَّ الباقيات الصالحات',
    defaultTarget: 100,
    category: 'tasbeeh',
    order: 6,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_subhanallah_azim_wabihamdihi',
    text: 'سُبْحَانَ اللَّهِ الْعَظِيمِ وَبِحَمْدِهِ',
    fadl: 'غُرست له نخلة في الجنة',
    defaultTarget: 100,
    category: 'tasbeeh',
    order: 7,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_subhanallah_adad',
    text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ',
    fadl: 'أعظم مضاعفة للذكر والأجر الثابت في صحيح مسلم',
    defaultTarget: 3,
    category: 'tasbeeh',
    order: 8,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_hamd_kathir',
    text: 'الْحَمْدُ لِلَّهِ حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ',
    fadl: 'ابتدرتها بضعة وثلاثون ملكًا أيهم يكتبها أول',
    defaultTarget: 33,
    category: 'tasbeeh',
    order: 9,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_hamd_niam',
    text: 'الْحَمْدُ لِلَّهِ عَلَى كُلِّ حَالٍ',
    fadl: 'شكر الله الدائم في السراء والضراء',
    defaultTarget: 33,
    category: 'tasbeeh',
    order: 10,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_allahuakbar_kabira',
    text: 'اللَّهُ أَكْبَرُ كَبِيرًا، وَالْحَمْدُ لِلَّهِ كَثِيرًا، وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلًا',
    fadl: 'فُتحت لها أبواب السماء كما ورد في صحيح مسلم',
    defaultTarget: 33,
    category: 'tasbeeh',
    order: 11,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_subbuh_quddus',
    text: 'سُبُّوحٌ قُدُّوسٌ رَبُّ الْمَلَائِكَةِ وَالرُّوحِ',
    fadl: 'تسبيح عظيم من أذكار النبي ﷺ في الركوع والسجود',
    defaultTarget: 33,
    category: 'tasbeeh',
    order: 12,
    enabled: true,
    isBuiltIn: true,
  },

  // تهليل وتوحيد
  {
    id: 'builtin_tahlil',
    text: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    fadl: 'أفضل الذكر وكلمة التوحيد الخالصة',
    defaultTarget: 100,
    category: 'tahlil',
    order: 13,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_tahlil_complete',
    text: 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    fadl: 'من قالها مائة مرة في يوم كانت له عدل عشر رقاب وكُتبت له مائة حسنة وحرزًا من الشيطان',
    defaultTarget: 100,
    category: 'tahlil',
    order: 14,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_tahlil_yunus',
    text: 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ',
    fadl: 'دعوة ذي النون ما دعا بها مسلم في شيء قط إلا استجاب الله له',
    defaultTarget: 100,
    category: 'tahlil',
    order: 15,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_tahlil_malik',
    text: 'لَا إِلَٰهَ إِلَّا اللَّهُ الْمَلِكُ الْحَقُّ الْمُبِينُ',
    fadl: 'تعظيم وتوحيد لله الملك الحق المبين',
    defaultTarget: 100,
    category: 'tahlil',
    order: 16,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_tahlil_halim',
    text: 'لَا إِلَٰهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ',
    fadl: 'من أذكار الكرب العظيمة الثابتة في الصحيحين',
    defaultTarget: 33,
    category: 'tahlil',
    order: 17,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_hasbunallah',
    text: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    fadl: 'كلمة التوكل العظيمة عند الشدائد وتفويض الأمر لله',
    defaultTarget: 100,
    category: 'tahlil',
    order: 18,
    enabled: true,
    isBuiltIn: true,
  },

  // استغفار
  {
    id: 'builtin_istighfar',
    text: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    fadl: 'سبب لمغفرة الذنوب وتفريج الهموم وسعة الرزق',
    defaultTarget: 100,
    category: 'istighfar',
    order: 19,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_istighfar_azim',
    text: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ',
    fadl: 'غُفِرَ له وإن كان فَرَّ من الزحف',
    defaultTarget: 100,
    category: 'istighfar',
    order: 20,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_istighfar_simple',
    text: 'أَسْتَغْفِرُ اللَّهَ',
    fadl: 'دأب النبي ﷺ ثلاثًا بعد كل صلاة مكتوبة وفي كل وقت',
    defaultTarget: 100,
    category: 'istighfar',
    order: 21,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_rabbi_ighfir',
    text: 'رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ',
    fadl: 'كان يُعدّ للنبي ﷺ في المجلس الواحد مائة مرة',
    defaultTarget: 100,
    category: 'istighfar',
    order: 22,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_istighfar_parents',
    text: 'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ',
    fadl: 'استغفار جامع للنفس والوالدين وجميع المؤمنين',
    defaultTarget: 33,
    category: 'istighfar',
    order: 23,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_sayyid_istighfar',
    text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي',
    fadl: 'سيد الاستغفار — من قالها موقنًا بها فمات دخل الجنة',
    defaultTarget: 7,
    category: 'istighfar',
    order: 24,
    enabled: true,
    isBuiltIn: true,
  },

  // صلاة على النبي ﷺ
  {
    id: 'builtin_salawat',
    text: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    fadl: 'من صلى عليَّ صلاة صلى الله عليه بها عشرًا',
    defaultTarget: 100,
    category: 'salawat',
    order: 25,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_salawat_ibrahim',
    text: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ',
    fadl: 'أكمل صيغة للصلاة على النبي ﷺ في التشهد وخارجه',
    defaultTarget: 10,
    category: 'salawat',
    order: 26,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_salawat_short',
    text: 'صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ',
    fadl: 'صلاة خفيفة مباركة تكفي الهم وتغفر الذنب',
    defaultTarget: 100,
    category: 'salawat',
    order: 27,
    enabled: true,
    isBuiltIn: true,
  },

  // أذكار عامة وجوامع الدعاء
  {
    id: 'builtin_hawqala',
    text: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    fadl: 'كنز من كنوز الجنة ودواء من تسعة وتسعين داءً',
    defaultTarget: 100,
    category: 'custom',
    order: 28,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_hayy_qayyum',
    text: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
    fadl: 'دعاء الكرب والفرج والاستعانة بالله في كل شأن',
    defaultTarget: 33,
    category: 'custom',
    order: 29,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_thabat_qalb',
    text: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    fadl: 'من أكثر ما كان يدعو به النبي ﷺ',
    defaultTarget: 33,
    category: 'custom',
    order: 30,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_jalal_ikram',
    text: 'يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    fadl: 'وصية النبي ﷺ: أَلِظُّوا بيا ذا الجلال والإكرام',
    defaultTarget: 100,
    category: 'custom',
    order: 31,
    enabled: true,
    isBuiltIn: true,
  },
  {
    id: 'builtin_raditu_billah',
    text: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا',
    fadl: 'كان حقًا على الله أن يرضيه يوم القيامة',
    defaultTarget: 3,
    category: 'custom',
    order: 32,
    enabled: true,
    isBuiltIn: true,
  },
];

export const REEL_CATEGORY_META: Array<{ id: ReelCategory; label: string }> = [
  { id: 'recitation', label: 'تلاوة خاشعة' },
  { id: 'dua', label: 'دعاء وابتهال' },
  { id: 'reflection', label: 'خاطرة وتدبّر' },
  { id: 'tajweed', label: 'تجويد وتلاوة' },
  { id: 'adhan', label: 'نداء وأذان' },
  { id: 'other', label: 'منوّعات' },
];

export function getReelCategoryLabel(category: ReelCategory): string {
  return REEL_CATEGORY_META.find((c) => c.id === category)?.label || 'مقطع مرئي';
}

export const TASBEEH_CATEGORY_META: Array<{ id: TasbeehCategory; label: string }> = [
  { id: 'tasbeeh', label: 'تسبيح وحمد' },
  { id: 'istighfar', label: 'استغفار' },
  { id: 'salawat', label: 'صلاة على النبي ﷺ' },
  { id: 'tahlil', label: 'تهليل وتوحيد' },
  { id: 'custom', label: 'أذكار عامة' },
];

// ================= TASBEEH PHRASES =================

export function subscribeToTasbeehPhrases(
  onData: (cloudPhrases: TasbeehPhrase[]) => void
): () => void {
  const path = 'tasbeehPhrases';
  const q = query(collection(db, path), orderBy('order', 'asc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const items: TasbeehPhrase[] = snap.docs.map((d) => {
        const data = d.data() as Omit<TasbeehPhrase, 'id'>;
        return {
          ...data,
          id: d.id,
          isBuiltIn: false,
          enabled: data.enabled !== false,
          defaultTarget: Number.isInteger(data.defaultTarget) && data.defaultTarget >= 1 ? data.defaultTarget : 33,
          order: typeof data.order === 'number' ? data.order : 100,
          category: data.category || 'custom',
        };
      });
      onData(items);
    },
    (err) => {
      console.warn('tasbeehPhrases listener unavailable:', err.code || err.message);
      onData([]);
    }
  );
}

export async function saveTasbeehPhrase(
  input: {
    id?: string;
    text: string;
    fadl?: string;
    defaultTarget: number;
    category: TasbeehCategory;
    order?: number;
    enabled?: boolean;
  },
  actorUid: string
): Promise<string> {
  const now = Date.now();
  const safeTarget = Math.max(1, Math.min(100000, Math.round(Number(input.defaultTarget) || 33)));
  const id = input.id?.trim() || `tb_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `tasbeehPhrases/${id}`;
  const payload: Record<string, unknown> = {
    text: input.text.trim().slice(0, 300),
    fadl: (input.fadl || '').trim().slice(0, 400),
    defaultTarget: safeTarget,
    category: input.category || 'custom',
    order: typeof input.order === 'number' ? Math.max(0, Math.min(10000, input.order)) : 50,
    enabled: input.enabled !== false,
    createdBy: actorUid,
    updatedAt: now,
  };
  if (!input.id) payload.createdAt = now;

  try {
    await setDoc(doc(db, 'tasbeehPhrases', id), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  await appendAuditLog({
    actorUid,
    action: input.id ? 'UPDATE_TASBEEH_PHRASE' : 'CREATE_TASBEEH_PHRASE',
    target: path,
    summary: `${input.id ? 'تعديل' : 'إضافة'} صيغة تسبيح: ${payload.text as string}`,
  });

  return id;
}

export async function deleteTasbeehPhrase(id: string, textLabel: string, actorUid: string): Promise<void> {
  const path = `tasbeehPhrases/${id}`;
  try {
    await deleteDoc(doc(db, 'tasbeehPhrases', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
  await appendAuditLog({
    actorUid,
    action: 'DELETE_TASBEEH_PHRASE',
    target: path,
    summary: `حذف صيغة تسبيح: ${textLabel.slice(0, 80)}`,
  });
}

// ================= CUSTOM AZKAR =================

export function subscribeToCustomAzkar(
  onData: (items: CustomDhikrItem[]) => void
): () => void {
  const path = 'azkarCustom';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const items: CustomDhikrItem[] = snap.docs.map((d) => {
        const data = d.data() as Omit<CustomDhikrItem, 'id'>;
        return {
          ...data,
          id: d.id,
          enabled: data.enabled !== false,
          count: Number.isInteger(data.count) && data.count >= 1 ? data.count : 1,
        };
      });
      onData(items);
    },
    (err) => {
      console.warn('azkarCustom listener unavailable:', err.code || err.message);
      onData([]);
    }
  );
}

export async function saveCustomDhikr(
  input: {
    id?: string;
    categoryId: string;
    title: string;
    text: string;
    fadl?: string;
    source?: string;
    grade?: string;
    count: number;
    enabled?: boolean;
  },
  actorUid: string
): Promise<string> {
  const now = Date.now();
  const safeCount = Math.max(1, Math.min(1000, Math.round(Number(input.count) || 1)));
  const id = input.id?.trim() || `zk_${now}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `azkarCustom/${id}`;
  const payload: Record<string, unknown> = {
    categoryId: input.categoryId.trim().slice(0, 64),
    title: input.title.trim().slice(0, 160),
    text: input.text.trim().slice(0, 3000),
    fadl: (input.fadl || '').trim().slice(0, 600),
    source: (input.source || '').trim().slice(0, 200),
    grade: (input.grade || 'حسن').trim().slice(0, 80),
    count: safeCount,
    enabled: input.enabled !== false,
    createdBy: actorUid,
    updatedAt: now,
  };
  if (!input.id) payload.createdAt = now;

  try {
    await setDoc(doc(db, 'azkarCustom', id), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, input.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }

  await appendAuditLog({
    actorUid,
    action: input.id ? 'UPDATE_CUSTOM_DHIKR' : 'CREATE_CUSTOM_DHIKR',
    target: path,
    summary: `${input.id ? 'تعديل' : 'إضافة'} ذكر: ${payload.title as string}`,
  });

  return id;
}

export async function deleteCustomDhikr(id: string, title: string, actorUid: string): Promise<void> {
  const path = `azkarCustom/${id}`;
  try {
    await deleteDoc(doc(db, 'azkarCustom', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
  await appendAuditLog({
    actorUid,
    action: 'DELETE_CUSTOM_DHIKR',
    target: path,
    summary: `حذف ذكر: ${title.slice(0, 80)}`,
  });
}

// ================= MISHKAH (VERTICAL REELS) =================

export function subscribeToReels(
  onData: (reels: ReelItem[]) => void
): () => void {
  const path = 'reels';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: ReelItem[] = snap.docs.map((d) => {
        const raw = d.data() as Partial<ReelItem>;
        return {
          id: d.id,
          title: raw.title || 'مقطع من مِشكاة',
          caption: raw.caption || '',
          category: raw.category || 'recitation',
          surahNumber: typeof raw.surahNumber === 'number' ? raw.surahNumber : undefined,
          ayahRange: raw.ayahRange || undefined,
          videoUrl: raw.videoUrl || '',
          videoStoragePath: raw.videoStoragePath || undefined,
          thumbnailUrl: raw.thumbnailUrl || undefined,
          thumbnailStoragePath: raw.thumbnailStoragePath || undefined,
          durationSec: typeof raw.durationSec === 'number' ? raw.durationSec : 0,
          status: raw.status === 'draft' ? 'draft' : 'published',
          viewCount: typeof raw.viewCount === 'number' ? raw.viewCount : 0,
          likeCount: typeof raw.likeCount === 'number' ? raw.likeCount : 0,
          shareCount: typeof raw.shareCount === 'number' ? raw.shareCount : 0,
          saveCount: typeof raw.saveCount === 'number' ? raw.saveCount : 0,
          commentCount: typeof raw.commentCount === 'number' ? raw.commentCount : 0,
          authorUid: raw.authorUid || '',
          // Always show the official app brand name on Mishkah reels, never the uploader's personal account name
          authorName: MISHKAH_APP_DISPLAY_NAME,
          authorRole: raw.authorRole === 'owner' ? 'owner' : 'reader',
          createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : 0,
          updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : 0,
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('reels listener unavailable:', err.code || err.message);
      onData([]);
    }
  );
}

export async function uploadReelMediaToServer(
  file: Blob,
  fileName: string,
  _kind: 'video' | 'thumb',
  onProgress?: (pct: number) => void
): Promise<{ url: string; storagePath: string }> {
  const result = await uploadMediaFile(file, 'reels', {
    filename: fileName,
    onProgress,
    absoluteHttps: true,
  });
  return {
    url: result.url,
    storagePath: result.path,
  };
}

export async function uploadReelMediaToDrive(
  file: Blob,
  fileName: string,
  kind: 'video' | 'thumb',
  onProgress?: (pct: number) => void
): Promise<{ url: string; storagePath: string; fileId: string }> {
  const result = await uploadMediaFileToDrive({
    file,
    kind: kind === 'thumb' ? 'image' : 'video',
    folderName: GOOGLE_DRIVE_REELS_FOLDER_NAME,
    filename: fileName,
    description:
      kind === 'thumb'
        ? 'صورة غلاف مقطع مِشكاة — القارئ فريد حسين'
        : 'مقطع فيديو مِشكاة — القارئ فريد حسين',
    onProgress: onProgress ? (p) => onProgress(p.percent) : undefined,
  });
  return {
    url: result.url,
    storagePath: result.storagePath,
    fileId: result.fileId,
  };
}

export async function probeVideoDurationSec(source: File | string): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    const isBlob = typeof source !== 'string';
    const url = isBlob ? URL.createObjectURL(source) : source;
    const cleanup = () => {
      if (isBlob) URL.revokeObjectURL(url);
      video.removeAttribute('src');
      video.load();
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(0);
    }, 6000);
    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? Math.min(600, Math.round(video.duration)) : 0;
      cleanup();
      resolve(dur);
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(0);
    };
    video.src = url;
  });
}

export interface CreateReelInput {
  title: string;
  caption: string;
  category: ReelCategory;
  surahNumber?: number | null;
  ayahRange?: string;
  videoUrl: string;
  videoStoragePath?: string;
  thumbnailUrl?: string;
  thumbnailStoragePath?: string;
  durationSec?: number;
  status: 'published' | 'draft';
  author: UserProfile;
}

export async function createReel(input: CreateReelInput): Promise<string> {
  const now = Date.now();
  const id = `rl_${now}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `reels/${id}`;
  const cleanVideoUrl = input.videoUrl.trim();
  if (!/^https:\/\/.+/i.test(cleanVideoUrl)) {
    throw new Error('يجب أن يبدأ رابط الفيديو بـ https://');
  }

  const payload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 160),
    caption: input.caption.trim().slice(0, 1500),
    category: input.category,
    videoUrl: cleanVideoUrl.slice(0, 2048),
    durationSec: Math.max(0, Math.min(600, Math.round(input.durationSec || 0))),
    status: input.status,
    viewCount: 0,
    likeCount: 0,
    shareCount: 0,
    saveCount: 0,
    commentCount: 0,
    authorUid: input.author.uid,
    authorName: MISHKAH_APP_DISPLAY_NAME,
    authorRole: input.author.role === 'owner' ? 'owner' : 'reader',
    createdAt: now,
    updatedAt: now,
  };

  if (input.surahNumber && input.surahNumber >= 1 && input.surahNumber <= 114) {
    payload.surahNumber = Math.round(input.surahNumber);
  }
  if (input.ayahRange?.trim()) {
    payload.ayahRange = input.ayahRange.trim().slice(0, 40);
  }
  if (input.videoStoragePath) {
    payload.videoStoragePath = input.videoStoragePath.slice(0, 512);
  }
  if (input.thumbnailUrl?.trim() && /^https:\/\/.+/i.test(input.thumbnailUrl.trim())) {
    payload.thumbnailUrl = input.thumbnailUrl.trim().slice(0, 2048);
  }
  if (input.thumbnailStoragePath) {
    payload.thumbnailStoragePath = input.thumbnailStoragePath.slice(0, 512);
  }

  try {
    await setDoc(doc(db, 'reels', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  await appendAuditLog({
    actorUid: input.author.uid,
    action: 'CREATE_REEL',
    target: path,
    summary: `نشر مقطع جديد في مِشكاة: ${payload.title as string}`,
  });

  return id;
}

export interface UpdateReelMetadataInput {
  reelId: string;
  title: string;
  caption: string;
  category: ReelCategory;
  surahNumber?: number | null;
  ayahRange?: string;
  videoUrl: string;
  videoStoragePath?: string;
  thumbnailUrl?: string;
  thumbnailStoragePath?: string;
  durationSec?: number;
  status: 'published' | 'draft';
  actorUid: string;
}

/**
 * STRICT metadata-only update: NEVER includes viewCount, likeCount, saveCount,
 * commentCount, authorUid, or createdAt so editing a reel preserves 100% of
 * listener views, likes, saves, and comments.
 */
export async function updateReelMetadata(input: UpdateReelMetadataInput): Promise<void> {
  const path = `reels/${input.reelId}`;
  const cleanVideoUrl = input.videoUrl.trim();
  if (!/^https:\/\/.+/i.test(cleanVideoUrl)) {
    throw new Error('يجب أن يبدأ رابط الفيديو بـ https://');
  }

  const updatePayload: Record<string, unknown> = {
    title: input.title.trim().slice(0, 160),
    caption: input.caption.trim().slice(0, 1500),
    category: input.category,
    videoUrl: cleanVideoUrl.slice(0, 2048),
    durationSec: Math.max(0, Math.min(600, Math.round(input.durationSec || 0))),
    status: input.status,
    surahNumber:
      input.surahNumber && input.surahNumber >= 1 && input.surahNumber <= 114
        ? Math.round(input.surahNumber)
        : null,
    ayahRange: (input.ayahRange || '').trim().slice(0, 40) || null,
    updatedAt: Date.now(),
  };

  if (input.videoStoragePath !== undefined) {
    updatePayload.videoStoragePath = input.videoStoragePath || '';
  }
  if (input.thumbnailUrl !== undefined) {
    const cleanThumb = input.thumbnailUrl.trim();
    updatePayload.thumbnailUrl = /^https:\/\/.+/i.test(cleanThumb) ? cleanThumb.slice(0, 2048) : '';
  }
  if (input.thumbnailStoragePath !== undefined) {
    updatePayload.thumbnailStoragePath = input.thumbnailStoragePath || '';
  }

  try {
    await updateDoc(doc(db, 'reels', input.reelId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  await appendAuditLog({
    actorUid: input.actorUid,
    action: 'UPDATE_REEL_META',
    target: path,
    summary: `تعديل بيانات مقطع مِشكاة دون المساس بالتفاعلات: ${updatePayload.title as string}`,
  });
}

export async function deleteReel(reel: ReelItem, actorUid: string): Promise<void> {
  const path = `reels/${reel.id}`;
  try {
    await deleteDoc(doc(db, 'reels', reel.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }

  // Best-effort cleanup of uploaded files (Google Drive or server storage)
  const warnCleanup = (label: string, pathStr: string) => (err: unknown) => {
    const code = (err as { code?: string } | null)?.code;
    if (code !== 'not-found') {
      console.warn(`[communityContent] failed to delete ${label}:`, pathStr, err instanceof Error ? err.message : String(err));
    }
  };
  if (reel.videoStoragePath) {
    if (isGoogleDriveStoragePath(reel.videoStoragePath)) {
      await deleteGoogleDriveFile(reel.videoStoragePath).catch(warnCleanup('reel video (Drive)', reel.videoStoragePath));
    } else {
      await deleteMediaFile(reel.videoStoragePath).catch(warnCleanup('reel video', reel.videoStoragePath));
    }
  }
  if (reel.thumbnailStoragePath) {
    if (isGoogleDriveStoragePath(reel.thumbnailStoragePath)) {
      await deleteGoogleDriveFile(reel.thumbnailStoragePath).catch(warnCleanup('reel thumbnail (Drive)', reel.thumbnailStoragePath));
    } else {
      await deleteMediaFile(reel.thumbnailStoragePath).catch(warnCleanup('reel thumbnail', reel.thumbnailStoragePath));
    }
  }

  await appendAuditLog({
    actorUid,
    action: 'DELETE_REEL',
    target: path,
    summary: `حذف مقطع من مِشكاة: ${reel.title}`,
  });
}

const inFlightViewIds = new Set<string>();
const inFlightShareIds = new Set<string>();

/**
 * Counts a single unique view per device using an atomic transaction guarded by
 * `reels/{reelId}/views/{deviceId}`. Works with zero sign-in and prevents duplicate views.
 */
export async function incrementReelView(reelId: string): Promise<boolean> {
  if (!reelId || hasCachedReelView(reelId) || inFlightViewIds.has(reelId)) {
    return false;
  }
  const deviceId = getDeviceId();
  const reelRef = doc(db, 'reels', reelId);
  const viewRef = doc(db, 'reels', reelId, 'views', deviceId);

  inFlightViewIds.add(reelId);
  try {
    const counted = await runTransaction(db, async (tx) => {
      const [viewSnap, reelSnap] = await Promise.all([tx.get(viewRef), tx.get(reelRef)]);
      if (!reelSnap.exists()) return false;
      if (viewSnap.exists()) {
        markCachedReelView(reelId);
        return false;
      }
      tx.set(viewRef, { deviceId, createdAt: Date.now() });
      tx.update(reelRef, {
        viewCount: increment(1),
        lastViewActor: deviceId,
      });
      return true;
    });
    if (counted) {
      markCachedReelView(reelId);
    }
    return counted;
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code !== 'unavailable') {
      console.warn('[communityContent] incrementReelView failed:', code || err);
    }
    // Non-blocking when offline or transient failure; do NOT mark cached so it can retry later
    return false;
  } finally {
    inFlightViewIds.delete(reelId);
  }
}

/**
 * Counts a single unique share per device using an atomic transaction guarded by
 * `reels/{reelId}/shares/{deviceId}`. Works with zero sign-in and prevents inflation on retries.
 */
export async function recordReelShare(reelId: string): Promise<boolean> {
  if (!reelId || hasCachedReelShare(reelId) || inFlightShareIds.has(reelId)) {
    return false;
  }
  const deviceId = getDeviceId();
  const reelRef = doc(db, 'reels', reelId);
  const shareRef = doc(db, 'reels', reelId, 'shares', deviceId);

  inFlightShareIds.add(reelId);
  try {
    const counted = await runTransaction(db, async (tx) => {
      const [shareSnap, reelSnap] = await Promise.all([tx.get(shareRef), tx.get(reelRef)]);
      if (!reelSnap.exists()) return false;
      if (shareSnap.exists()) {
        markCachedReelShare(reelId);
        return false;
      }
      tx.set(shareRef, { deviceId, createdAt: Date.now() });
      tx.update(reelRef, {
        shareCount: increment(1),
        lastShareActor: deviceId,
      });
      return true;
    });
    if (counted) {
      markCachedReelShare(reelId);
    }
    return counted;
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code !== 'unavailable') {
      console.warn('[communityContent] recordReelShare failed:', code || err);
    }
    return false;
  } finally {
    inFlightShareIds.delete(reelId);
  }
}

export async function fetchDeviceReelLikedIds(reelIds: string[]): Promise<Set<string>> {
  const likedIds = new Set<string>(getCachedLikedReelIds());
  if (reelIds.length === 0) return likedIds;
  const deviceId = getDeviceId();
  const slice = reelIds.slice(0, 40);
  await Promise.all(
    slice.map(async (id) => {
      try {
        const snap = await getDoc(doc(db, 'reels', id, 'likes', deviceId));
        if (snap.exists()) {
          likedIds.add(id);
          setCachedReelLike(id, true);
        } else {
          likedIds.delete(id);
          setCachedReelLike(id, false);
        }
      } catch {
        // Keep cached state when offline
      }
    })
  );
  return likedIds;
}

export async function fetchUserReelInteractionFlags(
  reelIds: string[],
  userId?: string | null
): Promise<{ likedIds: Set<string>; savedIds: Set<string> }> {
  const savedIds = new Set<string>();
  const likedIds = await fetchDeviceReelLikedIds(reelIds);
  if (!userId || reelIds.length === 0) return { likedIds, savedIds };

  // Bounded checks for visible feed (<= 40 reels)
  const slice = reelIds.slice(0, 40);
  await Promise.all(
    slice.map(async (id) => {
      try {
        const saveSnap = await getDoc(doc(db, 'reels', id, 'saves', userId));
        if (saveSnap.exists()) savedIds.add(id);
      } catch {
        // ignore single-item failures
      }
    })
  );
  return { likedIds, savedIds };
}

const inFlightLikeIds = new Set<string>();

/**
 * Device-bound like toggle — works identically for guests and signed-in users
 * so signing in or out on the same device never double-counts likes.
 */
export async function toggleReelLike(reelId: string, _userId?: string | null): Promise<boolean> {
  if (inFlightLikeIds.has(reelId)) {
    return getCachedLikedReelIds().has(reelId);
  }
  const deviceId = getDeviceId();
  const reelRef = doc(db, 'reels', reelId);
  const likeRef = doc(db, 'reels', reelId, 'likes', deviceId);
  inFlightLikeIds.add(reelId);
  try {
    const nowLiked = await runTransaction(db, async (tx) => {
      const [likeSnap, reelSnap] = await Promise.all([tx.get(likeRef), tx.get(reelRef)]);
      if (!reelSnap.exists()) {
        throw new Error('المقطع غير موجود.');
      }
      const currentLikes = Number(reelSnap.data()?.likeCount || 0);
      if (likeSnap.exists()) {
        tx.delete(likeRef);
        if (currentLikes > 0) {
          tx.update(reelRef, {
            likeCount: increment(-1),
            lastLikeActor: deviceId,
          });
        }
        return false;
      }
      tx.set(likeRef, { userId: deviceId, createdAt: Date.now() });
      tx.update(reelRef, {
        likeCount: increment(1),
        lastLikeActor: deviceId,
      });
      return true;
    });
    setCachedReelLike(reelId, nowLiked);
    return nowLiked;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `reels/${reelId}/likes/${deviceId}`);
    throw err;
  } finally {
    inFlightLikeIds.delete(reelId);
  }
}

export async function toggleReelSave(reelId: string, userId: string): Promise<boolean> {
  const reelRef = doc(db, 'reels', reelId);
  const saveRef = doc(db, 'reels', reelId, 'saves', userId);
  try {
    return await runTransaction(db, async (tx) => {
      const [saveSnap, reelSnap] = await Promise.all([tx.get(saveRef), tx.get(reelRef)]);
      if (!reelSnap.exists()) {
        throw new Error('المقطع غير موجود.');
      }
      const currentSaves = Number(reelSnap.data()?.saveCount || 0);
      if (saveSnap.exists()) {
        tx.delete(saveRef);
        if (currentSaves > 0) {
          tx.update(reelRef, { saveCount: increment(-1) });
        }
        return false;
      }
      tx.set(saveRef, { userId, createdAt: Date.now() });
      tx.update(reelRef, { saveCount: increment(1) });
      return true;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `reels/${reelId}/saves/${userId}`);
    throw err;
  }
}

export function subscribeToReelComments(
  reelId: string,
  onData: (comments: ReelComment[]) => void
): () => void {
  const path = `reels/${reelId}/comments`;
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const list: ReelComment[] = snap.docs.map((d) => {
        const raw = d.data() as Omit<ReelComment, 'id'>;
        return {
          ...raw,
          id: d.id,
          parentCommentId: raw.parentCommentId || null,
          replyToName: raw.replyToName || null,
          likeCount: typeof raw.likeCount === 'number' && raw.likeCount >= 0 ? raw.likeCount : 0,
        };
      });
      onData(list);
    },
    (err) => {
      console.warn('reel comments listener unavailable:', err.code || err.message);
      onData([]);
    }
  );
}

export async function addReelComment(
  reelId: string,
  text: string,
  author: UserProfile,
  replyTo?: { parentCommentId: string; replyToName: string } | null
): Promise<string> {
  const cleanText = text.trim().slice(0, 600);
  if (!cleanText) throw new Error('اكتب تعليقًا أولًا.');
  const commentId = `cm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const reelRef = doc(db, 'reels', reelId);
  const commentRef = doc(db, 'reels', reelId, 'comments', commentId);
  // Only the Reciter (Farid's account, role === 'reader') receives the 'reader' badge on comments.
  // Owner and all other signed-in users post without an admin/management badge.
  const commentRole: 'reader' | 'listener' = author.role === 'reader' ? 'reader' : 'listener';
  const cleanParentId = replyTo?.parentCommentId?.trim() || null;
  const cleanReplyName = cleanParentId
    ? (replyTo?.replyToName || '').trim().slice(0, 120) || null
    : null;

  try {
    await runTransaction(db, async (tx) => {
      const reelSnap = await tx.get(reelRef);
      if (!reelSnap.exists()) throw new Error('المقطع غير موجود.');
      const payload: Record<string, unknown> = {
        authorUid: author.uid,
        authorName: (author.displayName || author.email?.split('@')[0] || 'مستمع كريم').trim().slice(0, 120),
        authorPhotoURL: author.photoURL || null,
        authorRole: commentRole,
        likeCount: 0,
        text: cleanText,
        createdAt: Date.now(),
      };
      if (cleanParentId) {
        payload.parentCommentId = cleanParentId;
        if (cleanReplyName) {
          payload.replyToName = cleanReplyName;
        }
      }
      tx.set(commentRef, payload);
      tx.update(reelRef, { commentCount: increment(1) });
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reels/${reelId}/comments/${commentId}`);
  }
  return commentId;
}

export async function fetchUserLikedCommentIds(
  reelId: string,
  commentIds: string[],
  userId?: string | null
): Promise<Set<string>> {
  const liked = new Set<string>();
  if (!reelId || !userId || commentIds.length === 0) return liked;
  const slice = commentIds.slice(0, 80);
  await Promise.all(
    slice.map(async (commentId) => {
      try {
        const snap = await getDoc(doc(db, 'reels', reelId, 'comments', commentId, 'likes', userId));
        if (snap.exists()) liked.add(commentId);
      } catch {
        // Ignore single-item failures when offline
      }
    })
  );
  return liked;
}

const inFlightCommentLikes = new Set<string>();

/**
 * Toggles a signed-in user's heart/reaction on any reel comment or reply atomically.
 */
export async function toggleCommentLike(
  reelId: string,
  commentId: string,
  userId: string
): Promise<boolean> {
  const key = `${reelId}:${commentId}`;
  if (inFlightCommentLikes.has(key)) return false;
  const commentRef = doc(db, 'reels', reelId, 'comments', commentId);
  const likeRef = doc(db, 'reels', reelId, 'comments', commentId, 'likes', userId);
  inFlightCommentLikes.add(key);
  try {
    return await runTransaction(db, async (tx) => {
      const [likeSnap, commentSnap] = await Promise.all([tx.get(likeRef), tx.get(commentRef)]);
      if (!commentSnap.exists()) {
        throw new Error('التعليق غير موجود.');
      }
      const currentLikes = Number(commentSnap.data()?.likeCount || 0);
      if (likeSnap.exists()) {
        tx.delete(likeRef);
        if (currentLikes > 0) {
          tx.update(commentRef, { likeCount: increment(-1) });
        }
        return false;
      }
      tx.set(likeRef, { userId, createdAt: Date.now() });
      tx.update(commentRef, { likeCount: increment(1) });
      return true;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `reels/${reelId}/comments/${commentId}/likes/${userId}`);
    throw err;
  } finally {
    inFlightCommentLikes.delete(key);
  }
}

export async function deleteReelComment(reelId: string, commentId: string): Promise<void> {
  const reelRef = doc(db, 'reels', reelId);
  const commentRef = doc(db, 'reels', reelId, 'comments', commentId);
  try {
    await runTransaction(db, async (tx) => {
      const [snap, reelSnap] = await Promise.all([tx.get(commentRef), tx.get(reelRef)]);
      if (!snap.exists()) return;
      tx.delete(commentRef);
      if (reelSnap.exists()) {
        const currentComments = Number(reelSnap.data()?.commentCount || 0);
        if (currentComments > 0) {
          tx.update(reelRef, { commentCount: increment(-1) });
        }
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `reels/${reelId}/comments/${commentId}`);
  }
}

export async function fetchSavedReelsCount(userId: string): Promise<number> {
  if (!userId) return 0;
  try {
    const snap = await getDocs(query(collection(db, 'reels'), limit(50)));
    const { savedIds } = await fetchUserReelInteractionFlags(
      snap.docs.map((d) => d.id),
      userId
    );
    return savedIds.size;
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code !== 'unavailable') {
      console.warn('[communityContent] fetchSavedReelsCount failed:', code || err);
    }
    return 0;
  }
}


