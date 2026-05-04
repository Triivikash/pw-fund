import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signOut as fbSignOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

const adminPhone = (import.meta.env.VITE_ADMIN_PHONE || "").replace(/\D/g, "");

let app;
let auth;
let db;

if (isFirebaseConfigured) {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  }
  auth = getAuth();
  db = getFirestore();
}

const appDocRef = () => db ? doc(db, "appData", "main") : null;

function initRecaptcha() {
  if (!auth || typeof window === "undefined") return null;
  if (window.recaptchaVerifier) return window.recaptchaVerifier;
  window.recaptchaVerifier = new RecaptchaVerifier(
    "recaptcha-container",
    { size: "invisible" },
    auth
  );
  return window.recaptchaVerifier;
}

function requestOtp(phone) {
  if (!auth) throw new Error("Firebase auth not initialized");
  const appVerifier = initRecaptcha();
  if (!appVerifier) throw new Error("reCAPTCHA verifier unavailable");
  return signInWithPhoneNumber(auth, phone, appVerifier);
}

function logout() {
  return auth ? fbSignOut(auth) : Promise.resolve();
}

function onAuthChange(callback) {
  if (!auth) return () => {};
  return onAuthStateChanged(auth, callback);
}

async function getAppData() {
  const ref = appDocRef();
  if (!ref) return null;
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

async function saveAppData(data) {
  const ref = appDocRef();
  if (!ref) return;
  await setDoc(ref, data, { merge: true });
}

export {
  isFirebaseConfigured,
  adminPhone,
  requestOtp,
  logout,
  onAuthChange,
  getAppData,
  saveAppData,
};
