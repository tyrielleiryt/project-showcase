import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function checkoutOrder(refId, staffId, location, items, payment) {
  const { data, error } = await supabase.rpc("checkout_order", { p_ref_id: refId, p_staff_id: staffId, p_location: location, p_items: items, p_payment: payment });
  if (error) {
    if (error.code) return { success: false, error: error.message };
    throw new Error(error.message);
  }
  return data;
}
export async function voidOrderItem(orderItemId, restore) {
  const { data, error } = await supabase.rpc("void_order_item", { p_order_item_id: orderItemId, p_restore: restore });
  if (error) throw new Error(error.message);
  return data;
}
export async function listTodaySales(date, location) {
  let query = supabase.from("orders").select("ref_id, created_at, total_bill, location_id, staff_id, gcash_payment, order_items(id, product_id, qty, total, voided, restored, products(product_name))").eq("order_date", date).order("created_at", { ascending: false });
  if (location) query = query.eq("location_id", location);
  const rows = await withRetry(() => query);
  return (rows ?? []).map((o) => ({ ref_id: o.ref_id, datetime: o.created_at, total: Number(o.total_bill) || 0, location: o.location_id, cashier: o.staff_id, items: (o.order_items ?? []).map((i) => ({ order_item_id: String(i.id), product_name: i.products?.product_name ?? i.product_id, qty: Number(i.qty) || 0, total: Number(i.total) || 0, gcash_payment: o.gcash_payment, voided: i.voided, restored: i.restored })) }));
}
export async function getDailySalesAnalytics(date) {
  const rows = await withRetry(() => supabase.from("orders").select("total_bill").eq("order_date", date));
  const orders = rows ?? [];
  const gross = orders.reduce((sum, o) => sum + (Number(o.total_bill) || 0), 0);
  return { gross, orders: orders.length, average: orders.length ? gross / orders.length : 0 };
}
function orderMinuteOfDay(refId, createdAt, orderDate) {
  const m = /^[A-Za-z]+-(\d{12,13})$/.exec(refId);
  const ms = m ? Number(m[1]) : Date.parse(createdAt);
  if (!Number.isFinite(ms)) return null;
  const ph = new Date(ms + 8 * 3600 * 1e3);
  if (ph.toISOString().slice(0, 10) !== orderDate) return null;
  return ph.getUTCHours() * 60 + ph.getUTCMinutes();
}
export async function getCustomerTraffic(startDate, endDate = startDate) {
  const PAGE = 1e3;
  async function collect(fetchPage) {
    const all = [];
    for (let from = 0; ; from += PAGE) {
      const page = await withRetry(() => fetchPage(from, from + PAGE - 1));
      all.push(...page ?? []);
      if ((page ?? []).length < PAGE) break;
    }
    return all;
  }
  const orderRows = await collect((from, to) => supabase.from("orders").select("ref_id, order_date, created_at").gte("order_date", startDate).lte("order_date", endDate).order("ref_id", { ascending: true }).range(from, to));
  const itemRows = await collect((from, to) => supabase.from("order_items").select("ref_id, qty, total, product_id, products(product_name), orders!inner(order_date)").gte("orders.order_date", startDate).lte("orders.order_date", endDate).eq("voided", false).order("id", { ascending: true }).range(from, to));
  const itemsByOrder = {};
  for (const row of itemRows) {
    (itemsByOrder[row.ref_id] ??= []).push({ product_id: row.product_id, product_name: row.products?.product_name ?? row.product_id, qty: Number(row.qty) || 0, total: Number(row.total) || 0 });
  }
  return { orders: orderRows.map((o) => ({ ref_id: o.ref_id, date: o.order_date, minute: orderMinuteOfDay(o.ref_id, o.created_at, o.order_date), items: itemsByOrder[o.ref_id] ?? [] })) };
}
export async function getLowStockAlerts(date) {
  const days = await withRetry(() => supabase.from("daily_inventory").select("id").eq("date", date));
  const dayIds = (days ?? []).map((d) => d.id);
  if (!dayIds.length) return [];
  const rows = await withRetry(() => supabase.from("daily_inventory_items").select("remaining, inventory_items!inner(item_name, reorder_level)").in("daily_inventory_id", dayIds));
  return (rows ?? []).filter((r) => Number(r.remaining) <= Number(r.inventory_items?.reorder_level ?? 0)).map((r) => ({ item_name: r.inventory_items?.item_name, remaining: Number(r.remaining) || 0 }));
}
export async function getStockDaysRemaining(date) {
  const recentDays = await withRetry(() => supabase.from("daily_inventory").select("id, date").eq("status", "CLOSED").lte("date", date).order("date", { ascending: false }).limit(7));
  const dayIds = (recentDays ?? []).map((d) => d.id);
  const todayDay = await withRetry(() => supabase.from("daily_inventory").select("id").eq("date", date));
  const todayIds = (todayDay ?? []).map((d) => d.id);
  if (!todayIds.length) return [];
  const [historyRows, todayRows] = await Promise.all([dayIds.length ? withRetry(() => supabase.from("daily_inventory_items").select("item_id, qty_added, remaining, inventory_items(item_name, unit)").in("daily_inventory_id", dayIds)) : Promise.resolve([]), withRetry(() => supabase.from("daily_inventory_items").select("item_id, remaining, inventory_items(item_name, unit)").in("daily_inventory_id", todayIds))]);
  const consumption = {};
  for (const row of historyRows ?? []) {
    const c = Number(row.qty_added) - Number(row.remaining);
    consumption[row.item_id] ??= { consumed: 0, days: 0 };
    consumption[row.item_id].consumed += Math.max(0, c);
    consumption[row.item_id].days += 1;
  }
  return (todayRows ?? []).map((row) => {
    const hist = consumption[row.item_id];
    const avgDaily = hist && hist.days ? hist.consumed / hist.days : 0;
    const remaining = Number(row.remaining) || 0;
    const days = avgDaily > 0 ? remaining / avgDaily : Infinity;
    return { name: row.inventory_items?.item_name ?? row.item_id, remaining, unit: row.inventory_items?.unit ?? "", days };
  }).filter((r) => Number.isFinite(r.days)).sort((a, b) => a.days - b.days);
}
export async function getDailySalesReportSummary(date, location) {
  const days = await withRetry(() => supabase.from("daily_inventory").select("id, petty_cash_fund").eq("date", date).eq("location_id", location));
  const day = (days ?? [])[0];
  if (!day) return { success: false, error: "No inventory day found for that date" };
  const [itemRows, orderRows, expenseRows] = await Promise.all([withRetry(() => supabase.from("daily_inventory_items").select("qty_added, remaining, inventory_items(item_name, unit, quantity_per_serving)").eq("daily_inventory_id", day.id)), withRetry(() => supabase.from("orders").select("total_bill, gcash_payment").eq("order_date", date).eq("location_id", location)), withRetry(() => supabase.from("expenses").select("amount").eq("daily_inventory_id", day.id))]);
  const orders = orderRows ?? [];
  const totalSales = orders.reduce((sum, o) => sum + (Number(o.total_bill) || 0), 0);
  const gcashPayment = orders.filter((o) => o.gcash_payment).reduce((sum, o) => sum + (Number(o.total_bill) || 0), 0);
  const cashSales = totalSales - gcashPayment;
  const totalExpenses = (expenseRows ?? []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const pettyCashFund = Number(day.petty_cash_fund) || 0;
  const items = (itemRows ?? []).map((i) => {
    const perServing = Number(i.inventory_items?.quantity_per_serving) || 0;
    return { item_name: i.inventory_items?.item_name, unit: i.inventory_items?.unit ?? "", beginning_stock: Number(i.qty_added) || 0, beginning_yield: (Number(i.qty_added) || 0) * perServing, ending_stock: Number(i.remaining) || 0, ending_yield: (Number(i.remaining) || 0) * perServing };
  });
  return { success: true, petty_cash_fund: pettyCashFund, cash_on_hand: pettyCashFund + cashSales - totalExpenses, total_sales: totalSales, cash_sales: cashSales, gcash_payment: gcashPayment, items };
}
export async function getDayExpenses(date, location) {
  const days = await withRetry(() => supabase.from("daily_inventory").select("id").eq("date", date).eq("location_id", location));
  const day = (days ?? [])[0];
  if (!day) return [];
  const rows = await withRetry(() => supabase.from("expenses").select("description, amount, remarks").eq("daily_inventory_id", day.id));
  return rows ?? [];
}
const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat"];
function getBusinessWeeks(month) {
  const [year, mo] = month.split("-").map(Number);
  const monthIndex = mo - 1;
  const weeks = [];
  const cursor = new Date(year, monthIndex, 1);
  const offset = (1 - cursor.getDay() + 7) % 7;
  cursor.setDate(cursor.getDate() + offset);
  while (cursor.getMonth() === monthIndex) {
    const start = new Date(cursor);
    const end = new Date(cursor);
    end.setDate(end.getDate() + 5);
    weeks.push({ start, end });
    cursor.setDate(cursor.getDate() + 7);
  }
  return weeks;
}
function fmtLocalDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
async function getPayrollWeeks(month, location) {
  const weeks = getBusinessWeeks(month);
  if (!weeks.length) return [];
  const weekDayDates = weeks.map((w) => DAY_KEYS.map((_, i) => {
    const d = new Date(w.start);
    d.setDate(d.getDate() + i);
    return fmtLocalDate(d);
  }));
  const weekStartStrs = weeks.map((w) => fmtLocalDate(w.start));
  const rangeStart = weekStartStrs[0];
  const rangeEnd = fmtLocalDate(weeks[weeks.length - 1].end);
  const staffRows = await withRetry(() => supabase.from("staff").select("staff_id, first_name, last_name, rate").eq("location_id", location).eq("active", true).order("last_name"));
  const staffList = staffRows ?? [];
  const staffIds = staffList.map((s) => s.staff_id);
  const [attendanceRows, deductionRows] = await Promise.all([staffIds.length ? withRetry(() => supabase.from("attendance_records").select("staff_id, date, clock_in_time").in("staff_id", staffIds).gte("date", rangeStart).lte("date", rangeEnd)) : Promise.resolve([]), withRetry(() => supabase.from("payroll_deductions").select("deduction_id, week_start_date, staff_id, amount, notes").eq("location_id", location).in("week_start_date", weekStartStrs))]);
  const workedByStaff = {};
  for (const a of attendanceRows ?? []) {
    if (!a.clock_in_time) continue;
    (workedByStaff[a.staff_id] ??= /* @__PURE__ */ new Set()).add(a.date);
  }
  const staffMap = {};
  for (const s of staffList) staffMap[s.staff_id] = s;
  const deductionsByWeek = {};
  for (const dd of deductionRows ?? []) {
    const staff = staffMap[dd.staff_id];
    (deductionsByWeek[dd.week_start_date] ??= []).push({ deduction_id: dd.deduction_id, staff_id: dd.staff_id, first_name: staff?.first_name ?? "", last_name: staff?.last_name ?? "", amount: Number(dd.amount) || 0, notes: dd.notes ?? "" });
  }
  return weeks.map((w, wi) => {
    const dayDates = weekDayDates[wi];
    const weekStartStr = weekStartStrs[wi];
    const rows = staffList.map((s) => {
      const worked = workedByStaff[s.staff_id] ?? /* @__PURE__ */ new Set();
      const row = { staff_id: s.staff_id, first_name: s.first_name, last_name: s.last_name, rate: Number(s.rate) || 0 };
      let daysWorked = 0;
      DAY_KEYS.forEach((k, i) => {
        const didWork = worked.has(dayDates[i]);
        row[k] = didWork;
        if (didWork) daysWorked++;
      });
      row.weekly_total = row.rate * daysWorked;
      return row;
    });
    return { week_start_date: weekStartStr, rows, deductions: deductionsByWeek[weekStartStr] || [] };
  });
}
export async function addPayrollDeduction(weekStartDate, location, staffId, amount, notes) {
  const deduction_id = `PRDD-${Date.now()}`;
  const saved = await withRetry(() => supabase.from("payroll_deductions").insert({ deduction_id, week_start_date: weekStartDate, location_id: location, staff_id: staffId, amount, notes }).select().single());
  if (!saved) throw new Error("Supabase insert returned no row");
  return saved;
}
export async function deletePayrollDeduction(deductionId) {
  await withRetry(() => supabase.from("payroll_deductions").delete().eq("deduction_id", deductionId));
}
export async function getSalesExpensesMonth(month, location) {
  const monthStart = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const nextMonthStart = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const days = await withRetry(() => supabase.from("daily_inventory").select("id, date, status, petty_cash_fund").eq("location_id", location).gte("date", monthStart).lt("date", nextMonthStart).order("date", { ascending: true }));
  const dayRows = days ?? [];
  if (!dayRows.length) {
    return { success: true, month, location, days: [], payroll_weeks: await getPayrollWeeks(month, location) };
  }
  const dayIds = dayRows.map((d) => d.id);
  const [orderRows, expenseRows, payrollWeeks] = await Promise.all([withRetry(() => supabase.from("orders").select("order_date, total_bill, gcash_payment").eq("location_id", location).gte("order_date", monthStart).lt("order_date", nextMonthStart)), withRetry(() => supabase.from("expenses").select("daily_inventory_id, description, amount, remarks").in("daily_inventory_id", dayIds)), getPayrollWeeks(month, location)]);
  const salesByDate = {};
  for (const o of orderRows ?? []) {
    salesByDate[o.order_date] ??= { cash: 0, gcash: 0 };
    if (o.gcash_payment) salesByDate[o.order_date].gcash += Number(o.total_bill) || 0;
    else salesByDate[o.order_date].cash += Number(o.total_bill) || 0;
  }
  const expensesByDayId = {};
  for (const e of expenseRows ?? []) {
    (expensesByDayId[e.daily_inventory_id] ??= []).push({ description: e.description, amount: Number(e.amount) || 0, remarks: e.remarks });
  }
  const dayResults = dayRows.map((d) => {
    const sales = salesByDate[d.date] || { cash: 0, gcash: 0 };
    const expenses = expensesByDayId[d.id] || [];
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const pettyCashFund = Number(d.petty_cash_fund) || 0;
    return { date: d.date, daily_id: d.id, status: d.status, cash_sales: sales.cash, gcash_sales: sales.gcash, petty_cash_fund: pettyCashFund, total_expenses: totalExpenses, remaining_petty_cash: pettyCashFund - totalExpenses, expenses };
  });
  return { success: true, month, location, days: dayResults, payroll_weeks: payrollWeeks };
}
export async function recordFailedCheckout(refId, staffId, location, items, payment, error) {
  const { error: rpcErr } = await supabase.rpc("record_failed_checkout", { p_ref_id: refId, p_staff_id: staffId, p_location: location, p_items: items, p_payment: payment, p_error: error });
  if (rpcErr) throw new Error(rpcErr.message);
}
export async function listUnresolvedFailedCheckouts() {
  const rows = await withRetry(() => supabase.from("failed_checkout_attempts").select("*").eq("resolved", false).order("created_at", { ascending: false }));
  return rows ?? [];
}
export async function resolveFailedCheckout(id, resolvedBy) {
  const { error } = await supabase.rpc("resolve_failed_checkout", { p_id: id, p_resolved_by: resolvedBy });
  if (error) throw new Error(error.message);
}
