"use strict";

const root = document.documentElement;
root.classList.add("js");

/* Reveal sections once as they scroll into view */
const revealer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      revealer.unobserve(entry.target);
    }
  },
  { rootMargin: "0px 0px -10% 0px" }
);
document.querySelectorAll(".reveal").forEach((el) => revealer.observe(el));

/* Mark the current section in the navigation */
const navLinks = [...document.querySelectorAll(".bar nav a, .talk")];
const spy = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const link = navLinks.find((a) => a.hash === `#${entry.target.id}`);
      if (!link) continue;
      if (entry.isIntersecting) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  },
  { rootMargin: "-50% 0px -50% 0px" }
);
document.querySelectorAll("main > section").forEach((section) => spy.observe(section));

/* Repeat the tags so the moving row stays full on very wide screens */
const TAG_COPIES = 5;
const track = document.querySelector(".track");
const tagSet = track.firstElementChild;
track.append(...Array.from({ length: TAG_COPIES - 1 }, () => tagSet.cloneNode(true)));

/* Mockups fade through their screens: on hover or focus, or while in view on touch screens */
const SCREEN_MS = 1900;
const FIRST_SCREEN_MS = 500;
function setUpMockup(card) {
  const screens = [...card.querySelectorAll(".reel img")];
  let timer = 0;
  let current = 0;
  const show = (index) => {
    current = index;
    screens.forEach((screen, i) => screen.classList.toggle("is-on", i === index));
  };
  const next = () => {
    show((current + 1) % screens.length);
    timer = setTimeout(next, SCREEN_MS);
  };
  const start = () => {
    clearTimeout(timer);
    screens.forEach((screen) => (screen.loading = "eager"));
    timer = setTimeout(next, FIRST_SCREEN_MS);
  };
  const stop = () => {
    clearTimeout(timer);
    show(0);
  };
  if (screens.length < 2) return;
  if (matchMedia("(hover: none)").matches) {
    new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()), { threshold: 0.8 }).observe(card.querySelector(".shot"));
    return;
  }
  card.addEventListener("mouseenter", start);
  card.addEventListener("mouseleave", stop);
  card.addEventListener("focusin", (event) => event.target.matches(":focus-visible") && start());
  card.addEventListener("focusout", stop);
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll(".card").forEach(setUpMockup);

/* Line numbers down the side, like a code editor */
const LINE_HEIGHT = 24;
const gutter = document.querySelector(".gutter");
new ResizeObserver(() => {
  const count = Math.floor(document.body.offsetHeight / LINE_HEIGHT) - 3;
  gutter.textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
}).observe(document.body);

/* Portrait drawn in characters. A pixelated patch of the real photo follows the mouse, or a finger on phones. */
const GLYPHS = ".:-/+=*x#%@";
const COLUMNS = 88;
const CELL_RATIO = 1.45;
const FRAME_MS = 33;
const INTRO_MS = 1400;
const BLOCKS = 44; // pixel blocks across the portrait
const STILL_LENS = { x: 0.51, y: 0.37, reach: 0.39 }; // the face, for visitors who prefer less motion
const EDGE_NOISE = 0.09; // how ragged the pixel edge is
const SCRAMBLE = 0.05; // width of the scrambled ring at the edge
const PIXELS = 0.07; // width of the flat color ring behind it
const LENS_REACH = 0.42; // size of the patch
const LENS_EASE = 0.18; // how closely the patch follows the mouse
const BORDER = 0.1; // how far the glitch reaches in from the picture's border
const BORDER_CHANGE = 0.07; // chance that a border block changes in each frame
const TOUCH_HOLD_MS = 1500; // how long the patch stays after a tap
const canvas = document.querySelector(".portrait canvas");
const ctx = canvas.getContext("2d");
const photo = new Image();
const lessMotion = matchMedia("(prefers-reduced-motion: reduce)");
const sheet = document.createElement("canvas"); // the finished character drawing
let cells = [];
let blocks = [];
let size = 0;
let cellWidth = 0;
let visible = true;
let running = false;
let lastFrame = 0;
let introStart = 0;
let pointer = null;
let touchTimer = 0;
let lens = { x: 0, y: 0, reach: 0 };

