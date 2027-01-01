const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const bootstrap = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const script = fs.readFileSync(path.join(root, "style.js"), "utf8");

function loadPage(savedTheme, storageBlocked = false, savedStyle = null, random = Math.random) {
  const attributes = {};
  const warnings = [];
  let click;
  const styleButtons = ["creative", "bold", "minimal", "original"].map((style) => ({
    dataset: { portfolioStyle: style },
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) {
      if (name === "click") this.clickHandler = callback;
    },
    click() { this.clickHandler(); }
  }));
  const processCards = ["Plan", "Execute", "Revise", "Deliver"].map((title) => {
    const makeFace = () => ({
      attributes: {},
      setAttribute(name, value) { this.attributes[name] = value; }
    });
    const front = makeFace();
    front.querySelector = () => ({ textContent: title });
    const back = makeFace();
    const toggle = {
      hidden: true, attributes: {}, textContent: "",
      setAttribute(name, value) { this.attributes[name] = value; },
      getAttribute(name) { return this.attributes[name]; },
      addEventListener(name, callback) { if (name === "click") this.clickHandler = callback; },
      click() { this.clickHandler(); }
    };
    const classes = new Set();
    return {
      front, back, toggle, classes,
      classList: { toggle(name, active) { if (active) classes.add(name); else classes.delete(name); } },
      querySelector(selector) {
        return { "[data-process-front]": front, "[data-process-back]": back, "[data-process-toggle]": toggle }[selector];
      }
    };
  });
  const highlightFolders = Array.from({ length: 4 }, () => ({ open: true }));
  const stylePicker = { hidden: true, scrollIntoView() {} };
  const openStyleButtons = [0, 1].map(() => ({
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) {
      if (name === "click") this.clickHandler = callback;
    },
    click() { this.clickHandler({ preventDefault() {} }); }
  }));
  const surpriseButton = {
    addEventListener(name, callback) {
      if (name === "click") this.clickHandler = callback;
    },
    click() { this.clickHandler(); }
  };
  const button = {
    hidden: true,
    setAttribute(name, value) { attributes[name] = value; },
    addEventListener(name, callback) {
      if (name === "click") click = callback;
    }
  };
  const storage = {
    getItem(key) {
      if (storageBlocked) throw new Error("Storage blocked");
      if (key === "portfolio-theme") return savedTheme;
      if (key === "portfolio-style") return savedStyle;
      return null;
    },
    setItem(key, value) {
      if (storageBlocked) throw new Error("Storage blocked");
      if (key === "portfolio-theme") savedTheme = value;
      if (key === "portfolio-style") savedStyle = value;
    }
  };
  const document = {
    documentElement: { dataset: {} },
    querySelector(selector) {
      if (selector === ".theme-toggle") return button;
      if (selector === "#style-picker") return stylePicker;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "[data-style-open]") return openStyleButtons;
      if (selector === "[data-style-surprise]") return [surpriseButton];
      if (selector === ".highlights .highlight") return highlightFolders;
      if (selector === "[data-process-card]") return processCards;
      return selector === "[data-portfolio-style]" ? styleButtons : [];
    },
  };
  const context = vm.createContext({
    document,
    localStorage: storage,
    Math: Object.assign(Object.create(Math), { random }),
    console: { warn(message) { warnings.push(message); } }
  });
  vm.runInContext(bootstrap, context);
  vm.runInContext(script, context);
  return {
    document, button, attributes, warnings, styleButtons, highlightFolders, processCards, surpriseButton, stylePicker, openStyleButtons,
    click: () => click(), saved: () => savedTheme, savedStyle: () => savedStyle
  };
}

test("process cards start with visuals and flip to details", () => {
  const page = loadPage(null);
  for (const [index, title] of ["Plan", "Execute", "Revise", "Deliver"].entries()) {
    const card = page.processCards[index];
    assert.equal(card.toggle.hidden, false);
    assert.equal(card.toggle.attributes["aria-pressed"], "true");
    assert.equal(card.front.attributes["aria-hidden"], "true");
    assert.equal(card.back.attributes["aria-hidden"], "false");
    assert.equal(card.toggle.textContent, `See ${title} details`);
    card.toggle.click();
    assert.equal(card.toggle.attributes["aria-pressed"], "false");
    assert.equal(card.front.attributes["aria-hidden"], "false");
    assert.equal(card.back.attributes["aria-hidden"], "true");
    assert.equal(card.toggle.textContent, `See ${title} visual`);
    card.toggle.click();
    assert.equal(card.classes.has("process__step--flipped"), true);
  }
});

test("process cards switch between visual-first looks and text-only minimal", () => {
  const page = loadPage(null);
  const card = page.processCards[0];
  page.styleButtons[2].click();
  assert.equal(card.toggle.hidden, true);
  assert.equal(card.toggle.attributes["aria-pressed"], "false");
  assert.equal(card.front.attributes["aria-hidden"], "false");
  assert.equal(card.back.attributes["aria-hidden"], "true");
  assert.equal(card.classes.has("process__step--flipped"), false);
  for (const index of [0, 1, 3]) {
    page.styleButtons[index].click();
    assert.equal(card.toggle.hidden, false);
    assert.equal(card.toggle.attributes["aria-pressed"], "true");
    assert.equal(card.front.attributes["aria-hidden"], "true");
    assert.equal(card.back.attributes["aria-hidden"], "false");
  }
});

test("minimal starts with process visuals unavailable", () => {
  const page = loadPage(null, false, "minimal");
  assert.ok(page.processCards.every((card) => card.toggle.hidden));
});

