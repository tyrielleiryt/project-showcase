import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listCategories() {
  const rows = await withRetry(() => supabase.from("categories").select("*").order("category_name"));
  return rows ?? [];
}
export async function saveCategory(input) {
  const category_id = input.category_id || `CAT-${Date.now()}`;
  const row = { category_id, category_name: input.category_name };
  const saved = await withRetry(() => supabase.from("categories").upsert(row).select().single());
  if (!saved) throw new Error("Supabase upsert returned no row");
  return saved;
}
export async function deleteCategory(categoryId) {
  await withRetry(() => supabase.from("categories").delete().eq("category_id", categoryId));
}
