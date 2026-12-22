(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var DAYS = [["mon", "Mon", "Monday", "Lun", "Lunes"], ["tue", "Tue", "Tuesday", "Mar", "Martes"], ["wed", "Wed", "Wednesday", "Mié", "Miércoles"], ["thu", "Thu", "Thursday", "Jue", "Jueves"], ["fri", "Fri", "Friday", "Vie", "Viernes"], ["sat", "Sat", "Saturday", "Sáb", "Sábado"], ["sun", "Sun", "Sunday", "Dom", "Domingo"]];
  var COLORS = ["#1f6f6a", "#2b5fa8", "#b4573a", "#6b3fa0", "#c28a00", "#1d7a3a", "#b3261e", "#555b61"];
  var KINDS = [["task", "Task"], ["event", "Event"], ["routine", "Routine"]];
  var CATS = [["inbox", "Inbox", "#2b5fa8"], ["meetings", "Meetings", "#6b3fa0"], ["travel", "Travel", "#c28a00"], ["admin", "Admin & expenses", "#1d7a3a"], ["focus", "Focus", "#1f6f6a"]];
  function catOf(text) {
    var t = String(text || "").toLowerCase();
    if (/inbox|triage|correo|bandeja/.test(t)) return "inbox";
    if (/meeting|agenda|reuni/.test(t)) return "meetings";
    if (/travel|trip|booking|viaje|reserva/.test(t)) return "travel";
    if (/expense|receipt|gasto|recibo/.test(t)) return "admin";
    return "focus";
  }
  function catColor(k) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === k) return CATS[i][2];
    return null;
  }
  var SLOT = 15, PXH = 56, PXM = PXH / 60;
  var S_ = {};
  TK.eaSched = S_;
  function toMin(t) {
    var p = String(t || "0:0").split(":");
    return (+p[0] || 0) * 60 + (+p[1] || 0);
  }
  function toTime(m) {
    m = Math.max(0, Math.min(1439, Math.round(m)));
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  }
  function nice(t, es) {
    var m = toMin(t), hh = Math.floor(m / 60), mm = m % 60;
    return es ? t : (hh % 12 || 12) + (mm ? ":" + String(mm).padStart(2, "0") : "") + (hh < 12 ? " AM" : " PM");
  }
  function snap(m) {
    return Math.round(m / SLOT) * SLOT;
  }
  function isEs() {
    return !!(window.PVLang && PVLang.lang === "es");
  }
  function dname(d, long) {
    return isEs() ? long ? d[4] : d[3] : long ? d[2] : d[1];
  }
  function addDays(iso, n) {
    var d = /* @__PURE__ */ new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function dayIndex(k) {
    for (var i = 0; i < DAYS.length; i++) if (DAYS[i][0] === k) return i;
    return 0;
  }
  function layoutDay(blocks) {
    var out = {}, cluster = [], colsEnd = [], clusterEnd = -1;
    function flush() {
      var n = colsEnd.length || 1;
      cluster.forEach(function(c) {
        out[c.id] = [c.col, n];
      });
      cluster = [];
      colsEnd = [];
    }
    blocks.slice().sort(function(a, b) {
      return toMin(a.start) - toMin(b.start) || toMin(b.end) - toMin(a.end);
    }).forEach(function(b) {
      var s = toMin(b.start), e = toMin(b.end);
      if (cluster.length && s >= clusterEnd) {
        flush();
        clusterEnd = -1;
      }
      var c = 0;
      while (c < colsEnd.length && colsEnd[c] > s) c++;
      colsEnd[c] = e;
      cluster.push({ id: b.id, col: c });
      clusterEnd = Math.max(clusterEnd, e);
    });
    flush();
    return out;
  }
  function blockSort(a, b) {
    return toMin(a.start) - toMin(b.start) || String(a.title).localeCompare(String(b.title));
  }
  S_.norm = function(ws) {
    var s = ws.sched = ws.sched || {};
    if (!Array.isArray(s.blocks)) s.blocks = [];
    if (s.days !== 7) s.days = 5;
    if (s.theme !== "dark") s.theme = "puente";
    s.layers = Object.assign({ meetings: true, trips: true, follow: true }, s.layers || {});
    if (!(s.startHour >= 0)) s.startHour = 7;
    if (!(s.endHour > s.startHour)) s.endHour = 19;
    ws.weekDone = ws.weekDone || {};
    return s;
  };
  S_.weekdayKey = function(utcMs, zone) {
    try {
      return new Date(utcMs).toLocaleDateString("en-US", { timeZone: zone, weekday: "short" }).toLowerCase().slice(0, 3);
    } catch (e) {
      return DAYS[(new Date(utcMs).getDay() + 6) % 7][0];
    }
  };
  S_.dayBlocks = function(ws, dayKey) {
    return (ws.sched ? ws.sched.blocks : []).filter(function(b) {
      return b.day === dayKey;
    }).sort(blockSort);
  };
  S_.range = function(b, es) {
    return nice(b.start, es) + "–" + nice(b.end, es);
  };
  S_.DAYS = DAYS;
  S_.colorOf = function(b) {
    return b.color || COLORS[0];
  };
  function dialog(title, kids) {
    var dlg = h("dialog", { className: "upgrade-dialog tkx-dialog tkx-qadlg sg-dlg", "aria-label": T(title) }, [h("form", { method: "dialog", className: "upgrade-close-form" }, [h("button", { className: "dialog-close", "aria-label": T("Close"), text: "×" })]), h("h2", { text: T(title) })].concat(kids));
    document.body.appendChild(dlg);
    dlg.addEventListener("close", function() {
      dlg.remove();
    });
    dlg.showModal();
    return dlg;
  }
  function download(name, blob) {
    var a = h("a", { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a);
    a.click();
    setTimeout(function() {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
  }
  S_.mount = function(body, o) {
    var ws = o.ws, zone = o.zone, persist = o.persist, S = S_.norm(ws);
    var todayKey = S_.weekdayKey(Date.now(), zone), sel = DAYS.slice(0, S.days).some(function(d) {
      return d[0] === todayKey;
    }) ? todayKey : "mon";
    var history = [], lastLy = { meetings: [], trips: [], follow: [] };
    var wrap = h("div", { className: "sg" }), toolbar = h("div", { className: "sg-bar" }), dayBar = h("div", { className: "sg-days", role: "tablist" }), gridHost = h("div", { className: "sg-host tk-print" });
    var phone = function() {
      return window.matchMedia && matchMedia("(max-width: 760px)").matches;
    };
    function shown() {
      return DAYS.slice(0, S.days);
    }
    function snapshot() {
      history.push(JSON.stringify(S.blocks));
      if (history.length > 40) history.shift();
    }
    function commit(fn) {
      snapshot();
      fn();
      persist();
      render();
    }
    function undo() {
      if (!history.length) {
        TK.toast(T("Nothing to undo."), "ok");
        return;
      }
      S.blocks = JSON.parse(history.pop());
      persist();
      render();
    }
    document.addEventListener("keydown", function k(e) {
      if (!wrap.isConnected) {
        document.removeEventListener("keydown", k);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) {
        e.preventDefault();
        undo();
      }
    });
    function dateOf(dayKey) {
      var t = TK.tz.isoIn(Date.now(), zone), ti = dayIndex(todayKey);
      return addDays(t, dayIndex(dayKey) - ti);
    }
    function datesMap() {
      var m = {};
      DAYS.forEach(function(d) {
        m[d[0]] = dateOf(d[0]);
      });
      return m;
    }
    function isDone(b) {
      var m = ws.weekDone[dateOf(b.day)];
      return !!(m && m[b.id]);
    }
    function setDone(b, v) {
      var k = dateOf(b.day);
      ws.weekDone[k] = ws.weekDone[k] || {};
      if (v) ws.weekDone[k][b.id] = true;
      else delete ws.weekDone[k][b.id];
      persist();
    }
    function editor(b, isNew) {
      var title = h("input", { type: "text", maxlength: "120", value: b.title || "", placeholder: T("What is it? e.g. Inbox triage"), "aria-label": T("Title") });
      var day = h("select", { "aria-label": T("Day") }, DAYS.map(function(d) {
        return h("option", { value: d[0], text: dname(d, true), selected: b.day === d[0] ? "" : null });
      }));
      var start = h("input", { type: "time", step: "900", value: b.start, "aria-label": T("Start") }), end = h("input", { type: "time", step: "900", value: b.end, "aria-label": T("End") });
      var kind = b.kind || "task", kindBar = h("div", { className: "sg-kinds", role: "radiogroup" }), color = b.color || COLORS[0], swat = h("div", { className: "sg-swatches", role: "radiogroup", "aria-label": T("Color") });
      var cat = b.cat || "", catBar = h("div", { className: "sg-cats", role: "radiogroup", "aria-label": T("Category") });
      function drawCats() {
        TK.clear(catBar);
        [["", "No category", null]].concat(CATS).forEach(function(c) {
          catBar.appendChild(h("button", { type: "button", role: "radio", className: "sg-cat" + (cat === c[0] ? " is-on" : ""), "aria-checked": String(cat === c[0]), onclick: function() {
            cat = c[0];
            if (c[2]) {
              color = c[2];
              drawSw();
            }
            drawCats();
          } }, [c[2] ? h("i", { style: "background:" + c[2] }) : null, T(c[1])]));
        });
      }
      var rep = h("div", { className: "sg-rep", hidden: "" }), repPicks = {};
      var notes = h("textarea", { rows: "2", maxlength: "300", "aria-label": T("Notes"), placeholder: T("Notes (optional)") });
      notes.value = b.notes || "";
      function drawKinds() {
        TK.clear(kindBar);
        KINDS.forEach(function(k) {
          kindBar.appendChild(h("button", { type: "button", role: "radio", className: kind === k[0] ? "is-on" : "", "aria-checked": String(kind === k[0]), text: T(k[1]), onclick: function() {
            kind = k[0];
            drawKinds();
            drawRep();
          } }));
        });
      }
      function drawSw() {
        TK.clear(swat);
        COLORS.forEach(function(c) {
          swat.appendChild(h("button", { type: "button", role: "radio", "aria-label": c, "aria-checked": String(color === c), className: "sg-sw" + (color === c ? " is-on" : ""), style: "background:" + c, onclick: function() {
            color = c;
            drawSw();
          } }));
        });
      }
      function drawRep() {
        TK.clear(rep);
        rep.hidden = !(isNew && kind === "routine");
        if (rep.hidden) return;
        rep.appendChild(h("span", { className: "small muted", text: T("Repeat on") }));
        shown().forEach(function(d) {
          if (repPicks[d[0]] === void 0) repPicks[d[0]] = d[0] === day.value;
          var cb = h("input", { type: "checkbox", checked: !!repPicks[d[0]] });
          cb.addEventListener("change", function() {
            repPicks[d[0]] = cb.checked;
          });
          rep.appendChild(h("label", { className: "ea-cp" }, [cb, " " + dname(d)]));
        });
      }
      day.addEventListener("change", function() {
        repPicks = {};
        drawRep();
      });
      drawKinds();
      drawSw();
      drawRep();
      drawCats();
      var err = h("p", { className: "field-error", role: "alert" });
      function read() {
        var s = toMin(start.value), e = toMin(end.value);
        if (!title.value.trim()) {
          err.textContent = T("Give it a title.");
          title.focus();
          return null;
        }
        if (e <= s) {
          err.textContent = T("The end must be after the start.");
          return null;
        }
        return { title: title.value.trim(), day: day.value, start: toTime(s), end: toTime(e), kind, color, cat, notes: notes.value.trim() };
      }
      var btns = [TK.btn(T("Save"), function() {
        var v = read();
        if (!v) return;
        commit(function() {
          if (isNew) {
            var days = kind === "routine" ? Object.keys(repPicks).filter(function(k) {
              return repPicks[k];
            }) : [v.day];
            if (!days.length) days = [v.day];
            var g = days.length > 1 ? TK.uid() : "";
            days.forEach(function(dk) {
              S.blocks.push(Object.assign({ id: TK.uid(), group: g }, v, { day: dk }));
            });
          } else Object.assign(b, v);
        });
        dlg.close();
      }, "btn btn-primary")];
      if (!isNew) {
        btns.push(TK.btn(T("Duplicate"), function() {
          var v = read();
          if (!v) return;
          commit(function() {
            S.blocks.push(Object.assign({ id: TK.uid(), group: "" }, v));
          });
          dlg.close();
        }, "btn btn-secondary"));
        btns.push(h("button", { type: "button", className: "btn-link btn-link-danger", text: T("Delete"), onclick: function() {
          var all = b.group ? S.blocks.filter(function(x) {
            return x.group === b.group;
          }).length : 1, wipe = all > 1 && window.confirm(T("This routine repeats on other days. Delete every repeat too?"));
          commit(function() {
            S.blocks = S.blocks.filter(function(x) {
              return wipe ? x.group !== b.group : x.id !== b.id;
            });
          });
          dlg.close();
        } }));
      }
      var dlg = dialog(isNew ? "Add a block" : "Edit block", [h("div", { className: "tkx-qa" }, [h("div", { className: "field" }, [h("label", { text: T("Title") }), title]), h("div", { className: "sg-times" }, [h("div", { className: "field" }, [h("label", { text: T("Day") }), day]), h("div", { className: "field" }, [h("label", { text: T("Start") }), start]), h("div", { className: "field" }, [h("label", { text: T("End") }), end])]), kindBar, rep, h("div", { className: "field" }, [h("label", { text: T("Category") }), catBar]), h("div", { className: "field" }, [h("label", { text: T("Color") }), swat]), notes, err, h("div", { className: "tkx-qa-btns" }, btns)])]);
      title.focus();
    }
    S_.openEditor = editor;
    if (ws.schedPrefill) {
      var pf = ws.schedPrefill;
      delete ws.schedPrefill;
      persist();
      setTimeout(function() {
        var st = 9 * 60;
        editor({ day: todayKey, start: toTime(st), end: toTime(st + (pf.dur || 30)), kind: pf.kind || "routine", cat: pf.cat || "", color: catColor(pf.cat) || COLORS[0], title: pf.title || "" }, true);
      }, 250);
    }
    function render() {
      lastLy = o.layers ? o.layers(datesMap()) : { meetings: [], trips: [], follow: [] };
      TK.clear(dayBar);
      TK.clear(gridHost);
      renderBar();
      wrap.className = "sg " + (S.theme === "dark" ? "is-dark" : "is-puente");
      var cols = phone() ? DAYS.filter(function(d) {
        return d[0] === sel;
      }) : shown();
      var Ly = lastLy;
      if (phone()) shown().forEach(function(d) {
        var n = S.blocks.filter(function(b) {
          return b.day === d[0];
        }).length;
        dayBar.appendChild(h("button", { type: "button", role: "tab", className: "ea-day" + (sel === d[0] ? " is-on" : "") + (todayKey === d[0] ? " is-today" : ""), "aria-selected": String(sel === d[0]), onclick: function() {
          sel = d[0];
          render();
        } }, [h("span", { className: "ea-dn", text: dname(d) }), h("span", { className: "ea-dc", text: n ? String(n) : "·" })]));
      });
      dayBar.style.display = phone() ? "grid" : "none";
      dayBar.style.gridTemplateColumns = "repeat(" + S.days + ", minmax(0, 1fr))";
      var hrs = S.endHour - S.startHour, g = h("div", { className: "sg-grid", style: "grid-template-columns: 44px repeat(" + cols.length + ", minmax(0, 1fr))" });
      var head = h("div", { className: "sg-corner" });
      g.appendChild(head);
      cols.forEach(function(d) {
        g.appendChild(h("div", { className: "sg-dh" + (todayKey === d[0] ? " is-today" : ""), text: dname(d, !phone()) }));
      });
      var tripsOn = S.layers.trips && Ly.trips.length, folOn = S.layers.follow && Ly.follow.length;
      if (tripsOn || folOn) {
        g.appendChild(h("div", { className: "sg-adl", text: T("All day") }));
        cols.forEach(function(d) {
          var cell = h("div", { className: "sg-ad" });
          if (tripsOn) Ly.trips.filter(function(t) {
            return t.days.indexOf(d[0]) !== -1;
          }).forEach(function(t) {
            cell.appendChild(h("a", { className: "sg-chip is-trip", href: "#ea/travel", title: t.title, "data-no-translate": "", text: "✈ " + t.title }));
          });
          if (folOn) {
            var fl = Ly.follow.filter(function(f) {
              return f.day === d[0];
            });
            if (fl.length) cell.appendChild(h("a", { className: "sg-chip is-follow", href: "#ea/follow", title: fl.map(function(f) {
              return f.what;
            }).join("; "), text: "⏰ " + fl.length + " " + T("due") }));
          }
          g.appendChild(cell);
        });
      }
      var gutter = h("div", { className: "sg-gutter", style: "height:" + hrs * PXH + "px" });
      for (var i = 0; i < hrs; i++) gutter.appendChild(h("div", { className: "sg-hr", style: "height:" + PXH + "px", text: nice(toTime((S.startHour + i) * 60), isEs()) }));
      g.appendChild(gutter);
      cols.forEach(function(d) {
        var col = h("div", { className: "sg-col", "data-day": d[0], style: "height:" + hrs * PXH + "px" });
        col.addEventListener("pointerdown", function(e) {
          if (e.target !== col || e.button && e.button !== 0) return;
          var r = col.getBoundingClientRect(), m = snap(S.startHour * 60 + (e.clientY - r.top) / PXM - 30);
          m = Math.max(S.startHour * 60, Math.min(m, S.endHour * 60 - 60));
          editor({ day: d[0], start: toTime(m), end: toTime(m + 60), kind: "task", color: COLORS[0], title: "" }, true);
        });
        var dayList = S_.dayBlocks(ws, d[0]), layerList = S.layers.meetings ? Ly.meetings.filter(function(m) {
          return m.day === d[0];
        }) : [];
        var lay = layoutDay(dayList.concat(layerList.map(function(m, i2) {
          return { id: "L" + i2, start: m.start, end: m.end };
        })));
        dayList.forEach(function(b) {
          col.appendChild(blockEl(b, col, lay[b.id]));
        });
        layerList.forEach(function(m, i2) {
          col.appendChild(layerEl(m, lay["L" + i2]));
        });
        if (todayKey === d[0]) {
          var nowM = toMin(new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(/* @__PURE__ */ new Date()));
          if (nowM >= S.startHour * 60 && nowM <= S.endHour * 60) col.appendChild(h("div", { className: "sg-now", style: "top:" + (nowM - S.startHour * 60) * PXM + "px" }));
        }
        g.appendChild(col);
      });
      gridHost.appendChild(g);
      if (!S.blocks.length) gridHost.appendChild(h("div", { className: "sg-empty" }, [h("strong", { text: T("Tap the grid to add your first block") }), h("span", { className: "small muted", text: T("Blocks start on any quarter hour. Or start from a template above.") })]));
    }
    function layerEl(m, lay) {
      var s0 = toMin(m.start) - S.startHour * 60, e0 = toMin(m.end) - S.startHour * 60;
      if (e0 <= 0 || s0 >= (S.endHour - S.startHour) * 60) return h("span");
      var top = Math.max(0, s0) * PXM, hgt = Math.max(SLOT, Math.min(e0, (S.endHour - S.startHour) * 60) - Math.max(0, s0)) * PXM, li = lay || [0, 1];
      var pos = li[1] > 1 ? "left:calc(" + li[0] * 100 / li[1] + "% + 2px);width:calc(" + 100 / li[1] + "% - 4px);right:auto;" : "";
      var el = h("div", { className: "sg-blk is-layer", style: pos + "top:" + top + "px;height:" + hgt + "px", role: m.id ? "link" : null, title: (m.title || "") + " · " + nice(m.start, isEs()) + "–" + nice(m.end, isEs()) + (m.id ? "" : " (" + T("external calendar") + ")") }, [h("span", { className: "sg-bt" }, [h("strong", { "data-no-translate": "", text: "▦ " + (m.title || T("Meeting")) }), hgt >= 34 ? h("span", { className: "sg-bs", text: nice(m.start, isEs()) + "–" + nice(m.end, isEs()) }) : null])]);
      if (m.id) el.addEventListener("click", function() {
        TK.go("#ea/meetings/" + encodeURIComponent(m.id));
      });
      return el;
    }
    function blockEl(b, col, lay) {
      var s = toMin(b.start) - S.startHour * 60, e = toMin(b.end) - S.startHour * 60, done = b.kind !== "event" && isDone(b);
      var top = Math.max(0, s) * PXM, hgt = Math.max(SLOT, Math.min(e, (S.endHour - S.startHour) * 60) - Math.max(0, s)) * PXM;
      var li = lay || [0, 1], pos = li[1] > 1 ? "left:calc(" + li[0] * 100 / li[1] + "% + 2px);width:calc(" + 100 / li[1] + "% - 4px);right:auto;" : "";
      var el = h("div", { className: "sg-blk" + (done ? " is-done" : "") + (b.kind === "event" ? " is-event" : ""), style: pos + "top:" + top + "px;height:" + hgt + "px;background:" + S_.colorOf(b), tabindex: "0", role: "button", "aria-label": b.title + " " + S_.range(b, isEs()) });
      var kids = [];
      if (b.kind !== "event") {
        var cb = h("input", { type: "checkbox", checked: done, "aria-label": T("Done") });
        cb.addEventListener("pointerdown", function(e2) {
          e2.stopPropagation();
        });
        cb.addEventListener("click", function(e2) {
          e2.stopPropagation();
        });
        cb.addEventListener("change", function() {
          setDone(b, cb.checked);
          el.classList.toggle("is-done", cb.checked);
        });
        kids.push(cb);
      }
      kids.push(h("span", { className: "sg-bt" }, [h("strong", { "data-no-translate": "", text: b.title }), hgt >= 34 ? h("span", { className: "sg-bs", text: S_.range(b, isEs()) }) : null]));
      kids.push(h("span", { className: "sg-rz", "aria-hidden": "true" }));
      kids.forEach(function(k) {
        el.appendChild(k);
      });
      el.addEventListener("pointerdown", function(e2) {
        if (e2.pointerType === "touch" || e2.button && e2.button !== 0 || e2.target.tagName === "INPUT") return;
        var resize = e2.target.classList.contains("sg-rz"), startY = e2.clientY, startX = e2.clientX, s0 = toMin(b.start), e0 = toMin(b.end), d0 = b.day, moved = false, colsEls = [].slice.call(gridHost.querySelectorAll(".sg-col"));
        try {
          el.setPointerCapture(e2.pointerId);
        } catch (x) {
        }
        el.classList.add("is-drag");
        function mv(ev) {
          var dy = ev.clientY - startY;
          if (!moved && Math.abs(dy) + Math.abs(ev.clientX - startX) < 5) return;
          moved = true;
          var dm = snap(dy / PXM);
          if (resize) {
            var ne = Math.max(s0 + SLOT, Math.min(e0 + dm, S.endHour * 60));
            el.style.height = (ne - s0) * PXM + "px";
            el._e = ne;
          } else {
            var ns = Math.max(S.startHour * 60, Math.min(s0 + dm, S.endHour * 60 - (e0 - s0)));
            el.style.top = (ns - S.startHour * 60) * PXM + "px";
            el._s = ns;
            var tgt = colsEls.filter(function(c) {
              var r = c.getBoundingClientRect();
              return ev.clientX >= r.left && ev.clientX <= r.right;
            })[0];
            if (tgt && tgt.getAttribute("data-day") !== el._d) {
              el._d = tgt.getAttribute("data-day");
              tgt.appendChild(el);
            }
          }
        }
        function up() {
          el.removeEventListener("pointermove", mv);
          el.removeEventListener("pointerup", up);
          el.classList.remove("is-drag");
          if (!moved) {
            editor(b, false);
            return;
          }
          commit(function() {
            if (resize) b.end = toTime(el._e || e0);
            else {
              var ns = el._s != null ? el._s : s0;
              b.start = toTime(ns);
              b.end = toTime(ns + (e0 - s0));
              if (el._d) b.day = el._d;
            }
          });
        }
        el.addEventListener("pointermove", mv);
        el.addEventListener("pointerup", up);
      });
      el.addEventListener("click", function(e2) {
        if (e2.detail === 0 || e2.pointerType === "touch") editor(b, false);
      });
      el.addEventListener("keydown", function(e2) {
        if (e2.key === "Enter") editor(b, false);
      });
      el.addEventListener("touchend", function(e2) {
        if (e2.target.tagName === "INPUT") return;
        e2.preventDefault();
        editor(b, false);
      });
      return el;
    }
    var ICON = { task: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>', event: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>', routine: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>', settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>', export: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>', undo: '<path d="M3 7v6h6"/><path d="M3 13a9 9 0 1 0 3-7"/>' };
    function icon(k) {
      var sp = document.createElement("span");
      sp.className = "sg-ic";
      sp.setAttribute("aria-hidden", "true");
      sp.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + "</svg>";
      return sp;
    }
    function act(k, label, fn, cls) {
      return h("button", { type: "button", className: "sg-act " + (cls || ""), onclick: fn }, [icon(k), h("span", { text: T(label) })]);
    }
    function newBlock(kind) {
      var m = 9 * 60;
      editor({ day: sel, start: toTime(m), end: toTime(m + 60), kind, cat: "", color: COLORS[0], title: "" }, true);
    }
    function settingsDialog() {
      var tpl = h("select", { "aria-label": T("Start from a template") }, [h("option", { value: "", text: T("Choose a template…") })].concat(Object.keys(o.templates).map(function(k) {
        return h("option", { value: k, text: o.templates[k].name[isEs() ? 1 : 0] });
      })));
      tpl.addEventListener("change", function() {
        var k = tpl.value;
        if (!k) return;
        if (S.blocks.length && !window.confirm(T("Replace this client's schedule with the template?"))) {
          tpl.value = "";
          return;
        }
        commit(function() {
          S.blocks = [];
          var days = o.templates[k].days;
          DAYS.forEach(function(d) {
            (days[d[0]] || []).forEach(function(x) {
              var st = toMin(x[0]);
              S.blocks.push({ id: TK.uid(), group: "", day: d[0], start: toTime(st), end: toTime(st + (x[3] || 45)), title: x[isEs() ? 2 : 1], kind: "routine", cat: catOf(x[1]), color: catColor(catOf(x[1])) || COLORS[0], notes: "" });
            });
          });
          if (S.days === 5 && S.blocks.some(function(b) {
            return b.day === "sat" || b.day === "sun";
          })) S.days = 7;
        });
        dlg.close();
        TK.toast(T("Schedule created. Move, resize or change anything."), "ok");
      });
      function hourSel(val, from, to, set, label) {
        var sel_ = h("select", { "aria-label": label });
        for (var i = from; i <= to; i++) sel_.appendChild(h("option", { value: String(i), text: nice(toTime(i * 60), isEs()), selected: i === val ? "" : null }));
        sel_.addEventListener("change", function() {
          set(+sel_.value);
          persist();
          render();
        });
        return sel_;
      }
      var layerBox = h("div", { className: "sg-set-layers" }, [["meetings", "Meetings", lastLy.meetings.length], ["trips", "Trips", lastLy.trips.length], ["follow", "Follow-ups due", lastLy.follow.length]].map(function(x) {
        var cb = h("input", { type: "checkbox", checked: !!S.layers[x[0]] });
        cb.addEventListener("change", function() {
          S.layers[x[0]] = cb.checked;
          persist();
          render();
        });
        return h("label", { className: "ea-cp" }, [cb, " " + T(x[1]) + " (" + x[2] + ")"]);
      }));
      var themeBar = h("div", { className: "sg-kinds", role: "radiogroup" }, [["puente", "Puente VA"], ["dark", "Dark"]].map(function(t) {
        return h("button", { type: "button", role: "radio", className: S.theme === t[0] ? "is-on" : "", "aria-checked": String(S.theme === t[0]), text: T(t[1]), onclick: function() {
          S.theme = t[0];
          persist();
          render();
          [].forEach.call(themeBar.children, function(n, i) {
            n.classList.toggle("is-on", ["puente", "dark"][i] === S.theme);
          });
        } });
      }));
      var dlg = dialog("Schedule settings", [h("div", { className: "tkx-qa" }, [h("div", { className: "field" }, [h("label", { text: T("Start from a template") }), tpl]), h("div", { className: "field" }, [h("label", { text: T("Hours shown") }), h("div", { className: "sg-hours" }, [hourSel(S.startHour, 0, S.endHour - 1, function(v) {
        S.startHour = v;
      }, T("First hour")), h("span", { text: "–" }), hourSel(S.endHour, S.startHour + 1, 24, function(v) {
        S.endHour = v;
      }, T("Last hour"))])]), h("div", { className: "field" }, [h("label", { text: T("Show on the grid") }), layerBox]), h("div", { className: "field" }, [h("label", { text: T("Theme") }), themeBar]), h("div", { className: "tkx-qa-btns" }, [TK.btn(T("Done"), function() {
        dlg.close();
      }, "btn btn-primary"), TK.btn(T("Clear all"), function() {
        if (!S.blocks.length || !window.confirm(T("Remove every block from this schedule?"))) return;
        commit(function() {
          S.blocks = [];
        });
        dlg.close();
      }, "btn-link btn-link-danger")])])]);
    }
    function exportDialog() {
      function row(label, hint, fn) {
        return h("button", { type: "button", className: "sg-exrow", onclick: function() {
          dlg.close();
          fn();
        } }, [h("strong", { text: T(label) }), h("span", { className: "small muted", text: T(hint) })]);
      }
      var dlg = dialog("Export", [h("div", { className: "sg-exlist" }, [row("Print", "A clean black-on-white week", function() {
        TK.printNow();
      }), row("Download as image (PNG)", "Save the week as a picture", exportPng), row("Calendar file (.ics)", "Google Calendar, Outlook, Apple Calendar and Morgen", exportIcs), row("Copy as text", "Paste it into an email or chat", function() {
        TK.copyText(o.text());
      })])]);
    }
    function renderBar() {
      TK.clear(toolbar);
      toolbar.appendChild(h("nav", { className: "sg-actions", "aria-label": T("Schedule actions") }, [act("task", "Tasks", function() {
        newBlock("task");
      }), act("event", "Events", function() {
        newBlock("event");
      }), act("routine", "Routines", function() {
        newBlock("routine");
      }), h("button", { type: "button", className: "sg-act sg-act-days", onclick: function() {
        S.days = S.days === 5 ? 7 : 5;
        if (!shown().some(function(d) {
          return d[0] === sel;
        })) sel = "mon";
        persist();
        render();
      } }, [h("span", { className: "sg-ic sg-num", text: String(S.days) }), h("span", { text: T("days") })]), act("settings", "Settings", settingsDialog), act("export", "Export", exportDialog, "is-primary"), act("undo", "Undo", undo)]));
    }
    function exportPng() {
      var cols = shown(), W = 1400, gut = 70, headH = 54, colW = (W - gut) / cols.length, hrs = S.endHour - S.startHour, px = 64, H = headH + hrs * px + 20;
      var c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      var x = c.getContext("2d");
      x.fillStyle = "#fff";
      x.fillRect(0, 0, W, H);
      x.font = "bold 22px Arial";
      x.fillStyle = "#111";
      x.fillText((o.name ? o.name + " · " : "") + T("Weekly schedule"), 12, 30);
      x.font = "bold 14px Arial";
      cols.forEach(function(d, i2) {
        x.fillStyle = todayKey === d[0] ? "#b4573a" : "#333";
        x.textAlign = "center";
        x.fillText(dname(d, true), gut + colW * i2 + colW / 2, headH - 8);
      });
      x.textAlign = "left";
      x.strokeStyle = "#e1e4e2";
      x.font = "12px Arial";
      x.fillStyle = "#666";
      for (var i = 0; i <= hrs; i++) {
        var y = headH + i * px;
        x.beginPath();
        x.moveTo(gut - 6, y);
        x.lineTo(W, y);
        x.stroke();
        if (i < hrs) x.fillText(nice(toTime((S.startHour + i) * 60), isEs()), 6, y + 14);
      }
      cols.forEach(function(d, ci) {
        S_.dayBlocks(ws, d[0]).forEach(function(b) {
          var bx = gut + colW * ci + 3, by = headH + (toMin(b.start) - S.startHour * 60) * px / 60, bh = Math.max(16, (toMin(b.end) - toMin(b.start)) * px / 60 - 2);
          x.fillStyle = S_.colorOf(b);
          x.beginPath();
          if (x.roundRect) x.roundRect(bx, by, colW - 6, bh, 6);
          else x.rect(bx, by, colW - 6, bh);
          x.fill();
          x.fillStyle = "#fff";
          x.font = "bold 13px Arial";
          x.fillText(String(b.title).slice(0, Math.floor((colW - 14) / 7)), bx + 6, by + 16);
          if (bh > 32) {
            x.font = "11px Arial";
            x.fillText(S_.range(b, isEs()), bx + 6, by + 30);
          }
        });
      });
      c.toBlob(function(blob) {
        if (blob) download((o.name || "schedule") + "-week.png", blob);
      });
    }
    function exportIcs() {
      var thisMon = addDays(TK.tz.isoIn(Date.now(), zone), -dayIndex(todayKey));
      var optNext = h("input", { type: "checkbox" }), optRep = h("input", { type: "checkbox", checked: true }), optAl = h("input", { type: "checkbox", checked: true });
      var dlg = dialog("Calendar file (.ics)", [h("div", { className: "tkx-qa" }, [h("p", { className: "small muted", text: T("Works with Google Calendar, Outlook, Apple Calendar and Morgen. Times are in the executive's time zone.") }), h("label", { className: "tkx-qa-paid" }, [optNext, h("span", {}, [h("strong", { text: T("Start next week") }), h("span", { className: "small muted", text: " " + T("(otherwise this week)") })])]), h("label", { className: "tkx-qa-paid" }, [optRep, h("span", {}, [h("strong", { text: T("Repeat routines every week") })])]), h("label", { className: "tkx-qa-paid" }, [optAl, h("span", {}, [h("strong", { text: T("Reminder 10 minutes before") })])]), h("div", { className: "tkx-qa-btns" }, [TK.btn(T("Download"), function() {
        var mon = optNext.checked ? addDays(thisMon, 7) : thisMon, L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Puente VA//Schedule//EN", "CALSCALE:GREGORIAN"];
        function dt(iso, t) {
          return iso.replace(/-/g, "") + "T" + t.replace(":", "") + "00";
        }
        function esc(s) {
          return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, ";").replace(/,/g, "\\,").replace(/\n/g, "\\n");
        }
        S.blocks.forEach(function(b) {
          var date = addDays(mon, dayIndex(b.day));
          L.push("BEGIN:VEVENT", "UID:" + b.id + "@puenteva.com", "DTSTAMP:" + (/* @__PURE__ */ new Date()).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z", "DTSTART;TZID=" + zone + ":" + dt(date, b.start), "DTEND;TZID=" + zone + ":" + dt(date, b.end), "SUMMARY:" + esc(b.title));
          if (b.notes) L.push("DESCRIPTION:" + esc(b.notes));
          if (b.kind === "routine" && optRep.checked) L.push("RRULE:FREQ=WEEKLY");
          if (optAl.checked) L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(b.title), "TRIGGER:-PT10M", "END:VALARM");
          L.push("END:VEVENT");
        });
        L.push("END:VCALENDAR");
        download((o.name || "schedule") + "-week.ics", new Blob([L.join("\r\n")], { type: "text/calendar" }));
        dlg.close();
      }, "btn btn-primary")])])]);
    }
    wrap.appendChild(h("header", { className: "sg-head" }, [h("span", { className: "brand-mark sg-mark", "aria-hidden": "true" }), h("h2", { text: T("Weekly schedule") + (o.name ? " · " + o.name : "") }), h("p", { className: "small muted", text: T("Build the week on a time grid. Tap the grid to add a block, tap a block to edit it.") + " (" + o.zoneLabel + ")" })]));
    wrap.appendChild(dayBar);
    wrap.appendChild(gridHost);
    wrap.appendChild(toolbar);
    body.appendChild(wrap);
    window.addEventListener("resize", function r() {
      if (!wrap.isConnected) {
        window.removeEventListener("resize", r);
        return;
      }
      render();
    });
    render();
  };
})();
