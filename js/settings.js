// The settings pages and the first-opening category picker.
import { getSettings, myCategories, updateSettings } from "./store.js";
import { renderCategories } from "./categories.js";
import { renderNotifications } from "./push.js";

export const el = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};

// name is what a screen reader says, when the sign on the button is not enough
export const button = (className, text, name) => {
  const b = el("button", className, text);
  b.type = "button";
  if (name) b.setAttribute("aria-label", name);
  return b;
};

export const NOT_SAVED = "This browser is not saving data, so your choices will be lost when you close the page.";

// a checkbox with the category name, marked if there are no stories for it
function choice(c, hasNews) {
  const label = el("label", "choice");
  const box = el("input");
  box.type = "checkbox"; box.value = c.key; box.checked = c.on;
  const name = el("span", "", c.label);
  if (hasNews && !hasNews.has(c.key)) name.append(el("small", "", "no news yet"));
  label.append(box, name);
  return label;
}

export function renderPicker(page, categories, hasNews, done) {
  const form = el("form", "panel");
  form.append(el("p", "", "Choose the categories you want to read. You can change this later in Settings."));
  const grid = el("div", "grid");
  myCategories(categories).forEach(c => grid.append(choice(c, hasNews)));
  const button = el("button", "main-button", "Show my news");
  form.append(grid, button);
  form.addEventListener("submit", e => {
    e.preventDefault();
    const on = [...grid.querySelectorAll("input:checked")].map(b => b.value);
    done(updateSettings(s => { s.picked = true; s.on = on; }));
  });
  page.append(form);
}

// the address before this one
let cameFrom = "";
addEventListener("hashchange", e => { cameFrom = e.oldURL; });

// Back to the list of settings once a choice is made. It takes this page's place in the history.
// It stays when the choice could not be saved, so that the warning is seen.
function leaveAfter(set, warning) {
  const leave = () => {
    if (warning.textContent || !set.isConnected) return;
    // came from the list: step back to it, so that Back does not have to be pressed twice later
    if (cameFrom.endsWith("#/settings")) history.back();
    else location.replace("#/settings");
  };
  // a tap or click, also on the choice already made; arrow keys only move between the choices
  set.addEventListener("click", e => { if (e.detail && e.target.closest("label")) setTimeout(leave, 200); });
  set.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); e.target.click(); setTimeout(leave, 200); } });
}

// a status line and a save function that reports into it
function saver(changed) {
  const warning = el("p", "warning");
  warning.setAttribute("role", "status");
  const save = change => {
    warning.textContent = updateSettings(change) ? "" : NOT_SAVED;
    changed();
  };
  return [warning, save];
}

// one radio button per theme, each with a small picture of it
function themes(panel, changed) {
  const [warning, save] = saver(changed);
  const set = el("fieldset", "themes");
  set.append(el("legend", "sr", "Theme"));
  const chosen = getSettings().theme;
  // every picture needs its theme's file
  THEMES.forEach(t => loadTheme(t.key));
  for (const { key, name } of THEMES) {
    const label = el("label", "theme");
    const radio = el("input");
    radio.type = "radio"; radio.name = "theme"; radio.value = key; radio.checked = key === chosen;
    radio.addEventListener("change", () => {
      applyTheme(key);
      save(s => { s.theme = key; });
    });
    // the picture takes its colours and fonts from the theme's own file
    const swatch = el("span", "swatch");
    swatch.dataset.theme = key;
    swatch.setAttribute("aria-hidden", "true");
    const card = el("span", "sw-card");
    card.append(el("span", "sw-head", "Headline"), el("span", "sw-line"), el("span", "sw-line"));
    swatch.append(el("span", "sw-title", "Today"), el("span", "sw-chip"), card);
    const caption = el("span", "choice");
    caption.append(themeIcon(key), el("span", "name", name));
    label.append(radio, swatch, caption);
    set.append(label);
  }
  leaveAfter(set, warning);
  panel.append(warning, set);
}

function greeting(panel, changed) {
  const [warning, save] = saver(changed);
  const label = el("label", "choice");
  const box = el("input");
  box.type = "checkbox"; box.checked = getSettings().greet;
  box.addEventListener("change", () => save(s => { s.greet = box.checked; }));
  label.append(box, el("span", "", "Greet me when the app opens"));
  const holder = el("div");
  holder.append(label);
  leaveAfter(holder, warning);
  const now = button("main-button", "Show the greeting now");
  // after this click is over, so that the same key press or tap does not close it
  now.addEventListener("click", () => setTimeout(window.greet));
  panel.append(holder, el("p", "", "It lasts under two seconds. A tap or any key skips it, and it moves differently in each theme."),
    warning, now);
}

