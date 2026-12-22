(function() {
  "use strict";
  var view = document.querySelector("[data-tk-view]");
  if (!view) return;
  var TOOLS = { construction: 1, expenses: 1, expense: 0, invoices: 1, estimates: 1, projects: 1, database: 1 };
  var INFO = ".tk-head .tk-sub, .tk-tip, .tk-note, .cdash-moved, .inv-onejob";
  var T = function(s) {
    return window.TK && window.TK.T ? window.TK.T(s) : s;
  };
  var busy = false, timer = null;
  function phone() {
    try {
      return matchMedia("(max-width: 768px)").matches;
    } catch (e) {
      return false;
    }
  }
  function name() {
    return (location.hash || "#home").slice(1).split("/")[0];
  }
  function run() {
    if (busy) return;
    busy = true;
    try {
      var on = phone() && TOOLS[name()] === 1, btn = view.querySelector(".m-guide-btn");
      view.classList.toggle("m-has-guide", false);
      view.classList.toggle("m-emptyview", false);
      if (!on) {
        if (btn) {
          btn.remove();
          var p0 = view.querySelector(".m-guide-panel");
          if (p0) p0.remove();
        }
        return;
      }
      var info = [].slice.call(view.querySelectorAll(INFO)).filter(function(n) {
        return !n.closest(".m-guide-panel");
      });
      if (info.length && !btn) {
        let toggle = function(open) {
          panel.hidden = !open;
          btn.setAttribute("aria-expanded", open ? "true" : "false");
        };
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "m-guide-btn";
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "? " + T("Guide");
        var panel = document.createElement("div");
        panel.className = "m-guide-panel";
        panel.hidden = true;
        var x = document.createElement("button");
        x.type = "button";
        x.className = "m-guide-x";
        x.setAttribute("aria-label", T("Close"));
        x.textContent = "✕";
        panel.appendChild(x);
        info.forEach(function(n) {
          var c = n.cloneNode(true);
          c.classList.add("m-guide-item");
          panel.appendChild(c);
        });
        btn.addEventListener("click", function() {
          toggle(panel.hidden);
        });
        x.addEventListener("click", function() {
          toggle(false);
        });
        var head = view.querySelector(".tk-head");
        var anchor = head && head.parentNode === view ? head.nextSibling : view.firstChild;
        view.insertBefore(btn, anchor);
        view.insertBefore(panel, anchor);
      }
      if (btn) view.classList.add("m-has-guide");
      if (view.querySelector(".tk-empty") && name() !== "construction") view.classList.add("m-emptyview");
    } finally {
      busy = false;
    }
  }
  function tune() {
    var hd = document.querySelector(".site-header"), hh = hd && getComputedStyle(hd).display !== "none" ? hd.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty("--tkx-top", Math.round(hh) + "px");
    if (!phone()) return;
    [].forEach.call(view.querySelectorAll(".tkx-table input[type=number], .tkx-fbar input[type=number]"), function(i) {
      if (!i.hasAttribute("inputmode")) i.setAttribute("inputmode", "decimal");
    });
  }
  function soon() {
    clearTimeout(timer);
    timer = setTimeout(function() {
      run();
      tune();
    }, 60);
  }
  new MutationObserver(soon).observe(view, { childList: true, subtree: true });
  window.addEventListener("hashchange", soon);
  window.addEventListener("resize", soon);
  soon();
})();
