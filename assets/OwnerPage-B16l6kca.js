import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{t,u as et,y as n}from"./vendor-react-B8d2CIYP.js";import{At as q,C as a,Ct as o,Dt as G,Et as c,Gt as l,H as u,M,Mt as f,N,Nt as m,Ot as h,Pt as B,R,Tt as v,U,V,at as x,bt as z,ct as C,d,j,jt as E,k,kt as L,l as ee,lt as te,m as D,n as A,p,rn as P,rt as T,u as ne,w,wt as re,y as ie}from"./index-CVUS_90R.js";import{g as ae,o as oe,p as se,s as ce,v as le,y as ue}from"./vendor-firebase-pZUAfQtH.js";import{C as de,E as F,M as K,N as r,O,S,_,a as tt,b,c as nt,d as rt,g,h as it,j as at,l as H,s,t as ot,u as st,v as J,w as ct,y}from"./ui-BxiwtcnN.js";import{t as lt}from"./eye-CoJ05J-b.js";import{t as ut}from"./eye-off-D1ZFt6Bf.js";import{D as dt,E as en,F as tn,I,L as nn,M as rn,N as an,O as on,f as sn,g as cn,h as ln,i,j as un,l as dn,p as er,s as tr,u as nr,y as rr}from"./firebase-BUGeNZ5y.js";import{G as ir,W,Z as ar,a as Y,r as or}from"./mediaUpload-CoRpjJpk.js";import{n as sr,t as cr}from"./ContentStudioManager-BKrG9QBp.js";import{t as lr}from"./star-CBJLGh7X.js";import{t as ur}from"./upload-T_k-PdKQ.js";import{t as dr}from"./sliders-vertical-DAUJSo-m.js";var ei=r(`arrow-down`,[[`path`,{d:`M12 5v14`,key:`s699le`}],[`path`,{d:`m19 12-7 7-7-7`,key:`1idqje`}]]),ti=r(`arrow-up`,[[`path`,{d:`m5 12 7-7 7 7`,key:`hav0vg`}],[`path`,{d:`M12 19V5`,key:`x0mq9r`}]]),ni=r(`music`,[[`path`,{d:`M9 18V5l12-2v13`,key:`1jmyc2`}],[`circle`,{cx:`6`,cy:`18`,r:`3`,key:`fqmcym`}],[`circle`,{cx:`18`,cy:`16`,r:`3`,key:`1hluhg`}]]),ri=r(`save`,[[`path`,{d:`M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z`,key:`1c8476`}],[`path`,{d:`M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7`,key:`1ydtos`}],[`path`,{d:`M7 3v4a1 1 0 0 0 1 1h7`,key:`t51u73`}]]),ii=r(`shield-alert`,[[`path`,{d:`M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z`,key:`oel41y`}],[`path`,{d:`M12 8v4`,key:`1got3b`}],[`path`,{d:`M12 16h.01`,key:`1drbdi`}]]),X=e(n(),1),ai=`rules_version = '2';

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
      return request.resource.data.keys().hasAll(['uid', 'role'])
        && request.resource.data.keys().hasOnly(['uid', 'email', 'displayName', 'photoURL', 'role', 'createdAt', 'updatedAt'])
        && request.resource.data.uid == uid
        && request.resource.data.role == 'listener'
        && (!('email' in request.resource.data) || request.resource.data.email == null || (request.resource.data.email is string && request.resource.data.email.size() <= 254))
        && (!('displayName' in request.resource.data) || request.resource.data.displayName == null || (request.resource.data.displayName is string && request.resource.data.displayName.size() <= 120))
        && (!('photoURL' in request.resource.data) || request.resource.data.photoURL == null || (request.resource.data.photoURL is string && request.resource.data.photoURL.size() <= 1024))
        && (!('createdAt' in request.resource.data) || request.resource.data.createdAt is number)
        && (!('updatedAt' in request.resource.data) || request.resource.data.updatedAt is number);
    }

    function isValidUserUpdate() {
      return request.resource.data.keys().hasOnly(['uid', 'email', 'displayName', 'photoURL', 'role', 'createdAt', 'updatedAt'])
        && (!('email' in request.resource.data) || request.resource.data.email == null || (request.resource.data.email is string && request.resource.data.email.size() <= 254))
        && (!('displayName' in request.resource.data) || request.resource.data.displayName == null || (request.resource.data.displayName is string && request.resource.data.displayName.size() <= 120))
        && (!('photoURL' in request.resource.data) || request.resource.data.photoURL == null || (request.resource.data.photoURL is string && request.resource.data.photoURL.size() <= 1024))
        && (!('createdAt' in request.resource.data) || request.resource.data.createdAt is number)
        && (!('updatedAt' in request.resource.data) || request.resource.data.updatedAt is number);
    }

    function isValidRecitation(data) {
      return data.keys().hasAll(['surahNumber', 'surahName', 'rewaya', 'audioUrl', 'duration']) && data.surahNumber is int && data.surahNumber >= 1 && data.surahNumber <= 114 && data.surahName is string && data.surahName.size() >= 1 && data.surahName.size() <= 100 && data.rewaya is string && data.rewaya.size() >= 1 && data.rewaya.size() <= 120 && data.audioUrl is string && data.audioUrl.size() >= 8 && data.audioUrl.size() <= 2048 && data.duration is number && data.duration > 0 && data.duration <= 28800;
    }

    function isValidListenKeyForAuth(k) {
      return isSignedIn() && k is string && k.matches('^' + request.auth.uid + '_[0-9]{8}$');
    }

    function isListenIncrementOnly(recitationId) {
      return isSignedIn()
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['listenCount', 'lastListenKey'])
        && isValidListenKeyForAuth(request.resource.data.lastListenKey)
        && request.resource.data.listenCount is int
        && ((!('listenCount' in resource.data) && request.resource.data.listenCount == 1) || (resource.data.listenCount is int && request.resource.data.listenCount == resource.data.listenCount + 1))
        && !exists(/databases/$(database)/documents/recitations/$(recitationId)/listens/$(request.resource.data.lastListenKey))
        && existsAfter(/databases/$(database)/documents/recitations/$(recitationId)/listens/$(request.resource.data.lastListenKey));
    }

    function isValidReciterProfile(data) {
      return data.keys().hasOnly(['name', 'bio', 'avatarUrl', 'bannerUrl', 'portraitFocalPoint', 'socialLinks', 'updatedAt', 'updatedBy'])
        && (!('name' in data) || (data.name is string && data.name.size() >= 1 && data.name.size() <= 120))
        && (!('bio' in data) || (data.bio is string && data.bio.size() <= 1500))
        && (!('avatarUrl' in data) || data.avatarUrl == null || (data.avatarUrl is string && data.avatarUrl.size() <= 1024))
        && (!('bannerUrl' in data) || data.bannerUrl == null || (data.bannerUrl is string && data.bannerUrl.size() <= 1024))
        && (!('portraitFocalPoint' in data) || data.portraitFocalPoint is map)
        && (!('socialLinks' in data) || data.socialLinks is map)
        && (!('updatedAt' in data) || data.updatedAt is number)
        && (!('updatedBy' in data) || (data.updatedBy is string && data.updatedBy.size() <= 128));
    }

    match /roles/{userId} {
      allow read: if isSignedIn() && (request.auth.uid == userId || isOwner());
      allow create, update: if isOwner() && userId != request.auth.uid && request.resource.data.keys().hasAll(['uid', 'role']) && request.resource.data.uid == userId && request.resource.data.role in ['reader', 'listener'];
      allow delete: if isOwner() && userId != request.auth.uid;
    }

    match /users/{userId} {
      allow read: if isSignedIn() && (request.auth.uid == userId || isOwner());
      allow create: if isSignedIn() && request.auth.uid == userId && isValidUserCreate(userId);
      allow update: if isSignedIn() && isValidUserUpdate() && ((request.auth.uid == userId && request.resource.data.role == resource.data.role && request.resource.data.uid == resource.data.uid) || isOwner());
      allow delete: if isSignedIn() && (request.auth.uid == userId || isOwner());

      match /data/{docId} {
        allow read: if isSignedIn() && request.auth.uid == userId;
        allow write: if isSignedIn() && request.auth.uid == userId && docId in ['prefs', 'bookmarks', 'history'] && request.resource.data.updatedAt is number;
      }
    }

    match /settings/{docId} {
      allow read: if true;
      allow write: if isOwnerOrReader() && (
        (docId == 'reciterProfile' && isValidReciterProfile(request.resource.data))
        || (isOwner() && request.resource.data.size() <= 30)
      );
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
      allow update: if (isOwnerOrReader() && isValidRecitation(request.resource.data)) || isListenIncrementOnly(recitationId);
      allow delete: if isOwnerOrReader();

      match /listens/{listenKey} {
        allow get: if isSignedIn() && isValidListenKeyForAuth(listenKey);
        allow list: if false;
        allow create: if isSignedIn()
          && isValidId(recitationId)
          && isValidListenKeyForAuth(listenKey)
          && exists(/databases/$(database)/documents/recitations/$(recitationId))
          && request.resource.data.keys().hasAll(['userId', 'dayKey', 'createdAt'])
          && request.resource.data.keys().hasOnly(['userId', 'dayKey', 'createdAt'])
          && request.resource.data.userId == request.auth.uid
          && request.resource.data.dayKey is string && request.resource.data.dayKey.matches('^[0-9]{8}$')
          && request.resource.data.createdAt is number;
        allow update, delete: if false;
      }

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
      allow create: if isOwnerOrReader() && request.resource.data.storagePath is string && request.resource.data.storagePath.size() > 0 && request.resource.data.storagePath.size() <= 512;
      allow delete: if isOwner();
    }

    match /alignmentJobs/{jobId} {
      allow read: if isOwnerOrReader();
      allow create, update: if isOwnerOrReader() && request.resource.data.recitationId is string && request.resource.data.recitationId.size() >= 1 && request.resource.data.recitationId.size() <= 128;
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

    function isValidErrorReportCreate(data) {
      return data.keys().hasAll(['fingerprint', 'severity', 'source', 'status', 'message', 'route', 'platform', 'appVersion', 'userRole', 'createdAt'])
        && data.keys().hasOnly(['fingerprint', 'severity', 'source', 'status', 'message', 'stackSnippet', 'route', 'platform', 'appVersion', 'userRole', 'createdAt'])
        && data.fingerprint is string && data.fingerprint.size() >= 4 && data.fingerprint.size() <= 64
        && data.severity in ['critical', 'high', 'medium']
        && data.source in ['react_boundary', 'window_error', 'unhandled_rejection', 'audio_engine', 'video_player', 'storage_sync', 'api', 'manual']
        && data.status == 'open'
        && data.message is string && data.message.size() >= 1 && data.message.size() <= 500
        && (!('stackSnippet' in data) || (data.stackSnippet is string && data.stackSnippet.size() <= 1300))
        && data.route is string && data.route.size() >= 1 && data.route.size() <= 200
        && data.platform is string && data.platform.size() >= 1 && data.platform.size() <= 50
        && data.appVersion is string && data.appVersion.size() >= 1 && data.appVersion.size() <= 40
        && data.userRole in ['guest', 'listener', 'reader', 'owner']
        && data.createdAt is number && data.createdAt >= 0;
    }

    match /errorReportRate/{uid} {
      allow get: if isSignedIn() && request.auth.uid == uid;
      allow list: if false;
      allow create: if isSignedIn()
        && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['lastReportAt'])
        && request.resource.data.lastReportAt == request.time;
      allow update: if isSignedIn()
        && request.auth.uid == uid
        && request.resource.data.keys().hasOnly(['lastReportAt'])
        && request.resource.data.lastReportAt == request.time
        && request.time >= resource.data.lastReportAt + duration.value(60, 's');
      allow delete: if false;
    }

    match /errorReports/{reportId} {
      allow read: if isOwner();
      allow create: if isSignedIn()
        && isValidId(reportId)
        && isValidErrorReportCreate(request.resource.data)
        && getAfter(/databases/$(database)/documents/errorReportRate/$(request.auth.uid)).data.lastReportAt == request.time;
      allow update: if isOwner()
        && isValidId(reportId)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status', 'resolvedAt', 'resolvedBy'])
        && request.resource.data.status in ['open', 'resolved']
        && (!('resolvedAt' in request.resource.data) || request.resource.data.resolvedAt == null || request.resource.data.resolvedAt is number)
        && (!('resolvedBy' in request.resource.data) || request.resource.data.resolvedBy == null || (request.resource.data.resolvedBy is string && request.resource.data.resolvedBy.size() <= 128));
      allow delete: if isOwner() && isValidId(reportId);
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

    function isValidUidMarker(data, expectedUid) {
      return data.keys().hasAll(['userId', 'createdAt'])
        && data.keys().hasOnly(['userId', 'createdAt'])
        && data.userId == expectedUid
        && data.createdAt is number && data.createdAt >= 0;
    }

    function isValidReelCreate(data) {
      return isValidReelMeta(data)
        && data.keys().hasAll(['authorUid', 'authorName', 'authorRole', 'viewCount', 'likeCount', 'saveCount', 'commentCount', 'createdAt', 'updatedAt'])
        && data.authorUid == request.auth.uid
        && data.authorName is string && data.authorName.size() >= 1 && data.authorName.size() <= 120
        && data.authorRole in ['owner', 'reader']
        && data.viewCount == 0
        && data.likeCount == 0
        && (!('shareCount' in data) || data.shareCount == 0)
        && data.saveCount == 0
        && data.commentCount == 0
        && data.createdAt is number
        && data.updatedAt is number;
    }

    function isReelMetaEditOnly() {
      return isOwnerOrReader()
        && isValidReelMeta(request.resource.data)
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['viewCount', 'likeCount', 'saveCount', 'commentCount', 'shareCount', 'lastCommentId', 'authorUid', 'createdAt'])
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

    function isReelCommentCounterDelta(delta) {
      return request.resource.data.diff(resource.data).affectedKeys().hasOnly(['commentCount', 'lastCommentId'])
        && isValidId(request.resource.data.lastCommentId)
        && request.resource.data.commentCount is int
        && request.resource.data.commentCount >= 0
        && (
          (!('commentCount' in resource.data) && delta == 1 && request.resource.data.commentCount == 1)
          || (('commentCount' in resource.data) && resource.data.commentCount is int && request.resource.data.commentCount == resource.data.commentCount + delta)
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
        || (isSignedIn() && isReelCounterDelta('viewCount', 1)
            && !exists(/databases/$(database)/documents/reels/$(reelId)/views/$(request.auth.uid))
            && existsAfter(/databases/$(database)/documents/reels/$(reelId)/views/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('shareCount', 1)
            && !exists(/databases/$(database)/documents/reels/$(reelId)/shares/$(request.auth.uid))
            && existsAfter(/databases/$(database)/documents/reels/$(reelId)/shares/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('likeCount', 1)
            && !exists(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid))
            && existsAfter(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('likeCount', -1)
            && exists(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid))
            && !existsAfter(/databases/$(database)/documents/reels/$(reelId)/likes/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('saveCount', 1)
            && !exists(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid))
            && existsAfter(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid)))
        || (isSignedIn() && isReelCounterDelta('saveCount', -1)
            && exists(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid))
            && !existsAfter(/databases/$(database)/documents/reels/$(reelId)/saves/$(request.auth.uid)))
        || (isSignedIn() && isVerifiedIfEmailProvider() && isReelCommentCounterDelta(1)
            && !exists(/databases/$(database)/documents/reels/$(reelId)/comments/$(request.resource.data.lastCommentId))
            && existsAfter(/databases/$(database)/documents/reels/$(reelId)/comments/$(request.resource.data.lastCommentId)))
        || (isSignedIn() && isVerifiedIfEmailProvider() && isReelCommentCounterDelta(-1)
            && exists(/databases/$(database)/documents/reels/$(reelId)/comments/$(request.resource.data.lastCommentId))
            && !existsAfter(/databases/$(database)/documents/reels/$(reelId)/comments/$(request.resource.data.lastCommentId)))
      );
      allow delete: if isOwnerOrReader() && isValidId(reelId);

      match /comments/{commentId} {
        allow read: if true;
        allow create: if isSignedIn() && isVerifiedIfEmailProvider()
          && isValidId(reelId)
          && isValidId(commentId)
          && exists(/databases/$(database)/documents/reels/$(reelId))
          && request.resource.data.keys().hasAll(['authorUid', 'authorName', 'text', 'createdAt'])
          && request.resource.data.keys().hasOnly(['authorUid', 'authorName', 'authorPhotoURL', 'authorRole', 'parentCommentId', 'replyToName', 'likeCount', 'text', 'createdAt'])
          && request.resource.data.authorUid == request.auth.uid
          && request.resource.data.authorName is string && request.resource.data.authorName.size() >= 1 && request.resource.data.authorName.size() <= 120
          && (!('authorPhotoURL' in request.resource.data) || request.resource.data.authorPhotoURL == null || (request.resource.data.authorPhotoURL is string && request.resource.data.authorPhotoURL.size() <= 1024))
          && (!('authorRole' in request.resource.data) || request.resource.data.authorRole == 'listener' || (request.resource.data.authorRole == 'reader' && isReader()))
          && (!('parentCommentId' in request.resource.data) || request.resource.data.parentCommentId == null || (isValidId(request.resource.data.parentCommentId) && exists(/databases/$(database)/documents/reels/$(reelId)/comments/$(request.resource.data.parentCommentId))))
          && (!('replyToName' in request.resource.data) || request.resource.data.replyToName == null || (request.resource.data.replyToName is string && request.resource.data.replyToName.size() <= 120))
          && (!('likeCount' in request.resource.data) || (request.resource.data.likeCount is int && request.resource.data.likeCount == 0))
          && request.resource.data.text is string && request.resource.data.text.size() >= 1 && request.resource.data.text.size() <= 600
          && request.resource.data.createdAt is number;
        allow update: if isSignedIn() && isVerifiedIfEmailProvider()
          && isValidId(reelId)
          && isValidId(commentId)
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['likeCount'])
          && request.resource.data.likeCount is int
          && request.resource.data.likeCount >= 0
          && (
            (
              ((!('likeCount' in resource.data) && request.resource.data.likeCount == 1)
                || (('likeCount' in resource.data) && resource.data.likeCount is int && request.resource.data.likeCount == resource.data.likeCount + 1))
              && !exists(/databases/$(database)/documents/reels/$(reelId)/comments/$(commentId)/likes/$(request.auth.uid))
              && existsAfter(/databases/$(database)/documents/reels/$(reelId)/comments/$(commentId)/likes/$(request.auth.uid))
            )
            || (
              ('likeCount' in resource.data) && resource.data.likeCount is int && request.resource.data.likeCount == resource.data.likeCount - 1
              && exists(/databases/$(database)/documents/reels/$(reelId)/comments/$(commentId)/likes/$(request.auth.uid))
              && !existsAfter(/databases/$(database)/documents/reels/$(reelId)/comments/$(commentId)/likes/$(request.auth.uid))
            )
          );
        allow delete: if isSignedIn() && (resource.data.authorUid == request.auth.uid || isOwnerOrReader());

        match /likes/{userId} {
          allow get: if isSignedIn() && request.auth.uid == userId && isValidId(reelId) && isValidId(commentId);
          allow list: if false;
          allow create: if isSignedIn() && isVerifiedIfEmailProvider()
            && request.auth.uid == userId
            && isValidId(reelId)
            && isValidId(commentId)
            && exists(/databases/$(database)/documents/reels/$(reelId)/comments/$(commentId))
            && request.resource.data.keys().hasAll(['userId', 'createdAt'])
            && request.resource.data.keys().hasOnly(['userId', 'createdAt'])
            && request.resource.data.userId == userId
            && request.resource.data.createdAt is number;
          allow delete: if isSignedIn() && request.auth.uid == userId && isValidId(reelId) && isValidId(commentId);
          allow update: if false;
        }
      }

      match /views/{userId} {
        allow get: if isSignedIn() && request.auth.uid == userId && isValidId(reelId);
        allow list: if false;
        allow create: if isSignedIn() && request.auth.uid == userId && isValidId(reelId) && isValidUidMarker(request.resource.data, userId) && exists(/databases/$(database)/documents/reels/$(reelId));
        allow update: if false;
        allow delete: if isOwnerOrReader() && isValidId(reelId);
      }

      match /shares/{userId} {
        allow get: if isSignedIn() && request.auth.uid == userId && isValidId(reelId);
        allow list: if false;
        allow create: if isSignedIn() && request.auth.uid == userId && isValidId(reelId) && isValidUidMarker(request.resource.data, userId) && exists(/databases/$(database)/documents/reels/$(reelId));
        allow update: if false;
        allow delete: if isOwnerOrReader() && isValidId(reelId);
      }

      match /likes/{userId} {
        allow get: if isSignedIn() && request.auth.uid == userId && isValidId(reelId);
        allow list: if false;
        allow create: if isSignedIn() && request.auth.uid == userId && isValidId(reelId) && isValidUidMarker(request.resource.data, userId) && exists(/databases/$(database)/documents/reels/$(reelId));
        allow delete: if isSignedIn() && request.auth.uid == userId && isValidId(reelId);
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
`,Z=t(),oi=[{value:`custom`,label:`مضاف من الإدارة`},{value:`haramain`,label:`الحرمان الشريفان`},{value:`egypt`,label:`مدرسة مصر`},{value:`aqsa`,label:`المسجد الأقصى`},{value:`gulf`,label:`الخليج العربي`},{value:`maghreb`,label:`المغرب العربي`}],si=()=>{let e=a(e=>e.user),t=a(e=>e.settings.digitsMode),n=w(e=>e.adhanVoices),r=tt(e=>e.showToast),q=X.useRef(null),[o,G]=X.useState(()=>l.getState()),[c,u]=X.useState(`upload`),[f,N]=X.useState(null),[m,h]=X.useState(``),[B,R]=X.useState(``),[v,V]=X.useState(``),[x,z]=X.useState(`custom`),[C,d]=X.useState(``),[E,k]=X.useState(!1),[L,ee]=X.useState(!1),[te,D]=X.useState(0),[A,p]=X.useState(null),[P,T]=X.useState(null),[ne,re]=X.useState(!1);X.useEffect(()=>l.subscribe(G),[]);let ie=e=>{var t;let n=((t=e.target.files)==null?void 0:t[0])||null;if(!n)N(null);else if(n.size>26214400)r(`الحد الأقصى لحجم ملف الأذان ٢٥ ميجابايت.`,`warning`),e.target.value=``;else if(N(n),!m.trim()){let e=n.name.replace(/\.[^/.]+$/,``).replace(/[_-]+/g,` `).trim();h(e.slice(0,80))}},ae=async t=>{if(t.preventDefault(),!(e!=null&&e.uid))return;let a=m.trim();if(!a)r(`اكتب اسم صوت الأذان أولًا.`,`warning`);else if(c===`upload`&&!f)r(`اختر ملفًا صوتيًا (MP3 / M4A / OGG / WAV) للرفع.`,`warning`);else if(c===`url`&&!ar(C))r(`أدخل رابطًا مباشرًا آمنًا يبدأ بـ https://`,`warning`);else{ee(!0),D(0);try{let t=C.trim(),o;if(c===`upload`&&f){let e=await Y(f,`adhan`,{filename:f.name,onProgress:D});t=e.url,o=e.path}let G=`custom_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,l={id:G,name:a,muezzin:B.trim()||a,location:v.trim()||`مضاف من لوحة الإدارة`,category:x,audioUrl:t,storagePath:o,enabled:!0,isDefault:E,isBuiltIn:!1,createdAt:Date.now(),updatedAt:Date.now()};await rn(l),E&&await I(l,[...n,l]),await tr({actorUid:e.uid,action:`ADD_ADHAN_VOICE`,target:`adhanVoices/${G}`,summary:`إضافة صوت أذان: ${a}`}),h(``),R(``),V(``),d(``),N(null),k(!1),D(0),q.current&&(q.current.value=``),r(`تمت إضافة «${a}» ونشره لجميع المستخدمين.`,`success`)}catch(e){console.warn(`[OwnerAdhanManager] Failed to add adhan voice:`,e),r(or(e,`adhan`),`danger`)}finally{ee(!1)}}},oe=e=>{var t;o.visible&&((t=o.voice)==null?void 0:t.id)===e.id&&o.isPlaying?l.stop():l.playAdhan(e,{label:`معاينة: ${e.name}`,isTest:!0})},se=async t=>{if(e!=null&&e.uid){p(t.id);try{await rn({...t,enabled:t.enabled===!1}),r(t.enabled===!1?`تم إظهار «${t.name}» للمستخدمين.`:`تم إخفاء «${t.name}» مؤقتًا.`,`success`)}catch(e){console.warn(`[OwnerAdhanManager] Failed to toggle adhan visibility:`,e),r(`تعذّر تحديث حالة الصوت. تحقق من إعدادات الحماية وصلاحية الحساب.`,`danger`)}finally{p(null)}}},ce=async t=>{if(e!=null&&e.uid){p(t.id);try{await I(t,n),r(`أصبح «${t.name}» هو صوت الأذان الافتراضي.`,`success`)}catch(e){console.warn(`[OwnerAdhanManager] Failed to set default adhan voice:`,e),r(`تعذّر تعيين الصوت الافتراضي.`,`danger`)}finally{p(null)}}},le=async()=>{if(P&&e!=null&&e.uid){re(!0);try{var t;await er(P),await tr({actorUid:e.uid,action:`DELETE_ADHAN_VOICE`,target:`adhanVoices/${P.id}`,summary:`حذف صوت أذان: ${P.name}`}),((t=o.voice)==null?void 0:t.id)===P.id&&l.stop(),r(`تم حذف «${P.name}».`,`info`),T(null)}catch(e){console.warn(`[OwnerAdhanManager] Failed to delete adhan voice:`,e),r(`تعذّر حذف الصوت.`,`danger`)}finally{re(!1)}}},ue=n.filter(e=>!e.isBuiltIn).length,de=n.filter(e=>e.enabled!==!1).length;return Z.jsxs(`div`,{className:`space-y-4`,children:[Z.jsxs(J,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[Z.jsxs(`div`,{className:`space-y-1`,children:[Z.jsx(`h2`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`إضافة ورفع صوت أذان جديد`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:`ارفع ملفًا صوتيًا مباشرةً (حتى ٢٥ ميجابايت) أو أضف رابطًا مباشرًا آمنًا، وسيظهر فورًا في قائمة المؤذنين داخل مواقيت الصلاة.`})]}),Z.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[Z.jsx(b,{size:`sm`,variant:c===`upload`?`primary`:`secondary`,icon:Z.jsx(ur,{className:`w-4 h-4`}),onClick:()=>u(`upload`),children:`رفع ملف صوتي`}),Z.jsx(b,{size:`sm`,variant:c===`url`?`primary`:`secondary`,icon:Z.jsx(ni,{className:`w-4 h-4`}),onClick:()=>u(`url`),children:`رابط HTTPS مباشر`})]}),Z.jsxs(`form`,{onSubmit:ae,className:`space-y-3`,children:[c===`upload`?Z.jsxs(`div`,{className:`space-y-1.5`,children:[Z.jsx(`label`,{htmlFor:`adhan-file-input`,className:`block text-xs font-semibold text-[var(--ink-2)]`,children:`ملف الأذان الصوتي (MP3 / M4A / OGG / WAV)`}),Z.jsx(`input`,{ref:q,id:`adhan-file-input`,type:`file`,accept:`audio/*,.mp3,.m4a,.ogg,.wav`,onChange:ie,className:`w-full min-h-[44px] px-3 py-2 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--ink)]`}),f&&Z.jsxs(`p`,{className:`text-xs text-[var(--primary)] font-semibold`,children:[`الملف المختار: `,f.name,` (`,W((f.size/1048576).toFixed(2),t),` م.ب)`]})]}):Z.jsxs(`div`,{className:`space-y-1.5`,children:[Z.jsx(`label`,{htmlFor:`adhan-url-input`,className:`block text-xs font-semibold text-[var(--ink-2)]`,children:`الرابط المباشر للملف الصوتي (HTTPS)`}),Z.jsx(`input`,{id:`adhan-url-input`,type:`url`,dir:`ltr`,value:C,onChange:e=>d(e.target.value),placeholder:`https://example.com/adhan.mp3`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),Z.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[Z.jsxs(`div`,{children:[Z.jsx(`label`,{htmlFor:`adhan-name-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم الأذان الظاهر`}),Z.jsx(`input`,{id:`adhan-name-input`,type:`text`,value:m,onChange:e=>h(e.target.value),placeholder:`مثال: الشيخ مصطفى إسماعيل — أذان الفجر`,maxLength:120,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),Z.jsxs(`div`,{children:[Z.jsx(`label`,{htmlFor:`adhan-muezzin-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم المؤذن / الشيخ (اختياري)`}),Z.jsx(`input`,{id:`adhan-muezzin-input`,type:`text`,value:B,onChange:e=>R(e.target.value),placeholder:`مثال: مصطفى إسماعيل`,maxLength:120,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]})]}),Z.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[Z.jsxs(`div`,{children:[Z.jsx(`label`,{htmlFor:`adhan-location-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`المسجد أو البلد (اختياري)`}),Z.jsx(`input`,{id:`adhan-location-input`,type:`text`,value:v,onChange:e=>V(e.target.value),placeholder:`مثال: القاهرة · الجامع الأزهر`,maxLength:160,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),Z.jsxs(`div`,{children:[Z.jsx(`label`,{htmlFor:`adhan-category-select`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`التصنيف`}),Z.jsx(ot,{id:`adhan-category-select`,label:`التصنيف`,ariaLabel:`تصنيف صوت الأذان`,value:x,onChange:e=>z(e),options:oi.map(e=>({value:e.value,label:e.label}))})]})]}),Z.jsxs(`label`,{className:`flex items-center gap-2.5 min-h-[44px] text-xs font-semibold text-[var(--ink)] cursor-pointer`,children:[Z.jsx(`input`,{type:`checkbox`,checked:E,onChange:e=>k(e.target.checked),className:`w-4 h-4 accent-[var(--primary)]`}),Z.jsx(`span`,{children:`تعيين هذا الصوت كأذان افتراضي للمستخدمين الجدد`})]}),L&&c===`upload`&&Z.jsxs(`div`,{className:`space-y-1`,children:[Z.jsxs(`div`,{className:`flex items-center justify-between text-xs text-[var(--primary)] font-semibold`,children:[Z.jsx(`span`,{children:`جاري الرفع إلى السحابة...`}),Z.jsxs(`span`,{className:`tabular-nums`,children:[W(te,t),`%`]})]}),Z.jsx(`progress`,{value:te,max:100,"aria-label":`نسبة رفع ملف الأذان`,className:`w-full h-2 rounded-full overflow-hidden accent-[var(--primary)]`})]}),Z.jsx(b,{type:`submit`,variant:`primary`,fullWidth:!0,loading:L,icon:Z.jsx(ct,{className:`w-4 h-4`}),children:L?`جاري الرفع والحفظ...`:`إضافة ونشر صوت الأذان`})]})]}),n.length===0?Z.jsx(s,{title:`لا توجد أصوات أذان مسجّلة`}):Z.jsx(g,{title:`مكتبة المؤذنين (${W(de,t)} مفعّل من ${W(n.length,t)} · ${W(ue,t)} مضاف من الإدارة)`,children:n.map(e=>{var t;let n=o.visible&&((t=o.voice)==null?void 0:t.id)===e.id&&o.isPlaying,r=A===e.id,q=`${ir[e.category]||`عام`}${e.location?` · ${e.location}`:``}${e.isDefault?` · افتراضي`:``}${e.enabled===!1?` · مخفي`:``}`;return Z.jsx(_,{title:e.name,subtitle:q,trailing:Z.jsxs(`div`,{className:`flex items-center gap-1 shrink-0`,children:[Z.jsx(y,{label:n?`إيقاف المعاينة`:`معاينة الصوت`,variant:`surface`,onClick:()=>oe(e),className:n?`text-[var(--primary)]`:``,children:n?Z.jsx(M,{className:`w-3.5 h-3.5 fill-current`}):Z.jsx(U,{className:`w-4 h-4`})}),Z.jsx(y,{label:e.isDefault?`الصوت الافتراضي الحالي`:`تعيين كافتراضي`,variant:`ghost`,disabled:r||!!e.isDefault,onClick:()=>ce(e),className:e.isDefault?`text-[var(--gold)]`:`text-[var(--ink-2)]`,children:r?Z.jsx(F,{className:`w-4 h-4 animate-spin`}):Z.jsx(lr,{className:`w-4 h-4 ${e.isDefault?`fill-current`:``}`})}),Z.jsx(y,{label:e.enabled===!1?`إظهار للمستخدمين`:`إخفاء عن المستخدمين`,variant:`ghost`,disabled:r,onClick:()=>se(e),children:e.enabled===!1?Z.jsx(ut,{className:`w-4 h-4 text-[var(--ink-2)]`}):Z.jsx(lt,{className:`w-4 h-4 text-[var(--primary)]`})}),!e.isBuiltIn&&Z.jsx(y,{label:`حذف ${e.name}`,variant:`ghost`,onClick:()=>T(e),className:`text-[var(--danger)]`,children:Z.jsx(j,{className:`w-4 h-4`})})]})},e.id)})}),Z.jsx(rt,{open:!!P,onClose:()=>{ne||T(null)},title:`تأكيد حذف صوت الأذان`,footer:Z.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[Z.jsx(b,{variant:`secondary`,disabled:ne,onClick:()=>T(null),children:`إلغاء`}),Z.jsx(b,{variant:`danger`,loading:ne,onClick:le,children:`حذف نهائي`})]}),children:Z.jsxs(`p`,{className:`text-sm text-[var(--ink)] leading-relaxed`,children:[`هل أنت متأكد من حذف صوت الأذان `,Z.jsx(`strong`,{children:P==null?void 0:P.name}),`؟`,P!=null&&P.storagePath?` سيُحذف الملف الصوتي المرفوع من التخزين السحابي أيضًا.`:``]})})]})},ci=({actorUid:e})=>{var t,n,r,q,a,l;let u=et(),M=tt(e=>e.showToast),[f,m]=X.useState(o),[B,R]=X.useState(`privacy`),[U,x]=X.useState(!0),[z,C]=X.useState(!1),[j,E]=X.useState(!1);X.useEffect(()=>{let e=!0;return x(!0),c().then(t=>{e&&m(t)}).catch(t=>{console.warn(`[LegalAdminEditor] fetchLegalConfig failed:`,t),e&&M(`تعذّر تحميل النسخة السحابية الحالية — أعد المحاولة قبل الحفظ.`,`danger`)}).finally(()=>{e&&x(!1)}),()=>{e=!1}},[M]);let L=B===`privacy`,ee=L?f.privacyTitle:f.termsTitle,te=(t=L?f.privacySubtitle:f.termsSubtitle)==null?``:t,D=L?f.privacyBody:f.termsBody,A=(e,t)=>{m(n=>L?e===`title`?{...n,privacyTitle:t}:e===`subtitle`?{...n,privacySubtitle:t}:{...n,privacyBody:t}:e===`title`?{...n,termsTitle:t}:e===`subtitle`?{...n,termsSubtitle:t}:{...n,termsBody:t})},p=()=>{A(`body`,`${D.trimEnd()}

## عنوان البند الجديد
اكتب تفاصيل هذا البند هنا بوضوح واختصار.
`.slice(0,v.body))},P=()=>{m({...o,updatedAt:f.updatedAt}),M(`تمت استعادة الصياغة الافتراضية داخل المحرر — اضغط حفظ لاعتمادها.`,`info`)},ne=async()=>{C(!0);try{let t=await h({privacyTitle:f.privacyTitle,privacySubtitle:f.privacySubtitle,privacyBody:f.privacyBody,termsTitle:f.termsTitle,termsSubtitle:f.termsSubtitle,termsBody:f.termsBody,fontFamily:f.fontFamily,fontSizeScale:f.fontSizeScale,showOrnamentFrame:f.showOrnamentFrame,contactEmail:f.contactEmail,effectiveDateLabel:f.effectiveDateLabel},e);m(t),M(`تم حفظ ونشر سياسة الخصوصية وشروط الاستخدام بنجاح.`,`success`)}catch(e){console.warn(`[LegalAdminEditor] saveLegalConfig failed:`,e);let t=e instanceof Error?e.message:``;M(t||`تعذّر الحفظ في السحابة. تأكد من إعدادات الحماية وصلاحية حساب المالك.`,`danger`)}finally{C(!1)}},w=G(f.fontFamily),ie=L?`/privacy`:`/terms`;return Z.jsxs(`div`,{className:`space-y-5`,children:[Z.jsxs(J,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[Z.jsxs(`div`,{className:`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`,children:[Z.jsxs(`div`,{className:`space-y-1`,children:[Z.jsx(`h2`,{className:`font-amiri text-xl font-bold text-[var(--primary)]`,children:`محرر المخطوطة القانونية (الخصوصية والشروط)`}),Z.jsxs(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:[`تُعرض هذه الوثائق بأسلوب المخطوطات الفنية في`,` `,Z.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--ink)]`,children:`/privacy`}),` `,`و`,` `,Z.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--ink)]`,children:`/terms`}),` `,`وداخل نوافذ التطبيق، ويمكنك التحكم في النص الكامل ونوع الخط وحجمه والإطار الزخرفي.`]})]}),Z.jsxs(`div`,{className:`flex flex-wrap gap-2 shrink-0`,children:[Z.jsx(b,{size:`sm`,variant:`secondary`,icon:Z.jsx(lt,{className:`w-4 h-4`}),onClick:()=>E(!0),children:`معاينة المخطوطة`}),Z.jsx(b,{size:`sm`,variant:`gold`,icon:Z.jsx(T,{className:`w-4 h-4`}),onClick:()=>u(ie),children:`فتح الصفحة`})]})]}),Z.jsxs(`div`,{className:`pt-3 border-t border-[var(--line)] space-y-3`,children:[Z.jsxs(`div`,{className:`flex items-center justify-between`,children:[Z.jsxs(`label`,{className:`inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]`,children:[Z.jsx(k,{className:`w-4 h-4 text-[var(--gold)]`}),Z.jsx(`span`,{children:`نوع الخط الافتراضي للصفحة`})]}),Z.jsx(`span`,{className:`text-xs text-[var(--ink-2)]`,children:w.label})]}),Z.jsx(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5`,children:re.map(e=>{let t=f.fontFamily===e.id;return Z.jsxs(`button`,{type:`button`,onClick:()=>m(t=>({...t,fontFamily:e.id})),className:`p-3.5 rounded-md border text-start transition-all cursor-pointer space-y-1.5 ${t?`bg-[var(--primary)]/10 border-[var(--primary)] shadow-sm`:`bg-[var(--surface-2)]/55 border-[var(--line)] hover:border-[var(--line-strong)]`}`,children:[Z.jsxs(`div`,{className:`flex items-center justify-between gap-2`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--primary)]`,children:e.label}),t&&Z.jsx(N,{className:`w-3.5 h-3.5 text-[var(--gold)] shrink-0`})]}),Z.jsx(`p`,{className:`text-base text-[var(--ink)] leading-snug`,style:{fontFamily:e.cssFamily},children:e.sample}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-snug`,children:e.subtitle})]},e.id)})})]}),Z.jsxs(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)]`,children:[Z.jsxs(`div`,{className:`space-y-2`,children:[Z.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[Z.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`حجم الخط الافتراضي`}),Z.jsxs(`span`,{className:`text-[var(--gold)] font-semibold`,children:[W(Math.round(((n=f.fontSizeScale)==null?1.05:n)*100)),`٪`]})]}),Z.jsx(H,{min:v.fontScaleMin,max:v.fontScaleMax,step:.05,value:(r=f.fontSizeScale)==null?1.05:r,onChange:e=>m(t=>({...t,fontSizeScale:e})),ariaLabel:`حجم الخط الافتراضي لصفحة الخصوصية والشروط`})]}),Z.jsxs(`div`,{className:`flex items-center justify-between gap-3 rounded-md bg-[var(--surface-2)]/60 border border-[var(--line)] px-4 py-3`,children:[Z.jsxs(`div`,{className:`space-y-0.5`,children:[Z.jsx(`p`,{className:`text-xs font-semibold text-[var(--ink)]`,children:`الإطار الزخرفي للمخطوطة`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`زوايا أرابيسك هندسية وحدود مزدوجة ذهبية ناعمة`})]}),Z.jsx(st,{checked:f.showOrnamentFrame!==!1,onChange:e=>m(t=>({...t,showOrnamentFrame:e})),ariaLabel:`تفعيل الإطار الزخرفي للمخطوطة`})]}),Z.jsxs(`label`,{className:`block space-y-1`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`تاريخ السريان / آخر تحديث ظاهر`}),Z.jsx(`input`,{type:`text`,maxLength:v.effectiveDateLabel,value:(q=f.effectiveDateLabel)==null?``:q,onChange:e=>m(t=>({...t,effectiveDateLabel:e.target.value})),placeholder:`مثال: ديسمبر ٢٠٢٦`,className:`w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),Z.jsxs(`label`,{className:`block space-y-1`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`بريد التواصل الرسمي (اختياري)`}),Z.jsx(`input`,{type:`email`,dir:`ltr`,maxLength:v.contactEmail,value:(a=f.contactEmail)==null?``:a,onChange:e=>m(t=>({...t,contactEmail:e.target.value})),placeholder:`contact@example.com`,className:`w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-xs font-mono text-[var(--ink)] text-start`})]})]})]}),Z.jsxs(J,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[Z.jsxs(`div`,{className:`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`,children:[Z.jsx(it,{value:B,onChange:R,ariaLabel:`اختيار الوثيقة للتعديل`,className:`w-full sm:w-auto sm:min-w-[300px]`,fullWidth:!0,options:[{value:`privacy`,label:`سياسة الخصوصية`},{value:`terms`,label:`شروط الاستخدام`}]}),Z.jsx(b,{size:`sm`,variant:`secondary`,icon:Z.jsx(ct,{className:`w-3.5 h-3.5`}),onClick:p,children:`إضافة بند جديد`})]}),Z.jsxs(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-3`,children:[Z.jsxs(`label`,{className:`block space-y-1`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`عنوان الوثيقة`}),Z.jsx(`input`,{type:`text`,maxLength:v.title,value:ee,onChange:e=>A(`title`,e.target.value),className:`w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]`,style:{fontFamily:w.cssFamily}})]}),Z.jsxs(`label`,{className:`block space-y-1`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`الوصف الافتتاحي أسفل العنوان`}),Z.jsx(`input`,{type:`text`,maxLength:v.subtitle,value:te,onChange:e=>A(`subtitle`,e.target.value),className:`w-full min-h-[44px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]})]}),Z.jsxs(`div`,{className:`space-y-1.5`,children:[Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 text-xs`,children:[Z.jsxs(`span`,{className:`font-semibold text-[var(--ink-2)]`,children:[`نص الوثيقة (ابدأ السطر بـ `,Z.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--primary)]`,children:`## `}),` لإنشاء بند مرقّم في الفهرس)`]}),Z.jsxs(`span`,{className:`text-[var(--ink-2)]`,children:[W(D.length),` / `,W(v.body)]})]}),Z.jsx(`textarea`,{rows:14,maxLength:v.body,value:D,onChange:e=>A(`body`,e.target.value),disabled:U,className:`w-full p-4 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] leading-relaxed resize-y focus:outline-none focus:border-[var(--primary)]`,style:{fontFamily:w.cssFamily,fontSize:`${Math.round(16*Math.min(1.2,(l=f.fontSizeScale)==null?1.05:l))}px`}})]}),Z.jsxs(`div`,{className:`flex flex-wrap items-center gap-3 pt-2`,children:[Z.jsx(b,{variant:`primary`,icon:Z.jsx(ri,{className:`w-4 h-4`}),loading:z,disabled:U,onClick:ne,children:`حفظ ونشر الوثيقتين`}),Z.jsx(b,{variant:`secondary`,icon:Z.jsx(V,{className:`w-4 h-4`}),disabled:z,onClick:P,children:`استعادة الصياغة الافتراضية`})]})]}),Z.jsx(rt,{open:j,onClose:()=>E(!1),fullScreen:!0,title:`معاينة المخطوطة القانونية`,children:Z.jsx(d,{activeDoc:B,onSwitchDoc:R,configOverride:f,compact:!0,isPreview:!0})})]})},li=({recFilter:e,onRecFilterChange:t,recitations:n,digitsMode:r,onUpdateStatus:q,onOpenSync:a,onRequestDelete:o})=>Z.jsxs(`div`,{className:`space-y-4`,children:[Z.jsx(it,{ariaLabel:`تصفية التلاوات`,value:e,onChange:t,options:[{value:`all`,label:`الكل`},{value:`published`,label:`منشورة`},{value:`needs_review`,label:`مراجعة`},{value:`draft`,label:`مسودة`}]}),n.length===0?Z.jsx(s,{title:`لا توجد تلاوات في هذا التصنيف`}):Z.jsx(g,{title:`التلاوات (${W(n.length,r)})`,children:n.map(e=>Z.jsx(_,{title:e.surahName,subtitle:`${W(e.duration||0,r)} ث · ${W(e.listenCount||0,r)} استماع`,trailing:Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-end gap-1.5`,children:[Z.jsx(ot,{size:`sm`,label:`حالة ${e.surahName}`,ariaLabel:`حالة ${e.surahName}`,value:e.status||`published`,onChange:t=>q(e,t),options:[{value:`published`,label:`منشورة`},{value:`needs_review`,label:`مراجعة`},{value:`draft`,label:`مسودة`}],className:`w-24`}),Z.jsx(y,{label:`التزامن`,variant:`surface`,onClick:()=>a(e.id),children:Z.jsx(dr,{className:`w-4 h-4 text-[var(--primary)]`})}),Z.jsx(y,{label:`حذف آمن`,variant:`ghost`,onClick:()=>o(e),className:`text-[var(--danger)]`,children:Z.jsx(j,{className:`w-4 h-4`})})]})},e.id))})]}),ui=({orphans:e,loading:t,digitsMode:n,onRefresh:r,onDismiss:q})=>Z.jsxs(`div`,{className:`space-y-4`,children:[Z.jsxs(`div`,{className:`flex items-center justify-between gap-2`,children:[Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`مسارات التخزين التي حُذفت أو استُبدلت لإزالتها لاحقًا من التخزين السحابي بأمان.`}),Z.jsx(y,{label:`تحديث اليتامى`,variant:`surface`,disabled:t,onClick:r,children:Z.jsx(u,{className:`w-4 h-4 ${t?`animate-spin`:``}`})})]}),e.length===0?Z.jsx(s,{title:`طابور الملفات اليتيمة فارغ`}):Z.jsx(g,{title:`الملفات المدرجة للتنظيف`,children:e.map(e=>Z.jsx(_,{title:e.storagePath,subtitle:`سورة ${W(e.surahNumber,n)} · ${e.reason===`replaced`?`استبدال`:`حذف`}`,trailing:Z.jsx(b,{variant:`secondary`,size:`sm`,onClick:()=>q(e),children:`تمت المعالجة`})},e.id))})]}),di=({logs:e,loading:t,totalListens:n,digitsMode:r})=>Z.jsxs(`div`,{className:`space-y-4`,children:[Z.jsxs(J,{variant:`inset`,padding:`md`,className:`flex flex-wrap items-center justify-between gap-2 text-xs font-semibold`,children:[Z.jsxs(`span`,{className:`flex items-center gap-2`,children:[Z.jsx(ii,{className:`w-4 h-4 text-[var(--gold)]`}),Z.jsx(`span`,{children:`سجل الإجراءات الإدارية والرقابية`})]}),Z.jsxs(`span`,{className:`text-[var(--primary)] tabular-nums`,children:[`إجمالي الاستماع: `,W(n,r)]})]}),t?Z.jsxs(`div`,{className:`py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]`,children:[Z.jsx(F,{className:`w-4 h-4 animate-spin`}),Z.jsx(`span`,{children:`جاري جلب السجل...`})]}):e.length===0?Z.jsx(s,{title:`لا توجد عمليات مسجلة في السجل حتى الآن`}):Z.jsx(g,{title:`أحدث العمليات`,children:e.map(e=>Z.jsx(_,{title:e.summary,subtitle:`${e.action} · ${e.target}`,trailing:Z.jsx(`span`,{className:`text-xs text-[var(--ink-2)] tabular-nums`,children:function(e){if(!e)return`—`;let t=new Date(e);return Number.isNaN(t.getTime())?`—`:t.toLocaleDateString(`ar-EG`)}(e.timestamp)})},e.id))})]}),ea=({currentUser:e,users:t,roleDocsMap:n,userSearch:r,onUserSearchChange:q,loadingUsers:a,usersError:o,copiedRules:G,sendingVerify:c,refreshingVerify:l,updatingRoleUid:M,roleActionError:f,digitsMode:N,onCopyRules:m,onCopyText:h,onResendVerify:B,onRefreshVerify:R,onLoadUsers:v,onToggleRole:U,onRequestDeleteUser:V,verifyEmailTemplateHtml:z,resetPasswordTemplateHtml:C})=>Z.jsxs(`div`,{className:`space-y-4`,children:[Z.jsxs(J,{variant:`inset`,padding:`md`,className:`space-y-3 text-xs text-[var(--ink-2)] leading-relaxed`,children:[Z.jsxs(`p`,{children:[`يمكنك ترقية أي مستخدم مسجّل إلى صلاحية `,Z.jsx(`strong`,{children:`القارئ`}),` (الاستوديو) أو إعادته إلى `,Z.jsx(`strong`,{children:`مستمع`}),` مباشرة من هنا. لحفظ التعديلات في السحابة، يجب اعتماد أحدث نسخة من إعدادات الحماية.`]}),Z.jsxs(`div`,{className:`flex flex-wrap items-center gap-2`,children:[Z.jsx(b,{size:`sm`,variant:`secondary`,icon:G?Z.jsx(K,{className:`w-3.5 h-3.5`}):Z.jsx(x,{className:`w-3.5 h-3.5`}),onClick:m,children:G?`تم النسخ`:`نسخ إعدادات الحماية`}),Z.jsx(b,{size:`sm`,variant:`ghost`,icon:Z.jsx(x,{className:`w-3.5 h-3.5`}),onClick:()=>h(`فريق دعم تطبيق القارئ فريد حسين`,`تم نسخ اسم المرسل: فريق دعم تطبيق القارئ فريد حسين`),children:`نسخ اسم المرسل`}),Z.jsx(b,{size:`sm`,variant:`ghost`,icon:Z.jsx(x,{className:`w-3.5 h-3.5`}),onClick:()=>h(z,`تم نسخ كود HTML لقالب التحقق جاهزًا للصق.`,`تعذر النسخ التلقائي — افتح public/email-templates/verify-email.html`),children:`نسخ HTML التحقق`}),Z.jsx(b,{size:`sm`,variant:`ghost`,icon:Z.jsx(x,{className:`w-3.5 h-3.5`}),onClick:()=>h(C,`تم نسخ قالب البريد الإلكتروني لكلمة المرور بنجاح.`,`تعذر النسخ التلقائي — افتح public/email-templates/reset-password.html`),children:`نسخ HTML كلمة المرور`})]}),Z.jsxs(`div`,{className:`flex flex-wrap items-center gap-4 pt-1 text-xs`,children:[Z.jsx(`a`,{href:`/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/email-templates/verify-email.html`,target:`_blank`,rel:`noopener noreferrer`,className:`min-h-[44px] inline-flex items-center text-[var(--primary)] font-semibold underline`,children:`معاينة قالب التحقق HTML`}),Z.jsx(`a`,{href:`/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/email-templates/reset-password.html`,target:`_blank`,rel:`noopener noreferrer`,className:`min-h-[44px] inline-flex items-center text-[var(--primary)] font-semibold underline`,children:`معاينة قالب كلمة المرور HTML`})]})]}),e.emailVerified===!1&&Z.jsxs(J,{variant:`default`,padding:`sm`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold leading-relaxed space-y-2`,children:[Z.jsx(`p`,{children:`بريدك الإلكتروني غير موثّق حاليًا في جلسة الدخول. قواعد الأمان تشترط توثيق البريد (أو الدخول عبر Google) للسماح بالكتابة في السحابة.`}),Z.jsxs(`div`,{className:`flex flex-wrap gap-2`,children:[Z.jsx(b,{size:`sm`,variant:`secondary`,loading:c,onClick:B,children:`إعادة إرسال رابط التوثيق`}),Z.jsx(b,{size:`sm`,variant:`ghost`,loading:l,onClick:R,children:`تحديث حالة التوثيق`})]})]}),f&&Z.jsxs(J,{variant:`default`,padding:`md`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs space-y-2 leading-relaxed`,children:[Z.jsxs(`p`,{className:`font-semibold`,children:[`تعذر حفظ الصلاحية في السحابة — رمز الخطأ: `,Z.jsx(`span`,{dir:`ltr`,children:f.code})]}),Z.jsx(`p`,{className:`text-[var(--ink)]`,children:f.detail}),Z.jsx(b,{size:`sm`,variant:`secondary`,icon:G?Z.jsx(K,{className:`w-3.5 h-3.5`}):Z.jsx(x,{className:`w-3.5 h-3.5`}),onClick:m,children:G?`تم النسخ للحافظة`:`نسخ إعدادات الحماية للنشر`})]}),Z.jsxs(`div`,{className:`flex items-center gap-2 min-w-0`,children:[Z.jsxs(`div`,{className:`relative flex-1 min-w-0`,children:[Z.jsx(`input`,{type:`text`,value:r,onChange:e=>q(e.target.value),placeholder:`ابحث بالاسم أو البريد الإلكتروني...`,"aria-label":`ابحث بالاسم أو البريد الإلكتروني`,className:`w-full min-w-0 min-h-[44px] ps-10 pe-4 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm`}),Z.jsx(de,{className:`w-4 h-4 text-[var(--gold)] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none`})]}),Z.jsx(y,{label:`تحديث القائمة`,variant:`surface`,disabled:a,onClick:v,children:Z.jsx(u,{className:`w-4 h-4 ${a?`animate-spin`:``}`})})]}),o&&Z.jsx(J,{variant:`default`,padding:`sm`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold`,children:o}),a?Z.jsxs(`div`,{className:`py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]`,children:[Z.jsx(F,{className:`w-4 h-4 animate-spin`}),Z.jsx(`span`,{children:`جاري تحميل المستخدمين...`})]}):t.length===0?Z.jsx(s,{title:`لا يوجد مستخدمون مطابقون لبحثك`}):Z.jsx(g,{title:`المستخدمون (${W(t.length,N)})`,children:t.map(t=>{let r=n[t.uid]||t.role||`listener`,q=cn(t.displayName,t.email),a=t.uid===e.uid,o=M===t.uid,G=t.email||t.uid;return Z.jsx(_,{title:q,subtitle:G,trailing:Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-end gap-1.5`,children:[Z.jsx(`span`,{className:`text-xs font-semibold px-2.5 py-1 rounded-sm bg-[var(--primary-tint)] text-[var(--primary)]`,children:r===`owner`?`مالك`:r===`reader`?`قارئ`:`مستمع`}),r!==`owner`&&!a&&Z.jsxs(Z.Fragment,{children:[Z.jsx(b,{size:`sm`,variant:r===`reader`?`ghost`:`secondary`,loading:o,onClick:()=>U(t,r===`reader`?`listener`:`reader`),children:r===`reader`?`إرجاع لمستمع`:`ترقية لقارئ`}),Z.jsx(y,{label:`حذف ${q}`,variant:`ghost`,onClick:()=>V(t),className:`text-[var(--danger)]`,children:Z.jsx(j,{className:`w-4 h-4`})})]})]})},t.uid)})})]}),ta={react_boundary:`تعطل واجهة`,window_error:`خطأ تشغيل عام`,unhandled_rejection:`عملية غير مكتملة`,audio_engine:`مشغّل التلاوات`,video_player:`مشغّل مِشكاة`,storage_sync:`مزامنة وتخزين`,api:`اتصال الخادم`,manual:`فحص تجريبي`},na={guest:`زائر`,listener:`مستمع`,reader:`قارئ`,owner:`مالك`},ra={web:`ويب`,"capacitor-android":`أندرويد`,"capacitor-ios":`آيفون`,tauri:`سطح المكتب`},ia=({reports:e,localCount:t,loading:n,digitsMode:r,busyId:a,sendingTest:o,onRefresh:G,onSendTestAlert:c,onToggleResolved:l,onDeleteReport:M,onClearResolved:f,onCopyReport:N})=>{let[m,h]=X.useState(`open`),[B,R]=X.useState(null),v=e=>r===`arabic`?W(String(e)):String(e),U=X.useMemo(()=>({open:e.filter(e=>e.status!==`resolved`).length,critical:e.filter(e=>e.status!==`resolved`&&e.severity===`critical`).length,resolved:e.filter(e=>e.status===`resolved`).length}),[e]),z=X.useMemo(()=>m===`open`?e.filter(e=>e.status!==`resolved`):m===`critical`?e.filter(e=>e.status!==`resolved`&&e.severity===`critical`):m===`resolved`?e.filter(e=>e.status===`resolved`):e,[e,m]);return Z.jsxs(`div`,{className:`space-y-4`,children:[Z.jsxs(`div`,{className:`grid grid-cols-3 gap-2.5`,children:[Z.jsxs(J,{variant:`elevated`,padding:`md`,className:`text-center space-y-1`,children:[Z.jsx(`p`,{className:`text-xs font-medium text-[var(--ink-2)]`,children:`أعطال مفتوحة`}),Z.jsx(`p`,{className:`text-2xl font-semibold tabular text-[var(--primary)]`,children:v(U.open)})]}),Z.jsxs(J,{variant:`elevated`,padding:`md`,className:`text-center space-y-1`,children:[Z.jsx(`p`,{className:`text-xs font-medium text-[var(--ink-2)]`,children:`حرجة وعاجلة`}),Z.jsx(`p`,{className:`text-2xl font-semibold tabular text-[var(--danger)]`,children:v(U.critical)})]}),Z.jsxs(J,{variant:`elevated`,padding:`md`,className:`text-center space-y-1`,children:[Z.jsx(`p`,{className:`text-xs font-medium text-[var(--ink-2)]`,children:`تم إصلاحها`}),Z.jsx(`p`,{className:`text-2xl font-semibold tabular text-[var(--ink)]`,children:v(U.resolved)})]})]}),Z.jsxs(J,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[Z.jsxs(`div`,{className:`space-y-0.5 min-w-0`,children:[Z.jsx(`h2`,{className:`font-amiri text-lg font-semibold text-[var(--primary)]`,children:`مركز تنبيهات الأعطال الهامة`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`يُرسَل أي خطأ تشغيل تلقائيًا بعد تنقيحه من البيانات الحساسة، ولا يطّلع عليه غير المالك.`})]}),Z.jsxs(`div`,{className:`flex flex-wrap items-center gap-2`,children:[Z.jsx(b,{variant:`secondary`,size:`sm`,loading:o,icon:Z.jsx(ii,{className:`w-4 h-4`}),onClick:c,children:`تنبيه تجريبي`}),Z.jsx(b,{variant:`ghost`,size:`sm`,loading:n,icon:Z.jsx(u,{className:`w-4 h-4`}),onClick:G,children:`تحديث`})]})]}),Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 pt-1`,children:[Z.jsx(`div`,{className:`max-w-full overflow-x-auto no-scrollbar`,children:Z.jsx(it,{ariaLabel:`تصفية تنبيهات الأعطال`,value:m,onChange:h,options:[{value:`open`,label:`مفتوحة (${v(U.open)})`},{value:`critical`,label:`حرجة (${v(U.critical)})`},{value:`resolved`,label:`محلولة (${v(U.resolved)})`},{value:`all`,label:`الكل (${v(e.length)})`}]})}),U.resolved>0&&Z.jsx(b,{variant:`ghost`,size:`sm`,icon:Z.jsx(j,{className:`w-4 h-4`}),onClick:f,children:`مسح المحلولة`})]}),t>0&&Z.jsxs(`p`,{className:`text-xs text-[var(--muted)]`,children:[`المحفوظ محليًا على هذا الجهاز: `,v(t),` سجل`]})]}),z.length===0?Z.jsx(J,{variant:`inset`,padding:`lg`,children:Z.jsx(s,{icon:Z.jsx(O,{className:`w-7 h-7`}),title:m===`open`||m===`critical`?`لا توجد أعطال مفتوحة حاليًا`:`لا توجد سجلات في هذا التصنيف`,description:`النظام يراقب التشغيل لحظيًا وسيصلك تنبيه فوري داخل الديوان عند حدوث أي خطأ.`})}):Z.jsx(`div`,{className:`space-y-3`,children:z.map(e=>{let t=e.status===`resolved`,n=e.severity===`critical`&&!t,r=B===e.id,o=a===e.id,G=e.severity===`critical`?`حرج`:e.severity===`high`?`عالي`:`متوسط`,c=new Date(e.createdAt),u=Number.isNaN(c.getTime())?`—`:c.toLocaleString(`ar-EG`,{month:`short`,day:`numeric`,hour:`2-digit`,minute:`2-digit`});return Z.jsxs(J,{variant:`elevated`,padding:`md`,className:`space-y-2.5 border ${n?`border-[var(--danger)]/45`:t?`border-[var(--line)] opacity-85`:`border-[var(--gold)]/35`}`,children:[Z.jsx(`div`,{className:`flex flex-wrap items-start justify-between gap-2`,children:Z.jsxs(`div`,{className:`flex items-start gap-2.5 min-w-0 flex-1`,children:[Z.jsx(`span`,{className:`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 ${t?`bg-[var(--primary-tint)] text-[var(--primary)]`:n?`bg-[var(--danger-tint)] text-[var(--danger)]`:`bg-[var(--surface-2)] text-[var(--ink)]`}`,children:t?Z.jsx(K,{className:`w-4 h-4`}):Z.jsx(S,{className:`w-4 h-4`})}),Z.jsxs(`div`,{className:`min-w-0 flex-1 space-y-1`,children:[Z.jsxs(`div`,{className:`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs`,children:[Z.jsx(`span`,{className:`font-semibold ${t?`text-[var(--primary)]`:n?`text-[var(--danger)]`:`text-[var(--ink)]`}`,children:t?`تم إصلاحه`:G}),Z.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),Z.jsx(`span`,{className:`text-[var(--ink-2)] font-medium`,children:ta[e.source]||e.source}),Z.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),Z.jsx(`span`,{className:`text-[var(--ink-2)]`,children:na[e.userRole]||e.userRole}),Z.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),Z.jsx(`span`,{className:`text-[var(--ink-2)]`,children:ra[e.platform]||e.platform}),Z.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),Z.jsxs(`span`,{dir:`ltr`,className:`text-[var(--muted)] tabular`,children:[`v`,e.appVersion]})]}),Z.jsx(`p`,{className:`text-sm font-medium text-[var(--ink)] leading-relaxed break-words`,children:e.message}),Z.jsxs(`div`,{className:`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted)]`,children:[Z.jsx(`span`,{dir:`ltr`,className:`truncate max-w-full`,children:e.route}),Z.jsx(`span`,{className:`tabular`,children:u})]})]})]})}),e.stackSnippet&&r&&Z.jsx(`pre`,{dir:`ltr`,className:`rounded-sm bg-[var(--surface-2)] border border-[var(--line)] p-3 text-xs text-[var(--ink-2)] overflow-x-auto whitespace-pre-wrap break-all leading-relaxed`,children:e.stackSnippet}),Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--line)]`,children:[Z.jsxs(`div`,{className:`flex flex-wrap items-center gap-1.5`,children:[Z.jsx(b,{variant:t?`ghost`:`primary`,size:`sm`,loading:o,icon:t?Z.jsx(V,{className:`w-4 h-4`}):Z.jsx(K,{className:`w-4 h-4`}),onClick:()=>l(e),children:t?`إعادة فتح`:`تحديد كمُصلح`}),Z.jsx(b,{variant:`secondary`,size:`sm`,icon:Z.jsx(x,{className:`w-4 h-4`}),onClick:()=>N(q(e)),children:`نسخ التقرير`}),e.stackSnippet&&Z.jsx(b,{variant:`ghost`,size:`sm`,icon:r?Z.jsx(te,{className:`w-4 h-4`}):Z.jsx(at,{className:`w-4 h-4`}),onClick:()=>R(r?null:e.id),"aria-expanded":r,children:r?`إخفاء التفاصيل`:`التفاصيل التقنية`})]}),Z.jsx(b,{variant:`ghost`,size:`sm`,disabled:o,icon:Z.jsx(j,{className:`w-4 h-4`}),onClick:()=>M(e),children:`حذف`})]})]},e.id)})})]})},aa=[{id:`email`,label:`البريد الإلكتروني`,placeholder:`name@example.com`},{id:`telegram`,label:`تيليجرام`,placeholder:`https://t.me/username`},{id:`whatsapp`,label:`واتساب`,placeholder:`https://wa.me/201...`},{id:`youtube`,label:`يوتيوب`,placeholder:`https://youtube.com/@handle`},{id:`instagram`,label:`إنستغرام`,placeholder:`https://instagram.com/handle`},{id:`x`,label:`إكس (تويتر)`,placeholder:`https://x.com/handle`},{id:`facebook`,label:`فيسبوك`,placeholder:`https://facebook.com/page`},{id:`github`,label:`جيت هب`,placeholder:`https://github.com/username`},{id:`website`,label:`موقع شخصي`,placeholder:`https://example.com`}],oa=()=>{var e,t,n,r,q,o,c,l,u,M;let N=et(),h=a(e=>e.user),v=a(e=>e.setUser),x=a(e=>e.settings),d=w(e=>e.recitations),k=w(e=>e.reciterProfile),te=w(e=>e.setReciterProfile),T=w(e=>e.makerConfig),de=w(e=>e.setMakerConfig),F=tt(e=>e.showToast),O=(h==null?void 0:h.role)===`owner`,[S,at]=X.useState(`maker`),[H,I]=X.useState(T),[rn,er]=X.useState(!1),[ir,ar]=X.useState(!1),[Y,or]=X.useState(`telegram`),[lr,ur]=X.useState(``),[dr,ni]=X.useState(``),[ri,ii]=X.useState(k.name),[oi,ta]=X.useState(k.avatarUrl),[na,ra]=X.useState((e=(t=k.portraitFocalPoint)==null?void 0:t.x)==null?50:e),[oa,sa]=X.useState((n=(r=k.portraitFocalPoint)==null?void 0:r.y)==null?20:n),[ca,la]=X.useState(!1),[ua,da]=X.useState([]),[eo,to]=X.useState({}),[no,ro]=X.useState(null),[io,ao]=X.useState(null),[oo,so]=X.useState(!1),[co,lo]=X.useState(!1),[uo,es]=X.useState(null),[ts,ns]=X.useState(``),[Q,rs]=X.useState(null),[is,as]=X.useState(!1),[os,ss]=X.useState(!1),[cs,ls]=X.useState(!1),[us,ds]=X.useState(`all`),[$,ec]=X.useState(null),[tc,nc]=X.useState(!1),[rc,ic]=X.useState([]),[ac,oc]=X.useState(!1),[sc,cc]=X.useState([]),[lc,uc]=X.useState(!1),[dc,el]=X.useState([]),[tl,nl]=X.useState(!1),[rl,il]=X.useState(null),[al,ol]=X.useState(!1),[sl,cl]=X.useState(()=>E().length),ll=X.useRef(null),ul=X.useRef(null);X.useEffect(()=>()=>{ll.current!==null&&window.clearTimeout(ll.current),ul.current!==null&&window.clearTimeout(ul.current)},[]),X.useEffect(()=>{I(T)},[T]),X.useEffect(()=>{var e,t,n,r;ii(k.name),ta(k.avatarUrl),ra((e=(t=k.portraitFocalPoint)==null?void 0:t.x)==null?50:e),sa((n=(r=k.portraitFocalPoint)==null?void 0:r.y)==null?20:n)},[k]);let dl=X.useCallback(()=>{lo(!0),es(null),Promise.all([oe(se(ue(sn,`users`),ce(200))),oe(se(ue(sn,`roles`),ce(200))).catch(e=>(console.warn(`[OwnerPage] failed to fetch roles collection:`,e),null))]).then(([e,t])=>{let n=e.docs.map(e=>({...e.data(),uid:e.data().uid||e.id}));if(da(n),t){let e={};t.docs.forEach(t=>{var n;let r=(n=t.data())==null?void 0:n.role;(r===`owner`||r===`reader`||r===`listener`)&&(e[t.id]=r)}),to(e)}}).catch(e=>{console.warn(`[OwnerPage] loadUsers failed:`,e);let t=(e==null?void 0:e.code)||`unknown`;es(`تعذر جلب قائمة المستخدمين (${t}). تحقق من إعدادات الحماية وصلاحية حساب المالك.`)}).finally(()=>lo(!1))},[]),eu=X.useCallback(()=>{oc(!0),D(50).then(ic).catch(e=>{console.warn(`[OwnerPage] fetchOrphanAssets failed:`,e),F(`تعذر جلب قائمة الملفات اليتيمة حاليًا.`,`warning`)}).finally(()=>oc(!1))},[F]);X.useEffect(()=>{O&&(S===`users`&&ua.length===0&&!uo&&dl(),S===`orphans`&&eu(),S===`audit`&&(uc(!0),rr(40).then(cc).catch(e=>{console.warn(`[OwnerPage] fetchAuditLogs failed:`,e),F(`تعذر جلب سجل التدقيق حاليًا.`,`warning`)}).finally(()=>uc(!1))))},[O,S,ua.length,uo,dl,eu,F]),X.useEffect(()=>{if(O)return nl(!0),cl(E().length),m(e=>{el(e),nl(!1)},e=>{console.warn(`[OwnerPage] error reports subscription failed:`,e),nl(!1)})},[O]);let tu=X.useMemo(()=>dc.filter(e=>e.status!==`resolved`).length,[dc]),nu=()=>{cl(E().length),nl(!0),ll.current!==null&&window.clearTimeout(ll.current),ll.current=window.setTimeout(()=>nl(!1),350)},ru=async()=>{ol(!0);try{await f({source:`manual`,severity:`medium`,error:Error(`تنبيه تجريبي من الديوان للتحقق من وصول إشعارات الأعطال للمالك بنجاح.`),userRole:`owner`,route:`/owner`,skipIgnoreCheck:!0,bypassRateLimit:!0})?(cl(E().length),F(`تم إرسال التنبيه التجريبي إلى مركز تنبيهات المالك.`,`success`)):F(`تعذّر إرسال التنبيه التجريبي حاليًا.`,`warning`)}catch(e){console.warn(`[OwnerPage] send test error alert failed:`,e),F(`تعذّر إرسال التنبيه التجريبي حاليًا.`,`warning`)}finally{ol(!1)}},iu=async e=>{if(!(h!=null&&h.uid))return;let t=e.status===`resolved`?`open`:`resolved`;il(e.id);try{await B(e.id,t,h.uid),F(t===`resolved`?`تم تحديد العطل كمُصلح.`:`تمت إعادة فتح التنبيه.`,`success`)}catch(e){console.warn(`[OwnerPage] updateErrorReportStatus failed:`,e),F(`تعذّر تحديث حالة التنبيه حاليًا.`,`danger`)}finally{il(null)}},au=async e=>{il(e.id);try{await L(e.id),F(`تم حذف سجل العطل.`,`success`)}catch(e){console.warn(`[OwnerPage] deleteErrorReport failed:`,e),F(`تعذّر حذف سجل العطل حاليًا.`,`danger`)}finally{il(null)}},ou=async()=>{let e=dc.filter(e=>e.status===`resolved`);if(e.length!==0)try{await Promise.all(e.map(e=>L(e.id))),F(`تم مسح التنبيهات المُصلحة.`,`success`)}catch(e){console.warn(`[OwnerPage] clearResolvedErrors failed:`,e),F(`تعذّر مسح بعض التنبيهات المُصلحة.`,`warning`)}},su=X.useMemo(()=>d.reduce((e,t)=>e+(t.listenCount||0),0),[d]),cu=X.useMemo(()=>ua.filter(e=>(e.displayName||``).toLowerCase().includes(ts.toLowerCase())||(e.email||``).toLowerCase().includes(ts.toLowerCase())),[ua,ts]),lu=X.useMemo(()=>d.filter(e=>us===`all`||(e.status||`published`)===us),[d,us]);if(!O||!h)return Z.jsxs(`div`,{className:`min-h-dvh flex flex-col`,children:[Z.jsx(nt,{title:`الديوان (لوحة المالك)`,backTo:`/more`}),Z.jsx(`div`,{className:`max-w-lg mx-auto px-4 py-12 w-full`,children:Z.jsx(s,{icon:Z.jsx(C,{className:`w-7 h-7 text-[var(--danger)]`}),title:`لوحة «الديوان» حصرية لمالك المشروع`,description:`هذه اللوحة مخصّصة لحساب مالك المشروع فقط.`,actionLabel:`العودة للمزيد`,onAction:()=>N(`/more`)})})]});let uu=()=>{var e;let t=dr.trim();if(!t)return;if(Y===`email`&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)){F(`يرجى إدخال بريد إلكتروني صحيح.`,`warning`);return}if(Y!==`email`&&!/^https?:\/\/.+/i.test(t)){F(`يرجى إدخال رابط يبدأ بـ https:// أو http://`,`warning`);return}let n=((e=aa.find(e=>e.id===Y))==null?void 0:e.label)||Y,r={id:`ch-${Date.now()}`,platform:Y,label:lr.trim()||n,value:t,visible:!0,order:H.channels.length};I(e=>({...e,channels:[...e.channels,r]})),ur(``),ni(``)},du=(e,t)=>{let n=e+t;if(n<0||n>=H.channels.length)return;let r=[...H.channels];[r[e],r[n]]=[r[n],r[e]],I(e=>({...e,channels:r.map((e,t)=>({...e,order:t}))}))},ed=async()=>{er(!0);let e=en({...H,updatedAt:Date.now()});de(e),dn(e);try{await an(e,h.uid),F(`تم حفظ خط المصحف والإهداء وأزمنة الافتتاحية وبطاقة الصانع في السحابة بنجاح.`,`success`)}catch(e){console.warn(`[OwnerPage] saveMakerConfig failed:`,e),F(`تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.`,`warning`)}finally{er(!1)}},td=e=>e===`permission-denied`?`إعدادات الحماية الحالية لا تسمح بتعديل الصلاحيات. تأكد من تحديث إعدادات الحماية ونشرها ثم أعد المحاولة.`:e===`unauthenticated`?`انتهت جلسة تسجيل الدخول. سجّل الخروج ثم ادخل بحساب المالك مرة أخرى.`:e===`unavailable`?`تعذر الاتصال بخوادم السحابة حاليًا. تحقق من الإنترنت ثم أعد المحاولة.`:e===`failed-precondition`?`إعداد قاعدة البيانات غير مكتمل أو يرفض الطلب حاليًا.`:`السحابة رفضت حفظ تعديل الصلاحية. انسخ إعدادات الحماية المحدّثة ونفّذها ثم أعد المحاولة.`;return Z.jsxs(`div`,{className:`min-h-dvh flex flex-col w-full max-w-full overflow-x-clip`,children:[Z.jsx(nt,{title:`الديوان (لوحة المالك)`,backTo:`/more`}),Z.jsxs(`div`,{className:`max-w-5xl w-full min-w-0 mx-auto px-4 py-4 space-y-5 overflow-x-clip`,children:[Z.jsx(it,{fullWidth:!0,ariaLabel:`أقسام الديوان`,value:S,onChange:at,options:[{value:`maker`,label:`التوقيع`},{value:`errors`,label:tu>0?`التنبيهات (${x.digitsMode===`arabic`?W(String(tu)):tu})`:`التنبيهات`},{value:`legal`,label:`الخصوصية والشروط`},{value:`users`,label:`الأدوار`},{value:`recitations`,label:`التلاوات`},{value:`content`,label:`مِشكاة والأذكار`},{value:`adhan`,label:`الأذان`},{value:`orphans`,label:`اليتامى`},{value:`audit`,label:`التدقيق`}]}),S===`errors`&&Z.jsx(ia,{reports:dc,localCount:sl,loading:tl,digitsMode:x.digitsMode,busyId:rl,sendingTest:al,onRefresh:nu,onSendTestAlert:ru,onToggleResolved:iu,onDeleteReport:au,onClearResolved:ou,onCopyReport:async e=>{try{await navigator.clipboard.writeText(e),F(`تم نسخ تقرير العطل الكامل.`,`success`)}catch(e){F(`تعذّر النسخ التلقائي على هذا المتصفح.`,`warning`)}}}),S===`legal`&&(h==null?void 0:h.uid)&&Z.jsx(ci,{actorUid:h.uid}),S===`content`&&Z.jsx(cr,{}),S===`adhan`&&Z.jsx(si,{}),S===`maker`&&Z.jsxs(`div`,{className:`grid grid-cols-1 lg:grid-cols-12 gap-4 items-start`,children:[Z.jsxs(J,{variant:`elevated`,padding:`lg`,className:`lg:col-span-7 space-y-4`,children:[Z.jsx(`h2`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`هوية الصانع وقنوات التواصل الرسمية`}),Z.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[Z.jsxs(`div`,{children:[Z.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`التوقيع الرسمي`}),Z.jsx(`input`,{type:`text`,value:H.makerTitle,onChange:e=>I(t=>({...t,makerTitle:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),Z.jsxs(`div`,{children:[Z.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم صاحب المشروع`}),Z.jsx(`input`,{type:`text`,value:H.makerName,onChange:e=>I(t=>({...t,makerName:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]})]}),Z.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[Z.jsxs(`div`,{children:[Z.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`العنوان الفرعي بالافتتاحية`}),Z.jsx(`input`,{type:`text`,value:H.introCreditSubtext||``,onChange:e=>I(t=>({...t,introCreditSubtext:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),Z.jsxs(`div`,{children:[Z.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`نص الحقوق`}),Z.jsx(`input`,{type:`text`,value:H.copyrightText,onChange:e=>I(t=>({...t,copyrightText:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]})]}),Z.jsxs(J,{variant:`inset`,padding:`md`,className:`space-y-3 border-[color-mix(in_srgb,var(--gold)_38%,var(--line))]`,children:[Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[Z.jsxs(`div`,{children:[Z.jsx(`div`,{className:`text-sm font-semibold text-[var(--primary)]`,children:`خط قراءة المصحف المعتمد`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`صلاحية حصرية للمالك لتوحيد خط قراءة المصحف لدى جميع المستخدمين (يبقى التحكم في الحجم للمستخدم).`})]}),Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--gold)]`,children:G(H.readingFontFamily||`amiri_quran`).label})]}),Z.jsx(`div`,{className:`grid grid-cols-2 sm:grid-cols-3 gap-2`,children:re.map(e=>{let t=(H.readingFontFamily||`amiri_quran`)===e.id;return Z.jsxs(`button`,{type:`button`,onClick:()=>I(t=>({...t,readingFontFamily:e.id})),className:`p-2.5 rounded-md border text-start transition-colors cursor-pointer space-y-1 ${t?`bg-[var(--primary-tint)] border-[var(--primary)] shadow-xs`:`bg-[var(--surface)] border-[var(--line)] hover:border-[var(--line-strong)]`}`,children:[Z.jsxs(`div`,{className:`flex items-center justify-between gap-1.5`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink)] truncate`,children:e.label}),t&&Z.jsx(K,{className:`w-3.5 h-3.5 text-[var(--primary)] shrink-0`})]}),Z.jsx(`p`,{className:`text-sm text-[var(--ink-2)] truncate`,style:{fontFamily:e.cssFamily},children:`بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ`})]},e.id)})}),Z.jsx(`div`,{className:`rounded-md border border-[color-mix(in_srgb,var(--gold)_32%,var(--line))] bg-[var(--surface)] px-4 py-3 text-center`,children:Z.jsx(`p`,{className:`text-xl text-[var(--ink)] leading-[2.2]`,style:{fontFamily:G(H.readingFontFamily||`amiri_quran`).cssFamily},children:`إِنَّآ أَعۡطَيۡنَٰكَ ٱلۡكَوۡثَرَ ﴿١﴾ فَصَلِّ لِرَبِّكَ وَٱنۡحَرۡ ﴿٢﴾`})}),Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 pt-1`,children:[Z.jsx(`span`,{className:`text-xs text-[var(--ink-2)]`,children:`يُطبّق فورًا على المصحف وكافة شاشات الآيات لجميع المستخدمين بعد الحفظ.`}),Z.jsx(b,{variant:`primary`,size:`sm`,loading:rn,onClick:()=>void ed(),children:`تطبيق وحفظ الخط للجميع`})]})]}),Z.jsxs(J,{variant:`inset`,padding:`md`,className:`space-y-4`,children:[Z.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[Z.jsxs(`div`,{children:[Z.jsx(`div`,{className:`text-sm font-semibold text-[var(--primary)]`,children:`الإهداء ومشهد الافتتاحية`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`يظهر الإهداء أولًا بالمنتصف، ثم يُكتب التوقيع بالقلم بالمنتصف وينزلق للأسفل ليظهر القارئ وصورته.`})]}),Z.jsxs(`span`,{className:`text-xs font-semibold text-[var(--gold)] tabular-nums`,children:[`المجموع: `,W(`0.9`,x.digitsMode),` ث`]})]}),Z.jsxs(`div`,{className:`flex items-center justify-between gap-3 py-1`,children:[Z.jsxs(`div`,{className:`min-w-0`,children:[Z.jsx(`div`,{className:`text-xs font-semibold text-[var(--ink)]`,children:`إظهار عبارة الإهداء قبل الافتتاحية`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`تُعرض منفردة في منتصف الشاشة قبل اسم الصانع والقارئ.`})]}),Z.jsx(st,{checked:H.dedicationEnabled!==!1,onChange:e=>I(t=>({...t,dedicationEnabled:e})),ariaLabel:`إظهار عبارة الإهداء قبل الافتتاحية`})]}),Z.jsxs(`div`,{children:[Z.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`نص الإهداء (بمنتصف الصفحة)`}),Z.jsx(`input`,{type:`text`,value:(q=H.dedicationText)==null?``:q,onChange:e=>I(t=>({...t,dedicationText:e.target.value})),placeholder:`على روح خال القارئ`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm`})]}),Z.jsxs(`div`,{children:[Z.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`النص الفرعي / الدعاء أسفل الإهداء`}),Z.jsx(`textarea`,{rows:3,value:(o=H.dedicationSubtext)==null?``:o,onChange:e=>I(t=>({...t,dedicationSubtext:e.target.value})),placeholder:`اكتب الدعاء أو النص الفرعي (تُكتب كل جملة على حدة بتتابع هادئ)...`,className:`w-full p-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm leading-relaxed`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)] mt-1`,children:`يُقسَّم النص تلقائيًا عند الفواصل العربية (،) أو السطر الجديد ليُكتب جملةً تلو الأخرى من اليمين إلى اليسار.`})]}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)] rounded-md bg-[var(--surface-2)] border border-[var(--line)] p-3 leading-relaxed`,children:`الافتتاحية مرسومة بالكود وتعمل لمدة لا تتجاوز 900 مللي ثانية حتى لا تؤخّر تحميل التطبيق، وتعرض الإهداء والتوقيع تلقائيًا.`}),Z.jsxs(`div`,{className:`flex flex-wrap gap-2 pt-2`,children:[Z.jsx(b,{variant:`secondary`,size:`sm`,icon:Z.jsx(U,{className:`w-4 h-4`}),onClick:()=>ar(!0),children:`معاينة الافتتاحية كاملة`}),Z.jsx(b,{variant:`ghost`,size:`sm`,icon:Z.jsx(V,{className:`w-4 h-4`}),onClick:()=>{I(e=>({...e,dedicationEnabled:!0,dedicationText:i.dedicationText,dedicationSubtext:i.dedicationSubtext,dedicationDurationMs:i.dedicationDurationMs,dedicationSubtextDurationMs:i.dedicationSubtextDurationMs,dedicationSubtextHoldMs:i.dedicationSubtextHoldMs,penWriteDurationMs:i.penWriteDurationMs,makerHoldDurationMs:i.makerHoldDurationMs,makerSlideDurationMs:i.makerSlideDurationMs,reciterDurationMs:i.reciterDurationMs}))},children:`استعادة الافتراضي`})]})]}),Z.jsxs(J,{variant:`inset`,padding:`md`,className:`space-y-3`,children:[Z.jsx(`div`,{className:`text-xs font-semibold text-[var(--primary)]`,children:`إضافة قناة تواصل`}),Z.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-3 gap-2`,children:[Z.jsx(ot,{label:`منصة التواصل`,ariaLabel:`منصة التواصل`,value:Y,onChange:e=>or(e),options:aa.map(e=>({value:e.id,label:e.label})),className:`bg-[var(--surface)]`}),Z.jsx(`input`,{type:`text`,value:lr,onChange:e=>ur(e.target.value),placeholder:`الاسم الظاهر`,className:`min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs`}),Z.jsx(`input`,{type:`text`,value:dr,onChange:e=>ni(e.target.value),placeholder:(c=aa.find(e=>e.id===Y))==null?void 0:c.placeholder,dir:`ltr`,className:`min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs`})]}),Z.jsx(b,{variant:`secondary`,size:`sm`,icon:Z.jsx(ct,{className:`w-4 h-4`}),onClick:uu,children:`إضافة القناة`})]}),H.channels.length>0&&Z.jsx(g,{title:`القنوات المضافة`,children:H.channels.map((e,t)=>Z.jsx(_,{title:e.label,subtitle:e.value,trailing:Z.jsxs(`div`,{className:`flex items-center gap-1`,children:[Z.jsx(y,{label:`لأعلى`,variant:`ghost`,onClick:()=>du(t,-1),children:Z.jsx(ti,{className:`w-4 h-4`})}),Z.jsx(y,{label:`لأسفل`,variant:`ghost`,onClick:()=>du(t,1),children:Z.jsx(ei,{className:`w-4 h-4`})}),Z.jsx(y,{label:e.visible?`إخفاء`:`إظهار`,variant:`ghost`,onClick:()=>I(t=>({...t,channels:t.channels.map(t=>t.id===e.id?{...t,visible:!t.visible}:t)})),children:e.visible?Z.jsx(lt,{className:`w-4 h-4 text-[var(--success)]`}):Z.jsx(ut,{className:`w-4 h-4`})}),Z.jsx(y,{label:`حذف القناة`,variant:`ghost`,onClick:()=>I(t=>({...t,channels:t.channels.filter(t=>t.id!==e.id)})),className:`text-[var(--danger)]`,children:Z.jsx(j,{className:`w-4 h-4`})})]})},e.id))}),Z.jsxs(J,{variant:`inset`,padding:`md`,className:`space-y-3.5`,children:[Z.jsxs(`div`,{className:`flex items-start justify-between gap-3`,children:[Z.jsxs(`div`,{className:`flex items-center gap-2.5 min-w-0`,children:[Z.jsx(`span`,{className:`w-9 h-9 rounded-md bg-gradient-to-b from-[#F4D98D] to-[#B78926] text-[#1A1305] flex items-center justify-center shrink-0 shadow-[0_3px_0_#7F5C13,inset_0_1px_0_rgba(255,255,255,0.6)]`,children:Z.jsx(R,{className:`w-4 h-4`,strokeWidth:2.3})}),Z.jsxs(`div`,{className:`min-w-0`,children:[Z.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:`زر مشاركة التطبيق`}),Z.jsx(`div`,{className:`text-xs text-[var(--ink-2)]`,children:`يتحكم في الزر الظاهر للجميع في الرئيسية وصفحة المزيد لإرسال رابط التنزيل`})]})]}),Z.jsx(st,{checked:H.shareEnabled!==!1,onChange:e=>I(t=>({...t,shareEnabled:e})),ariaLabel:`إظهار زر مشاركة التطبيق`})]}),Z.jsxs(`label`,{className:`block space-y-1`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`نص زر المشاركة`}),Z.jsx(`input`,{value:(l=H.shareButtonLabel)==null?`انشر الأجر`:l,onChange:e=>I(t=>({...t,shareButtonLabel:e.target.value})),placeholder:`انشر الأجر`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-semibold`})]}),Z.jsxs(`label`,{className:`block space-y-1`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`رابط صفحة تنزيل التطبيق`}),Z.jsx(`input`,{dir:`ltr`,type:`url`,value:(u=H.shareUrl)==null?`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`:u,onChange:e=>I(t=>({...t,shareUrl:e.target.value})),placeholder:`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs font-mono text-start`})]}),Z.jsxs(`label`,{className:`block space-y-1`,children:[Z.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`رسالة المشاركة المرافقة للرابط`}),Z.jsx(`textarea`,{rows:2,value:(M=H.shareMessage)==null?`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`:M,onChange:e=>I(t=>({...t,shareMessage:e.target.value})),placeholder:`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`,className:`w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs leading-relaxed resize-y`})]}),Z.jsxs(`div`,{className:`flex flex-wrap gap-2`,children:[Z.jsxs(`button`,{type:`button`,onClick:async()=>{let e=ee(H),t=await ne(H);t===`copied`?F(`تم نسخ رابط المشاركة (${e.url})`,`success`):t===`shared`?F(`تم فتح نافذة المشاركة بنجاح`,`success`):t===`failed`&&F(`تعذرت المشاركة، تحقق من الرابط`,`warning`)},className:`btn-3d-gold min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`,children:[Z.jsx(R,{className:`w-3.5 h-3.5`}),Z.jsx(`span`,{children:`تجربة المشاركة الآن`})]}),Z.jsxs(`button`,{type:`button`,onClick:()=>I(e=>({...e,shareEnabled:!0,shareButtonLabel:`انشر الأجر`,shareUrl:`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`,shareMessage:`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`})),className:`btn-3d-secondary min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`,children:[Z.jsx(V,{className:`w-3.5 h-3.5`}),Z.jsx(`span`,{children:`استعادة الرابط الرسمي`})]})]})]}),Z.jsx(b,{variant:`primary`,fullWidth:!0,loading:rn,onClick:ed,children:`حفظ ونشر بطاقة الصانع`})]}),Z.jsxs(`div`,{className:`lg:col-span-5 space-y-4`,children:[Z.jsxs(J,{variant:`default`,padding:`lg`,className:`text-center space-y-3`,children:[Z.jsx(`div`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`معاينة التوقيع`}),Z.jsx(A,{size:`md`,label:H.makerTitle||`بقلم إسلام رمضان`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:H.introCreditSubtext}),Z.jsx(`div`,{className:`flex flex-wrap justify-center gap-2`,children:H.channels.filter(e=>e.visible).map(e=>Z.jsx(`span`,{className:`px-3 py-1 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold`,children:e.label},e.id))}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)] pt-2 border-t border-[var(--line)]`,children:H.copyrightText})]}),Z.jsxs(J,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[Z.jsxs(`div`,{children:[Z.jsx(`h3`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`تغيير صورة القارئ واسمه`}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:`تُحدَّث صورة القارئ فورًا داخل التطبيق وأيقونة المتصفح وشاشة القفل دون إعادة تثبيت. أما أيقونة الشاشة الرئيسية المثبّتة على الهاتف فيمنع أندرويد وآيفون استبدالها بصورة خارجية عن بُعد، وتُحدَّث مع إصدار APK الجديد الذي يُثبَّت الآن فوق النسخة السابقة كتحديث مباشر.`})]}),Z.jsxs(`div`,{children:[Z.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم القارئ الظاهر`}),Z.jsx(`input`,{type:`text`,value:ri,onChange:e=>ii(e.target.value),placeholder:`القارئ فريد حسين`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),Z.jsx(sr,{avatarUrl:oi,altName:ri,focalX:na,focalY:oa,onAvatarChange:ta,onFocalXChange:ra,onFocalYChange:sa}),Z.jsx(b,{variant:`primary`,fullWidth:!0,loading:ca,onClick:async()=>{la(!0);let e=dt({...k,name:ri.trim()||k.name,avatarUrl:oi||k.avatarUrl,portraitFocalPoint:{x:na,y:oa}});te(e),nr(e),z(e.avatarUrl,e.name);try{await tn(e,h.uid),F(`تم حفظ صورة القارئ وتحديث الأيقونة الحية بنجاح.`,`success`)}catch(e){console.warn(`[OwnerPage] saveReciterProfile failed:`,e),F(`تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.`,`warning`)}finally{la(!1)}},children:`حفظ صورة القارئ واسمه`})]})]})]}),S===`users`&&Z.jsx(ea,{currentUser:h,users:cu,roleDocsMap:eo,userSearch:ts,onUserSearchChange:ns,loadingUsers:co,usersError:uo,copiedRules:oo,sendingVerify:os,refreshingVerify:cs,updatingRoleUid:no,roleActionError:io,digitsMode:x.digitsMode,onCopyRules:async()=>{try{await navigator.clipboard.writeText(ai),so(!0),F(`تم نسخ إعدادات الحماية المحدّثة للحافظة.`,`success`),ul.current!==null&&window.clearTimeout(ul.current),ul.current=window.setTimeout(()=>so(!1),2600)}catch(e){console.warn(`[OwnerPage] copy firestore rules failed:`,e),F(`تعذر النسخ التلقائي — يرجى المحاولة يدويًا.`,`warning`)}},onCopyText:async(e,t,n)=>{try{await navigator.clipboard.writeText(e),F(t,`success`)}catch(t){F(n||e,n?`warning`:`info`)}},onResendVerify:async()=>{ss(!0);try{await un(),F(`تم إرسال رابط التوثيق إلى بريدك الإلكتروني.`,`success`)}catch(e){console.warn(`[OwnerPage] resend verification failed:`,e),F(`تعذر إرسال رابط التوثيق حاليًا، يرجى المحاولة بعد دقيقة.`,`warning`)}finally{ss(!1)}},onRefreshVerify:async()=>{ls(!0);try{let e=await on();e&&(v(e),F(e.emailVerified?`تم التحقق من توثيق البريد الإلكتروني بنجاح.`:`البريد لم يُوثّق بعد؛ افتح الرابط المرسل في بريدك ثم أعد التحديث.`,e.emailVerified?`success`:`info`))}catch(e){console.warn(`[OwnerPage] refresh verification status failed:`,e),F(`تعذر تحديث حالة الحساب حاليًا.`,`warning`)}finally{ls(!1)}},onLoadUsers:dl,onToggleRole:async(e,t)=>{ro(e.uid),ao(null);let n=cn(e.displayName,e.email);try{await nn({targetUid:e.uid,targetEmail:e.email,targetName:n,nextRole:t,actorUid:h.uid}),to(n=>({...n,[e.uid]:t})),da(n=>n.map(n=>n.uid===e.uid?{...n,role:t}:n)),F(t===`reader`?`تمت ترقية ${n} إلى لوحة القارئ بنجاح.`:`تمت إعادة ${n} إلى صلاحية مستمع.`,`success`)}catch(e){let t=(e==null?void 0:e.code)||`unknown`,n=td(t);ao({code:t,detail:n}),F(`السحابة رفضت الترقية (${t}).`,`warning`)}finally{ro(null)}},onRequestDeleteUser:rs,verifyEmailTemplateHtml:`<!DOCTYPE html>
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
                    <img src="https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/assets/images/reciter-portrait-256.webp" alt="القارئ فريد حسين" width="84" height="84" style="display:block;width:84px;height:84px;border-radius:50%;object-fit:cover;" />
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
                    <img src="https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/assets/images/reciter-portrait-256.webp" alt="القارئ فريد حسين" width="84" height="84" style="display:block;width:84px;height:84px;border-radius:50%;object-fit:cover;" />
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
`}),S===`recitations`&&Z.jsx(li,{recFilter:us,onRecFilterChange:ds,recitations:lu,digitsMode:x.digitsMode,onUpdateStatus:async(e,t)=>{try{await ae(le(sn,`recitations`,e.id),{status:t,updatedAt:Date.now()}),await tr({actorUid:h.uid,action:`UPDATE_RECITATION_STATUS`,target:`recitations/${e.id}`,summary:`تغيير حالة ${e.surahName} إلى ${t}`}),F(`تم تحديث حالة ${e.surahName}.`,`success`)}catch(e){console.warn(`[OwnerPage] updateDoc recitation status failed:`,e),F(`تعذر تغيير حالة التلاوة.`,`danger`)}},onOpenSync:e=>N(`/studio/sync/${e}`),onRequestDelete:ec}),S===`orphans`&&Z.jsx(ui,{orphans:rc,loading:ac,digitsMode:x.digitsMode,onRefresh:eu,onDismiss:async e=>{try{await p(e.id),ic(t=>t.filter(t=>t.id!==e.id)),F(`تمت إزالة السجل من طابور اليتامى.`,`success`)}catch(e){console.warn(`[OwnerPage] dismissOrphanAssetRecord failed:`,e),F(`تعذر إزالة السجل.`,`danger`)}}}),S===`audit`&&Z.jsx(di,{logs:sc,loading:lc,totalListens:su,digitsMode:x.digitsMode})]}),Z.jsx(rt,{open:!!$,onClose:()=>ec(null),title:`تأكيد حذف التلاوة`,footer:Z.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[Z.jsx(b,{variant:`secondary`,onClick:()=>ec(null),children:`إلغاء`}),Z.jsx(b,{variant:`danger`,loading:tc,onClick:async()=>{if($){nc(!0);try{await ie({recitation:$,actorUid:h.uid}),$.isBundled?(w.getState().setRecitations(d.filter(e=>e.id!==$.id)),F(`تم حذف سورة ${$.surahName.replace(/^سورة\s+/,``)} من التطبيق لجميع المستخدمين، ويمكن استعادتها من الاستوديو.`,`info`)):F(`تم حذف ${$.surahName} وإدراج ملفها في طابور اليتامى.`,`info`),ec(null)}catch(e){console.warn(`[OwnerPage] safeDeleteRecitation failed:`,e),F(`تعذر حذف التلاوة.`,`danger`)}finally{nc(!1)}}},children:`حذف نهائي`})]}),children:Z.jsx(`p`,{className:`text-sm text-[var(--ink)]`,children:$!=null&&$.isBundled?Z.jsxs(Z.Fragment,{children:[`هل أنت متأكد من حذف تلاوة `,Z.jsx(`strong`,{children:$.surahName}),` المضمّنة؟ ستُحذف من التطبيق لجميع المستخدمين ويمكن استعادتها لاحقًا من الاستوديو.`]}):Z.jsxs(Z.Fragment,{children:[`هل أنت متأكد من حذف تلاوة `,Z.jsx(`strong`,{children:$==null?void 0:$.surahName}),` نهائيًا؟ سيُدرج مسار التخزين إن وُجد في طابور اليتامى.`]})})}),Z.jsx(rt,{open:!!Q,onClose:()=>rs(null),title:`تأكيد إزالة المستخدم`,footer:Z.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[Z.jsx(b,{variant:`secondary`,onClick:()=>rs(null),children:`إلغاء`}),Z.jsx(b,{variant:`danger`,loading:is,onClick:async()=>{if(!Q||!h)return;as(!0),ao(null);let e=cn(Q.displayName,Q.email);try{await ln({targetUid:Q.uid,targetEmail:Q.email,targetName:e,actorUid:h.uid}),da(e=>e.filter(e=>e.uid!==Q.uid)),to(e=>{let t={...e};return delete t[Q.uid],t}),rs(null),F(`تمت إزالة ${e} من التطبيق وإلغاء صلاحياته بنجاح.`,`success`)}catch(e){let t=(e==null?void 0:e.code)||`unknown`,n=td(t);ao({code:t,detail:n}),F(`تعذر حذف المستخدم من السحابة (${t}).`,`warning`)}finally{as(!1)}},children:`إزالة وإلغاء الصلاحية`})]}),children:Z.jsxs(`div`,{className:`space-y-2 text-sm text-[var(--ink)] leading-relaxed`,children:[Z.jsxs(`p`,{children:[`هل أنت متأكد من إزالة `,Z.jsx(`strong`,{children:Q?cn(Q.displayName,Q.email):``}),` (`,(Q==null?void 0:Q.email)||(Q==null?void 0:Q.uid),`) من قائمة المستخدمين وإلغاء صلاحياته في السحابة؟`]}),Z.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`ملاحظة: لحذف بيانات الدخول نهائيًا من نظام المصادقة، يمكنك أيضًا إزالة الحساب من لوحة إدارة الحسابات.`})]})}),ir&&Z.jsx(P,{makerConfig:H,reciterProfile:k,isPreview:!0,onDismiss:()=>ar(!1)})]})};export{oa as OwnerPage};