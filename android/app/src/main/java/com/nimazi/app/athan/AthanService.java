package com.nimazi.app.athan;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;

/**
 * Plays the full Athan as a foreground media service, with a notification
 * that has a Stop button. Other audio pauses while it plays. When it ends
 * (or after 15 s for "Short Athan") the notification stays as a plain
 * reminder.
 */
public class AthanService extends Service {
    static final String ACTION_PLAY = "com.nimazi.app.athan.PLAY";
    static final String ACTION_STOP = "com.nimazi.app.athan.STOP";
    private static final String TAG = "NimaziAthan";

    private MediaPlayer player;
    private AudioFocusRequest focusRequest;
    private AthanStore.Alarm current;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable stopLater = () -> finish(false);

    @Override
    public IBinder onBind(Intent intent) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            finish(true);
            return START_NOT_STICKY;
        }
        int id = intent != null ? intent.getIntExtra(AthanScheduler.EXTRA_ID, -1) : -1;
        AthanStore.Alarm alarm = AthanStore.find(this, id);
        if (alarm == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        stopPlayer();   // a new Athan replaces one still playing
        current = alarm;

        PendingIntent stop = PendingIntent.getService(this, 1,
            new Intent(this, AthanService.class).setAction(ACTION_STOP),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(AthanNotifications.NOTIFICATION_ID, AthanNotifications.playing(this, alarm, stop),
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(AthanNotifications.NOTIFICATION_ID, AthanNotifications.playing(this, alarm, stop));
        }

        try {
            play(alarm);
        } catch (Exception e) {
            Log.w(TAG, "Couldn't play the Athan", e);
            finish(false);
        }
        return START_NOT_STICKY;
    }

    private void play(AthanStore.Alarm alarm) throws Exception {
        int res = getResources().getIdentifier(alarm.sound, "raw", getPackageName());
        if (res == 0) res = getResources().getIdentifier("athan_full_default", "raw", getPackageName());

        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_ALARM)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build();

        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                .setAudioAttributes(attrs).build();
            am.requestAudioFocus(focusRequest);
        } else {
            am.requestAudioFocus(null, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
        }

        player = new MediaPlayer();
        player.setAudioAttributes(attrs);
        player.setDataSource(this, Uri.parse("android.resource://" + getPackageName() + "/" + res));
        player.setOnCompletionListener(mp -> finish(false));
        player.setOnErrorListener((mp, what, extra) -> { finish(false); return true; });
        player.prepare();
        player.start();
        if (alarm.maxSeconds > 0) handler.postDelayed(stopLater, alarm.maxSeconds * 1000L);
    }

    /** Stop playing; keep a plain reminder unless the user tapped Stop or dismissed it. */
    private void finish(boolean byUser) {
        handler.removeCallbacks(stopLater);
        stopPlayer();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } else {
            stopForeground(true);
        }
        if (!byUser && current != null) {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            try { nm.notify(AthanNotifications.NOTIFICATION_ID, AthanNotifications.done(this, current)); } catch (SecurityException ignored) {}
        }
        current = null;
        stopSelf();
    }

    private void stopPlayer() {
        if (player != null) {
            try { if (player.isPlaying()) player.stop(); } catch (IllegalStateException ignored) {}
            player.release();
            player = null;
        }
        AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (focusRequest != null) am.abandonAudioFocusRequest(focusRequest);
        } else {
            am.abandonAudioFocus(null);
        }
        focusRequest = null;
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(stopLater);
        stopPlayer();
        super.onDestroy();
    }

    /** Stop from the app (the in-app Stop button). */
    static void stop(Context context) {
        try { context.startService(new Intent(context, AthanService.class).setAction(ACTION_STOP)); } catch (RuntimeException ignored) {}
    }
}
