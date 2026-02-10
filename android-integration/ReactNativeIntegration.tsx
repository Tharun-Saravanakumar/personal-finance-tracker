// React Native Integration for SMS Auto-Detection
// Alternative to Android WebView for React Native apps

import React, { useEffect } from 'react';
import { PermissionsAndroid, Platform, DeviceEventEmitter } from 'react-native';
import { WebView } from 'react-native-webview';
import SmsListener from 'react-native-android-sms-listener';

/*
 * REQUIRED PACKAGES:
 * npm install react-native-webview
 * npm install react-native-android-sms-listener
 * 
 * Then link: npx react-native link
 */

/*
 * AndroidManifest.xml permissions:
 * <uses-permission android:name="android.permission.RECEIVE_SMS" />
 * <uses-permission android:name="android.permission.READ_SMS" />
 */

export default function FinanceTrackerWebView() {
  let webViewRef = null;
  let smsListener = null;

  useEffect(() => {
    // Check if Android
    if (Platform.OS === 'android') {
      // Check permissions on mount
      checkSMSPermissions();
    }

    // Cleanup on unmount
    return () => {
      if (smsListener) {
        smsListener.remove();
      }
    };
  }, []);

  /**
   * Check if SMS permissions are granted
   */
  const checkSMSPermissions = async () => {
    try {
      const granted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.RECEIVE_SMS
      );
      
      const readGranted = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_SMS
      );

      if (granted && readGranted) {
        // Permissions already granted, register listener
        registerSMSListener();
      }
    } catch (error) {
      console.error('Error checking SMS permissions:', error);
    }
  };

  /**
   * Request SMS permissions from user
   */
  const requestSMSPermissions = async () => {
    try {
      const granted = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
        PermissionsAndroid.PERMISSIONS.READ_SMS,
      ]);

      const receiveSMSGranted =
        granted['android.permission.RECEIVE_SMS'] === PermissionsAndroid.RESULTS.GRANTED;
      const readSMSGranted =
        granted['android.permission.READ_SMS'] === PermissionsAndroid.RESULTS.GRANTED;

      const allGranted = receiveSMSGranted && readSMSGranted;

      // Send result back to WebView
      sendMessageToWebView({
        type: 'SMS_PERMISSION_RESULT',
        granted: allGranted,
      });

      if (allGranted) {
        registerSMSListener();
      }

      return allGranted;
    } catch (error) {
      console.error('Error requesting SMS permissions:', error);
      return false;
    }
  };

  /**
   * Register SMS listener for incoming messages
   */
  const registerSMSListener = () => {
    if (smsListener) {
      return; // Already registered
    }

    try {
      smsListener = SmsListener.addListener((message) => {
        // Message structure:
        // {
        //   originatingAddress: "HDFCBK",
        //   body: "INR 1250.00 debited from...",
        //   timestamp: 1234567890
        // }

        const smsData = {
          type: 'SMS_RECEIVED',
          sender: message.originatingAddress,
          body: message.body,
          timestamp: message.timestamp,
          id: `${message.timestamp}-${message.originatingAddress}`,
        };

        // Send to WebView
        sendMessageToWebView(smsData);
      });

      console.log('SMS listener registered');
    } catch (error) {
      console.error('Error registering SMS listener:', error);
    }
  };

  /**
   * Send message to WebView JavaScript
   */
  const sendMessageToWebView = (data) => {
    if (webViewRef) {
      const message = JSON.stringify(data);
      webViewRef.postMessage(message);
    }
  };

  /**
   * Handle messages from WebView JavaScript
   */
  const handleWebViewMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);

      switch (data.type) {
        case 'REQUEST_SMS_PERMISSION':
          requestSMSPermissions();
          break;

        case 'CHECK_SMS_PERMISSION':
          checkSMSPermissions().then((granted) => {
            sendMessageToWebView({
              type: 'SMS_PERMISSION_STATUS',
              granted: granted,
            });
          });
          break;

        case 'REGISTER_SMS_LISTENER':
          registerSMSListener();
          break;

        default:
          console.log('Unknown message type:', data.type);
      }
    } catch (error) {
      console.error('Error handling WebView message:', error);
    }
  };

  /**
   * Inject JavaScript to set up window.ReactNativeWebView
   */
  const injectedJavaScript = `
    (function() {
      // Set up React Native flag
      window.isReactNative = true;
      
      // Override window.ReactNativeWebView for message handling
      window.originalPostMessage = window.ReactNativeWebView.postMessage;
      
      window.ReactNativeWebView.postMessage = function(data) {
        if (typeof data === 'object') {
          window.originalPostMessage(JSON.stringify(data));
        } else {
          window.originalPostMessage(data);
        }
      };
      
      console.log('React Native bridge initialized');
    })();
    true; // Required for injectedJavaScript
  `;

  return (
    <WebView
      ref={(ref) => (webViewRef = ref)}
      source={{ uri: 'file:///android_asset/index.html' }}
      // Or load from local bundled assets:
      // source={require('./assets/index.html')}
      javaScriptEnabled={true}
      domStorageEnabled={true}
      onMessage={handleWebViewMessage}
      injectedJavaScript={injectedJavaScript}
      onLoadEnd={() => {
        console.log('WebView loaded');
        // Check permissions after load
        checkSMSPermissions();
      }}
      onError={(syntheticEvent) => {
        const { nativeEvent } = syntheticEvent;
        console.error('WebView error: ', nativeEvent);
      }}
    />
  );
}

