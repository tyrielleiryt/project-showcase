(function() {
  "use strict";
  var CON = "Construction VA Tools";
  var TOOLS = [[CON, "#construction", /^#construction/, CON], ["Estimates", "#estimates", /^#estimates?(\/|$)/, CON], ["Expense Tracker", "#expenses", /^#expenses?(\/|$)/, CON], ["Invoice Generator", "#invoices", /^#invoices?(\/|$)/, CON], ["Projects", "#projects", /^#projects?(\/|$)/, CON], ["Database", "#database", /^#database/, CON], ["Executive Assistant Tools", "#eatools", /^#(ea|eatools)(\/|$)/, ""], ["Resume/CV Generator", "#career/resume", /^#career\/resume/, ""], ["Puente Mail", "#mail", /^#mail/, ""]];
  var T = function(s) {
    return window.PVLang && window.PVLang.t ? window.PVLang.t(s) : s;
  };
  var bar = null, sel = null, shown = false;
  function activeFrame() {
    var frs = document.querySelectorAll(".dash-main.is-framed .dash-frame-wrap iframe, .dash-main.is-framed iframe");
    for (var i = 0; i < frs.length; i++) {
      var f = frs[i];
      if (f.hidden || !f.getBoundingClientRect().height) continue;
      var u;
      try {
        u = new URL(f.contentWindow.location.href);
      } catch (e) {
        try {
          u = new URL(f.src, location.href);
        } catch (e2) {
          continue;
        }
      }
      if (/^\/toolkit(\.html)?$/.test(u.pathname)) return f;
    }
    return null;
  }
  function frameHash() {
    var f = activeFrame();
    if (!f) return null;
    try {
      return f.contentWindow.location.hash || "#";
    } catch (e) {
      try {
        return new URL(f.src, location.href).hash || "#";
      } catch (e2) {
        return "#";
      }
    }
  }
  function build(shell) {
    bar = document.createElement("div");
    bar.className = "m-tkbar";
    bar.hidden = true;
    var back = document.createElement("a");
    back.className = "m-tkback";
    back.href = "profile.html";
    back.textContent = "← " + T("Dashboard");
    sel = document.createElement("select");
    sel.className = "m-tkpick";
    sel.setAttribute("aria-label", T("Switch tool"));
    var grp = null;
    TOOLS.forEach(function(t, i) {
      var o = document.createElement("option");
      o.value = String(i);
      o.textContent = T(t[0]);
      if (t[3]) {
        if (!grp) {
          grp = document.createElement("optgroup");
          grp.label = T(CON);
          sel.appendChild(grp);
        }
        grp.appendChild(o);
      } else sel.appendChild(o);
    });
    sel.addEventListener("change", function() {
      var t = TOOLS[+sel.value], f = activeFrame();
      if (f) {
        try {
          f.contentWindow.location.hash = t[1];
        } catch (e) {
          f.src = "toolkit.html" + t[1];
        }
        try {
          var u = new URL(location.href);
          u.searchParams.set("view", "/toolkit" + t[1]);
          history.replaceState(null, "", u.pathname + u.search + u.hash);
        } catch (e) {
        }
        setTimeout(sync, 150);
      } else location.href = "profile.html?view=" + encodeURIComponent("/toolkit" + t[1]);
    });
    bar.appendChild(back);
    bar.appendChild(sel);
    var first = shell.querySelector(".dash-frame-wrap");
    if (first && first.parentNode) first.parentNode.insertBefore(bar, first);
    else shell.appendChild(bar);
  }
  function sync() {
    var shell = document.querySelector(".dash-main.is-framed .tk-shell");
    if (!shell) {
      if (bar) bar.hidden = true;
      return;
    }
    if (!bar || !bar.isConnected) build(shell);
    var h = frameHash(), on = h !== null;
    if (on) {
      for (var i = 0; i < TOOLS.length; i++) if (TOOLS[i][2].test(h)) {
        if (sel.value !== String(i)) sel.value = String(i);
        break;
      }
    }
    if (on === shown) return;
    shown = on;
    bar.hidden = !on;
    window.dispatchEvent(new Event("resize"));
  }
  setInterval(sync, 600);
  setTimeout(sync, 300);
})();
