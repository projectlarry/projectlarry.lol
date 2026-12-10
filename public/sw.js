// Only used for commission notifications. Visitors turn them on with the bell next to "Commission slots full".
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    // not JSON: show the defaults
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Commissions are open', {
      body: data.body || '',
      icon: data.icon || undefined,
      tag: 'commission-slots',
      data: { url: data.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.location.origin) && 'focus' in w);
      return open ? open.focus() : clients.openWindow(target);
    })
  );
});
