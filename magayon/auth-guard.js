import { demoStorage } from "./demo/backend.js";
import { onAuthStateChanged, signOut } from "./demo/firebase.js";
import { doc, getDoc } from "./demo/firebase.js";
import { auth, db } from "./firebase-config.js";
export const ROLES = { CASHIER: "cashier", MANAGER: "manager", ADMIN: "admin", OWNER: "owner", IT_ADMIN: "it_admin" };
export const FULL_ACCESS_ROLES = [ROLES.ADMIN, ROLES.IT_ADMIN, ROLES.OWNER];
export const DEFAULT_ROLE_PAGES = { [ROLES.MANAGER]: ["dashboard", "dailySales", "dailyInventory", "salesExpensesTracker", "locationStaffAttendance"] };
export function hasFullAccess(role) {
  return FULL_ACCESS_ROLES.includes(role);
}
export async function getAllowedPages(role) {
  if (hasFullAccess(role)) return null;
  let overrides = null;
  try {
    const snap = await getDoc(doc(db, "config", "rolePermissions"));
    if (snap.exists()) overrides = snap.data();
  } catch (err) {
    console.warn("Permission matrix lookup failed, using defaults:", err);
  }
  const fromOverride = overrides && overrides[role];
  if (Array.isArray(fromOverride)) return fromOverride;
  return DEFAULT_ROLE_PAGES[role] || [];
}
const LOGIN_PAGE = "index.html";
const IDLE_LOGOUT_MS = 20 * 60 * 1e3;
let idleTimer = null;
let currentProfile = null;
function scheduleIdleLogout() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    signOut(auth).finally(() => {
      alert("You were signed out after 20 minutes of inactivity.");
      window.location.replace(LOGIN_PAGE);
    });
  }, IDLE_LOGOUT_MS);
}
function armIdleLogout() {
  ["click", "keydown", "touchstart", "mousemove"].forEach((evt) => document.addEventListener(evt, scheduleIdleLogout, { passive: true }));
  scheduleIdleLogout();
}
export function requireRole(allowedRoles, { redirectTo = "order.html" } = {}) {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        window.location.replace(LOGIN_PAGE);
        return;
      }
      let snap;
      try {
        snap = await getDoc(doc(db, "users", user.uid));
      } catch (err) {
        console.error("Profile lookup failed:", err);
        window.location.replace(LOGIN_PAGE);
        return;
      }
      if (!snap.exists()) {
        window.location.replace(LOGIN_PAGE);
        return;
      }
      const profile = snap.data();
      if (profile.active !== true) {
        alert("This account has been deactivated. Contact your IT admin.");
        await signOut(auth);
        window.location.replace(LOGIN_PAGE);
        return;
      }
      if (!allowedRoles.includes(profile.role)) {
        window.location.replace(redirectTo);
        return;
      }
      currentProfile = { ...profile, uid: user.uid };
      demoStorage.setItem("isLoggedIn", "true");
      demoStorage.setItem("staff_id", profile.staff_id || "");
      demoStorage.setItem("userEmail", profile.email || user.email || "");
      demoStorage.setItem("userName", profile.name || "");
      demoStorage.setItem("userPosition", profile.role || "");
      demoStorage.setItem("userLocation", profile.location || "");
      armIdleLogout();
      resolve(currentProfile);
    });
  });
}
export function getCurrentProfile() {
  return currentProfile;
}
export async function getIdToken() {
  return auth.currentUser ? auth.currentUser.getIdToken() : null;
}
export async function withAuth(options = {}) {
  const token = await getIdToken();
  if (!token) return options;
  return { ...options, headers: { ...options.headers || {}, Authorization: `Bearer ${token}` } };
}
export function logout() {
  clearTimeout(idleTimer);
  demoStorage.clear();
  demoStorage.clear();
  return signOut(auth).then(() => window.location.replace(LOGIN_PAGE));
}
export async function authFetch(url, options = {}) {
  const token = await getIdToken();
  if (options.body instanceof URLSearchParams) {
    if (token) options.body.set("id_token", token);
    return fetch(url, options);
  }
  if (token) {
    const sep = url.includes("?") ? "&" : "?";
    url = `${url}${sep}id_token=${encodeURIComponent(token)}`;
  }
  return fetch(url, options);
}
