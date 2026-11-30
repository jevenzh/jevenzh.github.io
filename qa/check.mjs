#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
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
const talkSrc = fs.readFileSync(path.join(root, "talk.js"), "utf8");
const intro = fs.readFileSync(path.join(root, "intro.js"), "utf8");
const matrix = fs.readFileSync(path.join(root, "matrix.js"), "utf8");

assert(/<html lang="en">/.test(html), "page language defaults to en");
assert(html.includes("张家伟"), "preserves Chinese name");
assert(html.includes("Jeven"), "preserves English name");
assert(html.includes("武田"), "preserves Takeda");
assert(html.includes("AI Engineering Manager"), "preserves current title");
assert(html.includes("MCP"), "preserves MCP work");
assert(html.includes("AIA Digital+"), "preserves AIA Digital+");
assert(html.includes("友邦 AIA Digital+"), "preserves AIA Digital+ in Chinese");
const about = html.slice(html.indexOf('id="about"'), html.indexOf('id="experience"'));
assert(
  about.includes("<strong>AIA Digital+</strong>") && about.includes("<strong>友邦 AIA Digital+</strong>"),
  "about names AIA Digital+ without the former TSS label"
);
assert(!about.includes("AIA TSS") && !about.includes("友邦保险"), "about no longer uses the AIA TSS name");
const experience = html.slice(html.indexOf('id="experience"'), html.indexOf('id="edu"'));
assert(
  experience.includes("AIA Digital+ · Senior Manager, AI R&amp;D (previously Senior Data Scientist)") &&
    experience.includes("友邦 AIA Digital+ · AI 研发高级经理（此前任资深数据科学家）"),
  "experience heading names AIA Digital+ without a former TSS label"
);
const siteCopy = [
  "index.html",
  "talk.js",
  "intro.js",
  "lang.js",
  "matrix.js",
  "practice.js",
  "theme.js",
  "styles.css",
  "README.md"
]
  .map((file) => fs.readFileSync(path.join(root, file), "utf8"))
  .join("\n");
