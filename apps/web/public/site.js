/* global document, window, navigator, getComputedStyle, ResizeObserver, setTimeout, clearTimeout, Image */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const journal = $(".journal"),
  bounds = $(".bounds");
const elements = $$("[data-tag]");
let selected = $(".destination"),
  mode = 0,
  css = "";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
function enter(node) {
  if (!reduced.matches)
    node.animate(
      [
        { opacity: 0.45, transform: "translateY(4px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 220, easing: "ease-out" },
    );
}
function px(n) {
  return Math.round(n * 10) / 10 + "px";
}
function color(value) {
  const rgb = value.match(/[\d.]+/g);
  if (!rgb || rgb[3] === "0") return "Transparent";
  return (
    "#" +
    rgb
      .slice(0, 3)
      .map((n) => Number(n).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}
function read() {
  const el = selected,
    rect = el.getBoundingClientRect(),
    frame = journal.getBoundingClientRect(),
    style = getComputedStyle(el);
  Object.assign(bounds.style, {
    top: px(rect.top - frame.top),
    left: px(rect.left - frame.left),
    width: px(rect.width),
    height: px(rect.height),
  });
  $(".bounds span").textContent =
    Math.round(rect.width) + " × " + Math.round(rect.height);
  $(".panel-title strong").textContent = el.dataset.tag;
  const properties = [
    [
      [
        "Family",
        "font-family",
        style.fontFamily.split(",")[0].replaceAll('"', ""),
      ],
      ["Size", "font-size"],
      ["Weight", "font-weight"],
      ["Line height", "line-height"],
      ["Tracking", "letter-spacing"],
    ],
    [
      ["Width", "width", px(rect.width)],
      ["Height", "height", px(rect.height)],
      ["Padding", "padding"],
      ["Radius", "border-radius"],
      ["Display", "display"],
    ],
    [
      ["Text", "color", color(style.color)],
      ["Background", "background-color", color(style.backgroundColor)],
      ["Opacity", "opacity"],
      ["Blend mode", "mix-blend-mode"],
      ["Text shadow", "text-shadow"],
    ],
  ][mode];
  const lines = [];
  const list = properties.map(([label, key, value]) => {
    const row = document.createElement("div"),
      dt = document.createElement("dt"),
      dd = document.createElement("dd");
    dt.textContent = label;
    dd.textContent = value ?? style.getPropertyValue(key);
    if (value?.startsWith("#")) {
      const chip = document.createElement("span");
      chip.className = "swatch";
      chip.style.background = value;
      dd.prepend(chip);
    }
    lines.push(key + ": " + style.getPropertyValue(key) + ";");
    row.append(dt, dd);
    return row;
  });
  css = lines.join("\n");
  $("dl").replaceChildren(...list);
}
function select(el) {
  if (selected !== el) enter($("dl"));
  selected = el;
  elements.forEach((item) =>
    item.setAttribute("aria-pressed", String(item === el)),
  );
  read();
}
for (const el of elements) {
  el.addEventListener("click", () => select(el));
  if (el.tagName !== "BUTTON")
    el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        select(el);
      }
    });
}
$$(".modes button").forEach((button, index) =>
  button.addEventListener("click", () => {
    mode = index;
    $$(".modes button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b === button)),
    );
    read();
    enter($("dl"));
  }),
);
const observer = new ResizeObserver(read);
observer.observe(journal);
elements.forEach((el) => observer.observe(el));
select(selected);
document.fonts.ready.then(read);
const pages = [
  [
    "highlands",
    "Scotland",
    "Highlands",
    "A slow journey through the Isle of Skye.",
    "#f3f3d6",
  ],
  ["lake", "Italy", "Lakeside", "A quiet morning in the Dolomites.", "#d5f6ec"],
  [
    "night",
    "After dark",
    "Starlight",
    "A field guide to the night sky.",
    "#e0dafa",
  ],
];
let page = 0;
$$(".slides button").forEach((button, index) =>
  button.addEventListener("click", async () => {
    page = (page + (index ? 1 : -1) + pages.length) % pages.length;
    const current = page;
    const [file, location, title, caption, tone] = pages[current];
    const image = new Image();
    image.src = file + ".webp";
    try {
      await image.decode();
    } catch {
      announce("Could not load image");
      return;
    }
    if (page !== current) return;
    $(".sky").src = image.src;
    $(".where").textContent = location;
    $(".destination").textContent = title;
    $(".caption").textContent = caption;
    $(".explore").style.background = tone;
    $(".slides b").textContent = "0" + (current + 1);
    read();
    if (!reduced.matches)
      $(".sky").animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 420 });
  }),
);
let timer;
function announce(message) {
  $(".toast").textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => ($(".toast").textContent = ""), 2000);
}
async function copy(text, button) {
  try {
    if (navigator.clipboard) await navigator.clipboard.writeText(text);
    else {
      const field = document.createElement("textarea");
      field.style.cssText = "position:fixed;opacity:0;inset:0 auto auto 0";
      field.value = text;
      document.body.append(field);
      field.select();
      try {
        if (!document.execCommand("copy")) throw new Error();
      } finally {
        field.remove();
        button.focus({ preventScroll: true });
      }
    }
    announce("Copied to clipboard");
  } catch {
    announce("Clipboard unavailable");
  }
}
$(".copy").onclick = (event) => copy(css, event.currentTarget);
$(".address").onclick = (event) =>
  copy("chrome://extensions", event.currentTarget);
const shots = [
  "01-typography",
  "05-measure",
  "03-summary-palette",
  "04-assets",
];
const zoom = $(".zoom"),
  viewer = $("dialog");
$$(".chapters button").forEach(
  (button, i) =>
    (button.onclick = () => {
      $$(".chapters button").forEach((item) => {
        item.setAttribute("aria-expanded", String(button === item));
        item.nextElementSibling.hidden = item !== button;
      });
      $(".zoom img").src = "tour/" + shots[i] + ".png";
      $(".zoom img").alt = button.textContent.trim() + " in Web Inspector";
      enter($(".zoom img"));
    }),
);
zoom.onclick = () => {
  $("dialog img").src = $(".zoom img").src;
  $("dialog img").alt = $(".zoom img").alt;
  viewer.showModal();
  $("dialog div").scrollTo(0, 0);
};
$("dialog button").onclick = () => viewer.close();
viewer.onclick = (event) => {
  if (event.target === viewer) viewer.close();
};
