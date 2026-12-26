import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{_,t}from"./vendor-react-BVncghPe.js";import{ct as o,g,i,lt as r,p,s}from"./ui-CSQIixmA.js";import{At as l,E as u,Nt as d,Ot as f,i as c,jt as m,ot as h,rt as a,st as n}from"./index-DR5W6Qkc.js";import{t as v}from"./flame-BOolQvJj.js";import{t as y}from"./key-round-C3I6Vf_y.js";import{bt as b}from"./firebase-DpfHCGuo.js";import"./reset-password-B3IsXVOT.js";var x=r(`git-branch`,[[`line`,{x1:`6`,x2:`6`,y1:`3`,y2:`15`,key:`17qcm7`}],[`circle`,{cx:`18`,cy:`6`,r:`3`,key:`1h7g24`}],[`circle`,{cx:`6`,cy:`18`,r:`3`,key:`fqmcym`}],[`path`,{d:`M18 9a9 9 0 0 1-9 9`,key:`n2h4wq`}]]),S=r(`monitor`,[[`rect`,{width:`20`,height:`14`,x:`2`,y:`3`,rx:`2`,key:`48i651`}],[`line`,{x1:`8`,x2:`16`,y1:`21`,y2:`21`,key:`1svkeh`}],[`line`,{x1:`12`,x2:`12`,y1:`17`,y2:`21`,key:`vw1qmm`}]]),C=r(`rocket`,[[`path`,{d:`M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z`,key:`m3kijz`}],[`path`,{d:`m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z`,key:`1fmvmk`}],[`path`,{d:`M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0`,key:`1f8sc4`}],[`path`,{d:`M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5`,key:`qeys4`}]]),w=r(`terminal`,[[`path`,{d:`M12 19h8`,key:`baeox8`}],[`path`,{d:`m4 17 6-6-6-6`,key:`1yngyt`}]]),T=e(_(),1),E=t(),D,O=`https://github.com/ISO-ROMEO/eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee`,k=`${O}/settings/secrets/actions`,A=`ISO-ROMEO/FARIED-DOWNLOADER-APP`,j=`https://github.com/${A}`,M=`${j}/settings/pages`,N=`https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/`,P=`com.isoromeo.faridhussain.reader`,F=`فريق دعم تطبيق القارئ فريد حسين`,I=`تأكيد بريدك الإلكتروني — تطبيق القارئ فريد حسين`,L=`تعيين أو استعادة كلمة المرور — تطبيق القارئ فريد حسين`,R=`https://console.firebase.google.com/project/${b.projectId}`,z=`${R}/authentication/providers`,B=`${R}/authentication/settings`,V=`${R}/authentication/emails`,H=`${R}/settings/general/ios:${P}`,U=`${R}/firestore/databases/${b.firestoreDatabaseId}/security/rules`,W=`${R}/storage/rules`,G=typeof window<`u`&&(D=window.location)!=null&&D.hostname?window.location.hostname.toLowerCase():``,K=Array.from(new Set([b.authDomain,`iso-romeo.github.io`,G&&G!==`localhost`&&G!==`127.0.0.1`?G:``,`ais-dev-jk6y3a57rmixl6uznapvdy-765377571859.europe-west1.run.app`,`ais-pre-jk6y3a57rmixl6uznapvdy-765377571859.europe-west1.run.app`].filter(Boolean))),q=`git remote set-url origin ${O}.git
git add .
git commit -m "Connect Firebase ${b.projectId} & Release v1.3.1"
git push -u origin main`,J=`git tag v1.3.1
git push origin v1.3.1`,Y=`keytool -list -v -keystore android/app/release.keystore -alias YOUR_ALIAS`,X=`[Convert]::ToBase64String([IO.File]::ReadAllBytes("release.keystore")) | Set-Clipboard`,Z=`base64 -i release.keystore | pbcopy`,Q=({label:e,value:_,hint:t,multiline:r=!1,copiedKey:g,id:i,onCopy:p,actionHref:s,actionLabel:u=`افتح للصق`})=>{let f=g===i;return E.jsxs(`div`,{className:`azkar-card-3d rounded-2xl p-3.5 space-y-2.5`,children:[E.jsxs(`div`,{className:`flex flex-wrap items-start justify-between gap-2`,children:[E.jsxs(`div`,{className:`min-w-0 flex-1`,children:[E.jsx(`div`,{className:`text-xs font-semibold text-[var(--ink)]`,children:e}),t&&E.jsx(`div`,{className:`text-xs text-[var(--ink-2)] mt-0.5 leading-snug`,children:t})]}),E.jsxs(`div`,{className:`flex items-center gap-1.5 shrink-0`,children:[s&&E.jsxs(`a`,{href:s,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-secondary min-h-[34px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 shrink-0`,children:[E.jsx(l,{className:`w-3.5 h-3.5`}),E.jsx(`span`,{children:u})]}),E.jsx(`button`,{type:`button`,onClick:()=>p(i,_,e),className:`min-h-[34px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${f?`btn-3d-gold`:`btn-3d-primary`}`,children:f?E.jsxs(E.Fragment,{children:[E.jsx(o,{className:`w-3.5 h-3.5`,strokeWidth:2.5}),E.jsx(`span`,{children:`تم النسخ`})]}):E.jsxs(E.Fragment,{children:[E.jsx(d,{className:`w-3.5 h-3.5`}),E.jsx(`span`,{children:`نسخ`})]})})]})]}),E.jsx(`div`,{dir:`ltr`,className:`w-full rounded-xl bg-[var(--surface-2)] border border-[var(--line)] px-3 py-2 text-xs font-mono text-[var(--ink)] text-start select-all ${r?`max-h-40 overflow-y-auto whitespace-pre-wrap break-all`:`truncate`}`,children:_})]})},$=({step:e,icon:_,title:t,desc:r,badge:g})=>E.jsxs(`div`,{className:`azkar-card-3d rounded-2xl p-4 flex items-start gap-3.5`,children:[E.jsx(`div`,{className:`w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-b from-[#1A8F76] to-[#084336] text-[#F6E2A5] flex items-center justify-center border border-[#F5DFA0]/55 shadow-[0_4px_0_#05261E,inset_0_1.5px_0_rgba(255,255,255,0.34)]`,children:_}),E.jsxs(`div`,{className:`min-w-0 flex-1 space-y-1`,children:[E.jsxs(`div`,{className:`flex flex-wrap items-center gap-2`,children:[E.jsxs(`span`,{className:`text-xs font-semibold text-[var(--primary)] bg-[var(--primary-tint)] px-2 py-0.5 rounded-full`,children:[`خطوة `,e]}),g&&E.jsx(`span`,{dir:`ltr`,className:`text-xs font-semibold text-[#3E2C0A] bg-[#F4D98D]/60 px-2 py-0.5 rounded-full`,children:g})]}),E.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:t}),E.jsx(`p`,{className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:r})]})]}),ee=()=>{let e=i(e=>e.showToast),_=u(e=>e.makerConfig),[t,r]=T.useState(`firebase`),[o,d]=T.useState(null),D=async(_,t,r)=>{try{var g;if((g=navigator.clipboard)!=null&&g.writeText)await navigator.clipboard.writeText(t);else throw Error(`Clipboard API unavailable`)}catch(_){let r=document.createElement(`textarea`);r.value=t,r.style.position=`fixed`,r.style.opacity=`0`,document.body.appendChild(r),r.focus(),r.select();try{document.execCommand(`copy`)}catch(_){e(`تعذر النسخ التلقائي — اضغط مطولًا للنسخ`,`warning`),document.body.removeChild(r);return}document.body.removeChild(r)}d(_),e(`تم نسخ: ${r}`,`success`),window.setTimeout(()=>{d(e=>e===_?null:e)},2200)};return E.jsxs(`div`,{className:`max-w-3xl w-full min-w-0 mx-auto px-4 sm:px-6 pt-safe-page pb-12 space-y-5`,children:[E.jsxs(`div`,{className:`space-y-1`,children:[E.jsx(s,{title:`مركز النشر والتحديثات`,backTo:`/more`}),E.jsxs(`p`,{className:`text-xs text-[var(--ink-2)] px-1`,children:[`روابط مباشرة لمشروعك `,E.jsx(`strong`,{dir:`ltr`,children:b.projectId}),` — اضغط «نسخ» ثم «افتح للصق» بدون أي تأخير`]})]}),E.jsxs(g,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[E.jsxs(`div`,{className:`flex flex-wrap items-center justify-between gap-2`,children:[E.jsxs(`div`,{children:[E.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:`تم ربط التطبيق بمشروعك الجديد بنجاح`}),E.jsxs(`div`,{className:`text-xs text-[var(--ink-2)]`,children:[`المشروع `,E.jsx(`code`,{dir:`ltr`,children:b.projectId}),` مربوط الآن، وتم نشر قواعد Firestore تلقائيًا.`]})]}),E.jsxs(`div`,{className:`flex flex-wrap gap-2`,children:[E.jsxs(`button`,{type:`button`,onClick:async()=>{let t=await c(_);t===`copied`?e(`تم نسخ رابط المشاركة`,`success`):t===`shared`&&e(`تم فتح نافذة المشاركة`,`success`)},className:`btn-3d-gold min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer`,children:[E.jsx(n,{className:`w-3.5 h-3.5`}),E.jsx(`span`,{children:`مشاركة رابط التنزيل`})]}),E.jsxs(`a`,{href:N,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-secondary min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5`,children:[E.jsx(l,{className:`w-3.5 h-3.5`}),E.jsx(`span`,{children:`صفحة التنزيل`})]})]})]}),E.jsx(Q,{id:`final-download-url`,label:`رابط صفحة تنزيل التطبيق الرسمية (GitHub Pages)`,value:N,copiedKey:o,onCopy:D,actionHref:M,actionLabel:`إعداد Pages`})]}),E.jsx(p,{value:t,onChange:e=>r(e),fullWidth:!0,options:[{value:`firebase`,label:`روابط Firebase للصق`},{value:`token`,label:`التوكن والأسرار`},{value:`pipeline`,label:`الرفع والنشر`}]}),t===`firebase`&&E.jsxs(`div`,{className:`space-y-4`,children:[E.jsxs(g,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[E.jsxs(`div`,{className:`flex items-center gap-2 text-sm font-semibold text-[var(--ink)]`,children:[E.jsx(h,{className:`w-4 h-4 text-[var(--primary)]`}),E.jsx(`span`,{children:`افتح كل صفحة مباشرة والصق بدون بحث`})]}),E.jsxs(`div`,{className:`grid grid-cols-1 sm:grid-cols-2 gap-2`,children:[E.jsxs(`a`,{href:z,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-primary min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2`,children:[E.jsx(`span`,{children:`1) تفعيل Google و Email`}),E.jsx(l,{className:`w-3.5 h-3.5 shrink-0`})]}),E.jsxs(`a`,{href:B,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2`,children:[E.jsx(`span`,{children:`2) النطاقات المعتمدة (Domains)`}),E.jsx(l,{className:`w-3.5 h-3.5 shrink-0`})]}),E.jsxs(`a`,{href:V,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-gold min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2`,children:[E.jsx(`span`,{children:`3) قوالب رسائل الإيميل`}),E.jsx(l,{className:`w-3.5 h-3.5 shrink-0`})]}),E.jsxs(`a`,{href:W,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2`,children:[E.jsx(`span`,{children:`4) قواعد Storage`}),E.jsx(l,{className:`w-3.5 h-3.5 shrink-0`})]}),E.jsxs(`a`,{href:H,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2`,children:[E.jsx(`span`,{children:`5) إضافة Android و iOS`}),E.jsx(l,{className:`w-3.5 h-3.5 shrink-0`})]}),E.jsxs(`a`,{href:U,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-secondary min-h-[42px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-between gap-2`,children:[E.jsx(`span`,{children:`6) قواعد Firestore (منشورة ✓)`}),E.jsx(l,{className:`w-3.5 h-3.5 shrink-0`})]})]})]}),E.jsxs(g,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[E.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:`أولًا: النطاقات المعتمدة (انسخ والصق في Authorized domains)`}),E.jsx(`div`,{className:`space-y-2`,children:K.map((e,_)=>E.jsx(Q,{id:`domain-${_}`,label:e===`iso-romeo.github.io`?`نطاق صفحة تنزيل التطبيق (GitHub Pages)`:e===b.authDomain?`نطاق مصادقة Firebase للمشروع`:`نطاق بيئة الاستضافة الحالية`,value:e,copiedKey:o,onCopy:D,actionHref:B},e))})]}),E.jsxs(g,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[E.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:`ثانيًا: قوالب رسائل الإيميل (اضغط «نسخ» ثم «افتح للصق» → Templates)`}),E.jsxs(`div`,{className:`space-y-2.5`,children:[E.jsx(Q,{id:`email-sender`,label:`اسم مُرسِل رسائل Firebase (Sender name)`,value:F,copiedKey:o,onCopy:D,actionHref:V}),E.jsx(Q,{id:`verify-subject`,label:`عنوان رسالة تأكيد البريد (Email address verification)`,value:I,copiedKey:o,onCopy:D,actionHref:V}),E.jsx(Q,{id:`verify-html`,label:`قالب HTML لتأكيد البريد الإلكتروني`,hint:`اضغط «نسخ» ثم الصق في خانة الرسالة واحفظ`,value:`<!DOCTYPE html>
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
`,multiline:!0,copiedKey:o,onCopy:D,actionHref:V}),E.jsx(Q,{id:`reset-subject`,label:`عنوان رسالة استعادة كلمة المرور (Password reset)`,value:L,copiedKey:o,onCopy:D,actionHref:V}),E.jsx(Q,{id:`reset-html`,label:`قالب HTML لاستعادة كلمة المرور`,hint:`اضغط «نسخ» ثم الصق في خانة الرسالة واحفظ`,value:`<!DOCTYPE html>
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
`,multiline:!0,copiedKey:o,onCopy:D,actionHref:V})]})]}),E.jsxs(`div`,{className:`space-y-3`,children:[E.jsx(Q,{id:`storage-rules`,label:`قواعد Storage (مضبوطة تلقائيًا على مشروعك الجديد)`,hint:`اضغط «نسخ» ← «افتح للصق» ← احذف القديم والصق ← اضغط Publish`,value:`rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    function isSignedIn() {
      return request.auth != null;
    }

    function isVerifiedIfEmailProvider() {
      return !('firebase' in request.auth.token) || request.auth.token.firebase.get('sign_in_provider', '') != 'password' || ('email_verified' in request.auth.token && request.auth.token.email_verified == true);
    }

    function hasRoleDoc() {
      return firestore.exists(/databases/ai-studio-fa00b215-9f77-4100-9eff-55748de03fed/documents/roles/$(request.auth.uid));
    }

    function roleDocValue() {
      return firestore.get(/databases/ai-studio-fa00b215-9f77-4100-9eff-55748de03fed/documents/roles/$(request.auth.uid)).data.get('role', null);
    }

    function isOwnerEmail() {
      return 'email_verified' in request.auth.token && request.auth.token.email_verified == true && 'email' in request.auth.token && request.auth.token.email is string && request.auth.token.email.lower() == 'iso84268e@gmail.com';
    }

    function isBootstrapReaderEmail() {
      return 'email' in request.auth.token && request.auth.token.email is string && request.auth.token.email.lower() == 'fareedhosiensinger@gmail.com';
    }

    function isAuthorizedUploader() {
      return isSignedIn() && ((isVerifiedIfEmailProvider() && isOwnerEmail()) || (hasRoleDoc() && roleDocValue() == 'reader') || (isVerifiedIfEmailProvider() && hasRoleDoc() && roleDocValue() == 'owner') || (!hasRoleDoc() && (request.auth.token.get('role', null) == 'reader' || (isVerifiedIfEmailProvider() && request.auth.token.get('role', null) == 'owner') || isBootstrapReaderEmail())));
    }

    function isOwnerOnly() {
      return isSignedIn() && isVerifiedIfEmailProvider() && (isOwnerEmail() || (hasRoleDoc() && roleDocValue() == 'owner'));
    }

    match /recitations/{allPaths=**} {
      allow read: if true;
      allow write: if isAuthorizedUploader() && request.resource != null && request.resource.size <= 150 * 1024 * 1024 && (request.resource.contentType.matches('audio/.*') || request.resource.contentType == 'application/ogg');
      allow delete: if isAuthorizedUploader();
    }

    match /reciter/{allPaths=**} {
      allow read: if true;
      allow write: if isAuthorizedUploader() && request.resource != null && request.resource.size <= 10 * 1024 * 1024 && request.resource.contentType.matches('image/.*');
      allow delete: if isAuthorizedUploader();
    }

    match /adhan/{allPaths=**} {
      allow read: if true;
      allow write: if isOwnerOnly() && request.resource != null && request.resource.size <= 25 * 1024 * 1024 && (request.resource.contentType.matches('audio/.*') || request.resource.contentType == 'application/ogg');
      allow delete: if isOwnerOnly();
    }

    match /reels/{allPaths=**} {
      allow read: if true;
      allow write: if isAuthorizedUploader() && request.resource != null && (
        (request.resource.contentType.matches('video/.*') && request.resource.size <= 100 * 1024 * 1024)
        || (request.resource.contentType.matches('image/.*') && request.resource.size <= 10 * 1024 * 1024)
      );
      allow delete: if isAuthorizedUploader();
    }
  }
}
`,multiline:!0,copiedKey:o,onCopy:D,actionHref:W}),E.jsx(Q,{id:`firestore-rules`,label:`قواعد Firestore (تم نشرها تلقائيًا على مشروعك ✓)`,hint:`للنسخ الاحتياطي أو المراجعة فقط — افتح القواعد للتحقق`,value:`rules_version = '2';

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
`,multiline:!0,copiedKey:o,onCopy:D,actionHref:U,actionLabel:`مراجعة`}),E.jsx(Q,{id:`fb-package-id`,label:`اسم الحزمة (Android Package / iOS Bundle ID)`,hint:`انسخه عند إضافة تطبيق Android و iOS داخل Project Settings`,value:P,copiedKey:o,onCopy:D,actionHref:H,actionLabel:`إضافة تطبيق`}),E.jsx(Q,{id:`fb-keytool`,label:`أمر استخراج بصمتي SHA-1 و SHA-256 لأندرويد`,hint:`أضف البصمتين في إعدادات تطبيق Android لتعمل نافذة حسابات Google`,value:Y,multiline:!0,copiedKey:o,onCopy:D,actionHref:H,actionLabel:`فتح الإعدادات`}),E.jsx(Q,{id:`fb-project-id`,label:`معرّف مشروع Firebase (Project ID)`,value:b.projectId,copiedKey:o,onCopy:D,actionHref:H,actionLabel:`الإعدادات`}),E.jsx(Q,{id:`fb-db-id`,label:`معرّف قاعدة البيانات (Firestore Database ID)`,value:b.firestoreDatabaseId,copiedKey:o,onCopy:D}),E.jsx(Q,{id:`fb-bucket`,label:`حزمة التخزين (Storage Bucket)`,value:b.storageBucket,copiedKey:o,onCopy:D})]})]}),t===`token`&&E.jsxs(`div`,{className:`space-y-4`,children:[E.jsxs(g,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[E.jsx(`div`,{className:`text-sm font-semibold text-[var(--ink)]`,children:`إنشاء التوكن (Fine-grained Personal Access Token)`}),E.jsxs(`ol`,{className:`list-decimal list-inside text-xs text-[var(--ink-2)] leading-relaxed space-y-1.5`,children:[E.jsx(`li`,{children:`افتح صفحة إنشاء التوكن في GitHub من الزر بالأسفل.`}),E.jsxs(`li`,{children:[`تحت `,E.jsx(`strong`,{children:`Repository access`}),` اختر `,E.jsx(`strong`,{children:`Only select repositories`}),` وحدّد `,E.jsx(`strong`,{children:`FARIED-DOWNLOADER-APP`}),` فقط.`]}),E.jsxs(`li`,{children:[`تحت `,E.jsx(`strong`,{children:`Permissions → Repository permissions`}),` فعّل `,E.jsx(`strong`,{children:`Contents: Read and write`}),`.`]}),E.jsxs(`li`,{children:[`اضغط `,E.jsx(`strong`,{children:`Generate token`}),` وانسخه مباشرة (يبدأ بـ `,E.jsx(`code`,{dir:`ltr`,children:`github_pat_`}),`).`]}),E.jsx(`li`,{children:`اضغط «افتح للصق» في كل سر بالأسفل وأضفه داخل المستودع الخاص.`})]}),E.jsxs(`div`,{className:`flex flex-wrap gap-2 pt-1`,children:[E.jsxs(`a`,{href:`https://github.com/settings/personal-access-tokens/new`,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-gold min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5`,children:[E.jsx(y,{className:`w-4 h-4`}),E.jsx(`span`,{children:`إنشاء التوكن على GitHub`}),E.jsx(l,{className:`w-3.5 h-3.5`})]}),E.jsxs(`a`,{href:k,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-primary min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5`,children:[E.jsx(C,{className:`w-4 h-4`}),E.jsx(`span`,{children:`فتح أسرار المستودع الخاص`}),E.jsx(l,{className:`w-3.5 h-3.5`})]})]})]}),E.jsxs(`div`,{className:`space-y-3`,children:[E.jsxs(g,{variant:`inset`,padding:`sm`,className:`text-xs text-[var(--ink-2)] leading-relaxed`,children:[E.jsx(`strong`,{children:`مطلوب سر واحد فقط في GitHub:`}),` `,E.jsx(`code`,{dir:`ltr`,children:`PUBLIC_RELEASES_TOKEN`}),`. تم دمج اسم مستودع التنزيل العام (`,E.jsx(`strong`,{dir:`ltr`,children:A}),`) وملفَّي Firebase للأندرويد (`,E.jsx(`code`,{dir:`ltr`,children:`native-config/google-services.json`}),`) والآيفون (`,E.jsx(`code`,{dir:`ltr`,children:`native-config/GoogleService-Info.plist`}),`) تلقائيًا داخل المشروع الخاص.`]}),E.jsx(Q,{id:`secret-pub-token`,label:`السر الوحيد المطلوب: توكن النشر للمستودع العام`,hint:`قيمته هي التوكن الذي أنشأته للتو (github_pat_...) — الصقه في Actions Secrets`,value:`PUBLIC_RELEASES_TOKEN`,copiedKey:o,onCopy:D,actionHref:k}),E.jsx(Q,{id:`secret-keystore-b64`,label:`اختياري لاحقًا: أسرار توقيع الأندرويد الرسمية (Release Keystore)`,hint:`للتحديث فوق النسخة السابقة بدون حذفها فقط — ليس مطلوبًا لأول تشغيل`,value:`ANDROID_KEYSTORE_BASE64
ANDROID_KEYSTORE_PASSWORD
ANDROID_KEY_ALIAS
ANDROID_KEY_PASSWORD`,multiline:!0,copiedKey:o,onCopy:D,actionHref:k}),E.jsx(Q,{id:`ks-b64-win`,label:`أمر تشفير keystore إلى Base64 (Windows PowerShell)`,value:X,multiline:!0,copiedKey:o,onCopy:D}),E.jsx(Q,{id:`ks-b64-mac`,label:`أمر تشفير keystore إلى Base64 (macOS / Linux)`,value:Z,multiline:!0,copiedKey:o,onCopy:D})]})]}),t===`pipeline`&&E.jsxs(`div`,{className:`space-y-4`,children:[E.jsxs(`div`,{className:`grid grid-cols-1 gap-3`,children:[E.jsx($,{step:1,icon:E.jsx(v,{className:`w-5 h-5`}),title:`ربط المشروع ونشر قواعد Firestore (مكتمل ✓)`,desc:`تم ربط التطبيق بالمشروع ${b.projectId} ونشر قواعد Firestore تلقائيًا. أكمل فقط تفعيل Google/Email ولصق القوالب وقواعد Storage من تبويب «روابط Firebase للصق».`,badge:b.projectId}),E.jsx($,{step:2,icon:E.jsx(a,{className:`w-5 h-5`}),title:`إضافة تطبيق Android (و iOS) داخل Firebase`,desc:`في Project Settings أضف تطبيق Android بمعرّف com.isoromeo.faridhussain.reader مع SHA-1 و SHA-256، وحمّل ملف google-services.json.`,badge:P}),E.jsx($,{step:3,icon:E.jsx(y,{className:`w-5 h-5`}),title:`إنشاء التوكن وإضافة الأسرار في المستودع الخاص`,desc:`من تبويب «التوكن والأسرار» أنشئ Fine-grained Token لمستودع FARIED-DOWNLOADER-APP وأضف الأسرار في المستودع الخاص.`,badge:`Secrets`}),E.jsx($,{step:4,icon:E.jsx(x,{className:`w-5 h-5`}),title:`رفع الكود (Push) وإطلاق وسم الإصدار (Tag)`,desc:`ارفع المشروع إلى المستودع الخاص على فرع main، ثم ارفع الوسم v1.3.1. يبدأ سير العمل Full Multi-Platform Release تلقائيًا.`,badge:`v1.3.1`}),E.jsx($,{step:5,icon:E.jsx(S,{className:`w-5 h-5`}),title:`بناء ملفات التثبيت فقط`,desc:`يبني GitHub Actions ملفات التثبيت الأصلية فقط: Android (.apk)، iPhone (.ipa)، Windows (.exe)، macOS (.dmg)، و Linux (.AppImage) بدون أي ملفات HTML أو ZIP.`,badge:`Installers Only`}),E.jsx($,{step:6,icon:E.jsx(f,{className:`w-5 h-5`}),title:`ظهور صفحة التحميل ثلاثية الأبعاد للجميع`,desc:`ينقل السير العمل ملفات التثبيت وصفحة التنزيل تلقائيًا إلى المستودع العام FARIED-DOWNLOADER-APP لتعمل على رابط GitHub Pages النهائي فورًا.`,badge:`GitHub Pages`})]}),E.jsxs(g,{variant:`elevated`,padding:`md`,className:`space-y-3`,children:[E.jsxs(`div`,{className:`flex items-center gap-2 text-sm font-semibold text-[var(--ink)]`,children:[E.jsx(w,{className:`w-4 h-4 text-[var(--primary)]`}),E.jsx(`span`,{children:`روابط المستودعات وأوامر الرفع الجاهزة للنسخ`})]}),E.jsx(Q,{id:`private-repo-url`,label:`رابط المستودع الخاص بالكود`,value:O,copiedKey:o,onCopy:D,actionHref:O,actionLabel:`فتح المستودع`}),E.jsx(Q,{id:`public-repo-url`,label:`رابط مستودع التنزيل العام`,value:j,copiedKey:o,onCopy:D,actionHref:j,actionLabel:`فتح المستودع`}),E.jsx(Q,{id:`git-push-cmd`,label:`1) أوامر ربط ورفع الكود للمستودع الخاص`,hint:`ارفع التعديلات إلى فرع main أولًا`,value:q,multiline:!0,copiedKey:o,onCopy:D}),E.jsx(Q,{id:`git-tag-cmd`,label:`2) أوامر إطلاق الإصدار وبناء ملفات التثبيت`,hint:`غيّر رقم الإصدار عند كل تحديث جديد`,value:J,multiline:!0,copiedKey:o,onCopy:D}),E.jsxs(`div`,{className:`flex flex-wrap gap-2 pt-1`,children:[E.jsxs(`a`,{href:M,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-primary min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5`,children:[E.jsx(m,{className:`w-4 h-4`}),E.jsx(`span`,{children:`تفعيل GitHub Pages للمستودع العام`}),E.jsx(l,{className:`w-3.5 h-3.5`})]}),E.jsxs(`a`,{href:k,target:`_blank`,rel:`noopener noreferrer`,className:`btn-3d-secondary min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5`,children:[E.jsx(y,{className:`w-4 h-4`}),E.jsx(`span`,{children:`فتح أسرار المستودع الخاص`}),E.jsx(l,{className:`w-3.5 h-3.5`})]})]})]})]})]})};export{ee as SetupGuidePage};