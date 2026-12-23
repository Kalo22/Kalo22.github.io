// The list of themes, loaded before the first paint: name, icon, tab icon colours, greeting, four avatars and
// detail, the personal line under the date. It gets the reader's name, which may be empty.
// All drawings are lists of paths. A colour that starts with "s" is drawn as a line, any other is filled.
(() => {
  const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  const back = colour => [colour, "M0 0h64v64H0z"];

  window.THEMES = [
    { key: "morning", name: "Morning", greeting: "sunrise", tab: ["#0d0a08", "#ff9a2e"],
      icon: "M3 18h18M7 18a5 5 0 0 1 10 0M12 6v3M4.5 10.5l2 2M19.5 10.5l-2 2",
      detail: () => "",
      avatars: [
        ["Sunrise", back("#3a1c0a"), ["#ffb347", "M14 44a18 18 0 0 1 36 0z"], ["s#ff7a1a", "M32 12v8M11 24l6 6M53 24l-6 6M8 45h48M18 53h28"]],
        ["Coffee", back("#ff8c2b"), ["#fff1e3", "M16 28h28v14a12 12 0 0 1-12 12h-4a12 12 0 0 1-12-12z"], ["s#fff1e3", "M44 32h3a6 6 0 0 1 0 12h-4"], ["s#3a1c0a", "M24 10c-4 5 4 7 0 12M36 10c-4 5 4 7 0 12"]],
        ["Swallow", back("#ffd29a"), ["#3a1c0a", "M6 20c12 0 20 5 24 12c5-10 14-16 28-18c-8 7-13 13-15 21c-1 6-5 10-11 10l-10 11l2-13c-7-4-9-13-18-23z"]],
        ["Mountain", back("#231a12"), ["#ff7a1a", dot(44, 20, 9)], ["#ffb347", "M4 52l20-28l20 28z"], ["#c2410c", "M24 52l18-22l20 22z"]]
      ] },
    { key: "newspaper", name: "Newspaper", greeting: "unfold", tab: ["#f1ecdf", "#17140f"],
      icon: "M4 5h16v14H4zM7 9h10M7 12.5h4M7 15.5h4M14 12.5h3v3h-3z",
      detail: name => name ? name + "\u2019s edition" : "Your edition",
      avatars: [
        ["Pen nib", back("#ebe5d5"), ["#17140f", "M32 56L18 30l8-20h12l8 20z"], ["s#ebe5d5", "M32 56V34"], ["#ebe5d5", dot(32, 31, 4)]],
        ["Spectacles", back("#d9d0b9"), ["s#17140f", dot(19, 34, 10) + dot(45, 34, 10) + "M29 32q3-3 6 0M9 32l-4-6M55 32l4-6"]],
        ["Typewriter key", back("#17140f"), ["#f8f5ec", dot(32, 32, 21)], ["s#17140f", dot(32, 32, 16)], ["s#6e1a12", "M24 41l8-19l8 19M27 35h10"]],
        ["Flat cap", back("#f8f5ec"), ["#6e1a12", "M9 39c0-14 11-21 24-21s20 8 21 17l6 6c-6 3-12 3-18 1c-8 3-22 2-33-3z"], ["s#f8f5ec", "M14 37c12 4 27 4 39 0"]]
      ] },
    { key: "broadcast", name: "News broadcast", greeting: "bar", tab: ["#06122a", "#ffd23f"],
      icon: "M12 13v8M9 21h6M9 14a4.5 4.5 0 0 1 0-6.5M15 7.500a4.500 4.500 0 0 1 0 6.500M6 17a9 9 0 0 1 0-12.500M18 4.500a9 9 0 0 1 0 12.500M11 11h2",
      detail: name => name || "Your morning programme",
      avatars: [
        ["Microphone", back("#15306a"), ["#ffffff", "M24 17a8 8 0 0 1 16 0v13a8 8 0 0 1-16 0z"], ["s#ffd23f", "M18 29a14 14 0 0 0 28 0M32 43v11M23 54h18"]],
        ["Camera", back("#d0122f"), ["#ffffff", "M9 22h32v24H9zM41 30l15-9v26l-15-9z"], ["#06122a", dot(19, 34, 5)], ["#d0122f", dot(34, 28, 2.5)]],
        ["Dish", back("#06122a"), ["#ffffff", "M14 18c-6 14 2 29 17 31c6 1 11-1 15-4z"], ["s#ffd23f", "M30 33l12-12M40 10a14 14 0 0 1 14 14M25 49l-6 9h18l-4-9"]],
        ["Headphones", back("#ffd23f"), ["s#06122a", "M14 38v-6a18 18 0 0 1 36 0v6"], ["#06122a", "M10 36h11v17H15a5 5 0 0 1-5-5zM43 36h11v12a5 5 0 0 1-5 5h-6z"]]
      ] },
    { key: "minimal", name: "Minimal", greeting: "fade", tab: ["#ffffff", "#111111"],
      icon: "M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0",
      detail: () => "",
      avatars: [
        ["Circle", back("#111111"), ["#ffffff", dot(32, 32, 16)]],
        ["Square", back("#e8e8e8"), ["#111111", "M18 18h28v28H18z"]],
        ["Triangle", back("#111111"), ["s#ffffff", "M32 16l18 31H14z"]],
        ["Half circle", back("#f4f4f4"), ["#111111", "M32 14a18 18 0 0 1 0 36z"], ["s#111111", dot(32, 32, 18)]]
      ] },
    { key: "y2k", name: "2000s website", greeting: "strips", tab: ["#000080", "#ffe14d"],
      icon: "M3 5h18v14H3zM3 9h18M6 7h.5M9 7h.5M7 13h10M7 16h6",
      detail: name => name ? "Welcome back, " + name + "!" : "Welcome back!",
      avatars: [
        ["Pixel face", back("#14288a"), ["#fff36b", "M20 8h24v4h8v8h4v24h-4v8h-8v4H20v-4h-8v-8H8V20h4v-8h8z"], ["#14104a", "M22 22h6v8h-6zM36 22h6v8h-6zM20 38h4v4h16v-4h4v6h-4v4H24v-4h-4z"]],
        ["Floppy disk", back("#5ff2ff"), ["#14104a", "M11 11h37l5 5v37H11z"], ["#c6d0ea", "M20 11h22v15H20zM17 33h30v20H17z"], ["#14104a", "M34 14h5v9h-5zM22 38h20v3H22zM22 45h20v3H22z"]],
        ["Computer", back("#04104a"), ["#c6d0ea", "M11 10h42v33H11zM25 43h14l3 8H22zM16 51h32v4H16z"], ["#0a1a66", "M16 15h32v23H16z"], ["s#5ff2ff", "M21 22l5 4l-5 4M29 31h9"]],
        ["Pointer", back("#ffc400"), ["#ffffff", "M20 9l27 27H35l8 17l-8 4l-8-18l-7 8z"], ["s#14104a", "M20 9l27 27H35l8 17l-8 4l-8-18l-7 8z"]]
      ] },
    { key: "aero", name: "Glass", greeting: "blur", tab: ["#dcebfa", "#1d4ed8"],
      icon: "M4 9h11v11H4zM9 9V4h11v11h-5M7 13l3-1",
      detail: name => name || "Your morning",
      avatars: [
        ["Bubbles", back("#0a78ba"), ["#bfe8ff", dot(27, 37, 18)], ["#ffffff", dot(46, 17, 8)], ["s#ffffff", "M15 34a13 13 0 0 1 11-11"]],
        ["Fish", back("#bfe8ff"), ["#00679f", "M8 32c9-16 28-18 38-4l12-10v28l-12-10c-10 14-29 12-38-4z"], ["#ffffff", dot(20, 29, 3)]],
        ["Leaf", back("#eefbe6"), ["#3f9a2a", "M12 52c-3-25 13-41 42-41c0 28-16 44-42 41z"], ["s#eefbe6", "M12 52c9-14 18-23 31-30"]],
        ["Water drop", back("#d8f0ff"), ["#0a78ba", "M32 8c9 13 17 22 17 31a17 17 0 0 1-34 0c0-9 8-18 17-31z"], ["s#ffffff", "M23 39a10 10 0 0 0 7 10"]]
      ] },
    { key: "seventies", name: "70s TV", greeting: "tube", tab: ["#2c1a10", "#e9a825"],
      icon: "M4 8h16v12H4zM8 3l4 5l4-5M7 11h8v6H7zM17.500 11.500v.5M17.500 15v.5",
      detail: name => name || "Your set",
      avatars: [
        ["Television", back("#e9a825"), ["#8b5a2b", "M9 21h46v33H9z"], ["#e6d2a6", "M15 27h27v21H15z"], ["#2c1a10", dot(49, 31, 3) + dot(49, 42, 3)], ["s#2c1a10", "M23 8l9 13l9-13"]],
        ["Record", back("#d1601d"), ["#2c1a10", dot(32, 32, 24)], ["s#8a3208", dot(32, 32, 17)], ["#e9a825", dot(32, 32, 9)], ["#2c1a10", dot(32, 32, 2.500)]],
        ["Flower", back("#7c8a32"), ["#f1e1bd", dot(32, 17, 10) + dot(47, 32, 10) + dot(32, 47, 10) + dot(17, 32, 10)], ["#d1601d", dot(32, 32, 10)]],
        ["Sunglasses", back("#f1e1bd"), ["#8a3208", "M7 27h21v7a10.500 10.500 0 0 1-21 0zM36 27h21v7a10.500 10.500 0 0 1-21 0z"], ["s#2c1a10", "M28 29q4-3 8 0M7 27h21M36 27h21"]]
      ] }
  ];

  window.themeOf = key => THEMES.find(t => t.key === key) || THEMES[0];

  const SVG = "http://www.w3.org/2000/svg";
  // shapes is a list of [colour, path]
  window.drawing = (shapes, size, width) => {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("aria-hidden", "true");
    for (const [colour, d] of shapes) {
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", d);
      const line = colour.startsWith("s");
      path.setAttribute("fill", line ? "none" : colour);
      if (line) {
        path.setAttribute("stroke", colour.slice(1));
        path.setAttribute("stroke-width", width);
        path.setAttribute("stroke-linecap", "round");
        path.setAttribute("stroke-linejoin", "round");
      }
      svg.append(path);
    }
    return svg;
  };
  window.themeIcon = key => drawing([["scurrentColor", themeOf(key).icon]], 24, 1.8);

  // the width of the longest part of the name, counted in letters, so that a theme with wide type can make it
  // smaller. A part ends at a space or after a hyphen; wide letters count as one and a half.
  window.sizeName = name => document.documentElement.style.setProperty("--word",
    Math.max(1, ...(name.match(/[^\s-]*-|[^\s-]+/g) || [])
      .map(part => part.length + .5 * (part.match(/[mwMWжмфшщюЖМФШЩЮ]/g) || []).length)));

  window.applyTheme = key => {
    const root = document.documentElement, theme = themeOf(key);
    root.dataset.theme = theme.key;
    // where the sun is between 6:00 and 20:00, for the themes that draw it: across (0 to 1) and height (0 to 1)
    const now = new Date(), day = (now.getHours() + now.getMinutes() / 60 - 6) / 14;
    root.style.setProperty("--sun-x", Math.min(1, Math.max(0, day)).toFixed(3));
    root.style.setProperty("--sun-up", Math.max(0, Math.sin(Math.PI * day)).toFixed(3));
    // the browser's own bar takes the theme's background colour
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim();
    // the icon on the browser tab follows the theme
    const [bg, fg] = theme.tab;
    const svg = `<svg xmlns="${SVG}" viewBox="0 0 24 24"><rect width="24" height="24" rx="5" fill="${bg}"/>` +
      `<path d="${theme.icon}" fill="none" stroke="${fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    document.querySelector('link[rel="icon"]').href = "data:image/svg+xml," + encodeURIComponent(svg);
  };

  // the reader's theme is applied here, before the first paint; an unknown value gives Morning
  try { applyTheme(JSON.parse(localStorage.getItem("morning-scout-settings")).theme); }
  catch { applyTheme("morning"); }
})();
