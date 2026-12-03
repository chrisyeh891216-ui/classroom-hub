import { addDoc, collection, doc, getDocs, increment, query, updateDoc, where, writeBatch } from 'firebase/firestore';
import { db } from '../firebase/config';
import { Attempt, ClassDoc, DAILY_QUIZ_REWARD_LIMIT, Question, QUIZ_SIZE, Subject, SUBJECTS } from '../types';
import { getTaipeiDateString } from '../utils/date';

/** 班級年級：取班級編號第一碼（例如 503 → 5） */
export const classGrade = (cls: ClassDoc) => Number(String(cls.classNumber || cls.code?.slice(-3) || '').charAt(0)) || 1;

/** 從老師題庫隨機抽 5 題 */
export async function drawQuiz(teacherUid: string, subject: Subject, grade: number): Promise<Question[]> {
  const snap = await getDocs(query(collection(db, 'questions'),
    where('teacherUid', '==', teacherUid), where('subject', '==', subject), where('grade', '==', grade)));
  const all = snap.docs.map((d) => ({ ...(d.data() as Question), id: d.id }));
  return all.sort(() => Math.random() - 0.5).slice(0, QUIZ_SIZE);
}

/** 送出一份作答：全對且今天還沒超過上限，就給 1 份點心 */
export async function submitAttempt(a: Omit<Attempt, 'rewarded' | 'createdAt' | 'date'>): Promise<boolean> {
  const date = getTaipeiDateString();
  let rewarded = false;
  if (a.perfect) {
    const today = await getDocs(query(collection(db, 'attempts'),
      where('studentId', '==', a.studentId), where('date', '==', date), where('rewarded', '==', true)));
    rewarded = today.size < DAILY_QUIZ_REWARD_LIMIT;
  }
  await addDoc(collection(db, 'attempts'), { ...a, date, rewarded, createdAt: Date.now() });
  if (rewarded) await updateDoc(doc(db, 'students', a.studentId), { 'fish.snacks': increment(1) });
  return rewarded;
}

/** 老師題庫題數（依科目、年級） */
export async function countQuestions(teacherUid: string) {
  const snap = await getDocs(query(collection(db, 'questions'), where('teacherUid', '==', teacherUid)));
  const map: Record<string, number> = {};
  snap.forEach((d) => { const q = d.data() as Question; const k = `${q.subject}-${q.grade}`; map[k] = (map[k] || 0) + 1; });
  return map;
}

/** Excel 欄位：科目、年級、單元、觀念、題目、A、B、C、D、答案（A~D） */
export const EXCEL_HEADERS = ['科目', '年級', '單元', '觀念', '題目', 'A', 'B', 'C', 'D', '答案'];

/** 匯入 Excel 列成題目；回傳成功筆數與錯誤列 */
export async function importQuestionRows(teacherUid: string, rows: Record<string, unknown>[]) {
  const errors: number[] = [];
  const valid: Omit<Question, 'id'>[] = [];
  rows.forEach((r, i) => {
    const subject = String(r['科目'] || '').trim() as Subject;
    const grade = Number(r['年級']);
    const options = ['A', 'B', 'C', 'D'].map((k) => String(r[k] ?? '').trim()).filter(Boolean);
    const answer = 'ABCD'.indexOf(String(r['答案'] || '').trim().toUpperCase());
    if (!SUBJECTS.includes(subject) || !(grade >= 1 && grade <= 6) || !r['題目'] || options.length < 2 || answer < 0 || answer >= options.length) {
      errors.push(i + 2); // Excel 列號（含標題列）
      return;
    }
    valid.push({ teacherUid, subject, grade, unit: String(r['單元'] || ''), concept: String(r['觀念'] || ''),
      text: String(r['題目']), options, answer, createdAt: Date.now() });
  });
  for (let i = 0; i < valid.length; i += 400) {
    const batch = writeBatch(db);
    valid.slice(i, i + 400).forEach((q) => batch.set(doc(collection(db, 'questions')), q));
    await batch.commit();
  }
  return { added: valid.length, errors };
}

export async function getStudentAttempts(studentId:string){const snap=await getDocs(query(collection(db,'attempts'),where('studentId','==',studentId)));return snap.docs.map(d=>({...d.data() as Attempt,id:d.id})).sort((a,b)=>b.createdAt-a.createdAt)}
