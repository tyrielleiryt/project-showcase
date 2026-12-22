(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var CATS = ["General", "Site work", "Concrete", "Framing", "Roofing", "Exterior", "Insulation", "Drywall", "Painting", "Flooring", "Doors & windows", "Cabinets", "Plumbing", "Electrical", "HVAC", "Cleanup"];
  var STAGES = [["bid", "Bid & documents", [["project", "Bid & documents"]]], ["qto", "Quantity Takeoff", [["takeoff", "Plans & takeoff"], ["boq", "BOQ"], ["bom", "BOM"]]], ["cost", "Direct & Indirect Costing", [["costing", "Costing"], ["quotes", "Quotes"]]], ["markup", "Markup, Risk & Proposal", [["summary", "Markup & summary"], ["review", "Bid review & submission"], ["proposal", "Proposal"]]]];
  var LATER = [["handover", "Award & handover"], ["schedule", "Master schedule"]];
  function stageOf(step) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i][2].some(function(t) {
      return t[0] === step;
    })) return i;
    return -1;
  }
  var GATE = { draft: ["Draft", ""], review: ["In review", "is-wait"], approved: ["PM approved", "is-ok"], submitted: ["Submitted", "is-wait"], won: ["Won", "is-ok"], lost: ["Lost", "is-bad"] };
  TK.estimateGate = GATE;
  function starterCatalogue() {
    return [["CON-RMX", "Ready-mix concrete, 3,000 PSI", "Concrete", "CY", 0.5, 165, "Ready-mix plant"], ["CON-GRV", "Crushed gravel base", "Concrete", "TON", 0.5, 45, "Aggregate yard"], ["CON-RB4", "#4 rebar, 20 ft", "Concrete", "EA", 1, 14, "Lumber yard"], ["CON-VB", "Vapor barrier, 10 mil, 10×100 roll", "Concrete", "ROLL", 1, 95, "Home center"], ["FRM-24", "2×4×8 stud", "Framing", "EA", 1, 4.25, "Lumber yard"], ["FRM-26", "2×6×8 stud", "Framing", "EA", 1, 6.8, "Lumber yard"], ["FRM-PL", "2×4×16 plate", "Framing", "EA", 1, 9.5, "Lumber yard"], ["FRM-OSB", '7/16" OSB sheathing, 4×8', "Framing", "SHT", 1, 16, "Lumber yard"], ["FRM-NL", "Framing nails (by the pound)", "Framing", "LB", 1, 2, "Lumber yard"], ["RF-SHG", "Architectural shingles (bundle, 33.3 SF)", "Roofing", "BDL", 1, 42, "Roofing supply"], ["RF-UND", "Synthetic underlayment (roll, 1,000 SF)", "Roofing", "ROLL", 1, 125, "Roofing supply"], ["RF-DRP", "Drip edge, 10 ft", "Roofing", "EA", 1, 9, "Roofing supply"], ["INS-R13", "R-13 batts (bag, 40 SF)", "Insulation", "BAG", 1, 45, "Home center"], ["INS-R30", "R-30 batts (bag, 50 SF)", "Insulation", "BAG", 1, 60, "Home center"], ["DW-12", '1/2" drywall, 4×8', "Drywall", "SHT", 1, 14, "Drywall supply"], ["DW-MUD", "Joint compound, 4.5 gal", "Drywall", "BKT", 1, 22, "Drywall supply"], ["DW-TAP", "Paper tape, 500 ft", "Drywall", "ROLL", 1, 6, "Drywall supply"], ["DW-SCR", "Drywall screws, 5 lb box", "Drywall", "BOX", 1, 28, "Drywall supply"], ["PNT-PR", "Primer, 5 gal", "Painting", "PAIL", 1, 120, "Paint store"], ["PNT-FN", "Interior wall paint, 5 gal", "Painting", "PAIL", 1, 190, "Paint store"]].map(function(r) {
      return { code: r[0], name: r[1], cat: r[2], unit: r[3], step: r[4], price: r[5], supplier: r[6] };
    });
  }
  function starterTrades() {
    return [["laborer", "General laborer", 22], ["carpenter", "Carpenter", 32], ["concrete", "Concrete finisher", 30], ["roofer", "Roofer", 28], ["insul", "Insulation installer", 23], ["drywall", "Drywall hanger / finisher", 30], ["painter", "Painter", 26]].map(function(r) {
      return { id: r[0], name: r[1], wage: r[2], burden: 30 };
    });
  }
  function tradeRate(t) {
    return t ? TK.num(t.wage) * (1 + TK.num(t.burden) / 100) : 0;
  }
  var GEN_REQ = [["mob", "Mobilization", "LS"], ["lodging", "Crew lodging (per day)", "DAY"], ["barracks", "Barracks", "LS"], ["demob", "Demobilization", "LS"], ["cleanup", "Site cleanup", "LS"]];
  function newQuote(cat) {
    return { id: TK.uid(), vendor: "", cat: cat || "General", kind: "sub", scope: "", amount: 0, date: TK.today(), valid: "", status: "received", inc: { mat: true, lab: true, eq: false, permit: false, clean: false, tax: false }, excl: "" };
  }
  TK.estimateNewQuote = newQuote;
  function quoteSum(q) {
    return (q.items || []).reduce(function(t, it) {
      return t + TK.num(it.qty) * TK.num(it.price);
    }, 0);
  }
  function syncQuote(q) {
    if (q.items && q.items.length) q.amount = Math.round(quoteSum(q) * 100) / 100;
  }
  function laborList(a) {
    return Array.isArray(a.labor) ? a.labor : [];
  }
  function laborHrs(a) {
    return laborList(a).reduce(function(s, x) {
      return s + TK.num(x.hrs);
    }, 0);
  }
  function upgrade(d) {
    if (!d.trades) {
      var rate = TK.num(d.laborRate) || 45;
      d.trades = [{ id: "crew", name: T("Crew (all trades)"), wage: rate, burden: 0 }].concat(starterTrades());
      d.assemblies.forEach(function(a) {
        if (!Array.isArray(a.labor)) a.labor = TK.num(a.labor) > 0 ? [{ trade: "crew", hrs: TK.num(a.labor) }] : [];
      });
      delete d.laborRate;
    }
    d.assemblies.forEach(function(a) {
      if (!Array.isArray(a.labor)) a.labor = [];
    });
    if (d.grClean !== 2 && /^Sample — Backyard studio/.test(d.project && d.project.name || "")) {
      d.boq = d.boq.filter(function(l) {
        return l.takeoff || l.type !== "sub" || (l.cat || "General") !== "General";
      });
      if (d.takeoff && d.takeoff.items) d.takeoff.items = d.takeoff.items.filter(function(i) {
        return i.asm || i.marks && i.marks.length;
      });
      d.grClean = 2;
    }
    GEN_REQ.slice().reverse().forEach(function(g) {
      if (d.boq.some(function(l) {
        return l.gr === g[0];
      })) return;
      d.boq.unshift({ id: TK.uid(), type: "sub", cat: "General", gr: g[0], desc: g[1], qty: 1, unit: g[2], cost: 0 });
    });
    var grOrder = GEN_REQ.map(function(g) {
      return g[0];
    });
    d.boq.sort(function(a, b) {
      var ia = grOrder.indexOf(a.gr), ib = grOrder.indexOf(b.gr);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    if (d.costing && d.costing.sections) {
      d.costing.sections.forEach(function(sec) {
        if (sec.items) sec.items = sec.items.filter(function(it) {
          return !it.quoteId;
        });
      });
      d.costing.sections = d.costing.sections.filter(function(sec) {
        return !(sec.quotes && !(sec.items || []).length);
      });
    }
    return d;
  }
  TK.estimateUpgrade = upgrade;
  function starterAssemblies() {
    function a(id, name, cat, unit, labor, parts) {
      return { id, name, cat, unit, labor: labor.map(function(l) {
        return { trade: l[0], hrs: l[1] };
      }), parts: parts.map(function(p) {
        return { code: p[0], qty: p[1], waste: p[2] };
      }) };
    }
    return [a("slab4", 'Slab on grade, 4"', "Concrete", "SF", [["laborer", 0.025], ["concrete", 0.025]], [["CON-RMX", 0.0124, 8], ["CON-GRV", 0.0175, 5], ["CON-VB", 1e-3, 10], ["CON-RB4", 0.05, 5]]), a("footing", 'Perimeter footing, 12"×12"', "Concrete", "LF", [["laborer", 0.15], ["concrete", 0.1]], [["CON-RMX", 0.037, 5], ["CON-RB4", 0.1, 10]]), a("extwall", 'Exterior wall, 2×6 @ 16", 8 ft, with OSB', "Framing", "LF", [["carpenter", 0.4]], [["FRM-26", 1.125, 10], ["FRM-OSB", 0.25, 10], ["FRM-NL", 0.25, 0]]), a("intwall", 'Interior wall, 2×4 @ 16", 8 ft', "Framing", "LF", [["carpenter", 0.25]], [["FRM-24", 0.75, 10], ["FRM-PL", 0.1875, 5], ["FRM-NL", 0.15, 0]]), a("roof", "Asphalt shingle roof (per square = 100 SF)", "Roofing", "SQ", [["roofer", 2.5]], [["RF-SHG", 3, 10], ["RF-UND", 0.1, 10], ["RF-DRP", 0.4, 5]]), a("inswall", "Wall insulation, R-13", "Insulation", "SF", [["insul", 0.01]], [["INS-R13", 0.025, 5]]), a("insceil", "Ceiling insulation, R-30", "Insulation", "SF", [["insul", 0.01]], [["INS-R30", 0.02, 5]]), a("drywall", "Drywall, hang + tape + finish", "Drywall", "SF", [["drywall", 0.03]], [["DW-12", 0.03125, 12], ["DW-MUD", 18e-4, 5], ["DW-TAP", 8e-4, 0], ["DW-SCR", 6e-4, 0]]), a("paint", "Paint walls, primer + 2 coats", "Painting", "SF", [["painter", 0.015]], [["PNT-PR", 57e-5, 10], ["PNT-FN", 114e-5, 10]])];
  }
  function blank(name) {
    return { v: 1, project: { name: name || "New estimate", client: "", address: "", area: 0, kind: "New build", date: TK.today(), preparedBy: TK.me().user.full_name || "", notes: "" }, trades: starterTrades(), markups: { contingency: 5, overhead: 10, profit: 10, tax: 7, round: 100 }, catalogue: starterCatalogue(), assemblies: starterAssemblies(), boq: [], proposal: { intro: "Thank you for the opportunity to price this work. This proposal covers the labor, materials and subcontracted work listed below.", inclusions: "All labor and materials listed in the scope\nDaily cleanup and final cleanup\nBuilding permit fees (allowance)", exclusions: "Architectural and engineering drawings\nUtility company fees and connections\nWork not listed in the scope\nRepairs to hidden conditions found during work", payment: "30% deposit to schedule, progress payments as work is completed, balance on completion.", validity: 30 } };
  }
  function sample() {
    var d = blank("Sample — Backyard studio (400 SF)");
    d.project.client = "Sample client: J. & M. Ortega";
    d.project.address = "123 Sample Street, Austin, TX (example)";
    d.project.area = 400;
    d.project.notes = "Practice estimate. The floor plan in Plans & takeoff is already scaled and measured: every takeoff item fills its own BOQ line, and the BOM lists the materials. Prices are samples, not real quotes.";
    d.boq = [];
    var F = "sample1", P = function(pts) {
      return [{ file: F, page: 1, pts }];
    };
    var box = [[250, 220], [850, 220], [850, 820], [250, 820]], loop = box.concat([[250, 220]]);
    var I = function(name, kind, color, asm, pts, extra) {
      return Object.assign({ id: TK.uid(), name: T(name), kind, color, height: kind === "linear" ? 0 : null, asm, marks: P(pts), openings: kind === "linear" ? [] : void 0, dims: {} }, extra || {});
    };
    var items = [I("Exterior walls", "linear", "#e4572e", "extwall", loop), I("Perimeter footing", "linear", "#2f5fd0", "footing", loop), I("Interior walls (bath)", "linear", "#17a398", "intwall", [[595, 235], [595, 415], [835, 415]]), I("Floor slab", "area", "#d9a441", "slab4", box), I("Roof", "area", "#8e44ad", "roof", box, { dims: { pitch: 6 }, use: "SQ" }), I("Drywall on exterior walls", "linear", "#c2185b", "drywall", loop, { height: 8, use: "SF" }), I("Windows", "count", "#2e7d32", "", [[400, 228], [257, 550], [842, 610]])];
    d.takeoff = { v: 2, files: [{ id: F, name: "Backyard studio - floor plan.png", size: 28555, kind: "image", pages: 1, src: "samples/backyard-studio-floor-plan.png", pageData: { 1: { scale: 20 / 600, scaleLabel: T("Calibrated:") + ` 20'-0"`, name: "A-101" } } }], activeFile: F, filePage: { sample1: 1 }, items, active: items[0].id, markups: [] };
    return d;
  }
  function compute(d) {
    var cat = {}, asmMap = {};
    d.catalogue.forEach(function(c) {
      cat[c.code] = c;
    });
    d.assemblies.forEach(function(a) {
      asmMap[a.id] = a;
    });
    var need = {}, usedFor = {}, byCat = {}, hours = 0, subs = 0, lines = {}, labor = 0, byTrade = {};
    var trades = {};
    (d.trades || []).forEach(function(t) {
      trades[t.id] = t;
    });
    function bucket(c) {
      return byCat[c] || (byCat[c] = { mat: 0, lab: 0, sub: 0 });
    }
    var byQuote = {}, selfCat = {}, lineQ = {};
    (d.quotes || []).forEach(function(q) {
      if (q.status === "chosen") byQuote[q.cat || "General"] = q;
    });
    function self(c2) {
      return selfCat[c2] || (selfCat[c2] = { mat: 0, lab: 0, sub: 0 });
    }
    d.boq.forEach(function(l) {
      var qty = TK.num(l.qty);
      if (l.by === "sub") {
        var lq = (d.quotes || []).filter(function(x) {
          return x.id === l.quote;
        })[0] || null;
        var a0 = l.type === "sub" ? null : asmMap[l.asm], kc = l.type === "sub" ? l.cat || "General" : a0 && a0.cat || "General", inh = 0;
        if (l.type === "sub") inh = qty * TK.num(l.cost);
        else if (a0) {
          laborList(a0).forEach(function(x) {
            inh += qty * TK.num(x.hrs) * tradeRate(trades[x.trade]);
          });
          a0.parts.forEach(function(p) {
            var i0 = cat[p.code];
            if (i0) inh += qty * TK.num(p.qty) * (1 + TK.num(p.waste) / 100) * TK.num(i0.price);
          });
        }
        self(kc).sub += inh;
        if (lq && !lineQ[lq.id]) lineQ[lq.id] = kc;
        lines[l.id] = { total: 0, bySub: lq ? lq.id : "line", lineSub: true, quote: lq, noQuote: !lq, self: inh, unit: a0 ? a0.unit : l.unit };
        return;
      }
      if (l.type === "sub") {
        var cost = qty * TK.num(l.cost), qq = byQuote[l.cat || "General"];
        self(l.cat || "General").sub += cost;
        if (qq && qq.kind !== "material") {
          lines[l.id] = { total: 0, bySub: qq.id, self: cost };
          return;
        }
        subs += cost;
        bucket(l.cat || "General").sub += cost;
        lines[l.id] = { total: cost };
        return;
      }
      var a = asmMap[l.asm];
      if (!a) {
        lines[l.id] = { total: 0, missing: true };
        return;
      }
      var qa = byQuote[a.cat || "General"];
      if (qa) {
        var sh = 0, sl = 0, sm = 0;
        laborList(a).forEach(function(x) {
          var hh0 = qty * TK.num(x.hrs);
          sh += hh0;
          sl += hh0 * tradeRate(trades[x.trade]);
        });
        a.parts.forEach(function(p) {
          var it0 = cat[p.code];
          if (it0) sm += qty * TK.num(p.qty) * (1 + TK.num(p.waste) / 100) * TK.num(it0.price);
        });
        var sc = self(a.cat || "General");
        sc.mat += sm;
        sc.lab += sl;
        if (qa.kind !== "material") {
          lines[l.id] = { total: 0, bySub: qa.id, self: sm + sl, hours: 0, mat: 0, lab: 0, unit: a.unit };
          return;
        }
      }
      var hrs = 0, lab = 0, mat = 0;
      laborList(a).forEach(function(x) {
        var hh = qty * TK.num(x.hrs), tr = trades[x.trade], cost2 = hh * tradeRate(tr);
        hrs += hh;
        lab += cost2;
        var bt = byTrade[x.trade] || (byTrade[x.trade] = { name: tr ? tr.name : T("(deleted labor type)"), hours: 0, cost: 0, rate: tradeRate(tr) });
        bt.hours += hh;
        bt.cost += cost2;
      });
      hours += hrs;
      labor += lab;
      a.parts.forEach(function(p) {
        if (qa) return;
        var it = cat[p.code];
        var n = qty * TK.num(p.qty) * (1 + TK.num(p.waste) / 100);
        need[p.code] = (need[p.code] || 0) + n;
        (usedFor[p.code] || (usedFor[p.code] = {}))[a.name] = true;
        if (it) mat += n * TK.num(it.price);
      });
      var b = bucket(a.cat || "General");
      b.mat += mat;
      b.lab += lab;
      lines[l.id] = { total: mat + lab, hours: hrs, mat, lab, unit: a.unit, matBySub: qa ? qa.id : null };
      if (!qa) {
        var sc2 = self(a.cat || "General");
        sc2.mat += mat;
        sc2.lab += lab;
      }
    });
    var quoteCost = 0;
    Object.keys(byQuote).forEach(function(k) {
      var q = byQuote[k], amt = TK.num(q.amount);
      quoteCost += amt;
      subs += amt;
      if (q.kind === "material") bucket(k).mat += amt;
      else bucket(k).sub += amt;
    });
    var lineQuoteCat = {};
    Object.keys(lineQ).forEach(function(qid) {
      var q = (d.quotes || []).filter(function(x) {
        return x.id === qid;
      })[0];
      if (!q || Object.keys(byQuote).some(function(k2) {
        return byQuote[k2].id === qid;
      })) return;
      var amt = TK.num(q.amount), k = lineQ[qid];
      quoteCost += amt;
      subs += amt;
      bucket(k).sub += amt;
      lineQuoteCat[k] = (lineQuoteCat[k] || 0) + amt;
    });
    var boqCat = {};
    Object.keys(byCat).forEach(function(k) {
      boqCat[k] = { mat: byCat[k].mat, lab: byCat[k].lab, sub: byCat[k].sub, hrs: 0 };
    });
    d.boq.forEach(function(l) {
      var li = lines[l.id];
      if (li && li.hours) {
        var a2 = asmMap[l.asm];
        var k2 = a2 && a2.cat || "General";
        if (boqCat[k2]) boqCat[k2].hrs += li.hours;
      }
    });
    var costDirect = 0, costMarkup = 0, costTaxable = 0, costHours = 0, costByType = { material: 0, labor: 0, equipment: 0, sub: 0, allowance: 0 };
    (d.costing && d.costing.sections || []).forEach(function(sec) {
      (sec.items || []).forEach(function(it) {
        var ext = TK.num(it.qty) * TK.num(it.cost), mk = ext * TK.num(it.markup) / 100;
        costDirect += ext;
        costMarkup += mk;
        costByType[it.type] = (costByType[it.type] || 0) + ext;
        if (it.tax) costTaxable += ext + mk;
        if (it.type === "labor" && /^H/i.test(it.unit || "")) costHours += TK.num(it.qty);
        var b2 = bucket(sec.cat || "General");
        if (it.type === "material") b2.mat += ext + mk;
        else if (it.type === "labor") b2.lab += ext + mk;
        else b2.sub += ext + mk;
        lines[it.id] = { total: ext + mk };
      });
    });
    hours += costHours;
    (d.trades || []).forEach(function(t) {
      var x = TK.num(t.adjHours);
      if (!x) return;
      var bt = byTrade[t.id] || (byTrade[t.id] = { name: t.name, hours: 0, cost: 0, rate: tradeRate(t) });
      bt.base = bt.hours;
      x = Math.max(x, -bt.hours);
      var cst = x * tradeRate(t);
      bt.hours += x;
      bt.cost += cst;
      hours += x;
      labor += cst;
      bucket("General").lab += cst;
    });
    var bom = [], bomOff = [], matRaw = 0, matBuy = 0, adjMap = d.bomAdj || {};
    var bomCodes = Object.keys(need);
    Object.keys(adjMap).forEach(function(cd) {
      if (bomCodes.indexOf(cd) < 0) bomCodes.push(cd);
    });
    bomCodes.forEach(function(code) {
      var it = cat[code] || { code, name: code + " (not in price list)", unit: "", step: 1, price: 0, cat: "General", supplier: "" };
      var a = adjMap[code] || {}, auto = need[code] || 0, add = TK.num(a.add);
      if (a.off) {
        bomOff.push({ item: it, auto });
        return;
      }
      var tot = Math.max(0, auto + add);
      if (tot <= 0) return;
      var step = TK.num(it.step) > 0 ? TK.num(it.step) : 1;
      var buy = Math.ceil(tot / step - 1e-9) * step;
      var cost = buy * TK.num(it.price);
      var used = usedFor[code] ? Object.keys(usedFor[code]) : [];
      if (add) used.push(auto ? T("adjusted by hand") : T("added by hand"));
      matRaw += tot * TK.num(it.price);
      matBuy += cost;
      bom.push({ item: it, need: tot, auto, adj: add, buy, cost, used: used.join(", ") });
    });
    bom.sort(function(a, b) {
      return CATS.indexOf(a.item.cat) - CATS.indexOf(b.item.cat) || a.item.code.localeCompare(b.item.code);
    });
    var staffCost = 0, staffHours = 0;
    (d.staff || []).forEach(function(st) {
      var hh = TK.num(st.qty) * TK.num(st.weeks) * TK.num(st.hpw);
      staffHours += hh;
      staffCost += hh * TK.num(st.rate);
    });
    if (staffCost) bucket("General").lab += staffCost;
    var m = d.markups;
    var direct = matBuy + labor + subs + costDirect + costMarkup + staffCost;
    var cont = direct * TK.num(m.contingency) / 100;
    var oh = (direct + cont) * TK.num(m.overhead) / 100;
    var profit = (direct + cont + oh) * TK.num(m.profit) / 100;
    var tax = (matBuy + costTaxable) * TK.num(m.tax) / 100;
    var total = direct + cont + oh + profit + tax;
    var round = TK.num(m.round);
    var selling = round > 0 ? Math.ceil(total / round - 1e-9) * round : total;
    var area = TK.num(d.project.area);
    return { staffCost, staffHours, byQuote, lineQuoteCat, lineQuoteIds: Object.keys(lineQ), selfCat, quoteCost, lines, bom, bomOff, byCat, boqCat, byTrade, hours, costDirect, costMarkup, costByType, labor, subs, matRaw, matBuy, rounding: matBuy - matRaw, direct, cont, oh, profit, tax, total, selling, perSF: area > 0 ? selling / area : 0, margin: selling > 0 ? (selling - direct - tax) / selling : 0 };
  }
  TK.views.estimates = function(root, params) {
    if (params && params[0] === "new") {
      var first = blank();
      (TK.dbDefaults ? TK.dbDefaults(first) : Promise.resolve(first)).then(create);
      return;
    }
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Estimating" }), h("p", { className: "tk-sub", text: "Build an estimate step by step: quantities (BOQ), the material list (BOM) it creates, prices, markups and a proposal you can print." })]), h("div", { className: "tk-actions" }, [TK.btn("+ New estimate", function() {
      var nd = blank();
      (TK.dbDefaults ? TK.dbDefaults(nd) : Promise.resolve(nd)).then(create);
    }, "btn btn-primary btn-sm"), TK.btn("Open the sample", function() {
      create(sample());
    })])]));
    var listEl = h("div", { className: "tk-list" }, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(listEl);
    root.appendChild(h("div", { className: "tk-tip" }, [h("strong", { text: "New to estimating? " }), h("span", { text: "Open the sample first. It's a small backyard studio with every step filled in, so you can see how quantities turn into a price." })]));
    TK.list("estimate").then(function(res) {
      TK.clear(listEl);
      if (!res.docs.length) {
        listEl.appendChild(h("p", { className: "tk-empty", text: "No estimates yet. Start a new one or open the sample." }));
        return;
      }
      res.docs.forEach(function(doc) {
        var tEl = h("strong", { user: true, text: doc.title || T("Untitled") });
        listEl.appendChild(h("div", { className: "tk-row-link" }, [h("a", { href: "#estimate/" + doc.id, style: "flex:1;text-decoration:none;color:inherit" }, [tEl, (function() {
          var st = doc.gate || "draft", gg = GATE[st] || GATE.draft;
          return h("span", { className: "tk-gate-chip " + gg[1], style: "margin-left:8px", text: T(gg[0]) });
        })(), h("div", { className: "small muted" }, [T("Updated") + " " + new Date(doc.updatedAt).toLocaleString(), doc.shared ? h("span", { className: "tk-tag", style: "margin-left:6px" }, ["👥 " + T("Shared by") + " ", h("span", { "data-no-translate": "", text: doc.shared.owner }), doc.shared.paused ? " · " + T("paused") : ""]) : doc.members ? h("span", { className: "tk-tag", style: "margin-left:6px", text: "👥 " + doc.members }) : null])]), h("div", { className: "tk-actions" }, [doc.shared ? null : TK.renameBtn(tEl, function() {
          return doc.title || "";
        }, function(v) {
          doc.title = v;
          tEl.textContent = v;
          TK.renameDoc("estimate", doc.id, v);
        }), TK.btn("Copy", function() {
          TK.load("estimate", doc.id).then(function(r) {
            var copy = JSON.parse(JSON.stringify(r.doc.data));
            copy.project.name += " (copy)";
            delete copy.gate;
            create(copy);
          });
        }), doc.shared ? null : h("button", { type: "button", className: "tk-x", "aria-label": "Delete", text: "×", onclick: function() {
          if (!TK.confirmDelete(doc.title || T("this estimate"))) return;
          if (TK.takeoff && TK.takeoff.forget) TK.takeoff.forget(doc.id);
          TK.remove("estimate", doc.id).then(function() {
            TK.go("#estimates");
          });
        } })])]));
      });
    }, function(err) {
      TK.clear(listEl).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  function create(data) {
    var id = TK.uid();
    TK.save("estimate", id, data.project.name, data);
    TK.flush().then(function() {
      TK.go("#estimate/" + id + "/takeoff");
    });
  }
  TK.views.estimate = function(root, params) {
    var id = params[0], step = params[1] || "takeoff";
    if (params[2] && step === "bom") bomTab = params[2];
    if (step === "prices") {
      step = "bom";
      bomTab = "prices";
    }
    root.appendChild(h("p", { className: "muted", text: "Loading…" }));
    TK.load("estimate", id).then(function(res) {
      TK.clear(root);
      var d = res.doc.data;
      var cs = TK.collab("estimate", id, res.doc, d), ro = cs.readOnly || !!d.locked && step !== "schedule";
      TK.estimateRO = cs.readOnly;
      TK.estimateIsOwner = cs.role === "owner";
      function changed() {
        if (ro) return;
        TK.save("estimate", id, d.project.name, d);
      }
      upgrade(d);
      if (TK.takeoffSync) TK.takeoffSync(d);
      var sp = TK.sharePanel("estimate", id, d.project.name, cs.share);
      root.classList.toggle("tk-readonly", ro);
      var MENU = [["hub", "All functions"], ["takeoff", "Plans & takeoff"], ["boq", "BOQ"], ["subquotes", "Subcontractor Quotes"], ["bom", "BOM"], ["costing", "Costing, Markup & Proposal"], ["schedule", "Scheduling"], ["preview", "Preview"]];
      var COST = ["costing", "quotes", "summary", "proposal"];
      var curKey = COST.indexOf(step) !== -1 ? "costing" : step;
      var pick = h("select", { className: "tk-est-pick", "aria-label": T("Step") }, MENU.map(function(m) {
        return h("option", { value: m[0], selected: m[0] === curKey ? "selected" : null, text: T(m[1]) });
      }));
      if (!MENU.some(function(m) {
        return m[0] === curKey;
      })) pick.insertBefore(h("option", { value: "", selected: "selected", disabled: "disabled", text: "—" }), pick.firstChild);
      pick.addEventListener("change", function() {
        if (pick.value) TK.go("#estimate/" + id + "/" + pick.value);
      });
      var bar = h("div", { className: "tk-est-stagebar" });
      var estName = h("span", { user: true, "data-est-name": "", text: d.project.name || T("Untitled") });
      var head = h("div", { className: "tk-head" }, [h("div", {}, [h("div", { className: "tk-est-titlerow" }, [h("a", { className: "tk-back", href: "#estimates", text: "← All estimates" }), h("h1", { className: "tk-title" }, [estName, ro ? null : TK.renameBtn(estName, function() {
        return d.project.name || "";
      }, function(v) {
        d.project.name = v;
        estName.textContent = v;
        changed();
        refresh();
      }), d.exported ? h("a", { className: "tk-gate-chip is-ok", href: "#project/" + d.exported.projectId, title: T("Exported to Projects on") + " " + new Date(d.exported.at).toLocaleDateString(), text: T("In Projects") }) : null]), pick, detailsBalloon(d, function() {
        on();
      }, id, ro)]), cs.share.lastBy ? h("p", { className: "small muted", style: "margin:2px 0 0" }, [T("Last saved by") + " ", h("span", { "data-no-translate": "", text: cs.share.lastBy })]) : null]), h("div", { className: "tk-actions" }, [sp.button])]);
      root.appendChild(head);
      root.appendChild(sp.panel);
      if (cs.readOnly) root.appendChild(TK.readOnlyBanner(cs.share));
      if (d.locked) root.appendChild(h("p", { className: "tk-ro-banner" }, [h("strong", { text: "🔒 " + T("Baseline locked") }), " · " + T("handed over on") + " " + new Date(d.locked.at).toLocaleDateString() + ". " + T("This estimate is now the job's baseline; only the master schedule keeps changing. Changes to the work go through change orders in the project."), d.gate && d.gate.handover ? h("a", { href: "#project/" + d.gate.handover.projectId + "/budget", style: "margin-left:6px", text: T("Open the project") + " →" }) : null]));
      if (curKey === "costing") {
        bar.appendChild(h("nav", { className: "tk-tabs2 tk-est-subtabs", "aria-label": T("Costing, Markup & Proposal") }, STAGES[2][2].concat(STAGES[3][2]).filter(function(t) {
          return t[0] !== "review";
        }).map(function(t) {
          return h("a", { href: "#estimate/" + id + "/" + t[0], "aria-current": t[0] === step ? "page" : null, text: T(t[1]) });
        })));
      }
      if (bar.firstChild) root.appendChild(bar);
      var body = h("div", { className: "tk-est" });
      root.appendChild(body);
      var refreshers = [];
      var tv = {}, totals = h("div", { className: "est-totals", role: "status" }, [["direct", "Direct cost"], ["markup", "Markup and contingency"], ["total", "Bid total"]].map(function(k) {
        return tv[k[0]] = h("strong", {}), h("span", { className: "est-tot" + (k[0] === "total" ? " is-total" : "") }, [h("span", { className: "est-tot-l", text: T(k[1]) }), tv[k[0]]]);
      }).concat([tv.warn = h("a", { className: "est-warn", href: "#estimate/" + id + "/boq", hidden: "hidden" })]));
      root.appendChild(totals);
      refreshers.push(function(c) {
        tv.direct.textContent = TK.money(c.direct, false);
        tv.markup.textContent = TK.money(c.cont + c.oh + c.profit + c.tax, false);
        tv.total.textContent = TK.money(c.selling, false);
        var un = Object.keys(c.lines || {}).filter(function(k) {
          return c.lines[k].missing;
        }).length;
        tv.warn.hidden = !un;
        tv.warn.textContent = "⚠ " + un + " " + T(un === 1 ? "unpriced line" : "unpriced lines") + " · " + T("left out of the total");
      });
      function summarize(c) {
        var sm = { total: Math.round(c.selling), lines: d.boq.length, measured: (d.takeoff && d.takeoff.items || []).length, step: COST_STEPS.indexOf(step) !== -1 ? "costing" : step };
        var old = d.summary || {};
        if (old.total === sm.total && old.lines === sm.lines && old.measured === sm.measured && old.step === sm.step) return false;
        sm.at = (/* @__PURE__ */ new Date()).toISOString();
        d.summary = sm;
        return true;
      }
      function refresh() {
        var c = compute(d);
        if (summarize(c) && !ro && !first) changed();
        var eh = root.querySelector("[data-est-head]");
        if (eh) eh.textContent = TK.money(c.selling, false) + " · " + d.boq.length + " " + T("BOQ lines") + (c.perSF ? " · " + TK.money(c.perSF) + "/SF" : "");
        refreshers.forEach(function(f) {
          f(c);
        });
      }
      function on() {
        if (TK.takeoffSync) TK.takeoffSync(d);
        changed();
        refresh();
      }
      var first = true;
      (STEP_VIEWS[step] || STEP_VIEWS.takeoff)(body, d, on, refreshers, function rerender() {
        TK.go("#estimate/" + id + "/" + step);
      }, id);
      refresh();
      first = false;
      if (!ro && d.summary && d.summary.at && Date.now() - Date.parse(d.summary.at) < 2e3) changed();
    }, function(err) {
      TK.clear(root).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  var priceTab = "materials";
  var boqFocus = null, boqNew = null;
  var bomTab = "list";
  var openAsm = {};
  function about(text) {
    return h("details", { className: "tk-about" }, [h("summary", { text: T("How this step works") }), h("p", { text: T(text) })]);
  }
  function filterBox(placeholder, onQuery) {
    var i = h("input", { type: "search", className: "tk-filter", placeholder: T(placeholder), "aria-label": T(placeholder) });
    i.addEventListener("input", function() {
      onQuery(i.value.trim().toLowerCase());
    });
    return i;
  }
  function barCard(title, actions, children) {
    return h("section", { className: "tk-card" }, [h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: T(title) }), h("div", { className: "tk-card-actions" }, (actions || []).filter(Boolean))])].concat((children || []).filter(Boolean)));
  }
  function detailsBalloon(d, on, id, ro) {
    var p = d.project, pop = null;
    var btn = h("button", { type: "button", className: "btn btn-secondary btn-sm tk-est-detbtn", "aria-expanded": "false", "aria-haspopup": "dialog" }, ["ⓘ " + T("Project details")]);
    var wrap = h("span", { className: "tk-est-detwrap" }, [btn]);
    function close() {
      if (!pop) return;
      pop.remove();
      pop = null;
      btn.setAttribute("aria-expanded", "false");
      document.removeEventListener("mousedown", outside, true);
      document.removeEventListener("keydown", key, true);
    }
    function outside(e) {
      if (pop && !pop.contains(e.target) && !btn.contains(e.target)) close();
    }
    function key(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        btn.focus();
      }
    }
    function open() {
      var ch = function(fn) {
        return function(v) {
          fn(v);
          on();
        };
      };
      var form = h("div", { className: "tk-form tk-form-compact" }, [TK.field("Project name", p.name, ch(function(v) {
        p.name = v;
        var n = document.querySelector("[data-est-name]");
        if (n) n.textContent = v || T("Untitled");
      }), { cls: "tk-field-2" }), TK.field("Client", p.client, ch(function(v) {
        p.client = v;
      })), TK.field("Address", p.address, ch(function(v) {
        p.address = v;
      })), TK.field("Area (SF)", p.area, ch(function(v) {
        p.area = v;
      }), { type: "number", placeholder: "Building SF" }), TK.field("Type of work", p.kind, ch(function(v) {
        p.kind = v;
      }), { options: ["New build", "Addition", "Remodel", "Repair", "Commercial interior"] }), TK.field("Estimate date", p.date, ch(function(v) {
        p.date = v;
      }), { type: "date" }), TK.field("Prepared by", p.preparedBy, ch(function(v) {
        p.preparedBy = v;
      })), TK.field("Notes", p.notes, ch(function(v) {
        p.notes = v;
      }), { rows: 2, cls: "tk-field-2", placeholder: "Scope, exclusions, assumptions…" })]);
      if (ro) form.querySelectorAll("input, select, textarea").forEach(function(x) {
        x.disabled = true;
      });
      var sheet = window.matchMedia("(max-width: 700px)").matches;
      pop = h("div", { className: "tk-pop tk-est-pop " + (sheet ? "is-sheet" : "is-below"), role: "dialog", "aria-label": T("Project details") }, [h("div", { className: "tk-pop-body" }, [h("div", { className: "tk-pop-head" }, [h("strong", { text: T("Project details") }), h("button", { type: "button", className: "tk-pop-close", "aria-label": T("Close"), text: "×", onclick: close })]), form, h("p", { className: "small muted", style: "margin:8px 0 0" }, [T("The area is used for price per square foot. Labor rates by trade are in"), " ", h("a", { href: "#estimate/" + id + "/bom/manpower", text: T("BOM → Manpower") }), "."])])]);
      wrap.appendChild(pop);
      if (!sheet && wrap.getBoundingClientRect().left + pop.offsetWidth > window.innerWidth - 12) pop.classList.add("is-end");
      btn.setAttribute("aria-expanded", "true");
      document.addEventListener("mousedown", outside, true);
      document.addEventListener("keydown", key, true);
      var f = pop.querySelector("input");
      if (f) f.focus();
    }
    btn.addEventListener("click", function() {
      if (pop) close();
      else open();
    });
    return wrap;
  }
  var COST_STEPS = ["costing", "quotes", "summary", "review", "proposal"];
  var STEP_VIEWS = { hub: function(body, d, on, refreshers, rerender, id) {
    var grid = h("div", { className: "esthub" });
    var FN = [["takeoff", "Plans & takeoff", "📐", "est", function(c) {
      var n = (d.takeoff && d.takeoff.items || []).length;
      return [n ? n + " " + T(n === 1 ? "item measured" : "items measured") : T("No plans measured yet"), n ? "" : "new"];
    }], ["boq", "BOQ", "☰", "exp", function(c) {
      var un = Object.keys(c.lines || {}).filter(function(k) {
        return c.lines[k].missing;
      }).length;
      return [d.boq.length + " " + T("lines") + (un ? " · " + un + " " + T("unpriced") : ""), un ? "warn" : ""];
    }], ["bom", "BOM", "📦", "db", function(c) {
      return [c.bom.length + " " + T("materials, built from the BOQ"), ""];
    }], ["costing", "Costing", "＄", "inv", function(c) {
      return [T("Direct cost") + " " + TK.money(c.direct, false), ""];
    }], ["subquotes", "Subcontractor Quotes", "💬", "prj", function(c) {
      var n = (d.quotes || []).length;
      return [n ? n + " " + T(n === 1 ? "quote" : "quotes") : T("No quotes yet"), n ? "" : "new"];
    }], ["summary", "Markup & summary", "∑", "est", function(c) {
      return [T("Total") + " " + TK.money(c.selling, false), ""];
    }], ["proposal", "Proposal", "📄", "inv", function(c) {
      return [T("Inclusions, exclusions and the price"), ""];
    }], ["schedule", "Scheduling", "📅", "prj", function(c) {
      return [T("Phases, crews and start dates"), ""];
    }], ["preview", "Preview", "👁", "db", function(c) {
      return [T("A print-ready view of the whole estimate"), ""];
    }]];
    var cards = [];
    FN.forEach(function(f) {
      var sub = h("span", { className: "small muted" }), tag = h("span", { className: "esthub-tag", hidden: "hidden" });
      var card = h("a", { className: "esthub-card" + (f[0] === "takeoff" ? " is-first" : ""), href: "#estimate/" + id + "/" + f[0] }, [h("span", { className: "cdash-ic cdash-" + f[3], "aria-hidden": "true", text: f[2] }), h("span", { className: "esthub-body" }, [h("strong", { text: T(f[1]) }), sub, tag]), h("span", { className: "cdash-open", text: T("Open") + " ›" })]);
      grid.appendChild(card);
      cards.push([f, sub, tag]);
    });
    refreshers.push(function(c) {
      cards.forEach(function(x) {
        var r = x[0][4](c);
        x[1].textContent = r[0];
        x[2].hidden = !r[1];
        x[2].textContent = r[1] === "warn" ? T("Check prices") : r[1] === "new" ? T("Start here") : "";
        x[2].className = "esthub-tag " + (r[1] === "warn" ? "is-warn" : "");
      });
    });
    body.appendChild(h("p", { className: "tk-sub", text: T("Every part of this estimate. Pick one to open it, or use the steps menu above.") }));
    body.appendChild(grid);
  }, project: function(body, d, on, refreshers, rerender, id) {
    var p = d.project;
    var open = true;
    try {
      open = localStorage.getItem("pv-est-proj-open") !== "0";
    } catch (e) {
      open = true;
    }
    var sumTxt = h("span", { className: "tk-pdet-sum" });
    function sum() {
      sumTxt.textContent = [p.name || T("New estimate"), p.client, TK.num(p.area) > 0 ? TK.fixed(p.area, 0) + " SF" : "", p.kind ? T(p.kind) : ""].filter(Boolean).join(" · ");
    }
    sum();
    var ch = function(fn) {
      return function(v) {
        fn(v);
        sum();
        on();
      };
    };
    var det = h("details", { className: "tk-card tk-pdet", open: open ? "open" : null }, [h("summary", { className: "tk-pdet-head" }, [h("span", { className: "tk-pdet-title", text: T("Project details") }), sumTxt, h("span", { className: "tk-pdet-toggle", "aria-hidden": "true" })]), h("div", { className: "tk-form tk-form-compact" }, [TK.field("Project name", p.name, ch(function(v) {
      p.name = v;
      document.querySelector("[data-est-name]").textContent = v;
    }), { cls: "tk-field-2" }), TK.field("Client", p.client, ch(function(v) {
      p.client = v;
    })), TK.field("Address", p.address, ch(function(v) {
      p.address = v;
    })), TK.field("Area (SF)", p.area, ch(function(v) {
      p.area = v;
    }), { type: "number", placeholder: "Building SF" }), TK.field("Type of work", p.kind, ch(function(v) {
      p.kind = v;
    }), { options: ["New build", "Addition", "Remodel", "Repair", "Commercial interior"] }), TK.field("Estimate date", p.date, ch(function(v) {
      p.date = v;
    }), { type: "date" }), TK.field("Prepared by", p.preparedBy, ch(function(v) {
      p.preparedBy = v;
    })), TK.field("Notes", p.notes, ch(function(v) {
      p.notes = v;
    }), { rows: 1, cls: "tk-field-2", placeholder: "Scope, exclusions, assumptions…" })]), h("p", { className: "tk-pdet-foot small muted" }, [T("The area is used for price per square foot. Labor rates by trade are in"), " ", h("a", { href: "#estimate/" + id + "/bom/manpower", text: T("BOM → Manpower") }), "."])]);
    det.addEventListener("toggle", function() {
      try {
        localStorage.setItem("pv-est-proj-open", det.open ? "1" : "0");
      } catch (e) {
      }
    });
    body.appendChild(det);
    if (refreshers === "details-only") return;
    if (TK.bidStage) TK.bidStage(body, d, on, id);
    body.appendChild(h("p", { className: "tk-actions" }, [h("a", { className: "btn btn-primary btn-sm", href: "#estimate/" + id + "/takeoff", text: T("Next: Quantity Takeoff") + " →" })]));
  }, takeoff: function(body, d, on, refreshers, rerender, id) {
    if (TK.takeoff) TK.takeoff.mount(body, d, on, id);
    var card = body.querySelector(".tk-to-card"), head = body.parentNode && body.parentNode.querySelector(".tk-head");
    if (card && head) {
      var row = h("div", { className: "tk-to-head" });
      var title = card.querySelector(":scope > .tk-card-title"), about2 = card.querySelector(":scope > .tk-about");
      if (title) row.appendChild(title);
      if (about2) row.appendChild(about2);
      var tr = head.querySelector(".tk-est-titlerow"), acts = head.querySelector(":scope > .tk-actions");
      var back = tr && tr.querySelector(".tk-back");
      var crumbSrc = document.querySelector("a.tk-crumb");
      if (crumbSrc) {
        row.insertBefore(h("span", { className: "tk-to-spacer" }), row.firstChild);
        row.insertBefore(h("a", { className: "tk-back tk-to-crumb", href: crumbSrc.getAttribute("href") || "#construction", text: crumbSrc.textContent }), row.firstChild);
      }
      if (back) {
        if (!crumbSrc) row.appendChild(h("span", { className: "tk-to-spacer" }));
        row.appendChild(back);
      }
      card.insertBefore(row, card.firstChild);
      var row2 = h("div", { className: "tk-to-head2" });
      if (tr) row2.appendChild(tr);
      if (acts) tr ? tr.appendChild(acts) : row2.appendChild(acts);
      if (tr || acts) card.insertBefore(row2, row.nextSibling);
      head.hidden = true;
      if (TK.takeoffFit) setTimeout(TK.takeoffFit, 0);
    }
  }, costing: function(body, d, on, refreshers, rerender, id) {
    TK.costingStep(body, d, on, refreshers, rerender, id, { CATS });
  }, quotes: function(body, d, on, refreshers, rerender, id) {
    TK.quotesStep(body, d, on, refreshers, rerender, id, { CATS });
  }, review: function(body, d, on, refreshers, rerender, id) {
    TK.reviewStep(body, d, on, refreshers, rerender, id);
  }, handover: function(body, d, on, refreshers, rerender, id) {
    TK.handoverStep(body, d, on, refreshers, rerender, id, { CATS });
  }, boq: function(body, d, on, refreshers, rerender, estId) {
    var asmOpts = d.assemblies.map(function(a) {
      return [a.id, a.name + " (" + a.unit + ")"];
    });
    var tbody = h("tbody");
    var table = h("table", { className: "tk-table tk-boq" }, [h("thead", {}, [h("tr", {}, [h("th", { text: "Item" }), h("th", { className: "tk-r", text: "Qty" }), h("th", { text: "Unit" }), h("th", { className: "tk-r", text: "Unit cost · hours" }), h("th", { text: "Note" }), h("th", { text: "Done by" }), h("th", { className: "tk-r", text: "Line total" }), h("th")])]), tbody]);
    var boqMq = window.matchMedia ? window.matchMedia("(max-width: 700px)") : { matches: false };
    var sumUpd = [];
    function boqSheet(row, l, delBtn, fromPlan, grLocked) {
      var dlg = h("dialog", { className: "tkx-dlg boq-dlg" }), isSub = l.type === "sub";
      function close() {
        try {
          dlg.close();
        } catch (e) {
        }
        dlg.remove();
      }
      function orig(label) {
        return Array.prototype.filter.call(row.querySelectorAll("td:not(.boq-sum):not(.boq-acts) input, td:not(.boq-sum):not(.boq-acts) select"), function(x) {
          return x.getAttribute("aria-label") === label;
        })[0] || null;
      }
      var title = row.querySelector(".boq-sn"), totEl = h("b", { className: "boq-dlg-tot" }), subEl = h("small", {});
      function readOnly() {
        var r = row._r || {}, q = TK.num(l.qty);
        var cost = isSub ? TK.num(l.cost) : q && r.total ? r.total / q : 0;
        return { unit: isSub ? l.unit || "" : r.unit || "", cost, hours: r.hours || 0 };
      }
      var ro = {};
      function roBox(key, label, fmt) {
        var b = h("div", { className: "tkx-dlg-ro boq-ro", title: T("Worked out for you") }, [h("b", { text: "—" })]);
        ro[key] = { box: b, fmt };
        return h("div", { className: "tkx-dlg-f" }, [h("span", { text: label }), b]);
      }
      function paint() {
        var v = readOnly();
        totEl.textContent = (row.querySelector(".boq-st") || {}).textContent || "";
        subEl.textContent = l.by === "sub" ? T("Subcontracted") : isSub ? T("In-house price") : T("Autogenerated");
        Object.keys(ro).forEach(function(k) {
          ro[k].box.firstChild.textContent = ro[k].fmt(v);
        });
      }
      function mirror(label, wide, ro2) {
        var o = orig(label);
        if (!o) return null;
        var tl = T(label), ctl;
        if (o.tagName === "SELECT") {
          ctl = h("select", { className: "tkx-dlg-in", "aria-label": tl }, Array.prototype.map.call(o.options, function(x) {
            return h("option", { value: x.value, text: x.textContent });
          }));
          ctl.value = o.value;
          ctl.addEventListener("change", function() {
            o.value = ctl.value;
            o.dispatchEvent(new Event("change", { bubbles: true }));
            close();
          });
        } else {
          ctl = h("input", { type: o.type === "number" ? "number" : "text", value: o.value, inputmode: o.getAttribute("inputmode") || null, placeholder: o.placeholder || "", "aria-label": tl, className: "tkx-dlg-in" });
          ["input", "change"].forEach(function(ev) {
            ctl.addEventListener(ev, function() {
              o.value = ctl.value;
              o.dispatchEvent(new Event(ev, { bubbles: true }));
              setTimeout(paint, 30);
            });
          });
        }
        if (o.disabled) ctl.disabled = true;
        return h("label", { className: "tkx-dlg-f" + (wide ? " is-wide" : "") }, [h("span", { text: tl }), ctl]);
      }
      var sibs = Array.prototype.filter.call(row.parentNode.querySelectorAll("tr.boq-row"), function(r) {
        return !r.hidden && !r.classList.contains("boq-folded");
      }), at = sibs.indexOf(row);
      function go(n) {
        var t = sibs[at + n];
        if (t && t._open) {
          close();
          t._open();
        }
      }
      dlg.appendChild(h("span", { className: "boq-dlg-grab", "aria-hidden": "true" }));
      dlg.appendChild(h("div", { className: "tkx-dlg-h" }, [h("b", { "data-no-translate": "", text: title && title.textContent || T("Line") }), h("button", { type: "button", className: "boq-dlg-nav", "aria-label": T("Previous line"), text: "‹", disabled: at <= 0 ? "disabled" : null, onclick: function() {
        go(-1);
      } }), h("button", { type: "button", className: "boq-dlg-nav", "aria-label": T("Next line"), text: "›", disabled: at < 0 || at >= sibs.length - 1 ? "disabled" : null, onclick: function() {
        go(1);
      } }), h("button", { type: "button", className: "tkx-dlg-x", "aria-label": T("Close"), text: "✕", onclick: close })]));
      dlg.appendChild(h("div", { className: "boq-dlg-total" }, [h("span", { text: T("Line total") }), h("div", {}, [totEl, subEl])]));
      var g = h("div", { className: "boq-dlg-grid" });
      function add(x) {
        if (x) g.appendChild(x);
      }
      if (isSub) {
        var od = orig("Description");
        if (od && !od.disabled) add(mirror("Description", true));
        if (!l.gr) add(mirror("Category", true));
      } else add(mirror("Assembly", true));
      add(mirror("Quantity"));
      if (isSub) add(mirror("Unit"));
      else add(roBox("unit", T("Unit"), function(v) {
        return v.unit || "—";
      }));
      if (isSub) add(mirror("Unit cost"));
      else add(roBox("cost", T("Unit cost"), function(v) {
        return v.cost ? TK.money(v.cost) : "—";
      }));
      add(roBox("hours", T("Hours"), function(v) {
        return v.hours ? TK.fixed(v.hours, 1) : "—";
      }));
      var by = orig("Done by");
      if (by) {
        var seg = h("div", { className: "boq-seg", role: "group", "aria-label": T("Done by") });
        Array.prototype.forEach.call(by.options, function(x) {
          seg.appendChild(h("button", { type: "button", className: x.value === by.value ? "is-on" : "", text: x.value === "sub" ? T("Subcontract") : T("In-house"), title: x.textContent, onclick: function() {
            if (x.value === by.value) return;
            by.value = x.value;
            by.dispatchEvent(new Event("change", { bubbles: true }));
            close();
          } }));
        });
        var bf = h("div", { className: "tkx-dlg-f" }, [h("span", { text: T("Done by") }), seg]);
        bf.style.gridColumn = "span 2";
        add(bf);
      }
      if (!isSub) add(mirror("Note", true));
      if (by && l.by === "sub") add(mirror("Quote", true));
      dlg.appendChild(g);
      if (fromPlan) dlg.appendChild(h("p", { className: "tkx-dlg-note", text: T("Measured on the plan. Change the quantity or remove it in Plans & takeoff.") }));
      else if (grLocked) dlg.appendChild(h("p", { className: "tkx-dlg-note", text: T("A standard general requirement in every BOQ. Price it or subcontract it.") }));
      dlg.appendChild(h("div", { className: "tkx-dlg-acts" }, [delBtn && delBtn.tagName === "BUTTON" ? h("button", { type: "button", className: "btn tkx-dlg-del", text: T("Remove line"), onclick: function() {
        close();
        delBtn.click();
      } }) : null, h("button", { type: "button", className: "btn btn-primary tkx-dlg-done", text: T("Done"), onclick: close })]));
      paint();
      dlg.addEventListener("click", function(e) {
        if (e.target === dlg) close();
      });
      dlg.addEventListener("cancel", function(e) {
        e.preventDefault();
        close();
      });
      document.body.appendChild(dlg);
      dlg.showModal();
    }
    function catOf(l) {
      if (l.type === "sub") return l.cat || "General";
      var a = d.assemblies.filter(function(x) {
        return x.id === l.asm;
      })[0];
      return a ? a.cat : "General";
    }
    function asmName(l) {
      var a = d.assemblies.filter(function(x) {
        return x.id === l.asm;
      })[0];
      return a ? a.name : "";
    }
    var groups = {};
    d.boq.forEach(function(l) {
      (groups[catOf(l)] || (groups[catOf(l)] = [])).push(l);
    });
    var totals = {}, groupRows = [];
    function insertInFocus(line) {
      var last = -1;
      if (boqFocus) d.boq.forEach(function(x, i) {
        if (catOf(x) === boqFocus) last = i;
      });
      if (last === -1) d.boq.push(line);
      else d.boq.splice(last + 1, 0, line);
      boqNew = line.id;
      on();
      rerender();
    }
    var addLine = function() {
      var a = boqFocus && d.assemblies.filter(function(x) {
        return x.cat === boqFocus;
      })[0] || null;
      if (boqFocus && !a) {
        insertInFocus({ id: TK.uid(), type: "sub", cat: boqFocus, desc: "", qty: 1, unit: "EA", cost: 0 });
        return;
      }
      insertInFocus({ id: TK.uid(), type: "asm", asm: (a || d.assemblies[0] || {}).id, qty: 0, note: "" });
    };
    var addGen = function() {
      boqFocus = "General";
      insertInFocus({ id: TK.uid(), type: "sub", cat: "General", gr: "custom", desc: "", qty: 1, unit: "LS", cost: 0 });
    };
    function doneBy(l) {
      var qs = d.quotes = d.quotes || [], kids = [];
      kids.push(TK.cell(l.by === "sub" ? "sub" : "", function(v) {
        l.by = v;
        if (!v) l.quote = "";
        on();
        rerender();
      }, { options: [["", T(l.type === "sub" ? "In-house price" : "Autogenerated")], ["sub", T("Subcontracted")]], label: "Done by" }));
      if (l.by === "sub") {
        var opts = [["", T("Choose a quote…")]].concat(qs.map(function(q) {
          return [q.id, (q.vendor || T("Quote")) + " · " + TK.money(TK.num(q.amount), false)];
        })).concat([["__new", "+ " + T("New quote")]]);
        kids.push(TK.cell(l.quote || "", function(v) {
          if (v === "__new") {
            var q = TK.estimateNewQuote(catOf(l));
            qs.push(q);
            l.quote = q.id;
          } else l.quote = v;
          on();
          rerender();
        }, { options: opts, label: "Quote" }));
      }
      return h("td", { className: "boq-by" }, kids);
    }
    var addSub = function() {
      insertInFocus({ id: TK.uid(), type: "sub", cat: boqFocus || "General", desc: "", qty: 1, unit: "LS", cost: 0 });
    };
    function move(l, dir) {
      var c = catOf(l), i = d.boq.indexOf(l), j = i + dir;
      while (j >= 0 && j < d.boq.length && catOf(d.boq[j]) !== c) j += dir;
      if (j < 0 || j >= d.boq.length) return;
      d.boq[i] = d.boq[j];
      d.boq[j] = l;
      boqNew = l.id;
      on();
      rerender();
    }
    var foldKey = "pv-boq-fold-" + estId, fold = {};
    try {
      fold = JSON.parse(localStorage.getItem(foldKey) || "{}") || {};
    } catch (e) {
      fold = {};
    }
    function saveFold() {
      try {
        localStorage.setItem(foldKey, JSON.stringify(fold));
      } catch (e) {
      }
    }
    if (boqNew) d.boq.forEach(function(x) {
      if (x.id === boqNew) delete fold[catOf(x)];
    });
    function applyFold(g) {
      var f = !!fold[g.cat];
      g.row.classList.toggle("is-folded", f);
      g.row.setAttribute("aria-expanded", String(!f));
      g.chev.textContent = f ? "▸" : "▾";
      g.rows.forEach(function(r) {
        r.classList.toggle("boq-folded", f);
      });
    }
    function toggleFold(g) {
      if (fold[g.cat]) delete fold[g.cat];
      else fold[g.cat] = 1;
      saveFold();
      applyFold(g);
      foldAllLbl();
    }
    function focusCat(c) {
      if (boqFocus === c) return;
      boqFocus = c;
      tbody.querySelectorAll("tr[data-cat]").forEach(function(r) {
        r.classList.toggle("is-focus", r.getAttribute("data-cat") === c);
      });
      focusLbl();
    }
    CATS.concat(Object.keys(groups).filter(function(c) {
      return CATS.indexOf(c) < 0;
    })).forEach(function(c) {
      if (!groups[c]) return;
      var sub = h("td", { className: "tk-r" });
      var chev = h("span", { className: "boq-chev", "aria-hidden": "true", text: "▾" });
      var gRow = h("tr", { className: "tk-group boq-grp" + (boqFocus === c ? " is-focus" : ""), "data-cat": c, role: "button", tabindex: "0", "aria-expanded": "true", title: T("Click to hide or show this category and to add rows to it"), onclick: function() {
        focusCat(c);
        toggleFold(g);
      }, onkeydown: function(e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          focusCat(c);
          toggleFold(g);
        }
      } }, [h("td", { colspan: "6" }, [chev, " " + (c === "General" ? T("General requirements") : T(c)) + " (" + groups[c].length + ")"]), sub, h("td")]);
      var g = { row: gRow, rows: [], ids: groups[c].map(function(l) {
        return l.id;
      }), sub, cat: c, chev };
      groupRows.push(g);
      tbody.appendChild(gRow);
      groups[c].forEach(function(l, li) {
        var totalCell = h("td", { className: "tk-r tk-strong" });
        var mover = h("span", { className: "boq-move" }, [h("button", { type: "button", className: "boq-mv", "aria-label": T("Move up"), title: T("Move up"), text: "↑", disabled: li === 0 ? "disabled" : null, onclick: function(e) {
          e.stopPropagation();
          move(l, -1);
        } }), h("button", { type: "button", className: "boq-mv", "aria-label": T("Move down"), title: T("Move down"), text: "↓", disabled: li === groups[c].length - 1 ? "disabled" : null, onclick: function(e) {
          e.stopPropagation();
          move(l, 1);
        } })]);
        totals[l.id] = totalCell;
        var fromPlan = !!l.takeoff;
        var isGr = !!l.gr, grLocked = isGr && l.gr !== "custom";
        var del = fromPlan ? h("a", { className: "tk-tag tk-tag-link", href: "#estimate/" + estId + "/takeoff", title: T("Measured on the plan. Remove it in Plans & takeoff."), text: "📐 " + T("Takeoff") }) : grLocked ? h("span", { className: "tk-tag", title: T("A standard general requirement in every BOQ. Price it or subcontract it."), text: T("Standard") }) : h("button", { type: "button", className: "tk-x", "aria-label": T("Remove line"), title: T("Remove line"), text: "×", onclick: function() {
          d.boq.splice(d.boq.indexOf(l), 1);
          on();
          rerender();
        } });
        var qtyCell = function() {
          var c2 = TK.cell(l.qty, function(v) {
            l.qty = v;
            on();
          }, { type: "number", label: "Quantity" });
          if (fromPlan) {
            c2.disabled = true;
            c2.title = T("Measured on the plan in Plans & takeoff");
          }
          return c2;
        };
        var row;
        if (l.type === "sub") {
          row = h("tr", {}, [h("td", {}, [h("div", { className: "tk-cellrow" }, [isGr ? h("span", { className: "tk-tag", text: T("General requirements") }) : TK.cell(l.cat, function(v) {
            l.cat = v;
            l.autoCat = false;
            on();
            rerender();
          }, { options: CATS.map(function(x) {
            return [x, T(x)];
          }), label: "Category" }), (function() {
            var c2 = TK.cell(l.desc, function(v) {
              l.desc = v;
              on();
            }, { label: "Description", placeholder: "Description" });
            if (fromPlan) {
              c2.disabled = true;
              c2.title = T("Rename it in Step 1");
            }
            if (grLocked) c2.disabled = true;
            return c2;
          })()])]), h("td", { className: "tk-r" }, [qtyCell()]), h("td", {}, [(function() {
            var c2 = TK.cell(l.unit, function(v) {
              l.unit = v;
              on();
            }, { label: "Unit" });
            c2.classList.add("tk-unit");
            if (fromPlan) c2.disabled = true;
            return c2;
          })()]), h("td", { className: "tk-r" }, [h("span", { className: "tk-cell-lbl", text: T("Unit cost") }), TK.cell(l.cost, function(v) {
            l.cost = v;
            on();
          }, { type: "number", label: "Unit cost" })]), fromPlan ? h("td", {}, [TK.cell("", function(v) {
            if (!v) return;
            var it = TK.takeoffItem && TK.takeoffItem(d, l);
            if (it) it.asm = v;
            on();
            rerender();
          }, { options: [["", T("Add an assembly, or type a cost →")]].concat(asmOpts), label: "Assembly" })]) : h("td", { className: "tk-muted", text: isGr ? "General requirement" : "Subcontract / allowance" }), doneBy(l), totalCell, h("td", { className: "boq-acts" }, [mover, del])]);
          row.setAttribute("data-q", (T(l.cat || "") + " " + (l.desc || "") + " " + T("Subcontracted")).toLowerCase());
        } else {
          var unitCell = h("td", { className: "tk-muted" });
          var hrsCell = h("td", { className: "tk-r tk-muted" });
          row = h("tr", { "data-asm-row": l.id }, [h("td", {}, [TK.cell(l.asm, function(v) {
            l.asm = v;
            var it = TK.takeoffItem && TK.takeoffItem(d, l);
            if (it) it.asm = v;
            on();
            rerender();
          }, { options: asmOpts, label: "Assembly" })]), h("td", { className: "tk-r" }, [qtyCell()]), unitCell, hrsCell, h("td", {}, [TK.cell(l.note, function(v) {
            l.note = v;
            on();
          }, { label: "Note", placeholder: "Where / how measured" })]), doneBy(l), totalCell, h("td", { className: "boq-acts" }, [mover, del])]);
          row.setAttribute("data-q", (asmName(l) + " " + T(catOf(l)) + " " + (l.note || "")).toLowerCase());
          refreshers.push(function(c2) {
            var r = c2.lines[l.id] || {};
            unitCell.textContent = r.unit || "—";
            hrsCell.textContent = r.hours ? TK.fixed(r.hours, 1) + " " + T("hrs") + " · " + TK.money(r.mat) + " " + T("mat.") : "";
          });
        }
        (function() {
          var sN = h("b", { className: "boq-sn" }), sM = h("div", { className: "boq-chips" }), sT = h("span", { className: "boq-st" });
          row.appendChild(h("td", { className: "boq-sum", colspan: "9", role: "button", tabindex: "0" }, [h("div", { className: "boq-sl" }, [h("div", { className: "boq-top" }, [sN, sT, h("span", { className: "boq-sc", "aria-hidden": "true", text: "›" })]), sM])]));
          row.classList.add("boq-row");
          sumUpd.push(function(cc) {
            var r = cc && cc.lines && cc.lines[l.id] || {};
            row._r = r;
            sN.textContent = l.type === "sub" ? l.desc || T(l.cat || "General") : asmName(l) || T("Choose an assembly");
            var q = TK.num(l.qty), un = l.type === "sub" ? l.unit || "" : r.unit || "";
            var chips = [[T("Qty"), q ? TK.fixed(q, q % 1 ? 1 : 0) + " " + un : "—"]];
            if (l.type === "sub" && TK.num(l.cost)) chips.push([T("Unit cost"), TK.money(TK.num(l.cost))]);
            else {
              if (r.hours) chips.push([T("Hours"), TK.fixed(r.hours, 1)]);
              if (r.mat) chips.push([T("Materials"), TK.money(r.mat)]);
            }
            if (l.by === "sub") chips.push([T("Done by"), T("Subcontracted")]);
            TK.clear(sM);
            chips.forEach(function(x) {
              sM.appendChild(h("span", { className: "boq-chip" }, [h("small", { text: x[0] }), h("b", { text: x[1] })]));
            });
            if (l.note) sM.appendChild(h("span", { className: "boq-note", text: l.note }));
            if (fromPlan) sM.appendChild(h("span", { className: "boq-chip is-plan" }, [h("small", { text: "📐" }), h("b", { text: T("Takeoff") })]));
            sT.textContent = totalCell.textContent;
            sT.classList.toggle("is-sub", !!(r.bySub || r.lineSub || r.noQuote));
          });
          row._open = function() {
            boqSheet(row, l, del, fromPlan, grLocked);
          };
          row.addEventListener("click", function(e) {
            if (boqMq.matches && e.target.closest(".boq-sum")) boqSheet(row, l, del, fromPlan, grLocked);
          });
          row.addEventListener("keydown", function(e) {
            if ((e.key === "Enter" || e.key === " ") && boqMq.matches && e.target.classList.contains("boq-sum")) {
              e.preventDefault();
              boqSheet(row, l, del, fromPlan, grLocked);
            }
          });
        })();
        row.setAttribute("data-cat", c);
        row.classList.toggle("is-focus", boqFocus === c);
        row.addEventListener("focusin", function() {
          focusCat(c);
        });
        row.addEventListener("click", function() {
          focusCat(c);
        });
        if (boqNew === l.id) {
          row.classList.add("is-new");
          setTimeout(function() {
            var f = row.querySelector("select, input:not([disabled])");
            if (f) {
              f.focus();
              row.scrollIntoView({ block: "nearest" });
            }
            boqNew = null;
          }, 0);
        }
        g.rows.push(row);
        tbody.appendChild(row);
      });
      applyFold(g);
    });
    if (!d.boq.length) tbody.appendChild(h("tr", {}, [h("td", { colspan: "8", className: "tk-empty", text: "No lines yet. Measure on your plans in Plans & takeoff (each takeoff item adds its own line here), or add an assembly or a subcontract / allowance below." })]));
    var foot = h("td", { className: "tk-r" });
    table.appendChild(h("tfoot", {}, [h("tr", {}, [h("td", { colspan: "6", text: "Direct cost (materials at exact quantities, labor and subcontracts)" }), foot, h("td")])]));
    var headTotal = h("strong", { className: "tk-bar-total" });
    refreshers.push(function(c) {
      Object.keys(totals).forEach(function(k) {
        var li = c.lines[k], cell = totals[k];
        cell.classList.toggle("boq-bysub", !!(li && li.bySub));
        cell.classList.toggle("boq-needq", !!(li && li.noQuote));
        cell.title = li && li.noQuote ? T("Subcontracted, but no quote is linked yet. Nothing is priced for it.") : li && li.bySub ? T("Done by the subcontractor: in-house it would cost") + " " + TK.money(li.self) : "";
        cell.textContent = !li ? "" : li.noQuote ? T("Quote needed") : li.lineSub ? T("In quote") + (li.quote && li.quote.vendor ? ": " + li.quote.vendor : "") : li.bySub ? T("By sub") : TK.money(li.total);
      });
      groupRows.forEach(function(g) {
        var q = c.byQuote && c.byQuote[g.cat];
        var own = g.ids.reduce(function(s, id) {
          return s + (c.lines[id] ? c.lines[id].total : 0);
        }, 0);
        var lqa = c.lineQuoteCat && c.lineQuoteCat[g.cat] || 0;
        g.sub.textContent = q ? TK.money(own + lqa + TK.num(q.amount)) : TK.money(own + lqa);
        g.sub.title = q ? T("Includes the quote from") + " " + (q.vendor || T("a subcontractor")) + " (" + TK.money(TK.num(q.amount)) + ")" : "";
        var lbl = g.row.querySelector(".boq-subtag");
        if (q && !lbl) g.row.cells[0].appendChild(h("a", { className: "tk-tag boq-subtag", href: "#estimate/" + estId + "/quotes", text: (q.kind === "material" ? T("Materials by") : T("By subcontractor:")) + " " + (q.vendor || T("quote")) }));
        if (!q && lbl) lbl.remove();
      });
      foot.textContent = TK.money(c.matRaw + c.labor + c.subs);
      headTotal.textContent = T("Direct cost") + " " + TK.money(c.matRaw + c.labor + c.subs);
    });
    refreshers.push(function(c) {
      sumUpd.forEach(function(f) {
        f(c);
      });
    });
    var search = d.boq.length > 6 ? filterBox("Find a line", function(q) {
      groupRows.forEach(function(g) {
        var any = false;
        g.rows.forEach(function(r) {
          var hit = !q || r.getAttribute("data-q").indexOf(q) !== -1;
          r.hidden = !hit;
          any = any || hit;
        });
        g.row.hidden = !any;
      });
    }) : null;
    var focusTag = h("span", { className: "boq-focus small" });
    function focusLbl() {
      focusTag.textContent = boqFocus ? T("Adding to:") + " " + T(boqFocus) : T("Click a category to hide or show it, or to add rows to it");
      focusTag.classList.toggle("is-on", !!boqFocus);
    }
    var foldAll = TK.btn("Hide all categories", function() {
      var anyOpen = groupRows.some(function(g) {
        return !fold[g.cat];
      });
      groupRows.forEach(function(g) {
        if (anyOpen) fold[g.cat] = 1;
        else delete fold[g.cat];
        applyFold(g);
      });
      saveFold();
      foldAllLbl();
    }, "btn btn-sm");
    function foldAllLbl() {
      var anyOpen = groupRows.some(function(g) {
        return !fold[g.cat];
      });
      foldAll.textContent = T(anyOpen ? "Hide all categories" : "Show all categories");
    }
    foldAllLbl();
    focusLbl();
    if (boqFocus && !groups[boqFocus]) {
      boqFocus = null;
      focusLbl();
    }
    body.appendChild(barCard("BOQ (Bill of Quantities)", [search, headTotal, focusTag, foldAll, TK.btn("+ Add row", addLine, "btn btn-primary btn-sm"), TK.btn("+ Subcontract or allowance", addSub), TK.btn("+ General requirement", addGen)], [about("Everything you measure in Plans & takeoff appears here by itself, with its quantity kept up to date (📐 marks those lines). To add a row by hand, click a category (like Framing), then press + Add row: the new row goes at the end of that category. For a row with an assembly (like a wall or a slab) enter only the quantity; the BOM step works out every material and the labor. Use ↑ ↓ to reorder rows within their category."), h("div", { className: "tk-scroll" }, [table]), d.boq.length > 8 ? h("div", { className: "tk-add-row" }, [TK.btn("+ Add row", addLine), TK.btn("+ Subcontract or allowance", addSub)]) : null]));
    body.lastChild.classList.add("tk-boq-card");
  }, subquotes: function(body, d, on, refreshers, rerender, id) {
    var qs = d.quotes = d.quotes || [], c = compute(d);
    function lineName(l) {
      var a = l.type === "sub" ? null : d.assemblies.filter(function(x) {
        return x.id === l.asm;
      })[0];
      return l.type === "sub" ? l.desc || T("(no description)") : a ? a.name : T("(deleted assembly)");
    }
    function lineCat(l) {
      var a = l.type === "sub" ? null : d.assemblies.filter(function(x) {
        return x.id === l.asm;
      })[0];
      return l.type === "sub" ? l.cat || "General" : a ? a.cat : "General";
    }
    var subLines = d.boq.filter(function(l) {
      return l.by === "sub";
    });
    var open = subLines.filter(function(l) {
      return !(c.lines[l.id] && c.lines[l.id].quote);
    });
    var used = qs.reduce(function(s2, q) {
      return s2 + (subLines.some(function(l) {
        return l.quote === q.id;
      }) ? TK.num(q.amount) : 0);
    }, 0);
    var addBtn = TK.btn("+ " + T("Add a quote"), function() {
      qs.push(newQuote("General"));
      on();
      rerender();
    }, "btn btn-primary btn-sm");
    body.appendChild(barCard("Subcontractor Quotes", [addBtn, h("a", { className: "btn btn-sm", href: "#estimate/" + id + "/quotes", text: T("Compare bids by trade") + " →" })], [about("Log each subcontractor's quote here and tick the BOQ lines it covers. Those lines are then done by the subcontractor: their own materials and labor come out of the BOM and Manpower, and the quote's amount goes into the price once. You can also set a line to Subcontracted straight from the BOQ."), h("div", { className: "tk-stats" }, [TK.stat("Quotes", String(qs.length), ""), TK.stat("Subcontracted lines", String(subLines.length), open.length ? open.length + " " + T("still need a quote") : T("all have a quote"), open.length ? "tk-stat-bad" : ""), TK.stat("Quotes in the price", TK.money(used, false), T("replacing our own cost for those lines"))]), open.length ? h("p", { className: "tk-tip tk-late-text" }, [h("strong", { text: T("No quote yet:") + " " }), open.map(lineName).join(", ") + ". " + T("They are not priced until a quote is linked.")]) : null, qs.length ? null : h("p", { className: "tk-empty", text: T('No quotes yet. Press "Add a quote", then tick the BOQ lines it covers.') })]));
    qs.forEach(function(q) {
      function f(key, opts) {
        var el = TK.cell(q[key] || "", function(v) {
          q[key] = v;
          on();
        }, opts);
        if (opts && opts.redraw) el.addEventListener("change", rerender);
        if (key === "vendor") el.setAttribute("list", "db-vendors");
        return el;
      }
      var mine = d.boq.filter(function(l) {
        return l.by === "sub" && l.quote === q.id;
      });
      var own = mine.reduce(function(s2, l) {
        var li = c.lines[l.id];
        return s2 + (li ? li.self : 0);
      }, 0), amt = TK.num(q.amount);
      var diff = own > 0 && amt > 0 ? amt - own : null;
      var pick = h("details", { className: "sq-pick" }, [h("summary", { text: T("Lines covered") + " (" + mine.length + ")" }), h("div", { className: "sq-lines" }, d.boq.map(function(l) {
        var other = l.by === "sub" && l.quote && l.quote !== q.id;
        var cb = h("input", { type: "checkbox", checked: l.by === "sub" && l.quote === q.id, disabled: other ? "disabled" : null });
        cb.addEventListener("change", function() {
          if (cb.checked) {
            l.by = "sub";
            l.quote = q.id;
          } else {
            l.by = "";
            l.quote = "";
          }
          on();
          rerender();
        });
        return h("label", { className: "sq-line" + (other ? " is-other" : ""), title: other ? T("Covered by another quote") : "" }, [cb, h("span", { text: T(lineCat(l) === "General" ? "General requirements" : lineCat(l)) + " · " + lineName(l) + (l.takeoff ? "" : "") })]);
      }))]);
      body.appendChild(barCard(q.vendor || T("New quote"), [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove quote"), title: T("Remove quote"), text: "×", onclick: function() {
        d.boq.forEach(function(l) {
          if (l.quote === q.id) {
            l.quote = "";
          }
        });
        qs.splice(qs.indexOf(q), 1);
        on();
        rerender();
      } })], [h("div", { className: "sq-grid" }, [h("label", { className: "sq-f" }, [h("span", { className: "small", text: T("Vendor") }), f("vendor", { label: "Vendor", placeholder: "Company" })]), h("label", { className: "sq-f" }, [h("span", { className: "small", text: T("Amount") }), (function() {
        var el = f("amount", { type: "number", label: "Amount", redraw: true });
        if (q.items && q.items.length) {
          el.disabled = true;
          el.title = T("The total of the items below");
        }
        return el;
      })()]), h("label", { className: "sq-f" }, [h("span", { className: "small", text: T("Received") }), f("date", { type: "date", label: "Received" })]), h("label", { className: "sq-f" }, [h("span", { className: "small", text: T("Valid until") }), f("valid", { type: "date", label: "Valid until" })]), h("label", { className: "sq-f sq-wide" }, [h("span", { className: "small", text: T("Scope, inclusions and exclusions") }), f("excl", { label: "Notes", placeholder: T("What it includes and leaves out") })])]), pick, (function() {
        var its = q.items || [], tb = h("tbody");
        its.forEach(function(it) {
          var tot = h("td", { className: "tk-r tk-strong", text: TK.money(TK.num(it.qty) * TK.num(it.price)) });
          function ic(key, o) {
            return TK.cell(it[key], function(v) {
              it[key] = v;
              syncQuote(q);
              tot.textContent = TK.money(TK.num(it.qty) * TK.num(it.price));
              on();
            }, o);
          }
          var cd = ic("desc", { label: "Item", placeholder: "Item" }), cq = ic("qty", { type: "number", label: "Qty" }), cu = ic("unit", { label: "Unit" }), cp = ic("price", { type: "number", label: "Unit price" });
          [cq, cp].forEach(function(e) {
            e.addEventListener("change", rerender);
          });
          tb.appendChild(h("tr", {}, [h("td", {}, [cd]), h("td", { className: "tk-r" }, [cq]), h("td", {}, [cu]), h("td", { className: "tk-r" }, [cp]), tot, h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
            its.splice(its.indexOf(it), 1);
            syncQuote(q);
            on();
            rerender();
          } })])]));
        });
        return h("div", { className: "sq-items" }, [its.length ? h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Item", "Qty", "Unit", "Unit price", "Total", ""].map(function(x, i) {
          return h("th", { className: i === 1 || i === 3 || i === 4 ? "tk-r" : "", text: x ? T(x) : "" });
        }))]), tb])]) : null, TK.btn("+ " + T("Quote item"), function() {
          (q.items = q.items || []).push({ id: TK.uid(), desc: "", qty: 1, unit: "LS", price: 0 });
          if (q.items.length === 1 && TK.num(q.amount) > 0) q.items[0] = { id: TK.uid(), desc: q.scope || T("Lump sum"), qty: 1, unit: "LS", price: TK.num(q.amount) }, q.items.push({ id: TK.uid(), desc: "", qty: 1, unit: "LS", price: 0 });
          syncQuote(q);
          on();
          rerender();
        })]);
      })(), h("p", { className: "small " + (diff === null ? "muted" : diff > 0 ? "tk-late-text" : "wf-save"), text: mine.length ? T("Our own price for these lines:") + " " + TK.money(own, false) + (diff === null ? "" : " · " + T("quote is") + " " + (diff > 0 ? "+" : "−") + TK.money(Math.abs(diff), false)) : T("Tick the lines this quote covers.") })]));
    });
  }, bom: function(body, d, on, refreshers, rerender, id) {
    var TABS = [["list", "Bill of materials"], ["prices", "Material prices"], ["manpower", "Manpower"], ["assemblies", "Assemblies"]];
    if (TABS.every(function(t) {
      return t[0] !== bomTab;
    })) bomTab = "list";
    body.appendChild(h("div", { className: "tk-subtabs bom-tabs", role: "tablist" }, TABS.map(function(tb) {
      return h("button", { type: "button", role: "tab", className: "tk-subtab" + (bomTab === tb[0] ? " is-on" : ""), "aria-selected": String(bomTab === tb[0]), onclick: function() {
        bomTab = tb[0];
        rerender();
      } }, [T(tb[1])]);
    })));
    if (bomTab === "prices") {
      priceTab = "materials";
      STEP_VIEWS.prices(body, d, on, refreshers, rerender, { only: true });
      return;
    }
    if (bomTab === "assemblies") {
      priceTab = "assemblies";
      STEP_VIEWS.prices(body, d, on, refreshers, rerender, { only: true });
      return;
    }
    if (bomTab === "manpower") {
      if (TK.manpowerTab) TK.manpowerTab(body, d, on, rerender, { compute, tradeRate, id });
      return;
    }
    var c = compute(d);
    var tbody = h("tbody");
    var lastCat = null, groupRows = [], g = null;
    var adj = d.bomAdj || (d.bomAdj = {});
    function isMine(b) {
      return /^MAN-/.test(b.item.code);
    }
    var bomMq = window.matchMedia ? window.matchMedia("(max-width: 700px)") : { matches: false };
    function bomSheet(row, b, o) {
      var dlg = h("dialog", { className: "tkx-dlg boq-dlg" }), dirty = false;
      function close() {
        try {
          dlg.close();
        } catch (e) {
        }
        dlg.remove();
        if (dirty) rerender();
      }
      function mirror(orig, label, wide) {
        var ctl = h("input", { type: orig.type === "number" ? "number" : "text", value: orig.value, inputmode: orig.getAttribute("inputmode") || null, placeholder: orig.placeholder || "", "aria-label": label, className: "tkx-dlg-in" });
        ctl.addEventListener("input", function() {
          dirty = true;
          orig.value = ctl.value;
          orig.dispatchEvent(new Event("input", { bubbles: true }));
        });
        return h("label", { className: "tkx-dlg-f" + (wide ? " is-wide" : "") }, [h("span", { text: label }), ctl]);
      }
      function ro(label, text, wide) {
        return h("div", { className: "tkx-dlg-f" + (wide ? " is-wide" : "") }, [h("span", { text: label }), h("div", { className: "tkx-dlg-ro boq-ro", title: T("Worked out for you") }, [h("b", { text: text || "—" })])]);
      }
      var sibs = Array.prototype.filter.call(row.parentNode.querySelectorAll("tr.boq-row"), function(r) {
        return !r.hidden;
      }), at = sibs.indexOf(row);
      function go(n) {
        var t = sibs[at + n];
        if (t && t._open) {
          close();
          t._open();
        }
      }
      dlg.appendChild(h("span", { className: "boq-dlg-grab", "aria-hidden": "true" }));
      dlg.appendChild(h("div", { className: "tkx-dlg-h" }, [h("b", { "data-no-translate": "", text: b.item.name }), h("button", { type: "button", className: "boq-dlg-nav", "aria-label": T("Previous line"), text: "‹", disabled: at <= 0 ? "disabled" : null, onclick: function() {
        go(-1);
      } }), h("button", { type: "button", className: "boq-dlg-nav", "aria-label": T("Next line"), text: "›", disabled: at < 0 || at >= sibs.length - 1 ? "disabled" : null, onclick: function() {
        go(1);
      } }), h("button", { type: "button", className: "tkx-dlg-x", "aria-label": T("Close"), text: "✕", onclick: close })]));
      dlg.appendChild(h("div", { className: "boq-dlg-total" }, [h("span", { text: T("Cost") }), h("div", {}, [h("b", { text: TK.money(b.cost) }), h("small", { text: T("Buy") + " " + TK.fixed(b.buy, 2).replace(/\.00$/, "") + " " + (b.item.unit || "") })])]));
      var g2 = h("div", { className: "boq-dlg-grid" });
      function add(x) {
        if (x) g2.appendChild(x);
      }
      if (o.nameEl) add(mirror(o.nameEl, T("Material"), true));
      add(mirror(o.adjIn, T(o.fromBoq ? "Add or take away" : "Quantity"), false));
      add(ro(T("Need"), TK.fixed(b.need, 2).replace(/\.00$/, "")));
      add(ro(T("Buy"), TK.fixed(b.buy, 2).replace(/\.00$/, "")));
      if (o.unitEl) add(mirror(o.unitEl, T("Unit")));
      else add(ro(T("Unit"), b.item.unit));
      if (o.priceEl) add(mirror(o.priceEl, T("Unit price")));
      else add(ro(T("Unit price"), TK.money(b.item.price)));
      add(ro(T("Code"), b.item.code));
      if (b.item.supplier) add(ro(T("Supplier"), b.item.supplier, true));
      if (b.used) add(ro(T("Used for"), b.used, true));
      dlg.appendChild(g2);
      if (o.fromBoq) dlg.appendChild(h("p", { className: "tkx-dlg-note", text: T("From the BOQ:") + " " + TK.fixed(b.auto, 2) + " " + (b.item.unit || "") + ". " + T("Type + to add or − to take away.") }));
      dlg.appendChild(h("div", { className: "tkx-dlg-acts" }, [h("button", { type: "button", className: "btn tkx-dlg-del", text: o.fromBoq ? T("Leave out of the BOM") : T("Remove"), onclick: function() {
        dirty = false;
        close();
        o.rm.click();
      } }), h("button", { type: "button", className: "btn btn-primary tkx-dlg-done", text: T("Done"), onclick: close })]));
      dlg.addEventListener("click", function(e) {
        if (e.target === dlg) close();
      });
      dlg.addEventListener("cancel", function(e) {
        e.preventDefault();
        close();
      });
      document.body.appendChild(dlg);
      dlg.showModal();
    }
    c.bom.forEach(function(b) {
      if (b.item.cat !== lastCat) {
        lastCat = b.item.cat;
        g = { row: h("tr", { className: "tk-group boq-grp", style: "cursor:default" }, [h("td", { colspan: "11", text: T(lastCat) })]), rows: [] };
        groupRows.push(g);
        tbody.appendChild(g.row);
      }
      var code = b.item.code, mine = isMine(b), fromBoq = b.auto > 0;
      var used = h("td", { className: "tk-muted tk-clip", user: true, title: b.used, text: b.used });
      var adjIn = TK.cell(b.adj || "", function(v) {
        var n = TK.num(v);
        if (!n) delete adj[code];
        else adj[code] = { add: n };
        on();
      }, { type: "number", label: fromBoq ? "Add or take away" : "Quantity", placeholder: "0" });
      adjIn.addEventListener("change", rerender);
      adjIn.title = fromBoq ? T("From the BOQ:") + " " + TK.fixed(b.auto, 2) + " " + (b.item.unit || "") + ". " + T("Type + to add or − to take away.") : T("Quantity you added by hand");
      var rm = h("button", { type: "button", className: "tk-x", "aria-label": fromBoq ? T("Leave out of the BOM") : T("Remove"), title: fromBoq ? T("Leave out of the BOM") : T("Remove"), text: "×", onclick: function() {
        if (fromBoq) adj[code] = { off: true };
        else delete adj[code];
        on();
        rerender();
      } });
      function mineCell(key, type) {
        var el = TK.cell(b.item[key], function(v) {
          b.item[key] = type === "number" ? TK.num(v) : v;
          on();
        }, { type, label: key });
        el.addEventListener("change", rerender);
        return el;
      }
      var nameEl = mine ? mineCell("name") : null, unitEl = mine ? mineCell("unit") : null, priceEl = mine ? mineCell("price", "number") : null;
      var row = h("tr", { className: "boq-row" }, [h("td", { className: "tk-muted", text: b.item.code }), h("td", { user: true }, [mine ? nameEl : b.item.name]), h("td", { className: "tk-r", text: TK.fixed(b.need, 2) }), h("td", { className: "tk-r" }, [h("strong", { text: TK.fixed(b.buy, 2) })]), h("td", {}, [mine ? unitEl : b.item.unit]), h("td", { className: "tk-r" }, [mine ? priceEl : TK.money(b.item.price)]), h("td", { className: "tk-r tk-strong", text: TK.money(b.cost) }), h("td", { user: true, text: b.item.supplier || "" }), used, h("td", { className: "tk-r bom-adj" }, [adjIn]), h("td", { className: "bom-acts" }, [rm])]);
      row.setAttribute("data-q", [b.item.code, b.item.name, b.item.supplier, b.used, T(b.item.cat)].join(" ").toLowerCase());
      (function() {
        var chips = [[T("Buy"), TK.fixed(b.buy, 2).replace(/\.00$/, "") + " " + (b.item.unit || "")], [T("Need"), TK.fixed(b.need, 2).replace(/\.00$/, "")], [T("Unit price"), TK.money(b.item.price)]];
        if (b.adj) chips.push([T("Adjusted"), (b.adj > 0 ? "+" : "") + TK.fixed(b.adj, 2).replace(/\.00$/, "")]);
        var sM = h("div", { className: "boq-chips" }, chips.map(function(x) {
          return h("span", { className: "boq-chip" }, [h("small", { text: x[0] }), h("b", { text: x[1] })]);
        }));
        if (b.item.supplier) sM.appendChild(h("span", { className: "boq-chip" }, [h("small", { text: T("Supplier") }), h("b", { "data-no-translate": "", text: b.item.supplier })]));
        if (b.used) sM.appendChild(h("span", { className: "boq-note", "data-no-translate": "", text: T("Used for") + ": " + b.used }));
        row.appendChild(h("td", { className: "boq-sum", colspan: "11", role: "button", tabindex: "0" }, [h("div", { className: "boq-sl" }, [h("div", { className: "boq-top" }, [h("b", { className: "boq-sn", "data-no-translate": "", text: b.item.name }), h("span", { className: "boq-st", text: TK.money(b.cost) }), h("span", { className: "boq-sc", "aria-hidden": "true", text: "›" })]), sM])]));
        row._open = function() {
          bomSheet(row, b, { adjIn, nameEl, unitEl, priceEl, rm, fromBoq });
        };
        row.addEventListener("click", function(e) {
          if (bomMq.matches && e.target.closest(".boq-sum")) row._open();
        });
        row.addEventListener("keydown", function(e) {
          if ((e.key === "Enter" || e.key === " ") && bomMq.matches && e.target.classList.contains("boq-sum")) {
            e.preventDefault();
            row._open();
          }
        });
      })();
      g.rows.push(row);
      tbody.appendChild(row);
    });
    if (!c.bom.length) tbody.appendChild(h("tr", {}, [h("td", { colspan: "11", className: "tk-empty", text: "The BOM fills itself from the assembly lines in your BOQ. You can also add a material by hand." })]));
    var bySubCats = Object.keys(c.byQuote || {});
    var table = h("table", { className: "tk-table tk-boq tk-bom" }, [h("thead", {}, [h("tr", {}, ["Code", "Material", "Need", "Buy", "Unit", "Unit price", "Cost", "Supplier", "Used for", "Add / take away", ""].map(function(t, i) {
      return h("th", { className: (i >= 2 && i <= 6 && i !== 4 ? "tk-r" : "") + (i === 9 ? " tk-r bom-adj" : "") + (i === 10 ? " bom-acts" : ""), text: t ? T(t) : "" });
    }))]), tbody, h("tfoot", {}, [h("tr", {}, [h("td", { colspan: "6", text: "Materials (bought in whole units)" }), h("td", { className: "tk-r", text: TK.money(c.matBuy) }), h("td", { colspan: "4" })])])]);
    var counted = bySubCats.map(function(k) {
      return c.byQuote[k];
    });
    (c.lineQuoteIds || []).forEach(function(qid) {
      var q = (d.quotes || []).filter(function(x) {
        return x.id === qid;
      })[0];
      if (q && counted.indexOf(q) < 0) counted.push(q);
    });
    var subBlock = null;
    if (counted.length) {
      var sb = h("tbody");
      counted.forEach(function(q) {
        var covers = d.boq.filter(function(l) {
          return l.by === "sub" && l.quote === q.id;
        }).length, its = q.items || [];
        sb.appendChild(h("tr", { className: "tk-group" }, [h("td", { colspan: "6" }, [h("span", { user: true, text: (q.vendor || T("Quote")) + " " }), h("span", { className: "small muted", text: covers ? T("covers") + " " + covers + " " + T("BOQ lines") : T(q.cat || "General") })])]));
        (its.length ? its : [{ desc: q.scope || T("Lump sum"), qty: 1, unit: "LS", price: TK.num(q.amount) }]).forEach(function(it) {
          sb.appendChild(h("tr", {}, [h("td", { user: true, text: it.desc || "" }), h("td", { className: "tk-r", text: TK.fixed(TK.num(it.qty), 2) }), h("td", { text: it.unit || "" }), h("td", { className: "tk-r", text: TK.money(TK.num(it.price)) }), h("td", { className: "tk-r tk-strong", text: TK.money(TK.num(it.qty) * TK.num(it.price)) }), h("td", { className: "tk-muted", text: q.status === "chosen" ? "" : "" })]));
        });
      });
      subBlock = h("div", { className: "bom-subs" }, [h("h3", { className: "bom-subs-h", text: T("Supplied under subcontractor quotes") }), h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Item", "Qty", "Unit", "Unit price", "Total", ""].map(function(x, i) {
        return h("th", { className: i === 1 || i === 3 || i === 4 ? "tk-r" : "", text: x ? T(x) : "" });
      }))]), sb, h("tfoot", {}, [h("tr", {}, [h("td", { colspan: "4", text: T("Quotes") }), h("td", { className: "tk-r", text: TK.money(c.quoteCost || 0) }), h("td")])])])]), h("p", { className: "small muted" }, [T("Their materials are not in the list above. Edit the items in "), h("a", { href: "#estimate/" + id + "/subquotes", text: T("Subcontractor Quotes") }), "."])]);
    }
    var printable = h("div", { className: "tk-print" }, [h("h2", { className: "tk-print-only", user: true, text: d.project.name + " — " + T("Bill of Materials") }), h("div", { className: "tk-scroll" }, [table]), subBlock]);
    var search = c.bom.length > 6 ? filterBox("Find a material or supplier", function(q) {
      groupRows.forEach(function(gr) {
        var any = false;
        gr.rows.forEach(function(r) {
          var hit = !q || r.getAttribute("data-q").indexOf(q) !== -1;
          r.hidden = !hit;
          any = any || hit;
        });
        gr.row.hidden = !any;
      });
    }) : null;
    var addSel = h("select", { className: "mp-add", "aria-label": T("Add a material") }, [h("option", { value: "", text: "+ " + T("Add a material…") })].concat(d.catalogue.map(function(it) {
      return h("option", { value: it.code, text: it.code + " · " + it.name + " (" + (it.unit || "") + ")" });
    })).concat([h("option", { value: "__new", text: T("Other (not in the price list)") })]));
    addSel.addEventListener("change", function() {
      var v = addSel.value;
      if (!v) return;
      if (v === "__new") {
        var n = 1;
        while (d.catalogue.some(function(x) {
          return x.code === "MAN-" + n;
        })) n++;
        v = "MAN-" + n;
        d.catalogue.push({ code: v, name: T("New material"), cat: "General", unit: "EA", step: 1, price: 0, supplier: "" });
        adj[v] = { add: 1 };
      } else if (adj[v] && adj[v].off) delete adj[v];
      else adj[v] = { add: TK.num(adj[v] && adj[v].add) + 1 };
      on();
      rerender();
    });
    var leftOut = (c.bomOff || []).length ? h("div", { className: "tk-tip bom-off" }, [h("strong", { text: T("Left out of the BOM:") + " " })].concat((c.bomOff || []).map(function(o) {
      return h("span", { className: "tk-tag" }, [h("span", { user: true, text: o.item.name + " " }), h("button", { type: "button", className: "btn-link small", text: T("Put back"), onclick: function() {
        delete adj[o.item.code];
        on();
        rerender();
      } })]);
    }))) : null;
    body.appendChild(barCard("BOM (Bill of Materials)", [search, addSel, h("strong", { className: "tk-bar-total", text: c.bom.length + " " + T("materials") + " · " + TK.money(c.matBuy) }), TK.btn("CSV", function() {
      TK.download((d.project.name || "estimate") + " BOM.csv", TK.csv([["Code", "Material", "Need", "Buy", "Unit", "Unit price", "Cost", "Supplier", "Used for"]].concat(c.bom.map(function(b) {
        return [b.item.code, b.item.name, b.need.toFixed(2), b.buy, b.item.unit, b.item.price, b.cost.toFixed(2), b.item.supplier, b.used];
      }).concat(counted.reduce(function(rows, q) {
        (q.items && q.items.length ? q.items : [{ desc: q.scope || "Lump sum", qty: 1, unit: "LS", price: TK.num(q.amount) }]).forEach(function(it) {
          rows.push(["SUB", it.desc, TK.num(it.qty), TK.num(it.qty), it.unit, TK.num(it.price), (TK.num(it.qty) * TK.num(it.price)).toFixed(2), q.vendor, "Subcontractor quote"]);
        });
        return rows;
      }, [])))));
    }), TK.btn("Print list", function() {
      printNow();
    }, "btn btn-primary btn-sm")], [about("Made automatically from your BOQ. Need is the exact amount from the assemblies, waste included. Buy rounds up to what you can actually purchase (whole sheets, half yards of concrete). To change it by hand: type + or − in Add / take away to adjust a quantity, press × to leave a material out, or pick + Add a material for something the assemblies don't cover."), leftOut, bySubCats.length ? h("p", { className: "tk-tip", text: T("Not in this list (supplied under a quote):") + " " + bySubCats.map(function(k) {
      return T(k) + " — " + (c.byQuote[k].vendor || T("quote"));
    }).join(" · ") }) : null, printable]));
    body.lastChild.classList.add("tk-bom-card");
  }, prices: function(body, d, on, refreshers, rerender, opts) {
    var tabs = [["materials", "Materials", d.catalogue.length], ["labor", "Labor rates", d.trades.length], ["assemblies", "Assemblies", d.assemblies.length]];
    if (!(opts && opts.only)) body.appendChild(h("div", { className: "tk-subtabs", role: "tablist" }, tabs.map(function(tb) {
      return h("button", { type: "button", role: "tab", className: "tk-subtab" + (priceTab === tb[0] ? " is-on" : ""), "aria-selected": String(priceTab === tb[0]), onclick: function() {
        priceTab = tb[0];
        rerender();
      } }, [T(tb[1]), " ", h("span", { className: "tk-subtab-n", text: String(tb[2]) })]);
    })));
    if (priceTab === "materials") {
      var tbody = h("tbody"), rows = [];
      d.catalogue.forEach(function(it, i) {
        var cCode = (function() {
          var c = TK.cell(it.code, function(v) {
            var old = it.code;
            it.code = v.toUpperCase().trim();
            d.assemblies.forEach(function(a) {
              a.parts.forEach(function(p) {
                if (p.code === old) p.code = it.code;
              });
            });
            on();
          }, { label: "Code" });
          c.classList.add("tk-code");
          return c;
        })();
        var cName = TK.cell(it.name, function(v) {
          it.name = v;
          on();
        }, { label: "Material" });
        var cCat = TK.cell(it.cat, function(v) {
          it.cat = v;
          on();
        }, { options: CATS.map(function(x) {
          return [x, T(x)];
        }), label: "Category" });
        var cUnit = (function() {
          var c = TK.cell(it.unit, function(v) {
            it.unit = v;
            on();
          }, { label: "Unit" });
          c.classList.add("tk-unit");
          return c;
        })();
        var cStep = TK.cell(it.step, function(v) {
          it.step = v;
          on();
        }, { type: "number", label: "Buy in steps of" });
        var cPrice = TK.cell(it.price, function(v) {
          it.price = v;
          on();
        }, { type: "number", label: "Price" });
        var cSup = TK.cell(it.supplier, function(v) {
          it.supplier = v;
          on();
        }, { label: "Supplier" });
        var cRm = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove material"), title: T("Remove material"), text: "×", onclick: function() {
          d.catalogue.splice(i, 1);
          on();
          rerender();
        } });
        var row = h("tr", {}, [h("td", {}, [cCode]), h("td", {}, [cName]), h("td", {}, [cCat]), h("td", {}, [cUnit]), h("td", { className: "tk-r" }, [cStep]), h("td", { className: "tk-r" }, [cPrice]), h("td", {}, [cSup]), h("td", {}, [cRm])]);
        TK.phoneRow(row, { title: it.name || it.code, total: TK.money(TK.num(it.price)), totalLabel: T("Price"), totalSub: T("per") + " " + (it.unit || "unit"), rerender, remove: cRm, removeLabel: T("Remove material"), chips: [[T("Code"), it.code], [T("Unit"), it.unit], [T("Category"), T(it.cat || "")], [T("Steps of"), it.step && it.step !== 1 ? String(it.step) : ""], [T("Supplier"), it.supplier]], fields: [{ el: cName, label: T("Material"), wide: true }, { el: cCode, label: T("Code") }, { el: cUnit, label: T("Unit") }, { el: cPrice, label: T("Price") }, { el: cCat, label: T("Category"), wide: true }, { el: cStep, label: T("Buy in steps of"), span: 2 }, { el: cSup, label: T("Supplier"), wide: true }] });
        row.setAttribute("data-q", [it.code, it.name, it.supplier, T(it.cat || "")].join(" ").toLowerCase());
        row.setAttribute("data-cat", it.cat || "");
        rows.push(row);
        tbody.appendChild(row);
      });
      var catSel = TK.cell("", function() {
        apply();
      }, { options: [["", T("All categories")]].concat(CATS.map(function(x) {
        return [x, T(x)];
      })), label: "Category" });
      var q = "";
      var apply = function() {
        rows.forEach(function(r) {
          r.hidden = !((!q || r.getAttribute("data-q").indexOf(q) !== -1) && (!catSel.value || r.getAttribute("data-cat") === catSel.value));
        });
      };
      var addMat = function() {
        d.catalogue.push({ code: "NEW-" + (d.catalogue.length + 1), name: "", cat: "General", unit: "EA", step: 1, price: 0, supplier: "" });
        on();
        rerender();
      };
      if (TK.dbMaterialTools) body.appendChild(TK.dbMaterialTools(d, on, rerender));
      body.appendChild(barCard("Price list", [filterBox("Find a material", function(v) {
        q = v;
        apply();
      }), catSel, TK.btn("+ Material", addMat, "btn btn-primary btn-sm")], [about(`Your materials and what one purchase unit costs. The starting prices are samples for practice; replace them with your client's supplier prices. "Buy in steps of" is the smallest amount you can order (1 = whole units, 0.5 = half units).`), h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table tk-boq" }, [h("thead", {}, [h("tr", {}, ["Code", "Material", "Category", "Unit", "Buy in steps of", "Price", "Supplier", ""].map(function(t, i) {
        return h("th", { className: i === 4 || i === 5 ? "tk-r" : null, text: t });
      }))]), tbody])]), d.catalogue.length > 10 ? h("div", { className: "tk-add-row" }, [TK.btn("+ Material", addMat)]) : null]));
      return;
    }
    if (priceTab === "labor") {
      var trBody = h("tbody");
      d.trades.forEach(function(tr, ti) {
        var rateCell = h("td", { className: "tk-r tk-strong" });
        var upd = function() {
          rateCell.textContent = TK.money(tradeRate(tr));
        };
        var uses = d.assemblies.filter(function(a) {
          return laborList(a).some(function(x) {
            return x.trade === tr.id;
          });
        }).length;
        trBody.appendChild(h("tr", {}, [h("td", {}, [TK.cell(tr.name, function(v) {
          tr.name = v;
          on();
        }, { label: "Labor type" })]), h("td", { className: "tk-r" }, [TK.cell(tr.wage, function(v) {
          tr.wage = v;
          upd();
          on();
        }, { type: "number", label: "Base wage ($/hr)" })]), h("td", { className: "tk-r" }, [TK.cell(tr.burden, function(v) {
          tr.burden = v;
          upd();
          on();
        }, { type: "number", label: "Burden %" })]), rateCell, h("td", { className: "tk-r tk-muted", text: uses ? String(uses) : "—" }), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove labor type"), title: T("Remove labor type"), text: "×", onclick: function() {
          if (uses) {
            TK.toast("This labor type is used in an assembly. Change those assemblies first.", "error");
            return;
          }
          d.trades.splice(ti, 1);
          on();
          rerender();
        } })])]));
        upd();
      });
      body.appendChild(barCard("Labor rates", [TK.btn("+ Labor type", function() {
        d.trades.push({ id: TK.uid().slice(0, 8), name: T("New labor type"), wage: 0, burden: 30 });
        on();
        rerender();
      }, "btn btn-primary btn-sm")], [about("What each kind of worker costs the company per hour. Burden adds payroll taxes, insurance and benefits on top of the wage (often 25–40%). Starting wages are samples for practice; use your client's real rates."), h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table tk-table-fit" }, [h("thead", {}, [h("tr", {}, ["Labor type", "Base wage ($/hr)", "Burden %", "Cost per hour", "Used in assemblies", ""].map(function(t, i) {
        return h("th", { className: i >= 1 && i <= 4 ? "tk-r" : null, text: t });
      }))]), trBody])])]));
      return;
    }
    var tradeOpts = d.trades.map(function(tr) {
      return [tr.id, tr.name + " · " + TK.money(tradeRate(tr)) + "/" + T("hr")];
    });
    function laborTable(a) {
      var tb = h("tbody");
      laborList(a).forEach(function(x, xi) {
        tb.appendChild(h("tr", {}, [h("td", {}, [TK.cell(x.trade, function(v) {
          x.trade = v;
          on();
        }, { options: tradeOpts, label: "Labor type" })]), h("td", { className: "tk-r" }, [TK.cell(x.hrs, function(v) {
          x.hrs = v;
          on();
        }, { type: "number", label: "Hours per unit" })]), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove labor"), title: T("Remove labor"), text: "×", onclick: function() {
          a.labor.splice(xi, 1);
          on();
          rerender();
        } })])]));
      });
      if (!laborList(a).length) tb.appendChild(h("tr", {}, [h("td", { colspan: "3", className: "tk-muted", text: "No labor yet (materials only)." })]));
      return h("div", {}, [h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, [h("th", { text: "Labor type" }), h("th", { className: "tk-r", text: "Hours per unit" }), h("th")])]), tb])]), h("div", { className: "tk-add-row" }, [TK.btn("+ Labor", function() {
        a.labor.push({ trade: (d.trades[0] || {}).id, hrs: 0 });
        on();
        rerender();
      })])]);
    }
    var codes = d.catalogue.map(function(c) {
      return [c.code, c.code + " · " + c.name];
    });
    var wrap = h("div", { className: "tk-list tk-asm-list" }), cards = [];
    d.assemblies.forEach(function(a, ai) {
      var parts = h("tbody");
      a.parts.forEach(function(p, pi) {
        parts.appendChild(h("tr", {}, [h("td", {}, [TK.cell(p.code, function(v) {
          p.code = v;
          on();
        }, { options: codes, label: "Material" })]), h("td", { className: "tk-r" }, [TK.cell(p.qty, function(v) {
          p.qty = v;
          on();
        }, { type: "number", label: "Quantity per unit" })]), h("td", { className: "tk-r" }, [TK.cell(p.waste, function(v) {
          p.waste = v;
          on();
        }, { type: "number", label: "Waste %" })]), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove material"), title: T("Remove material"), text: "×", onclick: function() {
          a.parts.splice(pi, 1);
          on();
          rerender();
        } })])]));
      });
      if (!a.parts.length) parts.appendChild(h("tr", {}, [h("td", { colspan: "4", className: "tk-muted", text: "No materials yet (labor only)." })]));
      var used = d.boq.filter(function(l) {
        return l.asm === a.id;
      }).length;
      var det = h("details", { className: "tk-asm", open: openAsm[a.id] ? "open" : null }, [h("summary", {}, [h("span", { className: "tk-asm-name", user: true, text: a.name }), h("span", { className: "tk-tag", text: T(a.cat || "General") }), h("span", { className: "tk-asm-meta", text: a.unit + " · " + TK.fixed(laborHrs(a), 3) + " " + T("labor hrs per unit") + " · " + a.parts.length + " " + T("materials") + (used ? " · " + T("in BOQ") + " ×" + used : "") })]), h("div", { className: "tk-asm-body" }, [h("div", { className: "tk-form tk-form-compact" }, [TK.field("Assembly name", a.name, function(v) {
        a.name = v;
        on();
      }, { cls: "tk-field-2" }), TK.field("Category", a.cat, function(v) {
        a.cat = v;
        on();
      }, { options: CATS.map(function(x) {
        return [x, T(x)];
      }) }), TK.field("Unit", a.unit, function(v) {
        a.unit = v;
        on();
      }, { placeholder: "SF, LF, SQ, EA…" })]), h("div", { className: "tk-asm-grid" }, [h("div", {}, [h("div", { className: "tk-mini-title", text: T("Labor") }), laborTable(a)]), h("div", {}, [h("div", { className: "tk-mini-title", text: T("Materials per unit") }), h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, [h("th", { text: "Material" }), h("th", { className: "tk-r", text: "Qty per unit" }), h("th", { className: "tk-r", text: "Waste %" }), h("th")])]), parts])]), h("div", { className: "tk-add-row" }, [TK.btn("+ Material", function() {
        a.parts.push({ code: (d.catalogue[0] || {}).code, qty: 0, waste: 0 });
        on();
        rerender();
      }), TK.btn("Delete assembly", function() {
        if (used) {
          TK.toast("This assembly is used in your BOQ. Remove those lines first.", "error");
          return;
        }
        d.assemblies.splice(ai, 1);
        on();
        rerender();
      }, "btn-link btn-link-danger")])])])])]);
      det.addEventListener("toggle", function() {
        openAsm[a.id] = det.open;
      });
      det.setAttribute("data-q", (a.name + " " + T(a.cat || "") + " " + a.unit).toLowerCase());
      cards.push(det);
      wrap.appendChild(det);
    });
    body.appendChild(barCard("Assemblies", [filterBox("Find an assembly", function(q2) {
      cards.forEach(function(c) {
        c.hidden = !!q2 && c.getAttribute("data-q").indexOf(q2) === -1;
      });
    }), TK.btn("+ Assembly", function() {
      var na = { id: TK.uid(), name: T("New assembly"), cat: "General", unit: "EA", labor: [], parts: [] };
      d.assemblies.push(na);
      openAsm[na.id] = true;
      on();
      rerender();
    }, "btn btn-primary btn-sm")], [about("An assembly is a recipe: the materials and labor for one unit of work. Example: one linear foot of interior wall needs 0.75 studs, 0.19 plates and 0.15 lb of nails, plus 0.25 carpenter hours. A slab can use a laborer for prep and a concrete finisher."), wrap]));
  }, summary: function(body, d, on, refreshers) {
    var m = d.markups;
    var stats = h("div", { className: "tk-stats" });
    body.appendChild(stats);
    var linesBody = h("tbody");
    var bars = h("div", { className: "tk-bars" });
    var mk = function(label, key) {
      return TK.field(label, m[key], function(v) {
        m[key] = v;
        on();
      }, { type: "number" });
    };
    var markupForm = h("div", { className: "tk-form tk-form-compact tk-form-row tk-mk-form" }, [mk("Contingency %", "contingency"), mk("Overhead %", "overhead"), mk("Profit %", "profit"), mk("Sales tax on materials %", "tax"), mk("Round price up to nearest $", "round")]);
    body.appendChild(barCard("Markups", [], [markupForm, h("p", { className: "tk-mini-hint", text: "Contingency: cushion for unknowns (5–10% on new work, more on remodels). Overhead: office, insurance, vehicles, tools. Profit: what the company earns. Sales tax: check the state's rules." })]));
    body.appendChild(h("div", { className: "tk-grid2" }, [TK.card("How the price is built", [h("table", { className: "tk-lines" }, [linesBody])]), TK.card("Direct cost by category", [h("div", { className: "tk-legend" }, [h("span", { style: "color:var(--teal)", text: "Material" }), h("span", { style: "color:var(--gold)", text: "Labor" }), h("span", { style: "color:#9bb7b1", text: "Subcontract" })]), bars, h("p", { className: "tk-tip", text: "Compare the price per SF with similar jobs. If it's far off, check your quantities and prices before sending." })])]));
    var tradeBody = h("tbody"), tradeFoot = h("tfoot"), tradeTot = h("strong", { className: "tk-bar-total tk-trade-tot" });
    body.appendChild(barCard("Labor by trade", [tradeTot, h("a", { className: "small", href: location.hash.replace(/\/[^/]*$/, "") + "/bom/manpower", text: T("Change rates in BOM → Manpower") })], [h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table tk-table-fit tk-boq" }, [h("thead", {}, [h("tr", {}, ["Labor type", "Hours", "Worker-days", "Cost per hour", "Labor cost"].map(function(t, i) {
      return h("th", { className: i ? "tk-r" : null, text: t });
    }))]), tradeBody, tradeFoot])])]));
    refreshers.push(function(c) {
      TK.clear(tradeBody);
      TK.clear(tradeFoot);
      var ids = Object.keys(c.byTrade).sort(function(a, b) {
        return c.byTrade[b].cost - c.byTrade[a].cost;
      });
      ids.forEach(function(k) {
        var r = c.byTrade[k];
        var trow = h("tr", {}, [h("td", { user: true, text: r.name }), h("td", { className: "tk-r", text: TK.fixed(r.hours, 1) }), h("td", { className: "tk-r", text: TK.fixed(r.hours / 8, 1) }), h("td", { className: "tk-r", text: TK.money(r.rate) }), h("td", { className: "tk-r", text: TK.money(r.cost) })]);
        if (TK.phoneRow) TK.phoneRow(trow, { readonly: true, title: r.name, total: TK.money(r.cost), chips: [[T("Hours"), TK.fixed(r.hours, 1)], [T("Worker-days"), TK.fixed(r.hours / 8, 1)], [T("Cost per hour"), TK.money(r.rate)]] });
        tradeBody.appendChild(trow);
      });
      tradeTot.textContent = ids.length ? T("Total") + " " + TK.fixed(c.hours, 1) + " " + T("hrs") + " · " + TK.money(c.labor) : "";
      if (!ids.length) tradeBody.appendChild(h("tr", {}, [h("td", { colspan: "5", className: "tk-empty", text: "No labor yet. Add assembly lines to the BOQ." })]));
      else tradeFoot.appendChild(h("tr", {}, [h("td", { text: T("Total") }), h("td", { className: "tk-r", text: TK.fixed(c.hours, 1) }), h("td", { className: "tk-r", text: TK.fixed(c.hours / 8, 1) }), h("td", { className: "tk-r", text: c.hours ? TK.money(c.labor / c.hours) + " " + T("avg.") : "" }), h("td", { className: "tk-r", text: TK.money(c.labor) })]));
    });
    refreshers.push(function(c) {
      TK.clear(stats);
      stats.appendChild(TK.stat("Selling price", TK.money(c.selling, false), m.round ? T("rounded up to") + " $" + m.round : ""));
      stats.appendChild(TK.stat("Price per SF", c.perSF ? TK.money(c.perSF) : "—", d.project.area ? TK.fixed(d.project.area, 0) + " SF" : T("add the area in Bid & documents")));
      stats.appendChild(TK.stat("Labor hours", TK.fixed(c.hours, 0), TK.fixed(c.hours / 8, 0) + " " + T("worker-days")));
      stats.appendChild(TK.stat("Gross margin", (c.margin * 100).toFixed(1) + "%", T("price minus cost and tax"), c.margin < 0.1 ? "tk-warn" : null));
      TK.clear(linesBody);
      [["Materials (exact quantities)", c.matRaw], ["Buying in whole units (BOM rounding)", c.rounding], ["Labor", c.labor], ["Site staff (Manpower)", c.staffCost], ["Subcontracts & allowances", c.subs], ["Costing lines (equipment, extra labor & materials, quotes, general conditions)", c.costDirect], ["Line markups", c.costMarkup], ["Direct cost", c.direct, "tk-total"], ["+ Contingency " + m.contingency + "% of direct", c.cont], ["+ Overhead " + m.overhead + "% of the above", c.oh], ["+ Profit " + m.profit + "% of the above", c.profit], ["+ Sales tax " + m.tax + "% on materials", c.tax], ["Total", c.total, "tk-total"], ["Selling price", c.selling, "tk-sell"]].forEach(function(r) {
        linesBody.appendChild(h("tr", { className: r[2] || null }, [h("td", { text: r[0] }), h("td", { text: TK.money(r[1]) })]));
      });
      TK.clear(bars);
      var max = 0;
      Object.keys(c.byCat).forEach(function(k) {
        var b = c.byCat[k];
        max = Math.max(max, b.mat + b.lab + b.sub);
      });
      CATS.forEach(function(k) {
        var b = c.byCat[k];
        if (!b) return;
        var tot = b.mat + b.lab + b.sub;
        if (!tot) return;
        bars.appendChild(h("div", { className: "tk-bar-row" }, [h("span", { text: T(k) }), h("div", { className: "tk-bar", style: "width:" + Math.max(4, tot / max * 100) + "%" }, [h("i", { className: "tk-c-mat", style: "width:" + b.mat / tot * 100 + "%" }), h("i", { className: "tk-c-lab", style: "width:" + b.lab / tot * 100 + "%" }), h("i", { className: "tk-c-sub", style: "width:" + b.sub / tot * 100 + "%" })]), h("b", { text: TK.money(tot, false) })]));
      });
      if (!bars.firstChild) bars.appendChild(h("p", { className: "muted small", text: "Add BOQ lines to see the breakdown." }));
    });
  }, proposal: function(body, d, on, refreshers) {
    TK.proposalStep(body, d, on, refreshers, { CATS });
  }, schedule: function(body, d, on) {
    TK.scheduleStep(body, d, on);
  }, preview: function(body, d, on, refreshers, rerender, id) {
    if (TK.previewStep) TK.previewStep(body, d, on, rerender, id, { CATS, ro: !!TK.estimateRO });
  } };
  function printNow() {
    document.body.classList.add("tk-printing");
    setTimeout(function() {
      window.print();
      document.body.classList.remove("tk-printing");
    }, 50);
  }
  TK.printNow = printNow;
  TK.estimateCompute = compute;
  TK.practiceEstimate = function(pl) {
    var d = blank(T("Practice") + ": " + T(pl.title));
    d.project.notes = T("Practice estimate from Library → Practice plans. Set the scale on each sheet, then measure.");
    var pageData = {};
    (pl.sheets || []).forEach(function(nm, i) {
      pageData[i + 1] = { name: nm };
    });
    d.takeoff = { v: 2, files: [{ id: "pp1", name: pl.fileName || pl.title + ".pdf", size: 0, kind: "pdf", pages: pl.pages || 1, src: "/api/practice-plans/" + pl.id + "/file", pageData }], activeFile: "pp1", filePage: { pp1: 1 }, items: [], active: null, markups: [] };
    (TK.dbDefaults ? TK.dbDefaults(d) : Promise.resolve(d)).then(create);
  };
  TK.estimateStarters = { catalogue: function() {
    return starterCatalogue();
  }, trades: function() {
    return starterTrades();
  } };
  TK.estimateCatList = CATS;
})();
