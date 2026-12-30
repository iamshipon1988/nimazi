package com.nimazi.app;

import android.content.ComponentName;
import android.content.pm.PackageManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SeasonalIcon")
public class SeasonalIconPlugin extends Plugin {
    @PluginMethod
    public void apply(PluginCall call) {
        boolean ramadan = call.getBoolean("ramadan", false);
        try {
            // Enable the destination first so a launcher is always available.
            setLauncher(ramadan, true);
            setLauncher(!ramadan, false);
            call.resolve();
        } catch (RuntimeException error) {
            call.reject("Unable to change launcher icon", error);
        }
    }

    private void setLauncher(boolean seasonal, boolean enabled) {
        PackageManager manager = getContext().getPackageManager();
        String name = seasonal ? ".RamadanLauncher" : ".DefaultLauncher";
        ComponentName alias = new ComponentName(getContext(), getContext().getPackageName() + name);
        int state = manager.getComponentEnabledSetting(alias);
        boolean active = state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
            ? !seasonal : state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED;
        if (active != enabled) {
            manager.setComponentEnabledSetting(alias, enabled
                ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                : PackageManager.COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP);
        }
    }
}
