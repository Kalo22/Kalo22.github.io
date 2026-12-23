// The Categories page: the chosen ones on top in the reader's order, the rest below.
import { myCategories, updateSettings } from "./store.js";
import { el, button, NOT_SAVED } from "./settings.js";

export function renderCategories(panel, categories, hasNews, changed) {
  const warning = el("p", "warning");
  warning.setAttribute("role", "status");
  // read out by screen readers after a move, which is otherwise silent
  const said = el("p", "sr");
  said.setAttribute("aria-live", "polite");
  const chosen = el("ol", "rows chosen"), others = el("ul", "rows others");
  const none = el("p", "", "Your feed is empty. Add a category below.");
  const all = el("p", "", "Every category is on your feed.");

  // edits the lists as saved now, which another tab may have changed
  const save = edit => {
    const ok = updateSettings(s => {
      const mine = myCategories(categories, s), known = new Set(mine.map(c => c.key));
      const on = mine.filter(c => c.on).map(c => c.key), off = mine.filter(c => !c.on).map(c => c.key);
      edit(on, off, s);
      s.picked = true;
      s.on = [...on, ...s.on.filter(k => !known.has(k))];
      s.order = [...on, ...off, ...s.order.filter(k => !known.has(k))];
    });
    warning.textContent = ok ? "" : NOT_SAVED;
    changed();
  };
  const without = (list, key) => { const i = list.indexOf(key); if (i >= 0) list.splice(i, 1); };

  const name = c => {
    const box = el("span", "name", c.label);
    if (hasNews && !hasNews.has(c.key)) box.append(el("small", "", "no news yet"));
    return box;
  };

  // the first row cannot move up and the last cannot move down
  const ends = () => {
    [...chosen.children].forEach((row, n) => {
      row.querySelector(".up").disabled = n === 0;
      row.querySelector(".down").disabled = n === chosen.children.length - 1;
    });
    none.hidden = chosen.children.length > 0;
    all.hidden = others.children.length > 0;
  };

  const tell = row => {
    said.textContent = `${row.dataset.label} is now number ${[...chosen.children].indexOf(row) + 1} of ${chosen.children.length}.`;
  };
  const saveOrder = () => {
    const keys = [...chosen.children].map(r => r.dataset.key);
    save(on => on.sort((a, b) => keys.indexOf(a) - keys.indexOf(b)));
    ends();
  };

  const move = (row, up) => {
    if (up) chosen.insertBefore(row, row.previousElementSibling);
    else chosen.insertBefore(row.nextElementSibling, row);
    saveOrder();
    tell(row);
    const [same, other] = [".up", ".down"].map(q => row.querySelector(q));
    const [first, second] = up ? [same, other] : [other, same];
    (first.disabled ? second : first).focus();
  };

  // dragging by the handle: the row follows the finger and its neighbours change places around it
  const drag = (row, start) => {
    if (start.button) return;
    start.preventDefault();
    let from = start.clientY + scrollY, moved = false;
    row.classList.add("dragged");
    const before = [...chosen.children];
    const follow = e => {
      if (e.pointerId !== start.pointerId) return;
      // near an edge and heading towards it: the page scrolls along
      if (e.clientY < 70 && e.clientY < start.clientY) scrollBy({ top: -14, behavior: "instant" });
      else if (e.clientY > innerHeight - 70 && e.clientY > start.clientY) scrollBy({ top: 14, behavior: "instant" });
      const at = e.clientY + scrollY;
      let next;
      while ((next = row.nextElementSibling) && at - from > next.offsetHeight / 2) {
        from += next.offsetHeight;
        chosen.insertBefore(next, row);
        moved = true;
      }
      while ((next = row.previousElementSibling) && from - at > next.offsetHeight / 2) {
        from -= next.offsetHeight;
        chosen.insertBefore(next, row.nextElementSibling);
        moved = true;
      }
      row.style.transform = `translateY(${at - from}px)`;
    };
    const drop = e => {
      if (e.pointerId !== start.pointerId) return;
      removeEventListener("pointermove", follow);
      removeEventListener("pointerup", drop);
      removeEventListener("pointercancel", drop);
      row.classList.remove("dragged");
      row.style.transform = "";
      // a cancelled drag, for example when the phone takes the touch over, puts the old order back
      if (e.type === "pointercancel") chosen.append(...before.filter(r => r.parentNode === chosen));
      else if (moved && row.isConnected) { saveOrder(); tell(row); }
    };
    addEventListener("pointermove", follow);
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
  };

  // minus and plus, with "5 of 10" between them
  const stepper = c => {
    const box = el("span", "stepper");
    const value = el("output");
    let count = c.count;
    const less = button("less", "−", "Fewer stories in " + c.label), more = button("more", "+", "More stories in " + c.label);
    const show = () => {
      value.textContent = `${count} of ${c.max}`;
      less.disabled = count <= 1;
      more.disabled = count >= c.max;
    };
    const step = (by, pressed, other) => {
      count = Math.min(c.max, Math.max(1, count + by));
      save((on, off, s) => { s.count[c.key] = count; });
      show();
      if (pressed.disabled) other.focus();
    };
    less.addEventListener("click", () => step(-1, less, more));
    more.addEventListener("click", () => step(1, more, less));
    show();
    box.append(less, value, more);
    return box;
  };

  const chosenRow = c => {
    const row = el("li");
    row.dataset.key = c.key;
    row.dataset.label = c.label;
    const handle = el("span", "handle");
    handle.setAttribute("aria-hidden", "true");
    handle.title = "Drag to move";
    handle.addEventListener("pointerdown", e => drag(row, e));
    const remove = button("remove", "Remove", "Remove " + c.label);
    remove.addEventListener("click", () => {
      save((on, off) => { without(on, c.key); off.unshift(c.key); });
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      const added = otherRow(c);
      others.prepend(added);
      ends();
      (next?.querySelector(".remove") || added.querySelector(".add")).focus();
    });
    const up = button("up", "↑", "Move " + c.label + " up"), down = button("down", "↓", "Move " + c.label + " down");
    up.addEventListener("click", () => move(row, true));
    down.addEventListener("click", () => move(row, false));
    row.append(handle, name(c), remove, stepper(c), up, down);
    return row;
  };

  const otherRow = c => {
    const row = el("li");
    row.dataset.key = c.key;
    const add = button("add", "Add", "Add " + c.label);
    add.addEventListener("click", () => {
      save((on, off) => { without(off, c.key); on.push(c.key); });
      const next = row.nextElementSibling || row.previousElementSibling;
      row.remove();
      const now = myCategories(categories).find(x => x.key === c.key);
      const added = chosenRow(now);
      chosen.append(added);
      ends();
      said.textContent = c.label + " added to your feed.";
      (next?.querySelector(".add") || added.querySelector(".remove")).focus();
    });
    row.append(name(c), add);
    return row;
  };

  for (const c of myCategories(categories)) {
    if (c.on) chosen.append(chosenRow(c));
    else others.append(otherRow(c));
  }
  ends();
  panel.append(el("h2", "sub", "On your feed"), el("p", "", "Drag to set the order. Choose how many stories each one shows."),
    warning, none, chosen, el("h2", "sub", "More categories"), all, others, said);
}
