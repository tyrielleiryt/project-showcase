(function() {
  "use strict";
  var form = document.querySelector("[data-filters]");
  var R = window.PVRoles;
  var results = document.querySelector("[data-results]");
  if (!form || !R || !results) return;
  var es = window.PVLang && PVLang.lang === "es";
  var T = function(s) {
    return window.PVLang && PVLang.t ? PVLang.t(s) : s;
  };
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "className") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function(c) {
      if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  var short = function(t) {
    return String(t || "").split(" / ")[0];
  };
  var qField = form.elements.q;
  var section = results.parentNode;
  var bar = el("div", { className: "ts-bar" });
  var input = el("input", { type: "search", className: "ts-search", placeholder: T("Search by role, skill or software"), "aria-label": T("Search specialists") });
  var filt = el("button", { type: "button", className: "btn btn-secondary ts-filter-btn", "aria-expanded": "false" });
  bar.appendChild(input);
  bar.appendChild(filt);
  var head = section.querySelector("h2");
  section.insertBefore(bar, head ? head.nextSibling : section.firstChild);
  input.value = qField.value;
  function fire() {
    form.dispatchEvent(new Event("change", { bubbles: true }));
  }
  var timer;
  input.addEventListener("input", function() {
    qField.value = input.value;
    clearTimeout(timer);
    timer = setTimeout(function() {
      sync();
      fire();
    }, 300);
  });
  qField.addEventListener("input", function() {
    input.value = qField.value;
    sync();
  });
  var strip = el("div", { className: "ts-roles", role: "group", "aria-label": T("Browse by role") });
  var wrap = el("div", { className: "ts-roles-wrap" }, [el("p", { className: "ts-roles-h", text: T("Browse by role") }), strip]);
  section.insertBefore(wrap, bar.nextSibling);
  function tile(r) {
    var L = es ? r.es : r.en;
    var b = el("button", { type: "button", className: "ts-role", "data-q": r.q, "aria-pressed": "false" }, [el("img", { src: window.PVBASE + "img/roles/" + r.id + ".jpg", alt: "", width: "400", height: "300", loading: "lazy" }), el("span", { text: short(L.t) })]);
    b.addEventListener("click", function() {
      var on = qField.value.toLowerCase() === r.q.toLowerCase();
      qField.value = on ? "" : r.q;
      input.value = qField.value;
      sync();
      fire();
    });
    return b;
  }
  R.roles.forEach(function(r) {
    strip.appendChild(tile(r));
  });
  function sync() {
    var v = qField.value.trim().toLowerCase();
    Array.prototype.forEach.call(strip.children, function(b) {
      var on = !!v && b.getAttribute("data-q").toLowerCase() === v;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  sync();
  function fcount() {
    var n = 0, seen = {};
    Array.prototype.forEach.call(form.elements, function(f) {
      if (!f.name || f.name === "job" && !f.value) return;
      if (f.type === "checkbox" || f.type === "radio" ? f.checked : f.value && f.name !== "q") n++;
    });
    return n;
  }
  function label() {
    var n = fcount();
    filt.textContent = T("Filters") + (n ? " (" + n + ")" : "");
  }
  label();
  filt.addEventListener("click", function() {
    var open = form.classList.toggle("is-open");
    filt.setAttribute("aria-expanded", open ? "true" : "false");
  });
  form.addEventListener("change", label);
})();
