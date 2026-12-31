// A window over the whole screen, for search. A modal dialog: the page behind cannot be used,
// Escape and Android's Back close it, and the focus returns to where it was.
import { el, button } from "./settings.js";

let current = null;
export const closeWindow = () => current?.close();
// changing the page (Back, Forward, a notification) closes it
addEventListener("hashchange", closeWindow);

// name is what the window is called; the field takes the place of a visible name
export function openWindow(kind, name, field) {
  closeWindow();
  const box = el("dialog", "win win-" + kind);
  const head = el("div", "win-head"), body = el("div", "win-body");
  const title = el("h2", "sr", name);
  const close = button("win-close", "×", "Close");
  box.setAttribute("aria-label", name);
  close.addEventListener("click", () => box.close());
  head.append(title, field, close);
  const inner = el("div", "win-box");
  inner.append(head, body);
  box.append(inner);
  // Escape in a search field would only empty the field
  box.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    box.close();
  });
  // a swipe moves the window's own list only, never the stories behind it
  box.addEventListener("touchmove", e => {
    if (e.target.closest?.(".found-cats")) return;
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
  field.focus();
  return body;
}
