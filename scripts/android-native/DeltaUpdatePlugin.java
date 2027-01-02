package com.isoromeo.faridhussain.reader;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Log;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Enumeration;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.util.zip.ZipInputStream;

/**
 * In-place updater supporting:
 * 1) Lightweight delta web-bundle updates (~3-4 MB) with SHA-256 verification and true auto-restart.
 * 2) Full APK download with progress, REQUEST_INSTALL_PACKAGES permission check/prompt,
 *    and direct FileProvider installation intent inside the app.
 */
@CapacitorPlugin(name = "DeltaUpdate")
public class DeltaUpdatePlugin extends Plugin {
    private static final String TAG = "DeltaUpdatePlugin";
    public static final String PREFS_NAME = "fareed_delta_update_v1";
    public static final String KEY_OTA_VERSION_CODE = "ota_version_code";
    public static final String KEY_OTA_VERSION_NAME = "ota_version_name";
    public static final String KEY_OTA_PENDING_VERIFY = "ota_pending_verify";
    public static final String KEY_OTA_PREV_VERSION_CODE = "ota_prev_version_code";
    public static final String KEY_OTA_PREV_VERSION_NAME = "ota_prev_version_name";
    public static final String OTA_DIR_NAME = "ota_web_bundle";
    private static final String CANONICAL_RELEASES_PREFIX =
        "https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP/releases/download/";
    // Injected at release build time from UPDATE_PUBLIC_KEY (SPKI DER Base64 for ECDSA P-256).
    private static final String UPDATE_PUBLIC_KEY_SPKI_B64 = "";

    private static final int MAX_REDIRECTS = 6;
    private static Handler rollbackHandler;
    private static Runnable rollbackRunnable;

