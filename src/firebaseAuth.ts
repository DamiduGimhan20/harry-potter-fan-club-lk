// Firebase Auth is only used by admins, so it lives in its own module and is
// loaded on the admin page (or for a browser that has signed in as admin before).
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { app, db } from './firebase';
import { ADMIN_FLAG_KEY } from './hooks/useIsAdmin';

export const auth = getAuth(app);
export { onAuthStateChanged };
export type { User };

export function signInWithGoogle() {
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export function signOutAdmin() {
  localStorage.removeItem(ADMIN_FLAG_KEY);
  return signOut(auth);
}

// An account is an admin when a document with its user ID exists in the "admins" collection.
// Firestore rules check the same thing, so this only decides what the page shows.
export async function checkIsAdmin(user: User) {
  const snap = await getDoc(doc(db, 'admins', user.uid));
  return snap.exists();
}
