// Builds the news sections and, when a nav is given, their links. News text is set with textContent only.
// only https addresses become links or photos
const isHttps = u => typeof u === "string" && u.startsWith("https://");

const day = date => new Date(date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" });

// latest is the day shown at the top of the page; an older story says which day it is from
export function renderFeed(items, categories, main, nav, latest) {
  const links = {};
  for (const { key, label, limit } of categories) {
    const list = items.filter(i => i.field === key).slice(0, limit);
    if (!list.length) continue;
    if (nav) {
      const a = document.createElement("a");
      a.href = "#" + key; a.textContent = label; nav.append(a); links[key] = a;
    }
    const sec = document.createElement("section");
    sec.id = key;
    const h2 = document.createElement("h2");
    h2.textContent = label;
    sec.append(h2);
    list.forEach((i, n) => {
      const art = document.createElement("article");
      art.style.transitionDelay = (n * 120) + "ms";
      if (isHttps(i.image)) {
        const pic = document.createElement("div");
        pic.className = "pic";
        const img = document.createElement("img");
        const first = !main.querySelector("img") && !sec.querySelector("img");
        img.alt = ""; img.decoding = "async"; img.referrerPolicy = "no-referrer";
        img.loading = first ? "eager" : "lazy";
        if (first) img.fetchPriority = "high";
        img.src = i.image;
        img.onerror = () => { pic.remove(); art.classList.remove("has-pic"); };
        pic.append(img);
        art.append(pic);
        art.classList.add("has-pic");
      }
      const txt = document.createElement("div");
      txt.className = "txt";
      const h3 = document.createElement("h3");
      const link = document.createElement("a");
      if (isHttps(i.url)) link.href = i.url;
      link.target = "_blank"; link.rel = "noopener";
      link.textContent = i.title;
      h3.append(link);
      const p = document.createElement("p");
      p.textContent = i.summary;
      txt.append(h3, p);
      const about = [i.source, i.date < latest && "from " + day(i.date)].filter(Boolean).join(" · ");
      if (about) {
        const s = document.createElement("div");
        s.className = "src"; s.textContent = about;
        txt.append(s);
      }
      art.append(txt);
      sec.append(art);
    });
    main.append(sec);
  }
  return links;
}
