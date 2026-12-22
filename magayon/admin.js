import { demoStorage } from "./demo/backend.js";
import { ROLES, requireRole, logout, authFetch, getAllowedPages } from "./auth-guard.js";
import { API_URL } from "./firebase-config.js";
import { renderIcons } from "./icons.js";
import { listLocations } from "./data/locations.js";
import { listCategories } from "./data/categories.js";
import { listInventoryItems } from "./data/inventoryItems.js";
import { listProducts, listAllRecipes } from "./data/products.js";
import { closeInventoryDay as closeInventoryDaySupabase } from "./data/dailyInventory.js";
import { clockInOut as clockInOutSupabase } from "./data/attendance.js";
import { listChatMessages, sendChatMessage as sendChatMessageSupabase } from "./data/chat.js";
window.API_URL = API_URL;
renderIcons();
const ASSET_VERSION = "20261021a";
const currentUser = await requireRole([ROLES.ADMIN, ROLES.IT_ADMIN, ROLES.OWNER, ROLES.MANAGER]);
const allowedPages = await getAllowedPages(currentUser.role);
if (allowedPages !== null) {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    if (!allowedPages.includes(btn.dataset.view)) btn.remove();
  });
  if (!document.querySelector(".nav-btn.active")) {
    document.querySelector(".nav-btn")?.classList.add("active");
  }
}
document.querySelectorAll('.nav-btn[data-view="permissions"]').forEach((btn) => {
  if (currentUser.role !== ROLES.IT_ADMIN) btn.remove();
});
if (allowedPages !== null && !allowedPages.includes("salesExpensesTracker")) {
  document.getElementById("opexTopBtn")?.remove();
}
const sidebarEl = document.querySelector(".sidebar");
const sidebarOverlayEl = document.getElementById("sidebarOverlay");
let sidebarBusy = false;
function guardSidebarClick(fn) {
  return () => {
    if (sidebarBusy) return;
    sidebarBusy = true;
    fn();
    setTimeout(() => {
      sidebarBusy = false;
    }, 350);
  };
}
function openSidebar() {
  sidebarEl?.classList.add("open");
  sidebarOverlayEl?.classList.remove("hidden");
}
function closeSidebar() {
  sidebarEl?.classList.remove("open");
  sidebarOverlayEl?.classList.add("hidden");
}
document.getElementById("sidebarToggle")?.addEventListener("click", guardSidebarClick(() => {
  sidebarEl?.classList.contains("open") ? closeSidebar() : openSidebar();
}));
sidebarOverlayEl?.addEventListener("click", guardSidebarClick(closeSidebar));
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", guardSidebarClick(closeSidebar));
});
const systemRefreshBtn = document.getElementById("systemRefreshBtn");
const trackerTopBtn = document.getElementById("setTrackerTopBtn");
const opexTopBtn = document.getElementById("opexTopBtn");
const chatToggleBtn = document.getElementById("adminChatToggle");
const workforceNavBtn = document.querySelector('.nav-btn[data-view="locationStaffAttendance"]');
const topBarEl = document.querySelector(".top-bar");
const mobileMedia = window.matchMedia("(max-width: 768px)");
function placeTrackerButtons(isMobile) {
  if (isMobile) {
    const anchor = workforceNavBtn && sidebarEl?.contains(workforceNavBtn) ? workforceNavBtn : null;
    if (systemRefreshBtn) sidebarEl?.insertBefore(systemRefreshBtn, anchor);
    if (trackerTopBtn) sidebarEl?.insertBefore(trackerTopBtn, anchor);
    if (opexTopBtn) sidebarEl?.insertBefore(opexTopBtn, anchor);
  } else {
    if (systemRefreshBtn) topBarEl?.insertBefore(systemRefreshBtn, chatToggleBtn);
    if (trackerTopBtn) topBarEl?.insertBefore(trackerTopBtn, chatToggleBtn);
    if (opexTopBtn) topBarEl?.insertBefore(opexTopBtn, chatToggleBtn);
  }
}
placeTrackerButtons(mobileMedia.matches);
mobileMedia.addEventListener("change", (e) => placeTrackerButtons(e.matches));
document.getElementById("systemRefreshBtn")?.addEventListener("click", () => {
  if (!confirm("This refreshes the page and clears cached data. Continue?")) return;
  Object.keys(demoStorage).filter((key) => key.startsWith(PERSIST_PREFIX)).forEach((key) => demoStorage.removeItem(key));
  window.location.reload();
});
export function showLoader(text = "Loading data…") {
  const loader = document.getElementById("globalLoader");
  if (!loader) return;
  loader.querySelector(".loader-text").textContent = text;
  loader.classList.remove("hidden");
}
export function hideLoader() {
  const loader = document.getElementById("globalLoader");
  if (!loader) return;
  loader.classList.add("hidden");
}
const dataCache = {};
const PERSIST_PREFIX = "adminCache_";
function readPersistedCache(type) {
  try {
    const raw = demoStorage.getItem(PERSIST_PREFIX + type);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}
function writePersistedCache(type, data) {
  try {
    demoStorage.setItem(PERSIST_PREFIX + type, JSON.stringify(data));
  } catch (err) {
  }
}
async function fetchJSONWithRetry(url, attempts = 3, delayMs = 1200) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      const text = await res.text();
      return JSON.parse(text);
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }
  throw lastErr;
}
const SUPABASE_FETCHERS = { locations: listLocations, categories: listCategories, inventoryItems: listInventoryItems, products: listProducts, allProductRecipes: listAllRecipes };
function fetchType(type) {
  const supabaseFetcher = SUPABASE_FETCHERS[type];
  return supabaseFetcher ? supabaseFetcher() : fetchJSONWithRetry(`${API_URL}?type=${type}`);
}
export async function getCached(type) {
  if (!dataCache[type]) {
    const fetchPromise = fetchType(type).then((data) => {
      writePersistedCache(type, data);
      dataCache[type] = Promise.resolve(data);
      return data;
    }).catch((err) => {
      delete dataCache[type];
      throw err;
    });
    const persisted = readPersistedCache(type);
    if (persisted) {
      dataCache[type] = Promise.resolve(persisted);
      fetchPromise.catch(() => {
      });
    } else {
      dataCache[type] = fetchPromise;
    }
  }
  return dataCache[type];
}
export function invalidateCache(type) {
  delete dataCache[type];
  try {
    demoStorage.removeItem(PERSIST_PREFIX + type);
  } catch (err) {
  }
}
function updateDateTime() {
  const el = document.getElementById("datetime");
  if (!el) return;
  el.textContent = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}
