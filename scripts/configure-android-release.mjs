import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const APP_ID = 'com.isoromeo.faridhussain.reader';

/**
 * Pure patcher for Capacitor's generated `android/app/build.gradle`.
 * Ensures:
 *  - `applicationId` stays locked forever to `com.isoromeo.faridhussain.reader`
 *  - `versionCode` strictly increases on every CI build (enabling in-place updates)
 *  - `versionName` tracks `package.json` version
 *  - Universal ABI support (32-bit armeabi-v7a, 64-bit arm64-v8a, x86, x86_64)
 *  - `multiDexEnabled true` for older/low-memory Android devices
 *  - V1 + V2 + V3 APK signing schemes for maximum compatibility (Android 6–16+)
 */
export function patchBuildGradle(gradleContent, options) {
  const {
    applicationId = APP_ID,
    versionCode,
    versionName,
    enableReleaseSigning = false,
    storeFilePath = 'release.keystore',
  } = options;

  if (!Number.isInteger(versionCode) || versionCode < 1) {
    throw new Error(`Invalid Android versionCode: ${versionCode}`);
  }
  const safeVersionName = String(versionName || '2.0.0').replace(/[^0-9A-Za-z._-]/g, '');

  let next = gradleContent;

  // Lock applicationId so updates always match the installed package
  if (/applicationId\s+["'][^"']+["']/.test(next)) {
    next = next.replace(
      /applicationId\s+["'][^"']+["']/,
      `applicationId "${applicationId}"`
    );
  }

  // Strictly monotonic versionCode (never resets to 1)
  if (/versionCode\s+\d+/.test(next)) {
    next = next.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  } else {
    next = next.replace(
      /(defaultConfig\s*\{)/,
      `$1\n        versionCode ${versionCode}`
    );
  }

  // Synced versionName
  if (/versionName\s+["'][^"']*["']/.test(next)) {
    next = next.replace(
      /versionName\s+["'][^"']*["']/,
      `versionName "${safeVersionName}"`
    );
  } else {
    next = next.replace(
      /(versionCode\s+\d+)/,
      `$1\n        versionName "${safeVersionName}"`
    );
  }

  // Broad device compatibility: MultiDex + Universal ABI filters (32-bit + 64-bit + x86)
  if (!next.includes('multiDexEnabled')) {
    next = next.replace(
      /(defaultConfig\s*\{)/,
      `$1\n        multiDexEnabled true`
    );
  }
  if (!next.includes('abiFilters')) {
    next = next.replace(
      /(defaultConfig\s*\{)/,
      `$1\n        ndk {\n            abiFilters 'armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64'\n        }`
    );
  }
  if (!next.includes('splits {')) {
    next = next.replace(
      /(buildTypes\s*\{)/,
      `splits {\n        abi {\n            enable false\n        }\n    }\n\n    $1`
    );
  }
  if (!next.includes('useLegacyPackaging')) {
    next = next.replace(
      /(buildTypes\s*\{)/,
      `packaging {\n        jniLibs {\n            useLegacyPackaging true\n        }\n    }\n\n    $1`
    );
  }

  // Configure persistent release signing with V1+V2+V3 so ALL Android versions install updates seamlessly
  if (enableReleaseSigning) {
    const releaseConfigBody = `        release {
            def ksFile = file("${storeFilePath}")
            def ksPass = (System.getenv("KEYSTORE_PASS") ?: "").trim()
            def ksAlias = (System.getenv("KEY_ALIAS") ?: "").trim()
            def kPass = (System.getenv("KEY_PASS") ?: "").trim() ?: ksPass
            if (ksFile.exists() && ksPass && ksAlias) {
                storeFile ksFile
                storePassword ksPass
                keyAlias ksAlias
                keyPassword kPass
                enableV1Signing true
                enableV2Signing true
                enableV3Signing true
            }
        }`;

    if (!/signingConfigs\s*\{/.test(next)) {
      const signingBlock = `\n    signingConfigs {\n${releaseConfigBody}\n    }\n`;
      next = next.replace(/(buildTypes\s*\{)/, `${signingBlock}\n    $1`);
    } else if (!/signingConfigs\s*\{[\s\S]*?\brelease\s*\{/.test(next)) {
      next = next.replace(/(signingConfigs\s*\{)/, `$1\n${releaseConfigBody}`);
    }

    if (!/buildTypes\s*\{[\s\S]*?signingConfig\s+signingConfigs\.release/.test(next)) {
      const buildTypesIdx = next.search(/buildTypes\s*\{/);
      if (buildTypesIdx !== -1) {
        const before = next.slice(0, buildTypesIdx);
        const after = next.slice(buildTypesIdx).replace(
          /(release\s*\{)/,
          `$1\n            signingConfig signingConfigs.release`
        );
        next = before + after;
      }
    }
  }

  // Enable R8 code & resource shrinking in release builds (S6 / F8)
  if (/(buildTypes\s*\{[\s\S]*?release\s*\{)/.test(next)) {
    next = next.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{)/,
      (match) => {
        let block = match;
        if (!/minifyEnabled\s+true/.test(next.slice(next.search(/buildTypes\s*\{/)))) {
          block += `\n            minifyEnabled true`;
        }
        if (!/shrinkResources\s+true/.test(next.slice(next.search(/buildTypes\s*\{/)))) {
          block += `\n            shrinkResources true`;
        }
        return block;
      }
    );
  }
  next = next.replace(/minifyEnabled\s+false/g, 'minifyEnabled true');

  // AGP 9 removed legacy proguard-android.txt; always use proguard-android-optimize.txt
  next = next.replace(/proguard-android\.txt/g, 'proguard-android-optimize.txt');

  // Native Google Play Services account picker dependency (NativeGoogleAuthPlugin)
  if (!next.includes('play-services-auth')) {
    const depLine = '    implementation "com.google.android.gms:play-services-auth:21.3.0"';
    if (/dependencies\s*\{/.test(next)) {
      next = next.replace(/(dependencies\s*\{)/, `$1\n${depLine}`);
    } else {
      next += `\ndependencies {\n${depLine}\n}\n`;
    }
  }

  return next;
}

/**
 * Detects the highest Android SDK platform installed under `sdkRoot` (37 -> 36 -> 35).
 * Prevents Gradle from failing with `Failed to find target with hash string 'android-37'`
 * when `sdkmanager` could not install API 37 on a runner.
 */
export function detectInstalledCompileSdk(sdkRoot, existsFn = fs.existsSync) {
  if (sdkRoot) {
    if (
      existsFn(path.join(sdkRoot, 'platforms', 'android-37')) ||
      existsFn(path.join(sdkRoot, 'platforms', 'android-37.0'))
    ) {
      return 37;
    }
    if (existsFn(path.join(sdkRoot, 'platforms', 'android-36'))) {
      return 36;
    }
    if (existsFn(path.join(sdkRoot, 'platforms', 'android-35'))) {
      return 35;
    }
  }
  return 37;
}

/**
 * Ensures maximum device compatibility in `android/variables.gradle`.
 * Matches Capacitor 9's hard floor (minSdkVersion 26) and keeps a stable targetSdkVersion.
 */
export function patchVariablesGradle(varsContent, options = {}) {
  const { minSdk = 26, compileSdk = 37, targetSdk = 35 } = options;
  const safeTarget = Math.min(targetSdk, compileSdk);
  let next = varsContent;
  next = next.replace(/minSdkVersion\s*=\s*\d+/, `minSdkVersion = ${minSdk}`);
  next = next.replace(/compileSdkVersion\s*=\s*\d+/, `compileSdkVersion = ${compileSdk}`);
  next = next.replace(/targetSdkVersion\s*=\s*\d+/, `targetSdkVersion = ${safeTarget}`);
  return next;
}

/**
 * Ensures maximum hardware/storage compatibility in `AndroidManifest.xml`:
 *  - `android:installLocation="auto"` for low-storage phones
 *  - `android:allowBackup="false"` and `android:usesCleartextTraffic="false"` for security hardening (S6)
 *  - Strips legacy `android:extractNativeLibs` (AGP 9 requires `packaging.jniLibs.useLegacyPackaging` in build.gradle)
 *  - Marks optional sensors/hardware as `required="false"` so budget phones aren't blocked
 */
export function patchAndroidManifest(manifestContent) {
  let next = manifestContent;

  if (!next.includes('android:installLocation=')) {
    next = next.replace(
      /<manifest\b/,
      '<manifest android:installLocation="auto"'
    );
  }

  if (next.includes('android:allowBackup="true"')) {
    next = next.replace('android:allowBackup="true"', 'android:allowBackup="false"');
  } else if (!next.includes('android:allowBackup=')) {
    next = next.replace(/<application\b/, '<application android:allowBackup="false"');
  }

  if (next.includes('android:usesCleartextTraffic="true"')) {
    next = next.replace('android:usesCleartextTraffic="true"', 'android:usesCleartextTraffic="false"');
  } else if (!next.includes('android:usesCleartextTraffic=')) {
    next = next.replace(/<application\b/, '<application android:usesCleartextTraffic="false"');
  }

  next = next.replace(/\s+android:extractNativeLibs="[^"]*"/g, '');

  const requiredPermissions = [
    'android.permission.ACCESS_FINE_LOCATION',
    'android.permission.ACCESS_COARSE_LOCATION',
    'android.permission.RECEIVE_BOOT_COMPLETED',
    'android.permission.WAKE_LOCK',
    'android.permission.VIBRATE',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.FOREGROUND_SERVICE',
    'android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK',
    'android.permission.FOREGROUND_SERVICE_DATA_SYNC',
    'android.permission.SCHEDULE_EXACT_ALARM',
    'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    'android.permission.REQUEST_INSTALL_PACKAGES',
  ];
  const permLines = requiredPermissions
    .filter((p) => !next.includes(`android:name="${p}"`))
    .map((p) => `    <uses-permission android:name="${p}" />`);

  if (permLines.length > 0 && next.includes('</manifest>')) {
    next = next.replace('</manifest>', `${permLines.join('\n')}\n</manifest>`);
  }

  const optionalFeatures = [
    'android.hardware.sensor.compass',
    'android.hardware.location',
    'android.hardware.location.gps',
    'android.hardware.location.network',
    'android.hardware.touchscreen',
  ];
  const featureLines = optionalFeatures
    .filter((f) => !next.includes(`android:name="${f}"`))
    .map((f) => `    <uses-feature android:name="${f}" android:required="false" />`);

  if (featureLines.length > 0 && next.includes('</manifest>')) {
    next = next.replace('</manifest>', `${featureLines.join('\n')}\n</manifest>`);
  }

  if (!next.includes('AdhanPlaybackService') && next.includes('</application>')) {
    const components = `
        <receiver
            android:name=".AdhanAlarmReceiver"
            android:enabled="true"
            android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.QUICKBOOT_POWERON" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>

        <service
            android:name=".AdhanPlaybackService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="mediaPlayback" />`;
    next = next.replace('</application>', `${components}\n    </application>`);
  }

  if (!next.includes('MediaKeepAliveService') && next.includes('</application>')) {
    const keepAliveService = `
        <service
            android:name=".MediaKeepAliveService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="mediaPlayback|dataSync" />`;
    next = next.replace('</application>', `${keepAliveService}\n    </application>`);
  }

  if (!next.includes('androidx.core.content.FileProvider') && next.includes('</application>')) {
    const provider = `
        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>`;
    next = next.replace('</application>', `${provider}\n    </application>`);
  }

  if (!next.includes('android:host="shared"') && next.includes('</activity>')) {
    const deepLinkFilter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.isoromeo.faridhussain.reader" android:host="ayah" />
                <data android:scheme="com.isoromeo.faridhussain.reader" android:host="shared" />
                <data android:scheme="com.isoromeo.faridhussain.reader" android:host="reels" />
            </intent-filter>`;
    if (next.includes('android:scheme="com.isoromeo.faridhussain.reader"')) {
      next = next.replace(
        /<data\s+android:scheme="com\.isoromeo\.faridhussain\.reader"\s+android:host="ayah"\s*\/>/,
        `<data android:scheme="com.isoromeo.faridhussain.reader" android:host="ayah" />\n                <data android:scheme="com.isoromeo.faridhussain.reader" android:host="shared" />\n                <data android:scheme="com.isoromeo.faridhussain.reader" android:host="reels" />`
      );
    } else {
      next = next.replace('</activity>', `${deepLinkFilter}\n        </activity>`);
    }
  }

  if (!next.includes('android:host="iso-romeo.github.io"') && next.includes('</activity>')) {
    const appLinksFilter = `
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data
                    android:scheme="https"
                    android:host="iso-romeo.github.io"
                    android:pathPrefix="/FARIED-DOWNLOADER-APP" />
            </intent-filter>`;
    next = next.replace('</activity>', `${appLinksFilter}\n        </activity>`);
  }

  return next;
}

/**
 * Pure patcher for `android/app/src/main/res/values/styles.xml` and `values-night/styles.xml`.
 * Keeps the native launch window, status bar, and 3-button/gesture navigation bar matched
 * to Rawda's light (#EEF3EC) identity with dark icons from frame 0 before WebView paints.
 */
export function patchAndroidStyles(stylesContent, _isNight = false) {
  const bgColor = '#EEF3EC';
  const lightBars = 'true';
  const styleItems = [
    `        <item name="android:windowBackground">${bgColor}</item>`,
    `        <item name="android:statusBarColor">${bgColor}</item>`,
    `        <item name="android:navigationBarColor">${bgColor}</item>`,
    `        <item name="android:windowLightStatusBar">${lightBars}</item>`,
    `        <item name="android:windowLightNavigationBar" tools:targetApi="27">${lightBars}</item>`,
    `        <item name="android:navigationBarDividerColor" tools:targetApi="28">@android:color/transparent</item>`,
    `        <item name="android:enforceStatusBarContrast" tools:targetApi="29">false</item>`,
    `        <item name="android:enforceNavigationBarContrast" tools:targetApi="29">false</item>`,
  ];

  const base =
    stylesContent && stylesContent.includes('<resources')
      ? stylesContent
      : `<?xml version="1.0" encoding="utf-8"?>\n<resources xmlns:tools="http://schemas.android.com/tools">\n    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n        <item name="android:background">@drawable/splash</item>\n    </style>\n</resources>\n`;

  let next = base;
  if (!next.includes('xmlns:tools=')) {
    next = next.replace('<resources', '<resources xmlns:tools="http://schemas.android.com/tools"');
  }

  // Strip any previously managed bar items so re-runs stay idempotent
  const managedNames = [
    'android:windowBackground',
    'android:statusBarColor',
    'android:navigationBarColor',
    'android:windowLightStatusBar',
    'android:windowLightNavigationBar',
    'android:navigationBarDividerColor',
    'android:enforceStatusBarContrast',
    'android:enforceNavigationBarContrast',
  ];
  for (const name of managedNames) {
    const re = new RegExp(`\\s*<item\\s+name="${name}"[^>]*>[^<]*</item>`, 'g');
    next = next.replace(re, '');
  }

  const block = `\n${styleItems.join('\n')}\n    `;
  if (/<style\s+name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/.test(next)) {
    next = next.replace(
      /(<style\s+name="AppTheme\.NoActionBarLaunch"[^>]*>[\s\S]*?)(\s*<\/style>)/,
      `$1${block}</style>`
    );
  } else if (/<style\s+name="AppTheme\.NoActionBar"[\s\S]*?<\/style>/.test(next)) {
    next = next.replace(
      /(<style\s+name="AppTheme\.NoActionBar"[^>]*>[\s\S]*?)(\s*<\/style>)/,
      `$1${block}</style>`
    );
  } else {
    next = next.replace(
      '</resources>',
      `    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">\n${styleItems.join('\n')}\n    </style>\n</resources>`
    );
  }

  // Also apply matching bar tokens to AppTheme.NoActionBar if present separately
  if (
    /<style\s+name="AppTheme\.NoActionBarLaunch"/.test(next) &&
    /<style\s+name="AppTheme\.NoActionBar"[^>]*>[\s\S]*?<\/style>/.test(next)
  ) {
    next = next.replace(
      /(<style\s+name="AppTheme\.NoActionBar"[^>]*>[\s\S]*?)(\s*<\/style>)/,
      `$1${block}</style>`
    );
  }

  return next;
}

/**
 * Replaces Capacitor's default MainActivity.java with an edge-to-edge-ready version that:
 *  - registers NativeAdhanPlugin before super.onCreate()
 *  - bridges live WindowInsets (status bar + notch + 3-button/gesture nav bar) into CSS vars
 *    `--native-inset-top` and `--native-inset-bottom`
 *  - deep-links notification tap routes cleanly into the SPA router
 */
export function buildMainActivityJava() {
  return `package ${APP_ID};

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.webkit.WebView;

import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "MainActivity";
    public static final String ACTION_SILENCE_ALL_AUDIO = "com.isoromeo.faridhussain.reader.ACTION_SILENCE_ALL_AUDIO";
    public static final String ACTION_MEDIA_COMMAND = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_COMMAND";
    public static final String PREFS_POWER_SILENCE_KEY = "double_power_silence_enabled";
    private static final long DOUBLE_POWER_WINDOW_MS = 1500L;

    private float lastTopDp = -1f;
    private float lastBottomDp = -1f;
    private long lastScreenToggleAtMs = 0L;
    private boolean receiversRegistered = false;

    private final BroadcastReceiver silenceReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null) return;
            String action = intent.getAction();
            if (ACTION_MEDIA_COMMAND.equals(action)) {
                String cmd = intent.getStringExtra("command");
                if ("toggle".equals(cmd) || "stop".equals(cmd)) {
                    dispatchMediaCommandToWebView(cmd);
                }
                return;
            }
            if (ACTION_SILENCE_ALL_AUDIO.equals(action)) {
                dispatchPowerSilenceToWebView();
                return;
            }
            if (Intent.ACTION_SCREEN_OFF.equals(action) || Intent.ACTION_SCREEN_ON.equals(action)) {
                // Keep WebView JS/audio timers awake if background media playback is active
                if (MediaKeepAliveService.isRunning && bridge != null && bridge.getWebView() != null) {
                    try {
                        bridge.getWebView().resumeTimers();
                    } catch (Exception e) {
                        Log.w(TAG, "Failed to resume WebView timers on screen toggle", e);
                    }
                }
                SharedPreferences prefs = getSharedPreferences(AdhanAlarmReceiver.PREFS_NAME, Context.MODE_PRIVATE);
                boolean enabled = prefs.getBoolean(PREFS_POWER_SILENCE_KEY, true);
                if (!enabled) return;
                long now = SystemClock.elapsedRealtime();
                if (lastScreenToggleAtMs > 0L && (now - lastScreenToggleAtMs) <= DOUBLE_POWER_WINDOW_MS) {
                    lastScreenToggleAtMs = 0L;
                    stopServiceIfRunning();
                    dispatchPowerSilenceToWebView();
                } else {
                    lastScreenToggleAtMs = now;
                }
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeAdhanPlugin.class);
        registerPlugin(NativeGoogleAuthPlugin.class);
        registerPlugin(DeltaUpdatePlugin.class);
        super.onCreate(savedInstanceState);

        // If a verified lightweight delta bundle is installed, serve UI from it in-place
        String otaPath = DeltaUpdatePlugin.getActiveOtaPathIfValid(this);
        if (otaPath != null && bridge != null) {
            bridge.setServerBasePath(otaPath);
        }

        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        applyPersistedSystemBars();

        View root = findViewById(android.R.id.content);
        if (root != null) {
            ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
                Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
                );
                float density = getResources().getDisplayMetrics().density;
                if (density <= 0f) density = 1f;
                float topDp = Math.round((bars.top / density) * 10f) / 10f;
                float bottomDp = Math.round((bars.bottom / density) * 10f) / 10f;
                if (topDp != lastTopDp || bottomDp != lastBottomDp) {
                    lastTopDp = topDp;
                    lastBottomDp = bottomDp;
                    pushInsetsToWebView(topDp, bottomDp);
                }
                return insets;
            });
            ViewCompat.requestApplyInsets(root);
        }

        handleNotificationRoute(getIntent());
        registerSilenceReceivers();

        if (bridge != null && bridge.getWebView() != null) {
            if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) == 0) {
                WebView.setWebContentsDebuggingEnabled(false);
            }
            bridge.getWebView().getSettings().setGeolocationEnabled(true);
            bridge.getWebView().getSettings().setMediaPlaybackRequiresUserGesture(false);
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleNotificationRoute(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        applyPersistedSystemBars();
        if (bridge != null && bridge.getWebView() != null) {
            try {
                bridge.getWebView().resumeTimers();
            } catch (Exception e) {
                Log.w(TAG, "Failed to resume WebView timers onResume", e);
            }
        }
        if (lastTopDp >= 0f || lastBottomDp >= 0f) {
            pushInsetsToWebView(Math.max(0f, lastTopDp), Math.max(0f, lastBottomDp));
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        // Prevent Android WebView from throttling/pausing active Quran or Nasheed playback on screen lock
        if (MediaKeepAliveService.isRunning && bridge != null && bridge.getWebView() != null) {
            try {
                bridge.getWebView().onResume();
                bridge.getWebView().resumeTimers();
            } catch (Exception e) {
                Log.w(TAG, "Failed to keep WebView active onPause", e);
            }
        }
    }

    @Override
    public void onStop() {
        super.onStop();
        if (MediaKeepAliveService.isRunning && bridge != null && bridge.getWebView() != null) {
            try {
                bridge.getWebView().resumeTimers();
            } catch (Exception e) {
                Log.w(TAG, "Failed to keep WebView timers active onStop", e);
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyPersistedSystemBars();
        }
    }

    private void applyPersistedSystemBars() {
        try {
            SharedPreferences prefs = getSharedPreferences(AdhanAlarmReceiver.PREFS_NAME, Context.MODE_PRIVATE);
            int uiNight = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
            boolean systemIsDark = (uiNight == Configuration.UI_MODE_NIGHT_YES);
            String defaultHex = "#EEF3EC";
            String statusHex = prefs.getString("sys_bar_status_color", defaultHex);
            String navHex = prefs.getString("sys_bar_nav_color", statusHex);
            boolean isDark = prefs.contains("sys_bar_is_dark")
                ? prefs.getBoolean("sys_bar_is_dark", systemIsDark)
                : systemIsDark;
            int statusColor = Color.parseColor(statusHex);
            int navColor = Color.parseColor(navHex);
            NativeAdhanPlugin.applyWindowSystemBars(getWindow(), statusColor, navColor, isDark);
        } catch (Exception e) {
            Log.w(TAG, "Failed to apply persisted system bars", e);
        }
    }

    @Override
    public void onDestroy() {
        if (receiversRegistered) {
            try {
                unregisterReceiver(silenceReceiver);
            } catch (Exception e) {
                Log.w(TAG, "Failed to unregister silenceReceiver", e);
            }
            receiversRegistered = false;
        }
        super.onDestroy();
    }

    private void registerSilenceReceivers() {
        if (receiversRegistered) return;
        try {
            IntentFilter filter = new IntentFilter();
            filter.addAction(ACTION_SILENCE_ALL_AUDIO);
            filter.addAction(ACTION_MEDIA_COMMAND);
            filter.addAction(Intent.ACTION_SCREEN_OFF);
            filter.addAction(Intent.ACTION_SCREEN_ON);
            ContextCompat.registerReceiver(this, silenceReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED);
            receiversRegistered = true;
        } catch (Exception e) {
            Log.w(TAG, "Failed to register silenceReceiver", e);
        }
    }

    private void stopServiceIfRunning() {
        try {
            Intent stopSvc = new Intent(this, AdhanPlaybackService.class);
            stopSvc.setAction(AdhanPlaybackService.ACTION_STOP);
            startService(stopSvc);
        } catch (Exception e) {
            Log.w(TAG, "Failed to stop AdhanPlaybackService", e);
        }
        try {
            Intent stopMedia = new Intent(this, MediaKeepAliveService.class);
            stopMedia.setAction(MediaKeepAliveService.ACTION_STOP);
            startService(stopMedia);
        } catch (Exception e) {
            Log.w(TAG, "Failed to stop MediaKeepAliveService", e);
        }
    }

    private void dispatchPowerSilenceToWebView() {
        if (bridge == null) return;
        WebView webView = bridge.getWebView();
        if (webView == null) return;
        String js = "window.dispatchEvent(new CustomEvent('fareed:power-silence'));";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void dispatchMediaCommandToWebView(String command) {
        if (bridge == null) return;
        WebView webView = bridge.getWebView();
        if (webView == null) return;
        String safe = "stop".equals(command) ? "stop" : "toggle";
        String js = "window.dispatchEvent(new CustomEvent('fareed:media-command',{detail:'" + safe + "'}));";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void pushInsetsToWebView(float topDp, float bottomDp) {
        if (bridge == null) return;
        WebView webView = bridge.getWebView();
        if (webView == null) return;
        String js = "document.documentElement.style.setProperty('--native-inset-top','" + topDp + "px');"
            + "document.documentElement.style.setProperty('--native-inset-bottom','" + bottomDp + "px');";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private void handleNotificationRoute(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra("route");
        String rawDeepLink = null;
        if ((route == null || route.isEmpty()) && intent.getData() != null) {
            android.net.Uri uri = intent.getData();
            rawDeepLink = uri.toString();
            String scheme = uri.getScheme();
            String host = uri.getHost();
            String path = uri.getPath();
            String query = uri.getEncodedQuery();
            if ("com.isoromeo.faridhussain.reader".equals(scheme)) {
                if ("ayah".equals(host) && path != null && path.matches("^/\\\\d+/\\\\d+$")) {
                    route = "/ayah" + path;
                } else if ("shared".equals(host)) {
                    route = (query != null && !query.isEmpty()) ? "/shared?" + query : "/shared";
                } else if ("reels".equals(host)) {
                    route = (query != null && !query.isEmpty()) ? "/reels?" + query : "/reels";
                }
            } else if ("https".equals(scheme) && "iso-romeo.github.io".equals(host)) {
                String rel = (path != null && path.startsWith("/FARIED-DOWNLOADER-APP"))
                    ? path.substring("/FARIED-DOWNLOADER-APP".length())
                    : (path != null ? path : "/");
                if (rel.isEmpty()) rel = "/";
                if (!"/download.html".equals(rel) && !rel.startsWith("/assets/")) {
                    route = (query != null && !query.isEmpty()) ? rel + "?" + query : rel;
                }
            }
        }
        if (bridge == null) return;
        WebView webView = bridge.getWebView();
        if (webView == null) return;
        if (rawDeepLink != null && !rawDeepLink.isEmpty() && route != null) {
            String safeUrlJson = org.json.JSONObject.quote(rawDeepLink);
            String eventJs = "window.__PENDING_DEEP_LINK__ = " + safeUrlJson + "; window.dispatchEvent(new CustomEvent('fareed:deep-link',{detail:" + safeUrlJson + "}));";
            webView.postDelayed(() -> webView.evaluateJavascript(eventJs, null), 250L);
            webView.postDelayed(() -> webView.evaluateJavascript(eventJs, null), 1200L);
        }
        if (route == null || route.isEmpty() || !route.startsWith("/")) return;
        String safeJson = org.json.JSONObject.quote(route);
        String js = "window.history.pushState({}, '', " + safeJson + "); window.dispatchEvent(new PopStateEvent('popstate'));";
        webView.postDelayed(() -> webView.evaluateJavascript(js, null), 600L);
    }
}
`;
}

function copyDirectoryFiles(srcDir, dstDir, extension) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(dstDir, { recursive: true });
  let count = 0;
  for (const file of fs.readdirSync(srcDir)) {
    if (extension && !file.endsWith(extension)) continue;
    fs.copyFileSync(path.join(srcDir, file), path.join(dstDir, file));
    count++;
  }
  return count;
}

export function computeVersionCode(env = process.env) {
  const explicit = Number(env.ANDROID_VERSION_CODE);
  if (Number.isInteger(explicit) && explicit > 1) return explicit;
  const runNumber = Number(env.GITHUB_RUN_NUMBER);
  if (Number.isInteger(runNumber) && runNumber > 0) return 2000 + runNumber;
  return 2000;
}

function main() {
  const root = process.cwd();
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const gradlePath = path.join(root, 'android/app/build.gradle');
  if (!fs.existsSync(gradlePath)) {
    throw new Error(`Missing ${gradlePath}. Run "npx cap add android" first.`);
  }

  const versionCode = computeVersionCode(process.env);
  const versionName = pkg.version || '2.0.0';
  const ksPath = path.join(root, 'android/app/release.keystore');
  const enableReleaseSigning = fs.existsSync(ksPath) && Boolean(process.env.KEYSTORE_PASS);

  const raw = fs.readFileSync(gradlePath, 'utf8');
  const updated = patchBuildGradle(raw, {
    applicationId: APP_ID,
    versionCode,
    versionName,
    enableReleaseSigning,
    storeFilePath: 'release.keystore',
  });
  fs.writeFileSync(gradlePath, updated, 'utf8');

  const sdkRoot =
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    '/usr/local/lib/android/sdk';
  const resolvedCompileSdk = detectInstalledCompileSdk(sdkRoot);
  const resolvedTargetSdk = Math.min(35, resolvedCompileSdk);
  const resolvedMinSdk = 26;

  const varsPath = path.join(root, 'android/variables.gradle');
  if (fs.existsSync(varsPath)) {
    fs.writeFileSync(
      varsPath,
      patchVariablesGradle(fs.readFileSync(varsPath, 'utf8'), {
        minSdk: resolvedMinSdk,
        compileSdk: resolvedCompileSdk,
        targetSdk: resolvedTargetSdk,
      }),
      'utf8'
    );
  }

  const manifestPath = path.join(root, 'android/app/src/main/AndroidManifest.xml');
  if (fs.existsSync(manifestPath)) {
    fs.writeFileSync(
      manifestPath,
      patchAndroidManifest(fs.readFileSync(manifestPath, 'utf8')),
      'utf8'
    );
  }

  // Match Android native launch/system bars in both day and night styles.xml
  const stylesLightPath = path.join(root, 'android/app/src/main/res/values/styles.xml');
  if (fs.existsSync(stylesLightPath)) {
    fs.writeFileSync(
      stylesLightPath,
      patchAndroidStyles(fs.readFileSync(stylesLightPath, 'utf8'), false),
      'utf8'
    );
  }
  const stylesNightDir = path.join(root, 'android/app/src/main/res/values-night');
  fs.mkdirSync(stylesNightDir, { recursive: true });
  const stylesNightPath = path.join(stylesNightDir, 'styles.xml');
  const existingNight = fs.existsSync(stylesNightPath)
    ? fs.readFileSync(stylesNightPath, 'utf8')
    : '';
  fs.writeFileSync(stylesNightPath, patchAndroidStyles(existingNight, false), 'utf8');

  // Generate adaptive VectorDrawable launcher icons (Section 12: #0E4F3D bg, safe zone 66/108dp, monochrome)
  const drawableDir = path.join(root, 'android/app/src/main/res/drawable');
  const mipmapAnyDir = path.join(root, 'android/app/src/main/res/mipmap-anydpi-v26');
  fs.mkdirSync(drawableDir, { recursive: true });
  fs.mkdirSync(mipmapAnyDir, { recursive: true });
  fs.writeFileSync(
    path.join(drawableDir, 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">\n    <path android:fillColor="#0E4F3D" android:pathData="M0,0h108v108h-108z"/>\n</vector>\n`,
    'utf8'
  );
  const fgVector = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="512" android:viewportHeight="512">
    <group android:pivotX="256" android:pivotY="256" android:scaleX="0.62" android:scaleY="0.62">
        <path android:fillColor="#F6F0DF" android:pathData="M122,424V214C122,146 196,116 256,70C316,116 390,146 390,214V424Z"/>
        <path android:fillColor="#0A3A2D" android:pathData="M148,424V222C148,166 208,138 256,102C304,138 364,166 364,222V424Z"/>
        <path android:strokeColor="#E9B94F" android:strokeWidth="8" android:pathData="M256,104V190"/>
        <path android:strokeColor="#F2C661" android:strokeWidth="16" android:strokeLineCap="round" android:pathData="M224,194H288"/>
        <path android:strokeColor="#F2C661" android:strokeWidth="14" android:strokeLineCap="round" android:pathData="M232,200C232,236 190,250 190,298C190,338 219,366 256,366C293,366 322,338 322,298C322,250 280,236 280,200"/>
        <path android:strokeColor="#FFE29A" android:strokeWidth="11" android:strokeLineCap="round" android:pathData="M224,291V309M240,280V320M256,262V336M272,280V320M288,291V309"/>
        <path android:strokeColor="#F2C661" android:strokeWidth="12" android:strokeLineCap="round" android:pathData="M228,390H284M240,370L234,390M272,370L278,390"/>
        <path android:strokeColor="#F6F0DF" android:strokeWidth="14" android:strokeLineCap="round" android:pathData="M104,428H408"/>
    </group>
</vector>
`;
  const monoVector = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="512" android:viewportHeight="512">
    <group android:pivotX="256" android:pivotY="256" android:scaleX="0.62" android:scaleY="0.62">
        <path android:strokeColor="#000000" android:strokeWidth="16" android:strokeLineJoin="round" android:pathData="M122,424V214C122,146 196,116 256,70C316,116 390,146 390,214V424Z"/>
        <path android:strokeColor="#000000" android:strokeWidth="14" android:strokeLineCap="round" android:pathData="M256,104V190M224,194H288M232,200C232,236 190,250 190,298C190,338 219,366 256,366C293,366 322,338 322,298C322,250 280,236 280,200"/>
        <path android:strokeColor="#000000" android:strokeWidth="12" android:strokeLineCap="round" android:pathData="M224,291V309M240,280V320M256,262V336M272,280V320M288,291V309M104,428H408"/>
    </group>
</vector>
`;
  fs.writeFileSync(path.join(drawableDir, 'ic_launcher_foreground.xml'), fgVector, 'utf8');
  fs.writeFileSync(path.join(drawableDir, 'ic_launcher_monochrome.xml'), monoVector, 'utf8');
  const adaptiveXml = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@drawable/ic_launcher_background" />\n    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />\n</adaptive-icon>\n`;
  fs.writeFileSync(path.join(mipmapAnyDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
  fs.writeFileSync(path.join(mipmapAnyDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

  // Ensure res/xml/file_paths.xml exposes cache/updates/ for in-app FileProvider APK installation
  const xmlDir = path.join(root, 'android/app/src/main/res/xml');
  fs.mkdirSync(xmlDir, { recursive: true });
  const filePathsXml = path.join(xmlDir, 'file_paths.xml');
  const existingXml = fs.existsSync(filePathsXml) ? fs.readFileSync(filePathsXml, 'utf8') : '';
  if (!existingXml.includes('cache-path')) {
    const nextXml = existingXml.includes('</paths>')
      ? existingXml.replace(
          '</paths>',
          '    <cache-path name="apk_updates" path="updates/" />\n    <external-path name="external_files" path="." />\n</paths>'
        )
      : `<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n    <cache-path name="apk_updates" path="updates/" />\n    <files-path name="app_files" path="." />\n    <external-path name="external_files" path="." />\n</paths>\n`;
    fs.writeFileSync(filePathsXml, nextXml, 'utf8');
  }

  // Copy native Java alarm/foreground service/plugin classes & updated MainActivity.java
  const javaDstDir = path.join(root, 'android/app/src/main/java/com/isoromeo/faridhussain/reader');
  const javaCount = copyDirectoryFiles(path.join(root, 'scripts/android-native'), javaDstDir, '.java');
  fs.mkdirSync(javaDstDir, { recursive: true });
  const rawUpdatePubKey = String(process.env.UPDATE_PUBLIC_KEY || '');
  if (rawUpdatePubKey.trim()) {
    const spkiB64 = rawUpdatePubKey
      .replace(/-----BEGIN PUBLIC KEY-----/g, '')
      .replace(/-----END PUBLIC KEY-----/g, '')
      .replace(/\\n/g, '')
      .replace(/\s+/g, '')
      .trim();
    const copiedDeltaPath = path.join(javaDstDir, 'DeltaUpdatePlugin.java');
    if (spkiB64 && fs.existsSync(copiedDeltaPath)) {
      const src = fs.readFileSync(copiedDeltaPath, 'utf8');
      fs.writeFileSync(
        copiedDeltaPath,
        src.replace(
          'private static final String UPDATE_PUBLIC_KEY_SPKI_B64 = "";',
          `private static final String UPDATE_PUBLIC_KEY_SPKI_B64 = "${spkiB64}";`
        ),
        'utf8'
      );
    }
  }
  fs.writeFileSync(path.join(javaDstDir, 'MainActivity.java'), buildMainActivityJava(), 'utf8');

  // Bundle local Adhan MP3s into Android res/raw/ for instant zero-lag offline playback.
  // Spoken Azkar MP3s are intentionally excluded so Azkar reminders remain silent text-only.
  const rawDstDir = path.join(root, 'android/app/src/main/res/raw');
  const adhanAudioCount = copyDirectoryFiles(path.join(root, 'public/audio/adhan'), rawDstDir, '.mp3');
  const azkarAudioCount = 0;

  // Bundled Quran recitations remain strictly inside WebView assets (dist/audio/recitations/) to avoid duplicating bytes in APK
  const recitationsSrcDir = path.join(root, 'public/audio/recitations');
  const bundledRecitationAudioCount = fs.existsSync(recitationsSrcDir)
    ? fs.readdirSync(recitationsSrcDir).filter((f) => /\.(mp3|m4a|ogg|opus|wav)$/i.test(f)).length
    : 0;

  console.log(
    JSON.stringify({
      ok: true,
      applicationId: APP_ID,
      versionCode,
      versionName,
      universalAbi: true,
      minSdkVersion: resolvedMinSdk,
      compileSdkVersion: resolvedCompileSdk,
      targetSdkVersion: resolvedTargetSdk,
      releaseSigningConfigured: enableReleaseSigning,
      nativeJavaClasses: javaCount,
      rawAdhanAudioCount: adhanAudioCount,
      rawAzkarAudioCount: azkarAudioCount,
      bundledRecitationAudioCount,
    })
  );
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  main();
}