/*
 * ============================================
 * Usage in React Native App
 * ============================================
 * 
 * 1. Install dependencies:
 *    npm install react-native-webview
 *    npm install react-native-android-sms-listener
 *    npx react-native link
 * 
 * 2. Add permissions to AndroidManifest.xml:
 *    <uses-permission android:name="android.permission.RECEIVE_SMS" />
 *    <uses-permission android:name="android.permission.READ_SMS" />
 * 
 * 3. Import and use component:
 * 
 *    import FinanceTrackerWebView from './FinanceTrackerWebView';
 * 
 *    function App() {
 *      return <FinanceTrackerWebView />;
 *    }
 * 
 * ============================================
 * Alternative: Expo Managed Workflow
 * ============================================
 * 
 * For Expo apps, SMS reading requires ejecting to bare workflow
 * or using expo-sms (limited functionality):
 * 
 * expo install expo-sms
 * 
 * Note: expo-sms only allows SENDING SMS, not reading.
 * For full SMS reading, must use bare React Native.
 * 
 * ============================================
 * Testing
 * ============================================
 * 
 * 1. Run on Android device/emulator:
 *    npx react-native run-android
 * 
 * 2. Send test SMS to device
 * 
 * 3. Check logs:
 *    npx react-native log-android
 * 
 * 4. Debug WebView:
 *    chrome://inspect
 */

// ============================================
// Advanced: Native Module Alternative
// ============================================

/*
 * For more control, create a custom native module:
 * 
 * 1. Create SMSModule.java in android/app/src/main/java/
 * 2. Implement SMS listening in Java
 * 3. Expose methods to React Native
 * 4. Call from JavaScript
 * 
 * Benefits:
 * - More control over SMS handling
 * - Better performance
 * - Custom SMS filtering
 * 
 * Drawbacks:
 * - More complex
 * - Requires Java/Kotlin knowledge
 * - Maintenance overhead
 */

// Example Native Module Bridge (JavaScript side)
/*
import { NativeModules, NativeEventEmitter } from 'react-native';

const { SMSModule } = NativeModules;
const smsEventEmitter = new NativeEventEmitter(SMSModule);

// Request permissions
SMSModule.requestSMSPermission()
  .then(granted => console.log('Permission granted:', granted))
  .catch(error => console.error('Permission error:', error));

// Listen for SMS
const subscription = smsEventEmitter.addListener(
  'onSMSReceived',
  (sms) => {
    console.log('SMS received:', sms);
    // Send to WebView
  }
);

// Cleanup
subscription.remove();
*/
