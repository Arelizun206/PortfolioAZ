const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const bootstrap = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const script = fs.readFileSync(path.join(root, "style.js"), "utf8");

function loadPage(savedTheme, storageBlocked = false) {
  const attributes = {};
  const warnings = [];
  let click;
  const button = {
    hidden: true,
    setAttribute(name, value) { attributes[name] = value; },
    addEventListener(name, callback) {
      if (name === "click") click = callback;
    }
  };
  const storage = {
    getItem() {
      if (storageBlocked) throw new Error("Storage blocked");
      return savedTheme;
    },
    setItem(key, value) {
      if (storageBlocked) throw new Error("Storage blocked");
      assert.equal(key, "portfolio-theme");
      savedTheme = value;
    }
  };
  const document = {
    documentElement: { dataset: {} },
    querySelector(selector) {
      return selector === ".theme-toggle" ? button : null;
    },
    querySelectorAll() { return []; }
  };
  const context = vm.createContext({
    document,
    localStorage: storage,
    console: { warn(message) { warnings.push(message); } }
  });
  vm.runInContext(bootstrap, context);
  vm.runInContext(script, context);
  return { document, button, attributes, warnings, click: () => click(), saved: () => savedTheme };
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
