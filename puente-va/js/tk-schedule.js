(function() {
  "use strict";
  var TK = window.TK, h = TK.h, T = TK.T;
  var DAY = 864e5;
  var AFTER = { "General": [], "Site work": ["General"], "Concrete": ["Site work", "General"], "Framing": ["Concrete"], "Roofing": ["Framing"], "Doors & windows": ["Framing"], "Exterior": ["Roofing", "Doors & windows"], "Plumbing": ["Framing"], "Electrical": ["Framing"], "HVAC": ["Framing"], "Insulation": ["Plumbing", "Electrical", "HVAC", "Roofing", "Doors & windows"], "Drywall": ["Insulation"], "Painting": ["Drywall"], "Cabinets": ["Painting"], "Flooring": ["Painting"], "Plumbing finish": ["Cabinets", "Flooring"], "Electrical finish": ["Painting"], "HVAC finish": ["Painting"], "Cleanup": ["Plumbing finish", "Electrical finish", "HVAC finish", "Flooring", "Cabinets", "Exterior"] };
  var ORDER = ["General", "Site work", "Concrete", "Framing", "Roofing", "Doors & windows", "Plumbing", "Electrical", "HVAC", "Exterior", "Insulation", "Drywall", "Painting", "Cabinets", "Flooring", "Plumbing finish", "Electrical finish", "HVAC finish", "Cleanup"];
  var NAMES = { "General": "Permits, mobilization & general conditions", "Site work": "Site work & excavation", "Concrete": "Foundations & concrete", "Framing": "Framing & sheathing", "Roofing": "Roofing (dry-in)", "Doors & windows": "Doors & windows (dry-in)", "Exterior": "Exterior cladding", "Plumbing": "Plumbing rough-in", "Electrical": "Electrical rough-in", "HVAC": "HVAC rough-in", "Insulation": "Insulation", "Drywall": "Drywall: hang, tape & finish", "Painting": "Painting", "Cabinets": "Cabinets & millwork", "Flooring": "Flooring", "Plumbing finish": "Plumbing fixtures & finish", "Electrical finish": "Electrical devices & finish", "HVAC finish": "HVAC equipment start-up", "Cleanup": "Final cleaning & punch list" };
  var CREW = { "Concrete": 4, "Framing": 3, "Drywall": 3, "Roofing": 3, "Site work": 2 };
  var WEATHER = { "Site work": 1, "Concrete": 1, "Framing": 1, "Roofing": 1, "Exterior": 1 };
  var SUPPLY = { "Doors & windows": 1, "Cabinets": 1, "HVAC": 1, "Roofing": 1, "Concrete": 1 };
  var MIN_DUR = { "General": 5, "Site work": 2, "Concrete": 5, "Framing": 4, "Roofing": 2, "Doors & windows": 1, "Exterior": 3, "Plumbing": 3, "Electrical": 2, "HVAC": 3, "Insulation": 1, "Drywall": 4, "Painting": 3, "Cabinets": 2, "Flooring": 2, "Plumbing finish": 2, "Electrical finish": 1, "HVAC finish": 1, "Cleanup": 1 };
  var OVERLAP = { "Roofing": 0.5, "Exterior": 0.5, "Insulation": 0.3, "Drywall": 0.3, "Painting": 0.5, "Cabinets": 0.3, "Flooring": 0.3 };
  var SUB_PER_DAY = 1500;
  function workdaysOf(s) {
    return s.sat ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
  }
  function isWork(date, s) {
    return workdaysOf(s).indexOf(date.getUTCDay()) !== -1;
  }
  function firstWork(iso2, s) {
    var d = /* @__PURE__ */ new Date(iso2 + "T00:00:00Z");
    while (!isWork(d, s)) d = new Date(d.getTime() + DAY);
    return d;
  }
  function dayDate(n, s) {
    var d = firstWork(s.start, s), k = 0;
    while (k < n) {
      d = new Date(d.getTime() + DAY);
      if (isWork(d, s)) k++;
    }
    return d;
  }
  function iso(d) {
    return d.toISOString().slice(0, 10);
  }
  function fmt(d) {
    var loc = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
    return d.toLocaleDateString(loc, { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
  }
  function short(d) {
    var loc = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
    return d.toLocaleDateString(loc, { timeZone: "UTC", month: "short", day: "numeric" });
  }
  function workdaysBetween(fromIso, toIso, s) {
    var a = firstWork(fromIso, s), b = /* @__PURE__ */ new Date(toIso + "T00:00:00Z"), n = 0;
    if (b < a) return -1;
    for (var d = a; d <= b; d = new Date(d.getTime() + DAY)) if (isWork(d, s)) n++;
    return n;
  }
  function workdayShift(fromIso, toIso, s) {
    if (fromIso === toIso) return 0;
    var a = /* @__PURE__ */ new Date(fromIso + "T00:00:00Z"), b = /* @__PURE__ */ new Date(toIso + "T00:00:00Z"), sign = b > a ? 1 : -1, n = 0;
    if (sign < 0) {
      var t = a;
      a = b;
      b = t;
    }
    for (var d = new Date(a.getTime() + DAY); d <= b; d = new Date(d.getTime() + DAY)) if (isWork(d, s)) n++;
    return sign * n;
  }
  TK.scheduleShift = workdayShift;
  function build(d) {
    var c = TK.estimateCompute(d), asm = {};
    d.assemblies.forEach(function(a) {
      asm[a.id] = a;
    });
    var g = {};
    d.boq.forEach(function(l) {
      var line = c.lines[l.id] || {};
      var cat = l.type === "sub" ? l.cat || "General" : asm[l.asm] && asm[l.asm].cat || l.cat || "General";
      var x = g[cat] || (g[cat] = { hours: 0, sub: 0, items: [] });
      if (l.type === "sub") x.sub += line.total || 0;
      else x.hours += line.hours || 0;
      x.items.push(l.type === "sub" ? l.desc || "" : asm[l.asm] ? asm[l.asm].name : "");
    });
    (d.costing && d.costing.sections || []).forEach(function(sec) {
      if (sec.gc) return;
      (sec.items || []).forEach(function(it) {
        var cat = sec.cat || "General", x = g[cat] || (g[cat] = { hours: 0, sub: 0, items: [] }), ext = TK.num(it.qty) * TK.num(it.cost);
        if (it.type === "labor" && /^H/i.test(it.unit || "")) x.hours += TK.num(it.qty);
        else if (it.type === "sub") x.sub += ext;
        else return;
        x.items.push(it.desc || "");
      });
    });
    var hpd = TK.num(d.schedule.hpd) || 8;
    var acts = [], byCat = {};
    function add(cat, hours, sub, items) {
      var crew = CREW[cat.replace(/ finish$/, "")] || 2;
      var days = Math.max(MIN_DUR[cat] || 1, Math.ceil(hours / (crew * hpd) + (sub ? sub / SUB_PER_DAY : 0) - 1e-9));
      if (cat === "General") days = Math.max(days, 5);
      var a = { id: TK.uid(), code: "", name: T(NAMES[cat] || cat), cat, hours: Math.round(hours * 10) / 10, sub: Math.round(sub), crew, dur: days, weather: !!WEATHER[cat], supply: !!SUPPLY[cat.replace(/ finish$/, "")], preds: [], note: items.filter(Boolean).slice(0, 4).join(", ") };
      acts.push(a);
      byCat[cat] = a;
    }
    ORDER.forEach(function(cat) {
      if (/ finish$/.test(cat)) return;
      var x = g[cat];
      if (!x) return;
      if (cat === "Plumbing" || cat === "Electrical" || cat === "HVAC") {
        add(cat, x.hours * 0.6, x.sub * 0.6, x.items);
        add(cat + " finish", x.hours * 0.4, x.sub * 0.4, x.items);
      } else add(cat, x.hours, x.sub, x.items);
    });
    Object.keys(g).forEach(function(cat) {
      if (!byCat[cat] && ORDER.indexOf(cat) === -1) add(cat, g[cat].hours, g[cat].sub, g[cat].items);
    });
    function predsOf(cat, seen) {
      seen = seen || {};
      var out = [];
      (AFTER[cat] || []).forEach(function(p) {
        if (seen[p]) return;
        seen[p] = 1;
        if (byCat[p]) out.push(byCat[p]);
        else out = out.concat(predsOf(p, seen));
      });
      return out;
    }
    acts.forEach(function(a) {
      var ps = AFTER[a.cat] ? predsOf(a.cat) : byCat.Framing ? [byCat.Framing] : acts[0] && acts[0] !== a ? [acts[0]] : [];
      var uniq = {};
      var ov = OVERLAP[a.cat] || 0;
      a.preds = ps.filter(function(p) {
        if (uniq[p.id] || p === a) return false;
        uniq[p.id] = 1;
        return true;
      }).map(function(p) {
        return { id: p.id, lag: ov && p.dur >= 2 && p.cat !== "General" ? -Math.min(p.dur - 1, Math.floor(p.dur * ov)) : 0 };
      });
    });
    acts.forEach(function(a) {
      a.preds = a.preds.filter(function(p) {
        return !a.preds.some(function(q) {
          return q.id !== p.id && reaches(acts, q.id, p.id);
        });
      });
    });
    var start = { id: TK.uid(), name: T("Notice to proceed / start"), cat: "Milestone", dur: 0, crew: 0, hours: 0, sub: 0, preds: [], milestone: true };
    var finish = { id: TK.uid(), name: T("Substantial completion"), cat: "Milestone", dur: 0, crew: 0, hours: 0, sub: 0, preds: [], milestone: true };
    acts.forEach(function(a) {
      if (!a.preds.length) a.preds.push({ id: start.id, lag: 0 });
    });
    acts.forEach(function(a) {
      if (!acts.some(function(b) {
        return b.preds.some(function(p) {
          return p.id === a.id;
        });
      })) finish.preds.push({ id: a.id, lag: 0 });
    });
    var all = [start].concat(acts, [finish]);
    all.forEach(function(a, i) {
      a.code = "A" + (1e3 + i * 10);
    });
    return all;
  }
  function reaches(acts, from, to) {
    var map = {};
    acts.forEach(function(a2) {
      map[a2.id] = a2;
    });
    var stack = [from], seen = {};
    while (stack.length) {
      var id = stack.pop();
      if (seen[id]) continue;
      seen[id] = 1;
      var a = map[id];
      if (!a) continue;
      for (var i = 0; i < a.preds.length; i++) {
        if (a.preds[i].id === to) return true;
        stack.push(a.preds[i].id);
      }
    }
    return false;
  }
  function order(acts) {
    var map = {}, out = [], state = {};
    acts.forEach(function(a) {
      map[a.id] = a;
    });
    function visit(a) {
      if (state[a.id] === 2) return;
      if (state[a.id] === 1) throw new Error("loop");
      state[a.id] = 1;
      a.preds.forEach(function(p) {
        if (map[p.id]) visit(map[p.id]);
      });
      state[a.id] = 2;
      out.push(a);
    }
    acts.forEach(visit);
    return out;
  }
  function cpm(acts, durs, extra, seq) {
    seq = seq || order(acts);
    var ES = {}, EF = {}, LS = {}, LF = {}, end = 0;
    seq.forEach(function(a2) {
      var es = 0;
      a2.preds.forEach(function(p) {
        if (EF[p.id] !== void 0) es = Math.max(es, EF[p.id] + (TK.num(p.lag) || 0));
      });
      es += extra ? extra[a2.id] || 0 : 0;
      var du2 = durs ? durs[a2.id] : a2.dur;
      ES[a2.id] = es;
      EF[a2.id] = es + du2;
      end = Math.max(end, es + du2);
    });
    var succ = {};
    seq.forEach(function(a2) {
      a2.preds.forEach(function(p) {
        (succ[p.id] || (succ[p.id] = [])).push({ a: a2, lag: TK.num(p.lag) || 0 });
      });
    });
    for (var i = seq.length - 1; i >= 0; i--) {
      var a = seq[i], lf = end;
      (succ[a.id] || []).forEach(function(s) {
        lf = Math.min(lf, LS[s.a.id] - s.lag - (extra ? extra[s.a.id] || 0 : 0));
      });
      var du = durs ? durs[a.id] : a.dur;
      LF[a.id] = lf;
      LS[a.id] = lf - du;
    }
    return { ES, EF, LS, LF, end, seq };
  }
  function tri(min, mode, max, u) {
    var f = (mode - min) / (max - min || 1);
    return u < f ? min + Math.sqrt(u * (max - min) * (mode - min)) : max - Math.sqrt((1 - u) * (max - min) * (max - mode));
  }
  function simulate(acts, s, runs) {
    var r = s.risk, seq = order(acts);
    var pWet = Math.min(0.9, TK.num(r.wetDays) / 21.7);
    var best = 1 - TK.num(r.best) / 100, worst = 1 + TK.num(r.worst) / 100;
    var pLate = TK.num(r.lateChance) / 100, lateMin = TK.num(r.lateMin), lateMax = Math.max(lateMin, TK.num(r.lateMax));
    var ends = [], crit = {};
    acts.forEach(function(a) {
      crit[a.id] = 0;
    });
    for (var k = 0; k < runs; k++) {
      var durs = {}, extra = {};
      acts.forEach(function(a) {
        if (a.milestone || !a.dur) {
          durs[a.id] = 0;
          return;
        }
        var du = tri(a.dur * best, a.dur, a.dur * worst, Math.random());
        if (a.weather && pWet > 0) {
          var lost = 0;
          for (var i = 0; i < Math.ceil(du); i++) if (Math.random() < pWet) lost++;
          du += lost;
        }
        durs[a.id] = Math.max(0.5, du);
        if (a.supply && Math.random() < pLate) extra[a.id] = lateMin + Math.random() * (lateMax - lateMin);
      });
      var c = cpm(acts, durs, extra, seq);
      ends.push(c.end);
      acts.forEach(function(a) {
        if (c.LS[a.id] - c.ES[a.id] < 0.5) crit[a.id]++;
      });
    }
    ends.sort(function(a, b) {
      return a - b;
    });
    var pct = function(p) {
      return ends[Math.min(ends.length - 1, Math.floor(p * ends.length))];
    };
    return { runs, ends, p10: pct(0.1), p50: pct(0.5), p80: pct(0.8), p90: pct(0.9), crit };
  }
  function xer(d, acts, c) {
    var s = d.schedule, now = /* @__PURE__ */ new Date(), stamp = iso(now) + " " + now.toISOString().slice(11, 16);
    var t = function(n) {
      return iso(dayDate(n, s)) + " 08:00";
    };
    var tEnd = function(n) {
      return n <= 0 ? t(0) : iso(dayDate(Math.ceil(n) - 1, s)) + " 17:00";
    };
    var hpd = TK.num(s.hpd) || 8, projId = 1, clId = 1, wbsRoot = 10;
    var clean = function(v) {
      return String(v == null ? "" : v).replace(/[\t\r\n]+/g, " ");
    };
    var out = [];
    function table(name2, fields, rows) {
      out.push("%T	" + name2);
      out.push("%F	" + fields.join("	"));
      rows.forEach(function(r) {
        out.push("%R	" + fields.map(function(f) {
          return clean(r[f]);
        }).join("	"));
      });
    }
    out.push(["ERMHDR", "19.12", iso(now), "Project", "admin", "admin", "dbxDatabaseNoName", "Project Management", "USD"].join("	"));
    table("CURRTYPE", ["curr_id", "decimal_digit_cnt", "curr_symbol", "decimal_symbol", "digit_group_symbol", "pos_curr_fmt_type", "neg_curr_fmt_type", "curr_type", "curr_short_name", "group_digit_cnt", "base_exch_rate"], [{ curr_id: 1, decimal_digit_cnt: 2, curr_symbol: "$", decimal_symbol: ".", digit_group_symbol: ",", pos_curr_fmt_type: "#1.1", neg_curr_fmt_type: "(#1.1)", curr_type: "US Dollar", curr_short_name: "USD", group_digit_cnt: 3, base_exch_rate: 1 }]);
    var days = workdaysOf(s);
    var dayBlock = [1, 2, 3, 4, 5, 6, 7].map(function(p6day) {
      var js = p6day - 1;
      return "(0||" + p6day + "()(" + (days.indexOf(js) !== -1 ? "(0||0(s|08:00|f|12:00)())(0||1(s|13:00|f|" + String(13 + hpd - 4).padStart(2, "0") + ":00)())" : "") + "))";
    }).join("");
    table("CALENDAR", ["clndr_id", "default_flag", "clndr_name", "proj_id", "base_clndr_id", "last_chng_date", "clndr_type", "day_hr_cnt", "week_hr_cnt", "month_hr_cnt", "year_hr_cnt", "rsrc_private", "clndr_data"], [{ clndr_id: clId, default_flag: "Y", clndr_name: (s.sat ? "6-day" : "5-day") + " week, " + hpd + " h", proj_id: "", base_clndr_id: "", last_chng_date: stamp, clndr_type: "CA_Base", day_hr_cnt: hpd, week_hr_cnt: hpd * days.length, month_hr_cnt: Math.round(hpd * days.length * 4.33), year_hr_cnt: hpd * days.length * 52, rsrc_private: "N", clndr_data: "(0||CalendarData()((0||DaysOfWeek()(" + dayBlock + "))(0||Exceptions()())))" }]);
    var name = clean(d.project.name || "Estimate schedule");
    var shortName = name.normalize("NFD").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 20) || "PROJ-1";
    table("PROJECT", ["proj_id", "fy_start_month_num", "rsrc_self_add_flag", "allow_complete_flag", "rsrc_multi_assign_flag", "checkout_flag", "project_flag", "step_complete_flag", "cost_qty_recalc_flag", "batch_sum_flag", "name_sep_char", "def_complete_pct_type", "proj_short_name", "acct_id", "orig_proj_id", "source_proj_id", "base_type_id", "clndr_id", "sum_base_proj_id", "task_code_base", "task_code_step", "priority_num", "wbs_max_sum_level", "strgy_priority_num", "last_checksum", "critical_drtn_hr_cnt", "def_cost_per_qty", "last_recalc_date", "plan_start_date", "plan_end_date", "scd_end_date", "add_date", "last_tasksum_date", "fcst_start_date", "def_duration_type", "task_code_prefix", "guid", "def_qty_type", "add_by_name", "web_local_root_path", "proj_url", "def_rate_type", "add_act_remain_flag", "act_this_per_link_flag", "def_task_type", "act_pct_link_flag", "critical_path_type", "task_code_prefix_flag", "def_rollup_dates_flag", "use_project_baseline_flag", "rem_target_link_flag", "reset_planned_flag", "allow_neg_act_flag", "sum_assign_level", "last_fin_dates_id", "fintmpl_id", "last_baseline_update_date", "cr_external_key", "apply_actuals_date", "location_id", "last_schedule_date", "loaded_scope_level", "export_flag", "new_fin_dates_id", "baselines_to_export", "baseline_names_to_export", "next_data_date", "close_period_flag", "sum_refresh_date", "trsrcsum_loaded"], [{ proj_id: projId, fy_start_month_num: 1, rsrc_self_add_flag: "Y", allow_complete_flag: "Y", rsrc_multi_assign_flag: "Y", checkout_flag: "N", project_flag: "Y", step_complete_flag: "N", cost_qty_recalc_flag: "Y", batch_sum_flag: "Y", name_sep_char: ".", def_complete_pct_type: "CP_Drtn", proj_short_name: shortName, clndr_id: clId, task_code_base: 1e3, task_code_step: 10, priority_num: 10, wbs_max_sum_level: 0, strgy_priority_num: 100, critical_drtn_hr_cnt: 0, def_cost_per_qty: 0, last_recalc_date: t(0), plan_start_date: t(0), plan_end_date: tEnd(c.end), scd_end_date: tEnd(c.end), add_date: stamp, fcst_start_date: t(0), def_duration_type: "DT_FixedDUR2", task_code_prefix: "A", def_qty_type: "QT_Hour", add_by_name: "Puente VA", def_rate_type: "COST_PER_QTY", add_act_remain_flag: "N", act_this_per_link_flag: "Y", def_task_type: "TT_Task", act_pct_link_flag: "N", critical_path_type: "CT_TotFloat", task_code_prefix_flag: "Y", def_rollup_dates_flag: "Y", use_project_baseline_flag: "Y", rem_target_link_flag: "Y", reset_planned_flag: "N", allow_neg_act_flag: "N", sum_assign_level: "SL_Taskrsrc", last_schedule_date: t(0), export_flag: "Y", next_data_date: t(0), close_period_flag: "N" }]);
    var cats = [];
    acts.forEach(function(a) {
      var k = a.milestone ? "Milestones" : a.cat;
      if (cats.indexOf(k) === -1) cats.push(k);
    });
    var wbsId = function(k) {
      return wbsRoot + 1 + cats.indexOf(k);
    };
    var wbsFields = ["wbs_id", "proj_id", "obs_id", "seq_num", "est_wt", "proj_node_flag", "sum_data_flag", "status_code", "wbs_short_name", "wbs_name", "phase_id", "parent_wbs_id", "ev_user_pct", "ev_etc_user_value", "orig_cost", "indep_remain_total_cost", "ann_dscnt_rate_pct", "dscnt_period_type", "indep_remain_work_qty", "anticip_start_date", "anticip_end_date", "ev_compute_type", "ev_etc_compute_type", "guid", "tmpl_guid", "plan_open_state"];
    table("PROJWBS", wbsFields, [{ wbs_id: wbsRoot, proj_id: projId, seq_num: 0, est_wt: 1, proj_node_flag: "Y", sum_data_flag: "Y", status_code: "WS_Open", wbs_short_name: shortName, wbs_name: name, parent_wbs_id: "", ev_user_pct: 6, ev_etc_user_value: 0.88, ev_compute_type: "EC_Cmp_pct", ev_etc_compute_type: "EE_Rem_hr" }].concat(cats.map(function(k, i) {
      return { wbs_id: wbsId(k), proj_id: projId, seq_num: (i + 1) * 10, est_wt: 1, proj_node_flag: "N", sum_data_flag: "N", status_code: "WS_Open", wbs_short_name: "W" + (i + 1), wbs_name: k, parent_wbs_id: wbsRoot, ev_user_pct: 6, ev_etc_user_value: 0.88, ev_compute_type: "EC_Cmp_pct", ev_etc_compute_type: "EE_Rem_hr" };
    })));
    var taskId = {};
    acts.forEach(function(a, i) {
      taskId[a.id] = 1e3 + i;
    });
    var taskFields = ["task_id", "proj_id", "wbs_id", "clndr_id", "phys_complete_pct", "rev_fdbk_flag", "est_wt", "lock_plan_flag", "auto_compute_act_flag", "complete_pct_type", "task_type", "duration_type", "status_code", "task_code", "task_name", "rsrc_id", "total_float_hr_cnt", "free_float_hr_cnt", "remain_drtn_hr_cnt", "act_work_qty", "remain_work_qty", "target_work_qty", "target_drtn_hr_cnt", "target_equip_qty", "act_equip_qty", "remain_equip_qty", "cstr_date", "act_start_date", "act_end_date", "late_start_date", "late_end_date", "expect_end_date", "early_start_date", "early_end_date", "restart_date", "reend_date", "target_start_date", "target_end_date", "rem_late_start_date", "rem_late_end_date", "cstr_type", "priority_type", "suspend_date", "resume_date", "float_path", "float_path_order", "guid", "tmpl_guid", "cstr_date2", "cstr_type2", "driving_path_flag", "act_this_per_work_qty", "act_this_per_equip_qty", "external_early_start_date", "external_late_end_date", "create_date", "update_date", "create_user", "update_user", "location_id"];
    table("TASK", taskFields, acts.map(function(a, i) {
      var first = i === 0, es = c.ES[a.id], ef = c.EF[a.id], ls = c.LS[a.id], lf = c.LF[a.id], tf = (ls - es) * hpd;
      var type = a.milestone ? first ? "TT_Mile" : "TT_FinMile" : "TT_Task";
      var st = a.milestone && !first ? tEnd(ef) : t(es), en = a.milestone && first ? t(es) : tEnd(ef);
      var lsT = a.milestone && !first ? tEnd(lf) : t(ls), lfT = a.milestone && first ? t(ls) : tEnd(lf);
      return { task_id: taskId[a.id], proj_id: projId, wbs_id: wbsId(a.milestone ? "Milestones" : a.cat), clndr_id: clId, phys_complete_pct: 0, rev_fdbk_flag: "N", est_wt: 1, lock_plan_flag: "N", auto_compute_act_flag: "Y", complete_pct_type: "CP_Drtn", task_type: type, duration_type: "DT_FixedDUR2", status_code: "TK_NotStart", task_code: a.code, task_name: a.name, total_float_hr_cnt: tf, free_float_hr_cnt: 0, remain_drtn_hr_cnt: a.dur * hpd, act_work_qty: 0, remain_work_qty: a.hours || 0, target_work_qty: a.hours || 0, target_drtn_hr_cnt: a.dur * hpd, target_equip_qty: 0, act_equip_qty: 0, remain_equip_qty: 0, late_start_date: lsT, late_end_date: lfT, early_start_date: st, early_end_date: en, restart_date: st, reend_date: en, target_start_date: st, target_end_date: en, rem_late_start_date: lsT, rem_late_end_date: lfT, priority_type: "PT_Normal", driving_path_flag: tf <= 0 ? "Y" : "N", act_this_per_work_qty: 0, act_this_per_equip_qty: 0, create_date: stamp, update_date: stamp, create_user: "admin", update_user: "admin" };
    }));
    var preds = [], pid = 1;
    acts.forEach(function(a) {
      a.preds.forEach(function(p) {
        if (taskId[p.id]) preds.push({ task_pred_id: pid++, task_id: taskId[a.id], pred_task_id: taskId[p.id], proj_id: projId, pred_proj_id: projId, pred_type: "PR_FS", lag_hr_cnt: (TK.num(p.lag) || 0) * hpd });
      });
    });
    table("TASKPRED", ["task_pred_id", "task_id", "pred_task_id", "proj_id", "pred_proj_id", "pred_type", "lag_hr_cnt", "comments", "float_path", "aref", "arls"], preds);
    out.push("%E");
    return out.join("\r\n") + "\r\n";
  }
  function latin1(text) {
    var map = { "–": "-", "—": "-", "‘": "'", "’": "'", "“": '"', "”": '"', "…": "...", "÷": "/", "×": "x", "→": "->", "•": "-", "≥": ">=", "≤": "<=" };
    var bytes = new Uint8Array(text.length * 3), n = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i), code = text.charCodeAt(i);
      if (code < 256) {
        bytes[n++] = code;
        continue;
      }
      var rep = map[ch] || "?";
      for (var k = 0; k < rep.length; k++) bytes[n++] = rep.charCodeAt(k);
    }
    return bytes.slice(0, n);
  }
  function datesOf(s, c) {
    var out = {};
    s.acts.forEach(function(a) {
      var es = c.ES[a.id], ef = c.EF[a.id];
      var d0 = a.milestone ? dayDate(Math.max(0, Math.ceil(es) - (es > 0 ? 1 : 0)), s) : dayDate(Math.floor(es), s), d1 = a.milestone ? d0 : dayDate(Math.max(0, Math.ceil(ef) - 1), s);
      out[a.id] = [iso(d0), iso(d1)];
    });
    return out;
  }
  function movedSince(s, c) {
    var now = datesOf(s, c), ref = s.review && s.review.dates, list = [];
    s.acts.forEach(function(a) {
      var was = ref ? ref[a.id] : a.base, is = now[a.id];
      if (!was) {
        if (ref || s.baseline) list.push({ a, name: a.name, was: null, is, ds: 0, df: 0 });
        return;
      }
      var ds = workdayShift(was[0], is[0], s), df = workdayShift(was[1], is[1], s);
      if (ds || df) list.push({ a, name: a.name, was, is, ds, df });
    });
    if (ref) Object.keys(ref).forEach(function(id) {
      if (!s.acts.some(function(a) {
        return a.id === id;
      })) list.push({ a: null, name: (s.review.names || {})[id] || T("Activity"), was: ref[id], is: null, ds: 0, df: 0 });
    });
    list.sort(function(x, y) {
      return Math.abs(y.df) - Math.abs(x.df) || Math.abs(y.ds) - Math.abs(x.ds) || String((x.was || x.is)[0]).localeCompare(String((y.was || y.is)[0]));
    });
    return { list, since: ref ? s.review.at : s.baseline ? s.baseline.at : "", from: ref ? "review" : "baseline" };
  }
  function markReviewed(s, c) {
    var names = {};
    s.acts.forEach(function(a) {
      names[a.id] = a.name;
    });
    s.review = { at: (/* @__PURE__ */ new Date()).toISOString(), dates: datesOf(s, c), names };
  }
  TK.scheduleMoved = movedSince;
  function setBaseline(s) {
    var c = cpm(s.acts), dates = datesOf(s, c);
    s.acts.forEach(function(a) {
      a.base = dates[a.id];
    });
    s.baseline = { start: s.start, finish: iso(c.end ? dayDate(Math.ceil(c.end) - 1, s) : firstWork(s.start, s)), at: (/* @__PURE__ */ new Date()).toISOString() };
  }
  function starter(s) {
    var st = { id: TK.uid(), code: "A1000", name: T("Notice to proceed / start"), cat: "Milestone", dur: 0, crew: 0, hours: 0, sub: 0, preds: [], milestone: true };
    var a1 = { id: TK.uid(), code: "A1010", name: T("Mobilization"), cat: "General", dur: 3, crew: 2, hours: 0, sub: 0, preds: [{ id: st.id, lag: 0 }], weather: false, supply: false };
    var a2 = { id: TK.uid(), code: "A1020", name: T("Main work"), cat: "General", dur: 20, crew: 2, hours: 0, sub: 0, preds: [{ id: a1.id, lag: 0 }], weather: false, supply: false };
    var fin = { id: TK.uid(), code: "A1030", name: T("Substantial completion"), cat: "Milestone", dur: 0, crew: 0, hours: 0, sub: 0, preds: [{ id: a2.id, lag: 0 }], milestone: true };
    s.acts = [st, a1, a2, fin];
  }
  TK.scheduleBaseline = setBaseline;
  TK.scheduleStarter = starter;
  function step(body, d, on, opts) {
    opts = opts || {};
    var P = !!opts.project;
    var s = d.schedule = d.schedule || {};
    if (!s.start) s.start = iso(new Date(Date.now() + 14 * DAY));
    if (!s.hpd) s.hpd = 8;
    s.risk = s.risk || { wetDays: 3, best: 10, worst: 30, lateChance: 20, lateMin: 3, lateMax: 15 };
    if (!Array.isArray(s.acts)) s.acts = [];
    var save = function() {
      on();
    };
    var wrap = h("div", { className: "tk-sch-wrap" });
    body.appendChild(wrap);
    var top = h("section", { className: "tk-card tk-sch" });
    var gantt = h("section", { className: "tk-card tk-sch-gantt" });
    var risk = h("section", { className: "tk-card tk-sch-riskp" });
    wrap.appendChild(top);
    wrap.appendChild(h("div", { className: "tk-sch-body" }, [gantt, risk]));
    function fit() {
      if (!wrap.isConnected) {
        window.removeEventListener("resize", fit);
        return;
      }
      var big = window.innerWidth > 900;
      wrap.classList.toggle("is-fit", big);
      wrap.style.height = big ? Math.max(340, window.innerHeight - (wrap.getBoundingClientRect().top + window.scrollY) - 10) + "px" : "";
      if (big) {
        var el = document.scrollingElement || document.documentElement, extra = el.scrollHeight - el.clientHeight;
        if (extra > 0) wrap.style.height = Math.max(340, parseFloat(wrap.style.height) - extra) + "px";
      }
    }
    window.addEventListener("resize", fit);
    setTimeout(fit, 0);
    var view = { side: s.sim ? "risk" : null, sel: null, zoom: null, closed: {}, scroll: null };
    function rebuild() {
      s.acts = build(d);
      s.sim = null;
      view.sel = null;
      save();
      draw();
    }
    if (!s.acts.length && d.boq.length) {
      s.acts = build(d);
      save();
    }
    function draw() {
      TK.clear(top);
      TK.clear(gantt);
      TK.clear(risk);
      var acts = s.acts, c = null, err = "";
      try {
        c = acts.length ? cpm(acts) : null;
      } catch (e) {
        err = T("Two activities wait for each other (a loop). Remove one of the links.");
      }
      var startIn = h("input", { type: "date", value: s.start, "aria-label": T("Start date") });
      startIn.addEventListener("change", function() {
        if (startIn.value) {
          s.start = startIn.value;
          s.sim = null;
          save();
          draw();
        }
      });
      var targetIn = h("input", { type: "date", value: s.target || "", "aria-label": T("Target finish date") });
      targetIn.addEventListener("change", function() {
        s.target = targetIn.value;
        save();
        draw();
      });
      var hpdSel = TK.cell(String(s.hpd), function(v) {
        s.hpd = +v;
        save();
        draw();
      }, { label: "Hours a day", options: [["8", T("8 hours a day")], ["9", T("9 hours a day")], ["10", T("10 hours a day")]] });
      var weekSel = TK.cell(s.sat ? "6" : "5", function(v) {
        s.sat = v === "6";
        s.sim = null;
        save();
        draw();
      }, { label: "Work week", options: [["5", T("Monday to Friday")], ["6", T("Monday to Saturday")]] });
      var finishN = c ? c.end : 0, finishD = c ? finishN ? dayDate(Math.ceil(finishN) - 1, s) : firstWork(s.start, s) : null;
      var targetN = s.target ? workdaysBetween(s.start, s.target, s) : null;
      var crit = c ? acts.filter(function(a) {
        return !a.milestone && c.LS[a.id] - c.ES[a.id] < 0.01;
      }) : [];
      var late = c && targetN !== null && targetN >= 0 ? Math.ceil(finishN) - targetN : null;
      var fileBase = (d.project.name || "schedule").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-");
      var chip = function(label, value, cls, title) {
        return h("span", { className: "tk-sch-chip" + (cls ? " " + cls : ""), title: title || null }, [h("small", { text: T(label) }), h("b", { text: value })]);
      };
      top.appendChild(h("div", { className: "tk-sch-tools" }, [h("strong", { className: "tk-sch-title", text: T("Master schedule") }), h("details", { className: "tk-sch-help" }, [h("summary", { title: T("How this step works"), "aria-label": T("How this step works"), text: "?" }), h("p", { text: T("The schedule is built from this estimate: each trade in the BOQ becomes an activity, its labor hours ÷ (crew × hours a day) give the duration, and subcontracts get an estimated duration from their amount (about US$1,500 a crew-day). Activities are linked in the usual order: permits, site work, foundations, framing, dry-in, rough-ins, insulation, drywall, finishes, cleaning. Change any crew, duration or link; the critical path updates. Then run the risk simulation and download a .xer file to open in Primavera P6. This is a proposed schedule to start from: check it with the builder.") })]), h("label", { className: "tk-sch-f" }, [h("small", { text: T("Start") }), startIn]), h("label", { className: "tk-sch-f" }, [h("small", { text: T("Target") }), targetIn]), h("label", { className: "tk-sch-f" }, [h("small", { text: T("Work week") }), weekSel]), h("label", { className: "tk-sch-f" }, [h("small", { text: T("Hours a day") }), hpdSel]), c ? chip("Activities", acts.filter(function(a) {
        return !a.milestone;
      }).length + " · " + crit.length + " " + T("critical")) : null, c ? chip("Duration", Math.ceil(finishN) + " " + T("work days"), "", Math.round(Math.ceil(finishN) / (s.sat ? 6 : 5) * 10) / 10 + " " + T("weeks")) : null, c ? chip("Finish", fmt(finishD), "", T("Start") + " " + fmt(firstWork(s.start, s))) : null, late !== null ? chip("Target", late > 0 ? late + " " + T("days late") : late === 0 ? T("on the day") : -late + " " + T("days to spare"), late > 0 ? "is-bad" : "is-ok") : null, P && c && s.baseline ? (function() {
        var dv = workdayShift(s.baseline.finish, iso(finishD), s);
        return chip("vs baseline", dv > 0 ? "+" + dv + " " + T("days late") : dv < 0 ? -dv + " " + T("days early") : T("on schedule"), dv > 0 ? "is-bad" : "is-ok", T("Baseline finish") + " " + fmt(/* @__PURE__ */ new Date(s.baseline.finish + "T00:00:00Z")));
      })() : null, h("span", { className: "tk-sch-acts" }, [P ? TK.btn(T("Save as new baseline"), function() {
        if (window.confirm(T("Make the current schedule the new baseline? The old baseline dates are replaced."))) {
          setBaseline(s);
          save();
          draw();
        }
      }, "btn btn-secondary btn-sm") : TK.btn("↻", function() {
        if (!s.acts.length || window.confirm(T("Rebuild the schedule from the BOQ? Your changes to activities, crews and links will be replaced."))) rebuild();
      }, "btn btn-secondary btn-sm tk-sch-ib"), acts.length && c ? TK.btn("▶ " + T("Simulate schedule"), function() {
        view.side = "risk";
        view.sel = null;
        draw();
        runSim();
      }, "btn btn-secondary btn-sm") : null, acts.length && c ? TK.btn("⬇ .xer (P6)", function() {
        TK.download(fileBase + ".xer", latin1(xer(d, acts, c)), "application/octet-stream");
        TK.toast(T("Downloaded. In P6: File → Import → Primavera PM (XER)."), "ok");
      }, "btn btn-primary btn-sm") : null, acts.length && c ? TK.btn("CSV", function() {
        downloadCsv(acts, c);
      }) : null, acts.length ? TK.btn("🖨", function() {
        wrap.classList.add("tk-print");
        TK.printNow();
        setTimeout(function() {
          wrap.classList.remove("tk-print");
        }, 1500);
      }, "btn btn-secondary btn-sm tk-sch-ib") : null])]));
      var rb = P ? null : top.querySelector(".tk-sch-ib");
      if (rb) {
        rb.title = T("Rebuild from the estimate");
        rb.setAttribute("aria-label", T("Rebuild from the estimate"));
      }
      var pb = top.querySelectorAll(".tk-sch-ib")[P ? 0 : 1];
      if (pb) {
        pb.title = T("Print");
        pb.setAttribute("aria-label", T("Print"));
      }
      if (!acts.length) {
        top.appendChild(h("p", { className: "tk-empty", text: d.boq.length ? 'Press "Rebuild from the estimate" to make the schedule.' : "Add BOQ lines first (Step 2): the schedule is built from them." }));
        return;
      }
      if (err) {
        top.appendChild(h("p", { className: "tk-tip tk-late-text", text: err }));
      }
      var real = acts.filter(function(a) {
        return !a.milestone;
      });
      if (c && !P && real.length > 2 && real.every(function(a) {
        return c.LS[a.id] - c.ES[a.id] < 0.01;
      })) {
        top.appendChild(h("p", { className: "tk-tip" }, [T(`Every activity is on the critical path because each one waits for the one before it. Drag a bar to the left to overlap it with the one before, or drag it to run side by side. You can also type: in an activity's "Starts after" box, type for example A1030-2 to start 2 days before A1030 finishes. Or press Rebuild to use typical trade overlaps. `)]));
      }
      if (P && c) {
        var mv = movedCard(c);
        if (mv) top.appendChild(mv);
      }
      drawGantt(acts, c);
      if (view.side === "edit" && c) drawEdit(acts, c);
      if (view.side === "risk") drawRisk(acts, c, targetN);
      wrap.classList.toggle("has-side", !!view.side);
      risk.hidden = !view.side;
    }
    function movedCard(c) {
      var m = movedSince(s, c);
      if (!m.since) return null;
      var d2 = function(x) {
        return x ? short(/* @__PURE__ */ new Date(x + "T00:00:00Z")) : "";
      };
      var span = function(r) {
        return r ? r[0] === r[1] ? d2(r[0]) : d2(r[0]) + " → " + d2(r[1]) : "—";
      };
      var days = function(n) {
        return (n > 0 ? "+" : "") + n + " " + T(Math.abs(n) === 1 ? "day" : "days");
      };
      var change = function(x) {
        if (!x.was) return T("New");
        if (!x.is) return T("Removed");
        if (x.df) return T("Finish") + " " + days(x.df) + (x.ds && x.ds !== x.df ? " · " + T("start") + " " + days(x.ds) : "");
        return T("Start") + " " + days(x.ds);
      };
      var sinceTxt = (m.from === "review" ? T("since the last review") : T("since the baseline")) + " (" + d2(m.since.slice(0, 10)) + ")";
      var text = function() {
        return [T("Schedule changes") + " " + sinceTxt + ":"].concat(m.list.map(function(x) {
          return "• " + x.name + ": " + (x.was ? T("was") + " " + span(x.was) : T("new")) + (x.is ? ", " + T("now") + " " + span(x.is) : ", " + T("removed")) + " (" + change(x) + ")";
        })).join("\n");
      };
      var box = h("details", { className: "tk-sch-moved" + (m.list.length ? " has-moves" : "") }, [h("summary", {}, [h("b", { text: m.list.length ? m.list.length + " " + T(m.list.length === 1 ? "activity moved" : "activities moved") : T("Nothing moved") }), " " + sinceTxt]), m.list.length ? h("div", { className: "tk-scroll" }, [h("table", { className: "tk-table tk-sch-moved-t" }, [h("thead", {}, [h("tr", {}, [h("th", { text: T("Activity") }), h("th", { text: T("Was") }), h("th", { text: T("Now") }), h("th", { text: T("Change") })])]), h("tbody", {}, m.list.map(function(x) {
        var late = x.df > 0 || !x.df && x.ds > 0;
        return h("tr", {}, [h("td", { "data-no-translate": "", text: x.name }), h("td", { className: "tk-sch-was", text: span(x.was) }), h("td", { text: span(x.is) }), h("td", { className: late ? "tk-late-text" : x.was && x.is ? "tk-ok-text" : "", text: change(x) })]);
      }))])]) : h("p", { className: "small muted", text: T("Every activity is on the same dates. Drag bars or change durations and the changes show up here.") }), h("div", { className: "tk-add-row" }, [m.list.length ? TK.btn("Copy for the meeting", function() {
        TK.copyText(text());
      }) : null, TK.btn("Mark as reviewed", function() {
        markReviewed(s, c);
        save();
        draw();
        TK.toast(T("Reviewed. Changes from now on show up here."), "ok");
      }, "btn btn-secondary btn-sm")])]);
      return box;
    }
    var PHASES = [["Pre-construction", ["General", "Site work"]], ["Structure", ["Concrete", "Framing"]], ["Dry-in & exterior", ["Roofing", "Doors & windows", "Exterior"]], ["Rough-ins", ["Plumbing", "Electrical", "HVAC"]], ["Interior finishes", ["Insulation", "Drywall", "Painting", "Cabinets", "Flooring"]], ["Fixtures & handover", ["Plumbing finish", "Electrical finish", "HVAC finish", "Cleanup"]]];
    function phaseOf(a) {
      for (var i = 0; i < PHASES.length; i++) if (PHASES[i][1].indexOf(a.cat) !== -1) return i;
      return PHASES.length;
    }
    function drawGantt(acts, c) {
      if (!c) return;
      var byId = {};
      acts.forEach(function(a) {
        byId[a.id] = a;
      });
      var startD = firstWork(s.start, s), lead = (startD.getUTCDay() + 6) % 7;
      var origin = new Date(startD.getTime() - lead * DAY);
      var calOf = function(n) {
        return Math.round((dayDate(n, s).getTime() - origin.getTime()) / DAY);
      };
      var lastDay = calOf(Math.max(0, Math.ceil(c.end) - 1));
      var span = Math.ceil((lastDay + 8) / 7) * 7;
      var zoom = view.zoom || (span <= 84 ? "day" : span <= 350 ? "week" : "month");
      var px = { day: 24, week: 9, month: 3 }[zoom], W = span * px;
      var xStart = function(n) {
        return calOf(Math.floor(n)) * px;
      };
      var xEnd = function(n) {
        return (calOf(Math.max(0, Math.ceil(n) - 1)) + 1) * px;
      };
      var els = { act: {}, groups: [] };
      function ripple(mutate, skip, selfIds) {
        var snap = snapshot(), c2 = null;
        try {
          mutate();
          c2 = cpm(acts);
        } catch (er) {
          c2 = null;
        }
        restore(snap);
        if (!c2) return null;
        var moved = 0, ch = function(id) {
          return Math.abs(c2.ES[id] - c.ES[id]) > 0.01 || Math.abs(c2.EF[id] - c.EF[id]) > 0.01;
        };
        acts.forEach(function(a) {
          var el = els.act[a.id], on2 = ch(a.id);
          if (on2 && !a.milestone && !selfIds[a.id]) moved++;
          if (!el || el.node === skip) return;
          if (el.ms) el.node.style.left = (el.first ? xStart(c2.ES[a.id]) : xEnd(c2.ES[a.id])) + "px";
          else {
            el.node.style.left = xStart(c2.ES[a.id]) + "px";
            el.node.style.width = Math.max(px * 0.6, xEnd(c2.EF[a.id]) - xStart(c2.ES[a.id])) + "px";
          }
          el.node.classList.toggle("is-ripple", on2);
        });
        els.groups.forEach(function(g) {
          if (g.node === skip) return;
          var gs = Math.min.apply(null, g.list.map(function(a) {
            return c2.ES[a.id];
          })), ge = Math.max.apply(null, g.list.map(function(a) {
            return c2.EF[a.id];
          }));
          g.node.style.left = xStart(gs) + "px";
          g.node.style.width = Math.max(px, xEnd(ge) - xStart(gs)) + "px";
          g.node.classList.toggle("is-ripple", g.list.some(function(a) {
            return ch(a.id);
          }));
        });
        return { moved, finish: Math.ceil(c2.end) - Math.ceil(c.end) };
      }
      function rippleText(head2, r) {
        if (!r) return head2;
        var bits = [head2];
        if (r.moved) bits.push(r.moved + " " + T(r.moved === 1 ? "linked activity moves" : "linked activities move"));
        if (r.finish) bits.push(T("finish") + " " + (r.finish > 0 ? "+" : "") + r.finish + " " + T(Math.abs(r.finish) === 1 ? "day" : "days"));
        return bits.join(" · ");
      }
      var loc = window.PVLang && PVLang.lang === "es" ? "es" : "en-US";
      var zoomSel = TK.cell(zoom, function(v) {
        view.zoom = v;
        draw();
      }, { label: "Zoom", options: [["day", T("Days")], ["week", T("Weeks")], ["month", T("Months")]] });
      gantt.appendChild(h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: T("Gantt chart") }), h("div", { className: "tk-card-actions" }, [h("span", { className: "small muted gt-legend" }, [h("i", { className: "gt-key is-crit" }), T("Critical path"), h("i", { className: "gt-key" }), T("Has float"), h("i", { className: "gt-key is-sum" }), T("Phase")]), h("span", { className: "gt-hint small muted" }, ["✥ " + T("Drag a bar to move it. Slide its left or right end to shorten or extend it")]), zoomSel, view.undo ? TK.btn("↶ " + T("Undo"), function() {
        if (view.undo) view.undo();
      }, "btn btn-secondary btn-sm") : null, TK.btn("+ " + T("Add activity"), function() {
        var last = acts[acts.length - 1];
        var a = { id: TK.uid(), code: "A" + (1e3 + acts.length * 10), name: T("New activity"), cat: "General", hours: 0, sub: 0, crew: 2, dur: 3, preds: [], weather: false, supply: false };
        var prev = acts.filter(function(x) {
          return !x.milestone;
        }).slice(-1)[0];
        if (prev) {
          a.preds.push({ id: prev.id, lag: 0 });
          a.cat = prev.cat;
        }
        acts.splice(acts.length - 1, 0, a);
        if (last && last.milestone) last.preds.push({ id: a.id, lag: 0 });
        view.sel = a.id;
        view.side = "edit";
        s.sim = null;
        save();
        draw();
      })])]));
      var rows = [], groups = {};
      acts.forEach(function(a) {
        if (!a.milestone) (groups[phaseOf(a)] || (groups[phaseOf(a)] = [])).push(a);
      });
      var ms = acts.filter(function(a) {
        return a.milestone;
      });
      if (ms[0]) rows.push({ kind: "ms", a: ms[0], no: "" });
      var gn = 0;
      Object.keys(groups).map(Number).sort(function(x, y) {
        return x - y;
      }).forEach(function(gi) {
        var list = groups[gi].slice().sort(function(x, y) {
          return c.ES[x.id] - c.ES[y.id] || acts.indexOf(x) - acts.indexOf(y);
        });
        gn++;
        var gs = Math.min.apply(null, list.map(function(a) {
          return c.ES[a.id];
        })), ge = Math.max.apply(null, list.map(function(a) {
          return c.EF[a.id];
        }));
        rows.push({ kind: "group", list, key: gi, no: String(gn), name: gi < PHASES.length ? T(PHASES[gi][0]) : T("Other work"), es: gs, ef: ge, n: list.length, crit: list.some(function(a) {
          return c.LS[a.id] - c.ES[a.id] < 0.01;
        }) });
        if (!view.closed[gi]) list.forEach(function(a, i2) {
          rows.push({ kind: "act", a, no: gn + "." + (i2 + 1) });
        });
      });
      if (ms[1]) rows.push({ kind: "ms", a: ms[ms.length - 1], no: "" });
      var shade = s.sat ? 6 : 5;
      var bg = "linear-gradient(90deg, rgba(29,42,44,.14) 0 1px, transparent 1px " + shade * px + "px, rgba(29,92,90,.07) " + shade * px + "px " + 7 * px + "px)" + (zoom === "day" ? ", linear-gradient(90deg, rgba(29,42,44,.05) 0 1px, transparent 1px)" : "");
      var bgSize = 7 * px + "px 100%" + (zoom === "day" ? ", " + px + "px 100%" : "");
      var laneStyle = "width:" + W + "px;background-image:" + bg + ";background-size:" + bgSize;
      var months = [], weeks = [], days = [];
      for (var i = 0; i < span; i++) {
        var dt = new Date(origin.getTime() + i * DAY), key = dt.getUTCFullYear() * 12 + dt.getUTCMonth();
        if (!months.length || months[months.length - 1].key !== key) months.push({ key, n: 0, d: dt });
        months[months.length - 1].n++;
        if (i % 7 === 0) weeks.push(dt);
        days.push(dt);
      }
      function isoWeek(dt2) {
        var t = new Date(Date.UTC(dt2.getUTCFullYear(), dt2.getUTCMonth(), dt2.getUTCDate() + 3 - (dt2.getUTCDay() + 6) % 7));
        var y1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
        return 1 + Math.round(((t - y1) / DAY - 3 + (y1.getUTCDay() + 6) % 7) / 7);
      }
      var monthRow = h("div", { className: "gt-hrow" }, months.map(function(m) {
        var w = m.n * px, label = w > 70 ? m.d.toLocaleDateString(loc, { timeZone: "UTC", month: "long", year: "numeric" }) : w > 30 ? m.d.toLocaleDateString(loc, { timeZone: "UTC", month: "short" }) : "";
        return h("span", { className: "gt-hcell", style: "width:" + w + "px", text: label });
      }));
      var subRow = zoom === "month" ? null : h("div", { className: "gt-hrow gt-hsub" }, zoom === "day" ? days.map(function(dt2) {
        var wd = dt2.getUTCDay();
        return h("span", { className: "gt-hcell" + (wd === 0 || wd === 6 && !s.sat ? " is-we" : ""), style: "width:" + px + "px", text: String(dt2.getUTCDate()) });
      }) : weeks.map(function(dt2) {
        return h("span", { className: "gt-hcell", style: "width:" + 7 * px + "px", title: dt2.toLocaleDateString(loc, { timeZone: "UTC", month: "short", day: "numeric" }), text: String(isoWeek(dt2)) });
      }));
      var head = h("div", { className: "gt-row gt-head" }, [h("div", { className: "gt-left" }, [h("span", { className: "gt-no", text: "#" }), h("span", { className: "gt-name", text: T("Activity") }), h("span", { className: "gt-days", text: T("Days") }), h("span", { className: "gt-stat", text: T("Float") })]), h("div", { className: "gt-lane gt-hlane", style: "width:" + W + "px" }, [monthRow, subRow])]);
      function baseBar(b) {
        var i0 = Math.round((Date.parse(b[0] + "T00:00:00Z") - origin.getTime()) / DAY), i1 = Math.round((Date.parse(b[1] + "T00:00:00Z") - origin.getTime()) / DAY);
        return h("span", { className: "gt-base", style: "left:" + i0 * px + "px;width:" + Math.max(px * 0.6, (i1 - i0 + 1) * px) + "px", title: T("Baseline") + ": " + fmt(/* @__PURE__ */ new Date(b[0] + "T00:00:00Z")) + " → " + fmt(/* @__PURE__ */ new Date(b[1] + "T00:00:00Z")) });
      }
      function marks(list) {
        return (list || []).map(function(mk) {
          var i0 = Math.round((Date.parse(mk.date + "T00:00:00Z") - origin.getTime()) / DAY);
          if (i0 > span + 7) return null;
          return h("span", { className: "gt-mk is-" + mk.cls, style: "left:" + (Math.max(0, i0) * px + px / 2) + "px", title: mk.title, text: mk.cls === "due" || mk.cls === "over" ? "○" : "◆" });
        }).filter(Boolean);
      }
      var perWork = px * 7 / (s.sat ? 6 : 5);
      function setDur(a, n) {
        n = Math.max(1, Math.min(999, Math.round(n)));
        if (n === a.dur) return;
        var snap = snapshot();
        a.dur = n;
        view.undo = function() {
          restore(snap);
          view.undo = null;
          s.sim = null;
          save();
          draw();
        };
        s.sim = null;
        save();
        draw();
      }
      function gripL(a, es) {
        var g = h("span", { className: "gt-grip is-left", tabindex: "0", role: "slider", "aria-label": T("Change the start of") + " " + a.name, title: T("Drag to start it earlier or later") });
        g.addEventListener("click", function(e) {
          e.stopPropagation();
        });
        function apply(dd) {
          var minD = -Math.floor(es + 1e-9);
          dd = Math.max(minD, Math.min(a.dur - 1, dd));
          if (!dd) return;
          var snap = snapshot();
          a.preds.forEach(function(p) {
            p.lag = (TK.num(p.lag) || 0) + dd;
          });
          a.dur -= dd;
          try {
            order(acts);
          } catch (er) {
            restore(snap);
            draw();
            return;
          }
          view.undo = function() {
            restore(snap);
            view.undo = null;
            s.sim = null;
            save();
            draw();
          };
          s.sim = null;
          save();
          draw();
        }
        g.addEventListener("keydown", function(e) {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            e.stopPropagation();
            apply(e.key === "ArrowRight" ? 1 : -1);
          } else e.stopPropagation();
        });
        g.addEventListener("pointerdown", function(e) {
          e.preventDefault();
          e.stopPropagation();
          var x0 = e.clientX, bar = g.parentNode, w0 = bar.getBoundingClientRect().width, l0 = parseFloat(bar.style.left) || 0, dd = 0;
          try {
            g.setPointerCapture(e.pointerId);
          } catch (err) {
          }
          bar.classList.add("is-drag");
          var last = null, self = {};
          self[a.id] = 1;
          function mv(ev) {
            dd = Math.max(-Math.floor(es + 1e-9), Math.min(a.dur - 1, Math.round((ev.clientX - x0) / perWork)));
            if (dd === last) return;
            last = dd;
            var rr = dd ? ripple(function() {
              a.preds.forEach(function(p) {
                p.lag = (TK.num(p.lag) || 0) + dd;
              });
              a.dur -= dd;
            }, bar, self) : ripple(function() {
            }, bar, self);
            bar.style.left = l0 + dd * perWork + "px";
            bar.style.width = Math.max(px * 0.6, w0 - dd * perWork) + "px";
            bar.setAttribute("data-shift", rippleText(a.dur - dd + " " + T("work days"), rr));
          }
          function up() {
            g.removeEventListener("pointermove", mv);
            g.removeEventListener("pointerup", up);
            g.removeEventListener("pointercancel", up);
            bar.classList.remove("is-drag");
            bar.removeAttribute("data-shift");
            if (dd) apply(dd);
            else draw();
          }
          g.addEventListener("pointermove", mv);
          g.addEventListener("pointerup", up);
          g.addEventListener("pointercancel", up);
        });
        return g;
      }
      function grip(a, es) {
        var g = h("span", { className: "gt-grip", tabindex: "0", role: "slider", "aria-label": T("Change the length of") + " " + a.name, "aria-valuenow": String(a.dur), title: T("Drag to make it longer or shorter") });
        g.addEventListener("click", function(e) {
          e.stopPropagation();
        });
        g.addEventListener("keydown", function(e) {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            e.stopPropagation();
            setDur(a, a.dur + (e.key === "ArrowRight" ? 1 : -1));
          } else e.stopPropagation();
        });
        g.addEventListener("pointerdown", function(e) {
          e.preventDefault();
          e.stopPropagation();
          var x0 = e.clientX, bar = g.parentNode, w0 = bar.getBoundingClientRect().width, n = a.dur;
          try {
            g.setPointerCapture(e.pointerId);
          } catch (err) {
          }
          bar.classList.add("is-drag");
          var last = null, self = {};
          self[a.id] = 1;
          function mv(ev) {
            n = Math.max(1, a.dur + Math.round((ev.clientX - x0) / perWork));
            if (n === last) return;
            last = n;
            var rr = ripple(function() {
              a.dur = n;
            }, bar, self);
            bar.style.width = Math.max(px * 0.6, w0 + (n - a.dur) * perWork) + "px";
            bar.title = n + " " + T("work days");
            bar.setAttribute("data-shift", rippleText(n + " " + T("work days"), rr));
          }
          function up() {
            g.removeEventListener("pointermove", mv);
            g.removeEventListener("pointerup", up);
            g.removeEventListener("pointercancel", up);
            bar.classList.remove("is-drag");
            bar.removeAttribute("data-shift");
            setDur(a, n);
            if (n === a.dur) draw();
          }
          g.addEventListener("pointermove", mv);
          g.addEventListener("pointerup", up);
          g.addEventListener("pointercancel", up);
        });
        return g;
      }
      function snapshot() {
        return acts.map(function(x) {
          return JSON.stringify({ p: x.preds, d: x.dur });
        });
      }
      function restore(snap) {
        acts.forEach(function(x, i2) {
          var o = JSON.parse(snap[i2]);
          x.preds = o.p;
          x.dur = o.d;
        });
      }
      function shiftBy(list, d2) {
        var ids = {};
        list.forEach(function(x) {
          ids[x.id] = 1;
        });
        list.forEach(function(x) {
          if (x.preds.some(function(p) {
            return ids[p.id];
          })) return;
          x.preds.forEach(function(p) {
            p.lag = (TK.num(p.lag) || 0) + d2;
          });
        });
      }
      function moveBar(bar, list, es0) {
        bar.classList.add("is-movable");
        bar.addEventListener("pointerdown", function(e) {
          if (e.button > 0 || e.target.classList && e.target.classList.contains("gt-grip")) return;
          var x0 = e.clientX, moved = false, d2 = 0, last = 0, self = {}, minD = -Math.floor(Math.min.apply(null, list.map(function(x) {
            return c.ES[x.id];
          })) + 1e-9);
          try {
            bar.setPointerCapture(e.pointerId);
          } catch (err) {
          }
          function mv(ev) {
            var dx = ev.clientX - x0;
            if (!moved && Math.abs(dx) < 5) return;
            moved = true;
            bar.classList.add("is-moving");
            d2 = Math.max(minD, Math.round(dx / perWork));
            bar.style.transform = "translateX(" + d2 * perWork + "px)";
            if (d2 === last) return;
            last = d2;
            list.forEach(function(x) {
              self[x.id] = 1;
            });
            var dd = d2, rr = ripple(function() {
              shiftBy(list, dd);
            }, bar, self);
            bar.setAttribute("data-shift", d2 === 0 ? "" : rippleText((d2 > 0 ? "+" : "") + d2 + " " + T(Math.abs(d2) === 1 ? "day" : "days"), rr));
          }
          function up(ev) {
            bar.removeEventListener("pointermove", mv);
            bar.removeEventListener("pointerup", up);
            bar.removeEventListener("pointercancel", up);
            if (!moved) return;
            bar.classList.remove("is-moving");
            bar.style.transform = "";
            bar.removeAttribute("data-shift");
            bar.addEventListener("click", function(c2) {
              c2.stopPropagation();
            }, { once: true, capture: true });
            if (!d2 || ev.type === "pointercancel") {
              draw();
              return;
            }
            var snap = snapshot();
            shiftBy(list, d2);
            try {
              order(acts);
            } catch (er) {
              restore(snap);
              TK.toast(T("That would make a loop: two activities waiting for each other."), "error");
              draw();
              return;
            }
            view.undo = function() {
              restore(snap);
              view.undo = null;
              s.sim = null;
              save();
              draw();
            };
            s.sim = null;
            save();
            draw();
          }
          bar.addEventListener("pointermove", mv);
          bar.addEventListener("pointerup", up);
          bar.addEventListener("pointercancel", up);
        });
        return bar;
      }
      var body2 = h("div", { className: "gt-body" });
      rows.forEach(function(r) {
        var left, bar = null;
        if (r.kind === "group") {
          var open = !view.closed[r.key];
          left = h("div", { className: "gt-left" }, [h("span", { className: "gt-no", text: r.no }), h("button", { type: "button", className: "gt-name gt-gname", "aria-expanded": String(open), onclick: function() {
            view.closed[r.key] = open;
            draw();
          } }, [h("span", { className: "gt-caret", "aria-hidden": "true", text: open ? "▾" : "▸" }), r.name]), h("span", { className: "gt-days", text: String(Math.ceil(r.ef - r.es)) }), h("span", { className: "gt-stat", text: r.n + "" })]);
          bar = moveBar(h("span", { className: "gt-bar is-sum" + (r.crit ? " has-crit" : ""), style: "left:" + xStart(r.es) + "px;width:" + Math.max(px, xEnd(r.ef) - xStart(r.es)) + "px", title: r.name + "\n" + T("Drag to move the whole phase") }), r.list, r.es);
        } else {
          var a = r.a, es = c.ES[a.id], ef = c.EF[a.id], fl = Math.round((c.LS[a.id] - es) * 10) / 10, crit = fl < 0.01;
          var first = r === rows[0];
          var dStart = a.milestone && !first ? dayDate(Math.max(0, Math.ceil(es) - 1), s) : dayDate(Math.floor(es), s), dEnd = a.milestone ? dStart : dayDate(Math.max(0, Math.ceil(ef) - 1), s);
          var tip = a.code + " · " + a.name + "\n" + fmt(dStart) + (a.milestone ? "" : " → " + fmt(dEnd)) + (a.milestone ? "" : " · " + a.dur + " " + T("work days")) + (crit ? " · " + T("critical") : " · " + T("float") + " " + fl + " d");
          left = h("div", { className: "gt-left" }, [h("span", { className: "gt-no", text: r.no || "◆" }), h("span", { className: "gt-name", "data-no-translate": "", title: a.note ? T("From the BOQ:") + " " + a.note : a.name }, [a.name, a.weather ? h("span", { className: "gt-flag", title: T("Outdoor work: rain days can stretch it"), text: " ☂" }) : null, a.supply ? h("span", { className: "gt-flag", title: T("Waits on a delivery that can be late"), text: " 🚚" }) : null]), h("span", { className: "gt-days", text: a.milestone ? "0" : String(a.dur) }), h("span", { className: "gt-stat" + (crit ? " is-crit" : ""), text: crit ? T("critical") : fl + " d" })]);
          bar = a.milestone ? h("span", { className: "gt-ms", style: "left:" + (first ? xStart(es) : xEnd(es)) + "px", title: tip }) : moveBar(h("span", { className: "gt-bar" + (crit ? " is-crit" : ""), style: "left:" + xStart(es) + "px;width:" + Math.max(px * 0.6, xEnd(ef) - xStart(es)) + "px", title: tip + "\n" + T("Drag to move it. Drag its end to make it longer or shorter.") }, [gripL(a, es), grip(a, es)]), [a], es);
        }
        if (r.kind === "group") els.groups.push({ node: bar, list: r.list });
        else if (bar) els.act[r.a.id] = { node: bar, ms: !!r.a.milestone, first: r === rows[0] };
        var row = h("div", { className: "gt-row gt-r-" + r.kind + (r.a && view.sel === r.a.id ? " is-sel" : ""), role: r.a ? "button" : null, tabindex: r.a ? "0" : null, "aria-label": r.a ? T("Edit") + " " + r.a.name : null }, [left, h("div", { className: "gt-lane", style: laneStyle }, [P && r.a && r.a.base && !r.a.milestone ? baseBar(r.a.base) : null, bar].concat(P && r.a && opts.markers ? marks(opts.markers(r.a)) : []))]);
        if (r.a) {
          var pick = function() {
            view.sel = r.a.id;
            view.side = "edit";
            draw();
          };
          row.addEventListener("click", pick);
          row.addEventListener("keydown", function(e) {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              pick();
            }
          });
        }
        body2.appendChild(row);
      });
      var today = /* @__PURE__ */ new Date();
      today = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
      var tIdx = Math.round((today.getTime() - origin.getTime()) / DAY);
      if (tIdx >= 0 && tIdx < span) body2.appendChild(h("span", { className: "gt-today", style: "left:calc(var(--gt-left) + " + (tIdx * px + px / 2) + "px)", title: T("Today") }));
      var scroller = h("div", { className: "gt" }, [head, body2]);
      gantt.appendChild(scroller);
      if (view.scroll) setTimeout(function() {
        scroller.scrollLeft = view.scroll[0];
        scroller.scrollTop = view.scroll[1];
      }, 0);
      scroller.addEventListener("scroll", function() {
        view.scroll = [scroller.scrollLeft, scroller.scrollTop];
      }, { passive: true });
    }
    function drawEdit(acts, c) {
      var a = acts.filter(function(x) {
        return x.id === view.sel;
      })[0];
      if (!a) {
        view.side = null;
        return;
      }
      var byId = {}, codeOf = {};
      acts.forEach(function(x) {
        byId[x.id] = x;
        codeOf[x.code] = x;
      });
      var es = c.ES[a.id], ef = c.EF[a.id], fl = Math.round((c.LS[a.id] - es) * 10) / 10;
      risk.appendChild(h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: T("Activity") }), h("div", { className: "tk-card-actions" }, [h("button", { type: "button", className: "tk-x", "aria-label": T("Close"), text: "×", onclick: function() {
        view.side = null;
        view.sel = null;
        draw();
      } })])]));
      var name = h("input", { type: "text", value: a.name, className: "tk-filter", "aria-label": T("Activity name"), "data-no-translate": "" });
      name.addEventListener("change", function() {
        a.name = name.value.trim() || a.name;
        save();
        draw();
      });
      function numIn(val, lab, fn) {
        var i = h("input", { type: "number", min: "1", max: "999", value: val, className: "tk-sch-num", "aria-label": T(lab) });
        i.addEventListener("change", function() {
          fn(Math.max(1, Math.round(TK.num(i.value)) || 1));
          s.sim = null;
          save();
          draw();
        });
        return i;
      }
      var after = h("input", { type: "text", className: "tk-filter", value: a.preds.map(function(p) {
        return byId[p.id] ? byId[p.id].code + (TK.num(p.lag) ? (TK.num(p.lag) > 0 ? "+" : "") + TK.num(p.lag) : "") : "";
      }).filter(Boolean).join(", "), "aria-label": T("Starts after (activity codes, +days of lag)"), "data-no-translate": "" });
      after.addEventListener("change", function() {
        var list = [], bad = [];
        after.value.split(/[,\s]+/).filter(Boolean).forEach(function(tok) {
          var m = tok.toUpperCase().match(/^(A\d+)(?:([+-]\d+))?$/), p = m && codeOf[m[1]];
          if (p && p !== a) list.push({ id: p.id, lag: m[2] ? +m[2] : 0 });
          else bad.push(tok);
        });
        var old = a.preds;
        a.preds = list;
        try {
          order(acts);
        } catch (e) {
          a.preds = old;
          TK.toast(T("That would make a loop: two activities waiting for each other."), "error");
          draw();
          return;
        }
        if (bad.length) TK.toast(T("Not found:") + " " + bad.join(", "), "error");
        s.sim = null;
        save();
        draw();
      });
      function check(key, label) {
        var i = h("input", { type: "checkbox", checked: !!a[key] });
        i.addEventListener("change", function() {
          a[key] = i.checked;
          s.sim = null;
          save();
          draw();
        });
        return h("label", { className: "tk-check" }, [i, h("span", { text: T(label) })]);
      }
      var dStart = dayDate(Math.floor(es), s), dEnd = dayDate(Math.max(0, Math.ceil(ef) - 1), s);
      risk.appendChild(h("div", { className: "gt-edit" }, [h("p", { className: "small muted", style: "margin:0" }, [h("b", { text: a.code }), " · " + fmt(dStart) + (a.milestone ? "" : " → " + fmt(dEnd)) + " · ", h("span", { className: fl < 0.01 ? "tk-late-text" : "", text: fl < 0.01 ? T("critical") : T("float") + " " + fl + " d" })]), h("label", { className: "gt-f" }, [h("span", { className: "small", text: T("Activity name") }), name]), a.milestone ? null : h("div", { className: "gt-f2" }, [h("label", { className: "gt-f" }, [h("span", { className: "small", text: T("Crew size") }), numIn(a.crew, "Crew size", function(n) {
        a.crew = n;
        if (a.hours || a.sub) a.dur = Math.max(1, Math.ceil(a.hours / (n * (TK.num(s.hpd) || 8)) + (a.sub ? a.sub / SUB_PER_DAY : 0) - 1e-9));
      })]), h("label", { className: "gt-f" }, [h("span", { className: "small", text: T("Days") }), h("span", { className: "gt-step" }, [h("button", { type: "button", className: "btn btn-sm", "aria-label": T("One day shorter"), text: "−", disabled: a.dur <= 1 ? "disabled" : null, onclick: function(e) {
        e.preventDefault();
        a.dur = Math.max(1, a.dur - 1);
        s.sim = null;
        save();
        draw();
      } }), numIn(a.dur, "Duration in work days", function(n) {
        a.dur = n;
      }), h("button", { type: "button", className: "btn btn-sm", "aria-label": T("One day longer"), text: "+", onclick: function(e) {
        e.preventDefault();
        a.dur = Math.min(999, a.dur + 1);
        s.sim = null;
        save();
        draw();
      } })])])]), h("label", { className: "gt-f" }, [h("span", { className: "small", text: T("Starts after (activity codes, +days of lag)") }), after]), h("details", { className: "gt-codes small" }, [h("summary", { text: T("Activity codes") }), h("ul", { "data-no-translate": "" }, acts.filter(function(x) {
        return x !== a;
      }).map(function(x) {
        return h("li", {}, [h("b", { text: x.code }), " " + x.name]);
      }))]), a.milestone ? null : check("weather", "Outdoor work (rain days can stretch it)"), a.milestone ? null : check("supply", "Waits on a delivery that can be late"), a.hours || a.sub ? h("p", { className: "small muted", style: "margin:0" }, [T("From the estimate:") + " " + (a.hours ? a.hours + " " + T("labor hours") : "") + (a.hours && a.sub ? " · " : "") + (a.sub ? TK.money(a.sub, false) + " " + T("subcontract") : "")]) : null, a.note ? h("p", { className: "small muted", style: "margin:0", "data-no-translate": "", text: T("From the BOQ:") + " " + a.note }) : null, a.milestone ? null : h("div", { className: "tk-add-row", style: "margin:4px 0 0" }, [TK.btn("Remove activity", function() {
        if (!window.confirm(T("Remove this activity?"))) return;
        acts.forEach(function(x) {
          var i = x.preds.map(function(p) {
            return p.id;
          }).indexOf(a.id);
          if (i !== -1) {
            x.preds.splice(i, 1);
            a.preds.forEach(function(p) {
              if (!x.preds.some(function(q) {
                return q.id === p.id;
              })) x.preds.push({ id: p.id, lag: 0 });
            });
          }
        });
        acts.splice(acts.indexOf(a), 1);
        view.sel = null;
        view.side = null;
        s.sim = null;
        save();
        draw();
      }, "btn-link")])]));
    }
    function drawRisk(acts, c, targetN) {
      var r = s.risk;
      function num(key, label, min, max, suffix) {
        var i = h("input", { type: "number", min: String(min), max: String(max), value: r[key], className: "tk-sch-num", "aria-label": T(label) });
        i.addEventListener("change", function() {
          r[key] = Math.max(min, Math.min(max, TK.num(i.value)));
          save();
        });
        return h("label", { className: "tk-sch-risk-f" }, [h("span", { className: "small", text: T(label) }), h("span", {}, [i, suffix ? " " + T(suffix) : ""])]);
      }
      var out = h("div", { "aria-live": "polite" });
      var runBtn = TK.btn("▶ " + T("Simulate schedule"), function() {
        if (!c) return;
        runBtn.disabled = true;
        runBtn.textContent = T("Simulating…");
        runSim();
      }, "btn btn-primary btn-sm");
      risk.appendChild(h("div", { className: "tk-card-bar" }, [h("h3", { className: "tk-card-title", text: T("Risk simulation") }), h("div", { className: "tk-card-actions" }, [runBtn, h("button", { type: "button", className: "tk-x", "aria-label": T("Close"), text: "×", onclick: function() {
        view.side = null;
        draw();
      } })])]));
      risk.appendChild(h("p", { className: "small muted", text: "Simulates the schedule many times, varying crew productivity, adding rain days to outdoor work (☂) and sometimes delaying deliveries (🚚). It shows the chance of finishing on time, realistic finish dates, and which activities really drive the finish." }));
      risk.appendChild(h("div", { className: "tk-sch-risk" }, [num("wetDays", "Bad-weather days a month", 0, 20, "days"), num("best", "Crews up to … faster", 0, 50, "%"), num("worst", "Crews up to … slower", 0, 200, "%"), num("lateChance", "Chance a delivery is late", 0, 100, "%"), num("lateMin", "Late by at least", 0, 60, "work days"), num("lateMax", "Late by at most", 0, 120, "work days")]));
      risk.appendChild(out);
      var sim = s.sim;
      if (!sim) {
        out.appendChild(h("p", { className: "tk-empty", text: 'Press "Simulate schedule" to see the risk.' }));
        return;
      }
      var d50 = dayDate(Math.max(0, Math.ceil(sim.p50) - 1), s), d80 = dayDate(Math.max(0, Math.ceil(sim.p80) - 1), s), d90 = dayDate(Math.max(0, Math.ceil(sim.p90) - 1), s);
      var detD = dayDate(Math.max(0, Math.ceil(sim.det) - 1), s);
      var chanceDet = Object.keys(sim.hist).reduce(function(a, k) {
        return a + (+k <= Math.ceil(sim.det) ? sim.hist[k] : 0);
      }, 0) / sim.runs;
      out.appendChild(h("div", { className: "tk-stats" }, [sim.onTime !== null && sim.onTime !== void 0 ? TK.stat("Chance of meeting the target", pctTxt(sim.onTime), fmt(/* @__PURE__ */ new Date(sim.target + "T00:00:00Z")), sim.onTime < 0.5 ? "tk-stat-bad" : "") : TK.stat("Chance of meeting the plan", pctTxt(chanceDet), fmt(detD), chanceDet < 0.5 ? "tk-stat-bad" : ""), TK.stat("Likely finish (P50)", fmt(d50), T("half the runs finish by then")), TK.stat("Safe finish (P80)", fmt(d80), T("8 in 10 runs finish by then")), TK.stat("Cautious finish (P90)", fmt(d90), Math.ceil(sim.p90 - sim.det) + " " + T("work days after the plan"))]));
      var keys = Object.keys(sim.hist).map(Number).sort(function(a, b) {
        return a - b;
      });
      var maxN = Math.max.apply(null, keys.map(function(k) {
        return sim.hist[k];
      }));
      var tgt = sim.target ? workdaysBetween(s.start, sim.target, s) : Math.ceil(sim.det);
      out.appendChild(h("figure", { className: "tk-sch-hist" }, [h("figcaption", { className: "small", text: T(sim.target ? "Simulated finish dates (green = on or before the target)" : "Simulated finish dates (green = on or before the plan)") }), h("div", { className: "tk-sch-hbars", role: "img", "aria-label": T("Simulated finish dates") }, keys.map(function(k) {
        return h("span", { className: "tk-sch-hbar" + (k <= tgt ? " is-ok" : ""), style: "height:" + Math.max(3, sim.hist[k] / maxN * 100) + "%", title: fmt(dayDate(Math.max(0, k - 1), s)) + ": " + sim.hist[k] + " " + T("runs") });
      })), h("div", { className: "tk-sch-haxis small muted" }, [h("span", { text: fmt(dayDate(Math.max(0, keys[0] - 1), s)) }), h("span", { text: fmt(dayDate(Math.max(0, keys[keys.length - 1] - 1), s)) })])]));
      var det = {};
      if (c) acts.forEach(function(a) {
        det[a.id] = c.LS[a.id] - c.ES[a.id] < 0.01;
      });
      var byId = {};
      acts.forEach(function(a) {
        byId[a.id] = a;
      });
      var rows = sim.crit.filter(function(x) {
        return byId[x.id] && !byId[x.id].milestone;
      }).sort(function(a, b) {
        return b.pct - a.pct;
      });
      var hidden = rows.filter(function(x) {
        return x.pct >= 30 && !det[x.id];
      });
      var notReally = rows.filter(function(x) {
        return det[x.id] && x.pct < 50;
      });
      var note = [];
      if (hidden.length) note.push(T("Not on your planned critical path, but critical in many runs:") + " " + hidden.map(function(x) {
        return byId[x.id].code + " " + byId[x.id].name + " (" + x.pct + "%)";
      }).join("; ") + ".");
      if (notReally.length) note.push(T("On your planned critical path, but critical in fewer than half the runs:") + " " + notReally.map(function(x) {
        return byId[x.id].code + " (" + x.pct + "%)";
      }).join(", ") + ".");
      if (note.length) out.appendChild(h("div", { className: "tk-tip" }, note.map(function(n) {
        return h("p", { style: "margin:0 0 4px", "data-no-translate": "", text: n });
      })));
      var tbl = h("table", { className: "tk-table" }, [h("thead", {}, [h("tr", {}, ["Activity", "Critical in", "Planned critical path"].map(function(x) {
        return h("th", { text: T(x) });
      }))])]);
      var tb = h("tbody");
      rows.slice(0, 12).forEach(function(x) {
        var a = byId[x.id];
        tb.appendChild(h("tr", {}, [h("td", { "data-no-translate": "", text: a.code + " · " + a.name }), h("td", {}, [h("span", { className: "tk-sch-crit" }, [h("span", { style: "width:" + x.pct + "%" })]), " " + x.pct + "%"]), h("td", { text: det[x.id] ? "✓" : "—" })]));
      });
      tbl.appendChild(tb);
      out.appendChild(h("div", { className: "tk-table-wrap" }, [tbl]));
      out.appendChild(h("p", { className: "small muted", text: T("Simulated") + " " + fmt(new Date(sim.at)) + ". " + T("Run it again after you change the schedule or the risks.") }));
    }
    function runSim() {
      setTimeout(function() {
        var acts = s.acts, c;
        try {
          c = cpm(acts);
        } catch (e) {
          return;
        }
        var targetN = s.target ? workdaysBetween(s.start, s.target, s) : null;
        var res = simulate(acts, s, 5e3);
        var on2 = targetN !== null && targetN >= 0 ? res.ends.filter(function(e) {
          return Math.ceil(e) <= targetN;
        }).length / res.runs : null;
        var hist = {};
        res.ends.forEach(function(e) {
          var k = Math.ceil(e);
          hist[k] = (hist[k] || 0) + 1;
        });
        s.sim = { at: (/* @__PURE__ */ new Date()).toISOString(), runs: res.runs, p10: res.p10, p50: res.p50, p80: res.p80, p90: res.p90, onTime: on2, target: s.target || null, det: c.end, hist, crit: acts.map(function(a) {
          return { id: a.id, pct: Math.round(res.crit[a.id] / res.runs * 1e3) / 10 };
        }) };
        view.side = "risk";
        save();
        draw();
      }, 30);
    }
    function pctTxt(p) {
      return p < 0.01 && p > 0 ? "<1%" : Math.round(p * 100) + "%";
    }
    function downloadCsv(acts, c) {
      var byId = {};
      acts.forEach(function(a) {
        byId[a.id] = a;
      });
      var rows = [["Code", "Activity", "Trade", "Crew", "Labor hours", "Duration (work days)", "Start", "Finish", "Total float (days)", "Critical", "Predecessors"]];
      acts.forEach(function(a) {
        var es = c.ES[a.id], ef = c.EF[a.id], fl = c.LS[a.id] - es;
        rows.push([a.code, a.name, a.cat, a.crew || "", a.hours || "", a.dur, iso(dayDate(Math.floor(es), s)), iso(dayDate(Math.max(0, Math.ceil(ef) - 1), s)), Math.round(fl * 10) / 10, fl < 0.01 ? "Yes" : "No", a.preds.map(function(p) {
          return byId[p.id] ? byId[p.id].code + (TK.num(p.lag) ? "+" + TK.num(p.lag) : "") : "";
        }).filter(Boolean).join(" ")]);
      });
      TK.download((d.project.name || "schedule").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") + "-schedule.csv", TK.csv(rows), "text/csv");
    }
    draw();
  }
  TK.scheduleStep = step;
  TK.scheduleTest = { build, cpm, simulate, xer, dayDate };
})();
