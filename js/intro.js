// The opening animation, once per opening of the app: after the greeting the lens opens a little in the centre,
// flies to its place at the top left, and the category bar unrolls. A tap or a key skips the part being shown.
(() => {
  try {
    if (sessionStorage.getItem("morning-scout-intro")) return;
    sessionStorage.setItem("morning-scout-intro", "1");
  } catch { /* cannot remember: play */ }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const root = document.documentElement, logo = document.getElementById("logo"), art = logo.querySelector("svg"),
        nav = document.getElementById("nav");
  const cover = document.createElement("div");
  cover.id = "intro";
  cover.setAttribute("aria-hidden", "true");
  let stage = "wait", timer = 0, backup = 0, flight = null;

  // the bar unrolls when it first has something to show, which on first use is after the categories are picked
  const unroll = () => {
    if (stage !== "over" || nav.hidden || !nav.querySelector("a")) return;
    root.classList.replace("nav-wait", "nav-unroll");
    // afterwards the bar gets its shadow back, and does not unroll again each time it reappears
    nav.addEventListener("animationend", () => root.classList.remove("nav-unroll"), { once: true });
    removeEventListener("viewchange", unroll);
  };

  const finish = () => {
    if (stage === "over") return;
    stage = "over";
    clearTimeout(timer);
    clearTimeout(backup);
    flight?.cancel();
    logo.style.transform = logo.style.transformOrigin = "";
    cover.remove();
    root.classList.remove("intro", "lens-open");
    removeEventListener("keydown", skip, true);
    removeEventListener("resize", finish);
    unroll();
    // a release reload that waited can run now
    dispatchEvent(new Event("viewchange"));
  };

  const fly = () => {
    if (stage !== "open") return;
    stage = "fly";
    clearTimeout(timer);
    root.classList.remove("lens-open");
    cover.classList.add("leaving");
    // a page that opens scrolled down on a phone has its logo out of sight: it fades away at the corner
    const gone = scrollY > 40 && !matchMedia("(min-width: 960px)").matches;
    flight = logo.animate([{ transform: logo.style.transform, opacity: 1 }, { transform: "none", opacity: gone ? 0 : 1 }],
      { duration: 600, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" });
    flight.onfinish = finish;
  };

  const open = () => {
    if (stage !== "wait" || document.getElementById("greeting")) return;
    stage = "open";
    removeEventListener("greeted", open);
    // the logo stays where it belongs and is carried to the centre by a transform
    const box = logo.getBoundingClientRect(), mark = art.getBoundingClientRect();
    const x = mark.left + mark.width / 2, y = mark.top + mark.height / 2;
    const scale = Math.min(200, innerWidth * .5, innerHeight * .4) / mark.width;
    logo.style.transformOrigin = (x - box.left) + "px " + (y - box.top) + "px";
    logo.style.transform = `translate(${innerWidth / 2 - x}px, ${innerHeight / 2 - y}px) scale(${scale})`;
    addEventListener("keydown", skip, true);
    addEventListener("resize", finish);
    // a short look at the closed lens, then it opens
    timer = setTimeout(() => {
      root.classList.add("lens-open");
      timer = setTimeout(fly, 600);
    }, 100);
    // whatever happens, the cover does not stay
    backup = setTimeout(finish, 2500);
  };

  // the key only skips: it must not also press what is underneath
  function skip(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === "Enter" || e.key === " ") addEventListener("keyup", up => up.preventDefault(), { once: true });
    if (e.repeat) return;
    if (stage === "open") fly();
    else finish();
  }

  cover.addEventListener("click", () => stage === "open" ? fly() : finish());
  cover.addEventListener("wheel", e => e.preventDefault(), { passive: false });
  root.classList.add("intro", "nav-wait");
  document.body.append(cover);
  addEventListener("viewchange", unroll);
  addEventListener("greeted", open);
  open();
})();
