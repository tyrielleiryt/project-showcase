import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listDailyInventoryDays({ limit, offset }) {
  const rows = await withRetry(() => supabase.from("daily_inventory").select("*").order("date", { ascending: false }).range(offset, offset + limit));
  const page = rows ?? [];
  const mapped = page.map((r) => ({ ...r, location: r.location_id }));
  return { rows: mapped.slice(0, limit), hasMore: mapped.length > limit };
}
export async function getDailyInventoryItems(date, location) {
  const days = await withRetry(() => supabase.from("daily_inventory").select("id, status").eq("date", date).eq("location_id", location));
  const day = (days ?? [])[0];
  if (!day) return { status: null, items: [] };
  const rows = await withRetry(() => supabase.from("daily_inventory_items").select("item_id, qty_added, remaining, inventory_items(item_name)").eq("daily_inventory_id", day.id));
  const items = (rows ?? []).map((r) => ({ item_id: r.item_id, item_name: r.inventory_items?.item_name ?? r.item_id, qty_added: Number(r.qty_added) || 0, remaining: Number(r.remaining) || 0 }));
  return { status: day.status, items };
}
export async function startInventoryDay(date, location, createdBy, carryItems) {
  const { data, error } = await supabase.rpc("start_inventory_day", { p_date: date, p_location: location, p_created_by: createdBy, p_carry_items: carryItems && carryItems.length ? carryItems : null });
  if (error) throw new Error(error.message);
  return data;
}
export async function closeInventoryDay(date, location) {
  const { data, error } = await supabase.rpc("close_inventory_day", { p_date: date, p_location: location });
  if (error) throw new Error(error.message);
  return data;
}
export async function addDailyInventory(date, location, createdBy, items) {
  const { data, error } = await supabase.rpc("add_daily_inventory", { p_date: date, p_location: location, p_created_by: createdBy, p_items: items });
  if (error) throw new Error(error.message);
  return data;
}
export async function getPettyCashSummary(date, location) {
  const days = await withRetry(() => supabase.from("daily_inventory").select("id, petty_cash_fund").eq("date", date).eq("location_id", location));
  const day = (days ?? [])[0];
  if (!day) return { success: false, error: "No inventory day found for today" };
  const expenseRows = await withRetry(() => supabase.from("expenses").select("id, description, amount, remarks").eq("daily_inventory_id", day.id));
  const expenses = expenseRows ?? [];
  const totalExpenses = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  return { success: true, daily_id: day.id, petty_cash_fund: Number(day.petty_cash_fund) || 0, expenses, total_expenses: totalExpenses, remaining_petty_cash: (Number(day.petty_cash_fund) || 0) - totalExpenses };
}
export async function updateDailyFinance(dailyId, pettyCashFund) {
  const { data, error } = await supabase.rpc("update_daily_finance", { p_daily_id: dailyId, p_petty_cash_fund: pettyCashFund });
  if (error) throw new Error(error.message);
  return data;
}
export async function addExpense(dailyId, description, amount, remarks) {
  const { data, error } = await supabase.rpc("add_expense", { p_daily_id: dailyId, p_description: description, p_amount: amount, p_remarks: remarks });
  if (error) throw new Error(error.message);
  return data;
}
