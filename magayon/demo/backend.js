// Stand-in for the real database and login. Everything here is made up and lives in this browser tab only.
const mem = (() => { try { return window.sessionStorage; } catch { return null; } })();
const P = "magayonDemo:";
// The live system shares this web address, so the demo never touches localStorage: it keeps its own copy per tab.
export const demoStorage = {
  getItem: k => mem?.getItem(P + k) ?? null,
  setItem: (k, v) => mem?.setItem(P + k, String(v)),
  removeItem: k => mem?.removeItem(P + k),
  clear: () => Object.keys(mem ?? {}).filter(k => k.startsWith(P) && k !== P + "ops").forEach(k => mem.removeItem(k)),
};
export const demoCredentials = {
  create: async () => ({ rawId: new Uint8Array([1, 2, 3, 4]).buffer }),
  get: async () => ({ rawId: new Uint8Array([1, 2, 3, 4]).buffer }),
};

/* ---------- Sample data ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const DAY = 86400000, PH = 8 * 3600000;
const phDate = ms => new Date(ms + PH).toISOString().slice(0, 10);
const phMs = (date, h, m = 0) => Date.parse(date + "T00:00:00Z") - PH + (h * 60 + m) * 60000;
const LOC = ["LOC-1", "LOC-2"];
const items = [["Rice", "cup", 1, 9, 30], ["Egg", "pc", 1, 8, 20], ["Pork tapa", "serving", 1, 38, 15], ["Longganisa", "serving", 1, 30, 15], ["Chicken fillet", "pc", 1, 36, 15], ["Noodles", "pack", 1, 14, 15], ["Iced tea mix", "glass", 1, 5, 20], ["Coffee", "cup", 1, 7, 15], ["Bottled water", "bottle", 1, 9, 12]];
const menu = [["Tapsilog", 0, 115, [0, 1, 2]], ["Longsilog", 0, 95, [0, 1, 3]], ["Chicksilog", 0, 105, [0, 1, 4]], ["Chicken fillet rice", 1, 89, [0, 4]], ["Pork tapa rice", 1, 99, [0, 2]], ["Pancit canton with egg", 2, 65, [5, 1]], ["Extra rice", 3, 18, [0]], ["Fried egg", 3, 20, [1]], ["Iced tea", 4, 25, [6]], ["Hot coffee", 4, 30, [7]], ["Bottled water", 4, 20, [8]]];
const people = [["Sample", "Ana", "Cashier", 0, 560], ["Sample", "Ben", "Cook", 0, 600], ["Sample", "Cara", "Cashier", 1, 560], ["Sample", "Dan", "Cook", 1, 600]];
const db = {
  locations: [{ location_id: LOC[0], location_name: "Sample Branch A", address: "Sample address", active: true }, { location_id: LOC[1], location_name: "Sample Branch B", address: "Sample address", active: true }],
  categories: ["Silog meals", "Rice meals", "Noodles", "Add-ons", "Drinks"].map((n, i) => ({ category_id: "CAT-" + (i + 1), category_name: n })),
  inventory_items: items.map(([n, u, q, c, r], i) => ({ item_id: "INV-" + (i + 1), item_name: n, description: "", quantity_per_serving: q, unit: u, capital: c, selling_price: 0, reorder_level: r, active: true })),
  products: menu.map(([n, c, p], i) => ({ product_id: "PROD-" + (i + 1), product_code: "P" + String(i + 1).padStart(3, "0"), product_name: n, category_id: "CAT-" + (c + 1), description: "", price: p, image_url: "", active: true })),
  product_ingredients: menu.flatMap(([, , , ing], i) => ing.map(k => ({ product_id: "PROD-" + (i + 1), item_id: "INV-" + (k + 1), qty_used: 1 }))),
  staff: people.map(([l, f, pos, loc, rate], i) => ({ staff_id: "STAFF-" + (i + 1), last_name: l, first_name: f, email: "", location_id: LOC[loc], position: pos, start_date: "2026-01-05", can_pos: true, active: true, rate, credential_id: "AQIDBA==" })),
  daily_inventory: [], daily_inventory_items: [], orders: [], order_items: [], order_item_consumption: [], expenses: [], attendance_records: [], payroll_deductions: [], failed_checkout_attempts: [],
  chat_messages: [{ sender_role: "cashier", sender_id: "STAFF-1", location_id: LOC[0], message: "Good morning! Sample message: we may need more eggs by noon.", created_at: new Date(phMs(phDate(Date.now()), 8)).toISOString() }],
  opex_items: LOC.flatMap((l, i) => [["Rent", 8000], ["Electricity", 3200], ["Internet", 999]].map(([n, a], k) => ({ opex_id: "OPEX-" + i + k, item_name: n, amount_month: a, location_id: l }))),
};
let nid = 1;
const next = () => nid++;
const today = phDate(Date.now());
(function fill() {
  const now = Date.now();
  for (let back = 45; back >= 0; back--) {
    const date = phDate(now - back * DAY), dow = new Date(date + "T00:00:00Z").getUTCDay();
    if (dow === 0 && back) continue;
    LOC.forEach((loc, li) => {
      const day = { id: next(), date, location_id: loc, status: back ? "CLOSED" : "OPEN", created_by: "demo", closed_at: null, petty_cash_fund: 1000 };
      db.daily_inventory.push(day);
      const stock = {};
      db.inventory_items.forEach((it, i) => { const q = [70, 60, 26, 24, 30, 22, 34, 26, 24][i]; db.daily_inventory_items.push(stock[it.item_id] = { id: next(), daily_inventory_id: day.id, item_id: it.item_id, qty_added: q, remaining: q }); });
      const n = Math.round((li ? 13 : 17) + rnd() * 9 + (dow === 5 ? 4 : 0));
      const mins = Array.from({ length: n }, () => { const r = rnd(), c = r < .4 ? 8 * 60 : r < .8 ? 12 * 60 : 16.5 * 60; return Math.round(c + (rnd() - .5) * 130); }).sort((a, b) => a - b);
      mins.forEach((m, k) => {
        const ms = phMs(date, 0, m) + li * 7 + k;
        // Today always has a few sales, even when the demo is opened early in the morning.
        if (!back && ms > now && k > 5) return;
        const picks = [Math.floor(rnd() * 6)]; if (rnd() < .6) picks.push(6 + Math.floor(rnd() * 5));
        const lines = picks.map(x => [db.products[x], rnd() < .2 ? 2 : 1]).filter(([p, q]) => db.product_ingredients.filter(r => r.product_id === p.product_id).every(r => stock[r.item_id].remaining >= q));
        if (!lines.length) return;
        addOrder("POS-" + ms, "STAFF-" + (li * 2 + 1), loc, date, ms, lines.map(([p, q]) => ({ product_id: p.product_id, qty: q, price: p.price, total: p.price * q })), rnd() < .3, stock);
      });
      if (rnd() < .5) db.expenses.push({ id: next(), daily_inventory_id: day.id, description: ["Ice", "Gas refill", "Cleaning supplies"][Math.floor(rnd() * 3)], amount: 60 + Math.round(rnd() * 12) * 10, remarks: "Sample", created_at: new Date(phMs(date, 10)).toISOString() });
      db.staff.filter(s => s.location_id === loc).forEach(s => { if (back && rnd() < .06) return; db.attendance_records.push({ id: next(), staff_id: s.staff_id, date, clock_in_time: new Date(phMs(date, 6, 40 + Math.floor(rnd() * 25))).toISOString(), clock_out_time: back ? new Date(phMs(date, 18, Math.floor(rnd() * 30))).toISOString() : null }); });
    });
  }
})();
function addOrder(ref_id, staff_id, location_id, order_date, ms, lines, gcash, stock, pay = {}) {
  const total = lines.reduce((s, l) => s + Number(l.total), 0);
  db.orders.push({ ref_id, staff_id, location_id, order_date, total_bill: total, amount_paid: total, change: 0, payment_method: gcash ? "GCASH" : "CASH", gcash_payment: gcash, gcash_ref: null, payment_status: "PAID", created_at: new Date(ms).toISOString(), ...pay });
  for (const l of lines) {
    const id = next(); db.order_items.push({ id, ref_id, product_id: l.product_id, qty: Number(l.qty), price: Number(l.price), total: Number(l.total), voided: false, voided_at: null, restored: false });
    for (const r of db.product_ingredients.filter(r => r.product_id === l.product_id)) { const q = r.qty_used * l.qty; stock[r.item_id].remaining -= q; db.order_item_consumption.push({ order_item_id: id, item_id: r.item_id, qty_consumed: q }); }
  }
}

/* ---------- Database functions ---------- */
const fail = m => { throw Object.assign(new Error(m), { code: "P0001" }); };
const openDay = (date, loc) => db.daily_inventory.find(d => d.date === date && d.location_id === loc && d.status === "OPEN");
const stockOf = day => Object.fromEntries(db.daily_inventory_items.filter(r => r.daily_inventory_id === day.id).map(r => [r.item_id, r]));
function addStock(day, list) { for (const i of list ?? []) { const row = stockOf(day)[i.item_id], q = Number(i.qty) || 0; if (row) { row.qty_added += q; row.remaining += q; } else db.daily_inventory_items.push({ id: next(), daily_inventory_id: day.id, item_id: i.item_id, qty_added: q, remaining: q }); } }
const rpcs = {
  checkout_order(a, ms) {
    if (db.orders.some(o => o.ref_id === a.p_ref_id)) return { success: true, ref_id: a.p_ref_id, already_processed: true };
    const day = openDay(phDate(ms), a.p_location) ?? fail("No open inventory day for this location today"), stock = stockOf(day), need = {};
    for (const l of a.p_items) for (const r of db.product_ingredients.filter(r => r.product_id === l.product_id)) need[r.item_id] = (need[r.item_id] ?? 0) + r.qty_used * l.qty;
    for (const k in need) if (!stock[k] || stock[k].remaining < need[k]) fail("Insufficient stock for item " + k);
    const p = a.p_payment ?? {};
    addOrder(a.p_ref_id, a.p_staff_id, a.p_location, phDate(ms), ms, a.p_items, !!p.gcash_payment, stock, { amount_paid: Number(p.amount_paid) || 0, change: Number(p.change) || 0 });
    return { success: true, ref_id: a.p_ref_id };
  },
  void_order_item(a) {
    const it = db.order_items.find(i => String(i.id) === String(a.p_order_item_id) && !i.voided) ?? fail("Item not found or already voided"), o = db.orders.find(o => o.ref_id === it.ref_id);
    it.voided = true; o.total_bill -= it.total; const day = a.p_restore && openDay(o.order_date, o.location_id);
    if (day) { const s = stockOf(day); db.order_item_consumption.filter(c => c.order_item_id === it.id).forEach(c => { if (s[c.item_id]) s[c.item_id].remaining += c.qty_consumed; }); it.restored = true; }
    return { success: true, restored: !!day };
  },
  start_inventory_day(a) { if (db.daily_inventory.some(d => d.date === a.p_date && d.location_id === a.p_location)) fail("Inventory day already exists"); const day = { id: next(), date: a.p_date, location_id: a.p_location, status: "OPEN", created_by: a.p_created_by, closed_at: null, petty_cash_fund: 0 }; db.daily_inventory.push(day); addStock(day, a.p_carry_items); return { success: true, daily_inventory_id: day.id }; },
  close_inventory_day(a, ms) { const d = openDay(a.p_date, a.p_location) ?? fail("No open inventory day found"); d.status = "CLOSED"; d.closed_at = new Date(ms).toISOString(); return { success: true }; },
  add_daily_inventory(a) { addStock(openDay(a.p_date, a.p_location) ?? fail("No open inventory day found"), a.p_items); return { success: true }; },
  update_daily_finance(a) { db.daily_inventory.find(d => d.id === Number(a.p_daily_id)).petty_cash_fund = Number(a.p_petty_cash_fund); return { success: true }; },
  add_expense(a, ms) { db.expenses.push({ id: next(), daily_inventory_id: Number(a.p_daily_id), description: a.p_description, amount: Number(a.p_amount), remarks: a.p_remarks ?? "", created_at: new Date(ms).toISOString() }); return { success: true }; },
  get_staff_status(_, ms) { return { success: true, staff: db.staff.filter(s => s.active).map(s => { const r = db.attendance_records.find(r => r.staff_id === s.staff_id && r.date === phDate(ms)); return { staff_id: s.staff_id, name: s.first_name + " " + s.last_name, location_name: db.locations.find(l => l.location_id === s.location_id)?.location_name, enrolled: !!s.credential_id, credential_id: s.credential_id, credential_ids: s.credential_id ? [s.credential_id] : [], status: r?.clock_in_time && !r.clock_out_time ? "IN" : "OUT", clock_in_time: r?.clock_in_time ?? null, clock_out_time: r?.clock_out_time ?? null }; }) }; },
  enroll_biometric(a) { db.staff.find(s => s.staff_id === a.p_staff_id).credential_id = a.p_credential_id; return { success: true }; },
  clock_in_out(a, ms) { const date = phDate(ms), at = new Date(ms).toISOString(); let r = db.attendance_records.find(r => r.staff_id === a.p_staff_id && r.date === date); if (/in/i.test(a.p_action)) { if (!r) db.attendance_records.push({ id: next(), staff_id: a.p_staff_id, date, clock_in_time: at, clock_out_time: null }); else r.clock_out_time = null; } else if (r) r.clock_out_time = at; return { success: true }; },
  record_failed_checkout() { return { success: true }; },
  resolve_failed_checkout() { return { success: true }; },
};

