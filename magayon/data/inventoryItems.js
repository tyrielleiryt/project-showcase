import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listInventoryItems() {
  const rows = await withRetry(() => supabase.from("inventory_items").select("*").order("item_name"));
  return rows ?? [];
}
export async function saveInventoryItem(input) {
  const item_id = input.item_id || `INV-${Date.now()}`;
  const row = { item_id, item_name: input.item_name, description: input.description || "", quantity_per_serving: Number(input.quantity_per_serving) || 0, unit: input.unit || "", capital: Number(input.capital) || 0, selling_price: Number(input.selling_price) || 0, reorder_level: Number(input.reorder_level) || 0, active: input.active !== false };
  const saved = await withRetry(() => supabase.from("inventory_items").upsert(row).select().single());
  if (!saved) throw new Error("Supabase upsert returned no row");
  return saved;
}
export async function deleteInventoryItem(itemId) {
  await withRetry(() => supabase.from("inventory_items").update({ active: false }).eq("item_id", itemId));
}
