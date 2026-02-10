// Android WebView Integration for SMS Auto-Detection
// This file provides example code for Android app developers
// to integrate SMS listening with the web-based expense tracker

package com.example.financetracker;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Telephony;
import android.telephony.SmsMessage;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;

/**
 * Main Activity with WebView and SMS Integration
 * 
 * REQUIRED PERMISSIONS in AndroidManifest.xml:
 * <uses-permission android:name="android.permission.RECEIVE_SMS" />
 * <uses-permission android:name="android.permission.READ_SMS" />
 * <uses-permission android:name="android.permission.INTERNET" />
 */
public class MainActivity extends AppCompatActivity {
    
    private static final int SMS_PERMISSION_CODE = 101;
    private WebView webView;
    private SMSBroadcastReceiver smsReceiver;
    
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        
        // Initialize WebView
        webView = findViewById(R.id.webView);
        setupWebView();
        
        // Load the expense tracker app
        webView.loadUrl("file:///android_asset/index.html");
    }
    
    /**
     * Setup WebView with JavaScript interface
     */
    private void setupWebView() {
        // Enable JavaScript
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        
        // Add JavaScript interface for SMS operations
        webView.addJavascriptInterface(new SMSJavaScriptInterface(), "Android");
        
        // Set WebView client
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                
                // Check if SMS permissions are granted
                if (hasSMSPermission()) {
                    // Register SMS receiver
                    registerSMSReceiver();
                }
            }
        });
    }
    
    /**
     * JavaScript Interface for SMS operations
     */
    public class SMSJavaScriptInterface {
        
        /**
         * Request SMS permissions from JavaScript
         */
        @JavascriptInterface
        public boolean requestSMSPermission() {
            runOnUiThread(() -> {
                if (!hasSMSPermission()) {
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[]{
                            Manifest.permission.RECEIVE_SMS,
                            Manifest.permission.READ_SMS
                        },
                        SMS_PERMISSION_CODE
                    );
                } else {
                    // Permission already granted
                    notifyPermissionResult(true);
                }
            });
            return hasSMSPermission();
        }
        
        /**
         * Check if SMS permission is granted
         */
        @JavascriptInterface
        public boolean hasSMSPermission() {
            return MainActivity.this.hasSMSPermission();
        }
        
        /**
         * Register SMS listener from JavaScript
         */
        @JavascriptInterface
        public void registerSMSListener() {
            runOnUiThread(() -> {
                if (hasSMSPermission()) {
                    registerSMSReceiver();
                }
            });
        }
        
        /**
         * Get recent SMS messages
         * Returns JSON array of messages
         */
        @JavascriptInterface
        public String getRecentSMS(int count) {
            if (!hasSMSPermission()) {
                return "[]";
            }
            
            try {
                JSONArray messages = new JSONArray();
                // Implementation to read recent SMS from content provider
                // This is a simplified example
                return messages.toString();
            } catch (Exception e) {
                e.printStackTrace();
                return "[]";
            }
        }
    }
    
    /**
     * Check if app has SMS permissions
     */
    private boolean hasSMSPermission() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.RECEIVE_SMS) 
                == PackageManager.PERMISSION_GRANTED
            && ContextCompat.checkSelfPermission(this, Manifest.permission.READ_SMS)
                == PackageManager.PERMISSION_GRANTED;
    }
    
    /**
     * Register broadcast receiver for incoming SMS
     */
    private void registerSMSReceiver() {
        if (smsReceiver == null) {
            smsReceiver = new SMSBroadcastReceiver();
            IntentFilter filter = new IntentFilter();
            filter.addAction(Telephony.Sms.Intents.SMS_RECEIVED_ACTION);
            registerReceiver(smsReceiver, filter);
        }
    }
    
    /**
     * Unregister SMS receiver
     */
    private void unregisterSMSReceiver() {
        if (smsReceiver != null) {
            try {
                unregisterReceiver(smsReceiver);
                smsReceiver = null;
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
    }
    
    /**
     * Handle permission request result
     */
    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        
        if (requestCode == SMS_PERMISSION_CODE) {
            boolean granted = grantResults.length > 0 
                && grantResults[0] == PackageManager.PERMISSION_GRANTED
                && grantResults[1] == PackageManager.PERMISSION_GRANTED;
            
            notifyPermissionResult(granted);
            
            if (granted) {
                registerSMSReceiver();
            }
        }
    }
    
    /**
     * Notify JavaScript about permission result
     */
    private void notifyPermissionResult(boolean granted) {
        String script = String.format(
            "window.dispatchEvent(new MessageEvent('message', {" +
            "  data: JSON.stringify({" +
            "    type: 'SMS_PERMISSION_RESULT'," +
            "    granted: %b" +
            "  })" +
            "}));",
            granted
        );
        
        runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                webView.evaluateJavascript(script, null);
            } else {
                webView.loadUrl("javascript:" + script);
            }
        });
    }
    
    /**
     * Send SMS data to JavaScript
     */
    private void sendSMSToJavaScript(String sender, String message, long timestamp) {
        try {
            JSONObject data = new JSONObject();
            data.put("type", "SMS_RECEIVED");
            data.put("sender", sender);
            data.put("body", message);
            data.put("timestamp", timestamp);
            data.put("id", timestamp + "-" + sender);
            
            String script = String.format(
                "window.dispatchEvent(new MessageEvent('message', {" +
                "  data: %s" +
                "}));",
                data.toString()
            );
            
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.KITKAT) {
                    webView.evaluateJavascript(script, null);
                } else {
                    webView.loadUrl("javascript:" + script);
                }
            });
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
    
    /**
     * Broadcast Receiver for incoming SMS
     */
    private class SMSBroadcastReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) {
                Bundle bundle = intent.getExtras();
                if (bundle != null) {
                    try {
                        Object[] pdus = (Object[]) bundle.get("pdus");
                        if (pdus != null) {
                            for (Object pdu : pdus) {
                                SmsMessage smsMessage = SmsMessage.createFromPdu((byte[]) pdu);
                                
                                String sender = smsMessage.getDisplayOriginatingAddress();
                                String message = smsMessage.getMessageBody();
                                long timestamp = smsMessage.getTimestampMillis();
                                
                                // Send to JavaScript
                                sendSMSToJavaScript(sender, message, timestamp);
                            }
                        }
                    } catch (Exception e) {
                        e.printStackTrace();
                    }
                }
            }
        }
    }
    
    @Override
    protected void onDestroy() {
        super.onDestroy();
        unregisterSMSReceiver();
    }
    
    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}

