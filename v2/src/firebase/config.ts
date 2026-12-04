import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import config from '../../firebase-config.json';

const { databaseId, ...firebaseConfig } = config;

export const app = initializeApp(firebaseConfig);

/** V2 使用自己的 Firebase 專案 classroom-hub-v2，與舊版資料完全分開 */
export const db = initializeFirestore(
  app,
  { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
  databaseId,
);

export const auth = getAuth(app);
