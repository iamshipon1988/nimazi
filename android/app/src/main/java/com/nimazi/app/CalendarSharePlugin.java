package com.nimazi.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

@CapacitorPlugin(name = "CalendarShare")
public class CalendarSharePlugin extends Plugin {
    @PluginMethod
    public void share(PluginCall call) {
        String png = call.getString("png", "");
        if (png.length() > 8_000_000 || !png.startsWith("iVBORw0KGgo")) {
            call.reject("Invalid calendar image");
            return;
        }
        try {
            File image = new File(getContext().getCacheDir(), "Nimazi-Ramadan.png");
            try (FileOutputStream out = new FileOutputStream(image)) {
                out.write(Base64.decode(png, Base64.DEFAULT));
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", image);
            Intent intent = new Intent(Intent.ACTION_SEND)
                .setType("image/png")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.setClipData(ClipData.newRawUri("Nimazi", uri));
            getActivity().startActivity(Intent.createChooser(intent, null));
            call.resolve();
        } catch (IOException | RuntimeException error) {
            call.reject("Could not share calendar", error);
        }
    }
}
