import { initializeApp, getAuth, getFirestore } from "./demo/firebase.js";
export const firebaseConfig = {};
export const app = initializeApp();
export const auth = getAuth();
export const db = getFirestore();
export const API_URL = "demo/none.json";
