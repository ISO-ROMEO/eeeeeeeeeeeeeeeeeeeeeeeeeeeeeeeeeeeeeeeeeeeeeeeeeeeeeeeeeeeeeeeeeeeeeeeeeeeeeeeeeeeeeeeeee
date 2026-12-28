import { toArabicDigits } from '../../utils/arabicNumbers';

export const QUICK_DUA_REPLIES = [
  'جزاك الله خيرًا',
  'ما شاء الله تبارك الله',
  'اللهم آمين',
  'نفع الله بك',
];

export interface SanctuaryReflection {
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  ayahText: string;
  note: string;
}

export const SANCTUARY_REFLECTIONS: ReadonlyArray<SanctuaryReflection> = [
  {
    surahNumber: 24,
    ayahNumber: 35,
    surahName: 'النور',
    ayahText: 'اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ ۚ مَثَلُ نُورِهِ كَمِشْكَاةٍ فِيهَا مِصْبَاحٌ',
    note: 'قلب المؤمن كمِشكاة عامرة بنور الذكر والتلاوة.',
  },
  {
    surahNumber: 13,
    ayahNumber: 28,
    surahName: 'الرعد',
    ayahText: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    note: 'كلما أثقلتك الدنيا، أرح قلبك بآية هادئة وتلاوة خاشعة.',
  },
  {
    surahNumber: 94,
    ayahNumber: 6,
    surahName: 'الشرح',
    ayahText: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    note: 'يتضاعف اليسر حول كل عسرٍ يصبر عليه العبد ويثق بربه.',
  },
  {
    surahNumber: 2,
    ayahNumber: 186,
    surahName: 'البقرة',
    ayahText: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ',
    note: 'لا وساطة بين قلبك وخالقك؛ ادعه بيقين في كل حين.',
  },
  {
    surahNumber: 65,
    ayahNumber: 3,
    surahName: 'الطلاق',
    ayahText: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ۚ إِنَّ اللَّهَ بَالِغُ أَمْرِهِ',
    note: 'التوكل الصادق يملأ القلب سكينةً ويكفيه همّ الغد.',
  },
  {
    surahNumber: 39,
    ayahNumber: 53,
    surahName: 'الزمر',
    ayahText: 'لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا',
    note: 'باب الرحمة لا يُغلق ما دام في العمر نفَس وتوبة.',
  },
  {
    surahNumber: 93,
    ayahNumber: 5,
    surahName: 'الضحى',
    ayahText: 'وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰ',
    note: 'في خزائن الله من العطاء ما يُنسي القلب كل ما فاته.',
  },
  {
    surahNumber: 20,
    ayahNumber: 46,
    surahName: 'طه',
    ayahText: 'قَالَ لَا تَخَافَا ۖ إِنَّنِي مَعَكُمَا أَسْمَعُ وَأَرَىٰ',
    note: 'من كان الله معه برعايته ولطفه فممّ يخاف؟',
  },
  {
    surahNumber: 2,
    ayahNumber: 152,
    surahName: 'البقرة',
    ayahText: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
    note: 'أعظم منزلة للعبد أن يذكره ربّ العالمين في الملأ الأعلى.',
  },
  {
    surahNumber: 14,
    ayahNumber: 7,
    surahName: 'إبراهيم',
    ayahText: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ',
    note: 'الشكر حافظٌ للنعم الموجودة وجالبٌ للنعم الموعودة.',
  },
  {
    surahNumber: 50,
    ayahNumber: 16,
    surahName: 'ق',
    ayahText: 'وَنَحْنُ أَقْرَبُ إِلَيْهِ مِنْ حَبْلِ الْوَرِيدِ',
    note: 'الله أقرب إليك من نبضك، يعلم خفايا صدرك قبل نطقك.',
  },
  {
    surahNumber: 55,
    ayahNumber: 60,
    surahName: 'الرحمن',
    ayahText: 'هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ',
    note: 'كل خيرٍ تزرعه بصمت سيعود إليك بأجمل مما ظننت.',
  },
  {
    surahNumber: 57,
    ayahNumber: 4,
    surahName: 'الحديد',
    ayahText: 'وَهُوَ مَعَكُمْ أَيْنَ مَا كُنتُمْ ۚ وَاللَّهُ بِمَا تَعْمَلُونَ بَصِيرٌ',
    note: 'استحضار معيّة الله يهوّن الوحدة ويُجمّل الخلوة.',
  },
  {
    surahNumber: 3,
    ayahNumber: 139,
    surahName: 'آل عمران',
    ayahText: 'وَلَا تَهِنُوا وَلَا تَحْزَنُوا وَأَنتُمُ الْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ',
    note: 'لا تنكسر أمام العثرات؛ ثباتك على الحقّ علوٌّ لا يزول.',
  },
  {
    surahNumber: 16,
    ayahNumber: 97,
    surahName: 'النحل',
    ayahText: 'مَنْ عَمِلَ صَالِحًا مِّن ذَكَرٍ أَوْ أُنثَىٰ وَهُوَ مُؤْمِنٌ فَلَنُحْيِيَنَّهُ حَيَاةً طَيِّبَةً',
    note: 'الحياة الطيبة تبدأ من رضا القلب واستقامة العمل.',
  },
  {
    surahNumber: 42,
    ayahNumber: 25,
    surahName: 'الشورى',
    ayahText: 'وَهُوَ الَّذِي يَقْبَلُ التَّوْبَةَ عَنْ عِبَادِهِ وَيَعْفُو عَنِ السَّيِّئَاتِ',
    note: 'عودة واحدة صادقة تمحو طريقًا طويلًا من الغفلة.',
  },
  {
    surahNumber: 29,
    ayahNumber: 69,
    surahName: 'العنكبوت',
    ayahText: 'وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا',
    note: 'كل خطوةٍ تبذلها في طريق الخير يفتح الله بها سُبل الهداية.',
  },
  {
    surahNumber: 89,
    ayahNumber: 27,
    surahName: 'الفجر',
    ayahText: 'يَا أَيَّتُهَا النَّفْسُ الْمُطْمَئِنَّةُ ۝ ارْجِعِي إِلَىٰ رَبِّكِ رَاضِيَةً مَّرْضِيَّةً',
    note: 'غاية المسير قلبٌ يرضى بقضاء ربه ويطمئن إلى لقائه.',
  },
];

