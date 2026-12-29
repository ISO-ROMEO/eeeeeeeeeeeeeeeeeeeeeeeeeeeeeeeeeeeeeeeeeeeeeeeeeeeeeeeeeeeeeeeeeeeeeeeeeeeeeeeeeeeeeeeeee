# سجل المراجعة والإصلاح والتطوير الشامل (REVIEW_LOG)

- تاريخ الجرد الأولي (المرحلة 0): 2026-12-29
- إجمالي الملفات (باستثناء `.aistudio/` و`node_modules/` و`dist/` و`.git/`): **659**
- إجمالي السطور النصية: **101,394**
- إجمالي حجم المصدر على القرص: **41.41 MB**
- حجم مجلد البناء `dist/` الحالي: **34.64 MB** (475 ملفاً)
- الأجهزة الخمسة المعتمدة (من `public/assets/images/gallery/manifest.json`): **Android، iOS، Tablet، Desktop (Windows/Linux)، macOS** + فحص عرض 320px / 375px / 412px / 768px / 1280px+
- الأدوار الثلاثة: **المستخدم (guest/user)، المالك (owner)، القارئ (reader)**
- **الحالة النهائية (مكتملة 100%):** **663** ملفاً — رُوجع: **469** | أُصلح: **174** | حُذف: **20** | لم يُراجع: **0**
- **ملفات خارج السجل في المشروع:** **0**

## جدول الحالات

