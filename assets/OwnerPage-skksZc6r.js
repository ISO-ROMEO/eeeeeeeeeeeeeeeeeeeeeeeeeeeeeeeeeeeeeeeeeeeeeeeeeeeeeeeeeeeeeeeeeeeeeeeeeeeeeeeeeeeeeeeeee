import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{_ as t,t as n,u as et}from"./vendor-react-BVncghPe.js";import{E as i,F,Ft as S,Mt as j,Q,T,U as u,a,b,c,d,dt as y,et as v,f,ft as ee,g,h,i as te,kt as D,l as ne,nt as x,o,p,r as w,s as re,st as ie,tt as ae,u as l,ut as E}from"./index-T22kFAMC.js";import{_,f as O,g as k,h as A,o as oe,s}from"./vendor-firebase-CxABdWzD.js";import{$ as se,_ as M,c as N,ct as ce,et as le,g as P,h as I,i as ue,l as de,lt as r,m,nt as L,o as R,p as tt,s as nt,t as rt,u as it,v as z}from"./ui-C-7l14sf.js";import{t as at}from"./eye-BVddry8L.js";import{t as ot}from"./eye-off-BUjU3z7D.js";import{A as st,F as ct,L as lt,N as ut,O as dt,P as en,R as tn,f as nn,g as rn,h as an,k as on,n as sn,o as B,p as cn,u as ln,v as un,x as dn,y as er,z as tr}from"./firebase-CJ5rDKWo.js";import{_ as V}from"./prayerTimes-DKmqKQYO.js";import{n as nr,t as rr}from"./ContentStudioManager-CHVYOEkD.js";import{t as ir}from"./star-0u70T1rH.js";import{t as ar}from"./upload-DSmwWVAH.js";import{C as or,a as sr,k as cr,r as lr}from"./mediaUpload-eEkDZw8T.js";import{t as ur}from"./sliders-vertical-DLnCenAo.js";var dr=r(`arrow-down`,[[`path`,{d:`M12 5v14`,key:`s699le`}],[`path`,{d:`m19 12-7 7-7-7`,key:`1idqje`}]]),ei=r(`arrow-up`,[[`path`,{d:`m5 12 7-7 7 7`,key:`hav0vg`}],[`path`,{d:`M12 19V5`,key:`x0mq9r`}]]),ti=r(`music`,[[`path`,{d:`M9 18V5l12-2v13`,key:`1jmyc2`}],[`circle`,{cx:`6`,cy:`18`,r:`3`,key:`fqmcym`}],[`circle`,{cx:`18`,cy:`16`,r:`3`,key:`1hluhg`}]]),ni=r(`save`,[[`path`,{d:`M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z`,key:`1c8476`}],[`path`,{d:`M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7`,key:`1ydtos`}],[`path`,{d:`M7 3v4a1 1 0 0 0 1 1h7`,key:`t51u73`}]]),H=r(`shield-alert`,[[`path`,{d:`M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z`,key:`oel41y`}],[`path`,{d:`M12 8v4`,key:`1got3b`}],[`path`,{d:`M12 16h.01`,key:`1drbdi`}]]),U=e(t(),1),ri=`rules_version = '2';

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
      return isSignedIn() && ('email_verified' in request.auth.token && request.auth.token.email_verified == true) && ('email' in request.auth.token && request.auth.token.email is string && request.auth.token.email.lower() == 'fareedhosiensinger@gmail.com');
    }

    function isOwner() {
      return isSignedIn() && isVerifiedIfEmailProvider() && (isBootstrapOwner() || roleFromDoc() == 'owner' || (!hasRoleDoc() && request.auth.token.get('role', null) == 'owner'));
    }

    function isReader() {
      return isSignedIn() && isVerifiedIfEmailProvider() && (roleFromDoc() == 'reader' || (!hasRoleDoc() && (request.auth.token.get('role', null) == 'reader' || isBootstrapReader())));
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
        || (isSignedIn() && isVerifiedIfEmailProvider() && (isReelCounterDelta('commentCount', 1) || isReelCounterDelta('commentCount', -1)))
      );
      allow delete: if isOwnerOrReader() && isValidId(reelId);

      match /comments/{commentId} {
        allow read: if true;
        allow create: if isSignedIn() && isVerifiedIfEmailProvider()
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
`,W=n(),ii=[{value:`custom`,label:`مضاف من الإدارة`},{value:`haramain`,label:`الحرمان الشريفان`},{value:`egypt`,label:`مدرسة مصر`},{value:`aqsa`,label:`المسجد الأقصى`},{value:`gulf`,label:`الخليج العربي`},{value:`maghreb`,label:`المغرب العربي`}],ai=()=>{let e=T(e=>e.user),t=T(e=>e.settings.digitsMode),n=i(e=>e.adhanVoices),r=ue(e=>e.showToast),F=U.useRef(null),[S,j]=U.useState(()=>u.getState()),[Q,a]=U.useState(`upload`),[b,c]=U.useState(null),[d,y]=U.useState(``),[f,g]=U.useState(``),[h,te]=U.useState(``),[D,ne]=U.useState(`custom`),[x,o]=U.useState(``),[p,w]=U.useState(!1),[re,ie]=U.useState(!1),[l,E]=U.useState(0),[_,O]=U.useState(null),[k,A]=U.useState(null),[oe,s]=U.useState(!1);U.useEffect(()=>u.subscribe(j),[]);let se=e=>{var t;let n=((t=e.target.files)==null?void 0:t[0])||null;if(!n)c(null);else if(n.size>26214400)r(`الحد الأقصى لحجم ملف الأذان ٢٥ ميجابايت.`,`warning`),e.target.value=``;else if(c(n),!d.trim()){let e=n.name.replace(/\.[^/.]+$/,``).replace(/[_-]+/g,` `).trim();y(e.slice(0,80))}},N=async t=>{if(t.preventDefault(),!(e!=null&&e.uid))return;let i=d.trim();if(!i)r(`اكتب اسم صوت الأذان أولًا.`,`warning`);else if(Q===`upload`&&!b)r(`اختر ملفًا صوتيًا (MP3 / M4A / OGG / WAV) للرفع.`,`warning`);else if(Q===`url`&&!cr(x))r(`أدخل رابطًا مباشرًا آمنًا يبدأ بـ https://`,`warning`);else{ie(!0),E(0);try{let t=x.trim(),S;if(Q===`upload`&&b){let e=await sr(b,`adhan`,{filename:b.name,onProgress:E});t=e.url,S=e.path}let j=`custom_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,T={id:j,name:i,muezzin:f.trim()||i,location:h.trim()||`مضاف من لوحة الإدارة`,category:D,audioUrl:t,storagePath:S,enabled:!0,isDefault:p,isBuiltIn:!1,createdAt:Date.now(),updatedAt:Date.now()};await en(T),p&&await tn(T,[...n,T]),await ln({actorUid:e.uid,action:`ADD_ADHAN_VOICE`,target:`adhanVoices/${j}`,summary:`إضافة صوت أذان: ${i}`}),y(``),g(``),te(``),o(``),c(null),w(!1),E(0),F.current&&(F.current.value=``),r(`تمت إضافة «${i}» ونشره لجميع المستخدمين.`,`success`)}catch(e){r(lr(e,`adhan`),`danger`)}finally{ie(!1)}}},ce=e=>{var t;S.visible&&((t=S.voice)==null?void 0:t.id)===e.id&&S.isPlaying?u.stop():u.playAdhan(e,{label:`معاينة: ${e.name}`,isTest:!0})},de=async t=>{if(e!=null&&e.uid){O(t.id);try{await en({...t,enabled:t.enabled===!1}),r(t.enabled===!1?`تم إظهار «${t.name}» للمستخدمين.`:`تم إخفاء «${t.name}» مؤقتًا.`,`success`)}catch(e){r(`تعذّر تحديث حالة الصوت. تحقق من إعدادات الحماية وصلاحية الحساب.`,`danger`)}finally{O(null)}}},et=async t=>{if(e!=null&&e.uid){O(t.id);try{await tn(t,n),r(`أصبح «${t.name}» هو صوت الأذان الافتراضي.`,`success`)}catch(e){r(`تعذّر تعيين الصوت الافتراضي.`,`danger`)}finally{O(null)}}},tt=async()=>{if(k&&e!=null&&e.uid){s(!0);try{var t;await rn(k),await ln({actorUid:e.uid,action:`DELETE_ADHAN_VOICE`,target:`adhanVoices/${k.id}`,summary:`حذف صوت أذان: ${k.name}`}),((t=S.voice)==null?void 0:t.id)===k.id&&u.stop(),r(`تم حذف «${k.name}».`,`info`),A(null)}catch(e){r(`تعذّر حذف الصوت.`,`danger`)}finally{s(!1)}}},nt=n.filter(e=>!e.isBuiltIn).length,st=n.filter(e=>e.enabled!==!1).length;return W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(P,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`space-y-1`,children:[W.jsx(`h2`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`إضافة ورفع صوت أذان جديد`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:`ارفع ملفًا صوتيًا مباشرةً (حتى ٢٥ ميجابايت) أو أضف رابطًا مباشرًا آمنًا، وسيظهر فورًا في قائمة المؤذنين داخل مواقيت الصلاة.`})]}),W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(z,{size:`sm`,variant:Q===`upload`?`primary`:`secondary`,icon:W.jsx(ar,{className:`w-4 h-4`}),onClick:()=>a(`upload`),children:`رفع ملف صوتي`}),W.jsx(z,{size:`sm`,variant:Q===`url`?`primary`:`secondary`,icon:W.jsx(ti,{className:`w-4 h-4`}),onClick:()=>a(`url`),children:`رابط HTTPS مباشر`})]}),W.jsxs(`form`,{onSubmit:N,className:`space-y-3`,children:[Q===`upload`?W.jsxs(`div`,{className:`space-y-1.5`,children:[W.jsx(`label`,{htmlFor:`adhan-file-input`,className:`block text-xs font-semibold text-[var(--ink-2)]`,children:`ملف الأذان الصوتي (MP3 / M4A / OGG / WAV)`}),W.jsx(`input`,{ref:F,id:`adhan-file-input`,type:`file`,accept:`audio/*,.mp3,.m4a,.ogg,.wav`,onChange:se,className:`w-full min-h-[44px] px-3 py-2 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--ink)]`}),b&&W.jsxs(`p`,{className:`text-xs text-[var(--primary)] font-semibold`,children:[`الملف المختار: `,b.name,` (`,V((b.size/1048576).toFixed(2),t),` م.ب)`]})]}):W.jsxs(`div`,{className:`space-y-1.5`,children:[W.jsx(`label`,{htmlFor:`adhan-url-input`,className:`block text-xs font-semibold text-[var(--ink-2)]`,children:`الرابط المباشر للملف الصوتي (HTTPS)`}),W.jsx(`input`,{id:`adhan-url-input`,type:`url`,dir:`ltr`,value:x,onChange:e=>o(e.target.value),placeholder:`https://example.com/adhan.mp3`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-name-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم الأذان الظاهر`}),W.jsx(`input`,{id:`adhan-name-input`,type:`text`,value:d,onChange:e=>y(e.target.value),placeholder:`مثال: الشيخ مصطفى إسماعيل — أذان الفجر`,maxLength:120,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-muezzin-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم المؤذن / الشيخ (اختياري)`}),W.jsx(`input`,{id:`adhan-muezzin-input`,type:`text`,value:f,onChange:e=>g(e.target.value),placeholder:`مثال: مصطفى إسماعيل`,maxLength:120,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]})]}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-location-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`المسجد أو البلد (اختياري)`}),W.jsx(`input`,{id:`adhan-location-input`,type:`text`,value:h,onChange:e=>te(e.target.value),placeholder:`مثال: القاهرة · الجامع الأزهر`,maxLength:160,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-category-select`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`التصنيف`}),W.jsx(rt,{id:`adhan-category-select`,label:`التصنيف`,ariaLabel:`تصنيف صوت الأذان`,value:D,onChange:e=>ne(e),options:ii.map(e=>({value:e.value,label:e.label}))})]})]}),W.jsxs(`label`,{className:`flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer pt-1`,children:[W.jsx(`input`,{type:`checkbox`,checked:p,onChange:e=>w(e.target.checked),className:`w-4 h-4 accent-[var(--primary)]`}),W.jsx(`span`,{children:`تعيين هذا الصوت كأذان افتراضي للمستخدمين الجدد`})]}),re&&Q===`upload`&&W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs text-[var(--primary)] font-semibold`,children:[W.jsx(`span`,{children:`جاري الرفع إلى السحابة...`}),W.jsxs(`span`,{className:`tabular-nums`,children:[V(l,t),`%`]})]}),W.jsx(`progress`,{value:l,max:100,"aria-label":`نسبة رفع ملف الأذان`,className:`w-full h-2 rounded-full overflow-hidden accent-[var(--primary)]`})]}),W.jsx(z,{type:`submit`,variant:`primary`,fullWidth:!0,loading:re,icon:W.jsx(le,{className:`w-4 h-4`}),children:re?`جاري الرفع والحفظ...`:`إضافة ونشر صوت الأذان`})]})]}),n.length===0?W.jsx(R,{title:`لا توجد أصوات أذان مسجّلة`}):W.jsx(m,{title:`مكتبة المؤذنين (${V(st,t)} مفعّل من ${V(n.length,t)} · ${V(nt,t)} مضاف من الإدارة)`,children:n.map(e=>{var t;let n=S.visible&&((t=S.voice)==null?void 0:t.id)===e.id&&S.isPlaying,r=_===e.id,i=`${or[e.category]||`عام`}${e.location?` · ${e.location}`:``}${e.isDefault?` · افتراضي`:``}${e.enabled===!1?` · مخفي`:``}`;return W.jsx(I,{title:e.name,subtitle:i,trailing:W.jsxs(`div`,{className:`flex items-center gap-1 shrink-0`,children:[W.jsx(M,{label:n?`إيقاف المعاينة`:`معاينة الصوت`,variant:`surface`,onClick:()=>ce(e),className:n?`text-[var(--primary)]`:``,children:n?W.jsx(ae,{className:`w-3.5 h-3.5 fill-current`}):W.jsx(ee,{className:`w-4 h-4`})}),W.jsx(M,{label:e.isDefault?`الصوت الافتراضي الحالي`:`تعيين كافتراضي`,variant:`ghost`,disabled:r||!!e.isDefault,onClick:()=>et(e),className:e.isDefault?`text-[var(--gold)]`:`text-[var(--ink-2)]`,children:r?W.jsx(L,{className:`w-4 h-4 animate-spin`}):W.jsx(ir,{className:`w-4 h-4 ${e.isDefault?`fill-current`:``}`})}),W.jsx(M,{label:e.enabled===!1?`إظهار للمستخدمين`:`إخفاء عن المستخدمين`,variant:`ghost`,disabled:r,onClick:()=>de(e),children:e.enabled===!1?W.jsx(ot,{className:`w-4 h-4 text-[var(--ink-2)]`}):W.jsx(at,{className:`w-4 h-4 text-[var(--primary)]`})}),!e.isBuiltIn&&W.jsx(M,{label:`حذف ${e.name}`,variant:`ghost`,onClick:()=>A(e),className:`text-[var(--danger)]`,children:W.jsx(v,{className:`w-4 h-4`})})]})},e.id)})}),W.jsx(it,{open:!!k,onClose:()=>A(null),title:`تأكيد حذف صوت الأذان`,footer:W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(z,{variant:`secondary`,onClick:()=>A(null),children:`إلغاء`}),W.jsx(z,{variant:`danger`,loading:oe,onClick:tt,children:`حذف نهائي`})]}),children:W.jsxs(`p`,{className:`text-sm text-[var(--ink)] leading-relaxed`,children:[`هل أنت متأكد من حذف صوت الأذان `,W.jsx(`strong`,{children:k==null?void 0:k.name}),`؟`,k!=null&&k.storagePath?` سيُحذف الملف الصوتي المرفوع من التخزين السحابي أيضًا.`:``]})})]})},oi=({actorUid:e})=>{var t,n,r,i,F,S;let j=et(),T=ue(e=>e.showToast),[u,b]=U.useState(o),[y,v]=U.useState(`privacy`),[f,ee]=U.useState(!0),[g,h]=U.useState(!1),[te,p]=U.useState(!1);U.useEffect(()=>{let e=!0;return ee(!0),ne().then(t=>{e&&b(t)}).finally(()=>{e&&ee(!1)}),()=>{e=!1}},[]);let w=y===`privacy`,ie=w?u.privacyTitle:u.termsTitle,ae=(t=w?u.privacySubtitle:u.termsSubtitle)==null?``:t,_=w?u.privacyBody:u.termsBody,O=(e,t)=>{b(n=>w?e===`title`?{...n,privacyTitle:t}:e===`subtitle`?{...n,privacySubtitle:t}:{...n,privacyBody:t}:e===`title`?{...n,termsTitle:t}:e===`subtitle`?{...n,termsSubtitle:t}:{...n,termsBody:t})},k=()=>{O(`body`,`${_.trimEnd()}

## عنوان البند الجديد
اكتب تفاصيل هذا البند هنا بوضوح واختصار.
`.slice(0,c.body))},A=()=>{b({...o,updatedAt:u.updatedAt}),T(`تمت استعادة الصياغة الافتراضية داخل المحرر — اضغط حفظ لاعتمادها.`,`info`)},oe=async()=>{h(!0);try{let t=await d({privacyTitle:u.privacyTitle,privacySubtitle:u.privacySubtitle,privacyBody:u.privacyBody,termsTitle:u.termsTitle,termsSubtitle:u.termsSubtitle,termsBody:u.termsBody,fontFamily:u.fontFamily,fontSizeScale:u.fontSizeScale,showOrnamentFrame:u.showOrnamentFrame,contactEmail:u.contactEmail,effectiveDateLabel:u.effectiveDateLabel},e);b(t),T(`تم حفظ ونشر سياسة الخصوصية وشروط الاستخدام بنجاح.`,`success`)}catch(e){let t=e instanceof Error?e.message:``;T(t||`تعذّر الحفظ في السحابة. تأكد من إعدادات الحماية وصلاحية حساب المالك.`,`danger`)}finally{h(!1)}},s=l(u.fontFamily),se=w?`/privacy`:`/terms`;return W.jsxs(`div`,{className:`space-y-5`,children:[W.jsxs(P,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`,children:[W.jsxs(`div`,{className:`space-y-1`,children:[W.jsx(`h2`,{className:`font-amiri text-xl font-bold text-[var(--primary)]`,children:`محرر المخطوطة القانونية (الخصوصية والشروط)`}),W.jsxs(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:[`تُعرض هذه الوثائق بأسلوب المخطوطات الفنية في`,` `,W.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--ink)]`,children:`/privacy`}),` `,`و`,` `,W.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--ink)]`,children:`/terms`}),` `,`وداخل نوافذ التطبيق، ويمكنك التحكم في النص الكامل ونوع الخط وحجمه والإطار الزخرفي.`]})]}),W.jsxs(`div`,{className:`flex flex-wrap gap-2 shrink-0`,children:[W.jsx(z,{size:`sm`,variant:`secondary`,icon:W.jsx(at,{className:`w-4 h-4`}),onClick:()=>p(!0),children:`معاينة المخطوطة`}),W.jsx(z,{size:`sm`,variant:`gold`,icon:W.jsx(D,{className:`w-4 h-4`}),onClick:()=>j(se),children:`فتح الصفحة`})]})]}),W.jsxs(`div`,{className:`pt-3 border-t border-[var(--line)] space-y-3`,children:[W.jsxs(`div`,{className:`flex items-center justify-between`,children:[W.jsxs(`label`,{className:`inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]`,children:[W.jsx(Q,{className:`w-4 h-4 text-[var(--gold)]`}),W.jsx(`span`,{children:`نوع الخط الافتراضي للصفحة`})]}),W.jsx(`span`,{className:`text-xs text-[var(--ink-2)]`,children:s.label})]}),W.jsx(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5`,children:re.map(e=>{let t=u.fontFamily===e.id;return W.jsxs(`button`,{type:`button`,onClick:()=>b(t=>({...t,fontFamily:e.id})),className:`p-3.5 rounded-md border text-start transition-all cursor-pointer space-y-1.5 ${t?`bg-[var(--primary)]/10 border-[var(--primary)] shadow-sm`:`bg-[var(--surface-2)]/55 border-[var(--line)] hover:border-[var(--line-strong)]`}`,children:[W.jsxs(`div`,{className:`flex items-center justify-between gap-2`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--primary)]`,children:e.label}),t&&W.jsx(x,{className:`w-3.5 h-3.5 text-[var(--gold)] shrink-0`})]}),W.jsx(`p`,{className:`text-base text-[var(--ink)] leading-snug`,style:{fontFamily:e.cssFamily},children:e.sample}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-snug`,children:e.subtitle})]},e.id)})})]}),W.jsxs(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)]`,children:[W.jsxs(`div`,{className:`space-y-2`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`حجم الخط الافتراضي`}),W.jsxs(`span`,{className:`text-[var(--gold)] font-semibold`,children:[V(Math.round(((n=u.fontSizeScale)==null?1.05:n)*100)),`٪`]})]}),W.jsx(N,{min:c.fontScaleMin,max:c.fontScaleMax,step:.05,value:(r=u.fontSizeScale)==null?1.05:r,onChange:e=>b(t=>({...t,fontSizeScale:e})),ariaLabel:`حجم الخط الافتراضي لصفحة الخصوصية والشروط`})]}),W.jsxs(`div`,{className:`flex items-center justify-between gap-3 rounded-md bg-[var(--surface-2)]/60 border border-[var(--line)] px-4 py-3`,children:[W.jsxs(`div`,{className:`space-y-0.5`,children:[W.jsx(`p`,{className:`text-xs font-semibold text-[var(--ink)]`,children:`الإطار الزخرفي للمخطوطة`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`زوايا أرابيسك هندسية وحدود مزدوجة ذهبية ناعمة`})]}),W.jsx(de,{checked:u.showOrnamentFrame!==!1,onChange:e=>b(t=>({...t,showOrnamentFrame:e})),ariaLabel:`تفعيل الإطار الزخرفي للمخطوطة`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`تاريخ السريان / آخر تحديث ظاهر`}),W.jsx(`input`,{type:`text`,maxLength:c.effectiveDateLabel,value:(i=u.effectiveDateLabel)==null?``:i,onChange:e=>b(t=>({...t,effectiveDateLabel:e.target.value})),placeholder:`مثال: ديسمبر ٢٠٢٦`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`بريد التواصل الرسمي (اختياري)`}),W.jsx(`input`,{type:`email`,dir:`ltr`,maxLength:c.contactEmail,value:(F=u.contactEmail)==null?``:F,onChange:e=>b(t=>({...t,contactEmail:e.target.value})),placeholder:`contact@example.com`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-xs font-mono text-[var(--ink)] text-start`})]})]})]}),W.jsxs(P,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`,children:[W.jsx(tt,{value:y,onChange:v,ariaLabel:`اختيار الوثيقة للتعديل`,className:`w-full sm:w-auto sm:min-w-[300px]`,fullWidth:!0,options:[{value:`privacy`,label:`سياسة الخصوصية`},{value:`terms`,label:`شروط الاستخدام`}]}),W.jsx(z,{size:`sm`,variant:`secondary`,icon:W.jsx(le,{className:`w-3.5 h-3.5`}),onClick:k,children:`إضافة بند جديد`})]}),W.jsxs(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-3`,children:[W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`عنوان الوثيقة`}),W.jsx(`input`,{type:`text`,maxLength:c.title,value:ie,onChange:e=>O(`title`,e.target.value),className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]`,style:{fontFamily:s.cssFamily}})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`الوصف الافتتاحي أسفل العنوان`}),W.jsx(`input`,{type:`text`,maxLength:c.subtitle,value:ae,onChange:e=>O(`subtitle`,e.target.value),className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]})]}),W.jsxs(`div`,{className:`space-y-1.5`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 text-xs`,children:[W.jsxs(`span`,{className:`font-semibold text-[var(--ink-2)]`,children:[`نص الوثيقة (ابدأ السطر بـ `,W.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--primary)]`,children:`## `}),` لإنشاء بند مرقّم في الفهرس)`]}),W.jsxs(`span`,{className:`text-[var(--ink-2)]`,children:[V(_.length),` / `,V(c.body)]})]}),W.jsx(`textarea`,{rows:14,maxLength:c.body,value:_,onChange:e=>O(`body`,e.target.value),disabled:f,className:`w-full p-4 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] leading-relaxed resize-y focus:outline-none focus:border-[var(--primary)]`,style:{fontFamily:s.cssFamily,fontSize:`${Math.round(16*Math.min(1.2,(S=u.fontSizeScale)==null?1.05:S))}px`}})]}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-3 pt-2`,children:[W.jsx(z,{variant:`primary`,icon:W.jsx(ni,{className:`w-4 h-4`}),loading:g,disabled:f,onClick:oe,children:`حفظ ونشر الوثيقتين`}),W.jsx(z,{variant:`secondary`,icon:W.jsx(E,{className:`w-4 h-4`}),disabled:g,onClick:A,children:`استعادة الصياغة الافتراضية`})]})]}),W.jsx(it,{open:te,onClose:()=>p(!1),fullScreen:!0,title:`معاينة المخطوطة القانونية`,children:W.jsx(a,{activeDoc:y,onSwitchDoc:v,configOverride:u,compact:!0,isPreview:!0})})]})},si=({recFilter:e,onRecFilterChange:t,recitations:n,digitsMode:r,onUpdateStatus:i,onOpenSync:F,onRequestDelete:S})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsx(tt,{ariaLabel:`تصفية التلاوات`,value:e,onChange:t,options:[{value:`all`,label:`الكل`},{value:`published`,label:`منشورة`},{value:`needs_review`,label:`مراجعة`},{value:`draft`,label:`مسودة`}]}),n.length===0?W.jsx(R,{title:`لا توجد تلاوات في هذا التصنيف`}):W.jsx(m,{title:`التلاوات (${V(n.length,r)})`,children:n.map(e=>W.jsx(I,{title:e.surahName,subtitle:`${V(e.duration,r)} ث · ${V(e.listenCount||0,r)} استماع`,trailing:W.jsxs(`div`,{className:`flex items-center gap-1.5`,children:[W.jsx(rt,{size:`sm`,label:`حالة ${e.surahName}`,ariaLabel:`حالة ${e.surahName}`,value:e.status||`published`,onChange:t=>i(e,t),options:[{value:`published`,label:`منشورة`},{value:`needs_review`,label:`مراجعة`},{value:`draft`,label:`مسودة`}],className:`w-24`}),W.jsx(M,{label:`التزامن`,variant:`surface`,onClick:()=>F(e.id),children:W.jsx(ur,{className:`w-4 h-4 text-[var(--primary)]`})}),W.jsx(M,{label:`حذف آمن`,variant:`ghost`,onClick:()=>S(e),className:`text-[var(--danger)]`,children:W.jsx(v,{className:`w-4 h-4`})})]})},e.id))})]}),ci=({orphans:e,loading:t,digitsMode:n,onRefresh:r,onDismiss:i})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex items-center justify-between gap-2`,children:[W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`مسارات التخزين التي حُذفت أو استُبدلت لإزالتها لاحقًا من التخزين السحابي بأمان.`}),W.jsx(M,{label:`تحديث اليتامى`,variant:`surface`,onClick:r,children:W.jsx(y,{className:`w-4 h-4 ${t?`animate-spin`:``}`})})]}),e.length===0?W.jsx(R,{title:`طابور الملفات اليتيمة فارغ`}):W.jsx(m,{title:`الملفات المدرجة للتنظيف`,children:e.map(e=>W.jsx(I,{title:e.storagePath,subtitle:`سورة ${V(e.surahNumber,n)} · ${e.reason===`replaced`?`استبدال`:`حذف`}`,trailing:W.jsx(z,{variant:`secondary`,size:`sm`,onClick:()=>i(e),children:`تمت المعالجة`})},e.id))})]}),li=({logs:e,loading:t,totalListens:n,digitsMode:r})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(P,{variant:`inset`,padding:`md`,className:`flex flex-wrap items-center justify-between gap-2 text-xs font-semibold`,children:[W.jsxs(`span`,{className:`flex items-center gap-2`,children:[W.jsx(H,{className:`w-4 h-4 text-[var(--gold)]`}),W.jsx(`span`,{children:`سجل الإجراءات الإدارية والرقابية`})]}),W.jsxs(`span`,{className:`text-[var(--primary)]`,children:[`إجمالي الاستماع: `,V(n,r)]})]}),t?W.jsxs(`div`,{className:`py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]`,children:[W.jsx(L,{className:`w-4 h-4 animate-spin`}),W.jsx(`span`,{children:`جاري جلب السجل...`})]}):e.length===0?W.jsx(R,{title:`لا توجد عمليات مسجلة في السجل حتى الآن`}):W.jsx(m,{title:`أحدث العمليات`,children:e.map(e=>W.jsx(I,{title:e.summary,subtitle:`${e.action} · ${e.target}`,trailing:W.jsx(`span`,{className:`text-xs text-[var(--ink-2)]`,children:new Date(e.timestamp).toLocaleDateString(`ar-EG`)})},e.id))})]}),ui=({currentUser:e,users:t,roleDocsMap:n,userSearch:r,onUserSearchChange:i,loadingUsers:F,usersError:S,copiedRules:Q,sendingVerify:T,refreshingVerify:u,updatingRoleUid:a,roleActionError:b,digitsMode:c,onCopyRules:d,onCopyText:f,onResendVerify:ee,onRefreshVerify:g,onLoadUsers:h,onToggleRole:te,onRequestDeleteUser:D,verifyEmailTemplateHtml:ne,resetPasswordTemplateHtml:x})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(P,{variant:`inset`,padding:`md`,className:`space-y-3 text-xs text-[var(--ink-2)] leading-relaxed`,children:[W.jsxs(`p`,{children:[`يمكنك ترقية أي مستخدم مسجّل إلى صلاحية `,W.jsx(`strong`,{children:`القارئ`}),` (الاستوديو) أو إعادته إلى `,W.jsx(`strong`,{children:`مستمع`}),` مباشرة من هنا. لحفظ التعديلات في السحابة، يجب اعتماد أحدث نسخة من إعدادات الحماية.`]}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-2`,children:[W.jsx(z,{size:`sm`,variant:`secondary`,icon:Q?W.jsx(ce,{className:`w-3.5 h-3.5`}):W.jsx(j,{className:`w-3.5 h-3.5`}),onClick:d,children:Q?`تم النسخ`:`نسخ إعدادات الحماية`}),W.jsx(z,{size:`sm`,variant:`ghost`,icon:W.jsx(j,{className:`w-3.5 h-3.5`}),onClick:()=>f(`فريق دعم تطبيق القارئ فريد حسين`,`تم نسخ اسم المرسل: فريق دعم تطبيق القارئ فريد حسين`),children:`نسخ اسم المرسل`}),W.jsx(z,{size:`sm`,variant:`ghost`,icon:W.jsx(j,{className:`w-3.5 h-3.5`}),onClick:()=>f(ne,`تم نسخ كود HTML لقالب التحقق جاهزًا للصق.`,`تعذر النسخ التلقائي — افتح public/email-templates/verify-email.html`),children:`نسخ HTML التحقق`}),W.jsx(z,{size:`sm`,variant:`ghost`,icon:W.jsx(j,{className:`w-3.5 h-3.5`}),onClick:()=>f(x,`تم نسخ قالب البريد الإلكتروني لكلمة المرور بنجاح.`,`تعذر النسخ التلقائي — افتح public/email-templates/reset-password.html`),children:`نسخ HTML كلمة المرور`})]}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-3 pt-1 text-xs`,children:[W.jsx(`a`,{href:`/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/email-templates/verify-email.html`,target:`_blank`,rel:`noopener noreferrer`,className:`text-[var(--primary)] font-semibold underline`,children:`معاينة قالب التحقق HTML`}),W.jsx(`a`,{href:`/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/email-templates/reset-password.html`,target:`_blank`,rel:`noopener noreferrer`,className:`text-[var(--primary)] font-semibold underline`,children:`معاينة قالب كلمة المرور HTML`})]})]}),e.emailVerified===!1&&W.jsxs(P,{variant:`default`,padding:`sm`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold leading-relaxed space-y-2`,children:[W.jsx(`p`,{children:`بريدك الإلكتروني غير موثّق حاليًا في جلسة الدخول. قواعد الأمان تشترط توثيق البريد (أو الدخول عبر Google) للسماح بالكتابة في السحابة.`}),W.jsxs(`div`,{className:`flex flex-wrap gap-2`,children:[W.jsx(z,{size:`sm`,variant:`secondary`,loading:T,onClick:ee,children:`إعادة إرسال رابط التوثيق`}),W.jsx(z,{size:`sm`,variant:`ghost`,loading:u,onClick:g,children:`تحديث حالة التوثيق`})]})]}),b&&W.jsxs(P,{variant:`default`,padding:`md`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs space-y-2 leading-relaxed`,children:[W.jsxs(`p`,{className:`font-semibold`,children:[`تعذر حفظ الصلاحية في السحابة — رمز الخطأ: `,W.jsx(`span`,{dir:`ltr`,children:b.code})]}),W.jsx(`p`,{className:`text-[var(--ink)]`,children:b.detail}),W.jsx(z,{size:`sm`,variant:`secondary`,icon:Q?W.jsx(ce,{className:`w-3.5 h-3.5`}):W.jsx(j,{className:`w-3.5 h-3.5`}),onClick:d,children:Q?`تم النسخ للحافظة`:`نسخ إعدادات الحماية للنشر`})]}),W.jsxs(`div`,{className:`flex items-center gap-2 min-w-0`,children:[W.jsxs(`div`,{className:`relative flex-1 min-w-0`,children:[W.jsx(`input`,{type:`text`,value:r,onChange:e=>i(e.target.value),placeholder:`ابحث بالاسم أو البريد الإلكتروني...`,className:`w-full min-w-0 min-h-[44px] ps-10 pe-4 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm`}),W.jsx(se,{className:`w-4 h-4 text-[var(--gold)] absolute start-3.5 top-1/2 -translate-y-1/2`})]}),W.jsx(M,{label:`تحديث القائمة`,variant:`surface`,disabled:F,onClick:h,children:W.jsx(y,{className:`w-4 h-4 ${F?`animate-spin`:``}`})})]}),S&&W.jsx(P,{variant:`default`,padding:`sm`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold`,children:S}),F?W.jsxs(`div`,{className:`py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]`,children:[W.jsx(L,{className:`w-4 h-4 animate-spin`}),W.jsx(`span`,{children:`جاري تحميل المستخدمين...`})]}):t.length===0?W.jsx(R,{title:`لا يوجد مستخدمون مطابقون لبحثك`}):W.jsx(m,{title:`المستخدمون (${V(t.length,c)})`,children:t.map(t=>{let r=(t.email||``).trim().toLowerCase()===sn,i=n[t.uid],F=i||(r?`reader`:t.role||`listener`),S=er(t.displayName,t.email),j=t.uid===e.uid,Q=a===t.uid,T=r?i===`listener`?`${t.email||t.uid} · قارئ مُعطّل بواسطة المالك`:`${t.email||t.uid} · قارئ افتراضي (قابل للتعديل)`:t.email||t.uid;return W.jsx(I,{title:S,subtitle:T,trailing:W.jsxs(`div`,{className:`flex items-center gap-1.5 shrink-0`,children:[W.jsx(`span`,{className:`text-xs font-semibold px-2.5 py-1 rounded-sm bg-[var(--primary-tint)] text-[var(--primary)]`,children:F===`owner`?`مالك`:F===`reader`?`قارئ`:`مستمع`}),F!==`owner`&&!j&&W.jsxs(W.Fragment,{children:[W.jsx(z,{size:`sm`,variant:F===`reader`?`ghost`:`secondary`,loading:Q,onClick:()=>te(t,F===`reader`?`listener`:`reader`),children:F===`reader`?`إرجاع لمستمع`:`ترقية لقارئ`}),W.jsx(M,{label:`حذف ${S}`,variant:`ghost`,onClick:()=>D(t),className:`text-[var(--danger)]`,children:W.jsx(v,{className:`w-4 h-4`})})]})]})},t.uid)})})]}),di=[{id:`email`,label:`البريد الإلكتروني`,placeholder:`name@example.com`},{id:`telegram`,label:`تيليجرام`,placeholder:`https://t.me/username`},{id:`whatsapp`,label:`واتساب`,placeholder:`https://wa.me/201...`},{id:`youtube`,label:`يوتيوب`,placeholder:`https://youtube.com/@handle`},{id:`instagram`,label:`إنستغرام`,placeholder:`https://instagram.com/handle`},{id:`x`,label:`إكس (تويتر)`,placeholder:`https://x.com/handle`},{id:`facebook`,label:`فيسبوك`,placeholder:`https://facebook.com/page`},{id:`github`,label:`جيت هب`,placeholder:`https://github.com/username`},{id:`website`,label:`موقع شخصي`,placeholder:`https://example.com`}],G=()=>{var e,t,n,r,j,Q,u,a,c,d,y,D,ne,x,o,ae,se,L,en,tn,rn,sn,ir,ar,or,sr,cr,lr,ur,ti;let ni=et(),H=T(e=>e.user),ii=T(e=>e.setUser),G=T(e=>e.settings),ea=i(e=>e.recitations),K=i(e=>e.reciterProfile),ta=i(e=>e.setReciterProfile),na=i(e=>e.makerConfig),ra=i(e=>e.setMakerConfig),q=ue(e=>e.showToast),ia=(H==null?void 0:H.role)===`owner`,[J,aa]=U.useState(`maker`),[Y,X]=U.useState(na),[oa,sa]=U.useState(!1),[ca,la]=U.useState(!1),[Z,ua]=U.useState(`telegram`),[da,eo]=U.useState(``),[to,no]=U.useState(``),[ro,io]=U.useState(K.name),[ao,oo]=U.useState(K.avatarUrl),[so,co]=U.useState((e=(t=K.portraitFocalPoint)==null?void 0:t.x)==null?50:e),[lo,uo]=U.useState((n=(r=K.portraitFocalPoint)==null?void 0:r.y)==null?20:n),[es,ts]=U.useState(!1),[ns,rs]=U.useState([]),[is,as]=U.useState({}),[os,ss]=U.useState(null),[cs,ls]=U.useState(null),[us,ds]=U.useState(!1),[ec,tc]=U.useState(!1),[nc,rc]=U.useState(null),[ic,ac]=U.useState(``),[C,oc]=U.useState(null),[sc,cc]=U.useState(!1),[lc,uc]=U.useState(!1),[dc,el]=U.useState(!1),[tl,nl]=U.useState(`all`),[$,rl]=U.useState(null),[il,al]=U.useState(!1),[ol,sl]=U.useState([]),[cl,ll]=U.useState(!1),[ul,dl]=U.useState([]),[eu,tu]=U.useState(!1);U.useEffect(()=>{X(na)},[na]),U.useEffect(()=>{var e,t,n,r;io(K.name),oo(K.avatarUrl),co((e=(t=K.portraitFocalPoint)==null?void 0:t.x)==null?50:e),uo((n=(r=K.portraitFocalPoint)==null?void 0:r.y)==null?20:n)},[K]);let nu=U.useCallback(()=>{tc(!0),rc(null),Promise.all([oe(O(_(an,`users`),s(200))),oe(O(_(an,`roles`),s(200))).catch(()=>null)]).then(([e,t])=>{let n=e.docs.map(e=>({...e.data(),uid:e.data().uid||e.id}));if(rs(n),t){let e={};t.docs.forEach(t=>{var n;let r=(n=t.data())==null?void 0:n.role;(r===`owner`||r===`reader`||r===`listener`)&&(e[t.id]=r)}),as(e)}}).catch(e=>{let t=(e==null?void 0:e.code)||`unknown`;rc(`تعذر جلب قائمة المستخدمين (${t}). تحقق من إعدادات الحماية وصلاحية حساب المالك.`)}).finally(()=>tc(!1))},[]),ru=U.useCallback(()=>{ll(!0),g(50).then(sl).finally(()=>ll(!1))},[]);U.useEffect(()=>{ia&&(J===`users`&&ns.length===0&&!nc&&nu(),J===`orphans`&&ru(),J===`audit`&&(tu(!0),dn(40).then(dl).finally(()=>tu(!1))))},[ia,J,ns.length,nc,nu,ru]);let iu=U.useMemo(()=>ea.reduce((e,t)=>e+(t.listenCount||0),0),[ea]),au=U.useMemo(()=>ns.filter(e=>(e.displayName||``).toLowerCase().includes(ic.toLowerCase())||(e.email||``).toLowerCase().includes(ic.toLowerCase())),[ns,ic]),ou=U.useMemo(()=>ea.filter(e=>tl===`all`||(e.status||`published`)===tl),[ea,tl]);if(!ia||!H)return W.jsxs(`div`,{className:`min-h-dvh flex flex-col`,children:[W.jsx(nt,{title:`الديوان (لوحة المالك)`,backTo:`/more`}),W.jsx(`div`,{className:`max-w-lg mx-auto px-4 py-12 w-full`,children:W.jsx(R,{icon:W.jsx(S,{className:`w-7 h-7 text-[var(--danger)]`}),title:`لوحة «الديوان» حصرية لمالك المشروع`,description:`هذه اللوحة مخصّصة لحساب مالك المشروع فقط.`,actionLabel:`العودة للمزيد`,onAction:()=>ni(`/more`)})})]});let su=()=>{var e;let t=to.trim();if(!t)return;if(Z===`email`&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)){q(`يرجى إدخال بريد إلكتروني صحيح.`,`warning`);return}if(Z!==`email`&&!/^https?:\/\/.+/i.test(t)){q(`يرجى إدخال رابط يبدأ بـ https:// أو http://`,`warning`);return}let n=((e=di.find(e=>e.id===Z))==null?void 0:e.label)||Z,r={id:`ch-${Date.now()}`,platform:Z,label:da.trim()||n,value:t,visible:!0,order:Y.channels.length};X(e=>({...e,channels:[...e.channels,r]})),eo(``),no(``)},cu=(e,t)=>{let n=e+t;if(n<0||n>=Y.channels.length)return;let r=[...Y.channels];[r[e],r[n]]=[r[n],r[e]],X(e=>({...e,channels:r.map((e,t)=>({...e,order:t}))}))},lu=async()=>{sa(!0);let e=dt({...Y,updatedAt:Date.now()});ra(e),nn(e);try{await ct(e,H.uid),q(`تم حفظ الإهداء وأزمنة الافتتاحية وبطاقة الصانع في السحابة بنجاح.`,`success`)}catch(e){q(`تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.`,`warning`)}finally{sa(!1)}},uu=e=>e===`permission-denied`?`إعدادات الحماية الحالية لا تسمح بتعديل الصلاحيات. تأكد من تحديث إعدادات الحماية ونشرها ثم أعد المحاولة.`:e===`unauthenticated`?`انتهت جلسة تسجيل الدخول. سجّل الخروج ثم ادخل بحساب المالك مرة أخرى.`:e===`unavailable`?`تعذر الاتصال بخوادم السحابة حاليًا. تحقق من الإنترنت ثم أعد المحاولة.`:e===`failed-precondition`?`إعداد قاعدة البيانات غير مكتمل أو يرفض الطلب حاليًا.`:`السحابة رفضت حفظ تعديل الصلاحية. انسخ إعدادات الحماية المحدّثة ونفّذها ثم أعد المحاولة.`,du=async()=>{try{await navigator.clipboard.writeText(ri),ds(!0),q(`تم نسخ إعدادات الحماية المحدّثة للحافظة.`,`success`),window.setTimeout(()=>ds(!1),2600)}catch(e){q(`تعذر النسخ التلقائي — يرجى المحاولة يدويًا.`,`warning`)}},ed=async(e,t)=>{ss(e.uid),ls(null);let n=er(e.displayName,e.email);try{await tr({targetUid:e.uid,targetEmail:e.email,targetName:n,nextRole:t,actorUid:H.uid}),as(n=>({...n,[e.uid]:t})),rs(n=>n.map(n=>n.uid===e.uid?{...n,role:t}:n)),q(t===`reader`?`تمت ترقية ${n} إلى لوحة القارئ بنجاح.`:`تمت إعادة ${n} إلى صلاحية مستمع.`,`success`)}catch(e){let t=(e==null?void 0:e.code)||`unknown`,n=uu(t);ls({code:t,detail:n}),q(`السحابة رفضت الترقية (${t}).`,`warning`)}finally{ss(null)}},td=async()=>{if(!C||!H)return;cc(!0),ls(null);let e=er(C.displayName,C.email);try{await un({targetUid:C.uid,targetEmail:C.email,targetName:e,actorUid:H.uid}),rs(e=>e.filter(e=>e.uid!==C.uid)),as(e=>{let t={...e};return(C.email||``).trim().toLowerCase()===`fareedhosiensinger@gmail.com`?t[C.uid]=`listener`:delete t[C.uid],t}),oc(null),q(`تمت إزالة ${e} من التطبيق وإلغاء صلاحياته بنجاح.`,`success`)}catch(e){let t=(e==null?void 0:e.code)||`unknown`,n=uu(t);ls({code:t,detail:n}),q(`تعذر حذف المستخدم من السحابة (${t}).`,`warning`)}finally{cc(!1)}},nd=async()=>{uc(!0);try{await ut(),q(`تم إرسال رابط التوثيق إلى بريدك الإلكتروني.`,`success`)}catch(e){q(`تعذر إرسال رابط التوثيق حاليًا، يرجى المحاولة بعد دقيقة.`,`warning`)}finally{uc(!1)}},rd=async()=>{el(!0);try{let e=await st();e&&(ii(e),q(e.emailVerified?`تم التحقق من توثيق البريد الإلكتروني بنجاح.`:`البريد لم يُوثّق بعد؛ افتح الرابط المرسل في بريدك ثم أعد التحديث.`,e.emailVerified?`success`:`info`))}catch(e){q(`تعذر تحديث حالة الحساب حاليًا.`,`warning`)}finally{el(!1)}},id=async()=>{ts(!0);let e=on({...K,name:ro.trim()||K.name,avatarUrl:ao||K.avatarUrl,portraitFocalPoint:{x:so,y:lo}});ta(e),cn(e),F(e.avatarUrl,e.name);try{await lt(e,H.uid),q(`تم حفظ صورة القارئ وتحديث الأيقونة الحية بنجاح.`,`success`)}catch(e){q(`تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.`,`warning`)}finally{ts(!1)}},ad=()=>{X(e=>({...e,dedicationEnabled:!0,dedicationText:B.dedicationText,dedicationSubtext:B.dedicationSubtext,dedicationDurationMs:B.dedicationDurationMs,dedicationSubtextDurationMs:B.dedicationSubtextDurationMs,dedicationSubtextHoldMs:B.dedicationSubtextHoldMs,penWriteDurationMs:B.penWriteDurationMs,makerHoldDurationMs:B.makerHoldDurationMs,makerSlideDurationMs:B.makerSlideDurationMs,reciterDurationMs:B.reciterDurationMs}))},od=!!(Y.dedicationSubtext||``).trim(),sd=(((Y.dedicationEnabled!==!1&&(Y.dedicationText||``).trim()?Math.round(((j=Y.dedicationDurationMs)==null?3600:j)*(od?.88:1))+(od?220+((Q=Y.dedicationSubtextDurationMs)==null?6400:Q)+((u=Y.dedicationSubtextHoldMs)==null?1400:u):750)+650:0)+((a=Y.penWriteDurationMs)==null?4600:a)+160+((c=Y.makerHoldDurationMs)==null?700:c)+((d=Y.makerSlideDurationMs)==null?1350:d)+((y=Y.reciterDurationMs)==null?4400:y))/1e3).toFixed(1),cd=((D=Y.dedicationSubtextDurationMs)==null?6400:D)/1e3,ld=cd>=8?`هادئة جدًا ومتأنية`:cd>=5?`متوازنة ومريحة للقراءة`:`سريعة`;return W.jsxs(`div`,{className:`min-h-dvh flex flex-col w-full max-w-full overflow-x-clip`,children:[W.jsx(nt,{title:`الديوان (لوحة المالك)`,backTo:`/more`}),W.jsxs(`div`,{className:`max-w-5xl w-full min-w-0 mx-auto px-4 py-4 space-y-5 overflow-x-clip`,children:[W.jsx(tt,{fullWidth:!0,ariaLabel:`أقسام الديوان`,value:J,onChange:aa,options:[{value:`maker`,label:`التوقيع`},{value:`legal`,label:`الخصوصية والشروط`},{value:`users`,label:`الأدوار`},{value:`recitations`,label:`التلاوات`},{value:`content`,label:`مِشكاة والأذكار`},{value:`adhan`,label:`الأذان`},{value:`orphans`,label:`اليتامى`},{value:`audit`,label:`التدقيق`}]}),J===`legal`&&(H==null?void 0:H.uid)&&W.jsx(oi,{actorUid:H.uid}),J===`content`&&W.jsx(rr,{}),J===`adhan`&&W.jsx(ai,{}),J===`maker`&&W.jsxs(`div`,{className:`grid grid-cols-1 lg:grid-cols-12 gap-4 items-start`,children:[W.jsxs(P,{variant:`elevated`,padding:`lg`,className:`lg:col-span-7 space-y-4`,children:[W.jsx(`h2`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`هوية الصانع وقنوات التواصل الرسمية`}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`التوقيع الرسمي`}),W.jsx(`input`,{type:`text`,value:Y.makerTitle,onChange:e=>X(t=>({...t,makerTitle:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم صاحب المشروع`}),W.jsx(`input`,{type:`text`,value:Y.makerName,onChange:e=>X(t=>({...t,makerName:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]})]}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`العنوان الفرعي بالافتتاحية`}),W.jsx(`input`,{type:`text`,value:Y.introCreditSubtext||``,onChange:e=>X(t=>({...t,introCreditSubtext:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`نص الحقوق`}),W.jsx(`input`,{type:`text`,value:Y.copyrightText,onChange:e=>X(t=>({...t,copyrightText:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]})]}),W.jsxs(P,{variant:`inset`,padding:`md`,className:`space-y-3 border-[color-mix(in_srgb,var(--gold)_38%,var(--line))]`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[W.jsxs(`div`,{children:[W.jsx(`div`,{className:`text-sm font-semibold text-[var(--primary)]`,children:`خط قراءة المصحف المعتمد`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`صلاحية حصرية للمالك لتوحيد خط قراءة المصحف لدى جميع المستخدمين (يبقى التحكم في الحجم للمستخدم).`})]}),W.jsx(`span`,{className:`text-xs font-semibold text-[var(--gold)]`,children:l(Y.readingFontFamily||`amiri_quran`).label})]}),W.jsx(`div`,{className:`grid grid-cols-2 sm:grid-cols-3 gap-2`,children:re.map(e=>{let t=(Y.readingFontFamily||`amiri_quran`)===e.id;return W.jsxs(`button`,{type:`button`,onClick:()=>X(t=>({...t,readingFontFamily:e.id})),className:`p-2.5 rounded-md border text-start transition-colors cursor-pointer space-y-1 ${t?`bg-[var(--primary-tint)] border-[var(--primary)] shadow-xs`:`bg-[var(--surface)] border-[var(--line)] hover:border-[var(--line-strong)]`}`,children:[W.jsxs(`div`,{className:`flex items-center justify-between gap-1.5`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink)] truncate`,children:e.label}),t&&W.jsx(ce,{className:`w-3.5 h-3.5 text-[var(--primary)] shrink-0`})]}),W.jsx(`p`,{className:`text-sm text-[var(--ink-2)] truncate`,style:{fontFamily:e.cssFamily},children:`بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ`})]},e.id)})}),W.jsx(`div`,{className:`rounded-md border border-[color-mix(in_srgb,var(--gold)_32%,var(--line))] bg-[var(--surface)] px-4 py-3 text-center`,children:W.jsx(`p`,{className:`text-xl text-[var(--ink)] leading-[2.2]`,style:{fontFamily:l(Y.readingFontFamily||`amiri_quran`).cssFamily},children:`إِنَّآ أَعۡطَيۡنَٰكَ ٱلۡكَوۡثَرَ ﴿١﴾ فَصَلِّ لِرَبِّكَ وَٱنۡحَرۡ ﴿٢﴾`})})]}),W.jsxs(P,{variant:`inset`,padding:`md`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[W.jsxs(`div`,{children:[W.jsx(`div`,{className:`text-sm font-semibold text-[var(--primary)]`,children:`الإهداء ومشهد الافتتاحية`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`يظهر الإهداء أولًا بالمنتصف، ثم يُكتب التوقيع بالقلم بالمنتصف وينزلق للأسفل ليظهر القارئ وصورته.`})]}),W.jsxs(`span`,{className:`text-xs font-semibold text-[var(--gold)] tabular-nums`,children:[`المجموع: `,V(sd,G.digitsMode),` ث`]})]}),W.jsxs(`div`,{className:`flex items-center justify-between gap-3 py-1`,children:[W.jsxs(`div`,{className:`min-w-0`,children:[W.jsx(`div`,{className:`text-xs font-semibold text-[var(--ink)]`,children:`إظهار عبارة الإهداء قبل الافتتاحية`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`تُعرض منفردة في منتصف الشاشة قبل اسم الصانع والقارئ.`})]}),W.jsx(de,{checked:Y.dedicationEnabled!==!1,onChange:e=>X(t=>({...t,dedicationEnabled:e})),ariaLabel:`إظهار عبارة الإهداء قبل الافتتاحية`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`نص الإهداء (بمنتصف الصفحة)`}),W.jsx(`input`,{type:`text`,value:(ne=Y.dedicationText)==null?``:ne,onChange:e=>X(t=>({...t,dedicationText:e.target.value})),placeholder:`على روح خال القارئ`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`النص الفرعي / الدعاء أسفل الإهداء`}),W.jsx(`textarea`,{rows:3,value:(x=Y.dedicationSubtext)==null?``:x,onChange:e=>X(t=>({...t,dedicationSubtext:e.target.value})),placeholder:`اكتب الدعاء أو النص الفرعي (تُكتب كل جملة على حدة بتتابع هادئ)...`,className:`w-full p-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm leading-relaxed`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] mt-1`,children:`يُقسَّم النص تلقائيًا عند الفواصل العربية (،) أو السطر الجديد ليُكتب جملةً تلو الأخرى من اليمين إلى اليسار.`})]}),W.jsxs(`div`,{className:`space-y-3 pt-1`,children:[W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن كتابة الإهداء الرئيسي`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[V((((o=Y.dedicationDurationMs)==null?3600:o)/1e3).toFixed(1),G.digitsMode),` `,`ث`]})]}),W.jsx(N,{ariaLabel:`زمن كتابة الإهداء الرئيسي`,min:1,max:12,step:.1,value:((ae=Y.dedicationDurationMs)==null?3600:ae)/1e3,onChange:e=>X(t=>({...t,dedicationDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن وسرعة كتابة النص الفرعي (الدعاء)`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[V(cd.toFixed(1),G.digitsMode),` ث ·`,` `,ld]})]}),W.jsx(N,{ariaLabel:`زمن وسرعة كتابة النص الفرعي`,min:1.5,max:16,step:.2,value:cd,onChange:e=>X(t=>({...t,dedicationSubtextDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`وقفة قراءة الدعاء قبل الانتقال للتوقيع`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[V((((se=Y.dedicationSubtextHoldMs)==null?1400:se)/1e3).toFixed(1),G.digitsMode),` `,`ث`]})]}),W.jsx(N,{ariaLabel:`وقفة قراءة الدعاء`,min:.5,max:6,step:.1,value:((L=Y.dedicationSubtextHoldMs)==null?1400:L)/1e3,onChange:e=>X(t=>({...t,dedicationSubtextHoldMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن كتابة «بقلم إسلام رمضان» بالريشة`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[V((((en=Y.penWriteDurationMs)==null?4600:en)/1e3).toFixed(1),G.digitsMode),` `,`ث`]})]}),W.jsx(N,{ariaLabel:`زمن كتابة الاسم بالريشة`,min:1,max:10,step:.1,value:((tn=Y.penWriteDurationMs)==null?4600:tn)/1e3,onChange:e=>X(t=>({...t,penWriteDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`وقفة قصيرة بالمنتصف بعد اكتمال الكتابة`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[V((((rn=Y.makerHoldDurationMs)==null?700:rn)/1e3).toFixed(1),G.digitsMode),` `,`ث`]})]}),W.jsx(N,{ariaLabel:`وقفة قصيرة بعد اكتمال الكتابة`,min:.3,max:5,step:.1,value:((sn=Y.makerHoldDurationMs)==null?700:sn)/1e3,onChange:e=>X(t=>({...t,makerHoldDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن سحب التوقيع للأسفل`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[V((((ir=Y.makerSlideDurationMs)==null?1350:ir)/1e3).toFixed(1),G.digitsMode),` `,`ث`]})]}),W.jsx(N,{ariaLabel:`زمن سحب التوقيع للأسفل`,min:.5,max:3,step:.1,value:((ar=Y.makerSlideDurationMs)==null?1350:ar)/1e3,onChange:e=>X(t=>({...t,makerSlideDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن تفتّح صورة القارئ وكتابة اسمه`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[V((((or=Y.reciterDurationMs)==null?4400:or)/1e3).toFixed(1),G.digitsMode),` `,`ث`]})]}),W.jsx(N,{ariaLabel:`زمن تفتّح صورة القارئ وكتابة اسمه`,min:1.8,max:10,step:.1,value:((sr=Y.reciterDurationMs)==null?4400:sr)/1e3,onChange:e=>X(t=>({...t,reciterDurationMs:Math.round(e*1e3)}))})]})]}),W.jsxs(`div`,{className:`flex flex-wrap gap-2 pt-2`,children:[W.jsx(z,{variant:`secondary`,size:`sm`,icon:W.jsx(ee,{className:`w-4 h-4`}),onClick:()=>la(!0),children:`معاينة الافتتاحية كاملة`}),W.jsx(z,{variant:`ghost`,size:`sm`,icon:W.jsx(E,{className:`w-4 h-4`}),onClick:ad,children:`استعادة الافتراضي`})]})]}),W.jsxs(P,{variant:`inset`,padding:`md`,className:`space-y-3`,children:[W.jsx(`div`,{className:`text-xs font-semibold text-[var(--primary)]`,children:`إضافة قناة تواصل`}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-3 gap-2`,children:[W.jsx(rt,{label:`منصة التواصل`,ariaLabel:`منصة التواصل`,value:Z,onChange:e=>ua(e),options:di.map(e=>({value:e.id,label:e.label})),className:`bg-[var(--surface)]`}),W.jsx(`input`,{type:`text`,value:da,onChange:e=>eo(e.target.value),placeholder:`الاسم الظاهر`,className:`min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs`}),W.jsx(`input`,{type:`text`,value:to,onChange:e=>no(e.target.value),placeholder:(cr=di.find(e=>e.id===Z))==null?void 0:cr.placeholder,dir:`ltr`,className:`min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs`})]}),W.jsx(z,{variant:`secondary`,size:`sm`,icon:W.jsx(le,{className:`w-4 h-4`}),onClick:su,children:`إضافة القناة`})]}),Y.channels.length>0&&W.jsx(m,{title:`القنوات المضافة`,children:Y.channels.map((e,t)=>W.jsx(I,{title:e.label,subtitle:e.value,trailing:W.jsxs(`div`,{className:`flex items-center gap-1`,children:[W.jsx(M,{label:`لأعلى`,variant:`ghost`,onClick:()=>cu(t,-1),children:W.jsx(ei,{className:`w-4 h-4`})}),W.jsx(M,{label:`لأسفل`,variant:`ghost`,onClick:()=>cu(t,1),children:W.jsx(dr,{className:`w-4 h-4`})}),W.jsx(M,{label:e.visible?`إخفاء`:`إظهار`,variant:`ghost`,onClick:()=>X(t=>({...t,channels:t.channels.map(t=>t.id===e.id?{...t,visible:!t.visible}:t)})),children:e.visible?W.jsx(at,{className:`w-4 h-4 text-[var(--success)]`}):W.jsx(ot,{className:`w-4 h-4`})}),W.jsx(M,{label:`حذف القناة`,variant:`ghost`,onClick:()=>X(t=>({...t,channels:t.channels.filter(t=>t.id!==e.id)})),className:`text-[var(--danger)]`,children:W.jsx(v,{className:`w-4 h-4`})})]})},e.id))}),W.jsxs(P,{variant:`inset`,padding:`md`,className:`space-y-3.5`,children:[W.jsxs(`div`,{className:`flex items-start justify-between gap-3`,children:[W.jsxs(`div`,{className:`flex items-center gap-2.5 min-w-0`,children:[W.jsx(`span`,{className:`w-9 h-9 rounded-md bg-gradient-to-b from-[#F4D98D] to-[#B78926] text-[#1A1305] flex items-center justify-center shrink-0 shadow-[0_3px_0_#7F5C13,inset_0_1px_0_rgba(255,255,255,0.6)]`,children:W.jsx(ie,{className:`w-4 h-4`,strokeWidth:2.3})}),W.jsxs(`div`,{className:`min-w-0`,children:[W.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:`زر مشاركة التطبيق`}),W.jsx(`div`,{className:`text-xs text-[var(--ink-2)]`,children:`يتحكم في الزر الظاهر للجميع في الرئيسية وصفحة المزيد لإرسال رابط التنزيل`})]})]}),W.jsx(de,{checked:Y.shareEnabled!==!1,onChange:e=>X(t=>({...t,shareEnabled:e})),ariaLabel:`إظهار زر مشاركة التطبيق`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`نص زر المشاركة`}),W.jsx(`input`,{value:(lr=Y.shareButtonLabel)==null?`انشر الأجر`:lr,onChange:e=>X(t=>({...t,shareButtonLabel:e.target.value})),placeholder:`انشر الأجر`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-semibold`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`رابط صفحة تنزيل التطبيق`}),W.jsx(`input`,{dir:`ltr`,type:`url`,value:(ur=Y.shareUrl)==null?`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`:ur,onChange:e=>X(t=>({...t,shareUrl:e.target.value})),placeholder:`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs font-mono text-start`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`رسالة المشاركة المرافقة للرابط`}),W.jsx(`textarea`,{rows:2,value:(ti=Y.shareMessage)==null?`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`:ti,onChange:e=>X(t=>({...t,shareMessage:e.target.value})),placeholder:`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`,className:`w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs leading-relaxed resize-y`})]}),W.jsxs(`div`,{className:`flex flex-wrap gap-2`,children:[W.jsxs(`button`,{type:`button`,onClick:async()=>{let e=w(Y),t=await te(Y);t===`copied`?q(`تم نسخ رابط المشاركة (${e.url})`,`success`):t===`shared`?q(`تم فتح نافذة المشاركة بنجاح`,`success`):t===`failed`&&q(`تعذرت المشاركة، تحقق من الرابط`,`warning`)},className:`btn-3d-gold min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`,children:[W.jsx(ie,{className:`w-3.5 h-3.5`}),W.jsx(`span`,{children:`تجربة المشاركة الآن`})]}),W.jsxs(`button`,{type:`button`,onClick:()=>X(e=>({...e,shareEnabled:!0,shareButtonLabel:`انشر الأجر`,shareUrl:`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`,shareMessage:`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`})),className:`btn-3d-secondary min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`,children:[W.jsx(E,{className:`w-3.5 h-3.5`}),W.jsx(`span`,{children:`استعادة الرابط الرسمي`})]})]})]}),W.jsx(z,{variant:`primary`,fullWidth:!0,loading:oa,onClick:lu,children:`حفظ ونشر بطاقة الصانع`})]}),W.jsxs(`div`,{className:`lg:col-span-5 space-y-4`,children:[W.jsxs(P,{variant:`default`,padding:`lg`,className:`text-center space-y-3`,children:[W.jsx(`div`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`معاينة التوقيع`}),W.jsx(p,{size:`md`,label:Y.makerTitle||`بقلم إسلام رمضان`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:Y.introCreditSubtext}),W.jsx(`div`,{className:`flex flex-wrap justify-center gap-2`,children:Y.channels.filter(e=>e.visible).map(e=>W.jsx(`span`,{className:`px-3 py-1 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold`,children:e.label},e.id))}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] pt-2 border-t border-[var(--line)]`,children:Y.copyrightText})]}),W.jsxs(P,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{children:[W.jsx(`h3`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`تغيير صورة القارئ واسمه`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:`تُحدَّث صورة القارئ فورًا داخل التطبيق وأيقونة المتصفح وشاشة القفل دون إعادة تثبيت. أما أيقونة الشاشة الرئيسية المثبّتة على الهاتف فيمنع أندرويد وآيفون استبدالها بصورة خارجية عن بُعد، وتُحدَّث مع إصدار APK الجديد الذي يُثبَّت الآن فوق النسخة السابقة كتحديث مباشر.`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم القارئ الظاهر`}),W.jsx(`input`,{type:`text`,value:ro,onChange:e=>io(e.target.value),placeholder:`القارئ فريد حسين`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),W.jsx(nr,{avatarUrl:ao,altName:ro,focalX:so,focalY:lo,onAvatarChange:oo,onFocalXChange:co,onFocalYChange:uo}),W.jsx(z,{variant:`primary`,fullWidth:!0,loading:es,onClick:id,children:`حفظ صورة القارئ واسمه`})]})]})]}),J===`users`&&W.jsx(ui,{currentUser:H,users:au,roleDocsMap:is,userSearch:ic,onUserSearchChange:ac,loadingUsers:ec,usersError:nc,copiedRules:us,sendingVerify:lc,refreshingVerify:dc,updatingRoleUid:os,roleActionError:cs,digitsMode:G.digitsMode,onCopyRules:du,onCopyText:async(e,t,n)=>{try{await navigator.clipboard.writeText(e),q(t,`success`)}catch(t){q(n||e,n?`warning`:`info`)}},onResendVerify:nd,onRefreshVerify:rd,onLoadUsers:nu,onToggleRole:ed,onRequestDeleteUser:oc,verifyEmailTemplateHtml:`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>تفعيل البريد الإلكتروني — القارئ فريد حسين</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE4;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1C1915;direction:rtl;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F4EFE4;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="580" style="max-width:580px;width:100%;background-color:#FFFDF8;border:1px solid #DFD4B8;border-radius:22px;overflow:hidden;box-shadow:0 16px 42px rgba(10,54,44,0.12);">
          <!-- Gold top crest -->
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#B9923A 0%,#ECD698 50%,#B9923A 100%);font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Royal emerald hero header -->
          <tr>
            <td align="center" style="background:linear-gradient(155deg,#125A49 0%,#0B3F33 65%,#072921 100%);padding:34px 28px 28px;text-align:center;">
              <div style="font-size:15px;color:#ECD698;letter-spacing:0.3px;margin-bottom:14px;">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 14px;">
                <tr>
                  <td style="padding:3px;border-radius:999px;border:2px solid #D9B45B;background-color:#072921;">
                    <img src="https://iso84268e-ship-it.github.io/Fareeed/assets/images/reciter-portrait-256.webp" alt="القارئ فريد حسين" width="84" height="84" style="display:block;width:84px;height:84px;border-radius:50%;object-fit:cover;" />
                  </td>
                </tr>
              </table>
              <div style="font-size:23px;font-weight:700;color:#FFFFFF;margin-bottom:4px;">القارئ فريد حسين</div>
              <div style="font-size:13px;color:#E7DFC8;">رحلتك مع كتاب الله تبدأ بخطوة واحدة</div>
            </td>
          </tr>
          <!-- Main body -->
          <tr>
            <td style="padding:32px 28px 24px;text-align:right;line-height:1.95;">
              <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#ECF5F2;border:1px solid #C6E0D7;color:#0E5A4A;font-size:12px;font-weight:700;margin-bottom:12px;">
                تأكيد الحساب
              </div>
              <h1 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#0E5A4A;">أهلًا وسهلًا بك، %DISPLAY_NAME%</h1>
              <p style="margin:0 0 14px;font-size:15px;color:#2E2923;">
                السلام عليكم ورحمة الله وبركاته، يسعدنا انضمامك إلى تطبيق <strong>القارئ فريد حسين</strong>.
                اضغط على الزر أدناه لتأكيد بريدك الإلكتروني وتفعيل حسابك بالكامل.
              </p>
              <p style="margin:0 0 22px;font-size:14px;color:#5A5349;">
                بعد التفعيل ستتمكّن من حفظ علاماتك المرجعية وسجل استماعك ومزامنتها عبر جميع أجهزتك بسلاسة وأمان.
              </p>
              <!-- Primary CTA -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:10px 0 24px;">
                <tr>
                  <td align="center">
                    <a href="%LINK%" style="display:inline-block;background:linear-gradient(135deg,#0E5A4A 0%,#094034 100%);color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:14px 36px;border-radius:12px;border:1px solid #C9A452;box-shadow:0 8px 20px rgba(14,90,74,0.22);">
                      تأكيد البريد الإلكتروني وتفعيل الحساب
                    </a>
                  </td>
                </tr>
              </table>
              <!-- Fallback link -->
              <p style="margin:0 0 6px;font-size:12px;color:#6E655A;">إن لم يعمل الزر، انسخ الرابط التالي وافتحه في المتصفح:</p>
              <p style="margin:0 0 18px;font-size:11.5px;direction:ltr;text-align:left;word-break:break-all;background-color:#F4EFE4;border:1px dashed #D7CBB0;padding:10px 12px;border-radius:10px;">
                <a href="%LINK%" style="color:#0E5A4A;text-decoration:none;">%LINK%</a>
              </p>
              <p style="margin:0;font-size:13px;color:#6E655A;">
                إن لم تقم بإنشاء هذا الحساب، يمكنك تجاهل هذه الرسالة بأمان.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F3EDE0;border-top:1px solid #E4D8BC;padding:18px 24px;text-align:center;">
              <div style="font-size:13px;color:#0E5A4A;font-weight:700;margin-bottom:4px;">مع أطيب التحيات، فريق تطبيق القارئ فريد حسين</div>
              <div style="font-size:12px;color:#6E655A;">نسأل الله أن ينفع بهذا العمل ويجعله خالصًا لوجهه الكريم</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`,resetPasswordTemplateHtml:`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>إعادة تعيين كلمة المرور — القارئ فريد حسين</title>
</head>
<body style="margin:0;padding:0;background-color:#F4EFE4;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1C1915;direction:rtl;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F4EFE4;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="580" style="max-width:580px;width:100%;background-color:#FFFDF8;border:1px solid #DFD4B8;border-radius:22px;overflow:hidden;box-shadow:0 16px 42px rgba(10,54,44,0.12);">
          <!-- Gold top crest -->
          <tr>
            <td style="height:4px;background:linear-gradient(90deg,#B9923A 0%,#ECD698 50%,#B9923A 100%);font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Royal emerald hero header -->
          <tr>
            <td align="center" style="background:linear-gradient(155deg,#125A49 0%,#0B3F33 65%,#072921 100%);padding:34px 28px 28px;text-align:center;">
              <div style="font-size:15px;color:#ECD698;letter-spacing:0.3px;margin-bottom:14px;">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 14px;">
                <tr>
                  <td style="padding:3px;border-radius:999px;border:2px solid #D9B45B;background-color:#072921;">
                    <img src="https://iso84268e-ship-it.github.io/Fareeed/assets/images/reciter-portrait-256.webp" alt="القارئ فريد حسين" width="84" height="84" style="display:block;width:84px;height:84px;border-radius:50%;object-fit:cover;" />
                  </td>
                </tr>
              </table>
              <div style="font-size:23px;font-weight:700;color:#FFFFFF;margin-bottom:4px;">القارئ فريد حسين</div>
              <div style="font-size:13px;color:#E7DFC8;">تلاوات قرآنية خاشعة برواية حفص عن عاصم</div>
            </td>
          </tr>
          <!-- Main body -->
          <tr>
            <td style="padding:32px 28px 24px;text-align:right;line-height:1.95;">
              <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#ECF5F2;border:1px solid #C6E0D7;color:#0E5A4A;font-size:12px;font-weight:700;margin-bottom:12px;">
                حماية الحساب والأمان
              </div>
              <h1 style="margin:0 0 12px;font-size:21px;font-weight:700;color:#0E5A4A;">طلب إعادة تعيين كلمة المرور</h1>
              <p style="margin:0 0 14px;font-size:15px;color:#2E2923;">
                السلام عليكم ورحمة الله وبركاته،<br />
                تلقّينا طلبًا لتعيين أو استعادة كلمة المرور الخاصة بحسابك
                (<strong style="color:#0E5A4A;direction:ltr;display:inline-block;">%EMAIL%</strong>)
                في تطبيق <strong>القارئ فريد حسين</strong>.
              </p>
              <p style="margin:0 0 22px;font-size:14px;color:#5A5349;">
                اضغط على الزر أدناه لفتح صفحة تعيين كلمة المرور الجديدة مباشرة داخل التطبيق (إن كان مثبّتًا على جهازك) أو عبر المتصفح بأمان تام.
              </p>
              <!-- Primary CTA -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:10px 0 24px;">
                <tr>
                  <td align="center">
                    <a href="%LINK%" style="display:inline-block;background:linear-gradient(135deg,#0E5A4A 0%,#094034 100%);color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:700;padding:14px 36px;border-radius:12px;border:1px solid #C9A452;box-shadow:0 8px 20px rgba(14,90,74,0.22);">
                      تعيين كلمة المرور الجديدة
                    </a>
                  </td>
                </tr>
              </table>
              <!-- Security tips panel -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#F7F3E9;border:1px solid #E5DCC4;border-radius:14px;margin-bottom:20px;">
                <tr>
                  <td style="padding:14px 18px;font-size:13px;color:#4B443B;line-height:1.85;">
                    <div style="font-weight:700;color:#8A6412;margin-bottom:4px;">تنبيهات أمان مهمة:</div>
                    <div>• هذا الرابط شخصي وصالح لفترة محدودة ويُستخدم مرة واحدة فقط.</div>
                    <div>• اختر كلمة مرور قوية لا تقل عن ٨ أحرف وتجمع بين الحروف والأرقام.</div>
                    <div>• لن نطلب منك أبدًا مشاركة كلمة مرورك مع أي شخص.</div>
                  </td>
                </tr>
              </table>
              <!-- Fallback link -->
              <p style="margin:0 0 6px;font-size:12px;color:#6E655A;">إن لم يعمل الزر، انسخ الرابط التالي وافتحه مباشرة:</p>
              <p style="margin:0 0 18px;font-size:11.5px;direction:ltr;text-align:left;word-break:break-all;background-color:#F4EFE4;border:1px dashed #D7CBB0;padding:10px 12px;border-radius:10px;">
                <a href="%LINK%" style="color:#0E5A4A;text-decoration:none;">%LINK%</a>
              </p>
              <p style="margin:0;font-size:13px;color:#6E655A;">
                إن لم تكن أنت من طلب إعادة التعيين، يمكنك تجاهل هذه الرسالة بأمان ولن يتغير شيء في حسابك.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background-color:#F3EDE0;border-top:1px solid #E4D8BC;padding:18px 24px;text-align:center;">
              <div style="font-size:13px;color:#0E5A4A;font-weight:700;margin-bottom:4px;">مع أطيب التحيات، فريق تطبيق القارئ فريد حسين</div>
              <div style="font-size:12px;color:#6E655A;">جعلها الله في ميزان الحسنات، وبارك في تلاوتكم وتدبّركم</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`}),J===`recitations`&&W.jsx(si,{recFilter:tl,onRecFilterChange:nl,recitations:ou,digitsMode:G.digitsMode,onUpdateStatus:async(e,t)=>{try{await A(k(an,`recitations`,e.id),{status:t,updatedAt:Date.now()}),await ln({actorUid:H.uid,action:`UPDATE_RECITATION_STATUS`,target:`recitations/${e.id}`,summary:`تغيير حالة ${e.surahName} إلى ${t}`}),q(`تم تحديث حالة ${e.surahName}.`,`success`)}catch(e){q(`تعذر تغيير حالة التلاوة.`,`danger`)}},onOpenSync:e=>ni(`/studio/sync/${e}`),onRequestDelete:rl}),J===`orphans`&&W.jsx(ci,{orphans:ol,loading:cl,digitsMode:G.digitsMode,onRefresh:ru,onDismiss:async e=>{try{await h(e.id),sl(t=>t.filter(t=>t.id!==e.id)),q(`تمت إزالة السجل من طابور اليتامى.`,`success`)}catch(e){q(`تعذر إزالة السجل.`,`danger`)}}}),J===`audit`&&W.jsx(li,{logs:ul,loading:eu,totalListens:iu,digitsMode:G.digitsMode})]}),W.jsx(it,{open:!!$,onClose:()=>rl(null),title:`تأكيد حذف التلاوة`,footer:W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(z,{variant:`secondary`,onClick:()=>rl(null),children:`إلغاء`}),W.jsx(z,{variant:`danger`,loading:il,onClick:async()=>{if($){al(!0);try{await b({recitation:$,actorUid:H.uid}),q(`تم حذف ${$.surahName} وإدراج ملفها في طابور اليتامى.`,`info`),rl(null)}catch(e){q(`تعذر حذف التلاوة.`,`danger`)}finally{al(!1)}}},children:`حذف نهائي`})]}),children:W.jsxs(`p`,{className:`text-sm text-[var(--ink)]`,children:[`هل أنت متأكد من حذف تلاوة `,W.jsx(`strong`,{children:$==null?void 0:$.surahName}),` نهائيًا؟ سيُدرج مسار التخزين إن وُجد في طابور اليتامى.`]})}),W.jsx(it,{open:!!C,onClose:()=>oc(null),title:`تأكيد إزالة المستخدم`,footer:W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(z,{variant:`secondary`,onClick:()=>oc(null),children:`إلغاء`}),W.jsx(z,{variant:`danger`,loading:sc,onClick:td,children:`إزالة وإلغاء الصلاحية`})]}),children:W.jsxs(`div`,{className:`space-y-2 text-sm text-[var(--ink)] leading-relaxed`,children:[W.jsxs(`p`,{children:[`هل أنت متأكد من إزالة `,W.jsx(`strong`,{children:C?er(C.displayName,C.email):``}),` (`,(C==null?void 0:C.email)||(C==null?void 0:C.uid),`) من قائمة المستخدمين وإلغاء صلاحياته في السحابة؟`]}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`ملاحظة: لحذف بيانات الدخول نهائيًا من نظام المصادقة، يمكنك أيضًا إزالة الحساب من لوحة إدارة الحسابات.`})]})}),ca&&W.jsx(f,{makerConfig:Y,reciterProfile:K,isPreview:!0,onDismiss:()=>la(!1)})]})};export{G as OwnerPage};