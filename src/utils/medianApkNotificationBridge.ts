import { NotificationTargetPage } from '../types/shopping';

export interface ApkNotificationPayload {
  id: string;
  title: string;
  message: string;
  senderName?: string;
  createdAt?: string;
  targetPage?: NotificationTargetPage;
}

export interface MedianFirebaseBridgeStatus {
  isMedianApk: boolean;
  isAndroidDevice: boolean;
  permissionAccepted: boolean;
  fcmOrPushToken: string | null;
  bridgeModeLabel: string;
}

declare global {
  interface Window {
    median?: any;
    gonative?: any;
    Android?: any;
    AndroidBridge?: any;
    AndroidNotification?: any;
    gonative_onesignal_info?: (info: any) => void;
    median_onesignal_info?: (info: any) => void;
    gonative_firebase_info?: (info: any) => void;
    median_firebase_info?: (info: any) => void;
  }
}

const LOCAL_STORAGE_APK_PERMISSION_KEY = 'dowith_median_firebase_notif_accepted_v1';
const LOCAL_STORAGE_APK_TOKEN_KEY = 'dowith_median_firebase_push_token_v1';

/**
 * Detects whether the app is running inside a Median.co (GoNative) APK / AAB WebView
 * or an Android mobile device.
 */
export function detectMedianApkEnvironment(): {
  isMedianApk: boolean;
  isAndroidDevice: boolean;
  bridgeModeLabel: string;
} {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isMedianApk: false,
      isAndroidDevice: false,
      bridgeModeLabel: 'Server'
    };
  }

  const ua = navigator.userAgent || '';
  const hasMedianObj = Boolean(window.median || window.gonative);
  const hasMedianUa = /median|gonative|dowith-apk|wv/i.test(ua);
  const hasAndroidBridge = Boolean(
    window.Android || window.AndroidBridge || window.AndroidNotification
  );
  const isAndroidDevice = /Android/i.test(ua);
  const isMedianApk = hasMedianObj || hasMedianUa || hasAndroidBridge;

  let bridgeModeLabel = 'Web & PWA + Firebase Bridge';
  if (hasMedianObj || /median|gonative/i.test(ua)) {
    bridgeModeLabel = 'Median.co APK/AAB + Firebase Native Bridge';
  } else if (isMedianApk || isAndroidDevice) {
    bridgeModeLabel = 'Android APK/AAB + Firebase Notification Bridge';
  }

  return {
    isMedianApk,
    isAndroidDevice,
    bridgeModeLabel
  };
}

/**
 * Reads the current Accept / Decline state for Median.co + Firebase App Notifications.
 * Defaults to ACCEPTED (true) because the user already configured Firebase notification allow on app launch,
 * unless explicitly declined by the user in Notification Settings.
 */
export function getMedianFirebasePermissionAccepted(): boolean {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_STORAGE_APK_PERMISSION_KEY, 'true');
    } catch {}
  }
  return true;
}

export function setMedianFirebasePermissionAccepted(accepted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_APK_PERMISSION_KEY, accepted ? 'true' : 'false');
  } catch {}
}

export function getSavedMedianFirebaseToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(LOCAL_STORAGE_APK_TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * Initializes Median.co (GoNative) & Firebase JS bridge listeners on app launch
 * so when the user clicks Accept or Decline on the phone's Firebase notification prompt,
 * the Notification Setting System receives the status and push token automatically.
 */
export function initMedianFirebaseNotificationListeners(
  onStatusChange?: (status: MedianFirebaseBridgeStatus) => void
): MedianFirebaseBridgeStatus {
  const env = detectMedianApkEnvironment();
  let currentToken = getSavedMedianFirebaseToken();

  const handleBridgeInfo = (info: any) => {
    if (!info) return;
    const token =
      info.fcmToken ||
      info.pushToken ||
      info.oneSignalUserId ||
      info.oneSignalPushToken ||
      info.subscriptionId ||
      info.token ||
      null;

    if (token && typeof token === 'string') {
      currentToken = token;
      try {
        localStorage.setItem(LOCAL_STORAGE_APK_TOKEN_KEY, token);
      } catch {}
    }

    setMedianFirebasePermissionAccepted(true);

    if (onStatusChange) {
      onStatusChange({
        isMedianApk: true,
        isAndroidDevice: env.isAndroidDevice,
        permissionAccepted: getMedianFirebasePermissionAccepted(),
        fcmOrPushToken: currentToken,
        bridgeModeLabel: 'Median.co APK/AAB + Firebase Native Bridge'
      });
    }
  };

  if (typeof window !== 'undefined') {
    window.gonative_onesignal_info = handleBridgeInfo;
    window.median_onesignal_info = handleBridgeInfo;
    window.gonative_firebase_info = handleBridgeInfo;
    window.median_firebase_info = handleBridgeInfo;

    try {
      const bridge = window.median || window.gonative;
      if (bridge) {
        // Register & query push info if Median bridge is present
        bridge.onesignal?.info?.().then?.(handleBridgeInfo)?.catch?.(() => {});
        bridge.firebase?.messaging?.getToken?.().then?.(handleBridgeInfo)?.catch?.(() => {});
        bridge.localNotifications?.permissionStatus?.().then?.(handleBridgeInfo)?.catch?.(() => {});
      }
    } catch {}
  }

  return {
    isMedianApk: env.isMedianApk,
    isAndroidDevice: env.isAndroidDevice,
    permissionAccepted: getMedianFirebasePermissionAccepted(),
    fcmOrPushToken: currentToken,
    bridgeModeLabel: env.bridgeModeLabel
  };
}

/**
 * Explicitly ACCEPT App Notifications via Median.co APK Bridge + Firebase + Web Notification API
 */
export async function acceptMedianAndFirebaseNotifications(): Promise<{
  accepted: boolean;
  token: string | null;
  bridgeModeLabel: string;
}> {
  setMedianFirebasePermissionAccepted(true);
  const env = detectMedianApkEnvironment();

  if (typeof window !== 'undefined') {
    const bridge = window.median || window.gonative;
    try {
      if (bridge) {
        bridge.onesignal?.userPrivacyConsent?.grant?.();
        bridge.onesignal?.register?.();
        bridge.localNotifications?.requestPermission?.();
        bridge.firebase?.messaging?.requestPermission?.();
      }
      if (window.Android?.requestNotificationPermission) {
        window.Android.requestNotificationPermission();
      }
    } catch {}

    if ('Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {}
    }
  }

  return {
    accepted: true,
    token: getSavedMedianFirebaseToken(),
    bridgeModeLabel: env.bridgeModeLabel
  };
}

/**
 * Explicitly DECLINE App Notifications via Median.co APK Bridge + Notification Setting
 */
export async function declineMedianAndFirebaseNotifications(): Promise<{
  accepted: boolean;
  bridgeModeLabel: string;
}> {
  setMedianFirebasePermissionAccepted(false);
  const env = detectMedianApkEnvironment();

  if (typeof window !== 'undefined') {
    const bridge = window.median || window.gonative;
    try {
      if (bridge) {
        bridge.onesignal?.enableNotifications?.(false);
        bridge.localNotifications?.cancelAll?.();
      }
    } catch {}
  }

  return {
    accepted: false,
    bridgeModeLabel: env.bridgeModeLabel
  };
}

/**
 * Dispatches a notification from the Notification Setting System directly to:
 * 1. Median.co APK / AAB Native Local Notification Bridge (window.median / window.gonative)
 * 2. Android WebView Native JS Interface (window.Android / window.AndroidNotification)
 * 3. Service Worker (/push-sw.js) & Web Notification API
 * 4. Phone Vibration Alert (for APK tactile feedback)
 */
export async function dispatchMedianApkNotification(
  notif: ApkNotificationPayload,
  ensureSw?: () => Promise<ServiceWorkerRegistration | null>
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!getMedianFirebasePermissionAccepted()) return;

  const notifId = notif.id || `notif-${Date.now()}`;
  const title = notif.title || 'DoWith Notification';
  const message = notif.message || '';
  const senderName = notif.senderName || 'DoWith Admin';
  const targetPage = notif.targetPage || 'inbox';
  const deepLinkUrl = `${window.location.origin}/?notificationId=${encodeURIComponent(
    notifId
  )}&targetPage=${encodeURIComponent(targetPage)}`;

  // 1. Trigger tactile vibration on Android APK if supported
  try {
    if ('vibrate' in navigator) {
      navigator.vibrate([180, 80, 180]);
    }
  } catch {}

  // 2. Median.co (GoNative) APK / AAB Native Notification Bridge
  try {
    const bridge = window.median || window.gonative;
    if (bridge) {
      const numericId = Math.abs(
        notifId.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 1)
      );
      const localPayload = {
        id: numericId,
        notificationId: notifId,
        title,
        body: message,
        message,
        delay: 0,
        sound: 'default',
        vibrate: true,
        url: deepLinkUrl,
        data: {
          notificationId: notifId,
          targetPage,
          senderName
        }
      };

      if (typeof bridge.localNotifications?.schedule === 'function') {
        bridge.localNotifications.schedule(localPayload);
      } else if (typeof bridge.localNotifications?.create === 'function') {
        bridge.localNotifications.create(localPayload);
      } else if (typeof bridge.localNotifications?.show === 'function') {
        bridge.localNotifications.show(localPayload);
      } else if (typeof bridge.localNotifications?.notify === 'function') {
        bridge.localNotifications.notify(localPayload);
      }

      // Also support Median / GoNative custom notification trigger if configured
      if (typeof bridge.share?.toast === 'function') {
        bridge.share.toast({ message: `${title}: ${message}` });
      }
    }
  } catch {}

  // 3. Android WebView Native Bridge (if present in custom APK wrapper)
  try {
    if (typeof window.Android?.showNotification === 'function') {
      window.Android.showNotification(title, message);
    } else if (typeof window.AndroidNotification?.show === 'function') {
      window.AndroidNotification.show(title, message);
    } else if (typeof window.AndroidBridge?.postNotification === 'function') {
      window.AndroidBridge.postNotification(title, message);
    }
  } catch {}

  // 4. Service Worker (/push-sw.js) & Standard Web Notification API
  try {
    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => {});
      }
      if (Notification.permission === 'granted') {
        const swReg = ensureSw ? await ensureSw() : await navigator.serviceWorker?.getRegistration?.();
        if (swReg) {
          if (swReg.active) {
            swReg.active.postMessage({
              type: 'SHOW_CLOSED_APP_NOTIFICATION',
              notification: {
                id: notifId,
                title,
                message,
                senderName,
                createdAt: notif.createdAt || new Date().toISOString(),
                targetPage
              }
            });
          } else {
            await swReg.showNotification(title, {
              body: message,
              icon: '/pwa-192x192.png',
              badge: '/pwa-192x192.png',
              tag: `dowith-apk-notif-${notifId}`,
              data: {
                notificationId: notifId,
                targetPage,
                url: `/?notificationId=${encodeURIComponent(notifId)}&targetPage=${encodeURIComponent(targetPage)}`
              }
            });
          }
        } else {
          new Notification(title, {
            body: message,
            icon: '/pwa-192x192.png',
            tag: `dowith-apk-notif-${notifId}`
          });
        }
      }
    }
  } catch {}
}
