# دليل ربط Firebase والنشر على GitHub — القارئ فريد حسين

المشروع المربوط حاليًا في التطبيق: **`farid-hussain-reader-app`**  
قاعدة البيانات المربوطة: **`ai-studio-fa00b215-9f77-4100-9eff-55748de03fed`** *(تم نشر `firestore.rules` تلقائيًا)*  
معرّف الحزمة (Android & iOS): **`com.isoromeo.faridhussain.reader`**

- **المستودع الخاص بالكود:** `https://github.com/ISO-ROMEO/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee`
- **مستودع التنزيل العام:** `https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP`
- **رابط صفحة تنزيل التطبيق النهائية (GitHub Pages):** `https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`

## أولًا: روابط مباشرة داخل `farid-hussain-reader-app` (افتح والصق مباشرة)
1. **تفعيل Google و Email/Password:**  
   `https://console.firebase.google.com/project/farid-hussain-reader-app/authentication/providers`
2. **إضافة النطاقات المعتمدة (Authorized domains):**  
   `https://console.firebase.google.com/project/farid-hussain-reader-app/authentication/settings`
   - `farid-hussain-reader-app.firebaseapp.com`
   - `iso-romeo.github.io`
   - `ais-dev-qqhrtddg2nnecuty3cu764-122669853714.europe-west2.run.app`
   - `ais-pre-qqhrtddg2nnecuty3cu764-122669853714.europe-west2.run.app`
3. **قوالب رسائل الإيميل (تأكيد البريد واستعادة كلمة المرور):**  
   `https://console.firebase.google.com/project/farid-hussain-reader-app/authentication/emails`  
   *(انسخ القوالب مباشرة من شاشة `/setup` داخل التطبيق)*
4. **قواعد Storage (الصق `storage.rules` ثم Publish):**  
   `https://console.firebase.google.com/project/farid-hussain-reader-app/storage/rules`
5. **إضافة تطبيق Android (و iOS) بمعرّف `com.isoromeo.faridhussain.reader` و SHA-1 / SHA-256:**  
   `https://console.firebase.google.com/project/farid-hussain-reader-app/settings/general`
6. **مراجعة قواعد Firestore (تم نشرها تلقائيًا):**  
   `https://console.firebase.google.com/project/farid-hussain-reader-app/firestore/databases/ai-studio-fa00b215-9f77-4100-9eff-55748de03fed/security/rules`

## ثانيًا: التوكن والأسرار في GitHub
1. أنشئ Fine-grained Token (مخصص لـ `ISO-ROMEO/FARIED-DOWNLOADER-APP` بصلاحية **Contents: Read and write**):  
   `https://github.com/settings/personal-access-tokens/new`
2. افتح صفحة أسرار المستودع الخاص وأضف **سرًا واحدًا فقط** (`PUBLIC_RELEASES_REPO` و`google-services.json` و`GoogleService-Info.plist` مدمجة بالفعل تلقائيًا داخل المشروع الخاص):  
   `https://github.com/ISO-ROMEO/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/settings/secrets/actions`
   - **`PUBLIC_RELEASES_TOKEN`** = التوكن فقط *(مطلوب)*
   - *(اختياري لاحقًا لتوقيع APK الرسمي بدون حذف النسخة السابقة)*: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`

## ثالثًا: الرفع (Push) وظهور صفحة التحميل
1. ارفع الكود على المستودع الخاص ثم ارفع وسم الإصدار (`v1.0.2`).
2. فعّل GitHub Pages من مستودع التنزيل العام:  
   `https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP/settings/pages`
3. رابط التنزيل النهائي لملفات التثبيت فقط (`.apk`, `.ipa`, `.dmg`, `.exe`, `.AppImage`):  
   **`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`**
