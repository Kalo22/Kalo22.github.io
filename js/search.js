// The search window: categories found by name, then the latest stories of all categories, each a photo and a title.
// News text is set with textContent only.
import { el, button } from "./settings.js";
import { openWindow, closeWindow } from "./window.js";

const STEP = 12;
const isHttps = u => typeof u === "string" && u.startsWith("https://");
const fold = text => String(text || "").normalize("NFC").toLocaleLowerCase();

// gives all categories, those with news, the stories loaded so far and the way to load more; set by app.js
let source = null;
export const setSource = give => { source = give; };

// title matches first; a story in two categories is listed once
function find(words, categories, stories) {
  const seen = new Set(), inTitle = [], elsewhere = [];
  for (const c of categories) {
    for (const i of stories.get(c.key) || []) {
      const id = i.url || i.title;
      if (seen.has(id)) continue;
      seen.add(id);
      const title = fold(i.title), all = title + "\n" + fold(i.summary) + "\n" + fold(i.source);
      if (words.every(w => title.includes(w))) inTitle.push(i);
      else if (words.every(w => all.includes(w))) elsewhere.push(i);
    }
  }
  return [...inTitle, ...elsewhere];
}

function result(i) {
  const a = el("a", "found");
  if (isHttps(i.url)) { a.href = i.url; a.target = "_blank"; a.rel = "noopener"; }
  const picture = el("span", "found-pic");
  if (isHttps(i.image)) {
    const img = el("img");
    img.alt = ""; img.decoding = "async"; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.remove());
    img.src = i.image;
    picture.append(img);
  }
  const title = el("span", "found-title", i.title);
  if (i.lang) title.lang = i.lang;
  a.append(picture, title);
  const item = el("li");
  item.append(a);
  return item;
}

// a link to a category's page
function shortcut(c) {
  const a = el("a", "", c.label);
  a.href = "#/c/" + c.key;
  // a change of address closes the window by itself; on the page already open there is none
  a.addEventListener("click", e => {
    if (a.getAttribute("href") !== location.hash) return;
    e.preventDefault();
    closeWindow();
  });
  const item = el("li");
  item.append(a);
  return item;
}

