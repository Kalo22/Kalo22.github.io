// Loads the site's data files and keeps the reader's settings on this device.
// "no-cache": the server is always asked, and an unchanged file is not downloaded again
const download = url => fetch(url, { cache: "no-cache" }).then(r => {
  if (!r.ok) throw new Error(url + ": " + r.status);
  return r.text();
});

// When the page opens, the news is shown from the copy the service worker saved last time, without waiting
// for the network. freshNews() then checks it against the server.
let useSaved = true;
const shownSaved = new Map(); // address -> the saved text that was used
const saved = async url => {
  try {
    const hit = await (await caches.open("morning-scout-data")).match(url);
    return hit ? await hit.text() : null;
  } catch {
    return null; // no cache in this browser or in this mode
  }
};
async function readJson(url) {
  const old = useSaved ? await saved(url) : null;
  if (old === null) return JSON.parse(await download(url));
  const data = JSON.parse(old);
  shownSaved.set(url, old);
  return data;
}

// true if the server has other news than the saved copy that was shown; from now on all news comes from the server
export async function freshNews() {
  useSaved = false;
  const changed = await Promise.all([...shownSaved].map(([url, old]) => download(url).then(text => text !== old, () => false)));
  shownSaved.clear();
  return changed.includes(true);
}

// which categories have stories, and from which day
export const loadIndex = () => readJson("data/index.json").then(d => {
  if (!Array.isArray(d.categories)) throw new Error("bad data/index.json");
  return d.categories;
});

// a story that has a Bulgarian version is shown in it when the reader chose Bulgarian
export const loadStories = key => readJson("data/" + key + ".json").then(d => {
  const bg = getSettings().bulgarian === "bg";
  return d.items.filter(i => i && i.field === key)
    .map(i => bg && i.title_bg && i.summary_bg ? { ...i, title: i.title_bg, summary: i.summary_bg, lang: "bg" } : i);
});

// the five categories switched on until the reader chooses
const DEFAULT_ON = ["aviation", "defence", "technology", "general", "bulgaria"];

// used if categories.json is missing or broken, so the news still shows
const FALLBACK = [["aviation", "Aviation"], ["defence", "Defence"], ["technology", "Technology"],
                  ["general", "General"], ["bulgaria", "Bulgaria"]].map(([key, label]) => ({ key, label }));

export const loadCategories = () => fetch("categories.json")
  .then(r => r.json())
  .then(({ categories }) => {
    if (!categories.length || !categories.every(c => c.key && c.label)) throw new Error("bad categories.json");
    return categories.sort((a, b) => a.order - b.order);
  })
  .catch(() => FALLBACK);

/* settings */
const NAME = "morning-scout-settings", VERSION = 1;
let memory = null; // used when the browser will not save (some private modes)

const strings = v => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === "string"))] : null;

// a missing or damaged value falls back to its default; unknown keys are dropped
function clean(raw) {
  const d = raw && typeof raw === "object" && raw.v === VERSION ? raw : {};
  const count = {};
  if (d.count && typeof d.count === "object") {
    for (const [k, n] of Object.entries(d.count)) if (Number.isInteger(n) && n > 0) count[k] = n;
  }
  return {
    v: VERSION,
    picked: d.picked === true,
    on: strings(d.on) || [...DEFAULT_ON],
    order: strings(d.order) || [],
    count,
    name: typeof d.name === "string" ? d.name.slice(0, 40) : "",
    // THEMES is set by js/themes.js
    theme: THEMES.some(t => t.key === d.theme) ? d.theme : "morning",
    // "" means not chosen yet: the photo if there is one, else the letter
    look: ["letter", "avatar", "photo"].includes(d.look) ? d.look : "",
    avatar: [0, 1, 2, 3].includes(d.avatar) ? d.avatar : 0,
    greet: d.greet !== false,
    // the language of the Bulgaria news
    bulgarian: d.bulgarian === "bg" ? "bg" : "en",
    // scroll freely, or move one story at a time
    scroll: d.scroll === "post" ? "post" : "free"
  };
}

export function getSettings() {
  if (memory) return clean(memory);
  try { return clean(JSON.parse(localStorage.getItem(NAME))); }
  catch { return clean(null); }
}

// changes the settings; returns false if they could not be saved on the device
export function updateSettings(change) {
  const s = getSettings();
  change(s);
  try {
    localStorage.setItem(NAME, JSON.stringify(s));
    memory = null;
    return true;
  } catch {
    memory = s;
    return false;
  }
}

// the photo lives in IndexedDB, which sends no notice to other tabs, so leave a mark here
const PHOTO_MARK = "morning-scout-photo";
export function photoChanged() {
  try { localStorage.setItem(PHOTO_MARK, String(Date.now())); } catch { /* not saving */ }
}

export const onOtherTab = refresh => addEventListener("storage", e => {
  if ([NAME, PHOTO_MARK, null].includes(e.key)) refresh();
});

// all categories in the reader's order, each with its on/off state and number of stories
export function myCategories(categories, s = getSettings()) {
  const place = c => { const i = s.order.indexOf(c.key); return i < 0 ? s.order.length : i; };
  return [...categories].sort((a, b) => place(a) - place(b)).map(c => {
    const max = Number.isInteger(c.max) && c.max > 0 ? c.max : 10;
    return { key: c.key, label: c.label, max, on: s.on.includes(c.key), count: Math.min(s.count[c.key] || max, max) };
  });
}