test("original look uses editorial project details and softly tinted process cards", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /:root:not\(\[data-style\]\) \.case-dialog__content::before\s*\{[^}]*content:\s*"THE CREATIVE EDIT"/);
  assert.match(css, /:root:not\(\[data-style\]\) \.process__step\s*\{[^}]*background:\s*var\(--process-paper\)/);
  assert.match(css, /:root:not\(\[data-style\]\)\[data-theme="dark"\]\s*\{[^}]*--process-paper:/);
  assert.match(css, /:root:not\(\[data-style\]\) \.case-dialog__gallery figure\s*\{[^}]*border-radius:\s*0/);
});

test("theme toggle switches between light and dark and saves the choice", () => {
  const page = loadPage(null);
  assert.equal(page.button.hidden, false);
  assert.equal(page.button.textContent, "Dark mode");
  assert.equal(page.attributes["aria-label"], "Switch to dark mode");
  page.click();
  assert.equal(page.document.documentElement.dataset.theme, "dark");
  assert.equal(page.button.textContent, "Default");
  assert.equal(page.attributes["aria-label"], "Switch to default light mode");
  assert.equal(page.saved(), "dark");
  page.click();
  assert.equal(page.document.documentElement.dataset.theme, "light");
  assert.equal(page.button.textContent, "Dark mode");
  assert.equal(page.attributes["aria-label"], "Switch to dark mode");
  assert.equal(page.saved(), "light");
});

test("video carousel wraps, selects bold previews, and remains usable across styles", () => {
  function element() {
    return {
      dataset: {}, attributes: {}, handlers: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; },
      addEventListener(name, callback) { this.handlers[name] = callback; },
      click(event = {}) { this.handlers.click(event); }
    };
  }
  const slides = Array.from({ length: 6 }, (_, index) => {
    const slide = element();
    const link = element();
    const title = { textContent: `Video ${index + 1}` };
    slide.querySelector = (selector) => selector === ".video-card" ? link : title;
    slide.contains = (node) => node === link;
    slide.link = link;
    return slide;
  });
  const controls = element();
  const previous = element();
  const next = element();
  const status = element();
  const carousel = element();
  carousel.classList = { add() {} };
  carousel.querySelectorAll = () => slides;
  carousel.querySelector = (selector) => ({
    "[data-video-controls]": controls, "[data-video-previous]": previous,
    "[data-video-next]": next, "[data-video-status]": status
  })[selector];
  const document = {
    documentElement: { dataset: { style: "bold" } },
    querySelector: (selector) => selector === "[data-video-carousel]" ? carousel : null,
    querySelectorAll: () => []
  };
  let nextFocused = false;
  next.focus = () => { nextFocused = true; };
  vm.runInNewContext(script, { document });
  assert.equal(controls.hidden, false);
  assert.equal(slides[0].dataset.videoPosition, "current");
  assert.equal(slides[5].dataset.videoPosition, "previous");
  previous.click();
  assert.equal(slides[5].dataset.videoPosition, "current");
  next.click();
  assert.equal(status.textContent, "1 / 6");
  let prevented = false;
  slides[1].link.click({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(slides[1].dataset.videoPosition, "current");
  assert.equal(slides[1].attributes["aria-hidden"], undefined);
  document.activeElement = slides[1].link;
  carousel.handlers.keydown({ key: "ArrowRight", preventDefault() {} });
  assert.equal(nextFocused, true);
  assert.equal(status.textContent, "3 / 6");
  document.activeElement = null;
  for (const style of ["minimal", "creative", undefined, "bold"]) {
    document.documentElement.dataset.style = style;
    next.click();
    const current = slides.findIndex((slide) => slide.dataset.videoPosition === "current");
    assert.equal(controls.hidden, false);
    assert.equal(slides[current].attributes["aria-hidden"], undefined);
    assert.equal(slides[current].link.attributes.tabindex, undefined);
    for (const slide of slides.filter((_, index) => index !== current)) {
      assert.equal(slide.attributes["aria-hidden"], "true");
      assert.equal(slide.link.attributes.tabindex, "-1");
    }
  }
});

test("project cards preview images from their own galleries", () => {
  const cards = [...html.matchAll(/<article class="case">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 4);
  for (const [, card] of cards) {
    const preview = card.match(/<span class="case__preview(?: [^"]+)?"><img src="([^"]+)" alt=""[^>]*><\/span>/);
    const gallery = card.match(/<template class="case__gallery">([\s\S]*?)<\/template>/);
    assert.ok(preview && gallery);
    assert.ok(decodeURIComponent(gallery[1]).includes(`src="${decodeURIComponent(preview[1])}"`));
  }
});

test("campus dining gallery opens with a carousel of all Stories images", () => {
  const gallery = html.match(/<h3>Campus dining accounts<\/h3>[\s\S]*?<template class="case__gallery">([\s\S]*?)<\/template>/)[1];
  assert.match(gallery, /^\s*<section class="case-dialog__stories">\s*<h4>Stories<\/h4>\s*<div[^>]+data-stories-carousel>/);
  const images = fs.readdirSync(path.join(root, "Stories")).filter((name) => /\.png$/i.test(name));
  for (const image of images) {
    assert.ok(gallery.includes(`src="Stories/${image}"`), `${image} is missing from Stories`);
  }
});

test("Stories carousel wraps and exposes only the current story", () => {
  function element() {
    return {
      dataset: {}, attributes: {}, handlers: {},
      setAttribute(name, value) { this.attributes[name] = value; },
      removeAttribute(name) { delete this.attributes[name]; },
      addEventListener(name, callback) { this.handlers[name] = callback; },
      click() { this.handlers.click(); },
      focus() {}
    };
  }
  const slides = Array.from({ length: 8 }, element);
  const controls = element(), previous = element(), next = element(), status = element();
  const stories = element();
  stories.classList = { add() {} };
  stories.querySelectorAll = () => slides;
  stories.querySelector = (selector) => ({
    "[data-stories-controls]": controls, "[data-stories-status]": status,
    "[data-stories-previous]": previous, "[data-stories-next]": next
  })[selector];
  const gallery = { replaceChildren() {}, querySelector: () => stories };
  const close = element();
  const dialog = element();
  dialog.showModal = () => {};
  dialog.querySelector = (selector) => ({
    ".case-dialog__context": {}, "#case-dialog-title": {}, ".case-dialog__description": {},
    ".case-dialog__gallery": gallery, ".case-dialog__close": close
  })[selector];
  const trigger = element();
  trigger.closest = () => ({ querySelector: () => ({ content: { cloneNode() {} } }) });
  trigger.querySelector = () => ({ textContent: "Project" });
  const document = {
    documentElement: { dataset: {} },
    querySelector: (selector) => selector === ".case-dialog" ? dialog : null,
    querySelectorAll: (selector) => selector === ".case__trigger" ? [trigger] : []
  };
  vm.runInNewContext(script, { document });
  trigger.click();
  assert.equal(controls.hidden, false);
  assert.equal(status.textContent, "1 / 8");
  assert.equal(slides[7].dataset.storyPosition, "previous");
  previous.click();
  assert.equal(status.textContent, "8 / 8");
  assert.equal(slides[7].attributes["aria-hidden"], undefined);
  assert.equal(slides[0].attributes["aria-hidden"], "true");
  next.click();
  assert.equal(status.textContent, "1 / 8");
  let prevented = false;
  stories.handlers.keydown({ key: "ArrowRight", preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(status.textContent, "2 / 8");
  stories.handlers.touchstart({ changedTouches: [{ clientX: 100, clientY: 10 }] });
  stories.handlers.touchend({ changedTouches: [{ clientX: 20, clientY: 15 }] });
  assert.equal(status.textContent, "3 / 8");
  stories.handlers.touchstart({ changedTouches: [{ clientX: 100, clientY: 10 }] });
  stories.handlers.touchend({ changedTouches: [{ clientX: 20, clientY: 110 }] });
  assert.equal(status.textContent, "3 / 8");
});

test("bold video carousel uses a taller phone and side navigation", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] \.video-carousel--ready \.video-card img\s*\{[^}]*aspect-ratio:\s*9\s*\/\s*19/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel--ready \.video-card__title\s*\{[^}]*display:\s*none/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel__controls \[data-video-previous\]\s*\{[^}]*left:\s*0/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel__controls \[data-video-next\]\s*\{[^}]*right:\s*0/);
});

test("Bold & energetic video carousel keeps its cinema details with a matte finish", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] #video \.section__header\s*\{[^}]*border-block:/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel--ready\s*\{[^}]*background:\s*#0C0C00/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel--ready \[data-video-position="current"\] \.video-card__screen\s*\{[^}]*border:\s*2px solid #867964/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel--ready \[data-video-position="current"\] \.video-card__title\s*\{[^}]*display:\s*block/);
});

