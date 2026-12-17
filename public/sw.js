const CACHE_NAME = "kts-shell-v1";

function shouldBypassServiceWorker(request, url) {
  if (request.method !== "GET") return true;
  if (url.protocol !== "http:" && url.protocol !== "https:") return true;
  if (url.origin !== self.location.origin) return true;
  if (url.hostname.includes("supabase")) return true;
  if (url.hostname === "challenges.cloudflare.com") return true;
  if (
    url.pathname.startsWith("/functions/") ||
    url.pathname.includes("submit-suggestion") ||
    url.pathname.startsWith("/api/") ||
    url.pathname === "/sw.js"
  ) {
    return true;
  }
  return false;
}

function offlineHtmlResponse() {
  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>غير متصل بالإنترنت | مفاتيح النجاح</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #033030; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; padding: 24px; text-align: center; }
    .card { max-width: 380px; background: rgba(17, 24, 39, 0.72); border: 1px solid rgba(255,255,255,0.14); border-radius: 20px; padding: 28px 22px; }
    h1 { margin: 0 0 10px; font-size: 1.35rem; }
    p { margin: 0 0 18px; font-size: 0.95rem; color: #cbd5e1; line-height: 1.6; }
    button { border: 0; border-radius: 9999px; background: #effe00; color: #033030; font-weight: 700; padding: 10px 22px; font-size: 0.95rem; cursor: pointer; }
  </style>
</head>
<body>
  <div class="card">
    <h1>لا يوجد اتصال بالإنترنت</h1>
    <p>يرجى التحقق من اتصال الشبكة ثم إعادة المحاولة لتحميل أحدث محتوى من مفاتيح النجاح.</p>
    <button type="button" onclick="window.location.reload()">إعادة المحاولة</button>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 503,
    statusText: "Service Unavailable",
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypassServiceWorker(request, url)) {
    return;
  }

  if (request.mode !== "navigate") {
    return;
  }

  event.respondWith(
    (async () => {
      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
          const copy = networkResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, copy))
            .catch(() => {});
        }
        return networkResponse;
      } catch {
        const cachedPage = (await caches.match(request)) || (await caches.match("/"));
        return cachedPage || offlineHtmlResponse();
      }
    })(),
  );
});
