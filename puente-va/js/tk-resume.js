(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var BASE_ORDER = ["summary", "exp", "edu", "certs", "skills", "tools", "lang"];
  var TEMPLATES = [{ id: "modern", name: "Modern Single-Column", cols: "one", accent: "#1f6f6a", font: "sans", order: BASE_ORDER }, { id: "exec", name: "Executive Two-Column", cols: "side-r", accent: "#1f3a5f", font: "serif", side: ["skills", "tools", "lang", "edu", "certs"], order: BASE_ORDER }, { id: "harvard", name: "Classic Harvard", cols: "one", accent: "#111111", font: "times", order: ["edu", "exp", "summary", "certs", "skills", "tools", "lang"] }, { id: "tech", name: "Minimalist Tech", cols: "one", accent: "#2b2b2b", font: "sans", order: ["summary", "skills", "tools", "exp", "edu", "certs", "lang"] }, { id: "sidebar", name: "Creative Sidebar", cols: "side-l", accent: "#6b3fa0", font: "sans", side: ["skills", "tools", "lang", "edu", "certs"], order: BASE_ORDER }, { id: "academic", name: "Academic CV", cols: "one", accent: "#7a1f2b", font: "serif", order: ["edu", "summary", "exp", "certs", "skills", "tools", "lang"], cv: true }, { id: "remote", name: "Remote VA Specialist", cols: "one", accent: "#1f6f6a", font: "sans", order: ["summary", "skills", "tools", "exp", "lang", "edu", "certs"], strip: true }, { id: "compact", name: "Compact 1-Page", cols: "one", accent: "#1f4f8f", font: "sans", order: BASE_ORDER, compact: true }, { id: "bold", name: "Bold Header", cols: "one", accent: "#c2572e", font: "sans", order: BASE_ORDER }, { id: "grid", name: "Clean Grid", cols: "grid", accent: "#2f7a3d", font: "sans", side: ["skills", "tools", "lang", "edu", "certs"], order: BASE_ORDER }];
  var OLD_TEMPLATE = { classic: "harvard", modern: "modern", sidebar: "sidebar", bold: "bold", elegant: "exec", minimal: "tech" };
  var FONTS = { sans: ["Clean sans", "'Helvetica Neue', Helvetica, Arial, sans-serif"], serif: ["Georgia serif", "Georgia, 'Times New Roman', serif"], times: ["Times", "'Times New Roman', Times, serif"], calibri: ["Calibri", "Calibri, Carlito, 'Segoe UI', Arial, sans-serif"], verdana: ["Verdana", "Verdana, Geneva, sans-serif"], garamond: ["Garamond", "Garamond, 'EB Garamond', Georgia, serif"] };
  var ACCENTS = ["#1f6f6a", "#1f4f8f", "#1f3a5f", "#7a1f2b", "#c2572e", "#2f7a3d", "#6b3fa0", "#222222"];
  var MARGINS = { narrow: ["Narrow", 10], normal: ["Normal", 16], wide: ["Wide", 22] };
  var SPACING = { tight: ["Tight", 0.75], normal: ["Normal", 1], relaxed: ["Relaxed", 1.3] };
  var HEADS = { en: { summary: "Summary", exp: "Experience", edu: "Education", certs: "Training & certificates", skills: "Skills", tools: "Tools & software", lang: "Languages", cv: "Curriculum Vitae", avail: "Available", rate: "Rate" }, es: { summary: "Resumen", exp: "Experiencia", edu: "Educación", certs: "Formación y certificados", skills: "Habilidades", tools: "Herramientas y software", lang: "Idiomas", cv: "Currículum Vitae", avail: "Disponibilidad", rate: "Tarifa" } };
  var SAMPLE = { name: "Alex Rivera", title: "Estimating Assistant", headline: "Estimating Assistant | Quantity takeoffs in PlanSwift & Bluebeam | English–Spanish", email: "alex.rivera@example.com", phone: "+63 900 000 0000", location: "Manila, Philippines (remote)", linkedin: "linkedin.com/in/alexrivera", hours: "8:00 AM – 5:00 PM US Pacific", rate: "$9/hr", summary: "Bilingual estimating assistant with 3 years of takeoff and bid-prep experience for US contractors. Fast, accurate and comfortable working US hours.", exp: [{ role: "Estimating Assistant", company: "Westline Builders (remote)", dates: "2023 – Present", bullets: "Completed quantity takeoffs for drywall, framing and concrete on 40+ projects.\nBuilt material lists and requested supplier quotes.\nReviewed plans and specs to define scope and pre-bid questions." }, { role: "Office Assistant", company: "Casa Verde Construction", dates: "2021 – 2023", bullets: "Kept bid calendars, RFIs and submittal logs up to date.\nTranslated scopes and emails between English and Spanish." }], education: "BS Civil Engineering (undergraduate), 2021", certs: "OSHA 10 awareness course\nPlanSwift fundamentals", skills: "Quantity takeoffs\nBid preparation\nRFI and submittal logs\nEnglish–Spanish translation", tools: "PlanSwift · Bluebeam · Excel · QuickBooks", languages: "English — fluent · Spanish — conversational", custom: [] };
  function lines(s) {
    return String(s || "").split("\n").map(function(x) {
      return x.trim();
    }).filter(Boolean);
  }
  function newResume(label, from) {
    var r = Object.assign({ exp: [], skills: "", tools: "", custom: [], lang: "en" }, from || {});
    r.id = TK.uid();
    r.label = label || "My resume";
    if (!OLD_TEMPLATE[r.template] && !TEMPLATES.some(function(t) {
      return t.id === r.template;
    })) r.template = "modern";
    r.template = OLD_TEMPLATE[r.template] || r.template;
    r.exp = (r.exp || []).map(function(e) {
      return Object.assign({}, e);
    });
    r.custom = (r.custom || []).map(function(c) {
      return Object.assign({ id: TK.uid() }, c);
    });
    return r;
  }
  function activeOf(state) {
    var list = state.resumes || [];
    return list.filter(function(r) {
      return r.id === state.activeResume;
    })[0] || list[0];
  }
  TK.resumeInit = function(state) {
    if (!Array.isArray(state.resumes) || !state.resumes.length) {
      var old = Object.prototype.hasOwnProperty.call(state, "resume") ? state.resume : null;
      var first = newResume("My resume", old && typeof old === "object" ? old : {});
      state.resumes = [first];
      state.activeResume = first.id;
    }
    state.resumes.forEach(function(r) {
      r.exp = r.exp || [];
      r.custom = r.custom || [];
      if (OLD_TEMPLATE[r.template]) r.template = OLD_TEMPLATE[r.template];
      if (!r.template) r.template = "modern";
      if (!r.lang) r.lang = "en";
    });
    if (!state.resumes.some(function(r) {
      return r.id === state.activeResume;
    })) state.activeResume = state.resumes[0].id;
    try {
      delete state.resume;
    } catch (e) {
    }
    Object.defineProperty(state, "resume", { configurable: true, enumerable: false, get: function() {
      return activeOf(state);
    }, set: function(v) {
      if (v && v !== activeOf(state)) Object.assign(activeOf(state), v);
    } });
  };
  var planP = null;
  function loadPlan() {
    if (!planP) planP = TK.api("/api/worker/plan").then(function(p) {
      return p;
    }, function() {
      return { tier: "free", pro: false, demo: false, enhance: { on: false } };
    });
    return planP;
  }
  function demoMode() {
    try {
      return sessionStorage.getItem("pv-resume-demo") || "";
    } catch (e) {
      return "";
    }
  }
  function setDemoMode(v) {
    try {
      sessionStorage.setItem("pv-resume-demo", v);
    } catch (e) {
    }
  }
  function isPro(plan) {
    return plan.demo && demoMode() ? demoMode() === "pro" : !!plan.pro;
  }
  function layoutOf(r, pro, tpl) {
    var L = pro && r.layout ? r.layout : {};
    return { font: FONTS[L.font] ? L.font : tpl.font, accent: L.accent || tpl.accent, margin: MARGINS[L.margin] ? L.margin : "normal", spacing: SPACING[L.spacing] ? L.spacing : "normal", order: L.order && L.order.length ? L.order : null };
  }
  function sectionIds(r, tpl, L) {
    var base = L.order && L.order.length ? L.order.slice() : tpl.order.slice();
    ["summary", "exp", "edu", "certs", "skills", "tools", "lang"].forEach(function(id) {
      if (base.indexOf(id) < 0) base.push(id);
    });
    (r.custom || []).forEach(function(c) {
      if (base.indexOf("c:" + c.id) < 0) base.push("c:" + c.id);
    });
    return base.filter(function(id) {
      return id.indexOf("c:") !== 0 || (r.custom || []).some(function(c) {
        return "c:" + c.id === id;
      });
    });
  }
  function buildPage(r, d, o) {
    var tpl = TEMPLATES.filter(function(t) {
      return t.id === r.template;
    })[0] || TEMPLATES[0];
    var L = layoutOf(r, o.pro, tpl), H = HEADS[d.lang === "es" ? "es" : "en"];
    var page = h("div", { className: "rv-page rv-t-" + tpl.id + " rv-cols-" + tpl.cols + (tpl.compact ? " is-compact" : ""), "data-no-translate": "", style: "--rv-accent:" + L.accent + ";--rv-font:" + FONTS[L.font][1] + ";--rv-margin:" + Math.round(MARGINS[L.margin][1] * 3.78) + "px;--rv-gap:" + SPACING[L.spacing][1] });
    if (o.print) page.classList.add("rv-printcopy");
    if (r.align && r.align.p) page.setAttribute("data-al-p", r.align.p);
    if (r.align && r.align.b) page.setAttribute("data-al-b", r.align.b);
    var contact = [d.email, d.phone, d.location, d.linkedin].filter(Boolean).join("  ·  ");
    var head = h("header", { className: "rv-head" }, [tpl.cv ? h("p", { className: "rv-cvlabel", text: H.cv }) : null, h("h1", { text: d.name || "Your Name" }), d.headline || d.title ? h("p", { className: "rv-title", text: d.headline || d.title }) : null, contact ? h("p", { className: "rv-contact", text: contact }) : null]);
    var avail = [d.hours ? H.avail + ": " + d.hours : "", d.rate ? H.rate + ": " + d.rate : ""].filter(Boolean).join("   ·   ");
    var strip = tpl.strip && (avail || d.languages) ? h("p", { className: "rv-strip", text: [avail, d.languages].filter(Boolean).join("   ·   ") }) : null;
    function sec(id, title, content, cls) {
      return h("section", { className: "rv-sec rv-sec-" + id + (cls ? " " + cls : "") }, [h("h2", { text: title }), content]);
    }
    var blocks = {};
    if (d.summary) blocks.summary = sec("summary", H.summary, h("p", { text: d.summary }), "rv-wide");
    if ((d.exp || []).length) {
      var box = h("div", {}, (d.exp || []).map(function(e) {
        var bl = lines(e.bullets);
        return h("div", { className: "rv-job" }, [h("p", { className: "rv-jobhead" }, [h("strong", { text: [e.role, e.company].filter(Boolean).join(" — ") }), e.dates ? h("span", { className: "rv-dates", text: e.dates }) : null]), bl.length ? h("ul", {}, bl.map(function(x) {
          return h("li", { text: x.replace(/^[-•*]\s*/, "") });
        })) : null]);
      }));
      blocks.exp = sec("exp", H.exp, box, "rv-wide");
    }
    if (d.education) blocks.edu = sec("edu", H.edu, h("p", { className: "rv-pre", text: d.education }));
    if (d.certs) blocks.certs = sec("certs", H.certs, h("p", { className: "rv-pre", text: d.certs }));
    var sk = lines(d.skills);
    if (sk.length) blocks.skills = sec("skills", H.skills, h("ul", { className: "rv-skills" }, sk.map(function(x) {
      return h("li", { text: x });
    })));
    if (d.tools) blocks.tools = sec("tools", H.tools, h("p", { text: d.tools }));
    if (d.languages && !tpl.strip) blocks.lang = sec("lang", H.lang, h("p", { text: d.languages }));
    (d.custom || []).forEach(function(c) {
      if (c.title || c.body) blocks["c:" + c.id] = sec("custom", c.title || "Section", h("p", { className: "rv-pre", text: c.body || "" }), "rv-wide");
    });
    var order = sectionIds(r, tpl, L), side = h("aside", { className: "rv-side" }), main = h("div", { className: "rv-main" });
    order.forEach(function(id) {
      if (!blocks[id]) return;
      (tpl.side && tpl.side.indexOf(id) >= 0 ? side : main).appendChild(blocks[id]);
    });
    var body = h("div", { className: "rv-body" }, tpl.cols === "side-l" ? [side, main] : [main, side]);
    if (tpl.cols === "one" || !side.children.length) side.hidden = true;
    page.appendChild(head);
    if (strip) page.appendChild(strip);
    page.appendChild(body);
    if (!o.pro) {
      page.classList.add("has-wm");
      page.appendChild(h("footer", { className: "rv-wm", text: "Created with Puente VA" }));
    }
    return page;
  }
  var LETTER_STYLES = [["classic", "Classic"], ["modern", "Modern"], ["executive", "Executive"], ["minimal", "Minimal"], ["bold", "Bold"], ["soft", "Friendly"]];
  function buildLetter(r, d, o) {
    var tpl = TEMPLATES.filter(function(t) {
      return t.id === r.template;
    })[0] || TEMPLATES[0];
    var L = layoutOf(r, o.pro, tpl), c = d.cover || {}, es = d.lang === "es";
    var page = h("div", { className: "rv-page rv-letter rv-ls-" + (LETTER_STYLES.some(function(x) {
      return x[0] === c.style;
    }) ? c.style : "classic"), "data-no-translate": "", style: "--rv-accent:" + L.accent + ";--rv-font:" + FONTS[L.font][1] + ";--rv-margin:" + Math.round(MARGINS[L.margin][1] * 3.78) + "px" });
    if (o.print) page.classList.add("rv-printcopy");
    var me = [d.name, d.location, d.email, d.phone].filter(Boolean);
    var date = (/* @__PURE__ */ new Date()).toLocaleDateString(es ? "es" : "en-US", { year: "numeric", month: "long", day: "numeric" });
    page.appendChild(h("div", { className: "rv-l-from" }, me.map(function(x, i) {
      return h("p", { className: i === 0 ? "rv-l-name" : "", text: x });
    })));
    page.appendChild(h("p", { className: "rv-l-date", text: date }));
    if (c.company) page.appendChild(h("p", { className: "rv-l-to", text: c.company }));
    page.appendChild(h("h2", { className: "rv-l-subj", text: (es ? "Solicitud para " : "Application for ") + (c.role || d.title || (es ? "el puesto" : "the role")) }));
    page.appendChild(h("p", { text: es ? "Estimado equipo de contratación:" : "Dear Hiring Manager," }));
    String(c.body || "").split(/\n{2,}/).filter(function(x) {
      return x.trim();
    }).forEach(function(para) {
      page.appendChild(h("p", { className: "rv-pre", text: para.trim() }));
    });
    page.appendChild(h("p", { className: "rv-l-close", text: es ? "Atentamente," : "Sincerely," }));
    page.appendChild(h("p", { className: "rv-l-sign", text: d.name || "" }));
    if (!o.pro) {
      page.classList.add("has-wm");
      page.appendChild(h("footer", { className: "rv-wm", text: "Created with Puente VA" }));
    }
    if (r.align && r.align.p) page.setAttribute("data-al-p", r.align.p);
    return page;
  }
  function letterText(r) {
    var c = r.cover || {}, es = r.lang === "es";
    return [[r.name, r.location, r.email, r.phone].filter(Boolean).join("\n"), "", c.company || "", "", (es ? "Solicitud para " : "Application for ") + (c.role || r.title || ""), "", es ? "Estimado equipo de contratación:" : "Dear Hiring Manager,", "", c.body || "", "", es ? "Atentamente," : "Sincerely,", r.name || ""].join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function resumeText(r) {
    var H = HEADS[r.lang === "es" ? "es" : "en"], out = [];
    out.push(r.name || "", r.headline || r.title || "", [r.email, r.phone, r.location, r.linkedin].filter(Boolean).join(" · "), "");
    if (r.summary) out.push(H.summary.toUpperCase(), r.summary, "");
    if ((r.exp || []).length) {
      out.push(H.exp.toUpperCase());
      r.exp.forEach(function(e) {
        out.push([e.role, e.company].filter(Boolean).join(" — ") + (e.dates ? " (" + e.dates + ")" : ""));
        lines(e.bullets).forEach(function(b) {
          out.push("- " + b.replace(/^[-•*]\s*/, ""));
        });
        out.push("");
      });
    }
    if (r.education) out.push(H.edu.toUpperCase(), r.education, "");
    if (r.certs) out.push(H.certs.toUpperCase(), r.certs, "");
    if (r.skills) out.push(H.skills.toUpperCase(), lines(r.skills).join(", "), "");
    if (r.tools) out.push(H.tools.toUpperCase(), r.tools, "");
    if (r.languages) out.push(H.lang.toUpperCase(), r.languages, "");
    (r.custom || []).forEach(function(c) {
      if (c.title || c.body) out.push(String(c.title || "").toUpperCase(), c.body || "", "");
    });
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function isEmpty(r) {
    return !String(r.name || "").trim() && !(r.exp || []).length && !String(r.summary || "").trim();
  }
  TK.resumeBuilder = function(ctx) {
    var body = ctx.body, state = ctx.state, persist = ctx.persist, prof = ctx.prof;
    body.appendChild(h("p", { className: "muted", text: T("Loading…") }));
    loadPlan().then(function(plan) {
      TK.clear(body);
      render(body, state, persist, prof, plan, !!ctx.coverOnly);
    });
  };
  function render(body, state, persist, prof, plan, coverOnly) {
    var r = activeOf(state), pro = isPro(plan);
    var host = h("div", { className: "rv-host" }), stage = h("div", { className: "rv-stage" }, [host]);
    var openKeys = TK.resumeOpen || (TK.resumeOpen = { personal: true });
    var applyJob = null;
    try {
      var aj = JSON.parse(localStorage.getItem("pv_apply_job") || "null");
      if (aj && aj.url && aj.title && Date.now() - aj.at < 6 * 3600 * 1e3) applyJob = aj;
    } catch (e) {
      applyJob = null;
    }
    if (applyJob) {
      r.cover = r.cover || { company: "", role: "", jd: "", body: "" };
      if (r.cover.jobUrl !== applyJob.url) {
        r.cover.jobUrl = applyJob.url;
        r.cover.company = applyJob.company || "";
        r.cover.role = applyJob.title;
        r.cover.jd = applyJob.blurb || "";
        r.cover.body = "";
        persist();
      }
    }
    function fit() {
      var page = host.firstChild;
      if (!page) return;
      var w = stage.clientWidth || 794, k = Math.min(1, w / 794);
      host.style.transform = "scale(" + k + ")";
      stage.style.height = Math.round(Math.max(page.offsetHeight, 1123) * k) + "px";
    }
    function content() {
      return isEmpty(r) ? Object.assign({}, SAMPLE, { lang: r.lang }) : r;
    }
    var drawT = null;
    var mode = coverOnly ? "cover" : "resume";
    function draw() {
      TK.clear(host);
      host.appendChild(mode === "cover" ? buildLetter(r, r, { pro }) : buildPage(r, content(), { pro }));
      host.classList.toggle("is-sample", mode === "resume" && isEmpty(r));
      fit();
      clearTimeout(drawT);
      drawT = setTimeout(function() {
        drawMinis();
        drawLetterMinis();
      }, 350);
    }
    if (window.ResizeObserver) new ResizeObserver(fit).observe(stage);
    else window.addEventListener("resize", fit);
    function save() {
      persist();
      draw();
    }
    function field(label, key, opts) {
      return TK.field(label, r[key], function(v) {
        r[key] = v;
        save();
      }, opts);
    }
    function withPf(node, kind, get, apply) {
      var inp = node.querySelector("input, textarea"), lab = node.querySelector(".tk-label");
      var btn = TK.geo.puentefy({ kind, lang: function() {
        return r.lang;
      }, get, apply: function(v) {
        apply(v);
        if (inp) inp.value = v;
        save();
      } });
      if (inp) inp.addEventListener("input", function() {
        if (btn.classList.contains("is-undo")) {
          btn.classList.remove("is-undo", "is-done");
          btn.textContent = "✦ " + T("Puente-fy");
        }
      });
      if (lab) {
        lab.classList.add("pf-row");
        lab.appendChild(btn);
      }
      return node;
    }
    if (!r.addr) r.addr = TK.geo.guess(r.location) || {};
    function addrBlock() {
      return TK.geo.block(r.addr, function() {
        r.location = TK.geo.compose(r.addr) || r.location;
        save();
      }, { cls: "", wrap: function(label, el, wide) {
        return h("label", { className: "tk-field" + (wide ? " tk-field-wide" : "") }, [h("span", { className: "tk-label", text: T(label) }), el]);
      } });
    }
    function firstDid() {
      return r.exp[0] ? String(r.exp[0].bullets || "") : "";
    }
    var bar = h("div", { className: "rv-bar" });
    function drawBar() {
      TK.clear(bar);
      var sel = h("select", { className: "rv-sel", "aria-label": T("Saved resumes"), onchange: function() {
        state.activeResume = this.value;
        persist();
        TK.go("#career/resume");
      } }, state.resumes.map(function(x, i) {
        return h("option", { value: x.id, selected: x.id === r.id ? "selected" : null, text: x.label || "Resume " + (i + 1) });
      }));
      bar.appendChild(sel);
      bar.appendChild(TK.btn("+ New", function() {
        if (!pro && state.resumes.length >= 1) {
          upgrade("The free plan keeps 1 saved resume.");
          return;
        }
        var n = newResume("Resume " + (state.resumes.length + 1), { template: r.template, lang: r.lang });
        state.resumes.push(n);
        state.activeResume = n.id;
        persist();
        TK.go("#career/resume");
      }, "btn btn-secondary btn-sm" + (!pro && state.resumes.length >= 1 ? " is-locked" : "")));
      bar.appendChild(TK.btn("Duplicate", function() {
        if (!pro && state.resumes.length >= 1) {
          upgrade("The free plan keeps 1 saved resume.");
          return;
        }
        var n = newResume((r.label || "Resume") + " (copy)", JSON.parse(JSON.stringify(r)));
        n.layout = r.layout ? JSON.parse(JSON.stringify(r.layout)) : void 0;
        state.resumes.push(n);
        state.activeResume = n.id;
        persist();
        TK.go("#career/resume");
      }, "btn btn-secondary btn-sm" + (!pro && state.resumes.length >= 1 ? " is-locked" : "")));
      bar.appendChild(TK.btn("Rename", function() {
        var v = window.prompt(T("Name this resume"), r.label || "");
        if (v === null) return;
        r.label = v.trim().slice(0, 60) || r.label;
        persist();
        drawBar();
      }, "btn btn-secondary btn-sm"));
      if (state.resumes.length > 1) bar.appendChild(TK.btn("Delete", function() {
        if (!window.confirm(T("Delete this resume? This can't be undone."))) return;
        state.resumes = state.resumes.filter(function(x) {
          return x.id !== r.id;
        });
        state.activeResume = state.resumes[0].id;
        persist();
        TK.go("#career/resume");
      }, "btn btn-secondary btn-sm"));
      if (!pro) bar.appendChild(h("span", { className: "rv-limit small muted" }, ["1 / 1 " + T("saved resume on Free") + " · ", h("a", { href: "plans.html", text: T("Specialist Pro") + " ›" })]));
    }
    function upgrade(msg) {
      TK.toast(T(msg) + " " + T("Specialist Pro unlocks this."), "error");
    }
    var minis = h("div", { className: "rv-tpls", role: "radiogroup", "aria-label": T("Resume template") });
    function drawMinis() {
      TK.clear(minis);
      TEMPLATES.forEach(function(t) {
        var copy = Object.assign({}, r, { template: t.id });
        var mini = h("span", { className: "rv-mini" }, [buildPage(copy, content(), { pro: true })]);
        minis.appendChild(h("button", { type: "button", role: "radio", "aria-checked": String(r.template === t.id), className: "rv-tpl" + (r.template === t.id ? " is-on" : ""), onclick: function() {
          r.template = t.id;
          persist();
          draw();
        }, title: t.name }, [mini, h("span", { className: "rv-tpl-name", text: T(t.name) })]));
      });
    }
    var letterMinis = h("div", { className: "rv-tpls", role: "radiogroup", "aria-label": T("Letter style") });
    function drawLetterMinis() {
      TK.clear(letterMinis);
      var sample = r.cover && r.cover.body ? r : Object.assign({}, r, { cover: Object.assign({}, r.cover || {}, { body: "I am writing to apply for this position. My experience and skills fit the role well, and I would welcome the chance to talk.\n\nThank you for your time and consideration." }) });
      LETTER_STYLES.forEach(function(t) {
        var copy = Object.assign({}, sample, { cover: Object.assign({}, sample.cover, { style: t[0] }) });
        var mini = h("span", { className: "rv-mini" }, [buildLetter(copy, isEmpty(r) ? Object.assign({}, SAMPLE, { lang: r.lang, cover: copy.cover }) : copy, { pro: true })]);
        var on = (r.cover && r.cover.style || "classic") === t[0];
        letterMinis.appendChild(h("button", { type: "button", role: "radio", "aria-checked": String(on), className: "rv-tpl" + (on ? " is-on" : ""), title: t[1], onclick: function() {
          r.cover = r.cover || {};
          r.cover.style = t[0];
          save();
        } }, [mini, h("span", { className: "rv-tpl-name", text: T(t[1]) })]));
      });
    }
    function fold(key, title, nodes, locked) {
      var d = h("details", { className: "tk-card rv-fold" + (locked ? " is-locked" : ""), open: openKeys[key] ? "open" : null }, [h("summary", {}, [T(title), locked ? h("span", { className: "rv-pro", text: "Pro" }) : null])].concat(nodes));
      d.addEventListener("toggle", function() {
        openKeys[key] = d.open;
      });
      return d;
    }
    var expBox = h("div");
    function drawExp() {
      TK.clear(expBox);
      r.exp.forEach(function(e, i) {
        var bl = String(e.bullets || "").split("\n");
        var list = h("div", { className: "rv-bullets" });
        function setBullets() {
          e.bullets = bl.filter(function(x) {
            return x.trim();
          }).join("\n");
        }
        function drawBullets() {
          TK.clear(list);
          bl.forEach(function(b, bi) {
            var row = h("div", { className: "rv-brow" });
            var inp = h("textarea", { rows: "2", className: "rv-bin", value: b, placeholder: T("What you did (start with a verb)"), oninput: function() {
              bl[bi] = this.value;
              setBullets();
              save();
            } });
            var ai = h("button", { type: "button", className: "rv-ai" + (pro ? "" : " is-locked"), title: pro ? T("Improve this bullet with AI") : T("AI Bullet Enhancer is part of Specialist Pro"), text: "✦ " + T("Enhance"), onclick: function() {
              if (!pro) {
                upgrade("The AI Bullet Enhancer is for Pro.");
                return;
              }
              var text = (bl[bi] || "").trim();
              if (text.length < 8) {
                TK.toast(T("Write the bullet first, then enhance it."), "error");
                return;
              }
              ai.disabled = true;
              ai.textContent = "✦ …";
              TK.api("/api/worker/resume/enhance", { method: "POST", body: { text, role: e.role, lang: r.lang } }).then(function(res) {
                ai.disabled = false;
                ai.textContent = "✦ " + T("Enhance");
                var sug = h("div", { className: "rv-sug" }, [h("p", { className: "small muted", text: T("AI suggestion. Check it is true before you use it.") }), h("p", { className: "rv-sugtext", text: res.text }), h("div", { className: "tk-add-row", style: "margin:0" }, [TK.btn("Use this", function() {
                  bl[bi] = res.text;
                  setBullets();
                  save();
                  drawBullets();
                }, "btn btn-primary btn-sm"), TK.btn("Dismiss", function() {
                  sug.remove();
                }, "btn btn-secondary btn-sm")])]);
                row.appendChild(sug);
              }, function(err) {
                ai.disabled = false;
                ai.textContent = "✦ " + T("Enhance");
                TK.toast(T(err.message || "The AI helper couldn't answer."), "error");
              });
            } });
            row.appendChild(inp);
            row.appendChild(h("div", { className: "rv-bact" }, [ai, h("button", { type: "button", className: "rv-x", "aria-label": T("Remove bullet"), text: "✕", onclick: function() {
              bl.splice(bi, 1);
              setBullets();
              save();
              drawBullets();
            } })]));
            list.appendChild(row);
          });
          list.appendChild(TK.btn("+ Bullet", function() {
            bl.push("");
            drawBullets();
          }, "btn btn-secondary btn-sm"));
        }
        drawBullets();
        expBox.appendChild(h("div", { className: "tk-card rv-entry" }, [h("div", { className: "tk-form" }, [withPf(TK.field("Role", e.role, function(v) {
          e.role = v;
          save();
        }), "title", function() {
          return { title: e.role, did: e.bullets, company: e.company };
        }, function(v) {
          e.role = v;
        }), TK.field("Company", e.company, function(v) {
          e.company = v;
          save();
        }), TK.field("Dates", e.dates, function(v) {
          e.dates = v;
          save();
        }, { placeholder: "2025 – Present" })]), h("div", { className: "rv-didrow" }, [TK.geo.puentefy({ kind: "did", label: "Puente-fy what you did", lang: function() {
          return r.lang;
        }, get: function() {
          return { title: e.role, did: e.bullets, company: e.company };
        }, apply: function(v) {
          e.bullets = v;
          bl = String(v || "").split("\n");
          save();
          drawBullets();
        } })]), list, h("div", { className: "rv-ent-act" }, [i > 0 ? TK.btn("↑", function() {
          r.exp.splice(i - 1, 0, r.exp.splice(i, 1)[0]);
          save();
          drawExp();
        }, "btn btn-secondary btn-sm") : null, i < r.exp.length - 1 ? TK.btn("↓", function() {
          r.exp.splice(i + 1, 0, r.exp.splice(i, 1)[0]);
          save();
          drawExp();
        }, "btn btn-secondary btn-sm") : null, h("button", { type: "button", className: "btn-link btn-link-danger", text: T("Remove"), onclick: function() {
          r.exp.splice(i, 1);
          save();
          drawExp();
        } })])]));
      });
    }
    drawExp();
    var customBox = h("div");
    function drawCustom() {
      TK.clear(customBox);
      r.custom.forEach(function(c, i) {
        customBox.appendChild(h("div", { className: "tk-card rv-entry" }, [h("div", { className: "tk-form" }, [TK.field("Section title", c.title, function(v) {
          c.title = v;
          save();
        }, { placeholder: "Projects, Awards, Volunteering…" }), TK.field("Content", c.body, function(v) {
          c.body = v;
          save();
        }, { rows: 4, wide: true })]), h("button", { type: "button", className: "btn-link btn-link-danger", text: T("Remove section"), onclick: function() {
          r.custom.splice(i, 1);
          save();
          drawCustom();
        } })]));
      });
    }
    drawCustom();
    function layoutBox() {
      r.layout = r.layout || {};
      var L = layoutOf(r, true, TEMPLATES.filter(function(t) {
        return t.id === r.template;
      })[0] || TEMPLATES[0]);
      var box = h("div", { className: "rv-layout-box" + (pro ? "" : " is-locked") });
      if (!pro) box.appendChild(h("p", { className: "rv-lock" }, ["🔒 " + T("Margins, fonts, colours, spacing and section order are part of Specialist Pro."), " ", h("a", { href: "plans.html", text: T("See plans") + " ›" })]));
      function pick(label, key, opts, cur, fmt) {
        var sel = h("select", { disabled: pro ? null : "disabled", onchange: function() {
          r.layout[key] = this.value;
          save();
        } }, Object.keys(opts).map(function(k) {
          return h("option", { value: k, selected: k === cur ? "selected" : null, text: T(fmt(opts[k])) });
        }));
        return h("label", { className: "tk-field" }, [h("span", { className: "tk-label", text: T(label) }), sel]);
      }
      box.appendChild(h("div", { className: "tk-form" }, [pick("Font", "font", FONTS, L.font, function(x) {
        return x[0];
      }), pick("Margins", "margin", MARGINS, L.margin, function(x) {
        return x[0];
      }), pick("Spacing", "spacing", SPACING, L.spacing, function(x) {
        return x[0];
      })]));
      var sw = h("div", { className: "rv-accents", role: "radiogroup", "aria-label": T("Accent color") });
      ACCENTS.forEach(function(c) {
        sw.appendChild(h("button", { type: "button", role: "radio", disabled: pro ? null : "disabled", "aria-label": c, "aria-checked": String(L.accent === c), className: "rv-sw" + (L.accent === c ? " is-on" : ""), style: "background:" + c, onclick: function() {
          r.layout.accent = c;
          save();
          [].forEach.call(sw.children, function(n) {
            n.classList.toggle("is-on", n.getAttribute("aria-label") === c);
          });
        } }));
      });
      box.appendChild(h("div", { className: "rv-accent-row" }, [h("span", { className: "small muted", text: T("Accent color") }), sw]));
      var tpl = TEMPLATES.filter(function(t) {
        return t.id === r.template;
      })[0] || TEMPLATES[0];
      var ord = h("ol", { className: "rv-order" });
      function drawOrder() {
        TK.clear(ord);
        var ids = sectionIds(r, tpl, { order: r.layout.order });
        ids.forEach(function(id, i) {
          var title = id.indexOf("c:") === 0 ? (r.custom.filter(function(c) {
            return "c:" + c.id === id;
          })[0] || {}).title || "Custom section" : HEADS.en[id];
          ord.appendChild(h("li", {}, [h("span", { text: title }), h("span", { className: "rv-ordb" }, [h("button", { type: "button", "aria-label": T("Move up"), disabled: pro && i > 0 ? null : "disabled", text: "↑", onclick: function() {
            ids.splice(i - 1, 0, ids.splice(i, 1)[0]);
            r.layout.order = ids;
            save();
            drawOrder();
          } }), h("button", { type: "button", "aria-label": T("Move down"), disabled: pro && i < ids.length - 1 ? null : "disabled", text: "↓", onclick: function() {
            ids.splice(i + 1, 0, ids.splice(i, 1)[0]);
            r.layout.order = ids;
            save();
            drawOrder();
          } })])]));
        });
      }
      drawOrder();
      box.appendChild(h("p", { className: "tk-label", style: "margin:10px 0 4px", text: T("Section order") }));
      box.appendChild(ord);
      if (pro) box.appendChild(TK.btn("Reset layout", function() {
        delete r.layout;
        save();
        TK.go("#career/resume");
      }, "btn btn-secondary btn-sm"));
      return box;
    }
    function coverBox() {
      r.cover = r.cover || { company: "", role: "", jd: "", body: "" };
      var c = r.cover, wrap = h("div");
      function draw2() {
        TK.clear(wrap);
        var ta = TK.field("Letter", c.body, function(v) {
          c.body = v;
          save();
        }, { rows: 12, wide: true });
        var gen = h("button", { type: "button", className: "btn btn-primary btn-sm", text: "✦ " + T(c.body ? "Rewrite with AI" : "Write with AI"), onclick: function() {
          if (isEmpty(r)) {
            TK.toast("Fill in your resume first so the letter can use it.", "error");
            return;
          }
          if (!(c.role || r.title)) {
            TK.toast("Add the job you're applying for.", "error");
            return;
          }
          if (c.body && !window.confirm(T("Replace the current letter with a new one?"))) return;
          gen.disabled = true;
          gen.textContent = "✦ " + T("Writing…");
          fetch("/api/worker/resume/cover", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ resume: r, lang: r.lang, company: c.company, role: c.role || r.title, description: c.jd }) }).then(function(x) {
            return x.json().catch(function() {
              return {};
            }).then(function(j) {
              if (!x.ok) throw new Error(j.message || "The AI helper couldn't answer.");
              return j;
            });
          }).then(function(res) {
            c.body = res.body;
            save();
            draw2();
            TK.toast("Letter ready. Read it and keep only what is true.", "ok");
          }, function(e) {
            gen.disabled = false;
            gen.textContent = "✦ " + T("Write with AI");
            TK.toast(e && e.message || "The AI helper couldn't answer.", "error");
          });
        } });
        wrap.appendChild(h("div", { className: "tk-form" }, [TK.field("Company", c.company, function(v) {
          c.company = v;
          save();
        }), TK.field("Job you're applying for", c.role, function(v) {
          c.role = v;
          save();
        }, { placeholder: r.title || "" }), TK.field("Job description (optional, helps AI match it)", c.jd, function(v) {
          c.jd = v;
        }, { rows: 4, wide: true }), ta]));
        wrap.appendChild(h("p", { className: "tk-add-row", style: "margin:8px 0 0" }, [gen]));
        wrap.appendChild(h("p", { className: "small muted", text: T("AI suggestion. Check it is true before you send it.") }));
      }
      draw2();
      return wrap;
    }
    var fillBtn = TK.btn("Fill from my Puente VA profile", function() {
      var fm = prof && prof.form || {}, p = prof && prof.profile || {}, priv = prof && prof.private || {};
      if (!prof || prof.status === "none") {
        TK.toast("Create your Puente VA profile first.", "error");
        return;
      }
      r.name = r.name || priv.fullName || fm.full_name || "";
      r.email = r.email || priv.email || "";
      r.location = r.location || [fm.location, fm.in_philippines && fm.in_philippines.indexOf("Yes") === 0 ? "Philippines (remote)" : ""].filter(Boolean).join(", ");
      r.headline = r.headline || fm.profile_headline || "";
      r.rate = r.rate || fm.rate_expectation || "";
      r.hours = r.hours || fm.availability || "";
      r.tools = r.tools || (fm.tools || []).concat(fm.tools_other ? [fm.tools_other] : []).join(" · ");
      r.certs = r.certs || fm.certifications || "";
      r.languages = r.languages || ["English — " + (fm.english_level || "").split(":")[0], "Spanish — " + (fm.spanish_level || "").split(":")[0]].join(" · ");
      r.skills = r.skills || (p.pillars || []).join("\n");
      if (!r.exp.length && fm.experience) r.exp.push({ role: fm.profile_headline ? fm.profile_headline.split("|")[0].trim() : "", company: "", dates: "", bullets: fm.experience });
      persist();
      TK.go("#career/resume");
    }, "btn btn-primary btn-sm");
    var langSel = h("label", { className: "tk-field" }, [h("span", { className: "tk-label", text: T("Resume language") }), h("select", { onchange: function() {
      r.lang = this.value;
      save();
    } }, [h("option", { value: "en", selected: r.lang !== "es" ? "selected" : null, text: "English" }), h("option", { value: "es", selected: r.lang === "es" ? "selected" : null, text: "Español" })])]);
    var coverFold = fold("cover", "Cover letter", [coverBox()]);
    var edit = h("div", { className: "rv-edit" }, [fold("personal", "Personal", [h("p", { className: "tk-add-row", style: "margin:0 0 10px" }, [fillBtn]), h("div", { className: "tk-form" }, [field("Full name", "name"), withPf(field("Job title", "title"), "title", function() {
      return { title: r.title, did: firstDid(), company: r.exp[0] && r.exp[0].company };
    }, function(v) {
      r.title = v;
    }), field("Headline", "headline", { wide: true }), field("Email", "email"), field("Phone", "phone")].concat(addrBlock()).concat([field("LinkedIn / portfolio link", "linkedin"), field("Working hours (their time zone)", "hours", { placeholder: "8:00 AM – 5:00 PM US Pacific" }), field("Target rate", "rate"), langSel]))]), fold("summary", "Summary", [h("div", { className: "tk-form" }, [field("Summary (2–3 sentences)", "summary", { rows: 5, wide: true })])]), fold("exp", "Experience", [expBox, TK.btn("+ Experience", function() {
      r.exp.push({ role: "", company: "", dates: "", bullets: "" });
      save();
      drawExp();
    }, "btn btn-secondary btn-sm")]), fold("edu", "Education", [h("div", { className: "tk-form" }, [field("Education", "education", { rows: 3, wide: true }), field("Training & certificates", "certs", { rows: 3, wide: true })])]), fold("skills", "Skills", [h("div", { className: "tk-form" }, [field("Skills (one per line)", "skills", { rows: 5, wide: true }), field("Tools & software", "tools", { rows: 2, wide: true }), field("Languages", "languages", { wide: true })])]), coverFold, fold("custom", "Custom sections", [customBox, TK.btn("+ Section", function() {
      r.custom.push({ id: TK.uid(), title: "", body: "" });
      save();
      drawCustom();
    }, "btn btn-secondary btn-sm")]), fold("layout", "Layout", [layoutBox()], !pro)]);
    if (coverOnly) {
      openKeys.cover = true;
      coverFold.open = true;
      [].forEach.call(edit.children, function(n) {
        if (n !== coverFold && n.querySelector && !/Personal/i.test((n.querySelector("summary") || {}).textContent || "")) n.hidden = true;
      });
    }
    function doPrint(toPdf) {
      var letter = mode === "cover";
      if (letter ? !(r.cover && r.cover.body) : isEmpty(r)) {
        TK.toast(letter ? "Write your cover letter first, then print." : "Add your name or some experience first, then print.", "error");
        return;
      }
      var pg = (letter ? buildLetter : buildPage)(r, r, { pro, print: true });
      pg.classList.add("tk-print");
      var tpl = TEMPLATES.filter(function(t) {
        return t.id === r.template;
      })[0] || TEMPLATES[0];
      var mm = MARGINS[layoutOf(r, pro, tpl).margin][1];
      var st = h("style", { id: "rv-page-style" }, ["@page { size: A4; margin: " + mm + "mm; }"]);
      var oldTitle = document.title, topDoc = null, oldTop = "";
      var fileName = (String(r.name || "").trim() || r.label || "Resume") + " - " + (letter ? "Cover letter" : tpl.cv ? "CV" : "Resume");
      try {
        topDoc = window.top.document;
        oldTop = topDoc.title;
        topDoc.title = fileName;
      } catch (e) {
        topDoc = null;
      }
      document.title = fileName;
      document.head.appendChild(st);
      document.body.appendChild(pg);
      if (toPdf) TK.toast("In the window that opens, set Destination to “Save as PDF”, then Save.", "ok");
      TK.printNow();
      setTimeout(function() {
        pg.remove();
        st.remove();
        document.title = oldTitle;
        if (topDoc) {
          try {
            topDoc.title = oldTop;
          } catch (e) {
          }
        }
      }, 1500);
    }
    var demo = null;
    if (plan.demo) {
      demo = h("div", { className: "rv-demo", title: T("Preview only: your real plan still decides what is saved.") }, [h("span", { className: "small muted", text: T("Demo view") })].concat(["free", "pro"].map(function(m) {
        var on = (demoMode() || (plan.pro ? "pro" : "free")) === m;
        return h("button", { type: "button", className: on ? "is-on" : "", text: m === "pro" ? "Pro" : "Free", onclick: function() {
          setDemoMode(m);
          TK.go("#career/resume");
        } });
      })));
    }
    var kit = { buildPage, TEMPLATES, ACCENTS, SAMPLE };
    function openWizard(startAt) {
      if (!TK.resumeWizard) return;
      TK.resumeWizard({ startAt: typeof startAt === "string" ? startAt : "", r, kit, pro, prof, plan, persist, target: applyJob ? applyJob.title : "", jd: applyJob ? applyJob.blurb : "", done: function() {
        TK.resumeReady = true;
        TK.go("#career/resume");
      } });
    }
    function openCoverWizard() {
      if (!TK.coverWizard) return;
      TK.coverWizard({ r, prof, applyJob, persist, done: function() {
        TK.coverReady = true;
        TK.go("#career/cover");
      } });
    }
    function applyPanel() {
      var steps = h("ol", { className: "rv-apply-steps" }, [h("li", {}, [h("strong", { text: T("Your resume") }), " ", h("span", { className: "small muted", text: T("Fill it in, or let the guided builder do it from your old resume.") }), " ", TK.btn("✦ Guided builder", openWizard, "btn btn-secondary btn-sm")]), h("li", {}, [h("strong", { text: T("Your cover letter") }), " ", h("span", { className: "small muted", text: T("AI writes it for this job. Read it and keep only what is true.") }), " ", TK.btn("✦ Write my cover letter", function() {
        mode = "cover";
        openKeys.cover = true;
        coverFold.open = true;
        [].forEach.call(docTabs.children, function(n, i) {
          var on = i === 1;
          n.classList.toggle("is-on", on);
          n.setAttribute("aria-selected", String(on));
        });
        draw();
        var go = coverFold.querySelector(".btn-primary");
        if (go) {
          go.scrollIntoView({ block: "center" });
          if (!r.cover.body) go.click();
        }
      }, "btn btn-secondary btn-sm")]), h("li", {}, [h("strong", { text: T("Send it") }), " ", h("span", { className: "small muted", text: T("Download your PDF, then apply on the job's own site.") }), " ", h("a", { className: "btn btn-primary btn-sm", href: applyJob.url, target: "_blank", rel: "noopener", text: T("Apply on") + " " + applyJob.source + " ↗" })])]);
      return h("div", { className: "rv-apply" }, [h("p", { className: "rv-apply-h" }, [h("span", { text: T("Applying to") + ": " }), h("strong", { text: applyJob.title }), applyJob.company ? " · " + applyJob.company : "", " ", h("button", { type: "button", className: "rv-apply-x", "aria-label": T("Close"), text: "×", onclick: function() {
        try {
          localStorage.removeItem("pv_apply_job");
        } catch (e) {
        }
        TK.go("#career/resume");
      } })]), steps]);
    }
    var actions = h("div", { className: "rv-actions" }, [coverOnly ? TK.btn("✦ " + T("Cover letter wizard"), openCoverWizard, "btn btn-secondary btn-sm rv-guided") : TK.btn("✦ Guided builder", openWizard, "btn btn-secondary btn-sm rv-guided"), TK.btn("Download PDF", function() {
      doPrint(true);
    }, "btn btn-primary btn-sm"), TK.btn("Print", function() {
      doPrint(false);
    }, "btn btn-secondary btn-sm"), TK.btn("Copy as text", function() {
      TK.copyText(mode === "cover" ? letterText(r) : resumeText(r));
    }, "btn btn-secondary btn-sm"), mode === "cover" ? null : h("a", { className: "btn btn-secondary btn-sm", href: "resume-ats-checker.html", target: "_blank", rel: "noopener", text: T("Check ATS readiness") }), demo, h("span", { className: "rv-tier small", text: pro ? "✦ " + T("Pro") : T("Free plan") })]);
    var docTabs = h("div", { className: "rv-doc", role: "tablist" }, [["resume", "Resume"], ["cover", "Cover letter"]].map(function(t) {
      return h("button", { type: "button", role: "tab", className: t[0] === "resume" ? "is-on" : "", "aria-selected": t[0] === "resume" ? "true" : "false", text: T(t[1]), onclick: function() {
        mode = t[0];
        [].forEach.call(docTabs.children, function(n, i) {
          var on = i === 0 === (mode === "resume");
          n.classList.toggle("is-on", on);
          n.setAttribute("aria-selected", String(on));
        });
        if (mode === "cover") {
          openKeys.cover = true;
          coverFold.open = true;
        }
        draw();
      } });
    }));
    if (coverOnly || /\/cover$/.test(location.hash || "")) setTimeout(function() {
      if (docTabs.children[1]) docTabs.children[1].click();
    }, 0);
    var ALIGN = [["left", "Left", "M3 5h18M3 10h12M3 15h18M3 20h12"], ["center", "Center", "M3 5h18M6 10h12M3 15h18M6 20h12"], ["right", "Right", "M3 5h18M9 10h12M3 15h18M9 20h12"], ["justify", "Justify", "M3 5h18M3 10h18M3 15h18M3 20h18"]];
    function alignGroup(label, key) {
      var grp = h("div", { className: "rv-alg", role: "radiogroup", "aria-label": T(label) });
      function paint() {
        [].forEach.call(grp.querySelectorAll("button"), function(b) {
          var on = b.getAttribute("data-v") === (r.align && r.align[key] || "left");
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-checked", String(on));
        });
      }
      ALIGN.forEach(function(a) {
        var b = h("button", { type: "button", role: "radio", className: "rv-al", "data-v": a[0], title: T(a[1]), "aria-label": T(label) + ": " + T(a[1]), onclick: function() {
          r.align = r.align || {};
          r.align[key] = a[0] === "left" ? "" : a[0];
          save();
          paint();
        } });
        b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="' + a[2] + '"/></svg>';
        grp.appendChild(b);
      });
      paint();
      return h("div", { className: "rv-alrow" }, [h("span", { className: "rv-allab", text: T(label) }), grp]);
    }
    var alignBar = h("div", { className: "rv-align" }, [alignGroup("Paragraphs", "p"), alignGroup("Bullets", "b")]);
    var view = h("div", { className: "rv-view" }, [docTabs, actions, alignBar, stage, !pro ? h("p", { className: "small muted rv-note" }, [T("Free resumes carry a small “Created with Puente VA” footer."), " ", h("a", { href: "plans.html", text: T("Remove it with Pro") + " ›" })]) : null]);
    var layout = h("div", { className: "rv-layout is-edit" }, [edit, view]);
    var tabsBar = h("div", { className: "rv-switch", role: "tablist" }, [["edit", "Edit"], ["preview", "Preview"]].map(function(t) {
      return h("button", { type: "button", role: "tab", className: t[0] === "edit" ? "is-on" : "", "aria-selected": t[0] === "edit" ? "true" : "false", text: T(t[1]), onclick: function() {
        layout.className = "rv-layout is-" + t[0];
        [].forEach.call(tabsBar.children, function(n, i) {
          var on = i === 0 === (t[0] === "edit");
          n.classList.toggle("is-on", on);
          n.setAttribute("aria-selected", String(on));
        });
        if (t[0] === "preview") {
          fit();
          window.scrollTo(0, 0);
        }
      } });
    }));
    drawBar();
    var justDone = coverOnly ? !!TK.coverReady : !!TK.resumeReady;
    TK.resumeReady = false;
    TK.coverReady = false;
    var readyBanner = null;
    if (justDone && (coverOnly ? !!(r.cover && r.cover.body) : !isEmpty(r))) {
      layout.className = "rv-layout is-preview";
      [].forEach.call(tabsBar.children, function(n, i) {
        var on = i === 1;
        n.classList.toggle("is-on", on);
        n.setAttribute("aria-selected", String(on));
      });
      readyBanner = h("div", { className: "rv-ready", role: "status" }, [h("span", { className: "rv-ready-ico", "aria-hidden": "true", text: "✓" }), h("div", { className: "rv-ready-t" }, [h("strong", { text: T(coverOnly ? "Your cover letter is ready" : "Your resume is ready") }), h("span", { text: T(coverOnly ? "Read it, fill in anything in [brackets], then download or print it. Change the text on the left; use the alignment buttons to left-align, center, right-align or justify." : "Check the preview, then download or print it. Use the alignment buttons to left-align, center, right-align or justify your paragraphs and bullets.") })]), h("div", { className: "rv-ready-act" }, [TK.btn("Download PDF", function() {
        doPrint(true);
      }, "btn btn-primary btn-sm"), TK.btn("Print", function() {
        doPrint(false);
      }, "btn btn-secondary btn-sm"), coverOnly ? TK.btn("✦ " + T("Write another"), openCoverWizard, "btn btn-secondary btn-sm") : document.documentElement.classList.contains("tk-guest") ? null : TK.btn("✦ Polish with AI", function() {
        openWizard("target");
      }, "btn btn-secondary btn-sm rv-polish"), TK.btn("Edit details", function() {
        layout.className = "rv-layout is-edit";
        [].forEach.call(tabsBar.children, function(n, i) {
          var on = i === 0;
          n.classList.toggle("is-on", on);
          n.setAttribute("aria-selected", String(on));
        });
        readyBanner.remove();
      }, "btn btn-secondary btn-sm")])]);
    }
    if (readyBanner) body.appendChild(readyBanner);
    if (applyJob) body.appendChild(applyPanel());
    var cardsA = TK.card("Your resumes", [bar]), cardsB = TK.card(coverOnly ? "Letter style" : "Template", [coverOnly ? letterMinis : minis]);
    if (coverOnly) {
      cardsA.hidden = true;
      docTabs.hidden = true;
    }
    if (coverOnly) {
      body.appendChild(cardsB);
      body.appendChild(tabsBar);
      body.appendChild(layout);
      body.appendChild(cardsA);
    } else if (readyBanner) {
      body.appendChild(tabsBar);
      body.appendChild(layout);
      body.appendChild(cardsA);
      body.appendChild(cardsB);
    } else {
      body.appendChild(cardsA);
      body.appendChild(cardsB);
      body.appendChild(tabsBar);
      body.appendChild(layout);
    }
    draw();
    setTimeout(fit, 60);
    if (readyBanner) setTimeout(function() {
      fit();
      var sc = readyBanner.parentNode;
      while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentNode;
      var top = readyBanner.getBoundingClientRect().top - 90;
      if (sc && sc !== document.body) sc.scrollTop += top;
      else window.scrollBy(0, top);
    }, 120);
    if (coverOnly) {
      if (!(r.cover && r.cover.body) && !state.cvWizardSeen && TK.coverWizard) {
        state.cvWizardSeen = true;
        persist();
        setTimeout(openCoverWizard, 250);
      }
    } else if (isEmpty(r) && !state.rvWizardSeen && TK.resumeWizard) {
      state.rvWizardSeen = true;
      persist();
      setTimeout(openWizard, 250);
    }
  }
  TK.resumeTemplates = TEMPLATES;
})();