test("Bold & energetic has restrained luxury details in both themes only", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\]\s*\{[^}]*--font-serif:\s*Georgia, "Times New Roman", serif/);
  assert.match(css, /\[data-style="bold"\] \.site-header\s*\{[^}]*border-bottom-color:\s*#B39F84/);
  assert.match(css, /\[data-style="bold"\] #photography \.photography-carousel__viewport\s*\{[^}]*border:\s*1px solid #B39F84/);
  assert.match(css, /\[data-theme="dark"\]\[data-style="bold"\] \.section__header \.eyebrow\s*\{[^}]*color:\s*#D5B56D/);
  assert.match(css, /\[data-theme="dark"\]\[data-style="bold"\] \.btn--primary\s*\{[^}]*color:\s*#0C0C00/);
  assert.doesNotMatch(css, /\[data-style="minimal"\] \.site-header\s*\{[^}]*border-bottom-color:\s*#B39F84/);
});

test("Bold & energetic frames its portrait between two black photo-booth squares", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] \.hero__photo a::before,\s*\[data-style="bold"\] \.hero__photo a::after\s*\{[^}]*aspect-ratio:\s*1;[^}]*background:\s*#000/);
  assert.match(css, /\[data-style="bold"\] \.hero__photo img\s*\{[^}]*aspect-ratio:\s*1/);
  assert.match(css, /\[data-style="bold"\] \.hero__photo\s*\{[^}]*transform:\s*rotate\(-4deg\)/);
  assert.match(css, /\[data-style="bold"\] \.hero__photo-stack::before,\s*\[data-style="bold"\] \.hero__photo-stack::after\s*\{[^}]*pointer-events:\s*none/);
  assert.match(css, /\[data-style="bold"\] \.hero__photo-stack::before\s*\{[^}]*z-index:\s*-2;[^}]*rotate\(-12deg\)/);
  assert.match(css, /\[data-style="bold"\] \.hero__photo-stack::after\s*\{[^}]*z-index:\s*-1;[^}]*rotate\(6deg\)/);
  assert.doesNotMatch(css, /\[data-style="bold"\] \.hero__(?:grid|content|edition)\s*\{/);
  assert.match(css, /\[data-style="bold"\] \.hero__caption::before\s*\{[^}]*content:\s*"Photo booth · 01"/);
  assert.doesNotMatch(html, /class="hero__strip-repeat"/);
  assert.match(css, /\[data-style="bold"\] #video\s*\{[^}]*background-image:\s*repeating-linear-gradient/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel__controls button\s*\{[^}]*background:\s*#18352E/);
});

