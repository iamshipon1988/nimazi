package com.nimazi.app.athan;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * The scheduled Athans, kept on the phone so they can be set again after a
 * reboot or an app update (alarms don't survive either). Written by
 * AthanPlugin, read by AthanScheduler and AthanReceiver.
 */
final class AthanStore {
    private static final String PREFS = "nimazi_athan";
    private static final String KEY_ALARMS = "alarms";

    private AthanStore() {}

    /** One Athan: when, which prayer, what to show, which recording. */
    static final class Alarm {
        final int id;
        final long at;            // epoch milliseconds
        final String prayer;
        final String title;
        final String body;
        final String sound;       // res/raw name, e.g. athan_full_makkah
        final int maxSeconds;     // 0 = play to the end ("Short Athan" = 15)
        final String stopLabel;

        Alarm(JSONObject o) {
            id = o.optInt("id");
            at = o.optLong("at");
            prayer = o.optString("prayer", "");
            title = o.optString("title", "Athan");
            body = o.optString("body", "");
            sound = o.optString("sound", "athan_full_default");
            maxSeconds = Math.max(0, o.optInt("maxSeconds", 0));
            stopLabel = o.optString("stopLabel", "Stop");
        }

        JSONObject toJson() throws JSONException {
            return new JSONObject()
                .put("id", id).put("at", at).put("prayer", prayer)
                .put("title", title).put("body", body).put("sound", sound)
                .put("maxSeconds", maxSeconds).put("stopLabel", stopLabel);
        }
    }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static List<Alarm> load(Context context) {
        List<Alarm> list = new ArrayList<>();
        try {
            JSONArray arr = new JSONArray(prefs(context).getString(KEY_ALARMS, "[]"));
            for (int i = 0; i < arr.length(); i++) list.add(new Alarm(arr.getJSONObject(i)));
        } catch (JSONException ignored) {
            // corrupt: treat as empty, the app reschedules on next open
        }
        return list;
    }

    static void save(Context context, List<Alarm> alarms) {
        JSONArray arr = new JSONArray();
        for (Alarm a : alarms) {
            try { arr.put(a.toJson()); } catch (JSONException ignored) {}
        }
        // commit(), not apply(): written before returning, so a reboot right after
        // scheduling can't lose the list (the boot receiver reads it to set alarms again)
        prefs(context).edit().putString(KEY_ALARMS, arr.toString()).commit();
    }

    static Alarm find(Context context, int id) {
        for (Alarm a : load(context)) if (a.id == id) return a;
        return null;
    }
}
