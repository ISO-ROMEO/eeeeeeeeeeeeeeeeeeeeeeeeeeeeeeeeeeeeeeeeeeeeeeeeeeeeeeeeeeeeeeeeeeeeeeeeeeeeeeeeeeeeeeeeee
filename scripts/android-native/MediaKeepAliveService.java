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

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Lightweight Foreground Media Service that keeps WebView audio playback
 * (Quran recitations, live reciters, nasheeds) alive with CPU + Wi-Fi wake locks
 * when the user locks the screen or switches away from the app.
 */
public class MediaKeepAliveService extends Service {
    public static final String CHANNEL_ID = "sakina_media_playback_v1";
    public static final int NOTIFICATION_ID = 7801;

    public static final String ACTION_START = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_START";
    public static final String ACTION_STOP = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_STOP";
    public static final String ACTION_TOGGLE_WEB = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_TOGGLE_WEB";
    public static final String ACTION_STOP_WEB = "com.isoromeo.faridhussain.reader.ACTION_MEDIA_STOP_WEB";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_ARTIST = "artist";
    public static final String EXTRA_IS_PLAYING = "isPlaying";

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
        createChannel();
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
            return START_STICKY;
        }

        if (ACTION_STOP_WEB.equals(action)) {
            Intent b = new Intent(MainActivity.ACTION_MEDIA_COMMAND);
            b.setPackage(getPackageName());
            b.putExtra("command", "stop");
            sendBroadcast(b);
            stopServiceGracefully();
            return START_NOT_STICKY;
        }

        String title = intent != null ? intent.getStringExtra(EXTRA_TITLE) : null;
        String artist = intent != null ? intent.getStringExtra(EXTRA_ARTIST) : null;
        boolean isPlaying = intent == null || intent.getBooleanExtra(EXTRA_IS_PLAYING, true);

        if (title == null || title.trim().isEmpty()) {
            title = "تلاوة القرآن الكريم";
        }
        if (artist == null || artist.trim().isEmpty()) {
            artist = "القارئ فريد حسين";
        }

        Notification notif = buildNotification(title, artist, isPlaying);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    NOTIFICATION_ID,
                    notif,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(NOTIFICATION_ID, notif);
            }
            isRunning = true;
        } catch (Exception ignored) {
            isRunning = false;
            stopSelf();
            return START_NOT_STICKY;
        }

        if (isPlaying) {
            acquireLocks();
        } else {
            releaseLocks();
        }

        return START_STICKY;
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (nm.getNotificationChannel(CHANNEL_ID) != null) return;

        NotificationChannel channel = new NotificationChannel(
            CHANNEL_ID,
            "تشغيل التلاوات في الخلفية",
            NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("يحافظ على استمرار تشغيل القرآن والأناشيد عند قفل الشاشة");
        channel.setSound(null, null);
        channel.enableVibration(false);
        channel.setShowBadge(false);
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(channel);
    }

    private Notification buildNotification(String title, String artist, boolean isPlaying) {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        openIntent.putExtra("route", "/now");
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
            .setOngoing(isPlaying)
            .setSilent(true)
            .setShowWhen(false)
            .setContentIntent(openPi)
            .addAction(
                isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                isPlaying ? "إيقاف مؤقت" : "تشغيل",
                togglePi
            )
            .addAction(
                android.R.drawable.ic_menu_close_clear_cancel,
                "إغلاق",
                stopPi
            )
            .build();
    }

    private void acquireLocks() {
        try {
            if (cpuWakeLock == null) {
                PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    cpuWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "fareed:media_playback_cpu");
                    cpuWakeLock.setReferenceCounted(false);
                }
            }
            if (cpuWakeLock != null && !cpuWakeLock.isHeld()) {
                cpuWakeLock.acquire(4 * 60 * 60 * 1000L);
            }
        } catch (Exception ignored) {}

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
        } catch (Exception ignored) {}
    }

    private void releaseLocks() {
        try {
            if (cpuWakeLock != null && cpuWakeLock.isHeld()) {
                cpuWakeLock.release();
            }
        } catch (Exception ignored) {}
        try {
            if (wifiLock != null && wifiLock.isHeld()) {
                wifiLock.release();
            }
        } catch (Exception ignored) {}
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
        } catch (Exception ignored) {}
        stopSelf();
    }

    @Override
    public void onDestroy() {
        isRunning = false;
        releaseLocks();
        super.onDestroy();
    }
}
