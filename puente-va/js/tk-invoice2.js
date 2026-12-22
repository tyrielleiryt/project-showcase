(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, num = TK.num;
  var r2 = function(n) {
    return Math.round(n * 100) / 100;
  };
  var MODES = [["simple", "Standard"], ["progress", "Progress billing (AIA)"], ["basis", "Cost & billing basis"], ["change", "Change order / memo"]];
  var CURS = [["$", "$ — Dollar"], ["₱", "₱ — Peso"], ["€", "€ — Euro"], ["£", "£ — Pound"]];
  var TERMS = [["Due on receipt", 0], ["Net 7", 7], ["Net 15", 15], ["Net 30", 30], ["Net 45", 45], ["Net 60", 60], ["Custom", null]];
  var TITLES = { simple: "Invoice", progress: "Application for Payment", basis: "Invoice", change: "Change Order Invoice" };
  var TPLS = [["tm", "Time & Materials", "Labor by the hour, materials at cost plus markup. Use it when the scope is not fixed.", "basis"], ["aia", "AIA-Style Progress Billing", "Bill the work completed against a Schedule of Values, with retainage held back.", "progress"], ["lump", "Lump Sum", "A fixed price for each phase or deliverable. Use it for agreed milestones.", "basis"]];
  var CATS = [["labor", "Labor (Hours × Rate)"], ["materials", "Materials / Equipment (Qty × Cost + Markup %)"]];
  function tplOf(iv) {
    if (iv.tpl && (iv.tpl === "aia" && iv.mode === "progress" || (iv.tpl === "tm" || iv.tpl === "lump") && iv.mode === "basis")) return iv.tpl;
    if (iv.mode === "progress") return "aia";
    if (iv.mode === "basis" && iv.lines && iv.lines.length) {
      var ty = iv.lines.map(function(l) {
        return l.type;
      });
      if (ty.every(function(x) {
        return x === "tm";
      })) return "tm";
      if (ty.every(function(x) {
        return x === "lump";
      })) return "lump";
    }
    return "";
  }
  function titleOf(iv) {
    return iv.title || (tplOf(iv) === "tm" && iv.mode === "basis" ? "Time & Materials Invoice" : TITLES[iv.mode || "simple"]);
  }
  var LIEN = "Upon receipt of the payment stated above, the undersigned contractor waives and releases any lien or claim against the property for the work covered by this invoice.";
  function plusDays(iso, n) {
    var d = /* @__PURE__ */ new Date(iso + "T00:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function fmtFor(iv) {
    var s = iv && iv.cur || "$";
    return function(n) {
      n = r2(num(n));
      return (n < 0 ? "-" : "") + s + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
  }
  TK.invoiceFmt = fmtFor;
  var MATH = window.TK_INVMATH;
  function lineAmt(mode, l) {
    return MATH.lineAmt(mode, l);
  }
  function calc(iv) {
    return MATH.calc(iv);
  }
  TK.invoiceCalc = calc;
  TK.invoiceTotal = function(iv) {
    return r2(calc(iv).net);
  };
  function summaryRows(iv, c) {
    var f = fmtFor(iv), R = [], retTxt = c.retRate ? c.release ? "Retainage released" : "Retainage held (" + c.retRate + "%)" : null;
    if (c.mode === "progress") {
      R.push(["Total completed & stored", f(c.completed)]);
      if (retTxt) R.push([retTxt, c.release ? f(0) : "-" + f(c.ret)]);
      R.push(["Total earned less retainage", f(c.earnedLess)], ["Less previous certificates for payment", "-" + f(c.prevCert)]);
      if (c.discount) R.push(["Discount", "-" + f(c.discount)]);
      R.push(["Current payment due", f(c.due), "b"]);
    } else {
      if (c.mode === "change") R.push(["Original contract" + (iv.baseRef ? " (" + iv.baseRef + ")" : ""), f(c.base)], ["This change (+ / –)", f(c.sub)], ["Updated contract total", f(c.updated), "b"]);
      else R.push(["Subtotal", f(c.sub), "b"]);
      if (c.discount) R.push(["Discount", "-" + f(c.discount)]);
      if (retTxt) R.push([retTxt, c.release ? f(0) : "-" + f(c.ret)]);
    }
    R.push(["VAT / tax (" + c.vatRate + "%)", f(c.tax)]);
    if (c.deposit) R.push(["Less: Deposit / Payments Received", "-" + f(c.deposit)]);
    R.push([c.net < 0 ? "Credit due to client" : "Net amount due", f(c.net), "big"]);
    return R;
  }
  var tierState = { pro: false, plan: null, p: null };
  TK.invPlan = function(force) {
    if (tierState.p && !force) return tierState.p;
    tierState.p = TK.api("/api/toolkit/spec-plan").then(function(r) {
      tierState.plan = r.plan || null;
      tierState.pro = !!(r.plan && r.plan.tier && r.plan.tier !== "free" && r.plan.reason !== "launch");
      document.body.classList.toggle("inv-pro", tierState.pro);
      return tierState;
    }, function() {
      return tierState;
    });
    return tierState.p;
  };
  TK.invPro = function() {
    return tierState.pro;
  };
  setTimeout(function() {
    TK.invPlan();
  }, 0);
  var ACCENTS = ["#1d5c5a", "#2e70b2", "#6b4fa1", "#c2572e", "#a8730a", "#407d3b", "#1d2a2c"];
  function shrinkLogo(file, done, fail) {
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) {
      fail(T("Use a PNG, JPG or WebP image."));
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      fail(T("That image is too big (3 MB max)."));
      return;
    }
    var rd = new FileReader();
    rd.onload = function() {
      var img = new Image();
      img.onload = function() {
        var s = Math.min(1, 420 / img.width, 160 / img.height), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(img.width * s));
        c.height = Math.max(1, Math.round(img.height * s));
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        done(c.toDataURL("image/png"));
      };
      img.onerror = function() {
        fail(T("We couldn't read that image."));
      };
      img.src = String(rd.result);
    };
    rd.readAsDataURL(file);
  }
  function isGuest() {
    try {
      return !!(TK.me().user || {}).guest;
    } catch (e) {
      return false;
    }
  }
  TK.invoiceDoc = function(iv) {
    var c = calc(iv), mode = c.mode, f = fmtFor(iv);
    var col = function(title, lines2, cls) {
      return h("div", { className: "inv-col " + (cls || "") }, [h("strong", { text: title })].concat(lines2.filter(function(x) {
        return x;
      }).map(function(x) {
        return h("div", { "data-no-translate": "", text: x });
      })));
    };
    var al = function(a) {
      return String(a || "").split("\n").filter(function(x) {
        return x.trim();
      });
    };
    var from = (iv.from && iv.from.name ? [iv.from.name] : []).concat(iv.license ? ["License / Tax ID: " + iv.license] : [], al(iv.from && iv.from.address));
    var to = (iv.to && iv.to.name ? [iv.to.name] : []).concat(iv.projectName ? ["Project: " + iv.projectName] : [], iv.projectAddress ? al(iv.projectAddress) : al(iv.to && iv.to.address));
    var right = h("div", { className: "inv-col is-right" }, [h("strong", { text: "Invoice #" }), h("div", { text: iv.no }), h("strong", { className: "inv-gap", text: "Date of invoice" }), h("div", { text: TK.fmtDay(iv.date) })].concat(iv.due ? [h("strong", { className: "inv-gap", text: "Due date" }), h("div", { text: TK.fmtDay(iv.due) })] : [], iv.termsKey && iv.termsKey !== "Custom" ? [h("strong", { className: "inv-gap", text: "Payment terms" }), h("div", { text: iv.termsKey })] : [], mode === "change" && iv.baseRef ? [h("strong", { className: "inv-gap", text: "Base contract #" }), h("div", { text: iv.baseRef })] : []));
    var head, rows, foot0 = null, wide = false;
    var th = function(arr, from2) {
      return h("thead", {}, [h("tr", {}, arr.map(function(x, i) {
        return h("th", { className: i >= from2 ? "r" : "", text: x });
      }))]);
    };
    var td = function(t, r) {
      return h("td", { className: r ? "r" : "", text: t });
    };
    var lines = iv.lines || [];
    if (mode === "progress") {
      wide = true;
      head = th(["Item / phase", "Scheduled value", "Previous", "This period", "Stored", "Completed & stored", "%", "Balance to finish", "Retainage"], 1);
      rows = lines.map(function(l, i) {
        var done = c.lineAmts[i], sv = num(l.sv);
        return h("tr", {}, [td(l.desc), td(f(sv), 1), td(f(num(l.prev)), 1), td(f(num(l.cur)), 1), td(f(num(l.stored)), 1), td(f(done), 1), td(sv ? Math.round(done / sv * 1e3) / 10 + "%" : "–", 1), td(f(sv - done), 1), td(c.release ? f(0) : f(done * c.retRate / 100), 1)]);
      });
      foot0 = h("tfoot", {}, [h("tr", { className: "is-total" }, [td("Totals"), td(f(c.sv), 1), td(f(c.prevWork), 1), td(f(c.curWork), 1), td(f(c.stored), 1), td(f(c.completed), 1), td(c.sv ? Math.round(c.completed / c.sv * 1e3) / 10 + "%" : "–", 1), td(f(c.sv - c.completed), 1), td(c.release ? f(0) : f(c.ret), 1)])]);
    } else if (mode === "basis" && tplOf(iv) === "lump") {
      head = th(["Phase / Deliverable", "Fixed amount"], 1);
      rows = lines.map(function(l, i) {
        return h("tr", {}, [td(l.desc + (num(l.pct) && num(l.pct) !== 100 ? "  (" + num(l.pct) + "% of " + f(num(l.contract)) + ")" : "")), td(f(c.lineAmts[i]), 1)]);
      });
    } else if (mode === "basis" && tplOf(iv) === "tm") {
      head = th(["Description", "Qty / Hours", "Rate / Cost", "Markup", "Amount"], 1);
      var grp = function(cat) {
        return lines.map(function(l, i) {
          return [l, i];
        }).filter(function(x) {
          return (x[0].cat === "labor" ? "labor" : "materials") === cat;
        });
      };
      rows = [];
      [["labor", "Labor (Hours × Rate)"], ["materials", "Materials / Equipment (Qty × Cost + Markup %)"]].forEach(function(g) {
        var items = grp(g[0]);
        if (!items.length) return;
        rows.push(h("tr", { className: "is-group" }, [h("td", { colspan: "5", text: g[1] })]));
        var sub = 0;
        items.forEach(function(x) {
          var l = x[0], amt = c.lineAmts[x[1]];
          sub += amt;
          rows.push(h("tr", {}, [td(l.desc), td(String(num(l.qty)), 1), td(f(num(l.rate)), 1), td(num(l.markup) ? num(l.markup) + "%" : "–", 1), td(f(amt), 1)]));
        });
        rows.push(h("tr", { className: "is-sub" }, [h("td", { colspan: "4", text: "Subtotal — " + g[1].split(" (")[0] }), td(f(sub), 1)]));
      });
    } else if (mode === "basis") {
      head = th(["Basis", "Description", "Details", "Amount"], 3);
      var KIND = { lump: "Lump sum", tm: "T&M", unit: "Unit price" };
      rows = lines.map(function(l, i) {
        var d = l.type === "tm" ? num(l.qty) + " × " + f(num(l.rate)) + (num(l.markup) ? " + " + num(l.markup) + "% markup" : "") : l.type === "unit" ? num(l.actual) + " " + (l.uom || "") + " done (est. " + num(l.est) + ") @ " + f(num(l.rate)) : f(num(l.contract)) + " contract × " + num(l.pct) + "% billed";
        return h("tr", {}, [td(KIND[l.type] || "Lump sum"), td(l.desc), td(d), td(f(c.lineAmts[i]), 1)]);
      });
    } else if (mode === "change") {
      head = th(["Ref #", "Description of scope change", "Original contract impact", "Labor", "Material", "Approved amount"], 2);
      rows = lines.map(function(l, i) {
        return h("tr", {}, [td(l.ref), td(l.desc), td(l.orig === "" || l.orig == null ? "–" : f(num(l.orig)), 1), td(f(num(l.labor)), 1), td(f(num(l.material)), 1), td(f(c.lineAmts[i]), 1)]);
      });
    } else {
      head = th(["Description", "Qty", "Price", "Amount"], 1);
      rows = lines.map(function(l, i) {
        return h("tr", {}, [td(l.desc), td(String(num(l.qty)), 1), td(f(num(l.price)), 1), td(f(c.lineAmts[i]), 1)]);
      });
    }
    var tot = summaryRows(iv, c).map(function(r) {
      return h("div", { className: "inv-tot" + (r[2] ? " is-big" : "") }, [h("span", { text: r[0] }), h("span", { text: r[1] })]);
    });
    var sig = function(who) {
      return h("div", { className: "inv-sig" }, [h("div", { className: "inv-sig-line" }), h("div", { className: "inv-sig-lbl", text: who }), h("div", { className: "inv-sig-lbl", text: "Date: ____________" })]);
    };
    var pro = tierState.pro, br = iv.brand || {}, accent = pro && /^#[0-9a-f]{6}$/i.test(br.accent || "") ? br.accent : "#1d5c5a";
    var logo = pro && br.logo ? br.logo : window.PVBASE + "img/app/mark.svg", company = iv.from && iv.from.name || "";
    var meta = [["Invoice #", iv.no], ["Date of invoice", TK.fmtDay(iv.date)]].concat(iv.due ? [["Due date", TK.fmtDay(iv.due)]] : [], iv.termsKey && iv.termsKey !== "Custom" ? [["Payment terms", iv.termsKey]] : [], mode === "change" && iv.baseRef ? [["Base contract #", iv.baseRef]] : []);
    var foot = pro ? br.footer || "" : "Prepared with Puente VA  ·  puenteva.com";
    var card = function(title, lines2) {
      return h("div", { className: "inv-card" }, [h("small", { text: title })].concat(lines2.filter(Boolean).map(function(x, i) {
        return h(i === 0 ? "b" : "div", { "data-no-translate": "", text: x });
      })));
    };
    return h("div", { className: "inv-doc is-puente tk-print" + (wide ? " is-wide" : "") + (pro ? " is-pro" : ""), style: "--inv:" + accent, "data-no-translate": "" }, [pro ? null : isGuest() ? h("div", { className: "inv-wm-big", "aria-hidden": "true" }, [h("b", { text: "PUENTE VA" }), h("span", { text: "Free Puente VA Invoice Generator" })]) : null, h("header", { className: "inv-hd" }, [h("div", { className: "inv-brand" }, [h("img", { className: "inv-logo" + (pro && br.logo ? " is-custom" : ""), src: logo, alt: "" }), h("div", {}, [h("strong", { text: pro && company ? company : "Puente VA" }), pro && br.logo ? null : h("small", { text: pro ? "" : "Executive & Construction VA Tools" })])]), h("div", { className: "inv-ti" }, [h("small", { text: "INVOICE" }), h("h2", { className: "inv-title", text: titleOf(iv) }), h("span", { className: "inv-no", text: "# " + iv.no })])]), h("div", { className: "inv-meta" }, [card("FROM", from), card("INVOICE TO", to), h("div", { className: "inv-card inv-det" }, meta.map(function(m) {
      return h("div", {}, [h("small", { text: m[0] }), h("b", { text: m[1] })]);
    }))]), h("div", { className: "inv-tscroll" }, [h("table", { className: "inv-lines" }, [head, h("tbody", {}, rows), foot0])]), h("div", { className: "inv-totals" }, tot), iv.notes ? h("div", { className: "inv-notes" }, [h("strong", { text: "Notes" }), h("div", { text: iv.notes })]) : null, iv.terms ? h("div", { className: "inv-notes" }, [h("strong", { text: "Terms and conditions" }), h("div", { text: iv.terms })]) : null, iv.payInfo ? h("div", { className: "inv-notes" }, [h("strong", { text: "Payment instructions" }), h("div", { text: iv.payInfo })]) : null, iv.lien ? h("div", { className: "inv-notes" }, [h("strong", { text: "Lien waiver / certification" }), h("div", { text: iv.lienText || LIEN })]) : null, h("div", { className: "inv-sigs" }, [sig(iv.signer ? "Authorized signature — " + iv.signer : "Authorized signature (contractor)"), sig("Client / owner approval")]), iv.status === "collected" ? h("div", { className: "inv-paid" }, [h("b", { text: "PAID" }), iv.collectedAt ? h("small", { text: TK.fmtDay(iv.collectedAt) }) : null]) : null, h("footer", { className: "inv-ft" + (pro ? "" : " is-wm") }, [h("span", { text: foot }), pro ? h("span", { text: "" }) : null])]);
  };
  function blankLine(mode, type) {
    var id = TK.uid();
    if (mode === "progress") return { id, desc: "", sv: "", prev: "", cur: "", stored: "" };
    if (mode === "change") return { id, ref: "", desc: "", orig: "", labor: "", material: "", approved: "" };
    if (mode === "basis") return { id, type: type || "lump", desc: "", contract: "", pct: type === "lump" || !type ? 100 : "", qty: "", rate: "", markup: "", uom: "", est: "", actual: "", cat: type === "tm" ? "labor" : "" };
    return { id, desc: "", qty: 1, price: "" };
  }
  function sample(mode, iv) {
    var L = function(o) {
      return Object.assign(blankLine(mode), o);
    };
    if (mode === "basis" && tplOf(iv) === "tm") {
      iv.lines = [L({ type: "tm", cat: "labor", desc: "Site Supervision / Skilled Labor", qty: 40, rate: 450, markup: 15 }), L({ type: "tm", cat: "labor", desc: "General Labor (crew of 4)", qty: 96, rate: 220, markup: 15 }), L({ type: "tm", cat: "materials", desc: "Structural Materials (rebar, lumber, fasteners)", qty: 1, rate: 38500, markup: 12 }), L({ type: "tm", cat: "materials", desc: "Equipment Rental (excavator, 3 days)", qty: 3, rate: 6800, markup: 10 })];
      iv.retPct = "";
      return;
    }
    if (mode === "basis" && tplOf(iv) === "lump") {
      iv.lines = [L({ type: "lump", desc: "Phase 1 — Mobilization, permits & site prep", contract: 12e4, pct: 100 }), L({ type: "lump", desc: "Phase 2 — Foundation & slab", contract: 31e4, pct: 100 }), L({ type: "lump", desc: "Phase 3 — Framing & roof (milestone)", contract: 42e4, pct: 100 })];
      iv.retPct = "";
      return;
    }
    if (mode === "progress") {
      iv.lines = [L({ desc: "01 · Site Prep & Excavation", sv: 5e4, prev: 5e4 }), L({ desc: "02 · Foundation & Concrete", sv: 18e4, prev: 18e4 }), L({ desc: "03 · Framing / Rough-In", sv: 22e4, prev: 1e5, cur: 8e4, stored: 1e4 }), L({ desc: "04 · Mechanical, Electrical, Plumbing", sv: 15e4, cur: 3e4, stored: 2e4 }), L({ desc: "05 · Finishes", sv: 1e5 })];
      iv.retPct = 10;
      iv.prevCert = 297e3;
      iv.retRelease = false;
    } else if (mode === "basis") {
      iv.lines = [L({ type: "lump", desc: "Milestone 2 — structure complete", contract: 4e5, pct: 40 }), L({ type: "tm", desc: "Site foreman, extra shifts (hours)", qty: 24, rate: 450, markup: 15 }), L({ type: "unit", desc: "Concrete slab on grade", uom: "sq.m", est: 100, actual: 120, rate: 1850 })];
      iv.retPct = 5;
    } else if (mode === "change") {
      iv.baseRef = "CONTRACT-2026-014";
      iv.baseContract = 125e4;
      iv.lines = [L({ ref: "CO-01", desc: "Add second-floor balcony", orig: 125e4, labor: 6e4, material: 9e4, approved: 15e4 }), L({ ref: "CO-02", desc: "Credit: delete garden wall (owner request)", orig: 125e4, labor: -2e4, material: -35e3, approved: -55e3 })];
      iv.retPct = "";
    } else {
      iv.lines = [L({ desc: "Site visit and inspection", qty: 1, price: 2500 }), L({ desc: "Materials supplied", qty: 10, price: 480 })];
    }
  }
  var prevOpen = false;
  function previewCol(prev) {
    var col = h("aside", { className: "inv-prevcol" });
    var phone = window.matchMedia && matchMedia("(max-width: 760px)").matches;
    var bar = h("button", { type: "button", className: "inv-prevbar", "aria-expanded": String(!phone || prevOpen) }, [h("span", { className: "inv-party-h", text: T("Live preview") }), h("span", { className: "inv-prevtog", "aria-hidden": "true" })]);
    function set(open) {
      prevOpen = open;
      col.classList.toggle("is-collapsed", phone && !open);
      bar.setAttribute("aria-expanded", String(!phone || open));
    }
    bar.addEventListener("click", function() {
      if (phone) set(!prevOpen);
    });
    col.appendChild(bar);
    col.appendChild(prev);
    set(false);
    return col;
  }
  function applyPrefill(iv, pf, p) {
    var items = (pf.items || []).filter(function(x) {
      return x && (x.total || x.unitCost);
    });
    iv.projectName = pf.projectName || iv.projectName;
    if (pf.client) iv.to.name = pf.client;
    if (pf.projectAddress) iv.projectAddress = pf.projectAddress;
    if (pf.billingType === "progress") {
      iv.mode = "progress";
      iv.tpl = "aia";
      iv.lines = items.map(function(x) {
        return Object.assign(blankLine("progress"), { desc: x.description || "", sv: x.total, cur: x.total });
      });
      if (iv.retPct === "" || iv.retPct == null) iv.retPct = 10;
    } else {
      iv.mode = "basis";
      iv.tpl = "tm";
      iv.lines = items.map(function(x) {
        return Object.assign(blankLine("basis", "tm"), { type: "tm", desc: x.description || "", qty: x.qty || 1, rate: x.unitCost, markup: num(pf.markup) || "", cat: /manpower|labor|labour|crew/i.test(x.category || "") ? "labor" : "materials" });
      });
    }
    if (!iv.lines.length) iv.lines = [blankLine(iv.mode, iv.tpl === "tm" ? "tm" : void 0)];
    if (num(pf.paymentsReceived) > 0) iv.deposit = r2(num(pf.paymentsReceived));
  }
  TK.invoiceEditor = function(o) {
    var box = o.box, p = o.p, old = o.old, contract = num(o.contract), list = o.list;
    var me = (TK.me().user || {}).full_name || "";
    var iv = old ? JSON.parse(JSON.stringify(old)) : { id: TK.uid(), no: o.nextNo, date: TK.today(), due: plusDays(TK.today(), 14), termsKey: "Net 15", status: "pending", collectedAt: "", mode: "simple", from: Object.assign({ name: me, address: "" }, p.invoiceFrom || {}), license: p.invoiceLicense || "", to: { name: p.client || "", address: "" }, projectName: p.name || "", projectAddress: p.address || "", cur: p.invoiceCur || "$", lines: [blankLine("simple")], discount: "", vatRate: p.invoiceVat || 0, retPct: p.invoiceRet || "", retRelease: false, deposit: "", prevCert: "", baseRef: "", baseContract: contract || "", notes: "", terms: p.invoiceTerms || "Payment due within 14 days.", payInfo: p.invoicePay || "", lien: false, lienText: "", signer: me, title: "", brand: Object.assign({}, p.invoiceBrand || {}) };
    if (!iv.mode) iv.mode = "simple";
    if (!old && o.prefill) applyPrefill(iv, o.prefill, p);
    var stash = {};
    var prev, sumEl, linesEl, upd, footTot;
    function paint() {
      TK.clear(prev);
      prev.appendChild(TK.invoiceDoc(iv));
      var c = calc(iv), f = fmtFor(iv);
      TK.clear(sumEl);
      summaryRows(iv, c).forEach(function(r) {
        sumEl.appendChild(h("div", { className: "inv-sumline" + (r[2] === "big" ? " is-big" : r[2] ? " is-b" : "") }, [h("span", { text: r[0] }), h("span", { "data-no-translate": "", text: r[1] })]));
      });
      footTot.textContent = f(c.net);
      upd.forEach(function(fn) {
        fn(c);
      });
    }
    function numSet(l, k) {
      return function(v, inp) {
        l[k] = inp.value === "" ? "" : num(inp.value);
        paint();
      };
    }
    function move(i, d) {
      var j = i + d;
      if (j < 0 || j >= iv.lines.length) return;
      var t = iv.lines[i];
      iv.lines[i] = iv.lines[j];
      iv.lines[j] = t;
      drawLines();
      paint();
    }
    function tools(i) {
      return h("div", { className: "inv-lc-tools" }, [h("button", { type: "button", className: "tk-x", "aria-label": T("Move up"), text: "↑", onclick: function() {
        move(i, -1);
      } }), h("button", { type: "button", className: "tk-x", "aria-label": T("Move down"), text: "↓", onclick: function() {
        move(i, 1);
      } }), h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        iv.lines.splice(i, 1);
        drawLines();
        paint();
      } })]);
    }
    function chip(label) {
      var v = h("strong", { "data-no-translate": "" });
      return { el: h("span", { className: "inv-chip" }, [label + ": ", v]), v };
    }
    function drawLines() {
      TK.clear(linesEl);
      upd = [];
      var mode = iv.mode, f = fmtFor(iv);
      if (mode === "simple") {
        linesEl.appendChild(h("div", { className: "inv-edit-line is-head" }, [h("span", { text: T("Description") }), h("span", { className: "r", text: T("Qty") }), h("span", { className: "r", text: T("Price") }), h("span", { className: "r", text: T("Amount") }), h("span")]));
        iv.lines.forEach(function(l, i) {
          var amt = h("span", { className: "inv-amt r", "data-no-translate": "" });
          upd.push(function(c) {
            amt.textContent = f(c.lineAmts[i]);
          });
          linesEl.appendChild(h("div", { className: "inv-edit-line is-s" }, [TK.cell(l.desc, function(v) {
            l.desc = v;
            paint();
          }, { label: "Description", placeholder: T("What are you billing for?") }), TK.cell(l.qty, numSet(l, "qty"), { type: "number", label: "Qty", placeholder: T("Qty") }), TK.cell(l.price, numSet(l, "price"), { type: "number", label: "Price", placeholder: T("Price") }), amt, tools(i)]));
        });
        return;
      }
      iv.lines.forEach(function(l, i) {
        var fields = [], chips = [];
        var N = function(label, k, ph) {
          fields.push(TK.field(label, l[k], numSet(l, k), { type: "number", placeholder: ph }));
        };
        if (mode === "progress") {
          N("Scheduled value", "sv");
          N("Previous", "prev");
          N("This period", "cur");
          N("Stored", "stored");
          var a = chip("Total completed & stored"), b = chip("% complete"), d = chip("Balance to finish"), e = chip("Retainage held");
          chips = [a, b, d, e];
          upd.push(function(c) {
            var done = c.lineAmts[i], sv = num(l.sv);
            a.v.textContent = f(done);
            b.v.textContent = sv ? Math.round(done / sv * 1e3) / 10 + "%" : "–";
            d.v.textContent = f(sv - done);
            e.v.textContent = c.release ? f(0) : f(done * c.retRate / 100);
          });
        } else if (mode === "change") {
          fields.push(TK.field("Reference #", l.ref, function(v) {
            l.ref = v;
            paint();
          }));
          N("Original contract impact", "orig");
          N("Labor", "labor");
          N("Material", "material");
          fields.push(TK.field("Approved amount (– for a credit)", l.approved, numSet(l, "approved"), { type: "number" }));
          var useSum = TK.btn(T("Use labor + material"), function() {
            l.approved = r2(num(l.labor) + num(l.material));
            drawLines();
            paint();
          }, "btn btn-secondary btn-sm");
          chips = [{ el: useSum }];
        } else {
          var sel = TK.field("Billing basis", l.type, function(v) {
            l.type = v;
            drawLines();
            paint();
          }, { options: [["lump", T("Lump sum / fixed price")], ["tm", T("Time & materials")], ["unit", T("Unit price")]] });
          fields.push(sel);
          if (l.type === "tm") {
            fields.push(TK.field("Category", l.cat || "labor", function(v) {
              l.cat = v;
              paint();
            }, { options: CATS.map(function(c) {
              return [c[0], T(c[1])];
            }) }));
            N("Hours or quantity", "qty");
            N("Rate / unit cost", "rate");
            N("Markup %", "markup");
          } else if (l.type === "unit") {
            fields.push(TK.field("Unit of measure", l.uom, function(v) {
              l.uom = v;
              paint();
            }, { placeholder: "sq.m, linear ft, cu.yd" }));
            N("Estimated qty", "est");
            N("Actual completed qty", "actual");
            N("Unit rate", "rate");
          } else {
            N("Contract amount", "contract");
            N("% billed", "pct");
          }
          var t = chip("Amount due");
          chips = [t];
          upd.push(function(c) {
            t.v.textContent = f(c.lineAmts[i]);
          });
        }
        if (mode === "progress" || mode === "change" || mode === "basis") upd.push(function() {
        });
        linesEl.appendChild(h("div", { className: "inv-lc" }, [h("div", { className: "inv-lc-top" }, [h("span", { className: "inv-lc-n", text: String(i + 1) }), TK.cell(l.desc, function(v) {
          l.desc = v;
          paint();
        }, { label: "Description", placeholder: T(mode === "change" ? "Scope addition / deduction" : mode === "progress" ? "Item / phase" : "What are you billing for?") }), tools(i)]), h("div", { className: "inv-lc-grid" }, fields), h("div", { className: "inv-lc-chips" }, chips.map(function(x) {
          return x.el;
        }))]));
      });
    }
    function addLine() {
      var t = tplOf(iv);
      iv.lines.push(blankLine(iv.mode, iv.mode === "basis" ? t === "tm" ? "tm" : t === "lump" ? "lump" : iv.lines.length ? iv.lines[iv.lines.length - 1].type : "lump" : "lump"));
      drawLines();
      paint();
    }
    function setMode(m) {
      stash[iv.mode] = iv.lines;
      iv.mode = m;
      iv.lines = stash[m] || [blankLine(m)];
      build();
    }
    function doSave() {
      iv.lines = iv.lines.filter(function(l) {
        return l.desc || lineAmt(iv.mode, l) || l.ref;
      });
      if (!iv.lines.length) {
        TK.toast(T("Add at least one line."), "error");
        iv.lines = [blankLine(iv.mode)];
        drawLines();
        return;
      }
      p.invoiceBrand = iv.brand || {};
      p.invoiceFrom = iv.from;
      p.invoiceTerms = iv.terms;
      p.invoiceVat = iv.vatRate;
      p.invoiceLicense = iv.license;
      p.invoiceCur = iv.cur;
      p.invoiceRet = iv.retPct;
      p.invoicePay = iv.payInfo;
      if (old) p.invoices[p.invoices.indexOf(old)] = iv;
      else p.invoices.push(iv);
      o.on();
      o.rerender();
    }
    function actions() {
      return h("div", { className: "inv-actions" }, [TK.btn(T("Cancel"), list), TK.btn(old ? T("Save changes") : T("Create invoice (Pending)"), doSave, "btn btn-primary")]);
    }
    function check(label, val, cb) {
      var i = h("input", { type: "checkbox" });
      i.checked = !!val;
      i.addEventListener("change", function() {
        cb(i.checked);
      });
      return h("label", { className: "inv-check" }, [i, h("span", { text: label })]);
    }
    function sec(title, hint, kids) {
      return h("section", { className: "inv-sec" }, [h("h4", { className: "inv-sec-h" }, [title, hint ? h("small", { text: hint }) : null]), kids]);
    }
    var STEPS = [["Details", "Who and when"], ["Items", "What you bill"], ["Totals", "Adjustments"], ["Finish", "Payment and sign-off"]];
    var CARDS = { simple: ["🧾", "Quick bill: description × quantity × price."], progress: ["📐", "Bill the % complete against a schedule of values, with retainage."], basis: ["🧮", "Each line is lump sum, time & materials, or unit price."], change: ["🔁", "Bill a scope addition or issue a credit against a base contract."] };
    var phoneUI = !!(window.matchMedia && matchMedia("(max-width: 768px)").matches);
    var step = old || phoneUI || o.prefill ? 1 : "type", afterPick = 1, reviewEl, mstep = 1;
    function checks() {
      var c = calc(iv), hasLine = (iv.lines || []).some(function(l) {
        return lineAmt(iv.mode, l) || l.desc;
      });
      return [[T("Your company name"), !!(iv.from.name || "").trim()], [T("Invoice to (client)"), !!(iv.to.name || "").trim()], [T("Project name"), !!(iv.projectName || "").trim()], [T("Due date"), !!iv.due], [T("At least one billed line"), hasLine && c.sub !== 0], [T("Payment instructions / bank details"), !!(iv.payInfo || "").trim()]];
    }
    function setTpl(code) {
      var t = TPLS.filter(function(x) {
        return x[0] === code;
      })[0];
      if (!t) return;
      stash[iv.mode] = iv.lines;
      iv.tpl = code;
      var blank = function(l) {
        return !l.desc && !lineAmt(iv.mode, l) && !l.ref;
      };
      if (iv.mode !== t[3]) {
        iv.mode = t[3];
        iv.lines = stash[t[3]] || [blankLine(t[3], code === "tm" ? "tm" : "lump")];
      } else if (t[3] === "basis") {
        iv.lines = iv.lines.map(function(l) {
          return blank(l) ? blankLine("basis", code === "tm" ? "tm" : "lump") : l;
        });
      }
      if (code === "aia" && (iv.retPct === "" || iv.retPct == null)) iv.retPct = 10;
      build();
    }
    function tplPills() {
      var cur = tplOf(iv), help = h("p", { className: "inv-tplhelp small muted", text: cur ? T(TPLS.filter(function(x) {
        return x[0] === cur;
      })[0][2]) : T("Pick a billing template, or keep the type you chose.") });
      return h("div", { className: "inv-tpl" }, [h("p", { className: "inv-party-h", text: T("Billing template") }), h("div", { className: "inv-tplpills", role: "radiogroup", "aria-label": T("Billing template") }, TPLS.map(function(t) {
        return h("button", { type: "button", role: "radio", "aria-checked": cur === t[0] ? "true" : "false", className: "inv-tplpill" + (cur === t[0] ? " is-on" : ""), text: T(t[1]), onclick: function() {
          setTpl(t[0]);
        } });
      })), help]);
    }
    function stepOk(i) {
      var k = checks();
      return i === 0 ? k[0][1] && k[1][1] : i === 1 ? k[4][1] : i === 2 ? true : false;
    }
    function drawReview() {
      if (!reviewEl) return;
      TK.clear(reviewEl);
      checks().forEach(function(x) {
        reviewEl.appendChild(h("li", { className: x[1] ? "is-ok" : "" }, [h("span", { className: "inv-tick", text: x[1] ? "✓" : "○" }), x[0]]));
      });
    }
    var _paint = paint;
    paint = function() {
      _paint();
      drawReview();
      refreshStepper();
    };
    var stepperEl;
    function refreshStepper() {
      if (!stepperEl) return;
      stepperEl.querySelectorAll(".inv-step").forEach(function(b, i) {
        b.classList.toggle("is-ok", i < 3 && stepOk(i) && step !== i + 1);
      });
    }
    function go(n) {
      step = n;
      build();
      var t = box.querySelector(".inv-gen");
      if (t && t.scrollIntoView) t.scrollIntoView({ block: "start" });
    }
    function typePicker() {
      return h("section", { className: "tk-card inv-gen inv-pick" }, [h("div", { className: "inv-gen-head" }, [h("h3", { className: "tk-card-title", text: T("New invoice") }), TK.btn(T("Cancel"), list)]), h("p", { className: "inv-pick-q", text: T("What kind of invoice is this?") }), h("div", { className: "inv-cards" }, MODES.map(function(m) {
        return h("button", { type: "button", className: "inv-typecard" + (iv.mode === m[0] ? " is-on" : ""), onclick: function() {
          if (iv.mode !== m[0]) {
            stash[iv.mode] = iv.lines;
            iv.mode = m[0];
            iv.lines = stash[m[0]] || [blankLine(m[0])];
          }
          go(afterPick);
        } }, [h("span", { className: "inv-typecard-i", "aria-hidden": "true", text: CARDS[m[0]][0] }), h("strong", { text: T(m[1]) }), h("span", { className: "small muted", text: T(CARDS[m[0]][1]) })]);
      })), h("p", { className: "small muted", text: T("You can change the type later; the lines you typed are kept.") })]);
    }
    function build() {
      TK.clear(box);
      if (step === "type") {
        box.appendChild(typePicker());
        return;
      }
      prev = h("div", { className: "inv-prev" });
      sumEl = h("div", { className: "inv-money-sum" });
      linesEl = h("div", { className: "inv-edit-lines" });
      upd = [];
      reviewEl = h("ul", { className: "inv-review" });
      footTot = h("strong", { "data-no-translate": "" });
      var curSel = TK.field("Currency", iv.cur, function(v, inp) {
        if (v === "__other") {
          var x = window.prompt(T("Type the currency symbol or code"), iv.cur || "");
          iv.cur = x ? x.trim().slice(0, 4) : iv.cur;
          build();
          return;
        }
        iv.cur = v;
        paint();
      }, { options: CURS.concat(CURS.some(function(c) {
        return c[0] === iv.cur;
      }) ? [] : [[iv.cur, iv.cur]], [["__other", T("Other…")]]) });
      var termsSel = TK.field("Payment terms", iv.termsKey || "Custom", function(v) {
        iv.termsKey = v;
        var t = TERMS.filter(function(x) {
          return x[0] === v;
        })[0];
        if (t && t[1] !== null && iv.date) {
          iv.due = plusDays(iv.date, t[1]);
          build();
        } else paint();
      }, { options: TERMS.map(function(t) {
        return [t[0], T(t[0])];
      }) });
      var details = h("div", { className: "inv-grid3" }, [TK.field("Invoice #", iv.no, function(v) {
        iv.no = v;
        paint();
      }), TK.field("Date of invoice", iv.date, function(v) {
        iv.date = v;
        var t = TERMS.filter(function(x) {
          return x[0] === iv.termsKey;
        })[0];
        if (t && t[1] !== null && v) {
          iv.due = plusDays(v, t[1]);
          build();
        } else paint();
      }, { type: "date" }), TK.field("Due date", iv.due, function(v) {
        iv.due = v;
        iv.termsKey = "Custom";
        paint();
      }, { type: "date" }), termsSel, curSel, TK.field("Document title", iv.title, function(v) {
        iv.title = v;
        paint();
      }, { placeholder: TITLES[iv.mode] })]);
      var parties = h("div", { className: "inv-grid2" }, [h("div", { className: "inv-party" }, [h("p", { className: "inv-party-h", text: T("From") }), TK.field("Your company name", iv.from.name, function(v) {
        iv.from.name = v;
        paint();
      }), TK.field("Contractor license / Tax ID", iv.license, function(v) {
        iv.license = v;
        paint();
      }), TK.field("Your address", iv.from.address, function(v) {
        iv.from.address = v;
        paint();
      }, { rows: 2 })]), h("div", { className: "inv-party" }, [h("p", { className: "inv-party-h", text: T("Bill to") }), TK.field("Invoice to (client)", iv.to.name, function(v) {
        iv.to.name = v;
        paint();
      }), TK.field("Project name", iv.projectName, function(v) {
        iv.projectName = v;
        paint();
      }), TK.field("Project address / site location", iv.projectAddress, function(v) {
        iv.projectAddress = v;
        paint();
      }, { rows: 2 })])]);
      drawLines();
      var pctIn = h("input", { type: "number", min: "0", max: "100", placeholder: "%", "aria-label": T("Percent of the contract"), style: "width:70px" });
      var extras = [TK.btn("+ " + T("Add line"), addLine, "btn btn-secondary")];
      if (iv.mode === "simple") extras.push(h("span", { className: "inv-pct" }, [h("span", { className: "small muted", text: T("or bill") + " " }), pctIn, h("span", { className: "small muted", text: T("% of the contract") }), TK.btn(T("Add line"), function() {
        var n = num(pctIn.value);
        if (!(n > 0) || !contract) {
          TK.toast(T("Type a percent and make sure the project has a contract amount."), "error");
          return;
        }
        iv.lines = iv.lines.filter(function(l) {
          return l.desc || l.price !== "";
        });
        iv.lines.push({ id: TK.uid(), desc: T("Progress billing") + " — " + n + "% " + T("of the contract"), qty: 1, price: r2(contract * n / 100) });
        pctIn.value = "";
        drawLines();
        paint();
      })]));
      if (iv.mode === "progress") extras.push(TK.btn(T("Previous certificates = previous work less retainage"), function() {
        var pw = iv.lines.reduce(function(s, l) {
          return s + num(l.prev);
        }, 0);
        iv.prevCert = r2(pw - pw * num(iv.retPct) / 100);
        build();
      }, "btn btn-secondary btn-sm"));
      var itemsTools = h("div", { className: "inv-typebar" }, [h("span", { className: "inv-typepill", text: CARDS[iv.mode][0] + " " + T(MODES.filter(function(m) {
        return m[0] === iv.mode;
      })[0][1]) }), TK.btn(T("Change type"), function() {
        afterPick = 2;
        step = "type";
        build();
      }, "btn btn-secondary btn-sm"), h("span", { className: "tkx-spacer" }), TK.btn(T(tplOf(iv) === "tm" && iv.mode === "basis" ? "Load T&M Sample" : "Load sample data"), function() {
        sample(iv.mode, iv);
        build();
      }, "btn btn-secondary btn-sm"), TK.btn(T("Clear form"), function() {
        if (!window.confirm(T("Clear everything on this invoice?"))) return;
        var keep = { id: iv.id, no: iv.no, date: iv.date, status: iv.status, collectedAt: iv.collectedAt, mode: iv.mode, cur: iv.cur, termsKey: "Net 15" };
        Object.keys(iv).forEach(function(k) {
          delete iv[k];
        });
        Object.assign(iv, keep, { due: plusDays(iv.date, 14), from: { name: "", address: "" }, to: { name: "", address: "" }, license: "", projectName: "", projectAddress: "", lines: [blankLine(keep.mode)], discount: "", vatRate: 0, retPct: "", retRelease: false, deposit: "", prevCert: "", baseRef: "", baseContract: "", notes: "", terms: "", payInfo: "", lien: false, lienText: "", signer: "", title: "" });
        stash = {};
        build();
      }, "btn btn-secondary btn-sm")]);
      var items = h("div", {}, [itemsTools, linesEl, h("div", { className: "inv-addrow" }, extras)]);
      var adjust = [TK.field("Discount", iv.discount, function(v, inp) {
        iv.discount = inp.value === "" ? "" : num(inp.value);
        paint();
      }, { type: "number" }), TK.field("VAT / tax rate (%)", iv.vatRate, function(v, inp) {
        iv.vatRate = num(inp.value);
        paint();
      }, { type: "number" }), TK.field("Retainage held (%)", iv.retPct, function(v, inp) {
        iv.retPct = inp.value === "" ? "" : num(inp.value);
        paint();
      }, { type: "number" }), TK.field("Less: Deposit / Payments Received", iv.deposit, function(v, inp) {
        iv.deposit = inp.value === "" ? "" : num(inp.value);
        paint();
      }, { type: "number" })];
      if (iv.mode === "progress") adjust.push(TK.field("Less previous certificates for payment", iv.prevCert, function(v, inp) {
        iv.prevCert = inp.value === "" ? "" : num(inp.value);
        paint();
      }, { type: "number" }));
      if (iv.mode === "change") adjust.push(TK.field("Base contract reference #", iv.baseRef, function(v) {
        iv.baseRef = v;
        paint();
      }), TK.field("Original contract total", iv.baseContract, function(v, inp) {
        iv.baseContract = inp.value === "" ? "" : num(inp.value);
        paint();
      }, { type: "number" }));
      var money_ = h("div", { className: "inv-money" }, [h("div", { className: "inv-grid2" }, adjust), check(T("Release retainage (hold none on this invoice)"), iv.retRelease, function(v) {
        iv.retRelease = v;
        paint();
      }), h("div", { className: "inv-sumbox" }, [sumEl])]);
      var extra = h("div", { className: "inv-grid2" }, [TK.field("Notes", iv.notes, function(v) {
        iv.notes = v;
        paint();
      }, { rows: 3 }), TK.field("Terms and conditions", iv.terms, function(v) {
        iv.terms = v;
        paint();
      }, { rows: 3 })]);
      var pay = h("div", { className: "inv-money" }, [TK.field("Payment instructions / bank details", iv.payInfo, function(v) {
        iv.payInfo = v;
        paint();
      }, { rows: 3, placeholder: T("Bank, account name, account number, GCash / wire details…") }), check(T("Include a lien waiver / certification statement"), iv.lien, function(v) {
        iv.lien = v;
        build();
      }), iv.lien ? TK.field("Lien waiver / certification text", iv.lienText || LIEN, function(v) {
        iv.lienText = v;
        paint();
      }, { rows: 3 }) : null, TK.field("Authorized signatory (printed name)", iv.signer, function(v) {
        iv.signer = v;
        paint();
      })]);
      function unlock() {
        var dlg = h("dialog", { className: "x61-dlg inv-unlock" });
        function close() {
          try {
            dlg.close();
          } catch (e) {
          }
          dlg.remove();
        }
        dlg.appendChild(h("div", { className: "x61-dh" }, [h("b", { text: T("Unlock your own branding") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x61-x", text: "✕", "aria-label": T("Close"), onclick: close })]));
        dlg.appendChild(h("p", { className: "small", text: T("Specialist Pro removes the Puente VA watermark from your invoices and lets you add your own logo, brand colour and footer.") }));
        var slot = h("div");
        dlg.appendChild(slot);
        slot.appendChild(h("p", { className: "muted small", text: T("Loading…") }));
        TK.invPlan(true).then(function(st) {
          TK.clear(slot);
          if (st.plan && TK.planCard) slot.appendChild(TK.planCard(st.plan, function() {
            TK.invPlan(true).then(function() {
              close();
              build();
            });
          }));
          else slot.appendChild(h("a", { className: "btn btn-primary btn-sm", href: "/plans.html", text: T("See plans") }));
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
      var brandEl = h("div", { className: "inv-brand-box" });
      function drawBrand() {
        TK.clear(brandEl);
        iv.brand = iv.brand || {};
        var li = function(x) {
          return h("li", { text: x });
        };
        if (!tierState.pro) {
          brandEl.appendChild(h("div", { className: "inv-lock" }, [h("span", { className: "inv-lock-ic", "aria-hidden": "true", text: "🔒" }), h("div", { className: "inv-lock-t" }, [h("b", { text: T("Make it yours with Specialist Pro") }), h("ul", {}, [T("Remove the Puente VA watermark"), T("Add your own logo"), T("Choose your brand colour"), T("Write your own footer")].map(li))]), TK.btn(T("Unlock with Specialist Pro"), unlock, "btn btn-primary btn-sm")]));
          return;
        }
        var logoImg = iv.brand.logo ? h("img", { className: "inv-brand-logo", src: iv.brand.logo, alt: "" }) : h("span", { className: "inv-brand-nologo", text: T("No logo yet") });
        var fileIn = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true });
        fileIn.addEventListener("change", function() {
          var f = fileIn.files && fileIn.files[0];
          if (!f) return;
          shrinkLogo(f, function(d) {
            iv.brand.logo = d;
            drawBrand();
            paint();
          }, function(m) {
            TK.toast(m, "error");
          });
        });
        var custom = h("input", { type: "color", value: iv.brand.accent || "#1d5c5a", "aria-label": T("Custom colour") });
        custom.addEventListener("input", function() {
          iv.brand.accent = custom.value;
          paint();
        });
        brandEl.appendChild(h("div", { className: "inv-brand-row" }, [h("span", { className: "inv-brand-lbl", text: T("Your logo") }), logoImg, h("button", { type: "button", className: "btn btn-secondary btn-sm", onclick: function() {
          fileIn.click();
        } }, [iv.brand.logo ? T("Change logo") : T("Upload logo")]), iv.brand.logo ? h("button", { type: "button", className: "btn-link", text: T("Remove"), onclick: function() {
          iv.brand.logo = "";
          drawBrand();
          paint();
        } }) : null, fileIn]));
        brandEl.appendChild(h("div", { className: "inv-brand-row" }, [h("span", { className: "inv-brand-lbl", text: T("Brand colour") })].concat(ACCENTS.map(function(c) {
          return h("button", { type: "button", className: "inv-sw" + ((iv.brand.accent || "#1d5c5a") === c ? " is-on" : ""), style: "background:" + c, "aria-label": c, onclick: function() {
            iv.brand.accent = c;
            drawBrand();
            paint();
          } });
        }), [custom])));
        brandEl.appendChild(TK.field("Footer text", iv.brand.footer || "", function(v) {
          iv.brand.footer = String(v || "").slice(0, 140);
          paint();
        }, { placeholder: T("e.g. Thank you for your business · yourcompany.com") }));
        brandEl.appendChild(h("p", { className: "small muted", text: T("Specialist Pro is on: the Puente VA watermark is off. Your logo and colour are remembered for your next invoices.") }));
      }
      drawBrand();
      TK.invPlan().then(function() {
        drawBrand();
        paint();
      });
      function mobileWizard() {
        var acc = function(title, kids, open) {
          return h("details", { className: "inv-macc", open: open ? "" : null }, [h("summary", { text: T(title) })].concat(kids));
        };
        var S1 = h("div", { className: "inv-mpane" }, [tplPills(), TK.field("Invoice to (client)", iv.to.name, function(v) {
          iv.to.name = v;
          paint();
        }), TK.field("Project name", iv.projectName, function(v) {
          iv.projectName = v;
          paint();
        }), h("div", { className: "inv-mrow2" }, [TK.field("Invoice #", iv.no, function(v) {
          iv.no = v;
          paint();
        }), TK.field("Due date", iv.due, function(v) {
          iv.due = v;
          iv.termsKey = "Custom";
          paint();
        }, { type: "date" })]), acc("Your company and more", [TK.field("Billing type", iv.mode, function(v) {
          if (v !== iv.mode) setMode(v);
        }, { options: MODES.map(function(m) {
          return [m[0], T(m[1])];
        }) }), TK.field("Your company name", iv.from.name, function(v) {
          iv.from.name = v;
          paint();
        }), TK.field("Contractor license / Tax ID", iv.license, function(v) {
          iv.license = v;
          paint();
        }), TK.field("Your address", iv.from.address, function(v) {
          iv.from.address = v;
          paint();
        }, { rows: 2 }), TK.field("Date of invoice", iv.date, function(v) {
          iv.date = v;
          var t = TERMS.filter(function(x) {
            return x[0] === iv.termsKey;
          })[0];
          if (t && t[1] !== null && v) {
            iv.due = plusDays(v, t[1]);
            build();
          } else paint();
        }, { type: "date" }), termsSel, curSel, TK.field("Document title", iv.title, function(v) {
          iv.title = v;
          paint();
        }, { placeholder: TITLES[iv.mode] })], false)]);
        var S2 = h("div", { className: "inv-mpane" }, [items, acc("Tax / Retainage / Notes", [money_, extra], false)]);
        var S3 = h("div", { className: "inv-mpane" }, [acc("Payment, sign-off and branding", [pay, brandEl, h("p", { className: "inv-party-h", text: T("Before you create it") }), reviewEl], false), h("div", { className: "inv-prev inv-mprev-wrap" }, [prev]), h("div", { className: "inv-msaverow" }, [TK.btn(old ? T("Save changes") : T("Create invoice (Pending)"), doSave, "btn btn-secondary")])]);
        var panes3 = [S1, S2, S3], segBtns = [], totEl = h("b", { "data-no-translate": "" }), mainBtn = h("button", { type: "button", className: "inv-mmain" });
        var LABELS = ["1. Client & Info", "2. Line Items", "3. Preview & PDF"], NEXT = ["Next: Line Items →", "Preview PDF →", "Save PDF / Print"];
        function show(n) {
          mstep = n;
          panes3.forEach(function(x, i) {
            x.hidden = i !== n - 1;
          });
          segBtns.forEach(function(b, i) {
            b.setAttribute("aria-selected", i === n - 1 ? "true" : "false");
          });
          mainBtn.textContent = T(NEXT[n - 1]);
          var t = box.querySelector(".inv-mseg");
          if (t && t.scrollIntoView && window.scrollY > t.offsetTop) window.scrollTo(0, 0);
        }
        mainBtn.addEventListener("click", function() {
          if (mstep < 3) {
            show(mstep + 1);
            return;
          }
          function once() {
            window.removeEventListener("afterprint", once);
            setTimeout(doSave, 200);
          }
          window.addEventListener("afterprint", once);
          TK.printNow();
        });
        var seg = h("div", { className: "inv-mseg", role: "tablist" }, LABELS.map(function(l, i) {
          var b = h("button", { type: "button", role: "tab", text: T(l), onclick: function() {
            show(i + 1);
          } });
          segBtns.push(b);
          return b;
        }));
        var bar = h("div", { className: "inv-mbar" }, [h("span", { className: "inv-mtot" }, [T("Total Due") + ": ", totEl]), mainBtn]);
        footTot = totEl;
        show(mstep);
        return h("section", { className: "tk-card inv-gen inv-mwiz" }, [h("div", { className: "inv-gen-head" }, [h("h3", { className: "tk-card-title", text: T(old ? "Edit invoice" : "New invoice") }), TK.btn(T("Cancel"), list)]), seg, S1, S2, S3, bar]);
      }
      if (phoneUI) {
        box.appendChild(mobileWizard());
        paint();
        return;
      }
      var panes = [[tplPills(), sec(T("Invoice details"), "", details), sec(T("Who is it from and to?"), "", parties)], [sec(T("What are you billing?"), "", items)], [sec(T("Adjustments and totals"), T("Discount, retainage, tax, deposit"), money_)], [sec(T("Notes and terms"), "", extra), sec(T("Payment and sign-off"), "", pay), sec(T("Look and branding"), tierState.pro ? "Specialist Pro" : T("Pro feature"), brandEl), sec(T("Before you create it"), T("Nothing here blocks you"), reviewEl)]];
      stepperEl = h("nav", { className: "inv-stepper", "aria-label": T("Steps") }, STEPS.map(function(x, i) {
        return h("button", { type: "button", className: "inv-step" + (step === i + 1 ? " is-on" : ""), "aria-current": step === i + 1 ? "step" : null, onclick: function() {
          go(i + 1);
        } }, [h("span", { className: "inv-step-n", text: String(i + 1) }), h("span", { className: "inv-step-t" }, [h("strong", { text: T(x[0]) }), h("small", { text: T(x[1]) })])]);
      }));
      var nav = h("div", { className: "inv-stepnav" }, [step > 1 ? TK.btn("← " + T("Back"), function() {
        go(step - 1);
      }, "btn btn-secondary") : h("span"), step < 4 ? TK.btn(T("Next") + ": " + T(STEPS[step][0]) + " →", function() {
        go(step + 1);
      }, "btn btn-primary") : TK.btn(old ? T("Save changes") : T("Create invoice (Pending)"), doSave, "btn btn-primary")]);
      var formCol = h("div", { className: "inv-formcol" }, [stepperEl].concat(panes[step - 1], [nav]));
      box.appendChild(h("section", { className: "tk-card inv-gen" }, [h("div", { className: "inv-gen-head" }, [h("h3", { className: "tk-card-title", text: T(old ? "Edit invoice" : "New invoice") }), actions()]), h("div", { className: "inv-gen-body" }, [formCol, previewCol(prev)]), h("div", { className: "inv-gen-foot" }, [h("span", { className: "small" }, [T("Net amount due") + ": ", footTot]), actions()])]));
      paint();
    }
    build();
  };
})();
