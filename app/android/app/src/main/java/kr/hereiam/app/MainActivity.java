package kr.hereiam.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(HereFilesPlugin.class); // 파일 저장(관리자 txt 내려받기)
        super.onCreate(savedInstanceState);
        // 카카오톡 공유(intent://, kakaolink://), 문자(sms:), 전화(tel:) 링크를 해당 앱으로 넘김
        bridge.setWebViewClient(new BridgeWebViewClient(bridge) {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (openExternal(request.getUrl().toString())) return true;
                return super.shouldOverrideUrlLoading(view, request);
            }
        });
        openDeepLink(getIntent());

        // 뒤로가기: 열린 창(설정, 내 촬영 등)이 있으면 닫고 첫 화면으로. 첫 화면이면 앱을 뒤로 보냄
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                bridge.getWebView().evaluateJavascript(
                    "(window.__appBack&&window.__appBack())?'1':'0'",
                    v -> { if (v == null || !v.contains("1")) moveTaskToBack(true); });
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openDeepLink(intent);
    }

    // hereiam://open?s=..&k=.. 로 열리면 앱 안의 받는 화면(?s=..&k=..)을 띄움
    private void openDeepLink(Intent intent) {
        if (intent == null || intent.getData() == null) return;
        Uri u = intent.getData();
        boolean custom = "hereiam".equals(u.getScheme());
        boolean web = "https".equals(u.getScheme())
                && ("hellohereiam.com".equals(u.getHost()) || "kjm78448.github.io".equals(u.getHost()));
        if (!custom && !web) return;
        String q = u.getEncodedQuery();
        String url = "https://hellohereiam.com/" + (q != null ? "?" + q : "");
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(url));
    }

    private boolean openExternal(String url) {
        if (url == null) return false;
        String lower = url.toLowerCase();
        if (lower.startsWith("http:") || lower.startsWith("https:") || lower.startsWith("about:")
                || lower.startsWith("data:") || lower.startsWith("blob:") || lower.startsWith("javascript:")) {
            return false;
        }
        try {
            if (lower.startsWith("intent:")) {
                Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                intent.setComponent(null);
                intent.setSelector(null);
                try {
                    startActivity(intent);
                } catch (ActivityNotFoundException e) {
                    String fallback = intent.getStringExtra("browser_fallback_url");
                    if (fallback != null) {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(fallback)));
                    } else if (intent.getPackage() != null) {
                        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + intent.getPackage())));
                    }
                }
                return true;
            }
            if (lower.startsWith("sms:") || lower.startsWith("smsto:")) {
                // 문자 본문은 sms_body 로 통째로 넘김 (주소 안의 & 가 잘리지 않게)
                String body = "";
                int i = url.indexOf("body=");
                if (i >= 0) {
                    String raw = url.substring(i + 5);
                    int amp = raw.indexOf('&');
                    if (amp >= 0) raw = raw.substring(0, amp);
                    body = java.net.URLDecoder.decode(raw.replace("+", "%2B"), "UTF-8");
                }
                Intent sms = new Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:"));
                sms.putExtra("sms_body", body);
                startActivity(sms);
                return true;
            }
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception e) {
            // 열 수 있는 앱이 없으면 무시
        }
        return true;
    }
}
