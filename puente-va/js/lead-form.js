(function() {
  "use strict";
  var form = document.querySelector("[data-lead-form]");
  if (!form) return;
  var es = document.documentElement.lang === "es";
  var M = es ? { name: "Escribe tu nombre.", email: "Escribe un correo válido.", check: "Espera a que termine la verificación de seguridad.", send: "Enviar", sending: "Enviando…", fail: "No pudimos enviarlo. Inténtalo de nuevo.", net: "Revisa tu conexión e inténtalo de nuevo." } : { name: "Please tell us your name.", email: "Please enter a valid email address.", check: "Please wait for the security check to finish.", send: "Send", sending: "Sending…", fail: "We couldn't send it. Please try again.", net: "Check your connection and try again." };
  var q = function(s) {
    return form.querySelector(s);
  }, err = q("[data-lead-err]"), btn = q("[type=submit]"), box = q("[data-lead-ts]"), widget = null;
  function cookie(n) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : "";
  }
  var siteKey = null;
  fetch("/api/auth/config", { credentials: "same-origin" }).then(function(r) {
    return r.json();
  }).then(function(cfg) {
    if (!cfg.turnstileSiteKey) return;
    siteKey = cfg.turnstileSiteKey;
    window.pvaLeadTs = function() {
      widget = window.turnstile.render(box, { sitekey: siteKey, theme: "light" });
    };
    if (window.turnstile) return window.pvaLeadTs();
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=pvaLeadTs";
    s.async = true;
    document.head.appendChild(s);
  }).catch(function() {
  });
  form.addEventListener("submit", function(e) {
    e.preventDefault();
    err.textContent = "";
    var d = { name: q("[name=name]").value.trim(), email: q("[name=email]").value.trim(), company: q("[name=company]").value.trim(), role: q("[name=role]").value, languages: q("[name=languages]").value, message: q("[name=message]").value.trim(), website: q("[name=website]").value };
    if (d.name.length < 2) {
      err.textContent = M.name;
      q("[name=name]").focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) {
      err.textContent = M.email;
      q("[name=email]").focus();
      return;
    }
    var token = widget !== null && window.turnstile ? window.turnstile.getResponse(widget) : "";
    if (siteKey && !token) {
      err.textContent = M.check;
      return;
    }
    d.turnstile = token;
    d.lang = es ? "es" : "en";
    d.pageUri = location.href;
    d.hutk = cookie("hubspotutk");
    btn.disabled = true;
    btn.textContent = M.sending;
    fetch("/api/leads", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }).then(function(r) {
      return r.json().catch(function() {
        return {};
      }).then(function(j) {
        if (!r.ok) throw new Error(j.message || M.fail);
        return j;
      });
    }).then(function() {
      form.hidden = true;
      var ok = document.querySelector("[data-lead-ok]");
      if (ok) {
        ok.hidden = false;
        ok.focus();
      }
    }).catch(function(x) {
      err.textContent = x && x.message ? x.message : M.net;
      btn.disabled = false;
      btn.textContent = M.send;
      if (widget !== null && window.turnstile) window.turnstile.reset(widget);
    });
  });
})();
