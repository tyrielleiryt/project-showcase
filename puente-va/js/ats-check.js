(function(root) {
  var STOP = new Set("the and for with that this from you your are will have has our not but can all any their they them need needs looking seeking who what when where which while into over under about more most such than then also able work working role job team company years year experience required requirements preferred ability including must should strong good great plus per etc para con los las del una uno unos unas que por como más sus sin sobre entre trabajo empresa equipo años año experiencia requisitos puede deben debe además ser tener".split(" "));
  var VERBS = "managed led created built developed designed organized coordinated prepared reviewed reduced increased improved handled supported scheduled processed tracked translated interpreted trained delivered launched negotiated maintained implemented analyzed resolved streamlined produced edited wrote supervised dirigí gestioné coordiné creé desarrollé organicé preparé revisé reduje aumenté mejoré manejé apoyé programé procesé traduje interpreté capacité entregué negocié mantuve implementé analicé resolví produje redacté supervisé".split(" ");
  var HEAD = { experience: /^(work |professional |employment )?(experience|history)|^experiencia|^historial laboral/i, education: /^education|^formaci[oó]n|^educaci[oó]n|^estudios/i, skills: /^(technical |key |core )?skills|^habilidades|^competencias|^conocimientos/i, summary: /^(professional )?(summary|profile|objective)|^resumen|^perfil|^objetivo/i };
  function words(t) {
    return t.toLowerCase().match(/[a-záéíóúñü][a-záéíóúñü+#.\-]{2,}/g) || [];
  }
  function keywords(jd) {
    var f = {};
    words(jd).forEach(function(w) {
      w = w.replace(/[.\-]+$/, "");
      if (w.length > 3 && !STOP.has(w)) f[w] = (f[w] || 0) + 1;
    });
    return Object.keys(f).sort(function(a, b) {
      return f[b] - f[a] || a.length - b.length;
    }).slice(0, 25);
  }
  function check(text, jd) {
    var res = [], lines = text.split(/\r?\n/).map(function(l) {
      return l.trim();
    }).filter(Boolean);
    var wc = (text.match(/\S+/g) || []).length;
    function add(id, label, es, max2, got2, tip, tipEs) {
      res.push({ id, label, es, max: max2, got: Math.max(0, Math.min(max2, got2)), tip, tipEs });
    }
    var email = /[\w.+-]+@[\w-]+\.[\w.-]+/.test(text), phone = /(\+?\d[\d\s().-]{7,}\d)/.test(text);
    var loc = /(philippines|filipinas|manila|cebu|davao|quezon|city|ciudad|usa|united states|, [A-Z]{2}\b)/i.test(text);
    add("contact", "Contact details", "Datos de contacto", 15, (email ? 6 : 0) + (phone ? 5 : 0) + (loc ? 4 : 0), email && phone && loc ? "" : "Put your email, phone and city or country near the top, as plain text.", "Ponga su correo, teléfono y ciudad o país al inicio, como texto simple.");
    var found = {};
    lines.forEach(function(l) {
      var h = l.replace(/[:\-–_*#]+$/, "").trim();
      if (h.length < 40) Object.keys(HEAD).forEach(function(k) {
        if (HEAD[k].test(h)) found[k] = 1;
      });
    });
    var nSec = Object.keys(found).length, miss = Object.keys(HEAD).filter(function(k) {
      return !found[k];
    });
    add("sections", "Standard section headings", "Secciones estándar", 25, Math.round(nSec / 4 * 25), nSec === 4 ? "" : "Add clear headings the system recognises. Missing: " + miss.join(", ") + ".", nSec === 4 ? "" : "Agregue títulos claros. Faltan: " + miss.join(", ") + ".");
    var ranges = (text.match(/((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic)[a-z]*\.?\s+)?(19|20)\d\d\s*(-|–|—|to|a|hasta)\s*(((jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|ene|abr|ago|dic)[a-z]*\.?\s+)?(19|20)\d\d|present|current|actual|presente|hoy)/gi) || []).length;
    add("dates", "Dates on each job", "Fechas en cada empleo", 10, ranges >= 2 ? 10 : ranges === 1 ? 5 : 0, ranges >= 2 ? "" : 'Show a start and end date for each job, like "Mar 2021 - Present".', ranges >= 2 ? "" : 'Indique inicio y fin de cada empleo, por ejemplo "Mar 2021 - Presente".');
    add("length", "Length", "Extensión", 10, wc >= 250 && wc <= 900 ? 10 : wc >= 150 && wc <= 1200 ? 5 : 0, wc >= 250 && wc <= 900 ? "" : "Aim for about 250 to 900 words (you have " + wc + ").", wc >= 250 && wc <= 900 ? "" : "Busque entre 250 y 900 palabras (tiene " + wc + ").");
    var bullets = lines.filter(function(l) {
      return /^[•\-–*▪●·]\s*\S/.test(l);
    }).map(function(l) {
      return l.replace(/^[•\-–*▪●·]\s*/, "");
    });
    var verbHits = bullets.filter(function(b) {
      var w = (b.toLowerCase().match(/^[a-záéíóúñü]+/) || [""])[0];
      return VERBS.indexOf(w) >= 0;
    }).length;
    var nums = bullets.filter(function(b) {
      return /\d|%|\$/.test(b);
    }).length;
    var bscore = (bullets.length >= 5 ? 5 : Math.round(bullets.length)) + (bullets.length ? Math.round(verbHits / bullets.length * 5) : 0) + (bullets.length ? Math.round(Math.min(1, nums / Math.max(1, bullets.length) / 0.3) * 5) : 0);
    add("bullets", "Achievement bullets", "Logros en viñetas", 15, bscore, bscore >= 13 ? "" : "Use at least 5 bullets that start with an action verb (Managed, Coordinated) and include a number where true (hours saved, files handled).", bscore >= 13 ? "" : "Use al menos 5 viñetas que empiecen con un verbo de acción (Gestioné, Coordiné) y con un número cuando sea cierto.");
    var risk = 0, notes = [], notesEs = [];
    if (/\t/.test(text) || lines.filter(function(l) {
      return /\s\|\s/.test(l);
    }).length >= 3) {
      risk += 4;
      notes.push("Tabs or | characters often mean tables or columns, which many systems read out of order.");
      notesEs.push("Tabuladores o | suelen indicar tablas o columnas, que muchos sistemas leen en desorden.");
    }
    if (/[★☆✔✓✗✘❖◆►➤☎✉]/.test(text)) {
      risk += 3;
      notes.push("Special symbols and icons can turn into garbage characters.");
      notesEs.push("Los símbolos especiales pueden convertirse en caracteres extraños.");
    }
    var caps = lines.filter(function(l) {
      return l.length > 25 && l === l.toUpperCase() && /[A-Z]/.test(l);
    }).length;
    if (caps > 3) {
      risk += 3;
      notes.push("Long lines in ALL CAPS are hard to read; keep caps for short headings.");
      notesEs.push("Evite líneas largas en MAYÚSCULAS; úselas solo en títulos cortos.");
    }
    add("format", "Plain, readable format", "Formato simple", 10, 10 - risk, notes.join(" "), notesEs.join(" "));
    var kw = null;
    if (jd && jd.trim().length > 40) {
      var ks = keywords(jd), low = text.toLowerCase(), hit = ks.filter(function(k) {
        return low.indexOf(k) >= 0;
      });
      kw = { total: ks.length, hit, missing: ks.filter(function(k) {
        return hit.indexOf(k) < 0;
      }).slice(0, 12) };
      add("keywords", "Keywords from the job post", "Palabras clave del puesto", 15, Math.round(hit.length / Math.max(1, ks.length) * 15), kw.missing.length ? "Add these only if they are true for you: " + kw.missing.join(", ") + "." : "", kw.missing.length ? "Agregue estas solo si son ciertas en su caso: " + kw.missing.join(", ") + "." : "");
    }
    var max = 0, got = 0;
    res.forEach(function(r) {
      max += r.max;
      got += r.got;
    });
    return { score: Math.round(got / max * 100), words: wc, items: res, keywords: kw };
  }
  root.PuenteATS = { check };
  if (typeof document === "undefined") return;
  var $ = function(i) {
    return document.getElementById(i);
  };
  var esc = function(s) {
    return String(s).replace(/[&<>"]/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  function run() {
    var t = $("ats-text").value;
    if (t.trim().length < 80) {
      $("ats-out").innerHTML = '<p class="calc-empty">Paste your resume text (at least a few lines). / Pegue el texto de su currículum.</p>';
      return;
    }
    var r = check(t, $("ats-jd").value);
    var band = r.score >= 80 ? "Strong / Sólido" : r.score >= 60 ? "Good, with fixes / Bien, con ajustes" : "Needs work / Necesita mejoras";
    var h = '<div class="calc-row"><span>ATS-readiness score<small lang="es">Puntaje de lectura ATS</small></span><strong>' + r.score + " / 100 · " + band + "</strong></div>";
    r.items.forEach(function(i) {
      h += '<div class="calc-row"><span>' + esc(i.label) + '<small lang="es">' + esc(i.es) + "</small>" + (i.tip ? "<small>" + esc(i.tip) + '</small><small lang="es">' + esc(i.tipEs) + "</small>" : "") + "</span><strong>" + i.got + " / " + i.max + "</strong></div>";
    });
    $("ats-out").innerHTML = h;
  }
  ["ats-text", "ats-jd"].forEach(function(id) {
    var el = $(id);
    if (el) el.addEventListener("input", run);
  });
  if ($("ats-text")) run();
})(typeof window !== "undefined" ? window : globalThis);
