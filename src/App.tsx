import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { UserPlus, Sparkles, AlertCircle, RefreshCw, Eraser, RotateCcw, LogIn } from 'lucide-react';
import { auth } from './firebase/config';
import {
  Student,
  DailyTask,
  Reward,
  DrawHistoryItem,
  SubjectItem,
  SubjectWeeklyEvaluation,
  SalaryPayout,
  StudentGroup,
  ClassDoc,
  UserDoc,
} from './types';
import { getTaipeiDateString } from './utils/date';
import {
  getUserDoc,
  getClassDoc,
  getClassByTeacherUid,
  getAllClassesByTeacherUid,
  getAllClassesList,
  findClassByCodeOrQuery,
  createClassForTeacher,
  updateClassInfo,
  subscribeClassInfo,
  initializeClassDefaultsIfNeeded,
  subscribeStudents,
  addStudent,
  updateStudent,
  deleteStudent,
  subscribeGroups,
  addGroup,
  updateGroup,
  deleteGroup,
  assignStudentGroup,
  batchAssignStudentsGroup,
  createDefaultGroups,
  clearAllGroupAssignments,
  addGroupBonus,
  subscribeTodayDailyTasks,
  toggleDailyTask,
  adjustStudentPoints,
  addClassBonus,
  payoutWeeklySalary,
  getSalaryPayoutStatusForCurrentWeek,
  subscribeSubjects,
  addSubject,
  deleteSubject,
  subscribeWeeklyEvaluations,
  submitSubjectWeeklyEvaluation,
  subscribeRewards,
  addReward,
  updateReward,
  deleteReward,
  resetClassRewardsToDefault,
  fetchClassDrawHistory,
  formatFirestoreError,
  executePersonalDraw,
  executeClassDraw,
  useStudentWonReward,
  useClassWonReward,
  syncClassPastDrawHistory,
  addCustomWonRewardToClass,
  syncAllClassDrawHistory,
  clearTodayDailyTasks,
  resetClassCurrentPoints,
  resetClassAllPoints,
  clearClassDrawHistory,
  clearAllStudentsInClass,
  deleteEntireClass,
} from './services/dataService';

import EntryHome, { entryUrl, rememberEntry, takeEntryPending } from './components/EntryHome';
import { TeacherClassHub } from './components/TeacherClassHub';
import { StudentDrawView } from './components/StudentDrawView';
import { Navbar } from './components/Navbar';
import { StudentCard } from './components/StudentCard';
import { DailyTaskCountdownBanner } from './components/DailyTaskCountdownBanner';
import { ClassGroupsSection } from './components/ClassGroupsSection';
import { ClassBonusSection } from './components/ClassBonusSection';
import { ClassDrawSection } from './components/ClassDrawSection';
import { Leaderboard } from './components/Leaderboard';
import { ParentLeaderboard } from './components/ParentLeaderboard';
import { CreateClassModal } from './components/CreateClassModal';
import { AuthModal } from './components/AuthModal';
import { TeacherModals } from './components/TeacherModals';

export type CurrentViewMode =
  | 'home'
  | 'teacher'
  | 'teacher_hub'
  | 'student_draw'
  | 'parent';

