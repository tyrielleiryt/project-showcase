(function(root) {
  "use strict";
  function num(v) {
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
    return isFinite(n) ? n : 0;
  }
  function r2(n) {
    return Math.round(n * 100) / 100;
  }
  function lineAmt(mode, l) {
    if (mode === "progress") return num(l.prev) + num(l.cur) + num(l.stored);
    if (mode === "change") return num(l.approved);
    if (mode === "basis") {
      if (l.type === "tm") return num(l.qty) * num(l.rate) * (1 + num(l.markup) / 100);
      if (l.type === "unit") return num(l.actual) * num(l.rate);
      return num(l.contract) * num(l.pct) / 100;
    }
    return num(l.qty) * num(l.price);
  }
  function calc(iv) {
    var mode = iv.mode || "simple", lines = iv.lines || [], c = { mode };
    c.lineAmts = lines.map(function(l) {
      return lineAmt(mode, l);
    });
    c.sub = c.lineAmts.reduce(function(s, x) {
      return s + x;
    }, 0);
    c.retRate = num(iv.retPct);
    c.release = !!iv.retRelease;
    c.discount = num(iv.discount);
    c.deposit = num(iv.deposit);
    if (mode === "progress") {
      c.sv = lines.reduce(function(s, l) {
        return s + num(l.sv);
      }, 0);
      c.prevWork = lines.reduce(function(s, l) {
        return s + num(l.prev);
      }, 0);
      c.curWork = lines.reduce(function(s, l) {
        return s + num(l.cur);
      }, 0);
      c.stored = lines.reduce(function(s, l) {
        return s + num(l.stored);
      }, 0);
      c.completed = c.sub;
      c.ret = c.release ? 0 : c.completed * c.retRate / 100;
      c.earnedLess = c.completed - c.ret;
      c.prevCert = num(iv.prevCert);
      c.due = c.earnedLess - c.prevCert - c.discount;
    } else {
      c.gross = c.sub - c.discount;
      c.ret = c.release ? 0 : c.gross * c.retRate / 100;
      c.due = c.gross - c.ret;
    }
    if (mode === "change") {
      c.base = num(iv.baseContract);
      c.updated = c.base + c.sub;
    }
    c.vatRate = num(iv.vatRate);
    c.tax = c.due * c.vatRate / 100;
    c.net = c.due + c.tax - c.deposit;
    return c;
  }
  function total(iv) {
    return r2(calc(iv).net);
  }
  function applyPaidSync(tracker, iv, paid, opt) {
    opt = opt || {};
    var d = tracker, changed = false, action = "noop";
    if (!Array.isArray(d.invoices)) d.invoices = [];
    var syn = d.invoices.filter(function(x) {
      return x && x.syncedFromInvoiceId === iv.id;
    })[0];
    var lk = d.invoices.filter(function(x) {
      return x && x.src === "linked" && x.store === "doc" && x.invoiceId === iv.id;
    })[0];
    if (paid) {
      if (lk) {
        if (lk.status !== "collected") {
          lk.status = "collected";
          changed = true;
          action = "updated";
        }
      } else if (!syn) {
        d.invoices.push({ id: opt.uid ? opt.uid() : "p-" + iv.id, src: "manual", no: iv.no, date: opt.today || "", amount: opt.amount != null ? r2(opt.amount) : total(iv), status: "collected", note: "Invoice #" + iv.no + " — Paid", syncedFromInvoiceId: iv.id });
        changed = true;
        action = "added";
      } else if (syn.status !== "collected") {
        syn.status = "collected";
        changed = true;
        action = "updated";
      }
    } else {
      if (syn) {
        d.invoices.splice(d.invoices.indexOf(syn), 1);
        changed = true;
        action = "removed";
      }
      if (lk && lk.status === "collected") {
        lk.status = "pending";
        changed = true;
        action = action === "removed" ? action : "updated";
      }
    }
    if (!Array.isArray(d.linkedInvoiceIds)) d.linkedInvoiceIds = [];
    if (d.linkedInvoiceIds.indexOf(iv.id) === -1) {
      d.linkedInvoiceIds.push(iv.id);
      changed = true;
    }
    return { tracker: d, changed, action };
  }
  function collectedTotal(tracker) {
    return r2((tracker.invoices || []).reduce(function(n, x) {
      return x && x.status === "collected" ? n + num(x.amount) : n;
    }, 0));
  }
  function parseGuestDraft(raw, currentStore) {
    if (!raw) return null;
    var d;
    try {
      d = JSON.parse(raw);
    } catch (e) {
      return null;
    }
    if (!d || typeof d !== "object") return null;
    var hasStore = d.store && typeof d.store === "object" && Object.keys(d.store).length > 0;
    var empty = !currentStore || currentStore === "{}";
    return { store: hasStore && empty ? d.store : null, hash: typeof d.hash === "string" && /^#[\w\/.\-]*$/.test(d.hash) ? d.hash : "" };
  }
  root.TK_INVMATH = { num, r2, lineAmt, calc, total };
  root.TK_SYNC = { applyPaidSync, collectedTotal, parseGuestDraft };
})(typeof window !== "undefined" ? window : globalThis);
