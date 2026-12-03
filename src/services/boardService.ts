import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { BoardState } from '../types';

/** 寫入整個白板狀態（老師手機端呼叫） */
export async function saveBoardState(classId: string, state: Omit<BoardState, 'updatedAt'>) {
  await updateDoc(doc(db, 'classes', classId), {
    boardState: { ...state, updatedAt: Date.now() },
  });
}
