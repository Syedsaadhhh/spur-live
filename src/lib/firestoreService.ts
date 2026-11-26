import { db, auth } from "./firebase";
import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit, 
  onSnapshot 
} from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";
import { Battlecard, PitchMemo, TelemetryEvent, PitchSession } from "../types/pitch";

/**
 * Ensures anonymous authentication is initialized.
 */
export async function ensureAuth() {
  if (!auth.currentUser) {
    try {
      const userCred = await signInAnonymously(auth);
      return userCred.user;
    } catch (err) {
      console.warn("Anonymous sign-in handled gracefully:", err);
      return null;
    }
  }
  return auth.currentUser;
}

/**
 * Creates a new live pitch session in Firestore.
 */
export async function createSession(title: string = "Live Pitch Session"): Promise<string> {
  await ensureAuth();
  const sessionId = "ses_" + Date.now();
  const sessionRef = doc(db, "sessions", sessionId);
  
  const newSession: PitchSession = {
    id: sessionId,
    userId: auth.currentUser?.uid || "guest",
    title,
    createdAt: Date.now(),
    status: "LIVE",
    durationSeconds: 0,
    transcriptHistory: []
  };

  await setDoc(sessionRef, newSession);
  return sessionId;
}

/**
 * Saves a battlecard to the session subcollection.
 */
export async function saveBattlecard(sessionId: string, battlecard: Battlecard) {
  try {
    const cardRef = doc(db, `sessions/${sessionId}/battlecards`, battlecard.id);
    await setDoc(cardRef, battlecard);
  } catch (err) {
    console.error("Error saving battlecard to Firestore:", err);
  }
}

/**
 * Saves telemetry event to the session subcollection.
 */
export async function saveTelemetry(sessionId: string, event: TelemetryEvent) {
  try {
    const telRef = doc(db, `sessions/${sessionId}/telemetry`, event.id);
    await setDoc(telRef, event);
  } catch (err) {
    console.error("Error saving telemetry event to Firestore:", err);
  }
}

/**
 * Saves pitch memo to Firestore.
 */
export async function saveMemo(sessionId: string, memo: PitchMemo) {
  try {
    const memoRef = doc(db, `sessions/${sessionId}/memos`, memo.id);
    await setDoc(memoRef, memo);
  } catch (err) {
    console.error("Error saving memo to Firestore:", err);
  }
}

/**
 * Subscribes to real-time battlecards for a session.
 */
export function subscribeToBattlecards(sessionId: string, callback: (cards: Battlecard[]) => void) {
  const cardsCol = collection(db, `sessions/${sessionId}/battlecards`);
  const q = query(cardsCol, orderBy("timestamp", "desc"), limit(20));
  
  return onSnapshot(q, (snapshot) => {
    const cards = snapshot.docs.map(doc => doc.data() as Battlecard);
    callback(cards);
  });
}
