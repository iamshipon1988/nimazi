package com.nimazi.app.athan;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import com.nimazi.app.R;

/** The Athan's notifications: while it plays (with Stop) and the silent one. */
final class AthanNotifications {
    static final String CHANNEL_PLAYING = "athan_playing";
    static final String CHANNEL_SILENT = "athan_silent";
    static final int NOTIFICATION_ID = 7860;

    private AthanNotifications() {}

    static void ensureChannels(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = context.getSystemService(NotificationManager.class);
        // The service plays the audio itself, so neither channel makes a sound
        NotificationChannel playing = new NotificationChannel(CHANNEL_PLAYING, "Athan", NotificationManager.IMPORTANCE_HIGH);
        playing.setSound(null, null);
        playing.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        NotificationChannel silent = new NotificationChannel(CHANNEL_SILENT, "Athan (silent mode)", NotificationManager.IMPORTANCE_DEFAULT);
        silent.setSound(null, null);
        silent.enableVibration(false);
        nm.createNotificationChannel(playing);
        nm.createNotificationChannel(silent);
    }

    /** Opens Nimazi on the Prayer screen. */
    static PendingIntent openApp(Context context) {
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch == null) launch = new Intent();
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static Notification playing(Context context, AthanStore.Alarm a, PendingIntent stop) {
        ensureChannels(context);
        return new NotificationCompat.Builder(context, CHANNEL_PLAYING)
            .setSmallIcon(R.drawable.ic_stat_nimazi)
            .setColor(0xFF163A26)
            .setContentTitle(a.title)
            .setContentText(a.body)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setContentIntent(openApp(context))
            .addAction(0, a.stopLabel, stop)
            .setDeleteIntent(stop)
            .build();
    }

    /** After the Athan, or instead of it on silent: a plain, dismissible notification. */
    static Notification done(Context context, AthanStore.Alarm a) {
        ensureChannels(context);
        return new NotificationCompat.Builder(context, CHANNEL_SILENT)
            .setSmallIcon(R.drawable.ic_stat_nimazi)
            .setColor(0xFF163A26)
            .setContentTitle(a.title)
            .setContentText(a.body)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setAutoCancel(true)
            .setContentIntent(openApp(context))
            .build();
    }

    static void showSilent(Context context, AthanStore.Alarm a) {
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        try { nm.notify(NOTIFICATION_ID, done(context, a)); } catch (SecurityException ignored) {}   // notifications not allowed
    }
}
