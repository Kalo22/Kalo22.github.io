// Starts the page: loads the news, shows it and runs the scroll effects.
import { loadNews, loadCategories } from "./store.js";
import { renderFeed } from "./feed.js";

const nav = document.getElementById("nav"), pill = document.getElementById("pill");

function movePill(a) {
  if (!a) return;
  pill.style.width = a.offsetWidth + "px";
  pill.style.transform = "translateX(" + a.offsetLeft + "px)";
  a.scrollIntoView({ inline: "center", block: "nearest" });
}

Promise.all([loadNews(), loadCategories()])
  .then(([{ items }, categories]) => {
    const latest = items.map(i => i.date).sort().pop();
    const dateEl = document.getElementById("date");
    if (!latest) { dateEl.textContent = "No news yet."; return; }
    dateEl.textContent = new Date(latest + "T12:00:00").toLocaleDateString("en-GB",
      { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const main = document.getElementById("news");
    const links = renderFeed(items.filter(i => i.date === latest), categories, main, nav);

    // reveal on scroll
    const reveal = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        e.target.querySelectorAll("article").forEach(a => a.classList.add("in"));
        reveal.unobserve(e.target);
      }
    }), { threshold: 0.08 });
    main.querySelectorAll("section").forEach(s => reveal.observe(s));

    // highlight the section being read
    let current = null;
    const setActive = key => {
      if (key === current || !links[key]) return;
      current = key;
      Object.values(links).forEach(l => l.classList.remove("on"));
      links[key].classList.add("on");
      movePill(links[key]);
    };
    const spy = () => {
      const secs = [...main.querySelectorAll("section")];
      let key = secs[0] && secs[0].id;
      for (const s of secs) if (s.getBoundingClientRect().top < innerHeight * 0.4) key = s.id;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) key = secs[secs.length - 1].id;
      setActive(key);
    };
    addEventListener("scroll", spy, { passive: true });
    addEventListener("resize", () => movePill(links[current]));
    spy();
  })
  .catch(() => { document.getElementById("date").textContent = "Could not load the news."; });

// progress bar and nav glow
const bar = document.getElementById("bar");
addEventListener("scroll", () => {
  const h = document.documentElement;
  bar.style.transform = "scaleX(" + (scrollY / Math.max(1, h.scrollHeight - innerHeight)) + ")";
  nav.classList.toggle("stuck", nav.getBoundingClientRect().top <= 12);
}, { passive: true });
