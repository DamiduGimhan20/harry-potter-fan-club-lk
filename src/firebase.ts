import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAIr6yeCMrMMLswHRex_piykGzBTPN2LCg",
  authDomain: "hp-fan-club-lk.firebaseapp.com",
  projectId: "hp-fan-club-lk",
  storageBucket: "hp-fan-club-lk.firebasestorage.app",
  messagingSenderId: "932980621782",
  appId: "1:932980621782:web:a8fde8bbe700b97e29a477"
};

export const app = initializeApp(firebaseConfig);

// App Check proves requests come from this website, not a bot script, which blocks comment spam.
// It turns on once VITE_RECAPTCHA_SITE_KEY is set (Netlify → Site configuration → Environment variables).
const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY as string | undefined;
if (recaptchaSiteKey) {
  if (import.meta.env.DEV) {
    // Local dev: prints a debug token in the console to register in Firebase → App Check.
    (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(recaptchaSiteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

export const db = getFirestore(app);