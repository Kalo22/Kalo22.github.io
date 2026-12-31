// "Good morning, name" when the app is opened. The page loads behind it.
// It runs before the rest of the page and reads the saved settings itself.
window.hello = name => {
  const hour = new Date().getHours();
  const words = hour >= 5 && hour < 12 ? "Good morning" : hour >= 12 && hour < 18 ? "Good afternoon" : "Good evening";
  return name ? words + ", " + name : words;
};
window.greet = () => {
  if (document.getElementById("greeting")) return;
  let s = null;
  try { s = JSON.parse(localStorage.getItem("morning-scout-settings")); } catch { /* no saved settings */ }
  const box = document.createElement("div");
  // the timer is set first, so the greeting is removed whatever happens next
  const done = () => {
    clearTimeout(timer);
    box.remove();
    removeEventListener("keydown", skip);
    // a release reload that waited for the greeting can run now
    dispatchEvent(new Event("viewchange"));
  };
  // Enter and Space only skip: they must not also press the button underneath, which would bring it back
  const skip = e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      addEventListener("keyup", up => up.preventDefault(), { once: true });
    }
    done();
  };
  let timer = setTimeout(done, 2400);
  box.id = "greeting";
  box.className = "g-wait";
  box.dataset.type = themeOf(document.documentElement.dataset.theme).greeting;
  const name = typeof s?.name === "string" ? s.name.trim().slice(0, 40) : "";
  sizeName(name);
  const card = document.createElement("div");
  card.className = "g-card";
  const art = document.createElement("span");
  art.className = "g-art";
  const line = document.createElement("p");
  line.className = "g-hello";
  line.textContent = hello(name);
  const date = document.createElement("p");
  date.className = "g-date";
  date.textContent = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  // the three circles of the Colour theme
  if (box.dataset.type === "merge") art.append(...[1, 2, 3].map(() => document.createElement("i")));
  // handwriting and typing arrive letter by letter, all within about a second
  if (box.dataset.type === "write" || box.dataset.type === "type") {
    const text = line.textContent;
    const letters = Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(text), s => s.segment) : Array.from(text);
    line.style.setProperty("--step", Math.min(55, 1000 / letters.length).toFixed(1) + "ms");
    // screen readers get the whole sentence; the single letters are for the eyes only
    const whole = document.createElement("span");
    whole.className = "sr";
    whole.textContent = text;
    const shown = document.createElement("span");
    shown.setAttribute("aria-hidden", "true");
    letters.forEach((letter, i) => {
      if (letter === " ") return shown.append(letter);
      const span = document.createElement("span");
      span.className = "g-ch";
      span.style.setProperty("--i", i);
      span.textContent = letter;
      shown.append(span);
    });
    line.replaceChildren(whole, shown);
  }
  card.append(art, line, date);
  box.append(card);
  box.addEventListener("click", done);
  addEventListener("keydown", skip);
  document.body.prepend(box);
  // The movement starts once the font has arrived (or after a quarter of a second), so that the words
  // do not change shape half way, and on a fresh frame, so that the first part is not skipped.
  const start = () => {
    if (!box.classList.contains("g-wait") || !box.isConnected) return;
    clearTimeout(timer);
    timer = setTimeout(done, 1800);
    box.classList.remove("g-wait");
  };
  // the second frame comes after the screen is drawn; the timer covers a browser that is not drawing frames
  const begin = () => {
    requestAnimationFrame(() => requestAnimationFrame(start));
    setTimeout(start, 100);
  };
  box.offsetHeight; // lays the words out, which asks for their font
  document.fonts?.ready.then(begin);
  setTimeout(begin, 250);
};

// once per opening: a reload, for example after a new release, does not repeat it
(() => {
  try {
    if (JSON.parse(localStorage.getItem("morning-scout-settings"))?.greet === false) return;
  } catch { /* no saved settings */ }
  try {
    if (sessionStorage.getItem("morning-scout-greeted")) return;
    sessionStorage.setItem("morning-scout-greeted", "1");
  } catch { /* cannot remember: greet */ }
  greet();
})();
