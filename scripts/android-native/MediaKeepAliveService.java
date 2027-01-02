package com.isoromeo.faridhussain.reader;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Battery-saving on-demand Foreground Service for active background tasks only:
 * 1) Active audio playback (Quran recitations, external reciters, nasheeds, archive audio)
 * 2) Active uploads or downloads while the user leaves the app
 *
 * Immediately releases CPU + Wi-Fi wake locks and stops itself when paused, idle, or finished.
 */
public class MediaKeepAliveService extends Service {
    private static final String TAG = "MediaKeepAliveService";
    public static final String CHANNEL_ID = "sakina_media_playback_v1";
    public static final String TRANSFER_CHANNEL_ID = "sakina_transfers_v1";
    public static final int NOTIFICATION_ID = 7801;

    public static final String ACTION_START = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_START";
    public static final String ACTION_STOP = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_STOP";
    public static final String ACTION_TOGGLE_WEB = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_TOGGLE_WEB";
    public static final String ACTION_STOP_WEB = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_STOP_WEB";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_ARTIST = "artist";
    public static final String EXTRA_IS_PLAYING = "isPlaying";
    public static final String EXTRA_MODE = "mode";

    public static final String MODE_MEDIA = "media";
    public static final String MODE_TRANSFER = "transfer";

    private static final long MAX_MEDIA_WAKELOCK_MS = 2 * 60 * 60 * 1000L; // 2h cap (covers Surah Al-Baqarah)
    private static final long MAX_TRANSFER_WAKELOCK_MS = 10 * 60 * 1000L; // 10m cap for uploads/downloads

    public static volatile boolean isRunning = false;

    private PowerManager.WakeLock cpuWakeLock;
    private WifiManager.WifiLock wifiLock;

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        createChannels();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_STOP;
        if (ACTION_STOP.equals(action)) {
            stopServiceGracefully();
            return START_NOT_STICKY;
        }

        if (ACTION_TOGGLE_WEB.equals(action)) {
            Intent b = new Intent(MainActivity.ACTION_MEDIA_COMMAND);
            b.setPackage(getPackageName());
            b.putExtra("command", "toggle");
            sendBroadcast(b);
            return START_NOT_STICKY;
        }

        if (ACTION_STOP_WEB.equals(action)) {
            Intent b = new Intent(MainActivity.ACTION_MEDIA_COMMAND);
            b.setPackage(getPackageName());
            b.putExtra("command", "stop");
            sendBroadcast(b);
            stopServiceGracefully();
            return START_NOT_STICKY;
        }

        String mode = intent != null ? intent.getStringExtra(EXTRA_MODE) : MODE_MEDIA;
        boolean isTransfer = MODE_TRANSFER.equals(mode);
        String title = intent != null ? intent.getStringExtra(EXTRA_TITLE) : null;
        String artist = intent != null ? intent.getStringExtra(EXTRA_ARTIST) : null;
        boolean isPlaying = intent == null || intent.getBooleanExtra(EXTRA_IS_PLAYING, true);

        // Battery saver: never keep foreground service or wake locks alive when paused/idle
        if (!isPlaying && !isTransfer) {
            stopServiceGracefully();
            return START_NOT_STICKY;
        }

        if (isTransfer) {
            if (title == null || title.trim().isEmpty()) {
                title = "جارٍ العمل في الخلفية";
            }
            if (artist == null || artist.trim().isEmpty()) {
                artist = "تطبيق القارئ فريد حسين";
            }
        } else {
            if (title == null || title.trim().isEmpty()) {
                title = "تلاوة القرآن الكريم";
            }
            if (artist == null || artist.trim().isEmpty()) {
                artist = "القارئ فريد حسين";
            }
        }