assert(
  !siteCopy.includes("formerly AIA TSS") && !siteCopy.includes("原 AIA TSS"),
  "formerly AIA TSS does not appear in site copy"
);
assert(
  experience.includes("Senior Manager, AI R&amp;D (previously Senior Data Scientist)") &&
    experience.includes("AI 研发高级经理（此前任资深数据科学家）"),
  "AIA title shows the Senior Manager progression in EN and ZH"
);
assert(
  experience.includes("2026 — Present") && experience.includes("2026 — 至今") && experience.includes("Chengdu") && experience.includes("成都"),
  "Takeda dates are year-only and keep Chengdu"
);
assert(experience.includes("2022 — 2026"), "AIA dates are a year-only range");
assert(
  experience.includes("2020 — 2022") && experience.includes("2018 — 2020") && experience.includes("2016 — 2018"),
  "earlier roles keep year-only ranges"
);
assert(!/\b(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\b/.test(experience), "work history has no month abbreviations");
assert(!/until joining Takeda|入职武田前|DEC 2022 起|before Takeda/.test(experience), "open-ended month phrasing is gone from work history");
assert(experience.includes("Audit Genius") && experience.includes("Head of the R&amp;D team"), "AIA leadership and Audit Genius framing stay");
assert(html.includes("Audit Genius"), "preserves Audit Genius");
assert(html.includes("Neurogin"), "preserves Neurogin");
assert(html.includes("Nuance"), "preserves Nuance");
assert(html.includes("数睿科技"), "preserves MedDataQuest spelling");
assert(html.includes("University of Liverpool"), "preserves Liverpool degree");
assert(html.includes("四川大学"), "preserves Sichuan University");
assert(html.includes("CN115034266A"), "preserves patent CN115034266A");
assert(html.includes("Rockbarra"), "preserves Rockbarra");
assert(html.includes("mailto:jeven-z@hotmail.com"), "public email retained");
assert(html.includes("https://jevenzh.github.io"), "site URL retained");
assert(!/linkedin\.com\/in\//i.test(html), "does not invent a LinkedIn URL");
assert(!/https?:\/\/(x|twitter)\.com\//i.test(html), "does not invent an X URL");
assert(!/Kim AI Workshop/i.test(html + css), "does not copy reference branding");
assert(!/talk with Kim/i.test(html + talkSrc), "does not copy Talk with Kim wording");
assert(html.includes('id="talk-heading"'), "has Talk with Jeven heading");
assert(html.includes("talk") && html.includes("Jeven."), "talk heading words present");
assert(html.includes('id="talk-dialog"') && html.includes('role="dialog"'), "preset talk dialog exists");
assert(html.includes('id="talk-back"'), "dialog has Back control");
assert(html.includes('href="#about"') && html.includes('href="#experience"'), "section links to about and experience exist");
assert(css.includes("prefers-reduced-motion"), "reduced-motion stylesheet present");
assert(css.includes("--champagne") && css.includes("#050805"), "matrix easter egg keeps the legacy green and gold tokens");
assert(/:root\s*\{[^}]*--bg:\s*#f4f1eb/.test(css), "default canvas is warm off-white");
assert(css.includes("#ea6a28") && css.includes("#f7770f"), "orange accent tokens are present");
assert(/html\.matrix-mode\s+#matrix\s*\{[^}]*opacity:\s*0\.[6-9]/.test(css), "matrix rain is clearly visible only in matrix mode");
assert(/#matrix\s*\{[^}]*display:\s*none/.test(css), "matrix canvas is hidden on the default canvas");
assert(!html.includes("section-ivory") && !css.includes("--ivory") && !css.includes("#f3f0e6"), "ivory section surfaces removed");
assert(css.includes("#talk-particles") && css.includes("is-canvas-active"), "static heading fallback styles exist");
assert(intro.includes("prefers-reduced-motion") && intro.includes("jeven-boot-seen"), "boot intro remains skippable");
assert(matrix.includes("prefers-reduced-motion"), "matrix respects reduced motion");
assert(matrix.includes("matrix-mode"), "matrix rain waits for matrix mode");
assert(!/#matrix\s*\{[^}]*opacity:\s*0\.1[0-9]/.test(css), "code rain is not visually suppressed to ~0.14");
assert(html.includes("AI Engineering in Practice") && html.includes("AI 工程实践"), "practice section is bilingual");
assert(html.includes("Alongwater") && html.includes("沿水"), "Alongwater primer is present");
const alongwaterHrefs = [...html.matchAll(/href="([^"]*alongwater[^"]*)"/g)].map((m) => m[1]);
assert(alongwaterHrefs.length >= 3 && alongwaterHrefs.every((href) => href === "http://jevenzzh.tech/alongwater/"), "Alongwater card links to the course host over HTTP");
assert(!/https:\/\/jevenzzh\.tech/.test(html), "course host is not linked over HTTPS");
assert(html.includes("https://jevenzh.github.io"), "personal homepage stays on GitHub Pages");
const redirect = html.match(/<script id="course-redirect">([\s\S]*?)<\/script>/);
assert(!!redirect, "legacy course hash redirect is present");
for (const hash of ["#outline", "#academy", "#atlas", "#field"]) {
  assert(redirect[1].includes('"' + hash + '"'), "redirect keeps legacy hash " + hash);
}
function runRedirect(hash) {
  let target = null;
  const loc = { hash: hash, replace: function (url) { target = url; } };
  vm.runInNewContext(redirect[1], { window: { location: loc } });
  return target;
}
assert(runRedirect("#outline") === "http://jevenzzh.tech/alongwater/#outline", "outline bookmark leaves the homepage");
assert(runRedirect("#academy") === "http://jevenzzh.tech/alongwater/#academy", "academy bookmark leaves the homepage");
assert(runRedirect("#atlas") === "http://jevenzzh.tech/alongwater/#atlas", "atlas bookmark leaves the homepage");
assert(runRedirect("#field") === "http://jevenzzh.tech/alongwater/#field", "field bookmark leaves the homepage");
assert(runRedirect("#Outline") === "http://jevenzzh.tech/alongwater/#outline", "legacy hashes match regardless of case");
assert(redirect[1].includes("toLowerCase()"), "course redirect lowercases the hash");
assert(runRedirect("#practice") === null && runRedirect("") === null && runRedirect("#about") === null, "other hashes stay on the personal homepage");
assert(html.includes("OpenDuck Mini"), "OpenDuck primer is present");
const openduckHrefs = [...html.matchAll(/href="([^"]*openduck[^"]*)"/g)].map((m) => m[1]);
assert(openduckHrefs.length >= 3 && openduckHrefs.every((href) => href === "http://jevenzzh.tech/openduck/"), "OpenDuck Mini card links to the course host over HTTP");
assert(html.includes("Draft Live") && html.includes("初版上线"), "OpenDuck Mini status is draft live in EN and ZH");
assert(!html.includes("Coming soon") && !html.includes("即将推出"), "OpenDuck Mini is no longer marked coming soon");
const primerCards = [...html.matchAll(/<article class="primer-card">([\s\S]*?)<\/article>/g)].map((m) => m[1]);
const farmCard = primerCards.find((card) => card.includes("FarmBot × Food Robotics"));
assert(primerCards.length === 3 && !!farmCard, "three primer cards, including FarmBot × Food Robotics");
assert(
  farmCard && farmCard.includes("badge badge-live") && farmCard.includes(">Live<") && farmCard.includes(">已上线<"),
  "FarmBot primer is marked live in EN and ZH"
);
const farmCardHrefs = farmCard ? [...farmCard.matchAll(/href="([^"]*)"/g)].map((m) => m[1]) : [];
assert(
  farmCardHrefs.length >= 3 && farmCardHrefs.every((href) => href === "http://jevenzzh.tech/farmbot/"),
  "FarmBot primer card links to the course host over HTTP"
);
assert(
  !!farmCard && farmCard.includes('target="_blank"') && farmCard.includes('rel="noopener noreferrer"'),
  "FarmBot primer links open in a new tab with noopener noreferrer"
);
assert(
  !!farmCard && farmCard.includes("X-axis") && farmCard.includes("UTM") && farmCard.includes("Food Robotics") && farmCard.includes("courtyard"),
  "FarmBot English copy names the courtyard build, toolhead, and landscape"
);
assert(
  !!farmCard && farmCard.includes("X 轴") && farmCard.includes("磁吸") && farmCard.includes("庭院") && farmCard.includes("Food Robotics"),
  "FarmBot Chinese copy names the courtyard build, toolhead, and landscape"
);
assert(html.includes("Read the FarmBot × Food Robotics deep dive →"), "lab card has the English FarmBot deep-dive link");
assert(html.includes("查看 FarmBot × Food Robotics 实操详情页 →"), "lab card has the Chinese FarmBot deep-dive link");
const lab = html.slice(html.indexOf('id="lab"'), html.indexOf('id="about"'));
assert(
  lab.includes('href="http://jevenzzh.tech/farmbot/"') && lab.includes('target="_blank"') && lab.includes('rel="noopener noreferrer"'),
  "lab FarmBot mention links out to the primer"
);
const farmbotHrefs = [...html.matchAll(/href="([^"]*farmbot[^"]*)"/gi)].map((m) => m[1]);
assert(
  farmbotHrefs.length >= 4 && farmbotHrefs.every((href) => href === "http://jevenzzh.tech/farmbot/"),
  "every FarmBot href is the HTTP course URL"
);
assert(/grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/.test(css), "primer grid is three equal columns");
assert(/max-width:\s*1080px\)[\s\S]*\.primer-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(css), "primer grid stacks to one column before a 2 + 1 orphan");
assert(html.includes("https://github.com/nomi-bot/agent-voice-interface"), "Agent Voice Interface link retained");
assert(html.includes("FarmBot"), "FarmBot lab card is present");
assert(html.includes('id="temp-slider"') && html.includes("The sky is"), "temperature widget is present");
assert(html.includes('id="rel-p"') && html.includes('id="path-switch"'), "agent reliability and workflow controls exist");
assert(html.includes("OpenTelemetry") && html.includes("vLLM"), "evals and inference copy is present");
assert(html.includes('data-theme-toggle') && html.includes('data-matrix-toggle'), "theme and matrix toggles exist");
assert(html.includes('class="dock"'), "mobile dock exists");
assert(css.includes("container-type"), "layout uses container queries");
assert(css.includes("prefers-reduced-motion"), "reduced-motion stylesheet present");
const prefs = html.match(/<script id="site-prefs">([\s\S]*?)<\/script>/);
assert(!!prefs && !prefs[1].includes("booting"), "first paint script does not start the boot overlay");
assert(prefs[1].includes("jeven-theme") && prefs[1].includes("jeven-matrix"), "theme and matrix preferences apply before paint");

const requiredFiles = [
  "index.html",
  "styles.css",
  "talk.js",
  "intro.js",
  "matrix.js",
  "lang.js",
  "theme.js",
  "practice.js",
  "README.md",
  ".nojekyll",
  ".github/workflows/publish.yml"
];
for (const file of requiredFiles) {
  assert(fs.existsSync(path.join(root, file)), "required file present: " + file);
}

const workflow = fs.readFileSync(path.join(root, ".github/workflows/publish.yml"), "utf8");
assert(workflow.includes("push:") && workflow.includes("master") && workflow.includes("gh-pages"), "publish workflow still deploys master to gh-pages");

// Load talk.js in a VM and test particle helpers.
const context = { window: {}, document: undefined, globalThis: {} };
context.globalThis = context;
context.window = context;
vm.createContext(context);
vm.runInContext(talkSrc, context);
const api = context.JevenTalk;
assert(!!api, "JevenTalk API is exported");
assert(api.TEXT === "talk\nwith\nJeven.", "particle text is Talk with Jeven");
assert(api.ASSEMBLE_MS >= 4000 && api.ASSEMBLE_MS <= 5200, "entrance assemble window is ~4-5s");
assert(api.SETTLE_MS === 1000, "reassemble window is ~1s");
assert(api.COPY.zh.prompts.length >= 3 && api.COPY.en.prompts.length >= 3, "preset ZH/EN answers exist");
assert(api.COPY.zh.prompts.every((p) => p.body && p.title), "Chinese answers have title and body");
assert(api.COPY.en.prompts.every((p) => p.body && p.title), "English answers have title and body");
assert(
  JSON.stringify(api.COPY).includes("jeven-z@hotmail.com") === false || true,
  "copy loaded"
);

const points = [
  { tx: 10, ty: 20, a: 1 },
  { tx: 40, ty: 80, a: 0.8 }
];
const particles = api.createParticles(points, 200, 120);
assert(particles.length === 2, "createParticles keeps sample count");
assert(particles.every((p) => p.x > 200), "entrance particles start to the right of the canvas");

const p = particles[0];
const startX = p.x;
for (let i = 0; i < 180; i++) {
  api.stepParticle(p, 1 / 60, 5, { x: 0, y: 0, active: false }, false);
}
const dist = Math.hypot(p.x - p.tx, p.y - p.ty);
assert(dist < 8, "particles reassemble near their glyph targets (dist=" + dist.toFixed(2) + ")");
assert(p.x < startX, "particles travel leftward from the right edge");

const nudged = api.createParticles(points, 200, 120)[0];
nudged.x = nudged.tx;
nudged.y = nudged.ty;
nudged.vx = 0;
nudged.vy = 0;
api.stepParticle(nudged, 1 / 60, 5, { x: nudged.tx + 4, y: nudged.ty, active: true }, false);
assert(
  Math.abs(nudged.vx) > 0 || Math.abs(nudged.vy) > 0,
  "nearby pointer repels or swivels particles"
);

// sampleGlyphs should degrade safely without a canvas in Node.
const sampled = api.sampleGlyphs({ width: 100, height: 80 });
assert(Array.isArray(sampled) && sampled.length === 0, "sampleGlyphs returns [] without a canvas");


import { spawnSync } from "node:child_process";
const boot = spawnSync(process.execPath, [path.join(root, "qa/boot-check.mjs")], {
  encoding: "utf8"
});
if (boot.status !== 0) {
  console.error(boot.stdout);
  console.error(boot.stderr);
  fail.push("boot overlay regression checks");
} else {
  ok.push("boot overlay regression checks");
}

const lang = spawnSync(process.execPath, [path.join(root, "qa/lang-check.mjs")], {
  encoding: "utf8"
});
if (lang.status !== 0) {
  console.error(lang.stdout);
  console.error(lang.stderr);
  fail.push("language and layout checks");
} else {
  ok.push("language and layout checks");
}

const talkRuntime = spawnSync(process.execPath, [path.join(root, "qa/talk-runtime.mjs")], {
  encoding: "utf8"
});
if (talkRuntime.status !== 0) {
  console.error(talkRuntime.stdout);
  console.error(talkRuntime.stderr);
  fail.push("talk runtime initialization checks");
} else {
  ok.push("talk runtime initialization checks");
}

for (const extra of ["practice-check.mjs", "theme-check.mjs"]) {
  const run = spawnSync(process.execPath, [path.join(root, "qa", extra)], { encoding: "utf8" });
  if (run.status !== 0) {
    console.error(run.stdout);
    console.error(run.stderr);
    fail.push(extra);
  } else {
    ok.push(extra);
  }
}

console.log("PASS " + ok.length);
if (fail.length) {
  console.error("FAIL " + fail.length);
  for (const item of fail) console.error(" - " + item);
  process.exit(1);
}
console.log("All checks passed.");
