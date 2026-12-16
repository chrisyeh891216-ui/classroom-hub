import type { Group, PrizeItem, Rarity } from './types';
import evolution from './data/evolution-tree.json';


export const STAGES = evolution.stages.map((s) => s.name);
export const STAGE_THRESHOLDS = evolution.stages.map((s) => s.minXp);
export const MAX_GROWTH = STAGE_THRESHOLDS[STAGE_THRESHOLDS.length - 1];
export const ADULT_STAGE = STAGES.length - 1;
/** 每次照顧行為（消耗 1 份點心）增加的成長值 */
export const SNACK_EXP = 1;

export const CARE_ACTIONS = evolution.actions;
export const SELECTION = evolution.selection;

export const SPECIES: { id: string; name: string }[] = [
  { id: 'goldfish', name: '金魚' },
  { id: 'koi', name: '錦鯉' },
  { id: 'betta', name: '鬥魚' },
  { id: 'guppy', name: '孔雀魚' },
  { id: 'puffer', name: '河豚' },
  { id: 'ray', name: '魟魚' },
  { id: 'clown', name: '小丑魚' },
  { id: 'angelfish', name: '神仙魚' },
  { id: 'discus', name: '七彩神仙' },
  { id: 'lanternfish', name: '提燈魚' },
];

export function adultName(species: string, color: string): string {
  return evolution.adults.find((a) => a.species === species && a.color === color)?.name ?? '';
}

export const FISH_COLORS: { id: string; name: string; hex: string }[] = [
  { id: 'coral', name: '珊瑚橘', hex: '#D9A18B' },
  { id: 'sage', name: '鼠尾草綠', hex: '#A3B59A' },
  { id: 'mist', name: '霧藍', hex: '#93A9BF' },
  { id: 'rose', name: '乾燥玫瑰', hex: '#C99A9E' },
  { id: 'sand', name: '沙金', hex: '#D4BE8C' },
  { id: 'lilac', name: '灰紫', hex: '#A99BB8' },
];


export interface Role {
  id: string;
  name: string;
  bonus: number;
  tool: string;
  sprite: string;
  /** 法具戴在哪：head 戴在頭上（王冠、帽子、頭帶），hand 握在胸鰭 */
  slot: 'head' | 'hand';
  /** 戴在頭上的法具，圖案底部在 16 格中的第幾列（用來剛好貼在頭頂） */
  rest?: number;
}

export const ROLES: Role[] = [
  { id: '', name: '無', bonus: 0, tool: '', sprite: '', slot: 'hand' },
  { id: 'leader', name: '班長', bonus: 3, tool: '王冠', sprite: 'roles/leader.png', slot: 'head', rest: 14 },
  { id: 'viceLeader', name: '副班長', bonus: 3, tool: '令旗', sprite: 'roles/viceLeader.png', slot: 'hand' },
  { id: 'discipline', name: '風紀', bonus: 2, tool: '風紀旗', sprite: 'roles/discipline.png', slot: 'hand' },
  { id: 'academic', name: '學藝', bonus: 2, tool: '毛筆', sprite: 'roles/academic.png', slot: 'hand' },
  { id: 'hygiene', name: '衛生', bonus: 2, tool: '掃帚', sprite: 'roles/hygiene.png', slot: 'hand' },
  { id: 'treasurer', name: '總務', bonus: 2, tool: '算盤', sprite: 'roles/treasurer.png', slot: 'hand' },
  { id: 'sports', name: '體育', bonus: 1, tool: '運動頭帶', sprite: 'roles/sports.png', slot: 'head', rest: 16 },
  { id: 'tutor', name: '小老師', bonus: 1, tool: '書卷', sprite: 'roles/tutor.png', slot: 'hand' },
  { id: 'lunch', name: '午餐長', bonus: 1, tool: '廚師帽', sprite: 'roles/lunch.png', slot: 'head', rest: 14 },
  { id: 'duty', name: '值日生長', bonus: 1, tool: '值日板', sprite: 'roles/duty.png', slot: 'hand' },
];

