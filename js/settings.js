// The settings page and the first-opening category picker.
import { myCategories, updateSettings } from "./store.js";

export const el = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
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

export function renderSettings(page, categories, hasNews, changed) {
  const panel = el("div", "panel");
  panel.append(el("p", "", "Switch categories on or off, set their order and the number of stories. Changes are saved at once, on this device only."));
  const warning = el("p", "warning");
  warning.setAttribute("role", "status");
  const list = el("ol", "rows");
  const save = change => {
    warning.textContent = updateSettings(change) ? "" : NOT_SAVED;
    changed();
  };

  // the first row cannot move up and the last cannot move down
  const ends = () => [...list.children].forEach((row, n) => {
    row.querySelector(".up").disabled = n === 0;
    row.querySelector(".down").disabled = n === list.children.length - 1;
  });

  const move = (row, up) => {
    if (up) list.insertBefore(row, row.previousElementSibling);
    else list.insertBefore(row.nextElementSibling, row);
    // move just this category in the order as saved now, which another tab may have changed
    save(s => {
      const order = myCategories(categories, s).map(c => c.key);
      const from = order.indexOf(row.dataset.key);
      order.splice(from, 1);
      order.splice(from + (up ? -1 : 1), 0, row.dataset.key);
      s.order = [...order, ...s.order.filter(k => !order.includes(k))];
    });
    ends();
    const [same, other] = [".up", ".down"].map(q => row.querySelector(q));
    const [first, second] = up ? [same, other] : [other, same];
    (first.disabled ? second : first).focus();
  };

  for (const c of myCategories(categories)) {
    const row = el("li");
    row.dataset.key = c.key;

    const check = choice(c, hasNews);
    check.querySelector("input").addEventListener("change", e => {
      const on = e.target.checked;
      save(s => { s.picked = true; s.on = s.on.filter(k => k !== c.key).concat(on ? [c.key] : []); });
    });

    const select = el("select");
    select.setAttribute("aria-label", "Stories in " + c.label);
    for (let n = 1; n <= c.max; n++) select.append(new Option(n, n));
    select.value = c.count;
    select.addEventListener("change", () => save(s => { s.count[c.key] = Number(select.value); }));

    const buttons = [["up", "↑", "Move " + c.label + " up"], ["down", "↓", "Move " + c.label + " down"]]
      .map(([className, sign, name]) => {
        const b = el("button", className, sign);
        b.type = "button";
        b.setAttribute("aria-label", name);
        b.addEventListener("click", () => move(row, className === "up"));
        return b;
      });

    row.append(check, select, ...buttons);
    list.append(row);
  }
  ends();
  panel.append(warning, list);
  page.append(panel);
}
