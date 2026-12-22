(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var TABS = [["today", "Daily brief"], ["routine", "Weekly schedule"], ["guide", "Setup guide"], ["sweep", "Sweep"], ["inbox", "Quick sort"], ["drafts", "Drafts"], ["autopilot", "Setup"], ["templates", "Templates"], ["plan", "Plan"], ["brief", "Brief"], ["settings", "Settings"], ["meetings", "Calendar"], ["week", "Week planner"], ["findtime", "Find a time"], ["zones", "Time zones"], ["travel", "Trips"], ["expenses", "Expenses"], ["ops", "Routine tasks"], ["decisions", "Decisions & actions"], ["contacts", "People"], ["follow", "Follow-ups"], ["profile", "Executive profile"], ["sorted", "Sorted for you"], ["rules", "Rules"], ["indec", "Decisions"], ["waiting", "Waiting on"], ["summary", "Summary"], ["table", "Email list"]];
  var SECTIONS = [["today", "Today", "☀", ["today", "routine", "guide"]], ["schedule", "Planner", "▦", ["plan", "brief", "settings", "meetings", "week", "findtime", "zones", "decisions", "ops", "follow"], [[null, ["plan", "brief", "settings"]]]], ["inbox", "Inbox", "✉", ["sweep", "inbox", "sorted", "rules", "indec", "drafts", "waiting", "autopilot", "templates", "contacts", "summary", "table"]], ["travel", "Travel & Expenses", "✈", ["travel", "expenses"]], ["profile", "Executive profile", "☷", ["profile"]]];
  var SETTINGS_IDS = ["meetings", "week", "findtime", "zones", "decisions", "ops", "follow"];
  function sectionOf(tab) {
    return SECTIONS.filter(function(x) {
      return x[3].indexOf(tab) !== -1;
    })[0] || SECTIONS[0];
  }
  function tabName(id) {
    var x = TABS.filter(function(t) {
      return t[0] === id;
    })[0];
    return x ? x[1] : id;
  }
  var doc = null;
  var state = null;
  var ZONES = [["America/New_York", "US Eastern (New York, Miami)"], ["America/Chicago", "US Central (Chicago, Houston)"], ["America/Denver", "US Mountain (Denver)"], ["America/Phoenix", "Arizona (Phoenix)"], ["America/Los_Angeles", "US Pacific (Los Angeles)"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawaii"], ["America/Puerto_Rico", "Puerto Rico"], ["America/Mexico_City", "Mexico City"], ["America/Tijuana", "Tijuana"], ["America/Guatemala", "Guatemala, El Salvador, Honduras"], ["America/Costa_Rica", "Costa Rica"], ["America/Panama", "Panama"], ["America/Santo_Domingo", "Dominican Republic"], ["America/Bogota", "Colombia (Bogotá)"], ["America/Lima", "Peru (Lima)"], ["America/Caracas", "Venezuela (Caracas)"], ["America/Santiago", "Chile (Santiago)"], ["America/Argentina/Buenos_Aires", "Argentina (Buenos Aires)"], ["Europe/Madrid", "Spain (Madrid)"], ["Europe/London", "UK (London)"], ["Asia/Manila", "Philippines (Manila)"], ["UTC", "UTC"]];
  function myZone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch (e) {
      return "UTC";
    }
  }
  function zoneName(z) {
    for (var i = 0; i < ZONES.length; i++) if (ZONES[i][0] === z) return T(ZONES[i][1]);
    return z;
  }
  function zoneOptions(extra) {
    var list = ZONES.slice();
    (extra || []).forEach(function(z) {
      if (z && !list.some(function(x) {
        return x[0] === z;
      })) list.push([z, z]);
    });
    return list.map(function(x) {
      return [x[0], T(x[1])];
    });
  }
  function offsetMin(zone, utcMs) {
    try {
      var p = {};
      new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(utcMs)).forEach(function(x) {
        p[x.type] = x.value;
      });
      return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(utcMs / 6e4) * 6e4) / 6e4);
    } catch (e) {
      return 0;
    }
  }
  function toUtc(date, time, zone) {
    if (!date) return null;
    var d = date.split("-").map(Number), t = String(time || "00:00").split(":").map(Number);
    var guess = Date.UTC(d[0], d[1] - 1, d[2], t[0] || 0, t[1] || 0);
    var off = offsetMin(zone, guess), utc = guess - off * 6e4, off2 = offsetMin(zone, utc);
    return off2 === off ? utc : guess - off2 * 6e4;
  }
  function lang() {
    return window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
  }
  function inZone(utcMs, zone, o) {
    try {
      return new Date(utcMs).toLocaleString(lang(), Object.assign({ timeZone: zone }, o));
    } catch (e) {
      return "";
    }
  }
  function timeIn(utcMs, zone) {
    return inZone(utcMs, zone, { hour: "numeric", minute: "2-digit" });
  }
  function dayIn(utcMs, zone) {
    return inZone(utcMs, zone, { weekday: "short", month: "short", day: "numeric" });
  }
  function isoIn(utcMs, zone) {
    var p = {};
    try {
      new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(utcMs)).forEach(function(x) {
        p[x.type] = x.value;
      });
    } catch (e) {
      return "";
    }
    return p.year + "-" + p.month + "-" + p.day;
  }
  function hourIn(utcMs, zone) {
    var p = {};
    new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(utcMs)).forEach(function(x) {
      p[x.type] = x.value;
    });
    return +p.hour % 24 + +p.minute / 60;
  }
  TK.tz = { ZONES, zoneName, zoneOptions, toUtc, timeIn, dayIn, hourIn, isoIn, inZone, myZone };
  function hm(s, dflt) {
    var t = String(s || dflt).split(":").map(Number);
    return (t[0] || 0) + (t[1] || 0) / 60;
  }
  var WS_KEYS = ["sortRules", "exec", "zones", "priorities", "inbox", "meetings", "trips", "follow", "expenses", "contacts", "ops", "autopilot", "checks", "briefLang", "briefNotes", "sched", "weekDone", "planner", "finder", "followFilter", "tplLang"];
  function normWs(ws) {
    ws.id = ws.id || TK.uid();
    ws.exec = ws.exec || {};
    if (!ws.exec.zone) ws.exec.zone = "America/New_York";
    if (!ws.exec.start) ws.exec.start = "09:00";
    if (!ws.exec.end) ws.exec.end = "17:00";
    ws.zones = ws.zones || [ws.exec.zone, "America/Mexico_City", "Europe/Madrid", doc.myZone].filter(function(z, i, a) {
      return a.indexOf(z) === i;
    });
    ["priorities", "inbox", "meetings", "trips", "follow", "expenses", "contacts", "ops"].forEach(function(k) {
      ws[k] = ws[k] || [];
    });
    ws.checks = ws.checks || {};
    ws.trips.forEach(function(t) {
      t.segs = t.segs || [];
      t.checks = t.checks || {};
    });
    ws.briefLang = ws.briefLang || "en";
    if (TK.eaSched) TK.eaSched.norm(ws);
    else {
      ws.sched = ws.sched || { days: 5, startHour: 7, endHour: 19, blocks: [] };
      ws.weekDone = ws.weekDone || {};
    }
    return ws;
  }
  function select(id) {
    var target = doc.execs.filter(function(w) {
      return w.id === id;
    })[0];
    if (target && !unlocked(target)) return;
    state = doc.execs.filter(function(w) {
      return w.id === id;
    })[0] || doc.execs[0] || null;
    doc.cur = state ? state.id : null;
    return state;
  }
  function addClient(name) {
    var ws = normWs({ exec: { name: name || "" } });
    doc.execs.push(ws);
    select(ws.id);
    return ws;
  }
  var specPlan = null;
  function clientLimit() {
    return specPlan ? specPlan.clientLimit : 1e3;
  }
  function unlocked(w) {
    return doc.execs.indexOf(w) < clientLimit();
  }
  function loadPlan() {
    return TK.api("/api/toolkit/spec-plan").then(function(r) {
      specPlan = r.plan;
    }, function() {
    });
  }
  function loadState() {
    if (doc) return loadPlan().then(function() {
      if (state && !unlocked(state)) state = null;
      return state;
    });
    return Promise.all([loadPlan(), TK.api("/api/toolkit/ea")]).then(function(both) {
      var res = both[1];
      var d = res.doc && res.doc.data || {};
      if (!d.execs) {
        var ws = {}, used = !!(d.exec && d.exec.name);
        WS_KEYS.forEach(function(k) {
          if (d[k] !== void 0) {
            ws[k] = d[k];
            if (Array.isArray(d[k]) && d[k].length && k !== "zones") used = true;
          }
        });
        d = { execs: used ? [ws] : [], cur: null, myZone: d.myZone, myName: d.myName };
      }
      doc = d;
      doc.myZone = doc.myZone || myZone();
      var firstRun = !doc.reminders;
      doc.reminders = doc.reminders || { lead: 15, morning: 8 };
      doc.execs.forEach(normWs);
      state = null;
      if (doc.execs.length) select(doc.cur);
      if (state && !unlocked(state)) state = null;
      if (firstRun && doc.execs.length) persist();
      return state;
    });
  }
  function persist() {
    if (doc.reminders) doc.reminders.lang = window.PVLang && PVLang.lang === "es" ? "es" : "en";
    TK.save("ea", "ea", "Executive Assistant Tools", doc);
  }
  TK.eaState = function() {
    return loadState().then(function() {
      var all = { meetings: [], follow: [], trips: [], clients: doc.execs.length };
      doc.execs.forEach(function(w) {
        all.meetings = all.meetings.concat(w.meetings);
        all.follow = all.follow.concat(w.follow);
        all.trips = all.trips.concat(w.trips);
      });
      return all;
    });
  };
  function meetingTimes(m) {
    var s = toUtc(m.date, m.time || "09:00", m.zone || state.exec.zone);
    return s === null ? null : { s, e: s + (TK.num(m.dur) || 30) * 6e4 };
  }
  function conflicts(m) {
    var a = meetingTimes(m), out = [];
    if (!a) return out;
    state.meetings.forEach(function(o) {
      if (o === m) return;
      var b = meetingTimes(o);
      if (!b) return;
      if (a.s < b.e && b.s < a.e) out.push(["over", o]);
      else if (Math.abs(a.s - b.e) < 10 * 6e4 || Math.abs(b.s - a.e) < 10 * 6e4) out.push(["tight", o]);
    });
    extOverlaps(state, a).forEach(function(e) {
      out.push(["over", { title: e.title, ext: true }]);
    });
    var hs = hourIn(a.s, state.exec.zone), he = hs + (a.e - a.s) / 36e5;
    if (hs < hm(state.exec.start, "09:00") || he > hm(state.exec.end, "17:00")) out.push(["hours", null]);
    return out;
  }
  var extCache = {};
  function loadExt(w, force) {
    var c = extCache[w.id];
    if (c && !force && Date.now() - c.at < 12e4) return Promise.resolve(c.data);
    return TK.api("/api/toolkit/ea-ext/" + encodeURIComponent(w.id)).then(function(d) {
      extCache[w.id] = { at: Date.now(), data: d };
      return d;
    }, function() {
      return { connected: false, events: [] };
    });
  }
  function ownKeys(w) {
    var keys = {};
    w.meetings.forEach(function(m) {
      var t = wsTimes(w, m);
      if (t) keys[String(m.title || "").trim().toLowerCase() + "|" + t.s] = 1;
    });
    return keys;
  }
  function extEvents(w) {
    var c = extCache[w.id], list = c && c.data && c.data.events ? c.data.events : [];
    if (!list.length) return list;
    var own = ownKeys(w);
    return list.filter(function(e) {
      return e.allDay || !own[String(e.title || "").trim().toLowerCase() + "|" + e.start];
    });
  }
  function extDays(e, zone) {
    if (!e.allDay) return [isoIn(e.start, zone)];
    var out = [], d = /* @__PURE__ */ new Date(e.date + "T00:00:00Z"), end = e.endDate || e.date;
    for (var i = 0; i < 31; i++) {
      var iso = d.toISOString().slice(0, 10);
      if (iso > end) break;
      out.push(iso);
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return out;
  }
  function extOverlaps(w, a) {
    return extEvents(w).filter(function(e) {
      return !e.allDay && e.busy && a.s < e.end && e.start < a.e;
    });
  }
  function badge(text, cls) {
    return h("span", { className: "tk-due" + (cls ? " " + cls : ""), text: T(text) });
  }
  function dueBadge(iso) {
    if (!iso) return null;
    var n = TK.daysFrom(iso);
    return n < 0 ? h("span", { className: "tk-due tk-over", text: Math.abs(n) + T("d overdue") }) : n === 0 ? badge("Today", "tk-today") : h("span", { className: "tk-due", text: T("in") + " " + n + T("d") });
  }
  function lines(s) {
    return String(s || "").split("\n").map(function(x) {
      return x.replace(/^[-•]\s*/, "").trim();
    }).filter(Boolean);
  }
  function printNow() {
    if (TK.printNow) return TK.printNow();
    document.body.classList.add("tk-printing");
    setTimeout(function() {
      window.print();
      document.body.classList.remove("tk-printing");
    }, 50);
  }
  function guideSteps() {
    var w = state || doc.execs[0] || null, gd = w && w.guideDone || {};
    var ex = w && w.exec || {}, sc = w && w.sched && w.sched.blocks || [];
    return [{ id: "client", n: 1, title: "Add your first client", why: "A client is one executive you support. Each client gets their own workspace, so you can run several executives without mixing anything up.", how: ["Open the Executive desk and press Add client.", "Type the executive's name. You can change everything else later."], href: "#ea", go: "Open the clients page", done: doc.execs.some(function(e) {
      return e.exec && e.exec.name;
    }) }, { id: "profile", n: 2, title: "Fill in their Executive profile", why: "Their name, time zone and working hours make the brief, Find a time and the weekly schedule smarter.", how: ["Open the Executive profile.", "Set the time zone and working hours first.", "Add how they like to be reached and what they prefer: their operating manual."], href: "#ea/profile", go: "Open the profile", done: !!(ex.name && ex.zone && ex.start) }, { id: "today", n: 3, title: "Plan today", why: "A short A to E list keeps the day focused on what matters.", how: ["Open the Daily brief.", "Add three to five priorities and give each a letter: A must do today, B should do, C nice to do, D delegate, E drop.", "Do all the A's before any B."], href: "#ea/today", go: "Open the Daily brief", done: !!(w && w.priorities && w.priorities.length) }, { id: "week", n: 4, title: "Build the weekly schedule", why: "A repeating Monday-to-Sunday week (inbox sweeps, prep, reports) means nothing depends on memory.", how: ["Open the Weekly schedule.", "In Settings pick the Standard EA week template, or tap the grid to add your own blocks.", "Tap a block to change it. On a computer you can drag it to move it."], href: "#ea/routine", go: "Open the weekly schedule", done: sc.length > 0 }, { id: "calendar", n: 5, title: "Add meetings and trips", why: "Meetings and trips appear on the weekly grid and in the daily brief, with time-zone and clash checks.", how: ["Open the Calendar and add a meeting, or load the executive's calendar file.", "Open Trips for travel.", "Use Find a time to pick a slot that works in every time zone."], href: "#ea/meetings", go: "Open the Calendar", done: !!(w && (w.meetings && w.meetings.length || w.trips && w.trips.length)) }, { id: "inbox", n: 6, title: "Sort the inbox", why: "Triage shows what the executive must decide and what you can handle yourself.", how: ["Open Triage and add the emails that matter, or load the practice inbox to learn.", "Give each one a bucket: Executive decides, I handle it, I draft a reply, and so on.", "Turn an email into a follow-up with one click."], href: "#ea/inbox", go: "Open Triage", done: !!(w && w.inbox && w.inbox.length) }, { id: "brief", n: 7, title: "Send the morning brief", why: "One message each morning with the meetings, the decisions needed, the priorities and today's routine.", how: ["Open the Daily brief.", "Choose English or Español, check the brief and press Copy brief.", "Paste it into an email or chat to the executive."], href: "#ea/today", go: "Open the Daily brief", manual: true, done: !!gd.brief }];
  }
  function guideProgress() {
    var st = guideSteps();
    return [st.filter(function(x) {
      return x.done;
    }).length, st.length];
  }
  var GUIDE_KEY = "pv-ea-guide";
  function guideCard() {
    var st = guideSteps(), n = st.filter(function(x) {
      return x.done;
    }).length, saved = null;
    try {
      saved = localStorage.getItem(GUIDE_KEY);
    } catch (e) {
    }
    var box = h("details", { className: "tk-card ea-guide" }, [h("summary", {}, [h("strong", { text: n >= st.length ? T("Setup guide: all done") : T("New to the Executive desk? Start here") }), h("span", { className: "ea-gp", text: n + " / " + st.length })]), h("div", { className: "ea-gbar" }, [h("span", { style: "width:" + Math.round(n / st.length * 100) + "%" })]), h("ol", { className: "ea-gsteps" }, st.map(function(x) {
      return h("li", {}, [h("a", { className: "ea-gstep" + (x.done ? " is-done" : ""), href: x.href }, [h("span", { className: "ea-gn", "aria-hidden": "true", text: x.done ? "✓" : String(x.n) }), h("span", { className: "ea-gt" }, [h("strong", { text: T(x.title) }), h("span", { className: "small muted", text: T(x.why) })]), h("span", { className: "ea-gg", text: T("Open") + " →" })])]);
    })), h("p", { className: "small" }, [h("a", { href: "#ea/guide", text: T("Read the full guide") + " →" })])]);
    box.open = saved ? saved === "open" : n < 2;
    box.addEventListener("toggle", function() {
      try {
        localStorage.setItem(GUIDE_KEY, box.open ? "open" : "closed");
      } catch (e) {
      }
    });
    return box;
  }
  function sectionTiles(active) {
    return h("nav", { className: "tk-ea-sections is-pics", "aria-label": T("Executive desk sections") }, SECTIONS.filter(function(x) {
      return x[0] !== "profile";
    }).map(function(x) {
      return h("a", { href: "#ea/" + x[3][0], "aria-current": x === active ? "page" : null }, [h("img", { src: window.PVBASE + "img/ea/" + x[0] + ".svg", alt: "", width: "400", height: "300", loading: "lazy" }), h("span", { text: T(x[1]) })]);
    }));
  }
  Object.defineProperty(TK, "eaRoutineTpl", { get: function() {
    return ROUTINE_TPL;
  } });
  TK.views.ea = function(root, params, cur) {
    var tab = params[0] || null, sub = params[1] || null;
    root.classList.remove("ea-focus");
    if (cur) cur.leave = function() {
      root.classList.remove("ea-focus");
      root.classList.remove("ea-newshell");
    };
    var oldHead = h("div", { className: "tk-head ea-oldhead" }, [h("div", {}, [h("span", { className: "eyebrow", text: "Executive Assistant Tools" }), h("h1", { className: "tk-title", text: "Executive desk" }), h("p", { className: "tk-sub", text: "Run your executives' days: brief, inbox, calendar across time zones, travel and follow-ups, in English and Spanish. One workspace per client." })])]);
    var body = h("div", {}, [h("p", { className: "muted", text: "Loading…" })]);
    root.appendChild(body);
    var desk = h("div", { className: "ea-desk" });
    var sentinel = h("div", { className: "ea-desk-sentinel", "aria-hidden": "true" });
    root.insertBefore(sentinel, body);
    root.insertBefore(desk, body);
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function(en) {
        desk.classList.toggle("is-stuck", !en[0].isIntersecting && en[0].boundingClientRect.top < 0);
      });
      io.observe(sentinel);
      var prevLeave = cur && cur.leave;
      if (cur) cur.leave = function() {
        io.disconnect();
        if (prevLeave) prevLeave();
      };
    }
    function buildDesk(active) {
      TK.clear(desk);
      var shell = !!(doc && doc.execs.length && state);
      root.classList.toggle("ea-newshell", shell);
      if (shell) {
        eaShell(active, tab).forEach(function(n) {
          desk.appendChild(n);
        });
        return;
      }
      if (!oldHead.parentNode) root.insertBefore(oldHead, sentinel);
      if (doc && doc.execs.length) desk.appendChild(clientBar(tab === "all" ? "all" : tab || "home", sub));
      desk.appendChild(sectionTiles(active));
    }
    loadState().then(function() {
      TK.clear(body);
      if (!tab && state) tab = "home";
      if (tab === "go") {
        var target = doc.execs.filter(function(w2) {
          return w2.id === params[1];
        })[0];
        if (target) {
          select(target.id);
          persist();
        }
        history.replaceState(null, "", "#ea" + (target && params[2] ? "/" + params[2] + (params[3] ? "/" + params[3] : "") : ""));
        TK.go(location.hash);
        return;
      }
      if (tab === "all" || !state) {
        buildDesk(null);
        Promise.all(doc.execs.map(function(w2) {
          return loadExt(w2);
        })).then(function() {
          TK.clear(body);
          clientsPage(body, tab && tab !== "all" && TABS.some(function(t) {
            return t[0] === tab;
          }) ? tab : null);
        });
        return;
      }
      var w = state, i = doc.execs.indexOf(w);
      root.insertBefore(h("div", { className: "tk-ea-who" }, [avatar(w, 40), h("span", { className: "tk-ea-who-name" }, [h("strong", { user: true, text: clientName(w, i) }), h("span", { className: "small muted", text: [w.exec.title, w.exec.company, zoneName(w.exec.zone) + " · " + timeIn(Date.now(), w.exec.zone)].filter(Boolean).join(" · ") })]), h("span", { className: "tk-ea-who-acts" }, [h("a", { className: "btn btn-secondary btn-sm" + (tab === "guide" ? " is-on" : ""), href: "#ea/guide", text: "? " + T("Guide") }), h("a", { className: "btn btn-secondary btn-sm" + (tab === "profile" ? " is-on" : ""), href: "#ea/profile", text: "☷ " + T("Profile") })])]), body);
      var sec = tab === "home" ? null : sectionOf(tab);
      buildDesk(sec);
      if (sec && sec[0] === "today" && sec[3].length > 1) {
        var tabs = h("nav", { className: "tk-tabs2 tk-ea-subtabs" });
        var groups = sec[4] || [[null, sec[3]]];
        groups.forEach(function(g, gi) {
          if (gi) tabs.appendChild(h("span", { className: "tk-ea-tabsep", "aria-hidden": "true" }));
          if (g[0]) tabs.appendChild(h("span", { className: "tk-ea-tabgroup", text: T(g[0]) }));
          g[1].forEach(function(id) {
            tabs.appendChild(h("a", { href: "#ea/" + id, "aria-current": id === tab || id === "settings" && SETTINGS_IDS.indexOf(tab) !== -1 ? "page" : null, text: T(tabName(id)) }));
          });
        });
        root.insertBefore(tabs, body);
      }
      var w1 = state;
      loadExt(w1).then(function() {
        if (state === w1) {
          if (sec && sec[0] === "schedule") body.appendChild(plannerRow(tab));
          else if (sec && sec[0] === "travel" && tab === "expenses") body.appendChild(travelTabs(tab));
          else if (sec && sec[0] === "inbox" && ["sweep", "drafts", "autopilot", "templates", "contacts"].indexOf(tab) !== -1) body.appendChild(inboxTabs(tab));
          (TAB_VIEWS[tab] || TAB_VIEWS.today)(body, sub);
        }
      });
      if (tab === "home") {
        var who = root.querySelector(".tk-ea-who");
        if (who) who.remove();
      }
    }, function(err) {
      TK.clear(body).appendChild(h("p", { className: "tk-empty", text: err.message }));
    });
  };
  var HUB = { today: "Priorities, daily and weekly routines, and a brief for the executive in English or Spanish.", inbox: "Sort email into clear buckets, draft replies, use templates, and keep the people who matter in one place.", schedule: "Meetings and a time-zone planner, plus tasks, decisions, routine work and follow-ups in one place.", travel: "Itineraries you can print, a travel checklist for every trip and expense reports." };
  TK.views.eatools = function(root) {
    if (location.hash === "#eatools") {
      location.replace("#ea");
      return;
    }
    root.appendChild(h("div", { className: "tk-head" }, [h("div", {}, [h("h1", { className: "tk-title", text: "Executive Assistant Tools" }), h("p", { className: "tk-sub", text: "Run your executives' days in English and Spanish, one workspace per client. Pick an area to open it." })])]));
    var grid = h("div", { className: "tk-tiles tk-tiles-grid" });
    SECTIONS.filter(function(x) {
      return x[0] !== "profile";
    }).forEach(function(x) {
      grid.appendChild(h("a", { className: "tk-tile", href: x[0] === "today" ? "#ea" : "#ea/" + x[3][0] }, [h("img", { className: "tk-tile-img", src: window.PVBASE + "img/ea/" + x[0] + ".svg", alt: "", width: "400", height: "300" }), h("span", { className: "tk-tile-body" }, [h("strong", { text: T(x[1]) }), h("span", { className: "tk-tile-text", text: T(HUB[x[0]] || "") }), h("span", { className: "tk-tile-count", "data-count": x[0] })])]));
    });
    root.appendChild(grid);
    function setCount(key, n, one, many) {
      var span = root.querySelector('[data-count="' + key + '"]');
      if (span && n) span.textContent = n + " " + T(n === 1 ? one : many);
    }
    TK.eaState().then(function(st) {
      setCount("schedule", st.meetings.filter(function(m) {
        return m.date && m.date >= (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      }).length, "upcoming meeting", "upcoming meetings");
      setCount("travel", st.trips.length, "trip", "trips");
    }).catch(function() {
    });
  };
  var AV_COLORS = ["#1f6e64", "#c2562e", "#6b4fa0", "#2f6fb3", "#a8740a", "#b03a6e", "#3f7d3a", "#4f5b66"];
  function avColor(w) {
    if (AV_COLORS.indexOf(w.exec.color) !== -1) return w.exec.color;
    var i = doc && doc.execs ? doc.execs.indexOf(w) : 0;
    return AV_COLORS[Math.max(0, i) % AV_COLORS.length];
  }
  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    return ((parts[0] || "?").charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : "")).toUpperCase();
  }
  function goodPhoto(src) {
    return typeof src === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(src) && src.length < 6e4;
  }
  function avatar(w, size) {
    var px = (size || 40) + "px", st = "width:" + px + ";height:" + px + ";font-size:" + Math.round((size || 40) * 0.4) + "px;background:" + avColor(w);
    if (goodPhoto(w.exec.photo)) return h("img", { className: "tk-ea-av", src: w.exec.photo, alt: "", style: st });
    return h("span", { className: "tk-ea-av", "aria-hidden": "true", "data-no-translate": "", style: st, text: initials(w.exec.name) });
  }
  function swatches(current, onPick) {
    var box = h("div", { className: "tk-ea-swatches", role: "radiogroup", "aria-label": T("Avatar color") });
    AV_COLORS.forEach(function(c) {
      var b = h("button", { type: "button", role: "radio", "aria-checked": c === current ? "true" : "false", "aria-label": T("Color") + " " + (AV_COLORS.indexOf(c) + 1), style: "background:" + c, className: c === current ? "is-on" : "" });
      b.addEventListener("click", function() {
        box.querySelectorAll("button").forEach(function(x) {
          x.classList.remove("is-on");
          x.setAttribute("aria-checked", "false");
        });
        b.classList.add("is-on");
        b.setAttribute("aria-checked", "true");
        onPick(c);
      });
      box.appendChild(b);
    });
    return box;
  }
  function photoToData(file) {
    return new Promise(function(resolve, reject) {
      if (!file || !/^image\//.test(file.type)) {
        reject(new Error(T("Choose an image file (JPG or PNG).")));
        return;
      }
      if (file.size > 15 * 1024 * 1024) {
        reject(new Error(T("That image is too big. Choose one under 15 MB.")));
        return;
      }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function() {
        var side = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas");
        c.width = c.height = 128;
        c.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 128, 128);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = function() {
        URL.revokeObjectURL(url);
        reject(new Error(T("Couldn't read that image.")));
      };
      img.src = url;
    });
  }
  function avatarEditor(w, onChange) {
    var prev = h("span"), msg = h("p", { className: "small muted" });
    function draw() {
      TK.clear(prev).appendChild(avatar(w, 64));
    }
    draw();
    var file = h("input", { type: "file", accept: "image/*", className: "tk-ea-file", "aria-label": T("Upload a photo") });
    file.addEventListener("change", function() {
      photoToData(file.files[0]).then(function(data) {
        w.exec.photo = data;
        persist();
        draw();
        msg.textContent = "";
        if (onChange) onChange();
      }, function(err) {
        msg.textContent = err.message;
      });
      file.value = "";
    });
    var remove = TK.btn("Remove photo", function() {
      delete w.exec.photo;
      persist();
      draw();
      remove.hidden = true;
      if (onChange) onChange();
    }, "btn-link");
    remove.hidden = !goodPhoto(w.exec.photo);
    file.addEventListener("change", function() {
      setTimeout(function() {
        remove.hidden = !goodPhoto(w.exec.photo);
      }, 300);
    });
    return h("div", { className: "tk-ea-aved" }, [prev, h("div", {}, [h("span", { className: "tk-label", text: "Color" }), swatches(avColor(w), function(c) {
      w.exec.color = c;
      persist();
      draw();
      if (onChange) onChange();
    }), h("div", { className: "tk-add-row", style: "margin:6px 0 0" }, [h("label", { className: "btn btn-secondary btn-sm tk-ea-upload" }, [T("Upload a photo"), file]), remove]), msg])]);
  }
  function clientBar(tab, sub) {
    var bar = h("div", { className: "ea-clients", role: "tablist", "aria-label": T("Choose a client") }, [h("span", { className: "ea-clients-l", text: T("Choose a client") })]);
    var row = h("div", { className: "ea-clients-row" });
    doc.execs.forEach(function(w, i) {
      var locked = !unlocked(w), on = tab !== "all" && state === w;
      row.appendChild(h("button", { type: "button", className: "ea-chip" + (on ? " is-on" : "") + (locked ? " is-locked" : ""), style: "--av:" + avColor(w), "aria-pressed": on ? "true" : "false", onclick: function() {
        if (locked) {
          TK.toast(T("This client is saved, but your plan covers") + " " + clientLimit() + " " + T(clientLimit() === 1 ? "client" : "clients") + ". " + T("Upgrade below to open it."), "error");
          return;
        }
        select(w.id);
        persist();
        TK.go("#ea" + (tab && tab !== "home" && tab !== "all" ? "/" + tab + (sub ? "/" + sub : "") : ""));
      } }, [avatar(w, 22), h("span", { user: true, text: clientName(w, i) }), locked ? " 🔒" : null]));
    });
    row.appendChild(h("a", { className: "ea-chip ea-chip-all" + (tab === "all" ? " is-on" : ""), href: "#ea/all", text: "＋ " + T("Add a client") }));
    bar.appendChild(row);
    return bar;
  }
  function addClientDialog() {
    if (doc.execs.length >= clientLimit()) {
      TK.go("#ea/all");
      return;
    }
    var nf = { name: "", title: "", company: "", zone: doc.myZone || "America/New_York", color: AV_COLORS[doc.execs.length % AV_COLORS.length] };
    var dlg = h("dialog", { className: "ea-edit-dlg" });
    function close() {
      dlg.close();
      dlg.remove();
    }
    dlg.appendChild(h("h3", { text: T("Add a client") }));
    dlg.appendChild(h("p", { className: "small muted", style: "margin:0 0 8px", text: T("A client is one executive you support. They get their own workspace.") }));
    dlg.appendChild(h("div", { className: "tk-form" }, [TK.field("Executive's name", "", function(v) {
      nf.name = v;
    }, { placeholder: T("e.g. Maria Delgado") }), TK.field("Title", "", function(v) {
      nf.title = v;
    }), TK.field("Company", "", function(v) {
      nf.company = v;
    }), TK.field("Executive's time zone", nf.zone, function(v) {
      nf.zone = v;
    }, { options: zoneOptions() }), h("span", { className: "tk-label", text: T("Color") }), swatches(nf.color, function(c) {
      nf.color = c;
    })]));
    dlg.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Add and open", function() {
      if (!nf.name.trim()) {
        TK.toast(T("Type the executive's name first."), "error");
        return;
      }
      var ws = addClient(nf.name.trim());
      ws.exec.title = nf.title.trim();
      ws.exec.company = nf.company.trim();
      ws.exec.zone = nf.zone;
      ws.exec.color = nf.color;
      ws.zones = [nf.zone, "America/Mexico_City", "Europe/Madrid", doc.myZone].filter(function(z, i, a) {
        return a.indexOf(z) === i;
      });
      persist();
      close();
      TK.go("#ea");
    }, "btn btn-primary btn-sm"), TK.btn("Cancel", close, "btn btn-secondary btn-sm")]));
    dlg.addEventListener("click", function(e) {
      if (e.target === dlg) close();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  }
  function editClientDialog(w) {
    var ex = w.exec, ed = { name: ex.name || "", title: ex.title || "", company: ex.company || "", zone: ex.zone, color: avColor(w) };
    var dlg = h("dialog", { className: "ea-edit-dlg" });
    function close() {
      dlg.close();
      dlg.remove();
    }
    dlg.appendChild(h("h3", { text: T("Edit client details") }));
    dlg.appendChild(h("div", { className: "tk-form" }, [TK.field("Executive's name", ed.name, function(v) {
      ed.name = v;
    }), TK.field("Title", ed.title, function(v) {
      ed.title = v;
    }), TK.field("Company", ed.company, function(v) {
      ed.company = v;
    }), TK.field("Executive's time zone", ed.zone, function(v) {
      ed.zone = v;
    }, { options: zoneOptions([ex.zone]) }), h("span", { className: "tk-label", text: T("Color") }), swatches(ed.color, function(c) {
      ed.color = c;
    })]));
    dlg.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Save details", function() {
      ex.name = ed.name.trim();
      ex.title = ed.title.trim();
      ex.company = ed.company.trim();
      ex.color = ed.color;
      if (ed.zone !== ex.zone) {
        ex.zone = ed.zone;
        if (w.zones.indexOf(ed.zone) === -1) w.zones.unshift(ed.zone);
      }
      persist();
      close();
      TK.toast("Saved.", "ok");
      TK.go("#ea/all");
    }, "btn btn-primary btn-sm"), TK.btn("Cancel", close, "btn btn-secondary btn-sm")]));
    dlg.addEventListener("click", function(e) {
      if (e.target === dlg) close();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  }
  function clientName(w, i) {
    return (w.exec.name || "").trim() || T("Client") + " " + (i + 1);
  }
  function clientsPage(body, wantTab) {
    var now = Date.now();
    if (state) body.appendChild(h("a", { className: "tk-back", href: "#ea", text: "← " + T("Back to Today") }));
    body.appendChild(h("h2", { className: "tk-ea-step", text: doc.execs.length ? wantTab ? T("Choose a client to open") + " " + T(sectionOf(wantTab)[1]) : T("All clients") : T("Add your first client") }));
    var grid = h("div", { className: "tk-ea-cards" });
    doc.execs.forEach(function(w, i) {
      var z = w.exec.zone, today = isoIn(now, z);
      var meet = w.meetings.filter(function(m) {
        var t = wsTimes(w, m);
        return t && isoIn(t.s, z) === today;
      }).length + extEvents(w).filter(function(e) {
        return !e.allDay && e.busy && isoIn(e.start, z) === today;
      }).length;
      var dec = w.inbox.filter(function(m) {
        return m.cat === "act" && !m.done;
      }).length;
      var due = w.follow.filter(function(f) {
        return f.status !== "Done" && f.due && TK.daysFrom(f.due) <= 0;
      }).length;
      var locked = i >= clientLimit();
      grid.appendChild(h("button", { type: "button", className: "tk-ea-client" + (locked ? " is-locked" : ""), style: "--av:" + avColor(w), onclick: function() {
        if (locked) {
          TK.toast(T("This client is saved, but your plan covers") + " " + clientLimit() + " " + T(clientLimit() === 1 ? "client" : "clients") + ". " + T("Upgrade below to open it."), "error");
          var pc = document.querySelector(".tk-ea-plan");
          if (pc) {
            pc.open = true;
            pc.scrollIntoView({ behavior: "smooth" });
          }
          return;
        }
        select(w.id);
        persist();
        TK.go("#ea" + (wantTab ? "/" + wantTab : ""));
      } }, [h("span", { className: "tk-ea-card-top" }, [avatar(w, 48), h("strong", { user: true, text: clientName(w, i) }), h("span", { className: "ea-card-edit", role: "button", tabindex: "0", title: T("Edit details"), "aria-label": T("Edit details"), text: "✎ " + T("Edit"), onclick: function(e) {
        e.stopPropagation();
        e.preventDefault();
        editClientDialog(w);
      }, onkeydown: function(e) {
        if (e.key === "Enter" || e.key === " ") {
          e.stopPropagation();
          e.preventDefault();
          editClientDialog(w);
        }
      } })]), h("span", { className: "small muted", user: true, text: [w.exec.title, w.exec.company].filter(Boolean).join(" · ") }), h("span", { className: "small", text: zoneName(z) + " · " + timeIn(now, z) }), h("span", { className: "tk-ea-client-stats" }, [h("span", {}, [h("b", { text: String(meet) }), " " + T("meetings today")]), h("span", {}, [h("b", { text: String(dec) }), " " + T("decisions")]), h("span", { className: due ? "tk-late-text" : "" }, [h("b", { text: String(due) }), " " + T("follow-ups due")])]), h("span", { className: "tk-ea-open", text: locked ? "🔒 " + T("Upgrade to open") : T("Open client") + " →" })]));
    });
    var nf = { name: "", company: "", zone: "America/New_York", color: AV_COLORS[doc.execs.length % AV_COLORS.length] };
    var form = h("div", { className: "tk-ea-client tk-ea-new" }, [h("strong", { text: "+ Add a client" }), TK.field("Executive's name", "", function(v) {
      nf.name = v;
    }, { placeholder: T("e.g. Maria Delgado") }), TK.field("Company", "", function(v) {
      nf.company = v;
    }), TK.field("Executive's time zone", nf.zone, function(v) {
      nf.zone = v;
    }, { options: zoneOptions() }), h("span", { className: "tk-label", text: "Color" }), swatches(nf.color, function(c) {
      nf.color = c;
    }), TK.btn("Add and open", function() {
      if (!nf.name.trim()) {
        TK.toast("Type the executive's name first.", "error");
        return;
      }
      var ws = addClient(nf.name.trim());
      ws.exec.company = nf.company.trim();
      ws.exec.zone = nf.zone;
      ws.exec.color = nf.color;
      ws.zones = [nf.zone, "America/Mexico_City", "Europe/Madrid", doc.myZone].filter(function(z, i, a) {
        return a.indexOf(z) === i;
      });
      persist();
      TK.go("#ea/profile");
    }, "btn btn-primary btn-sm")]);
    if (doc.execs.length < clientLimit()) grid.appendChild(form);
    else grid.appendChild(h("div", { className: "tk-ea-client tk-ea-new tk-ea-full" }, [h("strong", { text: "+ " + T("Add a client") }), h("p", { className: "small", text: "Your plan covers " + clientLimit() + " " + (clientLimit() === 1 ? "client" : "clients") + ". Upgrade to add more." }), TK.btn("See plans", function() {
      var pc = document.querySelector(".tk-ea-plan");
      if (pc) {
        pc.open = true;
        pc.scrollIntoView({ behavior: "smooth" });
      }
    }, "btn btn-primary btn-sm")]));
    body.appendChild(grid);
    if (specPlan && TK.planCard) {
      var planBox = h("details", { className: "tk-card tk-fold tk-ea-plan", open: doc.execs.length >= clientLimit() && specPlan.tier !== "premium" ? "open" : null }, [h("summary", { className: "tk-fold-head" }, [h("span", { className: "tk-card-title", text: T("Your plan") }), h("span", { className: "tk-fold-sum", text: { free: T("Free"), pro: T("Specialist Pro"), premium: T("Specialist Premium") }[specPlan.tier] + " · " + doc.execs.filter(unlocked).length + " / " + clientLimit() + " " + T("clients") })]), TK.planCard(specPlan, function() {
        loadPlan().then(function() {
          TK.go("#ea");
        });
      })]);
      body.appendChild(planBox);
    }
    var rem = doc.reminders;
    var hours = [["off", T("Off")]];
    for (var hh = 5; hh <= 11; hh++) hours.push([String(hh), new Date(Date.UTC(2026, 0, 1, hh)).toLocaleTimeString(lang(), { timeZone: "UTC", hour: "numeric", minute: "2-digit" })]);
    var push = h("div", { className: "tk-ea-push" });
    body.appendChild(TK.card("About you & reminders", [h("div", { className: "tk-form" }, [TK.field("Your name (for signatures)", doc.myName || TK.me().user.full_name || "", function(v) {
      doc.myName = v;
      persist();
    }), TK.field("Your time zone", doc.myZone, function(v) {
      doc.myZone = v;
      persist();
    }, { options: zoneOptions([doc.myZone]) }), TK.field("Meeting reminders", String(rem.lead === 0 ? 0 : rem.lead || 15), function(v) {
      rem.lead = +v;
      persist();
    }, { options: [["0", T("Off")], ["5", "5 " + T("minutes before")], ["10", "10 " + T("minutes before")], ["15", "15 " + T("minutes before")], ["30", "30 " + T("minutes before")], ["60", "1 " + T("hour before")]] }), TK.field("Morning summary", rem.morning === null ? "off" : String(rem.morning === void 0 ? 8 : rem.morning), function(v) {
      rem.morning = v === "off" ? null : +v;
      persist();
    }, { options: hours, hint: T("Your time. Meetings, decisions and follow-ups due for all your clients.") })]), push, h("p", { className: "small muted", text: "Reminders go to your bell (🔔) on Puente VA, and to this phone or computer if you turn on notifications. Your name and time zone are used for every client." })]));
    pushOptIn(push);
  }
  function routineCard() {
    doc.checks = doc.checks || {};
    var daily = h("div");
    DAILY.forEach(function(g) {
      daily.appendChild(h("p", { className: "tk-label", style: "margin:10px 0 0", text: g[0] }));
      daily.appendChild(checklist("daily-" + g[0], TK.today(), g[1], doc.checks));
    });
    return h("details", { className: "tk-card tk-fold tk-ea-routine", open: "open" }, [h("summary", { className: "tk-fold-head" }, [h("span", { className: "tk-card-title", text: T("My routine") }), h("span", { className: "tk-fold-sum", text: T("Daily resets every morning · weekly every Monday") })]), h("div", { className: "tk-grid2" }, [h("div", {}, [h("p", { className: "tk-label", text: T("Daily routine") }), daily]), h("div", {}, [h("p", { className: "tk-label", text: T("Weekly routine") }), checklist("weekly", weekKey(), WEEKLY, doc.checks)])])]);
  }
  function overviewBrief() {
    var now = Date.now(), risk = [], blocks = [], lines2 = [];
    doc.execs.forEach(function(w, i) {
      if (!unlocked(w)) return;
      var z = w.exec.zone, today = isoIn(now, z), name = clientName(w, i);
      var meets = w.meetings.map(function(m) {
        return [m, wsTimes(w, m)];
      }).filter(function(x) {
        return x[1] && isoIn(x[1].s, z) === today;
      }).concat(extEvents(w).filter(function(e) {
        return !e.allDay && e.busy && isoIn(e.start, z) === today;
      }).map(function(e) {
        return [{ title: e.title, ext: true }, { s: e.start, e: e.end }];
      })).sort(function(a, b) {
        return a[1].s - b[1].s;
      });
      var clashes = meets.filter(function(x, k) {
        return meets.some(function(y, j) {
          return j !== k && x[1].s < y[1].e && y[1].s < x[1].e;
        });
      }).length;
      var dec = w.inbox.filter(function(m) {
        return m.cat === "act" && !m.done;
      });
      var drafts = w.inbox.filter(function(m) {
        return m.cat === "draft" && !m.done;
      });
      var fol = w.follow.filter(function(f) {
        return f.status !== "Done" && f.due;
      });
      var late = fol.filter(function(f) {
        return TK.daysFrom(f.due) < 0;
      }), soon = fol.filter(function(f) {
        var n = TK.daysFrom(f.due);
        return n >= 0 && n <= 2;
      });
      var people = (w.contacts || []).filter(function(c) {
        return c.next && TK.daysFrom(c.next) <= 0;
      });
      var routines = (w.ops || []).filter(function(o) {
        return o.next && TK.daysFrom(o.next) <= 0;
      });
      late.concat(soon).forEach(function(f) {
        risk.push({ w, i, f, n: TK.daysFrom(f.due) });
      });
      var score = dec.length * 3 + late.length * 3 + clashes * 2 + soon.length + drafts.length + people.length + routines.length;
      var go = function(tab) {
        return function(e) {
          e.preventDefault();
          select(w.id);
          persist();
          TK.go("#ea/" + tab);
        };
      };
      var chip = function(n, label, tab, bad) {
        return n ? h("a", { href: "#ea/" + tab, className: "tk-ov-chip" + (bad ? " is-bad" : ""), onclick: go(tab) }, [h("b", { text: String(n) }), " " + T(label)]) : null;
      };
      blocks.push({ score, el: h("div", { className: "tk-ov-exec" }, [h("div", { className: "tk-ov-head" }, [avatar(w, 30), h("strong", { user: true, text: name }), h("span", { className: "small muted", text: zoneName(z) + " · " + timeIn(now, z) }), h("a", { href: "#ea/today", className: "btn-link small", style: "margin-left:auto", onclick: go("today"), text: "Open →" })]), h("div", { className: "tk-ov-chips" }, [chip(dec.length, dec.length === 1 ? "decision waiting" : "decisions waiting", "inbox", true), chip(late.length, late.length === 1 ? "follow-up overdue" : "follow-ups overdue", "follow", true), chip(clashes, "meetings clash", "meetings", true), chip(meets.length, meets.length === 1 ? "meeting today" : "meetings today", "meetings"), chip(soon.length, "follow-ups due in 2 days", "follow"), chip(drafts.length, drafts.length === 1 ? "reply to draft" : "replies to draft", "drafts"), chip(people.length, people.length === 1 ? "person to contact" : "people to contact", "contacts"), chip(routines.length, routines.length === 1 ? "routine task due" : "routine tasks due", "ops"), !score && !meets.length ? h("span", { className: "small muted", text: T("All clear.") }) : null]), dec.length ? h("ul", { className: "tk-ov-list" }, dec.slice(0, 3).map(function(m) {
        return h("li", { "data-no-translate": "", text: (m.subject || "—") + (m.from ? " · " + m.from : "") });
      })) : null]) });
      lines2.push(name + ": " + [dec.length ? dec.length + " decisions" : "", late.length ? late.length + " overdue follow-ups" : "", meets.length ? meets.length + " meetings" + (clashes ? " (clash)" : "") : "", drafts.length ? drafts.length + " replies to draft" : "", people.length ? people.length + " people to contact" : "", routines.length ? routines.length + " routines" : ""].filter(Boolean).join(", ") || name + ": all clear");
    });
    blocks.sort(function(a, b) {
      return b.score - a.score;
    });
    risk.sort(function(a, b) {
      return a.n - b.n;
    });
    var riskEl = risk.length ? h("div", { className: "tk-ov-risk" }, risk.slice(0, 12).map(function(r) {
      return h("a", { href: "#ea/follow", className: "tk-att-row" + (r.n < 0 ? " is-bad" : ""), onclick: function(e) {
        e.preventDefault();
        select(r.w.id);
        persist();
        TK.go("#ea/follow");
      } }, [h("span", { className: "tk-att-dot", "aria-hidden": "true" }), h("strong", { user: true, text: clientName(r.w, r.i) }), h("span", { "data-no-translate": "", text: (r.f.what || "—") + (r.f.who ? " · " + r.f.who : "") }), h("span", { className: "small " + (r.n < 0 ? "tk-late-text" : "muted"), text: r.n < 0 ? Math.abs(r.n) + " " + T(Math.abs(r.n) === 1 ? "day late" : "days late") : r.n === 0 ? T("due today") : "due in " + r.n + " " + (r.n === 1 ? "day" : "days") })]);
    })) : h("p", { className: "small muted", text: T("No follow-ups at risk. Nice.") });
    return h("div", { className: "tk-ov" }, [TK.barCard("Morning brief: all clients", [TK.btn("Copy my plan for today", function() {
      TK.copyText("My plan for " + (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + "\n\n" + lines2.map(function(l) {
        return "- " + l;
      }).join("\n") + (risk.length ? "\n\nAt risk:\n" + risk.slice(0, 12).map(function(r) {
        return "- " + clientName(r.w, r.i) + ": " + r.f.what + (r.n < 0 ? " (" + Math.abs(r.n) + " days late)" : " (due " + r.f.due + ")");
      }).join("\n") : ""));
    })], [h("p", { className: "small muted", style: "margin:0 0 8px", text: "Your 10-minute start: every client in one place, busiest first. Click a number to open it." }), h("div", { className: "tk-ov-grid" }, blocks.map(function(b) {
      return b.el;
    }))]), TK.barCard("Follow-ups at risk", [h("span", { className: "small muted", text: risk.length ? risk.length + " " + T(risk.length === 1 ? "item" : "items") : "" })], [riskEl])]);
  }
  function wsTimes(w, m) {
    var s = toUtc(m.date, m.time || "09:00", m.zone || w.exec.zone);
    return s === null ? null : { s, e: s + (TK.num(m.dur) || 30) * 6e4 };
  }
  function dayAcrossClients() {
    var now = Date.now(), items = [];
    doc.execs.forEach(function(w, i) {
      w.meetings.forEach(function(m) {
        var t = wsTimes(w, m);
        if (t && t.e > now && t.s < now + 864e5) items.push({ w, i, m, t });
      });
      extEvents(w).forEach(function(e) {
        if (!e.allDay && e.busy && e.end > now && e.start < now + 864e5) items.push({ w, i, m: { title: e.title }, t: { s: e.start, e: e.end }, ext: true });
      });
    });
    items.sort(function(a, b) {
      return a.t.s - b.t.s;
    });
    var day = h("div");
    if (!items.length) day.appendChild(h("p", { className: "muted small", text: "No meetings in the next 24 hours." }));
    items.forEach(function(x) {
      var clash = items.filter(function(y) {
        return y.w !== x.w && x.t.s < y.t.e && y.t.s < x.t.e;
      });
      day.appendChild(h("div", { className: "tk-check", style: "cursor:default;align-items:center;flex-wrap:wrap" }, [h("strong", { style: "min-width:150px", text: dayIn(x.t.s, doc.myZone) + " " + timeIn(x.t.s, doc.myZone) + "–" + timeIn(x.t.e, doc.myZone) }), avatar(x.w, 26), h("span", { style: "flex:1" }, [h("span", { user: true, text: x.m.title || T("Untitled meeting") }), h("span", { className: "small muted", user: true, text: " · " + clientName(x.w, x.i) }), x.ext ? h("span", { className: "tk-ea-ext-tag", text: T("their calendar") }) : null]), clash.length ? h("span", { className: "tk-due tk-over", text: T("Clashes with") + " " + clientName(clash[0].w, clash[0].i) }) : null]));
    });
    return TK.card("Your next 24 hours across clients", [h("p", { className: "small muted", text: T("Your time") + ": " + zoneName(doc.myZone) + ". " + T("We flag meetings for different clients that overlap, in case you need to attend both.") }), day]);
  }
  function pushOptIn(box) {
    if (/PuenteVA-App/.test(navigator.userAgent || "") || !("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;
    TK.api("/api/notifications").then(function(d) {
      if (!d.push || !d.push.available) return;
      return navigator.serviceWorker.getRegistration().then(function(reg) {
        return reg ? reg.pushManager.getSubscription() : null;
      }).then(function(sub) {
        TK.clear(box);
        if (sub) {
          box.appendChild(h("p", { className: "small", text: "✓ " + T("Notifications are on for this device.") }));
          return;
        }
        if (Notification.permission === "denied") {
          box.appendChild(h("p", { className: "small muted", text: "Notifications are blocked for this site. Allow them in your browser settings to get reminders on this device." }));
          return;
        }
        box.appendChild(TK.btn("Turn on notifications on this device", function(e) {
          var b = e.target;
          b.disabled = true;
          Notification.requestPermission().then(function(p) {
            if (p !== "granted") throw new Error(T("Notifications weren't allowed."));
            return navigator.serviceWorker.register("/sw.js").then(function() {
              return navigator.serviceWorker.ready;
            });
          }).then(function(reg) {
            var k = d.push.publicKey, raw = atob((k + "===".slice((k.length + 3) % 4)).replace(/-/g, "+").replace(/_/g, "/")), key = new Uint8Array(raw.length);
            for (var i = 0; i < raw.length; i++) key[i] = raw.charCodeAt(i);
            return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
          }).then(function(sub2) {
            return TK.api("/api/push/subscribe", { method: "POST", body: sub2.toJSON() });
          }).then(function() {
            TK.toast("Notifications are on for this device.", "ok");
            pushOptIn(box);
          }, function(err) {
            b.disabled = false;
            TK.toast(err.message || T("Couldn't turn on notifications."), "error");
          });
        }));
      });
    }).catch(function() {
    });
  }
  function ago(iso) {
    if (!iso) return "";
    var min = Math.round((Date.now() - Date.parse(iso)) / 6e4);
    if (min < 2) return T("just now");
    if (min < 60) return min + " " + T("minutes ago");
    var hr = Math.round(min / 60);
    return hr < 48 ? hr + " " + T(hr === 1 ? "hour ago" : "hours ago") : Math.round(hr / 24) + " " + T("days ago");
  }
  function calendarConnectCard() {
    var w = state, card = h("div"), editing = false;
    function data() {
      return extCache[w.id] && extCache[w.id].data || { connected: false };
    }
    function applied(d) {
      extCache[w.id] = { at: Date.now(), data: d };
      TK.go(location.hash);
    }
    function linkForm(label) {
      var input = h("input", { type: "url", placeholder: "https://calendar.google.com/calendar/ical/…/basic.ics", "aria-label": T("Calendar link (iCal)"), autocomplete: "off" });
      var msg = h("p", { className: "tk-late-text small", style: "margin:4px 0 0" });
      var go = TK.btn(label, function() {
        if (!input.value.trim()) {
          input.focus();
          return;
        }
        go.disabled = true;
        msg.textContent = "";
        go.textContent = T("Connecting…");
        TK.api("/api/toolkit/ea-ext/" + encodeURIComponent(w.id), { method: "PUT", body: { url: input.value.trim() } }).then(function(d) {
          TK.toast("Calendar connected.", "ok");
          applied(d);
        }, function(err) {
          go.disabled = false;
          go.textContent = T(label);
          msg.textContent = T(err.message);
        });
      }, "btn btn-primary btn-sm");
      input.addEventListener("keydown", function(e) {
        if (e.key === "Enter") go.click();
      });
      return h("div", {}, [h("div", { className: "tk-ea-add" }, [input, go]), msg]);
    }
    function guide() {
      var which = calendarConnectCard.tab || "google";
      var GUIDES = { google: ['On a computer, the executive opens Google Calendar → Settings (⚙) → under "Settings for my calendars" clicks their calendar.', 'Integrate calendar → copy "Secret address in iCal format".', "Paste it here. Treat it like a password: anyone with it can see the calendar.", "Company Google accounts: if the secret address is missing, their admin has turned it off."], outlook: ["Outlook on the web → Settings (⚙) → Calendar → Shared calendars → Publish a calendar.", 'Choose the calendar and "Can view all details", then Publish.', "Copy the ICS link (not the HTML link) and paste it here.", "Company Microsoft 365 accounts: if publishing is missing, IT has turned it off."], apple: ["iCloud.com → Calendar → click the share icon next to the calendar → turn on Public Calendar.", "Copy the link and paste it here.", "A public iCloud link can be opened by anyone who has it, so keep it private."] };
      return h("div", {}, [h("nav", { className: "tk-chips", style: "margin:4px 0 6px" }, [["google", "Google Calendar"], ["outlook", "Outlook"], ["apple", "Apple iCloud"]].map(function(g) {
        return h("a", { href: "#ea/meetings", "aria-current": g[0] === which ? "page" : null, text: g[1], onclick: function(e) {
          e.preventDefault();
          calendarConnectCard.tab = g[0];
          draw();
        } });
      })), h("ol", { className: "small tk-ea-ol" }, GUIDES[which].map(function(t) {
        return h("li", { text: t });
      }))]);
    }
    function draw() {
      TK.clear(card);
      var d = data();
      if (!d.connected) {
        card.appendChild(TK.card("Bring in their real calendar", [h("p", { className: "small", text: "See the executive's real meetings on this calendar, with clash warnings, reminders and the morning summary based on their actual day. It's read-only: you still book and change meetings in their own calendar." }), guide(), linkForm("Connect")], "tk-ea-sync"));
        return;
      }
      var n = (d.events || []).filter(function(e) {
        return e.end > Date.now();
      }).length;
      card.appendChild(TK.card("Their calendar is connected", [h("p", { className: "small" }, [h("strong", { text: "✓ " + (d.source || T("Calendar")) }), " · " + T("updated") + " " + ago(d.lastOk) + " · " + n + " " + T(n === 1 ? "upcoming event" : "upcoming events")]), d.error ? h("p", { className: "tk-ea-confirm small", text: T("The last update failed:") + " " + T(d.error) }) : null, editing ? h("div", {}, [guide(), linkForm("Save new link")]) : null, h("div", { className: "tk-add-row" }, [TK.btn("Refresh now", function(e) {
        var b = e.target;
        b.disabled = true;
        TK.api("/api/toolkit/ea-ext/" + encodeURIComponent(w.id) + "/refresh", { method: "POST", body: {} }).then(applied, function(err) {
          b.disabled = false;
          TK.toast(err.message, "error");
        });
      }), TK.btn(editing ? "Cancel" : "Change link", function() {
        editing = !editing;
        draw();
      }, "btn-link"), TK.btn("Disconnect", function() {
        if (!window.confirm(T("Disconnect this client's calendar? Their events disappear from Puente VA. Their own calendar isn't changed."))) return;
        TK.api("/api/toolkit/ea-ext/" + encodeURIComponent(w.id), { method: "DELETE" }).then(function() {
          applied({ connected: false, events: [] });
        }, function(err) {
          TK.toast(err.message, "error");
        });
      }, "btn-link btn-link-danger")]), h("p", { className: "small muted", text: 'Updates every hour. Their events show with a dashed outline. To add a meeting to their real calendar with invitations, open a meeting here and press "Add to Google Calendar".' })], "tk-ea-sync"));
    }
    draw();
    return card;
  }
  function calendarSyncCard() {
    var w = state, card = h("div"), url = null, loaded = false;
    function draw() {
      TK.clear(card);
      if (!loaded) {
        card.appendChild(TK.card("Show these meetings in the executive's calendar", [h("p", { className: "muted small", text: "Loading…" })]));
        return;
      }
      if (!url) {
        card.appendChild(TK.card("Show these meetings in the executive's calendar", [h("p", { className: "small", text: "Create a private calendar link for this client. Add it once to their Google Calendar, Outlook or Apple Calendar, and every meeting and trip you plan here appears there automatically." }), h("div", { className: "tk-add-row" }, [TK.btn("Create calendar link", function(e) {
          e.target.disabled = true;
          TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id), { method: "POST", body: {} }).then(function(r) {
            url = r.url;
            draw();
          }, function(err) {
            e.target.disabled = false;
            TK.toast(err.message, "error");
          });
        }, "btn btn-primary btn-sm")]), h("p", { className: "small muted", text: "Anyone with the link can see this client's meeting titles, times, attendees and video links, so share it only with the executive." })], "tk-ea-sync"));
        return;
      }
      var webcal = url.replace(/^https:/, "webcal:");
      var which = calendarSyncCard.tab || "google";
      var GUIDES = { google: [`Press "Add to Google Calendar" below while signed in to the executive's Google account (or send them the link).`, 'Google asks "Add calendar?": press Add. A "Puente VA" calendar appears under Other calendars.', "Or by hand: Google Calendar on a computer → Other calendars (+) → From URL → paste the link → Add calendar."], outlook: ["Outlook on the web: Calendar → Add calendar → Subscribe from web.", 'Paste the link, give it a name (for example "Puente VA") and press Import.', "Outlook desktop: Home → Add Calendar → From Internet."], apple: ["iPhone or iPad: Settings → Calendar → Accounts → Add Account → Other → Add Subscribed Calendar → paste the link.", "Mac: Calendar → File → New Calendar Subscription → paste the link."] };
      var tabs = h("nav", { className: "tk-chips", style: "margin:4px 0 6px" }, [["google", "Google Calendar"], ["outlook", "Outlook"], ["apple", "Apple Calendar"]].map(function(g) {
        return h("a", { href: "#ea/meetings", "aria-current": g[0] === which ? "page" : null, text: g[1], onclick: function(e) {
          e.preventDefault();
          calendarSyncCard.tab = g[0];
          draw();
        } });
      }));
      card.appendChild(TK.card("Calendar sync is on for this client", [h("div", { className: "tk-ea-add" }, [h("code", { className: "tk-ea-addr", "data-no-translate": "", text: url }), TK.btn("Copy link", function() {
        TK.copyText(url);
      }, "btn btn-primary btn-sm")]), h("div", { className: "tk-add-row", style: "margin:6px 0" }, [h("a", { className: "btn btn-secondary btn-sm", href: "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(webcal), target: "_blank", rel: "noopener", text: T("Add to Google Calendar") + " ↗" }), h("a", { className: "btn btn-secondary btn-sm", href: webcal, text: T("Open in Outlook or Apple Calendar") })]), tabs, h("ol", { className: "small tk-ea-ol" }, GUIDES[which].map(function(t) {
        return h("li", { text: t });
      })), h("p", { className: "small muted", text: "Changes you make here reach their calendar automatically, but each app checks on its own schedule: Outlook and Apple usually within an hour or a few hours, Google Calendar can take up to a day. For a last-minute change, also tell the executive directly." }), h("div", { className: "tk-add-row" }, [TK.btn("Get a new link", function() {
        if (!window.confirm(T("Replace this link? The old one stops working, so the executive must add the new one."))) return;
        TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id), { method: "POST", body: { rotate: true } }).then(function(r) {
          url = r.url;
          draw();
        }, function(err) {
          TK.toast(err.message, "error");
        });
      }, "btn-link"), TK.btn("Stop calendar sync", function() {
        if (!window.confirm(T("Stop calendar sync for this client? The link stops working and the meetings disappear from their calendar at its next update."))) return;
        TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id), { method: "DELETE" }).then(function() {
          url = null;
          draw();
        }, function(err) {
          TK.toast(err.message, "error");
        });
      }, "btn-link btn-link-danger")])], "tk-ea-sync"));
    }
    draw();
    TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id)).then(function(r) {
      url = r.url;
      loaded = true;
      draw();
    }, function() {
      loaded = true;
      draw();
    });
    return card;
  }
  var LABELS = ["1 · Exec decides", "2 · I handle", "3 · Draft for approval", "4 · Delegated", "5 · FYI", "@Waiting on reply"];
  var FILTERS = [["Receipts, invoices and confirmations", 'subject:(receipt OR invoice OR confirmation OR itinerary OR "order #")', 'Apply the label "5 · FYI".'], ["Newsletters and promotions", "unsubscribe -from:(@[client's company domain])", 'Skip the Inbox (Archive it) and apply "5 · FYI".'], ["VIPs: never miss them", "from:([board chair's email] OR [partner's email] OR [top client's email])", "Star it, Always mark it as important."], ["Meeting invitations", "filename:invite.ics", 'Apply "2 · I handle" so you accept, decline or reschedule.'], ["Bills to pay", "from:([accounting software or vendor]) subject:(invoice OR bill OR statement)", 'Apply "4 · Delegated" and forward to the bookkeeper.']];
  function inboxGuide() {
    var which = inboxGuide.tab || "access";
    var box = h("details", { className: "tk-ea-guide" });
    if (!state.inbox.length || inboxGuide.open) box.open = true;
    box.addEventListener("toggle", function() {
      inboxGuide.open = box.open;
    });
    var body = h("div");
    function copyRow(label, text) {
      return h("div", { className: "tk-ea-copy" }, [h("code", { "data-no-translate": "", text }), TK.btn("Copy", function() {
        TK.copyText(text);
      }), label ? h("span", { className: "small muted", text: label }) : null]);
    }
    function steps(list) {
      return h("ol", { className: "small tk-ea-ol" }, list.map(function(t) {
        return h("li", { text: t });
      }));
    }
    function draw() {
      TK.clear(body);
      body.appendChild(h("nav", { className: "tk-chips", style: "margin:6px 0 10px" }, [["access", "1. Get access"], ["labels", "2. Labels"], ["filters", "3. Filters"], ["routine", "4. Routine & rules"]].map(function(t) {
        return h("a", { href: "#ea/inbox", "aria-current": t[0] === which ? "page" : null, text: t[1], onclick: function(e) {
          e.preventDefault();
          which = inboxGuide.tab = t[0];
          draw();
        } });
      })));
      if (which === "access") {
        body.appendChild(h("p", { className: "small", text: "Work inside the executive's own inbox. You read, sort and reply there; Puente VA never needs their email." }));
        body.appendChild(h("h4", { className: "tk-ea-h4", text: "Gmail: delegate access (best)" }));
        body.appendChild(steps(['The executive opens Gmail on a computer → Settings (⚙) → See all settings → Accounts ("Accounts and Import" on personal Gmail).', 'Under "Grant access to your account", they click "Add another account" and type your Gmail address, then confirm.', "You get an email: accept it. It can take a little while to appear.", `Open your Gmail, click your profile picture and choose the executive's account. You see their inbox, and emails you send show "sent by" you.`, "Company Gmail (Google Workspace): if the option is missing, their admin must allow mail delegation."]));
        body.appendChild(h("h4", { className: "tk-ea-h4", text: "Outlook / Microsoft 365: delegate access" }));
        body.appendChild(steps(["The executive opens Outlook → Settings → Accounts → Delegation (desktop Outlook: File → Account Settings → Delegate Access).", "They add you, give you Editor access to Inbox and Calendar, and choose whether you can send on their behalf.", "In a company account, IT can also give you access to the mailbox directly."]));
        body.appendChild(h("h4", { className: "tk-ea-h4", text: "No delegation? Share the login safely" }));
        body.appendChild(steps(["Ask the executive to share the login through a password manager (for example 1Password, Bitwarden or LastPass sharing), never by chat or email.", "Keep 2-step verification on. Agree how sign-in codes reach you (for example, the executive forwards the code when you ask).", "When the work ends, they remove your access and change the password."]));
        body.appendChild(h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-primary btn-sm", href: "#ea/templates/access", text: T("Email asking for access") + " →" })]));
      } else if (which === "labels") {
        body.appendChild(h("p", { className: "small", text: "Create one label (Gmail) or folder (Outlook) per bucket. The numbers keep them in order at the top of the list." }));
        LABELS.forEach(function(l) {
          body.appendChild(copyRow("", l));
        });
        body.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Copy all labels", function() {
          TK.copyText(LABELS.join("\n"));
        })]));
        body.appendChild(steps(['Gmail: Settings → See all settings → Labels → Create new label. Give each a color (red for "Exec decides").', "Outlook: right-click the Inbox → Create new folder, or use Categories with colors.", `Archive is Gmail's Archive button (or an "Archive" folder in Outlook): nothing gets deleted without the executive's OK.`, 'Each sweep, every email gets a label and leaves the Inbox. "Exec decides" is the only list the executive needs to look at.']));
      } else if (which === "filters") {
        body.appendChild(h("p", { className: "small", text: "Filters do the sorting for routine emails. In Gmail, paste the search into the search bar, press the filter icon → Create filter, then pick the action. Replace the [brackets]." }));
        FILTERS.forEach(function(f) {
          body.appendChild(h("div", { className: "tk-ea-filter" }, [h("strong", { className: "small", text: f[0] }), copyRow(f[2], f[1])]));
        });
        body.appendChild(h("p", { className: "small muted", text: 'Outlook: Settings → Mail → Rules → Add new rule, with the same senders or words as conditions and "Move to" or "Categorize" as the action. Test every filter on a few emails before trusting it.' }));
      } else {
        body.appendChild(h("h4", { className: "tk-ea-h4", text: "A simple daily routine" }));
        body.appendChild(steps(["Morning sweep: label everything new, handle the quick ones, and send the daily brief with what needs a decision.", "Midday sweep: new emails, replies you were waiting for, and the follow-up list.", "End of day: Inbox empty (or only today's newest), a short recap to the executive, tomorrow's priorities.", 'Use the list below as your triage log: anything you mark "Executive decides" goes straight into the Daily brief.']));
        body.appendChild(h("h4", { className: "tk-ea-h4", text: "Rules to agree with the executive first" }));
        body.appendChild(steps(["Which emails you can answer alone, and which need their approval (write it in the Executive profile → Authority).", 'How you sign when writing for them, for example "[Your name], on behalf of [Executive]".', "Never delete emails, and never open banking, medical or personal emails unless they ask you to.", "How to reach them for something urgent (see Executive profile → Communication)."]));
      }
    }
    draw();
    box.appendChild(h("summary", {}, [h("strong", { text: T("Professional inbox setup") }), h("span", { className: "small muted", text: " · " + T("how working EAs get access, label and filter an executive's email") })]));
    box.appendChild(body);
    return box;
  }
  var AI_NOTE = "The text goes to our AI provider only to make this answer and isn't saved. Remove passwords and card or bank numbers first. Always check the result.";
  function aiCall(task, text, extra) {
    var z = state.exec.zone, now = Date.now(), ex = state.exec;
    return TK.api("/api/toolkit/ea-ai", { method: "POST", body: Object.assign({ task, text, today: isoIn(now, z), weekday: inZone(now, z, { weekday: "long" }), zone: z, myName: doc.myName || TK.me().user.full_name || "", exec: { name: ex.name || "", title: ex.title || "", company: ex.company || "", tone: ex.tone || "", approve: ex.approve || "", vips: ex.vips || "", voice: ex.voice || "" } }, extra || {}) });
  }
  function aiBox(o) {
    var ta = h("textarea", { rows: o.rows || 6, placeholder: T(o.placeholder), "aria-label": T(o.placeholder) });
    var out = h("div", { className: "tk-ai-out", "aria-live": "polite" }), extraRow = o.extra ? o.extra() : null;
    var go = TK.btn(o.button, function() {
      var text = ta.value.trim();
      if (text.length < 20) {
        TK.toast("Paste a little more text first.", "error");
        ta.focus();
        return;
      }
      go.disabled = true;
      var label = go.textContent;
      go.textContent = T("Working…");
      TK.clear(out).appendChild(h("p", { className: "small muted", text: T("Reading it…") }));
      aiCall(o.task, text, o.body ? o.body() : null).then(function(r) {
        TK.clear(out);
        o.onResult(r, out, ta);
      }, function(err) {
        TK.clear(out).appendChild(h("p", { className: "tk-late-text small", text: T(err.message) }));
      }).then(function() {
        go.disabled = false;
        go.textContent = label;
      });
    }, "btn btn-primary btn-sm");
    return h("div", { className: "tk-ai" }, [h("div", { className: "tk-ai-head" }, [h("span", { className: "tk-ai-spark", "aria-hidden": "true", text: "✦" }), h("strong", { text: T(o.title) })]), o.intro ? h("p", { className: "small muted", style: "margin:2px 0 6px", text: T(o.intro) }) : null, ta, h("div", { className: "tk-add-row", style: "margin:6px 0" }, [go, extraRow, TK.btn("Clear", function() {
      ta.value = "";
      TK.clear(out);
    }, "btn-link")]), h("p", { className: "small muted", style: "margin:0", text: T(AI_NOTE) }), out]);
  }
  function aiEmailCard() {
    var replyLang = state.briefLang || "en";
    return aiBox({ task: "email", title: "AI email helper", button: "Read this email", placeholder: "Paste the email here: who it's from, the subject and the message.", intro: "Get the bucket, a short summary, what's being asked, and a draft reply in the executive's tone.", extra: function() {
      return TK.cell(replyLang, function(v) {
        replyLang = v;
      }, { label: "Reply language", options: [["en", T("Reply in English")], ["es", T("Reply in Spanish")]] });
    }, body: function() {
      return { lang: replyLang };
    }, onResult: function(r, out) {
      var cat = CATS.filter(function(c) {
        return c[0] === r.bucket;
      })[0];
      out.appendChild(h("div", { className: "tk-ai-result" }, [cat ? h("p", {}, [h("span", { className: "tk-ea-sug", text: "✦ " + T(cat[1]) }), r.reason ? h("span", { className: "small muted", style: "margin-left:6px", text: r.reason }) : null]) : null, r.summary && r.summary.length ? h("ul", { className: "small tk-ea-ol" }, r.summary.map(function(x) {
        return h("li", { "data-no-translate": "", text: x });
      })) : null, r.asks && r.asks.length ? h("div", { className: "small" }, [h("strong", { text: T("Being asked") + ": " })].concat(r.asks.map(function(a, i) {
        return h("span", { "data-no-translate": "", text: (i ? " · " : "") + a.what + (a.due ? " (" + TK.fmtDay(a.due) + ")" : "") });
      }))) : null]));
      if (r.reply) {
        var rs = h("input", { type: "text", "aria-label": T("Reply subject") });
        rs.value = r.replySubject || "";
        var rt = h("textarea", { rows: 8, "aria-label": T("Draft reply") });
        rt.value = r.reply;
        out.appendChild(h("div", { className: "tk-ai-reply" }, [h("span", { className: "tk-label", text: "Draft reply (edit before sending)" }), rs, rt, h("div", { className: "tk-add-row" }, [TK.btn("Copy reply", function() {
          TK.copyText((rs.value ? "Subject: " + rs.value + "\n\n" : "") + rt.value);
        }, "btn btn-primary btn-sm")]), sendRow(function() {
          return (rs.value ? "Subject: " + rs.value + "\n\n" : "") + rt.value;
        }, { noCopy: true })]));
      } else out.appendChild(h("p", { className: "small muted", text: T("No reply needed.") }));
      out.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Add to triage log", function(e) {
        state.inbox.push({ id: TK.uid(), from: r.from || "", subject: r.subject || "", cat: r.bucket || "", note: r.asks && r.asks[0] ? r.asks[0].what + (r.asks[0].due ? " · " + r.asks[0].due : "") : "" });
        persist();
        e.target.disabled = true;
        TK.toast("Added to the triage log.", "ok");
        setTimeout(function() {
          TK.go("#ea/inbox");
        }, 400);
      }), r.asks && r.asks.length ? TK.btn("Add to Follow-ups", function(e) {
        r.asks.forEach(function(a) {
          state.follow.push({ id: TK.uid(), what: a.what, who: r.from || "", owner: r.bucket === "act" ? "exec" : "mine", due: a.due || "", status: "Open" });
        });
        persist();
        e.target.disabled = true;
        TK.toast(r.asks.length + " " + T("added to Follow-ups."), "ok");
      }) : null]));
    } });
  }
  function aiTravelCard(t) {
    return aiBox({ task: "travel", title: "Fill the itinerary from a confirmation", button: "Read confirmation", rows: 5, placeholder: "Paste a flight, hotel, car or train confirmation email.", intro: "Flights, hotels and cars become itinerary items you can check and add.", onResult: function(r, out, ta) {
      if (!r.items || !r.items.length) {
        out.appendChild(h("p", { className: "small muted", text: T("No bookings found in that text.") }));
        return;
      }
      var picks = r.items.map(function() {
        return true;
      });
      var rows = r.items.map(function(x, i) {
        var cb = h("input", { type: "checkbox", checked: true, "aria-label": T("Add") });
        cb.addEventListener("change", function() {
          picks[i] = cb.checked;
        });
        return h("label", { className: "tk-check", style: "align-items:flex-start" }, [cb, h("span", { "data-no-translate": "" }, [h("strong", { text: [x.date ? TK.fmtDay(x.date) : "", x.time, T(x.type)].filter(Boolean).join(" · ") }), h("div", { text: x.what }), x.conf || x.notes ? h("div", { className: "small muted", text: [x.conf ? "conf. " + x.conf : "", x.notes].filter(Boolean).join(" · ") }) : null])]);
      });
      out.appendChild(h("div", { className: "tk-ai-result" }, rows));
      out.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Add to the itinerary", function() {
        var n = 0;
        r.items.forEach(function(x, i) {
          if (!picks[i]) return;
          t.segs.push({ id: TK.uid(), date: x.date || t.start || "", time: x.time || "", type: x.type, what: x.what, conf: x.conf, notes: x.notes });
          n++;
        });
        if (r.trip) {
          if (!t.dest && r.trip.dest) t.dest = r.trip.dest;
          if (!t.start && r.trip.start) t.start = r.trip.start;
          if (!t.end && r.trip.end) t.end = r.trip.end;
          if (!t.name && r.trip.dest) t.name = r.trip.dest;
        }
        persist();
        ta.value = "";
        TK.toast(n + " " + T(n === 1 ? "item added." : "items added."), "ok");
        TK.go(location.hash);
      }, "btn btn-primary btn-sm")]));
    } });
  }
  function aiNotesCard(m) {
    return aiBox({ task: "notes", title: "Turn notes into minutes", button: "Pull out decisions and action items", rows: 5, placeholder: "Paste your meeting notes (English or Spanish).", intro: "Get a short summary, the decisions, and the action items with owners and dates.", onResult: function(r, out) {
      out.appendChild(h("div", { className: "tk-ai-result", "data-no-translate": "" }, [r.summary ? h("p", { className: "small", text: r.summary }) : null, r.decisions.length ? h("div", {}, [h("strong", { className: "small", text: T("Decisions") }), h("ul", { className: "small tk-ea-ol" }, r.decisions.map(function(x) {
        return h("li", { text: x });
      }))]) : null, r.actions.length ? h("div", {}, [h("strong", { className: "small", text: T("Action items") }), h("ul", { className: "small tk-ea-ol" }, r.actions.map(function(a) {
        return h("li", { text: [a.task, a.owner, a.due].filter(Boolean).join(" — ") });
      }))]) : null, r.questions.length ? h("div", {}, [h("strong", { className: "small", text: T("Open questions") }), h("ul", { className: "small tk-ea-ol" }, r.questions.map(function(x) {
        return h("li", { text: x });
      }))]) : null]));
      out.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Add to this meeting", function() {
        function add(field, items) {
          if (!items.length) return;
          m[field] = (m[field] ? String(m[field]).replace(/\s+$/, "") + "\n" : "") + items.join("\n");
        }
        add("decisions", r.decisions);
        add("actions", r.actions.map(function(a) {
          return [a.task, a.owner, a.due].filter(Boolean).join(" — ");
        }));
        if (r.summary) m.notes = (m.notes ? String(m.notes).replace(/\s+$/, "") + "\n\n" : "") + r.summary;
        persist();
        TK.toast("Added to the meeting. Check it, then send the action items to Follow-ups.", "ok");
        TK.go(location.hash);
      }, "btn btn-primary btn-sm")]));
    } });
  }
  var DAILY = [["Morning (first hour)", ["Read the morning brief at the top of Today: every client's decisions, meetings and what's at risk (10 minutes)", 'Triage the inbox; put replies the executive must approve in "I draft a reply for approval"', "Drafts: draft all, edit, and send the approved ones", "Handle the judgment items: decisions, clashes, anything sensitive", "Send the daily brief", "Check travel for the next 7 days"]], ["During the day", ["Short inbox sweeps (5–10 minutes) and new drafts in small batches", "Update follow-ups and chase anything at risk", "Prepare documents and notes for tomorrow's meetings"]], ["End of day", ["Inbox sorted: nothing urgent left unseen", "Send a short recap: done, pending, needs a decision", "Write tomorrow's top 3 priorities"]]];
  var WEEKLY = ["Walk through next week's calendar with the executive", "Clean up the follow-up list", "Collect receipts and update the expense report", "Add anything new you learned to the executive profile", "Check upcoming birthdays, renewals and deadlines"];
  function weekKey() {
    var d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return d.toISOString().slice(0, 10);
  }
  function checklist(key, period, items, holder) {
    holder = holder || state.checks;
    var c = holder[key];
    if (!c || c.period !== period) c = holder[key] = { period, done: {} };
    return h("div", {}, items.map(function(txt) {
      var input = h("input", { type: "checkbox", checked: !!c.done[txt] });
      var row = h("label", { className: "tk-check" + (c.done[txt] ? " is-done" : "") }, [input, h("span", { text: txt })]);
      input.addEventListener("change", function() {
        c.done[txt] = input.checked;
        row.classList.toggle("is-done", input.checked);
        persist();
      });
      return row;
    }));
  }
  function layersFor(ws, dates) {
    var z = ws.exec.zone, byDate = {}, out = { meetings: [], trips: [], follow: [] };
    Object.keys(dates).forEach(function(k) {
      byDate[dates[k]] = k;
    });
    function pad(n) {
      return String(n).padStart(2, "0");
    }
    function hm2(ms) {
      var m = Math.round(hourIn(ms, z) * 60);
      return pad(Math.floor(m / 60) % 24) + ":" + pad(m % 60);
    }
    function endOf(s, e) {
      return isoIn(e, z) === isoIn(s, z) ? hm2(e) : "23:59";
    }
    (ws.meetings || []).forEach(function(m) {
      var t = meetingTimes(m);
      if (!t) return;
      var k = byDate[isoIn(t.s, z)];
      if (k) out.meetings.push({ id: m.id, day: k, start: hm2(t.s), end: endOf(t.s, t.e), title: m.title });
    });
    extEvents(ws).forEach(function(e) {
      if (e.allDay || !e.busy) return;
      var k = byDate[isoIn(e.start, z)];
      if (k) out.meetings.push({ id: "", day: k, start: hm2(e.start), end: endOf(e.start, e.end), title: e.title });
    });
    (ws.trips || []).forEach(function(t) {
      if (!t.start) return;
      var end = t.end || t.start, days = [];
      Object.keys(dates).forEach(function(k) {
        if (dates[k] >= t.start && dates[k] <= end) days.push(k);
      });
      if (days.length) out.trips.push({ days, title: t.name || t.dest || T("Trip") });
    });
    (ws.follow || []).forEach(function(f) {
      if (f.status === "Done" || !f.due) return;
      var k = byDate[f.due];
      if (k) out.follow.push({ day: k, what: f.what });
    });
    return out;
  }
  var DAYS = [["mon", "Mon", "Monday", "Lun", "Lunes"], ["tue", "Tue", "Tuesday", "Mar", "Martes"], ["wed", "Wed", "Wednesday", "Mié", "Miércoles"], ["thu", "Thu", "Thursday", "Jue", "Jueves"], ["fri", "Fri", "Friday", "Vie", "Viernes"], ["sat", "Sat", "Saturday", "Sáb", "Sábado"], ["sun", "Sun", "Sunday", "Dom", "Domingo"]];
  function isEs() {
    return !!(window.PVLang && PVLang.lang === "es");
  }
  function dayLabel(d, long) {
    return isEs() ? long ? d[4] : d[3] : long ? d[2] : d[1];
  }
  function weekdayKey(utcMs, zone) {
    var w = "mon";
    try {
      w = new Date(utcMs).toLocaleDateString("en-US", { timeZone: zone, weekday: "short" }).toLowerCase().slice(0, 3);
    } catch (e) {
      w = DAYS[(new Date(utcMs).getDay() + 6) % 7][0];
    }
    return w;
  }
  function byTime(a, b) {
    return String(a.time || "99:99").localeCompare(String(b.time || "99:99")) || String(a.text).localeCompare(String(b.text));
  }
  var ROUTINE_TPL = { standard: { name: ["Standard EA week", "Semana estándar de asistente ejecutivo"], days: { mon: [["08:30", "Review the week ahead: calendar, deadlines, travel", "Revisar la semana: calendario, fechas límite, viajes"], ["09:00", "Inbox triage sweep", "Revisión y clasificación del correo"], ["10:00", "Send the week's priorities to the executive", "Enviar las prioridades de la semana al ejecutivo"], ["15:00", "Follow-up check: chase open items", "Revisar pendientes y dar seguimiento"]], tue: [["08:30", "Inbox triage sweep", "Revisión y clasificación del correo"], ["09:30", "Prepare materials for this week's meetings", "Preparar materiales para las reuniones de la semana"], ["14:00", "Expense receipts and reports", "Recibos y reportes de gastos"]], wed: [["08:30", "Inbox triage sweep", "Revisión y clasificación del correo"], ["11:00", "Check travel and bookings for the next two weeks", "Revisar viajes y reservas de las próximas dos semanas"], ["15:00", "Contacts and relationship follow-ups", "Contactos y seguimiento de relaciones"]], thu: [["08:30", "Inbox triage sweep", "Revisión y clasificación del correo"], ["10:00", "Prepare the Friday review: decisions made and open items", "Preparar la revisión del viernes: decisiones y pendientes"], ["14:00", "Confirm next week's meetings and agendas", "Confirmar reuniones y agendas de la próxima semana"]], fri: [["08:30", "Inbox triage sweep", "Revisión y clasificación del correo"], ["10:00", "Weekly report to the executive", "Reporte semanal al ejecutivo"], ["14:00", "Tidy up: file, archive, update follow-ups", "Ordenar: archivar y actualizar seguimientos"], ["16:00", "Plan next week's priorities", "Planear las prioridades de la próxima semana"]], sat: [], sun: [["18:00", "Look over Monday's calendar (15 minutes)", "Revisar el calendario del lunes (15 minutos)"]] } }, light: { name: ["Light week (30 minutes a day)", "Semana ligera (30 minutos al día)"], days: { mon: [["09:00", "Plan the week and sort the inbox", "Planear la semana y clasificar el correo"]], tue: [["09:00", "Inbox triage and follow-ups", "Clasificar el correo y dar seguimiento"]], wed: [["09:00", "Inbox triage and calendar check", "Clasificar el correo y revisar el calendario"]], thu: [["09:00", "Inbox triage and prepare Friday's report", "Clasificar el correo y preparar el reporte del viernes"]], fri: [["09:00", "Send the weekly report and tidy up", "Enviar el reporte semanal y ordenar"]], sat: [], sun: [] } } };
  function weekText() {
    var es = state.briefLang === "es", sc = state.sched || { blocks: [] }, out = [(es ? "Horario semanal" : "Weekly schedule") + (state.exec.name ? " · " + state.exec.name : "") + " (" + zoneName(state.exec.zone) + ")"];
    DAYS.forEach(function(d) {
      var items = sc.blocks.filter(function(x) {
        return x.day === d[0];
      }).sort(function(a, c) {
        return String(a.start).localeCompare(String(c.start));
      });
      if (!items.length && (d[0] === "sat" || d[0] === "sun")) return;
      out.push("", (es ? d[4] : d[2]) + ":");
      if (!items.length) out.push("- —");
      items.forEach(function(it) {
        out.push("- " + it.start + "–" + it.end + " " + it.title + (it.kind === "event" ? " (" + (es ? "evento" : "event") + ")" : ""));
      });
    });
    return out.join("\n");
  }
  var BRIEF = { en: { title: "Daily brief", hi: "Good morning", meet: "Today's meetings", none: "No meetings today.", dec: "Needs your decision", pri: "Top priorities", fol: "Follow-ups due", trav: "Travel coming up", touch: "People to get back to", ops: "Routine tasks due", rout: "Routine for today", notes: "Notes", your: "your time", by: "due", over: "overdue", from: "from", watch: "Watch", overlap: "overlaps with", hours: "outside your hours", loc: "en-US" }, es: { title: "Resumen del día", hi: "Buenos días", meet: "Reuniones de hoy", none: "No hay reuniones hoy.", dec: "Necesita tu decisión", pri: "Prioridades", fol: "Pendientes que vencen", trav: "Próximos viajes", touch: "Personas a contactar", ops: "Tareas de rutina que vencen", rout: "Rutina de hoy", notes: "Notas", your: "tu hora", by: "vence", over: "vencido", from: "de", watch: "Ojo", overlap: "se cruza con", hours: "fuera de tu horario", loc: "es" } };
  function briefText(L) {
    var b = BRIEF[L], ex = state.exec, z = ex.zone, now = Date.now(), todayEx = isoIn(now, z), out = [];
    var dateTxt = new Date(now).toLocaleDateString(b.loc, { timeZone: z, weekday: "long", month: "long", day: "numeric" });
    out.push(b.title + " · " + dateTxt);
    out.push(b.hi + (ex.name ? ", " + ex.name.split(" ")[0] : "") + ".");
    var todays = state.meetings.map(function(m) {
      return [m, meetingTimes(m)];
    }).filter(function(x) {
      return x[1] && isoIn(x[1].s, z) === todayEx;
    }).concat(extEvents(state).filter(function(e) {
      return !e.allDay && e.busy && isoIn(e.start, z) === todayEx;
    }).map(function(e) {
      return [{ title: e.title, where: e.where, ext: true }, { s: e.start, e: e.end }];
    })).sort(function(a, c) {
      return a[1].s - c[1].s;
    });
    out.push("", b.meet + ":");
    if (!todays.length) out.push("- " + b.none);
    todays.forEach(function(x) {
      var m = x[0], t = x[1];
      var line = "- " + new Date(t.s).toLocaleTimeString(b.loc, { timeZone: z, hour: "numeric", minute: "2-digit" }) + "–" + new Date(t.e).toLocaleTimeString(b.loc, { timeZone: z, hour: "numeric", minute: "2-digit" }) + " " + (m.title || "—");
      if (m.who) line += " (" + m.who + ")";
      if (m.where) line += " · " + m.where;
      if (m.link) line += " · " + m.link;
      out.push(line);
      if (!m.ext) conflicts(m).forEach(function(c) {
        if (c[0] === "over") out.push("  " + b.watch + ": " + b.overlap + " " + (c[1].title || "—"));
        if (c[0] === "hours") out.push("  " + b.watch + ": " + b.hours);
      });
    });
    var rt = (state.sched ? state.sched.blocks : []).filter(function(x) {
      return x.day === weekdayKey(now, z);
    }).sort(function(a, c) {
      return String(a.start).localeCompare(String(c.start));
    });
    if (rt.length) {
      out.push("", b.rout + ":");
      rt.forEach(function(it) {
        out.push("- " + it.start + "–" + it.end + " " + it.title);
      });
    }
    var dec = state.inbox.filter(function(m) {
      return m.cat === "act" && !m.done;
    });
    if (dec.length) {
      out.push("", b.dec + ":");
      dec.forEach(function(m) {
        out.push("- " + (m.subject || "—") + (m.from ? " (" + b.from + " " + m.from + ")" : "") + (m.note ? ": " + m.note : ""));
      });
    }
    var pri = state.priorities.filter(function(p) {
      return !p.done && (p.level === "A" || p.level === "B");
    }).sort(function(a, c) {
      return a.level.localeCompare(c.level);
    });
    if (pri.length) {
      out.push("", b.pri + ":");
      pri.forEach(function(p) {
        out.push("- [" + p.level + "] " + p.text);
      });
    }
    var fol = state.follow.filter(function(f) {
      return f.status !== "Done" && f.due && TK.daysFrom(f.due) <= 0;
    });
    if (fol.length) {
      out.push("", b.fol + ":");
      fol.forEach(function(f) {
        out.push("- " + f.what + (f.who ? " (" + f.who + ")" : "") + " · " + (TK.daysFrom(f.due) < 0 ? b.over : b.by + " " + f.due));
      });
    }
    var trips = state.trips.filter(function(t) {
      var n = TK.daysFrom(t.start);
      return n !== null && n >= 0 && n <= 7;
    });
    if (trips.length) {
      out.push("", b.trav + ":");
      trips.forEach(function(t) {
        out.push("- " + (t.name || t.dest || "—") + " · " + t.start + (t.end ? " → " + t.end : ""));
      });
    }
    var touch = (state.contacts || []).filter(function(c) {
      return c.next && TK.daysFrom(c.next) <= 0;
    });
    if (touch.length) {
      out.push("", b.touch + ":");
      touch.forEach(function(c) {
        out.push("- " + [c.name, c.company].filter(Boolean).join(", ") + (c.notes ? ": " + String(c.notes).split("\n")[0].slice(0, 80) : ""));
      });
    }
    var ops = (state.ops || []).filter(function(o) {
      return o.next && TK.daysFrom(o.next) <= 0;
    });
    if (ops.length) {
      out.push("", b.ops + ":");
      ops.forEach(function(o) {
        out.push("- " + o.what + " · " + (TK.daysFrom(o.next) < 0 ? b.over : b.by + " " + o.next));
      });
    }
    if ((state.briefNotes || "").trim()) {
      out.push("", b.notes + ":", state.briefNotes.trim());
    }
    return out.join("\n");
  }
  var CATS = [["act", "Executive decides"], ["do", "I handle it"], ["draft", "I draft a reply for approval"], ["delegate", "Forward to the right person"], ["fyi", "FYI / file it"], ["archive", "Archive"]];
  function catName(k) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === k) return T(CATS[i][1]);
    return T("Not sorted");
  }
  var PRACTICE = [["Board chair (Northgate Foods)", "Board meeting moved to Thursday 3 pm ET. Can you attend?", "act", "Only the executive can commit to a board date. Check the calendar first and add your recommendation."], ["Bright Office Cleaning", "Invoice #4471 for October: $1,250", "delegate", "Invoices go to accounts payable. Forward it and note it in follow-ups."], ["Industry Weekly", "This week's top 10 leadership stories", "archive", "Newsletters don't need the executive. Archive, or save to a reading folder if they asked for one."], ["Client: Alvarez Logistics", "Can we get 30 minutes next week to review the proposal?", "do", "Scheduling is your job: offer 2–3 times that follow the executive's meeting preferences."], ["Legal (outside counsel)", "Lease renewal needs signature by Friday", "act", "A signature and a deadline: flag it at the top of the brief with the due date."], ["Operations team", "Weekly operations report attached", "fyi", "Good to know, no action. File it and mention anything unusual in the brief."], ["Recruiting firm", "Exclusive candidates for your team", "archive", "Unrequested sales pitch. Archive unless the executive is hiring."], ["Harbor Hotel", "Reservation confirmation: Nov 18–20", "fyi", "Save the confirmation to the trip itinerary. No reply needed."], ["Proveedor: Aceros del Norte (Monterrey)", "¿Nos confirman la fecha de entrega del pedido 2210?", "draft", "Reply in Spanish, but the delivery date is the executive's decision. Draft it and get approval."], ["Airline", "Your flight AA 1123 on Nov 18 has been cancelled", "do", "Rebook right away within the travel preferences, then tell the executive the new plan."]];
  var AP_RULES = [["bills", "Bills", "invoices and statements, plus the vendors you listed"], ["receipts", "Receipts", "receipts, order confirmations, itineraries"], ["newsletters", "Newsletters", "anything with an unsubscribe link"], ["notifications", "Notifications", "alerts from apps: Slack, Asana, DocuSign, Zoom, Calendly…"], ["calendar", "Calendar replies", "Accepted, Declined and Tentative replies to invitations"], ["social", "Social", "LinkedIn, Facebook, Instagram, X"]];
  var AP_NAMES = { en: { team: "Team", clients: "Clients", bills: "Bills", receipts: "Receipts", newsletters: "Newsletters", notifications: "Notifications", calendar: "Calendar", social: "Social", waiting: "Waiting on reply", fyi: "FYI" }, es: { team: "Equipo", clients: "Clientes", bills: "Facturas", receipts: "Recibos", newsletters: "Boletines", notifications: "Notificaciones", calendar: "Calendario", social: "Redes sociales", waiting: "Esperando respuesta", fyi: "Para tu información" } };
  function apTokens(s) {
    return String(s || "").split(/[\s,;]+/).map(function(x) {
      return x.trim().toLowerCase().replace(/^mailto:/, "").replace(/^@/, "").replace(/[^a-z0-9@._+\-]/g, "");
    }).filter(function(x) {
      return x && /[a-z0-9]\.[a-z]{2,}$/.test(x);
    }).filter(function(x, i, a) {
      return a.indexOf(x) === i;
    }).slice(0, 60);
  }
  function apBuild(ap) {
    var N = AP_NAMES[ap.lang === "es" ? "es" : "en"], pre = String(ap.prefix || "Autopilot").replace(/[\/"<>&]/g, "").trim() || "Autopilot";
    var L = function(k) {
      return pre + "/" + N[k];
    };
    var vips = apTokens(ap.vips), team = apTokens(ap.team), clients = apTokens(ap.clients), vendors = apTokens(ap.vendors);
    var or = function(list) {
      return list.join(" OR ");
    };
    var keep = vips.concat(team, clients);
    var notMine = keep.length ? "from:(" + or(keep) + ")" : "";
    var out = [];
    var sk = function(k) {
      return ap.rules[k] !== false;
    };
    if (vips.length) out.push({ id: "vip", label: "⭐ VIP", from: or(vips), star: true, important: true, neverSpam: true, inbox: true, when: "is from " + vips.join(", "), then: T("label it, star it, mark it important"), ol: { cond: "From / sender address includes: " + vips.join("; "), act: 'Mark as important (High) and Flag it. Keep it in the Inbox. Tick "Stop processing more rules".' } });
    if (team.length) out.push({ id: "team", label: L("team"), from: or(team), inbox: true, when: "is from " + team.join(", "), then: T("label it"), ol: { cond: "Sender address includes: " + team.join("; "), act: 'Categorize as "' + N.team + '". Keep it in the Inbox.' } });
    if (clients.length) out.push({ id: "clients", label: L("clients"), from: or(clients), important: true, inbox: true, when: "is from " + clients.join(", "), then: T("label it, mark it important"), ol: { cond: "Sender address includes: " + clients.join("; "), act: 'Categorize as "' + N.clients + '" and mark importance High. Keep it in the Inbox.' } });
    var billSubj = 'subject:(invoice OR "payment due" OR statement OR "amount due" OR factura OR "estado de cuenta")';
    if (sk("bills")) out.push({ id: "bills", label: L("bills"), has: vendors.length ? "{" + billSubj + " from:(" + or(vendors) + ")}" : billSubj, not: notMine, archive: true, when: "has invoice, statement or payment due in the subject" + (vendors.length ? ", or is from " + vendors.join(", ") : ""), then: T("label it and skip the inbox"), ol: { cond: "Subject includes: invoice; payment due; statement; amount due; factura" + (vendors.length ? " — OR a second rule: sender address includes " + vendors.join("; ") : ""), act: "Move to folder " + pre + " / " + N.bills + "." } });
    if (sk("receipts")) out.push({ id: "receipts", label: L("receipts"), has: 'subject:(receipt OR "order confirmation" OR "your order" OR itinerary OR "booking confirmation" OR recibo OR "confirmación")', not: notMine, archive: true, when: "has receipt, order confirmation or itinerary in the subject", then: T("label it and skip the inbox"), ol: { cond: "Subject includes: receipt; order confirmation; your order; itinerary; booking confirmation; recibo", act: "Move to folder " + pre + " / " + N.receipts + "." } });
    if (sk("newsletters")) out.push({ id: "newsletters", label: L("newsletters"), has: 'unsubscribe OR "darse de baja" OR "cancelar suscripción"', not: notMine, archive: true, when: "has an unsubscribe link", then: T("label it and skip the inbox"), ol: { cond: "Message body includes: unsubscribe; darse de baja" + (keep.length ? ". Except if sender address includes: " + keep.join("; ") : ""), act: "Move to folder " + pre + " / " + N.newsletters + "." } });
    var apps = "noreply OR no-reply OR donotreply OR notifications OR slack.com OR asana.com OR trello.com OR atlassian.net OR github.com OR docusign.net OR calendly.com OR zoom.us OR hubspot.com OR dropbox.com OR notion.so OR monday.com OR clickup.com";
    if (sk("notifications")) out.push({ id: "notifications", label: L("notifications"), from: apps, not: vips.length ? "from:(" + or(vips) + ")" : "", archive: true, when: "is from an app or a no-reply address", then: T("label it and skip the inbox"), ol: { cond: "Sender address includes: noreply; no-reply; notifications; slack.com; asana.com; docusign.net; calendly.com; zoom.us; hubspot.com; dropbox.com", act: "Move to folder " + pre + " / " + N.notifications + "." } });
    if (sk("calendar")) out.push({ id: "calendar", label: L("calendar"), has: 'subject:("Accepted:" OR "Declined:" OR "Tentative:" OR "Aceptado:" OR "Rechazado:" OR "Provisional:")', archive: true, read: true, when: "is an Accepted, Declined or Tentative reply", then: T("label it, mark it read and skip the inbox"), ol: { cond: "Subject includes: Accepted:; Declined:; Tentative:; Aceptado:; Rechazado:", act: "Mark as read and move to folder " + pre + " / " + N.calendar + "." } });
    if (sk("social")) out.push({ id: "social", label: L("social"), from: "linkedin.com OR facebookmail.com OR instagram.com OR x.com OR twitter.com OR tiktok.com", archive: true, when: "is from LinkedIn, Facebook, Instagram, X or TikTok", then: T("label it and skip the inbox"), ol: { cond: "Sender address includes: linkedin.com; facebookmail.com; instagram.com; x.com; twitter.com", act: "Move to folder " + pre + " / " + N.social + "." } });
    return out;
  }
  function apXml(v) {
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&apos;").replace(/"/g, "&quot;");
  }
  function apGmailXml(rules) {
    var at = (/* @__PURE__ */ new Date()).toISOString().replace(/\.\d+Z$/, "Z");
    var base = Date.now() * 100;
    var x = "<?xml version='1.0' encoding='UTF-8'?>\n<feed xmlns='http://www.w3.org/2005/Atom' xmlns:apps='http://schemas.google.com/apps/2006'>\n<title>Mail Filters</title>\n<id>tag:mail.google.com,2008:filters:" + rules.map(function(r, i) {
      return base + i;
    }).join(",") + "</id>\n<updated>" + at + "</updated>\n";
    rules.forEach(function(r, i) {
      var p = function(name, value) {
        return "<apps:property name='" + name + "' value='" + apXml(value) + "'/>\n";
      };
      x += "<entry>\n<category term='filter'></category>\n<title>Mail Filter</title>\n<id>tag:mail.google.com,2008:filter:" + (base + i) + "</id>\n<updated>" + at + "</updated>\n<content></content>\n";
      if (r.from) x += p("from", r.from);
      if (r.has) x += p("hasTheWord", r.has);
      if (r.not) x += p("doesNotHaveTheWord", r.not);
      x += p("label", r.label);
      if (r.archive) x += p("shouldArchive", "true");
      if (r.read) x += p("shouldMarkAsRead", "true");
      if (r.star) x += p("shouldStar", "true");
      if (r.important) x += p("shouldAlwaysMarkAsImportant", "true");
      if (r.neverSpam) x += p("shouldNeverSpam", "true");
      x += p("sizeOperator", "s_sl") + p("sizeUnit", "s_smb") + "</entry>\n";
    });
    return x + "</feed>\n";
  }
  function apOutlookSteps(ap, rules) {
    return rules.map(function(r, i) {
      return i + 1 + ". " + r.label.replace(/\//g, " / ") + "\n   When: " + r.ol.cond + "\n   Do: " + r.ol.act;
    }).join("\n\n");
  }
  function apScript(ap) {
    var N = AP_NAMES[ap.lang === "es" ? "es" : "en"], pre = String(ap.prefix || "Autopilot").replace(/[\/"'<>&]/g, "").trim() || "Autopilot", sm = ap.smart || {};
    var q = function(s) {
      return JSON.stringify(s);
    };
    return ["// Puente VA · Inbox Autopilot smart sorter" + (state.exec.name ? " for " + state.exec.name : "") + ".", "// Runs every 15 minutes in your own Google account. It only adds or removes labels and archives read FYI mail;", "// it never deletes, sends or shares email. Remove it any time: Triggers (clock icon) → delete the trigger.", "var CONFIG = { waiting: " + (sm.waiting !== false) + ", ccFyi: " + (sm.ccfyi !== false) + ", archiveReadFyi: " + (sm.archive !== false) + " };", "var LABEL_WAITING = " + q(pre + "/" + N.waiting) + ", LABEL_FYI = " + q(pre + "/" + N.fyi) + ";", "", "function setup() {", "  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });", '  ScriptApp.newTrigger("run").timeBased().everyMinutes(15).create();', "  run();", "}", "function label_(name) {", "  var l = GmailApp.getUserLabelByName(name);", "  if (l) return l;", '  var i = name.lastIndexOf("/");', "  if (i > 0) label_(name.slice(0, i));   // make the parent label first", "  return GmailApp.createLabel(name);", "}", "function run() {", "  var me = Session.getActiveUser().getEmail().toLowerCase();", "  if (CONFIG.waiting) {", "    // Threads you answered in the last 14 days: labelled while the last message is yours, unlabelled when they reply.", "    var waiting = label_(LABEL_WAITING);", '    GmailApp.search("in:sent newer_than:14d", 0, 100).forEach(function (t) {', "      var m = t.getMessages(), last = m[m.length - 1];", "      if (last.getFrom().toLowerCase().indexOf(me) !== -1) t.addLabel(waiting); else t.removeLabel(waiting);", "    });", "  }", "  if (CONFIG.ccFyi) {", "    var fyi = label_(LABEL_FYI);", '    GmailApp.search("in:inbox -to:me cc:me newer_than:2d", 0, 100).forEach(function (t) { t.addLabel(fyi); });', "  }", "  if (CONFIG.archiveReadFyi) {", "    var dayAgo = new Date(Date.now() - 86400000);", "    label_(LABEL_FYI).getThreads(0, 100).forEach(function (t) {", "      if (t.isInInbox() && !t.isUnread() && t.getLastMessageDate() < dayAgo) t.moveToArchive();", "    });", "  }", "}", ""].join("\n");
  }
  var TEMPLATES = [{ id: "access", name: "Ask the executive for inbox and calendar access", en: `Subject: Setting up access to your email and calendar

Hi [Executive First Name],

To manage your inbox and calendar well, I'd like to work directly in your accounts instead of having emails forwarded. Here's the safest way to set it up:

1. Gmail: Settings → See all settings → Accounts → "Grant access to your account" → add [My Email]. (Outlook: Settings → Accounts → Delegation → add me with Editor access to Inbox and Calendar.)
2. Calendar: share your calendar with [My Email] with "Make changes to events".
3. If delegation isn't possible, please share the login through a password manager (for example 1Password or Bitwarden), never by email or chat, and keep 2-step verification on.

What I'll do: sort your inbox twice a day, send you a short daily brief with what needs your decision, and handle the routine replies we agree on. What I won't do: delete emails, or open banking, medical or personal emails unless you ask me to.

You can remove my access at any time. Shall we set it up on a quick call?

Thank you,
[My Name]`, es: "Asunto: Configurar el acceso a tu correo y calendario\n\nHola, [Executive First Name]:\n\nPara manejar bien tu correo y tu calendario, me gustaría trabajar directamente en tus cuentas en lugar de que me reenvíes los correos. Esta es la forma más segura de hacerlo:\n\n1. Gmail: Configuración → Ver toda la configuración → Cuentas → «Otorgar acceso a tu cuenta» → agrega [My Email]. (Outlook: Configuración → Cuentas → Delegación → agrégame con acceso de Editor a la Bandeja de entrada y al Calendario).\n2. Calendario: comparte tu calendario con [My Email] con el permiso «Hacer cambios en los eventos».\n3. Si no se puede delegar, comparte el acceso con un gestor de contraseñas (por ejemplo 1Password o Bitwarden), nunca por correo ni chat, y mantén activada la verificación en dos pasos.\n\nLo que haré: clasificar tu correo dos veces al día, enviarte un breve resumen diario con lo que necesita tu decisión y responder lo rutinario que acordemos. Lo que no haré: borrar correos ni abrir correos bancarios, médicos o personales, salvo que me lo pidas.\n\nPuedes quitarme el acceso cuando quieras. ¿Lo configuramos en una llamada corta?\n\nGracias,\n[My Name]" }, { id: "request", name: "Ask for a meeting", en: "Subject: Meeting request: [Topic]\n\nHi [Contact Name],\n\nI'm [My Name], assistant to [Executive Name]. [Executive First Name] would like to meet with you about [topic], for about [30] minutes.\n\nWould one of these times work for you?\n- [Day, date] at [time] [time zone]\n- [Day, date] at [time] [time zone]\n- [Day, date] at [time] [time zone]\n\nOnce you confirm, I'll send a calendar invite with the video link.\n\nThank you,\n[My Name]\nAssistant to [Executive Name], [Executive Title]", es: "Asunto: Solicitud de reunión: [Tema]\n\nHola, [Contact Name]:\n\nSoy [My Name], asistente de [Executive Name]. [Executive First Name] quisiera reunirse con usted para hablar sobre [tema], unos [30] minutos.\n\n¿Le funciona alguno de estos horarios?\n- [día, fecha] a las [hora] [zona horaria]\n- [día, fecha] a las [hora] [zona horaria]\n- [día, fecha] a las [hora] [zona horaria]\n\nEn cuanto me confirme, le envío la invitación con el enlace de la videollamada.\n\nGracias,\n[My Name]\nAsistente de [Executive Name], [Executive Title]" }, { id: "resched", name: "Reschedule a meeting", en: "Subject: New time for [Meeting]\n\nHi [Contact Name],\n\nI'm sorry, but [Executive First Name] needs to move our [Meeting] on [original date]. Could one of these times work instead?\n- [option 1]\n- [option 2]\n\nThank you for your flexibility. I'll update the invite as soon as you confirm.\n\nBest,\n[My Name]", es: "Asunto: Nuevo horario para [Reunión]\n\nHola, [Contact Name]:\n\nDisculpe, [Executive First Name] necesita mover nuestra [Reunión] del [fecha original]. ¿Le funcionaría alguno de estos horarios?\n- [opción 1]\n- [opción 2]\n\nGracias por su flexibilidad. Actualizo la invitación en cuanto me confirme.\n\nSaludos,\n[My Name]" }, { id: "decline", name: "Decline politely for the executive", en: "Subject: Re: [Invitation]\n\nHi [Contact Name],\n\nThank you for thinking of [Executive First Name]. Unfortunately [he/she/they] can't take this on right now because of existing commitments. [Optional: [Name] from our team may be able to help: [email].]\n\nWe appreciate the invitation and hope to connect in the future.\n\nKind regards,\n[My Name]", es: "Asunto: Re: [Invitación]\n\nHola, [Contact Name]:\n\nGracias por tener en cuenta a [Executive First Name]. Por compromisos ya adquiridos, por ahora no le es posible participar. [Opcional: [Nombre], de nuestro equipo, podría ayudarle: [correo].]\n\nAgradecemos mucho la invitación y esperamos coincidir más adelante.\n\nSaludos cordiales,\n[My Name]" }, { id: "confirm", name: "Confirm meeting details", en: "Subject: Confirmed: [Meeting] on [date]\n\nHi [Contact Name],\n\nConfirming [Meeting] with [Executive Name]:\n- Date: [day, date]\n- Time: [time] [time zone] ([time] [other time zone])\n- Where: [video link / address]\n- Who: [attendees]\n\nIf anything changes, just reply to this email.\n\nThank you,\n[My Name]", es: "Asunto: Confirmado: [Reunión] el [fecha]\n\nHola, [Contact Name]:\n\nLe confirmo la [Reunión] con [Executive Name]:\n- Fecha: [día, fecha]\n- Hora: [hora] [zona horaria] ([hora] [otra zona horaria])\n- Lugar: [enlace / dirección]\n- Participantes: [nombres]\n\nSi algo cambia, responda a este correo.\n\nGracias,\n[My Name]" }, { id: "chase", name: "Friendly follow-up (chase)", en: "Subject: Following up: [Topic]\n\nHi [Contact Name],\n\nJust following up on [what you're waiting for], which we hoped to have by [date]. Is there anything you need from us to move it forward?\n\nThanks so much,\n[My Name]\nAssistant to [Executive Name]", es: "Asunto: Seguimiento: [Tema]\n\nHola, [Contact Name]:\n\nLe escribo para dar seguimiento a [lo que esperamos], que esperábamos tener para el [fecha]. ¿Necesita algo de nuestra parte para avanzar?\n\nMuchas gracias,\n[My Name]\nAsistente de [Executive Name]" }, { id: "intro", name: "Introduce two people for the executive", en: "Subject: Introduction: [Person A] <> [Person B]\n\nHi [Person A] and [Person B],\n\n[Executive First Name] asked me to connect you. [Person A] is [one line about A]. [Person B] is [one line about B]. [Executive First Name] thinks you'd both benefit from talking about [topic].\n\nI'll let you take it from here.\n\nBest,\n[My Name] on behalf of [Executive Name]", es: "Asunto: Presentación: [Persona A] y [Persona B]\n\nHola, [Persona A] y [Persona B]:\n\n[Executive First Name] me pidió ponerlos en contacto. [Persona A] es [una línea sobre A]. [Persona B] es [una línea sobre B]. [Executive First Name] cree que a ambos les sería útil conversar sobre [tema].\n\nLos dejo continuar a ustedes.\n\nSaludos,\n[My Name], en nombre de [Executive Name]" }, { id: "trip", name: "Send the travel itinerary", en: "Subject: Your itinerary: [City], [dates]\n\nHi [Executive First Name],\n\nYour trip to [City] is booked. The full itinerary is attached and on your calendar. Highlights:\n- Out: [flight], [date] [time]\n- Hotel: [hotel], conf. [number]\n- Back: [flight], [date] [time]\n\nTime zone there: [zone] ([+/- hours] from home). Let me know if you'd like any changes.\n\n[My Name]", es: "Asunto: Tu itinerario: [Ciudad], [fechas]\n\nHola, [Executive First Name]:\n\nTu viaje a [Ciudad] está reservado. El itinerario completo va adjunto y ya está en tu calendario. Lo principal:\n- Ida: [vuelo], [fecha] [hora]\n- Hotel: [hotel], conf. [número]\n- Regreso: [vuelo], [fecha] [hora]\n\nZona horaria allá: [zona] ([+/- horas] respecto a casa). Avísame si quieres cambiar algo.\n\n[My Name]" }, { id: "ooo", name: "Out-of-office auto-reply", en: "Thank you for your email. I'm away from [start date] to [end date] with limited access to email.\n\nFor anything urgent, please contact my assistant, [My Name], at [My Email]. I'll reply when I'm back.\n\n[Executive Name]", es: "Gracias por su correo. Estaré fuera del [fecha de inicio] al [fecha de regreso], con acceso limitado al correo.\n\nPara asuntos urgentes, comuníquese con mi asistente, [My Name], en [My Email]. Responderé a mi regreso.\n\n[Executive Name]" }, { id: "thanks", name: "Thank-you after a meeting", en: "Subject: Thank you, and next steps\n\nHi [Contact Name],\n\nThank you for meeting with [Executive First Name] today. As agreed:\n- [Next step 1], by [date]\n- [Next step 2], by [date]\n\nI'll send a reminder before our next check-in on [date].\n\nBest,\n[My Name]", es: "Asunto: Gracias y próximos pasos\n\nHola, [Contact Name]:\n\nGracias por reunirse hoy con [Executive First Name]. Según lo acordado:\n- [Paso 1], para el [fecha]\n- [Paso 2], para el [fecha]\n\nLe enviaré un recordatorio antes de nuestra próxima revisión el [fecha].\n\nSaludos,\n[My Name]" }, { id: "agenda", name: "Meeting agenda (blank)", en: "[Meeting name]\n[Date] · [Time] [time zone] · [Location / link]\nAttendees: [names]\nPurpose: [one sentence: what we decide or finish]\n\n1. [Topic] — [owner] — [minutes]\n2. [Topic] — [owner] — [minutes]\n3. [Topic] — [owner] — [minutes]\n4. Next steps and owners — [5] min\n\nPlease read before: [documents]", es: "[Nombre de la reunión]\n[Fecha] · [Hora] [zona horaria] · [Lugar / enlace]\nParticipantes: [nombres]\nObjetivo: [una frase: qué decidimos o terminamos]\n\n1. [Tema] — [responsable] — [minutos]\n2. [Tema] — [responsable] — [minutos]\n3. [Tema] — [responsable] — [minutos]\n4. Próximos pasos y responsables — [5] min\n\nLeer antes: [documentos]" }, { id: "minutes", name: "Meeting minutes (blank)", en: "Minutes: [Meeting name]\n[Date] · Attendees: [names] · Notes by: [My Name]\n\nDecisions\n- [Decision]\n\nAction items\n- [Task] — [owner] — due [date]\n\nOpen questions\n- [Question] — [who will answer]\n\nNext meeting: [date and time]", es: "Minuta: [Nombre de la reunión]\n[Fecha] · Participantes: [nombres] · Notas: [My Name]\n\nDecisiones\n- [Decisión]\n\nTareas\n- [Tarea] — [responsable] — para el [fecha]\n\nPreguntas abiertas\n- [Pregunta] — [quién responde]\n\nPróxima reunión: [fecha y hora]" }];
  function fill(text) {
    var ex = state.exec, me = (doc.myName || TK.me().user.full_name || "").trim();
    var map = { "Executive Name": ex.name, "Executive First Name": (ex.name || "").split(" ")[0], "Executive Title": ex.title, "My Name": me, "My Email": TK.me().user.email };
    return String(text).replace(/\[([^\]]+)\]/g, function(m, k) {
      var v = (map[k] || "").trim();
      return v ? v : m;
    });
  }
  function splitSubject(text) {
    var m = String(text || "").match(/^\s*(?:Subject|Asunto):\s*(.+)\n+/i);
    return m ? { subject: m[1].trim(), body: String(text).slice(m[0].length) } : { subject: "", body: String(text || "") };
  }
  function sendRow(getText, opts) {
    opts = opts || {};
    function open(url) {
      window.open(url, "_blank", "noopener");
    }
    function pick(fn) {
      return function() {
        var t = getText();
        if (!String(t || "").trim()) {
          TK.toast(T("Nothing to send yet."), "error");
          return;
        }
        fn(splitSubject(t), t);
      };
    }
    var enc = encodeURIComponent;
    return h("div", { className: "tk-ea-send", role: "group", "aria-label": T("Send") }, [h("span", { className: "tk-label", text: T("Open in") }), TK.btn("Gmail", pick(function(s) {
      open("https://mail.google.com/mail/?view=cm&fs=1&su=" + enc(s.subject) + "&body=" + enc(s.body));
    }), "btn btn-secondary btn-sm"), TK.btn("Outlook", pick(function(s) {
      open("https://outlook.office.com/mail/deeplink/compose?subject=" + enc(s.subject) + "&body=" + enc(s.body));
    }), "btn btn-secondary btn-sm"), TK.btn("Email app", pick(function(s) {
      location.href = "mailto:?subject=" + enc(s.subject) + "&body=" + enc(s.body);
    }), "btn btn-secondary btn-sm"), TK.btn("WhatsApp", pick(function(s) {
      open("https://wa.me/?text=" + enc((s.subject ? s.subject + "\n\n" : "") + s.body));
    }), "btn btn-secondary btn-sm"), opts.noCopy ? null : TK.btn("Copy", pick(function(s, t) {
      TK.copyText(t);
    }), "btn-link")]);
  }
  function highlighted(text) {
    var pre = h("pre", { className: "tk-mail", "data-no-translate": "" });
    fill(text).split(/(\[[^\]]+\])/).forEach(function(p) {
      if (/^\[[^\]]+\]$/.test(p)) pre.appendChild(h("mark", { text: p }));
      else if (p) pre.appendChild(document.createTextNode(p));
    });
    return pre;
  }
  var TRAVEL_CHECK = ["ID or passport valid 6+ months; visa and entry rules checked", "Flights booked to preference (airline, seat, times)", "Hotel close to the meetings; check-in and check-out times noted", "Ground transport booked both ways", "Calendar blocked, including travel time and the time-zone change", "Meeting documents shared and saved offline", "Itinerary sent to the executive (and anyone else they want)", "Expense method and receipts plan agreed", "Local emergency numbers and hotel phone saved", "Weather checked; power adapter and phone plan sorted"];
  var TRAVEL_DAY = ["Online check-in done 24 hours before; boarding passes sent to the executive's phone", "Ride to the airport booked, with the driver's name and pickup time sent", "Flight status checked the morning of travel; gate and delays watched", "Hotel told about a late arrival if needed", "Meeting addresses, contacts and documents sent for the day", "Executive told the local time and weather on landing", "If a flight is cancelled: rebook first (within their preferences), then tell them the new plan"];
  var TRAVEL_AFTER = ["All receipts collected (photos are fine) and logged in Expenses", "Expense report submitted (Expensify, Ramp or the company's process)", "Loyalty points and miles checked for the trip", "Thank-you notes or follow-ups from the trip's meetings sent", "Notes for next time added to the Executive profile (hotel, seat, driver)", "Itinerary filed with the trip's documents"];
  var SEG_TYPES = ["Flight", "Hotel", "Car / transfer", "Train", "Meeting", "Meal", "Other"];
  function parseCsv(text) {
    var rows = [], row = [], cell = "", q = false, s = String(text).replace(/^﻿/, "");
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      if (q) {
        if (ch === '"') {
          if (s[i + 1] === '"') {
            cell += '"';
            i++;
          } else q = false;
        } else cell += ch;
        continue;
      }
      if (ch === '"') q = true;
      else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && s[i + 1] === "\n") i++;
        row.push(cell);
        rows.push(row);
        row = [];
        cell = "";
      } else cell += ch;
    }
    if (cell || row.length) {
      row.push(cell);
      rows.push(row);
    }
    return rows.filter(function(r) {
      return r.some(function(c) {
        return String(c).trim();
      });
    });
  }
  function csvToContacts(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) return [];
    var head = rows[0].map(function(x) {
      return String(x).trim().toLowerCase();
    });
    function col(names) {
      for (var i = 0; i < names.length; i++) {
        var j = head.indexOf(names[i]);
        if (j !== -1) return j;
      }
      return -1;
    }
    var C = { name: col(["name", "full name", "display name"]), first: col(["first name", "given name"]), lname: col(["last name", "family name", "surname"]), email: col(["email", "email address", "e-mail address", "e-mail 1 - value", "primary email"]), phone: col(["phone number", "mobile phone number", "phone", "mobile phone", "phone 1 - value", "business phone", "primary phone"]), company: col(["company name", "company", "organization 1 - name", "organization name", "associated company"]), title: col(["job title", "title", "organization 1 - title"]), stage: col(["lifecycle stage", "type", "contact type"]), lastc: col(["last contacted", "last activity date", "last engagement date"]), notes: col(["notes", "note", "description"]) };
    if (C.name < 0 && C.first < 0 && C.email < 0) return [];
    var v = function(r, k) {
      return C[k] >= 0 ? String(r[C[k]] || "").trim() : "";
    };
    var stageType = function(s) {
      s = s.toLowerCase();
      return /customer|client|evangelist/.test(s) ? "Client" : /lead|subscriber|opportunity|prospect/.test(s) ? "Prospect" : /vendor|supplier/.test(s) ? "Vendor" : /partner/.test(s) ? "Partner" : /investor/.test(s) ? "Investor" : "";
    };
    var day = function(s) {
      var m = /^(\d{4}-\d{2}-\d{2})/.exec(s);
      if (m) return m[1];
      var d = new Date(s);
      return isNaN(d) ? "" : d.toISOString().slice(0, 10);
    };
    return rows.slice(1).map(function(r) {
      var name = v(r, "name") || [v(r, "first"), v(r, "lname")].filter(Boolean).join(" ");
      return { name: name.slice(0, 120), company: v(r, "company").slice(0, 120), title: v(r, "title").slice(0, 120), type: stageType(v(r, "stage")) || "Client", email: v(r, "email").slice(0, 160), phone: v(r, "phone").slice(0, 40), lang: "", last: day(v(r, "lastc")), next: "", notes: v(r, "notes").slice(0, 500) };
    }).filter(function(c) {
      return c.name || c.email;
    });
  }
  function icsToSegments(text, zone) {
    var lines2 = String(text).replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "").split("\n"), out = [], ev = null;
    function unesc(v) {
      return String(v || "").replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();
    }
    function when(prop, val) {
      var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(val || "");
      if (!m) return null;
      var date = m[1] + "-" + m[2] + "-" + m[3];
      if (!m[4]) return { date, time: "" };
      if (m[7]) {
        var ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
        return { date: isoIn(ms, zone), time: timeIn24(ms, zone) };
      }
      return { date, time: m[4] + ":" + m[5] };
    }
    function kind(s) {
      s = s.toLowerCase();
      if (/flight|vuelo|airline|depart|\b[a-z]{2}\s?\d{2,4}\b.*(→|->|to )|boarding/.test(s)) return "Flight";
      if (/hotel|check-?in|check-?out|lodging|inn\b|resort|suites|airbnb|stay/.test(s)) return "Hotel";
      if (/car rental|rental car|hertz|avis|enterprise|national|budget|uber|lyft|transfer|shuttle|taxi|pick-?up/.test(s)) return "Car / transfer";
      if (/train|rail|amtrak|tren/.test(s)) return "Train";
      if (/dinner|lunch|breakfast|restaurant|reservation at|cena|comida/.test(s)) return "Meal";
      if (/meeting|reunion|reunión|call|appointment/.test(s)) return "Meeting";
      return "Other";
    }
    lines2.forEach(function(ln) {
      if (/^BEGIN:VEVENT/i.test(ln)) {
        ev = {};
        return;
      }
      if (/^END:VEVENT/i.test(ln)) {
        if (ev && ev.start) {
          var what = unesc(ev.summary) + (ev.location ? " · " + unesc(ev.location) : "");
          var desc = unesc(ev.description);
          var conf = (/(?:confirmation|conf\.?|booking|record locator|reservation)\s*(?:#|no\.?|number|code)?\s*[:#]?\s*([A-Z0-9]{5,12})\b/i.exec(desc) || [])[1] || "";
          out.push({ id: TK.uid(), date: ev.start.date, time: ev.start.time, type: kind(unesc(ev.summary) + " " + desc), what: what.slice(0, 200), conf, notes: desc.split("\n").filter(Boolean).slice(0, 2).join(" · ").slice(0, 200) });
        }
        ev = null;
        return;
      }
      if (!ev) return;
      var i = ln.indexOf(":");
      if (i < 0) return;
      var key = ln.slice(0, i).split(";")[0].toUpperCase(), val = ln.slice(i + 1);
      if (key === "DTSTART") ev.start = when(ln.slice(0, i), val);
      else if (key === "SUMMARY") ev.summary = val;
      else if (key === "LOCATION") ev.location = val;
      else if (key === "DESCRIPTION") ev.description = val;
    });
    return out.sort(function(a, b) {
      return (a.date + a.time).localeCompare(b.date + b.time);
    });
  }
  function profileGroups() {
    var ex = state.exec;
    function f(label, key, o) {
      return TK.field(label, ex[key], function(v) {
        ex[key] = v;
        persist();
      }, o);
    }
    return [["The basics", [f("Executive's name", "name"), f("Title", "title"), f("Company", "company"), TK.field("Executive's time zone", ex.zone, function(v) {
      ex.zone = v;
      if (state.zones.indexOf(v) === -1) state.zones.unshift(v);
      persist();
    }, { options: zoneOptions([ex.zone]) }), f("Work day starts", "start", { type: "time" }), f("Work day ends", "end", { type: "time" }), f("Languages they use", "langs", { placeholder: T("e.g. English with clients, Spanish with family and crews") })]], ["Communication", [f("Best way to reach them", "reach", { placeholder: T("e.g. Text for urgent, email for everything else") }), f("What counts as urgent", "urgent", { rows: 2, wide: true }), f("Tone and sign-off when you write for them", "tone", { rows: 2, wide: true }), f("How they write: paste 2–3 emails they sent (AI drafts copy their style)", "voice", { rows: 6, wide: true, placeholder: T("Paste real emails the executive wrote: greeting, length, sign-off. Remove anything private. Drafts copy the style, never the content.") }), f("Daily brief: when and how", "briefing", { placeholder: T("e.g. 7:30 am their time, bullet points, by email") })]], ["Calendar", [f("Meeting lengths they like", "lengths", { placeholder: T("e.g. 25 or 50 minutes") }), f("Buffer between meetings", "buffer", { placeholder: T("e.g. 10 minutes") }), f("Protected time (no meetings)", "protected", { rows: 2, wide: true, placeholder: T("e.g. Fridays after 2 pm, school pickup 3–3:30 pm") }), f("VIPs: always fit them in", "vips", { rows: 2, wide: true })]], ["Travel", [f("Airlines and seat", "air", { placeholder: T("e.g. Delta or American, aisle, no red-eyes") }), f("Hotels", "hotel", { placeholder: T("e.g. Marriott, quiet room, near the office") }), f("Ground transport", "ground"), f("Loyalty programs (names only)", "loyalty", { hint: T("Never store numbers or passwords here.") })]], ["Personal", [f("Food, drinks and allergies", "food", { rows: 2, wide: true }), f("Important dates", "dates", { rows: 2, wide: true, placeholder: T("Birthdays, anniversaries, school events") })]], ["Authority", [f("What you can decide without asking", "approve", { rows: 2, wide: true }), f("Spending limit without approval", "limit", { placeholder: "$" }), f("Never do", "never", { rows: 2, wide: true, placeholder: T("e.g. Never book before 8 am, never accept on their behalf without checking") })]]];
  }
  var TAB_VIEWS = { today: function(body) {
    var z = state.exec.zone, now = Date.now(), todayEx = isoIn(now, z);
    var todays = state.meetings.filter(function(m) {
      var t = meetingTimes(m);
      return t && isoIn(t.s, z) === todayEx;
    }).concat(extEvents(state).filter(function(e) {
      return !e.allDay && e.busy && isoIn(e.start, z) === todayEx;
    }).map(function() {
      return null;
    }));
    var clash = todays.filter(function(m) {
      return m && conflicts(m).some(function(c) {
        return c[0] !== "tight";
      });
    });
    var due = state.follow.filter(function(f) {
      return f.status !== "Done" && f.due && TK.daysFrom(f.due) <= 0;
    });
    var dec = state.inbox.filter(function(m) {
      return m.cat === "act" && !m.done;
    });
    body.appendChild(h("div", { className: "tk-stats ea-stats" }, [TK.stat("Meetings today", String(todays.length), clash.length ? clash.length + " " + T("need attention") : T("no conflicts"), clash.length ? "tk-stat-bad" : ""), TK.stat("Decisions needed", String(dec.length), T("from inbox triage")), TK.stat("Follow-ups due", String(due.length), state.follow.filter(function(f) {
      return f.status !== "Done";
    }).length + " " + T("open")), TK.stat("Executive's time", timeIn(now, z), zoneName(z) + " · " + T("you") + ": " + timeIn(now, doc.myZone))]));
    var dayKey = weekdayKey(now, z), dayObj = DAYS.filter(function(d) {
      return d[0] === dayKey;
    })[0] || DAYS[0];
    var routBox = h("div");
    function drawRoutine() {
      TK.clear(routBox);
      var dm = {};
      dm[dayKey] = todayEx;
      var calMeetings = layersFor(state, dm).meetings.map(function(m) {
        return { id: "m-" + (m.id || m.start + m.title), day: dayKey, start: m.start, end: m.end, title: m.title, kind: "event", color: "#6b3fa0", fromCal: true };
      });
      var items = (state.sched ? state.sched.blocks : []).filter(function(x) {
        return x.day === dayKey;
      }).concat(calMeetings).sort(function(a, c) {
        return String(a.start).localeCompare(String(c.start));
      }), doneMap = state.weekDone[todayEx] || {};
      var tickable = items.filter(function(it) {
        return it.kind !== "event";
      }), n = tickable.filter(function(it) {
        return doneMap[it.id];
      }).length;
      if (!items.length) {
        routBox.appendChild(h("p", { className: "muted small", text: T("No schedule set for") + " " + dayLabel(dayObj, true) + "." }));
        routBox.appendChild(h("a", { className: "btn btn-secondary btn-sm", href: "#ea/routine", text: T("Set up the weekly schedule") + " →" }));
        return;
      }
      if (tickable.length) routBox.appendChild(h("div", { className: "ea-prog" }, [h("span", { className: "ea-prog-bar" }, [h("span", { style: "width:" + Math.round(n / tickable.length * 100) + "%" })]), h("span", { className: "small muted", text: n + " / " + tickable.length })]));
      items.forEach(function(it) {
        var cb = it.kind === "event" ? h("span", { className: "ea-dot", style: "background:" + (it.color || "#1f6f6a") }) : h("input", { type: "checkbox", checked: !!doneMap[it.id], "aria-label": it.title });
        if (it.kind !== "event") cb.addEventListener("change", function() {
          state.weekDone[todayEx] = state.weekDone[todayEx] || {};
          if (cb.checked) state.weekDone[todayEx][it.id] = true;
          else delete state.weekDone[todayEx][it.id];
          persist();
          drawRoutine();
          drawBrief();
        });
        routBox.appendChild(h("label", { className: "ea-ritem" + (doneMap[it.id] ? " is-done" : "") }, [cb, h("span", { className: "ea-rt", text: it.start + "–" + it.end }), h("span", { className: "ea-rx", user: true, text: it.title })]));
      });
    }
    var routCard = TK.barCard(T("Today's routine") + " · " + dayLabel(dayObj, true), [h("a", { className: "small", href: "#ea/routine", text: T("Edit schedule") })], [routBox]);
    var pri = h("div");
    function drawPri() {
      TK.clear(pri);
      var list = state.priorities.slice().sort(function(a, b) {
        return a.done - b.done || a.level.localeCompare(b.level);
      });
      if (!list.length) pri.appendChild(h("p", { className: "muted small", text: "Nothing yet. Add today's priorities and give each a letter." }));
      list.forEach(function(p) {
        var input = h("input", { type: "checkbox", checked: !!p.done });
        input.addEventListener("change", function() {
          p.done = input.checked;
          persist();
          drawPri();
          drawBrief();
        });
        pri.appendChild(h("div", { className: "tk-check" + (p.done ? " is-done" : ""), style: "align-items:center" }, [input, h("span", { className: "tk-pill tk-ea-" + p.level, text: p.level }), h("span", { user: true, text: p.text, style: "flex:1" }), h("button", { type: "button", className: "tk-x", "aria-label": "Remove", text: "×", onclick: function() {
          state.priorities.splice(state.priorities.indexOf(p), 1);
          persist();
          drawPri();
          drawBrief();
        } })]));
      });
    }
    var newText = h("input", { type: "text", placeholder: T("e.g. Send board deck to the chair"), "aria-label": T("New priority") });
    var newLevel = TK.cell("A", function() {
    }, { label: "Priority", options: [["A", T("A · must do today")], ["B", T("B · should do")], ["C", T("C · nice to do")], ["D", T("D · delegate")], ["E", T("E · drop it")]] });
    function addPri() {
      if (!newText.value.trim()) return;
      state.priorities.push({ id: TK.uid(), text: newText.value.trim(), level: newLevel.value, done: false });
      newText.value = "";
      persist();
      drawPri();
      drawBrief();
    }
    newText.addEventListener("keydown", function(e) {
      if (e.key === "Enter") addPri();
    });
    var priCard = TK.card("Priorities (A to E)", [pri, h("div", { className: "tk-ea-add" }, [newText, newLevel, TK.btn("Add", addPri)]), h("details", { className: "ea-help" }, [h("summary", { text: T("What do the letters mean?") }), h("p", { className: "small muted", text: "A = must do today, B = should do, C = nice to do, D = delegate, E = drop. Do all the A's before any B." })]), TK.btn("Clear finished", function() {
      state.priorities = state.priorities.filter(function(p) {
        return !p.done;
      });
      persist();
      drawPri();
      drawBrief();
    }, "btn-link")]);
    var pre = h("pre", { className: "tk-mail ea-brief", "data-no-translate": "" }), more = null, langBar = h("div", { className: "ea-lang", role: "group", "aria-label": T("Brief language") });
    function drawBrief() {
      pre.textContent = briefText(state.briefLang);
    }
    function drawLang() {
      TK.clear(langBar);
      [["en", "English"], ["es", "Español"]].forEach(function(l) {
        langBar.appendChild(h("button", { type: "button", className: state.briefLang === l[0] ? "is-on" : "", "aria-pressed": String(state.briefLang === l[0]), text: l[1], onclick: function() {
          state.briefLang = l[0];
          persist();
          drawLang();
          drawBrief();
        } }));
      });
    }
    drawLang();
    drawPri();
    drawRoutine();
    drawBrief();
    more = h("button", { type: "button", className: "btn-link small", text: T("Show the full brief"), onclick: function() {
      var open = pre.classList.toggle("is-open");
      more.textContent = open ? T("Show less") : T("Show the full brief");
    } });
    var briefCard = TK.card("Today's brief for the executive", [h("p", { className: "small muted", text: "Built from the calendar, inbox triage, routine, priorities, follow-ups and travel. Check it, then copy it into an email or chat." }), h("div", { className: "ea-briefbar" }, [langBar, h("span", { className: "tkx-spacer" }), TK.btn("Copy brief", function() {
      TK.copyText(pre.textContent);
    }, "btn btn-primary btn-sm")]), pre, more, h("details", { className: "ea-help" }, [h("summary", { text: T("Notes to add at the end") }), TK.field("Notes to add at the end", state.briefNotes, function(v) {
      state.briefNotes = v;
      persist();
      drawBrief();
    }, { rows: 2, wide: true })]), sendRow(function() {
      return pre.textContent;
    }, { noCopy: true })]);
    body.appendChild(h("div", { className: "ea-today" }, [h("div", { className: "ea-col" }, [routCard, priCard]), h("div", { className: "ea-col" }, [briefCard])]));
  }, routine: function(body) {
    var root = body.parentNode;
    root.classList.add("ea-focus");
    body.insertBefore(h("a", { className: "ea-fback", href: "#ea/" + (location.hash.indexOf("#ea/week") === 0 ? "meetings" : "today"), text: "← " + T("Executive desk") }), body.firstChild);
    if (!TK.eaSched) {
      body.appendChild(h("p", { className: "tk-empty", text: T("The schedule builder couldn't load. Reload the page.") }));
      return;
    }
    TK.eaSched.mount(body, { ws: state, zone: state.exec.zone, zoneLabel: zoneName(state.exec.zone), persist, name: state.exec.name || "", templates: ROUTINE_TPL, text: weekText, layers: function(dates) {
      return layersFor(state, dates);
    } });
  }, inbox: function(body) {
    body.appendChild(inboxGuide());
    body.appendChild(TK.card("", [aiEmailCard()], "tk-ai-card"));
    body.appendChild(h("p", { className: "tk-tip", text: "Triage log: after each sweep of the executive's inbox, note the emails that matter and their bucket. Only 'Executive decides' goes to the executive; you handle, draft or forward the rest. Decisions show up in the daily brief." }));
    var counts = h("div", { className: "tk-stats" });
    function drawCounts() {
      TK.clear(counts);
      CATS.forEach(function(c) {
        counts.appendChild(TK.stat(c[1], String(state.inbox.filter(function(m) {
          return m.cat === c[0] && !m.done;
        }).length)));
      });
    }
    drawCounts();
    body.appendChild(counts);
    var table = h("table", { className: "tk-table" });
    var result = h("div");
    function draw() {
      TK.clear(table);
      table.appendChild(h("thead", {}, [h("tr", {}, ["From", "Subject", "Bucket", "Note for the brief", "Done", "", ""].map(function(x) {
        return h("th", { text: x });
      }))]));
      var tb = h("tbody");
      if (!state.inbox.length) tb.appendChild(h("tr", {}, [h("td", { colspan: "7", className: "muted small", text: "No emails yet. Add the ones from today's inbox, or load the practice inbox." })]));
      state.inbox.forEach(function(m) {
        var tr = h("tr", { className: m.done ? "tk-ea-done" : "" });
        tr.appendChild(h("td", {}, [TK.cell(m.from, function(v) {
          m.from = v;
          persist();
        }, { label: "From" })]));
        tr.appendChild(h("td", {}, [TK.cell(m.subject, function(v) {
          m.subject = v;
          persist();
        }, { label: "Subject" })]));
        tr.appendChild(h("td", {}, [TK.cell(m.cat || "", function(v) {
          m.cat = v;
          persist();
          drawCounts();
        }, { label: "Bucket", options: [["", T("Choose…")]].concat(CATS.map(function(c) {
          return [c[0], T(c[1])];
        })) })]));
        tr.appendChild(h("td", {}, [TK.cell(m.note, function(v) {
          m.note = v;
          persist();
        }, { label: "Note", placeholder: T("e.g. needs reply by Friday") })]));
        var cb = h("input", { type: "checkbox", checked: !!m.done, "aria-label": T("Done") });
        cb.addEventListener("change", function() {
          m.done = cb.checked;
          tr.classList.toggle("tk-ea-done", cb.checked);
          persist();
          drawCounts();
        });
        tr.appendChild(h("td", {}, [cb]));
        var fu = state.follow.some(function(x) {
          return x.fromInbox === m.id;
        });
        tr.appendChild(h("td", {}, [fu ? h("span", { className: "small muted", text: "✓ " + T("In follow-ups") }) : h("button", { type: "button", className: "btn-link small", text: "→ " + T("Follow-up"), title: T("Add it to Follow-ups, due in 2 days"), onclick: function() {
          var due = /* @__PURE__ */ new Date();
          due.setDate(due.getDate() + 2);
          state.follow.push({ id: TK.uid(), fromInbox: m.id, what: (m.subject || T("Email")) + (m.note ? " — " + m.note : ""), who: m.from || "", owner: m.cat === "act" ? "exec" : m.cat === "delegate" ? "other" : "mine", due: due.toISOString().slice(0, 10), status: "Open" });
          persist();
          TK.toast(T("Added to Follow-ups."), "ok");
          draw();
        } })]));
        tr.appendChild(h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": "Remove row", text: "×", onclick: function() {
          state.inbox.splice(state.inbox.indexOf(m), 1);
          persist();
          draw();
          drawCounts();
        } })]));
        tb.appendChild(tr);
      });
      table.appendChild(tb);
    }
    draw();
    body.appendChild(h("div", { className: "tk-add-row", style: "margin:12px 0" }, [TK.btn("+ Add email", function() {
      state.inbox.push({ id: TK.uid(), from: "", subject: "", cat: "", note: "" });
      persist();
      draw();
      drawCounts();
    }, "btn btn-primary btn-sm"), TK.btn("Load practice inbox", function() {
      state.inbox = state.inbox.filter(function(m) {
        return !m.practice;
      }).concat(PRACTICE.map(function(p, i) {
        return { id: TK.uid(), practice: i, from: p[0], subject: p[1], cat: "", note: "" };
      }));
      persist();
      draw();
      drawCounts();
      TK.clear(result);
    }), TK.btn("Check my sorting", function() {
      TK.clear(result);
      var prac = state.inbox.filter(function(m) {
        return m.practice !== void 0 && PRACTICE[m.practice];
      });
      if (!prac.length) {
        result.appendChild(h("p", { className: "muted small", text: "Load the practice inbox first." }));
        return;
      }
      var right = prac.filter(function(m) {
        return m.cat === PRACTICE[m.practice][2];
      }).length;
      result.appendChild(h("p", {}, [h("strong", { text: right + " / " + prac.length + " " + T("sorted like an experienced EA would") })]));
      result.appendChild(h("div", {}, prac.map(function(m) {
        var p = PRACTICE[m.practice], ok = m.cat === p[2];
        return h("div", { className: "tk-check", style: "cursor:default" }, [h("span", { "aria-hidden": "true", text: ok ? "✓" : "✗", style: "width:18px;color:" + (ok ? "var(--ok)" : "var(--error)") }), h("span", {}, [h("strong", { "data-no-translate": "", text: p[1] }), h("div", { className: "small" }, [ok ? "" : T("Better") + ": " + catName(p[2]) + ". ", T(p[3])])])]);
      })));
    }), TK.btn("Clear done", function() {
      state.inbox = state.inbox.filter(function(m) {
        return !m.done;
      });
      persist();
      draw();
      drawCounts();
    }, "btn-link")]));
    body.appendChild(h("div", { className: "tk-scroll" }, [table]));
    body.appendChild(result);
  }, meetings: function(body, current) {
    if (current === "find") {
      TK.go("#ea/findtime");
      return;
    }
    var dayIso = current && /^d-\d{4}-\d{2}-\d{2}$/.test(current) ? current.slice(2) : null;
    var m = dayIso ? null : state.meetings.filter(function(x) {
      return x.id === current;
    })[0];
    var focus = dayIso || m && meetingDay(m) || null;
    if (focus) calMonth = focus.slice(0, 7);
    body.appendChild(calendarCard(dayIso || m && meetingDay(m)));
    body.appendChild(calendarConnectCard());
    if (dayIso) {
      var dp = dayPanel(dayIso);
      body.appendChild(dp);
      setTimeout(function() {
        dp.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 60);
    }
    if (m) {
      var ed = meetingEditor(m);
      body.appendChild(ed);
      setTimeout(function() {
        ed.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
    var sorted = state.meetings.map(function(x) {
      return [x, meetingTimes(x)];
    }).sort(function(a, b) {
      return (a[1] && a[1].s || 0) - (b[1] && b[1].s || 0);
    });
    var list = h("div");
    if (!sorted.length) list.appendChild(h("p", { className: "muted small", text: "No meetings yet." }));
    var lastDay = null, now = Date.now();
    sorted.forEach(function(x) {
      var mt = x[0], t = x[1];
      if (t && t.e < now - 864e5 * 7) return;
      var day = t ? dayIn(t.s, state.exec.zone) : T("No date");
      if (day !== lastDay) {
        list.appendChild(h("p", { className: "tk-label", style: "margin:12px 0 4px", text: day }));
        lastDay = day;
      }
      var cs = conflicts(mt);
      list.appendChild(h("a", { className: "tk-row-link", style: "margin-bottom:6px", href: "#ea/meetings/" + mt.id }, [h("span", {}, [h("strong", { user: true, text: mt.title || T("Untitled meeting") }), h("div", { className: "small muted", text: t ? timeIn(t.s, state.exec.zone) + "–" + timeIn(t.e, state.exec.zone) + " " + T("executive") + " · " + timeIn(t.s, doc.myZone) + " " + T("you") : "" })]), h("span", {}, cs.map(function(c) {
        return c[0] === "over" ? badge("Overlap", "tk-over") : c[0] === "tight" ? badge("Back-to-back", "tk-today") : badge("Outside hours", "tk-today");
      }).concat(cs.some(function(c) {
        return c[0] === "over" || c[0] === "hours";
      }) ? [h("button", { type: "button", className: "btn-link small tk-ea-fix", text: T("Find another time") + " →", onclick: function(e) {
        e.preventDefault();
        e.stopPropagation();
        var f = state.finder = state.finder || {};
        f.topic = mt.title || "";
        f.contact = (mt.who || "").split(/[,;]/)[0].trim();
        f.len = TK.num(mt.dur) || 30;
        f.lang = f.lang || "en";
        f.days = f.days || 5;
        f.count = f.count || 3;
        f.zone = f.zone || state.exec.zone;
        if (f.theirHours === void 0) f.theirHours = true;
        persist();
        TK.go("#ea/findtime");
      } })] : []))]));
    });
    body.appendChild(TK.card("Upcoming meetings", [h("div", { className: "tk-add-row", style: "margin:0 0 8px" }, [TK.btn("+ Add meeting", function() {
      var n = newMeeting(isoIn(Date.now(), state.exec.zone));
      TK.go("#ea/meetings/" + n.id);
    }, "btn btn-primary btn-sm")]), list, h("p", { className: "small muted", text: "Times show in the executive's zone and yours. We flag overlaps, meetings with less than 10 minutes between them, and meetings outside the executive's working hours." })]));
  }, drafts: function(body) {
    var list = state.inbox.filter(function(m) {
      return m.cat === "draft" && !m.done;
    });
    var lang2 = state.draftLang || (window.PVLang && PVLang.lang === "es" ? "es" : "en");
    var status = h("span", { className: "small muted" });
    var running = false;
    function draftOne(m) {
      var text = "From: " + (m.from || "") + "\nSubject: " + (m.subject || "") + "\n\n" + (m.body || "") + (m.note ? "\n\n(Assistant's note: " + m.note + ")" : "");
      return aiCall("email", text, { lang: lang2 }).then(function(r) {
        m.draft = { subject: r.replySubject || r.reply_subject || "Re: " + (m.subject || ""), reply: r.reply || "", at: (/* @__PURE__ */ new Date()).toISOString(), lang: lang2 };
        persist();
      });
    }
    var drawList;
    var allBtn = TK.btn("Draft all", function() {
      if (running) return;
      var todo = list.filter(function(m) {
        return (m.body || "").trim() && !(m.draft && m.draft.reply);
      });
      if (!todo.length) {
        TK.toast(T("Paste the email text into the ones you want drafted first."), "error");
        return;
      }
      running = true;
      allBtn.disabled = true;
      var n = 0;
      (function next() {
        if (n >= todo.length) {
          running = false;
          allBtn.disabled = false;
          status.textContent = T("Done. " + n + " " + (n === 1 ? "draft ready." : "drafts ready."));
          drawList();
          return;
        }
        status.textContent = T("Drafting " + (n + 1) + " of " + todo.length + "…");
        draftOne(todo[n]).then(function() {
          n++;
          drawList();
          next();
        }, function(err) {
          running = false;
          allBtn.disabled = false;
          status.textContent = "";
          TK.toast(err.message, "error");
          drawList();
        });
      })();
    }, "btn btn-primary btn-sm");
    var langSel = TK.cell(lang2, function(v) {
      lang2 = state.draftLang = v;
      persist();
    }, { label: "Reply language", options: [["en", T("Reply in English")], ["es", T("Reply in Spanish")]] });
    var box = h("div");
    drawList = function() {
      TK.clear(box);
      list = state.inbox.filter(function(m) {
        return m.cat === "draft" && !m.done;
      });
      if (!list.length) {
        box.appendChild(h("p", { className: "tk-empty", text: 'No replies waiting. In Triage, put emails that need a reply the executive should approve in "I draft a reply for approval".' }));
        return;
      }
      list.forEach(function(m) {
        var txt = h("textarea", { rows: 4, className: "tk-ea-msg", placeholder: T("Paste the email here (or its first lines) so the draft knows what it's answering."), "aria-label": T("Email text"), "data-no-translate": "" });
        txt.value = m.body || "";
        txt.addEventListener("input", function() {
          m.body = txt.value.slice(0, 6e3);
          persist();
        });
        var kids = [h("div", { className: "tk-ea-dr-head" }, [h("strong", { "data-no-translate": "", text: m.subject || "—" }), h("span", { className: "small muted", "data-no-translate": "", text: m.from || "" }), m.note ? h("span", { className: "small", "data-no-translate": "", text: "· " + m.note }) : null]), txt];
        if (m.draft && m.draft.reply) {
          var subj = h("input", { type: "text", "aria-label": T("Reply subject"), className: "tk-filter", style: "width:100%", "data-no-translate": "" });
          subj.value = m.draft.subject || "";
          var rep = h("textarea", { rows: 8, className: "tk-ea-msg", "aria-label": T("Draft reply"), "data-no-translate": "" });
          rep.value = m.draft.reply;
          subj.addEventListener("input", function() {
            m.draft.subject = subj.value;
            m.draft.edited = true;
            persist();
          });
          rep.addEventListener("input", function() {
            m.draft.reply = rep.value;
            m.draft.edited = true;
            persist();
          });
          kids.push(h("p", { className: "tk-label", style: "margin:8px 0 2px", text: T("Draft reply: edit anything, add your personal touch") }), subj, rep, sendRow(function() {
            return "Subject: " + subj.value + "\n\n" + rep.value;
          }), h("div", { className: "tk-add-row", style: "margin:0" }, [TK.btn("✓ Sent, done", function() {
            m.done = true;
            m.sentAt = (/* @__PURE__ */ new Date()).toISOString();
            persist();
            drawList();
          }, "btn btn-primary btn-sm"), TK.btn("Redo the draft", function(e) {
            e.target.disabled = true;
            draftOne(m).then(drawList, function(err) {
              e.target.disabled = false;
              TK.toast(err.message, "error");
            });
          }, "btn-link")]));
        } else {
          kids.push(h("div", { className: "tk-add-row", style: "margin:4px 0 0" }, [TK.btn("Draft this one", function(e) {
            if (!(m.body || "").trim()) {
              txt.focus();
              TK.toast(T("Paste the email text first."), "error");
              return;
            }
            e.target.disabled = true;
            draftOne(m).then(drawList, function(err) {
              e.target.disabled = false;
              TK.toast(err.message, "error");
            });
          })]));
        }
        box.appendChild(h("div", { className: "tk-ea-draft" + (m.draft && m.draft.reply ? " is-ready" : "") }, kids));
      });
    };
    body.appendChild(TK.barCard("Drafts to approve", [status, langSel, allBtn], [TK.about(`Your morning batch: every email in Triage marked "I draft a reply for approval" lands here. Paste each email's text (even the first lines), press "Draft all", and each reply is written in the executive's own style from their profile ("How they write"). Read, edit and add a personal touch, then open it in Gmail or Outlook to send. Nothing is sent from Puente.`), state.exec.voice ? null : h("p", { className: "tk-tip", style: "margin:0 0 8px" }, [T("Tip: paste 2–3 emails the executive wrote in their profile, and drafts sound like them."), " ", h("a", { href: "#ea/profile", text: T("Open the profile") })]), box]));
    drawList();
  }, decisions: function(body) {
    var lines2 = function(s) {
      return String(s || "").split("\n").map(function(x) {
        return x.replace(/^[-•*]\s*/, "").trim();
      }).filter(Boolean);
    };
    var since = state.decSince || "90";
    var cut = Date.now() - Number(since) * 864e5;
    var meets = state.meetings.map(function(m) {
      return [m, meetingTimes(m)];
    }).filter(function(x) {
      return (lines2(x[0].decisions).length || lines2(x[0].actions).length) && (since === "all" || !x[1] || x[1].s >= cut);
    }).sort(function(a, b) {
      return (b[1] && b[1].s || 0) - (a[1] && a[1].s || 0);
    });
    var box = h("div");
    if (!meets.length) box.appendChild(h("p", { className: "tk-empty", text: "No decisions or action items yet. In a meeting, fill in Decisions and Action items (or paste the notes and let the AI write the minutes); they collect here." }));
    var text = [];
    meets.forEach(function(x) {
      var m = x[0], when = x[1] ? dayIn(x[1].s, state.exec.zone) : m.date || "";
      var dec = lines2(m.decisions), act = lines2(m.actions);
      text.push(when + " · " + (m.title || "Meeting") + (dec.length ? "\n  Decisions:\n" + dec.map(function(d) {
        return "  - " + d;
      }).join("\n") : "") + (act.length ? "\n  Actions:\n" + act.map(function(d) {
        return "  - " + d;
      }).join("\n") : ""));
      box.appendChild(h("div", { className: "tk-ea-dec" }, [h("div", { className: "tk-ea-dr-head" }, [h("a", { href: "#ea/meetings/" + m.id, "data-no-translate": "" }, [h("strong", { text: m.title || T("Untitled meeting") })]), h("span", { className: "small muted", text: when })]), dec.length ? h("div", {}, [h("span", { className: "tk-label", text: T("Decisions") }), h("ul", { className: "small", "data-no-translate": "" }, dec.map(function(d) {
        return h("li", { text: d });
      }))]) : null, act.length ? h("div", {}, [h("span", { className: "tk-label", text: T("Action items") }), h("ul", { className: "small tk-ea-acts" }, act.map(function(d) {
        var inFollow = state.follow.some(function(f) {
          return f.what === d;
        });
        return h("li", {}, [h("span", { "data-no-translate": "", text: d + " " }), inFollow ? h("span", { className: "small muted", text: "✓ " + T("In follow-ups") }) : h("button", { type: "button", className: "btn-link small", text: "→ " + T("Follow-up"), onclick: function() {
          var due = (d.match(/\d{4}-\d{2}-\d{2}/) || [])[0] || (function() {
            var t = /* @__PURE__ */ new Date();
            t.setDate(t.getDate() + 7);
            return t.toISOString().slice(0, 10);
          })();
          state.follow.push({ id: TK.uid(), what: d, who: m.title || "", owner: "other", due, status: "Open" });
          persist();
          TK.go("#ea/decisions");
        } })]);
      }))]) : null]));
    });
    body.appendChild(TK.barCard("Decisions & actions", [TK.cell(since, function(v) {
      state.decSince = v;
      persist();
      TK.go("#ea/decisions");
    }, { label: "Show", options: [["30", T("Last 30 days")], ["90", T("Last 90 days")], ["all", T("All")]] }), meets.length ? TK.btn("Copy as a summary", function() {
      TK.copyText("Decisions and action items" + (state.exec.name ? " · " + state.exec.name : "") + "\n\n" + text.join("\n\n"));
    }) : null], [TK.about(`Every decision and action item from the executive's meeting minutes, newest first: the record you need for board meetings, leadership check-ins and "what did we agree?" questions. Send any action item to Follow-ups in one click.`), box]));
  }, findtime: function(body) {
    body.appendChild(findTimesCard());
  }, zones: function(body) {
    var p = state.planner = state.planner || { date: TK.today(), time: "10:00", zone: state.exec.zone };
    var out = h("div");
    function drawPlanner() {
      TK.clear(out);
      var utc = toUtc(p.date, p.time, p.zone);
      if (utc === null) return;
      var t = h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Time zone", "Local time", "Day", ""].map(function(x) {
        return h("th", { text: x });
      }))])]);
      var tb = h("tbody");
      state.zones.forEach(function(z, i) {
        var hr = hourIn(utc, z), ok = hr >= 8 && hr < 18, edge = !ok && hr >= 7 && hr < 20;
        tb.appendChild(h("tr", {}, [h("td", { text: zoneName(z) + (z === state.exec.zone ? " · " + T("executive") : "") + (z === doc.myZone ? " · " + T("you") : "") }), h("td", {}, [h("strong", { text: timeIn(utc, z) })]), h("td", { text: dayIn(utc, z) }), h("td", {}, [ok ? badge("Working hours", "tk-ea-ok") : edge ? badge("Early / late", "tk-today") : badge("Outside hours", "tk-over"), " ", h("button", { type: "button", className: "tk-x", "aria-label": "Remove time zone", text: "×", onclick: function() {
          state.zones.splice(i, 1);
          persist();
          drawPlanner();
        } })])]));
      });
      t.appendChild(tb);
      out.appendChild(h("div", { className: "tk-scroll" }, [t]));
    }
    var addZone = TK.cell("", function(v) {
      if (v && state.zones.indexOf(v) === -1) {
        state.zones.push(v);
        persist();
        drawPlanner();
      }
      addZone.value = "";
    }, { label: "Add a time zone", options: [["", T("+ Add a time zone")]].concat(zoneOptions()) });
    drawPlanner();
    body.appendChild(TK.card("Time-zone planner", [h("p", { className: "small muted", text: "Pick a time in one zone and see it everywhere. Green means 8 am to 6 pm local time." }), h("div", { className: "tk-form" }, [TK.field("Date", p.date, function(v) {
      p.date = v;
      persist();
      drawPlanner();
    }, { type: "date" }), TK.field("Time", p.time, function(v) {
      p.time = v;
      persist();
      drawPlanner();
    }, { type: "time" }), TK.field("In this time zone", p.zone, function(v) {
      p.zone = v;
      persist();
      drawPlanner();
    }, { options: zoneOptions([p.zone]) })]), out, h("div", { className: "tk-add-row" }, [addZone])]));
  }, travel: function(body, current) {
    var trip = state.trips.filter(function(x) {
      return x.id === current;
    })[0];
    if (trip) {
      body.appendChild(tripEditor(trip));
      return;
    }
    body.appendChild(h("div", { className: "tk-add-row", style: "margin:0 0 12px" }, [TK.btn("+ New trip", function() {
      var t = { id: TK.uid(), name: "", dest: "", start: "", end: "", zone: state.exec.zone, segs: [], checks: {} };
      state.trips.push(t);
      persist();
      TK.go("#ea/travel/" + t.id);
    }, "btn btn-primary btn-sm")]));
    if (!state.trips.length) body.appendChild(h("p", { className: "tk-empty", text: "No trips yet. Create one to build an itinerary and a travel checklist." }));
    state.trips.slice().sort(function(a, b) {
      return String(a.start).localeCompare(String(b.start));
    }).forEach(function(t) {
      var done = TRAVEL_CHECK.filter(function(c) {
        return t.checks[c];
      }).length;
      body.appendChild(h("a", { className: "tk-row-link", style: "margin-bottom:8px", href: "#ea/travel/" + t.id }, [h("span", {}, [h("strong", { user: true, text: t.name || t.dest || T("Untitled trip") }), h("div", { className: "small muted", text: [t.dest, t.start && TK.fmtDay(t.start) + (t.end ? " → " + TK.fmtDay(t.end) : "")].filter(Boolean).join(" · ") })]), h("span", { className: "small muted", text: t.segs.length + " " + T(t.segs.length === 1 ? "item" : "items") + " · " + T("checklist") + " " + done + "/" + TRAVEL_CHECK.length })]));
    });
    body.appendChild(h("p", { className: "tk-tip", text: "Don't save passport, ID or card numbers here. Keep them in your client's password manager." }));
  }, expenses: function(body) {
    var EXP_CATS = ["Airfare", "Lodging", "Car & transport", "Meals", "Client entertainment", "Office & supplies", "Software & subscriptions", "Fees & tolls", "Other"];
    var PAID = [["company", "Company card"], ["personal", "Personal card (reimburse)"], ["cash", "Cash (reimburse)"], ["direct", "Paid by the company directly"]];
    var STATUS = ["To submit", "Submitted", "Approved", "Reimbursed"];
    var fl = state.expFilter = state.expFilter || { trip: "", status: "" };
    var tripName = function(id) {
      var x = state.trips.filter(function(tr) {
        return tr.id === id;
      })[0];
      return x ? x.name || x.dest || T("Untitled trip") : "";
    };
    var reimb = function(e) {
      return e.paid === "personal" || e.paid === "cash";
    };
    var money = function(n, cur) {
      return (cur && cur !== "USD" ? cur + " " : "$") + (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    var rows = state.expenses.filter(function(e) {
      return (!fl.trip || (fl.trip === "none" ? !e.trip : e.trip === fl.trip)) && (!fl.status || (e.status || "To submit") === fl.status);
    }).sort(function(a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    var sum = function(list) {
      var t = {};
      list.forEach(function(e) {
        var c = e.cur || "USD";
        t[c] = (t[c] || 0) + TK.num(e.amount);
      });
      return Object.keys(t).map(function(c) {
        return money(t[c], c);
      }).join(" + ") || "$0.00";
    };
    var stats = h("div", { className: "tk-stats" }, [TK.stat("In this view", sum(rows), rows.length + " " + T(rows.length === 1 ? "expense" : "expenses")), TK.stat("To submit", sum(rows.filter(function(e) {
      return (e.status || "To submit") === "To submit";
    })), T("not in a report yet")), TK.stat("To reimburse", sum(rows.filter(function(e) {
      return reimb(e) && e.status !== "Reimbursed";
    })), T("paid personally or in cash")), TK.stat("Missing receipts", String(rows.filter(function(e) {
      return !e.receipt;
    }).length), T("ask for a photo"), rows.some(function(e) {
      return !e.receipt;
    }) ? "tk-warn" : null)]);
    var tripOpts = [["", T("All trips")], ["none", T("Not on a trip")]].concat(state.trips.map(function(tr) {
      return [tr.id, tripName(tr.id)];
    }));
    var bar = h("div", { className: "tk-add-row", style: "margin:0 0 10px" }, [TK.btn("+ Add expense", function() {
      state.expenses.push({ id: TK.uid(), date: TK.today(), merchant: "", cat: "Meals", amount: "", cur: "USD", trip: fl.trip && fl.trip !== "none" ? fl.trip : "", paid: "company", receipt: false, status: "To submit", note: "" });
      persist();
      TK.go("#ea/expenses");
    }, "btn btn-primary btn-sm"), TK.cell(fl.trip, function(v) {
      fl.trip = v;
      persist();
      TK.go("#ea/expenses");
    }, { label: "Trip", options: tripOpts }), TK.cell(fl.status, function(v) {
      fl.status = v;
      persist();
      TK.go("#ea/expenses");
    }, { label: "Status", options: [["", T("Any status")]].concat(STATUS.map(function(s) {
      return [s, T(s)];
    })) })]);
    var tb = h("tbody");
    if (!rows.length) tb.appendChild(h("tr", {}, [h("td", { colspan: "10", className: "muted small", text: "No expenses here yet. Add each receipt as it comes in; it takes a minute and saves an hour at month end." })]));
    rows.forEach(function(e) {
      function c(key, o) {
        return h("td", {}, [TK.cell(e[key], function(v) {
          e[key] = v;
          persist();
          if (o && o.redraw) TK.go("#ea/expenses");
        }, o)]);
      }
      var rc = h("input", { type: "checkbox", checked: !!e.receipt, "aria-label": T("Receipt saved") });
      rc.addEventListener("change", function() {
        e.receipt = rc.checked;
        persist();
        TK.go("#ea/expenses");
      });
      tb.appendChild(h("tr", {}, [c("date", { type: "date", label: "Date" }), c("merchant", { label: "Merchant", placeholder: T("e.g. Delta, Marriott, Uber") }), c("cat", { label: "Category", options: EXP_CATS.map(function(x) {
        return [x, T(x)];
      }) }), h("td", { className: "tk-r" }, [TK.cell(e.amount, function(v) {
        e.amount = v;
        persist();
      }, { type: "number", label: "Amount" })]), c("cur", { label: "Currency", options: ["USD", "MXN", "EUR", "CAD", "PHP", "GBP"].map(function(x) {
        return [x, x];
      }) }), c("trip", { label: "Trip", options: [["", "—"]].concat(state.trips.map(function(tr) {
        return [tr.id, tripName(tr.id)];
      })) }), c("paid", { label: "Paid with", options: PAID.map(function(p) {
        return [p[0], T(p[1])];
      }), redraw: true }), h("td", { style: "text-align:center" }, [rc]), c("status", { label: "Status", options: STATUS.map(function(s) {
        return [s, T(s)];
      }), redraw: true }), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove row"), text: "×", onclick: function() {
        state.expenses.splice(state.expenses.indexOf(e), 1);
        persist();
        TK.go("#ea/expenses");
      } })])]));
    });
    var table = h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Date", "Merchant", "Category", "Amount", "Currency", "Trip", "Paid with", "Receipt", "Status", ""].map(function(x) {
      return h("th", { text: x });
    }))]), tb]);
    var ymd = function(d) {
      return d || "";
    };
    var exportRows = function() {
      return rows.length ? rows : state.expenses;
    };
    var files = h("div", { className: "tk-add-row" }, [TK.btn("CSV for Expensify", function() {
      TK.download("expenses-expensify.csv", TK.csv([["Merchant", "Date", "Amount", "Category", "Comment", "Reimbursable"]].concat(exportRows().map(function(e) {
        return [e.merchant, ymd(e.date), TK.num(e.amount).toFixed(2), e.cat, [tripName(e.trip), e.note].filter(Boolean).join(" · "), reimb(e) ? "TRUE" : "FALSE"];
      }))));
    }), TK.btn("CSV for Ramp / QuickBooks / Excel", function() {
      TK.download("expenses.csv", TK.csv([["Date", "Merchant", "Category", "Amount", "Currency", "Paid with", "Reimbursable", "Trip", "Receipt", "Status", "Memo"]].concat(exportRows().map(function(e) {
        var p = PAID.filter(function(x) {
          return x[0] === e.paid;
        })[0];
        return [ymd(e.date), e.merchant, e.cat, TK.num(e.amount).toFixed(2), e.cur || "USD", p ? p[1] : "", reimb(e) ? "Yes" : "No", tripName(e.trip), e.receipt ? "Yes" : "No", e.status || "To submit", e.note || ""];
      }))));
    }), TK.btn("Print expense report", function() {
      setTimeout(printNow, 50);
    }, "btn btn-primary btn-sm")]);
    var rep = h("div", { className: "tk-print tk-print-only", "data-no-translate": "" });
    rep.appendChild(h("h2", { text: "Expense report" + (fl.trip && fl.trip !== "none" ? ": " + tripName(fl.trip) : "") }));
    rep.appendChild(h("p", { text: [state.exec.name, state.exec.company, "Prepared " + (/* @__PURE__ */ new Date()).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })].filter(Boolean).join(" · ") }));
    var byCat = {};
    rows.forEach(function(e) {
      var k = e.cat + "|" + (e.cur || "USD");
      byCat[k] = (byCat[k] || 0) + TK.num(e.amount);
    });
    rep.appendChild(h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Date", "Merchant", "Category", "Paid with", "Receipt", "Amount"].map(function(x) {
      return h("th", { text: x });
    }))]), h("tbody", {}, rows.map(function(e) {
      var p = PAID.filter(function(x) {
        return x[0] === e.paid;
      })[0];
      return h("tr", {}, [h("td", { text: e.date || "" }), h("td", { text: e.merchant || "" }), h("td", { text: e.cat }), h("td", { text: p ? p[1] : "" }), h("td", { text: e.receipt ? "Yes" : "Missing" }), h("td", { className: "tk-r", text: money(TK.num(e.amount), e.cur) })]);
    })), h("tfoot", {}, Object.keys(byCat).sort().map(function(k) {
      var p = k.split("|");
      return h("tr", {}, [h("td", { colspan: "5", text: p[0] }), h("td", { className: "tk-r", text: money(byCat[k], p[1]) })]);
    }).concat([h("tr", {}, [h("td", { colspan: "5", text: "Total" }), h("td", { className: "tk-r", text: sum(rows) })])]))]));
    rep.appendChild(h("p", { text: "To reimburse the assistant or executive: " + sum(rows.filter(function(e) {
      return reimb(e);
    })) }));
    body.appendChild(stats);
    body.appendChild(TK.card("Expenses", [bar, h("div", { className: "tk-scroll" }, [table]), files, h("p", { className: "small muted", text: `Log each expense when the receipt arrives and tick Receipt once you've saved the photo where the company keeps them. The CSV files import into Expensify, Ramp, QuickBooks or a spreadsheet. Never type card numbers here: "Company card" is enough.` })]));
    body.appendChild(rep);
  }, autopilot: function(body) {
    var ap = state.autopilot = state.autopilot || { provider: "gmail", lang: "en", prefix: "Autopilot", vips: "", team: "", clients: "", vendors: "", rules: { bills: true, receipts: true, newsletters: true, notifications: true, calendar: true, social: true }, smart: { waiting: true, ccfyi: true, archive: true } };
    var out = h("div");
    function askMsg() {
      return ap.provider === "gmail" ? "Subject: Inbox Autopilot: 2 minutes to set up\n\nHi [Executive First Name],\n\nTo keep your inbox to what needs you, I've prepared Gmail filters that sort receipts, newsletters, notifications and bills into labels automatically. Nothing is deleted; everything stays searchable.\n\nIf you'd like me to set it up, I can do it with my delegated access, or you can import the file I'll send: Settings → See all settings → Filters and Blocked Addresses → Import filters.\n\nThank you,\n[My Name]" : "Subject: Inbox Autopilot: Outlook rules for your inbox\n\nHi [Executive First Name],\n\nTo keep your inbox to what needs you, I've prepared Outlook rules that move receipts, newsletters, notifications and bills into folders automatically. Nothing is deleted; everything stays searchable.\n\nShall I set them up with my delegated access?\n\nThank you,\n[My Name]";
    }
    function save() {
      persist();
      draw();
    }
    function ch(key) {
      return function(v) {
        ap[key] = v;
        save();
      };
    }
    var provNav = h("nav", { className: "tk-chips", style: "margin:0 0 8px" }, [["gmail", "Gmail / Google Workspace"], ["outlook", "Outlook / Microsoft 365"]].map(function(p) {
      return h("a", { href: "#ea/autopilot", "aria-current": ap.provider === p[0] ? "page" : null, text: p[1], onclick: function(e) {
        e.preventDefault();
        ap.provider = p[0];
        persist();
        TK.go("#ea/autopilot");
      } });
    }));
    var ruleBoxes = h("div", { className: "tk-ap-rules" }, AP_RULES.map(function(r) {
      var cb = h("input", { type: "checkbox", checked: ap.rules[r[0]] !== false });
      cb.addEventListener("change", function() {
        ap.rules[r[0]] = cb.checked;
        save();
      });
      return h("label", { className: "tk-check" }, [cb, h("span", {}, [h("strong", { text: T(r[1]) }), h("span", { className: "small muted", text: " · " + T(r[2]) })])]);
    }));
    function sw(on, onChange) {
      var b = h("button", { type: "button", role: "switch", "aria-checked": String(!!on), className: "x56-sw" + (on ? " is-on" : "") }, [h("i")]);
      b.addEventListener("click", function() {
        var v = b.getAttribute("aria-checked") !== "true";
        b.setAttribute("aria-checked", String(v));
        b.classList.toggle("is-on", v);
        onChange(v);
      });
      return b;
    }
    function srow(title, sub, on, onChange) {
      return h("div", { className: "x56-sw-row" }, [h("span", { className: "x56-sw-t" }, [h("b", { text: T(title) }), sub ? h("small", { text: T(sub) }) : null]), sw(on, onChange)]);
    }
    var rulesCard = h("section", { className: "x56-apcard" }, [h("div", { className: "x56-apct" }, [xi("sliders", 16), h("b", { text: T("Sort these automatically") })]), h("p", { className: "x56-apsub", text: T("They go into labels and out of the way. Nothing is deleted.") })].concat(AP_RULES.map(function(r) {
      return srow(r[1], null, ap.rules[r[0]] !== false, function(v) {
        ap.rules[r[0]] = v;
        save();
      });
    })));
    var vipBox = h("div", { className: "x56-vips" });
    function vipList2() {
      return String(ap.vips || "").split(/\n/).map(function(x) {
        return x.trim();
      }).filter(Boolean);
    }
    function drawVips() {
      TK.clear(vipBox);
      vipList2().forEach(function(v) {
        vipBox.appendChild(h("span", { className: "x56-vip" }, [h("b", { "data-no-translate": "", text: v }), h("button", { type: "button", "aria-label": T("Remove"), onclick: function() {
          ap.vips = vipList2().filter(function(x) {
            return x !== v;
          }).join("\n");
          save();
          drawVips();
        } }, ["✕"])]));
      });
      var inp = h("input", { type: "text", className: "x56-vipin", placeholder: T("name@email.com or domain.com"), hidden: "hidden", "aria-label": T("Add a VIP") });
      var add = h("button", { type: "button", className: "x56-vipadd", onclick: function() {
        inp.hidden = false;
        add.hidden = true;
        inp.focus();
      } }, ["+ " + T("Add")]);
      inp.addEventListener("keydown", function(e) {
        if (e.key === "Enter" && inp.value.trim()) {
          ap.vips = vipList2().concat(inp.value.trim()).join("\n");
          save();
          drawVips();
        } else if (e.key === "Escape") {
          drawVips();
        }
      });
      vipBox.appendChild(add);
      vipBox.appendChild(inp);
    }
    drawVips();
    var vipCard = h("section", { className: "x56-apcard" }, [h("div", { className: "x56-apct" }, [xi("star", 16), h("b", { text: T("VIPs: always visible") })]), h("p", { className: "x56-apsub", text: T("Mail from these people is never sorted away.") }), vipBox]);
    var smartCard = h("section", { className: "x56-apcard" }, [h("div", { className: "x56-apct" }, [xi("bolt", 16), h("b", { text: T("Smart labels") })]), srow("Waiting on reply", "Threads the executive answered where nobody has replied yet. Clears when they reply.", ap.smart.waiting !== false, function(v) {
      ap.smart.waiting = v;
      persist();
    }), srow("FYI when only copied", "Emails where the executive is only copied.", ap.smart.ccfyi !== false, function(v) {
      ap.smart.ccfyi = v;
      persist();
    }), srow("Clear read FYI", "Read FYI mail leaves the inbox after a day.", ap.smart.archive !== false, function(v) {
      ap.smart.archive = v;
      persist();
    }), h("p", { className: "x56-apsub", text: T("Smart labels run from a small free Google script, in step 3. Gmail only.") })]);
    var moreCard = h("details", { className: "x56-apcard x56-apmore" }, [h("summary", {}, [h("b", { text: T("More options") }), h("span", { className: "small muted", text: " · " + T("domains and label names") })]), h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("The company's own domain(s)", ap.team, ch("team"), { rows: 2, placeholder: "acmebuilders.com" }), TK.field("Client domains", ap.clients, ch("clients"), { rows: 2, placeholder: "clientone.com\nclienttwo.com" }), TK.field("Vendors who send bills", ap.vendors, ch("vendors"), { rows: 2, placeholder: "billing@supplier.com\nutility.com" }), TK.field("Label names in", ap.lang, ch("lang"), { options: [["en", "English"], ["es", "Español"]] }), TK.field(ap.provider === "gmail" ? "Group labels under" : "Group folders under", ap.prefix, ch("prefix"), { placeholder: "Autopilot" })])]);
    var formCard = h("div", {}, [rulesCard, vipCard, smartCard, moreCard]);
    var first = (state.exec.name || "").trim().split(/\s+/)[0] || T("your executive"), who = ap.who || "me", step = TK._eaApStep || 1;
    var head = h("div", { className: "x56-aph" }, [h("span", { className: "x56-apic" }, [xi("plug", 20)]), h("div", {}, [h("h2", {}, [T("Set up") + " ", h("span", { user: true, text: first }), (isEs() ? "" : "'s ") + T("inbox")]), h("p", { className: "small muted", text: T("Answer a few questions. Puente builds the sort rules and you install them in minutes.") })])]);
    var stepper = h("nav", { className: "x56-apst", "aria-label": T("Steps") });
    function drawStepper() {
      TK.clear(stepper);
      [["Connect"], ["Choose what to sort"], ["Done"]].forEach(function(x, i) {
        var n = i + 1;
        if (i) stepper.appendChild(h("i", { className: "x56-apline" + (step > i ? " is-done" : "") }));
        stepper.appendChild(h("button", { type: "button", className: "x56-apstep" + (step === n ? " is-on" : "") + (step > n ? " is-done" : ""), onclick: function() {
          go(n);
        } }, [h("span", { className: "x56-apdot", text: step > n ? "✓" : String(n) }), h("b", { text: T(x[0]) })]));
      });
    }
    var s1 = h("div", { className: "x56-apcols" }), s1l = h("div", { className: "x56-apcol" }), s1r = h("div", { className: "x56-apcol x56-apright" });
    function acard(icon, title, kids) {
      return h("section", { className: "x56-apcard" }, [h("div", { className: "x56-apct" }, [xi(icon, 16), h("b", { text: T(title) })])].concat(kids));
    }
    function provider2(id, letter, color, title, sub) {
      return h("button", { type: "button", className: "x56-approv" + (ap.provider === id ? " is-on" : ""), onclick: function() {
        ap.provider = id;
        persist();
        go(2);
      } }, [h("span", { className: "x56-aplogo", style: "background:" + color, text: letter }), h("span", { className: "x56-aptx" }, [h("b", { text: T(title) }), h("small", { text: T(sub) })]), h("span", { className: "x56-aparrow", text: "→" })]);
    }
    s1l.appendChild(acard("plug", "Choose her email provider", [provider2("gmail", "G", "#2e70b2", "Use Gmail", "Gmail and Google Workspace"), provider2("outlook", "M", "#1d5c5a", "Use Outlook", "Outlook and Microsoft 365")]));
    function opt(val, title, sub) {
      return h("button", { type: "button", className: "x56-apopt" + (who === val ? " is-on" : ""), onclick: function() {
        ap.who = val;
        persist();
        TK.go("#ea/autopilot");
      } }, [h("i", { className: "x56-aprad" }), h("span", { className: "x56-aptx" }, [h("b", { text: T(title) }), h("small", { text: T(sub) })])]);
    }
    var whoKids = [opt("me", "I'm signed in as " + first + ", or have delegated access", "You install the rules yourself. It takes a few minutes."), opt("exec", first + " will do it herself", "Email the steps. It takes about two minutes.")];
    if (who === "exec") whoKids.push(h("div", { className: "x56-aplink" }, [h("span", { text: T("A short email, ready to send") }), h("button", { type: "button", className: "x56-apbtn", onclick: function() {
      TK.copyText(fill(askMsg()));
      TK.toast(T("Copied."), "ok");
    } }, [xi("copy", 13), h("b", { text: T("Copy email") })]), h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
      var sp = splitSubject(fill(askMsg()));
      location.href = "mailto:?subject=" + encodeURIComponent(sp.subject) + "&body=" + encodeURIComponent(sp.body);
    } }, [xi("mail", 13), h("b", { text: T("Email it") })])]));
    s1l.appendChild(acard("plug", "Who is setting it up?", whoKids));
    s1l.appendChild(h("button", { type: "button", className: "x56-aplink2", onclick: function() {
      go(3);
    } }, [T("Prefer the old way? Manual setup with a file or script") + " →"]));
    s1r.appendChild(acard("shield", "What Puente VA can and can't do", [h("b", { className: "x56-apcan", text: T("IT CAN") }), h("ul", { className: "x56-apul is-ok" }, ["Build sort rules from your answers", "Create labels (Gmail) or folders (Outlook) for them", "Give you a file or steps to install in about a minute"].map(function(x) {
      return h("li", {}, [h("i", { text: "✓" }), T(x)]);
    })), h("b", { className: "x56-apcan is-no", text: T("IT NEVER") }), h("ul", { className: "x56-apul is-no" }, ["Read, send, reply to or forward email", "Delete anything", "Connect to or use any Google or Microsoft account"].map(function(x) {
      return h("li", {}, [h("i", { text: "✕" }), T(x)]);
    })), h("div", { className: "x56-apctl" }, [h("b", { text: T("You stay in control") }), h("span", { text: T("Rules only move mail into labels or folders. Nothing is deleted and everything stays searchable.") })])]));
    s1r.appendChild(acard("eye", "What happens next", [h("p", { className: "x56-apnext", text: T("You answer a few questions, then get a file or steps to install. Always ask the executive before changing their inbox.") })]));
    s1.appendChild(s1l);
    s1.appendChild(s1r);
    var prev2 = h("div", { className: "x56-apcol x56-apright" }), sum3 = h("div", { className: "x56-apcol x56-apright" });
    function drawSum(rules) {
      [[prev2, "Step 3 · What you'll get", false], [sum3, "Step 3 · Your rules are ready", true]].forEach(function(t) {
        TK.clear(t[0]);
        var labels = rules.map(function(r) {
          return r.label;
        });
        t[0].appendChild(h("section", { className: "x56-apcard" + (t[2] ? " is-tint" : "") }, [h("div", { className: "x56-apct" }, [h("b", { text: T(t[1]) })]), h("div", { className: "x56-apstatus" }, [h("span", { className: "x56-apok", text: "✓" }), h("span", {}, [h("b", { text: rules.length + " " + T(rules.length === 1 ? "rule built" : "rules built") }), h("small", { text: (ap.provider === "gmail" ? "Gmail" : "Outlook") + " · " + T("ready to install") })])]), h("b", { className: "x56-apcap", text: T(ap.provider === "gmail" ? "LABELS TO CREATE" : "FOLDERS TO CREATE") }), h("div", { className: "x56-aplabels" }, labels.length ? labels.map(function(l) {
          return h("span", { className: "x56-aplab", "data-no-translate": "", text: (ap.prefix ? ap.prefix + "/" : "") + l });
        }) : [h("span", { className: "small muted", text: T("Turn something on to see the rules.") })]), t[2] ? h("div", { className: "x56-apacts" }, [h("a", { className: "x56-cta", href: "#ea/sweep" }, [h("b", { text: T("Open today's sweep") })])]) : null]));
      });
    }
    var s2 = h("div", { className: "x56-apcols" }, [h("div", { className: "x56-apcol" }, [formCard, h("div", { className: "x56-apnav" }, [h("button", { type: "button", className: "x56-apbtn", onclick: function() {
      go(1);
    } }, [h("b", { text: "← " + T("Back") })]), h("button", { type: "button", className: "x56-cta", onclick: function() {
      go(3);
    } }, [h("b", { text: T("Build my rules") + " →" })])])]), prev2]);
    var s3 = h("div", { className: "x56-apcols" }, [h("div", { className: "x56-apcol" }, [out, h("div", { className: "x56-apnav" }, [h("button", { type: "button", className: "x56-apbtn", onclick: function() {
      go(2);
    } }, [h("b", { text: "← " + T("Back") })])])]), sum3]);
    function go(n) {
      step = TK._eaApStep = n;
      drawStepper();
      s1.hidden = n !== 1;
      s2.hidden = n !== 2;
      s3.hidden = n !== 3;
      window.scrollTo(0, 0);
    }
    body.appendChild(head);
    body.appendChild(stepper);
    body.appendChild(s1);
    body.appendChild(s2);
    body.appendChild(s3);
    function draw() {
      TK.clear(out);
      var rules = apBuild(ap);
      drawSum(rules);
      var tb = h("tbody", {}, rules.map(function(r) {
        return h("tr", {}, [h("td", {}, [h("strong", { text: r.label })]), h("td", { className: "small", "data-no-translate": "", text: r.when }), h("td", { className: "small", text: r.then }), h("td", {}, [r.inbox ? h("span", { className: "tk-tag", text: T("Stays in inbox") }) : h("span", { className: "tk-tag tk-tag-new", text: T("Skips the inbox") })])]);
      }));
      out.appendChild(TK.card("The rules", [rules.length ? h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Label", "When an email…", "Then", ""].map(function(x) {
        return h("th", { text: x });
      }))]), tb])]) : h("p", { className: "muted small", text: "Add VIPs or domains, or tick something to sort, to see the rules." }), h("p", { className: "small muted", text: "VIPs are never moved out of the inbox, even if a newsletter or notification rule would match them." })]));
      if (!rules.length) return;
      if (ap.provider === "gmail") {
        var steps = ["On a computer, open Gmail signed in as the executive (or with delegated access).", "Settings (⚙) → See all settings → Filters and Blocked Addresses.", "At the bottom: Import filters → Choose file → pick the file you downloaded → Open file.", `Tick "Apply new filters to existing email" (optional, sorts what's already there) → Create filters.`, "Done. The labels appear on the left and Gmail sorts every new email from now on."];
        out.appendChild(TK.card("Install in Gmail", [h("div", { className: "tk-add-row", style: "margin:0 0 8px" }, [TK.btn("Download the Gmail filters file", function() {
          TK.download("inbox-autopilot-gmail-filters.xml", apGmailXml(rules));
        }, "btn btn-primary btn-sm")]), h("ol", { className: "small tk-ea-ol" }, steps.map(function(x) {
          return h("li", { text: T(x) });
        })), h("p", { className: "small muted", text: "Changed the answers later? In Gmail, delete the old filters that use the labels above, then import the new file, so nothing is doubled." })]));
        var sm = ap.smart;
        var smartBoxes = [["waiting", "Waiting on reply", "threads the executive answered where nobody has replied yet get a label; it comes off when they reply"], ["ccfyi", "FYI when only CC'd", "emails where the executive is only copied get the FYI label"], ["archive", "Clear read FYI", "FYI emails already read leave the inbox after a day"]].map(function(x) {
          var cb = h("input", { type: "checkbox", checked: sm[x[0]] !== false });
          cb.addEventListener("change", function() {
            sm[x[0]] = cb.checked;
            persist();
          });
          return h("label", { className: "tk-check" }, [cb, h("span", {}, [h("strong", { text: T(x[1]) }), h("span", { className: "small muted", text: " · " + T(x[2]) })])]);
        });
        out.appendChild(h("details", { className: "tk-card tk-fold" }, [h("summary", { className: "tk-fold-head" }, [h("span", { className: "tk-card-title", text: T("Optional: smart sorter for Gmail") }), h("span", { className: "tk-fold-sum", text: T("things filters can't do") })]), h("p", { className: "small", text: "A small script that runs in the executive's own Google account every 15 minutes (free, Google Apps Script). Puente never sees their email." }), h("div", {}, smartBoxes), h("div", { className: "tk-add-row" }, [TK.btn("Copy the script", function() {
          TK.copyText(apScript(ap));
        }, "btn btn-primary btn-sm")]), h("ol", { className: "small tk-ea-ol" }, ["Signed in as the executive, open script.google.com → New project.", "Delete what's there, paste the script, and press Save (💾).", 'Choose the function "setup" at the top and press Run.', `Google asks for permission. Because it's your own script, it shows "Google hasn't verified this app": press Advanced → Go to the project → Allow.`, "Done. It runs every 15 minutes. To stop it: Triggers (⏰) on the left → delete the trigger."].map(function(x) {
          return h("li", { text: T(x) });
        }))]));
      } else {
        var lines2 = apOutlookSteps(ap, rules);
        out.appendChild(TK.card("Install in Outlook", [h("ol", { className: "small tk-ea-ol" }, ["Outlook on the web: Settings (⚙) → Mail → Rules → + Add new rule. (Outlook desktop: Home → Rules → Manage Rules & Alerts → New Rule.)", 'Create the folders first: right-click Inbox → Create new subfolder. Make a folder named "' + (ap.prefix || "Autopilot") + '" and the folders below inside it.', 'Add each rule below, in this order. On the VIP rule tick "Stop processing more rules".', "Turn on Focused Inbox too: Settings → Mail → Layout → Focused Inbox."].map(function(x) {
          return h("li", { text: T(x) });
        })), h("pre", { className: "tk-mail", "data-no-translate": "", text: lines2 }), h("div", { className: "tk-add-row" }, [TK.btn("Copy the rules", function() {
          TK.copyText(lines2);
        }, "btn btn-primary btn-sm")])]));
      }
      var ask = askMsg();
      ;
      out.appendChild(TK.card("Ask the executive", [h("p", { className: "small", text: "Always get the executive's OK before changing their inbox. This message explains it in two lines." }), highlighted(ask), sendRow(function() {
        return fill(ask);
      })]));
    }
    draw();
    go(step);
  }, contacts: function(body) {
    var TYPES = [["Client", 30], ["Prospect", 14], ["Vendor", 90], ["Partner", 60], ["Investor", 90], ["Team", 0], ["Personal", 180]];
    var cadence = function(type) {
      var x = TYPES.filter(function(t) {
        return t[0] === type;
      })[0];
      return x ? x[1] : 30;
    };
    var cf = state.contactFilter = state.contactFilter || { q: "", type: "", due: false };
    var addDays = function(n) {
      var d = /* @__PURE__ */ new Date();
      d.setDate(d.getDate() + n);
      return d.toISOString().slice(0, 10);
    };
    var all = state.contacts;
    var due = all.filter(function(c) {
      return c.next && TK.daysFrom(c.next) <= 0;
    });
    var cold = all.filter(function(c) {
      return c.last && TK.daysFrom(c.last) < -60;
    });
    body.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Contacts", String(all.length), TYPES.map(function(t) {
      var n = all.filter(function(c) {
        return c.type === t[0];
      }).length;
      return n ? n + " " + T(t[0]).toLowerCase() : "";
    }).filter(Boolean).slice(0, 3).join(" · ")), TK.stat("Due to contact", String(due.length), T("next touch is today or past"), due.length ? "tk-warn" : null), TK.stat("Gone quiet", String(cold.length), T("no contact in 60+ days"))]));
    var rows = all.filter(function(c) {
      if (cf.type && c.type !== cf.type) return false;
      if (cf.due && !(c.next && TK.daysFrom(c.next) <= 0)) return false;
      return !cf.q || [c.name, c.company, c.email, c.title, c.notes].join(" ").toLowerCase().indexOf(cf.q) !== -1;
    }).sort(function(a, b) {
      return String(a.next || "9999").localeCompare(String(b.next || "9999")) || String(a.name).localeCompare(String(b.name));
    });
    var tb = h("tbody");
    if (!rows.length) tb.appendChild(h("tr", {}, [h("td", { colspan: "10", className: "muted small", text: all.length ? "No contacts match." : "No contacts yet. Add the executive's key clients, vendors and partners, or import them from HubSpot, Google Contacts or Outlook." })]));
    rows.forEach(function(c) {
      function cell(key, o) {
        return h("td", {}, [TK.cell(c[key], function(v) {
          c[key] = v;
          persist();
          if (o && o.redraw) TK.go("#ea/contacts");
        }, o)]);
      }
      var phone = String(c.phone || "").replace(/[^\d+]/g, "");
      var acts = h("div", { className: "tk-ea-cacts" }, [c.email ? h("a", { className: "btn-link small", href: "https://mail.google.com/mail/?view=cm&fs=1&to=" + encodeURIComponent(c.email), target: "_blank", rel: "noopener", title: T("Write in Gmail"), text: "✉" }) : null, phone ? h("a", { className: "btn-link small", href: "https://wa.me/" + phone.replace(/^\+/, ""), target: "_blank", rel: "noopener", title: "WhatsApp", text: "☏" }) : null, h("button", { type: "button", className: "btn-link small", title: T("Mark as contacted today and set the next touch"), text: "✓ " + T("Contacted"), onclick: function() {
        c.last = TK.today();
        var n = c.every !== void 0 && c.every !== "" ? TK.num(c.every) : cadence(c.type);
        c.next = n > 0 ? addDays(n) : "";
        persist();
        TK.go("#ea/contacts");
      } }), h("button", { type: "button", className: "btn-link small", title: T("Add a follow-up for this person"), text: "→ " + T("Follow-up"), onclick: function() {
        state.follow.push({ id: TK.uid(), what: T("Get back to") + " " + (c.name || c.company || ""), who: [c.name, c.company].filter(Boolean).join(", "), owner: "mine", due: c.next || addDays(2), status: "Open" });
        persist();
        TK.toast(T("Added to Follow-ups."), "ok");
      } })]);
      var late = c.next && TK.daysFrom(c.next) <= 0;
      tb.appendChild(h("tr", { className: late ? "tk-ea-due" : null }, [cell("name", { label: "Name" }), cell("company", { label: "Company" }), cell("type", { label: "Type", options: [["", "—"]].concat(TYPES.map(function(t) {
        return [t[0], T(t[0])];
      })) }), cell("email", { label: "Email", type: "email" }), cell("phone", { label: "Phone" }), cell("lang", { label: "Language", options: [["", "—"], ["EN", "EN"], ["ES", "ES"], ["EN/ES", "EN/ES"]] }), cell("last", { label: "Last contacted", type: "date" }), cell("next", { label: "Next touch", type: "date", redraw: true }), cell("notes", { label: "Notes", placeholder: T("Kids' names, last topic, preferences…") }), h("td", {}, [acts, h("button", { type: "button", className: "tk-x", "aria-label": T("Remove row"), text: "×", onclick: function() {
        if (!TK.confirmDelete(c.name || T("this contact"))) return;
        state.contacts.splice(state.contacts.indexOf(c), 1);
        persist();
        TK.go("#ea/contacts");
      } })])]));
    });
    var search = TK.filterBox("Find a contact", function(q) {
      cf.q = q;
      persist();
      TK.go("#ea/contacts");
      setTimeout(function() {
        var i = document.querySelector(".tk-ea-contacts .tk-filter");
        if (i) {
          i.focus();
          i.value = q;
        }
      }, 0);
    });
    search.value = cf.q;
    var dueBox = h("input", { type: "checkbox", checked: !!cf.due });
    dueBox.addEventListener("change", function() {
      cf.due = dueBox.checked;
      persist();
      TK.go("#ea/contacts");
    });
    body.appendChild(TK.barCard("Contacts", [search, TK.cell(cf.type, function(v) {
      cf.type = v;
      persist();
      TK.go("#ea/contacts");
    }, { label: "Type", options: [["", T("All types")]].concat(TYPES.map(function(t) {
      return [t[0], T(t[0])];
    })) }), h("label", { className: "small tk-ea-inline" }, [dueBox, T("Due only")]), TK.btn("+ Add contact", function() {
      state.contacts.push({ id: TK.uid(), name: "", company: "", type: "Client", email: "", phone: "", lang: "", last: "", next: "", notes: "" });
      cf.q = "";
      cf.type = "";
      cf.due = false;
      persist();
      TK.go("#ea/contacts");
    }, "btn btn-primary btn-sm")], [TK.about(`Keep the executive's key people here: when you last spoke and when to reach out next. "Contacted" sets the next touch by type (clients every 30 days, prospects 14, vendors and investors 90, partners 60). People due show in the daily brief. Import from HubSpot, Google Contacts or Outlook, and export back to HubSpot.`), h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Name", "Company", "Type", "Email", "Phone", "Language", "Last contacted", "Next touch", "Notes", ""].map(function(x) {
      return h("th", { text: x });
    }))]), tb])]), h("div", { className: "tk-add-row" }, [TK.btn("Import CSV (HubSpot, Google, Outlook)", function() {
      importContacts();
    }), TK.btn("Export for HubSpot (CSV)", function() {
      var stage = { Client: "customer", Prospect: "lead", Partner: "other", Vendor: "other", Investor: "other", Personal: "other", Team: "other" };
      TK.download("contacts-hubspot.csv", TK.csv([["First Name", "Last Name", "Email", "Phone Number", "Company Name", "Job Title", "Lifecycle Stage", "Preferred language", "Last Contacted", "Next Follow-up", "Notes"]].concat(all.map(function(c) {
        var parts = String(c.name || "").trim().split(/\s+/), first = parts.shift() || "";
        return [first, parts.join(" "), c.email || "", c.phone || "", c.company || "", c.title || "", stage[c.type] || "", c.lang === "ES" ? "Spanish" : c.lang === "EN" ? "English" : "", c.last || "", c.next || "", c.notes || ""];
      }))));
    })]), h("p", { className: "small muted", text: "HubSpot: Contacts → Export (CSV), then import that file here. To send them back: Contacts → Import → File from computer → choose this CSV. Google Contacts and Outlook exports work the same way." })]));
    body.lastChild.classList.add("tk-ea-contacts");
    function importContacts() {
      var inp = h("input", { type: "file", accept: ".csv,text/csv" });
      inp.addEventListener("change", function() {
        var file = inp.files && inp.files[0];
        if (!file) return;
        if (file.size > 3 * 1024 * 1024) {
          TK.toast(T("That file is too big."), "error");
          return;
        }
        var rd = new FileReader();
        rd.onload = function() {
          var res = csvToContacts(String(rd.result || ""));
          if (!res.length) {
            TK.toast(T("No contacts found in that file. Check that it has a header row with names or emails."), "error");
            return;
          }
          var key = function(c) {
            return (c.email || "").toLowerCase() || String(c.name).toLowerCase() + "|" + String(c.company).toLowerCase();
          };
          var have = {};
          state.contacts.forEach(function(c) {
            have[key(c)] = c;
          });
          var added = 0, updated = 0;
          res.forEach(function(c) {
            var old = have[key(c)];
            if (old) {
              Object.keys(c).forEach(function(k) {
                if (c[k] && !old[k]) old[k] = c[k];
              });
              updated++;
              return;
            }
            c.id = TK.uid();
            state.contacts.push(c);
            have[key(c)] = c;
            added++;
          });
          if (state.contacts.length > 2e3) {
            state.contacts.length = 2e3;
            TK.toast(T("Kept the first 2,000 contacts."), "error");
          }
          persist();
          TK.toast(added + " " + T("added") + " · " + updated + " " + T("already here (filled in blanks)"), "ok");
          TK.go("#ea/contacts");
        };
        rd.readAsText(file);
      });
      inp.click();
    }
  }, ops: function(body) {
    var FREQ = [["weekly", "Every week", 7], ["biweekly", "Every 2 weeks", 14], ["monthly", "Every month", 0], ["quarterly", "Every 3 months", 0], ["yearly", "Every year", 0], ["once", "One time", 0]];
    var OCATS = ["Reports", "Money & payroll", "Renewals & deadlines", "Board & investors", "Office & tools", "Personal", "Other"];
    function nextDate(iso, freq) {
      var d = /* @__PURE__ */ new Date((iso || TK.today()) + "T12:00:00");
      if (freq === "weekly") d.setDate(d.getDate() + 7);
      else if (freq === "biweekly") d.setDate(d.getDate() + 14);
      else if (freq === "monthly") d.setMonth(d.getMonth() + 1);
      else if (freq === "quarterly") d.setMonth(d.getMonth() + 3);
      else if (freq === "yearly") d.setFullYear(d.getFullYear() + 1);
      return d.toISOString().slice(0, 10);
    }
    function weekday(n) {
      var d = /* @__PURE__ */ new Date();
      d.setDate(d.getDate() + ((n - d.getDay() + 7) % 7 || 7));
      return d.toISOString().slice(0, 10);
    }
    function firstOfMonth(day) {
      var d = /* @__PURE__ */ new Date();
      d.setMonth(d.getMonth() + 1, day);
      return d.toISOString().slice(0, 10);
    }
    var STARTER = [["Send the weekly report (calendar, wins, open items)", "weekly", weekday(5), "Reports", "mine"], ["Walk through next week's calendar with the executive", "weekly", weekday(5), "Reports", "exec"], ["Monthly expense report and receipts", "monthly", firstOfMonth(1), "Money & payroll", "mine"], ["Payroll prep: hours and changes to the bookkeeper", "biweekly", weekday(4), "Money & payroll", "mine"], ["Check upcoming renewals (insurance, licenses, domains, software)", "monthly", firstOfMonth(5), "Renewals & deadlines", "mine"], ["Quarterly board / investor update prep", "quarterly", firstOfMonth(10), "Board & investors", "mine"], ["Review software subscriptions and cancel unused ones", "quarterly", firstOfMonth(15), "Office & tools", "mine"], ["Birthdays and anniversaries this month: gifts and cards", "monthly", firstOfMonth(1), "Personal", "mine"]];
    var all = state.ops, today = TK.today();
    var groups = [["Overdue", function(o) {
      return o.next && o.next < today;
    }], ["Due this week", function(o) {
      return o.next && o.next >= today && TK.daysFrom(o.next) <= 7;
    }], ["Later", function(o) {
      return !o.next || TK.daysFrom(o.next) > 7;
    }]];
    body.appendChild(h("div", { className: "tk-stats" }, groups.map(function(g, i) {
      var n = all.filter(g[1]).length;
      return TK.stat(g[0], String(n), "", i === 0 && n ? "tk-warn" : null);
    })));
    var wrap = h("div");
    groups.forEach(function(g) {
      var list = all.filter(g[1]).sort(function(a, b) {
        return String(a.next || "9999").localeCompare(String(b.next || "9999"));
      });
      if (!list.length) return;
      wrap.appendChild(h("p", { className: "tk-label", style: "margin:12px 0 4px", text: T(g[0]) + " (" + list.length + ")" }));
      var tb = h("tbody");
      list.forEach(function(o) {
        function cell(key, opt) {
          return h("td", {}, [TK.cell(o[key], function(v) {
            o[key] = v;
            persist();
            if (opt && opt.redraw) TK.go("#ea/ops");
          }, opt)]);
        }
        tb.appendChild(h("tr", { className: g[0] === "Overdue" ? "tk-ea-due" : null }, [cell("what", { label: "Task" }), cell("freq", { label: "Repeats", options: FREQ.map(function(f) {
          return [f[0], T(f[1])];
        }) }), cell("next", { label: "Next due", type: "date", redraw: true }), cell("cat", { label: "Area", options: OCATS.map(function(x) {
          return [x, T(x)];
        }) }), cell("owner", { label: "Who", options: [["mine", T("Me")], ["exec", T("The executive")], ["other", T("Someone else")]] }), h("td", { className: "small muted", text: o.lastDone ? T("Last done") + " " + TK.fmtDay(o.lastDone) : "" }), h("td", {}, [h("button", { type: "button", className: "btn btn-secondary btn-sm", text: "✓ " + T("Done"), onclick: function() {
          o.lastDone = today;
          if (o.freq === "once") {
            state.ops.splice(state.ops.indexOf(o), 1);
          } else {
            var n = o.next || today;
            do {
              n = nextDate(n, o.freq);
            } while (n <= today);
            o.next = n;
          }
          persist();
          TK.toast(o.freq === "once" ? T("Done.") : T("Done. Next one on") + " " + TK.fmtDay(o.next), "ok");
          TK.go("#ea/ops");
        } }), h("button", { type: "button", className: "tk-x", "aria-label": T("Remove row"), text: "×", onclick: function() {
          state.ops.splice(state.ops.indexOf(o), 1);
          persist();
          TK.go("#ea/ops");
        } })])]));
      });
      wrap.appendChild(h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Task", "Repeats", "Next due", "Area", "Who", "", ""].map(function(x) {
        return h("th", { text: x });
      }))]), tb])]));
    });
    if (!all.length) wrap.appendChild(h("p", { className: "tk-empty", text: "No routine tasks yet. Start with the common ones and change them to fit this executive." }));
    body.appendChild(TK.barCard("Operations", [!all.length ? TK.btn("Add common routines", function() {
      STARTER.forEach(function(x) {
        state.ops.push({ id: TK.uid(), what: T(x[0]), freq: x[1], next: x[2], cat: x[3], owner: x[4] });
      });
      persist();
      TK.go("#ea/ops");
    }) : null, TK.btn("+ Add task", function() {
      state.ops.push({ id: TK.uid(), what: "", freq: "monthly", next: today, cat: "Reports", owner: "mine" });
      persist();
      TK.go("#ea/ops");
    }, "btn btn-primary btn-sm")], [TK.about(`The routines that keep the executive's business and life running: weekly reports, payroll prep, expense reports, renewals, board updates. "Done" moves the task to its next date, and tasks due today or overdue show in the daily brief.`), wrap, all.length ? h("div", { className: "tk-add-row" }, [TK.btn("Download CSV", function() {
      TK.download("routine-tasks.csv", TK.csv([["Task", "Repeats", "Next due", "Area", "Who", "Last done"]].concat(all.map(function(o) {
        return [o.what, o.freq, o.next || "", o.cat || "", o.owner || "", o.lastDone || ""];
      }))));
    }, "btn-link")]) : null]));
  }, follow: function(body) {
    var filter = state.followFilter || "open";
    var chips = h("nav", { className: "tk-chips" }, [["open", "Open"], ["mine", "Waiting on me"], ["exec", "Waiting on the executive"], ["other", "Waiting on others"], ["done", "Done"], ["all", "All"]].map(function(f) {
      return h("a", { href: "#ea/follow", "aria-current": f[0] === filter ? "page" : null, text: f[1], onclick: function(e) {
        e.preventDefault();
        state.followFilter = f[0];
        persist();
        TK.go("#ea/follow");
      } });
    }));
    body.appendChild(chips);
    var table = h("table", { className: "tk-table" });
    table.appendChild(h("thead", {}, [h("tr", {}, ["What", "Who", "Waiting on", "Due", "Status", "", ""].map(function(x) {
      return h("th", { text: x });
    }))]));
    var tb = h("tbody");
    var rows = state.follow.filter(function(f) {
      if (filter === "all") return true;
      if (filter === "done") return f.status === "Done";
      if (f.status === "Done") return false;
      return filter === "open" || f.owner === filter;
    }).sort(function(a, b) {
      return String(a.due || "9999").localeCompare(String(b.due || "9999"));
    });
    if (!rows.length) tb.appendChild(h("tr", {}, [h("td", { colspan: "7", className: "muted small", text: "Nothing here." })]));
    rows.forEach(function(f) {
      tb.appendChild(h("tr", {}, [h("td", {}, [TK.cell(f.what, function(v) {
        f.what = v;
        persist();
      }, { label: "What" })]), h("td", {}, [TK.cell(f.who, function(v) {
        f.who = v;
        persist();
      }, { label: "Who", placeholder: T("Person or company") })]), h("td", {}, [TK.cell(f.owner || "other", function(v) {
        f.owner = v;
        persist();
      }, { label: "Waiting on", options: [["mine", T("Me")], ["exec", T("The executive")], ["other", T("Someone else")]] })]), h("td", {}, [TK.cell(f.due, function(v) {
        f.due = v;
        persist();
        TK.go("#ea/follow");
      }, { label: "Due", type: "date" })]), h("td", {}, [TK.cell(f.status || "Open", function(v) {
        f.status = v;
        persist();
        TK.go("#ea/follow");
      }, { label: "Status", options: [["Open", T("Open")], ["Waiting", T("Waiting")], ["Done", T("Done")]] })]), h("td", {}, [f.status !== "Done" ? dueBadge(f.due) : null]), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": "Remove row", text: "×", onclick: function() {
        state.follow.splice(state.follow.indexOf(f), 1);
        persist();
        TK.go("#ea/follow");
      } })])]));
    });
    table.appendChild(tb);
    body.appendChild(h("div", { className: "tk-add-row", style: "margin:12px 0" }, [TK.btn("+ Add follow-up", function() {
      state.follow.push({ id: TK.uid(), what: "", who: "", owner: "other", due: TK.today(), status: "Open" });
      state.followFilter = "open";
      persist();
      TK.go("#ea/follow");
    }, "btn btn-primary btn-sm"), TK.btn("Download CSV", function() {
      TK.download("follow-ups.csv", TK.csv([["What", "Who", "Waiting on", "Due", "Status"]].concat(state.follow.map(function(f) {
        return [f.what, f.who, f.owner, f.due, f.status];
      }))));
    })]));
    body.appendChild(h("div", { className: "tk-scroll" }, [table]));
    body.appendChild(h("p", { className: "tk-tip", text: "Every promise in an email or meeting becomes a row: what, who, and a date. Action items from meeting minutes can be sent here in one click." }));
  }, profile: function(body) {
    var ex = state.exec;
    function f(label, key, o) {
      return TK.field(label, ex[key], function(v) {
        ex[key] = v;
        persist();
      }, o);
    }
    var GROUPS = profileGroups();
    body.appendChild(TK.card("Avatar", [avatarEditor(state, function() {
      var who = document.querySelector(".tk-ea-who .tk-ea-av");
      if (who) who.replaceWith(avatar(state, 40));
    }), h("p", { className: "small muted", text: "Pick a color, or upload a photo of the executive. The photo is shrunk to a small square and saved with this client." })]));
    body.appendChild(h("p", { className: "tk-tip", text: "This is the executive's operating manual: how they like to work. Fill it in during your first week and keep adding to it. Every other tool uses the name, time zone and hours." }));
    GROUPS.forEach(function(g) {
      body.appendChild(TK.card(g[0], [h("div", { className: "tk-form" }, g[1])]));
    });
    body.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Remove this client", function() {
      if (!window.confirm(T("Remove this client and everything saved for them (profile, inbox, meetings, travel, follow-ups)? This can't be undone."))) return;
      TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(state.id), { method: "DELETE" }).catch(function() {
      });
      TK.api("/api/toolkit/ea-ext/" + encodeURIComponent(state.id), { method: "DELETE" }).catch(function() {
      });
      doc.execs.splice(doc.execs.indexOf(state), 1);
      select(null);
      persist();
      TK.go("#ea");
    }, "btn-link btn-link-danger")]));
    var printable = h("div", { className: "tk-print tk-print-only", "data-no-translate": "" });
    printable.appendChild(h("h2", { text: (ex.name || "Executive") + " · Operating manual" }));
    GROUPS.forEach(function(g) {
      var rows = g[1].map(function(lab) {
        var k = lab.querySelector(".tk-label").textContent, inp = lab.querySelector("input,select,textarea");
        return [k, inp && inp.tagName === "SELECT" ? inp.options[inp.selectedIndex].text : inp && inp.value];
      }).filter(function(r) {
        return r[1];
      });
      if (!rows.length) return;
      printable.appendChild(h("h3", { text: g[0] }));
      rows.forEach(function(r) {
        printable.appendChild(h("p", { style: "margin:2px 0" }, [h("strong", { text: r[0] + ": " }), r[1]]));
      });
    });
    body.appendChild(printable);
    body.appendChild(h("div", { className: "tk-add-row" }, [TK.btn("Print the manual", function() {
      TK.flush();
      TK.go("#ea/profile");
      setTimeout(printNow, 100);
    })]));
  }, templates: function(body, current) {
    var L = state.tplLang || (window.PVLang && PVLang.lang === "es" ? "es" : "en");
    body.appendChild(h("div", { className: "tk-add-row", style: "margin:0 0 12px" }, [h("span", { className: "tk-label", text: "Write in" }), TK.cell(L, function(v) {
      state.tplLang = v;
      persist();
      TK.go("#ea/templates" + (current ? "/" + current : ""));
    }, { label: "Template language", options: [["en", "English"], ["es", "Español"]] })]));
    var t = TEMPLATES.filter(function(x) {
      return x.id === current;
    })[0];
    if (t) {
      var pre = highlighted(t[L]);
      body.appendChild(TK.card(t.name, [pre, sendRow(function() {
        return pre.textContent;
      }, { noCopy: true }), h("div", { className: "tk-add-row" }, [TK.btn("Copy", function() {
        TK.copyText(pre.textContent);
      }, "btn btn-primary btn-sm"), TK.btn("Copy both languages", function() {
        TK.copyText(fill(t.en) + "\n\n— — —\n\n" + fill(t.es));
      }), t.id === "request" || t.id === "resched" ? h("a", { className: "btn-link", href: "#ea/findtime", text: T("Find free times first") + " →" }) : null, h("a", { className: "btn-link", href: "#ea/templates", text: T("All templates") })]), h("p", { className: "small muted", text: `Highlighted [brackets] still need your details. The executive's name and yours come from the Executive profile and your account. "Open in" starts a new message in that app with this text; nothing is sent until you press Send there.` })]));
    }
    var listBox = h("div", { className: "tk-list" });
    TEMPLATES.forEach(function(x) {
      listBox.appendChild(h("a", { className: "tk-row-link", style: "margin-bottom:6px", href: "#ea/templates/" + x.id, "aria-current": x.id === current ? "page" : null }, [h("strong", { text: x.name }), h("span", { className: "small muted", text: "EN · ES" })]));
    });
    body.appendChild(TK.card("EA templates", [listBox]));
  } };
  function firstNumber(s, dflt) {
    var m = String(s || "").match(/\d+/);
    return m ? +m[0] : dflt;
  }
  function timeIn24(ms, zone) {
    return new Date(ms).toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false });
  }
  function findSlots(f) {
    var ex = state.exec, zone = ex.zone, len = Math.max(10, TK.num(f.len) || 30), pad = Math.max(0, firstNumber(ex.buffer, 10)) * 6e4;
    var startH = hm(ex.start, "09:00"), endH = hm(ex.end, "17:00");
    var busy = [];
    state.meetings.forEach(function(m) {
      var t = meetingTimes(m);
      if (t) busy.push([t.s, t.e]);
    });
    extEvents(state).forEach(function(e2) {
      if (!e2.allDay && e2.busy !== false) busy.push([e2.start, e2.end]);
    });
    var soonest = Date.now() + 2 * 36e5, found = [], workdays = 0;
    var d = /* @__PURE__ */ new Date(isoIn(Date.now(), zone) + "T12:00:00Z");
    for (var i = 0; i < 30; i++) {
      d.setUTCDate(d.getUTCDate() + 1);
      var iso = d.toISOString().slice(0, 10), wd = d.getUTCDay();
      if (wd === 0 || wd === 6) continue;
      if (++workdays > (TK.num(f.days) || 5)) break;
      for (var mins = Math.ceil(startH * 60 / 30) * 30; mins + len <= endH * 60; mins += 30) {
        var s = toUtc(iso, String(Math.floor(mins / 60)).padStart(2, "0") + ":" + String(mins % 60).padStart(2, "0"), zone);
        if (s === null || s < soonest) continue;
        var e = s + len * 6e4;
        if (busy.some(function(b) {
          return s < b[1] + pad && b[0] - pad < e;
        })) continue;
        if (f.theirHours && f.zone && f.zone !== zone) {
          var h1 = hourIn(s, f.zone), h2 = hourIn(e - 6e4, f.zone);
          if (h1 < 8 || h2 >= 18) continue;
        }
        found.push({ s, e, day: iso });
      }
    }
    var want = Math.max(1, Math.min(8, TK.num(f.count) || 3)), picked = [], usedDay = {}, n = 0;
    var targets = [startH + 1, startH + 5, startH + 2, endH - 1.5, startH + 0.5, startH + 4];
    var days = [];
    found.forEach(function(x) {
      if (days.indexOf(x.day) === -1) days.push(x.day);
    });
    days.forEach(function(day) {
      if (picked.length >= want) return;
      var opts = found.filter(function(x) {
        return x.day === day;
      }), goal = targets[n++ % targets.length];
      var best = opts.reduce(function(b, x) {
        var hx = hourIn(x.s, zone);
        return !b || Math.abs(hx - goal) < b.d ? { x, d: Math.abs(hx - goal) } : b;
      }, null);
      if (best) {
        picked.push(best.x);
        usedDay[day] = 1;
      }
    });
    found.forEach(function(x) {
      if (picked.length < want && picked.indexOf(x) === -1 && !picked.some(function(p) {
        return Math.abs(p.s - x.s) < 2 * 36e5;
      })) picked.push(x);
    });
    return picked.sort(function(a, b) {
      return a.s - b.s;
    });
  }
  function zoneAbbr(ms, zone) {
    try {
      return new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" }).formatToParts(new Date(ms)).filter(function(p) {
        return p.type === "timeZoneName";
      })[0].value;
    } catch (e) {
      return zone;
    }
  }
  function slotText(x, f, L) {
    var ex = state.exec, loc = L === "es" ? "es" : "en-US", them = f.zone || ex.zone;
    var fmt = function(ms, zone, o) {
      return new Date(ms).toLocaleString(loc, Object.assign({ timeZone: zone }, o));
    };
    var main = fmt(x.s, them, { weekday: "long", month: "long", day: "numeric" }) + (L === "es" ? ", " : " at ") + fmt(x.s, them, { hour: "numeric", minute: "2-digit" }) + " " + zoneAbbr(x.s, them);
    return them !== ex.zone ? main + " (" + fmt(x.s, ex.zone, { hour: "numeric", minute: "2-digit" }) + " " + zoneAbbr(x.s, ex.zone) + ")" : main;
  }
  function findTimesCard() {
    var f = state.finder = state.finder || { len: firstNumber(state.exec.lengths, 30), days: 5, count: 3, zone: state.exec.zone, theirHours: true, lang: "en", topic: "", contact: "" };
    var list = h("div"), msg = h("textarea", { rows: 9, className: "tk-ea-msg", "aria-label": T("Message"), "data-no-translate": "" });
    var slots = [];
    function message() {
      var ex = state.exec, me = (doc.myName || TK.me().user.full_name || "").trim(), first = (ex.name || "").split(" ")[0] || "[Executive First Name]";
      var opts = slots.map(function(x) {
        return "- " + slotText(x, f, f.lang);
      }).join("\n");
      if (f.lang === "es") return "Asunto: " + (f.topic ? "Reunión: " + f.topic : "Horarios para reunirnos") + "\n\nHola" + (f.contact ? ", " + f.contact : "") + ":\n\n" + (me ? "Soy " + me + ", asistente de " + (ex.name || first) + ". " : "") + first + " quisiera reunirse " + (f.topic ? "para hablar sobre " + f.topic + ", " : "") + "unos " + f.len + " minutos. ¿Le funciona alguno de estos horarios?\n\n" + opts + "\n\nEn cuanto me confirme, le envío la invitación con el enlace.\n\nGracias,\n" + (me || "[My Name]") + (ex.name ? "\nAsistente de " + ex.name : "");
      return "Subject: " + (f.topic ? "Meeting request: " + f.topic : "Times to meet") + "\n\nHi" + (f.contact ? " " + f.contact : "") + ",\n\n" + (me ? "I'm " + me + ", assistant to " + (ex.name || first) + ". " : "") + first + " would like to meet " + (f.topic ? "about " + f.topic + " " : "") + "for about " + f.len + " minutes. Would one of these times work for you?\n\n" + opts + "\n\nOnce you confirm, I'll send a calendar invite with the link.\n\nThank you,\n" + (me || "[My Name]") + (ex.name ? "\nAssistant to " + ex.name + (ex.title ? ", " + ex.title : "") : "");
    }
    function run() {
      slots = findSlots(f);
      TK.clear(list);
      if (!slots.length) {
        list.appendChild(h("p", { className: "tk-late-text small", text: T("No free times found. Try more days, a shorter meeting, or untick “Only their working hours”.") }));
        msg.value = "";
        return;
      }
      list.appendChild(h("ul", { className: "tk-ea-slots", "data-no-translate": "" }, slots.map(function(x) {
        return h("li", { text: slotText(x, f, f.lang) });
      })));
      msg.value = message();
    }
    function ch(key) {
      return function(v) {
        f[key] = v;
        persist();
        run();
      };
    }
    var theirBox = h("input", { type: "checkbox", checked: !!f.theirHours });
    theirBox.addEventListener("change", function() {
      f.theirHours = theirBox.checked;
      persist();
      run();
    });
    var card = TK.card("Find free times and propose them", [h("p", { className: "small muted", text: "Finds open times in the executive's working hours, skipping their meetings (and their real calendar, when connected) with the buffer from the Executive profile, then writes the message for you." }), h("div", { className: "tk-form tk-form-compact tk-form-flush" }, [TK.field("Topic", f.topic, ch("topic"), { placeholder: T("e.g. proposal review") }), TK.field("Who you're writing to", f.contact, ch("contact"), { placeholder: T("First name") }), TK.field("Their time zone", f.zone, ch("zone"), { options: zoneOptions([f.zone]) }), TK.field("Meeting length (min)", f.len, ch("len"), { type: "number" }), TK.field("Look ahead (working days)", f.days, ch("days"), { type: "number" }), TK.field("How many options", f.count, ch("count"), { type: "number" }), TK.field("Write in", f.lang, ch("lang"), { options: [["en", "English"], ["es", "Español"]] }), h("label", { className: "tk-field tk-ea-inline" }, [theirBox, h("span", { text: T("Only their working hours (8 am–6 pm)") })])]), list, msg, sendRow(function() {
      return msg.value;
    }), h("div", { className: "tk-add-row" }, [TK.btn("Hold these times on the calendar", function() {
      if (!slots.length) return;
      slots.forEach(function(x) {
        var n = newMeeting(isoIn(x.s, state.exec.zone));
        n.time = timeIn24(x.s, state.exec.zone);
        n.dur = TK.num(f.len) || 30;
        n.who = f.contact || "";
        n.title = T("HOLD") + ": " + (f.topic || T("meeting")) + (f.contact ? " · " + f.contact : "");
        n.notes = T("Tentative hold. Delete the other holds once a time is confirmed.");
      });
      persist();
      TK.toast(T("Holds added. Delete the extra ones once a time is confirmed."), "ok");
      TK.go("#ea/meetings");
    })])], "tk-ea-find");
    run();
    loadExt(state).then(run);
    return card;
  }
  var calMonth = null;
  function meetingDay(m) {
    var t = meetingTimes(m);
    return t ? isoIn(t.s, state.exec.zone) : m.date;
  }
  function hols(date) {
    return window.PVHolidays ? PVHolidays.on(date, state.holidays || ["US", "PH"]) : [];
  }
  function newMeeting(date) {
    var n = { id: TK.uid(), title: "", date: date || TK.today(), time: "10:00", dur: 30, zone: state.exec.zone, who: "", where: "", link: "", purpose: "", agenda: "", notes: "", decisions: "", actions: "" };
    state.meetings.push(n);
    persist();
    return n;
  }
  function calendarCard(selected) {
    var today = isoIn(Date.now(), state.exec.zone);
    if (!calMonth) calMonth = today.slice(0, 7);
    var box = h("div", { className: "tk-cal-wrap" }), gridBox = h("div"), pop = null, popDate = null, popOpen = null, popCell = null;
    function title() {
      var y = +calMonth.slice(0, 4), mo = +calMonth.slice(5, 7);
      var t = new Date(Date.UTC(y, mo - 1, 15)).toLocaleDateString(lang(), { timeZone: "UTC", month: "long", year: "numeric" });
      return t.charAt(0).toUpperCase() + t.slice(1);
    }
    function step(n) {
      var y = +calMonth.slice(0, 4), mo = +calMonth.slice(5, 7), d = new Date(Date.UTC(y, mo - 1 + n, 1));
      calMonth = d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");
      closePop();
      draw();
    }
    function draw() {
      TK.clear(box);
      box.appendChild(h("div", { className: "tk-cal-head" }, [h("h2", { className: "tk-cal-title", text: title() }), h("div", { className: "tk-cal-nav" }, [h("button", { type: "button", "aria-label": T("Previous month"), text: "‹", onclick: function() {
        step(-1);
      } }), h("button", { type: "button", text: T("Today"), onclick: function() {
        calMonth = today.slice(0, 7);
        closePop();
        draw();
      } }), h("button", { type: "button", "aria-label": T("Next month"), text: "›", onclick: function() {
        step(1);
      } })])]));
      box.appendChild(gridBox);
      drawGrid();
      var on = state.holidays || ["US", "PH"];
      box.appendChild(h("div", { className: "tk-cal-hols" }, [h("span", { className: "tk-label", text: "Holidays" })].concat((window.PVHolidays ? PVHolidays.COUNTRIES : []).map(function(c) {
        var input = h("input", { type: "checkbox", checked: on.indexOf(c[0]) !== -1 });
        input.addEventListener("change", function() {
          var list = (state.holidays || ["US", "PH"]).filter(function(x) {
            return x !== c[0];
          });
          if (input.checked) list.push(c[0]);
          state.holidays = list;
          persist();
          drawGrid();
          if (popDate) renderPop();
        });
        return h("label", { className: "tk-cal-hol-pick" }, [input, h("span", { text: T(c[1]) })]);
      }))));
      box.appendChild(h("p", { className: "small muted", text: "Click a day to add or edit its meetings right there. Dates follow the executive's time zone. Holidays that follow the moon calendar or are set by yearly proclamation (such as Chinese New Year and Eid) aren't shown, so check official announcements." }));
    }
    function drawGrid() {
      TK.clear(gridBox);
      var y = +calMonth.slice(0, 4), mo = +calMonth.slice(5, 7);
      var byDay = {};
      state.meetings.forEach(function(m) {
        var t = meetingTimes(m), d = meetingDay(m);
        if (d) (byDay[d] = byDay[d] || []).push([m, t]);
      });
      extEvents(state).forEach(function(e) {
        extDays(e, state.exec.zone).forEach(function(d) {
          (byDay[d] = byDay[d] || []).push([e, e.allDay ? null : { s: e.start, e: e.end }, true]);
        });
      });
      Object.keys(byDay).forEach(function(k) {
        byDay[k].sort(function(a, b) {
          return (a[1] && a[1].s || 0) - (b[1] && b[1].s || 0);
        });
      });
      var grid = h("div", { className: "tk-cal", role: "grid", "aria-label": title() });
      for (var w = 0; w < 7; w++) grid.appendChild(h("div", { className: "tk-cal-wd", role: "columnheader", text: new Date(Date.UTC(2026, 10, 1 + w)).toLocaleDateString(lang(), { timeZone: "UTC", weekday: "short" }) }));
      var first = new Date(Date.UTC(y, mo - 1, 1)).getUTCDay();
      for (var i = 0; i < 42; i++) (function(i2) {
        var d = new Date(Date.UTC(y, mo - 1, 1 - first + i2)), date = d.toISOString().slice(0, 10), inMonth = d.getUTCMonth() === mo - 1;
        if (i2 >= 35 && !inMonth && new Date(Date.UTC(y, mo - 1, 1 - first + 35)).getUTCMonth() !== mo - 1) return;
        var hs = hols(date), ms = byDay[date] || [];
        var cell = h("div", { className: "tk-cal-day" + (inMonth ? "" : " is-out") + (date === today ? " is-today" : "") + (date === popDate || !popDate && date === selected ? " is-sel" : "") + (hs.length ? " is-hol" : ""), role: "gridcell", tabindex: "0", "data-date": date, "aria-haspopup": "dialog", "aria-label": TK.fmtDay(date) + (hs.length ? ", " + hs.map(function(x) {
          return T(x.name);
        }).join(", ") : "") + (ms.length ? ", " + ms.length + " " + T(ms.length === 1 ? "meeting" : "meetings") : ""), onclick: function(e) {
          e.stopPropagation();
          openPop(date, null);
        }, onkeydown: function(e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openPop(date, null);
          }
        } }, [h("span", { className: "tk-cal-num", text: d.getUTCDate() === 1 ? d.toLocaleDateString(lang(), { timeZone: "UTC", month: "short", day: "numeric" }) : String(d.getUTCDate()) })]);
        var items = [];
        hs.forEach(function(x) {
          items.push(h("span", { className: "tk-cal-hol", title: T(x.name) + " (" + x.c + ")" }, [h("i", { "aria-hidden": "true", text: "★" }), h("span", { text: T(x.name) }), h("b", { text: x.c })]));
        });
        ms.forEach(function(pair) {
          var m = pair[0], t = pair[1];
          if (pair[2]) {
            items.push(h("button", { type: "button", className: "tk-cal-ev tk-cal-ext", title: m.title + " · " + T("their calendar"), onclick: function(e) {
              e.stopPropagation();
              openPop(date, null);
            } }, [t ? h("span", { className: "tk-cal-time", text: timeIn(t.s, state.exec.zone) }) : null, h("span", { user: true, text: m.title })]));
            return;
          }
          items.push(h("a", { className: "tk-cal-ev", href: "#ea/meetings/" + m.id, style: "--av:" + avColor(state), onclick: function(e) {
            e.preventDefault();
            e.stopPropagation();
            openPop(date, m.id);
          } }, [h("span", { className: "tk-cal-time", text: t ? timeIn(t.s, state.exec.zone) : "" }), h("span", { user: true, text: m.title || T("Untitled meeting") })]));
        });
        items.slice(0, 3).forEach(function(x) {
          cell.appendChild(x);
        });
        if (items.length > 3) cell.appendChild(h("span", { className: "tk-cal-more", text: "+" + (items.length - 3) + " " + T("more") }));
        grid.appendChild(cell);
      })(i);
      gridBox.appendChild(grid);
      if (pop) placePop();
    }
    function openPop(date, meetingId) {
      if (popDate !== date) popOpen = null;
      popDate = date;
      popOpen = meetingId || popOpen;
      popCell = document.activeElement;
      if (!pop) {
        pop = h("div", { className: "tk-pop", role: "dialog", "aria-modal": "false" }, [h("div", { className: "tk-pop-body" })]);
        box.appendChild(pop);
        document.addEventListener("mousedown", outside, true);
        document.addEventListener("keydown", onKey, true);
      }
      gridBox.querySelectorAll(".tk-cal-day.is-sel").forEach(function(c) {
        c.classList.remove("is-sel");
      });
      var cell = gridBox.querySelector('[data-date="' + date + '"]');
      if (cell) cell.classList.add("is-sel");
      renderPop();
      var f = pop.querySelector(meetingId ? ".tk-pop-form input" : ".tk-pop-close");
      if (f) f.focus();
    }
    function closePop() {
      if (!pop) return;
      pop.remove();
      pop = null;
      popDate = null;
      popOpen = null;
      document.removeEventListener("mousedown", outside, true);
      document.removeEventListener("keydown", onKey, true);
      gridBox.querySelectorAll(".tk-cal-day.is-sel").forEach(function(c) {
        c.classList.remove("is-sel");
      });
      if (popCell && popCell.focus && document.body.contains(popCell)) popCell.focus();
    }
    function outside(e) {
      if (!pop || pop.contains(e.target)) return;
      if (e.target.closest && e.target.closest(".tk-cal-day")) return;
      closePop();
    }
    function onKey(e) {
      if (e.key === "Escape" && pop) {
        e.preventDefault();
        closePop();
      }
    }
    function placePop() {
      if (!pop || !popDate) return;
      var cell = gridBox.querySelector('[data-date="' + popDate + '"]');
      if (!cell || window.matchMedia("(max-width: 700px)").matches) {
        pop.className = "tk-pop is-sheet";
        pop.style.left = pop.style.top = "";
        return;
      }
      var b = box.getBoundingClientRect(), c = cell.getBoundingClientRect(), w = Math.min(360, b.width - 16);
      var right = c.right - b.left + 10, left = c.left - b.left - w - 10, side;
      if (right + w <= b.width) side = "right";
      else if (left >= 0) side = "left";
      else side = "below";
      pop.className = "tk-pop is-" + side;
      pop.style.width = w + "px";
      if (side === "below") {
        pop.style.left = Math.max(8, Math.min(c.left - b.left, b.width - w - 8)) + "px";
        pop.style.top = c.bottom - b.top + 10 + "px";
      } else {
        pop.style.left = (side === "right" ? right : left) + "px";
        pop.style.top = Math.max(0, c.top - b.top - 6) + "px";
      }
      pop.style.setProperty("--arrow-y", Math.min(28, c.height / 2) + "px");
    }
    function renderPop() {
      var pb = TK.clear(pop.firstChild);
      var d = /* @__PURE__ */ new Date(popDate + "T12:00:00Z");
      var heading = d.toLocaleDateString(lang(), { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" });
      var hid = "pop-" + popDate;
      pop.setAttribute("aria-labelledby", hid);
      pb.appendChild(h("div", { className: "tk-pop-head" }, [h("strong", { id: hid, text: heading.charAt(0).toUpperCase() + heading.slice(1) }), h("button", { type: "button", className: "tk-pop-close", "aria-label": T("Close"), text: "×", onclick: closePop })]));
      hols(popDate).forEach(function(x) {
        pb.appendChild(h("p", { className: "tk-cal-hol tk-cal-hol-big" }, [h("i", { "aria-hidden": "true", text: "★" }), h("span", { text: T(x.name) }), h("b", { text: x.c })]));
      });
      var theirs = extEvents(state).filter(function(e) {
        return extDays(e, state.exec.zone).indexOf(popDate) !== -1;
      });
      if (theirs.length) {
        var src = extCache[state.id] && extCache[state.id].data.source || T("their calendar");
        pb.appendChild(h("p", { className: "tk-label", style: "margin:6px 0 4px", text: T("In their calendar") + " · " + src }));
        theirs.forEach(function(e) {
          pb.appendChild(h("div", { className: "tk-pop-ext" }, [h("span", { className: "tk-cal-time", text: e.allDay ? T("All day") : timeIn(e.start, state.exec.zone) + "–" + timeIn(e.end, state.exec.zone) }), h("span", { className: "tk-pop-title", user: true, text: e.title }), e.where ? h("span", { className: "small muted", user: true, text: e.where }) : null]));
        });
        pb.appendChild(h("p", { className: "small muted", style: "margin:2px 0 8px", text: "Read-only. To change these, edit the executive's own calendar." }));
      }
      var ms = state.meetings.filter(function(m) {
        return meetingDay(m) === popDate;
      }).map(function(m) {
        return [m, meetingTimes(m)];
      }).sort(function(a, b) {
        return (a[1] && a[1].s || 0) - (b[1] && b[1].s || 0);
      });
      var list = h("div", { className: "tk-pop-list" });
      if (!ms.length) list.appendChild(h("p", { className: "muted small", text: "No meetings on this day yet." }));
      ms.forEach(function(x) {
        list.appendChild(popMeeting(x[0]));
      });
      pb.appendChild(list);
      pb.appendChild(h("div", { className: "tk-add-row", style: "margin:8px 0 0" }, [TK.btn(ms.length ? "+ Add another meeting" : "+ Add a meeting", function() {
        var ends = state.meetings.filter(function(x) {
          return meetingDay(x) === popDate;
        }).map(function(x) {
          var tt = meetingTimes(x);
          return tt ? tt.e : 0;
        });
        var last = ends.length ? { e: Math.max.apply(null, ends) } : null, time = "10:00";
        if (last) {
          var hr = hourIn(last.e, state.exec.zone);
          hr = Math.min(22, Math.ceil(hr * 2) / 2);
          time = String(Math.floor(hr)).padStart(2, "0") + ":" + (hr % 1 ? "30" : "00");
        }
        var n = newMeeting(popDate);
        n.time = time;
        n.zone = state.exec.zone;
        persist();
        popOpen = n.id;
        drawGrid();
        renderPop();
        var t = pop.querySelector('[data-mid="' + n.id + '"] input');
        if (t) t.focus();
      }, "btn btn-primary btn-sm")]));
      placePop();
    }
    function popMeeting(m) {
      var open = popOpen === m.id, t = meetingTimes(m);
      var wrap = h("div", { className: "tk-pop-m" + (open ? " is-open" : ""), "data-mid": m.id, style: "--av:" + avColor(state) });
      var sum = h("button", { type: "button", className: "tk-pop-sum", "aria-expanded": open ? "true" : "false", onclick: function() {
        popOpen = open ? null : m.id;
        renderPop();
      } }, [h("span", { className: "tk-cal-time", text: t ? timeIn(t.s, state.exec.zone) + "–" + timeIn(t.e, state.exec.zone) : "" }), h("span", { className: "tk-pop-title", user: true, text: m.title || T("Untitled meeting") }), m.link ? h("span", { className: "small", "aria-label": T("Video"), text: "▶" }) : null, h("span", { "aria-hidden": "true", className: "tk-pop-chev", text: open ? "▴" : "▾" })]);
      wrap.appendChild(sum);
      if (!open) return wrap;
      var warn = h("div");
      function drawWarn() {
        TK.clear(warn);
        var tt = meetingTimes(m);
        if (tt) warn.appendChild(h("p", { className: "small muted", style: "margin:4px 0" }, [T("You") + ": " + dayIn(tt.s, doc.myZone) + ", " + timeIn(tt.s, doc.myZone)]));
        conflicts(m).forEach(function(c) {
          warn.appendChild(h("p", { className: "tk-late-text small", style: "margin:2px 0" }, [c[0] === "over" ? T("Overlaps with") + " “" + (c[1].title || T("Untitled meeting")) + "”" : c[0] === "tight" ? T("Less than 10 minutes from") + " “" + (c[1].title || T("Untitled meeting")) + "”" : T("Outside the executive's working hours")]));
        });
      }
      function changed(redrawTimes) {
        persist();
        if (redrawTimes) {
          drawGrid();
          drawWarn();
          var tt = meetingTimes(m);
          sum.querySelector(".tk-cal-time").textContent = tt ? timeIn(tt.s, state.exec.zone) + "–" + timeIn(tt.e, state.exec.zone) : "";
        }
      }
      function f(label, key, o, times) {
        return TK.field(label, m[key], function(v) {
          m[key] = v;
          changed(times);
          if (key === "title") {
            sum.querySelector(".tk-pop-title").textContent = v || T("Untitled meeting");
            drawGrid();
          }
        }, o);
      }
      drawWarn();
      wrap.appendChild(h("div", { className: "tk-pop-form" }, [f("Title", "title", { placeholder: T("e.g. Call with the board chair") }), h("div", { className: "tk-pop-row" }, [f("Start time", "time", { type: "time" }, true), f("Length (minutes)", "dur", { type: "number", step: "5", min: 5 }, true)]), TK.field("Time zone of this time", m.zone || state.exec.zone, function(v) {
        m.zone = v;
        changed(true);
      }, { options: zoneOptions([m.zone]) }), f("Attendees", "who", { placeholder: T("Names or emails") }), f("Purpose (one sentence)", "purpose"), videoBox(m, true), warn, h("div", { className: "tk-add-row", style: "margin:6px 0 0" }, [TK.btn("Agenda, notes & minutes", function() {
        closePop();
        TK.go("#ea/meetings/" + m.id);
      }), TK.btn("Delete", function() {
        if (!TK.confirmDelete(m.title || T("this meeting"))) return;
        state.meetings.splice(state.meetings.indexOf(m), 1);
        persist();
        popOpen = null;
        drawGrid();
        renderPop();
      }, "btn-link btn-link-danger")])]));
      return wrap;
    }
    function onResize() {
      if (!document.body.contains(box)) {
        window.removeEventListener("resize", onResize);
        return;
      }
      if (pop) placePop();
    }
    window.addEventListener("resize", onResize);
    draw();
    return TK.card("", [box], "tk-cal-card");
  }
  function dayPanel(date) {
    var d = /* @__PURE__ */ new Date(date + "T12:00:00Z");
    var title = d.toLocaleDateString(lang(), { timeZone: "UTC", weekday: "long", month: "long", day: "numeric", year: "numeric" });
    var list = h("div");
    hols(date).forEach(function(x) {
      list.appendChild(h("p", { className: "tk-cal-hol tk-cal-hol-big" }, [h("i", { "aria-hidden": "true", text: "★" }), h("span", { text: T(x.name) }), h("b", { text: x.c })]));
    });
    var ms = state.meetings.filter(function(m) {
      return meetingDay(m) === date;
    }).map(function(m) {
      return [m, meetingTimes(m)];
    }).sort(function(a, b) {
      return (a[1] && a[1].s || 0) - (b[1] && b[1].s || 0);
    });
    if (!ms.length) list.appendChild(h("p", { className: "muted small", text: "No meetings on this day yet." }));
    ms.forEach(function(x) {
      var m = x[0], t = x[1];
      list.appendChild(h("a", { className: "tk-row-link", style: "margin-bottom:6px", href: "#ea/meetings/" + m.id }, [h("span", {}, [h("strong", { user: true, text: m.title || T("Untitled meeting") }), h("div", { className: "small muted", text: t ? timeIn(t.s, state.exec.zone) + "–" + timeIn(t.e, state.exec.zone) + " " + T("executive") + " · " + timeIn(t.s, doc.myZone) + " " + T("you") : "" })]), m.link ? h("span", { className: "small", text: "▶ " + T("Video") }) : null]));
    });
    return TK.card(title.charAt(0).toUpperCase() + title.slice(1), [list, h("div", { className: "tk-add-row" }, [TK.btn("+ Add a meeting on this day", function() {
      var n = newMeeting(date);
      TK.go("#ea/meetings/" + n.id);
    }, "btn btn-primary btn-sm"), h("a", { className: "btn-link", href: "#ea/meetings", text: T("Close") })])], "tk-ea-editor");
  }
  function popup(url, name) {
    var w = 560, hh = 720, left = Math.max(0, (window.screenX || 0) + (window.outerWidth || 1200) - w - 40), top = Math.max(0, (window.screenY || 0) + 60);
    var win = window.open(url, name || "pv-video", "popup=yes,width=" + w + ",height=" + hh + ",left=" + left + ",top=" + top);
    if (!win) TK.toast("Your browser blocked the pop-up. Allow pop-ups for Puente VA and try again.", "error");
    return win;
  }
  function provider(link) {
    var l = String(link || "").toLowerCase();
    if (/^https:\/\/meet\.google\.com\//.test(l)) return "Google Meet";
    if (/^https:\/\/([\w-]+\.)?zoom\.(us|com)\//.test(l)) return "Zoom";
    if (/^https:\/\/teams\.(microsoft|live)\.com\//.test(l)) return "Microsoft Teams";
    if (/^https:\/\/meet\.jit\.si\//.test(l)) return "Jitsi Meet";
    return /^https:\/\//.test(l) ? T("Video link") : "";
  }
  TK.videoPicker = function(get, set, o) {
    o = o || {};
    var input = h("input", { type: "url", placeholder: T("Paste the Google Meet or Zoom link"), "aria-label": T("Video link") });
    input.value = get() || "";
    var badge2 = h("span", { className: "tk-ea-prov" }), open = h("span");
    function save(v) {
      v = String(v || "").trim();
      set(v);
      input.value = v;
      draw();
    }
    function draw() {
      var link = get() || "", p = provider(link);
      badge2.textContent = p;
      badge2.hidden = !p;
      TK.clear(open);
      if (/^https:\/\//.test(link)) open.appendChild(h("a", { className: "btn btn-secondary btn-sm", href: link, target: "_blank", rel: "noopener", text: T("Join") + " ↗" }));
    }
    input.addEventListener("input", function() {
      set(input.value.trim());
      draw();
    });
    draw();
    function pasteBtn() {
      return TK.btn("Paste link", function() {
        if (!navigator.clipboard || !navigator.clipboard.readText) {
          input.focus();
          TK.toast("Press Ctrl+V (or ⌘V on a Mac) to paste the link.", "");
          return;
        }
        navigator.clipboard.readText().then(function(txt) {
          var m = String(txt || "").match(/https:\/\/[^\s<>"']+/);
          if (!m) {
            TK.toast("No link found on your clipboard. Copy the meeting link first.", "error");
            return;
          }
          save(m[0]);
          TK.toast(provider(m[0]) + " " + T("link added."), "ok");
        }, function() {
          input.focus();
          TK.toast("Press Ctrl+V (or ⌘V on a Mac) to paste the link.", "");
        });
      });
    }
    return h("div", { className: "tk-ea-video" }, [h("div", { className: "tk-ea-video-head" }, [h("span", { className: "tk-label", text: "Video call" }), badge2]), h("div", { className: "tk-add-row tk-ea-providers", style: "margin:4px 0 6px" }, [h("button", { type: "button", className: "btn btn-secondary btn-sm tk-ea-gmeet", onclick: function() {
      popup("https://meet.google.com/new", "pv-meet");
    } }, [h("span", { className: "tk-ea-pdot", "aria-hidden": "true" }), T("New Google Meet")]), h("button", { type: "button", className: "btn btn-secondary btn-sm tk-ea-zoom", onclick: function() {
      popup("https://zoom.us/meeting/schedule", "pv-zoom");
    } }, [h("span", { className: "tk-ea-pdot", "aria-hidden": "true" }), T("New Zoom meeting")]), o.gcal ? TK.btn("Add to Google Calendar", function() {
      var url = o.gcal();
      if (!url) {
        TK.toast("Set the date and time first.", "error");
        return;
      }
      popup(url, "pv-gcal");
    }) : null]), h("div", { className: "tk-ea-add" }, [input, pasteBtn(), open, TK.btn("Copy", function() {
      if (get()) TK.copyText(get());
    })]), o.compact ? h("p", { className: "small muted", text: "Opens in a small window: sign in, copy the meeting link, then press Paste link." }) : h("p", { className: "small muted", text: 'Google Meet and Zoom open in a small window. Sign in to the account the meeting belongs to, copy the meeting link, then press Paste link. "Add to Google Calendar" opens this meeting already filled in: click "Add Google Meet video conferencing", then Save to send the invites. Teams links can be pasted too.' })]);
  };
  function gcalStamp(ms) {
    return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }
  function googleCalendarUrl(m) {
    var t = meetingTimes(m);
    if (!t) return null;
    var details = [m.purpose, lines(m.agenda).length ? "Agenda:\n" + lines(m.agenda).map(function(x, i) {
      return i + 1 + ". " + x;
    }).join("\n") : "", m.link ? "Video: " + m.link : ""].filter(Boolean).join("\n\n");
    var guests = String(m.who || "").match(/[^\s,;<>]+@[^\s,;<>]+\.[a-z]{2,}/gi) || [];
    var q = "action=TEMPLATE&text=" + encodeURIComponent(m.title || "Meeting") + "&dates=" + gcalStamp(t.s) + "/" + gcalStamp(t.e) + "&details=" + encodeURIComponent(details) + (m.where ? "&location=" + encodeURIComponent(m.where) : "") + (guests.length ? "&add=" + encodeURIComponent(guests.join(",")) : "");
    return "https://calendar.google.com/calendar/render?" + q;
  }
  function videoBox(m, compact) {
    return TK.videoPicker(function() {
      return m.link;
    }, function(v) {
      m.link = v;
      persist();
    }, { compact, gcal: function() {
      return googleCalendarUrl(m);
    } });
  }
  function meetingEditor(m) {
    function f(label, key, o, redraw) {
      return TK.field(label, m[key], function(v) {
        m[key] = v;
        persist();
        if (redraw) drawWarn();
      }, o);
    }
    var warn = h("div");
    function drawWarn() {
      TK.clear(warn);
      var t = meetingTimes(m);
      if (t) warn.appendChild(h("p", { className: "small" }, [T("Executive") + ": " + dayIn(t.s, state.exec.zone) + ", " + timeIn(t.s, state.exec.zone) + " · " + T("You") + ": " + dayIn(t.s, doc.myZone) + ", " + timeIn(t.s, doc.myZone)]));
      if (t) {
        var exDay = isoIn(t.s, state.exec.zone), myDay = isoIn(t.s, doc.myZone), seen = {};
        hols(exDay).concat(myDay !== exDay ? hols(myDay) : []).forEach(function(x) {
          if (seen[x.c + x.name]) return;
          seen[x.c + x.name] = 1;
          warn.appendChild(h("p", { className: "tk-late-text small" }, ["★ " + T("Holiday") + ": " + T(x.name) + " (" + x.c + ")"]));
        });
      }
      conflicts(m).forEach(function(c) {
        warn.appendChild(h("p", { className: "tk-late-text small" }, [c[0] === "over" ? T("Overlaps with") + " “" + (c[1].title || T("Untitled meeting")) + "”" : c[0] === "tight" ? T("Less than 10 minutes from") + " “" + (c[1].title || T("Untitled meeting")) + "”" : T("Outside the executive's working hours")]));
      });
    }
    drawWarn();
    var printable = h("div", { className: "tk-print tk-print-only", "data-no-translate": "" });
    function buildPrint(kind) {
      TK.clear(printable);
      var t = meetingTimes(m);
      printable.appendChild(h("h2", { text: (kind === "min" ? "Minutes: " : "") + (m.title || "Meeting") }));
      printable.appendChild(h("p", { text: [t ? dayIn(t.s, m.zone || state.exec.zone) + " · " + timeIn(t.s, m.zone || state.exec.zone) + " " + zoneName(m.zone || state.exec.zone) : "", m.where].filter(Boolean).join(" · ") }));
      if (m.who) printable.appendChild(h("p", { text: "Attendees: " + m.who }));
      if (m.link) printable.appendChild(h("p", { text: "Video: " + m.link }));
      if (m.purpose) printable.appendChild(h("p", { text: "Purpose: " + m.purpose }));
      var sections = kind === "min" ? [["Decisions", m.decisions], ["Action items", m.actions], ["Notes", m.notes]] : [["Agenda", m.agenda]];
      sections.forEach(function(s) {
        var ls = lines(s[1]);
        if (!ls.length) return;
        printable.appendChild(h("h3", { text: s[0] }));
        printable.appendChild(h(kind === "min" ? "ul" : "ol", {}, ls.map(function(x) {
          return h("li", { text: x });
        })));
      });
      printNow();
    }
    return TK.card("Meeting", [h("div", { className: "tk-form" }, [f("Title", "title"), f("Date", "date", { type: "date" }, true), f("Start time", "time", { type: "time" }, true), f("Length (minutes)", "dur", { type: "number", step: "5", min: 5 }, true), TK.field("Time zone of this time", m.zone || state.exec.zone, function(v) {
      m.zone = v;
      persist();
      drawWarn();
    }, { options: zoneOptions([m.zone]) }), f("Attendees", "who", { hint: T("Add email addresses to invite them from Google Calendar.") }), f("Where (address or room)", "where", { wide: true }), f("Purpose (one sentence)", "purpose", { wide: true }), f("Agenda (one item per line)", "agenda", { rows: 4, wide: true }), f("Notes", "notes", { rows: 3, wide: true }), f("Decisions (one per line)", "decisions", { rows: 2, wide: true }), f("Action items (one per line: task — owner — date)", "actions", { rows: 3, wide: true })]), videoBox(m), aiNotesCard(m), warn, h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-secondary btn-sm", href: "#ea/meetings", text: T("Done") }), TK.btn("Print agenda", function() {
      buildPrint("agenda");
    }), TK.btn("Print minutes", function() {
      buildPrint("min");
    }), TK.btn("Send action items to Follow-ups", function() {
      var n = 0;
      lines(m.actions).forEach(function(a) {
        var parts = a.split(/\s+[—–-]\s+/), date = (parts[2] || "").match(/\d{4}-\d{2}-\d{2}/);
        if (state.follow.some(function(x) {
          return x.src === m.id && x.what === parts[0];
        })) return;
        state.follow.push({ id: TK.uid(), what: parts[0], who: parts[1] || "", owner: "other", due: date ? date[0] : "", status: "Open", src: m.id });
        n++;
      });
      persist();
      TK.toast(n ? n + " " + T("added to Follow-ups.") : T("No new action items to add."), n ? "ok" : "");
    }), TK.btn("Delete meeting", function() {
      if (!TK.confirmDelete(m.title || T("this meeting"))) return;
      state.meetings.splice(state.meetings.indexOf(m), 1);
      persist();
      TK.go("#ea/meetings");
    }, "btn-link btn-link-danger")]), printable], "tk-ea-editor");
  }
  function tripEditor(t) {
    var preview = h("div", { className: "tk-resume tk-print", "data-no-translate": "" });
    function drawPreview() {
      TK.clear(preview);
      preview.appendChild(h("h2", { text: t.name || t.dest || "Itinerary" }));
      preview.appendChild(h("div", { className: "small", text: [state.exec.name, t.dest, [t.start, t.end].filter(Boolean).join(" → "), t.zone ? "Local time: " + zoneName(t.zone) : ""].filter(Boolean).join(" · ") }));
      var segs = t.segs.slice().sort(function(a, b) {
        return (String(a.date) + String(a.time)).localeCompare(String(b.date) + String(b.time));
      });
      var lastDay = null;
      segs.forEach(function(s) {
        if (s.date !== lastDay) {
          preview.appendChild(h("h3", { text: s.date ? (/* @__PURE__ */ new Date(s.date + "T12:00:00")).toLocaleDateString(lang(), { weekday: "long", month: "long", day: "numeric" }) : "—" }));
          lastDay = s.date;
        }
        preview.appendChild(h("p", { style: "margin:4px 0" }, [h("strong", { text: (s.time || "") + " " + T(s.type || "Other") + ": " }), s.what || "", s.conf ? " · conf. " + s.conf : "", s.notes ? h("div", { className: "small", text: s.notes }) : null]));
      });
      if (!segs.length) preview.appendChild(h("p", { className: "muted small", text: T("Add flights, hotels and meetings to build the itinerary.") }));
    }
    var table = h("table", { className: "tk-table" });
    function drawTable() {
      TK.clear(table);
      table.appendChild(h("thead", {}, [h("tr", {}, ["Date", "Time", "Type", "Details", "Confirmation", "Notes", ""].map(function(x) {
        return h("th", { text: x });
      }))]));
      var tb = h("tbody");
      t.segs.forEach(function(s, i) {
        function c(key, o) {
          return h("td", {}, [TK.cell(s[key], function(v) {
            s[key] = v;
            persist();
            drawPreview();
          }, o)]);
        }
        tb.appendChild(h("tr", {}, [c("date", { type: "date", label: "Date" }), c("time", { type: "time", label: "Time" }), c("type", { label: "Type", options: SEG_TYPES.map(function(x) {
          return [x, T(x)];
        }) }), c("what", { label: "Details", placeholder: T("e.g. AA 1123 MIA → MEX, seat 4C") }), c("conf", { label: "Confirmation" }), c("notes", { label: "Notes" }), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": "Remove row", text: "×", onclick: function() {
          t.segs.splice(i, 1);
          persist();
          drawTable();
          drawPreview();
        } })])]));
      });
      table.appendChild(tb);
    }
    drawTable();
    drawPreview();
    var phases = [["before", "Before the trip", TRAVEL_CHECK], ["day", "Travel day", TRAVEL_DAY], ["after", "After the trip", TRAVEL_AFTER]];
    var phase = tripEditor.phase || "before", checkBox = h("div"), phaseNav = h("nav", { className: "tk-chips", style: "margin:0 0 6px" });
    function drawChecks() {
      TK.clear(phaseNav);
      TK.clear(checkBox);
      phases.forEach(function(p) {
        var n = p[2].filter(function(c) {
          return t.checks[c];
        }).length;
        phaseNav.appendChild(h("a", { href: "#", "aria-current": p[0] === phase ? "page" : null, onclick: function(e) {
          e.preventDefault();
          phase = tripEditor.phase = p[0];
          drawChecks();
        } }, [T(p[1]) + " ", h("small", { text: n + "/" + p[2].length })]));
      });
      phases.filter(function(p) {
        return p[0] === phase;
      })[0][2].forEach(function(txt) {
        var input = h("input", { type: "checkbox", checked: !!t.checks[txt] });
        var row = h("label", { className: "tk-check" + (t.checks[txt] ? " is-done" : "") }, [input, h("span", { text: txt })]);
        input.addEventListener("change", function() {
          t.checks[txt] = input.checked;
          row.classList.toggle("is-done", input.checked);
          persist();
          drawChecks();
        });
        checkBox.appendChild(row);
      });
      if (phase === "after") checkBox.appendChild(h("p", { className: "small", style: "margin:8px 0 0" }, [h("a", { href: "#ea/expenses", text: T("Open Expenses for this trip") + " →", onclick: function() {
        state.expFilter = { trip: t.id, status: "" };
        persist();
      } })]));
    }
    drawChecks();
    var checks = h("div", {}, [phaseNav, checkBox]), done = null;
    function importIcs() {
      var inp = h("input", { type: "file", accept: ".ics,text/calendar" });
      inp.addEventListener("change", function() {
        var file = inp.files && inp.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          TK.toast(T("That file is too big."), "error");
          return;
        }
        var rd = new FileReader();
        rd.onload = function() {
          var items = icsToSegments(String(rd.result || ""), t.zone || state.exec.zone);
          if (!items.length) {
            TK.toast(T("No bookings found in that file."), "error");
            return;
          }
          var have = {};
          t.segs.forEach(function(s) {
            have[[s.date, s.time, s.what].join("|")] = 1;
          });
          var added = 0;
          items.forEach(function(x) {
            if (have[[x.date, x.time, x.what].join("|")]) return;
            t.segs.push(x);
            added++;
          });
          var dates = items.map(function(x) {
            return x.date;
          }).filter(Boolean).sort();
          if (!t.start && dates.length) t.start = dates[0];
          if (!t.end && dates.length) t.end = dates[dates.length - 1];
          persist();
          TK.toast(added + " " + T(added === 1 ? "item added." : "items added."), "ok");
          TK.go(location.hash);
        };
        rd.readAsText(file);
      });
      inp.click();
    }
    function f(label, key, o) {
      return TK.field(label, t[key], function(v) {
        t[key] = v;
        persist();
        drawPreview();
      }, o);
    }
    return h("div", {}, [TK.card("Trip", [h("div", { className: "tk-form" }, [f("Trip name", "name", { placeholder: T("e.g. Mexico City client visit") }), f("Destination", "dest"), f("Leaves", "start", { type: "date" }), f("Returns", "end", { type: "date" }), f("Local time zone there", "zone", { options: zoneOptions([t.zone]) })]), h("div", { className: "tk-add-row" }, [h("a", { className: "btn btn-secondary btn-sm", href: "#ea/travel", text: T("All trips") }), TK.btn("Delete trip", function() {
      if (!TK.confirmDelete(t.name || T("this trip"))) return;
      state.trips.splice(state.trips.indexOf(t), 1);
      persist();
      TK.go("#ea/travel");
    }, "btn-link btn-link-danger")])]), TK.card("", [aiTravelCard(t)], "tk-ai-card"), TK.card("Itinerary items", [h("div", { className: "tk-scroll" }, [table]), h("div", { className: "tk-add-row" }, [TK.btn("+ Add item", function() {
      t.segs.push({ id: TK.uid(), date: t.start || TK.today(), time: "", type: "Flight", what: "", conf: "", notes: "" });
      persist();
      drawTable();
      drawPreview();
    }, "btn btn-primary btn-sm"), TK.btn("Import a calendar file (.ics)", importIcs)]), h("p", { className: "small muted", style: "margin:4px 0 0", text: `Import works with TripIt (a trip's "Export to calendar" file) and the .ics file airlines, hotels and car rentals attach to their confirmation emails. Or paste the confirmation email above.` })]), h("div", { className: "tk-grid2" }, [TK.card("Itinerary", [preview, h("div", { className: "tk-add-row" }, [TK.btn("Print / save as PDF", printNow, "btn btn-primary btn-sm"), TK.btn("Copy as text", function() {
      TK.copyText(preview.innerText);
    })]), sendRow(function() {
      return "Subject: " + (state.tplLang === "es" ? "Tu itinerario: " : "Your itinerary: ") + (t.name || t.dest || "") + "\n\n" + preview.innerText;
    }, { noCopy: true })]), TK.card("Travel checklists", [checks])]), h("p", { className: "tk-tip", text: "Don't save passport, ID or card numbers here. Keep them in your client's password manager." })]);
  }
  TAB_VIEWS.guide = function(body) {
    var st = guideSteps(), n = st.filter(function(x) {
      return x.done;
    }).length;
    body.appendChild(h("p", { className: "small muted", text: T("Seven steps to get a client set up and run their day. Each step opens the right tool. Done steps get a tick.") }));
    body.appendChild(h("div", { className: "ea-gprog" }, [h("div", { className: "ea-gbar" }, [h("span", { style: "width:" + Math.round(n / st.length * 100) + "%" })]), h("strong", { text: n + " / " + st.length + " " + T("done") })]));
    st.forEach(function(x) {
      var manual = null;
      if (x.manual && state) {
        var cb = h("input", { type: "checkbox", checked: !!x.done });
        cb.addEventListener("change", function() {
          state.guideDone = state.guideDone || {};
          if (cb.checked) state.guideDone.brief = true;
          else delete state.guideDone.brief;
          persist();
          TK.go("#ea/guide");
        });
        manual = h("label", { className: "ea-cp" }, [cb, " " + T("I sent my first brief")]);
      }
      body.appendChild(h("section", { className: "tk-card ea-gcard" + (x.done ? " is-done" : "") }, [h("div", { className: "ea-ghead" }, [h("span", { className: "ea-gn", "aria-hidden": "true", text: x.done ? "✓" : String(x.n) }), h("h3", { text: T(x.title) })]), h("p", { text: T(x.why) }), h("ul", { className: "ea-ghow" }, x.how.map(function(t) {
        return h("li", { text: T(t) });
      })), h("div", { className: "ea-gact" }, [h("a", { className: "btn " + (x.done ? "btn-secondary" : "btn-primary") + " btn-sm", href: x.href, text: T(x.go) + " →" }), manual])]));
    });
    body.appendChild(TK.card("A calm daily rhythm", [h("ul", { className: "ea-ghow" }, [T("Morning (10 minutes): open the Daily brief, check today's routine and meetings, then send the brief."), T("Mid-morning: sweep the inbox with Triage and clear the quick ones."), T("Afternoon: prepare for tomorrow's meetings and chase the follow-ups that are due."), T("Friday: send the weekly report and plan next week's priorities in the Weekly schedule.")].map(function(t) {
      return h("li", { text: t });
    }))]));
  };
  var keyHandler = null, keysBound = false;
  function bindKeys(fn) {
    keyHandler = fn;
    if (keysBound) return;
    keysBound = true;
    document.addEventListener("keydown", function(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || !keyHandler || location.hash !== "#ea" && location.hash !== "#ea/plan") return;
      var t = e.target, tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t && t.isContentEditable || document.querySelector("dialog[open]")) return;
      var k = String(e.key).toLowerCase();
      if (k.length === 1 && "nqdfst/123456".indexOf(k) !== -1 || k === "enter" || k === "escape" || k === "arrowleft" || k === "arrowright") {
        if (k === "enter" || k === "escape") {
          if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
        }
        e.preventDefault();
        keyHandler(k);
      }
    });
  }
  function toggleFocus() {
    var r = document.querySelector(".ea-newshell");
    if (r) r.classList.toggle("ea-focus");
  }
  function xi(name, size, cls) {
    return h("span", { className: "xi xi-" + name + (cls ? " " + cls : ""), "aria-hidden": "true", style: size ? "--s:" + size + "px" : null });
  }
  function xkey(k) {
    return h("kbd", { className: "x56-key", text: k });
  }
  function inboxStatus() {
    var ap = state && state.autopilot;
    if (!ap) return h("a", { className: "x56-status is-off", href: "#ea/autopilot", title: T("Connect their inbox") }, [h("i", { className: "x56-dot" }), h("b", { text: T("Inbox not connected") }), h("em", { text: T("Connect") + " ›" })]);
    return h("a", { className: "x56-status is-on", href: "#ea/sweep", title: T("Their inbox is connected") }, [h("i", { className: "x56-dot" }), h("b", { text: T("Inbox connected") }), h("em", { text: ap.provider === "outlook" ? "Outlook" : "Gmail" })]);
  }
  function eaShell(active, tab) {
    var w = state, i = doc.execs.indexOf(w), z = w.exec.zone, now = Date.now();
    var unsorted = w.inbox.filter(function(m) {
      return !m.cat && !m.done;
    }).length;
    var decN = w.inbox.filter(function(m) {
      return m.cat === "act" && !m.done;
    }).length;
    var folN = w.follow.filter(function(f) {
      return f.status !== "Done" && f.due && TK.daysFrom(f.due) <= 2;
    }).length;
    var tripN = w.trips.filter(function(t) {
      var n = TK.daysFrom(t.start);
      return n !== null && n >= 0 && n <= 7;
    }).length;
    var counts = { today: 0, schedule: decN + folN, inbox: unsorted, travel: tripN };
    var menu = null;
    var ini = (clientName(w, i).split(/\s+/).map(function(x) {
      return x.charAt(0);
    }).join("").slice(0, 2) || "?").toUpperCase();
    var who = h("button", { type: "button", className: "x56-who", "aria-haspopup": "menu", "aria-expanded": "false" }, [h("span", { className: "x56-av", text: ini }), h("span", { className: "x56-who-t" }, [h("b", { user: true, text: clientName(w, i) }), h("span", { text: [w.exec.title, zoneName(z)].filter(Boolean).join(" · ") + " · " + timeIn(now, z) })]), xi("chev", 13)]);
    function closeMenu() {
      if (menu) {
        menu.remove();
        menu = null;
        who.setAttribute("aria-expanded", "false");
        document.removeEventListener("mousedown", away, true);
      }
    }
    function away(e) {
      if (menu && !menu.contains(e.target) && !who.contains(e.target)) closeMenu();
    }
    who.addEventListener("click", function() {
      if (menu) {
        closeMenu();
        return;
      }
      menu = h("div", { className: "ea-menu", role: "menu" }, doc.execs.map(function(x, j) {
        return h("a", { role: "menuitem", href: "#ea/go/" + x.id, "aria-current": x === w ? "true" : null }, [avatar(x, 22), h("span", { user: true, text: clientName(x, j) })]);
      }).concat([h("a", { role: "menuitem", className: "x56-mi-add", href: "#ea/all", onclick: function(e) {
        e.preventDefault();
        closeMenu();
        addClientDialog();
      } }, [h("span", { className: "x56-mi is-add" }, [xi("plus", 12)]), h("span", { text: T("Add a client") })]), h("a", { role: "menuitem", className: "x56-mi-guide", href: "#ea/guide" }, [h("span", { className: "x56-mi is-guide", text: "?" }), h("span", { text: T("Setup guide") })])]));
      who.parentNode.appendChild(menu);
      who.setAttribute("aria-expanded", "true");
      document.addEventListener("mousedown", away, true);
    });
    var pop = null;
    function closePop() {
      if (pop) {
        pop.remove();
        pop = null;
        document.removeEventListener("mousedown", awayP, true);
        document.removeEventListener("keydown", escP, true);
      }
    }
    function awayP(e) {
      if (pop && !pop.contains(e.target) && !seeBtn.contains(e.target)) closePop();
    }
    function escP(e) {
      if (e.key === "Escape") {
        closePop();
      }
    }
    var seeBtn = h("button", { type: "button", className: "x56-btn x56-seeprof", "aria-expanded": "false", "aria-haspopup": "dialog" }, [h("b", { text: "☷ " + T("See Profile") })]);
    seeBtn.addEventListener("click", function() {
      if (pop) {
        closePop();
        return;
      }
      var groups = profileGroups();
      pop = h("div", { className: "x56-pop", role: "dialog", "aria-label": T("Executive profile") });
      pop.appendChild(h("div", { className: "x56-pop-h" }, [avatarEditor(w, function() {
      }), h("div", { className: "x56-pop-t" }, [h("b", { user: true, text: clientName(w, i) }), h("span", { className: "small muted", text: T("Saved as you type") })]), h("button", { type: "button", className: "x56-btn", onclick: function() {
        closePop();
        var h0 = location.hash;
        TK.go(h0);
      } }, [h("b", { text: T("Done") })])]));
      var accs = h("div", { className: "x56-acc" });
      groups.forEach(function(g, gi) {
        accs.appendChild(h("details", { className: "x56-accd", open: gi === 0 ? "open" : null }, [h("summary", { text: T(g[0]) }), h("div", { className: "tk-form tk-form-compact" }, g[1])]));
      });
      pop.appendChild(accs);
      pop.appendChild(h("div", { className: "x56-pop-f" }, [h("a", { href: "#ea/profile", onclick: closePop, text: T("Open the full profile page") + " →" })]));
      seeBtn.parentNode.appendChild(pop);
      seeBtn.setAttribute("aria-expanded", "true");
      document.addEventListener("mousedown", awayP, true);
      document.addEventListener("keydown", escP, true);
    });
    var guideBtn = h("button", { type: "button", className: "x56-btn x56-guide", "aria-haspopup": "dialog", onclick: openGuide }, [h("b", { text: T("Need a guide?") })]);
    var titleRow = h("div", { className: "x56-titlerow" }, [h("h1", { className: "tk-title tk-title-pill", text: T("Executive Assistant Tools") })]);
    var top = h("div", { className: "x56-top" }, [h("span", { className: "x56-whowrap" }, [who]), h("span", { className: "x56-titleacts" }, [guideBtn, h("span", { className: "x56-whowrap" }, [seeBtn])]), inboxStatus(), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x56-search", onclick: openPalette }, [xi("search", 14), h("span", { text: T("Search or type a command") }), xkey("⌘K")]), h("a", { className: "x56-bell", href: "#ea/decisions", title: T("Decisions"), "aria-label": T("Decisions") }, [xi("bell", 15), decN ? h("b", { text: String(decN) }) : null]), h("button", { type: "button", className: "x56-quick", onclick: function() {
      if (location.hash !== "#ea") TK.go("#ea");
      setTimeout(function() {
        var a = document.querySelector(".x56-add input");
        if (a) a.focus();
      }, 450);
    } }, [xi("plus", 13), h("span", { text: T("Quick add") })])]);
    var ICON = { today: "home", schedule: "calendar", inbox: "tray", travel: "plane" };
    var tabs = SECTIONS.filter(function(x) {
      return x[0] !== "profile";
    });
    var nav = h("nav", { className: "x56-nav", "aria-label": T("Executive desk sections") }, [h("span", { className: "x56-areas" }, tabs.map(function(x) {
      var on = x === active || !active && tab !== "all" && x[0] === "today", n = counts[x[0]];
      return h("a", { href: x[0] === "today" ? "#ea" : "#ea/" + x[3][0], className: "x56-area" + (on ? " is-on" : ""), "aria-current": on ? "page" : null }, [xi(ICON[x[0]], 15), h("b", { text: T(x[1]) }), n ? h("em", { text: String(n) }) : null]);
    })), h("span", { className: "x56-sp" }), h("b", { className: "x56-date", text: new Date(now).toLocaleDateString(isEs() ? "es" : "en-US", { timeZone: z, weekday: "short", month: "short", day: "numeric" }) }), h("button", { type: "button", className: "x56-focus", onclick: toggleFocus }, [xi("focus", 13), h("b", { text: T("Focus mode") }), xkey("F")])]);
    return [titleRow, top, nav];
  }
  var kkBound = false;
  function openGuide() {
    if (document.querySelector(".ea-gd")) return;
    var dlg = h("dialog", { className: "ea-edit-dlg ea-gd" });
    var GUIDE = [["today", "Have you checked Today's Schedule?", "#ea"], ["planner", "Set Client Schedule", "#ea/plan"], ["inbox", "Sort Client Inbox", "#ea/sweep"], ["travel", "Planning Client's Trip?", "#ea/travel"]];
    var tiles = h("div", { className: "ea-gd-tiles" }, GUIDE.map(function(g) {
      return h("a", { className: "dash-shortcut", href: g[2], onclick: function(e) {
        e.preventDefault();
        dlg.close();
        TK.go(g[2]);
      } }, [h("img", { className: "dash-shortcut-img", src: window.PVBASE + "img/ea-guide/" + g[0] + ".jpg", alt: "", width: "400", height: "300", loading: "lazy" }), h("span", { className: "dash-shortcut-label", text: T(g[1]) })]);
    }));
    dlg.appendChild(h("div", { className: "ea-gd-head" }, [h("b", { text: T("Need a guide?") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "ea-gd-x", "aria-label": T("Close"), onclick: function() {
      dlg.close();
    } }, ["✕"])]));
    dlg.appendChild(h("p", { className: "small muted ea-gd-sub", text: T("Pick what you need to do and we'll take you there.") }));
    dlg.appendChild(tiles);
    dlg.addEventListener("close", function() {
      dlg.remove();
    });
    dlg.addEventListener("click", function(e) {
      var r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  }
  function openPalette() {
    if (!doc || document.querySelector(".ea-kk")) return;
    var cmds = [[T("Quick add a task"), "add"]].concat(SECTIONS.filter(function(x) {
      return x[0] !== "profile";
    }).map(function(x) {
      return [T(x[1]), x[0] === "today" ? "#ea" : "#ea/" + x[3][0]];
    })).concat(TABS.map(function(t) {
      return [T(t[1]), "#ea/" + t[0]];
    })).concat(doc.execs.map(function(w2, i2) {
      return [T("Switch client") + ": " + clientName(w2, i2), "cl:" + w2.id];
    }));
    var dlg = h("dialog", { className: "ea-edit-dlg ea-kk" }), inp = h("input", { type: "text", className: "ea-ws-add", placeholder: T("Type a command or where to go…"), "aria-label": T("Command") }), ul = h("ul", { className: "ea-kk-list" });
    var shown = [], sel = 0;
    function run(c) {
      dlg.close();
      dlg.remove();
      if (c[1] === "add") {
        TK.go("#ea");
        setTimeout(function() {
          var a = document.querySelector(".ea-ws-add");
          if (a) a.focus();
        }, 400);
      } else if (c[1].indexOf("cl:") === 0) {
        select(c[1].slice(3));
        persist();
        TK.go("#ea");
      } else TK.go(c[1]);
    }
    function draw() {
      var q = inp.value.trim().toLowerCase();
      TK.clear(ul);
      shown = cmds.filter(function(c) {
        return !q || c[0].toLowerCase().indexOf(q) !== -1;
      }).slice(0, 9);
      if (sel >= shown.length) sel = 0;
      shown.forEach(function(c, i) {
        ul.appendChild(h("li", { className: "ea-kk-item" + (i === sel ? " is-on" : ""), onclick: function() {
          run(c);
        } }, [c[0]]));
      });
      if (!shown.length) ul.appendChild(h("li", { className: "small muted", text: T("No match.") }));
    }
    inp.addEventListener("input", function() {
      sel = 0;
      draw();
    });
    inp.addEventListener("keydown", function(e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        sel = Math.min(shown.length - 1, sel + 1);
        draw();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        sel = Math.max(0, sel - 1);
        draw();
      } else if (e.key === "Enter" && shown[sel]) {
        e.preventDefault();
        run(shown[sel]);
      }
    });
    dlg.addEventListener("close", function() {
      dlg.remove();
    });
    dlg.addEventListener("click", function(e) {
      var r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
    dlg.appendChild(inp);
    dlg.appendChild(ul);
    document.body.appendChild(dlg);
    dlg.showModal();
    draw();
    inp.focus();
  }
  function bindPalette() {
    if (kkBound) return;
    kkBound = true;
    document.addEventListener("keydown", function(e) {
      if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === "k" && location.hash.indexOf("#ea") === 0) {
        e.preventDefault();
        openPalette();
      }
    });
  }
  TAB_VIEWS.home = function(body) {
    var w = state, ex = w.exec, z = ex.zone, now = Date.now(), today = isoIn(now, z), i = doc.execs.indexOf(w);
    function hm2(ms) {
      return new Date(ms).toLocaleTimeString("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit" });
    }
    var meets = w.meetings.map(function(m) {
      return [m, wsTimes(w, m)];
    }).filter(function(x) {
      return x[1] && isoIn(x[1].s, z) === today;
    }).concat(extEvents(w).filter(function(e) {
      return !e.allDay && e.busy && isoIn(e.start, z) === today;
    }).map(function(e) {
      return [{ title: e.title, ext: true }, { s: e.start, e: e.end }];
    }));
    var items = meets.map(function(x) {
      return { at: hm2(x[1].s), end: hm2(x[1].e), title: x[0].title || T("Untitled meeting"), kind: "meet", ext: !!x[0].ext };
    });
    var blocks = (w.sched && w.sched.blocks || []).filter(function(b) {
      return b.day === weekdayKey(now, z);
    });
    blocks.forEach(function(b) {
      items.push({ at: b.start, end: b.end, title: b.title, kind: "block" });
    });
    items.sort(function(a, c) {
      return String(a.at).localeCompare(String(c.at));
    });
    var dec = w.inbox.filter(function(m) {
      return m.cat === "act" && !m.done;
    });
    var drafts = w.inbox.filter(function(m) {
      return m.cat === "draft" && !m.done;
    });
    var pri = w.priorities.filter(function(p) {
      return !p.done;
    }).sort(function(a, c) {
      return String(a.level).localeCompare(String(c.level));
    });
    var fol = w.follow.filter(function(f) {
      return f.status !== "Done" && f.due && TK.daysFrom(f.due) <= 2;
    }).sort(function(a, c) {
      return String(a.due).localeCompare(String(c.due));
    });
    var trips = w.trips.filter(function(t) {
      var n = TK.daysFrom(t.start);
      return n !== null && n >= 0 && n <= 7;
    });
    var people = (w.contacts || []).filter(function(c) {
      return c.next && TK.daysFrom(c.next) <= 0;
    });
    var ops = (w.ops || []).filter(function(o) {
      return o.next && TK.daysFrom(o.next) <= 0;
    });
    var dateTxt = new Date(now).toLocaleDateString(isEs() ? "es" : "en-US", { timeZone: z, weekday: "long", month: "long", day: "numeric" });
    function stat(n, label, tab, bad) {
      return h("a", { href: "#ea/" + tab, className: "ea-st" + (bad && n ? " is-bad" : "") }, [h("b", { text: String(n) }), h("span", { text: T(label) })]);
    }
    function more(label, hash) {
      return h("a", { className: "ea-more", href: hash, text: T(label) + " →" });
    }
    function list(rows, empty) {
      return rows.length ? h("ul", { className: "ea-list" }, rows) : h("p", { className: "small muted", style: "margin:0", text: T(empty) });
    }
    function dueTxt(d) {
      var n = TK.daysFrom(d);
      return n < 0 ? Math.abs(n) + " " + T(Math.abs(n) === 1 ? "day late" : "days late") : n === 0 ? T("due today") : T("due in") + " " + n + " " + T(n === 1 ? "day" : "days");
    }
    var first = (ex.name || "").trim().split(/\s+/)[0] || T("your executive");
    var nowHm = hm2(now), hourNow0 = parseInt(nowHm.slice(0, 2), 10), hello = hourNow0 < 12 ? T("Good morning") : hourNow0 < 18 ? T("Good afternoon") : T("Good evening");
    var dayName = new Date(now).toLocaleDateString(isEs() ? "es" : "en-US", { timeZone: z, weekday: "long" });
    function mins(t) {
      var p = String(t || "").split(":");
      return p.length > 1 ? +p[0] * 60 + +p[1] : null;
    }
    var nowMin = mins(nowHm);
    var nextM = items.filter(function(x) {
      return mins(x.at) !== null && mins(x.at) >= nowMin;
    })[0];
    var nextTxt = nextM ? T("Next") + ": " + nextM.title + " " + T("at") + " " + nextM.at + " (" + T("in") + " " + (mins(nextM.at) - nowMin) + " " + T("minutes") + ")" : T("Nothing else scheduled today.");
    var clash = null;
    items.forEach(function(a1, i1) {
      items.forEach(function(b1, i2) {
        if (i2 > i1 && !clash && mins(a1.at) !== null && mins(b1.at) !== null && mins(a1.at) < mins(b1.end || a1.at) && mins(b1.at) < mins(a1.end || a1.at)) clash = b1.at < a1.at ? a1.at : b1.at;
      });
    });
    var unsortedN = w.inbox.filter(function(m) {
      return !m.cat && !m.done;
    }).length;
    function chip(cls, icon, text, href) {
      return h("a", { className: "x56-chip " + cls, href }, [xi(icon, 14), h("b", { text })]);
    }
    body.appendChild(h("div", { className: "x56-greet" }, [h("div", {}, [h("h2", {}, [hello + ". " + T("Here's") + " ", h("span", { user: true, text: first }), (isEs() ? " " : "'s ") + dayName + "."]), h("p", { user: true, text: nextTxt })]), h("span", { className: "x56-sp" }), chip("is-red", "tray", unsortedN + " " + T("emails to sort"), "#ea/inbox"), chip("is-amber", "decision", dec.length + " " + T(dec.length === 1 ? "decision waiting" : "decisions waiting"), "#ea/decisions"), chip("is-teal", "check", pri.length + " " + T("tasks left today"), "#ea/today"), clash ? chip("is-clash", "alert", T("Calendar clash") + " " + clash, "#ea/meetings") : null]));
    var go = function() {
      TK.go("#ea");
    };
    var ws = h("div", { className: "x56-ws" + (TK._eaSideClosed ? " no-side" : "") });
    var addIn = h("input", { type: "text", placeholder: T("Add a task. Type / for commands"), "aria-label": T("Add a task") });
    addIn.addEventListener("keydown", function(e) {
      if (e.key === "Enter" && addIn.value.trim()) {
        w.priorities.push({ id: TK.uid(), text: addIn.value.trim(), level: "B", done: false });
        persist();
        go();
      }
    });
    var left = h("section", { className: "x56-list" }, [h("label", { className: "x56-add" }, [xi("plus", 14), addIn, xkey("N")])]);
    function group(title, n, cls, rows, empty) {
      left.appendChild(h("div", { className: "x56-grp " + (cls || "") }, [xi("chev", 12), h("b", { text: T(title) }), h("span", { text: String(n) })]));
      if (rows.length) rows.forEach(function(r) {
        left.appendChild(r);
      });
      else left.appendChild(h("p", { className: "x56-empty", text: T(empty) }));
    }
    function pill(cls, text) {
      return h("span", { className: "x56-pill " + cls, text });
    }
    function nrow(text, pillEl, hot) {
      return h("div", { className: "x56-row" + (hot ? " is-hot" : "") }, [xi("grip", 13), xi("decision", 15), h("span", { className: "x56-rt", user: true, text }), pillEl]);
    }
    var needsRows = dec.slice(0, 4).map(function(m, mi) {
      return nrow((m.subject || "—") + (m.from ? " · " + m.from : ""), pill("is-amber", T("Waiting")), mi === 0);
    }).concat(fol.slice(0, 3).map(function(f) {
      return nrow((f.what || "—") + (f.who ? " · " + f.who : ""), pill("is-red", dueTxt(f.due)));
    }));
    var LV = { A: "is-red", B: "is-teal" };
    function dragable(el, payload) {
      el.draggable = true;
      el.addEventListener("dragstart", function(e) {
        try {
          e.dataTransfer.setData("text/plain", payload);
        } catch (er) {
        }
        TK._eaDrag = payload;
      });
      return el;
    }
    var taskRows = pri.slice(0, 7).map(function(p) {
      if (!p.id) p.id = TK.uid();
      var cb = h("input", { type: "checkbox", "aria-label": T("Done") }), li = h("div", { className: "x56-row" }, [xi("grip", 13), h("label", { className: "x56-cb" }, [cb, h("i")]), p.level ? h("span", { className: "x56-lv " + (LV[p.level] || "is-grey"), text: p.level }) : null, h("span", { className: "x56-rt", user: true, text: p.text }), p.dur ? h("span", { className: "x56-dur", text: p.dur + "m" }) : null]);
      cb.addEventListener("change", function() {
        p.done = cb.checked;
        persist();
        li.classList.toggle("is-done", cb.checked);
      });
      return dragable(li, "task:" + (p.id || ""));
    });
    var waitRows = w.follow.filter(function(f) {
      return f.status !== "Done" && !(f.due && TK.daysFrom(f.due) <= 2);
    }).slice(0, 4).map(function(f) {
      var d = f.due ? TK.daysFrom(f.due) : null;
      return h("div", { className: "x56-row" }, [xi("grip", 13), h("label", { className: "x56-cb" }, [h("input", { type: "checkbox", "aria-label": T("Done"), onchange: function() {
        f.status = "Done";
        persist();
        go();
      } }), h("i")]), h("span", { className: "x56-rt", user: true, text: (f.what || "—") + (f.who ? " · " + f.who : "") }), f.due ? pill(d < 0 ? "is-redline" : "is-grey", dueTxt(f.due)) : null]);
    });
    group("Needs you now", needsRows.length, "is-need", needsRows, "Nothing needs a decision right now.");
    group("Tasks", taskRows.length, "", taskRows, "No tasks yet. Add one above.");
    group("Waiting on others", waitRows.length, "", waitRows, "Nobody owes you anything.");
    left.appendChild(h("div", { className: "x56-hint", text: T("Drag a task onto the calendar to schedule it") }));
    var HOUR0 = 8, PX = 40, calEl = h("div", { className: "x56-grid" });
    for (var hr = HOUR0; hr <= 17; hr++) {
      (function(hr2) {
        var y = 4 + (hr2 - HOUR0) * PX;
        calEl.appendChild(h("i", { className: "x56-line", style: "top:" + y + "px" }));
        calEl.appendChild(h("span", { className: "x56-hl", style: "top:" + (y - 6) + "px", text: hr2 > 12 ? hr2 - 12 + " PM" : hr2 === 12 ? "12 PM" : hr2 + " AM" }));
        var slot = h("i", { className: "x56-slot", style: "top:" + y + "px" });
        slot.addEventListener("dragover", function(e) {
          e.preventDefault();
          slot.classList.add("is-over");
        });
        slot.addEventListener("dragleave", function() {
          slot.classList.remove("is-over");
        });
        slot.addEventListener("drop", function(e) {
          e.preventDefault();
          slot.classList.remove("is-over");
          var pl = TK._eaDrag || "";
          TK._eaDrag = null;
          if (pl.indexOf("task:") !== 0) return;
          var task = w.priorities.filter(function(p) {
            return (p.id || "") === pl.slice(5);
          })[0];
          if (!task) return;
          w.sched = w.sched || { blocks: [] };
          w.sched.blocks = w.sched.blocks || [];
          var st = (hr2 < 10 ? "0" : "") + hr2 + ":00";
          w.sched.blocks.push({ id: TK.uid(), day: weekdayKey(now, z), start: st, end: (hr2 < 9 ? "0" : "") + (hr2 + 1) + ":00", title: task.text, cat: "focus" });
          persist();
          go();
        });
        calEl.appendChild(slot);
      })(hr);
    }
    items.forEach(function(x) {
      var s0 = mins(x.at), e0 = mins(x.end) || (s0 !== null ? s0 + 30 : null);
      if (s0 === null || s0 < HOUR0 * 60 || s0 >= 18 * 60) return;
      var top = 5 + (s0 - HOUR0 * 60) / 60 * PX, hgt = Math.max(18, (e0 - s0) / 60 * PX - 2);
      calEl.appendChild(h("div", { className: "x56-ev " + (x.kind === "block" ? "is-tent" : x.ext ? "is-ext" : "is-meet"), style: "top:" + top + "px;height:" + hgt + "px", title: x.at + "–" + (x.end || "") }, [h("i"), h("b", { user: true, text: x.title })]));
    });
    if (nowMin >= HOUR0 * 60 && nowMin < 18 * 60) {
      var ny = 5 + (nowMin - HOUR0 * 60) / 60 * PX;
      calEl.appendChild(h("i", { className: "x56-now", style: "top:" + ny + "px" }));
      calEl.appendChild(h("i", { className: "x56-nowdot", style: "top:" + (ny - 3.5) + "px" }));
      calEl.appendChild(h("span", { className: "x56-nowt", style: "top:" + (ny - 16) + "px", text: nowHm.replace(/^0/, "") }));
    }
    var cal = h("section", { className: "x56-cal" }, [h("div", { className: "x56-calh" }, [xi("calendar", 16), h("b", { text: new Date(now).toLocaleDateString(isEs() ? "es" : "en-US", { timeZone: z, weekday: "long", month: "short", day: "numeric" }) }), h("span", { className: "x56-sp" }), h("span", { className: "x56-seg" }, [h("a", { className: "is-on", href: "#ea", text: T("Day") }), h("a", { href: "#ea/week", text: T("Week") })]), h("a", { className: "x56-nav2", href: "#ea/meetings", text: "‹  ›" }), h("a", { className: "x56-btn", href: "#ea/meetings" }, [xi("ext", 13), h("b", { text: T("Open in Planner") })])]), calEl]);
    var sideTab = TK._eaSide || "sort", side = h("section", { className: "x56-side" }), unsorted = w.inbox.filter(function(m) {
      return !m.cat && !m.done;
    });
    function sugFor(m) {
      if (!m) return null;
      w.sortRules = w.sortRules || {};
      if (m.from && w.sortRules[m.from]) return [w.sortRules[m.from], true];
      var prev = w.inbox.filter(function(x) {
        return x !== m && x.cat && m.from && x.from === m.from;
      }).pop();
      return prev ? [prev.cat, false] : null;
    }
    function sortTo(ci) {
      var m0 = unsorted[0];
      if (!m0 || !CATS[ci]) return;
      m0.cat = CATS[ci][0];
      TK._eaLast = { m: m0 };
      persist();
      go();
    }
    var BUCKETS = [["act", "alert", "is-b-red", function() {
      return T("Needs") + " " + first;
    }], ["do", "check", "is-b-teal", function() {
      return T("I'll handle it");
    }], ["draft", "pencil", "is-b-blue", function() {
      return T("Draft a reply");
    }], ["delegate", "forward", "is-b-purple", function() {
      return T("Forward");
    }], ["fyi", "eye", "is-b-green", function() {
      return "FYI";
    }], ["archive", "archive", "is-b-grey", function() {
      return T("Archive");
    }]];
    function drawSide() {
      TK.clear(side);
      var TABS_S = [["sort", "Quick sort", "bolt", unsorted.length, "is-red"], ["dec", "Decisions", "decision", dec.length, "is-amber"], ["people", "People", "users", 0, ""]];
      side.appendChild(h("div", { className: "x56-sh" }, TABS_S.map(function(t) {
        return h("button", { type: "button", className: "x56-st" + (sideTab === t[0] ? " is-on" : ""), onclick: function() {
          sideTab = TK._eaSide = t[0];
          drawSide();
        } }, [xi(t[2], 14), h("span", { text: T(t[1]) }), t[3] ? h("em", { className: t[4], text: String(t[3]) }) : null]);
      }).concat([h("span", { className: "x56-sp" }), h("a", { className: "x56-ib", href: sideTab === "sort" ? "#ea/inbox" : sideTab === "dec" ? "#ea/decisions" : "#ea/contacts", title: T("Open full") }, [xi("ext", 13)]), h("button", { type: "button", className: "x56-ib", title: T("Close"), onclick: function() {
        TK._eaSideClosed = true;
        ws.classList.add("no-side");
      } }, [xi("x", 15)])])));
      var sb = h("div", { className: "x56-sb" });
      side.appendChild(sb);
      if (sideTab === "sort") {
        let bucket = function(bi) {
          var B = BUCKETS[bi], isSug = sug && sug[0] === B[0];
          return h("button", { type: "button", className: "x56-bk " + B[2] + (isSug ? " is-sug" : ""), onclick: function() {
            sortTo(bi);
          } }, [h("span", { className: "x56-bkh" }, [xi(B[1], 13), h("b", { text: B[3]() }), xkey(String(bi + 1))]), isSug ? h("em", { text: "✦ " + T("Suggested") + " · Enter" }) : null]);
        };
        var m = unsorted[0], totalN = w.inbox.filter(function(x) {
          return !x.done;
        }).length, doneN = totalN - unsorted.length, sug = sugFor(m);
        if (!m) {
          sb.appendChild(h("p", { className: "x56-empty", text: T("Inbox is sorted. Nothing to triage.") }));
          return;
        }
        sb.appendChild(h("div", { className: "x56-prog" }, [h("b", { text: doneN + 1 + " " + T("of") + " " + totalN }), h("span", { className: "x56-bar", style: "background:linear-gradient(90deg,#1d5c5a " + Math.round(doneN / Math.max(1, totalN) * 100) + "%,#ededE8 0)" }), h("button", { type: "button", className: "x56-btn", disabled: TK._eaLast ? null : "disabled", onclick: function() {
          if (TK._eaLast) {
            TK._eaLast.m.cat = "";
            TK._eaLast = null;
            persist();
            go();
          }
        } }, [h("b", { text: T("Undo") })]), h("button", { type: "button", className: "x56-btn", onclick: function() {
          w.inbox.splice(w.inbox.indexOf(m), 1);
          w.inbox.push(m);
          persist();
          go();
        } }, [h("b", { text: T("Skip") })])]));
        sb.appendChild(h("div", { className: "x56-email" }, [h("div", { className: "x56-et" }, [h("b", { "data-no-translate": "", text: (m.from || "").toUpperCase() })]), h("p", { "data-no-translate": "", text: m.subject || "—" }), m.note ? h("div", { className: "x56-pt" }, [h("b", { text: "•" }), h("span", { "data-no-translate": "", text: m.note })]) : null]));
        sb.appendChild(h("b", { className: "x56-cap", text: T("Where does it go?") }));
        sb.appendChild(h("div", { className: "x56-bkrow" }, [bucket(0), bucket(1), bucket(2)]));
        sb.appendChild(h("div", { className: "x56-bkrow" }, [bucket(3), bucket(4), bucket(5)]));
        if (sug && !sug[1] && m.from) {
          var cn = (CATS.filter(function(c) {
            return c[0] === sug[0];
          })[0] || [0, ""])[1];
          sb.appendChild(h("button", { type: "button", className: "x56-rule", onclick: function() {
            w.sortRules[m.from] = sug[0];
            unsorted.forEach(function(x) {
              if (x.from === m.from) x.cat = sug[0];
            });
            persist();
            go();
          } }, [xi("star", 13), h("b", { text: T("Always send") + " " + m.from + " " + T("to") + " " + T(cn) + "?" }), h("em", { text: T("Yes") })]));
        }
        sb.appendChild(h("div", { className: "x56-keys" }, [["1–6", "sort"], ["Enter", "accept"], ["S", "snooze"], ["Esc", "close"]].map(function(k) {
          return h("span", {}, [xkey(k[0]), " " + T(k[1])]);
        })));
      } else if (sideTab === "dec") {
        sb.appendChild(dec.length ? h("div", { className: "x56-plist" }, dec.slice(0, 6).map(function(m2) {
          return nrow((m2.subject || "—") + (m2.from ? " · " + m2.from : ""), pill("is-amber", T("Waiting")));
        })) : h("p", { className: "x56-empty", text: T("No decisions waiting.") }));
      } else {
        sb.appendChild(people.length ? h("div", { className: "x56-plist" }, people.slice(0, 6).map(function(c) {
          return h("div", { className: "x56-row" }, [xi("users", 15), h("span", { className: "x56-rt", user: true, text: [c.name, c.company].filter(Boolean).join(", ") }), pill("is-amber", T("due"))]);
        })) : h("p", { className: "x56-empty", text: T("No one to contact today.") }));
      }
    }
    drawSide();
    function acceptSug() {
      var m1 = unsorted[0], sg = sugFor(m1);
      if (sg) {
        var ci = BUCKETS.map(function(b) {
          return b[0];
        }).indexOf(sg[0]);
        if (ci >= 0) sortTo(ci);
      }
    }
    var reopen = h("button", { type: "button", className: "x56-reopen", title: T("Show the panel") + " (Q)", onclick: function() {
      TK._eaSideClosed = false;
      ws.classList.remove("no-side");
      drawSide();
    } }, [xi("bolt", 14), h("span", { text: T("Show panel") }), unsorted.length ? h("em", { text: String(unsorted.length) }) : null, h("span", { className: "x56-reopen-k" }, [xkey("Q")])]);
    ws.appendChild(left);
    ws.appendChild(cal);
    ws.appendChild(side);
    ws.appendChild(reopen);
    body.appendChild(ws);
    body.appendChild(h("div", { className: "x56-short" }, [["N", "new task"], ["Q", "quick sort"], ["D", "decisions"], ["F", "focus mode"], ["⌘K", "commands"]].map(function(k) {
      return h("span", {}, [xkey(k[0]), " " + T(k[1])]);
    })));
    bindPalette();
    bindKeys(function(k) {
      if ("123456".indexOf(k) !== -1) {
        if (sideTab === "sort") sortTo(+k - 1);
      } else if (k === "enter") {
        if (sideTab === "sort") acceptSug();
      } else if (k === "s") {
        if (sideTab === "sort" && unsorted[0]) {
          w.inbox.splice(w.inbox.indexOf(unsorted[0]), 1);
          w.inbox.push(unsorted[0]);
          persist();
          go();
        }
      } else if (k === "escape") {
        TK._eaSideClosed = true;
        ws.classList.add("no-side");
      } else if (k === "n") {
        addIn.focus();
      } else if (k === "q") {
        sideTab = TK._eaSide = "sort";
        TK._eaSideClosed = false;
        ws.classList.remove("no-side");
        drawSide();
      } else if (k === "d") {
        sideTab = TK._eaSide = "dec";
        TK._eaSideClosed = false;
        ws.classList.remove("no-side");
        drawSide();
      } else if (k === "f") {
        toggleFocus();
      }
    });
    var coming = trips.map(function(t) {
      return h("li", { className: "ea-li" }, [h("span", { "data-no-translate": "", text: "✈ " + (t.name || t.dest || "—") + " · " + t.start + (t.end ? " → " + t.end : "") })]);
    }).concat(ops.slice(0, 3).map(function(o) {
      return h("li", { className: "ea-li" }, [h("span", { "data-no-translate": "", text: "↻ " + (o.what || "—") })]);
    }));
    if (coming.length) body.appendChild(TK.card("Also coming up", [list(coming, "No trips or routine tasks due."), h("div", { className: "ea-more-row" }, [more("Travel", "#ea/travel")])]));
    if (!ex.name) body.appendChild(h("div", { className: "x56-tip" }, [h("span", { text: T("Start with their profile: name, time zone and working hours make every other tool smarter.") }), h("button", { type: "button", className: "x56-btn", onclick: function() {
      var b2 = document.querySelector(".x56-seeprof");
      if (b2) b2.click();
    } }, [h("b", { text: "☷ " + T("See Profile") })])]));
  };
  TAB_VIEWS.week = TAB_VIEWS.routine;
  function plannerRow(active) {
    var cur = SETTINGS_IDS.indexOf(active) !== -1 ? "settings" : active === "today" ? "brief" : active;
    return h("div", { className: "x56-prow" }, [[["plan", "Plan", "calendar"], ["brief", "Brief", "pencil"], ["settings", "Settings", "focus"]].map(function(t) {
      return h("a", { href: "#ea/" + t[0], className: "x56-ptab" + (cur === t[0] ? " is-on" : ""), "aria-current": cur === t[0] ? "page" : null }, [xi(t[2], 14), h("b", { text: T(t[1]) })]);
    }), h("span", { className: "x56-sp" }), h("span", { className: "x56-prow-r" })].reduce(function(a, b) {
      return a.concat(b);
    }, []));
  }
  var AREA_ICON = { sweep: "tray", inbox: "bolt", drafts: "pencil", templates: "star", contacts: "users", autopilot: "focus", travel: "plane", expenses: "check" };
  function areaRow(sec, active) {
    return h("div", { className: "x56-prow" }, sec[3].map(function(id) {
      return h("a", { href: "#ea/" + id, className: "x56-ptab" + (active === id ? " is-on" : ""), "aria-current": active === id ? "page" : null }, [xi(AREA_ICON[id] || "star", 14), h("b", { text: T(tabName(id)) })]);
    }));
  }
  TAB_VIEWS.sweep = function(body) {
    var w = state, ex = w.exec, first = (ex.name || "").trim().split(/\s+/)[0] || T("your executive");
    var inbox = w.inbox.filter(function(m) {
      return !m.done;
    }), unsorted = inbox.filter(function(m) {
      return !m.cat;
    }), sortedN = inbox.filter(function(m) {
      return ruleFor(m);
    }).length;
    var by = function(c) {
      return inbox.filter(function(m) {
        return m.cat === c;
      });
    }, act = by("act"), mine = by("do"), drafts = by("draft"), fwd = by("delegate"), fyi = by("fyi"), arch = by("archive");
    var fol = w.follow.filter(function(f) {
      return f.status !== "Done";
    });
    var oldest = fol.reduce(function(m, f) {
      var n = f.due ? -TK.daysFrom(f.due) : 0;
      return n > m ? n : m;
    }, 0);
    var h1 = (/* @__PURE__ */ new Date()).getHours(), hello = h1 < 12 ? T("Good morning") : h1 < 18 ? T("Good afternoon") : T("Good evening");
    var setUp = !!state.autopilot, rsw = rulesOf(), prov = (state.autopilot && state.autopilot.provider) === "outlook" ? ["M", "#1d5c5a"] : ["G", "#2e70b2"], hitN = inbox.filter(function(m) {
      return ruleFor(m);
    }).length;
    body.appendChild(h("div", { className: "x56-conn x57-conn" }, [h("span", { className: "x56-gtile", style: "background:" + prov[1], text: prov[0] }), h("span", { className: "x56-conn-t" }, [h("span", { className: "x57-ce" }, [h("b", { "data-no-translate": "", text: ex.email || first + "'s inbox" }), setUp ? h("em", { className: "x57-badge", text: T("Set up") }) : h("em", { className: "x57-badge is-off", text: T("Not set up") })]), h("span", { className: "small muted", text: setUp ? (state.autoSort === false ? T("Auto-sort is off") : T("Auto-sort is on")) + " · " + hitN + " " + T("sorted by your rules") : T("Answer a few questions and Puente builds the sort rules.") })]), h("span", { className: "x56-sp" }), h("a", { className: "x56-apbtn", href: setUp ? "#ea/sorted" : "#ea/autopilot" }, [xi("refresh", 13), h("b", { text: setUp ? T("Run now") : T("Set up") })]), setUp ? h("a", { className: "x56-apbtn", href: "#ea/autopilot" }, [xi("sliders", 13), h("b", { text: T("Settings") })]) : null]));
    body.appendChild(h("div", { className: "x56-sweeph" }, [h("span", { className: "x56-sun", "aria-hidden": "true", text: "☀" }), h("div", {}, [h("h2", { text: hello + ". " + unsorted.length + " " + T(unsorted.length === 1 ? "email needs a look." : "emails need a look.") }), h("p", { className: "small muted", text: sortedN + " " + T("more were sorted for you since yesterday.") })]), h("span", { className: "x56-sp" }), unsorted.length ? h("a", { className: "x56-cta", href: "#ea" }, [xi("bolt", 14), h("b", { text: T("Start Quick sort") + " · " + unsorted.length + " " + T("left") + " →" })]) : null]));
    var STATS = [["is-red", T("Needs") + " " + first, act.length, "Decisions and signatures", true], ["is-teal", "Mine to handle", mine.length, "Reply, book or forward"], ["is-amber", "Waiting on replies", fol.length, oldest ? "Oldest " + oldest + " days" : "Nobody is late"], ["is-blue", "Drafts to approve", drafts.length, "Sent to " + first], ["is-grey", "FYI and filed", fyi.length + arch.length, "Nothing to do"]];
    body.appendChild(h("div", { className: "x56-stats" }, STATS.map(function(x) {
      return h("a", { className: "x56-stat " + x[0] + (x[4] ? " is-hot" : ""), href: x[4] ? "#ea/decisions" : "#ea/inbox" }, [h("span", { className: "x56-sdot" }), h("b", { text: x[1].indexOf(first) !== -1 ? x[1] : T(x[1]) }), h("strong", { text: String(x[2]) }), h("span", { className: "small muted", text: T(x[3]) })]);
    })));
    var grid = h("div", { className: "x56-sgrid" }), left = h("div", { className: "x56-scol" }), right = h("div", { className: "x56-scol x56-sright" });
    left.appendChild(h("section", { className: "x56-scard" }, [h("div", { className: "x56-sch" }, [xi("alert", 15), h("b", { text: T("Needs") + " " + first }), h("em", { text: String(act.length) }), h("span", { className: "x56-sp" }), h("a", { href: "#ea/decisions", text: T("See all") + " →" })]), act.length ? h("div", {}, act.slice(0, 3).map(function(m) {
      return h("div", { className: "x56-sitem" }, [h("div", { className: "x56-sit" }, [h("small", { "data-no-translate": "", text: (m.from || "").toUpperCase() }), h("b", { "data-no-translate": "", text: m.subject || "—" }), m.note ? h("span", { className: "small muted", "data-no-translate": "", text: noteLines(m)[0] || m.note }) : null, m.due ? h("em", { className: "x57-due", text: T("Due") + " " + m.due }) : null]), h("div", { className: "x56-sbtns" }, [h("a", { className: "x56-apbtn is-red", href: "#ea/indec", onclick: function() {
        addDec(m);
      } }, [xi("decision", 13), h("b", { text: T("Add to decisions") })]), h("a", { className: "x56-apbtn", href: "#ea/summary/" + m.id }, [xi("doc", 13), h("b", { text: T("Open summary") })])])]);
    })) : h("p", { className: "x56-empty", text: T("Nothing needs a decision right now.") })]));
    var cats = rulesOf().filter(function(r) {
      return !r.then.quick;
    }).map(function(r) {
      return [r.name, inbox.filter(function(m) {
        var x = ruleFor(m);
        return x && x.rule === r;
      }).length, r.color];
    }).concat([[T("Needs your eyes"), inbox.filter(function(m) {
      return !ruleFor(m);
    }).length, "#1d5c5a"]]), tot = cats.reduce(function(a, c) {
      return a + c[1];
    }, 0);
    left.appendChild(h("section", { className: "x56-scard" }, [h("div", { className: "x56-sch" }, [xi("search", 15), h("b", { text: T("Sorted for you") }), h("em", { className: "is-teal", text: sortedN + " " + T("emails") }), h("span", { className: "x56-sp" }), h("a", { href: "#ea/inbox", text: T("Review") + " →" })]), h("div", { className: "x56-sbar" }, tot ? cats.filter(function(c) {
      return c[1];
    }).map(function(c) {
      return h("i", { style: "flex:" + c[1] + ";background:" + c[2] });
    }) : [h("i", { style: "flex:1;background:#ededE8" })]), h("div", { className: "x56-slg" }, cats.map(function(c) {
      return h("span", {}, [h("i", { style: "background:" + c[2] }), T(c[0]) + " " + c[1]]);
    }))]));
    var st = guideSteps(), dn = st.filter(function(x) {
      return x.done;
    }).length;
    right.appendChild(h("section", { className: "x56-scard is-tint" }, [h("div", { className: "x56-sch" }, [xi("check", 15), h("b", { text: T("Get set up") }), h("span", { className: "x56-sp" }), h("span", { className: "small", text: dn + " " + T("of") + " " + st.length })]), h("div", { className: "x56-gbar" }, [h("i", { style: "width:" + Math.round(dn / st.length * 100) + "%" })]), h("div", { className: "x56-gl" }, st.slice(0, 5).map(function(x) {
      return h("a", { href: x.href, className: x.done ? "is-done" : "" }, [h("i", {}, [x.done ? "✓" : ""]), h("span", { text: T(x.title) }), x.done ? null : h("em", { text: T("Do it") + " →" })]);
    }))]));
    var spamN = inbox.filter(function(m) {
      var x = ruleFor(m);
      return x && x.rule.then.spam;
    }).length;
    var QA = [["shield", "Review possible spam", spamN + " " + T("to check"), "#ea/sorted"], ["list", "Add or edit a sort rule", rulesOf().length - 1 + " " + T("rules"), "#ea/rules"], ["pencil", "Draft from a template", T("English and Spanish"), "#ea/templates"], ["clock", "See who hasn't replied", fol.length + " " + T("waiting"), "#ea/waiting"]];
    right.appendChild(h("section", { className: "x56-scard" }, [h("div", { className: "x56-sch" }, [xi("bolt", 15), h("b", { text: T("Quick actions") })]), h("div", { className: "x56-qa" }, QA.map(function(q) {
      return h("a", { href: q[3] }, [h("span", {}, [h("b", { text: T(q[1]) }), h("small", { text: q[2] })]), xi("chev", 12, "x56-setgo")]);
    }))]));
    grid.appendChild(left);
    grid.appendChild(right);
    body.appendChild(grid);
  };
  var oldInboxTable = TAB_VIEWS.inbox;
  TAB_VIEWS.table = function(body) {
    body.appendChild(inboxTabs("table"));
    oldInboxTable(body);
  };
  var IN_TABS = [["sweep", "Sweep", "sun"], ["inbox", "Quick sort", "bolt"], ["sorted", "Sorted for you", "filter"], ["rules", "Rules", "list"], ["indec", "Decisions", "decision"], ["drafts", "Drafts", "pencil"], ["waiting", "Waiting on", "clock"], ["autopilot", "Setup", "sliders"]];
  var IN_IDS = IN_TABS.map(function(t) {
    return t[0];
  }).concat(["summary", "templates", "contacts"]);
  function inboxTabs(active) {
    var cur = active === "summary" ? "sweep" : active;
    var nav = h("nav", { className: "x57-tabs", "aria-label": T("Inbox") }, IN_TABS.map(function(t) {
      return h("a", { href: "#ea/" + t[0], className: "x57-tab" + (cur === t[0] ? " is-on" : ""), "aria-current": cur === t[0] ? "page" : null }, [xi(t[2], 14), h("b", { text: T(t[1]) })]);
    }));
    nav.appendChild(h("span", { className: "x56-sp" }));
    [["table", "Email list"], ["templates", "Templates"], ["contacts", "People"]].forEach(function(t) {
      nav.appendChild(h("a", { href: "#ea/" + t[0], className: "x57-tab x57-tab-s" + (active === t[0] ? " is-on" : ""), text: T(t[1]) }));
    });
    return nav;
  }
  var BK = [["act", "Needs", "alert", "#c2572e", "She decides", "is-act"], ["do", "I'll handle it", "check", "#1d5c5a", "Reply, book, forward", ""], ["draft", "Draft a reply", "pencil", "#2e70b2", "For her approval", ""], ["delegate", "Forward", "forward", "#6b4fa1", "To the right person", ""], ["fyi", "FYI", "eye", "#407d3b", "Read, then file", ""], ["archive", "Archive", "archive", "#6b6f6f", "Nothing to do", ""]];
  function bkName(k, first) {
    var b = BK.filter(function(x) {
      return x[0] === k;
    })[0];
    return b ? k === "act" ? T("Needs") + " " + first : T(b[1]) : T("Not sorted");
  }
  function exFirst() {
    return (state.exec.name || "").trim().split(/\s+/)[0] || T("your executive");
  }
  function inboxEmpty(body) {
    body.appendChild(h("div", { className: "x57-card x57-empty" }, [h("b", { text: T("No emails yet") }), h("p", { className: "small muted", text: T("Add the emails from today's inbox, or load the practice inbox to try it.") }), h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
      state.inbox = state.inbox.filter(function(m) {
        return m.practice === void 0;
      }).concat(PRACTICE.map(function(p, i) {
        return { id: TK.uid(), practice: i, from: p[0], subject: p[1], cat: "", note: "" };
      }));
      persist();
      TK.go("#ea/inbox");
    } }, [h("b", { text: T("Load practice inbox") })]), h("button", { type: "button", className: "x56-apbtn", onclick: function() {
      state.inbox.push({ id: TK.uid(), from: "", subject: "", cat: "", note: "" });
      persist();
      TK.go("#ea/table");
    } }, [h("b", { text: "+ " + T("Add an email") })])])]));
  }
  function inHead(icon, color, title, sub, right) {
    return h("div", { className: "x57-head" }, [h("span", { className: "x57-ic", style: "background:" + color }, [xi(icon, 16)]), h("div", { className: "x57-ht" }, [h("h2", { text: title }), sub ? h("p", { className: "small", text: sub }) : null]), h("span", { className: "x56-sp" }), right || null]);
  }
  function btnO(label, icon, fn, cls) {
    return h("button", { type: "button", className: "x56-apbtn" + (cls ? " " + cls : ""), onclick: fn }, [icon ? xi(icon, 13) : null, h("b", { text: label })]);
  }
  function swi(on, fn, label) {
    var b = h("button", { type: "button", className: "x56-sw" + (on ? " is-on" : ""), role: "switch", "aria-checked": on ? "true" : "false", "aria-label": label || "" }, [h("i")]);
    b.addEventListener("click", function() {
      on = !on;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-checked", on ? "true" : "false");
      fn(on);
    });
    return b;
  }
  var RULE_COLORS = ["#6b4fa1", "#c2572e", "#a8730a", "#2e70b2", "#407d3b", "#4a5759"];
  function defaultRules() {
    function R(id, name, color, conds, then, extra) {
      return Object.assign({ id, name, color, on: true, match: "any", conds, vip: false, not: [], then }, extra || {});
    }
    return [R("r1", "Important", "#c2572e", [{ f: "sender", op: "vip", words: [] }, { f: "subject", op: "contains", words: ["urgent", "signature", "deadline"] }], { label: "Important", skip: false, read: 0, notify: true, star: true }), R("r2", "Possible spam", "#a8730a", [{ f: "subject", op: "contains", words: ["you won", "act now", "gift card", "wire transfer"] }], { label: "Possible spam", skip: false, read: 0, notify: false, spam: true }), R("r3", "Subscriptions", "#6b4fa1", [{ f: "sender", op: "contains", words: ["no-reply", "noreply@", "newsletter", "deals@", "marketing"] }, { f: "subject", op: "contains", words: ["% off", "weekly digest", "your order shipped", "sale"] }, { f: "email", op: "unsub", words: [] }], { label: "Subscriptions", skip: true, read: 1, notify: false }, { not: ["invoice", "signature", "urgent"], vip: true }), R("r4", "Bills and receipts", "#2e70b2", [{ f: "subject", op: "contains", words: ["receipt", "invoice", "order confirmation"] }], { label: "Bills and receipts", skip: true, read: 0, notify: false }), R("r5", "Everything else", "#4a5759", [], { label: "", skip: false, read: 0, notify: false, quick: true })];
  }
  function rulesOf() {
    if (!state.inboxRules) {
      state.inboxRules = defaultRules();
    }
    return state.inboxRules;
  }
  function vipList() {
    return String(state.autopilot && state.autopilot.vips || "").split(/[\n,]/).map(function(x) {
      return x.trim().toLowerCase();
    }).filter(Boolean);
  }
  function condHit(c, m) {
    var from = String(m.from || "").toLowerCase(), subj = String(m.subject || "").toLowerCase(), all = from + " " + subj + " " + String(m.note || "").toLowerCase();
    if (c.op === "vip") {
      var v = vipList();
      return v.some(function(x) {
        return from.indexOf(x) !== -1;
      });
    }
    if (c.op === "unsub") return /unsubscribe|no-reply|noreply|newsletter|digest/.test(all);
    var hay = c.f === "sender" ? from : c.f === "subject" ? subj : all;
    return (c.words || []).some(function(w) {
      return w && hay.indexOf(String(w).toLowerCase()) !== -1;
    });
  }
  function why(c, m) {
    if (c.op === "vip") return T("VIP sender");
    if (c.op === "unsub") return T("unsubscribe link");
    var hay = c.f === "sender" ? String(m.from || "").toLowerCase() : String(m.subject || "").toLowerCase(), w = (c.words || []).filter(function(x) {
      return x && hay.indexOf(String(x).toLowerCase()) !== -1;
    })[0];
    return (c.f === "sender" ? T("sender") : T("subject")) + ": " + (w || "");
  }
  function ruleMatch(r, m) {
    if (!r.on || r.then.quick) return null;
    var conds = r.conds.filter(function(c) {
      return c.op === "vip" || c.op === "unsub" || c.words && c.words.length;
    });
    if (!conds.length) return null;
    var hits = conds.filter(function(c) {
      return condHit(c, m);
    });
    if (r.match === "all" ? hits.length !== conds.length : !hits.length) return null;
    if (r.not && r.not.length) {
      var s = (String(m.from || "") + " " + String(m.subject || "")).toLowerCase();
      if (r.not.some(function(w) {
        return w && s.indexOf(String(w).toLowerCase()) !== -1;
      })) return null;
    }
    return hits[0];
  }
  function ruleFor(m) {
    var rs = rulesOf();
    for (var i = 0; i < rs.length; i++) {
      var c = ruleMatch(rs[i], m);
      if (c) return { rule: rs[i], cond: c };
    }
    return null;
  }
  function ruleSummary(r) {
    var parts = r.conds.filter(function(c) {
      return c.op === "vip" || c.op === "unsub" || c.words && c.words.length;
    }).map(function(c) {
      if (c.op === "vip") return T("VIP senders");
      if (c.op === "unsub") return T("has unsubscribe link");
      return (c.f === "sender" ? T("sender has") : T("subject has")) + " " + c.words.slice(0, 5).join(", ");
    });
    return parts.length ? T("If") + " " + parts.join(r.match === "all" ? " " + T("and") + " " : ", " + T("or") + " ") : T("Anything no rule caught");
  }
  function thenSummary(r) {
    var t = r.then, p = [];
    if (t.quick) return [T("Send to Quick sort")];
    p.push(t.skip ? T("Label") : t.spam ? T("Label only") : T("Keep in inbox"));
    if (t.skip) p.push(T("Skip inbox"));
    if (t.star) p.push(T("Star"));
    if (t.notify) p.push(T("Notify"));
    if (t.spam) p.push(T("Never deleted"));
    if (t.read) p.push(T("Read after") + " " + t.read + " " + T(t.read === 1 ? "day" : "days"));
    return p;
  }
  function cnt(r) {
    return state.inbox.filter(function(m) {
      var x = ruleFor(m);
      return x && x.rule === r;
    }).length;
  }
  function easy(m) {
    return !m.cat && !m.done && /no-reply|noreply|newsletter|digest|unsubscribe|notification|sale|% off/i.test(String(m.from || "") + " " + String(m.subject || "") + " " + String(m.note || ""));
  }
  function suggest(m) {
    var s = (String(m.from || "") + " " + String(m.subject || "") + " " + String(m.note || "")).toLowerCase();
    if (easy(m)) return "archive";
    if (/signature|sign|approve|decision|board|yes or no|confirm attendance/.test(s)) return "act";
    if (/reply|call|proposal|meeting|schedule|book/.test(s)) return "do";
    if (/draft/.test(s)) return "draft";
    if (/flight|cancel|receipt|invoice|report|fyi/.test(s)) return "fyi";
    return "do";
  }
  function noteLines(m) {
    return String(m.note || "").split(/\n|•|;\s+/).map(function(x) {
      return x.replace(/^[-*]\s*/, "").trim();
    }).filter(Boolean);
  }
  var qs = { total: 0, skipped: [], hist: [], last: null, review: false, snooze: {} };
  TAB_VIEWS.inbox = function(body) {
    var first = exFirst();
    var all = state.inbox.filter(function(m) {
      return !m.done && !m.cat;
    });
    if (!state.inbox.length) {
      body.appendChild(inboxTabs("inbox"));
      inboxEmpty(body);
      return;
    }
    body.appendChild(inboxTabs("inbox"));
    var wrap = h("div");
    body.appendChild(wrap);
    if (qs.total < all.length + qs.hist.length) qs.total = all.length + qs.hist.length;
    function queue() {
      var q = state.inbox.filter(function(m) {
        return !m.done && !m.cat && !qs.snooze[m.id];
      });
      return q.filter(function(m) {
        return qs.skipped.indexOf(m.id) === -1;
      }).concat(q.filter(function(m) {
        return qs.skipped.indexOf(m.id) !== -1;
      }));
    }
    function sortIt(m, k) {
      qs.hist.push({ id: m.id, prev: m.cat || "", note: m.note });
      m.cat = k;
      qs.last = { id: m.id, k, from: m.from };
      var inp = wrap.querySelector(".x57-qnote");
      if (inp && inp.value.trim()) {
        m.note = (m.note ? m.note + "\n" : "") + inp.value.trim();
      }
      persist();
      draw();
    }
    function undo() {
      var u = qs.hist.pop();
      if (!u) return;
      var m = state.inbox.filter(function(x) {
        return x.id === u.id;
      })[0];
      if (m) {
        m.cat = u.prev;
        m.note = u.note;
      }
      qs.last = null;
      persist();
      draw();
    }
    function draw() {
      TK.clear(wrap);
      var q = queue(), m = q[0], done = qs.total - q.length;
      wrap.appendChild(inHead("bolt", "#c2572e", T("Quick sort"), null, null));
      var head = wrap.firstChild;
      head.querySelector(".x57-ht").appendChild(h("span", { className: "x57-qpos" }, [q.length ? done + 1 + " " + T("of") + " " + qs.total : T("All sorted"), h("span", { className: "x57-qbar" }, [h("i", { style: "width:" + (qs.total ? Math.round(done / qs.total * 100) : 100) + "%" })])]));
      head.querySelector(".x57-ht").classList.add("is-row");
      head.appendChild(btnO(T("Undo"), "undo", undo));
      head.appendChild(btnO(T("Skip"), "skip", function() {
        if (m) {
          qs.skipped.push(m.id);
          draw();
        }
      }));
      head.appendChild(h("button", { type: "button", className: "x57-link", text: "? " + T("Shortcuts"), onclick: function() {
        TK.toast(T("1–6 sort · Enter accept suggestion · S snooze · Z undo"), "ok");
      } }));
      if (!m) {
        wrap.appendChild(h("div", { className: "x57-card x57-empty" }, [h("b", { text: T("Everything is sorted.") }), h("p", { className: "small muted", text: T("Nice work. See what needs a decision next.") }), h("div", { className: "x57-acts" }, [h("a", { className: "x56-apbtn is-red", href: "#ea/indec" }, [h("b", { text: T("Open Decisions") })]), h("a", { className: "x56-apbtn", href: "#ea/sweep" }, [h("b", { text: T("Back to Sweep") })])])]));
        return;
      }
      var sg = suggest(m), cols = h("div", { className: "x57-cols" }), L = h("div", { className: "x57-col" }), R = h("div", { className: "x57-col x57-right" });
      var lines2 = noteLines(m);
      L.appendChild(h("div", { className: "x57-card x57-mail" }, [h("div", { className: "x57-mt" }, [h("small", { "data-no-translate": "", text: String(m.from || "").toUpperCase() }), h("span", { className: "x56-sp" }), h("small", { className: "muted", text: m.when || "" })]), h("h3", { "data-no-translate": "", text: m.subject || "—" }), lines2.length ? h("ul", {}, lines2.map(function(x) {
        return h("li", { "data-no-translate": "", text: x });
      })) : h("p", { className: "small muted", text: T("No summary yet. Add a note below, or open the original email.") }), m.ask ? h("div", { className: "x57-ask" }, [h("small", { text: T("ASKED OF") + " " + first.toUpperCase() }), h("b", { text: m.ask }), h("span", { className: "x56-sp" }), m.due ? h("em", { text: T("Due") + " " + m.due }) : null]) : null, h("div", { className: "x57-ml" }, [h("button", { type: "button", className: "x57-link", text: T("Show original email") + " ▾", onclick: function() {
        var o = L.querySelector(".x57-orig");
        o.hidden = !o.hidden;
      } }), m.link ? h("a", { className: "x57-link", href: m.link, target: "_blank", rel: "noopener", text: T("Open in Gmail") + " ↗" }) : null]), h("div", { className: "x57-orig", hidden: true, "data-no-translate": "", text: m.body || T("From") + ": " + (m.from || "") + "\n" + T("Subject") + ": " + (m.subject || "") })]));
      L.appendChild(h("div", { className: "x57-q", text: T("WHERE DOES IT GO?") }));
      var grid = h("div", { className: "x57-bk" });
      BK.forEach(function(b, i) {
        var isS = b[0] === sg;
        grid.appendChild(h("button", { type: "button", className: "x57-b x57-b-" + b[0] + (isS ? " is-sug" : ""), style: "--c:" + b[3], onclick: function() {
          sortIt(m, b[0]);
        } }, [h("span", { className: "x57-bt" }, [xi(b[2], 15), h("b", { text: b[0] === "act" ? T("Needs") + " " + first : T(b[1]) }), h("span", { className: "x56-sp" }), h("kbd", { text: String(i + 1) })]), h("small", { text: b[0] === "act" ? T("She decides") : T(b[4]) }), isS ? h("span", { className: "x57-sg" }, [h("i", { text: "✦ " + T("Suggested") }), h("kbd", { text: "Enter" })]) : null]));
      });
      L.appendChild(grid);
      var inp = h("input", { type: "text", className: "x57-qnote", placeholder: T("Add a note for") + " " + first + " " + T("(optional): e.g. I recommend attending") });
      L.appendChild(h("div", { className: "x57-nrow" }, [h("button", { type: "button", className: "x57-snz", onclick: snooze }, ["⏰ " + T("Snooze") + " ▾"]), h("kbd", { text: "S" }), inp]));
      L.appendChild(h("div", { className: "x57-keys" }, [h("b", { text: T("Keys") + ":" }), h("kbd", { text: "1–6" }), T("sort"), h("kbd", { text: "Enter" }), T("accept suggestion"), h("kbd", { text: "S" }), T("snooze"), h("kbd", { text: "Z" }), T("undo")]));
      function snooze() {
        qs.snooze[m.id] = true;
        draw();
        TK.toast(T("Snoozed until tomorrow."), "ok");
      }
      if (qs.last) {
        var lm = state.inbox.filter(function(x) {
          return x.id === qs.last.id;
        })[0], same = state.inbox.filter(function(x) {
          return !x.cat && !x.done && qs.last.from && x.from === qs.last.from;
        }).length;
        R.appendChild(h("div", { className: "x57-card is-tint" }, [h("div", { className: "x57-lh" }, [h("span", { text: "✓ " + T("Last one: sorted as") + " " + bkName(qs.last.k, first) }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x57-undo", text: T("Undo"), onclick: undo })]), h("b", { className: "x57-lq", text: T("Always send email from") + " " + (qs.last.from || T("this sender")) + " " + T("to") + " " + bkName(qs.last.k, first) + "?" }), h("p", { className: "small", text: T("It will apply to") + " " + same + " " + T("older emails and every new one. You can change it in Rules.") }), h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
          var rs = rulesOf(), k = qs.last.k;
          rs.splice(Math.max(rs.length - 1, 0), 0, { id: TK.uid(), name: T("Always") + " " + bkName(k, first), color: (BK.filter(function(b) {
            return b[0] === k;
          })[0] || [])[3] || "#4a5759", on: true, match: "any", conds: [{ f: "sender", op: "contains", words: [String(qs.last.from).toLowerCase()] }], not: [], then: { label: bkName(k, first), skip: false, read: 0, notify: false, bucket: k } });
          state.inbox.forEach(function(x) {
            if (!x.cat && !x.done && x.from === qs.last.from) x.cat = k;
          });
          qs.last = null;
          persist();
          TK.toast(T("Rule saved."), "ok");
          draw();
        } }, [h("b", { text: "✓ " + T("Yes, always") })]), btnO(T("Just this one"), null, function() {
          qs.last = null;
          draw();
        })])]));
      }
      R.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("list", 15), h("b", { text: T("Up next") + " · " + (q.length - 1) + " " + T("left") })]), h("div", { className: "x57-up" }, q.slice(1, 5).map(function(x) {
        return h("div", {}, [h("small", { "data-no-translate": "", text: String(x.from || "").toUpperCase() }), h("b", { "data-no-translate": "", text: x.subject || "—" })]);
      }))]));
      var ez = q.filter(easy);
      if (ez.length) R.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("archive", 15), h("b", { text: T("Clear the easy ones") })]), h("p", { className: "small", text: ez.length + " " + T("emails look like newsletters or notifications.") }), h("div", { className: "x57-acts" }, [btnO(T("Review") + " " + ez.length, "eye", function() {
        qs.skipped = q.filter(function(x) {
          return !easy(x);
        }).map(function(x) {
          return x.id;
        });
        draw();
      }), btnO(T("Archive all") + " " + ez.length, "archive", function() {
        ez.forEach(function(x) {
          qs.hist.push({ id: x.id, prev: "", note: x.note });
          x.cat = "archive";
        });
        persist();
        draw();
      })])]));
      cols.appendChild(L);
      cols.appendChild(R);
      wrap.appendChild(cols);
      qs.cur = m;
      qs.sortIt = sortIt;
      qs.sg = sg;
      qs.undo = undo;
      qs.snoozeFn = snooze;
    }
    draw();
    if (!qs.bound) {
      qs.bound = true;
      document.addEventListener("keydown", function(e) {
        if (!qs.cur || !document.querySelector(".x57-bk") || /input|textarea|select/i.test((e.target || {}).tagName || "") || e.metaKey || e.ctrlKey) return;
        var k = e.key;
        if (/^[1-6]$/.test(k)) {
          e.preventDefault();
          qs.sortIt(qs.cur, BK[Number(k) - 1][0]);
        } else if (k === "Enter") {
          e.preventDefault();
          qs.sortIt(qs.cur, qs.sg);
        } else if (k === "s" || k === "S") {
          qs.snoozeFn();
        } else if (k === "z" || k === "Z") {
          qs.undo();
        }
      });
    }
  };
  var sf = { teach: null };
  TAB_VIEWS.sorted = function(body) {
    var first = exFirst();
    body.appendChild(inboxTabs("sorted"));
    if (!state.inbox.length) {
      inboxEmpty(body);
      return;
    }
    var wrap = h("div");
    body.appendChild(wrap);
    function draw() {
      TK.clear(wrap);
      var rs = rulesOf(), auto = state.autoSort !== false, items = state.inbox.filter(function(m) {
        return !m.done;
      });
      var matched = items.map(function(m) {
        return { m, x: ruleFor(m) };
      }), hit = matched.filter(function(e) {
        return e.x;
      }), rest = matched.filter(function(e) {
        return !e.x;
      }).map(function(e) {
        return e.m;
      });
      wrap.appendChild(inHead("filter", "#6b4fa1", T("Sorted for you"), T("Today") + " · " + hit.length + " " + T("emails sorted automatically by your rules. Check anything that looks wrong."), h("span", { className: "x57-hr" }, [h("b", { text: T("Auto-sort") }), swi(auto, function(v) {
        state.autoSort = v;
        persist();
      }, T("Auto-sort")), btnO(T("Run now"), "refresh", function() {
        TK.toast(T("Sorted") + " " + hit.length + " " + T("emails with your rules."), "ok");
        draw();
      })])));
      wrap.appendChild(h("div", { className: "x57-steps" }, [["1", "Important first", "VIPs and your urgent words", "#c2572e"], ["2", "Your rules, in order", "Strings you typed", "#6b4fa1"], ["3", "Suggestions for the rest", "Suggest only", "#2e70b2"], ["4", "You confirm", "In Quick sort", "#1d5c5a"]].reduce(function(a, s, i) {
        if (i) a.push(h("span", { className: "x57-ar", text: "→" }));
        a.push(h("div", { className: "x57-step", style: "--c:" + s[3] }, [h("b", { text: s[0] + "  " + T(s[1]) }), h("small", { text: T(s[2]) })]));
        return a;
      }, [])));
      var groups = rs.filter(function(r) {
        return !r.then.quick;
      });
      wrap.appendChild(h("div", { className: "x57-tiles" }, groups.slice(0, 4).map(function(r) {
        return h("div", { className: "x57-tile", style: "--c:" + r.color }, [h("small", { text: T(r.name) }), h("b", { text: String(hit.filter(function(e) {
          return e.x.rule === r;
        }).length) })]);
      }).concat([h("div", { className: "x57-tile", style: "--c:#1d5c5a" }, [h("small", { text: T("Needs your eyes") }), h("b", { text: String(rest.length) })])])));
      var cols = h("div", { className: "x57-cols" }), L = h("div", { className: "x57-col" }), R = h("div", { className: "x57-col x57-right" });
      var order = [rs[1], rs[2], rs[0], rs[3]].concat(rs.slice(4)).filter(function(r) {
        return r && !r.then.quick;
      });
      var shown = 0;
      order.forEach(function(r) {
        var list = hit.filter(function(e) {
          return e.x.rule === r;
        });
        if (!list.length) return;
        shown++;
        var note = r.then.spam ? T("Labelled only. Never deleted. Check these.") : r.then.skip ? T("Skipped the inbox.") + (r.then.read ? " " + T("Marked read after") + " " + r.then.read + " " + T(r.then.read === 1 ? "day." : "days.") : "") : T("Kept in the inbox") + (r.then.star ? " " + T("and starred.") : ".");
        L.appendChild(h("div", { className: "x57-card x57-grp" }, [h("div", { className: "x57-gh" }, [h("span", { className: "x57-pill", style: "background:" + r.color, text: T(r.name) }), h("small", { text: note })]), h("div", {}, list.map(function(e) {
          return h("div", { className: "x57-row" }, [h("div", {}, [h("b", { "data-no-translate": "", text: e.m.from || "—" }), h("small", { className: "muted", text: " " + (e.m.when || "") })]), h("div", { className: "x57-rs", "data-no-translate": "", text: e.m.subject || "" }), h("small", {}, [T("matched") + ": ", h("mark", { text: why(e.x.cond, e.m) })]), h("button", { type: "button", className: "x57-nr", text: r.then.spam ? T("Not spam") : T("Not right?"), onclick: function() {
            sf.teach = { id: e.m.id, rule: r.id };
            draw();
          } })]);
        }))]));
      });
      if (!shown) L.appendChild(h("div", { className: "x57-card x57-empty" }, [h("b", { text: T("No rule has matched yet") }), h("p", { className: "small muted", text: T("Add or edit a rule, then it sorts new mail here.") }), h("a", { className: "x56-apbtn", href: "#ea/rules" }, [h("b", { text: T("Open Rules") })])]));
      if (sf.teach) {
        var tm = state.inbox.filter(function(x) {
          return x.id === sf.teach.id;
        })[0], moveTo = sf.teach.to || rs[0] && rs[0].id;
        if (tm) {
          var sel = h("select", { className: "x57-sel" }, rs.filter(function(r) {
            return !r.then.quick;
          }).map(function(r) {
            return h("option", { value: r.id, text: T(r.name), selected: r.id === moveTo });
          }));
          sel.addEventListener("change", function() {
            sf.teach.to = sel.value;
          });
          var cA = h("input", { type: "checkbox", checked: true }), cB = h("input", { type: "checkbox" });
          R.appendChild(h("div", { className: "x57-card is-tint x57-teach" }, [h("b", { className: "x57-tt", text: T("Not right? Teach it") }), h("p", { className: "small", "data-no-translate": "", text: (tm.from || "") + " · " + (tm.subject || "") }), h("div", { className: "x57-trow" }, [h("span", { text: T("Move it to") }), sel]), h("label", { className: "x57-ck" }, [cA, T("Always do this for") + " " + (tm.from || "")]), h("label", { className: "x57-ck" }, [cB, T("Add") + ' "' + String(tm.subject || "").split(/\s+/).slice(0, 2).join(" ").toLowerCase() + '" ' + T("as an exception to the old rule")]), h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
            var to = rs.filter(function(r) {
              return r.id === (sf.teach.to || sel.value);
            })[0], from = rs.filter(function(r) {
              return r.id === sf.teach.rule;
            })[0];
            if (cB.checked && from) {
              from.not = from.not || [];
              var w = String(tm.subject || "").split(/\s+/).slice(0, 2).join(" ").toLowerCase();
              if (w) from.not.push(w);
            }
            if (cA.checked && to && tm.from) {
              var cd = to.conds.filter(function(c) {
                return c.f === "sender" && c.op === "contains";
              })[0];
              if (!cd) {
                cd = { f: "sender", op: "contains", words: [] };
                to.conds.unshift(cd);
              }
              cd.words.push(String(tm.from).toLowerCase());
            }
            sf.teach = null;
            persist();
            TK.toast(T("Rule updated."), "ok");
            draw();
          } }, [h("b", { text: "✓ " + T("Move and update rule") })]), btnO(T("Just this one"), null, function() {
            sf.teach = null;
            draw();
          })])]));
        }
      }
      R.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("eye", 15), h("b", { text: T("Needs your eyes") }), h("span", { className: "x56-sp" }), h("em", { className: "x57-n", text: String(rest.length) })]), h("p", { className: "small", text: T("No rule matched these. Our best guess is shown for each. You confirm.") }), h("div", { className: "x57-up" }, rest.slice(0, 3).map(function(m) {
        return h("div", {}, [h("b", { "data-no-translate": "", text: m.from || "—" }), h("span", { "data-no-translate": "", text: m.subject || "" }), h("small", { className: "x57-sugg", text: "✦ " + T("Suggested") + ": " + bkName(suggest(m), first) })]);
      })), h("div", { className: "x57-acts" }, [h("a", { className: "x56-apbtn is-red", href: "#ea/inbox" }, [xi("bolt", 13), h("b", { text: T("Open Quick sort") })]), btnO(T("Accept all suggestions"), "check", function() {
        rest.forEach(function(m) {
          m.cat = suggest(m);
        });
        persist();
        TK.toast(T("Suggestions accepted."), "ok");
        draw();
      })])]));
      R.appendChild(h("div", { className: "x57-card is-tint x57-ai" }, [h("div", { className: "x57-ait" }, [h("b", { text: T("Suggest a bucket for unmatched mail") }), h("small", { text: T("Suggest only. It never moves mail without a rule or your OK.") })]), swi(state.suggestOn !== false, function(v) {
        state.suggestOn = v;
        persist();
      }, T("Suggest"))]));
      cols.appendChild(L);
      cols.appendChild(R);
      wrap.appendChild(cols);
    }
    draw();
  };
  var rl = { sel: null, draft: null, tf: "", ts: "" };
  TAB_VIEWS.rules = function(body) {
    body.appendChild(inboxTabs("rules"));
    var wrap = h("div");
    body.appendChild(wrap);
    function clone(o) {
      return JSON.parse(JSON.stringify(o));
    }
    function draw() {
      TK.clear(wrap);
      var rs = rulesOf(), auto = state.autoSort !== false;
      if (!rl.sel || !rs.filter(function(r) {
        return r.id === rl.sel;
      })[0]) rl.sel = (rs[2] || rs[0]).id;
      var cur = rs.filter(function(r) {
        return r.id === rl.sel;
      })[0], dr = rl.draft && rl.draft.id === cur.id ? rl.draft : rl.draft = clone(cur);
      wrap.appendChild(inHead("list", "#6b4fa1", T("Sort rules"), T("Teach it what's spam, important or a subscription. Rules run top to bottom and the first match wins."), h("span", { className: "x57-hr" }, [btnO(T("Add from a template") + " ▾", "doc", function() {
        var t = { id: TK.uid(), name: T("Invoices"), color: "#2e70b2", on: true, match: "any", conds: [{ f: "subject", op: "contains", words: ["invoice", "statement"] }], vip: false, not: [], then: { label: T("Invoices"), skip: true, read: 0, notify: false } };
        rs.splice(rs.length - 1, 0, t);
        rl.sel = t.id;
        rl.draft = null;
        persist();
        draw();
      }), btnO("+ " + T("New rule"), null, function() {
        var t = { id: TK.uid(), name: T("New rule"), color: "#2e70b2", on: true, match: "any", conds: [{ f: "subject", op: "contains", words: [] }], vip: false, not: [], then: { label: T("New rule"), skip: false, read: 0, notify: false } };
        rs.splice(rs.length - 1, 0, t);
        rl.sel = t.id;
        rl.draft = null;
        persist();
        draw();
      }, "is-red")])));
      wrap.appendChild(h("div", { className: "x57-note", text: "🔒 " + T("Nothing is ever deleted or sent. Rules only add labels, skip the inbox or mark mail read. Possible spam is labelled for you to check.") }));
      wrap.appendChild(h("div", { className: "x57-auto" }, [swi(auto, function(v) {
        state.autoSort = v;
        persist();
      }, T("Sort new mail automatically")), h("div", { className: "x57-ait" }, [h("b", { text: T("Sort new mail automatically with these rules") }), h("small", { text: T("Checks every 15 minutes") + " · " + state.inbox.filter(function(m) {
        return ruleFor(m);
      }).length + " " + T("emails sorted") + " · " + state.inbox.filter(function(m) {
        return !ruleFor(m) && !m.done;
      }).length + " " + T("left for you") })]), h("span", { className: "x56-sp" }), btnO(T("Run now"), "refresh", function() {
        TK.toast(T("Sorted with your rules."), "ok");
        draw();
      }), h("a", { className: "x56-apbtn is-red", href: "#ea/sorted" }, [xi("eye", 13), h("b", { text: T("See what it did") + " →" })])]));
      var cols = h("div", { className: "x57-rcols" }), L = h("div", { className: "x57-col x57-rl" }), R = h("div", { className: "x57-card x57-edit" });
      rs.forEach(function(r, i) {
        L.appendChild(h("div", { className: "x57-rr" + (r.id === rl.sel ? " is-on" : ""), onclick: function(e) {
          if (e.target.closest(".x56-sw")) return;
          rl.sel = r.id;
          rl.draft = null;
          draw();
        } }, [h("div", { className: "x57-rt" }, [xi("grip", 12, "x57-gp"), h("small", { text: String(i + 1) }), h("span", { className: "x57-pill", style: "background:" + r.color, text: T(r.name) }), h("span", { className: "x56-sp" }), swi(r.on, function(v) {
          r.on = v;
          persist();
        }, r.name)]), h("div", { className: "x57-if", text: ruleSummary(r) }), h("div", { className: "x57-then" }, [h("b", { text: "→ " + thenSummary(r).join(" · ") }), h("small", { text: cnt(r) + " " + T("emails") + " · 30 " + T("days") })])]));
      });
      L.appendChild(h("div", { className: "x57-card x57-test" }, [h("div", { className: "x56-apct" }, [xi("search", 15), h("b", { text: T("Test an email") })]), h("label", { className: "x57-lab", text: T("FROM") }), h("input", { type: "text", className: "x57-in", value: rl.tf, oninput: function() {
        rl.tf = this.value;
        showT();
      } }), h("label", { className: "x57-lab", text: T("SUBJECT") }), h("input", { type: "text", className: "x57-in", value: rl.ts, oninput: function() {
        rl.ts = this.value;
        showT();
      } }), h("div", { className: "x57-tres" })]));
      function showT() {
        var box = L.querySelector(".x57-tres");
        if (!box) return;
        TK.clear(box);
        if (!rl.tf && !rl.ts) return;
        var x = ruleFor({ from: rl.tf, subject: rl.ts });
        box.appendChild(x ? h("div", { className: "x57-match" }, [h("b", { text: T("Matches") + " " }), h("span", { className: "x57-pill", style: "background:" + x.rule.color, text: T(x.rule.name) }), h("small", { text: " " + T("rule") + " " + (rs.indexOf(x.rule) + 1) }), h("p", { className: "small", text: T("Because") + " " + why(x.cond, { from: rl.tf, subject: rl.ts }) + "." })]) : h("div", { className: "x57-match is-none" }, [h("b", { text: T("No rule matches.") }), h("p", { className: "small", text: T("It would go to Quick sort.") })]));
      }
      showT();
      var th = dr.then;
      R.appendChild(h("div", { className: "x57-eh" }, [xi("sliders", 15), h("b", { text: T("Edit rule") + " " + (rs.indexOf(cur) + 1) }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x57-del", text: T("Delete"), onclick: function() {
        if (rs.length < 2 || !confirm(T("Delete this rule?"))) return;
        rs.splice(rs.indexOf(cur), 1);
        rl.draft = null;
        rl.sel = null;
        persist();
        draw();
      } })]));
      R.appendChild(h("div", { className: "x57-nm" }, [h("input", { type: "text", className: "x57-in x57-nmin", value: dr.name, oninput: function() {
        dr.name = this.value;
      } })].concat(RULE_COLORS.map(function(c) {
        return h("button", { type: "button", className: "x57-dot" + (dr.color === c ? " is-on" : ""), style: "background:" + c, "aria-label": c, onclick: function() {
          dr.color = c;
          draw();
        } });
      }))));
      if (dr.then.quick) {
        R.appendChild(h("p", { className: "small muted", text: T("This catch-all sends everything no other rule caught to Quick sort.") }));
      } else {
        let ck = function(label, key, extra) {
          var i = h("input", { type: "checkbox", checked: key === "read" ? !!th.read : !!th[key] });
          i.addEventListener("change", function() {
            if (key === "read") th.read = i.checked ? Number(rd.value) : 0;
            else if (key === "label") th.label = i.checked ? lab.value : "";
            else th[key] = i.checked;
          });
          return h("label", { className: "x57-ck x57-then-r" }, [i, label, extra || null]);
        };
        var mt = h("select", { className: "x57-sel" }, [h("option", { value: "any", text: T("ANY of these"), selected: dr.match === "any" }), h("option", { value: "all", text: T("ALL of these"), selected: dr.match === "all" })]);
        mt.addEventListener("change", function() {
          dr.match = mt.value;
        });
        R.appendChild(h("div", { className: "x57-lab2" }, [T("WHEN AN EMAIL MATCHES"), mt]));
        dr.conds.forEach(function(c, ci) {
          var fsel = h("select", { className: "x57-sel" }, [["sender", "Sender"], ["subject", "Subject"], ["email", "Email"]].map(function(o) {
            return h("option", { value: o[0], text: T(o[1]), selected: c.f === o[0] });
          })), osel = h("select", { className: "x57-sel" }, (c.f === "email" || c.op === "unsub" ? [["unsub", "has an unsubscribe link"]] : c.op === "vip" ? [["vip", "is a VIP"]] : [["contains", "contains"]]).map(function(o) {
            return h("option", { value: o[0], text: T(o[1]), selected: c.op === o[0] });
          }));
          fsel.addEventListener("change", function() {
            c.f = fsel.value;
            if (c.f === "email") {
              c.op = "unsub";
            } else if (c.op === "unsub" || c.op === "vip") {
              c.op = "contains";
            }
            draw();
          });
          var chips = c.op === "unsub" || c.op === "vip" ? null : h("div", { className: "x57-chips" }, (c.words || []).map(function(w, wi) {
            return h("span", { className: "x57-chip" }, [w, h("button", { type: "button", text: "✕", "aria-label": T("Remove"), onclick: function() {
              c.words.splice(wi, 1);
              draw();
            } })]);
          }).concat([addInput(function(v) {
            c.words.push(v);
            draw();
          }, c.f === "subject" ? "+ " + T("add") : "+ " + T("type a word, press Enter"))]));
          R.appendChild(h("div", { className: "x57-cond" }, [h("div", { className: "x57-cr" }, [fsel, osel, h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x57-rm", text: T("Remove"), onclick: function() {
            dr.conds.splice(ci, 1);
            draw();
          } })]), chips]));
        });
        R.appendChild(h("button", { type: "button", className: "x57-add", onclick: function() {
          dr.conds.push({ f: "subject", op: "contains", words: [] });
          draw();
        } }, ["+ " + T("Add a condition"), h("small", { text: " " + T("Sender · Subject · Contains words in the message · Has attachment") })]));
        var vip = h("input", { type: "checkbox", checked: !!dr.vip });
        vip.addEventListener("change", function() {
          dr.vip = vip.checked;
        });
        R.appendChild(h("div", { className: "x57-butnot" }, [h("b", { text: T("BUT NOT IF") }), h("label", { className: "x57-ck" }, [vip, T("The sender is a VIP or in Contacts")]), h("div", { className: "x57-chips" }, (dr.not || []).map(function(w, wi) {
          return h("span", { className: "x57-chip" }, [w, h("button", { type: "button", text: "✕", onclick: function() {
            dr.not.splice(wi, 1);
            draw();
          } })]);
        }).concat([addInput(function(v) {
          dr.not = dr.not || [];
          dr.not.push(v);
          draw();
        }, "+ " + T("subject has..."))]))]));
        var lab = h("select", { className: "x57-sel" }, [dr.name].concat(rs.map(function(r) {
          return r.name;
        })).filter(function(x, i, a) {
          return a.indexOf(x) === i;
        }).map(function(n) {
          return h("option", { value: n, text: n, selected: (th.label || dr.name) === n });
        }));
        lab.addEventListener("change", function() {
          th.label = lab.value;
        });
        var rd = h("select", { className: "x57-sel" }, [[1, "1 day"], [3, "3 days"], [7, "7 days"]].map(function(o) {
          return h("option", { value: o[0], text: T(o[1]), selected: Number(th.read) === o[0] });
        }));
        rd.addEventListener("change", function() {
          th.read = Number(rd.value);
        });
        R.appendChild(h("div", { className: "x57-lab2", text: T("THEN") }));
        R.appendChild(ck(T("Add the label") + " ", "label", lab));
        R.appendChild(ck(T("Skip the inbox"), "skip"));
        R.appendChild(ck(T("Mark as read after") + " ", "read", rd));
        R.appendChild(ck(T("Notify me"), "notify"));
        var pv = state.inbox.filter(function(m) {
          return ruleMatch(Object.assign({}, dr, { on: true }), m);
        });
        R.appendChild(h("div", { className: "x57-prev" }, [h("div", { className: "x57-pt" }, [h("b", { text: T("Would have caught") + " " + pv.length + " " + T("of your last") + " " + state.inbox.length + " " + T("emails") }), h("span", { className: "x56-sp" }), h("a", { href: "#ea/sorted", text: T("See all") })])].concat(pv.slice(0, 3).map(function(m) {
          return h("div", { className: "x57-pr", "data-no-translate": "" }, [h("b", { text: m.from || "—" }), " " + (m.subject || "")]);
        }))));
      }
      var save = function(apply) {
        var i = rs.indexOf(cur);
        if (!dr.name.trim()) dr.name = T("Rule");
        rs[i] = dr;
        if (!dr.then.label && !dr.then.quick) dr.then.label = dr.name;
        if (apply) {
          state.inbox.forEach(function(m) {
            var x = ruleFor(m);
            if (x && x.rule === dr && x.rule.then.bucket && !m.cat) m.cat = x.rule.then.bucket;
          });
        }
        rl.draft = null;
        persist();
        TK.toast(apply ? T("Saved and applied to existing mail.") : T("Rule saved."), "ok");
        draw();
      };
      R.appendChild(h("div", { className: "x57-acts x57-sv" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
        save(false);
      } }, [h("b", { text: "✓ " + T("Save rule") })]), btnO("✓ " + T("Save and apply to existing mail"), null, function() {
        save(true);
      }), btnO("✕ " + T("Cancel"), null, function() {
        rl.draft = null;
        draw();
      })]));
      cols.appendChild(L);
      cols.appendChild(R);
      wrap.appendChild(cols);
    }
    function addInput(fn, ph) {
      var i = h("input", { type: "text", className: "x57-chipin", placeholder: ph });
      i.addEventListener("keydown", function(e) {
        if (e.key === "Enter" && i.value.trim()) {
          e.preventDefault();
          fn(i.value.trim());
        }
      });
      return i;
    }
    draw();
  };
  TAB_VIEWS.summary = function(body, sub) {
    var first = exFirst();
    body.appendChild(inboxTabs("summary"));
    if (!state.inbox.length) {
      inboxEmpty(body);
      return;
    }
    var wrap = h("div");
    body.appendChild(wrap);
    var f = "all";
    var cur = sub || null;
    function draw() {
      TK.clear(wrap);
      var items = state.inbox.filter(function(m) {
        return !m.done;
      });
      var list = items.filter(function(m) {
        return f === "all" ? true : f === "act" ? m.cat === "act" : m.cat === "do";
      });
      var sel = items.filter(function(m) {
        return m.id === cur;
      })[0] || list[0];
      wrap.appendChild(h("div", { className: "x57-sync" }, [h("i", { className: "x57-ok" }), h("span", { text: T("Your inbox, sorted by hand and by rules.") }), h("span", { className: "x56-sp" }), h("a", { className: "x57-link", href: "#ea/summary", text: "↻ " + T("Refresh") })]));
      wrap.appendChild(h("div", { className: "x57-stats" }, [["#c2572e", T("Needs") + " " + first, items.filter(function(m) {
        return m.cat === "act";
      }).length, "decisions and signatures", 1], [null, "Mine to handle", items.filter(function(m) {
        return m.cat === "do";
      }).length, "reply, book or forward"], [null, "Waiting on replies", state.follow.filter(function(x) {
        return x.status !== "Done";
      }).length, "open follow-ups"], [null, "Drafts to approve", items.filter(function(m) {
        return m.cat === "draft";
      }).length, "sent to " + first], [null, "Sorted for you", items.filter(function(m) {
        return ruleFor(m);
      }).length, "bills, receipts, news"]].map(function(s) {
        return h("a", { className: "x57-st" + (s[4] ? " is-hot" : ""), href: s[4] ? "#ea/indec" : "#ea/inbox" }, [h("small", { text: s[1].indexOf(first) !== -1 ? s[1] : T(s[1]) }), h("b", { text: String(s[2]) }), h("small", { text: T(s[3]) })]);
      })));
      var cols = h("div", { className: "x57-cols x57-sum" }), L = h("div", { className: "x57-card x57-ml2" }), R = h("div", { className: "x57-card x57-ai2" });
      L.appendChild(h("div", { className: "x57-lt" }, [h("b", { text: T("Needs a look") + " · " + items.filter(function(m) {
        return !m.cat;
      }).length + " " + T("new") }), h("span", { className: "x56-sp" })].concat([["all", "All"], ["act", "Needs " + first], ["do", "Mine"]].map(function(c) {
        return h("button", { type: "button", className: "x57-fc" + (f === c[0] ? " is-on" : ""), text: c[0] === "act" ? T("Needs") + " " + first : T(c[1]), onclick: function() {
          f = c[0];
          draw();
        } });
      }))));
      list.forEach(function(m) {
        var b2 = BK.filter(function(x) {
          return x[0] === m.cat;
        })[0];
        L.appendChild(h("button", { type: "button", className: "x57-li" + (sel && m.id === sel.id ? " is-on" : ""), onclick: function() {
          cur = m.id;
          draw();
        } }, [h("div", { className: "x57-lr" }, [h("small", { "data-no-translate": "", text: String(m.from || "").toUpperCase() }), h("small", { className: "muted", text: m.when || "" })]), h("b", { "data-no-translate": "", text: m.subject || "—" }), noteLines(m)[0] ? h("span", { "data-no-translate": "", text: noteLines(m)[0] }) : null, b2 ? h("em", { className: "x57-tg", style: "--c:" + b2[3], text: m.cat === "act" ? T("Needs") + " " + first : T(b2[1]) }) : null]));
      });
      if (!list.length) L.appendChild(h("p", { className: "small muted", text: T("Nothing in this view.") }));
      if (sel) {
        var lines2 = noteLines(sel), b = BK.filter(function(x) {
          return x[0] === sel.cat;
        })[0], sg = suggest(sel);
        R.appendChild(h("div", { className: "x57-rh" }, [xi("doc", 15), h("b", { text: T("Summary") }), h("span", { className: "x56-sp" }), b ? h("em", { className: "x57-tg is-solid", style: "--c:" + b[3], text: sel.cat === "act" ? T("Needs") + " " + first : T(b[1]) }) : null]));
        [["DATE", sel.when || "—"], ["FROM", sel.from || "—"]].forEach(function(x) {
          R.appendChild(h("div", { className: "x57-kv" }, [h("small", { text: T(x[0]) }), h("span", { "data-no-translate": "", text: x[1] })]));
        });
        R.appendChild(h("div", { className: "x57-kv" }, [h("small", { text: T("TOPIC") }), h("b", { "data-no-translate": "", text: sel.subject || "—" })]));
        R.appendChild(h("div", { className: "x57-pts" }, [h("small", { text: T("MAIN POINTS") }), lines2.length ? h("ul", {}, lines2.map(function(x) {
          return h("li", { "data-no-translate": "", text: x });
        })) : h("p", { className: "small muted", text: T("No notes yet. Add one in Quick sort.") })]));
        if (sel.ask) R.appendChild(h("div", { className: "x57-ask" }, [h("small", { text: T("ASKED OF") + " " + first.toUpperCase() }), h("b", { text: sel.ask }), h("span", { className: "x56-sp" }), sel.due ? h("em", { text: T("Due") + " " + sel.due }) : null]));
        R.appendChild(h("div", { className: "x57-kv" }, [h("small", { text: T("SUGGESTED") }), h("em", { className: "x57-tg", style: "--c:#c2572e", text: sg === "act" ? T("Executive decides") : bkName(sg, first) })]));
        R.appendChild(h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
          sel.cat = "act";
          addDec(sel);
          persist();
          TK.toast(T("Added to decisions."), "ok");
          draw();
        } }, [xi("decision", 13), h("b", { text: T("Add to decisions") })]), btnO(T("Draft a reply"), "pencil", function() {
          sel.cat = "draft";
          persist();
          draw();
        }), sel.link ? h("a", { className: "x56-apbtn", href: sel.link, target: "_blank", rel: "noopener" }, [xi("mail", 13), h("b", { text: T("Open in Gmail") + " ↗" })]) : null]));
        R.appendChild(h("div", { className: "x57-foot" }, [h("small", { className: "muted", text: T("Check the original before acting.") })]));
      } else R.appendChild(h("p", { className: "small muted", text: T("Pick an email to see its summary.") }));
      cols.appendChild(L);
      cols.appendChild(R);
      wrap.appendChild(cols);
    }
    draw();
  };
  TAB_VIEWS.waiting = function(body) {
    body.appendChild(inboxTabs("waiting"));
    TAB_VIEWS.follow(body);
  };
  function decList() {
    if (!state.inDec) state.inDec = [];
    return state.inDec;
  }
  function decOptions(title) {
    var s = String(title || "").toLowerCase();
    return /attend|join|meeting/.test(s) ? ["Attend", "Decline", "Send a delegate"] : /sign|lease|contract/.test(s) ? ["Sign", "Ask for changes"] : /confirm|date|deliver/.test(s) ? ["Yes", "No", "Call me"] : ["Approve", "Decline", "Ask for changes"];
  }
  function addDec(m) {
    var L = decList();
    if (L.some(function(d) {
      return d.mail === m.id;
    })) return false;
    L.push({ id: TK.uid(), mail: m.id, title: m.subject || T("Decision"), from: m.from || "", due: m.due || "", rec: noteLines(m)[0] || "", options: decOptions(m.subject), status: "send", sel: true, log: [] });
    persist();
    return true;
  }
  function decLog(t) {
    var lg = state.decLog = state.decLog || [];
    lg.unshift({ at: Date.now(), t });
    if (lg.length > 20) lg.length = 20;
  }
  function decEmail(list, first, remind) {
    var n = list.length, subj = remind ? T("Reminder") + ": " + n + " " + T(n === 1 ? "decision is waiting for you" : "decisions are waiting for you") : n + " " + T(n === 1 ? "decision needs you today" : "decisions need you today");
    var body = T("Good morning") + ", " + first + ".\n" + n + " " + T(n === 1 ? "decision needs you today." : "decisions need you today.") + " " + T("It takes about a minute.") + "\n\n" + list.map(function(d, i) {
      return i + 1 + " " + T("of") + " " + n + (d.due ? "  (" + T("Due") + " " + d.due + ")" : "") + "\n" + d.title + "\n" + (d.rec ? T("Your assistant recommends") + ": " + d.rec + "\n" : "") + T("Reply with") + ": " + d.options.join(" / ") + "\n";
    }).join("\n") + "\n" + T("Your answers go straight to your assistant.");
    return { subject: subj, body };
  }
  TAB_VIEWS.indec = function(body) {
    var first = exFirst(), ex = state.exec;
    body.appendChild(inboxTabs("indec"));
    var wrap = h("div");
    body.appendChild(wrap);
    function chipRow(d) {
      var row = h("div", { className: "x57-ans" }, [h("small", { text: T("She can answer") + ":" })]);
      d.options.forEach(function(o, i) {
        row.appendChild(h("span", { className: "x57-opt" }, [o, h("button", { type: "button", text: "✕", "aria-label": T("Remove"), onclick: function() {
          d.options.splice(i, 1);
          persist();
          draw();
        } })]));
      });
      row.appendChild(h("button", { type: "button", className: "x57-opt is-add", text: "+ " + T("option"), onclick: function() {
        var v = window.prompt(T("New answer option"));
        if (v && v.trim()) {
          d.options.push(v.trim());
          persist();
          draw();
        }
      } }));
      return row;
    }
    function draw() {
      TK.clear(wrap);
      var L = decList(), send = L.filter(function(d) {
        return d.status === "send";
      }), wait = L.filter(function(d) {
        return d.status === "waiting";
      }), dec = L.filter(function(d) {
        return d.status === "decided";
      }), dn = L.filter(function(d) {
        return d.status === "done";
      }), sel = send.filter(function(d) {
        return d.sel;
      });
      var head = inHead("decision", "#6b4fa1", T("Decisions for") + " " + first, T("Everything that needs her yes or no, in one list. She answers in one tap."), h("span", { className: "x57-hr" }, [btnO("+ " + T("Add decision"), null, function() {
        var t = window.prompt(T("What needs her decision?"));
        if (t && t.trim()) {
          L.push({ id: TK.uid(), title: t.trim(), from: "", due: "", rec: "", options: decOptions(t), status: "send", sel: true });
          persist();
          draw();
        }
      }), h("button", { type: "button", className: "x56-apbtn is-red", disabled: !sel.length, onclick: function() {
        sendNow(sel);
      } }, [xi("forward", 13), h("b", { text: T("Send to") + " " + first + " · " + sel.length })])]));
      wrap.appendChild(head);
      function tile(k, n, label, tint) {
        return h("button", { type: "button", className: "x57-dt" + (tint ? " is-hot" : ""), onclick: function() {
          var el = wrap.querySelector(".x57-sec-" + k);
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        } }, [h("b", { text: String(n) }), h("span", { text: label })]);
      }
      wrap.appendChild(h("div", { className: "x57-dts" }, [tile("send", send.length, T("To send"), true), tile("wait", wait.length, T("Waiting on") + " " + first), tile("dec", dec.length, T("Decided")), tile("done", dn.length, T("Done"))]));
      var cols = h("div", { className: "x57-cols x57-dcols" }), Lc = h("div", { className: "x57-col" }), R = h("div", { className: "x57-col x57-right" });
      if (!L.length) Lc.appendChild(h("div", { className: "x57-card x57-empty" }, [h("b", { text: T("No decisions yet") }), h("p", { className: "small muted", text: T("Open an email and press Add to decisions, or add one yourself.") }), h("a", { className: "x56-apbtn", href: "#ea/sweep" }, [h("b", { text: T("Go to Sweep") })])]));
      if (send.length) {
        var sc = h("div", { className: "x57-card x57-sec-send" }, [h("div", { className: "x57-dh" }, [h("input", { type: "checkbox", checked: sel.length === send.length, onchange: function() {
          var v = this.checked;
          send.forEach(function(d) {
            d.sel = v;
          });
          persist();
          draw();
        } }), h("b", { text: T("Ready to send") + " · " + sel.length + " " + T("selected") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x57-link", text: T("Select all"), onclick: function() {
          send.forEach(function(d) {
            d.sel = true;
          });
          draw();
        } })])]);
        send.forEach(function(d) {
          var rec = h("div", { className: "x57-rec" }, [h("small", { text: T("MY RECOMMENDATION") }), h("span", { "data-no-translate": "", text: d.rec || T("Add your recommendation") }), h("button", { type: "button", className: "x57-link", text: T("Edit"), onclick: function() {
            var v = window.prompt(T("Your recommendation for") + " " + first, d.rec || "");
            if (v !== null) {
              d.rec = v.trim();
              persist();
              draw();
            }
          } })]);
          sc.appendChild(h("div", { className: "x57-dc" }, [h("div", { className: "x57-dct" }, [h("input", { type: "checkbox", checked: !!d.sel, onchange: function() {
            d.sel = this.checked;
            persist();
            draw();
          } }), xi("decision", 14, "x57-dic"), h("b", { "data-no-translate": "", text: d.title }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: d.due ? "x57-duep" : "x57-link", title: T("Set the deadline"), text: d.due ? T("Due") + " " + d.due : "+ " + T("Due"), onclick: function() {
            var v = window.prompt(T("Deadline in her time zone, as YYYY-MM-DD HH:MM (leave empty for none)"), d.dueLocal || "");
            if (v === null) return;
            v = v.trim();
            if (v && !/^\d{4}-\d{2}-\d{2} \d{1,2}:\d{2}$/.test(v)) {
              TK.toast(T("Use YYYY-MM-DD HH:MM, for example 2026-11-26 12:00"), "error");
              return;
            }
            d.dueLocal = v;
            var dt = v ? new Date(v.replace(" ", "T")) : null;
            d.due = dt && !isNaN(dt) ? dt.toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }).replace(",", "") : "";
            persist();
            draw();
          } }), h("button", { type: "button", className: "x57-x", "aria-label": T("Remove"), text: "✕", onclick: function() {
            L.splice(L.indexOf(d), 1);
            persist();
            draw();
          } })]), d.from ? h("small", { className: "x57-from", "data-no-translate": "", text: T("From email") + ": " + d.from }) : null, rec, chipRow(d)]));
        });
        Lc.appendChild(sc);
      }
      if (wait.length) Lc.appendChild(h("div", { className: "x57-card x57-sec-wait" }, [h("div", { className: "x57-dh" }, [xi("clock", 14), h("b", { text: T("Waiting on") + " " + first }), h("em", { className: "x57-n is-amber", text: String(wait.length) })])].concat(wait.map(function(d) {
        var ans = h("select", { className: "x57-sel", "aria-label": T("Record her answer") }, [h("option", { value: "", text: T("Record her answer") + " ▾" })].concat(d.options.map(function(o) {
          return h("option", { value: o, text: o });
        })));
        ans.addEventListener("change", function() {
          if (!ans.value) return;
          d.status = "decided";
          d.answer = ans.value;
          decLog(first + " " + T("answered") + ": " + d.title);
          persist();
          draw();
        });
        return h("div", { className: "x57-wr" }, [h("div", { className: "x57-wt" }, [h("b", { "data-no-translate": "", text: d.title }), h("small", { text: T("Sent") + " " + new Date(d.sentAt || Date.now()).toLocaleDateString() + " · " + T("no answer yet") })]), ans, btnO(T("Remind"), "bell", function() {
          if (!d.batch) {
            TK.toast(T("Send it first."), "error");
            return;
          }
          TK.api("/api/toolkit/ea-decisions/" + encodeURIComponent(d.batch) + "/remind", { method: "POST", body: {} }).then(function() {
            decLog(T("Reminded") + " " + first + ": " + d.title);
            persist();
            TK.toast(T("Reminder sent."), "ok");
            draw();
          }, function(e) {
            TK.toast(e && e.message || T("Couldn't send."), "error");
          });
        })]);
      }))));
      if (dec.length) Lc.appendChild(h("div", { className: "x57-card x57-sec-dec" }, [h("div", { className: "x57-dh" }, [xi("check", 14), h("b", { text: T("Decided · next step needed") }), h("em", { className: "x57-n", text: String(dec.length) })])].concat(dec.map(function(d) {
        return h("div", { className: "x57-wr" }, [h("div", { className: "x57-wt" }, [h("b", { "data-no-translate": "", text: d.title }), h("small", { className: "x57-ok2", "data-no-translate": "", text: first + ": " + d.answer })]), d.mail ? h("a", { className: "x56-apbtn", href: "#ea/summary/" + d.mail }, [xi("mail", 13), h("b", { text: T("Open email") })]) : null, btnO(T("Mark done"), "check", function() {
          d.status = "done";
          persist();
          draw();
        }, "is-fill")]);
      }))));
      if (dn.length) Lc.appendChild(h("div", { className: "x57-card x57-sec-done" }, [h("div", { className: "x57-dh" }, [xi("check", 14), h("b", { text: T("Done") }), h("em", { className: "x57-n", text: String(dn.length) })])].concat(dn.map(function(d) {
        return h("div", { className: "x57-wr" }, [h("div", { className: "x57-wt" }, [h("b", { "data-no-translate": "", text: d.title }), h("small", { "data-no-translate": "", text: first + ": " + (d.answer || "") })])]);
      }))));
      var pv = sel[0] || send[0] || wait[0];
      R.appendChild(h("div", { className: "x57-card is-tint" }, [h("div", { className: "x56-apct" }, [xi("eye", 15), h("b", { text: T("What") + " " + first + " " + T("will see") })]), h("p", { className: "small", text: T("Her email lists each decision with a recommendation. She answers by replying.") }), pv ? h("div", { className: "x57-ph" }, [h("b", { text: (sel.length || 1) + " " + T("decisions for you") }), h("b", { className: "x57-pt2", "data-no-translate": "", text: pv.title }), pv.due ? h("em", { className: "x57-duep", text: T("Due") + " " + pv.due }) : null, pv.rec ? h("small", { "data-no-translate": "", text: T("Recommended") + ": " + pv.rec }) : null, h("div", { className: "x57-pans" }, pv.options.map(function(o, i) {
        return h("span", { className: "x57-pa" + (i === 0 ? " is-yes" : i === 1 ? " is-no" : ""), "data-no-translate": "", text: o });
      }))]) : h("p", { className: "small muted", text: T("Add a decision to preview it.") }), btnO(T("Preview the email"), "eye", function() {
        var e = decEmail(sel.length ? sel : send, first, false);
        window.alert(e.subject + "\n\n" + e.body);
      })]));
      var contact = h("input", { type: "text", className: "x57-in", value: ex.email || "", placeholder: "name@email.com", onchange: function() {
        ex.email = this.value.trim();
        persist();
      } });
      R.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("bell", 15), h("b", { text: T("How it reaches her") }), h("span", { className: "x56-sp" }), h("em", { className: "x57-badge", text: T("Email") })]), h("small", { className: "x57-lab", text: "1 · " + T("HER CONTACT") }), contact, h("small", { className: "x57-lab", text: "2 · " + T("SEND BY") }), h("div", { className: "x57-chips" }, [h("span", { className: "x57-chip is-fill", text: T("Email") }), h("span", { className: "x57-chip is-off", text: T("Phone alerts") }), h("span", { className: "x57-chip is-off", text: "WhatsApp" })]), h("p", { className: "small muted", text: T("Puente VA emails her the list, with a private page to answer from her phone. Phone alerts and WhatsApp are not available yet.") }), h("div", { className: "x57-acts" }, [btnO(T("Send me a test"), "mail", function() {
        var me = (TK.me().user || {}).email || "";
        TK.api("/api/toolkit/ea-decisions", { method: "POST", body: { ws: state.id, execName: ex.name || "", execEmail: me, zone: ex.zone, assistantName: doc && doc.myName || "", items: (sel.length ? sel : send.length ? send : [{ id: "test1", title: T("Sample decision"), rec: T("Approve."), options: ["Approve", "Decline"] }]).slice(0, 3).map(function(d) {
          return { id: d.id, title: d.title, detail: d.detail || "", rec: d.rec || "", due: d.due || "", dueLocal: d.dueLocal || "", options: d.options };
        }) } }).then(function(r) {
          TK.toast(r.sent ? T("Test sent to") + " " + me : T("Saved. Email sending is off on this computer."), "ok");
        }, function(e) {
          TK.toast(e && e.message || T("Couldn't send."), "error");
        });
      }, "is-red")])]));
      var lg = state.decLog || [];
      R.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("clock", 15), h("b", { text: T("Today so far") })]), lg.length ? h("div", { className: "x57-lg" }, lg.slice(0, 6).map(function(x) {
        return h("div", {}, [h("small", { text: new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }), h("span", { "data-no-translate": "", text: x.t })]);
      })) : h("p", { className: "small muted", text: T("Nothing yet today.") })]));
      cols.appendChild(Lc);
      cols.appendChild(R);
      wrap.appendChild(cols);
      function sendNow(list) {
        if (!ex.email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(ex.email)) {
          TK.toast(T("Add") + " " + first + T("'s email address first (right side)."), "error");
          var ci = wrap.querySelector(".x57-in");
          if (ci) ci.focus();
          return;
        }
        var btn = wrap.querySelector(".x56-apbtn.is-red");
        if (btn) btn.disabled = true;
        TK.api("/api/toolkit/ea-decisions", { method: "POST", body: { ws: state.id, execName: ex.name || "", execEmail: ex.email, zone: ex.zone, assistantName: doc && doc.myName || "", items: list.map(function(d) {
          return { id: d.id, title: d.title, detail: d.detail || "", rec: d.rec || "", due: d.due || "", dueLocal: d.dueLocal || "", options: d.options };
        }) } }).then(function(r) {
          list.forEach(function(d) {
            d.status = "waiting";
            d.sentAt = Date.now();
            d.batch = r.id;
            d.url = r.url;
          });
          decLog(T("Sent") + " " + list.length + " " + T("decisions to") + " " + first);
          persist();
          TK.toast(r.sent ? T("Sent to") + " " + ex.email : T("Saved. Email sending is off on this computer."), "ok");
          draw();
        }, function(e) {
          if (btn) btn.disabled = false;
          TK.toast(e && e.message || T("Couldn't send."), "error");
        });
      }
    }
    draw();
    function sync() {
      if (!wrap.isConnected) return;
      var ids = [];
      decList().forEach(function(d) {
        if (d.status === "waiting" && d.batch && ids.indexOf(d.batch) === -1) ids.push(d.batch);
      });
      if (!ids.length) return;
      TK.api("/api/toolkit/ea-decisions?ids=" + ids.join(",")).then(function(r) {
        var ch = false;
        r.batches.forEach(function(b) {
          decList().forEach(function(d) {
            if (d.batch === b.id && d.status === "waiting" && b.answers[d.id]) {
              d.status = "decided";
              d.answer = b.answers[d.id].a + (b.answers[d.id].note ? " · " + b.answers[d.id].note : "");
              decLog(first + " " + T("answered") + ": " + d.title);
              ch = true;
            }
          });
        });
        if (ch) {
          persist();
          draw();
        }
      }, function() {
      });
    }
    sync();
    var iv = setInterval(function() {
      if (!wrap.isConnected) {
        clearInterval(iv);
        return;
      }
      sync();
    }, Math.round(9e4 * (0.8 + Math.random() * 0.4)));
  };
  function travelTabs(active) {
    return h("nav", { className: "x57-tabs", "aria-label": T("Travel and Expenses") }, [["travel", "Trips", "plane"], ["expenses", "Expenses", "coin"]].map(function(t) {
      return h("a", { href: "#ea/" + t[0], className: "x57-tab" + (active === t[0] ? " is-on" : ""), "aria-current": active === t[0] ? "page" : null }, [xi(t[2], 14), h("b", { text: T(t[1]) })]);
    }));
  }
  var tup = { phase: "idle", tab: "file", keep: true, items: [], trip: null, file: null, err: "", undo: null, result: null, edit: false };
  var FILE_LABEL = { "Flight": "Ticket", "Train": "Ticket", "Hotel": "Booking", "Car / transfer": "Ground tr." };
  function isOut(s) {
    return /check.?out|drop.?off/i.test(String(s || ""));
  }
  function segPill(kind) {
    var m = { "new": ["New", "#407d3b"], update: ["Update", "#2e70b2"], duplicate: ["Duplicate", "#4a5759"], cancelled: ["Cancelled", "#c2572e"], skip: ["Skipped", "#4a5759"] }[kind] || ["New", "#407d3b"];
    return h("span", { className: "x58-pill", style: "background:" + m[1], text: T(m[0]) });
  }
  function classifyTrip(items, t) {
    return items.map(function(x) {
      var m = null;
      t.segs.forEach(function(s) {
        if (m) return;
        if (x.conf && s.conf && String(s.conf).toLowerCase() === String(x.conf).toLowerCase() && s.type === x.type && isOut(s.what) === isOut(x.what) && (s.date === x.date || x.status === "changed")) m = s;
        else if (!x.conf && s.date === x.date && s.time === x.time && s.type === x.type && String(s.what).toLowerCase() === String(x.what).toLowerCase()) m = s;
      });
      var kind = "new";
      if (m) kind = x.status === "cancelled" ? "cancelled" : m.date === x.date && m.time === x.time ? "duplicate" : "update";
      else if (x.status === "cancelled") kind = "skip";
      return Object.assign({}, x, { kind, target: m ? m.id : null, pick: kind !== "duplicate" && kind !== "skip", unclear: !x.date || !x.time && /Flight|Car|Train|Meeting/.test(x.type), prev: m ? { date: m.date, time: m.time } : null });
    });
  }
  function fmtT(hm2) {
    if (!hm2) return "";
    var p = hm2.split(":"), hh = +p[0];
    return (hh % 12 || 12) + ":" + p[1] + " " + (hh < 12 ? "AM" : "PM");
  }
  function dayShort(d) {
    return d ? (/* @__PURE__ */ new Date(d + "T12:00:00")).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—";
  }
  function itemTitle(x) {
    return [x.what].filter(Boolean).join("");
  }
  function calLinkDialog() {
    var w = state, dlg = h("dialog", { className: "ea-edit-dlg x58-dlg" }), url = null, loaded = false;
    function close() {
      dlg.close();
      dlg.remove();
    }
    function draw() {
      TK.clear(dlg);
      dlg.appendChild(h("div", { className: "x58-dlgh" }, [xi("link", 16), h("b", { text: T("Manage calendar link") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x57-x", text: "✕", "aria-label": T("Close"), onclick: close })]));
      dlg.appendChild(h("p", { className: "small", text: (w.exec.name || T("The executive")) + T("'s private link. Trips, meetings and uploaded bookings appear on her calendar through it.") }));
      if (!loaded) {
        dlg.appendChild(h("p", { className: "small muted", text: T("Loading…") }));
        return;
      }
      if (!url) {
        dlg.appendChild(h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
          TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id), { method: "POST", body: {} }).then(function(r) {
            url = r.url;
            draw();
          }, function(e) {
            TK.toast(e.message, "error");
          });
        } }, [h("b", { text: T("Create calendar link") })])]));
        return;
      }
      var webcal = url.replace(/^https:/, "webcal:");
      dlg.appendChild(h("div", { className: "x58-linkon" }, [h("i", { className: "x57-ok" }), h("b", { text: T("Calendar link is on") })]));
      dlg.appendChild(h("div", { className: "x58-linkrow" }, [h("span", { "data-no-translate": "", text: url.replace(/\/cal\/[a-z0-9]+/i, "/cal/············") }), h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
        TK.copyText(url);
        TK.toast(T("Link copied."), "ok");
      } }, [xi("copy", 13), h("b", { text: T("Copy link") })])]));
      dlg.appendChild(h("small", { className: "x57-lab", text: T("WHAT THE LINK SHOWS") }));
      dlg.appendChild(h("div", { className: "x58-shows" }, [[true, "Event titles, times and places", "shown"], [true, "Attendees and video links (meetings)", "shown"], [false, "Confirmation codes and uploaded files", "never shown"], [false, "Passport or payment details", "never shown"]].map(function(r) {
        return h("div", {}, [h("i", { className: r[0] ? "is-ok" : "is-no", text: r[0] ? "✓" : "✕" }), h("span", { text: T(r[1]) }), h("em", { className: r[0] ? "is-ok" : "is-no", text: T(r[2]) })]);
      })));
      dlg.appendChild(h("div", { className: "x58-warn" }, [xi("lock", 13), h("span", { text: T("Anyone with the link can see these details, so share it only with the executive.") })]));
      dlg.appendChild(h("div", { className: "x57-acts" }, [h("a", { className: "x56-apbtn", href: "https://calendar.google.com/calendar/render?cid=" + encodeURIComponent(webcal), target: "_blank", rel: "noopener" }, [xi("calendar", 13), h("b", { text: T("Add to Google Calendar") })]), h("a", { className: "x56-apbtn", href: webcal }, [xi("calendar", 13), h("b", { text: T("Outlook / Apple") })])]));
      dlg.appendChild(h("div", { className: "x58-foot" }, [h("button", { type: "button", className: "x57-link", text: T("Make a new link (the old one stops working)"), onclick: function() {
        if (!window.confirm(T("Replace this link? The old one stops working, so the executive must add the new one."))) return;
        TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id), { method: "POST", body: { rotate: true } }).then(function(r) {
          url = r.url;
          draw();
        }, function(e) {
          TK.toast(e.message, "error");
        });
      } }), h("button", { type: "button", className: "x57-del", text: T("Turn the link off"), onclick: function() {
        if (!window.confirm(T("Stop calendar sync for this client? The link stops working and the meetings disappear from their calendar at its next update."))) return;
        TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id), { method: "DELETE" }).then(function() {
          url = null;
          draw();
        }, function(e) {
          TK.toast(e.message, "error");
        });
      } })]));
    }
    document.body.appendChild(dlg);
    draw();
    dlg.showModal();
    TK.api("/api/toolkit/ea-cal/" + encodeURIComponent(w.id)).then(function(r) {
      url = r.url;
      loaded = true;
      draw();
    }, function() {
      loaded = true;
      draw();
    });
  }
  function tripPlainText(t) {
    var segs = t.segs.slice().sort(function(a, b) {
      return (String(a.date) + String(a.time)).localeCompare(String(b.date) + String(b.time));
    }), last = null, out = [(t.name || t.dest || "Itinerary") + (t.start ? " (" + t.start + (t.end ? " → " + t.end : "") + ")" : "")];
    segs.forEach(function(s) {
      if (s.date !== last) {
        out.push("");
        out.push(s.date || "—");
        last = s.date;
      }
      out.push("  " + [s.time, s.type, s.what].filter(Boolean).join(" · ") + (s.conf ? " · conf. " + s.conf : ""));
    });
    return out.join("\n");
  }
  function tripPrintEl(t) {
    var z = t.zone || state.exec.zone, me = doc && doc.myName || "", exn = state.exec.name || "";
    var segs = t.segs.slice().sort(function(a, b) {
      return (String(a.date) + String(a.time)).localeCompare(String(b.date) + String(b.time));
    });
    var el = h("div", { className: "tk-print tk-print-only x60", "data-no-translate": "" });
    function dlong(d) {
      return d ? (/* @__PURE__ */ new Date(d + "T12:00:00")).toLocaleDateString(lang(), { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "—";
    }
    var range = t.start ? dayShort(t.start) + (t.end && t.end !== t.start ? " – " + dayShort(t.end) : "") + (t.end || t.start ? ", " + (t.end || t.start).slice(0, 4) : "") : "";
    el.appendChild(h("div", { className: "x60-head" }, [h("div", {}, [h("small", { text: T("TRAVEL ITINERARY") }), h("h1", { text: t.name || t.dest || T("Itinerary") }), h("p", { text: [t.dest, range].filter(Boolean).join("  ·  ") })]), h("div", { className: "x60-for" }, [h("small", { text: T("PREPARED FOR") }), h("b", { text: exn || "—" }), state.exec.title ? h("span", { text: state.exec.title + (state.exec.company ? ", " + state.exec.company : "") }) : null])]));
    el.appendChild(h("div", { className: "x60-meta" }, [["DESTINATION", t.dest || "—"], ["DATES", range || "—"], ["ITEMS", String(segs.filter(function(s) {
      return s.status !== "cancelled";
    }).length)], ["TIMES SHOWN IN", zoneName(z)]].map(function(m) {
      return h("div", {}, [h("small", { text: T(m[0]) }), h("b", { text: m[1] })]);
    })));
    var last = null, day = null;
    segs.forEach(function(s) {
      if (s.date !== last) {
        day = h("section", { className: "x60-day" }, [h("h2", { text: dlong(s.date) })]);
        el.appendChild(day);
        last = s.date;
      }
      var dead = s.status === "cancelled";
      day.appendChild(h("div", { className: "x60-row" + (dead ? " is-dead" : "") }, [h("span", { className: "x60-time", text: fmtT(s.time) || T("All day") }), h("span", { className: "x60-type", text: T(s.type === "Car / transfer" ? "Car" : s.type || "Other") }), h("div", { className: "x60-det" }, [h("b", { text: (dead ? T("CANCELLED") + " · " : "") + (s.what || "") }), s.notes ? h("small", { text: s.notes }) : null]), h("span", { className: "x60-conf" }, [s.conf ? h("small", { text: T("CONFIRMATION") }) : null, s.conf ? h("b", { text: s.conf }) : null])]));
    });
    if (!segs.length) el.appendChild(h("p", { className: "x60-empty", text: T("No items added yet.") }));
    el.appendChild(h("div", { className: "x60-foot" }, [h("p", { text: T("Times are local to") + " " + zoneName(z) + ". " + T("Please keep your confirmation codes handy and check flight times with the airline before you travel.") }), h("div", { className: "x60-by" }, [h("span", { text: me ? T("Prepared by") + " " + me + " · Puente VA" : T("Prepared with Puente VA") }), h("span", { text: "puenteva.com" })])]));
    el.appendChild(h("img", { className: "x60-wm", src: window.PVBASE + "img/ea/puente-mark.svg", alt: "", "aria-hidden": "true" }));
    return el;
  }
  function tripEditCompact(t, redraw) {
    var table = h("table", { className: "tk-table x58-etbl" }), card = h("div", { className: "x57-card x58-edit" });
    function f(label, key, o) {
      return TK.field(label, t[key], function(v) {
        t[key] = v;
        persist();
      }, o);
    }
    function drawTable() {
      TK.clear(table);
      table.appendChild(h("thead", {}, [h("tr", {}, ["Date", "Time", "Type", "Details", "Confirmation", "Notes", ""].map(function(x) {
        return h("th", { text: T(x) });
      }))]));
      var tb = h("tbody");
      t.segs.forEach(function(s, i) {
        function c(key, o) {
          return h("td", {}, [TK.cell(s[key], function(v) {
            s[key] = v;
            persist();
          }, o)]);
        }
        tb.appendChild(h("tr", {}, [c("date", { type: "date", label: "Date" }), c("time", { type: "time", label: "Time" }), c("type", { label: "Type", options: SEG_TYPES.map(function(x) {
          return [x, T(x)];
        }) }), c("what", { label: "Details", placeholder: T("e.g. AA 1123 MIA → MEX, seat 4C") }), c("conf", { label: "Confirmation", placeholder: T("Confirmation") }), c("notes", { label: "Notes", placeholder: T("Notes") }), h("td", {}, [h("button", { type: "button", className: "tk-x", "aria-label": T("Remove row"), text: "×", onclick: function() {
          t.segs.splice(i, 1);
          persist();
          drawTable();
        } })])]));
      });
      table.appendChild(tb);
    }
    function importIcs() {
      var inp = h("input", { type: "file", accept: ".ics,text/calendar" });
      inp.addEventListener("change", function() {
        var file = inp.files && inp.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) {
          TK.toast(T("That file is too big."), "error");
          return;
        }
        var rd = new FileReader();
        rd.onload = function() {
          var items = icsToSegments(String(rd.result || ""), t.zone || state.exec.zone);
          if (!items.length) {
            TK.toast(T("No bookings found in that file."), "error");
            return;
          }
          var have = {};
          t.segs.forEach(function(s) {
            have[[s.date, s.time, s.what].join("|")] = 1;
          });
          var added = 0;
          items.forEach(function(x) {
            if (have[[x.date, x.time, x.what].join("|")]) return;
            t.segs.push(x);
            added++;
          });
          var dates = items.map(function(x) {
            return x.date;
          }).filter(Boolean).sort();
          if (!t.start && dates.length) t.start = dates[0];
          if (!t.end && dates.length) t.end = dates[dates.length - 1];
          persist();
          TK.toast(added + " " + T(added === 1 ? "item added." : "items added."), "ok");
          redraw();
        };
        rd.readAsText(file);
      });
      inp.click();
    }
    drawTable();
    card.appendChild(h("div", { className: "x56-apct" }, [xi("pencil", 15), h("b", { text: T("Edit trip") })]));
    card.appendChild(h("div", { className: "tk-form x58-eform" }, [f("Trip name", "name", { placeholder: T("e.g. Mexico City client visit") }), f("Destination", "dest"), f("Leaves", "start", { type: "date" }), f("Returns", "end", { type: "date" }), f("Local time zone there", "zone", { options: zoneOptions([t.zone]) })]));
    card.appendChild(h("div", { className: "tk-scroll" }, [table]));
    card.appendChild(h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
      t.segs.push({ id: TK.uid(), date: t.start || TK.today(), time: "", type: "Flight", what: "", conf: "", notes: "" });
      persist();
      drawTable();
    } }, [h("b", { text: "+ " + T("Add item") })]), btnO(T("Import a calendar file (.ics)"), "upload", importIcs), btnO(T("Copy as text"), "copy", function() {
      TK.copyText(tripPlainText(t));
      TK.toast(T("Copied."), "ok");
    })]));
    card.appendChild(h("div", { className: "x58-share" }, [h("small", { className: "x57-lab", text: T("SEND THE ITINERARY") }), sendRow(function() {
      return "Subject: " + (state.tplLang === "es" ? "Tu itinerario: " : "Your itinerary: ") + (t.name || t.dest || "") + "\n\n" + tripPlainText(t);
    }, { noCopy: true })]));
    return card;
  }
  function tripPhase(x) {
    var today = TK.today();
    if (!x.start) return { k: "plan" };
    var end = x.end || x.start;
    if (today < x.start) return { k: "up", d: Math.round((/* @__PURE__ */ new Date(x.start + "T12:00:00") - /* @__PURE__ */ new Date(today + "T12:00:00")) / 864e5) };
    if (today <= end) return { k: "now" };
    return { k: "past" };
  }
  function tripsOverlap(a, b) {
    if (!a.start || !b.start) return false;
    return a.start <= (b.end || b.start) && b.start <= (a.end || a.start);
  }
  function defaultTrip() {
    var l = state.trips, now = l.filter(function(x) {
      return tripPhase(x).k === "now";
    })[0];
    if (now) return now;
    var up = l.filter(function(x) {
      return tripPhase(x).k === "up";
    }).sort(function(a, b) {
      return a.start.localeCompare(b.start);
    })[0];
    if (up) return up;
    var pl = l.filter(function(x) {
      return tripPhase(x).k === "plan";
    })[0];
    if (pl) return pl;
    return l.slice().sort(function(a, b) {
      return String(b.start).localeCompare(String(a.start));
    })[0] || null;
  }
  function dupTrip(x) {
    var v = window.prompt(T("Start date of the new trip (YYYY-MM-DD)"), "");
    if (!v) return;
    v = v.trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      TK.toast(T("Use YYYY-MM-DD, for example 2026-12-02"), "error");
      return;
    }
    var base = x.start || x.segs.map(function(s) {
      return s.date;
    }).filter(Boolean).sort()[0], delta = base ? Math.round((/* @__PURE__ */ new Date(v + "T12:00:00") - /* @__PURE__ */ new Date(base + "T12:00:00")) / 864e5) : 0;
    function sh(d) {
      if (!d || !base) return d;
      var q = /* @__PURE__ */ new Date(d + "T12:00:00");
      q.setDate(q.getDate() + delta);
      return q.toISOString().slice(0, 10);
    }
    var n = { id: TK.uid(), name: (x.name || x.dest || T("Trip")) + " (" + T("copy") + ")", dest: x.dest, start: v, end: x.end ? sh(x.end) : "", zone: x.zone, segs: x.segs.map(function(s) {
      return { id: TK.uid(), date: sh(s.date), time: s.time, type: s.type, what: s.what, conf: "", notes: s.notes || "" };
    }), checks: {} };
    state.trips.push(n);
    persist();
    TK.go("#ea/travel/" + n.id);
  }
  function allTripsCard() {
    var today = TK.today(), rows = [];
    state.trips.forEach(function(x) {
      x.segs.forEach(function(s) {
        if (s.date && (s.date >= today || tup.pastItems)) rows.push({ x, s });
      });
    });
    rows.sort(function(a, b) {
      return (a.s.date + (a.s.time || "")).localeCompare(b.s.date + (b.s.time || ""));
    });
    var tbl = h("table", { className: "x58-tbl x58-all" }, [h("thead", {}, [h("tr", {}, ["DATE", "TIME", "TRIP", "TYPE", "DETAILS"].map(function(c) {
      return h("th", { text: T(c) });
    }))])]), tb = h("tbody"), clash = {};
    rows.forEach(function(r) {
      var k = r.s.date;
      (clash[k] = clash[k] || {})[r.x.id] = 1;
    });
    rows.forEach(function(r) {
      var multi = Object.keys(clash[r.s.date]).length > 1;
      tb.appendChild(h("tr", { className: (r.s.status === "cancelled" ? "is-dead " : "") + (multi ? "is-warn" : "") }, [h("td", { text: dayShort(r.s.date) }), h("td", { text: fmtT(r.s.time) || "—" }), h("td", {}, [h("a", { className: "x58-tripchip", href: "#ea/travel/" + r.x.id, "data-no-translate": "", text: r.x.name || r.x.dest || T("Trip") })]), h("td", { text: T(r.s.type === "Car / transfer" ? "Car" : r.s.type || "Other") }), h("td", { "data-no-translate": "", text: r.s.what || "" })]));
    });
    tbl.appendChild(tb);
    return h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("calendar", 15), h("b", { text: T("All trips: what's coming up") }), h("span", { className: "x56-sp" }), h("button", { type: "button", className: "x57-link", text: tup.pastItems ? T("Hide past items") : T("Show past items"), onclick: function() {
      tup.pastItems = !tup.pastItems;
      TK.go(location.hash);
    } })]), rows.length ? tbl : h("p", { className: "small muted", text: T("No upcoming items on any trip yet.") }), Object.keys(clash).some(function(k) {
      return Object.keys(clash[k]).length > 1;
    }) ? h("p", { className: "small x58-ovl", text: "⚠ " + T("Highlighted days have items from more than one trip. Check they don't clash.") }) : null]);
  }
  TAB_VIEWS.travel = function(body, current) {
    var first = exFirst(), ex = state.exec;
    body.appendChild(travelTabs("travel"));
    var t = state.trips.filter(function(x) {
      return x.id === current;
    })[0];
    if (!t) t = defaultTrip();
    if (tup.tripId !== (t && t.id)) {
      tup.phase = "idle";
      tup.items = [];
      tup.result = null;
      tup.undo = null;
      tup.tripId = t && t.id;
      tup.edit = false;
    }
    var wrap = h("div");
    body.appendChild(wrap);
    function newTrip() {
      var n = { id: TK.uid(), name: "", dest: "", start: "", end: "", zone: ex.zone, segs: [], checks: {} };
      state.trips.push(n);
      persist();
      TK.go("#ea/travel/" + n.id);
    }
    function draw() {
      TK.clear(wrap);
      var cols = h("div", { className: "x57-cols x58-cols" }), L = h("div", { className: "x57-col" }), R = h("div", { className: "x57-col x57-right" });
      var list = state.trips.slice().sort(function(a, b) {
        return String(a.start).localeCompare(String(b.start));
      });
      var tc = h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("plane", 15), h("b", { text: T("Trips") })]), h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: newTrip }, [h("b", { text: "+ " + T("New trip") })]), btnO(T("Block time for trip prep"), "clock", function() {
        if (!t) {
          TK.toast(T("Create a trip first."), "error");
          return;
        }
        var base = t.start ? /* @__PURE__ */ new Date(t.start + "T12:00:00") : /* @__PURE__ */ new Date();
        base.setDate(base.getDate() - 2);
        var w = state;
        w.sched = w.sched || { blocks: [] };
        w.sched.blocks = w.sched.blocks || [];
        w.sched.blocks.push({ id: TK.uid(), day: weekdayKey(base.getTime(), ex.zone), start: "09:00", end: "10:00", title: T("Trip prep") + ": " + (t.name || t.dest || T("trip")), cat: "focus" });
        persist();
        TK.toast(T("Added to the weekly schedule."), "ok");
      })])]);
      if (!list.length) tc.appendChild(h("p", { className: "small muted", text: T("No trips yet. Create one to build an itinerary and a travel checklist.") }));
      if (list.length > 1) tc.appendChild(h("div", { className: "x58-tabs" }, [["trip", "One trip"], ["all", "All trips"]].map(function(v) {
        return h("button", { type: "button", className: (tup.view || "trip") === v[0] ? "is-on" : "", text: T(v[1]), onclick: function() {
          tup.view = v[0];
          draw();
        } });
      })));
      var ph = list.map(function(x) {
        return { x, p: tripPhase(x) };
      });
      var act = ph.filter(function(e) {
        return e.p.k === "now" || e.p.k === "up";
      }).sort(function(a, b) {
        return a.x.start.localeCompare(b.x.start);
      }).map(function(e) {
        return e.x;
      }), plan = ph.filter(function(e) {
        return e.p.k === "plan";
      }).map(function(e) {
        return e.x;
      }), past = ph.filter(function(e) {
        return e.p.k === "past";
      }).sort(function(a, b) {
        return b.x.start.localeCompare(a.x.start);
      }).map(function(e) {
        return e.x;
      });
      function tripRow(x) {
        var done = TRAVEL_CHECK.filter(function(c) {
          return x.checks[c];
        }).length, p = tripPhase(x), clashN = list.some(function(o) {
          return o !== x && tripsOverlap(x, o);
        });
        var badge2 = p.k === "now" ? T("Now") : p.k === "up" ? p.d === 0 ? T("Today") : p.d === 1 ? T("Tomorrow") : T("In") + " " + p.d + " " + T("days") : p.k === "past" ? T("Past") : T("Planning");
        return h("a", { href: "#ea/travel/" + x.id, className: "x58-trip" + (t && x.id === t.id ? " is-on" : "") }, [h("span", { className: "x58-tr" }, [h("b", { "data-no-translate": "", text: x.name || x.dest || T("Untitled trip") }), clashN ? h("span", { className: "x58-warn1", title: T("Overlaps with another trip"), text: "⚠" }) : null, h("span", { className: "x58-badge is-" + p.k, text: badge2 })]), h("small", { text: [x.start && dayShort(x.start) + (x.end ? " → " + dayShort(x.end) : ""), x.segs.length + " " + T(x.segs.length === 1 ? "item" : "items"), "✓ " + done + "/" + TRAVEL_CHECK.length].filter(Boolean).join(" · ") })]);
      }
      function grp(label, arr) {
        if (!arr.length) return;
        if (list.length > 2) tc.appendChild(h("small", { className: "x57-lab", text: T(label).toUpperCase() + " · " + arr.length }));
        arr.forEach(function(x) {
          tc.appendChild(tripRow(x));
        });
      }
      grp("Upcoming", act);
      grp("Planning (no dates yet)", plan);
      if (past.length) {
        var open = tup.showPast || t && past.indexOf(t) !== -1;
        tc.appendChild(h("button", { type: "button", className: "x57-link x58-pastbtn", text: (open ? "▾ " : "▸ ") + T("Past trips") + " · " + past.length, onclick: function() {
          tup.showPast = !open;
          draw();
        } }));
        if (open) past.forEach(function(x) {
          tc.appendChild(tripRow(x));
        });
      }
      L.appendChild(tc);
      if (!t) {
        cols.appendChild(L);
        wrap.appendChild(cols);
        return;
      }
      var segs = t.segs.slice().sort(function(a, b) {
        return (String(a.date) + String(a.time)).localeCompare(String(b.date) + String(b.time));
      });
      var added = tup.result && tup.result.addedIds || [], ov = state.trips.filter(function(o) {
        return o !== t && tripsOverlap(t, o);
      });
      var tbl = h("table", { className: "x58-tbl" }, [h("thead", {}, [h("tr", {}, ["DATE", "TYPE", "DETAILS", "CONFIRMATION", "FILE"].map(function(x) {
        return h("th", { text: T(x) });
      }))])]);
      var tb = h("tbody");
      segs.forEach(function(s) {
        var fileCell;
        if (s.fileId) fileCell = h("a", { className: "x58-file", href: "/api/toolkit/ea-trip-file/" + s.fileId, title: s.fileName || "" }, [xi("paperclip", 11), T(FILE_LABEL[s.type] || "File")]);
        else fileCell = h("button", { type: "button", className: "x57-link", text: "+ " + T("Attach"), onclick: function() {
          var inp = h("input", { type: "file" });
          inp.addEventListener("change", function() {
            var f = inp.files && inp.files[0];
            if (!f) return;
            keepFile(f).then(function(r) {
              s.fileId = r.id;
              s.fileName = r.name;
              persist();
              draw();
            }, function(e) {
              TK.toast(e && e.message || T("Couldn't attach."), "error");
            });
          });
          inp.click();
        } });
        tb.appendChild(h("tr", { className: (added.indexOf(s.id) !== -1 ? "is-new " : "") + (s.status === "cancelled" ? "is-dead" : "") }, [h("td", { text: dayShort(s.date) }), h("td", { text: T(s.type === "Car / transfer" ? "Car" : s.type || "Other") }), h("td", { "data-no-translate": "" }, [(s.status === "cancelled" ? T("Cancelled") + ": " : "") + (s.what || "") + (s.time ? " · " + fmtT(s.time) : "")]), h("td", { "data-no-translate": "", text: s.conf || "—" }), h("td", {}, [fileCell])]));
      });
      tbl.appendChild(tb);
      var itinCard = h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("plane", 15), h("b", { "data-no-translate": "", text: T("Itinerary") + " · " + (t.name || t.dest || T("Trip")) + (t.start ? ", " + dayShort(t.start) + " → " + dayShort(t.end || t.start) : "") }), h("span", { className: "x56-sp" }), h("div", { className: "x58-acts" }, [h("button", { type: "button", className: "x58-act", title: T("Print itinerary"), onclick: function() {
        printNow();
      } }, [xi("printer", 12), h("span", { text: T("Print") })]), h("button", { type: "button", className: "x58-act" + (tup.edit ? " is-on" : ""), title: T("Edit items"), onclick: function() {
        tup.edit = !tup.edit;
        draw();
      } }, [xi(tup.edit ? "x" : "pencil", 12), h("span", { text: tup.edit ? T("Close") : T("Edit") })]), h("button", { type: "button", className: "x58-act", title: T("Duplicate this trip"), onclick: function() {
        dupTrip(t);
      } }, [xi("copy", 12), h("span", { text: T("Duplicate") })]), h("i", { className: "x58-sep", "aria-hidden": "true" }), h("button", { type: "button", className: "x58-act is-del", title: T("Delete trip"), onclick: function() {
        if (!TK.confirmDelete(t.name || t.dest || T("this trip"))) return;
        state.expenses.forEach(function(e) {
          if (e.trip === t.id) e.trip = "";
        });
        state.trips.splice(state.trips.indexOf(t), 1);
        tup.tripId = null;
        persist();
        TK.toast(T("Trip deleted. Its expenses were kept."), "ok");
        TK.go("#ea/travel");
      } }, [xi("trash", 12), h("span", { text: T("Delete") })])])]), ov.length ? h("p", { className: "small x58-ovl", "data-no-translate": "", text: "⚠ " + T("Overlaps with") + " " + ov.map(function(o) {
        return (o.name || o.dest || T("Trip")) + " (" + dayShort(o.start) + (o.end ? " → " + dayShort(o.end) : "") + ")";
      }).join(", ") }) : null, segs.length ? tbl : h("p", { className: "small muted", text: T("Add flights, hotels and meetings: upload a confirmation on the right, or use Edit items.") })]);
      L.appendChild(tup.view === "all" && state.trips.length > 1 ? allTripsCard() : itinCard);
      if (tup.edit) L.appendChild(tripEditCompact(t, draw));
      L.appendChild(tripPrintEl(t));
      R.appendChild(uploadCard(t, draw));
      if (tup.phase === "done" && tup.result) R.appendChild(resultCard(t, draw));
      var phase = tup.cphase || "before", phases = [["before", "Before the trip", TRAVEL_CHECK], ["day", "Travel day", TRAVEL_DAY], ["after", "After the trip", TRAVEL_AFTER]], cur = phases.filter(function(p) {
        return p[0] === phase;
      })[0];
      var nDone = TRAVEL_CHECK.filter(function(c) {
        return t.checks[c];
      }).length;
      var cc = h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("check", 15), h("b", { text: T("Travel checklist") + " · " + nDone + " / " + TRAVEL_CHECK.length })]), h("div", { className: "x58-bar" }, [h("i", { style: "width:" + Math.round(nDone / TRAVEL_CHECK.length * 100) + "%" })]), h("small", { className: "x57-lab", text: T(cur[1]).toUpperCase() })]);
      cur[2].forEach(function(txt) {
        var i = h("input", { type: "checkbox", checked: !!t.checks[txt] });
        i.addEventListener("change", function() {
          t.checks[txt] = i.checked;
          persist();
          draw();
        });
        cc.appendChild(h("label", { className: "x58-ck" + (t.checks[txt] ? " is-done" : "") }, [i, h("span", { text: txt })]));
      });
      cc.appendChild(h("div", { className: "x58-ph" }, phases.filter(function(p) {
        return p[0] !== phase;
      }).map(function(p) {
        return h("button", { type: "button", className: "x57-link", text: T(p[1]) + " ▸", onclick: function() {
          tup.cphase = p[0];
          draw();
        } });
      })));
      R.appendChild(cc);
      R.appendChild(h("div", { className: "x57-card x58-row1" }, [xi("coin", 15), h("b", { text: T("Expenses for this trip") }), h("span", { className: "x56-sp" }), h("a", { className: "x56-apbtn", href: "#ea/expenses", onclick: function() {
        state.expFilter = { trip: t.id, status: "" };
        persist();
      } }, [h("b", { text: T("Open Expenses") + " →" })])]));
      cols.appendChild(L);
      cols.appendChild(R);
      wrap.appendChild(cols);
    }
    draw();
  };
  function keepFile(f) {
    return fetch("/api/toolkit/ea-trip-file", { method: "POST", headers: { "content-type": f.type || "application/octet-stream", "x-file-name": encodeURIComponent(f.name) }, body: f }).then(function(r) {
      return r.json().then(function(j) {
        if (!r.ok) throw new Error(j.message || "Couldn't keep the file.");
        return j;
      });
    });
  }
  function uploadCard(t, redraw) {
    var first = exFirst(), card = h("div", { className: "x57-card x58-up" });
    function fileChip(f) {
      var ext = /pdf$/i.test(f.name) ? ["PDF", "#c2572e"] : /\.(jpe?g|png|webp|heic)$/i.test(f.name) ? ["IMG", "#2e70b2"] : ["TXT", "#4a5759"];
      return h("div", { className: "x58-chip" }, [h("span", { className: "x58-ft", style: "background:" + ext[1], text: ext[0] }), h("div", {}, [h("b", { "data-no-translate": "", text: f.name }), h("small", { text: Math.max(1, Math.round(f.size / 1024)) + " KB" })])]);
    }
    function read(file) {
      if (file.size > 10 * 1024 * 1024) {
        TK.toast(T("Files can be up to 10 MB."), "error");
        return;
      }
      tup.file = file;
      tup.phase = "reading";
      tup.err = "";
      redraw();
      fetch("/api/toolkit/ea-trip-read", { method: "POST", headers: { "content-type": file.type || "application/octet-stream", "x-file-name": encodeURIComponent(file.name), "x-today": TK.today(), "x-zone": t.zone || state.exec.zone, "x-exec": encodeURIComponent(state.exec.name || "") }, body: file }).then(function(r) {
        return r.json().then(function(j) {
          if (!r.ok) {
            var e = new Error(j.message || "Error");
            e.code = j.error;
            throw e;
          }
          return j;
        });
      }).then(function(j) {
        got(j);
      }, function(e) {
        tup.phase = "error";
        tup.err = e.code === "file_type" || e.code === "file_too_large" ? e.message : "";
        redraw();
      });
    }
    function tgtTrip(create) {
      if (tup.target === "new") {
        var tr = tup.trip || {};
        if (!create) return { segs: [], checks: {} };
        var n = { id: TK.uid(), name: tr.dest || "", dest: tr.dest || "", start: tr.start || "", end: tr.end || "", zone: state.exec.zone, segs: [], checks: {} };
        state.trips.push(n);
        return n;
      }
      return state.trips.filter(function(x) {
        return x.id === tup.target;
      })[0] || t;
    }
    function suggestTarget(j) {
      var ds = j.items.map(function(x) {
        return x.date;
      }).filter(Boolean), best = null, bn = 0;
      state.trips.forEach(function(x) {
        if (!x.start) return;
        var e2 = x.end || x.start, n = ds.filter(function(d) {
          return d >= x.start && d <= e2;
        }).length;
        if (n > bn) {
          bn = n;
          best = x;
        }
      });
      if (best) return best.id;
      if (!t.start) return t.id;
      return ds.length || j.trip && j.trip.start ? "new" : t.id;
    }
    function got(j) {
      tup.raw = j.items;
      tup.trip = j.trip;
      tup.target = suggestTarget(j);
      tup.items = classifyTrip(j.items, tgtTrip(false));
      tup.phase = "review";
      tup.note = "";
      if (state.autoAdd !== false) {
        tup.items.forEach(function(x) {
          x.pick = x.kind !== "duplicate" && x.kind !== "skip";
        });
        if (tup.items.some(function(x) {
          return x.pick;
        })) {
          apply();
          return;
        }
        tup.phase = "idle";
        tup.note = "nothing";
        tup.file = null;
      }
      redraw();
    }
    function apply() {
      var createdNew = tup.target === "new", tg = tgtTrip(true), flagged = tup.items.filter(function(x) {
        return x.pick && x.unclear;
      }).map(function(x) {
        return x.what;
      });
      var snap = { added: [], updated: [], ticked: [], cancelled: [] }, n = 0, u = 0, c = 0, sk = 0, changes = [];
      var chk = { "Flight": TRAVEL_CHECK[1], "Train": TRAVEL_CHECK[1], "Hotel": TRAVEL_CHECK[2], "Car / transfer": TRAVEL_CHECK[3] };
      var jobs = [], keep = tup.keep && tup.file;
      tup.items.forEach(function(x) {
        if (!x.pick) {
          if (x.kind === "duplicate" || x.kind === "skip") {
            sk++;
            changes.push({ kind: "skip", x });
          }
          return;
        }
        if (x.kind === "new") {
          var s = { id: TK.uid(), date: x.date || tg.start || "", time: x.time || "", type: x.type, what: x.what, conf: x.conf, notes: x.notes };
          tg.segs.push(s);
          snap.added.push(s.id);
          n++;
          changes.push({ kind: "new", x, id: s.id });
          if (keep) jobs.push(s);
        } else if (x.kind === "update") {
          var m = tg.segs.filter(function(s2) {
            return s2.id === x.target;
          })[0];
          if (m) {
            snap.updated.push({ id: m.id, prev: { date: m.date, time: m.time, what: m.what, notes: m.notes } });
            m.date = x.date || m.date;
            m.time = x.time;
            m.what = x.what || m.what;
            if (x.notes) m.notes = x.notes;
            u++;
            changes.push({ kind: "update", x, id: m.id });
            if (keep) jobs.push(m);
          }
        } else if (x.kind === "cancelled") {
          var d = tg.segs.filter(function(s2) {
            return s2.id === x.target;
          })[0];
          if (d) {
            snap.cancelled.push({ id: d.id, prev: d.status || "" });
            d.status = "cancelled";
            c++;
            changes.push({ kind: "cancelled", x, id: d.id });
          }
        }
        if (x.kind !== "cancelled" && chk[x.type] && !tg.checks[chk[x.type]]) {
          tg.checks[chk[x.type]] = true;
          snap.ticked.push(chk[x.type]);
        }
      });
      if (tup.trip) {
        if (!tg.dest && tup.trip.dest) tg.dest = tup.trip.dest;
        if (!tg.start && tup.trip.start) tg.start = tup.trip.start;
        if (!tg.end && tup.trip.end) tg.end = tup.trip.end;
        if (!tg.name && tup.trip.dest) tg.name = tup.trip.dest;
      }
      function finish() {
        persist();
        tup.undo = snap;
        tup.result = { flagged, tripName: tg.name || tg.dest || T("the trip"), created: createdNew, n, u, c, sk, changes, addedIds: snap.added.concat(snap.updated.map(function(z) {
          return z.id;
        })), ticked: snap.ticked };
        tup.phase = "done";
        tup.items = [];
        if (tg.id !== t.id) {
          tup.tripId = tg.id;
          TK.go("#ea/travel/" + tg.id);
        } else redraw();
      }
      if (jobs.length) keepFile(tup.file).then(function(r) {
        jobs.forEach(function(s) {
          s.fileId = r.id;
          s.fileName = r.name;
        });
        finish();
      }, function() {
        TK.toast(T("The items were added, but the file couldn't be kept."), "error");
        finish();
      });
      else finish();
    }
    var tabs = h("div", { className: "x58-tabs" }, [["file", "Upload a file"], ["paste", "Paste text"]].map(function(x) {
      return h("button", { type: "button", className: tup.tab === x[0] ? "is-on" : "", text: T(x[1]), onclick: function() {
        tup.tab = x[0];
        if (tup.phase === "error") tup.phase = "idle";
        redraw();
      } });
    }));
    var ttl = h("b", { text: T("Trip assistant") });
    card.appendChild(h("div", { className: "x56-apct" }, [xi("star", 15), ttl, h("span", { className: "x58-ai", text: "AI" }), h("span", { className: "x56-sp" }), h("label", { className: "x58-auto", title: T("When on, I add what I find right away. When off, I show you first.") }, [h("span", { text: T("Add automatically") }), swi(state.autoAdd !== false, function(v) {
      state.autoAdd = v;
      persist();
    }, T("Add automatically"))])]));
    if (tup.phase === "idle" || tup.phase === "done") card.appendChild(h("p", { className: "x58-hint", text: state.autoAdd !== false ? T("Drop a confirmation and I'll read it and add it to the trip for you.") : T("Drop a confirmation and I'll show you what I found before adding it.") }));
    if (tup.note === "nothing" && tup.phase === "idle") card.appendChild(h("div", { className: "x58-say" }, [h("span", { className: "x58-av", text: "✦" }), h("div", {}, [h("b", { text: T("Nothing new to add.") }), h("small", { text: T("Everything in that file is already in this trip.") })])]));
    if (tup.phase === "done" && tup.result) {
      var rs = tup.result;
      card.appendChild(h("div", { className: "x58-say is-ok" }, [h("span", { className: "x58-av", text: "✦" }), h("div", {}, [h("b", { text: (rs.created ? T("I created") + " " : T("I added to") + " ") + rs.tripName + ": " + rs.n + " " + T("new") + (rs.u ? ", " + rs.u + " " + T("updated") : "") + (rs.c ? ", " + rs.c + " " + T("cancelled") : "") + (rs.sk ? ". " + T("Skipped") + " " + rs.sk + " " + T("duplicate") + (rs.sk === 1 ? "" : "s") : "") + "." }), rs.flagged && rs.flagged.length ? h("small", { className: "x58-flag", "data-no-translate": "", text: "⚠ " + T("Please check") + ": " + rs.flagged.join("; ") }) : null, h("small", { text: T("Details and Undo are below.") })])]));
    }
    if (tup.phase === "idle" || tup.phase === "done") card.appendChild(tabs);
    if (tup.phase === "reading") {
      ttl.textContent = T("Reading your file…");
      card.appendChild(h("p", { className: "small", text: T("Usually takes a few seconds. You can keep working.") }));
      card.appendChild(fileChip(tup.file));
      card.appendChild(h("div", { className: "x58-read" }, [h("b", { text: T("Reading…") }), h("span", { className: "x58-rb" }, [h("i")])]));
      card.appendChild(h("div", { className: "x58-sk" }, [h("i"), h("i"), h("i")]));
      card.appendChild(h("p", { className: "small", text: T("Finding flights, hotels, cars and confirmation codes.") }));
      card.appendChild(btnO("✕ " + T("Cancel"), null, function() {
        tup.phase = "idle";
        tup.file = null;
        redraw();
      }));
      return card;
    }
    if (tup.phase === "error") {
      ttl.textContent = T("I couldn't read this file");
      card.appendChild(fileChip(tup.file));
      card.appendChild(h("div", { className: "x58-nope" }, [h("b", { text: "⚠ " + T("Nothing was added") }), h("span", { text: tup.err || T("The photo looks blurry or the page is cut off, so we can't be sure of the times. We'd rather not guess.") })]));
      card.appendChild(h("small", { className: "x57-lab", text: T("TRY THIS") }));
      card.appendChild(h("ul", { className: "x58-try" }, ["Upload the PDF from the airline or booking email instead", "Take the photo flat, in good light, with all four corners visible", "Or paste the text of the confirmation email"].map(function(x) {
        return h("li", { text: T(x) });
      })));
      card.appendChild(h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
        tup.phase = "idle";
        tup.tab = "file";
        redraw();
      } }, [xi("upload", 13), h("b", { text: T("Try another file") })]), btnO(T("Paste the text instead"), "copy", function() {
        tup.phase = "idle";
        tup.tab = "paste";
        redraw();
      })]));
      return card;
    }
    if (tup.phase === "review") {
      var items = tup.items, nNew = items.filter(function(x) {
        return x.pick && x.kind === "new";
      }).length, nUp = items.filter(function(x) {
        return x.pick && x.kind === "update";
      }).length, nCan = items.filter(function(x) {
        return x.pick && x.kind === "cancelled";
      }).length;
      card.appendChild(fileChip(tup.file || { name: T("Pasted text"), size: 0 }));
      card.appendChild(h("b", { className: "x58-found", text: T("We found") + " " + items.length + " " + T(items.length === 1 ? "item." : "items.") + " " + T("Check them before adding.") }));
      var tsel = h("select", { className: "x57-sel x58-tsel" }, state.trips.map(function(x) {
        return h("option", { value: x.id, selected: tup.target === x.id, text: (x.name || x.dest || T("Untitled trip")) + (x.start ? " · " + dayShort(x.start) : "") });
      }).concat([h("option", { value: "new", selected: tup.target === "new", text: "+ " + T("New trip") + (tup.trip && tup.trip.dest ? ": " + tup.trip.dest : "") })]));
      tsel.addEventListener("change", function() {
        tup.target = tsel.value;
        tup.items = classifyTrip(tup.raw || [], tgtTrip(false));
        redraw();
      });
      card.appendChild(h("label", { className: "x58-addto" }, [h("small", { text: T("ADD TO") }), tsel]));
      items.forEach(function(x) {
        var cb = h("input", { type: "checkbox", checked: x.pick });
        cb.addEventListener("change", function() {
          x.pick = cb.checked;
          redraw();
        });
        var sub = x.kind === "duplicate" ? [h("small", { text: T("Already in this trip with the same confirmation") + (x.conf ? " (" + x.conf + ")" : "") + " " + T("and date") + "." }), h("b", { className: "x58-skipn", text: T("Skipped. Nothing to change.") })] : x.kind === "update" ? [h("small", { "data-no-translate": "", text: x.notes || T("Matches your booking") + (x.conf ? " " + x.conf : "") + "." }), x.prev && x.prev.time !== x.time ? h("span", { className: "x58-diff" }, [h("s", { text: fmtT(x.prev.time) || "—" }), " → ", h("b", { text: fmtT(x.time) || "—" })]) : null] : x.kind === "cancelled" ? [h("small", { "data-no-translate": "", text: x.notes || T("This booking was cancelled.") })] : [h("small", { "data-no-translate": "", text: [dayShort(x.date), fmtT(x.time)].filter(Boolean).join(" · ") + (x.notes ? " · " + x.notes : "") })];
        card.appendChild(h("div", { className: "x58-it" + (x.unclear && x.kind === "new" ? " is-warn" : "") + (x.kind === "update" ? " is-upd" : "") + (x.kind === "cancelled" ? " is-can" : "") + (x.kind === "duplicate" ? " is-dup" : "") }, [h("div", { className: "x58-itt" }, [cb, segPill(x.kind), h("b", { "data-no-translate": "", text: itemTitle(x) })]), sub.filter(Boolean).length ? h("div", { className: "x58-its" }, sub.filter(Boolean)) : null, x.unclear && x.kind === "new" ? h("b", { className: "x58-unc", text: "⚠ " + T("Some details are unclear in the file. Please check.") }) : null]));
      });
      if (tup.file) {
        var kk = h("input", { type: "checkbox", checked: tup.keep });
        kk.addEventListener("change", function() {
          tup.keep = kk.checked;
        });
        card.appendChild(h("label", { className: "x57-ck" }, [kk, T("Keep the original file with these items")]));
      }
      card.appendChild(h("div", { className: "x58-info" }, [h("span", { text: "✓" }), h("span", { text: T("Adding these ticks the matching checklist steps and puts them on") + " " + first + T("'s calendar link.") })]));
      var lab = [nNew ? T("Add") + " " + nNew + " " + T("new") : "", nUp ? T("update") + " " + nUp : "", nCan ? T("mark") + " " + nCan + " " + T("cancelled") : ""].filter(Boolean).join(", ") || T("Add");
      card.appendChild(h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", disabled: !(nNew + nUp + nCan), onclick: apply }, [h("b", { text: "✓ " + lab.charAt(0).toUpperCase() + lab.slice(1) })]), btnO("✕ " + T("Cancel"), null, function() {
        tup.phase = "idle";
        tup.items = [];
        redraw();
      })]));
      card.appendChild(h("p", { className: "x58-priv" }, [xi("lock", 11), " " + T("Calendar entries show the title, time and place only. Confirmation codes and the original files stay in Puente VA.")]));
      return card;
    }
    if (tup.tab === "file") {
      var inp = h("input", { type: "file", hidden: true, accept: ".pdf,.jpg,.jpeg,.png,.webp,.ics,.txt,application/pdf,image/*,text/calendar,text/plain" });
      inp.addEventListener("change", function() {
        if (inp.files && inp.files[0]) read(inp.files[0]);
      });
      var dz = h("div", { className: "x58-dz" }, [xi("upload", 18), h("b", { text: T("Drop your itinerary here") }), h("small", { text: T("Itinerary, e-ticket, boarding pass or booking email · up to 10 MB") }), h("button", { type: "button", className: "x56-apbtn", onclick: function() {
        inp.click();
      } }, [xi("folder", 13), h("b", { text: T("Browse files") })]), inp]);
      ["dragenter", "dragover"].forEach(function(ev) {
        dz.addEventListener(ev, function(e) {
          e.preventDefault();
          dz.classList.add("is-over");
        });
      });
      ["dragleave", "drop"].forEach(function(ev) {
        dz.addEventListener(ev, function(e) {
          e.preventDefault();
          dz.classList.remove("is-over");
          if (ev === "drop" && e.dataTransfer.files[0]) read(e.dataTransfer.files[0]);
        });
      });
      card.appendChild(dz);
    } else {
      var ta = h("textarea", { className: "x58-ta", rows: 6, placeholder: T("Paste a flight, hotel, car or train confirmation email.") });
      card.appendChild(ta);
      card.appendChild(h("div", { className: "x57-acts" }, [h("button", { type: "button", className: "x56-apbtn is-red", onclick: function() {
        if (ta.value.trim().length < 20) {
          TK.toast(T("Paste a little more text first."), "error");
          return;
        }
        tup.file = null;
        tup.phase = "reading";
        tup.file = { name: T("Pasted text"), size: ta.value.length };
        redraw();
        TK.api("/api/toolkit/ea-ai", { method: "POST", body: { task: "travel", text: ta.value, today: TK.today(), zone: t.zone || state.exec.zone, exec: { name: state.exec.name } } }).then(function(j) {
          tup.file = null;
          if (!j.items || !j.items.length) {
            tup.phase = "error";
            tup.err = T("We couldn't find any bookings in that text.");
            redraw();
            return;
          }
          got({ trip: j.trip, items: j.items });
        }, function(e) {
          tup.phase = "error";
          tup.err = e.message;
          redraw();
        });
      } }, [h("b", { text: T("Read text") })])]));
    }
    return card;
  }
  function resultCard(t, redraw) {
    var first = exFirst(), r = tup.result;
    var card = h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("check", 15), h("b", { text: T("Added to") + " " + first + T("'s calendar") })]), h("div", { className: "x58-sum" }, ["✓ " + r.n + " " + T("added") + " · " + r.u + " " + T("updated") + (r.c ? " · " + r.c + " " + T("cancelled") : "") + " · " + r.sk + " " + T("skipped (duplicate)")]), h("small", { className: "x57-lab", text: T("WHAT CHANGED") })]);
    r.changes.forEach(function(c) {
      card.appendChild(h("div", { className: "x58-ch" }, [segPill(c.kind), h("span", { "data-no-translate": "", text: itemTitle(c.x) + (c.x.date ? " · " + dayShort(c.x.date) : "") + (c.x.time ? ", " + fmtT(c.x.time) : "") })]));
    });
    var days = {};
    r.changes.forEach(function(c) {
      if (c.kind === "skip" || c.kind === "cancelled") return;
      var s = t.segs.filter(function(z) {
        return z.id === c.id;
      })[0];
      if (s && s.date) (days[s.date] = days[s.date] || []).push({ s, upd: c.kind === "update" });
    });
    var dk = Object.keys(days).sort();
    function dayCard(d) {
      var evs = days[d].sort(function(a, b) {
        return String(a.s.time).localeCompare(String(b.s.time));
      }).map(function(e) {
        return h("div", { className: "x58-ev" + (e.s.type === "Flight" ? " is-fl" : "") }, [h("small", { text: fmtT(e.s.time) }), h("b", { "data-no-translate": "", text: (e.s.type === "Flight" ? "✈ " : "") + e.s.what + (e.upd ? " (" + T("updated") + ")" : "") })]);
      });
      return h("div", { className: "x58-day" }, [h("b", { text: (/* @__PURE__ */ new Date(d + "T12:00:00")).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) })].concat(evs));
    }
    if (dk.length) {
      card.appendChild(h("small", { className: "x57-lab", text: T("ON THE CALENDAR") }));
      card.appendChild(h("div", { className: "x58-days" }, dk.slice(0, 2).map(dayCard)));
    }
    card.appendChild(h("div", { className: "x58-note2" }, [h("b", { text: "🔒 " + T("Also showing in the executive's calendar link") }), h("span", { text: T("Google and Outlook refresh the link every few hours, so it can take a little while to appear. Only the title, time and place are shared.") }), h("button", { type: "button", className: "x57-link", text: T("Manage calendar link"), onclick: calLinkDialog })]));
    card.appendChild(h("div", { className: "x57-acts" }, [h("a", { className: "x56-apbtn", href: "#ea/plan" }, [xi("calendar", 13), h("b", { text: T("View in the Planner") })]), h("button", { type: "button", className: "x57-del", text: T("Undo this upload"), onclick: function() {
      var u = tup.undo;
      if (!u) return;
      u.added.forEach(function(id) {
        var i = t.segs.findIndex(function(s) {
          return s.id === id;
        });
        if (i >= 0) t.segs.splice(i, 1);
      });
      u.updated.forEach(function(z) {
        var s = t.segs.filter(function(q) {
          return q.id === z.id;
        })[0];
        if (s) Object.assign(s, z.prev);
      });
      (u.cancelled || []).forEach(function(z) {
        var s = t.segs.filter(function(q) {
          return q.id === z.id;
        })[0];
        if (s) {
          if (z.prev) s.status = z.prev;
          else delete s.status;
        }
      });
      u.ticked.forEach(function(c) {
        t.checks[c] = false;
      });
      tup.undo = null;
      tup.result = null;
      tup.phase = "idle";
      persist();
      TK.toast(T("Upload undone."), "ok");
      redraw();
    } })]));
    return card;
  }
  var oldExpenses = TAB_VIEWS.expenses;
  var CAT_COLOR = { "Airfare": "#2e70b2", "Lodging": "#6b4fa1", "Car & transport": "#1d5c5a", "Meals": "#c2572e", "Client entertainment": "#a8730a", "Office & supplies": "#407d3b", "Software & subscriptions": "#4a5759", "Fees & tolls": "#8c918f", "Other": "#b8bdb8" };
  TAB_VIEWS.expenses = function(body) {
    var tmp = h("div");
    oldExpenses(tmp);
    var kids = [].slice.call(tmp.children), stats = kids[0], card = kids[1], rep = kids[2];
    var fl = state.expFilter || { trip: "", status: "" };
    var rows = state.expenses.filter(function(e) {
      return (!fl.trip || (fl.trip === "none" ? !e.trip : e.trip === fl.trip)) && (!fl.status || (e.status || "To submit") === fl.status);
    });
    var usd = rows.filter(function(e) {
      return (e.cur || "USD") === "USD";
    }), other = rows.length - usd.length, total = usd.reduce(function(a, e) {
      return a + TK.num(e.amount);
    }, 0);
    var by = {};
    usd.forEach(function(e) {
      by[e.cat || "Other"] = (by[e.cat || "Other"] || 0) + TK.num(e.amount);
    });
    var cats = Object.keys(by).sort(function(a, b) {
      return by[b] - by[a];
    });
    var m2 = function(n) {
      return "$" + (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    var withR = rows.filter(function(e) {
      return e.receipt;
    }).length;
    var owed = usd.filter(function(e) {
      return (e.paid === "personal" || e.paid === "cash") && e.status !== "Reimbursed";
    });
    var side = h("div", { className: "x57-col x57-right" });
    side.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("coin", 15), h("b", { text: T("By category") })]), cats.length ? h("div", { className: "x59-cats" }, cats.map(function(c) {
      return h("div", {}, [h("div", { className: "x59-cr" }, [h("span", { text: T(c) }), h("b", { text: m2(by[c]) })]), h("span", { className: "x59-bar" }, [h("i", { style: "width:" + Math.max(3, Math.round(by[c] / total * 100)) + "%;background:" + (CAT_COLOR[c] || "#8c918f") })])]);
    })) : h("p", { className: "small muted", text: T("Nothing to show yet. Add an expense to see where the money goes.") }), other ? h("p", { className: "small muted", text: other + " " + T("in other currencies are listed in the table but not added here.") }) : null, cats.length ? h("div", { className: "x59-tot" }, [h("span", { text: T("Total (USD)") }), h("b", { text: m2(total) })]) : null]));
    side.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("check", 15), h("b", { text: T("Receipts") })]), h("div", { className: "x58-bar" }, [h("i", { style: "width:" + (rows.length ? Math.round(withR / rows.length * 100) : 0) + "%" })]), h("p", { className: "small", text: withR + " " + T("of") + " " + rows.length + " " + T("have a saved receipt.") + (rows.length - withR ? " " + T("Ask for a photo of the rest before month end.") : "") })]));
    side.appendChild(h("div", { className: "x57-card" }, [h("div", { className: "x56-apct" }, [xi("forward", 15), h("b", { text: T("To reimburse") })]), h("div", { className: "x59-owed" }, [h("b", { text: m2(owed.reduce(function(a, e) {
      return a + TK.num(e.amount);
    }, 0)) }), h("small", { text: owed.length + " " + T(owed.length === 1 ? "expense paid personally or in cash" : "expenses paid personally or in cash") })]), h("p", { className: "small muted", text: T("Never type card numbers or passwords here. Keep them in the client's password manager.") })]));
    var wrap = h("div", { className: "x59" }, [stats, h("div", { className: "x57-cols x59-cols" }, [card, side]), rep]);
    body.appendChild(wrap);
  };
  TAB_VIEWS.brief = function(body) {
    TAB_VIEWS.today(body);
  };
  TAB_VIEWS.settings = function(body) {
    var ROWS = [["meetings", "Calendar", "Meetings across time zones, with clash checks.", "calendar"], ["week", "Weekly schedule", "The repeating Monday-to-Sunday week.", "calendar"], ["findtime", "Find a time", "A time that works for everyone, in their time zones.", "search"], ["zones", "Time zones", "Compare clocks for the people you work with.", "focus"], ["decisions", "Decisions & actions", "Everything decided or assigned in meetings.", "decision"], ["ops", "Routine tasks", "Repeating work: reports, renewals, reviews.", "check"], ["follow", "Follow-ups", "Who owes what, by when.", "forward"]];
    body.appendChild(h("div", { className: "x56-setgrid" }, ROWS.map(function(r) {
      return h("a", { className: "x56-setrow", href: "#ea/" + r[0] }, [h("span", { className: "x56-setic" }, [xi(r[3], 16)]), h("span", { className: "x56-setbody" }, [h("b", { text: T(r[1]) }), h("span", { text: T(r[2]) })]), xi("chev", 12, "x56-setgo")]);
    })));
  };
  TAB_VIEWS.plan = function(body) {
    var w = state, z = w.exec.zone, now = Date.now(), todayIso = isoIn(now, z), go = function() {
      TK.go("#ea/plan");
    };
    var off = TK._eaWeekOff || 0, base = /* @__PURE__ */ new Date(todayIso + "T12:00:00Z");
    base.setUTCDate(base.getUTCDate() - (base.getUTCDay() + 6) % 7 + off * 7);
    var KEYS = ["mon", "tue", "wed", "thu", "fri"], days = KEYS.map(function(k, i) {
      var d = new Date(base);
      d.setUTCDate(base.getUTCDate() + i);
      return { key: k, iso: d.toISOString().slice(0, 10), name: d.toLocaleDateString(isEs() ? "es" : "en-US", { timeZone: "UTC", weekday: "short" }), num: d.getUTCDate(), mon: d.toLocaleDateString(isEs() ? "es" : "en-US", { timeZone: "UTC", month: "short" }) };
    });
    function hm2(ms) {
      return new Date(ms).toLocaleTimeString("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit" });
    }
    function mins(t) {
      var q = String(t || "").split(":");
      return q.length > 1 ? +q[0] * 60 + +q[1] : null;
    }
    var right = body.querySelector(".x56-prow-r");
    if (right) {
      right.appendChild(h("span", { className: "x56-seg" }, [h("a", { href: "#ea", text: T("Day") }), h("a", { className: "is-on", href: "#ea/plan", text: T("Week") }), h("a", { href: "#ea/meetings", text: T("Month") })]));
      right.appendChild(h("span", { className: "x56-wk" }, [h("button", { type: "button", "aria-label": T("Previous week"), onclick: function() {
        TK._eaWeekOff = off - 1;
        go();
      }, text: "‹" }), h("b", { text: days[0].mon + " " + days[0].num + "–" + days[4].num }), h("button", { type: "button", "aria-label": T("Next week"), onclick: function() {
        TK._eaWeekOff = off + 1;
        go();
      }, text: "›" })]));
    }
    var dec = w.inbox.filter(function(m) {
      return m.cat === "act" && !m.done;
    }), pri = w.priorities.filter(function(p) {
      return !p.done;
    }), fol = w.follow.filter(function(f) {
      return f.status !== "Done";
    });
    var filter = TK._eaPlanFilter || "all";
    var ws = h("div", { className: "x56-plan" }), left = h("section", { className: "x56-list" });
    var addIn = h("input", { type: "text", placeholder: T("Add a task. Type / for commands"), "aria-label": T("Add a task") });
    addIn.addEventListener("keydown", function(e) {
      if (e.key === "Enter" && addIn.value.trim()) {
        w.priorities.push({ id: TK.uid(), text: addIn.value.trim(), level: "B", done: false });
        persist();
        go();
      } else if (e.key === "Escape") addIn.blur();
    });
    left.appendChild(h("label", { className: "x56-add" }, [xi("plus", 14), addIn, xkey("N")]));
    left.appendChild(h("div", { className: "x56-fchips" }, [["all", "All", pri.length + dec.length + fol.length], ["tasks", "Tasks", 0], ["dec", "Decisions", dec.length], ["fol", "Follow-ups", fol.length]].map(function(c) {
      return h("button", { type: "button", className: "x56-fc" + (filter === c[0] ? " is-on" : ""), onclick: function() {
        TK._eaPlanFilter = c[0];
        go();
      } }, [T(c[1]) + (c[2] ? " " + c[2] : "")]);
    })));
    function grp(title, n) {
      left.appendChild(h("div", { className: "x56-grp" }, [xi("chev", 12), h("b", { text: T(title) }), h("span", { text: String(n) })]));
    }
    function dragable(el, payload) {
      el.draggable = true;
      el.addEventListener("dragstart", function(e) {
        try {
          e.dataTransfer.setData("text/plain", payload);
        } catch (er) {
        }
        TK._eaDrag = payload;
      });
      return el;
    }
    var LV = { A: "is-red", B: "is-teal" };
    if (filter === "all" || filter === "tasks") {
      grp("Today", pri.length);
      pri.slice(0, 9).forEach(function(p) {
        if (!p.id) p.id = TK.uid();
        var cb = h("input", { type: "checkbox", "aria-label": T("Done") }), li = h("div", { className: "x56-row has-acts" }, [xi("grip", 13), h("label", { className: "x56-cb" }, [cb, h("i")]), p.level ? h("span", { className: "x56-lv " + (LV[p.level] || "is-grey"), text: p.level }) : null, h("span", { className: "x56-rt", user: true, text: p.text }), h("span", { className: "x56-acts" }, [h("button", { type: "button", title: T("Done"), onclick: function() {
          p.done = true;
          persist();
          go();
        } }, [xi("check", 12)]), h("a", { href: "#ea/today", title: T("Edit") }, [xi("pencil", 12)])])]);
        cb.addEventListener("change", function() {
          p.done = cb.checked;
          persist();
          setTimeout(go, 250);
        });
        left.appendChild(dragable(li, "task:" + p.id));
      });
    }
    if (filter === "all" || filter === "dec") {
      grp("Decisions", dec.length);
      dec.slice(0, 6).forEach(function(m) {
        left.appendChild(h("div", { className: "x56-row" }, [xi("grip", 13), xi("decision", 15), h("span", { className: "x56-rt", user: true, text: (m.subject || "—") + (m.from ? " · " + m.from : "") }), h("span", { className: "x56-pill is-amber", text: T("Waiting") })]));
      });
    }
    if (filter === "all" || filter === "fol") {
      grp("Follow-ups", fol.length);
      fol.slice(0, 6).forEach(function(f) {
        left.appendChild(h("div", { className: "x56-row" }, [xi("grip", 13), xi("forward", 14), h("span", { className: "x56-rt", user: true, text: (f.what || "—") + (f.who ? " · " + f.who : "") }), f.due ? h("span", { className: "x56-pill is-grey", text: f.due }) : null]));
      });
    }
    left.appendChild(h("button", { type: "button", className: "x56-addlink", onclick: function() {
      addIn.focus();
    } }, ["+ " + T("Add task…")]));
    left.appendChild(h("div", { className: "x56-hint", text: T("Drag a task onto the calendar to schedule it") }));
    var HOUR0 = 8, PX = 38, cal = h("section", { className: "x56-wcal" }), head = h("div", { className: "x56-wh" }, [h("span", { className: "x56-wgut" })]), cols = h("div", { className: "x56-wcols" });
    var gut = h("div", { className: "x56-wgutter" });
    for (var hr = HOUR0; hr <= 17; hr++) gut.appendChild(h("span", { style: "top:" + ((hr - HOUR0) * PX - 6) + "px", text: hr > 12 ? hr - 12 + "p" : hr === 12 ? "12p" : hr + "a" }));
    cols.appendChild(gut);
    var meets = w.meetings.map(function(m) {
      return [m, wsTimes(w, m)];
    }).filter(function(x) {
      return x[1];
    });
    var ext = extEvents(w).filter(function(e) {
      return !e.allDay && e.busy;
    });
    days.forEach(function(d) {
      var isToday = d.iso === todayIso;
      var tripToday = w.trips.filter(function(tr) {
        return tr.start && d.iso >= tr.start && d.iso <= (tr.end || tr.start);
      });
      head.appendChild(h("span", { className: "x56-wd" + (isToday ? " is-today" : "") }, [d.name + " " + d.num].concat(tripToday.map(function(tr) {
        return h("a", { className: "x56-wtrip", href: "#ea/travel/" + tr.id, "data-no-translate": "", text: "✈ " + (tr.name || tr.dest || T("Trip")) });
      }))));
      var col = h("div", { className: "x56-wc" + (isToday ? " is-today" : "") });
      for (var hh = HOUR0; hh <= 17; hh++) (function(hh2) {
        col.appendChild(h("i", { className: "x56-wl", style: "top:" + (hh2 - HOUR0) * PX + "px" }));
        var slot = h("i", { className: "x56-wslot", style: "top:" + (hh2 - HOUR0) * PX + "px;height:" + PX + "px" });
        slot.addEventListener("dragover", function(e) {
          e.preventDefault();
          slot.classList.add("is-over");
          slot.setAttribute("data-t", T("Drop") + " · " + (hh2 > 12 ? hh2 - 12 : hh2) + ":00 " + (hh2 >= 12 ? "PM" : "AM"));
        });
        slot.addEventListener("dragleave", function() {
          slot.classList.remove("is-over");
        });
        slot.addEventListener("drop", function(e) {
          e.preventDefault();
          slot.classList.remove("is-over");
          var pl = TK._eaDrag || "";
          TK._eaDrag = null;
          if (pl.indexOf("task:") !== 0) return;
          var task = w.priorities.filter(function(p) {
            return p.id === pl.slice(5);
          })[0];
          if (!task) return;
          w.sched = w.sched || { blocks: [] };
          w.sched.blocks = w.sched.blocks || [];
          w.sched.blocks.push({ id: TK.uid(), day: d.key, start: (hh2 < 10 ? "0" : "") + hh2 + ":00", end: (hh2 + 1 < 10 ? "0" : "") + (hh2 + 1) + ":00", title: task.text, cat: "focus" });
          persist();
          go();
        });
        col.appendChild(slot);
      })(hh);
      function ev(title, s0, e0, cls) {
        if (s0 === null || s0 < HOUR0 * 60 || s0 >= 18 * 60) return;
        var top = (s0 - HOUR0 * 60) / 60 * PX + 1, hgt = Math.max(17, ((e0 || s0 + 30) - s0) / 60 * PX - 2);
        col.appendChild(h("div", { className: "x56-ev " + cls, style: "top:" + top + "px;height:" + hgt + "px;left:4px;right:4px" }, [h("i"), h("b", { user: true, text: title })]));
      }
      meets.forEach(function(x) {
        if (isoIn(x[1].s, z) === d.iso) ev(x[0].title || T("Untitled meeting"), mins(hm2(x[1].s)), mins(hm2(x[1].e)), "is-meet");
      });
      ext.forEach(function(e) {
        if (isoIn(e.start, z) === d.iso) ev(e.title, mins(hm2(e.start)), mins(hm2(e.end)), "is-ext");
      });
      w.trips.forEach(function(tr) {
        (tr.segs || []).forEach(function(sg) {
          if (!sg.date || !sg.time || sg.status === "cancelled") return;
          var tz = tr.zone || z, ms = toUtc(sg.date, sg.time, tz);
          if (!ms || isoIn(ms, z) !== d.iso) return;
          ev((sg.type === "Flight" || sg.type === "Train" ? "✈ " : "") + (sg.what || T(sg.type || "Trip")), mins(hm2(ms)), mins(hm2(ms + 36e5)), "is-trip");
        });
      });
      (w.sched && w.sched.blocks || []).filter(function(b) {
        return b.day === d.key;
      }).forEach(function(b) {
        ev(b.title, mins(b.start), mins(b.end), "is-tent");
      });
      if (isToday) {
        var nm = mins(hm2(now));
        if (nm >= HOUR0 * 60 && nm < 18 * 60) {
          var ny = (nm - HOUR0 * 60) / 60 * PX;
          col.appendChild(h("i", { className: "x56-now", style: "top:" + ny + "px" }));
          col.appendChild(h("i", { className: "x56-nowdot", style: "top:" + (ny - 3.5) + "px" }));
        }
      }
      cols.appendChild(col);
    });
    cal.appendChild(head);
    cal.appendChild(cols);
    ws.appendChild(left);
    ws.appendChild(cal);
    body.appendChild(ws);
    body.appendChild(h("div", { className: "x56-short" }, [["N", "new task"], ["D", "add decision"], ["/", "commands"], ["← →", "change week"], ["T", "today"]].map(function(k) {
      return h("span", {}, [xkey(k[0]), " " + T(k[1])]);
    })));
    bindPalette();
    bindKeys(function(k) {
      if (k === "n") addIn.focus();
      else if (k === "d") TK.go("#ea/decisions");
      else if (k === "/") openPalette();
      else if (k === "t") {
        TK._eaWeekOff = 0;
        go();
      } else if (k === "arrowleft") {
        TK._eaWeekOff = off - 1;
        go();
      } else if (k === "arrowright") {
        TK._eaWeekOff = off + 1;
        go();
      }
    });
  };
  var BLOCK_TIME = { inbox: ["Put recurring time for inbox sweeps on the weekly schedule.", { cat: "inbox", title: "Inbox triage sweep", dur: 30 }], meetings: ["Block prep time before meetings on the weekly schedule.", { cat: "meetings", title: "Prepare for meetings", dur: 30 }], travel: ["Block time for trip prep and bookings on the weekly schedule.", { cat: "travel", title: "Trip prep and bookings", dur: 45 }], expenses: ["Block a regular expense and receipts day on the weekly schedule.", { cat: "admin", title: "Expenses and receipts", dur: 45 }], follow: ["Block time for follow-ups on the weekly schedule.", { cat: "focus", title: "Follow-up check", dur: 30 }] };
  function blockTimeBar(cfg) {
    return h("div", { className: "ea-blocktime" }, [h("span", { text: T(cfg[0]) }), TK.btn("▦ " + T("Block time"), function() {
      state.schedPrefill = { cat: cfg[1].cat, title: T(cfg[1].title), dur: cfg[1].dur, kind: "routine" };
      persist();
      TK.go("#ea/week");
    }, "btn btn-secondary btn-sm")]);
  }
  Object.keys(BLOCK_TIME).forEach(function(k) {
    var f = TAB_VIEWS[k];
    if (!f) return;
    TAB_VIEWS[k] = function(body, sub) {
      if (k !== "meetings" || sub !== "find") body.appendChild(blockTimeBar(BLOCK_TIME[k]));
      return f(body, sub);
    };
  });
})();