export function roleOf(id: string): Role {
  return ROLES.find((r) => r.id === id) ?? ROLES[0];
}

export const RARITY_ORDER: Rarity[] = ['rare', 'superRare', 'epic', 'mythic', 'legendary'];
export const RARITY_RATE: Record<Rarity, number> = {
  rare: 50,
  superRare: 28,
  epic: 15,
  mythic: 5,
  legendary: 2,
};
/**
 * 個人抽獎能抽到的稀有度跟著魚的成長走：魚卵只有稀有，魚苗多了超稀有……大魚全部都抽得到。
 * 鎖住的稀有度機率為 0，其他依原本比例放大，加起來仍是 100%。
 */
export function rarityRates(stage: number): Record<Rarity, number> {
  const open = RARITY_ORDER.slice(0, Math.min(RARITY_ORDER.length, stage + 1));
  const total = open.reduce((sum, r) => sum + RARITY_RATE[r], 0);
  return Object.fromEntries(RARITY_ORDER.map((r) => [r, open.includes(r) ? (RARITY_RATE[r] / total) * 100 : 0])) as Record<Rarity, number>;
}

export const RARITY_LABEL: Record<Rarity, string> = {
  rare: '稀有',
  superRare: '超稀有',
  epic: '史詩',
  mythic: '神話',
  legendary: '傳奇',
};
export const RARITY_COLOR: Record<Rarity, string> = {
  rare: '#8FA39A',
  superRare: '#7F9BB3',
  epic: '#9C86AE',
  mythic: '#C29A6B',
  legendary: '#B5735F',
};

export const PERSONAL_DRAW_COST = 10;
export const CLASS_DRAW_COST = 20;
export const BACKPACK_SIZE = 25;
export const WEEKLY_SALARY = 3;
/** 實體卡可選的有效時間（分鐘） */
export const CARD_DURATIONS: { minutes: number; label: string }[] = [
  { minutes: 60, label: '1 小時' },
  { minutes: 1440, label: '1 天' },
  { minutes: 4320, label: '3 天' },
  { minutes: 10080, label: '1 週' },
];

/** 依卡名推估有效時間：含「週」＝1 週，其餘＝1 天 */
export function defaultCardMinutes(name: string): number {
  return /週/.test(name) ? 10080 : 1440;
}

export function cardMinutes(item: { name: string; duration?: number }): number {
  return item.duration ?? defaultCardMinutes(item.name);
}

export function durationLabel(minutes: number): string {
  return CARD_DURATIONS.find((d) => d.minutes === minutes)?.label ?? (minutes >= 1440 ? `${Math.round(minutes / 1440)} 天` : `${minutes} 分鐘`);
}

