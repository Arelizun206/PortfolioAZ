const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const bootstrap = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const script = fs.readFileSync(path.join(root, "style.js"), "utf8");

function loadPage(savedTheme, storageBlocked = false, savedStyle = null, random = Math.random, welcomed = null) {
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
  const styleChoicesContainer = { hidden: true };
  const styleDialog = {
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    setAttribute(name) { if (name === "open") this.open = true; },
    removeAttribute(name) { if (name === "open") this.open = false; },
  };
  const stylePicker = { hidden: true, scrollIntoView() {} };
  const openStyleButtons = [0, 1].map(() => ({
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, callback) {
      if (name === "click") this.clickHandler = callback;
    },
    click() { this.clickHandler({ preventDefault() {} }); }
  }));
  const closeStyleButton = { addEventListener(name, callback) { if (name === "click") this.clickHandler = callback; }, click() { this.clickHandler(); } };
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
      if (key === "portfolio-style-welcomed") return welcomed;
      return null;
    },
    setItem(key, value) {
      if (storageBlocked) throw new Error("Storage blocked");
      if (key === "portfolio-theme") savedTheme = value;
      if (key === "portfolio-style") savedStyle = value;
      if (key === "portfolio-style-welcomed") welcomed = value;
    }
  };
  const document = {
    documentElement: { dataset: {} },
    querySelector(selector) {
      if (selector === ".theme-toggle") return button;
      if (selector === "[data-style-choices]") return styleChoicesContainer;
      if (selector === ".style-quiz") return styleDialog;
      if (selector === "[data-style-close]") return closeStyleButton;
      if (selector === "#style-picker") return stylePicker;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "[data-style-open]") return openStyleButtons;
      if (selector === "[data-style-surprise]") return [surpriseButton];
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
    document, button, attributes, warnings, styleButtons, styleChoicesContainer, surpriseButton, styleDialog, stylePicker, openStyleButtons, closeStyleButton,
    click: () => click(), saved: () => savedTheme, savedStyle: () => savedStyle, welcomed: () => welcomed
  };
}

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

test("results ticker duplicates content accessibly and can be paused and resumed", () => {
  const classes = new Set();
  const clone = {
    classList: { add(name) { classes.add(name); } },
    setAttribute(name, value) { this[name] = value; }
  };
  const track = { append(node) { this.copy = node; } };
  const toggle = {
    hidden: true,
    addEventListener(name, callback) { this.click = callback; }
  };
  const highlights = {
    classList: {
      add(name) { classes.add(name); },
      toggle(name) {
        if (classes.has(name)) { classes.delete(name); return false; }
        classes.add(name);
        return true;
      }
    },
    querySelector(selector) {
      return {
        ".highlights__track": track,
        ".highlights__grid": { cloneNode() { return clone; } },
        ".highlights__toggle": toggle
      }[selector];
    }
  };
  const document = {
    querySelector(selector) { return selector === ".highlights" ? highlights : null; },
    querySelectorAll() { return []; }
  };
  vm.runInNewContext(script, { document });
  assert.equal(track.copy, clone);
  assert.equal(clone["aria-hidden"], "true");
  assert.equal(toggle.hidden, false);
  assert.ok(classes.has("highlights--animated"));
  toggle.click();
  assert.ok(classes.has("highlights--paused"));
  assert.equal(toggle.textContent, "Play results");
  toggle.click();
  assert.equal(classes.has("highlights--paused"), false);
  assert.equal(toggle.textContent, "Pause results");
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
  assert.match(css, /\.highlights__copy,\s*\.highlights__toggle\s*\{\s*display:\s*none;/);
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
  assert.equal(page.warnings.length, 3);
});

test("style quiz applies a design, saves it, and restores the original", () => {
  const page = loadPage(null);
  const [creative, , , original] = page.styleButtons;

  assert.equal(page.styleChoicesContainer.hidden, false);
  assert.equal(page.styleDialog.open, true);
  creative.click();
  assert.equal(page.styleDialog.open, false);
  assert.equal(page.document.documentElement.dataset.style, "creative");
  assert.equal(creative.attributes["aria-pressed"], "true");
  assert.equal(original.attributes["aria-pressed"], "false");
  assert.equal(page.savedStyle(), "creative");

  original.click();
  assert.equal(page.document.documentElement.dataset.style, undefined);
  assert.equal(original.attributes["aria-pressed"], "true");
  assert.equal(page.savedStyle(), "");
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

test("greeting and style choices come before the portfolio", () => {
  assert.ok(html.indexOf('id="style-quiz"') < html.indexOf('class="hero"'));
  assert.match(html, /<dialog class="style-quiz" id="style-quiz"/);
  assert.match(html, /Choose a color palette to explore/);
  assert.match(html, /data-style-open aria-controls="style-picker" aria-expanded="false"/);
  assert.match(html, /data-style-surprise/);
});

test("style controls toggle an inline chooser without reopening the welcome", () => {
  const page = loadPage(null);
  page.closeStyleButton.click();
  assert.equal(page.styleDialog.open, false);
  page.openStyleButtons[0].click();
  assert.equal(page.styleDialog.open, false);
  assert.equal(page.stylePicker.hidden, false);
  assert.equal(page.openStyleButtons[1].attributes["aria-expanded"], "true");
  page.openStyleButtons[1].click();
  assert.equal(page.stylePicker.hidden, true);
  assert.equal(page.openStyleButtons[0].attributes["aria-expanded"], "false");
  assert.equal(page.document.documentElement.dataset.style, undefined);
});

test("welcome is remembered even when dismissed without a palette choice", () => {
  const firstVisit = loadPage(null);
  assert.equal(firstVisit.styleDialog.open, true);
  assert.equal(firstVisit.welcomed(), "true");
  firstVisit.closeStyleButton.click();
  const returningVisit = loadPage(null, false, firstVisit.savedStyle(), Math.random, firstVisit.welcomed());
  assert.equal(returningVisit.styleDialog.open, false);
});

test("existing palette preferences do not trigger the welcome", () => {
  assert.equal(loadPage(null, false, "creative").styleDialog.open, false);
  assert.equal(loadPage(null, false, "").styleDialog.open, false);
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

test("saved style is restored and unknown styles are ignored", () => {
  const savedPage = loadPage(null, false, "minimal");
  assert.equal(savedPage.document.documentElement.dataset.style, "minimal");
  assert.equal(savedPage.styleButtons[2].attributes["aria-pressed"], "true");

  const invalidPage = loadPage(null, false, "unexpected");
  assert.equal(invalidPage.document.documentElement.dataset.style, undefined);
  assert.equal(invalidPage.styleButtons[3].attributes["aria-pressed"], "true");
});
