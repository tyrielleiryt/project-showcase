(function() {
  "use strict";
  var sel = document.getElementById("role_category");
  if (!sel) return;
  var form = sel.form;
  var T = function(s) {
    return window.PVLang && PVLang.t ? PVLang.t(s) : s;
  };
  var IMG = { "Project Coordination & Admin": "coordinator", "Estimating & Takeoffs": "estimator", "Bookkeeping & Job Costing": "bookkeeper", "Drafting, CAD & BIM": "drafter", "Permits, Compliance & Documents": "permits", "Scheduling & Dispatch": "scheduler", "Procurement & Purchasing": "purchasing", "Customer Service & Sales": "csr", "Graphic Design": "graphic", "Advertising & Paid Ads": "ads", "Social Media Marketing": "social", "Video Editing & Animation": "motion", "3D Rendering & Visualization": "archviz", "Web Design & Development": "web", "Copywriting & Translation": "translator", "Executive Assistant: Inbox & Calendar": "ea", "Executive Assistant: Travel & Operations": "opsea", "Executive Assistant: Client Relations": "pa", "General Virtual Assistant": "gva", "Other": "admin" };
  var LABEL = { "Project Coordination & Admin": "Project coordination", "Permits, Compliance & Documents": "Permits & compliance", "Executive Assistant: Inbox & Calendar": "EA: Inbox & calendar", "Executive Assistant: Travel & Operations": "EA: Travel & ops", "Executive Assistant: Client Relations": "EA: Client relations", "3D Rendering & Visualization": "3D rendering" };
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
  var host = el("div", { className: "hp-wrap" });
  Array.prototype.forEach.call(sel.querySelectorAll("optgroup"), function(g) {
    var grid = el("div", { className: "hp-grid", role: "radiogroup", "aria-label": T(g.label) });
    Array.prototype.forEach.call(g.querySelectorAll("option"), function(o) {
      var v = o.value || o.textContent, img = IMG[v];
      var b = el("button", { type: "button", className: "hp-tile", role: "radio", "aria-checked": "false", "data-v": v }, [img ? el("img", { src: window.PVBASE + "img/roles/" + img + ".jpg", alt: "", width: "400", height: "300", loading: "lazy" }) : null, el("span", { text: T(LABEL[v] || v) })]);
      b.addEventListener("click", function() {
        sel.value = v;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        mark();
      });
      grid.appendChild(b);
    });
    host.appendChild(el("p", { className: "hp-group", text: T(g.label) }));
    host.appendChild(grid);
  });
  function mark() {
    Array.prototype.forEach.call(host.querySelectorAll(".hp-tile"), function(b) {
      var on = b.getAttribute("data-v") === sel.value;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
    });
    var c = host.querySelector(".hp-chosen");
    if (c) c.textContent = sel.value ? T("Selected") + ": " + T(sel.value) : "";
  }
  host.appendChild(el("p", { className: "hp-chosen small muted", "aria-live": "polite" }));
  sel.parentNode.insertBefore(host, sel);
  sel.classList.add("hp-select");
  sel.addEventListener("change", mark);
  if (form) form.addEventListener("reset", function() {
    setTimeout(mark, 0);
  });
  mark();
})();
