import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, memoryLocalCache } from 'firebase/firestore';
import config from '../../firebase-config.json';

const { databaseId, ...firebaseConfig } = config;

export const app = initializeApp(firebaseConfig);

/**
 * V2 使用自己的 Firebase 專案 classroom-hub-v2，與舊版資料完全分開。
 * 只用記憶體快取：共用電腦換人或登出後，瀏覽器不會留下上一位老師的班級資料。
 */
export const db = initializeFirestore(app, { localCache: memoryLocalCache() }, databaseId);

export const auth = getAuth(app);
