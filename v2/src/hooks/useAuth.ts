import { useEffect, useState } from 'react';
import { GoogleAuthProvider, onAuthStateChanged, signInAnonymously, signInWithCredential, signOut, type User } from 'firebase/auth';
import { auth } from '../firebase/config';

/** 目前登入者。教師端要求 Google 帳號；學生端在輸入 PIN 時才以匿名身分登入 */
export function useAuth() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [ready, setReady] = useState(false);
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setReady(true);
      }),
    [],
  );
  return { user, ready, isTeacher: !!user && !user.isAnonymous };
}

/** 教師登入：Google 官方登入按鈕取得的身分憑證，交給 Firebase 換成登入狀態 */
export function signInWithGoogleIdToken(idToken: string) {
  return signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
}

export async function ensureStudentAuth(): Promise<User> {
  return auth.currentUser ?? (await signInAnonymously(auth)).user;
}

export function signOutUser() {
  return signOut(auth);
}
