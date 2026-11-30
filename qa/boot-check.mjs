#!/usr/bin/env node
/* Deterministic boot-overlay regressions: repeat visit, storage failure, reduced motion. */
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

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const introSrc = fs.readFileSync(path.join(root, "intro.js"), "utf8");

assert(
  /\.boot-intro\s*\{[^}]*display:\s*none\s*!important/.test(html),
  "inline CSS hides .boot-intro by default"
);
assert(
  /html\.booting\s+\.boot-intro:not\(\.is-done\)\s*\{[^}]*display:\s*flex\s*!important/.test(html),
  "inline CSS shows overlay only while html.booting and not is-done"
);
assert(
  /\.boot-intro\s*\{[\s\S]*?display:\s*none;/.test(css) &&
    /html\.booting\s+\.boot-intro\s*\{[\s\S]*?display:\s*flex;/.test(css),
  "styles.css hides overlay unless html.booting"
);
assert(/\.boot-intro\.is-done\s*\{[\s\S]*?display:\s*none\s*!important/.test(css), "is-done hides overlay");
assert(
  introSrc.includes('if (!root.classList.contains("booting")') &&
    introSrc.includes("revealNow()"),
  "intro.js dismisses overlay when not booting"
);

const prefsMatch = html.match(/<script id="site-prefs">\s*([\s\S]*?)<\/script>/);
assert(!!prefsMatch, "head preference script is present");
assert(!prefsMatch[1].includes("booting"), "preference script never starts the boot overlay");

function classList() {
  const set = new Set();
  return {
    _set: set,
    contains: (c) => set.has(c),
    add: (c) => set.add(c),
    remove: (c) => set.delete(c)
  };
}

function runPrefs(storage) {
  const rootClass = classList();
  const rootEl = { classList: rootClass, lang: "en" };
  let threw = false;
  try {
    vm.runInNewContext(prefsMatch[1], {
      document: { documentElement: rootEl },
      window: { localStorage: storage }
    });
  } catch (e) {
    threw = true;
  }
  return {
    threw,
    booting: rootClass.contains("booting"),
    dark: rootClass.contains("theme-dark"),
    matrix: rootClass.contains("matrix-mode"),
    zh: rootClass.contains("is-zh"),
    lang: rootEl.lang
  };
}

const fresh = runPrefs({ getItem: () => null, setItem() {} });
assert(!fresh.threw && !fresh.booting && !fresh.dark && !fresh.matrix, "a first visit stays on the light canvas");
assert(fresh.lang === "en" && !fresh.zh, "a first visit stays in English");

const dark = runPrefs({
  getItem: (k) => (k === "jeven-theme" ? "dark" : null),
  setItem() {}
});
assert(dark.dark && !dark.booting, "stored dark theme applies before paint");

const matrixOn = runPrefs({
  getItem: (k) => (k === "jeven-matrix" ? "1" : null),
  setItem() {}
});
assert(matrixOn.matrix && !matrixOn.booting, "stored matrix mode applies before paint without booting");

const zh = runPrefs({
  getItem: (k) => (k === "jeven-lang" ? "zh" : null),
  setItem() {}
});
assert(zh.zh && zh.lang === "zh-CN" && !zh.booting, "stored Chinese applies before paint");

const denied = runPrefs({
  getItem() {
    throw new Error("SecurityError");
  },
  setItem() {
    throw new Error("SecurityError");
  }
});
assert(!denied.threw && !denied.booting && !denied.dark, "storage failure leaves the default canvas up");

function createDom({ booting, reduce }) {
  const rootClass = classList();
  if (booting) rootClass.add("booting");
  const overlay = {
    classList: classList(),
    attrs: {},
    tabIndex: 0,
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
    focus() {}
  };
  const stream = { appendChild() {} };
  const shells = [
    { inert: false },
    { inert: false },
    { inert: false }
  ];
  const listeners = [];
  const document = {
    documentElement: { classList: rootClass },
    getElementById(id) {
      if (id === "boot-intro") return overlay;
      if (id === "boot-stream") return stream;
      return null;
    },
    querySelectorAll(sel) {
      if (sel.indexOf("site-header") !== -1) return shells;
      return [];
    },
    createElement() {
      return {
        className: "",
        setAttribute() {},
        textContent: "",
        appendChild() {}
      };
    }
  };
  const window = {
    matchMedia() {
      return {
        matches: !!reduce,
        addEventListener() {}
      };
    },
    sessionStorage: {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      }
    },
    addEventListener(type, fn, cap) {
      listeners.push({ type, fn, cap });
    },
    removeEventListener() {}
  };
  return { rootClass, overlay, shells, document, window, listeners };
}

function runIntro(dom) {
  const pendingTimeouts = [];
  const context = {
    document: dom.document,
    window: dom.window,
    location: { hash: "" },
    sessionStorage: dom.window.sessionStorage,
    requestAnimationFrame() {
      return 1;
    },
    cancelAnimationFrame() {},
    setTimeout(fn, ms) {
      pendingTimeouts.push({ fn, ms });
      return pendingTimeouts.length;
    },
    clearTimeout() {},
    performance: { now: () => 0 }
  };
  context.window.requestAnimationFrame = context.requestAnimationFrame;
  context.window.setTimeout = context.setTimeout;
  vm.runInNewContext(introSrc, context);
  return pendingTimeouts;
}

const repeatIntro = createDom({ booting: false, reduce: false });
runIntro(repeatIntro);
assert(!repeatIntro.rootClass.contains("booting"), "intro.js on repeat visit leaves html not booting");
assert(repeatIntro.overlay.classList.contains("is-done"), "intro.js marks overlay is-done on repeat visit");
assert(
  Object.prototype.hasOwnProperty.call(repeatIntro.overlay.attrs, "hidden"),
  "intro.js hides overlay on repeat visit"
);
assert(
  repeatIntro.shells.every((s) => s.inert === false),
  "intro.js leaves page interactive on repeat visit"
);

const storageFailPlay = createDom({ booting: true, reduce: false });
const timeouts = runIntro(storageFailPlay);
assert(storageFailPlay.rootClass.contains("booting"), "intro can start when storage writes will fail");
// skip immediately
const pointer = storageFailPlay.listeners.find((l) => l.type === "pointerdown");
assert(!!pointer, "skippable pointer handler is attached when intro plays");
pointer.fn();
assert(!storageFailPlay.rootClass.contains("booting"), "skip works even when sessionStorage set throws");
assert(storageFailPlay.overlay.classList.contains("is-done"), "skip dismisses overlay when storage set throws");
assert(
  storageFailPlay.shells.every((s) => s.inert === false),
  "skip restores interaction when storage set throws"
);
void timeouts;

const reduceIntro = createDom({ booting: true, reduce: true });
runIntro(reduceIntro);
assert(!reduceIntro.rootClass.contains("booting"), "intro.js reveals immediately when reduced motion");
assert(reduceIntro.overlay.classList.contains("is-done"), "reduced motion dismisses overlay");

// A repeat visitor can explicitly replay the original terminal without clearing storage.
const replayDom = createDom({ booting: false, reduce: false });
let replayClick;
const replayButton = { addEventListener(type, fn) { if (type === "click") replayClick = fn; } };
const findOriginal = replayDom.document.getElementById.bind(replayDom.document);
replayDom.document.getElementById = (id) => id === "boot-replay" ? replayButton : findOriginal(id);
replayDom.overlay.removeAttribute = (k) => { delete replayDom.overlay.attrs[k]; };
const replayTimers = runIntro(replayDom);
assert(!!replayClick, "repeat visitor has an explicit replay control");
replayClick();
assert(replayDom.rootClass.contains("booting"), "replay enters terminal mode despite repeat-visit skip");
assert(!replayDom.overlay.classList.contains("is-done"), "replay clears the completed overlay state");
assert(!("hidden" in replayDom.overlay.attrs), "replay unhides the overlay");
assert(replayDom.shells.every((shell) => shell.inert), "replay temporarily makes background content inert");
const replaySafety = replayTimers.find((timer) => timer.ms === 8000);
assert(!!replaySafety, "replay retains an independent safety timeout");
replaySafety.fn();
assert(!replayDom.rootClass.contains("booting"), "replay safety timeout exits terminal mode");
assert(replayDom.shells.every((shell) => !shell.inert), "replay safety timeout restores page interaction");
assert(introSrc.includes("matrix_rain.ko") && introSrc.includes("follow the white rabbit."), "original terminal choreography and module line retained");
assert(html.includes('id="boot-replay"') && html.includes("重播终端入场"), "replay control is present in both languages");
assert(css.includes('"VT323"') && css.includes("top: max(14vh, 4.25rem)"), "original terminal typography and upper-screen placement restored");

console.log("BOOT_PASS " + ok.length);
if (fail.length) {
  console.error("BOOT_FAIL " + fail.length);
  for (const item of fail) console.error(" - " + item);
  process.exit(1);
}
console.log("Boot overlay checks passed.");
export { ok, fail };
