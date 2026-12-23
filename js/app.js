// Starts the page: loads the news, shows the page named in the address and runs the scroll effects.
import { loadIndex, loadStories, loadCategories, getSettings, updateSettings, myCategories, onOtherTab } from "./store.js";
import { renderFeed } from "./feed.js";
import { el, renderPicker, renderSettings, SETTINGS_PAGES, NOT_SAVED } from "./settings.js";
import { loadPhoto, renderProfile } from "./profile.js";
import { renderMenu, closeMenu, refreshAvatar } from "./menu.js";

const nav = document.getElementById("nav"), pill = document.getElementById("pill"),
      main = document.getElementById("news"), page = document.getElementById("page"),
      title = document.getElementById("title"), dateEl = document.getElementById("date"),
      toTop = document.getElementById("to-top");
const narrow = matchMedia("(max-width: 959px)"), still = matchMedia("(prefers-reduced-motion: reduce)");

let categories = [], hasNews = null, dateText = "", latest = "";
// data/index.json as loaded, and the language of the Bulgaria news it was last read for
let index = null, language = "";
// the stories loaded so far: key -> list, or null if the file could not be loaded
const stories = new Map();
let turns = 0;
let links = {}, current = null, view = "";

function movePill(a) {
  if (!a) return;
  pill.style.width = a.offsetWidth + "px";
  pill.style.transform = "translateX(" + a.offsetLeft + "px)";
  a.scrollIntoView({ inline: "center", block: "nearest" });
}

// the category bar on a category page: the same chips, leading to the other pages
function chips(mine, one) {
  for (const [key, label, href] of [["top", "Top", "#/"], ...mine.map(c => [c.key, c.label, "#/c/" + c.key])]) {
    const a = el("a", "", label);
    a.href = href;
    nav.append(a);
    links[key] = a;
  }
  current = one.key;
  if (!links[current]) return;
  links[current].classList.add("on");
  links[current].setAttribute("aria-current", "page");
}

// reveal on scroll
const reveal = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) {
    e.target.classList.add("in");
    e.target.querySelectorAll("article").forEach(a => a.classList.add("in"));
    reveal.unobserve(e.target);
  }
}), { threshold: 0 });

// highlight the section being read
const setActive = key => {
  if (key === current || !links[key]) return;
  current = key;
  Object.values(links).forEach(l => l.classList.remove("on"));
  links[key].classList.add("on");
  movePill(links[key]);
};
const spy = () => {
  const secs = [...main.querySelectorAll("section")];
  if (view !== "feed" || !secs.length) return;
  let key = secs[0].id;
  for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * 0.4) key = s.id;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) key = secs[secs.length - 1].id;
  setActive(key);
};
addEventListener("scroll", spy, { passive: true });
addEventListener("resize", () => movePill(links[current]));
// the chips change width when a theme's font arrives
document.fonts.addEventListener("loadingdone", () => movePill(links[current]));

// phones, post by post: each story is one screen, and its summary is cut to the lines that fit
function fitPosts() {
  const on = narrow.matches && getSettings().scroll === "post" && (view === "feed" || view === "category");
  document.documentElement.classList.toggle("by-post", on);
  for (const p of main.querySelectorAll("article p")) p.style.webkitLineClamp = "";
  if (!on) return;
  for (const p of main.querySelectorAll("article p")) {
    const room = p.parentElement, src = room.querySelector(".src"), box = getComputedStyle(room);
    const space = room.clientHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom) - (src ? src.offsetHeight : 0);
    p.style.webkitLineClamp = String(Math.max(1, Math.floor(space / parseFloat(getComputedStyle(p).lineHeight))));
  }
}
addEventListener("resize", fitPosts);
document.fonts.addEventListener("loadingdone", fitPosts);

toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: still.matches ? "instant" : "smooth" }));

// where the reader was on each history entry, so that Back returns there
history.scrollRestoration = "manual";
// (kept in sessionStorage when the page is left, so that they also survive a reload)
const PLACES = "morning-scout-places";
let places = new Map();
try { places = new Map(JSON.parse(sessionStorage.getItem(PLACES))); } catch { /* start empty */ }
let entry = "", shown = "";
addEventListener("pagehide", () => {
  if (entry) places.set(entry, scrollY);
  try { sessionStorage.setItem(PLACES, JSON.stringify([...places].slice(-50))); } catch { /* not saving */ }
});
addEventListener("scroll", () => places.set(entry, scrollY), { passive: true });
// a tap on the link to the current address clears the entry's mark: put it back
addEventListener("popstate", () => {
  if (!history.state && location.hash === shown) history.replaceState({ entry }, "");
});

