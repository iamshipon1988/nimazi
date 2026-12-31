package com.nimazi.app;

import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FastWidget")
public class FastWidgetPlugin extends Plugin {
    @PluginMethod public void update(PluginCall call) {
        getContext().getSharedPreferences("fast_widget", 0).edit()
            .putString("events", call.getArray("events", new JSArray()).toString())
            .putString("empty", call.getString("empty", "Open Nimazi")).apply();
        FastWidget.refresh(getContext());
        call.resolve();
    }
}
