import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCAAHIiWPIyarJ0kEHLD6GrLXYEvWhM4SA",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "spur-hybrid-ai.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "spur-hybrid-ai",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "spur-hybrid-ai.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "650351359174",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:650351359174:web:410502f755d31237b013c7"
};

// Initialize or reuse Firebase App instance
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Cloud Firestore
export const db = getFirestore(app);

// Initialize Firebase Authentication
export const auth = getAuth(app);

export const appCheckSiteKey = import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY?.trim();
export let appCheckError: string | null = appCheckSiteKey ? null :
  'AI is not configured: set VITE_RECAPTCHA_ENTERPRISE_SITE_KEY to your registered Firebase App Check Enterprise site key, then rebuild. Speech and local delivery metrics still work.';

// Initialization alone does not establish server-side enforcement or attestation.
export function initAppCheck() {
  if (typeof window === "undefined" || !appCheckSiteKey) return null;

  try {
    return initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true
    });
  } catch (err) {
    appCheckError = 'App Check could not initialize. Check the Enterprise site key and authorized domain.';
    return null;
  }
}

export const appCheck = initAppCheck();
