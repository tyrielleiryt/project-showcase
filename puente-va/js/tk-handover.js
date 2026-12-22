(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var money = function(n) {
    return TK.money(n, false);
  };
  var DAY = 864e5;
  var CODES = { "General": ["01-100", "General conditions"], "Site work": ["31-000", "Earthwork & site work"], "Concrete": ["03-000", "Concrete"], "Framing": ["06-100", "Rough carpentry (framing)"], "Roofing": ["07-300", "Roofing"], "Exterior": ["07-400", "Exterior cladding"], "Insulation": ["07-200", "Insulation"], "Drywall": ["09-200", "Drywall"], "Painting": ["09-900", "Painting"], "Flooring": ["09-600", "Flooring"], "Doors & windows": ["08-000", "Doors & windows"], "Cabinets": ["06-400", "Cabinets & millwork"], "Plumbing": ["22-000", "Plumbing"], "Electrical": ["26-000", "Electrical"], "HVAC": ["23-000", "HVAC"], "Cleanup": ["01-740", "Cleaning"] };
  function codeOf(cat) {
    return CODES[cat] || ["01-990", cat];
  }
  function card(title, actions, kids) {
    return h("section", { className: "tk-card" }, [h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: T(title) }), h("div", { className: "tk-card-actions" }, (actions || []).filter(Boolean))])].concat((kids || []).filter(Boolean)));
  }
  function iso(d) {
    return d.toISOString().slice(0, 10);
  }
  function addDays(isoDate, n) {
    return iso(new Date(Date.parse(isoDate + "T12:00:00Z") + n * DAY));
  }
  function buildJob(d, CATS) {
    var c = TK.estimateCompute(d);
    var s = d.schedule || {}, start = s.start || TK.today(), end = addDays(start, 90);
    try {
      if (s.acts && s.acts.length) {
        var cp = TK.scheduleTest.cpm(s.acts);
        end = iso(TK.scheduleTest.dayDate(Math.max(0, Math.ceil(cp.end) - 1), s));
      }
    } catch (e) {
    }
    var lines = [];
    CATS.concat(Object.keys(c.byCat).filter(function(k) {
      return CATS.indexOf(k) < 0;
    })).forEach(function(cat) {
      var b = c.byCat[cat];
      if (!b) return;
      var cost = b.mat + b.lab + b.sub;
      if (cost <= 0) return;
      var cc = codeOf(cat);
      lines.push({ id: TK.uid(), code: cc[0], name: T(cc[1]), cat, mat: Math.round(b.mat * 100) / 100, lab: Math.round(b.lab * 100) / 100, sub: Math.round(b.sub * 100) / 100, budget: Math.round(cost * 100) / 100 });
    });
    if (c.cont > 0) lines.push({ id: TK.uid(), code: "01-900", name: T("Contingency"), cat: "General", mat: 0, lab: 0, sub: 0, budget: Math.round(c.cont * 100) / 100 });
    lines.sort(function(a, b) {
      return a.code.localeCompare(b.code);
    });
    var base = lines.reduce(function(a, l) {
      return a + l.budget;
    }, 0) || 1, left = c.selling;
    lines.forEach(function(l, i) {
      l.value = i === lines.length - 1 ? Math.round(left * 100) / 100 : Math.round(c.selling * l.budget / base * 100) / 100;
      left -= l.value;
    });
    var scope = {};
    c.bom.forEach(function(b) {
      var k = b.item.cat || "General";
      (scope[k] || (scope[k] = [])).push(b.item.name + " — " + TK.fixed(b.buy, 0) + " " + (b.item.unit || ""));
    });
    d.boq.forEach(function(l) {
      if (l.type === "sub") (scope[l.cat || "General"] || (scope[l.cat || "General"] = [])).push((l.desc || "") + " — " + l.qty + " " + (l.unit || ""));
    });
    var chosen = (d.quotes || []).filter(function(q) {
      return q.status === "chosen";
    });
    var buyout = lines.filter(function(l) {
      return l.mat + l.sub > 0;
    }).map(function(l) {
      var q = chosen.filter(function(x) {
        return (x.cat || "General") === l.cat;
      })[0];
      return { id: TK.uid(), code: l.code, name: l.name, cat: l.cat, est: Math.round((l.mat + l.sub) * 100) / 100, vendor: q ? q.vendor : "", committed: q ? TK.num(q.amount) : 0, status: q ? "Quoted" : "Not started", date: "", note: "" };
    });
    var mobil = [[-21, "Contract and insurance certificates signed"], [-14, "Building permit in hand"], [-14, "Subcontracts and purchase orders issued"], [-10, "Long-lead materials ordered"], [-7, "Deliveries scheduled with suppliers"], [-5, "Site trailer, toilets and dumpster ordered"], [-3, "Temporary power and water set up"], [-2, "Site layout, fencing and signage"], [0, "Kickoff meeting with the crew and subs"], [0, "Safety orientation and site rules"], [0, "Daily log started"]].map(function(x) {
      return { id: TK.uid(), item: T(x[1]), offset: x[0], due: addDays(start, x[0]), done: false, who: "" };
    });
    var proj = { v: 1, name: d.project.name || T("New project"), code: "", client: d.project.client || d.bid && d.bid.to || "", myRole: T("Project manager"), address: d.project.address || "", start, end, contract: Math.round(c.selling), pct: 0, status: "Active", milestone: { name: "", date: "" }, rfis: [], subs: [], cos: [], bills: [], punch: [], logs: [], sov: lines, buyout, mobil, job: { baseline: { at: (/* @__PURE__ */ new Date()).toISOString(), selling: c.selling, direct: c.direct, hours: c.hours, cont: c.cont, oh: c.oh, profit: c.profit, tax: c.tax, scope, bid: d.bid || {} } } };
    return proj;
  }
  TK.handoverStep = function(body, d, on, refreshers, rerender, id, o) {
    var box = h("div", {}, [h("p", { className: "muted", text: T("Loading…") })]);
    body.appendChild(box);
    TK.api("/api/toolkit/estimate/" + encodeURIComponent(id) + "/gate").then(function(r) {
      TK.clear(box);
      var g = r.gate || {}, me = r.me;
      if (g.handover) {
        box.appendChild(card("Handed over", [], [h("p", {}, ["✓ " + T("Handed over by") + " ", h("b", { "data-no-translate": "", text: g.handover.byName }), " · " + new Date(g.handover.at).toLocaleString() + " · " + T("PM:") + " ", h("b", { "data-no-translate": "", text: g.handover.pmName || "" })]), h("p", { className: "small muted", text: T("The baseline (takeoff, costs, quotes and bid assumptions) is locked. The project has the control budget, buyout and mobilization lists.") }), h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-primary btn-sm", href: "#project/" + g.handover.projectId + "/budget", text: T("Open the project") + " →" }), h("a", { className: "btn btn-secondary btn-sm", href: "#estimate/" + id + "/schedule", text: T("Master schedule") })])]));
        return;
      }
      if (g.status !== "won") {
        box.appendChild(card("Award & handover", [], [h("p", { text: T("When the bid is won, hand the job over here: the estimate becomes the locked baseline, and the project gets its control budget by cost code, buyout list and mobilization checklist.") }), h("p", { className: "small muted" }, [T("Current status:") + " " + T((TK.estimateGate[g.status || "draft"] || ["Draft"])[0]) + " · ", h("a", { href: "#estimate/" + id + "/review", text: T("Bid review & submission") })])]));
        return;
      }
      if (me.jobRole !== "owner" && me.jobRole !== "estimator") {
        box.appendChild(card("Award & handover", [], [h("p", { text: T("The estimator hands this job over.") })]));
        return;
      }
      var job = buildJob(d, o.CATS);
      var pmSel = TK.cell(r.pms[0] ? r.pms[0].id : "", function() {
      }, { label: "Project manager", options: r.pms.map(function(p) {
        return [p.id, p.name + " · PM"];
      }).concat([["", T("Me (I'm also the PM)")]]) });
      var note = h("textarea", { rows: 2, className: "tk-ea-msg", placeholder: T("Bid assumptions and anything the PM must know (optional)"), "aria-label": T("Note") });
      var go = TK.btn("🤝 " + T("Hand over and lock the baseline"), function() {
        if (!window.confirm(T("Hand this job over? The estimate is locked as the baseline (only the master schedule keeps changing) and a project is created for the PM."))) return;
        go.disabled = true;
        TK.flush().then(function() {
          return TK.api("/api/toolkit/estimate/" + encodeURIComponent(id) + "/handover", { method: "POST", body: { pmId: pmSel.value || null, note: note.value, project: job } });
        }).then(function(res) {
          TK.toast(T("Handed over. The project is ready."), "ok");
          TK.go("#project/" + res.projectId + "/budget");
        }, function(e) {
          go.disabled = false;
          TK.toast(e.message, "error");
        });
      }, "btn btn-primary btn-sm");
      var tb = h("tbody");
      job.sov.forEach(function(l) {
        tb.appendChild(h("tr", {}, [h("td", { text: l.code }), h("td", { text: l.name }), h("td", { className: "tk-r", text: money(l.budget) }), h("td", { className: "tk-r", text: money(l.value) })]));
      });
      var tot = job.sov.reduce(function(a, l) {
        return [a[0] + l.budget, a[1] + l.value];
      }, [0, 0]);
      box.appendChild(card("Award & handover", [h("span", { className: "tk-gate-chip is-ok", text: T("Won") })], [h("p", { text: T("Hand the job over to the project manager. This locks the estimate as the baseline and creates the project with:") }), h("ul", { className: "small" }, [T("Control budget") + ": " + job.sov.length + " " + T("cost codes") + " · " + T("schedule of values") + " " + money(job.contract), T("Buyout list") + ": " + job.buyout.length + " " + T("packages to buy") + " (" + job.buyout.filter(function(b) {
        return b.vendor;
      }).length + " " + T("already quoted") + ")", T("Mobilization checklist") + ": " + job.mobil.length + " " + T("steps before and on day one"), T("Start") + " " + job.start + " · " + T("finish") + " " + job.end + " (" + T("from the master schedule") + ")"].map(function(x) {
        return h("li", { "data-no-translate": "", text: x });
      })), h("div", { className: "wf-row" }, [h("label", { className: "wf-f" }, [h("span", { className: "small", text: T("Project manager") }), pmSel])]), r.pms.length ? null : h("p", { className: "small muted", text: T("To hand over to a teammate: 👥 Share this estimate and set their role to PM.") }), note, h("div", { className: "tk-add-row" }, [go])]));
      box.appendChild(card("Control budget preview", [], [h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Cost code", "Description", "Budget cost", "Scheduled value"].map(function(x, i) {
        return h("th", { className: i > 1 ? "tk-r" : "", text: T(x) });
      }))]), tb, h("tfoot", {}, [h("tr", {}, [h("td"), h("td", { text: T("Total") }), h("td", { className: "tk-r tk-strong", text: money(tot[0]) }), h("td", { className: "tk-r tk-strong", text: money(tot[1]) })])])])])]));
    }, function(e) {
      TK.clear(box).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
  TK.projectExtraTabs = [["budget", "Control budget"], ["buyout", "Buyout"], ["mobil", "Mobilization"], ["suppliers", "Suppliers & quotes"]];
  var V = TK.projectExtraViews = {};
  V.budget = function(body, p, on, rerender, id) {
    var sov = p.sov || [], b = p.job && p.job.baseline || {};
    var tb = h("tbody"), tot = { budget: 0, value: 0, committed: 0 };
    var committedBy = {};
    (p.buyout || []).forEach(function(x) {
      if (TK.num(x.committed) > 0) committedBy[x.code] = (committedBy[x.code] || 0) + TK.num(x.committed);
    });
    sov.forEach(function(l) {
      var com = committedBy[l.code] || 0;
      tot.budget += TK.num(l.budget);
      tot.value += TK.num(l.value);
      tot.committed += com;
      tb.appendChild(h("tr", {}, [h("td", { className: "tk-strong", text: l.code }), h("td", { text: l.name }), h("td", { className: "tk-r small muted", text: [l.mat ? T("Mat") + " " + money(l.mat) : "", l.lab ? T("Lab") + " " + money(l.lab) : "", l.sub ? T("Sub") + " " + money(l.sub) : ""].filter(Boolean).join(" · ") }), h("td", { className: "tk-r", text: money(l.budget) }), h("td", { className: "tk-r", text: com ? money(com) : "—" }), h("td", { className: "tk-r tk-strong", text: money(l.value) })]));
    });
    var est = p.job && p.job.estimateId;
    body.appendChild(card("Control budget", [est ? h("a", { className: "btn btn-secondary btn-sm", href: "#estimate/" + est + "/summary", text: T("Baseline estimate") }) : null, est ? h("a", { className: "btn btn-secondary btn-sm", href: "#estimate/" + est + "/schedule", text: T("Master schedule") }) : null], [TK.about(`The working budget from the won estimate, by cost code. "Budget cost" is what the work should cost (materials, labor, subcontracts); "Committed" is what you've signed with vendors in Buyout; "Scheduled value" is what each line bills the client (the schedule of values: it adds up to the contract). Approved change orders and actual costs come in Construction Execution & Control.`), h("div", { className: "tk-stats" }, [TK.stat("Contract (schedule of values)", money(tot.value), p.job && p.job.handedOverAt ? T("baseline") + " " + new Date(p.job.handedOverAt).toLocaleDateString() : ""), TK.stat("Budget cost", money(tot.budget), b.selling ? Math.round((1 - tot.budget / b.selling) * 100) + "% " + T("margin in the bid") : ""), TK.stat("Committed", money(tot.committed), tot.budget ? Math.round(tot.committed / tot.budget * 100) + "% " + T("of the budget") : ""), TK.stat("Labor hours", TK.fixed(b.hours || 0, 0), T("from the estimate"))]), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Cost code", "Description", "Breakdown", "Budget cost", "Committed", "Scheduled value"].map(function(x, i) {
      return h("th", { className: i > 1 ? "tk-r" : "", text: T(x) });
    }))]), tb, h("tfoot", {}, [h("tr", {}, [h("td"), h("td", { text: T("Total") }), h("td"), h("td", { className: "tk-r tk-strong", text: money(tot.budget) }), h("td", { className: "tk-r tk-strong", text: money(tot.committed) }), h("td", { className: "tk-r tk-strong", text: money(tot.value) })])])])]), sov.length ? null : h("p", { className: "tk-empty", text: T("This project wasn't created from an estimate, so it has no control budget yet.") })]));
  };
  var B_ST = ["Not started", "Requesting quotes", "Quoted", "Committed", "Delivered"];
  V.buyout = function(body, p, on, rerender, id) {
    var list = p.buyout = p.buyout || [];
    var tb = h("tbody"), t = { est: 0, com: 0, sav: 0, n: 0 };
    list.forEach(function(x) {
      var com = TK.num(x.committed), saving = com > 0 ? TK.num(x.est) - com : 0;
      t.est += TK.num(x.est);
      if (com > 0) {
        t.com += com;
        t.sav += saving;
        t.n++;
      }
      function f(key, o) {
        return TK.cell(x[key], function(v) {
          x[key] = v;
          on();
          if (o && o.redraw) rerender();
        }, o);
      }
      var rfq = TK.btn("✉ " + T("Request quotes"), function() {
        requestQuotes(p, x);
      });
      tb.appendChild(h("tr", { className: x.status === "Committed" || x.status === "Delivered" ? "is-done" : "" }, [h("td", { className: "tk-strong", text: x.code }), h("td", {}, [f("name", { label: "Package" })]), h("td", { className: "tk-r", text: money(x.est) }), h("td", {}, [f("vendor", { label: "Vendor or subcontractor", placeholder: "Company" })]), h("td", { className: "tk-r" }, [f("committed", { type: "number", label: "Committed", redraw: true })]), h("td", { className: "tk-r " + (saving > 0 ? "wf-save" : saving < 0 ? "tk-late-text" : ""), text: com > 0 ? (saving >= 0 ? "+" : "−") + money(Math.abs(saving)) : "—" }), h("td", {}, [f("status", { label: "Status", options: B_ST.map(function(s) {
        return [s, T(s)];
      }), redraw: true })]), h("td", {}, [f("date", { type: "date", label: "Date" })]), h("td", {}, [rfq])]));
    });
    body.appendChild(card("Buyout", [TK.btn("+ " + T("Package"), function() {
      list.push({ id: TK.uid(), code: "01-990", name: T("New package"), cat: "General", est: 0, vendor: "", committed: 0, status: "Not started", date: "" });
      on();
      rerender();
    })], [TK.about('Buy the job: sign each material and subcontract package with a vendor. Enter the committed amount (the contract or purchase order) and the savings against the estimate are worked out for you. "Request quotes" writes a quote request in Puente Mail with the scope from the estimate.'), h("div", { className: "tk-stats" }, [TK.stat("To buy (estimate)", money(t.est), list.length + " " + T("packages")), TK.stat("Committed", money(t.com), t.n + " / " + list.length + " " + T("bought out")), TK.stat("Buyout savings", (t.sav >= 0 ? "+" : "−") + money(Math.abs(t.sav)), T("estimate minus committed, on the bought-out packages"), t.sav < 0 ? "tk-stat-bad" : "")]), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table wf-buy-table" }, [h("thead", {}, [h("tr", {}, ["Code", "Package", "Estimate", "Vendor / sub", "Committed", "Savings", "Status", "Date", ""].map(function(x, i) {
      return h("th", { className: [2, 4, 5].indexOf(i) !== -1 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), tb])]), list.length ? null : h("p", { className: "tk-empty", text: T("No packages yet.") })]));
  };
  V.mobil = function(body, p, on, rerender) {
    var list = p.mobil = p.mobil || [];
    var today = TK.today(), done = list.filter(function(x) {
      return x.done;
    }).length;
    var rows = list.slice().sort(function(a, b) {
      return String(a.due).localeCompare(String(b.due));
    }).map(function(x) {
      var cb = h("input", { type: "checkbox", checked: !!x.done });
      cb.addEventListener("change", function() {
        x.done = cb.checked;
        on();
        rerender();
      });
      var late = !x.done && x.due && x.due < today;
      var due = TK.cell(x.due, function(v) {
        x.due = v;
        on();
      }, { type: "date", label: "Due" });
      var who = TK.cell(x.who, function(v) {
        x.who = v;
        on();
      }, { label: "Who", placeholder: "Who" });
      var name = TK.cell(x.item, function(v) {
        x.item = v;
        on();
      }, { label: "Step" });
      return h("div", { className: "wf-mob" + (x.done ? " is-done" : "") + (late ? " is-late" : "") }, [cb, name, due, who, h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        list.splice(list.indexOf(x), 1);
        on();
        rerender();
      } })]);
    });
    body.appendChild(card("Mobilization", [h("span", { className: "small muted", text: done + " / " + list.length }), TK.btn("+ " + T("Step"), function() {
      list.push({ id: TK.uid(), item: T("New step"), due: p.start || today, done: false, who: "" });
      on();
      rerender();
    })], [TK.about("Everything that has to be ready before the crew starts, with due dates counted back from the project start (" + (p.start || "") + "). Late steps turn red."), h("div", { className: "wf-mobs" }, rows), list.length ? null : h("p", { className: "tk-empty", text: T("No steps yet.") })]));
  };
  var STATES = [["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"], ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"]];
  var SUPPLIERS = { "Lumber & framing": ["Home Depot Pro", "Lowe's Pro", "84 Lumber", "Builders FirstSource"], "Concrete & site": ["White Cap", "ready-mix concrete", "aggregate supplier", "Home Depot Pro"], "Roofing": ["ABC Supply", "Beacon roofing supply", "SRS Distribution roofing"], "Drywall & insulation": ["L&W Supply", "GMS drywall supply", "Foundation Building Materials"], "Plumbing": ["Ferguson plumbing supply", "Winsupply", "Hajoca"], "Electrical": ["Graybar", "CED electrical supply", "Rexel electrical supply"], "HVAC": ["Johnstone Supply", "Ferguson HVAC", "Carrier Enterprise"], "Paint": ["Sherwin-Williams", "Benjamin Moore paint store", "PPG Paints"], "Flooring & tile": ["Floor & Decor", "tile supply", "flooring wholesale"], "Doors, windows & millwork": ["window and door supplier", "millwork supplier", "Pella", "Andersen windows dealer"], "Equipment rental": ["United Rentals", "Sunbelt Rentals", "Herc Rentals"] };
  var DOT = { TX: "https://www.txdot.gov/content/txdot/en/business/letting-bids/average-low-bid-unit-prices.html", TN: "https://www.tn.gov/tdot/construction-division/previous-lettings.html", MS: "https://aashtoreports.mdot.ms.gov/trnsreportspublic/reports/BidPrices.aspx" };
  function stateFrom(addr) {
    var m = String(addr || "").match(/\b([A-Z]{2})\b(?:\s+\d{5})?\s*(?:\(|$|,)/);
    return m && STATES.some(function(s) {
      return s[0] === m[1];
    }) ? m[1] : "";
  }
  function zipFrom(addr) {
    var m = String(addr || "").match(/\b(\d{5})(?:-\d{4})?\b/);
    return m ? m[1] : "";
  }
  function ext(href, text, cls, raw) {
    return h("a", { href, target: "_blank", rel: "noopener noreferrer", className: cls || "", "data-no-translate": raw ? "" : null, text });
  }
  function requestQuotes(p, pkg) {
    var b = p.job && p.job.baseline || {}, scope = b.scope && b.scope[pkg.cat] || [];
    var due = addDays(TK.today(), 7), me = TK.me().user.full_name || "";
    var text = T("Hello,") + "\n\n" + T("We're requesting a quote for") + " " + pkg.name + " " + T("for the project") + " " + (p.name || "") + (p.address ? " (" + p.address + ")" : "") + ".\n\n" + (scope.length ? T("Scope and quantities:") + "\n" + scope.slice(0, 40).map(function(s) {
      return "- " + s;
    }).join("\n") + "\n\n" : "") + T("Please include unit prices, delivery cost, lead time and how long the quote is valid.") + "\n" + T("Quotes due by") + " " + due + ". " + T("Work is planned to start around") + " " + (p.start || "") + ".\n\n" + T("Thank you,") + "\n" + me;
    if (TK.mailDraft) TK.mailDraft({ to: "", subject: T("Request for quote") + ": " + pkg.name + " · " + (p.name || ""), text });
    else TK.copyText(text);
    if (pkg.status === "Not started") pkg.status = "Requesting quotes";
  }
  V.suppliers = function(body, p, on, rerender) {
    var pref = p.supplierPrefs = p.supplierPrefs || { state: stateFrom(p.address), zip: zipFrom(p.address), trade: "Lumber & framing" };
    var stName = (STATES.filter(function(s) {
      return s[0] === pref.state;
    })[0] || ["", ""])[1];
    var stSel = TK.cell(pref.state, function(v) {
      pref.state = v;
      on();
      rerender();
    }, { label: "State", options: [["", T("Choose a state")]].concat(STATES.map(function(s) {
      return [s[0], s[1]];
    })) });
    stSel.setAttribute("data-no-translate", "");
    var zip = TK.cell(pref.zip, function(v) {
      pref.zip = String(v).replace(/\D/g, "").slice(0, 5);
      on();
    }, { label: "ZIP code", placeholder: "ZIP" });
    var near = function() {
      return pref.zip || stName || "";
    };
    var grid = h("div", { className: "wf-sup-grid" });
    Object.keys(SUPPLIERS).forEach(function(trade) {
      grid.appendChild(h("div", { className: "wf-sup" }, [h("strong", { text: T(trade) }), h("ul", {}, SUPPLIERS[trade].map(function(name) {
        return h("li", {}, [ext("https://www.google.com/maps/search/" + encodeURIComponent(name + " near " + near()), name, "", true)]);
      }))]));
    });
    body.appendChild(card("Suppliers near the job", [h("label", { className: "wf-f" }, [h("span", { className: "small", text: T("State") }), stSel]), h("label", { className: "wf-f" }, [h("span", { className: "small", text: T("ZIP code") }), zip])], [TK.about(`The main national suppliers for each trade. Each name opens a map of their branches near the job's ZIP code (or state). Their prices aren't public, so get them by quote: use "Request quotes" in Buyout, then log the answers in the estimate's Quotes or in Buyout.`), pref.state || pref.zip ? grid : h("p", { className: "tk-empty", text: T("Choose the job's state and ZIP code to see suppliers near it.") })]));
    var st = pref.state ? pref.state.toLowerCase() : "";
    body.appendChild(card("Reference prices and wages", [], [h("ul", { className: "wf-refs" }, [h("li", {}, [h("strong", { text: T("Labor rates by state") + ": " }), st ? ext("https://www.bls.gov/oes/current/oes_" + st + ".htm", T("BLS wages in") + " " + stName + " →") : ext("https://www.bls.gov/oes/current/oes470000.htm", T("BLS construction wages") + " →"), h("span", { className: "small muted", text: " · " + T("hourly wages for carpenters, electricians, laborers… (free, U.S. Bureau of Labor Statistics)") })]), h("li", {}, [h("strong", { text: T("Prevailing wages (public jobs)") + ": " }), ext("https://sam.gov/wage-determinations", T("Davis-Bacon rates by county on SAM.gov") + " →"), h("span", { className: "small muted", text: " · " + T("required on federally funded projects") })]), h("li", {}, [h("strong", { text: T("Public unit prices") + ": " }), DOT[pref.state] ? ext(DOT[pref.state], T("State DOT average unit prices") + " · " + stName + " →") : ext("https://www.google.com/search?q=" + encodeURIComponent((stName || "state") + " DOT average unit prices bid tabulations"), T("Find your state DOT's average unit prices") + " →"), h("span", { className: "small muted", text: " · " + T("highway work: a reference for concrete, paving and site work, not a quote") })])])]));
    var pk = (p.buyout || []).filter(function(x) {
      return x.status === "Not started" || x.status === "Requesting quotes";
    });
    body.appendChild(card("Request quotes", [], [h("p", { className: "small", text: T("Write a quote request in Puente Mail with the scope and quantities from the estimate. Add the suppliers' emails and send.") }), pk.length ? h("div", { className: "wf-rfq" }, pk.map(function(x) {
      return TK.btn("✉ " + x.code + " · " + x.name, function() {
        requestQuotes(p, x);
        on();
      });
    })) : h("p", { className: "small muted", text: T("Every package already has a quote or a vendor.") })]));
  };
  TK.views.handover = function(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("span", { className: "eyebrow", text: T("Construction VA Tools") }), h("h1", { className: "tk-title", text: T("Handover & Mobilization") }), h("p", { className: "tk-sub", text: T("Won bids to hand over to the PM, and jobs getting ready to start: control budget, buyout, master schedule and mobilization.") })])]));
    var box = h("div", {}, [h("p", { className: "muted", text: T("Loading…") })]);
    root.appendChild(box);
    Promise.all([TK.list("estimate"), TK.list("project")]).then(function(r) {
      TK.clear(box);
      var won = r[0].docs.filter(function(d) {
        return d.gate === "won" && !d.projectId;
      });
      var jobs = r[1].docs.filter(function(d) {
        return d.data && d.data.job;
      });
      box.appendChild(card("Won, ready to hand over", [], [won.length ? h("div", { className: "tk-list" }, won.map(function(d) {
        return h("div", { className: "tk-row-link" }, [h("strong", { user: true, text: d.title }), h("a", { className: "btn btn-primary btn-sm", href: "#estimate/" + d.id + "/handover", text: T("Hand over") + " →" })]);
      })) : h("p", { className: "small muted", text: T("No won bids waiting. Mark a bid as won in Estimating & Pre-Construction → Bid review & submission.") })]));
      box.appendChild(card("Jobs in handover and mobilization", [], [jobs.length ? h("div", { className: "tk-list" }, jobs.map(function(d) {
        var p = d.data, bo = p.buyout || [], mob = p.mobil || [];
        var bought = bo.filter(function(x) {
          return TK.num(x.committed) > 0;
        }).length, ready = mob.filter(function(x) {
          return x.done;
        }).length;
        return h("div", { className: "tk-row-link" }, [h("a", { href: "#project/" + d.id + "/budget", style: "flex:1;text-decoration:none;color:inherit" }, [h("strong", { user: true, text: d.title }), h("div", { className: "small muted", text: T("Start") + " " + (p.start || "—") + " · " + T("bought out") + " " + bought + "/" + bo.length + " · " + T("mobilization") + " " + ready + "/" + mob.length + (d.shared ? " · 👥 " + d.shared.owner : "") })]), h("a", { className: "btn btn-secondary btn-sm", href: "#project/" + d.id + "/buyout", text: T("Buyout") }), h("a", { className: "btn btn-secondary btn-sm", href: "#project/" + d.id + "/mobil", text: T("Mobilization") })]);
      })) : h("p", { className: "small muted", text: T("No jobs handed over yet.") })]));
    }, function(e) {
      TK.clear(box).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
})();
