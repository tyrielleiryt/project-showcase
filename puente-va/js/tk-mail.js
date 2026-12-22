(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var FOLDERS = [["inbox", "Inbox", "✉"], ["starred", "Starred", "★"], ["sent", "Sent", "➤"], ["scheduled", "Scheduled", "⏱"], ["archive", "Archive", "▤"], ["spam", "Spam", "⚠"], ["trash", "Trash", "🗑"]];
  var me = null;
  var draft = null;
  TK.mailDraft = function(d) {
    draft = Object.assign({}, d);
    TK.go("#mail/new");
  };
  var POLL_MS = Math.round(45e3 * (0.8 + Math.random() * 0.4));
  var listRefresh = null, sideEl = null;
  function load() {
    return TK.api("/api/mail/me").then(function(r) {
      me = r;
      return r;
    });
  }
  function mainAddr() {
    return (me.addresses || []).filter(function(a) {
      return a.kind === "main";
    })[0];
  }
  function fmtWhen(iso) {
    if (!iso) return "";
    var d = new Date(iso), n = /* @__PURE__ */ new Date(), loc = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
    if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" });
    return d.toLocaleDateString(loc, d.getFullYear() === n.getFullYear() ? { month: "short", day: "numeric" } : { year: "numeric", month: "short", day: "numeric" });
  }
  function fullWhen(iso) {
    var loc = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
    return iso ? new Date(iso).toLocaleString(loc, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  }
  function size(b) {
    return b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  }
  function who(list) {
    return (list || []).map(function(x) {
      return x.name ? x.name + " <" + x.email + ">" : x.email;
    }).join(", ");
  }
  function planErr(err) {
    var needs = err && err.data && err.data.needs;
    TK.toast(err.message, "error");
    if (needs) setTimeout(function() {
      TK.go("#mail/settings/plan");
    }, 900);
  }
  function tierName(t) {
    return t === "premium" ? "Specialist Premium" : t === "pro" ? "Specialist Pro" : "Free";
  }
  function proTag(text) {
    return h("span", { className: "tk-tag tk-mail-pro", text: T(text || "Pro") });
  }
  TK.views.mail = function(root, params, ctx) {
    listRefresh = null;
    sideEl = null;
    var head = h("div", { className: "tk-head" }, [h("div", {}, [h("span", { className: "eyebrow", text: "Puente Mail" }), h("h1", { className: "tk-title", text: "Mail" }), h("p", { className: "tk-sub", text: "Your own professional email address, free. Receive and send email right here." })])]);
    root.appendChild(head);
    var body = h("div", {}, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(body);
    load().then(function() {
      TK.clear(body);
      if (!me.open) {
        body.appendChild(closedCard());
        return;
      }
      var main = mainAddr();
      if (!main) {
        body.appendChild(setupCard());
        return;
      }
      var title = head.querySelector(".tk-title");
      title.textContent = main.email;
      title.setAttribute("data-no-translate", "");
      var view = params[0] || "inbox";
      var shell = h("div", { className: "tk-mailbox" }, [sideNav(view === "t" || view === "new" ? null : view), h("div", { className: "tk-mail-main" })]);
      body.appendChild(shell);
      var pane = shell.querySelector(".tk-mail-main");
      if (view === "t") threadView(pane, params[1]);
      else if (view === "new") {
        listView(pane, "inbox");
        composer(pane, draft || {});
      } else if (view === "settings") settingsView(pane, params[1]);
      else listView(pane, FOLDERS.some(function(f) {
        return f[0] === view;
      }) ? view : "inbox");
      var busy = false;
      function tick() {
        if (busy || document.hidden) return;
        busy = true;
        var before = me.counts.inbox && me.counts.inbox.n || 0;
        load().then(function() {
          busy = false;
          updateSide();
          var after = me.counts.inbox && me.counts.inbox.n || 0;
          if (after > before && view !== "inbox") TK.toast(T("New email in your inbox."), "ok");
          if (listRefresh) listRefresh(true);
        }, function() {
          busy = false;
        });
      }
      var timer = setInterval(tick, POLL_MS);
      var onVis = function() {
        if (!document.hidden) tick();
      };
      document.addEventListener("visibilitychange", onVis);
      if (ctx) ctx.leave = function() {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", onVis);
        listRefresh = null;
        setTimeout(function() {
          if (!/^#mail/.test(location.hash)) {
            var f = document.querySelector(".gm-compose.is-float");
            if (f) f.remove();
          }
        }, 0);
      };
    }, function(err) {
      TK.clear(body);
      body.appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  function closedCard() {
    return TK.barCard("Puente Mail is opening soon", [], [h("p", { text: T("Every Puente VA specialist will get a free professional email address, like ana.reyes@") + me.domain + ". " + T("We'll let you know when it's ready.") })]);
  }
  function setupCard() {
    var input = h("input", { type: "text", className: "tk-filter tk-mail-local", value: me.suggestion, "aria-label": T("Your address"), autocomplete: "off", spellcheck: "false", "data-no-translate": "" });
    var go = TK.btn("Create my address", function() {
      go.disabled = true;
      TK.api("/api/mail/addresses", { method: "POST", body: { kind: "main", local: input.value.trim().toLowerCase() } }).then(function() {
        TK.toast(T("Your Puente Mail address is ready."), "ok");
        TK.go("#mail");
      }, function(err) {
        go.disabled = false;
        TK.toast(err.message, "error");
        input.focus();
      });
    }, "btn btn-primary");
    return h("div", {}, [TK.barCard("Get your free email address", [], [h("p", { text: "A professional address for job applications and client work, instead of a personal Gmail. It's free, and you can send and receive from here, on your phone or computer." }), h("div", { className: "tk-mail-pick" }, [input, h("span", { className: "tk-mail-dom", "data-no-translate": "", text: "@" + me.domain }), go]), h("p", { className: "small muted", text: "Use your first and last name with a dot, like ana.reyes. You can't change it later. Short addresses like ana@ come with Specialist Pro." })]), perksCard()]);
  }
  function folderCount(id) {
    var c = me.counts || {};
    return id === "inbox" ? c.inbox && c.inbox.unread : id === "scheduled" ? c.scheduled && c.scheduled.n : id === "spam" ? c.spam && c.spam.unread : 0;
  }
  function usageText() {
    return T(tierName(me.limits.tier)) + " · " + me.limits.sentToday + " / " + me.limits.perDay + " " + T("sent today") + "\n" + size(me.limits.usedBytes) + " " + T("of") + " " + (me.limits.mb >= 1e3 ? me.limits.mb / 1e3 + " GB" : me.limits.mb + " MB");
  }
  function updateSide() {
    if (!sideEl) return;
    FOLDERS.forEach(function(f) {
      var a = sideEl.querySelector('[data-folder="' + f[0] + '"]');
      if (!a) return;
      var b = a.querySelector(".tk-mail-count"), n = folderCount(f[0]);
      if (n && !b) {
        b = h("b", { className: "tk-mail-count" });
        a.insertBefore(b, a.querySelector(".tk-mail-refresh"));
      }
      if (b) {
        if (n) b.textContent = String(n);
        else b.remove();
      }
    });
    var u = sideEl.querySelector(".tk-mail-usage");
    if (u) u.textContent = usageText();
  }
  function refreshNow(btn) {
    if (btn) btn.classList.add("is-spinning");
    return load().then(function() {
      updateSide();
      return listRefresh ? listRefresh(false) : null;
    }).then(function() {
      if (btn) setTimeout(function() {
        btn.classList.remove("is-spinning");
      }, 400);
    }, function(e) {
      if (btn) btn.classList.remove("is-spinning");
      TK.toast(e.message, "error");
    });
  }
  function sideNav(active) {
    var nav = h("nav", { className: "tk-mail-side", "aria-label": T("Mail folders") }, [h("a", { href: "#mail/new", className: "btn btn-primary btn-sm tk-mail-new", onclick: function(e) {
      var open = document.querySelector(".gm-compose.is-float");
      if (open) {
        e.preventDefault();
        open.classList.remove("is-min");
        var f = open.querySelector(".gm-in");
        if (f) f.focus();
        return;
      }
      if (!/^#mail\/new/.test(location.hash) && /^#mail/.test(location.hash) && !/^#mail\/(t|settings)/.test(location.hash)) {
        e.preventDefault();
        draft = null;
        composer(null, {});
        return;
      }
      draft = null;
    }, text: "✎ " + T("Write") })].concat(FOLDERS.map(function(f) {
      var n = folderCount(f[0]);
      var refresh = f[0] === "inbox" ? h("button", { type: "button", className: "tk-mail-refresh", title: T("Check for new email"), "aria-label": T("Check for new email"), text: "↻", onclick: function(e) {
        e.preventDefault();
        e.stopPropagation();
        if (location.hash.replace(/^#/, "") === "mail/inbox" || location.hash === "#mail") refreshNow(e.currentTarget);
        else {
          TK.go("#mail/inbox");
        }
      } }) : null;
      return h("a", { href: "#mail/" + f[0], "data-folder": f[0], className: "tk-mail-folder", "aria-current": active === f[0] ? "page" : null, onclick: function(e) {
        if (active === f[0]) {
          e.preventDefault();
          refreshNow(refresh);
        }
      } }, [h("span", { "aria-hidden": "true", text: f[2] }), " " + T(f[1]), n ? h("b", { className: "tk-mail-count", text: String(n) }) : null, refresh]);
    })).concat([h("a", { href: "#mail/settings", className: "tk-mail-folder", "aria-current": active === "settings" ? "page" : null }, [h("span", { "aria-hidden": "true", text: "⚙" }), " " + T("Settings")]), h("p", { className: "small muted tk-mail-usage", text: usageText() })]));
    sideEl = nav;
    return nav;
  }
  function listView(pane, folder) {
    var q = h("input", { type: "search", className: "tk-filter", placeholder: T("Search mail"), "aria-label": T("Search mail") });
    var list = h("div", { className: "tk-mail-list", role: "list" });
    var stamp = h("span", { className: "small muted tk-mail-stamp", "aria-live": "polite" });
    var refreshBtn = h("button", { type: "button", className: "btn btn-secondary btn-sm", title: T("Check for new email"), text: "↻ " + T("Refresh"), onclick: function() {
      refreshNow(null);
    } });
    var actions = [q, refreshBtn, stamp];
    if (folder === "trash" || folder === "spam") actions.push(h("span", { className: "small muted", text: T("Emptied automatically after 30 days.") }));
    pane.appendChild(TK.barCard(FOLDERS.filter(function(f) {
      return f[0] === folder;
    })[0][1], actions, [list]));
    var lastSig = null;
    function draw(silent) {
      if (!silent) TK.clear(list).appendChild(h("p", { className: "muted small", text: T("Loading…") }));
      return TK.api("/api/mail/list?folder=" + folder + (q.value.trim() ? "&q=" + encodeURIComponent(q.value.trim()) : "")).then(function(r) {
        stamp.textContent = T("Updated") + " " + (/* @__PURE__ */ new Date()).toLocaleTimeString(window.PVLang && PVLang.lang === "es" ? "es" : "en-US", { hour: "numeric", minute: "2-digit" });
        var sig = JSON.stringify(r.threads.map(function(t) {
          return [t.id, t.count, t.read, t.starred, t.label, t.status];
        }));
        if (silent && sig === lastSig) return;
        lastSig = sig;
        TK.clear(list);
        if (!r.threads.length) {
          list.appendChild(h("p", { className: "tk-empty", text: q.value.trim() ? "No emails match your search." : folder === "inbox" ? "No email yet. Share your address: " : "Nothing here." }, folder === "inbox" && !q.value.trim() ? [h("strong", { "data-no-translate": "", text: mainAddr().email })] : []));
          return;
        }
        r.threads.forEach(function(t) {
          var out = t.folder === "sent" || t.folder === "scheduled";
          var star = h("button", { type: "button", className: "tk-mail-star" + (t.starred ? " is-on" : ""), "aria-label": T(t.starred ? "Unstar" : "Star"), text: t.starred ? "★" : "☆", onclick: function(e) {
            e.preventDefault();
            e.stopPropagation();
            t.starred = !t.starred;
            star.textContent = t.starred ? "★" : "☆";
            star.classList.toggle("is-on", t.starred);
            TK.api("/api/mail/thread/" + t.thread, { method: "PATCH", body: { starred: t.starred } });
          } });
          list.appendChild(h("a", { href: "#mail/t/" + t.thread, role: "listitem", className: "tk-mail-row" + (t.read ? "" : " is-unread") + (t.status === "failed" ? " is-failed" : "") }, [star, h("span", { className: "tk-mail-who", "data-no-translate": "", text: out ? T("To:") + " " + who(t.to) : t.fromName || t.from || "" }), h("span", { className: "tk-mail-what" }, [t.count > 1 ? h("span", { className: "tk-mail-n", text: String(t.count) }) : null, t.label ? h("span", { className: "tk-tag", "data-no-translate": "", text: t.label }) : null, t.status === "failed" ? h("span", { className: "tk-tag tk-over", text: T("Not sent") }) : null, h("strong", { "data-no-translate": "", text: t.subject || "(no subject)" }), h("span", { className: "muted", "data-no-translate": "", text: t.snippet ? " · " + t.snippet : "" })]), t.files ? h("span", { className: "tk-mail-clip", "aria-label": T("Has attachments"), text: "📎" }) : null, h("span", { className: "tk-mail-when small muted", text: t.folder === "scheduled" ? "⏱ " + fullWhen(t.sendAt) : fmtWhen(t.at) })]));
        });
      }, function(err) {
        if (!silent) TK.clear(list).appendChild(h("p", { className: "tk-empty", text: err.message }));
      });
    }
    var tmr;
    q.addEventListener("input", function() {
      clearTimeout(tmr);
      tmr = setTimeout(function() {
        draw(false);
      }, 350);
    });
    listRefresh = draw;
    draw(false);
  }
  function emailFrame(html) {
    var clean = String(html).replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<meta[^>]*>/gi, "").replace(/<base[^>]*>/gi, "");
    var f = h("iframe", { className: "tk-mail-frame", title: T("Email"), sandbox: "allow-same-origin allow-popups allow-popups-to-escape-sandbox", referrerpolicy: "no-referrer" });
    f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><base target="_blank"><style>body{font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222;margin:0;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}</style></head><body>' + clean + "</body></html>";
    f.addEventListener("load", function() {
      try {
        var d = f.contentDocument;
        f.style.height = Math.min(4e3, Math.max(80, d.documentElement.scrollHeight + 8)) + "px";
      } catch (e) {
        f.style.height = "600px";
      }
    });
    return f;
  }
  function threadView(pane, threadId) {
    pane.appendChild(h("p", { className: "muted", text: T("Loading…") }));
    TK.api("/api/mail/thread/" + threadId).then(function(r) {
      TK.clear(pane);
      var msgs = r.messages, last = msgs[msgs.length - 1], first = msgs[0];
      var inTrash = msgs.every(function(m) {
        return m.folder === "trash";
      }), inSpam = msgs.some(function(m) {
        return m.folder === "spam";
      });
      var back = "#mail/" + (first.folder === "trash" ? "trash" : first.folder === "spam" ? "spam" : first.folder === "archive" ? "archive" : last.folder === "sent" && msgs.every(function(m) {
        return m.status;
      }) ? "sent" : "inbox");
      function move(folder, extra) {
        return TK.api("/api/mail/thread/" + threadId, { method: "PATCH", body: Object.assign({ folder }, extra || {}) }).then(function() {
          TK.toast(T(folder === "trash" ? "Moved to Trash." : folder === "spam" ? "Marked as spam." : folder === "archive" ? "Archived." : "Moved to Inbox."), "ok");
          TK.go(back);
        }, function(e) {
          TK.toast(e.message, "error");
        });
      }
      var tools = [h("a", { href: back, className: "btn btn-secondary btn-sm", text: "← " + T("Back") }), !inTrash && first.folder !== "archive" ? TK.btn("Archive", function() {
        move("archive");
      }) : null, first.folder === "archive" || inTrash || inSpam ? TK.btn("Move to Inbox", function() {
        move("inbox");
      }) : null, !inSpam && !inTrash && msgs.some(function(m) {
        return !m.status;
      }) ? TK.btn("Spam", function() {
        move("spam", { block: window.confirm(T("Also block this sender? Their emails will be refused.")) });
      }) : null, !inTrash ? TK.btn("Delete", function() {
        move("trash");
      }) : TK.btn("Delete forever", function() {
        if (!window.confirm(T("Delete this conversation forever? This can't be undone."))) return;
        TK.api("/api/mail/thread/" + threadId, { method: "DELETE" }).then(function() {
          TK.go(back);
        });
      }, "btn btn-danger btn-sm"), TK.btn("Mark unread", function() {
        TK.api("/api/mail/thread/" + threadId, { method: "PATCH", body: { read: false } }).then(function() {
          TK.go(back);
        });
      }, "btn-link")];
      var box = h("div", { className: "tk-mail-thread" });
      msgs.forEach(function(m, i) {
        var out = !!m.status;
        var bodyEl = m.html && !out ? emailFrame(m.html) : h("div", { className: "tk-mail-text", "data-no-translate": "", text: m.text || "" });
        var toggle = m.html && !out ? h("button", { type: "button", className: "btn-link small", text: T("Show plain text"), onclick: function() {
          var plain = toggle.getAttribute("data-plain") !== "1";
          var repl = plain ? h("div", { className: "tk-mail-text", "data-no-translate": "", text: m.text || "" }) : emailFrame(m.html);
          bodyEl.replaceWith(repl);
          bodyEl = repl;
          toggle.setAttribute("data-plain", plain ? "1" : "0");
          toggle.textContent = T(plain ? "Show formatted" : "Show plain text");
        } }) : null;
        box.appendChild(h("article", { className: "tk-mail-msg" + (out ? " is-out" : "") }, [h("div", { className: "tk-mail-msg-head" }, [h("div", {}, [h("strong", { "data-no-translate": "", text: out ? T("You") + " <" + m.from + ">" : m.fromName ? m.fromName + " <" + m.from + ">" : m.from }), h("div", { className: "small muted", "data-no-translate": "", text: T("To:") + " " + who(m.to) + (m.cc.length ? " · " + T("Cc:") + " " + who(m.cc) : "") + (m.bcc && m.bcc.length ? " · " + T("Bcc:") + " " + who(m.bcc) : "") })]), h("span", { className: "small muted", text: m.folder === "scheduled" ? "⏱ " + T("Sends") + " " + fullWhen(m.sendAt) : fullWhen(m.at) })]), m.status === "failed" ? h("p", { className: "tk-tip tk-late-text", text: T("Not sent:") + " " + (m.error || "") }) : null, bodyEl, m.html && !out ? h("p", { className: "small muted", style: "margin:4px 0 0" }, [T("Pictures from the web are hidden to protect your privacy."), " ", toggle]) : null, m.files && m.files.length ? h("div", { className: "tk-mail-files" }, m.files.map(function(f) {
          return h("a", { href: "/api/mail/file/" + f.id, download: f.name, className: "tk-mail-file", "data-no-translate": "" }, ["📎 " + f.name + " · " + size(f.size)]);
        })) : null, m.folder === "scheduled" ? h("div", { className: "tk-add-row" }, [TK.btn("Cancel sending", function() {
          TK.api("/api/mail/scheduled/" + m.id, { method: "DELETE" }).then(function() {
            TK.toast(T("Scheduled email canceled."), "ok");
            TK.go("#mail/scheduled");
          });
        })]) : null]));
      });
      var replyBox = h("div");
      var lastIn = msgs.slice().reverse().filter(function(m) {
        return !m.status;
      })[0] || last;
      var acts = h("div", { className: "tk-add-row tk-mail-reply-acts" }, inTrash ? [] : [TK.btn("↩ " + T("Reply"), function() {
        openReply("reply");
      }, "btn btn-primary btn-sm"), lastIn.to.length + lastIn.cc.length > 1 ? TK.btn("↩↩ " + T("Reply all"), function() {
        openReply("all");
      }) : null, TK.btn("→ " + T("Forward"), function() {
        openReply("fwd");
      })]);
      function openReply(kind) {
        var mine = (me.addresses || []).map(function(a) {
          return a.email.toLowerCase();
        });
        var src = lastIn, out = !!src.status;
        var to = kind === "fwd" ? [] : out ? src.to.map(function(x) {
          return x.email;
        }) : [src.from];
        var cc = kind === "all" ? src.to.concat(src.cc).map(function(x) {
          return x.email;
        }).filter(function(e) {
          return mine.indexOf(e.toLowerCase()) === -1 && to.indexOf(e) === -1;
        }) : [];
        var subj = src.subject || "";
        var pre = kind === "fwd" ? /^fwd?:/i.test(subj) ? subj : "Fwd: " + subj : /^re:/i.test(subj) ? subj : "Re: " + subj;
        var quoted = "\n\n" + (kind === "fwd" ? "---------- Forwarded message ----------\nFrom: " + (src.fromName ? src.fromName + " <" + src.from + ">" : src.from) + "\nDate: " + fullWhen(src.at) + "\nSubject: " + subj + "\nTo: " + who(src.to) + "\n\n" + (src.text || "") : "On " + fullWhen(src.at) + ", " + (src.fromName || src.from) + " wrote:\n" + String(src.text || "").split("\n").slice(0, 200).map(function(l) {
          return "> " + l;
        }).join("\n"));
        var mineAddr = (me.addresses || []).filter(function(a) {
          return a.id === src.addressId;
        })[0];
        acts.hidden = true;
        TK.clear(replyBox);
        composer(replyBox, { to: to.join(", "), cc: cc.join(", "), subject: pre, text: quoted, replyTo: kind === "fwd" ? null : src.id, from: mineAddr && mineAddr.status === "active" ? mineAddr.id : null, inline: true, onCancel: function() {
          TK.clear(replyBox);
          acts.hidden = false;
        } });
        var ta = replyBox.querySelector("textarea");
        if (ta) {
          ta.focus();
          ta.setSelectionRange(0, 0);
        }
      }
      pane.appendChild(TK.barCard(null, tools, [h("h2", { className: "tk-mail-subject", "data-no-translate": "", text: first.subject || "(no subject)" }), box, acts, replyBox]));
    }, function(err) {
      TK.clear(pane).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  }
  function composer(pane, d) {
    d = draft = Object.assign({ to: "", cc: "", bcc: "", subject: "", text: "", files: [], from: null, sendAt: "" }, d);
    var L = me.limits, inline = !!d.inline;
    var active = me.addresses.filter(function(a) {
      return a.status === "active";
    });
    if (!inline) {
      var old = document.querySelector(".gm-compose.is-float");
      if (old) old.remove();
    }
    function row(label, key, ph, extra) {
      var i = h("input", { type: key === "subject" ? "text" : "email", multiple: key !== "subject" ? "multiple" : null, className: "gm-in", placeholder: ph ? T(ph) : "", "aria-label": T(label), value: d[key] || "", "data-no-translate": "" });
      i.addEventListener("input", function() {
        d[key] = i.value;
        if (key === "subject" && titleEl) titleEl.textContent = i.value.trim() || T("New message");
      });
      return h("div", { className: "gm-row" }, [key === "subject" ? null : h("span", { className: "gm-lab", text: T(label) }), i].concat(extra || []));
    }
    var ccRow = row("Cc", "cc"), bccRow = row("Bcc", "bcc");
    ccRow.hidden = !d.cc;
    bccRow.hidden = !d.bcc;
    var ccLinks = h("span", { className: "gm-cc" }, [h("button", { type: "button", className: "gm-link", text: "Cc", hidden: !ccRow.hidden ? "hidden" : null, onclick: function(e) {
      ccRow.hidden = false;
      e.target.hidden = true;
      ccRow.querySelector("input").focus();
    } }), h("button", { type: "button", className: "gm-link", text: "Bcc", hidden: !bccRow.hidden ? "hidden" : null, onclick: function(e) {
      bccRow.hidden = false;
      e.target.hidden = true;
      bccRow.querySelector("input").focus();
    } })]);
    var fromRow = active.length > 1 ? h("div", { className: "gm-row" }, [h("span", { className: "gm-lab", text: T("From") }), TK.cell(d.from || active[0].id, function(v) {
      d.from = v;
    }, { label: "From", options: active.map(function(a) {
      return [a.id, a.email + (a.label ? " · " + a.label : "")];
    }) })]) : null;
    var toRow = row("To", "to", "", [ccLinks]);
    var subjRow = row("Subject", "subject", "Subject");
    var ta = h("textarea", { className: "gm-body", "aria-label": T("Message"), "data-no-translate": "" });
    ta.value = d.text || "";
    ta.addEventListener("input", function() {
      d.text = ta.value;
    });
    var fileList = h("div", { className: "gm-files" });
    function drawFiles() {
      TK.clear(fileList);
      d.files.forEach(function(f, i) {
        fileList.appendChild(h("span", { className: "gm-file", "data-no-translate": "" }, [h("b", { text: f.name }), " (" + size(f.size) + ") ", h("button", { type: "button", className: "gm-x", "aria-label": T("Remove"), text: "×", onclick: function() {
          d.files.splice(i, 1);
          drawFiles();
        } })]));
      });
    }
    var picker = h("input", { type: "file", multiple: "multiple", hidden: "hidden" });
    picker.addEventListener("change", function() {
      Array.prototype.forEach.call(picker.files, function(file) {
        if (file.size > L.fileMb * 1048576) {
          TK.toast("Attachments can be up to " + L.fileMb + " MB on your plan.", "error");
          return;
        }
        var fr = new FileReader();
        fr.onload = function() {
          d.files.push({ name: file.name, type: file.type, size: file.size, data: String(fr.result).split(",")[1] || "" });
          drawFiles();
        };
        fr.readAsDataURL(file);
      });
      picker.value = "";
    });
    drawFiles();
    var when = h("input", { type: "datetime-local", "aria-label": T("Send later"), value: d.sendAt || "" });
    var laterRow = h("div", { className: "gm-later", hidden: !d.sendAt ? "hidden" : null }, [h("span", { text: "⏱ " + T("Send at") }), when, h("button", { type: "button", className: "gm-link", text: T("Send now instead"), onclick: function() {
      when.value = "";
      d.sendAt = "";
      laterRow.hidden = true;
      sendBtn.textContent = T("Send");
    } })]);
    when.addEventListener("change", function() {
      d.sendAt = when.value;
      sendBtn.textContent = T(when.value ? "Schedule" : "Send");
    });
    var menu = h("div", { className: "gm-menu", hidden: "hidden", role: "menu" }, [h("button", { type: "button", role: "menuitem", text: "⏱ " + T("Schedule send") + (L.extras ? "" : " · Pro"), onclick: function() {
      menu.hidden = true;
      if (!L.extras) {
        planErr({ message: T("Scheduled sending comes with Specialist Pro."), data: { needs: "spec_pro" } });
        return;
      }
      laterRow.hidden = false;
      when.focus();
    } })]);
    var sendBtn = h("button", { type: "button", className: "gm-send", text: T(d.sendAt ? "Schedule" : "Send"), onclick: function() {
      if (!String(d.to || "").trim()) {
        toRow.querySelector("input").focus();
        TK.toast(T("Add at least one recipient."), "error");
        return;
      }
      sendBtn.disabled = true;
      var body = { from: d.from || active[0] && active[0].id, to: d.to, cc: d.cc, bcc: d.bcc, subject: d.subject, text: d.text, replyTo: d.replyTo || null, files: d.files.map(function(f) {
        return { name: f.name, type: f.type, data: f.data };
      }), sendAt: d.sendAt ? new Date(d.sendAt).toISOString() : null };
      TK.api("/api/mail/send", { method: "POST", body }).then(function(r) {
        draft = null;
        if (!inline) wrap.remove();
        TK.toast(T(r.scheduled ? "Scheduled." : "Message sent."), "ok");
        TK.go(r.scheduled ? "#mail/scheduled" : inline ? "#mail/t/" + r.thread : location.hash === "#mail/new" ? "#mail/sent" : location.hash);
      }, function(err) {
        sendBtn.disabled = false;
        planErr(err);
      });
    } });
    var more = h("button", { type: "button", className: "gm-send-more", "aria-label": T("More send options"), "aria-haspopup": "menu", text: "▾", onclick: function() {
      menu.hidden = !menu.hidden;
    } });
    function icon(txt, label, fn, extraCls) {
      return h("button", { type: "button", className: "gm-icon" + (extraCls ? " " + extraCls : ""), title: T(label), "aria-label": T(label), text: txt, onclick: fn });
    }
    var tplSel = null;
    if ((me.settings.templates || []).length) {
      tplSel = h("select", { className: "gm-tpl", "aria-label": T("Insert a template") }, [h("option", { value: "", text: "▤ " + T("Templates") })].concat(me.settings.templates.map(function(t) {
        return h("option", { value: t.id, text: t.name || t.subject || "—" });
      })));
      tplSel.addEventListener("change", function() {
        var t = me.settings.templates.filter(function(x) {
          return x.id === tplSel.value;
        })[0];
        tplSel.value = "";
        if (!t) return;
        if (t.subject && !d.subject) {
          d.subject = t.subject;
          subjRow.querySelector("input").value = t.subject;
        }
        ta.value = t.body + (ta.value ? "\n\n" + ta.value : "");
        d.text = ta.value;
        ta.focus();
      });
    }
    var aiLang = window.PVLang && PVLang.lang === "es" ? "es" : "en";
    var aiBtn = d.replyTo ? icon("✦", "Help me reply", function() {
      if (!L.extras) {
        planErr({ message: T("AI reply help comes with Specialist Pro."), data: { needs: "spec_pro" } });
        return;
      }
      var notes2 = ta.value.split(/\n\nOn .* wrote:\n|\n\n---------- Forwarded/)[0].trim();
      aiBtn.disabled = true;
      aiBtn.classList.add("is-busy");
      TK.api("/api/mail/ai", { method: "POST", body: { replyTo: d.replyTo, notes: notes2, lang: aiLang } }).then(function(r) {
        var rest = ta.value.slice(ta.value.indexOf("\n\nOn ") >= 0 ? ta.value.indexOf("\n\nOn ") : ta.value.length);
        ta.value = r.reply + rest;
        d.text = ta.value;
        aiBtn.disabled = false;
        aiBtn.classList.remove("is-busy");
        TK.toast(T("Draft ready. Read it and make it yours before sending."), "ok");
      }, function(err) {
        aiBtn.disabled = false;
        aiBtn.classList.remove("is-busy");
        TK.toast(err.message, "error");
      });
    }, "gm-ai") : null;
    var langSel = d.replyTo ? h("select", { className: "gm-tpl", "aria-label": T("Reply language") }, [["en", "EN"], ["es", "ES"]].map(function(o) {
      return h("option", { value: o[0], selected: o[0] === aiLang ? "selected" : null, text: o[1] });
    })) : null;
    if (langSel) langSel.addEventListener("change", function() {
      aiLang = langSel.value;
    });
    function discard() {
      if ((d.text || "").trim() && !inline && !window.confirm(T("Discard this draft?"))) return;
      draft = null;
      if (inline) {
        if (d.onCancel) d.onCancel();
        return;
      }
      wrap.remove();
      if (location.hash === "#mail/new") TK.go("#mail");
    }
    var foot = h("div", { className: "gm-foot" }, [h("span", { className: "gm-sendgrp" }, [sendBtn, more, menu]), icon("📎", "Attach files", function() {
      picker.click();
    }), tplSel, aiBtn, langSel, picker, h("span", { className: "gm-spacer" }), icon("🗑", "Discard draft", discard, "gm-trash")]);
    var notes = h("div", { className: "gm-notes small muted" }, [L.footer ? h("p", { text: 'Free addresses add one short line at the end: "Sent from a free Puente VA address". Specialist Pro removes it.' }) : null, L.newUntil && Date.parse(L.newUntil) > Date.now() ? h("p", { text: "New accounts can only reply to people who emailed them first, until " + fmtWhen(L.newUntil) + "." }) : null, h("p", { text: L.sentToday + " / " + L.perDay + " emails sent today. Never send passwords, card or bank numbers by email." })]);
    var titleEl = inline ? null : h("span", { className: "gm-title", text: (d.subject || "").trim() || T("New message") });
    var head = inline ? null : h("div", { className: "gm-head" }, [titleEl, h("span", { className: "gm-head-btns" }, [h("button", { type: "button", title: T("Minimize"), "aria-label": T("Minimize"), text: "–", onclick: function(e) {
      e.stopPropagation();
      wrap.classList.toggle("is-min");
      wrap.classList.remove("is-max");
    } }), h("button", { type: "button", className: "gm-maxbtn", title: T("Full screen"), "aria-label": T("Full screen"), text: "⤢", onclick: function(e) {
      e.stopPropagation();
      wrap.classList.toggle("is-max");
      wrap.classList.remove("is-min");
    } }), h("button", { type: "button", title: T("Save and close"), "aria-label": T("Save and close"), text: "×", onclick: function(e) {
      e.stopPropagation();
      wrap.remove();
      if (location.hash === "#mail/new") TK.go("#mail");
    } })])]);
    if (head) head.addEventListener("click", function() {
      if (wrap.classList.contains("is-min")) wrap.classList.remove("is-min");
    });
    var wrap = h("div", { className: "gm-compose " + (inline ? "is-inline" : "is-float"), role: inline ? null : "dialog", "aria-label": inline ? null : T("New message") }, [head, h("div", { className: "gm-main" }, [fromRow, toRow, ccRow, bccRow, subjRow, ta, fileList, laterRow]), foot, notes]);
    document.addEventListener("click", function(e) {
      if (!menu.hidden && !menu.contains(e.target) && e.target !== more) menu.hidden = true;
    });
    if (inline) pane.appendChild(wrap);
    else {
      document.body.appendChild(wrap);
      setTimeout(function() {
        (String(d.to || "").trim() ? ta : toRow.querySelector("input")).focus();
      }, 30);
    }
  }
  function perksCard() {
    var rows = [["Your address", "first.last@", "+ a short one (ana@)", "+ 3 extra addresses (one per client)"], ['Line "Sent from a free Puente VA address"', "Yes", "Removed", "Removed"], ["Emails you can send a day", "30", "150", "300"], ["Storage", "200 MB · mail kept 12 months", "2 GB · kept forever", "5 GB · kept forever"], ["Largest attachment", "5 MB", "20 MB", "25 MB"], ["Signature with photo and verified badge", "Text only", "✓", "✓"], ["Scheduled send, templates, AI reply help", "—", "✓", "✓"], ["Sorting rules (auto-label, archive)", "—", "—", "✓"]];
    return TK.barCard("What each plan includes", [], [h("div", { className: "tk-table-wrap" }, [h("table", { className: "tk-table tk-mail-perks" }, [h("thead", {}, [h("tr", {}, ["", "Free", "Specialist Pro", "Specialist Premium"].map(function(x) {
      return h("th", { text: x });
    }))]), h("tbody", {}, rows.map(function(r) {
      return h("tr", {}, r.map(function(c, i) {
        return h(i ? "td" : "th", { text: c });
      }));
    }))])])]);
  }
  function settingsView(pane, focus) {
    var s = JSON.parse(JSON.stringify(me.settings)), L = me.limits;
    function save() {
      return TK.api("/api/mail/settings", { method: "PUT", body: s }).then(function(r) {
        me = r;
        s = JSON.parse(JSON.stringify(me.settings));
        TK.toast(T("Saved."), "ok");
      }, function(e) {
        TK.toast(e.message, "error");
      });
    }
    var name = h("input", { type: "text", className: "tk-filter", value: s.displayName, "aria-label": T("Name people see"), "data-no-translate": "" });
    name.addEventListener("input", function() {
      s.displayName = name.value;
    });
    var sig = h("textarea", { rows: 4, className: "tk-ea-msg", "aria-label": T("Signature"), placeholder: "Ana Reyes\nBilingual Executive Assistant (English–Spanish)\n+63 900 000 0000", "data-no-translate": "" });
    sig.value = s.signature;
    sig.addEventListener("input", function() {
      s.signature = sig.value;
    });
    function check(key, label, locked) {
      var c = h("input", { type: "checkbox", checked: !!s[key], disabled: locked ? "disabled" : null });
      c.addEventListener("change", function() {
        s[key] = c.checked;
      });
      return h("label", { className: "tk-check" }, [c, h("span", { text: T(label) }), locked ? proTag() : null]);
    }
    pane.appendChild(TK.barCard("You", [TK.btn("Save", save, "btn btn-primary btn-sm")], [h("label", { className: "tk-mail-field" }, [h("span", { className: "small muted", text: T("Name people see") }), name]), h("label", { className: "tk-mail-field" }, [h("span", { className: "small muted", text: T("Signature (added to every email you send)") }), sig]), check("sigPhoto", "Show my approved profile photo in my signature", !L.extras), check("sigBadge", 'Show "✓ Verified bilingual specialist on Puente VA" (after your ID is verified)', !L.extras), check("notify", "Notify me about new email (bell and phone)")]));
    var addrBox = h("div");
    me.addresses.forEach(function(a) {
      addrBox.appendChild(h("div", { className: "tk-mail-addr" }, [h("strong", { "data-no-translate": "", text: a.email }), h("span", { className: "small muted", text: T(a.kind === "main" ? "Main address" : a.kind === "handle" ? "Short address" : "Extra address") + (a.label ? " · " : "") }, a.label ? [h("span", { "data-no-translate": "", text: a.label })] : []), a.status === "off" ? h("span", { className: "tk-tag", text: T("Off") }) : null, a.kind !== "main" ? h("span", { className: "tk-mail-addr-acts" }, [TK.btn(a.status === "off" ? "Turn on" : "Turn off", function() {
        TK.api("/api/mail/addresses/" + a.id, { method: "PATCH", body: { status: a.status === "off" ? "active" : "off" } }).then(function(r) {
          me = r;
          TK.go("#mail/settings");
        }, planErr);
      }, "btn-link"), TK.btn("Remove", function() {
        if (!window.confirm(T("Remove this address? Email sent to it will bounce."))) return;
        TK.api("/api/mail/addresses/" + a.id, { method: "PATCH", body: { remove: true } }).then(function(r) {
          me = r;
          TK.go("#mail/settings");
        }, planErr);
      }, "btn-link")]) : null]));
    });
    function adder(kind, label, needLabel) {
      var i = h("input", { type: "text", className: "tk-filter tk-mail-local", placeholder: kind === "handle" ? "ana" : "ana.forclient", "aria-label": T(label), "data-no-translate": "" });
      var l = needLabel ? h("input", { type: "text", className: "tk-filter", placeholder: T("What it's for (e.g. a client's name)"), "aria-label": T("What it's for") }) : null;
      return h("div", { className: "tk-mail-pick" }, [i, h("span", { className: "tk-mail-dom", "data-no-translate": "", text: "@" + me.domain }), l, TK.btn(label, function() {
        TK.api("/api/mail/addresses", { method: "POST", body: { kind, local: i.value.trim().toLowerCase(), label: l ? l.value : "" } }).then(function(r) {
          me = r;
          TK.toast(T("Address added."), "ok");
          TK.go("#mail/settings");
        }, planErr);
      }, "btn btn-secondary btn-sm")]);
    }
    var hasHandle = me.addresses.some(function(a) {
      return a.kind === "handle";
    }), aliases = me.addresses.filter(function(a) {
      return a.kind === "alias";
    }).length;
    pane.appendChild(TK.barCard("Your addresses", [], [addrBox, L.handle ? hasHandle ? null : h("div", {}, [h("p", { className: "tk-label", text: T("Add a short address") }), adder("handle", "Add short address")]) : h("p", { className: "small muted" }, [T("Short addresses like ana@ come with Specialist Pro."), " ", proTag()]), L.aliases ? aliases < L.aliases ? h("div", {}, [h("p", { className: "tk-label", text: "Add an extra address (" + aliases + " / " + L.aliases + ")" }), adder("alias", "Add address", true)]) : null : h("p", { className: "small muted" }, [T("Extra addresses, one per client, come with Specialist Premium."), " ", proTag("Premium")]), h("p", { className: "small muted", text: "Everything sent to any of your addresses arrives in this one inbox. When you reply, it goes out from the address it came to." })]));
    var tplBox = h("div");
    function drawTpl() {
      TK.clear(tplBox);
      s.templates.forEach(function(t, i) {
        var n = h("input", { type: "text", className: "tk-filter", value: t.name, placeholder: T("Template name"), "aria-label": T("Template name"), "data-no-translate": "" });
        var sj = h("input", { type: "text", className: "tk-filter", value: t.subject, placeholder: T("Subject (optional)"), "aria-label": T("Subject"), "data-no-translate": "" });
        var b = h("textarea", { rows: 4, className: "tk-ea-msg", "aria-label": T("Template text"), "data-no-translate": "" });
        b.value = t.body;
        n.addEventListener("input", function() {
          t.name = n.value;
        });
        sj.addEventListener("input", function() {
          t.subject = sj.value;
        });
        b.addEventListener("input", function() {
          t.body = b.value;
        });
        tplBox.appendChild(h("div", { className: "tk-mail-tpl" }, [h("div", { className: "tk-add-row", style: "margin:0" }, [n, sj, h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
          s.templates.splice(i, 1);
          drawTpl();
        } })]), b]));
      });
    }
    drawTpl();
    pane.appendChild(TK.barCard("Templates", L.extras ? [TK.btn("+ " + T("Add template"), function() {
      s.templates.push({ id: TK.uid(), name: "", subject: "", body: "" });
      drawTpl();
    }), TK.btn("Save", save, "btn btn-primary btn-sm")] : [proTag()], L.extras ? [h("p", { className: "small muted", text: 'Answers you send often (rates, availability, introductions). Insert them from "Insert a template" when writing.' }), tplBox] : [h("p", { className: "small muted", text: "Save answers you send often and insert them in one click. Comes with Specialist Pro, with scheduled send and AI reply help." })]));
    var ruleBox = h("div");
    function drawRules() {
      TK.clear(ruleBox);
      s.rules.forEach(function(r, i) {
        var c = h("input", { type: "text", className: "tk-filter", value: r.contains, placeholder: T("contains…"), "aria-label": T("contains"), "data-no-translate": "" });
        c.addEventListener("input", function() {
          r.contains = c.value;
        });
        var lb = h("input", { type: "text", className: "tk-filter", value: r.label || "", placeholder: T("Label (optional)"), "aria-label": T("Label"), "data-no-translate": "" });
        lb.addEventListener("input", function() {
          r.label = lb.value;
        });
        ruleBox.appendChild(h("div", { className: "tk-add-row tk-mail-rule" }, [h("span", { className: "small", text: T("If") }), TK.cell(r.field, function(v) {
          r.field = v;
        }, { label: "Field", options: [["from", T("the sender")], ["subject", T("the subject")], ["to", T("the address it came to")]] }), c, h("span", { className: "small", text: T("then") }), TK.cell(r.action, function(v) {
          r.action = v;
        }, { label: "Action", options: [["label", T("label it")], ["archive", T("skip the inbox (Archive)")], ["star", T("star it")], ["read", T("mark it read")], ["spam", T("send to Spam")]] }), lb, h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
          s.rules.splice(i, 1);
          drawRules();
        } })]));
      });
    }
    drawRules();
    pane.appendChild(TK.barCard("Sorting rules", L.rules ? [TK.btn("+ " + T("Add rule"), function() {
      s.rules.push({ id: TK.uid(), field: "from", contains: "", action: "label", label: "" });
      drawRules();
    }), TK.btn("Save", save, "btn btn-primary btn-sm")] : [proTag("Premium")], L.rules ? [h("p", { className: "small muted", text: 'New email is checked against these rules in order; the first match wins. Example: if the address it came to contains "maria", label it "Maria".' }), ruleBox] : [h("p", { className: "small muted", text: "Label, archive or star new email automatically, for example one label per client. Comes with Specialist Premium." })]));
    var bl = h("textarea", { rows: 3, className: "tk-ea-msg", "aria-label": T("Blocked senders"), placeholder: "spammer@example.com\n@spam-domain.com", "data-no-translate": "" });
    bl.value = (s.blocked || []).join("\n");
    bl.addEventListener("input", function() {
      s.blocked = bl.value.split(/[\n,]+/).map(function(x) {
        return x.trim();
      }).filter(Boolean);
    });
    pane.appendChild(TK.barCard("Blocked senders", [TK.btn("Save", save, "btn btn-primary btn-sm")], [h("p", { className: "small muted", text: "One per line: an email address, or @domain.com for everyone at that domain. Their emails are refused." }), bl]));
    var planBox = h("div", { id: "mail-plan" }, [h("p", { className: "muted small", text: T("Loading…") })]);
    pane.appendChild(TK.barCard("Your plan", [], [planBox]));
    pane.appendChild(perksCard());
    TK.api("/api/toolkit/spec-plan").then(function(r) {
      TK.clear(planBox).appendChild(TK.planCard(r.plan, function() {
        load().then(function() {
          TK.go("#mail/settings/plan");
        });
      }));
      if (focus === "plan") planBox.scrollIntoView({ behavior: "smooth", block: "start" });
    }, function() {
      TK.clear(planBox);
    });
  }
})();
