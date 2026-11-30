#!/usr/bin/env node
/* Theme and Matrix toggles persist, and a storage failure still flips the class. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fail = [];
const ok = [];
function assert(cond, msg) {
  if (cond) ok.push(msg);
  else fail.push(msg);
}

function classList() {
  const set = new Set();
  return {
    contains: (name) => set.has(name),
    add: (name) => set.add(name),
    remove: (name) => set.delete(name),
    toggle(name, on) {
      const next = on === undefined ? !set.has(name) : !!on;
      if (next) set.add(name);
      else set.delete(name);
      return next;
    }
  };
}

function button(attr) {
  const attrs = {};
  attrs[attr] = "";
  const node = {
    getAttribute(key) {
      return Object.prototype.hasOwnProperty.call(attrs, key) ? attrs[key] : null;
    },
    setAttribute(key, value) {
      attrs[key] = String(value);
    },
    classList: classList(),
    closest(sel) {
      return sel.indexOf(attr) !== -1 ? node : null;
    }
  };
  return node;
}

function harness(store) {
  const themeBtn = button("data-theme-toggle");
  const matrixBtn = button("data-matrix-toggle");
  const rootClass = classList();
  const listeners = {};
  const document = {
    documentElement: { classList: rootClass, lang: "en" },
    readyState: "complete",
    querySelectorAll(sel) {
      if (sel === "[data-theme-toggle]") return [themeBtn];
      if (sel === "[data-matrix-toggle]") return [matrixBtn];
      return [];
    },
    addEventListener(type, fn) {
      (listeners[type] || (listeners[type] = [])).push(fn);
    },
    dispatchEvent(event) {
      const list = listeners[event.type] || [];
      for (let i = 0; i < list.length; i++) list[i](event);
      return true;
    },
    getElementById() {
      return null;
    }
  };
  return { document, rootClass, themeBtn, matrixBtn, listeners };
}

const src = fs.readFileSync(path.join(root, "theme.js"), "utf8");
const store = { data: {}, getItem(key) { return this.data[key] == null ? null : this.data[key]; }, setItem(key, value) { this.data[key] = String(value); } };
const context = {
  window: {},
  document: undefined,
  localStorage: store,
  CustomEvent: function CustomEvent(name, init) {
    this.type = name;
    this.detail = init && init.detail;
  }
};
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(src, context);
const api = context.JevenTheme;
assert(!!api && api.THEME_KEY === "jeven-theme" && api.MATRIX_KEY === "jeven-matrix", "theme keys are stable");

const fresh = harness();
api.mount(fresh.document);
assert(!fresh.rootClass.contains("theme-dark"), "missing preference stays on the light canvas");
assert(!fresh.rootClass.contains("matrix-mode"), "matrix mode stays off until chosen");
assert(fresh.themeBtn.getAttribute("aria-pressed") === "false", "theme toggle reports light");

fresh.listeners.click[0]({ target: fresh.themeBtn });
assert(fresh.rootClass.contains("theme-dark"), "theme button switches to dark");
assert(store.data["jeven-theme"] === "dark", "dark theme is stored");
fresh.listeners.click[0]({ target: fresh.themeBtn });
assert(!fresh.rootClass.contains("theme-dark") && store.data["jeven-theme"] === "light", "theme button returns to light");

fresh.listeners.click[0]({ target: fresh.matrixBtn });
assert(fresh.rootClass.contains("matrix-mode"), "matrix button turns the easter egg on");
assert(store.data["jeven-matrix"] === "1", "matrix mode is stored");
const saw = [];
fresh.document.addEventListener("jeven:matrix", (event) => saw.push(event.detail.on));
fresh.listeners.click[0]({ target: fresh.matrixBtn });
assert(!fresh.rootClass.contains("matrix-mode") && saw[0] === false, "turning matrix off notifies the rain");

const throwing = {
  getItem() { return null; },
  setItem() { throw new Error("blocked"); }
};
const blocked = harness();
const blockedContext = {
  window: {},
  document: undefined,
  localStorage: throwing,
  CustomEvent: context.CustomEvent
};
blockedContext.window = blockedContext;
blockedContext.globalThis = blockedContext;
vm.createContext(blockedContext);
vm.runInContext(src, blockedContext);
blockedContext.JevenTheme.mount(blocked.document);
blocked.listeners = null;
const clicks = [];
blocked.document.addEventListener = function (type, fn) {
  if (type === "click") clicks.push(fn);
};
blockedContext.JevenTheme.mount(blocked.document);
clicks[0]({ target: blocked.themeBtn });
assert(blocked.rootClass.contains("theme-dark"), "theme still switches when storage set throws");

const restored = harness();
store.data["jeven-theme"] = "dark";
store.data["jeven-matrix"] = "1";
api.mount(restored.document);
assert(restored.rootClass.contains("theme-dark") && restored.rootClass.contains("matrix-mode"), "mount restores both stored preferences");
assert(!restored.rootClass.contains("booting"), "theme mount never starts the boot overlay");

console.log("THEME_PASS " + ok.length);
if (fail.length) {
  console.error("THEME_FAIL " + fail.length);
  for (const item of fail) console.error(" - " + item);
  process.exit(1);
}
console.log("Theme checks passed.");
