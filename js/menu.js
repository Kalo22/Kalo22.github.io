// The menu: a sidebar on wide screens that can be hidden, on narrow ones a bubble that grows from the button.
import { getSettings, updateSettings, myCategories } from "./store.js";
import { avatar } from "./profile.js";
import { el } from "./settings.js";

const button = document.getElementById("menu-button"), menu = document.getElementById("menu"),
      shade = document.getElementById("shade");
// everything behind the open panel, so the keyboard cannot reach it
const behind = document.querySelectorAll("#logo, header, #nav, main, footer");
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

// wide screens: hide or show the sidebar, and remember it
const side = document.getElementById("side-toggle");
function showSide(open) {
  document.body.classList.toggle("side-off", !open);
  side.setAttribute("aria-expanded", open);
  side.setAttribute("aria-label", open ? "Hide menu" : "Show menu");
}
side.addEventListener("click", () => {
  const open = document.body.classList.contains("side-off");
  updateSettings(s => { s.side = open; });
  showSide(open);
  // the width of the page changed: the highlight under the category bar moves with it
  dispatchEvent(new Event("resize"));
});

export const refreshAvatar = () => menu.querySelector(".avatar")?.replaceWith(avatar("small"));

export function renderMenu(categories, hasNews, current) {
  const link = (href, text, className) => {
    const a = el("a", className, text);
    a.href = href;
    // "true" marks Settings while one of its pages is open
    if (href === current) a.setAttribute("aria-current", href === location.hash || href === "#/" ? "page" : "true");
    return a;
  };
  const brand = el("p", "menu-brand");
  // the same mark as at the top of the page
  brand.append(...document.getElementById("logo").cloneNode(true).childNodes);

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
  showSide(getSettings().side);
  // the theme's personal line under the date
  const s = getSettings();
  sizeName(s.name.trim());
  document.getElementById("detail").textContent = themeOf(s.theme).detail(s.name.trim());
}
