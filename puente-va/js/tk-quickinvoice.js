(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, num = TK.num, S = TK.invStore;
  var r2 = function(n) {
    return Math.round(n * 100) / 100;
  };
  var CURS = [["$", "$ US dollar"], ["₱", "₱ Philippine peso"], ["€", "€ Euro"], ["£", "£ Pound"]];
  var KINDS = ["Invoice", "Quote", "Receipt", "Credit note"];
  var TERMS = [["Due on receipt", 0], ["Net 7", 7], ["Net 15", 15], ["Net 30", 30], ["Custom", null]];
  var LINK = { type: "none", manual: true };
  function plusDays(iso, n) {
    var d = /* @__PURE__ */ new Date(iso + "T00:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function blank(no) {
    var me = TK.me() && TK.me().user || {}, t = TK.today();
    return { id: TK.uid(), no, date: t, due: plusDays(t, 15), termsKey: "Net 15", status: "pending", collectedAt: "", mode: "simple", title: "Invoice", from: { name: me.full_name || "", address: "" }, to: { name: "", address: "" }, projectName: "", projectAddress: "", license: "", cur: "$", lines: [{ id: TK.uid(), desc: "", qty: 1, price: "" }], discount: "", vatRate: 0, retPct: "", retRelease: false, deposit: "", prevCert: "", baseRef: "", baseContract: "", notes: "", terms: "", payInfo: "", lien: false, lienText: "", signer: "", brand: {}, quick: true };
  }
  TK.quickInvoice = function(root) {
    var iv = null, saved = [], dirty = false;
    var shell = h("div", { className: "qi-shell" });
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Invoice Generator" }), h("p", { className: "tk-sub", text: T("Bill any client for your work. Type into the invoice, save it, then print or save it as a PDF. No account needed to download; a free account removes the big watermark.") })]), h("div", { className: "tk-actions" }, [TK.btn(T("All saved invoices"), function() {
      TK.go("#invoices");
    }, "btn btn-secondary btn-sm")])]));
    root.appendChild(shell);
    var fxBox = h("section", { className: "qi-fx" });
    root.appendChild(fxBox);
    drawFx(fxBox);
    function load() {
      return S.all().then(function(rows) {
        saved = rows.filter(function(r) {
          return r.src === "doc";
        });
        return rows;
      }, function() {
        saved = [];
        return [];
      });
    }
    var fromTime = null;
    try {
      var raw = sessionStorage.getItem("puente_time_invoice");
      if (raw) {
        sessionStorage.removeItem("puente_time_invoice");
        fromTime = JSON.parse(raw);
      }
    } catch (e) {
      fromTime = null;
    }
    if (fromTime && !(Date.now() - (fromTime.at || 0) < 6e5 && Array.isArray(fromTime.lines) && fromTime.lines.length)) fromTime = null;
    function start(old) {
      load().then(function(rows) {
        iv = old || blank(S.nextNo(rows));
        dirty = false;
        if (!old && fromTime) {
          var ft = fromTime;
          fromTime = null;
          if (ft.client) iv.to.name = String(ft.client).slice(0, 120);
          iv.lines = ft.lines.slice(0, 60).map(function(l) {
            return { id: TK.uid(), desc: String(l.desc || "").slice(0, 300), qty: num(l.qty) || 0, price: l.price === "" ? "" : num(l.price) };
          });
          iv.notes = String(ft.notes || "").slice(0, 400);
          dirty = true;
          setTimeout(function() {
            TK.toast(T("Hours added from your timesheet. Type your hourly rate in Rate, then save."), "ok");
          }, 300);
        }
        draw();
      });
    }
    function inp(val, on, attrs) {
      var el = h("input", Object.assign({ type: "text", value: val == null ? "" : val }, attrs || {}));
      el.addEventListener("input", function() {
        on(el.value, el);
        dirty = true;
        paintTotals();
      });
      return el;
    }
    function area(val, on, attrs) {
      var el = h("textarea", Object.assign({ rows: 2 }, attrs || {}));
      el.value = val || "";
      el.addEventListener("input", function() {
        on(el.value);
        dirty = true;
      });
      return el;
    }
    var totalsEl, linesEl;
    function fmt(n) {
      return TK.invoiceFmt(iv)(n);
    }
    function paintTotals() {
      if (!totalsEl) return;
      var c = TK.invoiceCalc(iv);
      TK.clear(totalsEl);
      var rows = [[T("Subtotal"), fmt(c.sub)]];
      if (c.discount) rows.push([T("Discount"), "-" + fmt(c.discount)]);
      rows.push([T("Tax") + " (" + c.vatRate + "%)", fmt(c.tax)]);
      if (c.deposit) rows.push([T("Payments received"), "-" + fmt(c.deposit)]);
      rows.push([c.net < 0 ? T("Credit due") : T("Total due"), fmt(c.net), true]);
      rows.forEach(function(r) {
        totalsEl.appendChild(h("div", { className: "qi-sumline" + (r[2] ? " is-big" : "") }, [h("span", { text: r[0] }), h("strong", { "data-no-translate": "", text: r[1] })]));
      });
      if (linesEl) Array.prototype.forEach.call(linesEl.querySelectorAll("[data-amt]"), function(el, i) {
        el.textContent = fmt(c.lineAmts[i] || 0);
      });
    }
    function drawLines() {
      TK.clear(linesEl);
      linesEl.appendChild(h("div", { className: "qi-line is-head" }, [h("span", { text: T("Description") }), h("span", { className: "r", text: T("Qty") }), h("span", { className: "r", text: T("Rate") }), h("span", { className: "r", text: T("Amount") }), h("span")]));
      iv.lines.forEach(function(l, i) {
        var q = inp(l.qty, function(v) {
          l.qty = v === "" ? "" : num(v);
        }, { inputMode: "decimal", "aria-label": T("Quantity") });
        var p = inp(l.price, function(v) {
          l.price = v === "" ? "" : num(v);
        }, { inputMode: "decimal", placeholder: "0.00", "aria-label": T("Rate") });
        linesEl.appendChild(h("div", { className: "qi-line" }, [inp(l.desc, function(v) {
          l.desc = v;
        }, { placeholder: T("Service or item"), "aria-label": T("Description") }), q, p, h("span", { className: "qi-amt r", "data-amt": "", "data-no-translate": "", text: "" }), h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
          if (iv.lines.length > 1) iv.lines.splice(i, 1);
          else iv.lines[0] = { id: TK.uid(), desc: "", qty: 1, price: "" };
          dirty = true;
          drawLines();
          paintTotals();
        } })]));
      });
    }
    function draw() {
      TK.clear(shell);
      var pick = h("select", { "aria-label": T("Open a saved invoice") }, [h("option", { value: "", text: T("Open a saved invoice") })].concat(saved.map(function(r) {
        return h("option", { value: r.id, text: (r.no || "") + (r.client ? " · " + r.client : "") });
      })));
      pick.addEventListener("change", function() {
        if (!pick.value) return;
        S.load(pick.value).then(function(d) {
          iv = d.iv;
          dirty = false;
          draw();
        }, function(e) {
          TK.toast(e.message, "error");
        });
      });
      var side = h("aside", { className: "qi-side" }, [h("strong", { className: "qi-brand", text: "Puente VA" }), h("span", { className: "qi-brand-sub", text: T("Invoice workspace") }), TK.btn("+ " + T("New invoice"), function() {
        start(null);
      }, "btn qi-new"), h("p", { className: "qi-side-h", text: T("Saved invoices") }), pick, h("p", { className: "qi-side-note", text: T("Save up to 3 invoices free. Signed-in invoices live in your account; guest ones stay in this browser. Need more? Upgrade your plan.") })]);
      var kind = h("select", { "aria-label": T("Document type") }, KINDS.map(function(k) {
        return h("option", { value: k, text: T(k) }, []);
      }));
      kind.value = KINDS.indexOf(iv.title) >= 0 ? iv.title : "Invoice";
      kind.addEventListener("change", function() {
        iv.title = kind.value;
        dirty = true;
      });
      var due = h("input", { type: "date", value: iv.due || "", "aria-label": T("Due date") }), date = h("input", { type: "date", value: iv.date || "", "aria-label": T("Issue date") });
      date.addEventListener("input", function() {
        iv.date = date.value;
        dirty = true;
      });
      due.addEventListener("input", function() {
        iv.due = due.value;
        iv.termsKey = "Custom";
        dirty = true;
      });
      var terms = h("select", { "aria-label": T("Payment terms") }, TERMS.map(function(t) {
        return h("option", { value: t[0], text: T(t[0]) });
      }));
      terms.value = iv.termsKey || "Custom";
      terms.addEventListener("change", function() {
        iv.termsKey = terms.value;
        var d = TERMS.filter(function(t) {
          return t[0] === terms.value;
        })[0][1];
        if (d !== null) {
          iv.due = plusDays(iv.date || TK.today(), d);
          due.value = iv.due;
        }
        dirty = true;
      });
      var cur = h("select", { "aria-label": T("Currency") }, CURS.map(function(c) {
        return h("option", { value: c[0], text: c[1] });
      }));
      cur.value = iv.cur || "$";
      cur.addEventListener("change", function() {
        iv.cur = cur.value;
        dirty = true;
        drawLines();
        paintTotals();
      });
      var party = function(key, label, ph) {
        return h("div", { className: "qi-party" }, [h("strong", { text: T(label) }), inp(iv[key].name, function(v) {
          iv[key].name = v;
        }, { placeholder: T(ph), "aria-label": T(label) + " " + T("name") }), area(iv[key].address, function(v) {
          iv[key].address = v;
        }, { placeholder: T("Email, address, phone, tax ID"), "aria-label": T(label) + " " + T("contact details") })]);
      };
      linesEl = h("div", { className: "qi-lines" });
      totalsEl = h("div", { className: "qi-totals" });
      var disc = inp(iv.discount, function(v) {
        iv.discount = v === "" ? "" : num(v);
      }, { inputMode: "decimal", placeholder: "0", "aria-label": T("Discount") });
      var tax = inp(iv.vatRate || "", function(v) {
        iv.vatRate = v === "" ? 0 : num(v);
      }, { inputMode: "decimal", placeholder: "0", "aria-label": T("Tax percent") });
      var paid = inp(iv.deposit, function(v) {
        iv.deposit = v === "" ? "" : num(v);
      }, { inputMode: "decimal", placeholder: "0", "aria-label": T("Payments received") });
      var doc = h("section", { className: "qi-doc" }, [h("div", { className: "qi-row3" }, [kind, inp(iv.no, function(v) {
        iv.no = v;
      }, { "aria-label": T("Invoice number") }), cur]), h("div", { className: "qi-dates" }, [h("label", {}, [h("span", { text: T("Issue date") }), date]), h("label", {}, [h("span", { text: T("Payment terms") }), terms]), h("label", {}, [h("span", { text: T("Due date") }), due])]), h("div", { className: "qi-parties" }, [party("from", "From", "Your name or business"), party("to", "To", "Client name or business")]), linesEl, TK.btn("+ " + T("Add new invoice item"), function() {
        iv.lines.push({ id: TK.uid(), desc: "", qty: 1, price: "" });
        dirty = true;
        drawLines();
        paintTotals();
      }, "btn btn-secondary qi-add"), h("div", { className: "qi-sumbox" }, [h("div", { className: "qi-adj" }, [h("label", {}, [h("span", { text: T("Discount") }), disc]), h("label", {}, [h("span", { text: T("Tax %") }), tax]), h("label", {}, [h("span", { text: T("Payments received") }), paid])]), totalsEl]), h("label", { className: "qi-block" }, [h("span", { text: T("Payment details") }), area(iv.payInfo, function(v) {
        iv.payInfo = v;
      }, { placeholder: T("How to pay you: bank, GCash, PayPal, Wise…") })]), h("label", { className: "qi-block" }, [h("span", { text: T("Invoice terms and notes") }), area(iv.terms, function(v) {
        iv.terms = v;
      }, { rows: 3, placeholder: T("Payment terms or instructions") })])]);
      var acts = h("div", { className: "qi-acts" }, [TK.btn(T("Save invoice"), save, "btn btn-primary btn-block"), TK.btn("↓ " + T("Print / Save PDF"), printIt, "btn btn-primary btn-block"), TK.btn(iv.status === "collected" ? T("Back to pending") : "✓ " + T("Mark as paid"), function() {
        iv.status = iv.status === "collected" ? "pending" : "collected";
        iv.collectedAt = iv.status === "collected" ? TK.today() : "";
        dirty = true;
        save();
      }, "btn btn-secondary btn-block"), saved.some(function(r) {
        return r.id === iv.id;
      }) ? TK.btn(T("Delete invoice"), function() {
        if (!TK.confirmDelete(iv.no)) return;
        S.remove(iv.id).then(function() {
          TK.toast(T("Invoice deleted."), "ok");
          start(null);
        }, function(e) {
          TK.toast(e.message, "error");
        });
      }, "btn btn-secondary btn-block qi-del") : null]);
      var status = h("p", { className: "qi-status", text: iv.status === "collected" ? "✓ " + T("Paid") : T("Not paid yet") });
      shell.appendChild(side);
      shell.appendChild(doc);
      shell.appendChild(h("div", { className: "qi-right" }, [acts, status]));
      drawLines();
      paintTotals();
    }
    function save() {
      if (!(iv.to.name || "").trim()) {
        TK.toast(T("Add who the invoice is for first."), "error");
        return Promise.resolve();
      }
      return S.save(iv, LINK).then(function() {
        dirty = false;
        TK.toast(T("Invoice saved."), "ok");
        return load().then(draw);
      }, function(e) {
        TK.toast(e.message, "error");
      });
    }
    function printIt() {
      var old = root.querySelector(".qi-printdoc");
      if (old) old.remove();
      var wrap = h("div", { className: "qi-printdoc" }, [TK.invoiceDoc(iv)]);
      root.appendChild(wrap);
      function done() {
        window.removeEventListener("afterprint", done);
        wrap.remove();
      }
      window.addEventListener("afterprint", done);
      TK.printNow();
    }
    start(null);
  };
  function drawFx(box) {
    box.appendChild(h("p", { className: "qi-fx-kicker", text: T("Reference rate") }));
    box.appendChild(h("h2", { className: "qi-fx-title", text: T("USD to PHP estimate") }));
    var body = h("div", { className: "qi-fx-body" }, [h("p", { className: "muted", text: T("Loading…") })]);
    box.appendChild(body);
    fetch("/api/fx/usd-php").then(function(r) {
      if (!r.ok) throw new Error("fx");
      return r.json();
    }).then(function(d) {
      TK.clear(body);
      var rate = d.rate, ser = d.series;
      var send = h("input", { type: "text", inputMode: "decimal", value: "1000", "aria-label": T("You send (USD)") });
      var get = h("output", { "data-no-translate": "" });
      var big = h("p", { className: "qi-fx-rate", "data-no-translate": "" });
      var cur = rate;
      function calc() {
        var v = num(send.value);
        get.textContent = (v * cur).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        big.textContent = "1 USD = " + cur.toFixed(4) + " PHP";
      }
      send.addEventListener("input", calc);
      var W = 520, H = 170, pad = 8, vals = ser.map(function(s) {
        return s[1];
      }), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), span = hi - lo || 1;
      var pts = ser.map(function(s, i) {
        return [pad + i * (W - 2 * pad) / Math.max(1, ser.length - 1), H - pad - (s[1] - lo) / span * (H - 2 * pad)];
      });
      var NS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.setAttribute("class", "qi-fx-svg");
      svg.setAttribute("role", "img");
      svg.setAttribute("aria-label", T("USD to PHP over the last 30 days"));
      var path = document.createElementNS(NS, "polyline");
      path.setAttribute("points", pts.map(function(p) {
        return p[0].toFixed(1) + "," + p[1].toFixed(1);
      }).join(" "));
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "#1d564f");
      path.setAttribute("stroke-width", "2.5");
      path.setAttribute("stroke-linejoin", "round");
      var dot = document.createElementNS(NS, "circle");
      dot.setAttribute("r", "5");
      dot.setAttribute("fill", "#1d564f");
      var lp = pts[pts.length - 1];
      dot.setAttribute("cx", lp[0]);
      dot.setAttribute("cy", lp[1]);
      svg.appendChild(path);
      svg.appendChild(dot);
      var hint = h("p", { className: "small muted qi-fx-hint", "data-no-translate": "", text: T("Move across the chart to compare rates.") });
      svg.addEventListener("pointermove", function(e) {
        var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, i = Math.max(0, Math.min(ser.length - 1, Math.round((x - pad) / ((W - 2 * pad) / Math.max(1, ser.length - 1)))));
        dot.setAttribute("cx", pts[i][0]);
        dot.setAttribute("cy", pts[i][1]);
        cur = ser[i][1];
        calc();
        hint.textContent = ser[i][0] + " · " + cur.toFixed(4);
      });
      svg.addEventListener("pointerleave", function() {
        cur = rate;
        dot.setAttribute("cx", lp[0]);
        dot.setAttribute("cy", lp[1]);
        calc();
        hint.textContent = T("Move across the chart to compare rates.");
      });
      body.appendChild(h("div", { className: "qi-fx-left" }, [big, svg, h("div", { className: "qi-fx-axis small muted" }, [h("span", { text: ser[0][0] }), h("span", { "data-no-translate": "", text: lo.toFixed(2) + " – " + hi.toFixed(2) }), h("span", { text: d.date })]), hint]));
      body.appendChild(h("div", { className: "qi-fx-right" }, [h("label", { className: "qi-fx-box" }, [h("span", { text: T("You send (USD)") }), send]), h("div", { className: "qi-fx-box" }, [h("span", { text: T("Recipient gets (PHP)") }), get]), h("p", { className: "small muted", text: T("Mid-market reference rate from the European Central Bank, updated on business days. Banks and transfer services charge fees and use their own rates, so your recipient will get a little less. Check the service's own quote before you send.") }), h("p", { className: "small" }, [h("a", { href: "https://wise.com/gb/currency-converter/usd-to-php-rate", target: "_blank", rel: "noopener", text: T("Compare with Wise's live rate") + " ↗" })])]));
      calc();
    }, function() {
      TK.clear(body);
      body.appendChild(h("p", { className: "muted", text: T("The rate is not available right now. Try again later.") }));
    });
  }
})();