const menuFor = address => renderMenu(categories, hasNews, address);

function message(text) {
  const box = el("div", "panel empty");
  const link = el("a", "", "Open Settings");
  link.href = "#/settings";
  box.append(el("p", "", text), link);
  page.append(box);
}

function showStories(list, withNav) {
  if (!hasNews) return; // the header already says why
  const all = [...stories.values()].flatMap(s => s || []);
  const found = renderFeed(all, list, main, withNav ? nav : null, latest);
  if (withNav) links = found;
  main.querySelectorAll("section").forEach(s => reveal.observe(s));
}

// the categories the page at this address shows whose files are not loaded yet
function needed() {
  const hash = location.hash;
  if (!hasNews || !getSettings().picked || hash.startsWith("#/settings") || hash === "#/profile") return [];
  const mine = myCategories(categories);
  const one = hash.startsWith("#/c/") && mine.find(c => c.key === hash.slice(4));
  return (one ? [one] : mine.filter(c => c.on)).map(c => c.key).filter(k => hasNews.has(k) && !stories.has(k));
}

function load(key) {
  const chosen = getSettings().bulgarian;
  // a download that ends after the reader changed the language is thrown away
  const keep = list => { if (getSettings().bulgarian === chosen) stories.set(key, list); };
  return loadStories(key).then(keep, () => keep(null));
}

// the two languages of the Bulgaria news, switched where the news is read
function addLanguageSwitch() {
  const before = view === "category" && location.hash === "#/c/bulgaria" ? main.firstChild
    : main.querySelector("section#bulgaria .cards");
  if (!before) return;
  const box = el("div", "lang");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Language of the Bulgaria news");
  const chosen = getSettings().bulgarian;
  for (const [value, text, name] of [["bg", "БГ", "Български"], ["en", "EN", "English"]]) {
    const b = el("button", "", text);
    b.type = "button";
    b.setAttribute("aria-label", name);
    b.setAttribute("aria-pressed", value === chosen);
    b.addEventListener("click", () => {
      if (value === getSettings().bulgarian) return;
      places.set(entry, scrollY);
      updateSettings(s => { s.bulgarian = value; });
      view = "";
      Promise.resolve(route(false)).then(() => main.querySelector('.lang [aria-pressed="true"]')?.focus({ preventScroll: true }));
    });
    box.append(b);
  }
  // stories from before the two languages have English only
  if (chosen === "bg" && !(stories.get("bulgaria") || []).some(i => i.lang)) {
    box.append(el("span", "", "Bulgarian versions arrive with the next weekday run."));
  }
  before.before(box);
}

function couldNotLoad(list) {
  const failed = list.filter(c => stories.get(c.key) === null).map(c => c.label);
  if (failed.length) message("Could not load the news for " + failed.join(", ") + ".");
  return failed.length > 0;
}

// which categories have news, and from which day, in the reader's language
function readIndex() {
  language = getSettings().bulgarian;
  if (!index) {
    dateText = "Could not load the news.";
    return;
  }
  const filled = index.filter(c => c.count > 0);
  latest = filled.map(c => c.date).sort().pop();
  hasNews = new Set(filled.map(c => c.key));
  dateText = !latest ? "No news yet." : new Date(latest + "T12:00:00").toLocaleDateString("en-GB",
    { weekday: "long", day: "numeric", month: "long" });
}

