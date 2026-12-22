(function() {
  "use strict";
  var file = document.getElementById("import-file");
  if (!file) return;
  var msg = document.getElementById("import-msg"), form = document.querySelector("form[data-form='vaApplication']");
  var es = function() {
    return window.PVLang && window.PVLang.lang === "es" || document.documentElement.lang === "es";
  };
  var say = function(en, esT, bad) {
    msg.textContent = es() ? esT : en;
    msg.style.color = bad ? "#b3261e" : "";
  };
  var TYPES = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", txt: "text/plain" };
  function setVal(id, v) {
    var el = document.getElementById(id);
    v = String(v || "").trim();
    if (!el || !v || String(el.value || "").trim()) return false;
    if (el.maxLength > 0) v = v.slice(0, el.maxLength);
    el.value = v;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  function years(exp) {
    var ys = [];
    exp.forEach(function(e) {
      (String(e.dates || "").match(/(19|20)\d\d/g) || []).forEach(function(y) {
        ys.push(+y);
      });
    });
    if (!ys.length) return "";
    var now = (/* @__PURE__ */ new Date()).getFullYear(), span = Math.max(0, Math.min(now, Math.max.apply(null, ys.concat([now]))) - Math.min.apply(null, ys));
    return span < 1 ? "Less than 1 year" : span < 3 ? "1–2 years" : span <= 5 ? "3–5 years" : "More than 5 years";
  }
  function list(v) {
    return (Array.isArray(v) ? v : String(v || "").split("\n")).map(function(x) {
      return String(x || "").trim();
    }).filter(Boolean);
  }
  function fill(r) {
    var n = 0, tick = function(b) {
      if (b) n++;
    };
    tick(setVal("full_name", r.name));
    tick(setVal("email", r.email));
    tick(setVal("phone", r.phone));
    tick(setVal("location", r.location));
    tick(setVal("profile_headline", r.title));
    tick(setVal("certifications", list(r.certs).join(", ")));
    var exp = (r.exp || []).map(function(e) {
      return [e.role, e.company].filter(Boolean).join(", ") + (e.dates ? " (" + e.dates + ")" : "") + (list(e.bullets).length ? ": " + list(e.bullets).slice(0, 4).join("; ") : "");
    }).filter(Boolean).join("\n");
    tick(setVal("experience", exp));
    var ye = document.getElementById("years_experience"), yv = years(r.exp || []);
    if (ye && yv && !ye.value) {
      ye.value = yv;
      ye.dispatchEvent(new Event("change", { bubbles: true }));
      n++;
    }
    var tools = String(r.tools || "").split("·").map(function(t) {
      return t.trim();
    }).filter(Boolean), skills = list(r.skills), other = [];
    var boxes = [].slice.call(document.querySelectorAll("input[name='tools']"));
    tools.forEach(function(t) {
      var b = boxes.filter(function(c) {
        return c.value.toLowerCase() === t.toLowerCase();
      })[0];
      if (b) {
        if (!b.checked) {
          b.checked = true;
          b.dispatchEvent(new Event("change", { bubbles: true }));
          n++;
        }
      } else if (other.length < 8 && t.length < 40) other.push(t);
    });
    skills.forEach(function(t) {
      var b = boxes.filter(function(c) {
        return c.value.toLowerCase() === String(t).toLowerCase();
      })[0];
      if (b && !b.checked) {
        b.checked = true;
        b.dispatchEvent(new Event("change", { bubbles: true }));
        n++;
      }
    });
    tick(setVal("tools_other", other.join(", ")));
    return n;
  }
  function done(res) {
    var n = fill(res.resume || {});
    say(n ? "Done. We filled in " + n + " fields. Please check every answer, and add your English and Spanish details yourself." : "We read the file, but your form already has those answers.", n ? "Listo. Llenamos " + n + " campos. Revisa cada respuesta y agrega tú mismo tus datos de inglés y español." : "Leímos el archivo, pero tu formulario ya tiene esas respuestas.");
    if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function fail(r) {
    r.json().catch(function() {
      return {};
    }).then(function(j) {
      if (r.status === 401 || r.status === 403) return say("Please sign in as a specialist first, then upload your file.", "Primero inicia sesión como especialista y luego sube tu archivo.", true);
      if (r.status === 429) return say("You've used today's AI helps. Try again tomorrow, or fill the form by hand.", "Usaste las ayudas de IA de hoy. Intenta mañana o llena el formulario a mano.", true);
      say(j && j.message || "That didn't work. Try pasting the text instead.", j && j.message || "No funcionó. Prueba pegando el texto.", true);
    });
  }
  function send(init) {
    say("Reading your file…", "Leyendo tu archivo…");
    fetch("/api/worker/resume/import", Object.assign({ method: "POST", credentials: "same-origin" }, init)).then(function(r) {
      return r.ok ? r.json().then(done) : fail(r);
    }).catch(function() {
      say("Network problem. Please try again.", "Problema de red. Inténtalo de nuevo.", true);
    });
  }
  file.addEventListener("change", function() {
    var f = file.files && file.files[0];
    if (!f) return;
    var ext = (f.name.split(".").pop() || "").toLowerCase(), type = TYPES[ext] || f.type;
    if (!TYPES[ext] && !/pdf|text/.test(type)) return say("Choose a PDF, Word (.docx) or text file.", "Elige un PDF, Word (.docx) o archivo de texto.", true);
    if (f.size > 8 * 1024 * 1024) return say("Files can be up to 8 MB.", "Los archivos pueden pesar hasta 8 MB.", true);
    send({ headers: { "content-type": type, "x-file-name": encodeURIComponent(f.name) }, body: f });
  });
  var pasteBox = document.getElementById("import-paste");
  document.getElementById("import-paste-toggle").addEventListener("click", function() {
    pasteBox.hidden = !pasteBox.hidden;
  });
  document.getElementById("import-paste-go").addEventListener("click", function() {
    var t = document.getElementById("import-text").value;
    if (t.trim().length < 60) return say("Paste a bit more text (a few lines).", "Pega un poco más de texto (unas líneas).", true);
    send({ headers: { "content-type": "application/json" }, body: JSON.stringify({ text: t }) });
  });
})();
