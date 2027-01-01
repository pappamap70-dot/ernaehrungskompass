importScripts("version.js");
const PRAEFIX = "ernaehrungskompass-";
const CACHE = PRAEFIX + "v" + self.HK_VERSION.nr;
const DATEIEN = ["./", "index.html", "style.css", "version.js", "daten.js", "bilder.js", "speicher.js", "foto.js", "app.js", "kachel.svg",
  "manifest.webmanifest", "schrift/sansita-700.woff2", "schrift/asap.woff2",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(DATEIEN.map(d => new Request(d, { cache: "reload" }))))));

// Nur eigene alte Caches löschen: Auf GitHub Pages teilen sich alle Apps eines Kontos denselben Speicherbereich.
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PRAEFIX) && k != CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener("message", e => { if (e.data == "aktualisieren") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  if (e.request.method != "GET" || new URL(e.request.url).origin != location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c =>
    (await c.match(e.request, { ignoreSearch: true })) ||
    (e.request.mode == "navigate" && await c.match("index.html")) || fetch(e.request)));
});
