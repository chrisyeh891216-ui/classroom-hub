export type Rarity = 'rare' | 'superRare' | 'epic' | 'mythic' | 'legendary';

export type PrizeKind = 'armor' | 'sword' | 'snack' | 'points' | 'classPoints' | 'combo' | 'card' | 'ticket';

export interface PrizeItem {
  id: string;
  name: string;
  rarity: Rarity;
  kind: PrizeKind;
  amount: number;
  /** combo：個人 amount 之外，全班每人同步 classAmount */
  classAmount?: number;
  /** card：核銷後在大白板倒數的分鐘數 */
  duration?: number;
}

export interface BackpackItem {
  uid: string;
  name: string;
  /** tool：擔任幹部時自動放入背包的幹部法具 */
  kind: 'armor' | 'sword' | 'card' | 'tool';
  rarity: Rarity;
  at: number;
  /** card：核銷後在大白板倒數的分鐘數 */
  duration?: number;
}

export type BackpackSlot = BackpackItem | null;

export interface Student {
  seat: number;
  /** 姓名只存在老師私有的名冊，教師端讀取時才合併進來；學生端沒有 */
  name?: string;
  currentPoints: number;
  snacks: number;
  growth: number;
  dailyHealth: number;
  fishStage: number;
  fishSpecies: string;
  fishColor: string;
  careCounts: Record<string, number>;
  roleId: string;
  equippedArmor: boolean;
  equippedSword: boolean;
  equippedTool: boolean;
  backpack: BackpackSlot[];
  quizCount: number;
  honorPoints: number;
}

export interface ClassTicket {
  uid: string;
  name: string;
  rarity: Rarity;
  at: number;
  redeemed: boolean;
}

/** 已核銷、正在使用中的實體卡，顯示在大白板狀態列並倒數 */
export interface ActiveCard {
  uid: string;
  seat: number;
  name: string;
  endsAt: number;
}

export interface Group {
  name: string;
  seats: number[];
}

export interface FeedEvent {
  type: 'feed';
  id: string;
  /** 搶到這顆點心的座號；沒有符合資格的魚時為 null */
  seat: number | null;
  /** 點心落下的水平位置（魚缸寬度的比例 0~1，從魚缸中間附近撒下） */
  x: number;
}

export interface CatchEvent {
  type: 'catch';
  id: string;
  seat: number;
  rate: number;
  escaped: boolean;
}

export type LiveEvent = FeedEvent | CatchEvent;

/** 學生登入前看得到的選魚大廳（classes/{classId}/public/lobby）：只有座號與魚的外觀，沒有姓名 */
interface LobbyFish {
  stage: number;
  color: string;
  species: string;
}
export interface ClassLobby {
  fish: Record<string, LobbyFish>;
}

/** 老師私有的名冊與 PIN（classes/{classId}/private/roster），只有班級擁有者能讀寫 */
export interface PrivateRoster {
  names: Record<string, string>;
  pins: Record<string, string>;
}

/** 學生在平板通過座號＋PIN 後的登入紀錄（sessions/{匿名帳號 uid}），由資料庫規則比對 PIN */
export interface StudentSession {
  classId: string;
  seat: string;
  pin: string;
}

/** 導師班：完整班級經營；科任班：只留上課會用到的（課堂表現、加分、抽獎、捕魚抽問、題庫） */
export type ClassMode = 'homeroom' | 'subject';

export interface ClassInfo {
  name: string;
  ownerUid: string;
  mode: ClassMode;
  announcement: string;
  lastResetDate: string;
  lastSalaryWeek: string;
  /** 有職務的學生每週自動入帳的俸祿 */
  weeklySalary?: number;
  personalPool: PrizeItem[];
  classPool: PrizeItem[];
  /** 這個班有哪些座號（由老師匯入的名冊決定） */
  seats: number[];
  checkers: number[];
  groups: Group[];
  subjects: string[];
  /** 刪班進行中：設定後學生與舊網址立即失效 */
  deleting?: boolean;
  classPrizes: ClassTicket[];
  corrections: CorrectionItem[];
  activeCards: ActiveCard[];
  grade: number;
  liveEvent: LiveEvent | null;
  /** 大白板版面：老師自己排的模組位置與大小；沒有就用預設版面 */
  board?: BoardLayout;
  /** 大白板上的聯絡簿 */
  contactBook?: ContactBook;
}

/** 大白板右側模組的一格：x、y、w、h 以格線為單位（4 欄寬） */
export interface BoardItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BoardLayout {
  /** 有顯示的模組；不在清單裡的就是老師收起來的 */
  items: BoardItem[];
  /** 存版面時已經有的模組；之後新推出的模組（不在這裡）自動加到最下面 */
  known: string[];
  /** 右側模組區佔畫面寬度的百分比 */
  side: number;
}

export interface ContactBook {
  text: string;
  /** 最後儲存的日期（YYYY-MM-DD） */
  date: string;
  /** 大白板上的字級（px） */
  fontSize: number;
}

export type CheckField = 'homework' | 'correction' | 'exercise';

/** 每日打勾：值為打勾者標籤（「老師」或「8號」），未打勾則無此鍵 */
export type DailyCheck = Record<CheckField, Record<string, string>>;

export interface CorrectionItem {
  id: string;
  title: string;
  at: number;
  pending: number[];
}

export interface Transaction {
  id: string;
  at: number;
  seat: number;
  type: string;
  note: string;
  points: number;
  snacks: number;
  health: number;
  operator: string;
}

export interface Question {
  id: string;
  subject: string;
  grade: number;
  text: string;
  options: string[];
  answer: number;
  /** 內建題庫的題目（隨網站發布，不能刪） */
  builtin?: boolean;
  /** 內建題：108 課綱學習內容代碼、單元、難度（1 基礎、2 學力檢測、3 挑戰） */
  code?: string;
  unit?: string;
  level?: 1 | 2 | 3;
}

/** 學生一次練習的作答紀錄（每題選了哪個、對不對），供日後算題目難度與鑑別度 */
export interface QuizAttempt {
  seat: number;
  subject: string;
  grade: number;
  at: number;
  items: { id: string; chosen: number; correct: boolean }[];
}
