const CACHE_NAME = "mf-shell-v1";
const STATIC_ALLOWLIST = ["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ALLOWLIST))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("mf-shell-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isStaticAsset(pathname) {
  return (
    STATIC_ALLOWLIST.includes(pathname) ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/_next/static/")
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API responses, auth routes, or redirects
  if (url.pathname.startsWith("/api/") || url.pathname === "/login") {
    return;
  }

  if (isStaticAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((response) => {
            if (response && response.ok && response.status < 300) {
              cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        () =>
          new Response(
            `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Minha Farmácia — Offline</title><style>body{font-family:system-ui,sans-serif;background:#f8fafc;color:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}.card{max-width:420px;background:#fff;border:1px solid #cbd5e1;border-radius:16px;padding:24px;box-shadow:0 4px 20px rgba(15,23,42,.06)}h1{font-size:1.2rem;margin:0 0 8px}p{font-size:.95rem;color:#475569;margin:0 0 16px;line-height:1.5}button{background:#0f766e;color:#fff;border:0;border-radius:10px;padding:12px 18px;font-weight:600;cursor:pointer;min-height:44px}</style></head><body><div class="card"><h1>Sem conexão com o servidor doméstico</h1><p>Modo somente leitura indisponível para esta página até reconectar à rede local ou VPN.</p><button onclick="location.reload()">Tentar novamente</button></div></body></html>`,
            {
              status: 503,
              headers: { "Content-Type": "text/html; charset=utf-8" },
            }
          )
      )
    );
  }
});
