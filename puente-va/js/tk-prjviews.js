(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, num = TK.num, money = TK.money;
  var r2 = function(n) {
    return Math.round(n * 100) / 100;
  };
  var V = TK.projectTabViews = {};
  function invSub(iv) {
    return (iv.lines || []).reduce(function(s, l) {
      return s + num(l.qty) * num(l.price);
    }, 0);
  }
  TK.invoiceTotal = function(iv) {
    var net = invSub(iv) - num(iv.discount);
    return r2(net + net * num(iv.vatRate) / 100);
  };
  TK.estimateSnapshot = function(data) {
    var d = JSON.parse(JSON.stringify(data));
    if (TK.takeoffSync) {
      try {
        TK.takeoffSync(d);
      } catch (e) {
      }
    }
    var c = TK.estimateCompute(d);
    var trades = Object.keys(c.byTrade || {}).map(function(k) {
      var t = c.byTrade[k];
      return { name: t.name, hours: r2(num(t.hours)), rate: r2(num(t.rate)), cost: r2(num(t.cost)) };
    }).filter(function(t) {
      return t.hours > 0 || t.cost > 0;
    });
    var staff = (d.staff || []).map(function(s) {
      var hrs = num(s.qty) * num(s.weeks) * num(s.hpw);
      return { role: s.role, qty: num(s.qty), weeks: num(s.weeks), hpw: num(s.hpw), rate: num(s.rate), hours: r2(hrs), cost: r2(hrs * num(s.rate)) };
    });
    return { at: (/* @__PURE__ */ new Date()).toISOString(), price: { direct: r2(c.direct), cont: r2(c.cont), oh: r2(c.oh), profit: r2(c.profit), tax: r2(c.tax), selling: r2(c.selling) }, trades, staff };
  };
  function withSnap(p, on, cb, fail) {
    if (p.snap) {
      cb(p.snap);
      return;
    }
    var est = p.job && p.job.estimateId;
    if (!est) {
      fail(T("This project didn't come from an estimate, so there is no estimate data to show."));
      return;
    }
    TK.load("estimate", est).then(function(r) {
      p.snap = TK.estimateSnapshot(r.doc.data);
      on();
      cb(p.snap);
    }, function() {
      fail(T("The estimate this job came from can't be opened here. Ask its owner to press Update the project."));
    });
  }
  function tbl(heads, rows, rightFrom) {
    return h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, heads.map(function(x, i) {
      return h("th", { className: i >= rightFrom ? "tk-r" : "", text: T(x) });
    }))]), h("tbody", {}, rows)])]);
  }
  var td = function(t, r, strong) {
    return h("td", { className: (r ? "tk-r" : "") + (strong ? " tk-strong" : ""), "data-no-translate": "", text: t });
  };
  function card(title, kids, actions) {
    return TK.barCard(title, actions || [], kids);
  }
  V.contract = function(body, p, on, rerender, id) {
    var pr = p.invoices || [], sums = { collected: 0, pending: 0 };
    pr.forEach(function(iv) {
      sums[iv.status === "collected" ? "collected" : "pending"] += TK.invoiceTotal(iv);
    });
    var contract = num(p.contract);
    body.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Contract amount", money(contract, false), p.job && p.job.baseline ? T("estimate") + " " + money(p.job.baseline.selling, false) : ""), TK.stat("Collected", money(sums.collected, false), ""), TK.stat("Pending billing", money(sums.pending, false), ""), TK.stat("Remaining balance", money(contract - sums.collected, false), T("contract minus collected"))]));
    var info = h("div", { className: "tk-form tk-form-compact" }, [TK.field("Project", p.name, function(v) {
      p.name = v;
      on();
    }, { cls: "tk-field-2" }), TK.field("Client", p.client, function(v) {
      p.client = v;
      on();
    }), TK.field("Address", p.address, function(v) {
      p.address = v;
      on();
    }, { cls: "tk-field-2" }), TK.field("Start", p.start, function(v) {
      p.start = v;
      on();
    }, { type: "date" }), TK.field("Finish", p.end, function(v) {
      p.end = v;
      on();
    }, { type: "date" }), TK.field("Contract amount", p.contract, function(v, inp) {
      p.contract = inp.value === "" ? 0 : num(inp.value);
      on();
      rerender();
    }, { type: "number" })]);
    body.appendChild(card("Contract details", [info]));
    var box = h("div");
    body.appendChild(box);
    withSnap(p, on, function(s) {
      var x = s.price, rows = [["Direct cost (materials, labor, subcontracts)", x.direct], ["Contingency", x.cont], ["Overhead", x.oh], ["Profit", x.profit], ["Tax", x.tax]].map(function(r) {
        return h("tr", {}, [h("td", { text: T(r[0]) }), td(money(r[1]), true)]);
      });
      rows.push(h("tr", { className: "tk-total" }, [h("td", { className: "tk-strong", text: T("Contract price per the estimate") }), td(money(x.selling), true, true)]));
      box.appendChild(card("How the price is made up", [tbl(["Part", "Amount"], rows, 1), h("p", { className: "small muted", text: T("Saved from the estimate when it was exported.") })]));
    }, function(msg) {
      box.appendChild(h("p", { className: "tk-empty", text: msg }));
    });
    if (p.job && p.job.estimateId) body.appendChild(h("p", { className: "small" }, [h("a", { href: "#estimate/" + p.job.estimateId + "/summary", text: "↗ " + T("Open the estimate this job came from") })]));
  };
  function noScope(body, p) {
    body.appendChild(h("p", { className: "tk-empty", text: p.job && p.job.estimateId ? T("This project has no scope yet. Open its estimate → Preview → Update the project.") : T("This project didn't come from an estimate, so it has no BOQ or BOM.") }));
  }
  V.boq = function(body, p) {
    var sc = p.scope || [];
    if (!sc.length) {
      noScope(body, p);
      return;
    }
    var rows = [], cat = null, total = 0;
    sc.forEach(function(l) {
      if (l.cat !== cat) {
        cat = l.cat;
        rows.push(h("tr", { className: "tk-group" }, [h("td", { colspan: "5", text: T(cat || "General") })]));
      }
      total += num(l.total);
      rows.push(h("tr", {}, [td(l.name), td(String(r2(num(l.qty))), true), td(l.unit || "", false), td(l.bySub ? T("Subcontracted") + (l.bySub !== true && l.bySub ? ": " + l.bySub : "") : T("In-house"), false), td(money(num(l.total)), true)]));
    });
    rows.push(h("tr", { className: "tk-total" }, [h("td", { colspan: "4", className: "tk-strong", text: T("Total direct cost") }), td(money(total), true, true)]));
    body.appendChild(card("BOQ — bill of quantities", [h("div", { className: "tk-print" }, [tbl(["Item", "Qty", "Unit", "Done by", "Cost"], rows, 4)])], [TK.btn(T("Print"), function() {
      TK.printNow();
    })]));
  };
  V.bom = function(body, p) {
    var sc = p.scope || [], map = {}, order = [];
    sc.forEach(function(l) {
      (l.materials || []).forEach(function(m) {
        var k = m.code || m.name;
        if (!map[k]) {
          map[k] = { name: m.name, unit: m.unit, qty: 0, cost: 0, supplier: m.supplier || "", done: true };
          order.push(k);
        }
        var o = map[k];
        o.qty += num(m.qty);
        o.cost += num(m.cost);
        if (!m.done) o.done = false;
      });
    });
    if (!order.length) {
      noScope(body, p);
      return;
    }
    var total = 0, rows = order.map(function(k) {
      var o = map[k];
      total += o.cost;
      return h("tr", {}, [td(o.name), td(String(r2(o.qty)), true), td(o.unit || ""), td(o.supplier), td(money(o.cost), true), td(o.done ? "✓" : "")]);
    });
    rows.push(h("tr", { className: "tk-total" }, [h("td", { colspan: "4", className: "tk-strong", text: T("Total materials") }), td(money(total), true, true), td("")]));
    body.appendChild(card("BOM — bill of materials", [h("div", { className: "tk-print" }, [tbl(["Material", "Qty", "Unit", "Supplier", "Cost", "Ordered"], rows, 4)]), h("p", { className: "small muted", text: T("Tick what you've ordered in Materials & orders.") })], [TK.btn(T("Print"), function() {
      TK.printNow();
    })]));
  };
  V.manpower = function(body, p, on) {
    var box = h("div");
    body.appendChild(box);
    withSnap(p, on, function(s) {
      if (!s.trades.length && !s.staff.length) {
        box.appendChild(h("p", { className: "tk-empty", text: T("The estimate has no manpower yet.") }));
        return;
      }
      var hrs = 0, cost = 0;
      var rows = s.trades.map(function(t) {
        hrs += t.hours;
        cost += t.cost;
        return h("tr", {}, [td(t.name), td(String(t.hours), true), td(money(t.rate), true), td(money(t.cost), true)]);
      });
      box.appendChild(card("Crews (from the BOQ)", [tbl(["Trade", "Hours", "Rate/hr", "Cost"], rows, 1)]));
      if (s.staff.length) {
        var rs = s.staff.map(function(x) {
          hrs += x.hours;
          cost += x.cost;
          return h("tr", {}, [td(x.role), td(x.qty + " × " + x.weeks + " " + T("weeks") + " × " + x.hpw + " " + T("h")), td(String(x.hours), true), td(money(x.rate), true), td(money(x.cost), true)]);
        });
        box.appendChild(card("Site staff", [tbl(["Role", "Plan", "Hours", "Rate/hr", "Cost"], rs, 2)]));
      }
      box.appendChild(h("p", { className: "tk-tip small" }, [h("strong", { text: T("Total manpower") + ": " }), r2(hrs) + " " + T("hours") + " · " + money(cost)]));
    }, function(msg) {
      box.appendChild(h("p", { className: "tk-empty", text: msg }));
    });
  };
  V.expenses = function(body, p, on, rerender, id) {
    var host = h("div");
    body.appendChild(host);
    if (body.closest(".tk-readonly")) {
      host.appendChild(h("p", { className: "tk-empty", text: T("Only the owner can open the expense tracker.") }));
      return;
    }
    host.appendChild(h("p", { className: "muted", text: T("Loading…") }));
    function open(tid) {
      if (p.trackerId !== tid) {
        p.trackerId = tid;
        on();
      }
      TK.clear(host);
      host.appendChild(h("p", { className: "small muted", text: T("This is the project's expense tracker. Its contract amounts come from the project; Collected and Pending come from the invoices.") }));
      var inner = h("div");
      host.appendChild(inner);
      TK.views.expense(inner, [tid, "embed"]);
    }
    function askName() {
      TK.clear(host);
      var def = (p.name || T("Project")) + " — " + T("expenses");
      var nameIn = h("input", { type: "text", maxlength: "120", value: def, "aria-label": T("Tracker name"), id: "prj-trk-name" });
      var go = TK.btn(T("Create expense tracker"), function() {
        go.disabled = true;
        var tid = TK.uid(), d = TK.trackerFromProject(p, id), rows = d.sections[0].rows;
        d.name = nameIn.value.trim() || def;
        d.summary = { budget: r2(rows.reduce(function(s, r) {
          return s + num(r.budget);
        }, 0)), actual: 0, under: 0, rows: rows.length, projectId: id };
        TK.save("tracker", tid, d.name, d);
        p.trackerId = tid;
        on();
        TK.flush().then(function() {
          open(tid);
        }, function(e) {
          go.disabled = false;
          TK.toast(e.message, "error");
        });
      }, "btn btn-primary");
      nameIn.addEventListener("keydown", function(e) {
        if (e.key === "Enter") {
          e.preventDefault();
          go.click();
        }
      });
      host.appendChild(h("section", { className: "tk-card" }, [h("h3", { className: "tk-card-title", text: T("Create this project's expense tracker") }), h("p", { className: "small muted", text: T("Its budget comes from the project's contract. Name it first; you can rename it later from the ⋯ menu.") }), h("div", { className: "field" }, [h("label", { for: "prj-trk-name", text: T("Tracker name") }), nameIn]), go]));
      nameIn.focus();
      nameIn.select();
    }
    TK.list("tracker").then(function(res) {
      var hit = res.docs.filter(function(x) {
        return x.id === p.trackerId || x.summary && x.summary.projectId === id;
      })[0];
      if (hit) open(hit.id);
      else askName();
    }, function(e) {
      TK.clear(host).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
  function nextNo(list) {
    var n = list.reduce(function(m, iv) {
      var x = parseInt(String(iv.no || "").replace(/\D/g, ""), 10);
      return x > m ? x : m;
    }, 0) + 1;
    return "INV-" + String(n).padStart(3, "0");
  }
  function plusDays(iso, n) {
    var d = /* @__PURE__ */ new Date(iso + "T00:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function lines(a) {
    return String(a || "").split("\n").filter(function(x) {
      return x.trim();
    });
  }
  function invoiceDoc(iv) {
    var sub = invSub(iv), net = sub - num(iv.discount), vat = net * num(iv.vatRate) / 100;
    var col = function(title, name, addr, cls) {
      return h("div", { className: "inv-col " + (cls || "") }, [h("strong", { text: title }), h("div", { "data-no-translate": "", text: name || "" })].concat(lines(addr).map(function(x) {
        return h("div", { "data-no-translate": "", text: x });
      })));
    };
    var rows = (iv.lines || []).map(function(l) {
      return h("tr", {}, [h("td", { "data-no-translate": "", text: l.desc }), h("td", { className: "r", text: String(num(l.qty)) }), h("td", { className: "r", text: money(num(l.price)) }), h("td", { className: "r", text: money(num(l.qty) * num(l.price)) })]);
    });
    var tot = function(k, v, big) {
      return h("div", { className: "inv-tot" + (big ? " is-big" : "") }, [h("span", { text: k }), h("span", { text: v })]);
    };
    return h("div", { className: "inv-doc tk-print", "data-no-translate": "" }, [h("div", { className: "inv-band" }), h("h2", { className: "inv-title", text: "Invoice" }), h("div", { className: "inv-cols" }, [col("From", iv.from && iv.from.name, iv.from && iv.from.address), col("Invoice to:", iv.to && iv.to.name, iv.to && iv.to.address, "is-mid"), h("div", { className: "inv-col is-right" }, [h("strong", { text: "Invoice #" }), h("div", { text: iv.no }), h("strong", { className: "inv-gap", text: "Date of invoice" }), h("div", { text: TK.fmtDay(iv.date) }), iv.due ? h("strong", { className: "inv-gap", text: "Due date" }) : null, iv.due ? h("div", { text: TK.fmtDay(iv.due) }) : null])]), h("table", { className: "inv-lines" }, [h("thead", {}, [h("tr", {}, ["Description", "Qty", "Price", "Amount"].map(function(x, i) {
      return h("th", { className: i ? "r" : "", text: x });
    }))]), h("tbody", {}, rows)]), h("div", { className: "inv-totals" }, [tot("Subtotal:", money(sub), true), num(iv.discount) ? tot("Discount:", "-" + money(num(iv.discount))) : null, tot("VAT / tax rate:", num(iv.vatRate) + "%"), tot("VAT / tax:", money(vat)), tot("Invoice Total", money(net + vat), true)]), h("div", { className: "inv-notes" }, [h("strong", { text: "Notes:" }), h("div", { text: iv.notes || "" })]), h("div", { className: "inv-notes" }, [h("strong", { text: "Terms and conditions:" }), h("div", { text: iv.terms || "" })]), h("div", { className: "inv-band is-foot" }, [iv.status === "collected" ? "PAID" + (iv.collectedAt ? " · " + TK.fmtDay(iv.collectedAt) : "") : ""])]);
  }
  TK.overInvoiced = function(contract, invoiced) {
    contract = num(contract);
    invoiced = num(invoiced);
    if (!(contract > 0) || invoiced <= contract + 5e-3) return null;
    return h("div", { className: "tk-warnbar", role: "alert" }, [h("strong", { text: T("Invoices are over the contract.") }), " " + T("You have invoiced") + " " + TK.money(invoiced) + ", " + TK.money(invoiced - contract) + " " + T("more than the contract amount of") + " " + TK.money(contract) + ". " + T("Check the invoices, or update the contract amount if it changed.")]);
  };
  V.invoices = function(body, p, on, rerender, id) {
    p.invoices = Array.isArray(p.invoices) ? p.invoices : [];
    var ro = !!body.closest(".tk-readonly"), contract = num(p.contract);
    var sums = { collected: 0, pending: 0 };
    p.invoices.forEach(function(iv) {
      sums[iv.status === "collected" ? "collected" : "pending"] += TK.invoiceTotal(iv);
    });
    body.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Contract amount", money(contract, false), ""), TK.stat("Invoiced", money(sums.collected + sums.pending, false), p.invoices.length + " " + T("invoices")), TK.stat("Collected", money(sums.collected, false), "", sums.collected ? "tk-stat-ok" : null), TK.stat("Pending billing", money(sums.pending, false), T("waiting to be paid"), sums.pending ? "tk-warn" : null), TK.stat("Remaining balance", money(contract - sums.collected, false), T("not yet to be collected"))]));
    var overWarn = TK.overInvoiced(contract, sums.collected + sums.pending);
    if (overWarn) body.appendChild(overWarn);
    var box = h("div");
    body.appendChild(box);
    function list() {
      TK.clear(box);
      var acts = ro ? [] : [TK.btn("+ " + T("Generate invoice"), function() {
        edit(null);
      }, "btn btn-primary btn-sm")];
      var rows = p.invoices.slice().sort(function(a, b) {
        return String(b.date).localeCompare(String(a.date));
      }).map(function(iv) {
        var paid = iv.status === "collected";
        return h("div", { className: "tk-row-link" }, [h("div", { style: "flex:1" }, [h("strong", { "data-no-translate": "", text: iv.no }), " ", h("span", { className: "tk-tag " + (paid ? "tkx-under" : "tkx-over"), text: paid ? T("Collected") : T("Pending") }), h("div", { className: "small muted", "data-no-translate": "", text: TK.fmtDay(iv.date) + (iv.due ? " · " + T("due") + " " + TK.fmtDay(iv.due) : "") + (paid && iv.collectedAt ? " · " + T("collected") + " " + TK.fmtDay(iv.collectedAt) : "") })]), h("strong", { "data-no-translate": "", text: TK.invoiceFmt(iv)(TK.invoiceTotal(iv)) }), h("div", { className: "tk-actions" }, [TK.btn(T("View"), function() {
          view(iv);
        })].concat(ro ? [] : [TK.btn(paid ? T("Back to pending") : "✓ " + T("Mark as collected"), function() {
          iv.status = paid ? "pending" : "collected";
          iv.collectedAt = paid ? "" : TK.today();
          on();
          rerender();
        }, paid ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm"), TK.btn(T("Edit"), function() {
          edit(iv);
        }), h("button", { type: "button", className: "tk-x", "aria-label": T("Delete"), text: "×", onclick: function() {
          if (!TK.confirmDelete(iv.no)) return;
          p.invoices.splice(p.invoices.indexOf(iv), 1);
          on();
          rerender();
        } })]))]);
      });
      box.appendChild(card("Invoices", rows.length ? rows : [h("p", { className: "tk-empty", text: T("No invoices yet. Press + Generate invoice. A new invoice starts as Pending; press Mark as collected when the client pays.") })], acts));
      box.appendChild(h("p", { className: "tk-tip small", text: T("Collected and Pending feed the project's expense tracker.") }));
    }
    function view(iv) {
      TK.clear(box);
      box.appendChild(card("Invoice", [TK.invoiceDoc(iv)], [TK.btn("← " + T("All invoices"), list), TK.btn("🖨 " + T("Print / Save as PDF"), function() {
        TK.printNow();
      }, "btn btn-primary btn-sm")]));
    }
    function edit(old) {
      TK.invoiceEditor({ box, p, old, contract, nextNo: nextNo(p.invoices), on, rerender, list });
    }
    list();
  };
})();
(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, num = TK.num, money = TK.money;
  TK.views.invoices = function(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Invoices" }), h("p", { className: "tk-sub", text: "Every project with what has been invoiced, what is pending and what is collected. Open a project to generate an invoice." })])]));
    var area = h("div", {}, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(area);
    TK.list("project").then(function(res) {
      TK.clear(area);
      var all = res.docs.filter(function(d) {
        return d.data;
      });
      if (!all.length) {
        area.appendChild(h("p", { className: "tk-empty", text: T("No projects yet. Export an approved estimate to Projects first.") }));
        return;
      }
      var tot = { contract: 0, collected: 0, pending: 0 };
      var cards = all.map(function(x) {
        var p = x.data, inv = p.invoices || [], c = 0, pe = 0;
        inv.forEach(function(iv) {
          var t = TK.invoiceTotal(iv);
          if (iv.status === "collected") c += t;
          else pe += t;
        });
        tot.contract += num(p.contract);
        tot.collected += c;
        tot.pending += pe;
        return h("div", { className: "tk-row-link" }, [h("a", { href: "#project/" + x.id + "/invoices", style: "flex:1;text-decoration:none;color:inherit" }, [h("strong", { "data-no-translate": "", text: p.name }), h("div", { className: "small muted", "data-no-translate": "", text: p.client || "" }), h("div", { className: "tkx-chips" }, [h("span", { className: "tk-tag", text: T("Contract amount") + " " + money(num(p.contract), false) }), h("span", { className: "tk-tag tkx-under", text: T("Collected") + " " + money(c, false) }), h("span", { className: "tk-tag " + (pe ? "tkx-over" : ""), text: T("Pending billing") + " " + money(pe, false) }), h("span", { className: "tk-tag", text: T("Remaining balance") + " " + money(num(p.contract) - c, false) }), h("span", { className: "tk-tag", text: inv.length + " " + T("invoices") })])]), h("div", { className: "tk-actions" }, [h("a", { className: "btn btn-primary btn-sm", href: "#project/" + x.id + "/invoices", text: inv.length ? T("Open invoices") : "+ " + T("Generate invoice") })])]);
      });
      var pend = [];
      all.forEach(function(x) {
        (x.data.invoices || []).forEach(function(iv) {
          if (iv.status !== "collected") pend.push({ x, iv });
        });
      });
      var pendBox = h("div");
      function drawPending() {
        TK.clear(pendBox);
        if (!pend.length) return;
        pendBox.appendChild(h("section", { className: "tk-card" }, [h("h3", { className: "tk-card-title", text: T("Pending billing") + " — " + T("invoices waiting to be paid") })].concat(pend.map(function(e) {
          return h("div", { className: "tk-row-link" }, [h("a", { href: "#project/" + e.x.id + "/invoices", style: "flex:1;text-decoration:none;color:inherit" }, [h("strong", { "data-no-translate": "", text: e.iv.no }), " ", h("span", { className: "small muted", "data-no-translate": "", text: "· " + e.x.data.name })]), h("strong", { "data-no-translate": "", text: money(TK.invoiceTotal(e.iv)) }), TK.btn("✓ " + T("Mark as collected"), function() {
            e.iv.status = "collected";
            e.iv.collectedAt = TK.today();
            TK.save("project", e.x.id, e.x.data.name, e.x.data);
            TK.toast(T("Marked as collected."), "ok");
            TK.clear(root);
            TK.views.invoices(root);
          }, "btn btn-primary btn-sm")]);
        }))));
      }
      drawPending();
      area.appendChild(pendBox);
      area.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Contract amount", money(tot.contract, false), all.length + " " + T("projects")), TK.stat("Collected", money(tot.collected, false), ""), TK.stat("Pending billing", money(tot.pending, false), ""), TK.stat("Remaining balance", money(tot.contract - tot.collected, false), "")]));
      cards.forEach(function(c) {
        area.appendChild(c);
      });
    }, function(e) {
      TK.clear(area).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
})();
(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, money = TK.money;
  TK.importEstimateDialog = function() {
    var list = h("div", { className: "tk-list" }, [h("p", { className: "muted", text: T("Loading your estimates…") })]);
    var dlg = h("dialog", { className: "upgrade-dialog tkx-dialog tkx-wide", "aria-labelledby": "imp-t" }, [h("form", { method: "dialog", className: "upgrade-close-form" }, [h("button", { className: "dialog-close", "aria-label": T("Close"), text: "×" })]), h("h2", { id: "imp-t", text: T("Import from an estimate") }), h("p", { className: "small muted", text: T("Pick a finished estimate. Its contract, BOQ, BOM, manpower and master schedule come into a new project.") }), list]);
    document.body.appendChild(dlg);
    dlg.addEventListener("close", function() {
      dlg.remove();
    });
    dlg.showModal();
    TK.list("estimate").then(function(res) {
      TK.clear(list);
      var docs = res.docs.filter(function(x) {
        return !x.shared;
      }).sort(function(a, b) {
        return (a.gate === "draft" || !a.gate ? 1 : 0) - (b.gate === "draft" || !b.gate ? 1 : 0);
      });
      if (!docs.length) {
        list.appendChild(h("p", { className: "tk-empty", text: T("No estimates yet") }));
        return;
      }
      docs.forEach(function(x) {
        var b = h("button", { type: "button", className: "btn btn-primary btn-sm", text: x.projectId ? T("Open project") : T("Import") });
        b.addEventListener("click", function() {
          b.disabled = true;
          dlg.close();
          if (x.projectId) TK.go("#project/" + x.projectId);
          else TK.importEstimateAsProject(x.id, b);
        });
        var s = x.summary || {};
        list.appendChild(h("div", { className: "tk-row-link" }, [h("div", { style: "flex:1" }, [h("strong", { "data-no-translate": "", text: x.title || T("Untitled") }), h("div", { className: "small muted", "data-no-translate": "", text: [x.client, s.selling ? money(s.selling, false) : "", x.gate && x.gate !== "draft" ? x.gate : T("draft")].filter(Boolean).join(" · ") })]), b]));
      });
    }, function(e) {
      TK.clear(list).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
})();
