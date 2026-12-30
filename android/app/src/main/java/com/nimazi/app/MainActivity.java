package com.nimazi.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.nimazi.app.athan.AthanPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The app's own plugin (full Athan at prayer time, Android only)
        registerPlugin(AthanPlugin.class);
        registerPlugin(SeasonalIconPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