function bulgarian(panel, changed) {
  const [warning, save] = saver(changed);
  const set = el("fieldset", "options");
  set.append(el("legend", "sr", "Language of the Bulgaria news"));
  const chosen = getSettings().bulgarian;
  for (const [value, name, note] of [["bg", "Български", "The Bulgaria stories in Bulgarian"],
                                     ["en", "English", "The same stories in English"]]) {
    const label = el("label", "choice");
    const radio = el("input");
    radio.type = "radio"; radio.name = "bulgarian"; radio.value = value; radio.checked = value === chosen;
    radio.addEventListener("change", () => save(s => { s.bulgarian = value; }));
    const text = el("span", "name", name);
    text.append(el("small", "", note));
    label.append(radio, text);
    set.append(label);
  }
  leaveAfter(set, warning);
  panel.append(warning, set);
}

function scrolling(panel, changed) {
  const [warning, save] = saver(changed);
  const set = el("fieldset", "options");
  set.append(el("legend", "sr", "Scrolling"));
  const chosen = getSettings().scroll;
  for (const [value, name, note] of [["free", "Free", "Scroll through the stories as you like"],
                                     ["post", "One story at a time (like TikTok)", "One story fills the screen, a swipe brings the next"]]) {
    const label = el("label", "choice");
    const radio = el("input");
    radio.type = "radio"; radio.name = "scroll"; radio.value = value; radio.checked = value === chosen;
    radio.addEventListener("change", () => save(s => { s.scroll = value; }));
    const text = el("span", "name", name);
    text.append(el("small", "", note));
    label.append(radio, text);
    set.append(label);
  }
  leaveAfter(set, warning);
  panel.append(warning, set);
}

function about(panel) {
  const link = el("a", "", "About SourceLens"), more = el("p");
  link.href = "about/";
  more.append(link);
  panel.append(
    el("p", "", "SourceLens collects the news every weekday morning. Each story is a short summary with a link to the publisher."),
    el("p", "", "Your settings, name and photo are saved on this device only."),
    el("p", "", "If you turn on notifications, the maker of your browser, such as Apple or Google, delivers them. You save a code for this device on GitHub."),
    el("p", "", "Story photos load straight from the publishers' own sites."),
    more);
}

export const SETTINGS_PAGES = { categories: "Categories", bulgarian: "Bulgaria news", themes: "Themes", greeting: "Greeting", scrolling: "Scrolling", notifications: "Notifications", about: "About" };

export function backToSettings() {
  const a = el("a", "back", "Settings");
  a.href = "#/settings";
  return a;
}

// the short list that opens the separate pages
function menuList(page, categories) {
  const s = getSettings();
  const on = myCategories(categories).filter(c => c.on).length;
  const list = el("ul", "panel links");
  const rows = [["#/settings/categories", "Categories", on + " on your feed"],
    ["#/settings/bulgarian", "Bulgaria news", s.bulgarian === "bg" ? "In Bulgarian" : "In English"],
    ["#/settings/themes", "Themes", themeOf(s.theme).name],
    ["#/profile", "Profile", s.name.trim() || "Name and picture"],
    ["#/settings/greeting", "Greeting", s.greet ? "On" : "Off"],
    ["#/settings/scrolling", "Scrolling", s.scroll === "post" ? "One story at a time" : "Free"],
    ["#/settings/notifications", "Notifications", "When the news is ready"],
    ["#/settings/about", "About", "How the news is made"]];
  for (const [href, name, value] of rows) {
    const a = el("a");
    a.href = href;
    a.append(el("span", "name", name), el("span", "value", value));
    const item = el("li");
    item.append(a);
    list.append(item);
  }
  page.append(list);
}

export function renderSettings(page, sub, categories, hasNews, changed) {
  if (!SETTINGS_PAGES[sub]) return menuList(page, categories);
  const panel = el("div", "panel page-" + sub);
  if (sub === "categories") renderCategories(panel, categories, hasNews, changed);
  else if (sub === "bulgarian") bulgarian(panel, changed);
  else if (sub === "themes") themes(panel, changed);
  else if (sub === "greeting") greeting(panel, changed);
  else if (sub === "scrolling") scrolling(panel, changed);
  else if (sub === "notifications") renderNotifications(panel);
  else about(panel);
  page.append(backToSettings(), panel);
}
