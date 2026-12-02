package com.nimazi.app.athan;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Build;
import android.util.Log;

/**
 * Prayer time. If the phone isn't on silent, vibrate or Do Not Disturb, start
 * AthanService to play the full Athan; otherwise show a silent notification.
 */
public class AthanReceiver extends BroadcastReceiver {
    private static final String TAG = "NimaziAthan";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!AthanScheduler.ACTION_FIRE.equals(intent.getAction())) return;
        int id = intent.getIntExtra(AthanScheduler.EXTRA_ID, -1);
        AthanStore.Alarm alarm = AthanStore.find(context, id);
        if (alarm == null) return;                                   // cancelled since

        // Too late (e.g. the phone was off at prayer time): don't play an old Athan
        if (System.currentTimeMillis() - alarm.at > 10 * 60 * 1000) return;

        if (!soundAllowed(context)) {
            Log.i(TAG, "Silent / Do Not Disturb: notification only for " + alarm.prayer);
            AthanNotifications.showSilent(context, alarm);
            return;
        }
        Intent play = new Intent(context, AthanService.class)
            .setAction(AthanService.ACTION_PLAY)
            .putExtra(AthanScheduler.EXTRA_ID, id);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(play);
            else context.startService(play);
        } catch (RuntimeException e) {
            // Android may refuse to start audio from the background (e.g. without exact alarms)
            Log.w(TAG, "Couldn't start the Athan service", e);
            AthanNotifications.showSilent(context, alarm);
        }
    }

    /** Respect the phone's silent / vibrate switch and Do Not Disturb. */
    static boolean soundAllowed(Context context) {
        AudioManager am = (AudioManager) context.getSystemService(Context.AUDIO_SERVICE);
        if (am != null && am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL) return false;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            int filter = nm.getCurrentInterruptionFilter();
            if (filter != NotificationManager.INTERRUPTION_FILTER_ALL && filter != NotificationManager.INTERRUPTION_FILTER_UNKNOWN) return false;
        }
        return true;
    }
}
