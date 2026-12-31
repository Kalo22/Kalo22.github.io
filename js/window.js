// A window over the page, for search and weather. A modal dialog: the page behind cannot be used,
// Escape and Android's Back close it, and the focus returns to where it was.
import { el, button } from "./settings.js";

let current = null;
export const closeWindow = () => current?.close();
// changing the page (Back, Forward, a notification) closes it
addEventListener("hashchange", closeWindow);

// name is what the window is called; with a field, the field takes the place of the visible name
export function openWindow(kind, name, field) {
  closeWindow();
  const box = el("dialog", "win win-" + kind);
  const head = el("div", "win-head"), body = el("div", "win-body");
  const title = el("h2", field ? "sr" : "win-title", name);
  const close = button("win-close", "×", "Close");
  box.setAttribute("aria-label", name);
  close.addEventListener("click", () => box.close());
  head.append(title, ...(field ? [field] : []), close);
  const inner = el("div", "win-box");
  inner.append(head, body);
  box.append(inner);
  // a tap outside: it begins and ends on the dimmed page, not in the window
  let outside = false;
  box.addEventListener("pointerdown", e => { outside = e.target === box; });
  box.addEventListener("click", e => { if (outside && e.target === box) box.close(); });
  // Escape in a search field would only empty the field
  box.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    box.close();
  });
  // a swipe moves the window's own list only, never the stories behind it
  box.addEventListener("touchmove", e => {
    const list = e.target.closest?.(".win-body");
    if (e.cancelable && e.touches.length === 1 && (!list || list.scrollHeight <= list.clientHeight)) e.preventDefault();
  }, { passive: false });
  box.addEventListener("close", () => {
    box.remove();
    if (current === box) current = null;
    // a release reload that waited for the window can run now
    dispatchEvent(new Event("viewchange"));
  });
  current = box;
  document.body.append(box);
  box.showModal();
  (field || close).focus();
  return body;
}
