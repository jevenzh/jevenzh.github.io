/* Tabs, temperature bars, and the step-reliability calculator.
   Pure helpers are exported for the QA scripts. */
(function (root) {
  var BASE = [
    { id: "blue", p: 0.62 },
    { id: "clear", p: 0.15 },
    { id: "dark", p: 0.09 },
    { id: "cloudy", p: 0.06 },
    { id: "falling", p: 0.01 },
    { id: "other", p: 0.07 }
  ];

  function distribute(temp, base) {
    var tokens = base || BASE;
    var t = Number(temp);
    if (!isFinite(t) || t <= 0) t = 1;
    var logs = [];
    var i;
    var maxLog = -Infinity;
    for (i = 0; i < tokens.length; i++) {
      var p = Number(tokens[i].p);
      var log = Math.log(p > 0 ? p : 1e-12) / t;
      logs.push(log);
      if (log > maxLog) maxLog = log;
    }
    var weights = [];
    var sum = 0;
    for (i = 0; i < logs.length; i++) {
      var w = Math.exp(logs[i] - maxLog);
      weights.push(w);
      sum += w;
    }
    var out = [];
    for (i = 0; i < weights.length; i++) out.push(sum ? weights[i] / sum : 0);
    return out;
  }

  function reliability(p, n) {
    var prob = Number(p);
    var steps = Number(n);
    if (!isFinite(prob) || !isFinite(steps)) return NaN;
    return Math.pow(prob, steps);
  }

  function formatPct(fraction, digits) {
    var pct = Number(fraction) * 100;
    var d = digits == null ? 1 : digits;
    var scale = Math.pow(10, d);
    var rounded = Math.round(pct * scale) / scale;
    if (Math.abs(rounded - Math.round(rounded)) < 1e-9) return String(Math.round(rounded)) + "%";
    return rounded.toFixed(d) + "%";
  }

  function mountTabs(doc) {
    var section = doc.getElementById("practice");
    if (!section) return;
    var tabs = section.querySelectorAll('[role="tab"]');
    var panels = section.querySelectorAll('[role="tabpanel"]');
    if (!tabs.length || !panels.length) return;
    section.classList.add("is-tabbed");

    function select(id) {
      var i;
      for (i = 0; i < tabs.length; i++) {
        var on = tabs[i].getAttribute("aria-controls") === id;
        tabs[i].setAttribute("aria-selected", on ? "true" : "false");
        tabs[i].tabIndex = on ? 0 : -1;
      }
      for (i = 0; i < panels.length; i++) {
        var show = panels[i].id === id;
        panels[i].classList.toggle("is-active", show);
        if (show) panels[i].removeAttribute("hidden");
        else panels[i].setAttribute("hidden", "");
      }
    }

    var initial = tabs[0].getAttribute("aria-controls");
    var hash = "";
    try {
      hash = String((doc.location && doc.location.hash) || "");
    } catch (e) {
      hash = "";
    }
    if (hash.charAt(0) === "#") {
      var target = doc.getElementById(hash.slice(1));
      if (target && section.contains(target) && target.getAttribute("role") === "tabpanel") {
        initial = target.id;
      }
    }
    select(initial);

    section.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (!btn || !section.contains(btn)) return;
      select(btn.getAttribute("aria-controls"));
    });

    var tablist = section.querySelector('[role="tablist"]');
    if (!tablist) return;
    tablist.addEventListener("keydown", function (e) {
      var keys = { ArrowRight: 1, ArrowLeft: 1, Home: 1, End: 1 };
      if (!keys[e.key]) return;
      var current = 0;
      var i;
      for (i = 0; i < tabs.length; i++) {
        if (tabs[i].getAttribute("aria-selected") === "true") current = i;
      }
      var next = current;
      if (e.key === "ArrowRight") next = (current + 1) % tabs.length;
      if (e.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = tabs.length - 1;
      e.preventDefault();
      tabs[next].focus();
      select(tabs[next].getAttribute("aria-controls"));
    });
  }

  function mountTemperature(doc) {
    var slider = doc.getElementById("temp-slider");
    if (!slider) return;
    var value = doc.getElementById("temp-value");

    function paint() {
      var t = Number(slider.value);
      if (value) value.textContent = t.toFixed(2);
      var probs = distribute(t, BASE);
      var best = 0;
      var i;
      for (i = 1; i < probs.length; i++) if (probs[i] > probs[best]) best = i;
      for (i = 0; i < BASE.length; i++) {
        var fill = doc.querySelector('[data-fill="' + BASE[i].id + '"]');
        var pct = doc.querySelector('[data-pct="' + BASE[i].id + '"]');
        var row = doc.querySelector('[data-token="' + BASE[i].id + '"]');
        if (fill) fill.style.width = (probs[i] * 100).toFixed(2) + "%";
        if (pct) pct.textContent = formatPct(probs[i], 1);
        if (row) row.classList.toggle("is-top", i === best);
      }
      slider.setAttribute("aria-valuetext", "T=" + t.toFixed(2));
    }

    slider.addEventListener("input", paint);
    paint();
  }

  function mountReliability(doc) {
    var p = doc.getElementById("rel-p");
    var n = doc.getElementById("rel-n");
    var out = doc.getElementById("rel-out");
    if (!p || !n || !out) return;
    var pLabel = doc.getElementById("rel-p-label");
    var nLabel = doc.getElementById("rel-n-label");

    function paint() {
      var prob = Number(p.value);
      var steps = Number(n.value);
      var result = reliability(prob, steps);
      if (pLabel) pLabel.textContent = formatPct(prob, 0);
      if (nLabel) nLabel.textContent = String(steps);
      out.textContent = formatPct(prob, 0) + "^" + steps + " = " + formatPct(result, 1);
    }

    p.addEventListener("input", paint);
    n.addEventListener("input", paint);
    paint();
  }

  function mountPath(doc) {
    var group = doc.getElementById("path-switch");
    if (!group) return;

    function select(which) {
      var buttons = group.querySelectorAll("[data-path]");
      var i;
      for (i = 0; i < buttons.length; i++) {
        var on = buttons[i].getAttribute("data-path") === which;
        buttons[i].setAttribute("aria-pressed", on ? "true" : "false");
        buttons[i].classList.toggle("is-active", on);
      }
      var notes = doc.querySelectorAll("[data-path-note]");
      for (i = 0; i < notes.length; i++) {
        notes[i].hidden = notes[i].getAttribute("data-path-note") !== which;
      }
    }

    group.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-path]") : null;
      if (!btn || !group.contains(btn)) return;
      select(btn.getAttribute("data-path"));
    });
    select("workflow");
  }

  function mount(doc) {
    doc = doc || document;
    mountTabs(doc);
    mountTemperature(doc);
    mountReliability(doc);
    mountPath(doc);
  }

  root.JevenPractice = {
    BASE: BASE,
    distribute: distribute,
    reliability: reliability,
    formatPct: formatPct,
    mount: mount
  };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { mount(document); });
    } else {
      mount(document);
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
