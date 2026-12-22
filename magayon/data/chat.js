import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
export async function listChatMessages(location) {
  const rows = await withRetry(() => {
    let query = supabase.from("chat_messages").select("sender_role, sender_id, location_id, message").order("created_at", { ascending: true });
    if (location !== "ALL") query = query.eq("location_id", location);
    return query;
  });
  return rows ?? [];
}
export async function sendChatMessage(senderRole, senderId, location, message) {
  const saved = await withRetry(() => supabase.from("chat_messages").insert({ sender_role: senderRole, sender_id: senderId, location_id: location, message }).select().single());
  if (!saved) throw new Error("Supabase insert returned no row");
  return saved;
}
