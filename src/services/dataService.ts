import { stapleUpdate, unlockedRarities } from './fishService';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  limit,
  runTransaction,
  writeBatch,
  QueryDocumentSnapshot,
  DocumentData,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import {
  Student,
  StudentWonReward,
  DailyTask,
  Reward,
  DrawHistoryItem,
  PointTransaction,
  SubjectItem,
  SubjectWeeklyEvaluation,
  SalaryPayout,
  StudentGroup,
  StarType,
  Rarity,
  RARITIES,
  PointSource,
  UserDoc,
  ClassDoc,
} from '../types';
import { getTaipeiDateString, getTaipeiYearWeek } from '../utils/date';
import { DEFAULT_REWARDS, DEFAULT_SUBJECTS } from './defaultRewards';

// Collections
const USERS_COL = 'users';
const CLASSES_COL = 'classes';
const STUDENTS_COL = 'students';
const GROUPS_COL = 'groups';
const DAILY_TASKS_COL = 'dailyTasks';
const REWARDS_COL = 'rewards';
const DRAW_HISTORY_COL = 'drawHistory';
const TRANSACTIONS_COL = 'pointTransactions';
const SUBJECTS_COL = 'subjects';
const SUBJECT_EVALS_COL = 'subjectWeeklyEvaluations';
const SALARY_PAYOUTS_COL = 'salaryPayouts';

/**
 * Generate a unique, url-safe class ID
 */
export function generateClassId(): string {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 7);
  return `cls_${timestamp}_${randomStr}`;
}

/**
 * Get user profile document by Firebase Auth UID
 */
export async function getUserDoc(uid: string): Promise<UserDoc | null> {
  try {
    const userRef = doc(db, USERS_COL, uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      return snap.data() as UserDoc;
    }
  } catch (err) {
    console.error('Error fetching user profile:', err);
  }
  return null;
}

/**
 * Register or update teacher profile document in Firestore
 */
export async function registerTeacherProfile(
  uid: string,
  email: string,
  displayName: string,
  initialClass?: { academicYear: string; classNumber: string; className?: string }
): Promise<{ userDoc: UserDoc; initialClassDoc?: ClassDoc }> {
  const now = Date.now();
  let createdClass: ClassDoc | undefined = undefined;

  if (initialClass && initialClass.academicYear && initialClass.classNumber) {
    createdClass = await createClassForTeacher(
      uid,
      email,
      displayName,
      initialClass.academicYear,
      initialClass.classNumber,
      initialClass.className
    );
  } else {
    // Only save user doc without creating class yet
    const userDocData: UserDoc = {
      uid,
      displayName: displayName.trim() || '教師',
      email: email.trim(),
      classId: '',
      createdAt: now,
    };
    await setDoc(doc(db, USERS_COL, uid), userDocData, { merge: true });
  }

  const userDoc: UserDoc = {
    uid,
    displayName: displayName.trim() || '教師',
    email: email.trim(),
    classId: createdClass ? createdClass.id : '',
    createdAt: now,
  };

  return { userDoc, initialClassDoc: createdClass };
}

/**
 * Get class document by classId
 */
export async function getClassDoc(classId: string): Promise<ClassDoc | null> {
  try {
    const classRef = doc(db, CLASSES_COL, classId);
    const snap = await getDoc(classRef);
    if (snap.exists()) {
      return snap.data() as ClassDoc;
    }
  } catch (err) {
    console.error('Error fetching class doc:', err);
  }
  return null;
}

/**
 * Find class owned by teacher uid (returns first or null)
 */
export async function getClassByTeacherUid(uid: string): Promise<ClassDoc | null> {
  try {
    const list = await getAllClassesByTeacherUid(uid);
    if (list.length > 0) {
      return list[0];
    }
  } catch (err) {
    console.error('Error fetching class by teacher uid:', err);
  }
  return null;
}

/**
 * Get all classes owned by a teacher UID or teacher email
 */
