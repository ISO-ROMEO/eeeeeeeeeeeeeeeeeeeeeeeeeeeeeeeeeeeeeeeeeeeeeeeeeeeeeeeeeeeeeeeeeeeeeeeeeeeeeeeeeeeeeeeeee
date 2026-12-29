export type NasheedCategory =
  | 'all'
  | 'latest'
  | 'vocal'
  | 'classic'
  | 'ibtihalat'
  | 'offline'
  | 'favorites';

export interface MunshidCollection {
  id: string;
  name: string;
  country?: string;
  category: 'vocal' | 'classic' | 'ibtihalat';
  description: string;
  badge?: string;
  letter: string;
  estimatedCount: number;
  identifiers: string[];
  accent: 'primary' | 'gold';
}

export interface NasheedTrack {
  id: string;
  title: string;
  artist: string;
  munshidId: string;
  identifier: string;
  url: string;
  durationSec?: number;
  sizeBytes?: number;
  category: MunshidCollection['category'];
  albumTitle?: string;
}

export interface NasheedHistoryEntry {
  trackId: string;
  title: string;
  artist: string;
  munshidId: string;
  identifier: string;
  url: string;
  playedAt: number;
}

export interface OnlineNasheedCollectionResult {
  identifier: string;
  title: string;
  creator?: string;
  downloads: number;
  addedDate?: string;
}

export interface LiveYouTubeNasheed {
  videoId: string;
  channelId?: string;
  author: string;
  title: string;
  publishedAt: string;
  publishedText?: string;
  lengthText?: string;
  viewsText?: string;
  thumbnailUrl: string;
  watchUrl: string;
  isNew?: boolean;
}

export interface LiveItunesNasheed {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  previewUrl: string;
  artworkUrl: string;
  releaseDate?: string;
  durationSec?: number;
}

export interface LatestNasheedsResponse {
  youtubeLatest: LiveYouTubeNasheed[];
  archiveLatest: OnlineNasheedCollectionResult[];
  archiveTotal: number;
  syncedAt: string;
  totalChannels: number;
  source: 'server' | 'fallback';
}

export interface LiveSearchNasheedsResponse {
  query: string;
  youtube: LiveYouTubeNasheed[];
  archive: OnlineNasheedCollectionResult[];
  archiveTotal: number;
  itunes: LiveItunesNasheed[];
  searchedAt: string;
  source: 'server' | 'fallback';
}

const TRACKS_CACHE_PREFIX = 'fareed_nasheed_tracks_ar_v2_';
const FAVORITES_KEY = 'fareed_nasheed_favs_v1';
const HISTORY_KEY = 'fareed_nasheed_history_v1';
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

/**
 * Arabic-ONLY verified Internet Archive (archive.org) Islamic Nasheed & Ibtihalat collections.
 * Non-Arabic / English-only munshids were intentionally excluded.
 */