| # | المسار | السطور | الحجم (بايت) | الوظيفة | الحالة | ملاحظات |
|---|---|---|---|---|---|---|
| 1 | `.env.example` | 11 | 227 | نموذج متغيرات البيئة | رُوجع | الدفعة 21: يغطي جميع متغيرات البيئة المستخدمة دون أسرار ✅ |
| 2 | `.github/CODEOWNERS` | 2 | 14 | قالب/إعداد GitHub | رُوجع | الدفعة 20: سليم تقنياً — ملاحظة للمالك: الحساب المذكور `@castrachat`، يُرجى التأكد من مطابقته لحساب GitHub الحالي |
| 3 | `.github/dependabot.yml` | 21 | 402 | قالب/إعداد GitHub | رُوجع | الدفعة 20: سليم — تحديثات شهرية مجمّعة لـ npm وgithub-actions |
| 4 | `.github/ISSUE_TEMPLATE/bug_report.md` | 13 | 315 | قالب/إعداد GitHub | رُوجع | الدفعة 20: سليم — قالب إبلاغ عربي واضح |
| 5 | `.github/ISSUE_TEMPLATE/feature_request.md` | 9 | 179 | قالب/إعداد GitHub | رُوجع | الدفعة 20: سليم — قالب اقتراح ميزة عربي واضح |
| 6 | `.github/PULL_REQUEST_TEMPLATE.md` | 10 | 318 | قالب/إعداد GitHub | رُوجع | الدفعة 20: سليم — قائمة تحقق مطابقة لسكربتات المشروع |
| 7 | `.github/workflows/android.yml` | 265 | 14122 | سير عمل GitHub Actions للبناء والنشر | أُصلح | الدفعة 20: إضافة `permissions: contents: read` بأقل صلاحية + فرض `--proto '=https' --tlsv1.2` على `curl` عند جلب صورة القارئ |
| 8 | `.github/workflows/ci.yml` | 48 | 1117 | سير عمل GitHub Actions للبناء والنشر | أُصلح | الدفعة 20: إضافة `permissions: contents: read` بأقل صلاحية |
| 9 | `.github/workflows/desktop.yml` | 227 | 10784 | سير عمل GitHub Actions للبناء والنشر | أُصلح | الدفعة 20: إضافة `permissions: contents: read` بأقل صلاحية |
| 10 | `.github/workflows/ios.yml` | 166 | 7566 | سير عمل GitHub Actions للبناء والنشر | رُوجع | الدفعة 20: سليم — يحتوي بالفعل على `permissions: contents: read` وتحقق base64 آمن |
| 11 | `.github/workflows/pages.yml` | 80 | 2908 | سير عمل GitHub Actions للبناء والنشر | أُصلح | الدفعة 20: استبدال حقن تعبير GitHub داخل `sed` بمتغيرات `env` واستبدال نصي حرفي عبر Node (`replaceAll`) في `dist` و`dist-portable` |
| 12 | `.github/workflows/release.yml` | 1018 | 44504 | سير عمل GitHub Actions للبناء والنشر | أُصلح | الدفعة 20: فرض `--proto '=https' --tlsv1.2` على `curl` + توحيد `PUBLIC_RELEASES_REPO` ليدعم `vars` ثم `secrets` في جميع مهام النشر الخمس |
| 13 | `.gitignore` | 13 | 120 | استثناءات Git | أُصلح | الدفعة 21: أُضيفت استثناءات `*.local` و`*.keystore` و`*.jks` و`service-account*.json` لمنع رفع المفاتيح المحلية بالخطأ ✅ |
| 14 | `bun.lock` | 1488 | 191413 | ملف قفل المكتبات (bun) | رُوجع | الدفعة 21: JSONC سليم ويطابق `package.json` بنسبة 100% دون فروقات في الحزم ✅ |
| 15 | `capacitor.config.ts` | 39 | 790 | إعداد Capacitor للأندرويد وiOS | رُوجع | يؤكد استخدام @capacitor/splash-screen (تم الإبقاء عليه) |
| 16 | `CONTRIBUTING.md` | 31 | 2791 | توثيق ورخص المشروع | رُوجع | الدفعة 21: جميع الأوامر المذكورة موجودة وتطابق `package.json` ✅ |
| 17 | `firebase-applet-config.json` | 12 | 541 | إعدادات ربط تطبيق Firebase | رُوجع | الدفعة 21: JSON سليم ومطابق لمعرّف المشروع والقاعدة دون تعديل ✅ |
| 18 | `firebase-blueprint.json` | 376 | 18153 | مخطط قاعدة بيانات Firebase | رُوجع | الدفعة 21: JSON سليم (21 كياناً و23 مساراً بلا مراجع معطلة) ✅ |
| 19 | `firestore.rules` | 440 | 29487 | قواعد أمان Firestore وصلاحيات الأدوار | أُصلح | تحديد سقف طول `orphans.storagePath <= 512` و`alignmentJobs.recitationId` بين 1 و128 حرفاً؛ وملاحظة فحص `reels/commentCount` في دفعة المكونات |
| 20 | `index.html` | 86 | 4941 | نقطة دخول HTML وخطوط وSplash مبكر | أُصلح | الدفعة 21: إزالة منع التكبير في `viewport` لتحسين إتاحة الوصول، وتسجيل أخطاء تهيئة السمة بدلاً من `catch` صامت، والتحقق من وجود كل الأيقونات الـ 14 في `public/` ✅ |
| 21 | `LICENSE` | 11 | 630 | توثيق ورخص المشروع | رُوجع | الدفعة 21: نص حقوق الملكية واضح وسليم ✅ |
| 22 | `metadata.json` | 8 | 403 | بيانات التطبيق في AI Studio | رُوجع | الدفعة 21: JSON سليم ويحوي الاسم والوصف والصلاحيات المطلوبة ✅ |
| 23 | `native-config/GoogleService-Info.plist` | 35 | 1148 | إعداد Firebase الأصلي لنظام iOS | رُوجع | الدفعة 21: XML/plist سليم ومطابق لـ `com.isoromeo.faridhussain.reader` والمشروع دون تعديل ✅ |
| 24 | `package.json` | 74 | 2282 | إعدادات الحزمة والسكربتات والمكتبات | أُصلح | حذف المكتبتين غير المستخدمتين: autoprefixer و@firebase/rules-unit-testing |
| 25 | `public/.nojekyll` | 1 | 0 | أصل عام (أيقونة/PWA/إعداد) | رُوجع | الدفعة 23: ملف فارغ مقصود لتعطيل Jekyll على GitHub Pages ✅ |
| 26 | `public/.well-known/apple-app-site-association` | 16 | 369 | ملف التحقق من الروابط العميقة | رُوجع | الدفعة 23: JSON سليم — ملاحظة للمالك: استبدل TEAMID بمعرّف Apple Team الحقيقي لتفعيل روابط iOS العميقة 📱 |
| 27 | `public/.well-known/assetlinks.json` | 11 | 227 | ملف التحقق من الروابط العميقة | رُوجع | الدفعة 23: JSON سليم — ملاحظة للمالك: أضف بصمة SHA-256 لمفتاح التوقيع لتفعيل روابط Android العميقة 📱 |
| 28 | `public/app-icon-512.png` | — | 334126 | أصل عام (أيقونة/PWA/إعداد) | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 29 | `public/apple-touch-icon.png` | — | 50321 | أصل عام (أيقونة/PWA/إعداد) | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 30 | `public/assets/aistudio/Screenshot____________________040d330f.jpg` | — | 384063 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 31 | `public/assets/aistudio/Screenshot_________________Chrome_00e31da4.jpg` | — | 789080 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 32 | `public/assets/aistudio/Screenshot_________________Chrome_02180831.jpg` | — | 444356 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 33 | `public/assets/aistudio/Screenshot_________________Chrome_1bacd78a.jpg` | — | 478963 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 34 | `public/assets/aistudio/Screenshot_________________Chrome_1fc556f2.jpg` | — | 467515 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 35 | `public/assets/aistudio/Screenshot_________________Chrome_3fbd9d20.jpg` | — | 383728 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 36 | `public/assets/aistudio/Screenshot_________________Chrome_7f02fe5c.jpg` | — | 488809 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 37 | `public/assets/aistudio/Screenshot_________________Chrome_a1c8ce23.jpg` | — | 582332 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 38 | `public/assets/aistudio/Screenshot_________________Chrome_b5bbc64f.jpg` | — | 488227 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 39 | `public/assets/aistudio/Screenshot_________________Chrome_db5571b7.jpg` | — | 458571 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 40 | `public/assets/aistudio/Screenshot_________________Chrome_e130c4e0.jpg` | — | 426559 | مرفقات لقطات شاشة مؤقتة (مرشّح للتنظيف) | حُذف | لقطات مرفقات مؤقتة غير مستخدمة في الكود (5.14 MB) |
| 41 | `public/assets/icons/app-icon-dark-192.png` | — | 56071 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 42 | `public/assets/icons/app-icon-dark-512.webp` | — | 28120 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 43 | `public/assets/icons/app-icon-emerald-192.png` | — | 57526 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 44 | `public/assets/icons/app-icon-emerald-512.webp` | — | 27734 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 45 | `public/assets/icons/app-icon-light-192.png` | — | 53603 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 46 | `public/assets/icons/app-icon-light-512.webp` | — | 25800 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 47 | `public/assets/icons/app-icon-oled-192.png` | — | 51421 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 48 | `public/assets/icons/app-icon-oled-512.webp` | — | 28404 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 49 | `public/assets/icons/app-icon-sunset-192.png` | — | 53558 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 50 | `public/assets/icons/app-icon-sunset-512.webp` | — | 26520 | أيقونة ثيم ديناميكية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 51 | `public/assets/images/gallery/devices/android/01-home-emerald.webp` | — | 20702 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 52 | `public/assets/images/gallery/devices/android/02-home-dark.webp` | — | 19896 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 53 | `public/assets/images/gallery/devices/android/03-home-oled.webp` | — | 20234 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 54 | `public/assets/images/gallery/devices/android/04-home-light.webp` | — | 20936 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 55 | `public/assets/images/gallery/devices/android/05-home-sunset.webp` | — | 19798 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 56 | `public/assets/images/gallery/devices/android/06-now-emerald.webp` | — | 19106 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 57 | `public/assets/images/gallery/devices/android/07-now-dark.webp` | — | 19316 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 58 | `public/assets/images/gallery/devices/android/08-quran-emerald.webp` | — | 20908 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 59 | `public/assets/images/gallery/devices/android/09-quran-dark.webp` | — | 20652 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 60 | `public/assets/images/gallery/devices/android/10-reader-76-emerald.webp` | — | 28110 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 61 | `public/assets/images/gallery/devices/android/11-reader-76-dark.webp` | — | 27712 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 62 | `public/assets/images/gallery/devices/android/12-reader-1-light.webp` | — | 23864 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 63 | `public/assets/images/gallery/devices/android/13-reader-18-emerald.webp` | — | 26190 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 64 | `public/assets/images/gallery/devices/android/14-reader-36-oled.webp` | — | 28520 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 65 | `public/assets/images/gallery/devices/android/15-tafsir.webp` | — | 27290 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 66 | `public/assets/images/gallery/devices/android/16-hadith.webp` | — | 29016 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 67 | `public/assets/images/gallery/devices/android/17-books.webp` | — | 27970 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 68 | `public/assets/images/gallery/devices/android/18-reciters.webp` | — | 19584 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 69 | `public/assets/images/gallery/devices/android/19-nasheeds.webp` | — | 25832 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 70 | `public/assets/images/gallery/devices/android/20-islamiyat.webp` | — | 41144 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 71 | `public/assets/images/gallery/devices/android/21-reels.webp` | — | 37374 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 72 | `public/assets/images/gallery/devices/android/22-prayer.webp` | — | 21908 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 73 | `public/assets/images/gallery/devices/android/23-qibla.webp` | — | 21340 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 74 | `public/assets/images/gallery/devices/android/24-azkar.webp` | — | 20028 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 75 | `public/assets/images/gallery/devices/android/25-tasbeeh.webp` | — | 17244 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 76 | `public/assets/images/gallery/devices/desktop/01-home-emerald.webp` | — | 23300 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 77 | `public/assets/images/gallery/devices/desktop/02-home-dark.webp` | — | 22664 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 78 | `public/assets/images/gallery/devices/desktop/03-home-oled.webp` | — | 23150 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 79 | `public/assets/images/gallery/devices/desktop/04-home-light.webp` | — | 23698 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 80 | `public/assets/images/gallery/devices/desktop/05-home-sunset.webp` | — | 23644 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 81 | `public/assets/images/gallery/devices/desktop/06-now-emerald.webp` | — | 10262 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 82 | `public/assets/images/gallery/devices/desktop/07-now-dark.webp` | — | 10514 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 83 | `public/assets/images/gallery/devices/desktop/08-quran-emerald.webp` | — | 15366 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 84 | `public/assets/images/gallery/devices/desktop/09-quran-dark.webp` | — | 14716 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 85 | `public/assets/images/gallery/devices/desktop/10-reader-76-emerald.webp` | — | 21162 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 86 | `public/assets/images/gallery/devices/desktop/11-reader-76-dark.webp` | — | 20854 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 87 | `public/assets/images/gallery/devices/desktop/12-reader-1-light.webp` | — | 21470 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 88 | `public/assets/images/gallery/devices/desktop/13-reader-18-emerald.webp` | — | 19886 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 89 | `public/assets/images/gallery/devices/desktop/14-reader-36-oled.webp` | — | 23162 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 90 | `public/assets/images/gallery/devices/desktop/15-tafsir.webp` | — | 24150 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 91 | `public/assets/images/gallery/devices/desktop/16-hadith.webp` | — | 21762 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 92 | `public/assets/images/gallery/devices/desktop/17-books.webp` | — | 23556 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 93 | `public/assets/images/gallery/devices/desktop/18-reciters.webp` | — | 25750 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 94 | `public/assets/images/gallery/devices/desktop/19-nasheeds.webp` | — | 30498 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 95 | `public/assets/images/gallery/devices/desktop/20-islamiyat.webp` | — | 44444 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 96 | `public/assets/images/gallery/devices/desktop/21-reels.webp` | — | 22772 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 97 | `public/assets/images/gallery/devices/desktop/22-prayer.webp` | — | 14852 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 98 | `public/assets/images/gallery/devices/desktop/23-qibla.webp` | — | 16504 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 99 | `public/assets/images/gallery/devices/desktop/24-azkar.webp` | — | 18636 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 100 | `public/assets/images/gallery/devices/desktop/25-tasbeeh.webp` | — | 13808 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 101 | `public/assets/images/gallery/devices/ios/01-home-emerald.webp` | — | 18738 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 102 | `public/assets/images/gallery/devices/ios/02-home-dark.webp` | — | 17946 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 103 | `public/assets/images/gallery/devices/ios/03-home-oled.webp` | — | 18168 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 104 | `public/assets/images/gallery/devices/ios/04-home-light.webp` | — | 18930 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 105 | `public/assets/images/gallery/devices/ios/05-home-sunset.webp` | — | 17944 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 106 | `public/assets/images/gallery/devices/ios/06-now-emerald.webp` | — | 17528 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 107 | `public/assets/images/gallery/devices/ios/07-now-dark.webp` | — | 17766 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 108 | `public/assets/images/gallery/devices/ios/08-quran-emerald.webp` | — | 19402 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 109 | `public/assets/images/gallery/devices/ios/09-quran-dark.webp` | — | 19546 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 110 | `public/assets/images/gallery/devices/ios/10-reader-76-emerald.webp` | — | 25118 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 111 | `public/assets/images/gallery/devices/ios/11-reader-76-dark.webp` | — | 24722 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 112 | `public/assets/images/gallery/devices/ios/12-reader-1-light.webp` | — | 22376 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 113 | `public/assets/images/gallery/devices/ios/13-reader-18-emerald.webp` | — | 25512 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 114 | `public/assets/images/gallery/devices/ios/14-reader-36-oled.webp` | — | 24726 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 115 | `public/assets/images/gallery/devices/ios/15-tafsir.webp` | — | 22680 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 116 | `public/assets/images/gallery/devices/ios/16-hadith.webp` | — | 25156 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 117 | `public/assets/images/gallery/devices/ios/17-books.webp` | — | 26724 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 118 | `public/assets/images/gallery/devices/ios/18-reciters.webp` | — | 17952 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 119 | `public/assets/images/gallery/devices/ios/19-nasheeds.webp` | — | 23160 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 120 | `public/assets/images/gallery/devices/ios/20-islamiyat.webp` | — | 37506 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 121 | `public/assets/images/gallery/devices/ios/21-reels.webp` | — | 35770 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 122 | `public/assets/images/gallery/devices/ios/22-prayer.webp` | — | 19658 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 123 | `public/assets/images/gallery/devices/ios/23-qibla.webp` | — | 19888 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 124 | `public/assets/images/gallery/devices/ios/24-azkar.webp` | — | 18890 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 125 | `public/assets/images/gallery/devices/ios/25-tasbeeh.webp` | — | 17032 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 126 | `public/assets/images/gallery/devices/macos/01-home-emerald.webp` | — | 24134 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 127 | `public/assets/images/gallery/devices/macos/02-home-dark.webp` | — | 23712 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 128 | `public/assets/images/gallery/devices/macos/03-home-oled.webp` | — | 24198 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 129 | `public/assets/images/gallery/devices/macos/04-home-light.webp` | — | 24424 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 130 | `public/assets/images/gallery/devices/macos/05-home-sunset.webp` | — | 23994 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 131 | `public/assets/images/gallery/devices/macos/06-now-emerald.webp` | — | 9986 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 132 | `public/assets/images/gallery/devices/macos/07-now-dark.webp` | — | 10256 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 133 | `public/assets/images/gallery/devices/macos/08-quran-emerald.webp` | — | 15274 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 134 | `public/assets/images/gallery/devices/macos/09-quran-dark.webp` | — | 15102 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 135 | `public/assets/images/gallery/devices/macos/10-reader-76-emerald.webp` | — | 20756 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 136 | `public/assets/images/gallery/devices/macos/11-reader-76-dark.webp` | — | 20496 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 137 | `public/assets/images/gallery/devices/macos/12-reader-1-light.webp` | — | 20636 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 138 | `public/assets/images/gallery/devices/macos/13-reader-18-emerald.webp` | — | 19944 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 139 | `public/assets/images/gallery/devices/macos/14-reader-36-oled.webp` | — | 27106 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 140 | `public/assets/images/gallery/devices/macos/15-tafsir.webp` | — | 25904 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 141 | `public/assets/images/gallery/devices/macos/16-hadith.webp` | — | 25252 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 142 | `public/assets/images/gallery/devices/macos/17-books.webp` | — | 23722 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 143 | `public/assets/images/gallery/devices/macos/18-reciters.webp` | — | 26506 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 144 | `public/assets/images/gallery/devices/macos/19-nasheeds.webp` | — | 31074 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 145 | `public/assets/images/gallery/devices/macos/20-islamiyat.webp` | — | 54238 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 146 | `public/assets/images/gallery/devices/macos/21-reels.webp` | — | 24984 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 147 | `public/assets/images/gallery/devices/macos/22-prayer.webp` | — | 15724 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 148 | `public/assets/images/gallery/devices/macos/23-qibla.webp` | — | 16992 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 149 | `public/assets/images/gallery/devices/macos/24-azkar.webp` | — | 19596 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 150 | `public/assets/images/gallery/devices/macos/25-tasbeeh.webp` | — | 13068 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 151 | `public/assets/images/gallery/devices/tablet/01-home-emerald.webp` | — | 28580 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 152 | `public/assets/images/gallery/devices/tablet/02-home-dark.webp` | — | 28212 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 153 | `public/assets/images/gallery/devices/tablet/03-home-oled.webp` | — | 28506 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 154 | `public/assets/images/gallery/devices/tablet/04-home-light.webp` | — | 28890 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 155 | `public/assets/images/gallery/devices/tablet/05-home-sunset.webp` | — | 28744 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 156 | `public/assets/images/gallery/devices/tablet/06-now-emerald.webp` | — | 12644 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 157 | `public/assets/images/gallery/devices/tablet/07-now-dark.webp` | — | 12976 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 158 | `public/assets/images/gallery/devices/tablet/08-quran-emerald.webp` | — | 19442 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 159 | `public/assets/images/gallery/devices/tablet/09-quran-dark.webp` | — | 19050 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 160 | `public/assets/images/gallery/devices/tablet/10-reader-76-emerald.webp` | — | 27014 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 161 | `public/assets/images/gallery/devices/tablet/11-reader-76-dark.webp` | — | 26748 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 162 | `public/assets/images/gallery/devices/tablet/12-reader-1-light.webp` | — | 22852 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 163 | `public/assets/images/gallery/devices/tablet/13-reader-18-emerald.webp` | — | 24520 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 164 | `public/assets/images/gallery/devices/tablet/14-reader-36-oled.webp` | — | 26828 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 165 | `public/assets/images/gallery/devices/tablet/15-tafsir.webp` | — | 31724 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 166 | `public/assets/images/gallery/devices/tablet/16-hadith.webp` | — | 26684 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 167 | `public/assets/images/gallery/devices/tablet/17-books.webp` | — | 30268 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 168 | `public/assets/images/gallery/devices/tablet/18-reciters.webp` | — | 31348 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 169 | `public/assets/images/gallery/devices/tablet/19-nasheeds.webp` | — | 31746 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 170 | `public/assets/images/gallery/devices/tablet/20-islamiyat.webp` | — | 42794 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 171 | `public/assets/images/gallery/devices/tablet/21-reels.webp` | — | 24608 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 172 | `public/assets/images/gallery/devices/tablet/22-prayer.webp` | — | 18982 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 173 | `public/assets/images/gallery/devices/tablet/23-qibla.webp` | — | 22794 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 174 | `public/assets/images/gallery/devices/tablet/24-azkar.webp` | — | 23794 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 175 | `public/assets/images/gallery/devices/tablet/25-tasbeeh.webp` | — | 17710 | لقطة معرض لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 176 | `public/assets/images/gallery/hero-ecosystem.webp` | — | 55518 | أصل/بيان معرض صفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 177 | `public/assets/images/gallery/manifest.json` | 228 | 6228 | أصل/بيان معرض صفحة التنزيلات | رُوجع | مطابق للقرص 100%: 125/125 لقطة جهاز WebP (2.75 MB) بلا أي ملف مفقود |
| 178 | `public/assets/images/gallery/montages/montage-ecosystem.webp` | — | 58568 | صورة مونتاج لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 179 | `public/assets/images/gallery/montages/montage-quran-suite.webp` | — | 52570 | صورة مونتاج لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 180 | `public/assets/images/gallery/montages/montage-themes.webp` | — | 72266 | صورة مونتاج لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 181 | `public/assets/images/gallery/montages/montage-worship-media.webp` | — | 65176 | صورة مونتاج لصفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 182 | `public/assets/images/gallery/tafsir-hadith.webp` | — | 43024 | أصل/بيان معرض صفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 183 | `public/assets/images/gallery/themes-duo.webp` | — | 38886 | أصل/بيان معرض صفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 184 | `public/assets/images/gallery/worship-duo.webp` | — | 38726 | أصل/بيان معرض صفحة التنزيلات | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 185 | `public/assets/images/reciter-portrait-1024.avif` | — | 31465 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة AVIF (ftypavif) سليمة ✅ |
| 186 | `public/assets/images/reciter-portrait-1024.webp` | — | 55710 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 187 | `public/assets/images/reciter-portrait-256.avif` | — | 4413 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة AVIF (ftypavif) سليمة ✅ |
| 188 | `public/assets/images/reciter-portrait-256.webp` | — | 6736 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 189 | `public/assets/images/reciter-portrait-3d-hero.webp` | — | 98596 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 190 | `public/assets/images/reciter-portrait-512.avif` | — | 10803 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة AVIF (ftypavif) سليمة ✅ |
| 191 | `public/assets/images/reciter-portrait-512.jpg` | — | 32062 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 192 | `public/assets/images/reciter-portrait-512.webp` | — | 18312 | صورة القارئ بدقة/صيغة متعددة | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 193 | `public/assets/images/screens/azkar.webp` | — | 30404 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 194 | `public/assets/images/screens/desktop-home.webp` | — | 47082 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 195 | `public/assets/images/screens/hadith.webp` | — | 37952 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 196 | `public/assets/images/screens/home-dark.webp` | — | 29570 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 197 | `public/assets/images/screens/home.webp` | — | 30664 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 198 | `public/assets/images/screens/islamiyat.webp` | — | 59898 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 199 | `public/assets/images/screens/nasheeds.webp` | — | 36456 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 200 | `public/assets/images/screens/prayer.webp` | — | 31932 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 201 | `public/assets/images/screens/quran.webp` | — | 31620 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 202 | `public/assets/images/screens/reader.webp` | — | 43138 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 203 | `public/assets/images/screens/reels.webp` | — | 47060 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 204 | `public/assets/images/screens/tafsir.webp` | — | 38442 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 205 | `public/assets/images/screens/tasbeeh.webp` | — | 28242 | لقطة شاشة مرجعية للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 206 | `public/assets/images/showcase/01-quran.webp` | — | 28622 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 207 | `public/assets/images/showcase/02-audio.webp` | — | 24466 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 208 | `public/assets/images/showcase/03-nasheeds.webp` | — | 29474 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 209 | `public/assets/images/showcase/04-islamiyat.webp` | — | 34380 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 210 | `public/assets/images/showcase/05-reels.webp` | — | 33552 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 211 | `public/assets/images/showcase/06-prayer.webp` | — | 24260 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 212 | `public/assets/images/showcase/07-azkar.webp` | — | 24744 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 213 | `public/assets/images/showcase/08-desktop.webp` | — | 27696 | صورة عرض للتطبيق | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 214 | `public/audio/adhan/adhan_alafasy_fajr.mp3` | — | 1216226 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 215 | `public/audio/adhan/adhan_hamathani.mp3` | — | 1371376 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 216 | `public/audio/adhan/adhan_imadi.mp3` | — | 1173012 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 217 | `public/audio/adhan/adhan_issam_bukhari.mp3` | — | 1179357 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 218 | `public/audio/adhan/adhan_makkah_fajr.mp3` | — | 1370413 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 219 | `public/audio/adhan/adhan_minshawi.mp3` | — | 1169610 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 220 | `public/audio/adhan/adhan_qatami.mp3` | — | 935534 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 221 | `public/audio/adhan/adhan_slimane.mp3` | — | 1250778 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 222 | `public/audio/azkar/adhan_reminder.mp3` | — | 47037 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 223 | `public/audio/azkar/azkar_evening.mp3` | — | 108669 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 224 | `public/audio/azkar/azkar_sleep.mp3` | — | 96429 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 225 | `public/audio/recitations/surah-076.mp3` | — | 3969507 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | رُوجع | الدفعة 23: ملف صوت MP3 بترويسة سليمة ✅ |
| 226 | `public/data/islamic-library-snapshot.json` | 1 | 98479 | بيانات JSON ثابتة للكتالوج/التغذية | رُوجع | الدفعة 23: JSON سليم وقابل للتحليل ✅ |
| 227 | `public/data/islamiyat-feed.json` | 1 | 531334 | بيانات JSON ثابتة للكتالوج/التغذية | رُوجع | الدفعة 23: JSON سليم وقابل للتحليل ✅ |
| 228 | `public/download.html` | 3523 | 126430 | صفحة النشر والتنزيلات | أُصلح | تباين `--ink-3` (#566861)، أهداف لمس 44px، مناطق آمنة safe-area، خطوط ≥12px، شريط تمرير أفقي للتبويبات ووصف ثابت أسفل صورة الـ5 أجهزة على الهاتف، شبكة متجاوبة عند 390px، منع قص `.lb-strip` و`.toast`، بديل خطأ لتحميل اللقطات، قفل تمرير وإدارة تركيز النوافذ، وتسجيل تحذير fallback بدلاً من catch صامت (0 ذكر لـ GitHub) |
| 229 | `public/email-templates/reset-password.html` | 92 | 6641 | قالب بريد إلكتروني للمصادقة | رُوجع | الدفعة 23: قالب HTML سليم وخالٍ من السكربتات وروابط http غير الآمنة ✅ |
| 230 | `public/email-templates/verify-email.html` | 79 | 5517 | قالب بريد إلكتروني للمصادقة | رُوجع | الدفعة 23: قالب HTML سليم وخالٍ من السكربتات وروابط http غير الآمنة ✅ |
| 231 | `public/favicon.ico` | — | 32038 | أصل عام (أيقونة/PWA/إعداد) | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 232 | `public/icon.svg` | 65 | 3262 | أصل عام (أيقونة/PWA/إعداد) | رُوجع | الدفعة 23: SVG سليم وخالٍ من السكربتات ✅ |
| 233 | `public/pwa-192x192.png` | — | 56071 | أصل عام (أيقونة/PWA/إعداد) | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 234 | `public/pwa-maskable-512x512.png` | — | 334126 | أصل عام (أيقونة/PWA/إعداد) | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 235 | `README.md` | 79 | 9211 | توثيق ورخص المشروع | رُوجع | الدفعة 21: توثيق محدّث للإصدار 2.0.0 وأوامره مطابقة لـ `package.json` ✅ |
| 236 | `resources/icon-background.png` | — | 89087 | أيقونة أو Splash أصلية لـ Capacitor | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 237 | `resources/icon-foreground.png` | — | 708770 | أيقونة أو Splash أصلية لـ Capacitor | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 238 | `resources/icon-master.png` | — | 1292767 | أيقونة أو Splash أصلية لـ Capacitor | أُصلح | تحويل الملف من JPEG (JFIF) مخفّي بامتداد .png إلى PNG حقيقي 1024x1024 (`89504e47`) عبر ImageMagick ✅ |
| 239 | `resources/icon-only.png` | — | 1128099 | أيقونة أو Splash أصلية لـ Capacitor | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 240 | `resources/icon.png` | — | 1186070 | أيقونة أو Splash أصلية لـ Capacitor | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 241 | `resources/splash-dark.png` | — | 309051 | أيقونة أو Splash أصلية لـ Capacitor | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 242 | `resources/splash.png` | — | 309292 | أيقونة أو Splash أصلية لـ Capacitor | رُوجع | الدفعة 23: ترويسة الملف الثنائية سليمة وغير فارغ ✅ |
| 243 | `scripts/android-native/AdhanAlarmReceiver.java` | 596 | 26762 | كود Java أصلي لنظام أندرويد | أُصلح | الدفعة 18: إضافة `android.util.Log` و`TAG` وتسجيل جميع كتل `catch` الفارغة عبر `Log.w` (تخطي/إيقاف/تأجيل/إعادة جدولة/إلغاء المنبهات وWakeLock) |
| 244 | `scripts/android-native/AdhanPlaybackService.java` | 417 | 15669 | كود Java أصلي لنظام أندرويد | أُصلح | الدفعة 18: إضافة `Log.w` لجميع كتل `catch` الفارغة وخطأ `MediaPlayer` + إغلاق `AssetFileDescriptor` مضمون داخل `finally` لمنع تسرب الموارد |
| 245 | `scripts/android-native/DeltaUpdatePlugin.java` | 672 | 29362 | كود Java أصلي لنظام أندرويد | أُصلح | الدفعة 18: إضافة `Log.w` لكل حالات الخطأ الصامتة + التحقق من المسار الكنسي (`getCanonicalPath`) في `copyBundledAudioFromApk` لمنع الكتابة خارج مجلد التجهيز |
| 246 | `scripts/android-native/MediaKeepAliveService.java` | 337 | 13626 | كود Java أصلي لنظام أندرويد | أُصلح | الدفعة 18: إضافة `Log.w` لجميع كتل `catch` الفارغة (بدء الخدمة الأمامية وWakeLock وWifiLock و`stopForeground`) |
| 247 | `scripts/android-native/NativeAdhanPlugin.java` | 565 | 22836 | كود Java أصلي لنظام أندرويد | أُصلح | الدفعة 18: إضافة `Log.w` لجميع كتل `catch` الصامتة (جدولة المنبهات، تشغيل/إيقاف الصوت، الموقع، الإعدادات، ألوان الأشرطة) |
| 248 | `scripts/android-native/NativeGoogleAuthPlugin.java` | 331 | 13760 | كود Java أصلي لنظام أندرويد | رُوجع | الدفعة 18: سليم — بدون `catch` فارغ، رسائل خطأ واضحة، تحرير `executor` في `handleOnDestroy`، وتنفيذ UI آمن على الخيط الرئيسي |
| 249 | `scripts/audit-a11y.mjs` | 142 | 4102 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — سكربت فحص إمكانية الوصول (Playwright + axe-core) مع إغلاق نظيف للخادم والمتصفح |
| 250 | `scripts/audit-density.mjs` | 305 | 10365 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — سكربت قياس الكثافة والتجاوز الأفقي وحجم الحزم عبر 4 مقاسات شاشة |
| 251 | `scripts/bootstrap-owner.mjs` | 45 | 2039 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — إرشادات تهيئة صلاحية المالك بدون أسرار مضمّنة |
| 252 | `scripts/build-cities.mjs` | 38 | 1355 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — توليد قائمة المدن وإحداثياتها وطرق الحساب |
| 253 | `scripts/build-update-pack.mjs` | 303 | 9638 | سكربت بناء/تدقيق/نشر/إدارة | أُصلح | الدفعة 19: تسجيل سبب فشل إنشاء حزمة التحديث المضغوطة (`tryCreateDeltaZip`) بدلاً من `catch` صامت |
| 254 | `scripts/capture-qa-v3.mjs` | 226 | 7078 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — التقاط لقطات QA والتحقق من تفرد بصمات MD5 وعدم وجود تجاوز أفقي |
| 255 | `scripts/check-contrast.mjs` | 134 | 3874 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — فحص تباين WCAG AA عبر السمات من `tokens.css` |
| 256 | `scripts/configure-android-release.mjs` | 873 | 36207 | سكربت بناء/تدقيق/نشر/إدارة | أُصلح | الدفعة 19: إضافة `android.util.Log` و`Log.w` لجميع كتل `catch` الفارغة التسع داخل قالب `MainActivity.java` |
| 257 | `scripts/configure-ios-audio.mjs` | 222 | 8541 | سكربت بناء/تدقيق/نشر/إدارة | أُصلح | الدفعة 19: تسجيل تحذير عند تعذّر حذف ملف CAF غير مكتمل بدلاً من `catch` فارغ |
| 258 | `scripts/generate-assets.mjs` | 217 | 7677 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — يستخدم `execFileSync` بدون Shell لتوليد أيقونات وصور الإطلاق |
| 259 | `scripts/generate-quran-bundle.mjs` | 84 | 2563 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — يتحقق من عدد السور (114) والآيات (6236) وبصمة SHA-256 |
| 260 | `scripts/generate-release-gallery.mjs` | 635 | 29249 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — يولّد لقطات المعرض والمونتاج باستخدام `execFile` آمن |
| 261 | `scripts/lint-design.mjs` | 157 | 5124 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — حارس قيود التصميم (الألوان، RTL، الأوزان، الخطوط، العبارات القديمة) |
| 262 | `scripts/migrate-maker.mjs` | 36 | 1235 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — سكربت ترحيل Firestore اختياري مع دعم `--dry-run` |
| 263 | `scripts/migrate-timings-v3.mjs` | 124 | 4105 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — ترحيل التوقيتات إلى v3 بدون اختراع توقيت كلمات ومع `--dry-run` |
| 264 | `scripts/publish-release-asset.mjs` | 467 | 16555 | سكربت بناء/تدقيق/نشر/إدارة | أُصلح | الدفعة 19: تمرير رمز GitHub عبر ترويسة HTTP في متغيرات بيئة Git بدلاً من تضمينه في رابط المستودع + تسجيل تحذيرات التراجع عن الاستنساخ وملف manifest |
| 265 | `scripts/set-role.mjs` | 89 | 2416 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — يتحقق من قائمة الأدوار المسموحة (`ALLOWED_ROLES`) ويعتمد على متغيرات البيئة |
| 266 | `scripts/set-version.mjs` | 185 | 6032 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — تحقق صارم من صيغة SemVer ومزامنة متسقة للإصدار |
| 267 | `scripts/split-quran-surahs.mjs` | 77 | 1998 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — تقسيم السور وبناء فهرس البحث والتحقق من SHA-256 |
| 268 | `scripts/sync-islamiyat-feed.mjs` | 217 | 11340 | سكربت بناء/تدقيق/نشر/إدارة | أُصلح | الدفعة 19: حماية مقارنة التواريخ في `sort` من قيم `NaN` عند غياب أو فساد `publishedAt` |
| 269 | `scripts/verify-quran.mjs` | 92 | 3153 | سكربت بناء/تدقيق/نشر/إدارة | رُوجع | الدفعة 19: سليم — تم تشغيله فعلاً وتحقق بنجاح من 114 سورة و6236 آية وبصمة SHA-256 |
| 270 | `server.ts` | 2443 | 99400 | خادم Express + API + بث Drive ووسيط التطوير | أُصلح | تحويل تنزيل التحديثات إلى تدفق `Readable.fromWeb` بمؤقت اتصال فقط، منع كتابة بصمات manifest أقدم فوق الإصدار الحي، حذف `deltaSha256` الميت، توحيد `normalize` للبحث، سقف لخريطة `islamiyatSyncRateMap`، وتسجيل أخطاء الملفات غير `ENOENT` |
| 271 | `src-tauri/build.rs` | 4 | 39 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: سليم — نقطة بناء Tauri القياسية |
| 272 | `src-tauri/capabilities/default.json` | 8 | 210 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: سليم — صلاحيات دنيا (`core:default`) وفحص JSON ناجح |
| 273 | `src-tauri/Cargo.toml` | 19 | 466 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: سليم — الإصدار 2.0.0 واعتماديات قياسية |
| 274 | `src-tauri/icons/128x128.png` | — | 41220 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: تم التحقق برمجياً — PNG سليم 128×128، 8-bit RGBA (`colorType=6`) |
| 275 | `src-tauri/icons/128x128@2x.png` | — | 106894 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: تم التحقق برمجياً — PNG سليم 256×256، 8-bit RGBA (`colorType=6`) |
| 276 | `src-tauri/icons/32x32.png` | — | 18678 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: تم التحقق برمجياً — PNG سليم 32×32، 8-bit RGBA (`colorType=6`) |
| 277 | `src-tauri/icons/icon.icns` | — | 860911 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: تم التحقق برمجياً — ترويسة `icns` سليمة والحجم المعلن مطابق (860,911 بايت) |
| 278 | `src-tauri/icons/icon.ico` | — | 178936 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: تم التحقق برمجياً — ترويسة ICO سليمة تحتوي 6 صور |
| 279 | `src-tauri/icons/icon.png` | — | 366070 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: تم التحقق برمجياً — PNG سليم 512×512، 8-bit RGBA (`colorType=6`) |
| 280 | `src-tauri/src/lib.rs` | 7 | 193 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: سليم — نقطة دخول Tauri القياسية |
| 281 | `src-tauri/src/main.rs` | 6 | 118 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: سليم — يخفي نافذة الطرفية في إصدار Windows |
| 282 | `src-tauri/tauri.conf.json` | 43 | 1535 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | رُوجع | الدفعة 20: سليم — المعرّف مطابق، الإصدار 2.0.0، سياسة CSP مضبوطة، وفحص JSON ناجح |
| 283 | `src/App.tsx` | 1937 | 71618 | المكوّن الجذري والتوجيه وربط الصوت/الأحداث | أُصلح | حفظ prayerKey لكل الصلوات الخمس في الإشعار والتأجيل، إيقاف externalAudioEngine عند الضغط المزدوج على زر الطاقة، إضافة settings.theme لـ MediaSession deps، وتسجيل أخطاء المصادقة والتوقيت والتخزين واسترداد الصوت |
| 284 | `src/assets/images/app_icon_dark_fair_1798430220088.jpg` | — | 537664 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 285 | `src/assets/images/app_icon_emerald_fair_1798430222482.jpg` | — | 559485 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 286 | `src/assets/images/app_icon_light_fair_1798430219502.jpg` | — | 510674 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 287 | `src/assets/images/app_icon_oled_fair_1798430220999.jpg` | — | 543903 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 288 | `src/assets/images/app_icon_sunset_fair_1798430222334.jpg` | — | 525940 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 289 | `src/assets/images/mishkah_archway_frame_1798233262390.jpg` | — | 124802 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (125→75 KB) |
| 290 | `src/assets/images/mishkah_banner_wide_1798233264093.jpg` | — | 124782 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (125→82 KB) |
| 291 | `src/assets/images/reciter_portrait_3d_fair_1798430218741.jpg` | — | 596744 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (596→75 KB) |
| 292 | `src/assets/images/reciter_portrait_cutout.webp` | — | 78846 | صورة مدمجة عبر import داخل التطبيق | رُوجع | صورة القارئ المفرغة عالية الدقة بدون عيوب خلفية (تلاشي سفلي ناعم) |
| 293 | `src/assets/images/splash_cinema_mihrab_1798233261693.jpg` | — | 169433 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (169→118 KB) |
| 294 | `src/brand/BrandMark.tsx` | 123 | 4275 | شعار وهوية بصرية برمجية | رُوجع | شعار SVG نظيف يستخدم CSS variables ومقاسات موحّدة |
| 295 | `src/brand/index.ts` | 5 | 204 | شعار وهوية بصرية برمجية | رُوجع | تصدير مجمّع نظيف بلا مشاكل |
| 296 | `src/brand/MakerSignature.tsx` | 228 | 7961 | شعار وهوية بصرية برمجية | رُوجع | توقيع هندسي نظيف بخطوط Reem Kufi وAmiri ومتوافق مع prefers-reduced-motion |
| 297 | `src/components/AdhanControlBar.tsx` | 448 | 19190 | مكوّن واجهة مشترك/نافذة | أُصلح | إزالة تصغير أزرار IconButton في الشريط المصغّر لتبقى 44×44px وتحويل شريط التقدم إلى scaleX |
| 298 | `src/components/AppShareSheet.tsx` | 258 | 10179 | مكوّن واجهة مشترك/نافذة | أُصلح | رفع زر الإغلاق إلى 44×44px، إضافة `useBodyScrollLock`، تنظيف مؤقتات النسخ والإغلاق عند الإلغاء، وتسجيل أخطاء المشاركة غير الإلغائية بـ `console.warn` |
| 299 | `src/components/AppUpdateModal.tsx` | 396 | 17227 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة `useBodyScrollLock`، رفع زر الإغلاق والأزرار الثانوية إلى 44px، التحقق من صلاحية رابط APK (`http/https`) قبل التوجيه، وتسجيل خطأ `getInstalledVersionInfo` بـ `console.warn` |
| 300 | `src/components/AuthSheet.tsx` | 359 | 16557 | مكوّن واجهة مشترك/نافذة | أُصلح | تسجيل أخطاء الدخول (Google غير الملغاة والبريد الإلكتروني) بـ `console.warn` ورفع أزرار «نسيت كلمة المرور؟» وتبديل الوضع والخصوصية إلى حد أدنى 44px |
| 301 | `src/components/CameraZoomArcDial.tsx` | 617 | 20422 | مكوّن واجهة مشترك/نافذة | أُصلح | استبدال `Math.random` بمعرّفات `useId()` لمنع تعارض SVG، حساب `unitsPerPixel` لحظيًا مع تغيير الحجم، ورفع أزرار المعالم إلى `44px` |
| 302 | `src/components/ContentStudioManager.tsx` | 580 | 22749 | مكوّن واجهة مشترك/نافذة | أُصلح | تسجيل أخطاء الحفظ والحذف بـ `console.warn` وتغليف حذف التسبيحات والأذكار في `try/catch` مع إشعارات عربية بدلاً من استدعاءات بلا معالجة |
| 303 | `src/components/icons/Library3DIcon.tsx` | 120 | 4286 | مكوّن أيقونة مخصصة | أُصلح | استبدال معرّفات تدرّجات SVG الثابتة بمعرّفات فريدة عبر `useId()` لمنع تعارض المعرّفات عند تكرار الأيقونة |
| 304 | `src/components/InAppPdfReader.tsx` | 489 | 19046 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة `useBodyScrollLock`، استبدال `catch` الفارغة لعمليات الإلغاء والتدمير بتسجيل تحذيرات `console.warn`، تسجيل أخطاء التحميل والرسم، ورفع جميع أزرار وحقول الشريطين والخطأ إلى `44px` |
| 305 | `src/components/IslamiyatMiniPlayer.tsx` | 122 | 5120 | مكوّن واجهة مشترك/نافذة | أُصلح | رفع أزرار التحكم الثلاثة وزر العنوان إلى 44×44px وضبط المسافات لعرض 320px |
| 306 | `src/components/layout/AppShell.tsx` | 203 | 7323 | مكوّن هيكل وتنقل رئيسي | أُصلح | تسجيل أخطاء قراءة/حفظ حالة طي القائمة الجانبية في localStorage |
| 307 | `src/components/layout/BottomNav.tsx` | 569 | 20672 | مكوّن هيكل وتنقل رئيسي | أُصلح | تثبيت ResizeObserver بمراجع refs لمنع إعادة إنشائه مع كل تنقل أو سحب، وتسجيل رفض document.fonts.ready (كل التبويبات >=44px) |
| 308 | `src/components/layout/ExternalMiniPlayer.tsx` | 229 | 9540 | مكوّن هيكل وتنقل رئيسي | أُصلح | مزامنة ملكية --miniplayer-height؛ ورفع أزرار التالي والإغلاق إلى 44×44px وتحويل شريط التقدم إلى scaleX وتحسين 320px |
| 309 | `src/components/layout/index.ts` | 5 | 162 | مكوّن هيكل وتنقل رئيسي | رُوجع | تصدير قياسي سليم لمكونات الهيكل |
| 310 | `src/components/layout/MiniPlayer.tsx` | 246 | 11210 | مكوّن هيكل وتنقل رئيسي | أُصلح | مزامنة ملكية --miniplayer-height؛ ورفع التالي والإغلاق إلى 44×44px وإضافة onError لصورة القارئ وتحويل شريط التقدم والنقطة إلى GPU transform وتحسين 320px |
| 311 | `src/components/layout/navGeometry.ts` | 292 | 10234 | مكوّن هيكل وتنقل رئيسي | رُوجع | مستخدم ومُختبر في src/tests/nav-geometry.test.ts (لا يُحذف) |
| 312 | `src/components/layout/RouteTransition.tsx` | 26 | 682 | مكوّن هيكل وتنقل رئيسي | رُوجع | سليم وبسيط (26 سطرًا) |
| 313 | `src/components/layout/SideRail.tsx` | 807 | 30280 | مكوّن هيكل وتنقل رئيسي | أُصلح | رفع زري الطي والتشغيل المصغّر إلى 44×44px وربط التوقيع بـ makerConfig.makerTitle |
| 314 | `src/components/LegalAdminEditor.tsx` | 412 | 16128 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة معالجة `.catch()` وتحذير عربي عند فشل تحميل النسخة السحابية لتجنب الكتابة فوقها بالافتراضية، تسجيل خطأ الحفظ، ورفع حقول الإدخال إلى `44px` |
| 315 | `src/components/LegalDocumentView.tsx` | 565 | 22688 | مكوّن واجهة مشترك/نافذة | أُصلح | تنظيف مؤقت النسخ عند الإلغاء، تسجيل أخطاء النسخ والمشاركة غير الإلغائية، ورفع أزرار الإجراءات والفهرس وإعادة التعيين وحجم الخط إلى `44px` |
| 316 | `src/components/LegalSheet.tsx` | 43 | 985 | مكوّن واجهة مشترك/نافذة | رُوجع | غلاف نظيف حول `LegalDocumentView` بلا مشاكل |
| 317 | `src/components/LocalSyncFloatingBar.tsx` | 70 | 2980 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة min-h-[44px] وتنسيق النسبة عبر toArabicDigits وتحويل شريط التقدم إلى scaleX |
| 318 | `src/components/LogoutSheet.tsx` | 162 | 5459 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة `console.warn` لتسجيل أخطاء تسجيل الخروج وحذف الحساب بدلاً من كتم التفاصيل التقنية مع الإبقاء على الرسائل العربية للمستخدم |
| 319 | `src/components/NotificationPromptSheet.tsx` | 273 | 10337 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة `mountedRef` وتنظيف مؤقت تحديث الصلاحيات المؤجل عند الإلغاء، وتسجيل خطأ طلب الإشعارات بـ `console.warn` |
| 320 | `src/components/OnboardingSheet.tsx` | 342 | 12723 | مكوّن واجهة مشترك/نافذة | أُصلح | تغليف تفعيل الإشعارات بـ `try/catch` مع رسالة عربية وتسجيل الخطأ، وتوسيع مساحة لمس نقاط التقدّم من 8px إلى 44×44px مع `aria-current` |
| 321 | `src/components/OwnerAdhanManager.tsx` | 512 | 19995 | مكوّن واجهة مشترك/نافذة | أُصلح | تسجيل أخطاء الإضافة والتبديل والحذف عبر `console.warn`، ورفع مساحة لمس خيار «أذان افتراضي» إلى `min-h-[44px]`، ومنع إغلاق نافذة الحذف أثناء التنفيذ |
| 322 | `src/components/PWAInstallButton.tsx` | 123 | 4040 | مكوّن واجهة مشترك/نافذة | أُصلح | استبدال `catch` الفارغ لـ `install()` بتسجيل تحذير عبر `console.warn` |
| 323 | `src/components/QiblaKaaba3D.tsx` | 981 | 33885 | مكوّن واجهة مشترك/نافذة | أُصلح | فصل معرّف `rafId` عن `timeoutId` لمنع تضارب إلغاء المؤقتات، والتحقق من `hasPointerCapture` مع إضافة `pointercancel`، وتسجيل أخطاء تهيئة WebGL بـ `console.warn` |
| 324 | `src/components/RecitationUpdateBanner.tsx` | 189 | 7793 | مكوّن واجهة مشترك/نافذة | أُصلح | رفع زر الإغلاق إلى 44×44px وزرّي «تحديث الآن/لاحقاً» إلى حد أدنى 44px |
| 325 | `src/components/ReciterImageEditor.tsx` | 297 | 10817 | مكوّن واجهة مشترك/نافذة | أُصلح | مطابقة رسالة حد الحجم مع الحد الفعلي (25 ميجابايت بدلاً من 10)، وتسجيل تحذيرات fallback لترميز WebP وفشل الرفع البعيد |
| 326 | `src/components/ReciterPortrait.tsx` | 333 | 12780 | مكوّن واجهة مشترك/نافذة | أُصلح | تحويل الصورة إلى WebP؛ وإصلاح خلفية التحميل في المظاهر الفاتحة وإضافة نقطة ربط استمرارية الشاشة الافتتاحية isSplashTarget |
| 327 | `src/components/ReelUploadSheet.tsx` | 783 | 29714 | مكوّن واجهة مشترك/نافذة | أُصلح | تسجيل أخطاء ربط المساحة السحابية والتقاط الغلاف والحفظ وانتقال المعاينة إلى Embed عبر `console.warn`، ورفع ارتفاع حقل الرابط المباشر إلى `44px` |
| 328 | `src/components/SakinaVideoPlayer.tsx` | 888 | 35243 | مكوّن واجهة مشترك/نافذة | أُصلح | تصفير `ytApiPromise` عند الفشل/المهلة لإتاحة إعادة المحاولة، واستبدال كتل `catch` الفارغة بتحذيرات `console.warn`، وتوحيد جميع أزرار التحكم والنافذة وشريط التقديم على حد أدنى `44px` |
| 329 | `src/components/ShareCardModal.tsx` | 355 | 13370 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة حالة خطأ واضحة لتصيير المعاينة، تسجيل أخطاء النسخ ومشاركة الملف، تنظيف مؤقت النسخ عند الإلغاء، ورفع أزرار الأنماط والمقاسات إلى 44px |
| 330 | `src/components/SleepOverlay.tsx` | 114 | 3897 | مكوّن واجهة مشترك/نافذة | أُصلح | إضافة هوامش المناطق الآمنة (`safe-top`/`safe-bottom`) وقفل تمرير الخلفية والإغلاق بزر `Escape` |
| 331 | `src/components/SplashScreen.tsx` | 744 | 27900 | مكوّن واجهة مشترك/نافذة | أُصلح | تحويل الصور إلى WebP؛ وإضافة fallback للصور، تلوين الإطار حسب المظهر، تقليص المدة (~1.6–2ث)، وانتقال FLIP نحو صورة الرئيسية (تنبيه: معطّلة عند الإقلاع في App.tsx:259) |
| 332 | `src/components/SyncCalibrationSheet.tsx` | 210 | 6587 | مكوّن واجهة مشترك/نافذة | أُصلح | استبدال كتل `catch` الفارغة لـ `AudioContext` بـ `console.warn` وتصفير `beatTimesRef` داخل `stopTest` |
| 333 | `src/components/SyncStudioOverlay.tsx` | 1462 | 54205 | مكوّن واجهة مشترك/نافذة | أُصلح | إصلاح خطأ Rules of Hooks بنقل `livePreview` (`useMemo`) قبل `if (!isOpen) return null`، وإضافة `.catch()` لتحميل الآيات والصوت، وتنظيف مؤقت النسخ عبر مرجع، ومعالجة فشل `audio.play()` ورفع زر إغلاق التنبيه إلى `44×44px` وتسجيل أخطاء التخزين والتعرّف الصوتي |
| 334 | `src/components/TapSoundSheet.tsx` | 183 | 7319 | مكوّن واجهة مشترك/نافذة | أُصلح | رفع ارتفاع أزرار مستويات الصوت المسبقة من 38px إلى 44px |
| 335 | `src/data/adhanVoices.ts` | 730 | 26181 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 336 | `src/data/azkarDatabase.ts` | 2278 | 140907 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 337 | `src/data/azkarService.ts` | 206 | 6091 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | أُصلح | الدفعة 22: تسجيل أخطاء قراءة التخزين المحلي عبر console.warn في 3 كتل catch صامتة ✅ |
| 338 | `src/data/bundledRecitations.ts` | 206 | 7174 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 339 | `src/data/duasDatabase.ts` | 282 | 20602 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 340 | `src/data/hadithDatabase.ts` | 598 | 37213 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 341 | `src/data/qiblaKaabaPalette.ts` | 29 | 913 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 342 | `src/data/quran/quran-uthmani.json` | 1 | 1584113 | بيانات المصحف/فهرس البحث | رُوجع | الدفعة 22: verify-quran اجتاز 114 سورة و6236 آية وتحقق sha256 ✅ |
| 343 | `src/data/quran/search-index.json` | 1 | 789287 | بيانات المصحف/فهرس البحث | رُوجع | الدفعة 22: JSON سليم يحوي 6236 مدخلاً ✅ |
| 344 | `src/data/quran/surahs-meta.json` | 1513 | 31916 | بيانات المصحف/فهرس البحث | رُوجع | الدفعة 22: JSON سليم يحوي 114 سورة ✅ |
| 345 | `src/data/quran/surahs/1.json` | 1 | 808 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 346 | `src/data/quran/surahs/10.json` | 1 | 35213 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 347 | `src/data/quran/surahs/100.json` | 1 | 1116 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 348 | `src/data/quran/surahs/101.json` | 1 | 1054 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 349 | `src/data/quran/surahs/102.json` | 1 | 817 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 350 | `src/data/quran/surahs/103.json` | 1 | 402 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 351 | `src/data/quran/surahs/104.json` | 1 | 921 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 352 | `src/data/quran/surahs/105.json` | 1 | 589 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 353 | `src/data/quran/surahs/106.json` | 1 | 468 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 354 | `src/data/quran/surahs/107.json` | 1 | 723 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 355 | `src/data/quran/surahs/108.json` | 1 | 298 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 356 | `src/data/quran/surahs/109.json` | 1 | 631 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 357 | `src/data/quran/surahs/11.json` | 1 | 36865 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 358 | `src/data/quran/surahs/110.json` | 1 | 441 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 359 | `src/data/quran/surahs/111.json` | 1 | 533 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 360 | `src/data/quran/surahs/112.json` | 1 | 354 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 361 | `src/data/quran/surahs/113.json` | 1 | 493 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 362 | `src/data/quran/surahs/114.json` | 1 | 545 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 363 | `src/data/quran/surahs/12.json` | 1 | 34217 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 364 | `src/data/quran/surahs/13.json` | 1 | 16214 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 365 | `src/data/quran/surahs/14.json` | 1 | 16394 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 366 | `src/data/quran/surahs/15.json` | 1 | 15522 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 367 | `src/data/quran/surahs/16.json` | 1 | 36813 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 368 | `src/data/quran/surahs/17.json` | 1 | 31286 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 369 | `src/data/quran/surahs/18.json` | 1 | 30952 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 370 | `src/data/quran/surahs/19.json` | 1 | 19981 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 371 | `src/data/quran/surahs/2.json` | 1 | 117052 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 372 | `src/data/quran/surahs/20.json` | 1 | 27559 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 373 | `src/data/quran/surahs/21.json` | 1 | 24916 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 374 | `src/data/quran/surahs/22.json` | 1 | 24636 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 375 | `src/data/quran/surahs/23.json` | 1 | 22755 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 376 | `src/data/quran/surahs/24.json` | 1 | 25838 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 377 | `src/data/quran/surahs/25.json` | 1 | 18509 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 378 | `src/data/quran/surahs/26.json` | 1 | 31730 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 379 | `src/data/quran/surahs/27.json` | 1 | 23170 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 380 | `src/data/quran/surahs/28.json` | 1 | 27596 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 381 | `src/data/quran/surahs/29.json` | 1 | 20070 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 382 | `src/data/quran/surahs/3.json` | 1 | 68004 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 383 | `src/data/quran/surahs/30.json` | 1 | 16481 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 384 | `src/data/quran/surahs/31.json` | 1 | 10160 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 385 | `src/data/quran/surahs/32.json` | 1 | 7490 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 386 | `src/data/quran/surahs/33.json` | 1 | 25925 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 387 | `src/data/quran/surahs/34.json` | 1 | 16701 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 388 | `src/data/quran/surahs/35.json` | 1 | 14865 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 389 | `src/data/quran/surahs/36.json` | 1 | 15608 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 390 | `src/data/quran/surahs/37.json` | 1 | 22867 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 391 | `src/data/quran/surahs/38.json` | 1 | 15985 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 392 | `src/data/quran/surahs/39.json` | 1 | 22768 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 393 | `src/data/quran/surahs/4.json` | 1 | 72108 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 394 | `src/data/quran/surahs/40.json` | 1 | 23969 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 395 | `src/data/quran/surahs/41.json` | 1 | 15797 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 396 | `src/data/quran/surahs/42.json` | 1 | 16368 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 397 | `src/data/quran/surahs/43.json` | 1 | 18196 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 398 | `src/data/quran/surahs/44.json` | 1 | 8282 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 399 | `src/data/quran/surahs/45.json` | 1 | 9898 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 400 | `src/data/quran/surahs/46.json` | 1 | 12197 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 401 | `src/data/quran/surahs/47.json` | 1 | 11379 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 402 | `src/data/quran/surahs/48.json` | 1 | 11162 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 403 | `src/data/quran/surahs/49.json` | 1 | 6917 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 404 | `src/data/quran/surahs/5.json` | 1 | 53835 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 405 | `src/data/quran/surahs/50.json` | 1 | 7907 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 406 | `src/data/quran/surahs/51.json` | 1 | 8576 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 407 | `src/data/quran/surahs/52.json` | 1 | 7296 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 408 | `src/data/quran/surahs/53.json` | 1 | 8374 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 409 | `src/data/quran/surahs/54.json` | 1 | 8230 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 410 | `src/data/quran/surahs/55.json` | 1 | 9867 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 411 | `src/data/quran/surahs/56.json` | 1 | 10785 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 412 | `src/data/quran/surahs/57.json` | 1 | 11326 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 413 | `src/data/quran/surahs/58.json` | 1 | 9146 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 414 | `src/data/quran/surahs/59.json` | 1 | 8815 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 415 | `src/data/quran/surahs/6.json` | 1 | 58509 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 416 | `src/data/quran/surahs/60.json` | 1 | 6814 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 417 | `src/data/quran/surahs/61.json` | 1 | 4413 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 418 | `src/data/quran/surahs/62.json` | 1 | 3495 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 419 | `src/data/quran/surahs/63.json` | 1 | 3686 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 420 | `src/data/quran/surahs/64.json` | 1 | 5093 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 421 | `src/data/quran/surahs/65.json` | 1 | 5455 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 422 | `src/data/quran/surahs/66.json` | 1 | 4931 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 423 | `src/data/quran/surahs/67.json` | 1 | 6625 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 424 | `src/data/quran/surahs/68.json` | 1 | 7262 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 425 | `src/data/quran/surahs/69.json` | 1 | 6600 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 426 | `src/data/quran/surahs/7.json` | 1 | 66425 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 427 | `src/data/quran/surahs/70.json` | 1 | 5655 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 428 | `src/data/quran/surahs/71.json` | 1 | 4962 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 429 | `src/data/quran/surahs/72.json` | 1 | 5641 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 430 | `src/data/quran/surahs/73.json` | 1 | 4211 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 431 | `src/data/quran/surahs/74.json` | 1 | 6459 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 432 | `src/data/quran/surahs/75.json` | 1 | 4402 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 433 | `src/data/quran/surahs/76.json` | 1 | 5519 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 434 | `src/data/quran/surahs/77.json` | 1 | 5359 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 435 | `src/data/quran/surahs/78.json` | 1 | 4689 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 436 | `src/data/quran/surahs/79.json` | 1 | 4987 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 437 | `src/data/quran/surahs/8.json` | 1 | 24736 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 438 | `src/data/quran/surahs/80.json` | 1 | 4003 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 439 | `src/data/quran/surahs/81.json` | 1 | 2880 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 440 | `src/data/quran/surahs/82.json` | 1 | 2088 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 441 | `src/data/quran/surahs/83.json` | 1 | 4441 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 442 | `src/data/quran/surahs/84.json` | 1 | 2811 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 443 | `src/data/quran/surahs/85.json` | 1 | 2719 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 444 | `src/data/quran/surahs/86.json` | 1 | 1689 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 445 | `src/data/quran/surahs/87.json` | 1 | 1968 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 446 | `src/data/quran/surahs/88.json` | 1 | 2566 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 447 | `src/data/quran/surahs/89.json` | 1 | 3561 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 448 | `src/data/quran/surahs/9.json` | 1 | 49654 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 449 | `src/data/quran/surahs/90.json` | 1 | 2178 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 450 | `src/data/quran/surahs/91.json` | 1 | 1576 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 451 | `src/data/quran/surahs/92.json` | 1 | 2133 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 452 | `src/data/quran/surahs/93.json` | 1 | 1116 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 453 | `src/data/quran/surahs/94.json` | 1 | 728 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 454 | `src/data/quran/surahs/95.json` | 1 | 939 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 455 | `src/data/quran/surahs/96.json` | 1 | 1942 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 456 | `src/data/quran/surahs/97.json` | 1 | 670 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 457 | `src/data/quran/surahs/98.json` | 1 | 1965 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 458 | `src/data/quran/surahs/99.json` | 1 | 945 | بيانات سورة قرآنية مفصولة (JSON) | رُوجع | الدفعة 22: JSON سليم ومطابق حرفياً للملف الرئيسي quran-uthmani.json ✅ |
| 459 | `src/data/quranData.ts` | 65 | 1913 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 460 | `src/data/surah076Timing.ts` | 196 | 8172 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: TS سليم دون catch فارغ أو TODO أو روابط http غير آمنة واجتاز tsc ✅ |
| 461 | `src/data/worldCities.json` | 1 | 372471 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | رُوجع | الدفعة 22: 5000 مدينة بإحداثيات ومناطق زمنية سليمة (0 أخطاء) ✅ |
| 462 | `src/design/theme.ts` | 184 | 6514 | ملف ثيم/متغيرات نظام التصميم | رُوجع | تعريف 5 مظاهر متماسكة مع تباين >=4.5:1 مُثبت بـ check:contrast |
| 463 | `src/design/tokens.css` | 2975 | 88380 | ملف ثيم/متغيرات نظام التصميم | أُصلح | دمج 3 كتل مكررة لـ prefers-reduced-motion وإضافة .progress-scale-fill لدعم scaleX RTL/LTR |
| 464 | `src/design/ui/Button.tsx` | 60 | 1796 | مكوّن من نظام التصميم (UI Kit) | أُصلح | رفع زر sm من 42px إلى 44px |
| 465 | `src/design/ui/Chip.tsx` | 32 | 954 | مكوّن من نظام التصميم (UI Kit) | أُصلح | رفع الارتفاع الأدنى من 40px إلى 44px |
| 466 | `src/design/ui/EmptyState.tsx` | 44 | 1162 | مكوّن من نظام التصميم (UI Kit) | رُوجع | مكوّن سليم ومتناسق مع متغيرات التصميم |
| 467 | `src/design/ui/ErrorBoundary.tsx` | 84 | 3069 | مكوّن من نظام التصميم (UI Kit) | رُوجع | يلتقط الأخطاء ويعرض واجهة عربية واضحة بدون إسكات |
| 468 | `src/design/ui/IconButton.tsx` | 42 | 1223 | مكوّن من نظام التصميم (UI Kit) | رُوجع | حجمه الأساسي 44×44px وسليم |
| 469 | `src/design/ui/index.ts` | 27 | 1255 | مكوّن من نظام التصميم (UI Kit) | رُوجع | تصدير قياسي نظيف لمكونات نظام التصميم |
| 470 | `src/design/ui/ListGroup.tsx` | 152 | 4345 | مكوّن من نظام التصميم (UI Kit) | أُصلح | ضمان min-h-[44px] للزر الداخلي في صفوف onClick + trailing |
| 471 | `src/design/ui/ScreenHeader.tsx` | 55 | 1429 | مكوّن من نظام التصميم (UI Kit) | رُوجع | ترويسة سليمة ومتجاوبة مع المناطق الآمنة |
| 472 | `src/design/ui/Segmented.tsx` | 56 | 1572 | مكوّن من نظام التصميم (UI Kit) | أُصلح | رفع الارتفاع الأدنى من 40px إلى 44px وإزالة !py-1.5 |
| 473 | `src/design/ui/Select.tsx` | 357 | 13235 | مكوّن من نظام التصميم (UI Kit) | أُصلح | رفع sm والخيارات وحقل البحث إلى 44px واستبدال zIndex:80 بـ z-layer-select |
| 474 | `src/design/ui/Sheet.tsx` | 143 | 4982 | مكوّن من نظام التصميم (UI Kit) | أُصلح | رفع زر إغلاق العرض الكامل من 42px إلى 44px |
| 475 | `src/design/ui/Slider.tsx` | 155 | 4760 | مكوّن من نظام التصميم (UI Kit) | أُصلح | رفع أزرار الزيادة والنقصان من 36px إلى 44×44px |
| 476 | `src/design/ui/Surface.tsx` | 40 | 1052 | مكوّن من نظام التصميم (UI Kit) | رُوجع | سليم ويستخدم متغيرات الأسطح والحدود |
| 477 | `src/design/ui/Switch.tsx` | 39 | 1082 | مكوّن من نظام التصميم (UI Kit) | أُصلح | توسيع منطقة اللمس غير المرئية إلى >=44px مع إبقاء المسار البصري 52×30px |
| 478 | `src/design/ui/Toast.tsx` | 121 | 4425 | مكوّن من نظام التصميم (UI Kit) | أُصلح | رفع زر الإجراء إلى 44px وزر الإغلاق إلى 44×44px |
| 479 | `src/engines/audioCoordinator.ts` | 47 | 1449 | محرك الصوت أو التزامن | رُوجع | منسّق مالك الصوت بين المحرك الأساسي والخارجي؛ سليم ومرتّب |
| 480 | `src/engines/audioEngine.ts` | 513 | 16560 | محرك الصوت أو التزامن | أُصلح | معالجة `NotAllowedError` وتحذيرات الفشل في التشغيل التلقائي للمسار البديل `tryNextFallback` |
| 481 | `src/engines/externalAudioEngine.ts` | 447 | 13100 | محرك الصوت أو التزامن | أُصلح | تجاهل `AbortError` وتسجيل أخطاء جلب الكاش والتشغيل والاستئناف بوضوح |
| 482 | `src/engines/index.ts` | 16 | 485 | محرك الصوت أو التزامن | رُوجع | ملف تصدير سليم لمحركات الصوت والمزامنة |
| 483 | `src/engines/syncEngine.ts` | 309 | 9375 | محرك الصوت أو التزامن | رُوجع | تزامن O(1) بالبحث الثنائي وتنظيف المستمعين و`rAF` عند الإيقاف |
| 484 | `src/features/azkar/AzkarManageSheet.tsx` | 151 | 4907 | مكوّن/منطق ميزة متخصصة | أُصلح | ربط كل `label` بحقله عبر `htmlFor`/`id`، ومنع إغلاق النافذة أثناء الحفظ، ورفع خط حقول الفضل والمصدر إلى `text-sm` لتجنّب تكبير iOS |
| 485 | `src/features/azkar/index.ts` | 2 | 55 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير نظيف بلا ملاحظات |
| 486 | `src/features/islamiyat/index.ts` | 4 | 217 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير نظيف بلا ملاحظات |
| 487 | `src/features/islamiyat/IslamiyatArchiveView.tsx` | 583 | 22625 | مكوّن/منطق ميزة متخصصة | أُصلح | إضافة `aria-label` لزرّي الحلقة السابقة/التالية و`aria-pressed` للتلقائي والمفضلة، ورفع جميع أزرار الأرشيف والتحكم إلى حد أدنى `44px` |
| 488 | `src/features/islamiyat/IslamiyatMediaAtoms.tsx` | 115 | 3971 | مكوّن/منطق ميزة متخصصة | رُوجع | يعيد تعيين `imgFailed` عند تغيّر المصدر ويوفر fallback نظيف للصور وأيقونات الصوت |
| 489 | `src/features/islamiyat/IslamiyatWatchView.tsx` | 247 | 9884 | مكوّن/منطق ميزة متخصصة | أُصلح | تحويل تبديل وصف الفيديو من `div onClick` إلى زر `button` قابل للوصول بـ `aria-expanded`، وإضافة `aria-pressed`، ورفع جميع الأزرار إلى `44px` |
| 490 | `src/features/nasheeds/index.ts` | 4 | 194 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير نظيف بلا ملاحظات |
| 491 | `src/features/nasheeds/NasheedDetailView.tsx` | 297 | 12496 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار المفضلة ومسح البحث والتنزيل والمشاركة والتشغيل إلى `44px`، وإضافة `aria-pressed` للمفضلة |
| 492 | `src/features/nasheeds/NasheedDockedPlayer.tsx` | 242 | 9257 | مكوّن/منطق ميزة متخصصة | أُصلح | تكديس العنوان فوق الأزرار على الهاتف لمنع انضغاطه، ورفع أزرار المشغل والقفز ±15ث وزر مشاركة نافذة الفيديو إلى `44px` |
| 493 | `src/features/nasheeds/NasheedLatestView.tsx` | 185 | 7535 | مكوّن/منطق ميزة متخصصة | أُصلح | إضافة مكوّن `NasheedThumbImg` مع fallback عند فشل تحميل الصورة المصغّرة، وحراسة تنسيق التاريخ العربي ضد `Invalid Date` |
| 494 | `src/features/nowPlaying/index.ts` | 7 | 412 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير نظيف بلا ملاحظات |
| 495 | `src/features/nowPlaying/PlayerOptionsSheet.tsx` | 357 | 11778 | مكوّن/منطق ميزة متخصصة | أُصلح | إضافة `aria-pressed` لزرّي التفضيل ومؤقت النوم، ورفع مساحة لمس زر إلغاء تكرار (أ – ب) إلى `min-h-[44px]` |
| 496 | `src/features/nowPlaying/PlayerSleepTimerSheet.tsx` | 102 | 3382 | مكوّن/منطق ميزة متخصصة | أُصلح | تعطيل زر «تعيين» تلقائيًا عند إدخال قيمة فارغة أو خارج النطاق (1–240 دقيقة) |
| 497 | `src/features/nowPlaying/PlayerSurahPickerSheet.tsx` | 65 | 2393 | مكوّن/منطق ميزة متخصصة | رُوجع | أزرار `min-h-[52px]` مع `tabular-nums` واقتطاع نظيف للنصوص |
| 498 | `src/features/owner/index.ts` | 7 | 295 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير نظيف بلا ملاحظات |
| 499 | `src/features/owner/OwnerAuditTab.tsx` | 65 | 2124 | مكوّن/منطق ميزة متخصصة | أُصلح | حراسة تنسيق تاريخ السجل ضد `Invalid Date` وإضافة `tabular-nums` للعداد والتاريخ |
| 500 | `src/features/owner/OwnerErrorAlertsTab.tsx` | 359 | 14274 | مكوّن/منطق ميزة متخصصة | أُصلح | تغليف شريط التصفية `Segmented` بتمرير أفقي لمنع فيضان العرض على الهاتف، وحراسة التاريخ، وإضافة `aria-expanded` لتفاصيل الخطأ |
| 501 | `src/features/owner/OwnerOrphansTab.tsx` | 53 | 1846 | مكوّن/منطق ميزة متخصصة | أُصلح | تعطيل زر التحديث أثناء التحميل لمنع الطلبات المتكررة |
| 502 | `src/features/owner/OwnerRecitationsTab.tsx` | 92 | 3264 | مكوّن/منطق ميزة متخصصة | أُصلح | حماية `duration` بقيمة احتياطية `0` والسماح بالتفاف أزرار السطر على الشاشات الضيقة |
| 503 | `src/features/owner/OwnerUsersTab.tsx` | 273 | 10807 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع روابط معاينة قوالب البريد إلى `44px`، إضافة `aria-label` لحقل البحث و`pointer-events-none` للأيقونة، والتفاف أزرار المستخدمين على الهاتف لمنع ضغط الاسم |
| 504 | `src/features/prayer/AdhanVoiceSheet.tsx` | 241 | 9581 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار الفرض والفئة والنجوم إلى `44px`، إضافة `aria-pressed`، تحويل صف اختيار المؤذن إلى `<button>` لدعم لوحة المفاتيح، و`flex-wrap` لصف التقييم |
| 505 | `src/features/prayer/index.ts` | 10 | 503 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم (10 سطور) |
| 506 | `src/features/prayer/MonthlyPrayerPage.tsx` | 126 | 5342 | مكوّن/منطق ميزة متخصصة | رُوجع | جدول مواقيت الشهر مع `overflow-x-auto` و`tabular-nums` وتنظيف مستمع الحدث بشكل سليم |
| 507 | `src/features/prayer/PrayerCitySheet.tsx` | 101 | 3453 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع حقلي الإحداثيات اليدوية إلى `h-11 min-h-[44px]` وتكبير الخط إلى `text-sm tabular-nums` لمنع التكبير التلقائي على iOS |
| 508 | `src/features/prayer/prayerConstants.ts` | 40 | 1562 | مكوّن/منطق ميزة متخصصة | رُوجع | دوال مساعدة نقية لزوايا القبلة وتنسيق المسافة مع حماية القيم غير المنتهية |
| 509 | `src/features/prayer/PrayerMethodSheet.tsx` | 95 | 3523 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع زر «إعادة للصفر» إلى `44px`، ربط عناوين التعديل اليدوي بـ`htmlFor`/`id`، ورفع الحقول إلى `h-11 min-h-[44px]` و`text-sm` |
| 510 | `src/features/prayer/QiblaPage.tsx` | 455 | 19669 | مكوّن/منطق ميزة متخصصة | أُصلح | تسجيل خطأ طلب إذن البوصلة بـ`console.warn`، تعطيل زر تحديث GPS أثناء التحميل، ورفع زر «العودة للبوصلة الحية» إلى `44px` |
| 511 | `src/features/reader/index.ts` | 19 | 747 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم |
| 512 | `src/features/reader/ReaderDisplaySheet.tsx` | 188 | 6422 | مكوّن/منطق ميزة متخصصة | رُوجع | لوحة ضبط العرض سليمة وتستخدم مكونات التصميم القياسية ومعاينة حية بمتغيرات CSS |
| 513 | `src/features/reader/ReaderPageNavDeck.tsx` | 122 | 4959 | مكوّن/منطق ميزة متخصصة | رُوجع | أزرار التنقل بارتفاع `min-h-[50px]` واتجاهات RTL صحيحة وتسميات `aria-label` واضحة |
| 514 | `src/features/reader/ReaderPagePickerSheet.tsx` | 74 | 2184 | مكوّن/منطق ميزة متخصصة | أُصلح | إضافة `aria-current="page"` لزر الصفحة الحالية لقارئات الشاشة |
| 515 | `src/features/reader/readerPrefs.ts` | 38 | 1355 | مكوّن/منطق ميزة متخصصة | أُصلح | استبدال كتلتي `catch` الفارغتين بـ`console.warn` لتوثيق أخطاء `localStorage` |
| 516 | `src/features/reader/ReaderVerseSheet.tsx` | 101 | 2871 | مكوّن/منطق ميزة متخصصة | رُوجع | ورقة إجراءات الآية سليمة وتستخدم `Sheet` و`Surface` و`Button` القياسية |
| 517 | `src/features/reciters/index.ts` | 5 | 281 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم |
| 518 | `src/features/reciters/ReciterDetailView.tsx` | 263 | 10594 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار المفضلة ومسح البحث والتنزيل والتشغيل إلى `44px` |
| 519 | `src/features/reciters/RecitersDockedPlayer.tsx` | 170 | 6888 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع جميع أزرار المشغل والسرعة والتكرار والإغلاق والقفز `±15ث` إلى `44px` مع `flex-wrap` للهاتف |
| 520 | `src/features/reels/index.ts` | 14 | 553 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم |
| 521 | `src/features/reels/MishkahOrnaments.tsx` | 29 | 1226 | مكوّن/منطق ميزة متخصصة | رُوجع | زخارف SVG نقية مع `aria-hidden="true"` |
| 522 | `src/features/reels/ReelCommentsSheet.tsx` | 265 | 10225 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار الإعجاب والرد وإلغاء الرد والردود السريعة إلى `44px`، إضافة `aria-pressed` و`aria-label` لحقل التعليق |
| 523 | `src/features/reels/sanctuaryReflections.ts` | 176 | 7931 | مكوّن/منطق ميزة متخصصة | رُوجع | بيانات تأملات قرآنية ودالة `formatRelativeArabic` محمية ضد القيم غير المنتهية |
| 524 | `src/features/reels/SingleReelCard.tsx` | 950 | 39047 | مكوّن/منطق ميزة متخصصة | أُصلح | تحويل استيراد صورة مشكاة إلى WebP |
| 525 | `src/features/studio/index.ts` | 4 | 173 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم |
| 526 | `src/features/studio/StudioCloudFilesSheet.tsx` | 150 | 5324 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع رابط الفتح الخارجي إلى `44px` وتعطيل زر الإلغاء أثناء الحذف |
| 527 | `src/features/studio/StudioNotifyTab.tsx` | 55 | 1733 | مكوّن/منطق ميزة متخصصة | أُصلح | إضافة `aria-label` لحقلي عنوان ونص الإشعار |
| 528 | `src/features/studio/StudioProfileTab.tsx` | 157 | 5026 | مكوّن/منطق ميزة متخصصة | أُصلح | ربط عناوين الاسم والنبذة بـ`htmlFor`/`id`، إضافة `aria-label` وتكبير الخط إلى `text-sm` لجميع روابط التواصل الستة |
| 529 | `src/features/sync/index.ts` | 7 | 373 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم |
| 530 | `src/features/sync/SyncJsonPanel.tsx` | 138 | 5487 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار تبديل السياق ونسخ القالب إلى `44px` وإضافة `aria-pressed` |
| 531 | `src/features/sync/SyncSegmentsList.tsx` | 228 | 9132 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار الضبط الدقيق إلى `44px` مع `flex-wrap` و`tabular-nums` لمنع التجاوز على الهاتف |
| 532 | `src/features/sync/SyncWaveformPanel.tsx` | 421 | 14200 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار السرعة وقائمة الآية إلى `44px` وإضافة `role="slider"` ودعم الأسهم ولوحة المفاتيح لشريط الموجة الصوتية |
| 533 | `src/features/tasbeeh/index.ts` | 6 | 107 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم |
| 534 | `src/features/tasbeeh/TasbeehSheets.tsx` | 321 | 10115 | مكوّن/منطق ميزة متخصصة | أُصلح | رفع أزرار التصنيف والأهداف السريعة إلى `44px`، `aria-pressed`، منع الإغلاق أثناء الحفظ، ربط `htmlFor`/`id`، و`text-sm` لمنع تكبير iOS |
| 535 | `src/main.tsx` | 138 | 3831 | نقطة تشغيل React | أُصلح | توثيق أخطاء تسجيل وإلغاء Service Worker وPWA بـ`console.warn` بدل التجاهل الصامت |
| 536 | `src/pages/AboutPage.tsx` | 141 | 5850 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: تنظيف مؤقت النسخ عند الإغلاق وتعقيم روابط التواصل عبر sanitizeSafeHttpsUrl |
| 537 | `src/pages/AuthActionPage.tsx` | 374 | 17716 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: تسجيل أخطاء تحديث الملف والأكواد غير المتوقعة بـ console.warn |
| 538 | `src/pages/AzkarPage.tsx` | 810 | 31073 | شاشة/صفحة كاملة | أُصلح | تصفير cardIdx عند تغير categoryId، وتسجيل أخطاء الحفظ والحذف والنسخ مع تنبيه المستخدم |
| 539 | `src/pages/BooksPage.tsx` | 813 | 34543 | شاشة/صفحة كاملة | أُصلح | حراس ضد تسابق تحميل الأقسام والتفاصيل، حماية الحذف والحفظ بـ try/catch، وتعقيم روابط المرفقات بـ sanitizeSafeHttpsUrl |
| 540 | `src/pages/DuasPage.tsx` | 665 | 27246 | شاشة/صفحة كاملة | أُصلح | تنظيف مؤقت حالة النسخ عند الفك، وتسجيل أخطاء loadAllDuas والنسخ |
| 541 | `src/pages/HadithPage.tsx` | 1190 | 50617 | شاشة/صفحة كاملة | أُصلح | حارس ضد تسابق طلبات الموسوعة (encReqIdRef)، تنظيف مؤقت النسخ، وحماية فتح وحذف الكتب المحلية بـ try/catch |
| 542 | `src/pages/HomePage.tsx` | 933 | 40380 | شاشة/صفحة كاملة | أُصلح | تحويل شريط التقدم في بطاقة الرئيسية إلى scaleX وإضافة isSplashTarget لصورة القارئ |
| 543 | `src/pages/IslamiyatPage.tsx` | 1642 | 68885 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: إضافة catch لـ syncFeed والبحث وتشغيل الصوت، وحماية التنزيل والحذف بـ try/catch/finally |
| 544 | `src/pages/LegalPage.tsx` | 30 | 941 | شاشة/صفحة كاملة | رُوجع | الدفعة 5: سليم (غلاف خفيف حول LegalDocumentView) |
| 545 | `src/pages/MorePage.tsx` | 862 | 43112 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: حارس إلغاء + console.warn، تسجيل أخطاء التوثيق، تعقيم روابط قنوات الصانع (mailto/https) |
| 546 | `src/pages/NasheedsPage.tsx` | 1282 | 56823 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: تسجيل أخطاء الجلب والبحث وحماية التنزيل والحذف بـ try/catch/finally |
| 547 | `src/pages/NowPlayingPage.tsx` | 751 | 30448 | شاشة/صفحة كاملة | أُصلح | إلغاء سباق isAudioCached عند تبديل السور، تنظيف مؤقت dragPreview عند الفك، تثبيت subscribeTime بمرجع durationSecRef، وتسجيل خطأ التنزيل |
| 548 | `src/pages/OwnerPage.tsx` | 1595 | 67320 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: تنظيف مؤقتات التحديث والنسخ، إضافة .catch لليتامى والتدقيق والتنبيه التجريبي، وتسجيل الأخطاء دون إسكات التقارير |
| 549 | `src/pages/PrayerTimesPage.tsx` | 713 | 26289 | شاشة/صفحة كاملة | أُصلح | تنظيف مؤقت تحديث الصلاحيات، إضافة catch وتسجيل لأخطاء البحث عن المدن والصلاحيات الأصلية وحفظ التفضيلات |
| 550 | `src/pages/QuranIndexPage.tsx` | 754 | 30554 | شاشة/صفحة كاملة | أُصلح | حماية التنزيل والحذف ومسح الكل بـ try/catch وإشعار خطأ للمستخدم، وتسجيل أخطاء البحث وقراءة آخر قراءة |
| 551 | `src/pages/ReaderPage.tsx` | 992 | 41208 | شاشة/صفحة كاملة | أُصلح | تنظيف مؤقت التشغيل من الآية عند الفك، وتسجيل خطأ تحميل الآيات وإظهار تنبيه للمستخدم وخطأ النسخ |
| 552 | `src/pages/RecitersPage.tsx` | 754 | 32669 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: حارس سباق لـ loadCatalog، وحماية التنزيل والحذف بـ try/catch/finally مع تنبيهات |
| 553 | `src/pages/ReelsPage.tsx` | 1129 | 47128 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: إضافة .catch وتسجيل الأخطاء الصامتة للتفاعل والمشاركة والتعليقات والتخزين |
| 554 | `src/pages/SettingsPage.tsx` | 852 | 35584 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: حراس إلغاء + console.warn، try/catch لتفريغ الكاش والتحديثات والإشعارات وإذن التثبيت، تعقيم رابط APK |
| 555 | `src/pages/SharedAyahPage.tsx` | 237 | 9888 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: إضافة .catch وتنبيه عند فشل جلب الآية وتنظيف مؤقت النسخ |
| 556 | `src/pages/SharedContentPage.tsx` | 676 | 27950 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: تسجيل خطأ تحميل الأدعية وتنظيف مؤقتات النسخ عند الإغلاق |
| 557 | `src/pages/StudioPage.tsx` | 1633 | 69850 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: إصلاح تسريب objectURL بـ finally وتسجيل الأخطاء الصامتة (Drive/SHA/الحفظ/الإشعارات) |
| 558 | `src/pages/SyncStudioPage.tsx` | 69 | 2463 | شاشة/صفحة كاملة | رُوجع | الدفعة 5: سليم (غلاف خفيف يتحقق من الصلاحية والتلاوة حول SyncStudioWorkspace) |
| 559 | `src/pages/TafsirPage.tsx` | 661 | 26812 | شاشة/صفحة كاملة | أُصلح | حارس ضد تسابق تحميل السور/التفاسير (loadReqIdRef)، تنظيف مؤقت النسخ، وحماية التنزيل الكامل والحذف بـ try/catch |
| 560 | `src/pages/TasbeehPage.tsx` | 891 | 31508 | شاشة/صفحة كاملة | أُصلح | تسجيل أخطاء الكتابة للتخزين المحلي وأخطاء حفظ/حذف الأذكار السحابية |
| 561 | `src/platform/index.ts` | 383 | 12771 | تجريد خصائص المنصات الأصلية | أُصلح | توثيق أخطاء الإشعارات المحلية ومستمعي الأحداث و`getLaunchUrl` و`updateMediaSession` بـ`console.warn` |
| 562 | `src/services/adhanEngine.ts` | 402 | 11920 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إيقاف `externalAudioEngine` أيضاً عند تشغيل/استئناف الأذان لمنع تداخل الأناشيد مع الأذان + تسجيل أخطاء التشغيل |
| 563 | `src/services/appSubscriptions.ts` | 57 | 2120 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | استبدال `catch` الصامتة بتحذيرات `console.warn` لقراءة وحفظ الاشتراكات المحلية |
| 564 | `src/services/appUpdateChecker.ts` | 972 | 37150 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل تحذيرات إزالة مستمع `deltaProgress` بدلاً من إسكات الخطأ |
| 565 | `src/services/audioCache.ts` | 430 | 13000 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل تحذيرات حذف/قراءة الكاش وتنظيف التخزين مع تجاهل خطأ عدم وجود المجلد فقط |
| 566 | `src/services/communityContent.ts` | 1272 | 42550 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل تحذيرات حذف وسائط الريلز وفشل المشاهدات/المشاركات غير المرتبط بانقطاع الشبكة؛ والتحقق من استخدام معاملات ذرية في `addReelComment` و`deleteReelComment` |
| 567 | `src/services/downloadManager.ts` | 258 | 7920 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | فحص وجود `localStorage` خارج المتصفح وتسجيل تحذيرات التخزين وفحص الشبكة وفشل التنزيل |
| 568 | `src/services/errorReporter.ts` | 428 | 14000 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إزالة إسقاط الأخطاء المتزامنة، احتساب سقف الجلسة بعد نجاح الإرسال فقط، طابور إعادة محاولة عند عودة الإنترنت `online`، وتسجيل تحذيرات الفشل بدل الإسكات |
| 569 | `src/services/externalAudioCache.ts` | 127 | 3924 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تجزئة رابط الملف لمنع تصادم معرفات إشعارات التنزيل + تسجيل أخطاء JSON والتخزين والتنزيل |
| 570 | `src/services/firebase.ts` | 1337 | 42200 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | توحيد حساب الدور في `resolveRoleFromSnapshot` واستبدال `catch` الصامتة بتحذيرات `console.warn` منظمة مع الحفاظ على سلوك العمل دون اتصال |
| 571 | `src/services/firestoreAudioStore.ts` | 712 | 24200 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إلغاء روابط blob القديمة قبل استبدالها في الذاكرة (منع تسريب الذاكرة) + تسجيل أخطاء فتح IndexedDB |
| 572 | `src/services/googleDriveStore.ts` | 1600 | 57000 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل تحذير عند فشل حذف الملف المؤقت بعد تعذّر ضبط الصلاحية |
| 573 | `src/services/hadithEncService.ts` | 220 | 8160 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إضافة مهلة زمنية fetchWithTimeout لكل طلبات موسوعة الحديث وكتب السنة (15ث/45ث) |
| 574 | `src/services/islamicBooksService.ts` | 163 | 5095 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إضافة مهلة زمنية fetchWithTimeout، ترميز raw.id في الرابط الاحتياطي، وتسجيل أخطاء اللقطة |
| 575 | `src/services/islamicLibraryStore.ts` | 388 | 11586 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إعادة ضبط dbPromise عند الفشل/الإغلاق، انتظار tx.oncomplete في deleteTafsirEdition، مهلة 30ث لتخزين الكتب وتسجيل الأخطاء |
| 576 | `src/services/islamiyatApi.ts` | 762 | 25797 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | بديل timeout متوافق مع WebView القديم، تمرير الإلغاء AbortError بوضوح، وتسجيل المصادر الفاشلة |
| 577 | `src/services/islamiyatYouTube.ts` | 1010 | 39002 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إصلاح خطأ NaN في فرز التواريخ الفارغة، مهلة fetchWithTimeout بدلاً من AbortSignal.timeout، وتسجيل أخطاء RSS |
| 578 | `src/services/legalConfig.ts` | 357 | 15291 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل أخطاء قراءة وحفظ الذاكرة المحلية للوثائق القانونية |
| 579 | `src/services/localPreUploadSync.ts` | 779 | 25680 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تنظيف عنصر الصوت بـ `removeAttribute('src')` ومنع تمرير `Float32Array` منفصلة للخيط الرئيسي بعد النقل صفري النسخ وتسجيل فشل SHA-256 |
| 580 | `src/services/mediaUpload.ts` | 476 | 16006 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إضافة مهلة 5 دقائق ومعالج ontimeout لرفع XHR + تسجيل أخطاء الرمز والحذف |
| 581 | `src/services/nasheedsApi.ts` | 1268 | 40962 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | منع نداءات /api/nasheeds على الاستضافات الثابتة/الأصلية، مهلة fetchWithTimeout، وتسجيل فشل المصادر |
| 582 | `src/services/nativeAdhan.ts` | 284 | 7465 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل أخطاء إضافة أندرويد الأصلية في جدولة وتشغيل الأذان والتقاط الموقع |
| 583 | `src/services/notificationPlanner.ts` | 1092 | 36160 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | الدفعة 3 + تمرير prayerKey في onSnoozeAdhan للحفاظ على المؤذن المخصص لكل صلاة بعد التأجيل |
| 584 | `src/services/offlineLibrary.ts` | 114 | 3949 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تأخير revokeObjectURL ثانية وإرفاق رابط التنزيل بالصفحة لضمان عمل التحميل على Safari/WebView |
| 585 | `src/services/permissions.ts` | 287 | 8690 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | استخدام setTimeout/clearTimeout القياسيين وتسجيل أخطاء تحديد الموقع عبر IP وحفظ التخزين المحلي |
| 586 | `src/services/powerButtonSilence.ts` | 72 | 2394 | خدمة بيانات/شبكة/تخزين/إشعارات | رُوجع | تنظيف مستمعات الأحداث سليم وتنفيذ الإيقاف المزدوج عبر زر الطاقة/إخفاء الشاشة/Escape صحيح |
| 587 | `src/services/prayerTimes.ts` | 606 | 21119 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | التحقق من صلاحية خطوط الطول والعرض المحفوظة قبل حساب المواقيت + تسجيل خطأ قراءة التفضيلات |
| 588 | `src/services/quranSearch.ts` | 139 | 4125 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إضافة معالجة worker.onerror ومسار احتياطي آمن يمنع تعليق البحث |
| 589 | `src/services/recitationUpdates.ts` | 119 | 3859 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل أخطاء قراءة وكتابة خريطة إصدارات التلاوات في التخزين المحلي |
| 590 | `src/services/recitersApi.ts` | 281 | 8423 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | ترقية http:// إلى https:// بدون حساسية لحالة الأحرف + تسجيل أخطاء التخزين المحلي |
| 591 | `src/services/settingsStore.ts` | 143 | 4927 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | التحقق من صلاحية digitsMode (arabic/latin) + تسجيل أخطاء قراءة وحفظ الإعدادات |
| 592 | `src/services/studioActions.ts` | 614 | 20600 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تنظيف عنصر `Audio` في فحص المدة بـ `removeAttribute('src')` وتسجيل فشل التراجع وحذف الملفات القديمة وحفظ التوقيت الأولي وسجلات اليتامى |
| 593 | `src/services/tafsirService.ts` | 175 | 6050 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | إضافة مهلة 15ث لطلب تفسير السورة الفردي عبر AbortController |
| 594 | `src/services/tapSoundEngine.ts` | 388 | 13900 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل تحذيرات استئناف `AudioContext` غير المرتبطة بحظر التشغيل التلقائي |
| 595 | `src/services/userSync.ts` | 220 | 6560 | خدمة بيانات/شبكة/تخزين/إشعارات | أُصلح | تسجيل تحذيرات أخطاء المزامنة السحابية ومقابر العلامات بدلاً من `catch` الصامتة |
| 596 | `src/stores/downloadsStore.ts` | 70 | 2210 | حالة التطبيق (Zustand store) | أُصلح | تسجيل تحذير عند فشل `refreshStats` بدلاً من ابتلاع الخطأ |
| 597 | `src/stores/index.ts` | 6 | 252 | حالة التطبيق (Zustand store) | رُوجع | ملف تصدير سليم لمخازن Zustand |
| 598 | `src/stores/playerStore.ts` | 124 | 4170 | حالة التطبيق (Zustand store) | رُوجع | إدارة نظيفة لحالة المشغّل وإعادة التعيين عند حذف السورة المحددة |
| 599 | `src/stores/uiStore.ts` | 110 | 3478 | حالة التطبيق (Zustand store) | رُوجع | إدارة الإشعارات الموقوتة والنوافذ المشتركة والفيديو المصغّر بحدود واضحة |
| 600 | `src/stores/userDataStore.ts` | 122 | 3920 | حالة التطبيق (Zustand store) | أُصلح | فحص وجود `localStorage` خارج المتصفح وتسجيل تحذيرات القراءة والحفظ |
| 601 | `src/tests/adhan-azkar-delta.test.ts` | 139 | 5384 | اختبار وحدة (Vitest) | رُوجع | نظيف (4 اختبارات / 24 تأكيدات) دون skip/only أو catch فارغ |
| 602 | `src/tests/android-update.test.ts` | 254 | 10887 | اختبار وحدة (Vitest) | رُوجع | نظيف (6 اختبارات / 81 تأكيدات) دون skip/only أو catch فارغ |
| 603 | `src/tests/audit-fixes.test.ts` | 160 | 6869 | اختبار وحدة (Vitest) | رُوجع | نظيف (6 اختبارات / 42 تأكيدات) دون skip/only أو catch فارغ |
| 604 | `src/tests/background-and-audio.test.ts` | 86 | 3868 | اختبار وحدة (Vitest) | رُوجع | نظيف (7 اختبارات / 28 تأكيدات) دون skip/only أو catch فارغ |
| 605 | `src/tests/delete-bundled-recitation.test.ts` | 64 | 2402 | اختبار وحدة (Vitest) | رُوجع | نظيف (3 اختبارات / 12 تأكيدات) دون skip/only أو catch فارغ |
| 606 | `src/tests/duas-reciters-audio.test.ts` | 101 | 3729 | اختبار وحدة (Vitest) | رُوجع | نظيف (6 اختبارات / 25 تأكيدات) دون skip/only أو catch فارغ |
| 607 | `src/tests/error-reporter.test.ts` | 85 | 3892 | اختبار وحدة (Vitest) | رُوجع | يغطي التنقية والحجب والتصنيف وتنسيق التقرير؛ 6/6 اختبارات ناجحة |
| 608 | `src/tests/firestore-audio-store.test.ts` | 174 | 6173 | اختبار وحدة (Vitest) | رُوجع | نظيف (6 اختبارات / 36 تأكيدات) دون skip/only أو catch فارغ |
| 609 | `src/tests/firestore-rules.test.ts` | 142 | 8261 | اختبار وحدة (Vitest) | رُوجع | يتحقق من قيود الأدوار وبقاء `emailVerified === true` وعدم استخدام `OWNER_EMAILS`؛ 7/7 ناجحة |
| 610 | `src/tests/google-drive-store.test.ts` | 96 | 4613 | اختبار وحدة (Vitest) | رُوجع | نظيف (8 اختبارات / 36 تأكيدات) دون skip/only أو catch فارغ |
| 611 | `src/tests/islamic-library.test.ts` | 75 | 3136 | اختبار وحدة (Vitest) | رُوجع | نظيف (6 اختبارات / 22 تأكيدات) دون skip/only أو catch فارغ |
| 612 | `src/tests/islamiyat-channels.test.ts` | 55 | 2576 | اختبار وحدة (Vitest) | رُوجع | نظيف (2 اختبارات / 14 تأكيدات) دون skip/only أو catch فارغ |
| 613 | `src/tests/lazy-retry.test.ts` | 21 | 893 | اختبار وحدة (Vitest) | رُوجع | نظيف (2 اختبارات / 6 تأكيدات) دون skip/only أو catch فارغ |
| 614 | `src/tests/legal-config.test.ts` | 126 | 5712 | اختبار وحدة (Vitest) | رُوجع | نظيف (7 اختبارات / 49 تأكيدات) دون skip/only أو catch فارغ |
| 615 | `src/tests/local-audio-align.test.ts` | 115 | 4520 | اختبار وحدة (Vitest) | رُوجع | نظيف (3 اختبارات / 16 تأكيدات) دون skip/only أو catch فارغ |
| 616 | `src/tests/nav-geometry.test.ts` | 98 | 3351 | اختبار وحدة (Vitest) | رُوجع | نظيف (5 اختبارات / 25 تأكيدات) دون skip/only أو catch فارغ |
| 617 | `src/tests/offline-library.test.ts` | 118 | 4290 | اختبار وحدة (Vitest) | رُوجع | نظيف (4 اختبارات / 25 تأكيدات) دون skip/only أو catch فارغ |
| 618 | `src/tests/pdf-and-update-fixes.test.ts` | 114 | 4512 | اختبار وحدة (Vitest) | رُوجع | نظيف (4 اختبارات / 33 تأكيدات) دون skip/only أو catch فارغ |
| 619 | `src/tests/phase4.test.ts` | 30 | 1382 | اختبار وحدة (Vitest) | رُوجع | نظيف (3 اختبارات / 12 تأكيدات) دون skip/only أو catch فارغ |
| 620 | `src/tests/phase5.test.ts` | 86 | 2669 | اختبار وحدة (Vitest) | رُوجع | نظيف (5 اختبارات / 14 تأكيدات) دون skip/only أو catch فارغ |
| 621 | `src/tests/phase7.test.ts` | 80 | 2902 | اختبار وحدة (Vitest) | رُوجع | نظيف (5 اختبارات / 20 تأكيدات) دون skip/only أو catch فارغ |
| 622 | `src/tests/prayer.test.ts` | 48 | 1918 | اختبار وحدة (Vitest) | رُوجع | نظيف (3 اختبارات / 5 تأكيدات) دون skip/only أو catch فارغ |
| 623 | `src/tests/quran.test.ts` | 49 | 1700 | اختبار وحدة (Vitest) | رُوجع | نظيف (3 اختبارات / 11 تأكيدات) دون skip/only أو catch فارغ |
| 624 | `src/tests/release-and-update.test.ts` | 251 | 12324 | اختبار وحدة (Vitest) | رُوجع | نظيف (7 اختبارات / 78 تأكيدات) دون skip/only أو catch فارغ |
| 625 | `src/tests/streaming-compression.test.ts` | 106 | 4467 | اختبار وحدة (Vitest) | رُوجع | نظيف (5 اختبارات / 27 تأكيدات) دون skip/only أو catch فارغ |
| 626 | `src/tests/surah076-timing.test.ts` | 66 | 2863 | اختبار وحدة (Vitest) | رُوجع | نظيف (3 اختبارات / 21 تأكيدات) دون skip/only أو catch فارغ |
| 627 | `src/tests/sync.test.ts` | 140 | 5308 | اختبار وحدة (Vitest) | رُوجع | نظيف (7 اختبارات / 24 تأكيدات) دون skip/only أو catch فارغ |
| 628 | `src/tests/syncEngine.test.ts` | 97 | 3143 | اختبار وحدة (Vitest) | رُوجع | نظيف (5 اختبارات / 16 تأكيدات) دون skip/only أو catch فارغ |
| 629 | `src/tests/system-bars.test.ts` | 104 | 4715 | اختبار وحدة (Vitest) | رُوجع | نظيف (5 اختبارات / 33 تأكيدات) دون skip/only أو catch فارغ |
| 630 | `src/tests/theme.test.ts` | 91 | 3348 | اختبار وحدة (Vitest) | رُوجع | نظيف (4 اختبارات / 22 تأكيدات) دون skip/only أو catch فارغ (ينتج تحذير stderr حميد عند استيراد userDataStore قبل تهيئة localStorage الوهمي) |
| 631 | `src/tests/turn12-upgrades.test.ts` | 79 | 3304 | اختبار وحدة (Vitest) | رُوجع | نظيف (5 اختبارات / 18 تأكيدات) دون skip/only أو catch فارغ |
| 632 | `src/tests/turn13-upgrades.test.ts` | 94 | 4773 | اختبار وحدة (Vitest) | رُوجع | نظيف (7 اختبارات / 36 تأكيدات) دون skip/only أو catch فارغ |
| 633 | `src/tests/universal-share.test.ts` | 196 | 6861 | اختبار وحدة (Vitest) | رُوجع | نظيف (7 اختبارات / 34 تأكيدات) دون skip/only أو catch فارغ |
| 634 | `src/types/index.ts` | 472 | 9776 | تعريفات TypeScript المشتركة | رُوجع | تعريفات TypeScript مشتركة سليمة ومنظمة |
| 635 | `src/utils/arabicNumbers.ts` | 78 | 2356 | أداة/دالة مساعدة مشتركة | رُوجع | دوال تنسيق الأرقام والساعة وتطبيع العربية محمية ضد القيم غير المنتهية |
| 636 | `src/utils/ayahCardRenderer.ts` | 493 | 14693 | أداة/دالة مساعدة مشتركة | رُوجع | مولّد بطاقات الآيات عالي الدقة على Canvas مع زخارف وملاءمة تلقائية للخط |
| 637 | `src/utils/compression.ts` | 112 | 3742 | أداة/دالة مساعدة مشتركة | أُصلح | توثيق أخطاء الضغط وفك الضغط وصور WebP/JPEG بـ`console.warn` وانتظار كتابة التدفق لتفادي unhandled rejections |
| 638 | `src/utils/deviceId.ts` | 133 | 4043 | أداة/دالة مساعدة مشتركة | أُصلح | توثيق أخطاء `crypto.getRandomValues` و`localStorage` بـ`console.warn` بدل كتل `catch` الفارغة |
| 639 | `src/utils/dynamicAppIcon.ts` | 242 | 8101 | أداة/دالة مساعدة مشتركة | أُصلح | توثيق أخطاء مزامنة manifest الديناميكي بـ`console.warn` |
| 640 | `src/utils/lazyWithRetry.ts` | 91 | 2907 | أداة/دالة مساعدة مشتركة | أُصلح | توثيق أخطاء `sessionStorage` عند فحص/مسح حارس إعادة التحميل بـ`console.warn` |
| 641 | `src/utils/localAudioAlign.ts` | 595 | 19804 | أداة/دالة مساعدة مشتركة | رُوجع | خوارزمية تحليل PCM التكيفية والمحاذاة الرتيبة محمية بحدود آمنة |
| 642 | `src/utils/quranSync.ts` | 1109 | 37996 | أداة/دالة مساعدة مشتركة | أُصلح | توثيق خطأ إغلاق `AudioContext` بـ`console.warn` وتغليف `JSON.parse` الثانوي برسالة عربية واضحة |
| 643 | `src/utils/routePrefetch.ts` | 112 | 2871 | أداة/دالة مساعدة مشتركة | أُصلح | توثيق أخطاء الجلب المسبق للمسارات بـ`console.warn` |
| 644 | `src/utils/scrollLock.ts` | 53 | 1847 | أداة/دالة مساعدة مشتركة | رُوجع | قفل تمرير بعدّاد مراجع ودالة تحرير idempotent سليمة |
| 645 | `src/utils/shareApp.ts` | 135 | 4158 | أداة/دالة مساعدة مشتركة | أُصلح | إرجاع النتيجة الفعلية لـ`document.execCommand('copy')` وتوثيق أخطاء النسخ الاحتياطي بـ`console.warn` |
| 646 | `src/utils/universalShare.ts` | 587 | 20087 | أداة/دالة مساعدة مشتركة | رُوجع | تعقيم صارم للروابط (`sanitizeSafeHttpsUrl`) ومعرفات YouTube والروابط العميقة |
| 647 | `src/utils/useBottomSheetDrag.ts` | 274 | 7762 | أداة/دالة مساعدة مشتركة | رُوجع | سحب باللمس والمؤشر مع حارس `hasPointerCapture` ودعم `pointercancel` وتنظيف المؤقت |
| 648 | `src/utils/useKeyboardOpen.ts` | 133 | 4209 | أداة/دالة مساعدة مشتركة | رُوجع | كشف لوحة المفاتيح عبر `visualViewport` والاتجاه مع تنظيف كامل للمستمعين |
| 649 | `src/vite-env.d.ts` | 4 | 78 | تعريفات بيئة Vite | رُوجع | تعريفات بيئة Vite سليمة |
| 650 | `src/workers/localAudioSync.worker.ts` | 49 | 1437 | Web Worker لمعالجة خلفية | رُوجع | عامل خلفية سليم يعالج الأخطاء ويعيدها برسالة واضحة للواجهة |
| 651 | `src/workers/quranSearch.worker.ts` | 54 | 1363 | Web Worker لمعالجة خلفية | أُصلح | تحميل ديناميكي مخبّأ لـ search-index + إعادة استخدام normalizeArabicForSearch + معالجة الخطأ |
| 652 | `storage.rules` | 65 | 3191 | قواعد أمان Firebase Storage | رُوجع | متوافقة مع معرف القاعدة والصلاحيات وحدود الحجم والنوع في `firestore.rules` |
| 653 | `THIRD_PARTY_LICENSES.md` | 40 | 2126 | توثيق ورخص المشروع | رُوجع | الدفعة 21: قائمة تراخيص المكتبات والخطوط سليمة ومنظمة ✅ |
| 654 | `tools/aligner/aligner.py` | 381 | 13882 | أدوات مساعدة خارجية | أُصلح | الدفعة 18: مقارنة رمز التحقق بزمن ثابت (`hmac.compare_digest`) + تقييد روابط الصوت إلى HTTPS عام مع منع العناوين الداخلية عبر إعادة التوجيهات + تنزيل متدفق بسقف 150MB |
| 655 | `tools/aligner/Dockerfile` | 17 | 349 | أدوات مساعدة خارجية | رُوجع | الدفعة 18: سليم — صورة `python:3.11-slim` وحزم دنيا و`--no-cache-dir` ومنفذ 8080 |
| 656 | `tools/aligner/README.md` | 25 | 788 | أدوات مساعدة خارجية | رُوجع | الدفعة 18: سليم — توثيق واضح ومطابق لمتغيرات البيئة في الخادم |
| 657 | `tools/aligner/requirements.txt` | 9 | 138 | أدوات مساعدة خارجية | رُوجع | الدفعة 18: سليم — قائمة اعتماديات محددة بحدود دنيا واضحة |
| 658 | `tsconfig.json` | 31 | 644 | إعداد TypeScript | رُوجع | الدفعة 21: JSON سليم و`strict: true` واجتاز `tsc --noEmit` بنجاح ✅ |
| 659 | `vite.config.ts` | 397 | 13538 | إعداد البناء وPWA ومعالجة CSS للويب فيو القديم | أُصلح | تفعيل worker: { format: "es" } لمنع تكرار حزمة search-index (وفّر 782 KB) |

| 660 | `src/assets/images/reciter_portrait_3d_fair_1798430218741.webp` | — | 75538 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
| 661 | `src/assets/images/splash_cinema_mihrab_1798233261693.webp` | — | 118130 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
| 662 | `src/assets/images/mishkah_archway_frame_1798233262390.webp` | — | 75322 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
| 663 | `src/assets/images/mishkah_banner_wide_1798233264093.webp` | — | 82398 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
