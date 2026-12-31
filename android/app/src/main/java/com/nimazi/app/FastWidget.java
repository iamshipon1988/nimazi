package com.nimazi.app;

import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.os.*;
import android.view.View;
import android.widget.RemoteViews;
import org.json.*;

public class FastWidget extends AppWidgetProvider {
    private static final String ROLLOVER = "com.nimazi.app.WIDGET_ROLLOVER";
    @Override public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if (ROLLOVER.equals(intent.getAction())) refresh(c);
    }
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }

    static void refresh(Context c) {
        AppWidgetManager manager = AppWidgetManager.getInstance(c);
        int[] ids = manager.getAppWidgetIds(new ComponentName(c, FastWidget.class));
        if (ids.length == 0) return;
        SharedPreferences prefs = c.getSharedPreferences("fast_widget", 0);
        RemoteViews view = new RemoteViews(c.getPackageName(), R.layout.fast_widget);
        long now = System.currentTimeMillis(), at = 0;
        String name = "Nimazi", label = prefs.getString("empty", "Open Nimazi");
        try {
            JSONArray entries = new JSONArray(prefs.getString("events", "[]"));
            for (int i = 0; i < entries.length(); i++) {
                JSONObject row = entries.getJSONObject(i);
                if (row.getLong("at") <= now) continue;
                at = row.getLong("at");
                name = row.getString("name");
                label = row.getString("label");
                break;
            }
        } catch (JSONException ignored) {}
        view.setTextViewText(R.id.widget_name, name);
        view.setTextViewText(R.id.widget_time, label);
        view.setViewVisibility(R.id.widget_timer, at > 0 ? View.VISIBLE : View.GONE);
        if (at > 0) {
            view.setChronometerCountDown(R.id.widget_timer, true);
            view.setChronometer(R.id.widget_timer, SystemClock.elapsedRealtime() + at - now, null, true);
        }
        Intent launch = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (launch != null) view.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(c, 0, launch, PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(ids, view);
        AlarmManager alarms = (AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent tick = PendingIntent.getBroadcast(c, 0, new Intent(c, FastWidget.class).setAction(ROLLOVER), PendingIntent.FLAG_IMMUTABLE);
        alarms.cancel(tick);
        if (at > 0) {
            if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, tick);
            else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, tick);
        }
    }
}
