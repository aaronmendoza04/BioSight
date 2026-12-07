package com.biosight.app;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final int RECORD_AUDIO_REQUEST = 1001;
    private static final String OAUTH_SCHEME = "com.biosight.app";
    private static final String OAUTH_EVENT = "biosight:oauth";
    private boolean creating = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        creating = true;

        // BridgeActivity.onCreate() calls onNewIntent(getIntent()) while the
        // WebView is still being created. Keep "creating" true so a cold-start
        // OAuth link is handled by App.getLaunchUrl() instead of being injected
        // into a page that does not exist yet.
        super.onCreate(savedInstanceState);
        creating = false;

        // Android 13+ requires a runtime microphone permission before the
        // WebView can use getUserMedia for audio recording.
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.RECORD_AUDIO}, RECORD_AUDIO_REQUEST);
        }

        // Hardware back button: navigate within the app's WebView history
        // instead of closing the app immediately. Only exit when there is
        // no previous page to return to.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                } else {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);

        if (creating || intent == null) return;

        Uri data = intent.getData();
        if (data == null || !OAUTH_SCHEME.equalsIgnoreCase(data.getScheme())) return;

        // Cumulative with Capacitor's appUrlOpen event. Chrome/Custom Tabs do
        // not always deliver the custom-scheme intent through the plugin, so
        // the WebView gets the callback URL directly as well.
        dispatchOAuthUrl(data.toString());
    }

    private void dispatchOAuthUrl(String url) {
        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) return;

        String quoted = JSONObject.quote(url);
        String script =
            "window.__BIOSIGHT_OAUTH_URL__ = " + quoted + ";" +
            "window.dispatchEvent(new CustomEvent('" + OAUTH_EVENT +
            "', { detail: " + quoted + " }));";

        webView.post(() -> webView.evaluateJavascript(script, null));
    }
}
