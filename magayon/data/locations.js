import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listLocations() {
  const rows = await withRetry(() => supabase.from("locations").select("*").order("location_name"));
  return rows ?? [];
}
export async function saveLocation(input) {
  const location_id = input.location_id || `LOC-${Date.now()}`;
  const row = { location_id, location_name: input.location_name, address: input.address || "" };
  const saved = await withRetry(() => supabase.from("locations").upsert(row).select().single());
  if (!saved) throw new Error("Supabase upsert returned no row");
  return saved;
}
export async function deleteLocation(locationId) {
  await withRetry(() => supabase.from("locations").update({ active: false }).eq("location_id", locationId));
}
