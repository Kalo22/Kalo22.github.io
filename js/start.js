// make the site installable and usable offline
// when a new version is deployed, the new service worker deletes the old cache and the page reloads once
// the reload waits while the greeting, the opening animation, Settings, Profile or the category picker is shown, so nothing is lost while choosing
if ("serviceWorker" in navigator) {
  const hadWorker = !!navigator.serviceWorker.controller;
  let waiting = false, reloaded = false;
  const reload = () => {
    const { view, unsaved } = document.body.dataset;
    if (waiting && !reloaded && !unsaved && !document.getElementById("greeting") && !document.documentElement.classList.contains("intro") && !["settings", "profile", "picker"].includes(view)) { reloaded = true; location.reload(); }
  };
  navigator.serviceWorker.addEventListener("controllerchange", () => { waiting = hadWorker; reload(); });
  addEventListener("viewchange", reload);
  addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }));
  // the first visit loads its fonts before the service worker is in charge: put them in its font cache too
  new PerformanceObserver(list => list.getEntries().forEach(({ name }) => {
    if (name.endsWith(".woff2")) navigator.serviceWorker.ready.then(() => caches.open("morning-scout-fonts-v2"))
      .then(cache => cache.match(name).then(hit => hit || cache.add(new Request(name, { cache: "reload" })))).catch(() => {});
  })).observe({ type: "resource", buffered: true });
}
