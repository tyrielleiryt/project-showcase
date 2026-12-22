(function() {
  "use strict";
  var realApi = window.PV && window.PV.api;
  var guest = false, GKEY = "pv-guest-tk", GBACK = "pv-guest-back";
  function gload() {
    try {
      return JSON.parse(localStorage.getItem(GKEY) || "{}");
    } catch (e) {
      return {};
    }
  }
  function gsave(o) {
    try {
      localStorage.setItem(GKEY, JSON.stringify(o));
    } catch (e) {
    }
  }
  function guestApi(path, opt) {
    opt = opt || {};
    var m = /^\/api\/toolkit\/([\w-]+)(?:\/([^/?]+))?$/.exec(path), st = gload(), method = opt.method || "GET";
    if (!m) return Promise.reject({ status: 401, message: "Sign up free to use this feature." });
    var kind = m[1], id = m[2] && decodeURIComponent(m[2]), bucket = st[kind] = st[kind] || {};
    if (method === "PUT") {
      if (kind === "invoice" && !bucket[id] && Object.keys(bucket).length >= 3) return Promise.reject({ status: 402, message: "You can save up to 3 invoices for free. Sign up free to keep them in your account, or upgrade for more." });
      var at = (/* @__PURE__ */ new Date()).toISOString();
      bucket[id] = { id, title: opt.body.title, data: opt.body.data, updatedAt: at };
      gsave(st);
      return Promise.resolve({ ok: true, id, updatedAt: at });
    }
    if (method === "DELETE") {
      delete bucket[id];
      gsave(st);
      return Promise.resolve({ ok: true });
    }
    if (kind === "ea") return Promise.resolve({ doc: bucket.ea || null });
    if (!id) return Promise.resolve({ docs: Object.keys(bucket).map(function(k) {
      return bucket[k];
    }) });
    return bucket[id] ? Promise.resolve({ doc: bucket[id] }) : Promise.reject({ status: 404, message: "Not found" });
  }
  function api(path, opt) {
    return guest ? guestApi(path, opt) : realApi(path, opt);
  }
  function guestOk(hash) {
    var p = (hash || "").replace(/^#/, "").split("/"), n = p[0];
    return n === "career" || n === "invoices" || n === "invoice" || n === "expenses" || n === "expense" || n === "estimates" || n === "estimate" || n === "scheduler";
  }
  function invFree() {
    return /^#invoices\/quick/.test(location.hash);
  }
  var GATE_RE = /export|download|print|pdf|csv|share|client approval/i;
  function keepDraft() {
    try {
      localStorage.setItem(GBACK, location.hash);
    } catch (x) {
    }
    try {
      sessionStorage.setItem("puente_guest_draft", JSON.stringify({ hash: location.hash, at: Date.now(), store: gload() }));
    } catch (x) {
    }
    return flush().catch(function() {
    }).then(function() {
      try {
        sessionStorage.setItem("puente_guest_draft", JSON.stringify({ hash: location.hash, at: Date.now(), store: gload() }));
      } catch (x) {
      }
    });
  }
  function restoreDraft() {
    var raw, cur;
    try {
      raw = sessionStorage.getItem("puente_guest_draft");
      sessionStorage.removeItem("puente_guest_draft");
      cur = localStorage.getItem(GKEY);
    } catch (e) {
      return;
    }
    var r = window.TK_SYNC && window.TK_SYNC.parseGuestDraft(raw, cur);
    if (!r) return;
    try {
      if (r.store) localStorage.setItem(GKEY, JSON.stringify(r.store));
      if (r.hash) localStorage.setItem(GBACK, r.hash);
    } catch (e) {
    }
  }
  function showGuestGate(msg) {
    if (document.querySelector(".tk-gate-ov")) return;
    msg = msg && typeof msg === "object" && !msg.type ? msg : null;
    var close = function() {
      ov.remove();
      document.removeEventListener("keydown", key);
    };
    var key = function(e) {
      if (e.key === "Escape") close();
    };
    var go2 = function(url) {
      return function(e) {
        e.preventDefault();
        keepDraft().then(function() {
          location.href = url;
        });
      };
    };
    var signup = "signup.html?as=specialist&next=toolkit.html", login = "login.html?next=toolkit.html";
    var ov = h("div", { className: "tk-gate-ov", role: "dialog", "aria-modal": "true", "aria-labelledby": "tk-gate-h" }, [h("div", { className: "tk-gate-card" }, [h("h2", { id: "tk-gate-h", text: T(msg && msg.title || "Save your work & download client-ready PDFs") }), h("p", { className: "tk-gate-sub", text: T(msg && msg.sub || "Create a free Puente VA account in seconds. Your current draft will be saved automatically when you sign in.") }), h("ul", { className: "tk-gate-list" }, (msg && msg.list || ["✓ Unlimited cloud-saved Expense Trackers & Invoices", "✓ Client-ready PDF reports with signature lines", "✓ Free bilingual Construction & EA toolkit"]).map(function(x) {
      return h("li", { text: T(x) });
    })), h("a", { className: "btn btn-primary tk-gate-cta", href: signup, onclick: go2(signup), text: T("Create Free Account →") }), h("a", { className: "tk-gate-login", href: login, onclick: go2(login), text: T("Already have an account? Log in") }), h("button", { type: "button", className: "tk-gate-skip", text: T("Continue testing in Guest Mode"), onclick: close })])]);
    ov.addEventListener("click", function(e) {
      if (e.target === ov) close();
    });
    document.body.appendChild(ov);
    document.addEventListener("keydown", key);
    var first = ov.querySelector(".tk-gate-cta");
    if (first) first.focus();
  }
  function guestGate() {
    document.addEventListener("click", function(e) {
      if (!guest || invFree()) return;
      var b = e.target.closest && e.target.closest("button, a, [role=tab]");
      if (!b || b.closest(".tk-gate-ov") || !(viewEl && viewEl.contains(b) || b.closest(".xr-overlay")) || !GATE_RE.test((b.textContent || "") + " " + (b.getAttribute("aria-label") || "") + " " + (b.getAttribute("title") || ""))) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      showGuestGate();
    }, true);
  }
  function adoptGuest() {
    var st = gload(), jobs = [];
    Object.keys(st).forEach(function(kind) {
      Object.keys(st[kind]).forEach(function(id) {
        var d = st[kind][id];
        var put = function() {
          return realApi("/api/toolkit/" + kind + "/" + encodeURIComponent(id), { method: "PUT", body: { title: d.title, data: d.data } });
        };
        jobs.push(kind === "ea" ? realApi("/api/toolkit/ea").then(function(r) {
          return r && r.doc ? null : put();
        }) : put());
      });
    });
    return Promise.all(jobs).then(function() {
      var back = "";
      try {
        back = localStorage.getItem(GBACK) || "";
        localStorage.removeItem(GKEY);
        localStorage.removeItem(GBACK);
      } catch (e) {
      }
      if (back && location.hash !== back) location.hash = back;
    }, function() {
    });
  }
  var T = function(s) {
    return window.PVLang ? window.PVLang.t(s) : s;
  };
  function h(tag, attrs, children) {
    var node = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function(k) {
      var v = attrs[k];
      if (v === null || v === void 0 || v === false) return;
      if (k === "text") node.textContent = v;
      else if (k === "className") node.className = v;
      else if (k === "user") {
        if (v) node.setAttribute("data-no-translate", "");
      } else if (k.indexOf("on") === 0 && typeof v === "function") node.addEventListener(k.slice(2), v);
      else if (k === "value") node.value = v;
      else if (k === "checked") node.checked = !!v;
      else node.setAttribute(k, v === true ? "" : v);
    });
    (children || []).forEach(function(c) {
      if (c === null || c === void 0 || c === false) return;
      node.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    });
    return node;
  }
  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
    return node;
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function num(v) {
    var n = parseFloat(String(v).replace(/[^0-9.\-]/g, ""));
    return isFinite(n) ? n : 0;
  }
  function money(n, cents) {
    n = Number(n) || 0;
    return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: cents === false ? 0 : 2, maximumFractionDigits: cents === false ? 0 : 2 });
  }
  function short(n) {
    n = Number(n) || 0;
    if (Math.abs(n) >= 1e6) return "$" + (n / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
    if (Math.abs(n) >= 1e4) return "$" + Math.round(n / 1e3) + "K";
    return money(n, false);
  }
  function fixed(n, d) {
    n = Number(n) || 0;
    return n.toLocaleString("en-US", { maximumFractionDigits: d === void 0 ? 2 : d });
  }
  function today() {
    var d = /* @__PURE__ */ new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function daysFrom(iso) {
    if (!iso) return null;
    var d = /* @__PURE__ */ new Date(iso + "T00:00:00");
    return Math.round((d - /* @__PURE__ */ new Date(today() + "T00:00:00")) / 864e5);
  }
  function fmtDay(iso) {
    if (!iso) return "";
    var d = /* @__PURE__ */ new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString(window.PVLang && PVLang.lang === "es" ? "es" : "en-US", { month: "short", day: "numeric", year: d.getFullYear() === (/* @__PURE__ */ new Date()).getFullYear() ? void 0 : "numeric" });
  }
  function toast(msg, kind) {
    var box = document.querySelector("[data-toast]");
    if (!box || !msg) return;
    box.textContent = T(msg);
    box.className = "toast" + (kind ? " toast-" + kind : "");
    box.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(function() {
      box.hidden = true;
    }, 5e3);
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || "text/csv;charset=utf-8" });
    var a = h("a", { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function() {
      URL.revokeObjectURL(a.href);
    }, 2e3);
  }
  function csv(rows) {
    return rows.map(function(r) {
      return r.map(function(c) {
        var s = String(c === null || c === void 0 ? "" : c);
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    }).join("\n");
  }
  function copyText(text) {
    var done = function() {
      toast("Copied.", "ok");
    };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(done, fallback);
    fallback();
    function fallback() {
      var ta = h("textarea", { value: text, style: "position:fixed;left:-9999px" });
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } catch (e) {
        toast("Couldn't copy. Select the text and copy it yourself.", "error");
      }
      ta.remove();
    }
  }
  function field(label, value, onInput, o) {
    o = o || {};
    var input;
    if (o.options) {
      input = h("select", {}, o.options.map(function(opt) {
        var v = Array.isArray(opt) ? opt[0] : opt, t = Array.isArray(opt) ? opt[1] : opt;
        return h("option", { value: v, selected: String(v) === String(value) ? "selected" : null, text: t });
      }));
      input.addEventListener("change", function() {
        onInput(input.value, input);
      });
    } else if (o.rows) {
      input = h("textarea", { rows: o.rows, placeholder: o.placeholder || null });
      input.value = value || "";
      input.addEventListener("input", function() {
        onInput(input.value, input);
      });
    } else {
      input = h("input", { type: o.type || "text", step: o.step || null, min: o.min !== void 0 ? o.min : null, placeholder: o.placeholder || null, inputmode: o.type === "number" ? "decimal" : null });
      input.value = value === void 0 || value === null ? "" : value;
      input.addEventListener("input", function() {
        onInput(o.type === "number" ? num(input.value) : input.value, input);
      });
    }
    return h("label", { className: "tk-field" + (o.wide ? " tk-field-wide" : "") + (o.cls ? " " + o.cls : "") }, [h("span", { className: "tk-label", text: label }), input, o.hint ? h("span", { className: "tk-hint", text: o.hint }) : null]);
  }
  function cell(value, onInput, o) {
    o = o || {};
    var input;
    if (o.options) {
      input = h("select", { "aria-label": o.label || null }, o.options.map(function(opt) {
        var v = Array.isArray(opt) ? opt[0] : opt, t = Array.isArray(opt) ? opt[1] : opt;
        return h("option", { value: v, selected: String(v) === String(value) ? "selected" : null, text: t });
      }));
      input.addEventListener("change", function() {
        onInput(input.value, input);
      });
    } else {
      input = h("input", { type: o.type || "text", step: o.step || null, "aria-label": o.label || null, placeholder: o.placeholder || null, inputmode: o.type === "number" ? "decimal" : null, className: o.type === "number" ? "tk-num" : null });
      input.value = value === void 0 || value === null ? "" : value;
      input.addEventListener(o.type === "date" ? "change" : "input", function() {
        onInput(o.type === "number" ? num(input.value) : input.value, input);
      });
    }
    return input;
  }
  function btn(text, onClick, cls) {
    return h("button", { type: "button", className: cls || "btn btn-secondary btn-sm", text, onclick: onClick });
  }
  function stat(label, value, sub, cls) {
    return h("div", { className: "tk-stat" + (cls ? " " + cls : "") }, [h("span", { className: "tk-stat-label", text: label }), h("strong", { className: "tk-stat-value", text: value }), sub ? h("span", { className: "tk-stat-sub", text: sub }) : null]);
  }
  function card(title, children, cls) {
    return h("section", { className: "tk-card" + (cls ? " " + cls : "") }, [title ? h("h3", { className: "tk-card-title", text: title }) : null].concat(children || []));
  }
  function mergeDoc(base, mine, theirs) {
    var J = JSON.stringify, isObj = function(v) {
      return v && typeof v === "object" && !Array.isArray(v);
    };
    var byId = function(l) {
      var o = {};
      (l || []).forEach(function(x) {
        if (x && x.id) o[x.id] = x;
      });
      return o;
    };
    var idList = function(l) {
      return Array.isArray(l) && l.length > 0 && l.every(function(x) {
        return x && typeof x === "object" && x.id;
      });
    };
    base = isObj(base) ? base : {};
    theirs = isObj(theirs) ? theirs : {};
    var out = JSON.parse(J(theirs));
    Object.keys(mine || {}).forEach(function(k) {
      var b = base[k], m = mine[k], t = theirs[k];
      if (J(m) === J(b)) return;
      if (isObj(m) && isObj(t)) {
        out[k] = mergeDoc(b, m, t);
        return;
      }
      if ((idList(m) || idList(t)) && Array.isArray(m) && Array.isArray(t)) {
        var B = byId(b), M = byId(m), Th = byId(t), list2 = [];
        t.forEach(function(x) {
          if (!x || !x.id) return;
          if (M[x.id]) list2.push(J(M[x.id]) !== J(B[x.id]) ? M[x.id] : x);
          else if (!B[x.id] || J(x) !== J(B[x.id])) list2.push(x);
        });
        m.forEach(function(x) {
          if (x && x.id && !Th[x.id] && !B[x.id]) list2.push(x);
        });
        out[k] = list2;
        return;
      }
      out[k] = m;
    });
    return out;
  }
  function collab(kind, id, doc, data) {
    shared(kind, id, doc.updatedAt, JSON.parse(JSON.stringify(data)), { merge: mergeDoc, onMerged: function(merged) {
      Object.keys(data).forEach(function(k) {
        delete data[k];
      });
      Object.assign(data, merged);
      toast(T("A teammate saved at the same time. Both changes were kept."), "ok");
      go(location.hash);
    } });
    var s = doc.share || { role: "owner", members: 0 };
    return { role: s.role, readOnly: s.role === "view", share: s };
  }
  function sharePanel(kind, id, title, share) {
    var panel = h("div", { className: "tk-share-panel", hidden: true });
    var isOwner = share.role === "owner";
    var shareBtn = h("button", { type: "button", className: "btn btn-secondary btn-sm tk-share-btn", onclick: function() {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) draw();
    } }, [h("span", { "aria-hidden": "true", text: "👥 " }), isOwner ? T("Share") + (share.members ? " · " + share.members : "") : T("Shared with you")]);
    function draw() {
      clear(panel).appendChild(h("p", { className: "muted small", text: T("Loading…") }));
      api("/api/toolkit/shares/" + kind + "/" + encodeURIComponent(id)).then(function(r) {
        clear(panel);
        var close = h("button", { type: "button", className: "tk-x", "aria-label": T("Close"), text: "×", onclick: function() {
          panel.hidden = true;
        } });
        panel.appendChild(h("div", { className: "tk-share-head" }, [h("strong", { text: isOwner ? T("Share with teammates") : T("Shared with you") }), close]));
        if (!isOwner) {
          panel.appendChild(h("p", { className: "small" }, [T("Owner:") + " ", h("strong", { "data-no-translate": "", text: r.owner.name }), " · " + T(r.role === "edit" ? "you can edit" : "you can view")]));
          var me2 = r.members.filter(function(x) {
            return x.you;
          })[0];
          if (me2) panel.appendChild(btnEl("Leave this " + (kind === "project" ? "project" : "estimate"), function() {
            if (!window.confirm(T("Leave it? You'll lose access until the owner shares it with you again."))) return;
            api("/api/toolkit/shares/" + kind + "/" + encodeURIComponent(id) + "/" + me2.id, { method: "DELETE" }).then(function() {
              go(kind === "project" ? "#projects" : "#estimates");
            }, function(e) {
              toast(e.message, "error");
            });
          }, "btn-link btn-link-danger"));
          return;
        }
        var plan = r.plan || {};
        var list2 = h("div", { className: "tk-share-list" });
        if (!r.members.length) list2.appendChild(h("p", { className: "small muted", text: T("Nobody else can open this yet.") }));
        r.members.forEach(function(mb) {
          var sel = cell(mb.role, function(v) {
            api("/api/toolkit/shares/" + kind + "/" + encodeURIComponent(id) + "/" + mb.id, { method: "PATCH", body: { role: v } }).then(function() {
              toast(T("Saved."), "ok");
            }, function(e) {
              toast(e.message, "error");
            });
          }, { label: "Access", options: [["edit", T("Can edit")], ["view", T("Can view")]] });
          var jr = cell(mb.jobRole || "", function(v) {
            api("/api/toolkit/shares/" + kind + "/" + encodeURIComponent(id) + "/" + mb.id, { method: "PATCH", body: { jobRole: v || null } }).then(function() {
              toast(T("Saved."), "ok");
            }, function(e) {
              toast(e.message, "error");
            });
          }, { label: "Role on this job", options: [["", T("No job role")], ["estimator", T("Estimator")], ["pm", T("Project manager (PM)")]] });
          list2.appendChild(h("div", { className: "tk-share-row" }, [h("span", { className: "tk-share-who" }, [h("strong", { "data-no-translate": "", text: mb.name }), mb.email && mb.email !== mb.name ? h("small", { "data-no-translate": "", text: mb.email }) : null]), sel, jr, h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), title: T("Remove"), text: "×", onclick: function() {
            api("/api/toolkit/shares/" + kind + "/" + encodeURIComponent(id) + "/" + mb.id, { method: "DELETE" }).then(draw, function(e) {
              toast(e.message, "error");
            });
          } })]));
        });
        panel.appendChild(list2);
        if (!plan.active) {
          panel.appendChild(h("p", { className: "small", text: T("The construction tools stay free. Sharing projects and estimates with teammates comes with Specialist Pro and Premium; teammates you invite don't pay.") }));
          panel.appendChild(planCard(plan, draw));
          return;
        }
        var email = h("input", { type: "email", placeholder: T("Teammate's email"), "aria-label": T("Teammate's email"), className: "tk-filter", autocomplete: "off" });
        var role2 = cell("edit", function() {
        }, { label: "Access", options: [["edit", T("Can edit")], ["view", T("Can view")]] });
        var jobRole = cell("", function() {
        }, { label: "Role on this job", options: [["", T("No job role")], ["estimator", T("Estimator")], ["pm", T("Project manager (PM)")]] });
        var invite = btnEl("Invite", function() {
          if (!email.value.trim()) {
            email.focus();
            return;
          }
          invite.disabled = true;
          flush().then(function() {
            return api("/api/toolkit/shares/" + kind + "/" + encodeURIComponent(id), { method: "POST", body: { email: email.value.trim(), role: role2.value, jobRole: jobRole.value || null } });
          }).then(function() {
            toast(T("Shared. They'll get a notification."), "ok");
            if (cache[kind + "/" + id] && cache[kind + "/" + id].share) cache[kind + "/" + id].share.members = (cache[kind + "/" + id].share.members || 0) + 1;
            draw();
          }, function(e) {
            invite.disabled = false;
            toast(e.message, "error");
          });
        }, "btn btn-primary btn-sm");
        email.addEventListener("keydown", function(e) {
          if (e.key === "Enter") invite.click();
        });
        panel.appendChild(h("div", { className: "tk-share-add" }, [email, role2, jobRole, invite]));
        if (plan.reason === "paid" || plan.reason === "trial" && plan.canPay) {
          var left = plan.until ? Math.ceil((Date.parse(plan.until) - Date.now()) / 864e5) : 0;
          panel.appendChild(h("div", { className: "tk-share-plan" }, [h("span", { className: "small", text: (plan.reason === "paid" ? T("Specialist Pro paid until") : T("Free week until")) + " " + String(plan.until || "").slice(0, 10) + "." }), plan.canPay && left <= 14 ? planCard(plan, draw, true) : null]));
        }
        panel.appendChild(h("p", { className: "small muted", text: (plan.reason === "launch" ? T("Specialist Pro is free for everyone until") + " " + plan.until + ". " : plan.reason === "free" ? T("Specialist Pro is free for now.") + " " : "") + T("Teammates need a specialist account on Puente VA with that email. Editors can change everything except deleting; viewers can only look. You can share each item with up to") + " " + plan.maxMembers + " " + T("teammates.") }));
      }, function(e) {
        clear(panel).appendChild(h("p", { className: "tk-late-text small", text: e.message }));
      });
    }
    function btnEl(label, fn, cls) {
      return btn(label, fn, cls);
    }
    return { button: shareBtn, panel };
  }
  var TIER_SVG = { free: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-9"/><path d="M12 13c0-4 3-6.5 8-6.5 0 4.2-3 6.5-8 6.5z"/><path d="M12 16c0-3.2-2.4-5-6.5-5 0 3.4 2.4 5 6.5 5z"/></svg>', pro: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5c3 2 4.6 5 4.6 8.5l-1.6 3.2H9L7.4 11C7.4 7.500 9 4.500 12 2.500z"/><circle cx="12" cy="9" r="1.5"/><path d="M9 14.200l-2.500 2.300 2.800.300M15 14.200l2.500 2.300-2.800.300M12 17.500v3.500"/></svg>', premium: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.500 18.500l-1-10.500 5.200 4.300L12 5l4.300 7.300L21.500 8l-1 10.500z"/><path d="M5 21.500h14"/></svg>' };
  function tierIcon(k) {
    var s = document.createElement("span");
    s.className = "tk-tier-ic is-" + k;
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = TIER_SVG[k] || "";
    return s;
  }
  function planCard(plan, onChange, compact) {
    var money2 = function(c) {
      return "US$" + ((c || 0) / 100).toFixed(2);
    };
    var L = plan.limits || { free: 1, pro: 3, premium: 10 }, P = plan.prices || {};
    var tierName = { free: T("Free"), pro: T("Specialist Pro"), premium: T("Specialist Premium") };
    function pay(tier, months) {
      return function(e) {
        e.target.disabled = true;
        api("/api/toolkit/spec-plan/checkout", { method: "POST", body: { months, tier } }).then(function(r) {
          (window.top || window).location.href = r.checkoutUrl;
        }, function(err) {
          e.target.disabled = false;
          toast(err.message, "error");
        });
      };
    }
    var status = plan.reason === "launch" ? T("Everything is free for everyone until") + " " + plan.until + "." : plan.reason === "free" ? T("Everything is free for now.") : plan.reason === "trial" ? T("Free week of Premium until") + " " + String(plan.until || "").slice(0, 10) + "." : plan.reason === "paid" ? tierName[plan.tier] + " " + T("paid until") + " " + String(plan.until || "").slice(0, 10) + "." : plan.reason === "admin" ? tierName[plan.tier] + " " + T("(set by Puente VA).") : T("You're on the free plan.");
    var tiers = [["free", L.free + " " + (L.free === 1 ? "executive client" : "executive clients"), null], ["pro", "Up to " + L.pro + " executive clients · teammate sharing", P.pro], ["premium", "Up to " + L.premium + " executive clients · teammate sharing", P.premium]];
    var rows = tiers.map(function(t) {
      var on = plan.tier === t[0], pr = t[2];
      var buy = pr && plan.canPay && !(plan.reason === "paid" && plan.tier === "premium" && t[0] === "pro") ? h("div", { className: "tk-plan-buy" }, [btn(T("1 month") + " · " + money2(pr.monthTotal), pay(t[0], 1), on || t[0] === "premium" ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"), pr.year ? btn(T("12 months") + " · " + money2(pr.yearTotal), pay(t[0], 12), "btn btn-secondary btn-sm") : null]) : null;
      return h("div", { className: "tk-plan-tier" + (on ? " is-on" : "") }, [h("div", { className: "tk-plan-top" }, [tierIcon(t[0]), h("strong", { text: tierName[t[0]] }), on ? h("span", { className: "tk-tag", text: T("Your plan") }) : null, h("span", { className: "tk-plan-price", text: pr ? money2(pr.month) + " /month" + (plan.taxPct ? " + " + plan.taxPct + "% tax" : "") : T("Free") })]), h("span", { className: "small muted", text: t[1] }), h("span", { className: "small muted", text: { free: "Mail: free first.last@ address", pro: "Mail: + a short address, no footer, mail kept, scheduled send, AI replies", premium: "Mail: + 3 extra addresses and sorting rules" }[t[0]] }), buy]);
    });
    return h("div", { className: "tk-plan-card" + (compact ? " is-compact" : "") }, [h("p", { className: "small", style: "margin:0 0 8px" }, [h("strong", { text: status })]), compact ? null : h("div", { className: "tk-plan-tiers" }, rows), compact ? h("div", { className: "tk-plan-tiers" }, rows.filter(function(r, i) {
      return tiers[i][0] === plan.tier;
    })) : null, plan.trialAvailable && !plan.active ? btn(T("Start my free week of Premium"), function() {
      api("/api/toolkit/spec-plan/trial", { method: "POST", body: {} }).then(function() {
        toast(T("Premium is on for 7 days."), "ok");
        if (onChange) onChange();
      }, function(e) {
        toast(e.message, "error");
      });
    }, "btn btn-primary btn-sm") : null, !plan.canPay && !plan.active && !plan.trialAvailable ? h("p", { className: "small", text: T("Online payment isn't open yet. Message us from Help.") }) : null, plan.canPay ? h("p", { className: "small muted", style: "margin:6px 0 0", text: T("Paid with PayPal or a card through PayPal. Prepaid: it doesn't renew by itself; we remind you before it ends. Upgrading turns unused Pro days into Premium days.") }) : null]);
  }
  function readOnlyBanner(share) {
    return h("p", { className: "tk-ro-banner" }, [h("strong", { text: "👁 " + T("View only") }), " · " + T("Shared by") + " ", h("span", { "data-no-translate": "", text: share.owner || "" }), ". " + T("Ask them for edit access to make changes.")]);
  }
  function about(text, label) {
    var open = false;
    try {
      open = localStorage.getItem("pv-tk-about") === "1";
    } catch (e) {
      open = false;
    }
    var det = h("details", { className: "tk-about", open: open ? "open" : null }, [h("summary", { text: T(label || "How this works") }), h("p", { text: T(text) })]);
    det.addEventListener("toggle", function() {
      try {
        localStorage.setItem("pv-tk-about", det.open ? "1" : "0");
      } catch (e) {
      }
    });
    return det;
  }
  function filterBox(placeholder, onQuery) {
    var i = h("input", { type: "search", className: "tk-filter", placeholder: T(placeholder), "aria-label": T(placeholder) });
    i.addEventListener("input", function() {
      onQuery(i.value.trim().toLowerCase());
    });
    return i;
  }
  function barCard(title, actions, children) {
    return h("section", { className: "tk-card" }, [h("div", { className: "tk-card-bar" }, [title ? h("h3", { className: "tk-card-title", text: T(title) }) : h("span", { className: "tk-card-title" }), h("div", { className: "tk-card-actions" }, (actions || []).filter(Boolean))])].concat((children || []).filter(Boolean)));
  }
  function inlineRename(el, current2, commit) {
    var parent = el.parentNode;
    if (!parent) return;
    var input = h("input", { type: "text", className: "tk-rename-in", value: current2 || "", "aria-label": T("Name"), maxlength: "120" }), done = false;
    parent.replaceChild(input, el);
    input.focus();
    input.select();
    function finish(ok) {
      if (done) return;
      done = true;
      var v = input.value.trim();
      if (ok && v && v !== current2) commit(v);
      if (input.parentNode) parent.replaceChild(el, input);
    }
    input.addEventListener("keydown", function(e) {
      if (e.key === "Enter") {
        e.preventDefault();
        finish(true);
      } else if (e.key === "Escape") finish(false);
    });
    input.addEventListener("blur", function() {
      finish(true);
    });
  }
  function renameBtn(titleEl, getName, setName) {
    return h("button", { type: "button", className: "tk-rename-btn", title: T("Rename"), "aria-label": T("Rename"), text: "✎ " + T("Rename"), onclick: function(e) {
      e.preventDefault();
      e.stopPropagation();
      inlineRename(titleEl, getName(), setName);
    } });
  }
  function renameDoc(kind, id, name) {
    return load(kind, id).then(function(r) {
      var d = r.doc.data;
      if (kind === "estimate") d.project.name = name;
      else d.name = name;
      save(kind, id, name, d);
      return flush();
    });
  }
  function confirmDelete(what) {
    return window.confirm(T("Delete") + " " + what + "? " + T("This can't be undone."));
  }
  var saveEl = null;
  var pending = {};
  var timer = null, saving = false;
  function setSaveText(text, bad) {
    if (!saveEl) return;
    saveEl.textContent = T(text);
    saveEl.classList.toggle("tk-save-bad", !!bad);
  }
  var cache = {};
  var bases = {};
  var mergers = {};
  function setBase(key, at, data) {
    bases[key] = { at, json: JSON.stringify(data) };
  }
  function save(kind, id, title, data) {
    cache[kind + "/" + id] = Object.assign({}, cache[kind + "/" + id] || {}, { id, title, data });
    pending[kind + "/" + id] = { kind, id, title, data };
    setSaveText("Saving…");
    clearTimeout(timer);
    timer = setTimeout(flush, 1500);
  }
  var inflight = Promise.resolve();
  function flush() {
    if (saving) return inflight.then(flush);
    var keys = Object.keys(pending);
    if (!keys.length) return Promise.resolve();
    saving = true;
    clearTimeout(timer);
    var jobs = keys.map(function(k) {
      var p = pending[k];
      delete pending[k];
      var sent = JSON.stringify(p.data);
      function put() {
        return api("/api/toolkit/" + p.kind + "/" + encodeURIComponent(p.id), { method: "PUT", body: { title: p.title, data: p.data, base: bases[k] ? bases[k].at : void 0 } }).then(function(res) {
          setBase(k, res.updatedAt, JSON.parse(sent));
          return res;
        });
      }
      return put().catch(function(err) {
        if (err.status === 409 && err.data && err.data.doc && mergers[p.kind] && !pending[k]) {
          var theirs = err.data.doc, base = bases[k] ? JSON.parse(bases[k].json) : {};
          var merged = mergers[p.kind].merge(base, p.data, theirs.data);
          setBase(k, theirs.updatedAt, theirs.data);
          p.data = merged;
          sent = JSON.stringify(merged);
          cache[k] = { id: p.id, title: p.title, data: merged };
          if (mergers[p.kind].onMerged) mergers[p.kind].onMerged(merged);
          return put();
        }
        throw err;
      }).catch(function(err) {
        if (!pending[k]) pending[k] = p;
        throw err;
      });
    });
    inflight = Promise.all(jobs).then(function() {
      saving = false;
      setSaveText(Object.keys(pending).length ? "Saving…" : "All changes saved");
    }, function(err) {
      saving = false;
      setSaveText(err && err.status === 401 ? "Signed out. Log in again to save." : err && err.message || "Couldn't save. Check your connection.", true);
      clearTimeout(timer);
      timer = setTimeout(flush, 8e3);
    });
    return inflight;
  }
  window.addEventListener("beforeunload", function(e) {
    if (Object.keys(pending).length || saving) {
      flush();
      e.preventDefault();
      e.returnValue = "";
    }
  });
  function list(kind) {
    return flush().catch(function() {
    }).then(function() {
      return api("/api/toolkit/" + kind);
    });
  }
  function load(kind, id) {
    var key = kind + "/" + id, c = cache[key];
    var stale = c && c.share && (c.share.role !== "owner" || c.share.members) && Date.now() - (c._at || 0) > 2e4 && !pending[key] && !saving;
    if (c && !stale) return Promise.resolve({ doc: c });
    return api("/api/toolkit/" + kind + "/" + encodeURIComponent(id)).then(function(res) {
      res.doc._at = Date.now();
      cache[key] = res.doc;
      return res;
    });
  }
  function shared(kind, id, at, data, merger) {
    setBase(kind + "/" + id, at, data);
    if (merger) mergers[kind] = merger;
  }
  function hasUnsaved() {
    return Object.keys(pending).length > 0 || saving;
  }
  function remove(kind, id) {
    delete pending[kind + "/" + id];
    delete cache[kind + "/" + id];
    return api("/api/toolkit/" + kind + "/" + encodeURIComponent(id), { method: "DELETE" });
  }
  var me = null, profilePromise = null;
  function profile() {
    if (!profilePromise) profilePromise = api("/api/worker/profile").catch(function() {
      return { status: "none" };
    });
    return profilePromise;
  }
  var views = {};
  var viewEl = null;
  var current = null;
  function route() {
    var parts = (location.hash || "#home").slice(1).split("/").map(decodeURIComponent);
    var name = parts[0] || "home";
    if (guest && !guestOk(location.hash)) {
      location.replace("#career/resume");
      return;
    }
    if (name === "invoice") name = "invoices";
    var map = { estimate: "estimates", project: "projects", expense: "expenses" };
    var tab = map[name] || name;
    if (name === "hr") tab = "hr-" + (parts[1] || "pipeline");
    if (!views[name] || !allowed(name)) {
      name = "home";
      tab = "home";
    }
    var CON = { estimates: 1, expenses: 1, projects: 1, invoices: 1, database: 1 };
    var inCon = !!CON[tab];
    if (name === "invoices" && parts[1] === "quick") {
      inCon = false;
      tab = "invgen";
    }
    if (inCon || name === "construction") tab = "construction";
    if (name === "career" && parts[1] === "resume") tab = "resume";
    if (name === "career" && parts[1] === "cover") tab = "cover";
    var isEa = name === "ea", isHr = name === "hr";
    if (isEa || name === "eatools") tab = "eatools";
    if (isHr || name === "hrhub") tab = "hrhub";
    var crumb = document.querySelector("[data-tk-crumb]");
    if (crumb) {
      crumb.hidden = guest || !(inCon || isHr);
      crumb.setAttribute("href", isHr ? "#hrhub" : isEa ? "#eatools" : "#construction");
      crumb.textContent = "← " + T(isHr ? "HR & Recruiting Desk" : isEa ? "Executive Assistant Tools" : "Construction VA Tools");
    }
    document.querySelectorAll("[data-tk-tab]").forEach(function(a) {
      if (a.getAttribute("data-tk-tab") === tab) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    flush();
    if (current && current.leave) current.leave();
    current = { name };
    clear(viewEl);
    window.scrollTo(0, 0);
    views[name](viewEl, parts.slice(1), current);
    if (guest && name === "career" && (parts[1] || "overview") === "overview") {
      setTimeout(function() {
        showGuestGate({ title: "Sign up to see your job-search analytics", sub: "Your Overview shows how your applications are doing: active applications, response rate, interviews and offers. It needs a free account to track them for you.", list: ["✓ Response rate and weekly application stats", "✓ Every application tracked from saved to hired", "✓ Your resume, tracker and practice saved across devices"] });
      }, 250);
    }
  }
  var CLIENT_VIEWS = ["home", "hr", "hrhub"];
  function role() {
    return me && me.user.role;
  }
  function allowed(name) {
    if (role() === "admin") return true;
    if (role() === "employer") return CLIENT_VIEWS.indexOf(name) !== -1;
    return name !== "hr";
  }
  function go(hash) {
    if (location.hash === hash) route();
    else location.hash = hash;
  }
  views.home = function(root) {
    if (role() === "employer") {
      location.replace("dashboard.html");
      return;
    }
    var first = (me.user.full_name || "").split(" ")[0];
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title" }, [T("Welcome") + (first ? ", " : ""), first ? h("span", { user: true, text: first }) : null]), h("p", { className: "tk-sub", text: "Free toolkits to practise and work as a remote specialist. Everything saves to your Puente VA account." })])]));
    function tileGrid(tiles) {
      var grid = h("div", { className: "tk-tiles" });
      tiles.forEach(function(t) {
        grid.appendChild(h("a", { className: "tk-tile tk-tile-" + t[4], href: t[0] }, [h("img", { className: "tk-tile-img", src: window.PVBASE + "img/tk/" + t[4] + ".svg", alt: "", width: "400", height: "300", loading: "lazy" }), h("span", { className: "tk-tile-body" }, [h("strong", { text: t[2] }), h("span", { className: "tk-tile-text", text: t[3] }), h("span", { className: "tk-tile-count", "data-count": t[4] })])]));
      });
      return grid;
    }
    function kit(title, sub, body, cls) {
      return h("section", { className: "tk-kit" + (cls ? " " + cls : "") }, [h("div", { className: "tk-kit-head" }, [h("h2", { text: title }), h("p", { className: "small muted", text: sub })]), body]);
    }
    root.appendChild(kit("Construction VA Tools", "For estimating assistants, project coordinators and construction office VAs.", tileGrid([["#construction", "▤", "Construction VA Tools", "Estimating, Expense Tracker, Projects, Invoices and Database, all in one place.", "est"]])));
    root.appendChild(kit("Executive Assistant Tools", "For executive, personal and operations assistants.", tileGrid([["#ea", "☀", "Executive Assistant Tools", "Today, Planner, Inbox and Travel & Expenses for every executive you support, in English and Spanish.", "eab"]])));
    root.appendChild(kit("Resume/CV Generator", "Build an ATS-friendly resume or CV and save it as a PDF.", tileGrid([["#career/resume", "▤", "Resume/CV Generator", "10 templates, a live A4 preview and print-to-PDF. Pro adds layout controls and an AI Bullet Enhancer.", "car"]])));
    root.appendChild(kit("For everyone", "Useful whatever kind of specialist you are.", tileGrid([["#career", "★", "Career", "Track applications, build your resume, practise interviews and check your job readiness.", "car"]])));
    list("estimate").then(function(r) {
      setCount("est", r.docs.length, "estimate", "estimates");
    }).catch(function() {
    });
    list("tracker").then(function(r) {
      setCount("exp", r.docs.length, "tracker", "trackers");
    }).catch(function() {
    });
    list("project").then(function(r) {
      setCount("prj", r.docs.length, "project", "projects");
      var n = 0;
      r.docs.forEach(function(d) {
        n += d.data && d.data.invoices ? d.data.invoices.length : 0;
      });
      list("invoice").then(function(iv) {
        n += iv.docs.length;
      }, function() {
      }).then(function() {
        setCount("inv", n, "invoice", "invoices");
      });
    }).catch(function() {
    });
    if (TK.eaState) TK.eaState().then(function(st) {
      var now = Date.now();
      setCount("eam", st.meetings.filter(function(m) {
        return m.date && m.date >= today();
      }).length, "upcoming meeting", "upcoming meetings");
      setCount("eaf", st.follow.filter(function(f) {
        return f.status !== "Done";
      }).length, "open", "open");
      setCount("eat", st.trips.length, "trip", "trips");
      setCount("eap", st.clients, "client", "clients");
    }).catch(function() {
    });
    var lib = window.TK_LIBRARY;
    if (lib) setCount("lib", lib.emails.length + lib.sops.length + lib.checklists.length + lib.glossary.length, "item", "items");
    function setCount(key, n, one, many) {
      var span = root.querySelector('[data-count="' + key + '"]');
      if (span) span.textContent = n + " " + T(n === 1 ? one : many);
    }
    root.appendChild(h("p", { className: "tk-note small muted", text: "Sample prices and companies in the Toolkit are examples for practice, not real quotes. Always use your client's prices and rules." }));
  };
  views.construction = function(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title tk-title-pill", text: "Construction VA Tools" }), h("p", { className: "tk-sub", text: "Pick up where you left off, or start something new." })])]));
    var KINDS = { estimate: { label: "Estimate", glyph: "∑", cls: "est", href: function(d) {
      return "#estimate/" + d.id;
    } }, tracker: { label: "Expense tracker", glyph: "＄", cls: "exp", href: function(d) {
      return "#expense/" + d.id;
    } }, invoice: { label: "Invoice", glyph: "🧾", cls: "inv", href: function(d) {
      return "#invoices/" + encodeURIComponent(d.id);
    } }, project: { label: "Project", glyph: "▦", cls: "prj", href: function(d) {
      return "#project/" + d.id;
    } } };
    function ago(ts) {
      var m = Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 6e4));
      if (m < 2) return T("just now");
      if (m < 60) return m + " " + T("min ago");
      var hr = Math.round(m / 60);
      if (hr < 24) return hr + " " + T(hr === 1 ? "hour ago" : "hours ago");
      var d = Math.round(hr / 24);
      if (d < 14) return d + " " + T(d === 1 ? "day ago" : "days ago");
      return new Date(ts).toLocaleDateString();
    }
    function openGuide() {
      if (document.querySelector(".ea-gd")) return;
      var dlg = h("dialog", { className: "ea-edit-dlg ea-gd" });
      var GUIDE = [["estimate", "Speed up your Estimation", "#estimates/new"], ["expenses", "Hard time tracking your Expenses?", "#expenses/new"], ["invoice", "Invoice Generator", "#invoices"], ["database", "Check your price list", "#database"]];
      var tiles = h("div", { className: "ea-gd-tiles" }, GUIDE.map(function(g) {
        return h("a", { className: "dash-shortcut", href: g[2], onclick: function(e) {
          e.preventDefault();
          dlg.close();
          TK.go(g[2]);
        } }, [h("img", { className: "dash-shortcut-img", src: window.PVBASE + "img/ck-guide/" + g[0] + ".jpg", alt: "", width: "400", height: "300", loading: "lazy" }), h("span", { className: "dash-shortcut-label", text: T(g[1]) })]);
      }));
      dlg.appendChild(h("div", { className: "ea-gd-head" }, [h("b", { text: T("Need a guide?") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "ea-gd-x", "aria-label": T("Close"), onclick: function() {
        dlg.close();
      } }, ["✕"])]));
      dlg.appendChild(h("p", { className: "small muted ea-gd-sub", text: T("Pick what you need to do and we'll take you there.") }));
      dlg.appendChild(tiles);
      dlg.addEventListener("close", function() {
        dlg.remove();
      });
      dlg.addEventListener("click", function(e) {
        var r = dlg.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
      });
      document.body.appendChild(dlg);
      dlg.showModal();
    }
    var recentHead = h("div", { className: "cdash-sec has-guide" }, [h("h2", { text: T("Recent projects") }), h("a", { className: "cdash-all", href: "#projects", text: T("See all in View Projects") + " →" }), h("button", { type: "button", className: "x56-btn x56-guide cdash-guide", "aria-haspopup": "dialog", onclick: openGuide }, [h("b", { text: T("Need a guide?") })])]);
    var recentEl = h("div", { className: "cdash-recent" }, [h("p", { className: "muted", text: T("Loading…") })]);
    root.appendChild(recentHead);
    root.appendChild(recentEl);
    Promise.all(Object.keys(KINDS).map(function(k) {
      return list(k).then(function(r) {
        return r.docs.map(function(d) {
          return { kind: k, doc: d };
        });
      }, function() {
        return [];
      });
    })).then(function(parts) {
      var all = [].concat.apply([], parts).filter(function(x) {
        return x.doc && x.doc.updatedAt;
      });
      all.sort(function(a, b) {
        return new Date(b.doc.updatedAt) - new Date(a.doc.updatedAt);
      });
      clear(recentEl);
      var top = all.slice(0, 3);
      if (!top.length) {
        root.classList.add("m-hub-empty");
        recentEl.appendChild(h("div", { className: "m-quickstart" }, [h("p", { className: "tk-empty", text: T("No files yet. Create an estimate, an expense tracker or an invoice below.") }), h("a", { className: "btn btn-primary m-qs-btn", href: "#estimates/new", text: "+ " + T("Create First Entry") })]));
        return;
      }
      root.classList.remove("m-hub-empty");
      top.forEach(function(x, i) {
        var K = KINDS[x.kind], d = x.doc, s = d.summary || {};
        var chip = null, detail = "";
        if (x.kind === "estimate") {
          var g = (TK.estimateGate || {})[d.gate || "draft"];
          if (g) chip = h("span", { className: "tk-gate-chip " + g[1], text: T(g[0]) });
        }
        if (x.kind === "tracker" && s.rows) detail = T("Spent") + " " + TK.money(s.actual) + " " + T("of") + " " + TK.money(s.budget);
        recentEl.appendChild(h("a", { className: "cdash-file" + (i === 0 ? " is-first" : ""), href: K.href(d) }, [h("span", { className: "cdash-ic cdash-" + K.cls, "aria-hidden": "true", text: K.glyph }), h("span", { className: "cdash-fbody" }, [h("strong", { "data-no-translate": "", text: d.title || T("Untitled") }), h("span", { className: "small muted" }, [h("span", { className: "tk-tag", text: T(K.label) }), " " + T("Edited") + " " + ago(d.updatedAt)]), detail ? h("span", { className: "cdash-detail", text: detail }) : null]), chip, h("span", { className: "cdash-open", text: T("Open") + " ›" })]));
      });
    });
    root.appendChild(h("div", { className: "cdash-sec" }, [h("h2", { text: T("Start something") })]));
    var TOOLS = [["#estimates/new", "Create an Estimate", "Start a bid. Add a file for AI to read, or type it in.", "∑", "est", true, "Estimates", "Start a bid"], ["#expenses/new", "Create an Expense Tracker", "Budget against what you really spend.", "＄", "exp", true, "Expenses", "Track real costs"], ["#invoices", "Create an Invoice", "Bill a client for work done.", "🧾", "inv", true, "Invoices", "Bill a client"], ["#projects", "View Projects", "Every estimate, tracker and invoice by job.", "▦", "prj", false, "Projects", "Every job"], ["#database", "Database", "Your prices, labor rates and subcontractors.", "🗄", "db", false, "Database", "Prices and rates"]];
    var grid = h("div", { className: "cdash-tiles" });
    TOOLS.forEach(function(t, i) {
      grid.appendChild(h("a", { className: "cdash-tile" + (i === 0 ? " is-main" : ""), href: t[0] }, [h("span", { className: "cdash-tiletop" }, [h("span", { className: "cdash-ic cdash-" + t[4], "aria-hidden": "true", text: t[3] }), h("span", { className: "cdash-go", "aria-hidden": "true", text: t[5] ? "+" : "→" })]), h("strong", {}, [h("span", { className: "cdash-long", text: T(t[1]) }), h("span", { className: "cdash-short", text: T(t[6]) })]), h("span", { className: "cdash-sub" }, [h("span", { className: "cdash-long", text: T(t[2]) }), h("span", { className: "cdash-short", text: T(t[7]) })])]));
    });
    root.appendChild(grid);
    var moreBtn = h("button", { type: "button", className: "m-more-tools", "aria-expanded": "false", onclick: function() {
      var on = root.classList.toggle("m-hub-more");
      moreBtn.setAttribute("aria-expanded", on ? "true" : "false");
    } }, [h("span", { text: T("More tools") + " ▾" })]);
    root.insertBefore(moreBtn, grid);
    root.appendChild(h("div", { className: "cdash-moved" }, [h("span", { "aria-hidden": "true", text: "📖" }), h("span", { text: T("Looking for the Library (templates, procedures, checklists, glossary)? It now lives in Learning Resources in the top menu.") }), h("a", { className: "btn btn-secondary btn-sm", href: "#library", text: T("Open the Library") })]));
    root.appendChild(h("p", { className: "tk-note small muted", text: "Sample prices and companies in the Toolkit are examples for practice, not real quotes. Always use your client's prices and rules." }));
  };
  function clientHome(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Client Toolkit" }), h("p", { className: "tk-sub", text: "Free hiring tools for Puente VA clients. Everything saves to your account." })])]));
    var tiles = [["#hr/pipeline", "▦", "Pipeline", "Every applicant to your job posts appears here on its own, from new application to hired.", "hrp"], ["#hr/interviews", "✓", "Interviews", "Question sets for each role and a 1–5 scorecard, so every candidate gets a fair interview.", "hri"], ["#hr/schedule", "⌚", "Schedule", "Offer times that suit you and the Philippines; candidates pick one in Puente VA and both get a reminder.", "hrs"], ["#hr/templates", "✉", "Templates", "Bilingual HR messages and a printable contractor offer summary.", "hrt"], ["#hr/onboarding", "☑", "Onboarding", "A checklist and a first-30-days plan with check-in reminders for each new hire.", "hro"], ["#hr/reports", "▥", "Reports", "Your hiring funnel, where candidates drop off, and how fast you reply and hire.", "hrr"], ["#hr/settings", "⚡", "Automations & settings", "Thank applicants and close out jobs automatically, set screening questions, your offer letterhead and privacy.", "hra"]];
    var grid = h("div", { className: "tk-tiles" });
    tiles.forEach(function(t) {
      grid.appendChild(h("a", { className: "tk-tile tk-tile-" + t[4], href: t[0] }, [h("span", { className: "tk-tile-icon", "aria-hidden": "true", text: t[1] }), h("strong", { text: t[2] }), h("span", { className: "tk-tile-text", text: t[3] }), h("span", { className: "tk-tile-count", "data-count": t[4] })]));
    });
    root.appendChild(h("section", { className: "tk-kit" }, [h("div", { className: "tk-kit-head" }, [h("h2", { text: "HR & Recruiting Desk" }), h("p", { className: "small muted", text: "For clients hiring bilingual remote specialists." })]), grid]));
    if (TK.hrState) TK.hrState().then(function(st) {
      var n = st.candidates.length, hired = st.candidates.filter(function(c) {
        return c.stage === "hired";
      }).length;
      var a = root.querySelector('[data-count="hrp"]');
      if (a) a.textContent = n + " " + T(n === 1 ? "candidate" : "candidates");
      var b = root.querySelector('[data-count="hro"]');
      if (b) b.textContent = hired + " " + T(hired === 1 ? "hire" : "hires");
    }).catch(function() {
    });
    root.appendChild(h("p", { className: "tk-note small muted", text: "Templates and offer summaries are a starting point, not legal advice. Never store IDs, tax numbers or bank details in the Toolkit." }));
  }
  function clientShell() {
    if (!window.PVEmbedded && window.PVToShell && window.PVToShell("employer")) return false;
    document.querySelectorAll("[data-tk-role]").forEach(function(n) {
      n.hidden = n.getAttribute("data-tk-role") !== "employer";
    });
    var t = document.querySelector(".tk-side-title");
    if (t) t.firstChild.textContent = T("Client Toolkit") + " ";
    var nav = document.querySelector(".app-nav");
    if (!nav) return;
    var out = nav.querySelector("[data-logout]");
    Array.prototype.slice.call(nav.children).forEach(function(c) {
      if (c !== out && !c.contains(out)) c.remove();
    });
    [["dashboard.html", "Dashboard"], ["talent.html", "Find specialists"], ["messages.html", "Messages"], ["career.html", "Client Resources"], ["toolkit.html#hr/pipeline", "HR Desk"]].forEach(function(l) {
      nav.insertBefore(h("a", { className: "app-nav-link", href: l[0], text: l[1], "aria-current": l[1] === "HR Desk" ? "page" : null }), out || null);
    });
  }
  function showGate(kind) {
    var gate = document.querySelector("[data-tk-gate]");
    var box;
    if (kind === "employer") {
      box = h("div", { className: "card tk-gate-card" }, [h("span", { className: "eyebrow", text: "Toolkit" }), h("h1", { text: "The Toolkit is for specialists" }), h("p", { text: "These free tools help bilingual specialists practise estimating, project admin and job hunting. As a client, see Client Resources for guides on who to hire and the software they use." }), h("p", {}, [h("a", { className: "btn btn-primary", href: "career.html", text: "Client Resources" })])]);
    } else {
      box = h("div", { className: "card tk-gate-card" }, [h("span", { className: "eyebrow", text: "Free for specialists" }), h("h1", { text: "Puente VA Toolkit" }), h("p", { text: "Free toolkits for every Puente VA specialist, saved to your account: Construction VA Tools (estimating with plan takeoff, projects, a construction office library), a career dashboard and Executive Assistant Tools (daily brief, inbox triage, calendar across time zones, travel, follow-ups)." }), h("ul", { className: "tk-gate-list" }, [h("li", { text: "Estimating: quantities → materials → prices → markups → printable proposal" }), h("li", { text: "Projects: schedule, RFIs, submittals, change orders, billing, punch list" }), h("li", { text: "Library: email templates, procedures, checklists, English–Spanish glossary" }), h("li", { text: "Executive desk: daily brief, inbox triage, time zones, travel, follow-ups, EA templates" }), h("li", { text: "Career: job tracker, resume builder, interview practice" })]), h("p", { className: "small" }, [T("Hiring? Clients get a free HR & Recruiting Desk: applicant pipeline, interview scorecards, scheduling and offer letters."), " ", h("a", { href: "login.html?next=toolkit.html", text: T("Log in as a client") })]), h("p", { className: "tk-gate-actions" }, [h("a", { className: "btn btn-primary", href: "signup.html?as=specialist&next=toolkit.html", text: "Sign up free" }), h("a", { className: "btn btn-secondary", href: "login.html?next=toolkit.html", text: "Log in" })])]);
    }
    gate.appendChild(box);
    gate.hidden = false;
    var nav = document.querySelector(".app-nav");
    if (nav) {
      var out = nav.querySelector("[data-logout]");
      Array.prototype.slice.call(nav.children).forEach(function(c) {
        if (c !== out && !c.contains(out)) c.remove();
      });
      var links = kind === "employer" ? [["dashboard.html", "Dashboard"], ["talent.html", "Find specialists"], ["messages.html", "Messages"], ["career.html", "Client Resources"]] : [["jobs.html", "Find jobs"], ["career.html", "Learning Resources"], ["login.html?next=toolkit.html", "Log in"]];
      links.forEach(function(l) {
        nav.insertBefore(h("a", { className: "app-nav-link", href: l[0], text: l[1] }), out || null);
      });
      if (kind !== "employer") {
        if (out) out.remove();
        nav.appendChild(h("a", { className: "btn btn-primary btn-sm", href: "signup.html?as=specialist&next=toolkit.html", text: "Sign up" }));
      }
    }
  }
  window.TK = { showGuestGate, about, filterBox, barCard, mergeDoc, collab, sharePanel, readOnlyBanner, planCard, h, clear, uid, num, money, short, fixed, today, daysFrom, fmtDay, toast, download, csv, copyText, field, cell, btn, stat, card, confirmDelete, inlineRename, renameBtn, renameDoc, save, flush, list, load, remove, views, go, shared, hasUnsaved, T, api, profile, me: function() {
    return me;
  } };
  function showRetry() {
    var gate = document.querySelector("[data-tk-gate]");
    if (!gate) return;
    clear(gate);
    gate.appendChild(h("div", { className: "card tk-gate-card" }, [h("h1", { text: "We couldn't load your toolkit" }), h("p", { text: "Please check your connection and try again. You are still signed in." }), h("p", {}, [h("button", { type: "button", className: "btn btn-primary", text: "Try again", onclick: function() {
      location.reload();
    } })])]));
    gate.hidden = false;
  }
  function start(attempt) {
    if (!api) return;
    attempt = attempt || 0;
    api("/api/me").then(function(res) {
      document.querySelector("[data-tk-loading]").hidden = true;
      if (["worker", "admin", "employer"].indexOf(res.user.role) === -1) {
        showGate("employer");
        return;
      }
      me = res;
      if (res.user.role === "employer") {
        if (clientShell() === false) return;
      } else if (res.user.role === "worker") {
        if (!window.PVEmbedded && window.PVToShell && window.PVToShell("worker")) return;
        document.querySelectorAll('[data-tk-role="employer"]').forEach(function(n) {
          n.hidden = true;
        });
      }
      saveEl = document.querySelector("[data-tk-save]");
      viewEl = document.querySelector("[data-tk-view]");
      document.querySelector("[data-tk-app]").hidden = false;
      window.addEventListener("hashchange", route);
      restoreDraft();
      var left;
      try {
        left = localStorage.getItem(GKEY);
      } catch (e) {
      }
      if (left && res.user.role === "worker") adoptGuest().then(route);
      else route();
    }, function(err) {
      if (!(err && err.status === 401) && attempt < 1) {
        setTimeout(function() {
          start(attempt + 1);
        }, 1200);
        return;
      }
      document.querySelector("[data-tk-loading]").hidden = true;
      if (err && err.status === 401) startGuest();
      else showRetry();
    });
  }
  function startGuest() {
    guest = true;
    document.documentElement.classList.add("tk-guest");
    var realPrint = window.print;
    window.print = function() {
      if (invFree()) return realPrint.apply(window, arguments);
      showGuestGate();
    };
    var realClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function() {
      if (this.hasAttribute("download") && !invFree()) {
        showGuestGate();
        return;
      }
      return realClick.apply(this, arguments);
    };
    document.addEventListener("click", function(e) {
      var a = e.target.closest && e.target.closest("a[download]");
      if (a && !invFree()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        showGuestGate();
      }
    }, true);
    me = { user: { role: "worker", full_name: "", guest: true } };
    document.querySelectorAll("[data-tk-tab]").forEach(function(a) {
      if (!/^#(career\/resume)$/.test(a.getAttribute("href") || "")) a.hidden = true;
    });
    var side = document.querySelector(".tk-side-nav");
    if (side) [["#career/resume", "Resume Builder", "▤"], ["#career/cover", "Cover Letter", "✉"], ["#estimates", "Estimating", "∑"], ["#invoices/quick", "Invoice Generator", "🧾"], ["#scheduler", "Scheduler", "▦"], ["#expenses", "Expenses Calculator", "$"]].forEach(function(l) {
      var a = h("a", { href: l[0], "data-tk-tab": l[0] === "#invoices/quick" ? "invgen" : l[0] === "#estimates" ? "construction" : l[0] === "#career/cover" ? "cover" : l[0].slice(1).split("/")[0] === "career" ? "resume" : l[0].slice(1).split("/")[0] }, [h("span", { "aria-hidden": "true", text: l[2] }), " " + l[1]]);
      if (l[0] !== "#career/resume" && l[0] !== "#career/cover") side.appendChild(a);
      else {
        var old = side.querySelector('[href="' + l[0] + '"]');
        if (old) {
          old.hidden = false;
          old.innerHTML = "";
          old.appendChild(h("span", { "aria-hidden": "true", text: l[2] }));
          old.append(" " + l[1]);
        }
      }
    });
    var nav = document.querySelector(".app-nav");
    if (nav) {
      Array.prototype.slice.call(nav.children).forEach(function(c) {
        c.remove();
      });
      [["jobs.html", "Find jobs"], ["career.html", "Learning Resources"], ["login.html?next=toolkit.html", "Log in"]].forEach(function(l) {
        nav.appendChild(h("a", { className: "app-nav-link", href: l[0], text: l[1] }));
      });
      nav.appendChild(h("a", { className: "btn btn-primary btn-sm", href: "signup.html?as=specialist&next=toolkit.html", text: "Sign up free" }));
    }
    saveEl = document.querySelector("[data-tk-save]");
    viewEl = document.querySelector("[data-tk-view]");
    var appEl = document.querySelector("[data-tk-app]");
    appEl.hidden = false;
    if (appEl.parentNode) appEl.parentNode.insertBefore(h("div", { className: "tk-guestbar", role: "status" }, [h("span", { text: T("Guest Preview Mode · Sign up free to save your work and remove the large watermark from invoice PDFs") }), h("button", { type: "button", className: "tk-guestbar-link", text: T("Log in / Sign up"), onclick: showGuestGate })]), appEl);
    guestGate();
    window.addEventListener("hashchange", route);
    route();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function() {
    start(0);
  });
  else setTimeout(function() {
    start(0);
  }, 0);
})();
