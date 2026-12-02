package com.nimazi.app.athan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import java.util.List;

/**
 * Sets one exact system alarm per Athan (AlarmManager), so it fires at prayer
 * time even with Nimazi closed and the phone dozing. When the app isn't
 * allowed exact alarms (Android 12+ "Alarms & reminders"), it falls back to
 * an inexact alarm, which can be a few minutes late.
 */
final class AthanScheduler {
    static final String ACTION_FIRE = "com.nimazi.app.athan.FIRE";
    static final String EXTRA_ID = "id";

    private AthanScheduler() {}

    /** Replace everything that was scheduled with this list. */
    static void replaceAll(Context context, List<AthanStore.Alarm> alarms) {
        cancelAll(context);
        AthanStore.save(context, alarms);
        setAlarms(context, alarms);
    }

    /** After a reboot or app update: set the stored alarms again. */
    static void rescheduleFromStore(Context context) {
        setAlarms(context, AthanStore.load(context));
    }

    static void cancelAll(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        for (AthanStore.Alarm a : AthanStore.load(context)) {
            PendingIntent pi = pendingIntent(context, a.id, PendingIntent.FLAG_NO_CREATE);
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        }
        AthanStore.save(context, new java.util.ArrayList<>());
    }

    static boolean canScheduleExact(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return am.canScheduleExactAlarms();
    }

    private static void setAlarms(Context context, List<AthanStore.Alarm> alarms) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        boolean exact = canScheduleExact(context);
        long now = System.currentTimeMillis();
        for (AthanStore.Alarm a : alarms) {
            if (a.at <= now) continue;
            PendingIntent pi = pendingIntent(context, a.id, PendingIntent.FLAG_UPDATE_CURRENT);
            try {
                if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, a.at, pi);
                else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, a.at, pi);
            } catch (SecurityException e) {
                // permission withdrawn between the check and the call
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, a.at, pi);
            }
        }
    }

    private static PendingIntent pendingIntent(Context context, int id, int flag) {
        Intent intent = new Intent(context, AthanReceiver.class)
            .setAction(ACTION_FIRE)
            .setData(Uri.parse("nimazi-athan://" + id))   // one PendingIntent per alarm
            .putExtra(EXTRA_ID, id);
        return PendingIntent.getBroadcast(context, id, intent, flag | PendingIntent.FLAG_IMMUTABLE);
    }
}