/*
 * ============================================
 * AndroidManifest.xml Configuration
 * ============================================
 * 
 * Add these permissions:
 * 
 * <uses-permission android:name="android.permission.RECEIVE_SMS" />
 * <uses-permission android:name="android.permission.READ_SMS" />
 * <uses-permission android:name="android.permission.INTERNET" />
 * 
 * ============================================
 * build.gradle Configuration
 * ============================================
 * 
 * dependencies {
 *     implementation 'androidx.appcompat:appcompat:1.6.1'
 *     implementation 'androidx.webkit:webkit:1.8.0'
 * }
 * 
 * ============================================
 * Important Notes
 * ============================================
 * 
 * 1. SMS permissions are dangerous permissions in Android 6.0+
 *    They require runtime permission requests
 * 
 * 2. Google Play has strict policies about SMS permissions
 *    Make sure to:
 *    - Clearly explain why you need SMS access
 *    - Use it only for the stated purpose
 *    - Provide privacy policy
 * 
 * 3. For production apps, consider:
 *    - Using SMS Retriever API for less intrusive access
 *    - Implementing user consent dialogs
 *    - Adding settings to disable SMS reading
 * 
 * 4. Test thoroughly on different Android versions
 * 
 * 5. Consider alternative approaches:
 *    - Manual SMS paste (already implemented)
 *    - Share intent integration
 *    - SMS Retriever API for verification
 */