test("Bold & energetic styles its process steps as film frames only", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] \.process\s*\{[^}]*background:\s*#30261D/);
  assert.match(css, /\[data-style="bold"\] \.process::before,[\s\S]*?\[data-style="bold"\] \.process::after\s*\{[^}]*repeating-linear-gradient/);
  assert.match(css, /\[data-style="bold"\] \.process__step\s*\{[^}]*background:\s*#F7F4EE/);
  assert.match(css, /\[data-style="bold"\] \.process__num\s*\{[^}]*background:\s*#D5B56D/);
  assert.match(css, /@media \(max-width: 640px\)\s*\{[\s\S]*?\[data-style="bold"\] \.process\s*\{[^}]*background:\s*linear-gradient\(90deg/);
  assert.match(css, /\[data-style="creative"\] \.process__step::before\s*\{[^}]*width:\s*64px/);
});

test("creative magazine has an image cover, photo spreads, full-page ending and triangle logo", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(script, /title\.textContent = "Photography"/);
  assert.match(script, /makePhotoPage\(photographySlides\.length - 1\)/);
  assert.match(script, /var pageCount = magazineLast \+ 1/);
  assert.match(css, /\[data-style="creative"\] \.brand\s*\{[^}]*clip-path:\s*polygon\(50% 0, 100% 100%, 0 100%\)/);
  assert.match(css, /\.magazine__page img\s*\{[^}]*object-fit:\s*cover/);
  assert.match(css, /\[data-style="creative"\] \.magazine:not\(\[hidden\]\)\s*\{[^}]*width:\s*min\(100%, 900px, 115vh\)/);
});

test("Creative & warm adds editorial details without changing section backgrounds", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(html, /class="hero__edition">Selected work/);
  assert.match(html, /<figcaption class="hero__caption">Areli Zuniga \/ Creative portfolio<\/figcaption>/);
  assert.match(html, /class="contact__letter-label">A note from Areli/);
  assert.match(css, /\.hero__edition,\s*\.hero__caption,\s*\.contact__letter-label\s*\{\s*display:\s*none/);
  assert.match(css, /\[data-style="creative"\] #work \.case__trigger::before\s*\{[^}]*counter\(editorial-feature, decimal-leading-zero\)/);
  assert.match(css, /\[data-style="creative"\] #skills \.skill-category::before\s*\{[^}]*counter-increment:\s*skill-chapter/);
  assert.match(css, /\[data-theme="dark"\]\[data-style="creative"\] #contact \.contact-form\s*\{[^}]*background:\s*#2A2F25/);
  assert.match(css, /\[data-style="creative"\] #work\s*\{[^}]*background-image:\s*url\("data:image\/svg\+xml/);
});

test("Creative and Bold keep their details without raised hover effects", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="creative"\] \.highlight:hover\s*\{[^}]*transform:\s*none/);
  for (const style of ["creative", "bold"]) {
    assert.match(css, new RegExp(`\\[data-style="${style}"\\] \\.case:hover,\\s*\\[data-style="${style}"\\] \\.case:focus-within\\s*\\{[^}]*transform:\\s*none`));
    assert.match(css, new RegExp(`\\[data-style="${style}"\\] \\.hero h1:hover[\\s\\S]*?\\{[^}]*filter:\\s*none`));
  }
  assert.match(css, /\[data-style="bold"\] \.video-card:focus-visible img\s*\{[^}]*transform:\s*none;[^}]*box-shadow:\s*none/);
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*3px solid/);
  assert.doesNotMatch(css, /\[data-style="creative"\] (?:\.process__step|#video \.video-grid li):nth-child\([^)]*\)[^{]*\{[^}]*transform:\s*rotate/);
});

test("creative project galleries use a menu layout in light and dark themes", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="creative"\] \.case-dialog\s*\{[^}]*border:\s*6px double var\(--menu-accent\)/);
  assert.match(css, /\[data-style="creative"\] \.case-dialog__gallery::before\s*\{[^}]*content:\s*"A selection of work"/);
  assert.match(css, /\[data-theme="dark"\]\[data-style="creative"\] \.case-dialog\s*\{[^}]*--menu-paper:/);
  assert.match(script, /dialogGallery\.replaceChildren\(galleryTemplate\.content\.cloneNode\(true\)\)/);
});

test("bold project galleries use a receipt layout in light and dark themes", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] \.case-dialog\s*\{[^}]*font-family:\s*"Courier New"/);
  assert.match(css, /\[data-style="bold"\] \.case-dialog__gallery\s*\{[^}]*grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.match(css, /\[data-style="bold"\] \.case-dialog__gallery::after\s*\{[^}]*repeating-linear-gradient/);
  assert.match(css, /\[data-theme="dark"\]\[data-style="bold"\] \.case-dialog\s*\{[^}]*--receipt-paper:/);
});

test("Bold & energetic project cards use premiere-poster styling only", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] \.case\s*\{[^}]*background:\s*#0C0C00/);
  assert.match(css, /\[data-style="bold"\] \.case__context::before\s*\{[^}]*content:\s*"NOW SHOWING"/);
  assert.match(css, /\[data-style="bold"\] \.case__trigger h3\s*\{[^}]*text-transform:\s*uppercase/);
  assert.match(css, /\[data-style="bold"\] \.case__action\s*\{[^}]*border-top:\s*1px dashed #B39F84/);
  assert.doesNotMatch(css, /\[data-style="creative"\] \.case__context::before/);
});

