import { collection, doc } from 'firebase/firestore';
import { db } from '../firebase/config';

export const classRef = (classId: string) => doc(db, 'classes', classId);
export const studentsCol = (classId: string) => collection(db, 'classes', classId, 'students');
export const studentRef = (classId: string, seat: number) =>
  doc(db, 'classes', classId, 'students', String(seat));
export const checkRef = (classId: string, date: string) =>
  doc(db, 'classes', classId, 'dailyChecks', date);
export const txCol = (classId: string) => collection(db, 'classes', classId, 'transactions');
export const attemptsCol = (classId: string) => collection(db, 'classes', classId, 'quizAttempts');
/** 題庫綁在教師帳號底下，換班級也帶得走 */
export const questionsCol = (ownerUid: string) => collection(db, 'teachers', ownerUid, 'questions');

export const privateRosterRef = (classId: string) => doc(db, 'classes', classId, 'private', 'roster');
export const lobbyRef = (classId: string) => doc(db, 'classes', classId, 'public', 'lobby');
export const sessionRef = (authUid: string) => doc(db, 'sessions', authUid);
export const teacherRef = (ownerUid: string) => doc(db, 'teachers', ownerUid);

export function uid(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
