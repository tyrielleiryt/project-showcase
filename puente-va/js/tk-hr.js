(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var TABS = [["pipeline", "Pipeline"], ["interviews", "Interviews"], ["schedule", "Schedule"], ["templates", "Templates"], ["onboarding", "Onboarding"], ["reports", "Reports"], ["settings", "Automations & settings"]];
  var STAGES = [["new", "New application"], ["screen", "Screening"], ["interview", "Interview"], ["offer", "Offer"], ["hired", "Hired"]];
  var VARIETIES = ["Mexican", "Central American", "Caribbean", "South American", "Spain"];
  var state = null;
  function stageName(k) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i][0] === k) return T(STAGES[i][1]);
    var sets = state && state.stageSets || {};
    for (var j in sets) for (var n = 0; n < sets[j].length; n++) if (sets[j][n][0] === k) return sets[j][n][1];
    var tpls = state && state.stageTemplates || [];
    for (var t = 0; t < tpls.length; t++) for (var m = 0; m < tpls[t].stages.length; m++) if (tpls[t].stages[m][0] === k) return tpls[t].stages[m][1];
    return k;
  }
  function tplById(id) {
    return (state.stageTemplates || []).filter(function(t) {
      return t.id === id;
    })[0] || null;
  }
  function stagesFor(jobId) {
    var set = jobId && state.stageSets && state.stageSets[jobId];
    if (set && set.length) return set;
    var def = jobId && state.defaultStageTpl ? tplById(state.defaultStageTpl) : null;
    return def ? def.stages : STAGES;
  }
  function coreOf(k, jobId) {
    if (STAGE_RANK[k] !== void 0) return k;
    var sets = jobId ? [stagesFor(jobId)] : Object.keys(state.stageSets || {}).map(function(j) {
      return state.stageSets[j];
    }).concat((state.stageTemplates || []).map(function(t) {
      return t.stages;
    }));
    for (var i = 0; i < sets.length; i++) {
      var idx = sets[i].map(function(x) {
        return x[0];
      }).indexOf(k);
      for (var b = idx - 1; idx !== -1 && b >= 0; b--) if (STAGE_RANK[sets[i][b][0]] !== void 0) return sets[i][b][0];
    }
    return "new";
  }
  function rankOf(k, jobId) {
    var core = coreOf(k || "new", jobId);
    return STAGE_RANK[core] + (core === (k || "new") ? 0 : 0.5);
  }
  function labelOf(s) {
    return STAGE_RANK[s[0]] !== void 0 ? T(s[1]) : s[1];
  }
  function colOf(c, ST) {
    return ST.some(function(s) {
      return s[0] === c.stage;
    }) ? c.stage : coreOf(c.stage, c.jobId);
  }
  function blankCandidate(o) {
    return Object.assign({ id: TK.uid(), name: "", email: "", phone: "", role: "", variety: "", assess: "", rating: 0, stage: "new", notes: "", added: TK.today(), track: "", scores: {}, answers: {}, onboard: null }, o || {});
  }
  function normalize(d) {
    d = d || {};
    d.candidates = d.candidates || [];
    d.view = d.view || "board";
    d.customQ = d.customQ || [];
    d.sched = d.sched || {};
    d.vars = d.vars || {};
    d.offer = d.offer || {};
    d.hiddenApps = d.hiddenApps || [];
    d.jobFilter = d.jobFilter || "all";
    d.stageSets = d.stageSets || {};
    d.stageTemplates = (d.stageTemplates || []).filter(function(t) {
      return t && t.id && t.name && Array.isArray(t.stages);
    }).slice(0, 20);
    if (d.defaultStageTpl && !d.stageTemplates.some(function(t) {
      return t.id === d.defaultStageTpl;
    })) d.defaultStageTpl = "";
    d.retentionMonths = [3, 6, 12].indexOf(+d.retentionMonths) !== -1 ? +d.retentionMonths : d.candidates.length ? 12 : 6;
    d.candidates.forEach(function(c) {
      c.scores = c.scores || {};
      c.answers = c.answers || {};
    });
    var cut = Date.now() - d.retentionMonths * 30.44 * 864e5;
    d.candidates = d.candidates.filter(function(c) {
      var since = Date.parse(c.appliedAt || c.added || "");
      if (c.hire || c.stage === "hired" || !(since < cut)) return true;
      if (c.pvApp && d.hiddenApps.indexOf(c.pvApp) === -1) d.hiddenApps.push(c.pvApp);
      return false;
    });
    return d;
  }
  function merge3(base, mine, theirs) {
    base = base || {};
    mine = mine || {};
    theirs = theirs || {};
    var out = JSON.parse(JSON.stringify(theirs)), J = JSON.stringify;
    Object.keys(mine).forEach(function(k) {
      if (k !== "candidates" && J(mine[k]) !== J(base[k])) out[k] = mine[k];
    });
    var by = function(list2) {
      var o = {};
      (list2 || []).forEach(function(c) {
        if (c && c.id) o[c.id] = c;
      });
      return o;
    };
    var B = by(base.candidates), M = by(mine.candidates), T2 = by(theirs.candidates), list = [];
    (theirs.candidates || []).forEach(function(c) {
      if (M[c.id]) list.push(J(M[c.id]) !== J(B[c.id]) ? M[c.id] : c);
      else if (!B[c.id] || J(c) !== J(B[c.id])) list.push(c);
    });
    (mine.candidates || []).forEach(function(c) {
      if (!T2[c.id] && !B[c.id]) list.push(c);
    });
    out.candidates = list;
    return out;
  }
  var loadedAt = 0;
  function adopt(doc) {
    var fresh = normalize(doc && doc.data);
    if (state) {
      Object.keys(state).forEach(function(k) {
        delete state[k];
      });
      Object.assign(state, fresh);
    } else state = fresh;
    loadedAt = Date.now();
    TK.shared("hr", "hr", doc && doc.updatedAt, JSON.parse(JSON.stringify(state)), { merge: merge3, onMerged: function(merged) {
      Object.keys(state).forEach(function(k) {
        delete state[k];
      });
      Object.assign(state, normalize(merged));
      TK.toast("A teammate changed the HR Desk at the same time. Both changes were kept.", "ok");
      TK.go(location.hash);
    } });
  }
  function loadState() {
    if (state && (Date.now() - loadedAt < 6e4 || TK.hasUnsaved())) return Promise.resolve(state);
    return TK.api("/api/toolkit/hr").then(function(res) {
      adopt(res.doc);
      return state;
    });
  }
  function persist() {
    TK.save("hr", "hr", "HR & Recruiting Desk", state);
  }
  TK.hrState = function() {
    return loadState();
  };
  var STAGE_RANK = { "new": 0, screen: 1, interview: 2, offer: 3, hired: 4 };
  var sync = null;
  function syncFromSite() {
    return TK.api("/api/employer/hr/sync").then(function(d) {
      sync = { jobs: d.jobs || [], applicants: d.applicants || [], at: Date.now() };
      return merge(sync);
    }, function() {
      return [];
    });
  }
  function assessLine(a) {
    return [a.english ? "English: " + a.english : "", a.spanish ? "Spanish: " + a.spanish : "", a.interpretation ? "Interpreting: ready" : "", a.match !== null && a.match !== void 0 ? "Match: " + a.match + "%" : ""].filter(Boolean).join(" · ");
  }
  function merge(d) {
    var changed = false, newHires = [];
    d.applicants.forEach(function(a) {
      if (state.hiddenApps.indexOf(a.appId) !== -1) return;
      var job = d.jobs.filter(function(j) {
        return j.id === a.jobId;
      })[0];
      var c = state.candidates.filter(function(x) {
        return x.pvApp === a.appId;
      })[0] || state.candidates.filter(function(x) {
        return !x.pvApp && x.pvWorker === a.workerId && (!x.jobId || x.jobId === a.jobId);
      })[0];
      if (!c) {
        c = blankCandidate({ source: "pv", added: String(a.appliedAt).slice(0, 10) });
        state.candidates.push(c);
        changed = true;
      }
      var site = { pvApp: a.appId, pvWorker: a.workerId, jobId: a.jobId, pvConv: a.conversationId || null, name: a.name || c.name, role: job ? job.title : c.role, photo: a.photo || null, match: a.match, english: a.english, spanish: a.spanish, interp: !!a.interpretation, varieties: a.varieties || [], voice: !!a.voice, rate: a.rate, hours: a.hours, startAvail: a.start, have: a.have || [], missing: a.missing || [], headline: a.headline, city: a.city, appliedAt: a.appliedAt, viewedAt: a.viewedAt, lastMsg: a.lastMessageAt, hire: a.hire, assess: assessLine(a), interview: a.interview || null, told: !!a.told, hiredAt: a.hiredAt || null, lang: a.lang || "en", reqs: job ? job.requirements || [] : [], offer: a.offer || null, screening: a.screening || null };
      Object.keys(site).forEach(function(k) {
        if (JSON.stringify(c[k]) !== JSON.stringify(site[k])) {
          c[k] = site[k];
          changed = true;
        }
      });
      if (!c.variety && site.varieties.length) {
        c.variety = site.varieties[0];
        changed = true;
      }
      if (a.told && !a.hire && !c.declined) {
        c.declined = true;
        changed = true;
      }
      if ((a.hire === "confirmed" || a.offer && a.offer.status === "accepted") && c.declined) {
        c.declined = false;
        changed = true;
      }
      var derived = a.hire || a.offer && a.offer.status === "accepted" ? "hired" : a.offer && a.offer.status !== "withdrawn" ? "offer" : a.interview ? "interview" : a.conversationId || a.viewedAt || a.screening && a.screening.submitted ? "screen" : "new";
      if (STAGE_RANK[derived] > STAGE_RANK[c.autoStage || "new"]) {
        if (STAGE_RANK[derived] > rankOf(c.stage, c.jobId)) {
          c.stage = derived;
          if (derived === "hired") newHires.push(c);
        }
        c.autoStage = derived;
        changed = true;
      }
    });
    if (d.applicants.length < 1e3) {
      var live = {}, jobIds = {};
      d.applicants.forEach(function(a) {
        live[a.appId] = 1;
      });
      d.jobs.forEach(function(j) {
        jobIds[j.id] = 1;
      });
      var before = state.candidates.length;
      state.candidates = state.candidates.filter(function(c) {
        return !(c.pvApp && jobIds[c.jobId] && !live[c.pvApp] && !c.hire && c.stage !== "hired");
      });
      if (state.candidates.length !== before) changed = true;
    }
    if (changed) persist();
    return newHires;
  }
  var hrPlan = null;
  function isFree() {
    return !!(hrPlan && hrPlan.plan === "free");
  }
  function activeCands() {
    return state.candidates.filter(function(c) {
      return !c.hire && c.stage !== "hired" && !c.declined && !c.told;
    }).sort(function(a, b) {
      return (Date.parse(a.appliedAt || a.added) || 0) - (Date.parse(b.appliedAt || b.added) || 0);
    });
  }
  function lockedSet() {
    var out = {};
    if (!isFree()) return out;
    activeCands().slice(hrPlan.freeLimits.hrCandidates).forEach(function(c) {
      out[c.id] = 1;
    });
    return out;
  }
  function proLock(title, text) {
    var acts = [TK.btn("See plans", function() {
      if (window.PVOpenPlans) window.PVOpenPlans();
    }, "btn btn-primary btn-sm")];
    if (hrPlan && hrPlan.trial && hrPlan.trial.available) acts.unshift(TK.btn("Try Pro free for 7 days", function(e) {
      e.target.disabled = true;
      TK.api("/api/employer/plan/trial", { method: "POST", body: {} }).then(function() {
        TK.toast("Your 7-day Pro trial has started.", "ok");
        setTimeout(function() {
          location.reload();
        }, 800);
      }, function(err) {
        e.target.disabled = false;
        TK.toast(T(err.message), "error");
      });
    }, "btn btn-secondary btn-sm"));
    return h("div", { className: "tk-card tk-hr-prolock" }, [h("span", { className: "tk-hr-pro", text: "Pro" }), h("h3", { className: "tk-card-title", text: T(title) }), h("p", { className: "small", text: T(text) }), h("div", { className: "tk-add-row" }, acts)]);
  }
  function inJob(c) {
    var f = state.jobFilter;
    return f === "all" ? true : f === "manual" ? !c.jobId : c.jobId === f;
  }
  function visible() {
    var lk = lockedSet();
    return state.candidates.filter(function(c) {
      return inJob(c) && (state.showDeclined || !c.declined) && !lk[c.id];
    });
  }
  function initialsOf(n) {
    var p = String(n || "?").trim().split(/\s+/);
    return ((p[0] || "?").charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase();
  }
  function face(c, size) {
    var st = "width:" + size + "px;height:" + size + "px;font-size:" + Math.round(size * 0.4) + "px";
    return c.photo && !state.hidePhotos ? h("img", { className: "tk-hr-face", src: c.photo, alt: "", style: st }) : h("span", { className: "tk-hr-face", "aria-hidden": "true", "data-no-translate": "", style: st, text: initialsOf(c.name) });
  }
  function pills(c) {
    var out = [];
    if ((c.told || c.declined) && !c.hire) out.push(h("span", { className: "tk-hr-pill", text: c.told ? T("Told: not this time") : T("Not moving forward") }));
    if (c.hire) out.push(h("span", { className: "tk-hr-pill is-hired", text: c.hire === "confirmed" ? T("Hired ✓") : T("Hire pending") }));
    else if (c.interview && c.interview.status === "confirmed" && c.interview.chosen) out.push(h("span", { className: "tk-hr-pill is-talk", text: "📅 " + TK.tz.dayIn(Date.parse(c.interview.chosen), state.sched.zone || "America/New_York") }));
    else if (c.interview && c.interview.status === "sent") out.push(h("span", { className: "tk-hr-pill is-new", text: T("Invited to interview") }));
    else if (c.interview && c.interview.status === "other_times") out.push(h("span", { className: "tk-hr-pill is-new", text: T("Asked for other times") }));
    else if (c.pvConv) out.push(h("span", { className: "tk-hr-pill is-talk", text: T("In contact") }));
    else if (c.pvApp && !c.viewedAt) out.push(h("span", { className: "tk-hr-pill is-new", text: T("Not opened yet") }));
    if (c.offer) out.push(h("span", { className: "tk-hr-pill " + (c.offer.status === "accepted" ? "is-hired" : c.offer.status === "sent" ? "is-talk" : ""), text: { sent: c.offer.viewed ? T("Offer viewed") : T("Offer sent"), accepted: T("Offer accepted ✓"), declined: T("Offer declined"), expired: T("Offer expired"), withdrawn: T("Offer withdrawn"), replaced: T("Offer sent") }[c.offer.status] || "" }));
    if (c.screening) out.push(h("span", { className: "tk-hr-pill" + (c.screening.submitted ? " is-match" : ""), text: c.screening.submitted ? T("Screening answered") : T("Questions sent") }));
    if ((c.refs || []).some(function(r) {
      return r.status === "done";
    })) out.push(h("span", { className: "tk-hr-pill is-match", text: T("References ✓") }));
    var open = (c.tests || []).filter(function(t) {
      return t.status === "sent" && t.due;
    })[0];
    if (open) out.push(h("span", { className: "tk-hr-pill is-new", text: T("Test due") + " " + TK.fmtDay(open.due) }));
    if (c.match !== null && c.match !== void 0) out.push(h("span", { className: "tk-hr-pill is-match", text: c.match + "% " + T("match") }));
    if (c.voice) out.push(h("span", { className: "tk-hr-pill", title: T("Has a voice intro"), text: "🎙" }));
    return out.length ? h("span", { className: "tk-hr-pills" }, out) : null;
  }
  function langLine(c) {
    return [c.english ? "EN " + T(c.english) : "", c.spanish ? "ES " + T(c.spanish) : ""].filter(Boolean).join(" · ");
  }
  function siteLinks(c) {
    if (!c.pvApp) return [];
    return [h("a", { className: "btn btn-secondary btn-sm", href: "applications.html?job=" + encodeURIComponent(c.jobId) + "&open=" + encodeURIComponent(c.pvApp), text: T("Open application") }), c.pvConv ? h("a", { className: "btn btn-secondary btn-sm", href: "messages.html?c=" + encodeURIComponent(c.pvConv), text: T("Message") }) : h("a", { className: "btn btn-secondary btn-sm", href: "applications.html?job=" + encodeURIComponent(c.jobId) + "&open=" + encodeURIComponent(c.pvApp), text: T("Send a message") })];
  }
  TK.views.hr = function(root, params) {
    var tab = params[0] || "pipeline", sub = params[1] || null;
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "HR & Recruiting Desk" }), h("p", { className: "tk-sub", text: "Track applicants, interview, schedule, send offers and onboard your hire." })])]));
    var SHORT = { settings: "Automations" };
    var tabs = h("nav", { className: "tk-ea-sections is-pics tk-hr-pics", "aria-label": T("HR & Recruiting Desk") });
    TABS.forEach(function(t) {
      tabs.appendChild(h("a", { href: "#hr/" + t[0], "aria-current": t[0] === tab ? "page" : null }, [h("img", { src: window.PVBASE + "img/hr/" + t[0] + ".jpg", alt: "", width: "400", height: "300", loading: "lazy" }), h("span", { text: T(SHORT[t[0]] || t[1]) })]));
    });
    root.appendChild(tabs);
    var body = h("div", {}, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(body);
    Promise.all([loadState(), TK.api("/api/employer/plan").then(function(p) {
      hrPlan = p;
    }, function() {
      hrPlan = null;
    })]).then(function() {
      return (sync && Date.now() - sync.at < 6e4 ? Promise.resolve([]) : syncFromSite()).then(function(hires) {
        TK.clear(body);
        (TAB_VIEWS[tab] || TAB_VIEWS.pipeline)(body, sub);
        if (hires && hires.length) TK.toast(hires.map(function(c) {
          return c.name;
        }).join(", ") + " " + T("marked as hired. Their onboarding checklist is ready."), "ok");
      });
    }, function(err) {
      TK.clear(body).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  function stars(c, onChange) {
    var box = h("span", { className: "tk-hr-stars", role: "group", "aria-label": T("Rating") });
    function draw() {
      TK.clear(box);
      for (var i = 1; i <= 5; i++) (function(n) {
        box.appendChild(h("button", { type: "button", className: n <= (c.rating || 0) ? "is-on" : "", "aria-label": n + " / 5", text: "★", onclick: function(e) {
          e.stopPropagation();
          c.rating = c.rating === n ? 0 : n;
          persist();
          draw();
          if (onChange) onChange();
        } }));
      })(i);
    }
    draw();
    return box;
  }
  function candidateOptions(list, empty) {
    return [["", T(empty || "Choose a candidate…")]].concat(list.map(function(c) {
      return [c.id, (c.name || T("Unnamed")) + (c.role ? " · " + c.role : "")];
    }));
  }
  function byId(id) {
    return state.candidates.filter(function(c) {
      return c.id === id;
    })[0];
  }
  function days(a, b) {
    return (Date.parse(b) - Date.parse(a)) / 864e5;
  }
  function median(xs) {
    xs = xs.filter(function(x) {
      return isFinite(x) && x >= 0;
    }).sort(function(a, b) {
      return a - b;
    });
    if (!xs.length) return null;
    var m = Math.floor(xs.length / 2);
    return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
  }
  function fmtDays(d) {
    return d === null ? "—" : d < 1 ? Math.max(1, Math.round(d * 24)) + " " + T("h") : Math.round(d * 10) / 10 + " " + T("days");
  }
  function reports(body) {
    if (isFree()) {
      body.appendChild(proLock("Reports", "See your hiring funnel, where candidates drop off, how fast you reply and how long hiring takes, for every job post."));
      return;
    }
    var jobs = sync ? sync.jobs : [], f = state.jobFilter;
    var chips = [["all", T("All jobs")]].concat(jobs.map(function(j) {
      return [j.id, j.title];
    }));
    if (chips.length > 2) body.appendChild(h("nav", { className: "tk-chips" }, chips.map(function(x) {
      return h("a", { href: "#hr/reports", "aria-current": f === x[0] ? "page" : null, user: x[0] !== "all", text: x[1], onclick: function(e) {
        e.preventDefault();
        state.jobFilter = x[0];
        persist();
        TK.go("#hr/reports");
      } });
    })));
    var cs = state.candidates.filter(function(c) {
      return c.pvApp && (f === "all" || f === "manual" ? true : c.jobId === f);
    });
    if (!cs.length) {
      body.appendChild(h("p", { className: "tk-empty", text: "Reports appear once specialists apply to your job posts." }));
      return;
    }
    var R = STAGE_RANK;
    var steps = [["Applied", cs.length], ["You opened the application", cs.filter(function(c) {
      return c.viewedAt || c.pvConv || rankOf(c.stage, c.jobId) >= R.screen;
    }).length], ["In contact", cs.filter(function(c) {
      return c.pvConv;
    }).length], ["Interviewed", cs.filter(function(c) {
      return c.interview && c.interview.status === "confirmed" || rankOf(c.stage, c.jobId) >= R.interview;
    }).length], ["Offer", cs.filter(function(c) {
      return rankOf(c.stage, c.jobId) >= R.offer || c.hire;
    }).length], ["Hired", cs.filter(function(c) {
      return c.hire || c.stage === "hired";
    }).length]];
    var max = steps[0][1] || 1, worst = null;
    for (var i = 1; i < steps.length; i++) {
      var lost = steps[i - 1][1] - steps[i][1], pct = steps[i - 1][1] ? lost / steps[i - 1][1] : 0;
      if (lost > 0 && (!worst || pct > worst.pct)) worst = { from: steps[i - 1][0], to: steps[i][0], pct, lost };
    }
    body.appendChild(TK.card("Hiring funnel", [h("div", { className: "tk-bars" }, steps.map(function(st, i2) {
      return h("div", { className: "tk-bar-row" }, [h("span", { text: T(st[0]) }), h("div", { className: "tk-bar", style: "width:100%" }, [h("i", { className: "tk-c-mat", style: "width:" + st[1] / max * 100 + "%" })]), h("b", { text: st[1] + (i2 ? " · " + Math.round(st[1] / max * 100) + "%" : "") })]);
    })), worst ? h("p", { className: "small", style: "margin-top:8px" }, [h("strong", { text: T("Biggest drop") + ": " }), T(worst.from) + " → " + T(worst.to) + " (" + worst.lost + ", " + Math.round(worst.pct * 100) + "%)"]) : null]));
    var openT = median(cs.filter(function(c) {
      return c.viewedAt && c.appliedAt;
    }).map(function(c) {
      return days(c.appliedAt, c.viewedAt);
    }));
    var unseen = cs.filter(function(c) {
      return !c.viewedAt && !c.pvConv && Date.now() - Date.parse(c.appliedAt) > 2 * 864e5;
    }).length;
    var hires = cs.filter(function(c) {
      return c.hiredAt;
    });
    var jobOf = function(c) {
      return jobs.filter(function(j) {
        return j.id === c.jobId;
      })[0];
    };
    var toHire = median(hires.map(function(c) {
      var j = jobOf(c);
      return j ? days(j.createdAt, c.hiredAt) : NaN;
    }));
    var perJob = jobs.filter(function(j) {
      return f === "all" || f === "manual" || j.id === f;
    }).map(function(j) {
      var a = cs.filter(function(c) {
        return c.jobId === j.id;
      });
      return [j.title, a.length, a.filter(function(c) {
        return c.interview && c.interview.status === "confirmed" || rankOf(c.stage, c.jobId) >= R.interview;
      }).length, a.filter(function(c) {
        return c.hire || c.stage === "hired";
      }).length, j.status];
    });
    body.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Time to open an application", fmtDays(openT), T("median, from applying")), TK.stat("Waiting over 2 days", String(unseen), T("applications you haven't opened"), unseen ? "tk-stat-bad" : ""), TK.stat("Time to hire", fmtDays(toHire), T("median, from posting the job")), TK.stat("Hires", String(hires.length + cs.filter(function(c) {
      return !c.hiredAt && c.stage === "hired";
    }).length), T("in this view"))]));
    if (perJob.length) {
      var t = h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Job", "Applicants", "Interviewed", "Hired", "Status"].map(function(x) {
        return h("th", { text: x });
      }))])]);
      var tb = h("tbody");
      perJob.forEach(function(r) {
        tb.appendChild(h("tr", {}, [h("td", { user: true, text: r[0] }), h("td", { text: String(r[1]) }), h("td", { text: String(r[2]) }), h("td", { text: String(r[3]) }), h("td", { text: T(r[4] === "active" ? "Open" : r[4] === "closed" ? "Closed" : "Draft") })]));
      });
      t.appendChild(tb);
      body.appendChild(TK.card("By job post", [h("div", { className: "tk-scroll" }, [t])]));
    }
    body.appendChild(h("p", { className: "tk-tip", text: "Candidates who hear back within 2 days are far more likely to stay interested. If applications wait, open them from the Pipeline." }));
  }
  function closeOutCard(job) {
    var box = h("details", { className: "tk-ea-guide tk-hr-close" });
    var body = h("div", {}, [h("p", { className: "small muted", text: T("Loading…") })]);
    box.appendChild(h("summary", {}, [h("strong", { text: T("Let the other applicants know") }), h("span", { className: "small muted", text: " · " + T("a kind message to everyone you didn't hire for this job") })]));
    box.appendChild(body);
    TK.api("/api/employer/hr/jobs/" + encodeURIComponent(job.id) + "/close-out").then(function(d) {
      TK.clear(body);
      if (state.candidates.some(function(x) {
        return x.jobId === job.id && x.hire;
      })) box.open = true;
      if (!d.count) {
        body.appendChild(h("p", { className: "small", text: d.alreadyTold ? "✓ " + T("Everyone else has been told.") : T("No other applicants to tell yet.") }));
        return;
      }
      var co = state.vars.company || T("our company"), me = state.vars.my_name || "";
      var en = h("textarea", { rows: 7, "aria-label": T("Message in English") }), es = h("textarea", { rows: 7, "aria-label": T("Message in Spanish") });
      en.value = "Hi {{name}},\n\nThank you for applying for the {{job}} role and for your time. We've now filled the position with another candidate.\n\nThis was a hard choice and it's no reflection on your skills. We'd be glad to see you apply for future roles with us.\n\nWishing you the very best,\n" + (me ? me + "\n" : "") + co;
      es.value = "Hola, {{name}}:\n\nGracias por tu solicitud para el puesto de {{job}} y por tu tiempo. Ya cubrimos la vacante con otra persona.\n\nFue una decisión difícil y no es un reflejo de tus habilidades. Nos dará gusto ver tu solicitud en futuras vacantes.\n\nTe deseamos mucho éxito,\n" + (me ? me + "\n" : "") + co;
      var close = h("input", { type: "checkbox", checked: d.job.status === "active" });
      var go = TK.btn(T("Send to") + " " + d.count + " " + T(d.count === 1 ? "applicant" : "applicants"), function() {
        if (!window.confirm(T("Send this message to") + " " + d.count + " " + T(d.count === 1 ? "applicant" : "applicants") + "?")) return;
        go.disabled = true;
        TK.api("/api/employer/hr/jobs/" + encodeURIComponent(job.id) + "/close-out", { method: "POST", body: { messageEn: en.value, messageEs: es.value, closeJob: close.checked } }).then(function(r) {
          TK.toast(r.sent + " " + T("applicants told") + (r.closed ? ". " + T("The job post is closed.") : "."), "ok");
          sync = null;
          TK.go("#hr/pipeline");
        }, function(err) {
          go.disabled = false;
          TK.toast(T(err.message), "error");
        });
      }, "btn btn-primary btn-sm");
      body.appendChild(h("p", { className: "small", text: d.count + " " + T(d.count === 1 ? "applicant hasn't" : "applicants haven't") + " " + T("been told yet") + " (" + d.english + " " + T("in English") + ", " + d.spanish + " " + T("in Spanish") + "). " + T("Each gets the version in their language; {{name}} and {{job}} fill in for each person.") }));
      body.appendChild(h("div", { className: "tk-grid2" }, [h("label", { className: "tk-field" }, [h("span", { className: "tk-label", text: "English" }), en]), h("label", { className: "tk-field" }, [h("span", { className: "tk-label", text: "Español" }), es])]));
      body.appendChild(h("label", { className: "tk-check" }, [close, h("span", { text: T("Also close this job post") })]));
      body.appendChild(h("div", { className: "tk-add-row" }, [go]));
    }, function() {
      TK.clear(body).appendChild(h("p", { className: "small muted", text: T("Couldn't load this job's applicants.") }));
    });
    return box;
  }
  var AI_NOTE = "Uses the job post and this candidate's Puente VA profile to make the answer; nothing is saved. Always use your own judgment.";
  function hrAi(body) {
    return TK.api("/api/employer/hr/ai", { method: "POST", body });
  }
  function aiBodyFor(c) {
    return c.pvApp ? { applicationId: c.pvApp } : { role: c.role || "", name: c.name || "", notes: [c.notes, c.assess].filter(Boolean).join(". ") };
  }
  function aiCandidateBox(c) {
    var out = h("div", { className: "tk-ai-out", "aria-live": "polite" });
    function run(task, btn) {
      btn.disabled = true;
      TK.clear(out).appendChild(h("p", { className: "small muted", text: T("Reading the job and the profile…") }));
      hrAi(Object.assign({ task }, aiBodyFor(c))).then(function(r) {
        TK.clear(out);
        (task === "summary" ? showSummary : showPrep)(r);
      }, function(err) {
        TK.clear(out).appendChild(h("p", { className: "tk-late-text small", text: T(err.message) }));
      }).then(function() {
        btn.disabled = false;
      });
    }
    function bullets(title, items) {
      return items && items.length ? h("div", {}, [h("strong", { className: "small", text: T(title) }), h("ul", { className: "small tk-ea-ol", "data-no-translate": "" }, items.map(function(x) {
        return h("li", { text: x });
      }))]) : null;
    }
    function showSummary(r) {
      var fit = { strong: "Strong fit", good: "Good fit", partial: "Partial fit", weak: "Weak fit" }[r.fit];
      out.appendChild(h("div", { className: "tk-ai-result" }, [fit ? h("p", {}, [h("span", { className: "tk-ea-sug", text: "✦ " + T(fit) })]) : null, r.summary ? h("p", { className: "small", "data-no-translate": "", text: r.summary }) : null, bullets("Strengths", r.strengths), bullets("Gaps", r.gaps), bullets("Ask about", r.probe)]));
    }
    function showPrep(r) {
      var all = r.questions.map(function(x) {
        return x.q + (x.lookFor ? " — " + T("look for") + ": " + x.lookFor : "");
      }).concat(r.bilingual.map(function(x) {
        return "[" + (x.lang === "es" ? T("Answer in Spanish") : T("Answer in English")) + "] " + x.q + (x.lookFor ? " — " + T("look for") + ": " + x.lookFor : "");
      }));
      out.appendChild(h("div", { className: "tk-ai-result" }, [h("ol", { className: "small tk-ea-ol", "data-no-translate": "" }, all.map(function(x) {
        return h("li", { text: x });
      }))]));
      out.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Use these in their interview", function() {
        c.extraQ = all;
        persist();
        TK.toast("Added to this candidate's interview questions.", "ok");
        TK.go("#hr/interviews/" + c.id);
      }, "btn btn-primary btn-sm")]));
    }
    var b1 = TK.btn("Summarize this candidate", function() {
      run("summary", b1);
    }), b2 = TK.btn("Prepare my interview", function() {
      run("prep", b2);
    });
    return h("div", { className: "tk-ai tk-ai-card tk-hr-ai" }, [h("div", { className: "tk-ai-head" }, [h("span", { className: "tk-ai-spark", "aria-hidden": "true", text: "✦" }), h("strong", { text: T("AI helper") })]), h("div", { className: "tk-add-row", style: "margin:6px 0" }, [b1, b2]), h("p", { className: "small muted", style: "margin:0", text: T(AI_NOTE) }), out]);
  }
  function aiMessageCard(c, L) {
    var kind = "invite", out = h("div", { className: "tk-ai-out", "aria-live": "polite" });
    var kinds = TK.cell(kind, function(v) {
      kind = v;
    }, { label: "Message type", options: [["invite", T("Interview invitation")], ["reject", T("Kind rejection")], ["offer", T("Offer")], ["followup", T("Follow-up")], ["other", T("Something else")]] });
    var extra = h("input", { type: "text", placeholder: T("Anything to include? e.g. mention the paid test, start Dec 1"), "aria-label": T("Extra instructions") });
    var go = TK.btn("Write it", function() {
      if (!c) {
        TK.toast("Choose a candidate first.", "error");
        return;
      }
      go.disabled = true;
      TK.clear(out).appendChild(h("p", { className: "small muted", text: T("Writing…") }));
      hrAi(Object.assign({ task: "message", kind, lang: L, extra: extra.value, company: state.vars.company || "" }, aiBodyFor(c))).then(function(r) {
        TK.clear(out);
        var subj = h("input", { type: "text", "aria-label": T("Subject") });
        subj.value = r.subject || "";
        var txt = h("textarea", { rows: 9, "aria-label": T("Message") });
        txt.value = r.body || "";
        out.appendChild(h("div", { className: "tk-ai-reply" }, [subj, txt, h("div", { className: "tk-add-row" }, [TK.btn("Copy", function() {
          TK.copyText((subj.value ? subj.value + "\n\n" : "") + txt.value);
        }, "btn btn-primary btn-sm"), c.pvConv ? h("a", { className: "btn-link", href: "messages.html?c=" + encodeURIComponent(c.pvConv), text: T("Open their conversation") }) : null])]));
      }, function(err) {
        TK.clear(out).appendChild(h("p", { className: "tk-late-text small", text: T(err.message) }));
      }).then(function() {
        go.disabled = false;
      });
    }, "btn btn-primary btn-sm");
    return TK.card("", [h("div", { className: "tk-ai" }, [h("div", { className: "tk-ai-head" }, [h("span", { className: "tk-ai-spark", "aria-hidden": "true", text: "✦" }), h("strong", { text: T("Write with AI") })]), h("p", { className: "small muted", style: "margin:2px 0 6px", text: c ? T("For") + " " + (c.name || "") + " · " + (L === "es" ? "Español" : "English") : T("Choose a candidate above first.") }), h("div", { className: "tk-ea-add" }, [kinds, extra, go]), h("p", { className: "small muted", style: "margin:0", text: T(AI_NOTE) }), out])], "tk-ai-card");
  }
  var stagesOpen = false;
  function stagesCard(job, back) {
    back = back || "#hr/pipeline";
    if (isFree()) return proLock("Stages for this job", "Add your own steps, like a skills test or a second interview, and reuse them with stage templates.");
    var box = h("details", { className: "tk-ea-guide", open: stagesOpen ? "open" : null });
    box.addEventListener("toggle", function() {
      stagesOpen = box.open;
    });
    function done() {
      stagesOpen = true;
      persist();
      TK.go(back);
    }
    box.appendChild(h("summary", {}, [h("strong", { text: T("Stages for this job") }), h("span", { className: "small muted", text: " · " + T("add your own steps, like a skills test or a second interview") })]));
    var own = !!(state.stageSets[job.id] && state.stageSets[job.id].length), def = !own && state.defaultStageTpl ? tplById(state.defaultStageTpl) : null;
    var ST = stagesFor(job.id).map(function(x) {
      return x.slice();
    }), name = "", after = "screen";
    if (def) box.appendChild(h("p", { className: "small muted" }, [T("Using your default template:") + " ", h("strong", { user: true, text: def.name })]));
    function commit() {
      state.stageSets[job.id] = ST;
      if (ST.length === STAGES.length && !def) delete state.stageSets[job.id];
    }
    ST.forEach(function(s) {
      var core = STAGE_RANK[s[0]] !== void 0;
      box.appendChild(h("div", { className: "tk-hr-stage" + (core ? "" : " is-custom") }, [h("span", { user: !core, text: labelOf(s) }), core ? h("span", { className: "small muted", text: T("always included") }) : h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        var fallback = coreOf(s[0], job.id);
        ST.splice(ST.map(function(x) {
          return x[0];
        }).indexOf(s[0]), 1);
        state.candidates.forEach(function(c) {
          if (c.jobId === job.id && c.stage === s[0]) c.stage = fallback;
        });
        commit();
        done();
      } })]));
    });
    if (ST.length < 10) {
      var inp = h("input", { type: "text", maxlength: "40", placeholder: T("e.g. Skills test"), "aria-label": T("New stage name") });
      inp.addEventListener("input", function() {
        name = inp.value.trim();
      });
      box.appendChild(h("div", { className: "tk-add-row" }, [inp, h("span", { className: "small", text: T("after") }), TK.cell(after, function(v) {
        after = v;
      }, { label: "after", options: ST.filter(function(s) {
        return s[0] !== "hired";
      }).map(function(s) {
        return [s[0], labelOf(s)];
      }) }), TK.btn("+ Add stage", function() {
        if (!name) {
          TK.toast("Give the stage a name.", "error");
          return;
        }
        var i = ST.map(function(s) {
          return s[0];
        }).indexOf(after);
        ST.splice(i + 1, 0, ["c" + Date.now().toString(36), name]);
        commit();
        done();
      })]));
    }
    box.appendChild(h("p", { className: "small muted", text: T("Applicants still move forward on their own (for example to Interview when they pick a time). Custom stages you move by hand.") }));
    var tpls = state.stageTemplates;
    box.appendChild(h("span", { className: "tk-label", text: "Stage templates" }));
    var tplName = h("input", { type: "text", maxlength: "40", placeholder: T("e.g. Estimator hiring"), "aria-label": T("Template name") });
    var custom = ST.some(function(s) {
      return STAGE_RANK[s[0]] === void 0;
    });
    box.appendChild(h("div", { className: "tk-add-row" }, custom ? [tplName, TK.btn("Save these stages as a template", function() {
      var n = tplName.value.trim();
      if (!n) {
        TK.toast("Give the template a name.", "error");
        return;
      }
      if (tpls.length >= 20) {
        TK.toast("You can keep up to 20 templates.", "error");
        return;
      }
      var same = tpls.filter(function(t) {
        return t.name.toLowerCase() === n.toLowerCase();
      })[0];
      if (same) {
        if (!window.confirm(T("Replace the template with the same name?"))) return;
        same.stages = ST.map(function(x) {
          return x.slice();
        });
      } else tpls.push({ id: "t" + Date.now().toString(36), name: n, stages: ST.map(function(x) {
        return x.slice();
      }) });
      TK.toast("Template saved.", "ok");
      done();
    })] : [h("span", { className: "small muted", text: T("Add a stage above, then save the set as a template to reuse it on other jobs.") })]));
    if (tpls.length) {
      var pick = tpls[0].id;
      box.appendChild(h("div", { className: "tk-add-row" }, [h("span", { className: "small", text: T("Use a template for this job:") }), TK.cell(pick, function(v) {
        pick = v;
      }, { label: "Template", options: tpls.map(function(t) {
        return [t.id, t.name];
      }) }), TK.btn("Apply", function() {
        var t = tplById(pick);
        if (!t) return;
        var keys = t.stages.map(function(x) {
          return x[0];
        });
        state.candidates.forEach(function(c) {
          if (c.jobId !== job.id || !c.stage || keys.indexOf(c.stage) !== -1) return;
          var nm = String(stageName(c.stage)).trim().toLowerCase(), same = t.stages.filter(function(x) {
            return STAGE_RANK[x[0]] === void 0 && x[1].trim().toLowerCase() === nm;
          })[0];
          c.stage = same ? same[0] : coreOf(c.stage, job.id);
        });
        state.stageSets[job.id] = t.stages.map(function(x) {
          return x.slice();
        });
        TK.toast(T("Applied:") + " " + t.name, "ok");
        done();
      })]));
      box.appendChild(h("ul", { className: "tk-hr-tpls small" }, tpls.map(function(t) {
        var isDef = state.defaultStageTpl === t.id;
        return h("li", {}, [h("strong", { user: true, text: t.name }), h("span", { className: "muted", user: true, text: " · " + t.stages.filter(function(x) {
          return STAGE_RANK[x[0]] === void 0;
        }).map(function(x) {
          return x[1];
        }).join(", ") }), " ", TK.btn(isDef ? "✓ Default for jobs without their own stages" : "Make default", function() {
          state.defaultStageTpl = isDef ? "" : t.id;
          done();
        }, isDef ? "btn-link tk-hr-def" : "btn-link"), TK.btn("Delete", function() {
          if (!window.confirm(T("Delete this template? Jobs that already use it keep their stages."))) return;
          if (isDef) (sync ? sync.jobs : []).forEach(function(j) {
            if (!state.stageSets[j.id]) state.stageSets[j.id] = t.stages.map(function(x) {
              return x.slice();
            });
          });
          if (isDef) state.defaultStageTpl = "";
          tpls.splice(tpls.indexOf(t), 1);
          done();
        }, "btn-link btn-link-danger")]);
      })));
    }
    return box;
  }
  var autoCache = null;
  var AUTO = [["thank", "Thank new applicants", "A short, kind message within the hour, in their language (with your screening questions, if you've set them)."], ["remind", "Remind me about waiting applicants", "One notification a day when someone has waited more than 3 days for a reply."], ["nudge", "Nudge candidates to pick an interview time", "If they haven't chosen a time 2 days after your invitation."], ["closeout", "Tell the other applicants when I hire", "A kind closing message to everyone else for that job, once a hire is confirmed."]];
  function settingsCard() {
    var box = h("details", { className: "tk-ea-guide tk-hr-settings" });
    box.appendChild(h("summary", {}, [h("strong", { text: T("Automations and privacy") }), h("span", { className: "small muted", text: " · " + T("what Puente VA does for you, and how long candidate data is kept") })]));
    var body = h("div", {});
    box.appendChild(body);
    function draw(st) {
      TK.clear(body);
      body.appendChild(h("span", { className: "tk-label", text: "Automations" }));
      if (isFree()) body.appendChild(proLock("Automations", "Thank new applicants, get reminded about waiting ones, nudge candidates to pick an interview time and tell the others when you hire, automatically."));
      AUTO.forEach(function(a) {
        var cb = h("input", { type: "checkbox", checked: !!st[a[0]], disabled: isFree() ? "disabled" : null });
        cb.addEventListener("change", function() {
          st[a[0]] = cb.checked;
          TK.api("/api/employer/hr/automation", { method: "PUT", body: { settings: st } }).then(function(r) {
            autoCache = r.settings;
            TK.toast(cb.checked ? "Turned on." : "Turned off.", "ok");
          }, function(err) {
            cb.checked = !cb.checked;
            st[a[0]] = cb.checked;
            TK.toast(T(err.message), "error");
          });
        });
        body.appendChild(h("label", { className: "tk-check", style: "border:0;padding:4px 0" }, [cb, h("span", {}, [h("strong", { text: T(a[1]) }), h("span", { className: "small muted", text: " · " + T(a[2]) })])]));
      });
      body.appendChild(h("p", { className: "small muted", text: T("Only switches you turn on run. Turning one on doesn't message people who applied before.") }));
      body.appendChild(h("span", { className: "tk-label", text: "Privacy" }));
      body.appendChild(h("div", { className: "tk-add-row" }, [h("span", { className: "small", text: T("Remove candidates I don't hire after") }), TK.cell(String(state.retentionMonths), function(v) {
        state.retentionMonths = +v;
        persist();
        TK.toast("Saved.", "ok");
      }, { label: "Keep candidates for", options: [["3", "3 " + T("months")], ["6", "6 " + T("months")], ["12", "12 " + T("months")]] })]));
      body.appendChild(h("ul", { className: "small muted tk-ea-ol" }, ["6 months is the usual choice for people you don't hire; keep longer only if you'd consider them for future roles.", "Scoring links for your interview panel stop working after 30 days.", "Voice answers are deleted 90 days after you close the job or tell the candidate.", "Each candidate page has “Erase this candidate now”. Specialists can withdraw an application, download their data or delete their account at any time.", "AI helpers only suggest. They never decide, rank or reject anyone. You always decide."].map(function(x) {
        return h("li", { text: T(x) });
      })));
    }
    box.addEventListener("toggle", function() {
      if (!box.open || box.loaded) return;
      box.loaded = true;
      (autoCache ? Promise.resolve({ settings: autoCache }) : TK.api("/api/employer/hr/automation")).then(function(r) {
        autoCache = r.settings || {};
        draw(Object.assign({}, autoCache));
      }, function() {
        draw({});
      });
    });
    body.appendChild(h("p", { className: "small muted", text: T("Loading…") }));
    return box;
  }
  var brandCache = null;
  function loadBrand() {
    return brandCache ? Promise.resolve(brandCache) : TK.api("/api/employer/hr/offer-brand").then(function(r) {
      brandCache = r.brand || {};
      return brandCache;
    });
  }
  function saveBrand(br) {
    return TK.api("/api/employer/hr/offer-brand", { method: "PUT", body: { brand: br } }).then(function(r) {
      brandCache = r.brand;
      return r.brand;
    });
  }
  function shrinkImage(file, maxW, maxH, cb) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function() {
      var k = Math.min(1, maxW / img.width, maxH / img.height), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * k));
      c.height = Math.max(1, Math.round(img.height * k));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      var out = c.toDataURL("image/png");
      if (out.length > 19e4) out = c.toDataURL("image/jpeg", 0.85);
      cb(out.length > 19e4 ? null : out);
    };
    img.onerror = function() {
      URL.revokeObjectURL(url);
      cb(null);
    };
    img.src = url;
  }
  function sigPad(onDone) {
    var c = h("canvas", { className: "tk-hr-sigpad", "aria-label": T("Draw your signature here") }), ctx = null, drawing = false, dirty = false;
    function setup() {
      var r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1;
      c.width = Math.round((r.width || 420) * d);
      c.height = Math.round((r.height || 130) * d);
      ctx = c.getContext("2d");
      ctx.scale(d, d);
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#1d2a4a";
    }
    function pt(e) {
      var r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    c.addEventListener("pointerdown", function(e) {
      if (!ctx) setup();
      drawing = true;
      dirty = true;
      c.setPointerCapture(e.pointerId);
      var p = pt(e);
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(p[0] + 0.1, p[1] + 0.1);
      ctx.stroke();
    });
    c.addEventListener("pointermove", function(e) {
      if (!drawing) return;
      var p = pt(e);
      ctx.lineTo(p[0], p[1]);
      ctx.stroke();
    });
    c.addEventListener("pointerup", function() {
      drawing = false;
    });
    c.addEventListener("pointercancel", function() {
      drawing = false;
    });
    var wrap = h("div", {}, [c, h("div", { className: "tk-add-row" }, [TK.btn("Use this signature", function() {
      if (!dirty) {
        TK.toast("Draw your signature first.", "error");
        return;
      }
      var url = c.toDataURL("image/png");
      if (url.length > 78e3) {
        var s2 = document.createElement("canvas");
        s2.width = c.width / 2;
        s2.height = c.height / 2;
        s2.getContext("2d").drawImage(c, 0, 0, s2.width, s2.height);
        url = s2.toDataURL("image/png");
      }
      onDone(url);
    }, "btn btn-primary btn-sm"), TK.btn("Clear", function() {
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.restore();
      }
      dirty = false;
    }, "btn-link")])]);
    return wrap;
  }
  function brandEditor(onChange, src) {
    var box = h("details", { className: "tk-ea-guide", open: src && src.open ? "open" : null });
    box.appendChild(h("summary", {}, [h("strong", { user: !!(src && src.title), text: src && src.title ? src.title : T("Letterhead and signature") }), h("span", { className: "small muted", text: " · " + (src && src.sub ? src.sub : T("your logo, company details and signature, saved for every offer")) })]));
    var body = h("div", { className: "tk-hr-brand" }, [h("p", { className: "small muted", text: T("Loading…") })]);
    box.appendChild(body);
    (src ? src.load() : loadBrand()).then(function(saved) {
      var br = Object.assign({}, saved);
      function save(msg) {
        return (src ? src.save(br) : saveBrand(br)).then(function(r) {
          br = Object.assign({}, r);
          onChange();
          if (msg) TK.toast(msg, "ok");
        }, function(err) {
          TK.toast(T(err.message), "error");
        });
      }
      function draw() {
        TK.clear(body);
        var free = isFree();
        if (free) body.appendChild(h("p", { className: "small tk-tip" }, [h("span", { className: "tk-hr-pro", text: "Pro" }), " ", T("On the Free plan, offers use the standard letter with your company name and a typed signature. Your logo, letterhead, drawn signature and own wording are included in Pro."), " ", h("a", { href: "#", text: T("See plans"), onclick: function(e) {
          e.preventDefault();
          if (window.PVOpenPlans) window.PVOpenPlans();
        } })]));
        var file = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: "hidden" });
        file.addEventListener("change", function() {
          var f2 = file.files && file.files[0];
          if (!f2) return;
          shrinkImage(f2, 480, 160, function(url) {
            if (!url) {
              TK.toast("That logo couldn't be used. Try a smaller PNG or JPG.", "error");
              return;
            }
            br.logo = url;
            save("Logo saved.").then(draw);
          });
        });
        if (!free) body.appendChild(h("div", { className: "tk-hr-brand-logo" }, [h("span", { className: "tk-label", text: "Logo" }), br.logo ? h("img", { src: br.logo, alt: T("Your logo") }) : h("span", { className: "small muted", text: T("No logo yet") }), file, TK.btn(br.logo ? "Change logo" : "Upload logo", function() {
          file.click();
        }), br.logo ? TK.btn("Remove", function() {
          delete br.logo;
          save("Saved.").then(draw);
        }, "btn-link btn-link-danger") : null]));
        function f(label, key, o2) {
          return TK.field(label, br[key], function(v) {
            br[key] = v;
          }, o2);
        }
        var color = h("input", { type: "color", value: br.color || "#1f5c5a", "aria-label": T("Accent color") });
        color.addEventListener("change", function() {
          br.color = color.value;
        });
        body.appendChild(h("div", { className: "tk-form" }, (free ? [f("Company name", "company", { placeholder: state.vars.company || "" })] : [f("Company name", "company", { placeholder: state.vars.company || "" }), f("Address or city", "address", { placeholder: T("e.g. Austin, Texas, USA") }), f("Website", "website"), h("label", { className: "tk-field" }, [h("span", { className: "tk-label", text: "Accent color" }), color])]).concat([f("Signed by (name)", "signerName", { placeholder: state.vars.my_name || "" }), f("Title", "signerTitle", { placeholder: T("e.g. Owner, Operations Manager") })])));
        body.appendChild(h("span", { className: "tk-label", text: "Signature" }));
        if (br.signature || br.signatureText) body.appendChild(h("div", { className: "tk-add-row" }, [br.signature ? h("img", { src: br.signature, alt: T("Your signature"), style: "max-height:56px;background:#fff;border:1px solid var(--line);border-radius:6px;padding:4px" }) : h("span", { className: "offer-sig-typed", "data-no-translate": "", text: br.signatureText }), TK.btn("Remove", function() {
          delete br.signature;
          delete br.signatureText;
          save("Saved.").then(draw);
        }, "btn-link btn-link-danger")]));
        var mode = free ? "type" : br.signature || !br.signatureText ? "draw" : "type", padBox = h("div", {});
        function drawMode() {
          TK.clear(padBox);
          if (mode === "draw") padBox.appendChild(sigPad(function(url) {
            br.signature = url;
            delete br.signatureText;
            save("Signature saved.").then(draw);
          }));
          else {
            var typed = h("input", { type: "text", maxlength: "80", placeholder: T("Type your full name"), "aria-label": T("Typed signature") });
            typed.value = br.signatureText || br.signerName || "";
            var prev = h("span", { className: "offer-sig-typed", "data-no-translate": "", text: typed.value });
            typed.addEventListener("input", function() {
              prev.textContent = typed.value;
            });
            padBox.appendChild(h("div", {}, [typed, h("div", { className: "offer-sig-line", style: "max-width:420px" }, [prev]), TK.btn("Use this signature", function() {
              if (!typed.value.trim()) {
                TK.toast("Type your name first.", "error");
                return;
              }
              br.signatureText = typed.value.trim();
              delete br.signature;
              save("Signature saved.").then(draw);
            }, "btn btn-primary btn-sm")]));
          }
        }
        if (!free) body.appendChild(TK.cell(mode, function(v) {
          mode = v;
          drawMode();
        }, { label: "Signature", options: [["draw", T("Draw it (mouse or finger)")], ["type", T("Type it")]] }));
        body.appendChild(padBox);
        drawMode();
        body.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Save letterhead", function() {
          save("Saved.");
        }, "btn btn-primary btn-sm"), h("span", { className: "small muted", text: T("Offers you already sent keep the letterhead they were sent with.") })]));
      }
      draw();
    }, function() {
      TK.clear(body).appendChild(h("p", { className: "small muted", text: T("Couldn't load your letterhead.") }));
    });
    return box;
  }
  var brandsCache = null;
  function loadBrands(force) {
    if (brandsCache && !force) return Promise.resolve(brandsCache);
    return TK.api("/api/employer/brands").then(function(r) {
      brandsCache = r.brands || [];
      return brandsCache;
    }, function() {
      brandsCache = [];
      return brandsCache;
    });
  }
  function extraBrandsCard() {
    var box = h("div", { className: "tk-hr-brands" });
    function draw() {
      TK.clear(box);
      box.appendChild(h("p", { className: "small muted" }, [h("span", { className: "tk-hr-pro", text: "Premium" }), " ", T("Agencies: add up to 3 more company brands, each with its own letterhead, and choose which one an offer is sent under.")]));
      (brandsCache || []).forEach(function(x) {
        box.appendChild(brandEditor(function() {
          loadBrands(true);
        }, { title: x.brand.company || T("Company brand"), sub: T("extra company brand"), load: function() {
          return Promise.resolve(x.brand);
        }, save: function(br) {
          return TK.api("/api/employer/brands/" + encodeURIComponent(x.id), { method: "PUT", body: { brand: br } }).then(function(r) {
            x.brand = r.brand;
            return r.brand;
          });
        } }));
        box.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Remove this brand", function() {
          if (!window.confirm(T("Remove this company brand? Offers already sent keep their letterhead."))) return;
          TK.api("/api/employer/brands/" + encodeURIComponent(x.id), { method: "DELETE" }).then(function() {
            return loadBrands(true);
          }).then(draw);
        }, "btn-link btn-link-danger")]));
      });
      if ((brandsCache || []).length < 3) box.appendChild(TK.btn("+ Add a company brand", function() {
        var name = window.prompt(T("Company name for this brand"));
        if (!name) return;
        TK.api("/api/employer/brands/" + TK.uid(), { method: "PUT", body: { brand: { company: name } } }).then(function() {
          return loadBrands(true);
        }).then(draw, function() {
        });
      }));
    }
    loadBrands(true).then(draw);
    return box;
  }
  function bulkCard(job) {
    var box = h("details", { className: "tk-ea-guide" });
    box.appendChild(h("summary", {}, [h("strong", { text: T("Message applicants") }), h("span", { className: "small muted", text: " · " + T("one message to several applicants for this job, each in their own conversation") })]));
    var body = h("div", {});
    box.appendChild(body);
    box.addEventListener("toggle", function() {
      if (!box.open || box.drawn) return;
      box.drawn = true;
      var list = state.candidates.filter(function(c) {
        return c.jobId === job.id && c.pvApp && !c.hire && c.stage !== "hired";
      });
      if (!list.length) {
        body.appendChild(h("p", { className: "small muted", text: T("No applicants to message yet.") }));
        return;
      }
      var picked = {};
      var ST = stagesFor(job.id);
      body.appendChild(h("div", { className: "tk-add-row" }, ST.filter(function(st) {
        return st[0] !== "hired";
      }).map(function(st) {
        return TK.btn(labelOf(st), function() {
          list.forEach(function(c) {
            if (colOf(c, ST) === st[0]) picked[c.id] = true;
          });
          drawList();
        }, "btn-link");
      }).concat([TK.btn("Everyone", function() {
        list.forEach(function(c) {
          picked[c.id] = true;
        });
        drawList();
      }, "btn-link"), TK.btn("Nobody", function() {
        picked = {};
        drawList();
      }, "btn-link")])));
      var listBox = h("div", { className: "tk-hr-bulk-list" });
      body.appendChild(listBox);
      function drawList() {
        TK.clear(listBox);
        list.forEach(function(c) {
          var cb = h("input", { type: "checkbox", checked: picked[c.id] ? "checked" : null });
          cb.addEventListener("change", function() {
            if (cb.checked) picked[c.id] = true;
            else delete picked[c.id];
          });
          listBox.appendChild(h("label", { className: "tk-check", style: "border:0;padding:2px 0" }, [cb, h("span", { user: true, text: c.name }), h("span", { className: "small muted", text: " · " + stageName(c.stage) })]));
        });
      }
      drawList();
      var ta = h("textarea", { rows: 5, "aria-label": T("Message") });
      ta.value = T("Hi {{name}},\n\nThank you for applying for {{job}}. ");
      body.appendChild(h("label", { className: "tk-field tk-field-wide" }, [h("span", { className: "tk-label", text: "Message" }), ta]));
      body.appendChild(h("p", { className: "small muted", text: T("{{name}} and {{job}} fill in for each person. Each applicant gets it in their own conversation.") }));
      body.appendChild(TK.btn("Send", function(e) {
        var ids = list.filter(function(c) {
          return picked[c.id];
        }).map(function(c) {
          return c.pvApp;
        });
        if (!ids.length) {
          TK.toast("Choose who to message.", "error");
          return;
        }
        e.target.disabled = true;
        TK.api("/api/employer/hr/bulk-message", { method: "POST", body: { applicationIds: ids, text: ta.value } }).then(function(r) {
          TK.toast(r.sent + " " + T(r.sent === 1 ? "applicant got your message." : "applicants got your message."), "ok");
          e.target.disabled = false;
          picked = {};
          drawList();
        }, function(err) {
          e.target.disabled = false;
          TK.toast(T(err.message), "error");
        });
      }, "btn btn-primary btn-sm"));
    });
    return box;
  }
  function offerBox(c) {
    var box = h("div", { className: "tk-hr-offer" });
    if (!c.pvApp) return box;
    var o = c.offer, editing = false;
    function form() {
      var base = state.offer || {}, t = Object.assign({ role: c.role, rate: base.rate, hours: base.hours, schedule: base.schedule, start: base.start, pay: base.pay, trial: base.trial, notice: base.notice, scope: base.scope, extra: base.extra, contact: base.contact || state.vars.my_name, company: state.vars.company }, c.offerDraft || {});
      c.offerDraft = t;
      var D = window.PVOfferDefaults || { intro: "", terms: [], closing: "" };
      var DEF = { intro: T(D.intro), terms: D.terms.map(function(x) {
        return T(x);
      }), closing: T(D.closing) };
      var L = c.offerLetter || null, wording = h("div", {}), preview = h("div", { className: "tk-hr-preview", hidden: "hidden" });
      function chosenBrand() {
        var x = c.offerBrandId && (brandsCache || []).filter(function(b) {
          return b.id === c.offerBrandId;
        })[0];
        return x ? x.brand : brandCache;
      }
      function letterFromBrand(br) {
        return { intro: br.intro || DEF.intro, terms: (br.terms && br.terms.length ? br.terms : DEF.terms).slice(), closing: br.closing || DEF.closing };
      }
      function letterOut() {
        return { intro: L.intro.trim() === DEF.intro ? "" : L.intro, closing: L.closing.trim() === DEF.closing ? "" : L.closing, terms: L.terms.join("\n") === DEF.terms.join("\n") ? [] : L.terms.filter(function(x) {
          return x.trim();
        }) };
      }
      function refreshPreview() {
        if (preview.hidden || !window.PVOfferLetter || !L) return;
        var lo = letterOut(), br = Object.assign({}, chosenBrand() || {}, { intro: lo.intro, closing: lo.closing, terms: lo.terms });
        TK.clear(preview).appendChild(window.PVOfferLetter({ terms: t, brand: br, workerName: c.name, company: state.vars.company, status: "sent", createdAt: (/* @__PURE__ */ new Date()).toISOString() }));
      }
      function drawWording() {
        TK.clear(wording);
        var intro = h("textarea", { rows: 3, "aria-label": T("Opening paragraph") });
        intro.value = L.intro;
        intro.addEventListener("input", function() {
          L.intro = intro.value;
          c.offerLetter = L;
        });
        wording.appendChild(h("label", { className: "tk-field tk-field-wide" }, [h("span", { className: "tk-label", text: "Opening paragraph" }), intro]));
        wording.appendChild(h("span", { className: "tk-label", text: "Terms" }));
        L.terms.forEach(function(x, i) {
          var ta = h("textarea", { rows: 2, "aria-label": T("Term") + " " + (i + 1) });
          ta.value = x;
          ta.addEventListener("input", function() {
            L.terms[i] = ta.value;
            c.offerLetter = L;
          });
          wording.appendChild(h("div", { className: "tk-hr-terms-row" }, [h("span", { className: "small", text: i + 1 + "." }), ta, h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
            L.terms.splice(i, 1);
            c.offerLetter = L;
            drawWording();
          } })]));
        });
        var closing = h("textarea", { rows: 2, "aria-label": T("Closing line") });
        closing.value = L.closing;
        closing.addEventListener("input", function() {
          L.closing = closing.value;
          c.offerLetter = L;
        });
        wording.appendChild(h("div", { className: "tk-add-row" }, [L.terms.length < 15 ? TK.btn("+ Add a term", function() {
          L.terms.push("");
          drawWording();
        }) : null, TK.btn("Use the standard wording", function() {
          L = letterFromBrand({});
          c.offerLetter = L;
          drawWording();
        }, "btn-link")]));
        wording.appendChild(h("label", { className: "tk-field tk-field-wide" }, [h("span", { className: "tk-label", text: "Closing line" }), closing]));
        wording.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Save as my default wording", function() {
          var lo = letterOut();
          saveBrand(Object.assign({}, brandCache || {}, { intro: lo.intro, closing: lo.closing, terms: lo.terms })).then(function() {
            TK.toast("Saved. New offers start with this wording.", "ok");
          }, function(err) {
            TK.toast(T(err.message), "error");
          });
        }, "btn-link")]));
      }
      function f(label, key, o2) {
        return TK.field(label, t[key], function(v) {
          t[key] = v;
          persist();
        }, o2);
      }
      var exp = TK.cell(String(c.offerDays || 7), function(v) {
        c.offerDays = +v;
        persist();
      }, { label: "Respond by", options: [["3", "3 " + T("days")], ["7", "7 " + T("days")], ["14", "14 " + T("days")], ["30", "30 " + T("days")]] });
      var send = TK.btn(o && o.status === "sent" ? "Send the new version" : "Send the offer", function() {
        if (!t.role || !t.rate || !t.start) {
          TK.toast("Add at least the role, the rate and the start date.", "error");
          return;
        }
        var cb = chosenBrand();
        if (!cb || !(cb.signature || cb.signatureText)) {
          TK.toast("Sign the offer first: draw or type your signature.", "error");
          brandBox.open = true;
          return;
        }
        send.disabled = true;
        TK.api("/api/employer/hr/offers", { method: "POST", body: { applicationId: c.pvApp, terms: t, letter: letterOut(), expiresDays: c.offerDays || 7, brandId: c.offerBrandId || void 0 } }).then(function() {
          c.offerLetter = null;
          TK.toast("Offer sent. They'll review it in Puente VA.", "ok");
          sync = null;
          TK.go("#hr/pipeline/" + c.id);
        }, function(err) {
          send.disabled = false;
          TK.toast(T(err.message), "error");
        });
      }, "btn btn-primary btn-sm");
      var brandBox = brandEditor(refreshPreview);
      var brandPick = h("span", {});
      loadBrands().then(function(list) {
        if (!list.length) return;
        brandPick.appendChild(h("span", { className: "tk-label", text: "Send under" }));
        brandPick.appendChild(TK.cell(c.offerBrandId || "", function(v) {
          c.offerBrandId = v;
          refreshPreview();
        }, { label: "Send under", options: [["", brandCache && brandCache.company || state.vars.company || T("Your company")]].concat(list.map(function(x) {
          return [x.id, x.brand.company || T("Company brand")];
        })) }));
      });
      var wordBox = isFree() ? h("p", { className: "small muted" }, [h("span", { className: "tk-hr-pro", text: "Pro" }), " " + T("Editing the letter's wording is included in Pro.")]) : h("details", { className: "tk-ea-guide" }, [h("summary", {}, [h("strong", { text: T("Letter wording") }), h("span", { className: "small muted", text: " · " + T("edit the opening, the terms and the closing for this offer") })]), wording]);
      var pv = TK.btn("Preview the letter", function() {
        preview.hidden = !preview.hidden;
        pv.textContent = T(preview.hidden ? "Preview the letter" : "Hide the preview");
        refreshPreview();
      });
      wordBox.addEventListener("input", function() {
        clearTimeout(wordBox.tm);
        wordBox.tm = setTimeout(refreshPreview, 300);
      });
      var wrapEl = h("div", { className: "tk-hr-offer-form" }, [h("div", { className: "tk-form" }, [f("Role", "role"), f("Rate", "rate", { placeholder: T("e.g. $8 per hour, or $1,200 per month") }), f("Hours per week", "hours", { type: "number", min: 1 }), f("Working schedule", "schedule", { placeholder: T("e.g. Mon–Fri, 9 am–5 pm US Eastern") }), f("Start date", "start", { type: "date" }), f("PayPal payment schedule", "pay", { options: [["", T("Choose…")]].concat(PAY.map(function(p) {
        return [p, T(p)];
      })) }), f("Trial period", "trial", { placeholder: T("e.g. First 30 days") }), f("Notice to end", "notice", { placeholder: T("e.g. 2 weeks, either side") }), f("Client contact", "contact"), f("Scope of work (one task per line)", "scope", { rows: 4, wide: true }), f("Anything else to include", "extra", { rows: 2, wide: true }), f("Message with the offer (optional)", "note", { rows: 2, wide: true })]), brandBox, wordBox, h("div", { className: "tk-add-row" }, [brandPick, pv]), preview, h("div", { className: "tk-add-row" }, [h("span", { className: "tk-label", text: "Respond by" }), exp, send, TK.btn("Cancel", function() {
        editing = false;
        draw();
      }, "btn-link")]), h("p", { className: "small muted", text: T("They accept by typing their full name; the date is recorded and you both get a printable copy. For a full contract, use your own agreement too.") })]);
      wrapEl.addEventListener("input", function() {
        clearTimeout(wrapEl.tm);
        wrapEl.tm = setTimeout(refreshPreview, 300);
      });
      wrapEl.addEventListener("change", function() {
        setTimeout(refreshPreview, 50);
      });
      if (L) drawWording();
      else loadBrand().then(function(br) {
        L = letterFromBrand(br);
        drawWording();
      }, function() {
        L = letterFromBrand({});
        drawWording();
      });
      return wrapEl;
    }
    function draw() {
      TK.clear(box);
      box.appendChild(h("span", { className: "tk-label", text: "Offer" }));
      if (o && !editing) {
        var LBL = { sent: o.viewed ? T("Viewed, waiting for their answer") : T("Sent, not opened yet"), accepted: T("Accepted ✓"), declined: T("Declined"), expired: T("Expired"), withdrawn: T("Withdrawn"), replaced: T("Replaced") };
        box.appendChild(h("p", { className: "small" }, [h("strong", { text: LBL[o.status] || o.status }), o.version > 1 ? " · " + T("version") + " " + o.version : "", o.status === "sent" ? " · " + T("respond by") + " " + TK.fmtDay(String(o.expiresAt).slice(0, 10)) : ""]));
        box.appendChild(h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-secondary btn-sm", href: "offer.html?o=" + encodeURIComponent(o.id), text: T("Open the offer") }), o.status !== "accepted" ? TK.btn(o.status === "sent" ? "Revise" : "Send a new offer", function() {
          editing = true;
          draw();
        }) : null, o.status === "sent" ? TK.btn("Withdraw", function() {
          if (!window.confirm(T("Withdraw this offer? We'll tell them in Messages."))) return;
          TK.api("/api/employer/hr/offers/" + encodeURIComponent(o.id) + "/withdraw", { method: "POST", body: {} }).then(function() {
            sync = null;
            TK.go("#hr/pipeline/" + c.id);
          }, function(err) {
            TK.toast(T(err.message), "error");
          });
        }, "btn-link btn-link-danger") : null]));
        return;
      }
      if (!editing) {
        box.appendChild(TK.btn("Make an offer", function() {
          editing = true;
          draw();
        }));
        return;
      }
      box.appendChild(form());
    }
    draw();
    return box;
  }
  var screenCache = {};
  function loadScreen(jobId, force) {
    var x = screenCache[jobId];
    if (x && !force && Date.now() - x.at < 3e4) return Promise.resolve(x.data);
    return TK.api("/api/employer/hr/screen/" + encodeURIComponent(jobId)).then(function(d) {
      screenCache[jobId] = { at: Date.now(), data: d };
      return d;
    });
  }
  var Q_TYPES = [["choice", "Multiple choice"], ["yesno", "Yes / no"], ["text", "Short written answer"], ["voice", "Voice answer"]];
  function screenFormCard(job) {
    var box = h("details", { className: "tk-ea-guide tk-hr-screen" });
    var body = h("div", {}, [h("p", { className: "small muted", text: T("Loading…") })]), qs = [], active = true, intro = "";
    box.appendChild(h("summary", {}, [h("strong", { text: T("Screening questions") }), h("span", { className: "small muted", text: " · " + T("short questions applicants answer before you interview") })]));
    box.appendChild(body);
    function draw(d) {
      TK.clear(body);
      body.appendChild(h("p", { className: "small muted", text: T("Ask only about must-haves for the job: hours, software, experience, language. A must-have that isn't met shows a warning; you always decide.") }));
      var nAnswered = (d.answers || []).filter(function(a) {
        return a.submittedAt;
      }).length;
      if (nAnswered) body.appendChild(h("p", { className: "tk-tip small", text: nAnswered + " " + T(nAnswered === 1 ? "applicant already answered." : "applicants already answered.") + " " + T("You can still edit: new applicants get the new version. Changing a question's type can hide earlier answers to it.") }));
      var introTa = h("textarea", { rows: 2, maxlength: "600", placeholder: T("e.g. Thanks for applying! These help us move faster. Please answer in English."), "aria-label": T("Message above the questions (optional)") });
      introTa.value = intro;
      introTa.addEventListener("input", function() {
        intro = introTa.value;
      });
      body.appendChild(h("label", { className: "tk-field tk-field-wide" }, [h("span", { className: "tk-label", text: "Message above the questions (optional)" }), introTa]));
      var others = (sync ? sync.jobs : []).filter(function(j) {
        return j.id !== job.id;
      });
      if (others.length) body.appendChild(h("div", { className: "tk-add-row" }, [h("span", { className: "small", text: T("Copy questions from") }), TK.cell("", function(v) {
        if (!v) return;
        loadScreen(v, true).then(function(o) {
          if (!o.questions.length) {
            TK.toast("That job has no screening questions yet.", "error");
            return;
          }
          qs = qs.concat(o.questions.map(function(q) {
            return Object.assign({}, q, { id: "q" + Math.random().toString(36).slice(2, 9) });
          })).slice(0, 10);
          if (!intro && o.intro) intro = o.intro;
          draw(d);
          TK.toast("Copied. Check them, then save.", "ok");
        }, function(err) {
          TK.toast(T(err.message), "error");
        });
      }, { label: "Copy questions from", options: [["", T("Choose a job…")]].concat(others.map(function(j) {
        return [j.id, j.title];
      })) })]));
      qs.forEach(function(q, i) {
        var typeSel = TK.cell(q.type, function(v) {
          q.type = v;
          if (v === "choice" && !q.options) q.options = ["", ""];
          draw(d);
        }, { label: "Type", options: Q_TYPES.filter(function(t) {
          return !isFree() || t[0] !== "voice" || q.type === "voice";
        }).map(function(t) {
          return [t[0], T(t[1]) + (t[0] === "voice" && isFree() ? " (Pro)" : "")];
        }) });
        var text = h("input", { type: "text", placeholder: T("Your question"), "aria-label": T("Your question") });
        text.value = q.text || "";
        text.addEventListener("input", function() {
          q.text = text.value;
        });
        var must = h("input", { type: "checkbox", checked: !!q.must });
        must.addEventListener("change", function() {
          q.must = must.checked;
        });
        var extra = null;
        if (q.type === "choice") {
          var opts = h("textarea", { rows: 3, placeholder: T("One option per line"), "aria-label": T("Options") });
          opts.value = (q.options || []).join("\n");
          opts.addEventListener("input", function() {
            q.options = opts.value.split("\n").map(function(x) {
              return x.trim();
            }).filter(Boolean);
          });
          var pref = h("input", { type: "text", placeholder: T("Preferred answer(s), exactly as written, comma-separated"), "aria-label": T("Preferred answers") });
          pref.value = (q.preferred || []).join(", ");
          pref.addEventListener("input", function() {
            q.preferred = pref.value.split(",").map(function(x) {
              return x.trim();
            }).filter(Boolean);
          });
          extra = h("div", {}, [opts, pref]);
        } else if (q.type === "yesno") {
          extra = TK.cell(q.preferred || "", function(v) {
            q.preferred = v;
          }, { label: "Preferred answer", options: [["", T("No preference")], ["yes", T("Yes")], ["no", T("No")]] });
        } else if (q.type === "voice") {
          extra = TK.cell(q.lang || "en", function(v) {
            q.lang = v;
          }, { label: "Language", options: [["en", T("Answer in English")], ["es", T("Answer in Spanish")]] });
        }
        body.appendChild(h("div", { className: "tk-hr-sq" }, [h("div", { className: "tk-ea-add" }, [h("strong", { text: i + 1 + "." }), typeSel, text, h("span", { className: "tk-hr-sq-tools" }, [i ? h("button", { type: "button", className: "btn-link", "aria-label": T("Move up"), title: T("Move up"), text: "↑", onclick: function() {
          qs.splice(i - 1, 0, qs.splice(i, 1)[0]);
          draw(d);
        } }) : null, i < qs.length - 1 ? h("button", { type: "button", className: "btn-link", "aria-label": T("Move down"), title: T("Move down"), text: "↓", onclick: function() {
          qs.splice(i + 1, 0, qs.splice(i, 1)[0]);
          draw(d);
        } }) : null, qs.length < 10 ? h("button", { type: "button", className: "btn-link", "aria-label": T("Duplicate"), title: T("Duplicate"), text: "⧉", onclick: function() {
          qs.splice(i + 1, 0, JSON.parse(JSON.stringify(Object.assign({}, q, { id: "q" + Date.now().toString(36) }))));
          draw(d);
        } }) : null, h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
          qs.splice(i, 1);
          draw(d);
        } })])]), extra, h("label", { className: "tk-check", style: "border:0;padding:2px 0" }, [must, h("span", { text: T("Must-have") })])]));
      });
      var activeCb = h("input", { type: "checkbox", checked: active });
      activeCb.addEventListener("change", function() {
        active = activeCb.checked;
      });
      var pending = (d.answers || []).length, unsent = state.candidates.filter(function(x) {
        return x.jobId === job.id && x.pvApp && !x.screening && !x.declined;
      }).length;
      body.appendChild(h("div", { className: "tk-add-row" }, [qs.length < 10 ? TK.btn("+ Add a question", function() {
        if (isFree() && qs.length >= hrPlan.limits.screenQuestions) {
          if (window.PVPlanPrompt) window.PVPlanPrompt({ message: T("The Free plan includes 3 screening questions per job. Pro includes up to 10.") });
          return;
        }
        qs.push({ id: "q" + Date.now().toString(36), type: "yesno", text: "", must: false });
        draw(d);
      }) : null, TK.btn("✦ Draft with AI", function(e) {
        var b = e.target;
        b.disabled = true;
        hrAi({ task: "screen", jobId: job.id }).then(function(r) {
          qs = r.questions || [];
          draw(d);
          TK.toast("Drafted. Check and edit them, then save.", "ok");
        }, function(err) {
          b.disabled = false;
          TK.toast(T(err.message), "error");
        });
      })]));
      body.appendChild(h("label", { className: "tk-check", style: "border:0" }, [activeCb, h("span", { text: T("Include the link when new applicants are thanked automatically") })]));
      body.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Save questions", function() {
        TK.api("/api/employer/hr/screen/" + encodeURIComponent(job.id), { method: "PUT", body: { questions: qs, active, intro } }).then(function(r) {
          qs = r.questions;
          intro = r.intro || "";
          screenCache[job.id] = null;
          TK.toast("Saved.", "ok");
          loadScreen(job.id, true).then(draw);
        }, function(err) {
          TK.toast(T(err.message), "error");
        });
      }, "btn btn-primary btn-sm"), d.questions.length && unsent ? TK.btn(T("Send to") + " " + unsent + " " + T(unsent === 1 ? "applicant" : "applicants"), function(e) {
        var b = e.target;
        b.disabled = true;
        TK.api("/api/employer/hr/screen/" + encodeURIComponent(job.id) + "/send", { method: "POST", body: {} }).then(function(r) {
          TK.toast(r.sent + " " + T("applicants got the questions."), "ok");
          sync = null;
          TK.go("#hr/pipeline");
        }, function(err) {
          b.disabled = false;
          TK.toast(T(err.message), "error");
        });
      }) : null, pending ? h("span", { className: "small muted", text: (d.answers || []).filter(function(a) {
        return a.submittedAt;
      }).length + " / " + pending + " " + T("answered") }) : null]));
    }
    box.addEventListener("toggle", function() {
      if (!box.open || box.loaded) return;
      box.loaded = true;
      loadScreen(job.id, true).then(function(d) {
        qs = (d.questions || []).map(function(q) {
          return Object.assign({}, q);
        });
        active = d.active || !d.questions.length;
        intro = d.intro || "";
        draw(d);
      }, function() {
        TK.clear(body).appendChild(h("p", { className: "small muted", text: T("Couldn't load the questions.") }));
      });
    });
    return box;
  }
  function screenAnswersBox(c) {
    var box = h("div", { className: "tk-hr-answers" });
    if (!c.pvApp || !c.jobId) return box;
    loadScreen(c.jobId).then(function(d) {
      if (!d.questions || !d.questions.length) return;
      var a = (d.answers || []).filter(function(x) {
        return x.applicationId === c.pvApp;
      })[0];
      box.appendChild(h("span", { className: "tk-label", text: "Screening answers" }));
      if (!a || !a.submittedAt) {
        box.appendChild(h("p", { className: "small" }, [a && a.sentAt ? T("Questions sent") + " " + TK.fmtDay(String(a.sentAt).slice(0, 10)) + ". " + T("Waiting for their answers.") : T("Not sent yet.") + " ", !a ? TK.btn("Send the questions", function(e) {
          var b = e.target;
          b.disabled = true;
          TK.api("/api/employer/hr/screen/" + encodeURIComponent(c.jobId) + "/send", { method: "POST", body: { applicationIds: [c.pvApp] } }).then(function() {
            screenCache[c.jobId] = null;
            sync = null;
            TK.go("#hr/pipeline/" + c.id);
          }, function(err) {
            b.disabled = false;
            TK.toast(T(err.message), "error");
          });
        }, "btn-link") : null]));
        return;
      }
      var sc = a.score || { ok: 0, total: 0, flags: [] };
      box.appendChild(h("p", { className: "small" }, [h("strong", { text: T("Answered") + " " + TK.fmtDay(String(a.submittedAt).slice(0, 10)) }), sc.total ? " · " + sc.ok + "/" + sc.total + " " + T("match your preferred answers") : ""]));
      if (sc.flags.length) box.appendChild(h("p", { className: "tk-late-text small" }, [T("Must-have not met") + ": ", h("span", { "data-no-translate": "", text: sc.flags.join(" · ") })]));
      d.questions.forEach(function(q) {
        var v = a.answers[q.id], good = q.type === "choice" ? (q.preferred || []).indexOf(v) !== -1 : q.type === "yesno" && q.preferred ? v === q.preferred : null;
        box.appendChild(h("div", { className: "tk-hr-q" }, [h("p", { className: "small" }, [h("strong", { "data-no-translate": "", text: q.text })]), q.type === "voice" ? a.audio.indexOf(q.id) !== -1 ? h("audio", { controls: "controls", preload: "none", src: "/api/screening/" + encodeURIComponent(c.pvApp) + "/audio/" + q.id }) : h("p", { className: "small muted", text: T("No recording.") }) : h("p", { className: "small" }, [good === true ? "✓ " : good === false ? "✗ " : "", h("span", { "data-no-translate": "", text: q.type === "yesno" ? T(v === "yes" ? "Yes" : v === "no" ? "No" : "—") : v || "—" })])]));
      });
      var out = h("div", { className: "tk-ai-out" });
      box.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("✦ Summarize with AI", function(e) {
        var b = e.target;
        b.disabled = true;
        TK.clear(out).appendChild(h("p", { className: "small muted", text: T("Reading the answers…") }));
        hrAi({ task: "answers", applicationId: c.pvApp }).then(function(r) {
          TK.clear(out).appendChild(h("div", { className: "tk-ai-result", "data-no-translate": "" }, [h("p", { className: "small", text: r.summary }), r.good.length ? h("ul", { className: "small tk-ea-ol" }, r.good.map(function(x) {
            return h("li", { text: "✓ " + x });
          })) : null, r.check.length ? h("ul", { className: "small tk-ea-ol" }, r.check.map(function(x) {
            return h("li", { text: "? " + x });
          })) : null]));
          b.disabled = false;
        }, function(err) {
          b.disabled = false;
          TK.clear(out).appendChild(h("p", { className: "tk-late-text small", text: T(err.message) }));
        });
      }), h("a", { className: "btn-link", href: "screening.html?a=" + encodeURIComponent(c.pvApp), text: T("Open the answers page") })]));
      box.appendChild(out);
    }).catch(function() {
    });
    return box;
  }
  var REF_QS = ["How do you know {name}, and for how long did you work together?", "What did {name} do for you day to day?", "What were {name}'s strongest skills?", "Where could {name} improve, or what support helped them do their best work?", "How reliable was {name} with deadlines, hours and being reachable?", "How was their communication in English and in Spanish, with clients, crews or your team?", "Would you work with {name} again? Why?"];
  function refsBox(c) {
    c.refs = c.refs || [];
    var box = h("details", { className: "tk-ea-guide tk-hr-refs" });
    var first = String(c.name || "").split(" ")[0] || T("the candidate");
    box.open = !!c.refs.length && rankOf(c.stage, c.jobId) >= STAGE_RANK.interview;
    function draw() {
      TK.clear(box);
      var done = c.refs.filter(function(r) {
        return r.status === "done";
      }).length;
      box.appendChild(h("summary", {}, [h("strong", { text: T("References") }), h("span", { className: "small muted", text: " · " + (c.refs.length ? done + " / " + c.refs.length + " " + T("done") : T("call one or two before you make an offer")) })]));
      box.appendChild(h("p", { className: "small muted", text: T("Ask the candidate first, and only call people they give you. Keep notes factual and about the work.") }));
      var ask = { en: "Hi " + first + ",\n\nYou're one of our final candidates. Could you share two work references (a past client or manager) we can call? Please send their name, how you worked together, and the best email or phone to reach them, and let them know we may contact them.\n\nThank you!", es: "Hola, " + first + ":\n\nEres de los candidatos finales. ¿Podrías compartirnos dos referencias laborales (un cliente o jefe anterior) a quienes podamos llamar? Envíanos su nombre, cómo trabajaron juntos y el mejor correo o teléfono para contactarles, y avísales que quizá les llamemos.\n\n¡Gracias!" };
      box.appendChild(h("div", { className: "tk-add-row", style: "margin:4px 0 8px" }, [TK.btn("Copy “ask for references” (English)", function() {
        TK.copyText(ask.en);
      }), TK.btn("Copiar en español", function() {
        TK.copyText(ask.es);
      }), c.pvConv ? h("a", { className: "btn-link", href: "messages.html?c=" + encodeURIComponent(c.pvConv), text: T("Open their conversation") }) : null]));
      c.refs.forEach(function(r, i) {
        r.answers = r.answers || {};
        function f(label, key, o) {
          return TK.field(label, r[key], function(v) {
            r[key] = v;
            persist();
            if (key === "status") draw();
          }, o);
        }
        var qs = h("div", { className: "tk-hr-refq", hidden: r.open ? null : "hidden" }, REF_QS.map(function(q, qi) {
          return h("div", { className: "tk-hr-q" }, [h("p", {}, [h("strong", { text: qi + 1 + ". " }), T(q).replace(/\{name\}/g, first)]), TK.cell(r.answers[qi] || "", function(v) {
            r.answers[qi] = v;
            persist();
          }, { label: "Notes", placeholder: T("What they said") })]);
        }));
        box.appendChild(h("div", { className: "tk-hr-ref" }, [h("div", { className: "tk-form" }, [f("Name", "name"), f("How they know the candidate", "relation", { placeholder: T("e.g. Former client, 2 years") }), f("Email or phone (from the candidate)", "contact"), f("Status", "status", { options: [["todo", T("To call")], ["done", T("Done")], ["noanswer", T("No answer")]] }), f("Overall impression (1–5)", "verdict", { options: [["", "—"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]] })]), h("div", { className: "tk-add-row" }, [TK.btn(r.open ? "Hide the questions" : "Open the questions", function() {
          r.open = !r.open;
          persist();
          draw();
        }), TK.btn("Remove", function() {
          c.refs.splice(i, 1);
          persist();
          draw();
        }, "btn-link btn-link-danger")]), qs]));
      });
      box.appendChild(TK.btn("+ Add a reference", function() {
        c.refs.push({ id: TK.uid(), name: "", relation: "", contact: "", status: "todo", verdict: "", answers: {}, open: true });
        persist();
        box.open = true;
        draw();
      }));
    }
    draw();
    return box;
  }
  function declineText(c, L) {
    var name = String(c.name || "").split(" ")[0] || (L === "es" ? "hola" : "there"), job = c.role || (L === "es" ? "el puesto" : "the role"), co = state.vars.company || "", me = state.vars.my_name || "";
    var sign = [me, co].filter(Boolean).join("\n");
    var after = rankOf(c.stage, c.jobId) >= STAGE_RANK.interview;
    if (L === "es") return after ? "Hola, " + name + ":\n\nGracias por tomarte el tiempo de entrevistarte para el puesto de " + job + ". Disfrutamos mucho la conversación. Después de pensarlo con cuidado, decidimos continuar con otra persona.\n\nFue una decisión difícil. Nos dará gusto saber de ti en futuras vacantes.\n\nTe deseamos lo mejor," + (sign ? "\n" + sign : "") : "Hola, " + name + ":\n\nGracias por tu solicitud para el puesto de " + job + ". Después de revisar las solicitudes, decidimos continuar con personas cuya experiencia se ajusta más a este puesto.\n\nAgradecemos tu interés y te deseamos mucho éxito en tu búsqueda." + (sign ? "\n\n" + sign : "");
    return after ? "Hi " + name + ",\n\nThank you for taking the time to interview for the " + job + " role. We enjoyed speaking with you. After careful consideration, we've decided to move forward with another candidate.\n\nThis was a difficult decision. We'd be glad to hear from you for future roles.\n\nBest wishes," + (sign ? "\n" + sign : "") : "Hi " + name + ",\n\nThank you for applying for the " + job + " role. After reviewing the applications, we've decided to move forward with candidates whose experience is a closer match for this role.\n\nWe appreciate your interest and wish you the best in your search." + (sign ? "\n\n" + sign : "");
  }
  function declineBox(c) {
    var box = h("div", { className: "tk-hr-decline" });
    function draw(open) {
      TK.clear(box);
      if (c.declined) {
        box.appendChild(h("p", { className: "small" }, [h("strong", { text: c.told ? T("You told them you're not moving forward.") : T("Marked as not moving forward.") }), " ", TK.btn("Put back in the pipeline", function() {
          c.declined = false;
          persist();
          TK.go("#hr/pipeline/" + c.id);
        }, "btn-link")]));
        return;
      }
      if (!open) {
        box.appendChild(TK.btn("Not moving forward…", function() {
          draw(true);
        }, "btn-link btn-link-danger"));
        return;
      }
      var L = c.lang || "en";
      var langSel = TK.cell(L, function(v) {
        L = v;
        txt.value = declineText(c, L);
      }, { label: "Language", options: [["en", "English"], ["es", "Español"]] });
      var txt = h("textarea", { rows: 8, "aria-label": T("Message") });
      txt.value = declineText(c, L);
      var go = TK.btn(c.pvApp ? T("Send in Puente VA") : T("Mark as not moving forward"), function() {
        if (!c.pvApp) {
          c.declined = true;
          persist();
          TK.copyText(txt.value);
          TK.toast("Marked. The message is copied so you can send it yourself.", "ok");
          TK.go("#hr/pipeline");
          return;
        }
        go.disabled = true;
        TK.api("/api/employer/hr/applications/" + encodeURIComponent(c.pvApp) + "/decline", { method: "POST", body: { message: txt.value } }).then(function() {
          c.declined = true;
          c.told = true;
          persist();
          TK.toast("Sent. Thank you for letting them know.", "ok");
          TK.go("#hr/pipeline");
        }, function(err) {
          go.disabled = false;
          TK.toast(T(err.message), "error");
        });
      }, "btn btn-primary btn-sm");
      box.appendChild(h("div", { className: "tk-hr-decline-open" }, [h("strong", { text: T("Let them know kindly") }), h("p", { className: "small muted", text: T("Candidates who hear back, even with a no, think better of you and apply again. Professional recruiters reply within a few days at every stage.") }), h("div", { className: "tk-ea-add" }, [h("span", { className: "tk-label", text: "Language" }), langSel]), txt, h("div", { className: "tk-add-row" }, [go, TK.btn("Cancel", function() {
        draw(false);
      }, "btn-link")])]));
    }
    draw(false);
    return box;
  }
  var TEST_STATUS = [["sent", "Sent"], ["submitted", "Submitted"], ["reviewed", "Reviewed"], ["skipped", "Skipped"]];
  function testsBox(c) {
    c.tests = c.tests || [];
    var box = h("div", { className: "tk-hr-tests" });
    function draw() {
      TK.clear(box);
      box.appendChild(h("span", { className: "tk-label", text: "Skills tests" }));
      if (!c.tests.length) box.appendChild(h("p", { className: "small muted", style: "margin:2px 0", text: T("A short, real task shows more than an interview. Paying for anything over an hour is fair and attracts better candidates.") }));
      c.tests.forEach(function(t, i) {
        function f(label, key, o) {
          return TK.field(label, t[key], function(v) {
            t[key] = v;
            persist();
            if (key === "status" || key === "result") draw();
          }, o);
        }
        box.appendChild(h("div", { className: "tk-hr-test" }, [h("div", { className: "tk-form" }, [f("Task", "title", { placeholder: T("e.g. Quantity takeoff of a 2-page floor plan") }), f("Due", "due", { type: "date" }), f("Status", "status", { options: TEST_STATUS.map(function(x) {
          return [x[0], T(x[1])];
        }) }), f("Paid?", "paid", { placeholder: T("e.g. Yes, $20, or No") }), f("Result (1–5)", "result", { options: [["", "—"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]] }), f("Notes", "notes")]), h("button", { type: "button", className: "tk-x", "aria-label": "Remove", text: "×", onclick: function() {
          c.tests.splice(i, 1);
          persist();
          draw();
        } })]));
      });
      box.appendChild(TK.btn("+ Add a skills test", function() {
        c.tests.push({ id: TK.uid(), title: "", due: "", status: "sent", paid: "", result: "", notes: "", sent: TK.today() });
        persist();
        draw();
      }));
    }
    draw();
    return box;
  }
  function editor(c) {
    function f(label, key, o) {
      return TK.field(label, c[key], function(v) {
        c[key] = v;
        persist();
      }, o);
    }
    var info = c.pvApp ? h("div", { className: "tk-hr-site" }, [h("div", { className: "tk-hr-site-top" }, [face(c, 56), h("div", {}, [h("strong", { user: true, text: c.name }), h("div", { className: "small muted", user: true, text: [c.headline, c.city].filter(Boolean).join(" · ") }), h("div", { className: "small" }, [T("Applied for") + " ", h("span", { user: true, text: c.role }), c.appliedAt ? " · " + TK.fmtDay(String(c.appliedAt).slice(0, 10)) : ""]), pills(c)])]), h("dl", { className: "tk-hr-facts small" }, [langLine(c) ? [h("dt", { text: T("Languages") }), h("dd", { text: langLine(c) + (c.interp ? " · " + T("interpreting ready") : "") })] : null, c.varieties && c.varieties.length ? [h("dt", { text: T("Spanish varieties") }), h("dd", { text: c.varieties.map(T).join(", ") })] : null, c.have && c.have.length ? [h("dt", { text: T("Has") }), h("dd", { user: true, text: c.have.join(", ") })] : null, c.missing && c.missing.length ? [h("dt", { text: T("Missing") }), h("dd", { user: true, text: c.missing.join(", ") })] : null, c.rate ? [h("dt", { text: T("Expected rate") }), h("dd", { user: true, text: c.rate })] : null, c.hours ? [h("dt", { text: T("Hours") }), h("dd", { user: true, text: c.hours })] : null, c.startAvail ? [h("dt", { text: T("Can start") }), h("dd", { user: true, text: c.startAvail })] : null].reduce(function(a, x) {
      return x ? a.concat(x) : a;
    }, [])), h("div", { className: "tk-add-row" }, siteLinks(c))]) : null;
    return TK.card("Candidate", [info, h("div", { className: "tk-form" }, [f("Name", "name"), f("Target role", "role"), f("Email", "email", { type: "email" }), f("Phone / WhatsApp", "phone"), TK.field("Spanish variety", c.variety, function(v) {
      c.variety = v;
      persist();
    }, { options: [["", T("Not set")]].concat(VARIETIES.map(function(v) {
      return [v, T(v)];
    })) }), TK.field("Stage", colOf(c, stagesFor(c.jobId)), function(v) {
      c.stage = v;
      persist();
      TK.go("#hr/pipeline/" + c.id);
    }, { options: stagesFor(c.jobId).map(function(s) {
      return [s[0], labelOf(s)];
    }) }), f("Puente VA assessment summary", "assess", { wide: true, placeholder: T("e.g. English: Advanced · Spanish: Native · Match: 82%") }), f("Notes", "notes", { rows: 3, wide: true })]), h("div", { className: "tk-add-row" }, [h("span", { className: "tk-label", text: "Rating" }), stars(c)]), offerBox(c), screenAnswersBox(c), testsBox(c), refsBox(c), declineBox(c), aiCandidateBox(c), h("p", { className: "small muted", text: "Only store names, contact details, notes and scores here. Never IDs, tax numbers or bank details." }), h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-secondary btn-sm", href: "#hr/pipeline", text: T("Done") }), h("a", { className: "btn btn-secondary btn-sm", href: "#hr/interviews/" + c.id, text: T("Interview scorecard") }), c.stage === "hired" ? h("a", { className: "btn btn-secondary btn-sm", href: "#hr/onboarding/" + c.id, text: T("Onboarding") }) : null, c.pvApp || c.scoreLinks ? TK.btn("Erase this candidate now", function() {
      if (!window.confirm(T("Erase everything you keep about this candidate: notes, scores, screening answers, recordings and interview times? Their application stays on Puente VA. This can't be undone."))) return;
      TK.api("/api/employer/hr/erase", { method: "POST", body: { candidateKey: c.id, applicationId: c.pvApp || "" } }).then(function() {
        if (c.pvApp && state.hiddenApps.indexOf(c.pvApp) === -1) state.hiddenApps.push(c.pvApp);
        state.candidates.splice(state.candidates.indexOf(c), 1);
        persist();
        screenCache = {};
        TK.toast("Erased.", "ok");
        TK.go("#hr/pipeline");
      }, function(err) {
        TK.toast(T(err.message), "error");
      });
    }, "btn-link btn-link-danger") : null, TK.btn(c.pvApp ? "Remove from pipeline" : "Delete candidate", function() {
      if (!TK.confirmDelete(c.name || T("this candidate"))) return;
      if (c.pvApp) state.hiddenApps.push(c.pvApp);
      TK.api("/api/employer/hr/erase", { method: "POST", body: { candidateKey: c.id } }).catch(function() {
      });
      state.candidates.splice(state.candidates.indexOf(c), 1);
      persist();
      TK.go("#hr/pipeline");
    }, "btn-link btn-link-danger")])], "tk-ea-editor");
  }
  TK.views.hrhub = function(root) {
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "HR & Recruiting Desk" }), h("p", { className: "tk-sub", text: "Everything after someone applies: read applications, interview, schedule, send an offer and onboard your hire. Free for every client." })])]));
    var steps = [["1", "Post a job", "Describe the work. Specialists in the Philippines see it and apply.", "hire.html"], ["2", "Applicants appear in Pipeline", "Every application arrives here on its own. Open it, read it and reply for free.", "#hr/pipeline"], ["3", "Interview, offer, hire", "Book a time, send an offer, then follow the onboarding checklist.", "#hr/interviews"]];
    root.appendChild(h("ol", { className: "tk-hr-steps" }, steps.map(function(x) {
      return h("li", {}, [h("a", { href: x[3] }, [h("span", { className: "tk-hr-stepn", text: x[0] }), h("strong", { text: T(x[1]) }), h("span", { className: "small muted", text: T(x[2]) })])]);
    })));
    var CARDS = [["pipeline", "Pipeline", "Every applicant to your job posts, from new application to hired. Start here."], ["interviews", "Interviews", "Question sets for each role and a 1–5 scorecard, so every candidate gets a fair interview."], ["schedule", "Schedule", "Offer times that suit you and the Philippines; candidates pick one and both get a reminder."], ["templates", "Templates", "Bilingual HR messages and a printable contractor offer summary."], ["onboarding", "Onboarding", "A checklist and a first-30-days plan with check-in reminders for each new hire."], ["reports", "Reports", "Your hiring funnel, where candidates drop off, and how fast you reply and hire."], ["settings", "Automations & settings", "Thank applicants and close out jobs automatically, set screening questions and your offer letterhead."]];
    var grid = h("div", { className: "tk-tiles tk-tiles-grid" });
    CARDS.forEach(function(c) {
      grid.appendChild(h("a", { className: "tk-tile", href: "#hr/" + c[0] }, [h("img", { className: "tk-tile-img", src: window.PVBASE + "img/hr/" + c[0] + ".jpg", alt: "", width: "400", height: "300" }), h("span", { className: "tk-tile-body" }, [h("strong", { text: T(c[1]) }), h("span", { className: "tk-tile-text", text: T(c[2]) }), h("span", { className: "tk-tile-count", "data-count": c[0] })])]));
    });
    root.appendChild(grid);
    if (TK.hrState) TK.hrState().then(function(st) {
      var n = st.candidates.length, hired = st.candidates.filter(function(c) {
        return c.stage === "hired";
      }).length;
      var a = root.querySelector('[data-count="pipeline"]');
      if (a && n) a.textContent = n + " " + T(n === 1 ? "candidate" : "candidates");
      var b = root.querySelector('[data-count="onboarding"]');
      if (b && hired) b.textContent = hired + " " + T(hired === 1 ? "hire" : "hires");
    }).catch(function() {
    });
  };
  function howItWorks(body) {
    var KEY = "pv-hr-howto", seen = false;
    try {
      seen = localStorage.getItem(KEY) === "1";
    } catch (e) {
    }
    var rows = [["new", "New application", "Someone applied. Open their application and read it. It's free, and so is replying."], ["screen", "Screening", "Check their answers and language results. Message them if you need to know more."], ["interview", "Interview", "Offer times; they pick one, and you both get a reminder."], ["offer", "Offer", "Send the contractor offer summary and wait for their yes."], ["hired", "Hired", "Mark them hired. Their onboarding checklist starts."]];
    function jump(key) {
      var root = body.closest ? body.closest(".tk-view") || body : body;
      var target = root.querySelector('.tk-col[data-stage="' + key + '"]') || root.querySelector(".tk-hr-table") || root.querySelector(".tk-hr-first") || root.querySelector(".tk-hr-board");
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "start", inline: "center" });
      target.classList.remove("tk-flash");
      void target.offsetWidth;
      target.classList.add("tk-flash");
      setTimeout(function() {
        target.classList.remove("tk-flash");
      }, 2200);
    }
    var box = h("details", { className: "tk-hr-howto" }, [h("summary", {}, [h("strong", { text: T("New to hiring? How this works") })]), h("ol", { className: "tk-hr-howsteps" }, rows.map(function(r) {
      return h("li", {}, [h("button", { type: "button", className: "tk-hr-stepbtn", title: T("Show me where"), onclick: function() {
        jump(r[0]);
      } }, [h("strong", { text: T(r[1]) }), h("span", { className: "small muted", text: T(r[2]) }), h("span", { className: "tk-hr-stepgo", text: T("Show me →") })])]);
    })), h("p", { className: "small muted", text: T("Press a step to jump to it. Each applicant is a card that moves left to right through these steps; you decide when to move them.") })]);
    if (!seen) box.open = true;
    box.addEventListener("toggle", function() {
      try {
        localStorage.setItem(KEY, box.open ? "0" : "1");
      } catch (e) {
      }
    });
    body.appendChild(box);
  }
  var TAB_VIEWS = { pipeline: function(body, current) {
    howItWorks(body);
    var jobs = sync ? sync.jobs : [];
    if (state.jobFilter !== "all" && state.jobFilter !== "manual" && !jobs.some(function(j) {
      return j.id === state.jobFilter;
    })) state.jobFilter = "all";
    var cs = visible();
    var count = function(f) {
      return state.candidates.filter(function(c2) {
        return f === "all" ? true : f === "manual" ? !c2.jobId : c2.jobId === f;
      }).length;
    };
    var chipsList = [["all", T("All jobs")]].concat(jobs.map(function(j) {
      return [j.id, j.title];
    }));
    if (state.candidates.some(function(c2) {
      return !c2.jobId;
    })) chipsList.push(["manual", T("Added by you")]);
    body.appendChild(h("div", { className: "tk-hr-sync" }, [h("span", { className: "small muted", text: sync ? "✓ " + T("Synced with your job posts and applicants") + " · " + T("new applicants appear here on their own") : T("Couldn't reach your job posts right now.") }), TK.btn("Refresh", function() {
      sync = null;
      TK.go(location.hash);
    }, "btn-link")]));
    if (chipsList.length > 1) body.appendChild(h("nav", { className: "tk-chips", "aria-label": T("Job posts") }, chipsList.map(function(x) {
      return h("a", { href: "#hr/pipeline", "aria-current": state.jobFilter === x[0] ? "page" : null, onclick: function(e) {
        e.preventDefault();
        state.jobFilter = x[0];
        persist();
        TK.go("#hr/pipeline");
      } }, [h("span", { user: x[0] !== "all" && x[0] !== "manual", text: x[1] }), h("span", { className: "tk-hr-count", text: String(count(x[0])) })]);
    })));
    var job0 = jobs.filter(function(j) {
      return j.id === state.jobFilter;
    })[0], ST = job0 ? stagesFor(job0.id) : STAGES;
    if (!state.candidates.length) body.appendChild(h("div", { className: "tk-hr-first" }, [h("strong", { text: T("No applicants yet") }), h("span", { className: "small muted", text: T("Post a job and applications appear here by themselves. You can also search specialists and message them.") }), h("span", { className: "tk-hr-first-acts" }, [h("a", { className: "btn btn-primary btn-sm", href: "hire.html", text: T("Post a job") }), h("a", { className: "btn btn-secondary btn-sm", href: "talent.html", text: T("Find specialists") })])]));
    body.appendChild(autoStrip());
    if (!job0 && jobs.length) body.appendChild(h("p", { className: "small muted", style: "margin:-4px 0 10px" }, [T("Screening questions and stages are set per job:") + " ", h("a", { href: "#hr/settings", text: T("open Automations & settings") }), " " + T("or pick a job above.")]));
    body.appendChild(h("div", { className: "tk-stats" }, ST.map(function(s) {
      return TK.stat(labelOf(s), String(cs.filter(function(c2) {
        return colOf(c2, ST) === s[0];
      }).length));
    })));
    body.appendChild(h("div", { className: "tk-add-row", style: "margin:0 0 12px" }, [TK.btn("+ Add candidate", function() {
      if (isFree() && activeCands().length >= hrPlan.freeLimits.hrCandidates) {
        if (window.PVPlanPrompt) window.PVPlanPrompt({ message: T("The Free plan tracks 3 candidates at a time in the HR Desk. Mark someone as not moving forward to free a spot, or use Pro for unlimited candidates.") });
        return;
      }
      var c2 = blankCandidate();
      state.candidates.push(c2);
      if (state.jobFilter !== "all" && state.jobFilter !== "manual") state.jobFilter = "all";
      persist();
      TK.go("#hr/pipeline/" + c2.id);
    }, "btn btn-primary btn-sm"), h("nav", { className: "tk-chips", style: "margin:0" }, [["board", "Board"], ["table", "Table"]].map(function(v) {
      return h("a", { href: "#hr/pipeline", "aria-current": state.view === v[0] ? "page" : null, text: v[1], onclick: function(e) {
        e.preventDefault();
        state.view = v[0];
        persist();
        TK.go("#hr/pipeline");
      } });
    })), h("label", { className: "tk-check tk-hr-hide", title: T("Fairer first screening: judge skills and experience before seeing faces.") }, [(function() {
      var cb = h("input", { type: "checkbox", checked: !!state.hidePhotos });
      cb.addEventListener("change", function() {
        state.hidePhotos = cb.checked;
        persist();
        TK.go(location.hash);
      });
      return cb;
    })(), h("span", { text: T("Hide photos while screening") })]), TK.btn("Download CSV", function() {
      TK.download("hr-pipeline.csv", TK.csv([["Name", "Role", "Stage", "Spanish variety", "Assessment", "Rating", "Email", "Phone", "Added", "Notes"]].concat(cs.map(function(c2) {
        return [c2.name, c2.role, stageName(c2.stage), c2.variety, c2.assess, c2.rating || "", c2.email, c2.phone, c2.added, c2.notes];
      }))));
    }), h("a", { className: "btn-link", href: "dashboard.html", text: T("Your job posts and applicants") })]));
    var lk = lockedSet(), lockedList = state.candidates.filter(function(x) {
      return lk[x.id] && inJob(x);
    });
    if (lockedList.length) body.appendChild(h("div", { className: "tk-tip tk-hr-locked" }, [h("strong", { text: lockedList.length + " " + T(lockedList.length === 1 ? "more applicant isn't tracked here" : "more applicants aren't tracked here") + " " }), h("span", { text: T("(the Free plan tracks 3 at a time): ") }), h("span", {}, lockedList.slice(0, 8).map(function(x, i) {
      return h("span", {}, [i ? ", " : "", x.pvApp && x.jobId ? h("a", { href: "applications.html?job=" + encodeURIComponent(x.jobId), user: true, text: x.name }) : h("span", { user: true, text: x.name })]);
    })), h("span", { text: ". " + T("Read them on the Applicants page, mark someone as not moving forward to free a spot, or track everyone with Pro.") + " " }), h("a", { href: "#", text: T("See plans"), onclick: function(e) {
      e.preventDefault();
      if (window.PVOpenPlans) window.PVOpenPlans();
    } })]));
    var waiting = state.candidates.filter(function(x) {
      return inJob(x) && x.pvApp && !x.declined && !x.viewedAt && !x.pvConv && x.appliedAt && Date.now() - Date.parse(x.appliedAt) > 3 * 864e5;
    });
    if (waiting.length) body.appendChild(h("p", { className: "tk-tip tk-hr-warn" }, [h("strong", { text: waiting.length + " " + T(waiting.length === 1 ? "applicant has" : "applicants have") + " " + T("waited more than 3 days for a reply") + ": " })].concat(waiting.slice(0, 6).map(function(x, i) {
      return h("span", {}, [i ? ", " : "", h("a", { href: "#hr/pipeline/" + x.id, user: true, text: x.name })]);
    })).concat([" · " + T("Open their application, or let them know you're not moving forward.")])));
    var nDeclined = state.candidates.filter(function(x) {
      return inJob(x) && x.declined;
    }).length;
    if (nDeclined) body.appendChild(h("label", { className: "tk-check", style: "border:0;padding:0 0 8px" }, [(function() {
      var cb = h("input", { type: "checkbox", checked: !!state.showDeclined });
      cb.addEventListener("change", function() {
        state.showDeclined = cb.checked;
        persist();
        TK.go("#hr/pipeline");
      });
      return cb;
    })(), h("span", { text: T("Show candidates you're not moving forward with") + " (" + nDeclined + ")" })]));
    var job = jobs.filter(function(j) {
      return j.id === state.jobFilter;
    })[0];
    if (job) {
      body.appendChild(stagesCard(job));
      body.appendChild(screenFormCard(job));
      body.appendChild(bulkCard(job));
      body.appendChild(closeOutCard(job));
    }
    var c = byId(current);
    if (c && lockedSet()[c.id]) body.appendChild(proLock("Track every candidate", "The Free plan tracks 3 candidates at a time. " + (c.name || "This applicant") + " is saved; mark someone as not moving forward to free a spot, or use Pro."));
    else if (c) body.appendChild(editor(c));
    if (!cs.length) body.appendChild(h("p", { className: "tk-empty", text: jobs.length ? "No applicants here yet. When specialists apply to your job posts, they appear here on their own." : "No candidates yet. Post a job and applicants appear here on their own, or add a candidate yourself." }));
    if (state.view === "table") {
      var t = h("table", { className: "tk-table tk-hr-table" }, [h("thead", {}, [h("tr", {}, ["Name", "Role", "Match", "Languages", "Stage", "Rating", ""].map(function(x) {
        return h("th", { text: x });
      }))])]);
      var tb = h("tbody");
      cs.forEach(function(c2) {
        tb.appendChild(h("tr", {}, [h("td", {}, [h("a", { className: "tk-hr-namecell", href: "#hr/pipeline/" + c2.id }, [face(c2, 26), h("span", { user: true, text: c2.name || T("Unnamed") })])]), h("td", { user: true, text: c2.role }), h("td", { text: c2.match !== null && c2.match !== void 0 ? c2.match + "%" : "" }), h("td", { className: "small", text: langLine(c2) }), h("td", {}, [TK.cell(colOf(c2, stagesFor(c2.jobId)), function(v) {
          c2.stage = v;
          persist();
          TK.go("#hr/pipeline");
        }, { label: "Stage", options: stagesFor(c2.jobId).map(function(s) {
          return [s[0], labelOf(s)];
        }) })]), h("td", {}, [stars(c2)]), h("td", {}, [h("a", { className: "btn-link", href: "#hr/interviews/" + c2.id, text: T("Score") })])]));
      });
      t.appendChild(tb);
      if (cs.length) body.appendChild(h("div", { className: "tk-scroll" }, [t]));
    } else if (cs.length) {
      var board = h("div", { className: "tk-kanban tk-hr-board" });
      ST.forEach(function(s, si) {
        var col = h("div", { className: "tk-col", "data-stage": s[0] });
        var list = cs.filter(function(c2) {
          return colOf(c2, ST) === s[0];
        }).sort(function(a, b) {
          return (b.rating || 0) - (a.rating || 0) || (b.match || 0) - (a.match || 0);
        });
        col.appendChild(h("h4", {}, [h("span", { user: STAGE_RANK[s[0]] === void 0, text: labelOf(s) }), h("span", { text: String(list.length) })]));
        list.forEach(function(c2) {
          col.appendChild(h("div", { className: "tk-job", tabindex: "0", role: "button", onclick: function() {
            TK.go("#hr/pipeline/" + c2.id);
          }, onkeydown: function(e) {
            if (e.key === "Enter") TK.go("#hr/pipeline/" + c2.id);
          } }, [h("div", { className: "tk-hr-cardtop" }, [face(c2, 32), h("div", {}, [h("b", { user: true, text: c2.name || T("Unnamed") }), h("span", { className: "small muted", user: true, text: c2.role })])]), langLine(c2) ? h("span", { className: "small", text: langLine(c2) }) : c2.variety ? h("span", { className: "small", text: T("Spanish") + ": " + T(c2.variety) }) : null, pills(c2), stars(c2), h("div", { className: "tk-hr-move" }, [si > 0 ? h("button", { type: "button", "aria-label": T("Move back"), text: "←", onclick: function(e) {
            e.stopPropagation();
            c2.stage = ST[si - 1][0];
            persist();
            TK.go("#hr/pipeline");
          } }) : null, si < ST.length - 1 ? h("button", { type: "button", "aria-label": T("Move forward"), text: "→", onclick: function(e) {
            e.stopPropagation();
            c2.stage = ST[si + 1][0];
            persist();
            TK.go("#hr/pipeline");
          } }) : null])]));
        });
        board.appendChild(col);
      });
      body.appendChild(board);
    }
    body.appendChild(h("p", { className: "tk-tip", text: "Tip: move candidates with the arrows, and score everyone for the same role with the same questions. It's fairer and makes the decision easier." }));
    body.appendChild(h("p", { className: "small muted", text: T("Privacy: candidates you don't hire are removed from the HR Desk") + " " + state.retentionMonths + " " + T("months after they applied, with their scorecards. Their applications stay on Puente VA.") }));
  }, interviews: function(body, current) {
    interviews(body, current);
  }, schedule: function(body) {
    schedule(body);
  }, templates: function(body, current) {
    templates(body, current);
  }, onboarding: function(body, current) {
    onboarding(body, current);
  }, reports: function(body) {
    reports(body);
  }, settings: function(body) {
    var jobs = sync ? sync.jobs : [];
    body.appendChild(h("p", { className: "small muted", text: T("Set these up once. Everything here is off or empty until you turn it on.") }));
    var auto = settingsCard();
    auto.open = true;
    body.appendChild(auto);
    body.appendChild(h("h2", { className: "tk-h2", text: T("Per job: screening questions and stages") }));
    if (!jobs.length) body.appendChild(h("p", { className: "small muted", text: T("Post a job first; then you can add its screening questions and stages here.") }));
    else {
      if (!jobs.some(function(j) {
        return j.id === state.settingsJob;
      })) state.settingsJob = jobs[0].id;
      body.appendChild(h("nav", { className: "tk-chips", "aria-label": T("Job posts") }, jobs.map(function(j) {
        return h("a", { href: "#hr/settings", "aria-current": state.settingsJob === j.id ? "page" : null, user: true, text: j.title, onclick: function(e) {
          e.preventDefault();
          state.settingsJob = j.id;
          persist();
          TK.go("#hr/settings");
        } });
      })));
      var job = jobs.filter(function(j) {
        return j.id === state.settingsJob;
      })[0];
      var sq = screenFormCard(job);
      sq.open = true;
      body.appendChild(sq);
      body.appendChild(stagesCard(job, "#hr/settings"));
    }
    body.appendChild(h("h2", { className: "tk-h2", text: T("Offer letters") }));
    body.appendChild(brandEditor(function() {
    }));
    body.appendChild(extraBrandsCard());
  } };
  function autoStrip() {
    var box = h("div", { className: "tk-tip tk-hr-autostrip" }, [h("span", { className: "small muted", text: T("Loading…") })]);
    (autoCache ? Promise.resolve({ settings: autoCache }) : TK.api("/api/employer/hr/automation")).then(function(r) {
      autoCache = r.settings || {};
      var on = AUTO.filter(function(a) {
        return autoCache[a[0]];
      });
      TK.clear(box);
      box.appendChild(h("span", { "aria-hidden": "true", text: "⚡ " }));
      if (on.length) box.appendChild(h("span", {}, [h("strong", { text: T("Automations on") + ": " }), on.map(function(a) {
        return T(a[1]);
      }).join(" · ") + " "]));
      else box.appendChild(h("span", {}, [h("strong", { text: T("Save time:") + " " }), T("Puente VA can thank new applicants, remind you about waiting ones and tell the others when you hire.") + " "]));
      box.appendChild(h("a", { href: "#hr/settings", text: T(on.length ? "Manage" : "Turn on automations") }));
    }, function() {
      TK.clear(box);
      box.appendChild(h("a", { href: "#hr/settings", text: T("Automations & settings") }));
    });
    return box;
  }
  var TRACKS = [["estimator", "Construction Estimator", ["Walk me through how you start a quantity takeoff when you receive a new set of plans.", "How do you check that a plan's scale is right before you measure?", "Which takeoff software have you used, and for which trades?", "A drawing sheet referenced in the specs is missing on bid day. What do you do?", "How do you apply waste factors, and how do you decide the percentage?", "Tell me about an estimate you double-checked and found a mistake in. How did you catch it?"]], ["pc", "Project Coordinator", ["How do you keep an RFI and submittal log up to date across several projects?", "A subcontractor keeps missing deadlines. How do you follow up without damaging the relationship?", "What goes into a good weekly update for a client?", "How do you prepare a pay application or a change order request?", "How do you organize project files so anyone on the team can find them?", "Tell me about a time you had to coordinate people in different time zones."]], ["bookkeeper", "Construction Bookkeeper", ["How do you code job costs so each project shows its real profit?", "Which accounting software have you used, and for what tasks?", "What documents do you collect from a new vendor before paying them?", "How do you handle retainage on invoices?", "Walk me through a month-end close you have done.", "A receipt is missing for an expense. What do you do?"]], ["ea", "Executive Assistant", ["How do you decide which emails need the executive and which you handle yourself?", "Two important meetings are double-booked. Walk me through how you resolve it.", "How do you plan a trip for someone who flies across several time zones?", "What would you include in a daily brief for a busy executive?", "Tell me about a time you had to say no on someone's behalf. How did you word it?", "How do you keep track of every promise made in meetings and emails?"]], ["bridge", "Bilingual Bridge Specialist", ['Translate this aloud into Spanish: "The inspector is coming Thursday at 9. Please have the site clean and the permits on the table."', 'Translate this aloud into English: "La cuadrilla no puede empezar porque no ha llegado el material."', "A client and a crew lead disagree on a call. How do you interpret without taking sides?", "Which Spanish varieties are you most comfortable with? Give an example of a word that changes between countries.", "How do you handle a technical term you don't know in the other language, in the middle of a call?", "Write a short WhatsApp message in Spanish confirming tomorrow's 7 am start and the address."]]];
  var COMPETENCIES = [["tech", "Technical skills"], ["en", "English fluency"], ["es", "Spanish fluency / regional fit"], ["rel", "Reliability / remote setup"]];
  var RUBRIC = ["1 · Not there yet", "2 · Below what the role needs", "3 · Meets the role", "4 · Strong", "5 · Outstanding"];
  function overall(c) {
    return scorecardAvg(c.scores || {});
  }
  function reqsOf(c) {
    return c.reqs || [];
  }
  function scorecardAvg(sc) {
    var v = Object.keys(sc || {}).map(function(k) {
      return +sc[k] || 0;
    }).filter(function(x) {
      return x >= 1 && x <= 5;
    });
    return v.length ? v.reduce(function(a, b) {
      return a + b;
    }, 0) / v.length : 0;
  }
  function combined(c) {
    var all = [overall(c)].concat((c.panel || []).map(function(p) {
      return scorecardAvg(p.scores || {});
    })).filter(Boolean);
    return all.length ? all.reduce(function(a, b) {
      return a + b;
    }, 0) / all.length : 0;
  }
  function areaAvg(c, key) {
    if (key === "req") {
      var all = [c.scores].concat((c.panel || []).map(function(p) {
        return p.scores || {};
      })), v = [];
      all.forEach(function(sc) {
        Object.keys(sc || {}).forEach(function(k) {
          if (k.indexOf("req:") === 0 && sc[k]) v.push(+sc[k]);
        });
      });
      return v.length ? v.reduce(function(a, b) {
        return a + b;
      }, 0) / v.length : 0;
    }
    var v = [c.scores[key] || 0].concat((c.panel || []).map(function(p) {
      return (p.scores || {})[key] || 0;
    })).filter(Boolean);
    return v.length ? v.reduce(function(a, b) {
      return a + b;
    }, 0) / v.length : 0;
  }
  function panelCard(c, track, onScores) {
    var box = h("div"), list = h("div");
    var who = h("input", { type: "text", placeholder: T("Their name (e.g. my business partner)"), "aria-label": T("Interviewer's name") });
    var add = TK.btn("Create a scoring link", function() {
      add.disabled = true;
      var qs = track[2].concat(state.customQ.map(function(q) {
        return q.text;
      }));
      TK.api("/api/employer/hr/score-links", { method: "POST", body: { candidateKey: c.id, candidate: c.name || "", role: c.role || "", questions: qs, areas: reqsOf(c), interviewer: who.value } }).then(function(r) {
        add.disabled = false;
        who.value = "";
        TK.copyText(r.url);
        TK.toast("Link copied. Send it to the other interviewer.", "ok");
        load();
      }, function(err) {
        add.disabled = false;
        TK.toast(T(err.message), "error");
      });
    }, "btn btn-primary btn-sm");
    function load() {
      TK.api("/api/employer/hr/score-links?c=" + encodeURIComponent(c.id)).then(function(r) {
        TK.clear(list);
        var panel = [];
        var mine = overall(c) > 0;
        if (!mine && r.links.some(function(l) {
          return l.scores.length;
        })) list.appendChild(h("p", { className: "tk-tip", text: T("Score this candidate yourself first. Then you'll see the other scorecards, so they don't sway your judgment.") }));
        r.links.forEach(function(l) {
          l.scores.forEach(function(x) {
            panel.push(x);
          });
          list.appendChild(h("div", { className: "tk-hr-inv" }, [h("div", {}, [h("strong", { user: true, text: l.interviewer || T("Interviewer") }), l.scores.length && !mine ? h("div", { className: "small" }, [T("Scorecard received") + " ✓ · " + T("hidden until you score")]) : l.scores.length ? h("div", { className: "small" }, l.scores.map(function(x) {
            return h("div", {}, [h("span", { user: true, text: x.scorer }), ": " + COMPETENCIES.filter(function(k) {
              return x.scores[k[0]];
            }).map(function(k) {
              return T(k[1]).split(" ")[0] + " " + x.scores[k[0]];
            }).concat(Object.keys(x.scores).filter(function(k) {
              return k.indexOf("req:") === 0;
            }).map(function(k) {
              return k.slice(4) + " " + x.scores[k];
            })).join(" · ") + " · " + T("avg") + " " + scorecardAvg(x.scores).toFixed(1), x.notes ? h("div", { className: "small muted", user: true, text: "“" + x.notes + "”" }) : null]);
          })) : h("div", { className: "small muted", text: T("Waiting for their scorecard") })]), h("div", { className: "tk-add-row", style: "margin:0" }, [TK.btn("Copy link", function() {
            TK.copyText(l.url);
          }), TK.btn("Remove", function() {
            TK.api("/api/employer/hr/score-links/" + l.token, { method: "DELETE" }).then(load);
          }, "btn-link btn-link-danger")])]));
        });
        if (!r.links.length) list.appendChild(h("p", { className: "small muted", text: T("No other interviewers yet.") }));
        if (JSON.stringify(c.panel || []) !== JSON.stringify(panel)) {
          c.panel = panel;
          if (mine) {
            var o = combined(c);
            c.rating = o ? Math.round(o) : 0;
          }
          persist();
          if (onScores) onScores();
        }
      }).catch(function() {
      });
    }
    load();
    box.appendChild(TK.card("Other interviewers", [h("p", { className: "small muted", text: "Invite a partner or manager to score this candidate on their own, without an account. They see only the candidate's name, the role and the questions." }), h("div", { className: "tk-ea-add" }, [who, add]), list]));
    return box;
  }
  function compareCard() {
    if (isFree()) return proLock("Compare candidates", "Put candidates side by side: overall score, each area, match, languages, rate and stage, with the best in each column highlighted.");
    var jobs = sync ? sync.jobs : [], f = state.jobFilter;
    var rows = visible().filter(function(c) {
      return c.stage !== "new" || overall(c) || c.panel && c.panel.length;
    });
    var chips = [["all", T("All jobs")]].concat(jobs.map(function(j) {
      return [j.id, j.title];
    }));
    var nav = chips.length > 2 ? h("nav", { className: "tk-chips" }, chips.map(function(x) {
      return h("a", { href: "#hr/interviews", "aria-current": f === x[0] ? "page" : null, user: x[0] !== "all", text: x[1], onclick: function(e) {
        e.preventDefault();
        state.jobFilter = x[0];
        persist();
        TK.go("#hr/interviews");
      } });
    })) : null;
    if (!rows.length) return TK.card("Compare candidates", [nav, h("p", { className: "small muted", text: T("Score candidates, or move them past New application, to compare them here.") })]);
    rows.sort(function(a, b) {
      return combined(b) - combined(a) || (b.match || 0) - (a.match || 0);
    });
    var best = {};
    COMPETENCIES.forEach(function(k) {
      best[k[0]] = Math.max.apply(null, rows.map(function(c) {
        return areaAvg(c, k[0]);
      }));
    });
    best.all = Math.max.apply(null, rows.map(combined));
    best.match = Math.max.apply(null, rows.map(function(c) {
      return c.match || 0;
    }));
    best.req = Math.max.apply(null, rows.map(function(c) {
      return areaAvg(c, "req");
    }));
    function num(v, b) {
      return h("td", { className: v && v === b ? "tk-hr-best" : "", text: v ? v.toFixed(1) : "—" });
    }
    var t = h("table", { className: "tk-table tk-hr-compare" }, [h("thead", {}, [h("tr", {}, ["Candidate", "Overall", "Technical", "English", "Spanish", "Reliability", "Job skills", "Scorecards", "Match", "Languages", "Rate", "Stage", "Tests"].map(function(x) {
      return h("th", { text: x });
    }))])]);
    var tb = h("tbody");
    rows.forEach(function(c) {
      var tests = c.tests || [], doneTests = tests.filter(function(x) {
        return x.result;
      });
      tb.appendChild(h("tr", {}, [h("td", {}, [h("a", { className: "tk-hr-namecell", href: "#hr/interviews/" + c.id }, [face(c, 24), h("span", { user: true, text: c.name || T("Unnamed") })])]), num(combined(c), best.all), num(areaAvg(c, "tech"), best.tech), num(areaAvg(c, "en"), best.en), num(areaAvg(c, "es"), best.es), num(areaAvg(c, "rel"), best.rel), num(areaAvg(c, "req"), best.req), h("td", { text: String((overall(c) ? 1 : 0) + (c.panel || []).length) }), h("td", { className: c.match && c.match === best.match ? "tk-hr-best" : "", text: c.match !== null && c.match !== void 0 ? c.match + "%" : "—" }), h("td", { className: "small", text: langLine(c) || "—" }), h("td", { className: "small", user: true, text: c.rate || "—" }), h("td", { className: "small", text: stageName(c.stage) }), h("td", { className: "small", text: tests.length ? doneTests.map(function(x) {
        return x.result + "/5";
      }).join(", ") || T("in progress") : "—" })]));
    });
    t.appendChild(tb);
    return TK.card("Compare candidates", [nav, h("div", { className: "tk-scroll" }, [t]), h("p", { className: "small muted", text: "Overall and area scores average your scorecard and every other interviewer's. The best in each column is highlighted." })]);
  }
  function interviews(body, current) {
    var c = byId(current);
    body.appendChild(h("div", { className: "tk-form", style: "margin-bottom:12px" }, [TK.field("Candidate", current || "", function(v) {
      TK.go("#hr/interviews/" + v);
    }, { options: candidateOptions(state.candidates) })]));
    if (!state.candidates.length) {
      body.appendChild(h("p", { className: "tk-empty", text: "Add candidates in the Pipeline first." }));
      return;
    }
    if (!c) {
      body.appendChild(h("p", { className: "tk-tip", text: "Pick a candidate to open their scorecard. Use the same question set for everyone applying to the same role." }));
      body.appendChild(compareCard());
      body.appendChild(avoidNote());
      return;
    }
    if (!c.track) c.track = guessTrack(c.role);
    var track = TRACKS.filter(function(t) {
      return t[0] === c.track;
    })[0] || TRACKS[0];
    var total = h("strong");
    function drawTotal() {
      var o = overall(c), all = combined(c), n = (c.panel || []).length;
      total.textContent = o ? o.toFixed(1) + " / 5" : T("Not scored yet");
      if (n && o) total.textContent += " · " + T("with") + " " + n + " " + T(n === 1 ? "other scorecard" : "other scorecards") + ": " + all.toFixed(1);
      if (all) total.textContent += " · " + T("pipeline rating") + " " + Math.round(all) + "★";
    }
    drawTotal();
    var card = h("div");
    var rowsDef = COMPETENCIES.concat(reqsOf(c).map(function(r) {
      return ["req:" + r, r, true];
    }));
    rowsDef.forEach(function(k, ri) {
      if (k[2] && (ri === 0 || !rowsDef[ri - 1][2])) card.appendChild(h("p", { className: "tk-label", style: "margin:12px 0 0", text: T("From the job post") }));
      var row = h("div", { className: "tk-hr-score" }, [k[2] ? h("span", { className: "tk-label", user: true, text: k[1] }) : h("span", { className: "tk-label", text: k[1] })]);
      var btns = h("div", { className: "tk-hr-scale", role: "group", "aria-label": T(k[1]) });
      function draw() {
        TK.clear(btns);
        for (var n = 1; n <= 5; n++) (function(n2) {
          btns.appendChild(h("button", { type: "button", className: c.scores[k[0]] === n2 ? "is-on" : "", title: T(RUBRIC[n2 - 1]), text: String(n2), onclick: function() {
            var before = overall(c) > 0;
            c.scores[k[0]] = c.scores[k[0]] === n2 ? 0 : n2;
            var o = combined(c);
            c.rating = overall(c) ? Math.round(o) : 0;
            persist();
            draw();
            drawTotal();
            if (!before && overall(c) > 0 && (c.panel || []).length) TK.go("#hr/interviews/" + c.id);
          } }));
        })(n);
      }
      draw();
      row.appendChild(btns);
      card.appendChild(row);
    });
    body.appendChild(h("div", { className: "tk-grid2" }, [TK.card(T("Scorecard") + ": " + (c.name || T("Unnamed")), [card, h("p", {}, [T("Overall") + ": ", total]), h("p", { className: "small muted", text: RUBRIC.map(T).join(" · ") }), TK.field("Interviewer's summary", c.summary, function(v) {
      c.summary = v;
      persist();
    }, { rows: 3, wide: true }), h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-secondary btn-sm", href: "#hr/pipeline/" + c.id, text: T("Back to the pipeline") })])]), TK.card("Question set", [TK.field("Role", c.track, function(v) {
      c.track = v;
      persist();
      TK.go("#hr/interviews/" + c.id);
    }, { options: TRACKS.map(function(t) {
      return [t[0], T(t[1])];
    }) }), h("p", { className: "small muted", text: "Write short notes while they answer. Notes save to this candidate." })])]));
    body.appendChild(panelCard(c, track, drawTotal));
    body.appendChild(avoidNote());
    var qs = (c.extraQ || []).map(function(q, i) {
      return ["x-" + i, q, false, true];
    }).concat(track[2].map(function(q, i) {
      return [track[0] + "-" + i, q];
    })).concat(state.customQ.map(function(q) {
      return [q.id, q.text, true];
    }));
    var list = h("div");
    qs.forEach(function(q, i) {
      list.appendChild(h("div", { className: "tk-hr-q" }, [h("p", {}, [h("strong", { text: i + 1 + ". " }), q[3] ? h("span", { className: "tk-ai-spark", title: T("Tailored by AI"), text: "✦ " }) : null, q[2] || q[3] ? h("span", { user: true, text: q[1] }) : h("span", { text: q[1] }), q[2] ? h("button", { type: "button", className: "tk-x", "aria-label": "Remove question", text: "×", onclick: function() {
        state.customQ = state.customQ.filter(function(x) {
          return x.id !== q[0];
        });
        persist();
        TK.go("#hr/interviews/" + c.id);
      } }) : null]), TK.cell(c.answers[q[0]] || "", function(v) {
        c.answers[q[0]] = v;
        persist();
      }, { label: "Notes", placeholder: T("Your notes on their answer") })]));
    });
    var newQ = h("input", { type: "text", placeholder: T("Add your own question (used for every candidate)"), "aria-label": T("New question") });
    function addQ() {
      if (!newQ.value.trim()) return;
      state.customQ.push({ id: "c-" + TK.uid(), text: newQ.value.trim() });
      persist();
      TK.go("#hr/interviews/" + c.id);
    }
    newQ.addEventListener("keydown", function(e) {
      if (e.key === "Enter") addQ();
    });
    body.appendChild(TK.card(T("Questions") + ": " + T(track[1]), [list, h("div", { className: "tk-ea-add" }, [newQ, TK.btn("Add", addQ)])]));
  }
  function avoidNote() {
    var AVOID = ["Age or date of birth", "Marriage, partner, children, pregnancy or plans for a family", "Religion or religious holidays", "Race, ethnicity, national origin or accent", "Health, disability, medications or medical history", "Sexual orientation or gender identity", "Arrests, or past salary (banned in many US states and cities)", "Comments on photos or appearance"];
    var INSTEAD = [["Do you have kids? Will that affect your hours?", "This role needs 9 AM–1 PM Eastern, Monday to Friday. Can you commit to that?"], ["How old are you? / When did you graduate?", "Tell me about the experience you have with this kind of work."], ["Are you healthy enough for long hours?", "This job needs focused work in 4-hour blocks. Is there anything about the schedule we should plan for?"], ["What were you paid before?", "This role pays [rate]. Does that work for you?"]];
    return h("details", { className: "tk-ea-guide" }, [h("summary", {}, [h("strong", { text: T("Fair interviews: questions to avoid") }), h("span", { className: "small muted", text: " · " + T("US fair-hiring basics, not legal advice") })]), h("p", { className: "small", text: T("Ask only about the job: skills, experience, availability and language. Never ask about, or decide on:") }), h("ul", { className: "small tk-ea-ol" }, AVOID.map(function(x) {
      return h("li", { text: T(x) });
    })), h("p", { className: "tk-label", style: "margin:8px 0 2px", text: T("Ask this instead") }), h("div", { className: "small" }, INSTEAD.map(function(p) {
      return h("p", { style: "margin:4px 0" }, [h("span", { className: "tk-late-text", text: "✗ " + T(p[0]) }), h("br"), h("span", { style: "color:var(--ok);font-weight:700", text: "✓ " + T(p[1]) })]);
    })), h("p", { className: "small muted", text: T("Score every candidate on the same areas, with the same questions, and write down why. It's fairer and protects you if a decision is ever questioned.") })]);
  }
  function guessTrack(role) {
    var r = String(role || "").toLowerCase();
    if (/estimat|takeoff|quantity/.test(r)) return "estimator";
    if (/coordinat|project/.test(r)) return "pc";
    if (/book|account|payroll/.test(r)) return "bookkeeper";
    if (/executive|personal assistant|\bea\b/.test(r)) return "ea";
    if (/bilingual|interpret|bridge|translat/.test(r)) return "bridge";
    return "estimator";
  }
  var US_ZONES = [["America/New_York", "US Eastern"], ["America/Chicago", "US Central"], ["America/Denver", "US Mountain"], ["America/Phoenix", "Arizona"], ["America/Los_Angeles", "US Pacific"]];
  var PH = "Asia/Manila";
  function schedule(body) {
    var tz = TK.tz;
    if (!tz) {
      body.appendChild(h("p", { className: "tk-empty", text: "Couldn't load the time-zone tools. Reload the page." }));
      return;
    }
    var s = state.sched;
    s.zone = s.zone || "America/New_York";
    s.date = s.date || TK.today();
    s.slots = s.slots || [];
    s.lang = s.lang || "en";
    s.mode = s.mode === "availability" ? "availability" : "slots";
    s.rules = s.rules || { days: { 1: [["17:00", "21:00"]], 2: [["17:00", "21:00"]], 3: [["17:00", "21:00"]], 4: [["17:00", "21:00"]], 5: [["17:00", "21:00"]] }, ahead: 14, notice: 12, buffer: 15 };
    function phClass(ph) {
      return ph >= 8 && ph < 20 ? "good" : ph >= 7 && ph < 8 || ph >= 20 && ph < 22 ? "edge" : "night";
    }
    var grid = h("div");
    function drawGrid() {
      TK.clear(grid);
      var t = h("table", { className: "tk-table tk-hr-grid" }, [h("thead", {}, [h("tr", {}, ["Your time", "Philippines (PHT)", "", ""].map(function(x) {
        return h("th", { text: x });
      }))])]);
      var tb = h("tbody");
      for (var hr = 6; hr <= 23; hr++) (function(hr2) {
        var time = String(hr2).padStart(2, "0") + ":00", utc = tz.toUtc(s.date, time, s.zone);
        var ph = tz.hourIn(utc, PH), cls = phClass(ph), you = hr2 >= 8 && hr2 < 21;
        var golden = cls === "good" && you;
        tb.appendChild(h("tr", { className: "tk-hr-" + (golden ? "golden" : cls) }, [h("td", {}, [h("strong", { text: tz.timeIn(utc, s.zone) })]), h("td", { text: tz.dayIn(utc, PH) + " · " + tz.timeIn(utc, PH) }), h("td", {}, [golden ? h("span", { className: "tk-due tk-ea-ok", text: T("Good for both") }) : cls === "night" ? h("span", { className: "tk-due tk-over", text: T("Avoid: night in the Philippines") }) : cls === "edge" ? h("span", { className: "tk-due tk-today", text: T("Early or late in the Philippines") }) : h("span", { className: "tk-due", text: T("Outside your usual hours") })]), h("td", {}, [s.slots.length < 3 ? TK.btn("Use", function() {
          s.slots.push({ date: s.date, time });
          persist();
          drawGrid();
          drawSlots();
        }) : null])]));
      })(hr);
      t.appendChild(tb);
      grid.appendChild(h("div", { className: "tk-scroll" }, [t]));
    }
    var slotsBox = h("div"), msg = h("pre", { className: "tk-mail", "data-no-translate": "" });
    function slotText(sl, L) {
      var utc = tz.toUtc(sl.date, sl.time, s.zone);
      var loc = L === "es" ? "es" : "en-US";
      function at(z) {
        return new Date(utc).toLocaleString(loc, { timeZone: z, weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
      }
      return at(s.zone) + " (" + zoneShort(s.zone, L) + ") = " + at(PH) + " (" + (L === "es" ? "hora de Filipinas" : "Philippine time") + ")";
    }
    function zoneShort(z, L) {
      var en = { "America/New_York": "Eastern", "America/Chicago": "Central", "America/Denver": "Mountain", "America/Phoenix": "Arizona", "America/Los_Angeles": "Pacific" };
      var es = { "America/New_York": "hora del Este", "America/Chicago": "hora del Centro", "America/Denver": "hora de la Montaña", "America/Phoenix": "hora de Arizona", "America/Los_Angeles": "hora del Pacífico" };
      return (L === "es" ? es : en)[z] || z;
    }
    var DAYN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    function drawHours() {
      var R = s.rules;
      [1, 2, 3, 4, 5, 6, 0].forEach(function(d) {
        var w = R.days[d] = R.days[d] || [];
        var cb = h("input", { type: "checkbox", checked: w.length > 0 });
        cb.addEventListener("change", function() {
          R.days[d] = cb.checked ? [["17:00", "21:00"]] : [];
          persist();
          drawSlots();
        });
        var row = h("div", { className: "tk-hr-day" }, [h("label", { className: "tk-check", style: "border:0;padding:0;min-width:120px" }, [cb, h("span", { text: T(DAYN[d]) })])]);
        var wins = h("div", { className: "tk-hr-wins" });
        w.forEach(function(x, i) {
          var ph = (function() {
            var day = nextDow(d), u1 = tz.toUtc(day, x[0], s.zone), u2 = tz.toUtc(day, x[1], s.zone);
            return tz.dayIn(u1, PH) + " " + tz.timeIn(u1, PH) + "–" + tz.timeIn(u2, PH);
          })();
          wins.appendChild(h("div", { className: "tk-ea-add" }, [TK.cell(x[0], function(v) {
            x[0] = v;
            persist();
          }, { type: "time", label: "Start time" }), h("span", { text: "–" }), TK.cell(x[1], function(v) {
            x[1] = v;
            persist();
          }, { type: "time", label: "End time" }), h("span", { className: "small muted", text: "= " + ph + " " + T("PH") }), h("button", { type: "button", className: "tk-x", "aria-label": "Remove", text: "×", onclick: function() {
            w.splice(i, 1);
            persist();
            drawSlots();
          } })]));
        });
        if (w.length && w.length < 4) wins.appendChild(TK.btn("+ Hours", function() {
          w.push(["09:00", "11:00"]);
          persist();
          drawSlots();
        }, "btn-link"));
        row.appendChild(wins);
        slotsBox.appendChild(row);
      });
      slotsBox.appendChild(h("div", { className: "tk-add-row" }, [h("span", { className: "small", text: T("Bookable for the next") }), TK.cell(String(R.ahead), function(v) {
        R.ahead = +v;
        persist();
      }, { label: "Days ahead", options: [7, 14, 21, 30].map(function(n) {
        return [String(n), n + " " + T("days")];
      }) }), h("span", { className: "small", text: T("with at least") }), TK.cell(String(R.notice), function(v) {
        R.notice = +v;
        persist();
      }, { label: "Notice", options: [2, 4, 12, 24, 48].map(function(n) {
        return [String(n), n + " " + T("hours' notice")];
      }) }), h("span", { className: "small", text: T("and") }), TK.cell(String(R.buffer), function(v) {
        R.buffer = +v;
        persist();
      }, { label: "Buffer", options: [0, 10, 15, 30].map(function(n) {
        return [String(n), n + " " + T("min between interviews")];
      }) })]));
      slotsBox.appendChild(h("p", { className: "small muted", text: T("Times already booked with other candidates are hidden automatically.") }));
    }
    function nextDow(d) {
      var t = /* @__PURE__ */ new Date(TK.today() + "T12:00:00");
      t.setDate(t.getDate() + (d - t.getDay() + 7) % 7);
      return t.toISOString().slice(0, 10);
    }
    function drawSlots() {
      TK.clear(slotsBox);
      slotsBox.appendChild(h("nav", { className: "tk-chips", style: "margin:0 0 10px" }, [["slots", "Offer up to 3 times"], ["availability", "Share my weekly hours"]].map(function(v) {
        return h("a", { href: "#hr/schedule", "aria-current": s.mode === v[0] ? "page" : null, text: T(v[1]), onclick: function(e) {
          e.preventDefault();
          s.mode = v[0];
          persist();
          drawSlots();
          drawSend();
        } });
      })));
      if (s.mode === "availability") {
        slotsBox.appendChild(h("p", { className: "small muted", text: T("The candidate picks any open time within your hours, shown to them in Philippine time. Like a booking page, built in.") }));
        drawHours();
        drawMsg();
        return;
      }
      if (!s.slots.length) slotsBox.appendChild(h("p", { className: "muted small", text: "Pick up to 3 times from the table, or add one below." }));
      s.slots.forEach(function(sl, i) {
        slotsBox.appendChild(h("div", { className: "tk-ea-add" }, [h("strong", { text: i + 1 + "." }), TK.cell(sl.date, function(v) {
          sl.date = v;
          persist();
          drawMsg();
        }, { type: "date", label: "Date" }), TK.cell(sl.time, function(v) {
          sl.time = v;
          persist();
          drawMsg();
        }, { type: "time", label: "Time" }), h("button", { type: "button", className: "tk-x", "aria-label": "Remove", text: "×", onclick: function() {
          s.slots.splice(i, 1);
          persist();
          drawGrid();
          drawSlots();
        } })]));
      });
      if (s.slots.length < 3) slotsBox.appendChild(TK.btn("+ Add a time", function() {
        s.slots.push({ date: s.date, time: "19:00" });
        persist();
        drawGrid();
        drawSlots();
      }));
      drawMsg();
    }
    function drawMsg() {
      var c = byId(s.cand), L = s.lang, name = c && c.name || "[name]", role = c && c.role || state.vars.role || "[role]";
      var company = state.vars.company || "[company]";
      if (s.mode === "availability") {
        msg.textContent = L === "es" ? "Con tu horario semanal, la persona elige un horario en Puente VA. Envíalo con el botón de arriba." : "With your weekly hours, the candidate books a time in Puente VA. Send it with the button above.";
        return;
      }
      var lines = s.slots.map(function(sl, i) {
        return i + 1 + ") " + slotText(sl, L);
      });
      var link = s.link || (L === "es" ? "[enlace de la videollamada]" : "[video call link]");
      msg.textContent = L === "es" ? "Hola, " + name + ":\n\nGracias por tu solicitud para el puesto de " + role + " en " + company + ". Nos gustaría conocerte en una entrevista de 30 minutos por videollamada.\n\n¿Cuál de estos horarios te funciona mejor?\n" + (lines.join("\n") || "[horarios]") + "\n\nEnlace: " + link + "\n\nResponde con el número del horario que prefieras. Si ninguno te funciona, dinos qué horarios tienes disponibles.\n\nSaludos,\n" + (state.vars.my_name || "[tu nombre]") : "Hi " + name + ",\n\nThank you for your application for the " + role + " role at " + company + ". We'd like to meet you for a 30-minute video interview.\n\nWhich of these times works best for you?\n" + (lines.join("\n") || "[times]") + "\n\nLink: " + link + "\n\nJust reply with the number of the time you prefer. If none of them work, tell us when you're available.\n\nBest regards,\n" + (state.vars.my_name || "[your name]");
    }
    drawGrid();
    drawSlots();
    body.appendChild(h("p", { className: "tk-tip", text: "Most Puente VA specialists are in the Philippines (PHT, UTC+8, no daylight saving). Your late afternoon and evening is their morning: that's the best window for interviews." }));
    body.appendChild(TK.card("Find a good time", [h("div", { className: "tk-form" }, [TK.field("Your time zone", s.zone, function(v) {
      s.zone = v;
      persist();
      drawGrid();
      drawMsg();
    }, { options: US_ZONES.map(function(z) {
      return [z[0], T(z[1])];
    }) }), TK.field("Day", s.date, function(v) {
      s.date = v;
      persist();
      drawGrid();
    }, { type: "date" })]), grid]));
    body.appendChild(h("div", { className: "tk-grid2" }, [TK.card("Interview times", [slotsBox, h("div", { className: "tk-form" }, [TK.field("Candidate", s.cand || "", function(v) {
      s.cand = v;
      persist();
      drawMsg();
      drawSend();
    }, { options: candidateOptions(state.candidates) }), TK.field("Company name", state.vars.company, function(v) {
      state.vars.company = v;
      persist();
      drawMsg();
    }), TK.field("Your name", state.vars.my_name, function(v) {
      state.vars.my_name = v;
      persist();
      drawMsg();
    })]), TK.videoPicker ? TK.videoPicker(function() {
      return s.link;
    }, function(v) {
      s.link = v;
      persist();
      drawMsg();
    }, { compact: true }) : null]), TK.card("Invite message", [h("div", { className: "tk-ea-add" }, [h("span", { className: "tk-label", text: "Language" }), TK.cell(s.lang, function(v) {
      s.lang = v;
      persist();
      drawMsg();
    }, { label: "Message language", options: [["en", "English"], ["es", "Español"]] })]), sendBox, msg, h("div", { className: "tk-add-row" }, [TK.btn("Copy message", function() {
      TK.copyText(msg.textContent);
    }), h("a", { className: "btn-link", href: "messages.html", text: T("Open Puente VA messages") })])])]));
    body.appendChild(invitesCard());
    drawSend();
    function drawSend() {
      TK.clear(sendBox);
      var c = byId(s.cand);
      if (!c) {
        sendBox.appendChild(h("p", { className: "small muted", text: T("Choose a candidate to send the times.") }));
        return;
      }
      if (!c.pvApp) {
        sendBox.appendChild(h("p", { className: "small muted", text: T("This candidate didn't apply on Puente VA, so copy the message below and send it yourself.") }));
        return;
      }
      var mins = h("select", { "aria-label": T("Length") }, [15, 20, 30, 45, 60].map(function(n) {
        return h("option", { value: String(n), selected: n === (s.minutes || 30) ? "selected" : null, text: n + " min" });
      }));
      mins.addEventListener("change", function() {
        s.minutes = +mins.value;
        persist();
      });
      var note = h("input", { type: "text", placeholder: T("Optional note, e.g. Have your portfolio ready"), "aria-label": T("Note") });
      var go = TK.btn(T("Send to") + " " + (c.name || T("candidate")) + " " + T("in Puente VA"), function() {
        var avail = s.mode === "availability", slots = [];
        if (avail) {
          if (!Object.keys(s.rules.days).some(function(d) {
            return s.rules.days[d].some(function(x) {
              return x[0] < x[1];
            });
          })) {
            TK.toast("Add your available hours for at least one day.", "error");
            return;
          }
        } else {
          slots = s.slots.map(function(sl) {
            return new Date(tz.toUtc(sl.date, sl.time, s.zone)).toISOString();
          }).filter(function(x) {
            return Date.parse(x) > Date.now();
          });
          if (!slots.length) {
            TK.toast("Add at least one time in the future.", "error");
            return;
          }
        }
        go.disabled = true;
        TK.api("/api/employer/hr/interviews", { method: "POST", body: avail ? { applicationId: c.pvApp, mode: "availability", rules: s.rules, zone: s.zone, link: s.link || "", minutes: s.minutes || 30, note: note.value } : { applicationId: c.pvApp, slots, zone: s.zone, link: s.link || "", minutes: s.minutes || 30, note: note.value } }).then(function() {
          TK.toast("Sent. They'll pick a time in Puente VA, and you'll both get a reminder.", "ok");
          if (rankOf(c.stage, c.jobId) < STAGE_RANK.interview) c.stage = "interview";
          persist();
          sync = null;
          TK.go("#hr/schedule");
        }, function(err) {
          go.disabled = false;
          TK.toast(T(err.message), "error");
        });
      }, "btn btn-primary btn-sm");
      sendBox.appendChild(h("div", { className: "tk-hr-send" }, [h("div", { className: "tk-ea-add" }, [mins, note]), go, h("p", { className: "small muted", text: T("They choose a time on Puente VA (shown in Philippine time). You both get a confirmation, a calendar file and a reminder 30 minutes before.") })]));
    }
  }
  var sendBox = h("div");
  function invitesCard() {
    var card = h("div");
    TK.api("/api/employer/hr/interviews").then(function(r) {
      var list = (r.interviews || []).filter(function(iv) {
        return iv.status !== "cancelled";
      });
      if (!list.length) return;
      var ez = state.sched.zone || "America/New_York";
      var rows = list.map(function(iv) {
        var when = iv.status === "confirmed" && iv.chosen ? TK.tz.dayIn(Date.parse(iv.chosen), ez) + " · " + TK.tz.timeIn(Date.parse(iv.chosen), ez) : "";
        var label = { sent: iv.mode === "availability" ? T("Weekly hours shared · waiting for them to book") : T("Waiting for them to choose"), confirmed: T("Confirmed") + ": " + when, other_times: T("They asked for other times") }[iv.status] || iv.status;
        return h("div", { className: "tk-hr-inv" }, [h("div", {}, [h("strong", { user: true, text: iv.workerName || "" }), h("span", { className: "small muted", user: true, text: " · " + (iv.jobTitle || "") }), h("div", { className: "small tk-hr-inv-" + iv.status, text: label }), iv.reply ? h("div", { className: "small", user: true, text: "“" + iv.reply + "”" }) : null]), h("div", { className: "tk-add-row", style: "margin:0" }, [h("a", { className: "btn btn-secondary btn-sm", href: "interview.html?i=" + encodeURIComponent(iv.id), text: T("Open") }), iv.status === "confirmed" ? h("a", { className: "btn-link", href: "/api/interviews/" + encodeURIComponent(iv.id) + ".ics", text: T("Calendar file") }) : null, TK.btn("Cancel", function() {
          if (!window.confirm(T("Cancel this interview? We'll tell them in Puente VA Messages."))) return;
          TK.api("/api/employer/hr/interviews/" + encodeURIComponent(iv.id) + "/cancel", { method: "POST", body: {} }).then(function() {
            TK.go("#hr/schedule");
          }, function(err) {
            TK.toast(err.message, "error");
          });
        }, "btn-link btn-link-danger")])]);
      });
      card.appendChild(TK.card("Interview invitations", rows));
    }).catch(function() {
    });
    return card;
  }
  var TEMPLATES = [{ id: "received", name: "Application received", en: "Hi {{candidate_name}},\n\nThank you for your application for the {{role}} role at {{company}}. We've received it and are reviewing every applicant carefully.\n\nWe'll get back to you by {{reply_by}}. If you have any questions in the meantime, just reply to this message.\n\nBest regards,\n{{my_name}}", es: "Hola, {{candidate_name}}:\n\nGracias por tu solicitud para el puesto de {{role}} en {{company}}. Ya la recibimos y estamos revisando con cuidado a cada persona que se postuló.\n\nTe responderemos a más tardar el {{reply_by}}. Si mientras tanto tienes alguna pregunta, responde a este mensaje.\n\nSaludos,\n{{my_name}}" }, { id: "invite", name: "Interview invitation", en: "Hi {{candidate_name}},\n\nGood news: we'd like to interview you for the {{role}} role at {{company}}. The interview is a {{length}}-minute video call with {{interviewer}}.\n\nPlease reply with two or three times that work for you (include your time zone), or pick one of the times we send you.\n\nWhat to have ready: a quiet place, a stable connection, and examples of your past work.\n\nLooking forward to meeting you,\n{{my_name}}", es: "Hola, {{candidate_name}}:\n\nBuenas noticias: nos gustaría entrevistarte para el puesto de {{role}} en {{company}}. La entrevista es una videollamada de {{length}} minutos con {{interviewer}}.\n\nResponde con dos o tres horarios que te funcionen (incluye tu zona horaria), o elige uno de los que te enviemos.\n\nTen listo: un lugar tranquilo, buena conexión y ejemplos de tu trabajo anterior.\n\nNos dará gusto conocerte,\n{{my_name}}" }, { id: "skills", name: "Follow-up / skills check request", en: "Hi {{candidate_name}},\n\nThank you for the interview. As a next step, we'd like you to complete a short skills check for the {{role}} role:\n\n{{task}}\n\nIt should take about {{hours}} hour(s). Please send it back by {{due_date}}. This is a paid / unpaid task: {{paid}}.\n\nIf anything is unclear, ask before you start. We're happy to help.\n\nThank you,\n{{my_name}}", es: "Hola, {{candidate_name}}:\n\nGracias por la entrevista. Como siguiente paso, nos gustaría que hicieras una breve prueba de habilidades para el puesto de {{role}}:\n\n{{task}}\n\nToma aproximadamente {{hours}} hora(s). Por favor envíala a más tardar el {{due_date}}. Esta tarea es pagada / no pagada: {{paid}}.\n\nSi algo no está claro, pregunta antes de empezar. Con gusto te ayudamos.\n\nGracias,\n{{my_name}}" }, { id: "reject", name: "Polite rejection", en: "Hi {{candidate_name}},\n\nThank you for your time and interest in the {{role}} role at {{company}}. After careful consideration, we've decided to move forward with another candidate whose experience is a closer fit for what we need right now.\n\nThis was not an easy decision. We appreciated getting to know you and wish you every success. We'll keep your profile in mind for future openings.\n\nKind regards,\n{{my_name}}", es: "Hola, {{candidate_name}}:\n\nGracias por tu tiempo y tu interés en el puesto de {{role}} en {{company}}. Después de pensarlo con cuidado, decidimos continuar con otra persona cuya experiencia se ajusta más a lo que necesitamos en este momento.\n\nNo fue una decisión fácil. Nos dio mucho gusto conocerte y te deseamos mucho éxito. Tendremos en cuenta tu perfil para futuras vacantes.\n\nSaludos cordiales,\n{{my_name}}" }, { id: "offer", name: "Independent contractor offer summary", en: "Hi {{candidate_name}},\n\nWe're happy to offer you the {{role}} role at {{company}} as an independent contractor. Here's a summary:\n\n- Start date: {{start_date}}\n- Hours: {{hours_per_week}} hours a week, {{schedule}}\n- Rate: {{rate}}\n- Payment: by PayPal, {{pay_schedule}}\n\nThe full offer summary is attached. Please reply to confirm you accept, or ask us anything you'd like to clarify.\n\nWelcome aboard (we hope!),\n{{my_name}}", es: "Hola, {{candidate_name}}:\n\nCon gusto te ofrecemos el puesto de {{role}} en {{company}} como contratista independiente. Este es el resumen:\n\n- Fecha de inicio: {{start_date}}\n- Horario: {{hours_per_week}} horas a la semana, {{schedule}}\n- Tarifa: {{rate}}\n- Pago: por PayPal, {{pay_schedule}}\n\nAdjuntamos el resumen completo de la oferta. Responde para confirmar que aceptas, o pregúntanos lo que quieras aclarar.\n\n¡Esperamos darte la bienvenida pronto!\n{{my_name}}" }, { id: "welcome", name: "Day-1 welcome message", en: "Hi {{candidate_name}}, welcome to {{company}}!\n\nToday's plan:\n1. Kickoff call at {{kickoff_time}} (link: {{link}})\n2. Check your access to {{tools}}\n3. Read the notes and procedures we've shared\n4. End-of-day message: what you did, questions, anything blocking you\n\nYour main contact is {{contact}}. Never hesitate to ask: on day one there are no silly questions.\n\nGlad to have you on the team,\n{{my_name}}", es: "Hola, {{candidate_name}}, ¡bienvenido/a a {{company}}!\n\nEl plan de hoy:\n1. Llamada de inicio a las {{kickoff_time}} (enlace: {{link}})\n2. Revisa tu acceso a {{tools}}\n3. Lee las notas y procedimientos que compartimos\n4. Mensaje al final del día: qué hiciste, dudas y cualquier cosa que te frene\n\nTu contacto principal es {{contact}}. Pregunta siempre: el primer día no hay preguntas tontas.\n\nQué gusto tenerte en el equipo,\n{{my_name}}" }];
  function vars(c) {
    var v = state.vars, o = state.offer;
    return { candidate_name: c && c.name || "", role: c && c.role || o.role || "", company: v.company || "", my_name: v.my_name || "", rate: o.rate || "", start_date: o.start ? TK.fmtDay(o.start) : "", hours_per_week: o.hours || "", schedule: o.schedule || "", pay_schedule: o.pay || "", link: state.sched.link || "" };
  }
  function fillT(text, c) {
    var map = vars(c);
    return String(text).replace(/\{\{(\w+)\}\}/g, function(m, k) {
      var x = String(map[k] || "").trim();
      return x ? x : m;
    });
  }
  function highlighted(text, c) {
    var pre = h("pre", { className: "tk-mail", "data-no-translate": "" });
    fillT(text, c).split(/(\{\{\w+\}\})/).forEach(function(p) {
      if (/^\{\{\w+\}\}$/.test(p)) pre.appendChild(h("mark", { text: p }));
      else if (p) pre.appendChild(document.createTextNode(p));
    });
    return pre;
  }
  var PAY = ["Weekly", "Every two weeks", "Twice a month (15th and last day)", "Monthly", "Per milestone"];
  function templates(body, current) {
    var L = state.tplLang || (window.PVLang && PVLang.lang === "es" ? "es" : "en");
    var c = byId(state.tplCand);
    body.appendChild(h("div", { className: "tk-form", style: "margin-bottom:12px" }, [TK.field("Candidate", state.tplCand || "", function(v) {
      state.tplCand = v;
      persist();
      TK.go("#hr/templates/" + (current || ""));
    }, { options: candidateOptions(state.candidates) }), TK.field("Write in", L, function(v) {
      state.tplLang = v;
      persist();
      TK.go("#hr/templates/" + (current || ""));
    }, { options: [["en", "English"], ["es", "Español"]] }), TK.field("Company name", state.vars.company, function(v) {
      state.vars.company = v;
      persist();
    }), TK.field("Your name", state.vars.my_name, function(v) {
      state.vars.my_name = v;
      persist();
    })]));
    if (current === "offer-summary") {
      offerSummary(body, c);
      return;
    }
    body.appendChild(aiMessageCard(c, L));
    var t = TEMPLATES.filter(function(x) {
      return x.id === current;
    })[0];
    if (t) {
      var pre = highlighted(t[L], c);
      body.appendChild(TK.card(t.name, [pre, h("div", { className: "tk-add-row" }, [TK.btn("Copy", function() {
        TK.copyText(pre.textContent);
      }, "btn btn-primary btn-sm"), TK.btn("Copy both languages", function() {
        TK.copyText(fillT(t.en, c) + "\n\n— — —\n\n" + fillT(t.es, c));
      }), h("a", { className: "btn-link", href: "#hr/templates", text: T("All templates") })]), h("p", { className: "small muted", text: "Highlighted {{fields}} still need your details. Name, role, company, rate and start date fill in from the candidate and the offer summary." })]));
    }
    var listBox = h("div");
    TEMPLATES.forEach(function(x) {
      listBox.appendChild(h("a", { className: "tk-row-link", style: "margin-bottom:6px", href: "#hr/templates/" + x.id, "aria-current": x.id === current ? "page" : null }, [h("strong", { text: x.name }), h("span", { className: "small muted", text: "EN · ES" })]));
    });
    listBox.appendChild(h("a", { className: "tk-row-link", style: "margin-bottom:6px", href: "#hr/templates/offer-summary" }, [h("strong", { text: T("Printable offer / contractor agreement summary") }), h("span", { className: "small muted", text: "PDF" })]));
    body.appendChild(TK.card("HR templates", [listBox]));
  }
  function offerSummary(body, c) {
    var o = state.offer;
    var preview = h("div", { className: "tk-resume tk-print", "data-no-translate": "" });
    function line(label, v) {
      return v ? h("p", { style: "margin:3px 0" }, [h("strong", { text: label + ": " }), v]) : null;
    }
    function draw() {
      TK.clear(preview);
      preview.appendChild(h("h2", { text: "Independent Contractor Offer Summary" }));
      preview.appendChild(h("div", { className: "small", text: [state.vars.company, TK.fmtDay(TK.today())].filter(Boolean).join(" · ") }));
      preview.appendChild(h("h3", { text: "Parties" }));
      [line("Client (company)", state.vars.company), line("Client contact", o.contact || state.vars.my_name), line("Contractor", c && c.name || o.contractor), line("Contractor location", o.location || "Philippines")].forEach(function(x) {
        if (x) preview.appendChild(x);
      });
      preview.appendChild(h("h3", { text: "The work" }));
      [line("Role", c && c.role || o.role), line("Start date", o.start ? TK.fmtDay(o.start) : ""), line("Hours", o.hours ? o.hours + " hours per week" : ""), line("Working schedule", o.schedule)].forEach(function(x) {
        if (x) preview.appendChild(x);
      });
      var scope = String(o.scope || "").split("\n").map(function(s) {
        return s.replace(/^[-•]\s*/, "").trim();
      }).filter(Boolean);
      if (scope.length) {
        preview.appendChild(h("p", { style: "margin:6px 0 2px", text: "Scope of work:" }));
        preview.appendChild(h("ul", {}, scope.map(function(s) {
          return h("li", { text: s });
        })));
      }
      preview.appendChild(h("h3", { text: "Pay" }));
      [line("Rate", o.rate), line("Payment method", "PayPal"), line("Payment schedule", o.pay), line("Trial period", o.trial), line("Notice to end the engagement", o.notice)].forEach(function(x) {
        if (x) preview.appendChild(x);
      });
      preview.appendChild(h("h3", { text: "Terms" }));
      preview.appendChild(h("ul", {}, [h("li", { text: "The contractor is an independent contractor, not an employee, and is responsible for their own taxes in their country." }), h("li", { text: "The contractor uses their own equipment and internet, and sets their own working methods within the agreed schedule." }), o.confidential !== false ? h("li", { text: "The contractor keeps the client's business information confidential, during and after the engagement." }) : null, h("li", { text: "Work product created for the client belongs to the client once paid for." }), o.extra ? h("li", { text: o.extra }) : null]));
      preview.appendChild(h("p", { className: "small", style: "margin-top:10px", text: "This is a summary of the offer, not legal advice. The client should have their full contractor agreement reviewed by a qualified professional." }));
      preview.appendChild(h("div", { style: "display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-top:28px" }, [h("div", { style: "border-top:1px solid #333;padding-top:4px", text: "Client · Date" }), h("div", { style: "border-top:1px solid #333;padding-top:4px", text: "Contractor · Date" })]));
    }
    function f(label, key, opt) {
      return TK.field(label, o[key], function(v) {
        o[key] = v;
        persist();
        draw();
      }, opt);
    }
    draw();
    var conf = h("input", { type: "checkbox", checked: o.confidential !== false });
    conf.addEventListener("change", function() {
      o.confidential = conf.checked;
      persist();
      draw();
    });
    body.appendChild(h("div", { className: "tk-grid2" }, [TK.card("Offer details", [h("div", { className: "tk-form" }, [c ? null : f("Contractor's name", "contractor"), c ? null : f("Role", "role"), f("Client contact", "contact"), f("Contractor location", "location", { placeholder: T("e.g. Philippines") }), f("Start date", "start", { type: "date" }), f("Hours per week", "hours", { type: "number", min: 1 }), f("Working schedule", "schedule", { placeholder: T("e.g. Mon–Fri, 9 am–5 pm US Eastern") }), f("Rate", "rate", { placeholder: T("e.g. $8 per hour, or $1,200 per month") }), f("PayPal payment schedule", "pay", { options: [["", T("Choose…")]].concat(PAY.map(function(p) {
      return [p, T(p)];
    })) }), f("Trial period", "trial", { placeholder: T("e.g. First 30 days") }), f("Notice to end", "notice", { placeholder: T("e.g. 2 weeks, either side") }), f("Scope of work (one task per line)", "scope", { rows: 5, wide: true }), f("Anything else to include", "extra", { rows: 2, wide: true })]), h("label", { className: "tk-check" }, [conf, h("span", { text: "Include a confidentiality line" })]), h("p", { className: "small muted", text: "Don't put tax numbers, IDs or bank details in this document." })]), TK.card("Preview", [preview, h("div", { className: "tk-add-row" }, [TK.btn("Print / save as PDF", function() {
      TK.printNow ? TK.printNow() : window.print();
    }, "btn btn-primary btn-sm"), h("a", { className: "btn-link", href: "#hr/templates/offer", text: T("Offer email") })])])]));
  }
  var DEFAULT_STEPS = ["Offer letter signed", "W-8BEN tax form collected (outside Puente VA)", "WhatsApp numbers swapped", "Work email and software access granted", "Day-1 kickoff call held", "First PayPal payment / milestone scheduled"];
  function onboarding(body, current) {
    var hired = state.candidates.filter(function(c2) {
      return c2.stage === "hired";
    });
    body.appendChild(h("p", { className: "tk-tip tk-hr-warn" }, [h("strong", { text: T("Privacy") + ": " }), T("Store tax forms securely outside Puente VA. Never upload IDs or tax numbers here.")]));
    if (!hired.length) {
      body.appendChild(h("p", { className: "tk-empty", text: 'No hires yet. Move a candidate to "Hired" in the Pipeline to start their onboarding checklist.' }));
      return;
    }
    var c = byId(current) || hired[0];
    if (hired.length > 1) body.appendChild(h("nav", { className: "tk-chips" }, hired.map(function(x) {
      return h("a", { href: "#hr/onboarding/" + x.id, "aria-current": x === c ? "page" : null, user: true, text: x.name || T("Unnamed") });
    })));
    if (!c.onboard) {
      c.onboard = DEFAULT_STEPS.map(function(s) {
        return { id: TK.uid(), text: s, done: false, std: true };
      });
      persist();
    }
    var list = h("div"), prog = h("span", { className: "small muted" });
    function draw() {
      TK.clear(list);
      var done = c.onboard.filter(function(x) {
        return x.done;
      }).length;
      prog.textContent = done + " / " + c.onboard.length + " " + T("done");
      c.onboard.forEach(function(it, i) {
        var input = h("input", { type: "checkbox", checked: !!it.done });
        input.addEventListener("change", function() {
          it.done = input.checked;
          if (it.done) it.on = TK.today();
          persist();
          draw();
        });
        list.appendChild(h("div", { className: "tk-check" + (it.done ? " is-done" : ""), style: "align-items:center" }, [input, it.std ? h("span", { text: it.text, style: "flex:1" }) : h("span", { user: true, text: it.text, style: "flex:1" }), it.done && it.on ? h("span", { className: "small muted", text: TK.fmtDay(it.on) }) : null, h("button", { type: "button", className: "tk-x", "aria-label": "Remove", text: "×", onclick: function() {
          c.onboard.splice(i, 1);
          persist();
          draw();
        } })]));
      });
    }
    draw();
    var add = h("input", { type: "text", placeholder: T("Add a step, e.g. Share the procedures folder"), "aria-label": T("New step") });
    function addStep() {
      if (!add.value.trim()) return;
      c.onboard.push({ id: TK.uid(), text: add.value.trim(), done: false });
      add.value = "";
      persist();
      draw();
    }
    add.addEventListener("keydown", function(e) {
      if (e.key === "Enter") addStep();
    });
    body.appendChild(TK.card(T("Onboarding") + ": " + (c.name || T("Unnamed")), [prog, list, h("div", { className: "tk-ea-add" }, [add, TK.btn("Add", addStep)]), h("div", { className: "tk-add-row" }, [TK.btn("Reset to the standard steps", function() {
      if (!window.confirm(T("Replace this checklist with the standard steps?"))) return;
      c.onboard = null;
      persist();
      TK.go("#hr/onboarding/" + c.id);
    }, "btn-link"), h("a", { className: "btn-link", href: "#hr/templates/welcome", text: T("Day-1 welcome message") })])]));
    body.appendChild(plan30(c));
    body.appendChild(h("p", { className: "tk-tip", text: "Swap WhatsApp numbers from the conversation on Puente VA once you've hired. Pay through PayPal on Puente VA so both sides have a record." }));
    body.appendChild(contractorBasics());
  }
  var PLAN = [[0, "Day 1: kickoff call", "Walk through goals, tools, who to ask, and how you'll communicate. Agree on the daily end-of-day message."], [4, "End of week 1: check-in", "What went well, what's unclear, access still missing. Give one piece of specific feedback."], [11, "End of week 2: check-in", "Review the first real tasks together. Adjust instructions and priorities."], [29, "Day 30: review", "Is this working for both of you? Agree on the next 60 days, the rate and anything to change."]];
  function addDaysIso(iso, n) {
    var d = /* @__PURE__ */ new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function syncReminders() {
    var zone = state.sched.zone || "America/New_York", items = [];
    state.candidates.forEach(function(x) {
      if (!x.plan || !x.plan.start || !x.plan.remind || x.stage !== "hired") return;
      PLAN.forEach(function(p, i) {
        var step = x.plan.steps[i] || {};
        if (step.done) return;
        var day = addDaysIso(x.plan.start, p[0]), fire = TK.tz.toUtc(day, "09:00", zone);
        items.push({ key: x.id + ":" + i, fireAt: new Date(fire).toISOString(), title: T(p[1]) + " · " + (x.name || ""), body: T(p[2]), url: "/toolkit.html#hr/onboarding/" + x.id });
      });
    });
    return TK.api("/api/employer/hr/reminders", { method: "PUT", body: { items } }).catch(function() {
    });
  }
  function plan30(c) {
    c.plan = c.plan || { start: c.offerStart || TK.today(), remind: true, steps: [] };
    var wrap = h("div");
    function draw() {
      TK.clear(wrap);
      var rows = PLAN.map(function(p, i) {
        var st = c.plan.steps[i] = c.plan.steps[i] || {}, day = addDaysIso(c.plan.start, p[0]);
        var cb = h("input", { type: "checkbox", checked: !!st.done });
        cb.addEventListener("change", function() {
          st.done = cb.checked;
          persist();
          syncReminders();
          draw();
        });
        var note = TK.cell(st.notes || "", function(v) {
          st.notes = v;
          persist();
        }, { label: "Notes", placeholder: T("Notes from this check-in") });
        return h("div", { className: "tk-hr-plan" + (st.done ? " is-done" : "") }, [h("label", { className: "tk-check", style: "border:0;padding:0" }, [cb, h("span", {}, [h("strong", { text: T(p[1]) }), h("span", { className: "small muted", text: " · " + TK.fmtDay(day) })])]), h("p", { className: "small muted", style: "margin:2px 0 4px 28px", text: T(p[2]) }), h("div", { style: "margin-left:28px" }, [note])]);
      });
      var remind = h("input", { type: "checkbox", checked: c.plan.remind !== false });
      remind.addEventListener("change", function() {
        c.plan.remind = remind.checked;
        persist();
        syncReminders();
      });
      wrap.appendChild(TK.card(T("First 30 days") + ": " + (c.name || ""), [h("div", { className: "tk-form" }, [TK.field("Start date", c.plan.start, function(v) {
        c.plan.start = v || TK.today();
        persist();
        syncReminders();
        draw();
      }, { type: "date" })]), h("div", {}, rows), h("label", { className: "tk-check" }, [remind, h("span", { text: T("Remind me on each check-in day (9 AM my time) in my bell and on my phone") })])]));
    }
    draw();
    syncReminders();
    return wrap;
  }
  function contractorBasics() {
    return h("details", { className: "tk-ea-guide" }, [h("summary", {}, [h("strong", { text: T("Contractor basics for US clients") }), h("span", { className: "small muted", text: " · " + T("general guidance, not legal or tax advice") })]), h("ul", { className: "small tk-ea-ol" }, ["Puente VA specialists work as independent contractors, not employees. Agree on the work and results, not on controlling exactly how and when every task is done.", "US businesses usually ask a foreign contractor for a W-8BEN form instead of a W-9. Collect it directly from the specialist and keep it outside Puente VA.", "Specialists in the Philippines handle their own local taxes and registration.", "Pay through PayPal on Puente VA so both of you have a clear record.", "Put the scope, rate, hours, payment schedule and notice period in writing: the offer summary in Templates is a good start.", "Rules depend on your state and situation. For your own case, ask an accountant or employment lawyer."].map(function(t) {
      return h("li", { text: T(t) });
    }))]);
  }
})();
