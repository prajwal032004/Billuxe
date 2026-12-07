// Keeps a copy of the app so it opens without a connection. Documents never pass through here: they live in IndexedDB.
const V = "billuxe-1", PAGES = ["/", "/templates", "/app/dashboard", "/app/invoices", "/app/invoices/new", "/app/quotations", "/app/documents", "/app/clients", "/app/settings"], FIXED = /^\/(_next\/static|fonts|more|icons)\//;
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => Promise.allSettled([...PAGES, "/fonts/fonts.css"].map(async (u) => {
  const r = await fetch(u, { cache: "no-cache" });
  if (!r.ok) return;
  if (!u.startsWith("/fonts")) { const html = await r.clone().text(), files = [...new Set([...html.matchAll(/\/_next\/static\/[^"'\\\s)]+/g)].map((m) => m[0]))]; await Promise.allSettled(files.map(async (f) => (await c.match(f)) || c.add(f))); }
  await c.put(u, r);
})))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("billuxe-") && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const trim = async (c) => { const k = await c.keys(); if (k.length > 600) await Promise.all(k.slice(0, k.length - 600).map((r) => c.delete(r))); };
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  // Built files are named after their contents, so a kept copy is never out of date.
  if (FIXED.test(u.pathname) && u.pathname !== "/fonts/fonts.css") return e.respondWith(caches.open(V).then(async (c) => (await c.match(r)) ?? fetch(r).then((x) => { if (x.ok && x.status === 200) void c.put(r, x.clone()).then(() => trim(c)); return x; })));
  const page = r.mode === "navigate";
  e.respondWith(caches.open(V).then(async (c) => {
    try { const x = await fetch(r); if (x.ok && x.status === 200 && !x.redirected) void c.put(r, x.clone()); return x; }
    catch (err) {
      const hit = (await c.match(r, { ignoreVary: page })) ?? (page ? (await c.match(u.pathname, { ignoreSearch: true, ignoreVary: true })) ?? (await c.match(u.pathname.startsWith("/app") ? "/app/dashboard" : "/", { ignoreVary: true })) : undefined);
      if (hit) return hit;
      throw err;
    }
  }));
});