export const CURATED_REFLECTION_NOTES = [
  'آية مختارة من المصحف الكامل للتدبّر والسكينة.',
  'تأمّل في معانيها وافتح سورتها في المصحف لتقرأ سياقها.',
  'لعل هذه الآية رسالة طمأنينة لقلبك في هذا الوقت.',
  'وقفة هادئة مع كلام الله من رحاب المصحف الشريف.',
];

// Curated moods mapped to real verified indices in SANCTUARY_REFLECTIONS
export const REFLECTION_MOODS: ReadonlyArray<{ id: string; label: string; index: number }> = [
  { id: 'sakinah', label: 'السكينة', index: 1 },
  { id: 'sabr', label: 'الصبر', index: 2 },
  { id: 'shukr', label: 'الشكر', index: 9 },
  { id: 'tawakkul', label: 'التوكل', index: 4 },
  { id: 'rahmah', label: 'الرحمة', index: 5 },
];

export function formatRelativeArabic(timestampMs: number, digitsMode: 'arabic' | 'latin'): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 45) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `منذ ${toArabicDigits(diffMin, digitsMode)} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${toArabicDigits(diffHr, digitsMode)} س`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `منذ ${toArabicDigits(diffDay, digitsMode)} ي`;
  const diffMo = Math.floor(diffDay / 30);
  return `منذ ${toArabicDigits(diffMo, digitsMode)} ش`;
}
