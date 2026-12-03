import React, { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signInAnonymously,
} from 'firebase/auth';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Key,
  Sparkles,
  Eye,
  EyeOff,
  School,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  UserPlus,
  LogIn,
  Layers,
} from 'lucide-react';
import { auth } from '../firebase/config';
import { registerTeacherProfile, createClassForTeacher } from '../services/dataService';
import { ClassDoc } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  onLocalLogin?: (email: string, teacherName?: string) => void;
  onClassCreated?: (cls: ClassDoc) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onLocalLogin,
  onClassCreated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  
  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [teacherName, setTeacherName] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Initial class setup during registration
  const [createInitialClass, setCreateInitialClass] = useState(true);
  const [academicYear, setAcademicYear] = useState('114');
  const [classNumber, setClassNumber] = useState('602');

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Reset mode when opened
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
      setSuccessMsg('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const previewClassCode = `${academicYear.trim()}${classNumber.trim()}`;
  const previewClassName = `${academicYear.trim()}學年度 ${classNumber.trim()}班`;

  const handleLocalTeacherSession = async (
    email: string,
    displayName: string,
    withInitialClass = true
  ) => {
    const finalEmail = email.trim() || 'teacher@school.edu.tw';
    const finalName = displayName.trim() || '導師';
    const localUid = `local_${finalEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;

    localStorage.setItem(
      'class_teacher_session',
      JSON.stringify({ email: finalEmail, name: finalName, uid: localUid })
    );

    if (withInitialClass && academicYear.trim() && classNumber.trim()) {
      try {
        const newClass = await createClassForTeacher(
          localUid,
          finalEmail,
          finalName,
          academicYear.trim(),
          classNumber.trim()
        );
        if (onClassCreated) {
          onClassCreated(newClass);
        }
      } catch (classErr) {
        console.warn('Local initial class setup:', classErr);
      }
    }

    if (onLocalLogin) {
      onLocalLogin(finalEmail, finalName);
    }
    onClose();
  };

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setError('請輸入電子信箱與密碼');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      onClose();
    } catch (err: any) {
      console.warn('Login notice:', err?.code || err?.message);
      if (
        err.code === 'auth/operation-not-allowed' ||
        err.code === 'auth/admin-restricted-operation' ||
        err.code === 'auth/configuration-not-found'
      ) {
        handleLocalTeacherSession(loginEmail, '導師', false);
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        setError('帳號或密碼錯誤，請確認後再試');
      } else if (err.code === 'auth/user-not-found') {
        setError('找不到此教師帳號，歡迎點擊上方「創建教師帳號」註冊！');
      } else if (err.code === 'auth/invalid-email') {
        setError('無效的電子信箱格式');
      } else {
        handleLocalTeacherSession(loginEmail, '導師', false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Register
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = teacherName.trim();
    const cleanEmail = registerEmail.trim();

    if (!cleanName) {
      setError('請填寫教師姓名或暱稱（例如：葉展辰 老師）');
      return;
    }
    if (!cleanEmail) {
      setError('請填寫電子信箱');
      return;
    }
    if (!registerPassword) {
      setError('請設定密碼');
      return;
    }
    if (registerPassword.length < 6) {
      setError('密碼長度請至少 6 個字元');
      return;
    }
    if (registerPassword !== confirmPassword) {
      setError('兩次輸入的密碼不相符，請重新確認');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');

      let userCredential;
      try {
        userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, registerPassword);
        if (userCredential.user) {
          try {
            await updateProfile(userCredential.user, { displayName: cleanName });
          } catch (profileErr) {
            console.warn('Update profile note:', profileErr);
          }
        }
      } catch (authErr: any) {
        console.warn('Firebase Auth create user note:', authErr?.code || authErr?.message);
        if (authErr.code === 'auth/email-already-in-use') {
          setError('此電子信箱已註冊過帳號，請直接切換至「導師登入」！');
          setIsSubmitting(false);
          return;
        } else if (authErr.code === 'auth/invalid-email') {
          setError('無效的電子信箱格式');
          setIsSubmitting(false);
          return;
        } else if (authErr.code === 'auth/weak-password') {
          setError('密碼強度不足，請使用至少 6 個字元');
          setIsSubmitting(false);
          return;
        }
        // Fallback to local registration if auth provider disabled
      }

      const uid = userCredential?.user?.uid || `local_${cleanEmail.replace(/[^a-zA-Z0-9]/g, '_')}`;

      // Register profile in Firestore and optionally create initial class
      const initialClassConfig = createInitialClass && academicYear.trim() && classNumber.trim()
        ? {
            academicYear: academicYear.trim(),
            classNumber: classNumber.trim(),
            className: previewClassName,
          }
        : undefined;

      const { initialClassDoc } = await registerTeacherProfile(
        uid,
        cleanEmail,
        cleanName,
        initialClassConfig
      );

      // Save local teacher session as well
      localStorage.setItem(
        'class_teacher_session',
        JSON.stringify({ email: cleanEmail, name: cleanName, uid })
      );

      if (initialClassDoc && onClassCreated) {
        onClassCreated(initialClassDoc);
      }

      if (onLocalLogin) {
        onLocalLogin(cleanEmail, cleanName);
      }

      setSuccessMsg('帳號創建成功！正在為您準備班級...');
      setTimeout(() => {
        onClose();
      }, 500);
    } catch (err: any) {
      console.error('Teacher registration error:', err);
      setError(err?.message || '創建帳號時發生錯誤，請稍後再試');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Quick anonymous login for demonstration
  const handleQuickDemoLogin = async () => {
    try {
      setIsSubmitting(true);
      setError('');
      await signInAnonymously(auth);
      onClose();
    } catch (err: any) {
      console.warn('Anonymous auth fallback:', err);
      handleLocalTeacherSession('teacher@school.edu.tw', '示範導師', false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-50/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
        {/* Header with Tabs */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
              {mode === 'register' ? <UserPlus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white leading-tight">
                {mode === 'register' ? '創建教師帳號' : '導師登入'}
              </h2>
              <p className="text-[11px] text-stone-500">
                {mode === 'register' ? '免費註冊並開通專屬班級系統' : '管理學生名冊、任務與獎勵池'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-stone-500 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-stone-300 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-900/80 rounded-xl mt-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'login'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-stone-900'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>導師登入</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              mode === 'register'
                ? 'bg-indigo-600 text-stone-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-stone-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>✨ 創建新帳號</span>
          </button>
        </div>

        {/* Feedback Messages */}
        {error && (
          <div className="mt-4 p-3 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs rounded-xl border border-rose-200 dark:border-rose-800/60 flex items-start gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1">{error}</div>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-xs rounded-xl border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <div className="font-bold">{successMsg}</div>
          </div>
        )}

        {/* MODE: REGISTER */}
        {mode === 'register' ? (
          <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                教師姓名 / 稱謂 <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder="例如：葉展辰 老師、王老師"
                  required
                  className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                教師電子信箱 <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={registerEmail}
                  onChange={(e) => setRegisterEmail(e.target.value)}
                  placeholder="teacher@school.edu.tw"
                  required
                  className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  設定密碼 (至少6碼) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={registerPassword}
                    onChange={(e) => setRegisterPassword(e.target.value)}
                    placeholder="請設定密碼"
                    required
                    minLength={6}
                    className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-stone-500 hover:text-slate-600 dark:hover:text-slate-300"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  確認密碼 <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="再次輸入密碼"
                    required
                    minLength={6}
                    className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Optional Initial Class Creation Box */}
            <div className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/40 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createInitialClass}
                    onChange={(e) => setCreateInitialClass(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded-md border-slate-300 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1">
                    <School className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>同時自動建立第一個班級</span>
                  </span>
                </label>
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/60 px-2 py-0.5 rounded-full">
                  推薦
                </span>
              </div>

              {createInitialClass && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      學年度
                    </span>
                    <input
                      type="text"
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      placeholder="114"
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                      班級編號
                    </span>
                    <input
                      type="text"
                      value={classNumber}
                      onChange={(e) => setClassNumber(e.target.value)}
                      placeholder="602"
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono font-bold"
                    />
                  </div>
                  <div className="col-span-2 text-[11px] text-indigo-700 dark:text-indigo-300 flex items-center justify-between px-1">
                    <span>
                      班級代碼預覽：<strong className="font-mono text-indigo-900 dark:text-indigo-200 font-extrabold">#{previewClassCode}</strong>
                    </span>
                    <span className="truncate">{previewClassName}</span>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 text-sm font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <span>正在建立教師帳號...</span>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>立即創建教師帳號</span>
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold"
              >
                已經有教師帳號？點此切換至登入
              </button>
            </div>
          </form>
        ) : (
          /* MODE: LOGIN */
          <form onSubmit={handleLoginSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                教師電子信箱
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="teacher@school.edu.tw"
                  required
                  className="w-full pl-9 pr-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                密碼
              </label>
              <div className="relative">
                <Key className="w-4 h-4 text-stone-500 absolute left-3 top-2.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="請輸入密碼"
                  required
                  className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-stone-500 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-bold text-stone-800 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-xs transition-colors mt-2 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isSubmitting ? (
                <span>登入中...</span>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>登入教師系統</span>
                </>
              )}
            </button>

            {/* Switch to Register link */}
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-bold flex items-center justify-center gap-1 mx-auto"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>還沒有帳號？立即免費創建教師帳號</span>
              </button>
            </div>

            {/* Quick 1-click teacher login */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700 space-y-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleQuickDemoLogin}
                className="w-full py-2 px-3 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700/80 hover:bg-slate-200 dark:hover:bg-stone-300 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>⚡ 快速免密碼進入體驗 (示範模式)</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
