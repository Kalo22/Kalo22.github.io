// Starts the page: loads the news, shows the page named in the address and runs the scroll effects.
import { loadIndex, loadStories, loadCategories, freshNews, getSettings, updateSettings, myCategories, onOtherTab } from "./store.js";
import { renderFeed } from "./feed.js";
import { el, renderPicker, renderSettings, SETTINGS_PAGES, NOT_SAVED } from "./settings.js";
import { loadPhoto, renderProfile } from "./profile.js";
import { renderMenu, closeMenu, refreshAvatar } from "./menu.js";
import { setSource } from "./search.js";
import { renderWeather } from "./weather.js";

const nav = document.getElementById("nav"), pill = document.getElementById("pill"),
      main = document.getElementById("news"), page = document.getElementById("page"),
      title = document.getElementById("title"), dateEl = document.getElementById("date"),
      toTop = document.getElementById("to-top");
const still = matchMedia("(prefers-reduced-motion: reduce)");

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
  // the bar alone moves, so that the page behind does not
  nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: still.matches ? "instant" : "smooth" });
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
// while a tap on a chip scrolls the page, the pill goes straight to that chip instead of visiting each one passed
let going = 0;
nav.addEventListener("click", e => {
  const a = e.target.closest("a"), key = a && Object.keys(links).find(k => links[k] === a);
  if (view !== "feed" || !key || !a.getAttribute("href").startsWith("#") || a.getAttribute("href").startsWith("#/")) return;
  setActive(key);
  clearTimeout(going);
  // the fallback is for browsers that do not report the end of a scroll
  going = setTimeout(() => { going = 0; }, 2500);
});
addEventListener("scrollend", () => { clearTimeout(going); going = 0; });
for (const type of ["touchstart", "wheel"]) addEventListener(type, () => { clearTimeout(going); going = 0; }, { passive: true });
const spy = () => {
  if (going) return;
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

// the menu or a window is over the page: keys and the wheel leave the stories where they are
const covered = () => document.body.classList.contains("menu-open") || !!document.querySelector("dialog[open]");

// one story at a time: each story is one screen, or more if its summary needs it
const byPost = () => document.documentElement.classList.contains("by-post");

function setMode() {
  forget();
  const on = getSettings().scroll === "post" && (view === "feed" || view === "category") && !!main.querySelector("article");
  document.documentElement.classList.toggle("by-post", on);
  main.querySelector(".end")?.remove();
  joinHeader();
  if (!on) return;
  const end = el("div", "end"), back = el("button", "", "Back to the first story");
  back.type = "button";
  back.addEventListener("click", () => {
    scrollTo({ top: 0, behavior: still.matches ? "instant" : "smooth" });
    main.querySelector("article h3 a")?.focus({ preventScroll: true });
  });
  end.append(el("p", "", "That is all for today"), back);
  main.append(end);
}

// The header and the first story are one screen, so that one swipe brings both: the first story is shorter by the
// room above it, and the page stops with the header in view. On a phone held sideways there is not enough room.
function joinHeader() {
  const root = document.documentElement, first = main.querySelector("article");
  main.querySelector(".first-story")?.classList.remove("first-story");
  const join = byPost() && !!first && innerHeight >= 500;
  root.classList.toggle("joined", join);
  if (!join) return;
  first.classList.add("first-story");
  const lead = first.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0);
  first.style.setProperty("--lead", Math.max(0, Math.round(lead)) + "px");
  forget();
}
// measured again whenever something above the first story may have changed: the header grows when the greeting
// or a font arrives, and the stories' own layout settles after they are put on the page
const rejoin = new ResizeObserver(() => { forget(); if (byPost()) requestAnimationFrame(joinHeader); });
rejoin.observe(title.parentElement);
rejoin.observe(main);
addEventListener("resize", () => { forget(); if (byPost()) joinHeader(); });

// the places the page stops at: the header (unless it is joined to the first story), each story and the end
const stops = () => [...(document.documentElement.classList.contains("joined") ? [] : [title.parentElement]),
  ...main.querySelectorAll("article, .end")];
