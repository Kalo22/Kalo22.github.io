// The menu: a sidebar on wide screens, on narrow ones a bubble that grows from the button.
import { getSettings, myCategories } from "./store.js";
import { avatar } from "./profile.js";
import { el } from "./settings.js";

const button = document.getElementById("menu-button"), menu = document.getElementById("menu"),
      shade = document.getElementById("shade");
// everything behind the open panel, so the keyboard cannot reach it
const behind = document.querySelectorAll("header, #nav, main, footer");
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

const me = document.getElementById("me");
export const refreshAvatar = () => {
  me.replaceChildren(avatar("small"));
  menu.querySelector(".avatar")?.replaceWith(avatar("small"));
};

export function renderMenu(categories, hasNews, current) {
  const link = (href, text, className) => {
    const a = el("a", className, text);
    a.href = href;
    // "true" marks Settings while one of its pages is open
    if (href === current) a.setAttribute("aria-current", href === location.hash || href === "#/" ? "page" : "true");
    return a;
  };
  const brand = el("p", "menu-brand");
  brand.append(themeIcon(getSettings().theme), "Morning Scout");

  const list = el("div", "menu-list");
  list.append(link("#/", "Today"));
  for (const c of myCategories(categories).filter(c => c.on)) {
    const a = link("#/c/" + c.key, c.label);
    if (hasNews && !hasNews.has(c.key)) a.append(el("small", "", "no news yet"));
    list.append(a);
  }
  const mine = link("#/profile", "", "me");
  mine.append(avatar("small"), el("span", "", getSettings().name.trim() || "Your profile"));
  const foot = el("div", "menu-foot");
  foot.append(mine, link("#/settings", "Settings"));
  menu.replaceChildren(brand, list, foot);
  me.replaceChildren(avatar("small"));
  // the theme's personal line under the date
  const s = getSettings();
  sizeName(s.name.trim());
  document.getElementById("detail").textContent = themeOf(s.theme).detail(s.name.trim());
}
