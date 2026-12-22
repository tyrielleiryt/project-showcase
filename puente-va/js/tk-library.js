(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T, L = window.TK_LIBRARY;
  var FIELDS = [["My Name", "Your name"], ["My Title", "Your job title"], ["My Company", "Company you work for"], ["My Phone", "Phone"], ["My Email", "Email"], ["Project Name", "Project name"], ["GC Company", "General contractor"], ["Contact Name", "Contact's first name"], ["City, State", "City, State"]];
  var SECTIONS = [["home", "Home"], ["plans", "Practice plans"], ["emails", "Email templates"], ["sops", "Procedures (SOPs)"], ["checklists", "Checklists"], ["glossary", "Glossary EN–ES"], ["regional", "Regional Spanish"], ["bilingual", "Two-language messages"], ["quick", "Quick math"], ["details", "My details"]];
  var SECTION_INFO = { emails: ["Email templates", "Ready-to-send construction emails that fill in your details."], sops: ["Procedures (SOPs)", "Step-by-step routines you can follow and tick off."], checklists: ["Checklists", "Takeoff, bid day, RFIs, billing, closeout and more."], glossary: ["Glossary EN–ES", "Construction terms in plain English, with the Spanish."], regional: ["Regional Spanish", "The same jobsite word in Mexico, Central America, the Caribbean and Spain."], bilingual: ["Two-language messages", "One update ready in English for one side and Spanish for the other."], quick: ["Quick math", "Areas, volumes, studs, roofing squares, markups, time zones."], plans: ["Practice plans", "Real plan sets, cleaned of client details, to practice takeoff in Takeoff Studio."] };
  var state = null;
  function loadState() {
    if (state) return Promise.resolve(state);
    return TK.api("/api/toolkit/library").then(function(res) {
      state = res.doc && res.doc.data || {};
      state.details = state.details || {};
      state.favorites = state.favorites || [];
      state.checks = state.checks || {};
      if (!state.details["My Name"] && TK.me().user.full_name) state.details["My Name"] = TK.me().user.full_name;
      return state;
    });
  }
  function persist() {
    TK.save("library", "library", "Library", state);
  }
  function isFav(id) {
    return state.favorites.indexOf(id) !== -1;
  }
  function star(id) {
    var b = h("button", { type: "button", className: "tk-star" + (isFav(id) ? " is-on" : ""), "aria-label": "Favorite", "aria-pressed": isFav(id) ? "true" : "false", text: "★" });
    b.addEventListener("click", function() {
      if (isFav(id)) state.favorites.splice(state.favorites.indexOf(id), 1);
      else state.favorites.push(id);
      b.classList.toggle("is-on", isFav(id));
      b.setAttribute("aria-pressed", isFav(id) ? "true" : "false");
      persist();
    });
    return b;
  }
  function find(id) {
    var all = [].concat(L.emails.map(function(x) {
      return ["emails", x];
    }), L.sops.map(function(x) {
      return ["sops", x];
    }), L.checklists.map(function(x) {
      return ["checklists", x];
    }), L.bilingual.map(function(x) {
      return ["bilingual", x];
    }));
    for (var i = 0; i < all.length; i++) if (all[i][1].id === id) return all[i];
    return null;
  }
  function fill(text) {
    return String(text).replace(/\[([^\]]+)\]/g, function(m, k) {
      var v = (state.details[k] || "").trim();
      return v ? v : m;
    });
  }
  function highlighted(text) {
    var pre = h("pre", { className: "tk-mail", "data-no-translate": "" });
    var parts = fill(text).split(/(\[[^\]]+\])/);
    parts.forEach(function(p) {
      if (/^\[[^\]]+\]$/.test(p)) pre.appendChild(h("mark", { text: p }));
      else if (p) pre.appendChild(document.createTextNode(p));
    });
    return pre;
  }
  TK.views.library = function(host, params) {
    var root = host.appendChild(h("div", { className: "tk-compact tk-libwrap" }));
    var section = params[0] || "home", itemId = params[1] || null;
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Library" }), h("p", { className: "tk-sub", text: "Ready-to-send emails, procedures, checklists and an English–Spanish glossary." })])]));
    var chips = h("nav", { className: "tk-chips" });
    SECTIONS.forEach(function(s) {
      chips.appendChild(h("a", { href: "#library/" + s[0], "aria-current": s[0] === section ? "page" : null, text: s[1] }));
    });
    root.appendChild(chips);
    var info = SECTION_INFO[section];
    if (info) root.appendChild(h("div", { className: "tk-lib-hero" }, [h("img", { src: window.PVBASE + "img/lib/" + section + ".svg", alt: "", width: "400", height: "300" }), h("div", {}, [h("h2", { text: T(info[0]) }), h("p", { className: "small muted", text: T(info[1]) })])]));
    var body = h("div", {}, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(body);
    loadState().then(function() {
      TK.clear(body);
      (SECTION_VIEWS[section] || SECTION_VIEWS.home)(body, itemId);
    }, function(err) {
      TK.clear(body).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  function listLayout(body, items, group, current, base, renderItem, emptyText) {
    var listEl = h("div", { className: "tk-lib-list" });
    var lastGroup = null, heads = [], links = [];
    items.forEach(function(it, i) {
      if (group && it.group !== lastGroup) {
        lastGroup = it.group;
        var hd = h("h4", { text: it.group });
        heads.push(hd);
        listEl.appendChild(hd);
      }
      var a = h("a", { href: base + it.id, "aria-current": it.id === current ? "page" : null }, [h("small", { text: String(i + 1).padStart(2, "0") }), h("span", { text: it.title })]);
      a.setAttribute("data-q", (it.title + " " + (it.group || "") + " " + T(it.title)).toLowerCase());
      a.setAttribute("data-g", it.group || "");
      links.push(a);
      listEl.appendChild(a);
    });
    var filter = TK.filterBox("Filter this list", function(q) {
      links.forEach(function(a) {
        a.hidden = !!q && a.getAttribute("data-q").indexOf(q) === -1;
      });
      heads.forEach(function(hd) {
        hd.hidden = !links.some(function(a) {
          return !a.hidden && a.getAttribute("data-g") === hd.textContent;
        });
      });
    });
    listEl = h("div", { className: "tk-lib-side" }, [filter, h("small", { className: "tk-lib-count", text: items.length + " " + T("items") }), listEl]);
    var detail = h("div");
    var item = items.filter(function(x) {
      return x.id === current;
    })[0] || items[0];
    if (item) renderItem(detail, item);
    else detail.appendChild(h("p", { className: "tk-empty", text: emptyText }));
    body.appendChild(h("div", { className: "tk-lib" }, [listEl, detail]));
  }
  var SECTION_VIEWS = { home: function(body) {
    var counts = [["emails", L.emails.length, "Email templates", "Ready-to-send construction emails that fill in your details."], ["sops", L.sops.length, "Procedures (SOPs)", "Step-by-step routines you can follow and tick off."], ["checklists", L.checklists.length, "Checklists", "Takeoff, bid day, RFIs, billing, closeout and more."], ["glossary", L.glossary.length, "Glossary EN–ES", "Construction terms in plain English, with the Spanish."], ["regional", L.regional.length, "Regional Spanish", "The same jobsite word in Mexico, Central America, the Caribbean and Spain."], ["bilingual", L.bilingual.length, "Two-language messages", "One update ready in English for one side and Spanish for the other."], ["quick", L.quick.length, "Quick math", "Areas, volumes, studs, roofing squares, markups, time zones."], ["plans", 2, "Practice plans", "Real plan sets, cleaned of client details, to practice takeoff in Takeoff Studio."]];
    var grid = h("div", { className: "tk-tiles" });
    counts.forEach(function(c) {
      grid.appendChild(h("a", { className: "tk-tile", href: "#library/" + c[0] }, [h("img", { className: "tk-tile-img", src: window.PVBASE + "img/lib/" + c[0] + ".svg", alt: "", width: "400", height: "300", loading: "lazy" }), h("span", { className: "tk-tile-body" }, [h("strong", { text: T(c[2]) }), h("span", { className: "tk-tile-text", text: T(c[3]) }), h("span", { className: "tk-tile-count", text: c[1] + " " + T(c[1] === 1 ? "item" : "items") })])]));
    });
    var results = h("div", { className: "tk-list" });
    var search = h("input", { type: "search", className: "tk-search", placeholder: T("Search everything (RFI, retainage, submittal…)"), "aria-label": "Search the library" });
    search.addEventListener("input", function() {
      TK.clear(results);
      var q = search.value.trim().toLowerCase();
      if (q.length < 2) return;
      var hits = [];
      L.emails.forEach(function(x) {
        if ((x.title + " " + x.subject + " " + x.body + " " + x.group).toLowerCase().indexOf(q) !== -1) hits.push(["emails", x.id, x.title, T("Email template")]);
      });
      L.sops.forEach(function(x) {
        if ((x.title + " " + x.goal + " " + x.steps.join(" ")).toLowerCase().indexOf(q) !== -1) hits.push(["sops", x.id, x.title, T("Procedure")]);
      });
      L.checklists.forEach(function(x) {
        if ((x.title + " " + x.items.join(" ")).toLowerCase().indexOf(q) !== -1) hits.push(["checklists", x.id, x.title, T("Checklist")]);
      });
      L.glossary.forEach(function(g) {
        if ((g[0] + " " + g[1] + " " + g[2]).toLowerCase().indexOf(q) !== -1) hits.push(["glossary", encodeURIComponent(g[0]), g[0] + " — " + g[1], T("Glossary")]);
      });
      L.bilingual.forEach(function(x) {
        if ((x.title + " " + x.en + " " + x.es).toLowerCase().indexOf(q) !== -1) hits.push(["bilingual", x.id, x.title, T("Two-language message")]);
      });
      L.regional.forEach(function(r) {
        if (r.join(" ").toLowerCase().indexOf(q) !== -1) hits.push(["regional", "", r[0] + " — " + r[1], T("Regional Spanish")]);
      });
      if (!hits.length) results.appendChild(h("p", { className: "muted small", text: "Nothing found." }));
      hits.slice(0, 30).forEach(function(r) {
        results.appendChild(h("a", { className: "tk-row-link", href: "#library/" + r[0] + "/" + r[1] }, [h("span", { text: r[2] }), h("span", { className: "small muted", text: r[3] })]));
      });
    });
    body.appendChild(search);
    body.appendChild(results);
    var favs = state.favorites.map(find).filter(Boolean);
    body.appendChild(h("div", { className: "tk-favs" }, [h("strong", { className: "tk-favs-title", text: T("★ Favorites") })].concat(favs.length ? favs.map(function(f) {
      return h("a", { className: "tk-fav", href: "#library/" + f[0] + "/" + f[1].id, title: T(f[0] === "emails" ? "Email template" : f[0] === "sops" ? "Procedure" : f[0] === "bilingual" ? "Two-language message" : "Checklist") }, [f[1].title]);
    }) : [h("span", { className: "muted small", text: T("Star any template, procedure or checklist to pin it here.") })])));
    body.appendChild(grid);
    if (!state.details["My Company"]) body.appendChild(h("p", { className: "tk-tip" }, [T("Add your details once in"), " ", h("a", { href: "#library/details", text: T("My details") }), " ", T("and every email template fills them in for you.")]));
  }, emails: function(body, current) {
    listLayout(body, L.emails, true, current, "#library/emails/", function(detail, e) {
      var subject = h("div", { className: "tk-subject", "data-no-translate": "" }, [fill(e.subject)]);
      detail.appendChild(TK.card(null, [h("div", { className: "tk-head", style: "margin-bottom:6px" }, [h("div", {}, [h("span", { className: "eyebrow", text: e.group }), h("h2", { style: "margin:4px 0", text: e.title }), h("p", { className: "small muted", style: "margin:0" }, [h("strong", { text: T("Use when:") + " " }), e.when])]), star(e.id)]), h("p", { className: "tk-label", style: "margin:12px 0 4px", text: "Subject" }), subject, h("p", { className: "tk-label", style: "margin:12px 0 4px", text: "Email" }), highlighted(e.body), e.tip ? h("p", { className: "tk-tip" }, [h("strong", { text: T("Tip:") + " " }), e.tip]) : null, h("div", { className: "tk-add-row" }, [TK.btn("Copy email", function() {
        TK.copyText(fill(e.body));
      }, "btn btn-primary btn-sm"), TK.btn("Copy subject", function() {
        TK.copyText(fill(e.subject));
      }), h("a", { className: "btn btn-secondary btn-sm", href: "mailto:?subject=" + encodeURIComponent(fill(e.subject)) + "&body=" + encodeURIComponent(fill(e.body)), text: T("Open in email app") })]), h("p", { className: "small muted", style: "margin:10px 0 0" }, [T("Yellow [brackets] are left for you to fill in. Your saved details fill in automatically:"), " ", h("a", { href: "#library/details", text: T("My details") })])]));
    }, "");
  }, sops: function(body, current) {
    listLayout(body, L.sops, false, current, "#library/sops/", function(detail, s) {
      var ticks = state.checks[s.id] || (state.checks[s.id] = {});
      detail.appendChild(TK.card(null, [h("div", { className: "tk-head", style: "margin-bottom:6px" }, [h("div", {}, [h("span", { className: "eyebrow", text: "Standard operating procedure" }), h("h2", { style: "margin:4px 0", text: s.title }), h("p", { className: "small", style: "margin:0" }, [h("strong", { text: T("Goal:") + " " }), s.goal, "  ·  ", h("strong", { text: T("Owner:") + " " }), s.owner])]), star(s.id)]), h("h3", { className: "tk-card-title", style: "margin-top:14px", text: "Steps" }), h("div", {}, s.steps.map(function(st, i) {
        return checkRow(ticks, "s" + i, i + 1 + ". " + st);
      })), h("h3", { className: "tk-card-title", style: "margin-top:14px", text: "Quality checks" }), h("div", {}, s.checks.map(function(c, i) {
        return checkRow(ticks, "q" + i, c);
      })), h("div", { className: "tk-add-row" }, [TK.btn("Clear ticks", function() {
        state.checks[s.id] = {};
        persist();
        TK.go(location.hash);
      })])]));
    }, "");
  }, checklists: function(body, current) {
    listLayout(body, L.checklists, false, current, "#library/checklists/", function(detail, c) {
      var ticks = state.checks[c.id] || (state.checks[c.id] = {});
      var doneCount = h("span", { className: "small muted" });
      function upd() {
        var n = c.items.filter(function(x, i) {
          return ticks["i" + i];
        }).length;
        doneCount.textContent = n + " / " + c.items.length + " " + T("done");
      }
      detail.appendChild(TK.card(null, [h("div", { className: "tk-head", style: "margin-bottom:6px" }, [h("div", {}, [h("span", { className: "eyebrow", text: "Checklist" }), h("h2", { style: "margin:4px 0", text: c.title }), doneCount]), star(c.id)]), h("div", {}, c.items.map(function(it, i) {
        return checkRow(ticks, "i" + i, it, upd);
      })), h("div", { className: "tk-add-row" }, [TK.btn("Clear ticks", function() {
        state.checks[c.id] = {};
        persist();
        TK.go(location.hash);
      })])]));
      upd();
    }, "");
  }, glossary: function(body, current) {
    var q = current ? decodeURIComponent(current) : "";
    var search = h("input", { type: "search", className: "tk-filter tk-filter-wide", placeholder: T("Search a term in English or Spanish"), "aria-label": T("Search the glossary") });
    search.value = q;
    var listEl = h("div", { className: "tk-gloss" });
    var count = h("strong", { className: "tk-bar-total" });
    function draw() {
      TK.clear(listEl);
      var s = search.value.trim().toLowerCase();
      var rows = L.glossary.filter(function(g) {
        return !s || (g[0] + " " + g[1] + " " + g[2]).toLowerCase().indexOf(s) !== -1;
      });
      count.textContent = rows.length + " / " + L.glossary.length + " " + T("terms");
      listEl.appendChild(h("div", { className: "tk-gloss-row tk-gloss-head" }, [h("span", { text: "English" }), h("span", { text: "Español" }), h("span", { text: "Meaning" })]));
      rows.forEach(function(g) {
        listEl.appendChild(h("div", { className: "tk-gloss-row", "data-no-translate": "" }, [h("b", { text: g[0] }), h("span", { lang: "es", text: g[1] }), h("span", { text: g[2] })]));
      });
      if (!rows.length) listEl.appendChild(h("p", { className: "muted small", text: T("Nothing found.") }));
    }
    search.addEventListener("input", draw);
    body.appendChild(TK.barCard("Glossary EN–ES", [search, count], [TK.about("The meanings are in English on purpose: it's the language you'll use with US and Spanish clients' teams. Spanish terms vary by country; these are common in Latin America and Spain."), h("div", { className: "tk-scrollbox" }, [listEl])]));
    draw();
  }, regional: function(body) {
    var search = h("input", { type: "search", className: "tk-filter tk-filter-wide", placeholder: T("Search a word (drywall, tablaroca…)"), "aria-label": T("Search regional words") });
    var tb = h("tbody");
    var count = h("strong", { className: "tk-bar-total" });
    function draw() {
      TK.clear(tb);
      var q = search.value.trim().toLowerCase();
      var rows = L.regional.filter(function(r) {
        return !q || r.join(" ").toLowerCase().indexOf(q) !== -1;
      });
      count.textContent = rows.length + " / " + L.regional.length + " " + T("words");
      rows.forEach(function(r) {
        tb.appendChild(h("tr", { "data-no-translate": "" }, [h("td", {}, [h("strong", { text: r[0] })]), h("td", { lang: "es", text: r[1] }), h("td", { lang: "es", text: r[2] }), h("td", { lang: "es", text: r[3] }), h("td", { lang: "es", text: r[4] }), h("td", { className: "tk-muted", text: r[5] })]));
      });
    }
    search.addEventListener("input", draw);
    body.appendChild(TK.barCard("Regional Spanish", [search, count], [TK.about("US crews mostly speak Mexican and Central American Spanish, with English mixed in. Use the crew's words when you speak, and standard Spanish in writing. Words vary by person too: treat this as a starting point."), h("div", { className: "tk-scroll tk-scrollbox" }, [h("table", { className: "tk-table tk-sticky" }, [h("thead", {}, [h("tr", {}, ["English", "Mexico", "Central America", "Caribbean", "Spain", "Note"].map(function(x) {
      return h("th", { text: x });
    }))]), tb])]), h("p", { className: "small", style: "margin:10px 0 0" }, [T("More in the course"), " ", h("a", { href: "/article.html?slug=interpreting-for-contractors-regional-spanish", text: T("Interpreting for contractors") }), "."])]));
    draw();
  }, bilingual: function(body, current) {
    listLayout(body, L.bilingual, false, current, "#library/bilingual/", function(detail, b) {
      detail.appendChild(TK.card(null, [h("div", { className: "tk-head", style: "margin-bottom:6px" }, [h("div", {}, [h("span", { className: "eyebrow", text: "Two-language message" }), h("h2", { style: "margin:4px 0", text: b.title })]), star(b.id)]), h("p", { className: "small muted", text: "One update, two audiences: send the English version to one side and the Spanish version to the other. Your saved details fill in automatically." }), h("div", { className: "tk-grid2" }, [h("div", {}, [h("p", { className: "tk-label", style: "margin:8px 0 4px" }, [h("span", { className: "lang-tag en", text: "EN" }), " ", b.en_to]), highlighted(b.en), h("div", { className: "tk-add-row" }, [TK.btn("Copy English", function() {
        TK.copyText(fill(b.en));
      }, "btn btn-primary btn-sm")])]), h("div", {}, [h("p", { className: "tk-label", style: "margin:8px 0 4px" }, [h("span", { className: "lang-tag es", text: "ES" }), " ", b.es_to]), highlighted(b.es), h("div", { className: "tk-add-row" }, [TK.btn("Copy Spanish", function() {
        TK.copyText(fill(b.es));
      }, "btn btn-primary btn-sm")])])])]));
    }, "");
  }, plans: function(body) {
    body.appendChild(TK.about("Real plan sets with the client's and designers' details removed, for practicing takeoff. Open one in a practice estimate: Takeoff Studio loads the sheets, named and sorted by discipline, ready to set the scale and measure. The worked example shows a finished takeoff to compare with. These plans are for training inside Puente VA only: please don't share or reuse them elsewhere."));
    var box = h("div", { className: "lib-plans" }, [h("p", { className: "muted", text: T("Loading…") })]);
    body.appendChild(box);
    TK.api("/api/practice-plans").then(function(r) {
      TK.clear(box);
      r.plans.forEach(function(pl) {
        var openBtn = TK.btn("📐 " + T("Open in a practice estimate"), function() {
          openBtn.disabled = true;
          if (TK.practiceEstimate) TK.practiceEstimate(pl);
          else location.href = "toolkit.html#estimates";
        }, "btn btn-primary btn-sm");
        box.appendChild(h("article", { className: "lib-plan" }, [h("a", { className: "lib-plan-thumb", href: "/api/practice-plans/" + pl.id + "/file", target: "_blank", rel: "noopener", "aria-label": T("Open the PDF") }, [h("img", { src: "/api/practice-plans/" + pl.id + "/thumb", alt: "", loading: "lazy" })]), h("div", { className: "lib-plan-body" }, [h("div", { className: "lib-plan-top" }, [h("strong", { text: T(pl.title) }), h("span", { className: "tk-tag" + (pl.level === "Answer key" ? " is-ok" : ""), text: T(pl.level) })]), h("p", { className: "small muted", text: T(pl.kind) + " · " + pl.pages + " " + T("sheets") + " · " + pl.sheets.filter(function(x, i, a) {
          return a.indexOf(x) === i;
        }).join(", ") }), h("p", { className: "small", text: T(pl.practice) }), h("div", { className: "tk-add-row" }, [openBtn, h("a", { className: "btn btn-secondary btn-sm", href: "/api/practice-plans/" + pl.id + "/file", target: "_blank", rel: "noopener", text: T("View PDF") })])])]));
      });
    }, function(e) {
      TK.clear(box).appendChild(h("p", { className: "tk-empty", text: e.message }));
    });
  }, quick: function(body) {
    var grid = h("div", { className: "tk-quick" });
    L.quick.forEach(function(q) {
      grid.appendChild(h("div", { className: "tk-quick-card" }, [h("strong", { text: q.title }), h("ul", { "data-no-translate": "" }, q.lines.map(function(l) {
        return h("li", { text: l });
      }))]));
    });
    var out = h("strong", { text: "—" });
    var v = { l: 20, w: 20, d: 4 };
    function calc() {
      var cy = v.l * v.w * (v.d / 12) / 27;
      out.textContent = TK.fixed(cy, 2) + " CY · " + T("with 8% waste") + " " + TK.fixed(cy * 1.08, 2) + " CY";
    }
    var calcCard = TK.card("Concrete calculator", [h("div", { className: "tk-form tk-form-compact tk-form-flush tk-form-inline" }, [TK.field("Length (ft)", v.l, function(x) {
      v.l = x;
      calc();
    }, { type: "number" }), TK.field("Width (ft)", v.w, function(x) {
      v.w = x;
      calc();
    }, { type: "number" }), TK.field("Depth (inches)", v.d, function(x) {
      v.d = x;
      calc();
    }, { type: "number" })]), h("p", { style: "margin:8px 0 0" }, [T("Concrete needed:") + " ", out])]);
    body.appendChild(calcCard);
    body.appendChild(grid);
    calc();
  }, details: function(body) {
    body.appendChild(TK.card("My details", [h("p", { className: "tk-mini-hint", style: "margin:0 0 8px", text: "Saved to your account and filled into every email template. Change the project fields for each job you work on." }), h("div", { className: "tk-form tk-form-compact tk-form-flush" }, FIELDS.map(function(f) {
      return TK.field(f[1], state.details[f[0]] || "", function(v) {
        state.details[f[0]] = v;
        persist();
      });
    }))]));
  } };
  function checkRow(ticks, key, text, after) {
    var row = h("label", { className: "tk-check" + (ticks[key] ? " is-done" : "") });
    var box = h("input", { type: "checkbox", checked: !!ticks[key] });
    box.addEventListener("change", function() {
      if (box.checked) ticks[key] = true;
      else delete ticks[key];
      row.classList.toggle("is-done", box.checked);
      persist();
      if (after) after();
    });
    row.appendChild(box);
    row.appendChild(h("span", { text }));
    return row;
  }
})();
