import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listStaff() {
  const rows = await withRetry(() => supabase.from("staff").select("*").order("last_name"));
  return rows ?? [];
}
export async function saveStaff(input) {
  const staff_id = input.staff_id || `STAFF-${Date.now()}`;
  const row = { staff_id, last_name: input.last_name, first_name: input.first_name, position: input.position, location_id: input.location_id || null, rate: Number(input.rate) || 0, ...input.email !== void 0 ? { email: input.email } : {} };
  const saved = await withRetry(() => supabase.from("staff").upsert(row).select().single());
  if (!saved) throw new Error("Supabase upsert returned no row");
  return saved;
}
export async function deactivateStaff(staffId) {
  await withRetry(() => supabase.from("staff").update({ active: false }).eq("staff_id", staffId));
}
