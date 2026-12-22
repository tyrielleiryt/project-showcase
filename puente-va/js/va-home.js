(function() {
  var root = document.querySelector("[data-vh]");
  if (!root) return;
  var T = function(x) {
    return window.PVLang ? window.PVLang.t(x) : x;
  };
  var es = function() {
    return window.PVLang && window.PVLang.lang === "es";
  };
  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k) {
      var v = attrs[k];
      if (v === null || v === void 0 || v === false) return;
      if (k === "text") n.textContent = v;
      else if (k === "className") n.className = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    });
    (kids || []).forEach(function(c) {
      if (c !== null && c !== void 0) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function api(path, opt) {
    opt = opt || {};
    return fetch(path, { method: opt.method || "GET", credentials: "same-origin", headers: opt.body ? { "content-type": "application/json" } : {}, body: opt.body ? JSON.stringify(opt.body) : void 0 }).then(function(r) {
      return r.json().catch(function() {
        return {};
      }).then(function(j) {
        if (!r.ok) {
          var e = new Error(j.message || "Request failed");
          e.status = r.status;
          throw e;
        }
        return j;
      });
    });
  }
  function iso(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  var now = /* @__PURE__ */ new Date(), todayIso = iso(now);
  var weekEnd = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7));
  function daysFrom(d) {
    return Math.round((/* @__PURE__ */ new Date(d + "T00:00:00") - /* @__PURE__ */ new Date(todayIso + "T00:00:00")) / 864e5);
  }
  function fmtDay(d) {
    var x = /* @__PURE__ */ new Date(d + "T00:00:00");
    return isNaN(x) ? d : x.toLocaleDateString(es() ? "es" : "en-US", { month: "short", day: "numeric" });
  }
  function fmtTime(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(t || "");
    if (!m) return t || "";
    var hr2 = +m[1], ap = hr2 < 12 ? "AM" : "PM";
    hr2 = hr2 % 12 || 12;
    return hr2 + ":" + m[2] + " " + ap;
  }
  var hr = now.getHours();
  var hello = h("h1", { className: "vh-hello" }, [T(hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening")]);
  var dueTxt = h("span");
  var dateTxt = now.toLocaleDateString(es() ? "es" : "en-US", { weekday: "long", month: "long", day: "numeric" });
  root.appendChild(h("div", { className: "vh-head" }, [hello, h("p", { className: "vh-date" }, [dateTxt, dueTxt])]));
  function card(label, href, cls) {
    var big = h("strong", { className: "vh-big", text: "…" }), cap = h("span", { className: "vh-cap" }), bar = h("span", { className: "vh-bar", hidden: true }, [h("i")]);
    var el = h("a", { className: "vh-card " + cls, href }, [h("span", { className: "vh-label", text: T(label) }), big, bar, cap]);
    return { el, big, cap, bar };
  }
  var cHours = card("Hours this week", "#timesheet", "vh-c-hours");
  var cDue = card("Due today", "toolkit.html#ea/follow", "vh-c-due");
  var cMeet = card("Meetings this week", "toolkit.html#ea/meetings", "vh-c-meet");
  var cPay = card("Unpaid invoices", "toolkit.html#invoices", "vh-c-pay");
  root.appendChild(h("div", { className: "vh-cards" }, [cHours.el, cDue.el, cMeet.el, cPay.el]));
  var timerEl = h("section", { className: "vh-timer", "aria-label": T("Time card") });
  root.appendChild(timerEl);
  var list = h("div", { className: "vh-list" }, [h("p", { className: "muted small", text: T("Loading…") })]);
  root.appendChild(h("section", { className: "vh-today", "aria-labelledby": "vh-today-h" }, [h("div", { className: "vh-today-head" }, [h("h2", { id: "vh-today-h", text: T("Today") }), h("a", { className: "small", href: "toolkit.html#ea/follow", text: T("All follow-ups") + " →" })]), list]));
  api("/api/me").then(function(me) {
    var first = String(me.user && me.user.full_name || "").trim().split(/\s+/)[0];
    if (first) {
      hello.appendChild(document.createTextNode(", "));
      hello.appendChild(h("span", { "data-no-translate": "", text: first }));
    }
  }, function() {
  });
  var strip = h("nav", { className: "vh-strip", "aria-label": T("Inbox and job hunt") });
  root.insertBefore(strip, timerEl);
  function pill(icon, href, text, hot) {
    return h("a", { className: "vh-pill" + (hot ? " is-hot" : ""), href }, [h("span", { "aria-hidden": "true", text: icon }), h("span", { text })]);
  }
  var pMail = h("span"), pMsg = h("span"), pJobs = h("span");
  strip.appendChild(pMail);
  strip.appendChild(pMsg);
  strip.appendChild(pJobs);
  strip.appendChild(pill("✦", "agent.html", T("Job Agent: today's plan"), true));
  api("/api/mail/me").then(function(m) {
    var n = m.counts && m.counts.inbox && m.counts.inbox.unread || 0;
    pMail.replaceWith(m.addresses && m.addresses.length ? pill("@", "toolkit.html#mail", n ? n + " " + T(n === 1 ? "unread email" : "unread emails") : T("Puente Mail: inbox zero"), n > 0) : pill("@", "toolkit.html#mail", T("Get your free work email"), false));
  }, function() {
    pMail.remove();
  });
  api("/api/conversations-unread").then(function(r) {
    var n = r.unread || 0;
    pMsg.replaceWith(pill("✆", "messages.html", n ? n + " " + T(n === 1 ? "new message" : "new messages") : T("No new messages"), n > 0));
  }, function() {
    pMsg.remove();
  });
  var clientList = [];
  function clientName(w, i) {
    return String(w.exec && w.exec.name || "").trim() || T("Client") + " " + (i + 1);
  }
  var DAYK = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][now.getDay()];
  function blocksToday(sched) {
    return (sched && sched.blocks || []).filter(function(b) {
      return b && b.day === DAYK && b.title;
    });
  }
  function collect(ea, sch, projects, career) {
    var out = { follow: [], meetings: [], blocks: [], tasks: [], clients: 0, any: false };
    var execs = Array.isArray(ea && ea.execs) ? ea.execs : [];
    out.clients = execs.length;
    clientList = execs.map(function(w, i) {
      return clientName(w, i);
    });
    if (window.VHTime) window.VHTime.clients(clientList);
    execs.forEach(function(w, i) {
      var who = clientName(w, i), color = w.exec && w.exec.color || "";
      (w.follow || []).forEach(function(f) {
        if (f.status !== "Done") out.follow.push({ id: f.id, ws: w.id, what: f.what || "", due: f.due || "", status: f.status || "Open", who, client: who, color });
      });
      (w.meetings || []).forEach(function(m) {
        if (m.date) out.meetings.push({ id: m.id, title: m.title || "", date: m.date, time: m.time || "", who, client: who, color });
      });
      blocksToday(w.sched).forEach(function(b) {
        out.blocks.push({ time: b.start || "", end: b.end || "", title: b.title, who, client: who, color, href: "toolkit.html#ea/routine" });
      });
    });
    blocksToday(sch && sch.sched).forEach(function(b) {
      out.blocks.push({ time: b.start || "", end: b.end || "", title: b.title, who: T("My schedule"), client: "", color: b.color || "", href: "toolkit.html#scheduler" });
    });
    (projects || []).forEach(function(d) {
      var p = d.data || {}, name = String(p.name || "").trim() || T("Project"), href = "toolkit.html#project/" + encodeURIComponent(d.id);
      (p.rfis || []).forEach(function(r) {
        if (r.status === "Open" && r.due && daysFrom(r.due) <= 0) out.tasks.push({ what: "RFI " + (r.no || "") + ": " + (r.subject || ""), due: r.due, who: name, client: name, href: href + "/rfis", kind: T("RFI response due") });
      });
      (p.subs || []).forEach(function(x) {
        if ((x.status === "Not sent" || x.status === "Revise & resubmit") && x.due && daysFrom(x.due) <= 0) out.tasks.push({ what: T("Submittal") + " " + (x.no || "") + ": " + (x.item || ""), due: x.due, who: name, client: name, href: href + "/subs", kind: T(x.status) });
      });
    });
    var jobs = Array.isArray(career && career.jobs) ? career.jobs : [];
    var active = jobs.filter(function(j) {
      return ["Saved", "Hired", "Closed"].indexOf(j.stage) === -1;
    });
    pJobs.replaceWith(pill("★", "toolkit.html#career/tracker", active.length ? active.length + " " + T(active.length === 1 ? "active application" : "active applications") : T("Track your job hunt"), false));
    jobs.forEach(function(j) {
      if (j.nextDate && daysFrom(j.nextDate) <= 0 && ["Hired", "Closed"].indexOf(j.stage) === -1) out.tasks.push({ what: (j.nextWhat || T("Next step")) + ": " + [j.role, j.company].filter(Boolean).join(", "), due: j.nextDate, who: T("Job hunt"), client: "", href: "toolkit.html#career/tracker", kind: T(j.stage || "") });
    });
    out.any = out.clients > 0 || out.blocks.length > 0 || (projects || []).length > 0 || jobs.length > 0;
    return out;
  }
  function chip(x) {
    return h("span", { className: "vh-chip", "data-no-translate": "", style: x.color ? "--c:" + x.color : null, text: x.who });
  }
  function play(x, what) {
    return h("button", { type: "button", className: "vh-play", title: T("Start timer"), "aria-label": T("Start timer") + ": " + what, onclick: function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (window.VHTime && window.VHTime.startFor) window.VHTime.startFor(x.client || "", what);
    } }, ["▶"]);
  }
  function markDone(f) {
    return api("/api/toolkit/ea").then(function(res) {
      var doc = res.doc, w = doc && (doc.data.execs || []).filter(function(x) {
        return x.id === f.ws;
      })[0];
      var item = w && (w.follow || []).filter(function(x) {
        return x.id === f.id;
      })[0];
      if (!item) return;
      item.status = "Done";
      return api("/api/toolkit/ea/ea", { method: "PUT", body: { title: "Executive Assistant Tools", data: doc.data } });
    });
  }
  function toast(msg) {
    var t = document.querySelector("[data-toast]");
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    t.className = "toast is-ok";
    clearTimeout(toast.t);
    toast.t = setTimeout(function() {
      t.hidden = true;
    }, 2600);
  }
  function timedRow(x, href, label) {
    return h("a", { className: "vh-row", href }, [h("span", { className: "vh-time", "data-no-translate": "", text: fmtTime(x.time) || "—" }), h("span", { className: "vh-body" }, [h("span", { className: "vh-what", "data-no-translate": "", text: x.title || label }), h("span", { className: "vh-meta" }, [chip(x), h("span", { text: label + (x.end ? " · " + T("until") + " " + fmtTime(x.end) : "") })])]), play(x, x.title || label)]);
  }
  function draw(st) {
    list.textContent = "";
    var due = st.follow.filter(function(f) {
      return f.due && daysFrom(f.due) <= 0;
    });
    var meets = st.meetings.filter(function(m) {
      return m.date === todayIso;
    });
    var week = st.meetings.filter(function(m) {
      return m.date >= todayIso && m.date < weekEnd;
    });
    var tasks = st.tasks.slice().sort(function(a, b) {
      return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
    });
    var nDue = due.length + tasks.length;
    cDue.big.textContent = String(nDue);
    cDue.cap.textContent = st.follow.length + " " + T("open follow-ups") + (tasks.length ? " · " + tasks.length + " " + T("from projects and job hunt") : "");
    cMeet.big.textContent = String(week.length);
    cMeet.cap.textContent = meets.length + " " + T(meets.length === 1 ? "meeting today" : "meetings today") + (st.blocks.length ? " · " + st.blocks.length + " " + T("scheduled blocks") : "");
    dueTxt.textContent = nDue ? " · " + nDue + " " + T(nDue === 1 ? "task due" : "tasks due") : "";
    if (!st.any) {
      list.appendChild(h("div", { className: "vh-empty" }, [h("p", {}, [h("strong", { text: T("Nothing here yet.") }), " " + T("Add the executive or client you support, plan your week in the Scheduler, or start a project. Everything with a date shows up here every morning.")]), h("div", { className: "vh-empty-acts" }, [h("a", { className: "btn btn-primary btn-sm", href: "toolkit.html#ea", text: "+ " + T("Add a client") }), h("a", { className: "btn btn-secondary btn-sm", href: "toolkit.html#scheduler", text: T("Plan my week") })])]));
      return;
    }
    if (!nDue && !meets.length && !st.blocks.length) {
      list.appendChild(h("p", { className: "vh-empty muted", text: T("All clear for today. Nice work.") }));
      return;
    }
    var timed = meets.map(function(m) {
      return { t: m.time || "", el: timedRow(m, "toolkit.html#ea/meetings/" + encodeURIComponent(m.id), T("Meeting")) };
    }).concat(st.blocks.map(function(b) {
      return { t: b.time || "", el: timedRow(b, b.href, T("Scheduled")) };
    }));
    timed.sort(function(a, b) {
      return a.t < b.t ? -1 : a.t > b.t ? 1 : 0;
    }).forEach(function(x) {
      list.appendChild(x.el);
    });
    due.sort(function(a, b) {
      return a.due < b.due ? -1 : a.due > b.due ? 1 : 0;
    }).forEach(function(f) {
      var late = daysFrom(f.due) < 0;
      var cb = h("input", { type: "checkbox", "aria-label": T("Mark done") + ": " + f.what });
      var row = h("label", { className: "vh-row" }, [h("span", { className: "vh-cb" }, [cb, h("i")]), h("span", { className: "vh-body" }, [h("span", { className: "vh-what", "data-no-translate": "", text: f.what || "—" }), h("span", { className: "vh-meta" }, [chip(f), h("span", { className: late ? "vh-late" : "", text: late ? T("Overdue") + " · " + fmtDay(f.due) : T("Today") }), f.status === "Waiting" ? h("span", { text: T("Waiting") }) : null])]), play(f, f.what || "")]);
      cb.addEventListener("change", function() {
        if (!cb.checked) return;
        cb.disabled = true;
        row.classList.add("is-done");
        markDone(f).then(function() {
          st.follow = st.follow.filter(function(x) {
            return x !== f;
          });
          toast(T("Done. Nice work."));
          setTimeout(function() {
            draw(st);
          }, 450);
        }, function() {
          cb.disabled = false;
          cb.checked = false;
          row.classList.remove("is-done");
          toast(T("Couldn't save. Try again."));
        });
      });
      list.appendChild(row);
    });
    tasks.forEach(function(x) {
      var late = daysFrom(x.due) < 0;
      list.appendChild(h("a", { className: "vh-row", href: x.href }, [h("span", { className: "vh-ico", "aria-hidden": "true", text: x.who === T("Job hunt") ? "★" : "▤" }), h("span", { className: "vh-body" }, [h("span", { className: "vh-what", "data-no-translate": "", text: x.what }), h("span", { className: "vh-meta" }, [chip(x), h("span", { className: late ? "vh-late" : "", text: late ? T("Overdue") + " · " + fmtDay(x.due) : T("Today") }), x.kind ? h("span", { text: x.kind }) : null])]), play(x, x.what)]));
    });
  }
  var none = function() {
    return {};
  };
  Promise.all([api("/api/toolkit/ea"), api("/api/toolkit/scheduler/main").catch(none), api("/api/toolkit/project").catch(function() {
    return { docs: [] };
  }), api("/api/toolkit/career").catch(none)]).then(function(r) {
    draw(collect(r[0].doc && r[0].doc.data, r[1].doc && r[1].doc.data, r[2].docs || [], r[3].doc && r[3].doc.data));
  }, function() {
    list.textContent = "";
    list.appendChild(h("p", { className: "muted small", text: T("Couldn't load today's list. Refresh to try again.") }));
    cDue.big.textContent = cMeet.big.textContent = "—";
    pJobs.remove();
  });
  var M = window.TK_INVMATH;
  Promise.all([api("/api/toolkit/invoice").catch(function() {
    return { docs: [] };
  }), api("/api/toolkit/project").catch(function() {
    return { docs: [] };
  })]).then(function(r) {
    var rows = [];
    (r[0].docs || []).forEach(function(d) {
      var s = d.summary || {};
      rows.push({ cur: s.cur || "$", total: Number(s.total) || 0, paid: s.status === "collected" });
    });
    (r[1].docs || []).forEach(function(d) {
      (d.data && d.data.invoices || []).forEach(function(iv) {
        rows.push({ cur: iv.cur || "$", total: M ? M.total(iv) : 0, paid: iv.status === "collected" });
      });
    });
    var by = {};
    rows.forEach(function(x) {
      var b2 = by[x.cur] = by[x.cur] || { n: 0, open: 0, nOpen: 0, paid: 0 };
      b2.n++;
      if (x.paid) b2.paid += x.total;
      else {
        b2.open += x.total;
        b2.nOpen++;
      }
    });
    var cur = Object.keys(by).sort(function(a, b2) {
      return by[b2].n - by[a].n;
    })[0];
    if (!cur) {
      cPay.big.textContent = "0";
      cPay.cap.textContent = T("No invoices yet");
      return;
    }
    var b = by[cur], fmt = function(v) {
      return cur + v.toLocaleString(void 0, { maximumFractionDigits: 2 });
    };
    cPay.big.textContent = fmt(b.open);
    cPay.cap.textContent = b.nOpen + " " + T("pending") + " · " + fmt(b.paid) + " " + T("collected");
    var others = Object.keys(by).filter(function(c) {
      return c !== cur && by[c].nOpen;
    });
    if (others.length) cPay.cap.textContent += " · " + T("plus") + " " + others.map(function(c) {
      return c + by[c].open.toLocaleString(void 0, { maximumFractionDigits: 2 }) + " " + T("unpaid");
    }).join(", ");
    if (b.open + b.paid > 0) {
      cPay.bar.hidden = false;
      cPay.bar.firstChild.style.width = Math.round(b.paid / (b.open + b.paid) * 100) + "%";
    }
  }, function() {
    cPay.big.textContent = "—";
  });
  (function() {
    var KEEP = 1500, tdoc = null, tick = null, saving = Promise.resolve();
    var H1 = 36e5;
    function uid() {
      return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    }
    function weekStart(d) {
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      x.setDate(x.getDate() - (x.getDay() + 6) % 7);
      return x;
    }
    function hrs(ms) {
      return (ms / H1).toFixed(1);
    }
    function clock(ms) {
      var s = Math.max(0, Math.floor(ms / 1e3));
      return Math.floor(s / 3600) + ":" + String(Math.floor(s / 60) % 60).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    }
    function hm(ms) {
      return new Date(ms).toLocaleTimeString(es() ? "es" : "en-US", { hour: "numeric", minute: "2-digit" });
    }
    function inRange(e, a, b) {
      return e.end > a && e.start < b;
    }
    function overlap(e, a, b) {
      return Math.max(0, Math.min(e.end, b) - Math.max(e.start, a));
    }
    function weekMs(ws) {
      var a = ws.getTime(), b = a + 7 * 24 * H1, t = 0;
      tdoc.entries.forEach(function(e) {
        t += overlap(e, a, b);
      });
      if (tdoc.running) t += overlap({ start: tdoc.running.start, end: Date.now() }, a, b);
      return t;
    }
    function save() {
      tdoc.entries.sort(function(a, b) {
        return b.start - a.start;
      });
      if (tdoc.entries.length > KEEP) tdoc.entries.length = KEEP;
      var body = { title: "Time card", data: tdoc };
      saving = saving.then(function() {
        return api("/api/toolkit/time/time", { method: "PUT", body });
      }).catch(function() {
        toast(T("Couldn't save your time. Check your connection and try again."));
      });
      return saving;
    }
    var clientNames = [];
    window.VHTime = { clients: function(list2) {
      clientNames = list2 || [];
      if (tdoc && !tdoc.running) drawTimer();
    }, startFor: function(client, note) {
      if (!tdoc) return;
      if (tdoc.running) stop(true);
      start(client, String(note || "").slice(0, 140));
      toast(T("Timer started") + (client ? " · " + client : ""));
      timerEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } };
    function clientPick(value) {
      var sel = h("select", { "aria-label": T("Client") });
      [""].concat(clientNames).forEach(function(n) {
        sel.appendChild(h("option", { value: n, text: n || T("No client") }));
      });
      if (value && clientNames.indexOf(value) === -1) sel.appendChild(h("option", { value, text: value }));
      sel.value = value || "";
      return sel;
    }
    function drawCard() {
      var ws = weekStart(/* @__PURE__ */ new Date()), t = weekMs(ws), target = Number(tdoc.target) || 40;
      cHours.big.textContent = "";
      cHours.big.appendChild(document.createTextNode(hrs(t)));
      cHours.big.appendChild(h("small", { className: "vh-of", text: "/" + target }));
      cHours.bar.hidden = false;
      cHours.bar.firstChild.style.width = Math.min(100, Math.round(t / (target * H1) * 100)) + "%";
      var todayMs = (function() {
        var a = /* @__PURE__ */ new Date();
        a.setHours(0, 0, 0, 0);
        var x = a.getTime(), y = x + 24 * H1, s = 0;
        tdoc.entries.forEach(function(e) {
          s += overlap(e, x, y);
        });
        if (tdoc.running) s += overlap({ start: tdoc.running.start, end: Date.now() }, x, y);
        return s;
      })();
      cHours.cap.textContent = hrs(todayMs) + " " + T("h today");
    }
    function drawTimer() {
      timerEl.textContent = "";
      var r = tdoc.running;
      if (r) {
        var clk = h("strong", { className: "vh-clock", text: clock(Date.now() - r.start) });
        timerEl.className = "vh-timer is-on";
        timerEl.appendChild(h("span", { className: "vh-dot", "aria-hidden": "true" }));
        timerEl.appendChild(h("span", { className: "vh-tinfo" }, [h("span", { className: "vh-tlabel" }, [T("Working") + (r.client ? " · " : ""), r.client ? h("span", { "data-no-translate": "", text: r.client }) : null, " · " + T("since") + " " + hm(r.start)]), r.note ? h("span", { className: "vh-tnote", "data-no-translate": "", text: r.note }) : null]));
        timerEl.appendChild(clk);
        timerEl.appendChild(h("button", { type: "button", className: "btn btn-primary btn-sm vh-stop", onclick: function() {
          stop();
        } }, ["■ " + T("Stop")]));
        clearInterval(tick);
        tick = setInterval(function() {
          clk.textContent = clock(Date.now() - r.start);
          drawCard();
        }, 1e3);
        return;
      }
      clearInterval(tick);
      timerEl.className = "vh-timer";
      var sel = clientPick(tdoc.lastClient || "");
      var note = h("input", { type: "text", maxlength: "140", placeholder: T("What are you working on?"), "aria-label": T("What are you working on?") });
      var go = function(e) {
        if (e) e.preventDefault();
        start(sel.value, note.value.trim());
      };
      note.addEventListener("keydown", function(e) {
        if (e.key === "Enter") go(e);
      });
      timerEl.appendChild(h("span", { className: "vh-tico", "aria-hidden": "true", text: "⏱" }));
      timerEl.appendChild(note);
      timerEl.appendChild(sel);
      timerEl.appendChild(h("button", { type: "button", className: "btn btn-primary btn-sm", onclick: go }, ["▶ " + T("Start timer")]));
      timerEl.appendChild(h("a", { className: "small vh-tlink", href: "#timesheet", onclick: function(e) {
        e.preventDefault();
        openSheet();
      } }, [T("Timesheet")]));
    }
    function start(client, note) {
      tdoc.running = { start: Date.now(), client: client || "", note: note || "" };
      tdoc.lastClient = client || "";
      drawTimer();
      drawCard();
      save();
    }
    function stop(quiet) {
      var r = tdoc.running;
      if (!r) return;
      var end = Date.now();
      if (quiet !== true) quiet = false;
      if (end - r.start > 12 * H1 && !window.confirm(T("This timer has been running for over 12 hours. Keep all of it? Press Cancel to discard it, then add the right time in the timesheet."))) {
        tdoc.running = null;
        drawTimer();
        drawCard();
        save();
        return;
      }
      if (end - r.start >= 6e4) tdoc.entries.push({ id: uid(), start: r.start, end, client: r.client, note: r.note });
      tdoc.running = null;
      drawTimer();
      drawCard();
      save();
      if (!quiet) toast(T("Logged") + " " + clock(end - r.start).replace(/:\d\d$/, "") + " h");
    }
    var sheetWeek = null;
    function openSheet() {
      if (document.querySelector(".vh-sheet")) return;
      sheetWeek = weekStart(/* @__PURE__ */ new Date());
      var dlg = h("dialog", { className: "vh-sheet", "aria-labelledby": "vh-sheet-h" });
      var body = h("div", { className: "vh-sheet-body" });
      dlg.appendChild(body);
      dlg.addEventListener("close", function() {
        dlg.remove();
        if (location.hash === "#timesheet") history.replaceState(null, "", location.pathname + location.search);
      });
      dlg.addEventListener("click", function(e) {
        if (e.target === dlg) dlg.close();
      });
      document.body.appendChild(dlg);
      drawSheet(body, dlg);
      dlg.showModal();
    }
    function drawSheet(body, dlg) {
      body.textContent = "";
      var a = sheetWeek.getTime(), b = a + 7 * 24 * H1, end = new Date(b - 1);
      var lang = es() ? "es" : "en-US";
      var range = sheetWeek.toLocaleDateString(lang, { month: "short", day: "numeric" }) + " – " + end.toLocaleDateString(lang, { month: "short", day: "numeric", year: "numeric" });
      var shift = function(n) {
        return function() {
          sheetWeek = new Date(sheetWeek.getFullYear(), sheetWeek.getMonth(), sheetWeek.getDate() + 7 * n);
          drawSheet(body, dlg);
        };
      };
      var rows = tdoc.entries.filter(function(e) {
        return inRange(e, a, b);
      }).sort(function(x, y) {
        return x.start - y.start;
      });
      var total = 0;
      rows.forEach(function(e) {
        total += e.end - e.start;
      });
      body.appendChild(h("div", { className: "vh-sheet-head" }, [h("h2", { id: "vh-sheet-h", text: T("Timesheet") }), h("button", { type: "button", className: "vh-x", "aria-label": T("Close"), onclick: function() {
        dlg.close();
      } }, ["✕"])]));
      body.appendChild(h("div", { className: "vh-weeknav" }, [h("button", { type: "button", className: "btn btn-secondary btn-sm", "aria-label": T("Previous week"), onclick: shift(-1) }, ["‹"]), h("strong", { text: range }), h("button", { type: "button", className: "btn btn-secondary btn-sm", "aria-label": T("Next week"), onclick: shift(1) }, ["›"]), h("span", { className: "vh-weektotal", text: hrs(total) + " h" })]));
      var byClient = {};
      rows.forEach(function(e) {
        var k = e.client || T("No client");
        byClient[k] = (byClient[k] || 0) + (e.end - e.start);
      });
      var keys = Object.keys(byClient);
      if (keys.length) body.appendChild(h("div", { className: "vh-byclient small" }, keys.map(function(k) {
        var none2 = k === T("No client");
        return h("span", { className: "vh-billrow" }, [h("span", { className: "vh-chip", "data-no-translate": "", text: k + " · " + hrs(byClient[k]) + " h" }), h("button", { type: "button", className: "btn btn-secondary btn-sm vh-bill", "aria-label": T("Bill these hours") + (none2 ? "" : ": " + k), onclick: function() {
          bill(none2 ? "" : k, rows.filter(function(e) {
            return (e.client || "") === (none2 ? "" : k);
          }), range);
        } }, ["🧾 " + T("Bill")])]);
      })));
      var list2 = h("div", { className: "vh-entries" });
      if (!rows.length) list2.appendChild(h("p", { className: "muted small", text: T("No time logged this week.") }));
      var lastDay = "";
      rows.forEach(function(e) {
        var day = new Date(e.start).toLocaleDateString(lang, { weekday: "long", month: "short", day: "numeric" });
        if (day !== lastDay) {
          list2.appendChild(h("h3", { className: "vh-day", text: day }));
          lastDay = day;
        }
        list2.appendChild(h("div", { className: "vh-entry" }, [h("span", { className: "vh-etime", text: hm(e.start) + " – " + hm(e.end) }), h("span", { className: "vh-ebody" }, [h("span", { "data-no-translate": "", text: e.note || "—" }), e.client ? h("span", { className: "vh-chip", "data-no-translate": "", text: e.client }) : null]), h("strong", { className: "vh-edur", text: hrs(e.end - e.start) + " h" }), h("button", { type: "button", className: "vh-del", "aria-label": T("Delete entry"), onclick: function() {
          if (!window.confirm(T("Delete this time entry?"))) return;
          tdoc.entries = tdoc.entries.filter(function(x) {
            return x !== e;
          });
          save();
          drawCard();
          drawSheet(body, dlg);
        } }, ["✕"])]));
      });
      body.appendChild(list2);
      var date = h("input", { type: "date", value: iso(new Date(Math.min(Date.now(), b - 1))), "aria-label": T("Date"), required: true });
      var from = h("input", { type: "time", value: "09:00", "aria-label": T("From"), required: true });
      var to = h("input", { type: "time", value: "10:00", "aria-label": T("To"), required: true });
      var sel = clientPick(tdoc.lastClient || "");
      var note = h("input", { type: "text", maxlength: "140", placeholder: T("What did you work on?"), "aria-label": T("What did you work on?") });
      var err = h("p", { className: "vh-err small", role: "alert" });
      var form = h("form", { className: "vh-add" }, [h("h3", { text: T("Add time") }), h("div", { className: "vh-add-row vh-add-when" }, [date, h("span", { className: "vh-add-times" }, [from, h("span", { "aria-hidden": "true", text: "–" }), to])]), h("div", { className: "vh-add-row" }, [note, sel]), err, h("button", { type: "submit", className: "btn btn-primary btn-sm" }, ["+ " + T("Add time")])]);
      form.addEventListener("submit", function(ev) {
        ev.preventDefault();
        var s1 = /* @__PURE__ */ new Date(date.value + "T" + from.value), e1 = /* @__PURE__ */ new Date(date.value + "T" + to.value);
        if (isNaN(s1) || isNaN(e1)) {
          err.textContent = T("Pick a date and both times.");
          return;
        }
        if (e1 <= s1) e1 = new Date(e1.getTime() + 24 * H1);
        if (e1 - s1 > 16 * H1) {
          err.textContent = T("That's more than 16 hours. Split it into separate entries.");
          return;
        }
        tdoc.entries.push({ id: uid(), start: s1.getTime(), end: e1.getTime(), client: sel.value, note: note.value.trim() });
        tdoc.lastClient = sel.value;
        save();
        drawCard();
        var ws = weekStart(s1);
        if (ws.getTime() !== sheetWeek.getTime()) sheetWeek = ws;
        drawSheet(body, dlg);
      });
      body.appendChild(form);
      var target = h("input", { type: "number", min: "1", max: "80", step: "1", value: String(Number(tdoc.target) || 40), "aria-label": T("Weekly target (hours)") });
      target.addEventListener("change", function() {
        var v = Math.round(Number(target.value));
        if (v >= 1 && v <= 80) {
          tdoc.target = v;
          save();
          drawCard();
        }
      });
      body.appendChild(h("div", { className: "vh-sheet-foot" }, [h("label", { className: "small" }, [T("Weekly target") + " ", target, " h"]), h("button", { type: "button", className: "btn btn-secondary btn-sm", onclick: function() {
        csv(rows, range);
      } }, ["↓ " + T("Download CSV")])]));
    }
    function bill(client, rows, range) {
      var days = {}, order = [];
      rows.forEach(function(e) {
        var k = iso(new Date(e.start));
        if (!days[k]) {
          days[k] = { ms: 0, notes: [] };
          order.push(k);
        }
        days[k].ms += e.end - e.start;
        if (e.note && days[k].notes.indexOf(e.note) === -1) days[k].notes.push(e.note);
      });
      var lang = es() ? "es" : "en-US";
      var lines = order.sort().map(function(k) {
        var d = (/* @__PURE__ */ new Date(k + "T00:00:00")).toLocaleDateString(lang, { weekday: "short", month: "short", day: "numeric" });
        return { desc: d + (days[k].notes.length ? " · " + days[k].notes.join("; ") : ""), qty: Math.round(days[k].ms / H1 * 100) / 100, price: Number((tdoc.rates || {})[client]) || "" };
      });
      try {
        sessionStorage.setItem("puente_time_invoice", JSON.stringify({ client, lines, notes: T("Hours worked") + ", " + range + ". " + T("Quantity is hours."), at: Date.now() }));
      } catch (e) {
      }
      location.href = "toolkit.html#invoices/quick";
    }
    function csv(rows, range) {
      var q = function(v) {
        v = String(v == null ? "" : v);
        return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      };
      var lines = [["Date", "Start", "End", "Hours", "Client", "Task"].join(",")];
      rows.forEach(function(e) {
        lines.push([iso(new Date(e.start)), hm(e.start), hm(e.end), hrs(e.end - e.start), e.client, e.note].map(q).join(","));
      });
      var url = URL.createObjectURL(new Blob([lines.join("\n") + "\n"], { type: "text/csv" }));
      var a = h("a", { href: url, download: "timesheet " + range.replace(/[^\w ,-]+/g, " ").replace(/\s+/g, " ").trim() + ".csv" });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function() {
        URL.revokeObjectURL(url);
      }, 2e3);
    }
    cHours.el.addEventListener("click", function(e) {
      e.preventDefault();
      if (tdoc) openSheet();
    });
    api("/api/toolkit/time").then(function(res) {
      var d = res.doc && res.doc.data || {};
      tdoc = { target: Number(d.target) || 40, rates: d.rates && typeof d.rates === "object" ? d.rates : {}, running: d.running && d.running.start ? d.running : null, entries: Array.isArray(d.entries) ? d.entries.filter(function(e) {
        return e && e.end > e.start;
      }) : [], lastClient: d.lastClient || "" };
      drawCard();
      drawTimer();
      if (location.hash === "#timesheet") openSheet();
    }, function() {
      cHours.big.textContent = "—";
      cHours.cap.textContent = T("Couldn't load your time card.");
    });
  })();
})();
