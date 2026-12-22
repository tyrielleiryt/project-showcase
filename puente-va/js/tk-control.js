(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var money = function(n) {
    return TK.money(n, false);
  };
  var r2 = function(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  };
  var COST_TYPES = ["Material", "Labor", "Subcontract", "Equipment", "Other"];
  function card(title, actions, kids) {
    return h("section", { className: "tk-card" }, [h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: T(title) }), h("div", { className: "tk-card-actions" }, (actions || []).filter(Boolean))])].concat((kids || []).filter(Boolean)));
  }
  function pct(n) {
    return Math.round((Number(n) || 0) * 100) + "%";
  }
  function clamp(n) {
    n = Number(n) || 0;
    return Math.max(0, Math.min(100, n));
  }
  function payLines(p) {
    var out = (p.sov || []).map(function(l) {
      return { id: l.id, code: l.code, name: l.name, value: TK.num(l.value), pct: clamp(l.pct), ref: l };
    });
    (p.cos || []).forEach(function(c) {
      if (c.status === "Approved" && TK.num(c.amount)) out.push({ id: "co-" + c.id, code: c.code || "CO", name: (c.no ? c.no + " · " : "") + (c.desc || T("Change order")), value: TK.num(c.amount), pct: clamp(c.pct), ref: c, co: true });
    });
    return out;
  }
  function costing(p) {
    var rows = {}, order = [];
    function row(code, name) {
      if (!rows[code]) {
        rows[code] = { code, name, budget: 0, changes: 0, committed: 0, actual: 0, earned: 0, value: 0 };
        order.push(code);
      }
      return rows[code];
    }
    (p.sov || []).forEach(function(l) {
      var r = row(l.code, l.name);
      r.budget += TK.num(l.budget);
      r.earned += TK.num(l.budget) * clamp(l.pct) / 100;
      r.value += TK.num(l.value);
    });
    (p.cos || []).forEach(function(c) {
      if (c.status !== "Approved") return;
      var r = row(c.code || "CO", c.code ? c.code : T("Change orders (no cost code)"));
      r.changes += TK.num(c.cost);
      r.earned += TK.num(c.cost) * clamp(c.pct) / 100;
      r.value += TK.num(c.amount);
    });
    (p.buyout || []).forEach(function(b) {
      if (TK.num(b.committed) > 0) row(b.code, b.name).committed += TK.num(b.committed);
    });
    (p.costs || []).forEach(function(x) {
      row(x.code || "01-990", x.code || T("Other")).actual += TK.num(x.amount);
    });
    var t = { budget: 0, changes: 0, revised: 0, committed: 0, actual: 0, earned: 0, forecast: 0, variance: 0, value: 0 };
    var list = order.sort().map(function(k) {
      var r = rows[k];
      r.revised = r.budget + r.changes;
      r.pct = r.revised > 0 ? r.earned / r.revised : 0;
      r.forecast = Math.max(r.actual + Math.max(0, r.revised - r.earned), r.committed);
      r.variance = r.revised - r.forecast;
      Object.keys(t).forEach(function(f) {
        if (f !== "revised" && f !== "forecast" && f !== "variance") t[f] += r[f];
      });
      t.revised += r.revised;
      t.forecast += r.forecast;
      t.variance += r.variance;
      return r;
    });
    var contract = TK.num(p.contract) + (p.cos || []).filter(function(c) {
      return c.status === "Approved";
    }).reduce(function(a, c) {
      return a + TK.num(c.amount);
    }, 0);
    var s = Date.parse(p.start + "T00:00:00"), e = Date.parse(p.end + "T00:00:00"), n = Date.parse(TK.today() + "T00:00:00");
    var timeUsed = e > s ? Math.max(0, Math.min(1, (n - s) / (e - s))) : 0;
    var planned = t.revised * timeUsed;
    var lines = payLines(p), valueTot = lines.reduce(function(a, l) {
      return a + l.value;
    }, 0);
    var done = valueTot ? lines.reduce(function(a, l) {
      return a + l.value * l.pct / 100;
    }, 0) / valueTot : 0;
    return { rows: list, t, contract, profit: contract - t.forecast, margin: contract ? (contract - t.forecast) / contract : 0, bidMargin: contract && t.revised ? (contract - t.revised) / contract : 0, cpi: t.actual > 0 ? t.earned / t.actual : null, spi: planned > 0 ? t.earned / planned : null, planned, timeUsed, done };
  }
  TK.jobCosting = costing;
  function setOverall(p) {
    p.pct = Math.round(costing(p).done * 100);
  }
  TK.projectGroups = [["Overview", [["overview", "Overview"]]], ["Handover & Mobilization", [["budget", "Control budget"], ["buyout", "Buyout"], ["mobil", "Mobilization"], ["suppliers", "Suppliers & quotes"]]], ["Construction Execution & Control", [["jobcost", "Job costing"], ["actuals", "Actual costs"], ["progress", "Progress & pay apps"], ["cos", "Change orders"], ["bills", "Billing"]]], ["Project admin", [["rfis", "RFIs"], ["subs", "Submittals"], ["requests", "Requests"], ["logs", "Daily log"], ["punch", "Punch list"], ["report", "Weekly report"]]]];
  var V = TK.projectExtraViews = TK.projectExtraViews || {};
  function healthWord(x, good) {
    return x === null ? "—" : x >= 1 ? T(good) : x >= 0.95 ? T("Watch") : T("Behind");
  }
  V.jobcost = function(body, p, on, rerender, id) {
    var c = costing(p), t = c.t;
    var tb = h("tbody");
    c.rows.forEach(function(r) {
      tb.appendChild(h("tr", { className: r.variance < -0.5 ? "jc-over" : "" }, [h("td", { className: "tk-strong", text: r.code }), h("td", { text: r.name }), h("td", { className: "tk-r", text: money(r.budget) }), h("td", { className: "tk-r", text: r.changes ? money(r.changes) : "—" }), h("td", { className: "tk-r tk-strong", text: money(r.revised) }), h("td", { className: "tk-r", text: r.committed ? money(r.committed) : "—" }), h("td", { className: "tk-r", text: r.actual ? money(r.actual) : "—" }), h("td", { className: "tk-r" }, [h("span", { className: "jc-bar", style: "--w:" + Math.round(r.pct * 100) + "%" }), pct(r.pct)]), h("td", { className: "tk-r", text: money(r.forecast) }), h("td", { className: "tk-r tk-strong " + (r.variance < -0.5 ? "jc-neg" : r.variance > 0.5 ? "jc-pos" : ""), text: (r.variance < 0 ? "−" : "") + money(Math.abs(r.variance)) })]));
    });
    var foot = h("tfoot", {}, [h("tr", {}, [h("td"), h("td", { text: T("Total") }), h("td", { className: "tk-r tk-strong", text: money(t.budget) }), h("td", { className: "tk-r tk-strong", text: money(t.changes) }), h("td", { className: "tk-r tk-strong", text: money(t.revised) }), h("td", { className: "tk-r tk-strong", text: money(t.committed) }), h("td", { className: "tk-r tk-strong", text: money(t.actual) }), h("td", { className: "tk-r tk-strong", text: pct(t.revised ? t.earned / t.revised : 0) }), h("td", { className: "tk-r tk-strong", text: money(t.forecast) }), h("td", { className: "tk-r tk-strong " + (t.variance < -0.5 ? "jc-neg" : "jc-pos"), text: (t.variance < 0 ? "−" : "") + money(Math.abs(t.variance)) })])]);
    var exp = TK.btn(T("Export CSV"), function() {
      var rows = [["Cost code", "Description", "Original budget", "Approved changes", "Revised budget", "Committed", "Actual to date", "% complete", "Forecast final cost", "Variance"]];
      c.rows.forEach(function(r) {
        rows.push([r.code, r.name, r2(r.budget), r2(r.changes), r2(r.revised), r2(r.committed), r2(r.actual), Math.round(r.pct * 100), r2(r.forecast), r2(r.variance)]);
      });
      TK.download((p.name || "job") + " - job costing.csv", TK.csv(rows), "text/csv");
    });
    body.appendChild(card("Job costing", [exp], [TK.about("Budget against what's really spent, by cost code. Revised budget = the budget from the estimate plus approved change orders. Actual = the costs you log in Actual costs. % complete comes from Progress & pay apps. Forecast final cost = actual so far plus the budget for the work still to do (never less than what's committed). Variance = revised budget minus forecast: red means the code is heading over budget."), h("div", { className: "tk-stats" }, [TK.stat("Revised contract", money(c.contract), T("contract + approved change orders")), TK.stat("Forecast final cost", money(t.forecast), T("revised budget") + " " + money(t.revised)), TK.stat("Projected profit", money(c.profit), pct(c.margin) + " " + T("margin") + " · " + T("bid") + " " + pct(c.bidMargin), c.margin < c.bidMargin - 0.02 ? "tk-stat-bad" : ""), TK.stat("Cost performance (CPI)", c.cpi === null ? "—" : c.cpi.toFixed(2), c.cpi === null ? T("log actual costs to see it") : healthWord(c.cpi, "On budget") + " · $" + c.cpi.toFixed(2) + " " + T("of work per $1 spent"), c.cpi !== null && c.cpi < 0.95 ? "tk-stat-bad" : ""), TK.stat("Schedule performance (SPI)", c.spi === null ? "—" : c.spi.toFixed(2), c.spi === null ? T("starts on the start date") : healthWord(c.spi, "On schedule") + " · " + pct(c.done) + " " + T("done") + ", " + pct(c.timeUsed) + " " + T("of the time used"), c.spi !== null && c.spi < 0.95 ? "tk-stat-bad" : "")]), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table jc-table" }, [h("thead", {}, [h("tr", {}, ["Cost code", "Description", "Original budget", "Approved changes", "Revised budget", "Committed", "Actual to date", "% complete", "Forecast final cost", "Variance"].map(function(x, i) {
      return h("th", { className: i > 1 ? "tk-r" : "", text: T(x) });
    }))]), tb, foot])]), c.rows.length ? null : h("p", { className: "tk-empty", text: T("No cost codes. Hand a won estimate over to get the control budget.") }), h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-secondary btn-sm", href: "#project/" + id + "/actuals", text: "+ " + T("Log a cost") }), h("a", { className: "btn btn-secondary btn-sm", href: "#project/" + id + "/progress", text: T("Update progress") }), h("a", { className: "btn btn-secondary btn-sm", href: "#project/" + id + "/cos", text: T("Change orders") })])]));
  };
  V.actuals = function(body, p, on, rerender, id) {
    var list = p.costs = p.costs || [];
    var codes = (p.sov || []).map(function(l) {
      return [l.code, l.code + " · " + l.name];
    });
    (p.cos || []).forEach(function(c) {
      if (c.code && !codes.some(function(x) {
        return x[0] === c.code;
      })) codes.push([c.code, c.code]);
    });
    codes.push(["01-990", "01-990 · " + T("Other")]);
    var vendors = h("datalist", { id: "jc-vendors" }, (p.buyout || []).filter(function(b) {
      return b.vendor;
    }).map(function(b) {
      return h("option", { value: b.vendor });
    }));
    var filter = p.ui && p.ui.costFilter || "";
    var shown = list.filter(function(x) {
      return !filter || x.code === filter;
    }).sort(function(a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    var tb = h("tbody"), byType = {};
    list.forEach(function(x) {
      byType[x.type || "Other"] = (byType[x.type || "Other"] || 0) + TK.num(x.amount);
    });
    shown.forEach(function(x) {
      function f(k, o) {
        return TK.cell(x[k], function(v) {
          x[k] = v;
          on();
          if (o && o.redraw) rerender();
        }, o);
      }
      var vend = f("vendor", { label: "Vendor", placeholder: "Vendor" });
      vend.setAttribute("list", "jc-vendors");
      tb.appendChild(h("tr", {}, [h("td", {}, [f("date", { type: "date", label: "Date" })]), h("td", {}, [f("code", { label: "Cost code", options: codes, redraw: true })]), h("td", {}, [f("type", { label: "Type", options: COST_TYPES.map(function(s) {
        return [s, T(s)];
      }), redraw: true })]), h("td", {}, [vend]), h("td", {}, [f("desc", { label: "Description", placeholder: "What it was" })]), h("td", {}, [f("ref", { label: "Invoice or receipt no.", placeholder: "Invoice #" })]), h("td", { className: "tk-r" }, [f("amount", { type: "number", label: "Amount", redraw: true })]), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        list.splice(list.indexOf(x), 1);
        on();
        rerender();
      } })])]));
    });
    var fsel = TK.cell(filter, function(v) {
      p.ui = p.ui || {};
      p.ui.costFilter = v;
      rerender();
    }, { label: "Cost code", options: [["", T("All cost codes")]].concat(codes) });
    var total = list.reduce(function(a, x) {
      return a + TK.num(x.amount);
    }, 0), shownTot = shown.reduce(function(a, x) {
      return a + TK.num(x.amount);
    }, 0);
    body.appendChild(card("Actual costs", [fsel, TK.btn("+ " + T("Cost"), function() {
      list.push({ id: TK.uid(), date: TK.today(), code: filter || codes[0] && codes[0][0] || "01-990", type: "Material", vendor: "", desc: "", ref: "", amount: 0 });
      on();
      rerender();
    }, "btn btn-primary btn-sm"), TK.btn(T("Export CSV"), function() {
      TK.download((p.name || "job") + " - actual costs.csv", TK.csv([["Date", "Cost code", "Type", "Vendor", "Description", "Invoice", "Amount"]].concat(list.map(function(x) {
        return [x.date, x.code, x.type, x.vendor, x.desc, x.ref, r2(x.amount)];
      }))), "text/csv");
    })], [TK.about('Every bill, invoice, receipt and payroll for the job, with its cost code. They add up to "Actual to date" in Job costing. Tip: log labor as one line per week (hours × rate).'), vendors, h("div", { className: "tk-stats" }, [TK.stat("Actual to date", money(total), list.length + " " + T("entries"))].concat(COST_TYPES.filter(function(k) {
      return byType[k];
    }).map(function(k) {
      return TK.stat(k, money(byType[k]), pct(total ? byType[k] / total : 0));
    }))), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table jc-costs" }, [h("thead", {}, [h("tr", {}, ["Date", "Cost code", "Type", "Vendor", "Description", "Invoice #", "Amount", ""].map(function(x, i) {
      return h("th", { className: i === 6 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), tb, filter ? h("tfoot", {}, [h("tr", {}, [h("td", { colspan: "6", text: T("Total for this cost code") }), h("td", { className: "tk-r tk-strong", text: money(shownTot) }), h("td")])]) : null])]), shown.length ? null : h("p", { className: "tk-empty", text: T("No costs logged yet.") })]));
  };
  function lastApp(p) {
    var b = (p.bills || []).filter(function(x) {
      return x.upTo;
    });
    return b[b.length - 1] || null;
  }
  V.progress = function(body, p, on, rerender, id) {
    var lines = payLines(p), prev = lastApp(p), prevUp = prev && prev.upTo || {};
    var ret = TK.num(prev ? prev.retPct : 10) || 10;
    var tb = h("tbody"), t = { value: 0, prev: 0, now: 0, done: 0 };
    lines.forEach(function(l) {
      var prevPct = clamp(prevUp[l.id]), prevAmt = l.value * prevPct / 100, doneAmt = l.value * l.pct / 100, thisAmt = doneAmt - prevAmt;
      t.value += l.value;
      t.prev += prevAmt;
      t.done += doneAmt;
      t.now += thisAmt;
      var input = TK.cell(l.pct, function(v) {
        l.ref.pct = clamp(v);
        setOverall(p);
        on();
      }, { type: "number", label: T("% complete") + " · " + l.code });
      input.addEventListener("change", rerender);
      input.min = 0;
      input.max = 100;
      tb.appendChild(h("tr", {}, [h("td", { className: "tk-strong", text: l.code }), h("td", { text: l.name }), h("td", { className: "tk-r", text: money(l.value) }), h("td", { className: "tk-r", text: pct(prevPct / 100) }), h("td", { className: "tk-r jc-pct" }, [input, h("span", { text: "%" })]), h("td", { className: "tk-r" + (thisAmt < -0.5 ? " jc-neg" : ""), text: money(thisAmt) }), h("td", { className: "tk-r", text: money(doneAmt) }), h("td", { className: "tk-r", text: money(l.value - doneAmt) })]));
    });
    var retNow = t.now * ret / 100, due = t.now - retNow;
    var create = TK.btn("🧾 " + T("Create pay application"), function() {
      if (t.now <= 0) {
        TK.toast(T("Update the % complete first: nothing new to bill since the last pay application."), "error");
        return;
      }
      var upTo = {};
      lines.forEach(function(l) {
        upTo[l.id] = l.pct;
      });
      var n = (p.bills || []).filter(function(x) {
        return x.upTo;
      }).length + 1;
      p.bills.push({ id: TK.uid(), period: T("Pay app") + " #" + n + " · " + TK.today(), amount: r2(t.now), retPct: ret, status: "Draft", date: TK.today(), upTo, done: r2(t.done) });
      setOverall(p);
      on();
      TK.toast(T("Pay application created as a draft in Billing."), "ok");
      rerender();
    }, "btn btn-primary btn-sm");
    var sheet = TK.btn(T("Continuation sheet (CSV)"), function() {
      var rows = [["Item", "Description", "Scheduled value", "Previous %", "Work completed (previous)", "This period", "Total completed", "% complete", "Balance to finish", "Retainage"]];
      lines.forEach(function(l) {
        var pp = clamp(prevUp[l.id]), pa = l.value * pp / 100, da = l.value * l.pct / 100;
        rows.push([l.code, l.name, r2(l.value), pp, r2(pa), r2(da - pa), r2(da), l.pct, r2(l.value - da), r2(da * ret / 100)]);
      });
      rows.push(["", "Total", r2(t.value), "", r2(t.prev), r2(t.now), r2(t.done), t.value ? Math.round(t.done / t.value * 100) : 0, r2(t.value - t.done), r2(t.done * ret / 100)]);
      TK.download((p.name || "job") + " - continuation sheet.csv", TK.csv(rows), "text/csv");
    });
    body.appendChild(card("Progress & pay applications", [sheet, create], [TK.about('Enter how much of each line is done (% complete to date). That drives the earned value in Job costing and the amount to bill: this period = work completed to date minus what the last pay application already billed. "Create pay application" saves it as a draft in Billing; the CSV is the continuation sheet (schedule of values) to send with it.'), h("div", { className: "tk-stats" }, [TK.stat("Contract to date", money(t.value), lines.length + " " + T("lines")), TK.stat("Work completed", money(t.done), pct(t.value ? t.done / t.value : 0) + " " + T("complete")), TK.stat("This period", money(t.now), prev ? T("since") + " " + prev.period : T("first pay application")), TK.stat("Due this period", money(due), T("after") + " " + ret + "% " + T("retainage") + " (" + money(retNow) + ")")]), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table jc-prog" }, [h("thead", {}, [h("tr", {}, ["Code", "Description", "Scheduled value", "Previous", "% complete", "This period", "Completed to date", "Balance to finish"].map(function(x, i) {
      return h("th", { className: i > 1 ? "tk-r" : "", text: T(x) });
    }))]), tb, h("tfoot", {}, [h("tr", {}, [h("td"), h("td", { text: T("Total") }), h("td", { className: "tk-r tk-strong", text: money(t.value) }), h("td", { className: "tk-r", text: money(t.prev) }), h("td"), h("td", { className: "tk-r tk-strong", text: money(t.now) }), h("td", { className: "tk-r tk-strong", text: money(t.done) }), h("td", { className: "tk-r tk-strong", text: money(t.value - t.done) })])])])]), lines.length ? null : h("p", { className: "tk-empty", text: T("No schedule of values. Hand a won estimate over to get one.") })]));
  };
  TK.views.control = function(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("span", { className: "eyebrow", text: T("Construction VA Tools") }), h("h1", { className: "tk-title", text: T("Construction Execution & Control") }), h("p", { className: "tk-sub", text: T("Running jobs at a glance: budget against actual costs, forecast profit, progress and billing.") })])]));
    var box = h("div", {}, [h("p", { className: "muted", text: T("Loading…") })]);
    root.appendChild(box);
    TK.list("project").then(function(r) {
      TK.clear(box);
      var jobs = r.docs.filter(function(d) {
        return d.data && d.data.job && d.data.status !== "Closed";
      });
      if (!jobs.length) {
        box.appendChild(card("No jobs yet", [], [h("p", { text: T("Jobs show here once a won estimate is handed over (Estimating & Pre-Construction → Award & handover).") }), h("a", { className: "btn btn-primary btn-sm", href: "#handover", text: T("Handover & Mobilization") + " →" })]));
        return;
      }
      var tb = h("tbody"), tot = { contract: 0, forecast: 0, actual: 0 };
      jobs.forEach(function(d) {
        var p = d.data;
        ["cos", "bills"].forEach(function(k) {
          if (!Array.isArray(p[k])) p[k] = [];
        });
        var c = costing(p);
        tot.contract += c.contract;
        tot.forecast += c.t.forecast;
        tot.actual += c.t.actual;
        var billed = p.bills.filter(function(b) {
          return b.status !== "Draft";
        }).reduce(function(a, b) {
          return a + TK.num(b.amount);
        }, 0);
        tb.appendChild(h("tr", {}, [h("td", {}, [h("a", { href: "#project/" + d.id + "/jobcost", user: true, text: d.title }), d.shared ? h("div", { className: "small muted", text: "👥 " + d.shared.owner }) : null]), h("td", { className: "tk-r", text: money(c.contract) }), h("td", { className: "tk-r", text: pct(c.done) }), h("td", { className: "tk-r", text: money(c.t.actual) }), h("td", { className: "tk-r", text: money(c.t.forecast) }), h("td", { className: "tk-r tk-strong " + (c.margin < c.bidMargin - 0.02 ? "jc-neg" : ""), text: money(c.profit) + " · " + pct(c.margin) }), h("td", { className: "tk-r " + (c.cpi !== null && c.cpi < 0.95 ? "jc-neg" : ""), text: c.cpi === null ? "—" : c.cpi.toFixed(2) }), h("td", { className: "tk-r " + (c.spi !== null && c.spi < 0.95 ? "jc-neg" : ""), text: c.spi === null ? "—" : c.spi.toFixed(2) }), h("td", { className: "tk-r", text: money(billed) })]));
      });
      box.appendChild(card("Running jobs", [], [h("div", { className: "tk-stats" }, [TK.stat("Contracts", money(tot.contract), jobs.length + " " + T("jobs")), TK.stat("Actual to date", money(tot.actual)), TK.stat("Projected profit", money(tot.contract - tot.forecast), pct(tot.contract ? (tot.contract - tot.forecast) / tot.contract : 0) + " " + T("margin"))]), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Job", "Revised contract", "% complete", "Actual to date", "Forecast final cost", "Projected profit", "CPI", "SPI", "Billed"].map(function(x, i) {
        return h("th", { className: i ? "tk-r" : "", text: T(x) });
      }))]), tb])]), h("p", { className: "small muted", text: T("CPI and SPI under 0.95 are red: the job is spending more than the work it gets done, or running behind its schedule.") })]));
    }, function(e) {
      TK.clear(box).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
})();