test("Bold video and work sections keep their wording and share a luxe cinema finish", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(html, /<p class="eyebrow">Video<\/p>\s*<h2 id="video-title">Short-form video<\/h2>/);
  assert.match(html, /<p class="eyebrow">A few examples of my work<\/p>\s*<h2 id="work-title">Campaigns and content<\/h2>/);
  assert.match(css, /\[data-style="bold"\] #work\s*\{[^}]*background-image:\s*repeating-linear-gradient/);
  assert.match(css, /\[data-style="bold"\] #work \.section__header h2\s*\{[^}]*color:\s*#F7F4EE/);
  assert.match(css, /\[data-style="bold"\] \.case:nth-child\(even\) \.case__context\s*\{[^}]*background:\s*transparent/);
  assert.match(css, /\[data-style="bold"\] \.video-carousel--ready\s*\{[^}]*box-shadow:\s*none/);
});

test("skills prioritize social media across palettes with Bold-only cinema credits", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  const skills = html.match(/<section class="section" id="skills"[\s\S]*?<\/section>/)[0];
  assert.match(skills, /50\+ campus events, helping grow audience interaction by 246%/);
  assert.match(skills, /Social media &amp; content[\s\S]*?Social media strategy[\s\S]*?Research, data &amp; digital tools[\s\S]*?Data management[\s\S]*?Languages[\s\S]*?Memberships &amp; interests/);
  assert.match(css, /\[data-style="bold"\] #skills\s*\{[^}]*background-image:\s*repeating-linear-gradient/);
  assert.match(css, /\[data-style="bold"\] #skills \.skill-category\s*\{[^}]*border-block:/);
  assert.doesNotMatch(css, /\[data-style="minimal"\] #skills \.skill-category/);
});

test("Bold & energetic uses an accessible scrollable photo collage only", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] #photography \.photography-carousel__viewport\s*\{[^}]*overflow-y:\s*auto/);
  assert.match(css, /\[data-style="bold"\] #photography \.photography-carousel__track\s*\{[^}]*grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(css, /\[data-style="bold"\] #photography \.photography-slide:nth-child\(12n \+ 2\)\s*\{[^}]*grid-column:\s*span 2;[^}]*grid-row:\s*span 2/);
  assert.match(script, /var collage = document\.documentElement\.dataset\.style === "bold"/);
  assert.match(script, /photographyViewport\.setAttribute\("aria-label", "Scrollable photography collage"\)/);
  assert.match(script, /firstClone\.classList\.add\("photography-slide--clone"\)/);
  assert.match(css, /\[data-style="bold"\] \.brand\s*\{[^}]*clip-path:\s*polygon\(0 50%, 100% 0, 100% 100%\)/);
  assert.match(css, /\[data-style="bold"\] #photography \.photography-lightbox\[open\]\s*\{[^}]*display:\s*grid/);
  assert.match(css, /\[data-style="bold"\] #photography \.photography-lightbox img\s*\{[^}]*max-width:\s*min\(84vw, 1200px\);[^}]*max-height:\s*82vh;[^}]*object-fit:\s*contain/);
  assert.match(css, /\[data-style="bold"\] #photography \.photography-slide img\s*\{[^}]*width:\s*100%;[^}]*height:\s*100%;[^}]*object-fit:\s*scale-down;[^}]*object-position:\s*center/);
  assert.match(script, /photographyLightbox\.showModal\(\)/);
  assert.match(script, /event\.target\.closest\("\.photography-slide"\)/);
});

test("results ticker duplicates content accessibly without a pause button", () => {
  const classes = new Set();
  const clone = {
    classList: { add(name) { classes.add(name); } },
    setAttribute(name, value) { this[name] = value; }
  };
  const track = { append(node) { this.copy = node; } };
  const highlights = {
    classList: {
      add(...names) { names.forEach((name) => classes.add(name)); },
    },
    querySelector(selector) {
      return {
        ".highlights__track": track,
        ".highlights__grid": { cloneNode() { return clone; } },
      }[selector];
    }
  };
  const document = {
    documentElement: { dataset: {} },
    querySelector(selector) { return selector === ".highlights" ? highlights : null; },
    querySelectorAll() { return []; }
  };
  vm.runInNewContext(script, { document });
  assert.equal(track.copy, clone);
  assert.equal(clone["aria-hidden"], "true");
  assert.ok(classes.has("highlights--animated"));
  assert.doesNotMatch(html, /Pause results/);
});

test("only bold uses the slide 27 hero and scrolling results", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  const slide = html.match(/aria-label="Photograph 27 of 33"><img src="([^"]+)"/);
  const hero = css.match(/\[data-style="bold"\] \.hero \{([\s\S]*?)\n\}/);
  assert.ok(slide);
  assert.ok(hero);
  assert.ok(hero[1].includes(`url("${slide[1]}")`));
  assert.match(css, /\.hero \{[^}]*url\("ASSETS\/IMG_7654\.jpg"\)/);
  assert.match(css, /\[data-style="bold"\] \.highlights--animated \.highlights__track \{[^}]*animation:\s*highlights-scroll/);
  assert.match(css, /\.highlights__copy\s*\{\s*display:\s*none;/);
});

test("Bold & energetic results retain the ticker with a refined dark-and-gold style", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\] \.highlights\s*\{[^}]*border-block:\s*1px solid #B39F84;[^}]*linear-gradient/);
  assert.match(css, /\[data-style="bold"\] \.highlight\s*\{[^}]*border-inline-start:\s*1px solid/);
  assert.match(css, /\[data-style="bold"\] \.highlight__value\s*\{[^}]*font-family:\s*Georgia, "Times New Roman", serif/);
  assert.doesNotMatch(css, /\[data-style="bold"\] \.highlights::before/);
  assert.match(css, /\[data-style="bold"\] \.highlights--animated \.highlights__track\s*\{[^}]*animation:\s*highlights-scroll/);
});

test("creative hero uses the photograph shown as slide 31", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  const slide = html.match(/aria-label="Photograph 31 of 33"><img src="([^"]+)"/);
  const hero = css.match(/\[data-style="creative"\] \.hero \{([\s\S]*?)\n\}/);
  assert.ok(slide);
  assert.ok(hero);
  assert.ok(hero[1].includes(`url("${slide[1]}")`));
});

