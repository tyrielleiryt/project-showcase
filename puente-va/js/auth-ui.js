(function() {
  "use strict";
  function pvCapture() {
    try {
      var q = new URLSearchParams(location.search), first = sessionStorage.getItem("pv_src");
      if (!first) {
        var v = ["utm_source", "utm_medium", "utm_campaign"].map(function(k) {
          return q.get(k) || "";
        }).filter(Boolean).join("/");
        if (!v && document.referrer) {
          var h2 = new URL(document.referrer).hostname;
          if (h2 && h2 !== location.hostname) v = "ref:" + h2.replace(/^www\./, "");
        }
        if (v) sessionStorage.setItem("pv_src", v.slice(0, 40));
      }
      if (q.get("src")) sessionStorage.setItem("pv_cta", q.get("src").slice(0, 30));
    } catch (e) {
    }
  }
  pvCapture();
  function pvSource() {
    try {
      var a = sessionStorage.getItem("pv_src") || "direct", b = sessionStorage.getItem("pv_cta");
      return b ? a + "|" + b : a;
    } catch (e) {
      return "";
    }
  }
  function srcQ() {
    var s = pvSource();
    return s ? "&src=" + encodeURIComponent(s) : "";
  }
  var mePromise = null;
  function getMe() {
    if (!mePromise) {
      mePromise = fetch("/api/me", { credentials: "same-origin" }).then(function(r) {
        return r.ok ? r.json() : null;
      }).catch(function() {
        return null;
      });
    }
    return mePromise;
  }
  function post(url, body) {
    return fetch(url, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", Accept: "application/json", "X-PV-TZ": (function() {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      } catch (e) {
        return "";
      }
    })() }, body: JSON.stringify(body) }).then(function(res) {
      return res.json().catch(function() {
        return {};
      }).then(function(data) {
        if (!res.ok) {
          var err = new Error(data.message || "Something went wrong. Please try again.");
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }
  function safeNext(next) {
    return /^[a-z-]+\.html(\?[a-z]+=[\w%.+-]+(&[a-z]+=[\w%.+-]+)*)?$/.test(next || "") ? next : null;
  }
  function homeFor(role) {
    return role === "admin" ? "admin.html" : role === "worker" ? "profile.html" : "dashboard.html";
  }
  function h(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      if (k === "text") node.textContent = attrs[k];
      else if (k === "className") node.className = attrs[k];
      else if (k === "html") node.innerHTML = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function(c) {
      if (c) node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }
  var uid = 0;
  function field(label, input, hint) {
    var id = "pva-" + ++uid;
    input.id = id;
    return h("div", { className: "pva-field" }, [h("label", { for: id, text: label }), input, hint ? h("p", { className: "pva-hint", text: hint }) : null]);
  }
  function passwordInput(autocomplete) {
    var input = h("input", { type: "password", name: "password", required: "", autocomplete, maxlength: "128" });
    var toggle = h("button", { type: "button", className: "pva-eye", "aria-label": "Show password", "aria-pressed": "false" });
    toggle.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    toggle.addEventListener("click", function() {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.setAttribute("aria-pressed", String(show));
      toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
    var wrap = h("div", { className: "pva-password" }, [input, toggle]);
    wrap.input = input;
    return wrap;
  }
  var turnstileReady = null;
  function loadTurnstile() {
    if (turnstileReady) return turnstileReady;
    turnstileReady = fetch("/api/auth/config", { credentials: "same-origin" }).then(function(r) {
      return r.json();
    }).then(function(cfg) {
      if (!cfg.turnstileSiteKey) return null;
      return new Promise(function(resolve, reject) {
        if (window.turnstile) return resolve(cfg.turnstileSiteKey);
        window.pvaTurnstileLoaded = function() {
          resolve(cfg.turnstileSiteKey);
        };
        var s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=pvaTurnstileLoaded";
        s.async = true;
        s.onerror = function() {
          reject(new Error("The security check didn't load. Check your connection and reload the page."));
        };
        document.head.appendChild(s);
      });
    });
    return turnstileReady;
  }
  var providersP = null;
  function loadProviders() {
    if (!providersP) providersP = fetch("/api/auth/config", { credentials: "same-origin" }).then(function(r) {
      return r.json();
    }).then(function(j) {
      return j.providers || [];
    }).catch(function() {
      return [];
    });
    return providersP;
  }
  var SOCIAL = { google: { name: "Google", icon: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.5-4.1 7-10.2 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>' }, linkedin: { name: "LinkedIn", icon: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect width="24" height="24" rx="4" fill="#0A66C2"/><path fill="#fff" d="M7.1 9.5H4.6V19h2.5V9.5zM5.9 5.2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM19.4 13.8c0-2.4-1.3-4.5-3.7-4.5-1.1 0-1.9.6-2.3 1.2V9.5H11V19h2.5v-5c0-1.3.6-2.2 1.7-2.2s1.5.9 1.5 2.2V19h2.5l.2-5.2z"/></svg>' }, facebook: { name: "Facebook", icon: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#1877F2"/><path fill="#fff" d="M13.4 19v-6.2h2.1l.3-2.5h-2.4V8.7c0-.7.2-1.2 1.2-1.2h1.3V5.3c-.2 0-1-.1-1.9-.1-1.9 0-3.2 1.2-3.2 3.3v1.8H8.7v2.5h2.1V19h2.6z"/></svg>' } };
  var OAUTH_ERRORS = { registration_required: "Your previous registration was not confirmed. Sign up again to choose your account details.", no_account: "No account found for that sign-in.", denied: "The sign-in was cancelled. You can try again.", state: "That sign-in link expired. Please try again.", weak_password: "Use at least 8 characters for your password.", password_required: "Create a password to finish your account.", no_email: "We couldn't get a verified email from that account. Use another way to sign in.", failed: "We couldn't sign you in that way. Please try again or use your email.", outside_philippines: "Specialist accounts can only be created from the Philippines. If you're there, turn off any VPN and try again.", suspended: "This account has been suspended. Email support@puenteva.com if you think this is a mistake.", use_email_code: "This account signs in with an email code. Use “Forgot your password?” below.", confirm: "Please tick the confirmations first, then try again.", not_available: "That sign-in option isn't available right now." };
  var pendingP = null;
  function loadPending() {
    if (!pendingP) pendingP = /[?&]pending=1/.test(location.search) ? fetch("/api/auth/oauth/pending", { credentials: "same-origin" }).then(function(r) {
      return r.json();
    }).then(function(j) {
      return j && j.pending ? j : null;
    }).catch(function() {
      return null;
    }) : Promise.resolve(null);
    return pendingP;
  }
  function socialBox(ctx, mode, role, flags, orText) {
    var box = h("div", { className: "pva-social", hidden: "" });
    Promise.all([loadProviders(), mode === "signup" ? loadPending() : Promise.resolve(null)]).then(function(res) {
      var list = res[0], pend = res[1];
      if (!list.length) return;
      if (pend && SOCIAL[pend.provider] && mode === "signup") return;
      if (pend && SOCIAL[pend.provider]) {
        var d0 = SOCIAL[pend.provider];
        var fb = h("button", { type: "button", className: "pva-soc pva-soc-" + pend.provider, html: d0.icon + "<span></span>" });
        fb.lastChild.textContent = "Continue as " + pend.email;
        fb.addEventListener("click", function() {
          var extra = flags ? flags(true) : "";
          if (extra === null) return;
          location.href = "/api/auth/oauth/finish?role=" + role + (ctx.next ? "&next=" + encodeURIComponent(ctx.next) : "") + srcQ() + extra;
        });
        box.appendChild(h("p", { className: "pva-note", text: "Your " + d0.name + " sign-in worked, but there's no Puente VA account yet. Tick the confirmations below, then continue to create it." }));
        box.appendChild(fb);
        box.appendChild(h("p", { className: "pva-or", text: orText }));
        box.hidden = false;
        return;
      }
      list.forEach(function(p) {
        var d = SOCIAL[p];
        if (!d) return;
        var b = h("button", { type: "button", className: "pva-soc pva-soc-" + p, html: d.icon + "<span>" + (mode === "signup" ? "Sign up with " : "Continue with ") + d.name + "</span>" });
        b.addEventListener("click", function() {
          var extra = flags ? flags() : "";
          if (extra === null) return;
          location.href = "/api/auth/oauth/" + p + "/start?mode=" + mode + "&role=" + role + (ctx.next ? "&next=" + encodeURIComponent(ctx.next) : "") + srcQ() + extra;
        });
        box.appendChild(b);
      });
      if (!box.children.length) return;
      var via = (/[?&]via=(google|linkedin|facebook)/.exec(location.search) || [])[1];
      if (mode === "signup" && via && list.indexOf(via) >= 0) box.insertBefore(h("p", { className: "pva-note", text: "Tick the confirmations below, then press “Sign up with " + SOCIAL[via].name + "”." }), box.firstChild);
      box.appendChild(h("p", { className: "pva-or", text: orText }));
      box.hidden = false;
    });
    return box;
  }
  function withNext(url, next) {
    return next ? url + (url.indexOf("?") === -1 ? "?" : "&") + "next=" + next : url;
  }
  function loginView(ctx) {
    var email = h("input", { type: "email", name: "email", required: "", autocomplete: "email", inputmode: "email" });
    var pw = passwordInput("current-password");
    var error = h("p", { className: "pva-error", role: "alert", hidden: "" });
    var button = h("button", { type: "submit", className: "btn btn-primary btn-block pva-submit", text: "Log in" });
    var form = h("form", { novalidate: "" }, [field("Email address", email), field("Password", pw), error, button, h("p", { className: "pva-forgot-center" }, [h("a", { href: "login.html?mode=code&reset=1", text: "Forgot your password?" })])]);
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      error.hidden = true;
      if (!email.value.trim() || !pw.input.value) return showError(error, "Enter your email and password.");
      button.disabled = true;
      post("/api/auth/login", { email: email.value.trim(), password: pw.input.value }).then(function(res) {
        location.href = ctx.next || homeFor(res.user.role);
      }).catch(function(err) {
        showError(error, err.message);
        button.disabled = false;
      });
    });
    return { title: "Log in", body: [socialBox(ctx, "login", "employer", null, "or log in with your email"), form], after: h("p", { className: "pva-register-box" }, ["Not yet registered? ", h("a", { href: withNext("signup.html", ctx.next), text: "Create a free account." })]), focus: email };
  }
  function checkbox(name, html) {
    var input = h("input", { type: "checkbox", name, value: "yes" });
    var label = h("label", { className: "pva-check" }, [input, h("span", { html })]);
    label.input = input;
    return label;
  }
  var TERMS_LINKS = 'I agree to the <a href="terms.html" target="_blank" rel="noopener">Terms of Service</a> and <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.';
  function signupView(ctx, role) {
    var specialist = role === "worker";
    var name = specialist ? null : h("input", { type: "text", name: "full_name", required: "", autocomplete: "name", maxlength: "120" });
    var email = h("input", { type: "email", name: "email", required: "", autocomplete: "email", inputmode: "email" });
    var pw = passwordInput("new-password");
    var checks = specialist ? [checkbox("ph_based", "I'm based in the Philippines, and I understand Puente VA is for Philippine-based specialists."), checkbox("individual", "I'm an individual specialist and don't represent an agency or company."), checkbox("one_account", "I don't already have a Puente VA account. I know multiple accounts aren't allowed."), checkbox("terms", TERMS_LINKS)] : [checkbox("terms", "I understand Puente VA is a <strong>subscription platform, not an agency</strong>: I hire, pay and manage anyone I hire directly. " + TERMS_LINKS)];
    var captcha = h("div", { className: "pva-captcha" });
    var error = h("p", { className: "pva-error", role: "alert", hidden: "" });
    var button = h("button", { type: "submit", className: "btn btn-primary btn-block pva-submit", text: "Register" });
    var widget = null;
    loadTurnstile().then(function(siteKey) {
      if (!siteKey || !captcha.isConnected) return;
      widget = window.turnstile.render(captcha, { sitekey: siteKey, theme: "light", action: "signup" });
    }).catch(function(err) {
      showError(error, err.message);
    });
    var founding = specialist ? h("p", { className: "pva-founding" }, [h("strong", { text: "◆ Be a Founding Specialist." }), " The first 100 specialists whose profiles are published after the language assessment get a permanent badge, plus 90 days at the top among equally good matches. ", h("a", { href: "terms.html#t-founding", target: "_blank", rel: "noopener", text: "Details" })]) : null;
    var form = h("form", { novalidate: "" }, [founding, name ? field("Full name", name) : null, field("Email address", email), field("Password", pw, "Must be at least 8 characters.")].concat(checks, [captcha, error, button]));
    var pendingUrl = /[?&]pending=1/.test(location.search);
    if (pendingUrl) form.hidden = true;
    loadPending().then(function(pend) {
      if (!pend || !SOCIAL[pend.provider] || !form.parentNode) {
        form.hidden = false;
        return;
      }
      var d0 = SOCIAL[pend.provider];
      var gpw = passwordInput("new-password");
      var gerr = h("p", { className: "pva-error", role: "alert", hidden: "" });
      var who = h("div", { className: "pva-soc pva-soc-" + pend.provider + " pva-soc-who", html: d0.icon + "<span></span>" });
      who.lastChild.textContent = pend.email;
      var go = h("button", { type: "submit", className: "btn btn-primary btn-block pva-submit", text: "Create my account" });
      var other = h("button", { type: "button", className: "pva-other", text: "Use a different email instead" });
      var again = h("a", { className: "pva-other pva-switch-acct", href: "/api/auth/oauth/" + pend.provider + "/start?mode=signup&role=" + role + (ctx.next ? "&next=" + encodeURIComponent(ctx.next) : "") + srcQ(), text: "Not you? Use a different " + d0.name + " account" });
      var action = "/api/auth/oauth/finish?role=" + role + (ctx.next ? "&next=" + encodeURIComponent(ctx.next) : "") + srcQ();
      var gform = h("form", { method: "post", action, novalidate: "", className: "pva-gform" }, [h("p", { className: "pva-note", text: "Your " + d0.name + " sign-in worked. Finish creating your Puente VA account with this email:" }), who, again, founding, field("Create a password", gpw, "At least 8 characters. You can log in with this email and password, or with " + d0.name + ".")].concat(checks, [gerr, go, other]));
      form.hidden = true;
      form.parentNode.insertBefore(gform, form);
      gform.addEventListener("submit", function(e) {
        if (checks.some(function(c) {
          return !c.input.checked;
        })) {
          e.preventDefault();
          showError(gerr, "Please tick every confirmation, then continue.");
          return;
        }
        var v = gpw.input.value;
        if (v.length < 8) {
          e.preventDefault();
          showError(gerr, v ? "Use at least 8 characters for your password." : "Create a password to finish your account.", gpw.input);
          return;
        }
        if (v.length > 128) {
          e.preventDefault();
          showError(gerr, "That password is too long (128 characters at most).", gpw.input);
          return;
        }
        setTimeout(function() {
          go.disabled = true;
        }, 0);
      });
      other.addEventListener("click", function() {
        gform.hidden = true;
        if (founding) form.insertBefore(founding, form.firstChild);
        checks.forEach(function(c) {
          form.insertBefore(c, captcha);
        });
        form.hidden = false;
        if (name) name.focus();
        else email.focus();
      });
      try {
        gpw.input.focus({ preventScroll: true });
      } catch (x) {
      }
    });
    var draftKey = "pv_draft_signup_" + role;
    try {
      var kept = JSON.parse(localStorage.getItem(draftKey) || "null");
      if (kept && Date.now() - (kept.at || 0) < 30 * 864e5) {
        if (name && kept.full_name && !name.value) name.value = kept.full_name;
        if (kept.email && !email.value) email.value = kept.email;
      }
    } catch (e) {
    }
    form.addEventListener("input", function() {
      try {
        localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), full_name: name ? name.value : "", email: email.value }));
      } catch (e) {
      }
    });
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      error.hidden = true;
      if (name && !name.value.trim()) return showError(error, "Enter your full name.", name);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) return showError(error, "Enter an email address like name@example.com.", email);
      if (pw.input.value.length < 8) return showError(error, "Use at least 8 characters for your password.", pw.input);
      for (var i = 0; i < checks.length; i++) {
        if (!checks[i].input.checked) return showError(error, "Please tick every box to continue.", checks[i].input);
      }
      var token = widget !== null && window.turnstile ? window.turnstile.getResponse(widget) : "";
      if (widget !== null && !token) return showError(error, "Please complete the security check above.");
      var body = { role, email: email.value.trim(), password: pw.input.value, turnstile: token, src: pvSource() };
      if (name) body.full_name = name.value.trim();
      checks.forEach(function(c) {
        body[c.input.name] = "yes";
      });
      button.disabled = true;
      function finishSignup() {
        try {
          localStorage.removeItem(draftKey);
        } catch (e2) {
        }
        if (window.PuenteHubSpot) {
          var nm = String(body.full_name || "").trim().split(/\s+/), lead = { email: body.email };
          if (nm[0]) {
            lead.firstname = nm[0];
            if (nm.length > 1) lead.lastname = nm.slice(1).join(" ");
          }
          window.PuenteHubSpot.submit(specialist ? "specialist_lead" : "employer_inquiry", lead);
        }
        if (ctx.onSignedUp) return ctx.onSignedUp(role);
        if (!specialist && /^team-join\.html/.test(ctx.next || "")) {
          location.href = ctx.next;
          return;
        }
        location.href = specialist ? "apply.html" : withNext("register.html", ctx.next);
      }
      function confirmEmail() {
        var code = h("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", required: "" });
        var message = h("p", { role: "status", text: "Enter the 6-digit code sent to " + body.email + "." });
        var problem = h("p", { className: "pva-error", role: "alert", hidden: "" });
        var confirm = h("button", { type: "submit", className: "btn btn-primary btn-block pva-submit", text: "Confirm email" });
        var resend = h("button", { type: "button", className: "btn", text: "Send another code" });
        var panel2 = h("form", { novalidate: "" }, [message, field("Email code", code), problem, confirm, resend]);
        form.replaceWith(panel2);
        function send() {
          resend.disabled = true;
          post("/api/auth/registration-code", {}).then(function(res) {
            message.textContent = "Enter the 6-digit code sent to " + body.email + "." + (res.devCode ? " Development code " + res.devCode : "");
            problem.hidden = true;
          }).catch(function(err) {
            showError(problem, err.message);
          }).finally(function() {
            resend.disabled = false;
          });
        }
        resend.addEventListener("click", send);
        panel2.addEventListener("submit", function(event) {
          event.preventDefault();
          if (!/^\d{6}$/.test(code.value.trim())) return showError(problem, "Enter the 6-digit code.", code);
          confirm.disabled = true;
          post("/api/auth/confirm-registration", { code: code.value.trim() }).then(finishSignup).catch(function(err) {
            showError(problem, err.message);
            confirm.disabled = false;
          });
        });
        send();
        code.focus();
      }
      post("/api/auth/signup", body).then(confirmEmail).catch(function(err) {
        showError(error, err.message);
        button.disabled = false;
        if (widget !== null && window.turnstile) window.turnstile.reset(widget);
      });
    });
    return { title: specialist ? "Create a free specialist account" : "Sign up as a contractor", intro: specialist ? "Free for specialists, always. Next, you'll build your profile." : "Free to join. Next, you'll add your company profile and post your first job.", body: [socialBox(ctx, "signup", role, function(strict) {
      var q = "", ok = true;
      checks.forEach(function(c) {
        if (!c.input.checked) ok = false;
        else q += "&" + c.input.name + "=yes";
      });
      if (strict && !ok) {
        showError(error, "Please tick every confirmation below, then continue.");
        error.scrollIntoView({ block: "center" });
        return null;
      }
      return q;
    }, "or sign up with your email"), form, h("p", { className: "pva-switch" }, ["Already have an account? ", h("a", { href: withNext("login.html", ctx.next), text: "Log in" })])], focus: name || email };
  }
  function showError(box, message, focusEl) {
    box.textContent = message;
    box.hidden = false;
    if (focusEl) {
      try {
        focusEl.focus({ preventScroll: true });
      } catch (e) {
        focusEl.focus();
      }
    }
    if (box.scrollIntoView) box.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function mount(container, opts) {
    opts = opts || {};
    var ctx = { next: safeNext(opts.next), onSignedUp: opts.onSignedUp, show };
    function show(view) {
      var v = view === "signup" || view === "signup-employer" ? signupView(ctx, "employer") : view === "signup-specialist" ? signupView(ctx, "worker") : loginView(ctx);
      container.innerHTML = "";
      var title = h(opts.headingTag || "h2", { className: "pva-title", text: v.title });
      if (opts.titleId) title.id = opts.titleId;
      container.appendChild(title);
      var oe = (/[?&]oauth_error=([\w]+)/.exec(location.search) || [])[1];
      if (oe && OAUTH_ERRORS[oe]) container.appendChild(h("p", { className: "pva-error", role: "alert", text: OAUTH_ERRORS[oe] }));
      if (v.intro) container.appendChild(h("p", { className: "pva-intro", text: v.intro }));
      v.body.forEach(function(n) {
        container.appendChild(n);
      });
      if (v.after && opts.afterSlot) {
        opts.afterSlot.innerHTML = "";
        opts.afterSlot.appendChild(v.after);
      } else if (v.after) container.appendChild(v.after);
      if (opts.onShow) opts.onShow(view);
      if (opts.autofocus !== false) setTimeout(function() {
        v.focus.focus();
      }, 30);
    }
    show(opts.view || "login");
    return { show };
  }
  var panel = null;
  var lastFocus = null;
  function open(view, next, side) {
    lastFocus = document.activeElement;
    if (!panel) {
      var overlay = h("div", { className: "pva-overlay", "data-pva-close": "" });
      var body = h("div", { className: "pva-body" });
      var close = h("button", { type: "button", className: "pva-close", "aria-label": "Close", "data-pva-close": "" });
      close.innerHTML = "&times;";
      var aside = h("div", { className: "pva-drawer", role: "dialog", "aria-modal": "true", "aria-labelledby": "pva-dialog-title" }, [close, body]);
      panel = { root: h("div", { className: "pva-root" }, [overlay, aside]), body, aside };
      panel.root.addEventListener("click", function(e) {
        if (e.target.hasAttribute("data-pva-close")) closePanel();
      });
      document.addEventListener("keydown", function(e) {
        if (!panel || !panel.root.classList.contains("is-open")) return;
        if (e.key === "Escape") closePanel();
        if (e.key === "Tab") trapFocus(e, panel.aside);
      });
      document.body.appendChild(panel.root);
    }
    clearTimeout(panel.hideTimer);
    var key = view + "|" + (next || "");
    if (panel.key !== key || !panel.body.firstChild) {
      mount(panel.body, { view, next, titleId: "pva-dialog-title" });
      panel.key = key;
    }
    panel.root.classList.toggle("pva-right", side === "right");
    panel.root.hidden = false;
    document.documentElement.classList.add("pva-lock");
    requestAnimationFrame(function() {
      panel.root.classList.add("is-open");
    });
  }
  function closePanel() {
    if (!panel) return;
    panel.root.classList.remove("is-open");
    document.documentElement.classList.remove("pva-lock");
    panel.hideTimer = setTimeout(function() {
      panel.root.hidden = true;
    }, 250);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function trapFocus(e, root) {
    var items = root.querySelectorAll("a[href], button:not([disabled]), input:not([type=hidden]), iframe");
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }
  var page = document.body.getAttribute("data-page");
  getMe().then(function(me) {
    if (!me || !me.user) return;
    if (me.user.role === "employer") clientResourcesMenu();
    document.querySelectorAll("a[href]").forEach(function(a) {
      var url;
      try {
        url = new URL(a.getAttribute("href"), location.href);
      } catch (err) {
        return;
      }
      if (url.origin !== location.origin) return;
      var file = url.pathname.split("/").pop().replace(/\.html$/, "");
      if (file !== "login" && file !== "signup") return;
      if (url.searchParams.get("mode") === "code") return;
      a.setAttribute("href", safeNext(url.searchParams.get("next")) || homeFor(me.user.role));
    });
  });
  if (page === "signup") {
    var params = new URLSearchParams(location.search);
    var nextParam = safeNext(params.get("next"));
    var openFor = function(who) {
      open(who === "specialist" ? "signup-specialist" : "signup-employer", nextParam, who === "specialist" ? "right" : "left");
    };
    document.querySelectorAll("[data-open-signup]").forEach(function(btn) {
      btn.addEventListener("click", function() {
        openFor(btn.getAttribute("data-open-signup"));
      });
    });
    getMe().then(function(me) {
      if (me && me.user) {
        location.replace(nextParam || homeFor(me.user.role));
        return;
      }
      var as = params.get("as");
      if (as === "employer" || as === "specialist") openFor(as);
    });
  }
  function clientResourcesMenu() {
    var es = window.PVLang && window.PVLang.lang === "es";
    var items = [["Who to Hire", "A quién contratar"], ["Construction Software", "Software de construcción"], ["Graphic Design Software", "Software de diseño gráfico"]];
    document.querySelectorAll("#nav-career-menu").forEach(function(menu) {
      menu.innerHTML = "";
      items.forEach(function(it) {
        menu.appendChild(h("li", {}, [h("a", { href: "career.html?topic=" + encodeURIComponent(it[0]), "data-no-translate": "", text: es ? it[1] : it[0] })]));
      });
    });
  }
  window.PVAuth = { mount, open, close: closePanel };
})();