export const MUNSHIDS_CATALOG: MunshidCollection[] = [
  {
    id: 'alafasy',
    name: 'مشاري راشد العفاسي',
    country: 'الكويت',
    category: 'classic',
    description: 'أكبر مكتبة لأناشيد وقصائد الشيخ مشاري راشد العفاسي',
    badge: 'الأكثر استماعًا',
    letter: 'م',
    estimatedCount: 246,
    identifiers: ['Anasheed_MsharyBnRashedAlafasy', 'anasheed-mshary-alafasy-89-nasheed'],
    accent: 'primary',
  },
  {
    id: 'maher-zain',
    name: 'ماهر زين (عربي بدون موسيقى)',
    country: 'لبنان',
    category: 'vocal',
    description: 'أناشيد ماهر زين العربية بنسخ بدون موسيقى فقط',
    badge: 'بدون موسيقى',
    letter: 'م',
    estimatedCount: 40,
    identifiers: [
      'Maher_Zean_www.suratmp3.com',
      'maher--zain----anasheed----anashid----anashed-----all--without---music---mp3',
    ],
    accent: 'gold',
  },
  {
    id: 'ahmed-bukhatir',
    name: 'أحمد بو خاطر',
    country: 'الإمارات',
    category: 'classic',
    description: 'روائع أناشيد أحمد بو خاطر الخالدة (القدس تنادينا، حجابي، فارتقِ)',
    badge: 'كلاسيكي',
    letter: 'أ',
    estimatedCount: 42,
    identifiers: ['Islamic_Tape-760_uP_bY_mUSLEm'],
    accent: 'primary',
  },
  {
    id: 'humood',
    name: 'حمود الخضر',
    country: 'الكويت',
    category: 'vocal',
    description: 'ألبوم أصير أحسن ولغات العالم وكن أنت بدون موسيقى',
    badge: 'بدون موسيقى',
    letter: 'ح',
    estimatedCount: 20,
    identifiers: [
      'Album-I-am-becoming-better-Hammoud-Al-khuther',
      'HumoodAlKhudherLughatAlAalam_201802',
    ],
    accent: 'gold',
  },
  {
    id: 'sami-yusuf',
    name: 'سامي يوسف (الأعمال العربية)',
    country: 'بريطانيا',
    category: 'classic',
    description: 'المختارات العربية من أناشيد سامي يوسف (المعلم، حسبي ربي، ألا بذكرك)',
    badge: 'عربي',
    letter: 'س',
    estimatedCount: 30,
    identifiers: ['SamiYusufAlaBiDhikrika', 'SamiYusuf_201306'],
    accent: 'gold',
  },
  {
    id: 'mesut-kurtis',
    name: 'مسعود كرتس (بدون موسيقى)',
    country: 'مقدونيا',
    category: 'vocal',
    description: 'أناشيد ألبوم تبسّم العربية بنسخ صوتية نقية بدون موسيقى',
    badge: 'فوكال نقي',
    letter: 'م',
    estimatedCount: 12,
    identifiers: ['Mesut_Kurtis_Album_Tabassam_Vocals_Only_Version'],
    accent: 'primary',
  },
  {
    id: 'abu-ali',
    name: 'أبو علي',
    country: 'السعودية',
    category: 'classic',
    description: 'الموسوعة الصوتية الكاملة لأناشيد وقصائد المنشد أبو علي',
    badge: 'موسوعة',
    letter: 'أ',
    estimatedCount: 221,
    identifiers: ['anasheed-by-abo-3aly--nasheed-anashid'],
    accent: 'primary',
  },
  {
    id: 'abu-abdulmalik',
    name: 'أبو عبد الملك',
    country: 'السعودية',
    category: 'classic',
    description: 'أكبر أرشيف شامل لأناشيد أبو عبد الملك الكلاسيكية',
    badge: 'موسوعة',
    letter: 'أ',
    estimatedCount: 462,
    identifiers: [
      '357-anasheed-by-abo-3abd-almalek-357--nasheed-anashid',
      'bir7_anachid',
    ],
    accent: 'primary',
  },
  {
    id: 'mishary-arada',
    name: 'مشاري العرادة',
    country: 'الكويت',
    category: 'classic',
    description: 'روائع المنشد الراحل مشاري العرادة رحمه الله (فرشي التراب ومختارات)',
    badge: 'روائع خالدة',
    letter: 'م',
    estimatedCount: 20,
    identifiers: ['lazharviet_hotmail_201404'],
    accent: 'gold',
  },
  {
    id: 'osama-alsafi',
    name: 'أسامة الصافي',
    country: 'الإمارات',
    category: 'classic',
    description: 'مجموعة مميزة من أناشيد المنشد أسامة الصافي',
    letter: 'أ',
    estimatedCount: 31,
    identifiers: ['oussama_safy_birnet'],
    accent: 'primary',
  },
  {
    id: 'abu-aljood',
    name: 'أبو الجود (محمد منذر سرميني)',
    country: 'سوريا',
    category: 'classic',
    description: 'الأرشيف الكامل لأناشيد أبو الجود التراثية والهادفة',
    badge: 'تراث أصيل',
    letter: 'ج',
    estimatedCount: 129,
    identifiers: ['abo_aljood'],
    accent: 'gold',
  },
  {
    id: 'abdullah-mahdawi',
    name: 'عبد الله المهداوي',
    country: 'السعودية',
    category: 'vocal',
    description: 'أجمل أناشيد عبد الله المهداوي بدون موسيقى',
    badge: 'بدون موسيقى',
    letter: 'ع',
    estimatedCount: 41,
    identifiers: ['mahdawi'],
    accent: 'primary',
  },
  {
    id: 'muhammad-almuqit',
    name: 'محمد المقيط',
    country: 'السعودية',
    category: 'vocal',
    description: 'مختارات مؤثرة وهادئة للمنشد محمد المقيط بدون موسيقى',
    badge: 'بدون موسيقى',
    letter: 'م',
    estimatedCount: 44,
    identifiers: ['Muhammad-AlMuqit-nasheed'],
    accent: 'gold',
  },
  {
    id: 'emad-rami',
    name: 'عماد رامي',
    country: 'سوريا',
    category: 'classic',
    description: 'أجمل أناشيد ومدائح المنشد عماد رامي (أبتاه وغيرها)',
    letter: 'ع',
    estimatedCount: 13,
    identifiers: ['anasheed_001'],
    accent: 'primary',
  },
  {
    id: 'omar-aldhiyan',
    name: 'عمر الضحيان',
    country: 'السعودية',
    category: 'classic',
    description: 'ألبوم وجدان ومختارات المنشد عمر الضحيان',
    letter: 'ع',
    estimatedCount: 6,
    identifiers: ['Album_Wijdan_Omar_Dahyan_uP_bY_mUSLEm'],
    accent: 'primary',
  },
  {
    id: 'ibrahim-alsaeed',
    name: 'إبراهيم السعيد',
    country: 'الكويت',
    category: 'classic',
    description: 'ألبوم أشرقي ومختارات المنشد إبراهيم السعيد',
    letter: 'إ',
    estimatedCount: 11,
    identifiers: ['Album_achriki_ibrahimSaeed_up_by_muslem'],
    accent: 'primary',
  },
  {
    id: 'hani-moqbel',
    name: 'هاني مقبل وأبو مهند',
    country: 'السعودية',
    category: 'vocal',
    description: 'ألبوم قال الذي وأناشيد إنشادية متميزة بدون موسيقى',
    letter: 'ه',
    estimatedCount: 9,
    identifiers: ['Album_KALA_ALLADHI_uP_bY_mUSLEm'],
    accent: 'gold',
  },
  {
    id: 'mohamed-tarek',
    name: 'محمد طارق ومحمد يوسف',
    country: 'مصر',
    category: 'classic',
    description: 'ميدليات في حب النبي ﷺ والبردة وأجمل المدائح والصلوات',
    badge: 'مدائح نبوية',
    letter: 'م',
    estimatedCount: 32,
    identifiers: ['y-2mate.com-mohamed-tarek-mohamed-youssef-ft-zia-mohyeddin-burdah-sarsabz-dua'],
    accent: 'gold',
  },
  {
    id: 'mustafa-atef',
    name: 'مصطفى عاطف',
    country: 'مصر',
    category: 'classic',
    description: 'أنشودة قمر سيدنا النبي ﷺ ومختارات المديح النبوي',
    badge: 'مديح نبوي',
    letter: 'م',
    estimatedCount: 1,
    identifiers: ['cleverman66_ymail_20141029'],
    accent: 'gold',
  },
  {
    id: 'mohamed-alazzawi',
    name: 'محمد العزاوي',
    country: 'العراق',
    category: 'classic',
    description: 'ألبومات وأناشيد محمد العزاوي التربوية والإيمانية',
    letter: 'م',
    estimatedCount: 16,
    identifiers: ['Anasheed_MohamedElazawy'],
    accent: 'primary',
  },
  {
    id: 'samir-albashiri',
    name: 'سمير البشيري',
    country: 'السعودية',
    category: 'classic',
    description: 'مختارات من روائع المنشد سمير البشيري',
    letter: 'س',
    estimatedCount: 20,
    identifiers: ['sslamweb.blogspot.com_201307'],
    accent: 'primary',
  },
  {
    id: 'mohammed-alhussain',
    name: 'محمد الحسيان',
    country: 'الكويت',
    category: 'classic',
    description: 'أنشودة مولاي صلِّ وسلِّم دائمًا أبدًا',
    letter: 'م',
    estimatedCount: 1,
    identifiers: ['nasheed_mohammed_zakaria'],
    accent: 'primary',
  },
  {
    id: 'mohamed-obaid',
    name: 'محمد عبيد',
    country: 'الكويت',
    category: 'classic',
    description: 'مختارات مؤثرة للمنشد محمد عبيد',
    letter: 'م',
    estimatedCount: 6,
    identifiers: ['Anasheed_MohamedAbed'],
    accent: 'primary',
  },
  {
    id: 'mansoor-alsalmi',
    name: 'منصور السالمي',
    country: 'السعودية',
    category: 'vocal',
    description: 'أناشيد صوتية مؤثرة بصوت الشيخ منصور السالمي',
    badge: 'بدون موسيقى',
    letter: 'م',
    estimatedCount: 1,
    identifiers: ['mansooooor_20161024'],
    accent: 'gold',
  },
  {
    id: 'yasser-abu-ammar',
    name: 'ياسر أبو عمار',
    country: 'فلسطين',
    category: 'vocal',
    description: 'أنشودة سألت الله ومختارات هادفة',
    letter: 'ي',
    estimatedCount: 1,
    identifiers: ['saalt-lah'],
    accent: 'primary',
  },
  {
    id: 'abdul-fattah-awinat',
    name: 'عبد الفتاح عوينات',
    country: 'الأردن / فلسطين',
    category: 'classic',
    description: 'أنشودة طلة نسر للمنشد عبد الفتاح عوينات',
    letter: 'ع',
    estimatedCount: 1,
    identifiers: ['Tltnsr'],
    accent: 'primary',
  },
  {
    id: 'maan-barghouth',
    name: 'معن برغوث',
    country: 'الأردن',
    category: 'vocal',
    description: 'وكن راضيًا ومختارات إسلامية هادفة',
    letter: 'م',
    estimatedCount: 3,
    identifiers: ['waconradyan'],
    accent: 'gold',
  },
  {
    id: 'nasser-alsaeed',
    name: 'ناصر السعيد',
    country: 'السعودية',
    category: 'vocal',
    description: 'مختارات المنشد ناصر السعيد',
    letter: 'ن',
    estimatedCount: 1,
    identifiers: ['bdabd8d0394d4dfb0211cd03254c552b'],
    accent: 'primary',
  },
  {
    id: 'naqshabandi',
    name: 'الشيخ سيد النقشبندي',
    country: 'مصر',
    category: 'ibtihalat',
    description: 'ابتهالات وتواشيح خالدة (مولاي إني ببابك، قبضة الله، يا رب)',
    badge: 'ابتهالات',
    letter: 'ن',
    estimatedCount: 17,
    identifiers: ['20240309_20240309_1714', 'Sheikh-Sayed-Al-Naqshbandi-Ibtihalat'],
    accent: 'gold',
  },
  {
    id: 'tobar',
    name: 'الشيخ نصر الدين طوبار',
    country: 'مصر',
    category: 'ibtihalat',
    description: 'مكتبة ضخمة من ابتهالات وأدعية الفجر والمدائح النادرة',
    badge: 'ابتهالات',
    letter: 'ط',
    estimatedCount: 163,
    identifiers: ['07._20210119'],
    accent: 'gold',
  },
  {
    id: 'taha-fashni',
    name: 'الشيخ طه الفشني',
    country: 'مصر',
    category: 'ibtihalat',
    description: 'تواشيح وابتهالات الشيخ طه الفشني التراثية النادرة',
    badge: 'تراث أصيل',
    letter: 'ف',
    estimatedCount: 56,
    identifiers: ['Sheikh-Taha-Al-Fashni-Ibtihalat'],
    accent: 'primary',
  },
  {
    id: 'mohamed-imran',
    name: 'الشيخ محمد عمران',
    country: 'مصر',
    category: 'ibtihalat',
    description: 'ابتهالات خاشعة في الأسحار والمناجاة',
    badge: 'ابتهالات',
    letter: 'ع',
    estimatedCount: 8,
    identifiers: ['20230916_20230916_0318'],
    accent: 'gold',
  },
  {
    id: 'yassin-tohamy',
    name: 'الشيخ ياسين التهامي',
    country: 'مصر',
    category: 'ibtihalat',
    description: 'مكتبة حفلات وإنشاد الشيخ ياسين التهامي',
    badge: 'إنشاد ديني',
    letter: 'ت',
    estimatedCount: 72,
    identifiers: ['SheikhYassinTohami'],
    accent: 'primary',
  },
  {
    id: 'tawasheeh-70s',
    name: 'تواشيح وابتهالات السبعينات والثمانينات',
    country: 'التراث المصري',
    category: 'ibtihalat',
    description: 'تسجيلات نادرة لكبار المبتهلين والمنشدين العرب',
    badge: 'نوادر',
    letter: 'ت',
    estimatedCount: 80,
    identifiers: ['2071215'],
    accent: 'gold',
  },
  {
    id: 'ibtihalat-masters',
    name: 'منوعات كبار المبتهلين',
    country: 'التراث الإسلامي',
    category: 'ibtihalat',
    description: 'نوادر الابتهالات والتواشيح لكبار أعلام الإنشاد الديني',
    badge: 'نوادر',
    letter: 'ك',
    estimatedCount: 45,
    identifiers: ['Ebtihalet_uP_bY_mUSLEm'],
    accent: 'gold',
  },
];

