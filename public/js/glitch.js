"use strict";

/* Full-screen glitch: the name intro on the home page, and the change between pages.
   Loaded in the head without defer, so the cover is there before the page first shows. */
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const GLYPHS = ".:-/+=*x#%@";
  const FRAME_MS = 33;
  const COVER_MS = 480;
  const OPEN_MS = 700;
  const BUILD_MS = 900; // the logo and name assemble
  const HOLD_MS = 1500; // then stay on screen
  const LOAD_LIMIT_MS = 2000; // longest wait for the logo and font
  const CELL = 30; // block size of the cover, in CSS pixels
  const NAME_CELL = 9; // block size of the logo and name
  const NOISE = 0.08;
  const SCRAMBLE = 0.12;
  const PIXELS = 0.1;
  const VIOLETS = ["#7163F1", "#4D3DD9", "#241B4B"];

  const html = document.documentElement;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const banner = document.createElement("canvas"); // the finished logo and name
  let cells = [];
  let nameCells = [];
  let scale = 1;
  let skipped = false;
  let leaving = false;
  canvas.className = "glitch";
  canvas.setAttribute("aria-hidden", "true");

  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  function animate(ms, draw, canSkip = false) {
    return new Promise((done) => {
      const start = performance.now();
      let last = 0;
      const tick = (now) => {
        const progress = canSkip && skipped ? 1 : Math.min(1, Math.max(0, (now - start) / ms));
        if (progress === 1 || now - last >= FRAME_MS) {
          last = now;
          draw(progress);
        }
        if (progress < 1) requestAnimationFrame(tick);
        else done();
      };
      requestAnimationFrame(tick);
    });
  }

  function drawGlyph(x, y, size) {
    ctx.fillStyle = "#241B4B";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = pick(["#FFFFFF", "#9188EC"]);
    ctx.font = `600 ${size * 0.8}px "JetBrains Mono", monospace`;
    ctx.fillText(pick(GLYPHS), x + size * 0.25, y + size * 0.05);
  }

  /* Size the cover to the window and measure each block from the center */
  function setUp() {
    scale = Math.min(devicePixelRatio, 2);
    canvas.width = banner.width = Math.round(innerWidth * scale);
    canvas.height = banner.height = Math.round(innerHeight * scale);
    ctx.textBaseline = "top";
    const size = Math.round(CELL * scale);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const columns = Math.ceil(canvas.width / size);
    cells = Array.from({ length: columns * Math.ceil(canvas.height / size) }, (_, i) => {
      const x = (i % columns) * size;
      const y = Math.floor(i / columns) * size;
      const distance = Math.hypot(x + size / 2 - centerX, y + size / 2 - centerY) / Math.hypot(centerX, centerY);
      return { x, y, size, at: distance + (Math.random() - 0.5) * 2 * NOISE };
    });
    html.append(canvas);
  }

  function drawBlack() {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  /* Closing runs from the edges inward, opening from the center outward.
     Each block passes through scrambled code and flat violet on its way to black, or back again. */
  function drawCover(progress, opening) {
    const band = SCRAMBLE + PIXELS;
    const reach = progress * (1 + 2 * NOISE + band) - NOISE - (opening ? band : 0);
    drawBlack();
    ctx.drawImage(banner, 0, 0);
    for (const { x, y, size, at } of cells) {
      const age = opening ? at - reach : reach - (1 - at);
      if (age <= 0) ctx.clearRect(x, y, size, size);
      else if (age < SCRAMBLE) drawGlyph(x, y, size);
      else if (age < band) {
        ctx.fillStyle = pick(VIOLETS);
        ctx.fillRect(x, y, size, size);
      }
    }
  }

  async function open() {
    html.classList.remove("is-covered");
    await animate(OPEN_MS, (progress) => drawCover(progress, true));
    canvas.remove();
  }

  function drawBanner(logo) {
    const pen = banner.getContext("2d", { willReadFrequently: true });
    const nameSize = Math.min(innerWidth * 0.09, 92) * scale;
    const logoSize = nameSize * 1.9;
    const top = (canvas.height - logoSize - nameSize * 1.7) / 2;
    if (logo.naturalWidth) pen.drawImage(logo, (canvas.width - logoSize) / 2, top, logoSize, logoSize);
    pen.font = `800 ${nameSize}px "Mona Sans", system-ui, sans-serif`;
    pen.textBaseline = "top";
    const firstName = "Pierre ";
    const left = (canvas.width - pen.measureText(`${firstName}Avestruz`).width) / 2;
    const nameTop = top + logoSize + nameSize * 0.5;
    pen.fillStyle = "#FFFFFF";
    pen.fillText(firstName, left, nameTop);
    pen.fillStyle = "#7163F1";
    pen.fillText("Avestruz", left + pen.measureText(firstName).width, nameTop);

    const size = Math.round(NAME_CELL * scale);
    const pixels = pen.getImageData(0, 0, canvas.width, canvas.height).data;
    nameCells = [];
    for (let y = 0; y < canvas.height; y += size) {
      for (let x = 0; x < canvas.width; x += size) {
        const color = inkIn(pixels, x, y, size);
        if (color) nameCells.push({ x, y, size, color, at: (x / canvas.width) * 0.45 + Math.random() * 0.3 });
      }
    }
  }

  /* The first solid color inside a block, or nothing when the block is empty */
  function inkIn(pixels, left, top, size) {
    for (let y = top; y < Math.min(top + size, canvas.height); y += 2) {
      for (let x = left; x < Math.min(left + size, canvas.width); x += 2) {
        const i = (y * canvas.width + x) * 4;
        if (pixels[i + 3] > 128) return `rgb(${pixels[i]} ${pixels[i + 1]} ${pixels[i + 2]})`;
      }
    }
    return null;
  }

  function drawBuild(progress) {
    drawBlack();
    for (const { x, y, size, color, at } of nameCells) {
      const age = progress - at;
      if (age <= 0) continue;
      if (age < SCRAMBLE) drawGlyph(x, y, size);
      else if (age < SCRAMBLE + PIXELS) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, size, size);
      } else ctx.drawImage(banner, x, y, size, size, x, y, size, size);
    }
  }

  /* The finished name, with a few blocks flickering and now and then a slice slipping sideways */
  function drawHold() {
    drawBlack();
    ctx.drawImage(banner, 0, 0);
    for (let i = 0; i < 5; i++) {
      const { x, y, size } = pick(nameCells);
      drawGlyph(x, y, size);
    }
    if (Math.random() > 0.15) return;
    const height = Math.round(14 * scale);
    const { y } = pick(nameCells);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, y, canvas.width, height);
    ctx.drawImage(banner, 0, y, canvas.width, height, (Math.random() - 0.5) * 50 * scale, y, canvas.width, height);
  }

  async function intro() {
    const logo = new Image();
    logo.src = "/public/img/logo.webp";
    const skip = () => (skipped = true);
    addEventListener("keydown", skip, { once: true });
    addEventListener("pointerdown", skip, { once: true });
    try {
      await Promise.race([Promise.all([logo.decode(), document.fonts.load('800 40px "Mona Sans"')]), wait(LOAD_LIMIT_MS)]);
      drawBanner(logo);
      await animate(BUILD_MS, drawBuild, true);
      await animate(HOLD_MS, drawHold, true);
    } catch (error) {
      console.error("Intro:", error);
    }
    open();
  }

  /* Leaving: cover the page, then follow the link */
  document.addEventListener("click", async (event) => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const isOtherPage = link.origin === location.origin && link.pathname !== location.pathname && /(\/|\.html)$/.test(link.pathname);
    if (!isOtherPage || link.target) return;
    event.preventDefault();
    if (leaving) return;
    leaving = true;
    setUp();
    await animate(COVER_MS, (progress) => drawCover(progress, false));
    location.href = link.href;
  });

  /* The browser's back button can bring back a page exactly as it was left: covered */
  addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    leaving = false;
    setUp();
    drawBlack();
    open();
  });

  const arrival = performance.getEntriesByType("navigation")[0]?.type;
  const fromThisSite = arrival === "back_forward" || (arrival === "navigate" && document.referrer.startsWith(`${location.origin}/`));
  const isHome = !location.pathname.startsWith("/work/");
  if (!fromThisSite && !isHome) return;
  html.classList.add("is-covered");
  setUp();
  drawBlack();
  if (fromThisSite) open();
  else intro();
})();
