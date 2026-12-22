(function() {
  "use strict";
  var T = function(s) {
    return window.PVLang ? window.PVLang.t(s) : s;
  };
  var page = document.body.getAttribute("data-page");
  if (["jobs", "library", "article"].indexOf(page) === -1) return;
  if (window.PVEmbedded) return;
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      var v = attrs[k];
      if (v === null || v === void 0 || v === false) return;
      if (k === "text") n.textContent = v;
      else if (k === "className") n.className = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function(c) {
      if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  var here = (location.pathname.split("/").pop() || "jobs").replace(/\.html$/, "") + ".html";
  var signupUrl = "signup.html?as=specialist&next=" + encodeURIComponent(here === "article.html" ? "career.html" : here);
  var loginUrl = "login.html?next=" + encodeURIComponent(here === "article.html" ? "career.html" : here);
  fetch("/api/me", { credentials: "same-origin" }).then(function(r) {
    if (r.status === 401) start();
  }).catch(function() {
  });
  function start() {
    document.body.classList.add("is-visitor", "has-tabbar");
    var header = document.querySelector(".site-header .header-inner");
    if (header) {
      header.querySelectorAll(".app-nav, .site-nav, .nav-toggle").forEach(function(n) {
        n.classList.add("pv-v-hide");
      });
      var acts = el("div", { className: "pv-v-acts" }, [el("a", { className: "btn-link pv-v-login", href: loginUrl, text: T("Log in") }), el("a", { className: "btn btn-primary btn-sm", href: signupUrl, text: T("Sign up free") })]);
      header.appendChild(acts);
      var menuBtn = el("button", { type: "button", className: "pv-menu-btn", "aria-label": T("Menu"), "aria-expanded": "false", text: "☰" });
      header.appendChild(menuBtn);
    }
    function link(href, ic, label, on) {
      return el("a", { href, "aria-current": on ? "page" : null }, [el("span", { "aria-hidden": "true", text: ic }), " " + T(label)]);
    }
    function locked(ic, label, why) {
      return el("button", { type: "button", className: "pv-v-locked", onclick: function() {
        prompt(label, why);
      } }, [el("span", { "aria-hidden": "true", text: ic }), " " + T(label), el("span", { className: "pv-v-lock", "aria-label": T("Free account needed"), text: "🔒" })]);
    }
    var side = el("aside", { className: "tk-side pv-v-side", "aria-label": T("Menu") }, [el("button", { type: "button", className: "pv-drawer-close", "aria-label": T("Close the menu"), text: "×" }), el("p", { className: "tk-side-title" }, [T("Puente VA"), " ", el("span", { className: "tk-free", text: T("Free") })]), el("nav", { className: "tk-side-nav" }, [link("jobs.html", "⌕", "Find jobs", page === "jobs"), link("career.html", "✦", "Learning Resources", page === "library" || page === "article"), el("p", { className: "tk-side-group", text: T("With a free account") }), locked("⌂", "Dashboard", "Your applications, messages, profile and job matches in one place."), locked("@", "Puente Mail", "A free professional email address, like ana.reyes@mail.puenteva.com."), locked("✆", "Messages", "Talk with clients who are hiring."), locked("★", "My applications", "Apply with your profile and track every application."), link("toolkit.html#invoices/quick", "🧾", "Invoice Generator", false), el("p", { className: "tk-side-group", text: T("Construction VA Tools") }), link("toolkit.html#estimates", "∑", "Estimating", false), link("toolkit.html#scheduler", "▦", "Scheduler", false), locked("▤", "Projects", "RFIs, submittals, change orders, billing and weekly reports."), el("p", { className: "tk-side-group", text: T("Executive Assistant Tools") }), locked("☀", "Executive desk", "Inbox, calendar, travel and follow-ups for your executives.")]), el("div", { className: "pv-v-cta" }, [el("strong", { text: T("Create your free account") }), el("ul", {}, ["Apply to jobs and send your resume", "Free professional email address", "Free construction and assistant tools", "All Learning Resources"].map(function(x) {
      return el("li", { text: "✓ " + T(x) });
    })), el("a", { className: "btn btn-primary btn-sm", href: signupUrl, text: T("Sign up free") }), el("a", { className: "btn-link small", href: loginUrl, text: T("I already have an account") })])]);
    document.body.appendChild(side);
    var bg = el("div", { className: "pv-drawer-bg", hidden: "hidden" });
    document.body.appendChild(bg);
    function setOpen(o) {
      document.body.classList.toggle("pv-drawer-open", o);
      bg.hidden = !o;
      if (menuBtn) menuBtn.setAttribute("aria-expanded", String(o));
    }
    if (menuBtn) menuBtn.addEventListener("click", function() {
      setOpen(!document.body.classList.contains("pv-drawer-open"));
    });
    bg.addEventListener("click", function() {
      setOpen(false);
    });
    side.querySelector(".pv-drawer-close").addEventListener("click", function() {
      setOpen(false);
    });
    document.addEventListener("keydown", function(e) {
      if (e.key === "Escape") {
        setOpen(false);
        var dlg2 = document.querySelector(".pv-v-dialog[open]");
        if (dlg2) dlg2.close();
      }
    });
    var bar = el("nav", { className: "pv-tabbar", "aria-label": T("Main menu") }, [el("a", { href: "jobs.html", "aria-current": page === "jobs" ? "page" : null }, [el("span", { className: "pv-tab-ic", "aria-hidden": "true", text: "⌕" }), el("span", { text: T("Jobs") })]), el("a", { href: "career.html", "aria-current": page !== "jobs" ? "page" : null }, [el("span", { className: "pv-tab-ic", "aria-hidden": "true", text: "✦" }), el("span", { text: T("Learn") })]), el("a", { href: signupUrl, className: "pv-tab-cta" }, [el("span", { className: "pv-tab-ic", "aria-hidden": "true", text: "＋" }), el("span", { text: T("Sign up") })]), el("a", { href: loginUrl }, [el("span", { className: "pv-tab-ic", "aria-hidden": "true", text: "→" }), el("span", { text: T("Log in") })]), el("button", { type: "button", onclick: function() {
      setOpen(true);
    } }, [el("span", { className: "pv-tab-ic", "aria-hidden": "true", text: "☰" }), el("span", { text: T("Menu") })])]);
    bar.addEventListener("click", function(e) {
      if (e.target.closest && e.target.closest("a")) window.scrollTo(0, 0);
    });
    document.body.appendChild(bar);
    function place() {
      var hd = document.querySelector(".site-header");
      document.documentElement.style.setProperty("--pv-hdr", (hd ? hd.getBoundingClientRect().height : 64) + "px");
    }
    place();
    window.addEventListener("resize", place);
    if (page === "library") gateHalfway();
  }
  var dlg = null;
  function prompt(label, why) {
    if (!dlg) {
      dlg = el("dialog", { className: "upgrade-dialog pv-v-dialog", "aria-labelledby": "pv-v-title" });
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = "";
    dlg.appendChild(el("form", { method: "dialog", className: "upgrade-close-form" }, [el("button", { className: "dialog-close", "aria-label": T("Close"), text: "×" })]));
    dlg.appendChild(el("span", { className: "eyebrow", text: T("Free account") }));
    dlg.appendChild(el("h2", { id: "pv-v-title", text: T(label) }));
    dlg.appendChild(el("p", { className: "muted", text: T(why) }));
    dlg.appendChild(el("p", { text: T("Create your free specialist account to use it. It takes a minute, and you can apply to jobs right away.") }));
    dlg.appendChild(el("div", { className: "upgrade-actions" }, [el("a", { className: "btn btn-primary", href: signupUrl, text: T("Sign up free") }), el("a", { className: "btn btn-secondary", href: loginUrl, text: T("Log in") })]));
    if (dlg.showModal) dlg.showModal();
    else location.href = signupUrl;
  }
  function gateHalfway() {
    var target = page === "article" ? document.querySelector("[data-article]") : document.querySelector("main .wrap") || document.querySelector("main");
    if (!target) return;
    var timer = null, done = false;
    function apply() {
      if (done) return;
      var full = target.scrollHeight;
      if (full < 500) return;
      done = true;
      obs.disconnect();
      target.classList.add("pv-gated");
      target.style.maxHeight = Math.max(380, Math.round(full * 0.5)) + "px";
      var gate = el("section", { className: "pv-gate", "aria-label": T("Keep reading") }, [el("span", { className: "pv-gate-ic", "aria-hidden": "true", text: "✦" }), el("h2", { text: T("Keep reading for free") }), el("p", { text: T(page === "article" ? "Create your free account to read the rest of this lesson and every Learning Resource: construction, design and Spanish." : "Create your free account to see every lesson, course and guide in Learning Resources.") }), el("div", { className: "pv-gate-acts" }, [el("a", { className: "btn btn-primary", href: signupUrl, text: T("Sign up free") }), el("a", { className: "btn btn-secondary", href: loginUrl, text: T("Log in") })]), el("p", { className: "small muted", text: T("No card needed. Also includes job applications, a free email address and free tools.") })]);
      target.parentNode.insertBefore(gate, target.nextSibling);
    }
    var obs = new MutationObserver(function() {
      clearTimeout(timer);
      timer = setTimeout(apply, 700);
    });
    obs.observe(target, { childList: true, subtree: true });
    timer = setTimeout(apply, 1500);
  }
})();
