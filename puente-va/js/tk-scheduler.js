(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var DAYN = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
  TK.views.scheduler = function(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Scheduler" }), h("p", { className: "tk-sub", text: T("Plan your week or a client's week. Tap the grid to add a block, drag to move it. Printing and downloads need a free account.") })])]));
    var host = h("div", { className: "sched-host" }, [h("p", { className: "muted", text: T("Loading…") })]);
    root.appendChild(host);
    TK.load("scheduler", "main").then(function(r) {
      return r && r.doc && r.doc.data;
    }, function() {
      return null;
    }).then(function(data) {
      var ws = data && typeof data === "object" ? data : {};
      var zone = ws.zone || (function() {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone;
        } catch (e) {
          return "UTC";
        }
      })();
      ws.zone = zone;
      var persist = function() {
        TK.save("scheduler", "main", "Weekly schedule", ws);
      };
      function text() {
        var S = TK.eaSched.norm(ws), out = [T("Weekly schedule")], days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
        days.forEach(function(d) {
          var bl = S.blocks.filter(function(b) {
            return b.day === d;
          }).sort(function(a, b) {
            return String(a.start).localeCompare(String(b.start));
          });
          if (!bl.length) return;
          out.push("", T(DAYN[d]));
          bl.forEach(function(b) {
            out.push(b.start + "–" + b.end + "  " + b.title);
          });
        });
        return out.join("\n");
      }
      TK.clear(host);
      TK.eaSched.mount(host, { ws, zone, zoneLabel: zone, persist, name: "", templates: TK.eaRoutineTpl || {}, text, layers: function() {
        return { meetings: [], trips: [], follow: [] };
      } });
    });
  };
})();