export const CATEGORY_LABELS: Record<NasheedCategory, string> = {
  all: 'الكل',
  latest: 'جديد الآن',
  vocal: 'بدون موسيقى',
  classic: 'أناشيد عربية',
  ibtihalat: 'ابتهالات وتواشيح',
  offline: 'المحفوظة بدون نت',
  favorites: 'المفضلة',
};

/**
 * Dictionary converting common transliterated/English names of Arabic nasheeds into clean Arabic.
 */
const ARABIC_TITLE_DICTIONARY: Array<[RegExp, string]> = [
  [/agheb|aghieb/i, 'أغيب'],
  [/aba\s*el\s*anbiaa|aba\s*al\s*anbiya/i, 'أبا الأنبياء'],
  [/ala\s*bi\s*dhikrika|ala\s*be\s*zekrek/i, 'ألا بذكرك تطمئن القلوب'],
  [/alahum\s*massali|allahumma\s*salli|salli\s*ala/i, 'اللهم صلِّ وسلم على نبينا محمد'],
  [/al\s*muallim|el\s*moalem/i, 'المعلم'],
  [/hasbi\s*rabbi/i, 'حسبي ربي جل الله'],
  [/mawlaya|mawlay|molay/i, 'مولاي'],
  [/insha\s*allah|in\s*sha\s*allah/i, 'إن شاء الله'],
  [/ya\s*nabi\s*salam|ya\s*nabi/i, 'يا نبي سلام عليك'],
  [/assalamu\s*alayka|as\s*salamu\s*alayka/i, 'السلام عليك يا رسول الله'],
  [/baraka\s*allahu/i, 'بارك الله لكما'],
  [/radhitu\s*billahi|raditu\s*billahi/i, 'رضيت بالله ربًا'],
  [/kun\s*ant/i, 'كن أنت'],
  [/edhak|edhek/i, 'اضحك'],
  [/lughat\s*al\s*aalam/i, 'لغات العالم'],
  [/['’`]?ain\b/i, 'عين'],
  [/adnani/i, 'عدناني'],
  [/tabassam/i, 'تبسّم'],
  [/subhanaka\s*rabbi/i, 'سبحانك ربي'],
  [/almodlegon|al\s*modlegon/i, 'المدلجون'],
  [/ana\s*moslem|ana\s*muslim/i, 'أنا مسلم'],
  [/tala\s*al\s*badru|talaa\s*al\s*badru/i, 'طلع البدر علينا'],
  [/qamar\b|qamarun/i, 'قمر سيدنا النبي'],
  [/abatah/i, 'أبتاه'],
  [/tltnsr/i, 'طلة نسر'],
  [/saalt\s*lah/i, 'سألت الله'],
  [/3am\s*alfara7|aam\s*al\s*farah/i, 'عام الفرح'],
  [/aya\s*hozn\s*nafs/i, 'أيا حزن نفس'],
  [/bika\s*nahtady/i, 'بك نهتدي'],
  [/burdah/i, 'البردة الشريفة'],
  [/ya\s*rasool|ya\s*rasul/i, 'يا رسول الله'],
  [/ya\s*allah|ya\s*rab/i, 'يا رب'],
  [/subhan\s*allah/i, 'سبحان الله'],
  [/alhamdulillah|al\s*hamdu\s*lillah/i, 'الحمد لله'],
  [/allahu\s*akbar/i, 'الله أكبر'],
  [/ramadan/i, 'رمضان'],
  [/eid\s*song|eid\s*mubarak/i, 'أنشودة العيد'],
  [/asma\s*allah/i, 'أسماء الله الحسنى'],
  [/tawba|tawbah/i, 'توبة'],
  [/fartaqi/i, 'فارتقِ'],
  [/hijabi/i, 'حجابي'],
  [/al\s*qudso|quds/i, 'القدس تنادينا'],
  [/ya\s*ummi|ommi/i, 'يا أمي'],
  [/ummi\b|omy\b/i, 'أمي'],
  [/yusuf|yousuf/i, 'يوسف'],
  [/rafiq\s*al\s*darb|rafeeq/i, 'رفيق الدرب'],
  [/farshe\s*al\s*turab|farshy/i, 'فرشي التراب'],
  [/mustafa/i, 'المصطفى ﷺ'],
  [/madinah|madina/i, 'المدينة المنورة'],
  [/makkah|mecca/i, 'مكة المكرمة'],
  [/ghoraba|ghuraba/i, 'غرباء'],
  [/shafee|shafi/i, 'الشفيع ﷺ'],
  [/habibi\s*ya\s*rasool|habiballah/i, 'حبيب الله'],
  [/ila\s*salati/i, 'إلا صلاتي'],
  [/la\s*ilaha\s*illa\s*allah/i, 'لا إله إلا الله'],
  [/astaghfirullah/i, 'أستغفر الله'],
  [/rahman|ar\s*rahman/i, 'الرحمن'],
  [/dawman|daiman/i, 'دائمًا أبدًا'],
  [/tasbeeh/i, 'تسبيح'],
  [/bismillah/i, 'بسم الله'],
  [/salawat|sholawat/i, 'صلوات على النبي ﷺ'],
  [/dua\b|doaa/i, 'دعاء وابتهال'],
  [/nasheed\s*muhammad\s*al\s*muqit|minutes\s*of\s*muhammad\s*al\s*muqit/i, 'مختارات محمد المقيط'],
  [/7asass|hassas/i, 'حساس'],
  [/lee\s*ad\s*dnya|li\s*ad\s*dunya/i, 'لي الدنيا'],
  [/alsenat\s*ala7wal/i, 'ألسنة الأحوال'],
  [/tubar/i, 'ابتهال الشيخ نصر الدين طوبار'],
  [/noor\s*ala\s*noor/i, 'نور على نور'],
  [/ya\s*ilahi|ya\s*elahi/i, 'يا إلهي'],
  [/maly\s*siwak|mali\s*siwak/i, 'مالي سواك'],
  [/zain\s*al\s*anbiya/i, 'زين الأنبياء'],
  [/khair\s*al\s*bariya/i, 'خير البرية'],
  [/ya\s*tayba|tayba/i, 'يا طيبة'],
  [/madad/i, 'مدد يا رب'],
  [/muhammad\s*nabina/i, 'محمد نبينا'],
  [/sallu\s*alayh/i, 'صلوا عليه'],
  [/fataat\s*al\s*khair/i, 'فتاة الخير'],
  [/ya\s*qalbi/i, 'يا قلبي'],
  [/wa\s*nahna|wa\s*kun\s*radiyan/i, 'وكن راضيًا'],
  [/layl|lail/i, 'ليل'],
  [/fajr/i, 'فجر'],
  [/najat/i, 'مناجاة'],
];

/**
 * Clearly non-Arabic foreign song titles to hide from the Arabic-only Nasheeds section.
 */
const FOREIGN_ONLY_PATTERNS: RegExp[] = [
  /open your eyes/i,
  /forgive me/i,
  /number one for me/i,
  /thank you allah/i,
  /the chosen one/i,
  /hold my hand/i,
  /palestine will be free/i,
  /one big family/i,
  /always be there/i,
  /awaken\b/i,
  /little girl/i,
  /i love you so/i,
  /guide me all the way/i,
  /so soon/i,
  /paradise\b/i,
  /my little girl/i,
  /love will prevail/i,
  /freedom\b/i,
  /peace be upon you/i,
  /you called me/i,
  /make a prayer/i,
  /try not to cry/i,
  /my mother\b/i,
  /mother\b/i,
  /supplication\b/i,
  /you came to me/i,
  /i believe\b/i,
  /all day all night/i,
  /by my side/i,
  /good day/i,
  /live it up/i,
  /close to you/i,
  /one day\b/i,
  /a is for allah/i,
];

function getNasheedsApiBase(): string {
  try {
    return ((import.meta.env.VITE_MEDIA_API_BASE as string | undefined) || '')
      .trim()
      .replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function canQueryNasheedsApi(): boolean {
  if (getNasheedsApiBase()) return true;
  if (typeof window === 'undefined') return false;
  const { protocol, hostname, port } = window.location;
  if (protocol !== 'http:' && protocol !== 'https:') return false;
  if (/\.github\.io$/i.test(hostname)) return false;
  if (hostname === 'localhost' && port === '') return false;
  return true;
}

async function fetchWithTimeout(
  url: string,
  callerSignal?: AbortSignal,
  timeoutMs = 15000,
  init: RequestInit = {}
): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  if (!controller) {
    return fetch(url, callerSignal ? { ...init, signal: callerSignal } : init);
  }
  const onAbort = () => controller.abort();
  if (callerSignal?.aborted) {
    controller.abort();
  } else if (callerSignal) {
    callerSignal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onAbort);
  }
}

function hasArabicChars(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

function hasCorruptedEncoding(text: string): boolean {
  return text.includes('\uFFFD') || /[_àèéêëìíîïðñòóôõö÷øùúûüýþÿ]{2,}/i.test(text);
}

const POETIC_IBTIHAL_TITLES: readonly string[] = [
  'مناجاة إيمانية',
  'نفحات روحانية',
  'دعاء الخاشعين',
  'في رحاب الفجر',
  'ابتهال السكينة',
  'رحمات الرحمن',
  'نور الهداية',
  'أنس القلوب',
  'تضرع المحبين',
  'طيب المديح النبوي',
  'شوق المدينة المنورة',
  'إشراقة الدعاء',
  'فيض الرحمة',
  'ذكر الذاكرين',
  'هدوء الأسحار',
  'نسائم الطاعة',
  'بشائر الرجاء',
  'نداء الإيمان',
];

const POETIC_NASHEED_TITLES: readonly string[] = [
  'طيب المعاني',
  'نور على الدرب',
  'نسائم الإيمان',
  'أنس الروح',
  'في رحاب الذكر',
  'شوق المحبين',
  'سكينة القلوب',
  'إشراقة الأمل',
  'همسات روحانية',
  'درب الصالحين',
  'رحاب الطمأنينة',
  'عطر السيرة',
  'مديح الحبيب',
  'ضياء الفجر',
  'نفحة هداية',
  'بوح إيماني',
  'سكون الليل',
  'معارج القرب',
];

function stripStandaloneTrackNumbers(text: string): string {
  return text
    .replace(/^[\d٠-٩]{1,4}[\s._\-–|•:]+/, '')
    .replace(/[\s._\-–|•:]+[\d٠-٩]{1,4}$/, '')
    .replace(/\b[\d٠-٩]{1,4}\b/g, ' ')
    .replace(/\s*[-–|]+\s*$/g, '')
    .replace(/^\s*[-–|]+\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function parseDurationSec(raw?: string | number): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) return Math.round(raw);
  const s = String(raw).trim();
  if (!s) return undefined;
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    return n > 0 ? Math.round(n) : undefined;
  }
  const parts = s.split(':').map((p) => Number(p));
  if (parts.some((p) => !Number.isFinite(p))) return undefined;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return undefined;
}

/**
 * Produces a clean Arabic-only title. Returns null if the track is clearly a non-Arabic foreign song.
 */
export function resolveArabicTrackTitle(
  rawName: string,
  rawMetaTitle: string | undefined,
  artistName: string,
  category: MunshidCollection['category'],
  index: number
): string | null {
  const decodeSafe = (s: string) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s;
    }
  };

  const candidates = [rawMetaTitle || '', rawName]
    .map((s) => decodeSafe(s).trim())
    .filter(Boolean);

  for (const c of candidates) {
    // Only filter out clearly foreign-only titles when the candidate has no Arabic characters
    if (!hasArabicChars(c) && FOREIGN_ONLY_PATTERNS.some((re) => re.test(c))) {
      return null;
    }
  }

  // Prefer clean Arabic metadata/filename text first
  for (const c of candidates) {
    const cleaned = c
      .replace(/\.(mp3|m4a|ogg|wav)$/i, '')
      .replace(/y2mate\.com\s*[-_–]?\s*/gi, '')
      .replace(/\byoutube\b/gi, '')
      .replace(/\(.*?\)|\[.*?\]/g, ' ')
      .replace(/www\.[a-z0-9.-]+\.[a-z]{2,}/gi, '')
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^\d+[\s._-]+/, '')
      .replace(/[-–]+\s*$/, '')
      .trim();

    if (cleaned && hasArabicChars(cleaned) && !hasCorruptedEncoding(cleaned)) {
      // Strip stray English words and standalone track numbers if Arabic is already dominant
      const stripped = stripStandaloneTrackNumbers(
        cleaned.replace(/[A-Za-z0-9]{2,}/g, ' ')
      );
      if (stripped.length >= 2 && hasArabicChars(stripped)) return stripped;
      const noNums = stripStandaloneTrackNumbers(cleaned);
      if (noNums.length >= 2 && hasArabicChars(noNums)) return noNums;
      return cleaned;
    }
  }

  // Try transliteration dictionary
  const joined = candidates.join(' ').replace(/[_.-]+/g, ' ');
  for (const [pattern, arabicTitle] of ARABIC_TITLE_DICTIONARY) {
    if (pattern.test(joined)) {
      return arabicTitle;
    }
  }

  // Pure numeric / empty placeholder filenames from Arabic-only munshid collections get poetic Arabic names (zero numbers)
  const pool = category === 'ibtihalat' ? POETIC_IBTIHAL_TITLES : POETIC_NASHEED_TITLES;
  const poeticBase = pool[Math.abs(index) % pool.length];
  const shortName = artistName.replace(/\(.*?\)/g, '').trim();
  const baseStripped = decodeSafe(rawName)
    .replace(/\.(mp3|m4a|ogg|wav)$/i, '')
    .replace(/[-_\s]+/g, '')
    .trim();

  if (!baseStripped || /^[\d٠-٩]+$/.test(baseStripped) || hasCorruptedEncoding(rawName)) {
    return `${poeticBase} — ${shortName}`;
  }

  // Mixed artist with unknown English-only title -> drop so no foreign songs appear
  if (
    /ماهر زين|سامي يوسف|مسعود كرتس/.test(artistName) &&
    !hasArabicChars(joined)
  ) {
    return null;
  }

  // For strictly Arabic munshids whose archive uses messy Latin filenames -> poetic Arabic title with no digits
  const altBase = pool[(Math.abs(index) + 5) % pool.length];
  return `${altBase} — ${shortName}`;
}

