import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { BoardState, ClassDoc } from '../types';

/** 寫入整個白板狀態（老師手機端呼叫） */
export async function saveBoardState(classId: string, state: Omit<BoardState, 'updatedAt'>) {
  await updateDoc(doc(db, 'classes', classId), {
    boardState: { ...state, updatedAt: Date.now() },
  });
}

/** 設定某一項每日任務的檢核員 */
export async function saveCheckers(classId: string, checkers: NonNullable<ClassDoc['checkers']>) {
  await updateDoc(doc(db, 'classes', classId), { checkers });
}

