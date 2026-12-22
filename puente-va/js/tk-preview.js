(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var DAY = 864e5;
  var SCHED_CSS = ".pv-sched h2{font:700 22px/1.2 Georgia,serif;margin:0 0 4px;color:var(--pp,#1f5f5b)}.pv-sched .pv-meta{font-size:12px;color:#555;margin:0 0 12px}.pv-st{width:100%;border-collapse:collapse;font-size:11px}.pv-st th{text-align:left;font-weight:700;border-bottom:1.5px solid #333;padding:4px 4px}.pv-st td{border-bottom:1px solid #e3e3e3;padding:3px 4px;vertical-align:middle}.pv-st .r{text-align:right;white-space:nowrap}.pv-st .ph td{background:#f3f5f5;font-weight:700}.pv-tl{position:relative;height:10px;background:repeating-linear-gradient(90deg,#f1f1f1 0 1px,transparent 1px var(--wk,20%))}.pv-tl i{position:absolute;top:1px;height:8px;border-radius:2px;background:#5aa9d6}.pv-tl i.c{background:#e05a4f}.pv-legend{font-size:10px;color:#666;margin-top:8px}.pv-legend b{display:inline-block;width:10px;height:8px;border-radius:2px;margin:0 3px 0 10px;vertical-align:middle}";
  function iso(dt) {
    return dt.toISOString().slice(0, 10);
  }
  function fmt(isoD) {
    return (/* @__PURE__ */ new Date(isoD + "T00:00:00Z")).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
  }
  function hash(str) {
    var x = 5381;
    for (var i = 0; i < str.length; i++) x = (x << 5) + x + str.charCodeAt(i) | 0;
    return (x >>> 0).toString(36);
  }
  TK.projectSig = function(p) {
    var sc = (p.scope || []).map(function(l) {
      return [l.id, l.qty, (l.materials || []).map(function(m) {
        return m.code + ":" + m.qty;
      }).join(",")].join("|");
    }).join(";");
    var s = p.schedule || {}, ac = (s.acts || []).map(function(a) {
      return [a.id, a.dur, (a.preds || []).map(function(q) {
        return q.id + "+" + (q.lag || 0);
      }).join(",")].join("|");
    }).join(";");
    return hash(sc + "#" + ac + "#" + (s.start || ""));
  };
  var PH = [["Pre-construction", ["General", "Site work"]], ["Structure", ["Concrete", "Framing"]], ["Dry-in & exterior", ["Roofing", "Doors & windows", "Exterior"]], ["Rough-ins", ["Plumbing", "Electrical", "HVAC"]], ["Interior finishes", ["Insulation", "Drywall", "Painting", "Cabinets", "Flooring"]], ["Fixtures & handover", ["Plumbing finish", "Electrical finish", "HVAC finish", "Cleanup"]]];
  function phaseIdx(a) {
    for (var i = 0; i < PH.length; i++) if (PH[i][1].indexOf(a.cat) !== -1) return i;
    return PH.length;
  }
  var SHORT_MAX = 14, PER_PAGE = 32;
  function schedulePage(d, o) {
    o = o || {};
    var s = d.schedule || {}, acts = s.acts || [], title = o.title || "Master schedule";
    function page(t, kids) {
      var pg = h("div", { className: "pp-page pv-sched" });
      pg.appendChild(h("h2", { text: t }));
      (kids || []).forEach(function(k) {
        if (k) pg.appendChild(k);
      });
      return pg;
    }
    if (!acts.length || !TK.scheduleTest) {
      if (o.quiet) return null;
      return page(title, [h("p", { className: "pv-meta", text: "No schedule yet: open Master schedule to build it from the BOQ." })]);
    }
    var c;
    try {
      c = TK.scheduleTest.cpm(acts);
    } catch (e) {
      if (o.quiet) return null;
      return page(title, [h("p", { className: "pv-meta", text: "The schedule has a loop: fix the links in Master schedule." })]);
    }
    var dd = TK.scheduleTest.dayDate, end = Math.max(1, Math.ceil(c.end));
    var start = iso(dd(0, s)), finish = iso(dd(end - 1, s)), weeks = Math.ceil(end / (s.sat ? 6 : 5));
    var shortD = function(n2) {
      return (/* @__PURE__ */ new Date(iso(dd(n2, s)) + "T00:00:00Z")).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
    };
    var longer = end > 250;
    var dateAt = function(n2) {
      return longer ? fmt(iso(dd(n2, s))) : shortD(n2);
    };
    var meta = h("p", { className: "pv-meta", text: (d.project.name || "") + " · Start " + fmt(start) + " · Finish " + fmt(finish) + " · " + end + " work days (" + weeks + " weeks)" + (s.sat ? " · Mon–Sat" : " · Mon–Fri") });
    var legend = h("p", { className: "pv-legend" }, [h("b", { style: "background:#e05a4f" }), "Critical path", h("b", { style: "background:#5aa9d6" }), "Has float", h("b", { style: "background:var(--pp,#1f5f5b)" }), "Phase"]);
    var months = [], lastKey = "";
    for (var n = 0; n < end; n++) {
      var dt = dd(n, s), key = dt.getUTCFullYear() * 12 + dt.getUTCMonth();
      if (key !== lastKey) {
        lastKey = key;
        months.push({ at: n, label: dt.toLocaleDateString("en-US", { timeZone: "UTC", month: "short" }) + (dt.getUTCMonth() === 0 || !months.length ? " " + String(dt.getUTCFullYear()).slice(2) : "") });
      }
    }
    var skip = Math.ceil(months.length / 7);
    var moHead = h("div", { className: "pv-mo" }, months.filter(function(m, i) {
      return i % skip === 0;
    }).map(function(m) {
      return h("span", { style: "left:" + m.at / end * 100 + "%", text: m.label });
    }));
    function bar(es, ef, crit, sum) {
      return h("div", { className: "pv-tl" + (sum ? " pv-sum" : ""), style: "--wk:" + 100 / Math.max(1, weeks) + "%" }, [h("i", { className: crit ? "c" : "", style: "left:" + es / end * 100 + "%;width:" + Math.max(1, (ef - es) / end * 100) + "%" })]);
    }
    function table(rows) {
      return h("table", { className: "pv-st" }, [h("thead", {}, [h("tr", {}, [h("th", { text: "#" }), h("th", { text: "Activity" }), h("th", { className: "r", text: "Days" }), h("th", { className: "r", text: "Start" }), h("th", { className: "r", text: "Finish" }), h("th", { style: "width:34%" }, [moHead.cloneNode(true)])])]), h("tbody", {}, rows.map(function(r) {
        return r.ph ? h("tr", { className: "ph" }, [h("td", { text: r.no }), h("td", { text: r.name }), h("td", { className: "r", text: String(Math.ceil(r.ef - r.es)) }), h("td", { className: "r", text: dateAt(Math.floor(r.es)) }), h("td", { className: "r", text: dateAt(Math.max(0, Math.ceil(r.ef) - 1)) }), h("td", {}, [bar(r.es, r.ef, false, true)])]) : h("tr", {}, [h("td", { text: r.no }), h("td", { text: r.a.name }), h("td", { className: "r", text: String(r.a.dur) }), h("td", { className: "r", text: dateAt(Math.floor(r.es)) }), h("td", { className: "r", text: dateAt(Math.max(0, Math.ceil(r.ef) - 1)) }), h("td", {}, [bar(r.es, r.ef, r.crit, false)])]);
      }))]);
    }
    var groups = {};
    acts.filter(function(a) {
      return !a.milestone;
    }).forEach(function(a) {
      (groups[phaseIdx(a)] || (groups[phaseIdx(a)] = [])).push(a);
    });
    var phases = Object.keys(groups).map(Number).sort(function(x, y) {
      return x - y;
    }).map(function(gi, i) {
      var list = groups[gi].slice().sort(function(x, y) {
        return c.ES[x.id] - c.ES[y.id];
      });
      return { ph: true, no: String(i + 1), name: gi < PH.length ? PH[gi][0] : "Other work", es: Math.min.apply(null, list.map(function(x) {
        return c.ES[x.id];
      })), ef: Math.max.apply(null, list.map(function(x) {
        return c.EF[x.id];
      })), list: list.map(function(a, k) {
        return { a, no: i + 1 + "." + (k + 1), es: c.ES[a.id], ef: c.EF[a.id], crit: c.LS[a.id] - c.ES[a.id] < 0.01 };
      }) };
    });
    var total = acts.filter(function(a) {
      return !a.milestone;
    }).length;
    var detail = [];
    phases.forEach(function(p) {
      detail.push(p);
      p.list.forEach(function(r) {
        detail.push(r);
      });
    });
    if (total <= SHORT_MAX || phases.length < 2) return page(title, [meta, table(detail), legend]);
    var out = document.createDocumentFragment();
    var chunks = [], cur = [];
    detail.forEach(function(r) {
      if (cur.length >= PER_PAGE) {
        if (cur[cur.length - 1].ph) {
          var last = cur.pop();
          chunks.push(cur);
          cur = [last];
        } else {
          chunks.push(cur);
          cur = [];
        }
      }
      cur.push(r);
    });
    if (cur.length) chunks.push(cur);
    var firstPage = page(title, [meta, h("p", { className: "pv-sub", text: "Overview by phase · " + total + " activities in " + phases.length + " phases · the detail follows" }), table(phases), legend]);
    out.appendChild(firstPage);
    chunks.forEach(function(rows, i) {
      if (!rows[0].ph) {
        var owner = phases.filter(function(p) {
          return p.list.indexOf(rows[0]) !== -1;
        })[0];
        if (owner) rows = [owner].concat(rows);
      }
      out.appendChild(page(title + " · Detail " + (i + 1) + " of " + chunks.length, [i === 0 ? meta : null, table(rows), i === chunks.length - 1 ? legend : null]));
    });
    return out;
  }
  SCHED_CSS += ".pv-mo{position:relative;height:12px;font-weight:600;font-size:8.5px;text-transform:none;letter-spacing:0}.pv-mo span{position:absolute;top:0;white-space:nowrap;border-left:1px solid #999;padding-left:2px;line-height:12px}.pv-st .ph td{background:#eef2f3}.pv-tl.pv-sum i{background:var(--pp,#1f5f5b);top:2px;height:6px}.pv-sub{font-size:11.5px;color:#4a5458;margin:0 0 10px}.pv-st tr{break-inside:avoid}";
  TK.schedulePage = schedulePage;
  TK.schedCss = SCHED_CSS;
  function scopeOf(d, c) {
    var cat = {}, asm = {};
    d.catalogue.forEach(function(x) {
      cat[x.code] = x;
    });
    d.assemblies.forEach(function(a) {
      asm[a.id] = a;
    });
    var out = [];
    d.boq.forEach(function(l) {
      var li = c.lines[l.id] || {}, q = li.bySub ? (d.quotes || []).filter(function(x) {
        return x.id === li.bySub;
      })[0] : null;
      if (l.type === "sub") {
        out.push({ id: l.id, cat: l.cat || "General", name: l.desc || T(l.cat || "General"), qty: TK.num(l.qty), unit: l.unit || "", total: li.total || 0, bySub: q ? q.vendor || "" : null, materials: [] });
        return;
      }
      var a = asm[l.asm];
      if (!a) return;
      var mats = li.bySub || li.matBySub ? [] : a.parts.map(function(p) {
        var it = cat[p.code] || { name: p.code, unit: "", price: 0 }, n = TK.num(l.qty) * TK.num(p.qty) * (1 + TK.num(p.waste) / 100);
        return { code: p.code, name: it.name, unit: it.unit, qty: Math.round(n * 100) / 100, cost: Math.round(n * TK.num(it.price) * 100) / 100, supplier: it.supplier || "" };
      }).filter(function(m) {
        return m.qty > 0;
      });
      out.push({ id: l.id, cat: a.cat || "General", name: a.name, qty: TK.num(l.qty), unit: a.unit, total: li.total || 0, bySub: q ? q.vendor || "" : null, materials: mats });
    });
    Object.keys(c.byQuote || {}).forEach(function(k) {
      var q = c.byQuote[k];
      out.push({ id: "q-" + q.id, cat: k, name: (q.kind === "material" ? "Materials — " : "Subcontract — ") + (q.vendor || "quote"), qty: 1, unit: "LS", total: TK.num(q.amount), quote: true, materials: [] });
    });
    var order = TK.estimateCats || [];
    out.sort(function(a, b) {
      return (order.indexOf(a.cat) + 1 || 99) - (order.indexOf(b.cat) + 1 || 99);
    });
    return out;
  }
  function exportToProjects(d, on, rerender, id, btn) {
    if (TK.estimateRO || !TK.estimateIsOwner) {
      TK.toast(T("Only the estimate's owner can export it to Projects."), "error");
      return;
    }
    var c = TK.estimateCompute(d), s = d.schedule || {};
    if ((!s.acts || !s.acts.length) && d.boq.length && TK.scheduleTest) {
      s = d.schedule = d.schedule || {};
      if (!s.start) s.start = TK.today();
      if (!s.hpd) s.hpd = 8;
      s.acts = TK.scheduleTest.build(d);
    }
    var scope = scopeOf(d, c), now = (/* @__PURE__ */ new Date()).toISOString();
    function scheduleCopy() {
      var sc = JSON.parse(JSON.stringify(d.schedule || { start: TK.today(), hpd: 8, acts: [] }));
      delete sc.sim;
      if (!sc.acts || !sc.acts.length) TK.scheduleStarter(sc);
      TK.scheduleBaseline(sc);
      return sc;
    }
    function finishOf(sc) {
      try {
        var cp = TK.scheduleTest.cpm(sc.acts);
        return iso(TK.scheduleTest.dayDate(Math.max(0, Math.ceil(cp.end) - 1), sc));
      } catch (e) {
        return "";
      }
    }
    var job = { estimateId: id, exportedAt: now, source: "preview", baseline: { selling: c.selling, direct: c.direct, hours: c.hours } };
    var existing = d.exported && d.exported.projectId;
    btn.disabled = true;
    (existing ? TK.load("project", existing).then(function(r) {
      return r.doc;
    }, function() {
      return null;
    }) : Promise.resolve(null)).then(function(doc) {
      var pid, p;
      if (doc) {
        if (!window.confirm(T("Update the project with this estimate? The contract and the scope (BOQ and materials) are replaced; what you ticked as ordered is kept, and the project's schedule stays as it is."))) {
          btn.disabled = false;
          return;
        }
        pid = existing;
        p = doc.data;
        var ticks = {};
        (p.scope || []).forEach(function(l) {
          ticks[l.id] = l;
        });
        scope.forEach(function(l) {
          var old = ticks[l.id];
          if (!old) return;
          if (old.done) {
            l.done = old.done;
            l.doneAt = old.doneAt;
          }
          l.materials.forEach(function(m) {
            var om = (old.materials || []).filter(function(x) {
              return x.code === m.code;
            })[0];
            if (om && om.done) {
              m.done = true;
              m.doneAt = om.doneAt;
            }
          });
        });
        p.scope = scope;
        p.contract = Math.round(c.selling);
        p.name = p.name || d.project.name;
        if (!p.schedule || !p.schedule.acts || !p.schedule.acts.length) {
          p.schedule = scheduleCopy();
          p.start = p.schedule.start;
          p.end = finishOf(p.schedule);
        }
        p.job = Object.assign({}, p.job || {}, job);
      } else {
        pid = TK.uid();
        var sc = scheduleCopy();
        p = { v: 1, name: d.project.name || T("New project"), code: "", client: d.project.client || "", myRole: T("Project manager"), address: d.project.address || "", start: sc.start, end: finishOf(sc), contract: Math.round(c.selling), pct: 0, status: "Active", milestone: { name: "", date: "" }, rfis: [], subs: [], cos: [], bills: [], punch: [], logs: [], schedule: sc, scope, job };
      }
      if (TK.estimateSnapshot) {
        try {
          p.snap = TK.estimateSnapshot(d);
        } catch (e) {
        }
      }
      p.job.sig = TK.projectSig(p);
      TK.save("project", pid, p.name, p);
      d.exported = { projectId: pid, at: now };
      on();
      return TK.flush().then(function() {
        TK.toast(doc ? T("Project updated.") : T("Exported to Projects."), "ok");
        rerender();
      });
    }).catch(function(e) {
      btn.disabled = false;
      TK.toast(e.message, "error");
    });
  }
  TK.importEstimateAsProject = function(estimateId, btn) {
    return TK.load("estimate", estimateId).then(function(r) {
      var d = r.doc.data, title = d.project && d.project.name || r.doc.title || "";
      if (d.exported && d.exported.projectId) {
        TK.toast(T("This estimate is already in Projects. Opening it."), "ok");
        TK.go("#project/" + d.exported.projectId);
        return;
      }
      TK.estimateRO = false;
      TK.estimateIsOwner = true;
      exportToProjects(d, function() {
        TK.save("estimate", estimateId, title, d);
      }, function() {
        TK.go("#project/" + d.exported.projectId);
      }, estimateId, btn || {});
    }, function(e) {
      TK.toast(e.message, "error");
    });
  };
  TK.previewStep = function(body, d, on, rerender, id, o) {
    var P = TK.proposalDoc;
    if (!P) {
      body.appendChild(h("p", { className: "tk-empty", text: T("Loading…") }));
      return;
    }
    TK.estimateCats = o.CATS;
    var s0 = d.schedule = d.schedule || {};
    if ((!s0.acts || !s0.acts.length) && d.boq.length && TK.scheduleTest) {
      if (!s0.start) s0.start = new Date(Date.now() + 14 * DAY).toISOString().slice(0, 10);
      if (!s0.hpd) s0.hpd = 8;
      s0.acts = TK.scheduleTest.build(d);
      on();
    }
    P.style();
    if (!document.getElementById("pv-css")) {
      var st = document.createElement("style");
      st.id = "pv-css";
      st.textContent = SCHED_CSS;
      document.head.appendChild(st);
    }
    var doc = P.render(d, o.CATS);
    if (!doc.querySelector(".pv-sched") && !(d.proposal && d.proposal.schedule === false)) doc.appendChild(schedulePage(d));
    var wrap = h("div", { className: "tk-pp-wrap pv-wrap" }, [doc]);
    var ex = d.exported;
    var exportBtn = TK.btn(ex ? "⟳ " + T("Update the project") : "⇪ " + T("Export to Projects"), function() {
      exportToProjects(d, on, rerender, id, exportBtn);
    }, "btn btn-primary btn-sm");
    body.appendChild(TK.barCard("Preview", [ex ? h("a", { className: "btn btn-secondary btn-sm", href: "#project/" + ex.projectId, text: T("Open the project") + " →" }) : null, TK.btn("🖨 " + T("Print / Save as PDF"), function() {
      P.print(doc, d.project.name, SCHED_CSS, "Proposal & schedule");
    }), exportBtn], [h("p", { className: "small muted", style: "margin:0 0 6px", text: ex ? T("Exported to Projects on") + " " + new Date(ex.at).toLocaleString() + ". " + T("Exporting again updates the same project.") : T("This is what the client gets: the proposal, then the master schedule. When it's approved, export it to Projects: the project gets the contract, the scope (each BOQ row with its materials, for ordering) and its own copy of the schedule.") }), wrap]));
    function fit() {
      if (!wrap.isConnected) {
        window.removeEventListener("resize", fit);
        return;
      }
      var avail = wrap.clientWidth - 24;
      doc.style.zoom = avail > 0 ? String(Math.min(1, avail / 816)) : "1";
    }
    window.addEventListener("resize", fit);
    setTimeout(function() {
      P.paginate(doc);
      fit();
    }, 0);
  };
})();
