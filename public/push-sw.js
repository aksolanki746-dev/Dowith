/* DoWith Official Offline & Background Closed-App (🔒) Notification Service Worker */

const OFFLINE_NOTIF_CACHE = 'dowith-offline-notifications-v1';
let storedUserIdentity = { email: '', userId: '', visitorId: '' };
const shownNotificationIds = new Set();

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function buildNotificationPayload(raw) {
  const base = {
    id: 'notif-' + Date.now(),
    title: 'DoWith Notification',
    message: 'You have a new notification from DoWith.',
    targetPage: 'inbox',
    senderName: 'DoWith Admin',
    createdAt: new Date().toISOString(),
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png'
  };
  if (!raw || typeof raw !== 'object') return base;
  return Object.assign({}, base, raw, {
    id: raw.id || raw.notificationId || base.id,
    title: raw.title || base.title,
    message: raw.message || raw.body || base.message,
    targetPage: raw.targetPage || base.targetPage,
    senderName: raw.senderName || base.senderName,
    createdAt: raw.createdAt || base.createdAt,
    icon: raw.icon || base.icon,
    badge: raw.badge || base.badge
  });
}

async function cacheOfflineNotification(payload) {
  try {
    const cache = await caches.open(OFFLINE_NOTIF_CACHE);
    const res = new Response(JSON.stringify(payload), {
      headers: { 'Content-Type': 'application/json' }
    });
    await cache.put('/offline-notif/' + encodeURIComponent(payload.id), res);
  } catch (_) {}
}

async function showClosedAppNotification(payload) {
  const notificationId = payload.id || ('notif-' + Date.now());
  shownNotificationIds.add(notificationId);
  await cacheOfflineNotification(payload);

  const targetPage = payload.targetPage || 'inbox';
  const targetUrl =
    '/?notificationId=' +
    encodeURIComponent(notificationId) +
    '&targetPage=' +
    encodeURIComponent(targetPage);

  const options = {
    body: payload.message || payload.body || '',
    icon: payload.icon || '/pwa-192x192.png',
    badge: payload.badge || '/pwa-192x192.png',
    tag: 'dowith-closed-app-notif-' + notificationId,
    renotify: true,
    requireInteraction: false,
    vibrate: [200, 100, 200],
    data: {
      notificationId: notificationId,
      targetPage: targetPage,
      url: targetUrl,
      createdAt: payload.createdAt || new Date().toISOString()
    },
    actions: [
      {
        action: 'open',
        title: 'Open App'
      },
      {
        action: 'dismiss',
        title: 'Dismiss'
      }
    ]
  };

  return self.registration.showNotification(payload.title || 'DoWith Store', options);
}

// 1. Real Web Push Event (Triggers even when the app is completely closed 🔒 or in background)
self.addEventListener('push', (event) => {
  let payload = buildNotificationPayload({});

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = buildNotificationPayload(parsed);
    } catch (e) {
      try {
        payload = buildNotificationPayload({ message: event.data.text() });
      } catch (_) {}
    }
  }

  event.waitUntil(
    Promise.all([
      showClosedAppNotification(payload),
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
        windowClients.forEach((client) => {
          client.postMessage({
            type: 'DOWITH_PUSH_RECEIVED',
            notification: payload
          });
        });
      })
    ])
  );
});

// 2. Direct Message from App / Admin Settings for Offline & Background Closed-App (🔒) Delivery
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'REGISTER_USER_IDENTITY') {
    storedUserIdentity = {
      email: data.email || storedUserIdentity.email || '',
      userId: data.userId || storedUserIdentity.userId || '',
      visitorId: data.visitorId || storedUserIdentity.visitorId || ''
    };
    if (Array.isArray(data.knownIds)) {
      data.knownIds.forEach((id) => shownNotificationIds.add(id));
    }
    return;
  }

  if (
    (data.type === 'SHOW_CLOSED_APP_NOTIFICATION' ||
      data.type === 'SHOW_APK_NOTIFICATION' ||
      data.type === 'SHOW_FIREBASE_PHONE_NOTIFICATION') &&
    data.notification
  ) {
    const payload = buildNotificationPayload(data.notification);
    event.waitUntil(showClosedAppNotification(payload));
  }
});

