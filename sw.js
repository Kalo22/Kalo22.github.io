// Morning Scout service worker: the page opens fast and works offline.
// The deploy script rewrites this name on every deployment (scout/stamp.py), so each release gets a new cache.
const CACHE = "morning-scout-20261223-105207";
// the news is kept apart, so that a new release does not throw away the copy used offline
const DATA = "morning-scout-data";
const SHELL = ["./", "index.html", "manifest.webmanifest", "categories.json",
  "css/base.css", "css/themes/morning.css", "css/themes/newspaper.css", "css/themes/broadcast.css", "css/themes/minimal.css", "css/themes/y2k.css", "css/themes/aero.css", "css/themes/seventies.css", "css/greeting.css",
  "js/themes.js", "js/greeting.js", "js/app.js", "js/feed.js", "js/store.js",
  "js/menu.js", "js/settings.js", "js/profile.js", "js/categories.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

const SHELL_URLS = new Set(SHELL.map(u => new URL(u, location).href));

// keep a copy of good responses only, so an error page never replaces a saved file
const save = (req, res, name = CACHE) => {
  if (!res.ok) return;
  const copy = res.clone();
  caches.open(name).then(c => c.put(req, copy));
};

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== DATA).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // photos come straight from the publishers
  if (url.pathname.endsWith("news.json") || url.pathname.includes("/data/")) {
    // news: newest from the network, saved copy when offline
    e.respondWith(fetch(req).then(res => {
      save(req, res, DATA);
      return res;
    }).catch(() => caches.match(req)));
    return;
  }
  // shell files: always the copy saved with this release, so files from two releases are never mixed
  if (SHELL_URLS.has(url.origin + url.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true })).then(hit => hit ||
      fetch(req).then(res => {
        save(req, res);
        return res;
      })));
    return;
  }
  // other files: show the saved copy at once, refresh it in the background
  e.respondWith(caches.match(req).then(hit => {
    const fresh = fetch(req).then(res => {
      save(req, res);
      return res;
    }).catch(() => hit);
    return hit || fresh;
  }));
});
