(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var BURDEN = 30;
  var TRADES = [["laborer", "General laborer", 22], ["carpenter", "Carpenter", 30], ["concrete", "Concrete finisher", 28], ["mason", "Mason", 30], ["ironworker", "Ironworker / rebar", 31], ["welder", "Welder", 27], ["roofer", "Roofer", 27], ["insul", "Insulation installer", 24], ["drywall", "Drywall hanger / finisher", 28], ["painter", "Painter", 25], ["tile", "Tile setter", 27], ["glazier", "Glazier", 28], ["electrician", "Electrician", 33], ["plumber", "Plumber", 33], ["hvac", "HVAC technician", 30], ["sheetmetal", "Sheet metal worker", 32], ["operator", "Equipment operator", 31]];
  var STAFF = [["superintendent", "Superintendent", 46], ["foreman", "Foreman", 36], ["engineer", "Project engineer", 42], ["safety", "Safety officer", 36], ["pm", "Project manager", 52], ["qc", "Quality control inspector", 34]];
  TK.manpowerLib = { trades: TRADES, staff: STAFF, burden: BURDEN };
  function rateOf(wage) {
    return Math.round(wage * (1 + BURDEN / 100) * 100) / 100;
  }
  var money = function(n) {
    return TK.money(n);
  };
  function weeksOf(d, c, trades, hpd) {
    try {
      var s = d.schedule;
      if (s && s.acts && s.acts.length && TK.scheduleTest) {
        var cp = TK.scheduleTest.cpm(s.acts);
        if (cp.end > 0) return Math.max(1, Math.ceil(cp.end / (s.sat ? 6 : 5)));
      }
    } catch (e) {
    }
    var days = trades.reduce(function(a, t) {
      return a + t.days;
    }, 0);
    return Math.max(2, Math.ceil(days * 0.6 / 5));
  }
  function suggest(direct, weeks, peak) {
    var out = [], add = function(key, qty, hpw) {
      var r = STAFF.filter(function(x) {
        return x[0] === key;
      })[0];
      out.push({ id: TK.uid(), role: T(r[1]), key, qty, weeks, hpw, rate: rateOf(r[2]), auto: true });
    };
    if (direct >= 15e4) add("superintendent", 1, 40);
    else add("foreman", 1, direct >= 5e4 ? 20 : 8);
    if (direct >= 25e4 || peak >= 10) add("safety", 1, direct >= 1e6 || peak >= 25 ? 40 : 16);
    else add("safety", 1, direct >= 5e4 ? 4 : 2);
    if (direct >= 5e5) add("engineer", 1, 40);
    if (direct >= 25e4) add("pm", 1, direct >= 2e6 ? 40 : 10);
    return out;
  }
  TK.manpowerTab = function(body, d, on, rerender, o) {
    var c = o.compute(d), hpd = TK.num(d.schedule && d.schedule.hpd) || 8;
    d.trades = d.trades || [];
    var used = {};
    d.assemblies.forEach(function(a) {
      (a.labor || []).forEach(function(x) {
        used[x.trade] = (used[x.trade] || 0) + 1;
      });
    });
    var rows = d.trades.map(function(tr) {
      var hrs = (c.byTrade[tr.id] || {}).hours || 0;
      var base = (c.byTrade[tr.id] || {}).base !== void 0 ? c.byTrade[tr.id].base : hrs;
      var daysSet = TK.num(tr.daysSet) > 0 ? Math.round(TK.num(tr.daysSet)) : 0;
      var sugg = hrs > 0 ? daysSet ? Math.min(60, Math.max(1, Math.ceil(hrs / (daysSet * hpd)))) : Math.min(12, Math.max(1, Math.ceil(hrs / (hpd * 10)))) : 0;
      var crew = TK.num(tr.crew) > 0 ? TK.num(tr.crew) : sugg;
      var auto = crew > 0 ? Math.ceil(hrs / (crew * hpd)) : 0;
      return { tr, hrs, base, sugg, crew, daysSet, daysAuto: auto, days: daysSet || auto, rate: o.tradeRate(tr), cost: hrs * o.tradeRate(tr) };
    });
    var active = rows.filter(function(r) {
      return r.hrs > 0;
    }), peak = active.reduce(function(a, r) {
      return a + r.crew;
    }, 0);
    var weeks = weeksOf(d, c, active, hpd);
    var craftCost = rows.reduce(function(a, r) {
      return a + r.cost;
    }, 0), craftHrs = rows.reduce(function(a, r) {
      return a + r.hrs;
    }, 0);
    var baseDirect = c.direct - c.staffCost;
    if (!Array.isArray(d.staff)) {
      d.staff = suggest(baseDirect, weeks, peak);
      on();
      c = o.compute(d);
    }
    if (TK.dbLaborTools) body.appendChild(TK.dbLaborTools(d, on, rerender));
    body.appendChild(h("div", { className: "tk-stats" }, [TK.stat("Craft labor", money(craftCost), TK.fixed(craftHrs, 0) + " " + T("hours from the BOQ")), TK.stat("Site staff", money(c.staffCost), TK.fixed(c.staffHours, 0) + " " + T("hours on the job")), TK.stat("Peak crew", String(peak), T("workers if every trade works at once")), TK.stat("Job length", weeks + " " + T("weeks"), d.schedule && d.schedule.acts && d.schedule.acts.length ? T("from the master schedule") : T("estimated from the crews"))]));
    var tb = h("tbody");
    function hoursIn(r) {
      var tr = r.tr, el = TK.cell(r.hrs ? Math.round(r.hrs * 100) / 100 : "", function(v) {
        if (String(el.value).trim() === "") {
          delete tr.adjHours;
        } else {
          var n = TK.num(v);
          tr.adjHours = Math.abs(n - r.base) < 5e-3 ? 0 : n - r.base;
        }
        on();
      }, { type: "number", label: "Hours", placeholder: "0" });
      el.addEventListener("change", rerender);
      el.title = T("Total hours for this trade. From the BOQ:") + " " + TK.fixed(r.base, 1) + ". " + T("Type over it to change; clear it to go back.");
      return el;
    }
    function daysIn(r) {
      var tr = r.tr, el = TK.cell(r.days || "", function(v) {
        var n = Math.round(TK.num(v));
        if (String(el.value).trim() === "" || n <= 0 || n === r.daysAuto) delete tr.daysSet;
        else tr.daysSet = n;
        on();
      }, { type: "number", label: "Work days", placeholder: "—" });
      el.addEventListener("change", rerender);
      el.title = T("Work days on site. Type over it to change; clear it to go back to hours ÷ (crew × hours a day).");
      return el;
    }
    rows.forEach(function(r) {
      var tr = r.tr;
      function f(key, opts) {
        var el = TK.cell(tr[key], function(v) {
          tr[key] = v;
          on();
        }, opts);
        if (opts && opts.redraw) el.addEventListener("change", rerender);
        return el;
      }
      var crewIn = TK.cell(TK.num(tr.crew) > 0 ? tr.crew : "", function(v) {
        tr.crew = TK.num(v) > 0 ? Math.round(TK.num(v)) : null;
        on();
      }, { type: "number", label: "Crew", placeholder: r.sugg ? String(r.sugg) : "—" });
      crewIn.addEventListener("change", rerender);
      var lib = TRADES.filter(function(x) {
        return x[0] === tr.id;
      })[0];
      var cName = f("name", { label: "Trade" }), cHrs = hoursIn(r), cCrew = crewIn, cDays = daysIn(r), cWage = f("wage", { type: "number", label: "Wage ($/hr)", redraw: true }), cBurden = f("burden", { type: "number", label: "Burden %", redraw: true });
      var cRm = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), title: used[tr.id] ? T("Used by an assembly") : T("Remove"), text: "×", onclick: function() {
        if (used[tr.id]) {
          TK.toast(T("This trade is used in an assembly. Change those assemblies first."), "error");
          return;
        }
        d.trades.splice(d.trades.indexOf(tr), 1);
        on();
        rerender();
      } });
      var trow = h("tr", { className: r.hrs ? "" : "mp-idle" }, [h("td", {}, [cName]), h("td", { className: "tk-r" }, [cHrs, TK.num(tr.adjHours) ? h("div", { className: "small muted", text: T("BOQ:") + " " + TK.fixed(r.base, 1) + " · " + T("edited") }) : null]), h("td", { className: "tk-r" }, [cCrew, r.sugg ? h("div", { className: "small muted", text: T("suggested") + " " + r.sugg }) : null]), h("td", { className: "tk-r" }, [cDays, r.daysSet ? h("div", { className: "small muted", text: T("auto") + " " + r.daysAuto + " · " + T("edited") }) : null]), h("td", { className: "tk-r" }, [cWage, lib ? h("div", { className: "small muted", text: T("US avg.") + " $" + lib[2] }) : null]), h("td", { className: "tk-r" }, [cBurden]), h("td", { className: "tk-r tk-strong", text: money(r.rate) }), h("td", { className: "tk-r tk-strong", text: r.cost ? money(r.cost) : "—" }), h("td", {}, [cRm])]);
      TK.phoneRow(trow, { title: tr.name, total: r.cost ? money(r.cost) : "—", totalLabel: T("Labor cost"), totalSub: money(r.rate) + "/" + T("hr"), rerender, remove: cRm, chips: [[T("Hours"), r.hrs ? TK.fixed(r.hrs, 1) : ""], [T("Crew"), r.crew ? String(r.crew) : ""], [T("Days"), r.days ? String(r.days) : ""], [T("Rate"), money(r.rate) + "/" + T("hr")]], note: r.sugg && !TK.num(tr.crew) ? T("suggested") + " " + T("crew") + " " + r.sugg : "", fields: [{ el: cName, label: T("Trade"), wide: true }, { el: cHrs, label: T("Hours") }, { el: cCrew, label: T("Crew") }, { el: cDays, label: T("Work days") }, { el: cWage, label: T("Wage ($/hr)") }, { el: cBurden, label: T("Burden %") }, { ro: money(r.rate), label: T("Rate $/hr") }], help: lib ? T("US avg.") + " $" + lib[2] + "/" + T("hr") : "" });
      tb.appendChild(trow);
    });
    var addTrade = h("select", { className: "mp-add", "aria-label": T("Add a trade") }, [h("option", { value: "", text: "+ " + T("Add a trade…") })].concat(TRADES.filter(function(x) {
      return !d.trades.some(function(t) {
        return t.id === x[0];
      });
    }).map(function(x) {
      return h("option", { value: x[0], text: T(x[1]) + " · $" + x[2] + "/hr" });
    })).concat([h("option", { value: "custom", text: T("Other (type its name)") })]));
    addTrade.addEventListener("change", function() {
      var v = addTrade.value;
      if (!v) return;
      var x = TRADES.filter(function(t) {
        return t[0] === v;
      })[0];
      d.trades.push(x ? { id: x[0], name: T(x[1]), wage: x[2], burden: BURDEN } : { id: TK.uid().slice(0, 8), name: T("New trade"), wage: 25, burden: BURDEN });
      on();
      rerender();
    });
    var resetRates = TK.btn(T("Use US average rates"), function() {
      if (!window.confirm(T("Set every listed trade to the US average wage and 30% burden? Your own rates are replaced."))) return;
      d.trades.forEach(function(tr) {
        var x = TRADES.filter(function(t) {
          return t[0] === tr.id;
        })[0];
        if (x) {
          tr.wage = x[2];
          tr.burden = BURDEN;
        }
      });
      on();
      rerender();
    });
    body.appendChild(TK.barCard("Crews by trade", [addTrade, resetRates], [TK.about("Hours come from the BOQ: each assembly says how many hours of which trade it needs. You can type over Hours or Work days if the job needs something different; clear the box to go back to the BOQ figure. Rate = wage + burden (payroll taxes, insurance, benefits); the wages start at US averages, so set your own. Crew is how many of that trade work together: it sets the work days (and the site staff suggestion). The labor cost is always hours × rate, so a bigger crew finishes sooner but doesn't cost more."), h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table mp-table tk-boq" }, [h("thead", {}, [h("tr", {}, ["Trade", "Hours", "Crew", "Work days", "Wage $/hr", "Burden %", "Rate $/hr", "Labor cost", ""].map(function(x, i) {
      return h("th", { className: i && i < 8 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), tb, h("tfoot", {}, [h("tr", {}, [h("td", { text: T("Total") }), h("td", { className: "tk-r tk-strong", text: TK.fixed(craftHrs, 0) }), h("td", { className: "tk-r", text: peak ? String(peak) : "" }), h("td"), h("td"), h("td"), h("td"), h("td", { className: "tk-r tk-strong", text: money(craftCost) }), h("td")])])])])]));
    var sb = h("tbody");
    d.staff.forEach(function(st) {
      function f(key, opts) {
        var el = TK.cell(st[key], function(v) {
          st[key] = v;
          st.auto = false;
          on();
        }, opts);
        if (opts && opts.redraw) el.addEventListener("change", rerender);
        return el;
      }
      var cost = TK.num(st.qty) * TK.num(st.weeks) * TK.num(st.hpw) * TK.num(st.rate);
      var sRole = f("role", { label: "Role" }), sQty = f("qty", { type: "number", label: "People", redraw: true }), sWeeks = f("weeks", { type: "number", label: "Weeks", redraw: true }), sHpw = f("hpw", { type: "number", label: "Hours a week", redraw: true }), sRate = f("rate", { type: "number", label: "Rate $/hr", redraw: true });
      var sRm = h("button", { type: "button", className: "tk-x", "aria-label": T("Remove"), text: "×", onclick: function() {
        d.staff.splice(d.staff.indexOf(st), 1);
        on();
        rerender();
      } });
      var srow = h("tr", {}, [h("td", {}, [sRole, st.auto ? h("span", { className: "tk-tag", text: T("suggested") }) : null]), h("td", { className: "tk-r" }, [sQty]), h("td", { className: "tk-r" }, [sWeeks]), h("td", { className: "tk-r" }, [sHpw]), h("td", { className: "tk-r" }, [sRate]), h("td", { className: "tk-r tk-strong", text: money(cost) }), h("td", {}, [sRm])]);
      TK.phoneRow(srow, { title: st.role, total: money(cost), totalLabel: T("Cost"), rerender, remove: sRm, chips: [[T("People"), TK.num(st.qty) ? String(TK.num(st.qty)) : ""], [T("Weeks"), TK.num(st.weeks) ? String(TK.num(st.weeks)) : ""], [T("Hours a week"), TK.num(st.hpw) ? String(TK.num(st.hpw)) : ""], [T("Rate"), TK.num(st.rate) ? money(TK.num(st.rate)) + "/" + T("hr") : ""]], note: st.auto ? T("suggested") : "", fields: [{ el: sRole, label: T("Role"), wide: true }, { el: sQty, label: T("People") }, { el: sWeeks, label: T("Weeks") }, { el: sHpw, label: T("Hours a week") }, { el: sRate, label: T("Rate $/hr") }, { ro: money(cost), label: T("Cost"), span: 2 }] });
      sb.appendChild(srow);
    });
    if (!d.staff.length) sb.appendChild(h("tr", {}, [h("td", { colspan: "7", className: "tk-empty", text: T("No site staff. Press Suggest, or add a role.") })]));
    var addStaff = h("select", { className: "mp-add", "aria-label": T("Add a role") }, [h("option", { value: "", text: "+ " + T("Add a role…") })].concat(STAFF.map(function(x) {
      return h("option", { value: x[0], text: T(x[1]) + " · $" + rateOf(x[2]) + "/hr" });
    })).concat([h("option", { value: "custom", text: T("Other (type its name)") })]));
    addStaff.addEventListener("change", function() {
      var v = addStaff.value;
      if (!v) return;
      var x = STAFF.filter(function(t) {
        return t[0] === v;
      })[0];
      d.staff.push({ id: TK.uid(), role: x ? T(x[1]) : T("New role"), key: x ? x[0] : "", qty: 1, weeks, hpw: 40, rate: x ? rateOf(x[2]) : 40, auto: false });
      on();
      rerender();
    });
    var again = TK.btn("↻ " + T("Suggest again"), function() {
      var mine = d.staff.filter(function(s) {
        return !s.auto;
      });
      d.staff = mine.concat(suggest(baseDirect, weeks, peak).filter(function(s) {
        return !mine.some(function(m) {
          return m.key && m.key === s.key;
        });
      }));
      on();
      rerender();
    });
    var gcSuper = (d.costing && d.costing.sections || []).some(function(sec) {
      return (sec.items || []).some(function(it) {
        return /supervis|superintend|foreman/i.test(it.desc || "") && TK.num(it.qty) * TK.num(it.cost) > 0;
      });
    });
    body.appendChild(TK.barCard("Site staff", [h("strong", { className: "tk-bar-total", text: T("Added to the price:") + " " + money(c.staffCost) }), addStaff, again], [TK.about("People paid by time on the job, not by quantities. Suggested from the job's size and length (" + weeks + " " + T("weeks") + `): a superintendent or a working foreman's supervision time, a safety officer (full-time on big jobs, a weekly visit on small ones), and a project engineer and project manager on larger jobs. Cost = people × weeks × hours a week × rate (wage + burden), and it's added to the proposal price. Edit anything; "Suggest again" refreshes only the suggested rows.`), gcSuper ? h("p", { className: "tk-ro-banner", text: T("Supervision is also priced in Costing → General conditions. Keep it in one place so it isn't counted twice.") }) : null, h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table mp-table tk-boq" }, [h("thead", {}, [h("tr", {}, ["Role", "People", "Weeks", "Hours a week", "Rate $/hr", "Cost", ""].map(function(x, i) {
      return h("th", { className: i && i < 6 ? "tk-r" : "", text: x ? T(x) : "" });
    }))]), sb, h("tfoot", {}, [h("tr", {}, [h("td", { colspan: "5", text: T("Site staff total") }), h("td", { className: "tk-r tk-strong", text: money(c.staffCost) }), h("td")])])])])]));
  };
})();
