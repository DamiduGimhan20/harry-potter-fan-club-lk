import { useEffect, useState } from 'react';

// Set after an admin signs in on /admin, so normal visitors never download Firebase Auth.
export const ADMIN_FLAG_KEY = 'hp:isAdmin';

// True when the signed-in user is an admin (used to show moderation buttons).
export function useIsAdmin() {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(ADMIN_FLAG_KEY) !== '1') return;
    let cancelled = false;
    let unsubscribe = () => {};

    import('../firebaseAuth').then(({ auth, onAuthStateChanged, checkIsAdmin }) => {
      if (cancelled) return;
      unsubscribe = onAuthStateChanged(auth, async (user) => {
        const admin = user ? await checkIsAdmin(user).catch(() => false) : false;
        if (!cancelled) setIsAdmin(admin);
      });
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  return isAdmin;
}
