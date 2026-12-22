// The single local profile: username in the settings, photo in IndexedDB. Nothing is uploaded.
import { getSettings, updateSettings, photoChanged } from "./store.js";
import { el, NOT_SAVED } from "./settings.js";

const SIZE = 256; // the photo is shrunk to a square of this many pixels

/* photo storage */
const open = () => new Promise((resolve, reject) => {
  const req = indexedDB.open("morning-scout", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("profile");
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const run = (mode, action) => open().then(db => new Promise((resolve, reject) => {
  const tx = db.transaction("profile", mode);
  const req = action(tx.objectStore("profile"));
  tx.oncomplete = () => { db.close(); resolve(req.result); };
  tx.onabort = tx.onerror = () => { db.close(); reject(tx.error); };
}));

let photoUrl = "";
const use = blob => {
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = blob instanceof Blob ? URL.createObjectURL(blob) : "";
};

export const loadPhoto = () => run("readonly", s => s.get("photo")).then(use).catch(() => {});

// shows the photo for this visit even if it cannot be saved; returns false in that case
async function setPhoto(blob) {
  use(blob);
  try {
    await run("readwrite", s => blob ? s.put(blob, "photo") : s.delete("photo"));
    photoChanged();
    return true;
  } catch {
    return false;
  }
}

// crop the middle square and make it small
function shrink(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  return img.decode().then(() => new Promise((resolve, reject) => {
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    if (!side) return reject(new Error("empty picture"));
    const canvas = el("canvas");
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIZE, SIZE);
    canvas.toBlob(b => b ? resolve(b) : reject(new Error("no picture")), "image/jpeg", .85);
  })).finally(() => URL.revokeObjectURL(url));
}

// the photo, or the first letter of the name
export function avatar(className) {
  const box = el("span", "avatar " + className);
  box.setAttribute("aria-hidden", "true");
  if (photoUrl) {
    const img = el("img");
    img.alt = ""; img.src = photoUrl;
    box.append(img);
  } else {
    box.textContent = (Array.from(getSettings().name.trim())[0] || "?").toUpperCase();
  }
  return box;
}

export function renderProfile(page, changed) {
  const panel = el("div", "panel profile");
  panel.append(el("p", "", "Your name and photo stay on this device. Nothing is uploaded."));

  let picture = avatar("big");
  const status = el("p", "warning");
  status.setAttribute("role", "status");

  const nameLabel = el("label", "field", "Username");
  const name = el("input");
  name.type = "text"; name.maxLength = 40; name.autocomplete = "off";
  name.value = getSettings().name;
  nameLabel.append(name);

  const fileLabel = el("label", "field", "Photo");
  const file = el("input");
  file.type = "file"; file.accept = "image/*";
  fileLabel.append(file);

  const removePhoto = el("button", "", "Remove photo"), removeAll = el("button", "", "Remove profile");
  removePhoto.type = removeAll.type = "button";
  const buttons = el("div", "buttons");
  buttons.append(removePhoto, removeAll);

  const refresh = () => {
    const next = avatar("big");
    picture.replaceWith(next);
    picture = next;
    removePhoto.disabled = !photoUrl;
    removeAll.disabled = !photoUrl && !name.value;
    // the reader may have left the page while the photo was being saved: update only the picture in the menu
    if (panel.isConnected) changed();
    else document.querySelector("#menu .avatar")?.replaceWith(avatar("small"));
  };
  const saveName = () => {
    status.textContent = updateSettings(s => { s.name = name.value; }) ? "" : NOT_SAVED;
    refresh();
  };

  name.addEventListener("input", saveName);
  file.addEventListener("change", async () => {
    const chosen = file.files[0];
    if (!chosen) return;
    if (chosen.type === "image/svg+xml") {
      status.textContent = "SVG drawings cannot be used. Try a JPG or PNG.";
      file.value = "";
      return;
    }
    let small;
    try { small = await shrink(chosen); }
    catch { status.textContent = "This file could not be read as a picture. Try a JPG or PNG."; return; }
    status.textContent = await setPhoto(small) ? "Photo saved." : NOT_SAVED;
    file.value = "";
    refresh();
  });
  removePhoto.addEventListener("click", async () => {
    status.textContent = await setPhoto(null) ? "Photo removed." : "The photo could not be removed from this device.";
    refresh();
    file.focus();
  });
  removeAll.addEventListener("click", async () => {
    name.value = "";
    saveName();
    const ok = await setPhoto(null);
    status.textContent = ok ? "Profile removed." : "The photo could not be removed from this device.";
    refresh();
    name.focus();
  });

  panel.append(picture, nameLabel, fileLabel, buttons, status);
  page.append(panel);
  refresh();
  loadPhoto().then(() => { if (panel.isConnected) refresh(); });
}
