(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var STAGES = ["Saved", "Applied", "Screening", "Skills test", "Interview", "Offer", "Hired", "Closed"];
  var TABS = [["overview", "Overview"], ["tracker", "Job tracker"], ["resume", "Resume/CV Generator"], ["cover", "Cover letter"], ["interview", "Interview practice"], ["portfolio", "Portfolio"]];
  var state = null;
  var HEADLINES = ["Estimating Assistant | Quantity takeoffs in PlanSwift & Bluebeam | English–Spanish", "Construction Virtual Assistant | Bids, RFIs, submittals | Remote, US hours", "Project Coordinator | Submittals, RFIs, change orders, pay apps | Bilingual EN/ES", "Construction Bookkeeper | Job costing in QuickBooks | Bilingual EN/ES", "Graphic Designer for Contractors | Ads, social media, brochures | Canva & Adobe"];
  var BULLETS = { "Estimating": ["Completed quantity takeoffs for [drywall / framing / concrete] on [number] commercial and residential projects using [PlanSwift / Bluebeam].", "Built material lists (BOMs) and requested supplier quotes, cutting bid prep time by [X]%.", "Reviewed plans and specs to define scope, exclusions and pre-bid questions.", "Tracked [number] bid invitations a month and kept the bid calendar up to date."], "Project coordination": ["Maintained submittal and RFI logs for [number] active projects, tracking due dates and follow-ups.", "Prepared monthly pay applications and change order requests for review.", "Sent weekly client updates and kept project folders organized to the company standard.", "Coordinated schedules with subcontractors and suppliers across US time zones."], "Admin & bookkeeping": ["Entered and coded job costs in [QuickBooks] for [number] projects.", "Prepared vendor packets: W-9s, certificates of insurance and licenses.", "Managed email, calendar and documents for a [trade] contractor working US hours."], "Design & marketing": ["Designed [number] social media ads and brochures for a [trade] contractor using [Canva / Adobe Illustrator].", "Created before-and-after project posts that grew followers by [X]% in [months].", "Kept the company's brand colors, fonts and logo consistent across print and web."], "Bilingual": ["Translated scopes of work, safety notes and client emails between English and Spanish.", "Communicated with Spanish-speaking crews and English-speaking clients on the same project."] };
  var QUESTIONS = [["q1", "Tell me about yourself.", "60–90 seconds: who you are, your construction or design experience, the tools you use, and why you want this role. End with what you can do for them."], ["q2", "Why do you want to work remotely in construction?", "Show you understand the work (documents, deadlines, communication), not just that you like working from home."], ["q3", "Which software have you used, and how well?", 'Be honest and specific: "PlanSwift daily for 1 year: linear, area and count takeoffs. Bluebeam for markups." Offer to do a test.'], ["q4", "Walk me through how you do a quantity takeoff.", "Check the sheet index and addenda, set and verify the scale, measure by area or trade, apply waste, double-check totals, note questions."], ["q5", "What would you do if a drawing sheet is missing on bid day?", "Tell the estimator right away, email the GC for the sheet, and if it doesn't come, state an assumption or exclusion in the proposal."], ["q6", "What is an RFI, and how do you write a good one?", "A formal question to the design team. One question, references, a suggested solution, and a needed-by date."], ["q7", "Our office is on US Pacific time. How will you manage the hours?", "Say exactly which hours you can work, your backup internet and power, and how you'll stay reachable."], ["q8", "Tell me about a time you missed a deadline or made a mistake.", "Use a real, small example: what happened, how you fixed it, what you changed so it doesn't happen again."], ["q9", "How do you organize files and keep track of many projects?", "Mention a folder and naming standard, logs for RFIs and submittals, and a weekly routine."], ["q10", "How comfortable are you speaking with Spanish-speaking crews or clients?", "Give your real level and an example: calls, translating scopes, or messages you've handled."], ["q11", "What rate are you expecting?", "Give a range based on your experience and research (see Roles on Puente VA), and say you're flexible for the right long-term role."], ["q12", "Do you have any questions for us?", "Always ask 2–3: what a typical week looks like, which software they use, how they measure success in the first 30 days."], ["q13", "Can you do a short skills test?", "Say yes. Ask what software and format they expect, how long you have, and read every instruction twice."], ["q14", "Why should we hire you over other candidates?", "Tie your skills to their job post: bilingual, the exact tools they listed, reliable hours, and proof (portfolio or test)."]];
  function loadState() {
    if (state) return Promise.resolve(state);
    return TK.api("/api/toolkit/career").then(function(res) {
      state = res.doc && res.doc.data || {};
      state.jobs = state.jobs || [];
      state.resume = state.resume || { exp: [], skills: "", tools: "" };
      state.resume.exp = state.resume.exp || [];
      if (TK.resumeInit) TK.resumeInit(state);
      state.interview = state.interview || { a: {}, done: {} };
      state.portfolio = state.portfolio || [];
      return state;
    });
  }
  function persist() {
    TK.save("career", "career", "Career", state);
  }
  TK.views.career = function(root, params) {
    var tab = params[0] || "overview", sub = params[1] || null;
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Career" }), h("p", { className: "tk-sub", text: "Land your next remote job: track applications, build your resume, practise interviews. Small daily steps get you hired." })])]));
    var tabs = h("nav", { className: "tk-ea-sections is-pics tk-career-pics", "aria-label": T("Career") });
    TABS.forEach(function(t) {
      tabs.appendChild(h("a", { href: "#career/" + t[0], "aria-current": t[0] === tab ? "page" : null }, [h("img", { src: window.PVBASE + "img/career/" + t[0] + ".svg", alt: "", width: "400", height: "300", loading: "lazy" }), h("span", { text: T(t[1]) })]));
    });
    root.appendChild(tabs);
    var body = h("div", {}, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(body);
    Promise.all([loadState(), TK.profile()]).then(function(r) {
      TK.clear(body);
      (TAB_VIEWS[tab] || TAB_VIEWS.overview)(body, r[1], sub);
    }, function(err) {
      TK.clear(body).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  function readiness(prof, alerts) {
    var p = prof || {}, pr = p.profile || {};
    var bullets = state.resume.exp.reduce(function(n, e) {
      return n + String(e.bullets || "").split("\n").filter(function(x) {
        return x.trim();
      }).length;
    }, 0);
    var practised = Object.keys(state.interview.done).filter(function(k) {
      return state.interview.done[k];
    }).length;
    return [[p.status && p.status !== "none", "Create your Puente VA profile", "profile.html"], [!!(p.photo && p.photo.status !== "rejected"), "Add a profile photo", "profile.html"], [p.status === "visible", "Finish your language assessment", "profile.html"], [!!(pr.skillRatings && Object.keys(pr.skillRatings).length), "Rate your software skills", "profile.html"], [!!(alerts && alerts.saved), "Turn on job alerts", "profile.html#alerts"], [String(state.resume.summary || "").trim().length > 60, "Write your resume summary", "#career/resume"], [bullets >= 3, "Add 3+ experience bullets", "#career/resume"], [state.jobs.length >= 3, "Track 3+ jobs", "#career/tracker"], [practised >= 5, "Practise 5+ interview questions", "#career/interview"], [state.portfolio.length >= 1, "Add a portfolio sample", "#career/portfolio"]];
  }
  var RS_TEMPLATES = [["classic", "Classic"], ["modern", "Modern"], ["sidebar", "Sidebar"], ["bold", "Bold"], ["elegant", "Elegant"], ["minimal", "Plain (ATS-friendly)"]];
  var RS_ACCENTS = ["#1f6f6a", "#1f4f8f", "#8a2c3a", "#2f7a3d", "#6b3fa0", "#222222"];
  var RS_SAMPLE = { name: "Ana Reyes", headline: "Estimating Assistant | PlanSwift & Bluebeam | English–Spanish", email: "ana@example.com", phone: "+63 900 000 0000", location: "Manila, Philippines (remote)", summary: "Bilingual estimating assistant with quantity takeoff experience for commercial and residential projects, working US hours.", skills: "Quantity takeoffs\nBOM and supplier quotes\nBid calendar tracking", exp: [{ role: "Estimating Assistant", company: "Ridgeline Builders", dates: "2024 – Present", bullets: "Completed takeoffs for drywall and framing on 12 projects.\nBuilt material lists and requested supplier quotes." }], tools: "PlanSwift · Bluebeam · Excel", education: "BS Civil Engineering", languages: "English — C1 · Spanish — B2" };
  function rsLines(s) {
    return String(s || "").split("\n").map(function(x) {
      return x.trim();
    }).filter(Boolean);
  }
  function buildResume(r, tpl, accent, sample) {
    var d = sample && !String(r.name || "").trim() ? RS_SAMPLE : r;
    var page = h("div", { className: "rs-page rs-t-" + tpl, "data-no-translate": "", style: "--rs-accent:" + accent });
    var contact = [d.email, d.phone, d.location, d.linkedin].filter(Boolean).join(" · ");
    var avail = [d.hours ? "Available: " + d.hours : "", d.rate ? "Rate: " + d.rate : ""].filter(Boolean).join(" · ");
    page.appendChild(h("header", { className: "rs-head" }, [h("h2", { text: d.name || "Your Name" }), h("div", { className: "rs-tt", text: d.headline || d.title || "" }), contact ? h("div", { className: "rs-contact", text: contact }) : null, avail ? h("div", { className: "rs-avail", text: avail }) : null]));
    var side = h("div", { className: "rs-col rs-side" }), main = h("div", { className: "rs-col rs-main" });
    function sec(parent, cls, title, node) {
      parent.appendChild(h("section", { className: "rs-sec " + cls }, [h("h3", { text: title }), node]));
    }
    if (d.summary) sec(main, "rs-sum", "Summary", h("p", { style: "margin:0", text: d.summary }));
    var exp = d.exp || [];
    if (exp.length) {
      var box = h("div");
      exp.forEach(function(e) {
        box.appendChild(h("p", { className: "rs-job" }, [h("strong", { text: [e.role, e.company].filter(Boolean).join(" — ") }), e.dates ? h("span", { className: "rs-dates", text: " · " + e.dates }) : null]));
        var b = rsLines(e.bullets);
        if (b.length) box.appendChild(h("ul", {}, b.map(function(x) {
          return h("li", { text: x.replace(/^[-•]\s*/, "") });
        })));
      });
      sec(main, "rs-exp", "Experience", box);
    }
    if (d.certs) sec(main, "rs-certs", "Training & certificates", h("p", { style: "margin:0;white-space:pre-line", text: d.certs }));
    var sk = rsLines(d.skills);
    if (sk.length) sec(side, "rs-skills", "Skills", h("ul", {}, sk.map(function(x) {
      return h("li", { text: x });
    })));
    if (d.tools) sec(side, "rs-tools", "Tools & software", h("p", { style: "margin:0", text: d.tools }));
    if (d.education) sec(side, "rs-edu", "Education", h("p", { style: "margin:0;white-space:pre-line", text: d.education }));
    if (d.languages) sec(side, "rs-lang", "Languages", h("p", { style: "margin:0", text: d.languages }));
    page.appendChild(h("div", { className: "rs-body" }, [side, main]));
    return page;
  }
  function resumeText(r) {
    var out = [r.name || "Your Name", r.headline || r.title || "", [r.email, r.phone, r.location, r.linkedin].filter(Boolean).join(" · ")];
    if (r.hours || r.rate) out.push([r.hours ? "Available: " + r.hours : "", r.rate ? "Rate: " + r.rate : ""].filter(Boolean).join(" · "));
    function block(t, v) {
      if (v) out.push("", t.toUpperCase(), v);
    }
    block("Summary", r.summary);
    block("Skills", rsLines(r.skills).map(function(x) {
      return "- " + x;
    }).join("\n"));
    if ((r.exp || []).length) {
      out.push("", "EXPERIENCE");
      r.exp.forEach(function(e) {
        out.push([e.role, e.company].filter(Boolean).join(" — ") + (e.dates ? " · " + e.dates : ""));
        rsLines(e.bullets).forEach(function(x) {
          out.push("- " + x.replace(/^[-•]\s*/, ""));
        });
      });
    }
    block("Tools & software", r.tools);
    block("Education", r.education);
    block("Training & certificates", r.certs);
    block("Languages", r.languages);
    return out.filter(function(x, i) {
      return x !== "" || i > 0;
    }).join("\n");
  }
  var TAB_VIEWS = { overview: function(body, prof) {
    var jobs = state.jobs;
    var active = jobs.filter(function(j) {
      return ["Hired", "Closed"].indexOf(j.stage) === -1;
    });
    var applied = jobs.filter(function(j) {
      return j.stage !== "Saved";
    });
    var responded = jobs.filter(function(j) {
      return ["Screening", "Skills test", "Interview", "Offer", "Hired"].indexOf(j.stage) !== -1;
    });
    var interviews = jobs.filter(function(j) {
      return ["Skills test", "Interview"].indexOf(j.stage) !== -1;
    });
    var weekAgo = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
    body.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Active applications", String(active.length), jobs.filter(function(j) {
      return j.stage === "Saved";
    }).length + " " + T("saved to apply")), TK.stat("Applied total", String(applied.length), applied.filter(function(j) {
      return (j.applied || "") >= weekAgo;
    }).length + " " + T("in the last 7 days")), TK.stat("Response rate", applied.length ? Math.round(responded.length / applied.length * 100) + "%" : "—", T("screening or further")), TK.stat("Interviews / tests", String(interviews.length), jobs.filter(function(j) {
      return j.stage === "Offer";
    }).length + " " + T("offers") + " · " + jobs.filter(function(j) {
      return j.stage === "Hired";
    }).length + " " + T("hired"))]));
    var next = jobs.filter(function(j) {
      return j.nextDate && ["Hired", "Closed"].indexOf(j.stage) === -1;
    }).sort(function(a, b) {
      return a.nextDate.localeCompare(b.nextDate);
    });
    var actions = h("div", {});
    if (!next.length) actions.appendChild(h("p", { className: "muted small", text: "No next steps yet. In the Job tracker, give each job a next action and a date." }));
    next.slice(0, 8).forEach(function(j) {
      var n = TK.daysFrom(j.nextDate);
      var badge = n < 0 ? h("span", { className: "tk-due tk-over", text: Math.abs(n) + T("d overdue") }) : n === 0 ? h("span", { className: "tk-due tk-today", text: T("Today") }) : h("span", { className: "tk-due", text: T("in") + " " + n + T("d") });
      actions.appendChild(h("a", { className: "tk-row-link", style: "margin-bottom:6px", href: "#career/tracker/" + j.id }, [h("span", {}, [h("strong", { user: true, text: (j.nextWhat || T("Follow up")) + ": " + j.company }), h("div", { className: "small muted", user: true, text: j.role + " · " + T(j.stage) })]), badge]));
    });
    var ringBox = h("div", { style: "text-align:center" }, [h("p", { className: "muted small", text: "Loading…" })]);
    body.appendChild(h("div", { className: "tk-grid2" }, [TK.card("Next actions", [actions]), TK.card("Job readiness", [ringBox])]));
    TK.api("/api/worker/alerts").catch(function() {
      return {};
    }).then(function(a) {
      TK.clear(ringBox);
      var items = readiness(prof, a.alerts);
      var pct = Math.round(items.filter(function(x) {
        return x[0];
      }).length / items.length * 100);
      ringBox.appendChild(h("div", { className: "tk-ring", style: "--p:" + pct }, [h("span", { text: pct + "%" })]));
      ringBox.appendChild(h("div", { style: "text-align:left" }, items.map(function(x) {
        return h("div", { className: "tk-check" + (x[0] ? " is-done" : ""), style: "cursor:default" }, [h("span", { "aria-hidden": "true", text: x[0] ? "✓" : "○", style: "width:18px;color:" + (x[0] ? "var(--ok)" : "var(--ink-soft)") }), x[0] ? h("span", { text: x[1] }) : h("a", { href: x[2], text: x[1] })]);
      })));
    });
    var max = Math.max.apply(null, STAGES.map(function(s) {
      return jobs.filter(function(j) {
        return j.stage === s;
      }).length;
    }).concat([1]));
    body.appendChild(TK.card("Pipeline by stage", [h("div", { className: "tk-bars" }, STAGES.map(function(s) {
      var n = jobs.filter(function(j) {
        return j.stage === s;
      }).length;
      return h("div", { className: "tk-bar-row" }, [h("span", { text: T(s) }), h("div", { className: "tk-bar", style: "width:100%" }, [h("i", { className: "tk-c-mat", style: "width:" + n / max * 100 + "%" })]), h("b", { text: String(n) })]);
    }))]));
    function hrsText(n) {
      return n < 1 ? Math.max(1, Math.round(n * 60)) + " " + T("min") : n < 48 ? Math.round(n * 10) / 10 + " " + T("h") : Math.round(n / 24) + " " + T("days");
    }
    function insightLine(a, on) {
      if (!on) return h("div", { className: "small tk-insight is-locked" }, ["🔒 " + T("See when it was opened and how many others applied:"), " ", h("a", { href: "plans.html", text: T("Specialist Pro") })]);
      var i = a.insights;
      if (!i) return null;
      var bits = [];
      bits.push(i.viewedAt ? "👁 " + T("Opened") + " " + hrsText(i.openedAfterHours || 0) + " " + T("after you applied") : "⏳ " + T("Not opened yet"));
      bits.push("👥 " + i.applicants + " " + T(i.applicants === 1 ? "applicant" : "applicants"));
      if (i.clientAvgOpenHours != null) bits.push("⏱ " + T("This client usually opens in") + " " + hrsText(i.clientAvgOpenHours));
      return h("div", { className: "small tk-insight" }, [bits.join(" · ")]);
    }
    var pv = h("div", {}, [h("p", { className: "muted small", text: "Loading…" })]);
    body.appendChild(TK.card("Your Puente VA applications", [pv]));
    TK.api("/api/worker/applications").then(function(res) {
      TK.clear(pv);
      if (!res.applications.length) {
        pv.appendChild(h("p", { className: "muted small" }, [T("You haven't applied on Puente VA yet."), " ", h("a", { href: "jobs.html", text: T("Find jobs") })]));
        return;
      }
      res.applications.forEach(function(a) {
        var tracked = state.jobs.some(function(j) {
          return j.pvApp === a.id;
        });
        pv.appendChild(h("div", { className: "tk-row-link", style: "margin-bottom:6px" }, [h("span", {}, [h("strong", { user: true, text: a.title }), h("div", { className: "small muted", user: true, text: a.company + " · " + TK.fmtDay(String(a.appliedAt).slice(0, 10)) + (a.viewed ? " · " + T("viewed by the employer") : "") }), insightLine(a, res.insightsOn)]), h("span", { className: "tk-add-row", style: "margin:0" }, [tracked ? h("span", { className: "small muted", text: T("Tracked") }) : TK.btn("Track", function() {
          state.jobs.push({ id: TK.uid(), pvApp: a.id, company: a.company, role: a.title, link: "jobs.html", stage: a.viewed ? "Screening" : "Applied", applied: String(a.appliedAt).slice(0, 10), nextWhat: "Follow up", nextDate: "", notes: T("Applied on Puente VA") });
          persist();
          TK.go("#career/overview");
        }), TK.btn("Withdraw", function() {
          if (!window.confirm(T("Withdraw your application? The client won't see it anymore, and your screening answers and recordings for this job are deleted."))) return;
          TK.api("/api/worker/applications/" + encodeURIComponent(a.id), { method: "DELETE" }).then(function() {
            TK.toast("Your application was withdrawn.", "ok");
            TK.go("#career/overview");
          }, function(err) {
            TK.toast(T(err.message), "error");
          });
        }, "btn-link btn-link-danger")])]));
      });
    }, function() {
      TK.clear(pv).appendChild(h("p", { className: "muted small", text: "Couldn't load your applications." }));
    });
  }, tracker: function(body, prof, current) {
    var board = h("div", { className: "tk-kanban" });
    STAGES.forEach(function(s) {
      var col = h("div", { className: "tk-col" });
      var list = state.jobs.filter(function(j2) {
        return j2.stage === s;
      });
      col.appendChild(h("h4", {}, [T(s), h("span", { text: String(list.length) })]));
      list.forEach(function(j2) {
        var n = j2.nextDate ? TK.daysFrom(j2.nextDate) : null;
        col.appendChild(h("div", { className: "tk-job", tabindex: "0", role: "button", onclick: function() {
          TK.go("#career/tracker/" + j2.id);
        }, onkeydown: function(e) {
          if (e.key === "Enter") TK.go("#career/tracker/" + j2.id);
        } }, [h("b", { user: true, text: j2.company || T("Company") }), h("span", { className: "small muted", user: true, text: j2.role }), j2.nextDate ? h("div", { style: "margin-top:4px" }, [h("span", { className: "tk-due" + (n < 0 ? " tk-over" : n === 0 ? " tk-today" : ""), text: (j2.nextWhat || T("Next")) + " · " + TK.fmtDay(j2.nextDate) })]) : null]));
      });
      board.appendChild(col);
    });
    body.appendChild(h("div", { className: "tk-add-row", style: "margin:0 0 12px" }, [TK.btn("+ Add a job", function() {
      var j2 = { id: TK.uid(), company: "", role: "", link: "", stage: "Saved", applied: "", nextWhat: "Apply", nextDate: TK.today(), notes: "" };
      state.jobs.push(j2);
      persist();
      TK.go("#career/tracker/" + j2.id);
    }, "btn btn-primary btn-sm"), h("a", { className: "btn btn-secondary btn-sm", href: "jobs.html", text: T("Find jobs on Puente VA") })]));
    var j = state.jobs.filter(function(x) {
      return x.id === current;
    })[0];
    if (j) {
      body.appendChild(TK.card("Job details", [h("div", { className: "tk-form" }, [TK.field("Company", j.company, function(v) {
        j.company = v;
        persist();
      }), TK.field("Role", j.role, function(v) {
        j.role = v;
        persist();
      }), TK.field("Job link", j.link, function(v) {
        j.link = v;
        persist();
      }), TK.field("Stage", j.stage, function(v) {
        j.stage = v;
        if (v !== "Saved" && !j.applied) j.applied = TK.today();
        persist();
        TK.go("#career/tracker/" + j.id);
      }, { options: STAGES.map(function(s) {
        return [s, T(s)];
      }) }), TK.field("Applied on", j.applied, function(v) {
        j.applied = v;
        persist();
      }, { type: "date" }), TK.field("Next action", j.nextWhat, function(v) {
        j.nextWhat = v;
        persist();
      }, { placeholder: T("e.g. Send follow-up email") }), TK.field("Next action date", j.nextDate, function(v) {
        j.nextDate = v;
        persist();
      }, { type: "date" }), TK.field("Notes", j.notes, function(v) {
        j.notes = v;
        persist();
      }, { rows: 3, wide: true })]), h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-secondary btn-sm", href: "#career/tracker", text: T("Done") }), TK.btn("Delete job", function() {
        if (!TK.confirmDelete(j.company || T("this job"))) return;
        state.jobs.splice(state.jobs.indexOf(j), 1);
        persist();
        TK.go("#career/tracker");
      }, "btn-link btn-link-danger")])]));
    }
    body.appendChild(board);
    body.appendChild(h("p", { className: "tk-tip", text: "Tip: give every job a next action and a date. Follow up 3–5 days after applying, and the day after every interview." }));
  }, resume: function(body, prof) {
    TK.resumeBuilder({ body, prof, state, persist });
  }, cover: function(body, prof) {
    TK.resumeBuilder({ body, prof, state, persist, coverOnly: true });
  }, interview: function(body) {
    function aiCoach(q, ta, iv2) {
      var out = h("div", { className: "ic-out" }), btn;
      function run() {
        var ans = (ta.value || "").trim();
        if (ans.length < 15) {
          show("err", T("Write your answer first, then ask for feedback."));
          return;
        }
        btn.disabled = true;
        btn.textContent = T("Coaching…");
        fetch("/api/worker/career/ai", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "interview", question: q[1], tip: q[2], answer: ans, lang: "en" }) }).then(function(r) {
          return r.json().catch(function() {
            return {};
          }).then(function(j) {
            if (!r.ok) throw new Error(j.message || "The AI helper couldn't answer.");
            return j;
          });
        }).then(function(j) {
          btn.disabled = false;
          btn.textContent = "✦ " + T("Get AI feedback");
          show("ok", null, j);
        }, function(e) {
          btn.disabled = false;
          btn.textContent = "✦ " + T("Get AI feedback");
          show("err", e.message);
        });
      }
      function list2(title, items, cls) {
        return items && items.length ? h("div", { className: "ic-blk " + cls }, [h("strong", { text: T(title) }), h("ul", {}, items.map(function(x) {
          return h("li", { text: x });
        }))]) : null;
      }
      function show(kind, msg2, j) {
        TK.clear(out);
        if (kind === "err") {
          out.appendChild(h("p", { className: "pf-msg", role: "alert", text: msg2 }));
          return;
        }
        out.appendChild(h("div", { className: "ic-card" }, [list2("What works", j.good, "is-good"), list2("To improve", j.improve, "is-fix"), j.better ? h("div", { className: "ic-blk is-better" }, [h("strong", { text: T("A stronger version") }), h("p", { className: "ic-better", text: j.better }), h("p", { className: "small muted", text: T("AI suggestion. Keep only what is true, and fill in any [brackets].") }), h("div", { className: "tk-add-row", style: "margin:0" }, [TK.btn("Use this answer", function() {
          ta.value = j.better;
          iv2.a[q[0]] = j.better;
          persist();
          out.innerHTML = "";
        }, "btn btn-primary btn-sm"), TK.btn("Dismiss", function() {
          out.innerHTML = "";
        }, "btn btn-secondary btn-sm")])]) : null]));
      }
      btn = h("button", { type: "button", className: "pf-btn ic-btn", text: "✦ " + T("Get AI feedback"), onclick: run });
      return h("div", { className: "ic-wrap" }, [btn, out]);
    }
    var iv = state.interview, filter = "all";
    var total = QUESTIONS.length;
    function doneN() {
      return Object.keys(iv.done).filter(function(k) {
        return iv.done[k];
      }).length;
    }
    var ringNum = h("span", { className: "iv-ring-n" }), ringBox = h("div", { className: "iv-ring", role: "img" }, [ringNum]);
    var msg = h("p", { className: "iv-msg" }), sub = h("p", { className: "iv-sub small muted" });
    var cards = [], list = h("div", { className: "iv-list" });
    function upd() {
      var n = doneN(), pct = Math.round(n / total * 100);
      ringBox.style.setProperty("--p", pct + "%");
      ringBox.setAttribute("aria-label", n + " / " + total);
      ringNum.textContent = n + "/" + total;
      msg.textContent = T(n === 0 ? "Let's warm up." : n < 5 ? "Good start. Keep going." : n < total ? "You're getting ready." : "You've practised them all. Nice work.");
      sub.textContent = T("Practise at least 5 before your first interview.") + (n >= 5 ? " ✓" : "");
      cards.forEach(function(c) {
        c.el.classList.toggle("is-done", !!iv.done[c.q[0]]);
        c.mark.textContent = iv.done[c.q[0]] ? "✓" : String(c.i + 1);
        c.sw.checked = !!iv.done[c.q[0]];
      });
      applyFilter();
    }
    function applyFilter() {
      cards.forEach(function(c) {
        c.el.hidden = filter === "todo" && !!iv.done[c.q[0]] || filter === "done" && !iv.done[c.q[0]];
      });
    }
    QUESTIONS.forEach(function(q, i) {
      var mark = h("span", { className: "iv-num", "aria-hidden": "true", text: String(i + 1) });
      var ta = h("textarea", { rows: "5", placeholder: T("Write your answer, then say it out loud twice.") });
      ta.value = iv.a[q[0]] || "";
      ta.setAttribute("data-no-translate", "");
      var wc = h("span", { className: "iv-wc small muted" });
      function words() {
        var n = (ta.value.trim().match(/\S+/g) || []).length;
        wc.textContent = n + " " + T("words") + (n ? " · " + T(n < 40 ? "aim for 60–90 seconds (about 120 words)" : n <= 170 ? "a good length" : "a bit long: trim it") : "");
      }
      ta.addEventListener("input", function() {
        iv.a[q[0]] = ta.value;
        persist();
        words();
      });
      words();
      var sw = h("input", { type: "checkbox", checked: !!iv.done[q[0]] });
      sw.addEventListener("change", function() {
        iv.done[q[0]] = sw.checked;
        persist();
        upd();
      });
      var el = h("details", { className: "tk-q iv-q" }, [h("summary", {}, [mark, h("span", { className: "iv-qt", "data-no-translate": "", text: q[1] }), h("span", { className: "iv-chev", "aria-hidden": "true", text: "▾" })]), h("div", { className: "iv-body" }, [h("div", { className: "iv-tip" }, [h("span", { className: "iv-tip-l", text: T("What they want to hear") }), h("p", { "data-no-translate": "", text: q[2] })]), h("label", { className: "tk-field" }, [h("span", { className: "tk-label", text: T("Your answer") }), ta, wc]), aiCoach(q, ta, iv), h("label", { className: "iv-sw" }, [sw, h("span", { className: "iv-sw-t", text: T("I practised this one out loud") })])])]);
      cards.push({ q, i, el, mark, sw });
      list.appendChild(el);
    });
    var chips = h("div", { className: "iv-chips", role: "group", "aria-label": T("Show") }, [["all", "All"], ["todo", "To practise"], ["done", "Practised"]].map(function(f) {
      return h("button", { type: "button", className: "iv-chip" + (f[0] === "all" ? " is-on" : ""), "aria-pressed": f[0] === "all" ? "true" : "false", text: T(f[1]), onclick: function() {
        filter = f[0];
        [].forEach.call(chips.children, function(b, k) {
          var on = ["all", "todo", "done"][k] === filter;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-pressed", String(on));
        });
        applyFilter();
      } });
    }));
    var rand = h("button", { type: "button", className: "btn btn-primary btn-sm", text: "🎲 " + T("Practise a random question"), onclick: function() {
      var open = cards.filter(function(c) {
        return !iv.done[c.q[0]];
      });
      if (!open.length) open = cards;
      var pick = open[Math.floor(Math.random() * open.length)];
      filter = "all";
      [].forEach.call(chips.children, function(b, k) {
        b.classList.toggle("is-on", k === 0);
      });
      applyFilter();
      cards.forEach(function(c) {
        c.el.open = c === pick;
      });
      pick.el.scrollIntoView({ behavior: "smooth", block: "center" });
      var t = pick.el.querySelector("textarea");
      if (t) setTimeout(function() {
        t.focus({ preventScroll: true });
      }, 350);
    } });
    body.appendChild(h("div", { className: "iv-hero" }, [ringBox, h("div", { className: "iv-hero-t" }, [h("h2", { className: "iv-h", text: T("Interview practice") }), msg, sub, h("p", { className: "iv-how small muted", text: T("The questions are in English because the interview will be. Write your answer, ask the AI coach for feedback, then say it out loud.") })]), h("div", { className: "iv-hero-a" }, [rand])]));
    body.appendChild(chips);
    body.appendChild(list);
    upd();
  }, portfolio: function(body) {
    function pfDesc(node, p) {
      var ta = node.querySelector("textarea"), lab = node.querySelector(".tk-label");
      var btn = TK.geo.puentefy({ kind: "did", url: "/api/worker/career/ai", body: function(d) {
        return { kind: "portfolio", title: p.title, desc: p.desc, lang: "en" };
      }, result: function(res) {
        return res.desc;
      }, get: function() {
        return { did: p.desc, title: p.title };
      }, apply: function(v) {
        p.desc = v;
        if (ta) ta.value = v;
        persist();
      } });
      if (ta) ta.addEventListener("input", function() {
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
    var TYPES = [["takeoff", "∑", "Takeoff", "e.g. Drywall takeoff — 3-storey clinic"], ["rfi", "▤", "RFI / log", "e.g. Weekly RFI log — school project"], ["design", "✎", "Design work", "e.g. Brochure for a roofing company"], ["translation", "Aa", "Translation", "e.g. English–Spanish safety notice"], ["other", "★", "Other", "e.g. Bid package I prepared"]];
    function typeOf(id) {
      return TYPES.filter(function(t) {
        return t[0] === id;
      })[0] || TYPES[4];
    }
    function host(url) {
      try {
        return new URL(/^https?:\/\//i.test(url) ? url : "https://" + url).hostname.replace(/^www\./, "");
      } catch (e) {
        return "";
      }
    }
    var grid = h("div", { className: "pf-grid" }), count = h("span", { className: "pf-count" });
    function add(type) {
      state.portfolio.push({ title: "", link: "", desc: "", type: type || "other" });
      persist();
      draw();
      var cs = grid.querySelectorAll(".pf-card");
      var last = cs[cs.length - 1];
      if (last) {
        last.scrollIntoView({ behavior: "smooth", block: "center" });
        var i = last.querySelector("input");
        if (i) setTimeout(function() {
          i.focus({ preventScroll: true });
        }, 300);
      }
    }
    function draw() {
      TK.clear(grid);
      count.textContent = state.portfolio.length + " " + T(state.portfolio.length === 1 ? "sample" : "samples") + " · " + T("3 to 5 is ideal");
      state.portfolio.forEach(function(p, i) {
        var ty = typeOf(p.type || "other");
        var sel = h("select", { className: "pf-type", "aria-label": T("Type of sample"), onchange: function() {
          p.type = this.value;
          persist();
          draw();
        } }, TYPES.map(function(t) {
          return h("option", { value: t[0], selected: t[0] === ty[0] ? "selected" : null, text: t[1] + "  " + T(t[2]) });
        }));
        var open = h("a", { className: "pf-open", target: "_blank", rel: "noopener", hidden: "hidden", text: T("Open") + " ↗" });
        function paintLink() {
          var hh = host(p.link);
          open.hidden = !hh;
          if (hh) {
            open.href = /^https?:\/\//i.test(p.link) ? p.link : "https://" + p.link;
            open.textContent = hh + " ↗";
          }
        }
        var linkField = TK.field("Link", p.link, function(v) {
          p.link = v;
          persist();
          paintLink();
        }, { placeholder: "https://…", wide: true });
        paintLink();
        grid.appendChild(h("div", { className: "pf-card is-" + ty[0] }, [h("div", { className: "pf-top" }, [h("span", { className: "pf-ico", "aria-hidden": "true", text: ty[1] }), sel, h("button", { type: "button", className: "pf-x", "aria-label": T("Remove sample"), title: T("Remove sample"), text: "✕", onclick: function() {
          if (!p.title && !p.link && !p.desc || window.confirm(T("Remove this sample?"))) {
            state.portfolio.splice(i, 1);
            persist();
            draw();
          }
        } })]), h("div", { className: "pf-bodyc" }, [TK.field("Title", p.title, function(v) {
          p.title = v;
          persist();
        }, { placeholder: T(ty[3]), wide: true }), linkField, open, pfDesc(TK.field("What it shows", p.desc, function(v) {
          p.desc = v;
          persist();
        }, { rows: 3, wide: true, placeholder: T("In a sentence or two: what is it, and what does it prove you can do?") }), p)])]));
      });
      if (!state.portfolio.length) grid.appendChild(h("div", { className: "pf-empty" }, [h("span", { className: "pf-empty-i", "aria-hidden": "true", text: "🗂" }), h("strong", { text: T("No samples yet") }), h("p", { className: "small muted", text: T("Pick a type below to add your first one. Employers love seeing real work.") })]));
    }
    draw();
    body.appendChild(h("div", { className: "iv-hero pf-hero" }, [h("div", { className: "iv-hero-t" }, [h("h2", { className: "iv-h", text: T("Your portfolio") }), h("p", { className: "iv-msg", text: T("Show, don't just tell.") }), h("p", { className: "iv-how small muted", text: T("A few real samples help you stand out. Add a link, and say what each one proves.") }), count]), h("div", { className: "iv-hero-a" }, [h("button", { type: "button", className: "btn btn-primary btn-sm", text: "+ " + T("Add a sample"), onclick: function() {
      add("other");
    } })])]));
    body.appendChild(h("div", { className: "pf-quick", role: "group", "aria-label": T("Add a sample") }, [h("span", { className: "pf-quick-l", text: T("Quick add") })].concat(TYPES.map(function(t) {
      return h("button", { type: "button", className: "pf-chip", onclick: function() {
        add(t[0]);
      } }, [h("span", { "aria-hidden": "true", text: t[1] }), " " + T(t[2])]);
    }))));
    body.appendChild(grid);
    body.appendChild(h("div", { className: "pf-tips" }, [h("strong", { text: T("What to include") }), h("ul", {}, [h("li", { text: T("A takeoff you did (a sample estimate from the Toolkit works), with the marked-up sheet.") }), h("li", { text: T("A clean RFI, submittal log or weekly update you wrote.") }), h("li", { text: T("For designers: 3–5 of your best ads, posts or brochures for builders or trades.") }), h("li", { text: T("A short English–Spanish translation sample.") })]), h("p", { className: "pf-warn", text: "🔒 " + T("Remove client names, prices and addresses unless you have permission to share them.") })]));
  } };
})();
