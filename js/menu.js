// The menu: a bubble that grows from the button. On wide screens it lists every category, on narrow ones the reader's own.
import { getSettings, myCategories } from "./store.js";
import { avatar } from "./profile.js";
import { el } from "./settings.js";

const button = document.getElementById("menu-button"), menu = document.getElementById("menu"),
      shade = document.getElementById("shade");
const GEAR = "M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 3-1.8 1.6v1.8l1.8 1.6-1.7 3-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-3 1.8-1.6v-1.8L4.2 8.500l1.7-3 2.3.8 1.6-.9z";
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
  if (isOpen()) menu.querySelector("a")?.focus({ preventScroll: true });
});
shade.addEventListener("click", () => { closeMenu(); button.focus(); });
addEventListener("keydown", e => {
  if (e.key === "Escape" && isOpen()) { closeMenu(); button.focus(); }
});
// also close when the address does not change (the reader tapped the current page)
menu.addEventListener("click", e => {
  const a = e.target.closest("a");
  if (!a || !isOpen()) return;
  closeMenu();
  if (a.getAttribute("aria-current")) button.focus();
});
wide.addEventListener("change", closeMenu);
// the logo stays usable over the open menu; on the front page its address does not change
document.getElementById("logo").addEventListener("click", closeMenu);

export const refreshAvatar = () => menu.querySelector(".avatar")?.replaceWith(avatar("small"));

export function renderMenu(categories, hasNews, current) {
  const link = (href, text, className) => {
    const a = el("a", className, text);
    a.href = href;
    // "true" marks Settings while one of its pages is open
    if (href === current) a.setAttribute("aria-current", href === location.hash || href === "#/" ? "page" : "true");
    return a;
  };
  const list = el("div", "menu-list");
  list.append(link("#/", "Today"));
  // the reader's own categories come first; the others are only listed on wide screens
  const mineFirst = myCategories(categories).sort((a, b) => b.on - a.on);
  for (const c of mineFirst) {
    const a = link("#/c/" + c.key, c.label, c.on ? "" : "off");
    if (hasNews && !hasNews.has(c.key)) a.append(el("small", "", "no news yet"));
    list.append(a);
  }
  const mine = link("#/profile", "", "me");
  mine.append(avatar("small"), el("span", "", getSettings().name.trim() || "Your profile"));
  const foot = el("div", "menu-foot");
  const gear = link("#/settings", "", "gear");
  gear.setAttribute("aria-label", "Settings");
  gear.title = "Settings";
  gear.append(drawing([["scurrentColor", GEAR]], 24, 1.7));
  foot.append(mine, gear);
  menu.replaceChildren(list, foot);
  // the greeting at the top of the news pages
  const name = getSettings().name.trim();
  sizeName(name);
  sayHello(name);
}

const sayHello = name => { document.getElementById("detail").textContent = hello(name.slice(0, 40)); };
// an app left open overnight must not still say "Good evening"
document.addEventListener("visibilitychange", () => { if (!document.hidden) sayHello(getSettings().name.trim()); });
