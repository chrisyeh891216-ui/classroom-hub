import {
  deleteDoc,
  deleteField,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  BACKPACK_SIZE,
  DEFAULT_CLASS_POOL,
  DEFAULT_PERSONAL_POOL,
  DEFAULT_SUBJECTS,
  defaultGroups,
  roleOf,
  WEEKLY_SALARY,
} from '../constants';
import type { ClassInfo, ClassLobby, ClassMode, ContactBook, DailyCheck, FeedEvent, LiveEvent, PrivateRoster, Student } from '../types';
import type { RosterRow } from './excelService';
import { escapeRate, pickFeeder, todayStr, weekStr } from './fishEngine';
import { checkRef, classRef, lobbyRef, privateRosterRef, studentRef, teacherRef, txCol, uid } from './refs';
import { adjustMany, setRole } from './studentService';

function newStudent(seat: number): Student {
  return {
    seat,
    currentPoints: 0,
    snacks: 0,
    growth: 0,
    dailyHealth: 0,
    fishStage: 0,
    fishSpecies: '',
    fishColor: '',
    careCounts: {},
    roleId: '',
    equippedArmor: false,
    equippedSword: false,
    equippedTool: false,
    backpack: Array(BACKPACK_SIZE).fill(null),
    quizCount: 0,
    honorPoints: 0,
  };
}

const CLASS_DEFAULT_KEYS = [
  'mode', 'seats', 'announcement', 'lastSalaryWeek', 'personalPool', 'classPool', 'checkers', 'groups',
  'subjects', 'classPrizes', 'corrections', 'activeCards', 'grade', 'liveEvent',
] as const;

/**
 * 補齊早期版本建立的班級資料：舊班級沒有座號清單（seats）、班級模式（mode）等欄位，
 * 新版大白板一讀就當掉。老師打開自己的班級時，從學生資料推回座號、缺的欄位補上預設值。
 * 班級文件已經完整就直接結束，不讀全班學生，省下每次開頁的資料庫讀取。
 */
export async function repairClass(classId: string): Promise<void> {
  const info = (await getDoc(classRef(classId))).data() as Partial<ClassInfo> | undefined;
  if (!info || CLASS_DEFAULT_KEYS.every((k) => k in info)) return;
  const studentSnap = await getDocs(collection(db, 'classes', classId, 'students'));
  const seats = studentSnap.docs.map((d) => Number(d.id)).filter((n) => n > 0).sort((a, b) => a - b);
  const defaults: Pick<ClassInfo, (typeof CLASS_DEFAULT_KEYS)[number]> = {
    mode: 'homeroom',
    seats,
    announcement: '歡迎來到班級魚缸！',
    lastSalaryWeek: '',
    personalPool: DEFAULT_PERSONAL_POOL,
    classPool: DEFAULT_CLASS_POOL,
    checkers: [],
    groups: defaultGroups(seats),
    subjects: DEFAULT_SUBJECTS,
    classPrizes: [],
    corrections: [],
    activeCards: [],
    grade: 5,
    liveEvent: null,
  };
  const patch = Object.fromEntries(Object.entries(defaults).filter(([k]) => !(k in info)));
  const batch = writeBatch(db);
  let writes = 0;
  if (Object.keys(patch).length) {
    batch.update(classRef(classId), patch);
    writes++;
  }
  studentSnap.docs.forEach((d) => {
    const base = newStudent(Number(d.id)) as unknown as Record<string, unknown>;
    const missing = Object.fromEntries(Object.entries(base).filter(([k]) => !(k in d.data())));
    if (Object.keys(missing).length) {
      batch.update(d.ref, missing);
      writes++;
    }
  });
  if (writes) await batch.commit();
}

/** 名冊裡沒有 PIN 的座號補上預設 0000（已有的 PIN 不動），沒有 PIN 的學生登入不了 */
export async function ensureDefaultPins(classId: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const info = (await tx.get(classRef(classId))).data() as Partial<ClassInfo> | undefined;
    const roster = await tx.get(privateRosterRef(classId));
    if (!info?.seats || !roster.exists()) return;
    const pins = (roster.data() as Partial<PrivateRoster>).pins ?? {};
    const missing = info.seats.filter((seat) => !pins[seat]);
    if (missing.length) tx.update(privateRosterRef(classId), Object.fromEntries(missing.map((seat) => [`pins.${seat}`, '0000'])));
  });
}