function buildPortrait() {
  size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
  if (!size) return;
  canvas.width = canvas.height = sheet.width = sheet.height = size;
  cellWidth = size / COLUMNS;
  const rows = Math.floor(COLUMNS / CELL_RATIO);
  const sample = document.createElement("canvas");
  sample.width = COLUMNS;
  sample.height = rows;
  const sampler = sample.getContext("2d", { willReadFrequently: true });
  sampler.drawImage(photo, 0, 0, COLUMNS, rows);
  const pixels = sampler.getImageData(0, 0, COLUMNS, rows).data;
  const pen = sheet.getContext("2d");
  pen.font = ctx.font = `600 ${cellWidth * 1.5}px "JetBrains Mono", monospace`;
  pen.textBaseline = ctx.textBaseline = "top";
  cells = [];
  for (let i = 0; i < COLUMNS * rows; i++) {
    const [r, g, b, alpha] = pixels.subarray(i * 4, i * 4 + 4);
    if (alpha < 110) continue;
    const light = Math.min(0.999, ((0.3 * r + 0.59 * g + 0.11 * b) / 255) * 1.25);
    const x = (i % COLUMNS) * cellWidth;
    const y = Math.floor(i / COLUMNS) * cellWidth * CELL_RATIO;
    cells.push({ x, y });
    pen.fillStyle = light > 0.62 ? "#FFFFFF" : light > 0.3 ? "#9188EC" : "#7163F1";
    pen.fillText(GLYPHS[Math.floor(light * GLYPHS.length)], x, y);
  }
}

function buildBlocks() {
  const sample = document.createElement("canvas");
  sample.width = sample.height = BLOCKS;
  const sampler = sample.getContext("2d", { willReadFrequently: true });
  sampler.imageSmoothingQuality = "high";
  sampler.drawImage(photo, 0, 0, BLOCKS, BLOCKS);
  const pixels = sampler.getImageData(0, 0, BLOCKS, BLOCKS).data;
  blocks = Array.from({ length: BLOCKS * BLOCKS }, (_, i) => {
    const column = i % BLOCKS;
    const row = Math.floor(i / BLOCKS);
    const x = Math.round((column * size) / BLOCKS);
    const y = Math.round((row * size) / BLOCKS);
    const centerX = (column + 0.5) / BLOCKS;
    const centerY = (row + 0.5) / BLOCKS;
    const noise = (Math.random() - 0.5) * EDGE_NOISE;
    const [r, g, b, alpha] = pixels.subarray(i * 4, i * 4 + 4);
    const hasInk = alpha > 0;
    const fromTop = hasInk ? 1 : centerY; // the hair stays whole
    return {
      x,
      y,
      width: Math.round(((column + 1) * size) / BLOCKS) - x,
      height: Math.round(((row + 1) * size) / BLOCKS) - y,
      centerX,
      centerY,
      noise,
      hasInk,
      wear: 1 - Math.min(centerX, 1 - centerX, fromTop, 1 - centerY) / BORDER, // 1 at the border, 0 or less inside
      roll: Math.random(),
      color: `rgb(${r} ${g} ${b} / ${alpha / 255})`,
    };
  });
}

/* From the edge of the patch inward, each block goes from code to scrambled, to a flat color, to the photo */
function drawPhoto() {
  if (!lens.reach) return;
  const scale = photo.naturalWidth / size;
  for (const { x, y, width, height, centerX, centerY, noise, color } of blocks) {
    const age = lens.reach - Math.hypot(centerX - lens.x, centerY - lens.y) - noise;
    if (age <= 0) continue;
    if (age < SCRAMBLE) {
      ctx.fillStyle = "#241B4B";
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = Math.random() < 0.5 ? "#FFFFFF" : "#9188EC";
      ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], x + width * 0.2, y);
      continue;
    }
    ctx.fillStyle = "#7163F1";
    ctx.fillRect(x, y, width, height);
    if (age < SCRAMBLE + PIXELS) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width, height);
    } else {
      ctx.drawImage(photo, x * scale, y * scale, width * scale, height * scale, x, y, width, height);
    }
  }
}

/* Break the picture up near its border, so it never ends in a straight cut */
function drawBorder(limit) {
  for (const block of blocks) {
    const { x, y, width, height, centerX, centerY, wear, hasInk } = block;
    if (wear <= 0 || y > limit) continue;
    if (Math.random() < BORDER_CHANGE) block.roll = Math.random();
    const isPicture = hasInk || Math.hypot(centerX - lens.x, centerY - lens.y) < lens.reach;
    if (!isPicture || block.roll > wear * 1.5) continue;
    ctx.clearRect(x, y, width, height);
    if (block.roll < wear * 0.9) continue;
    ctx.fillStyle = block.roll < wear * 1.1 ? "#7163F1" : "#241B4B";
    ctx.fillRect(x, y, width, height);
    if (block.roll < wear * 1.1) continue;
    ctx.fillStyle = "#9188EC";
    ctx.fillText(GLYPHS[Math.floor(block.roll * 997) % GLYPHS.length], x + width * 0.2, y);
  }
}

/* The patch opens under the mouse, trails it, and closes when it leaves */
function moveLens() {
  const target = pointer ?? lens;
  const ease = lens.reach ? LENS_EASE : 1;
  const reach = lens.reach + ((pointer ? LENS_REACH : 0) - lens.reach) * LENS_EASE;
  lens = {
    x: lens.x + (target.x - lens.x) * ease,
    y: lens.y + (target.y - lens.y) * ease,
    reach: reach < 0.01 ? 0 : reach,
  };
}

