// The menu: a panel of categories that grows from the button, and a row of round bubbles beside it.
// The panel lists every category, the reader's own first, and scrolls when they do not fit.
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
}
const isOpen = () => button.getAttribute("aria-expanded") === "true";
export const closeMenu = () => { if (isOpen()) toggle(false); };

button.addEventListener("click", () => {
  toggle(!isOpen());
  if (!isOpen()) return;
  // the list opens at its top, with the reader's own categories
  const list = menu.querySelector(".menu-list");
  if (list) list.scrollTop = 0;
  menu.querySelector("a")?.focus({ preventScroll: true });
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
  // already on the front page: the home bubble goes back to its top
  if (a.classList.contains("home") && a.getAttribute("aria-current")) {
    e.preventDefault();
    scrollTo({ top: 0 });
  }
});
wide.addEventListener("change", closeMenu);
// the logo stays usable over the open menu; on the front page its address does not change
document.getElementById("logo").addEventListener("click", closeMenu);

export const refreshAvatar = () => bubbles.querySelector(".avatar")?.replaceWith(face());

// the logo, copied from the page; its clip path needs a name of its own
const lens = () => {
  const svg = document.querySelector("#logo svg").cloneNode(true);
  svg.setAttribute("class", "lens");
  svg.querySelector("clipPath").id = "iris-home";
  svg.querySelector("[clip-path]").setAttribute("clip-path", "url(#iris-home)");
  return svg;
};

// the round bubbles, left to right. Each has a name, a picture, and an address (or "press", for a window)
const shortcuts = () => {
  const name = getSettings().name.trim();
  // a window opens with the menu gone, and gives the focus back to the menu button
  const after = open => () => { closeMenu(); button.focus(); open(); };
  // from the button leftwards: home, search, weather, settings, profile
  return [
    { label: name ? "Profile: " + name : "Your profile", href: "#/profile", picture: face },
    { label: "Settings", href: "#/settings", picture: () => drawing([["currentColor", GEAR]], 24) },
    { label: "Sample weather for Sofia", press: after(openWeather), picture: weatherIcon },
    { label: "Search", press: after(openSearch), picture: () => drawing([["scurrentColor", GLASS]], 24, 2.2) },
    { label: "Front page", href: "#/", className: "home", picture: lens }
  ];
};

// what the menu was last built from
let built = "";

export function renderMenu(categories, hasNews, current) {
  // "true" marks Settings while one of its pages is open
  const mark = a => {
    const href = a.getAttribute("href");
    if (href && href === current) a.setAttribute("aria-current", href === location.hash || href === "#/" ? "page" : "true");
    else a.removeAttribute("aria-current");
  };
  const name = getSettings().name.trim();
  // the reader's own categories come first
  const mineFirst = myCategories(categories).sort((a, b) => b.on - a.on);
  const content = JSON.stringify([name, getSettings().bulgarian, mineFirst.map(c => [c.key, c.label, c.on]),
    hasNews && [...hasNews]]);
  // built again only when something in it changed, so that a closing menu is not swapped under the reader's eyes
  if (content !== built) {
    built = content;
    const list = el("div", "menu-list");
    for (const c of mineFirst) {
      const a = el("a", c.on ? "" : "off");
      a.href = "#/c/" + c.key;
      a.append(el("span", "label", c.label));
      if (hasNews && !hasNews.has(c.key)) a.append(el("small", "", "no news yet"));
      list.append(a);
    }
    menu.replaceChildren(list);
    bubbles.replaceChildren(...shortcuts().map(({ label, href, press, picture, className }) => {
      const b = el(href ? "a" : "button", "bubble");
      if (className) b.classList.add(className);
      if (href) b.href = href;
      else { b.type = "button"; b.addEventListener("click", press); }
      b.setAttribute("aria-label", label);
      b.title = label;
      b.append(picture());
      return b;
    }));
  } else {
    const shownFace = bubbles.querySelector(".avatar"), newFace = face();
    if (shownFace && shownFace.outerHTML !== newFace.outerHTML) shownFace.replaceWith(newFace);
  }
  for (const a of document.querySelectorAll("#menu a, #bubbles a")) mark(a);
  // the greeting at the top of the news pages
  sizeName(name);
  sayHello(name);
}

const sayHello = name => { document.getElementById("detail").textContent = hello(name.slice(0, 40)); };
// an app left open overnight must not still say "Good evening"
document.addEventListener("visibilitychange", () => { if (!document.hidden) sayHello(getSettings().name.trim()); });
