(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var RFI_ST = ["Open", "Answered", "Closed"];
  var SUB_ST = ["Not sent", "Submitted", "Approved", "Approved as noted", "Revise & resubmit"];
  var CO_ST = ["Pricing", "Submitted", "Approved", "Rejected"];
  var BILL_ST = ["Draft", "Submitted", "Paid"];
  var TABS = [["overview", "Overview"], ["requests", "Requests"], ["rfis", "RFIs"], ["subs", "Submittals"], ["cos", "Change orders"], ["bills", "Billing"], ["punch", "Punch list"], ["logs", "Daily log"], ["report", "Weekly report"]];
  function shift(days) {
    var d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }
  function blank() {
    return { v: 1, name: T("New project"), code: "", client: "", myRole: "Project coordinator", address: "", start: TK.today(), end: shift(90), contract: 0, pct: 0, status: "Active", milestone: { name: "", date: "" }, rfis: [], subs: [], cos: [], bills: [], punch: [], logs: [] };
  }
  function sample() {
    var id = TK.uid;
    return { v: 1, name: "Sample — Clinic interior remodel, Suite 120", code: "SMP-101", client: "Sample Builders Co. (example GC)", myRole: "Project coordinator (remote)", address: "450 Example Ave, Suite 120, Phoenix, AZ", start: shift(-40), end: shift(50), contract: 286e3, pct: 38, status: "Active", milestone: { name: "Above-ceiling inspection", date: shift(6) }, rfis: [{ id: id(), no: "001", subject: "Ceiling height at corridor conflicts with duct", sent: shift(-12), due: shift(-5), status: "Open", answer: "" }, { id: id(), no: "002", subject: "Door hardware set for exam rooms not specified", sent: shift(-9), due: shift(-2), status: "Open", answer: "" }, { id: id(), no: "003", subject: "Confirm flooring transition at lobby", sent: shift(-20), due: shift(-13), status: "Answered", answer: "Use metal transition strip per finish schedule." }, { id: id(), no: "004", subject: "Location of data outlets in reception", sent: shift(-2), due: shift(5), status: "Open", answer: "" }], subs: [{ id: id(), no: "09 21 16-01", item: "Gypsum board assemblies — product data", spec: "09 21 16", due: shift(-15), status: "Approved" }, { id: id(), no: "08 71 00-01", item: "Door hardware — schedule", spec: "08 71 00", due: shift(-3), status: "Not sent" }, { id: id(), no: "09 65 19-01", item: "Resilient flooring — samples", spec: "09 65 19", due: shift(4), status: "Submitted" }, { id: id(), no: "10 28 00-01", item: "Toilet accessories — product data", spec: "10 28 00", due: shift(12), status: "Not sent" }], cos: [{ id: id(), no: "CO-01", desc: "Add blocking for owner-supplied TVs", amount: 2850, status: "Approved" }, { id: id(), no: "CO-02", desc: "Relocate two sinks per revised layout", amount: 6400, status: "Submitted" }, { id: id(), no: "CO-03", desc: "Extra fire caulking at rated walls", amount: 0, status: "Pricing" }], bills: [{ id: id(), period: "Pay app #1", amount: 54e3, retPct: 10, status: "Paid" }, { id: id(), period: "Pay app #2", amount: 49500, retPct: 10, status: "Submitted" }], punch: [{ id: id(), item: "Touch-up paint at corridor corner guards", where: "Corridor 104", who: "Painter", done: false }, { id: id(), item: "Adjust closer on door 112", where: "Exam 112", who: "Door installer", done: false }], logs: [{ id: id(), date: shift(-1), weather: "Sunny, 78°F", crew: "Drywall 6, Electric 3, Plumbing 2", notes: "Hung board in exam rooms 108–112. Plumbing rough inspection passed." }] };
  }
  function info(p) {
    var t = TK.today();
    var start = /* @__PURE__ */ new Date(p.start + "T00:00:00"), end = /* @__PURE__ */ new Date(p.end + "T00:00:00"), now = /* @__PURE__ */ new Date(t + "T00:00:00");
    var span = end - start;
    var timeUsed = span > 0 ? Math.min(1, Math.max(0, (now - start) / span)) : 0;
    var done = Math.min(100, Math.max(0, TK.num(p.pct))) / 100;
    var rfiOver = p.rfis.filter(function(r) {
      return r.status === "Open" && r.due && r.due < t;
    }).length;
    var subLate = p.subs.filter(function(s) {
      return (s.status === "Not sent" || s.status === "Revise & resubmit") && s.due && s.due < t;
    }).length;
    var coPrice = p.cos.filter(function(c) {
      return c.status === "Pricing";
    }).length;
    var coPending = p.cos.filter(function(c) {
      return c.status === "Pricing" || c.status === "Submitted";
    }).reduce(function(s, c) {
      return s + TK.num(c.amount);
    }, 0);
    var coApproved = p.cos.filter(function(c) {
      return c.status === "Approved";
    }).reduce(function(s, c) {
      return s + TK.num(c.amount);
    }, 0);
    var billed = p.bills.filter(function(b) {
      return b.status !== "Draft";
    }).reduce(function(s, b) {
      return s + TK.num(b.amount);
    }, 0);
    var retainage = p.bills.filter(function(b) {
      return b.status !== "Draft";
    }).reduce(function(s, b) {
      return s + TK.num(b.amount) * TK.num(b.retPct) / 100;
    }, 0);
    var punchOpen = p.punch.filter(function(x) {
      return !x.done;
    }).length;
    var soon = 0;
    p.rfis.forEach(function(r) {
      if (r.status === "Open" && r.due && TK.daysFrom(r.due) >= 0 && TK.daysFrom(r.due) <= 14) soon++;
    });
    p.subs.forEach(function(s) {
      if ((s.status === "Not sent" || s.status === "Revise & resubmit") && s.due && TK.daysFrom(s.due) >= 0 && TK.daysFrom(s.due) <= 14) soon++;
    });
    if (p.milestone && p.milestone.date && TK.daysFrom(p.milestone.date) >= 0 && TK.daysFrom(p.milestone.date) <= 14) soon++;
    var behind = p.status === "Active" && done < timeUsed - 0.1;
    return { timeUsed, done, rfiOver, subLate, coPrice, coPending, coApproved, billed, retainage, punchOpen, soon, behind, contractNow: TK.num(p.contract) + coApproved, toFinish: TK.num(p.contract) + coApproved - billed };
  }
  TK.views.projects = function(host) {
    var root = host.appendChild(h("div", { className: "tk-compact" }));
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Projects" }), h("p", { className: "tk-sub", text: "Every job at a glance: each project's summary, materials to order and master schedule. Estimates arrive here with Preview → Export to Projects." })]), h("div", { className: "tk-actions" }, [TK.btn("⇩ " + T("Import from an estimate"), function() {
      TK.importEstimateDialog();
    }, "btn btn-primary btn-sm"), TK.btn("+ New project", function() {
      create(blank());
    }), TK.btn("Add a sample project", function() {
      create(sample());
    })])]));
    var area = h("div", {}, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(area);
    TK.list("project").then(function(res) {
      var bids = [];
      TK.clear(area);
      var all = res.docs.filter(function(d) {
        return d.data;
      }).map(function(d) {
        var p = d.data;
        ["rfis", "subs", "cos", "bills", "punch", "logs"].forEach(function(k) {
          if (!Array.isArray(p[k])) p[k] = [];
        });
        return { id: d.id, p, shared: d.shared, members: d.members };
      });
      var paused = res.docs.filter(function(d) {
        return d.shared && d.shared.paused;
      });
      if (paused.length) root.insertBefore(h("p", { className: "tk-ro-banner" }, [T("Paused:") + " ", h("span", { "data-no-translate": "", text: paused.map(function(d) {
        return d.title + " (" + d.shared.owner + ")";
      }).join(", ") }), ". " + T("The owner's Specialist Pro plan has ended, so shared items are paused until they renew it.")]), area);
      if (!all.length) {
        if (bids.length) area.appendChild(preconCard(bids));
        area.appendChild(h("p", { className: "tk-empty", text: "No projects yet. Add the sample to see how it works, or start your own." }));
        return;
      }
      var show = "Active", query = "", reqCounts = {};
      var tlOpen = true, view = "cards";
      try {
        tlOpen = localStorage.getItem("pv-prj-tl") !== "0";
        view = localStorage.getItem("pv-prj-view") || "cards";
      } catch (e) {
        tlOpen = true;
      }
      TK.api("/api/toolkit/project-requests/counts").then(function(r) {
        reqCounts = r.counts || {};
        draw();
      }, function() {
      });
      function draw() {
        TK.clear(area);
        var list = all.filter(function(x) {
          if (show !== "all" && x.p.status !== show) return false;
          return !query || [x.p.name, x.p.code, x.p.client, x.p.address].join(" ").toLowerCase().indexOf(query) !== -1;
        });
        var act = all.filter(function(x) {
          return x.p.status === "Active";
        });
        var sum = { late: 0, value: 0, soon: 0 };
        act.forEach(function(x) {
          var vb = vsBase(x.p), i = info(x.p);
          if (vb && vb.late > 0 || i.behind) sum.late++;
          sum.value += TK.num(x.p.contract);
          var dl = x.p.end ? TK.daysFrom(x.p.end) : null;
          if (dl !== null && dl >= 0 && dl <= 30) sum.soon++;
        });
        area.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Active projects", String(act.length), all.length - act.length ? all.length - act.length + " " + T("on hold or closed") : ""), TK.stat("Behind schedule", String(sum.late), T("finish later than the baseline"), sum.late ? "tk-warn" : null), TK.stat("Finishing soon", String(sum.soon), T("in the next 30 days")), TK.stat("Contract value", TK.short(sum.value), T("active projects"))]));
        if (bids.length) area.appendChild(preconCard(bids));
        var n = function(st) {
          return all.filter(function(x) {
            return st === "all" || x.p.status === st;
          }).length;
        };
        var statusSel = TK.cell(show, function(v) {
          show = v;
          draw();
        }, { options: [["Active", T("Active") + " (" + n("Active") + ")"], ["On hold", T("On hold") + " (" + n("On hold") + ")"], ["Closed", T("Closed") + " (" + n("Closed") + ")"], ["all", T("All projects") + " (" + all.length + ")"]], label: "Show" });
        var search = TK.filterBox("Find a project", function(q) {
          query = q;
          draw();
          var again = area.querySelector(".tk-filter");
          if (again) {
            again.focus();
            again.value = q;
          }
        });
        search.value = query;
        var tl = h("details", { className: "tk-card tk-fold", open: tlOpen ? "open" : null }, [h("summary", { className: "tk-fold-head" }, [h("span", { className: "tk-card-title", text: T("Project timeline") }), h("span", { className: "tk-fold-sum", text: list.length + " " + T("projects") })]), timeline(list)]);
        tl.addEventListener("toggle", function() {
          tlOpen = tl.open;
          try {
            localStorage.setItem("pv-prj-tl", tl.open ? "1" : "0");
          } catch (e) {
          }
        });
        area.appendChild(tl);
        var cards = view === "table" ? healthTable(list, reqCounts) : h("div", { className: "tk-proj-cards" });
        if (view !== "table") list.forEach(function(x) {
          cards.appendChild(projectCard(x.id, x.p, reqCounts[x.id], x));
        });
        if (!list.length) cards = h("p", { className: "tk-empty", text: T("No projects match.") });
        var viewSel = TK.cell(view, function(v) {
          view = v;
          try {
            localStorage.setItem("pv-prj-view", v);
          } catch (e) {
          }
          draw();
        }, { label: "View", options: [["cards", T("Cards")], ["table", T("Table")]] });
        area.appendChild(TK.barCard("Projects", [search, statusSel, viewSel], [cards]));
      }
      draw();
    }, function(err) {
      TK.clear(area).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  var STEP_NAMES = { takeoff: "Plans & takeoff", boq: "BOQ", bom: "BOM", costing: "Costing, Markup & Proposal", schedule: "Master schedule", project: "Bid & documents", handover: "Award & handover" };
  var preconOpen = true;
  function preconCard(bids) {
    var G = TK.estimateGate || {};
    var order = { won: 0, submitted: 1, approved: 2, review: 3, draft: 4, lost: 9 };
    bids = bids.slice().sort(function(a, b) {
      return (order[a.gate] || 5) - (order[b.gate] || 5) || String(b.updatedAt).localeCompare(String(a.updatedAt));
    });
    var open = bids.filter(function(b) {
      return b.gate !== "lost";
    });
    var value = open.reduce(function(s, b) {
      return s + TK.num(b.summary && b.summary.total);
    }, 0);
    var tb = h("tbody");
    bids.forEach(function(b) {
      var g = G[b.gate || "draft"] || ["Draft", ""], sm = b.summary || {}, href = "#estimate/" + b.id + "/" + (sm.step || "takeoff");
      var dd = b.due ? TK.daysFrom(b.due) : null;
      tb.appendChild(h("tr", { className: b.gate === "lost" ? "pc-lost" : "" }, [h("td", {}, [h("a", { href, user: true, text: b.title || T("Untitled") }), b.client ? h("div", { className: "small muted", user: true, text: b.client }) : null, b.shared ? h("div", { className: "small muted", text: "👥 " + b.shared.owner }) : null]), h("td", {}, [h("span", { className: "tk-gate-chip " + g[1], text: T(g[0]) })]), h("td", { className: "small", text: sm.step ? T(STEP_NAMES[sm.step] || sm.step) : "—" }), h("td", { className: "small" + (dd !== null && dd < 0 && b.gate !== "submitted" && b.gate !== "won" && b.gate !== "lost" ? " tk-late-text" : ""), text: b.due ? TK.fmtDay(b.due) + (dd !== null && dd >= 0 && dd <= 7 && b.gate !== "won" && b.gate !== "lost" ? " · " + (dd === 0 ? T("today") : dd + " " + T("days")) : "") : "—" }), h("td", { className: "tk-r", text: sm.total !== void 0 ? TK.money(sm.total, false) : "—" }), h("td", { className: "tk-r small muted", text: sm.lines !== void 0 ? sm.lines + " " + T("BOQ lines") + (sm.measured ? " · " + sm.measured + " " + T("measured") : "") : "" }), h("td", { className: "tk-r" }, [b.gate === "won" && !b.shared ? h("a", { className: "btn btn-primary btn-sm", href: "#estimate/" + b.id + "/handover", text: T("Start the project") + " →" }) : h("a", { className: "btn-link small", href, text: T("Open") })])]));
    });
    var det = h("details", { className: "tk-card tk-fold pc-card", open: preconOpen ? "open" : null }, [h("summary", { className: "tk-fold-head" }, [h("span", { className: "tk-card-title", text: T("Pre-construction (estimates)") }), h("span", { className: "small muted", text: open.length + " " + T(open.length === 1 ? "bid in progress" : "bids in progress") + " · " + TK.money(value, false) })]), h("p", { className: "small muted", style: "margin:0 0 8px", text: T("Live from Estimating: each job's status, the step it's on and its current total. When a bid is won, start the project and it moves to the list below with its budget.") }), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table pc-table" }, [h("thead", {}, [h("tr", {}, ["Job", "Status", "Step", "Bid due", "Estimate", "", ""].map(function(x, i) {
      return h("th", { className: i === 4 || i === 5 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), tb])])]);
    det.addEventListener("toggle", function() {
      preconOpen = det.open;
    });
    return det;
  }
  function attentionCard(act, reqCounts) {
    var items = [];
    act.forEach(function(x) {
      var p = x.p, i = info(p), base = "#project/" + x.id;
      if (reqCounts[x.id]) items.push([0, x, reqCounts[x.id] + " " + T(reqCounts[x.id] === 1 ? "new request from the form" : "new requests from the form"), base + "/requests"]);
      if (i.rfiOver) items.push([1, x, i.rfiOver + " " + T(i.rfiOver === 1 ? "RFI overdue" : "RFIs overdue"), base + "/rfis"]);
      if (i.subLate) items.push([1, x, i.subLate + " " + T(i.subLate === 1 ? "submittal late" : "submittals late"), base + "/subs"]);
      if (i.behind) items.push([1, x, T("Behind schedule:") + " " + Math.round(i.done * 100) + "% " + T("done") + ", " + Math.round(i.timeUsed * 100) + "% " + T("of the time used"), base]);
      if (i.coPrice) items.push([2, x, i.coPrice + " " + T(i.coPrice === 1 ? "change order to price" : "change orders to price"), base + "/cos"]);
      if (p.milestone && p.milestone.date && TK.daysFrom(p.milestone.date) >= 0 && TK.daysFrom(p.milestone.date) <= 7) items.push([2, x, T("Milestone this week:") + " " + (p.milestone.name || "") + " · " + TK.fmtDay(p.milestone.date), base]);
      if (i.punchOpen && i.timeUsed > 0.85) items.push([2, x, i.punchOpen + " " + T("punch items open near the finish"), base + "/punch"]);
    });
    items.sort(function(a, b) {
      return a[0] - b[0];
    });
    var open = true;
    try {
      open = localStorage.getItem("pv-prj-att") !== "0";
    } catch (e) {
      open = true;
    }
    var det = h("details", { className: "tk-card tk-fold", open: open ? "open" : null }, [h("summary", { className: "tk-fold-head" }, [h("span", { className: "tk-card-title", text: T("Needs attention") }), h("span", { className: "tk-fold-sum", text: items.length ? items.length + " " + T(items.length === 1 ? "item" : "items") : T("all clear") })]), items.length ? h("div", { className: "tk-att" }, items.map(function(it) {
      return h("a", { className: "tk-att-row" + (it[0] === 0 ? " is-new" : it[0] === 1 ? " is-bad" : ""), href: it[3] }, [h("span", { className: "tk-att-dot", "aria-hidden": "true" }), h("strong", { user: true, text: it[1].p.name }), h("span", { text: it[2] }), h("span", { className: "tk-att-go", "aria-hidden": "true", text: "→" })]);
    })) : h("p", { className: "small muted", style: "margin:4px 0 0", text: "Nothing urgent across your active projects." })]);
    det.addEventListener("toggle", function() {
      try {
        localStorage.setItem("pv-prj-att", det.open ? "1" : "0");
      } catch (e) {
      }
    });
    return det;
  }
  function healthTable(list, reqCounts) {
    var tb = h("tbody");
    list.forEach(function(x) {
      var p = x.p, i = info(p);
      var pill = p.status !== "Active" ? h("span", { className: "tk-pill tk-pill-hold", text: T(p.status) }) : i.behind ? h("span", { className: "tk-pill tk-pill-bad", text: T("Behind") }) : h("span", { className: "tk-pill tk-pill-ok", text: T("On track") });
      var billedPct = i.contractNow > 0 ? Math.round(i.billed / i.contractNow * 100) : 0;
      var bars = h("div", { className: "tk-hb" }, [h("div", { className: "tk-hb-row", title: T("Work done") }, [h("i", { style: "width:" + Math.round(i.done * 100) + "%" })]), h("div", { className: "tk-hb-row tk-hb-time", title: T("Time used") }, [h("i", { style: "width:" + Math.round(i.timeUsed * 100) + "%" })])]);
      var rfiOpen = p.rfis.filter(function(r) {
        return r.status === "Open";
      }).length;
      tb.appendChild(h("tr", {}, [h("td", {}, [h("a", { href: "#project/" + x.id, user: true, text: p.name }), h("div", { className: "small muted", user: true, text: [p.code, p.client].filter(Boolean).join(" · ") })]), h("td", {}, [pill]), h("td", {}, [bars, h("div", { className: "small muted", text: Math.round(i.done * 100) + "% · " + Math.round(i.timeUsed * 100) + "%" })]), h("td", { className: "tk-r", text: TK.short(TK.num(p.contract)) }), h("td", { className: "tk-r", text: p.end ? TK.fmtDay(p.end) : "—" }), (function() {
        var vb = vsBase(p);
        return h("td", { className: "tk-r" + (vb && vb.late > 0 ? " tk-late-text" : ""), text: vb ? vb.text : "—" });
      })(), h("td", {}, [h("a", { className: "btn-link small", href: "#project/" + x.id + "/schedule", text: T("Schedule") })])]));
    });
    return h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table tk-health" }, [h("thead", {}, [h("tr", {}, ["Project", "Status", "Done · time used", "Contract", "Finish", "Schedule", ""].map(function(x, k) {
      return h("th", { className: k >= 3 && k <= 5 ? "tk-r" : null, text: x ? T(x) : "" });
    }))]), tb])]);
  }
  function create(p) {
    var id = TK.uid();
    TK.save("project", id, p.name, p);
    TK.flush().then(function() {
      TK.go("#project/" + id);
    });
  }
  function timeline(list) {
    var wrap = h("div", { className: "tk-timeline" });
    var dated = list.filter(function(x) {
      return x.p.start && x.p.end && x.p.end > x.p.start;
    });
    if (!dated.length) {
      wrap.appendChild(h("p", { className: "muted small", text: "Add start and end dates to see the timeline." }));
      return wrap;
    }
    var min = /* @__PURE__ */ new Date(dated.reduce(function(m, x) {
      return x.p.start < m ? x.p.start : m;
    }, dated[0].p.start) + "T00:00:00");
    var max = /* @__PURE__ */ new Date(dated.reduce(function(m, x) {
      return x.p.end > m ? x.p.end : m;
    }, dated[0].p.end) + "T00:00:00");
    min.setDate(1);
    max.setMonth(max.getMonth() + 1, 1);
    var span = max - min;
    var pos = function(d) {
      return Math.max(0, Math.min(100, (d - min) / span * 100));
    };
    var months = h("div");
    var cur = new Date(min);
    while (cur < max) {
      months.appendChild(h("span", { style: "left:" + pos(cur) + "%", text: cur.toLocaleDateString(window.PVLang && PVLang.lang === "es" ? "es" : "en-US", { month: "short", year: cur.getMonth() === 0 ? "2-digit" : void 0 }) }));
      cur.setMonth(cur.getMonth() + 1);
    }
    wrap.appendChild(h("div", { className: "tk-tl-months" }, [h("div"), months]));
    var todayPos = pos(/* @__PURE__ */ new Date(TK.today() + "T00:00:00"));
    dated.forEach(function(x) {
      var i = info(x.p);
      var s = pos(/* @__PURE__ */ new Date(x.p.start + "T00:00:00")), e = pos(/* @__PURE__ */ new Date(x.p.end + "T00:00:00"));
      wrap.appendChild(h("div", { className: "tk-tl-row" }, [h("a", { className: "tk-tl-name", href: "#project/" + x.id }, [h("span", { user: true, text: x.p.name }), h("small", { user: true, text: (x.p.code ? x.p.code + " · " : "") + TK.fmtDay(x.p.start) + " – " + TK.fmtDay(x.p.end) })]), h("div", { className: "tk-tl-track" }, [h("div", { className: "tk-tl-bar" + (i.behind ? " tk-late" : ""), style: "left:" + s + "%;width:" + Math.max(1, e - s) + "%", title: Math.round(i.done * 100) + "% " + T("work done") }, [h("i", { style: "width:" + i.done * 100 + "%" })]), h("div", { className: "tk-tl-today", style: "left:" + todayPos + "%" })])]));
    });
    wrap.appendChild(h("p", { className: "small muted", style: "margin:8px 0 0", text: "Bar = start to finish. Fill = work done. Red line = today." }));
    return wrap;
  }
  function vsBase(p) {
    var si = schedInfo(p);
    if (!si || !si.s.baseline) return null;
    return { late: si.late, finish: si.finish, text: si.late > 0 ? "+" + si.late + " " + T("days late") : si.late < 0 ? -si.late + " " + T("days early") : T("On schedule") };
  }
  function projectCard(id, p, newReq, x) {
    var i = info(p);
    var vb0 = vsBase(p), behind = i.behind || vb0 && vb0.late > 0, op0 = p.scope && p.scope.length ? orderPlan(p) : null;
    var pill = p.status !== "Active" ? h("span", { className: "tk-pill tk-pill-hold", text: T(p.status) }) : behind ? h("span", { className: "tk-pill tk-pill-bad", text: T("Behind") }) : h("span", { className: "tk-pill tk-pill-ok", text: T("On track") });
    function count(label, n, extra) {
      return h("div", {}, [T(label), h("b", { text: String(n) }), extra ? h("em", { text: extra }) : null]);
    }
    return h("a", { className: "tk-proj", href: "#project/" + id }, [h("div", { className: "tk-proj-top" }, [h("span", { className: "tk-proj-code", user: true, text: (p.code ? p.code + " · " : "") + (p.client || "") }), h("span", { style: "display:flex;gap:4px;align-items:center" }, [x && x.shared ? h("span", { className: "tk-tag", title: T("Shared with you by") + " " + x.shared.owner, text: "👥 " + x.shared.owner }) : x && x.members ? h("span", { className: "tk-tag", title: T("Teammates who can open it"), text: "👥 " + x.members }) : null, newReq ? h("span", { className: "tk-tag tk-tag-new", title: T("New requests from the form"), text: newReq + " " + T("new") }) : null, pill])]), h("h3", { user: true, text: p.name }), h("div", { className: "tk-prog" }, [h("span", { text: T("Work done") }), h("div", { className: "tk-bar" }, [h("i", { style: "width:" + i.done * 100 + "%" })]), h("span", { text: Math.round(i.done * 100) + "%" })]), h("div", { className: "tk-prog tk-time" }, [h("span", { text: T("Time used") }), h("div", { className: "tk-bar" }, [h("i", { style: "width:" + i.timeUsed * 100 + "%" })]), h("span", { text: Math.round(i.timeUsed * 100) + "%" })]), (function() {
      var vb = vsBase(p);
      return h("div", { className: "tk-counts" }, [count("Finish", p.end ? TK.fmtDay(p.end) : "—"), count("Schedule", vb ? vb.text : "—"), op0 ? count("Ordered", op0.done + "/" + op0.total, op0.overdue ? op0.overdue + " " + T("overdue") : "") : null]);
    })(), op0 && op0.next ? h("p", { className: "small pj-next" + (op0.next.st.late ? " is-late" : ""), text: "🔔 " + nextText(op0) }) : null, isEdited(p) ? h("span", { className: "pj-edited pj-edited-card", text: T("EDITED") }) : null, p.milestone && p.milestone.name ? h("p", { className: "small", style: "margin:4px 0 0" }, [T("Next milestone:") + " ", h("strong", { user: true, text: p.milestone.name }), p.milestone.date ? " · " + TK.fmtDay(p.milestone.date) : ""]) : null]);
  }
  TK.views.project = function(host, params) {
    var root = host.appendChild(h("div", { className: "tk-compact" }));
    var id = params[0], tab = params[1] || "overview";
    root.appendChild(h("p", { className: "muted", text: "Loading…" }));
    TK.load("project", id).then(function(res) {
      TK.clear(root);
      var p = res.doc.data;
      ["rfis", "subs", "cos", "bills", "punch", "logs"].forEach(function(k) {
        if (!Array.isArray(p[k])) p[k] = [];
      });
      var cs = TK.collab("project", id, res.doc, p), ro = cs.readOnly;
      function on() {
        if (ro) return;
        TK.save("project", id, p.name, p);
        refreshStats();
      }
      function rerender() {
        TK.go("#project/" + id + "/" + tab);
      }
      var sp = TK.sharePanel("project", id, p.name, cs.share);
      root.classList.toggle("tk-readonly", ro);
      function prjTitle() {
        var nm = h("span", { user: true, "data-prj-name": "", text: p.name });
        return h("h1", { className: "tk-title" }, [nm, ro ? null : " ", ro ? null : TK.renameBtn(nm, function() {
          return p.name || "";
        }, function(v) {
          p.name = v;
          nm.textContent = v;
          on();
        })]);
      }
      root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("a", { className: "tk-back", href: "#projects", text: "← All projects" }), h("div", { className: "pj-titlerow" }, [prjTitle(), p.job && p.job.sig ? h("span", { className: "pj-edited", "data-prj-edited": "", hidden: isEdited(p) ? null : "hidden", title: T("This project has changed since it was exported from the estimate") + (p.job.exportedAt ? " (" + new Date(p.job.exportedAt).toLocaleDateString() + ")" : "") + ". " + T("Its schedule or scope is no longer the same as the original estimate."), text: T("EDITED") }) : null]), h("p", { className: "tk-sub", user: true, text: [p.code, p.client].filter(Boolean).join(" · ") }), p.job && p.job.estimateId ? h("p", { className: "small", style: "margin:2px 0 0" }, [h("a", { href: "#estimate/" + p.job.estimateId + "/summary", text: "↗ " + T("Open the estimate this job came from") })]) : null, cs.share.lastBy ? h("p", { className: "small muted", style: "margin:2px 0 0" }, [T("Last saved by") + " ", h("span", { "data-no-translate": "", text: cs.share.lastBy })]) : null]), h("div", { className: "tk-actions" }, [sp.button, cs.role === "owner" ? h("button", { type: "button", className: "btn-link btn-link-danger", text: T("Delete project"), onclick: function() {
        if (!TK.confirmDelete(p.name)) return;
        TK.remove("project", id).then(function() {
          TK.go("#projects");
        });
      } }) : null])]));
      root.appendChild(sp.panel);
      if (ro) root.appendChild(TK.readOnlyBanner(cs.share));
      var stats = h("div", { className: "tk-stats" });
      function refreshStats() {
        var i = info(p);
        TK.clear(stats);
        stats.appendChild(TK.stat("Work done", Math.round(i.done * 100) + "%", Math.round(i.timeUsed * 100) + "% " + T("of the time used"), i.behind ? "tk-warn" : null));
        stats.appendChild(TK.stat("Contract", TK.short(i.contractNow), TK.short(i.coPending) + " " + T("pending change orders")));
        stats.appendChild(TK.stat("Billed", TK.short(i.billed), TK.short(i.toFinish) + " " + T("left to bill")));
        stats.appendChild(TK.stat("Overdue", String(i.rfiOver + i.subLate), i.rfiOver + " " + T("RFIs") + " · " + i.subLate + " " + T("submittals"), i.rfiOver + i.subLate ? "tk-warn" : null));
      }
      refreshStats();
      var tabs = h("nav", { className: "tk-tabs2" });
      var counts = { rfis: p.rfis.length, subs: p.subs.length, cos: p.cos.length, bills: p.bills.length, punch: p.punch.filter(function(x) {
        return !x.done;
      }).length, logs: p.logs.length };
      var groups = null;
      var PT = [["overview", "Summary"], ["contract", "Contract"], ["boq", "BOQ"], ["bom", "BOM"], ["manpower", "Manpower"], ["expenses", "Expense tracker"], ["schedule", "Master schedule"], ["invoices", "Invoices"], ["orders", "Materials & orders"]];
      if (!PT.some(function(t) {
        return t[0] === tab;
      })) tab = "overview";
      PT.forEach(function(t) {
        tabs.appendChild(h("a", { href: "#project/" + id + "/" + t[0], "aria-current": t[0] === tab ? "page" : null, "data-tab": t[0] }, [T(t[1])]));
      });
      TK.api("/api/toolkit/project-requests/counts").then(function(r) {
        var n = (r.counts || {})[id], a = tabs.querySelector('[data-tab="requests"]');
        if (n && a) a.appendChild(h("b", { className: "tk-new-badge", text: String(n) }));
      }, function() {
      });
      if (!groups) root.appendChild(tabs);
      var body = h("div");
      root.appendChild(body);
      (TAB_VIEWS[tab] || TK.projectTabViews && TK.projectTabViews[tab] || p.job && TK.projectExtraViews && TK.projectExtraViews[tab] || TAB_VIEWS.overview)(body, p, on, rerender, id);
    }, function(err) {
      TK.clear(root).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  function table(body, opts) {
    var rows = opts.rows, tbody = h("tbody"), trs = [];
    var add = function() {
      rows.push(opts.newRow());
      opts.on();
      opts.rerender();
    };
    rows.forEach(function(r, idx) {
      var tr = h("tr");
      tr.setAttribute("data-q", opts.cols.map(function(c) {
        var v = r[c[0]];
        return typeof v === "string" ? T(v) + " " + v : "";
      }).join(" ").toLowerCase());
      trs.push(tr);
      opts.cols.forEach(function(c) {
        var o = c[2] || {};
        if (o.type === "checkbox") {
          tr.appendChild(h("td", {}, [h("input", { type: "checkbox", "aria-label": T(c[1]), checked: !!r[c[0]], onchange: function(e) {
            r[c[0]] = e.target.checked;
            opts.on();
          } })]));
          return;
        }
        var input = TK.cell(r[c[0]], function(v) {
          r[c[0]] = v;
          opts.on();
          if (o.redraw) opts.rerender();
        }, { type: o.type, options: o.options ? o.options.map(function(x) {
          return Array.isArray(x) ? x : [x, T(x)];
        }) : null, label: T(c[1]), placeholder: o.placeholder });
        var late = o.late && o.late(r);
        var td = h("td", { className: o.cls || null }, [late ? h("div", { className: "tk-cellrow tk-cell-late" }, [input, h("span", { className: "tk-late-text", text: late })]) : input]);
        tr.appendChild(td);
      });
      tr.appendChild(h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": "Remove row", text: "×", onclick: function() {
        rows.splice(idx, 1);
        opts.on();
        opts.rerender();
      } })]));
      tbody.appendChild(tr);
    });
    if (!rows.length) tbody.appendChild(h("tr", {}, [h("td", { colspan: String(opts.cols.length + 1), className: "tk-empty", text: opts.empty })]));
    var search = rows.length > 6 ? TK.filterBox("Search", function(q) {
      trs.forEach(function(tr) {
        tr.hidden = !!q && tr.getAttribute("data-q").indexOf(q) === -1;
      });
    }) : null;
    body.appendChild(TK.barCard(opts.title, [search, TK.btn(opts.addLabel, add, "btn btn-primary btn-sm")], [opts.intro ? TK.about(opts.intro) : null, h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, opts.cols.map(function(c) {
      return h("th", { className: (c[2] || {}).cls || null, text: c[1] });
    }).concat([h("th")]))]), tbody, opts.foot ? h("tfoot", {}, [opts.foot]) : null])]), rows.length > 10 ? h("div", { className: "tk-add-row" }, [TK.btn(opts.addLabel, add)]) : null]));
  }
  function overdueText(field, openWhen) {
    return function(r) {
      if (!r[field] || !openWhen(r)) return "";
      var n = TK.daysFrom(r[field]);
      if (n < 0) return Math.abs(n) + " " + T(Math.abs(n) === 1 ? "day late" : "days late");
      if (n === 0) return T("Due today");
      return "";
    };
  }
  function nextNo(rows, key, prefix, pad) {
    var n = rows.reduce(function(m, r) {
      var x = parseInt(String(r[key]).replace(/\D/g, ""), 10);
      return isFinite(x) && x > m ? x : m;
    }, 0) + 1;
    return (prefix || "") + String(n).padStart(pad || 3, "0");
  }
  var PV_SECTIONS = [["logs", "Daily log"], ["rfis", "RFIs"], ["subs", "Submittals"], ["cos", "Change orders (with amounts)"], ["punch", "Punch list"], ["bills", "Billing (pay applications)"]];
  function clientViewCard(p, id) {
    var card = h("div"), link = null, loaded = false, defaults = ["logs", "rfis", "subs", "cos", "punch"];
    function save(sections) {
      return TK.flush().then(function() {
        return TK.api("/api/toolkit/project-view/link", { method: "POST", body: { projectId: id, sections } });
      }).then(function(r) {
        link = r.link;
        draw();
      }, function(err) {
        TK.toast(err.message, "error");
        draw();
      });
    }
    function boxes(current, onChange) {
      return h("div", { className: "tk-rq-typesel" }, PV_SECTIONS.map(function(x) {
        var cb = h("input", { type: "checkbox", checked: current.indexOf(x[0]) !== -1 });
        cb.addEventListener("change", function() {
          onChange(x[0], cb.checked);
        });
        return h("label", { className: "small" }, [cb, " " + T(x[1])]);
      }));
    }
    function draw() {
      TK.clear(card);
      if (!loaded) {
        card.appendChild(TK.card("Client view", [h("p", { className: "muted small", text: "Loading…" })]));
        return;
      }
      if (!link) {
        var pick = defaults.slice();
        card.appendChild(TK.barCard("Client view", [], [h("p", { className: "small", text: "Give the owner, GC or architect a read-only page of this project: progress, next milestone and the parts you choose below. It updates by itself every time you save. Budgets, costs, cost codes, buyout, quotes and margins are never shown." }), h("p", { className: "tk-label", style: "margin:8px 0 4px", text: "They can see" }), boxes(pick, function(k, on) {
          pick = on ? pick.concat([k]) : pick.filter(function(x) {
            return x !== k;
          });
        }), h("div", { className: "tk-add-row" }, [TK.btn("Create client view link", function(e) {
          e.target.disabled = true;
          save(pick);
        }, "btn btn-primary btn-sm")])]));
        return;
      }
      var secs = link.sections.slice();
      var msgEn = "Hi! Here is a live page for " + p.name + ": progress, daily log and open items. It updates whenever I do, no account needed:\n" + link.url;
      var msgEs = "¡Hola! Aquí tienen una página en vivo de " + p.name + ": avance, bitácora diaria y pendientes. Se actualiza cada vez que yo la actualizo, sin cuenta:\n" + link.url;
      var seen = link.views ? T("Opened") + " " + link.views + "× · " + T("last") + " " + String(link.viewedAt).slice(0, 10) : T("Not opened yet");
      card.appendChild(TK.barCard("Client view", [h("span", { className: "tk-tag", text: "● " + T("On") })], [h("div", { className: "tk-ea-add" }, [h("code", { className: "tk-ea-addr", "data-no-translate": "", text: link.url }), TK.btn("Copy link", function() {
        TK.copyText(link.url);
      }, "btn btn-primary btn-sm")]), h("div", { className: "tk-add-row", style: "margin:6px 0" }, [h("a", { className: "btn btn-secondary btn-sm", href: link.url, target: "_blank", rel: "noopener", text: T("See what the client sees") + " ↗" }), TK.btn("Copy message (EN + ES)", function() {
        TK.copyText(msgEn + "\n\n" + msgEs);
      }), h("a", { className: "btn btn-secondary btn-sm", href: "https://wa.me/?text=" + encodeURIComponent(msgEn + "\n\n" + msgEs), target: "_blank", rel: "noopener", text: "WhatsApp" })]), h("p", { className: "small muted", text: seen }), h("details", { className: "tk-about" }, [h("summary", { text: T("What they can see") }), boxes(secs, function(k, on) {
        secs = on ? secs.concat([k]) : secs.filter(function(x) {
          return x !== k;
        });
        save(secs);
      }), h("div", { className: "tk-add-row" }, [TK.btn("Turn off this link", function() {
        if (!window.confirm(T("Turn off the client view? The link stops working at once. You can make a new one later."))) return;
        TK.api("/api/toolkit/project-view/link/" + link.token, { method: "DELETE" }).then(function() {
          link = null;
          draw();
        }, function(err) {
          TK.toast(err.message, "error");
        });
      }, "btn-link btn-link-danger")])]), h("p", { className: "small muted", text: "Anyone with the link can see the parts you ticked, so send it to the project's people only." })]));
    }
    draw();
    TK.api("/api/toolkit/project-view/link?p=" + encodeURIComponent(id)).then(function(r) {
      link = r.link;
      if (r.defaults) defaults = r.defaults;
      loaded = true;
      draw();
    }, function() {
      loaded = true;
      draw();
    });
    return card;
  }
  var RQ_TYPES = [["rfi", "Question (RFI)"], ["change", "Change request"], ["issue", "Site issue"], ["material", "Material request"], ["other", "Something else"]];
  function rqLabel(k) {
    var x = RQ_TYPES.filter(function(t) {
      return t[0] === k;
    })[0];
    return T(x ? x[1] : k);
  }
  function requestLinkCard(p, id) {
    var card = h("div"), link = null, loaded = false;
    function save(types, then) {
      return TK.flush().then(function() {
        return TK.api("/api/toolkit/project-requests/link", { method: "POST", body: { projectId: id, projectName: p.name, company: p.myCompany || p.client || "", types } });
      }).then(function(r) {
        link = r.link;
        draw();
        if (then) then();
      }, function(err) {
        TK.toast(err.message, "error");
      });
    }
    function typeBoxes(current, onChange) {
      return h("div", { className: "tk-rq-typesel" }, RQ_TYPES.map(function(t) {
        var cb = h("input", { type: "checkbox", checked: current.indexOf(t[0]) !== -1 });
        cb.addEventListener("change", function() {
          onChange(t[0], cb.checked);
        });
        return h("label", { className: "small" }, [cb, " " + rqLabel(t[0])]);
      }));
    }
    function draw() {
      TK.clear(card);
      if (!loaded) {
        card.appendChild(TK.card("Request form for this project", [h("p", { className: "muted small", text: "Loading…" })]));
        return;
      }
      if (!link) {
        var pick = RQ_TYPES.map(function(t) {
          return t[0];
        });
        card.appendChild(TK.barCard("Request form for this project", [], [h("p", { className: "small", text: "Make a link the owner, the GC and the crew can open on any phone, no account needed, to send you questions (RFIs), change requests, site issues and material requests. Everything they send lands here, ready to add to the RFI log, change orders or punch list." }), h("p", { className: "tk-label", style: "margin:8px 0 4px", text: "They can send" }), typeBoxes(pick, function(k, on) {
          pick = on ? pick.concat([k]) : pick.filter(function(x) {
            return x !== k;
          });
        }), h("div", { className: "tk-add-row" }, [TK.btn("Create request link", function(e) {
          e.target.disabled = true;
          save(pick);
        }, "btn btn-primary btn-sm")])]));
        return;
      }
      var types = link.types.slice();
      var shareEn = "Hi! For " + p.name + ", please send questions (RFIs), change requests, site issues and material requests through this form. No account needed, English or Spanish:\n" + link.url;
      var shareEs = "¡Hola! Para " + p.name + ", envíen preguntas (RFI), solicitudes de cambio, problemas en obra y pedidos de material con este formulario. No necesitan cuenta, en inglés o español:\n" + link.url;
      card.appendChild(TK.barCard("Request form for this project", [h("span", { className: "tk-tag", text: "● " + T("On") })], [h("div", { className: "tk-ea-add" }, [h("code", { className: "tk-ea-addr", "data-no-translate": "", text: link.url }), TK.btn("Copy link", function() {
        TK.copyText(link.url);
      }, "btn btn-primary btn-sm")]), h("div", { className: "tk-add-row", style: "margin:6px 0" }, [h("a", { className: "btn btn-secondary btn-sm", href: link.url, target: "_blank", rel: "noopener", text: T("Open the form") + " ↗" }), TK.btn("Copy message for the team (EN + ES)", function() {
        TK.copyText(shareEn + "\n\n" + shareEs);
      }), h("a", { className: "btn btn-secondary btn-sm", href: "https://wa.me/?text=" + encodeURIComponent(shareEn + "\n\n" + shareEs), target: "_blank", rel: "noopener", text: "WhatsApp" })]), h("details", { className: "tk-about" }, [h("summary", { text: T("Settings") }), h("p", { className: "tk-label", style: "margin:8px 0 4px", text: "They can send" }), typeBoxes(types, function(k, on) {
        types = on ? types.concat([k]) : types.filter(function(x) {
          return x !== k;
        });
        if (types.length) save(types);
      }), h("div", { className: "tk-add-row" }, [TK.btn("Turn off this link", function() {
        if (!window.confirm(T("Turn off this request link? People who have it can't send requests anymore. Requests already received stay here."))) return;
        TK.api("/api/toolkit/project-requests/link/" + link.token, { method: "DELETE" }).then(function() {
          link = null;
          draw();
        }, function(err) {
          TK.toast(err.message, "error");
        });
      }, "btn-link btn-link-danger")])]), h("p", { className: "small muted", text: "Anyone with the link can send requests, so share it with the project's people only. You get a notification for each new request." })]));
    }
    draw();
    TK.api("/api/toolkit/project-requests/link?p=" + encodeURIComponent(id)).then(function(r) {
      link = r.link;
      loaded = true;
      draw();
    }, function() {
      loaded = true;
      draw();
    });
    return card;
  }
  function requestsList(p, on, id) {
    var box = h("div", {}, [h("p", { className: "muted small", text: "Loading…" })]);
    function nextNoLocal(rows, key, prefix, pad) {
      return nextNo(rows, key, prefix, pad);
    }
    function addAs(r, kind) {
      var label;
      var who = [r.name, r.company].filter(Boolean).join(", ");
      var text = r.subject + (r.details ? " — " + r.details : "");
      if (kind === "rfi") {
        var no = nextNoLocal(p.rfis, "no", "", 3);
        p.rfis.push({ id: TK.uid(), no, subject: r.subject + (who ? " (" + T("from") + " " + who + ")" : ""), sent: TK.today(), due: r.neededBy || (function() {
          var d = /* @__PURE__ */ new Date();
          d.setDate(d.getDate() + 7);
          return d.toISOString().slice(0, 10);
        })(), status: "Open", answer: "" });
        label = "RFI " + no;
      } else if (kind === "co") {
        var cno = nextNoLocal(p.cos, "no", "CO-", 2);
        p.cos.push({ id: TK.uid(), no: cno, desc: text.slice(0, 300) + (who ? " (" + who + ")" : ""), amount: 0, status: "Pricing" });
        label = cno;
      } else if (kind === "punch") {
        p.punch.push({ id: TK.uid(), item: text.slice(0, 200), where: r.location || "", who: "", done: false });
        label = T("Punch item");
      } else {
        p.logs.push({ id: TK.uid(), date: TK.today(), weather: "", crew: "", notes: rqLabel(r.type) + ": " + text.slice(0, 400) + (who ? " (" + who + ")" : "") });
        label = T("Daily log");
      }
      on();
      TK.api("/api/toolkit/project-requests/" + r.id, { method: "PATCH", body: { status: "added", addedAs: label } }).then(function() {
        TK.toast(T("Added as") + " " + label + ".", "ok");
        load();
      }, function(err) {
        TK.toast(err.message, "error");
      });
    }
    function setStatus(r, status2) {
      TK.api("/api/toolkit/project-requests/" + r.id, { method: "PATCH", body: { status: status2 } }).then(load, function(err) {
        TK.toast(err.message, "error");
      });
    }
    var DEF = { rfi: "rfi", change: "co", issue: "punch", material: "log", other: "log" };
    var KINDS = [["rfi", "RFI"], ["co", "Change order"], ["punch", "Punch item"], ["log", "Daily log note"]];
    function card(r) {
      var phone = String(r.phone || "").replace(/[^\d+]/g, "").replace(/^\+/, "");
      var pickKind = DEF[r.type] || "log";
      var sel = TK.cell(pickKind, function(v) {
        pickKind = v;
      }, { label: "Add as", options: KINDS.map(function(k) {
        return [k[0], T(k[1])];
      }) });
      return h("div", { className: "tk-rq" + (r.status === "new" ? " is-new" : "") }, [h("div", { className: "tk-rq-top" }, [h("span", { className: "tk-tag", text: rqLabel(r.type) }), r.status === "new" ? h("span", { className: "tk-tag tk-tag-new", text: T("New") }) : h("span", { className: "small muted", text: r.status === "added" ? "✓ " + T("Added as") + " " + r.addedAs : T("Dismissed") }), h("span", { className: "small muted", style: "margin-left:auto", text: TK.fmtDay(r.createdAt.slice(0, 10)) })]), h("strong", { className: "tk-rq-subj", "data-no-translate": "", text: r.subject }), r.details ? h("p", { className: "tk-rq-det", "data-no-translate": "", text: r.details }) : null, h("p", { className: "small muted", style: "margin:2px 0 6px" }, [h("span", { "data-no-translate": "", text: [r.name, r.company].filter(Boolean).join(", ") }), r.location ? " · " + T("Where:") + " " : "", r.location ? h("span", { "data-no-translate": "", text: r.location }) : null, r.neededBy ? " · " + T("Needed by") + " " + TK.fmtDay(r.neededBy) : "", r.lang === "es" ? " · ES" : ""]), h("div", { className: "tk-add-row", style: "margin:0" }, [r.status === "new" ? sel : null, r.status === "new" ? TK.btn("Add", function() {
        addAs(r, pickKind);
      }, "btn btn-primary btn-sm") : null, r.email ? h("a", { className: "btn btn-secondary btn-sm", href: "mailto:" + encodeURIComponent(r.email) + "?subject=" + encodeURIComponent("Re: " + r.subject), text: T("Reply by email") }) : null, phone ? h("a", { className: "btn btn-secondary btn-sm", href: "https://wa.me/" + phone, target: "_blank", rel: "noopener", text: "WhatsApp" }) : null, r.status === "new" ? TK.btn("Dismiss", function() {
        setStatus(r, "dismissed");
      }, "btn-link") : TK.btn("Move back to New", function() {
        setStatus(r, "new");
      }, "btn-link")])]);
    }
    function load() {
      TK.api("/api/toolkit/project-requests?p=" + encodeURIComponent(id)).then(function(res) {
        TK.clear(box);
        var list = res.requests || [], fresh = list.filter(function(r) {
          return r.status === "new";
        }), done = list.filter(function(r) {
          return r.status !== "new";
        });
        if (!list.length) {
          box.appendChild(h("p", { className: "tk-empty", text: "No requests yet. Share the form link with the owner, the GC and the crew." }));
          return;
        }
        box.appendChild(h("p", { className: "tk-label", style: "margin:0 0 6px", text: T("New") + " (" + fresh.length + ")" }));
        if (!fresh.length) box.appendChild(h("p", { className: "small muted", text: "All caught up." }));
        fresh.forEach(function(r) {
          box.appendChild(card(r));
        });
        if (done.length) box.appendChild(h("details", { className: "tk-about", style: "margin-top:12px" }, [h("summary", { text: T("Handled") + " (" + done.length + ")" })].concat(done.map(card))));
        var a = document.querySelector('[data-tab="requests"] .tk-new-badge');
        if (a) {
          if (fresh.length) a.textContent = String(fresh.length);
          else a.remove();
        }
      }, function(err) {
        TK.clear(box).appendChild(h("p", { className: "tk-empty", text: err.message }));
      });
    }
    load();
    return TK.barCard("Requests received", [TK.btn("Refresh", function() {
      load();
    }, "btn-link")], [box]);
  }
  function schedInfo(p) {
    var s = p.schedule;
    if (!s || !s.acts || !s.acts.length || !TK.scheduleTest) return null;
    try {
      var c = TK.scheduleTest.cpm(s.acts), DAYS = TK.scheduleTest.dayDate;
      var iso = function(d) {
        return d.toISOString().slice(0, 10);
      };
      var finish = iso(c.end ? DAYS(Math.ceil(c.end) - 1, s) : /* @__PURE__ */ new Date(s.start + "T00:00:00Z"));
      var acts = s.acts.filter(function(a) {
        return !a.milestone;
      }).map(function(a) {
        return { a, start: iso(DAYS(Math.floor(c.ES[a.id]), s)), end: iso(DAYS(Math.max(0, Math.ceil(c.EF[a.id]) - 1), s)), crit: c.LS[a.id] - c.ES[a.id] < 0.01 };
      });
      var late = s.baseline ? TK.scheduleShift(s.baseline.finish, finish, s) : 0;
      return { s, c, finish, acts, late };
    } catch (e) {
      return null;
    }
  }
  function addWork(isoD, n, sat) {
    var dt = /* @__PURE__ */ new Date(isoD + "T00:00:00Z"), step = n < 0 ? -1 : 1, left = Math.abs(n);
    while (left > 0) {
      dt = new Date(dt.getTime() + step * 864e5);
      var wd = dt.getUTCDay();
      if (wd !== 0 && (wd !== 6 || sat)) left--;
    }
    return dt.toISOString().slice(0, 10);
  }
  function orderPlan(p) {
    var si = schedInfo(p), lead = TK.num(p.leadDays) >= 0 && p.leadDays !== void 0 && p.leadDays !== "" ? TK.num(p.leadDays) : 5;
    var startOf = {};
    if (si) si.acts.forEach(function(x) {
      var k = x.a.cat || "General";
      if (!startOf[k] || x.start < startOf[k]) startOf[k] = x.start;
    });
    var jobStart = si ? si.s.start : p.start || TK.today(), sat = si && si.s.sat, today = TK.today();
    var items = [], lines = (p.scope || []).map(function(l) {
      var need = startOf[l.cat] || startOf.General || jobStart;
      var by = addWork(need, -lead, sat);
      var mats = (l.materials || []).map(function(m) {
        var st = status(m.done, m.doneAt, by, today);
        var it = { line: l, m, need, by, st, name: m.name, cat: l.cat };
        items.push(it);
        return it;
      });
      if (l.bySub) return { l, mats: [], need, by, done: false, doneAt: "", st: { done: false, late: false, text: T("Covered by the subcontract") }, covered: true };
      var done = mats.length ? mats.every(function(x) {
        return x.m.done;
      }) : !!l.done;
      var doneAt = mats.length ? done ? mats.map(function(x) {
        return x.m.doneAt || "";
      }).sort().pop() : "" : l.doneAt || "";
      var lst = status(done, doneAt, by, today);
      if (!mats.length) items.push({ line: l, m: null, need, by, st: lst, name: l.name, cat: l.cat });
      return { l, mats, need, by, done, doneAt, st: lst };
    });
    var open = items.filter(function(x) {
      return !x.st.done;
    }).sort(function(a, b) {
      return a.by.localeCompare(b.by);
    });
    return { lines, items, lead, next: open[0] || null, overdue: open.filter(function(x) {
      return x.st.late;
    }).length, lateOrders: items.filter(function(x) {
      return x.st.done && x.st.late;
    }).length, total: items.length, done: items.filter(function(x) {
      return x.st.done;
    }).length };
  }
  function status(done, doneAt, by, today) {
    if (done) {
      var d0 = doneAt ? Math.round((Date.parse(doneAt) - Date.parse(by)) / 864e5) : 0;
      return { done: true, late: d0 > 0, days: d0, text: d0 > 0 ? T("Ordered") + " " + d0 + " " + T("days late") : T("Ordered on time") };
    }
    var dl = Math.round((Date.parse(by) - Date.parse(today)) / 864e5);
    return { done: false, late: dl < 0, days: dl, text: dl < 0 ? T("Overdue by") + " " + -dl + " " + T("days") : dl === 0 ? T("Order today") : T("Order within") + " " + dl + " " + T("days") };
  }
  TK.projectOrders = orderPlan;
  function nextText(op) {
    var x = op.next;
    if (!x) return "";
    return (x.m ? T("Order") + " " + x.name + " (" + T(x.cat) + ")" : x.name) + " · " + T("by") + " " + TK.fmtDay(x.by) + " · " + x.st.text;
  }
  function isEdited(p) {
    return !!(p.job && p.job.sig && TK.projectSig && TK.projectSig(p) !== p.job.sig);
  }
  function ensureSchedule(p, on) {
    if (p.schedule && p.schedule.acts && p.schedule.acts.length) return Promise.resolve(p.schedule);
    var est = p.job && p.job.estimateId;
    var src = est ? TK.load("estimate", est).then(function(r) {
      return r.doc.data;
    }, function() {
      return null;
    }) : Promise.resolve(null);
    return src.then(function(ed) {
      var s;
      if (ed && ed.schedule && ed.schedule.acts && ed.schedule.acts.length) s = JSON.parse(JSON.stringify(ed.schedule));
      else if (ed && ed.boq && ed.boq.length && TK.scheduleTest) {
        s = { start: p.start || TK.today(), hpd: 8, acts: [] };
        s.acts = TK.scheduleTest.build(ed);
      } else {
        s = { start: p.start || TK.today(), hpd: 8, acts: [] };
        TK.scheduleStarter(s);
      }
      delete s.sim;
      if (!s.start) s.start = p.start || TK.today();
      if (!s.hpd) s.hpd = 8;
      TK.scheduleBaseline(s);
      p.schedule = s;
      var si = schedInfo(p);
      if (si) {
        p.start = s.start;
        p.end = si.finish;
      }
      on();
      return s;
    });
  }
  function projectSchedule(body, p, on, rerender, id) {
    var box = h("div", {}, [h("p", { className: "muted", text: T("Loading…") })]);
    body.appendChild(box);
    ensureSchedule(p, on).then(function() {
      TK.clear(box);
      var proxy = { schedule: p.schedule, project: { name: p.name }, boq: [] };
      var save = function() {
        var si = schedInfo(p);
        if (si) {
          p.start = p.schedule.start;
          p.end = si.finish;
        }
        on();
        var ed = document.querySelector("[data-prj-edited]");
        if (ed) ed.hidden = !isEdited(p);
      };
      box.appendChild(h("p", { className: "small muted", style: "margin:0 0 6px", text: T("This job's own schedule. Adjust it when things change on site (a delay, a longer activity, a new link): the grey bars show the baseline, so you can see what moved.") + (p.job && p.job.estimateId ? " " + T("It started as a copy of the estimate's master schedule.") : "") }));
      var op = p.scope && p.scope.length ? orderPlan(p) : null;
      var markers = op ? function(a) {
        var by = {};
        op.items.filter(function(x) {
          return x.cat === a.cat;
        }).forEach(function(x) {
          var date = x.st.done ? (x.m ? x.m.doneAt : x.line.doneAt) || x.by : x.by, cls = x.st.done ? x.st.late ? "late" : "ok" : x.st.late ? "over" : "due";
          var k = date + cls;
          (by[k] || (by[k] = { date, cls, names: [] })).names.push(x.name);
        });
        return Object.keys(by).map(function(k) {
          var g = by[k];
          var what = { ok: T("Ordered on time"), late: T("Ordered late"), due: T("Order by"), over: T("Overdue — order by") }[g.cls];
          return { date: g.date, cls: g.cls, title: what + " " + TK.fmtDay(g.date) + ": " + g.names.join(", ") };
        });
      } : null;
      if (op) box.appendChild(h("p", { className: "small", style: "margin:0 0 6px" }, [h("span", { className: "gt-mk-key is-ok", text: "◆" }), " " + T("ordered on time") + "  ", h("span", { className: "gt-mk-key is-late", text: "◆" }), " " + T("ordered late") + "  ", h("span", { className: "gt-mk-key is-due", text: "○" }), " " + T("order by") + "  ", h("span", { className: "gt-mk-key is-over", text: "○" }), " " + T("overdue") + (op.next ? " · 🔔 " + T("Next priority:") + " " + nextText(op) : "")]));
      TK.scheduleStep(box, proxy, save, { project: true, markers });
    }, function(e) {
      TK.clear(box).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  }
  function projectOrders(body, p, on, rerender, id) {
    var box = h("div");
    body.appendChild(box);
    ensureSchedule(p, on).then(function() {
      if (!p.scope || !p.scope.length) {
        box.appendChild(TK.barCard("Materials & orders", [], [h("p", { className: "tk-empty", text: p.job && p.job.estimateId ? T("This project has no scope yet. Open its estimate → Preview → Update the project.") : T("Materials come from an estimate: open it, go to Preview and press Export to Projects.") })]));
        return;
      }
      var op = orderPlan(p);
      var leadIn = TK.cell(op.lead, function(v) {
        p.leadDays = Math.max(0, Math.round(TK.num(v)));
        on();
      }, { type: "number", label: "Lead time (work days)" });
      leadIn.addEventListener("change", rerender);
      box.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Ordered", op.done + " / " + op.total, Math.round(op.total ? op.done / op.total * 100 : 0) + "% " + T("of the materials")), TK.stat("Overdue", String(op.overdue), T("not ordered by their order-by date"), op.overdue ? "tk-stat-bad" : ""), TK.stat("Ordered late", String(op.lateOrders), T("ticked after their order-by date"), op.lateOrders ? "tk-warn" : ""), TK.stat("Next priority", op.next ? TK.fmtDay(op.next.by) : "—", op.next ? op.next.m ? op.next.name : op.next.name : T("Everything is ordered"), op.next && op.next.st.late ? "tk-stat-bad" : "")]));
      var tb = h("tbody"), lastCat = null;
      op.lines.forEach(function(L) {
        var l = L.l;
        if (l.cat !== lastCat) {
          lastCat = l.cat;
          tb.appendChild(h("tr", { className: "tk-group" }, [h("td", { colspan: "6", text: T(l.cat) })]));
        }
        var rowCb = null;
        if (!L.mats.length && !L.covered) {
          rowCb = h("input", { type: "checkbox", checked: L.done, "aria-label": T("Ordered") + ": " + l.name });
          rowCb.addEventListener("change", function() {
            l.done = rowCb.checked;
            l.doneAt = rowCb.checked ? TK.today() : "";
            on();
            rerender();
          });
        }
        tb.appendChild(h("tr", { className: "or-line" + (L.done ? " is-done" : "") + (L.covered ? " is-covered" : "") }, [h("td", {}, [h("strong", { "data-no-translate": "", text: l.name }), l.bySub ? h("span", { className: "tk-tag", text: T("By subcontractor:") + " " + l.bySub }) : null]), h("td", { className: "tk-r", text: TK.fixed(l.qty, 2) + " " + (l.unit || "") }), h("td", { className: "small", text: T("Needed") + " " + TK.fmtDay(L.need) }), h("td", { className: "small", text: T("Order by") + " " + TK.fmtDay(L.by) }), h("td", { className: "small or-st " + (L.st.done ? L.st.late ? "is-late" : "is-ok" : L.st.late ? "is-over" : ""), text: L.covered ? L.st.text : L.mats.length ? L.done ? "✓ " + T("Complete") + " · " + TK.fmtDay(L.doneAt) : L.mats.filter(function(x) {
          return x.m.done;
        }).length + " / " + L.mats.length + " " + T("ordered") : L.st.text + (L.done && L.doneAt ? " · " + TK.fmtDay(L.doneAt) : "") }), h("td", { className: "tk-r" }, [rowCb])]));
        L.mats.forEach(function(x) {
          var m = x.m;
          var cb = h("input", { type: "checkbox", checked: !!m.done, "aria-label": T("Ordered") + ": " + m.name });
          cb.addEventListener("change", function() {
            m.done = cb.checked;
            m.doneAt = cb.checked ? TK.today() : "";
            on();
            rerender();
          });
          var dateIn = m.done ? TK.cell(m.doneAt || TK.today(), function(v) {
            m.doneAt = v;
            on();
          }, { type: "date", label: "Ordered on" }) : null;
          if (dateIn) dateIn.addEventListener("change", rerender);
          tb.appendChild(h("tr", { className: "or-mat" + (m.done ? " is-done" : "") }, [h("td", {}, [h("span", { className: "or-ind", "aria-hidden": "true", text: "↳" }), h("span", { "data-no-translate": "", text: m.name }), m.supplier ? h("span", { className: "small muted", "data-no-translate": "", text: " · " + m.supplier }) : null]), h("td", { className: "tk-r small", text: TK.fixed(m.qty, 2) + " " + (m.unit || "") }), h("td"), h("td", { className: "small muted", text: TK.fmtDay(x.by) }), h("td", { className: "small or-st " + (x.st.done ? x.st.late ? "is-late" : "is-ok" : x.st.late ? "is-over" : "") }, [x.st.text, dateIn ? h("span", { className: "or-date" }, [" · ", dateIn]) : null]), h("td", { className: "tk-r" }, [cb])]));
        });
      });
      box.appendChild(TK.barCard("Materials & orders", [h("label", { className: "or-lead" }, [h("span", { className: "small", text: T("Lead time") }), leadIn, h("span", { className: "small muted", text: T("work days") })])], [TK.about("The approved BOQ from the estimate, with each row's materials under it. Tick a material when you order it: the date is saved (you can change it). When every material of a row is ticked, the row turns green. Order by = when its trade starts in the master schedule, minus the lead time; ticking after that date counts as late, and the Master schedule shows each order on its activity."), op.next ? h("p", { className: "or-next" + (op.next.st.late ? " is-late" : "") }, [h("strong", { text: "🔔 " + T("Next priority:") + " " }), nextText(op)]) : h("p", { className: "or-next is-ok", text: "✓ " + T("Everything is ordered.") }), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table or-table" }, [h("thead", {}, [h("tr", {}, ["Item / material", "Qty", "", "Order by", "Status", "Ordered"].map(function(x, i) {
        return h("th", { className: i === 1 || i === 5 ? "tk-r" : "", text: x ? T(x) : "" });
      }))]), tb])])]));
    });
  }
  function projectSummary(body, p, on, id) {
    var box = h("div");
    body.appendChild(box);
    ensureSchedule(p, on).then(function() {
      var si = schedInfo(p), today = TK.today();
      var left = p.end ? TK.daysFrom(p.end) : null;
      var lateTxt = !si || !si.s.baseline ? "—" : si.late > 0 ? "+" + si.late + " " + T("days late") : si.late < 0 ? -si.late + " " + T("days early") : T("On schedule");
      box.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Status", T(p.status || "Active"), p.myRole ? T(p.myRole) : ""), TK.stat("Finish", p.end ? TK.fmtDay(p.end) : "—", si && si.s.baseline ? T("baseline") + " " + TK.fmtDay(si.s.baseline.finish) : "", si && si.late > 0 ? "tk-stat-bad" : ""), TK.stat("Schedule", lateTxt, si ? si.acts.length + " " + T("activities") + " · " + si.acts.filter(function(x) {
        return x.crit;
      }).length + " " + T("critical") : "", si && si.late > 0 ? "tk-stat-bad" : ""), TK.stat("Work done", Math.round(TK.num(p.pct)) + "%", left !== null ? left >= 0 ? left + " " + T("days left") : -left + " " + T("days past the finish") : ""), TK.stat("Contract value", TK.money(TK.num(p.contract), false), p.job && p.job.baseline ? T("estimate") + " " + TK.money(p.job.baseline.selling, false) : "")]));
      if (p.scope && p.scope.length) {
        var op = orderPlan(p);
        box.appendChild(h("a", { className: "or-next or-next-link" + (op.next && op.next.st.late ? " is-late" : !op.next ? " is-ok" : ""), href: "#project/" + id + "/orders" }, op.next ? [h("strong", { text: "🔔 " + T("Next priority:") + " " }), nextText(op), op.overdue ? h("span", { className: "small", text: " · " + op.overdue + " " + T("overdue") }) : null, h("span", { className: "small", text: " →" })] : ["✓ " + T("Everything is ordered.") + " (" + op.done + "/" + op.total + ")"]));
      }
      if (si) {
        var in14 = function(d) {
          var n = TK.daysFrom(d);
          return n >= 0 && n <= 14;
        };
        var now = si.acts.filter(function(x) {
          return x.start <= today && x.end >= today;
        });
        var next = si.acts.filter(function(x) {
          return x.start > today && in14(x.start);
        });
        var row = function(x) {
          return h("li", {}, [h("span", { className: "pj-dot" + (x.crit ? " is-crit" : "") }), h("strong", { "data-no-translate": "", text: x.a.name }), h("span", { className: "small muted", text: " · " + TK.fmtDay(x.start) + " → " + TK.fmtDay(x.end) + (x.crit ? " · " + T("critical") : "") })]);
        };
        box.appendChild(TK.barCard("This week and next", [h("a", { className: "btn btn-secondary btn-sm", href: "#project/" + id + "/schedule", text: T("Master schedule") + " →" })], [h("div", { className: "tk-grid2" }, [h("div", {}, [h("p", { className: "tk-label", text: T("In progress") }), now.length ? h("ul", { className: "pj-acts" }, now.map(row)) : h("p", { className: "small muted", text: T("Nothing scheduled today.") })]), h("div", {}, [h("p", { className: "tk-label", text: T("Starting in the next 14 days") }), next.length ? h("ul", { className: "pj-acts" }, next.map(row)) : h("p", { className: "small muted", text: T("Nothing starts in the next 14 days.") })])])]));
      }
      TAB_VIEWS.details(box, p, on);
      var endField = box.querySelectorAll(".tk-form input[type=date]")[1];
      if (endField && si) {
        endField.disabled = true;
        endField.title = T("Set by the master schedule");
      }
      if (p.job && p.job.estimateId) box.appendChild(h("p", { className: "small" }, [h("a", { href: "#estimate/" + p.job.estimateId + "/summary", text: "↗ " + T("Open the estimate this job came from") })]));
    });
  }
  var TAB_VIEWS = { report: function(body, p, on, rerender, id) {
    var doc = h("div", { className: "tk-resume tk-print tk-wr", "data-no-translate": "" });
    var weekAgo = (function() {
      var d = /* @__PURE__ */ new Date();
      d.setDate(d.getDate() - 7);
      return d.toISOString().slice(0, 10);
    })(), today = TK.today();
    var reqs = [];
    function money(n) {
      return "$" + (Number(n) || 0).toLocaleString("en-US", { maximumFractionDigits: 0 });
    }
    function draw() {
      var i = info(p);
      TK.clear(doc);
      doc.appendChild(h("div", { className: "tk-wr-head" }, [h("div", {}, [h("h2", { text: p.name || "Project" }), h("div", { className: "small", text: [p.code, p.client, p.address].filter(Boolean).join(" · ") })]), h("div", { className: "small", style: "text-align:right" }, [h("strong", { text: "Weekly report" }), h("div", { text: TK.fmtDay(weekAgo) + " – " + TK.fmtDay(today) }), (TK.me().user || {}).full_name ? h("div", { text: "Prepared by " + TK.me().user.full_name }) : null])]));
      var sec = function(t, kids) {
        doc.appendChild(h("h3", { text: t }));
        kids.forEach(function(k) {
          if (k) doc.appendChild(k);
        });
      };
      var ul = function(arr, empty) {
        return arr.length ? h("ul", {}, arr.map(function(x) {
          return h("li", { text: x });
        })) : h("p", { className: "small", text: empty });
      };
      sec("Status", [h("div", { className: "tk-wr-kpis" }, [h("div", {}, [h("b", { text: Math.round(i.done * 100) + "%" }), h("span", { text: "work done" })]), h("div", {}, [h("b", { text: Math.round(i.timeUsed * 100) + "%" }), h("span", { text: "of the time used" })]), h("div", {}, [h("b", { text: p.status !== "Active" ? p.status : i.behind ? "Behind" : "On track" }), h("span", { text: p.end ? "finish " + TK.fmtDay(p.end) : "schedule" })]), h("div", {}, [h("b", { text: money(i.contractNow) }), h("span", { text: "contract incl. approved COs" })])]), p.milestone && p.milestone.name ? h("p", {}, [h("strong", { text: "Next milestone: " }), p.milestone.name + (p.milestone.date ? " · " + TK.fmtDay(p.milestone.date) : "")]) : null]);
      var logs = p.logs.filter(function(l) {
        return l.date && l.date >= weekAgo;
      }).sort(function(a, b) {
        return String(a.date).localeCompare(String(b.date));
      });
      sec("This week on site", [ul(logs.map(function(l) {
        return TK.fmtDay(l.date) + ": " + [l.notes, l.crew ? "crew: " + l.crew : "", l.weather].filter(Boolean).join(" · ");
      }), "No daily logs this week.")]);
      if ((p.weekNotes || "").trim()) sec("Next week and decisions needed", [h("p", { style: "white-space:pre-wrap", text: p.weekNotes.trim() })]);
      var rfis = p.rfis.filter(function(r) {
        return r.status === "Open";
      });
      sec("Open RFIs (" + rfis.length + ")", [ul(rfis.map(function(r) {
        return (r.no ? r.no + " · " : "") + (r.subject || "") + (r.due ? " · answer needed by " + TK.fmtDay(r.due) + (r.due < today ? " (LATE)" : "") : "");
      }), "None.")]);
      var subs = p.subs.filter(function(s) {
        return s.status !== "Approved" && s.status !== "Approved as noted";
      });
      sec("Submittals in progress (" + subs.length + ")", [ul(subs.map(function(s) {
        return [s.no, s.item, s.status, s.due ? "due " + TK.fmtDay(s.due) + (s.due < today && (s.status === "Not sent" || s.status === "Revise & resubmit") ? " (LATE)" : "") : ""].filter(Boolean).join(" · ");
      }), "None.")]);
      var cos = p.cos.filter(function(c) {
        return c.status === "Pricing" || c.status === "Submitted";
      });
      sec("Change orders", [ul(cos.map(function(c) {
        return [c.no, c.desc, c.status, TK.num(c.amount) ? money(c.amount) : ""].filter(Boolean).join(" · ");
      }), "No pending change orders."), h("p", { className: "small", text: "Approved so far: " + money(i.coApproved) + " · pending: " + money(i.coPending) })]);
      sec("Billing", [h("p", { text: "Billed to date " + money(i.billed) + " · retainage held " + money(i.retainage) + " · left to bill " + money(i.toFinish) })]);
      var punch = p.punch.filter(function(x) {
        return !x.done;
      });
      if (p.punch.length) sec("Punch list", [h("p", { className: "small", text: p.punch.length - punch.length + " of " + p.punch.length + " done" }), ul(punch.slice(0, 12).map(function(x) {
        return [x.item, x.where, x.who].filter(Boolean).join(" · ");
      }), "All done.")]);
      var wk = reqs.filter(function(r) {
        return r.createdAt.slice(0, 10) >= weekAgo;
      });
      if (wk.length) sec("Requests received this week (" + wk.length + ")", [ul(wk.map(function(r) {
        return rqLabel(r.type) + ": " + r.subject + " (" + [r.name, r.company].filter(Boolean).join(", ") + ")" + (r.status === "added" ? " → " + r.addedAs : r.status === "new" ? " · new" : "");
      }), "")]);
    }
    draw();
    TK.api("/api/toolkit/project-requests?p=" + encodeURIComponent(id)).then(function(r) {
      reqs = r.requests || [];
      draw();
    }, function() {
    });
    var subject = function() {
      return "Weekly report: " + (p.name || "Project") + " (" + TK.fmtDay(today) + ")";
    };
    body.appendChild(h("div", { className: "tk-grid2 tk-prop" }, [TK.barCard("Weekly owner report", [TK.btn("Print / save PDF", function() {
      TK.printNow ? TK.printNow() : window.print();
    }, "btn btn-primary btn-sm")], [TK.about("A one-page update for the owner or project manager, built from this project's daily logs, RFIs, submittals, change orders, billing, punch list and requests. Add next week's plan below, then print it, save it as a PDF or send it."), TK.field("Next week and decisions needed (shows in the report)", p.weekNotes, function(v) {
      p.weekNotes = v;
      on();
      draw();
    }, { rows: 4, wide: true, placeholder: "e.g. Drywall starts Monday. Need the owner's tile selection by Wednesday." }), h("div", { className: "tk-add-row" }, [TK.btn("Copy as text", function() {
      TK.copyText(subject() + "\n\n" + doc.innerText);
    }), TK.btn("Gmail", function() {
      window.open("https://mail.google.com/mail/?view=cm&fs=1&su=" + encodeURIComponent(subject()) + "&body=" + encodeURIComponent(doc.innerText), "_blank", "noopener");
    }), TK.btn("Outlook", function() {
      window.open("https://outlook.office.com/mail/deeplink/compose?subject=" + encodeURIComponent(subject()) + "&body=" + encodeURIComponent(doc.innerText), "_blank", "noopener");
    })])]), h("div", { className: "tk-prop-preview" }, [doc])]));
  }, requests: function(body, p, on, rerender, id) {
    body.appendChild(requestLinkCard(p, id));
    body.appendChild(requestsList(p, on, id));
  }, overview: function(body, p, on, rerender, id) {
    projectSummary(body, p, on, id);
    if (id && id !== "sample") body.appendChild(clientViewCard(p, id));
  }, schedule: function(body, p, on, rerender, id) {
    projectSchedule(body, p, on, rerender, id);
  }, orders: function(body, p, on, rerender, id) {
    projectOrders(body, p, on, rerender, id);
  }, details: function(body, p, on) {
    body.appendChild(TK.card("Project details", [h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("Project name", p.name, function(v) {
      p.name = v;
      document.querySelector("[data-prj-name]").textContent = v;
      on();
    }, { cls: "tk-field-2" }), TK.field("Job number", p.code, function(v) {
      p.code = v;
      on();
    }), TK.field("General contractor / client", p.client, function(v) {
      p.client = v;
      on();
    }), TK.field("Your role", p.myRole, function(v) {
      p.myRole = v;
      on();
    }), TK.field("Address", p.address, function(v) {
      p.address = v;
      on();
    }), TK.field("Start", p.start, function(v) {
      p.start = v;
      on();
    }, { type: "date" }), TK.field("Substantial completion", p.end, function(v) {
      p.end = v;
      on();
    }, { type: "date" }), TK.field("Contract value ($)", p.contract, function(v) {
      p.contract = v;
      on();
    }, { type: "number" }), TK.field("Work done (%)", p.pct, function(v) {
      p.pct = v;
      on();
    }, { type: "number", placeholder: "0–100" }), TK.field("Status", p.status, function(v) {
      p.status = v;
      on();
    }, { options: ["Active", "On hold", "Closed"].map(function(x) {
      return [x, T(x)];
    }) }), TK.field("Next milestone", p.milestone.name, function(v) {
      p.milestone.name = v;
      on();
    }, { placeholder: T("e.g. Above-ceiling inspection") }), TK.field("Milestone date", p.milestone.date, function(v) {
      p.milestone.date = v;
      on();
    }, { type: "date" })])]));
    body.appendChild(h("p", { className: "tk-mini-hint", text: "Work done (%) is your best estimate of how much is finished. Tip: update it every Friday; a project manager trusts a dashboard that’s always current." }));
  }, rfis: function(body, p, on, rerender) {
    table(body, { title: "RFIs (Requests for Information)", rows: p.rfis, on, rerender, addLabel: "+ RFI", intro: "Questions to the design team about the drawings or specs. One question per RFI; always say when you need the answer.", empty: "No RFIs yet.", cols: [["no", "No."], ["subject", "Question / subject"], ["sent", "Sent", { type: "date" }], ["due", "Answer needed by", { type: "date", late: overdueText("due", function(r) {
      return r.status === "Open";
    }) }], ["status", "Status", { options: RFI_ST }], ["answer", "Answer"]], newRow: function() {
      return { id: TK.uid(), no: nextNo(p.rfis, "no", "", 3), subject: "", sent: TK.today(), due: (function() {
        var d = /* @__PURE__ */ new Date();
        d.setDate(d.getDate() + 7);
        return d.toISOString().slice(0, 10);
      })(), status: "Open", answer: "" };
    } });
  }, subs: function(body, p, on, rerender) {
    table(body, { title: "Submittals", rows: p.subs, on, rerender, addLabel: "+ Submittal", intro: "Product data, shop drawings and samples the architect must approve before the work is ordered or built.", empty: "No submittals yet.", cols: [["no", "No."], ["item", "Item"], ["spec", "Spec section"], ["due", "Due", { type: "date", late: overdueText("due", function(r) {
      return r.status === "Not sent" || r.status === "Revise & resubmit";
    }) }], ["status", "Status", { options: SUB_ST }]], newRow: function() {
      return { id: TK.uid(), no: "", item: "", spec: "", due: TK.today(), status: "Not sent" };
    } });
  }, cos: function(body, p, on, rerender) {
    var tot = p.cos.reduce(function(s, c) {
      return c.status === "Approved" ? s + TK.num(c.amount) : s;
    }, 0);
    table(body, { title: "Change orders", rows: p.cos, on, rerender, addLabel: "+ Change order", intro: p.job ? "Extra work or changes to the contract. Get a written approval before the work starts. Once approved, the price is added to the contract and to Progress & pay apps, and the cost is added to that cost code's budget in Job costing." : "Extra work or changes to the contract. Get a written approval before the work starts.", empty: "No change orders yet.", cols: p.job ? [["no", "No."], ["desc", "Description"], ["code", "Cost code", { options: [["", "—"]].concat((p.sov || []).map(function(l) {
      return [l.code, l.code + " · " + l.name];
    })) }], ["amount", "Price to the client ($)", { type: "number", cls: "tk-r" }], ["cost", "Cost to do it ($)", { type: "number", cls: "tk-r" }], ["status", "Status", { options: CO_ST, redraw: true }]] : [["no", "No."], ["desc", "Description"], ["amount", "Amount ($)", { type: "number", cls: "tk-r" }], ["status", "Status", { options: CO_ST, redraw: true }]], foot: h("tr", {}, [h("td", { colspan: p.job ? "3" : "2", text: T("Approved total") }), h("td", { className: "tk-r", text: TK.money(tot) }), p.job ? h("td", { className: "tk-r", text: TK.money(p.cos.reduce(function(s, c) {
      return c.status === "Approved" ? s + TK.num(c.cost) : s;
    }, 0)) }) : null, h("td", { colspan: "2" })]), newRow: function() {
      return { id: TK.uid(), no: nextNo(p.cos, "no", "CO-", 2), desc: "", amount: 0, status: "Pricing" };
    } });
  }, bills: function(body, p, on, rerender) {
    var i = info(p);
    table(body, { title: "Billing (pay applications)", rows: p.bills, on, rerender, addLabel: "+ Pay application", intro: "What you billed each period. Retainage is the part the client holds back until the job is finished.", empty: "Nothing billed yet.", cols: [["period", "Period"], ["amount", "Amount billed ($)", { type: "number", cls: "tk-r" }], ["retPct", "Retainage %", { type: "number", cls: "tk-r" }], ["status", "Status", { options: BILL_ST, redraw: true }]], foot: h("tr", {}, [h("td", { text: T("Billed") + " · " + T("retainage held") }), h("td", { className: "tk-r", text: TK.money(i.billed) }), h("td", { className: "tk-r", text: TK.money(i.retainage) }), h("td", { colspan: "2" })]), newRow: function() {
      return { id: TK.uid(), period: T("Pay app") + " #" + (p.bills.length + 1), amount: 0, retPct: 10, status: "Draft" };
    } });
  }, punch: function(body, p, on, rerender) {
    table(body, { title: "Punch list", rows: p.punch, on, rerender, addLabel: "+ Punch item", intro: "Small items to fix or finish before the client accepts the work. Tick them off as they're done.", empty: "No punch items.", cols: [["done", "Done", { type: "checkbox" }], ["item", "Item"], ["where", "Location"], ["who", "Who fixes it"]], newRow: function() {
      return { id: TK.uid(), item: "", where: "", who: "", done: false };
    } });
  }, logs: function(body, p, on, rerender) {
    p.logs.sort(function(a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    table(body, { title: "Daily log", rows: p.logs, on, rerender, addLabel: "+ Today's log", intro: "One line per day: weather, who was on site and what got done. It protects the company if there's a dispute later.", empty: "No daily logs yet.", cols: [["date", "Date", { type: "date" }], ["weather", "Weather"], ["crew", "Crew on site"], ["notes", "Work done / issues"]], newRow: function() {
      return { id: TK.uid(), date: TK.today(), weather: "", crew: "", notes: "" };
    } });
  } };
})();