// the first and the last scroll position that show a stop; they differ if it is taller than the screen.
// They are measured once and remembered until the layout changes: measuring on every scroll made scrolling stutter.
let spans = new WeakMap();
function forget() { spans = new WeakMap(); }
function span(e) {
  let found = spans.get(e);
  if (!found) spans.set(e, found = measure(e));
  return found;
}
function measure(e) {
  const page = getComputedStyle(document.documentElement), box = e.getBoundingClientRect();
  // never past the last position the page can scroll to
  const start = Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight,
    box.top + scrollY - (parseFloat(getComputedStyle(e).scrollMarginTop) || 0) - (parseFloat(page.scrollPaddingTop) || 0)));
  return { start, end: Math.max(start, box.bottom + scrollY - innerHeight + (parseFloat(page.scrollPaddingBottom) || 0)) };
}
// the number of the stop on screen
function stopAt(list, y) {
  let at = 0;
  while (at + 1 < list.length && span(list[at + 1]).start <= y + 2) at++;
  return at;
}

// where the reader is: the story and how far into it, which outlasts a change of screen size; else the pixels
function place() {
  if (!byPost()) return scrollY;
  const list = stops(), story = stopAt(list, scrollY);
  return { story, into: scrollY - span(list[story]).start };
}
function goTo(saved) {
  let top = saved || 0;
  if (typeof top === "object") {
    const list = stops(), { start, end } = span(list[Math.min(top.story, list.length - 1)]);
    top = start + Math.max(0, Math.min(top.into, end - start));
  }
  scrollTo({ top, behavior: "instant" });
}

// arrow keys move one story, after the rest of a tall one
let aim = null, aimTimer = 0;
addEventListener("keydown", e => {
  const down = e.key === "ArrowDown";
  if (!byPost() || (!down && e.key !== "ArrowUp") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
    covered() || e.target.closest("input, textarea, select")) return;
  e.preventDefault();
  // a key pressed again while the page is still moving counts from where it is going
  const from = aim ?? scrollY, list = stops(), at = stopAt(list, from), { start, end } = span(list[at]);
  const step = innerHeight * 0.7;
  if (down && from < end - 2) glide(Math.min(end, from + step));
  else if (!down && from > start + 2) glide(Math.max(start, from - step));
  else glide(neighbour(down, list, at));
});
// where the next or the previous story begins
const neighbour = (down, list, at) => !down ? span(list[Math.max(0, at - 1)]).start
  : at + 1 < list.length ? span(list[at + 1]).start : span(list[at]).end;
function glide(to) {
  aim = to;
  clearTimeout(aimTimer);
  aimTimer = setTimeout(() => { aim = null; }, 600);
  scrollTo({ top: to, behavior: still.matches ? "instant" : "smooth" });
}
addEventListener("touchstart", () => { aim = null; }, { passive: true });

// a mouse wheel or trackpad: one gesture moves one story. Events less than 200 ms apart are one gesture,
// so a trackpad that coasts on cannot skip a story. Touch screens scroll by themselves.
const mouse = matchMedia("(pointer: fine)");
let gesture = { time: -Infinity };
addEventListener("wheel", e => {
  // sideways, pinching to zoom, a zoomed page, the menu, a window and the category bar are left to the browser
  if (!byPost() || !mouse.matches || e.ctrlKey || e.metaKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
    visualViewport.scale > 1.01 || covered() || e.target.closest?.("#nav, #menu")) return;
  // the greeting still covers the page
  e.preventDefault();
  if (document.getElementById("greeting")) return;
  // some browsers count in lines or pages, not pixels
  const delta = e.deltaY * [1, 16, innerHeight][e.deltaMode], down = delta > 0;
  const from = aim ?? scrollY, list = stops(), at = stopAt(list, from), { start, end } = span(list[at]);
  // a gesture that begins with more of a tall story to show only scrolls that story
  // A new swipe while a trackpad still coasts shows as a clear rise after the speed had fallen.
  const size = Math.abs(delta);
  const again = gesture.moved && gesture.low < gesture.peak / 2 && size >= 30 && size > gesture.low * 3;
  if (again || e.timeStamp - gesture.time > 200 || down !== gesture.down) {
    gesture = { down, sum: 0, peak: 0, low: 0, moved: false, inside: down ? from < end - 24 : from > start + 24 };
  }
  if (size > gesture.peak) gesture.peak = gesture.low = size;
  else gesture.low = Math.min(gesture.low, size);
  gesture.time = e.timeStamp;
  if (gesture.inside) return scrollTo({ top: Math.max(start, Math.min(end, scrollY + delta)), behavior: "instant" });
  gesture.sum += Math.abs(delta);
  // a few pixels are a finger resting on the trackpad
  if (gesture.moved || gesture.sum < 10) return;
  gesture.moved = true;
  glide(neighbour(down, list, at));
}, { passive: false });

