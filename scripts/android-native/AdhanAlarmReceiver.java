package com.isoromeo.faridhussain.reader;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class AdhanAlarmReceiver extends BroadcastReceiver {
    private static final String TAG = "AdhanAlarmReceiver";
    public static final String PREFS_NAME = "fareed_adhan_alarms_v1";
    public static final String PREFS_KEY_ALARMS = "alarms_json";
    public static final String PREFS_KEY_SKIPPED = "skipped_prayer_keys_json";
    public static final String PRE_ADHAN_CHANNEL_ID = "sakina_pre_adhan_v1";

    public static final String ACTION_FIRE = "com.isoromeo.faridhussain.reader.ACTION_FIRE_ALARM";
    public static final String ACTION_PRE_ADHAN = "com.isoromeo.faridhussain.reader.ACTION_PRE_ADHAN_ALERT";
    public static final String ACTION_SKIP_PRAYER = "com.isoromeo.faridhussain.reader.ACTION_SKIP_PRAYER_ADHAN";
    public static final String ACTION_REMIND_10M = "com.isoromeo.faridhussain.reader.ACTION_REMIND_PRE_ADHAN_10M";
    public static final String ACTION_STOP = "com.isoromeo.faridhussain.reader.ACTION_STOP_ALARM";
    public static final String ACTION_SNOOZE = "com.isoromeo.faridhussain.reader.ACTION_SNOOZE_ALARM";

    public static final String EXTRA_SKIP_KEY = "skipKey";
    public static final String EXTRA_PRE_NOTIF_ID = "preNotifId";

    public static String buildOccurrenceKey(long timeMs, String prayerKey) {
        if (prayerKey == null || prayerKey.isEmpty()) return "";
        SimpleDateFormat fmt = new SimpleDateFormat("yyyy-M-d", Locale.US);
        return fmt.format(new Date(timeMs)) + "_" + prayerKey;
    }

    public static boolean isPrayerOccurrenceSkipped(Context context, String skipKey) {
        if (skipKey == null || skipKey.isEmpty()) return false;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(PREFS_KEY_SKIPPED, "[]");
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                if (skipKey.equals(arr.optString(i))) return true;
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to parse skipped prayer keys", e);
        }
        return false;
    }

    public static void markPrayerOccurrenceSkipped(Context context, String skipKey) {
        if (skipKey == null || skipKey.isEmpty()) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(PREFS_KEY_SKIPPED, "[]");
        try {
            JSONArray existing = new JSONArray(raw);
            JSONArray next = new JSONArray();
            boolean found = false;
            int start = Math.max(0, existing.length() - 35);
            for (int i = start; i < existing.length(); i++) {
                String k = existing.optString(i);
                if (k == null || k.isEmpty()) continue;
                if (skipKey.equals(k)) found = true;
                next.put(k);
            }
            if (!found) next.put(skipKey);
            prefs.edit().putString(PREFS_KEY_SKIPPED, next.toString()).apply();
        } catch (Exception e) {
            Log.w(TAG, "Failed to save skipped prayer key", e);
        }
    }

    private static void ensurePreAdhanChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(PRE_ADHAN_CHANNEL_ID) != null) return;

        NotificationChannel ch = new NotificationChannel(
            PRE_ADHAN_CHANNEL_ID,
            "تنبيه ما قبل الأذان (١٠ دقائق)",
            NotificationManager.IMPORTANCE_HIGH
        );
        ch.setDescription("تنبيه قبل موعد الأذان بعشر دقائق مع خيار تخطي الأذان أو إعادة التذكير");
        ch.enableVibration(true);
        ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        nm.createNotificationChannel(ch);
    }

    private static void cancelNotificationById(Context context, int notifId) {
        if (notifId <= 0) return;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(notifId);
        } catch (Exception e) {
            Log.w(TAG, "Failed to cancel notification " + notifId, e);
        }
    }

    private static void postPreAdhanNotification(
        Context context,
        int notifId,
        String title,
        String body,
        String route,
        String prayerKey,
        String skipKey
    ) {
        ensurePreAdhanChannel(context);
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        openIntent.putExtra("route", route != null && !route.isEmpty() ? route : "/prayer");
        PendingIntent openPi = PendingIntent.getActivity(
            context,
            notifId + 100,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent skipIntent = new Intent(context, AdhanAlarmReceiver.class);
        skipIntent.setAction(ACTION_SKIP_PRAYER);
        skipIntent.putExtra(EXTRA_SKIP_KEY, skipKey);
        skipIntent.putExtra(EXTRA_PRE_NOTIF_ID, notifId);
        skipIntent.putExtra(AdhanPlaybackService.EXTRA_TITLE, title);
        skipIntent.putExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY, prayerKey);
        PendingIntent skipPi = PendingIntent.getBroadcast(
            context,
            notifId + 200,
            skipIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent remindIntent = new Intent(context, AdhanAlarmReceiver.class);
        remindIntent.setAction(ACTION_REMIND_10M);
        remindIntent.putExtra(EXTRA_SKIP_KEY, skipKey);
        remindIntent.putExtra(EXTRA_PRE_NOTIF_ID, notifId);
        remindIntent.putExtra(AdhanPlaybackService.EXTRA_TITLE, title);
        remindIntent.putExtra(AdhanPlaybackService.EXTRA_BODY, body);
        remindIntent.putExtra(AdhanPlaybackService.EXTRA_ROUTE, route);
        remindIntent.putExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY, prayerKey);
        PendingIntent remindPi = PendingIntent.getBroadcast(
            context,
            notifId + 300,
            remindIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int iconRes = context.getApplicationInfo().icon;
        Notification notif = new NotificationCompat.Builder(context, PRE_ADHAN_CHANNEL_ID)
            .setSmallIcon(iconRes != 0 ? iconRes : android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title != null && !title.isEmpty() ? title : "اقترب موعد الأذان (بعد ١٠ دقائق)")
            .setContentText(body != null && !body.isEmpty() ? body : "يمكنك تخطي أذان هذه الصلاة أو إعادة التذكير بعد ١٠ دقائق.")
            .setStyle(new NotificationCompat.BigTextStyle().bigText(
                body != null && !body.isEmpty() ? body : "يمكنك تخطي أذان هذه الصلاة أو إعادة التذكير بعد ١٠ دقائق."
            ))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setAutoCancel(true)
            .setContentIntent(openPi)
            .addAction(
                android.R.drawable.ic_menu_close_clear_cancel,
                "تخطي الأذان",
                skipPi
            )
            .addAction(
                android.R.drawable.ic_popup_reminder,
                "تذكير بعد ١٠ د",
                remindPi
            )
            .build();

        nm.notify(notifId, notif);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;
        String action = intent.getAction();

        if (ACTION_STOP.equals(action)) {
            try {
                Intent stopSvc = new Intent(context, AdhanPlaybackService.class);
                stopSvc.setAction(AdhanPlaybackService.ACTION_STOP);
                context.startService(stopSvc);
            } catch (Exception e) {
                Log.w(TAG, "Failed to send stop command to AdhanPlaybackService", e);
            }
            return;
        }

        if (ACTION_SKIP_PRAYER.equals(action)) {
            String skipKey = intent.getStringExtra(EXTRA_SKIP_KEY);
            int notifId = intent.getIntExtra(EXTRA_PRE_NOTIF_ID, 0);
            markPrayerOccurrenceSkipped(context, skipKey);
            cancelNotificationById(context, notifId);
            return;
        }

        if (ACTION_REMIND_10M.equals(action)) {
            int notifId = intent.getIntExtra(EXTRA_PRE_NOTIF_ID, 8901);
            cancelNotificationById(context, notifId);
            String title = intent.getStringExtra(AdhanPlaybackService.EXTRA_TITLE);
            String body = intent.getStringExtra(AdhanPlaybackService.EXTRA_BODY);
            String route = intent.getStringExtra(AdhanPlaybackService.EXTRA_ROUTE);
            String prayerKey = intent.getStringExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY);
            String skipKey = intent.getStringExtra(EXTRA_SKIP_KEY);
            long remindAt = System.currentTimeMillis() + 10 * 60_000L;

            schedulePreAdhanAlarm(
                context,
                8901 + (Math.abs(notifId) % 90),
                remindAt,
                title != null && !title.isEmpty() ? "تذكير مجدد: " + title : "تذكير مجدد بالأذان",
                body != null && !body.isEmpty() ? body : "هل تود تخطي هذا الأذان أو تذكيرك لاحقًا؟",
                route != null ? route : "/prayer",
                prayerKey != null ? prayerKey : "",
                skipKey != null ? skipKey : ""
            );
            return;
        }

        if (ACTION_PRE_ADHAN.equals(action)) {
            String prayerKey = intent.getStringExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY);
            String skipKey = intent.getStringExtra(EXTRA_SKIP_KEY);
            if (skipKey == null || skipKey.isEmpty()) {
                skipKey = buildOccurrenceKey(System.currentTimeMillis() + 10 * 60_000L, prayerKey);
            }
            if (isPrayerOccurrenceSkipped(context, skipKey)) {
                return;
            }
            int notifId = intent.getIntExtra(EXTRA_PRE_NOTIF_ID, 8801);
            postPreAdhanNotification(
                context,
                notifId,
                intent.getStringExtra(AdhanPlaybackService.EXTRA_TITLE),
                intent.getStringExtra(AdhanPlaybackService.EXTRA_BODY),
                intent.getStringExtra(AdhanPlaybackService.EXTRA_ROUTE),
                prayerKey != null ? prayerKey : "",
                skipKey
            );
            return;
        }

        if (ACTION_SNOOZE.equals(action)) {
            try {
                Intent stopSvc = new Intent(context, AdhanPlaybackService.class);
                stopSvc.setAction(AdhanPlaybackService.ACTION_STOP);
                context.startService(stopSvc);
            } catch (Exception e) {
                Log.w(TAG, "Failed to stop AdhanPlaybackService before snooze", e);
            }

            String title = intent.getStringExtra(AdhanPlaybackService.EXTRA_TITLE);
            String body = intent.getStringExtra(AdhanPlaybackService.EXTRA_BODY);
            String resName = intent.getStringExtra(AdhanPlaybackService.EXTRA_RES_NAME);
            String route = intent.getStringExtra(AdhanPlaybackService.EXTRA_ROUTE);
            String prayerKey = intent.getStringExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY);
            if (resName == null || resName.isEmpty() || (!"fajr".equals(prayerKey) && resName.contains("fajr"))) {
                resName = "adhan_minshawi";
            }
            long snoozeAt = System.currentTimeMillis() + 5 * 60_000L;

            scheduleSingleAlarm(
                context,
                9901,
                snoozeAt,
                title != null ? "تذكير: " + title : "تذكير بالأذان",
                body != null ? body : "حيّ على الصلاة · حيّ على الفلاح",
                resName,
                route != null ? route : "/prayer",
                "adhan",
                prayerKey != null ? prayerKey : "",
                ""
            );
            return;
        }

        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
            || "android.intent.action.QUICKBOOT_POWERON".equals(action)
            || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            rescheduleStoredAlarms(context);
            return;
        }

        if (ACTION_FIRE.equals(action)) {
            String kind = intent.getStringExtra(AdhanPlaybackService.EXTRA_KIND);
            if ("azkar".equals(kind)) {
                return;
            }
            String prayerKey = intent.getStringExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY);
            String skipKey = intent.getStringExtra(EXTRA_SKIP_KEY);
            if (skipKey == null || skipKey.isEmpty()) {
                skipKey = buildOccurrenceKey(System.currentTimeMillis(), prayerKey);
            }
            // Respect user's pre-Adhan decision to skip this specific prayer!
            if (isPrayerOccurrenceSkipped(context, skipKey)) {
                return;
            }
            String resName = intent.getStringExtra(AdhanPlaybackService.EXTRA_RES_NAME);
            if (resName == null || resName.isEmpty() || (!"fajr".equals(prayerKey) && resName.contains("fajr"))) {
                resName = "adhan_minshawi";
            }

            // Brief wake lock bridges the gap between BroadcastReceiver return and Service.onStartCommand
            PowerManager.WakeLock handoffLock = null;
            try {
                PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
                if (pm != null) {
                    handoffLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "fareed:adhan_handoff");
                    handoffLock.setReferenceCounted(false);
                    handoffLock.acquire(15_000L);
                }
            } catch (Exception e) {
                Log.w(TAG, "Failed to acquire adhan handoff wake lock", e);
            }

            Intent svc = new Intent(context, AdhanPlaybackService.class);
            svc.setAction(AdhanPlaybackService.ACTION_PLAY);
            svc.putExtra(AdhanPlaybackService.EXTRA_RES_NAME, resName);
            svc.putExtra(AdhanPlaybackService.EXTRA_TITLE, intent.getStringExtra(AdhanPlaybackService.EXTRA_TITLE));
            svc.putExtra(AdhanPlaybackService.EXTRA_BODY, intent.getStringExtra(AdhanPlaybackService.EXTRA_BODY));
            svc.putExtra(AdhanPlaybackService.EXTRA_ROUTE, intent.getStringExtra(AdhanPlaybackService.EXTRA_ROUTE));
            svc.putExtra(AdhanPlaybackService.EXTRA_KIND, "adhan");
            svc.putExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY, prayerKey != null ? prayerKey : "");
            try {
                ContextCompat.startForegroundService(context, svc);
            } catch (Exception e) {
                Log.w(TAG, "Failed to start AdhanPlaybackService in foreground", e);
                try {
                    if (handoffLock != null && handoffLock.isHeld()) handoffLock.release();
                } catch (Exception releaseErr) {
                    Log.w(TAG, "Failed to release adhan handoff wake lock", releaseErr);
                }
            }
        }
    }

    public static void rescheduleStoredAlarms(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(PREFS_KEY_ALARMS, "[]");
        long now = System.currentTimeMillis();
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject obj = arr.optJSONObject(i);
                if (obj == null) continue;
                String kind = obj.optString("kind", "adhan");
                if ("azkar".equals(kind)) continue;
                long atMs = obj.optLong("atMs", 0);
                if (atMs <= now + 3_000L) continue;
                String prayerKey = obj.optString("prayerKey", "");
                String skipKey = obj.optString("skipKey", buildOccurrenceKey(atMs, prayerKey));
                if ("pre_adhan".equals(kind)) {
                    schedulePreAdhanAlarm(
                        context,
                        obj.optInt("id", 3000 + i),
                        atMs,
                        obj.optString("title", "اقترب موعد الأذان (بعد ١٠ دقائق)"),
                        obj.optString("body", "يمكنك تخطي أذان هذه الصلاة أو إعادة التذكير بعد ١٠ دقائق."),
                        obj.optString("route", "/prayer"),
                        prayerKey,
                        skipKey
                    );
                    continue;
                }
                String resName = obj.optString("resName", "adhan_minshawi");
                if (!"fajr".equals(prayerKey) && resName.contains("fajr")) {
                    resName = "adhan_minshawi";
                }
                scheduleSingleAlarm(
                    context,
                    obj.optInt("id", 2000 + i),
                    atMs,
                    obj.optString("title", "حان وقت الأذان"),
                    obj.optString("body", "حيّ على الصلاة"),
                    resName,
                    obj.optString("route", "/prayer"),
                    kind,
                    prayerKey,
                    skipKey
                );
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to reschedule stored adhan alarms", e);
        }
    }

    public static boolean schedulePreAdhanAlarm(
        Context context,
        int id,
        long atMs,
        String title,
        String body,
        String route,
        String prayerKey,
        String skipKey
    ) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return false;

        Intent intent = new Intent(context, AdhanAlarmReceiver.class);
        intent.setAction(ACTION_PRE_ADHAN);
        intent.putExtra(AdhanPlaybackService.EXTRA_TITLE, title);
        intent.putExtra(AdhanPlaybackService.EXTRA_BODY, body);
        intent.putExtra(AdhanPlaybackService.EXTRA_ROUTE, route);
        intent.putExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY, prayerKey != null ? prayerKey : "");
        intent.putExtra(EXTRA_SKIP_KEY, skipKey != null ? skipKey : "");
        intent.putExtra(EXTRA_PRE_NOTIF_ID, 8000 + (Math.abs(id) % 900));

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            id,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, atMs, pi);
                }
                return false;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, atMs, pi);
            }
            return true;
        } catch (SecurityException se) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, atMs, pi);
            }
            return false;
        }
    }

    public static boolean scheduleSingleAlarm(
        Context context,
        int id,
        long atMs,
        String title,
        String body,
        String resName,
        String route,
        String kind
    ) {
        return scheduleSingleAlarm(context, id, atMs, title, body, resName, route, kind, "", "");
    }

    public static boolean scheduleSingleAlarm(
        Context context,
        int id,
        long atMs,
        String title,
        String body,
        String resName,
        String route,
        String kind,
        String prayerKey
    ) {
        return scheduleSingleAlarm(context, id, atMs, title, body, resName, route, kind, prayerKey, "");
    }

    public static boolean scheduleSingleAlarm(
        Context context,
        int id,
        long atMs,
        String title,
        String body,
        String resName,
        String route,
        String kind,
        String prayerKey,
        String skipKey
    ) {
        if ("pre_adhan".equals(kind)) {
            return schedulePreAdhanAlarm(context, id, atMs, title, body, route, prayerKey, skipKey);
        }
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return false;
        if ("azkar".equals(kind)) return true;

        String safeResName = (resName == null || resName.isEmpty()) ? "adhan_minshawi" : resName;
        if (!"fajr".equals(prayerKey) && safeResName.contains("fajr")) {
            safeResName = "adhan_minshawi";
        }

        Intent intent = new Intent(context, AdhanAlarmReceiver.class);
        intent.setAction(ACTION_FIRE);
        intent.putExtra(AdhanPlaybackService.EXTRA_TITLE, title);
        intent.putExtra(AdhanPlaybackService.EXTRA_BODY, body);
        intent.putExtra(AdhanPlaybackService.EXTRA_RES_NAME, safeResName);
        intent.putExtra(AdhanPlaybackService.EXTRA_ROUTE, route);
        intent.putExtra(AdhanPlaybackService.EXTRA_KIND, kind);
        intent.putExtra(AdhanPlaybackService.EXTRA_PRAYER_KEY, prayerKey != null ? prayerKey : "");
        intent.putExtra(EXTRA_SKIP_KEY, skipKey != null ? skipKey : buildOccurrenceKey(atMs, prayerKey));

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            id,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP && "adhan".equals(kind)) {
                Intent showIntent = new Intent(context, MainActivity.class);
                showIntent.putExtra("route", route);
                PendingIntent showPi = PendingIntent.getActivity(
                    context,
                    id + 5000,
                    showIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(atMs, showPi);
                am.setAlarmClock(info, pi);
                return true;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, atMs, pi);
                }
                return false;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, atMs, pi);
            }
            return true;
        } catch (SecurityException se) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, atMs, pi);
            }
            return false;
        }
    }

    public static void cancelAllStoredAlarms(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(PREFS_KEY_ALARMS, "[]");
        if (am != null) {
            try {
                JSONArray arr = new JSONArray(raw);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj == null) continue;
                    int id = obj.optInt("id", 2000 + i);
                    String kind = obj.optString("kind", "adhan");
                    Intent intent = new Intent(context, AdhanAlarmReceiver.class);
                    intent.setAction("pre_adhan".equals(kind) ? ACTION_PRE_ADHAN : ACTION_FIRE);
                    PendingIntent pi = PendingIntent.getBroadcast(
                        context,
                        id,
                        intent,
                        PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                    );
                    if (pi != null) {
                        am.cancel(pi);
                        pi.cancel();
                    }
                }
            } catch (Exception e) {
                Log.w(TAG, "Failed to cancel stored adhan alarms", e);
            }
        }
        prefs.edit().remove(PREFS_KEY_ALARMS).apply();
    }
}
