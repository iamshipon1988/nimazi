package com.nimazi.app.athan;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Android only. Lets the web app (js/native-alerts.js) schedule the full
 * Athan as system alarms, so it plays at prayer time with Nimazi closed.
 *
 *   AthanAlarm.schedule({ alarms: [{ id, at, prayer, title, body, sound, maxSeconds, stopLabel }] })
 *   AthanAlarm.cancelAll()
 *   AthanAlarm.stop()            // stop an Athan that is playing
 *   AthanAlarm.getScheduled()    // { alarms, exact }
 */
@CapacitorPlugin(name = "AthanAlarm")
public class AthanPlugin extends Plugin {

    @PluginMethod
    public void schedule(PluginCall call) {
        JSArray arr = call.getArray("alarms");
        List<AthanStore.Alarm> alarms = new ArrayList<>();
        try {
            if (arr != null) for (int i = 0; i < arr.length(); i++) alarms.add(new AthanStore.Alarm(arr.getJSONObject(i)));
        } catch (JSONException e) {
            call.reject("Bad alarms", e);
            return;
        }
        AthanNotifications.ensureChannels(getContext());
        AthanScheduler.replaceAll(getContext(), alarms);
        JSObject ret = new JSObject();
        ret.put("count", alarms.size());
        ret.put("exact", AthanScheduler.canScheduleExact(getContext()));
        call.resolve(ret);
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        AthanScheduler.cancelAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        AthanService.stop(getContext());
        call.resolve();
    }

    @PluginMethod
    public void getScheduled(PluginCall call) {
        JSArray arr = new JSArray();
        for (AthanStore.Alarm a : AthanStore.load(getContext())) {
            try { arr.put(a.toJson()); } catch (JSONException ignored) {}
        }
        JSObject ret = new JSObject();
        ret.put("alarms", arr);
        ret.put("exact", AthanScheduler.canScheduleExact(getContext()));
        call.resolve(ret);
    }
}
