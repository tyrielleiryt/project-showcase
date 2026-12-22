import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listOpexItems(location) {
  const rows = await withRetry(() => supabase.from("opex_items").select("*").eq("location_id", location).order("item_name"));
  return { items: rows ?? [] };
}
export async function saveOpexItem(itemName, amountMonth, location) {
  const opex_id = `OPEX-${Date.now()}`;
  const saved = await withRetry(() => supabase.from("opex_items").insert({ opex_id, item_name: itemName, amount_month: amountMonth, location_id: location }).select().single());
  if (!saved) throw new Error("Supabase insert returned no row");
  return saved;
}
export async function deleteOpexItem(opexId) {
  await withRetry(() => supabase.from("opex_items").delete().eq("opex_id", opexId));
}