test("creative magazine turns spreads and the other carousel still recenters", () => {
  function element() {
    const classes = new Set();
    return {
      children: [], style: {},
      classList: {
        add(...names) { names.forEach((name) => classes.add(name)); },
        contains(name) { return classes.has(name); },
        toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); }
      },
      setAttribute(name, value) { this[name] = value; },
      addEventListener(name, handler) { this[name] = handler; },
      querySelector(selector) { return selector === "img" ? this.children[0] : null; },
      append(...nodes) { this.children.push(...nodes); nodes.forEach((node) => { node.parent = this; }); },
      replaceChildren(...nodes) { this.children = []; this.append(...nodes); },
      remove() { if (this.parent) this.parent.children = this.parent.children.filter((node) => node !== this); },
      cloneNode() { return element(); }
    };
  }
  function slide(offset) {
    const classes = new Set();
    return {
      offsetLeft: offset, offsetWidth: 200, style: {},
      classList: {
        add(...names) { names.forEach((name) => classes.add(name)); },
        remove(...names) { names.forEach((name) => classes.delete(name)); },
        contains(name) { return classes.has(name); }
      },
      setAttribute(name, value) { this[name] = value; },
      removeAttribute(name) { delete this[name]; },
      querySelector() {
        const image = element();
        image.alt = "Photography from Areli Zuniga's portfolio";
        image.src = offset === 200 ? "boat.jpg" : "portrait.jpg";
        image.cloneNode = () => {
          const copy = element();
          copy.src = image.src;
          copy.complete = offset === 200;
          copy.naturalWidth = offset === 200 ? 1200 : 600;
          copy.naturalHeight = offset === 200 ? 600 : 1200;
          return copy;
        };
        return image;
      },
      addEventListener(name, handler) { this[name] = handler; },
      remove() { if (viewport.page === this) viewport.page = null; },
      cloneNode() { return slide(offset); }
    };
  }
  const slides = [slide(200), slide(400)];
  const track = {
    style: {}, classList: { add() {}, remove() {} },
    prepend(node) { this.firstClone = node; },
    append(node) { this.lastClone = node; },
    querySelectorAll() { return [...slides, this.firstClone, this.lastClone]; },
    addEventListener(name, handler) { this[name] = handler; }
  };
  const previous = { addEventListener(name, handler) { this[name] = handler; } };
  const next = { addEventListener(name, handler) { this[name] = handler; } };
  const picker = { addEventListener(name, handler) { this[name] = handler; } };
  const status = {};
  const magazineSpread = element();
  const magazineBook = element();
  magazineBook.querySelector = () => magazineBook.children.find((child) => child.classList.contains("magazine__turning"));
  const magazinePrevious = element();
  const magazineNext = element();
  const magazineStatus = element();
  const magazine = element();
  magazine.hidden = true;
  magazine.querySelector = (selector) => ({
    "[data-magazine-spread]": magazineSpread,
    ".magazine__book": magazineBook,
    "[data-magazine-previous]": magazinePrevious,
    "[data-magazine-next]": magazineNext,
    "[data-magazine-status]": magazineStatus
  })[selector];
  const viewport = {
    clientWidth: 600, page: null,
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; },
    append(page) { this.page = page; },
    querySelector() { return this.page; }
  };
  const carousel = {
    classList: { add() {} },
    querySelector(selector) {
      return {
        ".photography-carousel__track": track,
        "[data-carousel-status]": status,
        ".photography-carousel__viewport": viewport,
        "[data-carousel-previous]": previous,
        "[data-carousel-next]": next
      }[selector];
    },
    querySelectorAll() { return slides; },
    addEventListener() {}
  };
  const document = {
    documentElement: { dataset: { style: "creative" } },
    querySelector(selector) {
      if (selector === "[data-photography-carousel]") return carousel;
      if (selector === "[data-magazine]") return magazine;
      return null;
    },
    querySelectorAll(selector) { return selector === "[data-portfolio-style], [data-style-surprise]" ? [picker] : []; },
    createElement() { return element(); }
  };
  const window = { addEventListener() {}, matchMedia() { return { matches: false }; } };
  vm.runInNewContext(script, { document, window });
  assert.equal(magazine.hidden, false);
  assert.equal(magazineStatus.textContent, "Cover");
  assert.equal(magazineSpread.children.length, 1);
  assert.equal(magazineSpread.children[0].children[0].src, "boat.jpg");
  assert.equal(magazineSpread.children[0].children[1].textContent, "Photography");
  assert.doesNotMatch(magazineSpread.children[0].className, /magazine__page--photo/);
  assert.equal(magazinePrevious.disabled, undefined);
  magazineNext.click();
  assert.equal(magazineStatus.textContent, "Photos 1–2 / 2");
  assert.equal(magazineSpread.children.length, 2);
  assert.equal(magazineSpread.children[0].children[1].textContent, "1");
  assert.equal(magazineSpread.children[1].children[1].textContent, "2");
  assert.ok(magazineSpread.children[0].children[0].classList.contains("magazine__image--landscape"));
  const portrait = magazineSpread.children[1].children[0];
  portrait.load();
  assert.equal(portrait.classList.contains("magazine__image--landscape"), false);
  portrait.naturalWidth = 1600;
  portrait.load();
  assert.ok(portrait.classList.contains("magazine__image--landscape"));
  assert.match(magazineSpread.children[0].className, /magazine__page--photo/);
  assert.doesNotMatch(magazineSpread.children[0].className, /magazine__page--line-right/);
  assert.match(magazineSpread.children[1].className, /magazine__page--line-right/);
  assert.ok(magazineBook.children[0].classList.contains("magazine__turning--next"));
  magazineNext.click();
  assert.equal(magazineStatus.textContent, "Photo 2 / 2");
  assert.equal(magazineSpread.children.length, 1);
  assert.match(magazineSpread.children[0].className, /magazine__page--line-right/);
  assert.equal(magazineSpread.children[0].children[0].alt, "Photography from Areli Zuniga's portfolio");
  magazineNext.click();
  assert.equal(magazineStatus.textContent, "Cover");
  magazinePrevious.click();
  assert.equal(magazineStatus.textContent, "Photo 2 / 2");
  assert.ok(magazineBook.children[0].classList.contains("magazine__turning--previous"));
  next.click();
  assert.equal(status.textContent, "2 / 2");
  assert.ok(viewport.page.classList.contains("photography-slide--turn-next"));
  assert.equal(viewport.page["aria-hidden"], "true");
  assert.equal(track.style.transform, "translateX(-200px)");
  previous.click();
  assert.equal(status.textContent, "1 / 2");
  assert.ok(viewport.page.classList.contains("photography-slide--turn-previous"));
  previous.click();
  assert.equal(status.textContent, "2 / 2");
  assert.ok(viewport.page.classList.contains("photography-slide--turn-previous"));
  document.documentElement.dataset.style = "bold";
  slides[1].offsetLeft = 600;
  picker.click();
  assert.equal(track.style.transform, "translateX(-400px)");
  assert.equal(viewport.page, null);
  next.click();
  assert.equal(viewport.page, null);
});