export default function App() {
  // Determine initial view mode and class from URL
  const [viewMode, setViewMode] = useState<CurrentViewMode>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'parent' || params.get('parent') === 'true') {
      return 'parent';
    }
    if (params.get('view') === 'student' || params.get('view') === 'draw') {
      return 'student_draw';
    }
    if (params.get('view') === 'teacher_hub') {
      return 'teacher_hub';
    }
    if (params.get('view') === 'teacher') {
      return 'teacher';
    }
    return 'home';
  });

  const [urlClassQuery, setUrlClassQuery] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('class') || params.get('classId') || params.get('code') || null;
  });

  // Auth state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [localTeacherEmail, setLocalTeacherEmail] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem('class_teacher_session');
      return saved ? JSON.parse(saved).email : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);

  // Active Class & Multi-Class States
  const [currentClass, setCurrentClass] = useState<ClassDoc | null>(null);
  const [teacherClasses, setTeacherClasses] = useState<ClassDoc[]>([]);
  const [allSystemClasses, setAllSystemClasses] = useState<ClassDoc[]>([]);
  const [isCheckingClass, setIsCheckingClass] = useState(false);
  const [isCreateClassOpen, setIsCreateClassOpen] = useState(false);

  // Data State for the Active Class
  const [students, setStudents] = useState<Student[]>([]);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [dailyTasks, setDailyTasks] = useState<Record<string, DailyTask>>({});
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [drawHistory, setDrawHistory] = useState<DrawHistoryItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [weeklyEvaluations, setWeeklyEvaluations] = useState<
    Record<string, SubjectWeeklyEvaluation>
  >({});
  const [dataLoaded, setDataLoaded] = useState(false);

  // Modals state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingStudentTab, setEditingStudentTab] = useState<'front' | 'back'>('front');
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [focusGroupId, setFocusGroupId] = useState<string | undefined>(undefined);
  const [isClassBonusOpen, setIsClassBonusOpen] = useState(false);
  const [isWeeklySettlementOpen, setIsWeeklySettlementOpen] = useState(false);
  const [isRewardPoolOpen, setIsRewardPoolOpen] = useState(false);
  const [isDrawHistoryOpen, setIsDrawHistoryOpen] = useState(false);
  const [isParentShareOpen, setIsParentShareOpen] = useState(false);
  const [isClearDataOpen, setIsClearDataOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthOpen(true);
  };

  // Drawing state (for teacher view modal if teacher triggers it)
  const [personalDrawTarget, setPersonalDrawTarget] = useState<Student | null>(null);
  const [isClassDrawConfirmOpen, setIsClassDrawConfirmOpen] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawError, setDrawError] = useState('');

  // Celebration modal state (for teacher modal)
  const [celebrationResult, setCelebrationResult] = useState<{
    reward: Reward;
    rarity: any;
    targetType: 'personal' | 'class';
    studentName?: string;
  } | null>(null);

  const isTeacherLoggedIn = !!(firebaseUser?.email || localTeacherEmail);
  const currentTeacherEmail = firebaseUser?.email || localTeacherEmail;
  const currentTeacherUid =
    firebaseUser?.uid ||
    (localTeacherEmail
      ? `local_${localTeacherEmail.replace(/[^a-zA-Z0-9]/g, '_')}`
      : null);

  // 1. Fetch all system classes periodically for search & suggestion
  const refreshAllClasses = async () => {
    try {
      const list = await getAllClassesList();
      setAllSystemClasses(list);
    } catch (err) {
      console.error('Error fetching all classes:', err);
    }
  };

  useEffect(() => {
    if (viewMode === 'home' && allSystemClasses.length === 0) {
      refreshAllClasses();
    }
  }, [viewMode]);

  // 2. Listen for Auth Changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setFirebaseUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 3. Load or Check Teacher's Classes when logged in
  useEffect(() => {
    if (!currentTeacherUid || !currentTeacherEmail) {
      // If not logged in as teacher, check if URL has class parameter
      if (urlClassQuery) {
        findClassByCodeOrQuery(urlClassQuery).then((cls) => {
          if (cls) setCurrentClass(cls);
        });
      }
      return;
    }

    let isMounted = true;
    setIsCheckingClass(true);

    const loadTeacherClasses = async () => {
      try {
        const classes = await getAllClassesByTeacherUid(currentTeacherUid, currentTeacherEmail);
        if (!isMounted) return;
        setTeacherClasses(classes);

        if (classes.length > 0) {
          // If URL explicitly specifies a class, honor it first
          if (urlClassQuery) {
            const qLower = urlClassQuery.trim().toLowerCase();
            const matchedOwn = classes.find(
              (c) =>
                c.id === urlClassQuery.trim() ||
                (c.code && c.code.toLowerCase() === qLower) ||
                (c.classNumber && c.classNumber.toLowerCase() === qLower)
            );
            if (matchedOwn) {
              setCurrentClass(matchedOwn);
            } else {
              const found = await findClassByCodeOrQuery(urlClassQuery);
              if (isMounted && found) {
                setCurrentClass(found);
              } else if (isMounted && (!currentClass || !classes.some((c) => c.id === currentClass.id))) {
                setCurrentClass(classes[0]);
              }
            }
          } else if (!currentClass || !classes.some((c) => c.id === currentClass.id)) {
            setCurrentClass(classes[0]);
          }
        } else {
          // First time teacher login without any class
          if (urlClassQuery) {
            const found = await findClassByCodeOrQuery(urlClassQuery);
            if (isMounted && found) {
              setCurrentClass(found);
            } else if (isMounted) {
              setCurrentClass(null);
            }
          } else {
            setCurrentClass(null);
          }
          if (viewMode === 'teacher' || viewMode === 'teacher_hub') {
            setIsCreateClassOpen(true);
          }
        }
      } catch (err) {
        console.error('Error loading teacher classes:', err);
      } finally {
        if (isMounted) setIsCheckingClass(false);
      }
    };

    loadTeacherClasses();

    return () => {
      isMounted = false;
    };
  }, [currentTeacherUid, currentTeacherEmail, urlClassQuery]);

  // 從首頁入口登入完成後，自動前往選班級
  useEffect(() => {
    if (viewMode === 'home' && isTeacherLoggedIn && takeEntryPending()) navigateTo('teacher_hub');
  }, [viewMode, isTeacherLoggedIn]);

  // 4. View-aware & on-demand Firestore subscriptions (drastically cuts daily read consumption)
  const activeClassId = currentClass?.id;

  useEffect(() => {
    // Home portal & Teacher hub do not need live class sub-collection listeners
    if (!activeClassId || viewMode === 'home' || viewMode === 'teacher_hub') {
      if (!activeClassId) {
        setStudents([]);
        setGroups([]);
        setDailyTasks({});
        setRewards([]);
        setDrawHistory([]);
        setSubjects([]);
        setWeeklyEvaluations({});
      }
      return;
    }

    const unsubs: (() => void)[] = [];

    // All active class views need students list
    unsubs.push(
      subscribeStudents(activeClassId, (list) => {
        setStudents(list);
        setDataLoaded(true);
      })
    );

    // Parent leaderboard only needs students (skip 7 other listeners!)
    if (viewMode === 'student_draw' || viewMode === 'teacher') {
      unsubs.push(
        subscribeClassInfo(activeClassId, (cls) => {
          if (cls) setCurrentClass(cls);
        })
      );
      unsubs.push(
        subscribeRewards(activeClassId, (list) => {
          setRewards(list);
        })
      );
    }

    // Only teacher management dashboard needs groups, daily tasks, and default seed verification
    if (viewMode === 'teacher') {
      initializeClassDefaultsIfNeeded(activeClassId);
      unsubs.push(
        subscribeGroups(activeClassId, (list) => {
          setGroups(list);
        })
      );
      unsubs.push(
        subscribeTodayDailyTasks(activeClassId, (map) => {
          setDailyTasks(map);
        })
      );
    }

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [activeClassId, viewMode]);

  // 4b. On-demand Draw History fetch (0 reads until teacher opens Draw History modal)
  useEffect(() => {
    if (viewMode !== 'teacher' || !activeClassId || !isDrawHistoryOpen) return;
    let cancelled = false;
    fetchClassDrawHistory(activeClassId)
      .then((list) => {
        if (!cancelled) setDrawHistory(list);
      })
      .catch((err) => {
        console.error('Error loading draw history:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [activeClassId, viewMode, isDrawHistoryOpen]);

  // 4c. On-demand Subjects & Weekly Evaluations listeners (0 reads until Weekly Settlement modal opens)
  useEffect(() => {
    if (viewMode !== 'teacher' || !activeClassId || !isWeeklySettlementOpen) return;
    const unsubSubjects = subscribeSubjects(activeClassId, (list) => {
      setSubjects(list);
    });
    const unsubEvals = subscribeWeeklyEvaluations(activeClassId, (map) => {
      setWeeklyEvaluations(map);
    });
    return () => {
      unsubSubjects();
      unsubEvals();
    };
  }, [activeClassId, viewMode, isWeeklySettlementOpen]);

  // 5. Handle URL Navigation Sync
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const cQuery = params.get('class') || params.get('classId') || params.get('code');
      if (cQuery) {
        setUrlClassQuery(cQuery);
        findClassByCodeOrQuery(cQuery).then((cls) => {
          if (cls) setCurrentClass(cls);
        });
      }

      if (params.get('view') === 'parent' || params.get('parent') === 'true') {
        setViewMode('parent');
      } else if (params.get('view') === 'student' || params.get('view') === 'draw') {
        setViewMode('student_draw');
      } else if (params.get('view') === 'teacher_hub') {
        setViewMode('teacher_hub');
      } else if (params.get('view') === 'teacher') {
        setViewMode('teacher');
      } else {
        setViewMode('home');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (mode: CurrentViewMode, targetClassCodeOrId?: string) => {
    setViewMode(mode);
    const code = targetClassCodeOrId || currentClass?.code || currentClass?.id;
    if (mode === 'home') {
      window.history.pushState({}, '', window.location.pathname);
    } else if (mode === 'parent') {
      const q = code ? `?view=parent&class=${code}` : '?view=parent';
      window.history.pushState({}, '', q);
    } else if (mode === 'student_draw') {
      const q = code ? `?view=student&class=${code}` : '?view=student';
      window.history.pushState({}, '', q);
    } else if (mode === 'teacher_hub') {
      window.history.pushState({}, '', '?view=teacher_hub');
    } else if (mode === 'teacher') {
      const q = code ? `?view=teacher&class=${code}` : '?view=teacher';
      window.history.pushState({}, '', q);
    }
  };

  const handleLogout = async () => {
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
    } catch (err) {
      console.warn('SignOut err:', err);
    }
    localStorage.removeItem('class_teacher_session');
    setLocalTeacherEmail(null);
    setFirebaseUser(null);
    setCurrentClass(null);
    setTeacherClasses([]);
    setIsCreateClassOpen(false);
    setViewMode('home');
    window.history.replaceState({}, '', window.location.pathname);
  };

  // Handler for creating a class
  const handleCreateClassSubmit = async (
    teacherName: string,
    academicYear: string,
    classNumber: string,
    customClassName?: string
  ) => {
    if (!currentTeacherUid || !currentTeacherEmail) return;
    const newClass = await createClassForTeacher(
      currentTeacherUid,
      currentTeacherEmail,
      teacherName,
      academicYear,
      classNumber,
      customClassName
    );
    setCurrentClass(newClass);
    setTeacherClasses((prev) => [newClass, ...prev]);
    setIsCreateClassOpen(false);
    refreshAllClasses();
    navigateTo('teacher', newClass.code || newClass.id);
  };

  // Handler for smart search & enter class
  const handleSearchAndEnterClass = async (
    codeOrName: string,
    role: 'student_draw' | 'parent'
  ): Promise<boolean> => {
    const cls = await findClassByCodeOrQuery(codeOrName);
    if (cls) {
      setCurrentClass(cls);
      navigateTo(role, cls.code || cls.id);
      return true;
    }
    return false;
  };

  // Handler when user clicks role card from Home Page
  const handleSelectRole = (role: 'teacher' | 'student_draw' | 'parent', targetClassId?: string) => {
    if (role === 'teacher') {
      if (isTeacherLoggedIn) {
        if (teacherClasses.length > 1) {
          navigateTo('teacher_hub');
        } else if (teacherClasses.length === 1) {
          setCurrentClass(teacherClasses[0]);
          navigateTo('teacher', teacherClasses[0].code || teacherClasses[0].id);
        } else {
          setIsCreateClassOpen(true);
        }
      } else {
        setIsAuthOpen(true);
      }
    } else if (role === 'student_draw') {
      navigateTo('student_draw', targetClassId);
    } else if (role === 'parent') {
      navigateTo('parent', targetClassId);
    }
  };

  // Calculate next suggested seat number
  const nextSeatNumber =
    students.length > 0 ? Math.max(...students.map((s) => s.seatNumber)) + 1 : 1;

  // Handlers for draw actions
  const handleStartPersonalDraw = async () => {
    if (!activeClassId || !personalDrawTarget || isDrawing) return;
    try {
      setIsDrawing(true);
      setDrawError('');
      const res = await executePersonalDraw(activeClassId, personalDrawTarget.id, rewards);
      setPersonalDrawTarget(null);
      setCelebrationResult({
        reward: res.drawnReward,
        rarity: res.rarity,
        targetType: 'personal',
        studentName: res.studentName,
      });
    } catch (err: any) {
      setDrawError(formatFirestoreError(err, '個人抽獎失敗'));
    } finally {
      setIsDrawing(false);
    }
  };

  const handleStartClassDraw = async () => {
    if (!activeClassId || isDrawing) return;
    try {
      setIsDrawing(true);
      setDrawError('');
      const res = await executeClassDraw(activeClassId, rewards);
      setIsClassDrawConfirmOpen(false);
      setCelebrationResult({
        reward: res.drawnReward,
        rarity: res.rarity,
        targetType: 'class',
      });
    } catch (err: any) {
      setDrawError(formatFirestoreError(err, '全班抽獎失敗'));
    } finally {
      setIsDrawing(false);
    }
  };

  // Memoized handlers for ultra-responsive student card interactions (0ms instant optimistic UI)
  const handleToggleStudentTask = useCallback(
    (taskType: 'homework' | 'correction' | 'lap', studentId?: string) => {
      if (!activeClassId || !studentId) return;
      const today = getTaipeiDateString();

      // 1. Instant Optimistic State Update for zero-latency UI reaction
      setDailyTasks((prev) => {
        const prevTask: DailyTask = prev[studentId] || {
          id: `${activeClassId}_${studentId}_${today}`,
          classId: activeClassId,
          studentId,
          date: today,
          homework: false,
          correction: false,
          lap: false,
          completeBonus: false,
        };

        const newTask: DailyTask = {
          ...prevTask,
          [taskType]: !prevTask[taskType],
        };
        newTask.completeBonus = !!(newTask.homework && newTask.correction && newTask.lap);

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

        if (delta !== 0) {
          setStudents((prevStudents) =>
            prevStudents.map((s) =>
              s.id === studentId
                ? {
                    ...s,
                    currentPoints: Math.max(0, (s.currentPoints || 0) + delta),
                    totalPoints: Math.max(0, (s.totalPoints || 0) + delta),
                  }
                : s
            )
          );
        }

        return {
          ...prev,
          [studentId]: newTask,
        };
      });

      // 2. Perform Firestore atomic transaction in background
      toggleDailyTask(activeClassId, studentId, taskType).catch((err) => {
        console.error('Error saving daily task to Firestore:', err);
      });
    },
    [activeClassId]
  );

  const handleAdjustStudentPoints = useCallback(
    (amount: 1 | -1, studentId?: string) => {
      if (!activeClassId || !studentId) return;

      // 1. Instant Optimistic UI update
      setStudents((prevStudents) =>
        prevStudents.map((s) =>
          s.id === studentId
            ? {
                ...s,
                currentPoints: Math.max(0, (s.currentPoints || 0) + amount),
                totalPoints: Math.max(0, (s.totalPoints || 0) + amount),
              }
            : s
        )
      );

      // 2. Background Firestore write
      adjustStudentPoints(activeClassId, studentId, amount).catch((err) => {
        console.error('Error adjusting student points in Firestore:', err);
      });
    },
    [activeClassId]
  );

  const handleTriggerPersonalDraw = useCallback((targetStudent: Student) => {
    setPersonalDrawTarget(targetStudent);
  }, []);

  const handleEditStudent = useCallback((s: Student) => {
    setEditingStudentTab('front');
    setEditingStudent(s);
  }, []);

  const handleOpenStudentBack = useCallback((s: Student) => {
    setEditingStudentTab('back');
    setEditingStudent(s);
  }, []);

  // Keep active editing student in sync with latest real-time students state
  const activeEditingStudent = useMemo(() => {
    if (!editingStudent) return null;
    return students.find((s) => s.id === editingStudent.id) || editingStudent;
  }, [editingStudent, students]);

  // =========================================================================
  // VIEW 1: HOME PORTAL (3 Entrances: Teacher / Student Draw / Parent)
  // =========================================================================
  if (viewMode === 'home') {
    return (
      <>
        <EntryHome
          loggedIn={isTeacherLoggedIn}
          onLogout={handleLogout}
          onEnter={(e) => {
            rememberEntry(e);
            if (isTeacherLoggedIn) { takeEntryPending(); navigateTo('teacher_hub'); }
            else handleOpenAuth('login');
          }}
        />

        <AuthModal
          isOpen={isAuthOpen}
          initialMode={authModalMode}
          onClose={() => setIsAuthOpen(false)}
          onLocalLogin={(email, teacherName) => {
            setLocalTeacherEmail(email);
            setIsAuthOpen(false);
            navigateTo('teacher_hub');
          }}
          onClassCreated={(newClass) => {
            setCurrentClass(newClass);
            setTeacherClasses((prev) => [newClass, ...prev]);
            refreshAllClasses();
            navigateTo('teacher', newClass.code || newClass.id);
          }}
        />

        {/* First time teacher login: Create class modal */}
        <CreateClassModal
          isOpen={isCreateClassOpen}
          teacherEmail={currentTeacherEmail || ''}
          defaultTeacherName={currentClass?.teacherName || ''}
          onCreateClass={handleCreateClassSubmit}
          onClose={() => setIsCreateClassOpen(false)}
          onLogout={handleLogout}
          canCancel={teacherClasses.length > 0}
        />
      </>
    );
  }

  // =========================================================================
  // VIEW 2: TEACHER CLASS HUB (Multi-Class Selection Dashboard)
  // =========================================================================
  if (viewMode === 'teacher_hub') {
    if (!isTeacherLoggedIn) {
      navigateTo('home');
      return null;
    }

    const handleDeleteClassFromHub = async (classToDelete: ClassDoc) => {
      // 1. Optimistically update local teacherClasses state so the deleted class disappears immediately and others remain
      setTeacherClasses((prev) => prev.filter((c) => c.id !== classToDelete.id));
      if (currentClass?.id === classToDelete.id) {
        const remaining = teacherClasses.filter((c) => c.id !== classToDelete.id);
        setCurrentClass(remaining[0] || null);
      }

      // 2. Perform deletion of this specific class document and its sub-collections in Firestore
      await deleteEntireClass(classToDelete.id);

      // 3. Refresh global list and teacher classes from Firestore
      await refreshAllClasses();
      if (currentTeacherUid) {
        const freshList = await getAllClassesByTeacherUid(currentTeacherUid, currentTeacherEmail);
        setTeacherClasses(freshList);
        if (currentClass?.id === classToDelete.id) {
          setCurrentClass(freshList[0] || null);
        }
      }
    };

    return (
      <>
        <TeacherClassHub
          teacherName={currentClass?.teacherName || teacherClasses[0]?.teacherName || '教師'}
          teacherEmail={currentTeacherEmail || ''}
          classes={teacherClasses}
          onSelectClass={(cls) => {
            const url = entryUrl(cls.code || cls.id);
            if (url) { window.location.href = url; return; }
            setCurrentClass(cls);
            navigateTo('teacher', cls.code || cls.id);
          }}
          onOpenCreateClass={() => setIsCreateClassOpen(true)}
          onOpenStudentDraw={(cls) => {
            setCurrentClass(cls);
            navigateTo('student_draw', cls.code || cls.id);
          }}
          onOpenParentLeaderboard={(cls) => {
            setCurrentClass(cls);
            navigateTo('parent', cls.code || cls.id);
          }}
          onDeleteClass={handleDeleteClassFromHub}
          onGoToHome={() => navigateTo('home')}
          onLogout={handleLogout}
        />

        <CreateClassModal
          isOpen={isCreateClassOpen}
          teacherEmail={currentTeacherEmail || ''}
          defaultTeacherName={currentClass?.teacherName || teacherClasses[0]?.teacherName || ''}
          onCreateClass={handleCreateClassSubmit}
          onClose={() => setIsCreateClassOpen(false)}
          onLogout={handleLogout}
          canCancel={teacherClasses.length > 0}
        />
      </>
    );
  }

  // =========================================================================
  // VIEW 3: STUDENT DRAW (Dedicated Whiteboard Touch Screen)
  // =========================================================================
  if (viewMode === 'student_draw') {
    return (
      <StudentDrawView
        students={students}
        rewards={rewards}
        currentClass={currentClass}
        className={currentClass?.className || '班級'}
        classCode={currentClass?.code || currentClass?.id}
        onExecuteDraw={(studentId) => {
          if (!activeClassId) throw new Error('未指定班級！');
          return executePersonalDraw(activeClassId, studentId, rewards);
        }}
        onExecuteClassDraw={() => {
          if (!activeClassId) throw new Error('未指定班級！');
          return executeClassDraw(activeClassId, rewards);
        }}
        onUseStudentReward={async (studentId, rewardItemId) => {
          if (!activeClassId) return;
          // Optimistically update students state so reward count drops / disappears immediately
          setStudents((prev) =>
            prev.map((s) => {
              if (s.id !== studentId) return s;
              const updatedWon = (s.wonRewards || [])
                .map((item) =>
                  item.id === rewardItemId ? { ...item, count: (item.count || 1) - 1 } : item
                )
                .filter((item) => (item.count || 0) > 0);
              return { ...s, wonRewards: updatedWon };
            })
          );
          await useStudentWonReward(activeClassId, studentId, rewardItemId);
        }}
        onUseClassReward={async (rewardItemId) => {
          if (!activeClassId) return;
          // Optimistically update currentClass wonRewards so it disappears immediately
          setCurrentClass((prev) => {
            if (!prev) return prev;
            const updatedWon = (prev.wonRewards || [])
              .map((item) =>
                item.id === rewardItemId ? { ...item, count: (item.count || 1) - 1 } : item
              )
              .filter((item) => (item.count || 0) > 0);
            return { ...prev, wonRewards: updatedWon };
          });
          await useClassWonReward(activeClassId, rewardItemId);
        }}
        onBackToHome={() => navigateTo('home')}
      />
    );
  }

  // =========================================================================
  // VIEW 4: PARENT LEADERBOARD (Public Read-Only)
  // =========================================================================
  if (viewMode === 'parent') {
    return (
      <ParentLeaderboard
        students={students}
        className={currentClass?.className || '班級'}
        classCode={currentClass?.code || currentClass?.id}
        teacherName={currentClass?.teacherName}
        onBackToTeacherView={() => navigateTo('home')}
        onChangeClass={() => navigateTo('home')}
        isStandalone={true}
      />
    );
  }

  // =========================================================================
  // VIEW 5: TEACHER ADMIN VIEW (Protected: requires teacher login)
  // =========================================================================
  if (viewMode === 'teacher' && !isTeacherLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4">
        <div className="bg-slate-800 border border-slate-700 rounded-3xl max-w-md w-full p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-indigo-950 text-indigo-400 border border-indigo-700/50 flex items-center justify-center text-2xl mx-auto shadow-inner">
            🔒
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">導師身分驗證</h2>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              教師管理端包含學生名冊、每日任務打勾、手動加減分、全班加分、週結算與獎勵星獎池等權限，請先完成登入。
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <button
              type="button"
              onClick={() => handleOpenAuth('login')}
              className="w-full py-3.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-black shadow-lg transition-transform active:scale-95 cursor-pointer flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>登入導師帳號</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenAuth('register')}
              className="w-full py-3 px-4 rounded-xl bg-slate-700/80 hover:bg-slate-750 text-indigo-300 hover:text-indigo-200 border border-slate-600/80 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>✨ 創建新教師帳號</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="w-full py-2 px-4 rounded-xl text-slate-400 hover:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              返回首頁選擇入口
            </button>
          </div>
        </div>

        <AuthModal
          isOpen={isAuthOpen}
          initialMode={authModalMode}
          onClose={() => setIsAuthOpen(false)}
          onLocalLogin={(email, teacherName) => {
            setLocalTeacherEmail(email);
            setIsAuthOpen(false);
            navigateTo('teacher_hub');
          }}
          onClassCreated={(newClass) => {
            setCurrentClass(newClass);
            setTeacherClasses((prev) => [newClass, ...prev]);
            refreshAllClasses();
            navigateTo('teacher', newClass.code || newClass.id);
          }}
        />
      </div>
    );
  }

  // If teacher logged in but hasn't created a class yet, show CreateClassModal
  if (viewMode === 'teacher' && isCreateClassOpen && teacherClasses.length === 0) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <CreateClassModal
          isOpen={true}
          teacherEmail={currentTeacherEmail || ''}
          defaultTeacherName=""
          onCreateClass={handleCreateClassSubmit}
          onClose={() => setIsCreateClassOpen(false)}
          onLogout={handleLogout}
          canCancel={false}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <Navbar
        user={firebaseUser}
        teacherName={currentClass?.teacherName || localTeacherEmail}
        currentClass={currentClass}
        teacherClasses={teacherClasses}
        onSwitchClass={(cls) => {
          setCurrentClass(cls);
          navigateTo('teacher', cls.code || cls.id);
        }}
        onOpenCreateClass={() => setIsCreateClassOpen(true)}
        onGoToTeacherHub={() => navigateTo('teacher_hub')}
        onOpenClassBonus={() => setIsClassBonusOpen(true)}
        onOpenWeeklySettlement={() => setIsWeeklySettlementOpen(true)}
        onOpenRewardPool={() => setIsRewardPoolOpen(true)}
        onOpenDrawHistory={() => setIsDrawHistoryOpen(true)}
        onOpenParentShare={() => setIsParentShareOpen(true)}
        onOpenClearData={() => setIsClearDataOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
        onGoToHome={() => navigateTo('home')}
        onGoToStudentDraw={() => navigateTo('student_draw')}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Banner with Class Info & Quick switch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-xl font-bold">
              🏫
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  代碼：{currentClass?.code || currentClass?.id}
                </span>
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {currentClass?.className || '班級管理'}
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                導師：{currentClass?.teacherName || '未設定'} · 目前共有{' '}
                <strong className="text-indigo-600 dark:text-indigo-400 font-bold">
                  {students.length}
                </strong>{' '}
                位學生
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAddStudentOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-xs transition-transform active:scale-95 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>新增學生</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('teacher_hub')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-650 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer"
              title="查看所有班級"
            >
              <span>所有班級 ({teacherClasses.length})</span>
            </button>
          </div>
        </div>

        {/* Section 1: 學生名冊與今日日常任務板塊 (含 24:00 重置與加分保留倒數機制) */}
        <section className="space-y-4">
          {/* 24:00 重置且加分保留倒數機制 Banner */}
          <DailyTaskCountdownBanner />

          {/* 標題與快捷操作按鈕 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white">
                📋 學生名冊與今日日常任務
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                {students.length} 位學生
              </span>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!activeClassId) return;
                  if (window.confirm('確定要一鍵清除今日全班所有學生的日常任務打勾（作業、訂正、跑步）嗎？\n（今日因打勾增加之點數將自動扣回）')) {
                    const res = await clearTodayDailyTasks(activeClassId);
                    alert(`已成功清除今日 ${res.affectedStudents} 位學生的打勾狀態！`);
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 border border-amber-200 dark:border-amber-800 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
                title="清除全班今日的所有作業/訂正/跑步打勾"
              >
                <Eraser className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>清除今日打勾</span>
              </button>

              <button
                type="button"
                onClick={() => setIsClearDataOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
                title="一鍵清除與資料重置中心"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                <span>一鍵清除中心</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAddStudentOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer ml-0.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>新增學生</span>
              </button>
            </div>
          </div>

          {students.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/50 space-y-3">
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                目前此班級尚無學生資料
              </p>
              <button
                type="button"
                onClick={() => setIsAddStudentOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>立即新增第一位學生</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {students.map((student) => {
                const todayTask = dailyTasks[student.id];
                return (
                  <StudentCard
                    key={student.id}
                    student={student}
                    dailyTask={todayTask}
                    onToggleTask={handleToggleStudentTask}
                    onAdjustPoints={handleAdjustStudentPoints}
                    onTriggerPersonalDraw={handleTriggerPersonalDraw}
                    onEditStudent={handleEditStudent}
                    onOpenBack={handleOpenStudentBack}
                  />
                );
              })}
            </div>
          )}
        </section>

        {/* Section 2: 分組板塊 (班級小組建立、組員調整與一鍵快速加分) */}
        <ClassGroupsSection
          groups={groups}
          students={students}
          onOpenGroupModal={(focusId) => {
            setFocusGroupId(focusId);
            setIsGroupModalOpen(true);
          }}
          onQuickCreateDefaultGroups={async () => {
            if (!activeClassId) return;
            await createDefaultGroups(activeClassId, 6);
          }}
          onGroupBonus={async (groupId, groupName) => {
            if (!activeClassId) return { success: false, studentCount: 0, studentNames: [] };
            // Optimistically update students in that group immediately
            setStudents((prevStudents) =>
              prevStudents.map((s) =>
                s.groupId === groupId
                  ? {
                      ...s,
                      currentPoints: (s.currentPoints || 0) + 1,
                      totalPoints: (s.totalPoints || 0) + 1,
                    }
                  : s
              )
            );
            return await addGroupBonus(activeClassId, groupId, groupName, 1);
          }}
        />

        {/* Section 3: 全班加分與全班抽獎板塊 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <ClassBonusSection
            students={students}
            studentsCount={students.length}
            onOpenModal={() => setIsClassBonusOpen(true)}
            onApplyBonus={async (amount, reason) => {
              if (!activeClassId) return;
              // Optimistically update all students immediately
              setStudents((prevStudents) =>
                prevStudents.map((s) => ({
                  ...s,
                  currentPoints: (s.currentPoints || 0) + amount,
                  totalPoints: (s.totalPoints || 0) + amount,
                }))
              );
              await addClassBonus(activeClassId, amount, reason);
            }}
          />
          <ClassDrawSection
            classId={activeClassId}
            students={students}
            classWonRewards={currentClass?.wonRewards}
            rewards={rewards}
            onOpenClassDraw={() => setIsClassDrawConfirmOpen(true)}
            onUseClassReward={async (rewardItemId) => {
              if (!activeClassId) return;
              setCurrentClass((prev) => {
                if (!prev) return prev;
                const updatedWon = (prev.wonRewards || [])
                  .map((item) =>
                    item.id === rewardItemId ? { ...item, count: (item.count || 1) - 1 } : item
                  )
                  .filter((item) => (item.count || 0) > 0);
                return { ...prev, wonRewards: updatedWon };
              });
              await useClassWonReward(activeClassId, rewardItemId);
            }}
            onSyncClassHistory={async () => {
              if (!activeClassId) return { syncedCount: 0 };
              const res = await syncClassPastDrawHistory(activeClassId);
              if (res.updatedRewards) {
                setCurrentClass((prev) => (prev ? { ...prev, wonRewards: res.updatedRewards } : prev));
              }
              return { syncedCount: res.syncedCount };
            }}
            onAddClassWonReward={async (rewardData) => {
              if (!activeClassId) return;
              const updatedList = await addCustomWonRewardToClass(activeClassId, rewardData);
              if (updatedList) {
                setCurrentClass((prev) => (prev ? { ...prev, wonRewards: updatedList } : prev));
              }
            }}
          />
        </div>

        {/* Section 4: 排行榜板塊 (榮譽排行榜) */}
        <section className="pt-2">
          <Leaderboard students={students} />
        </section>
      </main>

      {/* All Teacher Modals */}
      <TeacherModals
        activeClassId={activeClassId}
        currentClass={currentClass}
        teacherClasses={teacherClasses}
        currentTeacherEmail={currentTeacherEmail}
        students={students}
        groups={groups}
        subjects={subjects}
        weeklyEvaluations={weeklyEvaluations}
        rewards={rewards}
        drawHistory={drawHistory}
        isCreateClassOpen={isCreateClassOpen}
        setIsCreateClassOpen={setIsCreateClassOpen}
        isSettingsOpen={isSettingsOpen}
        setIsSettingsOpen={setIsSettingsOpen}
        isAddStudentOpen={isAddStudentOpen}
        setIsAddStudentOpen={setIsAddStudentOpen}
        editingStudent={activeEditingStudent}
        setEditingStudent={setEditingStudent}
        editingStudentTab={editingStudentTab}
        isGroupModalOpen={isGroupModalOpen}
        setIsGroupModalOpen={setIsGroupModalOpen}
        focusGroupId={focusGroupId}
        isClassBonusOpen={isClassBonusOpen}
        setIsClassBonusOpen={setIsClassBonusOpen}
        isWeeklySettlementOpen={isWeeklySettlementOpen}
        setIsWeeklySettlementOpen={setIsWeeklySettlementOpen}
        isRewardPoolOpen={isRewardPoolOpen}
        setIsRewardPoolOpen={setIsRewardPoolOpen}
        isDrawHistoryOpen={isDrawHistoryOpen}
        setIsDrawHistoryOpen={setIsDrawHistoryOpen}
        isParentShareOpen={isParentShareOpen}
        setIsParentShareOpen={setIsParentShareOpen}
        isClearDataOpen={isClearDataOpen}
        setIsClearDataOpen={setIsClearDataOpen}
        personalDrawTarget={personalDrawTarget}
        setPersonalDrawTarget={setPersonalDrawTarget}
        isClassDrawConfirmOpen={isClassDrawConfirmOpen}
        setIsClassDrawConfirmOpen={setIsClassDrawConfirmOpen}
        isDrawing={isDrawing}
        drawError={drawError}
        setDrawError={setDrawError}
        celebrationResult={celebrationResult}
        setCelebrationResult={setCelebrationResult}
        handleCreateClassSubmit={handleCreateClassSubmit}
        handleLogout={handleLogout}
        navigateTo={navigateTo}
        handleStartPersonalDraw={handleStartPersonalDraw}
        handleStartClassDraw={handleStartClassDraw}
        onUpdateClass={async (updates) => {
          if (!activeClassId) return;
          await updateClassInfo(activeClassId, updates);
        }}
        onAddStudent={async (seat, name) => {
          if (!activeClassId) return;
          await addStudent(activeClassId, seat, name);
        }}
        onUpdateStudent={async (studentId, updates) => {
          if (!activeClassId) return;
          await updateStudent(activeClassId, studentId, updates);
        }}
        onDeleteStudent={async (studentId) => {
          if (!activeClassId) return;
          await deleteStudent(activeClassId, studentId);
        }}
        onApplyBonus={async (amount, reason) => {
          if (!activeClassId) return;
          await addClassBonus(activeClassId, amount, reason);
        }}
        onAddSubject={async (name) => {
          if (!activeClassId) return;
          await addSubject(activeClassId, name);
        }}
        onDeleteSubject={async (id) => {
          if (!activeClassId) return;
          await deleteSubject(activeClassId, id);
        }}
        onSubmitSubjectEval={async (subjectId, subjectName, yearWeek, politeness, enthusiasm, attitude) => {
          if (!activeClassId) return;
          await submitSubjectWeeklyEvaluation(
            activeClassId,
            subjectId,
            subjectName,
            politeness,
            enthusiasm,
            attitude
          );
        }}
        onPayoutSalary={async () => {
          if (!activeClassId) return;
          await payoutWeeklySalary(activeClassId);
        }}
        onAddReward={async (data) => {
          if (!activeClassId) return;
          await addReward(activeClassId, data);
        }}
        onUpdateReward={async (rewardId, data) => {
          if (!activeClassId) return;
          await updateReward(activeClassId, rewardId, data);
        }}
        onDeleteReward={async (rewardId) => {
          if (!activeClassId) return;
          await deleteReward(activeClassId, rewardId);
        }}
        onResetDefaultRewards={async () => {
          if (!activeClassId) return;
          return await resetClassRewardsToDefault(activeClassId);
        }}
        onClearTodayTasks={async () => {
          if (!activeClassId) return { affectedStudents: 0 };
          return await clearTodayDailyTasks(activeClassId);
        }}
        onResetCurrentPoints={async () => {
          if (!activeClassId) return { affectedStudents: 0 };
          return await resetClassCurrentPoints(activeClassId);
        }}
        onResetAllPoints={async () => {
          if (!activeClassId) return { affectedStudents: 0 };
          return await resetClassAllPoints(activeClassId);
        }}
        onClearDrawHistory={async () => {
          if (!activeClassId) return { count: 0 };
          const res = await clearClassDrawHistory(activeClassId);
          setDrawHistory([]);
          return res;
        }}
        onClearAllStudents={async () => {
          if (!activeClassId) return { count: 0 };
          return await clearAllStudentsInClass(activeClassId);
        }}
        onAddGroup={async (name, color) => {
          if (!activeClassId) return;
          await addGroup(activeClassId, name, color);
        }}
        onUpdateGroup={async (groupId, updates) => {
          if (!activeClassId) return;
          await updateGroup(activeClassId, groupId, updates);
        }}
        onDeleteGroup={async (groupId) => {
          if (!activeClassId) return;
          await deleteGroup(activeClassId, groupId);
        }}
        onAssignStudentGroup={async (studentId, groupId, groupName) => {
          if (!activeClassId) return;
          await assignStudentGroup(activeClassId, studentId, groupId, groupName);
        }}
        onBatchAssignStudentsGroup={async (assignments) => {
          if (!activeClassId) return;
          await batchAssignStudentsGroup(activeClassId, assignments);
        }}
        onQuickCreateDefaultGroups={async (count) => {
          if (!activeClassId) return;
          await createDefaultGroups(activeClassId, count || 6);
        }}
        onClearAllGroupAssignments={async () => {
          if (!activeClassId) return;
          await clearAllGroupAssignments(activeClassId);
        }}
        onSyncAllHistory={async () => {
          if (!activeClassId) return { totalSynced: 0, studentsAffected: 0, classRewardsSynced: 0 };
          return await syncAllClassDrawHistory(activeClassId);
        }}
      />
    </div>
  );
}
