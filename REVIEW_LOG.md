# سجل المراجعة والإصلاح والتطوير الشامل (REVIEW_LOG)

- تاريخ الجرد الأولي (المرحلة 0): 2026-12-29
- إجمالي الملفات (باستثناء `.aistudio/` و`node_modules/` و`dist/` و`.git/`): **659**
- إجمالي السطور النصية: **101,394**
- إجمالي حجم المصدر على القرص: **41.41 MB**
- حجم مجلد البناء `dist/` الحالي: **34.64 MB** (475 ملفاً)
- الأجهزة الخمسة المعتمدة (من `public/assets/images/gallery/manifest.json`): **Android، iOS، Tablet، Desktop (Windows/Linux)، macOS** + فحص عرض 320px / 375px / 412px / 768px / 1280px+
- الأدوار الثلاثة: **المستخدم (guest/user)، المالك (owner)، القارئ (reader)**

## جدول الحالات

| # | المسار | السطور | الحجم (بايت) | الوظيفة | الحالة | ملاحظات |
|---|---|---|---|---|---|---|
| 1 | `.env.example` | 11 | 227 | نموذج متغيرات البيئة | لم يُراجع | — |
| 2 | `.github/CODEOWNERS` | 2 | 14 | قالب/إعداد GitHub | لم يُراجع | — |
| 3 | `.github/dependabot.yml` | 21 | 402 | قالب/إعداد GitHub | لم يُراجع | — |
| 4 | `.github/ISSUE_TEMPLATE/bug_report.md` | 13 | 315 | قالب/إعداد GitHub | لم يُراجع | — |
| 5 | `.github/ISSUE_TEMPLATE/feature_request.md` | 9 | 179 | قالب/إعداد GitHub | لم يُراجع | — |
| 6 | `.github/PULL_REQUEST_TEMPLATE.md` | 10 | 318 | قالب/إعداد GitHub | لم يُراجع | — |
| 7 | `.github/workflows/android.yml` | 263 | 14064 | سير عمل GitHub Actions للبناء والنشر | لم يُراجع | — |
| 8 | `.github/workflows/ci.yml` | 46 | 1086 | سير عمل GitHub Actions للبناء والنشر | لم يُراجع | — |
| 9 | `.github/workflows/desktop.yml` | 225 | 10753 | سير عمل GitHub Actions للبناء والنشر | لم يُراجع | — |
| 10 | `.github/workflows/ios.yml` | 166 | 7566 | سير عمل GitHub Actions للبناء والنشر | لم يُراجع | — |
| 11 | `.github/workflows/pages.yml` | 64 | 2178 | سير عمل GitHub Actions للبناء والنشر | لم يُراجع | — |
| 12 | `.github/workflows/release.yml` | 1019 | 44332 | سير عمل GitHub Actions للبناء والنشر | لم يُراجع | — |
| 13 | `.gitignore` | 9 | 73 | استثناءات Git | لم يُراجع | — |
| 14 | `bun.lock` | — | 192456 | ملف قفل المكتبات (bun) | لم يُراجع | — |
| 15 | `capacitor.config.ts` | 39 | 790 | إعداد Capacitor للأندرويد وiOS | رُوجع | يؤكد استخدام @capacitor/splash-screen (تم الإبقاء عليه) |
| 16 | `CONTRIBUTING.md` | 31 | 2791 | توثيق ورخص المشروع | لم يُراجع | — |
| 17 | `firebase-applet-config.json` | 12 | 541 | إعدادات ربط تطبيق Firebase | لم يُراجع | — |
| 18 | `firebase-blueprint.json` | 376 | 18153 | مخطط قاعدة بيانات Firebase | لم يُراجع | — |
| 19 | `firestore.rules` | 440 | 29487 | قواعد أمان Firestore وصلاحيات الأدوار | أُصلح | تحديد سقف طول `orphans.storagePath <= 512` و`alignmentJobs.recitationId` بين 1 و128 حرفاً؛ وملاحظة فحص `reels/commentCount` في دفعة المكونات |
| 20 | `index.html` | 82 | 4819 | نقطة دخول HTML وخطوط وSplash مبكر | لم يُراجع | — |
| 21 | `LICENSE` | 11 | 630 | توثيق ورخص المشروع | لم يُراجع | — |
| 22 | `metadata.json` | 8 | 403 | بيانات التطبيق في AI Studio | لم يُراجع | — |
| 23 | `native-config/GoogleService-Info.plist` | 35 | 1148 | إعداد Firebase الأصلي لنظام iOS | لم يُراجع | — |
| 24 | `package.json` | 74 | 2282 | إعدادات الحزمة والسكربتات والمكتبات | أُصلح | حذف المكتبتين غير المستخدمتين: autoprefixer و@firebase/rules-unit-testing |
| 25 | `public/.nojekyll` | 1 | 0 | أصل عام (أيقونة/PWA/إعداد) | لم يُراجع | — |
| 26 | `public/.well-known/apple-app-site-association` | 16 | 369 | ملف التحقق من الروابط العميقة | لم يُراجع | — |
| 27 | `public/.well-known/assetlinks.json` | 11 | 227 | ملف التحقق من الروابط العميقة | لم يُراجع | — |
| 28 | `public/app-icon-512.png` | — | 334126 | أصل عام (أيقونة/PWA/إعداد) | لم يُراجع | — |
| 29 | `public/apple-touch-icon.png` | — | 50321 | أصل عام (أيقونة/PWA/إعداد) | لم يُراجع | — |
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
| 41 | `public/assets/icons/app-icon-dark-192.png` | — | 56071 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 42 | `public/assets/icons/app-icon-dark-512.webp` | — | 28120 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 43 | `public/assets/icons/app-icon-emerald-192.png` | — | 57526 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 44 | `public/assets/icons/app-icon-emerald-512.webp` | — | 27734 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 45 | `public/assets/icons/app-icon-light-192.png` | — | 53603 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 46 | `public/assets/icons/app-icon-light-512.webp` | — | 25800 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 47 | `public/assets/icons/app-icon-oled-192.png` | — | 51421 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 48 | `public/assets/icons/app-icon-oled-512.webp` | — | 28404 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 49 | `public/assets/icons/app-icon-sunset-192.png` | — | 53558 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 50 | `public/assets/icons/app-icon-sunset-512.webp` | — | 26520 | أيقونة ثيم ديناميكية للتطبيق | لم يُراجع | — |
| 51 | `public/assets/images/gallery/devices/android/01-home-emerald.webp` | — | 20702 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 52 | `public/assets/images/gallery/devices/android/02-home-dark.webp` | — | 19896 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 53 | `public/assets/images/gallery/devices/android/03-home-oled.webp` | — | 20234 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 54 | `public/assets/images/gallery/devices/android/04-home-light.webp` | — | 20936 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 55 | `public/assets/images/gallery/devices/android/05-home-sunset.webp` | — | 19798 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 56 | `public/assets/images/gallery/devices/android/06-now-emerald.webp` | — | 19106 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 57 | `public/assets/images/gallery/devices/android/07-now-dark.webp` | — | 19316 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 58 | `public/assets/images/gallery/devices/android/08-quran-emerald.webp` | — | 20908 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 59 | `public/assets/images/gallery/devices/android/09-quran-dark.webp` | — | 20652 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 60 | `public/assets/images/gallery/devices/android/10-reader-76-emerald.webp` | — | 28110 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 61 | `public/assets/images/gallery/devices/android/11-reader-76-dark.webp` | — | 27712 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 62 | `public/assets/images/gallery/devices/android/12-reader-1-light.webp` | — | 23864 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 63 | `public/assets/images/gallery/devices/android/13-reader-18-emerald.webp` | — | 26190 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 64 | `public/assets/images/gallery/devices/android/14-reader-36-oled.webp` | — | 28520 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 65 | `public/assets/images/gallery/devices/android/15-tafsir.webp` | — | 27290 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 66 | `public/assets/images/gallery/devices/android/16-hadith.webp` | — | 29016 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 67 | `public/assets/images/gallery/devices/android/17-books.webp` | — | 27970 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 68 | `public/assets/images/gallery/devices/android/18-reciters.webp` | — | 19584 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 69 | `public/assets/images/gallery/devices/android/19-nasheeds.webp` | — | 25832 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 70 | `public/assets/images/gallery/devices/android/20-islamiyat.webp` | — | 41144 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 71 | `public/assets/images/gallery/devices/android/21-reels.webp` | — | 37374 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 72 | `public/assets/images/gallery/devices/android/22-prayer.webp` | — | 21908 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 73 | `public/assets/images/gallery/devices/android/23-qibla.webp` | — | 21340 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 74 | `public/assets/images/gallery/devices/android/24-azkar.webp` | — | 20028 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 75 | `public/assets/images/gallery/devices/android/25-tasbeeh.webp` | — | 17244 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 76 | `public/assets/images/gallery/devices/desktop/01-home-emerald.webp` | — | 23300 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 77 | `public/assets/images/gallery/devices/desktop/02-home-dark.webp` | — | 22664 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 78 | `public/assets/images/gallery/devices/desktop/03-home-oled.webp` | — | 23150 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 79 | `public/assets/images/gallery/devices/desktop/04-home-light.webp` | — | 23698 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 80 | `public/assets/images/gallery/devices/desktop/05-home-sunset.webp` | — | 23644 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 81 | `public/assets/images/gallery/devices/desktop/06-now-emerald.webp` | — | 10262 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 82 | `public/assets/images/gallery/devices/desktop/07-now-dark.webp` | — | 10514 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 83 | `public/assets/images/gallery/devices/desktop/08-quran-emerald.webp` | — | 15366 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 84 | `public/assets/images/gallery/devices/desktop/09-quran-dark.webp` | — | 14716 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 85 | `public/assets/images/gallery/devices/desktop/10-reader-76-emerald.webp` | — | 21162 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 86 | `public/assets/images/gallery/devices/desktop/11-reader-76-dark.webp` | — | 20854 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 87 | `public/assets/images/gallery/devices/desktop/12-reader-1-light.webp` | — | 21470 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 88 | `public/assets/images/gallery/devices/desktop/13-reader-18-emerald.webp` | — | 19886 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 89 | `public/assets/images/gallery/devices/desktop/14-reader-36-oled.webp` | — | 23162 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 90 | `public/assets/images/gallery/devices/desktop/15-tafsir.webp` | — | 24150 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 91 | `public/assets/images/gallery/devices/desktop/16-hadith.webp` | — | 21762 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 92 | `public/assets/images/gallery/devices/desktop/17-books.webp` | — | 23556 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 93 | `public/assets/images/gallery/devices/desktop/18-reciters.webp` | — | 25750 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 94 | `public/assets/images/gallery/devices/desktop/19-nasheeds.webp` | — | 30498 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 95 | `public/assets/images/gallery/devices/desktop/20-islamiyat.webp` | — | 44444 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 96 | `public/assets/images/gallery/devices/desktop/21-reels.webp` | — | 22772 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 97 | `public/assets/images/gallery/devices/desktop/22-prayer.webp` | — | 14852 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 98 | `public/assets/images/gallery/devices/desktop/23-qibla.webp` | — | 16504 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 99 | `public/assets/images/gallery/devices/desktop/24-azkar.webp` | — | 18636 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 100 | `public/assets/images/gallery/devices/desktop/25-tasbeeh.webp` | — | 13808 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 101 | `public/assets/images/gallery/devices/ios/01-home-emerald.webp` | — | 18738 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 102 | `public/assets/images/gallery/devices/ios/02-home-dark.webp` | — | 17946 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 103 | `public/assets/images/gallery/devices/ios/03-home-oled.webp` | — | 18168 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 104 | `public/assets/images/gallery/devices/ios/04-home-light.webp` | — | 18930 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 105 | `public/assets/images/gallery/devices/ios/05-home-sunset.webp` | — | 17944 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 106 | `public/assets/images/gallery/devices/ios/06-now-emerald.webp` | — | 17528 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 107 | `public/assets/images/gallery/devices/ios/07-now-dark.webp` | — | 17766 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 108 | `public/assets/images/gallery/devices/ios/08-quran-emerald.webp` | — | 19402 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 109 | `public/assets/images/gallery/devices/ios/09-quran-dark.webp` | — | 19546 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 110 | `public/assets/images/gallery/devices/ios/10-reader-76-emerald.webp` | — | 25118 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 111 | `public/assets/images/gallery/devices/ios/11-reader-76-dark.webp` | — | 24722 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 112 | `public/assets/images/gallery/devices/ios/12-reader-1-light.webp` | — | 22376 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 113 | `public/assets/images/gallery/devices/ios/13-reader-18-emerald.webp` | — | 25512 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 114 | `public/assets/images/gallery/devices/ios/14-reader-36-oled.webp` | — | 24726 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 115 | `public/assets/images/gallery/devices/ios/15-tafsir.webp` | — | 22680 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 116 | `public/assets/images/gallery/devices/ios/16-hadith.webp` | — | 25156 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 117 | `public/assets/images/gallery/devices/ios/17-books.webp` | — | 26724 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 118 | `public/assets/images/gallery/devices/ios/18-reciters.webp` | — | 17952 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 119 | `public/assets/images/gallery/devices/ios/19-nasheeds.webp` | — | 23160 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 120 | `public/assets/images/gallery/devices/ios/20-islamiyat.webp` | — | 37506 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 121 | `public/assets/images/gallery/devices/ios/21-reels.webp` | — | 35770 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 122 | `public/assets/images/gallery/devices/ios/22-prayer.webp` | — | 19658 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 123 | `public/assets/images/gallery/devices/ios/23-qibla.webp` | — | 19888 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 124 | `public/assets/images/gallery/devices/ios/24-azkar.webp` | — | 18890 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 125 | `public/assets/images/gallery/devices/ios/25-tasbeeh.webp` | — | 17032 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 126 | `public/assets/images/gallery/devices/macos/01-home-emerald.webp` | — | 24134 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 127 | `public/assets/images/gallery/devices/macos/02-home-dark.webp` | — | 23712 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 128 | `public/assets/images/gallery/devices/macos/03-home-oled.webp` | — | 24198 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 129 | `public/assets/images/gallery/devices/macos/04-home-light.webp` | — | 24424 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 130 | `public/assets/images/gallery/devices/macos/05-home-sunset.webp` | — | 23994 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 131 | `public/assets/images/gallery/devices/macos/06-now-emerald.webp` | — | 9986 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 132 | `public/assets/images/gallery/devices/macos/07-now-dark.webp` | — | 10256 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 133 | `public/assets/images/gallery/devices/macos/08-quran-emerald.webp` | — | 15274 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 134 | `public/assets/images/gallery/devices/macos/09-quran-dark.webp` | — | 15102 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 135 | `public/assets/images/gallery/devices/macos/10-reader-76-emerald.webp` | — | 20756 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 136 | `public/assets/images/gallery/devices/macos/11-reader-76-dark.webp` | — | 20496 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 137 | `public/assets/images/gallery/devices/macos/12-reader-1-light.webp` | — | 20636 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 138 | `public/assets/images/gallery/devices/macos/13-reader-18-emerald.webp` | — | 19944 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 139 | `public/assets/images/gallery/devices/macos/14-reader-36-oled.webp` | — | 27106 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 140 | `public/assets/images/gallery/devices/macos/15-tafsir.webp` | — | 25904 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 141 | `public/assets/images/gallery/devices/macos/16-hadith.webp` | — | 25252 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 142 | `public/assets/images/gallery/devices/macos/17-books.webp` | — | 23722 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 143 | `public/assets/images/gallery/devices/macos/18-reciters.webp` | — | 26506 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 144 | `public/assets/images/gallery/devices/macos/19-nasheeds.webp` | — | 31074 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 145 | `public/assets/images/gallery/devices/macos/20-islamiyat.webp` | — | 54238 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 146 | `public/assets/images/gallery/devices/macos/21-reels.webp` | — | 24984 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 147 | `public/assets/images/gallery/devices/macos/22-prayer.webp` | — | 15724 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 148 | `public/assets/images/gallery/devices/macos/23-qibla.webp` | — | 16992 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 149 | `public/assets/images/gallery/devices/macos/24-azkar.webp` | — | 19596 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 150 | `public/assets/images/gallery/devices/macos/25-tasbeeh.webp` | — | 13068 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 151 | `public/assets/images/gallery/devices/tablet/01-home-emerald.webp` | — | 28580 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 152 | `public/assets/images/gallery/devices/tablet/02-home-dark.webp` | — | 28212 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 153 | `public/assets/images/gallery/devices/tablet/03-home-oled.webp` | — | 28506 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 154 | `public/assets/images/gallery/devices/tablet/04-home-light.webp` | — | 28890 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 155 | `public/assets/images/gallery/devices/tablet/05-home-sunset.webp` | — | 28744 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 156 | `public/assets/images/gallery/devices/tablet/06-now-emerald.webp` | — | 12644 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 157 | `public/assets/images/gallery/devices/tablet/07-now-dark.webp` | — | 12976 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 158 | `public/assets/images/gallery/devices/tablet/08-quran-emerald.webp` | — | 19442 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 159 | `public/assets/images/gallery/devices/tablet/09-quran-dark.webp` | — | 19050 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 160 | `public/assets/images/gallery/devices/tablet/10-reader-76-emerald.webp` | — | 27014 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 161 | `public/assets/images/gallery/devices/tablet/11-reader-76-dark.webp` | — | 26748 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 162 | `public/assets/images/gallery/devices/tablet/12-reader-1-light.webp` | — | 22852 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 163 | `public/assets/images/gallery/devices/tablet/13-reader-18-emerald.webp` | — | 24520 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 164 | `public/assets/images/gallery/devices/tablet/14-reader-36-oled.webp` | — | 26828 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 165 | `public/assets/images/gallery/devices/tablet/15-tafsir.webp` | — | 31724 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 166 | `public/assets/images/gallery/devices/tablet/16-hadith.webp` | — | 26684 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 167 | `public/assets/images/gallery/devices/tablet/17-books.webp` | — | 30268 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 168 | `public/assets/images/gallery/devices/tablet/18-reciters.webp` | — | 31348 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 169 | `public/assets/images/gallery/devices/tablet/19-nasheeds.webp` | — | 31746 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 170 | `public/assets/images/gallery/devices/tablet/20-islamiyat.webp` | — | 42794 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 171 | `public/assets/images/gallery/devices/tablet/21-reels.webp` | — | 24608 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 172 | `public/assets/images/gallery/devices/tablet/22-prayer.webp` | — | 18982 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 173 | `public/assets/images/gallery/devices/tablet/23-qibla.webp` | — | 22794 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 174 | `public/assets/images/gallery/devices/tablet/24-azkar.webp` | — | 23794 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 175 | `public/assets/images/gallery/devices/tablet/25-tasbeeh.webp` | — | 17710 | لقطة معرض لصفحة التنزيلات | لم يُراجع | — |
| 176 | `public/assets/images/gallery/hero-ecosystem.webp` | — | 55518 | أصل/بيان معرض صفحة التنزيلات | لم يُراجع | — |
| 177 | `public/assets/images/gallery/manifest.json` | 228 | 6228 | أصل/بيان معرض صفحة التنزيلات | لم يُراجع | — |
| 178 | `public/assets/images/gallery/montages/montage-ecosystem.webp` | — | 58568 | صورة مونتاج لصفحة التنزيلات | لم يُراجع | — |
| 179 | `public/assets/images/gallery/montages/montage-quran-suite.webp` | — | 52570 | صورة مونتاج لصفحة التنزيلات | لم يُراجع | — |
| 180 | `public/assets/images/gallery/montages/montage-themes.webp` | — | 72266 | صورة مونتاج لصفحة التنزيلات | لم يُراجع | — |
| 181 | `public/assets/images/gallery/montages/montage-worship-media.webp` | — | 65176 | صورة مونتاج لصفحة التنزيلات | لم يُراجع | — |
| 182 | `public/assets/images/gallery/tafsir-hadith.webp` | — | 43024 | أصل/بيان معرض صفحة التنزيلات | لم يُراجع | — |
| 183 | `public/assets/images/gallery/themes-duo.webp` | — | 38886 | أصل/بيان معرض صفحة التنزيلات | لم يُراجع | — |
| 184 | `public/assets/images/gallery/worship-duo.webp` | — | 38726 | أصل/بيان معرض صفحة التنزيلات | لم يُراجع | — |
| 185 | `public/assets/images/reciter-portrait-1024.avif` | — | 31465 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 186 | `public/assets/images/reciter-portrait-1024.webp` | — | 55710 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 187 | `public/assets/images/reciter-portrait-256.avif` | — | 4413 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 188 | `public/assets/images/reciter-portrait-256.webp` | — | 6736 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 189 | `public/assets/images/reciter-portrait-3d-hero.webp` | — | 98596 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 190 | `public/assets/images/reciter-portrait-512.avif` | — | 10803 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 191 | `public/assets/images/reciter-portrait-512.jpg` | — | 32062 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 192 | `public/assets/images/reciter-portrait-512.webp` | — | 18312 | صورة القارئ بدقة/صيغة متعددة | لم يُراجع | — |
| 193 | `public/assets/images/screens/azkar.webp` | — | 30404 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 194 | `public/assets/images/screens/desktop-home.webp` | — | 47082 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 195 | `public/assets/images/screens/hadith.webp` | — | 37952 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 196 | `public/assets/images/screens/home-dark.webp` | — | 29570 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 197 | `public/assets/images/screens/home.webp` | — | 30664 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 198 | `public/assets/images/screens/islamiyat.webp` | — | 59898 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 199 | `public/assets/images/screens/nasheeds.webp` | — | 36456 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 200 | `public/assets/images/screens/prayer.webp` | — | 31932 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 201 | `public/assets/images/screens/quran.webp` | — | 31620 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 202 | `public/assets/images/screens/reader.webp` | — | 43138 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 203 | `public/assets/images/screens/reels.webp` | — | 47060 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 204 | `public/assets/images/screens/tafsir.webp` | — | 38442 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 205 | `public/assets/images/screens/tasbeeh.webp` | — | 28242 | لقطة شاشة مرجعية للتطبيق | لم يُراجع | — |
| 206 | `public/assets/images/showcase/01-quran.webp` | — | 28622 | صورة عرض للتطبيق | لم يُراجع | — |
| 207 | `public/assets/images/showcase/02-audio.webp` | — | 24466 | صورة عرض للتطبيق | لم يُراجع | — |
| 208 | `public/assets/images/showcase/03-nasheeds.webp` | — | 29474 | صورة عرض للتطبيق | لم يُراجع | — |
| 209 | `public/assets/images/showcase/04-islamiyat.webp` | — | 34380 | صورة عرض للتطبيق | لم يُراجع | — |
| 210 | `public/assets/images/showcase/05-reels.webp` | — | 33552 | صورة عرض للتطبيق | لم يُراجع | — |
| 211 | `public/assets/images/showcase/06-prayer.webp` | — | 24260 | صورة عرض للتطبيق | لم يُراجع | — |
| 212 | `public/assets/images/showcase/07-azkar.webp` | — | 24744 | صورة عرض للتطبيق | لم يُراجع | — |
| 213 | `public/assets/images/showcase/08-desktop.webp` | — | 27696 | صورة عرض للتطبيق | لم يُراجع | — |
| 214 | `public/audio/adhan/adhan_alafasy_fajr.mp3` | — | 1216226 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 215 | `public/audio/adhan/adhan_hamathani.mp3` | — | 1371376 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 216 | `public/audio/adhan/adhan_imadi.mp3` | — | 1173012 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 217 | `public/audio/adhan/adhan_issam_bukhari.mp3` | — | 1179357 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 218 | `public/audio/adhan/adhan_makkah_fajr.mp3` | — | 1370413 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 219 | `public/audio/adhan/adhan_minshawi.mp3` | — | 1169610 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 220 | `public/audio/adhan/adhan_qatami.mp3` | — | 935534 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 221 | `public/audio/adhan/adhan_slimane.mp3` | — | 1250778 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 222 | `public/audio/azkar/adhan_reminder.mp3` | — | 47037 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 223 | `public/audio/azkar/azkar_evening.mp3` | — | 108669 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 224 | `public/audio/azkar/azkar_sleep.mp3` | — | 96429 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 225 | `public/audio/recitations/surah-076.mp3` | — | 3969507 | ملف صوتي مدمج (أذان/أذكار/تلاوة) | لم يُراجع | — |
| 226 | `public/data/islamic-library-snapshot.json` | 1 | 98479 | بيانات JSON ثابتة للكتالوج/التغذية | لم يُراجع | — |
| 227 | `public/data/islamiyat-feed.json` | 1 | 531334 | بيانات JSON ثابتة للكتالوج/التغذية | لم يُراجع | — |
| 228 | `public/download.html` | 3375 | 122003 | صفحة النشر والتنزيلات | لم يُراجع | — |
| 229 | `public/email-templates/reset-password.html` | 92 | 6641 | قالب بريد إلكتروني للمصادقة | لم يُراجع | — |
| 230 | `public/email-templates/verify-email.html` | 79 | 5517 | قالب بريد إلكتروني للمصادقة | لم يُراجع | — |
| 231 | `public/favicon.ico` | — | 32038 | أصل عام (أيقونة/PWA/إعداد) | لم يُراجع | — |
| 232 | `public/icon.svg` | 65 | 3262 | أصل عام (أيقونة/PWA/إعداد) | لم يُراجع | — |
| 233 | `public/pwa-192x192.png` | — | 56071 | أصل عام (أيقونة/PWA/إعداد) | لم يُراجع | — |
| 234 | `public/pwa-maskable-512x512.png` | — | 334126 | أصل عام (أيقونة/PWA/إعداد) | لم يُراجع | — |
| 235 | `README.md` | 79 | 9211 | توثيق ورخص المشروع | لم يُراجع | — |
| 236 | `resources/icon-background.png` | — | 89087 | أيقونة أو Splash أصلية لـ Capacitor | لم يُراجع | — |
| 237 | `resources/icon-foreground.png` | — | 708770 | أيقونة أو Splash أصلية لـ Capacitor | لم يُراجع | — |
| 238 | `resources/icon-master.png` | — | 537664 | أيقونة أو Splash أصلية لـ Capacitor | لم يُراجع | — |
| 239 | `resources/icon-only.png` | — | 1128099 | أيقونة أو Splash أصلية لـ Capacitor | لم يُراجع | — |
| 240 | `resources/icon.png` | — | 1186070 | أيقونة أو Splash أصلية لـ Capacitor | لم يُراجع | — |
| 241 | `resources/splash-dark.png` | — | 309051 | أيقونة أو Splash أصلية لـ Capacitor | لم يُراجع | — |
| 242 | `resources/splash.png` | — | 309292 | أيقونة أو Splash أصلية لـ Capacitor | لم يُراجع | — |
| 243 | `scripts/android-native/AdhanAlarmReceiver.java` | 576 | 25861 | كود Java أصلي لنظام أندرويد | لم يُراجع | — |
| 244 | `scripts/android-native/AdhanPlaybackService.java` | 389 | 14468 | كود Java أصلي لنظام أندرويد | لم يُراجع | — |
| 245 | `scripts/android-native/DeltaUpdatePlugin.java` | 652 | 28115 | كود Java أصلي لنظام أندرويد | لم يُراجع | — |
| 246 | `scripts/android-native/MediaKeepAliveService.java` | 324 | 12984 | كود Java أصلي لنظام أندرويد | لم يُراجع | — |
| 247 | `scripts/android-native/NativeAdhanPlugin.java` | 537 | 21542 | كود Java أصلي لنظام أندرويد | لم يُراجع | — |
| 248 | `scripts/android-native/NativeGoogleAuthPlugin.java` | 331 | 13760 | كود Java أصلي لنظام أندرويد | لم يُراجع | — |
| 249 | `scripts/audit-a11y.mjs` | 142 | 4102 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 250 | `scripts/audit-density.mjs` | 305 | 10365 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 251 | `scripts/bootstrap-owner.mjs` | 45 | 2039 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 252 | `scripts/build-cities.mjs` | 38 | 1355 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 253 | `scripts/build-update-pack.mjs` | 300 | 9475 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 254 | `scripts/capture-qa-v3.mjs` | 226 | 7078 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 255 | `scripts/check-contrast.mjs` | 134 | 3874 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 256 | `scripts/configure-android-release.mjs` | 854 | 35420 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 257 | `scripts/configure-ios-audio.mjs` | 219 | 8372 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 258 | `scripts/generate-assets.mjs` | 217 | 7677 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 259 | `scripts/generate-quran-bundle.mjs` | 84 | 2563 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 260 | `scripts/generate-release-gallery.mjs` | 635 | 29249 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 261 | `scripts/lint-design.mjs` | 157 | 5124 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 262 | `scripts/migrate-maker.mjs` | 36 | 1235 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 263 | `scripts/migrate-timings-v3.mjs` | 124 | 4105 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 264 | `scripts/publish-release-asset.mjs` | 452 | 15764 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 265 | `scripts/set-role.mjs` | 89 | 2416 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 266 | `scripts/set-version.mjs` | 185 | 6032 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 267 | `scripts/split-quran-surahs.mjs` | 77 | 1998 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 268 | `scripts/sync-islamiyat-feed.mjs` | 218 | 11326 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 269 | `scripts/verify-quran.mjs` | 92 | 3153 | سكربت بناء/تدقيق/نشر/إدارة | لم يُراجع | — |
| 270 | `server.ts` | 2443 | 99400 | خادم Express + API + بث Drive ووسيط التطوير | أُصلح | تحويل تنزيل التحديثات إلى تدفق `Readable.fromWeb` بمؤقت اتصال فقط، منع كتابة بصمات manifest أقدم فوق الإصدار الحي، حذف `deltaSha256` الميت، توحيد `normalize` للبحث، سقف لخريطة `islamiyatSyncRateMap`، وتسجيل أخطاء الملفات غير `ENOENT` |
| 271 | `src-tauri/build.rs` | 4 | 39 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 272 | `src-tauri/capabilities/default.json` | 8 | 210 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 273 | `src-tauri/Cargo.toml` | 19 | 466 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 274 | `src-tauri/icons/128x128.png` | — | 41220 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 275 | `src-tauri/icons/128x128@2x.png` | — | 106894 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 276 | `src-tauri/icons/32x32.png` | — | 18678 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 277 | `src-tauri/icons/icon.icns` | — | 860911 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 278 | `src-tauri/icons/icon.ico` | — | 178936 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 279 | `src-tauri/icons/icon.png` | — | 366070 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 280 | `src-tauri/src/lib.rs` | 7 | 193 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 281 | `src-tauri/src/main.rs` | 6 | 118 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 282 | `src-tauri/tauri.conf.json` | 43 | 1535 | مشروع سطح المكتب Tauri (Windows/Linux/macOS) | لم يُراجع | — |
| 283 | `src/App.tsx` | 1937 | 71618 | المكوّن الجذري والتوجيه وربط الصوت/الأحداث | أُصلح | حفظ prayerKey لكل الصلوات الخمس في الإشعار والتأجيل، إيقاف externalAudioEngine عند الضغط المزدوج على زر الطاقة، إضافة settings.theme لـ MediaSession deps، وتسجيل أخطاء المصادقة والتوقيت والتخزين واسترداد الصوت |
| 284 | `src/assets/images/app_icon_dark_fair_1798430220088.jpg` | — | 537664 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 285 | `src/assets/images/app_icon_emerald_fair_1798430222482.jpg` | — | 559485 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 286 | `src/assets/images/app_icon_light_fair_1798430219502.jpg` | — | 510674 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 287 | `src/assets/images/app_icon_oled_fair_1798430220999.jpg` | — | 543903 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 288 | `src/assets/images/app_icon_sunset_fair_1798430222334.jpg` | — | 525940 | صورة مدمجة عبر import داخل التطبيق | حُذف | غير مستخدم في أي ملف بالمشروع (0 إشارات) |
| 289 | `src/assets/images/mishkah_archway_frame_1798233262390.jpg` | — | 124802 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (125→75 KB) |
| 290 | `src/assets/images/mishkah_banner_wide_1798233264093.jpg` | — | 124782 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (125→82 KB) |
| 291 | `src/assets/images/reciter_portrait_3d_fair_1798430218741.jpg` | — | 596744 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (596→75 KB) |
| 292 | `src/assets/images/reciter_portrait_cutout.webp` | — | 78846 | صورة مدمجة عبر import داخل التطبيق | لم يُراجع | — |
| 293 | `src/assets/images/splash_cinema_mihrab_1798233261693.jpg` | — | 169433 | صورة مدمجة عبر import داخل التطبيق | حُذف | استُبدل بنسخة WebP مضغوطة (169→118 KB) |
| 294 | `src/brand/BrandMark.tsx` | 123 | 4275 | شعار وهوية بصرية برمجية | لم يُراجع | — |
| 295 | `src/brand/index.ts` | 5 | 204 | شعار وهوية بصرية برمجية | لم يُراجع | — |
| 296 | `src/brand/MakerSignature.tsx` | 228 | 7961 | شعار وهوية بصرية برمجية | لم يُراجع | — |
| 297 | `src/components/AdhanControlBar.tsx` | 451 | 19333 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 298 | `src/components/AppShareSheet.tsx` | 236 | 9316 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 299 | `src/components/AppUpdateModal.tsx` | 387 | 16795 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 300 | `src/components/AuthSheet.tsx` | 353 | 16163 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 301 | `src/components/CameraZoomArcDial.tsx` | 617 | 20446 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 302 | `src/components/ContentStudioManager.tsx` | 556 | 21693 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 303 | `src/components/icons/Library3DIcon.tsx` | 113 | 3859 | مكوّن أيقونة مخصصة | لم يُراجع | — |
| 304 | `src/components/InAppPdfReader.tsx` | 483 | 18284 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 305 | `src/components/IslamiyatMiniPlayer.tsx` | 122 | 4996 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 306 | `src/components/layout/AppShell.tsx` | 203 | 7323 | مكوّن هيكل وتنقل رئيسي | أُصلح | تسجيل أخطاء قراءة/حفظ حالة طي القائمة الجانبية في localStorage |
| 307 | `src/components/layout/BottomNav.tsx` | 569 | 20672 | مكوّن هيكل وتنقل رئيسي | أُصلح | تثبيت ResizeObserver بمراجع refs لمنع إعادة إنشائه مع كل تنقل أو سحب، وتسجيل رفض document.fonts.ready |
| 308 | `src/components/layout/ExternalMiniPlayer.tsx` | 221 | 9104 | مكوّن هيكل وتنقل رئيسي | أُصلح | إصلاح بقاء --miniplayer-height عالقًا على 78px عبر ملكية واضحة وإعادة تعيين إلى 0px عند الإخفاء أو الفك |
| 309 | `src/components/layout/index.ts` | 5 | 162 | مكوّن هيكل وتنقل رئيسي | لم يُراجع | — |
| 310 | `src/components/layout/MiniPlayer.tsx` | 230 | 10425 | مكوّن هيكل وتنقل رئيسي | أُصلح | مزامنة ملكية --miniplayer-height مع ExternalMiniPlayer وإعادة التعيين إلى 0px عند الفك |
| 311 | `src/components/layout/navGeometry.ts` | 292 | 10234 | مكوّن هيكل وتنقل رئيسي | لم يُراجع | — |
| 312 | `src/components/layout/RouteTransition.tsx` | 26 | 682 | مكوّن هيكل وتنقل رئيسي | رُوجع | سليم وبسيط (26 سطرًا) |
| 313 | `src/components/layout/SideRail.tsx` | 807 | 30199 | مكوّن هيكل وتنقل رئيسي | رُوجع | سليم: ينظف ResizeObserver ومستمع keydown ويعيد ضبط avatarError ويخفي مسارات القارئ/المالك لغير المخولين |
| 314 | `src/components/LegalAdminEditor.tsx` | 406 | 15762 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 315 | `src/components/LegalDocumentView.tsx` | 550 | 22002 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 316 | `src/components/LegalSheet.tsx` | 43 | 985 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 317 | `src/components/LocalSyncFloatingBar.tsx` | 70 | 2907 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 318 | `src/components/LogoutSheet.tsx` | 161 | 5322 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 319 | `src/components/NotificationPromptSheet.tsx` | 251 | 9691 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 320 | `src/components/OnboardingSheet.tsx` | 333 | 12187 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 321 | `src/components/OwnerAdhanManager.tsx` | 507 | 19590 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 322 | `src/components/PWAInstallButton.tsx` | 122 | 3946 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 323 | `src/components/QiblaKaaba3D.tsx` | 975 | 33485 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 324 | `src/components/RecitationUpdateBanner.tsx` | 190 | 7765 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 325 | `src/components/ReciterImageEditor.tsx` | 297 | 10624 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 326 | `src/components/ReciterPortrait.tsx` | 329 | 12589 | مكوّن واجهة مشترك/نافذة | أُصلح | تحويل استيراد صورة القارئ إلى WebP (وفّر ~508 KB) |
| 327 | `src/components/ReelUploadSheet.tsx` | 778 | 29304 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 328 | `src/components/SakinaVideoPlayer.tsx` | 868 | 33572 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 329 | `src/components/ShareCardModal.tsx` | 330 | 12301 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 330 | `src/components/SleepOverlay.tsx` | 107 | 3523 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 331 | `src/components/SplashScreen.tsx` | 699 | 26188 | مكوّن واجهة مشترك/نافذة | أُصلح | تحويل استيراد صورتي القارئ والمحراب إلى WebP |
| 332 | `src/components/SyncCalibrationSheet.tsx` | 204 | 6373 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 333 | `src/components/SyncStudioOverlay.tsx` | 1413 | 51547 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 334 | `src/components/TapSoundSheet.tsx` | 184 | 7319 | مكوّن واجهة مشترك/نافذة | لم يُراجع | — |
| 335 | `src/data/adhanVoices.ts` | 730 | 26181 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 336 | `src/data/azkarDatabase.ts` | 2278 | 140907 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 337 | `src/data/azkarService.ts` | 204 | 5906 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 338 | `src/data/bundledRecitations.ts` | 206 | 7174 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 339 | `src/data/duasDatabase.ts` | 282 | 20602 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 340 | `src/data/hadithDatabase.ts` | 598 | 37213 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 341 | `src/data/qiblaKaabaPalette.ts` | 29 | 913 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 342 | `src/data/quran/quran-uthmani.json` | 1 | 1584113 | بيانات المصحف/فهرس البحث | لم يُراجع | — |
| 343 | `src/data/quran/search-index.json` | 1 | 789287 | بيانات المصحف/فهرس البحث | لم يُراجع | — |
| 344 | `src/data/quran/surahs-meta.json` | 1513 | 31916 | بيانات المصحف/فهرس البحث | لم يُراجع | — |
| 345 | `src/data/quran/surahs/1.json` | 1 | 808 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 346 | `src/data/quran/surahs/10.json` | 1 | 35213 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 347 | `src/data/quran/surahs/100.json` | 1 | 1116 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 348 | `src/data/quran/surahs/101.json` | 1 | 1054 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 349 | `src/data/quran/surahs/102.json` | 1 | 817 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 350 | `src/data/quran/surahs/103.json` | 1 | 402 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 351 | `src/data/quran/surahs/104.json` | 1 | 921 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 352 | `src/data/quran/surahs/105.json` | 1 | 589 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 353 | `src/data/quran/surahs/106.json` | 1 | 468 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 354 | `src/data/quran/surahs/107.json` | 1 | 723 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 355 | `src/data/quran/surahs/108.json` | 1 | 298 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 356 | `src/data/quran/surahs/109.json` | 1 | 631 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 357 | `src/data/quran/surahs/11.json` | 1 | 36865 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 358 | `src/data/quran/surahs/110.json` | 1 | 441 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 359 | `src/data/quran/surahs/111.json` | 1 | 533 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 360 | `src/data/quran/surahs/112.json` | 1 | 354 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 361 | `src/data/quran/surahs/113.json` | 1 | 493 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 362 | `src/data/quran/surahs/114.json` | 1 | 545 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 363 | `src/data/quran/surahs/12.json` | 1 | 34217 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 364 | `src/data/quran/surahs/13.json` | 1 | 16214 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 365 | `src/data/quran/surahs/14.json` | 1 | 16394 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 366 | `src/data/quran/surahs/15.json` | 1 | 15522 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 367 | `src/data/quran/surahs/16.json` | 1 | 36813 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 368 | `src/data/quran/surahs/17.json` | 1 | 31286 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 369 | `src/data/quran/surahs/18.json` | 1 | 30952 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 370 | `src/data/quran/surahs/19.json` | 1 | 19981 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 371 | `src/data/quran/surahs/2.json` | 1 | 117052 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 372 | `src/data/quran/surahs/20.json` | 1 | 27559 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 373 | `src/data/quran/surahs/21.json` | 1 | 24916 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 374 | `src/data/quran/surahs/22.json` | 1 | 24636 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 375 | `src/data/quran/surahs/23.json` | 1 | 22755 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 376 | `src/data/quran/surahs/24.json` | 1 | 25838 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 377 | `src/data/quran/surahs/25.json` | 1 | 18509 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 378 | `src/data/quran/surahs/26.json` | 1 | 31730 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 379 | `src/data/quran/surahs/27.json` | 1 | 23170 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 380 | `src/data/quran/surahs/28.json` | 1 | 27596 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 381 | `src/data/quran/surahs/29.json` | 1 | 20070 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 382 | `src/data/quran/surahs/3.json` | 1 | 68004 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 383 | `src/data/quran/surahs/30.json` | 1 | 16481 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 384 | `src/data/quran/surahs/31.json` | 1 | 10160 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 385 | `src/data/quran/surahs/32.json` | 1 | 7490 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 386 | `src/data/quran/surahs/33.json` | 1 | 25925 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 387 | `src/data/quran/surahs/34.json` | 1 | 16701 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 388 | `src/data/quran/surahs/35.json` | 1 | 14865 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 389 | `src/data/quran/surahs/36.json` | 1 | 15608 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 390 | `src/data/quran/surahs/37.json` | 1 | 22867 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 391 | `src/data/quran/surahs/38.json` | 1 | 15985 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 392 | `src/data/quran/surahs/39.json` | 1 | 22768 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 393 | `src/data/quran/surahs/4.json` | 1 | 72108 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 394 | `src/data/quran/surahs/40.json` | 1 | 23969 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 395 | `src/data/quran/surahs/41.json` | 1 | 15797 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 396 | `src/data/quran/surahs/42.json` | 1 | 16368 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 397 | `src/data/quran/surahs/43.json` | 1 | 18196 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 398 | `src/data/quran/surahs/44.json` | 1 | 8282 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 399 | `src/data/quran/surahs/45.json` | 1 | 9898 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 400 | `src/data/quran/surahs/46.json` | 1 | 12197 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 401 | `src/data/quran/surahs/47.json` | 1 | 11379 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 402 | `src/data/quran/surahs/48.json` | 1 | 11162 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 403 | `src/data/quran/surahs/49.json` | 1 | 6917 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 404 | `src/data/quran/surahs/5.json` | 1 | 53835 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 405 | `src/data/quran/surahs/50.json` | 1 | 7907 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 406 | `src/data/quran/surahs/51.json` | 1 | 8576 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 407 | `src/data/quran/surahs/52.json` | 1 | 7296 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 408 | `src/data/quran/surahs/53.json` | 1 | 8374 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 409 | `src/data/quran/surahs/54.json` | 1 | 8230 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 410 | `src/data/quran/surahs/55.json` | 1 | 9867 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 411 | `src/data/quran/surahs/56.json` | 1 | 10785 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 412 | `src/data/quran/surahs/57.json` | 1 | 11326 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 413 | `src/data/quran/surahs/58.json` | 1 | 9146 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 414 | `src/data/quran/surahs/59.json` | 1 | 8815 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 415 | `src/data/quran/surahs/6.json` | 1 | 58509 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 416 | `src/data/quran/surahs/60.json` | 1 | 6814 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 417 | `src/data/quran/surahs/61.json` | 1 | 4413 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 418 | `src/data/quran/surahs/62.json` | 1 | 3495 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 419 | `src/data/quran/surahs/63.json` | 1 | 3686 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 420 | `src/data/quran/surahs/64.json` | 1 | 5093 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 421 | `src/data/quran/surahs/65.json` | 1 | 5455 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 422 | `src/data/quran/surahs/66.json` | 1 | 4931 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 423 | `src/data/quran/surahs/67.json` | 1 | 6625 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 424 | `src/data/quran/surahs/68.json` | 1 | 7262 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 425 | `src/data/quran/surahs/69.json` | 1 | 6600 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 426 | `src/data/quran/surahs/7.json` | 1 | 66425 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 427 | `src/data/quran/surahs/70.json` | 1 | 5655 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 428 | `src/data/quran/surahs/71.json` | 1 | 4962 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 429 | `src/data/quran/surahs/72.json` | 1 | 5641 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 430 | `src/data/quran/surahs/73.json` | 1 | 4211 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 431 | `src/data/quran/surahs/74.json` | 1 | 6459 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 432 | `src/data/quran/surahs/75.json` | 1 | 4402 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 433 | `src/data/quran/surahs/76.json` | 1 | 5519 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 434 | `src/data/quran/surahs/77.json` | 1 | 5359 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 435 | `src/data/quran/surahs/78.json` | 1 | 4689 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 436 | `src/data/quran/surahs/79.json` | 1 | 4987 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 437 | `src/data/quran/surahs/8.json` | 1 | 24736 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 438 | `src/data/quran/surahs/80.json` | 1 | 4003 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 439 | `src/data/quran/surahs/81.json` | 1 | 2880 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 440 | `src/data/quran/surahs/82.json` | 1 | 2088 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 441 | `src/data/quran/surahs/83.json` | 1 | 4441 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 442 | `src/data/quran/surahs/84.json` | 1 | 2811 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 443 | `src/data/quran/surahs/85.json` | 1 | 2719 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 444 | `src/data/quran/surahs/86.json` | 1 | 1689 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 445 | `src/data/quran/surahs/87.json` | 1 | 1968 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 446 | `src/data/quran/surahs/88.json` | 1 | 2566 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 447 | `src/data/quran/surahs/89.json` | 1 | 3561 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 448 | `src/data/quran/surahs/9.json` | 1 | 49654 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 449 | `src/data/quran/surahs/90.json` | 1 | 2178 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 450 | `src/data/quran/surahs/91.json` | 1 | 1576 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 451 | `src/data/quran/surahs/92.json` | 1 | 2133 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 452 | `src/data/quran/surahs/93.json` | 1 | 1116 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 453 | `src/data/quran/surahs/94.json` | 1 | 728 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 454 | `src/data/quran/surahs/95.json` | 1 | 939 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 455 | `src/data/quran/surahs/96.json` | 1 | 1942 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 456 | `src/data/quran/surahs/97.json` | 1 | 670 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 457 | `src/data/quran/surahs/98.json` | 1 | 1965 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 458 | `src/data/quran/surahs/99.json` | 1 | 945 | بيانات سورة قرآنية مفصولة (JSON) | لم يُراجع | — |
| 459 | `src/data/quranData.ts` | 65 | 1913 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 460 | `src/data/surah076Timing.ts` | 196 | 8172 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 461 | `src/data/worldCities.json` | 1 | 372471 | قاعدة بيانات محلية (أذكار/أدعية/حديث/مدن/أذان) | لم يُراجع | — |
| 462 | `src/design/theme.ts` | 184 | 6514 | ملف ثيم/متغيرات نظام التصميم | لم يُراجع | — |
| 463 | `src/design/tokens.css` | 2973 | 88313 | ملف ثيم/متغيرات نظام التصميم | لم يُراجع | — |
| 464 | `src/design/ui/Button.tsx` | 60 | 1796 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 465 | `src/design/ui/Chip.tsx` | 32 | 954 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 466 | `src/design/ui/EmptyState.tsx` | 44 | 1162 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 467 | `src/design/ui/ErrorBoundary.tsx` | 84 | 3069 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 468 | `src/design/ui/IconButton.tsx` | 42 | 1223 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 469 | `src/design/ui/index.ts` | 27 | 1255 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 470 | `src/design/ui/ListGroup.tsx` | 152 | 4326 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 471 | `src/design/ui/ScreenHeader.tsx` | 55 | 1429 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 472 | `src/design/ui/Segmented.tsx` | 56 | 1581 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 473 | `src/design/ui/Select.tsx` | 358 | 13227 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 474 | `src/design/ui/Sheet.tsx` | 143 | 4982 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 475 | `src/design/ui/Slider.tsx` | 155 | 4718 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 476 | `src/design/ui/Surface.tsx` | 40 | 1052 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 477 | `src/design/ui/Switch.tsx` | 39 | 998 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 478 | `src/design/ui/Toast.tsx` | 121 | 4359 | مكوّن من نظام التصميم (UI Kit) | لم يُراجع | — |
| 479 | `src/engines/audioCoordinator.ts` | 47 | 1449 | محرك الصوت أو التزامن | رُوجع | منسّق مالك الصوت بين المحرك الأساسي والخارجي؛ سليم ومرتّب |
| 480 | `src/engines/audioEngine.ts` | 513 | 16560 | محرك الصوت أو التزامن | أُصلح | معالجة `NotAllowedError` وتحذيرات الفشل في التشغيل التلقائي للمسار البديل `tryNextFallback` |
| 481 | `src/engines/externalAudioEngine.ts` | 447 | 13100 | محرك الصوت أو التزامن | أُصلح | تجاهل `AbortError` وتسجيل أخطاء جلب الكاش والتشغيل والاستئناف بوضوح |
| 482 | `src/engines/index.ts` | 16 | 485 | محرك الصوت أو التزامن | لم يُراجع | — |
| 483 | `src/engines/syncEngine.ts` | 309 | 9375 | محرك الصوت أو التزامن | رُوجع | تزامن O(1) بالبحث الثنائي وتنظيف المستمعين و`rAF` عند الإيقاف |
| 484 | `src/features/azkar/AzkarManageSheet.tsx` | 144 | 4480 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 485 | `src/features/azkar/index.ts` | 2 | 55 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 486 | `src/features/islamiyat/index.ts` | 4 | 217 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 487 | `src/features/islamiyat/IslamiyatArchiveView.tsx` | 578 | 22026 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 488 | `src/features/islamiyat/IslamiyatMediaAtoms.tsx` | 115 | 3971 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 489 | `src/features/islamiyat/IslamiyatWatchView.tsx` | 244 | 9611 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 490 | `src/features/nasheeds/index.ts` | 4 | 194 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 491 | `src/features/nasheeds/NasheedDetailView.tsx` | 297 | 12307 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 492 | `src/features/nasheeds/NasheedDockedPlayer.tsx` | 243 | 8874 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 493 | `src/features/nasheeds/NasheedLatestView.tsx` | 160 | 6837 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 494 | `src/features/nowPlaying/index.ts` | 7 | 412 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 495 | `src/features/nowPlaying/PlayerOptionsSheet.tsx` | 356 | 11674 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 496 | `src/features/nowPlaying/PlayerSleepTimerSheet.tsx` | 97 | 3160 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 497 | `src/features/nowPlaying/PlayerSurahPickerSheet.tsx` | 65 | 2393 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 498 | `src/features/owner/index.ts` | 7 | 295 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 499 | `src/features/owner/OwnerAuditTab.tsx` | 60 | 1913 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 500 | `src/features/owner/OwnerErrorAlertsTab.tsx` | 354 | 13977 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 501 | `src/features/owner/OwnerOrphansTab.tsx` | 54 | 1827 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 502 | `src/features/owner/OwnerRecitationsTab.tsx` | 93 | 3237 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 503 | `src/features/owner/OwnerUsersTab.tsx` | 273 | 10614 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 504 | `src/features/prayer/AdhanVoiceSheet.tsx` | 237 | 9303 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 505 | `src/features/prayer/index.ts` | 10 | 503 | مكوّن/منطق ميزة متخصصة | رُوجع | ملف تصدير سليم (10 سطور) |
| 506 | `src/features/prayer/MonthlyPrayerPage.tsx` | 126 | 5342 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 507 | `src/features/prayer/PrayerCitySheet.tsx` | 101 | 3401 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 508 | `src/features/prayer/prayerConstants.ts` | 40 | 1562 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 509 | `src/features/prayer/PrayerMethodSheet.tsx` | 92 | 3354 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 510 | `src/features/prayer/QiblaPage.tsx` | 453 | 19511 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 511 | `src/features/reader/index.ts` | 19 | 747 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 512 | `src/features/reader/ReaderDisplaySheet.tsx` | 188 | 6422 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 513 | `src/features/reader/ReaderPageNavDeck.tsx` | 122 | 4959 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 514 | `src/features/reader/ReaderPagePickerSheet.tsx` | 73 | 2124 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 515 | `src/features/reader/readerPrefs.ts` | 38 | 1213 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 516 | `src/features/reader/ReaderVerseSheet.tsx` | 101 | 2871 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 517 | `src/features/reciters/index.ts` | 5 | 281 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 518 | `src/features/reciters/ReciterDetailView.tsx` | 263 | 10529 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 519 | `src/features/reciters/RecitersDockedPlayer.tsx` | 170 | 6720 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 520 | `src/features/reels/index.ts` | 14 | 553 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 521 | `src/features/reels/MishkahOrnaments.tsx` | 29 | 1226 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 522 | `src/features/reels/ReelCommentsSheet.tsx` | 263 | 10002 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 523 | `src/features/reels/sanctuaryReflections.ts` | 176 | 7931 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 524 | `src/features/reels/SingleReelCard.tsx` | 950 | 39047 | مكوّن/منطق ميزة متخصصة | أُصلح | تحويل استيراد صورة مشكاة إلى WebP |
| 525 | `src/features/studio/index.ts` | 4 | 173 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 526 | `src/features/studio/StudioCloudFilesSheet.tsx` | 150 | 5239 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 527 | `src/features/studio/StudioNotifyTab.tsx` | 53 | 1645 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 528 | `src/features/studio/StudioProfileTab.tsx` | 149 | 4626 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 529 | `src/features/sync/index.ts` | 7 | 373 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 530 | `src/features/sync/SyncJsonPanel.tsx` | 136 | 5371 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 531 | `src/features/sync/SyncSegmentsList.tsx` | 228 | 8994 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 532 | `src/features/sync/SyncWaveformPanel.tsx` | 398 | 13199 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 533 | `src/features/tasbeeh/index.ts` | 6 | 107 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 534 | `src/features/tasbeeh/TasbeehSheets.tsx` | 317 | 9846 | مكوّن/منطق ميزة متخصصة | لم يُراجع | — |
| 535 | `src/main.tsx` | 132 | 3563 | نقطة تشغيل React | لم يُراجع | — |
| 536 | `src/pages/AboutPage.tsx` | 141 | 5850 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: تنظيف مؤقت النسخ عند الإغلاق وتعقيم روابط التواصل عبر sanitizeSafeHttpsUrl |
| 537 | `src/pages/AuthActionPage.tsx` | 374 | 17716 | شاشة/صفحة كاملة | أُصلح | الدفعة 5: تسجيل أخطاء تحديث الملف والأكواد غير المتوقعة بـ console.warn |
| 538 | `src/pages/AzkarPage.tsx` | 810 | 31073 | شاشة/صفحة كاملة | أُصلح | تصفير cardIdx عند تغير categoryId، وتسجيل أخطاء الحفظ والحذف والنسخ مع تنبيه المستخدم |
| 539 | `src/pages/BooksPage.tsx` | 813 | 34543 | شاشة/صفحة كاملة | أُصلح | حراس ضد تسابق تحميل الأقسام والتفاصيل، حماية الحذف والحفظ بـ try/catch، وتعقيم روابط المرفقات بـ sanitizeSafeHttpsUrl |
| 540 | `src/pages/DuasPage.tsx` | 665 | 27246 | شاشة/صفحة كاملة | أُصلح | تنظيف مؤقت حالة النسخ عند الفك، وتسجيل أخطاء loadAllDuas والنسخ |
| 541 | `src/pages/HadithPage.tsx` | 1190 | 50617 | شاشة/صفحة كاملة | أُصلح | حارس ضد تسابق طلبات الموسوعة (encReqIdRef)، تنظيف مؤقت النسخ، وحماية فتح وحذف الكتب المحلية بـ try/catch |
| 542 | `src/pages/HomePage.tsx` | 932 | 40320 | شاشة/صفحة كاملة | رُوجع | سليم: ينظف مستمعات الأحداث، يعرض المحتوى حسب الدور، لا توجد try/catch صامتة أو أخطاء منطقية |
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
| 561 | `src/platform/index.ts` | 378 | 12455 | تجريد خصائص المنصات الأصلية | لم يُراجع | — |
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
| 597 | `src/stores/index.ts` | 6 | 252 | حالة التطبيق (Zustand store) | لم يُراجع | — |
| 598 | `src/stores/playerStore.ts` | 124 | 4170 | حالة التطبيق (Zustand store) | رُوجع | إدارة نظيفة لحالة المشغّل وإعادة التعيين عند حذف السورة المحددة |
| 599 | `src/stores/uiStore.ts` | 110 | 3478 | حالة التطبيق (Zustand store) | رُوجع | إدارة الإشعارات الموقوتة والنوافذ المشتركة والفيديو المصغّر بحدود واضحة |
| 600 | `src/stores/userDataStore.ts` | 122 | 3920 | حالة التطبيق (Zustand store) | أُصلح | فحص وجود `localStorage` خارج المتصفح وتسجيل تحذيرات القراءة والحفظ |
| 601 | `src/tests/adhan-azkar-delta.test.ts` | 139 | 5384 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 602 | `src/tests/android-update.test.ts` | 254 | 10887 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 603 | `src/tests/audit-fixes.test.ts` | 160 | 6869 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 604 | `src/tests/background-and-audio.test.ts` | 86 | 3868 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 605 | `src/tests/delete-bundled-recitation.test.ts` | 64 | 2402 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 606 | `src/tests/duas-reciters-audio.test.ts` | 101 | 3729 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 607 | `src/tests/error-reporter.test.ts` | 85 | 3892 | اختبار وحدة (Vitest) | رُوجع | يغطي التنقية والحجب والتصنيف وتنسيق التقرير؛ 6/6 اختبارات ناجحة |
| 608 | `src/tests/firestore-audio-store.test.ts` | 174 | 6173 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 609 | `src/tests/firestore-rules.test.ts` | 142 | 8261 | اختبار وحدة (Vitest) | رُوجع | يتحقق من قيود الأدوار وبقاء `emailVerified === true` وعدم استخدام `OWNER_EMAILS`؛ 7/7 ناجحة |
| 610 | `src/tests/google-drive-store.test.ts` | 96 | 4613 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 611 | `src/tests/islamic-library.test.ts` | 75 | 3136 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 612 | `src/tests/islamiyat-channels.test.ts` | 55 | 2576 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 613 | `src/tests/lazy-retry.test.ts` | 21 | 893 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 614 | `src/tests/legal-config.test.ts` | 126 | 5712 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 615 | `src/tests/local-audio-align.test.ts` | 115 | 4520 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 616 | `src/tests/nav-geometry.test.ts` | 98 | 3351 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 617 | `src/tests/offline-library.test.ts` | 118 | 4290 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 618 | `src/tests/pdf-and-update-fixes.test.ts` | 114 | 4512 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 619 | `src/tests/phase4.test.ts` | 30 | 1382 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 620 | `src/tests/phase5.test.ts` | 86 | 2669 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 621 | `src/tests/phase7.test.ts` | 80 | 2902 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 622 | `src/tests/prayer.test.ts` | 48 | 1918 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 623 | `src/tests/quran.test.ts` | 49 | 1700 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 624 | `src/tests/release-and-update.test.ts` | 251 | 12324 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 625 | `src/tests/streaming-compression.test.ts` | 106 | 4467 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 626 | `src/tests/surah076-timing.test.ts` | 66 | 2863 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 627 | `src/tests/sync.test.ts` | 140 | 5308 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 628 | `src/tests/syncEngine.test.ts` | 97 | 3143 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 629 | `src/tests/system-bars.test.ts` | 104 | 4715 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 630 | `src/tests/theme.test.ts` | 91 | 3348 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 631 | `src/tests/turn12-upgrades.test.ts` | 79 | 3304 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 632 | `src/tests/turn13-upgrades.test.ts` | 94 | 4773 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 633 | `src/tests/universal-share.test.ts` | 196 | 6861 | اختبار وحدة (Vitest) | لم يُراجع | — |
| 634 | `src/types/index.ts` | 472 | 9776 | تعريفات TypeScript المشتركة | لم يُراجع | — |
| 635 | `src/utils/arabicNumbers.ts` | 78 | 2356 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 636 | `src/utils/ayahCardRenderer.ts` | 493 | 14693 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 637 | `src/utils/compression.ts` | 109 | 3441 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 638 | `src/utils/deviceId.ts` | 133 | 3836 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 639 | `src/utils/dynamicAppIcon.ts` | 242 | 8060 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 640 | `src/utils/lazyWithRetry.ts` | 90 | 2768 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 641 | `src/utils/localAudioAlign.ts` | 595 | 19804 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 642 | `src/utils/quranSync.ts` | 1099 | 37627 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 643 | `src/utils/routePrefetch.ts` | 111 | 2791 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 644 | `src/utils/scrollLock.ts` | 53 | 1847 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 645 | `src/utils/shareApp.ts` | 134 | 4064 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 646 | `src/utils/universalShare.ts` | 587 | 20087 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 647 | `src/utils/useBottomSheetDrag.ts` | 274 | 7762 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 648 | `src/utils/useKeyboardOpen.ts` | 133 | 4209 | أداة/دالة مساعدة مشتركة | لم يُراجع | — |
| 649 | `src/vite-env.d.ts` | 4 | 78 | تعريفات بيئة Vite | لم يُراجع | — |
| 650 | `src/workers/localAudioSync.worker.ts` | 49 | 1437 | Web Worker لمعالجة خلفية | لم يُراجع | — |
| 651 | `src/workers/quranSearch.worker.ts` | 54 | 1363 | Web Worker لمعالجة خلفية | أُصلح | تحميل ديناميكي مخبّأ لـ search-index + إعادة استخدام normalizeArabicForSearch + معالجة الخطأ |
| 652 | `storage.rules` | 65 | 3191 | قواعد أمان Firebase Storage | رُوجع | متوافقة مع معرف القاعدة والصلاحيات وحدود الحجم والنوع في `firestore.rules` |
| 653 | `THIRD_PARTY_LICENSES.md` | 40 | 2126 | توثيق ورخص المشروع | لم يُراجع | — |
| 654 | `tools/aligner/aligner.py` | — | 10585 | أدوات مساعدة خارجية | لم يُراجع | — |
| 655 | `tools/aligner/Dockerfile` | 17 | 349 | أدوات مساعدة خارجية | لم يُراجع | — |
| 656 | `tools/aligner/README.md` | 25 | 788 | أدوات مساعدة خارجية | لم يُراجع | — |
| 657 | `tools/aligner/requirements.txt` | 9 | 138 | أدوات مساعدة خارجية | لم يُراجع | — |
| 658 | `tsconfig.json` | 31 | 644 | إعداد TypeScript | لم يُراجع | — |
| 659 | `vite.config.ts` | 397 | 13538 | إعداد البناء وPWA ومعالجة CSS للويب فيو القديم | أُصلح | تفعيل worker: { format: "es" } لمنع تكرار حزمة search-index (وفّر 782 KB) |

| 660 | `src/assets/images/reciter_portrait_3d_fair_1798430218741.webp` | — | 75538 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
| 661 | `src/assets/images/splash_cinema_mihrab_1798233261693.webp` | — | 118130 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
| 662 | `src/assets/images/mishkah_archway_frame_1798233262390.webp` | — | 75322 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
| 663 | `src/assets/images/mishkah_banner_wide_1798233264093.webp` | — | 82398 | صورة WebP مضغوطة مدمجة في التطبيق | أُصلح | بديل مضغوط عن JPG الخام |