export interface MyClass {
  id: string;
  name: string;
  mode: ClassMode;
}

/** 第一次登入時建立私人教師工作區；已經存在就不動，避免覆寫舊資料 */
export async function ensureWorkspace(ownerUid: string, email: string): Promise<void> {
  if ((await getDocFromServer(teacherRef(ownerUid))).exists()) return;
  await setDoc(teacherRef(ownerUid), { email, createdAt: Date.now() });
}

/** 只列出這個教師帳號建立的班級（規則也只允許查自己的） */
export async function listMyClasses(ownerUid: string): Promise<MyClass[]> {
  const snap = await getDocs(query(collection(db, 'classes'), where('ownerUid', '==', ownerUid)));
  return snap.docs
    .filter((d) => !(d.data() as ClassInfo).deleting)
    .map((d) => ({ id: d.id, name: (d.data() as ClassInfo).name, mode: (d.data() as ClassInfo).mode }))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
}

/**
 * 建立班級：依老師上傳的名冊（座號＋姓名）建立對應數量的魚卵。
 * 系統自動產生唯一的 classId，同名班級也互不影響；PIN 留空的預設 0000。
 */
export async function createClass(name: string, ownerUid: string, rows: RosterRow[], mode: ClassMode): Promise<string> {
  if (!name.trim()) throw new Error('請輸入班級名稱');
  if (!rows.length) throw new Error('請先上傳學生名冊 Excel');
  const classId = doc(collection(db, 'classes')).id;
  const seats = rows.map((r) => r.seat).sort((a, b) => a - b);
  const students = seats.map(newStudent);
  const info: ClassInfo = {
    name: name.trim(),
    ownerUid,
    mode,
    announcement: '歡迎來到班級魚缸！',
    lastResetDate: todayStr(),
    lastSalaryWeek: '',
    personalPool: DEFAULT_PERSONAL_POOL,
    classPool: DEFAULT_CLASS_POOL,
    seats,
    checkers: [],
    groups: defaultGroups(seats),
    subjects: DEFAULT_SUBJECTS,
    classPrizes: [],
    corrections: [],
    activeCards: [],
    grade: 5,
    liveEvent: null,
  };
  const batch = writeBatch(db);
  const roster: PrivateRoster = {
    names: Object.fromEntries(rows.map((r) => [r.seat, r.name])),
    pins: Object.fromEntries(rows.map((r) => [r.seat, r.pin ?? '0000'])),
  };
  batch.set(classRef(classId), info);
  batch.set(privateRosterRef(classId), roster);
  students.forEach((s) => batch.set(studentRef(classId, s.seat), s));
  batch.set(lobbyRef(classId), lobbyOf(students));
  await batch.commit();
  // 科任班不用幹部，名冊裡的幹部欄位略過
  if (mode === 'homeroom') for (const r of rows) if (r.roleId) await setRole(classId, r.seat, r.roleId);
  return classId;
}

/**
 * 刪除班級：先鎖班（學生與舊網址立即失效），再逐一清掉所有子集合，最後刪班級文件。
 * 中途失敗可以重試，已刪的部分不會出錯。教師私人題庫保留。
 */