function flicker(limit) {
  ctx.fillStyle = "#FFFFFF";
  for (let i = 0; i < 60; i++) {
    const { x, y } = cells[Math.floor(Math.random() * cells.length)];
    if (y > limit) continue;
    ctx.clearRect(x, y, cellWidth, cellWidth * CELL_RATIO);
    ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], x, y);
  }
}

function paint(time) {
  if (!size) return;
  const intro = Math.min(1, (time - introStart) / INTRO_MS);
  const shown = Math.max(1, size * intro);
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(sheet, 0, 0, size, shown, 0, 0, size, shown);
  flicker(shown);
  moveLens();
  drawPhoto();
  drawBorder(shown);
}

const canMove = () => visible && !lessMotion.matches;
function loop(time) {
  running = canMove();
  if (!running) return;
  if (time - lastFrame >= FRAME_MS) {
    lastFrame = time;
    paint(time);
  }
  requestAnimationFrame(loop);
}
function play() {
  if (running || !canMove()) return;
  running = true;
  requestAnimationFrame(loop);
}
function paintStill() {
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(sheet, 0, 0);
  lens = STILL_LENS;
  drawPhoto();
  drawBorder(size);
}

function followPointer(event) {
  clearTimeout(touchTimer);
  pointer = { x: event.offsetX / canvas.clientWidth, y: event.offsetY / canvas.clientHeight };
}
canvas.addEventListener("pointerdown", followPointer);
canvas.addEventListener("pointermove", followPointer);
canvas.addEventListener("pointerleave", (event) => {
  clearTimeout(touchTimer);
  touchTimer = setTimeout(() => (pointer = null), event.pointerType === "touch" ? TOUCH_HOLD_MS : 0);
});

photo.src = "/public/img/pierre-cutout.webp";
Promise.all([photo.decode(), document.fonts.load('600 12px "JetBrains Mono"')])
  .then(() => {
    introStart = performance.now();
    new ResizeObserver(() => {
      buildPortrait();
      buildBlocks();
      if (size && !canMove()) paintStill();
    }).observe(canvas);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
    }).observe(canvas);
  })
  .catch((error) => console.error("Portrait:", error));
/* Contact form, sent through EmailJS. These IDs are public by design. */
const EMAILJS_URL = "https://api.emailjs.com/api/v1.0/email/send";
const EMAILJS_IDS = { service_id: "service_1prafsd", template_id: "template_f829im5", user_id: "h3KtbWg07kVFd0pk3" };
const MY_EMAIL = "pierreavest@gmail.com";
const LOGO_URL = "https://pierreavestruz-portfolio.netlify.app/public/img/personal-logo-black.png";
const SEND_COOLDOWN_MS = 60_000;
const SEND_TIMEOUT_MS = 20_000;

const form = document.getElementById("contact-form");
const status = form.querySelector(".status");
const button = form.querySelector("button");
let lastSentAt = -Infinity;

// Native minlength counts spaces, so check the trimmed text instead.
form.noValidate = true;
const fields = [...form.querySelectorAll(".field input, .field textarea")];
function checkField(field) {
  const length = field.value.trim().length;
  const min = Math.max(field.minLength, 1);
  field.setCustomValidity(length < min ? `Please enter at least ${min} character${min > 1 ? "s" : ""}.` : "");
}
fields.forEach((field) => field.addEventListener("input", () => field.setCustomValidity("")));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "";
  fields.forEach(checkField);
  if (!form.reportValidity()) return;

  const data = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
  if (data["company-url"]) return; // only bots fill the hidden field
  if (performance.now() - lastSentAt < SEND_COOLDOWN_MS) {
    status.textContent = "Your last message was just sent. Please wait a minute before sending another.";
    return;
  }

  button.disabled = true;
  button.textContent = "Sending...";
  try {
    const response = await fetch(EMAILJS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      body: JSON.stringify({
        ...EMAILJS_IDS,
        template_params: {
          from_name: data.name,
          from_email: data.email,
          subject: data.subject,
          message: data.message,
          to_email: MY_EMAIL,
          personal_logo: LOGO_URL,
        },
      }),
    });
    if (!response.ok) throw new Error(`EmailJS answered ${response.status}: ${await response.text()}`);
    lastSentAt = performance.now();
    form.reset();
    status.textContent = "Message sent. Thank you, I'll reply by email.";
  } catch (error) {
    console.error("Contact form:", error);
    status.textContent = `Your message could not be sent. Please email me at ${MY_EMAIL}.`;
  } finally {
    button.disabled = false;
    button.textContent = "Send message";
  }
});