// Addresses: #/ (feed), #/c/<key>, #/settings, #/settings/<page>, #/profile. "#<key>" is a place on the feed.
function route(moved) {
  // the reader changed the language: read the other Bulgaria file
  if (language !== getSettings().bulgarian) {
    stories.delete("bulgaria");
    readIndex();
  }
  // only the files of the categories on screen are fetched; draw when they are in
  const turn = ++turns, need = needed();
  if (need.length) return Promise.all(need.map(load)).then(() => { if (turn === turns) return route(moved); });

  const hash = location.hash;
  const anchor = hash.startsWith("#/") ? "" : hash.slice(1);
  // an entry seen before (Back or Forward) has a saved place
  const saved = places.get(history.state?.entry);
  entry = history.state?.entry || String(Math.random());
  history.replaceState({ entry }, "");
  shown = hash;
  // a jump between sections of the feed already on screen: the browser does the scrolling
  if (view === "feed" && anchor && links[anchor]) {
    if (saved !== undefined) scrollTo({ top: saved, behavior: "instant" });
    return;
  }

  const known = key => categories.some(c => c.key === key);
  const mine = myCategories(categories);
  const one = hash.startsWith("#/c/") ? mine.find(c => c.key === hash.slice(4)) : null;
  const settings = hash === "#/settings" || hash.startsWith("#/settings/");
  const sub = settings ? hash.slice("#/settings/".length) : "";
  let next = settings ? "settings" : hash === "#/profile" ? "profile" : one ? "category" : "feed";
  if ((next === "feed" || next === "category") && !getSettings().picked) next = "picker";
  // an old link to a category that is not on the feed opens that category by itself
  if (next === "feed" && anchor && known(anchor) && !mine.some(c => c.key === anchor && c.on && (!hasNews || hasNews.has(c.key)))) {
    location.replace("#/c/" + anchor);
    return;
  }

  view = next;
  reveal.disconnect();
  main.replaceChildren();
  page.replaceChildren();
  nav.querySelectorAll("a").forEach(a => a.remove());
  links = {}; current = null;
  pill.style.width = "0";
  document.body.dataset.view = view;
  // the feed's title is the day; a category page has the day under its name
  title.textContent = { settings: SETTINGS_PAGES[sub] || "Settings", profile: "Profile", picker: "Your news" }[view] ||
    (one ? one.label : dateText);
  dateEl.textContent = dateText;
  dateEl.hidden = !(view === "category");
  // the day of the month shown, for a theme that sets it large
  const head = title.parentElement;
  if (latest && (view === "feed" || view === "category")) head.dataset.day = Number(latest.slice(8));
  else delete head.dataset.day;
  closeMenu();
  const address = view === "feed" ? "#/" : settings ? "#/settings" : hash;
  menuFor(address);

  if (view === "settings") renderSettings(page, sub, categories, hasNews, () => menuFor(address));
  else if (view === "profile") renderProfile(page, () => menuFor(location.hash.startsWith("#/settings") ? "#/settings" : location.hash || "#/"));
  else if (view === "picker") renderPicker(page, categories, hasNews, saved => {
    places.delete(entry);
    view = "";
    // a reload would lose choices that are only in memory
    if (!saved) document.body.dataset.unsaved = "true";
    Promise.resolve(route(true)).then(() => {
      if (saved) return;
      const notice = el("div", "panel");
      const text = el("p", "warning", NOT_SAVED);
      text.setAttribute("role", "alert");
      notice.append(text);
      page.prepend(notice);
    });
  });
  else if (view === "category") {
    showStories([{ ...one, limit: one.count }], false);
    if (hasNews && !hasNews.has(one.key)) message("No news yet for " + one.label + ".");
    couldNotLoad([one]);
    chips(mine.filter(c => c.on), one);
  } else {
    const on = mine.filter(c => c.on);
    if (!on.length) message("All categories are switched off.");
    else {
      showStories(on.map(c => ({ ...c, limit: c.count })), true);
      if (!couldNotLoad(on) && hasNews && !main.firstChild) message("No news yet for your categories.");
    }
  }
  addLanguageSwitch();
  nav.hidden = !Object.keys(links).length;
  movePill(links[current]);
  fitPosts();

  const target = view === "feed" && anchor && document.getElementById(anchor);
  if (saved === undefined && target && links[anchor]) target.scrollIntoView({ behavior: "instant" });
  else {
    scrollTo({ top: saved || 0, behavior: "instant" });
    if (moved) title.focus({ preventScroll: true });
  }
  spy();
  dispatchEvent(new Event("viewchange"));
}

// the photo comes when it comes: a slow or stuck photo store must not hold up the news
const showPhoto = () => loadPhoto().then(refreshAvatar);

Promise.all([loadIndex().catch(() => null), loadCategories()])
  .then(([loaded, list]) => {
    categories = list;
    index = loaded;
    readIndex();
    addEventListener("hashchange", () => {
      // try again for a file that failed
      for (const [key, list] of stories) if (!list) stories.delete(key);
      route(true);
    });
    onOtherTab(() => applyTheme(getSettings().theme).then(() => {
      if (view === "picker") places.delete(entry);
      view = "";
      route(false);
      showPhoto();
    }));
    route(false);
    showPhoto();
  })
  .catch(() => {
    title.textContent = "Could not load the news.";
    dateEl.hidden = true;
  });

// progress bar and nav glow
const bar = document.getElementById("bar");
addEventListener("scroll", () => {
  const h = document.documentElement;
  bar.style.transform = "scaleX(" + (scrollY / Math.max(1, h.scrollHeight - innerHeight)) + ")";
  toTop.hidden = scrollY < 600;
  // on wide screens the bar is fixed at the top: it is marked once the page has scrolled
  nav.classList.toggle("stuck", scrollY > 0 && nav.getBoundingClientRect().top <= parseFloat(getComputedStyle(nav).top) + 1);
}, { passive: true });
