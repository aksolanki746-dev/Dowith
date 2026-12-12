/* DoWith Official Firebase Cloud Messaging & APK Background Notification Service Worker */

const APK_CLOUD_ORIGIN = 'https://ais-pre-k2pnjgtctllf6m2oqpivq3-770352125310.asia-northeast1.run.app';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function parseFcmOrPushPayload(raw) {
  const fallback = {
    id: 'notif-' + Date.now(),
    title: 'DoWith Store Notification',
    message: 'You have a new update from DoWith.',
    targetPage: 'inbox',
    senderName: 'DoWith Admin',
    createdAt: new Date().toISOString(),
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png'
  };
  if (!raw || typeof raw !== 'object') return fallback;
  const notifObj = raw.notification || raw.data || raw;
  return {
    id: raw.id || raw.notificationId || notifObj.id || notifObj.notificationId || fallback.id,
    title: raw.title || notifObj.title || fallback.title,
    message: raw.message || raw.body || notifObj.body || notifObj.message || fallback.message,
    targetPage: raw.targetPage || notifObj.targetPage || fallback.targetPage,
    senderName: raw.senderName || notifObj.senderName || fallback.senderName,
    createdAt: raw.createdAt || notifObj.createdAt || fallback.createdAt,
    icon: raw.icon || notifObj.icon || fallback.icon,
    badge: raw.badge || notifObj.badge || fallback.badge
  };
}

async function displayApkSystemNotification(payload) {
  const notificationId = payload.id || ('notif-' + Date.now());
  const targetPage = payload.targetPage || 'inbox';
  const targetUrl =
    '/?notificationId=' +
    encodeURIComponent(notificationId) +
    '&targetPage=' +
    encodeURIComponent(targetPage);

  return self.registration.showNotification(payload.title || 'DoWith Store', {
    body: payload.message || '',
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/pwa-192x192.png',
    tag: 'dowith-apk-notif-' + notificationId,
    renotify: true,
    vibrate: [200, 100, 200],
    data: {
      notificationId,
      targetPage,
      url: targetUrl,
      createdAt: payload.createdAt || new Date().toISOString(),
      cloudOrigin: APK_CLOUD_ORIGIN
    },
    actions: [
      { action: 'open', title: 'Open App' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  });
}

self.addEventListener('push', (event) => {
  let payload = parseFcmOrPushPayload({});
  if (event.data) {
    try {
      payload = parseFcmOrPushPayload(event.data.json());
    } catch (_) {
      try {
        payload = parseFcmOrPushPayload({ message: event.data.text() });
      } catch (_) {}
    }
  }

  event.waitUntil(
    Promise.all([
      displayApkSystemNotification(payload),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
        clients.forEach((client) => {
          client.postMessage({
            type: 'DOWITH_PUSH_RECEIVED',
            notification: payload
          });
        });
      })
    ])
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;
  if (
    (data.type === 'SHOW_CLOSED_APP_NOTIFICATION' ||
      data.type === 'SHOW_APK_NOTIFICATION' ||
      data.type === 'SHOW_FIREBASE_PHONE_NOTIFICATION') &&
    data.notification
  ) {
    const payload = parseFcmOrPushPayload(data.notification);
    event.waitUntil(displayApkSystemNotification(payload));
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const data = event.notification.data || {};
  const notificationId = data.notificationId || '';
  const targetPage = data.targetPage || 'inbox';
  const targetUrl =
    data.url ||
    ('/?notificationId=' +
      encodeURIComponent(notificationId) +
      '&targetPage=' +
      encodeURIComponent(targetPage));

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'DOWITH_OPEN_NOTIFICATION',
            notificationId,
            targetPage,
            url: targetUrl
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