    public static long getInstalledNativeVersionCode(Context context) {
        try {
            PackageInfo pi = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                return pi.getLongVersionCode();
            }
            return pi.versionCode;
        } catch (Exception e) {
            Log.w(TAG, "Failed to read installed native versionCode", e);
            return 0L;
        }
    }

    public static void cleanupDownloadedApks(Context context) {
        File updatesDir = new File(context.getCacheDir(), "updates");
        if (!updatesDir.exists()) return;
        File[] files = updatesDir.listFiles();
        if (files == null) return;
        for (File f : files) {
            if (f.getName().endsWith(".apk")) {
                f.delete();
            }
        }
    }

    private static void rollbackToBackup(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        File liveDir = new File(context.getFilesDir(), OTA_DIR_NAME);
        File backupDir = new File(context.getFilesDir(), OTA_DIR_NAME + "_backup");
        deleteRecursive(liveDir);
        if (backupDir.exists() && new File(backupDir, "index.html").exists()) {
            backupDir.renameTo(liveDir);
            int prevCode = prefs.getInt(KEY_OTA_PREV_VERSION_CODE, 0);
            String prevName = prefs.getString(KEY_OTA_PREV_VERSION_NAME, "");
            prefs.edit()
                .putInt(KEY_OTA_VERSION_CODE, prevCode)
                .putString(KEY_OTA_VERSION_NAME, prevName)
                .putBoolean(KEY_OTA_PENDING_VERIFY, false)
                .apply();
        } else {
            deleteRecursive(backupDir);
            prefs.edit().clear().apply();
        }
    }

    public static String getActiveOtaPathIfValid(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int otaCode = prefs.getInt(KEY_OTA_VERSION_CODE, 0);
        long nativeCode = getInstalledNativeVersionCode(context);
        File otaDir = new File(context.getFilesDir(), OTA_DIR_NAME);
        File backupDir = new File(context.getFilesDir(), OTA_DIR_NAME + "_backup");
        File indexFile = new File(otaDir, "index.html");

        if (otaCode <= 0 || !indexFile.exists() || !indexFile.isFile()) {
            return null;
        }
        if (nativeCode >= otaCode) {
            deleteRecursive(otaDir);
            deleteRecursive(backupDir);
            cleanupDownloadedApks(context);
            prefs.edit().clear().apply();
            return null;
        }
        if (prefs.getBoolean(KEY_OTA_PENDING_VERIFY, false)) {
            if (rollbackHandler == null) {
                rollbackHandler = new Handler(Looper.getMainLooper());
            }
            if (rollbackRunnable != null) {
                rollbackHandler.removeCallbacks(rollbackRunnable);
            }
            final Context appCtx = context.getApplicationContext();
            rollbackRunnable = () -> {
                SharedPreferences p = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                if (p.getBoolean(KEY_OTA_PENDING_VERIFY, false)) {
                    Log.w(TAG, "Delta bundle did not confirm health within 10s — rolling back.");
                    rollbackToBackup(appCtx);
                }
            };
            rollbackHandler.postDelayed(rollbackRunnable, 10_000L);
        }
        return otaDir.getAbsolutePath();
    }

    @PluginMethod
    public void confirmDeltaUpdateHealthy(PluginCall call) {
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (rollbackHandler != null && rollbackRunnable != null) {
            rollbackHandler.removeCallbacks(rollbackRunnable);
            rollbackRunnable = null;
        }
        if (prefs.getBoolean(KEY_OTA_PENDING_VERIFY, false)) {
            prefs.edit().putBoolean(KEY_OTA_PENDING_VERIFY, false).apply();
            deleteRecursive(new File(context.getFilesDir(), OTA_DIR_NAME + "_backup"));
        }
        cleanupDownloadedApks(context);
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void getAppVersionInfo(PluginCall call) {
        Context context = getContext();
        long nativeCode = getInstalledNativeVersionCode(context);
        String nativeName = "2.0.0";
        try {
            PackageInfo pi = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            if (pi.versionName != null) nativeName = pi.versionName;
        } catch (Exception e) {
            Log.w(TAG, "Failed to read installed native versionName", e);
        }

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        int otaCode = prefs.getInt(KEY_OTA_VERSION_CODE, 0);
        String otaName = prefs.getString(KEY_OTA_VERSION_NAME, "");
        boolean otaActive = getActiveOtaPathIfValid(context) != null;

        JSObject ret = new JSObject();
        ret.put("nativeVersionCode", nativeCode);
        ret.put("nativeVersionName", nativeName);
        ret.put("otaVersionCode", otaActive ? otaCode : 0);
        ret.put("otaVersionName", otaActive ? otaName : "");
        ret.put("effectiveVersionCode", otaActive ? Math.max(nativeCode, otaCode) : nativeCode);
        ret.put("effectiveVersionName", otaActive && !otaName.isEmpty() ? otaName : nativeName);
        call.resolve(ret);
    }

    @PluginMethod
    public void canRequestInstallPackages(PluginCall call) {
        boolean allowed = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                allowed = getContext().getPackageManager().canRequestPackageInstalls();
            } catch (Exception e) {
                Log.w(TAG, "Failed to check canRequestPackageInstalls", e);
                allowed = false;
            }
        }
        JSObject ret = new JSObject();
        ret.put("allowed", allowed);
        call.resolve(ret);
    }

    @PluginMethod
    public void openInstallPermissionSettings(PluginCall call) {
        boolean opened = false;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                opened = true;
            } else {
                opened = true;
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to open unknown app sources settings", e);
            try {
                Intent fallback = new Intent(Settings.ACTION_SECURITY_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
                opened = true;
            } catch (Exception fallbackErr) {
                Log.w(TAG, "Failed to open fallback security settings", fallbackErr);
                opened = false;
            }
        }
        JSObject ret = new JSObject();
        ret.put("opened", opened);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearDeltaUpdate(PluginCall call) {
        Context context = getContext();
        File otaDir = new File(context.getFilesDir(), OTA_DIR_NAME);
        deleteRecursive(otaDir);
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit().clear().apply();
        JSObject ret = new JSObject();
        ret.put("cleared", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void restartApp(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("ok", true);
        call.resolve(ret);
        scheduleCleanAppRestart(getContext());
    }

    private void scheduleCleanAppRestart(Context context) {
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            try {
                Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
                if (launch == null) {
                    launch = new Intent(context, MainActivity.class);
                }
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                PendingIntent pi = PendingIntent.getActivity(
                    context,
                    9944,
                    launch,
                    PendingIntent.FLAG_CANCEL_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
                if (am != null) {
                    am.set(AlarmManager.RTC, System.currentTimeMillis() + 350L, pi);
                }
                if (getActivity() != null) {
                    Intent restart = Intent.makeRestartActivityTask(launch.getComponent());
                    context.startActivity(restart);
                }
            } catch (Exception e) {
                Log.w(TAG, "Failed to restart activity task cleanly", e);
                try {
                    if (bridge != null && bridge.getWebView() != null) {
                        bridge.getWebView().reload();
                        return;
                    }
                } catch (Exception reloadErr) {
                    Log.w(TAG, "Failed to reload WebView during restart fallback", reloadErr);
                }
            }
            Runtime.getRuntime().exit(0);
        }, 450L);
    }

    @PluginMethod
    public void downloadAndInstallApk(PluginCall call) {
        String rawUrl = call.getString("downloadUrl", "");
        String downloadUrl = rawUrl != null ? rawUrl.trim() : "";
        String rawSha = call.getString("sha256", "");
        String expectedSha = rawSha != null ? rawSha.trim().toLowerCase() : "";

        if (!isTrustedHttpsUpdateUrl(downloadUrl)) {
            call.reject("رابط التحديث غير موثوق أو غير صالح.");
            return;
        }
        if (!isValidSha256Hex(expectedSha)) {
            call.reject("تعذر التحقق من سلامة حزمة التحديث (بصمة التحقق مفقودة أو غير صالحة).");
            return;
        }
        String apkSignature = call.getString("signature", "");
        String apkSignedPayload = call.getString("signedPayload", "");
        if (!verifyUpdateSignatureIfConfigured(apkSignedPayload, apkSignature)) {
            call.reject("تم رفض التحديث: توقيع الحزمة الرقمي غير صالح.");
            return;
        }

        Context context = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            boolean allowed = false;
            try {
                allowed = context.getPackageManager().canRequestPackageInstalls();
            } catch (Exception e) {
                Log.w(TAG, "Failed to verify install permission before APK download", e);
            }
            if (!allowed) {
                JSObject ret = new JSObject();
                ret.put("ok", false);
                ret.put("needsPermission", true);
                ret.put("message", "يرجى السماح للتطبيق بتثبيت التحديثات من الإعدادات ثم المحاولة مرة أخرى.");
                call.resolve(ret);
                return;
            }
        }

        String rawVersionName = call.getString("versionName", "latest");
        String safeVersion = (rawVersionName != null ? rawVersionName : "latest")
            .trim()
            .replaceAll("^[vV]", "")
            .replaceAll("[^0-9A-Za-z._-]", "");
        if (safeVersion.isEmpty()) safeVersion = "latest";
        final String targetApkFileName = "FareedHusseinQuran-v" + safeVersion + ".apk";

        new Thread(() -> {
            File updatesDir = new File(context.getCacheDir(), "updates");
            if (!updatesDir.exists()) updatesDir.mkdirs();
            File[] stale = updatesDir.listFiles();
            if (stale != null) {
                for (File f : stale) {
                    if (f.getName().endsWith(".apk")) f.delete();
                }
            }
            File apkFile = new File(updatesDir, targetApkFileName);

            try {
                if (apkFile.exists()) apkFile.delete();
                emitProgress(1, "downloading", "جاري الاتصال بخادم التحديثات...");
                String actualSha = downloadWithShaRetry(
                    downloadUrl,
                    apkFile,
                    expectedSha,
                    92,
                    "جاري تنزيل التحديث",
                    "ملف التثبيت"
                );
                if (!actualSha.equalsIgnoreCase(expectedSha)) {
                    throw new IOException(formatShaMismatchMessage(expectedSha, actualSha));
                }

                emitProgress(100, "done", "اكتمل التنزيل — جاري فتح مثبّت التحديث...");

                new Handler(Looper.getMainLooper()).post(() -> {
                    try {
                        Uri apkUri = FileProvider.getUriForFile(
                            context,
                            context.getPackageName() + ".fileprovider",
                            apkFile
                        );
                        Intent installIntent = new Intent(Intent.ACTION_VIEW);
                        installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                        installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        context.startActivity(installIntent);

                        JSObject ret = new JSObject();
                        ret.put("ok", true);
                        ret.put("message", "تم تجهيز التحديث — اضغط «تثبيت» لإكمال الترقية.");
                        call.resolve(ret);
                    } catch (Exception ex) {
                        call.reject("تعذر فتح مثبّت النظام: " + (ex.getMessage() != null ? ex.getMessage() : "خطأ غير متوقع"));
                    }
                });
            } catch (Exception e) {
                if (apkFile.exists()) apkFile.delete();
                new Handler(Looper.getMainLooper()).post(() ->
                    call.reject("تعذر تنزيل التحديث: " + (e.getMessage() != null ? e.getMessage() : "خطأ في الشبكة"))
                );
            }
        }).start();
    }

    @PluginMethod
    public void applyDeltaUpdate(PluginCall call) {
        String rawDownloadUrl = call.getString("downloadUrl", "");
        String downloadUrl = rawDownloadUrl != null ? rawDownloadUrl.trim() : "";
        String rawSha256 = call.getString("sha256", "");
        String expectedSha256 = rawSha256 != null ? rawSha256.trim().toLowerCase() : "";
        Integer rawTargetVersionCode = call.getInt("versionCode", 0);
        int targetVersionCode = rawTargetVersionCode != null ? rawTargetVersionCode : 0;
        String rawTargetVersionName = call.getString("versionName", "");
        String targetVersionName = rawTargetVersionName != null ? rawTargetVersionName : "";

        if (!isTrustedHttpsUpdateUrl(downloadUrl)) {
            call.reject("رابط التحديث غير موثوق أو غير صالح.");
            return;
        }
        if (!isValidSha256Hex(expectedSha256)) {
            call.reject("تعذر التحقق من سلامة حزمة التحديث (بصمة التحقق مفقودة أو غير صالحة).");
            return;
        }
        if (targetVersionCode <= 0) {
            call.reject("رقم الإصدار غير صالح.");
            return;
        }
        String deltaSignature = call.getString("signature", "");
        String deltaSignedPayload = call.getString("signedPayload", "");
        if (!verifyUpdateSignatureIfConfigured(deltaSignedPayload, deltaSignature)) {
            call.reject("تم رفض التحديث: توقيع الحزمة الرقمي غير صالح.");
            return;
        }

        Context context = getContext();
        SharedPreferences checkPrefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        long currentVersionCode = Math.max(
            getInstalledNativeVersionCode(context),
            checkPrefs.getInt(KEY_OTA_VERSION_CODE, 0)
        );
        if (targetVersionCode <= currentVersionCode) {
            call.reject("تم رفض التحديث: لا يُسمح بالرجوع لإصدار أقدم أو مماثل.");
            return;
        }
        new Thread(() -> {
            File cacheDir = context.getCacheDir();
            File[] cachedFiles = cacheDir.listFiles();
            if (cachedFiles != null) {
                for (File f : cachedFiles) {
                    if (f.getName().startsWith("delta_update") && f.getName().endsWith(".zip")) {
                        f.delete();
                    }
                }
            }
            File zipFile = new File(cacheDir, "delta_update_pkg.zip");
            File stagingDir = new File(context.getFilesDir(), OTA_DIR_NAME + "_staging");
            File liveDir = new File(context.getFilesDir(), OTA_DIR_NAME);
            File backupDir = new File(context.getFilesDir(), OTA_DIR_NAME + "_backup");

            try {
                emitProgress(1, "downloading", "جاري الاتصال بخادم التحديثات...");
                String actualSha = downloadWithShaRetry(
                    downloadUrl,
                    zipFile,
                    expectedSha256,
                    80,
                    "جاري تنزيل ملفات التحديث",
                    "حزمة التحديث"
                );
                if (!actualSha.equalsIgnoreCase(expectedSha256)) {
                    throw new IOException(formatShaMismatchMessage(expectedSha256, actualSha));
                }

                emitProgress(88, "extracting", "جاري استبدال ملفات التطبيق الجديدة...");
                deleteRecursive(stagingDir);
                if (!stagingDir.mkdirs() && !stagingDir.exists()) {
                    throw new IOException("Failed to create staging directory.");
                }
                unzipSafely(zipFile, stagingDir);

                File indexCheck = new File(stagingDir, "index.html");
                if (!indexCheck.exists() || !indexCheck.isFile()) {
                    throw new IOException("Delta bundle missing index.html.");
                }

                emitProgress(94, "audio", "جاري ربط الملفات الصوتية المحلية...");
                File audioOut = new File(stagingDir, "audio");
                if (!audioOut.exists()) {
                    copyBundledAudioFromApk(context, stagingDir);
                }

                deleteRecursive(backupDir);
                if (liveDir.exists()) {
                    liveDir.renameTo(backupDir);
                }
                if (!stagingDir.renameTo(liveDir)) {
                    if (backupDir.exists()) backupDir.renameTo(liveDir);
                    throw new IOException("Failed to activate new delta bundle.");
                }
                zipFile.delete();

                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                int prevCode = prefs.getInt(KEY_OTA_VERSION_CODE, 0);
                String prevName = prefs.getString(KEY_OTA_VERSION_NAME, "");
                prefs.edit()
                    .putInt(KEY_OTA_PREV_VERSION_CODE, prevCode)
                    .putString(KEY_OTA_PREV_VERSION_NAME, prevName)
                    .putInt(KEY_OTA_VERSION_CODE, targetVersionCode)
                    .putString(KEY_OTA_VERSION_NAME, targetVersionName)
                    .putBoolean(KEY_OTA_PENDING_VERIFY, true)
                    .apply();

                emitProgress(100, "done", "تم التحديث بنجاح — جاري إعادة تشغيل التطبيق...");

                new Handler(Looper.getMainLooper()).post(() -> {
                    JSObject ret = new JSObject();
                    ret.put("ok", true);
                    ret.put("versionCode", targetVersionCode);
                    ret.put("versionName", targetVersionName);
                    call.resolve(ret);
                    scheduleCleanAppRestart(context);
                });
            } catch (Exception e) {
                zipFile.delete();
                deleteRecursive(stagingDir);
                new Handler(Looper.getMainLooper()).post(() ->
                    call.reject("تعذر تثبيت التحديث الخفيف: " + (e.getMessage() != null ? e.getMessage() : "خطأ غير متوقع"))
                );
            }
        }).start();
    }

    private void emitProgress(int percent, String stage, String label) {
        JSObject data = new JSObject();
        data.put("percent", Math.max(0, Math.min(100, percent)));
        data.put("stage", stage);
        data.put("label", label);
        notifyListeners("deltaProgress", data);
    }

    private String downloadWithShaRetry(
        String initialUrl,
        File dest,
        String expectedSha,
        int maxPct,
        String prefixLabel,
        String fileLabel
    ) throws Exception {
        String actualSha = "";
        for (int attempt = 0; attempt < 2; attempt++) {
            String targetUrl = attempt == 0 ? initialUrl : appendCacheBuster(initialUrl);
            if (attempt > 0) {
                if (dest.exists()) dest.delete();
                emitProgress(2, "downloading", "إعادة تنزيل نسخة محدّثة من " + fileLabel + "...");
            }
            downloadFileFollowingRedirects(targetUrl, dest, maxPct, prefixLabel);
            if (!hasZipMagicBytes(dest)) {
                if (attempt == 0) continue;
                throw new IOException("الملف المحمّل غير مكتمل أو ليس حزمة تثبيت صالحة.");
            }
            emitProgress(Math.min(96, maxPct + 2), "verifying", "جاري التحقق من سلامة " + fileLabel + "...");
            actualSha = computeSha256(dest);
            if (actualSha.equalsIgnoreCase(expectedSha)) {
                return actualSha;
            }
        }
        return actualSha;
    }

    private static String appendCacheBuster(String rawUrl) {
        String sep = rawUrl.contains("?") ? "&" : "?";
        return rawUrl + sep + "cb=" + System.currentTimeMillis();
    }

    private static String formatShaMismatchMessage(String expected, String actual) {
        String expShort = expected != null && expected.length() >= 8 ? expected.substring(0, 8) : "?";
        String actShort = actual != null && actual.length() >= 8 ? actual.substring(0, 8) : "?";
        return "فشل التحقق من سلامة الملف (SHA-256: متوقع " + expShort + "، وصل " + actShort + "). أعد المحاولة أو استخدم التنزيل المباشر.";
    }

    private static boolean hasZipMagicBytes(File file) {
        if (file == null || !file.exists() || file.length() < 4) return false;
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] sig = new byte[4];
            if (fis.read(sig) != 4) return false;
            return sig[0] == 0x50 && sig[1] == 0x4B && sig[2] == 0x03 && sig[3] == 0x04;
        } catch (Exception e) {
            Log.w(TAG, "Failed to read zip magic bytes", e);
            return false;
        }
    }

    private void downloadFileFollowingRedirects(
        String initialUrl,
        File dest,
        int maxPct,
        String prefixLabel
    ) throws IOException {
        String currentUrl = initialUrl;
        HttpURLConnection conn = null;
        boolean ok200 = false;
        for (int i = 0; i < MAX_REDIRECTS; i++) {
            URL url = new URL(currentUrl);
            conn = (HttpURLConnection) url.openConnection();
            conn.setUseCaches(false);
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(15_000);
            conn.setReadTimeout(45_000);
            conn.setRequestProperty("User-Agent", "FareedHusseinQuran-Updater/2.0");
            conn.setRequestProperty("Cache-Control", "no-cache, no-store, max-age=0");
            conn.setRequestProperty("Pragma", "no-cache");
            conn.setRequestProperty("Accept-Encoding", "identity");
            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_PERM
                || code == HttpURLConnection.HTTP_MOVED_TEMP
                || code == 303
                || code == 307
                || code == 308) {
                String loc = conn.getHeaderField("Location");
                conn.disconnect();
                if (loc == null || loc.trim().isEmpty()) {
                    throw new IOException("Empty redirect location.");
                }
                String resolved = new URL(url, loc.trim()).toString();
                if (!isTrustedRedirectUpdateUrl(resolved)) {
                    throw new IOException("Untrusted or invalid HTTPS redirect.");
                }
                currentUrl = resolved;
                continue;
            }
            if (code != HttpURLConnection.HTTP_OK) {
                conn.disconnect();
                throw new IOException("HTTP " + code);
            }
            ok200 = true;
            break;
        }
        if (conn == null || !ok200) {
            if (conn != null) conn.disconnect();
            throw new IOException("Too many redirects or connection failed.");
        }

        String contentType = conn.getContentType();
        if (contentType != null && contentType.toLowerCase().contains("text/html")) {
            conn.disconnect();
            throw new IOException("Received HTML page instead of update file.");
        }

        long total = conn.getContentLengthLong();
        long readTotal = 0;
        int lastPct = 1;
        try (InputStream in = new BufferedInputStream(conn.getInputStream());
             FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buf = new byte[32 * 1024];
            int n;
            while ((n = in.read(buf)) != -1) {
                out.write(buf, 0, n);
                readTotal += n;
                if (total > 0) {
                    int pct = Math.min(maxPct, Math.max(2, (int) ((readTotal * (long) maxPct) / total)));
                    if (pct > lastPct) {
                        lastPct = pct;
                        emitProgress(pct, "downloading", prefixLabel + " (" + pct + "%)...");
                    }
                }
            }
        } finally {
            conn.disconnect();
        }
    }

    private static boolean isValidSha256Hex(String value) {
        return value != null && value.matches("^[0-9a-f]{64}$");
    }

    private static boolean verifyUpdateSignatureIfConfigured(String signedPayload, String signatureB64) {
        String pubKeyB64 = UPDATE_PUBLIC_KEY_SPKI_B64.trim();
        if (pubKeyB64.isEmpty()) {
            // Keypair not yet injected into APK; caller must embed UPDATE_PUBLIC_KEY during CI release build.
            return true;
        }
        if (signedPayload == null || signedPayload.isEmpty() || signatureB64 == null || signatureB64.trim().isEmpty()) {
            return false;
        }
        try {
            byte[] keyBytes = Base64.decode(pubKeyB64, Base64.DEFAULT);
            PublicKey publicKey = KeyFactory.getInstance("EC")
                .generatePublic(new X509EncodedKeySpec(keyBytes));
            byte[] sigBytes = Base64.decode(signatureB64.trim(), Base64.DEFAULT);
            Signature verifier = Signature.getInstance("SHA256withECDSA");
            verifier.initVerify(publicKey);
            verifier.update(signedPayload.getBytes(StandardCharsets.UTF_8));
            return verifier.verify(sigBytes);
        } catch (Exception e) {
            Log.w(TAG, "ECDSA signature verification failed", e);
            return false;
        }
    }

    private static boolean isTrustedHttpsUpdateUrl(String rawUrl) {
        if (rawUrl == null || !rawUrl.startsWith(CANONICAL_RELEASES_PREFIX)) return false;
        try {
            URL parsed = new URL(rawUrl);
            String host = parsed.getHost() != null ? parsed.getHost().toLowerCase() : "";
            return "https".equalsIgnoreCase(parsed.getProtocol())
                && host.equals("github.com")
                && parsed.getPath().startsWith("/ISO-ROMEO/FARIED-DOWNLOADER-APP/releases/download/");
        } catch (Exception e) {
            Log.w(TAG, "Invalid update URL rejected", e);
            return false;
        }
    }

    private static boolean isTrustedRedirectUpdateUrl(String rawUrl) {
        if (isTrustedHttpsUpdateUrl(rawUrl)) return true;
        if (rawUrl == null || !rawUrl.startsWith("https://")) return false;
        try {
            URL parsed = new URL(rawUrl);
            String host = parsed.getHost() != null ? parsed.getHost().toLowerCase() : "";
            return "https".equalsIgnoreCase(parsed.getProtocol())
                && (host.equals("objects.githubusercontent.com")
                    || host.equals("release-assets.githubusercontent.com"));
        } catch (Exception e) {
            Log.w(TAG, "Invalid update redirect URL rejected", e);
            return false;
        }
    }

    private static String computeSha256(File file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] buf = new byte[16 * 1024];
            int n;
            while ((n = fis.read(buf)) != -1) {
                md.update(buf, 0, n);
            }
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : md.digest()) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private static void unzipSafely(File zipFile, File targetDir) throws IOException {
        String targetCanonical = targetDir.getCanonicalPath() + File.separator;
        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
            ZipEntry entry;
            byte[] buf = new byte[16 * 1024];
            while ((entry = zis.getNextEntry()) != null) {
                File outFile = new File(targetDir, entry.getName());
                String outCanonical = outFile.getCanonicalPath();
                if (!outCanonical.startsWith(targetCanonical) && !outCanonical.equals(targetDir.getCanonicalPath())) {
                    throw new IOException("Unsafe zip entry blocked: " + entry.getName());
                }
                if (entry.isDirectory()) {
                    outFile.mkdirs();
                } else {
                    File parent = outFile.getParentFile();
                    if (parent != null && !parent.exists()) parent.mkdirs();
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        int n;
                        while ((n = zis.read(buf)) != -1) {
                            fos.write(buf, 0, n);
                        }
                    }
                }
                zis.closeEntry();
            }
        }
    }

    private static void copyBundledAudioFromApk(Context context, File stagingDir) {
        String prefix = "assets/public/audio/";
        String apkPath = context.getApplicationInfo().sourceDir;
        if (apkPath == null) return;
        byte[] buf = new byte[16 * 1024];
        try (ZipFile apkZip = new ZipFile(apkPath)) {
            String stagingCanonical = stagingDir.getCanonicalPath() + File.separator;
            Enumeration<? extends ZipEntry> entries = apkZip.entries();
            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                String name = entry.getName();
                if (!name.startsWith(prefix) || entry.isDirectory()) continue;
                String rel = name.substring("assets/public/".length());
                File outFile = new File(stagingDir, rel);
                String outCanonical = outFile.getCanonicalPath();
                if (!outCanonical.startsWith(stagingCanonical)) {
                    Log.w(TAG, "Blocked unsafe bundled audio path: " + name);
                    continue;
                }
                File parent = outFile.getParentFile();
                if (parent != null && !parent.exists()) parent.mkdirs();
                try (InputStream in = apkZip.getInputStream(entry);
                     FileOutputStream out = new FileOutputStream(outFile)) {
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        out.write(buf, 0, n);
                    }
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to copy bundled audio assets from APK (non-fatal)", e);
        }
    }

    private static void deleteRecursive(File file) {
        if (file == null || !file.exists()) return;
        if (file.isDirectory()) {
            File[] children = file.listFiles();
            if (children != null) {
                for (File child : children) {
                    deleteRecursive(child);
                }
            }
        }
        file.delete();
    }
}
