import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{_ as t,t as n,u as ut}from"./vendor-react-CTer9NvN.js";import{B,E as a,F as o,Ft as s,Ht as M,I,L as u,R as d,Rt as C,T,V,Vt as P,Y as w,_t as j,a as v,b as y,c as b,ct as x,d as S,f,g,gt as O,h as ee,i as te,it as ne,l,o as re,ot as D,p,pt as i,r as A,s as ie,st as ae,u as oe,vt as se,z as ce}from"./index-DzVjnQGW.js";import{_ as le,g as ue,o as de,p as et,s as tt,v as nt}from"./vendor-firebase-DwlvBtCq.js";import{$ as rt,Q as it,_,c,ct as at,et as ot,g as N,h,i as st,it as ct,l as lt,lt as r,m,nt as dt,o as E,p as en,s as tn,st as nn,t as rn,u as an,v as L}from"./ui-Cm2MTxNT.js";import{t as on}from"./eye-DnfyTmvS.js";import{t as sn}from"./eye-off-C11NgPCH.js";import{A as cn,F as ln,L as un,N as dn,O as er,P as tr,R as nr,f as rr,g as ir,h as ar,k as or,n as sr,o as R,p as cr,u as lr,v as ur,x as dr,y as ei,z as ti}from"./firebase-RTAs9jFm.js";import{_ as z}from"./prayerTimes-CsRFJXzN.js";import{n as ni,t as ri}from"./ContentStudioManager-Btz-57P2.js";import{t as ii}from"./star-Avv5a8JE.js";import{t as ai}from"./upload-BjXsqzIf.js";import{C as oi,a as si,k,r as ci}from"./mediaUpload-D2tIn_XW.js";import{t as F}from"./sliders-vertical-D8yuVbrR.js";var li=r(`arrow-down`,[[`path`,{d:`M12 5v14`,key:`s699le`}],[`path`,{d:`m19 12-7 7-7-7`,key:`1idqje`}]]),ui=r(`arrow-up`,[[`path`,{d:`m5 12 7-7 7 7`,key:`hav0vg`}],[`path`,{d:`M12 19V5`,key:`x0mq9r`}]]),di=r(`music`,[[`path`,{d:`M9 18V5l12-2v13`,key:`1jmyc2`}],[`circle`,{cx:`6`,cy:`18`,r:`3`,key:`fqmcym`}],[`circle`,{cx:`18`,cy:`16`,r:`3`,key:`1hluhg`}]]),H=r(`save`,[[`path`,{d:`M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z`,key:`1c8476`}],[`path`,{d:`M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7`,key:`1ydtos`}],[`path`,{d:`M7 3v4a1 1 0 0 0 1 1h7`,key:`t51u73`}]]),ea=r(`shield-alert`,[[`path`,{d:`M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z`,key:`oel41y`}],[`path`,{d:`M12 8v4`,key:`1got3b`}],[`path`,{d:`M12 16h.01`,key:`1drbdi`}]]),U=e(t(),1),ta=`rules_version = '2';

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

    match /errorReports/{reportId} {
      allow read: if isOwner();
      allow create: if isValidId(reportId) && isValidErrorReportCreate(request.resource.data);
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
`,W=n(),na=[{value:`custom`,label:`مضاف من الإدارة`},{value:`haramain`,label:`الحرمان الشريفان`},{value:`egypt`,label:`مدرسة مصر`},{value:`aqsa`,label:`المسجد الأقصى`},{value:`gulf`,label:`الخليج العربي`},{value:`maghreb`,label:`المغرب العربي`}],ra=()=>{let e=T(e=>e.user),t=T(e=>e.settings.digitsMode),n=a(e=>e.adhanVoices),r=st(e=>e.showToast),B=U.useRef(null),[o,s]=U.useState(()=>w.getState()),[M,I]=U.useState(`upload`),[u,d]=U.useState(null),[C,V]=U.useState(``),[P,j]=U.useState(``),[v,y]=U.useState(``),[b,x]=U.useState(`custom`),[S,f]=U.useState(``),[g,O]=U.useState(!1),[ee,te]=U.useState(!1),[ne,l]=U.useState(0),[re,p]=U.useState(null),[i,A]=U.useState(null),[ie,oe]=U.useState(!1);U.useEffect(()=>w.subscribe(s),[]);let ce=e=>{var t;let n=((t=e.target.files)==null?void 0:t[0])||null;if(!n)d(null);else if(n.size>26214400)r(`الحد الأقصى لحجم ملف الأذان ٢٥ ميجابايت.`,`warning`),e.target.value=``;else if(d(n),!C.trim()){let e=n.name.replace(/\.[^/.]+$/,``).replace(/[_-]+/g,` `).trim();V(e.slice(0,80))}},le=async t=>{if(t.preventDefault(),!(e!=null&&e.uid))return;let a=C.trim();if(!a)r(`اكتب اسم صوت الأذان أولًا.`,`warning`);else if(M===`upload`&&!u)r(`اختر ملفًا صوتيًا (MP3 / M4A / OGG / WAV) للرفع.`,`warning`);else if(M===`url`&&!k(S))r(`أدخل رابطًا مباشرًا آمنًا يبدأ بـ https://`,`warning`);else{te(!0),l(0);try{let t=S.trim(),o;if(M===`upload`&&u){let e=await si(u,`adhan`,{filename:u.name,onProgress:l});t=e.url,o=e.path}let s=`custom_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,I={id:s,name:a,muezzin:P.trim()||a,location:v.trim()||`مضاف من لوحة الإدارة`,category:b,audioUrl:t,storagePath:o,enabled:!0,isDefault:g,isBuiltIn:!1,createdAt:Date.now(),updatedAt:Date.now()};await tr(I),g&&await nr(I,[...n,I]),await lr({actorUid:e.uid,action:`ADD_ADHAN_VOICE`,target:`adhanVoices/${s}`,summary:`إضافة صوت أذان: ${a}`}),V(``),j(``),y(``),f(``),d(null),O(!1),l(0),B.current&&(B.current.value=``),r(`تمت إضافة «${a}» ونشره لجميع المستخدمين.`,`success`)}catch(e){r(ci(e,`adhan`),`danger`)}finally{te(!1)}}},ue=e=>{var t;o.visible&&((t=o.voice)==null?void 0:t.id)===e.id&&o.isPlaying?w.stop():w.playAdhan(e,{label:`معاينة: ${e.name}`,isTest:!0})},de=async t=>{if(e!=null&&e.uid){p(t.id);try{await tr({...t,enabled:t.enabled===!1}),r(t.enabled===!1?`تم إظهار «${t.name}» للمستخدمين.`:`تم إخفاء «${t.name}» مؤقتًا.`,`success`)}catch(e){r(`تعذّر تحديث حالة الصوت. تحقق من إعدادات الحماية وصلاحية الحساب.`,`danger`)}finally{p(null)}}},et=async t=>{if(e!=null&&e.uid){p(t.id);try{await nr(t,n),r(`أصبح «${t.name}» هو صوت الأذان الافتراضي.`,`success`)}catch(e){r(`تعذّر تعيين الصوت الافتراضي.`,`danger`)}finally{p(null)}}},tt=async()=>{if(i&&e!=null&&e.uid){oe(!0);try{var t;await ir(i),await lr({actorUid:e.uid,action:`DELETE_ADHAN_VOICE`,target:`adhanVoices/${i.id}`,summary:`حذف صوت أذان: ${i.name}`}),((t=o.voice)==null?void 0:t.id)===i.id&&w.stop(),r(`تم حذف «${i.name}».`,`info`),A(null)}catch(e){r(`تعذّر حذف الصوت.`,`danger`)}finally{oe(!1)}}},nt=n.filter(e=>!e.isBuiltIn).length,rt=n.filter(e=>e.enabled!==!1).length;return W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(N,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`space-y-1`,children:[W.jsx(`h2`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`إضافة ورفع صوت أذان جديد`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:`ارفع ملفًا صوتيًا مباشرةً (حتى ٢٥ ميجابايت) أو أضف رابطًا مباشرًا آمنًا، وسيظهر فورًا في قائمة المؤذنين داخل مواقيت الصلاة.`})]}),W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(L,{size:`sm`,variant:M===`upload`?`primary`:`secondary`,icon:W.jsx(ai,{className:`w-4 h-4`}),onClick:()=>I(`upload`),children:`رفع ملف صوتي`}),W.jsx(L,{size:`sm`,variant:M===`url`?`primary`:`secondary`,icon:W.jsx(di,{className:`w-4 h-4`}),onClick:()=>I(`url`),children:`رابط HTTPS مباشر`})]}),W.jsxs(`form`,{onSubmit:le,className:`space-y-3`,children:[M===`upload`?W.jsxs(`div`,{className:`space-y-1.5`,children:[W.jsx(`label`,{htmlFor:`adhan-file-input`,className:`block text-xs font-semibold text-[var(--ink-2)]`,children:`ملف الأذان الصوتي (MP3 / M4A / OGG / WAV)`}),W.jsx(`input`,{ref:B,id:`adhan-file-input`,type:`file`,accept:`audio/*,.mp3,.m4a,.ogg,.wav`,onChange:ce,className:`w-full min-h-[44px] px-3 py-2 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs text-[var(--ink)]`}),u&&W.jsxs(`p`,{className:`text-xs text-[var(--primary)] font-semibold`,children:[`الملف المختار: `,u.name,` (`,z((u.size/1048576).toFixed(2),t),` م.ب)`]})]}):W.jsxs(`div`,{className:`space-y-1.5`,children:[W.jsx(`label`,{htmlFor:`adhan-url-input`,className:`block text-xs font-semibold text-[var(--ink-2)]`,children:`الرابط المباشر للملف الصوتي (HTTPS)`}),W.jsx(`input`,{id:`adhan-url-input`,type:`url`,dir:`ltr`,value:S,onChange:e=>f(e.target.value),placeholder:`https://example.com/adhan.mp3`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-name-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم الأذان الظاهر`}),W.jsx(`input`,{id:`adhan-name-input`,type:`text`,value:C,onChange:e=>V(e.target.value),placeholder:`مثال: الشيخ مصطفى إسماعيل — أذان الفجر`,maxLength:120,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-muezzin-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم المؤذن / الشيخ (اختياري)`}),W.jsx(`input`,{id:`adhan-muezzin-input`,type:`text`,value:P,onChange:e=>j(e.target.value),placeholder:`مثال: مصطفى إسماعيل`,maxLength:120,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]})]}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-location-input`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`المسجد أو البلد (اختياري)`}),W.jsx(`input`,{id:`adhan-location-input`,type:`text`,value:v,onChange:e=>y(e.target.value),placeholder:`مثال: القاهرة · الجامع الأزهر`,maxLength:160,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{htmlFor:`adhan-category-select`,className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`التصنيف`}),W.jsx(rn,{id:`adhan-category-select`,label:`التصنيف`,ariaLabel:`تصنيف صوت الأذان`,value:b,onChange:e=>x(e),options:na.map(e=>({value:e.value,label:e.label}))})]})]}),W.jsxs(`label`,{className:`flex items-center gap-2 text-xs font-semibold text-[var(--ink)] cursor-pointer pt-1`,children:[W.jsx(`input`,{type:`checkbox`,checked:g,onChange:e=>O(e.target.checked),className:`w-4 h-4 accent-[var(--primary)]`}),W.jsx(`span`,{children:`تعيين هذا الصوت كأذان افتراضي للمستخدمين الجدد`})]}),ee&&M===`upload`&&W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs text-[var(--primary)] font-semibold`,children:[W.jsx(`span`,{children:`جاري الرفع إلى السحابة...`}),W.jsxs(`span`,{className:`tabular-nums`,children:[z(ne,t),`%`]})]}),W.jsx(`progress`,{value:ne,max:100,"aria-label":`نسبة رفع ملف الأذان`,className:`w-full h-2 rounded-full overflow-hidden accent-[var(--primary)]`})]}),W.jsx(L,{type:`submit`,variant:`primary`,fullWidth:!0,loading:ee,icon:W.jsx(ot,{className:`w-4 h-4`}),children:ee?`جاري الرفع والحفظ...`:`إضافة ونشر صوت الأذان`})]})]}),n.length===0?W.jsx(E,{title:`لا توجد أصوات أذان مسجّلة`}):W.jsx(m,{title:`مكتبة المؤذنين (${z(rt,t)} مفعّل من ${z(n.length,t)} · ${z(nt,t)} مضاف من الإدارة)`,children:n.map(e=>{var t;let n=o.visible&&((t=o.voice)==null?void 0:t.id)===e.id&&o.isPlaying,r=re===e.id,B=`${oi[e.category]||`عام`}${e.location?` · ${e.location}`:``}${e.isDefault?` · افتراضي`:``}${e.enabled===!1?` · مخفي`:``}`;return W.jsx(h,{title:e.name,subtitle:B,trailing:W.jsxs(`div`,{className:`flex items-center gap-1 shrink-0`,children:[W.jsx(_,{label:n?`إيقاف المعاينة`:`معاينة الصوت`,variant:`surface`,onClick:()=>ue(e),className:n?`text-[var(--primary)]`:``,children:n?W.jsx(ae,{className:`w-3.5 h-3.5 fill-current`}):W.jsx(se,{className:`w-4 h-4`})}),W.jsx(_,{label:e.isDefault?`الصوت الافتراضي الحالي`:`تعيين كافتراضي`,variant:`ghost`,disabled:r||!!e.isDefault,onClick:()=>et(e),className:e.isDefault?`text-[var(--gold)]`:`text-[var(--ink-2)]`,children:r?W.jsx(dt,{className:`w-4 h-4 animate-spin`}):W.jsx(ii,{className:`w-4 h-4 ${e.isDefault?`fill-current`:``}`})}),W.jsx(_,{label:e.enabled===!1?`إظهار للمستخدمين`:`إخفاء عن المستخدمين`,variant:`ghost`,disabled:r,onClick:()=>de(e),children:e.enabled===!1?W.jsx(sn,{className:`w-4 h-4 text-[var(--ink-2)]`}):W.jsx(on,{className:`w-4 h-4 text-[var(--primary)]`})}),!e.isBuiltIn&&W.jsx(_,{label:`حذف ${e.name}`,variant:`ghost`,onClick:()=>A(e),className:`text-[var(--danger)]`,children:W.jsx(D,{className:`w-4 h-4`})})]})},e.id)})}),W.jsx(an,{open:!!i,onClose:()=>A(null),title:`تأكيد حذف صوت الأذان`,footer:W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(L,{variant:`secondary`,onClick:()=>A(null),children:`إلغاء`}),W.jsx(L,{variant:`danger`,loading:ie,onClick:tt,children:`حذف نهائي`})]}),children:W.jsxs(`p`,{className:`text-sm text-[var(--ink)] leading-relaxed`,children:[`هل أنت متأكد من حذف صوت الأذان `,W.jsx(`strong`,{children:i==null?void 0:i.name}),`؟`,i!=null&&i.storagePath?` سيُحذف الملف الصوتي المرفوع من التخزين السحابي أيضًا.`:``]})})]})},ia=({actorUid:e})=>{var t,n,r,B,a,o;let M=ut(),I=st(e=>e.showToast),[u,d]=U.useState(re),[C,T]=U.useState(`privacy`),[V,P]=U.useState(!0),[w,j]=U.useState(!1),[y,f]=U.useState(!1);U.useEffect(()=>{let e=!0;return P(!0),l().then(t=>{e&&d(t)}).finally(()=>{e&&P(!1)}),()=>{e=!1}},[]);let g=C===`privacy`,ee=g?u.privacyTitle:u.termsTitle,te=(t=g?u.privacySubtitle:u.termsSubtitle)==null?``:t,D=g?u.privacyBody:u.termsBody,p=(e,t)=>{d(n=>g?e===`title`?{...n,privacyTitle:t}:e===`subtitle`?{...n,privacySubtitle:t}:{...n,privacyBody:t}:e===`title`?{...n,termsTitle:t}:e===`subtitle`?{...n,termsSubtitle:t}:{...n,termsBody:t})},i=()=>{p(`body`,`${D.trimEnd()}

## عنوان البند الجديد
اكتب تفاصيل هذا البند هنا بوضوح واختصار.
`.slice(0,b.body))},A=()=>{d({...re,updatedAt:u.updatedAt}),I(`تمت استعادة الصياغة الافتراضية داخل المحرر — اضغط حفظ لاعتمادها.`,`info`)},ae=async()=>{j(!0);try{let t=await S({privacyTitle:u.privacyTitle,privacySubtitle:u.privacySubtitle,privacyBody:u.privacyBody,termsTitle:u.termsTitle,termsSubtitle:u.termsSubtitle,termsBody:u.termsBody,fontFamily:u.fontFamily,fontSizeScale:u.fontSizeScale,showOrnamentFrame:u.showOrnamentFrame,contactEmail:u.contactEmail,effectiveDateLabel:u.effectiveDateLabel},e);d(t),I(`تم حفظ ونشر سياسة الخصوصية وشروط الاستخدام بنجاح.`,`success`)}catch(e){let t=e instanceof Error?e.message:``;I(t||`تعذّر الحفظ في السحابة. تأكد من إعدادات الحماية وصلاحية حساب المالك.`,`danger`)}finally{j(!1)}},se=oe(u.fontFamily),ce=g?`/privacy`:`/terms`;return W.jsxs(`div`,{className:`space-y-5`,children:[W.jsxs(N,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`,children:[W.jsxs(`div`,{className:`space-y-1`,children:[W.jsx(`h2`,{className:`font-amiri text-xl font-bold text-[var(--primary)]`,children:`محرر المخطوطة القانونية (الخصوصية والشروط)`}),W.jsxs(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:[`تُعرض هذه الوثائق بأسلوب المخطوطات الفنية في`,` `,W.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--ink)]`,children:`/privacy`}),` `,`و`,` `,W.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--ink)]`,children:`/terms`}),` `,`وداخل نوافذ التطبيق، ويمكنك التحكم في النص الكامل ونوع الخط وحجمه والإطار الزخرفي.`]})]}),W.jsxs(`div`,{className:`flex flex-wrap gap-2 shrink-0`,children:[W.jsx(L,{size:`sm`,variant:`secondary`,icon:W.jsx(on,{className:`w-4 h-4`}),onClick:()=>f(!0),children:`معاينة المخطوطة`}),W.jsx(L,{size:`sm`,variant:`gold`,icon:W.jsx(s,{className:`w-4 h-4`}),onClick:()=>M(ce),children:`فتح الصفحة`})]})]}),W.jsxs(`div`,{className:`pt-3 border-t border-[var(--line)] space-y-3`,children:[W.jsxs(`div`,{className:`flex items-center justify-between`,children:[W.jsxs(`label`,{className:`inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]`,children:[W.jsx(ne,{className:`w-4 h-4 text-[var(--gold)]`}),W.jsx(`span`,{children:`نوع الخط الافتراضي للصفحة`})]}),W.jsx(`span`,{className:`text-xs text-[var(--ink-2)]`,children:se.label})]}),W.jsx(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5`,children:ie.map(e=>{let t=u.fontFamily===e.id;return W.jsxs(`button`,{type:`button`,onClick:()=>d(t=>({...t,fontFamily:e.id})),className:`p-3.5 rounded-md border text-start transition-all cursor-pointer space-y-1.5 ${t?`bg-[var(--primary)]/10 border-[var(--primary)] shadow-sm`:`bg-[var(--surface-2)]/55 border-[var(--line)] hover:border-[var(--line-strong)]`}`,children:[W.jsxs(`div`,{className:`flex items-center justify-between gap-2`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--primary)]`,children:e.label}),t&&W.jsx(x,{className:`w-3.5 h-3.5 text-[var(--gold)] shrink-0`})]}),W.jsx(`p`,{className:`text-base text-[var(--ink)] leading-snug`,style:{fontFamily:e.cssFamily},children:e.sample}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-snug`,children:e.subtitle})]},e.id)})})]}),W.jsxs(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[var(--line)]`,children:[W.jsxs(`div`,{className:`space-y-2`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`حجم الخط الافتراضي`}),W.jsxs(`span`,{className:`text-[var(--gold)] font-semibold`,children:[z(Math.round(((n=u.fontSizeScale)==null?1.05:n)*100)),`٪`]})]}),W.jsx(c,{min:b.fontScaleMin,max:b.fontScaleMax,step:.05,value:(r=u.fontSizeScale)==null?1.05:r,onChange:e=>d(t=>({...t,fontSizeScale:e})),ariaLabel:`حجم الخط الافتراضي لصفحة الخصوصية والشروط`})]}),W.jsxs(`div`,{className:`flex items-center justify-between gap-3 rounded-md bg-[var(--surface-2)]/60 border border-[var(--line)] px-4 py-3`,children:[W.jsxs(`div`,{className:`space-y-0.5`,children:[W.jsx(`p`,{className:`text-xs font-semibold text-[var(--ink)]`,children:`الإطار الزخرفي للمخطوطة`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`زوايا أرابيسك هندسية وحدود مزدوجة ذهبية ناعمة`})]}),W.jsx(lt,{checked:u.showOrnamentFrame!==!1,onChange:e=>d(t=>({...t,showOrnamentFrame:e})),ariaLabel:`تفعيل الإطار الزخرفي للمخطوطة`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`تاريخ السريان / آخر تحديث ظاهر`}),W.jsx(`input`,{type:`text`,maxLength:b.effectiveDateLabel,value:(B=u.effectiveDateLabel)==null?``:B,onChange:e=>d(t=>({...t,effectiveDateLabel:e.target.value})),placeholder:`مثال: ديسمبر ٢٠٢٦`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`بريد التواصل الرسمي (اختياري)`}),W.jsx(`input`,{type:`email`,dir:`ltr`,maxLength:b.contactEmail,value:(a=u.contactEmail)==null?``:a,onChange:e=>d(t=>({...t,contactEmail:e.target.value})),placeholder:`contact@example.com`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-xs font-mono text-[var(--ink)] text-start`})]})]})]}),W.jsxs(N,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3`,children:[W.jsx(en,{value:C,onChange:T,ariaLabel:`اختيار الوثيقة للتعديل`,className:`w-full sm:w-auto sm:min-w-[300px]`,fullWidth:!0,options:[{value:`privacy`,label:`سياسة الخصوصية`},{value:`terms`,label:`شروط الاستخدام`}]}),W.jsx(L,{size:`sm`,variant:`secondary`,icon:W.jsx(ot,{className:`w-3.5 h-3.5`}),onClick:i,children:`إضافة بند جديد`})]}),W.jsxs(`div`,{className:`grid grid-cols-1 md:grid-cols-2 gap-3`,children:[W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`عنوان الوثيقة`}),W.jsx(`input`,{type:`text`,maxLength:b.title,value:ee,onChange:e=>p(`title`,e.target.value),className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm font-semibold text-[var(--ink)]`,style:{fontFamily:se.cssFamily}})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`الوصف الافتتاحي أسفل العنوان`}),W.jsx(`input`,{type:`text`,maxLength:b.subtitle,value:te,onChange:e=>p(`subtitle`,e.target.value),className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface-2)] border border-[var(--line)] text-sm text-[var(--ink)]`})]})]}),W.jsxs(`div`,{className:`space-y-1.5`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 text-xs`,children:[W.jsxs(`span`,{className:`font-semibold text-[var(--ink-2)]`,children:[`نص الوثيقة (ابدأ السطر بـ `,W.jsx(`span`,{dir:`ltr`,className:`font-mono text-[var(--primary)]`,children:`## `}),` لإنشاء بند مرقّم في الفهرس)`]}),W.jsxs(`span`,{className:`text-[var(--ink-2)]`,children:[z(D.length),` / `,z(b.body)]})]}),W.jsx(`textarea`,{rows:14,maxLength:b.body,value:D,onChange:e=>p(`body`,e.target.value),disabled:V,className:`w-full p-4 rounded-md bg-[var(--surface-2)] border border-[var(--line)] text-[var(--ink)] leading-relaxed resize-y focus:outline-none focus:border-[var(--primary)]`,style:{fontFamily:se.cssFamily,fontSize:`${Math.round(16*Math.min(1.2,(o=u.fontSizeScale)==null?1.05:o))}px`}})]}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-3 pt-2`,children:[W.jsx(L,{variant:`primary`,icon:W.jsx(H,{className:`w-4 h-4`}),loading:w,disabled:V,onClick:ae,children:`حفظ ونشر الوثيقتين`}),W.jsx(L,{variant:`secondary`,icon:W.jsx(O,{className:`w-4 h-4`}),disabled:w,onClick:A,children:`استعادة الصياغة الافتراضية`})]})]}),W.jsx(an,{open:y,onClose:()=>f(!1),fullScreen:!0,title:`معاينة المخطوطة القانونية`,children:W.jsx(v,{activeDoc:C,onSwitchDoc:T,configOverride:u,compact:!0,isPreview:!0})})]})},aa=({recFilter:e,onRecFilterChange:t,recitations:n,digitsMode:r,onUpdateStatus:B,onOpenSync:a,onRequestDelete:o})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsx(en,{ariaLabel:`تصفية التلاوات`,value:e,onChange:t,options:[{value:`all`,label:`الكل`},{value:`published`,label:`منشورة`},{value:`needs_review`,label:`مراجعة`},{value:`draft`,label:`مسودة`}]}),n.length===0?W.jsx(E,{title:`لا توجد تلاوات في هذا التصنيف`}):W.jsx(m,{title:`التلاوات (${z(n.length,r)})`,children:n.map(e=>W.jsx(h,{title:e.surahName,subtitle:`${z(e.duration,r)} ث · ${z(e.listenCount||0,r)} استماع`,trailing:W.jsxs(`div`,{className:`flex items-center gap-1.5`,children:[W.jsx(rn,{size:`sm`,label:`حالة ${e.surahName}`,ariaLabel:`حالة ${e.surahName}`,value:e.status||`published`,onChange:t=>B(e,t),options:[{value:`published`,label:`منشورة`},{value:`needs_review`,label:`مراجعة`},{value:`draft`,label:`مسودة`}],className:`w-24`}),W.jsx(_,{label:`التزامن`,variant:`surface`,onClick:()=>a(e.id),children:W.jsx(F,{className:`w-4 h-4 text-[var(--primary)]`})}),W.jsx(_,{label:`حذف آمن`,variant:`ghost`,onClick:()=>o(e),className:`text-[var(--danger)]`,children:W.jsx(D,{className:`w-4 h-4`})})]})},e.id))})]}),oa=({orphans:e,loading:t,digitsMode:n,onRefresh:r,onDismiss:B})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex items-center justify-between gap-2`,children:[W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`مسارات التخزين التي حُذفت أو استُبدلت لإزالتها لاحقًا من التخزين السحابي بأمان.`}),W.jsx(_,{label:`تحديث اليتامى`,variant:`surface`,onClick:r,children:W.jsx(j,{className:`w-4 h-4 ${t?`animate-spin`:``}`})})]}),e.length===0?W.jsx(E,{title:`طابور الملفات اليتيمة فارغ`}):W.jsx(m,{title:`الملفات المدرجة للتنظيف`,children:e.map(e=>W.jsx(h,{title:e.storagePath,subtitle:`سورة ${z(e.surahNumber,n)} · ${e.reason===`replaced`?`استبدال`:`حذف`}`,trailing:W.jsx(L,{variant:`secondary`,size:`sm`,onClick:()=>B(e),children:`تمت المعالجة`})},e.id))})]}),sa=({logs:e,loading:t,totalListens:n,digitsMode:r})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(N,{variant:`inset`,padding:`md`,className:`flex flex-wrap items-center justify-between gap-2 text-xs font-semibold`,children:[W.jsxs(`span`,{className:`flex items-center gap-2`,children:[W.jsx(ea,{className:`w-4 h-4 text-[var(--gold)]`}),W.jsx(`span`,{children:`سجل الإجراءات الإدارية والرقابية`})]}),W.jsxs(`span`,{className:`text-[var(--primary)]`,children:[`إجمالي الاستماع: `,z(n,r)]})]}),t?W.jsxs(`div`,{className:`py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]`,children:[W.jsx(dt,{className:`w-4 h-4 animate-spin`}),W.jsx(`span`,{children:`جاري جلب السجل...`})]}):e.length===0?W.jsx(E,{title:`لا توجد عمليات مسجلة في السجل حتى الآن`}):W.jsx(m,{title:`أحدث العمليات`,children:e.map(e=>W.jsx(h,{title:e.summary,subtitle:`${e.action} · ${e.target}`,trailing:W.jsx(`span`,{className:`text-xs text-[var(--ink-2)]`,children:new Date(e.timestamp).toLocaleDateString(`ar-EG`)})},e.id))})]}),ca=({currentUser:e,users:t,roleDocsMap:n,userSearch:r,onUserSearchChange:B,loadingUsers:a,usersError:o,copiedRules:s,sendingVerify:M,refreshingVerify:I,updatingRoleUid:u,roleActionError:d,digitsMode:T,onCopyRules:V,onCopyText:P,onResendVerify:w,onRefreshVerify:v,onLoadUsers:y,onToggleRole:b,onRequestDeleteUser:x,verifyEmailTemplateHtml:S,resetPasswordTemplateHtml:f})=>W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(N,{variant:`inset`,padding:`md`,className:`space-y-3 text-xs text-[var(--ink-2)] leading-relaxed`,children:[W.jsxs(`p`,{children:[`يمكنك ترقية أي مستخدم مسجّل إلى صلاحية `,W.jsx(`strong`,{children:`القارئ`}),` (الاستوديو) أو إعادته إلى `,W.jsx(`strong`,{children:`مستمع`}),` مباشرة من هنا. لحفظ التعديلات في السحابة، يجب اعتماد أحدث نسخة من إعدادات الحماية.`]}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-2`,children:[W.jsx(L,{size:`sm`,variant:`secondary`,icon:s?W.jsx(at,{className:`w-3.5 h-3.5`}):W.jsx(C,{className:`w-3.5 h-3.5`}),onClick:V,children:s?`تم النسخ`:`نسخ إعدادات الحماية`}),W.jsx(L,{size:`sm`,variant:`ghost`,icon:W.jsx(C,{className:`w-3.5 h-3.5`}),onClick:()=>P(`فريق دعم تطبيق القارئ فريد حسين`,`تم نسخ اسم المرسل: فريق دعم تطبيق القارئ فريد حسين`),children:`نسخ اسم المرسل`}),W.jsx(L,{size:`sm`,variant:`ghost`,icon:W.jsx(C,{className:`w-3.5 h-3.5`}),onClick:()=>P(S,`تم نسخ كود HTML لقالب التحقق جاهزًا للصق.`,`تعذر النسخ التلقائي — افتح public/email-templates/verify-email.html`),children:`نسخ HTML التحقق`}),W.jsx(L,{size:`sm`,variant:`ghost`,icon:W.jsx(C,{className:`w-3.5 h-3.5`}),onClick:()=>P(f,`تم نسخ قالب البريد الإلكتروني لكلمة المرور بنجاح.`,`تعذر النسخ التلقائي — افتح public/email-templates/reset-password.html`),children:`نسخ HTML كلمة المرور`})]}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-3 pt-1 text-xs`,children:[W.jsx(`a`,{href:`/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/email-templates/verify-email.html`,target:`_blank`,rel:`noopener noreferrer`,className:`text-[var(--primary)] font-semibold underline`,children:`معاينة قالب التحقق HTML`}),W.jsx(`a`,{href:`/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee/email-templates/reset-password.html`,target:`_blank`,rel:`noopener noreferrer`,className:`text-[var(--primary)] font-semibold underline`,children:`معاينة قالب كلمة المرور HTML`})]})]}),e.emailVerified===!1&&W.jsxs(N,{variant:`default`,padding:`sm`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold leading-relaxed space-y-2`,children:[W.jsx(`p`,{children:`بريدك الإلكتروني غير موثّق حاليًا في جلسة الدخول. قواعد الأمان تشترط توثيق البريد (أو الدخول عبر Google) للسماح بالكتابة في السحابة.`}),W.jsxs(`div`,{className:`flex flex-wrap gap-2`,children:[W.jsx(L,{size:`sm`,variant:`secondary`,loading:M,onClick:w,children:`إعادة إرسال رابط التوثيق`}),W.jsx(L,{size:`sm`,variant:`ghost`,loading:I,onClick:v,children:`تحديث حالة التوثيق`})]})]}),d&&W.jsxs(N,{variant:`default`,padding:`md`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs space-y-2 leading-relaxed`,children:[W.jsxs(`p`,{className:`font-semibold`,children:[`تعذر حفظ الصلاحية في السحابة — رمز الخطأ: `,W.jsx(`span`,{dir:`ltr`,children:d.code})]}),W.jsx(`p`,{className:`text-[var(--ink)]`,children:d.detail}),W.jsx(L,{size:`sm`,variant:`secondary`,icon:s?W.jsx(at,{className:`w-3.5 h-3.5`}):W.jsx(C,{className:`w-3.5 h-3.5`}),onClick:V,children:s?`تم النسخ للحافظة`:`نسخ إعدادات الحماية للنشر`})]}),W.jsxs(`div`,{className:`flex items-center gap-2 min-w-0`,children:[W.jsxs(`div`,{className:`relative flex-1 min-w-0`,children:[W.jsx(`input`,{type:`text`,value:r,onChange:e=>B(e.target.value),placeholder:`ابحث بالاسم أو البريد الإلكتروني...`,className:`w-full min-w-0 min-h-[44px] ps-10 pe-4 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm`}),W.jsx(rt,{className:`w-4 h-4 text-[var(--gold)] absolute start-3.5 top-1/2 -translate-y-1/2`})]}),W.jsx(_,{label:`تحديث القائمة`,variant:`surface`,disabled:a,onClick:y,children:W.jsx(j,{className:`w-4 h-4 ${a?`animate-spin`:``}`})})]}),o&&W.jsx(N,{variant:`default`,padding:`sm`,className:`bg-[var(--danger-tint)] border-[var(--danger)] text-[var(--danger)] text-xs font-semibold`,children:o}),a?W.jsxs(`div`,{className:`py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-2)]`,children:[W.jsx(dt,{className:`w-4 h-4 animate-spin`}),W.jsx(`span`,{children:`جاري تحميل المستخدمين...`})]}):t.length===0?W.jsx(E,{title:`لا يوجد مستخدمون مطابقون لبحثك`}):W.jsx(m,{title:`المستخدمون (${z(t.length,T)})`,children:t.map(t=>{let r=(t.email||``).trim().toLowerCase()===sr,B=n[t.uid],a=B||(r?`reader`:t.role||`listener`),o=ei(t.displayName,t.email),s=t.uid===e.uid,M=u===t.uid,I=r?B===`listener`?`${t.email||t.uid} · قارئ مُعطّل بواسطة المالك`:`${t.email||t.uid} · قارئ افتراضي (قابل للتعديل)`:t.email||t.uid;return W.jsx(h,{title:o,subtitle:I,trailing:W.jsxs(`div`,{className:`flex items-center gap-1.5 shrink-0`,children:[W.jsx(`span`,{className:`text-xs font-semibold px-2.5 py-1 rounded-sm bg-[var(--primary-tint)] text-[var(--primary)]`,children:a===`owner`?`مالك`:a===`reader`?`قارئ`:`مستمع`}),a!==`owner`&&!s&&W.jsxs(W.Fragment,{children:[W.jsx(L,{size:`sm`,variant:a===`reader`?`ghost`:`secondary`,loading:M,onClick:()=>b(t,a===`reader`?`listener`:`reader`),children:a===`reader`?`إرجاع لمستمع`:`ترقية لقارئ`}),W.jsx(_,{label:`حذف ${o}`,variant:`ghost`,onClick:()=>x(t),className:`text-[var(--danger)]`,children:W.jsx(D,{className:`w-4 h-4`})})]})]})},t.uid)})})]}),la={react_boundary:`تعطل واجهة`,window_error:`خطأ تشغيل عام`,unhandled_rejection:`عملية غير مكتملة`,audio_engine:`مشغّل التلاوات`,video_player:`مشغّل مِشكاة`,storage_sync:`مزامنة وتخزين`,api:`اتصال الخادم`,manual:`فحص تجريبي`},G={guest:`زائر`,listener:`مستمع`,reader:`قارئ`,owner:`مالك`},K={web:`ويب`,"capacitor-android":`أندرويد`,"capacitor-ios":`آيفون`,tauri:`سطح المكتب`},ua=({reports:e,localCount:t,loading:n,digitsMode:r,busyId:B,sendingTest:a,onRefresh:o,onSendTestAlert:s,onToggleResolved:I,onDeleteReport:d,onClearResolved:T,onCopyReport:V})=>{let[P,w]=U.useState(`open`),[v,y]=U.useState(null),b=e=>r===`arabic`?z(String(e)):String(e),x=U.useMemo(()=>({open:e.filter(e=>e.status!==`resolved`).length,critical:e.filter(e=>e.status!==`resolved`&&e.severity===`critical`).length,resolved:e.filter(e=>e.status===`resolved`).length}),[e]),S=U.useMemo(()=>P===`open`?e.filter(e=>e.status!==`resolved`):P===`critical`?e.filter(e=>e.status!==`resolved`&&e.severity===`critical`):P===`resolved`?e.filter(e=>e.status===`resolved`):e,[e,P]);return W.jsxs(`div`,{className:`space-y-4`,children:[W.jsxs(`div`,{className:`grid grid-cols-3 gap-2.5`,children:[W.jsxs(N,{variant:`elevated`,padding:`md`,className:`text-center space-y-1`,children:[W.jsx(`p`,{className:`text-xs font-medium text-[var(--ink-2)]`,children:`أعطال مفتوحة`}),W.jsx(`p`,{className:`text-2xl font-semibold tabular text-[var(--primary)]`,children:b(x.open)})]}),W.jsxs(N,{variant:`elevated`,padding:`md`,className:`text-center space-y-1`,children:[W.jsx(`p`,{className:`text-xs font-medium text-[var(--ink-2)]`,children:`حرجة وعاجلة`}),W.jsx(`p`,{className:`text-2xl font-semibold tabular text-[var(--danger)]`,children:b(x.critical)})]}),W.jsxs(N,{variant:`elevated`,padding:`md`,className:`text-center space-y-1`,children:[W.jsx(`p`,{className:`text-xs font-medium text-[var(--ink-2)]`,children:`تم إصلاحها`}),W.jsx(`p`,{className:`text-2xl font-semibold tabular text-[var(--ink)]`,children:b(x.resolved)})]})]}),W.jsxs(N,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[W.jsxs(`div`,{className:`space-y-0.5 min-w-0`,children:[W.jsx(`h2`,{className:`font-amiri text-lg font-semibold text-[var(--primary)]`,children:`مركز تنبيهات الأعطال الهامة`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`يُرسَل أي خطأ تشغيل تلقائيًا بعد تنقيحه من البيانات الحساسة، ولا يطّلع عليه غير المالك.`})]}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-2`,children:[W.jsx(L,{variant:`secondary`,size:`sm`,loading:a,icon:W.jsx(ea,{className:`w-4 h-4`}),onClick:s,children:`تنبيه تجريبي`}),W.jsx(L,{variant:`ghost`,size:`sm`,loading:n,icon:W.jsx(j,{className:`w-4 h-4`}),onClick:o,children:`تحديث`})]})]}),W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 pt-1`,children:[W.jsx(en,{ariaLabel:`تصفية تنبيهات الأعطال`,value:P,onChange:w,options:[{value:`open`,label:`مفتوحة (${b(x.open)})`},{value:`critical`,label:`حرجة (${b(x.critical)})`},{value:`resolved`,label:`محلولة (${b(x.resolved)})`},{value:`all`,label:`الكل (${b(e.length)})`}]}),x.resolved>0&&W.jsx(L,{variant:`ghost`,size:`sm`,icon:W.jsx(D,{className:`w-4 h-4`}),onClick:T,children:`مسح المحلولة`})]}),t>0&&W.jsxs(`p`,{className:`text-xs text-[var(--muted)]`,children:[`المحفوظ محليًا على هذا الجهاز: `,b(t),` سجل`]})]}),S.length===0?W.jsx(N,{variant:`inset`,padding:`lg`,children:W.jsx(E,{icon:W.jsx(ct,{className:`w-7 h-7`}),title:P===`open`||P===`critical`?`لا توجد أعطال مفتوحة حاليًا`:`لا توجد سجلات في هذا التصنيف`,description:`النظام يراقب التشغيل لحظيًا وسيصلك تنبيه فوري داخل الديوان عند حدوث أي خطأ.`})}):W.jsx(`div`,{className:`space-y-3`,children:S.map(e=>{let t=e.status===`resolved`,n=e.severity===`critical`&&!t,r=v===e.id,a=B===e.id,o=e.severity===`critical`?`حرج`:e.severity===`high`?`عالي`:`متوسط`,s=new Date(e.createdAt).toLocaleString(`ar-EG`,{month:`short`,day:`numeric`,hour:`2-digit`,minute:`2-digit`});return W.jsxs(N,{variant:`elevated`,padding:`md`,className:`space-y-2.5 border ${n?`border-[var(--danger)]/45`:t?`border-[var(--line)] opacity-85`:`border-[var(--gold)]/35`}`,children:[W.jsx(`div`,{className:`flex flex-wrap items-start justify-between gap-2`,children:W.jsxs(`div`,{className:`flex items-start gap-2.5 min-w-0 flex-1`,children:[W.jsx(`span`,{className:`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 ${t?`bg-[var(--primary-tint)] text-[var(--primary)]`:n?`bg-[var(--danger-tint)] text-[var(--danger)]`:`bg-[var(--surface-2)] text-[var(--ink)]`}`,children:t?W.jsx(at,{className:`w-4 h-4`}):W.jsx(it,{className:`w-4 h-4`})}),W.jsxs(`div`,{className:`min-w-0 flex-1 space-y-1`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs`,children:[W.jsx(`span`,{className:`font-semibold ${t?`text-[var(--primary)]`:n?`text-[var(--danger)]`:`text-[var(--ink)]`}`,children:t?`تم إصلاحه`:o}),W.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),W.jsx(`span`,{className:`text-[var(--ink-2)] font-medium`,children:la[e.source]||e.source}),W.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),W.jsx(`span`,{className:`text-[var(--ink-2)]`,children:G[e.userRole]||e.userRole}),W.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),W.jsx(`span`,{className:`text-[var(--ink-2)]`,children:K[e.platform]||e.platform}),W.jsx(`span`,{className:`text-[var(--muted)]`,children:`•`}),W.jsxs(`span`,{dir:`ltr`,className:`text-[var(--muted)] tabular`,children:[`v`,e.appVersion]})]}),W.jsx(`p`,{className:`text-sm font-medium text-[var(--ink)] leading-relaxed break-words`,children:e.message}),W.jsxs(`div`,{className:`flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted)]`,children:[W.jsx(`span`,{dir:`ltr`,className:`truncate max-w-full`,children:e.route}),W.jsx(`span`,{className:`tabular`,children:s})]})]})]})}),e.stackSnippet&&r&&W.jsx(`pre`,{dir:`ltr`,className:`rounded-sm bg-[var(--surface-2)] border border-[var(--line)] p-3 text-xs text-[var(--ink-2)] overflow-x-auto whitespace-pre-wrap break-all leading-relaxed`,children:e.stackSnippet}),W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--line)]`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center gap-1.5`,children:[W.jsx(L,{variant:t?`ghost`:`primary`,size:`sm`,loading:a,icon:t?W.jsx(O,{className:`w-4 h-4`}):W.jsx(at,{className:`w-4 h-4`}),onClick:()=>I(e),children:t?`إعادة فتح`:`تحديد كمُصلح`}),W.jsx(L,{variant:`secondary`,size:`sm`,icon:W.jsx(C,{className:`w-4 h-4`}),onClick:()=>V(u(e)),children:`نسخ التقرير`}),e.stackSnippet&&W.jsx(L,{variant:`ghost`,size:`sm`,icon:r?W.jsx(M,{className:`w-4 h-4`}):W.jsx(nn,{className:`w-4 h-4`}),onClick:()=>y(r?null:e.id),children:r?`إخفاء التفاصيل`:`التفاصيل التقنية`})]}),W.jsx(L,{variant:`ghost`,size:`sm`,disabled:a,icon:W.jsx(D,{className:`w-4 h-4`}),onClick:()=>d(e),children:`حذف`})]})]},e.id)})})]})},da=[{id:`email`,label:`البريد الإلكتروني`,placeholder:`name@example.com`},{id:`telegram`,label:`تيليجرام`,placeholder:`https://t.me/username`},{id:`whatsapp`,label:`واتساب`,placeholder:`https://wa.me/201...`},{id:`youtube`,label:`يوتيوب`,placeholder:`https://youtube.com/@handle`},{id:`instagram`,label:`إنستغرام`,placeholder:`https://instagram.com/handle`},{id:`x`,label:`إكس (تويتر)`,placeholder:`https://x.com/handle`},{id:`facebook`,label:`فيسبوك`,placeholder:`https://facebook.com/page`},{id:`github`,label:`جيت هب`,placeholder:`https://github.com/username`},{id:`website`,label:`موقع شخصي`,placeholder:`https://example.com`}],q=()=>{var e,t,n,r,s,M,u,C,w,j,v,b,x,S,ne,l,re,ae,rt,it,ct,dt,nn,tr,nr,ir,sr,ii,ai,oi;let si=ut(),k=T(e=>e.user),ci=T(e=>e.setUser),F=T(e=>e.settings),di=a(e=>e.recitations),H=a(e=>e.reciterProfile),ea=a(e=>e.setReciterProfile),na=a(e=>e.makerConfig),la=a(e=>e.setMakerConfig),G=st(e=>e.showToast),K=(k==null?void 0:k.role)===`owner`,[q,eo]=U.useState(`maker`),[J,Y]=U.useState(na),[to,no]=U.useState(!1),[ro,io]=U.useState(!1),[X,ao]=U.useState(`telegram`),[oo,so]=U.useState(``),[co,lo]=U.useState(``),[uo,es]=U.useState(H.name),[ts,ns]=U.useState(H.avatarUrl),[rs,is]=U.useState((e=(t=H.portraitFocalPoint)==null?void 0:t.x)==null?50:e),[as,os]=U.useState((n=(r=H.portraitFocalPoint)==null?void 0:r.y)==null?20:n),[ss,cs]=U.useState(!1),[ls,us]=U.useState([]),[ds,ec]=U.useState({}),[tc,nc]=U.useState(null),[rc,ic]=U.useState(null),[ac,oc]=U.useState(!1),[sc,cc]=U.useState(!1),[lc,uc]=U.useState(null),[dc,el]=U.useState(``),[Z,tl]=U.useState(null),[nl,rl]=U.useState(!1),[il,al]=U.useState(!1),[ol,sl]=U.useState(!1),[cl,ll]=U.useState(`all`),[Q,ul]=U.useState(null),[dl,eu]=U.useState(!1),[tu,nu]=U.useState([]),[ru,iu]=U.useState(!1),[au,ou]=U.useState([]),[su,cu]=U.useState(!1),[lu,uu]=U.useState([]),[du,$]=U.useState(!1),[ed,td]=U.useState(null),[nd,rd]=U.useState(!1),[id,ad]=U.useState(()=>d().length);U.useEffect(()=>{Y(na)},[na]),U.useEffect(()=>{var e,t,n,r;es(H.name),ns(H.avatarUrl),is((e=(t=H.portraitFocalPoint)==null?void 0:t.x)==null?50:e),os((n=(r=H.portraitFocalPoint)==null?void 0:r.y)==null?20:n)},[H]);let od=U.useCallback(()=>{cc(!0),uc(null),Promise.all([de(et(nt(ar,`users`),tt(200))),de(et(nt(ar,`roles`),tt(200))).catch(()=>null)]).then(([e,t])=>{let n=e.docs.map(e=>({...e.data(),uid:e.data().uid||e.id}));if(us(n),t){let e={};t.docs.forEach(t=>{var n;let r=(n=t.data())==null?void 0:n.role;(r===`owner`||r===`reader`||r===`listener`)&&(e[t.id]=r)}),ec(e)}}).catch(e=>{let t=(e==null?void 0:e.code)||`unknown`;uc(`تعذر جلب قائمة المستخدمين (${t}). تحقق من إعدادات الحماية وصلاحية حساب المالك.`)}).finally(()=>cc(!1))},[]),sd=U.useCallback(()=>{iu(!0),g(50).then(nu).finally(()=>iu(!1))},[]);U.useEffect(()=>{K&&(q===`users`&&ls.length===0&&!lc&&od(),q===`orphans`&&sd(),q===`audit`&&(cu(!0),dr(40).then(ou).finally(()=>cu(!1))))},[K,q,ls.length,lc,od,sd]),U.useEffect(()=>{if(K)return $(!0),ad(d().length),B(e=>{uu(e),$(!1)},()=>{$(!1)})},[K]);let cd=U.useMemo(()=>lu.filter(e=>e.status!==`resolved`).length,[lu]),ld=()=>{ad(d().length),$(!0),window.setTimeout(()=>$(!1),350)},ud=async()=>{rd(!0);try{await ce({source:`manual`,severity:`medium`,error:Error(`تنبيه تجريبي من الديوان للتحقق من وصول إشعارات الأعطال للمالك بنجاح.`),userRole:`owner`,route:`/owner`,skipIgnoreCheck:!0,bypassRateLimit:!0})?(ad(d().length),G(`تم إرسال التنبيه التجريبي إلى مركز تنبيهات المالك.`,`success`)):G(`تعذّر إرسال التنبيه التجريبي حاليًا.`,`warning`)}finally{rd(!1)}},dd=async e=>{if(!(k!=null&&k.uid))return;let t=e.status===`resolved`?`open`:`resolved`;td(e.id);try{await V(e.id,t,k.uid),G(t===`resolved`?`تم تحديد العطل كمُصلح.`:`تمت إعادة فتح التنبيه.`,`success`)}catch(e){G(`تعذّر تحديث حالة التنبيه حاليًا.`,`danger`)}finally{td(null)}},ef=async e=>{td(e.id);try{await I(e.id),G(`تم حذف سجل العطل.`,`success`)}catch(e){G(`تعذّر حذف سجل العطل حاليًا.`,`danger`)}finally{td(null)}},tf=async()=>{let e=lu.filter(e=>e.status===`resolved`);if(e.length!==0)try{await Promise.all(e.map(e=>I(e.id))),G(`تم مسح التنبيهات المُصلحة.`,`success`)}catch(e){G(`تعذّر مسح بعض التنبيهات المُصلحة.`,`warning`)}},nf=U.useMemo(()=>di.reduce((e,t)=>e+(t.listenCount||0),0),[di]),rf=U.useMemo(()=>ls.filter(e=>(e.displayName||``).toLowerCase().includes(dc.toLowerCase())||(e.email||``).toLowerCase().includes(dc.toLowerCase())),[ls,dc]),af=U.useMemo(()=>di.filter(e=>cl===`all`||(e.status||`published`)===cl),[di,cl]);if(!K||!k)return W.jsxs(`div`,{className:`min-h-dvh flex flex-col`,children:[W.jsx(tn,{title:`الديوان (لوحة المالك)`,backTo:`/more`}),W.jsx(`div`,{className:`max-w-lg mx-auto px-4 py-12 w-full`,children:W.jsx(E,{icon:W.jsx(P,{className:`w-7 h-7 text-[var(--danger)]`}),title:`لوحة «الديوان» حصرية لمالك المشروع`,description:`هذه اللوحة مخصّصة لحساب مالك المشروع فقط.`,actionLabel:`العودة للمزيد`,onAction:()=>si(`/more`)})})]});let of=()=>{var e;let t=co.trim();if(!t)return;if(X===`email`&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)){G(`يرجى إدخال بريد إلكتروني صحيح.`,`warning`);return}if(X!==`email`&&!/^https?:\/\/.+/i.test(t)){G(`يرجى إدخال رابط يبدأ بـ https:// أو http://`,`warning`);return}let n=((e=da.find(e=>e.id===X))==null?void 0:e.label)||X,r={id:`ch-${Date.now()}`,platform:X,label:oo.trim()||n,value:t,visible:!0,order:J.channels.length};Y(e=>({...e,channels:[...e.channels,r]})),so(``),lo(``)},sf=(e,t)=>{let n=e+t;if(n<0||n>=J.channels.length)return;let r=[...J.channels];[r[e],r[n]]=[r[n],r[e]],Y(e=>({...e,channels:r.map((e,t)=>({...e,order:t}))}))},cf=async()=>{no(!0);let e=er({...J,updatedAt:Date.now()});la(e),rr(e);try{await ln(e,k.uid),G(`تم حفظ الإهداء وأزمنة الافتتاحية وبطاقة الصانع في السحابة بنجاح.`,`success`)}catch(e){G(`تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.`,`warning`)}finally{no(!1)}},lf=e=>e===`permission-denied`?`إعدادات الحماية الحالية لا تسمح بتعديل الصلاحيات. تأكد من تحديث إعدادات الحماية ونشرها ثم أعد المحاولة.`:e===`unauthenticated`?`انتهت جلسة تسجيل الدخول. سجّل الخروج ثم ادخل بحساب المالك مرة أخرى.`:e===`unavailable`?`تعذر الاتصال بخوادم السحابة حاليًا. تحقق من الإنترنت ثم أعد المحاولة.`:e===`failed-precondition`?`إعداد قاعدة البيانات غير مكتمل أو يرفض الطلب حاليًا.`:`السحابة رفضت حفظ تعديل الصلاحية. انسخ إعدادات الحماية المحدّثة ونفّذها ثم أعد المحاولة.`,uf=async()=>{try{await navigator.clipboard.writeText(ta),oc(!0),G(`تم نسخ إعدادات الحماية المحدّثة للحافظة.`,`success`),window.setTimeout(()=>oc(!1),2600)}catch(e){G(`تعذر النسخ التلقائي — يرجى المحاولة يدويًا.`,`warning`)}},df=async(e,t)=>{nc(e.uid),ic(null);let n=ei(e.displayName,e.email);try{await ti({targetUid:e.uid,targetEmail:e.email,targetName:n,nextRole:t,actorUid:k.uid}),ec(n=>({...n,[e.uid]:t})),us(n=>n.map(n=>n.uid===e.uid?{...n,role:t}:n)),G(t===`reader`?`تمت ترقية ${n} إلى لوحة القارئ بنجاح.`:`تمت إعادة ${n} إلى صلاحية مستمع.`,`success`)}catch(e){let t=(e==null?void 0:e.code)||`unknown`,n=lf(t);ic({code:t,detail:n}),G(`السحابة رفضت الترقية (${t}).`,`warning`)}finally{nc(null)}},ep=async()=>{if(!Z||!k)return;rl(!0),ic(null);let e=ei(Z.displayName,Z.email);try{await ur({targetUid:Z.uid,targetEmail:Z.email,targetName:e,actorUid:k.uid}),us(e=>e.filter(e=>e.uid!==Z.uid)),ec(e=>{let t={...e};return(Z.email||``).trim().toLowerCase()===`fareedhosiensinger@gmail.com`?t[Z.uid]=`listener`:delete t[Z.uid],t}),tl(null),G(`تمت إزالة ${e} من التطبيق وإلغاء صلاحياته بنجاح.`,`success`)}catch(e){let t=(e==null?void 0:e.code)||`unknown`,n=lf(t);ic({code:t,detail:n}),G(`تعذر حذف المستخدم من السحابة (${t}).`,`warning`)}finally{rl(!1)}},tp=async()=>{al(!0);try{await dn(),G(`تم إرسال رابط التوثيق إلى بريدك الإلكتروني.`,`success`)}catch(e){G(`تعذر إرسال رابط التوثيق حاليًا، يرجى المحاولة بعد دقيقة.`,`warning`)}finally{al(!1)}},np=async()=>{sl(!0);try{let e=await cn();e&&(ci(e),G(e.emailVerified?`تم التحقق من توثيق البريد الإلكتروني بنجاح.`:`البريد لم يُوثّق بعد؛ افتح الرابط المرسل في بريدك ثم أعد التحديث.`,e.emailVerified?`success`:`info`))}catch(e){G(`تعذر تحديث حالة الحساب حاليًا.`,`warning`)}finally{sl(!1)}},rp=async()=>{cs(!0);let e=or({...H,name:uo.trim()||H.name,avatarUrl:ts||H.avatarUrl,portraitFocalPoint:{x:rs,y:as}});ea(e),cr(e),o(e.avatarUrl,e.name);try{await un(e,k.uid),G(`تم حفظ صورة القارئ وتحديث الأيقونة الحية بنجاح.`,`success`)}catch(e){G(`تم الحفظ محليًا على جهازك، لكن السحابة رفضت الكتابة — راجع إعدادات الحماية وصلاحية حساب المالك.`,`warning`)}finally{cs(!1)}},ip=()=>{Y(e=>({...e,dedicationEnabled:!0,dedicationText:R.dedicationText,dedicationSubtext:R.dedicationSubtext,dedicationDurationMs:R.dedicationDurationMs,dedicationSubtextDurationMs:R.dedicationSubtextDurationMs,dedicationSubtextHoldMs:R.dedicationSubtextHoldMs,penWriteDurationMs:R.penWriteDurationMs,makerHoldDurationMs:R.makerHoldDurationMs,makerSlideDurationMs:R.makerSlideDurationMs,reciterDurationMs:R.reciterDurationMs}))},ap=!!(J.dedicationSubtext||``).trim(),op=(((J.dedicationEnabled!==!1&&(J.dedicationText||``).trim()?Math.round(((s=J.dedicationDurationMs)==null?3600:s)*(ap?.88:1))+(ap?220+((M=J.dedicationSubtextDurationMs)==null?6400:M)+((u=J.dedicationSubtextHoldMs)==null?1400:u):750)+650:0)+((C=J.penWriteDurationMs)==null?4600:C)+160+((w=J.makerHoldDurationMs)==null?700:w)+((j=J.makerSlideDurationMs)==null?1350:j)+((v=J.reciterDurationMs)==null?4400:v))/1e3).toFixed(1),sp=((b=J.dedicationSubtextDurationMs)==null?6400:b)/1e3,cp=sp>=8?`هادئة جدًا ومتأنية`:sp>=5?`متوازنة ومريحة للقراءة`:`سريعة`;return W.jsxs(`div`,{className:`min-h-dvh flex flex-col w-full max-w-full overflow-x-clip`,children:[W.jsx(tn,{title:`الديوان (لوحة المالك)`,backTo:`/more`}),W.jsxs(`div`,{className:`max-w-5xl w-full min-w-0 mx-auto px-4 py-4 space-y-5 overflow-x-clip`,children:[W.jsx(en,{fullWidth:!0,ariaLabel:`أقسام الديوان`,value:q,onChange:eo,options:[{value:`maker`,label:`التوقيع`},{value:`errors`,label:cd>0?`التنبيهات (${F.digitsMode===`arabic`?z(String(cd)):cd})`:`التنبيهات`},{value:`legal`,label:`الخصوصية والشروط`},{value:`users`,label:`الأدوار`},{value:`recitations`,label:`التلاوات`},{value:`content`,label:`مِشكاة والأذكار`},{value:`adhan`,label:`الأذان`},{value:`orphans`,label:`اليتامى`},{value:`audit`,label:`التدقيق`}]}),q===`errors`&&W.jsx(ua,{reports:lu,localCount:id,loading:du,digitsMode:F.digitsMode,busyId:ed,sendingTest:nd,onRefresh:ld,onSendTestAlert:ud,onToggleResolved:dd,onDeleteReport:ef,onClearResolved:tf,onCopyReport:async e=>{try{await navigator.clipboard.writeText(e),G(`تم نسخ تقرير العطل الكامل.`,`success`)}catch(e){G(`تعذّر النسخ التلقائي على هذا المتصفح.`,`warning`)}}}),q===`legal`&&(k==null?void 0:k.uid)&&W.jsx(ia,{actorUid:k.uid}),q===`content`&&W.jsx(ri,{}),q===`adhan`&&W.jsx(ra,{}),q===`maker`&&W.jsxs(`div`,{className:`grid grid-cols-1 lg:grid-cols-12 gap-4 items-start`,children:[W.jsxs(N,{variant:`elevated`,padding:`lg`,className:`lg:col-span-7 space-y-4`,children:[W.jsx(`h2`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`هوية الصانع وقنوات التواصل الرسمية`}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`التوقيع الرسمي`}),W.jsx(`input`,{type:`text`,value:J.makerTitle,onChange:e=>Y(t=>({...t,makerTitle:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم صاحب المشروع`}),W.jsx(`input`,{type:`text`,value:J.makerName,onChange:e=>Y(t=>({...t,makerName:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]})]}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-3`,children:[W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`العنوان الفرعي بالافتتاحية`}),W.jsx(`input`,{type:`text`,value:J.introCreditSubtext||``,onChange:e=>Y(t=>({...t,introCreditSubtext:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`نص الحقوق`}),W.jsx(`input`,{type:`text`,value:J.copyrightText,onChange:e=>Y(t=>({...t,copyrightText:e.target.value})),className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]})]}),W.jsxs(N,{variant:`inset`,padding:`md`,className:`space-y-3 border-[color-mix(in_srgb,var(--gold)_38%,var(--line))]`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[W.jsxs(`div`,{children:[W.jsx(`div`,{className:`text-sm font-semibold text-[var(--primary)]`,children:`خط قراءة المصحف المعتمد`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`صلاحية حصرية للمالك لتوحيد خط قراءة المصحف لدى جميع المستخدمين (يبقى التحكم في الحجم للمستخدم).`})]}),W.jsx(`span`,{className:`text-xs font-semibold text-[var(--gold)]`,children:oe(J.readingFontFamily||`amiri_quran`).label})]}),W.jsx(`div`,{className:`grid grid-cols-2 sm:grid-cols-3 gap-2`,children:ie.map(e=>{let t=(J.readingFontFamily||`amiri_quran`)===e.id;return W.jsxs(`button`,{type:`button`,onClick:()=>Y(t=>({...t,readingFontFamily:e.id})),className:`p-2.5 rounded-md border text-start transition-colors cursor-pointer space-y-1 ${t?`bg-[var(--primary-tint)] border-[var(--primary)] shadow-xs`:`bg-[var(--surface)] border-[var(--line)] hover:border-[var(--line-strong)]`}`,children:[W.jsxs(`div`,{className:`flex items-center justify-between gap-1.5`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink)] truncate`,children:e.label}),t&&W.jsx(at,{className:`w-3.5 h-3.5 text-[var(--primary)] shrink-0`})]}),W.jsx(`p`,{className:`text-sm text-[var(--ink-2)] truncate`,style:{fontFamily:e.cssFamily},children:`بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ`})]},e.id)})}),W.jsx(`div`,{className:`rounded-md border border-[color-mix(in_srgb,var(--gold)_32%,var(--line))] bg-[var(--surface)] px-4 py-3 text-center`,children:W.jsx(`p`,{className:`text-xl text-[var(--ink)] leading-[2.2]`,style:{fontFamily:oe(J.readingFontFamily||`amiri_quran`).cssFamily},children:`إِنَّآ أَعۡطَيۡنَٰكَ ٱلۡكَوۡثَرَ ﴿١﴾ فَصَلِّ لِرَبِّكَ وَٱنۡحَرۡ ﴿٢﴾`})})]}),W.jsxs(N,{variant:`inset`,padding:`md`,className:`space-y-4`,children:[W.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[W.jsxs(`div`,{children:[W.jsx(`div`,{className:`text-sm font-semibold text-[var(--primary)]`,children:`الإهداء ومشهد الافتتاحية`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`يظهر الإهداء أولًا بالمنتصف، ثم يُكتب التوقيع بالقلم بالمنتصف وينزلق للأسفل ليظهر القارئ وصورته.`})]}),W.jsxs(`span`,{className:`text-xs font-semibold text-[var(--gold)] tabular-nums`,children:[`المجموع: `,z(op,F.digitsMode),` ث`]})]}),W.jsxs(`div`,{className:`flex items-center justify-between gap-3 py-1`,children:[W.jsxs(`div`,{className:`min-w-0`,children:[W.jsx(`div`,{className:`text-xs font-semibold text-[var(--ink)]`,children:`إظهار عبارة الإهداء قبل الافتتاحية`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`تُعرض منفردة في منتصف الشاشة قبل اسم الصانع والقارئ.`})]}),W.jsx(lt,{checked:J.dedicationEnabled!==!1,onChange:e=>Y(t=>({...t,dedicationEnabled:e})),ariaLabel:`إظهار عبارة الإهداء قبل الافتتاحية`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`نص الإهداء (بمنتصف الصفحة)`}),W.jsx(`input`,{type:`text`,value:(x=J.dedicationText)==null?``:x,onChange:e=>Y(t=>({...t,dedicationText:e.target.value})),placeholder:`على روح خال القارئ`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`النص الفرعي / الدعاء أسفل الإهداء`}),W.jsx(`textarea`,{rows:3,value:(S=J.dedicationSubtext)==null?``:S,onChange:e=>Y(t=>({...t,dedicationSubtext:e.target.value})),placeholder:`اكتب الدعاء أو النص الفرعي (تُكتب كل جملة على حدة بتتابع هادئ)...`,className:`w-full p-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-sm leading-relaxed`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] mt-1`,children:`يُقسَّم النص تلقائيًا عند الفواصل العربية (،) أو السطر الجديد ليُكتب جملةً تلو الأخرى من اليمين إلى اليسار.`})]}),W.jsxs(`div`,{className:`space-y-3 pt-1`,children:[W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن كتابة الإهداء الرئيسي`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[z((((ne=J.dedicationDurationMs)==null?3600:ne)/1e3).toFixed(1),F.digitsMode),` `,`ث`]})]}),W.jsx(c,{ariaLabel:`زمن كتابة الإهداء الرئيسي`,min:1,max:12,step:.1,value:((l=J.dedicationDurationMs)==null?3600:l)/1e3,onChange:e=>Y(t=>({...t,dedicationDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن وسرعة كتابة النص الفرعي (الدعاء)`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[z(sp.toFixed(1),F.digitsMode),` ث ·`,` `,cp]})]}),W.jsx(c,{ariaLabel:`زمن وسرعة كتابة النص الفرعي`,min:1.5,max:16,step:.2,value:sp,onChange:e=>Y(t=>({...t,dedicationSubtextDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`وقفة قراءة الدعاء قبل الانتقال للتوقيع`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[z((((re=J.dedicationSubtextHoldMs)==null?1400:re)/1e3).toFixed(1),F.digitsMode),` `,`ث`]})]}),W.jsx(c,{ariaLabel:`وقفة قراءة الدعاء`,min:.5,max:6,step:.1,value:((ae=J.dedicationSubtextHoldMs)==null?1400:ae)/1e3,onChange:e=>Y(t=>({...t,dedicationSubtextHoldMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن كتابة «بقلم إسلام رمضان» بالريشة`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[z((((rt=J.penWriteDurationMs)==null?4600:rt)/1e3).toFixed(1),F.digitsMode),` `,`ث`]})]}),W.jsx(c,{ariaLabel:`زمن كتابة الاسم بالريشة`,min:1,max:10,step:.1,value:((it=J.penWriteDurationMs)==null?4600:it)/1e3,onChange:e=>Y(t=>({...t,penWriteDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`وقفة قصيرة بالمنتصف بعد اكتمال الكتابة`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[z((((ct=J.makerHoldDurationMs)==null?700:ct)/1e3).toFixed(1),F.digitsMode),` `,`ث`]})]}),W.jsx(c,{ariaLabel:`وقفة قصيرة بعد اكتمال الكتابة`,min:.3,max:5,step:.1,value:((dt=J.makerHoldDurationMs)==null?700:dt)/1e3,onChange:e=>Y(t=>({...t,makerHoldDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن سحب التوقيع للأسفل`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[z((((nn=J.makerSlideDurationMs)==null?1350:nn)/1e3).toFixed(1),F.digitsMode),` `,`ث`]})]}),W.jsx(c,{ariaLabel:`زمن سحب التوقيع للأسفل`,min:.5,max:3,step:.1,value:((tr=J.makerSlideDurationMs)==null?1350:tr)/1e3,onChange:e=>Y(t=>({...t,makerSlideDurationMs:Math.round(e*1e3)}))})]}),W.jsxs(`div`,{className:`space-y-1`,children:[W.jsxs(`div`,{className:`flex items-center justify-between text-xs`,children:[W.jsx(`span`,{className:`font-semibold text-[var(--ink)]`,children:`زمن تفتّح صورة القارئ وكتابة اسمه`}),W.jsxs(`span`,{className:`font-semibold text-[var(--primary)] tabular-nums`,children:[z((((nr=J.reciterDurationMs)==null?4400:nr)/1e3).toFixed(1),F.digitsMode),` `,`ث`]})]}),W.jsx(c,{ariaLabel:`زمن تفتّح صورة القارئ وكتابة اسمه`,min:1.8,max:10,step:.1,value:((ir=J.reciterDurationMs)==null?4400:ir)/1e3,onChange:e=>Y(t=>({...t,reciterDurationMs:Math.round(e*1e3)}))})]})]}),W.jsxs(`div`,{className:`flex flex-wrap gap-2 pt-2`,children:[W.jsx(L,{variant:`secondary`,size:`sm`,icon:W.jsx(se,{className:`w-4 h-4`}),onClick:()=>io(!0),children:`معاينة الافتتاحية كاملة`}),W.jsx(L,{variant:`ghost`,size:`sm`,icon:W.jsx(O,{className:`w-4 h-4`}),onClick:ip,children:`استعادة الافتراضي`})]})]}),W.jsxs(N,{variant:`inset`,padding:`md`,className:`space-y-3`,children:[W.jsx(`div`,{className:`text-xs font-semibold text-[var(--primary)]`,children:`إضافة قناة تواصل`}),W.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-3 gap-2`,children:[W.jsx(rn,{label:`منصة التواصل`,ariaLabel:`منصة التواصل`,value:X,onChange:e=>ao(e),options:da.map(e=>({value:e.id,label:e.label})),className:`bg-[var(--surface)]`}),W.jsx(`input`,{type:`text`,value:oo,onChange:e=>so(e.target.value),placeholder:`الاسم الظاهر`,className:`min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs`}),W.jsx(`input`,{type:`text`,value:co,onChange:e=>lo(e.target.value),placeholder:(sr=da.find(e=>e.id===X))==null?void 0:sr.placeholder,dir:`ltr`,className:`min-h-[44px] px-3 rounded-sm bg-[var(--surface)] border border-[var(--line)] text-xs`})]}),W.jsx(L,{variant:`secondary`,size:`sm`,icon:W.jsx(ot,{className:`w-4 h-4`}),onClick:of,children:`إضافة القناة`})]}),J.channels.length>0&&W.jsx(m,{title:`القنوات المضافة`,children:J.channels.map((e,t)=>W.jsx(h,{title:e.label,subtitle:e.value,trailing:W.jsxs(`div`,{className:`flex items-center gap-1`,children:[W.jsx(_,{label:`لأعلى`,variant:`ghost`,onClick:()=>sf(t,-1),children:W.jsx(ui,{className:`w-4 h-4`})}),W.jsx(_,{label:`لأسفل`,variant:`ghost`,onClick:()=>sf(t,1),children:W.jsx(li,{className:`w-4 h-4`})}),W.jsx(_,{label:e.visible?`إخفاء`:`إظهار`,variant:`ghost`,onClick:()=>Y(t=>({...t,channels:t.channels.map(t=>t.id===e.id?{...t,visible:!t.visible}:t)})),children:e.visible?W.jsx(on,{className:`w-4 h-4 text-[var(--success)]`}):W.jsx(sn,{className:`w-4 h-4`})}),W.jsx(_,{label:`حذف القناة`,variant:`ghost`,onClick:()=>Y(t=>({...t,channels:t.channels.filter(t=>t.id!==e.id)})),className:`text-[var(--danger)]`,children:W.jsx(D,{className:`w-4 h-4`})})]})},e.id))}),W.jsxs(N,{variant:`inset`,padding:`md`,className:`space-y-3.5`,children:[W.jsxs(`div`,{className:`flex items-start justify-between gap-3`,children:[W.jsxs(`div`,{className:`flex items-center gap-2.5 min-w-0`,children:[W.jsx(`span`,{className:`w-9 h-9 rounded-md bg-gradient-to-b from-[#F4D98D] to-[#B78926] text-[#1A1305] flex items-center justify-center shrink-0 shadow-[0_3px_0_#7F5C13,inset_0_1px_0_rgba(255,255,255,0.6)]`,children:W.jsx(i,{className:`w-4 h-4`,strokeWidth:2.3})}),W.jsxs(`div`,{className:`min-w-0`,children:[W.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:`زر مشاركة التطبيق`}),W.jsx(`div`,{className:`text-xs text-[var(--ink-2)]`,children:`يتحكم في الزر الظاهر للجميع في الرئيسية وصفحة المزيد لإرسال رابط التنزيل`})]})]}),W.jsx(lt,{checked:J.shareEnabled!==!1,onChange:e=>Y(t=>({...t,shareEnabled:e})),ariaLabel:`إظهار زر مشاركة التطبيق`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`نص زر المشاركة`}),W.jsx(`input`,{value:(ii=J.shareButtonLabel)==null?`انشر الأجر`:ii,onChange:e=>Y(t=>({...t,shareButtonLabel:e.target.value})),placeholder:`انشر الأجر`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-sm font-semibold`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`رابط صفحة تنزيل التطبيق`}),W.jsx(`input`,{dir:`ltr`,type:`url`,value:(ai=J.shareUrl)==null?`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`:ai,onChange:e=>Y(t=>({...t,shareUrl:e.target.value})),placeholder:`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`,className:`w-full min-h-[42px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs font-mono text-start`})]}),W.jsxs(`label`,{className:`block space-y-1`,children:[W.jsx(`span`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`رسالة المشاركة المرافقة للرابط`}),W.jsx(`textarea`,{rows:2,value:(oi=J.shareMessage)==null?`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`:oi,onChange:e=>Y(t=>({...t,shareMessage:e.target.value})),placeholder:`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`,className:`w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--line)] text-xs leading-relaxed resize-y`})]}),W.jsxs(`div`,{className:`flex flex-wrap gap-2`,children:[W.jsxs(`button`,{type:`button`,onClick:async()=>{let e=A(J),t=await te(J);t===`copied`?G(`تم نسخ رابط المشاركة (${e.url})`,`success`):t===`shared`?G(`تم فتح نافذة المشاركة بنجاح`,`success`):t===`failed`&&G(`تعذرت المشاركة، تحقق من الرابط`,`warning`)},className:`btn-3d-gold min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`,children:[W.jsx(i,{className:`w-3.5 h-3.5`}),W.jsx(`span`,{children:`تجربة المشاركة الآن`})]}),W.jsxs(`button`,{type:`button`,onClick:()=>Y(e=>({...e,shareEnabled:!0,shareButtonLabel:`انشر الأجر`,shareUrl:`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`,shareMessage:`استمع إلى تلاوات خاشعة بصوت القارئ فريد حسين مع المصحف الكامل ومواقيت الصلاة والأذان — حمّل التطبيق مجانًا لجميع الأجهزة (أندرويد · آيفون · ويندوز · ماك · لينكس):`})),className:`btn-3d-secondary min-h-[40px] px-3.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`,children:[W.jsx(O,{className:`w-3.5 h-3.5`}),W.jsx(`span`,{children:`استعادة الرابط الرسمي`})]})]})]}),W.jsx(L,{variant:`primary`,fullWidth:!0,loading:to,onClick:cf,children:`حفظ ونشر بطاقة الصانع`})]}),W.jsxs(`div`,{className:`lg:col-span-5 space-y-4`,children:[W.jsxs(N,{variant:`default`,padding:`lg`,className:`text-center space-y-3`,children:[W.jsx(`div`,{className:`text-xs font-semibold text-[var(--ink-2)]`,children:`معاينة التوقيع`}),W.jsx(p,{size:`md`,label:J.makerTitle||`بقلم إسلام رمضان`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:J.introCreditSubtext}),W.jsx(`div`,{className:`flex flex-wrap justify-center gap-2`,children:J.channels.filter(e=>e.visible).map(e=>W.jsx(`span`,{className:`px-3 py-1 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold`,children:e.label},e.id))}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] pt-2 border-t border-[var(--line)]`,children:J.copyrightText})]}),W.jsxs(N,{variant:`elevated`,padding:`lg`,className:`space-y-4`,children:[W.jsxs(`div`,{children:[W.jsx(`h3`,{className:`font-amiri text-lg font-bold text-[var(--primary)]`,children:`تغيير صورة القارئ واسمه`}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:`تُحدَّث صورة القارئ فورًا داخل التطبيق وأيقونة المتصفح وشاشة القفل دون إعادة تثبيت. أما أيقونة الشاشة الرئيسية المثبّتة على الهاتف فيمنع أندرويد وآيفون استبدالها بصورة خارجية عن بُعد، وتُحدَّث مع إصدار APK الجديد الذي يُثبَّت الآن فوق النسخة السابقة كتحديث مباشر.`})]}),W.jsxs(`div`,{children:[W.jsx(`label`,{className:`block text-xs font-semibold text-[var(--ink-2)] mb-1`,children:`اسم القارئ الظاهر`}),W.jsx(`input`,{type:`text`,value:uo,onChange:e=>es(e.target.value),placeholder:`القارئ فريد حسين`,className:`w-full min-h-[44px] px-3 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-sm`})]}),W.jsx(ni,{avatarUrl:ts,altName:uo,focalX:rs,focalY:as,onAvatarChange:ns,onFocalXChange:is,onFocalYChange:os}),W.jsx(L,{variant:`primary`,fullWidth:!0,loading:ss,onClick:rp,children:`حفظ صورة القارئ واسمه`})]})]})]}),q===`users`&&W.jsx(ca,{currentUser:k,users:rf,roleDocsMap:ds,userSearch:dc,onUserSearchChange:el,loadingUsers:sc,usersError:lc,copiedRules:ac,sendingVerify:il,refreshingVerify:ol,updatingRoleUid:tc,roleActionError:rc,digitsMode:F.digitsMode,onCopyRules:uf,onCopyText:async(e,t,n)=>{try{await navigator.clipboard.writeText(e),G(t,`success`)}catch(t){G(n||e,n?`warning`:`info`)}},onResendVerify:tp,onRefreshVerify:np,onLoadUsers:od,onToggleRole:df,onRequestDeleteUser:tl,verifyEmailTemplateHtml:`<!DOCTYPE html>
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
`}),q===`recitations`&&W.jsx(aa,{recFilter:cl,onRecFilterChange:ll,recitations:af,digitsMode:F.digitsMode,onUpdateStatus:async(e,t)=>{try{await ue(le(ar,`recitations`,e.id),{status:t,updatedAt:Date.now()}),await lr({actorUid:k.uid,action:`UPDATE_RECITATION_STATUS`,target:`recitations/${e.id}`,summary:`تغيير حالة ${e.surahName} إلى ${t}`}),G(`تم تحديث حالة ${e.surahName}.`,`success`)}catch(e){G(`تعذر تغيير حالة التلاوة.`,`danger`)}},onOpenSync:e=>si(`/studio/sync/${e}`),onRequestDelete:ul}),q===`orphans`&&W.jsx(oa,{orphans:tu,loading:ru,digitsMode:F.digitsMode,onRefresh:sd,onDismiss:async e=>{try{await ee(e.id),nu(t=>t.filter(t=>t.id!==e.id)),G(`تمت إزالة السجل من طابور اليتامى.`,`success`)}catch(e){G(`تعذر إزالة السجل.`,`danger`)}}}),q===`audit`&&W.jsx(sa,{logs:au,loading:su,totalListens:nf,digitsMode:F.digitsMode})]}),W.jsx(an,{open:!!Q,onClose:()=>ul(null),title:`تأكيد حذف التلاوة`,footer:W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(L,{variant:`secondary`,onClick:()=>ul(null),children:`إلغاء`}),W.jsx(L,{variant:`danger`,loading:dl,onClick:async()=>{if(Q){eu(!0);try{await y({recitation:Q,actorUid:k.uid}),G(`تم حذف ${Q.surahName} وإدراج ملفها في طابور اليتامى.`,`info`),ul(null)}catch(e){G(`تعذر حذف التلاوة.`,`danger`)}finally{eu(!1)}}},children:`حذف نهائي`})]}),children:W.jsxs(`p`,{className:`text-sm text-[var(--ink)]`,children:[`هل أنت متأكد من حذف تلاوة `,W.jsx(`strong`,{children:Q==null?void 0:Q.surahName}),` نهائيًا؟ سيُدرج مسار التخزين إن وُجد في طابور اليتامى.`]})}),W.jsx(an,{open:!!Z,onClose:()=>tl(null),title:`تأكيد إزالة المستخدم`,footer:W.jsxs(`div`,{className:`grid grid-cols-2 gap-2`,children:[W.jsx(L,{variant:`secondary`,onClick:()=>tl(null),children:`إلغاء`}),W.jsx(L,{variant:`danger`,loading:nl,onClick:ep,children:`إزالة وإلغاء الصلاحية`})]}),children:W.jsxs(`div`,{className:`space-y-2 text-sm text-[var(--ink)] leading-relaxed`,children:[W.jsxs(`p`,{children:[`هل أنت متأكد من إزالة `,W.jsx(`strong`,{children:Z?ei(Z.displayName,Z.email):``}),` (`,(Z==null?void 0:Z.email)||(Z==null?void 0:Z.uid),`) من قائمة المستخدمين وإلغاء صلاحياته في السحابة؟`]}),W.jsx(`p`,{className:`text-xs text-[var(--ink-2)]`,children:`ملاحظة: لحذف بيانات الدخول نهائيًا من نظام المصادقة، يمكنك أيضًا إزالة الحساب من لوحة إدارة الحسابات.`})]})}),ro&&W.jsx(f,{makerConfig:J,reciterProfile:H,isPreview:!0,onDismiss:()=>io(!1)})]})};export{q as OwnerPage};