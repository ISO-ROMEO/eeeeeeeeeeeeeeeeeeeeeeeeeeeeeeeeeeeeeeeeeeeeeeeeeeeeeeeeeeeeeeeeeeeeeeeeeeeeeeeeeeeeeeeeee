var e=`rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null;
    }

    function isVerifiedIfEmailProvider() {
      return !('firebase' in request.auth.token) || request.auth.token.firebase.get('sign_in_provider', '') != 'password' || ('email_verified' in request.auth.token && request.auth.token.email_verified == true);
    }

    function hasRoleDoc() {
      return exists(/databases/$(database)/documents/roles/$(request.auth.uid));
    }

    function roleFromDoc() {
      return hasRoleDoc() ? get(/databases/$(database)/documents/roles/$(request.auth.uid)).data.get('role', null) : null;
    }

    function isBootstrapOwner() {
      return isSignedIn() && ('email_verified' in request.auth.token && request.auth.token.email_verified == true) && ('email' in request.auth.token && request.auth.token.email is string && request.auth.token.email.lower() == 'iso84268e@gmail.com');
    }

    function isBootstrapReader() {
      return isSignedIn() && ('email' in request.auth.token && request.auth.token.email is string && request.auth.token.email.lower() == 'fareedhosiensinger@gmail.com');
    }

    function isOwner() {
      return isSignedIn() && isVerifiedIfEmailProvider() && (isBootstrapOwner() || roleFromDoc() == 'owner' || (!hasRoleDoc() && request.auth.token.get('role', null) == 'owner'));
    }

    function isReader() {
      return isSignedIn() && (roleFromDoc() == 'reader' || (!hasRoleDoc() && (request.auth.token.get('role', null) == 'reader' || isBootstrapReader())));
    }

    function isOwnerOrReader() {
      return isOwner() || isReader();
    }

    function isValidUserCreate(uid) {
      return request.resource.data.keys().hasAll(['uid', 'role']) && request.resource.data.uid == uid && request.resource.data.role == 'listener' && (!('email' in request.resource.data) || request.resource.data.email == null || (request.resource.data.email is string && request.resource.data.email.size() <= 254)) && (!('displayName' in request.resource.data) || request.resource.data.displayName == null || (request.resource.data.displayName is string && request.resource.data.displayName.size() <= 120));
    }

    function isValidRecitation(data) {
      return data.keys().hasAll(['surahNumber', 'surahName', 'rewaya', 'audioUrl', 'duration']) && data.surahNumber is int && data.surahNumber >= 1 && data.surahNumber <= 114 && data.surahName is string && data.surahName.size() >= 1 && data.surahName.size() <= 100 && data.rewaya is string && data.rewaya.size() >= 1 && data.rewaya.size() <= 120 && data.audioUrl is string && data.audioUrl.size() >= 8 && data.audioUrl.size() <= 2048 && data.duration is number && data.duration > 0 && data.duration <= 28800;
    }

    function isListenIncrementOnly() {
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly(['listenCount']) && request.resource.data.listenCount is int && ((!('listenCount' in resource.data) && request.resource.data.listenCount == 1) || (resource.data.listenCount is int && request.resource.data.listenCount == resource.data.listenCount + 1));
    }

    match /roles/{userId} {
      allow read: if isSignedIn() && (request.auth.uid == userId || isOwner());
      allow create, update: if isOwner() && userId != request.auth.uid && request.resource.data.keys().hasAll(['uid', 'role']) && request.resource.data.uid == userId && request.resource.data.role in ['reader', 'listener'];
      allow delete: if isOwner() && userId != request.auth.uid;
    }

    match /users/{userId} {
      allow read: if isSignedIn() && (request.auth.uid == userId || isOwner());
      allow create: if isSignedIn() && request.auth.uid == userId && isValidUserCreate(userId);
      allow update: if isSignedIn() && ((request.auth.uid == userId && request.resource.data.role == resource.data.role && request.resource.data.uid == resource.data.uid) || isOwner());
      allow delete: if isSignedIn() && (request.auth.uid == userId || isOwner());

      match /data/{docId} {
        allow read: if isSignedIn() && request.auth.uid == userId;
        allow write: if isSignedIn() && request.auth.uid == userId && docId in ['prefs', 'bookmarks', 'history'] && request.resource.data.updatedAt is number;
      }
    }

    match /settings/{docId} {
      allow read: if true;
      allow write: if isOwnerOrReader() && (docId == 'reciterProfile' || isOwner());
    }

    function isValidAppUpdateConfig(data) {
      return data.keys().hasAll(['versionCode', 'versionName', 'updatedAt'])
        && data.keys().hasOnly(['versionCode', 'versionName', 'minNativeVersionCode', 'deltaUrl', 'deltaSha256', 'deltaBytes', 'fullApkUrl', 'fullApkBytes', 'releaseNotes', 'mandatory', 'updatedAt', 'updatedBy'])
        && data.versionCode is int && data.versionCode >= 1 && data.versionCode <= 9999999
        && data.versionName is string && data.versionName.size() >= 1 && data.versionName.size() <= 40
        && data.updatedAt is number && data.updatedAt >= 0
        && (!('minNativeVersionCode' in data) || (data.minNativeVersionCode is int && data.minNativeVersionCode >= 1 && data.minNativeVersionCode <= 9999999))
        && (!('deltaUrl' in data) || data.deltaUrl == '' || (data.deltaUrl is string && data.deltaUrl.size() <= 1024 && data.deltaUrl.matches('^https://.*')))
        && (!('deltaSha256' in data) || (data.deltaSha256 is string && data.deltaSha256.size() <= 128))
        && (!('deltaBytes' in data) || (data.deltaBytes is number && data.deltaBytes >= 0 && data.deltaBytes <= 500000000))
        && (!('fullApkUrl' in data) || data.fullApkUrl == '' || (data.fullApkUrl is string && data.fullApkUrl.size() <= 1024 && data.fullApkUrl.matches('^https://.*')))
        && (!('fullApkBytes' in data) || (data.fullApkBytes is number && data.fullApkBytes >= 0 && data.fullApkBytes <= 1000000000))
        && (!('releaseNotes' in data) || (data.releaseNotes is string && data.releaseNotes.size() <= 800))
        && (!('mandatory' in data) || data.mandatory is bool)
        && (!('updatedBy' in data) || (data.updatedBy is string && data.updatedBy.size() <= 128 && data.updatedBy == request.auth.uid));
    }

    function isValidLegalConfig(data) {
      return data.keys().hasAll(['privacyTitle', 'privacyBody', 'termsTitle', 'termsBody', 'fontFamily', 'updatedAt'])
        && data.keys().hasOnly(['privacyTitle', 'privacySubtitle', 'privacyBody', 'termsTitle', 'termsSubtitle', 'termsBody', 'fontFamily', 'fontSizeScale', 'showOrnamentFrame', 'contactEmail', 'effectiveDateLabel', 'updatedAt', 'updatedBy'])
        && data.privacyTitle is string && data.privacyTitle.size() >= 1 && data.privacyTitle.size() <= 120
        && (!('privacySubtitle' in data) || (data.privacySubtitle is string && data.privacySubtitle.size() <= 240))
        && data.privacyBody is string && data.privacyBody.size() >= 1 && data.privacyBody.size() <= 25000
        && data.termsTitle is string && data.termsTitle.size() >= 1 && data.termsTitle.size() <= 120
        && (!('termsSubtitle' in data) || (data.termsSubtitle is string && data.termsSubtitle.size() <= 240))
        && data.termsBody is string && data.termsBody.size() >= 1 && data.termsBody.size() <= 25000
        && data.fontFamily in ['amiri', 'ibm_plex', 'amiri_quran', 'aref_ruqaa', 'reem_kufi', 'tajawal']
        && (!('fontSizeScale' in data) || (data.fontSizeScale is number && data.fontSizeScale >= 0.85 && data.fontSizeScale <= 1.45))
        && (!('showOrnamentFrame' in data) || data.showOrnamentFrame is bool)
        && (!('contactEmail' in data) || (data.contactEmail is string && data.contactEmail.size() <= 200))
        && (!('effectiveDateLabel' in data) || (data.effectiveDateLabel is string && data.effectiveDateLabel.size() <= 80))
        && data.updatedAt is number && data.updatedAt >= 0
        && (!('updatedBy' in data) || (data.updatedBy is string && data.updatedBy.size() <= 128 && data.updatedBy == request.auth.uid));
    }

    match /appConfig/{docId} {
      allow read: if true;
      allow write: if isOwner() && (
        (docId == 'maker' && request.resource.data.makerTitle is string && request.resource.data.makerTitle.size() <= 120 && request.resource.data.makerName is string && request.resource.data.makerName.size() <= 120)
        || (docId == 'appUpdate' && isValidAppUpdateConfig(request.resource.data))
        || (docId == 'legal' && isValidLegalConfig(request.resource.data))
      );
    }

    function isValidAudioChunk(data) {
      return data.keys().hasAll(['index', 'data', 'size'])
        && data.keys().hasOnly(['index', 'data', 'size', 'version', 'mimeType', 'createdAt'])
        && data.index is int && data.index >= 0 && data.index < 500
        && data.data is string && data.data.size() >= 1 && data.data.size() <= 850000
        && data.size is int && data.size >= 1 && data.size <= 600000
        && (!('version' in data) || (data.version is int && data.version >= 0))
        && (!('mimeType' in data) || (data.mimeType is string && data.mimeType.size() <= 100))
        && (!('createdAt' in data) || data.createdAt is number);
    }

    match /recitations/{recitationId} {
      allow read: if true;
      allow create: if isOwnerOrReader() && isValidRecitation(request.resource.data);
      allow update: if (isOwnerOrReader() && isValidRecitation(request.resource.data)) || isListenIncrementOnly();
      allow delete: if isOwnerOrReader();

      match /timings/{versionId} {
        allow read: if true;
        allow write: if isOwnerOrReader() && (request.resource.data.version == 2 || request.resource.data.version == 3) && request.resource.data.segments is list && request.resource.data.segments.size() <= 1200;
      }

      match /audioChunks/{chunkId} {
        allow read: if true;
        allow create, update: if isOwnerOrReader() && isValidId(recitationId) && isValidId(chunkId) && isValidAudioChunk(request.resource.data);
        allow delete: if isOwnerOrReader() && isValidId(recitationId) && isValidId(chunkId);
      }
    }

    match /orphans/{orphanId} {
      allow read: if isOwnerOrReader();
      allow create: if isOwnerOrReader() && request.resource.data.storagePath is string && request.resource.data.storagePath.size() > 0;
      allow delete: if isOwner();
    }

    match /alignmentJobs/{jobId} {
      allow read: if isOwnerOrReader();
      allow create, update: if isOwnerOrReader() && request.resource.data.recitationId is string;
      allow delete: if isOwner();
    }

    match /notifications/{notifId} {
      allow read: if true;
      allow create: if isOwnerOrReader() && request.resource.data.title is string && request.resource.data.title.size() > 0 && request.resource.data.title.size() <= 160 && request.resource.data.message is string && request.resource.data.message.size() > 0 && request.resource.data.message.size() <= 1200;
      allow update, delete: if isOwner();
    }

    match /auditLogs/{logId} {
      allow read: if isOwner();
      allow create: if isOwnerOrReader() && request.resource.data.actorUid == request.auth.uid && request.resource.data.action is string && request.resource.data.action.size() <= 80;
      allow update, delete: if false;
    }

    match /adhanVoices/{voiceId} {
      allow read: if true;
      allow create, update: if isOwner() && request.resource.data.keys().hasAll(['name', 'audioUrl']) && request.resource.data.name is string && request.resource.data.name.size() >= 1 && request.resource.data.name.size() <= 120 && request.resource.data.audioUrl is string && request.resource.data.audioUrl.size() >= 8 && request.resource.data.audioUrl.size() <= 2048;
      allow delete: if isOwner();
    }

    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\\\-]+$');
    }

    function isValidTasbeehPhrase(data) {
      return data.keys().hasAll(['text', 'defaultTarget', 'enabled'])
        && data.text is string && data.text.size() >= 1 && data.text.size() <= 300
        && data.defaultTarget is int && data.defaultTarget >= 1 && data.defaultTarget <= 100000
        && data.enabled is bool
        && (!('fadl' in data) || data.fadl == null || (data.fadl is string && data.fadl.size() <= 400))
        && (!('category' in data) || data.category in ['tasbeeh', 'istighfar', 'salawat', 'tahlil', 'custom'])
        && (!('order' in data) || (data.order is number && data.order >= 0 && data.order <= 10000));
    }

    function isValidCustomDhikr(data) {
      return data.keys().hasAll(['categoryId', 'title', 'text', 'count', 'enabled'])
        && data.categoryId is string && data.categoryId.size() >= 1 && data.categoryId.size() <= 64
        && data.title is string && data.title.size() >= 1 && data.title.size() <= 160
        && data.text is string && data.text.size() >= 1 && data.text.size() <= 3000
        && data.count is int && data.count >= 1 && data.count <= 1000
        && data.enabled is bool
        && (!('fadl' in data) || data.fadl == null || (data.fadl is string && data.fadl.size() <= 600))
        && (!('source' in data) || data.source == null || (data.source is string && data.source.size() <= 200))
        && (!('grade' in data) || data.grade == null || (data.grade is string && data.grade.size() <= 80));
    }

    function isValidReelMeta(data) {
      return data.keys().hasAll(['title', 'category', 'videoUrl', 'status'])
        && data.title is string && data.title.size() >= 1 && data.title.size() <= 160
        && (!('caption' in data) || data.caption == null || (data.caption is string && data.caption.size() <= 1500))
        && data.category in ['recitation', 'dua', 'reflection', 'tajweed', 'adhan', 'other']
        && data.videoUrl is string && data.videoUrl.size() >= 8 && data.videoUrl.size() <= 2048
        && data.videoUrl.matches('^https://.*')
        && (!('thumbnailUrl' in data) || data.thumbnailUrl == null || data.thumbnailUrl == '' || (data.thumbnailUrl is string && data.thumbnailUrl.size() <= 2048 && data.thumbnailUrl.matches('^https://.*')))
        && (!('surahNumber' in data) || data.surahNumber == null || (data.surahNumber is int && data.surahNumber >= 1 && data.surahNumber <= 114))
        && (!('ayahRange' in data) || data.ayahRange == null || (data.ayahRange is string && data.ayahRange.size() <= 40))
        && (!('durationSec' in data) || (data.durationSec is number && data.durationSec >= 0 && data.durationSec <= 600))
        && data.status in ['published', 'draft'];
    }

    function isValidReelCreate(data) {
      return isValidReelMeta(data)
        && data.keys().hasAll(['authorUid', 'authorName', 'authorRole', 'viewCount', 'likeCount', 'saveCount', 'commentCount', 'createdAt', 'updatedAt'])
        && data.authorUid == request.auth.uid
        && data.authorName is string && data.authorName.size() >= 1 && data.authorName.size() <= 120
        && data.authorRole in ['owner', 'reader']
        && data.viewCount == 0
        && data.likeCount == 0
        && data.saveCount == 0
        && data.commentCount == 0
        && data.createdAt is number
        && data.updatedAt is number;
    }

    function isReelMetaEditOnly() {
      return isOwnerOrReader()
        && isValidReelMeta(request.resource.data)
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['viewCount', 'likeCount', 'saveCount', 'commentCount', 'authorUid', 'createdAt'])
        && request.resource.data.authorUid == resource.data.authorUid
        && request.resource.data.createdAt == resource.data.createdAt;
    }

    function isReelCounterDelta(fieldName, delta) {
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly([fieldName])
        && request.resource.data[fieldName] is int
        && request.resource.data[fieldName] >= 0
        && (
          (!(fieldName in resource.data) && delta == 1 && request.resource.data[fieldName] == 1)
          || ((fieldName in resource.data) && resource.data[fieldName] is int && request.resource.data[fieldName] == resource.data[fieldName] + delta)
        );
    }

    match /tasbeehPhrases/{phraseId} {
      allow read: if true;
      allow create: if isOwnerOrReader() && isValidId(phraseId) && isValidTasbeehPhrase(request.resource.data);
      allow update: if isOwnerOrReader() && isValidId(phraseId) && isValidTasbeehPhrase(request.resource.data);
      allow delete: if isOwnerOrReader() && isValidId(phraseId);
    }

    match /azkarCustom/{dhikrId} {
      allow read: if true;
      allow create: if isOwnerOrReader() && isValidId(dhikrId) && isValidCustomDhikr(request.resource.data);
      allow update: if isOwnerOrReader() && isValidId(dhikrId) && isValidCustomDhikr(request.resource.data);
      allow delete: if isOwnerOrReader() && isValidId(dhikrId);
    }

    match /reels/{reelId} {
      allow read: if true;
      allow create: if isOwnerOrReader() && isValidId(reelId) && isValidReelCreate(request.resource.data);
      allow update: if isValidId(reelId) && (
        isReelMetaEditOnly()
        || isReelCounterDelta('viewCount', 1)
        || (isSignedIn() && isReelCounterDelta('likeCount', 1) && !exists(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid)) && existsAfter(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('likeCount', -1) && exists(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid)) && !existsAfter(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('saveCount', 1) && !exists(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid)) && existsAfter(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('saveCount', -1) && exists(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid)) && !existsAfter(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid)))
        || (isSignedIn() && (isReelCounterDelta('commentCount', 1) || isReelCounterDelta('commentCount', -1)))
      );
      allow delete: if isOwnerOrReader() && isValidId(reelId);

      match /comments/{commentId} {
        allow read: if true;
        allow create: if isSignedIn()
          && isValidId(reelId)
          && isValidId(commentId)
          && exists(/databases/$(database)/documents/reels/$(reelId))
          && request.resource.data.keys().hasAll(['authorUid', 'authorName', 'text', 'createdAt'])
          && request.resource.data.authorUid == request.auth.uid
          && request.resource.data.authorName is string && request.resource.data.authorName.size() >= 1 && request.resource.data.authorName.size() <= 120
          && request.resource.data.text is string && request.resource.data.text.size() >= 1 && request.resource.data.text.size() <= 600
          && request.resource.data.createdAt is number;
        allow update: if false;
        allow delete: if isSignedIn() && (resource.data.authorUid == request.auth.uid || isOwnerOrReader());
      }

      match /likes/{userId} {
        allow read: if isSignedIn() && request.auth.uid == userId;
        allow create: if isSignedIn() && request.auth.uid == userId && isValidId(reelId) && exists(/databases/$(database)/documents/reels/$(reelId)) && request.resource.data.userId == userId;
        allow delete: if isSignedIn() && request.auth.uid == userId;
        allow update: if false;
      }

      match /saves/{userId} {
        allow read: if isSignedIn() && request.auth.uid == userId;
        allow create: if isSignedIn() && request.auth.uid == userId && isValidId(reelId) && exists(/databases/$(database)/documents/reels/$(reelId)) && request.resource.data.userId == userId;
        allow delete: if isSignedIn() && request.auth.uid == userId;
        allow update: if false;
      }
    }
  }
}
`,t=`<div dir="rtl" style="margin:0;padding:24px 12px;background-color:#F8F5EE;font-family:Tahoma,Arial,sans-serif;color:#1C1915;text-align:right;">
  <div style="max-width:560px;margin:0 auto;background-color:#FFFDF9;border:1px solid #E4DEC9;border-radius:16px;overflow:hidden;">
    <div style="background-color:#0E5A4A;padding:26px 20px;text-align:center;">
      <img src="https://iso84268e-ship-it.github.io/Fareeed/assets/images/reciter-portrait-256.webp" alt="القارئ فريد حسين" width="84" height="84" style="display:block;width:84px;height:84px;border-radius:50%;object-fit:cover;border:3px solid #D4B46A;margin:0 auto 10px;" />
      <div style="font-size:21px;font-weight:700;color:#FFFFFF;">القارئ فريد حسين</div>
      <div style="font-size:13px;color:#E7DFC8;margin-top:4px;">فريق دعم تطبيق القارئ فريد حسين</div>
    </div>
    <div style="padding:26px 22px;line-height:1.9;text-align:right;">
      <h2 style="margin:0 0 12px;font-size:19px;color:#0E5A4A;">السلام عليكم ورحمة الله وبركاته</h2>
      <p style="margin:0 0 14px;font-size:15px;color:#2E2923;">مرحبًا بك <strong>%DISPLAY_NAME%</strong> في تطبيق <strong>القارئ فريد حسين</strong>. اضغط على الزر التالي لتأكيد بريدك الإلكتروني وتفعيل حسابك:</p>
      <div style="text-align:center;margin:22px 0;">
        <a href="%LINK%" style="display:inline-block;background-color:#0E5A4A;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:12px 28px;border-radius:10px;">تأكيد البريد الإلكتروني</a>
      </div>
      <p style="margin:14px 0 6px;font-size:13px;color:#595248;">إن لم يعمل الزر، انسخ الرابط التالي وافتحه في المتصفح:</p>
      <p style="margin:0 0 14px;font-size:12px;direction:ltr;text-align:left;word-break:break-all;background-color:#F4F0E6;padding:10px;border-radius:8px;"><a href="%LINK%" style="color:#0E5A4A;">%LINK%</a></p>
      <p style="margin:0;font-size:13px;color:#6E655A;">إن لم تنشئ هذا الحساب، يمكنك تجاهل هذه الرسالة بأمان.</p>
    </div>
    <div style="background-color:#F3EFE5;border-top:1px solid #E4DEC9;padding:14px 18px;text-align:center;font-size:12px;color:#595248;">
      مع تحيات <strong>فريق دعم تطبيق القارئ فريد حسين</strong>
    </div>
  </div>
</div>
`,n=`<div dir="rtl" style="margin:0;padding:24px 12px;background-color:#F8F5EE;font-family:Tahoma,Arial,sans-serif;color:#1C1915;text-align:right;">
  <div style="max-width:560px;margin:0 auto;background-color:#FFFDF9;border:1px solid #E4DEC9;border-radius:16px;overflow:hidden;">
    <div style="background-color:#0E5A4A;padding:26px 20px;text-align:center;">
      <img src="https://iso84268e-ship-it.github.io/Fareeed/assets/images/reciter-portrait-256.webp" alt="القارئ فريد حسين" width="84" height="84" style="display:block;width:84px;height:84px;border-radius:50%;object-fit:cover;border:3px solid #D4B46A;margin:0 auto 10px;" />
      <div style="font-size:21px;font-weight:700;color:#FFFFFF;">القارئ فريد حسين</div>
      <div style="font-size:13px;color:#E7DFC8;margin-top:4px;">فريق دعم تطبيق القارئ فريد حسين</div>
    </div>
    <div style="padding:26px 22px;line-height:1.9;text-align:right;">
      <h2 style="margin:0 0 12px;font-size:19px;color:#0E5A4A;">طلب تعيين أو استعادة كلمة المرور</h2>
      <p style="margin:0 0 14px;font-size:15px;color:#2E2923;">السلام عليكم ورحمة الله وبركاته، تلقينا طلبًا لإعادة تعيين كلمة المرور لحسابك (<strong>%EMAIL%</strong>) في تطبيق <strong>القارئ فريد حسين</strong>.</p>
      <div style="text-align:center;margin:22px 0;">
        <a href="%LINK%" style="display:inline-block;background-color:#0E5A4A;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:12px 28px;border-radius:10px;">تعيين كلمة المرور الجديدة</a>
      </div>
      <p style="margin:14px 0 6px;font-size:13px;color:#595248;">إن لم يعمل الزر، انسخ الرابط التالي وافتحه في المتصفح:</p>
      <p style="margin:0 0 14px;font-size:12px;direction:ltr;text-align:left;word-break:break-all;background-color:#F4F0E6;padding:10px;border-radius:8px;"><a href="%LINK%" style="color:#0E5A4A;">%LINK%</a></p>
      <p style="margin:0;font-size:13px;color:#6E655A;">إن لم تطلب ذلك، يمكنك تجاهل هذه الرسالة بأمان.</p>
    </div>
    <div style="background-color:#F3EFE5;border-top:1px solid #E4DEC9;padding:14px 18px;text-align:center;font-size:12px;color:#595248;">
      مع تحيات <strong>فريق دعم تطبيق القارئ فريد حسين</strong>
    </div>
  </div>
</div>
`;export{t as n,e as r,n as t};