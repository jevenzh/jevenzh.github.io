/* Light/dark canvas and optional Matrix mode.
   Storage failures must not block the page. The head snippet applies the
   same keys before first paint; this file binds the controls. */
(function (root) {
  var THEME_KEY = "jeven-theme";
  var MATRIX_KEY = "jeven-matrix";

  function storageGet(key) {
    try {
      if (!root.localStorage) return null;
      return root.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      if (root.localStorage) root.localStorage.setItem(key, value);
    } catch (e) {}
  }

  function html(doc) {
    return (doc || document).documentElement;
  }

  function isDark(doc) {
    return html(doc).classList.contains("theme-dark");
  }

  function isMatrix(doc) {
    return html(doc).classList.contains("matrix-mode");
  }

  function syncButtons(doc) {
    var dark = isDark(doc);
    var matrix = isMatrix(doc);
    var themes = doc.querySelectorAll("[data-theme-toggle]");
    var matrices = doc.querySelectorAll("[data-matrix-toggle]");
    var i;
    for (i = 0; i < themes.length; i++) {
      themes[i].setAttribute("aria-pressed", dark ? "true" : "false");
      themes[i].classList.toggle("is-on", dark);
    }
    for (i = 0; i < matrices.length; i++) {
      matrices[i].setAttribute("aria-pressed", matrix ? "true" : "false");
      matrices[i].classList.toggle("is-on", matrix);
    }
  }

  function setTheme(doc, theme, persist) {
    var dark = theme === "dark";
    html(doc).classList.toggle("theme-dark", dark);
    if (persist) storageSet(THEME_KEY, dark ? "dark" : "light");
    syncButtons(doc);
    return dark ? "dark" : "light";
  }

  function setMatrix(doc, on, persist) {
    html(doc).classList.toggle("matrix-mode", !!on);
    if (persist) storageSet(MATRIX_KEY, on ? "1" : "0");
    syncButtons(doc);
    if (doc.dispatchEvent) {
      try {
        doc.dispatchEvent(new CustomEvent("jeven:matrix", { detail: { on: !!on } }));
      } catch (e) {}
    }
    return !!on;
  }

  function mountDock(doc) {
    var links = doc.querySelectorAll(".dock a");
    if (!links.length || typeof IntersectionObserver !== "function") return;
    var map = {};
    var i;
    for (i = 0; i < links.length; i++) {
      var id = (links[i].getAttribute("href") || "").replace("#", "");
      if (id) map[id] = links[i];
    }
    var observer = new IntersectionObserver(
      function (entries) {
        for (var e = 0; e < entries.length; e++) {
          if (!entries[e].isIntersecting) continue;
          var current = map[entries[e].target.id];
          if (!current) continue;
          for (var key in map) {
            if (Object.prototype.hasOwnProperty.call(map, key) && map[key]) {
              map[key].removeAttribute("aria-current");
            }
          }
          current.setAttribute("aria-current", "true");
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0.01 }
    );
    for (var sectionId in map) {
      if (!Object.prototype.hasOwnProperty.call(map, sectionId)) continue;
      var section = doc.getElementById(sectionId);
      if (section) observer.observe(section);
    }
  }

  function mount(doc) {
    doc = doc || document;
    var storedTheme = storageGet(THEME_KEY);
    if (storedTheme === "dark" || storedTheme === "light") setTheme(doc, storedTheme, false);
    var storedMatrix = storageGet(MATRIX_KEY);
    if (storedMatrix === "1" || storedMatrix === "0") setMatrix(doc, storedMatrix === "1", false);
    syncButtons(doc);
    mountDock(doc);

    doc.addEventListener("click", function (e) {
      var themeBtn = e.target && e.target.closest ? e.target.closest("[data-theme-toggle]") : null;
      if (themeBtn) {
        setTheme(doc, isDark(doc) ? "light" : "dark", true);
        return;
      }
      var matrixBtn = e.target && e.target.closest ? e.target.closest("[data-matrix-toggle]") : null;
      if (matrixBtn) setMatrix(doc, !isMatrix(doc), true);
    });
  }

  root.JevenTheme = {
    THEME_KEY: THEME_KEY,
    MATRIX_KEY: MATRIX_KEY,
    setTheme: setTheme,
    setMatrix: setMatrix,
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
