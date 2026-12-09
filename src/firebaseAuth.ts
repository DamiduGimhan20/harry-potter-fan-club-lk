// Firebase Auth is only used by admins, so it lives in its own module and is
// loaded on the admin page (or for a browser that has signed in as admin before).
import {
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { app, db } from './firebase';
import { ADMIN_FLAG_KEY } from './hooks/useIsAdmin';

export const auth = getAuth(app);
export { onAuthStateChanged };
export type { User };

// Firebase checks the password; it is never stored in the site's code.
export function signInAdmin(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function sendAdminPasswordReset(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

// Firebase requires the current password again before changing it.
export async function changeAdminPassword(user: User, currentPassword: string, newPassword: string) {
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email || '', currentPassword));
  await updatePassword(user, newPassword);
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

export function authErrorMessage(error: unknown) {
  const code = (error as { code?: string }).code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-login-credentials':
      return 'Wrong email or password.';
    case 'auth/invalid-email':
      return 'That email address doesn\'t look right.';
    case 'auth/missing-password':
      return 'Enter your password.';
    case 'auth/weak-password':
      return 'The new password must be at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'No connection. Check your internet and try again.';
    case 'auth/requires-recent-login':
      return 'Please sign out, sign in again, then change the password.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not turned on in Firebase yet.';
    default:
      return `Something went wrong${code ? ` (${code})` : ''}.`;
  }
}
