// Starts the page: loads the news, shows the page named in the address and runs the scroll effects.
import { loadNews, loadCategories, getSettings, myCategories, onOtherTab } from "./store.js";
import { renderFeed } from "./feed.js";
import { el, renderPicker, renderSettings, NOT_SAVED } from "./settings.js";
import { loadPhoto, renderProfile } from "./profile.js";
import { renderMenu, closeMenu, refreshAvatar } from "./menu.js";

const nav = document.getElementById("nav"), pill = document.getElementById("pill"),
      main = document.getElementById("news"), page = document.getElementById("page"),
      title = document.getElementById("title"), dateEl = document.getElementById("date");

let categories = [], today = [], hasNews = null, dateText = "";
let links = {}, current = null, view = "";

function movePill(a) {
  if (!a) return;
  pill.style.width = a.offsetWidth + "px";
  pill.style.transform = "translateX(" + a.offsetLeft + "px)";
  a.scrollIntoView({ inline: "center", block: "nearest" });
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
  if (!hasNews) return; // the date line already says why
  const found = renderFeed(today, list, main, withNav ? nav : null);
  if (withNav) links = found;
  main.querySelectorAll("section").forEach(s => reveal.observe(s));
}

// Addresses: #/ (feed), #/c/<key>, #/settings, #/profile. "#<key>" is a place on the feed.
function route(moved) {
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
  let next = hash === "#/settings" ? "settings" : hash === "#/profile" ? "profile" : one ? "category" : "feed";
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
  title.textContent = { settings: "Settings", profile: "Profile", picker: "Your news" }[view] || (one ? one.label : "Daily briefing");
  dateEl.textContent = dateText;
  dateEl.hidden = view === "settings" || view === "profile";
  closeMenu();
  menuFor(view === "feed" ? "#/" : hash);

  if (view === "settings") renderSettings(page, categories, hasNews, () => menuFor(hash));
  else if (view === "profile") renderProfile(page, () => menuFor(hash));
  else if (view === "picker") renderPicker(page, categories, hasNews, saved => {
    places.delete(entry);
    view = "";
    // a reload would lose choices that are only in memory
    if (!saved) document.body.dataset.unsaved = "true";
    route(true);
    if (!saved) {
      const notice = el("div", "panel");
      const text = el("p", "warning", NOT_SAVED);
      text.setAttribute("role", "alert");
      notice.append(text);
      page.prepend(notice);
    }
  });
  else if (view === "category") {
    showStories([{ ...one, limit: one.count }], false);
    if (hasNews && !hasNews.has(one.key)) message("No news yet for " + one.label + ".");
  } else {
    const on = mine.filter(c => c.on);
    if (!on.length) message("All categories are switched off.");
    else {
      showStories(on.map(c => ({ ...c, limit: c.count })), true);
      if (hasNews && !main.firstChild) message("No news yet for your categories.");
    }
  }
  nav.hidden = !Object.keys(links).length;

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

Promise.all([loadNews().catch(() => null), loadCategories()])
  .then(([news, list]) => {
    categories = list;
    if (news && Array.isArray(news.items)) {
      const latest = news.items.map(i => i.date).sort().pop();
      today = news.items.filter(i => i.date === latest);
      hasNews = new Set(today.map(i => i.field));
      dateText = !latest ? "No news yet." : new Date(latest + "T12:00:00").toLocaleDateString("en-GB",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } else {
      dateText = "Could not load the news.";
    }
    addEventListener("hashchange", () => route(true));
    onOtherTab(() => {
      if (view === "picker") places.delete(entry);
      view = "";
      route(false);
      showPhoto();
    });
    route(false);
    showPhoto();
  })
  .catch(() => {
    dateEl.hidden = false;
    dateEl.textContent = "Could not load the news.";
  });

// progress bar and nav glow
const bar = document.getElementById("bar");
addEventListener("scroll", () => {
  const h = document.documentElement;
  bar.style.transform = "scaleX(" + (scrollY / Math.max(1, h.scrollHeight - innerHeight)) + ")";
  nav.classList.toggle("stuck", nav.getBoundingClientRect().top <= 12);
}, { passive: true });
