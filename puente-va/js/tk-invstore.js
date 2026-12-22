(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, num = TK.num, money = TK.money;
  var S = TK.invStore = {};
  var PREFS = "pv_invoice_prefs";
  function lc(s) {
    return String(s == null ? "" : s).toLowerCase();
  }
  S.textOf = function(iv, extra) {
    var parts = [iv.no, iv.title, iv.projectName, iv.projectAddress, iv.notes, iv.license, iv.payInfo, extra, iv.date, iv.due, iv.status === "collected" ? "paid collected" : "pending unpaid"];
    if (iv.to) parts.push(iv.to.name, iv.to.address);
    if (iv.from) parts.push(iv.from.name);
    (iv.lines || []).forEach(function(l) {
      parts.push(l.desc, l.ref);
    });
    return lc(parts.filter(Boolean).join(" ")).slice(0, 900);
  };
  S.summaryOf = function(iv, link) {
    return { no: iv.no, client: iv.to && iv.to.name || "", date: iv.date || "", due: iv.due || "", total: TK.invoiceTotal(iv), cur: iv.cur || "$", status: iv.status === "collected" ? "collected" : "pending", mode: iv.mode || "simple", link: link || { type: "none" }, text: S.textOf(iv, link && link.name) };
  };
  S.linked = function(link) {
    return !!(link && (link.type === "project" || link.type === "tracker") && link.id);
  };
  S.save = function(iv, link) {
    if (!S.linked(link) && !(link && link.type === "none" && link.manual)) return Promise.reject(new Error(T("Choose the project this invoice belongs to.")));
    var data = { v: 1, iv, link };
    data.summary = S.summaryOf(iv, data.link);
    TK.save("invoice", iv.id, (iv.no || T("Invoice")) + (data.summary.client ? " · " + data.summary.client : ""), data);
    return TK.flush();
  };
  S.load = function(id) {
    return TK.load("invoice", id).then(function(r) {
      return r.doc.data;
    });
  };
  S.setPaid = function(id, paid) {
    return S.load(id).then(function(d) {
      d.iv.status = paid ? "collected" : "pending";
      d.iv.collectedAt = paid ? TK.today() : "";
      return S.save(d.iv, d.link).then(function() {
        return S.syncTracker(d.iv, d.link, paid);
      });
    });
  };
  function trackerIdOf(iv, link) {
    return iv && iv.sourceTrackerId || link && link.type === "tracker" && link.id || "";
  }
  S.linkTracker = function(iv, link) {
    var tid = trackerIdOf(iv, link);
    if (!tid) return Promise.resolve(null);
    return TK.load("tracker", tid).then(function(r) {
      var d = r.doc.data;
      d.linkedInvoiceIds = Array.isArray(d.linkedInvoiceIds) ? d.linkedInvoiceIds : [];
      if (d.linkedInvoiceIds.indexOf(iv.id) === -1) {
        d.linkedInvoiceIds.push(iv.id);
        TK.save("tracker", tid, d.name, d);
        return TK.flush();
      }
    }).catch(function() {
      return null;
    });
  };
  S.syncTracker = function(iv, link, paid) {
    var tid = trackerIdOf(iv, link);
    if (!tid) return Promise.resolve(null);
    return TK.load("tracker", tid).then(function(r) {
      var d = r.doc.data;
      var res = window.TK_SYNC.applyPaidSync(d, iv, paid, { today: TK.today(), uid: TK.uid, amount: TK.invoiceTotal(iv) }), changed = res.changed;
      var out = { name: d.name || T("Expense tracker"), paid };
      if (!changed) return out;
      TK.save("tracker", tid, d.name, d);
      return TK.flush().then(function() {
        return out;
      });
    }).catch(function() {
      return null;
    });
  };
  S.syncToast = function(sync) {
    if (!sync) return;
    TK.toast(sync.paid ? T("Marked Paid") + " · " + T("Payment synced to") + " " + sync.name : T("Marked pending") + " · " + T("Payment removed from") + " " + sync.name, "ok");
  };
  S.all = function() {
    return Promise.all([TK.list("invoice").catch(function() {
      return { docs: [] };
    }), TK.list("project").catch(function() {
      return { docs: [] };
    })]).then(function(r) {
      var rows = [];
      r[0].docs.forEach(function(doc) {
        var s = doc.summary || {};
        rows.push({ src: "doc", id: doc.id, no: s.no || doc.title, client: s.client || "", date: s.date || "", due: s.due || "", total: num(s.total), cur: s.cur || "$", status: s.status || "pending", link: s.link || { type: "none" }, text: lc(s.text || doc.title), updatedAt: doc.updatedAt });
      });
      r[1].docs.forEach(function(doc) {
        if (!doc.data) return;
        (doc.data.invoices || []).forEach(function(iv) {
          rows.push({ src: "project", id: iv.id, pid: doc.id, pname: doc.data.name, no: iv.no, client: iv.to && iv.to.name || doc.data.client || "", date: iv.date || "", due: iv.due || "", total: TK.invoiceTotal(iv), cur: iv.cur || "$", status: iv.status === "collected" ? "collected" : "pending", link: { type: "project", id: doc.id, name: doc.data.name }, text: S.textOf(iv, doc.data.name), iv, pdata: doc.data });
        });
      });
      return rows;
    });
  };
  S.nextNo = function(rows) {
    var n = rows.reduce(function(m, x) {
      var v = parseInt(String(x.no || "").replace(/\D/g, ""), 10);
      return v > m ? v : m;
    }, 0) + 1;
    return "INV-" + String(n).padStart(3, "0");
  };
  S.linkLabel = function(link) {
    link = link || { type: "none" };
    return link.type === "tracker" ? T("Tracker") + ": " + (link.name || "") : link.type === "project" ? T("Project") + ": " + (link.name || "") : T("Not linked");
  };
  S.linkBadge = function(link) {
    link = link || { type: "none" };
    var cls = link.type === "tracker" ? "is-tracker" : link.type === "project" ? "is-project" : "is-none";
    return h("span", { className: "inv-link " + cls, "data-no-translate": link.name ? "" : null, title: S.linkLabel(link), text: S.linkLabel(link) });
  };
  function getPrefs() {
    try {
      return JSON.parse(localStorage.getItem(PREFS)) || {};
    } catch (e) {
      return {};
    }
  }
  function setPrefs(p) {
    try {
      localStorage.setItem(PREFS, JSON.stringify({ invoiceFrom: p.invoiceFrom, invoiceTerms: p.invoiceTerms, invoiceVat: p.invoiceVat, invoiceLicense: p.invoiceLicense, invoiceCur: p.invoiceCur, invoiceRet: p.invoiceRet, invoicePay: p.invoicePay }));
    } catch (e) {
    }
  }
  S.prefs = { get: getPrefs, set: setPrefs };
  function fmt(r) {
    return TK.invoiceFmt ? TK.invoiceFmt({ cur: r.cur })(r.total) : money(r.total);
  }
  S.jobs = function() {
    return Promise.all([TK.list("project").catch(function() {
      return { docs: [] };
    }), TK.list("tracker").catch(function() {
      return { docs: [] };
    })]).then(function(r) {
      var out = [];
      r[0].docs.forEach(function(d) {
        out.push({ type: "project", id: d.id, name: d.title || T("Untitled") });
      });
      r[1].docs.forEach(function(d) {
        out.push({ type: "tracker", id: d.id, name: d.title || T("Untitled") });
      });
      return out;
    });
  };
  S.pickJob = function(mount, opts) {
    mount.appendChild(h("div", { className: "inv-pick" }, [h("h2", { text: T(opts.title || "Which project is this invoice for?") }), h("p", { className: "small muted", text: T("Every invoice belongs to one project. The money it collects counts only for that project, so it can never end up in a shared pool and be spent on another job by accident.") })]));
    var box = h("div", { className: "inv-pick-list" }, [h("p", { className: "muted", text: T("Loading…") })]);
    mount.appendChild(box);
    S.jobs().then(function(jobs) {
      TK.clear(box);
      if (opts.onManual) box.appendChild(h("button", { type: "button", className: "inv-pick-row inv-pick-manual", onclick: function() {
        opts.onManual();
      } }, [h("span", { className: "inv-pick-plus", "aria-hidden": "true", text: "+" }), h("span", { className: "inv-pick-body" }, [h("strong", { text: T("Create manually") }), h("span", { className: "small muted", text: T("Make an invoice yourself with the invoice generator. It is not tied to a project, and you can link it later.") })]), h("span", { className: "cdash-open", text: T("Start") + " ›" })]));
      if (!jobs.length) {
        box.appendChild(h("p", { className: "tk-empty", text: T("You have no projects yet. Make one first, then come back to bill it.") }));
        box.appendChild(h("div", { className: "tk-actions" }, [h("a", { className: "btn btn-primary btn-sm", href: "#projects", text: T("View Projects") }), h("a", { className: "btn btn-secondary btn-sm", href: "#expenses/new", text: T("Create an Expense Tracker") })]));
        return;
      }
      jobs.forEach(function(j) {
        box.appendChild(h("button", { type: "button", className: "inv-pick-row", onclick: function() {
          opts.onPick(j);
        } }, [h("span", { className: "cdash-ic " + (j.type === "tracker" ? "cdash-exp" : "cdash-prj"), "aria-hidden": "true", text: j.type === "tracker" ? "＄" : "▦" }), h("span", { className: "inv-pick-body" }, [h("strong", { "data-no-translate": "", text: j.name }), h("span", { className: "small muted", text: j.type === "tracker" ? T("Expense tracker") : T("Project") })]), h("span", { className: "cdash-open", text: T("Use this") + " ›" })]));
      });
    });
  };
  S.linkTo = function(id, link) {
    return S.load(id).then(function(d) {
      return S.save(d.iv, link);
    });
  };
  TK.views.invoices = function(root, params) {
    var sub = params && params[0], act = params && params[1];
    if (sub === "quick") return TK.quickInvoice(root);
    if (sub === "new") return composer(root, null);
    if (sub) return act === "edit" ? openDoc(root, sub, true) : openDoc(root, sub, false);
    listView(root);
  };
  function listView(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Invoices" }), h("p", { className: "tk-sub", text: T("Every invoice you have made, in one place. Each one belongs to exactly one project, so its money stays with that job.") })]), h("div", { className: "tk-actions" }, [TK.btn("+ " + T("New invoice"), function() {
      TK.go("#invoices/quick");
    }, "btn btn-primary btn-sm"), TK.btn(T("Construction invoice"), function() {
      TK.go("#invoices/new");
    }, "btn btn-secondary btn-sm")])]));
    var q = h("input", { type: "search", className: "inv-search", placeholder: T("Search by number, client, project, tracker, amount or what was billed"), "aria-label": T("Search invoices") });
    var chipsEl = h("div", { className: "inv-chips" }), statsEl = h("div", { className: "tk-stats" }), listEl = h("div", { className: "inv-store" });
    root.appendChild(h("div", { className: "inv-searchbar" }, [q]));
    root.appendChild(chipsEl);
    root.appendChild(statsEl);
    root.appendChild(listEl);
    listEl.appendChild(h("p", { className: "muted", text: T("Loading…") }));
    var rows = [], filter = "all", ro = false;
    var FILTERS = [["all", "All"], ["pending", "Pending"], ["collected", "Collected"], ["tracker", "In trackers"], ["project", "In projects"], ["none", "Needs a project"]];
    function match(r) {
      if (filter === "pending" && r.status !== "pending") return false;
      if (filter === "collected" && r.status !== "collected") return false;
      if (["tracker", "project", "none"].indexOf(filter) >= 0 && (r.link && r.link.type || "none") !== filter) return false;
      var t = lc(q.value).trim();
      if (!t) return true;
      var hay = lc([r.no, r.client, r.date, r.due, r.total, money(r.total), S.linkLabel(r.link), r.text].join(" "));
      return t.split(/\s+/).every(function(w) {
        return hay.indexOf(w) !== -1;
      });
    }
    function mobileMenu(items) {
      var menu = h("div", { className: "inv-mmenu", role: "menu", hidden: "" }, items.map(function(it) {
        return h("button", { type: "button", role: "menuitem", className: "inv-mmitem" + (it[3] ? " is-danger" : ""), text: it[0], onclick: function(e) {
          e.stopPropagation();
          close();
          it[1]();
        } });
      }));
      var btn = h("button", { type: "button", className: "inv-mmore", "aria-haspopup": "menu", "aria-expanded": "false", "aria-label": T("More actions"), text: "•••", onclick: function(e) {
        e.preventDefault();
        e.stopPropagation();
        if (menu.hidden) open();
        else close();
      } });
      var wrap = h("div", { className: "inv-mmorewrap" }, [btn, menu]);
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
        document.querySelectorAll(".inv-mmenu:not([hidden])").forEach(function(m) {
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
    function drawChips() {
      TK.clear(chipsEl);
      FILTERS.forEach(function(f) {
        var n = rows.filter(function(r) {
          var keep = filter;
          filter = f[0];
          var ok = true;
          if (f[0] === "pending") ok = r.status === "pending";
          else if (f[0] === "collected") ok = r.status === "collected";
          else if (f[0] !== "all") ok = (r.link && r.link.type || "none") === f[0];
          filter = keep;
          return ok;
        }).length;
        chipsEl.appendChild(h("button", { type: "button", className: "tkx-chip" + (filter === f[0] ? " is-on" : ""), onclick: function() {
          filter = f[0];
          drawChips();
          draw();
        } }, f[0] === "collected" ? [h("span", { className: "inv-lbl-d", text: T(f[1]) }), h("span", { className: "inv-lbl-m", text: T("Paid") }), " (" + n + ")"] : [T(f[1]) + " (" + n + ")"]));
      });
    }
    function setStatus(r, paid) {
      var p = r.src === "doc" ? S.setPaid(r.id, paid) : Promise.resolve().then(function() {
        r.iv.status = paid ? "collected" : "pending";
        r.iv.collectedAt = paid ? TK.today() : "";
        TK.save("project", r.pid, r.pdata.name, r.pdata);
        return TK.flush();
      });
      p.then(function(sync) {
        r.status = paid ? "collected" : "pending";
        drawChips();
        draw();
        S.syncToast(sync);
      }, function(e) {
        TK.toast(e.message, "error");
      });
    }
    function draw() {
      TK.clear(listEl);
      TK.clear(statsEl);
      var shown = rows.filter(match);
      var tot = { all: 0, c: 0, p: 0 };
      shown.forEach(function(r) {
        tot.all += r.total;
        if (r.status === "collected") tot.c += r.total;
        else tot.p += r.total;
      });
      [["Invoiced", tot.all, shown.length + " " + T(shown.length === 1 ? "invoice" : "invoices")], ["Collected", tot.c, ""], ["Pending billing", tot.p, ""]].forEach(function(x) {
        statsEl.appendChild(TK.stat(x[0], money(x[1], false), x[2], x[0] === "Pending billing" && x[1] ? "tk-warn" : null));
      });
      if (!shown.length) {
        listEl.appendChild(h("p", { className: "tk-empty", text: rows.length ? T("No invoice matches your search.") : T("No invoices yet. Press + New invoice, or make one from an Expense Tracker.") }));
        return;
      }
      shown.sort(function(a, b) {
        return String(b.date || "").localeCompare(String(a.date || "")) || String(b.no).localeCompare(String(a.no));
      }).forEach(function(r) {
        var paid = r.status === "collected";
        var open = r.src === "doc" ? "#invoices/" + encodeURIComponent(r.id) : "#project/" + r.pid + "/invoices";
        var acts = [TK.btn(T("View"), function() {
          TK.go(r.src === "doc" ? "#invoices/" + encodeURIComponent(r.id) : "#project/" + r.pid + "/invoices");
        }), TK.btn(paid ? T("Back to pending") : "✓ " + T("Mark as collected"), function() {
          setStatus(r, !paid);
        }, paid ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm")];
        if (r.src === "doc") {
          if (!S.linked(r.link)) acts.unshift(TK.btn(T("Link to a project"), function() {
            TK.go("#invoices/" + encodeURIComponent(r.id) + "/edit");
          }, "btn btn-primary btn-sm"));
          acts.push(TK.btn(T("Edit"), function() {
            TK.go("#invoices/" + encodeURIComponent(r.id) + "/edit");
          }));
          acts.push(h("button", { type: "button", className: "tk-x", "aria-label": T("Delete"), text: "×", onclick: function() {
            if (!TK.confirmDelete(r.no)) return;
            S.remove(r.id).then(function() {
              rows.splice(rows.indexOf(r), 1);
              drawChips();
              draw();
            }, function(e) {
              TK.toast(e.message, "error");
            });
          } }));
        }
        var mItems = [[T("Edit"), function() {
          TK.go("#invoices/" + encodeURIComponent(r.id) + "/edit");
        }, r.src === "doc"], [T("Preview PDF"), function() {
          TK.go(open);
        }, true], [paid ? T("Back to pending") : T("Mark Paid"), function() {
          setStatus(r, !paid);
        }, true], [T("Duplicate"), function() {
          S.load(r.id).then(function(dd) {
            var c = JSON.parse(JSON.stringify(dd.iv));
            c.id = TK.uid();
            c.status = "pending";
            c.collectedAt = "";
            c.date = TK.today();
            c.no = S.nextNo(rows);
            return S.save(c, dd.link);
          }).then(function() {
            return S.all();
          }).then(function(all) {
            rows = all;
            drawChips();
            draw();
            TK.toast(T("Invoice duplicated."), "ok");
          }, function(e) {
            TK.toast(e.message, "error");
          });
        }, r.src === "doc"], [T("Delete"), function() {
          if (!TK.confirmDelete(r.no)) return;
          S.remove(r.id).then(function() {
            rows.splice(rows.indexOf(r), 1);
            drawChips();
            draw();
          }, function(e) {
            TK.toast(e.message, "error");
          });
        }, r.src === "doc", true]].filter(function(x) {
          return x[2];
        });
        var mcard = h("div", { className: "inv-mcard" }, [h("a", { className: "inv-mlink", href: open }, [h("div", { className: "inv-mr1" }, [h("span", { className: "inv-mwho" }, [h("strong", { "data-no-translate": "", text: r.client || S.linkLabel(r.link) || T("Invoice") }), h("small", { "data-no-translate": "", text: "# " + (r.no || "—") })]), h("span", { className: "inv-mamt" }, [h("strong", { "data-no-translate": "", text: fmt(r) }), h("span", { className: "tk-tag " + (paid ? "tkx-under" : "tkx-over"), text: paid ? T("Paid") : T("Pending") })])]), h("div", { className: "inv-mr2 small muted", "data-no-translate": "", text: [r.date ? T("Issued") + " " + TK.fmtDay(r.date) : "", !paid && r.due ? T("due") + " " + TK.fmtDay(r.due) : ""].filter(Boolean).join(" · ") })]), mobileMenu(mItems)]);
        listEl.appendChild(h("div", { className: "inv-row" }, [mcard, h("a", { className: "inv-main", href: open }, [h("span", { className: "inv-no" }, [h("strong", { "data-no-translate": "", text: r.no || T("Invoice") }), " ", h("span", { className: "tk-tag " + (paid ? "tkx-under" : "tkx-over"), text: paid ? T("Collected") : T("Pending") }), " ", S.linkBadge(r.link)]), h("span", { className: "small muted", "data-no-translate": "", text: [r.client, r.date ? TK.fmtDay(r.date) : "", !paid && r.due ? T("due") + " " + TK.fmtDay(r.due) : ""].filter(Boolean).join(" · ") })]), h("strong", { className: "inv-amt-r", "data-no-translate": "", text: fmt(r) }), h("div", { className: "tk-actions inv-acts" }, acts)]));
      });
    }
    q.addEventListener("input", draw);
    S.all().then(function(all) {
      rows = all;
      drawChips();
      draw();
      q.focus({ preventScroll: true });
    }, function(e) {
      TK.clear(listEl).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  }
  function openDoc(root, id, editing) {
    root.appendChild(h("p", { className: "muted", text: T("Loading…") }));
    S.load(id).then(function(d) {
      TK.clear(root);
      var iv = d.iv, back = function() {
        TK.go("#invoices");
      };
      if (editing) return composer(root, { iv, link: d.link });
      var paid = iv.status === "collected", box = h("div");
      root.appendChild(h("a", { className: "tk-back", href: "#invoices", text: "← " + T("All invoices") }));
      root.appendChild(h("div", { className: "inv-viewhead" }, [S.linkBadge(d.link), d.link && d.link.type === "tracker" ? h("a", { className: "small", href: "#expense/" + d.link.id, text: T("Open the tracker") + " →" }) : null]));
      root.appendChild(TK.barCard("Invoice", [TK.btn("🖨 " + T("Print / Save as PDF"), function() {
        TK.printNow();
      }, "btn btn-primary btn-sm"), TK.btn(T("Edit"), function() {
        TK.go("#invoices/" + encodeURIComponent(id) + "/edit");
      }), TK.shareForApproval ? TK.btn("✉ " + T("Send for client approval"), function() {
        TK.shareForApproval({ kind: "invoice", refId: id, title: (iv.no || T("Invoice")) + (iv.to && iv.to.name ? " · " + iv.to.name : ""), summary: { no: iv.no, total: TK.invoiceTotal(iv), cur: iv.cur, client: iv.to && iv.to.name, project: iv.projectName }, getHtml: function() {
          return TK.invoiceDoc(iv).outerHTML;
        } });
      }) : null, TK.btn(paid ? T("Back to pending") : "✓ " + T("Mark as collected"), function() {
        S.setPaid(id, !paid).then(function(sync) {
          TK.clear(root);
          openDoc(root, id, false);
          S.syncToast(sync);
        });
      })], [TK.invoiceDoc(iv)]));
      root.appendChild(box);
    }, function(e) {
      TK.clear(root).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  }
  function composer(root, old, job, manual) {
    TK.clear(root);
    root.appendChild(h("a", { className: "tk-back", href: "#invoices", text: "← " + T("All invoices") }));
    var prefill = null;
    if (!old && !job && !manual) {
      try {
        var raw = sessionStorage.getItem("puente_invoice_prefill");
        if (raw) {
          sessionStorage.removeItem("puente_invoice_prefill");
          prefill = JSON.parse(raw);
        }
      } catch (e) {
        prefill = null;
      }
      if (prefill && prefill.sourceTrackerId) job = { type: "tracker", id: prefill.sourceTrackerId, name: prefill.projectName || "" };
      else prefill = null;
    }
    var link = old ? old.link : job;
    manual = manual || !!(old && old.link && old.link.manual);
    if (manual) link = { type: "none", manual: true };
    if (!manual && !S.linked(link)) {
      S.pickJob(root, { onManual: old ? null : function() {
        composer(root, null, null, true);
      }, onPick: function(j) {
        composer(root, old ? { iv: old.iv, link: j } : null, j);
      } });
      return;
    }
    root.appendChild(manual ? h("div", { className: "inv-onejob is-manual" }, [h("span", { "aria-hidden": "true", text: "✎" }), h("span", {}, [h("strong", { text: T("Manual invoice") }), " · " + T("Not linked to a project. You can link it to one later from the Invoices list.")])]) : h("div", { className: "inv-onejob" }, [h("span", { "aria-hidden": "true", text: "🔒" }), h("span", {}, [T("Project") + ": ", h("strong", { "data-no-translate": "", text: link.name || "" }), " · " + T("This invoice's money counts only for this project.")])]));
    if (prefill) {
      var ban = h("div", { className: "inv-importban", role: "status" }, [h("span", { "aria-hidden": "true", text: "⇢" }), h("span", {}, [T("Imported from Expense Tracker") + ": ", h("strong", { "data-no-translate": "", text: prefill.projectName || "" })]), h("button", { type: "button", className: "inv-importx", "aria-label": T("Dismiss"), text: "✕", onclick: function() {
        ban.remove();
      } })]);
      root.appendChild(ban);
    }
    var box = h("div");
    root.appendChild(box);
    var host = Object.assign({}, S.prefs.get(), { name: link && link.name || "", client: "", address: "", invoices: old ? [old.iv] : [] });
    S.all().then(function(rows) {
      TK.invoiceEditor({ box, p: host, old: old ? old.iv : null, contract: 0, nextNo: S.nextNo(rows), prefill, list: function() {
        TK.go("#invoices");
      }, rerender: function() {
      }, on: function() {
        var iv = old ? host.invoices[0] : host.invoices[host.invoices.length - 1];
        S.prefs.set(host);
        if (link && link.type === "tracker" && link.id) iv.sourceTrackerId = link.id;
        S.save(iv, link).then(function() {
          return S.linkTracker(iv, link);
        }).then(function() {
          TK.toast(T("Invoice saved."), "ok");
          TK.go("#invoices/" + encodeURIComponent(iv.id));
        }, function(e) {
          TK.toast(e.message, "error");
        });
      } });
    });
  }
})();