export async function getAllClassesByTeacherUid(
  uid: string,
  teacherEmail?: string | null
): Promise<ClassDoc[]> {
  try {
    const list: ClassDoc[] = [];
    const seenIds = new Set<string>();

    // 1. Query by primary uid
    if (uid) {
      const q = query(collection(db, CLASSES_COL), where('teacherUid', '==', uid));
      const snap = await getDocs(q);
      snap.forEach((d) => {
        const data = d.data() as ClassDoc;
        if (!seenIds.has(data.id)) {
          seenIds.add(data.id);
          list.push(data);
        }
      });
    }

    // 2. Query by formatted local teacherUid or raw email
    if (teacherEmail) {
      const cleanEmail = teacherEmail.trim();
      const localUid = `local_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;

      if (localUid !== uid) {
        const q2 = query(collection(db, CLASSES_COL), where('teacherUid', '==', localUid));
        const snap2 = await getDocs(q2);
        snap2.forEach((d) => {
          const data = d.data() as ClassDoc;
          if (!seenIds.has(data.id)) {
            seenIds.add(data.id);
            list.push(data);
          }
        });
      }

      if (cleanEmail !== uid && cleanEmail !== localUid) {
        const q3 = query(collection(db, CLASSES_COL), where('teacherUid', '==', cleanEmail));
        const snap3 = await getDocs(q3);
        snap3.forEach((d) => {
          const data = d.data() as ClassDoc;
          if (!seenIds.has(data.id)) {
            seenIds.add(data.id);
            list.push(data);
          }
        });
      }
    }

    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  } catch (err) {
    console.error('Error fetching all classes by teacher uid:', err);
    return [];
  }
}

// In-memory caches to minimize Firestore read units
let cachedAllClasses: { data: ClassDoc[]; timestamp: number } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const verifiedDefaultClasses = new Set<string>();
const drawHistoryCache = new Map<string, { data: DrawHistoryItem[]; timestamp: number }>();
const DRAW_HISTORY_CACHE_TTL_MS = 60 * 1000; // 60 seconds

export function invalidateClassesCache() {
  cachedAllClasses = null;
}

export function invalidateDrawHistoryCache(classId?: string) {
  if (classId) {
    drawHistoryCache.delete(classId);
  } else {
    drawHistoryCache.clear();
  }
}

/**
 * Translate raw Firestore errors (especially quota exhaustion) into clear, user-friendly messages.
 */
export function formatFirestoreError(err: any, fallbackMessage = '操作失敗，請稍後再試'): string {
  const rawMsg = String(err?.message || err || '');
  const code = String(err?.code || '');
  if (
    code === 'resource-exhausted' ||
    /quota\s*(limit)?\s*exceeded/i.test(rawMsg) ||
    /free daily read units/i.test(rawMsg)
  ) {
    return '資料庫今日免費讀取額度已達上限，請待明日自動重置，或請管理員至 Firebase 控制台升級資料庫方案。';
  }
  if (code === 'unavailable' || /offline|network/i.test(rawMsg)) {
    return '目前無法連線至雲端資料庫，請確認網路狀態後再試。';
  }
  return rawMsg || fallbackMessage;
}

/**
 * On-demand cached fetch of draw history for a class (avoids keeping a permanent realtime listener).
 */
export async function fetchClassDrawHistory(
  classId: string,
  forceFresh = false
): Promise<DrawHistoryItem[]> {
  if (!classId) return [];
  const now = Date.now();
  const cached = drawHistoryCache.get(classId);
  if (!forceFresh && cached && now - cached.timestamp < DRAW_HISTORY_CACHE_TTL_MS) {
    return cached.data;
  }

  const q = query(collection(db, DRAW_HISTORY_COL), where('classId', '==', classId));
  const snapshot = await getDocs(q);
  const history: DrawHistoryItem[] = [];
  snapshot.forEach((docSnap) => {
    history.push({
      id: docSnap.id,
      ...(docSnap.data() as Omit<DrawHistoryItem, 'id'>),
    });
  });
  history.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  drawHistoryCache.set(classId, { data: history, timestamp: now });
  return history;
}

/**
 * Get all classes across the system (for fast student/parent picker & search)
 */
export async function getAllClassesList(forceFresh = false): Promise<ClassDoc[]> {
  const now = Date.now();
  if (!forceFresh && cachedAllClasses && now - cachedAllClasses.timestamp < CACHE_TTL_MS) {
    return cachedAllClasses.data;
  }

  try {
    const snap = await getDocs(collection(db, CLASSES_COL));
    const list: ClassDoc[] = [];
    snap.forEach((d) => {
      list.push(d.data() as ClassDoc);
    });
    const sorted = list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    cachedAllClasses = { data: sorted, timestamp: now };
    return sorted;
  } catch (err) {
    console.error('Error fetching all classes:', err);
    return cachedAllClasses?.data || [];
  }
}

/**
 * Smart lookup for a class by code (e.g. "114602"), classNumber ("602"), name, or ID.
 * Uses targeted limit(1) queries first to avoid scanning the entire classes collection.
 */
export async function findClassByCodeOrQuery(input: string): Promise<ClassDoc | null> {
  if (!input || !input.trim()) return null;
  const raw = input.trim();
  const clean = raw.toLowerCase();

  const matchInList = (list: ClassDoc[]): ClassDoc | null => {
    return (
      list.find((c) => c.id === raw) ||
      list.find((c) => c.code && c.code.toLowerCase() === clean) ||
      list.find((c) => c.classNumber && c.classNumber.toLowerCase() === clean) ||
      list.find((c) => c.className && c.className.toLowerCase() === clean) ||
      list.find(
        (c) =>
          (c.code && c.code.toLowerCase().includes(clean)) ||
          (c.className && c.className.toLowerCase().includes(clean)) ||
          (c.classNumber && c.classNumber.toLowerCase().includes(clean))
      ) ||
      null
    );
  };

  try {
    // 0. Instant 0-read check against fresh in-memory cache if available
    if (cachedAllClasses && Date.now() - cachedAllClasses.timestamp < CACHE_TTL_MS) {
      const cachedMatch = matchInList(cachedAllClasses.data);
      if (cachedMatch) return cachedMatch;
    }

    // 1. Direct document ID lookup if input looks like a generated class doc ID
    if (raw.startsWith('cls_')) {
      const directDoc = await getClassDoc(raw);
      if (directDoc) return directDoc;
    }

    // 2. Targeted 1-read lookup by exact code (e.g. "114602")
    const codeSnap = await getDocs(
      query(collection(db, CLASSES_COL), where('code', '==', raw), limit(1))
    );
    if (!codeSnap.empty) {
      return codeSnap.docs[0].data() as ClassDoc;
    }

    // 3. Targeted 1-read lookup by exact classNumber (e.g. "602")
    const numSnap = await getDocs(
      query(collection(db, CLASSES_COL), where('classNumber', '==', raw), limit(1))
    );
    if (!numSnap.empty) {
      return numSnap.docs[0].data() as ClassDoc;
    }

    // 4. Direct ID lookup fallback for non-cls_ IDs
    if (!raw.startsWith('cls_')) {
      const directDoc = await getClassDoc(raw);
      if (directDoc) return directDoc;
    }

    // 5. Fallback: partial match across cached/fetched classes list
    const all = await getAllClassesList();
    if (all.length === 0) return null;
    return matchInList(all);
  } catch (err) {
    console.error('Error searching class by query:', err);
  }
  return null;
}

/**
 * Subscribe to ClassDoc changes in realtime
 */
export function subscribeClassInfo(classId: string, callback: (cls: ClassDoc | null) => void) {
  const classRef = doc(db, CLASSES_COL, classId);
  return onSnapshot(classRef, (snap) => {
    if (snap.exists()) {
      callback(snap.data() as ClassDoc);
    } else {
      callback(null);
    }
  }, (err) => {
    console.error('Class info subscription error:', err);
  });
}

/**
 * Update class display name or teacher name
 */
export async function updateClassInfo(
  classId: string,
  updates: { teacherName?: string; className?: string; code?: string; academicYear?: string; classNumber?: string }
) {
  const classRef = doc(db, CLASSES_COL, classId);
  await updateDoc(classRef, {
    ...updates,
    updatedAt: Date.now(),
  });
  invalidateClassesCache();
}

/**
 * Create a new class for a teacher with academic year and class number
 */
export async function createClassForTeacher(
  teacherUid: string,
  email: string,
  teacherName: string,
  academicYear: string,
  classNumber: string,
  customClassName?: string
): Promise<ClassDoc> {
  const cleanYear = academicYear.trim();
  const cleanClass = classNumber.trim();
  const code = `${cleanYear}${cleanClass}`;
  const classId = `cls_${code}_${Date.now().toString(36)}`;
  const now = Date.now();

  const formattedClassName =
    customClassName?.trim() || `${cleanYear}學年度 ${cleanClass}班`;

  const classDocData: ClassDoc = {
    id: classId,
    code,
    academicYear: cleanYear,
    classNumber: cleanClass,
    className: formattedClassName,
    teacherName: teacherName.trim(),
    teacherUid,
    publicToken: code,
    createdAt: now,
    updatedAt: now,
  };

  const userDocData: UserDoc = {
    uid: teacherUid,
    displayName: teacherName.trim(),
    email: email.trim(),
    classId,
    createdAt: now,
  };

  const batch = writeBatch(db);
  // 1. Create Class Doc
  batch.set(doc(db, CLASSES_COL, classId), classDocData);
  // 2. Create User Doc
  batch.set(doc(db, USERS_COL, teacherUid), userDocData);

  // 3. Initialize default rewards with this classId
  for (const reward of DEFAULT_REWARDS) {
    const ref = doc(collection(db, REWARDS_COL));
    batch.set(ref, {
      ...reward,
      classId,
      createdAt: now,
    });
  }

  // 4. Initialize default subjects with this classId
  for (const name of DEFAULT_SUBJECTS) {
    const ref = doc(collection(db, SUBJECTS_COL));
    batch.set(ref, {
      name,
      classId,
      createdAt: now,
    });
  }

  await batch.commit();
  verifiedDefaultClasses.add(classId);
  invalidateClassesCache();
  return classDocData;
}

/**
 * Initialize default rewards and subjects for a class if none exist.
 * Uses limit(1) and session memory cache so it costs at most 2 reads per session.
 */
export async function initializeClassDefaultsIfNeeded(classId: string) {
  if (!classId || verifiedDefaultClasses.has(classId)) return;
  try {
    const [rewardsSnap, subjectsSnap] = await Promise.all([
      getDocs(query(collection(db, REWARDS_COL), where('classId', '==', classId), limit(1))),
      getDocs(query(collection(db, SUBJECTS_COL), where('classId', '==', classId), limit(1))),
    ]);

    if (rewardsSnap.empty) {
      const batch = writeBatch(db);
      for (const reward of DEFAULT_REWARDS) {
        const ref = doc(collection(db, REWARDS_COL));
        batch.set(ref, {
          ...reward,
          classId,
          createdAt: Date.now(),
        });
      }
      await batch.commit();
    }

    if (subjectsSnap.empty) {
      const batch = writeBatch(db);
      for (const name of DEFAULT_SUBJECTS) {
        const ref = doc(collection(db, SUBJECTS_COL));
        batch.set(ref, { name, classId, createdAt: Date.now() });
      }
      await batch.commit();
    }

    verifiedDefaultClasses.add(classId);
  } catch (error) {
    console.error('Error initializing class defaults:', error);
  }
}

/**
 * Subscribe to students list for a specific class
 */
export function subscribeStudents(classId: string, callback: (students: Student[]) => void) {
  if (!classId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, STUDENTS_COL),
    where('classId', '==', classId)
  );

  return onSnapshot(q, (snapshot) => {
    const students: Student[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      students.push({
        id: docSnap.id,
        classId: data.classId || classId,
        seatNumber: Number(data.seatNumber) || 0,
        name: data.name || '',
        role: data.role || '',
        groupId: data.groupId || '',
        groupName: data.groupName || '',
        currentPoints: Number(data.currentPoints) || 0,
        totalPoints: Number(data.totalPoints) || 0,
        wonRewards: Array.isArray(data.wonRewards) ? data.wonRewards : [],
        fish: data.fish,
        pin: data.pin || '',
        createdAt: data.createdAt || 0,
      });
    });
    // Sort ascending by seatNumber
    students.sort((a, b) => a.seatNumber - b.seatNumber);
    callback(students);
  }, (err) => {
    console.error('Students subscription error for class', classId, err);
  });
}

/**
 * Add a new student into class
 */
export async function addStudent(classId: string, seatNumber: number, name: string) {
  const ref = doc(collection(db, STUDENTS_COL));
  const newStudent: Omit<Student, 'id'> = {
    classId,
    seatNumber,
    name: name.trim(),
    role: '',
    currentPoints: 0,
    totalPoints: 0,
    createdAt: Date.now(),
  };
  await setDoc(ref, newStudent);
  return ref.id;
}

/** 匯入整班名單（Excel 的「座號」「姓名」欄）；已經有的座號會略過 */
export async function importStudents(classId: string, rows: Record<string, unknown>[]) {
  const existing = await getDocs(query(collection(db, STUDENTS_COL), where('classId', '==', classId)));
  const seats = new Set(existing.docs.map((d) => (d.data() as Student).seatNumber));
  const batch = writeBatch(db);
  let added = 0, skipped = 0;
  for (const r of rows) {
    const seatNumber = Number(r['座號']);
    const name = String(r['姓名'] ?? '').trim();
    if (!Number.isInteger(seatNumber) || seatNumber <= 0 || !name || seats.has(seatNumber)) { skipped++; continue; }
    seats.add(seatNumber);
    batch.set(doc(collection(db, STUDENTS_COL)), {
      classId, seatNumber, name, role: '', currentPoints: 0, totalPoints: 0, createdAt: Date.now(),
    });
    added++;
  }
  await batch.commit();
  return { added, skipped };
}

/**
 * Update student info (name, seatNumber, role)
 */
export async function updateStudent(
  classId: string,
  id: string,
  updates: Partial<Pick<Student, 'name' | 'seatNumber' | 'role' | 'groupId' | 'groupName' | 'pin'>>
) {
  const ref = doc(db, STUDENTS_COL, id);
  await updateDoc(ref, updates);
}

/**
 * Delete a student and their related records
 */
export async function deleteStudent(classId: string, id: string) {
  const ref = doc(db, STUDENTS_COL, id);
  await deleteDoc(ref);
}

/**
 * Subscribe to today's daily tasks for a class
 */
export function subscribeTodayDailyTasks(
  classId: string,
  callback: (tasksMap: Record<string, DailyTask>) => void
) {
  if (!classId) {
    callback({});
    return () => {};
  }
  const today = getTaipeiDateString();
  const q = query(
    collection(db, DAILY_TASKS_COL),
    where('classId', '==', classId),
    where('date', '==', today)
  );

  return onSnapshot(q, (snapshot) => {
    const map: Record<string, DailyTask> = {};
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as DailyTask;
      map[data.studentId] = {
        ...data,
        id: docSnap.id,
      };
    });
    callback(map);
  }, (err) => {
    console.error('Daily tasks subscription error:', err);
  });
}

/**
 * Toggle a daily task (homework, correction, or lap) for a student today
 */
export async function toggleDailyTask(
  classId: string,
  studentId: string,
  taskKey: 'homework' | 'correction' | 'lap',
  checkedBy: string = '老師'
) {
  const today = getTaipeiDateString();
  const taskId = `${classId}_${studentId}_${today}`;
  const taskRef = doc(db, DAILY_TASKS_COL, taskId);
  const studentRef = doc(db, STUDENTS_COL, studentId);

  await runTransaction(db, async (transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists()) {
      throw new Error('找不到該學生資料');
    }
    const studentData = studentDoc.data() as Student;
    if (studentData.classId && studentData.classId !== classId) {
      throw new Error('無權修改其他班級學生資料');
    }

    const taskDoc = await transaction.get(taskRef);

    let prevTask: DailyTask;
    if (taskDoc.exists()) {
      prevTask = taskDoc.data() as DailyTask;
    } else {
      prevTask = {
        id: taskId,
        classId,
        studentId,
        date: today,
        homework: false,
        correction: false,
        lap: false,
        completeBonus: false,
      };
    }

    // Toggle the targeted task
    const newTask: DailyTask = {
      ...prevTask,
      classId,
      [taskKey]: !prevTask[taskKey],
    };

    // Complete bonus: if all 3 are completed
    const allThreeDone = newTask.homework && newTask.correction && newTask.lap;
    newTask.completeBonus = allThreeDone;

    // Calculate score delta
    const oldScore =
      (prevTask.homework ? 1 : 0) +
      (prevTask.correction ? 1 : 0) +
      (prevTask.lap ? 1 : 0) +
      (prevTask.completeBonus ? 1 : 0);
    const newScore =
      (newTask.homework ? 1 : 0) +
      (newTask.correction ? 1 : 0) +
      (newTask.lap ? 1 : 0) +
      (newTask.completeBonus ? 1 : 0);
    const delta = newScore - oldScore;

    const newCurrent = Math.max(0, (studentData.currentPoints || 0) + delta);
    const newTotal = Math.max(0, (studentData.totalPoints || 0) + delta);

    transaction.set(taskRef, {
      ...newTask,
      checkedBy: { ...(prevTask.checkedBy || {}), [taskKey]: newTask[taskKey] ? checkedBy : '' },
      updatedAt: Date.now(),
    });

    const fish = stapleUpdate(studentData, allThreeDone, today);
    transaction.update(studentRef, {
      currentPoints: newCurrent,
      totalPoints: newTotal,
      fish: Object.fromEntries(Object.entries(fish).filter(([, v]) => v !== undefined)),
    });

    // Record transaction log
    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    const source: PointSource =
      taskKey === 'homework'
        ? 'daily_homework'
        : taskKey === 'correction'
        ? 'daily_correction'
        : 'daily_lap';

    transaction.set(txnRef, {
      classId,
      studentId,
      timestamp: Date.now(),
      source: newTask[taskKey] && newTask.completeBonus ? 'daily_complete_bonus' : source,
      currentDelta: delta,
      totalDelta: delta,
      note: `${today} 每日任務: ${taskKey} ${newTask[taskKey] ? '完成' : '取消'} (淨點數 ${delta > 0 ? '+' : ''}${delta})`,
    });
  });
}

/**
 * Quick +/- 1 point for a single student
 */
export async function adjustStudentPoints(
  classId: string,
  studentId: string,
  amount: 1 | -1
) {
  const studentRef = doc(db, STUDENTS_COL, studentId);

  await runTransaction(db, async (transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists()) throw new Error('找不到該學生資料');
    const student = studentDoc.data() as Student;
    if (student.classId && student.classId !== classId) {
      throw new Error('無權修改其他班級學生資料');
    }

    const newCurrent = Math.max(0, (student.currentPoints || 0) + amount);
    const newTotal = Math.max(0, (student.totalPoints || 0) + amount);

    transaction.update(studentRef, {
      currentPoints: newCurrent,
      totalPoints: newTotal,
    });

    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    transaction.set(txnRef, {
      classId,
      studentId,
      timestamp: Date.now(),
      source: amount > 0 ? 'manual_plus' : 'manual_minus',
      currentDelta: amount,
      totalDelta: amount,
      note: amount > 0 ? '手動 +1 分' : '手動 -1 分',
    });
  });
}

/**
 * Class Bonus: Add points to all students in this class
 */
export async function addClassBonus(
  classId: string,
  amount: number,
  reason: string = '全班加分'
) {
  if (!amount || !classId) return;
  const q = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
  const studentsSnap = await getDocs(q);
  if (studentsSnap.empty) return;

  const batch = writeBatch(db);
  const now = Date.now();

  studentsSnap.forEach((docSnap) => {
    const student = docSnap.data() as Student;
    const newCurrent = Math.max(0, (student.currentPoints || 0) + amount);
    const newTotal = Math.max(0, (student.totalPoints || 0) + amount);

    batch.update(docSnap.ref, {
      currentPoints: newCurrent,
      totalPoints: newTotal,
    });

    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    batch.set(txnRef, {
      classId,
      studentId: docSnap.id,
      timestamp: now,
      source: reason.includes('名') ? 'competition' : 'class_bonus',
      currentDelta: amount,
      totalDelta: amount,
      note: reason,
    });
  });

  await batch.commit();
}

/**
 * Payout Weekly Role Salary (+3 pts to all students with roles in this class)
 */
export async function payoutWeeklySalary(
  classId: string
): Promise<{ success: boolean; studentCount: number; message: string }> {
  const currentWeek = getTaipeiYearWeek();
  const payoutRef = doc(db, SALARY_PAYOUTS_COL, `${classId}_${currentWeek}`);

  return await runTransaction(db, async (transaction) => {
    const payoutDoc = await transaction.get(payoutRef);
    if (payoutDoc.exists()) {
      throw new Error(`本週（${currentWeek}）職務俸祿已經發放過，請勿重複發放。`);
    }

    const q = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
    const studentsSnap = await getDocs(q);
    const roleStudents: { id: string; student: Student; ref: any }[] = [];

    studentsSnap.forEach((docSnap) => {
      const student = docSnap.data() as Student;
      if (student.role && student.role.trim().length > 0) {
        roleStudents.push({ id: docSnap.id, student, ref: docSnap.ref });
      }
    });

    if (roleStudents.length === 0) {
      return { success: false, studentCount: 0, message: '目前沒有任何學生擔任幹部/職位。' };
    }

    const now = Date.now();
    for (const { student, ref } of roleStudents) {
      transaction.update(ref, {
        currentPoints: (student.currentPoints || 0) + 3,
        totalPoints: (student.totalPoints || 0) + 3,
      });

      const txnRef = doc(collection(db, TRANSACTIONS_COL));
      transaction.set(txnRef, {
        classId,
        studentId: student.id || ref.id,
        timestamp: now,
        source: 'salary',
        currentDelta: 3,
        totalDelta: 3,
        note: `第 ${currentWeek} 週職務俸祿【${student.role}】+3 分`,
      });
    }

    transaction.set(payoutRef, {
      classId,
      yearWeek: currentWeek,
      paidAt: now,
      studentCount: roleStudents.length,
    });

    return {
      success: true,
      studentCount: roleStudents.length,
      message: `成功為 ${roleStudents.length} 位幹部發放本週職務俸祿（每人 +3 分）！`,
    };
  });
}

/**
 * Check if weekly salary has already been paid for this week in this class
 */
export async function getSalaryPayoutStatusForCurrentWeek(
  classId: string
): Promise<SalaryPayout | null> {
  if (!classId) return null;
  const currentWeek = getTaipeiYearWeek();
  const payoutRef = doc(db, SALARY_PAYOUTS_COL, `${classId}_${currentWeek}`);
  const snap = await getDoc(payoutRef);
  if (snap.exists()) {
    return snap.data() as SalaryPayout;
  }
  return null;
}

/**
 * Subscribe to subjects list for this class
 */
export function subscribeSubjects(
  classId: string,
  callback: (subjects: SubjectItem[]) => void
) {
  if (!classId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, SUBJECTS_COL),
    where('classId', '==', classId)
  );
  return onSnapshot(q, (snapshot) => {
    const list: SubjectItem[] = [];
    snapshot.forEach((docSnap) => {
      list.push({ id: docSnap.id, name: docSnap.data().name, classId });
    });
    list.sort((a, b) => a.name.localeCompare(b.name, 'zh-TW'));
    callback(list);
  }, (err) => {
    console.error('Subjects subscription error:', err);
  });
}

/**
 * Add a subject
 */
export async function addSubject(classId: string, name: string) {
  const ref = doc(collection(db, SUBJECTS_COL));
  await setDoc(ref, { name: name.trim(), classId, createdAt: Date.now() });
}

/**
 * Delete a subject
 */
export async function deleteSubject(classId: string, subjectId: string) {
  await deleteDoc(doc(db, SUBJECTS_COL, subjectId));
}

/**
 * ============================================================================
 * STUDENT GROUPS SERVICE (班級小組與快速加分)
 * ============================================================================
 */

/**
 * Subscribe to student groups in this class
 */
export function subscribeGroups(
  classId: string,
  callback: (groups: StudentGroup[]) => void
) {
  if (!classId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, GROUPS_COL),
    where('classId', '==', classId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: StudentGroup[] = [];
      snapshot.forEach((docSnap) => {
        list.push({
          id: docSnap.id,
          ...(docSnap.data() as Omit<StudentGroup, 'id'>),
        });
      });
      list.sort(
        (a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0)
      );
      callback(list);
    },
    (err) => {
      console.error('Groups subscription error:', err);
    }
  );
}

/**
 * Add a student group (e.g. 第一組, 第二組...)
 */
export async function addGroup(
  classId: string,
  name: string,
  color?: string,
  order?: number
): Promise<string> {
  const ref = doc(collection(db, GROUPS_COL));
  await setDoc(ref, {
    classId,
    name: name.trim(),
    color: color || 'indigo',
    order: order ?? Date.now(),
    createdAt: Date.now(),
  });
  return ref.id;
}

/**
 * Update a student group (name, color, order)
 */
export async function updateGroup(
  classId: string,
  groupId: string,
  updates: Partial<Pick<StudentGroup, 'name' | 'color' | 'order'>>
) {
  const ref = doc(db, GROUPS_COL, groupId);
  await updateDoc(ref, updates);

  // If group name is updated, update all students' groupName snapshot in this group
  if (updates.name) {
    try {
      const q = query(
        collection(db, STUDENTS_COL),
        where('classId', '==', classId),
        where('groupId', '==', groupId)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const batch = writeBatch(db);
        snap.forEach((d) => {
          batch.update(d.ref, { groupName: updates.name!.trim() });
        });
        await batch.commit();
      }
    } catch (e) {
      console.warn('Failed to update groupName on students:', e);
    }
  }
}

/**
 * Delete a student group (students in this group will become unassigned, retaining all points)
 */
export async function deleteGroup(classId: string, groupId: string) {
  const batch = writeBatch(db);
  // Delete the group doc
  batch.delete(doc(db, GROUPS_COL, groupId));

  // Reset groupId and groupName on all assigned students
  try {
    const q = query(
      collection(db, STUDENTS_COL),
      where('classId', '==', classId),
      where('groupId', '==', groupId)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      batch.update(d.ref, { groupId: '', groupName: '' });
    });
  } catch (e) {
    console.warn('Failed to unassign students on group delete:', e);
  }

  await batch.commit();
}

/**
 * Assign a single student to a group (or remove from group if groupId is empty)
 */
export async function assignStudentGroup(
  classId: string,
  studentId: string,
  groupId: string = '',
  groupName: string = ''
) {
  const ref = doc(db, STUDENTS_COL, studentId);
  await updateDoc(ref, {
    groupId: groupId || '',
    groupName: groupName || '',
  });
}

/**
 * Batch assign students to groups
 */
export async function batchAssignStudentsGroup(
  classId: string,
  assignments: { studentId: string; groupId: string; groupName?: string }[]
) {
  if (!assignments.length) return;
  const batch = writeBatch(db);
  assignments.forEach(({ studentId, groupId, groupName }) => {
    const ref = doc(db, STUDENTS_COL, studentId);
    batch.update(ref, {
      groupId: groupId || '',
      groupName: groupName || '',
    });
  });
  await batch.commit();
}

/**
 * One-click helper to create default groups (e.g. 第一組 ~ 第六組)
 */
export async function createDefaultGroups(classId: string, count: number = 6) {
  const GROUP_NAMES = ['第一組', '第二組', '第三組', '第四組', '第五組', '第六組', '第七組', '第八組'];
  const GROUP_COLORS = ['indigo', 'emerald', 'amber', 'rose', 'purple', 'cyan', 'teal', 'blue'];

  const batch = writeBatch(db);
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const name = GROUP_NAMES[i] || `第 ${i + 1} 組`;
    const color = GROUP_COLORS[i % GROUP_COLORS.length];
    const ref = doc(collection(db, GROUPS_COL));
    batch.set(ref, {
      classId,
      name,
      color,
      order: i + 1,
      createdAt: now + i,
    });
  }
  await batch.commit();
}

/**
 * Clear all student group assignments in this class (points/tasks remain completely untouched)
 */
export async function clearAllGroupAssignments(classId: string): Promise<{ count: number }> {
  const q = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
  const snap = await getDocs(q);
  if (snap.empty) return { count: 0 };

  const batch = writeBatch(db);
  let count = 0;
  snap.forEach((d) => {
    const data = d.data() as Student;
    if (data.groupId || data.groupName) {
      batch.update(d.ref, { groupId: '', groupName: '' });
      count++;
    }
  });

  if (count > 0) {
    await batch.commit();
  }
  return { count };
}

/**
 * Group Quick +1 Points ("小組快速加分")
 * Adds +1 currentPoints and +1 totalPoints to all students currently in this group.
 * Logs transaction with source 'group_bonus'.
 */
export async function addGroupBonus(
  classId: string,
  groupId: string,
  groupName: string,
  amount: number = 1
): Promise<{ success: boolean; studentCount: number; studentNames: string[] }> {
  if (!classId || !groupId || !amount) {
    return { success: false, studentCount: 0, studentNames: [] };
  }

  const q = query(
    collection(db, STUDENTS_COL),
    where('classId', '==', classId),
    where('groupId', '==', groupId)
  );
  const snap = await getDocs(q);

  if (snap.empty) {
    return { success: false, studentCount: 0, studentNames: [] };
  }

  const batch = writeBatch(db);
  const now = Date.now();
  const studentNames: string[] = [];

  snap.forEach((docSnap) => {
    const student = docSnap.data() as Student;
    const newCurrent = Math.max(0, (student.currentPoints || 0) + amount);
    const newTotal = Math.max(0, (student.totalPoints || 0) + amount);

    batch.update(docSnap.ref, {
      currentPoints: newCurrent,
      totalPoints: newTotal,
    });

    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    batch.set(txnRef, {
      classId,
      studentId: docSnap.id,
      timestamp: now,
      source: 'group_bonus',
      currentDelta: amount,
      totalDelta: amount,
      note: `${groupName} 全體組員 ${amount > 0 ? '+' : ''}${amount} 班級積分`,
    });

    studentNames.push(`${student.seatNumber}號 ${student.name}`);
  });

  await batch.commit();
  return { success: true, studentCount: snap.size, studentNames };
}

/**
 * Subscribe to subject weekly evaluations for the current week for this class
 */
export function subscribeWeeklyEvaluations(
  classId: string,
  callback: (evalsMap: Record<string, SubjectWeeklyEvaluation>) => void
) {
  if (!classId) {
    callback({});
    return () => {};
  }
  const currentWeek = getTaipeiYearWeek();
  const q = query(
    collection(db, SUBJECT_EVALS_COL),
    where('classId', '==', classId),
    where('yearWeek', '==', currentWeek)
  );

  return onSnapshot(q, (snapshot) => {
    const map: Record<string, SubjectWeeklyEvaluation> = {};
    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as SubjectWeeklyEvaluation;
      map[data.subjectId] = { ...data, id: docSnap.id };
    });
    callback(map);
  }, (err) => {
    console.error('Subject evals subscription error:', err);
  });
}

/**
 * Submit weekly evaluation for a subject in this class
 */
export async function submitSubjectWeeklyEvaluation(
  classId: string,
  subjectId: string,
  subjectName: string,
  politeness: boolean,
  enthusiasm: boolean,
  attitude: boolean
): Promise<{ passed: boolean; message: string }> {
  const currentWeek = getTaipeiYearWeek();
  const evalId = `${classId}_${subjectId}_${currentWeek}`;
  const evalRef = doc(db, SUBJECT_EVALS_COL, evalId);

  return await runTransaction(db, async (transaction) => {
    const evalDoc = await transaction.get(evalRef);
    if (evalDoc.exists()) {
      throw new Error(`【${subjectName}】本科目本週（${currentWeek}）已經完成過評分結算！`);
    }

    const passed = politeness && enthusiasm && attitude;
    const now = Date.now();

    if (passed) {
      const q = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
      const studentsSnap = await getDocs(q);
      studentsSnap.forEach((docSnap) => {
        const student = docSnap.data() as Student;
        transaction.update(docSnap.ref, {
          currentPoints: (student.currentPoints || 0) + 1,
          totalPoints: (student.totalPoints || 0) + 1,
        });

        const txnRef = doc(collection(db, TRANSACTIONS_COL));
        transaction.set(txnRef, {
          classId,
          studentId: docSnap.id,
          timestamp: now,
          source: 'subject_weekly',
          currentDelta: 1,
          totalDelta: 1,
          note: `第 ${currentWeek} 週【${subjectName}】科任評分達標獎勵 +1 分`,
        });
      });
    }

    transaction.set(evalRef, {
      classId,
      subjectId,
      subjectName,
      yearWeek: currentWeek,
      politeness,
      enthusiasm,
      attitude,
      passed,
      awardedAt: now,
    });

    return {
      passed,
      message: passed
        ? `恭喜！【${subjectName}】三項指標全數達標，全班每人 +1 分！`
        : `【${subjectName}】本週未全數達標，已完成紀錄（未加分）。`,
    };
  });
}

/**
 * Subscribe to rewards collection for this class
 */
export function subscribeRewards(
  classId: string,
  callback: (rewards: Reward[]) => void
) {
  if (!classId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, REWARDS_COL),
    where('classId', '==', classId)
  );

  return onSnapshot(q, (snapshot) => {
    const rewards: Reward[] = [];
    snapshot.forEach((docSnap) => {
      rewards.push({
        id: docSnap.id,
        ...(docSnap.data() as Omit<Reward, 'id'>),
      });
    });
    rewards.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    callback(rewards);
  }, (err) => {
    console.error('Rewards subscription error:', err);
  });
}

/**
 * Add a reward
 */
export async function addReward(classId: string, reward: Omit<Reward, 'id'>) {
  const ref = doc(collection(db, REWARDS_COL));
  await setDoc(ref, {
    ...reward,
    classId,
    createdAt: Date.now(),
  });
}

/**
 * Update a reward
 */
export async function updateReward(
  classId: string,
  id: string,
  updates: Partial<Omit<Reward, 'id'>>
) {
  const ref = doc(db, REWARDS_COL, id);
  await updateDoc(ref, updates);
}

/**
 * Delete a reward
 */
export async function deleteReward(classId: string, id: string) {
  await deleteDoc(doc(db, REWARDS_COL, id));
}

/**
 * Reset all rewards for this class to system default 5-tier pool
 */
export async function resetClassRewardsToDefault(classId: string): Promise<number> {
  if (!classId) return 0;
  
  // 1. Query existing rewards for this class
  const snap = await getDocs(
    query(collection(db, REWARDS_COL), where('classId', '==', classId))
  );
  
  const batch = writeBatch(db);
  snap.forEach((d) => {
    batch.delete(d.ref);
  });

  // 2. Re-insert default rewards
  const now = Date.now();
  let idx = 0;
  for (const reward of DEFAULT_REWARDS) {
    const ref = doc(collection(db, REWARDS_COL));
    batch.set(ref, {
      ...reward,
      classId,
      createdAt: now + idx,
    });
    idx++;
  }

  await batch.commit();
  return DEFAULT_REWARDS.length;
}

/**
 * Subscribe to draw history for this class (latest 100)
 */
export function subscribeDrawHistory(
  classId: string,
  callback: (history: DrawHistoryItem[]) => void
) {
  if (!classId) {
    callback([]);
    return () => {};
  }
  const q = query(
    collection(db, DRAW_HISTORY_COL),
    where('classId', '==', classId)
  );

  return onSnapshot(q, (snapshot) => {
    const history: DrawHistoryItem[] = [];
    snapshot.forEach((docSnap) => {
      history.push({
        id: docSnap.id,
        ...(docSnap.data() as Omit<DrawHistoryItem, 'id'>),
      });
    });
    history.sort((a, b) => b.timestamp - a.timestamp);
    callback(history);
  }, (err) => {
    console.error('Draw history subscription error:', err);
  });
}

/**
 * Helper to pick rarity by fixed probabilities:
 * 🟢 Rare: 50%
 * 🔵 Super Rare: 28%
 * 🟣 Epic: 15%
 * 🔴 Mythic: 5%
 * 🟡 Legendary: 2%
 */
export const RARITY_WEIGHTS: Record<Rarity, number> = {
  rare: 50,
  super_rare: 28,
  epic: 15,
  mythic: 5,
  legendary: 2,
};

export function pickRarityByProbabilities(availableRarities?: Rarity[]): Rarity {
  if (!availableRarities || availableRarities.length === 0) {
    const rand = Math.random() * 100;
    if (rand < 50) return 'rare';
    if (rand < 78) return 'super_rare';
    if (rand < 93) return 'epic';
    if (rand < 98) return 'mythic';
    return 'legendary';
  }

  if (availableRarities.length === 1) {
    return availableRarities[0];
  }

  const totalWeight = availableRarities.reduce(
    (sum, r) => sum + (RARITY_WEIGHTS[r] || 10),
    0
  );
  let rand = Math.random() * totalWeight;

  for (const r of availableRarities) {
    const weight = RARITY_WEIGHTS[r] || 10;
    if (rand < weight) {
      return r;
    }
    rand -= weight;
  }

  return availableRarities[availableRarities.length - 1];
}

/**
 * Recursively cleans any object or array by stripping out all `undefined` values.
 * Firestore strictly forbids `undefined` anywhere in documents, maps, or arrays.
 */
export function cleanFirestoreData<T>(input: T): T {
  if (input === undefined) {
    return null as any;
  }
  if (input === null || typeof input !== 'object') {
    return input;
  }
  if (Array.isArray(input)) {
    return input
      .filter((item) => item !== undefined)
      .map((item) => cleanFirestoreData(item)) as any;
  }
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value !== undefined) {
      cleaned[key] = cleanFirestoreData(value);
    }
  }
  return cleaned as T;
}

/**
 * Check if rewards are available for a starType
 */
export function checkStarTypePools(
  starType: StarType,
  allRewards: Reward[]
): { valid: boolean; missingRarityName?: string } {
  const pool = allRewards.filter((r) => r.starType === starType);
  if (pool.length === 0) {
    return {
      valid: false,
      missingRarityName: '獎品',
    };
  }
  return { valid: true };
}

/**
 * Helper to ensure a valid reward pool for draws:
 * 1. Uses in-memory rewards if available
 * 2. If empty, tries fetching from Firestore
 * 3. If still empty, falls back to DEFAULT_REWARDS and seeds Firestore asynchronously
 */
export async function getValidRewardPool(
  classId: string,
  starType: StarType,
  allRewards: Reward[]
): Promise<Reward[]> {
  let pool = (allRewards || []).filter((r) => r.starType === starType);

  if (pool.length === 0 && classId) {
    try {
      const q = query(
        collection(db, REWARDS_COL),
        where('classId', '==', classId),
        where('starType', '==', starType)
      );
      const snap = await getDocs(q);
      pool = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Reward));
    } catch (err) {
      console.warn('Notice fetching rewards from DB in draw:', err);
    }
  }

  if (pool.length === 0) {
    const fallbackList = DEFAULT_REWARDS.filter((r) => r.starType === starType);
    pool = fallbackList.map((r, idx) => ({
      id: `def_${starType}_${idx}_${Date.now()}`,
      classId,
      ...r,
    }));

    if (classId) {
      initializeClassDefaultsIfNeeded(classId).catch((err) => {
        console.warn('Auto-seed default rewards notice:', err);
      });
    }
  }

  return pool;
}

/**
 * Select a reward safely using available rarity probabilities
 */
export function selectRewardFromPool(pool: Reward[]): { chosenReward: Reward; rarity: Rarity } {
  if (!pool || pool.length === 0) {
    throw new Error('獎池目前沒有可用獎品');
  }

  const availableRarities = Array.from(new Set(pool.map((r) => r.rarity))) as Rarity[];
  const drawnRarity = pickRarityByProbabilities(availableRarities);

  let candidateRewards = pool.filter((r) => r.rarity === drawnRarity);
  if (candidateRewards.length === 0) {
    candidateRewards = pool;
  }

  const chosenReward = candidateRewards[Math.floor(Math.random() * candidateRewards.length)];
  return {
    chosenReward,
    rarity: chosenReward.rarity || drawnRarity,
  };
}

/**
 * Execute Personal Draw (Atomically with Firestore transaction)
 */
export async function executePersonalDraw(
  classId: string,
  studentId: string,
  allRewards: Reward[]
): Promise<{ drawnReward: Reward; rarity: Rarity; studentName: string }> {
  // 1. Get pool safely (guaranteed non-empty with default fallback)
  const fullPool = await getValidRewardPool(classId, 'personal', allRewards);
  // 魚的成長階段決定能抽到的最高稀有度
  const studentSnap = await getDoc(doc(db, STUDENTS_COL, studentId));
  const allowed = unlockedRarities((studentSnap.data() as Student | undefined)?.fish?.size);
  const pool = fullPool.filter((r) => allowed.includes(r.rarity || 'rare'));
  const { chosenReward, rarity: drawnRarity } = selectRewardFromPool(pool.length ? pool : fullPool);

  const studentRef = doc(db, STUDENTS_COL, studentId);
  const now = Date.now();
  let studentNameSnapshot = '';

  const personalPlus = Number(chosenReward.personalPointsValue) || 0;
  const classPlus = Number(chosenReward.classPointsValue) || 0;
  const hasClassBonus =
    (chosenReward.effectType === 'class_points' || chosenReward.effectType === 'both_points') &&
    classPlus > 0;

  // 2. Fetch other student docs BEFORE transaction if class bonus points apply
  let otherStudentsSnap: QueryDocumentSnapshot<DocumentData>[] = [];
  if (hasClassBonus) {
    const q = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
    const allStudentsSnap = await getDocs(q);
    otherStudentsSnap = allStudentsSnap.docs.filter((d) => d.id !== studentId);
  }

  await runTransaction(db, async (transaction) => {
    // === CRITICAL: ALL READS MUST PRECEDE ALL WRITES ===
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists()) {
      throw new Error('找不到該學生資料');
    }
    const student = studentDoc.data() as Student;
    if (student.classId && student.classId !== classId) {
      throw new Error('學生班級資料不吻合');
    }
    studentNameSnapshot = student.name;

    if (student.currentPoints < 10) {
      throw new Error(`班級積分不足 10 分（目前：${student.currentPoints} 分），無法進行個人抽獎。`);
    }

    // Deduct cost: -10 currentPoints (totalPoints unchanged)
    let newCurrent = Math.max(0, Number(student.currentPoints ?? 0) - 10);
    let newTotal = Number(student.totalPoints ?? student.currentPoints ?? 0);
    if (isNaN(newCurrent)) newCurrent = 0;
    if (isNaN(newTotal)) newTotal = 0;

    // Apply reward effects
    let rewardEffectText = '純文字獎勵';
    if (chosenReward.effectType === 'personal_points' && personalPlus > 0) {
      newCurrent += personalPlus;
      newTotal += personalPlus;
      rewardEffectText = `個人加分 +${personalPlus}`;
    } else if (chosenReward.effectType === 'class_points' && classPlus > 0) {
      newCurrent += classPlus;
      newTotal += classPlus;
      rewardEffectText = `全班每人 +${classPlus}`;
    } else if (chosenReward.effectType === 'both_points') {
      const combined = personalPlus + classPlus;
      newCurrent += combined;
      newTotal += combined;
      rewardEffectText = `個人 +${personalPlus}，全班每人 +${classPlus}`;
    }

    // Retain drawn reward in student's wonRewards inventory
    const rawWon = Array.isArray(student.wonRewards) ? student.wonRewards : [];
    const existingWonRewards: StudentWonReward[] = rawWon.map((item) =>
      cleanFirestoreData({ ...item })
    );
    const existingIndex = existingWonRewards.findIndex(
      (item) =>
        (item.rewardId && item.rewardId === chosenReward.id) ||
        (item.name === chosenReward.name && item.rarity === drawnRarity)
    );

    if (existingIndex >= 0) {
      const prev = existingWonRewards[existingIndex];
      existingWonRewards[existingIndex] = cleanFirestoreData({
        ...prev,
        count: (Number(prev.count) || 1) + 1,
        updatedAt: now,
      });
    } else {
      const newRewardItem: StudentWonReward = {
        id: `rw_${now}_${Math.random().toString(36).substring(2, 6)}`,
        name: chosenReward.name || '個人獎勵',
        rarity: drawnRarity || 'rare',
        starType: 'personal',
        description: chosenReward.description || '',
        count: 1,
        obtainedAt: now,
        updatedAt: now,
      };
      if (chosenReward.id) newRewardItem.rewardId = chosenReward.id;
      if (chosenReward.effectType) newRewardItem.effectType = chosenReward.effectType;
      if (
        chosenReward.personalPointsValue !== undefined &&
        chosenReward.personalPointsValue !== null
      ) {
        newRewardItem.personalPointsValue = Number(chosenReward.personalPointsValue);
      }
      if (chosenReward.classPointsValue !== undefined && chosenReward.classPointsValue !== null) {
        newRewardItem.classPointsValue = Number(chosenReward.classPointsValue);
      }
      existingWonRewards.unshift(cleanFirestoreData(newRewardItem));
    }

    // === ALL WRITES START HERE ===
    transaction.update(
      studentRef,
      cleanFirestoreData({
        currentPoints: newCurrent,
        totalPoints: newTotal,
        wonRewards: existingWonRewards,
      })
    );

    const drawHistoryRef = doc(collection(db, DRAW_HISTORY_COL));
    const drawId = drawHistoryRef.id;

    // Record draw cost transaction
    const costTxnRef = doc(collection(db, TRANSACTIONS_COL));
    transaction.set(
      costTxnRef,
      cleanFirestoreData({
        classId,
        studentId,
        timestamp: now,
        source: 'personal_draw_cost',
        currentDelta: -10,
        totalDelta: 0,
        relatedDrawId: drawId,
        note: `個人抽獎消耗 10 班級積分`,
      })
    );

    // If reward gives personal points
    if (chosenReward.effectType === 'personal_points' && personalPlus > 0) {
      const rewardTxnRef = doc(collection(db, TRANSACTIONS_COL));
      transaction.set(
        rewardTxnRef,
        cleanFirestoreData({
          classId,
          studentId,
          timestamp: now + 1,
          source: 'reward_personal_points',
          currentDelta: personalPlus,
          totalDelta: personalPlus,
          relatedDrawId: drawId,
          note: `抽中【${chosenReward.name}】獎勵個人 +${personalPlus} 分`,
        })
      );
    }

    // If class bonus is involved in reward, apply to all other students in this class
    if (hasClassBonus && otherStudentsSnap.length > 0) {
      otherStudentsSnap.forEach((otherDoc) => {
        const other = otherDoc.data() as Student;
        transaction.update(
          otherDoc.ref,
          cleanFirestoreData({
            currentPoints: (other.currentPoints || 0) + classPlus,
            totalPoints: (other.totalPoints || 0) + classPlus,
          })
        );
        const otherTxnRef = doc(collection(db, TRANSACTIONS_COL));
        transaction.set(
          otherTxnRef,
          cleanFirestoreData({
            classId,
            studentId: otherDoc.id,
            timestamp: now + 2,
            source: 'reward_class_points',
            currentDelta: classPlus,
            totalDelta: classPlus,
            relatedDrawId: drawId,
            note: `同學【${studentNameSnapshot || student.name || '同學'}】抽中【${chosenReward.name}】全班共享 +${classPlus} 分`,
          })
        );
      });
    }

    // Save draw history
    transaction.set(
      drawHistoryRef,
      cleanFirestoreData({
        classId,
        timestamp: now,
        targetType: 'personal',
        studentId,
        studentNameSnapshot: studentNameSnapshot || student.name || '學生',
        starType: 'personal',
        rarity: drawnRarity,
        rewardId: chosenReward.id || '',
        rewardNameSnapshot: chosenReward.name || '',
        rewardDescriptionSnapshot: chosenReward.description || '',
        pointsCost: 10,
        rewardEffectText,
      })
    );
  });

  invalidateDrawHistoryCache(classId);

  return {
    drawnReward: chosenReward,
    rarity: drawnRarity,
    studentName: studentNameSnapshot,
  };
}

/**
 * Execute Class Draw (Atomically with Firestore transaction)
 */
export async function executeClassDraw(
  classId: string,
  allRewards: Reward[]
): Promise<{ drawnReward: Reward; rarity: Rarity }> {
  // 1. Get pool safely (guaranteed non-empty with default fallback)
  const pool = await getValidRewardPool(classId, 'class', allRewards);
  const { chosenReward, rarity: drawnRarity } = selectRewardFromPool(pool);

  // 2. Fetch all students in class and verify eligibility
  const q = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
  const studentsSnap = await getDocs(q);
  if (studentsSnap.empty) {
    throw new Error('目前班級中沒有學生！');
  }

  let anyoneInsufficient = false;
  studentsSnap.forEach((docSnap) => {
    const student = docSnap.data() as Student;
    if ((student.currentPoints || 0) < 20) {
      anyoneInsufficient = true;
    }
  });

  if (anyoneInsufficient) {
    throw new Error('全班抽獎需要每位同學皆具備至少 20 班級積分！');
  }

  const now = Date.now();
  const classPlus = Number(chosenReward.classPointsValue) || 0;
  let rewardEffectText = '純文字獎勵';
  if (chosenReward.effectType === 'class_points' && classPlus > 0) {
    rewardEffectText = `全班每人 +${classPlus}`;
  }

  const classRef = doc(db, CLASSES_COL, classId);

  await runTransaction(db, async (transaction) => {
    // === CRITICAL: ALL READS MUST PRECEDE ALL WRITES ===
    const classSnap = await transaction.get(classRef);

    // === ALL WRITES START HERE ===
    const drawHistoryRef = doc(collection(db, DRAW_HISTORY_COL));
    const drawId = drawHistoryRef.id;

    // A. Update each student and create transactions
    studentsSnap.forEach((docSnap) => {
      const student = docSnap.data() as Student;
      let newCurrent = Math.max(0, Number(student.currentPoints ?? 0) - 20);
      let newTotal = Number(student.totalPoints ?? student.currentPoints ?? 0);
      if (isNaN(newCurrent)) newCurrent = 0;
      if (isNaN(newTotal)) newTotal = 0;

      if (chosenReward.effectType === 'class_points' && classPlus > 0) {
        newCurrent += classPlus;
        newTotal += classPlus;
      }

      // Retain class reward in each student's wonRewards
      const rawWon = Array.isArray(student.wonRewards) ? student.wonRewards : [];
      const existingWonRewards: StudentWonReward[] = rawWon.map((item) =>
        cleanFirestoreData({ ...item })
      );
      const existingIndex = existingWonRewards.findIndex(
        (item) =>
          (item.rewardId && item.rewardId === chosenReward.id) ||
          (item.name === chosenReward.name && item.rarity === drawnRarity)
      );

      if (existingIndex >= 0) {
        const prev = existingWonRewards[existingIndex];
        existingWonRewards[existingIndex] = cleanFirestoreData({
          ...prev,
          count: (Number(prev.count) || 1) + 1,
          updatedAt: now,
        });
      } else {
        const newRewardItem: StudentWonReward = {
          id: `rw_${now}_${Math.random().toString(36).substring(2, 6)}`,
          name: chosenReward.name || '全班大獎',
          rarity: drawnRarity || 'rare',
          starType: 'class',
          description: chosenReward.description || '',
          count: 1,
          obtainedAt: now,
          updatedAt: now,
        };
        if (chosenReward.id) newRewardItem.rewardId = chosenReward.id;
        if (chosenReward.effectType) newRewardItem.effectType = chosenReward.effectType;
        if (
          chosenReward.classPointsValue !== undefined &&
          chosenReward.classPointsValue !== null
        ) {
          newRewardItem.classPointsValue = Number(chosenReward.classPointsValue);
        }
        existingWonRewards.unshift(cleanFirestoreData(newRewardItem));
      }

      transaction.update(
        docSnap.ref,
        cleanFirestoreData({
          currentPoints: newCurrent,
          totalPoints: newTotal,
          wonRewards: existingWonRewards,
        })
      );

      const costTxnRef = doc(collection(db, TRANSACTIONS_COL));
      transaction.set(
        costTxnRef,
        cleanFirestoreData({
          classId,
          studentId: docSnap.id,
          timestamp: now,
          source: 'class_draw_cost',
          currentDelta: -20,
          totalDelta: 0,
          relatedDrawId: drawId,
          note: '全班抽獎每人消耗 20 班級積分',
        })
      );

      if (chosenReward.effectType === 'class_points' && classPlus > 0) {
        const rewardTxnRef = doc(collection(db, TRANSACTIONS_COL));
        transaction.set(
          rewardTxnRef,
          cleanFirestoreData({
            classId,
            studentId: docSnap.id,
            timestamp: now + 1,
            source: 'reward_class_points',
            currentDelta: classPlus,
            totalDelta: classPlus,
            relatedDrawId: drawId,
            note: `全班抽中【${chosenReward.name}】每人獲得 +${classPlus} 分`,
          })
        );
      }
    });

    // B. Retain won reward in whole-class inventory (ClassDoc.wonRewards)
    if (classSnap.exists()) {
      const classData = classSnap.data() as ClassDoc;
      const rawClassWon = Array.isArray(classData.wonRewards) ? classData.wonRewards : [];
      const classWon: StudentWonReward[] = rawClassWon.map((item) =>
        cleanFirestoreData({ ...item })
      );
      const cIdx = classWon.findIndex(
        (item) =>
          (item.rewardId && item.rewardId === chosenReward.id) ||
          (item.name === chosenReward.name && item.rarity === drawnRarity)
      );
      if (cIdx >= 0) {
        const prev = classWon[cIdx];
        classWon[cIdx] = cleanFirestoreData({
          ...prev,
          count: (Number(prev.count) || 1) + 1,
          updatedAt: now,
        });
      } else {
        const newClassItem: StudentWonReward = {
          id: `crw_${now}_${Math.random().toString(36).substring(2, 6)}`,
          name: chosenReward.name || '全班大獎',
          rarity: drawnRarity || 'rare',
          starType: 'class',
          description: chosenReward.description || '',
          count: 1,
          obtainedAt: now,
          updatedAt: now,
        };
        if (chosenReward.id) newClassItem.rewardId = chosenReward.id;
        if (chosenReward.effectType) newClassItem.effectType = chosenReward.effectType;
        if (
          chosenReward.classPointsValue !== undefined &&
          chosenReward.classPointsValue !== null
        ) {
          newClassItem.classPointsValue = Number(chosenReward.classPointsValue);
        }
        classWon.unshift(cleanFirestoreData(newClassItem));
      }
      transaction.update(
        classRef,
        cleanFirestoreData({
          wonRewards: classWon,
          updatedAt: now,
        })
      );
    }

    // C. Save draw history
    transaction.set(
      drawHistoryRef,
      cleanFirestoreData({
        classId,
        timestamp: now,
        targetType: 'class',
        starType: 'class',
        rarity: drawnRarity,
        rewardId: chosenReward.id || '',
        rewardNameSnapshot: chosenReward.name || '',
        rewardDescriptionSnapshot: chosenReward.description || '',
        pointsCost: 20,
        rewardEffectText,
      })
    );
  });

  invalidateDrawHistoryCache(classId);

  return {
    drawnReward: chosenReward,
    rarity: drawnRarity,
  };
}

// ============================================================================
// ONE-CLICK CLEAR / RESET FUNCTIONS (一鍵清除功能)
// ============================================================================

/**
 * 1. 一鍵清除今日全班日常任務打勾狀態 (並扣除今日因任務獲得的點數)
 */
export async function clearTodayDailyTasks(classId: string): Promise<{ affectedStudents: number }> {
  const today = getTaipeiDateString();
  const qTasks = query(
    collection(db, DAILY_TASKS_COL),
    where('classId', '==', classId),
    where('date', '==', today)
  );

  const taskSnaps = await getDocs(qTasks);
  if (taskSnaps.empty) {
    return { affectedStudents: 0 };
  }

  const batch = writeBatch(db);
  const now = Date.now();
  let affectedCount = 0;

  for (const tDoc of taskSnaps.docs) {
    const task = tDoc.data() as DailyTask;
    const studentId = task.studentId;
    if (!studentId) {
      batch.delete(tDoc.ref);
      continue;
    }

    const taskScore =
      (task.homework ? 1 : 0) +
      (task.correction ? 1 : 0) +
      (task.lap ? 1 : 0) +
      (task.completeBonus ? 1 : 0);

    // Delete task doc
    batch.delete(tDoc.ref);

    // Update student points if task had any points
    if (taskScore > 0) {
      const studentRef = doc(db, STUDENTS_COL, studentId);
      const sSnap = await getDoc(studentRef);
      if (sSnap.exists()) {
        const sData = sSnap.data() as Student;
        const newCurrent = Math.max(0, (sData.currentPoints || 0) - taskScore);
        const newTotal = Math.max(0, (sData.totalPoints || 0) - taskScore);

        batch.update(studentRef, {
          currentPoints: newCurrent,
          totalPoints: newTotal,
        });

        const txnRef = doc(collection(db, TRANSACTIONS_COL));
        batch.set(txnRef, {
          classId,
          studentId,
          timestamp: now,
          source: 'manual_minus',
          currentDelta: -taskScore,
          totalDelta: -taskScore,
          note: `一鍵清除 ${today} 今日任務打勾 (-${taskScore} 分)`,
        });
      }
    }
    affectedCount++;
  }

  await batch.commit();
  return { affectedStudents: affectedCount };
}

/**
 * 2. 一鍵歸零全班可用抽獎點數 (保留歷年累積總積分)
 */
export async function resetClassCurrentPoints(classId: string): Promise<{ affectedStudents: number }> {
  const qStudents = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
  const snap = await getDocs(qStudents);
  if (snap.empty) return { affectedStudents: 0 };

  const batch = writeBatch(db);
  const now = Date.now();

  snap.forEach((sDoc) => {
    const sData = sDoc.data() as Student;
    const prevCurrent = sData.currentPoints || 0;
    if (prevCurrent > 0) {
      batch.update(sDoc.ref, {
        currentPoints: 0,
      });

      const txnRef = doc(collection(db, TRANSACTIONS_COL));
      batch.set(txnRef, {
        classId,
        studentId: sDoc.id,
        timestamp: now,
        source: 'manual_minus',
        currentDelta: -prevCurrent,
        totalDelta: 0,
        note: `一鍵重置可用抽獎點數為 0 (原為 ${prevCurrent} 分)`,
      });
    }
  });

  await batch.commit();
  return { affectedStudents: snap.size };
}

/**
 * 3. 一鍵重置全班所有點數 (目前點數與總積分皆歸零)
 */
export async function resetClassAllPoints(classId: string): Promise<{ affectedStudents: number }> {
  const qStudents = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
  const snap = await getDocs(qStudents);
  if (snap.empty) return { affectedStudents: 0 };

  const batch = writeBatch(db);
  const now = Date.now();

  snap.forEach((sDoc) => {
    batch.update(sDoc.ref, {
      currentPoints: 0,
      totalPoints: 0,
    });

    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    batch.set(txnRef, {
      classId,
      studentId: sDoc.id,
      timestamp: now,
      source: 'manual_minus',
      currentDelta: 0,
      totalDelta: 0,
      note: '一鍵重置全班點數：目前點數與累積總積分全數歸零',
    });
  });

  await batch.commit();
  return { affectedStudents: snap.size };
}

/**
 * 4. 一鍵清空班級抽獎歷史紀錄
 */
export async function clearClassDrawHistory(classId: string): Promise<{ count: number }> {
  const qHistory = query(collection(db, DRAW_HISTORY_COL), where('classId', '==', classId));
  const snap = await getDocs(qHistory);
  if (snap.empty) {
    invalidateDrawHistoryCache(classId);
    return { count: 0 };
  }

  // Chunk into batches of 400 to stay safely within Firestore's 500-op batch limit
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const batch = writeBatch(db);
    docs.slice(i, i + 400).forEach((dDoc) => {
      batch.delete(dDoc.ref);
    });
    await batch.commit();
  }

  invalidateDrawHistoryCache(classId);
  return { count: snap.size };
}

/**
 * 5. 一鍵清空班級所有學生名冊
 */
export async function clearAllStudentsInClass(classId: string): Promise<{ count: number }> {
  const qStudents = query(collection(db, STUDENTS_COL), where('classId', '==', classId));
  const sSnap = await getDocs(qStudents);
  if (sSnap.empty) return { count: 0 };

  const batch = writeBatch(db);
  sSnap.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });

  // Also remove daily tasks for this class
  const qTasks = query(collection(db, DAILY_TASKS_COL), where('classId', '==', classId));
  const tSnap = await getDocs(qTasks);
  tSnap.forEach((tDoc) => {
    batch.delete(tDoc.ref);
  });

  await batch.commit();
  return { count: sSnap.size };
}

/**
 * 6. 刪除整個班級及所有相關子集合資料
 */
export async function deleteEntireClass(classId: string): Promise<void> {
  // 先刪所有關聯資料，最後才刪班級本身；資料多時分批（每批上限 500 筆）
  const collectionsToClean = [
    STUDENTS_COL, GROUPS_COL, DAILY_TASKS_COL, REWARDS_COL, DRAW_HISTORY_COL, TRANSACTIONS_COL,
    SUBJECTS_COL, SUBJECT_EVALS_COL, SALARY_PAYOUTS_COL, 'attempts',
  ];
  const refs = (await Promise.all(collectionsToClean.map((col) =>
    getDocs(query(collection(db, col), where('classId', '==', classId)))))).flatMap((snap) => snap.docs.map((d) => d.ref));
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((r) => batch.delete(r));
    await batch.commit();
  }
  await deleteDoc(doc(db, CLASSES_COL, classId));
  invalidateClassesCache();
}

/**
 * ============================================================================
 * 學生背面獎品背包與存摺管理 (Won Rewards / Inventory Management)
 * ============================================================================
 */

/**
 * 直接更新學生擁有的所有獎品清單
 */
export async function updateStudentWonRewards(
  studentId: string,
  wonRewards: StudentWonReward[]
): Promise<void> {
  const studentRef = doc(db, STUDENTS_COL, studentId);
  await updateDoc(studentRef, {
    wonRewards: cleanFirestoreData(wonRewards),
  });
}

/**
 * 增減學生特定獎品的數量 (例如：學生兌換獎品 -1，或老師獎勵補充 +1)
 */
export async function adjustStudentWonRewardCount(
  studentId: string,
  rewardItemId: string,
  delta: number
): Promise<{ success: boolean; newCount: number }> {
  const studentRef = doc(db, STUDENTS_COL, studentId);
  const now = Date.now();
  let newCountResult = 0;

  await runTransaction(db, async (transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists()) {
      throw new Error('找不到該學生資料');
    }
    const student = studentDoc.data() as Student;
    const rawList = student.wonRewards ? [...student.wonRewards] : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));
    const targetIndex = currentList.findIndex((item) => item.id === rewardItemId);

    if (targetIndex === -1) {
      throw new Error('找不到此項獎品');
    }

    const currentCount = currentList[targetIndex].count || 1;
    const calculatedCount = Math.max(0, currentCount + delta);
    newCountResult = calculatedCount;

    currentList[targetIndex] = cleanFirestoreData({
      ...currentList[targetIndex],
      count: calculatedCount,
      updatedAt: now,
    });

    transaction.update(
      studentRef,
      cleanFirestoreData({
        wonRewards: currentList,
      })
    );
  });

  return { success: true, newCount: newCountResult };
}

/**
 * 刪除學生背包中的特定獎品項目
 */
export async function deleteStudentWonReward(
  studentId: string,
  rewardItemId: string
): Promise<void> {
  const studentRef = doc(db, STUDENTS_COL, studentId);

  await runTransaction(db, async (transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists()) {
      throw new Error('找不到該學生資料');
    }
    const student = studentDoc.data() as Student;
    const rawList = student.wonRewards ? [...student.wonRewards] : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));
    const filtered = currentList.filter((item) => item.id !== rewardItemId);

    transaction.update(
      studentRef,
      cleanFirestoreData({
        wonRewards: filtered,
      })
    );
  });
}

/**
 * 手動新增/發放獎品給學生 (可從現有獎池選取或直接自訂)
 */
export async function addCustomWonRewardToStudent(
  studentId: string,
  reward: {
    name: string;
    rarity?: Rarity;
    starType?: StarType;
    count?: number;
    description?: string;
    rewardId?: string;
  }
): Promise<StudentWonReward[]> {
  if (!reward.name.trim()) {
    throw new Error('獎品名稱不能為空');
  }

  const studentRef = doc(db, STUDENTS_COL, studentId);
  const now = Date.now();
  const quantityToAdd = Math.max(1, reward.count || 1);
  let updatedList: StudentWonReward[] = [];

  await runTransaction(db, async (transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists()) {
      throw new Error('找不到該學生資料');
    }
    const student = studentDoc.data() as Student;
    const rawList = Array.isArray(student.wonRewards) ? student.wonRewards : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));

    // 若有相同名稱且相同稀有度的獎品，則直接增加數量
    const existingIndex = currentList.findIndex(
      (item) =>
        (reward.rewardId && item.rewardId === reward.rewardId) ||
        (item.name === reward.name.trim() && (!reward.rarity || item.rarity === reward.rarity))
    );

    if (existingIndex >= 0) {
      currentList[existingIndex] = cleanFirestoreData({
        ...currentList[existingIndex],
        count: (currentList[existingIndex].count || 1) + quantityToAdd,
        updatedAt: now,
      });
    } else {
      const newItem: StudentWonReward = {
        id: `rw_${now}_${Math.random().toString(36).substring(2, 6)}`,
        name: reward.name.trim(),
        rarity: reward.rarity || 'rare',
        starType: reward.starType || 'personal',
        description: reward.description || '',
        count: quantityToAdd,
        obtainedAt: now,
        updatedAt: now,
      };
      if (reward.rewardId) newItem.rewardId = reward.rewardId;
      currentList.unshift(cleanFirestoreData(newItem));
    }

    transaction.update(
      studentRef,
      cleanFirestoreData({
        wonRewards: currentList,
      })
    );

    // 紀錄教師發放歷程
    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    transaction.set(
      txnRef,
      cleanFirestoreData({
        classId: student.classId || '',
        studentId,
        timestamp: now,
        source: 'teacher_grant_reward',
        currentDelta: 0,
        totalDelta: 0,
        note: `教師發放獎品【${reward.name.trim()}】共 ${quantityToAdd} 件`,
      })
    );

    updatedList = currentList;
  });

  return updatedList;
}

/**
 * 從歷史抽獎紀錄中匯入同步該學生的過去獎品至背包中
 */
export async function syncStudentPastDrawHistory(
  studentId: string,
  classId: string,
  preloadedHistory?: DrawHistoryItem[]
): Promise<{ syncedCount: number; updatedRewards: StudentWonReward[] }> {
  const studentRef = doc(db, STUDENTS_COL, studentId);
  const studentDoc = await getDoc(studentRef);
  if (!studentDoc.exists()) {
    return { syncedCount: 0, updatedRewards: [] };
  }
  const student = studentDoc.data() as Student;
  const studentName = (student.name || '').trim();

  const allHistory = preloadedHistory ?? (await fetchClassDrawHistory(classId));

  if (allHistory.length === 0) {
    return { syncedCount: 0, updatedRewards: Array.isArray(student.wonRewards) ? student.wonRewards : [] };
  }

  // 篩選屬於該學生的個人抽獎紀錄 (ID或姓名吻合)
  const relevantHistory = allHistory.filter(
    (h) =>
      (h.studentId && h.studentId === studentId) ||
      (studentName && h.studentNameSnapshot && h.studentNameSnapshot.trim() === studentName)
  );

  if (relevantHistory.length === 0) {
    return { syncedCount: 0, updatedRewards: Array.isArray(student.wonRewards) ? student.wonRewards : [] };
  }

  // 統整該學生在歷史中各獎品的抽中總數
  const drawCounts = new Map<string, { count: number; sample: DrawHistoryItem }>();
  for (const h of relevantHistory) {
    const key = (h.rewardId || h.rewardNameSnapshot || '').trim();
    if (!key) continue;
    const cur = drawCounts.get(key);
    if (cur) {
      cur.count += 1;
    } else {
      drawCounts.set(key, { count: 1, sample: h });
    }
  }

  let countAdded = 0;
  let finalRewards: StudentWonReward[] = [];

  await runTransaction(db, async (transaction) => {
    const freshStudentDoc = await transaction.get(studentRef);
    if (!freshStudentDoc.exists()) return;
    const freshStudent = freshStudentDoc.data() as Student;
    const rawList = Array.isArray(freshStudent.wonRewards) ? freshStudent.wonRewards : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));

    const now = Date.now();
    for (const [key, info] of drawCounts.entries()) {
      const existingIdx = currentList.findIndex(
        (item) =>
          (item.rewardId && item.rewardId === key) ||
          (item.name === info.sample.rewardNameSnapshot &&
            (!item.rarity || item.rarity === info.sample.rarity))
      );

      if (existingIdx >= 0) {
        // 如果目前存摺數量少於歷史抽中次數，補回差額
        const curCount = currentList[existingIdx].count || 1;
        if (curCount < info.count) {
          const diff = info.count - curCount;
          currentList[existingIdx] = cleanFirestoreData({
            ...currentList[existingIdx],
            count: info.count,
            updatedAt: now,
          });
          countAdded += diff;
        }
      } else {
        // 存摺中尚無此項目，同步匯入
        const newItem: StudentWonReward = {
          id: `rw_sync_${info.sample.id}_${now}`,
          name: info.sample.rewardNameSnapshot || '個人獎勵',
          rarity: info.sample.rarity || 'rare',
          starType: info.sample.starType || 'personal',
          description: info.sample.rewardDescriptionSnapshot || '',
          count: info.count,
          obtainedAt: info.sample.timestamp || now,
          updatedAt: now,
        };
        if (info.sample.rewardId) newItem.rewardId = info.sample.rewardId;
        currentList.push(cleanFirestoreData(newItem));
        countAdded += info.count;
      }
    }

    if (countAdded > 0) {
      transaction.update(
        studentRef,
        cleanFirestoreData({
          wonRewards: currentList,
        })
      );
    }

    finalRewards = currentList;
  });

  return { syncedCount: countAdded, updatedRewards: finalRewards };
}

/**
 * 從歷史抽獎紀錄中同步全班大獎庫 (ClassDoc.wonRewards)
 */
export async function syncClassPastDrawHistory(
  classId: string,
  preloadedHistory?: DrawHistoryItem[]
): Promise<{ syncedCount: number; updatedRewards: StudentWonReward[] }> {
  const classRef = doc(db, CLASSES_COL, classId);
  const classSnap = await getDoc(classRef);
  if (!classSnap.exists()) {
    return { syncedCount: 0, updatedRewards: [] };
  }
  const classData = classSnap.data() as ClassDoc;
  const rawList = Array.isArray(classData.wonRewards) ? classData.wonRewards : [];
  const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));

  const allHistory = preloadedHistory ?? (await fetchClassDrawHistory(classId));

  const classDraws = allHistory.filter(
    (h) => h.targetType === 'class' || h.starType === 'class'
  );

  if (classDraws.length === 0) {
    return { syncedCount: 0, updatedRewards: currentList };
  }

  const historyCounts = new Map<string, { count: number; sample: DrawHistoryItem }>();
  for (const h of classDraws) {
    const key = (h.rewardId || h.rewardNameSnapshot || '').trim();
    if (!key) continue;
    const cur = historyCounts.get(key);
    if (cur) {
      cur.count += 1;
    } else {
      historyCounts.set(key, { count: 1, sample: h });
    }
  }

  let countAdded = 0;
  const now = Date.now();
  for (const [key, info] of historyCounts.entries()) {
    const existingIdx = currentList.findIndex(
      (item) =>
        (item.rewardId && item.rewardId === key) ||
        item.name === info.sample.rewardNameSnapshot
    );

    if (existingIdx >= 0) {
      const curCount = currentList[existingIdx].count || 1;
      if (curCount < info.count) {
        const diff = info.count - curCount;
        currentList[existingIdx] = cleanFirestoreData({
          ...currentList[existingIdx],
          count: info.count,
          updatedAt: now,
        });
        countAdded += diff;
      }
    } else {
      const newItem: StudentWonReward = {
        id: `crw_sync_${info.sample.id}_${now}`,
        name: info.sample.rewardNameSnapshot || '全班大獎',
        rarity: info.sample.rarity || 'epic',
        starType: 'class',
        description: info.sample.rewardDescriptionSnapshot || '',
        count: info.count,
        obtainedAt: info.sample.timestamp || now,
        updatedAt: now,
      };
      if (info.sample.rewardId) newItem.rewardId = info.sample.rewardId;
      currentList.unshift(cleanFirestoreData(newItem));
      countAdded += info.count;
    }
  }

  if (countAdded > 0) {
    await updateDoc(
      classRef,
      cleanFirestoreData({
        wonRewards: currentList,
        updatedAt: now,
      })
    );
  }

  return { syncedCount: countAdded, updatedRewards: currentList };
}

/**
 * 教師手動發放班級大獎至全班大獎庫 (ClassDoc.wonRewards)
 */
export async function addCustomWonRewardToClass(
  classId: string,
  reward: {
    name: string;
    rarity?: Rarity;
    count?: number;
    description?: string;
    rewardId?: string;
  }
): Promise<StudentWonReward[]> {
  if (!reward.name.trim()) {
    throw new Error('獎品名稱不能為空');
  }

  const classRef = doc(db, CLASSES_COL, classId);
  const now = Date.now();
  const quantityToAdd = Math.max(1, reward.count || 1);
  let updatedList: StudentWonReward[] = [];

  await runTransaction(db, async (transaction) => {
    const classDoc = await transaction.get(classRef);
    if (!classDoc.exists()) {
      throw new Error('找不到該班級資料');
    }
    const classData = classDoc.data() as ClassDoc;
    const rawList = Array.isArray(classData.wonRewards) ? classData.wonRewards : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));

    const existingIndex = currentList.findIndex(
      (item) =>
        (reward.rewardId && item.rewardId === reward.rewardId) ||
        (item.name === reward.name.trim() && (!reward.rarity || item.rarity === reward.rarity))
    );

    if (existingIndex >= 0) {
      currentList[existingIndex] = cleanFirestoreData({
        ...currentList[existingIndex],
        count: (currentList[existingIndex].count || 1) + quantityToAdd,
        updatedAt: now,
      });
    } else {
      const newItem: StudentWonReward = {
        id: `crw_${now}_${Math.random().toString(36).substring(2, 6)}`,
        name: reward.name.trim(),
        rarity: reward.rarity || 'epic',
        starType: 'class',
        description: reward.description || '',
        count: quantityToAdd,
        obtainedAt: now,
        updatedAt: now,
      };
      if (reward.rewardId) newItem.rewardId = reward.rewardId;
      currentList.unshift(cleanFirestoreData(newItem));
    }

    transaction.update(
      classRef,
      cleanFirestoreData({
        wonRewards: currentList,
        updatedAt: now,
      })
    );

    updatedList = currentList;
  });

  return updatedList;
}

/**
 * 一鍵同步全班歷史抽獎紀錄 (全體學生 + 全班大獎庫)
 * 僅讀取一次 drawHistory 與一次 students，徹底消除 N+1 重複查詢，大幅降低讀取消耗。
 */
export async function syncAllClassDrawHistory(
  classId: string
): Promise<{ totalSynced: number; studentsAffected: number; classRewardsSynced: number }> {
  // Fetch draw history ONCE and reuse across class & every student
  const allHistory = await fetchClassDrawHistory(classId, true);
  const classRes = await syncClassPastDrawHistory(classId, allHistory);

  const studentsSnap = await getDocs(
    query(collection(db, STUDENTS_COL), where('classId', '==', classId))
  );

  const now = Date.now();
  let totalStudentSynced = 0;
  let studentsAffected = 0;
  const pendingUpdates: { ref: ReturnType<typeof doc>; wonRewards: StudentWonReward[] }[] = [];

  for (const sDoc of studentsSnap.docs) {
    const student = sDoc.data() as Student;
    const studentName = (student.name || '').trim();
    const relevantHistory = allHistory.filter(
      (h) =>
        (h.studentId && h.studentId === sDoc.id) ||
        (studentName && h.studentNameSnapshot && h.studentNameSnapshot.trim() === studentName)
    );
    if (relevantHistory.length === 0) continue;

    const drawCounts = new Map<string, { count: number; sample: DrawHistoryItem }>();
    for (const h of relevantHistory) {
      const key = (h.rewardId || h.rewardNameSnapshot || '').trim();
      if (!key) continue;
      const cur = drawCounts.get(key);
      if (cur) {
        cur.count += 1;
      } else {
        drawCounts.set(key, { count: 1, sample: h });
      }
    }

    const rawList = Array.isArray(student.wonRewards) ? student.wonRewards : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));
    let countAdded = 0;

    for (const [key, info] of drawCounts.entries()) {
      const existingIdx = currentList.findIndex(
        (item) =>
          (item.rewardId && item.rewardId === key) ||
          (item.name === info.sample.rewardNameSnapshot &&
            (!item.rarity || item.rarity === info.sample.rarity))
      );

      if (existingIdx >= 0) {
        const curCount = currentList[existingIdx].count || 1;
        if (curCount < info.count) {
          const diff = info.count - curCount;
          currentList[existingIdx] = cleanFirestoreData({
            ...currentList[existingIdx],
            count: info.count,
            updatedAt: now,
          });
          countAdded += diff;
        }
      } else {
        const newItem: StudentWonReward = {
          id: `rw_sync_${info.sample.id}_${now}`,
          name: info.sample.rewardNameSnapshot || '個人獎勵',
          rarity: info.sample.rarity || 'rare',
          starType: info.sample.starType || 'personal',
          description: info.sample.rewardDescriptionSnapshot || '',
          count: info.count,
          obtainedAt: info.sample.timestamp || now,
          updatedAt: now,
        };
        if (info.sample.rewardId) newItem.rewardId = info.sample.rewardId;
        currentList.push(cleanFirestoreData(newItem));
        countAdded += info.count;
      }
    }

    if (countAdded > 0) {
      pendingUpdates.push({ ref: sDoc.ref, wonRewards: currentList });
      totalStudentSynced += countAdded;
      studentsAffected++;
    }
  }

  // Batch write only students that actually changed
  for (let i = 0; i < pendingUpdates.length; i += 400) {
    const batch = writeBatch(db);
    pendingUpdates.slice(i, i + 400).forEach(({ ref, wonRewards }) => {
      batch.update(ref, cleanFirestoreData({ wonRewards }));
    });
    await batch.commit();
  }

  return {
    totalSynced: totalStudentSynced + classRes.syncedCount,
    studentsAffected,
    classRewardsSynced: classRes.syncedCount,
  };
}

/**
 * 學生端或教師端使用獎品 (使用則消失)
 * 扣除該獎品件數 1 份；若剩餘數量 <= 0 則該獎品項目直接從清單中消失刪除。
 */
export async function useStudentWonReward(
  classId: string,
  studentId: string,
  rewardItemId: string
): Promise<{ success: boolean; rewardName: string; remainingCount: number }> {
  const studentRef = doc(db, STUDENTS_COL, studentId);
  const now = Date.now();
  let rewardName = '';
  let remainingCount = 0;

  await runTransaction(db, async (transaction) => {
    const studentDoc = await transaction.get(studentRef);
    if (!studentDoc.exists()) {
      throw new Error('找不到該學生資料');
    }
    const student = studentDoc.data() as Student;
    const rawList = student.wonRewards ? [...student.wonRewards] : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));
    const targetIdx = currentList.findIndex((item) => item.id === rewardItemId);
    if (targetIdx === -1) {
      throw new Error('找不到此項獎品');
    }

    const targetItem = currentList[targetIdx];
    rewardName = targetItem.name;
    const prevCount = targetItem.count || 1;
    const newCount = prevCount - 1;
    remainingCount = Math.max(0, newCount);

    let updatedList: StudentWonReward[];
    if (newCount <= 0) {
      // 使用則消失：直接從背包中移除
      updatedList = currentList.filter((item) => item.id !== rewardItemId);
    } else {
      updatedList = currentList.map((item, idx) =>
        idx === targetIdx
          ? cleanFirestoreData({ ...item, count: newCount, updatedAt: now })
          : cleanFirestoreData({ ...item })
      );
    }

    transaction.update(
      studentRef,
      cleanFirestoreData({
        wonRewards: updatedList,
      })
    );

    // 紀錄使用歷程
    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    transaction.set(
      txnRef,
      cleanFirestoreData({
        classId,
        studentId,
        timestamp: now,
        source: 'use_reward',
        currentDelta: 0,
        totalDelta: 0,
        note: `學生【${student.name}】使用獎品【${rewardName}】（使用後剩餘 ${remainingCount} 件）`,
      })
    );
  });

  return { success: true, rewardName, remainingCount };
}

/**
 * 班級星獎品使用按鈕 (使用則消失)
 * 扣除班級獎品庫件數 1 份；若剩餘數量 <= 0 則該班級獎品直接從班級獎庫中消失刪除。
 */
export async function useClassWonReward(
  classId: string,
  rewardItemId: string
): Promise<{ success: boolean; rewardName: string; remainingCount: number }> {
  const classRef = doc(db, CLASSES_COL, classId);
  const now = Date.now();
  let rewardName = '';
  let remainingCount = 0;

  await runTransaction(db, async (transaction) => {
    const classDocSnap = await transaction.get(classRef);
    if (!classDocSnap.exists()) {
      throw new Error('找不到該班級資料');
    }
    const classData = classDocSnap.data() as ClassDoc;
    const rawList = classData.wonRewards ? [...classData.wonRewards] : [];
    const currentList: StudentWonReward[] = rawList.map((item) => cleanFirestoreData({ ...item }));
    const targetIdx = currentList.findIndex((item) => item.id === rewardItemId);
    if (targetIdx === -1) {
      throw new Error('找不到此項班級獎品');
    }

    const targetItem = currentList[targetIdx];
    rewardName = targetItem.name;
    const prevCount = targetItem.count || 1;
    const newCount = prevCount - 1;
    remainingCount = Math.max(0, newCount);

    let updatedList: StudentWonReward[];
    if (newCount <= 0) {
      // 使用則消失：直接從班級獎庫中移除
      updatedList = currentList.filter((item) => item.id !== rewardItemId);
    } else {
      updatedList = currentList.map((item, idx) =>
        idx === targetIdx
          ? cleanFirestoreData({ ...item, count: newCount, updatedAt: now })
          : cleanFirestoreData({ ...item })
      );
    }

    transaction.update(
      classRef,
      cleanFirestoreData({
        wonRewards: updatedList,
        updatedAt: now,
      })
    );

    // 紀錄使用歷程
    const txnRef = doc(collection(db, TRANSACTIONS_COL));
    transaction.set(
      txnRef,
      cleanFirestoreData({
        classId,
        timestamp: now,
        source: 'use_class_reward',
        currentDelta: 0,
        totalDelta: 0,
        note: `全班使用班級星大獎【${rewardName}】（使用後剩餘 ${remainingCount} 件）`,
      })
    );
  });

  return { success: true, rewardName, remainingCount };
}