test("saved dark theme is restored before the toggle is initialized", () => {
  const page = loadPage("dark");
  assert.equal(page.document.documentElement.dataset.theme, "dark");
  assert.equal(page.button.textContent, "Default");
  assert.equal(page.attributes["aria-label"], "Switch to default light mode");
});

test("theme still switches when browser storage is unavailable", () => {
  const page = loadPage(null, true);
  page.click();
  assert.equal(page.document.documentElement.dataset.theme, "dark");
  assert.equal(page.button.textContent, "Default");
  assert.equal(page.warnings.length, 2);
});

test("style picker applies a design, saves it, and restores the original", () => {
  const page = loadPage(null);
  const [creative, , , original] = page.styleButtons;

  creative.click();
  assert.equal(page.document.documentElement.dataset.style, "creative");
  assert.equal(creative.attributes["aria-pressed"], "true");
  assert.equal(original.attributes["aria-pressed"], "false");
  assert.equal(page.savedStyle(), "creative");

  original.click();
  assert.equal(page.document.documentElement.dataset.style, undefined);
  assert.equal(original.attributes["aria-pressed"], "true");
  assert.equal(page.savedStyle(), "");
});

test("Creative & warm folders collapse to tabs and expand inline in other styles", () => {
  const page = loadPage(null);
  assert.ok(page.highlightFolders.every((folder) => folder.open));
  page.styleButtons[0].click();
  assert.ok(page.highlightFolders.every((folder) => !folder.open));
  assert.ok(loadPage(null, false, "creative").highlightFolders.every((folder) => !folder.open));
  page.styleButtons[1].click();
  assert.ok(page.highlightFolders.every((folder) => folder.open));
  page.styleButtons[0].click();
  assert.ok(page.highlightFolders.every((folder) => !folder.open));
});

test("surprise chooses and saves each possible style", () => {
  for (const [random, style] of [
    [0, "creative"],
    [0.4, "bold"],
    [0.9, "minimal"]
  ]) {
    const page = loadPage(null, false, null, () => random);
    page.surpriseButton.click();
    assert.equal(page.document.documentElement.dataset.style, style);
    assert.equal(page.savedStyle(), style);
    assert.equal(page.styleButtons.find((button) => button.dataset.portfolioStyle === style).attributes["aria-pressed"], "true");
  }
});

test("style selection still works when storage is unavailable", () => {
  const page = loadPage(null, true);
  page.styleButtons[1].click();
  assert.equal(page.document.documentElement.dataset.style, "bold");
});

test("original design invites visitors to explore without a popup", () => {
  const page = loadPage(null);
  assert.equal(page.document.documentElement.dataset.style, undefined);
  assert.equal(page.stylePicker.hidden, true);
  assert.doesNotMatch(html, /<dialog class="style-quiz"/);
  assert.match(html, />Explore other looks<\/button>/);
  assert.match(html, /data-style-open aria-controls="style-picker" aria-expanded="false"/);
  assert.match(html, /data-style-surprise/);
});

test("style controls toggle the inline chooser", () => {
  const page = loadPage(null);
  page.openStyleButtons[0].click();
  assert.equal(page.stylePicker.hidden, false);
  assert.equal(page.openStyleButtons[1].attributes["aria-expanded"], "true");
  page.openStyleButtons[1].click();
  assert.equal(page.stylePicker.hidden, true);
  assert.equal(page.openStyleButtons[0].attributes["aria-expanded"], "false");
  assert.equal(page.document.documentElement.dataset.style, undefined);
});

test("returning visitors keep their selected palette with the chooser closed", () => {
  const page = loadPage(null, false, "creative");
  assert.equal(page.document.documentElement.dataset.style, "creative");
  assert.equal(page.stylePicker.hidden, true);
});

test("portrait styling is specific to each palette", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\.hero__photo\s*\{[^}]*border-radius:\s*50%/);
  assert.match(css, /\[data-style="creative"\] \.hero__caption\s*\{[^}]*font-family:\s*"Bradley Hand"/);
  assert.match(css, /\[data-style="bold"\] \.hero__photo\s*\{[^}]*border:\s*1px solid #D8CEBD/);
  assert.match(css, /\[data-style="bold"\] \.hero__photo a\s*\{[^}]*display:\s*grid/);
  assert.match(css, /\[data-style="minimal"\] \.hero__photo\s*\{[^}]*box-shadow:\s*none/);
});