export async function deleteClass(classId: string, onProgress: (msg: string) => void): Promise<void> {
  onProgress('鎖定班級中…');
  await updateDoc(classRef(classId), { deleting: true });
  const parts: [string, string][] = [
    ['students', '學生與魚'],
    ['dailyChecks', '每日打勾'],
    ['transactions', '流水帳與抽獎紀錄'],
    ['quizAttempts', '練習作答紀錄'],
    ['private', '名冊與 PIN'],
    ['public', '選魚大廳'],
  ];
  for (const [name, label] of parts) {
    onProgress(`清除${label}…`);
    const snap = await getDocs(collection(db, 'classes', classId, name));
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(db);
      snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  onProgress('刪除班級…');
  await deleteDoc(classRef(classId));
}

/** 跨日自動將全班當日健康血條歸零（裝備與法具加成由公式另計，不受影響） */
export async function ensureDailyReset(classId: string): Promise<void> {
  const today = todayStr();
  const seats = await runTransaction(db, async (tx) => {
    const snap = await tx.get(classRef(classId));
    const info = snap.data() as ClassInfo | undefined;
    if (!info || info.lastResetDate === today) return null;
    tx.update(classRef(classId), { lastResetDate: today });
    return info.seats;
  });
  if (!seats?.length) return;
  const batch = writeBatch(db);
  seats.forEach((seat) => batch.update(studentRef(classId, seat), { dailyHealth: 0 }));
  await batch.commit();
}

export function updateClass(classId: string, patch: Partial<ClassInfo>) {
  return updateDoc(classRef(classId), patch);
}

/** 聯絡簿預設字級（大白板，px） */
export const CONTACT_BOOK_FONT = 32;

/** 存聯絡簿：大白板與手機共用，只改有給的欄位，其他沿用目前內容 */
export function saveContactBook(classId: string, book: ContactBook | undefined, patch: Partial<ContactBook>) {
  return updateClass(classId, { contactBook: { text: '', date: todayStr(), fontSize: CONTACT_BOOK_FONT, ...book, ...patch } });
}

/** 選魚大廳的內容：每個座號的魚長什麼樣子 */
function lobbyOf(students: Student[]): ClassLobby {
  return { fish: Object.fromEntries(students.map((s) => [s.seat, { stage: s.fishStage, color: s.fishColor, species: s.fishSpecies }])) };
}

/**
 * 老師端開著時，把選魚大廳同步成最新的魚（只有內容改變才寫入）。
 * 逐欄比對：資料庫傳回的欄位順序和程式寫入的不同，整包轉文字比對會永遠「不一樣」，每次畫面更新都多寫一次。
 */
export function syncLobby(classId: string, students: Student[], current: ClassLobby | null): Promise<void> | undefined {
  const next = lobbyOf(students);
  const same = (a: ClassLobby['fish'], b: ClassLobby['fish']) => {
    const keys = Object.keys(b);
    return Object.keys(a).length === keys.length && keys.every((k) => {
      const x = a[k];
      const y = b[k];
      return !!x && x.stage === y.stage && x.color === y.color && x.species === y.species;
    });
  };
  if (current && same(current.fish, next.fish)) return;
  return setDoc(lobbyRef(classId), next);
}

/** 丟一顆點心進大白板魚缸：當下就決定誰搶到並入帳，大白板再播放那條魚游過去吃掉的動畫 */
export async function triggerFeed(classId: string, students: Student[]): Promise<FeedEvent> {
  const seat = pickFeeder(students);
  const ev: FeedEvent = { type: 'feed', id: uid(), seat, x: 0.44 + Math.random() * 0.12 };
  await updateDoc(classRef(classId), { liveEvent: ev });
  if (seat !== null) await adjustMany(classId, [{ seat, snacks: 1 }], 'feed', '餵魚搶食吃到點心', 'teacher');
  return ev;
}

export async function triggerCatch(classId: string, students: Student[]): Promise<LiveEvent> {
  if (students.length === 0) throw new Error('班上還沒有學生');
  const target = students[Math.floor(Math.random() * students.length)];
  const rate = escapeRate(target);
  const ev: LiveEvent = { type: 'catch', id: uid(), seat: target.seat, rate, escaped: Math.random() * 100 < rate };
  await updateDoc(classRef(classId), { liveEvent: ev });
  return ev;
}

/**
 * 每週職務俸祿自動入帳：老師端開啟任一頁時檢查，本週還沒發就發給所有擔任幹部的學生。
 * 以班級文件的 lastSalaryWeek 搭配交易確保同一週只發一次（多台裝置同時開也一樣）。
 */
export async function ensureWeeklySalary(classId: string): Promise<void> {
  const week = weekStr();
  const amount = await runTransaction(db, async (tx) => {
    const c = (await tx.get(classRef(classId))).data() as ClassInfo | undefined;
    if (!c || c.deleting || c.lastSalaryWeek === week) return 0;
    tx.update(classRef(classId), { lastSalaryWeek: week });
    return c.weeklySalary ?? WEEKLY_SALARY;
  });
  if (!amount) return;
  const snap = await getDocs(collection(db, 'classes', classId, 'students'));
  const paid = snap.docs.map((d) => d.data() as Student).filter((s) => roleOf(s.roleId).bonus > 0);
  if (paid.length) {
    await adjustMany(classId, paid.map((s) => ({ seat: s.seat, points: amount })), 'salary', `${week} 職務俸祿（自動）`, 'system');
  }
}

/** 清除今日打勾並扣回今日點數 */
export async function resetToday(classId: string): Promise<void> {
  const ref = checkRef(classId, todayStr());
  const snap = await getDoc(ref);
  if (!snap.exists()) return;
  const c = snap.data() as DailyCheck;
  const counts = new Map<number, number>();
  for (const map of [c.homework ?? {}, c.correction ?? {}, c.exercise ?? {}]) {
    Object.keys(map).forEach((seat) => counts.set(Number(seat), (counts.get(Number(seat)) ?? 0) + 1));
  }
  const items = [...counts.entries()].map(([seat, n]) => ({ seat, points: -n, health: -n }));
  if (items.length) await adjustMany(classId, items, 'reset', '清除今日打勾扣回點數', 'teacher');
  await deleteDoc(ref);
}

export async function zeroAllPoints(classId: string, seats: number[]): Promise<void> {
  const batch = writeBatch(db);
  seats.forEach((seat) => batch.update(studentRef(classId, seat), { currentPoints: 0 }));
  await batch.commit();
}

export async function clearDrawHistory(classId: string): Promise<void> {
  const snap = await getDocs(query(txCol(classId), where('type', 'in', ['draw', 'classDraw'])));
  for (let i = 0; i < snap.docs.length; i += 400) {
    const batch = writeBatch(db);
    snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  await updateDoc(classRef(classId), { classPrizes: [] });
}

/**
 * 更新老師私有名冊（姓名、PIN）：只改有給的座號，其他座號原封不動。
 * 用逐座號欄位路徑寫入；不能用 setDoc merge 整包寫 { names, pins }，
 * 因為其中一邊是空物件時，Firestore 會把整個 names（或 pins）換成空的。
 */
export async function saveRoster(classId: string, names: Record<string, string>, pins: Record<string, string>): Promise<void> {
  const fields: Record<string, string> = {};
  for (const [seat, name] of Object.entries(names)) fields[`names.${seat}`] = name;
  for (const [seat, pin] of Object.entries(pins)) fields[`pins.${seat}`] = pin;
  if (Object.keys(fields).length) await updateDoc(privateRosterRef(classId), fields);
}

/** 依 Excel 名冊一次寫入姓名、PIN、幹部；名冊裡新出現的座號會新增魚卵 */
export async function applyRoster(classId: string, info: Pick<ClassInfo, 'seats' | 'mode'>, rows: RosterRow[]): Promise<void> {
  const { seats } = info;
  const added = rows.map((r) => r.seat).filter((n) => !seats.includes(n));
  if (added.length) {
    const batch = writeBatch(db);
    added.forEach((n) => batch.set(studentRef(classId, n), newStudent(n)));
    batch.update(classRef(classId), { seats: [...seats, ...added].sort((a, b) => a - b) });
    await batch.commit();
  }
  const names = Object.fromEntries(rows.map((r) => [r.seat, r.name]));
  const pins = Object.fromEntries(
    rows.filter((r) => r.pin || added.includes(r.seat)).map((r) => [r.seat, r.pin ?? '0000']),
  );
  await saveRoster(classId, names, pins);
  if (info.mode === 'homeroom') for (const r of rows) if (r.roleId) await setRole(classId, r.seat, r.roleId);
}

/**
 * 移除一位學生（轉出或建班打錯）：刪掉他的魚、背包、積分，並從座號清單、分組、檢核員、
 * 訂正名單與私有名冊（姓名、PIN）一起拿掉。流水帳保留作為紀錄。
 */
export async function removeStudent(classId: string, seat: number): Promise<void> {
  await runTransaction(db, async (tx) => {
    const info = (await tx.get(classRef(classId))).data() as ClassInfo;
    if (!info.seats.includes(seat)) throw new Error(`${seat} 號不在名單中`);
    tx.update(classRef(classId), {
      seats: info.seats.filter((n) => n !== seat),
      checkers: info.checkers.filter((n) => n !== seat),
      groups: info.groups.map((g) => ({ ...g, seats: g.seats.filter((n) => n !== seat) })),
      corrections: info.corrections
        .map((c) => ({ ...c, pending: c.pending.filter((n) => n !== seat) }))
        .filter((c) => c.pending.length > 0),
      activeCards: info.activeCards.filter((c) => c.seat !== seat),
    });
    tx.delete(studentRef(classId, seat));
    tx.update(privateRosterRef(classId), {
      [`names.${seat}`]: deleteField(),
      [`pins.${seat}`]: deleteField(),
    });
  });
}
