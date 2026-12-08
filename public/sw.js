const CACHE_NAME = "daas-cars-v4";
const OFFLINE_URLS = ["/", "/manifest.webmanifest", "/LOGO2.PNG"];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(OFFLINE_URLS).catch(() => {});
    })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // تجاهل الطلبات غير GET أو طلبات Sanity والروابط الخارجية
  if (
    request.method !== "GET" ||
    !request.url.startsWith(self.location.origin) ||
    request.url.includes("/studio")
  ) {
    return;
  }

  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === "basic"
        ) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseClone).catch(() => {});
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) return cachedResponse;
        if (request.mode === "navigate") {
          const fallback = await caches.match("/");
          if (fallback) return fallback;
        }
        return new Response("Offline", {
          status: 503,
          statusText: "Service Unavailable",
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      })
  );
});

// استقبال الإشعارات الفورية وعرضها مع تفعيل الشارة الحمراء (Badge) على iOS والأندرويد
self.addEventListener("push", (event) => {
  let data = {
    title: "DAAS CARS 🚗",
    body: "عرض جديد متوفر الآن في المعرض",
    url: "/",
    badge: 1,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch {
      data.body = event.data.text();
    }
  }

  const badgeCount =
    typeof data.badge === "number" && data.badge > 0 ? data.badge : 1;

  const badgePromise =
    self.navigator && typeof self.navigator.setAppBadge === "function"
      ? self.navigator.setAppBadge(badgeCount).catch(() => {})
      : Promise.resolve();

  const notificationPromise = self.registration.showNotification(data.title, {
    body: data.body,
    icon: "/LOGO2.PNG",
    badge: "/LOGO2.PNG",
    tag: "daas-cars-notification",
    renotify: true,
    data: { url: data.url || "/" },
  });

  event.waitUntil(Promise.all([badgePromise, notificationPromise]));
});

// فتح التطبيق وتصفير الشارة الحمراء عند النقر على الإشعار
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || "/",
    self.location.origin
  ).href;

  const clearBadgePromise =
    self.navigator && typeof self.navigator.clearAppBadge === "function"
      ? self.navigator.clearAppBadge().catch(() => {})
      : Promise.resolve();

  const openWindowPromise = clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          if ("navigate" in client && client.url !== targetUrl) {
            client.navigate(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    });

  event.waitUntil(Promise.all([clearBadgePromise, openWindowPromise]));
});