/* Changes made in the demo are kept as a list for this tab, so a sale rung up in the POS also shows in the admin pages. */
const ops = (() => { try { return JSON.parse(mem?.getItem(P + "ops") ?? "[]"); } catch { return []; } })();
const keep = op => { ops.push(op); try { mem?.setItem(P + "ops", JSON.stringify(ops)); } catch { /* full: only this page keeps it */ } };
const KEYS = { products: "product_id", categories: "category_id", inventory_items: "item_id", locations: "location_id", staff: "staff_id" };
const matches = (row, filters) => filters.every(([op, col, v]) => {
  let x = col.split(".").reduce((o, k) => o?.[k], row);
  return op === "eq" ? String(x) === String(v) : op === "in" ? v.map(String).includes(String(x)) : op === "gte" ? x >= v : op === "lte" ? x <= v : op === "lt" ? x < v : op === "gt" ? x > v : true;
});
function change({ table, op, rows, filters }, ms) {
  const t = db[table];
  if (op === "delete") { const gone = t.filter(r => matches(r, filters)); db[table] = t.filter(r => !gone.includes(r)); return []; }
  if (op === "update") { const hit = t.filter(r => matches(r, filters)); hit.forEach(r => Object.assign(r, rows[0])); return hit; }
  return rows.map(r => { const k = KEYS[table], old = op === "upsert" && k && t.find(x => x[k] === r[k]); if (old) return Object.assign(old, r); const row = { id: next(), active: true, created_at: new Date(ms).toISOString(), ...r }; t.push(row); return row; });
}
ops.forEach(o => { try { o.rpc ? rpcs[o.rpc](o.args, o.ms) : change(o, o.ms); } catch { /* skip a change that no longer applies */ } });

