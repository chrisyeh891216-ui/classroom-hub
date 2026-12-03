export type StarType = 'personal' | 'class';

export type Rarity = 'rare' | 'super_rare' | 'epic' | 'mythic' | 'legendary';

export interface RarityConfig {
  key: Rarity;
  label: string;
  enLabel: string;
  emoji: string;
  rate: number; // percentage, e.g. 50 for 50%
  colorClass: string;
  badgeBg: string;
  badgeText: string;
  borderColor: string;
}

export const RARITIES: RarityConfig[] = [
  {
    key: 'rare',
    label: '稀有',
    enLabel: 'RARE',
    emoji: '🟢',
    rate: 50,
    colorClass: 'text-emerald-600 dark:text-emerald-400',
    badgeBg: 'bg-emerald-100 dark:bg-emerald-950/60',
    badgeText: 'text-emerald-800 dark:text-emerald-200',
    borderColor: 'border-emerald-500',
  },
  {
    key: 'super_rare',
    label: '超稀有',
    enLabel: 'SUPER RARE',
    emoji: '🔵',
    rate: 28,
    colorClass: 'text-blue-600 dark:text-blue-400',
    badgeBg: 'bg-blue-100 dark:bg-blue-950/60',
    badgeText: 'text-blue-800 dark:text-blue-200',
    borderColor: 'border-blue-500',
  },
  {
    key: 'epic',
    label: '史詩',
    enLabel: 'EPIC',
    emoji: '🟣',
    rate: 15,
    colorClass: 'text-purple-600 dark:text-purple-400',
    badgeBg: 'bg-purple-100 dark:bg-purple-950/60',
    badgeText: 'text-purple-800 dark:text-purple-200',
    borderColor: 'border-purple-500',
  },
  {
    key: 'mythic',
    label: '神話',
    enLabel: 'MYTHIC',
    emoji: '🔴',
    rate: 5,
    colorClass: 'text-rose-600 dark:text-rose-400',
    badgeBg: 'bg-rose-100 dark:bg-rose-950/60',
    badgeText: 'text-rose-800 dark:text-rose-200',
    borderColor: 'border-rose-500',
  },
  {
    key: 'legendary',
    label: '傳奇',
    enLabel: 'LEGENDARY',
    emoji: '🟡',
    rate: 2,
    colorClass: 'text-amber-600 dark:text-amber-400',
    badgeBg: 'bg-amber-100 dark:bg-amber-950/60',
    badgeText: 'text-amber-800 dark:text-amber-200',
    borderColor: 'border-amber-500',
  },
];

export const getRarityConfig = (rKey?: Rarity): RarityConfig => {
  return RARITIES.find((r) => r.key === rKey) || RARITIES[0];
};

export type RewardEffectType = 'text' | 'personal_points' | 'class_points' | 'both_points';

export interface UserDoc {
  uid: string;
  displayName: string;
  email: string;
  classId: string;
  createdAt: number;
}

export interface ClassDoc {
  id: string; // classId
  code?: string; // e.g. "114602", "115503"
  academicYear?: string; // e.g. "114"
  classNumber?: string; // e.g. "602"
  className: string; // e.g. "114學年度 602班"
  teacherName: string; // e.g. "葉展辰"
  teacherUid: string;
  publicToken: string;
  wonRewards?: StudentWonReward[]; // 全班保留之班級星獎品庫清單 (支援班級使用)
  boardState?: BoardState;
  feedEvent?: { at: number; seats: number[] }; // 老師最近一次餵魚，白板播放搶食動畫
  checkers?: Partial<Record<DailyTaskKey, string[]>>; // 每日任務檢核員（學生 id） // 白板即時顯示狀態（老師手機控制）
  createdAt: number;
  updatedAt?: number;
}

export interface Reward {
  id: string;
  classId?: string;
  starType: StarType;
  rarity: Rarity;
  name: string;
  description?: string;
  effectType: RewardEffectType;
  personalPointsValue?: number;
  classPointsValue?: number;
  createdAt?: number;
}

export interface StudentGroup {
  id: string;
  classId: string;
  name: string;
  color?: string;
  order?: number;
  createdAt?: number;
}

export interface StudentWonReward {
  id: string; // unique item id
  rewardId?: string;
  name: string;
  rarity?: Rarity;
  starType?: StarType;
  description?: string;
  effectType?: RewardEffectType;
  personalPointsValue?: number;
  classPointsValue?: number;
  count: number; // 數量，可增減
  obtainedAt: number; // 獲得時間戳記
  updatedAt?: number;
}

export interface Student {
  id: string;
  classId?: string;
  seatNumber: number;
  name: string;
  role?: string;
  groupId?: string;
  groupName?: string;
  currentPoints: number;
  totalPoints: number;
  wonRewards?: StudentWonReward[]; // 抽中/保留的獎品背包清單 (可增減數量)
  fish?: FishState; // 魚的養成狀態
  pin?: string; // 學生平板登入用四位數密碼（第一次登入時自己設定，老師清空即可重設）
  createdAt: number;
}

