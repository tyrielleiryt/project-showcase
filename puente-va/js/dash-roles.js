(function() {
  "use strict";
  var host = document.querySelector("[data-dash-roles]");
  var R = window.PVRoles;
  if (!host || !R) return;
  var hire = host.getAttribute("data-mode") === "hire";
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
  var fold = function(t) {
    return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  };
  var short = function(t) {
    return String(t || "").split(" / ")[0];
  };
  var FIELDS = [["", "All roles"], ["construction", "Construction"], ["design", "Design"], ["bridge", "Bilingual bridge"], ["exec", "Executive assistant"]];
  var field = "", showAll = false, jobsBy = null, query = "";
  var items = R.roles.map(function(r) {
    return { r, hay: fold([r.en.t, r.es.t, r.en.d, r.es.d, r.soft.join(" "), r.q].join(" ")) };
  });
  var chips = el("div", { className: "dr-chips", role: "group", "aria-label": T("Filter roles") });
  var grid = el("div", { className: "dr-grid" });
  var more = el("button", { type: "button", className: "btn btn-secondary dr-more" });
  var empty = el("p", { className: "muted dr-empty", hidden: "" });
  var head = el("div", { className: "dr-head" }, [el("h2", { id: "dr-h", text: T(hire ? "Explore roles to hire" : "Explore roles") }), el("a", { className: "small", href: "roles.html", text: T("What each role does") + " →" })]);
  host.appendChild(head);
  host.appendChild(chips);
  host.appendChild(grid);
  host.appendChild(empty);
  host.appendChild(more);
  host.setAttribute("aria-labelledby", "dr-h");
  function matches(it) {
    var f = it.r.field;
    var okF = !field || f === field || f === "both" && (field === "construction" || field === "design");
    var okQ = !query || query.split(/\s+/).every(function(w) {
      return it.hay.indexOf(w) >= 0;
    });
    return okF && okQ;
  }
  function card(it) {
    var r = it.r, L = es ? r.es : r.en, n = jobsBy ? jobsBy[r.id] || 0 : null;
    var jobsTxt = hire ? T("Find specialists") + " →" : n === null ? "" : n ? n + " " + T(n === 1 ? "open job" : "open jobs") : T("No open jobs yet");
    var a = el("a", { className: "dr-card", href: hire ? "talent.html?q=" + encodeURIComponent(r.q) : "jobs.html?role=" + encodeURIComponent(r.id) }, [el("img", { className: "dr-img", src: window.PVBASE + "img/roles/" + r.id + ".jpg", alt: "", loading: "lazy", width: "400", height: "300" }), el("div", { className: "dr-body" }, [el("strong", { className: "dr-title", text: short(L.t) }), el("div", { className: "dr-meta" }, [el("span", { className: "dr-pay", text: "$" + r.rate[0] + "–" + r.rate[1] + (es ? "/h" : "/hr") }), jobsTxt ? el("span", { className: "dr-jobs" + (n || hire ? " has" : ""), text: jobsTxt }) : null])])]);
    return a;
  }
  function render() {
    var list = items.filter(matches);
    if (jobsBy) list.sort(function(a, b) {
      return (jobsBy[b.r.id] || 0) - (jobsBy[a.r.id] || 0) || b.r.typical - a.r.typical;
    });
    var limit = list.length;
    grid.innerHTML = "";
    list.slice(0, limit).forEach(function(it) {
      grid.appendChild(card(it));
    });
    empty.hidden = list.length > 0;
    empty.textContent = T("No roles match that. Press Enter to search the job board instead.");
    more.hidden = true;
    more.textContent = showAll ? T("Show fewer") : T("Show all") + " " + list.length + " " + T("roles");
    Array.prototype.forEach.call(chips.children, function(b) {
      var on = b.getAttribute("data-f") === field;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  FIELDS.forEach(function(f) {
    var b = el("button", { type: "button", className: "dr-chip", "data-f": f[0], text: T(f[1]) });
    b.addEventListener("click", function() {
      field = f[0];
      showAll = false;
      render();
    });
    chips.appendChild(b);
  });
  more.addEventListener("click", function() {
    showAll = !showAll;
    render();
  });
  var form = document.querySelector("[data-dash-search]");
  if (form) {
    var input = form.querySelector("input");
    input.addEventListener("input", function() {
      query = fold(input.value.trim());
      render();
    });
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      var v = input.value.trim();
      location.href = (hire ? "talent.html" : "jobs.html") + (v ? "?q=" + encodeURIComponent(v) : "");
    });
  }
  render();
  if (hire) return;
  fetch("/api/jobs", { credentials: "same-origin" }).then(function(res) {
    return res.ok ? res.json() : null;
  }).then(function(res) {
    var all = res && res.jobs || [];
    jobsBy = {};
    all.forEach(function(j) {
      var id = R.classify(j);
      if (id) jobsBy[id] = (jobsBy[id] || 0) + 1;
    });
    render();
  }).catch(function() {
  });
})();
