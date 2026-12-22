(function() {
  "use strict";
  var $ = function(s) {
    return document.querySelector(s);
  };
  var api = function(p, o) {
    return window.PV.api(p, o);
  };
  var brief = null;
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "className") n.className = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function(c) {
      if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function clear(n) {
    while (n.firstChild) n.removeChild(n.firstChild);
    return n;
  }
  function lang() {
    return ($("[data-ag-lang]") || {}).value || "en";
  }
  function toast(msg) {
    var t = $("[data-toast]");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    setTimeout(function() {
      t.hidden = true;
    }, 3500);
  }
  function copy(text, btn) {
    var done = function() {
      var o = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(function() {
        btn.textContent = o;
      }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function() {
      toast("Select the text and press Ctrl+C / Cmd+C.");
    });
    else toast("Select the text and press Ctrl+C / Cmd+C.");
  }
  function meter() {
    var a = brief.ai, box = clear($("[data-ag-ai]"));
    if (!a.on) {
      box.appendChild(h("p", { className: "small", text: "AI helpers are off right now. The plan and job lists still work." }));
      return;
    }
    box.appendChild(h("p", { className: "ag-meter-n", text: a.left + " / " + a.limit }));
    box.appendChild(h("p", { className: "small muted", text: "AI helps left today" }));
    if (a.tier === "free") box.appendChild(h("a", { className: "small", href: "plans.html", text: "Pro: 10 a day" }));
  }
  function render() {
    $("[data-ag-loading]").hidden = true;
    $("[data-ag-body]").hidden = false;
    if (brief.name) $("[data-ag-hello]").textContent = "Good day, " + brief.name + ". Here's your plan.";
    meter();
    var plan = clear($("[data-ag-plan]"));
    brief.plan.forEach(function(p) {
      var li = h("li", { className: "ag-step ag-" + p.kind });
      if (p.jobId) li.appendChild(h("button", { type: "button", className: "btn-link", text: p.text, onclick: function() {
        evaluate({ jobId: p.jobId });
      } }));
      else if (p.href) li.appendChild(h("a", { href: p.href, target: /^https?:/.test(p.href) ? "_blank" : null, rel: /^https?:/.test(p.href) ? "noopener" : null, text: p.text }));
      else li.appendChild(document.createTextNode(p.text));
      if (p.conversationId) li.appendChild(h("button", { type: "button", className: "btn btn-sm btn-light ag-mini", text: "Proposal deck", onclick: function() {
        proposal({ conversationId: p.conversationId });
      } }));
      plan.appendChild(li);
    });
    var ap = brief.applications;
    $("[data-ag-apps]").textContent = ap.total ? "Your last " + ap.total + " Puente VA applications: " + ap.viewed + " opened by the client" + (ap.waiting ? ", " + ap.waiting + " not opened after a week (normal; keep applying)." : ".") : "You haven't applied on Puente VA yet. Start with the first job below.";
    $("[data-ag-ready-score]").textContent = brief.ready.score + "%";
    var rd = clear($("[data-ag-ready]"));
    brief.ready.items.forEach(function(x) {
      rd.appendChild(h("li", { className: x.ok ? "ok" : "todo" }, [x.ok ? x.label : h("a", { href: x.href, text: x.label })]));
    });
    var jobs = clear($("[data-ag-jobs]"));
    if (!brief.jobs.length) jobs.appendChild(h("p", { className: "muted", text: "No open Puente VA jobs you haven't applied to. New ones arrive every week; job alerts tell you first." }));
    brief.jobs.forEach(function(j) {
      jobs.appendChild(h("div", { className: "ag-job" }, [h("div", { className: "ag-job-top" }, [h("a", { href: "jobs.html?job=" + encodeURIComponent(j.id), className: "ag-job-t", text: j.title }), j.match != null ? h("span", { className: "ag-pill " + (j.match >= 70 ? "hi" : j.match >= 40 ? "mid" : "lo"), text: j.match + "% match" }) : null]), h("p", { className: "small muted", text: [j.company, j.pay].filter(Boolean).join(" · ") }), j.have.length || j.missing.length ? h("p", { className: "small", text: (j.have.length ? "Has " + j.have.join(", ") : "") + (j.have.length && j.missing.length ? " · " : "") + (j.missing.length ? "Missing " + j.missing.join(", ") : "") }) : null, h("div", { className: "ag-actions" }, [h("button", { type: "button", className: "btn btn-sm btn-primary", text: "Prepare application", onclick: function() {
        evaluate({ jobId: j.id });
      } }), h("button", { type: "button", className: "btn btn-sm btn-secondary", text: "Proposal deck", onclick: function() {
        proposal({ jobId: j.id });
      } })])]));
    });
    var out = clear($("[data-ag-outside]"));
    if (!brief.outside.length) out.appendChild(h("p", { className: "muted", text: "No outside jobs right now." }));
    brief.outside.forEach(function(o) {
      var ext = { title: o.title, company: o.company, text: [o.title, o.company, o.location, (o.tags || []).join(", "), o.blurb].filter(Boolean).join("\n"), url: o.url };
      out.appendChild(h("div", { className: "ag-job" }, [h("div", { className: "ag-job-top" }, [h("a", { href: o.url, target: "_blank", rel: "noopener", className: "ag-job-t", text: o.title }), h("span", { className: "ag-pill " + (o.fit.score >= 70 ? "hi" : o.fit.score >= 50 ? "mid" : "lo"), text: o.fit.score + "% fit" })]), h("p", { className: "small muted", text: [o.company, o.location, "via " + o.source].filter(Boolean).join(" · ") }), o.fit.why.length ? h("p", { className: "small", text: "Shares: " + o.fit.why.join(", ") }) : null, h("div", { className: "ag-actions" }, [h("button", { type: "button", className: "btn btn-sm btn-primary", text: "Check fit", onclick: function() {
        evaluate({ ext });
      } }), h("a", { className: "btn btn-sm btn-light", href: o.url, target: "_blank", rel: "noopener", text: "Open on " + o.source })])]));
    });
  }
  function busy(msg) {
    var r = clear($("[data-ag-result]"));
    r.hidden = false;
    r.appendChild(h("p", { className: "ag-loading", text: msg }));
    r.scrollIntoView({ behavior: "smooth", block: "start" });
    return r;
  }
  function failed(r, err) {
    clear(r).appendChild(h("p", { className: "ag-error", text: err && err.message || "Something went wrong. Please try again." }));
    if (err && err.data && err.data.needs === "spec_pro") r.appendChild(h("a", { className: "btn btn-sm btn-primary", href: "plans.html", text: "See Specialist Pro" }));
  }
  function left(n) {
    if (brief && typeof n === "number") {
      brief.ai.left = n;
      meter();
    }
  }
  function block(title, text, btnLabel) {
    var pre = h("p", { className: "ag-text", text });
    return h("div", { className: "ag-block" }, [h("div", { className: "ag-block-h" }, [h("h3", { text: title }), h("button", { type: "button", className: "btn btn-sm btn-light", text: btnLabel || "Copy", onclick: function(e) {
      copy(text, e.currentTarget);
    } })]), pre]);
  }
  function evaluate(body) {
    body.lang = lang();
    var r = busy("The Application helper is reading the job and your profile…");
    api("/api/worker/agent/evaluate", { method: "POST", body }).then(function(x) {
      left(x.left);
      clear(r);
      var labels = { apply: "Apply: good fit", maybe: "Maybe: worth a try", skip: "Skip: not a fit yet" };
      r.appendChild(h("div", { className: "ag-res-h" }, [h("h2", { text: x.job.title + (x.job.company ? " · " + x.job.company : "") }), h("span", { className: "ag-verdict v-" + x.verdict, text: labels[x.verdict] })]));
      r.appendChild(h("p", { text: x.why + (x.match != null ? " (Puente VA match score: " + x.match + "%.)" : "") }));
      var cols = h("div", { className: "ag-two" }, [h("div", {}, [h("h3", { text: "What fits" }), h("ul", {}, x.strengths.map(function(s) {
        return h("li", { text: s });
      }))]), h("div", {}, [h("h3", { text: "Gaps to address" }), x.gaps.length ? h("ul", {}, x.gaps.map(function(s) {
        return h("li", { text: s });
      })) : h("p", { className: "muted", text: "None found." })])]);
      r.appendChild(cols);
      r.appendChild(block("Your note to the client (edit before sending)", x.note));
      r.appendChild(block("Headline for this job", x.headline));
      r.appendChild(block("Experience bullets to add to your profile or resume", x.bullets.map(function(b) {
        return "• " + b;
      }).join("\n")));
      r.appendChild(block("Questions to prepare for", x.questions.map(function(q, i) {
        return i + 1 + ". " + q;
      }).join("\n")));
      var acts = h("div", { className: "ag-actions" });
      if (x.job.id) acts.appendChild(h("a", { className: "btn btn-primary", href: "jobs.html?job=" + encodeURIComponent(x.job.id), text: "Open the job and apply" }));
      acts.appendChild(h("a", { className: "btn btn-secondary", href: "toolkit.html#career/resume", text: "Tailor my resume" }));
      acts.appendChild(h("button", { type: "button", className: "btn btn-light", text: "Make a proposal deck", onclick: function() {
        proposal(x.job.id ? { jobId: x.job.id } : { ext: body.ext });
      } }));
      r.appendChild(acts);
      r.appendChild(h("p", { className: "small muted", text: "Written by AI from your profile only. Check every line: it must be true about you." }));
    }).catch(function(e) {
      failed(r, e);
    });
  }
  function proposal(body) {
    body.lang = lang();
    var r = busy("The Proposal helper is building your deck…");
    api("/api/worker/agent/proposal", { method: "POST", body }).then(function(x) {
      left(x.left);
      clear(r);
      var deck = h("div", { className: "ag-deck", "data-ag-deck": "" });
      deck.appendChild(h("div", { className: "ag-slide ag-cover" }, [h("p", { className: "ag-kicker", text: "Proposal" + (x.client ? " for " + x.client : "") }), h("h2", { text: x.title }), h("p", { className: "ag-cover-name", text: x.name }), h("p", { className: "muted", text: x.headline }), h("p", { className: "small", text: "Bilingual English–Spanish specialist · via Puente VA" })]));
      x.slides.forEach(function(s, i) {
        deck.appendChild(h("div", { className: "ag-slide" }, [h("p", { className: "ag-slide-n", text: i + 2 + " / " + (x.slides.length + 1) }), h("h2", { text: s.heading }), h("ul", {}, s.points.map(function(p) {
          return h("li", { text: p });
        }))]));
      });
      var text = [x.title, x.name + " · " + x.headline, ""].concat(x.slides.map(function(s) {
        return s.heading + "\n" + s.points.map(function(p) {
          return "• " + p;
        }).join("\n");
      })).join("\n\n");
      r.appendChild(h("div", { className: "ag-res-h" }, [h("h2", { text: "Your proposal deck" }), h("div", { className: "ag-actions" }, [h("button", { type: "button", className: "btn btn-primary", text: "Print or save as PDF", onclick: function() {
        document.body.classList.add("ag-printing");
        window.print();
        setTimeout(function() {
          document.body.classList.remove("ag-printing");
        }, 500);
      } }), h("button", { type: "button", className: "btn btn-light", text: "Copy as text", onclick: function(e) {
        copy(text, e.currentTarget);
      } })])]));
      r.appendChild(h("p", { className: "small muted", text: "Read every slide: it must be true about you. Send it as a PDF in your Puente VA messages or with your application." }));
      r.appendChild(deck);
    }).catch(function(e) {
      failed(r, e);
    });
  }
  function extBody() {
    return { ext: { title: $("[data-ag-ext-title]").value, company: $("[data-ag-ext-company]").value, text: $("[data-ag-ext-text]").value } };
  }
  $("[data-ag-ext-eval]").addEventListener("click", function() {
    evaluate(extBody());
  });
  $("[data-ag-ext-prop]").addEventListener("click", function() {
    proposal(extBody());
  });
  api("/api/worker/agent/brief").then(function(b) {
    brief = b;
    render();
  }).catch(function(e) {
    $("[data-ag-loading]").hidden = true;
    var box = $("[data-ag-error]");
    box.hidden = false;
    if (e.status === 401) {
      box.textContent = "Please log in as a specialist to use the Job Agent. ";
      box.appendChild(h("a", { href: "login.html?next=agent.html", text: "Log in" }));
    } else if (e.data && e.data.error === "no_profile") {
      box.textContent = "Build your profile first, so the agent knows your experience. ";
      box.appendChild(h("a", { href: "apply.html", text: "Build my profile" }));
    } else if (e.status === 403) box.textContent = "The Job Agent is for specialists (job seekers).";
    else box.textContent = e.message || "Couldn't load your plan. Please refresh.";
  });
})();
