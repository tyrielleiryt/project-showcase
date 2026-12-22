import { supabase } from "../supabase-config.js";
import { withRetry } from "./_shared.js";
function formatPHTime(isoTimestamp) {
  if (!isoTimestamp) return null;
  return new Date(isoTimestamp).toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit", hour12: true });
}
export async function getStaffStatus() {
  const { data, error } = await supabase.rpc("get_staff_status");
  if (error) throw new Error(error.message);
  return { ...data, staff: (data.staff ?? []).map((s) => ({ ...s, clock_in_time: formatPHTime(s.clock_in_time), clock_out_time: formatPHTime(s.clock_out_time) })) };
}
export async function enrollBiometric(staffId, credentialId) {
  const { data, error } = await supabase.rpc("enroll_biometric", { p_staff_id: staffId, p_credential_id: credentialId });
  if (error) throw new Error(error.message);
  return data;
}
export async function clockInOut(staffId, action) {
  const { data, error } = await supabase.rpc("clock_in_out", { p_staff_id: staffId, p_action: action });
  if (error) throw new Error(error.message);
  return data;
}
export async function getAttendanceOverview(date) {
  const rows = await withRetry(() => supabase.from("attendance_records").select("staff_id, clock_in_time, clock_out_time").eq("date", date));
  return { success: true, staff: (rows ?? []).map((r) => ({ staff_id: r.staff_id, clock_in_time: formatPHTime(r.clock_in_time), clock_out_time: formatPHTime(r.clock_out_time) })) };
}
export async function getEmployeeDTR(staffId, startDate, endDate) {
  const rows = await withRetry(() => supabase.from("attendance_records").select("date, clock_in_time, clock_out_time").eq("staff_id", staffId).gte("date", startDate).lte("date", endDate).order("date"));
  return { success: true, records: (rows ?? []).map((r) => ({ date: r.date, clock_in_time: formatPHTime(r.clock_in_time), clock_out_time: formatPHTime(r.clock_out_time) })) };
}
