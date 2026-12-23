// The single local profile: name and picture choice in the settings, photo in IndexedDB. Nothing is uploaded.
import { getSettings, updateSettings, photoChanged } from "./store.js";
import { el, button, backToSettings, NOT_SAVED } from "./settings.js";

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

// which kind of picture is shown; settings saved before the choice existed keep showing their photo
const look = s => s.look || (photoUrl ? "photo" : "letter");

const letter = s => (Array.from(s.name.trim())[0] || "?").toUpperCase();

// the drawing at this position in the current theme
const drawn = (s, position) => drawing(themeOf(s.theme).avatars[position].slice(1), 64, 3);

// the reader's picture: a drawing, the photo, or the first letter of the name
export function avatar(className) {
  const box = el("span", "avatar " + className);
  box.setAttribute("aria-hidden", "true");
  const s = getSettings(), kind = look(s);
  if (kind === "avatar") box.append(drawn(s, s.avatar));
  else if (kind === "photo" && photoUrl) {
    const img = el("img");
    img.alt = ""; img.src = photoUrl;
    box.append(img);
  } else {
    box.textContent = letter(s);
  }
  return box;
}

// a set of radio buttons drawn as tiles
function radios(legend, name, options, chosen, pick) {
  const set = el("fieldset", name);
  set.append(el("legend", "", legend));
  for (const [value, text, picture] of options) {
    const label = el("label");
    const radio = el("input");
    radio.type = "radio"; radio.name = name; radio.value = value; radio.checked = value === chosen;
    radio.addEventListener("change", () => pick(value));
    const tile = el("span", "tile");
    if (picture) tile.append(picture, el("span", "sr", text));
    else tile.textContent = text;
    label.append(radio, tile);
    set.append(label);
  }
  return set;
}

export function renderProfile(page, changed) {
  const panel = el("div", "panel profile");
  let picture = avatar("big");
  const who = el("p", "who");
  const hero = el("div", "hero");
  hero.append(picture, who);
  const status = el("p", "warning");
  status.setAttribute("role", "status");

  const nameLabel = el("label", "field", "Your name");
  const name = el("input");
  name.type = "text"; name.maxLength = 40; name.autocomplete = "off";
  name.value = getSettings().name;
  nameLabel.append(name);

  const fileLabel = el("label", "field", "Photo from this device");
  const file = el("input");
  file.type = "file"; file.accept = "image/*";
  fileLabel.append(file);
  const removePhoto = button("", "Remove photo");
  const photoPane = el("div", "pane");
  photoPane.append(fileLabel, removePhoto);

  const set = change => {
    status.textContent = updateSettings(change) ? "" : NOT_SAVED;
    refresh();
  };
  const theme = themeOf(getSettings().theme);
  const drawings = radios(`Avatars for the ${theme.name} theme`, "drawings",
    theme.avatars.map((a, n) => [String(n), a[0], drawn(getSettings(), n)]),
    String(getSettings().avatar), n => set(s => { s.avatar = Number(n); }));
  const kinds = radios("Picture", "kinds", [["letter", "Letter"], ["avatar", "Avatar"], ["photo", "Photo"]],
    look(getSettings()), kind => set(s => { s.look = kind; }));

  const removeAll = button("quiet", "Remove profile");

  const refresh = () => {
    const s = getSettings(), kind = look(s);
    const next = avatar("big");
    picture.replaceWith(next);
    picture = next;
    who.textContent = s.name.trim() || "Add your name";
    kinds.querySelector(`[value="${kind}"]`).checked = true;
    drawings.hidden = kind !== "avatar";
    photoPane.hidden = kind !== "photo";
    removePhoto.disabled = !photoUrl;
    removeAll.disabled = !photoUrl && !name.value && !s.look;
    // the reader may have left the page while the photo was being saved: update the pictures elsewhere all the same
    changed();
  };
  const saveName = () => set(s => { s.name = name.value; });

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
    const saved = await setPhoto(small);
    set(s => { s.look = "photo"; });
    status.textContent = saved ? "Photo saved." : NOT_SAVED;
    file.value = "";
  });
  removePhoto.addEventListener("click", async () => {
    status.textContent = await setPhoto(null) ? "Photo removed." : "The photo could not be removed from this device.";
    refresh();
    file.focus();
  });
  removeAll.addEventListener("click", async () => {
    name.value = "";
    set(s => { s.name = ""; s.look = ""; s.avatar = 0; });
    const ok = await setPhoto(null);
    status.textContent = ok ? "Profile removed." : "The photo could not be removed from this device.";
    drawings.querySelector("input").checked = true;
    refresh();
    name.focus();
  });

  panel.append(hero, nameLabel, kinds, drawings, photoPane, status,
    el("p", "", "Your name and photo stay on this device. Nothing is uploaded."), removeAll);
  page.append(backToSettings(), panel);
  refresh();
  loadPhoto().then(() => { if (panel.isConnected) refresh(); });
}
