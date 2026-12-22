(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var money = function(n) {
    return TK.money(n, false);
  };
  var money2 = function(n) {
    return TK.money(n);
  };
  function card(title, actions, kids, cls) {
    return h("section", { className: "tk-card" + (cls ? " " + cls : "") }, [h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: T(title) }), h("div", { className: "tk-card-actions" }, (actions || []).filter(Boolean))])].concat((kids || []).filter(Boolean)));
  }
  function checklist(list, on, opts) {
    opts = opts || {};
    return h("div", { className: "wf-checks" }, list.map(function(it) {
      var cb = h("input", { type: "checkbox", checked: !!it.done });
      var note = h("input", { type: "text", className: "wf-note", value: it.note || "", placeholder: T(opts.notePh || "Note"), "aria-label": T("Note") + ": " + T(it.item), "data-no-translate": "" });
      cb.addEventListener("change", function() {
        it.done = cb.checked;
        row.classList.toggle("is-done", cb.checked);
        on();
      });
      note.addEventListener("input", function() {
        it.note = note.value.slice(0, 300);
        on();
      });
      var row = h("label", { className: "wf-check" + (it.done ? " is-done" : "") }, [cb, h("span", { text: T(it.item) }), note]);
      return row;
    }));
  }
  function items(names) {
    return names.map(function(n) {
      return { item: n, done: false, note: "" };
    });
  }
  var DOCS = ["Architectural drawings", "Structural drawings", "MEP drawings", "Specifications (project manual)", "Addenda", "Geotechnical / soils report", "Bid form", "Contract and general conditions", "Insurance requirements", "Schedule requirements"];
  var SITE = ["Site access and roads", "Staging and laydown space", "Parking for crews", "Overhead lines and obstructions", "Existing utilities located", "Neighbors, noise and work-hour limits", "Soil and drainage", "Security and fencing", "Photos taken"];
  var FEAS = ["Payment terms acceptable", "Retainage acceptable", "Liquidated damages reviewed", "Insurance and bonding we can meet", "Schedule achievable", "Scope is clear (no major gaps)"];
  TK.bidStage = function(body, d, on, id) {
    var b = d.bid = d.bid || {};
    if (!b.docs) b.docs = items(DOCS);
    if (!b.site) b.site = items(SITE);
    if (!b.feas) b.feas = items(FEAS);
    if (TK.bidReader) TK.bidReader(body, d, on, id);
    function f(label, key, o) {
      return TK.field(label, b[key] || "", function(v) {
        b[key] = v;
        on();
      }, o);
    }
    body.appendChild(card("Bid details", [], [h("div", { className: "tk-form tk-form-compact" }, [f("Bid due date", "due", { type: "date" }), f("Due time", "dueTime", { placeholder: "2:00 PM" }), f("Bid goes to (owner / GC)", "to"), f("Contact", "contact"), f("Contract type", "method", { options: ["", "Lump sum", "Unit price", "Cost plus fee", "Guaranteed maximum price (GMP)", "Design-build", "Time and materials"] }), f("Bond", "bond", { options: ["", "No bond", "Bid bond", "Performance & payment bond", "Bid + performance & payment bonds"] }), f("Pre-bid meeting", "prebid", { type: "date" }), f("Questions (RFIs) due", "rfiDue", { type: "date" }), f("Scope summary", "scope", { rows: 2, cls: "tk-field-2", placeholder: "What's included, phases, special requirements…" })])]));
    var docDone = b.docs.filter(function(x) {
      return x.done;
    }).length;
    body.appendChild(h("div", { className: "tk-grid2" }, [card("Documents received", [h("span", { className: "small muted", text: docDone + " / " + b.docs.length })], [checklist(b.docs, on, { notePh: "Date, version, addendum no." })]), card("Site inspection", [], [h("div", { className: "tk-form tk-form-compact" }, [f("Visit date", "siteDate", { type: "date" }), f("Visited by", "siteBy")]), checklist(b.site, on, { notePh: "What you found" }), f("Site notes", "siteNotes", { rows: 2, placeholder: "Constraints that affect cost or schedule…" })])]));
    var go = b.go || "";
    body.appendChild(card("Contract feasibility", [h("span", { className: "tk-gate-chip " + (go === "Go" ? "is-ok" : go === "No-go" ? "is-bad" : ""), text: go ? T(go) : T("Not decided") })], [checklist(b.feas, on, { notePh: "Details" }), h("div", { className: "tk-form tk-form-compact" }, [TK.field("Decision", go, function(v) {
      b.go = v;
      on();
    }, { options: [["", T("Not decided")], ["Go", T("Go: we'll bid")], ["No-go", T("No-go: we'll pass")]] }), f("Main risks", "risks", { rows: 2, cls: "tk-field-2", placeholder: "Tight schedule, unclear scope, access, long-lead items…" })])]));
  };
  var TYPES = [["material", "Material"], ["labor", "Labor"], ["equipment", "Equipment"], ["sub", "Subcontract"], ["allowance", "Allowance"]];
  var UNITS = ["EA", "LF", "SF", "SY", "CY", "SQ", "LB", "TON", "GAL", "HR", "DAY", "WK", "MO", "LS"];
  var EQUIP = ["Skid steer", "Mini excavator", "Backhoe", "Scissor lift", "Boom lift", "Telehandler", "Concrete pump", "Plate compactor", "Generator", "Scaffolding", "Dumpster, 20 yd", "Portable toilet"];
  var GC = [["Site supervision (superintendent)", "labor", "MO"], ["Temporary power", "allowance", "MO"], ["Temporary water", "allowance", "MO"], ["Portable toilets", "equipment", "MO"], ["Site trailer / field office", "equipment", "MO"], ["Dumpsters / waste removal", "equipment", "MO"], ["Temporary fencing", "equipment", "MO"], ["Permits and fees", "allowance", "LS"], ["Builder's risk insurance", "allowance", "LS"], ["Performance & payment bond", "allowance", "LS"], ["Final cleaning", "sub", "LS"]];
  function months(d) {
    try {
      var acts = d.schedule && d.schedule.acts;
      if (acts && acts.length && TK.scheduleTest) {
        var c = TK.scheduleTest.cpm(acts);
        return Math.max(1, Math.ceil(c.end / 21.7));
      }
    } catch (e) {
    }
    return 1;
  }
  var collapsed = {};
  TK.costingStep = function(body, d, on, refreshers, rerender, id, o) {
    var cg = d.costing = d.costing || { sections: [] };
    var CATS = o.CATS, tax = TK.num(d.markups && d.markups.tax);
    var catalogue = d.catalogue || [], trades = d.trades || [];
    var dl = function(idv, opts) {
      return h("datalist", { id: idv }, opts.map(function(x) {
        return h("option", { value: x });
      }));
    };
    body.appendChild(dl("wf-dl-material", catalogue.map(function(c) {
      return c.name;
    })));
    body.appendChild(dl("wf-dl-labor", trades.map(function(t) {
      return t.name;
    })));
    body.appendChild(dl("wf-dl-equipment", EQUIP.map(T)));
    body.appendChild(dl("wf-dl-units", UNITS));
    var totals = h("div", { className: "tk-stats wf-cost-stats" });
    function addSection(name, gc) {
      var sec = { id: TK.uid(), name: name || T("New section"), cat: gc ? "General" : "General", gc: !!gc, items: [] };
      if (gc) {
        var mo = months(d);
        GC.forEach(function(g) {
          sec.items.push({ id: TK.uid(), desc: T(g[0]), type: g[1], qty: g[2] === "MO" ? mo : 1, unit: g[2], cost: 0, markup: 0, tax: false });
        });
      }
      cg.sections.push(sec);
      on();
      rerender();
    }
    body.appendChild(card("Direct & Indirect Costing", [TK.btn("+ " + T("Section"), function() {
      addSection("");
    }), cg.sections.some(function(x) {
      return x.gc;
    }) ? null : TK.btn("+ " + T("General conditions"), function() {
      addSection(T("General conditions"), true);
    })], [TK.about("Everything that costs money on this job, by section, like a contractor's costing sheet. Your BOQ (materials and labor from the takeoff) is already counted at the top. Add equipment rentals, extra materials or labor, subcontractor quotes, allowances and the general conditions (supervision, temporary utilities, permits, bonds, trailer…). Each line can have its own markup and sales tax. Contingency, overhead and profit come next, in Markup, Risk & Proposal."), totals]));
    var boqBody = h("tbody");
    body.appendChild(h("section", { className: "tk-card wf-cost" }, [h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table wf-cost-table tk-boq" }, [h("thead", {}, [h("tr", {}, ["#", "Description", "Type", "Qty", "UOM", "Unit cost", "Total", "Markup %", "Tax", "Quote total", ""].map(function(x, i) {
      return h("th", { className: [3, 5, 6, 7, 9].indexOf(i) !== -1 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), boqBody])])]));
    var tb = boqBody;
    function drawBoq(c) {
      TK.clear(tb);
      tb.appendChild(h("tr", { className: "wf-sec" }, [h("td", { text: "0" }), h("td", { colspan: "5" }, [h("strong", { text: T("From your Quantity Takeoff (BOQ)") }), " ", h("a", { href: "#estimate/" + id + "/boq", className: "small", text: T("Open the BOQ") + " →" })]), h("td", { className: "tk-r tk-strong", text: money2(c.matBuy + c.labor + c.subs) }), h("td"), h("td"), h("td", { className: "tk-r tk-strong", text: money2(c.matBuy + c.labor + c.subs) }), h("td")]));
      var k = 0;
      CATS.forEach(function(cat) {
        var b = c.boqCat && c.boqCat[cat];
        if (!b || !(b.mat + b.lab + b.sub)) return;
        [["material", b.mat, ""], ["labor", b.lab, b.hrs ? TK.fixed(b.hrs, 1) + " HR" : ""], ["sub", b.sub, ""]].forEach(function(x) {
          if (!x[1]) return;
          k++;
          var rrow = h("tr", { className: "wf-ro" }, [h("td", { className: "small muted", text: "0." + k }), h("td", { text: T(cat) + " · " + T(x[0] === "material" ? "materials (BOM)" : x[0] === "labor" ? "labor" : "subcontracts & allowances") }), h("td", { className: "small", text: T(TYPES.filter(function(t) {
            return t[0] === x[0];
          })[0][1]) }), h("td", { className: "tk-r small muted", text: x[2] }), h("td"), h("td"), h("td", { className: "tk-r", text: money2(x[1]) }), h("td"), h("td", { className: "small muted", text: x[0] === "material" && tax ? "✓" : "" }), h("td", { className: "tk-r", text: money2(x[1]) }), h("td")]);
          if (TK.phoneRow) TK.phoneRow(rrow, { readonly: true, title: T(cat) + " · " + T(x[0] === "material" ? "materials (BOM)" : x[0] === "labor" ? "labor" : "subcontracts & allowances"), total: money2(x[1]), chips: [[T("Type"), T(TYPES.filter(function(t) {
            return t[0] === x[0];
          })[0][1])], [T("Hours"), x[2]]] });
          tb.appendChild(rrow);
        });
      });
    }
    cg.sections.forEach(function(sec, si) {
      var n = si + 1, open = !collapsed[sec.id];
      var subCell = h("td", { className: "tk-r tk-strong" }), qCell = h("td", { className: "tk-r tk-strong" });
      var nameIn = h("input", { type: "text", className: "wf-sec-name", value: sec.name, "aria-label": T("Section name"), "data-no-translate": "" });
      nameIn.addEventListener("change", function() {
        sec.name = nameIn.value.trim() || sec.name;
        on();
      });
      var catSel = TK.cell(sec.cat || "General", function(v) {
        sec.cat = v;
        on();
      }, { label: "Trade", options: CATS.map(function(x) {
        return [x, T(x)];
      }) });
      tb.appendChild(h("tr", { className: "wf-sec" }, [h("td", {}, [h("button", { type: "button", className: "wf-caret", "aria-expanded": String(open), "aria-label": T(open ? "Fold section" : "Open section"), text: (open ? "▾ " : "▸ ") + n, onclick: function() {
        collapsed[sec.id] = open;
        rerender();
      } })]), h("td", { colspan: "2" }, [nameIn]), h("td", { colspan: "3" }, [catSel]), subCell, h("td"), h("td"), qCell, h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove section"), text: "×", onclick: function() {
        if (sec.items.length && !window.confirm(T("Remove this section and its lines?"))) return;
        cg.sections.splice(cg.sections.indexOf(sec), 1);
        on();
        rerender();
      } })])]));
      sec._cells = { sub: subCell, quote: qCell };
      if (!open) return;
      sec.items.forEach(function(it, ii) {
        var totalCell = h("td", { className: "tk-r" }), quoteCell = h("td", { className: "tk-r tk-strong" });
        it._cells = { total: totalCell, quote: quoteCell };
        var desc = h("input", { type: "text", className: "wf-desc", value: it.desc || "", list: "wf-dl-" + (it.type === "labor" ? "labor" : it.type === "equipment" ? "equipment" : "material"), placeholder: T("Description"), "aria-label": T("Description"), "data-no-translate": "" });
        desc.addEventListener("change", function() {
          it.desc = desc.value.trim();
          if (it.type === "material") {
            var m = catalogue.filter(function(x) {
              return x.name === it.desc;
            })[0];
            if (m) {
              it.unit = m.unit;
              it.cost = TK.num(m.price);
              it.code = m.code;
              on();
              rerender();
              return;
            }
          }
          if (it.type === "labor") {
            var t = trades.filter(function(x) {
              return x.name === it.desc;
            })[0];
            if (t) {
              it.unit = "HR";
              it.cost = Math.round(TK.num(t.wage) * (1 + TK.num(t.burden) / 100) * 100) / 100;
              on();
              rerender();
              return;
            }
          }
          on();
        });
        var type = TK.cell(it.type, function(v) {
          it.type = v;
          if (v === "labor" && !it.unit) it.unit = "HR";
          on();
          rerender();
        }, { label: "Type", options: TYPES.map(function(x) {
          return [x[0], T(x[1])];
        }) });
        function num(key, label, step) {
          return TK.cell(it[key], function(v) {
            it[key] = v;
            on();
          }, { type: "number", label, step });
        }
        var unit = h("input", { type: "text", className: "wf-unit", value: it.unit || "", list: "wf-dl-units", "aria-label": T("Unit"), "data-no-translate": "" });
        unit.addEventListener("change", function() {
          it.unit = unit.value.trim().toUpperCase().slice(0, 8);
          on();
        });
        var taxCb = h("input", { type: "checkbox", checked: !!it.tax, "aria-label": T("Sales tax") });
        taxCb.addEventListener("change", function() {
          it.tax = taxCb.checked;
          on();
        });
        var qtyEl = num("qty", "Quantity"), costEl = num("cost", "Unit cost", "0.01"), mkEl = num("markup", "Markup %");
        var rmEl = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove line"), text: "×", onclick: function() {
          sec.items.splice(ii, 1);
          on();
          rerender();
        } });
        var lrow = h("tr", { className: "wf-line" }, [h("td", { className: "small muted", text: n + "." + (ii + 1) }), h("td", {}, [desc]), h("td", {}, [type]), h("td", { className: "tk-r" }, [qtyEl]), h("td", {}, [unit]), h("td", { className: "tk-r" }, [costEl]), totalCell, h("td", { className: "tk-r" }, [mkEl]), h("td", { className: "wf-c" }, [taxCb]), quoteCell, h("td", {}, [rmEl])]);
        function calc() {
          var ext = TK.num(it.qty) * TK.num(it.cost), mk = ext * TK.num(it.markup) / 100, tx = it.tax ? (ext + mk) * tax / 100 : 0;
          return { ext, quote: ext + mk + tx, tx, mk };
        }
        if (TK.phoneRow) TK.phoneRow(lrow, { title: it.desc || T("New line"), total: function() {
          return money2(calc().quote);
        }, totalLabel: T("Quote total"), totalSub: function() {
          return T("Total") + " " + money2(calc().ext) + (it.markup ? " + " + it.markup + "%" : "") + (it.tax ? " + " + T("tax") : "");
        }, rerender, remove: rmEl, removeLabel: T("Remove line"), chips: [[T("Type"), T((TYPES.filter(function(t) {
          return t[0] === it.type;
        })[0] || [0, ""])[1])], [T("Qty"), TK.num(it.qty) ? TK.fixed(TK.num(it.qty), TK.num(it.qty) % 1 ? 1 : 0) + " " + (it.unit || "") : ""], [T("Unit cost"), TK.num(it.cost) ? money2(TK.num(it.cost)) : ""], [T("Markup"), TK.num(it.markup) ? it.markup + "%" : ""], [T("Sales tax"), it.tax ? "✓" : ""]], fields: [{ el: desc, label: T("Description"), wide: true }, { el: type, label: T("Type"), wide: true }, { el: qtyEl, label: T("Quantity") }, { el: unit, label: T("Unit") }, { el: costEl, label: T("Unit cost") }, { el: mkEl, label: T("Markup %") }, { ro: function() {
          return money2(calc().ext);
        }, label: T("Total") }, { el: taxCb, label: T("Sales tax"), wide: true }] });
        tb.appendChild(lrow);
      });
      tb.appendChild(h("tr", { className: "wf-addrow" }, [h("td"), h("td", { colspan: "10" }, [TYPES.map(function(x) {
        return h("button", { type: "button", className: "btn-link small", text: "+ " + T(x[1]), onclick: function() {
          sec.items.push({ id: TK.uid(), desc: "", type: x[0], qty: 1, unit: x[0] === "labor" ? "HR" : x[0] === "equipment" ? "DAY" : x[0] === "material" ? "EA" : "LS", cost: 0, markup: 0, tax: x[0] === "material" });
          on();
          rerender();
          setTimeout(function() {
            var ins = body.querySelectorAll(".wf-desc");
            var last = [].filter.call(ins, function(i) {
              return !i.value;
            }).pop();
            if (last) last.focus();
          }, 30);
        } });
      })].reduce(function(a, b) {
        return a.concat(b);
      }, []))]));
    });
    if (!cg.sections.length) tb.appendChild(h("tr", {}, [h("td", { colspan: "11", className: "tk-empty", text: T("Add a section for equipment, extra labor or materials, subcontractor quotes, or press + General conditions.") })]));
    refreshers.push(function(c) {
      drawBoq(c);
      cg.sections.forEach(function(sec) {
        var sub = 0, q = 0;
        sec.items.forEach(function(it) {
          var ext = TK.num(it.qty) * TK.num(it.cost), mk = ext * TK.num(it.markup) / 100, tx = it.tax ? (ext + mk) * tax / 100 : 0;
          sub += ext;
          q += ext + mk + tx;
          if (it._cells) {
            it._cells.total.textContent = money2(ext);
            it._cells.quote.textContent = money2(ext + mk + tx);
          }
        });
        if (sec._cells) {
          sec._cells.sub.textContent = money2(sub);
          sec._cells.quote.textContent = money2(q);
        }
      });
      TK.clear(totals);
      var base = c.matBuy + c.labor + c.subs;
      totals.appendChild(TK.stat("From the takeoff", money(base), T("materials, labor, subs")));
      totals.appendChild(TK.stat("Costing lines", money(c.costDirect), Object.keys(c.costByType).filter(function(k) {
        return c.costByType[k];
      }).map(function(k) {
        return T(TYPES.filter(function(t) {
          return t[0] === k;
        })[0][1]) + " " + money(c.costByType[k]);
      }).join(" · ")));
      totals.appendChild(TK.stat("Line markups", money(c.costMarkup)));
      totals.appendChild(TK.stat("Direct cost", money(c.direct), T("before contingency, overhead and profit")));
    });
    var origDraw = drawBoq;
    drawBoq = function(c) {
      var keep = [].slice.call(tb.querySelectorAll("tr.wf-boq"));
      keep.forEach(function(r) {
        r.remove();
      });
      var frag = document.createDocumentFragment(), tmp = h("tbody");
      var saved = tb;
      tb = tmp;
      origDraw(c);
      tb = saved;
      [].slice.call(tmp.children).forEach(function(r) {
        r.classList.add("wf-boq");
        frag.appendChild(r);
      });
      saved.insertBefore(frag, saved.firstChild);
    };
    body.appendChild(h("p", { className: "tk-actions" }, [h("a", { className: "btn btn-secondary btn-sm", href: "#estimate/" + id + "/quotes", text: T("Quotes") + " →" }), " ", h("a", { className: "btn btn-primary btn-sm", href: "#estimate/" + id + "/summary", text: T("Next: Markup & summary") + " →" })]));
  };
  var Q_ST = [["received", "Received"], ["chosen", "Chosen"], ["declined", "Declined"]];
  var INC = [["mat", "Materials"], ["lab", "Labor"], ["eq", "Equipment"], ["permit", "Permits"], ["clean", "Cleanup"], ["tax", "Sales tax"]];
  TK.quotesStep = function(body, d, on, refreshers, rerender, id, o) {
    var qs = d.quotes = d.quotes || [];
    var CATS = o.CATS, c = TK.estimateCompute(d);
    qs.forEach(function(q) {
      if (!q.inc) q.inc = { mat: true, lab: q.kind !== "material", eq: false, permit: false, clean: false, tax: false };
    });
    function choose(cat, q) {
      qs.forEach(function(x) {
        if ((x.cat || "General") === cat && x.status === "chosen") x.status = "received";
      });
      if (q) q.status = "chosen";
      on();
      rerender();
    }
    function addQuote(cat) {
      qs.push({ id: TK.uid(), vendor: "", cat: cat || "General", kind: "sub", scope: "", amount: 0, date: TK.today(), valid: "", status: "received", inc: { mat: true, lab: true, eq: false, permit: false, clean: false, tax: false }, excl: "" });
      on();
      rerender();
    }
    var cats = [];
    qs.forEach(function(q) {
      var k = q.cat || "General";
      if (cats.indexOf(k) === -1) cats.push(k);
    });
    cats.sort(function(a, b) {
      return CATS.indexOf(a) - CATS.indexOf(b);
    });
    var adder = h("select", { className: "mp-add", "aria-label": T("Add a quote for a trade") }, [h("option", { value: "", text: "+ " + T("Add a quote for…") })].concat(CATS.map(function(k) {
      return h("option", { value: k, text: T(k) });
    })));
    adder.addEventListener("change", function() {
      if (adder.value) addQuote(adder.value);
    });
    var subbed = Object.keys(c.byQuote || {});
    var saveV = TK.dbSaveVendors ? TK.btn("⇧ " + T("Save vendors to database"), function() {
      TK.dbSaveVendors(qs).then(function(n) {
        TK.toast(T("Database:") + " " + n + " " + T("new companies; quote history updated."), "ok");
      });
    }) : null;
    if (TK.dbVendorList) body.appendChild(TK.dbVendorList());
    body.appendChild(card("Subcontractor & supplier quotes", [adder, saveV], [TK.about(`For each trade, compare your own price (self-perform, from the BOQ) with every quote you get, and check what each one includes: the lowest number isn't the best if it leaves out labor, equipment or permits. Choose one per trade. When you choose a subcontractor, that trade's own materials, labor and allowances come out of the price and the quote goes in, so nothing is counted twice; its BOQ rows stay for quantities and are marked "By subcontractor". A supplier's materials-only quote replaces just the materials. Choose "Self-perform" to switch back.`), h("div", { className: "tk-stats" }, [TK.stat("Trades with quotes", String(cats.length), qs.length + " " + T(qs.length === 1 ? "quote" : "quotes")), TK.stat("Subcontracted", String(subbed.length), subbed.map(function(k) {
      return T(k);
    }).join(", ") || T("none yet")), TK.stat("Quotes in the price", TK.money(c.quoteCost || 0, false), T("replacing the trades' own cost"))]), qs.length ? null : h("p", { className: "tk-empty", text: T('No quotes yet. Pick a trade in "Add a quote for…" and log the price you got from a subcontractor or supplier.') })]));
    cats.forEach(function(cat) {
      var mine = (c.selfCat || {})[cat] || { mat: 0, lab: 0, sub: 0 }, own = mine.mat + mine.lab + mine.sub;
      var list = qs.filter(function(q) {
        return (q.cat || "General") === cat;
      });
      var chosen = list.filter(function(q) {
        return q.status === "chosen";
      })[0];
      var full = list.filter(function(q) {
        return TK.num(q.amount) > 0 && q.kind !== "material";
      });
      var low = full.slice().sort(function(a, b) {
        return TK.num(a.amount) - TK.num(b.amount);
      })[0];
      var name = "wf-lv-" + cat.replace(/\W+/g, "");
      var tb = h("tbody");
      var ownRow = h("tr", { className: "wf-lv-own" + (!chosen ? " is-chosen" : "") }, [h("td", {}, [h("label", { className: "wf-lv-pick" }, [h("input", { type: "radio", name, checked: !chosen, onchange: function() {
        choose(cat, null);
      } }), h("strong", { text: T("Self-perform (our estimate)") })])]), h("td", { className: "small muted", text: T("Materials") + " " + TK.money(mine.mat, false) + " · " + T("Labor") + " " + TK.money(mine.lab, false) + (mine.sub ? " · " + T("Other") + " " + TK.money(mine.sub, false) : "") }), h("td", { className: "tk-r tk-strong", text: TK.money(own, false) }), h("td"), h("td", { colspan: "4" })]);
      tb.appendChild(ownRow);
      list.forEach(function(q) {
        function f(key, opts) {
          var el = TK.cell(q[key] || "", function(v) {
            q[key] = v;
            on();
          }, opts);
          if (opts && opts.redraw) el.addEventListener("change", rerender);
          if (key === "vendor") el.setAttribute("list", "db-vendors");
          return el;
        }
        var amt = TK.num(q.amount), diff = own > 0 && amt > 0 ? amt - own : null;
        var expired = q.valid && q.valid < TK.today();
        var missing = q.kind !== "material" ? INC.filter(function(x) {
          return (x[0] === "mat" || x[0] === "lab") && !q.inc[x[0]];
        }) : [];
        var inc = h("div", { className: "wf-lv-inc" }, INC.map(function(x) {
          var cb = h("input", { type: "checkbox", checked: !!q.inc[x[0]] });
          cb.addEventListener("change", function() {
            q.inc[x[0]] = cb.checked;
            on();
            rerender();
          });
          return h("label", { className: "wf-lv-chip" + (q.inc[x[0]] ? " is-on" : "") }, [cb, T(x[1])]);
        }));
        tb.appendChild(h("tr", { className: q.status === "chosen" ? "is-chosen" : "" }, [h("td", {}, [h("label", { className: "wf-lv-pick" }, [h("input", { type: "radio", name, checked: q.status === "chosen", onchange: function() {
          choose(cat, q);
        } }), f("vendor", { label: "Vendor", placeholder: "Company" })]), h("div", { className: "wf-lv-sub" }, [f("kind", { label: "Kind", options: [["sub", T("Furnish & install")], ["material", T("Materials only")]], redraw: true }), low === q && full.length > 1 ? h("span", { className: "tk-tag is-ok", text: T("lowest") }) : null, expired ? h("span", { className: "tk-tag tk-late-text", text: T("expired") }) : null])]), h("td", {}, [inc, f("excl", { label: "Exclusions / notes", placeholder: T("Exclusions, clarifications") }), missing.length ? h("p", { className: "small tk-late-text", style: "margin:2px 0 0", text: T("Not included:") + " " + missing.map(function(x) {
          return T(x[1]);
        }).join(", ") + ". " + T("Add that cost before comparing.") }) : null]), h("td", { className: "tk-r" }, [f("amount", { type: "number", label: "Amount", redraw: true })]), h("td", { className: "tk-r " + (diff === null ? "" : diff > 0 ? "tk-late-text" : "wf-save"), text: diff === null ? "—" : (diff > 0 ? "+" : "−") + TK.money(Math.abs(diff), false) + (own ? " (" + (diff > 0 ? "+" : "−") + Math.round(Math.abs(diff) / own * 100) + "%)" : "") }), h("td", {}, [f("date", { type: "date", label: "Received" })]), h("td", {}, [f("valid", { type: "date", label: "Valid until" })]), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
          qs.splice(qs.indexOf(q), 1);
          on();
          rerender();
        } })])]));
      });
      body.appendChild(card(T(cat), [h("span", { className: "tk-gate-chip " + (chosen ? "is-ok" : ""), text: chosen ? T("By subcontractor:") + " " + (chosen.vendor || T("quote")) : T("Self-perform") }), TK.btn("+ " + T("Quote"), function() {
        addQuote(cat);
      })], [h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table wf-lv-table" }, [h("thead", {}, [h("tr", {}, ["Use", "Includes", "Amount", "vs ours", "Received", "Valid until", ""].map(function(x, i) {
        return h("th", { className: i === 2 || i === 3 ? "tk-r" : "", text: x ? T(x) : "" });
      }))]), tb])])], "wf-lv"));
    });
  };
  var FLOW = ["draft", "review", "approved", "submitted", "won"];
  TK.reviewStep = function(body, d, on, refreshers, rerender, id) {
    var box = h("div", {}, [h("p", { className: "muted", text: T("Loading…") })]);
    body.appendChild(box);
    var G = TK.estimateGate;
    function post(payload, btn) {
      if (btn) btn.disabled = true;
      payload.total = TK.estimateCompute(d).selling;
      TK.flush().then(function() {
        return TK.api("/api/toolkit/estimate/" + encodeURIComponent(id) + "/gate", { method: "POST", body: payload });
      }).then(function(r) {
        d.gate = r.gate;
        TK.toast(T("Saved."), "ok");
        TK.go("#estimate/" + id + "/review");
        setTimeout(function() {
          rerender();
        }, 0);
      }, function(e) {
        if (btn) btn.disabled = false;
        TK.toast(e.message, "error");
      });
    }
    TK.api("/api/toolkit/estimate/" + encodeURIComponent(id) + "/gate").then(function(r) {
      TK.clear(box);
      var g = r.gate || { status: "draft" }, st = g.status || "draft", me = r.me, price = TK.estimateCompute(d).selling;
      d.gate = g;
      box.appendChild(h("ol", { className: "wf-flow", "aria-label": T("Bid status") }, FLOW.concat(st === "lost" ? [] : []).map(function(k, i) {
        var idx = FLOW.indexOf(st === "lost" ? "submitted" : st), done = i < idx || st === "won" && k === "won";
        var label = k === "won" && st === "lost" ? "Lost" : G[k][0];
        return h("li", { className: (done ? "is-done" : "") + (i === idx ? " is-now" : "") + (k === "won" && st === "lost" ? " is-lost" : "") }, [h("span", { className: "wf-dot", text: done ? "✓" : String(i + 1) }), T(label)]);
      })));
      box.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Bid price", money(price), d.markups ? T("contingency, overhead and profit included") : ""), TK.stat("Status", T(G[st][0]), g.updatedAt ? new Date(g.updatedAt).toLocaleDateString() : "", st === "lost" ? "tk-stat-bad" : ""), d.bid && d.bid.due ? TK.stat("Bid due", (/* @__PURE__ */ new Date(d.bid.due + "T12:00:00")).toLocaleDateString(), d.bid.dueTime || "") : null]));
      var act = h("div");
      box.appendChild(act);
      var canEdit = me.access !== "view";
      if (st === "draft") {
        var pmOpts = r.pms.map(function(p) {
          return [p.id, p.name + " · PM"];
        }).concat([["", T("I'll review it myself (working alone)")]]);
        var who = TK.cell(r.pms[0] ? r.pms[0].id : "", function() {
        }, { label: "Reviewer", options: pmOpts });
        var note = h("textarea", { rows: 2, className: "tk-ea-msg", placeholder: T("Anything the PM should look at (optional)"), "aria-label": T("Note") });
        var lastChanges = g.review && g.review.decision === "changes" ? h("p", { className: "tk-tip tk-late-text" }, [h("strong", { text: T("Changes requested:") + " " }), h("span", { "data-no-translate": "", text: g.review.note || "" })]) : null;
        var reqBtn = TK.btn("Request PM review", function() {
          post({ action: "request_review", reviewerId: who.value || null, note: note.value }, reqBtn);
        }, "btn btn-primary btn-sm");
        act.appendChild(card("1 · " + T("PM bid review"), [], [lastChanges, h("p", { className: "small", text: "Before the bid goes out, the project manager checks constructability, crew durations and site logistics, and signs it off." }), r.pms.length ? null : h("p", { className: "small muted", text: "To have a teammate review it: 👥 Share this estimate and set their role to PM." }), h("div", { className: "wf-row" }, [h("label", { className: "wf-f" }, [h("span", { className: "small", text: T("Reviewer") }), who])]), note, canEdit ? h("div", { className: "tk-add-row" }, [reqBtn]) : null]));
      }
      if (st === "review") {
        var rv = g.review || {};
        var lines = [h("p", { className: "small" }, [T("Requested by") + " ", h("b", { "data-no-translate": "", text: rv.requestedByName || "" }), " · " + new Date(rv.requestedAt).toLocaleString() + " · " + T("Reviewer:") + " ", h("b", { "data-no-translate": "", text: rv.reviewerName || "" }), rv.self ? " (" + T("self-review") + ")" : ""])];
        if (me.canReview) {
          var checks = { constructability: false, durations: false, logistics: false };
          var box2 = h("div", { className: "wf-checks" }, [["constructability", "Constructability: the work can be built as drawn and priced"], ["durations", "Crew durations make sense (see the master schedule)"], ["logistics", "Site logistics: access, staging and parking work (see the site inspection)"]].map(function(x) {
            var cb = h("input", { type: "checkbox" });
            cb.addEventListener("change", function() {
              checks[x[0]] = cb.checked;
            });
            return h("label", { className: "wf-check" }, [cb, h("span", { text: T(x[1]) })]);
          }));
          var rnote = h("textarea", { rows: 2, className: "tk-ea-msg", placeholder: T("Notes for the estimator"), "aria-label": T("Notes") });
          var okBtn = TK.btn("✓ " + T("Sign off the bid"), function() {
            post({ action: "approve", checks, note: rnote.value }, okBtn);
          }, "btn btn-primary btn-sm");
          var noBtn = TK.btn("Request changes", function() {
            post({ action: "changes", checks, note: rnote.value }, noBtn);
          });
          lines.push(box2, h("p", { className: "small" }, [h("a", { href: "#estimate/" + id + "/schedule", text: T("Open the master schedule") }), " · ", h("a", { href: "#estimate/" + id + "/project", text: T("Open the site inspection") }), " · ", h("a", { href: "#estimate/" + id + "/summary", text: T("Open the summary") })]), rnote, h("div", { className: "tk-add-row" }, [okBtn, noBtn]));
        } else lines.push(h("p", { className: "tk-tip", text: T("Waiting for the PM's sign-off. They got a notification.") }));
        act.appendChild(card("1 · " + T("PM bid review"), [], lines));
      }
      if (st === "approved") {
        var rv2 = g.review || {};
        var changed = rv2.total && Math.abs(rv2.total - price) > 1;
        var sub = { date: TK.today(), to: d.bid && d.bid.to || "", method: "Email", followUp: "" };
        var subBtn = TK.btn("Mark as submitted", function() {
          post({ action: "submit", date: sub.date, to: sub.to, method: sub.method, followUp: sub.followUp }, subBtn);
        }, "btn btn-primary btn-sm");
        act.appendChild(card("2 · " + T("Submit the bid"), [], [h("p", { className: "small" }, ["✓ " + T("Signed off by") + " ", h("b", { "data-no-translate": "", text: rv2.byName || "" }), " · " + (rv2.at ? new Date(rv2.at).toLocaleString() : "") + (rv2.self ? " (" + T("self-review") + ")" : "")]), rv2.note ? h("p", { className: "small muted", "data-no-translate": "", text: rv2.note }) : null, changed ? h("p", { className: "tk-tip tk-late-text", text: T("The price changed after the sign-off") + " (" + money(rv2.total) + " → " + money(price) + "). " + T("Ask for a new review before submitting.") }) : null, h("div", { className: "tk-form tk-form-compact" }, [TK.field("Submitted on", sub.date, function(v) {
          sub.date = v;
        }, { type: "date" }), TK.field("Submitted to", sub.to, function(v) {
          sub.to = v;
        }), TK.field("How", sub.method, function(v) {
          sub.method = v;
        }, { options: ["Email", "Bid portal", "Hand delivered", "Mail / courier"] }), TK.field("Follow up on", sub.followUp, function(v) {
          sub.followUp = v;
        }, { type: "date" })]), canEdit ? h("div", { className: "tk-add-row" }, [subBtn, changed ? TK.btn("Request a new review", function() {
          post({ action: "request_review", reviewerId: rv2.reviewerId || null });
        }) : null]) : null]));
      }
      if (st === "submitted") {
        var sm = g.submission || {};
        var res = { date: TK.today(), reason: "", winner: "", amount: "" };
        var wonBtn = TK.btn("🏆 " + T("We won"), function() {
          post({ action: "won", date: res.date, reason: res.reason }, wonBtn);
        }, "btn btn-primary btn-sm");
        var lostBtn = TK.btn(T("We lost"), function() {
          post({ action: "lost", date: res.date, reason: res.reason, winner: res.winner, amount: res.amount }, lostBtn);
        });
        act.appendChild(card("3 · " + T("Result"), [], [h("p", { className: "small" }, [T("Submitted") + " " + (sm.date || "") + " " + T("to") + " ", h("b", { "data-no-translate": "", text: sm.to || "—" }), " · " + T(sm.method || "") + " · " + money(sm.amount || price) + (sm.followUp ? " · " + T("follow up on") + " " + sm.followUp : "")]), h("div", { className: "tk-form tk-form-compact" }, [TK.field("Result date", res.date, function(v) {
          res.date = v;
        }, { type: "date" }), TK.field("Notes / reason", res.reason, function(v) {
          res.reason = v;
        }), TK.field("Winning bidder (if lost)", res.winner, function(v) {
          res.winner = v;
        }), TK.field("Winning amount (if known)", res.amount, function(v) {
          res.amount = v;
        }, { type: "number" })]), canEdit ? h("div", { className: "tk-add-row" }, [wonBtn, lostBtn]) : null]));
      }
      if (st === "won") act.appendChild(card("🏆 " + T("Won"), [], [h("p", { text: g.handover ? T("Handed over to the PM. The project has the control budget, buyout and mobilization lists.") : T("Congratulations! Next: hand the job over to the project manager. This locks the baseline and creates the control budget, buyout list and mobilization checklist.") }), h("div", { className: "tk-add-row" }, [g.handover ? h("a", { className: "btn btn-primary btn-sm", href: "#project/" + g.handover.projectId + "/budget", text: T("Open the project") + " →" }) : h("a", { className: "btn btn-primary btn-sm", href: "#estimate/" + id + "/handover", text: "🤝 " + T("Award & handover") + " →" }), h("a", { className: "btn btn-secondary btn-sm", href: "#estimate/" + id + "/schedule", text: T("Master schedule") })])]));
      if (st === "lost") act.appendChild(card(T("Lost"), [], [h("p", { className: "small", "data-no-translate": "", text: [g.result && g.result.winner ? T("Winner:") + " " + g.result.winner : "", g.result && g.result.amount ? money(g.result.amount) : "", g.result && g.result.reason || ""].filter(Boolean).join(" · ") || T("No details.") })]));
      if (st !== "draft" && (me.jobRole === "owner" || me.jobRole === "estimator")) act.appendChild(h("p", { className: "small" }, [h("button", { type: "button", className: "btn-link small", text: T("Reopen as a draft"), onclick: function() {
        if (window.confirm(T("Reopen this bid as a draft? The history is kept."))) post({ action: "reopen" });
      } })]));
      var hist = h("ul", { className: "wf-hist" }, r.events.map(function(e) {
        var lbl = { review_requested: "Review requested", review_approved: "Signed off by the PM", review_changes: "Changes requested", submitted: "Submitted", submit: "Submitted", won: "Won", lost: "Lost", reopened: "Reopened as a draft", handed_over: "Handed over to the PM" }[e.action] || e.action;
        return h("li", {}, [h("b", { text: T(lbl) }), " · ", h("span", { "data-no-translate": "", text: e.by }), " · " + new Date(e.at).toLocaleString(), e.note ? h("div", { className: "small muted", "data-no-translate": "", text: e.note }) : null]);
      }));
      box.appendChild(card("History", [], [r.events.length ? hist : h("p", { className: "small muted", text: T("Nothing yet.") })]));
    }, function(e) {
      TK.clear(box).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
})();
