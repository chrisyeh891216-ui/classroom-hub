import { useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInAnonymously, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth } from '../firebase/config';

/** 目前登入者；沒有登入時自動以匿名身分登入（學生端、大白板用） */
export function useAuth() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [ready, setReady] = useState(false);
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        if (!u) {
          signInAnonymously(auth).catch(() => setReady(true));
          return;
        }
        setUser(u);
        setReady(true);
      }),
    [],
  );
  return { user, ready, isTeacher: !!user && !user.isAnonymous };
}

export function signInTeacher() {
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export function signOutUser() {
  return signOut(auth);
}