export interface DailyTask {
  id: string; // ${studentId}_${date}
  classId?: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  homework: boolean;
  correction: boolean;
  lap: boolean;
  completeBonus: boolean;
  checkedBy?: Partial<Record<DailyTaskKey, string>>; // 每一項是誰勾的（老師或檢核員姓名）
  updatedAt?: number;
}

export interface DrawHistoryItem {
  id: string;
  classId?: string;
  timestamp: number;
  targetType: StarType;
  studentId?: string;
  studentNameSnapshot?: string;
  starType: StarType;
  rarity: Rarity;
  rewardId: string;
  rewardNameSnapshot: string;
  rewardDescriptionSnapshot?: string;
  pointsCost: number;
  rewardEffectText?: string;
}

export type PointSource =
  | 'daily_homework'
  | 'daily_correction'
  | 'daily_lap'
  | 'daily_complete_bonus'
  | 'manual_plus'
  | 'manual_minus'
  | 'salary'
  | 'subject_weekly'
  | 'class_bonus'
  | 'group_bonus'
  | 'competition'
  | 'personal_draw_cost'
  | 'class_draw_cost'
  | 'reward_personal_points'
  | 'reward_class_points';

export interface PointTransaction {
  id: string;
  classId?: string;
  studentId: string;
  timestamp: number;
  source: PointSource;
  currentDelta: number;
  totalDelta: number;
  relatedDrawId?: string;
  note?: string;
}

export interface SubjectItem {
  id: string;
  classId?: string;
  name: string;
  createdAt?: number;
}

export interface SubjectWeeklyEvaluation {
  id: string; // ${classId}_${subjectId}_${yearWeek} or ${subjectId}_${yearWeek}
  classId?: string;
  subjectId: string;
  subjectName: string;
  yearWeek: string; // YYYY-Www
  politeness: boolean;
  enthusiasm: boolean;
  attitude: boolean;
  passed: boolean;
  awardedAt?: number;
}

export interface SalaryPayout {
  id: string; // ${classId}_${yearWeek}
  classId?: string;
  yearWeek: string; // YYYY-Www
  paidAt: number;
  studentCount: number;
}

/** 白板即時顯示狀態：老師手機按座號，白板同步顯示 */
export type BoardListKey = 'corrections' | 'missings';
/** 白板上的一個項目（例如「數習 P.12」）與要處理的座號 */
export interface BoardItem {
  title: string;
  seats: number[];
}
export interface BoardState {
  corrections: BoardItem[]; // 要訂正的項目
  missings: BoardItem[]; // 缺交的項目
  announcement: string; // 公告文字
  updatedAt: number;
}
export const EMPTY_BOARD_STATE: BoardState = { corrections: [], missings: [], announcement: '', updatedAt: 0 };
/** 名單裡所有不重複的座號 */
export const boardSeats = (items: BoardItem[]) => [...new Set(items.flatMap((i) => i.seats))];

/** 魚的養成：主食來自每日三項任務，點心來自做題全對，只能讓魚長大；不會死，最小為 1 */
export interface FishState {
  size: number; // 1 ~ FISH_MAX_SIZE
  fedDate?: string; // 最近吃到主食（每日三項任務全完成）的日期 YYYY-MM-DD
  settledDate?: string; // 已結算到哪一天（之前沒吃主食的上課日會縮小）
  grewAt?: number; // 最近一次長大的時間，白板用來顯示發光
  color?: number; // 學生自選的魚色（FISH_COLORS 索引）
  snacks?: number; // 點心數量（做題全對取得）
}
export const FISH_MAX_SIZE = 10;
export const DEFAULT_FISH: FishState = { size: 1 };

export type DailyTaskKey = 'homework' | 'correction' | 'lap';
export const DAILY_TASKS: { key: DailyTaskKey; label: string }[] = [
  { key: 'homework', label: '作業' },
  { key: 'correction', label: '訂正' },
  { key: 'lap', label: '運動' },
];

/** 五科 */
export const SUBJECTS = ['國語', '數學', '英語', '自然', '社會'] as const;
export type Subject = (typeof SUBJECTS)[number];

/** 題目：選擇題，綁在老師帳號上，跨班共用 */
export interface Question {
  id: string;
  teacherUid: string;
  subject: Subject;
  grade: number; // 1~6
  unit: string;
  concept: string; // 觀念標籤，用於診斷
  text: string;
  options: string[];
  answer: number; // 正確選項索引
  createdAt: number;
}

/** 一次 5 題的作答紀錄 */
export interface Attempt {
  id?: string;
  classId: string;
  studentId: string;
  subject: Subject;
  grade: number;
  date: string;
  items: { questionId: string; concept: string; chosen: number; correct: boolean }[];
  perfect: boolean;
  rewarded: boolean;
  createdAt: number;
}

export const QUIZ_SIZE = 5;
export const DAILY_QUIZ_REWARD_LIMIT = 3; // 每天最多拿幾次點心
