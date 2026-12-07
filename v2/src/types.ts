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
  name: string;
  pin: string;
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
  drawnBy: number;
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
  order: number[];
  winners: number[];
}

export interface CatchEvent {
  type: 'catch';
  id: string;
  seat: number;
  rate: number;
  escaped: boolean;
}

export type LiveEvent = FeedEvent | CatchEvent;

export interface RosterEntry {
  seat: number;
  name: string;
}

export interface ClassInfo {
  name: string;
  ownerUid: string;
  announcement: string;
  lastResetDate: string;
  lastSalaryWeek: string;
  personalPool: PrizeItem[];
  classPool: PrizeItem[];
  checkers: number[];
  groups: Group[];
  subjects: string[];
  roster: RosterEntry[];
  classPrizes: ClassTicket[];
  corrections: CorrectionItem[];
  activeCards: ActiveCard[];
  grade: number;
  liveEvent: LiveEvent | null;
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
}