        Notification notif = isTransfer
            ? buildTransferNotification(title, artist)
            : buildMediaNotification(title, artist);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                int fgsType = isTransfer && Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
                    ? ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
                    : ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK;
                try {
                    startForeground(NOTIFICATION_ID, notif, fgsType);
                } catch (Exception fallbackErr) {
                    Log.w(TAG, "Failed to start foreground with type " + fgsType + ", falling back to media playback", fallbackErr);
                    startForeground(NOTIFICATION_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                }
            } else {
                startForeground(NOTIFICATION_ID, notif);
            }
            isRunning = true;
        } catch (Exception e) {
            Log.w(TAG, "Failed to start MediaKeepAliveService in foreground", e);
            isRunning = false;
            releaseLocks();
            stopSelf();
            return START_NOT_STICKY;
        }

        acquireLocks(isTransfer ? MAX_TRANSFER_WAKELOCK_MS : MAX_MEDIA_WAKELOCK_MS);
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        try {
            stopForeground(true);
        } catch (Throwable t) {
            Log.w(TAG, "stopForeground failed in onTaskRemoved", t);
        }
        isRunning = false;
        releaseLocks();
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    private void createChannels() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        if (nm.getNotificationChannel(CHANNEL_ID) == null) {
            NotificationChannel mediaChannel = new NotificationChannel(
                CHANNEL_ID,
                "تشغيل الصوتيات في الخلفية",
                NotificationManager.IMPORTANCE_LOW
            );
            mediaChannel.setDescription("يظهر فقط أثناء تشغيل القرآن أو الأناشيد أو القُرّاء ويتوقف تلقائيًا عند الإيقاف");
            mediaChannel.setSound(null, null);
            mediaChannel.enableVibration(false);
            mediaChannel.setShowBadge(false);
            mediaChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(mediaChannel);
        }

        if (nm.getNotificationChannel(TRANSFER_CHANNEL_ID) == null) {
            NotificationChannel transferChannel = new NotificationChannel(
                TRANSFER_CHANNEL_ID,
                "الرفع والتنزيل في الخلفية",
                NotificationManager.IMPORTANCE_LOW
            );
            transferChannel.setDescription("إشعار مؤقت لمتابعة الرفع والتنزيل ثم يتوقف تلقائيًا فور الانتهاء");
            transferChannel.setSound(null, null);
            transferChannel.enableVibration(false);
            transferChannel.setShowBadge(false);
            transferChannel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(transferChannel);
        }
    }

    private Notification buildMediaNotification(String title, String artist) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            this,
            801,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent toggleIntent = new Intent(this, MediaKeepAliveService.class);
        toggleIntent.setAction(ACTION_TOGGLE_WEB);
        PendingIntent togglePi = PendingIntent.getService(
            this,
            802,
            toggleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent stopIntent = new Intent(this, MediaKeepAliveService.class);
        stopIntent.setAction(ACTION_STOP_WEB);
        PendingIntent stopPi = PendingIntent.getService(
            this,
            803,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconRes = getApplicationInfo().icon;
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(iconRes != 0 ? iconRes : android.R.drawable.ic_media_play)
            .setContentTitle(title)
            .setContentText(artist)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setSilent(true)
            .setShowWhen(false)
            .setContentIntent(openPi)
            .addAction(
                android.R.drawable.ic_media_pause,
                "إيقاف مؤقت",
                togglePi
            )
            .addAction(
                android.R.drawable.ic_menu_close_clear_cancel,
                "إغلاق",
                stopPi
            )
            .build();
    }

    private Notification buildTransferNotification(String title, String body) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            this,
            804,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconRes = getApplicationInfo().icon;
        return new NotificationCompat.Builder(this, TRANSFER_CHANNEL_ID)
            .setSmallIcon(iconRes != 0 ? iconRes : android.R.drawable.stat_sys_download)
            .setContentTitle(title)
            .setContentText(body)
            .setCategory(NotificationCompat.CATEGORY_PROGRESS)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setShowWhen(false)
            .setContentIntent(openPi)
            .build();
    }

    private void acquireLocks(long timeoutMs) {
        try {
            if (cpuWakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    cpuWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "fareed:media_playback_cpu");
                    cpuWakeLock.setReferenceCounted(false);
                }
            }
            if (cpuWakeLock != null) {
                if (cpuWakeLock.isHeld()) cpuWakeLock.release();
                cpuWakeLock.acquire(timeoutMs);
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to acquire CPU wake lock", e);
        }

        try {
            if (wifiLock == null) {
                WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                if (wm != null) {
                    int mode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                        ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                        : WifiManager.WIFI_MODE_FULL_HIGH_PERF;
                    wifiLock = wm.createWifiLock(mode, "fareed:media_playback_wifi");
                    wifiLock.setReferenceCounted(false);
                }
            }
            if (wifiLock != null && !wifiLock.isHeld()) {
                wifiLock.acquire();
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to acquire Wi-Fi lock", e);
        }
    }

    private void releaseLocks() {
        try {
            if (cpuWakeLock != null && cpuWakeLock.isHeld()) {
                cpuWakeLock.release();
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to release CPU wake lock", e);
        }
        try {
            if (wifiLock != null && wifiLock.isHeld()) {
                wifiLock.release();
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to release Wi-Fi lock", e);
        }
    }

    private void stopServiceGracefully() {
        isRunning = false;
        releaseLocks();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to stop foreground state for MediaKeepAliveService", e);
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        releaseLocks();
        super.onDestroy();
    }
}
