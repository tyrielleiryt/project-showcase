(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var MIME = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", txt: "text/plain" };
  function isGuest() {
    return document.documentElement.classList.contains("tk-guest");
  }
  function hidePva(on) {
    [document, (function() {
      try {
        return window.parent !== window ? window.parent.document : null;
      } catch (e) {
        return null;
      }
    })()].forEach(function(d) {
      if (d) d.documentElement.classList.toggle("rw-hide-pva", on);
    });
  }
  var TEMPLATES = { en: [{ id: "classic", name: "Classic", d: "Warm and professional. Works for most jobs.", body: ["I am writing to apply for the [Job Title] position at [Company]. With [number] years of experience in [your field], I am confident I can contribute from my first week.", "In my most recent role as [Your Last Job Title] at [Last Company], I [one thing you did well, with a result if you have one]. I am skilled in [tool or skill 1], [tool or skill 2] and [tool or skill 3], and I am comfortable working with US clients and time zones.", "I would welcome the chance to talk about how I can help [Company]. Thank you for your time and consideration."] }, { id: "direct", name: "Short and direct", d: "Three tight paragraphs. Good for busy hiring managers.", body: ["I am applying for the [Job Title] role at [Company]. I have [number] years of [your field] experience and I work reliably in US hours.", "What I bring: [strength 1], [strength 2] and [strength 3]. Recently I [one short achievement].", "I would like to discuss the role this week. I can start [start date] and I am happy to do a short skills test."] }, { id: "changer", name: "Changing field", d: "For people moving into a new kind of work.", body: ["I am excited to apply for the [Job Title] position at [Company]. Although my background is in [your previous field], the skills I built there carry over directly: [skill 1], [skill 2] and [skill 3].", "At [Last Company] I [something that proves the skill], and I have since completed [course, certificate or practice project] to prepare for this work.", "I learn fast, I take feedback well, and I would be glad to show you what I can do. Thank you for considering my application."] }, { id: "bilingual", name: "Bilingual specialist", d: "Highlights English–Spanish work for US teams.", body: ["I am writing to apply for the [Job Title] position at [Company]. I am a bilingual English–Spanish specialist with [number] years of experience in [your field].", "I have [translated, supported or coordinated with] Spanish-speaking clients, crews or customers, and I [one concrete example]. I also use [tool or skill 1] and [tool or skill 2] every day.", "I would be glad to support [Company] in both languages. I work reliably in US hours and I am ready to start on [start date]."] }], es: [{ id: "classic", name: "Clásica", d: "Cálida y profesional. Sirve para casi cualquier empleo.", body: ["Le escribo para postularme al puesto de [Puesto] en [Empresa]. Con [número] años de experiencia en [tu área], estoy segura/o de que puedo aportar desde la primera semana.", "En mi puesto más reciente como [Tu último puesto] en [Última empresa], [algo que hiciste bien, con un resultado si lo tienes]. Domino [herramienta o habilidad 1], [herramienta o habilidad 2] y [herramienta o habilidad 3], y estoy cómoda/o trabajando con clientes y horarios de EE. UU.", "Me encantaría conversar sobre cómo puedo ayudar a [Empresa]. Gracias por su tiempo y consideración."] }, { id: "direct", name: "Breve y directa", d: "Tres párrafos concisos para gerentes con poco tiempo.", body: ["Me postulo al puesto de [Puesto] en [Empresa]. Tengo [número] años de experiencia en [tu área] y trabajo con puntualidad en horario de EE. UU.", "Lo que aporto: [fortaleza 1], [fortaleza 2] y [fortaleza 3]. Recientemente [un logro breve].", "Quisiera conversar sobre el puesto esta semana. Puedo empezar el [fecha de inicio] y con gusto hago una prueba corta de habilidades."] }] };
  function fillTemplate(body, role, company) {
    return body.map(function(p) {
      return p.replace(/\[(Job Title|Puesto)\]/g, role || "[$1]").replace(/\[(Company|Empresa)\]/g, company || "[$1]");
    }).join("\n\n");
  }
  TK.coverWizard = function(o) {
    if (document.querySelector(".rw-ov")) return;
    var r = o.r, guest = isGuest(), es = r.lang === "es";
    r.cover = r.cover || { company: "", role: "", jd: "", body: "" };
    var S = { step: "source", source: "", R: null, role: r.cover.role || o.applyJob && o.applyJob.title || "", company: r.cover.company || o.applyJob && o.applyJob.company || "", jd: r.cover.jd || o.applyJob && o.applyJob.blurb || "", tpl: "classic", busy: false, trail: [] };
    var prevFocus = document.activeElement;
    var ov = h("div", { className: "rw-ov", role: "dialog", "aria-modal": "true", "aria-labelledby": "rw-h" });
    var card = h("div", { className: "rw-card" });
    ov.appendChild(card);
    document.body.appendChild(ov);
    document.body.classList.add("rw-open");
    hidePva(true);
    function close(finished) {
      ov.remove();
      document.body.classList.remove("rw-open");
      hidePva(false);
      document.removeEventListener("keydown", key, true);
      if (prevFocus && prevFocus.focus) try {
        prevFocus.focus();
      } catch (e) {
      }
      if (finished && o.done) o.done();
    }
    function key(e) {
      if (e.key === "Escape") {
        if (document.querySelector(".tk-gate-ov")) return;
        e.stopPropagation();
        if (!S.busy) close(false);
        return;
      }
      if (e.key !== "Tab") return;
      var f = [].filter.call(card.querySelectorAll("button, input, textarea, select, a[href]"), function(n) {
        return !n.disabled && n.offsetParent !== null;
      });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    }
    document.addEventListener("keydown", key, true);
    ov.addEventListener("mousedown", function(e) {
      if (e.target === ov && !S.busy) close(false);
    });
    function go(step, back2) {
      if (!back2) S.trail.push(S.step);
      S.step = step;
      draw();
    }
    function back() {
      var p = S.trail.pop();
      if (p) {
        S.step = p;
        draw();
      }
    }
    function head(title, sub, dots, brand) {
      var kids = [];
      if (brand) kids.push(h("div", { className: "rw-brand" }, [h("img", { src: window.PVBASE + "img/app/icon.svg", alt: "", width: "52", height: "52" }), h("span", { className: "rw-brand-t" }, [h("strong", { text: "Puente VA" }), h("small", { text: T(brand) })])]));
      if (dots) kids.push(h("div", { className: "rw-dots", "aria-hidden": "true" }, dots.map(function(on) {
        return h("span", { className: on ? "is-on" : "" });
      })));
      kids.push(h("button", { type: "button", className: "rw-x", "aria-label": T("Close"), text: "✕", onclick: function() {
        if (!S.busy) close(false);
      } }));
      kids.push(h("h2", { id: "rw-h", className: "rw-h", text: T(title) }));
      if (sub) kids.push(h("p", { className: "rw-sub", text: T(sub) }));
      return h("div", { className: "rw-head" }, kids);
    }
    function field(label, key2, o2) {
      o2 = o2 || {};
      var inp = h(o2.rows ? "textarea" : "input", { className: "rw-in", value: S[key2] || "", placeholder: o2.ph ? T(o2.ph) : null, rows: o2.rows || null, autocomplete: "off", type: o2.rows ? null : "text", oninput: function() {
        S[key2] = this.value;
      } });
      return h("label", { className: "rw-f" + (o2.wide ? " is-wide" : "") }, [h("span", { text: T(label) }), inp]);
    }
    function foot(primary) {
      var kids = [];
      if (S.trail.length) kids.push(h("button", { type: "button", className: "rw-back", "aria-label": T("Back"), disabled: S.busy ? "disabled" : null, text: "←", onclick: back }));
      if (primary) kids.push(h("button", { type: "button", className: "rw-primary", text: T(primary.label), onclick: primary.fn }));
      return [h("div", { className: "rw-foot" }, kids)];
    }
    function mount(headNode, bodyNodes, footNodes) {
      TK.clear(card);
      card.appendChild(headNode);
      card.appendChild(h("div", { className: "rw-body" }, bodyNodes));
      (footNodes || []).forEach(function(n) {
        card.appendChild(n);
      });
      card.scrollTop = 0;
      var first = card.querySelector(".rw-body input, .rw-body textarea, .rw-primary, .rw-opt");
      if (first && first.focus) try {
        first.focus({ preventScroll: true });
      } catch (e) {
      }
    }
    function say(msg) {
      var b = card.querySelector(".rw-err");
      if (!b) {
        b = h("p", { className: "rw-err", role: "alert" });
        var body = card.querySelector(".rw-body");
        if (body) body.appendChild(b);
      }
      b.textContent = T(msg);
    }
    function busy(title, sub) {
      S.busy = true;
      mount(head(title, sub), [h("div", { className: "rw-spin", role: "status" }, [h("span", { className: "rw-dot" }), h("span", { className: "rw-dot" }), h("span", { className: "rw-dot" })]), h("p", { className: "rw-sub is-center", text: T("This takes about 10–20 seconds. Please keep this window open.") })]);
    }
    function failed(msg) {
      S.busy = false;
      draw();
      say(msg);
    }
    function hasSiteResume() {
      return !!(String(r.name || "").trim() || (r.exp || []).length || String(r.summary || "").trim());
    }
    function source() {
      var opts = [{ id: "site", icon: "▤", t: "Use my resume on Puente VA", d: hasSiteResume() ? "Based on " + (r.name || r.label || "your saved resume") + "." : "You haven't built one yet. Try the Resume/CV Generator first.", off: !hasSiteResume() }, { id: "upload", icon: "⬆", t: "Upload my old resume", d: "PDF, Word or pasted text. We'll read it for your details.", lock: guest }, { id: "template", icon: "✎", t: "Use a ready-made template", d: "A finished letter with [put your details here] markers to fill in." }];
      var list = h("div", { className: "rw-opts" }, opts.map(function(x) {
        return h("button", { type: "button", className: "rw-opt" + (x.lock || x.off ? " is-locked" : ""), onclick: function() {
          if (x.lock) {
            say("Log in or create a free account to upload a resume. You can still use your saved resume or a template.");
            return;
          }
          if (x.off) {
            say("You don't have a saved resume yet. Upload one or use a template.");
            return;
          }
          S.source = x.id;
          go(x.id === "upload" ? "upload" : "job");
        } }, [h("span", { className: "rw-ic", "aria-hidden": "true", text: x.icon }), h("span", { className: "rw-tx" }, [h("strong", { text: T(x.t) }), h("span", { text: x.id === "site" && hasSiteResume() ? T("Based on") + " " + (r.name || r.label || T("your saved resume")) + "." : T(x.d) })]), x.lock ? h("span", { className: "rw-badge", text: T("Free account") }) : h("span", { className: "rw-go", "aria-hidden": "true", text: "›" })]);
      }));
      mount(head("Write your cover letter", "Pick what the letter should be based on. You can edit every word afterwards.", [true, false, false], "Cover Letter Generator"), [list, h("ul", { className: "rw-perks" }, ["Free to start", "You edit every word", "Print-ready PDF"].map(function(x) {
        return h("li", { text: "✓ " + T(x) });
      }))]);
      card.appendChild(h("button", { type: "button", className: "rw-link", text: T("Skip, I'll write it myself"), onclick: function() {
        close(false);
      } }));
    }
    function upload() {
      var ta = h("textarea", { className: "rw-in", rows: "7", placeholder: T("…or paste the text of your resume here"), "aria-label": T("Resume text") });
      var fileIn = h("input", { type: "file", accept: ".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document", className: "rw-file", hidden: "hidden" });
      var name = h("p", { className: "rw-fname small muted" }), chosen = null;
      fileIn.addEventListener("change", function() {
        var f = fileIn.files && fileIn.files[0];
        if (!f) return;
        var ext = (f.name.split(".").pop() || "").toLowerCase();
        if (!MIME[ext]) {
          say("Upload a PDF, Word (.docx) or text file, or paste your resume text.");
          fileIn.value = "";
          return;
        }
        if (f.size > 8 * 1024 * 1024) {
          say("Files can be up to 8 MB.");
          fileIn.value = "";
          return;
        }
        chosen = { file: f, type: MIME[ext] };
        name.textContent = "📄 " + f.name;
        var e = card.querySelector(".rw-err");
        if (e) e.remove();
      });
      var drop = h("button", { type: "button", className: "rw-drop", onclick: function() {
        fileIn.click();
      } }, [h("strong", { text: T("Choose a file") }), h("span", { text: T("PDF, Word (.docx) or text · up to 8 MB") })]);
      mount(head("Upload your old resume", "We'll read it so your letter uses your real experience.", [true, true, false]), [drop, fileIn, name, ta], foot({ label: "Read my resume", fn: function() {
        var text = ta.value.trim();
        if (!chosen && text.length < 60) {
          say("Choose a file or paste at least a few lines of your resume.");
          return;
        }
        var src = chosen ? { body: chosen.file, type: chosen.type, name: chosen.file.name } : { body: JSON.stringify({ text }), type: "application/json", name: "" };
        busy("Reading your resume…", "Finding your details, jobs and skills.");
        fetch("/api/worker/resume/import", { method: "POST", credentials: "same-origin", headers: { "content-type": src.type, "x-file-name": encodeURIComponent(src.name || "resume") }, body: src.body }).then(function(res) {
          return res.json().then(function(j) {
            if (!res.ok) throw new Error(j.message || "The AI helper couldn't answer.");
            return j;
          });
        }).then(function(j) {
          S.busy = false;
          S.R = j.resume || {};
          if (!S.role) S.role = S.R.title || "";
          S.trail = ["source"];
          S.step = "job";
          draw();
        }, function(e) {
          failed(e.message);
        });
      } }));
    }
    function job() {
      var kids = [h("div", { className: "rw-grid" }, [field("Job you're applying for", "role", { ph: "e.g. Executive Assistant" }), field("Company", "company", { ph: "e.g. Westline Builders" }), S.source === "template" ? null : field("Paste the job post (optional, helps the letter match it)", "jd", { rows: 5, wide: true })])];
      if (o.applyJob) kids.unshift(h("p", { className: "rw-note", text: T("Applying to") + ": " + o.applyJob.title + (o.applyJob.company ? " · " + o.applyJob.company : "") }));
      mount(head("About the job", S.source === "template" ? "We'll drop these into the template. Anything you leave empty stays as a [marker]." : "The letter will be written for this job.", [true, true, true]), kids, foot({ label: S.source === "template" ? "Choose a style" : "Write my letter", fn: function() {
        if (S.source !== "template" && !(S.role || "").trim()) {
          say("Add the job you're applying for.");
          return;
        }
        if (S.source === "template") go("style");
        else write();
      } }));
    }
    function style() {
      var list = TEMPLATES[es ? "es" : "en"];
      var grid = h("div", { className: "cw-styles", role: "radiogroup", "aria-label": T("Letter style") }, list.map(function(t) {
        return h("button", { type: "button", role: "radio", "aria-checked": String(S.tpl === t.id), className: "cw-style" + (S.tpl === t.id ? " is-on" : ""), onclick: function() {
          S.tpl = t.id;
          draw();
        } }, [h("strong", { text: t.name }), h("span", { className: "small muted", text: t.d }), h("span", { className: "cw-peek", text: fillTemplate(t.body, S.role, S.company).split("\n\n")[0] })]);
      }));
      mount(head("Pick a style", "You'll fill in the [markers] on the next page. It's your letter once you edit it.", [true, true, true]), [grid], foot({ label: "Use this template", fn: function() {
        var t = list.filter(function(x) {
          return x.id === S.tpl;
        })[0] || list[0];
        finish(fillTemplate(t.body, S.role, S.company));
      } }));
    }
    function write() {
      var R = S.source === "upload" ? S.R : r;
      if (S.source === "site" && !hasSiteResume()) {
        failed("You don't have a saved resume yet.");
        return;
      }
      busy("Writing your letter…", "Using your resume and the job. You review every line.");
      fetch("/api/worker/resume/cover", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ resume: R, lang: r.lang, company: S.company, role: S.role, description: S.jd }) }).then(function(res) {
        return res.json().catch(function() {
          return {};
        }).then(function(j) {
          if (!res.ok) throw new Error(j.message || "The AI helper couldn't answer.");
          return j;
        });
      }).then(function(j) {
        S.busy = false;
        finish(j.body);
      }, function(e) {
        failed(e.message);
      });
    }
    function finish(body) {
      r.cover = r.cover || {};
      r.cover.company = S.company;
      r.cover.role = S.role;
      r.cover.jd = S.jd;
      r.cover.body = body;
      r.cover.fromWizard = true;
      if (S.source === "upload" && S.R) ["name", "email", "phone", "location"].forEach(function(k) {
        if (!String(r[k] || "").trim() && S.R[k]) r[k] = S.R[k];
      });
      o.persist();
      close(true);
    }
    var VIEWS = { source, upload, job, style };
    function draw() {
      S.busy = false;
      (VIEWS[S.step] || source)();
    }
    draw();
  };
})();
