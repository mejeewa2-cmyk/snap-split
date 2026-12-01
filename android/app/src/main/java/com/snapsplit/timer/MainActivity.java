package com.snapsplit.timer;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.view.Window;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private boolean shellListenerAdded = false;
    private static final String SHELL_JS = """
        (function () {
          if (window.__snapsplitShell) return;
          window.__snapsplitShell = true;
          var style = document.createElement('style');
          style.id = 'snapsplit-shell';
          style.textContent = [
            'button, a, input, select, textarea, [role="button"] { min-height: 44px; min-width: 44px; }',
            'button, a, [role="button"] { -webkit-tap-highlight-color: transparent; }',
            '@media (hover: none) { button:hover, a:hover, [role="button"]:hover { outline: none; } }'
          ].join('');
          document.head.appendChild(style);
          document.addEventListener('focusin', function (event) {
            var target = event.target;
            if (!target || !target.scrollIntoView) return;
            setTimeout(function () {
              target.scrollIntoView({ block: 'center', inline: 'nearest' });
            }, 280);
          }, true);
        })();
        """;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, true);
        window.setStatusBarColor(0xFF10140F);
        window.setNavigationBarColor(0xFF10140F);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, window.getDecorView());
        bars.setAppearanceLightStatusBars(false);
        bars.setAppearanceLightNavigationBars(false);

        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(
                this,
                new String[] { Manifest.permission.RECORD_AUDIO, Manifest.permission.MODIFY_AUDIO_SETTINGS },
                1001
            );
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = getBridge() == null ? null : getBridge().getWebView();
                if (webView != null && webView.canGoBack()) {
                    webView.goBack();
                    return;
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
            }
        });
    }

    @Override
    public void onStart() {
        super.onStart();
        if (shellListenerAdded) return;
        shellListenerAdded = true;
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                webView.post(() -> webView.evaluateJavascript(SHELL_JS, null));
            }
        });
    }
}