const CLOUD_API_ORIGIN = 'https://ais-pre-k2pnjgtctllf6m2oqpivq3-770352125310.asia-northeast1.run.app';

// 3. Background Poll inside Service Worker for Closed / Background App (🔒) & APK Build
async function pollNotificationsWhileBackgrounded() {
  try {
    const qs = new URLSearchParams({
      email: storedUserIdentity.email || '',
      userId: storedUserIdentity.userId || '',
      visitorId: storedUserIdentity.visitorId || ''
    }).toString();

    let res;
    try {
      res = await fetch('/api/notifications?' + qs);
      if (!res.ok) throw new Error('local api failed');
    } catch (_) {
      res = await fetch(CLOUD_API_ORIGIN + '/api/notifications?' + qs);
    }

    if (!res || !res.ok) return;
    const data = await res.json();
    if (!data || !Array.isArray(data.notifications)) return;

    for (const n of data.notifications) {
      if (!n || !n.id) continue;
      await cacheOfflineNotification(n);
      const ageMs = Date.now() - new Date(n.createdAt || 0).getTime();
      if (!n.isRead && !shownNotificationIds.has(n.id) && ageMs >= 0 && ageMs < 90000) {
        shownNotificationIds.add(n.id);
        await showClosedAppNotification(n);
      }
    }
  } catch (_) {}
}

setInterval(pollNotificationsWhileBackgrounded, 5000);

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'dismiss') {
    return;
  }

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
            notificationId: notificationId,
            targetPage: targetPage,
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

// 4. Offline Navigation Page Fallback ("connect network 🛜 you are offline now connect the wifi")
const OFFLINE_FALLBACK_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Connect Network 🛜 — Offline</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
    body {
      min-height: 100vh;
      background: #020617;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .card {
      width: 100%;
      max-width: 480px;
      background: linear-gradient(180deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%);
      border: 2px solid rgba(99, 102, 241, 0.6);
      border-radius: 24px;
      padding: 32px 24px;
      text-align: center;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.75);
    }
    .icon-box {
      width: 88px;
      height: 88px;
      margin: 0 auto 20px;
      border-radius: 24px;
      background: rgba(99, 102, 241, 0.2);
      border: 2px solid rgba(129, 140, 248, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 42px;
    }
    .badge {
      display: inline-block;
      padding: 4px 14px;
      border-radius: 999px;
      background: rgba(244, 63, 94, 0.2);
      border: 1px solid rgba(251, 113, 133, 0.4);
      color: #fda4af;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      margin-bottom: 18px;
    }
    .msg-box {
      background: rgba(2, 6, 23, 0.8);
      border: 1px solid rgba(99, 102, 241, 0.4);
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 20px;
    }
    h1 {
      font-size: 22px;
      font-weight: 900;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .sub {
      color: #fcd34d;
      font-size: 15px;
      font-weight: 800;
      margin-bottom: 6px;
    }
    .exact {
      color: #cbd5e1;
      font-size: 12px;
    }
    button {
      width: 100%;
      padding: 14px 20px;
      border: none;
      border-radius: 16px;
      background: linear-gradient(90deg, #4f46e5, #2563eb, #4f46e5);
      color: #fff;
      font-weight: 900;
      font-size: 13px;
      text-transform: uppercase;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="icon-box">🛜</div>
    <div class="badge">● No Internet Connection</div>
    <div class="msg-box">
      <h1>Connect Network 🛜</h1>
      <p class="sub">You are offline now — connect the WiFi</p>
      <p class="exact">connect network 🛜 you are offline now connect the wifi</p>
    </div>
    <button onclick="window.location.reload()">🛜 Retry Connection / Connect WiFi</button>
  </div>
  <script>
    window.addEventListener('online', function () {
      window.location.reload();
    });
  </script>
</body>
</html>`;

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(OFFLINE_FALLBACK_HTML, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      })
    );
  }
});

