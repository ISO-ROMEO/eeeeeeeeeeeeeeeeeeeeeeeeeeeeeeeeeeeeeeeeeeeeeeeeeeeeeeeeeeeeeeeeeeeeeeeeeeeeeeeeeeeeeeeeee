#!/usr/bin/env node
/**
 * Captures 125 real in-app screenshots (5 device families x 25 views/themes)
 * plus 4 studio-composed editorial montage posters for public/download.html.
 *
 * Output directory: public/assets/images/gallery/devices/{android,ios,tablet,desktop,macos}/
 * All paths under public/assets/images/gallery/ are stripped from native APK/desktop builds
 * by vite.config.ts.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { chromium } from 'playwright';

const execFileAsync = promisify(execFile);
const root = process.cwd();
const baseUrl = process.env.CAPTURE_BASE_URL || 'http://127.0.0.1:3000';
const galleryRoot = path.join(root, 'public/assets/images/gallery');
const devicesRoot = path.join(galleryRoot, 'devices');
const montagesRoot = path.join(galleryRoot, 'montages');
const tmpRoot = path.join(root, '.tmp-gallery-capture');

const DEVICES = [
  {
    id: 'android',
    label: 'أندرويد',
    subtitle: 'الهواتف الذكية (Android)',
    viewport: { width: 412, height: 915 },
    outWidth: 412,
    outHeight: 915,
    kind: 'phone-android',
    hasTouch: true,
    isMobile: true,
  },
  {
    id: 'ios',
    label: 'آيفون',
    subtitle: 'iOS / iPhone Pro',
    viewport: { width: 393, height: 852 },
    outWidth: 393,
    outHeight: 852,
    kind: 'phone-ios',
    hasTouch: true,
    isMobile: true,
  },
  {
    id: 'tablet',
    label: 'آيباد وتابلت',
    subtitle: 'الأجهزة اللوحية (iPadOS)',
    viewport: { width: 1024, height: 768 },
    outWidth: 800,
    outHeight: 600,
    kind: 'tablet',
    hasTouch: true,
    isMobile: false,
  },
  {
    id: 'desktop',
    label: 'ويندوز',
    subtitle: 'سطح المكتب (Windows / Web)',
    viewport: { width: 1280, height: 720 },
    outWidth: 860,
    outHeight: 484,
    kind: 'desktop',
    hasTouch: false,
    isMobile: false,
  },
  {
    id: 'macos',
    label: 'ماك',
    subtitle: 'MacBook Pro (macOS)',
    viewport: { width: 1440, height: 900 },
    outWidth: 860,
    outHeight: 538,
    kind: 'laptop',
    hasTouch: false,
    isMobile: false,
  },
];

// 25 unique real public listener views & theme variants per device (5 x 25 = 125)
const VIEWS = [
  { num: '01', slug: 'home-emerald', path: '/', theme: 'emerald_garden', title: 'الشاشة الرئيسية — مظهر روضة', group: 'الرئيسية والسمات' },
  { num: '02', slug: 'home-dark', path: '/', theme: 'sakina_dark', title: 'الشاشة الرئيسية — الوضع الليلي', group: 'الرئيسية والسمات' },
  { num: '03', slug: 'home-oled', path: '/', theme: 'sakina_oled', title: 'الشاشة الرئيسية — OLED الأسود', group: 'الرئيسية والسمات' },
  { num: '04', slug: 'home-light', path: '/', theme: 'sakina_light', title: 'الشاشة الرئيسية — فجر المخطوط', group: 'الرئيسية والسمات' },
  { num: '05', slug: 'home-sunset', path: '/', theme: 'sakina_sunset', title: 'الشاشة الرئيسية — غسق السكينة', group: 'الرئيسية والسمات' },
  { num: '06', slug: 'now-emerald', path: '/now', theme: 'emerald_garden', title: 'المشغّل الصوتي — مظهر روضة', group: 'الصوتيات' },
  { num: '07', slug: 'now-dark', path: '/now', theme: 'sakina_dark', title: 'المشغّل الصوتي — الوضع الليلي', group: 'الصوتيات' },
  { num: '08', slug: 'quran-emerald', path: '/quran', theme: 'emerald_garden', title: 'فهرس المصحف الشريف (١١٤ سورة)', group: 'القرآن والتفسير' },
  { num: '09', slug: 'quran-dark', path: '/quran', theme: 'sakina_dark', title: 'فهرس المصحف — الوضع الليلي', group: 'القرآن والتفسير' },
  { num: '10', slug: 'reader-76-emerald', path: '/read/76', theme: 'emerald_garden', title: 'قارئ المصحف — سورة الإنسان', group: 'القرآن والتفسير' },
  { num: '11', slug: 'reader-76-dark', path: '/read/76', theme: 'sakina_dark', title: 'سورة الإنسان — الوضع الليلي', group: 'القرآن والتفسير' },
  { num: '12', slug: 'reader-1-light', path: '/read/1', theme: 'sakina_light', title: 'سورة الفاتحة — فجر المخطوط', group: 'القرآن والتفسير' },
  { num: '13', slug: 'reader-18-emerald', path: '/read/18', theme: 'emerald_garden', title: 'سورة الكهف — مظهر روضة', group: 'القرآن والتفسير' },
  { num: '14', slug: 'reader-36-oled', path: '/read/36', theme: 'sakina_oled', title: 'سورة يس — OLED الأسود', group: 'القرآن والتفسير' },
  { num: '15', slug: 'tafsir', path: '/tafsir', theme: 'emerald_garden', title: 'مكتبة التفاسير المعتمدة (٧ تفاسير)', group: 'القرآن والتفسير' },
  { num: '16', slug: 'hadith', path: '/hadith', theme: 'emerald_garden', title: 'موسوعة الحديث النبوي وشروحه', group: 'المكتبة الإسلامية' },
  { num: '17', slug: 'books', path: '/books', theme: 'emerald_garden', title: 'المكتبة الإسلامية والكتب', group: 'المكتبة الإسلامية' },
  { num: '18', slug: 'reciters', path: '/reciters', theme: 'emerald_garden', title: 'مكتبة القرّاء الكرام', group: 'الصوتيات' },
  { num: '19', slug: 'nasheeds', path: '/nasheeds', theme: 'emerald_garden', title: 'مكتبة الأناشيد الإسلامية', group: 'الصوتيات' },
  { num: '20', slug: 'islamiyat', path: '/islamiyat', theme: 'emerald_garden', title: 'رواق إسلاميات والمرئيات', group: 'المرئيات' },
  { num: '21', slug: 'reels', path: '/reels', theme: 'sakina_dark', title: 'مِشكاة — المقاطع الخاشعة', group: 'المرئيات' },
  { num: '22', slug: 'prayer', path: '/prayer', theme: 'emerald_garden', title: 'مواقيت الصلاة والأذان', group: 'العبادات اليومية' },
  { num: '23', slug: 'qibla', path: '/prayer/qibla', theme: 'sakina_dark', title: 'بوصلة القبلة ثلاثية الأبعاد', group: 'العبادات اليومية' },
  { num: '24', slug: 'azkar', path: '/azkar', theme: 'emerald_garden', title: 'حصن المسلم والأذكار اليومية', group: 'العبادات اليومية' },
  { num: '25', slug: 'tasbeeh', path: '/tasbeeh', theme: 'emerald_garden', title: 'المسبحة الإلكترونية الهادئة', group: 'العبادات اليومية' },
];

function resolveChromiumExecutable() {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

async function pngToWebp(pngPath, webpPath, width, height, quality = 74) {
  await execFileAsync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-i',
    pngPath,
    '-vf',
    `scale=${width}:${height}:flags=lanczos`,
    '-c:v',
    'libwebp',
    '-q:v',
    String(quality),
    '-compression_level',
    '5',
    webpPath,
  ]);
}

async function toDataUrl(filePath) {
  const buf = await fsp.readFile(filePath);
  return `data:image/webp;base64,${buf.toString('base64')}`;
}

async function captureDeviceShots(browser, device) {
  const outDir = path.join(devicesRoot, device.id);
  const devTmp = path.join(tmpRoot, device.id);
  await fsp.mkdir(outDir, { recursive: true });
  await fsp.mkdir(devTmp, { recursive: true });

  // Group views by theme to minimize reloads & keep each theme context clean
  const byTheme = new Map();
  for (const v of VIEWS) {
    if (!byTheme.has(v.theme)) byTheme.set(v.theme, []);
    byTheme.get(v.theme).push(v);
  }

  let done = 0;
  for (const [theme, views] of byTheme.entries()) {
    const context = await browser.newContext({
      viewport: device.viewport,
      deviceScaleFactor: 1,
      hasTouch: device.hasTouch,
      isMobile: device.isMobile,
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);

    // Block only slow external third-party scripts/telemetry so capture stays fast & reliable
    await page.addInitScript((t) => {
      try {
        localStorage.setItem('fareed_intro_seen_v2', '1');
        localStorage.setItem('fareed_notif_prompt_dismissed_at_v1', String(Date.now()));
        localStorage.setItem(
          'fareed_app_settings_v2',
          JSON.stringify({ version: 2, theme: t, onboardingCompleted: true })
        );
      } catch {
        // ignore
      }
    }, theme);

    for (const view of views) {
      const targetUrl = `${baseUrl}${view.path}`;
      const pngPath = path.join(devTmp, `${view.num}-${view.slug}.png`);
      const webpPath = path.join(outDir, `${view.num}-${view.slug}.webp`);

      await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });
      // Wait for React + local fonts + lazy chunk settle
      await page.waitForTimeout(750);
      await page.evaluate(async () => {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
        }
      }).catch(() => {});

      // Dismiss splash/onboarding/notification sheet if any appeared
      for (const label of ['تخطي', 'لاحقًا', 'إغلاق']) {
        const btn = page.getByRole('button', { name: label }).first();
        if (await btn.isVisible().catch(() => false)) {
          await btn.click().catch(() => {});
          await page.waitForTimeout(180);
        }
      }

      // Ensure theme attribute matches explicitly
      await page.evaluate((t) => {
        const isDark = t === 'sakina_dark' || t === 'sakina_oled' || t === 'sakina_sunset';
        document.documentElement.setAttribute('data-theme', t);
        document.documentElement.setAttribute('data-theme-mode', isDark ? 'dark' : 'light');
      }, theme);

      // Dismiss transient update/notification banners so screenshots remain clean & unobstructed
      await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('div, section, aside'));
        for (const el of els) {
          const text = el.textContent || '';
          const pos = window.getComputedStyle(el).position;
          if (
            (pos === 'fixed' || pos === 'sticky') &&
            (text.includes('تتوفر تلاوة جديدة جاهزة للتحديث') || text.includes('تفعيل التنبيهات')) &&
            el.clientHeight < 360
          ) {
            el.style.display = 'none';
          }
        }
      }).catch(() => {});

      await page.waitForTimeout(160);

      await page.screenshot({ path: pngPath, animations: 'disabled' });
      const quality = device.id === 'desktop' || device.id === 'macos' || device.id === 'tablet' ? 76 : 78;
      await pngToWebp(pngPath, webpPath, device.outWidth, device.outHeight, quality);
      await fsp.unlink(pngPath).catch(() => {});
      done += 1;
    }

    await context.close();
  }
  console.log(`Captured ${done}/25 screenshots for ${device.id}`);
}

async function renderMontage(browser, name, html, width, height, quality = 84) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);
  const pngPath = path.join(tmpRoot, `${name}.png`);
  const webpPath = path.join(montagesRoot, `${name}.webp`);
  await page.screenshot({ path: pngPath });
  await ctx.close();
  await pngToWebp(pngPath, webpPath, width, height, quality);
  await fsp.unlink(pngPath).catch(() => {});
  const stat = await fsp.stat(webpPath);
  console.log(`Rendered montage ${name}.webp (${Math.round(stat.size / 1024)} KB)`);
}

function montageShell(bgCss, bodyHtml) {
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: 'AmiriM'; src: local('Amiri'), local('DejaVu Serif'); }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; overflow: hidden;
    background: ${bgCss};
    font-family: 'IBM Plex Sans Arabic', 'Noto Sans Arabic', 'DejaVu Sans', system-ui, sans-serif;
    color: #F4EFE3;
  }
  .stage {
    position: relative; width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden;
  }
  .grid-lines {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(224,186,98,0.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(224,186,98,0.055) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(ellipse 80% 70% at 50% 50%, #000 20%, transparent 100%);
  }
  .halo {
    position: absolute; border-radius: 50%; filter: blur(90px); pointer-events: none;
  }
  .arch-frame {
    position: absolute; inset: 26px;
    border: 1px solid rgba(224,186,98,0.22);
    border-radius: 28px;
    pointer-events: none;
  }
  .device-phone {
    position: relative;
    border-radius: 36px;
    padding: 9px;
    background: linear-gradient(155deg, #2b3c36 0%, #0d1614 48%, #1d2825 100%);
    box-shadow:
      0 42px 90px -18px rgba(0,0,0,0.72),
      0 14px 32px rgba(0,0,0,0.45),
      inset 0 0 0 1px rgba(244,225,168,0.34),
      inset 0 1px 0 rgba(255,255,255,0.28);
  }
  .device-phone .screen {
    border-radius: 28px; overflow: hidden; background: #000; position: relative;
  }
  .device-phone .screen img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .device-phone .island {
    position: absolute; top: 15px; left: 50%; transform: translateX(-50%);
    width: 68px; height: 17px; border-radius: 999px; background: #050807; z-index: 4;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.08);
  }
  .device-phone .punch {
    position: absolute; top: 16px; left: 50%; transform: translateX(-50%);
    width: 11px; height: 11px; border-radius: 50%; background: #050807; z-index: 4;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.16);
  }
  .device-tablet {
    border-radius: 28px; padding: 12px;
    background: linear-gradient(150deg, #32423d 0%, #0c1412 52%, #24302c 100%);
    box-shadow:
      0 44px 100px -20px rgba(0,0,0,0.75),
      inset 0 0 0 1px rgba(244,225,168,0.32),
      inset 0 1px 0 rgba(255,255,255,0.22);
  }
  .device-tablet .screen { border-radius: 18px; overflow: hidden; background: #000; }
  .device-tablet .screen img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .device-laptop {
    display: flex; flex-direction: column; align-items: center;
  }
  .device-laptop .lid {
    border-radius: 20px 20px 4px 4px; padding: 11px 11px 14px;
    background: linear-gradient(160deg, #2d3835 0%, #0d1412 60%, #1d2624 100%);
    box-shadow:
      0 34px 80px -20px rgba(0,0,0,0.75),
      inset 0 0 0 1px rgba(244,225,168,0.28),
      inset 0 1px 0 rgba(255,255,255,0.22);
    position: relative;
  }
  .device-laptop .notch {
    position: absolute; top: 11px; left: 50%; transform: translateX(-50%);
    width: 82px; height: 12px; border-radius: 0 0 8px 8px; background: #080c0b; z-index: 4;
  }
  .device-laptop .screen { border-radius: 10px; overflow: hidden; background: #000; }
  .device-laptop .screen img { width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; }
  .device-laptop .base {
    width: 112%; height: 14px;
    border-radius: 3px 3px 16px 16px;
    background: linear-gradient(180deg, #56635e 0%, #242e2a 48%, #0f1614 100%);
    box-shadow: 0 22px 46px rgba(0,0,0,0.65);
    position: relative;
  }
  .device-laptop .base::before {
    content: ''; position: absolute; top: 0; left: 50%; transform: translateX(-50%);
    width: 110px; height: 5px; border-radius: 0 0 6px 6px; background: #141c1a;
  }
  .glass-sheen {
    position: absolute; inset: 0; pointer-events: none; z-index: 3;
    background: linear-gradient(125deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 26%, transparent 48%);
  }
  .eyebrow {
    font-size: 16px; letter-spacing: 0.04em; color: #E8C774; font-weight: 600;
    margin-bottom: 10px;
  }
  .headline {
    font-family: 'Amiri', 'AmiriM', Georgia, serif;
    font-size: 46px; font-weight: 700; line-height: 1.22; color: #FBF7EC;
  }
  .headline span { color: #E8C774; }
  .sub {
    font-size: 18px; color: rgba(242,239,231,0.78); margin-top: 8px;
  }
</style>
</head>
<body>
  <div class="stage">
    <div class="grid-lines"></div>
    <div class="arch-frame"></div>
    ${bodyHtml}
  </div>
</body>
</html>`;
}

async function renderAllMontages(browser) {
  await fsp.mkdir(montagesRoot, { recursive: true });

  const macHome = await toDataUrl(path.join(devicesRoot, 'macos/01-home-emerald.webp'));
  const winQuran = await toDataUrl(path.join(devicesRoot, 'desktop/10-reader-76-emerald.webp'));
  const tabTafsir = await toDataUrl(path.join(devicesRoot, 'tablet/15-tafsir.webp'));
  const tabHadith = await toDataUrl(path.join(devicesRoot, 'tablet/16-hadith.webp'));
  const iosHome = await toDataUrl(path.join(devicesRoot, 'ios/01-home-emerald.webp'));
  const iosDark = await toDataUrl(path.join(devicesRoot, 'ios/02-home-dark.webp'));
  const iosOled = await toDataUrl(path.join(devicesRoot, 'ios/03-home-oled.webp'));
  const iosLight = await toDataUrl(path.join(devicesRoot, 'ios/04-home-light.webp'));
  const iosSunset = await toDataUrl(path.join(devicesRoot, 'ios/05-home-sunset.webp'));
  const andReader = await toDataUrl(path.join(devicesRoot, 'android/10-reader-76-emerald.webp'));
  const andPrayer = await toDataUrl(path.join(devicesRoot, 'android/22-prayer.webp'));
  const andQibla = await toDataUrl(path.join(devicesRoot, 'android/23-qibla.webp'));
  const iosReels = await toDataUrl(path.join(devicesRoot, 'ios/21-reels.webp'));
  const andAzkar = await toDataUrl(path.join(devicesRoot, 'android/24-azkar.webp'));
  const iosNow = await toDataUrl(path.join(devicesRoot, 'ios/07-now-dark.webp'));

  // 1) Ecosystem Flagship Montage (5 devices together on deep emerald architectural studio)
  await renderMontage(
    browser,
    'montage-ecosystem',
    montageShell(
      'radial-gradient(ellipse 90% 80% at 50% 20%, #165949 0%, #082921 55%, #04130F 100%)',
      `
      <div class="halo" style="width:680px;height:680px;background:rgba(224,186,98,0.16);top:-180px;left:50%;transform:translateX(-50%)"></div>
      <div class="halo" style="width:520px;height:520px;background:rgba(30,139,112,0.28);bottom:-180px;right:12%"></div>
      <div style="position:relative;z-index:2;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:68px;">
        <div style="position:relative;width:1280px;height:640px;display:flex;align-items:flex-end;justify-content:center;">
          <!-- MacBook center back -->
          <div class="device-laptop" style="position:absolute;bottom:48px;left:50%;transform:translateX(-50%);z-index:2;">
            <div class="lid" style="width:780px;height:492px;">
              <div class="notch"></div>
              <div class="screen" style="width:100%;height:100%;"><img src="${macHome}" /></div>
              <div class="glass-sheen"></div>
            </div>
            <div class="base"></div>
          </div>
          <!-- iPad left floating -->
          <div class="device-tablet" style="position:absolute;bottom:24px;left:52px;width:360px;height:276px;transform:perspective(1200px) rotateY(14deg) rotateZ(-2deg);z-index:3;">
            <div class="screen" style="width:100%;height:100%;"><img src="${tabTafsir}" /></div>
            <div class="glass-sheen"></div>
          </div>
          <!-- iPhone Pro front right -->
          <div class="device-phone" style="position:absolute;bottom:4px;right:128px;width:236px;height:500px;transform:perspective(1200px) rotateY(-12deg) rotateZ(2.5deg);z-index:5;">
            <div class="island"></div>
            <div class="screen" style="width:100%;height:100%;"><img src="${iosHome}" /></div>
            <div class="glass-sheen"></div>
          </div>
          <!-- Android Dark front far-right -->
          <div class="device-phone" style="position:absolute;bottom:34px;right:24px;width:198px;height:428px;transform:perspective(1200px) rotateY(-18deg) rotateZ(5deg);z-index:4;opacity:0.96;">
            <div class="punch"></div>
            <div class="screen" style="width:100%;height:100%;"><img src="${iosNow}" /></div>
            <div class="glass-sheen"></div>
          </div>
          <!-- Android Quran left front -->
          <div class="device-phone" style="position:absolute;bottom:8px;left:328px;width:190px;height:412px;transform:perspective(1200px) rotateY(10deg) rotateZ(-3deg);z-index:4;">
            <div class="punch"></div>
            <div class="screen" style="width:100%;height:100%;"><img src="${andReader}" /></div>
            <div class="glass-sheen"></div>
          </div>
        </div>
      </div>
      `
    ),
    1600,
    900
  );

  // 2) Five Themes Curved Fan Montage (all 5 real app themes)
  await renderMontage(
    browser,
    'montage-themes',
    montageShell(
      'radial-gradient(ellipse 85% 75% at 50% 42%, #132520 0%, #091210 60%, #040807 100%)',
      `
      <div class="halo" style="width:740px;height:420px;background:rgba(217,167,68,0.14);top:22%;left:50%;transform:translateX(-50%)"></div>
      <div style="position:relative;z-index:2;width:1480px;height:760px;display:flex;align-items:center;justify-content:center;">
        <div class="device-phone" style="position:absolute;left:70px;width:230px;height:492px;transform:perspective(1400px) rotateY(22deg) rotateZ(-8deg) translateY(34px);z-index:1;">
          <div class="island"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${iosSunset}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-phone" style="position:absolute;left:295px;width:248px;height:530px;transform:perspective(1400px) rotateY(12deg) rotateZ(-3.5deg) translateY(10px);z-index:2;">
          <div class="island"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${iosLight}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-phone" style="position:relative;width:278px;height:594px;transform:translateY(-14px);z-index:5;box-shadow:0 54px 110px -16px rgba(0,0,0,0.85), inset 0 0 0 1.5px rgba(244,225,168,0.52);">
          <div class="island"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${iosHome}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-phone" style="position:absolute;right:295px;width:248px;height:530px;transform:perspective(1400px) rotateY(-12deg) rotateZ(3.5deg) translateY(10px);z-index:2;">
          <div class="island"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${iosDark}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-phone" style="position:absolute;right:70px;width:230px;height:492px;transform:perspective(1400px) rotateY(-22deg) rotateZ(8deg) translateY(34px);z-index:1;">
          <div class="island"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${iosOled}" /></div>
          <div class="glass-sheen"></div>
        </div>
      </div>
      `
    ),
    1600,
    900
  );

  // 3) Quran & Knowledge Suite Montage (Desktop Reader + iPad Hadith + iPad Tafsir)
  await renderMontage(
    browser,
    'montage-quran-suite',
    montageShell(
      'radial-gradient(ellipse 85% 75% at 25% 30%, #1B5244 0%, #0C231D 52%, #05110E 100%)',
      `
      <div class="halo" style="width:520px;height:520px;background:rgba(217,167,68,0.16);bottom:-120px;left:18%"></div>
      <div style="position:relative;z-index:2;width:1460px;height:740px;">
        <div class="device-laptop" style="position:absolute;top:72px;left:50%;transform:translateX(-50%);z-index:2;">
          <div class="lid" style="width:820px;height:476px;">
            <div class="screen" style="width:100%;height:100%;"><img src="${winQuran}" /></div>
            <div class="glass-sheen"></div>
          </div>
          <div class="base"></div>
        </div>
        <div class="device-tablet" style="position:absolute;bottom:34px;right:48px;width:430px;height:326px;transform:perspective(1200px) rotateY(-12deg) rotateZ(2deg);z-index:4;">
          <div class="screen" style="width:100%;height:100%;"><img src="${tabTafsir}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-tablet" style="position:absolute;bottom:54px;left:48px;width:410px;height:312px;transform:perspective(1200px) rotateY(12deg) rotateZ(-2.5deg);z-index:3;">
          <div class="screen" style="width:100%;height:100%;"><img src="${tabHadith}" /></div>
          <div class="glass-sheen"></div>
        </div>
      </div>
      `
    ),
    1600,
    900
  );

  // 4) Worship & Media Studio Montage (Prayer + Qibla 3D + Mishkah Reels + Azkar)
  await renderMontage(
    browser,
    'montage-worship-media',
    montageShell(
      'radial-gradient(ellipse 80% 75% at 75% 28%, #2C2318 0%, #0E1F1B 54%, #050C0A 100%)',
      `
      <div class="halo" style="width:620px;height:420px;background:rgba(217,167,68,0.18);top:10%;right:14%"></div>
      <div style="position:relative;z-index:2;width:1440px;height:760px;display:flex;align-items:center;justify-content:center;gap:38px;">
        <div class="device-phone" style="width:258px;height:556px;transform:perspective(1200px) rotateY(10deg) translateY(38px);z-index:2;">
          <div class="punch"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${andPrayer}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-phone" style="width:274px;height:590px;transform:translateY(-28px);z-index:4;">
          <div class="punch"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${andQibla}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-phone" style="width:274px;height:590px;transform:translateY(20px);z-index:3;">
          <div class="island"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${iosReels}" /></div>
          <div class="glass-sheen"></div>
        </div>
        <div class="device-phone" style="width:258px;height:556px;transform:perspective(1200px) rotateY(-10deg) translateY(-22px);z-index:2;">
          <div class="punch"></div>
          <div class="screen" style="width:100%;height:100%;"><img src="${andAzkar}" /></div>
          <div class="glass-sheen"></div>
        </div>
      </div>
      `
    ),
    1600,
    900
  );
}

async function main() {
  const args = process.argv.slice(2);
  const deviceArg = args.find((a) => a.startsWith('--device='));
  const onlyDevice = deviceArg ? deviceArg.slice('--device='.length).trim() : '';
  const montagesOnly = args.includes('--montages-only');

  const executablePath = resolveChromiumExecutable();
  await fsp.rm(tmpRoot, { recursive: true, force: true });
  await fsp.mkdir(tmpRoot, { recursive: true });
  await fsp.mkdir(devicesRoot, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    if (!montagesOnly) {
      const targets = onlyDevice
        ? DEVICES.filter((d) => d.id === onlyDevice)
        : DEVICES;
      for (const device of targets) {
        await captureDeviceShots(browser, device);
      }
    }

    if (!onlyDevice || montagesOnly) {
      await renderAllMontages(browser);
    }

    const manifest = {
      generatedAt: new Date().toISOString(),
      totalImages: DEVICES.length * VIEWS.length,
      devices: DEVICES.map((d) => ({
        id: d.id,
        label: d.label,
        subtitle: d.subtitle,
        kind: d.kind,
        width: d.outWidth,
        height: d.outHeight,
        count: VIEWS.length,
      })),
      views: VIEWS.map((v) => ({
        num: v.num,
        slug: v.slug,
        title: v.title,
        group: v.group,
        theme: v.theme,
      })),
    };
    await fsp.writeFile(
      path.join(galleryRoot, 'manifest.json'),
      JSON.stringify(manifest, null, 2),
      'utf8'
    );
    console.log(`Done! ${montagesOnly ? 'Montages rendered.' : onlyDevice ? `Device ${onlyDevice} complete.` : `Generated ${manifest.totalImages} device screenshots + 4 montages.`}`);
  } finally {
    await browser.close();
    await fsp.rm(tmpRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
