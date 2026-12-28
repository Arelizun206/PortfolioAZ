const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const bootstrap = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const script = fs.readFileSync(path.join(root, "style.js"), "utf8");

function loadPage(savedTheme, storageBlocked = false, savedStyle = null) {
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
  const styleStatus = { textContent: "" };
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
      return key === "portfolio-theme" ? savedTheme : savedStyle;
    },
    setItem(key, value) {
      if (storageBlocked) throw new Error("Storage blocked");
      if (key === "portfolio-theme") savedTheme = value;
      if (key === "portfolio-style") savedStyle = value || null;
    }
  };
  const document = {
    documentElement: { dataset: {} },
    querySelector(selector) {
      if (selector === ".theme-toggle") return button;
      if (selector === "[data-style-status]") return styleStatus;
      return null;
    },
    querySelectorAll(selector) {
      return selector === "[data-portfolio-style]" ? styleButtons : [];
    },
  };
  const context = vm.createContext({
    document,
    localStorage: storage,
    console: { warn(message) { warnings.push(message); } }
  });
  vm.runInContext(bootstrap, context);
  vm.runInContext(script, context);
  return {
    document, button, attributes, warnings, styleButtons, styleStatus,
    click: () => click(), saved: () => savedTheme, savedStyle: () => savedStyle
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

test("style quiz applies a design, saves it, and restores the original", () => {
  const page = loadPage(null);
  const [creative, , , original] = page.styleButtons;

  creative.click();
  assert.equal(page.document.documentElement.dataset.style, "creative");
  assert.equal(creative.attributes["aria-pressed"], "true");
  assert.equal(original.attributes["aria-pressed"], "false");
  assert.equal(page.savedStyle(), "creative");
  assert.equal(page.styleStatus.textContent, "Creative & warm style applied.");

  original.click();
  assert.equal(page.document.documentElement.dataset.style, undefined);
  assert.equal(original.attributes["aria-pressed"], "true");
  assert.equal(page.savedStyle(), null);
  assert.equal(page.styleStatus.textContent, "Original portfolio design restored.");
});

test("saved style is restored and unknown styles are ignored", () => {
  const savedPage = loadPage(null, false, "minimal");
  assert.equal(savedPage.document.documentElement.dataset.style, "minimal");
  assert.equal(savedPage.styleButtons[2].attributes["aria-pressed"], "true");

  const invalidPage = loadPage(null, false, "unexpected");
  assert.equal(invalidPage.document.documentElement.dataset.style, undefined);
  assert.equal(invalidPage.styleButtons[3].attributes["aria-pressed"], "true");
});