updateDateTime();
setInterval(updateDateTime, 6e4);
document.getElementById("adminChatInput")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    sendAdminChat();
  }
});
function confirmLogout() {
  const overlay = document.getElementById("logoutConfirmOverlay");
  if (!overlay) return Promise.resolve(confirm("Log out?"));
  return new Promise((resolve) => {
    overlay.classList.remove("hidden");
    const cancelBtn = document.getElementById("logoutConfirmCancel");
    const okBtn = document.getElementById("logoutConfirmOk");
    function cleanup(result) {
      overlay.classList.add("hidden");
      cancelBtn.removeEventListener("click", onCancel);
      okBtn.removeEventListener("click", onOk);
      overlay.removeEventListener("click", onOverlayClick);
      resolve(result);
    }
    function onCancel() {
      cleanup(false);
    }
    function onOk() {
      cleanup(true);
    }
    function onOverlayClick(e) {
      if (e.target === overlay) cleanup(false);
    }
    cancelBtn.addEventListener("click", onCancel);
    okBtn.addEventListener("click", onOk);
    overlay.addEventListener("click", onOverlayClick);
  });
}
document.getElementById("logoutBtn")?.addEventListener("click", async () => {
  if (!await confirmLogout()) return;
  const staffId = demoStorage.getItem("staff_id");
  if (staffId) {
    clockInOutSupabase(staffId, "clockOut").catch(() => {
    });
  }
  logout();
});
document.getElementById("confirmCloseDayCheckbox")?.addEventListener("change", (e) => {
  const btn = document.getElementById("confirmCloseDayBtn");
  if (btn) btn.disabled = !e.target.checked;
});
document.getElementById("cancelCloseDayBtn")?.addEventListener("click", () => {
  document.getElementById("closeDayModal")?.classList.add("hidden");
});
document.getElementById("confirmCloseDayBtn")?.addEventListener("click", async () => {
  const date = document.getElementById("closeDayDate")?.textContent;
  const location = document.getElementById("closeDayLocation")?.textContent;
  const btn = document.getElementById("confirmCloseDayBtn");
  btn.disabled = true;
  try {
    await closeInventoryDaySupabase(date, location);
    alert("✅ Inventory successfully closed.");
    window.location.reload();
  } catch (err) {
    console.error(err);
    alert("❌ " + err.message);
    btn.disabled = false;
  }
});
const VIEW_LOADERS = { categoriesProducts: () => import(`./views/categoriesProducts.js?v=${ASSET_VERSION}`), dailyInventory: () => import(`./views/dailyinventory.js?v=${ASSET_VERSION}`), dailySales: () => import(`./views/dailySales.js?v=${ASSET_VERSION}`), salesExpensesTracker: () => import(`./views/salesExpensesTracker.js?v=${ASSET_VERSION}`), locationStaffAttendance: () => import(`./views/locationStaffAttendance.js?v=${ASSET_VERSION}`), permissions: () => import(`./views/permissions.js?v=${ASSET_VERSION}`), dashboard: () => import(`./views/dashboard.js?v=${ASSET_VERSION}`) };
document.getElementById("opexTopBtn")?.addEventListener("click", () => {
  VIEW_LOADERS.salesExpensesTracker().then((m) => m.openOpexModal());
});
let dashboardModule = null;
function clearView() {
  dashboardModule?.stopDashboardPolling?.();
  dashboardModule?.abortDashboardRequests?.();
  document.getElementById("actionBar")?.replaceChildren();
  document.getElementById("contentBox")?.replaceChildren();
}
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = async () => {
    if (allowedPages !== null && !allowedPages.includes(btn.dataset.view)) {
      return;
    }
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    clearView();
    const view = btn.dataset.view || "dashboard";
    const loadModule = VIEW_LOADERS[view] || VIEW_LOADERS.dashboard;
    try {
      const mod = await loadModule();
      if (view === "dashboard") dashboardModule = mod;
      mod.default();
    } catch (err) {
      console.error(`Failed to load view "${view}":`, err);
    }
  };
});
export function bindDataBoxScroll(container) {
  if (!container) return;
  const scrollArea = container.querySelector(".data-scroll");
  if (!scrollArea) return;
}
function ensureModal() {
  if (document.getElementById("modalOverlay")) return;
  const overlay = document.createElement("div");
  overlay.id = "modalOverlay";
  overlay.className = "hidden";
  overlay.innerHTML = `<div id="modalBox"></div>`;
  document.body.appendChild(overlay);
}
ensureModal();
const ADMIN_LOCATION = "ALL";
let lastAdminChatHash = "";
let adminChatLoading = false;
let adminChatFirstLoad = true;
function incrementAdminUnread() {
  const badge = document.getElementById("adminChatUnreadBadge");
  if (!badge) return;
  const n = Number(badge.textContent || 0) + 1;
  badge.textContent = n;
  badge.classList.remove("hidden");
}
async function loadAdminChat() {
  if (adminChatLoading) return;
  adminChatLoading = true;
  try {
    const messages = await listChatMessages(ADMIN_LOCATION);
    const hash = JSON.stringify(messages);
    if (hash !== lastAdminChatHash) {
      const box = document.getElementById("adminChatBox");
      if (!adminChatFirstLoad && box?.classList.contains("hidden")) {
        incrementAdminUnread();
      }
      adminChatFirstLoad = false;
      lastAdminChatHash = hash;
      renderAdminChat(messages);
    }
  } catch (err) {
    console.warn("⚠️ Admin chat load failed", err);
  } finally {
    adminChatLoading = false;
  }
}
let adminChatLocationsLoaded = false;
let adminPickedLocationManually = false;
async function ensureAdminChatLocations() {
  if (adminChatLocationsLoaded) return;
  const select = document.getElementById("adminChatLocationSelect");
  if (!select) return;
  try {
    const locations = await getCached("locations");
    select.innerHTML = locations.map((l) => `<option value="${l.location_id}">${l.location_name}</option>`).join("");
    adminChatLocationsLoaded = true;
    select.addEventListener("change", () => {
      adminPickedLocationManually = true;
    });
  } catch (err) {
    console.warn("Failed to load locations for admin chat:", err);
  }
}
function renderAdminChat(messages = []) {
  const box = document.getElementById("adminChatMessages");
  if (!box) return;
  const select = document.getElementById("adminChatLocationSelect");
  if (select && !adminPickedLocationManually) {
    const lastCashier = [...messages].reverse().find((m) => m.sender_role === "CASHIER");
    if (lastCashier?.location_id) {
      select.value = lastCashier.location_id;
    }
  }
  box.innerHTML = messages.map((m) => `
    <div style="
      margin-bottom:8px;
      text-align:${m.sender_role === "ADMIN" ? "right" : "left"};
    ">
      <div style="font-size:11px;color:#6b7280">
        ${m.sender_role} • ${m.location_id}
      </div>
      <span style="
        display:inline-block;
        padding:6px 10px;
        border-radius:12px;
        max-width:80%;
        background:${m.sender_role === "ADMIN" ? "#2563eb" : "#e5e7eb"};
        color:${m.sender_role === "ADMIN" ? "#fff" : "#000"};
      ">
        ${m.message}
      </span>
    </div>
  `).join("");
  box.scrollTop = box.scrollHeight;
}
function sendAdminChat() {
  const input = document.getElementById("adminChatInput");
  const select = document.getElementById("adminChatLocationSelect");
  if (!input) return;
  const msg = input.value.trim();
  if (!msg) return;
  const location = select?.value;
  if (!location) {
    alert("No location selected to reply to yet.");
    return;
  }
  sendChatMessageSupabase("ADMIN", "ADMIN", location, msg).then(() => loadAdminChat()).catch((err) => {
    console.warn("⚠️ Admin send failed:", err.message);
  });
  input.value = "";
}
document.getElementById("adminChatToggle")?.addEventListener("click", async () => {
  const box = document.getElementById("adminChatBox");
  box?.classList.toggle("hidden");
  if (!box.classList.contains("hidden")) {
    const badge = document.getElementById("adminChatUnreadBadge");
    if (badge) {
      badge.textContent = "0";
      badge.classList.add("hidden");
    }
    await ensureAdminChatLocations();
    loadAdminChat();
    document.getElementById("adminChatInput")?.focus();
  }
});
function scheduleAdminChatPoll() {
  const box = document.getElementById("adminChatBox");
  const isOpen = box && !box.classList.contains("hidden");
  setTimeout(() => {
    loadAdminChat();
    scheduleAdminChatPoll();
  }, isOpen ? 3e3 : 2e4);
}
scheduleAdminChatPoll();
window.sendAdminChat = sendAdminChat;
document.querySelector(".nav-btn.active")?.click();