const by = (t, k, v) => db[t].find(r => r[k] === v) ?? null;
const join = {
  order_items: r => ({ ...r, products: by("products", "product_id", r.product_id), orders: by("orders", "ref_id", r.ref_id) }),
  orders: r => ({ ...r, order_items: db.order_items.filter(i => i.ref_id === r.ref_id).map(join.order_items) }),
  daily_inventory_items: r => ({ ...r, inventory_items: by("inventory_items", "item_id", r.item_id) }),
};
class Query {
  constructor(table) { Object.assign(this, { table, op: "select", filters: [], sort: null, from: 0, to: Infinity, one: false, cols: "" }); }
  select(c = "") { this.cols = c; return this; }
  order(c, o) { this.sort ??= [c, o?.ascending === false ? -1 : 1]; return this; }
  range(a, b) { this.from = a; this.to = b + 1; return this; }
  limit(n) { this.to = n; return this; }
  single() { this.one = true; return this; }
  maybeSingle() { return this.single(); }
  run() {
    if (this.op !== "select") { const o = { table: this.table, op: this.op, rows: this.rows, filters: this.filters, ms: Date.now() }, out = change(o, o.ms); keep(o); return this.one ? structuredClone(out[0]) : null; }
    let rows = db[this.table]; const direct = this.filters.filter(f => !f[1].includes(".")), far = this.filters.filter(f => f[1].includes("."));
    rows = rows.filter(r => matches(r, direct)); if (this.cols.includes("(") && join[this.table]) rows = rows.map(join[this.table]); rows = rows.filter(r => matches(r, far));
    if (this.sort) { const [c, d] = this.sort; rows = [...rows].sort((a, b) => (a[c] < b[c] ? -1 : a[c] > b[c] ? 1 : 0) * d); }
    rows = rows.slice(this.from, this.to); return structuredClone(this.one ? rows[0] ?? null : rows);
  }
  then(ok, no) { let r; try { r = { data: this.run(), error: null }; } catch (e) { r = { data: null, error: { message: e.message } }; } return Promise.resolve(r).then(ok, no); }
}
for (const f of ["eq", "in", "gte", "lte", "lt", "gt"]) Query.prototype[f] = function (c, v) { this.filters.push([f, c, v]); return this; };
for (const o of ["insert", "upsert", "update", "delete"]) Query.prototype[o] = function (v) { this.op = o; this.rows = v === undefined ? [] : [].concat(v); return this; };
export const supabase = {
  from: t => new Query(t),
  async rpc(name, args = {}) { const ms = Date.now(); try { const data = rpcs[name](args, ms); if (name !== "get_staff_status") keep({ rpc: name, args: structuredClone(args), ms }); return { data: structuredClone(data), error: null }; } catch (e) { return { data: null, error: { message: e.message, code: e.code } }; } },
};
