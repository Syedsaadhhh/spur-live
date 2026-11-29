import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

export const firebaseConfig = {
  apiKey: "AIzaSyCAAHIiWPIyarJ0kEHLD6GrLXYEvWhM4SA",
  authDomain: "spur-hybrid-ai.firebaseapp.com",
  projectId: "spur-hybrid-ai",
  storageBucket: "spur-hybrid-ai.firebasestorage.app",
  messagingSenderId: "650351359174",
  appId: "1:650351359174:web:410502f755d31237b013c7"
};

// Initialize or reuse Firebase App instance
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Cloud Firestore
export const db = getFirestore(app);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Initialize Firebase App Check for #BuildHybridAI 2026 compliance
export function initAppCheck() {
  if (typeof window === "undefined") return null;

  try {
    return initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider("6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI"),
      isTokenAutoRefreshEnabled: true
    });
  } catch (err) {
    console.warn("App Check initialization:", err);
    return null;
  }
}

export const appCheck = initAppCheck();