/** 個人星獎池（每次 10 分）：你的清單 38 項＋稀有點心 3 項＋規格要求的傳奇虛寶 2 項 */
export const DEFAULT_PERSONAL_POOL: PrizeItem[] = [
  { id: 'p1', name: '個人 +1', rarity: 'rare', kind: 'points', amount: 1 },
  { id: 'p2', name: '個人 +2', rarity: 'rare', kind: 'points', amount: 2 },
  { id: 'p3', name: '個人 +3', rarity: 'rare', kind: 'points', amount: 3 },
  { id: 'p4', name: '個人 +4', rarity: 'rare', kind: 'points', amount: 4 },
  { id: 'p5', name: '個人 +5', rarity: 'rare', kind: 'points', amount: 5 },
  { id: 'p-snack1', name: '點心 1 份', rarity: 'rare', kind: 'snack', amount: 1 },
  { id: 'p-snack2', name: '點心 2 份', rarity: 'rare', kind: 'snack', amount: 2 },
  { id: 'p-snack3', name: '點心 3 份', rarity: 'rare', kind: 'snack', amount: 3 },
  { id: 'p6', name: '個人 +6', rarity: 'superRare', kind: 'points', amount: 6 },
  { id: 'p7', name: '個人 +7', rarity: 'superRare', kind: 'points', amount: 7 },
  { id: 'p8', name: '個人 +8', rarity: 'superRare', kind: 'points', amount: 8 },
  { id: 'p9', name: '個人 +9', rarity: 'superRare', kind: 'points', amount: 9 },
  { id: 'p10', name: '進階選擇座位一次', rarity: 'superRare', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p11', name: '優先選擇工作地點一次', rarity: 'superRare', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p12', name: '午餐點歌一次', rarity: 'superRare', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p13', name: '老師忙跑腿一次', rarity: 'superRare', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p14', name: '優先排隊／領取物品一次', rarity: 'superRare', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p15', name: '個人 +10', rarity: 'epic', kind: 'points', amount: 10 },
  { id: 'p16', name: '個人 +11', rarity: 'epic', kind: 'points', amount: 11 },
  { id: 'p17', name: '個人 +12', rarity: 'epic', kind: 'points', amount: 12 },
  { id: 'p18', name: '個人 +13', rarity: 'epic', kind: 'points', amount: 13 },
  { id: 'p19', name: '自由選擇一天', rarity: 'epic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p20', name: '影片提名權一次', rarity: 'epic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p21', name: '老師挑戰一次', rarity: 'epic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p22', name: '老師使用特殊語言上課 3 分鐘', rarity: 'epic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p23', name: '老師代做一次簡單的非學習性班級工作', rarity: 'epic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p24', name: '個人 +14', rarity: 'mythic', kind: 'points', amount: 14 },
  { id: 'p25', name: '個人 +15', rarity: 'mythic', kind: 'points', amount: 15 },
  { id: 'p26', name: '個人 +16', rarity: 'mythic', kind: 'points', amount: 16 },
  { id: 'p27', name: '個人 +17', rarity: 'mythic', kind: 'points', amount: 17 },
  { id: 'p28', name: '老師幫忙抄聯絡簿一次', rarity: 'mythic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p29', name: '自由選擇座位一週', rarity: 'mythic', kind: 'card', amount: 1, duration: 10080 },
  { id: 'p30', name: '跟老師進行一次小遊戲 PK', rarity: 'mythic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p31', name: '老師服務券一次', rarity: 'mythic', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p32', name: '個人 +18', rarity: 'legendary', kind: 'points', amount: 18 },
  { id: 'p33', name: '個人 +19', rarity: 'legendary', kind: 'points', amount: 19 },
  { id: 'p34', name: '個人 +20', rarity: 'legendary', kind: 'points', amount: 20 },
  { id: 'p35', name: '個人 +18＋全班每人 +1', rarity: 'legendary', kind: 'combo', amount: 18, classAmount: 1 },
  { id: 'p36', name: '個人 +19＋全班每人 +2', rarity: 'legendary', kind: 'combo', amount: 19, classAmount: 2 },
  { id: 'p37', name: '個人 +20＋全班每人 +3', rarity: 'legendary', kind: 'combo', amount: 20, classAmount: 3 },
  { id: 'p38', name: '老師懇求券一次', rarity: 'legendary', kind: 'card', amount: 1, duration: 1440 },
  { id: 'p39', name: '勇者盔甲', rarity: 'legendary', kind: 'armor', amount: 1 },
  { id: 'p40', name: '聖光寶劍', rarity: 'legendary', kind: 'sword', amount: 1 },
];

/** 班級星獎池（全班每人 20 分） */
export const DEFAULT_CLASS_POOL: PrizeItem[] = [
  { id: 'c1', name: '全班每人 +20', rarity: 'rare', kind: 'classPoints', amount: 20 },
  { id: 'c2', name: '全班每人 +22', rarity: 'rare', kind: 'classPoints', amount: 22 },
  { id: 'c3', name: '全班每人 +25', rarity: 'rare', kind: 'classPoints', amount: 25 },
  { id: 'c4', name: '10 分鐘班級小遊戲', rarity: 'rare', kind: 'ticket', amount: 1 },
  { id: 'c5', name: '班級特殊音樂時間', rarity: 'rare', kind: 'ticket', amount: 1 },
  { id: 'c6', name: '電影選擇權一週', rarity: 'superRare', kind: 'ticket', amount: 1 },
  { id: 'c7', name: '班級 DJ 日', rarity: 'superRare', kind: 'ticket', amount: 1 },
  { id: 'c8', name: '自由座位的一天', rarity: 'superRare', kind: 'ticket', amount: 1 },
  { id: 'c9', name: '長時間遊戲時間一次', rarity: 'superRare', kind: 'ticket', amount: 1 },
  { id: 'c10', name: '全班票選一次班級活動', rarity: 'superRare', kind: 'ticket', amount: 1 },
  { id: 'c11', name: '午餐座位自由選擇一次', rarity: 'superRare', kind: 'ticket', amount: 1 },
  { id: 'c12', name: '中午安靜玩桌遊', rarity: 'epic', kind: 'ticket', amount: 1 },
  { id: 'c13', name: '班級電影時間', rarity: 'epic', kind: 'ticket', amount: 1 },
  { id: 'c14', name: '老師接受全班挑戰一次', rarity: 'epic', kind: 'ticket', amount: 1 },
  { id: 'c15', name: '特殊主題日', rarity: 'epic', kind: 'ticket', amount: 1 },
  { id: 'c16', name: '戶外／野餐午餐', rarity: 'epic', kind: 'ticket', amount: 1 },
  { id: 'c17', name: '班級創作／遊戲活動時間', rarity: 'epic', kind: 'ticket', amount: 1 },
  { id: 'c18', name: '一堂課桌遊課', rarity: 'mythic', kind: 'ticket', amount: 1 },
  { id: 'c19', name: '一堂課活動課', rarity: 'mythic', kind: 'ticket', amount: 1 },
  { id: 'c20', name: '學生決定日', rarity: 'mythic', kind: 'ticket', amount: 1 },
  { id: 'c21', name: '神秘活動課', rarity: 'mythic', kind: 'ticket', amount: 1 },
  { id: 'c22', name: '完整班級影片活動', rarity: 'mythic', kind: 'ticket', amount: 1 },
  { id: 'c23', name: '一堂自由課', rarity: 'legendary', kind: 'ticket', amount: 1 },
  { id: 'c24', name: '一節特殊戶外活動', rarity: 'legendary', kind: 'ticket', amount: 1 },
  { id: 'c25', name: '全班期望券', rarity: 'legendary', kind: 'ticket', amount: 1 },
  { id: 'c26', name: '傳奇班級日', rarity: 'legendary', kind: 'ticket', amount: 1 },
  { id: 'c27', name: '神秘傳奇活動', rarity: 'legendary', kind: 'ticket', amount: 1 },
  { id: 'c28', name: '班級同樂會', rarity: 'legendary', kind: 'ticket', amount: 1 },
  { id: 'c29', name: '老師請全班喝飲料一次', rarity: 'legendary', kind: 'ticket', amount: 1 },
];

export const DEFAULT_SUBJECTS = ['英語', '自然', '社團', '音樂', '美勞', '體育', '資訊', '本土語'];

export const QUIZ_SUBJECTS = ['國語', '數學', '英語', '自然', '社會'];
export const GRADES = [1, 2, 3, 4, 5, 6];
export const MIN_QUIZ_QUESTIONS = 5;
/** 自主練習 5 題全對的點心獎勵：本年級以上給 QUIZ_REWARD，比班級年級低的給 QUIZ_REWARD_LOWER（避免一直刷低年級題） */
export const QUIZ_REWARD = 2;
export const QUIZ_REWARD_LOWER = 1;
export function quizReward(questionGrade: number, classGrade: number): number {
  return questionGrade < classGrade ? QUIZ_REWARD_LOWER : QUIZ_REWARD;
}
export const CHECK_LABEL = { homework: '作業', correction: '訂正', exercise: '運動' } as const;

/** 預設分組：依座號兩人一組 */
export function defaultGroups(seats: number[]): Group[] {
  const sorted = [...seats].sort((a, b) => a - b);
  return Array.from({ length: Math.ceil(sorted.length / 2) }, (_, g) => ({
    name: `第 ${g + 1} 組`,
    seats: sorted.slice(g * 2, g * 2 + 2),
  }));
}
