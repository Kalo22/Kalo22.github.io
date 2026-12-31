// SourceLens service worker: the page opens fast and works offline.
// The deploy script rewrites this name on every deployment (scout/stamp.py), so each release gets a new cache.
const CACHE = "morning-scout-20261231-183220";
// the news is kept apart, so that a new release does not throw away the copy used offline
const DATA = "morning-scout-data";
// fonts too: they are saved when a theme first uses them and kept across releases.
// Raise the number, here and in index.html, when a font file changes: the old cache is then deleted.
const FONTS = "morning-scout-fonts-v2";
// category photos, saved when the menu first shows them; raise the number when a photo changes
const PHOTOS = "morning-scout-photos-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "categories.json",
  "css/base.css", "css/themes/morning.css", "css/themes/newspaper.css", "css/themes/broadcast.css", "css/themes/minimal.css", "css/themes/y2k.css", "css/themes/aero.css", "css/themes/retro.css", "css/themes/seventies.css", "css/themes/intel.css", "css/themes/notes.css", "css/themes/journal.css", "css/themes/photojournalism.css", "css/themes/museum.css", "css/themes/terminal.css", "css/themes/colour.css", "css/greeting.css", "css/motion.css", "css/windows.css",
  "js/themes.js", "js/greeting.js", "js/start.js", "js/app.js", "js/feed.js", "js/store.js",
  "js/menu.js", "js/settings.js", "js/profile.js", "js/categories.js", "js/push.js", "js/window.js", "js/search.js", "js/weather.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png", "icons/apple-touch-icon.png"];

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
    .then(keys => Promise.all(keys.filter(k => ![CACHE, DATA, FONTS, PHOTOS].includes(k)).map(k => caches.delete(k))))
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
  if (url.pathname.endsWith(".woff2")) {
    e.respondWith(caches.open(FONTS).then(c => c.match(req)).then(hit => hit ||
      // "reload" skips the browser's own cache, so an old font cannot slip into a new font cache
      fetch(req, { cache: "reload" }).then(res => {
        save(req, res, FONTS);
        return res;
      })));
    return;
  }
  if (url.pathname.includes("/images/categories/")) {
    e.respondWith(caches.open(PHOTOS).then(c => c.match(req)).then(hit => hit ||
      fetch(req, { cache: "reload" }).then(res => {
        save(req, res, PHOTOS);
        return res;
      })));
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

// the morning notification, sent by scout/notify.py
self.addEventListener("push", e => {
  let m = {};
  try { m = e.data.json() || {}; } catch { /* missing or damaged: the standard text is shown */ }
  const date = typeof m.date === "string" ? m.date : new Date().toISOString().slice(0, 10);
  e.waitUntil(self.registration.showNotification(m.title || "SourceLens", {
    body: m.body || "Your news is ready.",
    icon: "icons/icon-192.png",
    // a second one of the same day replaces the first; one sent by hand has its own tag
    tag: m.tag || date,
    data: { date }
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  // a changed address loads the page again, so today's news shows; a change after # alone would not
  const url = new URL("./?n=" + encodeURIComponent(e.notification.data?.date || ""), location).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async ([open]) => {
    if (!open) return self.clients.openWindow(url);
    try {
      await (await open.focus()).navigate(url);
    } catch {
      await self.clients.openWindow(url);
    }
  }));
});
