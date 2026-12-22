"use strict";
(() => {
  function api(path, options) {
    options = options || {};
    var init = { method: options.method || "GET", credentials: "same-origin", headers: { "X-PV-TZ": (function() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      } catch (e) {
        return "";
      }
    })() } };
    if (options.body !== void 0) {
      init.headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(options.body);
    }
    return fetch(path, init).then(function(res) {
      return res.json().catch(function() {
        return {};
      }).then(function(data) {
        if (!res.ok) {
          var err = new Error(data.message || "Something went wrong. Please try again.");
          err.status = res.status;
          err.data = data;
          if (data.error === "plan_required" && window.PVPlanPrompt && !/^spec_/.test(data.needs || "")) {
            window.PVPlanPrompt(data);
            err.message = "";
            err.planHandled = true;
          }
          throw err;
        }
        return data;
      });
    });
  }
  window.PV = { api };
  function openPlans() {
    var shell = null;
    try {
      shell = window.top && window.top.PVShell;
    } catch (e) {
    }
    if (shell) shell.open("/plans");
    else location.href = "dashboard.html?view=" + encodeURIComponent("/plans");
  }
  window.PVOpenPlans = openPlans;
  window.PVPlanPrompt = function(data) {
    var T = function(x) {
      return window.PVLang && PVLang.t ? PVLang.t(x) : x;
    };
    var old = document.querySelector("[data-plan-prompt]");
    if (old) old.remove();
    var d = document.createElement("dialog");
    d.className = "upgrade-dialog plan-prompt";
    d.setAttribute("data-plan-prompt", "");
    d.setAttribute("aria-labelledby", "plan-prompt-title");
    d.innerHTML = '<form method="dialog" class="upgrade-close-form"><button class="dialog-close" aria-label="Close">×</button></form>' + (data.needs === "premium" ? '<span class="eyebrow">Premium</span><h2 id="plan-prompt-title">Included in Premium</h2><p class="muted" data-pp-msg></p><ul class="check-list small"><li>Team access with roles</li><li>Unlimited live jobs and Featured jobs</li><li>Shortlists, saved searches and specialist alerts</li></ul>' : '<span class="eyebrow">Pro</span><h2 id="plan-prompt-title">Included in Pro</h2><p class="muted" data-pp-msg></p><ul class="check-list small"><li>Up to 10 live jobs, no daily limits</li><li>Reports and automations</li><li>Branded offers and the full HR Desk</li></ul>') + '<div class="upgrade-actions" data-pp-actions></div><p class="small muted" data-pp-note></p>';
    d.querySelector("[data-pp-msg]").textContent = data.message || "";
    document.body.appendChild(d);
    var actions = d.querySelector("[data-pp-actions]");
    function btn(text, cls, fn) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.textContent = text;
      b.addEventListener("click", fn);
      actions.appendChild(b);
      return b;
    }
    api("/api/employer/plan").then(function(p) {
      var premium = data.needs === "premium", trial = premium ? p.premiumTrial : p.trial;
      if (trial && trial.available && !trial.active) {
        var t = btn(premium ? "Try Premium free for 7 days" : "Try Pro free for 7 days", "btn btn-primary", function() {
          t.disabled = true;
          api("/api/employer/plan/trial", { method: "POST", body: { plan: premium ? "premium" : "pro" } }).then(function() {
            d.close();
            toast(premium ? "Your 7-day Premium trial has started." : "Your 7-day Pro trial has started.", "ok");
            setTimeout(function() {
              location.reload();
            }, 900);
          }, function(err) {
            t.disabled = false;
            d.querySelector("[data-pp-note]").textContent = err.message;
          });
        });
        d.querySelector("[data-pp-note]").textContent = T("No card needed. After 7 days you're back on Free unless you choose Pro; nothing is deleted.");
      }
      btn("See plans", trial && trial.available && !trial.active ? "btn btn-secondary" : "btn btn-primary", function() {
        d.close();
        openPlans();
      });
      btn("Not now", "btn-link", function() {
        d.close();
      });
    }, function() {
      btn("See plans", "btn btn-primary", function() {
        d.close();
        openPlans();
      });
    });
    if (d.showModal) d.showModal();
    else d.setAttribute("open", "");
  };
  var WA_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.1-4.2A8.5 8.5 0 1 1 20.5 12z"/><path d="M9 8.8c.3 1.9 1.8 4.2 4.2 5.4l1.3-1.1 2 .9-.4 1.6c-3.6.4-7.5-3.3-7.8-7l1.5-.6.9 2-.9.9" stroke-width="1.4"/></svg>';
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      if (attrs[k] === null || attrs[k] === void 0) return;
      if (k === "text") node.textContent = attrs[k];
      else if (k === "className") node.className = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function(c) {
      if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }
  function toast(message, kind) {
    var box = $("[data-toast]");
    if (!box || !message) return;
    box.textContent = message;
    box.className = "toast" + (kind ? " toast-" + kind : "");
    box.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(function() {
      box.hidden = true;
    }, 6e3);
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var locale = window.PVLang && window.PVLang.lang === "es" ? "es" : void 0;
    return new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
  }
  function query(name) {
    return new URLSearchParams(location.search).get(name);
  }
  function safeNext() {
    var next = query("next") || "";
    return /^[a-z-]+\.html$/.test(next) ? next : null;
  }
  function homeFor(user) {
    if (!user) return "login.html";
    if (user.role === "worker") return "profile.html";
    return "dashboard.html";
  }
  function toShell(role) {
    var f = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "");
    if ((window.PVShellPages || []).indexOf(f) === -1 || ["hire", "career", "jobs", "apply"].indexOf(f) !== -1) return false;
    var home = role === "worker" ? "profile.html" : "dashboard.html";
    location.replace(home + "?view=" + encodeURIComponent(location.pathname + location.search + location.hash));
    return true;
  }
  window.PVToShell = toShell;
  function requireRole(roles, page2) {
    return api("/api/me").then(function(me) {
      if (roles.indexOf(me.user.role) === -1) {
        location.replace(homeFor(me.user));
        throw new Error("redirect");
      }
      if ((me.user.role === "employer" || me.user.role === "worker") && !window.PVEmbedded && toShell(me.user.role)) throw new Error("redirect");
      var email = $("[data-user-email]");
      if (email) email.textContent = me.user.email;
      window.PVMe = me.user;
      return me;
    }, function(err) {
      if (err.status === 401) location.replace("login.html?next=" + page2 + (roles[0] === "worker" ? "&role=worker" : ""));
      throw err;
    });
  }
  function wireLogout() {
    var btn = $("[data-logout]");
    if (btn) btn.addEventListener("click", function() {
      api("/api/auth/logout", { method: "POST", body: {} }).finally(function() {
        location.href = "login.html";
      });
    });
    if (btn && !window.PVEmbedded) initBell(btn);
  }
  function initBell(logoutBtn) {
    if ($("[data-bell]")) return;
    var count = el("span", { className: "bell-count", hidden: "hidden" });
    var icon = el("span", { className: "bell-icon", "aria-hidden": "true" });
    icon.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>';
    var bell = el("button", { type: "button", className: "bell-btn", "data-bell": "", "aria-label": "Notifications", "aria-expanded": "false", "aria-haspopup": "true" }, [icon, count]);
    var list = el("ul", { className: "bell-list" });
    var pushBox = el("div", { className: "bell-push" });
    var markAll = el("button", { type: "button", className: "btn-link small", text: "Mark all as read" });
    var panel = el("div", { className: "bell-panel", hidden: "hidden", role: "dialog", "aria-label": "Notifications" }, [el("div", { className: "bell-head" }, [el("strong", { text: "Notifications" }), markAll]), list, pushBox]);
    var wrap = el("div", { className: "bell-wrap" }, [bell, panel]);
    logoutBtn.parentNode.insertBefore(wrap, logoutBtn);
    var data = null;
    function load() {
      return api("/api/notifications").then(function(d) {
        data = d;
        count.hidden = !d.unread;
        count.textContent = d.unread > 9 ? "9+" : String(d.unread);
        try {
          if (navigator.setAppBadge) {
            if (d.unread) navigator.setAppBadge(d.unread);
            else navigator.clearAppBadge();
          }
        } catch (e) {
        }
        bell.setAttribute("aria-label", d.unread ? "Notifications, " + d.unread + " unread" : "Notifications");
        if (!panel.hidden) render();
      }).catch(function(err) {
        if (err.status === 401) {
          wrap.remove();
          clearInterval(timer);
        }
      });
    }
    function render() {
      list.innerHTML = "";
      if (!data || !data.items.length) list.appendChild(el("li", { className: "bell-empty small muted", text: "No notifications yet." }));
      (data ? data.items : []).forEach(function(n) {
        var a = el("a", { className: "bell-item" + (n.read ? "" : " is-unread"), href: n.url || "#" }, [el("span", { className: "bell-title", text: n.title }), n.body ? el("span", { className: "bell-body small muted", text: n.body }) : null, el("span", { className: "bell-time small muted", text: fmtDate(n.createdAt) })]);
        a.addEventListener("click", function() {
          if (!n.read) api("/api/notifications/read", { method: "POST", body: { ids: [n.id] } }).catch(function() {
          });
        });
        list.appendChild(el("li", {}, [a]));
      });
      renderPush();
    }
    function open(show) {
      panel.hidden = !show;
      bell.setAttribute("aria-expanded", String(show));
      if (show) render();
    }
    bell.addEventListener("click", function(e) {
      e.stopPropagation();
      open(panel.hidden);
    });
    document.addEventListener("click", function(e) {
      if (!panel.hidden && !wrap.contains(e.target)) open(false);
    });
    document.addEventListener("keydown", function(e) {
      if (e.key === "Escape" && !panel.hidden) {
        open(false);
        bell.focus();
      }
    });
    markAll.addEventListener("click", function() {
      api("/api/notifications/read", { method: "POST", body: { all: true } }).then(load).catch(function() {
      });
    });
    function pushSupport() {
      if (IN_APP) return "app";
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return /iPhone|iPad/.test(navigator.userAgent) ? "ios-browser" : "none";
      }
      return Notification.permission === "denied" ? "blocked" : "ok";
    }
    function renderPush() {
      pushBox.innerHTML = "";
      if (!data || !data.push.available) return;
      var s = pushSupport();
      if (s === "app") {
        pushBox.appendChild(el("p", { className: "small muted", text: "Phone notifications for the app are coming soon. Everything shows here meanwhile." }));
        return;
      }
      if (s === "ios-browser") {
        pushBox.appendChild(el("p", { className: "small muted", text: "On iPhone: add Puente VA to your Home Screen (Share → Add to Home Screen), open it from there, then turn on notifications here." }));
        return;
      }
      if (s === "none") return;
      if (s === "blocked") {
        pushBox.appendChild(el("p", { className: "small muted", text: "Notifications are blocked for this site. Allow them in your browser settings to get them on this device." }));
        return;
      }
      navigator.serviceWorker.ready.then(function(reg) {
        return reg.pushManager.getSubscription();
      }).then(function(sub) {
        pushBox.innerHTML = "";
        if (sub) {
          var off = el("button", { type: "button", className: "btn-link small", text: "Turn off" });
          off.addEventListener("click", function() {
            api("/api/push/unsubscribe", { method: "POST", body: { endpoint: sub.endpoint } }).catch(function() {
            });
            sub.unsubscribe().then(renderPush);
          });
          var test = el("button", { type: "button", className: "btn btn-secondary btn-sm btn-block", text: "Send me a test notification" });
          test.addEventListener("click", function() {
            test.disabled = true;
            api("/api/notifications/test", { method: "POST", body: {} }).then(function(r) {
              toast(r.sent ? "Test sent. It should appear on your device in a few seconds." : "The test reached your bell, but no device accepted it. Turn notifications off and on again.", r.sent ? "ok" : "error");
              load();
            }).catch(function(err) {
              toast(err.message, "error");
            }).finally(function() {
              setTimeout(function() {
                test.disabled = false;
              }, 3e3);
            });
          });
          pushBox.appendChild(el("p", { className: "small" }, [el("span", { text: "Notifications are on for this device." }), " ", off]));
          pushBox.appendChild(test);
        } else {
          var on = el("button", { type: "button", className: "btn btn-secondary btn-sm btn-block", text: "Turn on notifications on this device" });
          on.addEventListener("click", function() {
            on.disabled = true;
            enablePush().then(renderPush, function(err) {
              on.disabled = false;
              toast(err.message || "Couldn't turn on notifications.", "error");
            });
          });
          pushBox.appendChild(on);
        }
      }).catch(function() {
      });
    }
    function enablePush() {
      return Notification.requestPermission().then(function(p) {
        if (p !== "granted") throw new Error("Notifications weren't allowed.");
        return navigator.serviceWorker.register("/sw.js").then(function() {
          return navigator.serviceWorker.ready;
        });
      }).then(function(reg) {
        return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToBytes(data.push.publicKey) });
      }).then(function(sub) {
        return api("/api/push/subscribe", { method: "POST", body: sub.toJSON() });
      }).then(function() {
        toast("Notifications are on for this device.", "ok");
      });
    }
    function urlB64ToBytes(s) {
      var b = atob((s + "===".slice((s.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
      var out = new Uint8Array(b.length);
      for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
      return out;
    }
    load();
    var timer = setInterval(function() {
      if (!document.hidden) load();
    }, Math.round(12e4 * (0.8 + Math.random() * 0.4)));
    document.addEventListener("visibilitychange", function() {
      if (!document.hidden) load();
    });
  }
  function showFieldError(input, message) {
    var field = input.closest("[data-field]");
    var err = field && field.querySelector(".field-error");
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    if (err) {
      err.textContent = message || "";
      err.classList.toggle("is-visible", !!message);
    }
  }
  function readPending(key) {
    try {
      return JSON.parse(sessionStorage.getItem(key) || "null");
    } catch (e) {
      return null;
    }
  }
  function clearPending(key) {
    try {
      sessionStorage.removeItem(key);
    } catch (e) {
    }
  }
  var IN_APP = /PuenteVA-App/.test(navigator.userAgent || "");
  function nativeShare(title, url) {
    var cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    if (IN_APP && cap) {
      cap.share({ title, url, dialogTitle: title }).catch(function() {
      });
      return true;
    }
    if (navigator.share) {
      navigator.share({ title, url }).catch(function() {
      });
      return true;
    }
    return false;
  }
  function money(cents) {
    return "US$" + (Number(cents || 0) / 100).toFixed(2);
  }
  function confirmEmail() {
    return new Promise(function(resolve) {
      var done = false;
      var code = el("input", { id: "ce-code", type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", pattern: "[0-9]*", required: "required" });
      var error = el("p", { className: "field-error" });
      var sentTo = el("p", { className: "muted" });
      var submit = el("button", { type: "submit", className: "btn btn-primary btn-block", text: "Confirm and publish" });
      var resend = el("button", { type: "button", className: "btn-link small", text: "Send a new code" });
      var form = el("form", { novalidate: "novalidate" }, [el("div", { className: "field" }, [el("label", { for: "ce-code", text: "6-digit code" }), code, error]), submit, el("p", { className: "small" }, [resend])]);
      var dialog = el("dialog", { className: "upgrade-dialog", "aria-labelledby": "ce-title" }, [el("form", { method: "dialog", className: "upgrade-close-form" }, [el("button", { className: "dialog-close", "aria-label": "Close", text: "×" })]), el("span", { className: "eyebrow", text: "Confirm your email" }), el("h2", { id: "ce-title", text: "Check your email" }), sentTo, el("p", { className: "small muted", text: "This keeps fake accounts off Puente VA. You only do it once." }), form]);
      document.body.appendChild(dialog);
      function send() {
        resend.disabled = true;
        return api("/api/employer/email-code", { method: "POST", body: {} }).then(function(res) {
          sentTo.textContent = "We sent a 6-digit code to your account email. Enter it to publish your job.";
          if (res.devCode) toast("Local test code: " + res.devCode, "ok");
        }).catch(function(err) {
          toast(err.message, "error");
        }).finally(function() {
          resend.disabled = false;
        });
      }
      resend.addEventListener("click", send);
      form.addEventListener("submit", function(e) {
        e.preventDefault();
        error.textContent = "";
        submit.disabled = true;
        api("/api/employer/email-confirm", { method: "POST", body: { code: code.value } }).then(function() {
          done = true;
          toast("Email confirmed.", "ok");
          dialog.close();
        }).catch(function(err) {
          error.textContent = err.message;
          code.focus();
        }).finally(function() {
          submit.disabled = false;
        });
      });
      dialog.addEventListener("close", function() {
        dialog.remove();
        resolve(done);
      });
      var other = $("dialog[open]");
      if (other) other.close();
      dialog.showModal();
      code.focus();
      send();
    });
  }
  function matchBadge(score) {
    var level = score >= 80 ? "strong" : score >= 60 ? "good" : "partial";
    return el("span", { className: "result-badge match-badge is-" + level, text: score + "% match" });
  }
  function matchSummary(m, haveLabel) {
    function items(list) {
      var out = [];
      list.forEach(function(x, i) {
        if (i) out.push(", ");
        out.push(el("span", { text: x }));
      });
      return out;
    }
    var rows = [el("p", { className: "match-score" }, [matchBadge(m.score)])];
    if (m.have && m.have.length) rows.push(el("p", { className: "small match-have" }, [el("strong", { text: haveLabel + ":" }), " "].concat(items(m.have))));
    if (m.missing && m.missing.length) rows.push(el("p", { className: "small match-missing" }, [el("strong", { text: "Missing:" }), " "].concat(items(m.missing))));
    return el("div", { className: "match-box" }, rows);
  }
  var TOPUP_AMOUNTS = [10, 25, 50, 100];
  function openFunds(info) {
    info = info || {};
    var dialog = $("[data-upgrade-dialog]");
    if (!dialog) return;
    var titles = { sponsor: "Add funds to sponsor your job", manual: "Add funds", plan: "Add funds to start Pro" };
    var messages = { sponsor: "Sponsored jobs are paid per click from your balance. Add funds and your sponsored jobs start showing again right away.", manual: "Your balance pays for Pro and for clicks on sponsored jobs. Replying to applicants is always free.", plan: "Pro is paid from your balance. Add funds, then choose Pro again." };
    $("[data-upgrade-title]").textContent = titles[info.reason] || titles.manual;
    $("[data-upgrade-message]").textContent = messages[info.reason] || messages.manual;
    var box = $("[data-upgrade-options]");
    box.innerHTML = "";
    box.classList.add("is-funds");
    var secondary = $("[data-upgrade-secondary]");
    secondary.innerHTML = "";
    box.appendChild(el("p", { className: "muted small", text: "Loading…" }));
    var other = $("dialog[open]");
    if (other && other !== dialog) other.close();
    dialog.showModal();
    api("/api/employer/wallet").then(function(res) {
      var w = res.wallet;
      var amount = TOPUP_AMOUNTS[1];
      box.innerHTML = "";
      var balance = el("p", { className: "funds-balance" }, ["Balance: ", el("strong", { text: money(w.balanceCents) })]);
      var picks = el("div", { className: "funds-amounts", role: "group", "aria-label": "Amount" });
      var custom = el("input", { type: "number", min: "5", max: "1000", step: "1", inputmode: "decimal", className: "funds-custom", "aria-label": "Other amount in US dollars", placeholder: "Other" });
      var php = el("p", { className: "small muted funds-php" });
      function sync() {
        Array.prototype.forEach.call(picks.querySelectorAll("button"), function(b) {
          var on = Number(b.getAttribute("data-amount")) === amount && !custom.value;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        php.textContent = amount >= 5 ? "You'll be charged " + money(amount * 100) + "." : "Enter at least US$5.";
      }
      TOPUP_AMOUNTS.forEach(function(a) {
        var b = el("button", { type: "button", className: "filter-pill", "data-amount": String(a), text: "US$" + a });
        b.addEventListener("click", function() {
          amount = a;
          custom.value = "";
          sync();
        });
        picks.appendChild(b);
      });
      picks.appendChild(custom);
      custom.addEventListener("input", function() {
        amount = Number(custom.value) || 0;
        sync();
      });
      var pay = el("button", { type: "button", className: "btn btn-primary btn-block", text: "Pay with PayPal or card" });
      pay.addEventListener("click", function() {
        if (amount < 5 || amount > 1e3) {
          toast("Choose an amount between US$5 and US$1,000.", "error");
          return;
        }
        pay.disabled = true;
        api("/api/employer/topups", { method: "POST", body: { amount } }).then(function(r) {
          location.href = r.checkoutUrl;
        }).catch(function(err) {
          toast(err.message, "error");
          pay.disabled = false;
        });
      });
      var request = el("button", { type: "button", className: "btn btn-primary btn-block", text: "Request a top-up" });
      request.addEventListener("click", function() {
        if (amount < 5 || amount > 1e3) {
          toast("Choose an amount between US$5 and US$1,000.", "error");
          return;
        }
        request.disabled = true;
        api("/api/employer/topup-request", { method: "POST", body: { amount } }).then(function(r) {
          dialog.close();
          toast(r.message, "ok");
        }).catch(function(err) {
          toast(err.message, "error");
        }).finally(function() {
          request.disabled = false;
        });
      });
      var disclosure = el("p", { className: "small funds-disclosure", text: "You're charged in US dollars through PayPal. Pay with your PayPal account or a debit or credit card; in many countries you don't need a PayPal account. If your card isn't in US dollars, your bank may add a conversion fee." });
      if (IN_APP) {
        $("[data-upgrade-message]").textContent = messages[info.reason] || messages.manual;
        box.appendChild(el("div", { className: "funds-box" }, [balance, el("p", { className: "small funds-disclosure", text: "Adding funds isn't available in the app. Your balance updates here automatically when funds are added to your account." })]));
        return;
      }
      box.appendChild(el("div", { className: "funds-box" }, [balance, el("p", { className: "group-label", text: "How much to add?" }), picks, php, disclosure, w.paymentsEnabled ? pay : el("p", { className: "small muted", text: "Online payments open soon. For now, request a top-up and we'll email you how to pay by PayPal or bank transfer." }), w.paymentsEnabled ? el("p", { className: "small muted", text: "Funds are added to your balance as soon as PayPal confirms the payment, usually within seconds. You'll get a receipt by email." }) : request]));
      sync();
    }).catch(function(err) {
      box.innerHTML = "";
      box.appendChild(el("p", { className: "small", text: err.message }));
    });
  }
  function handleFunds(err, extra) {
    if (err && err.status === 402 && err.data && err.data.error === "funds_required") {
      var info = {};
      Object.keys(err.data).forEach(function(k) {
        info[k] = err.data[k];
      });
      Object.keys(extra || {}).forEach(function(k) {
        info[k] = extra[k];
      });
      openFunds(info);
      return true;
    }
    return false;
  }
  function openCompose(target) {
    var dialog = $("[data-compose-dialog]");
    if (!dialog) return;
    $("[data-compose-title]").textContent = "Message " + target.name;
    var credit = $("[data-compose-credit]");
    credit.textContent = (target.conversationId ? "You're already in touch with " + target.name + ". Messages are free." : "Messaging is free.") + " Don't share passwords or customers' personal details.";
    if (!target.conversationId && target.why !== "applied") api("/api/employer/plan").then(function(p) {
      if (p.plan !== "free") return;
      var left = Math.max(0, p.freeLimits.chatsPerMonth - p.usage.chatsThisMonth);
      credit.textContent = trx("Free plan: starting a chat with a specialist who didn't apply uses 1 of your 3 new chats this month.") + " " + left + " " + trx(left === 1 ? "left." : "left this month.") + " " + trx("Don't share passwords or customers' personal details.");
    }, function() {
    });
    var form = $("[data-compose-form]");
    var textarea = form.elements.body;
    textarea.value = "";
    showFieldError(textarea, "");
    form.onsubmit = function(e) {
      e.preventDefault();
      var text = textarea.value.trim();
      if (!text) {
        showFieldError(textarea, "Write a message first.");
        textarea.focus();
        return;
      }
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      api("/api/conversations", { method: "POST", body: { worker_id: target.workerId, body: text, job_id: target.jobId || null } }).then(function(res) {
        location.href = "messages.html?c=" + encodeURIComponent(res.conversationId);
      }).catch(function(err) {
        if (handleFunds(err, { name: target.name })) return;
        showFieldError(textarea, err.message);
      }).finally(function() {
        btn.disabled = false;
      });
    };
    var other = $("dialog[open]");
    if (other && other !== dialog) other.close();
    dialog.showModal();
    textarea.focus();
  }
  function messageAction(target, contact, large) {
    contact = contact || {};
    if (target.conversationId || contact.conversationId) {
      var cid = target.conversationId || contact.conversationId;
      return el("a", { className: "btn btn-secondary" + (large ? "" : " btn-sm"), href: "messages.html?c=" + encodeURIComponent(cid), text: "Open conversation" });
    }
    var label = large ? "Message " + target.name : "Message";
    var btn = el("button", { type: "button", className: "btn btn-primary" + (large ? "" : " btn-sm"), text: label });
    btn.addEventListener("click", function() {
      openCompose({ workerId: target.workerId, name: target.name, jobId: target.jobId, why: contact.why || target.why });
    });
    return btn;
  }
  function swipeHints(row) {
    var host = row.parentNode;
    if (!host) return;
    if (!host.classList.contains("dash-swipe")) host.classList.add("dash-swipe");
    Array.prototype.forEach.call(host.querySelectorAll(":scope > .dash-more"), function(x) {
      x.remove();
    });
    function mk(dir) {
      var b = el("button", { type: "button", className: "dash-more is-" + dir, "aria-label": trx(dir === "left" ? "Show the numbers on the left" : "Show the numbers on the right") }, [el("span", { className: "dash-more-ic", "aria-hidden": "true", text: dir === "left" ? "‹" : "›" })]);
      b.addEventListener("click", function() {
        row.scrollBy({ left: (dir === "left" ? -1 : 1) * Math.max(120, row.clientWidth * 0.6), behavior: "smooth" });
      });
      host.appendChild(b);
      return b;
    }
    var L = mk("left"), R = mk("right");
    function upd() {
      var max = row.scrollWidth - row.clientWidth;
      L.classList.toggle("is-on", row.scrollLeft > 4);
      R.classList.toggle("is-on", max > 4 && row.scrollLeft < max - 4);
      [L, R].forEach(function(b) {
        b.style.top = row.offsetTop + "px";
        b.style.height = row.offsetHeight + "px";
      });
    }
    row.addEventListener("scroll", upd, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(upd).observe(row);
    upd();
    requestAnimationFrame(upd);
  }
  function refreshUnread() {
    var badges = document.querySelectorAll("[data-unread]");
    if (!badges.length) return;
    api("/api/conversations-unread").then(function(res) {
      badges.forEach(function(badge) {
        badge.textContent = res.unread > 99 ? "99+" : String(res.unread);
        badge.hidden = !res.unread;
        badge.setAttribute("aria-label", res.unread + " unread");
      });
    }).catch(function() {
    });
  }
  document.querySelectorAll("dialog").forEach(function(d) {
    d.addEventListener("click", function(e) {
      if (e.target === d) d.close();
    });
  });
  var SKILL_LABELS = { translationEsEn: "Translation ES → EN", translationEnEs: "Translation EN → ES", interpretation: "Interpretation-ready" };
  var PILLAR_SHORT = { "Construction Operations & Project Admin": "Operations & Project Admin", "Estimating Support & Financial Admin": "Estimating & Financial Admin" };
  function chips(items, cls) {
    if (!items || !items.length) return null;
    return el("ul", { className: "chip-list " + (cls || "") }, items.map(function(t) {
      return el("li", { text: t });
    }));
  }
  function languageBlock(a, p) {
    p = p || {};
    var extra = [];
    if (p.constructionSpanish) extra.push("Construction Spanish");
    (p.varieties || []).forEach(function(v) {
      extra.push(v + " Spanish");
    });
    var voice = p.voice && (p.voice.en || p.voice.es) ? el("div", { className: "voice-play" }, [el("span", { className: "small muted", text: "🔊 Hear them:" })].concat([["en", "EN"], ["es", "ES"]].filter(function(L) {
      return p.voice[L[0]];
    }).map(function(L) {
      return el("span", { className: "voice-play" }, [el("span", { className: "lang-tag " + L[0], text: L[1] }), el("audio", { controls: "", preload: "none", src: p.voice[L[0]] })]);
    }))) : null;
    if (!a) return el("div", { className: "lang-results" }, [el("p", { className: "small muted", text: "Language assessment pending" }), extra.length ? chips(extra) : null, voice]);
    var skills = Object.keys(SKILL_LABELS).filter(function(k) {
      return a[k];
    }).map(function(k) {
      return SKILL_LABELS[k];
    });
    return el("div", { className: "lang-results" }, [el("p", { className: "lang-line" }, [el("span", { className: "lang-tag en", text: "EN" }), " " + (a.english || "—")]), el("p", { className: "lang-line" }, [el("span", { className: "lang-tag es", text: "ES" }), " " + (a.spanish || "—")]), skills.length ? chips(skills, "chip-list-skill") : null, extra.length ? chips(extra) : null, voice]);
  }
  function avatar(p, large) {
    var cls = "avatar" + (large ? " avatar-lg" : "");
    if (p.photo) return el("img", { className: cls, src: p.photo, alt: "", width: large ? "60" : "44", height: large ? "60" : "44", loading: "lazy" });
    return el("div", { className: cls, "aria-hidden": "true", text: (p.name || "?").charAt(0) });
  }
  function profileCard(p, opts) {
    opts = opts || {};
    var hours = (p.hours || []).map(function(h) {
      return h.replace("-", "–") + " hrs";
    }).join(" · ");
    return el(opts.tag || "article", { className: "talent-card" }, [el("div", { className: "talent-card-head" }, [avatar(p), el("div", {}, [el("h3", { className: "talent-name", text: p.name }), el("p", { className: "small muted talent-city", text: [p.city, p.rate ? p.rate : null].filter(Boolean).join(" · ") })])]), personBadges(p), el("p", { className: "talent-headline", text: p.headline }), chips((p.pillars || []).map(function(x) {
      return PILLAR_SHORT[x] || x;
    }), "chip-list-pillar"), chips(p.tools), languageBlock(p.assessment, p), hours ? el("p", { className: "small muted talent-hours", text: "Available " + hours + " per week" }) : null, opts.action || null]);
  }
  function stars(n) {
    n = Math.round(n || 0);
    return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
  }
  function personBadges(p) {
    var items = [];
    if (p.pro) items.push(el("li", { className: "pb-pro", title: p.pro === "premium" ? "Specialist Premium" : "Specialist Pro" }, [el("span", { "aria-hidden": "true", text: "★ " }), el("span", { text: p.pro === "premium" ? "Premium" : "Pro" })]));
    if (p.founding) items.push(el("li", { className: "pb-founding", title: "One of Puente VA's first 100 published specialists" }, [el("span", { "aria-hidden": "true", text: "◆ " }), el("span", { text: "Founding Specialist" })]));
    if (p.idVerified) items.push(el("li", { className: "pb-verified" }, [el("span", { "aria-hidden": "true", text: "✓ " }), el("span", { text: "ID verified" })]));
    if (p.assessment && (p.assessment.english || p.assessment.spanish)) items.push(el("li", { className: "pb-verified" }, [el("span", { "aria-hidden": "true", text: "✓ " }), el("span", { text: "Language assessed" })]));
    var r = p.reputation;
    if (r && r.rating) items.push(el("li", { className: "pb-rating", "aria-label": r.rating + " out of 5 stars from " + r.reviews + " reviews" }, [el("span", { "aria-hidden": "true", text: "★ " + r.rating.toFixed(1) }), " ", el("span", { className: "muted", text: "(" + r.reviews + ")" })]));
    if (r && r.hires) items.push(el("li", { className: "muted", text: r.hires === 1 ? "Hired once on Puente VA" : "Hired " + r.hires + " times on Puente VA" }));
    return items.length ? el("ul", { className: "person-badges small" }, items) : null;
  }
  function reviewsList(list) {
    if (!list || !list.length) return null;
    return el("ul", { className: "review-items" }, list.map(function(r) {
      return el("li", {}, [el("p", { className: "review-stars", "aria-label": r.rating + " out of 5 stars", text: stars(r.rating) }), r.comment ? el("p", { className: "review-text", text: "“" + r.comment + "”" }) : null, el("p", { className: "small muted", text: r.author + " · " + fmtDate(r.date) })]);
    }));
  }
  function selfRatedSkills(p) {
    var ratings = p.skillRatings || {};
    var tools = (p.tools || []).filter(function(t) {
      return ratings[t];
    });
    if (!tools.length) return null;
    return el("div", {}, [el("ul", { className: "skill-stars" }, tools.map(function(t) {
      return el("li", {}, [el("span", { text: t }), el("span", { className: "review-stars", "aria-label": ratings[t] + " out of 5", text: stars(ratings[t]) })]);
    })), el("p", { className: "small muted", text: "Rated by the specialist themselves." })]);
  }
  function openReportDialog(title, intro, reasons, send) {
    var keys = Object.keys(reasons || {});
    var choices = el("fieldset", { className: "report-reasons" }, [el("legend", { text: "What happened?" })].concat(keys.map(function(k) {
      return el("label", { className: "choice" }, [el("input", { type: "radio", name: "reason", value: k }), " ", el("span", { text: reasons[k] })]);
    })));
    var details = el("textarea", { id: "rpp-details", rows: "4", maxlength: "1500" });
    var btn = el("button", { type: "submit", className: "btn btn-primary", text: "Send report" });
    var form = el("form", { novalidate: "novalidate" }, [choices, el("div", { className: "field" }, [el("label", { for: "rpp-details", text: "What happened? Dates and amounts help us. (optional)" }), details]), btn]);
    var dialog = el("dialog", { className: "upgrade-dialog", "aria-labelledby": "rpp-title" }, [el("form", { method: "dialog", className: "upgrade-close-form" }, [el("button", { className: "dialog-close", "aria-label": "Close", text: "×" })]), el("span", { className: "eyebrow", text: "Report" }), el("h2", { id: "rpp-title", text: title }), el("p", { className: "small muted", text: intro }), form]);
    document.body.appendChild(dialog);
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      var r = form.querySelector("input[name=reason]:checked");
      if (!r) {
        toast("Choose what happened.", "error");
        return;
      }
      btn.disabled = true;
      send(r.value, details.value).then(function() {
        dialog.close();
        toast("Thank you. We'll review this report.", "ok");
      }).catch(function(err) {
        btn.disabled = false;
        toast(err.message, "error");
      });
    });
    dialog.addEventListener("close", function() {
      dialog.remove();
    });
    var other = $("dialog[open]");
    if (other) other.close();
    dialog.showModal();
  }
  function reportSpecialistLink(p, reasons) {
    var b = el("button", { type: "button", className: "btn-link small report-link", text: "Report this specialist" });
    b.addEventListener("click", function() {
      openReportDialog(p.name, "Reports are private: the specialist isn't told who sent them. We review every report, and 3 reports hide a profile until we decide.", reasons, function(reason, details) {
        return api("/api/talent/" + encodeURIComponent(p.id) + "/report", { method: "POST", body: { reason, details } });
      });
    });
    return el("p", { className: "pd-report" }, [b]);
  }
  function detailSections(p) {
    function section(title, body) {
      if (!body) return null;
      return el("section", { className: "pd-section" }, [el("h3", { text: title }), typeof body === "string" ? el("p", { text: body }) : body]);
    }
    return [section("Experience" + (p.yearsExperience ? " · " + p.yearsExperience : ""), p.experience), section("Construction background", chips(p.background)), section("Reviews" + (p.reputation && p.reputation.rating ? " · ★ " + p.reputation.rating.toFixed(1) : ""), reviewsList(p.reviews)), section("Software", chips((p.tools || []).concat(p.toolsOther ? [p.toolsOther] : []))), section("Skill levels (self-rated)", selfRatedSkills(p)), section("Language results", languageBlock(p.assessment, p)), section("Self-rated", p.selfRated ? "English: " + p.selfRated.english + " · Spanish: " + p.selfRated.spanish : null), section("How they learned Spanish", p.spanishBackground), section("Certificates", p.certifications), p.samples ? el("section", { className: "pd-section" }, [el("h3", { text: "Writing samples" }), el("div", { className: "samples" }, [el("figure", { className: "sample", lang: "es" }, [el("figcaption", { text: "Español" }), el("blockquote", { text: p.samples.spanish })]), el("figure", { className: "sample" }, [el("figcaption", { text: "English" }), el("blockquote", { text: p.samples.english })])])]) : null, section("Availability (Philippine Time)", [p.availability, p.startDate ? "Can start: " + p.startDate : null].filter(Boolean).join(" · "))];
  }
  function initLogin(opts) {
    opts = opts || {};
    var embedded = typeof opts.onSignedIn === "function";
    var role = opts.role || (query("role") === "worker" ? "worker" : "employer");
    var emailForm = $("[data-auth-email]");
    var codeForm = $("[data-auth-code]");
    var emailInput = $("#auth-email");
    var codeInput = $("#auth-code");
    var email = "";
    var registerLink = $("[data-register-link]");
    if (registerLink) registerLink.hidden = role === "worker";
    if (!embedded && role === "worker") {
      $("[data-auth-eyebrow]").textContent = "Specialists";
      $("#auth-title").textContent = "Sign in to your specialist profile";
      $("label[for=auth-email]").textContent = "Email";
      $("[data-step-email-intro]").textContent = "Enter the email you use for your profile. We'll send you a 6-digit code: no password needed. New here? The same step creates your free account.";
      $("[data-auth-foot]").innerHTML = "";
      $("[data-auth-foot]").appendChild(el("span", {}, ["Hiring? ", el("a", { href: "login.html", text: "Sign in as a contractor" }), "."]));
    }
    var pendingKey = role === "worker" ? "pv_pending_vaApplication" : "pv_pending_clientInquiry";
    if (!embedded && readPending(pendingKey)) {
      $("[data-pending-notice] p").textContent = role === "worker" ? "Sign in to save the profile you just filled in. It's kept on this device until you do." : "Sign in to save the job post you just prepared. It's kept on this device until you do.";
      $("[data-pending-notice]").hidden = false;
    }
    if (!embedded) api("/api/me").then(function(me) {
      location.replace(destination(me.user));
    }).catch(function() {
    });
    function destination(user) {
      var next = safeNext();
      if (user.role === "employer" && next && next !== "profile.html") return next;
      if (user.role === "worker" && next === "profile.html") return next;
      return homeFor(user);
    }
    var bot = { widget: null, ready: null };
    bot.ready = api("/api/auth/config").then(function(cfg) {
      if (!cfg.turnstileSiteKey) return null;
      return new Promise(function(resolve, reject) {
        window.pvTurnstileLoaded = function() {
          bot.widget = window.turnstile.render("[data-turnstile]", { sitekey: cfg.turnstileSiteKey, appearance: "interaction-only", theme: "light", action: "login" });
          resolve(bot.widget);
        };
        var s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=pvTurnstileLoaded";
        s.async = true;
        s.onerror = function() {
          reject(new Error("The security check didn't load. Check your connection and reload the page."));
        };
        document.head.appendChild(s);
      });
    });
    function botToken() {
      return bot.ready.then(function(widget) {
        if (widget === null || widget === void 0) return "";
        return new Promise(function(resolve, reject) {
          var tries = 0;
          (function poll() {
            var t = window.turnstile.getResponse(widget);
            if (t) return resolve(t);
            if (++tries > 80) return reject(new Error("The security check didn't finish. Reload the page and try again."));
            setTimeout(poll, 250);
          })();
        });
      });
    }
    function send() {
      var button = emailForm.querySelector("button");
      button.disabled = true;
      return botToken().then(function(token) {
        return api("/api/auth/request-code", { method: "POST", body: { email, turnstile: token } });
      }).then(function(res) {
        emailForm.hidden = true;
        codeForm.hidden = false;
        $("[data-step-email-intro]").hidden = true;
        $("[data-code-sent]").textContent = "We sent a 6-digit code to " + email + ". It expires in " + res.expiresInMinutes + " minutes.";
        var dev = $("[data-dev-code]");
        dev.hidden = !res.devCode;
        if (res.devCode) $("[data-dev-code-value]").textContent = res.devCode;
        codeInput.value = "";
        codeInput.focus();
      }).catch(function(err) {
        if (!codeForm.hidden) showFieldError(codeInput, err.message);
        else showFieldError(emailInput, err.message);
      }).finally(function() {
        button.disabled = false;
        if (bot.widget !== null && window.turnstile) window.turnstile.reset(bot.widget);
      });
    }
    emailForm.addEventListener("submit", function(e) {
      e.preventDefault();
      email = emailInput.value.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        showFieldError(emailInput, "Enter an email address like name@example.com.");
        emailInput.focus();
        return;
      }
      showFieldError(emailInput, "");
      send();
    });
    codeForm.addEventListener("submit", function(e) {
      e.preventDefault();
      var code = codeInput.value.replace(/\D/g, "");
      if (code.length !== 6) {
        showFieldError(codeInput, "Enter the 6-digit code.");
        codeInput.focus();
        return;
      }
      var button = codeForm.querySelector("button[type=submit]");
      button.disabled = true;
      api("/api/auth/verify", { method: "POST", body: { email, code, role } }).then(function(res) {
        if (embedded) opts.onSignedIn(res.user);
        else location.replace(destination(res.user));
      }).catch(function(err) {
        showFieldError(codeInput, err.message);
        codeInput.focus();
      }).finally(function() {
        button.disabled = false;
      });
    });
    $("[data-change-email]").addEventListener("click", function() {
      codeForm.hidden = true;
      emailForm.hidden = false;
      $("[data-step-email-intro]").hidden = false;
      emailInput.focus();
    });
    $("[data-resend]").addEventListener("click", function() {
      showFieldError(codeInput, "");
      send();
    });
  }
  function initLoginPage() {
    var codeMode = query("mode") === "code";
    if (!codeMode) {
      api("/api/me").then(function(me) {
        location.replace(safeNext() || homeFor(me.user));
      }).catch(function() {
        $("[data-password-wrap]").hidden = false;
        window.PVAuth.mount($("[data-password-auth]"), { view: "login", next: safeNext(), headingTag: "h1", titleId: "pva-page-title", afterSlot: $("[data-login-after]") });
        var foot2 = $("[data-auth-foot]");
        if (foot2) foot2.hidden = true;
      });
      return;
    }
    $("[data-code-auth]").hidden = false;
    if (query("reset") !== "1") {
      initLogin();
      return;
    }
    $("[data-auth-eyebrow]").textContent = "Forgot password";
    $("#auth-title").textContent = "Reset your password";
    $("[data-step-email-intro]").textContent = "Enter your account email. We'll send you a 6-digit code to sign in, then you can choose a new password.";
    var foot = $("[data-auth-foot]");
    if (foot) {
      foot.innerHTML = "";
      foot.appendChild(el("span", {}, ["Remembered it? ", el("a", { href: "login.html", text: "Log in" })]));
    }
    var registerLink = $("[data-register-link]");
    initLogin({ role: "employer", onSignedIn: function(user) {
      var dest = homeFor(user);
      $("[data-code-auth]").hidden = true;
      $("[data-set-password]").hidden = false;
      $("[data-skip-password]").href = dest;
      var form = $("[data-set-password-form]");
      var input = $("#new-password");
      input.focus();
      form.addEventListener("submit", function(e) {
        e.preventDefault();
        if (input.value.length < 8) {
          showFieldError(input, "Use at least 8 characters.");
          input.focus();
          return;
        }
        var button = form.querySelector("button");
        button.disabled = true;
        api("/api/auth/password", { method: "POST", body: { password: input.value } }).then(function() {
          location.replace(dest);
        }).catch(function(err) {
          showFieldError(input, err.message);
          button.disabled = false;
        });
      });
    } });
    if (registerLink) registerLink.hidden = true;
  }
  function initRegister() {
    var started = false;
    api("/api/me").then(route, function(err) {
      if (err.status === 401) return showAuth();
      $("[data-loading]").textContent = err.message;
    });
    function step(n) {
      document.querySelectorAll("[data-reg-step]").forEach(function(li) {
        var k = Number(li.getAttribute("data-reg-step"));
        li.classList.toggle("is-current", k === n);
        li.classList.toggle("is-done", k < n);
        if (k === n) li.setAttribute("aria-current", "step");
        else li.removeAttribute("aria-current");
      });
    }
    function route(me) {
      if (me.user.role !== "employer") {
        location.replace(homeFor(me.user));
        return;
      }
      if (me.employer) {
        location.replace("dashboard.html");
        return;
      }
      $("[data-loading]").hidden = true;
      $("[data-reg-auth]").hidden = true;
      $("[data-reg-email]").textContent = me.user.email;
      var contact = $("#contact_name");
      if (contact && !contact.value && me.user.full_name) contact.value = me.user.full_name;
      $("[data-reg-profile]").hidden = false;
      step(2);
      var first = $("#business_name");
      if (first) first.focus();
    }
    function showAuth() {
      $("[data-loading]").hidden = true;
      $("[data-reg-auth]").hidden = false;
      step(1);
      if (started) return;
      started = true;
      window.PVAuth.mount($("[data-reg-signup]"), { view: "signup", onSignedUp: function() {
        api("/api/me").then(route);
      } });
    }
  }
  var PV_ICONS = { home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-5h4v5"/>', mail: '<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.4 6.8"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', star: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z"/>', chat: '<path d="M5 6h14v9H10l-4 3.5V15H5z"/>', pen: '<path d="M5 19l1-4L15.5 5.5a2 2 0 0 1 3 3L9 18z"/><path d="M14 7l3 3"/>', calc: '<rect x="6" y="3.5" width="12" height="17" rx="2"/><path d="M9 7.5h6M9 12h.01M12 12h.01M15 12h.01M9 15.5h.01M12 15.5h.01M15 15.5h.01"/>', board: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M9.5 5v14M14.5 5v14"/>', db: '<ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>', book: '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>', sun: '<circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M6 18l1.4-1.4M16.6 7.4L18 6"/>', inbox: '<path d="M4 13l2.5-7h11L20 13v6H4z"/><path d="M4 13h4.5l1 2h5l1-2H20"/>', cal: '<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>', plane: '<path d="M10.5 13.5L4 11l1.5-1.5 7 .5 4-4a1.8 1.8 0 0 1 2.5 2.5l-4 4 .5 7L14 21l-2.5-6.5"/>', brief: '<rect x="4" y="7.5" width="16" height="11.5" rx="2"/><path d="M9 7.5V5.5h6v2M4 12.5h16"/>', people: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.5-3 2.7-4.5 5.5-4.5s5 1.5 5.5 4.5"/><circle cx="16.5" cy="9.5" r="2.3"/><path d="M16 14.6c2.3 0 4 1.3 4.5 4.4"/>', learn: '<path d="M3 9.5L12 5l9 4.5-9 4.5z"/><path d="M7 11.5V16c1.5 1.3 3.2 2 5 2s3.5-.7 5-2v-4.5"/>', plus: '<circle cx="12" cy="12" r="8"/><path d="M12 8.5v7M8.5 12h7"/>', tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1.3"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', list: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8.5 9l1.2 1.2 2-2M8.5 14.5l1.2 1.2 2-2M14 9.5h2M14 15h2"/>', chart: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V7M17 16v-6.5"/>', cash: '<rect x="3.5" y="7" width="17" height="10" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6.5 10v.01M17.5 14v.01"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.3M12 18.2v2.3M3.5 12h2.3M18.2 12h2.3M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6"/>', menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>' };
  function pvIconSvg(name, size) {
    return PV_ICONS[name] ? '<svg viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" focusable="false">' + PV_ICONS[name] + "</svg>" : "";
  }
  function appShell(cfg) {
    var PAGES = window.PVShellPages || [], HOME = cfg.home;
    var main = $(".dash-main"), view = $(".dash-main .tk-view"), wrap = null, bar = null, frames = {}, current = null, KEEP = 6;
    function fileOf(path) {
      try {
        return (new URL(path, location.href).pathname.split("/").pop() || "index").replace(/\.html$/, "");
      } catch (e) {
        return "";
      }
    }
    function rel(u) {
      return u.pathname + u.search + u.hash;
    }
    (function() {
      var shell = document.querySelector(".dash-main .tk-shell"), side = shell && shell.querySelector(".tk-side");
      if (!side) return;
      var BY = [["profile.html", "home"], ["dashboard.html", "home"], ["#home", "home"], ["#mail", "mail"], ["jobs.html", "search"], ["talent.html", "search"], ["#career", "star"], ["messages.html", "chat"], ["apply.html", "pen"], ["#construction", "calc"], ["#eatools", "sun"], ["#hrhub", "board"], ["#estimates", "calc"], ["#expenses", "cash"], ["#projects", "board"], ["#database", "db"], ["#library", "book"], ["#ea/inbox", "inbox"], ["#ea/meetings", "cal"], ["#ea/travel", "plane"], ["#ea/ops", "brief"], ["#ea/contacts", "people"], ["#ea", "sun"], ["career.html", "learn"], ["hire.html", "plus"], ["plans.html", "tag"], ["team.html", "people"], ["#hr/pipeline", "board"], ["#hr/interviews", "check"], ["#hr/schedule", "clock"], ["#hr/templates", "mail"], ["#hr/onboarding", "list"], ["#hr/reports", "chart"], ["#hr/settings", "gear"]];
      [].slice.call(side.querySelectorAll(".tk-side-nav a")).forEach(function(a) {
        var href = a.getAttribute("href") || "", ic = a.querySelector("span"), hit = null;
        BY.forEach(function(b) {
          if (!hit && (href === b[0] || href.slice(-b[0].length) === b[0])) hit = b[1];
        });
        if (ic && hit) {
          ic.className = "tk-side-ic";
          ic.innerHTML = pvIconSvg(hit);
        } else if (ic) ic.className = "tk-side-ic";
        var lbl = el("span", { className: "tk-side-lbl" }), n = ic ? ic.nextSibling : a.firstChild;
        while (n) {
          var nx = n.nextSibling;
          if (n.nodeType === 3) {
            if (n.textContent.trim()) lbl.appendChild(n);
            else a.removeChild(n);
          }
          n = nx;
        }
        if (lbl.firstChild) {
          lbl.firstChild.textContent = lbl.firstChild.textContent.replace(/^\s+/, "");
          a.insertBefore(lbl, ic ? ic.nextSibling : a.firstChild);
        }
      });
      var mini = false;
      try {
        mini = localStorage.getItem("pv-side-mini") === "1";
        localStorage.removeItem("pv-side-full");
      } catch (e) {
      }
      var btn = el("button", { type: "button", className: "tk-side-toggle" });
      var SIDE_FULL = 190, SIDE_MINI = 54, animT = null;
      function label() {
        return trx(mini ? "Show the menu" : "Hide the menu");
      }
      function steady() {
        var view2 = shell.querySelector(".tk-view");
        if (!view2 || !window.matchMedia("(min-width: 901px)").matches) return;
        var w0 = view2.getBoundingClientRect().width, wf = shell.getBoundingClientRect().width - (mini ? SIDE_MINI : SIDE_FULL);
        view2.style.minWidth = Math.ceil(Math.max(w0, wf)) + "px";
        shell.classList.add("side-anim");
        clearTimeout(animT);
        animT = setTimeout(function() {
          view2.style.minWidth = "";
          shell.classList.remove("side-anim");
          try {
            fit();
          } catch (e) {
          }
        }, 380);
      }
      function apply(animate) {
        if (animate) steady();
        shell.classList.toggle("side-mini", mini);
        btn.textContent = mini ? "»" : "«";
        btn.title = label();
        btn.setAttribute("aria-label", label());
        btn.setAttribute("aria-expanded", String(!mini));
        setTimeout(function() {
          try {
            fit();
          } catch (e) {
          }
        }, 0);
      }
      btn.addEventListener("click", function() {
        mini = !mini;
        try {
          localStorage.setItem("pv-side-mini", mini ? "1" : "0");
        } catch (e) {
        }
        apply(true);
      });
      side.addEventListener("mouseover", function(e) {
        var a = e.target.closest && e.target.closest(".tk-side-nav a");
        if (a) {
          var ic = a.querySelector("span");
          a.title = mini ? a.textContent.replace(ic ? ic.textContent : "", "").trim() : "";
        }
      });
      side.insertBefore(btn, side.firstChild);
      apply();
      var nav = side.querySelector(".tk-side-nav"), store = "pv-side-open-" + HOME, opened = {};
      try {
        opened = JSON.parse(localStorage.getItem(store) || "{}") || {};
      } catch (e) {
        opened = {};
      }
      var groups = [];
      [].slice.call(nav.querySelectorAll(".tk-side-group")).forEach(function(p, gi) {
        var members = [], n = p.nextElementSibling;
        while (n && !n.classList.contains("tk-side-group")) {
          members.push(n);
          n = n.nextElementSibling;
        }
        var key = "g" + gi;
        var gb = el("button", { type: "button", className: "tk-side-group tk-side-gbtn" });
        while (p.firstChild) gb.appendChild(p.firstChild);
        gb.appendChild(el("span", { className: "tk-side-caret", "aria-hidden": "true" }));
        p.parentNode.replaceChild(gb, p);
        var g = { key, btn: gb, members };
        g.set = function(open2) {
          gb.setAttribute("aria-expanded", String(open2));
          members.forEach(function(m) {
            m.classList.toggle("tk-g-hide", !open2);
          });
        };
        gb.addEventListener("click", function() {
          var open2 = gb.getAttribute("aria-expanded") !== "true";
          g.set(open2);
          if (open2) opened[key] = 1;
          else delete opened[key];
          try {
            localStorage.setItem(store, JSON.stringify(opened));
          } catch (e) {
          }
        });
        g.set(!!opened[key] || members.some(function(m) {
          return m.getAttribute("aria-current") === "page";
        }));
        groups.push(g);
      });
      window.PVSideReveal = function(a) {
        groups.forEach(function(g) {
          if (g.members.indexOf(a) !== -1) g.set(true);
        });
      };
    })();
    (function() {
      var header = document.querySelector(".site-header .header-inner");
      if (!header) return;
      var worker = HOME === "profile";
      var EXTRA = worker ? [["Write an email", "toolkit.html#mail/new", "puente mail compose send gmail"], ["Mail settings and signature", "toolkit.html#mail/settings", "puente mail signature address templates"], ["Executive desk · Drafts (AI replies)", "toolkit.html#ea/drafts", "ai reply voice batch"], ["Inbox Autopilot", "toolkit.html#ea/autopilot", "gmail outlook filters sort labels"], ["Email templates", "toolkit.html#ea/templates", "executive assistant"], ["Find a meeting time", "toolkit.html#ea/findtime", "calendar availability schedule"], ["Time zones", "toolkit.html#ea/zones", "calendar planner"], ["Expenses and receipts", "toolkit.html#ea/expenses", "travel expensify reimbursement"], ["Decisions and action items", "toolkit.html#ea/decisions", "board meeting minutes"], ["Follow-ups", "toolkit.html#ea/follow", "reminders"], ["Executive profile", "toolkit.html#ea/profile", "preferences voice"], ["Contacts", "toolkit.html#ea/contacts", "crm hubspot"], ["Takeoff Studio", "toolkit.html#estimates", "plans measure quantity takeoff pdf"], ["Expense Tracker", "toolkit.html#expenses", "budget actual spending diesel rental materials manpower cost tracking under over"], ["Costing grid", "toolkit.html#estimates", "direct indirect costs equipment general conditions"], ["Bid review and submission", "toolkit.html#estimates", "pm sign off won lost"], ["Proposal", "toolkit.html#estimates", "print pdf client"], ["Master schedule and P6 (.xer)", "toolkit.html#estimates", "gantt critical path simulation primavera"], ["Construction Execution & Control", "toolkit.html#control", "job costing actual costs budget variance forecast earned value cpi spi pay application progress"], ["Database (materials, labor, subcontractors)", "toolkit.html#database", "price list prices suppliers vendors subcontractors labor rates wages database"], ["Handover & Mobilization", "toolkit.html#handover", "award won control budget buyout mobilization suppliers quotes rfq"], ["RFIs and submittals", "toolkit.html#projects", "projects"], ["Change orders and billing", "toolkit.html#projects", "retainage pay application"], ["Weekly owner report", "toolkit.html#projects", "report"], ["Resume builder", "toolkit.html#career", "cv"], ["Interview practice", "toolkit.html#career", "questions"], ["Job tracker", "toolkit.html#career", "applications"], ["Job alerts", "profile.html#alerts", "notifications new jobs"], ["Voice introduction", "profile.html#voice", "record audio"], ["ID verification", "profile.html#verify", "badge"], ["Rate your skills", "profile.html#skills", "software"], ["Plans (Specialist Pro / Premium)", "toolkit.html#mail/settings/plan", "upgrade pay subscription"]] : [["Post a job", "hire.html", "hire new job"], ["Find specialists", "talent.html", "search directory"], ["Add funds", "dashboard.html#balance", "balance paypal top up"], ["Screening questions", "toolkit.html#hr/pipeline", "hr desk"], ["Interview scorecards", "toolkit.html#hr/interviews", "compare"], ["Offers", "toolkit.html#hr/pipeline", "offer letter"], ["Automations and settings", "toolkit.html#hr/settings", "hr desk retention"], ["Plans", "plans.html", "pro premium upgrade"], ["Team", "team.html", "members roles"]];
      var index = [].slice.call(document.querySelectorAll(".tk-side-nav a[href]")).map(function(a) {
        var ic = a.querySelector("span");
        return [a.textContent.replace(ic ? ic.textContent : "", "").trim(), a.getAttribute("href"), ""];
      }).concat(EXTRA.map(function(x) {
        return [trx(x[0]), x[1], x[2]];
      }));
      var seen = {};
      index = index.filter(function(x) {
        var k = x[0] + x[1];
        if (seen[k]) return false;
        seen[k] = 1;
        return !!x[0];
      });
      var norm = function(t) {
        return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      };
      var input = el("input", { type: "search", className: "pv-search-in", placeholder: trx(window.matchMedia && matchMedia("(max-width: 640px)").matches ? "Search…" : "Search features…"), "aria-label": trx("Search features"), autocomplete: "off", role: "combobox", "aria-expanded": "false", "aria-controls": "pv-search-list" });
      var list = el("ul", { className: "pv-search-list", id: "pv-search-list", role: "listbox", hidden: "hidden" });
      var box = el("div", { className: "pv-search", role: "search" }, [el("span", { className: "pv-search-ic", "aria-hidden": "true", text: "⌕" }), input, list]);
      var brand = header.querySelector(".brand");
      header.insertBefore(box, brand ? brand.nextSibling : header.firstChild);
      var sel = -1, hits = [];
      function close() {
        list.hidden = true;
        input.setAttribute("aria-expanded", "false");
        sel = -1;
      }
      function go(x) {
        close();
        input.value = "";
        input.blur();
        var a = el("a", { href: x[1] });
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      function draw() {
        var q = norm(input.value.trim());
        list.innerHTML = "";
        if (!q) {
          close();
          return;
        }
        var words = q.split(/\s+/);
        hits = index.filter(function(x) {
          var hay = norm(x[0] + " " + x[2]);
          return words.every(function(w) {
            return hay.indexOf(w) !== -1;
          });
        }).slice(0, 8);
        if (!hits.length) list.appendChild(el("li", { className: "pv-search-none", text: trx("No feature matches.") }));
        hits.forEach(function(x, i) {
          var li = el("li", { role: "option", id: "pv-s-" + i, "aria-selected": String(i === sel), className: i === sel ? "is-sel" : "" }, [el("span", { text: x[0] })]);
          li.addEventListener("mousedown", function(e) {
            e.preventDefault();
            go(x);
          });
          list.appendChild(li);
        });
        list.hidden = false;
        input.setAttribute("aria-expanded", "true");
      }
      input.addEventListener("input", function() {
        sel = -1;
        draw();
      });
      input.addEventListener("keydown", function(e) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (!hits.length) return;
          sel = (sel + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length;
          draw();
          input.setAttribute("aria-activedescendant", "pv-s-" + sel);
        } else if (e.key === "Enter") {
          e.preventDefault();
          var x = hits[sel >= 0 ? sel : 0];
          if (x) go(x);
        } else if (e.key === "Escape") {
          close();
          input.blur();
        }
      });
      input.addEventListener("blur", function() {
        setTimeout(close, 120);
      });
      document.addEventListener("keydown", function(e) {
        if (e.key === "/" && document.activeElement && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
          e.preventDefault();
          input.focus();
        }
      });
    })();
    (function() {
      var header = document.querySelector(".site-header .header-inner"), side = document.querySelector(".dash-main .tk-side");
      if (!header || !side) return;
      var worker = HOME === "profile";
      var menuBtn = el("button", { type: "button", className: "pv-menu-btn", "aria-label": trx("Menu"), "aria-expanded": "false", text: "☰" });
      header.appendChild(menuBtn);
      var backdrop = el("div", { className: "pv-drawer-bg", hidden: "hidden" });
      document.body.appendChild(backdrop);
      var closeBtn = el("button", { type: "button", className: "pv-drawer-close", "aria-label": trx("Close the menu"), text: "×" });
      side.insertBefore(closeBtn, side.firstChild);
      var cur = window.PVLang && PVLang.lang === "es" ? "es" : "en";
      var langs = el("div", { className: "pv-drawer-lang", role: "group", "aria-label": trx("Language") }, [["en", "English"], ["es", "Español"]].map(function(o) {
        var b = el("button", { type: "button", className: o[0] === cur ? "is-on" : "", "aria-pressed": String(o[0] === cur), text: o[1] });
        b.addEventListener("click", function() {
          if (o[0] !== cur && window.PVLang) PVLang.set(o[0]);
        });
        return b;
      }));
      var logout = el("button", { type: "button", className: "pv-drawer-logout", text: trx("Log out") });
      logout.addEventListener("click", function() {
        var real = document.querySelector(".app-nav [data-logout]");
        if (real) real.click();
      });
      side.appendChild(el("div", { className: "pv-drawer-foot" }, [langs, logout]));
      function setOpen(o) {
        document.body.classList.toggle("pv-drawer-open", o);
        backdrop.hidden = !o;
        menuBtn.setAttribute("aria-expanded", String(o));
        if (o) {
          var first = side.querySelector(".tk-side-nav a");
          if (first) first.focus({ preventScroll: true });
        }
      }
      menuBtn.addEventListener("click", function() {
        setOpen(!document.body.classList.contains("pv-drawer-open"));
      });
      backdrop.addEventListener("click", function() {
        setOpen(false);
      });
      closeBtn.addEventListener("click", function() {
        setOpen(false);
        menuBtn.focus();
      });
      side.addEventListener("click", function(e) {
        if (e.target.closest && e.target.closest(".tk-side-nav a[href]")) setTimeout(function() {
          setOpen(false);
        }, 0);
      });
      document.addEventListener("keydown", function(e) {
        if (e.key === "Escape" && document.body.classList.contains("pv-drawer-open")) {
          setOpen(false);
          menuBtn.focus();
        }
      });
      var tabs = worker ? [["profile.html", "home", "Home"], ["jobs.html", "search", "Jobs"], ["messages.html", "chat", "Messages", 1], ["toolkit.html#mail", "mail", "Mail"]] : [["dashboard.html", "home", "Home"], ["talent.html", "search", "Specialists"], ["messages.html", "chat", "Messages", 1], ["toolkit.html#hr/pipeline", "board", "HR Desk", 0, "#hr"]];
      function tabIc(name) {
        var sp = el("span", { className: "pv-tab-ic", "aria-hidden": "true" });
        sp.innerHTML = pvIconSvg(name, 22);
        return sp;
      }
      var bar2 = el("nav", { className: "pv-tabbar", "aria-label": trx("Main menu") });
      tabs.forEach(function(t) {
        bar2.appendChild(el("a", { href: t[0], "data-hash-only": /#/.test(t[0]) ? t[4] || "" : null }, [tabIc(t[1]), el("span", { text: trx(t[2]) }), t[3] ? el("span", { className: "nav-badge pv-tab-badge", "data-unread": "", hidden: "hidden" }) : null]));
      });
      var more = el("button", { type: "button", "aria-label": trx("Menu") }, [tabIc("menu"), el("span", { text: trx("Menu") })]);
      more.addEventListener("click", function() {
        setOpen(true);
      });
      bar2.appendChild(more);
      bar2.addEventListener("click", function(e) {
        if (!(e.target.closest && e.target.closest("a[href]"))) return;
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(function() {
          document.querySelectorAll(".dash-frame-wrap iframe, iframe.dash-frame, .dash-main iframe").forEach(function(fr) {
            try {
              if (!fr.hidden) fr.contentWindow.scrollTo({ top: 0, behavior: "smooth" });
            } catch (err) {
            }
          });
        }, 60);
      });
      document.body.appendChild(bar2);
      document.body.classList.add("has-tabbar");
      setTimeout(function() {
        try {
          setActive(location.pathname + location.search + location.hash);
        } catch (e) {
        }
      }, 0);
    })();
    function clean(path) {
      path = window.PVURL(path);
      var u = new URL(path, location.href);
      u.pathname = u.pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
      return rel(u);
    }
    function shellUrl(path) {
      return HOME + ".html" + (path ? "?view=" + encodeURIComponent(path) : "");
    }
    function fit() {
      if (!wrap || wrap.hidden) return;
      var tb = document.querySelector(".pv-tabbar"), tbh = tb && getComputedStyle(tb).display !== "none" ? tb.getBoundingClientRect().height : 0;
      var top = wrap.getBoundingClientRect().top + window.scrollY, h = Math.max(360, window.innerHeight - top - tbh) + "px";
      Object.keys(frames).forEach(function(k) {
        frames[k].el.style.height = h;
      });
      main.style.setProperty("--dash-top", top + "px");
    }
    function setActive(path) {
      var target;
      try {
        target = new URL(path, location.href);
      } catch (e) {
        return;
      }
      var tf = fileOf(path);
      [".tk-side-nav a[href]", ".app-nav a[href]", ".pv-tabbar a[href]"].forEach(function(sel) {
        var best = null, bestScore = 0;
        document.querySelectorAll(sel).forEach(function(a) {
          a.removeAttribute("aria-current");
          var u = new URL(a.getAttribute("href"), location.href), score = 0;
          if (fileOf(rel(u)) === tf) {
            score = 1;
            var lh = u.hash.split("/").slice(0, 2).join("/");
            if (u.hash && (target.hash.indexOf(lh) === 0 || /s$/.test(lh) && target.hash.indexOf(lh.slice(0, -1) + "/") === 0)) score = 2 + u.hash.length;
            if (a.hasAttribute("data-hash-only") && u.hash) {
              var pre = a.getAttribute("data-hash-only") || u.hash;
              score = target.hash.indexOf(pre) === 0 ? Math.max(score, 2 + pre.length) : 0;
            }
            if (a.hasAttribute("data-exact") && target.hash !== u.hash) score = Math.min(score, 1);
            (a.getAttribute("data-also") || "").split(",").forEach(function(x) {
              if (x && target.hash.indexOf(x) === 0) score = Math.max(score, 2 + x.length);
            });
          }
          if (score > bestScore) {
            best = a;
            bestScore = score;
          }
        });
        if (best) best.setAttribute("aria-current", "page");
        if (best && best.classList.contains("tk-g-hide") && window.PVSideReveal) window.PVSideReveal(best);
        var row = best && best.closest(".tk-side-nav");
        if (row && row.scrollWidth > row.clientWidth) row.scrollLeft = Math.max(0, best.offsetLeft - 12);
      });
    }
    function locOf(f) {
      try {
        var l = f.el.contentWindow.location;
        return l.href === "about:blank" ? null : l;
      } catch (e) {
        return null;
      }
    }
    function sync(f) {
      if (f !== current) return;
      var loc = locOf(f);
      if (!loc) return;
      var path = rel(loc), file = fileOf(path);
      if (file !== f.file) {
        if (frames[file] && frames[file] !== f) frames[file].el.remove();
        delete frames[f.file];
        f.file = file;
        frames[file] = f;
      }
      f.path = path;
      history.replaceState({ view: path }, "", shellUrl(path));
      setActive(path);
      try {
        if (f.el.contentDocument.title) document.title = f.el.contentDocument.title;
      } catch (e) {
      }
    }
    function ensureWrap() {
      if (wrap) return;
      wrap = el("div", { className: "dash-frame-wrap" });
      bar = el("div", { className: "dash-bar", hidden: "hidden" });
      wrap.appendChild(bar);
      view.appendChild(wrap);
      window.addEventListener("resize", fit);
    }
    function loading(on) {
      if (bar) {
        bar.hidden = !on;
        bar.classList.toggle("is-on", !!on);
      }
    }
    function frameFor(file, path) {
      ensureWrap();
      var f = frames[file];
      if (f) return f;
      var keys = Object.keys(frames);
      if (keys.length >= KEEP) {
        var old = keys.filter(function(k) {
          return frames[k] !== current;
        }).sort(function(x, y) {
          return frames[x].used - frames[y].used;
        })[0];
        if (old) {
          frames[old].el.remove();
          delete frames[old];
        }
      }
      f = { file, path, used: Date.now(), ready: false, el: el("iframe", { className: "dash-frame", title: "Puente VA", allow: "microphone; clipboard-write; fullscreen", hidden: "hidden" }) };
      frames[file] = f;
      f.el.addEventListener("load", function() {
        if (!locOf(f)) return;
        f.ready = true;
        if (f === current) {
          loading(false);
          sync(f);
          fit();
        }
        try {
          f.el.contentWindow.addEventListener("hashchange", function() {
            sync(f);
          });
        } catch (e) {
        }
      });
      wrap.appendChild(f.el);
      f.el.src = path;
      return f;
    }
    function goTo(f, path) {
      var loc = locOf(f), next = new URL(path, location.href);
      if (!loc) {
        if (f.el.getAttribute("src") !== path) f.el.src = path;
        return;
      }
      if (rel(loc) === path) return;
      if (loc.pathname.replace(/\.html$/, "") === next.pathname && loc.search === next.search && next.hash) loc.replace(loc.pathname + loc.search + next.hash);
      else {
        f.ready = false;
        loc.replace(path);
      }
    }
    function showHome(push, hash) {
      main.classList.remove("is-framed");
      if (wrap) wrap.hidden = true;
      current = null;
      loading(false);
      if (push) history.pushState({ view: "" }, "", HOME + ".html" + (hash || ""));
      document.title = trx(cfg.title) + " — Puente VA";
      setActive(HOME + ".html");
      if (cfg.onShowHome) cfg.onShowHome();
      if (hash) {
        var t = document.getElementById(hash.slice(1));
        if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
      } else window.scrollTo(0, 0);
    }
    function open(path, o) {
      path = window.PVURL(path);
      o = o || {};
      if (o.top) {
        location.href = path;
        return;
      }
      var file = fileOf(path);
      if (file === HOME) {
        var h = "";
        try {
          h = new URL(path, location.href).hash;
        } catch (e) {
        }
        showHome(!o.noPush, h);
        return;
      }
      if (PAGES.indexOf(file) === -1) {
        location.href = path;
        return;
      }
      path = clean(path);
      var f = frameFor(file, path);
      Object.keys(frames).forEach(function(k) {
        frames[k].el.hidden = frames[k] !== f;
      });
      current = f;
      f.used = Date.now();
      main.classList.add("is-framed");
      wrap.hidden = false;
      window.scrollTo(0, 0);
      goTo(f, path);
      loading(!f.ready);
      if (f.ready) setTimeout(function() {
        sync(f);
      }, 0);
      if (!o.noPush) history[o.replace ? "replaceState" : "pushState"]({ view: path }, "", shellUrl(path));
      setActive(path);
      fit();
    }
    function prefetch(a) {
      var u;
      try {
        u = new URL(a.getAttribute("href"), location.href);
      } catch (e) {
        return;
      }
      if (u.origin !== location.origin) return;
      var file = fileOf(rel(u));
      if (file === HOME || PAGES.indexOf(file) === -1 || frames[file]) return;
      frameFor(file, clean(rel(u)));
    }
    var hoverTimer = null;
    document.addEventListener("pointerover", function(e) {
      var a = e.target.closest && e.target.closest(".tk-side-nav a[href], .app-nav a[href], [data-app] a[href]");
      clearTimeout(hoverTimer);
      if (a) hoverTimer = setTimeout(function() {
        prefetch(a);
      }, 80);
    });
    document.addEventListener("touchstart", function(e) {
      var a = e.target.closest && e.target.closest(".tk-side-nav a[href], .app-nav a[href], [data-app] a[href]");
      if (a) prefetch(a);
    }, { passive: true });
    window.PVShell = { open };
    document.addEventListener("click", function(e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.hasAttribute("download")) return;
      var u;
      try {
        u = new URL(a.getAttribute("href"), location.href);
      } catch (err) {
        return;
      }
      if (u.origin !== location.origin) return;
      var f = fileOf(rel(u));
      if (f === HOME) {
        if (!main.classList.contains("is-framed") && u.hash) return;
        e.preventDefault();
        open(rel(u));
        return;
      }
      if (PAGES.indexOf(f) === -1) return;
      e.preventDefault();
      open(rel(u));
    });
    window.addEventListener("popstate", function() {
      var v = new URLSearchParams(location.search).get("view");
      if (v) open(v, { noPush: true });
      else showHome(false, location.hash);
    });
    var start = new URLSearchParams(location.search).get("view");
    if (start && PAGES.indexOf(fileOf(start)) !== -1) open(start, { replace: true });
    var saver = navigator.connection && navigator.connection.saveData;
    if (cfg.preload && !saver) setTimeout(function() {
      (window.requestIdleCallback || function(fn) {
        fn();
      })(function() {
        cfg.preload.forEach(function(p) {
          var file = fileOf(p);
          if (!frames[file]) frameFor(file, clean(p));
        });
      });
    }, 2500);
  }
  function initDashboard() {
    wireLogout();
    appShell({ home: "dashboard", title: "Dashboard", preload: ["/toolkit#hr/pipeline"], onShowHome: function() {
      if (state.me && state.me.employer) {
        loadJobs();
        loadWallet();
      }
    } });
    var PENDING = "pv_pending_clientInquiry";
    var state = { me: null, jobs: [] };
    requireRole(["employer"], "dashboard.html").then(function(me) {
      state.me = me;
      $("[data-loading]").hidden = true;
      var u = me.user;
      if (u.teamRole === "locked") {
        var view = $(".dash-main .tk-view");
        view.innerHTML = "";
        view.appendChild(el("section", { className: "card plan-now" }, [el("h1", { className: "tk-title" }, [el("span", { "data-no-translate": "", text: u.companyName || "" })]), el("p", { text: "Your company's Puente VA plan doesn't include team access right now. Ask the account owner to choose Premium, then sign in again." }), el("p", { className: "small muted" }, [el("span", { text: trx("Signed in as") + " " }), el("span", { "data-no-translate": "", text: u.memberEmail || u.email })])]));
        return;
      }
      if (u.memberId && u.teamRole) {
        var sia = $("[data-signed-in-as]");
        if (sia) {
          sia.hidden = false;
          sia.textContent = trx("Signed in as") + " " + (u.memberName || u.memberEmail) + " · " + trx({ owner: "Owner", admin: "Admin", manager: "Hiring manager", interviewer: "Interviewer" }[u.teamRole] || "");
        }
      }
      if (!me.employer) {
        location.replace("register.html");
        return;
      }
      return showApp().then(savePendingJob);
    }).catch(function(err) {
      if (err.message !== "redirect" && err.status !== 401) $("[data-loading]").textContent = err.message;
    });
    function profileForm(employer) {
      var frag = $("[data-profile-template]").content.cloneNode(true);
      var form = frag.querySelector("[data-profile-form]");
      if (employer) {
        ["company_name", "website", "business_type", "location", "description"].forEach(function(k) {
          if (employer[k]) form.elements[k].value = employer[k];
        });
        form.elements.preferred_language.value = employer.preferred_language || window.PVLang && window.PVLang.lang || "en";
        var lf = form.querySelector("[data-logo-field]");
        if (lf && employer.logo_url) lf.setAttribute("data-current", employer.logo_url);
        form.elements.bridge_direction.value = employer.bridge_direction || "both";
      } else {
        var pending = readPending(PENDING);
        if (pending) {
          form.elements.company_name.value = pending.business_name || "";
          form.elements.website.value = pending.website || "";
          form.elements.business_type.value = pending.industry || "";
          form.elements.location.value = pending.business_location || "";
        }
      }
      form.addEventListener("submit", function(e) {
        e.preventDefault();
        var name = form.elements.company_name;
        if (!name.value.trim()) {
          showFieldError(name, "Company name is required.");
          name.focus();
          return;
        }
        showFieldError(name, "");
        var body = {};
        ["company_name", "website", "business_type", "location", "description", "preferred_language", "bridge_direction"].forEach(function(k) {
          body[k] = form.elements[k].value;
        });
        if (form.elements._logo && form.elements._logo.value) body._logo = form.elements._logo.value;
        var button = form.querySelector("button[type=submit]");
        button.disabled = true;
        api("/api/employer/profile", { method: "PUT", body }).then(function(res) {
          var first = !state.me.employer;
          state.me.employer = res.employer;
          state.me.wallet = res.wallet;
          if (first) {
            $("[data-onboarding]").hidden = true;
            return showApp().then(savePendingJob);
          }
          $("[data-company-name]").textContent = res.employer.company_name;
          var lf2 = form.querySelector("[data-logo-field]");
          if (lf2 && lf2.pvLogoSaved) lf2.pvLogoSaved(res.employer.logo_url);
          toast("Company profile saved.", "ok");
        }).catch(function(err) {
          var target = err.data && err.data.field && form.elements[err.data.field];
          if (target) showFieldError(target, err.message);
          else {
            var fe = form.querySelector("[data-form-error]");
            fe.textContent = err.message;
            fe.classList.add("is-visible");
          }
        }).finally(function() {
          button.disabled = false;
        });
      });
      if (window.PVLogo) window.PVLogo.init(form);
      return frag;
    }
    function showApp() {
      $("[data-company-name]").textContent = state.me.employer.company_name;
      var home = $("[data-profile-home]");
      home.innerHTML = "";
      home.appendChild(profileForm(state.me.employer));
      renderWallet(state.me.wallet);
      loadWallet();
      checkTopupReturn();
      $("[data-add-funds]").onclick = function() {
        openFunds({ reason: "manual" });
      };
      window.PVOpenFunds = openFunds;
      $("[data-app]").hidden = false;
      return loadJobs();
    }
    function loadJobs() {
      api("/api/employer/hr/sync").then(function(d) {
        state.sync = d;
        renderOverview();
      }, function() {
      });
      api("/api/employer/plan").then(function(p) {
        state.plan = p;
        renderPlan(p);
        renderOverview();
      }, function() {
      });
      return api("/api/employer/jobs").then(function(res) {
        state.jobs = res.jobs;
        renderJobs();
      });
    }
    function renderPlan(p) {
      var card = $("[data-plan-card]");
      if (!card) return;
      card.hidden = p.launch.asleep;
      if (p.launch.asleep) return;
      var sub = p.subscription, badge = $("[data-plan-badge]"), text = $("[data-plan-text]"), acts = $("[data-plan-actions]");
      var days = function(iso) {
        return Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 864e5));
      };
      badge.textContent = p.plan === "pro" ? p.source === "trial" ? trx("Pro trial") : p.source === "launch" ? trx("Launch") : "Pro" : trx("Free");
      badge.className = "tier-badge" + (p.plan === "pro" ? " tier-pro" : "");
      text.textContent = sub && sub.status === "past_due" ? trx("Add funds to keep Pro: your balance didn't cover the renewal.") : sub && !sub.charged ? trx("Pro is reserved. First charge when the free month ends.") : sub ? (sub.cancelAtPeriodEnd ? trx("Pro ends on") : trx("Pro renews on")) + " " + fmtDate(sub.periodEnd) + "." : p.source === "launch" ? trx("Every feature is free until") + " " + fmtDate(p.launch.freeUntil) + "." : p.source === "trial" ? days(p.trial.endsAt) + " " + trx(days(p.trial.endsAt) === 1 ? "day left in your Pro trial." : "days left in your Pro trial.") : trx("1 live job, 5 profiles a day, 3 new chats a month, HR Desk for 3 candidates.");
      acts.innerHTML = "";
      acts.appendChild(el("a", { className: "btn btn-block " + (p.plan === "free" || p.source === "trial" || p.source === "launch" ? "btn-primary" : "btn-secondary"), href: "plans.html", text: p.trial.available ? "Try Pro free for 7 days" : p.plan === "free" || p.source === "trial" || p.source === "launch" ? "See plans" : "Manage plan" }));
    }
    function renderOverview() {
      var box = $("[data-dash-stats]");
      if (!box || !state.me || !state.me.wallet) return;
      var jobs = state.jobs || [], apps = state.sync && state.sync.applicants || [], now = Date.now(), DAY = 864e5;
      var live = jobs.filter(function(j) {
        return j.status === "active";
      }).length, drafts = jobs.filter(function(j) {
        return j.status === "draft";
      }).length;
      var total = jobs.reduce(function(n, j) {
        return n + (j.applicationCount || 0);
      }, 0);
      var week = apps.filter(function(a) {
        return now - Date.parse(a.appliedAt) < 7 * DAY;
      }).length;
      var open = apps.filter(function(a) {
        return !a.hire && !a.told;
      });
      var unopened = open.filter(function(a) {
        return !a.viewedAt && !a.conversationId;
      });
      var late = unopened.filter(function(a) {
        return now - Date.parse(a.appliedAt) > 3 * DAY;
      });
      var upcoming = open.filter(function(a) {
        return a.interview && a.interview.status === "confirmed" && a.interview.chosen && Date.parse(a.interview.chosen) > now;
      });
      var picking = open.filter(function(a) {
        return a.interview && a.interview.status === "sent";
      });
      var offers = open.filter(function(a) {
        return a.offer && a.offer.status === "sent";
      });
      var w = state.me.wallet;
      function tile(href, label, value, sub, warn) {
        return el("a", { className: "tk-stat dash-stat" + (warn ? " tk-warn" : ""), href }, [el("span", { className: "tk-stat-label", text: label }), el("strong", { className: "tk-stat-value", text: String(value) }), sub ? el("span", { className: "tk-stat-sub", text: sub }) : null]);
      }
      box.innerHTML = "";
      [tile("#jobs", trx("Live job posts"), live, drafts ? drafts + " " + trx(drafts === 1 ? "draft" : "drafts") : trx("Posting is free")), tile("toolkit.html#hr/pipeline", trx("Applications"), total, state.sync ? week + " " + trx("this week") : ""), tile("toolkit.html#hr/pipeline", trx("Not opened yet"), state.sync ? unopened.length : "–", late.length ? late.length + " " + trx("waiting over 3 days") : trx("You're up to date"), late.length > 0), tile("toolkit.html#hr/schedule", trx("Interviews coming up"), state.sync ? upcoming.length : "–", picking.length ? picking.length + " " + trx("choosing a time") : ""), tile("toolkit.html#hr/pipeline", trx("Offers out"), state.sync ? offers.length : "–", ""), tile("#balance", trx("Balance"), money(w.balanceCents), w.freeDailyCents ? money(w.freeLeftTodayCents || 0) + " " + trx("free credit today") : "")].forEach(function(t) {
        box.appendChild(t);
      });
      var bal = box.lastChild;
      bal.addEventListener("click", function(e) {
        e.preventDefault();
        openFunds({ reason: "manual" });
      });
      var att = $("[data-dash-attention]"), items = [];
      if (late.length) items.push(el("li", {}, [el("strong", { text: late.length + " " + trx(late.length === 1 ? "applicant has waited" : "applicants have waited") + " " + trx("more than 3 days.") }), " ", el("a", { href: "toolkit.html#hr/pipeline", text: "Reply or let them know" })]));
      var answered = open.filter(function(a) {
        return a.screening && a.screening.submitted && !a.interview;
      }).length;
      if (answered && !upcoming.length) items.push(el("li", {}, [el("span", { text: answered + " " + trx(answered === 1 ? "applicant answered your screening questions." : "applicants answered your screening questions.") }), " ", el("a", { href: "toolkit.html#hr/pipeline", text: "Review answers" })]));
      if (live && !total) items.push(el("li", {}, [el("span", { text: "No applications yet." }), " ", el("a", { href: "talent.html", text: "Invite matching specialists" })]));
      if (!jobs.length) items.push(el("li", {}, [el("span", { text: "Start by posting your first job. It's free." }), " ", el("a", { href: "hire.html", text: "Post a job" })]));
      if (state.me && state.me.employer && !state.me.employer.logo_url) {
        var addLogo = el("a", { href: "#profile-title", text: "Add your logo" });
        addLogo.addEventListener("click", function(e) {
          e.preventDefault();
          var det = document.querySelector(".profile-details");
          if (det) det.open = true;
          var lf = document.querySelector("[data-profile-home] [data-logo-field]");
          if (lf) lf.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        items.unshift(el("li", {}, [el("strong", { text: "Add your company logo." }), " ", el("span", { text: "Job posts need one before they go live." }), " ", addLogo]));
      }
      var pl = state.plan;
      if (pl && pl.subscription && pl.subscription.status === "past_due") items.unshift(el("li", {}, [el("strong", { text: "Add funds to keep Pro." }), " ", el("a", { href: "#balance", text: "Add funds" })]));
      else if (pl && pl.source === "trial" && Date.parse(pl.trial.endsAt) - now < 2 * DAY) items.unshift(el("li", {}, [el("strong", { text: "Your Pro trial ends soon." }), " ", el("a", { href: "plans.html", text: "Keep Pro" })]));
      else if (pl && pl.source === "launch" && !pl.subscription && Date.parse(pl.launch.freeUntil) - now < 7 * DAY) items.unshift(el("li", {}, [el("strong", { text: "Free access to every feature ends on" }), " " + fmtDate(pl.launch.freeUntil) + ". ", el("a", { href: "plans.html", text: "See plans" })]));
      att.innerHTML = "";
      if (items.length) {
        att.appendChild(el("strong", { className: "dash-att-title", text: "Needs your attention" }));
        att.appendChild(el("ul", {}, items));
      }
      att.hidden = !items.length;
      var setup = $("[data-dash-setup]");
      if (setup && state.me && state.me.employer) {
        var emp = state.me.employer;
        var sSteps = [["Company logo", !!emp.logo_url, "#profile-title", "Add your logo", "logo"], ["Company description", !!(emp.description && String(emp.description).trim()), "#profile-title", "Describe your company", "desc"], ["First job post", jobs.length > 0, "hire.html", "Post your first job"]];
        var sDone = sSteps.filter(function(x) {
          return x[1];
        }).length, sPct = Math.round(sDone / sSteps.length * 100);
        $("[data-setup-pct]").textContent = sPct + "%";
        $("[data-setup-bar]").style.width = sPct + "%";
        var sList = $("[data-setup-list]");
        sList.innerHTML = "";
        sSteps.forEach(function(x) {
          if (x[1]) return;
          var b = el("a", { className: "btn btn-secondary btn-sm", href: x[2], text: x[3] });
          if (x[2].charAt(0) === "#") b.addEventListener("click", function(e) {
            e.preventDefault();
            var det = document.querySelector(".profile-details");
            if (det) det.open = true;
            var t = document.querySelector(x[4] === "logo" ? "[data-profile-home] [data-logo-field]" : "[data-profile-home] [name=description]") || det;
            if (t) setTimeout(function() {
              t.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 50);
          });
          sList.appendChild(el("li", {}, [b]));
        });
        setup.hidden = sDone === sSteps.length;
      }
      var rec = $("[data-dash-recent]"), list = $("[data-dash-recent-list]");
      var newest = apps.slice().sort(function(a, b) {
        return Date.parse(b.appliedAt) - Date.parse(a.appliedAt);
      }).slice(0, 5);
      var titles = {};
      jobs.forEach(function(j) {
        titles[j.id] = j.title;
      });
      list.innerHTML = "";
      newest.forEach(function(a) {
        var status = a.hire ? "Hired" : a.offer && a.offer.status === "sent" ? "Offer sent" : a.interview ? "Interview" : a.told ? "Not moving forward" : a.viewedAt || a.conversationId ? "Opened" : "New";
        var href = "applications.html?job=" + encodeURIComponent(a.jobId);
        list.appendChild(el("li", { className: "dfj" }, [el("div", { className: "dfj-top" }, [a.photo ? el("img", { className: "dfj-logo dfj-face", src: a.photo, alt: "", width: "40", height: "40", loading: "lazy" }) : el("span", { className: "dfj-logo dfj-initial dfj-face", "aria-hidden": "true", text: String(a.name || "?").charAt(0) }), a.match ? el("span", { className: "dfj-match", text: a.match + "%" }) : null]), el("a", { className: "dfj-title", href, "data-no-translate": "", text: a.name }), el("span", { className: "dfj-co small muted", "data-no-translate": "", text: titles[a.jobId] || "" }), el("span", { className: "status-pill dash-pill-" + status.split(" ")[0].toLowerCase(), text: status }), el("span", { className: "small muted", text: fmtDate(a.appliedAt) }), el("a", { className: "btn btn-secondary btn-sm dfj-go", href, text: "Open" })]));
      });
      rec.hidden = !newest.length;
    }
    function renderWallet(w) {
      if (!w) return;
      state.me.wallet = w;
      var bal = $("[data-wallet-balance]");
      bal.textContent = money(w.balanceCents);
      var balSum = $("[data-balance-sum]");
      if (balSum) {
        balSum.textContent = money(w.balanceCents);
        balSum.classList.toggle("is-low", w.balanceCents + (w.freeLeftTodayCents || 0) < w.minCpcCents);
      }
      var free = w.freeLeftTodayCents || 0;
      bal.classList.toggle("is-low", w.balanceCents + free < w.minCpcCents);
      var freeEl = $("[data-wallet-free]");
      if (freeEl) {
        freeEl.hidden = !w.freeDailyCents;
        freeEl.textContent = "Free credit today: " + money(free) + " of " + money(w.freeDailyCents) + " left. Used before your balance; renews at 8 AM Philippine time (00:00 UTC).";
      }
      renderOverview();
    }
    function loadWallet() {
      return api("/api/employer/wallet").then(function(res) {
        renderWallet(res.wallet);
        var pend = $("[data-wallet-pending]");
        pend.innerHTML = "";
        res.pending.forEach(function(p) {
          pend.appendChild(el("p", { className: "small", text: (p.status === "requested" ? "Top-up requested: " : "Payment in progress: ") + money(p.creditCents) }));
        });
        pend.hidden = !res.pending.length;
        var list = $("[data-wallet-activity]");
        list.innerHTML = "";
        if (!res.activity.length) list.appendChild(el("li", { className: "muted", text: "Nothing yet." }));
        var LABELS = { topup: "Top-up", manual_topup: "Top-up (bank transfer)", contact: "Messaged a specialist", refund: "Refund", adjust: "Adjustment" };
        res.activity.forEach(function(a) {
          var what = a.reason === "click" ? a.clicks + (a.clicks === 1 ? " click" : " clicks") + " · " + a.title : LABELS[a.reason] || a.reason;
          list.appendChild(el("li", {}, [el("span", { text: what }), el("span", { className: "wallet-amt" + (a.deltaCents > 0 ? " is-plus" : ""), text: (a.deltaCents > 0 ? "+" : "−") + money(Math.abs(a.deltaCents)) }), el("span", { className: "small muted", text: fmtDate(a.date) })]));
        });
      }).catch(function() {
      });
    }
    function checkTopupReturn() {
      var params = new URLSearchParams(location.search);
      var id = params.get("topup");
      if (!id) return;
      var cancelled = params.get("cancelled") === "1";
      history.replaceState(null, "", "dashboard.html");
      if (id === "cancelled") {
        toast("Payment cancelled. Nothing was charged.", "error");
        return;
      }
      var tries = 0;
      (function check() {
        api("/api/employer/topups/" + encodeURIComponent(id) + (cancelled ? "?cancelled=1" : "")).then(function(res) {
          if (res.status === "cancelled" || res.status === "dismissed") {
            loadWallet();
            toast("Payment cancelled. Nothing was charged.", "error");
            return;
          }
          if (res.status === "paid") {
            renderWallet(res.wallet);
            loadWallet();
            toast(money(res.creditCents) + " added to your balance. Thank you!", "ok");
            return;
          }
          if (res.status === "failed") {
            toast("That payment didn't go through. Nothing was added.", "error");
            return;
          }
          if (++tries < 10) setTimeout(check, 3e3);
          else toast("We're still waiting for PayPal to confirm your payment. Your balance will update automatically.", "ok");
        }).catch(function() {
        });
      })();
    }
    function setMeter(meter, used, limit, disabled) {
      var bar = meter.querySelector("span");
      var pct = limit === null ? 100 : limit === 0 ? 0 : Math.min(100, used / limit * 100);
      bar.style.width = pct + "%";
      meter.classList.toggle("is-full", limit !== null && limit > 0 && used >= limit);
      meter.classList.toggle("is-unlimited", limit === null);
      meter.classList.toggle("is-disabled", !!disabled);
    }
    function renderJobs() {
      var listEl = $("[data-job-list]");
      listEl.innerHTML = "";
      var counts = { active: 0, draft: 0, closed: 0 };
      state.jobs.forEach(function(job) {
        counts[job.status]++;
        listEl.appendChild(jobRow(job));
      });
      $("[data-jobs-empty]").hidden = state.jobs.length > 0;
      $("[data-jobs-count]").textContent = state.jobs.length ? counts.active + " active · " + counts.draft + " draft · " + counts.closed + " closed" : "";
      renderOverview();
    }
    function jobRow(job) {
      var meta = [job.pillar, job.skills && job.skills.work_type, job.weeklyHours ? job.weeklyHours.replace("-", "–") + " hrs/week" : null, job.timeZone].filter(Boolean).join(" · ");
      var statusLabel = { active: "Live", draft: "Draft", closed: "Closed" }[job.status];
      var REVIEW = { pending: ["Pending review", "We check each new employer's first job, and posts with certain words, before specialists see them. Usually within 24 hours; we'll email you."], reported: ["Under review", "Specialists reported this job, so it's hidden while we take a look. We'll email you."], rejected: ["Not approved", job.reviewNote ? "Reason: " + job.reviewNote + " You can edit it and publish again." : "You can edit it and publish again."] }[job.review];
      var actions = el("div", { className: "job-actions" });
      function action(label, cls, handler) {
        var b = el("button", { type: "button", className: cls, text: label });
        b.addEventListener("click", function() {
          b.disabled = true;
          handler().finally(function() {
            b.disabled = false;
          });
        });
        actions.appendChild(b);
      }
      if (job.status !== "active") action(job.status === "closed" ? "Reopen" : "Publish", "btn btn-primary btn-sm", function() {
        return publish(job);
      });
      if (job.status === "active") action("Close", "btn btn-secondary btn-sm", function() {
        return closeJob(job);
      });
      if (job.status === "draft") action("Delete", "btn-link btn-link-danger", function() {
        return removeDraft(job);
      });
      var sp = job.sponsorship;
      if (job.status === "active" && !job.review && !job.featuredUntil) action("Feature", "btn-link", function() {
        return api("/api/employer/jobs/" + encodeURIComponent(job.id) + "/feature", { method: "POST", body: {} }).then(function() {
          toast("Featured for 7 days at the top of its category.", "ok");
          return loadJobs();
        }, function(err) {
          toast(err.message, "error");
        });
      });
      if (job.status === "active") {
        var sb = el("button", { type: "button", className: "btn btn-sm " + (sp && sp.status === "active" ? "btn-secondary" : "btn-accent"), text: sp && sp.status === "active" ? "Sponsoring" : "Sponsor" });
        sb.addEventListener("click", function() {
          openSponsor(job);
        });
        actions.insertBefore(sb, actions.firstChild);
      }
      return el("li", { className: "job-row status-" + job.status }, [el("div", { className: "job-main" }, [REVIEW ? el("span", { className: "status-pill status-pill-review", text: REVIEW[0] }) : el("span", { className: "status-pill status-pill-" + job.status, text: statusLabel }), el("h3", { className: "job-title", text: job.title }), REVIEW ? el("p", { className: "job-review-note small", text: REVIEW[1] }) : null, el("p", { className: "job-meta small muted", text: meta || "No details yet" }), job.applicationCount > 0 ? el("a", { className: "job-apps small", href: "applications.html?job=" + encodeURIComponent(job.id), text: job.applicationCount + (job.applicationCount === 1 ? " application" : " applications") + " →" }) : job.status === "active" ? el("p", { className: "job-apps small muted", text: "No applications yet" }) : null, job.matches ? el("a", { className: "job-apps small", href: "talent.html?job=" + encodeURIComponent(job.id), text: (job.matches.strong === 1 ? "1 specialist matches" : job.matches.strong + " specialists match") + " 70%+ · Find matching specialists →" }) : null, job.featuredUntil ? el("p", { className: "job-sponsor small is-on" }, [el("strong", { text: "Featured" }), " · " + trx("until") + " " + fmtDate(job.featuredUntil)]) : null, sp ? el("p", { className: "job-sponsor small" + (sp.status === "active" ? " is-on" : "") }, [el("strong", { text: sp.status === "active" && job.status === "active" ? "Sponsored" : "Sponsoring paused" }), " · " + sp.clicksToday + (sp.clicksToday === 1 ? " click" : " clicks") + " today (" + money(sp.spentTodayCents) + " of " + money(sp.dailyBudgetCents) + ") · " + sp.clicksTotal + " total (" + money(sp.spentTotalCents) + ") · up to " + money(sp.maxCpcCents) + "/click"]) : null]), actions]);
    }
    function publish(job) {
      return api("/api/employer/jobs/" + job.id + "/publish", { method: "POST", body: {} }).then(function(res) {
        toast(res.job.review === "pending" ? "“" + job.title + "” was sent for review. It usually goes live within 24 hours; we'll email you." : "“" + job.title + "” is live.", "ok");
        renderWallet(res.wallet);
        return loadJobs();
      }, function(err) {
        if (err.data && err.data.error === "confirm_email") return confirmEmail().then(function(ok) {
          if (ok) return publish(job);
        });
        throw err;
      }).catch(handleApiError);
    }
    function closeJob(job) {
      return api("/api/employer/jobs/" + job.id + "/close", { method: "POST", body: {} }).then(function(res) {
        toast("“" + job.title + "” is closed. Specialists can no longer apply.", "ok");
        renderWallet(res.wallet);
        return loadJobs();
      }).catch(handleApiError);
    }
    function removeDraft(job) {
      if (!confirm("Delete the draft “" + job.title + "”? This can't be undone.")) return Promise.resolve();
      return api("/api/employer/jobs/" + job.id, { method: "DELETE" }).then(loadJobs).catch(handleApiError);
    }
    function openSponsor(job) {
      var dialog = $("[data-sponsor-dialog]");
      var form = $("[data-sponsor-form]");
      var w = state.me.wallet || {};
      var sp = job.sponsorship;
      var min = (w.minCpcCents || 10) / 100, suggested = (w.suggestedCpcCents || 25) / 100;
      $("[data-sponsor-title]").textContent = "Sponsor “" + job.title + "”";
      $("[data-sponsor-cpc-hint]").textContent = "Minimum " + money(min * 100) + ", suggested " + money(suggested * 100) + ". You often pay less: one cent above the next sponsored job.";
      form.elements.max_cpc.min = min.toFixed(2);
      form.elements.max_cpc.value = sp ? (sp.maxCpcCents / 100).toFixed(2) : suggested.toFixed(2);
      form.elements.daily_budget.value = sp ? String(Math.round(sp.dailyBudgetCents / 100)) : "5";
      var pause = $("[data-sponsor-pause]");
      pause.hidden = !(sp && sp.status === "active");
      $("[data-sponsor-save]").textContent = sp && sp.status === "active" ? "Save changes" : "Start sponsoring";
      function estimate() {
        var cpc = Number(form.elements.max_cpc.value), budget = Number(form.elements.daily_budget.value);
        var box = $("[data-sponsor-estimate]");
        box.innerHTML = "";
        if (cpc > 0 && budget > 0 && job.matches) {
          box.appendChild(el("span", { text: "Shown as Sponsored to specialists who match your job at least 50% (" + job.matches.audience + " right now)." }));
          box.appendChild(document.createTextNode(" "));
        }
        box.appendChild(el("span", { text: cpc > 0 && budget > 0 ? "Up to about " + Math.floor(budget / cpc) + " clicks a day. Your balance: " + money(w.balanceCents) + ". Free credit left today: " + money(w.freeLeftTodayCents || 0) + "." + (w.balanceCents + (w.freeLeftTodayCents || 0) < cpc * 100 ? " Add funds so your job can show." : "") : "" }));
      }
      form.oninput = estimate;
      estimate();
      function save(status) {
        ["max_cpc", "daily_budget"].forEach(function(n) {
          showFieldError(form.elements[n], "");
        });
        return api("/api/employer/jobs/" + job.id + "/sponsor", { method: "PUT", body: { max_cpc: form.elements.max_cpc.value, daily_budget: form.elements.daily_budget.value, status } }).then(function(res) {
          dialog.close();
          renderWallet(res.wallet);
          if (status === "paused") toast("Sponsoring paused for “" + job.title + "”.", "ok");
          else if (res.wallet.balanceCents + (res.wallet.freeLeftTodayCents || 0) < res.sponsorship.maxCpcCents) {
            toast("Saved. Add funds so “" + job.title + "” can show as Sponsored.", "ok");
            openFunds({ reason: "sponsor" });
          } else toast("“" + job.title + "” is now sponsored.", "ok");
          return loadJobs();
        }).catch(function(err) {
          var target = err.data && err.data.field && form.elements[err.data.field];
          if (target) showFieldError(target, err.message);
          else toast(err.message, "error");
        });
      }
      form.onsubmit = function(e) {
        e.preventDefault();
        save("active");
      };
      pause.onclick = function() {
        save("paused");
      };
      dialog.showModal();
    }
    function handleApiError(err) {
      if (handleFunds(err)) return;
      if (err.status === 401) {
        location.replace("login.html?next=dashboard.html");
        return;
      }
      toast(err.message, "error");
    }
    function savePendingJob() {
      var pending = readPending(PENDING);
      if (!pending) return;
      return api("/api/employer/onboard", { method: "POST", body: pending }).then(function(res) {
        clearPending(PENDING);
        toast("Your job post “" + res.job.title + "” was saved as a draft. Publish it when you're ready.", "ok");
        return loadJobs();
      }).catch(function(err) {
        toast("We couldn't save your prepared job post: " + err.message, "error");
      });
    }
  }
  function initTalent() {
    wireLogout();
    var form = $("[data-filters]");
    var page2 = 1;
    var sub = null;
    var timer;
    var jobSelect = $("[data-job-select]");
    if (query("q") && form.elements.q) form.elements.q.value = query("q").slice(0, 80);
    var wantJob = query("job");
    requireRole(["employer"], "talent.html").then(function(me) {
      if (!me.employer) {
        location.replace("dashboard.html");
        return;
      }
      load();
    }).catch(function() {
    });
    var onlyShortlist = false, savedSearches = [];
    function params() {
      var p = new URLSearchParams();
      var fd = new FormData(form);
      fd.forEach(function(v, k) {
        if (v) p.append(k, v);
      });
      if (onlyShortlist) p.set("shortlist", "1");
      p.set("page", page2);
      return p;
    }
    function searchTools() {
      var bar = $("[data-search-tools]");
      if (!bar) {
        bar = el("div", { className: "search-tools", "data-search-tools": "" });
        var count = $("[data-results-count]");
        count.parentNode.insertBefore(bar, count.nextSibling);
      }
      bar.innerHTML = "";
      var cb = el("input", { type: "checkbox" });
      cb.checked = onlyShortlist;
      cb.addEventListener("change", function() {
        onlyShortlist = cb.checked;
        page2 = 1;
        load().then(null, function() {
        });
      });
      bar.appendChild(el("label", { className: "check-row search-tools-check" }, [cb, el("span", { text: "★ " + trx("Shortlist only") })]));
      var save = el("button", { type: "button", className: "btn-link", text: "Save this search" });
      save.addEventListener("click", function() {
        var name = window.prompt(trx("Name this search, for example “Estimators who use PlanSwift”"));
        if (!name) return;
        var q = params();
        q.delete("page");
        q.delete("shortlist");
        api("/api/employer/searches", { method: "POST", body: { name, query: q.toString() } }).then(function(r) {
          savedSearches = r.searches;
          toast("Search saved.", "ok");
          searchTools();
        }, function(err) {
          toast(err.message, "error");
        });
      });
      bar.appendChild(save);
      if (savedSearches.length) {
        var sel = el("select", { "aria-label": trx("Saved searches") }, [el("option", { value: "", text: trx("Saved searches…") })].concat(savedSearches.map(function(x) {
          return el("option", { value: x.id, "data-no-translate": "", text: x.name });
        })));
        sel.addEventListener("change", function() {
          var x = savedSearches.filter(function(y) {
            return y.id === sel.value;
          })[0];
          if (!x) return;
          var q = new URLSearchParams(x.query);
          Array.prototype.forEach.call(form.elements, function(f) {
            if (!f.name) return;
            if (f.type === "checkbox" || f.type === "radio") f.checked = q.getAll(f.name).indexOf(f.value) !== -1;
            else f.value = q.get(f.name) || "";
          });
          page2 = 1;
          load();
        });
        var del = el("button", { type: "button", className: "btn-link btn-link-danger", text: "Delete" });
        del.addEventListener("click", function() {
          if (!sel.value) return;
          api("/api/employer/searches/" + encodeURIComponent(sel.value), { method: "DELETE" }).then(function() {
            savedSearches = savedSearches.filter(function(y) {
              return y.id !== sel.value;
            });
            searchTools();
          });
        });
        bar.appendChild(sel);
        bar.appendChild(del);
      }
    }
    api("/api/employer/searches").then(function(r) {
      savedSearches = r.searches || [];
      searchTools();
    }, function() {
    });
    function load() {
      return api("/api/talent?" + params().toString()).then(render).catch(function(err) {
        if (err.status === 409) location.replace("dashboard.html");
        else toast(err.message, "error");
      });
    }
    function fillJobs(jobs) {
      if (jobSelect.options.length > 1 || !jobs || !jobs.length) return false;
      jobs.forEach(function(j) {
        jobSelect.appendChild(el("option", { value: j.id, text: j.title + (j.status === "draft" ? " (draft)" : "") }));
      });
      $("[data-match-picker]").hidden = false;
      if (wantJob && jobs.some(function(j) {
        return j.id === wantJob;
      })) {
        jobSelect.value = wantJob;
        wantJob = null;
        return true;
      }
      return false;
    }
    function render(res) {
      sub = res.wallet;
      if (fillJobs(res.myJobs)) {
        page2 = 1;
        load();
        return;
      }
      $("[data-strong-wrap]").hidden = !jobSelect.value;
      $("[data-plan-note]").textContent = trx("Browsing specialists is free. Replying to applicants is always free.");
      $("[data-results-count]").textContent = (res.total === 1 ? "1 specialist" : res.total + " specialists") + (res.job ? " · best match for “" + res.job.title + "” first" : res.tools ? " · most software matches first" : "");
      var list = $("[data-results]");
      list.innerHTML = "";
      res.results.forEach(function(p) {
        var view = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "View profile" });
        view.addEventListener("click", function() {
          openProfile(p.id);
        });
        var star = el("button", { type: "button", className: "btn-link shortlist-btn" + (p.shortlisted ? " is-on" : ""), "aria-pressed": String(!!p.shortlisted), text: p.shortlisted ? "★ " + trx("Shortlisted") : "☆ " + trx("Shortlist") });
        star.addEventListener("click", function() {
          var on = !p.shortlisted;
          api("/api/employer/shortlist/" + encodeURIComponent(p.id), { method: on ? "PUT" : "DELETE", body: on ? {} : void 0 }).then(function() {
            p.shortlisted = on;
            star.classList.toggle("is-on", on);
            star.setAttribute("aria-pressed", String(on));
            star.textContent = on ? "★ " + trx("Shortlisted") : "☆ " + trx("Shortlist");
          }, function(err) {
            toast(err.message, "error");
          });
        });
        var actions = el("div", { className: "talent-actions" }, [view, contactButton(p, false), star]);
        var card = profileCard(p, { tag: "li", action: actions });
        var extra = p.match && p.match.score !== null ? matchSummary(p.match, "Has") : p.toolHits !== null && p.toolHits !== void 0 ? el("p", { className: "small match-have", text: "Uses " + p.toolHits + " of " + res.tools + " selected software" }) : null;
        if (extra) card.insertBefore(extra, card.children[1] || null);
        list.appendChild(card);
      });
      $("[data-results-empty]").hidden = res.total > 0;
      var pager = $("[data-pager]");
      pager.hidden = res.pages <= 1;
      $("[data-page-label]").textContent = "Page " + res.page + " of " + res.pages;
      $("[data-prev]").disabled = res.page <= 1;
      $("[data-next]").disabled = res.page >= res.pages;
    }
    function contactButton(p, large, contact) {
      contact = contact || {};
      return messageAction({ workerId: p.id, name: p.name, conversationId: contact.conversationId }, contact, large);
    }
    function openProfile(id) {
      api("/api/talent/" + encodeURIComponent(id)).then(function(res) {
        var p = res.profile;
        var body = $("[data-profile-body]");
        body.innerHTML = "";
        var c = res.contact;
        var contactBox = el("div", { className: "contact-box" }, [el("p", { className: "small", text: (c.alreadyContacted ? "You're already in touch with " + p.name + ". Messages are free." : "Messaging is free.") + " Their email and phone stay private: you talk through Puente VA messages." }), contactButton(p, true, c)]);
        body.appendChild(el("div", { className: "pd-head" }, [avatar(p, true), el("div", {}, [el("h2", { id: "pd-name", className: "pd-name", text: p.name }), el("p", { className: "pd-headline", text: p.headline }), personBadges(p), el("p", { className: "small muted", text: [p.city, p.rate].filter(Boolean).join(" · ") })])]));
        body.appendChild(contactBox);
        detailSections(p).forEach(function(s) {
          if (s) body.appendChild(s);
        });
        body.appendChild(reportSpecialistLink(p, res.reportReasons));
        $("[data-profile-dialog]").showModal();
      }).catch(function(err) {
        toast(err.message, "error");
      });
    }
    form.addEventListener("change", function() {
      page2 = 1;
      load();
    });
    form.addEventListener("input", function(e) {
      if (e.target.name !== "q") return;
      clearTimeout(timer);
      timer = setTimeout(function() {
        page2 = 1;
        load();
      }, 300);
    });
    form.addEventListener("submit", function(e) {
      e.preventDefault();
    });
    $("[data-clear-filters]").addEventListener("click", function() {
      form.reset();
      page2 = 1;
      load();
    });
    if (jobSelect) jobSelect.addEventListener("change", function() {
      if (!jobSelect.value) form.elements.strong.checked = false;
    });
    $("[data-prev]").addEventListener("click", function() {
      page2--;
      load().then(function() {
        window.scrollTo(0, 0);
      });
    });
    $("[data-next]").addEventListener("click", function() {
      page2++;
      load().then(function() {
        window.scrollTo(0, 0);
      });
    });
  }
  function initProfile() {
    wireLogout();
    var PENDING = "pv_pending_vaApplication";
    var lastProfile = null;
    appShell({ home: "profile", title: "Dashboard", preload: ["/jobs"], onShowHome: function() {
      if (lastProfile) renderOverview(lastProfile);
    } });
    (function() {
      var q = new URLSearchParams(location.search), pid = q.get("specpay");
      if (!pid) return;
      var cancelled = q.get("cancelled") === "1";
      q.delete("specpay");
      q.delete("cancelled");
      history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q.toString() : ""));
      api("/api/toolkit/spec-plan/confirm/" + encodeURIComponent(pid), { method: "POST", body: { cancelled } }).then(function(r) {
        var msg = r.status === "paid" ? trx("Payment received. Specialist Pro is on until") + " " + String(r.until || "").slice(0, 10) + "." : r.status === "cancelled" ? trx("Payment cancelled. Nothing was charged.") : r.status === "failed" ? trx("The payment didn't go through. Nothing was charged.") : trx("PayPal is still processing the payment. Specialist Pro turns on as soon as it's confirmed.");
        toast(msg, r.status === "paid" || r.status === "pending" ? "ok" : "error");
      }, function(e) {
        toast(e.message, "error");
      });
    })();
    requireRole(["worker"], "profile.html").then(function() {
      var pending = readPending(PENDING);
      var save = pending ? api("/api/worker/profile", { method: "POST", body: pending }).then(function() {
        clearPending(PENDING);
        toast("Your profile is saved. We'll email you about your language assessment.", "ok");
      }).catch(function(err) {
        toast("We couldn't save your profile: " + err.message, "error");
      }) : Promise.resolve();
      return save.then(load);
    }).catch(function() {
    });
    function load() {
      return api("/api/worker/profile").then(function(res) {
        $("[data-loading]").hidden = true;
        if (!res.profile) {
          $("[data-no-profile]").hidden = false;
          return;
        }
        render(res);
        renderAlerts();
        lastProfile = res;
        renderOverview(res);
      });
    }
    function renderStrength(res, alerts) {
      var p = res.profile || {}, v = res.voices || {}, ver = res.verification || {}, ph = res.photo;
      var tools = p.tools || [], rated = Object.keys(p.skillRatings || {}).filter(function(k) {
        return tools.indexOf(k) !== -1;
      }).length;
      var ok = function(x) {
        return x && (x.status === "approved" || x.status === "pending");
      };
      var steps = [["Profile photo", !!(ph && ph.status !== "rejected"), "apply.html#step-profile", "Add a photo"], ["Voice introduction in English", ok(v.en), "#voice", "Record it"], ["Voice introduction in Spanish", ok(v.es), "#voice", "Record it"], ["ID verified", ver.status === "approved" || ver.status === "pending", "#verify", "Verify my ID"], ["Software skills rated", tools.length > 0 && rated >= tools.length, tools.length ? "#skills" : "apply.html", tools.length ? "Rate them" : "Add software"], ["Job alerts on", !!alerts.saved, "#alerts", "Turn on"]];
      var done = steps.filter(function(x) {
        return x[1];
      }).length, pct = Math.round(done / steps.length * 100);
      var verified = done === steps.length && ver.status === "approved";
      profileState = { known: true, verified };
      (function() {
        var chip = $("[data-status-chip]"), badge = $("[data-status-badge]"), msg = $("[data-status-msg]"), todo = $("[data-status-todo]");
        var label = verified ? "✓ " + trx("Verified") : trx("Needs update"), cls = verified ? "tier-pro" : "tk-needs";
        if (chip) {
          chip.hidden = false;
          chip.textContent = label;
          chip.className = "tk-status-chip tier-badge " + cls;
        }
        if (badge) {
          badge.textContent = label;
          badge.className = "tier-badge " + cls;
        }
        if (msg) msg.textContent = verified ? trx("Your profile is complete and your ID is verified. Clients see your Verified badge.") : trx("Complete your profile to become Verified. Verified specialists get more messages from clients.");
        if (todo) {
          todo.innerHTML = "";
          steps.forEach(function(x) {
            if (x[1] && !(x[0] === "ID verified" && ver.status !== "approved")) return;
            if (x[0] === "ID verified" && ver.status === "pending") {
              todo.appendChild(el("li", {}, [el("span", { className: "tk-todo-wait", text: trx("ID check in progress") })]));
              return;
            }
            todo.appendChild(el("li", {}, [el("a", { className: "btn btn-secondary btn-sm", href: x[2], text: x[3] }), " ", el("span", { className: "small muted", text: x[0] })]));
          });
        }
      })();
      $("[data-strength-pct]").textContent = pct + "%";
      $("[data-strength-bar]").style.width = pct + "%";
      var list = $("[data-strength-list]");
      list.innerHTML = "";
      steps.slice().sort(function(a, b) {
        return a[1] - b[1];
      }).forEach(function(x) {
        var wait = x[0] === "ID verified" && ver.status === "pending";
        var isDone = x[1] && !(x[0] === "ID verified" && ver.status !== "approved" && !wait);
        list.appendChild(el("li", { className: isDone && !wait ? "is-done" : "" }, [el("span", { className: "dash-step-mark", "aria-hidden": "true", text: isDone && !wait ? "✓" : "" }), el("span", { className: "dash-step-label", text: x[0] }), isDone && !wait ? null : wait ? el("span", { className: "btn btn-secondary btn-sm tk-todo-wait", text: trx("ID check in progress") }) : el("a", { className: "btn btn-secondary btn-sm", href: x[2], text: x[3] })]));
      });
      $("[data-strength]").hidden = verified;
      function fold(k, txt) {
        var n = $('[data-fold="' + k + '"]');
        if (n) n.textContent = txt;
      }
      var vs = function(x) {
        return !x ? "—" : x.status === "approved" ? "✓" : x.status === "pending" ? trx("in review") : "✗";
      };
      fold("preview", trx("Your email, phone and full name are never shown"));
      fold("alerts", alerts.saved ? trx("On") : trx("Off"));
      fold("voice", trx("English") + " " + vs(v.en) + " · " + trx("Spanish") + " " + vs(v.es));
      fold("verify", ver.status === "approved" ? "✓ " + trx("Verified") : ver.status === "pending" ? trx("In review") : trx("Not verified yet"));
      fold("skills", tools.length ? rated + " / " + tools.length + " " + trx("rated") : trx("No software listed"));
      fold("reviews", String((res.reviews || []).length));
    }
    function renderForMe(jobs, canApply) {
      var top = jobs.filter(function(j) {
        return !j.applied && j.match && j.match.score !== null;
      }).sort(function(a, b) {
        return b.match.score - a.match.score;
      }).slice(0, 5);
      var list = $("[data-forme-list]");
      list.innerHTML = "";
      top.forEach(function(j) {
        var href = "jobs.html?job=" + encodeURIComponent(j.id);
        var logo = j.companyLogo ? el("img", { className: "dfj-logo", src: j.companyLogo, alt: "", width: "40", height: "40", loading: "lazy" }) : el("span", { className: "dfj-logo dfj-initial", "aria-hidden": "true", text: String(j.company || "?").charAt(0) });
        list.appendChild(el("li", { className: "dfj" }, [el("div", { className: "dfj-top" }, [logo, el("span", { className: "dfj-match", title: trx("How well this fits your profile"), text: j.match.score + "%" })]), el("a", { className: "dfj-title", href, "data-no-translate": "", text: j.title }), el("span", { className: "dfj-co small muted", "data-no-translate": "", text: j.company || "" }), j.payOffer ? el("span", { className: "dfj-pay", "data-no-translate": "", text: j.payOffer }) : null, el("a", { className: "btn btn-primary btn-sm dfj-go", href, text: canApply ? "View & apply" : "View" })]));
      });
      $("[data-forme]").hidden = !top.length;
    }
    function openFold(hash) {
      var d = hash && document.getElementById(hash.slice(1));
      if (d && d.tagName === "DETAILS") {
        d.open = true;
        d.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    document.addEventListener("click", function(e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a) setTimeout(function() {
        openFold(a.getAttribute("href"));
      }, 0);
    });
    if (location.hash) setTimeout(function() {
      openFold(location.hash);
    }, 1200);
    function renderOverview(res) {
      Promise.all([api("/api/worker/applications").catch(function() {
        return { applications: [] };
      }), api("/api/conversations-unread").catch(function() {
        return { unread: 0 };
      }), api("/api/worker/alerts").catch(function() {
        return { alerts: {} };
      }), api("/api/jobs").catch(function() {
        return { jobs: [] };
      }), api("/api/worker/insights").catch(function() {
        return null;
      }), api("/api/mail/me").catch(function() {
        return null;
      })]).then(function(r) {
        var apps = r[0].applications || [], unread = r[1].unread || 0, now = Date.now(), DAY = 864e5;
        renderShortcuts(unread, r[5]);
        renderInsights(apps, r[4], r[5]);
        renderStrength(res, r[2].alerts || {});
        renderForMe(r[3].jobs || [], res.status === "visible");
        var week = apps.filter(function(a) {
          return now - Date.parse(a.appliedAt) < 7 * DAY;
        }).length;
        var opened = apps.filter(function(a) {
          return a.viewed;
        }).length;
        var upcoming = apps.filter(function(a) {
          return a.interview && a.interview.status === "confirmed" && a.interview.chosen && Date.parse(a.interview.chosen) > now;
        });
        var invites = apps.filter(function(a) {
          return a.interview && a.interview.status === "sent";
        });
        var offers = apps.filter(function(a) {
          return a.offer && a.offer.status === "sent";
        });
        var screens = apps.filter(function(a) {
          return a.screening && a.screening.sent && !a.screening.submitted && !a.told;
        });
        var st = STATUS[res.status] || STATUS.awaiting_assessment;
        function tile(href, label, value, sub, warn, icon) {
          var a = el("a", { className: "tk-stat dash-stat has-ic" + (warn ? " tk-warn" : ""), href, title: sub || "" }, [el("span", { className: "dash-chip", "aria-hidden": "true" }, [el("span", { className: "xi xi-" + icon })]), el("span", { className: "dash-st" }, [el("strong", { className: "tk-stat-value", text: String(value) }), el("span", { className: "tk-stat-label", text: label })]), sub ? el("span", { className: "tk-stat-sub", text: sub }) : null]);
          return a;
        }
        var box = $("[data-dash-stats]");
        box.innerHTML = "";
        [tile("#status", trx("Profile"), profileState.verified ? trx("Verified") : trx("Update"), "", !profileState.verified, profileState.verified ? "check" : "pencil"), tile("toolkit.html#career", trx("Applied"), apps.length, week + " " + trx("this week") + " · " + opened + " " + trx("opened"), false, "forward"), tile("messages.html", trx("Unread"), unread, "", unread > 0, "mail"), tile("toolkit.html#career", trx("Interviews"), upcoming.length, invites.length ? invites.length + " " + trx("to schedule") : "", invites.length > 0, "calendar"), tile("toolkit.html#career", trx("Offers"), offers.length, "", offers.length > 0, "star")].forEach(function(t) {
          box.appendChild(t);
        });
        swipeHints(box);
        var items = [];
        offers.forEach(function(a) {
          items.push(el("li", {}, [el("strong", { text: "Job offer:" }), " ", el("span", { "data-no-translate": "", text: a.title + " · " + a.company }), " ", el("a", { href: "offer.html?o=" + encodeURIComponent(a.offer.id), text: "Review the offer" })]));
        });
        invites.forEach(function(a) {
          items.push(el("li", {}, [el("strong", { text: "Interview invitation:" }), " ", el("span", { "data-no-translate": "", text: a.company }), " ", el("a", { href: "interview.html?i=" + encodeURIComponent(a.interview.id), text: "Choose a time" })]));
        });
        screens.forEach(function(a) {
          items.push(el("li", {}, [el("strong", { text: "Screening questions:" }), " ", el("span", { "data-no-translate": "", text: a.title }), " ", el("a", { href: "screening.html?a=" + encodeURIComponent(a.id), text: "Answer them" })]));
        });
        if (unread) items.push(el("li", {}, [el("span", { text: unread + " " + trx(unread === 1 ? "unread message." : "unread messages.") }), " ", el("a", { href: "messages.html", text: "Open Messages" })]));
        if (!apps.length && res.status === "visible") items.push(el("li", {}, [el("span", { text: "You haven't applied to a job yet." }), " ", el("a", { href: "jobs.html", text: "Find jobs" })]));
        var att = $("[data-dash-attention]");
        att.innerHTML = "";
        if (items.length) {
          att.appendChild(el("strong", { className: "dash-att-title", text: "Needs your attention" }));
          att.appendChild(el("ul", {}, items.slice(0, 6)));
        }
        att.hidden = !items.length;
        var list = $("[data-dash-recent-list]");
        list.innerHTML = "";
        apps.slice(0, 5).forEach(function(a) {
          var status = a.offer && a.offer.status === "accepted" ? "Hired" : a.offer && a.offer.status === "sent" ? "Offer" : a.interview ? "Interview" : a.told || a.jobStatus === "closed" ? "Closed" : a.screening && a.screening.sent ? "Screening" : a.viewed ? "Opened" : "Sent";
          list.appendChild(el("li", { className: "dash-app" }, [el("span", { className: "dash-app-photo dash-app-initial", "aria-hidden": "true", text: String(a.company || "?").charAt(0) }), el("div", { className: "dash-app-main" }, [el("strong", { "data-no-translate": "", text: a.title }), el("span", { className: "small muted", "data-no-translate": "", text: a.company }), el("span", { className: "small muted", text: fmtDate(a.appliedAt) })]), el("span", { className: "dash-app-meta" }, [el("span", { className: "status-pill dash-pill-" + status.toLowerCase(), text: status })])]));
        });
        $("[data-dash-recent]").hidden = !apps.length;
      });
    }
    function renderShortcuts(unread, mail) {
      var box = $("[data-dash-shortcuts]");
      if (!box) return;
      var mailUnread = mail && mail.counts && mail.counts.inbox ? mail.counts.inbox.unread : 0;
      var items = [["jobs.html", "search", "Find jobs"], ["toolkit.html#mail", "mail", "Puente Mail", mailUnread], ["messages.html", "chat", "Messages", unread], ["toolkit.html#career", "star", "My applications"], ["toolkit.html#ea", "sun", "Executive desk"], ["toolkit.html#estimates", "calc", "Estimating"], ["toolkit.html#projects", "board", "Projects"], ["apply.html", "pen", "Edit my profile"], ["career.html", "learn", "Learning Resources"]];
      box.innerHTML = "";
      items.forEach(function(it) {
        box.appendChild(el("a", { className: "dash-shortcut", href: it[0] }, [el("img", { className: "dash-shortcut-img", src: window.PVBASE + "img/dash/" + ({ search: "jobs", mail: "mail", chat: "messages", star: "applications", sun: "executive", calc: "estimating", board: "projects", pen: "profile", learn: "learning" }[it[1]] || "jobs") + ".jpg", alt: "", width: "400", height: "300", loading: "lazy" }), el("span", { className: "dash-shortcut-label", text: it[2] }), it[3] ? el("b", { className: "dash-shortcut-n", text: String(it[3]) }) : null]));
      });
    }
    function renderInsights(apps, ins, mail) {
      var card = $("[data-dash-insights]"), body = $("[data-dash-insights-body]");
      if (!card || !body) return;
      var now = Date.now(), DAY = 864e5, loc = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
      var a30 = apps.filter(function(a) {
        return now - Date.parse(a.appliedAt) < 30 * DAY;
      });
      var opened = apps.filter(function(a) {
        return a.viewed;
      }).length;
      var screened = apps.filter(function(a) {
        return a.screening && a.screening.sent;
      }).length;
      var interviewed = apps.filter(function(a) {
        return a.interview || a.offer;
      }).length;
      var offered = apps.filter(function(a) {
        return a.offer;
      }).length;
      var hired = apps.filter(function(a) {
        return a.offer && a.offer.status === "accepted";
      }).length;
      var pct = function(n, d) {
        return d ? Math.round(n * 100 / d) + "%" : "—";
      };
      function metric(label, value, sub, cls) {
        return el("div", { className: "dash-metric" + (cls ? " " + cls : "") }, [el("span", { className: "dash-metric-label", text: label }), el("strong", { className: "dash-metric-value", text: String(value) }), sub ? el("span", { className: "dash-metric-sub", text: sub }) : null]);
      }
      function bars(values, labels, title, unitOne, unitMany) {
        var max = Math.max.apply(null, values.concat([1]));
        var total = values.reduce(function(a, b) {
          return a + b;
        }, 0);
        return el("figure", { className: "dash-chart" }, [el("figcaption", { className: "dash-chart-title" }, [el("span", { text: title }), el("b", { text: " " + total })]), el("div", { className: "dash-bars", role: "img", "aria-label": trx(title) + ": " + total }, values.map(function(v2, i) {
          return el("span", { className: "dash-vbar" + (v2 ? "" : " is-zero"), style: "height:" + Math.max(v2 ? 8 : 3, Math.round(v2 * 100 / max)) + "%", title: labels[i] + ": " + v2 + " " + trx(v2 === 1 ? unitOne : unitMany) });
        })), el("div", { className: "dash-chart-axis small muted" }, [el("span", { text: labels[0] }), el("span", { text: labels[labels.length - 1] })])]);
      }
      body.innerHTML = "";
      var stEl = $("[data-insights-status]");
      if (stEl) stEl.textContent = (ins && ins.views ? ins.views.last30 + " " + trx("profile views") + " · " : "") + a30.length + " " + trx(a30.length === 1 ? "application" : "applications") + " · " + trx("last 30 days");
      var v = ins && ins.views;
      var trend = v ? v.prev30 ? Math.round((v.last30 - v.prev30) * 100 / v.prev30) : v.last30 ? 100 : 0 : 0;
      body.appendChild(el("div", { className: "dash-metrics" }, [v ? metric(trx("Profile views"), v.last30, (v.companies30 ? v.companies30 + " " + trx(v.companies30 === 1 ? "company" : "companies") + " · " : "") + (trend > 0 ? "▲ " + trend + "%" : trend < 0 ? "▼ " + Math.abs(trend) + "%" : "—") + " " + trx("vs the 30 days before"), trend > 0 ? "is-up" : trend < 0 ? "is-down" : "") : null, metric(trx("Applications"), a30.length, apps.length + " " + trx("in total")), metric(trx("Opened by the client"), pct(opened, apps.length), opened + " / " + apps.length), metric(trx("Reached an interview"), pct(interviewed, apps.length), interviewed + " / " + apps.length), metric(trx("Offers"), offered, hired + " " + trx(hired === 1 ? "hire" : "hires"))]));
      var charts = el("div", { className: "dash-charts" });
      if (v) charts.appendChild(bars(v.daily.map(function(d) {
        return d.n;
      }), v.daily.map(function(d) {
        return (/* @__PURE__ */ new Date(d.day + "T12:00:00Z")).toLocaleDateString(loc, { month: "short", day: "numeric" });
      }), trx("Profile views per day"), "view", "views"));
      var weeks = [], wl = [];
      for (var w = 7; w >= 0; w--) {
        var from = now - (w + 1) * 7 * DAY, to = now - w * 7 * DAY;
        weeks.push(apps.filter(function(a) {
          var t2 = Date.parse(a.appliedAt);
          return t2 >= from && t2 < to;
        }).length);
        wl.push(new Date(from + DAY).toLocaleDateString(loc, { month: "short", day: "numeric" }));
      }
      charts.appendChild(bars(weeks, wl, trx("Applications per week"), "application", "applications"));
      body.appendChild(charts);
      var steps = [["Sent", apps.length], ["Opened", opened], ["Screening", screened], ["Interview", interviewed], ["Offer", offered], ["Hired", hired]];
      body.appendChild(el("div", { className: "dash-funnel", "aria-label": trx("How far your applications got") }, [el("p", { className: "dash-chart-title", text: "How far your applications got" })].concat(steps.map(function(st) {
        return el("div", { className: "dash-funnel-row" }, [el("span", { className: "dash-funnel-label", text: st[0] }), el("span", { className: "dash-funnel-track" }, [el("span", { className: "dash-funnel-fill", style: "width:" + (apps.length ? Math.max(st[1] ? 4 : 0, Math.round(st[1] * 100 / apps.length)) : 0) + "%" })]), el("b", { className: "dash-funnel-n", text: String(st[1]) })]);
      }))));
      var t = ins && ins.toolkit;
      var work = [];
      if (t) {
        work.push(el("a", { href: "toolkit.html#ea", className: "dash-work" }, [el("strong", { text: String(t.execClients) }), " ", el("span", { text: trx(t.execClients === 1 ? "executive client" : "executive clients") })]));
        work.push(el("a", { href: "toolkit.html#estimates", className: "dash-work" }, [el("strong", { text: String(t.estimates) }), " ", el("span", { text: trx(t.estimates === 1 ? "estimate" : "estimates") })]));
        work.push(el("a", { href: "toolkit.html#projects", className: "dash-work" }, [el("strong", { text: String(t.projects) }), " ", el("span", { text: trx(t.projects === 1 ? "project" : "projects") })]));
      }
      if (mail && mail.addresses && mail.addresses.length) {
        work.push(el("a", { href: "toolkit.html#mail", className: "dash-work" }, [el("strong", { text: String(mail.counts.inbox && mail.counts.inbox.unread || 0) }), " ", el("span", { text: trx("unread in Puente Mail") })]));
        work.push(el("a", { href: "toolkit.html#mail/sent", className: "dash-work" }, [el("strong", { text: String(mail.limits.sentToday) }), " ", el("span", { text: trx("emails sent today") })]));
      }
      if (work.length) body.appendChild(el("div", { className: "dash-work-row" }, [el("span", { className: "dash-chart-title", text: "Your work" })].concat(work)));
      if (!apps.length && !(v && v.last30)) body.appendChild(el("p", { className: "small muted", text: "Your numbers fill in as clients view your profile and you apply to jobs." }));
      card.hidden = false;
    }
    function renderAlerts() {
      var box = $("[data-alerts]");
      if (!box) return;
      api("/api/worker/alerts").then(function(res) {
        var a = res.alerts;
        box.innerHTML = "";
        if (!a.saved) box.appendChild(el("p", { className: "alerts-invite" }, [el("strong", { text: "Want to hear about new jobs first? " }), "Pick what you're interested in and how we should tell you. You can change this any time."]));
        function check(name, label, on, hint) {
          var input = el("input", { type: "checkbox", name });
          input.checked = !!on;
          return el("label", { className: "check-row" }, [input, el("span", {}, [el("strong", { text: label }), hint ? el("span", { className: "small muted", text: " " + hint }) : null])]);
        }
        var form = el("form", { className: "alerts-form" });
        form.appendChild(el("p", { className: "alerts-label", text: "Which jobs?" }));
        form.appendChild(check("matching", "Jobs that match my profile", a.matching, "(60% match or better)"));
        form.appendChild(check("allNew", "Every new job", a.allNew, ""));
        var catWrap = el("details", { className: "alerts-cats" }, [el("summary", { text: "Jobs in these categories" + (a.categories.length ? " (" + a.categories.length + ")" : "") })]);
        var catGrid = el("div", { className: "alerts-cat-grid" });
        res.categories.forEach(function(c) {
          var input = el("input", { type: "checkbox", name: "cat", value: c });
          input.checked = a.categories.indexOf(c) >= 0;
          catGrid.appendChild(el("label", { className: "check-row small" }, [input, el("span", { text: c })]));
        });
        catWrap.appendChild(catGrid);
        form.appendChild(catWrap);
        form.appendChild(el("p", { className: "alerts-label", text: "How should we tell you?" }));
        form.appendChild(check("push", "In Puente VA and on my phone or computer", a.push, "(within the hour)"));
        form.appendChild(check("email", "Email me a daily summary", a.email, "(8 AM Philippine time; unsubscribe any time)"));
        var push = el("div", { className: "alerts-push" });
        form.appendChild(push);
        var save = el("button", { type: "submit", className: "btn btn-primary btn-sm", text: a.saved ? "Save alerts" : "Turn on job alerts" });
        form.appendChild(el("div", { className: "alerts-actions" }, [save, el("a", { className: "small", href: "jobs.html?only=saved", text: "See my saved jobs →" })]));
        box.appendChild(form);
        renderPushHere(push);
        form.addEventListener("submit", function(e) {
          e.preventDefault();
          var f = form.elements;
          var cats = Array.prototype.filter.call(form.querySelectorAll("input[name=cat]"), function(x) {
            return x.checked;
          }).map(function(x) {
            return x.value;
          });
          save.disabled = true;
          api("/api/worker/alerts", { method: "PUT", body: { matching: f.matching.checked, allNew: f.allNew.checked, categories: cats, push: f.push.checked, email: f.email.checked, lang: window.PVLang && window.PVLang.lang || "en" } }).then(function(r) {
            var x = r.alerts;
            var what = x.allNew ? "every new job" : [x.matching ? "jobs that match you" : "", x.categories.length ? x.categories.length + (x.categories.length === 1 ? " category" : " categories") : ""].filter(Boolean).join(" and ") || "nothing yet";
            toast("Job alerts saved: " + what + (x.email ? ", with a daily email." : "."), "ok");
            renderAlerts();
          }).catch(function(err) {
            toast(err.message, "error");
            save.disabled = false;
          });
        });
      }).catch(function() {
      });
    }
    function renderPushHere(box) {
      if (IN_APP || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
      api("/api/notifications").then(function(d) {
        if (!d.push || !d.push.available) return;
        return navigator.serviceWorker.getRegistration().then(function(reg) {
          return reg ? reg.pushManager.getSubscription() : null;
        }).then(function(sub) {
          box.innerHTML = "";
          if (sub) {
            box.appendChild(el("p", { className: "small muted", text: "✓ Notifications are on for this device." }));
            return;
          }
          if (Notification.permission === "denied") {
            box.appendChild(el("p", { className: "small muted", text: "Notifications are blocked for this site. Allow them in your browser settings to get alerts on this device." }));
            return;
          }
          var on = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "Turn on notifications on this device" });
          on.addEventListener("click", function() {
            on.disabled = true;
            Notification.requestPermission().then(function(p) {
              if (p !== "granted") throw new Error("Notifications weren't allowed.");
              return navigator.serviceWorker.register("/sw.js").then(function() {
                return navigator.serviceWorker.ready;
              });
            }).then(function(reg) {
              var s = d.push.publicKey, b = atob((s + "===".slice((s.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/")), key = new Uint8Array(b.length);
              for (var i = 0; i < b.length; i++) key[i] = b.charCodeAt(i);
              return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
            }).then(function(sub2) {
              return api("/api/push/subscribe", { method: "POST", body: sub2.toJSON() });
            }).then(function() {
              toast("Notifications are on for this device.", "ok");
              renderPushHere(box);
            }).catch(function(err) {
              on.disabled = false;
              toast(err.message || "Couldn't turn on notifications.", "error");
            });
          });
          box.appendChild(on);
        });
      }).catch(function() {
      });
    }
    var profileState = { known: false, verified: false };
    var STATUS = { awaiting_assessment: { badge: "Awaiting assessment", cls: "", text: "Your profile is saved. Contractors can see it once your language assessment results are added. We'll email you to schedule it. The first 100 specialists published become Founding Specialists, with a permanent badge." }, visible: { badge: "Visible", cls: "tier-pro", text: "Contractors registered on Puente VA can find your profile and message you." }, paused: { badge: "Hidden", cls: "", text: "Your profile is hidden from contractors. Show it again whenever you're ready." } };
    (function() {
      var wrap = $("[data-status-wrap]");
      if (!wrap) return;
      var chip = $("[data-status-chip]"), pop = $("#status-pop");
      function place() {
        pop.style.removeProperty("top");
        pop.style.removeProperty("left");
        pop.style.removeProperty("right");
        var cr = chip.getBoundingClientRect();
        if (window.innerWidth <= 640) {
          pop.style.top = cr.bottom + 12 + "px";
          pop.style.left = "12px";
          pop.style.right = "12px";
        }
        var pr = pop.getBoundingClientRect();
        pop.style.setProperty("--arrow-x", Math.max(16, Math.min(pr.width - 28, cr.left + cr.width / 2 - pr.left - 7)) + "px");
      }
      function set(open) {
        pop.hidden = !open;
        chip.setAttribute("aria-expanded", String(open));
        if (open) place();
      }
      chip.addEventListener("click", function(e) {
        e.stopPropagation();
        set(pop.hidden);
      });
      wrap.querySelector("[data-status-close]").addEventListener("click", function() {
        set(false);
        chip.focus();
      });
      document.addEventListener("click", function(e) {
        if (!pop.hidden && !wrap.contains(e.target)) set(false);
      });
      document.addEventListener("keydown", function(e) {
        if (e.key === "Escape" && !pop.hidden) {
          set(false);
          chip.focus();
        }
      });
      window.addEventListener("resize", function() {
        if (!pop.hidden) place();
      });
      document.addEventListener("click", function(e) {
        var l = e.target.closest && e.target.closest('a[href="#status"]');
        if (l) {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: "smooth" });
          setTimeout(function() {
            set(true);
          }, 150);
        }
      });
    })();
    function render(res) {
      var p = res.profile;
      $("[data-app]").hidden = false;
      $("[data-name]").textContent = res.private.fullName;
      $("[data-headline]").textContent = p.headline;
      var who = $("[data-who-photo]");
      if (who) {
        who.innerHTML = "";
        var ph0 = res.photo;
        if (ph0 && ph0.url && ph0.status !== "rejected") who.appendChild(el("img", { src: ph0.url, alt: "", width: "64", height: "64" }));
        else who.appendChild(el("span", { className: "tk-who-initial", "aria-hidden": "true", text: String(res.private.fullName || "?").charAt(0).toUpperCase() }));
        if (res.verification && res.verification.status === "approved") who.appendChild(el("span", { className: "tk-who-check", title: "ID verified", text: "✓" }));
      }
      var slot = $("[data-public-card]");
      slot.innerHTML = "";
      p.reputation = res.reputation;
      slot.appendChild(profileCard(p));
      renderVerify(res.verification || { status: "none" });
      renderSkillRatings(p);
      renderVoices(res.voices || {});
      var myRev = $("[data-my-reviews]");
      myRev.innerHTML = "";
      myRev.appendChild(reviewsList(res.reviews) || el("p", { className: "small muted", text: "No reviews yet. When an employer hires you through Puente VA, they can mark you as hired in your messages, and you can review each other." }));
      var st = STATUS[res.status] || STATUS.awaiting_assessment;
      var badge = $("[data-status-badge]");
      badge.textContent = st.badge;
      badge.className = "tier-badge " + st.cls;
      $("[data-status-text]").textContent = st.text;
      var chip = $("[data-status-chip]");
      if (chip && !profileState.known) chip.hidden = true;
      var note = $("[data-photo-note]");
      if (note) {
        var ph = res.photo;
        note.className = "small photo-status" + (ph && ph.status === "rejected" ? " is-bad" : "");
        note.textContent = !ph ? "No profile photo yet. Clients are more likely to message specialists with a clear, professional photo." : ph.status === "approved" ? "Your profile photo is approved and visible to clients." : ph.status === "rejected" ? "Not approved: " + ph.reason + " Please choose another photo." : "Photo received. We'll check it before clients see it.";
      }
      var pause = $("[data-pause]");
      pause.hidden = res.status !== "paused";
      pause.textContent = "Show my profile again";
      pause.onclick = function() {
        pause.disabled = true;
        api("/api/worker/profile/pause", { method: "POST", body: { paused: res.status !== "paused" } }).then(load).catch(function(err) {
          toast(err.message, "error");
        }).finally(function() {
          pause.disabled = false;
        });
      };
    }
    function renderVoices(voices) {
      var box = $("[data-voices]");
      if (!box) return;
      box.innerHTML = "";
      box.appendChild(el("p", { className: "small", text: "Bilingual clients want to hear how you sound. Record about 30 seconds in each language: who you are, the work you do, and the software you use. Don't include phone numbers or emails." }));
      var canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
      [["en", "English", "Hi, I'm … I help contractors with …"], ["es", "Spanish", "Hola, soy … Ayudo a contratistas con …"]].forEach(function(L) {
        var lang = L[0], v = voices[lang];
        var row = el("div", { className: "voice-row" });
        row.appendChild(el("p", { className: "voice-title" }, [el("strong", { text: L[1] }), " ", el("span", { className: "small " + (v && v.status === "rejected" ? "voice-bad" : "muted"), text: !v ? "Not recorded yet" : v.status === "approved" ? "Approved · clients can play it" : v.status === "rejected" ? "Not approved: " + (v.reason || "") : "Waiting for review" })]));
        if (v && v.url) row.appendChild(el("audio", { controls: "", preload: "none", src: v.url, className: "voice-audio" }));
        var actions = el("div", { className: "voice-actions" });
        var status = el("span", { className: "small muted" });
        if (canRecord) {
          var rec = el("button", { type: "button", className: "btn btn-primary btn-sm", text: v ? "Record again" : "● Record" });
          rec.addEventListener("click", function() {
            record(lang, rec, status);
          });
          actions.appendChild(rec);
        }
        var file = el("input", { type: "file", accept: "audio/*", hidden: "" });
        file.addEventListener("change", function() {
          if (file.files[0]) upload(lang, file.files[0], status);
          file.value = "";
        });
        var pick = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: canRecord ? "Upload a recording" : "Upload a recording (voice memo)" });
        pick.addEventListener("click", function() {
          file.click();
        });
        actions.appendChild(pick);
        actions.appendChild(file);
        if (v) {
          var del = el("button", { type: "button", className: "btn-link btn-link-danger", text: "Remove" });
          del.addEventListener("click", function() {
            api("/api/worker/voice/" + lang, { method: "DELETE" }).then(load);
          });
          actions.appendChild(del);
        }
        actions.appendChild(status);
        row.appendChild(actions);
        row.appendChild(el("p", { className: "small muted", style: "margin:4px 0 0", text: "Idea: “" + L[2] + "”" }));
        box.appendChild(row);
      });
    }
    var recording = null;
    function record(lang, btn, status) {
      if (recording) {
        recording.stop();
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
        var chunks = [], mr = new MediaRecorder(stream), started = Date.now(), timer;
        recording = mr;
        mr.ondataavailable = function(e) {
          if (e.data && e.data.size) chunks.push(e.data);
        };
        mr.onstop = function() {
          clearInterval(timer);
          stream.getTracks().forEach(function(tr) {
            tr.stop();
          });
          recording = null;
          btn.textContent = "● Record";
          var blob = new Blob(chunks, { type: (mr.mimeType || "audio/webm").split(";")[0] });
          if (Date.now() - started < 8e3) {
            status.textContent = "That was very short. Try again and talk for about 30 seconds.";
            return;
          }
          upload(lang, blob, status);
        };
        mr.start(1e3);
        btn.textContent = "■ Stop";
        timer = setInterval(function() {
          var s = Math.round((Date.now() - started) / 1e3);
          status.textContent = "Recording… " + s + "s (stops at 60s)";
          if (s >= 60) mr.stop();
        }, 500);
      }).catch(function() {
        status.textContent = "We couldn't use your microphone. Allow it in your browser, or upload a recording instead.";
      });
    }
    function upload(lang, blob, status) {
      if (blob.size > 1e6) {
        status.textContent = "That recording is too long. Keep it under about a minute.";
        return;
      }
      status.textContent = "Uploading…";
      var reader = new FileReader();
      reader.onload = function() {
        var data = String(reader.result).replace(/^data:audio\/x-m4a/, "data:audio/mp4").replace(/^data:video\/webm/, "data:audio/webm").replace(/^data:video\/mp4/, "data:audio/mp4");
        api("/api/worker/voice/" + lang, { method: "PUT", body: { audio: data } }).then(function() {
          toast("Recording received. We'll check it before clients hear it.", "ok");
          load();
        }).catch(function(err) {
          status.textContent = err.message;
        });
      };
      reader.readAsDataURL(blob);
    }
    function shrinkImage(file) {
      return new Promise(function(resolve, reject) {
        if (!file || !/^image\//.test(file.type)) {
          reject(new Error("Choose a photo (JPG or PNG)."));
          return;
        }
        var img = new Image();
        var url = URL.createObjectURL(file);
        img.onload = function() {
          var scale = Math.min(1, 1280 / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          resolve(c.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = function() {
          URL.revokeObjectURL(url);
          reject(new Error("That photo couldn't be read. Try another one."));
        };
        img.src = url;
      });
    }
    function renderVerify(v) {
      var box = $("[data-verify]");
      box.innerHTML = "";
      if (v.status === "approved") {
        box.appendChild(el("p", { className: "verify-ok" }, [el("strong", { text: "✓ You're ID verified" }), " ", el("span", { className: "small muted", text: "since " + fmtDate(v.at) + ". Your ID photos were deleted after the check." })]));
        return;
      }
      if (v.status === "pending") {
        box.appendChild(el("p", { className: "small", text: "We're checking your ID. This usually takes less than a day; we'll notify you." }));
        return;
      }
      if (v.status === "rejected" && v.reason) box.appendChild(el("p", { className: "small is-bad", text: "Not verified: " + v.reason }));
      box.appendChild(el("p", { className: "small", text: "Employers trust verified specialists more. Send a photo of one government ID and a selfie holding it. We check that the name matches your profile and that the selfie is you." }));
      var type = el("select", { id: "iv-type", required: "required" }, [el("option", { value: "", text: "Choose your ID" })].concat((v.idTypes || []).map(function(t) {
        return el("option", { value: t, text: t });
      })));
      var idFile = el("input", { id: "iv-id", type: "file", accept: "image/*" });
      var selfie = el("input", { id: "iv-selfie", type: "file", accept: "image/*", capture: "user" });
      var consent = el("input", { id: "iv-consent", type: "checkbox" });
      var send = el("button", { type: "submit", className: "btn btn-primary", text: "Send for verification" });
      var form = el("form", { className: "verify-form", novalidate: "novalidate" }, [el("div", { className: "field" }, [el("label", { for: "iv-type", text: "Type of ID" }), type]), el("div", { className: "field" }, [el("label", { for: "iv-id", text: "Photo of the front of your ID" }), idFile, el("p", { className: "small muted", text: "All four corners visible, no glare, name readable." })]), el("div", { className: "field" }, [el("label", { for: "iv-selfie", text: "Selfie holding the same ID next to your face" }), selfie]), el("label", { className: "choice small" }, [consent, " ", el("span", { text: "I agree that Puente VA and its AI check (Cloudflare) use these photos only to verify my identity. They're deleted as soon as the check is done." })]), send]);
      form.addEventListener("submit", function(e) {
        e.preventDefault();
        if (!type.value) {
          toast("Choose the type of ID.", "error");
          return;
        }
        if (!idFile.files[0] || !selfie.files[0]) {
          toast("Add both photos.", "error");
          return;
        }
        if (!consent.checked) {
          toast("Please agree to how we use the photos.", "error");
          return;
        }
        send.disabled = true;
        send.textContent = "Checking…";
        Promise.all([shrinkImage(idFile.files[0]), shrinkImage(selfie.files[0])]).then(function(imgs) {
          return api("/api/worker/verification", { method: "POST", body: { id_type: type.value, id_image: imgs[0], selfie_image: imgs[1], consent: "yes" } });
        }).then(function(r) {
          toast(r.status === "approved" ? "You're ID verified." : "Thanks! We'll check your ID and notify you, usually within a day.", "ok");
          load();
        }).catch(function(err) {
          toast(err.message, "error");
          send.disabled = false;
          send.textContent = "Send for verification";
        });
      });
      box.appendChild(form);
    }
    function renderSkillRatings(p) {
      var box = $("[data-skill-ratings]");
      box.innerHTML = "";
      var tools = p.tools || [];
      if (!tools.length) {
        box.appendChild(el("p", { className: "small muted", text: "Add software to your profile first, then rate how well you know each one." }));
        return;
      }
      var ratings = Object.assign({}, p.skillRatings || {});
      box.appendChild(el("p", { className: "small muted", text: "1 star: beginner · 3 stars: use it regularly · 5 stars: expert, could train others. Be honest: employers see these next to reviews from people who hired you." }));
      var list = el("ul", { className: "skill-rate-list" });
      tools.forEach(function(t) {
        var btns = [1, 2, 3, 4, 5].map(function(n) {
          var b = el("button", { type: "button", className: "star-btn", "aria-label": t + ": " + n + (n === 1 ? " star" : " stars"), text: (ratings[t] || 0) >= n ? "★" : "☆" });
          b.addEventListener("click", function() {
            ratings[t] = n;
            btns.forEach(function(x, i) {
              x.textContent = i < n ? "★" : "☆";
            });
          });
          return b;
        });
        list.appendChild(el("li", {}, [el("span", { className: "skill-name", text: t }), el("span", { className: "star-row", role: "group", "aria-label": t }, btns)]));
      });
      var save = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "Save ratings" });
      save.addEventListener("click", function() {
        save.disabled = true;
        api("/api/worker/skill-ratings", { method: "PUT", body: { ratings } }).then(function() {
          toast("Ratings saved.", "ok");
          load();
        }).catch(function(err) {
          toast(err.message, "error");
        }).finally(function() {
          save.disabled = false;
        });
      });
      box.appendChild(list);
      box.appendChild(save);
    }
  }
  function initJobs() {
    wireLogout();
    var state = { jobs: [], canApply: false, status: "none", viewer: null, selected: null, sort: "relevance", saved: loadSaved(), only: null };
    var form = $("[data-job-search]");
    var filters = $("[data-job-filters]");
    var view = $("[data-job-view]");
    var list = $("[data-board]");
    var phone = window.matchMedia("(max-width: 899px)");
    form.elements.q.value = query("q") || "";
    form.elements.cat.value = query("cat") || "";
    ["type", "level", "posted"].forEach(function(k) {
      filters.querySelector("[name=" + k + "]").value = query(k) || "";
    });
    if (query("sort") === "date") state.sort = "date";
    if (query("only") === "applied" || query("only") === "saved") state.only = query("only");
    state.selected = query("job");
    var R = window.PVRoles;
    state.role = R && R.byId(query("role")) ? query("role") : null;
    var roleChip = null;
    if (state.role) {
      roleChip = el("button", { type: "button", className: "filter-pill is-active role-chip", "aria-label": "Remove role filter" });
      roleChip.addEventListener("click", function() {
        state.role = null;
        state.selected = null;
        render();
      });
      filters.insertBefore(roleChip, filters.firstChild);
    }
    function roleName(id) {
      var r = R && R.byId(id);
      return r ? window.PVLang && PVLang.lang === "es" ? r.es.t : r.en.t : "";
    }
    api("/api/me").then(function(me) {
      state.viewer = me.user.role;
      if (me.user.role === "worker") {
        $("[data-toggle=applied]").hidden = false;
        load();
        syncSaved();
        return;
      }
      publicView(el("a", { className: "app-nav-link", href: homeFor(me.user), text: me.user.role === "admin" ? "Admin" : "My dashboard" }), true);
    }, function(err) {
      if (err.status !== 401) {
        toast(err.message, "error");
        return;
      }
      publicView(null);
    });
    function publicView(accountLink, signedIn) {
      var nav = $(".app-nav");
      nav.innerHTML = "";
      if (accountLink) nav.appendChild(accountLink);
      if (signedIn) {
        var out = el("button", { type: "button", className: "btn-link", text: "Log out" });
        out.addEventListener("click", function() {
          api("/api/auth/logout", { method: "POST", body: {} }).finally(function() {
            location.href = "index.html";
          });
        });
        nav.appendChild(out);
      } else {
        nav.appendChild(el("a", { className: "app-nav-link", href: "login.html?next=jobs.html", text: "Log in" }));
        nav.appendChild(el("a", { className: "btn btn-primary btn-sm", href: "signup.html?as=specialist&next=jobs.html", text: "Sign up" }));
      }
      load();
    }
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      state.selected = null;
      render();
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-quick]"), function(b) {
      b.addEventListener("click", function() {
        var level = b.getAttribute("data-quick-level");
        if (level) filters.querySelector("[name=level]").value = level;
        else form.elements.q.value = b.getAttribute("data-quick");
        state.selected = null;
        render();
      });
    });
    var typing;
    form.elements.q.addEventListener("input", function() {
      clearTimeout(typing);
      typing = setTimeout(function() {
        state.selected = null;
        render();
      }, 250);
    });
    form.elements.cat.addEventListener("change", function() {
      state.selected = null;
      render();
    });
    Array.prototype.forEach.call(filters.querySelectorAll("select"), function(s) {
      s.addEventListener("change", function() {
        state.selected = null;
        render();
      });
    });
    Array.prototype.forEach.call(filters.querySelectorAll("[data-toggle]"), function(b) {
      b.addEventListener("click", function() {
        var key = b.getAttribute("data-toggle");
        state.only = state.only === key ? null : key;
        state.selected = null;
        render();
      });
    });
    $("[data-clear-filters]").addEventListener("click", function() {
      form.elements.q.value = "";
      form.elements.cat.value = "";
      state.role = null;
      Array.prototype.forEach.call(filters.querySelectorAll("select"), function(s) {
        s.value = "";
      });
      state.only = null;
      state.selected = null;
      render();
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"), function(b) {
      b.addEventListener("click", function() {
        state.sort = b.getAttribute("data-sort");
        render();
      });
    });
    window.addEventListener("popstate", function() {
      if (view.classList.contains("is-open")) closeView(true);
    });
    var BLOCKED = { signed_out: 'Bilingual specialist? <a href="signup.html?as=specialist&amp;next=jobs.html">Create a free account</a> or <a href="login.html?next=jobs.html">log in</a> to apply.', not_specialist: "You're browsing as a client. Only specialist accounts can apply to jobs.", none: 'Create your profile before applying. <a href="apply.html">Create my profile</a>', awaiting_assessment: "You can browse jobs now. Applying opens once your language assessment results are added to your profile.", paused: `Your profile is hidden, so you can't apply. <a href="profile.html">Show it again</a> to apply.` };
    function load() {
      return api("/api/jobs").then(function(res) {
        state.jobs = res.jobs;
        state.canApply = res.canApply;
        state.status = res.profileStatus;
        state.matched = res.jobs.some(function(j) {
          return j.match && j.match.score !== null;
        });
        var rel = $("[data-sort=relevance]");
        if (rel && state.matched) rel.textContent = "best match";
        var blocked = $("[data-apply-blocked]");
        blocked.hidden = res.canApply || res.profileStatus === "signed_out";
        if (!blocked.hidden) $("[data-apply-blocked-text]").innerHTML = BLOCKED[res.profileStatus] || "";
        render();
      }).catch(function(err) {
        toast(err.message, "error");
      });
    }
    function current() {
      return { q: form.elements.q.value.trim(), cat: form.elements.cat.value, type: filters.querySelector("[name=type]").value, level: filters.querySelector("[name=level]").value, posted: filters.querySelector("[name=posted]").value };
    }
    function fold(t) {
      return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9+#]+/g, " ").trim();
    }
    var SYNONYMS = ["construction construccion constructora constructor building obra obras contractor contratista contracting", "estimator estimating estimate estimates estimation estimador estimadora estimacion presupuesto presupuestos takeoff takeoffs cuantificacion quantity", "concrete concreto hormigon cement cemento", "blueprints blueprint plans drawings planos", "quote quotes quotation quotations cotizacion cotizaciones bid bids licitacion licitaciones", "foundation foundations cimentacion cimentaciones footings zapatas", "assistant asistente auxiliar helper ayudante", "admin administrative administration administrativo administrativa administracion office oficina", "coordinator coordination coordinador coordinadora coordinacion", "project projects proyecto proyectos", "manager management gerente director direccion", "translator translation translate traductor traductora traduccion interpreter interpreting interprete", "accounting accountant bookkeeping bookkeeper contable contabilidad costs costos costing", "design designer diseno disenador disenadora graphic grafico", "drafting drafter draftsman dibujante dibujo cad bim autocad revit planos", "render renders rendering 3d visualization visualizacion", "marketing mercadotecnia advertising ads anuncios publicidad", "social sociales redes", "customer customers cliente clientes", "service servicio atencion", "sales ventas seller vendedor leads", "scheduling scheduler dispatch dispatcher despacho despachador programador", "permits permit permisos permiso compliance cumplimiento documents documentos", "roofing roofer roof techos techo techado", "remodeling remodel renovation remodelacion", "electrical electrician electrico electricista", "plumbing plumber plomeria plomero", "hvac aire", "writer writing copywriting copywriter redaccion redactor", "virtual va", "part parcial medio", "full completo", "spanish espanol", "english ingles", "bilingual bilingue"].map(function(line) {
      return line.split(" ");
    });
    var SYN_INDEX = {};
    SYNONYMS.forEach(function(group) {
      group.forEach(function(w) {
        SYN_INDEX[w] = group;
      });
    });
    var FILLER = "a an and the for in of on to with job jobs work remote online position role vacancy hiring opening openings home from wfh homebased based anywhere el la los las un una al de del en para con y o trabajo trabajos empleo empleos puesto puestos vacante remoto remota casa desde".split(" ");
    var GENERIC = "support center centre help team data experience level time service services management agent staff specialist skills skill".split(" ");
    var PHRASES = [[/\b(no|walang|without|zero|sin) (work )?(experience|exp|experiencia)\b/g, " @entry "], [/\b(fresh ?grads?|fresh ?graduates?|newbies?|beginners?|baguhan|first job|starter|principiantes?|entry level|junior|trainee|students?)\b/g, " @entry "], [/\b(call cent(er|re)s?|chat (support|agent)s?|e ?mail support|customer (support|care)|phone support|csr|tsr|bpo|call agents?|telemarketing|telemarketer)\b/g, " customer "], [/\b(data entry|data encod(er|ing)|encod(er|ing)|typists?|typing|clerical|clerks?|office assistant)\b/g, " admin "], [/\b(part ?timer?|sideline|raket|extra income)\b/g, " part time "], [/\b(full ?timer)\b/g, " full time "], [/\b(work (from|at) home|home ?based)\b/g, " "]];
    function searchWords(q) {
      var t = " " + fold(q) + " ";
      PHRASES.forEach(function(rule) {
        t = t.replace(rule[0], rule[1]);
      });
      var seen = {};
      return t.split(" ").filter(function(w) {
        if (!w || seen[w]) return false;
        seen[w] = true;
        return true;
      });
    }
    function haystack(job) {
      if (job._hay) return job._hay;
      var s = job.skills || {};
      var tasks = [];
      Object.keys(job.tasks || {}).forEach(function(k) {
        tasks = tasks.concat(job.tasks[k]);
      });
      var skillText = Object.keys(s).map(function(k) {
        return [].concat(s[k] || []).join(" ");
      }).join(" ");
      var tr = job.searchTranslation || {};
      var title = fold(job.title) + (tr.title ? " " + fold(tr.title) : "");
      var rest = fold([job.company, job.pillar, job.businessType, job.companyLocation, job.description, tasks.join(" "), skillText, job.schedule, job.timeZone, job.payOffer, tr.words, "construction construccion"].join(" "));
      var tokens = {};
      (title + " " + rest).split(" ").forEach(function(t) {
        if (t.length >= 4) tokens[t] = true;
      });
      job._hay = { title: " " + title + " ", rest: " " + rest + " ", tokens: Object.keys(tokens) };
      return job._hay;
    }
    function variants(w) {
      var out = [w];
      if (w.length > 4 && /es$/.test(w)) out.push(w.slice(0, -2));
      if (w.length > 3 && /s$/.test(w)) out.push(w.slice(0, -1));
      return out;
    }
    function closeEnough(a, b) {
      var max = a.length >= 9 ? 2 : a.length >= 5 ? 1 : 0;
      if (!max || Math.abs(a.length - b.length) > max) return false;
      var prev = [], cur, i, j;
      for (j = 0; j <= b.length; j++) prev[j] = j;
      for (i = 1; i <= a.length; i++) {
        cur = [i];
        var best = i;
        for (j = 1; j <= b.length; j++) {
          cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (cur[j] < best) best = cur[j];
        }
        if (best > max) return false;
        prev = cur;
      }
      return prev[b.length] <= max;
    }
    function wordScore(w, h) {
      var terms = [];
      variants(w).forEach(function(v) {
        terms = terms.concat(SYN_INDEX[v] || [v]);
      });
      var best = 0;
      terms.forEach(function(t) {
        if (best === 3) return;
        var needle = t.length <= 3 ? " " + t : t;
        if (h.title.indexOf(needle) >= 0) best = 3;
        else if (!best && h.rest.indexOf(needle) >= 0) best = 1;
      });
      if (!best && w.length >= 5 && h.tokens.some(function(tok) {
        return closeEnough(w, tok);
      })) best = 1;
      return best;
    }
    var SPONSORED_MIN_MATCH = 50;
    function matchOf(job) {
      return job.match && job.match.score !== null ? job.match.score : -1;
    }
    var searchMode = "all";
    function results() {
      var f = current();
      var words = searchWords(f.q);
      var cutoff = f.posted ? Date.now() - Number(f.posted) * 864e5 : 0;
      var pool = state.jobs.filter(function(job) {
        var s = job.skills || {};
        if (f.cat && job.pillar !== f.cat) return false;
        if (state.role && R.classify(job) !== state.role) return false;
        if (f.type && s.work_type !== f.type) return false;
        if (f.level && s.experience_level !== f.level) return false;
        if (cutoff && new Date(job.publishedAt).getTime() < cutoff) return false;
        if (state.only === "saved" && state.saved.indexOf(job.id) < 0) return false;
        if (state.only === "applied" && !job.applied) return false;
        return true;
      });
      searchMode = "all";
      var out = pool;
      if (words.length) {
        var meaningful = words.filter(function(w) {
          return FILLER.indexOf(w) < 0 && GENERIC.indexOf(w) < 0;
        }).length;
        pool.forEach(function(job) {
          var h = haystack(job);
          job._score = 0;
          job._missed = 0;
          job._hits = 0;
          words.forEach(function(w) {
            var sc = w === "@entry" ? (job.skills || {}).experience_level === "Entry level" ? 2 : 0 : wordScore(w, h);
            if (sc) {
              job._score += sc;
              if (GENERIC.indexOf(w) < 0 && FILLER.indexOf(w) < 0) job._hits++;
            } else if (FILLER.indexOf(w) < 0) job._missed++;
          });
        });
        out = pool.filter(function(job) {
          return !job._missed;
        });
        if (!out.length) {
          var need = meaningful >= 3 ? 2 : 1;
          out = pool.filter(function(job) {
            return job._hits >= need;
          });
          if (!out.length && words.indexOf("@entry") >= 0) out = pool.slice();
          if (out.length) searchMode = words.indexOf("@entry") >= 0 && words.length === 1 ? "beginner" : "some";
        }
      }
      out.sort(function(a, b) {
        if (state.sort === "relevance" && words.length && b._score !== a._score) return b._score - a._score;
        if (state.sort === "relevance" && state.matched && matchOf(b) !== matchOf(a)) return matchOf(b) - matchOf(a);
        return String(b.publishedAt || "").localeCompare(String(a.publishedAt || ""));
      });
      var featured = out.filter(function(j) {
        return j.featured;
      }).slice(0, 3);
      var sponsored = out.filter(function(j) {
        return featured.indexOf(j) < 0 && j.sponsoredRank && (!state.matched || matchOf(j) >= SPONSORED_MIN_MATCH);
      }).sort(function(a, b) {
        return a.sponsoredRank - b.sponsoredRank;
      }).slice(0, 3);
      state.jobs.forEach(function(j) {
        j._sponsoredSlot = false;
        j._featuredSlot = false;
      });
      sponsored.forEach(function(j) {
        j._sponsoredSlot = true;
      });
      featured.forEach(function(j) {
        j._featuredSlot = true;
      });
      var top = featured.concat(sponsored);
      return top.concat(out.filter(function(j) {
        return top.indexOf(j) < 0;
      }));
    }
    function render() {
      var f = current();
      var jobs = results();
      if (roleChip) {
        roleChip.hidden = !state.role;
        roleChip.textContent = "";
        roleChip.appendChild(el("span", { "data-no-translate": "", text: roleName(state.role) }));
        roleChip.appendChild(document.createTextNode(" ×"));
      }
      $("[data-results-title]").textContent = searchMode === "beginner" ? "No entry-level jobs right now. Here are all " + jobs.length + " remote jobs." : searchMode === "some" ? "No exact matches for “" + f.q + "”. " + jobs.length + (jobs.length === 1 ? " close match" : " close matches") + (f.cat ? " in " + f.cat : "") : jobs.length + (jobs.length === 1 ? " remote job" : " remote jobs") + (f.q ? " for “" + f.q + "”" : "") + (f.cat ? " in " + f.cat : "");
      Array.prototype.forEach.call(document.querySelectorAll("[data-sort]"), function(b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-sort") === state.sort));
      });
      Array.prototype.forEach.call(filters.querySelectorAll("select"), function(s) {
        s.classList.toggle("is-active", !!s.value);
      });
      Array.prototype.forEach.call(filters.querySelectorAll("[data-toggle]"), function(b) {
        var on = state.only === b.getAttribute("data-toggle");
        b.setAttribute("aria-pressed", String(on));
        b.classList.toggle("is-active", on);
      });
      $("[data-clear-filters]").hidden = !(f.q || f.cat || f.type || f.level || f.posted || state.only || state.role);
      var chosen = jobs.filter(function(j) {
        return j.id === state.selected;
      })[0];
      var extSel = state.extSel ? (window.PVExtJobs || []).filter(function(x) {
        return x.url === state.extSel;
      })[0] : null;
      if (chosen) extSel = null;
      if (!chosen && !phone.matches && !extSel) chosen = jobs[0];
      state.selected = chosen ? chosen.id : null;
      syncUrl(f);
      list.innerHTML = "";
      jobs.forEach(function(job) {
        list.appendChild(resultCard(job));
      });
      var outside = appendOutside(f);
      var empty = $("[data-board-empty]");
      empty.hidden = jobs.length > 0 || outside > 0;
      if (!jobs.length) {
        var none = !state.jobs.length;
        $("[data-empty-title]").textContent = none ? "No open jobs right now." : state.only === "saved" ? "You haven't saved any jobs yet." : "No jobs match your search.";
        $("[data-empty-text]").textContent = none ? "Check back soon: clients post new roles regularly." : state.only === "saved" ? "Tap the bookmark on a job to keep it here." : "Try another keyword or category, or clear the filters.";
      }
      if (extSel) showOutside(extSel, false);
      else if (chosen) showJob(chosen, false);
      else {
        view.innerHTML = "";
        view.appendChild(el("p", { className: "job-view-placeholder muted", text: jobs.length ? "Select a job to see the details." : "" }));
      }
      if (chosen && phone.matches && query("job") === chosen.id && !view.classList.contains("is-open")) openView();
    }
    var SRC_LINK = { "Himalayas": "https://himalayas.app", "Remote OK": "https://remoteok.com", "Remotive": "https://remotive.com" };
    window.addEventListener("pv-ext-jobs", function() {
      render();
    });
    function appendOutside(f) {
      var all = window.PVExtJobs || [];
      if (!all.length || f.cat || f.type || f.level || state.only || state.role) return 0;
      var q = (f.q || "").toLowerCase(), days = f.posted ? Number(f.posted) : 0;
      var rows = all.filter(function(j) {
        if (q && (j.title + " " + j.company + " " + (j.tags || []).join(" ")).toLowerCase().indexOf(q) < 0) return false;
        if (days && j.postedAt && (Date.now() - Date.parse(j.postedAt)) / 864e5 > days) return false;
        return true;
      });
      if (!rows.length) return 0;
      var credit = el("li", { className: "result-outside-head" }, [el("strong", { text: "Spanish–English jobs from other sites" }), el("span", { className: "small muted", text: "Open to the Philippines. You apply on their site, not on Puente VA." })]);
      list.appendChild(credit);
      rows.slice(0, outsideShown).forEach(function(j) {
        var a = el("a", { className: "result-link", href: j.url, target: "_blank", rel: "noopener", text: j.title });
        a.addEventListener("click", function(e) {
          e.preventDefault();
          state.extSel = j.url;
          state.selected = null;
          Array.prototype.forEach.call(list.querySelectorAll(".result-card"), function(c) {
            c.classList.toggle("is-selected", c.getAttribute("data-ext") === j.url);
            var l = c.querySelector(".result-link");
            if (l) l.removeAttribute("aria-current");
          });
          a.setAttribute("aria-current", "true");
          showOutside(j, true);
          if (phone.matches) openView();
        });
        var age = j.postedAt ? Math.max(0, Math.floor((Date.now() - Date.parse(j.postedAt)) / 864e5)) : null;
        var badges = [];
        if (j.us) badges.push(el("span", { className: "result-badge", text: "US clients" }));
        list.appendChild(el("li", { className: "result-card result-outside" + (state.extSel === j.url ? " is-selected" : ""), "data-ext": j.url }, [badges.length ? el("div", { className: "result-badges" }, badges) : null, el("div", { className: "result-head" }, [outsideLogo(j, "result-logo"), el("h3", { className: "result-title" }, [a])]), el("p", { className: "result-company", text: j.company || "" }), el("p", { className: "result-loc", text: j.location || "Worldwide" }), j.tags && j.tags.length ? el("ul", { className: "result-meta" }, j.tags.map(function(t) {
          return el("li", { text: t });
        })) : null, el("p", { className: "result-date", text: age === null ? "" : age === 0 ? "Posted today" : age === 1 ? "Posted 1 day ago" : "Posted " + age + " days ago" }), el("p", { className: "result-outside-go" }, [easyApply(j), el("a", { className: "result-outside-src", href: j.url, target: "_blank", rel: "noopener", text: "via " + j.source + " ↗" })])]));
      });
      if (rows.length > outsideShown) {
        var more = el("button", { type: "button", className: "btn btn-secondary result-outside-more", text: "Show more jobs (" + (rows.length - outsideShown) + ")" });
        var grow = function() {
          var sy = window.scrollY, lt = list.scrollTop, pt = list.parentNode ? list.parentNode.scrollTop : 0;
          outsideShown += 12;
          render();
          window.scrollTo(0, sy);
          list.scrollTop = lt;
          if (list.parentNode) list.parentNode.scrollTop = pt;
        };
        more.addEventListener("click", grow);
        var foot = el("li", { className: "result-outside-foot" }, [more]);
        list.appendChild(foot);
        if (window.IntersectionObserver) {
          var io = new IntersectionObserver(function(en) {
            if (en[0].isIntersecting) {
              io.disconnect();
              grow();
            }
          }, { rootMargin: "400px" });
          io.observe(foot);
        }
      }
      var names = (window.PVExtSources || []).filter(function(n) {
        return SRC_LINK[n];
      });
      if (names.length) {
        var line = el("li", { className: "result-outside-credit small muted" }, [document.createTextNode("Jobs from ")]);
        names.forEach(function(n, i) {
          line.appendChild(el("a", { href: SRC_LINK[n], target: "_blank", rel: "noopener", text: n }));
          if (i < names.length - 2) line.appendChild(document.createTextNode(", "));
          else if (i === names.length - 2) line.appendChild(document.createTextNode(" and "));
        });
        line.appendChild(document.createTextNode("."));
        list.appendChild(line);
      }
      return rows.length;
    }
    var outsideShown = 8;
    function outsideLogo(j, cls) {
      var d = el("span", { className: cls, "aria-hidden": "true" });
      var ini = el("span", { "data-no-translate": "", text: window.PVLogo ? window.PVLogo.initials(j.company) : (j.company || "?").charAt(0) });
      if (j.logo) {
        var img = el("img", { src: j.logo, alt: "", loading: "lazy", referrerpolicy: "no-referrer" });
        img.addEventListener("error", function() {
          img.remove();
          d.classList.remove("has-img");
          d.appendChild(ini);
        });
        d.classList.add("has-img");
        d.appendChild(img);
      } else d.appendChild(ini);
      return d;
    }
    function showOutside(j, focus) {
      view.innerHTML = "";
      var back = el("button", { type: "button", className: "job-view-back", text: "← Back to results" });
      back.addEventListener("click", function() {
        closeView(false);
      });
      var logo = outsideLogo(j, "jd-logo");
      function stat(label, value) {
        return el("div", { className: "jd-stat" }, [el("span", { className: "jd-stat-k", text: label }), el("strong", { className: "jd-stat-v", text: value })]);
      }
      var age = j.postedAt ? Math.max(0, Math.floor((Date.now() - Date.parse(j.postedAt)) / 864e5)) : null;
      var head = el("header", { className: "job-view-head jd-head" }, [el("div", { className: "jd-band" }, [back]), logo, el("h2", { className: "job-view-title jd-title", text: j.title }), el("p", { className: "job-view-company jd-company", "data-no-translate": "", text: j.company || "" }), el("p", { className: "jd-loc" }, [el("span", { text: j.location || "Worldwide" })]), el("div", { className: "jd-stats" }, [stat("Open to", j.location || "Worldwide"), stat("Posted", age === null ? "Recently" : age === 0 ? "Today" : age === 1 ? "1 day ago" : age + " days ago")])]);
      var apply = el("a", { className: "btn btn-primary btn-block", href: "toolkit.html#career/resume", text: "✦ Easy apply: build my resume and cover letter" });
      apply.addEventListener("click", function() {
        try {
          localStorage.setItem("pv_apply_job", JSON.stringify({ title: j.title, company: j.company, url: j.url, source: j.source, location: j.location, tags: j.tags || [], blurb: j.blurb || "", at: Date.now() }));
        } catch (e) {
        }
      });
      var cta = el("div", { className: "jd-cta" }, [apply, el("p", { className: "small muted", text: "We get your resume and a cover letter ready for this job. Then you send your application on " + j.source + "'s site." }), el("p", { className: "small" }, [el("a", { href: j.url, target: "_blank", rel: "noopener", text: "Already have a resume? Apply on " + j.source + " ↗" })])]);
      var body = el("div", { className: "job-view-body" }, [j.blurb ? section("About the job", el("p", { className: "job-view-desc", text: j.blurb + (j.blurb.length >= 280 ? "…" : "") })) : null, j.tags && j.tags.length ? section("Related roles", chips(j.tags)) : null, el("p", { className: "small muted" }, ["This is a short preview. Read the full post on ", el("a", { href: j.url, target: "_blank", rel: "noopener", text: j.source }), "."]), el("p", { className: "small job-view-safety" }, [el("strong", { text: "Stay safe:" }), " ", el("span", { text: "This job is posted on another site, not by Puente VA. Never pay to apply, and be careful with requests for bank or ID details." })])]);
      view.appendChild(head);
      view.appendChild(cta);
      view.appendChild(body);
      view.scrollTop = 0;
      if (focus && !phone.matches) view.focus({ preventScroll: true });
    }
    function easyApply(j) {
      var a = el("a", { className: "btn btn-primary btn-sm result-outside-apply", href: "toolkit.html#career/resume", text: "✦ Easy apply" });
      a.addEventListener("click", function() {
        try {
          localStorage.setItem("pv_apply_job", JSON.stringify({ title: j.title, company: j.company, url: j.url, source: j.source, location: j.location, tags: j.tags || [], blurb: j.blurb || "", at: Date.now() }));
        } catch (e) {
        }
      });
      return a;
    }
    function syncUrl(f, push) {
      var p = new URLSearchParams();
      ["q", "cat", "type", "level", "posted"].forEach(function(k) {
        if (f[k]) p.set(k, f[k]);
      });
      if (state.sort === "date") p.set("sort", "date");
      if (state.role) p.set("role", state.role);
      if (state.selected) p.set("job", state.selected);
      var url = location.pathname + (p.toString() ? "?" + p.toString() : "");
      if (push) history.pushState({ jobView: true }, "", url);
      else history.replaceState(history.state, "", url);
    }
    function resultCard(job) {
      var s = job.skills || {};
      var badges = [];
      if (job._featuredSlot) badges.push(el("span", { className: "result-badge result-badge-featured", text: "Featured" }));
      if (job._sponsoredSlot) badges.push(el("span", { className: "result-badge result-badge-sponsored", text: "Sponsored" }));
      if (job.applied) badges.push(el("span", { className: "result-badge result-badge-applied", text: "Applied" }));
      else if (isNew(job)) badges.push(el("span", { className: "result-badge", text: "New" }));
      if (job.pillar) badges.push(el("span", { className: "result-badge result-badge-cat", text: job.pillar }));
      if (matchOf(job) >= 40) badges.unshift(matchBadge(job.match.score));
      var link = el("a", { className: "result-link", href: "jobs.html?job=" + encodeURIComponent(job.id), text: job.title });
      link.addEventListener("click", function(e) {
        e.preventDefault();
        if (job._sponsoredSlot) trackSponsoredClick(job.id);
        state.selected = job.id;
        state.extSel = null;
        Array.prototype.forEach.call(list.querySelectorAll(".result-card"), function(c) {
          c.classList.toggle("is-selected", c.getAttribute("data-id") === job.id);
          c.querySelector(".result-link").removeAttribute("aria-current");
        });
        link.setAttribute("aria-current", "true");
        showJob(job, true);
        if (phone.matches) {
          syncUrl(current(), true);
          openView();
        } else syncUrl(current());
      });
      if (job.id === state.selected) link.setAttribute("aria-current", "true");
      var meta = [job.payOffer, s.work_type, job.weeklyHours ? job.weeklyHours.replace("-", "–") + " hrs/week" : null].filter(Boolean);
      return el("li", { className: "result-card" + (job.id === state.selected ? " is-selected" : ""), "data-id": job.id }, [badges.length ? el("div", { className: "result-badges" }, badges) : null, el("div", { className: "result-head" }, [resultLogo(job), el("h3", { className: "result-title" }, [link]), saveButton(job, "result-save")]), el("p", { className: "result-company", text: job.company || "" }), el("p", { className: "result-loc", text: "Remote" + (job.companyLocation ? " · client in " + job.companyLocation : "") }), meta.length ? el("ul", { className: "result-meta" }, meta.map(function(m) {
        return el("li", { text: m });
      })) : null, el("p", { className: "result-snippet", text: snippet(job.description) }), el("p", { className: "result-date", text: postedText(job.publishedAt) })]);
    }
    function resultLogo(job) {
      var d = el("span", { className: "result-logo", "aria-hidden": "true" });
      if (job.companyLogo) d.appendChild(el("img", { src: job.companyLogo, alt: "", loading: "lazy" }));
      else d.appendChild(el("span", { "data-no-translate": "", text: window.PVLogo ? window.PVLogo.initials(job.company) : (job.company || "?").charAt(0) }));
      return d;
    }
    function trackSponsoredClick(jobId) {
      var vid = null;
      try {
        vid = localStorage.getItem("pv_vid");
        if (!vid) {
          vid = window.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2);
          localStorage.setItem("pv_vid", vid);
        }
      } catch (e) {
      }
      fetch("/api/jobs/" + encodeURIComponent(jobId) + "/click", { method: "POST", credentials: "same-origin", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ visitor: vid || "" }) }).catch(function() {
      });
    }
    function showJob(job, focus) {
      var s = job.skills || {};
      view.innerHTML = "";
      var back = el("button", { type: "button", className: "job-view-back", text: "← Back to results" });
      back.addEventListener("click", function() {
        closeView(false);
      });
      var logo = el("div", { className: "jd-logo" + (job.companyLogo ? " has-img" : "") });
      if (job.companyLogo) logo.appendChild(el("img", { src: job.companyLogo, alt: (job.company || "") + " logo", loading: "lazy" }));
      else logo.appendChild(el("span", { "aria-hidden": "true", "data-no-translate": "", text: window.PVLogo ? window.PVLogo.initials(job.company) : (job.company || "?").charAt(0) }));
      var pin = el("span", { className: "jd-pin", "aria-hidden": "true" });
      pin.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>';
      function stat(label, value) {
        return el("div", { className: "jd-stat" }, [el("span", { className: "jd-stat-k", text: label }), el("strong", { className: "jd-stat-v", text: value })]);
      }
      var head = el("header", { className: "job-view-head jd-head" }, [el("div", { className: "jd-band" }, [back, el("div", { className: "jd-tools" }, [saveButton(job, "icon-btn jd-icon"), shareButton(job), whatsappShare(job)])]), logo, el("h2", { className: "job-view-title jd-title", text: job.title }), el("p", { className: "job-view-company jd-company", "data-no-translate": "", text: job.company || "" }), el("p", { className: "jd-loc" }, [pin, el("span", { text: "Remote" + (job.companyLocation ? " · client in " + job.companyLocation : "") })]), trustRow(job.trust), el("div", { className: "jd-stats" }, [stat("Experience", { "Intermediate (2+ years)": "2+ years", "Expert (5+ years)": "5+ years" }[s.experience_level] || s.experience_level || "Any level"), stat("Pay", job.payOffer || "To be discussed"), stat("Job type", s.work_type || "Remote")])]);
      var tasks = [];
      Object.keys(job.tasks || {}).forEach(function(k) {
        tasks = tasks.concat(job.tasks[k]);
      });
      var software = (s.software || []).filter(function(x) {
        return x !== "Other";
      });
      if (s.software_other) software.push(s.software_other);
      var langs = (s.language_needs || []).slice();
      if (s.translation_direction) langs.push(s.translation_direction);
      var quals = [];
      if (s.experience_level) quals.push(trx("Experience:") + " " + trx(s.experience_level));
      if (langs.length) quals.push(trx("Languages:") + " " + langs.map(trx).join(", "));
      if (software.length) quals.push(trx("Software:") + " " + software.join(", "));
      if (job.timeZone) quals.push(trx("Works in the client's time zone:") + " " + job.timeZone);
      var details = [["clock", "Hours per week", job.weeklyHours ? job.weeklyHours.replace("-", "–") : null], ["calendar", "Schedule", job.schedule], ["globe", "Time zone", job.timeZone], ["pay", "Pay", job.payOffer]].filter(function(d) {
        return d[2];
      });
      var body = el("div", { className: "job-view-body" }, [matchOf(job) >= 0 ? section("How you match", matchSummary(job.match, "You have")) : null, section("About the job", el("p", { className: "job-view-desc", text: job.description || "" })), quals.length ? section("Minimum qualifications", el("ul", { className: "jd-quals" }, quals.map(function(q) {
        return el("li", { text: q });
      }))) : null, tasks.length ? section("What you'll do", chips(tasks)) : null, details.length ? section("Job details", el("ul", { className: "job-detail-list" }, details.map(function(d) {
        return el("li", {}, [icon(d[0]), el("span", {}, [el("strong", { text: d[2] }), el("span", { className: "small muted", text: d[1] })])]);
      }))) : null, s.talk_es || s.talk_en || s.channels ? section("Who you'll talk to", el("div", { className: "bridge-view" }, [(s.talk_es || []).length ? el("div", {}, [el("p", { className: "small muted", text: "In Spanish, with" }), chips(s.talk_es, "chip-list-skill")]) : null, (s.talk_en || []).length ? el("div", {}, [el("p", { className: "small muted", text: "In English, with" }), chips(s.talk_en, "chip-list-skill")]) : null, (s.channels || []).length ? el("div", {}, [el("p", { className: "small muted", text: "By" }), chips(s.channels)]) : null])) : null, el("p", { className: "small muted job-view-date", text: postedText(job.publishedAt) }), el("p", { className: "small job-view-safety" }, [el("strong", { text: "Stay safe:" }), " ", el("span", { text: "Employers on Puente VA must never ask you to pay, or for bank or ID details, and shouldn't move you to Telegram or WhatsApp before you're hired. After a hire, you can choose to share your WhatsApp in Messages." }), state.viewer === "worker" ? " " : null, state.viewer === "worker" ? reportButton(job) : null])]);
      var cta = el("div", { className: "jd-cta" }, [applyControl(job)]);
      view.appendChild(head);
      view.appendChild(cta);
      view.appendChild(applyPanel(job));
      view.appendChild(body);
      view.scrollTop = 0;
      if (focus && !phone.matches) view.focus({ preventScroll: true });
    }
    function section(title, content) {
      return el("section", { className: "job-view-section" }, [el("h3", { text: title }), content]);
    }
    function trustRow(t) {
      if (!t) return null;
      var items = [];
      if (t.emailConfirmed) items.push("Email confirmed");
      if (t.businessEmail) items.push("Business email");
      if (t.paymentVerified) items.push("Payment verified");
      var lis = items.map(function(x) {
        return el("li", {}, [el("span", { className: "trust-tick", "aria-hidden": "true", text: "✓" }), el("span", { text: x })]);
      });
      if (t.rating) lis.push(el("li", { className: "trust-rating", "aria-label": t.rating + " out of 5 stars from " + t.reviews + " specialists" }, [el("span", { "aria-hidden": "true", text: "★ " + t.rating.toFixed(1) }), " ", el("span", { text: "(" + t.reviews + (t.reviews === 1 ? " review)" : " reviews)") })]));
      if (!lis.length) return null;
      return el("ul", { className: "trust-badges", "aria-label": "Employer checks" }, lis);
    }
    var REPORT_REASONS = [["asks_payment", "Asks applicants to pay (fees, deposits, starter kits)"], ["off_platform", "Wants to move to Telegram, WhatsApp or another app before hiring"], ["personal_info", "Asks for bank, card or ID details"], ["fake", "Fake, misleading or not a real job"], ["offensive", "Offensive or discriminatory"], ["other", "Something else"]];
    function reportButton(job) {
      var b = el("button", { type: "button", className: "btn-link small", text: "Report this job" });
      b.addEventListener("click", function() {
        openReport(job);
      });
      return b;
    }
    function openReport(job) {
      var choices = el("fieldset", { className: "report-reasons" }, [el("legend", { text: "What's wrong?" })].concat(REPORT_REASONS.map(function(r, i) {
        return el("label", { className: "choice" }, [el("input", { type: "radio", name: "reason", value: r[0], required: i === 0 ? "required" : null }), " ", el("span", { text: r[1] })]);
      })));
      var details = el("textarea", { id: "rp-details", name: "details", rows: "3", maxlength: "1000" });
      var send = el("button", { type: "submit", className: "btn btn-primary", text: "Send report" });
      var form2 = el("form", { novalidate: "novalidate" }, [choices, el("div", { className: "field" }, [el("label", { for: "rp-details", text: "Details (optional)" }), details]), send]);
      var dialog = el("dialog", { className: "upgrade-dialog", "aria-labelledby": "rp-title" }, [el("form", { method: "dialog", className: "upgrade-close-form" }, [el("button", { className: "dialog-close", "aria-label": "Close", text: "×" })]), el("span", { className: "eyebrow", text: "Report" }), el("h2", { id: "rp-title", text: job.title }), el("p", { className: "small muted", text: "Reports are private: the employer isn't told who sent them. We review every report." }), form2]);
      document.body.appendChild(dialog);
      form2.addEventListener("submit", function(e) {
        e.preventDefault();
        var reason = form2.querySelector("input[name=reason]:checked");
        if (!reason) {
          toast("Choose what's wrong with this job.", "error");
          return;
        }
        send.disabled = true;
        api("/api/jobs/" + encodeURIComponent(job.id) + "/report", { method: "POST", body: { reason: reason.value, details: details.value } }).then(function() {
          dialog.close();
          toast("Thank you. We'll review this job.", "ok");
        }).catch(function(err) {
          send.disabled = false;
          toast(err.message, "error");
        });
      });
      dialog.addEventListener("close", function() {
        dialog.remove();
      });
      dialog.showModal();
    }
    function applyControl(job) {
      if (job.applied) {
        var wd = el("button", { type: "button", className: "btn-link small", text: "Withdraw my application" });
        wd.addEventListener("click", function() {
          if (!window.confirm(trx("Withdraw your application? The client won't see it anymore, and your screening answers and recordings for this job are deleted."))) return;
          wd.disabled = true;
          api("/api/worker/applications/" + encodeURIComponent(job.applicationId), { method: "DELETE" }).then(function() {
            job.applied = false;
            job.applicationId = null;
            toast("Your application was withdrawn.", "ok");
            wd.parentNode.replaceWith(applyControl(job));
          }, function(err) {
            wd.disabled = false;
            toast(err.message, "error");
          });
        });
        return el("span", { className: "applied-wrap" }, [el("span", { className: "status-pill status-pill-active", text: "Applied ✓" }), job.applicationId ? wd : null]);
      }
      if (state.status === "signed_out") {
        return el("span", { className: "pv-apply-cta" }, [el("a", { className: "btn btn-primary", href: "signup.html?as=specialist&next=" + encodeURIComponent("jobs.html"), text: "Sign up free to send your resume" }), el("span", { className: "small" }, [trx("Already have an account?") + " ", el("a", { href: "login.html?next=jobs.html", text: trx("Log in") })])]);
      }
      var btn = el("button", { type: "button", className: "btn btn-primary", text: "Apply now" });
      if (!state.canApply) {
        btn.disabled = true;
        btn.title = "Applying isn't open for your account yet.";
        return btn;
      }
      btn.addEventListener("click", function() {
        var panel = view.querySelector("[data-apply-panel]");
        panel.hidden = false;
        btn.hidden = true;
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
        panel.querySelector("textarea").focus({ preventScroll: true });
      });
      return btn;
    }
    function applyPanel(job) {
      var note = el("textarea", { id: "cover-note", name: "cover_note", maxlength: "2000", "aria-describedby": "cover-note-hint" });
      var submit = el("button", { type: "submit", className: "btn btn-primary", text: "Send application" });
      var cancel = el("button", { type: "button", className: "btn-link", text: "Cancel" });
      var aiLeft = el("span", { className: "small muted ai-help-left" });
      var aiOut = el("div", { className: "ai-help-out", hidden: "" });
      var aiNote = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "✦ Write my note with AI" });
      var aiProf = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "✦ Tailor my profile" });
      function aiLang() {
        return window.PVLang && PVLang.lang === "es" ? "es" : "en";
      }
      function aiCount(left, limit, tier) {
        aiLeft.textContent = left === 0 ? "" : left + " " + trx("left today");
        aiNote.disabled = aiProf.disabled = left === 0;
        if (left === 0) {
          aiOut.hidden = false;
          aiOut.innerHTML = "";
          aiOut.appendChild(el("p", { className: "small" }, [trx("You've used today's AI help."), " ", tier === "free" ? el("a", { href: "plans.html", text: trx("Specialist Pro gives you 10 a day.") }) : document.createTextNode(trx("Try again tomorrow."))]));
        }
      }
      api("/api/worker/tailor").then(function(r) {
        if (r.on === false) {
          aiNote.hidden = aiProf.hidden = true;
          return;
        }
        aiCount(r.left, r.limit, r.tier);
      }).catch(function() {
        aiNote.hidden = aiProf.hidden = true;
      });
      function aiRun(kind, btn) {
        if (kind === "note" && note.value.trim() && !window.confirm(trx("Replace what you wrote with an AI draft?"))) return;
        btn.disabled = true;
        var was = btn.textContent;
        btn.textContent = trx("Writing…");
        api("/api/worker/tailor", { method: "POST", body: { jobId: job.id, kind, lang: aiLang() } }).then(function(r) {
          aiCount(r.left, null, null);
          aiOut.hidden = false;
          aiOut.innerHTML = "";
          if (kind === "note") {
            note.value = r.text;
            note.focus({ preventScroll: true });
            aiOut.appendChild(el("p", { className: "small ai-help-warn", text: "✦ " + trx("AI wrote this from your profile. Read it and change anything before you send.") }));
            return;
          }
          var box = el("div", { className: "ai-help-card" }, [el("strong", { text: "✦ " + trx("Ideas to tailor your profile") })]);
          if (r.headline) box.appendChild(el("p", { className: "small" }, [el("b", { text: trx("Headline:") + " " }), r.headline]));
          if (r.bullets && r.bullets.length) box.appendChild(el("ul", { className: "small" }, r.bullets.map(function(b) {
            return el("li", { text: b });
          })));
          if (r.keywords && r.keywords.length) box.appendChild(el("p", { className: "small" }, [el("b", { text: trx("Words from this job:") + " " }), r.keywords.join(", ")]));
          box.appendChild(el("p", { className: "small muted" }, [trx("These come only from what's in your profile. Check them, then update your profile if they fit."), " ", el("a", { href: "profile.html#profile", text: trx("Edit my profile") })]));
          aiOut.appendChild(box);
        }).catch(function(err) {
          toast(err.message, "error");
        }).finally(function() {
          btn.textContent = was;
          if (aiLeft.textContent !== "") btn.disabled = false;
        });
      }
      aiNote.addEventListener("click", function() {
        aiRun("note", aiNote);
      });
      aiProf.addEventListener("click", function() {
        aiRun("profile", aiProf);
      });
      var f = el("form", { className: "apply-panel card", "data-apply-panel": "", hidden: "", novalidate: "" }, [el("div", { className: "field" }, [el("label", { for: "cover-note" }, ["Short note to the client ", el("span", { className: "optional", text: "(optional)" })]), el("span", { className: "hint", id: "cover-note-hint", text: "Why you fit this role, in English or Spanish. The client also sees your full profile." }), note, el("div", { className: "ai-help-row" }, [aiNote, aiProf, aiLeft]), aiOut]), el("div", { className: "apply-panel-actions" }, [submit, cancel]), el("p", { className: "small muted" }, [el("span", { text: trx("When you apply, this client sees your profile, your note and any screening answers you send. You can withdraw at any time.") + " " }), el("a", { href: "privacy.html", text: "Privacy policy" })])]);
      cancel.addEventListener("click", function() {
        f.hidden = true;
        var b = view.querySelector(".jd-cta .btn-primary");
        if (b) b.hidden = false;
      });
      f.addEventListener("submit", function(e) {
        e.preventDefault();
        submit.disabled = true;
        api("/api/jobs/" + encodeURIComponent(job.id) + "/apply", { method: "POST", body: { cover_note: note.value } }).then(function(res) {
          toast("Application sent to " + job.company + ". They'll message you here if they're interested.", "ok");
          job.applied = true;
          job.applicationId = res && res.applicationId || null;
          render();
        }).catch(function(err) {
          toast(err.message, "error");
        }).finally(function() {
          submit.disabled = false;
        });
      });
      return f;
    }
    function openView() {
      view.classList.add("is-open");
      document.body.classList.add("job-view-lock");
      view.scrollTop = 0;
      view.focus({ preventScroll: true });
    }
    function closeView(fromPop) {
      view.classList.remove("is-open");
      document.body.classList.remove("job-view-lock");
      var id = state.selected;
      state.selected = null;
      if (!fromPop && history.state && history.state.jobView) history.back();
      else syncUrl(current());
      var link = id && list.querySelector('[data-id="' + id.replace(/"/g, "") + '"] .result-link');
      if (link) link.focus();
    }
    phone.addEventListener && phone.addEventListener("change", function() {
      if (!phone.matches) closeView(true);
      render();
    });
    function loadSaved() {
      try {
        return JSON.parse(localStorage.getItem("pv_saved_jobs") || "[]");
      } catch (e) {
        return [];
      }
    }
    function syncSaved() {
      api("/api/jobs/saved/merge", { method: "POST", body: { ids: state.saved } }).then(function(res) {
        state.saved = res.ids || [];
        try {
          localStorage.setItem("pv_saved_jobs", JSON.stringify(state.saved));
        } catch (err) {
        }
        repaintSaved();
        if (state.only === "saved") render();
      }).catch(function() {
      });
    }
    function repaintSaved() {
      Array.prototype.forEach.call(document.querySelectorAll(".save-btn"), function(x) {
        if (x._paint) x._paint();
      });
    }
    function saveButton(job, cls) {
      var b = el("button", { type: "button", className: cls + " save-btn" });
      function paint() {
        var on = state.saved.indexOf(job.id) >= 0;
        b.setAttribute("aria-pressed", String(on));
        b.setAttribute("aria-label", on ? "Remove from saved jobs" : "Save job");
        b.title = on ? "Saved" : "Save job";
        b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="' + (on ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
      }
      paint();
      b.addEventListener("click", function(e) {
        e.stopPropagation();
        var i = state.saved.indexOf(job.id);
        var on = i < 0;
        if (on) state.saved.push(job.id);
        else state.saved.splice(i, 1);
        try {
          localStorage.setItem("pv_saved_jobs", JSON.stringify(state.saved));
        } catch (err) {
        }
        if (state.viewer === "worker") {
          api("/api/jobs/" + encodeURIComponent(job.id) + "/saved", { method: "PUT", body: { saved: on } }).then(function() {
            if (on) toast("Saved. Find it any time under Saved jobs.", "ok");
          }).catch(function(err) {
            var k = state.saved.indexOf(job.id);
            if (on && k >= 0) state.saved.splice(k, 1);
            else if (!on && k < 0) state.saved.push(job.id);
            repaintSaved();
            toast(err.message, "error");
          });
        }
        Array.prototype.forEach.call(document.querySelectorAll(".save-btn"), function(x) {
          if (x._job === job.id) x._paint();
        });
        if (state.only === "saved") render();
      });
      b._job = job.id;
      b._paint = paint;
      return b;
    }
    function shareButton(job) {
      var b = el("button", { type: "button", className: "icon-btn", "aria-label": "Copy link to this job", title: "Copy link" });
      b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
      b.addEventListener("click", function() {
        var url = window.PVBASE + "jobs.html?job=" + encodeURIComponent(job.id);
        if ((IN_APP || phone.matches) && nativeShare(job.title, url)) return;
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function() {
          toast("Link copied.", "ok");
        }, function() {
          toast(url);
        });
      });
      return b;
    }
    function whatsappShare(job) {
      var url = window.PVBASE + "jobs.html?job=" + encodeURIComponent(job.id);
      var a = el("a", { className: "icon-btn wa-btn", href: "https://wa.me/?text=" + encodeURIComponent(job.title + (job.company ? " — " + job.company : "") + "\n" + url), target: "_blank", rel: "noopener noreferrer", "aria-label": "Share this job on WhatsApp", title: "Share on WhatsApp" });
      a.innerHTML = WA_ICON;
      return a;
    }
    function isNew(job) {
      return job.publishedAt && Date.now() - new Date(job.publishedAt).getTime() < 3 * 864e5;
    }
    function snippet(text) {
      var t = (text || "").replace(/\s+/g, " ").trim();
      return t.length > 160 ? t.slice(0, 157).replace(/\s+\S*$/, "") + "…" : t;
    }
    function postedText(iso) {
      if (!iso) return "";
      var days = Math.floor((Date.now() - new Date(iso).getTime()) / 864e5);
      if (days < 1) return "Posted today";
      if (days === 1) return "Posted 1 day ago";
      if (days < 30) return "Posted " + days + " days ago";
      return "Posted 30+ days ago";
    }
    var ICONS = { pay: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>', type: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>' };
    function icon(name) {
      var span = el("span", { className: "job-detail-icon" });
      span.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + "</svg>";
      return span;
    }
  }
  function initApplications() {
    wireLogout();
    var jobId = query("job");
    if (!jobId) {
      location.replace("dashboard.html");
      return;
    }
    requireRole(["employer"], "dashboard.html").then(load).catch(function() {
    });
    function load() {
      return api("/api/employer/jobs/" + encodeURIComponent(jobId) + "/applications").then(function(res) {
        $("[data-job-title]").textContent = res.job.title;
        document.title = "Applicants: " + res.job.title + " — Puente VA";
        $("[data-views-note]").textContent = (res.applications.length === 1 ? "1 applicant" : res.applications.length + " applicants") + " · Reading applications and messaging applicants is free." + (res.applications.some(function(a) {
          return a.match && a.match.score !== null;
        }) ? " Best match first." : "");
        var list = $("[data-applicants]");
        list.innerHTML = "";
        res.applications.forEach(function(a) {
          var open = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: a.viewed ? "Open again" : "Open application" });
          open.addEventListener("click", function() {
            openApplication(a.id, open);
          });
          list.appendChild(el("li", { className: "applicant-row" + (a.viewed ? " is-viewed" : "") }, [avatar(a), el("div", { className: "applicant-main" }, [el("h3", { className: "talent-name", text: a.name }), el("p", { className: "small muted", text: [a.headline, a.city, "Applied " + fmtDate(a.appliedAt)].filter(Boolean).join(" · ") }), personBadges(a), a.match && a.match.score !== null ? matchSummary(a.match, "Has") : null]), a.viewed ? el("span", { className: "status-pill status-pill-closed", text: "Viewed" }) : el("span", { className: "status-pill status-pill-active", text: "New" }), el("span", { className: "applicant-actions" }, [open, hrButton(a, res.job)])]));
        });
        $("[data-applicants-empty]").hidden = res.applications.length > 0;
        var openId = query("open");
        if (openId && !initApplications.opened && res.applications.some(function(a) {
          return a.id === openId;
        })) {
          initApplications.opened = true;
          openApplication(openId, el("button"));
        }
      }).catch(function(err) {
        if (err.status === 404) location.replace("dashboard.html");
        else toast(err.message, "error");
      });
    }
    function hrButton() {
      return el("a", { className: "btn-link", href: "toolkit.html#hr/pipeline", text: "Open in HR Desk" });
    }
    function openApplication(id, btn) {
      btn.disabled = true;
      api("/api/employer/applications/" + encodeURIComponent(id)).then(function(res) {
        var p = res.profile;
        var body = $("[data-profile-body]");
        body.innerHTML = "";
        body.appendChild(el("div", { className: "pd-head" }, [avatar(p, true), el("div", {}, [el("h2", { id: "pd-name", className: "pd-name", text: p.name }), el("p", { className: "pd-headline", text: p.headline }), personBadges(p), el("p", { className: "small muted", text: "Applied to " + res.application.jobTitle + " · " + fmtDate(res.application.appliedAt) })])]));
        var contact = res.contact;
        body.appendChild(el("div", { className: "contact-box" }, [el("p", { className: "small", text: contact.conversationId ? "You're already in touch with " + p.name + "." : "Messaging applicants is free." }), messageAction({ workerId: p.id, name: p.name, jobId: res.application.jobId, conversationId: contact.conversationId }, contact, true)]));
        if (res.application.coverNote) {
          body.appendChild(el("section", { className: "pd-section" }, [el("h3", { text: "Their note" }), el("p", { text: res.application.coverNote })]));
        }
        detailSections(p).forEach(function(s) {
          if (s) body.appendChild(s);
        });
        body.appendChild(reportSpecialistLink(p, res.reportReasons));
        $("[data-profile-dialog]").showModal();
        load();
      }).catch(function(err) {
        if (!handleFunds(err)) toast(err.message, "error");
      }).finally(function() {
        btn.disabled = false;
      });
    }
  }
  function initMessages() {
    wireLogout();
    var me = null;
    var current = null;
    var poll;
    requireRole(["employer", "worker"], "messages.html").then(function(res) {
      me = res;
      var slot = $("[data-nav-slot]");
      var links = me.user.role === "employer" ? [["dashboard.html", "Dashboard"], ["talent.html", "Find specialists"]] : [["profile.html", "My profile"], ["jobs.html", "Find jobs"]];
      links.forEach(function(l) {
        slot.parentNode.insertBefore(el("a", { className: "app-nav-link", href: l[0], text: l[1] }), slot);
      });
      slot.parentNode.insertBefore(el("a", { className: "app-nav-link", href: "messages.html", "aria-current": "page", text: "Messages" }), slot);
      if (me.user.role === "worker") slot.parentNode.insertBefore(el("a", { className: "app-nav-link", href: "career.html", text: "Learning Resources" }), slot);
      if (me.user.role === "worker") slot.parentNode.insertBefore(el("a", { className: "app-nav-link", href: "toolkit.html", text: "Toolkit" }), slot);
      slot.remove();
      $("[data-inbox-empty-text]").textContent = me.user.role === "employer" ? "No conversations yet. Message a specialist from the directory or from your applicants." : "No messages yet. When a contractor messages you, it shows up here.";
      return loadInbox().then(function() {
        var c = query("c");
        if (c) openThread(c);
      });
    }).catch(function() {
    });
    function loadInbox() {
      return api("/api/conversations").then(function(res) {
        $("[data-messages-note]").textContent = me.user.role === "employer" ? "Messaging specialists is free." : "Contractors can see your profile, not your email or phone. Share contact details only when you choose to.";
        var list = $("[data-inbox]");
        list.innerHTML = "";
        res.conversations.forEach(function(c) {
          var a = el("a", { href: "messages.html?c=" + encodeURIComponent(c.id), className: "inbox-item" + (current === c.id ? " is-current" : "") + (c.unread ? " is-unread" : "") }, [avatar(c), el("span", { className: "inbox-text" }, [el("span", { className: "inbox-name" }, [c.name, c.unread ? el("span", { className: "nav-badge", text: String(c.unread) }) : null]), el("span", { className: "inbox-last small muted", text: c.lastMessage })]), el("span", { className: "inbox-time small muted", text: fmtDate(c.lastMessageAt) })]);
          a.addEventListener("click", function(e) {
            e.preventDefault();
            history.replaceState(null, "", "messages.html?c=" + c.id);
            openThread(c.id);
          });
          list.appendChild(el("li", {}, [a]));
        });
        $("[data-inbox-empty]").hidden = res.conversations.length > 0;
        refreshUnread();
      });
    }
    function openThread(id) {
      current = id;
      return api("/api/conversations/" + encodeURIComponent(id)).then(function(res) {
        renderThread(res);
        $("[data-thread]").hidden = false;
        $("[data-thread-placeholder]").hidden = true;
        document.querySelector(".inbox").classList.add("has-thread");
        loadInbox();
        clearInterval(poll);
        poll = setInterval(function() {
          if (document.hidden || current !== id) return;
          api("/api/conversations/" + encodeURIComponent(id)).then(renderThread).catch(function() {
          });
        }, Math.round(3e4 * (0.8 + Math.random() * 0.4)));
      }).catch(function(err) {
        toast(err.message, "error");
      });
    }
    function renderTools(res) {
      var box = $("[data-thread-tools]");
      if (!box) return;
      box.innerHTML = "";
      var h = res.hire || {}, employer = me.user.role === "employer", cid = res.conversation.id, name = res.conversation.name;
      var o = res.other || {};
      var facts = [];
      if (employer && o.founding) facts.push("◆ Founding Specialist");
      if (employer && o.idVerified) facts.push("✓ ID verified");
      if (!employer && o.emailConfirmed) facts.push("✓ Email confirmed");
      if (o.reputation && o.reputation.rating) facts.push("★ " + o.reputation.rating.toFixed(1) + " (" + o.reputation.reviews + ")");
      if (o.reputation && o.reputation.hires) facts.push((employer ? "Hired " : "Has hired ") + o.reputation.hires + (o.reputation.hires === 1 ? " time" : " times") + " on Puente VA");
      if (facts.length) box.appendChild(el("p", { className: "small thread-facts", text: facts.join(" · ") }));
      var row = el("div", { className: "thread-actions" });
      function act(label, cls, fn) {
        var b = el("button", { type: "button", className: cls, text: label });
        b.addEventListener("click", function() {
          b.disabled = true;
          fn().finally(function() {
            b.disabled = false;
          });
        });
        row.appendChild(b);
        return b;
      }
      function post(path, body) {
        return api("/api/conversations/" + encodeURIComponent(cid) + path, { method: "POST", body: body || {} });
      }
      if (h.canMarkHired) act("Mark as hired", "btn btn-secondary btn-sm", function() {
        if (!confirm("Mark " + name + " as hired? They'll be asked to confirm, and then you can review each other.")) return Promise.resolve();
        return post("/hire").then(function() {
          toast("Marked as hired. " + name + " will be asked to confirm.", "ok");
          openThread(cid);
        }).catch(function(e) {
          toast(e.message, "error");
        });
      });
      if (h.needsBothMessages) row.appendChild(el("span", { className: "small muted", text: "Once you've both sent messages you can mark them as hired." }));
      if (h.hire && h.hire.status === "pending" && employer) row.appendChild(el("span", { className: "small muted", text: "Hired · waiting for " + name + " to confirm (counts as confirmed after 7 days)." }));
      if (h.canConfirm) {
        row.appendChild(el("span", { className: "small", text: name + " marked you as hired." }));
        act("Confirm", "btn btn-primary btn-sm", function() {
          return post("/hire/confirm", { confirm: true }).then(function() {
            toast("Confirmed. You can now review each other.", "ok");
            openThread(cid);
          }).catch(function(e) {
            toast(e.message, "error");
          });
        });
        act("I wasn't hired", "btn btn-secondary btn-sm", function() {
          return post("/hire/confirm", { confirm: false }).then(function() {
            openThread(cid);
          }).catch(function(e) {
            toast(e.message, "error");
          });
        });
      }
      if (h.hire && h.hire.status === "confirmed") row.appendChild(el("span", { className: "small hired-pill", text: "✓ Hired " + fmtDate(h.hire.confirmedAt || h.hire.createdAt) }));
      if (h.canReview) act("Leave a review", "btn btn-primary btn-sm", function() {
        openReview(cid, name);
        return Promise.resolve();
      });
      if (h.myReview) row.appendChild(el("span", { className: "small muted", text: "Your review: " + stars(h.myReview.rating) + (new Date(h.myReview.visibleAt) > /* @__PURE__ */ new Date() ? " (shows when " + name + " reviews you, or in 14 days)" : "") }));
      var rep = el("button", { type: "button", className: "btn-link small report-link", text: employer ? "Report this specialist" : "Report this employer" });
      rep.addEventListener("click", function() {
        openReportDialog(name, "Reports are private: " + name + " isn't told who sent them. We review every report, and 3 reports put an account on hold until we decide.", res.reportReasons, function(reason, details) {
          return post("/report", { reason, details });
        });
      });
      row.appendChild(rep);
      box.appendChild(row);
      var wa = whatsappBox(res.whatsapp || {}, cid, name);
      if (wa) box.appendChild(wa);
      var tog = el("button", { type: "button", className: "thread-tools-tog", "aria-expanded": String(!!renderTools.open) }, [trx("Details & actions"), el("span", { "aria-hidden": "true", text: " ▾" })]);
      tog.addEventListener("click", function() {
        renderTools.open = !renderTools.open;
        box.classList.toggle("is-open", renderTools.open);
        tog.setAttribute("aria-expanded", String(renderTools.open));
      });
      box.insertBefore(tog, box.firstChild);
      box.classList.toggle("is-open", !!renderTools.open);
    }
    function whatsappBox(w, cid, name) {
      if (!w.eligible) return null;
      var wrap = el("div", { className: "wa-box" });
      var path = "/api/conversations/" + encodeURIComponent(cid) + "/whatsapp";
      if (w.theirs) {
        wrap.appendChild(el("a", { className: "btn btn-sm wa-go", href: "https://wa.me/" + w.theirs, target: "_blank", rel: "noopener noreferrer" }, [el("span", { "aria-hidden": "true", text: "💬 " }), "Message " + name + " on WhatsApp"]));
      } else {
        wrap.appendChild(el("span", { className: "small muted", text: name + " hasn't shared a WhatsApp number yet." }));
      }
      if (w.mine) {
        var stop = el("button", { type: "button", className: "btn-link small", text: "Stop sharing" });
        stop.addEventListener("click", function() {
          if (!confirm("Stop sharing your WhatsApp with " + name + "? They may already have saved your number.")) return;
          api(path, { method: "DELETE" }).then(function() {
            openThread(cid);
          }).catch(function(e) {
            toast(e.message, "error");
          });
        });
        wrap.appendChild(el("span", { className: "small" }, ["Your WhatsApp (+" + w.mine + ") is shared with " + name + (/\.$/.test(name) ? " " : ". "), stop]));
      } else {
        var share = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "Share my WhatsApp with " + name });
        share.addEventListener("click", function() {
          openWhatsappShare(path, cid, name, w.suggest);
        });
        wrap.appendChild(share);
      }
      return wrap;
    }
    function openWhatsappShare(path, cid, name, suggest) {
      var input = el("input", { id: "wa-phone", type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "+63 917 123 4567" });
      input.value = suggest || "";
      var ok = el("input", { type: "checkbox", id: "wa-ok" });
      var send = el("button", { type: "submit", className: "btn btn-primary", text: "Share my number" });
      var form2 = el("form", { novalidate: "novalidate" }, [el("div", { className: "field" }, [el("label", { for: "wa-phone", text: "Your WhatsApp number, with country code" }), input]), el("label", { className: "choice" }, [ok, el("span", { text: "I want " + name + " to see this number. I understand they can save it, and that Puente VA's protections (reports, records of messages) only cover what we write here." })]), send]);
      var dialog = el("dialog", { className: "upgrade-dialog", "aria-labelledby": "wa-title" }, [el("form", { method: "dialog", className: "upgrade-close-form" }, [el("button", { className: "dialog-close", "aria-label": "Close", text: "×" })]), el("span", { className: "eyebrow", text: "WhatsApp" }), el("h2", { id: "wa-title", text: "Share your WhatsApp with " + name }), el("p", { className: "small muted", text: "Only " + name + " sees it, in this conversation. You can stop sharing any time. Never send money, passwords, or bank or ID details over WhatsApp." }), form2]);
      document.body.appendChild(dialog);
      form2.addEventListener("submit", function(e) {
        e.preventDefault();
        if (!ok.checked) {
          toast("Tick the box to confirm you want to share your number.", "error");
          return;
        }
        send.disabled = true;
        api(path, { method: "PUT", body: { phone: input.value } }).then(function() {
          dialog.close();
          toast("Shared. " + name + " can now message you on WhatsApp.", "ok");
          openThread(cid);
        }).catch(function(err) {
          send.disabled = false;
          toast(err.message, "error");
        });
      });
      dialog.addEventListener("close", function() {
        dialog.remove();
      });
      dialog.showModal();
    }
    function openReview(cid, name) {
      var rating = 0;
      var starBtns = [1, 2, 3, 4, 5].map(function(n) {
        var b = el("button", { type: "button", className: "star-btn", "aria-label": n + (n === 1 ? " star" : " stars"), "aria-pressed": "false", text: "☆" });
        b.addEventListener("click", function() {
          rating = n;
          starBtns.forEach(function(x, i) {
            x.textContent = i < n ? "★" : "☆";
            x.setAttribute("aria-pressed", String(i < n));
          });
        });
        return b;
      });
      var comment = el("textarea", { id: "rv-comment", rows: "4", maxlength: "1000", placeholder: "What was it like working together?" });
      var send = el("button", { type: "submit", className: "btn btn-primary", text: "Send review" });
      var form2 = el("form", { novalidate: "novalidate" }, [el("div", { className: "star-row", role: "group", "aria-label": "Rating" }, starBtns), el("div", { className: "field" }, [el("label", { for: "rv-comment", text: "Comment (optional)" }), comment]), send]);
      var dialog = el("dialog", { className: "upgrade-dialog", "aria-labelledby": "rv-title" }, [el("form", { method: "dialog", className: "upgrade-close-form" }, [el("button", { className: "dialog-close", "aria-label": "Close", text: "×" })]), el("span", { className: "eyebrow", text: "Review" }), el("h2", { id: "rv-title", text: name }), el("p", { className: "small muted", text: "Your review stays hidden until " + name + " reviews you too, or for 14 days, so neither of you can reply to the other's review. Be honest and fair: reviews can't be edited." }), form2]);
      document.body.appendChild(dialog);
      form2.addEventListener("submit", function(e) {
        e.preventDefault();
        if (!rating) {
          toast("Choose 1 to 5 stars.", "error");
          return;
        }
        send.disabled = true;
        api("/api/conversations/" + encodeURIComponent(cid) + "/review", { method: "POST", body: { rating, comment: comment.value } }).then(function(r) {
          dialog.close();
          toast(r.visibleNow ? "Thank you. Both reviews are now visible." : "Thank you. Your review will show when " + name + " reviews you, or in 14 days.", "ok");
          openThread(cid);
        }).catch(function(err) {
          send.disabled = false;
          toast(err.message, "error");
        });
      });
      dialog.addEventListener("close", function() {
        dialog.remove();
      });
      dialog.showModal();
    }
    function renderThread(res) {
      renderTools(res);
      $("[data-thread-name]").textContent = res.conversation.name;
      $("[data-thread-sub]").textContent = res.conversation.subtitle || "";
      var list = $("[data-thread-messages]");
      var atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 40;
      list.innerHTML = "";
      res.messages.forEach(function(m) {
        var ivMatch = String(m.body || "").match(/https:\/\/puenteva\.com\/interview\.html\?i=([\w-]{8,64})/);
        var ofMatch = String(m.body || "").match(/https:\/\/puenteva\.com\/offer\.html\?o=([\w-]{8,64})/);
        var scMatch = String(m.body || "").match(/https:\/\/puenteva\.com\/screening\.html\?a=([\w-]{8,64})/);
        list.appendChild(el("li", { className: "msg " + (m.mine ? "msg-mine" : "msg-theirs") }, [m.author ? el("span", { className: "msg-author", "data-no-translate": "", text: m.author + (me.user.role === "worker" && res.conversation.name ? " · " + res.conversation.name : "") }) : null, el("p", { className: "msg-body", text: m.body }), ivMatch ? el("a", { className: "btn btn-primary btn-sm msg-iv", href: "interview.html?i=" + ivMatch[1], text: me.user.role === "worker" && !m.mine ? "Choose a time" : "Open interview" }) : null, ofMatch ? el("a", { className: "btn btn-primary btn-sm msg-iv", href: "offer.html?o=" + ofMatch[1], text: me.user.role === "worker" && !m.mine ? "Review the offer" : "Open the offer" }) : null, scMatch ? el("a", { className: "btn btn-primary btn-sm msg-iv", href: "screening.html?a=" + scMatch[1], text: me.user.role === "worker" && !m.mine ? "Answer the questions" : "Open the answers" }) : null, el("time", { className: "msg-time", datetime: m.createdAt, text: new Date(m.createdAt).toLocaleString(void 0, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) })]));
      });
      if (atBottom || list.dataset.first !== res.conversation.id) list.scrollTop = list.scrollHeight;
      list.dataset.first = res.conversation.id;
      $("[data-thread-form]").hidden = !res.canSend;
      var locked = $("[data-thread-locked]");
      locked.hidden = res.canSend;
      if (!res.canSend) {
        $("[data-thread-locked-text]").textContent = me.user.role === "employer" ? "This specialist has left Puente VA, so you can't reply." : "This person has left Puente VA, so you can't reply.";
        $("[data-thread-upgrade]").hidden = true;
      }
    }
    $("[data-thread-upgrade]").addEventListener("click", function() {
      openFunds({ reason: "manual" });
    });
    $("[data-thread-back]").addEventListener("click", function() {
      current = null;
      clearInterval(poll);
      $("[data-thread]").hidden = true;
      $("[data-thread-placeholder]").hidden = false;
      document.querySelector(".inbox").classList.remove("has-thread");
      history.replaceState(null, "", "messages.html");
    });
    var form = $("[data-thread-form]");
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      var text = form.elements.body.value.trim();
      if (!text || !current) return;
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      api("/api/conversations/" + encodeURIComponent(current) + "/messages", { method: "POST", body: { body: text } }).then(function() {
        form.elements.body.value = "";
        return openThread(current);
      }).catch(function(err) {
        if (!handleFunds(err)) toast(err.message, "error");
      }).finally(function() {
        btn.disabled = false;
      });
    });
    form.elements.body.addEventListener("keydown", function(e) {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) form.requestSubmit();
    });
  }
  function initInterview() {
    wireLogout();
    var tr = function(x) {
      return window.PVLang ? window.PVLang.t(x) : x;
    };
    var id = query("i"), box = $("[data-iv]");
    requireRole(["employer", "worker"], "interview.html?i=" + encodeURIComponent(id || "")).then(function(me) {
      var slot = $("[data-nav-slot]");
      var links = me.user.role === "employer" ? [["dashboard.html", "Dashboard"], ["talent.html", "Find specialists"], ["messages.html", "Messages"], ["toolkit.html#hr/schedule", "HR Desk"]] : [["profile.html", "My profile"], ["jobs.html", "Find jobs"], ["messages.html", "Messages"], ["toolkit.html", "Toolkit"]];
      links.forEach(function(l) {
        slot.parentNode.insertBefore(el("a", { className: "app-nav-link", href: l[0], text: l[1] }), slot);
      });
      slot.remove();
      load();
      function myZone() {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Manila";
        } catch (e) {
          return "Asia/Manila";
        }
      }
      function at(iso, zone, withDay) {
        var lang = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
        return new Date(iso).toLocaleString(lang, Object.assign({ timeZone: zone, hour: "numeric", minute: "2-digit" }, withDay ? { weekday: "long", month: "long", day: "numeric" } : {}));
      }
      function load() {
        api("/api/interviews/" + encodeURIComponent(id)).then(function(res) {
          $("[data-iv-loading]").hidden = true;
          draw(res.interview);
        }, function(err) {
          $("[data-iv-loading]").hidden = true;
          box.innerHTML = "";
          box.appendChild(el("p", { className: "empty-state", text: err.message }));
        });
      }
      function draw(iv) {
        box.innerHTML = "";
        var worker = iv.role === "worker", zone = myZone(), ez = iv.employerZone || "America/New_York";
        var title = el("h1", { className: "app-title", text: "Interview" });
        var sub = el("p", { className: "muted", text: [iv.jobTitle, worker ? iv.company : iv.workerName].filter(Boolean).join(" · ") });
        box.appendChild(title);
        box.appendChild(sub);
        var card = el("section", { className: "card iv-card" });
        box.appendChild(card);
        var avail = iv.mode === "availability";
        var status = { sent: worker ? avail ? "Please book a time that suits you." : "Please choose a time." : "Waiting for the specialist to choose a time.", confirmed: "Confirmed", other_times: worker ? "You asked for other times." : "The specialist asked for other times.", cancelled: "This interview was cancelled." }[iv.status];
        card.appendChild(el("p", { className: "iv-status iv-" + iv.status, text: status }));
        if (iv.status === "confirmed" && iv.chosen) {
          card.appendChild(el("p", { className: "iv-when" }, [el("strong", { text: at(iv.chosen, zone, true) }), el("span", { className: "small muted", text: " · " + iv.minutes + " min" })]));
          card.appendChild(el("p", { className: "small muted", text: tr(worker ? "Their time:" : "Philippine time:") + " " + at(iv.chosen, worker ? ez : "Asia/Manila", true) }));
          var row = el("div", { className: "iv-actions" }, [iv.link ? el("a", { className: "btn btn-primary", href: iv.link, target: "_blank", rel: "noopener", text: "Join the video call ↗" }) : null, el("a", { className: "btn btn-secondary", href: "/api/interviews/" + encodeURIComponent(iv.id) + ".ics", text: "Add to my calendar" }), el("a", { className: "btn-link", href: "messages.html?c=" + encodeURIComponent(iv.conversationId), text: "Open the conversation" })]);
          card.appendChild(row);
          card.appendChild(el("p", { className: "small muted", text: "You'll get a reminder 30 minutes before." }));
        }
        if (worker && (iv.status === "sent" || iv.status === "other_times" || iv.status === "confirmed")) {
          var future = (avail ? iv.open || [] : iv.slots).filter(function(s) {
            return Date.parse(s) > Date.now() && s !== iv.chosen;
          });
          if (iv.status === "confirmed") card.appendChild(el("h2", { className: "iv-h2", text: "Need a different time?" }));
          var list = el("div", { className: "iv-slots" });
          if (avail) {
            var byDay = {}, order = [];
            future.forEach(function(s) {
              var k = new Date(s).toLocaleDateString("en-CA", { timeZone: zone });
              if (!byDay[k]) {
                byDay[k] = [];
                order.push(k);
              }
              byDay[k].push(s);
            });
            var days = el("div", { className: "iv-days" }), times = el("div", { className: "iv-times" });
            var pick = function(k) {
              Array.prototype.forEach.call(days.children, function(b) {
                b.classList.toggle("is-on", b.dataset.k === k);
              });
              times.innerHTML = "";
              byDay[k].forEach(function(s) {
                var b = el("button", { type: "button", className: "iv-time", title: tr("Their time:") + " " + at(s, ez, true), text: at(s, zone) });
                b.addEventListener("click", function() {
                  if (!window.confirm(tr("Book this time?") + "\n" + at(s, zone, true))) return;
                  b.disabled = true;
                  api("/api/interviews/" + encodeURIComponent(iv.id) + "/choose", { method: "POST", body: { slot: s } }).then(function(r) {
                    toast("Interview confirmed. We told them.", "ok");
                    draw(r.interview);
                  }, function(err) {
                    b.disabled = false;
                    toast(err.message, "error");
                    load();
                  });
                });
                times.appendChild(b);
              });
            };
            order.forEach(function(k) {
              var d0 = new Date(byDay[k][0]), lang = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
              var b = el("button", { type: "button", className: "iv-day", "data-k": k }, [el("strong", { text: d0.toLocaleDateString(lang, { timeZone: zone, weekday: "short" }) }), el("span", { text: d0.toLocaleDateString(lang, { timeZone: zone, month: "short", day: "numeric" }) })]);
              b.dataset.k = k;
              b.addEventListener("click", function() {
                pick(k);
              });
              days.appendChild(b);
            });
            list.appendChild(days);
            list.appendChild(times);
            if (order.length) pick(order[0]);
          }
          if (!avail) future.forEach(function(s) {
            var b = el("button", { type: "button", className: "iv-slot" + (iv.chosen === s ? " is-on" : "") }, [el("strong", { text: at(s, zone, true) }), el("span", { className: "small muted", text: tr("Their time:") + " " + at(s, ez, true) })]);
            b.addEventListener("click", function() {
              b.disabled = true;
              api("/api/interviews/" + encodeURIComponent(iv.id) + "/choose", { method: "POST", body: { slot: s } }).then(function(r) {
                toast("Interview confirmed. We told them.", "ok");
                draw(r.interview);
              }, function(err) {
                b.disabled = false;
                toast(err.message, "error");
              });
            });
            list.appendChild(b);
          });
          if (!future.length) list.appendChild(el("p", { className: "small muted", text: avail ? "There are no open times right now. Send your availability below." : "All the offered times have passed. Ask for other times below." }));
          card.appendChild(list);
          var other = el("textarea", { rows: 3, placeholder: "For example: weekdays 8 AM–12 PM Philippine time", "aria-label": "When are you available?" });
          var send = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "None of these work: send my availability" });
          send.addEventListener("click", function() {
            send.disabled = true;
            api("/api/interviews/" + encodeURIComponent(iv.id) + "/other-times", { method: "POST", body: { reply: other.value } }).then(function(r) {
              toast("Sent. They'll offer new times.", "ok");
              draw(r.interview);
            }, function(err) {
              send.disabled = false;
              toast(err.message, "error");
            });
          });
          card.appendChild(el("details", { className: "iv-other", open: !future.length ? "open" : null }, [el("summary", { text: "None of these times work?" }), other, send]));
          card.appendChild(el("p", { className: "small muted", text: tr("Times are shown in your time zone") + " (" + zone + ")." }));
        }
        if (!worker && iv.status !== "confirmed") {
          if (avail) card.appendChild(el("p", { className: "small" }, [tr("You shared your weekly hours."), " ", el("strong", { text: (iv.open || []).length + " " + tr("open times") }), " " + tr("they can book right now.")]));
          else card.appendChild(el("ul", { className: "small" }, iv.slots.map(function(s) {
            return el("li", { text: at(s, ez, true) + " · " + at(s, "Asia/Manila") + " PHT" });
          })));
          if (iv.reply) card.appendChild(el("p", { className: "small" }, [el("strong", { text: "Their availability: " }), el("span", { text: iv.reply })]));
        }
        if (iv.note) card.appendChild(el("p", { className: "small" }, [el("strong", { text: "Note: " }), el("span", { text: iv.note })]));
      }
    }).catch(function() {
    });
  }
  function hrPageNav(me) {
    var slot = $("[data-nav-slot]");
    var links = me.user.role === "employer" ? [["dashboard.html", "Dashboard"], ["talent.html", "Find specialists"], ["messages.html", "Messages"], ["toolkit.html#hr/pipeline", "HR Desk"]] : [["profile.html", "My profile"], ["jobs.html", "Find jobs"], ["messages.html", "Messages"], ["toolkit.html", "Toolkit"]];
    links.forEach(function(l) {
      slot.parentNode.insertBefore(el("a", { className: "app-nav-link", href: l[0], text: l[1] }), slot);
    });
    slot.remove();
  }
  var trx = function(x) {
    return window.PVLang ? window.PVLang.t(x) : x;
  };
  function fmtLong(iso) {
    var lang = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
    return new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso).toLocaleDateString(lang, { timeZone: iso.length === 10 ? "UTC" : void 0, weekday: "long", month: "long", day: "numeric", year: "numeric" });
  }
  function initPlans() {
    wireLogout();
    var box = $("[data-iv]"), billing = "monthly";
    requireRole(["employer"], "plans.html").then(load).catch(function() {
    });
    function load() {
      return api("/api/employer/plan").then(function(p) {
        $("[data-iv-loading]").hidden = true;
        draw(p);
      }, function(err) {
        $("[data-iv-loading]").hidden = true;
        box.innerHTML = "";
        box.appendChild(el("p", { className: "empty-state", text: err.message }));
      });
    }
    function act(path, body, done) {
      return api(path, { method: "POST", body: body || {} }).then(function(p) {
        draw(p);
        if (done) toast(done, "ok");
        return p;
      }, function(err) {
        if (err.data && err.data.error === "funds_required") {
          var top = null;
          try {
            top = window.top !== window && window.top.PVOpenFunds;
          } catch (e) {
          }
          if (top) {
            top(err.data);
            return;
          }
          toast(err.message, "error");
          return;
        }
        toast(err.message, "error");
      });
    }
    function daysLeft(iso) {
      return Math.max(0, Math.ceil((Date.parse(iso) - Date.now()) / 864e5));
    }
    function draw(p) {
      box.innerHTML = "";
      var sub = p.subscription, L = p.launch, pr = p.prices;
      box.appendChild(el("h1", { className: "app-title", text: "Plans" }));
      var line;
      var nm = sub && sub.plan === "premium" ? "Premium" : "Pro";
      if (L.asleep) line = [el("strong", { text: "Every feature is free right now." })];
      else if (sub && sub.status === "past_due") line = [el("strong", { text: nm === "Premium" ? "Add funds to keep Premium." : "Add funds to keep Pro." }), " " + trx("Your balance didn't cover the renewal. It stays on for a few more days.")];
      else if (sub && !sub.charged) line = [el("strong", { text: nm === "Premium" ? "Premium is reserved." : "Pro is reserved." }), " " + money(sub.priceCents) + " / " + trx(sub.billing === "annual" ? "year" : "month") + (sub.launchPrice ? " · " + trx("launch price, kept while you stay on Pro") : "") + ". " + (L.active ? trx("First charge when the free month ends:") + " " + fmtLong(L.freeUntil) + "." : trx("Not charged yet."))];
      else if (sub) line = [el("strong", { text: nm === "Premium" ? "You're on Premium." : "You're on Pro." }), " " + money(sub.priceCents) + " / " + trx(sub.billing === "annual" ? "year" : "month") + " · " + (sub.cancelAtPeriodEnd ? trx("ends on") : trx("renews on")) + " " + fmtLong(sub.periodEnd) + "."];
      else if (L.active) line = [el("strong", { text: "Every feature is free until" }), " " + fmtLong(L.freeUntil) + ". " + trx("After that you continue on Free, unless you choose Pro or Premium.")];
      else if (p.premiumTrial.active) line = [el("strong", { text: "Premium trial:" }), " " + daysLeft(p.premiumTrial.endsAt) + " " + trx(daysLeft(p.premiumTrial.endsAt) === 1 ? "day left" : "days left") + " (" + trx("ends") + " " + fmtLong(p.premiumTrial.endsAt) + "). " + trx("Nothing is deleted when it ends.")];
      else if (p.trial.active) line = [el("strong", { text: "Pro trial:" }), " " + daysLeft(p.trial.endsAt) + " " + trx(daysLeft(p.trial.endsAt) === 1 ? "day left" : "days left") + " (" + trx("ends") + " " + fmtLong(p.trial.endsAt) + "). " + trx("After that you're back on Free; nothing is deleted.")];
      else line = [el("strong", { text: "You're on the Free plan." })];
      box.appendChild(el("section", { className: "card plan-now" }, [el("p", {}, line)]));
      if (p.plan === "free") {
        var u = p.usage, f = p.freeLimits;
        box.appendChild(el("section", { className: "card plan-usage" }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: "Your Free plan this period" }), el("ul", { className: "plan-usage-list" }, [[u.liveJobs, f.liveJobs, "live job posts"], [u.postsThisMonth, f.postsPerMonth, "new job posts this month"], [u.profilesToday, f.profilesPerDay, "full profiles opened today"], [u.chatsThisMonth, f.chatsPerMonth, "new chats this month with specialists who didn't apply"], [u.aiToday, f.aiPerDay, "AI helper uses today"]].map(function(x) {
          return el("li", { className: x[0] >= x[1] ? "is-full" : "" }, [el("strong", { text: Math.min(x[0], x[1]) + " / " + x[1] }), " ", el("span", { text: x[2] })]);
        })), el("p", { className: "small muted", text: "Replying to people who applied to your jobs is always free and never counts." })]));
      }
      if (!L.asleep) {
        var tg = el("div", { className: "plan-toggle", role: "group", "aria-label": "Billing" });
        [["monthly", "Monthly"], ["annual", "Yearly (2 months free)"]].forEach(function(o) {
          var b = el("button", { type: "button", className: "chip-btn" + (billing === o[0] ? " is-on" : ""), "aria-pressed": String(billing === o[0]), text: o[1] });
          b.addEventListener("click", function() {
            billing = o[0];
            draw(p);
          });
          tg.appendChild(b);
        });
        box.appendChild(tg);
      }
      var users = p.usage.users || 1, extraUsers = Math.max(0, users - pr.includedUsers);
      var pro = billing === "annual" ? pr.annual : pr.monthly, launchOk = L.active && billing === "monthly" && L.launchPriceLeft > 0 && !(sub && sub.plan === "premium");
      var prem = (billing === "annual" ? pr.premiumAnnual : pr.premiumMonthly) + extraUsers * (billing === "annual" ? pr.seatAnnual : pr.seatMonthly);
      var per = "/ " + trx(billing === "annual" ? "year" : "month");
      function card(name, price, perTxt, items, actions, cls) {
        return el("section", { className: "card plan-card" + (cls ? " " + cls : "") }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: name }), el("p", { className: "plan-price" }, [el("strong", { text: price }), perTxt ? el("span", { className: "small muted", text: " " + perTxt }) : null]), el("ul", { className: "check-list small" }, items.map(function(x) {
          return el("li", { text: x });
        })), el("div", { className: "plan-actions" }, actions)]);
      }
      function button(text, cls, fn) {
        var b = el("button", { type: "button", className: cls, text });
        b.addEventListener("click", function() {
          b.disabled = true;
          Promise.resolve(fn()).then(function() {
            b.disabled = false;
          });
        });
        return b;
      }
      var owner = !window.PVMe || !PVMe.teamRole || PVMe.teamRole === "owner";
      function actionsFor(plan) {
        var name = plan === "premium" ? "Premium" : "Pro", out = [], mine = sub && sub.plan === plan, trial = plan === "premium" ? p.premiumTrial : p.trial;
        if (p.inApp) return [el("p", { className: "small muted", text: "Manage your plan on puenteva.com." })];
        if (L.asleep) return [el("p", { className: "small muted", text: "Every feature is free right now." })];
        if (!owner) return mine ? [el("span", { className: "status-pill status-pill-active", text: "Your plan" })] : [el("p", { className: "small muted", text: "Only the account owner can change the plan." })];
        if (mine) {
          out.push(el("span", { className: "status-pill status-pill-active", text: sub.charged ? "Your plan" : "Reserved" }));
          if (sub.cancelAtPeriodEnd) out.push(button(plan === "premium" ? "Keep Premium" : "Keep Pro", "btn btn-primary btn-sm", function() {
            return act("/api/employer/plan/resume", {}, "Your plan will renew as usual.");
          }));
          else out.push(button(sub.refundable ? "Cancel and get a refund" : "Cancel", "btn-link btn-link-danger", function() {
            var msg = !sub.charged ? trx("Cancel your reserved plan? Nothing has been charged.") : sub.refundable ? trx("Cancel? It's within 7 days of your first payment, so") + " " + money(sub.priceCents) + " " + trx("goes back to your balance and you move to Free now.") : trx("Cancel? It stays on until") + " " + fmtLong(sub.periodEnd) + trx(", then you move to Free. Nothing is deleted.");
            if (!window.confirm(msg)) return;
            return act("/api/employer/plan/cancel", {}, "Done.");
          }));
          if (sub.billing !== billing) out.push(button(billing === "annual" ? "Switch to yearly" : "Switch to monthly", "btn-link", function() {
            return choose(plan);
          }));
          return out;
        }
        if (trial.available && !trial.active) out.push(button(plan === "premium" ? "Try Premium free for 7 days" : "Try Pro free for 7 days", "btn btn-secondary", function() {
          return act("/api/employer/plan/trial", { plan }, plan === "premium" ? "Your 7-day Premium trial has started." : "Your 7-day Pro trial has started.");
        }));
        if (plan === "pro" && users > 1) {
          out.push(el("p", { className: "small muted", text: "Pro is for one user. Remove your team members first." }));
          return out;
        }
        out.push(button(L.active ? plan === "premium" ? "Keep Premium after the free month" : "Keep Pro after the free month" : sub ? plan === "premium" ? "Switch to Premium" : "Switch to Pro" : plan === "premium" ? "Choose Premium" : "Choose Pro", plan === "premium" || !sub ? "btn btn-primary" : "btn btn-secondary", function() {
          return choose(plan);
        }));
        return out;
      }
      function choose(plan) {
        var price = plan === "premium" ? prem : launchOk ? pr.launchMonthly : pro, perTxt = money(price) + " " + per;
        var msg = L.active ? trx("Reserve this plan at") + " " + perTxt + trx("? Nothing is charged during the free month. The first payment is taken from your balance when it ends; cancel any time before that at no cost.") : sub && sub.charged ? trx("Switch plans for") + " " + perTxt + trx("? The unused part of your current plan goes back to your balance, and the new plan is charged now.") : trx("Start this plan for") + " " + perTxt + trx("? It's charged now from your balance and renews automatically. Cancel within 7 days for a refund to your balance.");
        if (!window.confirm(msg)) return;
        return act("/api/employer/plan/subscribe", { billing, plan }, L.active ? "Your plan is reserved." : "Your plan is active.");
      }
      var grid = el("div", { className: "plan-grid" }, [card("Free", "US$0", "", ["1 live job at a time (3 new posts a month)", "Read and reply to every applicant", "Search specialists; open 5 full profiles a day", "3 new chats a month with specialists who didn't apply", "HR Desk with 3 tracked candidates", "Standard offers, 3 screening questions, scheduling, scorecards", "AI helpers 5 times a day", "Try Pro free for 7 days"], [p.plan === "free" ? el("span", { className: "status-pill", text: "Your plan" }) : null]), card("Pro", launchOk ? money(pr.launchMonthly) : money(pro), per, ["Up to 10 live jobs", "Unlimited profiles and new chats", "Unlimited HR Desk candidates", "Reports and automations", "Branded offers: logo, letterhead, signature, your own wording", "Up to 10 screening questions, voice answers, AI drafting and summaries", "Custom stages and stage templates", "Scoring links for other interviewers", "One user"].concat(launchOk ? [trx("Launch price: kept for as long as you stay on Pro") + " (" + L.launchPriceLeft + " " + trx("spots left") + ")"] : []), actionsFor("pro"), "is-pro"), card("Premium", money(prem), per + (extraUsers ? " · " + users + " " + trx("users") : " · " + trx("3 users included")), ["Everything in Pro", "Team access: 3 users included, US$10 a month for each extra user (up to 10)", "Roles: Owner, Admin, Hiring manager, Interviewer, and an activity log", "Unlimited live jobs", "2 Featured jobs a month at the top of the job board", "Shortlists and saved searches in Find specialists", "Alerts when a new specialist matches your job", "Up to 3 extra company brands for offers", "Message many applicants at once", "Export all your data", "Support reply within 24 hours"], actionsFor("premium"), "is-premium")]);
      box.appendChild(grid);
      box.appendChild(el("ul", { className: "small muted plan-notes" }, ["Plans are paid from your Puente VA balance. Add funds with PayPal or a card from your dashboard.", "Premium: adding a user beyond the 3 included charges the rest of the current period from your balance; the next renewal counts everyone on the team.", "Cancel any time. Cancel within 7 days of your first payment and it goes back to your balance.", "When a plan ends, nothing is deleted: extra job posts pause and come back when you upgrade.", "Replying to applicants is always free. Sponsored jobs are separate and paid per click."].map(function(x) {
        return el("li", { text: x });
      })));
      box.appendChild(el("p", { className: "small" }, [el("a", { href: "dashboard.html#balance", text: "Your balance:" }), " " + money(p.balanceCents)]));
    }
  }
  function initTeam() {
    wireLogout();
    var box = $("[data-iv]");
    requireRole(["employer"], "team.html").then(load).catch(function() {
    });
    function load() {
      return api("/api/employer/team").then(function(t) {
        $("[data-iv-loading]").hidden = true;
        draw(t);
      }, function(err) {
        $("[data-iv-loading]").hidden = true;
        box.innerHTML = "";
        box.appendChild(el("p", { className: "empty-state", text: err.message }));
      });
    }
    function call(path, method, body, done) {
      return api(path, { method, body: body || {} }).then(function(t) {
        if (done) toast(done, "ok");
        if (t && t.people) draw(t);
        return t;
      }, function(err) {
        toast(err.message, "error");
        throw err;
      });
    }
    function ownersCard(t) {
      var owners = t.owners || [], max = t.maxOwners || 3, sec = el("section", { className: "card iv-card cho-card", id: "owners" });
      sec.appendChild(el("h2", { className: "iv-h2", style: "margin-top:0", text: "Owners" }));
      sec.appendChild(el("ul", { className: "cho-owners" }, owners.map(function(o) {
        return el("li", {}, [el("strong", { "data-no-translate": "", text: o.name || o.email }), o.memberId === t.me.memberId ? el("span", { className: "cho-you", text: "You" }) : null, el("br"), el("span", { className: "small muted", "data-no-translate": "", text: o.email })]);
      })));
      if (owners.length <= 1) sec.appendChild(el("p", { className: "cho-note", text: "You're the only owner. Add a second owner so the company is never left without one." }));
      var claimsBox = el("div", { "data-cho-claims": "" });
      sec.appendChild(claimsBox);
      if (t.canHandOver) {
        loadClaims(claimsBox);
        var email = el("input", { type: "email", autocomplete: "off", placeholder: "name@company.com", "aria-label": trx("Email") });
        var name = el("input", { type: "text", maxlength: "80", placeholder: trx("Their name"), "aria-label": trx("Their name") });
        var add = el("button", { type: "button", className: "btn btn-secondary", text: "Add an owner", disabled: owners.length >= max ? "disabled" : null });
        add.addEventListener("click", function() {
          add.disabled = true;
          api("/api/employer/team/invites", { method: "POST", body: { email: email.value, name: name.value, role: "owner", lang: window.PVLang && PVLang.lang === "es" ? "es" : "en" } }).then(function(r) {
            draw(r);
            var o = box.querySelector("[data-cho-out]");
            if (o) {
              o.textContent = "";
              o.appendChild(el("span", { text: trx(r.emailSent ? "Invitation sent. You can also share this link:" : "We couldn't send the email. Share this link with them:") + " " }));
              o.appendChild(el("code", { "data-no-translate": "", text: r.link }));
            }
          }, function(err) {
            add.disabled = false;
            toast(err.message, "error");
          });
        });
        var hand = el("button", { type: "button", className: "btn btn-secondary", text: "Hand over and step down" });
        hand.addEventListener("click", function() {
          handOver(t);
        });
        sec.appendChild(el("div", { className: "cho-add" }, [email, name, add]));
        sec.appendChild(el("p", { className: "small muted", text: owners.length >= max ? "Up to 3 owners." : "Owners can do everything, including billing. Adding owners is free on every plan. Up to 3 owners." }));
        sec.appendChild(el("p", { className: "small", "data-cho-out": "" }));
        sec.appendChild(el("div", { className: "plan-actions" }, [hand]));
      }
      return sec;
    }
    function loadClaims(boxEl) {
      api("/api/employer/company-claims").then(function(r) {
        boxEl.innerHTML = "";
        (r.claims || []).forEach(function(c) {
          var yes = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "Approve" });
          var no = el("button", { type: "button", className: "btn btn-primary btn-sm", text: "Decline" });
          function answer(kind, btn) {
            btn.disabled = true;
            api("/api/employer/company-claims/" + encodeURIComponent(c.id) + "/" + kind, { method: "POST", body: {} }).then(function() {
              toast(kind === "decline" ? "Request declined." : "Thanks. Puente VA will finish the handover.", "ok");
              loadClaims(boxEl);
            }, function(err) {
              btn.disabled = false;
              toast(err.message, "error");
            });
          }
          yes.addEventListener("click", function() {
            if (window.confirm(trx("Agree to this person taking over the company? Puente VA still checks before approving."))) answer("approve", yes);
          });
          no.addEventListener("click", function() {
            answer("decline", no);
          });
          boxEl.appendChild(el("div", { className: "cho-claim", role: "alert" }, [el("strong", { text: trx("Takeover request") + ": " }), el("span", { "data-no-translate": "", text: (c.requester.name || c.requester.email) + " (" + c.requester.email + ")" }), el("p", { className: "small", "data-no-translate": "", text: "“" + c.reason + "”" }), el("p", { className: "small muted", text: c.ownerApproved ? trx("You agreed. Puente VA will finish the handover.") : trx("If you don't recognise this person, decline before") + " " + fmtDate(c.decideAfter) + "." }), c.ownerApproved ? null : el("div", { className: "plan-actions" }, [no, yes])]));
        });
      }, function() {
      });
    }
    function handOver(t) {
      var others = t.people.filter(function(p) {
        return p.memberId !== t.me.memberId && !p.founder;
      });
      var dialog;
      if (!others.length) {
        toast(trx("Add the person who takes over first: use Add an owner, then come back here."), "error");
        return;
      }
      var who = el("select", { id: "cho-who" }, others.map(function(p) {
        return el("option", { value: p.memberId, "data-no-translate": "", text: (p.name || p.email) + " · " + trx(p.roleName) });
      }));
      var choices = [["owner", "Stay on as an owner too"], ["admin", "Step down to Admin"], ["leave", "Leave the company"]].filter(function(c) {
        return c[0] !== "admin" || t.teamIncluded;
      });
      var stay = el("fieldset", { className: "report-reasons" }, [el("legend", { text: "And you?" })].concat(choices.map(function(c, i) {
        return el("label", { className: "choice" }, [el("input", { type: "radio", name: "cho-me", value: c[0], checked: i === choices.length - 1 ? "checked" : null }), " ", el("span", { text: c[1] })]);
      })));
      var confirmIn = el("input", { type: "text", id: "cho-confirm", autocomplete: "off", "data-no-translate": "" });
      var go = el("button", { type: "submit", className: "btn btn-primary", text: "Hand over" });
      var form = el("form", { novalidate: "novalidate" }, [el("div", { className: "field" }, [el("label", { for: "cho-who", text: "Who takes over?" }), who]), stay, el("div", { className: "field" }, [el("label", { for: "cho-confirm" }, [el("span", { text: trx("Type the company name to confirm:") + " " }), el("strong", { "data-no-translate": "", text: t.company })]), confirmIn]), go]);
      dialog = el("dialog", { className: "upgrade-dialog", "aria-labelledby": "cho-title" }, [el("form", { method: "dialog", className: "upgrade-close-form" }, [el("button", { className: "dialog-close", "aria-label": "Close", text: "×" })]), el("span", { className: "eyebrow", text: "Owners" }), el("h2", { id: "cho-title", text: "Hand over the company" }), el("p", { className: "small muted", text: "They become an owner with full access, including billing. Jobs, applicants, messages and the balance stay with the company." }), form]);
      document.body.appendChild(dialog);
      form.addEventListener("submit", function(e) {
        e.preventDefault();
        var me = form.querySelector("input[name=cho-me]:checked");
        go.disabled = true;
        api("/api/employer/team/transfer", { method: "POST", body: { memberId: who.value, me: me ? me.value : "leave", confirm: confirmIn.value } }).then(function(r) {
          dialog.close();
          if (r && r.signedOut) {
            var top = window.top || window;
            top.location.href = "login.html";
            return;
          }
          toast("Handed over.", "ok");
          load();
        }, function(err) {
          go.disabled = false;
          toast(err.message, "error");
        });
      });
      dialog.addEventListener("close", function() {
        dialog.remove();
      });
      dialog.showModal();
    }
    function draw(t) {
      box.innerHTML = "";
      var myRole = t.me.role, manage = myRole === "owner" || myRole === "admin";
      box.appendChild(el("h1", { className: "app-title", text: "Team" }));
      box.appendChild(el("p", { className: "muted" }, [el("span", { "data-no-translate": "", text: t.company }), " · " + t.users + " / " + t.maxUsers + " " + trx("users")]));
      if (!t.teamIncluded) {
        box.appendChild(el("section", { className: "card plan-now" }, [el("p", {}, [el("strong", { text: "Team access is included in Premium." }), " " + trx("Invite colleagues with their own sign-in, give each a role, and see who did what. 3 users are included; each extra user is US$10 a month.")]), el("div", { className: "plan-actions" }, [el("button", { type: "button", className: "btn btn-primary", text: "See Premium", onclick: null })])]));
        box.querySelector(".plan-now button").addEventListener("click", function() {
          if (window.PVPlanPrompt) window.PVPlanPrompt({ needs: "premium", message: trx("Team access is included in Premium: 3 users, more for US$10 a month each.") });
        });
      }
      box.appendChild(ownersCard(t));
      var rows = t.people.map(function(m) {
        var roleCell = el("span", { text: trx(m.roleName) });
        if (manage && m.role !== "owner" && !(myRole === "admin" && m.role === "admin")) {
          roleCell = el("select", { "aria-label": trx("Role") }, [["admin", "Admin"], ["manager", "Hiring manager"], ["interviewer", "Interviewer"]].filter(function(o) {
            return myRole === "owner" || o[0] !== "admin";
          }).map(function(o) {
            return el("option", { value: o[0], selected: o[0] === m.role ? "selected" : null, text: trx(o[1]) });
          }));
          roleCell.addEventListener("change", function() {
            call("/api/employer/team/members/" + encodeURIComponent(m.memberId), "PATCH", { role: roleCell.value }, "Role changed.");
          });
        }
        var remove = manage && m.role !== "owner" && !(myRole === "admin" && m.role === "admin") ? el("button", { type: "button", className: "btn-link btn-link-danger", text: "Remove" }) : null;
        if (remove) remove.addEventListener("click", function() {
          if (!window.confirm(trx("Remove this person from the team? They're signed out now; what they wrote stays with the company."))) return;
          call("/api/employer/team/members/" + encodeURIComponent(m.memberId), "DELETE", null, "Removed.");
        });
        var mk = t.canHandOver && m.role !== "owner" && (t.owners || []).length < (t.maxOwners || 3) ? el("button", { type: "button", className: "btn-link", text: "Make owner" }) : null;
        if (mk) mk.addEventListener("click", function() {
          if (!window.confirm(trx("Make this person an owner? Owners can do everything, including billing and handing the company over."))) return;
          call("/api/employer/team/members/" + encodeURIComponent(m.memberId), "PATCH", { role: "owner" }, "They're now an owner.");
        });
        return el("tr", {}, [el("td", {}, [el("strong", { "data-no-translate": "", text: m.name || m.email }), el("br"), el("span", { className: "small muted", "data-no-translate": "", text: m.email })]), el("td", {}, [roleCell]), el("td", { className: "cho-actions" }, [mk, remove])]);
      });
      box.appendChild(el("section", { className: "card iv-card" }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: "People" }), el("div", { className: "table-scroll" }, [el("table", { className: "admin-table team-table" }, [el("thead", {}, [el("tr", {}, ["Person", "Role", ""].map(function(x) {
        return el("th", { scope: "col", text: x });
      }))]), el("tbody", {}, rows)])]), el("ul", { className: "small muted plan-notes" }, ["Owner: everything, including the balance, plan and sponsored jobs.", "Admin: everything except billing.", "Hiring manager: job posts, applicants, messages, the HR Desk, offers and interviews.", "Interviewer: sees the HR Desk and scores candidates."].map(function(x) {
        return el("li", { text: x });
      }))]));
      if (manage && t.teamIncluded && t.users < t.maxUsers) {
        var email = el("input", { type: "email", autocomplete: "off", placeholder: "name@company.com", "aria-label": trx("Email") });
        var name = el("input", { type: "text", maxlength: "80", placeholder: trx("Their name"), "aria-label": trx("Their name") });
        var role = el("select", { "aria-label": trx("Role") }, [["manager", "Hiring manager"], ["interviewer", "Interviewer"]].concat(myRole === "owner" ? [["admin", "Admin"]] : []).map(function(o) {
          return el("option", { value: o[0], text: trx(o[1]) });
        }));
        var out = el("p", { className: "small", "aria-live": "polite" });
        var send = el("button", { type: "button", className: "btn btn-primary", text: "Send invitation" });
        send.addEventListener("click", function() {
          send.disabled = true;
          api("/api/employer/team/invites", { method: "POST", body: { email: email.value, name: name.value, role: role.value, lang: window.PVLang && PVLang.lang === "es" ? "es" : "en" } }).then(function(r) {
            draw(r);
            var o = box.querySelector("[data-invite-out]");
            if (o) {
              o.textContent = "";
              o.appendChild(el("span", { text: trx(r.emailSent ? "Invitation sent. You can also share this link:" : "We couldn't send the email. Share this link with them:") + " " }));
              o.appendChild(el("code", { "data-no-translate": "", text: r.link }));
            }
          }, function(err) {
            send.disabled = false;
            toast(err.message, "error");
          });
        });
        var extra = t.users >= t.includedUsers ? trx("Adding this person adds") + " " + money(t.seatMonthlyCents) + " " + trx("a month (or") + " " + money(t.seatAnnualCents) + " " + trx("a year); the rest of this period is charged from your balance when they join.") : trx("Included in your plan.");
        box.appendChild(el("section", { className: "card iv-card" }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: "Invite someone" }), el("div", { className: "team-invite" }, [email, name, role, send]), el("p", { className: "small muted", text: extra + " " + trx("They sign in with their own email and password. The link works for 7 days.") }), el("p", { className: "small", "data-invite-out": "" })]));
      }
      if (t.invites.length) box.appendChild(el("section", { className: "card iv-card" }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: "Waiting to join" }), el("ul", { className: "plan-usage-list" }, t.invites.map(function(i) {
        var c = manage ? el("button", { type: "button", className: "btn-link btn-link-danger", text: "Cancel" }) : null;
        if (c) c.addEventListener("click", function() {
          call("/api/employer/team/invites/" + i.id, "DELETE", null, "Invitation cancelled.");
        });
        return el("li", {}, [el("strong", { "data-no-translate": "", text: i.email }), " · " + trx(i.roleName) + " · " + trx("expires") + " " + fmtDate(i.expires_at) + " ", c]);
      }))]));
      box.appendChild(el("section", { className: "card iv-card" }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: "Activity" }), t.activity.length ? el("ul", { className: "team-activity" }, t.activity.map(function(a) {
        return el("li", {}, [el("strong", { "data-no-translate": "", text: a.who || "—" }), " ", el("span", { text: trx(a.what) }), " ", el("time", { className: "small muted", text: fmtDate(a.at) + " " + new Date(a.at).toLocaleTimeString(void 0, { hour: "numeric", minute: "2-digit" }) })]);
      })) : el("p", { className: "small muted", text: "Changes your team makes show here." })]));
      var tail = [];
      if (manage) tail.push(el("a", { className: "btn btn-secondary btn-sm", href: "/api/employer/export", download: "", text: "Download all company data" }));
      if (myRole !== "owner" || (t.owners || []).length > 1 && !(t.owners || []).some(function(o) {
        return o.founder && o.memberId === t.me.memberId;
      })) {
        var leave = el("button", { type: "button", className: "btn-link btn-link-danger", text: "Leave this team" });
        leave.addEventListener("click", function() {
          if (!window.confirm(trx("Leave this team? You'll lose access to the company account."))) return;
          api("/api/employer/team/leave", { method: "POST", body: {} }).then(function() {
            var top = window.top || window;
            top.location.href = "register.html";
          }, function(err) {
            toast(err.message, "error");
          });
        });
        tail.push(leave);
      }
      if (tail.length) box.appendChild(el("div", { className: "plan-actions", style: "margin-top:12px" }, tail));
    }
  }
  function initCompanyClaim() {
    wireLogout();
    var box = $("[data-iv]");
    api("/api/me").then(function(me) {
      $("[data-iv-loading]").hidden = true;
      if (me.user.role !== "employer") {
        location.replace(homeFor(me.user));
        return;
      }
      if (me.employer) {
        location.replace("dashboard.html");
        return;
      }
      draw(me.user);
    }, function(err) {
      if (err.status === 401) {
        location.replace("register.html?next=company-claim.html");
        return;
      }
      $("[data-iv-loading]").textContent = err.message;
    });
    function draw(user) {
      box.innerHTML = "";
      var chosen = null, timer = null;
      var q = el("input", { type: "search", id: "cho-q", autocomplete: "off", placeholder: trx("Company name"), "aria-describedby": "cho-q-hint" });
      var results = el("ul", { className: "cho-results", "aria-live": "polite" });
      var reason = el("textarea", { id: "cho-reason", rows: "4", maxlength: "1000" });
      var send = el("button", { type: "button", className: "btn btn-primary", text: "Send request", disabled: "disabled" });
      var picked = el("p", { className: "cho-picked", hidden: "hidden" });
      function pick(c) {
        chosen = c;
        send.disabled = false;
        picked.hidden = false;
        picked.innerHTML = "";
        picked.appendChild(el("span", { text: trx("Company:") + " " }));
        picked.appendChild(el("strong", { "data-no-translate": "", text: c.name }));
        Array.prototype.forEach.call(results.querySelectorAll("button"), function(b) {
          b.setAttribute("aria-pressed", String(b._id === c.id));
        });
      }
      q.addEventListener("input", function() {
        clearTimeout(timer);
        timer = setTimeout(function() {
          var v = q.value.trim();
          if (v.length < 3) {
            results.innerHTML = "";
            return;
          }
          api("/api/company-claims/search?q=" + encodeURIComponent(v)).then(function(r) {
            results.innerHTML = "";
            if (!r.companies.length) {
              results.appendChild(el("li", { className: "small muted", text: "No company found with that name." }));
              return;
            }
            r.companies.forEach(function(c) {
              var logo = el("span", { className: "result-logo", "aria-hidden": "true" });
              if (c.logo) logo.appendChild(el("img", { src: c.logo, alt: "" }));
              else logo.appendChild(el("span", { "data-no-translate": "", text: window.PVLogo ? PVLogo.initials(c.name) : c.name.charAt(0) }));
              var b = el("button", { type: "button", className: "cho-result", "aria-pressed": "false" }, [logo, el("span", {}, [el("strong", { "data-no-translate": "", text: c.name }), el("br"), el("span", { className: "small muted", "data-no-translate": "", text: c.location })])]);
              b._id = c.id;
              b.addEventListener("click", function() {
                pick(c);
              });
              results.appendChild(el("li", {}, [b]));
            });
          }).catch(function(e) {
            toast(e.message, "error");
          });
        }, 300);
      });
      send.addEventListener("click", function() {
        if (!chosen) return;
        send.disabled = true;
        api("/api/company-claims", { method: "POST", body: { companyId: chosen.id, reason: reason.value } }).then(function() {
          toast("Request sent. We'll email you.", "ok");
          draw(user);
        }, function(e) {
          send.disabled = false;
          toast(e.message, "error");
        });
      });
      box.appendChild(el("h1", { className: "app-title", text: "Take over a company account" }));
      box.appendChild(el("p", { className: "muted", text: "For when the person who managed your company's Puente VA account has left and can't hand it over." }));
      box.appendChild(el("section", { className: "card iv-card" }, [el("div", { className: "field" }, [el("label", { for: "cho-q", text: "1. Find your company" }), q, el("p", { className: "hint", id: "cho-q-hint", text: "Type at least 3 letters." })]), results, picked, el("div", { className: "field" }, [el("label", { for: "cho-reason", text: "2. Who are you at the company, and what happened?" }), reason]), el("p", { className: "small muted", text: "We email the company's current owners. If no one answers within 7 days, the Puente VA team checks a business document from you by email and decides. Using your work email (at the company's own domain) helps." }), el("div", { className: "plan-actions" }, [send])]));
      var mine = el("section", { className: "card iv-card" }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: "Your requests" })]);
      box.appendChild(mine);
      api("/api/company-claims/mine").then(function(r) {
        if (!r.claims.length) {
          mine.appendChild(el("p", { className: "small muted", text: "None yet." }));
          return;
        }
        mine.appendChild(el("ul", { className: "plan-usage-list" }, r.claims.map(function(c) {
          var label = { pending: "Waiting", approved: "Approved", declined: "Not approved", cancelled: "Cancelled" }[c.status];
          var cancel = c.status === "pending" ? el("button", { type: "button", className: "btn-link btn-link-danger", text: "Cancel" }) : null;
          if (cancel) cancel.addEventListener("click", function() {
            api("/api/company-claims/" + c.id, { method: "DELETE" }).then(function() {
              draw(user);
            }, function(e) {
              toast(e.message, "error");
            });
          });
          var go = c.status === "approved" ? el("a", { href: "dashboard.html", text: "Open the dashboard" }) : null;
          return el("li", {}, [el("strong", { "data-no-translate": "", text: c.company }), " · ", el("span", { text: trx(label) }), " · " + fmtDate(c.createdAt) + " ", cancel, go]);
        })));
      });
    }
  }
  function initTeamJoin() {
    var box = $("[data-iv]"), t = query("t") || "";
    var logoutBtn = $("[data-logout]");
    if (logoutBtn) logoutBtn.hidden = true;
    var next = "team-join.html?t=" + encodeURIComponent(t);
    api("/api/team/invite/" + encodeURIComponent(t)).then(function(inv) {
      $("[data-iv-loading]").hidden = true;
      box.innerHTML = "";
      box.appendChild(el("h1", { className: "app-title" }, [el("span", { text: trx("Join the team at") + " " }), el("span", { "data-no-translate": "", text: inv.company || "" }), el("span", { text: " " + trx("on Puente VA") })]));
      var card = el("section", { className: "card iv-card" });
      box.appendChild(card);
      card.appendChild(el("p", {}, [el("span", { text: trx("You're invited as") + " " }), el("strong", { text: trx(inv.roleName) }), el("span", { text: ". " + trx("The invitation is for") + " " }), el("strong", { "data-no-translate": "", text: inv.email }), "."]));
      if (inv.accepted) {
        card.appendChild(el("p", { className: "tk-tip", text: "This invitation was already used." }));
        card.appendChild(el("a", { className: "btn btn-primary", href: "dashboard.html", text: "Go to the dashboard" }));
        return;
      }
      if (inv.expired) {
        card.appendChild(el("p", { className: "tk-tip", text: "This invitation has expired. Ask for a new one." }));
        return;
      }
      if (!inv.signedInAs) {
        card.appendChild(el("p", { text: "Create your own sign-in with that email, or log in if you already have one." }));
        card.appendChild(el("div", { className: "iv-actions" }, [el("a", { className: "btn btn-primary", href: "signup.html?as=employer&next=" + encodeURIComponent(next), text: "Create my sign-in" }), el("a", { className: "btn btn-secondary", href: "login.html?next=" + encodeURIComponent(next), text: "Log in" })]));
        return;
      }
      if (String(inv.signedInAs).toLowerCase() !== String(inv.email).toLowerCase()) {
        card.appendChild(el("p", { className: "tk-tip" }, [el("span", { text: trx("You're signed in as") + " " }), el("strong", { "data-no-translate": "", text: inv.signedInAs }), el("span", { text: ". " + trx("Log out, then sign in with the invited email.") })]));
        var lo = el("button", { type: "button", className: "btn btn-secondary", text: "Log out" });
        lo.addEventListener("click", function() {
          api("/api/auth/logout", { method: "POST", body: {} }).finally(function() {
            location.href = "login.html?next=" + encodeURIComponent(next);
          });
        });
        card.appendChild(lo);
        return;
      }
      var join = el("button", { type: "button", className: "btn btn-primary", text: "Join the team" });
      join.addEventListener("click", function() {
        join.disabled = true;
        api("/api/team/invite/" + encodeURIComponent(t) + "/accept", { method: "POST", body: {} }).then(function() {
          toast("Welcome to the team!", "ok");
          setTimeout(function() {
            location.href = "dashboard.html";
          }, 700);
        }, function(err) {
          join.disabled = false;
          toast(err.message, "error");
        });
      });
      card.appendChild(el("div", { className: "iv-actions" }, [join]));
    }, function(err) {
      $("[data-iv-loading]").hidden = true;
      box.appendChild(el("p", { className: "empty-state", text: err.message }));
    });
  }
  var OFFER_DEFAULTS = { intro: "We're happy to offer you this role as an independent contractor. Here are the terms:", terms: ["You work as an independent contractor, not an employee, and handle your own taxes in your country.", "You use your own equipment and internet, and organize your own work within the agreed schedule.", "You keep the client's business information confidential, during and after the work.", "Work you create for the client belongs to the client once paid for."], closing: "We look forward to working with you." };
  function offerLetter(o) {
    var t = o.terms || {}, br = o.brand || {}, color = /^#[0-9a-f]{6}$/i.test(br.color || "") ? br.color : "";
    var mine = function(txt) {
      return { "data-no-translate": "", text: txt };
    };
    var card = el("section", { className: "card iv-card offer-letter" });
    if (color) card.style.setProperty("--offer-accent", color);
    var company = br.company || t.company || o.company || "";
    card.appendChild(el("header", { className: "offer-head" }, [br.logo ? el("img", { className: "offer-logo", src: br.logo, alt: company ? company + " logo" : "Logo" }) : null, el("div", { className: "offer-org" }, [company ? el("strong", mine(company)) : null, br.address ? el("span", mine(br.address)) : null, br.website ? el("span", mine(br.website)) : null]), el("div", { className: "offer-meta" }, [el("strong", { text: "Job offer" }), el("span", { text: fmtLong(o.createdAt || (/* @__PURE__ */ new Date()).toISOString()) })])]));
    card.appendChild(el("p", {}, [el("span", { text: trx("Hello") + (o.workerName ? " " + String(o.workerName).split(" ")[0] : "") + "," })]));
    card.appendChild(el("p", br.intro ? mine(br.intro) : { text: OFFER_DEFAULTS.intro }));
    var rows = [["Role", t.role], ["Rate", t.rate], ["Hours per week", t.hours], ["Working schedule", t.schedule], ["Start date", t.start ? fmtLong(t.start) : ""], ["Payment", t.pay ? "PayPal · " + t.pay : "PayPal"], ["Trial period", t.trial], ["Notice to end", t.notice], ["Client contact", t.contact]];
    card.appendChild(el("dl", { className: "offer-terms" }, rows.filter(function(r) {
      return r[1];
    }).reduce(function(a, r) {
      return a.concat([el("dt", { text: r[0] }), el("dd", mine(r[1]))]);
    }, [])));
    if (t.scope) {
      card.appendChild(el("h2", { className: "iv-h2", text: "Scope of work" }));
      card.appendChild(el("ul", { "data-no-translate": "" }, String(t.scope).split("\n").map(function(x) {
        return x.replace(/^[-•]\s*/, "").trim();
      }).filter(Boolean).map(function(x) {
        return el("li", { text: x });
      })));
    }
    card.appendChild(el("h2", { className: "iv-h2", text: "Terms" }));
    card.appendChild(el("ul", { className: "small" }, (br.terms && br.terms.length ? br.terms.map(function(x) {
      return el("li", mine(x));
    }) : OFFER_DEFAULTS.terms.map(function(x) {
      return el("li", { text: x });
    })).concat(t.extra ? [el("li", mine(t.extra))] : [])));
    if (t.note) card.appendChild(el("p", { className: "small", "data-no-translate": "", text: t.note }));
    card.appendChild(el("p", br.closing ? mine(br.closing) : { text: OFFER_DEFAULTS.closing }));
    var sig = br.signature ? el("img", { className: "offer-sig-img", src: br.signature, alt: "Signature" }) : el("span", { className: "offer-sig-typed", "data-no-translate": "", text: br.signatureText || br.signerName || "" });
    var accepted = o.status === "accepted";
    card.appendChild(el("div", { className: "offer-sign" }, [el("div", { className: "offer-sign-col" }, [el("span", { className: "tk-label", text: trx("For") + " " + (company || trx("the client")) }), el("div", { className: "offer-sig-line" }, [sig]), el("strong", mine(br.signerName || t.contact || "")), br.signerTitle ? el("span", mine(br.signerTitle)) : null, el("span", { className: "small muted", text: fmtLong(o.createdAt || (/* @__PURE__ */ new Date()).toISOString()) })]), el("div", { className: "offer-sign-col" + (accepted ? " is-signed" : "") }, [el("span", { className: "tk-label", text: "Accepted by" }), el("div", { className: "offer-sig-line" }, [accepted ? el("span", { className: "offer-sig-typed", "data-no-translate": "", text: o.acceptName || "" }) : el("span", { className: "small muted", text: "Waiting for their answer" })]), el("strong", mine(accepted ? o.acceptName || "" : o.workerName || "")), accepted ? el("span", { className: "small muted", text: fmtLong(o.respondedAt) }) : null])]));
    card.appendChild(el("p", { className: "small muted", text: "This offer is a summary of the terms. Either side can ask for a full written contractor agreement before starting." }));
    return card;
  }
  window.PVOfferLetter = offerLetter;
  window.PVOfferDefaults = OFFER_DEFAULTS;
  function initOffer() {
    wireLogout();
    var id = query("o"), box = $("[data-iv]");
    requireRole(["employer", "worker"], "offer.html?o=" + encodeURIComponent(id || "")).then(function(me) {
      hrPageNav(me);
      load();
      function load() {
        api("/api/offers/" + encodeURIComponent(id)).then(function(res) {
          $("[data-iv-loading]").hidden = true;
          draw(res.offer, res.latestId);
        }, function(err) {
          $("[data-iv-loading]").hidden = true;
          box.innerHTML = "";
          box.appendChild(el("p", { className: "empty-state", text: err.message }));
        });
      }
      function draw(o, latestId) {
        box.innerHTML = "";
        var t = o.terms || {}, worker = o.role === "worker";
        var LABEL = { sent: worker ? "Waiting for your answer" : "Sent", accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn", expired: "Expired", replaced: "Replaced by a newer version" };
        box.appendChild(el("h1", { className: "app-title", text: "Job offer" }));
        box.appendChild(el("p", { className: "muted" }, [el("span", { "data-no-translate": "", text: [o.brand && o.brand.company || t.company || o.company, t.role].filter(Boolean).join(" · ") }), o.version > 1 ? " · " + trx("version") + " " + o.version : ""]));
        if (latestId && latestId !== o.id) box.appendChild(el("p", { className: "tk-tip" }, [trx("There's a newer version of this offer."), " ", el("a", { href: "offer.html?o=" + latestId, text: trx("Open the latest offer") })]));
        var card = offerLetter(o);
        box.appendChild(card);
        card.insertBefore(el("p", { className: "iv-status no-print iv-" + (o.status === "accepted" ? "confirmed" : o.status === "sent" ? "sent" : "cancelled"), text: LABEL[o.status] || o.status }), card.firstChild);
        if (o.status === "sent") card.insertBefore(el("p", { className: "small no-print", text: trx("Please respond by") + " " + fmtLong(o.expiresAt) + "." }), card.children[1]);
        if (o.status === "declined" && o.declineReason) card.appendChild(el("p", { className: "small" }, [el("strong", { text: trx("Reason") + ": " }), el("span", { "data-no-translate": "", text: o.declineReason })]));
        var actions = el("div", { className: "iv-actions no-print" });
        actions.appendChild(el("button", { type: "button", className: "btn btn-secondary", text: "Print or save as PDF", onclick: function() {
          window.print();
        } }));
        actions.appendChild(el("a", { className: "btn-link", href: "messages.html?c=" + encodeURIComponent(o.conversationId), text: worker ? "Ask a question" : "Open the conversation" }));
        box.appendChild(actions);
        if (worker && o.status === "sent") {
          var name = el("input", { type: "text", autocomplete: "name", "aria-label": "Type your full name", placeholder: "Type your full name" });
          var agree = el("input", { type: "checkbox" });
          var accept = el("button", { type: "button", className: "btn btn-primary", text: "Accept the offer" });
          accept.addEventListener("click", function() {
            accept.disabled = true;
            api("/api/offers/" + encodeURIComponent(o.id) + "/accept", { method: "POST", body: { name: name.value, agree: agree.checked } }).then(function(r) {
              toast("Congratulations! You accepted the offer. We told them.", "ok");
              draw(r.offer, r.offer.id);
            }, function(err) {
              accept.disabled = false;
              toast(err.message, "error");
            });
          });
          var reason = el("textarea", { rows: 3, "aria-label": "Reason (optional)", placeholder: "Reason (optional): for example, I accepted another role" });
          var decline = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: "Decline the offer" });
          decline.addEventListener("click", function() {
            if (!window.confirm(trx("Decline this offer?"))) return;
            decline.disabled = true;
            api("/api/offers/" + encodeURIComponent(o.id) + "/decline", { method: "POST", body: { reason: reason.value } }).then(function(r) {
              toast("You declined the offer. We told them.", "ok");
              draw(r.offer, r.offer.id);
            }, function(err) {
              decline.disabled = false;
              toast(err.message, "error");
            });
          });
          box.appendChild(el("section", { className: "card iv-card no-print" }, [el("h2", { className: "iv-h2", style: "margin-top:0", text: "Your answer" }), el("label", { className: "sc-label" }, [el("span", { className: "tk-label", text: "Full name" }), name]), el("label", { className: "offer-agree" }, [agree, el("span", { text: "I accept this offer and its terms as an independent contractor." })]), el("div", { className: "iv-actions" }, [accept]), el("p", { className: "small muted", text: "Typing your name and accepting records your acceptance with today's date. Both of you can print a copy." }), el("details", { className: "iv-other" }, [el("summary", { text: "Not accepting?" }), reason, decline])]));
        }
        if (!worker) {
          box.appendChild(el("p", { className: "small muted" }, [trx("Sent") + " " + fmtLong(o.createdAt) + (o.viewedAt ? " · " + trx("viewed") + " " + fmtLong(o.viewedAt) : " · " + trx("not opened yet"))]));
          if (o.status === "sent") {
            var w = el("button", { type: "button", className: "btn-link btn-link-danger", text: "Withdraw this offer" });
            w.addEventListener("click", function() {
              if (!window.confirm(trx("Withdraw this offer? We'll tell them in Messages."))) return;
              api("/api/employer/hr/offers/" + encodeURIComponent(o.id) + "/withdraw", { method: "POST", body: {} }).then(function(r) {
                draw(r.offer, r.offer.id);
              }, function(err) {
                toast(err.message, "error");
              });
            });
            box.appendChild(w);
          }
        }
      }
    }).catch(function() {
    });
  }
  function initScreening() {
    wireLogout();
    var id = query("a"), box = $("[data-iv]");
    requireRole(["employer", "worker"], "screening.html?a=" + encodeURIComponent(id || "")).then(function(me) {
      hrPageNav(me);
      api("/api/screening/" + encodeURIComponent(id)).then(function(d) {
        $("[data-iv-loading]").hidden = true;
        draw(d);
      }, function(err) {
        $("[data-iv-loading]").hidden = true;
        box.appendChild(el("p", { className: "empty-state", text: err.message }));
      });
      function draw(d) {
        box.innerHTML = "";
        var worker = d.role === "worker", answers = d.answers || {}, audio = (d.audio || []).slice();
        if (d.logo) box.appendChild(el("img", { className: "sc-logo", src: d.logo, alt: d.company ? d.company + " logo" : "Logo" }));
        box.appendChild(el("h1", { className: "app-title", text: "Screening questions" }));
        box.appendChild(el("p", { className: "muted", "data-no-translate": "", text: [d.job, d.company].filter(Boolean).join(" · ") }));
        if (d.intro) box.appendChild(el("p", { className: "sc-intro", "data-no-translate": "", text: d.intro }));
        if (!d.questions.length) {
          box.appendChild(el("p", { className: "empty-state", text: "There are no screening questions for this job." }));
          return;
        }
        var card = el("section", { className: "card iv-card" });
        box.appendChild(card);
        if (d.submittedAt) card.appendChild(el("p", { className: "iv-status iv-confirmed", text: trx("Sent on") + " " + fmtLong(d.submittedAt) + (worker ? ". " + trx("You can still change your answers.") : "") }));
        else if (worker) card.appendChild(el("p", { className: "small", text: "Answer honestly and in your own words. It takes a few minutes." }));
        d.questions.forEach(function(q, i) {
          var wrap = el("fieldset", { className: "sc-q" }, [el("legend", {}, [el("strong", { text: i + 1 + ". " }), el("span", { "data-no-translate": "", text: q.text }), q.must ? el("span", { className: "sc-req", text: " · " + trx("Required") }) : null])]);
          if (q.type === "choice" || q.type === "yesno") {
            var opts = q.type === "yesno" ? [["yes", "Yes"], ["no", "No"]] : q.options.map(function(x) {
              return [x, x];
            });
            opts.forEach(function(o) {
              var r = el("input", { type: "radio", name: "q-" + q.id, value: o[0], disabled: worker ? null : "disabled" });
              if (answers[q.id] === o[0]) r.checked = true;
              r.addEventListener("change", function() {
                answers[q.id] = o[0];
              });
              wrap.appendChild(el("label", { className: "sc-opt" }, [r, el("span", q.type === "yesno" ? { text: o[1] } : { "data-no-translate": "", text: o[1] })]));
            });
          } else if (q.type === "text") {
            var ta = el("textarea", { rows: 4, "aria-label": q.text, readonly: worker ? null : "readonly" });
            ta.value = answers[q.id] || "";
            ta.addEventListener("input", function() {
              answers[q.id] = ta.value;
            });
            wrap.appendChild(ta);
          } else {
            wrap.appendChild(el("p", { className: "small muted", text: trx(q.lang === "es" ? "Answer out loud in Spanish" : "Answer out loud in English") + " · " + trx("up to") + " " + (q.seconds || 60) + " " + trx("seconds") }));
            wrap.appendChild(voiceBox(q, audio, worker));
          }
          card.appendChild(wrap);
        });
        if (!worker) return;
        card.appendChild(el("p", { className: "small muted", text: "Your answers and recordings go only to this client. Recordings are deleted 90 days after the job closes or you're told it's a no." }));
        var send = el("button", { type: "button", className: "btn btn-primary", text: d.submittedAt ? "Update my answers" : "Send my answers" });
        send.addEventListener("click", function() {
          var missing = d.questions.filter(function(q) {
            return q.must && (q.type === "voice" ? audio.indexOf(q.id) === -1 : !String(answers[q.id] || "").trim());
          });
          if (missing.length) {
            toast(trx("Please answer the required questions") + " (" + missing.length + ").", "error");
            return;
          }
          send.disabled = true;
          api("/api/screening/" + encodeURIComponent(id), { method: "POST", body: { answers, submit: true } }).then(function() {
            toast("Sent. Thank you!", "ok");
            setTimeout(function() {
              location.reload();
            }, 800);
          }, function(err) {
            send.disabled = false;
            toast(err.message, "error");
          });
        });
        card.appendChild(el("div", { className: "iv-actions" }, [send]));
      }
      function voiceBox(q, audio, worker) {
        var wrap = el("div", { className: "sc-voice" }), player = null;
        function showPlayer() {
          if (player) player.remove();
          player = el("audio", { controls: "controls", preload: "none", src: "/api/screening/" + encodeURIComponent(id) + "/audio/" + q.id + "?v=" + Date.now() });
          wrap.insertBefore(player, wrap.firstChild);
        }
        if (audio.indexOf(q.id) !== -1) showPlayer();
        if (!worker) {
          if (audio.indexOf(q.id) === -1) wrap.appendChild(el("p", { className: "small muted", text: "No recording." }));
          return wrap;
        }
        if (!navigator.mediaDevices || !window.MediaRecorder) {
          wrap.appendChild(el("p", { className: "small muted", text: "Recording isn't available in this browser. Try Chrome or Safari on your phone or computer." }));
          return wrap;
        }
        var btn = el("button", { type: "button", className: "btn btn-secondary btn-sm", text: audio.indexOf(q.id) !== -1 ? "Record again" : "● Record" });
        var status = el("span", { className: "small muted", "aria-live": "polite" });
        var rec = null, chunks = [], timer = null, left = 0;
        btn.addEventListener("click", function() {
          if (rec && rec.state === "recording") {
            rec.stop();
            return;
          }
          navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
            chunks = [];
            rec = new MediaRecorder(stream);
            rec.ondataavailable = function(e) {
              if (e.data && e.data.size) chunks.push(e.data);
            };
            rec.onstop = function() {
              clearInterval(timer);
              stream.getTracks().forEach(function(t) {
                t.stop();
              });
              btn.textContent = trx("Record again");
              status.textContent = trx("Saving…");
              var blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" }), fr = new FileReader();
              fr.onload = function() {
                var b64 = String(fr.result).split(",")[1] || "";
                api("/api/screening/" + encodeURIComponent(id) + "/audio/" + q.id, { method: "PUT", body: { mime: blob.type || "audio/webm", audio: b64 } }).then(function() {
                  if (audio.indexOf(q.id) === -1) audio.push(q.id);
                  status.textContent = trx("Saved ✓");
                  showPlayer();
                }, function(err) {
                  status.textContent = err.message;
                });
              };
              fr.readAsDataURL(blob);
            };
            rec.start();
            left = q.seconds || 60;
            btn.textContent = trx("■ Stop");
            status.textContent = left + "s";
            timer = setInterval(function() {
              left--;
              status.textContent = left + "s";
              if (left <= 0) rec.stop();
            }, 1e3);
          }, function() {
            toast("Allow the microphone to record your answer.", "error");
          });
        });
        wrap.appendChild(el("div", { className: "iv-actions" }, [btn, status]));
        return wrap;
      }
    }).catch(function() {
    });
  }
  var page = document.body.getAttribute("data-page");
  if (page === "plans") initPlans();
  if (page === "team") initTeam();
  if (page === "team-join") initTeamJoin();
  if (page === "company-claim") initCompanyClaim();
  if (page === "offer") initOffer();
  if (page === "screening") initScreening();
  if (page === "interview") initInterview();
  if (page === "login") initLoginPage();
  if (page === "dashboard") initDashboard();
  if (page === "talent") initTalent();
  if (page === "profile") initProfile();
  if (page === "register") initRegister();
  if (page === "jobs") initJobs();
  if (page === "applications") initApplications();
  if (page === "messages") initMessages();
  if (page === "toolkit") wireLogout();
  if (["dashboard", "talent", "profile", "jobs", "applications", "toolkit"].indexOf(page) !== -1) setTimeout(refreshUnread, 300);
  (function() {
    var header = document.querySelector(".site-header .header-inner"), nav = header && header.querySelector(".app-nav");
    if (!header || !nav || document.querySelector(".dash-main .tk-side") || document.body.classList.contains("has-tabbar")) return;
    if (!nav.querySelector(".app-nav-link")) return;
    var btn = el("button", { type: "button", className: "pv-navbtn", "aria-label": trx("Menu"), "aria-expanded": "false", "aria-controls": "pv-navlinks", text: "☰" });
    header.appendChild(btn);
    header.classList.add("has-navfold");
    function set(open) {
      document.body.classList.toggle("pv-nav-open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.textContent = open ? "×" : "☰";
    }
    btn.addEventListener("click", function() {
      set(!document.body.classList.contains("pv-nav-open"));
    });
    nav.addEventListener("click", function(e) {
      if (e.target.closest && e.target.closest("a.app-nav-link")) set(false);
    });
    document.addEventListener("keydown", function(e) {
      if (e.key === "Escape") set(false);
    });
    window.addEventListener("resize", function() {
      if (window.innerWidth > 700) set(false);
    });
  })();
})();
