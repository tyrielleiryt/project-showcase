// Stand-in for the login service. Any sign-in opens the sample owner account; nothing is checked or sent.
import { demoStorage } from "./backend.js";
const role = () => (/\/order(\.html)?$/.test(location.pathname) ? "cashier" : "it_admin");
const user = () => ({ uid: "demo", email: "sample@example.com", isAnonymous: false, getIdToken: async () => "demo" });
export const initializeApp = () => ({});
export const deleteApp = async () => {};
export const getAuth = () => ({ get currentUser() { return user(); } });
export const getFirestore = () => ({});
export const onAuthStateChanged = (_, cb) => { queueMicrotask(() => cb(user())); return () => {}; };
export const signOut = async () => { };
export const signInWithEmailAndPassword = async () => { return { user: user() }; };
export const signInAnonymously = async () => ({ user: user() });
export const createUserWithEmailAndPassword = async () => { throw new Error("This is a demo, so no login was created."); };
export const doc = (_, ...path) => path.join("/");
const cashier = { role: "cashier", active: true, staff_id: "STAFF-1", name: "Sample Cashier", email: "sample@example.com", location: "LOC-1" };
export const getDoc = async path => { const u = path.startsWith("users/"), saved = demoStorage.getItem("doc:" + path); return { exists: () => u || !!saved, data: () => u ? (role() === "cashier" ? cashier : { ...cashier, role: "it_admin", staff_id: "OWNER", name: "Sample Owner" }) : JSON.parse(saved) }; };
export const setDoc = async (path, data) => { if (!path.startsWith("users/")) demoStorage.setItem("doc:" + path, JSON.stringify({ ...JSON.parse(demoStorage.getItem("doc:" + path) || "{}"), ...data })); };
// The order screen reads these before sign-in finishes.
if (/\/order(\.html)?$/.test(location.pathname)) for (const [k, v] of [["staff_id", "STAFF-1"], ["userName", "Sample Cashier"], ["userPosition", "cashier"], ["userLocation", "LOC-1"]]) demoStorage.setItem(k, v);