// The menu button, at the bottom right of the search window. It rides up with the phone's keyboard and shows
// the round bubbles beside it, without the categories. Search stays open until a bubble leads elsewhere.
function menuAboveKeyboard(box) {
  const menu = button("win-menu", "", "Open menu");
  menu.append(el("span"));
  menu.setAttribute("aria-expanded", false);
  // a tap leaves the focus in the field: else the keyboard leaves and the buttons move from under the finger
  const keep = e => { if (e.target.closest(".win-menu, #bubbles")) e.preventDefault(); };
  box.addEventListener("pointerdown", keep);
  box.addEventListener("mousedown", keep);
  // the page's own bubbles are borrowed, so that they look the same, and are put back when the window closes
  const bubbles = document.getElementById("bubbles"), place = bubbles.nextSibling, parent = bubbles.parentNode;
  menu.addEventListener("click", () => {
    if (!box.contains(bubbles)) {
      box.append(bubbles);
      bubbles.offsetWidth; // drawn closed first, so that they pop out
    }
    const open = box.classList.toggle("keys-open");
    menu.setAttribute("aria-expanded", open);
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  // before the bubble's own action
  box.addEventListener("click", e => {
    const bubble = e.target.closest("#bubbles .bubble");
    if (!bubble) return;
    // the search bubble: this is search already, so nothing changes
    if (bubble.tagName !== "A") { e.stopPropagation(); return; }
    // the page already behind: the address does not change, so the window is closed here
    if (bubble.getAttribute("aria-current") !== "page" && bubble.getAttribute("href") !== location.hash) return;
    e.preventDefault();
    closeWindow();
    if (bubble.classList.contains("home")) scrollTo({ top: 0 });
  }, true);
  box.addEventListener("close", () => { if (box.contains(bubbles)) parent.insertBefore(bubbles, place); });
  box.querySelector(".win-box").append(menu);
  const view = window.visualViewport;
  if (!view) return;
  // the keyboard covers the page without resizing it: its height is what the visible part no longer reaches
  const lift = () => box.style.setProperty("--kb", Math.max(0, Math.round(innerHeight - view.height - view.offsetTop)) + "px");
  view.addEventListener("resize", lift);
  view.addEventListener("scroll", lift);
  box.addEventListener("close", () => { view.removeEventListener("resize", lift); view.removeEventListener("scroll", lift); });
  lift();
}

export function openSearch() {
  const field = el("input", "win-field");
  field.type = "search";
  field.placeholder = "Search the news";
  field.setAttribute("aria-label", "Search the news");
  field.enterKeyHint = "search";
  field.autocomplete = "off";
  const body = openWindow("search", "Search", field);
  const status = el("p", "win-note"), list = el("ul", "found-list");
  status.setAttribute("role", "status");
  const more = button("win-more", "Show more");
  const names = el("ul", "found-cats");
  names.setAttribute("aria-label", "Categories");
  body.append(names, status, list, more);
  menuAboveKeyboard(body.closest("dialog"));

  const { all, categories, stories, load } = source();
  const rows = all.map(c => [fold(c.label), shortcut(c)]);
  names.append(...rows.map(([, row]) => row));
  const made = new Map(); // story -> its row, so that a photo is not fetched twice
  let shown = STEP, loading = true;
  const draw = () => {
    const words = fold(field.value).split(/\s+/).filter(Boolean);
    const found = words.length ? find(words, categories, stories) : [];
    // no word typed: every category. Else those that fit, names that begin with the word first
    for (const [label, row] of rows) row.hidden = !words.every(w => label.includes(w));
    const rank = label => !words.length || label.startsWith(words[0]) ? 0 : label.includes(" " + words[0]) ? 1 : 2;
    const order = [...rows].sort((a, b) => rank(a[0]) - rank(b[0])).map(([, row]) => row);
    // moved only when the order differs, so that a row with the focus keeps it
    if (order.some((row, n) => names.children[n] !== row)) names.append(...order);
    names.hidden = rows.every(([, row]) => row.hidden);
    // a row that has the focus keeps it when the list is filled again, as when another file arrives
    const held = list.contains(document.activeElement) ? document.activeElement : null;
    list.replaceChildren(...found.slice(0, shown).map(i => made.get(i) || made.set(i, result(i)).get(i)));
    if (held?.isConnected) held.focus({ preventScroll: true });
    more.hidden = found.length <= shown;
    const failed = categories.filter(c => stories.get(c.key) === null).map(c => c.label);
    const text = [];
    if (loading) text.push("Loading the stories…");
    if (words.length && found.length) text.push(found.length === 1 ? "1 story" : found.length + " stories");
    else if (words.length && !loading) text.push("No stories match.");
    else if (!words.length && !loading) text.push("Type a word to search today's stories.");
    if (failed.length) text.push("Could not load: " + failed.join(", ") + ".");
    // unchanged text is left alone, so that a screen reader does not repeat it
    if (status.textContent !== text.join(" · ")) status.textContent = text.join(" · ");
  };

  field.addEventListener("input", () => { shown = STEP; body.scrollTop = 0; draw(); names.scrollLeft = 0; });
  // the Search key of a phone's keyboard puts the keyboard away
  field.addEventListener("keydown", e => { if (e.key === "Enter") field.blur(); });
  more.addEventListener("click", () => {
    const first = shown;
    shown += STEP;
    draw();
    list.children[first]?.querySelector("a[href]")?.focus({ preventScroll: true });
  });

  // a file that failed before is tried again
  const missing = categories.filter(c => !Array.isArray(stories.get(c.key)));
  missing.forEach(c => stories.delete(c.key));
  Promise.all(missing.map(c => load(c.key).then(draw))).then(() => { loading = false; draw(); });
  draw();
}
