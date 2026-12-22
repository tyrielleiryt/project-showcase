(function() {
  "use strict";
  var host = document.querySelector("[data-client-board]");
  if (!host) return;
  var T = function(s) {
    return window.PVLang && window.PVLang.t ? window.PVLang.t(s) : s;
  };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function day(iso) {
    if (!iso) return "";
    var d = /* @__PURE__ */ new Date(String(iso).slice(0, 10) + "T00:00:00");
    return isNaN(d) ? "" : d.toLocaleDateString(void 0, { month: "short", day: "numeric", year: "numeric" });
  }
  function money(s) {
    if (!s || s.total == null) return "";
    return (s.cur || "$") + Number(s.total).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function card(p) {
    var c = el("article", "board-card"), head = el("div", "board-head");
    head.appendChild(el("span", "board-ava", (p.name || "?").charAt(0).toUpperCase()));
    var who = el("div", "board-who");
    who.appendChild(el("strong", "", p.name));
    who.appendChild(el("span", "small muted", [p.role || p.headline, p.start ? T("Started") + " " + day(p.start) : ""].filter(Boolean).join(" · ")));
    head.appendChild(who);
    var msg = el("a", "btn btn-secondary btn-sm", T("Message"));
    msg.href = "messages.html";
    head.appendChild(msg);
    c.appendChild(head);
    if (p.awaiting.length) {
      c.appendChild(el("p", "board-h", T("Waiting for your approval") + " (" + p.awaiting.length + ")"));
      p.awaiting.forEach(function(s) {
        var row = el("a", "board-row is-wait");
        row.href = s.url;
        row.appendChild(el("span", "board-ic", s.kind === "invoice" ? "🧾" : "▤"));
        var t = el("span", "board-t");
        t.appendChild(el("strong", "", s.title));
        t.appendChild(el("span", "small muted", [money(s.summary), day(s.createdAt)].filter(Boolean).join(" · ")));
        row.appendChild(t);
        row.appendChild(el("span", "board-go", T("Review") + " ›"));
        c.appendChild(row);
      });
    } else c.appendChild(el("p", "small muted board-none", T("Nothing waiting for you.")));
    if (p.recent.length) {
      var rc = el("p", "small muted board-recent", p.recent.map(function(s) {
        return (s.status === "approved" ? "✓ " + T("Approved") : "↺ " + T("Changes requested")) + " · " + s.title + (s.decidedAt ? " · " + day(s.decidedAt) : "");
      }).join("   "));
      c.appendChild(rc);
    }
    return c;
  }
  fetch("/api/employer/board", { credentials: "same-origin" }).then(function(r) {
    return r.ok ? r.json() : null;
  }).then(function(b) {
    if (!b || !b.specialists || !b.specialists.length) return;
    host.hidden = false;
    var list = host.querySelector("[data-board-list]");
    list.textContent = "";
    b.specialists.forEach(function(p) {
      list.appendChild(card(p));
    });
    host.querySelector("[data-board-count]").textContent = b.specialists.length + " " + T(b.specialists.length === 1 ? "specialist" : "specialists");
    var alert = host.querySelector("[data-board-alert]");
    if (b.awaitingTotal) {
      alert.hidden = false;
      alert.textContent = b.awaitingTotal + " " + T(b.awaitingTotal === 1 ? "item is waiting for your approval." : "items are waiting for your approval.");
    }
  }).catch(function() {
  });
})();
