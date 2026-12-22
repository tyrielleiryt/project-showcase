import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listProducts() {
  const rows = await withRetry(() => supabase.from("products").select("*").order("product_code"));
  return rows ?? [];
}
export async function listAllRecipes() {
  const rows = await withRetry(() => supabase.from("product_ingredients").select("product_id, item_id, qty_used"));
  const grouped = {};
  for (const row of rows ?? []) {
    (grouped[row.product_id] ??= []).push({ item_id: row.item_id, qty_used: Number(row.qty_used) || 0 });
  }
  return grouped;
}
export async function saveProduct(product, recipe) {
  const product_id = product.product_id || `PROD-${Date.now()}`;
  const row = { product_id, product_code: product.product_code, product_name: product.product_name, category_id: product.category_id || null, description: product.description || "", price: Number(product.price) || 0, image_url: product.image_url || "" };
  const saved = await withRetry(() => supabase.from("products").upsert(row).select().single());
  if (!saved) throw new Error("Supabase upsert returned no row");
  await withRetry(() => supabase.from("product_ingredients").delete().eq("product_id", product_id));
  if (recipe.length) {
    await withRetry(() => supabase.from("product_ingredients").insert(recipe.map((r) => ({ product_id, item_id: r.item_id, qty_used: Number(r.qty_used) || 0 }))));
  }
  return saved;
}
export async function deleteProduct(productId) {
  await withRetry(() => supabase.from("products").delete().eq("product_id", productId));
}
export async function toggleProductStatus(productId, active) {
  await withRetry(() => supabase.from("products").update({ active }).eq("product_id", productId));
}