test("portfolio typography uses only approved named fonts", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  const approved = new Set([
    "SF Pro", "SF Pro Text", "SF Pro Display", "SF Pro Rounded", "SF Compact",
    "New York", "SF Mono", "SF Arabic", "SF Armenian", "SF Georgian", "SF Hebrew",
    "Arial", "Arial Black", "Arial Narrow", "Arial Rounded MT Bold", "Avenir",
    "Avenir Next", "Avenir Next Condensed", "Futura", "Gill Sans", "Helvetica",
    "Helvetica Neue", "Optima", "Trebuchet MS", "Verdana", "American Typewriter",
    "Baskerville", "Bodoni 72", "Bodoni 72 Oldstyle", "Bodoni 72 Smallcaps",
    "Cochin", "Didot", "Georgia", "Hoefler Text", "Palatino", "Times New Roman",
    "Courier", "Courier New", "Menlo", "Academy Engraved LET", "Bradley Hand",
    "Chalkboard SE", "Chalkduster", "Copperplate", "Marker Felt", "Noteworthy",
    "Papyrus", "Party LET", "Savoye LET", "Snell Roundhand", "Zapfino",
    "serif", "sans-serif", "monospace", "inherit"
  ]);
  for (const [, value] of css.matchAll(/(?:font-family|--font-(?:sans|serif)):\s*([^;]+);/g)) {
    for (const family of value.split(",")) {
      const name = family.trim().replace(/^["']|["']$/g, "");
      assert.ok(approved.has(name) || /^var\(--font-(?:sans|serif)\)$/.test(name), `Unapproved font: ${name}`);
    }
  }
  for (const [, value] of css.matchAll(/(?:^|[;{])\s*font:\s*([^;]+);/gm)) {
    assert.equal(value.trim(), "inherit");
  }
});

test("each palette defines coordinated dot and stripe colors", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  for (const style of ["creative", "bold", "minimal"]) {
    const palette = css.match(new RegExp("\\[data-style=\"" + style + "\"\\] \\{([\\s\\S]*?)\\n\\}"));
    assert.ok(palette);
    assert.match(palette[1], /--approach-dot-brown:/);
    assert.match(palette[1], /--approach-dot-blue:/);
    assert.match(palette[1], /--color-light-brown:/);
    assert.match(palette[1], /--color-pastel-blue:/);
  }
});

test("calm palette removes patterned backgrounds and the name glow", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="minimal"\] #approach,\s*\[data-style="minimal"\] #work,\s*\[data-style="minimal"\] #skills\s*\{\s*background-image:\s*none;/);
  assert.match(css, /\[data-style="minimal"\] \.hero h1:hover\s*\{[^}]*-webkit-text-stroke:\s*0 transparent;[^}]*filter:\s*none;/);
});

test("calm palette logo points right", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="minimal"\] \.brand\s*\{[^}]*clip-path:\s*polygon\(0 0, 100% 50%, 0 100%\)/);
});

test("Creative & warm highlights use expandable labeled folders", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.equal((html.match(/<details class="highlight" open>/g) || []).length, 4);
  assert.match(html, /<summary class="highlight__tab">Reach<\/summary>/);
  assert.match(html, /<summary class="highlight__tab">Pipeline<\/summary>/);
  assert.match(css, /\[data-style="creative"\] \.highlight__tab\s*\{[^}]*width:\s*100%/);
  assert.match(css, /\[data-style="creative"\] \.highlight\[open\] \.highlight__tab/);
  assert.match(css, /\[data-style="creative"\] \.highlight__tab:focus-visible/);
  assert.doesNotMatch(css, /\[data-style="creative"\] \.highlights\s*\{[^}]*radial-gradient/);
});

test("Creative & warm uses the rosy pink, forest green and deep red palette", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="creative"\]\s*\{[^}]*--color-prussian-blue:\s*#572424;[^}]*--color-blue:\s*#464D3D;[^}]*--color-blush:\s*#C37D84/);
  assert.match(css, /\[data-style="creative"\] \.highlights\s*\{[^}]*background:\s*#C37D84/);
  assert.match(css, /\[data-style="creative"\] \.btn--primary,[^}]*background:\s*#C37D84/);
  assert.match(css, /\[data-style="creative"\]:not\(\[data-theme="dark"\]\)\s*\{[^}]*--color-cream:\s*#FAF0F0/);
  assert.match(css, /\[data-theme="dark"\]\[data-style="creative"\]\s*\{[^}]*--color-blue:\s*#D8DFB4/);
});

test("Bold & energetic balances its original teal and gold with reference accents", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  assert.match(css, /\[data-style="bold"\]\s*\{[^}]*--color-prussian-blue:\s*#092D2B;[^}]*--color-warm-mocha:\s*#85520D;[^}]*--color-blue:\s*#285F59;[^}]*--color-blush:\s*#D5B56D/);
  assert.match(css, /\.style-quiz__swatch--bold\s*\{[^}]*#092D2B[^}]*#D5B56D/);
  assert.match(css, /\[data-style="bold"\] \.case::before\s*\{[^}]*background:\s*#B39F84/);
  assert.match(css, /\[data-theme="dark"\]\[data-style="bold"\]\s*\{[^}]*--color-cream:\s*#0C0C00/);
});

test("Campus Dining gallery includes ReusePass and expressive styles exclude Minimal", () => {
  const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
  const campusDining = html.match(/<h3>Campus dining accounts<\/h3>([\s\S]*?)<\/article>/);

  assert.ok(campusDining);
  assert.match(campusDining[1], /src="ASSETS\/ReusePass\.png" alt="ReusePass program graphic"/);
  assert.match(css, /\[data-style="creative"\] \.case::before/);
  assert.match(css, /\[data-style="bold"\] \.case::before/);
  assert.doesNotMatch(css, /\[data-style="minimal"\] \.case::before/);
});

test("saved style is restored and unknown styles are ignored", () => {
  const savedPage = loadPage(null, false, "minimal");
  assert.equal(savedPage.document.documentElement.dataset.style, "minimal");
  assert.equal(savedPage.styleButtons[2].attributes["aria-pressed"], "true");

  const invalidPage = loadPage(null, false, "unexpected");
  assert.equal(invalidPage.document.documentElement.dataset.style, undefined);
  assert.equal(invalidPage.styleButtons[3].attributes["aria-pressed"], "true");
});
