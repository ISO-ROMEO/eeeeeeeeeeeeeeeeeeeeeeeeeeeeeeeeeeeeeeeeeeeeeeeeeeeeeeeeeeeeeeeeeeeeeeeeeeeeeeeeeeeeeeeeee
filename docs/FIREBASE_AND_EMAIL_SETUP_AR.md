# دليل ربط Firebase والنشر على GitHub — القارئ فريد حسين

المشروع المربوط حاليًا في التطبيق: **`analog-tuner-xdrm3`**
قاعدة البيانات المربوطة: **`ai-studio-t6ff5v5f6gb6hn7h-0679d965-1e58-4fb8-aafc-cbc3e1291257`**
معرّف الحزمة (Android & iOS): **`com.islamramadan.fareedhussein`**

> داخل التطبيق نفسه توجد شاشة كاملة **`/setup` (مركز النشر والتحديثات وإعداد Firebase)** تحتوي على **زر نسخ لكل أمر وقاعدة واسم سر وتوكن** دون الحاجة للتحديد اليدوي من المحادثة.

## أولًا: رحلة النشر من `git push` حتى ظهور صفحة التحميل النهائية
1. ادفع الكود إلى فرع `main` ثم أنشئ وارفع وسم إصدار (مثال `v1.0.2`).
2. يعمل سير العمل **Full Multi-Platform Release** تلقائيًا ويبدأ 4 مسارات متوازية:
   - **Verify:** فحص بيانات المصحف + الاختبارات + البناء.
   - **Android:** بناء ملف التثبيت `FareedHusseinQuran.apk`.
   - **iOS:** بناء وحزم ملف التثبيت `FareedHusseinQuran.ipa`.
   - **Desktop:** بناء `FareedHusseinQuran-Setup.exe` (Windows)، `FareedHusseinQuran.dmg` (macOS)، `FareedHusseinQuran.AppImage` (Linux).
3. يمرر مسار **Publish Installers Only** الملفات على فلتر صارم يمنع نشر أي ملفات HTML أو ZIP أو JSON ويُبقي **ملفات التثبيت فقط**.
4. ينشر الإصدار على **GitHub Releases** ثم ينسخه تلقائيًا مع صفحة التحميل ثلاثية الأبعاد (`public/download.html`) إلى مستودع التنزيل العام `PUBLIC_RELEASES_REPO`.

## ثانيًا: إنشاء التوكن `PUBLIC_RELEASES_TOKEN`
1. افتح GitHub → صورتك → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. اختر مستودع التنزيل العام فقط تحت **Only select repositories**.
3. تحت **Repository permissions** فعّل: **Contents → Read and write**.
4. انسخ التوكن وأضفه في مستودع التطبيق تحت **Settings → Secrets and variables → Actions** باسم `PUBLIC_RELEASES_TOKEN`، وأضف اسم المستودع العام بصيغة `owner/repo` باسم `PUBLIC_RELEASES_REPO`.

## ثالثًا: إعداد Firebase Console
1. **Authentication → Sign-in method:** فعّل `Google` و`Email/Password`.
2. **Authentication → Settings → Authorized domains:** أضف:
   - `analog-tuner-xdrm3.firebaseapp.com`
   - `iso84268e-ship-it.github.io`
   - `ais-dev-qqhrtddg2nnecuty3cu764-122669853714.europe-west2.run.app`
   - `ais-pre-qqhrtddg2nnecuty3cu764-122669853714.europe-west2.run.app`
3. **Firestore Database → Rules:** اختر قاعدة `ai-studio-t6ff5v5f6gb6hn7h-0679d965-1e58-4fb8-aafc-cbc3e1291257` والصق محتوى `firestore.rules` ثم اضغط **Publish**.
4. **Storage → Rules:** الصق محتوى `storage.rules` ثم اضغط **Publish**.
5. **Project Settings → Your apps:** أضف تطبيق Android بمعرّف `com.islamramadan.fareedhussein` مع بصمتي `SHA-1` و`SHA-256`، وحمّل `google-services.json` وضعه في Secret باسم `GOOGLE_SERVICES_JSON` (وكذلك `GoogleService-Info.plist` مشفّرًا Base64 في `GOOGLE_SERVICE_INFO_PLIST_BASE64` للآيفون).
