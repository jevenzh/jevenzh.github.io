#!/usr/bin/env node
/* Temperature math, step reliability, and the five-pillar copy. */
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
const src = fs.readFileSync(path.join(root, "practice.js"), "utf8");
const context = { window: {}, document: undefined, globalThis: {} };
context.window = context;
context.globalThis = context;
vm.createContext(context);
vm.runInContext(src, context);
const api = context.JevenPractice;

assert(!!api && typeof api.distribute === "function", "JevenPractice.distribute is exported");
const expected = [0.62, 0.15, 0.09, 0.06, 0.01, 0.07];
const base = api.distribute(1);
assert(base.length === expected.length, "distribution keeps every token");
assert(
  base.every((p, i) => Math.abs(p - expected[i]) < 1e-9),
  "temperature 1 restores blue 62 / clear 15 / dark 9 / cloudy 6 / falling 1 / other 7"
);
const cold = api.distribute(0.2);
assert(cold[0] > 0.9, "low temperature peaks on blue (" + cold[0].toFixed(3) + ")");
const hot = api.distribute(2);
const spread = (rows) => Math.max.apply(null, rows) - Math.min.apply(null, rows);
assert(spread(hot) < spread(cold), "raising temperature flattens the distribution");
assert(hot[0] < 0.45, "high temperature stops blue from dominating");
const rel = api.reliability(0.95, 10);
assert(rel > 0.59 && rel < 0.6, "0.95^10 is about 60% (" + rel + ")");
assert(api.formatPct(0.62, 1) === "62%", "reference probability renders as 62%");
assert(api.formatPct(rel, 1) === "59.9%", "compounded reliability renders as 59.9%");

const lines = [
  "Treat LLMs as probabilistic compute components, not knowledge bases.",
  "把 LLM 当作概率计算组件，而不是知识库。",
  "Most enterprise RAG failures are ingestion and retrieval bugs, not generation bugs.",
  "绝大多数企业级 RAG 问题出在文档解析与检索，而不是生成。",
  "Default to deterministic workflows; reach for agents only when the path genuinely cannot be planned ahead.",
  "默认用确定性工作流；只有在执行路径无法预先编排时，才引入 Agent。",
  "Shipping without evals is guessing; production observability turns failures into permanent regression tests.",
  "没有评测的迭代只是盲猜；生产可观测性是持续回归的起点。",
  "Climb the optimization ladder in order",
  "严格按阶梯优化",
  "Five architectural bets that separate prototypes from enterprise production.",
  "把原型推进到企业级生产的五个核心工程判断。"
];
for (const line of lines) assert(html.includes(line), "pillar copy present: " + line.slice(0, 28));

for (const id of ["panel-llm", "panel-rag", "panel-agents", "panel-evals", "panel-tune"]) {
  assert(html.includes('id="' + id + '"'), "pillar panel " + id);
}
assert((html.match(/<svg\b/g) || []).length >= 6, "covers and flow diagrams are inline SVG");
assert(html.includes("role=\"tablist\""), "pillars are a tablist");

console.log("PRACTICE_PASS " + ok.length);
if (fail.length) {
  console.error("PRACTICE_FAIL " + fail.length);
  for (const item of fail) console.error(" - " + item);
  process.exit(1);
}
console.log("Practice checks passed.");
