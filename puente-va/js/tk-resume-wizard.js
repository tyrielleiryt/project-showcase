(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var MIME = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", txt: "text/plain" };
  function lines(s) {
    return String(s || "").split("\n").map(function(x) {
      return x.trim();
    }).filter(Boolean);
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
  function isGuest() {
    return document.documentElement.classList.contains("tk-guest");
  }
  TK.resumeWizard = function(o) {
    if (document.querySelector(".rw-ov")) return;
    var r = o.r, kit = o.kit, guest = isGuest();
    var D = JSON.parse(JSON.stringify({ name: r.name || "", title: r.title || "", headline: r.headline || "", email: r.email || "", phone: r.phone || "", location: r.location || "", linkedin: r.linkedin || "", addr: r.addr || TK.geo.guess(r.location) || {}, summary: r.summary || "", exp: r.exp || [], education: r.education || "", certs: r.certs || "", skills: r.skills || "", tools: r.tools || "", languages: r.languages || "" }));
    var S = { step: o.startAt || "start", target: o.target || "", jd: o.jd || "", imp: null, accept: { summary: true, jobs: {} }, picked: {}, tpl: r.template, accent: r.layout && r.layout.accent || "", skillPage: 0, busy: false, firstJob: { role: "", company: "", dates: "", did: "" }, showJob: false, trail: [] };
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
        e.stopPropagation();
        if (!S.busy) close(false);
        return;
      }
      if (e.key !== "Tab") return;
      var f = [].filter.call(card.querySelectorAll("button, input, textarea, select, a[href], [tabindex='0']"), function(n) {
        return !n.disabled && n.offsetParent !== null;
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", key, true);
    ov.addEventListener("mousedown", function(e) {
      if (e.target === ov && !S.busy) close(false);
    });
    var STEPS = ["start", "basics", "target", "review", "skills", "look"];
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
      var src = o2.src || D, inp = h(o2.rows ? "textarea" : "input", { className: "rw-in", value: src[key2] || "", placeholder: o2.ph ? T(o2.ph) : null, rows: o2.rows || null, autocomplete: o2.ac || "off", inputmode: o2.im || null, type: o2.rows ? null : o2.type || "text", oninput: function() {
        src[key2] = this.value;
      } });
      if (o2.pf) {
        var pf = TK.geo.puentefy({ kind: o2.pf.kind, lang: function() {
          return r.lang;
        }, get: o2.pf.get, apply: function(v) {
          src[key2] = v;
          inp.value = v;
        } });
        inp.addEventListener("input", function() {
          if (pf.classList.contains("is-undo")) {
            pf.classList.remove("is-undo", "is-done");
            pf.textContent = "✦ " + T("Puente-fy");
          }
        });
        return h("label", { className: "rw-f" + (o2.wide ? " is-wide" : "") }, [h("span", { className: "rw-lab" }, [h("span", { text: T(label) }), pf]), inp]);
      }
      return h("label", { className: "rw-f" + (o2.wide ? " is-wide" : "") }, [h("span", { text: T(label) }), inp]);
    }
    function foot(primary, secondary, extra) {
      var kids = [];
      if (S.trail.length) kids.push(h("button", { type: "button", className: "rw-back", "aria-label": T("Back"), disabled: S.busy ? "disabled" : null, text: "←", onclick: back }));
      if (primary) kids.push(h("button", { type: "button", className: "rw-primary", disabled: primary.disabled ? "disabled" : null, text: T(primary.label), onclick: primary.fn }));
      var f = h("div", { className: "rw-foot" }, kids);
      var out = [f];
      if (secondary) out.push(h("button", { type: "button", className: "rw-link", disabled: S.busy ? "disabled" : null, text: T(secondary.label), onclick: secondary.fn }));
      return (extra ? [extra] : []).concat(out);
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
    function start() {
      var opts = [{ id: "upload", icon: "⬆", t: "Upload my old resume", d: "PDF, Word or pasted text. We'll fill everything in for you.", lock: guest }, { id: "scratch", icon: "✎", t: "Create a new resume", d: "Start fresh and fill it in right on the page. Puente-fy helps polish it." }];
      if (o.prof && o.prof.status && o.prof.status !== "none") opts.push({ id: "profile", icon: "★", t: "Use my Puente VA profile", d: "Start from what you already told us." });
      var list = h("div", { className: "rw-opts" }, opts.map(function(x) {
        return h("button", { type: "button", className: "rw-opt" + (x.lock ? " is-locked" : ""), onclick: function() {
          if (x.lock) {
            say("Log in or create a free account to upload a resume. You can still create a new one below.");
            return;
          }
          if (x.id === "upload") go("upload");
          else if (x.id === "scratch") close(false);
          else {
            fromProfile();
            go("target");
          }
        } }, [h("span", { className: "rw-ic", "aria-hidden": "true", text: x.icon }), h("span", { className: "rw-tx" }, [h("strong", { text: T(x.t) }), h("span", { text: T(x.d) })]), x.lock ? h("span", { className: "rw-badge", text: T("Free account") }) : h("span", { className: "rw-go", "aria-hidden": "true", text: "›" })]);
      }));
      var isCv = function() {
        var tp = kit.TEMPLATES.filter(function(x) {
          return x.id === S.tpl;
        })[0];
        return !!(tp && tp.cv);
      };
      var kindBox = h("div", { className: "rw-kind" });
      var drawKind = function() {
        kindBox.innerHTML = "";
        var cv = isCv();
        kindBox.appendChild(h("p", { className: "rw-kind-q", text: T("What do you need?") }));
        kindBox.appendChild(h("div", { className: "rw-kind-btns", role: "radiogroup", "aria-label": T("Resume or CV") }, [["resume", "Resume"], ["cv", "CV"]].map(function(k) {
          var on = k[0] === "cv" === cv;
          return h("button", { type: "button", role: "radio", "aria-checked": String(on), className: "rw-kind-b" + (on ? " is-on" : ""), text: T(k[1]), onclick: function() {
            S.tpl = k[0] === "cv" ? "academic" : "modern";
            r.template = S.tpl;
            if (o.persist) o.persist();
            drawKind();
          } });
        })));
        kindBox.appendChild(h("p", { className: "rw-kind-d" }, cv ? [h("strong", { text: T("CV (Curriculum Vitae): ") }), document.createTextNode(T("a longer, complete record of your education, training and work. Used for academic, research and medical roles, and in many countries in Europe and Latin America."))] : [h("strong", { text: T("Resume: ") }), document.createTextNode(T("a short 1–2 page summary tailored to one job. This is what most US employers and remote jobs expect."))]));
      };
      drawKind();
      mount(head("Build your resume", "Start fresh or bring your old resume. Puente-fy and AI help polish the wording, and you choose how it looks.", [true, false, false, false], "Resume/CV Generator"), [kindBox, list, h("ul", { className: "rw-perks" }, ["Free to start", "You review every change", "Print-ready PDF"].map(function(x) {
        return h("li", { text: "✓ " + T(x) });
      }))], guest ? [h("p", { className: "rw-note", text: T("Tip: log in free to upload a resume and use the AI helper.") })] : []);
      var skip = h("button", { type: "button", className: "rw-link", text: T("Skip, I'll fill it in myself"), onclick: function() {
        close(false);
      } });
      card.appendChild(skip);
    }
    function fromProfile() {
      var fm = o.prof && o.prof.form || {}, p = o.prof && o.prof.profile || {}, priv = o.prof && o.prof.private || {};
      D.name = D.name || priv.fullName || fm.full_name || "";
      D.email = D.email || priv.email || "";
      D.location = D.location || fm.location || "";
      D.title = D.title || (fm.profile_headline || "").split("|")[0].trim();
      D.headline = D.headline || fm.profile_headline || "";
      D.tools = D.tools || (fm.tools || []).join(" · ");
      D.certs = D.certs || fm.certifications || "";
      D.skills = D.skills || (p.pillars || []).join("\n");
      if (!D.exp.length && fm.experience) D.exp.push({ role: D.title, company: "", dates: "", bullets: fm.experience });
    }
    function upload() {
      var ta = h("textarea", { className: "rw-in", rows: "7", placeholder: T("…or paste the text of your resume here"), "aria-label": T("Resume text") });
      var fileIn = h("input", { type: "file", accept: ".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document", className: "rw-file", hidden: "hidden" });
      var name = h("p", { className: "rw-fname small muted" });
      var chosen = null;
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
      ["dragover", "dragenter"].forEach(function(ev) {
        drop.addEventListener(ev, function(e) {
          e.preventDefault();
          drop.classList.add("is-over");
        });
      });
      ["dragleave", "drop"].forEach(function(ev) {
        drop.addEventListener(ev, function(e) {
          e.preventDefault();
          drop.classList.remove("is-over");
        });
      });
      drop.addEventListener("drop", function(e) {
        if (e.dataTransfer && e.dataTransfer.files[0]) {
          fileIn.files = e.dataTransfer.files;
          fileIn.dispatchEvent(new Event("change"));
        }
      });
      mount(head("Upload your resume", "We'll read it and fill in your details. You can fix anything afterwards.", [true, false, false, false]), [drop, fileIn, name, ta], foot({ label: "Read my resume", fn: function() {
        var text = ta.value.trim();
        if (!chosen && text.length < 60) {
          say("Choose a file or paste at least a few lines of your resume.");
          return;
        }
        readResume(chosen ? { body: chosen.file, type: chosen.type, name: chosen.file.name } : { body: JSON.stringify({ text }), type: "application/json", name: "" });
      } }));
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
    function readResume(src) {
      busy("Reading your resume…", "Finding your contact details, jobs, education and skills.");
      fetch("/api/worker/resume/import", { method: "POST", credentials: "same-origin", headers: { "content-type": src.type, "x-file-name": encodeURIComponent(src.name || "resume") }, body: src.body }).then(function(res) {
        return res.json().then(function(j) {
          if (!res.ok) {
            var e = new Error(j.message || "The AI helper couldn't answer.");
            e.code = j.error;
            throw e;
          }
          return j;
        });
      }).then(function(j) {
        var p = j.resume || {};
        S.busy = false;
        Object.keys(p).forEach(function(k) {
          if (p[k] && (!Array.isArray(p[k]) || p[k].length)) D[k] = p[k];
        });
        D.addr = TK.geo.guess(D.location) || {};
        S.imported = true;
        finish();
      }, function(e) {
        failed(e.message);
      });
    }
    function basics() {
      var found = S.imported ? h("div", { className: "rw-found" }, [h("strong", { text: T("Here's what we found. Fix anything that looks off.") }), h("span", { text: [(D.exp || []).length + " " + T("jobs"), lines(D.skills).length + " " + T("skills"), lines(D.education).length ? lines(D.education).length + " " + T("education") : ""].filter(Boolean).join(" · ") })]) : null;
      var ui = { cls: "rw-in", wrap: function(label, el, wide) {
        return h("label", { className: "rw-f" + (wide ? " is-wide" : "") }, [h("span", { text: T(label) }), el]);
      } };
      var firstDid = function() {
        return S.firstJob.did || lines(D.exp[0] && D.exp[0].bullets).join("\n");
      };
      var kids = [found, h("div", { className: "rw-grid" }, [field("Full name", "name", { ac: "name" }), field("Job title", "title", { ph: "e.g. Estimating Assistant", pf: { kind: "title", get: function() {
        return { title: D.title, did: firstDid(), company: S.firstJob.company };
      } } }), field("Email", "email", { ac: "email", im: "email", type: "email" }), field("Phone", "phone", { ac: "tel", im: "tel", type: "tel" })].concat(TK.geo.block(D.addr, function() {
      }, ui)))];
      if (!S.imported && !D.exp.length) {
        kids.push(h("p", { className: "rw-sec", text: T("Your most recent job") }));
        if (!S.showJob) {
          kids.push(h("button", { type: "button", className: "rw-addjob", onclick: function() {
            S.showJob = true;
            draw();
          } }, [h("span", { className: "rw-plus", "aria-hidden": "true", text: "+" }), h("span", { className: "rw-addjob-t" }, [h("strong", { text: T("Add your most recent job") }), h("small", { text: T("Optional. You can add more later.") })])]));
        } else {
          kids.push(h("div", { className: "rw-job" }, [h("button", { type: "button", className: "rw-job-x", "aria-label": T("Remove this job"), text: "✕", onclick: function() {
            S.firstJob = { role: "", company: "", dates: "", did: "" };
            S.showJob = false;
            draw();
          } }), h("div", { className: "rw-grid" }, [field("Job title", "role", { src: S.firstJob, pf: { kind: "title", get: function() {
            return { title: S.firstJob.role, did: S.firstJob.did, company: S.firstJob.company };
          } } }), field("Company", "company", { src: S.firstJob }), field("Dates", "dates", { src: S.firstJob, ph: "2023 – Present", wide: true }), field("What did you do? (one thing per line)", "did", { src: S.firstJob, rows: 4, wide: true, pf: { kind: "did", get: function() {
            return { title: S.firstJob.role, did: S.firstJob.did, company: S.firstJob.company };
          } } })])]));
        }
      }
      mount(head(S.imported ? "Check your details" : "About you", S.imported ? "" : "Just the basics. AI can polish the rest.", [true, true, false, false]), kids, foot({ label: "Continue", fn: function() {
        if (!D.name.trim()) {
          say("Add your name to continue.");
          return;
        }
        D.location = TK.geo.compose(D.addr) || D.location;
        var fj = S.firstJob;
        if (!S.imported && (fj.role || fj.company || fj.did) && !D.exp.length) D.exp.push({ role: fj.role.trim(), company: fj.company.trim(), dates: fj.dates.trim(), bullets: lines(fj.did).join("\n") });
        go(guest ? "look" : "target");
      } }));
    }
    function target() {
      var t = field("Job you're aiming for (optional)", "target", { src: S, ph: "e.g. Executive Assistant", wide: true });
      var jd = field("Paste the job description (optional)", "jd", { src: S, rows: 5, wide: true });
      var left = o.plan && o.plan.guided ? o.plan.guided.left : null;
      mount(head("Let AI polish it", "Tell us the job you want and AI will fix grammar, strengthen your bullets and suggest skills that recruiters look for. You review every change.", [true, true, true, false]), [h("div", { className: "rw-grid" }, [t, jd]), left !== null ? h("p", { className: "small muted", text: left + " " + T("AI helps left today") }) : null], foot({ label: "Improve with AI", fn: improve }, { label: "Skip, choose the look", fn: function() {
        go("look");
      } }));
    }
    function improve() {
      busy("Improving your resume…", "Fixing grammar, strengthening bullets and finding skills to add.");
      TK.api("/api/worker/resume/improve", { method: "POST", body: { resume: D, lang: r.lang, target: S.target || D.title, description: S.jd } }).then(function(j) {
        S.busy = false;
        S.imp = j;
        S.accept = { summary: true, jobs: {} };
        S.picked = {};
        S.skillPage = 0;
        if (o.plan && o.plan.guided && typeof j.left === "number") o.plan.guided.left = j.left;
        go("review");
      }, function(e) {
        failed(e && e.message || "The AI helper couldn't answer.");
      });
    }
    function review() {
      var j = S.imp, kids = [];
      function pair(title, before, after, on, set) {
        var same = String(before || "").trim() === String(after || "").trim();
        if (same) return null;
        return h("div", { className: "rw-diff" }, [h("label", { className: "rw-ck" }, [h("input", { type: "checkbox", checked: on ? "checked" : null, onchange: function() {
          set(this.checked);
        } }), h("strong", { text: T(title) })]), before ? h("div", { className: "rw-before" }, [h("span", { className: "rw-tag", text: T("Before") }), h("p", { className: "rw-pre", text: before })]) : null, h("div", { className: "rw-after" }, [h("span", { className: "rw-tag is-new", text: T("Improved") }), h("p", { className: "rw-pre", text: after })])]);
      }
      var s = pair("Summary", D.summary, j.summary, S.accept.summary, function(v) {
        S.accept.summary = v;
      });
      if (s) kids.push(s);
      (D.exp || []).slice(0, 6).forEach(function(e, i) {
        if (S.accept.jobs[i] === void 0) S.accept.jobs[i] = true;
        var p = pair([e.role, e.company].filter(Boolean).join(" — ") || T("Experience"), lines(e.bullets).map(function(x) {
          return "• " + x;
        }).join("\n"), lines(j.exp[i] && j.exp[i].bullets).map(function(x) {
          return "• " + x;
        }).join("\n"), S.accept.jobs[i], function(v) {
          S.accept.jobs[i] = v;
        });
        if (p) kids.push(p);
      });
      if (!kids.length) kids.push(h("p", { className: "rw-sub", text: T("Your wording already reads well. No changes needed.") }));
      kids.unshift(h("p", { className: "rw-note", text: T("AI suggestion. Keep only what is true: untick anything that is not.") }));
      mount(head("Review the improvements", "", [true, true, true, false]), kids, foot({ label: "Continue", fn: function() {
        if (S.accept.summary && j.summary) D.summary = j.summary;
        (D.exp || []).slice(0, 6).forEach(function(e, i) {
          if (S.accept.jobs[i] && j.exp[i] && j.exp[i].bullets) e.bullets = j.exp[i].bullets;
        });
        go(j.core && j.core.length || j.optional && j.optional.length ? "skills" : "look");
      } }));
    }
    function skills() {
      var j = S.imp, pages = [["Add must-have skills", "These skills are usually expected for this kind of role and aren't on your resume yet.", j.core || []], ["Add optional skills", "Nice-to-have skills that aren't on your resume yet.", j.optional || []]].filter(function(p) {
        return p[2].length;
      });
      var pg = Math.min(S.skillPage, pages.length - 1), cur = pages[pg];
      var chips = h("div", { className: "rw-chips", role: "group", "aria-label": T(cur[0]) }, cur[2].map(function(sk) {
        var on = !!S.picked[sk];
        return h("button", { type: "button", className: "rw-chip" + (on ? " is-on" : ""), "aria-pressed": String(on), onclick: function() {
          S.picked[sk] = !S.picked[sk];
          this.classList.toggle("is-on", S.picked[sk]);
          this.setAttribute("aria-pressed", String(S.picked[sk]));
        } }, [h("span", { "aria-hidden": "true", text: on ? "✓" : "+" }), " " + sk]);
      }));
      var lastPage = pg === pages.length - 1;
      var dots = h("div", { className: "rw-pager", "aria-hidden": "true" }, pages.map(function(_, i) {
        return h("span", { className: i === pg ? "is-on" : "" });
      }));
      mount(head(cur[0], cur[1]), [h("p", { className: "rw-sec", text: T("Select the skills you want to add. Only add ones that are true for you.") }), chips, pages.length > 1 ? dots : null], foot({ label: "Continue", fn: function() {
        if (!lastPage) {
          S.skillPage = pg + 1;
          draw();
          return;
        }
        var add = Object.keys(S.picked).filter(function(k) {
          return S.picked[k];
        });
        var have = lines(D.skills).map(function(x) {
          return x.toLowerCase();
        });
        D.skills = lines(D.skills).concat(add.filter(function(x) {
          return have.indexOf(x.toLowerCase()) < 0;
        })).join("\n");
        go("look");
      } }));
    }
    function look() {
      var preview = Object.assign({}, r, D, { lang: r.lang });
      var empty = !(D.exp || []).length;
      var grid = h("div", { className: "rw-tpls", role: "radiogroup", "aria-label": T("Resume template") }, kit.TEMPLATES.map(function(t) {
        var copy = Object.assign({}, preview, { template: t.id, layout: S.accent && o.pro ? { accent: S.accent } : void 0 });
        var mini = h("span", { className: "rv-mini rw-mini" }, [kit.buildPage(copy, empty ? Object.assign({}, kit.SAMPLE, { lang: r.lang }, D.name ? { name: D.name, title: D.title || kit.SAMPLE.title, headline: D.title || kit.SAMPLE.headline } : {}) : copy, { pro: true })]);
        return h("button", { type: "button", role: "radio", "aria-checked": String(S.tpl === t.id), className: "rw-tpl" + (S.tpl === t.id ? " is-on" : ""), onclick: function() {
          S.tpl = t.id;
          draw();
        } }, [mini, h("span", { className: "rv-tpl-name", text: T(t.name) })]);
      }));
      var sw = h("div", { className: "rv-accents", role: "radiogroup", "aria-label": T("Accent color") }, kit.ACCENTS.map(function(c) {
        return h("button", { type: "button", role: "radio", "aria-label": c, "aria-checked": String(S.accent === c), className: "rv-sw" + (S.accent === c ? " is-on" : ""), style: "background:" + c, onclick: function() {
          if (!o.pro) {
            TK.toast("Accent colors are part of Specialist Pro.", "error");
            return;
          }
          S.accent = c;
          draw();
        } });
      }));
      mount(head("Choose how it looks", "Pick a template. You can change it any time.", [true, true, true, true]), [grid, h("div", { className: "rv-accent-row" }, [h("span", { className: "small muted", text: T("Accent color") + (o.pro ? "" : " · Pro") }), sw])], foot({ label: "Finish and edit", fn: finish }));
      [].forEach.call(card.querySelectorAll(".rw-mini"), function(m) {
        var pg = m.firstChild, k = (m.clientWidth || 100) / 794;
        if (pg) pg.style.transform = "scale(" + k + ")";
      });
    }
    function finish() {
      var keep = { id: r.id, label: r.label, lang: r.lang, layout: r.layout };
      Object.keys(D).forEach(function(k) {
        r[k] = D[k];
      });
      r.template = S.tpl || r.template;
      if (S.accent && o.pro) {
        r.layout = r.layout || {};
        r.layout.accent = S.accent;
      }
      if (!r.headline && r.title) r.headline = r.title;
      r.id = keep.id;
      r.label = keep.label;
      o.persist();
      close(true);
    }
    var VIEWS = { start, upload, basics, target, review, skills, look };
    function draw() {
      S.busy = false;
      (VIEWS[S.step] || start)();
    }
    draw();
  };
})();
