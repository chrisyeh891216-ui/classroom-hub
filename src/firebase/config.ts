import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfigData from '../../firebase-applet-config.json';

// Initialize Firebase
export const firebaseApp = initializeApp(firebaseConfigData);
export const auth = getAuth(firebaseApp);

let firestoreInstance;
try {
  firestoreInstance = initializeFirestore(
    firebaseApp,
    {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    },
    firebaseConfigData.firestoreDatabaseId || '(default)'
  );
} catch {
  firestoreInstance = initializeFirestore(
    firebaseApp,
    {},
    firebaseConfigData.firestoreDatabaseId || '(default)'
  );
}

export const db = firestoreInstance;
