import { demoStorage, demoCredentials } from "./demo/backend.js";
import { API_URL } from "./firebase-config.js";
import { ROLES, requireRole, logout, authFetch } from "./auth-guard.js";
import { icon, renderIcons } from "./icons.js";
import { listCategories } from "./data/categories.js";
import { listProducts, listAllRecipes } from "./data/products.js";
import { listInventoryItems } from "./data/inventoryItems.js";
import { checkoutOrder as checkoutOrderSupabase, listTodaySales, recordFailedCheckout } from "./data/orders.js";
import { addDailyInventory as addDailyInventorySupabase, getPettyCashSummary, updateDailyFinance as updateDailyFinanceSupabase, addExpense as addExpenseSupabase, getDailyInventoryItems } from "./data/dailyInventory.js";
import { getStaffStatus, enrollBiometric as enrollBiometricSupabase, clockInOut as clockInOutSupabase } from "./data/attendance.js";
import { listStaff } from "./data/staff.js";
import { listChatMessages, sendChatMessage as sendChatMessageSupabase } from "./data/chat.js";
window.API_URL = API_URL;
renderIcons();
const LOW_STOCK_THRESHOLD = 5;
let SYNC_IN_PROGRESS = false;
function autoDetectDenseMode() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w < 900 || h < 600) {
    document.body.classList.add("ultra-dense");
  } else {
    document.body.classList.remove("ultra-dense");
  }
}
let POS_CLOSED = false;
let chatBox = null;
let POS_CHAT_ENABLED = true;
function getStaffId() {
  return demoStorage.getItem("staff_id") || "kiosk";
}
function getLocation() {
  return demoStorage.getItem("userLocation") || "DEFAULT_LOC";
}
function getLowStockThreshold(itemId) {
  const level = inventoryReorderLevels[itemId];
  return level === void 0 ? LOW_STOCK_THRESHOLD : level;
}
Object.defineProperty(window, "STAFF_ID", { get: () => getStaffId() });
Object.defineProperty(window, "LOCATION", { get: () => getLocation() });
function exitSalesOnlyMode() {
  POS_CLOSED = false;
  document.body.classList.remove("sales-only");
  const checkoutBtn = document.querySelector(".checkout");
  if (checkoutBtn) checkoutBtn.disabled = false;
  renderProducts();
  document.querySelectorAll(".product-card").forEach((card) => {
    card.classList.remove("disabled");
  });
  document.getElementById("salesOnlyBanner")?.remove();
}
function enterSalesOnlyMode() {
  document.body.classList.add("sales-only");
  const checkoutBtn = document.querySelector(".checkout");
  if (checkoutBtn) checkoutBtn.disabled = true;
  document.querySelectorAll(".product-card").forEach((card) => {
    card.classList.add("disabled");
    card.onclick = null;
  });
  showSalesOnlyBanner();
}
function ensurePOSSession() {
  if (!demoStorage.getItem("staff_id")) {
    console.warn("Healing POS session");
    demoStorage.setItem("staff_id", "kiosk");
    demoStorage.setItem("userLocation", "DEFAULT_LOC");
    demoStorage.setItem("userName", "POS Kiosk");
    demoStorage.setItem("userPosition", "cashier");
  }
}
function applyInventoryGate(inventoryRows) {
  if (!Array.isArray(inventoryRows) || inventoryRows.length === 0) {
    POS_CLOSED = true;
    enterSalesOnlyMode();
    return;
  }
  POS_CLOSED = false;
  exitSalesOnlyMode();
}
function showSalesOnlyBanner() {
  if (document.getElementById("salesOnlyBanner")) return;
  const banner = document.createElement("div");
  banner.id = "salesOnlyBanner";
  banner.innerHTML = `
    ${icon("lock")} Inventory Closed<br>
    Automatically closed at end of day.<br>
    Please wait for admin to start a new day.
  `;
  document.body.prepend(banner);
}
window.addEventListener("resize", autoDetectDenseMode);
document.addEventListener("DOMContentLoaded", autoDetectDenseMode);
function getPHDate() {
  const now = /* @__PURE__ */ new Date();
  const ph = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Manila" }));
  return ph.toISOString().slice(0, 10);
}
document.addEventListener("fullscreenchange", () => {
});
const CASHIER_NAME = demoStorage.getItem("userName") || "";
const CASHIER_POSITION = demoStorage.getItem("userPosition") || "";
function showLoader(text = "Loading data…") {
  const loader = document.getElementById("globalLoader");
  if (!loader) return;
  loader.querySelector(".loader-text").textContent = text;
  loader.classList.remove("hidden");
}
function hideLoader() {
  document.getElementById("globalLoader")?.classList.add("hidden");
}
let inventoryToastTimer = null;
function showInventoryToast(text) {
  const el = document.getElementById("inventoryToast");
  if (!el) return;
  el.innerHTML = text;
  el.classList.add("show");
  clearTimeout(inventoryToastTimer);
  inventoryToastTimer = setTimeout(() => {
    el.classList.remove("show");
  }, 2e3);
}
let products = [];
let categories = [];
let recipes = {};
let inventory = {};
let inventoryNames = {};
let inventoryCatalogNames = {};
let inventoryReorderLevels = {};
let inventoryConversionMap = {};
let cart = [];
const INVENTORY_DISPLAY_ORDER = ["INV-1767622429092", "INV-1767622594940", "INV-1767622628792", "INV-1767627096749", "INV-1767627117678", "INV-1780481073246", "INV-1767627509848", "INV-1767622514542", "INV-1769587473757", "INV-1778035635123", "INV-1778036717654", "INV-1778036717636", "INV-1767630209481", "INV-1767630209482", "INV-1767630209483", "INV-1767630432595", "INV-1780280032528", "INV-1770441196272", "INV-1770441261537", "INV-1770441240168", "INV-1780280090632", "INV-1780280119204", "INV-1780280134179", "INV-1780277878324", "INV-1780280166285", "INV-1767622563360", "INV-1780277810618", "INV-1767600012835", "INV-1767600112836", "INV-1767622502835", "INV-1767622503457"];
function inventoryOrderRank(itemId) {
  const idx = INVENTORY_DISPLAY_ORDER.indexOf(itemId);
  return idx === -1 ? INVENTORY_DISPLAY_ORDER.length : idx;
}
function sortByInventoryOrder(arr, getItemId) {
  return arr.map((item, i) => ({ item, i })).sort((a, b) => inventoryOrderRank(getItemId(a.item)) - inventoryOrderRank(getItemId(b.item)) || a.i - b.i).map((x) => x.item);
}
let activeCategoryId = null;
let searchTerm = "";
window.showRecipeInfo = function(productId, event) {
  event.stopPropagation();
  const recipe = recipes[productId];
  if (!recipe || !recipe.length) {
    alert("🧪 No recipe assigned for this product");
    return;
  }
  const lines = recipe.map((r) => {
    const available = inventory[r.item_id] ?? 0;
    const needed = Number(r.qty_used);
    const itemName = inventoryNames[r.item_id] || r.item_name || r.item_id;
    let status = "✅ OK";
    if (available === 0) status = "❌ OUT";
    else if (available <= getLowStockThreshold(r.item_id)) status = "⚠️ LOW";
    return `• ${itemName}: ${available} left (uses ${needed}) ${status}`;
  });
  alert("🧪 Recipe & Inventory\n\n" + lines.join("\n"));
};
let wakeLock = null;
async function enableWakeLock() {
  try {
    if (!("wakeLock" in navigator)) return;
    if (wakeLock) return;
    wakeLock = await navigator.wakeLock.request("screen");
    console.log("🔒 Wake Lock enabled");
    wakeLock.addEventListener("release", () => {
      console.log("🔓 Wake Lock released");
      wakeLock = null;
    });
  } catch (err) {
    console.warn("Wake Lock failed:", err.message);
  }
}
function disableWakeLock() {
  if (wakeLock) {
    wakeLock.release();
    wakeLock = null;
  }
}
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
document.addEventListener("DOMContentLoaded", async () => {
  await requireRole([ROLES.CASHIER, ROLES.ADMIN, ROLES.IT_ADMIN, ROLES.OWNER]);
  document.getElementById("cashierName").textContent = CASHIER_NAME;
  document.getElementById("cashierPosition").textContent = CASHIER_POSITION;
  document.getElementById("cashierLocation").textContent = LOCATION;
  fetch("demo/locations.json").then((r) => r.json()).then((locs) => {
    const loc = (Array.isArray(locs) ? locs : []).find((l) => l.location_id === LOCATION);
    if (loc) document.getElementById("cashierLocation").textContent = loc.location_name;
  }).catch((err) => console.warn("Failed to resolve location name", err));
  document.getElementById("fullscreenBtn")?.addEventListener("click", toggleFullscreen);
  const posMenuBtn = document.getElementById("posMenuBtn");
  const posMenuPanel = document.getElementById("posMenuPanel");
  if (posMenuBtn && posMenuPanel) {
    posMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = posMenuPanel.classList.contains("hidden");
      posMenuPanel.classList.toggle("hidden", !willOpen);
      posMenuBtn.setAttribute("aria-expanded", String(willOpen));
    });
    posMenuPanel.addEventListener("click", (e) => {
      if (e.target.closest(".menu-item")) {
        posMenuPanel.classList.add("hidden");
        posMenuBtn.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", (e) => {
      if (!posMenuPanel.classList.contains("hidden") && !posMenuPanel.contains(e.target) && !posMenuBtn.contains(e.target)) {
        posMenuPanel.classList.add("hidden");
        posMenuBtn.setAttribute("aria-expanded", "false");
      }
    });
  }
  enableWakeLock();
  chatBox = document.getElementById("chatBox");
  const chatToggle = document.getElementById("posChatToggle");
  if (chatBox && chatToggle) {
    initChatUI();
    chatToggle.addEventListener("click", () => {
      if (!POS_CHAT_ENABLED) {
        alert("💬 Chat is currently disabled by admin");
        return;
      }
      chatBox.classList.toggle("hidden");
      if (!chatBox.classList.contains("hidden")) {
        const badge = document.getElementById("chatUnreadBadge");
        if (badge) {
          badge.textContent = "";
          badge.classList.add("hidden");
        }
        loadPOSChat();
        document.getElementById("chatInput")?.focus();
      }
    });
  }
  const paintedFromCache = paintFromCachedPOSData();
  if (paintedFromCache) {
    loadAllData().then(() => {
      renderCategories();
      renderProducts();
      renderCart();
    }).catch((err) => {
      console.error(err);
      showInventoryToast(`${icon("alert-triangle", { size: 13 })} Showing last saved data — couldn't refresh`);
    });
  } else {
    showLoader("Loading POS data…");
    try {
      await loadAllData();
      renderCategories();
      renderProducts();
      renderCart();
    } catch (err) {
      console.error(err);
      alert("Failed to load POS data.");
    } finally {
      hideLoader();
    }
  }
  document.getElementById("logoutBtn")?.addEventListener("click", async () => {
    if (!await confirmLogout()) return;
    logout();
  });
  document.querySelector(".checkout")?.addEventListener("click", () => {
    if (!cart.length) {
      alert("No items in cart");
      return;
    }
    openPaymentModal(cart.reduce((sum, i) => sum + i.total, 0));
  });
  document.getElementById("clearOrderBtn")?.addEventListener("click", () => {
    cart = [];
    renderCart();
    renderProducts();
  });
  document.getElementById("cartPeekBar")?.addEventListener("click", () => {
    document.getElementById("cartPanel")?.classList.toggle("expanded");
  });
  document.getElementById("searchInput")?.addEventListener("input", (e) => {
    searchTerm = e.target.value.trim().toLowerCase();
    renderProducts();
  });
  updateSyncCounter();
  chatBox?.classList.add("hidden");
});
function paintFromCachedPOSData() {
  try {
    const cachedCategories = JSON.parse(demoStorage.getItem("categories") || "null");
    const cachedProducts = JSON.parse(demoStorage.getItem("products") || "null");
    const cachedRecipes = JSON.parse(demoStorage.getItem("recipes") || "null");
    const cachedInventory = JSON.parse(demoStorage.getItem("inventory") || "null");
    const cachedInventoryNames = JSON.parse(demoStorage.getItem("inventoryNames") || "null");
    const cachedConversionMap = JSON.parse(demoStorage.getItem("inventoryConversionMap") || "null");
    const cachedCatalogNames = JSON.parse(demoStorage.getItem("inventoryCatalogNames") || "null");
    const cachedReorderLevels = JSON.parse(demoStorage.getItem("inventoryReorderLevels") || "null");
    const cachedPosClosed = JSON.parse(demoStorage.getItem("posClosed") || "false");
    if (!cachedCategories || !cachedProducts || !cachedRecipes || !cachedInventory || !cachedInventoryNames) {
      return false;
    }
    categories = cachedCategories;
    products = cachedProducts;
    recipes = cachedRecipes;
    inventory = cachedInventory;
    inventoryNames = cachedInventoryNames;
    inventoryConversionMap = cachedConversionMap || {};
    inventoryCatalogNames = cachedCatalogNames || {};
    inventoryReorderLevels = cachedReorderLevels || {};
    renderCategories();
    renderProducts();
    renderCart();
    if (cachedPosClosed) {
      POS_CLOSED = true;
      enterSalesOnlyMode();
    }
    return true;
  } catch (err) {
    console.warn("Failed to read cached POS data", err);
    return false;
  }
}
async function loadAllData() {
  const today = getPHDate();
  const [inventoryResponse, categoriesData, productsData, inventoryItemsData, recipesData] = await Promise.all([getDailyInventoryItems(today, LOCATION), listCategories(), listProducts(), listInventoryItems(), listAllRecipes()]);
  inventoryReorderLevels = {};
  inventoryConversionMap = {};
  inventoryCatalogNames = {};
  inventoryItemsData.forEach((i) => {
    if (i.reorder_level !== void 0 && i.reorder_level !== null) {
      inventoryReorderLevels[i.item_id] = Number(i.reorder_level);
    }
    inventoryConversionMap[i.item_id] = { unit: i.unit || "", perServing: Number(i.quantity_per_serving) || 0 };
    if (i.active !== false) inventoryCatalogNames[i.item_id] = i.item_name;
  });
  if (inventoryResponse.status !== "OPEN") {
    POS_CLOSED = true;
    enterSalesOnlyMode();
  }
  const inventoryRows = inventoryResponse.items || [];
  applyInventoryGate(inventoryRows);
  inventory = {};
  inventoryNames = {};
  inventoryRows.forEach((r) => {
    inventory[r.item_id] = Number(r.remaining) || 0;
    inventoryNames[r.item_id] = r.item_name;
  });
  categories = Array.isArray(categoriesData) ? categoriesData : [];
  products = Array.isArray(productsData) ? productsData : [];
  recipes = recipesData || {};
  demoStorage.setItem("categories", JSON.stringify(categories));
  demoStorage.setItem("products", JSON.stringify(products));
  demoStorage.setItem("recipes", JSON.stringify(recipes));
  demoStorage.setItem("inventory", JSON.stringify(inventory));
  demoStorage.setItem("inventoryNames", JSON.stringify(inventoryNames));
  demoStorage.setItem("inventoryConversionMap", JSON.stringify(inventoryConversionMap));
  demoStorage.setItem("inventoryCatalogNames", JSON.stringify(inventoryCatalogNames));
  demoStorage.setItem("inventoryReorderLevels", JSON.stringify(inventoryReorderLevels));
  demoStorage.setItem("posClosed", JSON.stringify(POS_CLOSED));
}
async function refreshInventoryOnly({ silent = false } = {}) {
  if (!navigator.onLine) return;
  if (document.getElementById("paymentModal")?.classList.contains("hidden") === false) return;
  const today = getPHDate();
  try {
    if (!silent) {
      showInventoryToast(`${icon("refresh-cw", { size: 13 })} Syncing inventory…`);
    }
    const data = await getDailyInventoryItems(today, LOCATION);
    if (data.status !== "OPEN") {
      POS_CLOSED = true;
      enterSalesOnlyMode();
      return;
    }
    const rows = data.items || [];
    inventory = {};
    inventoryNames = {};
    rows.forEach((r) => {
      inventory[r.item_id] = Number(r.remaining) || 0;
      inventoryNames[r.item_id] = r.item_name;
    });
    applyInventoryGate(rows);
    renderProducts();
    window.__lastInventorySync = /* @__PURE__ */ new Date();
    if (!silent) {
      showInventoryToast(`${icon("check-circle", { size: 13 })} Inventory updated`);
    }
  } catch (err) {
    console.warn("Inventory refresh failed", err);
    if (!silent) {
      showInventoryToast(`${icon("alert-triangle", { size: 13 })} Inventory sync failed`);
    }
  }
}
function canSell(product, qty = 1) {
  if (!Object.keys(inventory).length) return false;
  const recipe = recipes[product.product_id];
  if (!recipe || !recipe.length) return false;
  return recipe.every((r) => {
    const available = inventory[r.item_id] || 0;
    const needed = Number(r.qty_used) * qty;
    return available >= needed;
  });
}
function deductLocalInventory(cartItems) {
  cartItems.forEach((item) => {
    const recipe = recipes[item.product_id];
    if (!recipe) return;
    recipe.forEach((r) => {
      inventory[r.item_id] = Math.max(0, (inventory[r.item_id] || 0) - r.qty_used * item.qty);
    });
  });
}
function getLowStockItems(product, qty = 1) {
  const recipe = recipes[product.product_id];
  if (!recipe || !Object.keys(inventory).length) return [];
  return recipe.map((r) => {
    const available = inventory[r.item_id] || 0;
    const needed = Number(r.qty_used) * qty;
    return { ...r, available, needed, item_name: r.item_name || r.item_id };
  }).filter((r) => r.available - r.needed <= getLowStockThreshold(r.item_id));
}
function createCategoryBtn(name, id, active = false) {
  const btn = document.createElement("button");
  btn.className = "category-btn" + (active ? " active" : "");
  btn.textContent = name;
  btn.onclick = () => {
    activeCategoryId = id;
    searchTerm = "";
    const searchBox = document.getElementById("searchInput");
    if (searchBox) searchBox.value = "";
    document.querySelectorAll("#categoryList .category-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderProducts();
  };
  return btn;
}
function renderCategories() {
  const el = document.getElementById("categoryList");
  if (!el) {
    console.warn("⚠️ categoryList not found in DOM");
    return;
  }
  el.innerHTML = "";
  el.appendChild(createCategoryBtn("All", null, true));
  categories.forEach((c) => {
    el.appendChild(createCategoryBtn(c.category_name, c.category_id));
  });
}
function renderProducts() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;
  grid.innerHTML = "";
  const searching = searchTerm.length > 0;
  products.filter((p) => p.active === true || p.active === "TRUE").filter((p) => searching || !activeCategoryId || p.category_id === activeCategoryId).filter((p) => !searching || `${p.product_name} ${p.product_code}`.toLowerCase().includes(searchTerm)).forEach((p) => {
    const disabled = !canSell(p);
    const lowStock = Object.keys(inventory).length && getLowStockItems(p).length > 0;
    const img = p.image_url?.trim() ? p.image_url : "images/placeholder.svg";
    const card = document.createElement("div");
    card.className = "product-card" + (disabled ? " disabled" : "") + (lowStock ? " low-stock" : "");
    card.innerHTML = `
  <div class="recipe-indicator"  ${disabled ? "style='opacity:.4;pointer-events:none'" : ""}
       onclick="showRecipeInfo('${p.product_id}', event)">
    ${icon("flask-conical", { size: 14 })}
  </div>

  <div class="product-img">
    <img src="${img}" loading="lazy"
         onerror="this.src='images/placeholder.svg'">
  </div>

  <div class="product-info">
    <div class="product-code">${p.product_code}</div>
    <div class="product-name">${p.product_name}</div>
    <div class="product-price">₱${Number(p.price).toFixed(2)}</div>
  </div>
`;
    if (!disabled) card.onclick = () => addToCart(p);
    grid.appendChild(card);
  });
}
function addToCart(p) {
  const existing = cart.find((i) => i.product_id === p.product_id);
  const nextQty = existing ? existing.qty + 1 : 1;
  if (POS_CLOSED) {
    alert("🔒 Inventory is closed.");
    return;
  }
  if (!canSell(p, nextQty)) {
    alert("❌ Not enough stock");
    return;
  }
  const lowItems = getLowStockItems(p, nextQty);
  if (lowItems.length) {
    console.warn("Low stock warning:", lowItems);
  }
  if (existing) {
    existing.qty = nextQty;
    existing.total = existing.qty * existing.price;
  } else {
    cart.push({ product_id: p.product_id, product_name: p.product_name, price: Number(p.price), qty: 1, total: Number(p.price) });
  }
  setTimeout(renderCart, 0);
  renderProducts();
}
function renderCart() {
  const tbody = document.getElementById("orderTable");
  const sumEl = document.getElementById("sumTotal");
  if (!tbody || !sumEl) {
    console.warn("⚠️ Cart table not ready yet");
    return;
  }
  let sum = 0;
  let rows = "";
  cart.forEach((i, idx) => {
    sum += i.total;
    rows += `
      <tr>
        <td>${idx + 1}</td>
        <td>${i.product_name}</td>
        <td>${i.qty}</td>
        <td>₱${i.price.toFixed(2)}</td>
        <td>₱${i.total.toFixed(2)}</td>
      </tr>
    `;
  });
  tbody.innerHTML = rows;
  sumEl.textContent = sum.toFixed(2);
  const peekText = document.getElementById("cartPeekText");
  if (peekText) {
    const itemCount = cart.reduce((n, i) => n + (Number(i.qty) || 0), 0);
    peekText.textContent = `${itemCount} item${itemCount === 1 ? "" : "s"} · ₱${sum.toFixed(2)}`;
  }
}
async function checkoutPOS(cartItems) {
  if (POS_CLOSED) {
    alert("🔒 Inventory is closed. Sales are disabled.");
    return;
  }
  if (!cartItems || !cartItems.length) {
    alert("No items in cart");
    return;
  }
  if (!window.__lastPayment) {
    alert("Payment not confirmed");
    return;
  }
  const warnings = cartItems.flatMap((i) => getLowStockItems({ product_id: i.product_id }, i.qty));
  if (warnings.length) {
    console.warn("Low stock items:", warnings);
  }
  if (!window.__lastPayment?.payment_status) {
    console.warn("⚠️ Payment status missing, forcing EXACT");
    window.__lastPayment.payment_status = "EXACT";
  }
  const ref = "ORD-" + Date.now();
  try {
    const itemsPayload = cartItems.map((i) => ({ product_id: i.product_id, qty: i.qty, price: i.price, total: i.qty * i.price }));
    if (!navigator.onLine) {
      const pending = getPendingOrders();
      pending.push({ ref_id: ref, staff_id: STAFF_ID, location: LOCATION, items: itemsPayload, payment: window.__lastPayment, time: Date.now() });
      setPendingOrders(pending);
      delete window.__lastPayment;
      updateSyncCounter();
      return;
    }
    let data;
    try {
      data = await checkoutOrderSupabase(ref, STAFF_ID, LOCATION, itemsPayload, window.__lastPayment);
    } catch (netErr) {
      console.warn("Checkout request failed, queued for retry:", ref, netErr);
      const pending = getPendingOrders();
      pending.push({ ref_id: ref, staff_id: STAFF_ID, location: LOCATION, items: itemsPayload, payment: window.__lastPayment, time: Date.now() });
      setPendingOrders(pending);
      updateSyncCounter();
      delete window.__lastPayment;
      return;
    }
    if (!data.success) {
      console.error("Checkout rejected by server:", ref, data.error);
      setFailedOrders(getFailedOrders().concat([{ ref_id: ref, staff_id: STAFF_ID, location: LOCATION, items: itemsPayload, payment: window.__lastPayment, error: data.error || "Unknown error", failed_at: Date.now() }]));
      recordFailedCheckout(ref, STAFF_ID, LOCATION, itemsPayload, window.__lastPayment, data.error || "Unknown error").catch((err) => console.warn("Failed to mirror failed checkout server-side:", err));
      alert(`⚠️ Checkout could not be recorded and needs manual review:

${ref}: ${data.error || "Unknown error"}`);
      delete window.__lastPayment;
      return;
    }
    if (navigator.onLine) {
      refreshInventoryOnly({ silent: true });
    }
    delete window.__lastPayment;
  } catch (err) {
    console.error(err);
    alert("❌ Checkout failed");
  } finally {
  }
}
let pendingPayment = null;
function openPaymentModal(total) {
  pendingPayment = { total };
  paidValue = "0";
  document.getElementById("paidDisplay").textContent = "₱0.00";
  document.getElementById("changeAmount").textContent = "₱0.00";
  document.getElementById("payTotal").textContent = `₱${Number(total).toFixed(2)}`;
  document.getElementById("gcashRef").value = "";
  const methodSelect = document.getElementById("paymentMethod");
  if (methodSelect) methodSelect.value = "CASH";
  document.getElementById("methodBadge").textContent = "CASH";
  document.getElementById("gcashRefRow")?.classList.add("hidden");
  document.getElementById("gcashQrRow")?.classList.add("hidden");
  const btn = document.getElementById("confirmPaymentBtn");
  btn.classList.remove("enabled");
  btn.disabled = true;
  document.getElementById("paymentModal").classList.remove("hidden");
}
function closePaymentModal() {
  document.getElementById("paymentModal").classList.add("hidden");
  pendingPayment = null;
}
document.getElementById("paymentMethod")?.addEventListener("change", (e) => {
  const method = e.target.value;
  const badge = document.getElementById("methodBadge");
  if (badge) badge.textContent = method;
  const isGCash = method === "GCASH";
  document.getElementById("gcashRefRow")?.classList.toggle("hidden", !isGCash);
  document.getElementById("gcashQrRow")?.classList.toggle("hidden", !isGCash);
});
function confirmPayment() {
  if (document.getElementById("confirmPaymentBtn").disabled) {
    return;
  }
  const paid = Number(paidValue);
  const method = document.getElementById("paymentMethod").value;
  const isGCash = method === "GCASH";
  const ref = document.getElementById("gcashRef").value || "";
  const total = pendingPayment?.total || 0;
  if (paid < total) {
    alert("❌ Insufficient payment");
    return;
  }
  const payment_status = paid < total ? "UNDERPAID" : paid > total ? "OVERPAID" : "EXACT";
  window.__lastPayment = { total_bill: total, amount_paid: paid, change: paid - total, payment_method: method, gcash_payment: isGCash, gcash_ref: ref, payment_status };
  const currentCart = [...cart];
  cart = [];
  renderCart();
  renderProducts();
  deductLocalInventory(currentCart);
  closePaymentModal();
  checkoutPOS(currentCart);
}
let paidValue = "0";
function keypadInput(val) {
  if (val === "." && paidValue.includes(".")) return;
  if (paidValue === "0" && val !== ".") {
    paidValue = val;
  } else {
    paidValue += val;
  }
  updatePaidDisplay();
}
function keypadBackspace() {
  paidValue = paidValue.slice(0, -1) || "0";
  updatePaidDisplay();
}
function updatePaidDisplay() {
  const paid = Number(paidValue) || 0;
  const total = pendingPayment?.total || 0;
  document.getElementById("paidDisplay").textContent = `₱${paid.toFixed(2)}`;
  const change = paid - total;
  document.getElementById("changeAmount").textContent = `₱${Math.max(change, 0).toFixed(2)}`;
  const btn = document.getElementById("confirmPaymentBtn");
  if (paid >= total) {
    btn.disabled = false;
    btn.classList.add("enabled");
  } else {
    btn.disabled = true;
    btn.classList.remove("enabled");
  }
}
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch((err) => {
      alert("Fullscreen not supported");
      console.error(err);
    });
  } else {
    document.exitFullscreen();
  }
}
function getPendingOrders() {
  return JSON.parse(demoStorage.getItem("pendingOrders") || "[]");
}
function setPendingOrders(arr) {
  demoStorage.setItem("pendingOrders", JSON.stringify(arr));
  updateSyncCounter();
}
function getFailedOrders() {
  return JSON.parse(demoStorage.getItem("failedOrders") || "[]");
}
function setFailedOrders(arr) {
  demoStorage.setItem("failedOrders", JSON.stringify(arr));
}
function updateSyncCounter() {
  const pending = getPendingOrders();
  const failed = getFailedOrders();
  const el = document.getElementById("syncCount");
  if (!el) return;
  if (SYNC_IN_PROGRESS) {
    el.textContent = "⟳";
    el.classList.remove("hidden", "sync-count-warn");
    return;
  }
  const count = pending.length + failed.length;
  if (!count) {
    el.classList.add("hidden");
    return;
  }
  el.textContent = count;
  el.classList.toggle("sync-count-warn", failed.length > 0);
  el.classList.remove("hidden");
}
function saveOrderLocally(order) {
  const pending = getPendingOrders();
  pending.push({ ...order, synced: false, created_at: Date.now() });
  setPendingOrders(pending);
}
document.getElementById("stocksBtn")?.addEventListener("click", openStocks);
document.getElementById("pettyCashBtn")?.addEventListener("click", openPettyCash);
document.getElementById("addInventoryBtn")?.addEventListener("click", openAddInventory);
document.getElementById("syncBtn")?.addEventListener("click", async () => {
  if (!navigator.onLine) {
    showInventoryToast(`${icon("alert-triangle", { size: 13 })} You're offline — orders will sync automatically once you're back online`);
    return;
  }
  const pendingBefore = getPendingOrders().length;
  const failedBefore = getFailedOrders().length;
  if (pendingBefore) {
    showInventoryToast(`${icon("refresh-cw", { size: 13 })} Syncing ${pendingBefore} order${pendingBefore === 1 ? "" : "s"}…`);
    await syncPendingOrders();
  }
  await refreshInventoryOnly({ silent: true });
  const pendingAfter = getPendingOrders().length;
  const failed = getFailedOrders();
  if (failed.length && failed.length === failedBefore) {
    alert(`⚠️ ${failed.length} order${failed.length === 1 ? "" : "s"} still need${failed.length === 1 ? "s" : ""} manual review:

` + failed.map((o) => `${o.ref_id}: ${o.error}`).join("\n"));
  } else if (!failed.length) {
    showInventoryToast(pendingAfter === 0 ? `${icon("check-circle", { size: 13 })} Synced — inventory up to date` : `${icon("alert-triangle", { size: 13 })} ${pendingAfter} order${pendingAfter === 1 ? "" : "s"} still pending — will retry automatically`);
  }
});
async function openStocks() {
  const tbody = document.getElementById("stocksTable");
  tbody.innerHTML = "<tr><td colspan='3' class='pos-modal-empty'>Loading…</td></tr>";
  document.getElementById("stocksModal").classList.remove("hidden");
  try {
    const today = getPHDate();
    const data = await getDailyInventoryItems(today, LOCATION);
    if (data.status !== "OPEN") {
      tbody.innerHTML = `<tr><td colspan='3' class="pos-modal-empty">${icon("lock", { size: 20 })}<br>Inventory is closed.</td></tr>`;
      return;
    }
    const rows = sortByInventoryOrder(data.items || [], (r) => r.item_id);
    tbody.innerHTML = "";
    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan='3' class="pos-modal-empty">${icon("clipboard-list", { size: 20 })}<br>No inventory data.</td></tr>`;
      return;
    }
    rows.forEach((r) => {
      const added = Number(r.qty_added) || 0;
      const remaining = Number(r.remaining) || 0;
      const conv = inventoryConversionMap[r.item_id];
      const addedEquiv = conv && conv.perServing ? ` <small style="color:var(--apple-text-secondary)">(${(added * conv.perServing).toLocaleString()} ${conv.unit})</small>` : "";
      const remainingEquiv = conv && conv.perServing ? ` <small style="color:var(--apple-text-secondary)">(${(remaining * conv.perServing).toLocaleString()} ${conv.unit})</small>` : "";
      tbody.insertAdjacentHTML("beforeend", `
        <tr>
          <td>${r.item_name}</td>
          <td>${added}${addedEquiv}</td>
          <td>${remaining}${remainingEquiv}</td>
        </tr>
      `);
    });
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td colspan='3' class="pos-modal-empty">${icon("alert-triangle", { size: 20 })}<br>Failed to load inventory.</td></tr>`;
  }
}
async function syncPendingOrders() {
  if (!navigator.onLine || SYNC_IN_PROGRESS) return;
  SYNC_IN_PROGRESS = true;
  const pending = getPendingOrders();
  if (!pending.length) {
    SYNC_IN_PROGRESS = false;
    return;
  }
  const remaining = [...pending];
  const rejected = [];
  for (const o of pending) {
    let data;
    try {
      data = await checkoutOrderSupabase(o.ref_id, o.staff_id, o.location, o.items, o.payment || {});
    } catch (err) {
      console.warn("Sync failed for order:", o.ref_id, err);
      SYNC_IN_PROGRESS = false;
      updateSyncCounter();
      return;
    }
    remaining.shift();
    setPendingOrders(remaining);
    if (!data.success) {
      console.error("Order rejected by server:", o.ref_id, data.error);
      rejected.push({ ...o, error: data.error || "Unknown error", failed_at: Date.now() });
      recordFailedCheckout(o.ref_id, o.staff_id, o.location, o.items, o.payment || {}, data.error || "Unknown error").catch((err) => console.warn("Failed to mirror failed checkout server-side:", err));
    }
  }
  if (rejected.length) {
    setFailedOrders(getFailedOrders().concat(rejected));
    alert(`⚠️ ${rejected.length} order${rejected.length === 1 ? "" : "s"} could not be recorded and need${rejected.length === 1 ? "s" : ""} manual review:

` + rejected.map((o) => `${o.ref_id}: ${o.error}`).join("\n"));
  }
  SYNC_IN_PROGRESS = false;
  updateSyncCounter();
  console.log("✅ Offline orders synced");
}
function lockPosUI() {
  document.querySelectorAll("button, input, select").forEach((el) => {
    el.disabled = true;
  });
  const overlay = document.createElement("div");
  overlay.id = "posLockedOverlay";
  overlay.innerHTML = `
    <div class="pos-locked-box">
      ${icon("lock")} POS is locked<br>
      <small>Inventory day has been closed</small>
    </div>
  `;
  document.body.appendChild(overlay);
}
function closeStocks() {
  document.getElementById("stocksModal").classList.add("hidden");
}
let lastPettyCashSummary = null;
async function openPettyCash() {
  const content = document.getElementById("pettyCashContent");
  content.innerHTML = `<div class="pos-modal-empty">Loading…</div>`;
  document.getElementById("pettyCashModal").classList.remove("hidden");
  try {
    const today = getPHDate();
    const data = await getPettyCashSummary(today, LOCATION);
    renderPettyCash(data);
  } catch (err) {
    console.error(err);
    content.innerHTML = `<div class="pos-modal-empty">${icon("alert-triangle", { size: 20 })}<br>Failed to load petty cash.</div>`;
  }
}
function renderPettyCash(data) {
  lastPettyCashSummary = data;
  const content = document.getElementById("pettyCashContent");
  if (!data || !data.success) {
    content.innerHTML = `<div class="pos-modal-empty">${data?.error || "No inventory day found for today"}</div>`;
    return;
  }
  const expenses = data.expenses || [];
  content.innerHTML = `
    <div class="pc-row">
      <div class="pc-box">
        <label>Petty Cash Fund</label>
        <div style="display:flex;gap:8px">
          <input id="pcFund" type="number" min="0" step="0.01" value="${data.petty_cash_fund}">
          <button id="pcSaveFundBtn" class="pos-modal-save-btn">${icon("save", { size: 14 })} Save</button>
        </div>
      </div>
      <div class="pc-box">
        <label>Remaining PCF</label>
        <div class="pc-remaining-value">₱${Number(data.remaining_petty_cash).toFixed(2)}</div>
      </div>
    </div>

    <div class="pos-modal-section-title">${icon("plus", { size: 12 })} Add Expense</div>
    <div class="pc-expense-form">
      <div class="pc-field">
        <label>Description</label>
        <input id="pcExpDescription" placeholder="e.g. Gas for delivery">
      </div>
      <div class="pc-field" style="max-width:110px">
        <label>Amount</label>
        <input id="pcExpAmount" type="number" min="0" step="0.01" placeholder="0.00">
      </div>
      <div class="pc-field">
        <label>Remarks</label>
        <input id="pcExpRemarks" placeholder="Optional">
      </div>
      <button id="pcSaveExpenseBtn" class="pos-modal-save-btn">Save</button>
    </div>

    <div class="pos-modal-section-title">Expenses Today</div>
    <div class="sales-table-wrapper" style="max-height:180px">
      <table>
        <thead>
          <tr><th>Description</th><th>Amount</th><th>Remarks</th></tr>
        </thead>
        <tbody>
          ${!expenses.length ? `<tr><td colspan="3" class="pos-modal-empty">No expenses logged for today</td></tr>` : expenses.map((e) => `
              <tr>
                <td>${e.description}</td>
                <td>₱${Number(e.amount).toFixed(2)}</td>
                <td>${e.remarks || ""}</td>
              </tr>
            `).join("")}
        </tbody>
      </table>
    </div>
  `;
  document.getElementById("pcSaveFundBtn").onclick = savePettyCashFund;
  document.getElementById("pcSaveExpenseBtn").onclick = saveExpense;
}
async function savePettyCashFund() {
  if (!lastPettyCashSummary?.daily_id) return;
  const fund = Number(document.getElementById("pcFund").value) || 0;
  const btn = document.getElementById("pcSaveFundBtn");
  btn.disabled = true;
  try {
    await updateDailyFinanceSupabase(lastPettyCashSummary.daily_id, fund);
    openPettyCash();
  } catch (err) {
    console.error(err);
    alert("❌ " + err.message);
    btn.disabled = false;
  }
}
async function saveExpense() {
  if (!lastPettyCashSummary?.daily_id) return;
  const description = document.getElementById("pcExpDescription").value.trim();
  const amount = Number(document.getElementById("pcExpAmount").value);
  const remarks = document.getElementById("pcExpRemarks").value.trim();
  if (!description) {
    alert("Expense description is required");
    return;
  }
  if (!amount || amount <= 0) {
    alert("Amount must be greater than 0");
    return;
  }
  const btn = document.getElementById("pcSaveExpenseBtn");
  btn.disabled = true;
  try {
    await addExpenseSupabase(lastPettyCashSummary.daily_id, description, amount, remarks);
    openPettyCash();
  } catch (err) {
    console.error(err);
    alert("❌ " + err.message);
    btn.disabled = false;
  }
}
function closePettyCash() {
  document.getElementById("pettyCashModal").classList.add("hidden");
}
window.closePettyCash = closePettyCash;
async function openAddInventory() {
  if (POS_CLOSED) {
    alert("Today's inventory isn't open yet — ask an admin/manager to start it before adding stock.");
    return;
  }
  const list = document.getElementById("addInventoryList");
  const errorEl = document.getElementById("addInventorySaveError");
  errorEl.classList.add("hidden");
  const itemIds = sortByInventoryOrder(Object.keys(inventoryCatalogNames), (id) => id);
  list.innerHTML = !itemIds.length ? `<div class="pos-modal-empty">No inventory items found.</div>` : itemIds.map((id) => {
    const name = inventoryCatalogNames[id];
    const remaining = inventory[id] || 0;
    const conv = inventoryConversionMap[id] || {};
    const unit = conv.unit || "";
    const perServing = conv.perServing || 0;
    const remainingEquiv = perServing ? ` (${(remaining * perServing).toLocaleString()}${unit})` : "";
    return `
          <div class="inv-item-row">
            <div class="inv-item-info">
              <div class="inv-item-name">${name}${unit ? ` <span class="inv-item-unit">(${unit})</span>` : ""}</div>
              <div class="inv-item-current">Currently: ${remaining}${remainingEquiv}</div>
            </div>
            <input type="number" min="0"
              data-id="${id}"
              data-yield="${perServing}"
              data-unit="${unit}"
              class="add-inventory-qty"
              placeholder="${unit ? `Total ${unit}` : "Qty"}">
            <div class="add-inventory-yield">—</div>
          </div>
        `;
  }).join("");
  if (itemIds.length) bindAddInventoryYieldInputs();
  document.getElementById("addInventoryModal").classList.remove("hidden");
}
function inputToQty(input) {
  const raw = Number(input.value) || 0;
  const perServing = Number(input.dataset.yield) || 0;
  return perServing ? raw / perServing : raw;
}
function bindAddInventoryYieldInputs() {
  document.querySelectorAll("#addInventoryList .add-inventory-qty").forEach((input) => {
    const yieldEl = input.nextElementSibling;
    input.addEventListener("input", () => {
      const raw = Number(input.value) || 0;
      if (!raw) {
        yieldEl.textContent = "—";
        return;
      }
      const qty = inputToQty(input);
      yieldEl.textContent = `= ${qty.toLocaleString(void 0, { maximumFractionDigits: 2 })} qty`;
    });
  });
}
function saveAddInventory() {
  const inputs = document.querySelectorAll("#addInventoryList [data-id]");
  const items = [];
  inputs.forEach((i) => {
    const qty = Math.round(inputToQty(i) * 100) / 100;
    if (qty > 0) items.push({ item_id: i.dataset.id, qty });
  });
  const errorEl = document.getElementById("addInventorySaveError");
  errorEl.classList.add("hidden");
  if (!items.length) {
    errorEl.textContent = "No quantities entered";
    errorEl.classList.remove("hidden");
    return;
  }
  const saveBtn = document.getElementById("addInventorySaveBtn");
  saveBtn.disabled = true;
  addDailyInventorySupabase(getPHDate(), LOCATION, CASHIER_NAME || STAFF_ID, items).then(() => {
    return refreshInventoryOnly().then(closeAddInventory);
  }).catch((err) => {
    console.error(err);
    errorEl.textContent = err.message || "Failed to save inventory";
    errorEl.classList.remove("hidden");
    saveBtn.disabled = false;
  }).finally(() => {
    saveBtn.disabled = false;
  });
}
function closeAddInventory() {
  document.getElementById("addInventoryModal").classList.add("hidden");
}
window.closeAddInventory = closeAddInventory;
window.saveAddInventory = saveAddInventory;
document.getElementById("clockInOutBtn")?.addEventListener("click", openClockIn);
async function openClockIn() {
  document.getElementById("clockInModal").classList.remove("hidden");
  await loadClockInData();
}
function closeClockIn() {
  document.getElementById("clockInModal").classList.add("hidden");
}
window.closeClockIn = closeClockIn;
async function loadClockInData() {
  const tbody = document.getElementById("clockInTable");
  tbody.innerHTML = "<tr><td colspan='3'>Loading…</td></tr>";
  try {
    const [status, roster] = await Promise.all([getStaffStatus(), listStaff()]);
    const idsHere = new Set(roster.filter((s) => String(s.location_id).trim() === String(LOCATION).trim()).map((s) => s.staff_id));
    const data = { ...status, staff: (status.staff || []).filter((s) => idsHere.has(s.staff_id)) };
    renderClockInTable(data);
  } catch (err) {
    console.error(err);
    tbody.innerHTML = "<tr><td colspan='3'>Failed to load staff.</td></tr>";
  }
}
function renderClockInTable(data) {
  const tbody = document.getElementById("clockInTable");
  if (!data || !data.success) {
    tbody.innerHTML = `<tr><td colspan='3'>${data?.error || "Failed to load staff."}</td></tr>`;
    return;
  }
  const staff = data.staff || [];
  if (!staff.length) {
    tbody.innerHTML = "<tr><td colspan='3'>No active staff at this location.</td></tr>";
    return;
  }
  tbody.innerHTML = "";
  staff.forEach((s) => {
    const statusCell = !s.enrolled ? "Not enrolled" : s.status === "IN" ? `In since ${s.clock_in_time || "—"}` : s.clock_out_time ? `Out (last: ${s.clock_out_time})` : "Not clocked in today";
    const clockAction = s.status === "IN" ? "clockOut" : "clockIn";
    const clockLabel = s.status === "IN" ? "Clock Out" : "Clock In";
    const clockIcon = s.status === "IN" ? "log-out" : "log-in";
    const actionCell = `
      ${s.enrolled ? `<button class="clockinout-btn" data-staff-id="${s.staff_id}" data-creds='${JSON.stringify(s.credential_ids || [])}' data-action="${clockAction}">${icon(clockIcon, { size: 14 })} ${clockLabel}</button>` : ""}
      <button class="enroll-staff-btn" data-staff-id="${s.staff_id}" data-name="${(s.name || "").replace(/"/g, "&quot;")}">${icon("fingerprint", { size: 14 })} ${s.enrolled ? "Enroll this device" : "Enroll"}</button>
    `;
    tbody.insertAdjacentHTML("beforeend", `
      <tr>
        <td>${s.name}</td>
        <td>${statusCell}</td>
        <td>${actionCell}</td>
      </tr>
    `);
  });
  tbody.querySelectorAll(".clockinout-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const credentialIds = JSON.parse(btn.dataset.creds || "[]");
      clockInOut(btn.dataset.staffId, credentialIds, btn.dataset.action);
    });
  });
  tbody.querySelectorAll(".enroll-staff-btn").forEach((btn) => {
    btn.addEventListener("click", () => enrollStaff(btn.dataset.staffId, btn.dataset.name));
  });
}
function base64urlToBuffer(base64url) {
  const padded = base64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(base64url.length + (4 - base64url.length % 4) % 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}
async function enrollStaff(staffId, name) {
  if (!window.PublicKeyCredential) {
    alert("This device/browser doesn't support biometric enrollment.");
    return;
  }
  try {
    const credential = await demoCredentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "Magayon POS" }, user: { id: new TextEncoder().encode(staffId), name: staffId, displayName: name || staffId }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" }, attestation: "none", timeout: 6e4 } });
    if (!credential) throw new Error("Enrollment was cancelled");
    await enrollBiometricSupabase(staffId, credential.id);
    await loadClockInData();
  } catch (err) {
    console.error(err);
    alert("❌ " + (err.message || "Enrollment failed"));
  }
}
async function clockInOut(staffId, credentialIds, action) {
  if (!window.PublicKeyCredential) {
    alert("This device/browser doesn't support biometric verification.");
    return;
  }
  try {
    const assertion = await demoCredentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: credentialIds.map((id) => ({ type: "public-key", id: base64urlToBuffer(id), transports: ["internal"] })), userVerification: "required", timeout: 6e4 } });
    if (!assertion) throw new Error("Verification was cancelled");
    await clockInOutSupabase(staffId, action);
    await loadClockInData();
  } catch (err) {
    console.error(err);
    alert('❌ Verification failed — this device may not be enrolled yet for this person. Try "Enroll this device" instead.');
  }
}
function closeSales() {
  document.getElementById("salesModal").classList.add("hidden");
}
window.closeSales = closeSales;
function renderSalesTable(orders) {
  const tbody = document.getElementById("salesBody");
  const totalEl = document.getElementById("sumGross");
  tbody.innerHTML = "";
  let grandTotal = 0;
  let cashTotal = 0;
  let gcashTotal = 0;
  if (!orders.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="pos-modal-empty">
          ${icon("receipt", { size: 20 })}<br>No sales today
        </td>
      </tr>`;
    totalEl.textContent = "0.00";
    document.getElementById("sumCash").textContent = "0.00";
    document.getElementById("sumGcash").textContent = "0.00";
    return;
  }
  orders.forEach((o, i) => {
    const transactionTotal = (o.items || []).reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    grandTotal += transactionTotal;
    const method = o.payment?.payment_method || "CASH";
    if (method === "GCASH") {
      gcashTotal += transactionTotal;
    } else {
      cashTotal += transactionTotal;
    }
    tbody.insertAdjacentHTML("beforeend", `
      <tr style="background:#f4f4f4;font-weight:600">
        <td>${i + 1}</td>
        <td>
          ${o.ref_id}<br>
          <small>${formatDateTime(o.datetime)}</small>
            <small>
              <span class="payment-badge ${o.payment?.payment_method === "GCASH" ? "payment-gcash" : "payment-cash"}">
  ${o.payment?.payment_method || "CASH"}
</span>
           </small>
        </td>
        <td></td>
        <td>${o.cashier || "-"}</td>
        <td>₱${transactionTotal.toFixed(2)}</td>
      </tr>
    `);
    (o.items || []).forEach((item) => {
      tbody.insertAdjacentHTML("beforeend", `
        <tr>
          <td></td>
          <td>${item.product_name}</td>
          <td>${item.qty || 0}</td>
          <td></td>
          <td>₱${Number(item.total || 0).toFixed(2)}</td>
        </tr>
      `);
    });
  });
  totalEl.textContent = grandTotal.toFixed(2);
  document.getElementById("sumCash").textContent = cashTotal.toFixed(2);
  document.getElementById("sumGcash").textContent = gcashTotal.toFixed(2);
}
function formatDateTime(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleString(void 0, { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: true });
}
function performLogout() {
  disableWakeLock();
  demoStorage.removeItem("userLocation");
  demoStorage.removeItem("staff_id");
  demoStorage.removeItem("userName");
  demoStorage.removeItem("userPosition");
  alert("👋 Logged out");
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {
    });
  }
  window.location.href = "index.html";
}
function updateNetStatus() {
  const el = document.getElementById("netStatus");
  if (!el) return;
  if (navigator.onLine) {
    el.textContent = "ONLINE";
    el.className = "net online";
  } else {
    el.textContent = "OFFLINE";
    el.className = "net offline";
  }
}
function incrementUnread() {
  const badge = document.getElementById("chatUnreadBadge");
  if (!badge) return;
  const n = Number(badge.textContent || 0) + 1;
  badge.textContent = n;
  badge.classList.remove("hidden");
}
let lastChatHash = "";
let chatLoading = false;
async function loadPOSChat() {
  if (!POS_CHAT_ENABLED) return;
  if (chatLoading) return;
  chatLoading = true;
  const loc = demoStorage.getItem("userLocation");
  if (!loc) {
    chatLoading = false;
    return;
  }
  try {
    const messages = await listChatMessages(loc);
    const hash = JSON.stringify(messages);
    if (hash !== lastChatHash) {
      if (chatBox.classList.contains("hidden")) {
        incrementUnread();
      }
      lastChatHash = hash;
      renderChatMessages(messages);
    }
  } catch (err) {
    console.warn("⚠️ POS chat load failed", err);
  } finally {
    chatLoading = false;
  }
}
function scheduleChatPoll() {
  const isOpen = chatBox && !chatBox.classList.contains("hidden");
  setTimeout(() => {
    if (POS_CHAT_ENABLED && chatBox) loadPOSChat();
    scheduleChatPoll();
  }, isOpen ? 3e3 : 2e4);
}
scheduleChatPoll();
function initChatUI() {
  if (!chatBox) return;
  chatBox.innerHTML = `
  <div class="chat-header">
    Admin Chat
  </div>

  <div id="chatMessages" class="pos-chat-messages"></div>

  <div class="pos-chat-input">
    <input id="chatInput" placeholder="Type a message…" />
    <button id="chatSendBtn">Send</button>
  </div>
`;
  document.getElementById("chatSendBtn").onclick = sendChat;
  document.getElementById("chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendChat();
    }
  });
}
function renderChatMessages(messages = []) {
  const box = document.getElementById("chatMessages");
  if (!box) return;
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  box.innerHTML = messages.map((m) => `
    <div class="chat-msg ${m.sender_role === "CASHIER" ? "me" : "other"}">
      ${m.message}
    </div>
  `).join("");
  if (atBottom) {
    box.scrollTop = box.scrollHeight;
  }
}
function sendChat() {
  if (!POS_CHAT_ENABLED) {
    alert("💬 Chat is currently disabled by admin");
    return;
  }
  const input = document.getElementById("chatInput");
  if (!input) return;
  const msg = input.value.trim();
  if (!msg) return;
  sendChatMessageSupabase("CASHIER", STAFF_ID, LOCATION, msg).then(() => loadPOSChat());
  input.value = "";
}
window.addEventListener("online", updateNetStatus);
window.addEventListener("offline", updateNetStatus);
updateNetStatus();
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState === "visible") {
    await new Promise((r) => setTimeout(r, 500));
    enableWakeLock();
  }
});
;
document.getElementById("salesBtn")?.addEventListener("click", async () => {
  const tbody = document.getElementById("salesBody");
  const totalEl = document.getElementById("sumGross");
  if (!navigator.onLine) {
    alert("📴 Sales report unavailable offline");
    return;
  }
  if (!tbody || !totalEl) {
    alert("Sales report UI missing");
    return;
  }
  tbody.innerHTML = `
    <tr>
      <td colspan="5" class="pos-modal-empty">
        Loading today's sales…
      </td>
    </tr>`;
  totalEl.textContent = "0.00";
  document.getElementById("salesModal").classList.remove("hidden");
  try {
    showLoader("Loading sales report…");
    const orders = await listTodaySales(getPHDate(), LOCATION);
    if (!Array.isArray(orders)) {
      throw new Error("Invalid sales data");
    }
    renderSalesTable(orders);
  } catch (err) {
    console.error("Sales report error:", err);
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="pos-modal-empty">
          ${icon("alert-triangle", { size: 20, style: "color:var(--apple-red)" })}<br>Failed to load sales
        </td>
      </tr>`;
  } finally {
    hideLoader();
  }
});
window.addEventListener("online", syncPendingOrders);
window.keypadInput = keypadInput;
window.keypadBackspace = keypadBackspace;
window.confirmPayment = confirmPayment;
window.closePaymentModal = closePaymentModal;
window.closeStocks = closeStocks;
window.__products = () => products;
window.__categories = () => categories;
window.__inventory = () => inventory;
window.__recipes = () => recipes;
setInterval(() => {
  if (navigator.onLine) {
    syncPendingOrders();
  }
}, 5e3);
setInterval(() => {
  refreshInventoryOnly({ silent: true });
}, 3e4);
let deployedOrderJsLastModified = null;
async function checkForNewDeploy() {
  if (!navigator.onLine) return;
  try {
    const res = await fetch("order.js", { method: "HEAD", cache: "no-store" });
    const lastModified = res.headers.get("last-modified");
    if (!lastModified) return;
    if (deployedOrderJsLastModified === null) {
      deployedOrderJsLastModified = lastModified;
      return;
    }
    if (lastModified === deployedOrderJsLastModified) return;
    const paymentOpen = !document.getElementById("paymentModal")?.classList.contains("hidden");
    if (!cart.length && !paymentOpen) {
      location.reload();
    } else {
      showUpdateAvailableBanner();
    }
  } catch (err) {
  }
}
function showUpdateAvailableBanner() {
  if (document.getElementById("updateAvailableBanner")) return;
  const banner = document.createElement("div");
  banner.id = "updateAvailableBanner";
  banner.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;background:#2563eb;color:#fff;text-align:center;padding:10px 16px;font-size:14px;cursor:pointer;font-family:inherit";
  banner.innerHTML = `${icon("refresh-cw", { size: 14 })} A new version is available — tap to refresh`;
  banner.onclick = () => location.reload();
  document.body.prepend(banner);
}
checkForNewDeploy();
setInterval(checkForNewDeploy, 5 * 60 * 1e3);
