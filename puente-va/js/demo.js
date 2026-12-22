/* Puente VA demo layer.
   The real site talks to a private backend. This copy has none: every /api/ request is answered here, in the browser,
   from made-up sample data. Nothing is sent anywhere and nothing is saved to an account. */
(function () {
  "use strict";
  var self = document.currentScript;
  var BASE = window.PVBASE = new URL("..", self.src).href;            // folder the demo lives in, e.g. /repo-name/
  var KEY = "pv_demo_view", LIVE = "https://puenteva.com";
  var MSG = "This is a demo with sample data, so nothing was sent or saved. Use puenteva.com for the real thing.";
  window.PVURL = function (p) {                                       // "/page" -> page inside this folder
    return typeof p === "string" && p.charAt(0) === "/" && p.charAt(1) !== "/" && p.indexOf(new URL(BASE).pathname) !== 0 ? new URL(BASE).pathname + p.slice(1) : p;
  };
  function view() { try { var v = localStorage.getItem(KEY); return v === "contractor" || v === "specialist" ? v : "visitor"; } catch (e) { return "visitor"; } }
  function setView(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: stays a visitor */ } }

  /* ---------- Sample answers instead of a server ---------- */
  var realFetch = window.fetch.bind(window), files = {};
  function load(name) {
    if (!files[name]) files[name] = realFetch(BASE + "data/demo/" + name + ".json").then(function (r) { if (!r.ok) throw new Error("missing"); return r.text(); })
      .then(function (t) { return JSON.parse(t.replace(/"\/(img|data)\//g, '"' + BASE + "$1/")); });
    return files[name];
  }
  function answer(status, body) { return new Response(JSON.stringify(body), { status: status, headers: { "content-type": "application/json" } }); }
  var none = function () { return answer(404, { error: "not_found", message: "This part isn't in the demo." }); };

  function api(url, method) {
    var path = url.pathname.slice(url.pathname.indexOf("/api/"));
    if (method !== "GET") {
      if (path === "/api/auth/logout") { setView("visitor"); return Promise.resolve(answer(200, { ok: true })); }
      if (path === "/api/assistant") return Promise.resolve(answer(200, { reply: "I'm switched off in this demo. On puenteva.com I can answer questions about the site." }));
      if (/\/(click|read)$/.test(path)) return Promise.resolve(answer(200, { ok: true }));
      return Promise.resolve(answer(403, { error: "demo", message: MSG }));
    }
    var m = path.match(/^\/api\/articles\/([a-z0-9-]+)$/);
    if (m) return load("articles/" + m[1]).then(function (b) { return answer(200, b); }).catch(none);
    if (path === "/api/articles") {
      return load("articles").then(function (all) {
        var want = (url.searchParams.get("section") || "news").split(",").filter(function (s) { return all[s]; });
        if (!want.length) want = ["news"];
        var list = [], topics = [];
        want.forEach(function (s) { list = list.concat(all[s].articles); all[s].topics.forEach(function (t) { if (topics.indexOf(t) === -1) topics.push(t); }); });
        list.sort(function (a, b) { return a.publishedAt < b.publishedAt ? 1 : -1; });
        return answer(200, { articles: list, topics: topics, section: want[0], sections: want });
      });
    }
    return load(view()).then(function (all) {
      var hit = all[path];
      if (!hit) return none();
      var body = hit.b;
      if (path === "/api/talent") body = filterTalent(body, url.searchParams);
      return answer(hit.s, body);
    });
  }
  function filterTalent(body, q) {
    var words = (q.get("q") || "").toLowerCase(), pillars = q.getAll("pillar"), tools = q.getAll("tool");
    var rows = body.results.filter(function (r) {
      return (!words || JSON.stringify(r).toLowerCase().indexOf(words) !== -1) &&
        (!pillars.length || pillars.some(function (p) { return r.pillars.indexOf(p) !== -1; })) &&
        (!tools.length || tools.every(function (t) { return r.tools.indexOf(t) !== -1; }));
    });
    return Object.assign({}, body, { results: rows, total: rows.length });
  }

  window.fetch = function (input, init) {
    var raw = typeof input === "string" ? input : input.url || String(input);
    var url = new URL(raw, document.baseURI), method = String((init && init.method) || input.method || "GET").toUpperCase();
    if (url.protocol === "blob:" || url.protocol === "data:") return realFetch(input, init);
    if (url.origin === location.origin && url.pathname.indexOf("/api/") !== -1) return api(url, method);
    if (url.origin !== location.origin || method !== "GET") return Promise.resolve(answer(403, { error: "demo", message: MSG }));
    if (raw.charAt(0) === "/") return realFetch(BASE + raw.slice(1));
    return realFetch(input, init);
  };
  if (navigator.sendBeacon) navigator.sendBeacon = function () { return true; };

  /* ---------- Forms that would create or send something ---------- */
  function dialog() {
    var d = document.querySelector(".demo-dialog");
    if (!d) {
      d = document.createElement("dialog"); d.className = "demo-dialog"; d.setAttribute("aria-labelledby", "demo-dialog-title");
      d.innerHTML = '<h2 id="demo-dialog-title">This is a demo</h2><p>Nothing you typed was sent or saved. Pick a sample account to look around, or go to the real site.</p>' +
        '<div class="demo-actions"><button type="button" data-demo-view="contractor">See the contractor view</button><button type="button" data-demo-view="specialist">See the specialist view</button>' +
        '<a href="' + LIVE + '">Go to puenteva.com</a><button type="button" class="demo-plain" data-demo-close>Close</button></div>';
      document.body.appendChild(d);
    }
    if (!d.open) d.showModal();
  }
  var FORM_PAGES = /^(login|signup|register|apply|hire|for-employers|empleadores)$/;
  var page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
  window.addEventListener("submit", function (e) {
    if (!FORM_PAGES.test(page) || (e.target.closest && e.target.closest(".pva-panel, [method=dialog]"))) return;
    e.preventDefault(); e.stopImmediatePropagation(); dialog();
  }, true);

  /* ---------- Links written as /page, and the demo bar ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-demo-view], [data-demo-close], a[href^='/']");
    if (!t) return;
    if (t.hasAttribute("data-demo-close")) { t.closest("dialog").close(); return; }
    if (t.hasAttribute("data-demo-view")) {
      var v = t.getAttribute("data-demo-view"); setView(v);
      location.href = BASE + (v === "contractor" ? "dashboard.html" : v === "specialist" ? "profile.html" : "index.html");
      return;
    }
    var href = t.getAttribute("href");
    if (/^\/api\//.test(href)) { e.preventDefault(); e.stopImmediatePropagation(); dialog(); return; }   // downloads made by the real server
    if (window.PVURL(href) !== href) t.setAttribute("href", window.PVURL(href));
  }, true);

  function bar() {
    var framed = true; try { framed = window.top !== window.self; } catch (e) { /* another site's frame */ }
    if (framed) return;
    var now = view(), b = document.createElement("div");
    b.className = "demo-bar"; b.setAttribute("role", "region"); b.setAttribute("aria-label", "Demo");
    b.innerHTML = '<span class="demo-text"><strong>Demo</strong> <span class="demo-long">Sample data. Nothing is sent or saved.</span></span><span class="demo-views" role="group" aria-label="View the demo as">' +
      [["visitor", "Visitor"], ["contractor", "Contractor"], ["specialist", "Specialist"]].map(function (x) { return '<button type="button" data-demo-view="' + x[0] + '" aria-pressed="' + (x[0] === now) + '">' + x[1] + "</button>"; }).join("") +
      '</span><a class="demo-live" href="' + LIVE + '">Real site</a><a href="' + new URL("../index.html", BASE).href + '">All projects</a>';
    document.body.insertBefore(b, document.body.firstChild);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bar); else bar();
})();
