// The list of themes, and the loading of their stylesheets, run before the first paint: name, icon, tab icon colours, greeting, four avatars and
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
    { key: "retro", name: "Retro glass", greeting: "shine", tab: ["#06275a", "#8ff0ff"],
      icon: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M6.500 9.500c2-4 9-4 11 0c-3-1.500-8-1.500-11 0",
      detail: name => name || "Welcome",
      avatars: [
        ["Orb", back("#06275a"), ["#1797e6", dot(32, 32, 22)], ["#bff2ff", "M17 26c3-17 27-17 30 0c-8-5-22-5-30 0z"], ["s#8ff0ff", "M20 45q12 9 24 0"]],
        ["Music note", back("#2bbcf2"), ["#ffffff", "M24 14l24-5v32a8 7 0 1 1-5-6.500V20l-14 3v24a8 7 0 1 1-5-6.500z"]],
        ["Speech bubble", back("#e6f6ff"), ["#0a5fb0", "M10 14h44v28H32L19 54v-12h-9z"], ["#ffffff", dot(22, 28, 3.500) + dot(32, 28, 3.500) + dot(42, 28, 3.500)]],
        ["Power button", back("#021c38"), ["s#8ff0ff", "M22 18a18 18 0 1 0 20 0M32 10v20"]]
      ] },
    { key: "seventies", name: "70s TV", greeting: "tube", tab: ["#2c1a10", "#e9a825"],
      icon: "M4 8h16v12H4zM8 3l4 5l4-5M7 11h8v6H7zM17.500 11.500v.5M17.500 15v.5",
      detail: name => name || "Your set",
      avatars: [
        ["Television", back("#e9a825"), ["#8b5a2b", "M9 21h46v33H9z"], ["#e6d2a6", "M15 27h27v21H15z"], ["#2c1a10", dot(49, 31, 3) + dot(49, 42, 3)], ["s#2c1a10", "M23 8l9 13l9-13"]],
        ["Record", back("#d1601d"), ["#2c1a10", dot(32, 32, 24)], ["s#8a3208", dot(32, 32, 17)], ["#e9a825", dot(32, 32, 9)], ["#2c1a10", dot(32, 32, 2.500)]],
        ["Flower", back("#7c8a32"), ["#f1e1bd", dot(32, 17, 10) + dot(47, 32, 10) + dot(32, 47, 10) + dot(17, 32, 10)], ["#d1601d", dot(32, 32, 10)]],
        ["Sunglasses", back("#f1e1bd"), ["#8a3208", "M7 27h21v7a10.500 10.500 0 0 1-21 0zM36 27h21v7a10.500 10.500 0 0 1-21 0z"], ["s#2c1a10", "M28 29q4-3 8 0M7 27h21M36 27h21"]]
      ] },
    { key: "intel", name: "Intelligence briefing", greeting: "sweep", tab: ["#0f1b21", "#4fd6c4"],
      icon: "M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0M12 2v6M12 16v6M2 12h6M16 12h6",
      detail: name => name ? "Prepared for " + name : "Your briefing",
      avatars: [
        ["Satellite", back("#16272e"), ["#e4f0f1", "M27 27h10v10H27z"], ["#4fd6c4", "M8 27h15v10H8zM41 27h15v10H41z"], ["s#e4f0f1", "M23 32h4M37 32h4M32 27v-9M25 14q7 8 14 0M32 37v13"]],
        ["Radar", back("#06201d"), ["#1f6f66", "M32 32V10a22 22 0 0 1 19 11z"], ["s#4fd6c4", dot(32, 32, 22) + dot(32, 32, 12) + "M32 32l19-11"], ["#e8b04b", dot(41, 40, 3.5)]],
        ["Compass", back("#4fd6c4"), ["s#06201d", dot(32, 32, 22)], ["#06201d", "M32 14l8 18H24z"], ["#ffffff", "M32 50l-8-18h16z"]],
        ["Globe", back("#e4f0f1"), ["#12515f", dot(32, 32, 22)], ["s#9be8dc", "M32 10c-16 12-16 32 0 44c16-12 16-32 0-44M11 25h42M11 39h42"]]
      ] },
    { key: "notes", name: "Field notes", greeting: "write", tab: ["#c6d0b8", "#1c3327"],
      icon: "M7 3h12v18H7zM4 7h5M4 12h5M4 17h5M12 8h4",
      detail: name => name ? "This notebook belongs to " + name : "My field notes",
      avatars: [
        ["Binoculars", back("#c6d0b8"), ["#1c3327", "M13 22h14v26H13zM37 22h14v26H37zM27 27h10v8H27zM16 14h8v8h-8zM40 14h8v8h-8z"], ["#e4e9d6", dot(20, 42, 4) + dot(44, 42, 4)]],
        ["Fern", back("#f4f6ea"), ["s#1f5c3f", "M20 56q6-24 26-46M24 45q-12 0-15-9q11-1 15 9M25 43q10 4 17-2q-9-7-17 2M29 33q-11-2-12-11q11 1 12 11M31 30q9 4 16-2q-9-6-16 2M36 22q-8-2-8-10q8 2 8 10M38 20q7 2 11-3q-7-4-11 3"]],
        ["Pencil", back("#1f5c3f"), ["#e9d9a0", "M14 40l26-26l10 10l-26 26z"], ["#f4f6ea", "M14 40l10 10l-15 5z"], ["#1c3327", "M11.500 47.500l5 5l-7.500 2.500z"], ["#c9756a", "M40 14l4-4q3-3 6 0l4 4q3 3 0 6l-4 4z"]],
        ["Beetle", back("#e9d9a0"), ["#7a2f22", "M20 30c0-7 24-7 24 0v10c0 20-24 20-24 0z"], ["#1c3327", dot(32, 19, 7)], ["s#1c3327", "M32 26v29M20 33l-9-6M20 41H9M22 49l-9 7M44 33l9-6M44 41h11M42 49l9 7M28 13l-5-6M36 13l5-6"]]
      ] },
    { key: "journal", name: "Scientific journal", greeting: "typeset", tab: ["#ffffff", "#1b4a94"],
      icon: "M12 6c-2-2-5-2.500-9-1v13c4-1.500 7-1 9 1c2-2 5-2.500 9-1V5c-4-1.500-7-1-9 1zM12 6v13",
      detail: name => name ? "Reader\u2019s copy: " + name : "Today\u2019s issue",
      avatars: [
        ["Flask", back("#eef2f8"), ["#7ea6df", "M20 42h24l6 10q2 4-3 4H17q-5 0-3-4z"], ["s#1b4a94", "M26 10v15L14 50q-3 6 4 6h28q7 0 4-6L38 25V10M22 10h20"], ["#1b4a94", dot(33, 34, 2.500) + dot(29, 27, 1.500)]],
        ["Atom", back("#1b4a94"), ["s#ffffff", "M8 32a24 9 0 1 0 48 0a24 9 0 1 0-48 0M20 11.200c4-2.300 12 5.300 18 17s8 22.300 4 24.600s-12-5.300-18-17s-8-22.300-4-24.600M44 11.200c4 2.300 2 12.900-4 24.600s-14 19.300-18 17s-2-12.900 4-24.600s14-19.300 18-17"], ["#ffffff", dot(32, 32, 5)]],
        ["Helix", back("#161a22"), ["s#8fb4ee", "M22 8c0 16 20 16 20 24s-20 8-20 24"], ["s#ffffff", "M42 8c0 16-20 16-20 24s20 8 20 24"], ["s#8fb4ee", "M25 14h14M25 50h14M28 25h8M28 39h8"]],
        ["Telescope", back("#cdd9ee"), ["#1b4a94", "M10 32l34-20l7 12l-34 20z"], ["#161a22", "M44 9l6-3l8 14l-5 3z"], ["s#161a22", "M30 36l-10 21M30 36l10 21M30 36v19"]]
      ] },
    { key: "photojournalism", name: "Photo\u00adjournalism", greeting: "shutter", tab: ["#000000", "#ffffff"],
      icon: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M14.500 3.400L9.500 12M20.800 9.500H11M18.400 18.400L13.500 10M9.500 20.600l5-8.600M3.200 14.500H13M5.600 5.600L10.500 14",
      detail: name => name ? "Edited for " + name : "Today\u2019s assignment",
      avatars: [
        ["Lens", back("#1b1b1b"), ["#ffffff", dot(32, 32, 23)], ["#000000", dot(32, 32, 17)], ["#3a3a3a", dot(32, 32, 9)], ["s#ffffff", "M22 29a11 11 0 0 1 8-8"]],
        ["Film roll", back("#ffffff"), ["#000000", "M14 14h22v40H14zM19 8h12v6H19z"], ["s#000000", "M36 20h18v28H36"], ["#000000", "M40 24h4v4h-4zM47 24h4v4h-4zM40 40h4v4h-4zM47 40h4v4h-4z"]],
        ["Marked frame", back("#000000"), ["#cfcfcf", "M14 18h36v28H14z"], ["#000000", "M14 46l12-15l8 9l6-6l10 12z"], ["s#ff5a47", "M9 33c0-27 48-28 47-2c-1 25-45 27-46 6"]],
        ["Tripod", back("#ff5a47"), ["#000000", "M20 11h24v15H20zM44 15l8-3v13l-8-3z"], ["s#000000", "M32 26v10M32 34L17 56M32 34l15 22M32 34v22"]]
      ] },
    { key: "museum", name: "Museum exhibition", greeting: "spotlight", tab: ["#6b1f24", "#f6f3ec"],
      icon: "M3 9l9-5.500l9 5.500zM6 12v6M10 12v6M14 12v6M18 12v6M3 21h18",
      detail: name => name ? "From the collection of " + name : "Today\u2019s exhibition",
      avatars: [
        ["Column", back("#6b1f24"), ["#f6f3ec", "M17 10h30v6H17zM15 50h34v6H15zM22 18h20v30H22z"], ["s#6b1f24", "M28 20v26M36 20v26"]],
        ["Amphora", back("#d8d3ca"), ["#8a3b22", "M25 9h14v4l-3 3v5c9 4 13 11 10 19c-2 7-7 12-10 14v3h-8v-3c-3-2-8-7-10-14c-3-8 1-15 10-19v-5l-3-3z"], ["s#2b2420", "M27 16c-12 0-13 12-7 14M37 16c12 0 13 12 7 14M21 36h22"]],
        ["Framed picture", back("#f6f3ec"), ["#2b2420", "M9 13h46v38H9z"], ["#fdfcf9", "M14 18h36v28H14z"], ["#6b1f24", "M18 42l10-14l7 9l5-6l6 11z"], ["#c99a2e", dot(41, 25, 3.500)]],
        ["Ticket", back("#2b2420"), ["#e8e3d9", "M9 20h46v8a4 4 0 0 0 0 8v8H9v-8a4 4 0 0 0 0-8z"], ["s#6b1f24", "M21 27h22M21 33h22M21 39h12"]]
      ] },
    { key: "terminal", name: "Terminal", greeting: "type", tab: ["#000000", "#3df27a"],
      icon: "M3 4h18v16H3zM7 9l3 3l-3 3M13 15h4",
      detail: name => (name ? name.toLowerCase().replace(/\s+/g, "-") : "reader") + "@sourcelens:~$",
      avatars: [
        ["Prompt", back("#06170c"), ["s#3df27a", "M14 20l13 12l-13 12M33 46h18"]],
        ["Robot", back("#3df27a"), ["#001a08", "M14 20h36v30H14zM28 10h8v10h-8zM8 30h6v12H8zM50 30h6v12h-6z"], ["#3df27a", "M22 28h7v7h-7zM35 28h7v7h-7zM22 41h20v4H22z"]],
        ["Chip", back("#000000"), ["s#3df27a", "M18 18h28v28H18zM25 8v10M32 8v10M39 8v10M25 46v10M32 46v10M39 46v10M8 25h10M8 32h10M8 39h10M46 25h10M46 32h10M46 39h10"], ["#3df27a", "M26 26h12v12H26z"]],
        ["Braces", back("#0e3b1f"), ["s#b9f5c7", "M25 12q-8 0-8 8v6q0 6-6 6q6 0 6 6v6q0 8 8 8M39 12q8 0 8 8v6q0 6 6 6q-6 0-6 6v6q0 8-8 8"], ["#3df27a", "M29 29h6v6h-6z"]]
      ] },
    { key: "colour", name: "Colour", greeting: "merge", tab: ["#0e0e12", "#ffb3d4"],
      icon: "M7 9a5 5 0 1 0 10 0a5 5 0 1 0-10 0M3 15a5 5 0 1 0 10 0a5 5 0 1 0-10 0M11 15a5 5 0 1 0 10 0a5 5 0 1 0-10 0",
      detail: name => name || "Your colours",
      avatars: [
        ["Three circles", back("#0e0e12"), ["#9fd0ff", dot(32, 23, 14)], ["#ffb3d4", dot(22, 40, 14)], ["#ffd98a", dot(42, 40, 14)]],
        ["Blocks", back("#f6f6f8"), ["#3b6fe0", "M10 10h24v30H10z"], ["#e2557f", "M38 10h16v18H38z"], ["#e99a22", "M38 32h16v22H38z"], ["#1f9d77", "M10 44h24v10H10z"]],
        ["Waves", back("#2a1b4d"), ["s#9fd0ff", "M8 22q12-10 24 0t24 0"], ["s#ffb3d4", "M8 33q12-10 24 0t24 0"], ["s#ffd98a", "M8 44q12-10 24 0t24 0"]],
        ["Facets", back("#ffd98a"), ["#2a1b4d", "M32 8l20 24H32z"], ["#e2557f", "M32 8L12 32h20z"], ["#3b6fe0", "M12 32l20 24V32z"], ["#0e0e12", "M52 32L32 56V32z"]]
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

  // Only the stylesheet of the theme in use is loaded. The others are added when they are needed.
  const loading = {}; // key -> a promise: true once the file is in, false if it could not be loaded
  const address = key => "css/themes/" + key + ".css";
  const sheet = key => document.querySelector(`link[href="${address(key)}"]`);
  const watch = (key, link) => loading[key] = new Promise(resolve => {
    link.addEventListener("load", () => resolve(true));
    link.addEventListener("error", () => {
      link.remove();
      delete loading[key]; // try again next time
      resolve(false);
    });
  });

  window.loadTheme = key => {
    if (loading[key]) return loading[key];
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = address(key);
    const done = watch(key, link);
    // the files keep the order of the list, between base.css and greeting.css
    const next = THEMES.slice(THEMES.indexOf(themeOf(key)) + 1).map(t => sheet(t.key)).find(Boolean);
    (next || document.querySelector('link[href="css/greeting.css"]')).before(link);
    return done;
  };

  // one blade of the small lens, the logo without its ring
  const BLADE = "M29.93 9.17L29.45 9.5L29.2 9.78L28.93 10.3L28.84 10.67L28.84 11.25L28.93 11.62L29.32 12.28L31.43 14.23L34.77 17.12L37.08 19L40.58 21.68L44.22 24.25L47.94 26.68L50.48 28.22L59.42 33.4L59.96 33.61L60.73 33.64L61.45 33.38L62.02 32.87L62.22 32.54L62.4 31.99L63.04 25.4L63.95 19.22L64.85 14.55L66.1 9.16L66.1 8.56L66 8.17L65.72 7.65L65.29 7.23L64.95 7.03L64.28 6.8L61.58 6L58.89 5.38L56.69 4.99L54.45 4.72L52.22 4.55L49.99 4.5L47.76 4.56L45.53 4.72L43.31 4.99L41.11 5.38L38.42 6L36.25 6.63L34.14 7.36L32.06 8.19z";

  const show = theme => {
    const root = document.documentElement;
    root.dataset.theme = theme.key;
    // the browser's own bar takes the theme's background colour
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim();
    // the icon on the browser tab follows the theme
    const [bg, fg] = theme.tab;
    const blades = [0, 60, 120, 180, 240, 300].map(turn => `<path transform="rotate(${turn} 50 50)" d="${BLADE}"/>`).join("");
    const svg = `<svg xmlns="${SVG}" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="${bg}"/>` +
      `<g fill="${fg}" transform="translate(8 8) scale(.84)">${blades}</g></svg>`;
    document.querySelector('link[rel="icon"]').href = "data:image/svg+xml," + encodeURIComponent(svg);
  };

  // the theme changes once its file is in, so the page is never shown without its colours
  let wanted = "";
  window.applyTheme = key => {
    const theme = themeOf(key);
    wanted = theme.key;
    return loadTheme(theme.key).then(ok => { if (ok && wanted === theme.key) show(theme); });
  };

  // The reader's theme is applied here, before the first paint; an unknown value gives Morning.
  // Its link is written while the page is being read, so the first paint waits for the file.
  let saved = "";
  try { saved = JSON.parse(localStorage.getItem("morning-scout-settings")).theme; }
  catch { /* no saved settings */ }
  const first = themeOf(saved).key;
  document.write(`<link rel="stylesheet" href="${address(first)}">`);
  watch(first, sheet(first));
  document.documentElement.dataset.theme = first;
  applyTheme(first);
})();
