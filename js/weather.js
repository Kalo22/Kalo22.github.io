// Sample weather for Sofia: fixed figures, shown as a sample. No location is asked for and nothing is fetched.
import { el, button } from "./settings.js";
import { openWindow } from "./window.js";

const CLOUD = "M7 19h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 10.6 4.25 4.25 0 0 0 7 19z";
const SHAPES = {
  "Sunny": "M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2",
  "Partly cloudy": "M9 20h8.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 8.3 12.700 3.7 3.7 0 0 0 9 20zM6.500 11.500A3.5 3.5 0 1 1 11.500 7M7.500 1.500v1.500M1.500 8h1.500M3.200 3.700l1.100 1.100M11.800 3.700l-1.100 1.100",
  "Cloudy": CLOUD,
  "Snow": "M7 15h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 6.6 4.25 4.25 0 0 0 7 15zM8 18.500v.1M12 19.500v.1M16 18.500v.1M10 22v.1M14 22v.1"
};
const icon = kind => drawing([["scurrentColor", SHAPES[kind]]], 24, 1.8);
export const weatherIcon = () => icon("Partly cloudy");

const NOW = { temp: 2, sky: "Partly cloudy", feels: -1, wind: "9 km/h", humidity: "76%" };
const HOURS = [["+1 h", "Partly cloudy", 2], ["+2 h", "Cloudy", 2], ["+3 h", "Cloudy", 1], ["+4 h", "Cloudy", 0],
               ["+5 h", "Snow", -1], ["+6 h", "Snow", -1]];
// from tomorrow on: sky, highest, lowest
const DAYS = [["Snow", 1, -3], ["Cloudy", 3, -2], ["Sunny", 5, -4], ["Partly cloudy", 4, -1], ["Sunny", 6, -2]];
const degrees = n => String(n).replace("-", "−") + "°";

export function openWeather() {
  const body = openWindow("weather", "Weather in Sofia");
  // the menu button stays usable: the window covers the real one, so a copy in the theme's look stands in its place
  const box = body.closest("dialog"), real = document.getElementById("menu-button"), look = getComputedStyle(real);
  const menu = button("win-menu", "", "Open menu");
  menu.append(el("span"));
  for (const p of ["color", "background", "border", "border-radius", "box-shadow"]) menu.style.setProperty(p, look.getPropertyValue(p));
  menu.addEventListener("click", () => { box.close(); real.click(); });
  box.append(menu);
  const now = el("div", "now"), about = el("div");
  about.append(el("span", "now-sky", NOW.sky),
    el("span", "win-note", `Feels like ${degrees(NOW.feels)} · Wind ${NOW.wind} · Humidity ${NOW.humidity}`));
  now.append(icon(NOW.sky), el("span", "now-temp", degrees(NOW.temp)), about);
  const row = (kind, name, ...values) => {
    const item = el("li");
    const picture = icon(kind);
    picture.removeAttribute("aria-hidden");
    picture.setAttribute("role", "img");
    picture.setAttribute("aria-label", kind);
    item.append(el("span", "when", name), picture, ...values.map(v => el("span", "deg", v)));
    return item;
  };
  const hours = el("ul", "hours"), days = el("ul", "days");
  hours.append(...HOURS.map(([name, kind, temp]) => row(kind, name, degrees(temp))));
  days.append(...DAYS.map(([kind, high, low], n) => {
    const date = new Date();
    date.setDate(date.getDate() + n + 1);
    const name = n ? date.toLocaleDateString("en-GB", { weekday: "long" }) : "Tomorrow";
    return row(kind, name, degrees(high), degrees(low));
  }));
  const badge = el("p", "sample");
  badge.append(el("strong", "", "Sample"), " Made-up figures, not a real forecast.");
  body.append(badge, now, el("h3", "win-sub", "Next hours"), hours, el("h3", "win-sub", "Next days"), days);
}

// the temperature in the header's top line
const temp = document.getElementById("temp");
temp.append(weatherIcon(), el("span", "", degrees(NOW.temp)));
temp.hidden = false;
temp.setAttribute("aria-label", `Sample weather for Sofia, ${NOW.temp} degrees. Open the details`);
temp.addEventListener("click", () => {
  // some browsers do not focus a tapped button, and the focus should come back here
  temp.focus({ preventScroll: true });
  openWeather();
});
