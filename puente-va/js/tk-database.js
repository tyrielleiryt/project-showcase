(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var cache = null, loading = null;
  function norm(db) {
    db = db || {};
    db.materials = Array.isArray(db.materials) ? db.materials : [];
    db.labor = Array.isArray(db.labor) ? db.labor : [];
    db.staff = Array.isArray(db.staff) ? db.staff : [];
    db.subs = Array.isArray(db.subs) ? db.subs : [];
    return db;
  }
  TK.dbLoad = function(fresh) {
    if (cache && !fresh) return Promise.resolve(cache);
    if (loading && !fresh) return loading;
    loading = TK.api("/api/toolkit/db").then(function(r) {
      cache = norm(r.doc && r.doc.data);
      loading = null;
      return cache;
    }, function(e) {
      loading = null;
      throw e;
    });
    return loading;
  };
  TK.dbSave = function() {
    if (cache) TK.save("db", "db", "Database", cache);
  };
  function cats() {
    return TK.estimateCatList || ["General"];
  }
  function today() {
    return TK.today();
  }
  function rate(w, b) {
    return Math.round(TK.num(w) * (1 + TK.num(b) / 100) * 100) / 100;
  }
  function putMaterial(db, it) {
    var code = String(it.code || "").toUpperCase().trim();
    if (!code) return "skip";
    var x = db.materials.filter(function(m) {
      return m.code === code;
    })[0];
    if (x) {
      var changed = TK.num(x.price) !== TK.num(it.price) || it.supplier && x.supplier !== it.supplier;
      Object.assign(x, { name: it.name || x.name, cat: it.cat || x.cat, unit: it.unit || x.unit, step: it.step || x.step, price: TK.num(it.price), supplier: it.supplier || x.supplier });
      if (changed) x.updated = today();
      return changed ? "updated" : "same";
    }
    db.materials.push({ code, name: it.name || code, cat: it.cat || "General", unit: it.unit || "EA", step: TK.num(it.step) || 1, price: TK.num(it.price), supplier: it.supplier || "", updated: today() });
    return "added";
  }
  function findLabor(db, tr) {
    return db.labor.filter(function(x) {
      return x.id === tr.id || (x.name || "").toLowerCase() === (tr.name || "").toLowerCase();
    })[0];
  }
  TK.dbDefaults = function(d) {
    return TK.dbLoad().then(function(db) {
      var byCode = {};
      d.catalogue.forEach(function(c) {
        byCode[c.code] = c;
      });
      db.materials.forEach(function(m) {
        if (byCode[m.code]) Object.assign(byCode[m.code], { price: m.price, supplier: m.supplier || byCode[m.code].supplier, name: m.name || byCode[m.code].name, unit: m.unit || byCode[m.code].unit, step: m.step || byCode[m.code].step });
        else d.catalogue.push({ code: m.code, name: m.name, cat: m.cat, unit: m.unit, step: m.step, price: m.price, supplier: m.supplier });
      });
      db.labor.forEach(function(l) {
        var t = d.trades.filter(function(x) {
          return x.id === l.id || x.name.toLowerCase() === (l.name || "").toLowerCase();
        })[0];
        if (t) {
          t.wage = l.wage;
          t.burden = l.burden;
        } else d.trades.push({ id: l.id, name: l.name, wage: l.wage, burden: l.burden });
      });
      return d;
    }, function() {
      return d;
    });
  };
  function panel(title, kids) {
    return h("section", { className: "tk-card db-tools" }, [h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: "🗄 " + T(title) })])].concat(kids));
  }
  TK.dbMaterialTools = function(d, on, rerender) {
    var box = panel("Database", [h("p", { className: "small muted", text: T("Loading…") })]);
    TK.dbLoad().then(function(db) {
      while (box.childNodes.length > 1) box.removeChild(box.lastChild);
      var have = {};
      d.catalogue.forEach(function(c) {
        have[c.code] = c;
      });
      var notIn = db.materials.filter(function(m) {
        return !have[m.code];
      });
      var diff = db.materials.filter(function(m) {
        return have[m.code] && TK.num(have[m.code].price) !== TK.num(m.price);
      });
      var pick = h("div", { className: "db-pick", hidden: "hidden" });
      var addBtn = TK.btn("⇩ " + T("Add from database") + " (" + notIn.length + ")", function() {
        if (!notIn.length) {
          TK.toast(T("Every material in your database is already in this estimate."), "ok");
          return;
        }
        pick.hidden = !pick.hidden;
        if (pick.hidden) return;
        TK.clear(pick);
        var boxes = notIn.map(function(m) {
          var cb = h("input", { type: "checkbox" });
          cb._m = m;
          return h("label", { className: "db-pick-row" }, [cb, h("span", { "data-no-translate": "", text: m.code + " · " + m.name }), h("span", { className: "small muted", text: " " + TK.money(m.price) + " / " + (m.unit || "") + (m.supplier ? " · " + m.supplier : "") })]);
        });
        var q = TK.filterBox("Find a material", function(v) {
          boxes.forEach(function(b) {
            b.hidden = v && b.textContent.toLowerCase().indexOf(v) === -1;
          });
        });
        pick.appendChild(h("div", { className: "tk-add-row" }, [q, TK.btn(T("Select all"), function() {
          boxes.forEach(function(b) {
            if (!b.hidden) b.querySelector("input").checked = true;
          });
        }), TK.btn("✓ " + T("Add the selected"), function() {
          var n = 0;
          boxes.forEach(function(b) {
            var cb = b.querySelector("input");
            if (cb.checked) {
              var m = cb._m;
              d.catalogue.push({ code: m.code, name: m.name, cat: m.cat, unit: m.unit, step: m.step, price: m.price, supplier: m.supplier });
              n++;
            }
          });
          if (!n) return;
          on();
          TK.toast(n + " " + T("materials added from the database."), "ok");
          rerender();
        }, "btn btn-primary btn-sm")]));
        boxes.forEach(function(b) {
          pick.appendChild(b);
        });
      });
      var updBtn = TK.btn("⟳ " + T("Use database prices") + " (" + diff.length + ")", function() {
        if (!diff.length) {
          TK.toast(T("Prices already match the database."), "ok");
          return;
        }
        if (!window.confirm(diff.length + " " + T("prices in this estimate will change to the database's. Continue?"))) return;
        diff.forEach(function(m) {
          var c = have[m.code];
          c.price = m.price;
          if (m.supplier) c.supplier = m.supplier;
        });
        on();
        TK.toast(T("Prices updated from the database."), "ok");
        rerender();
      });
      var saveBtn = TK.btn("⇧ " + T("Save prices to database"), function() {
        var r = { added: 0, updated: 0 };
        d.catalogue.forEach(function(c) {
          var x = putMaterial(db, c);
          if (r[x] !== void 0) r[x]++;
        });
        TK.dbSave();
        TK.toast(T("Database:") + " " + r.added + " " + T("added") + ", " + r.updated + " " + T("updated") + ".", "ok");
        rerender();
      });
      box.appendChild(h("div", { className: "tk-add-row" }, [addBtn, updBtn, saveBtn, h("a", { className: "btn-link small", href: "#database/materials", text: T("Open the database") + " →" })]));
      box.appendChild(h("p", { className: "small muted", style: "margin:4px 0 0", text: db.materials.length + " " + T("materials in your database") + (diff.length ? " · " + diff.length + " " + T("with a different price here") : "") }));
      box.appendChild(pick);
    }, function(e) {
      box.appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
    return box;
  };
  TK.dbLaborTools = function(d, on, rerender) {
    var box = panel("Database", [h("p", { className: "small muted", text: T("Loading…") })]);
    TK.dbLoad().then(function(db) {
      while (box.childNodes.length > 1) box.removeChild(box.lastChild);
      var useBtn = TK.btn("⟳ " + T("Use database rates"), function() {
        if (!db.labor.length && !db.staff.length) {
          TK.toast(T("Your database has no labor rates yet."), "error");
          return;
        }
        var n = 0;
        d.trades.forEach(function(t) {
          var l = findLabor(db, t);
          if (l && (TK.num(l.wage) !== TK.num(t.wage) || TK.num(l.burden) !== TK.num(t.burden))) {
            t.wage = l.wage;
            t.burden = l.burden;
            n++;
          }
        });
        (d.staff || []).forEach(function(st) {
          var r = db.staff.filter(function(x) {
            return x.key && x.key === st.key || (x.role || "").toLowerCase() === (st.role || "").toLowerCase();
          })[0];
          if (r && TK.num(r.rate) !== TK.num(st.rate)) {
            st.rate = r.rate;
            n++;
          }
        });
        on();
        TK.toast(n + " " + T("rates updated from the database."), "ok");
        rerender();
      });
      var saveBtn = TK.btn("⇧ " + T("Save rates to database"), function() {
        d.trades.forEach(function(t) {
          var l = findLabor(db, t);
          if (l) {
            l.wage = TK.num(t.wage);
            l.burden = TK.num(t.burden);
            l.name = t.name;
          } else db.labor.push({ id: t.id, name: t.name, wage: TK.num(t.wage), burden: TK.num(t.burden) });
        });
        (d.staff || []).forEach(function(st) {
          var r = db.staff.filter(function(x) {
            return x.key && x.key === st.key || (x.role || "").toLowerCase() === (st.role || "").toLowerCase();
          })[0];
          if (r) r.rate = TK.num(st.rate);
          else db.staff.push({ key: st.key || "", role: st.role, rate: TK.num(st.rate) });
        });
        TK.dbSave();
        TK.toast(T("Rates saved to the database."), "ok");
        rerender();
      });
      box.appendChild(h("div", { className: "tk-add-row" }, [useBtn, saveBtn, h("a", { className: "btn-link small", href: "#database/labor", text: T("Open the database") + " →" })]));
      box.appendChild(h("p", { className: "small muted", style: "margin:4px 0 0", text: db.labor.length + " " + T("trades") + " · " + db.staff.length + " " + T("site roles in your database") }));
    }, function(e) {
      box.appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
    return box;
  };
  TK.dbVendorList = function() {
    var dl = h("datalist", { id: "db-vendors" });
    TK.dbLoad().then(function(db) {
      db.subs.forEach(function(s) {
        dl.appendChild(h("option", { value: s.company, label: [T(s.trade || ""), s.kind === "supplier" ? T("Supplier") : T("Subcontractor")].filter(Boolean).join(" · ") }));
      });
    }, function() {
    });
    return dl;
  };
  TK.dbSaveVendors = function(quotes) {
    return TK.dbLoad().then(function(db) {
      var n = 0;
      quotes.forEach(function(q) {
        var name = (q.vendor || "").trim();
        if (!name) return;
        var x = db.subs.filter(function(s) {
          return (s.company || "").toLowerCase() === name.toLowerCase();
        })[0];
        var hist = { amount: TK.num(q.amount), date: q.date || today(), trade: q.cat || "General" };
        if (!x) {
          x = { id: TK.uid(), company: name, kind: q.kind === "material" ? "supplier" : "sub", trade: q.cat || "General", contact: "", email: "", phone: "", state: "", zip: "", rating: "", notes: "", quotes: [] };
          db.subs.push(x);
          n++;
        }
        x.quotes = x.quotes || [];
        if (!x.quotes.some(function(k) {
          return k.amount === hist.amount && k.date === hist.date;
        })) x.quotes.push(hist);
      });
      TK.dbSave();
      return n;
    });
  };
  var tab = "materials";
  TK.views.database = function(root, params) {
    if (params && params[0]) tab = params[0];
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("span", { className: "eyebrow", text: T("Construction VA Tools") }), h("h1", { className: "tk-title", text: T("Database") }), h("p", { className: "tk-sub", text: T("Your materials and prices, labor rates and subcontractors, shared by every estimate and project. Pull them into an estimate in BOM → Material prices, BOM → Manpower and Quotes; new estimates start with these prices and rates.") })])]));
    var area = h("div", {}, [h("p", { className: "muted", text: T("Loading…") })]);
    root.appendChild(area);
    TK.dbLoad(true).then(function(db) {
      function draw() {
        TK.clear(area);
        var TABS = [["materials", "Materials", db.materials.length], ["labor", "Labor", db.labor.length + db.staff.length], ["subs", "Subcontractors & suppliers", db.subs.length]];
        area.appendChild(h("div", { className: "tk-subtabs", role: "tablist" }, TABS.map(function(t) {
          return h("button", { type: "button", role: "tab", className: "tk-subtab" + (tab === t[0] ? " is-on" : ""), "aria-selected": String(tab === t[0]), onclick: function() {
            tab = t[0];
            history.replaceState(null, "", "#database/" + t[0]);
            draw();
          } }, [T(t[1]), " ", h("span", { className: "tk-subtab-n", text: String(t[2]) })]);
        })));
        if (tab === "labor") laborTab(area, db, draw);
        else if (tab === "subs") subsTab(area, db, draw);
        else materialsTab(area, db, draw);
      }
      draw();
    }, function(e) {
      TK.clear(area).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  };
  function save() {
    TK.dbSave();
  }
  function f(obj, key, opts, after) {
    var el = TK.cell(obj[key], function(v) {
      obj[key] = v;
      if (opts && opts.stamp) obj.updated = today();
      save();
    }, opts);
    if (after) el.addEventListener("change", after);
    return el;
  }
  function materialsTab(area, db, draw) {
    var tb = h("tbody"), rows = [], q = "", cat = "";
    db.materials.sort(function(a, b) {
      return cats().indexOf(a.cat) - cats().indexOf(b.cat) || String(a.code).localeCompare(b.code);
    });
    db.materials.forEach(function(m) {
      var mC = f(m, "code", { label: "Code" }), mN = f(m, "name", { label: "Material" }), mCat = f(m, "cat", { label: "Category", options: cats().map(function(x) {
        return [x, T(x)];
      }) }), mU = f(m, "unit", { label: "Unit" }), mS = f(m, "step", { type: "number", label: "Buy in steps of" }), mP = f(m, "price", { type: "number", label: "Price", stamp: true }), mSup = f(m, "supplier", { label: "Supplier" });
      var mRm = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        db.materials.splice(db.materials.indexOf(m), 1);
        save();
        draw();
      } });
      var r = h("tr", {}, [h("td", {}, [mC]), h("td", {}, [mN]), h("td", {}, [mCat]), h("td", {}, [mU]), h("td", { className: "tk-r" }, [mS]), h("td", { className: "tk-r" }, [mP]), h("td", {}, [mSup]), h("td", { className: "small muted", text: m.updated ? TK.fmtDay(m.updated) : "" }), h("td", {}, [mRm])]);
      if (TK.phoneRow) TK.phoneRow(r, { title: m.name || m.code, total: TK.money(TK.num(m.price)), totalLabel: T("Price"), totalSub: T("per") + " " + (m.unit || "unit"), rerender: draw, remove: mRm, removeLabel: T("Remove"), chips: [[T("Code"), m.code], [T("Unit"), m.unit], [T("Category"), T(m.cat || "")], [T("Supplier"), m.supplier]], fields: [{ el: mN, label: T("Material"), wide: true }, { el: mC, label: T("Code") }, { el: mU, label: T("Unit") }, { el: mP, label: T("Price") }, { el: mCat, label: T("Category"), wide: true }, { el: mS, label: T("Buy in steps of"), span: 2 }, { el: mSup, label: T("Supplier"), wide: true }] });
      r.setAttribute("data-q", [m.code, m.name, m.supplier].join(" ").toLowerCase());
      r.setAttribute("data-cat", m.cat || "");
      rows.push(r);
      tb.appendChild(r);
    });
    function apply() {
      rows.forEach(function(r) {
        r.hidden = !((!q || r.getAttribute("data-q").indexOf(q) !== -1) && (!cat || r.getAttribute("data-cat") === cat));
      });
    }
    var catSel = TK.cell("", function(v) {
      cat = v;
      apply();
    }, { label: "Category", options: [["", T("All categories")]].concat(cats().map(function(x) {
      return [x, T(x)];
    })) });
    var file = h("input", { type: "file", accept: ".csv,text/csv", hidden: "hidden" });
    file.addEventListener("change", function() {
      var fl = file.files[0];
      if (!fl) return;
      fl.text().then(function(txt) {
        var lines = parseCsv(txt), head = (lines.shift() || []).map(function(x) {
          return x.toLowerCase().trim();
        }), r = { added: 0, updated: 0 };
        var col = function(row, names) {
          for (var i = 0; i < names.length; i++) {
            var k = head.indexOf(names[i]);
            if (k !== -1) return row[k];
          }
          return "";
        };
        lines.forEach(function(row) {
          var x = putMaterial(db, { code: col(row, ["code"]), name: col(row, ["material", "name", "description"]), cat: col(row, ["category", "trade"]) || "General", unit: col(row, ["unit"]), step: TK.num(col(row, ["buy in steps of", "step"])) || 1, price: TK.num(String(col(row, ["price", "unit price"])).replace(/[$,]/g, "")), supplier: col(row, ["supplier", "vendor"]) });
          if (r[x] !== void 0) r[x]++;
        });
        save();
        TK.toast(T("Imported:") + " " + r.added + " " + T("added") + ", " + r.updated + " " + T("updated") + ".", "ok");
        draw();
      });
      file.value = "";
    });
    area.appendChild(TK.barCard("Materials", [TK.filterBox("Find a material", function(v) {
      q = v;
      apply();
    }), catSel, TK.btn("+ " + T("Material"), function() {
      db.materials.unshift({ code: "NEW-" + (db.materials.length + 1), name: "", cat: "General", unit: "EA", step: 1, price: 0, supplier: "", updated: today() });
      save();
      draw();
    }, "btn btn-primary btn-sm"), TK.btn(T("Import CSV"), function() {
      file.click();
    }), TK.btn("CSV", function() {
      TK.download("database-materials.csv", TK.csv([["Code", "Material", "Category", "Unit", "Buy in steps of", "Price", "Supplier", "Updated"]].concat(db.materials.map(function(m) {
        return [m.code, m.name, m.cat, m.unit, m.step, m.price, m.supplier, m.updated];
      }))), "text/csv");
    }), file], [TK.about(`Your price list for every job. Change a price here once, then press "Use database prices" in an estimate (BOM → Material prices). Import a supplier's list as CSV (columns: Code, Material, Category, Unit, Buy in steps of, Price, Supplier). "Updated" shows when a price last changed.`), db.materials.length ? null : h("div", { className: "tk-add-row" }, [TK.btn(T("Start with the sample price list"), function() {
      TK.estimateStarters.catalogue().forEach(function(c) {
        putMaterial(db, c);
      });
      save();
      draw();
    }, "btn btn-primary btn-sm"), h("span", { className: "small muted", text: T('or open an estimate and press "Save prices to database" in BOM → Material prices.') })]), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table db-table tk-boq" }, [h("thead", {}, [h("tr", {}, ["Code", "Material", "Category", "Unit", "Buy in steps of", "Price", "Supplier", "Updated", ""].map(function(x, i) {
      return h("th", { className: i === 4 || i === 5 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), tb])])]));
  }
  function laborTab(area, db, draw) {
    var L = TK.manpowerLib || { trades: [], staff: [], burden: 30 };
    var tb = h("tbody");
    db.labor.forEach(function(l) {
      var rc = h("td", { className: "tk-r tk-strong", text: TK.money(rate(l.wage, l.burden)) });
      var upd = function() {
        rc.textContent = TK.money(rate(l.wage, l.burden));
      };
      var lib = L.trades.filter(function(x) {
        return x[0] === l.id;
      })[0];
      var lN = f(l, "name", { label: "Trade" }), lW = f(l, "wage", { type: "number", label: "Wage ($/hr)" }, upd), lB = f(l, "burden", { type: "number", label: "Burden %" }, upd);
      var lRm = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        db.labor.splice(db.labor.indexOf(l), 1);
        save();
        draw();
      } });
      var lr = h("tr", {}, [h("td", {}, [lN]), h("td", { className: "tk-r" }, [lW, lib ? h("div", { className: "small muted", text: T("US avg.") + " $" + lib[2] }) : null]), h("td", { className: "tk-r" }, [lB]), rc, h("td", {}, [lRm])]);
      if (TK.phoneRow) TK.phoneRow(lr, { title: l.name, total: function() {
        return TK.money(rate(l.wage, l.burden));
      }, totalLabel: T("Rate per hour"), rerender: draw, remove: lRm, removeLabel: T("Remove"), chips: [[T("Wage"), TK.num(l.wage) ? TK.money(TK.num(l.wage)) + "/" + T("hr") : ""], [T("Burden"), TK.num(l.burden) ? l.burden + "%" : ""]], fields: [{ el: lN, label: T("Trade"), wide: true }, { el: lW, label: T("Wage ($/hr)") }, { el: lB, label: T("Burden %") }, { ro: function() {
        return TK.money(rate(l.wage, l.burden));
      }, label: T("Rate $/hr") }], help: lib ? T("US avg.") + " $" + lib[2] + "/" + T("hr") : "" });
      tb.appendChild(lr);
    });
    var sb = h("tbody");
    db.staff.forEach(function(st) {
      sb.appendChild(h("tr", {}, [h("td", {}, [f(st, "role", { label: "Role" })]), h("td", { className: "tk-r" }, [f(st, "rate", { type: "number", label: "Rate $/hr" })]), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        db.staff.splice(db.staff.indexOf(st), 1);
        save();
        draw();
      } })])]));
    });
    var addT = h("select", { className: "mp-add", "aria-label": T("Add a trade") }, [h("option", { value: "", text: "+ " + T("Add a trade…") })].concat(L.trades.filter(function(x) {
      return !db.labor.some(function(l) {
        return l.id === x[0];
      });
    }).map(function(x) {
      return h("option", { value: x[0], text: T(x[1]) + " · $" + x[2] + "/hr" });
    })).concat([h("option", { value: "custom", text: T("Other (type its name)") })]));
    addT.addEventListener("change", function() {
      var x = L.trades.filter(function(t) {
        return t[0] === addT.value;
      })[0];
      if (!addT.value) return;
      db.labor.push(x ? { id: x[0], name: T(x[1]), wage: x[2], burden: L.burden } : { id: TK.uid().slice(0, 8), name: T("New trade"), wage: 25, burden: L.burden });
      save();
      draw();
    });
    var addS = h("select", { className: "mp-add", "aria-label": T("Add a role") }, [h("option", { value: "", text: "+ " + T("Add a role…") })].concat(L.staff.filter(function(x) {
      return !db.staff.some(function(s) {
        return s.key === x[0];
      });
    }).map(function(x) {
      return h("option", { value: x[0], text: T(x[1]) + " · $" + rate(x[2], L.burden) + "/hr" });
    })).concat([h("option", { value: "custom", text: T("Other (type its name)") })]));
    addS.addEventListener("change", function() {
      var x = L.staff.filter(function(t) {
        return t[0] === addS.value;
      })[0];
      if (!addS.value) return;
      db.staff.push(x ? { key: x[0], role: T(x[1]), rate: rate(x[2], L.burden) } : { key: "", role: T("New role"), rate: 40 });
      save();
      draw();
    });
    var startUS = !db.labor.length && !db.staff.length ? TK.btn(T("Start with US averages"), function() {
      L.trades.forEach(function(x) {
        db.labor.push({ id: x[0], name: T(x[1]), wage: x[2], burden: L.burden });
      });
      L.staff.forEach(function(x) {
        db.staff.push({ key: x[0], role: T(x[1]), rate: rate(x[2], L.burden) });
      });
      save();
      draw();
    }, "btn btn-primary btn-sm") : null;
    area.appendChild(TK.barCard("Trades", [addT, startUS], [TK.about(`Your wage and burden for each trade (rate = wage + burden). In an estimate, BOM → Manpower → "Use database rates" applies them; "Save rates to database" keeps an estimate's rates here.`), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table db-table tk-boq" }, [h("thead", {}, [h("tr", {}, ["Trade", "Wage $/hr", "Burden %", "Rate $/hr", ""].map(function(x, i) {
      return h("th", { className: i && i < 4 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), tb])]), db.labor.length ? null : h("p", { className: "tk-empty", text: T("No trades yet.") })]));
    area.appendChild(TK.barCard("Site roles", [addS], [h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table db-table" }, [h("thead", {}, [h("tr", {}, ["Role", "Rate $/hr (with burden)", ""].map(function(x, i) {
      return h("th", { className: i === 1 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), sb])]), db.staff.length ? null : h("p", { className: "tk-empty", text: T("No site roles yet.") })]));
  }
  function subsTab(area, db, draw) {
    var tb = h("tbody"), rows = [], q = "", trade = "";
    db.subs.forEach(function(s) {
      var hist = (s.quotes || []).slice(-3).map(function(k) {
        return TK.money(k.amount, false) + " (" + TK.fmtDay(k.date) + ")";
      }).join(", ");
      var sC = f(s, "company", { label: "Company" }), sK = f(s, "kind", { label: "Type", options: [["sub", T("Subcontractor")], ["supplier", T("Supplier")]] }), sT = f(s, "trade", { label: "Trade", options: cats().map(function(x) {
        return [x, T(x)];
      }) }), sCo = f(s, "contact", { label: "Contact", placeholder: T("Name") }), sE = f(s, "email", { label: "Email", placeholder: "email@" }), sP = f(s, "phone", { label: "Phone" }), sSt = f(s, "state", { label: "State", placeholder: "TX" }), sZ = f(s, "zip", { label: "ZIP" }), sR = f(s, "rating", { label: "Rating", options: [["", "—"], ["5", "★★★★★"], ["4", "★★★★"], ["3", "★★★"], ["2", "★★"], ["1", "★"]] }), sN = f(s, "notes", { label: "Notes", placeholder: T("Scope, terms, insurance…") });
      var sRm = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        db.subs.splice(db.subs.indexOf(s), 1);
        save();
        draw();
      } });
      var r = h("tr", {}, [h("td", {}, [sC, hist ? h("div", { className: "small muted", text: T("Quotes:") + " " + hist }) : null]), h("td", {}, [sK]), h("td", {}, [sT]), h("td", {}, [sCo]), h("td", {}, [sE]), h("td", {}, [sP]), h("td", {}, [sSt]), h("td", {}, [sZ]), h("td", {}, [sR]), h("td", {}, [sN]), h("td", {}, [sRm])]);
      if (TK.phoneRow) TK.phoneRow(r, { title: s.company || T("Company"), rerender: draw, remove: sRm, removeLabel: T("Remove"), chips: [[T("Type"), s.kind === "supplier" ? T("Supplier") : T("Subcontractor")], [T("Trade"), T(s.trade || "")], [T("Contact"), s.contact], [T("Phone"), s.phone], [T("Rating"), s.rating ? "★".repeat(Math.max(0, Math.min(5, +s.rating || 0))) : ""]], note: hist ? T("Quotes:") + " " + hist : "", fields: [{ el: sC, label: T("Company"), wide: true }, { el: sK, label: T("Type"), span: 1 }, { el: sT, label: T("Trade"), span: 2 }, { el: sCo, label: T("Contact"), wide: true }, { el: sE, label: T("Email"), wide: true }, { el: sP, label: T("Phone"), span: 1 }, { el: sSt, label: T("State") }, { el: sZ, label: T("ZIP") }, { el: sR, label: T("Rating"), wide: true }, { el: sN, label: T("Notes"), wide: true }] });
      r.setAttribute("data-q", [s.company, s.contact, s.email, s.notes].join(" ").toLowerCase());
      r.setAttribute("data-trade", s.trade || "");
      rows.push(r);
      tb.appendChild(r);
    });
    function apply() {
      rows.forEach(function(r) {
        r.hidden = !((!q || r.getAttribute("data-q").indexOf(q) !== -1) && (!trade || r.getAttribute("data-trade") === trade));
      });
    }
    var tradeSel = TK.cell("", function(v) {
      trade = v;
      apply();
    }, { label: "Trade", options: [["", T("All trades")]].concat(cats().map(function(x) {
      return [x, T(x)];
    })) });
    area.appendChild(TK.barCard("Subcontractors & suppliers", [TK.filterBox("Find a company", function(v) {
      q = v;
      apply();
    }), tradeSel, TK.btn("+ " + T("Company"), function() {
      db.subs.unshift({ id: TK.uid(), company: "", kind: "sub", trade: "General", contact: "", email: "", phone: "", state: "", zip: "", rating: "", notes: "", quotes: [] });
      save();
      draw();
    }, "btn btn-primary btn-sm"), TK.btn("CSV", function() {
      TK.download("database-subcontractors.csv", TK.csv([["Company", "Type", "Trade", "Contact", "Email", "Phone", "State", "ZIP", "Rating", "Notes"]].concat(db.subs.map(function(s) {
        return [s.company, s.kind, s.trade, s.contact, s.email, s.phone, s.state, s.zip, s.rating, s.notes];
      }))), "text/csv");
    })], [TK.about(`The companies you get prices from, by trade, with contacts, rating and notes. In an estimate's Quotes, the vendor box suggests them; "Save vendors to database" adds new ones and keeps a history of their quotes here.`), h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table db-table db-subs tk-boq" }, [h("thead", {}, [h("tr", {}, ["Company", "Type", "Trade", "Contact", "Email", "Phone", "State", "ZIP", "Rating", "Notes", ""].map(function(x) {
      return h("th", { text: x ? T(x) : "" });
    }))]), tb])]), db.subs.length ? null : h("p", { className: "tk-empty", text: T("No companies yet. Add one, or save the vendors from an estimate's Quotes.") })]));
  }
  function parseCsv(txt) {
    var out = [], row = [], cell = "", qd = false;
    for (var i = 0; i < txt.length; i++) {
      var ch = txt[i];
      if (qd) {
        if (ch === '"') {
          if (txt[i + 1] === '"') {
            cell += '"';
            i++;
          } else qd = false;
        } else cell += ch;
      } else if (ch === '"') qd = true;
      else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && txt[i + 1] === "\n") i++;
        row.push(cell);
        cell = "";
        if (row.some(function(x) {
          return x.trim();
        })) out.push(row);
        row = [];
      } else cell += ch;
    }
    row.push(cell);
    if (row.some(function(x) {
      return x.trim();
    })) out.push(row);
    return out;
  }
})();