// a turned phone: back to the same story (a change of height alone is the browser's own bar moving)
let width = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === width) return;
  width = innerWidth;
  if (byPost() && places.has(entry)) goTo(places.get(entry));
});

toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: still.matches ? "instant" : "smooth" }));

// where the reader was on each history entry, so that Back returns there
history.scrollRestoration = "manual";
// (kept in sessionStorage when the page is left, so that they also survive a reload)
const PLACES = "morning-scout-places";
let places = new Map();
try { places = new Map(JSON.parse(sessionStorage.getItem(PLACES))); } catch { /* start empty */ }
let entry = "", shown = "";
addEventListener("pagehide", () => {
  if (entry) places.set(entry, place());
  try { sessionStorage.setItem(PLACES, JSON.stringify([...places].slice(-50))); } catch { /* not saving */ }
});
addEventListener("scroll", () => places.set(entry, place()), { passive: true });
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
  if (!hasNews || !getSettings().picked || hash.startsWith("#/settings") || hash === "#/profile" || hash === "#/weather") return [];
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

// search reads every category that has news, switched off or not, and shares the files already loaded
setSource(() => {
  // the reader changed the language since the news was drawn: read the other Bulgaria file
  if (language !== getSettings().bulgarian) {
    stories.delete("bulgaria");
    readIndex();
  }
  // "all" is every category, with news or not, for finding one by its name
  const all = myCategories(categories);
  return { all, categories: all.filter(c => !hasNews || hasNews.has(c.key)), stories, load };
});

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
      places.set(entry, place());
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

// Addresses: #/ (feed), #/c/<key>, #/settings, #/settings/<page>, #/profile, #/weather.
// "#<key>" is a place on the feed.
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
    if (saved !== undefined) goTo(saved);
    return;
  }

  const known = key => categories.some(c => c.key === key);
  const mine = myCategories(categories);
  const one = hash.startsWith("#/c/") ? mine.find(c => c.key === hash.slice(4)) : null;
  const settings = hash === "#/settings" || hash.startsWith("#/settings/");
  const sub = settings ? hash.slice("#/settings/".length) : "";
  let next = settings ? "settings" : hash === "#/profile" ? "profile" : hash === "#/weather" ? "weather" : one ? "category" : "feed";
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
  const slid = nav.scrollLeft;
  nav.querySelectorAll("a").forEach(a => a.remove());
  links = {}; current = null;
  document.body.dataset.view = view;
  // the feed's title is the day; a category page has the day under its name
  title.textContent = { settings: SETTINGS_PAGES[sub] || "Settings", profile: "Profile", picker: "Your news", weather: "Weather in Sofia" }[view] ||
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
  else if (view === "weather") renderWeather(page);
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
  // the pill slides from where it was to the new chip
  if (!links[current]) pill.style.width = "0";
  nav.scrollLeft = slid;
  movePill(links[current]);
  setMode();

  const target = view === "feed" && anchor && document.getElementById(anchor);
  if (saved === undefined && target && links[anchor]) target.scrollIntoView({ behavior: "instant" });
  else {
    goTo(saved);
    if (moved) title.focus({ preventScroll: true });
  }
  spy();
  dispatchEvent(new Event("viewchange"));
}

// The news first shown is the copy saved last time. Newer news replaces it at once if the reader has not
// started yet; otherwise a button offers it, so that stories never change under the reader's eyes.
let started = false;
for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) {
  // a tap that only skips the greeting is not reading
  addEventListener(type, e => { if (!e.target.closest?.("#greeting")) started = true; }, { capture: true, passive: true });
}
const onNews = () => view === "feed" || view === "category";

async function update() {
  if (!await freshNews()) return;
  const loaded = await loadIndex().catch(() => null);
  if (!loaded) return;
  const show = () => {
    index = loaded;
    readIndex();
    stories.clear();
    if (!onNews()) return; // the next page shown reads the new files
    view = "";
    route(false);
  };
  if (!onNews() || (!started && !covered() && scrollY < 8)) return show();
  const button = el("button", "fresh", "New stories");
  button.type = "button";
  button.addEventListener("click", () => {
    button.remove();
    places.delete(entry);
    scrollTo({ top: 0, behavior: "instant" });
    show();
  });
  document.body.append(button);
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
    // after the page is drawn, so that every file it used is checked
    Promise.resolve(route(false)).then(update);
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
  // the header and the logo show only at the very top
  document.body.classList.toggle("scrolled", scrollY > 8);
}, { passive: true });
