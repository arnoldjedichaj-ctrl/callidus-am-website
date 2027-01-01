// Anmeldung mit dem normalen callidus Konto. Liest nur Werte, ändert nichts. Firebase wird erst beim Öffnen geladen.
const E = import.meta.env, FEHLER = { 'auth/invalid-email': 'Diese E-Mail-Adresse ist ungültig.', 'auth/user-not-found': 'E-Mail oder Passwort stimmt nicht.', 'auth/wrong-password': 'E-Mail oder Passwort stimmt nicht.', 'auth/invalid-credential': 'E-Mail oder Passwort stimmt nicht.', 'auth/too-many-requests': 'Zu viele Versuche. Bitte warte kurz.', 'auth/popup-closed-by-user': 'Die Google-Anmeldung wurde geschlossen.', 'auth/cancelled-popup-request': 'Die Google-Anmeldung wurde geschlossen.', 'auth/popup-blocked': 'Dein Browser hat das Google-Fenster blockiert.', 'auth/unauthorized-domain': 'Google-Anmeldung geht an dieser Adresse nicht. Nimm bitte E-Mail und Passwort.', 'auth/network-request-failed': 'Keine Verbindung zum Internet.' };
export const fehlerText = (f) => FEHLER[f?.code] || 'Die Anmeldung hat nicht geklappt. Bitte versuch es noch einmal.';
export const konto = { nutzer: null, werte: null, bereit: false, hoerer: new Set() };
let api = null, laed = null; const sag = () => { for (const h of konto.hoerer) h(konto); };
export function lade() {
  return (laed ||= (async () => {
    const [A, U, D] = await Promise.all([import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
    const app = A.initializeApp({ apiKey: E.PUBLIC_FIREBASE_API_KEY, authDomain: E.PUBLIC_FIREBASE_AUTH_DOMAIN, projectId: E.PUBLIC_FIREBASE_PROJECT_ID, storageBucket: E.PUBLIC_FIREBASE_STORAGE_BUCKET, messagingSenderId: E.PUBLIC_FIREBASE_MESSAGING_SENDER_ID, appId: E.PUBLIC_FIREBASE_APP_ID });
    api = { U, D, auth: U.getAuth(app), db: D.getFirestore(app) };
    await new Promise((ok) => { let erst = true; U.onAuthStateChanged(api.auth, async (n) => { konto.nutzer = n; konto.werte = null; konto.bereit = true; sag(); if (erst) { erst = false; ok(); } if (n) { const w = await werte(n); if (konto.nutzer === n) { konto.werte = w; sag(); } } }); });
  })().catch((f) => { laed = null; throw f; }));
}
async function werte(n) {
  const { D, db } = api, hol = async (...p) => { try { const s = await D.getDoc(D.doc(db, 'users', n.uid, ...p)); return s.exists() ? s.data() : {}; } catch { return {}; } };
  const heute = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date()), [kasse, nx, mx, ns, ms, kp, tag] = await Promise.all([hol('balances', 'current'), hol('kairos_context', 'nexus_current'), hol('kairos_context', 'momus_current'), hol('nexus_stats', heute), hol('momus_stats', heute), hol('kairos_profile', 'current'), hol('daily_task_xp', '_summary')]);
  const z = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null), erst = (...l) => l.map(z).find((x) => x !== null) ?? null;
  // Wie im Portal: nur übertragene Guthaben zeigen, vorgemerktes und offenes VAL zählt nicht mit
  const offen = (z(kasse.valus_reserved_cents) || 0) + (z(kasse.valus_debt_cents) || 0), val = kasse.valus_legacy_migrated ? Math.max(0, Math.round(Math.max(z(kasse.valus) || 0, z(kasse.val) || 0) * 100 - offen) / 100) : null;
  return { val, xp: kasse.xpPolicy === 'server_verified_only' ? z(kasse.xp) : null, tagXp: z(tag.totalXp), schritte: erst(nx.today?.steps, ns.steps, ns.steps_today), mahlzeiten: erst(nx.today?.meals_today, ns.meals_today), phoenix: erst(mx.phoenix?.score, ms.phoenix_score), akku: erst(mx.energy_shield?.energy_battery, ms.energy_battery), kairos: Object.keys(kp).length > 0 };
}
export const anmelden = async (mail, wort) => { await lade(); await api.U.signInWithEmailAndPassword(api.auth, mail, wort); };
export const mitGoogle = async () => { await lade(); await api.U.signInWithPopup(api.auth, new api.U.GoogleAuthProvider()); };
export const abmelden = () => api?.U.signOut(api.auth);
export const kontoName = () => konto.nutzer?.displayName || konto.nutzer?.email?.split('@')[0] || '';
