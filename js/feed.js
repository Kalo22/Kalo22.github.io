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

// one story: the headline sits on the photo, or on a plain panel if there is no photo or it fails
function card(i, latest, tag, eager) {
  const art = make("article", "no-pic");
  const media = make("div", "media");
  // for a theme that colours stories by category
  art.dataset.field = i.field;
  if (i.lang) art.lang = i.lang;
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
  const about = [i.source, i.date < latest && "from " + day(i.date)].filter(Boolean).join(" · ");
  if (about) txt.append(make("div", "src", about));
  art.append(media, txt);
  return art;
}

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
  const add = (cards, i, tag) => {
    const art = card(i, latest, tag, !pictures && isHttps(i.image));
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
  }
  for (const g of groups) {
    const list = nav ? g.list.slice(1) : g.list;
    if (!list.length) continue;
    const cards = section(g.key, g.label);
    list.forEach(i => add(cards, i));
  }
  return links;
}
