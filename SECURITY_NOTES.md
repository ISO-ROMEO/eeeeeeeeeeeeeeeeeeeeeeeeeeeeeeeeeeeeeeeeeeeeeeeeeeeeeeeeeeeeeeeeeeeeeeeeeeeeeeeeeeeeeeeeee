# SECURITY_NOTES (داخلي — لا يُنشر للمستخدمين)

هذا الملف يوثق التعديلات الهندسية الخاصة بالحماية والصلاحيات بعيدًا عن ملاحظات الإصدار العامة.

## ملخص التحسينات
- **S1 (`firestore.rules` + العميل)**: تفعيل المصادقة المجهولة (Anonymous Auth)، وربط علامات المشاهدة والإعجاب والمشاركة والحفظ والاستماع بـ `request.auth.uid` فقط، وحذف مفاتيح الأجهزة `dev_*` وحقول `lastViewActor`/`lastLikeActor`/`lastShareActor`، وإضافة `errorReportRate/{uid}` بحد تقرير واحد كل ٦٠ ثانية، وإضافة حدود طول و`hasOnly()` على `users` و`settings`.
- **S2 (`storage.rules`)**: حصر صور `/reciter/**` و`/reels/**` في `jpeg/png/webp/avif` ومنع SVG.
- **S3 (`server.ts`)**: جعل الإنتاج هو الوضع الافتراضي (`NODE_ENV === 'development'` للتطوير فقط)، استيراد `vite` ديناميكيًا، حد `express.json` إلى `256kb`، إضافة rate limit لـ `/api/*`، رؤوس `HSTS`/`CSP`/`X-Frame-Options: DENY`/`nosniff`/`Referrer-Policy`، قصر `/api/gdrive/stream` على الصوت والفيديو فقط، وإزالة كشط صفحات YouTube.
- **S4**: إزالة بريدي المالك والقارئ من كود العميل والاعتماد على `roles/{uid}` وCustom Claims ومتغيرات بيئة الخادم.
- **S5**: إزالة `authInfo` والبريد من تقارير الأخطاء والسجلات.
- **S6**: ضبط `allowBackup=false` و`usesCleartextTraffic=false` وتعطيل WebView debugging في release وتفعيل R8 (`minifyEnabled` + `shrinkResources`).
- **S7**: تثبيت `hadith-api` و`tafsir_api` على commit SHAs كاملة، وتثبيت إجراءات GitHub Actions على commit SHAs، ومنع إرسال IP إلى `get.geojs.io` إلا بموافقة صريحة.
- **S8**: يراجع مفتاح توقيع التحديثات `ECDSA P-256` في خطوات المالك (قسم ١٨).

## تذكير قبل النشر
لا تنشر هذا الملف مع صفحة التنزيل أو ملاحظات الإصدار العامة على GitHub.
