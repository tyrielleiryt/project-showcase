(function() {
  "use strict";
  var es = document.documentElement.lang === "es";
  var T = es ? { open: "✉ Enviarme este resultado por correo", email: "Tu correo", send: "Enviar", sending: "Enviando…", who: "Soy:", emp: "Contratista o personal de oficina", spec: "Busco trabajo", ok: "Listo. Revisa tu correo en un minuto.", bad: "Escribe un correo válido.", wait: "Espera a que termine la verificación de seguridad.", empty: "Primero calcula un resultado.", net: "No pudimos enviarlo. Inténtalo de nuevo.", note: "Te enviaremos el resultado y algunos consejos útiles. Puedes darte de baja cuando quieras.", csTitle: "Guía rápida de español para la obra (PDF gratis)", csText: "Más de 100 palabras y frases en inglés y español para planos, materiales, seguridad y la llamada de la mañana. Te la enviamos por correo.", csSend: "Enviarme la guía", csOk: "¡Enviada! Revisa tu correo, o descárgala aquí:", csLink: "Descargar el PDF" } : { open: "✉ Email me this result", email: "Your email", send: "Send", sending: "Sending…", who: "I'm:", emp: "A contractor or office staff", spec: "Looking for work", ok: "Done. Check your inbox in a minute.", bad: "Please enter a valid email address.", wait: "Please wait for the security check to finish.", empty: "Calculate a result first.", net: "We couldn't send it. Please try again.", note: "We'll send your result plus a few useful tips. Unsubscribe any time.", csTitle: "Spanish jobsite cheat sheet (free PDF)", csText: "100+ English–Spanish words and phrases for plans, materials, safety and the morning site call. We'll email it to you.", csSend: "Email me the cheat sheet", csOk: "Sent! Check your inbox, or download it now:", csLink: "Download the PDF" };
  var PDF = "/downloads/puente-va-spanish-jobsite-cheat-sheet.pdf";
  var css = document.createElement("style");
  css.textContent = ".er{margin:10px 0 4px}.er-open{background:none;border:0;color:#b8532e;font-weight:700;cursor:pointer;padding:4px 0;font-size:.95rem}.er-form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:6px}.er-form input[type=email]{flex:1 1 200px;min-width:0;padding:10px 12px;border:1px solid #c9d3d2;border-radius:10px;font-size:16px}.er-form select{padding:9px 10px;border:1px solid #c9d3d2;border-radius:10px;font-size:15px;background:#fff}.er-form button{padding:10px 16px;border:0;border-radius:999px;background:#b8532e;color:#fff;font-weight:700;cursor:pointer;font-size:15px}.er-form button:disabled{opacity:.6}.er-msg{font-size:.88rem;margin:6px 0 0;color:#4a5759}.er-msg.is-err{color:#b3261e}.er-msg.is-ok{color:#1d6b46;font-weight:700}.er-ts{flex-basis:100%}.er-hp{position:absolute;left:-9999px}.cs-box{border:2px solid #b8532e;border-radius:16px;padding:18px 20px;margin:24px 0;background:#fff8f4}.cs-box h2{margin:0 0 6px;font-size:1.2rem}.cs-box p{margin:0 0 8px}";
  document.head.appendChild(css);
  var tsKey = null, tsReady = null;
  function turnstile() {
    if (tsReady) return tsReady;
    tsReady = fetch("/api/auth/config", { credentials: "same-origin" }).then(function(r) {
      return r.json();
    }).then(function(cfg) {
      tsKey = cfg.turnstileSiteKey || null;
      if (!tsKey || window.turnstile) return;
      return new Promise(function(res) {
        window.pvaErTs = res;
        var s = document.createElement("script");
        s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=pvaErTs";
        s.async = true;
        document.head.appendChild(s);
      });
    }).catch(function() {
    });
    return tsReady;
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function box(host, opts, startOpen) {
    var wrap = el("div", "er"), btn = el("button", "er-open", opts.label || T.open);
    btn.type = "button";
    var form = el("form", "er-form");
    form.noValidate = true;
    form.hidden = !startOpen;
    var input = el("input");
    input.type = "email";
    input.required = true;
    input.placeholder = T.email;
    input.setAttribute("aria-label", T.email);
    input.autocomplete = "email";
    var hp = el("input", "er-hp");
    hp.name = "website";
    hp.tabIndex = -1;
    hp.autocomplete = "off";
    hp.setAttribute("aria-hidden", "true");
    var who = null;
    if (opts.kind === "ask") {
      who = el("select");
      who.setAttribute("aria-label", T.who);
      [["employer", T.emp], ["specialist", T.spec]].forEach(function(o) {
        var op = el("option", "", o[1]);
        op.value = o[0];
        who.appendChild(op);
      });
    }
    var send = el("button", "", opts.sendLabel || T.send);
    send.type = "submit";
    var ts = el("div", "er-ts"), msg = el("p", "er-msg", T.note), widget = null;
    form.appendChild(input);
    if (who) form.appendChild(who);
    form.appendChild(send);
    form.appendChild(hp);
    form.appendChild(ts);
    if (!startOpen) wrap.appendChild(btn);
    wrap.appendChild(form);
    wrap.appendChild(msg);
    msg.hidden = !startOpen;
    host.appendChild(wrap);
    function ready() {
      turnstile().then(function() {
        if (tsKey && window.turnstile && widget === null) widget = window.turnstile.render(ts, { sitekey: tsKey, theme: "light", size: "flexible" });
      });
    }
    btn.addEventListener("click", function() {
      form.hidden = false;
      msg.hidden = false;
      btn.hidden = true;
      ready();
      input.focus();
    });
    if (startOpen) input.addEventListener("focus", ready, { once: true });
    form.addEventListener("submit", function(e) {
      e.preventDefault();
      msg.className = "er-msg";
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.textContent = T.bad;
        msg.className = "er-msg is-err";
        input.focus();
        return;
      }
      var lines = opts.result ? opts.result() : [];
      if (opts.result && !lines.length) {
        msg.textContent = T.empty;
        msg.className = "er-msg is-err";
        return;
      }
      var token = widget !== null && window.turnstile ? window.turnstile.getResponse(widget) : "";
      if (tsKey && !token) {
        msg.textContent = T.wait;
        msg.className = "er-msg is-err";
        ready();
        return;
      }
      send.disabled = true;
      send.textContent = T.sending;
      var body = { email, source: opts.source, kind: who ? who.value : opts.kind, title: opts.title ? opts.title() : "", result: lines, lang: es ? "es" : "en", pageUri: location.href, turnstile: token, website: hp.value };
      fetch("/api/leads/capture", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(function(r) {
        return r.json().catch(function() {
          return {};
        }).then(function(j) {
          if (!r.ok) throw new Error(j.message || T.net);
          return j;
        });
      }).then(function() {
        msg.textContent = T.ok;
        msg.className = "er-msg is-ok";
        send.textContent = T.send;
        send.disabled = false;
        if (opts.onOk) opts.onOk(msg);
        if (window.gtag) try {
          window.gtag("event", "generate_lead", { method: opts.source });
        } catch (x) {
        }
      }).catch(function(x) {
        msg.textContent = x && x.message ? x.message : T.net;
        msg.className = "er-msg is-err";
        send.textContent = T.send;
        send.disabled = false;
      }).then(function() {
        if (widget !== null && window.turnstile) window.turnstile.reset(widget);
      });
    });
  }
  function rowsOf(out) {
    return Array.prototype.map.call(out.querySelectorAll(".calc-row"), function(r) {
      var span = r.querySelector("span"), strong = r.querySelector("strong");
      var label = span ? span.firstChild && span.firstChild.nodeType === 3 ? span.firstChild.textContent : span.textContent : "";
      return label.trim() + ": " + (strong ? strong.textContent.trim() : "");
    });
  }
  function heading(sec) {
    var h = sec.querySelector("h2");
    if (!h) return "Result";
    var first = h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.textContent : h.textContent;
    return first.replace(/\s*\/\s*$/, "").trim();
  }
  document.querySelectorAll("[data-calc] .calc-out").forEach(function(out) {
    var sec = out.closest("[data-calc]"), host = el("div");
    out.parentNode.insertBefore(host, out.nextSibling);
    box(host, { source: "calculator", kind: "ask", title: function() {
      return heading(sec);
    }, result: function() {
      return rowsOf(out);
    } });
  });
  var ats = document.getElementById("ats-out");
  if (ats) {
    var ah = el("div");
    ats.parentNode.insertBefore(ah, ats.nextSibling);
    box(ah, { source: "ats", kind: "specialist", title: function() {
      var r = rowsOf(ats)[0] || "";
      return r ? r.replace(/^[^:]*:\s*/, "ATS score: ") : "ATS score";
    }, result: function() {
      return Array.prototype.map.call(ats.querySelectorAll(".calc-row"), function(r) {
        var span = r.querySelector("span"), strong = r.querySelector("strong"), tips = span ? span.querySelectorAll("small:not([lang])") : [];
        var label = span && span.firstChild ? span.firstChild.textContent.trim() : "";
        var line = label + ": " + (strong ? strong.textContent.trim() : "");
        Array.prototype.forEach.call(tips, function(t) {
          if (t.textContent.trim()) line += "\n   Tip: " + t.textContent.trim();
        });
        return line;
      }).join("\n").split("\n");
    } });
  }
  var pp = document.getElementById("pl-print");
  if (pp && window.gantt) {
    var ph = el("div");
    var bar = pp.parentNode;
    bar.parentNode.insertBefore(ph, bar.nextSibling);
    box(ph, { source: "planner", kind: "ask", label: es ? "✉ Enviarme este programa por correo" : "✉ Email me this schedule", title: function() {
      return es ? "Tu programa de obra" : "Your construction schedule";
    }, result: function() {
      var out = [], fmt = window.gantt.date.date_to_str("%b %d, %Y");
      window.gantt.eachTask(function(t) {
        out.push(t.text + " · " + fmt(t.start_date) + " · " + t.duration + (es ? " días" : " days"));
      });
      return out.slice(0, 50);
    } });
  }
  document.querySelectorAll("[data-cheatsheet]").forEach(function(host) {
    var c = el("section", "cs-box");
    c.appendChild(el("h2", "", T.csTitle));
    c.appendChild(el("p", "", T.csText));
    host.appendChild(c);
    box(c, { source: "cheatsheet", kind: "ask", sendLabel: T.csSend, onOk: function(msg) {
      msg.textContent = T.csOk + " ";
      var a = el("a", "", T.csLink);
      a.href = PDF;
      a.target = "_blank";
      a.rel = "noopener";
      msg.appendChild(a);
    } }, true);
  });
})();
