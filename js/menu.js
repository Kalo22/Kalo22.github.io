// The menu: a panel of categories that grows from the button, and a row of round bubbles beside it.
// On wide screens the panel lists every category, on narrow ones the reader's own.
import { getSettings, myCategories } from "./store.js";
import { avatar } from "./profile.js";
import { el } from "./settings.js";
import { openSearch } from "./search.js";
import { openWeather, weatherIcon } from "./weather.js";

const button = document.getElementById("menu-button"), menu = document.getElementById("menu"),
      shade = document.getElementById("shade"), bubbles = document.getElementById("bubbles");
const GEAR = "M9.77 4.21L10.25 1.55A10.6 10.6 0 0 1 13.75 1.55L14.23 4.21A8.1 8.1 0 0 1 15.93 4.92L15.93 4.92L18.16 3.37A10.6 10.6 0 0 1 20.63 5.84L19.08 8.07A8.1 8.1 0 0 1 19.79 9.77L19.79 9.77L22.45 10.25A10.6 10.6 0 0 1 22.45 13.75L19.79 14.23A8.1 8.1 0 0 1 19.08 15.93L19.08 15.93L20.63 18.16A10.6 10.6 0 0 1 18.16 20.63L15.93 19.08A8.1 8.1 0 0 1 14.23 19.79L14.23 19.79L13.75 22.45A10.6 10.6 0 0 1 10.25 22.45L9.77 19.79A8.1 8.1 0 0 1 8.07 19.08L8.07 19.08L5.84 20.63A10.6 10.6 0 0 1 3.37 18.16L4.92 15.93A8.1 8.1 0 0 1 4.21 14.23L4.21 14.23L1.55 13.75A10.6 10.6 0 0 1 1.55 10.25L4.21 9.77A8.1 8.1 0 0 1 4.92 8.07L4.92 8.07L3.37 5.84A10.6 10.6 0 0 1 5.84 3.37L8.07 4.92A8.1 8.1 0 0 1 9.77 4.21zM8.4 12a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0z";
const GLASS = "M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0M15.5 15.5L20.5 20.5";
const PERSON = "M8.5 9a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5.5 19.5c.8-6.5 12.2-6.5 13 0";
// the reader's picture; with no name or picture yet, a figure rather than a question mark
const face = () => {
  const box = avatar("small");
  if (box.textContent === "?") box.replaceChildren(drawing([["scurrentColor", PERSON]], 24, 1.8));
  return box;
};
// everything behind the open panel, so the keyboard cannot reach it
const behind = document.querySelectorAll("header, #nav, main, footer, #to-top");
const wide = matchMedia("(min-width: 960px)");

function toggle(open) {
  button.setAttribute("aria-expanded", open);
  button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("menu-open", open);
  behind.forEach(e => { e.inert = open; });
  if (open) loadPictures();
}
const isOpen = () => button.getAttribute("aria-expanded") === "true";
export const closeMenu = () => { if (isOpen()) toggle(false); };

button.addEventListener("click", () => {
  toggle(!isOpen());
  if (isOpen()) menu.querySelector("a")?.focus({ preventScroll: true });
});
shade.addEventListener("click", () => { closeMenu(); button.focus(); });
addEventListener("keydown", e => {
  if (e.key === "Escape" && isOpen()) { closeMenu(); button.focus(); }
});
// also close when the address does not change (the reader tapped the current page)
for (const box of [menu, bubbles]) box.addEventListener("click", e => {
  const a = e.target.closest("a");
  if (!a || !isOpen()) return;
  closeMenu();
  if (a.getAttribute("aria-current")) button.focus();
});
wide.addEventListener("change", closeMenu);
// the logo stays usable over the open menu; on the front page its address does not change
document.getElementById("logo").addEventListener("click", closeMenu);

export const refreshAvatar = () => bubbles.querySelector(".avatar")?.replaceWith(face());

// category photos, in the themes that show them: images/categories/<key>.jpg, "today" for the front page.
// They are fetched when the menu is first opened. A tile stays text until its photo is in; a failed one is tried again at the next opening.
const pictures = new Map(); // key -> the image
function loadPictures() {
  if (!themeOf(getSettings().theme).photos) return;
  for (const a of menu.querySelectorAll("a[data-picture]")) {
    const key = a.dataset.picture;
    let img = pictures.get(key);
    if (!img) {
      img = el("img");
      img.alt = "";
      img.width = img.height = 56;
      img.addEventListener("load", () => img.parentElement?.classList.add("pictured"));
      img.addEventListener("error", () => { pictures.delete(key); img.remove(); });
      img.src = "images/categories/" + encodeURIComponent(key) + ".jpg";
      pictures.set(key, img);
    }
    a.prepend(img);
    a.classList.toggle("pictured", img.complete && img.naturalWidth > 0);
  }
}

// the round bubbles, left to right. Each has a name, a picture, and an address (or "press", for a window)
const shortcuts = () => {
  const name = getSettings().name.trim();
  // a window opens with the menu gone, and gives the focus back to the menu button
  const after = open => () => { closeMenu(); button.focus(); open(); };
  return [
    { label: "Search", press: after(openSearch), picture: () => drawing([["scurrentColor", GLASS]], 24, 2.2) },
    { label: "Sample weather for Sofia", press: after(openWeather), picture: weatherIcon },
    { label: "Settings", href: "#/settings", picture: () => drawing([["currentColor", GEAR]], 24) },
    { label: name ? "Profile: " + name : "Your profile", href: "#/profile", picture: face }
  ];
};

export function renderMenu(categories, hasNews, current) {
  const mark = (a, href) => {
    // "true" marks Settings while one of its pages is open
    if (href === current) a.setAttribute("aria-current", href === location.hash || href === "#/" ? "page" : "true");
  };
  const tile = (key, href, text, className) => {
    const a = el("a", className);
    a.href = href;
    a.dataset.picture = key;
    a.append(el("span", "label", text));
    mark(a, href);
    return a;
  };
  const list = el("div", "menu-list");
  list.append(tile("today", "#/", "Today"));
  // the reader's own categories come first; the others are only listed on wide screens
  const mineFirst = myCategories(categories).sort((a, b) => b.on - a.on);
  for (const c of mineFirst) {
    const a = tile(c.key, "#/c/" + c.key, c.label, c.on ? "" : "off");
    if (hasNews && !hasNews.has(c.key)) a.append(el("small", "", "no news yet"));
    list.append(a);
  }
  menu.replaceChildren(list);
  bubbles.replaceChildren(...shortcuts().map(({ label, href, press, picture }) => {
    const b = el(href ? "a" : "button", "bubble");
    if (href) { b.href = href; mark(b, href); }
    else { b.type = "button"; b.addEventListener("click", press); }
    b.setAttribute("aria-label", label);
    b.title = label;
    b.append(picture());
    return b;
  }));
  if (isOpen()) loadPictures();
  // the greeting at the top of the news pages
  const name = getSettings().name.trim();
  sizeName(name);
  sayHello(name);
}

const sayHello = name => { document.getElementById("detail").textContent = hello(name.slice(0, 40)); };
// an app left open overnight must not still say "Good evening"
document.addEventListener("visibilitychange", () => { if (!document.hidden) sayHello(getSettings().name.trim()); });
