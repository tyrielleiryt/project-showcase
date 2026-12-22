(function() {
  "use strict";
  var app = document.querySelector("[data-app]");
  if (!app) return;
  var KEY = "pv_prof_mtab", btns = [].slice.call(app.querySelectorAll("[data-mtab-btn]"));
  function get() {
    try {
      return sessionStorage.getItem(KEY) === "prof" ? "prof" : "dash";
    } catch (e) {
      return "dash";
    }
  }
  function set(t, keepScroll) {
    app.setAttribute("data-mtab", t);
    btns.forEach(function(b) {
      b.setAttribute("aria-selected", b.getAttribute("data-mtab-btn") === t ? "true" : "false");
    });
    try {
      sessionStorage.setItem(KEY, t);
    } catch (e) {
    }
    if (!keepScroll) {
      var seg = app.querySelector(".m-seg");
      if (seg && window.scrollY > seg.offsetTop) window.scrollTo(0, Math.max(0, seg.offsetTop - 60));
    }
  }
  btns.forEach(function(b) {
    b.addEventListener("click", function() {
      set(b.getAttribute("data-mtab-btn"));
    });
  });
  function goHash() {
    var id = (location.hash || "").replace("#", ""), t = id && document.getElementById(id);
    if (!t || !t.closest(".dash-grid")) return;
    set("prof", true);
    if (t.tagName === "DETAILS") t.open = true;
    setTimeout(function() {
      t.scrollIntoView({ block: "start" });
    }, 60);
  }
  window.addEventListener("hashchange", goHash);
  set(get(), true);
  var ins = document.querySelector("[data-dash-insights]");
  if (ins && !ins.hasAttribute("data-m-opened") && window.matchMedia && matchMedia("(max-width: 768px)").matches) {
    ins.setAttribute("data-m-opened", "");
    ins.open = true;
  }
  setTimeout(goHash, 400);
})();