export function buildArchiveDownloadUrl(identifier: string, fileName: string): string {
  const encodedPath = fileName
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${encodedPath}`;
}

interface ArchiveFileEntry {
  name?: string;
  title?: string;
  length?: string | number;
  size?: string | number;
}

interface CachedTracksPayload {
  savedAt: number;
  tracks: NasheedTrack[];
}

function readCachedTracks(cacheId: string): NasheedTrack[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${TRACKS_CACHE_PREFIX}${cacheId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedTracksPayload;
    if (!parsed || !Array.isArray(parsed.tracks) || parsed.tracks.length === 0) return null;
    if (Date.now() - (parsed.savedAt || 0) > CACHE_TTL_MS) return null;
    return parsed.tracks;
  } catch {
    return null;
  }
}

function writeCachedTracks(cacheId: string, tracks: NasheedTrack[]): void {
  if (typeof window === 'undefined' || tracks.length === 0) return;
  try {
    const payload: CachedTracksPayload = { savedAt: Date.now(), tracks: tracks.slice(0, 450) };
    window.localStorage.setItem(`${TRACKS_CACHE_PREFIX}${cacheId}`, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

async function fetchArchiveIdentifierTracks(
  identifier: string,
  artist: string,
  munshidId: string,
  category: MunshidCollection['category'],
  signal?: AbortSignal
): Promise<NasheedTrack[]> {
  const res = await fetchWithTimeout(
    `https://archive.org/metadata/${encodeURIComponent(identifier)}`,
    signal,
    15000
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as {
    metadata?: { title?: string };
    files?: ArchiveFileEntry[];
  };
  const albumTitle = typeof data?.metadata?.title === 'string' ? data.metadata.title : undefined;
  const files = Array.isArray(data?.files) ? data.files : [];

  const mp3Files = files.filter((f) => {
    const name = String(f.name || '').trim();
    if (!name.toLowerCase().endsWith('.mp3')) return false;
    if (name.startsWith('__') || name.includes('_vbr.mp3')) return false;
    return true;
  });

  const tracks: NasheedTrack[] = [];
  mp3Files.forEach((f, idx) => {
    const name = String(f.name || '');
    const arabicTitle = resolveArabicTrackTitle(name, f.title, artist, category, idx);
    if (!arabicTitle) return; // filter out non-Arabic foreign tracks
    const url = buildArchiveDownloadUrl(identifier, name);
    const sizeNum = Number(f.size || 0);
    tracks.push({
      id: `${identifier}::${idx}::${name}`,
      title: arabicTitle,
      artist: artist.replace(/\(.*?\)/g, '').trim(),
      munshidId,
      identifier,
      url,
      durationSec: parseDurationSec(f.length),
      sizeBytes: Number.isFinite(sizeNum) && sizeNum > 0 ? sizeNum : undefined,
      category,
      albumTitle,
    });
  });

  return tracks;
}

