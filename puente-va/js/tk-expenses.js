(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, num = TK.num, money = TK.money;
  var SECTIONS = ["Materials", "Manpower", "Equipment & rentals", "Fuel (diesel)", "Subcontractors", "Permits & fees", "Site & safety", "Other"];
  var ACCEPT = ".xlsx,.xls,.csv,.txt,.pdf,application/pdf,text/csv";
  var MIME = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel", csv: "text/csv", txt: "text/plain", pdf: "application/pdf" };
  var r2 = function(n) {
    return Math.round(n * 100) / 100;
  };
  var empty = function(v) {
    return v === "" || v === null || v === void 0;
  };
  function newRow(o) {
    return Object.assign({ id: TK.uid(), task: "", desc: "", hrs: "", rate: "", units: "", urate: "", fixed: "", budget: "", actual: "", log: [] }, o || {});
  }
  var FREELANCE = ["Software & subscriptions", "Equipment & gear", "Internet & phone", "Transport & travel", "Workspace", "Taxes & fees", "Learning", "Other"];
  function newSection(name) {
    return { id: TK.uid(), name, rows: [] };
  }
  function blank(name) {
    return { v: 1, name: name || T("New expense tracker"), client: "", location: "", date: TK.today(), notes: "", projectId: "", manual: { collected: "", pending: "" }, sections: SECTIONS.map(function(s) {
      return newSection(T(s));
    }), summary: { budget: 0, actual: 0, under: 0, rows: 0 } };
  }
  function budgetOf(r) {
    return !empty(r.budget) ? num(r.budget) : num(r.hrs) * num(r.rate) + num(r.units) * num(r.urate) + num(r.fixed);
  }
  function hasActual(r) {
    return r.log && r.log.length > 0 || !empty(r.actual);
  }
  function actualOf(r) {
    return r.log && r.log.length ? r.log.reduce(function(s, x) {
      return s + num(x.amount);
    }, 0) : num(r.actual);
  }
  function totals(d) {
    var t = { budget: 0, actual: 0, under: 0, left: 0, rows: 0, sec: {} };
    d.sections.forEach(function(s) {
      var x = { budget: 0, actual: 0, under: 0 };
      s.rows.forEach(function(r) {
        var b = budgetOf(r);
        x.budget += b;
        t.rows++;
        if (hasActual(r)) {
          var a = actualOf(r);
          x.actual += a;
          x.under += b - a;
        } else t.left += b;
      });
      t.sec[s.id] = x;
      t.budget += x.budget;
      t.actual += x.actual;
      t.under += x.under;
    });
    return t;
  }
  function norm(d) {
    if (!Array.isArray(d.invoices)) d.invoices = [];
    if (!d.projectId && d.manual && !d.invoices.length) {
      if (num(d.manual.collected) > 0) d.invoices.push({ id: TK.uid(), src: "manual", no: T("Earlier total"), date: "", amount: num(d.manual.collected), status: "collected", note: "" });
      if (num(d.manual.pending) > 0) d.invoices.push({ id: TK.uid(), src: "manual", no: T("Earlier total"), date: "", amount: num(d.manual.pending), status: "pending", note: "" });
      d.manual = { collected: "", pending: "" };
    }
    d.sections = Array.isArray(d.sections) ? d.sections : [];
    d.sections.forEach(function(s) {
      s.rows = Array.isArray(s.rows) ? s.rows : [];
      s.rows.forEach(function(r) {
        if (!Array.isArray(r.log)) r.log = [];
      });
    });
    return d;
  }
  var SEC_ICON = ["🧱", "👷", "🚜", "⛽", "🛠", "📄", "🦺", "🧾"];
  function secIcon(name) {
    var n = String(name || "").toLowerCase(), i = -1;
    SECTIONS.forEach(function(x, k) {
      if (x.toLowerCase() === n || T(x).toLowerCase() === n) i = k;
    });
    return i < 0 ? "🧾" : SEC_ICON[i];
  }
  function mw(input) {
    var cur = (String(TK.money(0)).match(/^[^\d.,\-\s]+/) || ["$"])[0];
    var w = document.createElement("span");
    w.className = "tkx-money";
    w.setAttribute("data-cur", cur);
    w.appendChild(input);
    return w;
  }
  function svgEl(cls, svg) {
    var n = document.createElement("span");
    if (cls) n.className = cls;
    n.setAttribute("aria-hidden", "true");
    n.innerHTML = svg;
    return n;
  }
  function isPaid(x) {
    return x.paid !== false;
  }
  function entriesOf(d) {
    var out = [];
    d.sections.forEach(function(s) {
      s.rows.forEach(function(r) {
        (r.log || []).forEach(function(x) {
          out.push({ sec: s, row: r, e: x });
        });
      });
    });
    return out.sort(function(a, b) {
      return String(b.e.date || "").localeCompare(String(a.e.date || ""));
    });
  }
  function owedOf(d) {
    return entriesOf(d).reduce(function(n, o) {
      return isPaid(o.e) ? n : n + num(o.e.amount);
    }, 0);
  }
  function vendorsOf(d) {
    var m = {};
    entriesOf(d).forEach(function(o) {
      var k = String(o.e.vendor || "").trim(), v = m[k] || (m[k] = { name: k, total: 0, owed: 0, count: 0 });
      v.total += num(o.e.amount);
      v.count++;
      if (!isPaid(o.e)) v.owed += num(o.e.amount);
    });
    return Object.keys(m).map(function(k) {
      return m[k];
    }).sort(function(a, b) {
      return b.owed - a.owed || b.total - a.total;
    });
  }
  function unassignedRow(d) {
    var key = T("Unassigned").toLowerCase(), sec = d.sections.filter(function(s) {
      return s.name.toLowerCase() === key || s.name.toLowerCase() === "unassigned";
    })[0];
    if (!sec) {
      sec = newSection(T("Unassigned"));
      d.sections.push(sec);
    }
    if (!sec.rows.length) sec.rows.push(newRow({ task: T("Expenses not assigned to an item") }));
    return sec.rows[0];
  }
  function pushEntry(r, x) {
    if (!r.log.length && !empty(r.actual)) r.log.push({ id: TK.uid(), date: TK.today(), note: T("Earlier total"), amount: num(r.actual), paid: true });
    r.log.push(x);
    r.actual = "";
  }
  function uoText(v) {
    return v > 5e-3 ? money(v) + " " + T("under") : v < -5e-3 ? money(-v) + " " + T("over") : money(0);
  }
  function uoCls(v) {
    return v < -5e-3 ? "tkx-over" : v > 5e-3 ? "tkx-under" : "";
  }
  function addRows(d, items) {
    items.forEach(function(it) {
      var key = String(it.section || "Other").toLowerCase();
      var sec = d.sections.filter(function(s) {
        return s.name.toLowerCase() === key || s.name.toLowerCase() === T(it.section || "Other").toLowerCase();
      })[0];
      if (!sec) {
        sec = newSection(T(it.section || "Other"));
        d.sections.push(sec);
      }
      var o = Object.assign({}, it);
      delete o.section;
      ["hrs", "rate", "units", "urate", "fixed", "budget", "actual"].forEach(function(k) {
        if (o[k] === null || o[k] === void 0) o[k] = "";
      });
      sec.rows.push(newRow(o));
    });
  }
  function invoiceSums(p) {
    var o = { collected: 0, pending: 0 };
    (p && p.invoices || []).forEach(function(iv) {
      var t = TK.invoiceTotal ? TK.invoiceTotal(iv) : 0;
      if (iv.status === "collected") o.collected += t;
      else o.pending += t;
    });
    return o;
  }
  TK.trackerFromProject = function(p, projectId) {
    var d = blank((p.name || T("Project")) + " — " + T("expenses")), cats = {}, order = [], direct = 0;
    d.client = p.client || "";
    d.location = p.address || "";
    d.projectId = projectId;
    (p.scope || []).forEach(function(l) {
      var k = l.cat || "General";
      if (!cats[k]) {
        cats[k] = 0;
        order.push(k);
      }
      cats[k] += num(l.total);
      direct += num(l.total);
    });
    var contract = num(p.contract), sec = newSection(T("Contract items"));
    if (order.length && direct > 0 && contract > 0) {
      var left = contract;
      order.forEach(function(k, i) {
        var v = i === order.length - 1 ? left : r2(cats[k] / direct * contract);
        left -= v;
        sec.rows.push(newRow({ task: T(k), budget: r2(v) }));
      });
    } else sec.rows.push(newRow({ task: p.name || T("Contract"), budget: contract || "" }));
    d.sections = [sec];
    return d;
  };
  function modal(title, kids, o) {
    o = o || {};
    var dlg = h("dialog", { className: "upgrade-dialog tkx-dialog" + (o.wide ? " tkx-wide" : "") + (o.cls ? " " + o.cls : ""), "aria-labelledby": "tkx-dlg-title" }, [h("form", { method: "dialog", className: "upgrade-close-form" }, [h("button", { className: "dialog-close", "aria-label": T("Close"), text: "×" })]), h("h2", { id: "tkx-dlg-title", text: T(title) })].concat(kids));
    document.body.appendChild(dlg);
    dlg.addEventListener("close", function() {
      dlg.remove();
      if (o.onClose) o.onClose();
    });
    dlg.showModal();
    return dlg;
  }
  function fromEstimate(data) {
    var d = JSON.parse(JSON.stringify(data)), items = [];
    if (TK.takeoffSync) {
      try {
        TK.takeoffSync(d);
      } catch (e) {
      }
    }
    var c = TK.estimateCompute(d), hpd = num(d.schedule && d.schedule.hpd) || 8;
    c.bom.forEach(function(b) {
      items.push({ section: "Materials", task: b.item.name, desc: [b.item.code, b.item.supplier].filter(Boolean).join(" · "), units: r2(b.buy), urate: r2(num(b.item.price)) });
    });
    Object.keys(c.byTrade || {}).forEach(function(k) {
      var t = c.byTrade[k];
      if (num(t.hours) > 0) items.push({ section: "Manpower", task: t.name, desc: T("Labor hours from the BOQ"), hrs: r2(num(t.hours)), rate: r2(num(t.rate)) });
    });
    (d.staff || []).forEach(function(st) {
      var hrs = num(st.qty) * num(st.weeks) * num(st.hpw);
      if (hrs > 0) items.push({ section: "Manpower", task: st.role, desc: st.qty + " × " + st.weeks + " " + T("weeks") + " × " + st.hpw + " " + T("h"), hrs: r2(hrs), rate: r2(num(st.rate)) });
    });
    (d.boq || []).forEach(function(l) {
      if (l.type !== "sub") return;
      var cost = num(l.qty) * num(l.cost);
      if (cost > 0) items.push({ section: "Subcontractors", task: l.desc || l.cat || T("Subcontract / allowance"), desc: T(l.cat || ""), fixed: r2(cost) });
    });
    Object.keys(c.byQuote || {}).forEach(function(k) {
      var q = c.byQuote[k];
      if (num(q.amount) > 0) items.push({ section: q.kind === "material" ? "Materials" : "Subcontractors", task: (q.vendor || T("Quote")) + " — " + T(k), desc: q.scope || "", fixed: r2(num(q.amount)) });
    });
    (d.costing && d.costing.sections || []).forEach(function(sec) {
      (sec.items || []).forEach(function(it) {
        var ext = num(it.qty) * num(it.cost);
        if (!(ext > 0)) return;
        var sect = it.type === "equipment" ? "Equipment & rentals" : it.type === "labor" ? "Manpower" : it.type === "material" ? "Materials" : it.type === "sub" ? "Subcontractors" : "Other";
        var row = { section: sect, task: it.desc || T(sec.name || sect), desc: T(sec.name || "") };
        if (it.type === "labor" && /^H/i.test(it.unit || "")) {
          row.hrs = r2(num(it.qty));
          row.rate = r2(num(it.cost));
        } else if (it.type === "equipment" || it.type === "material") {
          row.units = r2(num(it.qty));
          row.urate = r2(num(it.cost));
        } else row.fixed = r2(ext);
        items.push(row);
      });
    });
    return items;
  }
  function fromDatabase(db) {
    var items = [];
    db.materials.forEach(function(m) {
      items.push({ section: "Materials", task: m.name, desc: [m.code, m.supplier].filter(Boolean).join(" · "), units: "", urate: r2(num(m.price)), _unit: m.unit });
    });
    db.labor.forEach(function(l) {
      items.push({ section: "Manpower", task: l.name, desc: T("Labor rate (wage + burden)"), hrs: "", rate: r2(num(l.wage) * (1 + num(l.burden) / 100)) });
    });
    db.staff.forEach(function(s) {
      items.push({ section: "Manpower", task: s.role, desc: T("Site role"), hrs: "", rate: r2(num(s.rate)) });
    });
    db.subs.forEach(function(s) {
      items.push({ section: "Subcontractors", task: s.company, desc: [T(s.trade || ""), s.kind === "supplier" ? T("Supplier") : T("Subcontractor")].filter(Boolean).join(" · ") });
    });
    return items;
  }
  function parseCsv(text) {
    var rows = [], row = [], cur = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            cur += '"';
            i++;
          } else q = false;
        } else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") {
        row.push(cur);
        cur = "";
      } else if (ch === "\n") {
        row.push(cur);
        rows.push(row);
        row = [];
        cur = "";
      } else if (ch !== "\r") cur += ch;
    }
    if (cur !== "" || row.length) {
      row.push(cur);
      rows.push(row);
    }
    return rows.filter(function(r) {
      return r.some(function(c) {
        return String(c).trim() !== "";
      });
    });
  }
  var COLS = [["section", /^(section|category|group|type)$/], ["task", /^(task|item|name|material|description of work|line item)$/], ["desc", /^(description|desc|details?|notes?)$/], ["hrs", /^(hrs?|hours?)$/], ["rate", /^(rate\s*\/?\s*(hr|hour)|hourly( rate)?|rate per hour|labou?r rate)$/], ["units", /^(units?|qty|quantity)$/], ["urate", /^(rate\s*\/?\s*unit|unit (cost|price|rate)|price( per unit)?|rate per unit)$/], ["fixed", /^(fixed( cost)?|lump sum|amount|cost)$/], ["budget", /^(budget(ed)?)$/], ["actual", /^(actual|spent|actual cost)$/]];
  function csvToItems(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) return null;
    var hi = -1, map = {};
    for (var i = 0; i < Math.min(rows.length, 6) && hi < 0; i++) {
      var m = {}, hits = 0;
      rows[i].forEach(function(c, ci) {
        var k = String(c).toLowerCase().replace(/\s+/g, " ").trim();
        COLS.forEach(function(cc) {
          if (m[cc[0]] === void 0 && cc[1].test(k)) {
            m[cc[0]] = ci;
            hits++;
          }
        });
      });
      if (m.task !== void 0 && hits >= 2) {
        hi = i;
        map = m;
      }
    }
    if (hi < 0) return null;
    var items = [], sect = "Other";
    rows.slice(hi + 1).forEach(function(r) {
      var get = function(k) {
        return map[k] === void 0 ? "" : String(r[map[k]] === void 0 ? "" : r[map[k]]).trim();
      };
      var task = get("task");
      if (!task || /^(sub)?total|^grand total/i.test(task)) return;
      var it = { section: SECTIONS.filter(function(s) {
        return s.toLowerCase() === get("section").toLowerCase();
      })[0] || sect, task, desc: get("desc") };
      ["hrs", "rate", "units", "urate", "fixed", "budget", "actual"].forEach(function(k) {
        var v = get(k);
        it[k] = v === "" ? "" : num(v);
      });
      if (["hrs", "rate", "units", "urate", "fixed", "budget", "actual"].every(function(k) {
        return it[k] === "";
      })) return;
      items.push(it);
    });
    return items.length ? items : null;
  }
  function readFile(file) {
    var ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!MIME[ext]) return Promise.reject(new Error(T("Upload an Excel file (.xlsx or .xls), a CSV, a PDF or a text file.")));
    if (file.size > 8 * 1048576) return Promise.reject(new Error(T("Files can be up to 8 MB.")));
    var local = ext === "csv" || ext === "txt" ? file.text().then(function(t) {
      return csvToItems(t);
    }) : Promise.resolve(null);
    return local.then(function(items) {
      if (items) return { rows: items, local: true };
      return fetch("/api/toolkit/expense-import", { method: "POST", credentials: "same-origin", headers: { "content-type": MIME[ext], "x-file-name": encodeURIComponent(file.name) }, body: file }).then(function(res) {
        return res.json().catch(function() {
          return {};
        }).then(function(j) {
          if (!res.ok) {
            var e = new Error(j.message || T("That file couldn't be read."));
            e.code = j.error;
            throw e;
          }
          return j;
        });
      });
    });
  }
  function review(title, items, d, done, o) {
    o = o || {};
    var picked = items.map(function() {
      return o.pickAll !== false;
    });
    var secNames = SECTIONS.map(function(s) {
      return T(s);
    });
    var count = h("strong", { className: "tkx-count" });
    var body = h("tbody"), filterIn = h("input", { type: "search", className: "tk-filter", placeholder: T("Find an item"), "aria-label": T("Find an item") });
    function upd() {
      var n = picked.filter(Boolean).length;
      count.textContent = n + " / " + items.length + " " + T("selected");
      add.textContent = T("Add") + " " + n + " " + T(n === 1 ? "row" : "rows");
      add.disabled = !n;
    }
    var add = h("button", { type: "button", className: "btn btn-primary btn-sm" });
    items.forEach(function(it, i) {
      var cb = h("input", { type: "checkbox", checked: picked[i], "aria-label": T("Add") + ": " + it.task });
      cb.addEventListener("change", function() {
        picked[i] = cb.checked;
        upd();
      });
      var secSel = TK.cell(T(it.section || "Other"), function(v) {
        it.section = v;
      }, { options: secNames.map(function(n) {
        return [n, n];
      }), label: "Section" });
      var tr = h("tr", {}, [h("td", {}, [cb]), h("td", {}, [secSel]), h("td", { className: "tkx-rev-task" }, [h("strong", { "data-no-translate": "", text: it.task }), it.desc ? h("div", { className: "small muted", "data-no-translate": "", text: it.desc }) : null]), h("td", { className: "tk-r", text: it.hrs === "" || it.hrs === void 0 || it.hrs === null ? "" : it.hrs }), h("td", { className: "tk-r", text: it.rate === "" || it.rate === void 0 || it.rate === null ? "" : money(it.rate) }), h("td", { className: "tk-r", text: it.units === "" || it.units === void 0 || it.units === null ? "" : it.units }), h("td", { className: "tk-r", text: it.urate === "" || it.urate === void 0 || it.urate === null ? "" : money(it.urate) }), h("td", { className: "tk-r", text: empty(it.fixed) ? "" : money(it.fixed) }), h("td", { className: "tk-r", text: empty(it.budget) ? "" : money(it.budget) }), h("td", { className: "tk-r", text: empty(it.actual) ? "" : money(it.actual) })]);
      tr.setAttribute("data-q", (it.task + " " + (it.desc || "") + " " + (it.section || "")).toLowerCase());
      body.appendChild(tr);
    });
    filterIn.addEventListener("input", function() {
      var q = filterIn.value.trim().toLowerCase();
      [].forEach.call(body.children, function(r) {
        r.hidden = !!q && r.getAttribute("data-q").indexOf(q) === -1;
      });
    });
    var selAll = TK.btn(T("Select all"), function() {
      picked = picked.map(function() {
        return true;
      });
      [].forEach.call(body.querySelectorAll("input[type=checkbox]"), function(c) {
        c.checked = true;
      });
      upd();
    }, "btn-link small");
    var selNone = TK.btn(T("Select none"), function() {
      picked = picked.map(function() {
        return false;
      });
      [].forEach.call(body.querySelectorAll("input[type=checkbox]"), function(c) {
        c.checked = false;
      });
      upd();
    }, "btn-link small");
    var dlg = modal(title, [o.note ? h("p", { className: "small muted", text: o.note }) : null, h("div", { className: "tkx-rev-bar" }, [filterIn, selAll, selNone, count]), h("div", { className: "tkx-rev-scroll" }, [h("table", { className: "tk-table tkx-rev" }, [h("thead", {}, [h("tr", {}, ["", "Section", "Item", "Hrs", "Rate/hr", "Units", "Rate/unit", "Fixed cost", "Budget", "Actual"].map(function(x, i) {
      return h("th", { className: i > 2 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), body])]), h("div", { className: "plan-actions" }, [add])], { wide: true });
    add.addEventListener("click", function() {
      var chosen = items.filter(function(it, i) {
        return picked[i];
      }).map(function(it) {
        var c = Object.assign({}, it);
        delete c._unit;
        return c;
      });
      dlg.close();
      done(chosen);
    });
    upd();
  }
  var flows = { estimate: function(d, done) {
    var sel = h("select", { "aria-label": T("Estimate") }, [h("option", { value: "", text: T("Loading your estimates…") })]);
    var go = h("button", { type: "button", className: "btn btn-primary btn-sm", text: T("Read this estimate"), disabled: "disabled" });
    var dlg = modal("From an estimate", [h("p", { className: "small muted", text: T("Pick a saved estimate. Its BOM materials, the manpower hours and rates, subcontracts and the costing lines become rows. You check them before they're added.") }), h("div", { className: "field" }, [h("label", { text: T("Estimate") }), sel]), h("div", { className: "plan-actions" }, [go])]);
    TK.list("estimate").then(function(res) {
      TK.clear(sel);
      if (!res.docs.length) {
        sel.appendChild(h("option", { value: "", text: T("No estimates yet") }));
        return;
      }
      sel.appendChild(h("option", { value: "", text: T("Choose an estimate…") }));
      res.docs.forEach(function(x) {
        sel.appendChild(h("option", { value: x.id, text: x.title || T("Untitled") }));
      });
    }, function(e) {
      TK.clear(sel).appendChild(h("option", { value: "", text: e.message }));
    });
    sel.addEventListener("change", function() {
      go.disabled = !sel.value;
    });
    go.addEventListener("click", function() {
      go.disabled = true;
      TK.load("estimate", sel.value).then(function(r) {
        var items = fromEstimate(r.doc.data);
        dlg.close();
        if (!items.length) {
          TK.toast(T("That estimate has no costs to bring over yet."), "error");
          return;
        }
        review("Rows from the estimate", items, d, done, { note: T("Quantities are the amounts you plan to buy; the budget is worked out from hours × rate and units × rate. Untick anything you don't want.") });
      }, function(e) {
        go.disabled = false;
        TK.toast(e.message, "error");
      });
    });
  }, db: function(d, done) {
    TK.dbLoad().then(function(db) {
      var items = fromDatabase(db);
      if (!items.length) {
        TK.toast(T("Your Database is empty. Add materials, labor rates or subcontractors there first."), "error");
        return;
      }
      review("Add from my Database", items, d, done, { pickAll: false, note: T("Tick what you want. Prices and rates come from the Database; type the hours or units on the sheet afterwards.") });
    }, function(e) {
      TK.toast(e.message, "error");
    });
  }, file: function(d, done) {
    var input = h("input", { type: "file", accept: ACCEPT, className: "tkx-file", "aria-label": T("Choose a file") });
    var status = h("p", { className: "small", "aria-live": "polite" });
    var dlg = modal("From a file", [h("p", { className: "small muted", text: T("Upload your cost list as Excel (.xlsx, .xls), CSV, PDF or text. The AI reads it and fills in the rows; you check them before they're added. The file isn't kept. A CSV with clear column titles (Item, Hrs, Rate/hr, Units, Rate/unit, Fixed cost, Budget, Actual) is read without AI.") }), input, status]);
    TK.api("/api/toolkit/expense-import").then(function(r) {
      status.textContent = r.on ? T("AI reads left today:") + " " + r.left + " / " + r.limit : "";
    }, function() {
    });
    input.addEventListener("change", function() {
      var f = input.files && input.files[0];
      if (!f) return;
      input.disabled = true;
      status.textContent = T("Reading the file…");
      readFile(f).then(function(res) {
        dlg.close();
        review("Rows from the file", res.rows, d, done, { note: (res.local ? T("Read from the file's columns.") : T("Read by AI: check every row against your file.")) + (res.partial ? " " + T("The file was long, so only the first part was read.") : "") });
      }, function(e) {
        input.disabled = false;
        input.value = "";
        status.textContent = e.message;
        status.className = "small tkx-over";
      });
    });
  } };
  function exportCsv(d) {
    var rows = [["Section", "Item", "Description", "Hrs", "Rate/hr", "Units", "Rate/unit", "Fixed cost", "Contract amount", "Actual spending", "Under/Over"]];
    d.sections.forEach(function(s) {
      s.rows.forEach(function(r) {
        rows.push([s.name, r.task, r.desc, r.hrs, r.rate, r.units, r.urate, r.fixed, r2(budgetOf(r)), hasActual(r) ? r2(actualOf(r)) : "", hasActual(r) ? r2(budgetOf(r) - actualOf(r)) : ""]);
      });
    });
    var t = totals(d);
    rows.push(["Total", "", "", "", "", "", "", "", r2(t.budget), r2(t.actual), r2(t.under)]);
    TK.download((d.name || "expense-tracker") + ".csv", TK.csv(rows));
  }
  function exportExpensesCsv(d) {
    var rows = [["Date", "Vendor", "What it was for", "Section", "Item", "Amount", "Paid"]];
    entriesOf(d).forEach(function(o) {
      rows.push([o.e.date || "", o.e.vendor || "", o.e.note || "", o.sec.name, o.row.task, r2(num(o.e.amount)), isPaid(o.e) ? "Yes" : "No"]);
    });
    TK.download((d.name || "expenses") + "-expenses.csv", TK.csv(rows));
  }
  var BK_NAME = "pv_rep_brand_name", BK_LOGO = "pv_rep_brand_logo";
  function lsGet(k) {
    try {
      return localStorage.getItem(k) || "";
    } catch (e) {
      return "";
    }
  }
  function lsSet(k, v) {
    try {
      if (v) localStorage.setItem(k, v);
      else localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }
  function isPro() {
    return !!(TK.invPro && TK.invPro());
  }
  function brandNow() {
    if (!isPro()) return null;
    var n = lsGet(BK_NAME).trim(), l = lsGet(BK_LOGO);
    return n || l ? { name: n, logo: l } : null;
  }
  function shrinkLogo(file, done) {
    var fr = new FileReader();
    fr.onerror = function() {
      done(null);
    };
    fr.onload = function() {
      var img = new Image();
      img.onerror = function() {
        done(null);
      };
      img.onload = function() {
        var sc = Math.min(240 / (img.naturalWidth || img.width || 240), 80 / (img.naturalHeight || img.height || 80), 1);
        var w = Math.max(1, Math.round((img.naturalWidth || img.width || 240) * sc)), hh = Math.max(1, Math.round((img.naturalHeight || img.height || 80) * sc));
        var c = document.createElement("canvas");
        c.width = w;
        c.height = hh;
        try {
          c.getContext("2d").drawImage(img, 0, 0, w, hh);
          done(c.toDataURL("image/png"));
        } catch (e) {
          done(null);
        }
      };
      img.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  }
  function invoiceFromExpenses(d, trackerId, fin) {
    if (document.querySelector(".tkx-bridge")) return;
    var dlg = h("dialog", { className: "x61-dlg tkx-bridge" }), mk = h("input", { type: "number", inputmode: "decimal", min: "0", step: "0.5", value: "15", className: "tkx-bridge-mk", "aria-label": T("Markup %") });
    var mode = "pass", group = "section";
    function close() {
      try {
        dlg.close();
      } catch (e) {
      }
      dlg.remove();
    }
    function radio(name, val, label, sub, checked, on) {
      var r = h("input", { type: "radio", name, value: val });
      r.checked = checked;
      r.addEventListener("change", function() {
        if (r.checked) on(val);
      });
      return h("label", { className: "tkx-bridge-opt" }, [r, h("span", {}, [h("strong", { text: label }), sub ? h("small", { text: sub }) : null])]);
    }
    var mkRow = h("label", { className: "tkx-bridge-mkrow", hidden: "" }, [h("span", { text: T("Markup %") }), mk]);
    dlg.appendChild(h("div", { className: "x61-dh" }, [h("b", { text: T("Create Invoice from Expenses") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x61-x", text: "✕", "aria-label": T("Close"), onclick: close })]));
    dlg.appendChild(h("p", { className: "tkx-bridge-h", text: T("Billing mode") }));
    dlg.appendChild(radio("tkxbm", "pass", T("Pass-through (Use Contract/Budget amounts)"), T("Bills each item at its contract amount."), true, function(v) {
      mode = v;
      mkRow.hidden = true;
    }));
    dlg.appendChild(radio("tkxbm", "actual", T("Actual Costs + Markup %"), T("Bills what you really spent, plus your markup."), false, function(v) {
      mode = v;
      mkRow.hidden = false;
    }));
    dlg.appendChild(mkRow);
    dlg.appendChild(h("p", { className: "tkx-bridge-h", text: T("Grouping") }));
    dlg.appendChild(radio("tkxbg", "section", T("Group by Section (Materials, Manpower, Equipment)"), "", true, function(v) {
      group = v;
    }));
    dlg.appendChild(radio("tkxbg", "items", T("Import Individual Line Items"), "", false, function(v) {
      group = v;
    }));
    dlg.appendChild(h("div", { className: "x61-acts" }, [h("button", { type: "button", className: "btn btn-secondary", text: T("Cancel"), onclick: close }), h("button", { type: "button", className: "btn btn-primary", text: T("Create invoice"), onclick: function() {
      var pass = mode === "pass", items = [];
      d.sections.forEach(function(s) {
        var rows = s.rows.map(function(r) {
          return { r, amt: pass ? budgetOf(r) : hasActual(r) ? actualOf(r) : 0 };
        }).filter(function(x) {
          return x.amt > 0;
        });
        if (!rows.length) return;
        if (group === "section") {
          var tot = rows.reduce(function(n, x) {
            return n + x.amt;
          }, 0);
          items.push({ description: s.name, qty: 1, unitCost: r2(tot), total: r2(tot), category: s.name });
        } else rows.forEach(function(x) {
          items.push({ description: x.r.task || T("Item"), qty: 1, unitCost: r2(x.amt), total: r2(x.amt), category: s.name });
        });
      });
      if (!items.length) {
        TK.toast(T(pass ? "No budget amounts to bill yet." : "No actual costs to bill yet."), "error");
        return;
      }
      var payload = { projectName: d.name || T("Expense tracker"), sourceTrackerId: trackerId, billingType: pass ? "progress" : "time_materials", markup: pass ? 0 : Math.max(0, num(mk.value)), client: d.client || "", projectAddress: d.location || "", items, paymentsReceived: r2(fin.collected || 0) };
      try {
        sessionStorage.setItem("puente_invoice_prefill", JSON.stringify(payload));
      } catch (e) {
        TK.toast(T("This browser blocked the import. Try again."), "error");
        return;
      }
      close();
      TK.go("#invoice/new");
    } })]));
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
  function qtyUnit(r) {
    var hrs = num(r.hrs), rate = num(r.rate), units = num(r.units), ur = num(r.urate);
    if (hrs > 0 && rate > 0) return [String(hrs) + " " + T("h"), money(rate)];
    if (units > 0 && ur > 0) return [String(units), money(ur)];
    return ["—", "—"];
  }
  function reportEl(d, fin, opt, pays) {
    opt = opt || {};
    pays = pays || [];
    var showP = opt.profit !== false, t = totals(d), me = TK.me() && TK.me().user || {}, by = me.full_name || me.name || "";
    var profit = fin.collected - t.actual;
    var el = h("div", { className: "xr", "data-no-translate": "" }), brand = opt.brand !== void 0 ? opt.brand : brandNow();
    var brandRow = brand && (brand.name || brand.logo) ? h("div", { className: "xr-brand" }, [brand.logo ? h("img", { className: "xr-logo", src: brand.logo, alt: "" }) : null, brand.name ? h("b", { className: "xr-co", text: brand.name }) : null]) : null;
    el.appendChild(h("header", { className: "xr-head" }, [h("div", {}, [brandRow, h("small", { text: T("EXPENSE REPORT") }), h("h1", { text: d.name || T("Expense tracker") }), h("p", { text: [d.client, d.location].filter(Boolean).join("  ·  ") }), brandRow ? null : h("p", { className: "xr-prep", text: T("Prepared via Puente VA") })]), h("div", { className: "xr-meta" }, [h("span", {}, [T("Generated") + ": ", h("b", { text: (/* @__PURE__ */ new Date()).toLocaleDateString(void 0, { year: "numeric", month: "long", day: "numeric" }) })]), h("span", {}, [T("Currency") + ": ", h("b", { text: d.currency || "USD ($)" })])])]));
    var cells = [[T("Contract / Budget"), money(t.budget), ""], [T("Total Expenses"), money(t.actual), ""], [T("Payments Received"), money(fin.collected), ""]];
    if (showP) cells.push([T("Balance / Profit"), (profit < 0 ? "−" : "") + money(Math.abs(profit)), profit < -5e-3 ? "is-bad" : profit > 5e-3 ? "is-good" : ""]);
    el.appendChild(h("div", { className: "xr-sum xr-c" + cells.length }, cells.map(function(c) {
      return h("div", { className: c[2] }, [h("small", { text: c[0] }), h("b", { text: c[1] })]);
    })));
    d.sections.forEach(function(s) {
      var rows = s.rows.filter(function(r) {
        return opt.empty === true || hasActual(r) || budgetOf(r) > 0;
      });
      if (!rows.length) return;
      var x = t.sec[s.id] || { budget: 0, actual: 0 }, tb = h("tbody");
      rows.forEach(function(r) {
        var qu = qtyUnit(r);
        tb.appendChild(h("tr", {}, [h("td", {}, [h("b", { text: r.task || T("Item") }), r.desc ? h("small", { text: r.desc }) : null]), h("td", { className: "r", text: qu[0] }), h("td", { className: "r", text: qu[1] }), h("td", { className: "r", text: hasActual(r) ? money(actualOf(r)) : "—" })]));
      });
      el.appendChild(h("section", { className: "xr-sec" }, [h("h2", { text: s.name }), h("table", {}, [h("thead", {}, [h("tr", {}, [h("th", { text: T("Description") }), h("th", { className: "r", text: T("Qty") }), h("th", { className: "r", text: T("Unit Cost") }), h("th", { className: "r", text: T("Total") })])]), tb, h("tfoot", {}, [h("tr", {}, [h("td", { colspan: "3", text: T("Subtotal") + " — " + s.name }), h("td", { className: "r", text: money(x.actual) })])])])]));
    });
    var ents = opt.details === true ? entriesOf(d) : [];
    if (ents.length) {
      el.appendChild(h("section", { className: "xr-sec" }, [h("h2", { text: T("Expense details") }), h("table", {}, [h("thead", {}, [h("tr", {}, [h("th", { text: T("Date") }), h("th", { text: T("Description") }), h("th", { className: "r", text: T("Amount") })])]), h("tbody", {}, ents.map(function(o) {
        return h("tr", {}, [h("td", { text: o.e.date || "—" }), h("td", {}, [h("b", { text: o.e.note || o.row.task || "—" }), h("small", { text: [o.e.vendor, o.row.task].filter(Boolean).join(" · ") })]), h("td", { className: "r", text: money(num(o.e.amount)) })]);
      }))])]));
    }
    if (pays.length) {
      var tot = pays.reduce(function(n, x) {
        return n + num(x.amount);
      }, 0);
      el.appendChild(h("section", { className: "xr-sec" }, [h("h2", { text: T("Payments") }), h("table", {}, [h("thead", {}, [h("tr", {}, [h("th", { text: T("Date") }), h("th", { text: T("Note / Method") }), h("th", { className: "r", text: T("Amount") })])]), h("tbody", {}, pays.map(function(x) {
        return h("tr", {}, [h("td", { text: x.date || "—" }), h("td", { text: x.note || T("Payment") }), h("td", { className: "r", text: money(num(x.amount)) })]);
      })), h("tfoot", {}, [h("tr", {}, [h("td", { colspan: "2", text: T("Total received") }), h("td", { className: "r", text: money(tot) })])])])]));
    }
    if (d.notes) el.appendChild(h("section", { className: "xr-sec" }, [h("h2", { text: T("Notes") }), h("p", { className: "xr-notes", text: d.notes })]));
    if (opt.sign !== false) {
      el.appendChild(h("section", { className: "xr-sign" }, [h("p", { className: "xr-sign-t", text: T("Approved by:") }), h("div", { className: "xr-sign-lines" }, [h("div", {}, [h("span", { className: "xr-line" }), h("small", { text: T("Client Signature & Printed Name") })]), h("div", {}, [h("span", { className: "xr-line" }), h("small", { text: T("Date Approved") })])])]));
    }
    el.appendChild(h("footer", { className: "xr-foot" }, brandRow ? [h("span", { text: T("Prepared by") + " " + (brand.name || by || "") })] : [h("span", { text: by ? T("Prepared by") + " " + by + " · Puente VA" : T("Prepared with Puente VA") }), h("span", { text: "puenteva.com" })]));
    return el;
  }
  function printReport(d, fin, opt, pays) {
    var old = document.getElementById("expense-print-report");
    if (old) old.remove();
    var el = reportEl(d, fin, opt, pays);
    el.id = "expense-print-report";
    el.classList.add("tk-print", "tk-print-only");
    document.body.appendChild(el);
    function done() {
      window.removeEventListener("afterprint", done);
      setTimeout(function() {
        el.remove();
      }, 300);
    }
    window.addEventListener("afterprint", done);
    setTimeout(function() {
      if (el.isConnected) el.remove();
    }, 12e4);
    TK.printNow();
  }
  function reportPreview(d, finFn, payFn) {
    var opt = { profit: true, details: false, empty: false, sign: true, brand: brandNow() };
    var ov = h("div", { className: "xr-overlay", role: "dialog", "aria-modal": "true", "aria-label": T("Report preview") }), paper = h("div", { className: "xr-paper" }), prevOverflow = document.body.style.overflow;
    function close() {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = prevOverflow;
      ov.remove();
    }
    function key(e) {
      if (e.key === "Escape") close();
    }
    function draw() {
      opt.brand = brandNow();
      TK.clear(paper);
      paper.appendChild(reportEl(d, finFn(), opt, payFn ? payFn() : []));
    }
    function tog(label, k, on) {
      var c = h("input", { type: "checkbox", checked: on });
      c.addEventListener("change", function() {
        opt[k] = c.checked;
        draw();
      });
      return h("label", { className: "xr-opt" }, [c, h("span", { text: label })]);
    }
    var brandPanel = h("div", { className: "xr-brandpanel", hidden: "" }), brandBtn = h("button", { type: "button", className: "xr-brandbtn", "aria-expanded": "false" });
    function drawBrandBtn() {
      brandBtn.textContent = isPro() ? "🎨 " + T("Branding") : "🔒 " + T("Custom Logo & Company Header") + " · Pro";
      brandBtn.classList.toggle("is-locked", !isPro());
    }
    function drawBrandPanel() {
      TK.clear(brandPanel);
      if (!isPro()) {
        brandPanel.appendChild(h("p", { className: "small", text: T("Add your own logo and company name to client reports with Specialist Pro.") }));
        brandPanel.appendChild(h("a", { className: "btn btn-primary btn-sm", href: "/profile.html?view=" + encodeURIComponent("/toolkit#mail/settings/plan"), target: "_top", text: T("See plans") }));
        return;
      }
      var nameIn = h("input", { type: "text", maxlength: "80", value: lsGet(BK_NAME), placeholder: T("Company / Contractor Name"), "aria-label": T("Company / Contractor Name"), className: "xr-co-in" });
      nameIn.addEventListener("input", function() {
        lsSet(BK_NAME, nameIn.value);
        draw();
      });
      var file = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/svg+xml", className: "xr-file", "aria-label": T("Upload Logo") });
      var msg = h("span", { className: "small muted" }), thumb = h("img", { className: "xr-thumb", alt: "" });
      function showThumb() {
        var l = lsGet(BK_LOGO);
        thumb.hidden = !l;
        if (l) thumb.src = l;
        rm.hidden = !l;
      }
      var rm = h("button", { type: "button", className: "btn btn-secondary btn-sm", text: T("Remove logo"), onclick: function() {
        lsSet(BK_LOGO, "");
        msg.textContent = "";
        showThumb();
        draw();
      } });
      file.addEventListener("change", function() {
        var f = file.files && file.files[0];
        if (!f) return;
        shrinkLogo(f, function(url) {
          if (!url || !lsSet(BK_LOGO, url)) {
            msg.textContent = T("That image could not be used.");
            return;
          }
          msg.textContent = "";
          showThumb();
          draw();
          file.value = "";
        });
      });
      brandPanel.appendChild(h("label", { className: "xr-f" }, [h("span", { text: T("Company / Contractor Name") }), nameIn]));
      brandPanel.appendChild(h("div", { className: "xr-f" }, [h("span", { text: T("Upload Logo") }), h("div", { className: "xr-logorow" }, [thumb, file, rm]), msg]));
      showThumb();
    }
    brandBtn.addEventListener("click", function() {
      var open = brandPanel.hidden;
      brandPanel.hidden = !open;
      brandBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) drawBrandPanel();
    });
    drawBrandBtn();
    if (TK.invPlan) TK.invPlan().then(function() {
      drawBrandBtn();
      if (!brandPanel.hidden) drawBrandPanel();
      draw();
    });
    ov.appendChild(h("div", { className: "xr-bar" }, [h("button", { type: "button", className: "xr-back", onclick: close }, [h("span", { "aria-hidden": "true", text: "←" }), " " + T("Back to Editor")]), h("button", { type: "button", className: "xr-print", onclick: function() {
      printReport(d, finFn(), opt, payFn ? payFn() : []);
    } }, [h("span", { "aria-hidden": "true", text: "🖨" }), " " + T("Save PDF / Print")]), h("div", { className: "xr-opts" }, [tog(T("Show Profit/Margin"), "profit", true), tog(T("Include Client Signature"), "sign", true), tog(T("Include expense details"), "details", false), tog(T("Include items with no budget or spending"), "empty", false), brandBtn, TK.shareForApproval && curTrackerId ? h("button", { type: "button", className: "xr-brandbtn", text: "✉ " + T("Send for client approval"), onclick: function() {
      TK.shareForApproval({ kind: "report", refId: curTrackerId, title: (d.name || T("Expense tracker")) + " — " + T("Expense report"), summary: { project: d.name, client: d.client, total: finFn().collected }, getHtml: function() {
        return paper.firstChild ? paper.firstChild.outerHTML : "";
      } });
    } }) : null]), brandPanel]));
    ov.appendChild(paper);
    document.body.appendChild(ov);
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", key);
    draw();
  }
  function addRowsSheet(options) {
    var dlg = h("dialog", { className: "x61-dlg x61-add" });
    function close() {
      try {
        dlg.close();
      } catch (e) {
      }
      dlg.remove();
    }
    dlg.appendChild(h("div", { className: "x61-dh" }, [h("b", { text: T("Add rows to this tracker") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x61-x", text: "✕", "aria-label": T("Close"), onclick: close })]));
    options.forEach(function(o) {
      dlg.appendChild(h("button", { type: "button", className: "x61-ao", onclick: function() {
        close();
        o.go();
      } }, [h("span", { className: "x61-ai", text: o.icon }), h("span", { className: "x61-at" }, [h("b", { text: o.title }), h("small", { text: o.sub })]), h("span", { className: "x61-ac", text: "›" })]));
    });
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
  function moreMenu(items) {
    var menu = h("div", { className: "tkx-more-menu", role: "menu", hidden: "" }, items.map(function(it) {
      return h("button", { type: "button", role: "menuitem", className: "tkx-more-item", onclick: function() {
        close();
        it[2]();
      } }, [h("span", { "aria-hidden": "true", text: it[0] }), h("b", { text: it[1] })]);
    }));
    var btn = h("button", { type: "button", className: "tkx-tb2-b tkx-more-btn", "aria-haspopup": "menu", "aria-expanded": "false", "aria-label": T("More actions"), onclick: function(e) {
      e.stopPropagation();
      if (menu.hidden) open();
      else close();
    } }, [h("b", { text: "•••" })]);
    var wrap = h("div", { className: "tkx-tbmore" }, [btn, menu]);
    function away(e) {
      if (!wrap.isConnected) {
        off();
        return;
      }
      if (!wrap.contains(e.target)) close();
    }
    function key(e) {
      if (e.key === "Escape") {
        close();
        btn.focus();
      }
    }
    function off() {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", key);
    }
    function open() {
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      document.addEventListener("pointerdown", away, true);
      document.addEventListener("keydown", key);
    }
    function close() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      off();
    }
    return wrap;
  }
  var curTrackerId = "";
  TK.views.expense = function(root, params) {
    curTrackerId = params && params[0] || "";
    var id = params[0], embed = params[1] === "embed";
    root.appendChild(h("p", { className: "muted", text: "Loading…" }));
    TK.load("tracker", id).then(function(res) {
      TK.clear(root);
      var d = norm(res.doc.data), openLog = {}, secOpen = {}, reg = { rows: {}, secs: {} }, sumEls = {}, fin = { collected: 0, pending: 0 }, proj = null, pendEl = h("div", { className: "tkx-pend" });
      if (!d.manual) d.manual = { collected: "", pending: "" };
      function changed() {
        var t = totals(d);
        d.summary = { budget: r2(t.budget), actual: r2(t.actual), under: r2(t.under), owed: r2(owedOf(d)), rows: t.rows, projectId: d.projectId || "" };
        TK.save("tracker", id, d.name, d);
      }
      var cache = {}, docCache = {};
      function ensureProj(pid) {
        if (!pid) return Promise.resolve(null);
        if (cache[pid]) return Promise.resolve(cache[pid]);
        return TK.load("project", pid).then(function(r) {
          cache[pid] = r.doc.data;
          return cache[pid];
        }, function() {
          return null;
        });
      }
      function allInvoices() {
        var out = [], seen = {};
        function add(pid, iv, auto) {
          var key = pid + "/" + iv.id;
          if (seen[key]) return;
          seen[key] = 1;
          out.push({ key, src: "linked", auto: !!auto, pid, iv, no: iv.no, date: iv.date, due: iv.due, total: TK.invoiceTotal(iv), paid: iv.status === "collected", pname: cache[pid] && cache[pid].name });
        }
        if (d.projectId && cache[d.projectId]) (cache[d.projectId].invoices || []).forEach(function(iv) {
          add(d.projectId, iv, true);
        });
        (d.invoices || []).forEach(function(x) {
          if (x.src === "linked" && x.store === "doc") {
            var dd = docCache[x.invoiceId];
            if (dd) out.push({ key: "doc/" + x.invoiceId, src: "linked", store: "doc", docId: x.invoiceId, ref: x, iv: dd.iv, link: dd.link, no: dd.iv.no, date: dd.iv.date, due: dd.iv.due, total: TK.invoiceTotal(dd.iv), paid: dd.iv.status === "collected" });
            else out.push({ key: x.id, src: "linked", store: "doc", docId: x.invoiceId, ref: x, missing: true, no: x.no, date: x.date, total: num(x.amount), paid: x.status === "collected" });
          } else if (x.src === "linked") {
            var p = cache[x.projectId], iv = p && (p.invoices || []).filter(function(i) {
              return i.id === x.invoiceId;
            })[0];
            if (iv) add(x.projectId, iv, false);
            else if (!seen[x.projectId + "/" + x.invoiceId]) out.push({ key: x.id, src: "linked", ref: x, missing: true, no: x.no, date: x.date, total: num(x.amount), paid: x.status === "collected" });
          } else out.push({ key: x.id, src: "manual", ref: x, no: x.no, date: x.date, total: num(x.amount), paid: x.status === "collected", note: x.note });
        });
        return out;
      }
      function finNow() {
        var o = { collected: 0, pending: 0 };
        allInvoices().forEach(function(v) {
          if (v.paid) o.collected += v.total;
          else o.pending += v.total;
        });
        return o;
      }
      function paysNow() {
        return allInvoices().filter(function(v) {
          return v.paid;
        }).map(function(v) {
          return { date: v.iv && v.iv.collectedAt || v.date || "", note: [v.no ? "#" + v.no : "", v.note || ""].filter(Boolean).join(" · "), amount: v.total };
        });
      }
      function loadFin() {
        var ids = {};
        if (d.projectId) ids[d.projectId] = 1;
        (d.invoices || []).forEach(function(x) {
          if (x.src === "linked" && x.projectId) ids[x.projectId] = 1;
        });
        var docIds = (d.invoices || []).filter(function(x) {
          return x.src === "linked" && x.store === "doc" && !docCache[x.invoiceId];
        }).map(function(x) {
          return x.invoiceId;
        });
        var docLoads = docIds.map(function(did) {
          return TK.invStore.load(did).then(function(dd) {
            docCache[did] = dd;
          }, function() {
          });
        });
        Promise.all(Object.keys(ids).map(ensureProj).concat(docLoads)).then(function() {
          proj = d.projectId ? cache[d.projectId] || null : null;
          drawPend();
          refresh();
          if (tab === "pay") showTab("pay");
        });
      }
      function setPaid(v, paid) {
        if (v.src === "manual") {
          v.ref.status = paid ? "collected" : "pending";
          changed();
        } else if (v.store === "doc" && v.iv) {
          v.iv.status = paid ? "collected" : "pending";
          v.iv.collectedAt = paid ? TK.today() : "";
          TK.invStore.save(v.iv, docCache[v.docId] && docCache[v.docId].link);
        } else if (v.iv) {
          v.iv.status = paid ? "collected" : "pending";
          v.iv.collectedAt = paid ? TK.today() : "";
          var p = cache[v.pid];
          TK.save("project", v.pid, p.name, p);
        }
        drawPend();
        refresh();
      }
      function srcBadge(v) {
        if (v.src === "manual" && v.ref && v.ref.syncedFromInvoiceId) return h("span", { className: "tkx-src is-synced", title: T("Logged automatically when the invoice was marked Paid."), text: "⇄ " + T("Synced from Invoice") + " #" + (v.no || "") });
        var linked = v.src === "linked";
        return h("span", { className: "tkx-src " + (linked ? "is-linked" : "is-manual"), title: linked ? T("Comes from the Invoices tool. It updates when you change the invoice there.") : T("Typed in here. It is not connected to the Invoices tool.") }, [svgEl("tkx-src-ic", linked ? '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>' : '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>'), " " + T(linked ? "Linked" : "Manual")]);
      }
      function drawPend() {
        TK.clear(pendEl);
        var list = allInvoices().filter(function(v) {
          return !v.paid;
        });
        if (!list.length) return;
        var ro = !!root.closest(".tk-readonly");
        pendEl.appendChild(h("section", { className: "tk-card" }, [h("h3", { className: "tk-card-title", text: T("Pending billing") + " — " + T("invoices waiting to be paid") })].concat(list.map(function(v) {
          return h("div", { className: "tk-row-link" }, [h("div", { style: "flex:1" }, [h("strong", { "data-no-translate": "", text: v.no || T("Invoice") }), " ", srcBadge(v), h("div", { className: "small muted", "data-no-translate": "", text: v.date ? TK.fmtDay(v.date) + (v.due ? " · " + T("due") + " " + TK.fmtDay(v.due) : "") : "" })]), h("strong", { "data-no-translate": "", text: money(v.total) }), ro || v.missing ? null : TK.btn("✓ " + T("Mark as collected"), function() {
            setPaid(v, true);
          }, "btn btn-primary btn-sm")]);
        }))));
      }
      function refresh() {
        var t = totals(d);
        var f = finNow();
        if (sumEls.warn) {
          TK.clear(sumEls.warn);
          var w0 = TK.overInvoiced ? TK.overInvoiced(proj && num(proj.contract) > 0 ? num(proj.contract) : t.budget, f.collected + f.pending) : null;
          if (w0) sumEls.warn.appendChild(w0);
        }
        if (sumEls.mPay) {
          var pr0 = f.collected - t.actual;
          sumEls.mPay.textContent = money(f.collected);
          sumEls.mPayS.textContent = f.pending > 0 ? money(f.pending) + " " + T("pending") : T("Total received");
          sumEls.mSpent.textContent = money(t.actual);
          sumEls.mSpentS.textContent = T("Total spent");
          sumEls.mBud.textContent = money(t.budget);
          sumEls.mBudS.textContent = T("Contract amount");
          if (liveEl && liveEl._s) {
            liveEl._s.textContent = money(t.actual);
            liveEl._b.textContent = money(t.budget);
            liveEl._p.textContent = (pr0 < 0 ? "−" : "") + money(Math.abs(pr0));
            liveEl._p.className = pr0 < -5e-3 ? "is-bad" : pr0 > 5e-3 ? "is-good" : "";
          }
          sumEls.mProfit.textContent = money(pr0);
          sumEls.mProfit.className = "tkx-mv " + (pr0 < -5e-3 ? "tkx-over" : pr0 > 5e-3 ? "tkx-under" : "");
          sumEls.mProfitS.textContent = f.collected <= 0 && t.actual > 0 ? T("No payments received yet") : T("Current profit");
        }
        if (sumEls.hProfit) {
          var pr = f.collected - t.actual;
          sumEls.hProfit.textContent = money(pr);
          sumEls.hProfit.className = "tkx-hv " + (pr < -5e-3 ? "tkx-over" : pr > 5e-3 ? "tkx-under" : "");
        }
        if (sumEls.hExp) {
          sumEls.hExp.textContent = money(t.under);
          sumEls.hExp.className = "tkx-hv " + uoCls(t.under);
        }
        if (sumEls.hOwe) {
          var ow = owedOf(d);
          sumEls.hOwe.textContent = money(ow);
          sumEls.hOwe.className = "tkx-hv " + (ow > 0 ? "tkx-over" : "");
        }
        sumEls.budget.textContent = money(t.budget);
        sumEls.actual.textContent = money(t.actual);
        sumEls.under.textContent = uoText(t.under);
        sumEls.under.className = "tkx-sum-v " + uoCls(t.under);
        sumEls.collected.textContent = money(f.collected);
        sumEls.pending.textContent = money(f.pending);
        sumEls.balance.textContent = money(t.budget - f.collected);
        sumEls.left.textContent = T("Collected minus spent") + ": " + money(f.collected - t.actual) + (t.left > 0 ? " · " + money(t.left) + " " + T("of the contract amount isn't spent yet") : "");
        var mx = Math.max(t.budget, t.actual, 1);
        sumEls.barB.style.width = t.budget / mx * 100 + "%";
        sumEls.barA.style.width = t.actual / mx * 100 + "%";
        sumEls.barA.classList.toggle("is-over", t.actual > t.budget && t.actual > 0);
        d.sections.forEach(function(s) {
          var x = t.sec[s.id], e = reg.secs[s.id];
          if (!e) return;
          e.b.textContent = money(x.budget);
          e.a.textContent = x.actual ? money(x.actual) : money(0);
          e.u.textContent = uoText(x.under);
          e.u.className = "tk-r tkx-sub " + uoCls(x.under);
          e.cnt.textContent = s.rows.length;
          if (e.ha) {
            e.ha.textContent = T("Actual") + " " + (x.actual ? money(x.actual) : money(0));
            e.hb.textContent = " / " + T("Contract") + " " + money(x.budget);
          }
        });
        d.sections.forEach(function(s) {
          s.rows.forEach(function(r) {
            var e = reg.rows[r.id];
            if (!e) return;
            e.bIn.placeholder = money(num(r.hrs) * num(r.rate) + num(r.units) * num(r.urate) + num(r.fixed));
            e.bIn.classList.toggle("is-typed", !empty(r.budget));
            if (hasActual(r)) {
              var u = budgetOf(r) - actualOf(r);
              e.u.textContent = uoText(u);
              e.u.className = "tk-r tkx-uo " + uoCls(u);
            } else {
              e.u.textContent = "";
              e.u.className = "tk-r tkx-uo";
            }
            if (e.logBtn) e.logBtn.textContent = r.log.length ? (e.open() ? "▾ " : "▸ ") + T("Expenses") + " (" + r.log.length + ")" : "+ " + T("Add expense");
          });
        });
      }
      var liveEl = null;
      var tab = null, filt = { kind: "all", val: "" }, showTab = function() {
      }, sumSec = null, hc = null, sheetBox = null, paneBox = null;
      function draw() {
        TK.clear(root);
        reg = { rows: {}, secs: {} };
        sumEls = {};
        var nm = h("span", { "data-no-translate": "", text: d.name || T("Expense tracker") });
        var rb = TK.renameBtn(nm, function() {
          return d.name || "";
        }, function(v) {
          d.name = v;
          nm.textContent = v;
          changed();
        });
        var menu = h("div", { className: "tkx-menu", hidden: "" }, [h("button", { type: "button", className: "tkx-menu-first", text: "🧾 " + T("Create Invoice from Expenses"), onclick: function() {
          menu.hidden = true;
          invoiceFromExpenses(d, id, finNow());
        } }), rb, h("button", { type: "button", className: "tkx-m-only", text: "👁 " + T("Report"), onclick: function() {
          menu.hidden = true;
          reportPreview(d, finNow, paysNow);
        } }), h("button", { type: "button", className: "tkx-m-only", text: "⇩ CSV", onclick: function() {
          menu.hidden = true;
          exportCsv(d);
        } }), h("button", { type: "button", className: "tkx-m-only", text: "🖨 " + T("Print"), onclick: function() {
          menu.hidden = true;
          printReport(d, finNow(), null, paysNow());
        } }), h("button", { type: "button", text: T("Tracker details"), onclick: function() {
          det.hidden = !det.hidden;
          det.open = !det.hidden;
          menu.hidden = true;
          if (!det.hidden) det.scrollIntoView({ block: "nearest" });
        } }), h("button", { type: "button", className: "tkx-d-only", text: T("Export expenses (CSV)"), onclick: function() {
          menu.hidden = true;
          exportExpensesCsv(d);
        } }), h("button", { type: "button", className: "is-danger", text: T("Delete tracker"), onclick: function() {
          if (!TK.confirmDelete(d.name || T("this tracker"))) return;
          TK.remove("tracker", id).then(function() {
            if (embed) TK.go("#project/" + d.projectId + "/expenses");
            else TK.go("#expenses");
          });
        } })]);
        var more = h("button", { type: "button", className: "tkx-more", "aria-label": T("More"), "aria-haspopup": "true", text: "⋯", onclick: function(ev) {
          ev.stopPropagation();
          menu.hidden = !menu.hidden;
        } });
        document.addEventListener("click", function off(e) {
          if (!root.isConnected) {
            document.removeEventListener("click", off);
            return;
          }
          if (!menu.hidden && !menu.contains(e.target)) menu.hidden = true;
        });
        root.appendChild(h("div", { className: "tkx-top" }, [embed ? h("span") : h("a", { className: "tkx-back", href: "#expenses", "aria-label": T("All trackers") }, [h("span", { "aria-hidden": "true", text: "←" }), h("span", { className: "tkx-bk-txt", text: T("Trackers") })]), h("div", { className: "tkx-ttl" }, [h("h1", { className: "tkx-name", onclick: function(e) {
          if (!e.target.closest(".tk-rename-in") && window.matchMedia("(max-width: 768px)").matches) rb.click();
        } }, [nm]), h("div", { className: "tkx-sub small muted", "data-no-translate": "", text: [d.client, d.location].filter(Boolean).join(" · ") })]), addPop("btn btn-primary btn-sm tkx-addbtn", ["+ " + T("Add"), " ▾"]), h("div", { className: "tkx-morewrap" }, [more, menu])]));
        var liveS = h("b", {}), liveB = h("b", {}), liveP = h("b", {});
        liveEl = h("div", { className: "tkx-live", "aria-live": "polite" }, [h("span", {}, [T("Spent") + ": ", liveS]), h("span", {}, [T("Budget") + ": ", liveB]), h("span", {}, [T("Profit") + ": ", liveP])]);
        liveEl._s = liveS;
        liveEl._b = liveB;
        liveEl._p = liveP;
        root.appendChild(liveEl);
        var det = h("details", { className: "tk-card tkx-det" }, [h("summary", { className: "tk-pdet-head" }, [h("span", { className: "tk-pdet-title", text: T("Tracker details") }), h("span", { className: "tk-pdet-sum", "data-no-translate": "", text: [d.client, d.location, d.date ? TK.fmtDay(d.date) : ""].filter(Boolean).join(" · ") })]), h("div", { className: "tk-form tk-form-compact" }, [TK.field("Name", d.name, function(v) {
          d.name = v;
          changed();
        }, { cls: "tk-field-2" }), TK.field("Project / client", d.client, function(v) {
          d.client = v;
          changed();
        }), TK.field("Location", d.location, function(v) {
          d.location = v;
          changed();
        }), TK.field("Date", d.date, function(v) {
          d.date = v;
          changed();
        }, { type: "date" }), projectPick(), TK.field("Notes", d.notes, function(v) {
          d.notes = v;
          changed();
        }, { rows: 1, cls: "tk-field-2", placeholder: "Scope, who pays, what counts as an expense…" })])]);
        det.hidden = true;
        root.appendChild(det);
        var t = totals(d);
        var mk = function(k, label, hint) {
          sumEls[k] = h("div", { className: "tkx-sum-v" });
          return h("div", { className: "tkx-sum-box", title: hint ? T(hint) : null }, [h("div", { className: "tkx-sum-h", text: T(label) }), sumEls[k]]);
        };
        var mkIn = function(k, label, hint) {
          var box = mk(k, label, hint);
          return box;
        };
        sumEls.barB = h("div", { className: "tkx-bar tkx-bar-b" });
        sumEls.barA = h("div", { className: "tkx-bar tkx-bar-a" });
        sumEls.left = h("p", { className: "small muted tkx-left" });
        sumSec = h("section", { className: "tk-card tkx-summary" }, [h("div", { className: "tkx-bars", "aria-hidden": "true" }, [h("div", { className: "tkx-bar-row" }, [h("span", { text: T("ACTUAL") }), h("div", { className: "tkx-bar-track" }, [sumEls.barA])]), h("div", { className: "tkx-bar-row" }, [h("span", { text: T("CONTRACT") }), h("div", { className: "tkx-bar-track" }, [sumEls.barB])])]), h("div", { className: "tkx-sum tkx-sum6" }, [mk("budget", "CONTRACT AMOUNT"), mk("actual", "ACTUAL SPENDING"), mk("under", "UNDER/OVER", "Under = still earning. Over = you have spent more than the contract amount."), mkIn("collected", "COLLECTED AMOUNT", "Money received. It comes from the invoices you mark as collected in the project."), mkIn("pending", "PENDING BILLING", "Invoiced but not paid yet."), mk("balance", "REMAINING BALANCE", "Contract amount minus the collected amount.")]), sumEls.left]);
        hc = function(k, label, hint) {
          sumEls[k] = h("div", { className: "tkx-hv" });
          return h("div", { className: "tkx-hc", title: T(hint) }, [h("div", { className: "tkx-hl", text: T(label) }), sumEls[k], h("div", { className: "tkx-hs small muted", text: T(hint) })]);
        };
        sumEls.warn = h("div", { className: "tkx-warnslot" });
        root.appendChild(sumEls.warn);
        var ICONS = { pay: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v.01M18 14.5v.01"/></svg>', spent: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>', budget: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v9h9"/><path d="M20.5 15A9 9 0 1 1 9 3.5"/></svg>', summary: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>' };
        var MET = [["pay", "pay", "Payments", "mPay", "mPayS"], ["spent", "spent", "Expenses", "mSpent", "mSpentS"], ["budget", "budget", "Budget", "mBud", "mBudS"], ["summary", "summary", "Summary", "mProfit", "mProfitS"]];
        var metrics = h("div", { className: "tkx-metrics", role: "tablist" });
        MET.forEach(function(m) {
          sumEls[m[3]] = h("div", { className: "tkx-mv" });
          sumEls[m[4]] = h("div", { className: "tkx-ms small muted" });
          metrics.appendChild(h("button", { type: "button", role: "tab", className: "tkx-mc", "data-t": m[0], onclick: function() {
            showTab(m[0]);
          } }, [svgEl("tkx-mi tkx-mi-" + m[0], ICONS[m[1]]), h("span", { className: "tkx-ml", text: T(m[2]) }), sumEls[m[3]], sumEls[m[4]]]));
        });
        root.appendChild(metrics);
        drawPend();
        sheetBox = h("div", { className: "tkx-sheetbox" });
        paneBox = h("div", { className: "tkx-panebox" });
        function addFlow(fn) {
          return function() {
            fn(d, function(rows) {
              addRows(d, rows);
              changed();
              draw();
              TK.toast(rows.length + " " + T("rows added."), "ok");
            });
          };
        }
        var tb2 = h("div", { className: "tkx-tb2" }, [h("div", { className: "tkx-tb2-l" }, [h("button", { type: "button", className: "tkx-tb2-add", onclick: function() {
          addRowsSheet([{ icon: "⇩", title: T("From an estimate"), sub: T("Pull the rows from an estimate you saved"), go: addFlow(flows.estimate) }, { icon: "⇧", title: T("From a file"), sub: T("Excel, CSV or PDF. AI reads the list for you"), go: addFlow(flows.file) }, { icon: "🗄", title: T("From my Database"), sub: T("Use items and prices you already saved"), go: addFlow(flows.db) }]);
        } }, [h("span", { text: "＋" }), h("b", { text: T("Add rows") }), h("span", { className: "tkx-tb2-car", text: "▾" })]), h("button", { type: "button", className: "tkx-tb2-b", onclick: function() {
          var ns = newSection(T("New section"));
          secOpen[ns.id] = true;
          d.sections.push(ns);
          changed();
          draw();
        } }, [h("b", { text: "+ " + T("Section") })])]), h("div", { className: "tkx-tb2-r" }, [h("button", { type: "button", className: "tkx-tb2-b", title: T("Create Invoice from Expenses"), onclick: function() {
          invoiceFromExpenses(d, id, finNow());
        } }, [h("span", { text: "🧾" }), h("b", { text: T("Invoice") })]), h("button", { type: "button", className: "tkx-tb2-b", onclick: function() {
          reportPreview(d, finNow, paysNow);
        } }, [h("span", { text: "👁" }), h("b", { text: T("Report") })]), h("button", { type: "button", className: "tkx-tb2-b", onclick: function() {
          exportCsv(d);
        } }, [h("span", { text: "⇩" }), h("b", { text: "CSV" })]), h("button", { type: "button", className: "tkx-tb2-b is-main", onclick: function() {
          printReport(d, finNow(), null, paysNow());
        } }, [h("span", { text: "🖨" }), h("b", { text: T("Print") })]), moreMenu([["👁", T("Report"), function() {
          reportPreview(d, finNow, paysNow);
        }], ["⇩", "CSV", function() {
          exportCsv(d);
        }], ["🖨", T("Print"), function() {
          printReport(d, finNow(), null, paysNow());
        }]])])]);
        sheetBox.appendChild(tb2);
        var table = h("table", { className: "tk-table tkx-table" });
        table.appendChild(h("thead", {}, [h("tr", { className: "tkx-h2" }, [h("th", { text: T("Item") }), h("th", { className: "tk-r", text: T("Contract amount") }), h("th", { className: "tk-r", text: T("Actual spending") }), h("th", { className: "tk-r", text: T("Under/Over") }), h("th", { className: "tkx-noprint" })])]));
        d.sections.forEach(function(s) {
          table.appendChild(sectionBody(s));
        });
        sheetBox.appendChild(h("div", { className: "tk-print" }, [h("h2", { className: "tk-print-only", "data-no-translate": "", text: (d.name || "") + " — " + T("Expense tracker") }), h("div", { className: "tk-scroll tkx-scroll" }, [table])]));
        sheetBox.appendChild(h("p", { className: "tk-tip small", text: T("Press + Add expense on an item to list what you spent (date, expense name, cost). The costs add up in Actual spending and come off the contract amount. Under/Over is green when you're still under the contract amount and red when you're over.") }));
        if (!tab || ["pay", "spent", "budget", "summary"].indexOf(tab) < 0) tab = entriesOf(d).length ? "spent" : "budget";
        showTab = function(k) {
          tab = k;
          root.classList.remove("tkx-editing");
          [].forEach.call(metrics.querySelectorAll("button[data-t]"), function(b) {
            var on = b.getAttribute("data-t") === k;
            b.classList.toggle("is-on", on);
            b.setAttribute("aria-selected", String(on));
          });
          sheetBox.hidden = k !== "budget";
          paneBox.hidden = k === "budget";
          TK.clear(paneBox);
          if (k === "spent") paneBox.appendChild(expensesPane());
          else if (k === "summary") paneBox.appendChild(summaryPane());
          else if (k === "pay") paneBox.appendChild(paymentsPane());
          refresh();
        };
        root.appendChild(paneBox);
        root.appendChild(sheetBox);
        root.appendChild(h("button", { type: "button", className: "tkx-share", "aria-label": T("Export expenses (CSV)"), title: T("Export expenses (CSV)"), onclick: function() {
          exportExpensesCsv(d);
        } }, [svgEl("", '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>')]));
        root.appendChild(h("div", { className: "tkx-fabwrap" }, [addPop("tkx-fab", [h("span", { "aria-hidden": "true", text: "+" })])]));
        showTab(tab);
        refresh();
        loadFin();
      }
      function addPop(cls, label) {
        var ro = !!root.closest(".tk-readonly");
        var pop = h("div", { className: "tkx-addpop", role: "menu", hidden: "" }, [h("button", { type: "button", role: "menuitem", onclick: function() {
          pop.hidden = true;
          quickAdd();
        } }, [h("strong", { text: T("Add expense") }), h("span", { className: "small muted", text: T("What you spent: amount, vendor, date") })]), ro ? null : h("button", { type: "button", role: "menuitem", onclick: function() {
          pop.hidden = true;
          showTab("pay");
          generateInvoice();
        } }, [h("strong", { text: T("Add an invoice") }), h("span", { className: "small muted", text: T("Bill the client with the full invoice generator") })])]);
        var btn = h("button", { type: "button", className: cls, "aria-haspopup": "true", onclick: function(ev) {
          ev.stopPropagation();
          pop.hidden = !pop.hidden;
        } }, label);
        document.addEventListener("click", function off(e) {
          if (!root.isConnected) {
            document.removeEventListener("click", off);
            return;
          }
          if (!pop.hidden && !pop.contains(e.target)) pop.hidden = true;
        });
        return h("div", { className: "tkx-addwrap" }, [btn, pop]);
      }
      function pill(x, onChange) {
        var b = h("button", { type: "button", className: "tkx-paid " + (isPaid(x) ? "is-paid" : "is-owed"), title: T("Tap to change"), text: isPaid(x) ? T("Paid") : T("Not paid") });
        b.addEventListener("click", function(ev) {
          ev.stopPropagation();
          x.paid = !isPaid(x);
          changed();
          b.className = "tkx-paid " + (isPaid(x) ? "is-paid" : "is-owed");
          b.textContent = isPaid(x) ? T("Paid") : T("Not paid");
          refresh();
          if (onChange) onChange();
        });
        return b;
      }
      function expensesPane() {
        var box = h("div", { className: "tkx-pane" });
        var all = entriesOf(d);
        if (!all.length) {
          box.appendChild(h("div", { className: "tkx-empty" }, [h("div", { className: "tkx-empty-ic", "aria-hidden": "true", text: "🧾" }), h("strong", { text: T("No expenses yet") }), h("p", { className: "small muted", text: T("Log each cost as it happens: amount, who you paid, what it was for. It takes about 10 seconds.") }), TK.btn("+ " + T("Add expense"), function() {
            quickAdd();
          }, "btn btn-primary")]));
          return box;
        }
        var chips = h("div", { className: "tkx-fchips" }), list = h("div", { className: "tkx-exlist" }), foot = h("div", { className: "tkx-total" });
        var vendorSet = [], secSet = [];
        all.forEach(function(o) {
          var v = String(o.e.vendor || "").trim();
          if (v && vendorSet.indexOf(v) < 0) vendorSet.push(v);
          if (secSet.indexOf(o.sec.name) < 0) secSet.push(o.sec.name);
        });
        function pick(kind, val) {
          filt.kind = kind;
          filt.val = val;
          drawChips();
          drawList();
        }
        function chip(label, kind, val, raw) {
          var on = filt.kind === kind && (val === void 0 || filt.val === val);
          return h("button", { type: "button", className: "tkx-chip" + (on ? " is-on" : ""), onclick: function() {
            pick(kind, val);
          } }, [raw ? label : h("span", { "data-no-translate": "", text: label })]);
        }
        function drawChips() {
          TK.clear(chips);
          chips.appendChild(chip(T("All"), "all", void 0, true));
          var n = all.filter(function(o) {
            return !isPaid(o.e);
          }).length;
          if (n) chips.appendChild(chip(T("Not paid") + " (" + n + ")", "unpaid", void 0, true));
          vendorSet.forEach(function(v) {
            chips.appendChild(chip(v, "vendor", v));
          });
          secSet.forEach(function(sn) {
            chips.appendChild(chip(sn, "sec", sn));
          });
        }
        function match(o) {
          if (filt.kind === "unpaid") return !isPaid(o.e);
          if (filt.kind === "vendor") return String(o.e.vendor || "").trim() === filt.val;
          if (filt.kind === "sec") return o.sec.name === filt.val;
          return true;
        }
        function drawList() {
          TK.clear(list);
          var rows = all.filter(match), sum = 0, owe = 0;
          if (!rows.length) {
            list.appendChild(h("p", { className: "tk-empty small", text: T("Nothing matches.") }));
            TK.clear(foot);
            return;
          }
          rows.forEach(function(o) {
            sum += num(o.e.amount);
            if (!isPaid(o.e)) owe += num(o.e.amount);
            var left = h("button", { type: "button", className: "tkx-exmain", onclick: function() {
              quickAdd(o);
            } }, [h("strong", { "data-no-translate": "", text: o.e.vendor || o.e.note || T("Expense") }), h("span", { className: "small muted", "data-no-translate": "", text: [o.e.vendor && o.e.note ? o.e.note : "", o.sec.name].filter(Boolean).join(" · ") })]);
            list.appendChild(h("div", { className: "tkx-ex" }, [left, h("div", { className: "tkx-exr" }, [h("strong", { "data-no-translate": "", text: money(num(o.e.amount)) }), h("span", { className: "small muted", text: o.e.date ? TK.fmtDay(o.e.date) : "" }), isPaid(o.e) ? null : pill(o.e, function() {
              drawChips();
              drawList();
            })])]));
          });
          TK.clear(foot);
          foot.appendChild(h("div", { className: "tkx-trow" }, [h("span", { text: T("Total cost") }), h("strong", { "data-no-translate": "", text: money(sum) })]));
          if (owe > 0) foot.appendChild(h("div", { className: "tkx-trow is-owed" }, [h("span", { text: T("Not paid") }), h("strong", { "data-no-translate": "", text: money(owe) })]));
        }
        box.appendChild(chips);
        box.appendChild(list);
        box.appendChild(foot);
        drawChips();
        drawList();
        return box;
      }
      function summaryPane() {
        var box = h("div", { className: "tkx-pane" });
        box.appendChild(h("div", { className: "tkx-hero is-3" }, [hc("hProfit", "Profit so far", "Collected minus spent"), hc("hExp", "Expected profit", "Contract amount minus all costs"), hc("hOwe", "You still owe", "Expenses not paid yet")]));
        box.appendChild(h("h3", { className: "tkx-h3", text: T("Vendors") }));
        box.appendChild(vendorsPane());
        box.appendChild(h("details", { className: "tk-card tkx-all" }, [h("summary", { text: T("All numbers and pending billing") }), sumSec, pendEl]));
        return box;
      }
      function invoiceDialog(ex) {
        var no = h("input", { type: "text", maxlength: "40", placeholder: T("Invoice number"), "aria-label": T("Invoice number"), value: ex ? ex.ref.no || "" : "" });
        var date = h("input", { type: "date", "aria-label": T("Date"), value: ex ? ex.ref.date || TK.today() : TK.today() });
        var amt = h("input", { type: "number", inputmode: "decimal", step: "0.01", min: "0", placeholder: "0.00", "aria-label": T("Amount"), value: ex ? ex.ref.amount : "" });
        var paid = h("input", { type: "checkbox", checked: ex ? ex.paid : false });
        var err = h("p", { className: "field-error", role: "alert" });
        function save() {
          var a = num(amt.value);
          if (!(a > 0)) {
            err.textContent = T("Enter the amount.");
            amt.focus();
            return;
          }
          var x = ex ? ex.ref : { id: TK.uid(), src: "manual" };
          x.no = no.value.trim() || T("Invoice");
          x.date = date.value || TK.today();
          x.amount = a;
          x.status = paid.checked ? "collected" : "pending";
          if (!ex) d.invoices.push(x);
          changed();
          dlg.close();
          drawPend();
          refresh();
          showTab("pay");
        }
        var btns = [TK.btn(T("Save"), save, "btn btn-primary")];
        if (ex) btns.push(h("button", { type: "button", className: "btn-link btn-link-danger", text: T("Delete"), onclick: function() {
          d.invoices.splice(d.invoices.indexOf(ex.ref), 1);
          changed();
          dlg.close();
          drawPend();
          refresh();
          showTab("pay");
        } }));
        var dlg = modal(ex ? "Edit invoice" : "Add invoice", [h("div", { className: "tkx-qa" }, [h("div", { className: "field" }, [h("label", { text: T("Invoice number") }), no]), h("div", { className: "field-row" }, [h("div", { className: "field" }, [h("label", { text: T("Amount") }), amt]), h("div", { className: "field" }, [h("label", { text: T("Date") }), date])]), h("label", { className: "tkx-qa-paid" }, [paid, h("span", {}, [h("strong", { text: T("Paid") }), h("span", { className: "small muted", text: " " + T("Turn on if the client already paid this invoice.") })])]), h("p", { className: "small muted", text: T("This invoice is typed in here. To connect real invoices, use Import from Invoices.") }), err, h("div", { className: "tkx-qa-btns" }, btns)])], { cls: "tkx-qadlg" });
        amt.focus();
      }
      function generateInvoice(old) {
        var S = TK.invStore;
        var host = Object.assign({}, S.prefs.get(), d.invPrefs || {}, { name: d.name, client: d.client, address: d.location, invoices: old ? [old.iv] : [] });
        sheetBox.hidden = true;
        paneBox.hidden = false;
        TK.clear(paneBox);
        root.classList.add("tkx-editing");
        paneBox.appendChild(h("p", { className: "muted", text: T("Loading…") }));
        S.all().then(function(rows) {
          TK.clear(paneBox);
          var box = h("div");
          paneBox.appendChild(box);
          TK.invoiceEditor({ box, p: host, old: old ? old.iv : null, contract: Math.max(num(proj && proj.contract), totals(d).budget), nextNo: S.nextNo(rows), list: function() {
            showTab("pay");
          }, rerender: function() {
            showTab("pay");
          }, on: function() {
            var iv = old ? host.invoices[0] : host.invoices[host.invoices.length - 1];
            var link = old && old.link ? old.link : { type: "tracker", id, name: d.name };
            d.invPrefs = { invoiceFrom: host.invoiceFrom, invoiceTerms: host.invoiceTerms, invoiceVat: host.invoiceVat, invoiceLicense: host.invoiceLicense, invoiceCur: host.invoiceCur, invoiceRet: host.invoiceRet, invoicePay: host.invoicePay };
            S.prefs.set(host);
            docCache[iv.id] = { iv, link };
            if (!old) d.invoices.push({ id: TK.uid(), src: "linked", store: "doc", invoiceId: iv.id, no: iv.no, date: iv.date, amount: TK.invoiceTotal(iv), status: iv.status === "collected" ? "collected" : "pending" });
            else d.invoices.forEach(function(x) {
              if (x.store === "doc" && x.invoiceId === iv.id) {
                x.no = iv.no;
                x.date = iv.date;
                x.amount = TK.invoiceTotal(iv);
                x.status = iv.status === "collected" ? "collected" : "pending";
              }
            });
            changed();
            S.save(iv, link).then(function() {
              TK.toast(T("Invoice saved."), "ok");
            }, function(e) {
              TK.toast(e.message, "error");
            });
          } });
        });
      }
      function importDialog() {
        var body = h("div", { className: "tkx-imp" }, [h("p", { className: "muted small", text: T("Loading…") })]);
        var dlg = modal("Import from Invoices", [body, h("div", { className: "tkx-qa-btns", style: "margin-top:10px" })], { cls: "tkx-qadlg" });
        TK.invStore.all().then(function(rows) {
          TK.clear(body);
          var have = {};
          allInvoices().forEach(function(v) {
            if (v.src === "linked") have[v.key] = 1;
          });
          var picks = [];
          if (!rows.length) {
            body.appendChild(h("p", { className: "tk-empty small", text: T("No invoices yet. Create them in the Invoices tool, then come back.") }));
            return;
          }
          var q = h("input", { type: "search", className: "tk-filter", placeholder: T("Search invoices"), "aria-label": T("Search invoices") });
          body.appendChild(q);
          var listEl = h("div");
          body.appendChild(listEl);
          var count = h("strong", { className: "small" }), add = h("button", { type: "button", className: "btn btn-primary", disabled: "" });
          function upd() {
            count.textContent = picks.length + " " + T("selected");
            add.textContent = T("Add") + " " + picks.length;
            add.disabled = !picks.length;
          }
          function keyOf(r) {
            return r.src === "doc" ? "doc/" + r.id : r.pid + "/" + r.id;
          }
          function drawRows() {
            TK.clear(listEl);
            var t = q.value.trim().toLowerCase();
            rows.filter(function(r) {
              return !t || (r.no + " " + r.client + " " + r.text + " " + TK.invStore.linkLabel(r.link)).toLowerCase().indexOf(t) !== -1;
            }).forEach(function(r) {
              var taken = !!have[keyOf(r)], cb = h("input", { type: "checkbox", disabled: taken ? "" : null, checked: picks.indexOf(r) >= 0 });
              cb.addEventListener("change", function() {
                if (cb.checked) picks.push(r);
                else picks.splice(picks.indexOf(r), 1);
                upd();
              });
              listEl.appendChild(h("label", { className: "tkx-impr" + (taken ? " is-taken" : "") }, [cb, h("span", { className: "tkx-impm" }, [h("strong", { "data-no-translate": "", text: r.no }), h("span", { className: "small muted", "data-no-translate": "", text: [r.client, TK.invStore.linkLabel(r.link), r.date ? TK.fmtDay(r.date) : ""].filter(Boolean).join(" · ") })]), h("span", { className: "tkx-impr-r" }, [h("strong", { "data-no-translate": "", text: money(r.total) }), h("span", { className: "small " + (r.status === "collected" ? "muted" : ""), text: taken ? T("Already added") : r.status === "collected" ? T("Paid") : T("Not paid") })])]));
            });
          }
          q.addEventListener("input", drawRows);
          drawRows();
          add.addEventListener("click", function() {
            picks.forEach(function(r) {
              if (r.src === "doc") d.invoices.push({ id: TK.uid(), src: "linked", store: "doc", invoiceId: r.id, no: r.no, date: r.date, amount: r.total, status: r.status });
              else {
                cache[r.pid] = r.pdata;
                d.invoices.push({ id: TK.uid(), src: "linked", projectId: r.pid, invoiceId: r.id, no: r.no, date: r.date, amount: r.total, status: r.status });
              }
            });
            changed();
            dlg.close();
            loadFin();
            TK.toast(picks.length + " " + T("invoices linked."), "ok");
          });
          dlg.querySelector(".tkx-qa-btns").appendChild(add);
          dlg.querySelector(".tkx-qa-btns").appendChild(count);
          upd();
        }, function(err) {
          TK.clear(body).appendChild(h("p", { className: "tk-empty", text: err.message }));
        });
      }
      function paymentsPane() {
        var box = h("div", { className: "tkx-pane" });
        var f = finNow(), inv = allInvoices(), ro = !!root.closest(".tk-readonly");
        box.appendChild(h("div", { className: "tkx-hero is-3" }, [h("div", { className: "tkx-hc" }, [h("div", { className: "tkx-hl", text: T("Total received") }), h("div", { className: "tkx-hv tkx-under", text: money(f.collected) })]), h("div", { className: "tkx-hc" }, [h("div", { className: "tkx-hl", text: T("Pending billing") }), h("div", { className: "tkx-hv " + (f.pending > 0 ? "tkx-over" : ""), text: money(f.pending) })]), h("div", { className: "tkx-hc" }, [h("div", { className: "tkx-hl", text: T("Remaining balance") }), h("div", { className: "tkx-hv", text: money(totals(d).budget - f.collected) })])]));
        if (!ro) box.appendChild(h("div", { className: "tkx-invbar" }, [TK.btn("+ " + T("Add an invoice"), function() {
          generateInvoice();
        }, "btn btn-primary btn-sm"), TK.btn("⇩ " + T("Import from Invoices"), importDialog, "btn btn-secondary btn-sm"), TK.btn("✎ " + T("Add manually"), function() {
          invoiceDialog();
        }, "btn btn-secondary btn-sm")]));
        if (!inv.length) {
          box.appendChild(h("div", { className: "tkx-empty" }, [h("div", { className: "tkx-empty-ic", "aria-hidden": "true", text: "🧾" }), h("strong", { text: T("No invoices yet") }), h("p", { className: "small muted", text: T("Import invoices from the Invoices tool (they stay linked), or add one by hand.") })]));
          return box;
        }
        var list = h("div", { className: "tkx-exlist" });
        inv.slice().sort(function(a, b) {
          return String(b.date || "").localeCompare(String(a.date || ""));
        }).forEach(function(v) {
          var clickable = !ro && (v.src === "manual" || v.store === "doc" && v.iv);
          var left = h(clickable ? "button" : "div", { className: "tkx-exmain", type: clickable ? "button" : null, onclick: clickable ? function() {
            if (v.src === "manual") invoiceDialog(v);
            else generateInvoice({ iv: v.iv, link: v.link });
          } : null }, [h("strong", { "data-no-translate": "" }, [v.no || T("Invoice"), " ", srcBadge(v)]), h("span", { className: "small muted", "data-no-translate": "", text: [v.date ? TK.fmtDay(v.date) + (!v.paid && v.due ? " · " + T("due") + " " + TK.fmtDay(v.due) : "") : "", v.src === "linked" && v.pname && !v.auto ? v.pname : "", v.missing ? T("Source invoice not found") : "", v.note || ""].filter(Boolean).join(" · ") })]);
          var right = [h("strong", { "data-no-translate": "", text: money(v.total) })];
          if (v.paid) right.push(ro || v.missing ? h("span", { className: "tkx-paid is-paid", text: T("Paid") }) : h("button", { type: "button", className: "tkx-paid is-paid", title: T("Tap to change"), text: T("Paid"), onclick: function() {
            setPaid(v, false);
            showTab("pay");
          } }));
          else right.push(ro || v.missing ? h("span", { className: "tkx-paid is-owed", text: T("Not paid") }) : TK.btn("✓ " + T("Mark as collected"), function() {
            setPaid(v, true);
            showTab("pay");
          }, "btn btn-primary btn-sm"));
          var links = [];
          if (v.src === "linked" && !v.missing) links.push(h("a", { href: v.store === "doc" ? "#invoices/" + encodeURIComponent(v.docId) : "#project/" + v.pid + "/invoices", text: T("Open invoice") + " →" }));
          if (v.src === "linked" && !v.auto && !ro) links.push(h("button", { type: "button", className: "tkx-unlink", text: T("Unlink"), onclick: function() {
            d.invoices = d.invoices.filter(function(x) {
              return !(x.src === "linked" && (v.ref && x === v.ref || (v.store === "doc" ? x.store === "doc" && x.invoiceId === v.docId : v.pid === x.projectId && v.iv && v.iv.id === x.invoiceId)));
            });
            changed();
            drawPend();
            refresh();
            showTab("pay");
          } }));
          if (links.length) right.push(h("div", { className: "tkx-links" }, links));
          list.appendChild(h("div", { className: "tkx-ex" }, [left, h("div", { className: "tkx-exr" }, right)]));
        });
        box.appendChild(list);
        return box;
      }
      function vendorsPane() {
        var box = h("div", { className: "tkx-pane" }), vs = vendorsOf(d), owe = owedOf(d);
        if (!vs.length) {
          box.appendChild(h("div", { className: "tkx-empty" }, [h("div", { className: "tkx-empty-ic", "aria-hidden": "true", text: "🏷" }), h("strong", { text: T("No vendors yet") }), h("p", { className: "small muted", text: T("Add a vendor to each expense to see what you've spent with them and what you still owe.") }), TK.btn("+ " + T("Add expense"), function() {
            quickAdd();
          }, "btn btn-primary")]));
          return box;
        }
        box.appendChild(h("div", { className: "tkx-owe" }, [h("span", { className: "tkx-hl", text: T("You still owe") }), h("strong", { className: owe > 0 ? "tkx-over" : "", text: money(owe) })]));
        vs.forEach(function(v) {
          var nm = v.name || T("No vendor");
          box.appendChild(h("div", { className: "tkx-vd" }, [h("button", { type: "button", className: "tkx-vmain", onclick: function() {
            filt.kind = v.name === "" ? "all" : "vendor";
            filt.val = v.name;
            showTab("spent");
          } }, [h("strong", { "data-no-translate": "", text: nm }), h("span", { className: "small muted", text: v.count + " " + T(v.count === 1 ? "expense" : "expenses") + " · " + T("spent") + " " + money(v.total) })]), h("div", { className: "tkx-vr" }, [v.owed > 0 ? h("span", { className: "tkx-paid is-owed", text: T("Not paid") + " " + money(v.owed) }) : h("span", { className: "tkx-paid is-paid", text: T("Paid") }), v.owed > 0 ? TK.btn(T("Mark all paid"), function() {
            entriesOf(d).forEach(function(o) {
              if (String(o.e.vendor || "").trim() === v.name && !isPaid(o.e)) o.e.paid = true;
            });
            changed();
            refresh();
            showTab("summary");
          }, "btn btn-secondary btn-sm") : null])]));
        });
        return box;
      }
      function quickAdd(ex) {
        var vs = vendorsOf(d).map(function(v) {
          return v.name;
        }).filter(Boolean);
        var amount = h("input", { type: "number", inputmode: "decimal", step: "0.01", min: "0", className: "tkx-qa-amount", placeholder: "0.00", "aria-label": T("Amount"), value: ex ? ex.e.amount : "" });
        var dl = h("datalist", { id: "tkx-vendors" }, vs.map(function(n) {
          return h("option", { value: n });
        }));
        var vendor = h("input", { type: "text", list: "tkx-vendors", maxlength: "80", placeholder: T("Who was paid? e.g. Smith Lumber"), "aria-label": T("Vendor"), autocomplete: "off", value: ex ? ex.e.vendor || "" : "" });
        var note = h("input", { type: "text", maxlength: "160", placeholder: T("What was it for? e.g. Framing lumber"), "aria-label": T("What it was for"), value: ex ? ex.e.note || "" : "" });
        var date = h("input", { type: "date", "aria-label": T("Date"), value: ex ? ex.e.date || TK.today() : TK.today() });
        var where = h("select", { "aria-label": T("Budget item") }, [h("option", { value: "", text: T("No item yet (Unassigned)") })]);
        d.sections.forEach(function(sc) {
          if (!sc.rows.length) return;
          var og = h("optgroup", { label: sc.name });
          sc.rows.forEach(function(rw) {
            og.appendChild(h("option", { value: rw.id, text: rw.task || T("Item") }));
          });
          where.appendChild(og);
        });
        if (ex) where.value = ex.row.id;
        var paid = h("input", { type: "checkbox", checked: ex ? isPaid(ex.e) : true });
        var err = h("p", { className: "field-error", role: "alert" });
        function save(again) {
          var a = num(amount.value);
          if (!(a > 0)) {
            err.textContent = T("Enter the amount.");
            amount.focus();
            return;
          }
          var target = null;
          if (where.value) d.sections.forEach(function(sc) {
            sc.rows.forEach(function(rw) {
              if (rw.id === where.value) target = rw;
            });
          });
          if (!target) target = unassignedRow(d);
          var x = ex ? ex.e : { id: TK.uid() };
          x.date = date.value || TK.today();
          x.vendor = vendor.value.trim();
          x.note = note.value.trim();
          x.amount = a;
          x.paid = !!paid.checked;
          if (ex && ex.row !== target) {
            ex.row.log.splice(ex.row.log.indexOf(x), 1);
            if (!ex.row.log.length) ex.row.actual = "";
            pushEntry(target, x);
          } else if (!ex) pushEntry(target, x);
          changed();
          dlg.close();
          draw();
          TK.toast(T(ex ? "Expense updated." : "Expense added."), "ok");
          if (again) setTimeout(function() {
            quickAdd();
          }, 200);
        }
        var btns = [TK.btn(T("Save"), function() {
          save(false);
        }, "btn btn-primary")];
        if (!ex) btns.push(TK.btn(T("Save and add another"), function() {
          save(true);
        }, "btn btn-secondary"));
        if (ex) btns.push(h("button", { type: "button", className: "btn-link btn-link-danger", text: T("Delete"), onclick: function() {
          ex.row.log.splice(ex.row.log.indexOf(ex.e), 1);
          if (!ex.row.log.length) ex.row.actual = "";
          changed();
          dlg.close();
          draw();
        } }));
        var dlg = modal(ex ? "Edit expense" : "Add expense", [h("div", { className: "tkx-qa" }, [h("label", { className: "tkx-qa-amt" }, [h("span", { text: T("Amount") }), h("span", { className: "tkx-qa-cur" }, [h("b", { text: "$" }), amount])]), h("div", { className: "field" }, [h("label", { text: T("Vendor") }), vendor, dl]), h("div", { className: "field" }, [h("label", { text: T("What it was for") }), note]), h("div", { className: "field-row" }, [h("div", { className: "field" }, [h("label", { text: T("Date") }), date]), h("div", { className: "field" }, [h("label", { text: T("Budget item") }), where])]), h("label", { className: "tkx-qa-paid" }, [paid, h("span", {}, [h("strong", { text: T("Paid") }), h("span", { className: "small muted", text: " " + T("Turn off if you still owe this.") })])]), err, h("div", { className: "tkx-qa-btns" }, btns)])], { cls: "tkx-qadlg" });
        amount.focus();
      }
      function projectPick() {
        var sel = h("select", { "aria-label": T("Project") }, [h("option", { value: "", text: T("Not linked to a project") })]);
        TK.list("project").then(function(res2) {
          res2.docs.filter(function(x) {
            return x.data && !x.shared;
          }).forEach(function(x) {
            sel.appendChild(h("option", { value: x.id, text: x.title || T("Untitled") }));
          });
          sel.value = d.projectId || "";
        }, function() {
        });
        sel.addEventListener("change", function() {
          d.projectId = sel.value;
          changed();
          draw();
        });
        return h("div", { className: "field" }, [h("label", { text: T("Project (for invoices)") }), sel]);
      }
      function numCell(r, key, label, ph) {
        var el = TK.cell(r[key], function(v, inp) {
          r[key] = inp.value === "" ? "" : num(inp.value);
          changed();
          refresh();
        }, { type: "number", label, placeholder: ph || "" });
        return el;
      }
      function sectionBody(s) {
        var tb = h("tbody", { className: "tkx-sec" });
        var cnt = h("span", { className: "tkx-cnt" }), subB = h("td", { className: "tk-r tkx-sub" }), subA = h("td", { className: "tk-r tkx-sub" }), subU = h("td", { className: "tk-r tkx-sub" });
        var hdrA = h("b", { className: "tkx-hdr-a" }), hdrB = h("span", { className: "tkx-hdr-b" });
        reg.secs[s.id] = { b: subB, a: subA, u: subU, cnt, ha: hdrA, hb: hdrB };
        var isOpen = secOpen[s.id] === void 0 ? s.rows.length > 0 : secOpen[s.id];
        if (!isOpen) tb.classList.add("is-collapsed");
        var chev = h("button", { type: "button", className: "tkx-chev tkx-noprint", "aria-expanded": isOpen ? "true" : "false", "aria-label": T("Show or hide this section"), onclick: function() {
          var nowOpen = tb.classList.toggle("is-collapsed") === false;
          secOpen[s.id] = nowOpen;
          chev.setAttribute("aria-expanded", nowOpen ? "true" : "false");
        } }, [h("span", { "aria-hidden": "true", text: "▾" })]);
        var hdrTot = h("span", { className: "tkx-hdr-tot" }, [hdrA, hdrB]);
        var nameIn = TK.cell(s.name, function(v) {
          s.name = v;
          changed();
        }, { label: "Section name" });
        nameIn.classList.add("tkx-secname");
        var delSec = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove section"), title: T("Remove section"), text: "×", onclick: function() {
          if (s.rows.length && !window.confirm(T("Remove this section and its") + " " + s.rows.length + " " + T("rows") + "? " + T("This can't be undone."))) return;
          d.sections.splice(d.sections.indexOf(s), 1);
          changed();
          draw();
        } });
        tb.appendChild(h("tr", { className: "tk-group tkx-gr" }, [h("td", { colspan: "4" }, [chev, nameIn, cnt, hdrTot]), h("td", { className: "tkx-noprint tkx-delcell" }, [delSec])]));
        s.rows.forEach(function(r) {
          var budgetIn = TK.cell(r.budget, function(v, inp) {
            r.budget = inp.value === "" ? "" : num(inp.value);
            changed();
            refresh();
          }, { type: "number", label: "Contract amount", placeholder: "" });
          budgetIn.classList.add("tkx-bin");
          var actualIn = TK.cell(actualOf(r) && r.log.length ? actualOf(r) : r.actual, function(v, inp) {
            r.actual = inp.value === "" ? "" : num(inp.value);
            changed();
            refresh();
          }, { type: "number", label: "Actual spending" });
          if (r.log.length) {
            actualIn.disabled = true;
            actualIn.title = T("Total of the expenses listed under this item.");
            actualIn.value = r2(actualOf(r));
          }
          var uoTd = h("td", { className: "tk-r tkx-uo" });
          var logBtn = h("button", { type: "button", className: "btn btn-secondary btn-sm tkx-log", onclick: function() {
            if (!r.log.length) {
              r.log.push({ id: TK.uid(), date: TK.today(), note: "", amount: "" });
              r.actual = "";
              changed();
            }
            openLog[r.id] = !openLog[r.id];
            draw();
          } });
          var del = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove row"), title: T("Remove row"), text: "×", onclick: function() {
            s.rows.splice(s.rows.indexOf(r), 1);
            changed();
            draw();
          } });
          logBtn.textContent = r.log.length ? (openLog[r.id] ? "▾ " : "▸ ") + T("Expenses") + " (" + r.log.length + ")" : "+ " + T("Add expense");
          var tr = h("tr", { className: "tkx-row" }, [h("td", {}, [TK.cell(r.task, function(v) {
            r.task = v;
            changed();
          }, { label: "Item", placeholder: T("Item") }), r.desc ? h("div", { className: "small muted", "data-no-translate": "", text: r.desc }) : null]), h("td", { className: "tk-r" }, [mw(budgetIn)]), h("td", { className: "tk-r" }, [mw(actualIn)]), uoTd, h("td", { className: "tkx-noprint tkx-acts" }, [logBtn, del])]);
          reg.rows[r.id] = { bIn: budgetIn, u: uoTd, actual: actualIn, logBtn, open: function() {
            return !!openLog[r.id];
          } };
          tb.appendChild(tr);
          if (openLog[r.id]) tb.appendChild(logRow(r));
        });
        tb.appendChild(h("tr", { className: "tkx-addrow tkx-noprint" }, [h("td", { colspan: "5" }, [TK.btn("+ " + T("Add item"), function() {
          var nr = newRow();
          s.rows.push(nr);
          changed();
          draw();
          setTimeout(function() {
            var f = root.querySelector('tr[data-row="' + nr.id + '"] input');
            if (f) f.focus();
          }, 0);
        }, "btn-link small")])]));
        tb.appendChild(h("tr", { className: "tkx-subrow" }, [h("td", { className: "tkx-sublbl", text: T("Total") + " — " + s.name }), subB, subA, subU, h("td", { className: "tkx-noprint" })]));
        tb.lastChild.children[0].setAttribute("data-no-translate", "");
        [].forEach.call(tb.querySelectorAll("tr.tkx-row"), function(tr, i) {
          tr.setAttribute("data-row", s.rows[i].id);
        });
        return tb;
      }
      function logRow(r) {
        var list = h("div", { className: "tkx-logbox" }), totalEl = null;
        function drawLog() {
          TK.clear(list);
          r.log.forEach(function(x) {
            list.appendChild(h("div", { className: "tkx-logline" }, [TK.cell(x.date, function(v) {
              x.date = v;
              changed();
            }, { type: "date", label: "Date" }), TK.cell(x.vendor || "", function(v) {
              x.vendor = v;
              changed();
            }, { label: "Vendor", placeholder: T("Vendor") }), TK.cell(x.note, function(v) {
              x.note = v;
              changed();
            }, { label: "Expense name", placeholder: T("Expense name, e.g. Diesel, Smith Fuel invoice 4412") }), mw(TK.cell(x.amount, function(v) {
              x.amount = v;
              changed();
              refresh();
              var a = reg.rows[r.id] && reg.rows[r.id].actual;
              if (a) a.value = r2(actualOf(r));
              if (totalEl) totalEl.textContent = T("Total") + ": " + money(actualOf(r));
            }, { type: "number", label: "Cost" })), h("div", { className: "tkx-logend" }, [h("label", { className: "tkx-paidchk" }, [(function() {
              var c = h("input", { type: "checkbox", checked: isPaid(x), "aria-label": T("Paid") });
              c.addEventListener("change", function() {
                x.paid = c.checked;
                changed();
                refresh();
              });
              return c;
            })(), " " + T("Paid")]), h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
              r.log.splice(r.log.indexOf(x), 1);
              if (!r.log.length) r.actual = "";
              changed();
              draw();
            } })])]));
          });
          totalEl = h("span", { className: "small muted", text: T("Total") + ": " + money(actualOf(r)) });
          list.appendChild(h("div", { className: "tkx-logadd" }, [TK.btn("+ " + T("Add expense"), function() {
            if (!r.log.length && !empty(r.actual)) r.log.push({ id: TK.uid(), date: TK.today(), note: T("Earlier total"), amount: num(r.actual) });
            r.log.push({ id: TK.uid(), date: TK.today(), vendor: "", note: "", amount: "", paid: true });
            r.actual = "";
            changed();
            draw();
          }, "btn btn-secondary btn-sm"), totalEl]));
        }
        drawLog();
        return h("tr", { className: "tkx-logrow tkx-noprint" }, [h("td", { colspan: "5" }, [list])]);
      }
      draw();
    }, function(err) {
      TK.clear(root).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  TK.views.expenses = function(root, params) {
    if (params && params[0] === "new") setTimeout(function() {
      startDialog();
    }, 0);
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Expense Tracker" }), h("p", { className: "tk-sub", text: "Track what your work costs against a budget: software, gear, materials, manpower and every other expense. Start from a Freelancer template, an estimate, an Excel list, your Database or by hand." })]), h("div", { className: "tk-actions" }, [TK.btn("+ " + T("New tracker"), function() {
      startDialog();
    }, "btn btn-primary btn-sm")])]));
    var listEl = h("div", { className: "tk-list" }, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(listEl);
    root.appendChild(h("div", { className: "tk-tip" }, [h("strong", { text: T("How it works") + " " }), h("span", { text: T("Each tracker is one job or one budget. Budget comes from your plan (hours × rate, units × rate, fixed cost); you type the actual amounts as bills come in, and Under/Over shows where you stand.") })]));
    root.appendChild(h("div", { className: "inv-onejob" }, [h("span", { "aria-hidden": "true", text: "🔒" }), h("span", { text: T("Every invoice belongs to one project. The money it collects counts only for that project, so it can never end up in a shared pool and be spent on another job by accident.") })]));
    var statsEl = h("div", { className: "xl-stats" }), barEl = h("div", { className: "xl-bar" });
    root.insertBefore(barEl, listEl);
    var LOCKKEY = "pv_xl_lock_off", lockOff = false;
    try {
      lockOff = localStorage.getItem(LOCKKEY) === "1";
    } catch (e) {
    }
    if (!lockOff) {
      var lockBanner = h("div", { className: "xl-lockbanner small" }, [h("span", { "aria-hidden": "true", text: "🔒" }), h("span", { text: T("Collected money stays in each job.") }), h("button", { type: "button", className: "xl-lockx", "aria-label": T("Dismiss"), text: "✕", onclick: function() {
        lockBanner.remove();
        try {
          localStorage.setItem(LOCKKEY, "1");
        } catch (e) {
        }
      } })]);
      root.insertBefore(lockBanner, barEl);
    }
    function cardMenu(items) {
      var menu = h("div", { className: "xl-menu", role: "menu", hidden: "" }, items.map(function(it) {
        return h("button", { type: "button", role: "menuitem", className: "xl-menu-item" + (it[2] ? " is-danger" : ""), text: it[0], onclick: function(e) {
          e.stopPropagation();
          close();
          it[1]();
        } });
      }));
      var btn = h("button", { type: "button", className: "xl-more", "aria-haspopup": "menu", "aria-expanded": "false", "aria-label": T("More actions"), text: "•••", onclick: function(e) {
        e.preventDefault();
        e.stopPropagation();
        if (menu.hidden) open();
        else close();
      } });
      var wrap = h("div", { className: "xl-morewrap" }, [btn, menu]);
      function away(e) {
        if (!wrap.isConnected) {
          off();
          return;
        }
        if (!wrap.contains(e.target)) close();
      }
      function key(e) {
        if (e.key === "Escape") {
          close();
          btn.focus();
        }
      }
      function off() {
        document.removeEventListener("pointerdown", away, true);
        document.removeEventListener("keydown", key);
      }
      function open() {
        document.querySelectorAll(".xl-menu:not([hidden])").forEach(function(m) {
          m.hidden = true;
        });
        menu.hidden = false;
        btn.setAttribute("aria-expanded", "true");
        document.addEventListener("pointerdown", away, true);
        document.addEventListener("keydown", key);
      }
      function close() {
        menu.hidden = true;
        btn.setAttribute("aria-expanded", "false");
        off();
      }
      return wrap;
    }
    listEl.className = "xl-grid";
    var filter = "all", jobs = [];
    function draw() {
      TK.clear(listEl);
      var shown = jobs.filter(function(j) {
        return filter === "all" || filter === "over" && j.over || filter === "owing" && j.owe > 0;
      });
      if (!shown.length) {
        listEl.appendChild(h("p", { className: "tk-empty", text: jobs.length ? T("No job matches this filter.") : T("No trackers yet. Press + New tracker.") }));
        if (!jobs.length) listEl.appendChild(h("button", { type: "button", className: "btn btn-primary xl-empty-btn", text: "+ " + T("New tracker"), onclick: function() {
          startDialog();
        } }));
        return;
      }
      shown.forEach(function(j) {
        var doc = j.doc, tEl = h("strong", { "data-no-translate": "", text: doc.title || T("Untitled") });
        var pct = j.budget > 0 ? Math.min(100, Math.round(j.actual / j.budget * 100)) : 0;
        var rn = TK.renameBtn(tEl, function() {
          return doc.title || "";
        }, function(v) {
          doc.title = v;
          tEl.textContent = v;
          TK.renameDoc("tracker", doc.id, v);
        });
        function duplicate() {
          TK.load("tracker", doc.id).then(function(r) {
            var c = JSON.parse(JSON.stringify(r.doc.data));
            c.name = (c.name || "") + " (" + T("copy") + ")";
            createTracker(c);
          });
        }
        function destroy() {
          if (!TK.confirmDelete(doc.title || T("this tracker"))) return;
          TK.remove("tracker", doc.id).then(function() {
            TK.go("#expenses");
          });
        }
        var sumCell = function(label, val, cls) {
          return h("div", {}, [h("span", { className: "est-tot-l xl-l", text: T(label) }), h("strong", { className: cls || "", text: val })]);
        };
        listEl.appendChild(h("div", { className: "xl-card" + (j.over ? " is-over" : "") }, [h("a", { className: "xl-main", href: "#expense/" + doc.id, onclick: function(e) {
          if (e.target.closest && e.target.closest(".tk-rename-in")) e.preventDefault();
        } }, [h("div", { className: "xl-head" }, [h("span", { className: "cdash-ic cdash-exp", "aria-hidden": "true", text: "＄" }), h("span", { className: "xl-name" }, [tEl, h("span", { className: "small muted" }, [h("span", { className: "xl-upd", text: T("Updated") + " " }), new Date(doc.updatedAt).toLocaleDateString()])]), j.rows ? h("span", { className: "tk-tag " + (j.over ? "tkx-over" : "tkx-under"), text: j.over ? T("Over budget") : T("On track") }) : h("span", { className: "tk-tag xl-pill-empty", text: T("Empty") }), h("span", { className: "xl-chev", "aria-hidden": "true", text: "›" })]), j.rows ? h("div", { className: "xl-strip" }, [sumCell("Spent", money(j.actual)), sumCell("Budget", money(j.budget)), sumCell("Profit", (j.profit < 0 ? "−" : "") + money(Math.abs(j.profit)), j.profit < 0 ? "xl-bad" : "xl-good")]) : h("div", { className: "xl-helper", text: T("Tap to add materials, labor & budget") + " →" }), j.rows ? h("div", { className: "xl-nums" }, [h("div", {}, [h("span", { className: "est-tot-l xl-l", text: T("Spent") }), h("strong", { className: "xl-big", text: money(j.actual) })]), h("div", { className: "xl-r" }, [h("span", { className: "est-tot-l xl-l", text: T("of budget") }), h("strong", { text: money(j.budget) })])]) : h("p", { className: "small muted xl-nothing", text: T("Nothing entered yet.") }), j.rows ? h("div", { className: "xl-track" + (j.over ? " is-over" : ""), "aria-label": pct + "%" }, [h("span", { style: "width:" + pct + "%" })]) : null, j.rows ? h("div", { className: "xl-foot" }, [h("div", {}, [h("span", { className: "est-tot-l xl-l", text: T("Collected") }), h("strong", { className: "xl-good", text: money(j.collected) })]), h("div", {}, [h("span", { className: "est-tot-l xl-l", text: T("You owe") }), h("strong", { className: j.owe > 0 ? "xl-warn" : "", text: money(j.owe) })]), h("div", {}, [h("span", { className: "est-tot-l xl-l", text: T("Profit so far") }), h("strong", { className: j.profit < 0 ? "xl-bad" : "xl-good", text: (j.profit < 0 ? "−" : "") + money(Math.abs(j.profit)) })])]) : null]), h("div", { className: "xl-lock small muted" }, ["🔒 " + T("Collected money stays in this job")]), h("div", { className: "tk-actions xl-acts" }, [rn, TK.btn(T("Copy"), duplicate), h("button", { type: "button", className: "tk-x", "aria-label": T("Delete"), text: "×", onclick: destroy })]), cardMenu([[T("Rename"), function() {
          rn.click();
        }], [T("Duplicate"), duplicate], [T("Delete"), destroy, true]])]));
      });
    }
    function drawBar() {
      TK.clear(barEl);
      [["all", "All", jobs.length], ["over", "Over budget", jobs.filter(function(j) {
        return j.over;
      }).length], ["owing", "Owing", jobs.filter(function(j) {
        return j.owe > 0;
      }).length]].forEach(function(f) {
        barEl.appendChild(h("button", { type: "button", className: "tkx-chip" + (filter === f[0] ? " is-on" : ""), text: T(f[1]) + " (" + f[2] + ")", onclick: function() {
          filter = f[0];
          drawBar();
          draw();
        } }));
      });
    }
    function drawStats() {
      TK.clear(statsEl);
      var t = jobs.reduce(function(a, j) {
        a.b += j.budget;
        a.s += j.actual;
        a.c += j.collected;
        a.o += j.owe;
        return a;
      }, { b: 0, s: 0, c: 0, o: 0 });
      [["Budget, all jobs", t.b, ""], ["Spent so far", t.s, ""], ["Collected", t.c, "xl-good"], ["You still owe", t.o, t.o > 0 ? "xl-warn" : ""]].forEach(function(x) {
        statsEl.appendChild(h("div", { className: "xl-stat" }, [h("span", { className: "est-tot-l xl-l", text: T(x[0]) }), h("strong", { className: x[2], text: money(x[1]) })]));
      });
    }
    Promise.all([TK.list("tracker"), (TK.invStore && TK.invStore.all ? TK.invStore.all() : Promise.resolve([])).catch(function() {
      return [];
    })]).then(function(r) {
      var inv = r[1];
      jobs = r[0].docs.map(function(doc) {
        var s = doc.summary || {}, col = 0;
        inv.forEach(function(v) {
          var l = v.link || {};
          if (l.type === "tracker" && l.id === doc.id || l.type === "project" && s.projectId && l.id === s.projectId) {
            if (v.status === "collected") col += num(v.total);
          }
        });
        var actual = num(s.actual), budget = num(s.budget);
        return { doc, rows: s.rows, budget, actual, owe: num(s.owed), collected: col, profit: col - actual, over: s.rows && num(s.under) < -5e-3 };
      });
      drawStats();
      drawBar();
      draw();
    }, function(err) {
      TK.clear(listEl).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  function createTracker(d, after) {
    var id = TK.uid();
    TK.save("tracker", id, d.name, d);
    TK.flush().then(function() {
      TK.go("#expense/" + id);
      if (after) after();
    });
  }
  function startDialog() {
    var name = h("input", { type: "text", id: "tkx-name", maxlength: "120", value: T("New expense tracker"), placeholder: T("e.g. My freelance business — 2027 expenses") });
    function begin(kind) {
      var d = blank(name.value.trim() || T("New expense tracker"));
      if (kind === "freelance") {
        d.sections = FREELANCE.map(function(x) {
          return newSection(T(x));
        });
        dlg.close();
        createTracker(d);
        return;
      }
      if (kind === "blank") {
        dlg.close();
        createTracker(d);
        return;
      }
      flows[kind](d, function(rows) {
        addRows(d, rows);
        createTracker(d);
      });
      dlg.close();
    }
    var card = function(icon, title, text, kind) {
      return h("button", { type: "button", className: "tkx-start", onclick: function() {
        begin(kind);
      } }, [h("span", { className: "tkx-start-ic", "aria-hidden": "true", text: icon }), h("span", {}, [h("strong", { text: T(title) }), h("span", { className: "small muted", text: T(text) })])]);
    };
    var dlg = modal("New expense tracker", [h("div", { className: "field" }, [h("label", { for: "tkx-name", text: T("Name your tracker") }), name, h("span", { className: "hint small muted", text: T("You can rename it any time from the ⋯ menu.") })]), h("p", { className: "small muted", text: T("How do you want to fill it?") }), h("div", { className: "tkx-starts" }, [card("∑", "From an estimate", "Bring over the BOM materials, manpower and costs of a saved estimate.", "estimate"), card("⇧", "From a file", "Upload an Excel, CSV or PDF cost list. AI reads it and you check the rows.", "file"), card("🗄", "From my Database", "Pick materials, labor rates and subcontractors you saved.", "db"), card("💼", "Freelancer", "Start with sections a freelancer needs: software, gear, internet, travel, taxes. Set a budget, then log what you spend.", "freelance"), card("✎", "Type it in", "Start with empty sections (materials, manpower, rentals, diesel…) and fill them yourself.", "blank")])]);
    name.focus();
    name.select();
  }
})();
(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, mq = window.matchMedia("(max-width: 700px)");
  function cash(v) {
    var n = parseFloat(v);
    return v !== "" && isFinite(n) ? "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—";
  }
  function amt(inp) {
    if (!inp) return "—";
    if (inp.value !== "") return cash(inp.value);
    var ph = inp.placeholder || "";
    return /[1-9]/.test(ph) ? ph : "—";
  }
  function parts(tr) {
    var c = Array.prototype.filter.call(tr.children, function(x) {
      return !x.classList.contains("tkx-rsum");
    });
    return { tdItem: c[0], tdCon: c[1], tdAct: c[2], tdUo: c[3], tdActs: c[4], item: c[0] && c[0].querySelector("input"), code: c[0] && c[0].querySelector(".small"), con: c[1] && c[1].querySelector("input"), act: c[2] && c[2].querySelector("input"), log: c[4] && c[4].querySelector(".tkx-log"), del: c[4] && c[4].querySelector(".tk-x") };
  }
  function refresh(tr) {
    var s = tr.querySelector(":scope > .tkx-rsum"), p = parts(tr);
    if (!s || !p.item) return;
    var sig = [p.item.value, p.con && p.con.value, p.con && p.con.placeholder, p.act && p.act.value, p.act && p.act.placeholder, p.tdUo && p.tdUo.textContent, p.code && p.code.textContent].join("|");
    if (tr._sig === sig) return;
    tr._sig = sig;
    s.textContent = "";
    var uo = (p.tdUo && p.tdUo.textContent || "").trim(), over = p.tdUo && /over|neg|bad/i.test(p.tdUo.className + " " + (p.tdUo.firstChild && p.tdUo.firstChild.className || ""));
    var m = uo.match(/(over|under)/i), kind = m ? m[1].toLowerCase() : "", amount = uo.replace(/\s*(over|under)\s*/i, "").trim();
    var hasAct = p.act && p.act.value !== "";
    var pill = kind ? h("span", { className: "tkx-rs-p is-" + kind, text: amount + " " + T(kind === "over" ? "over budget" : "under budget") }) : h("span", { className: "tkx-rs-p is-none", text: hasAct ? T("On budget") : T("Not spent yet") });
    s.appendChild(h("div", { className: "tkx-rs", tabindex: "0", role: "button", "aria-label": T("Edit this item") }, [h("span", { className: "tkx-rs-n", "data-no-translate": "", text: p.item.value || T("Untitled item") }), pill, h("span", { className: "tkx-rs-go", "aria-hidden": "true", text: "›" }), h("span", { className: "tkx-rs-c", "data-no-translate": "", text: p.code ? p.code.textContent : "" }), h("span", { className: "tkx-rs-v" }, [h("span", {}, [h("small", { text: T("Contract") }), h("b", { text: amt(p.con) })]), h("span", {}, [h("small", { text: T("Actual") }), h("b", { text: hasAct ? amt(p.act) : "—" })])])]));
  }
  function decorate() {
    if (!document.querySelector(".tkx-table")) return;
    Array.prototype.forEach.call(document.querySelectorAll("tr.tkx-row"), function(tr) {
      if (!tr.querySelector(":scope > .tkx-rsum")) {
        var td = document.createElement("td");
        td.className = "tkx-rsum";
        td.colSpan = 5;
        tr.insertBefore(td, tr.firstChild);
      }
      refresh(tr);
    });
  }
  var raf = 0;
  new MutationObserver(function() {
    if (raf) return;
    raf = requestAnimationFrame(function() {
      raf = 0;
      decorate();
    });
  }).observe(document.body, { childList: true, subtree: true });
  decorate();
  setInterval(decorate, 800);
  ["input", "change"].forEach(function(ev) {
    document.addEventListener(ev, function(e) {
      var tr = e.target.closest && e.target.closest("tr.tkx-row");
      if (tr) setTimeout(function() {
        refresh(tr);
      }, 60);
    });
  });
  function sheet(tr) {
    var p = parts(tr);
    if (!p.item) return;
    var dlg = h("dialog", { className: "tkx-dlg" }), uoBox = h("div", { className: "tkx-dlg-uo" });
    function close() {
      try {
        dlg.close();
      } catch (e) {
      }
      dlg.remove();
      if (tr.isConnected) refresh(tr);
    }
    function mirror(orig, label, opts) {
      var inp = h("input", { type: orig.type === "number" ? "number" : "text", value: orig.value, inputmode: orig.getAttribute("inputmode") || null, placeholder: orig.placeholder || "", "aria-label": label, className: "tkx-dlg-in" });
      ["input", "change"].forEach(function(ev) {
        inp.addEventListener(ev, function() {
          orig.value = inp.value;
          orig.dispatchEvent(new Event(ev, { bubbles: true }));
          setTimeout(showUo, 80);
        });
      });
      var wrap = h("label", { className: "tkx-dlg-f" }, [h("span", { text: label }), opts && opts.money ? h("span", { className: "tkx-money", "data-cur": "$" }, [inp]) : inp]);
      return wrap;
    }
    function showUo() {
      var uo = (p.tdUo && p.tdUo.textContent || "").trim();
      uoBox.textContent = "";
      uoBox.appendChild(h("span", { text: T("Under/Over") }));
      uoBox.appendChild(h("b", { text: uo || "—" }));
    }
    showUo();
    dlg.appendChild(h("div", { className: "tkx-dlg-h" }, [h("b", { "data-no-translate": "", text: p.item.value || T("Item") }), h("button", { type: "button", className: "tkx-dlg-x", "aria-label": T("Close"), text: "✕", onclick: close })]));
    dlg.appendChild(mirror(p.item, T("Item")));
    if (p.code && p.code.textContent) dlg.appendChild(h("p", { className: "tkx-dlg-code", "data-no-translate": "", text: p.code.textContent }));
    dlg.appendChild(h("div", { className: "tkx-dlg-two" }, [h("div", { className: "tkx-dlg-f" }, [h("span", { text: T("Contract amount") }), h("div", { className: "tkx-dlg-ro", title: T("Set by your budget plan") }, [h("b", { text: amt(p.con) }), h("small", { text: "🔒" })])]), mirror(p.act, T("Actual spending"), { money: true })]));
    dlg.appendChild(uoBox);
    dlg.appendChild(h("p", { className: "tkx-dlg-note", text: T("The contract amount comes from your budget plan and cannot be changed here.") }));
    dlg.appendChild(h("div", { className: "tkx-dlg-acts" }, [p.log ? h("button", { type: "button", className: "btn btn-secondary", text: "+ " + T("Add expense"), onclick: function() {
      close();
      p.log.click();
    } }) : null, p.del ? h("button", { type: "button", className: "btn tkx-dlg-del", text: T("Remove item"), onclick: function() {
      close();
      p.del.click();
    } }) : null, h("button", { type: "button", className: "btn btn-primary tkx-dlg-done", text: T("Done"), onclick: close })]));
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
  document.addEventListener("click", function(e) {
    if (!mq.matches) return;
    var s = e.target.closest && e.target.closest(".tkx-rsum");
    if (s) sheet(s.parentNode);
  });
  document.addEventListener("keydown", function(e) {
    if ((e.key === "Enter" || e.key === " ") && mq.matches && e.target.classList && e.target.classList.contains("tkx-rs")) {
      e.preventDefault();
      sheet(e.target.closest("tr"));
    }
  });
})();
