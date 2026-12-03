import { Reward } from '../types';

export const DEFAULT_REWARDS: Omit<Reward, 'id'>[] = [
  // ==========================================
  // 👤 個人星 (Personal Star)
  // ==========================================

  // 🟢 稀有 Rare (50%)
  { starType: 'personal', rarity: 'rare', name: '個人 +1', effectType: 'personal_points', personalPointsValue: 1 },
  { starType: 'personal', rarity: 'rare', name: '個人 +2', effectType: 'personal_points', personalPointsValue: 2 },
  { starType: 'personal', rarity: 'rare', name: '個人 +3', effectType: 'personal_points', personalPointsValue: 3 },
  { starType: 'personal', rarity: 'rare', name: '個人 +4', effectType: 'personal_points', personalPointsValue: 4 },
  { starType: 'personal', rarity: 'rare', name: '個人 +5', effectType: 'personal_points', personalPointsValue: 5 },

  // 🔵 超稀有 Super Rare (28%)
  { starType: 'personal', rarity: 'super_rare', name: '個人 +6', effectType: 'personal_points', personalPointsValue: 6 },
  { starType: 'personal', rarity: 'super_rare', name: '個人 +7', effectType: 'personal_points', personalPointsValue: 7 },
  { starType: 'personal', rarity: 'super_rare', name: '個人 +8', effectType: 'personal_points', personalPointsValue: 8 },
  { starType: 'personal', rarity: 'super_rare', name: '個人 +9', effectType: 'personal_points', personalPointsValue: 9 },
  { starType: 'personal', rarity: 'super_rare', name: '優先選擇座位一次', effectType: 'text' },
  { starType: 'personal', rarity: 'super_rare', name: '優先選擇掃地工作一次', effectType: 'text' },
  { starType: 'personal', rarity: 'super_rare', name: '午餐點歌一次', effectType: 'text' },
  { starType: 'personal', rarity: 'super_rare', name: '老師幫忙跑腿一次', effectType: 'text' },
  { starType: 'personal', rarity: 'super_rare', name: '優先排隊／領取物品一次', effectType: 'text' },

  // 🟣 史詩 Epic (15%)
  { starType: 'personal', rarity: 'epic', name: '個人 +10', effectType: 'personal_points', personalPointsValue: 10 },
  { starType: 'personal', rarity: 'epic', name: '個人 +11', effectType: 'personal_points', personalPointsValue: 11 },
  { starType: 'personal', rarity: 'epic', name: '個人 +12', effectType: 'personal_points', personalPointsValue: 12 },
  { starType: 'personal', rarity: 'epic', name: '個人 +13', effectType: 'personal_points', personalPointsValue: 13 },
  { starType: 'personal', rarity: 'epic', name: '自由選座一天', effectType: 'text' },
  { starType: 'personal', rarity: 'epic', name: '影片提名權一次', effectType: 'text' },
  { starType: 'personal', rarity: 'epic', name: '老師挑戰一次', effectType: 'text' },
  { starType: 'personal', rarity: 'epic', name: '老師使用特殊語氣上課3分鐘', effectType: 'text' },
  { starType: 'personal', rarity: 'epic', name: '老師代做一次簡單、非學習性的班級工作', effectType: 'text' },

  // 🔴 神話 Mythic (5%)
  { starType: 'personal', rarity: 'mythic', name: '個人 +14', effectType: 'personal_points', personalPointsValue: 14 },
  { starType: 'personal', rarity: 'mythic', name: '個人 +15', effectType: 'personal_points', personalPointsValue: 15 },
  { starType: 'personal', rarity: 'mythic', name: '個人 +16', effectType: 'personal_points', personalPointsValue: 16 },
  { starType: 'personal', rarity: 'mythic', name: '個人 +17', effectType: 'personal_points', personalPointsValue: 17 },
  { starType: 'personal', rarity: 'mythic', name: '老師幫忙抄聯絡簿一次', effectType: 'text' },
  { starType: 'personal', rarity: 'mythic', name: '自由選座一週', effectType: 'text' },
  { starType: 'personal', rarity: 'mythic', name: '跟老師進行一次小遊戲PK', effectType: 'text' },
  { starType: 'personal', rarity: 'mythic', name: '老師服務券一次', effectType: 'text' },

  // 🟡 傳奇 Legendary (2%)
  { starType: 'personal', rarity: 'legendary', name: '個人 +18', effectType: 'personal_points', personalPointsValue: 18 },
  { starType: 'personal', rarity: 'legendary', name: '個人 +19', effectType: 'personal_points', personalPointsValue: 19 },
  { starType: 'personal', rarity: 'legendary', name: '個人 +20', effectType: 'personal_points', personalPointsValue: 20 },
  {
    starType: 'personal',
    rarity: 'legendary',
    name: '個人 +18 ＋ 全班每人 +1',
    effectType: 'both_points',
    personalPointsValue: 18,
    classPointsValue: 1,
    description: '個人獲得 18 分，全班每位同學同步獲得 1 分',
  },
  {
    starType: 'personal',
    rarity: 'legendary',
    name: '個人 +19 ＋ 全班每人 +2',
    effectType: 'both_points',
    personalPointsValue: 19,
    classPointsValue: 2,
    description: '個人獲得 19 分，全班每位同學同步獲得 2 分',
  },
  {
    starType: 'personal',
    rarity: 'legendary',
    name: '個人 +20 ＋ 全班每人 +3',
    effectType: 'both_points',
    personalPointsValue: 20,
    classPointsValue: 3,
    description: '個人獲得 20 分，全班每位同學同步獲得 3 分',
  },
  {
    starType: 'personal',
    rarity: 'legendary',
    name: '老師願望券一次',
    effectType: 'text',
    description: '學生可向老師提出一項合理願望，教師擁有最終決定權',
  },

  // ==========================================
  // 👥 班級星 (Class Star)
  // ==========================================

  // 🟢 稀有 Rare (50%) - 保底／基礎貨幣 (純積分必須 >= 20 回本)
  { starType: 'class', rarity: 'rare', name: '全班每人 +20', effectType: 'class_points', classPointsValue: 20 },
  { starType: 'class', rarity: 'rare', name: '全班每人 +22', effectType: 'class_points', classPointsValue: 22 },
  { starType: 'class', rarity: 'rare', name: '全班每人 +25', effectType: 'class_points', classPointsValue: 25 },
  { starType: 'class', rarity: 'rare', name: '10分鐘班級小遊戲', effectType: 'text' },
  { starType: 'class', rarity: 'rare', name: '班級特殊音樂時間', effectType: 'text' },

  // 🔵 超稀有 Super Rare (28%) - 全班選擇權／班級特權
  { starType: 'class', rarity: 'super_rare', name: '中午影片選擇權一週', effectType: 'text' },
  { starType: 'class', rarity: 'super_rare', name: '班級DJ日', effectType: 'text' },
  { starType: 'class', rarity: 'super_rare', name: '自由座位一天', effectType: 'text' },
  { starType: 'class', rarity: 'super_rare', name: '中午遊戲時間一次', effectType: 'text' },
  { starType: 'class', rarity: 'super_rare', name: '全班票選一次班級活動', effectType: 'text' },
  { starType: 'class', rarity: 'super_rare', name: '午餐座位自由選擇一次', effectType: 'text' },

  // 🟣 史詩 Epic (15%) - 和平常明顯不同
  { starType: 'class', rarity: 'epic', name: '中午安靜玩桌遊', effectType: 'text' },
  { starType: 'class', rarity: 'epic', name: '班級影片時間', effectType: 'text' },
  { starType: 'class', rarity: 'epic', name: '老師接受全班挑戰一次', effectType: 'text' },
  { starType: 'class', rarity: 'epic', name: '特殊主題日', effectType: 'text' },
  { starType: 'class', rarity: 'epic', name: '戶外／野餐午餐', effectType: 'text' },
  { starType: 'class', rarity: 'epic', name: '班級創作／遊戲活動時間', effectType: 'text' },

  // 🔴 神話 Mythic (5%) - 完整一次大型班級活動
  { starType: 'class', rarity: 'mythic', name: '一節班級桌遊課', effectType: 'text' },
  { starType: 'class', rarity: 'mythic', name: '一節班級活動課', effectType: 'text' },
  { starType: 'class', rarity: 'mythic', name: '學生決定日', effectType: 'text' },
  { starType: 'class', rarity: 'mythic', name: '神秘活動課', effectType: 'text' },
  { starType: 'class', rarity: 'mythic', name: '完整班級影片活動', effectType: 'text' },

  // 🟡 傳奇 Legendary (2%) - 重大共同體驗 (不得為純積分)
  { starType: 'class', rarity: 'legendary', name: '一節戶外課', effectType: 'text' },
  { starType: 'class', rarity: 'legendary', name: '一節特殊戶外活動', effectType: 'text' },
  { starType: 'class', rarity: 'legendary', name: '全班願望券', effectType: 'text' },
  { starType: 'class', rarity: 'legendary', name: '傳奇班級日', effectType: 'text' },
  { starType: 'class', rarity: 'legendary', name: '神秘傳奇活動', effectType: 'text' },
  { starType: 'class', rarity: 'legendary', name: '班級同樂會', effectType: 'text' },
  { starType: 'class', rarity: 'legendary', name: '老師請全班喝飲料一次', effectType: 'text' },
];

export const DEFAULT_SUBJECTS = [
  '英語',
  '自然',
  '社會',
  '音樂',
  '美勞',
  '體育',
  '資訊',
  '本土語',
];
