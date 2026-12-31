// Builds the news sections and, when a nav is given, their links. News text is set with textContent only.
// only https addresses become links or photos
const isHttps = u => typeof u === "string" && u.startsWith("https://");

const day = date => new Date(date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" });

// how long ago the story is from, counted in days: the data has no time of day
function age(date) {
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date + "T00:00:00")) / 864e5);
  if (Number.isNaN(days)) return "";
  return days <= 0 ? "Today" : days === 1 ? "Yesterday" : days + " days ago";
}

const make = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text) e.textContent = text;
  return e;
};

// hue and strength of "#rrggbb", left on the story for the stylesheets
function tint(art, colour) {
  if (typeof colour !== "string" || !/^#[0-9a-f]{6}$/i.test(colour)) return;
  const [r, g, b] = [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  const hue = !d ? 0 : max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const strength = !d ? 0 : d / (1 - Math.abs(max + min - 1));
  art.style.setProperty("--h", Math.round(hue * 60) % 360);
  art.style.setProperty("--s", Math.round(Math.min(strength, .62) * 100) + "%");
  art.style.setProperty("--s-tint", Math.round(Math.min(strength * 1.6, .88) * 100) + "%");
}

// one story: the headline sits on the photo, or on a plain panel if there is no photo or it fails
function card(i, latest, tag, eager, section) {
  const art = make("article", "no-pic");
  const media = make("div", "media");
  // for a theme that colours stories by category
  art.dataset.field = i.field;
  if (i.lang) art.lang = i.lang;
  // the photo's main colour, for the theme that paints a story in it
  tint(art, i.colour);
  if (isHttps(i.image)) {
    art.className = "has-pic";
    const img = make("img");
    img.alt = ""; img.decoding = "async"; img.referrerPolicy = "no-referrer";
    img.loading = eager ? "eager" : "lazy";
    if (eager) img.fetchPriority = "high";
    img.src = i.image;
    img.onerror = () => { img.remove(); art.classList.replace("has-pic", "no-pic"); };
    media.append(img);
  }
  const meta = make("div", "meta");
  if (tag) meta.append(make("span", "tag", tag));
  // one story at a time has no section headings on screen: the card names its section
  else if (section) meta.append(make("span", "tag only-post", section));
  const old = age(i.date);
  if (old) meta.append(make("span", "age", old));
  const h3 = make("h3");
  const link = make("a", "", i.title);
  if (isHttps(i.url)) link.href = i.url;
  link.target = "_blank"; link.rel = "noopener";
  h3.append(link);
  media.append(meta, h3);
  const txt = make("div", "txt");
  txt.append(make("p", "", i.summary));
  const older = i.date < latest && "from " + day(i.date);
  if (i.source || older) {
    const src = make("div", "src"), line = make("span");
    if (i.source) {
      // the source's name opens the story too
      const from = make(isHttps(i.url) ? "a" : "span", "", i.source);
      if (isHttps(i.url)) { from.href = i.url; from.target = "_blank"; from.rel = "noopener"; }
      line.append(from);
    }
    if (older) line.append((i.source ? " · " : "") + older);
    src.append(line);
    txt.append(src);
  }
  art.append(media, txt);
  // a tap anywhere else on the card opens the story too; the keyboard and screen readers have the headline's link
  if (isHttps(i.url)) {
    const cover = make("a", "cover");
    cover.href = i.url; cover.target = "_blank"; cover.rel = "noopener";
    cover.tabIndex = -1;
    cover.setAttribute("aria-hidden", "true");
    txt.append(cover);
  }
  return art;
}

// The big-screen layout (css/base.css): each card gets a size, in blocks that always fill whole rows,
// so that no section has a hole whatever the number of stories. Cards stay in reading order.
const BLOCKS = {
  full: ["s-full"],
  pair: ["s-wide", "s-side"],
  lead: ["s-lead", "s-md", "s-md"],
  // the same, mirrored: two stacked on the left, the large one on the right
  mirror: ["s-md s-left", "s-md s-left", "s-lead s-right"],
  row: ["s-sm", "s-sm", "s-sm", "s-sm"]
};

// hasPic says whether the story at a position has a photo: without one, a large card would be mostly empty
export function sizes(count, hasPic = () => true) {
  const out = [], turn = ["lead", "row", "pair", "mirror"];
  let next = 0, leads = 0;
  for (let left = count; left > 0;) {
    let name = turn[next++ % turn.length];
    // never leave one story over for a row of its own
    if (left <= 3) name = ["full", "pair", "lead"][left - 1];
    else if (BLOCKS[name].length > left || left - BLOCKS[name].length === 1) name = left === 4 ? "row" : "pair";
    // large stories take turns on the left and on the right
    if (name === "lead" || name === "mirror") {
      name = leads % 2 ? "mirror" : "lead";
      if (hasPic(out.length + BLOCKS[name].findIndex(s => s.startsWith("s-lead")))) leads++;
      else name = left === 3 ? "full" : "pair";
    }
    out.push(...BLOCKS[name]);
    left -= BLOCKS[name].length;
  }
  return out;
}

const arrange = cards => sizes(cards.children.length, n => cards.children[n].classList.contains("has-pic"))
  .forEach((size, n) => cards.children[n].classList.add(...size.split(" ")));

// latest is the day shown at the top of the page; an older story says which day it is from.
// With a nav (the feed), the first story of each category goes to "Top stories" and the rest to its section.
export function renderFeed(items, categories, main, nav, latest) {
  const links = {};
  const groups = categories.map(c => ({ ...c, list: items.filter(i => i.field === c.key).slice(0, c.limit) }))
    .filter(g => g.list.length);
  if (!groups.length) return links;

  let pictures = 0;
  const section = (id, heading) => {
    const sec = make("section");
    sec.id = id;
    const cards = make("div", "cards");
    sec.append(make("h2", "", heading), cards);
    main.append(sec);
    return cards;
  };
  const add = (cards, i, tag, name) => {
    const art = card(i, latest, tag, !pictures && isHttps(i.image), name);
    if (isHttps(i.image)) pictures++;
    art.style.transitionDelay = (Math.min(cards.children.length, 5) * 120) + "ms";
    cards.append(art);
    return art;
  };
  const chip = (key, label, href) => {
    const a = make("a", "", label);
    a.href = href;
    nav.append(a);
    links[key] = a;
  };

  if (nav) {
    const top = section("top", "Top stories");
    chip("top", "Top", "#top");
    for (const g of groups) {
      const art = add(top, g.list[0], g.label);
      // a category with one story has no section of its own: its chip opens the category page
      if (g.list.length === 1) art.id = g.key;
      chip(g.key, g.label, g.list.length > 1 ? "#" + g.key : "#/c/" + g.key);
    }
    arrange(top);
  }
  for (const g of groups) {
    const list = nav ? g.list.slice(1) : g.list;
    if (!list.length) continue;
    const cards = section(g.key, g.label);
    list.forEach(i => add(cards, i, "", g.label));
    arrange(cards);
  }
  return links;
}