export async function fetchMunshidTracks(
  munshid: MunshidCollection,
  options: { force?: boolean; signal?: AbortSignal } = {}
): Promise<{ tracks: NasheedTrack[]; fromCache: boolean }> {
  if (!options.force) {
    const cached = readCachedTracks(munshid.id);
    if (cached && cached.length > 0) {
      return { tracks: cached, fromCache: true };
    }
  }

  const all: NasheedTrack[] = [];
  const seen = new Set<string>();

  const settled = await Promise.allSettled(
    munshid.identifiers.map((ident) =>
      fetchArchiveIdentifierTracks(
        ident,
        munshid.name,
        munshid.id,
        munshid.category,
        options.signal
      )
    )
  );

  for (let i = 0; i < settled.length; i++) {
    const r = settled[i];
    if (r.status === 'fulfilled') {
      for (const t of r.value) {
        const durBucket = t.durationSec ? Math.round(t.durationSec / 5) : t.url.split('/').pop() || '';
        const dedupKey = `${t.title.toLowerCase().replace(/\s+/g, '')}|${durBucket}`;
        if (!seen.has(dedupKey)) {
          seen.add(dedupKey);
          all.push(t);
        }
      }
    } else if (!options.signal?.aborted) {
      console.warn('[nasheedsApi] identifier failed:', munshid.identifiers[i], r.reason);
    }
  }

  if (options.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  if (all.length === 0) {
    const fallback = readCachedTracks(munshid.id);
    if (fallback && fallback.length > 0) {
      return { tracks: fallback, fromCache: true };
    }
    throw new Error('لم يتم العثور على أناشيد عربية متاحة الآن لهذا المنشد.');
  }

  writeCachedTracks(munshid.id, all);
  return { tracks: all, fromCache: false };
}

export async function fetchCustomArchiveCollection(
  identifier: string,
  title: string,
  creator?: string,
  signal?: AbortSignal
): Promise<NasheedTrack[]> {
  const cached = readCachedTracks(`ext_${identifier}`);
  if (cached && cached.length > 0) return cached;
  const tracks = await fetchArchiveIdentifierTracks(
    identifier,
    creator || title,
    `ext_${identifier}`,
    'classic',
    signal
  );
  if (tracks.length > 0) {
    writeCachedTracks(`ext_${identifier}`, tracks);
  }
  return tracks;
}

/**
 * Live deep search across archive.org specifically for Arabic Islamic nasheeds and ibtihalat.
 */
export async function searchArchiveNasheeds(
  rawQuery: string,
  signal?: AbortSignal
): Promise<OnlineNasheedCollectionResult[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];
  const safe = q.replace(/["'()]/g, ' ').trim();
  const query = `mediatype:audio AND (${safe}) AND (اناشيد OR نشيد OR ابتهالات OR تواشيح OR مديح OR انشاد)`;
  const params = new URLSearchParams();
  params.set('q', query);
  params.append('fl[]', 'identifier');
  params.append('fl[]', 'title');
  params.append('fl[]', 'creator');
  params.append('fl[]', 'downloads');
  params.append('sort[]', 'downloads desc');
  params.set('rows', '18');
  params.set('output', 'json');

  const res = await fetchWithTimeout(
    `https://archive.org/advancedsearch.php?${params.toString()}`,
    signal,
    15000
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as {
    response?: {
      docs?: Array<{
        identifier?: string;
        title?: string;
        creator?: string | string[];
        downloads?: number;
      }>;
    };
  };
  const docs = data?.response?.docs || [];
  return docs
    .filter((d) => Boolean(d.identifier && d.title && hasArabicChars(String(d.title))))
    .map((d) => ({
      identifier: String(d.identifier),
      title: String(d.title),
      creator: Array.isArray(d.creator) ? d.creator[0] : d.creator,
      downloads: Number(d.downloads || 0),
    }));
}

/**
 * Fetches latest official YouTube releases + newest Archive.org Islamic nasheed uploads.
 * Falls back directly to Archive.org (CORS-enabled) when hosted statically without Express.
 */
export async function fetchLatestNasheeds(
  options: { force?: boolean; signal?: AbortSignal } = {}
): Promise<LatestNasheedsResponse> {
  if (canQueryNasheedsApi()) {
    try {
      const base = getNasheedsApiBase();
      const res = await fetchWithTimeout(
        `${base}/api/nasheeds/latest${options.force ? '?force=1' : ''}`,
        options.signal,
        14000,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const ctype = (res.headers.get('content-type') || '').toLowerCase();
        if (ctype.includes('application/json')) {
          const data = (await res.json()) as Partial<LatestNasheedsResponse>;
          return {
            youtubeLatest: Array.isArray(data.youtubeLatest) ? data.youtubeLatest : [],
            archiveLatest: Array.isArray(data.archiveLatest) ? data.archiveLatest : [],
            archiveTotal: Number(data.archiveTotal || 0),
            syncedAt: typeof data.syncedAt === 'string' ? data.syncedAt : new Date().toISOString(),
            totalChannels: Number(data.totalChannels || 12),
            source: 'server',
          };
        }
      }
    } catch (err) {
      console.warn('[nasheedsApi] /api/nasheeds/latest failed, falling back:', err);
    }
  }

  const params = new URLSearchParams();
  params.set('q', 'mediatype:audio AND (اناشيد OR أناشيد OR نشيد OR ابتهالات OR مديح)');
  params.append('fl[]', 'identifier');
  params.append('fl[]', 'title');
  params.append('fl[]', 'creator');
  params.append('fl[]', 'downloads');
  params.append('fl[]', 'addeddate');
  params.append('sort[]', 'addeddate desc');
  params.set('rows', '20');
  params.set('output', 'json');

  const archRes = await fetchWithTimeout(
    `https://archive.org/advancedsearch.php?${params.toString()}`,
    options.signal,
    12000
  );
  if (!archRes.ok) throw new Error(`HTTP ${archRes.status}`);
  const data = (await archRes.json()) as {
    response?: {
      numFound?: number;
      docs?: Array<{
        identifier?: string;
        title?: string;
        creator?: string | string[];
        downloads?: number;
        addeddate?: string;
      }>;
    };
  };
  const archiveLatest = (data?.response?.docs || [])
    .filter((d) => Boolean(d.identifier && d.title))
    .map((d) => ({
      identifier: String(d.identifier),
      title: String(d.title),
      creator: Array.isArray(d.creator) ? d.creator[0] : d.creator,
      downloads: Number(d.downloads || 0),
      addedDate: d.addeddate,
    }));

  return {
    youtubeLatest: [],
    archiveLatest,
    archiveTotal: Number(data?.response?.numFound || archiveLatest.length),
    syncedAt: new Date().toISOString(),
    totalChannels: 12,
    source: 'fallback',
  };
}

/**
 * Searches YouTube (newest & millions of releases), Internet Archive (full downloadable MP3s),
 * and iTunes (instant studio preview audio) simultaneously.
 */
export async function searchAllLiveNasheeds(
  rawQuery: string,
  options: { sort?: 'popular' | 'new'; signal?: AbortSignal } = {}
): Promise<LiveSearchNasheedsResponse> {
  const q = rawQuery.trim();
  const sort = options.sort === 'new' ? 'new' : 'popular';
  if (q.length < 2) {
    return {
      query: q,
      youtube: [],
      archive: [],
      archiveTotal: 0,
      itunes: [],
      searchedAt: new Date().toISOString(),
      source: 'server',
    };
  }

  if (canQueryNasheedsApi()) {
    try {
      const base = getNasheedsApiBase();
      const res = await fetchWithTimeout(
        `${base}/api/nasheeds/search?q=${encodeURIComponent(q)}&sort=${sort}`,
        options.signal,
        15000,
        { headers: { Accept: 'application/json' } }
      );
      if (res.ok) {
        const ctype = (res.headers.get('content-type') || '').toLowerCase();
        if (ctype.includes('application/json')) {
          const data = (await res.json()) as Partial<LiveSearchNasheedsResponse>;
          return {
            query: q,
            youtube: Array.isArray(data.youtube) ? data.youtube : [],
            archive: Array.isArray(data.archive) ? data.archive : [],
            archiveTotal: Number(data.archiveTotal || 0),
            itunes: Array.isArray(data.itunes) ? data.itunes : [],
            searchedAt: typeof data.searchedAt === 'string' ? data.searchedAt : new Date().toISOString(),
            source: 'server',
          };
        }
      }
    } catch (err) {
      console.warn('[nasheedsApi] /api/nasheeds/search failed, falling back:', err);
    }
  }

  const [archRes, itunesRes] = await Promise.allSettled([
    searchArchiveNasheeds(q, options.signal),
    fetchWithTimeout(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&limit=16`,
      options.signal,
      10000
    ).then(async (r) => {
      if (!r.ok) return [] as LiveItunesNasheed[];
      const json = (await r.json()) as {
        results?: Array<{
          trackId?: number;
          trackName?: string;
          artistName?: string;
          collectionName?: string;
          previewUrl?: string;
          artworkUrl100?: string;
          releaseDate?: string;
          trackTimeMillis?: number;
        }>;
      };
      return (json.results || [])
        .filter((x) => Boolean(x.trackId && x.previewUrl && /^https:\/\//i.test(x.previewUrl)))
        .map((x) => ({
          trackId: Number(x.trackId),
          title: String(x.trackName || ''),
          artist: String(x.artistName || ''),
          album: String(x.collectionName || ''),
          previewUrl: String(x.previewUrl),
          artworkUrl: x.artworkUrl100 && /^https:\/\//i.test(x.artworkUrl100) ? x.artworkUrl100 : '',
          releaseDate: x.releaseDate,
          durationSec: typeof x.trackTimeMillis === 'number' ? Math.round(x.trackTimeMillis / 1000) : undefined,
        }));
    }),
  ]);

  const archive = archRes.status === 'fulfilled' ? archRes.value : [];
  const itunes = itunesRes.status === 'fulfilled' ? itunesRes.value : [];

  return {
    query: q,
    youtube: [],
    archive,
    archiveTotal: archive.length,
    itunes,
    searchedAt: new Date().toISOString(),
    source: 'fallback',
  };
}

export function loadFavoriteMunshidIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavoriteMunshidIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function loadNasheedHistory(): NasheedHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export function recordNasheedHistory(entry: NasheedHistoryEntry): NasheedHistoryEntry[] {
  const prev = loadNasheedHistory().filter((h) => h.url !== entry.url);
  const next = [entry, ...prev].slice(0, 12);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}
