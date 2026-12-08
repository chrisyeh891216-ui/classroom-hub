import { doc, increment, runTransaction } from 'firebase/firestore';
import { db } from '../firebase/config';
import { cardMinutes, CLASS_DRAW_COST, PERSONAL_DRAW_COST, RARITY_ORDER, RARITY_RATE, rarityRates } from '../constants';
import type { ActiveCard, BackpackItem, ClassInfo, ClassTicket, PrizeItem, Rarity, Student } from '../types';
import { classRef, studentRef, txCol, uid } from './refs';

function rollRarity(rates: Record<Rarity, number>, rand: () => number = Math.random): Rarity {
  let r = rand() * 100;
  for (const rarity of RARITY_ORDER) {
    r -= rates[rarity];
    if (r < 0) return rarity;
  }
  return 'rare';
}

/** 先抽稀有度，再於該稀有度內均等抽獎；若該層無獎品則往下層遞補 */
function drawFromPool(pool: PrizeItem[], rates: Record<Rarity, number> = RARITY_RATE): PrizeItem {
  if (pool.length === 0) throw new Error('獎池是空的');
  const rarity = rollRarity(rates);
  const start = RARITY_ORDER.indexOf(rarity);
  for (let i = start; i >= 0; i--) {
    const tier = pool.filter((p) => p.rarity === RARITY_ORDER[i]);
    if (tier.length) return tier[Math.floor(Math.random() * tier.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

const needsSlot = (p: PrizeItem) => p.kind === 'armor' || p.kind === 'sword' || p.kind === 'card';

export async function personalDraw(classId: string, seat: number): Promise<PrizeItem> {
  return runTransaction(db, async (tx) => {
    const cRef = classRef(classId);
    const info = (await tx.get(cRef)).data() as ClassInfo;
    const sRef = studentRef(classId, seat);
    const s = (await tx.get(sRef)).data() as Student;
    if (s.currentPoints < PERSONAL_DRAW_COST) throw new Error(`積分不足 ${PERSONAL_DRAW_COST} 分`);
    const emptyIdx = s.backpack.findIndex((b) => b === null);
    if (emptyIdx < 0) throw new Error('背包已滿，請先使用或核銷卡片');
    const prize = drawFromPool(info.personalPool, rarityRates(s.fishStage));
    const patch: Record<string, unknown> = { currentPoints: increment(-PERSONAL_DRAW_COST) };
    if (prize.kind === 'snack') patch.snacks = increment(prize.amount);
    const everyone = prize.kind === 'classPoints' ? prize.amount : prize.kind === 'combo' ? prize.classAmount ?? 0 : 0;
    const self = (prize.kind === 'points' || prize.kind === 'combo' ? prize.amount : 0) + everyone;
    if (self) patch.currentPoints = increment(self - PERSONAL_DRAW_COST);
    if (needsSlot(prize)) {
      const item: BackpackItem = {
        uid: uid(),
        name: prize.name,
        kind: prize.kind as BackpackItem['kind'],
        rarity: prize.rarity,
        at: Date.now(),
        ...(prize.kind === 'card' ? { duration: cardMinutes(prize) } : {}),
      };
      const bp = [...s.backpack];
      bp[emptyIdx] = item;
      patch.backpack = bp;
      if (prize.kind === 'armor') patch.equippedArmor = true;
      if (prize.kind === 'sword') patch.equippedSword = true;
    }
    tx.update(sRef, patch);
    if (everyone) {
      info.seats.filter((x) => x !== seat).forEach((x) =>
        tx.update(studentRef(classId, x), { currentPoints: increment(everyone) }),
      );
    }
    tx.set(doc(txCol(classId)), {
      at: Date.now(),
      seat,
      type: 'draw',
      note: `個人獎池抽中【${prize.name}】`,
      points: -PERSONAL_DRAW_COST,
      snacks: prize.kind === 'snack' ? prize.amount : 0,
      health: 0,
      operator: `seat-${seat}`,
    });
    return prize;
  });
}

/** 班級活動券（只在大白板由老師抽）：全班每位同學皆 ≥ 20 分才可抽，每人扣 20 分 */
export async function classDraw(classId: string): Promise<PrizeItem> {
  return runTransaction(db, async (tx) => {
    const cRef = classRef(classId);
    const info = (await tx.get(cRef)).data() as ClassInfo;
    const snaps = await Promise.all(info.seats.map((x) => tx.get(studentRef(classId, x))));
    const short = snaps.filter((sn) => !sn.exists() || (sn.data() as Student).currentPoints < CLASS_DRAW_COST);
    if (short.length > 0) throw new Error(`還有 ${short.length} 位同學未滿 ${CLASS_DRAW_COST} 分`);
    const prize = drawFromPool(info.classPool);
    const bonus = prize.kind === 'classPoints' ? prize.amount : 0;
    info.seats.forEach((x) => tx.update(studentRef(classId, x), { currentPoints: increment(bonus - CLASS_DRAW_COST) }));
    if (!bonus) {
      const ticket: ClassTicket = { uid: uid(), name: prize.name, rarity: prize.rarity, at: Date.now(), redeemed: false };
      tx.update(cRef, { classPrizes: [...info.classPrizes, ticket] });
    }
    tx.set(doc(txCol(classId)), {
      at: Date.now(),
      seat: 0,
      type: 'classDraw',
      note: `班級活動獎池抽中【${prize.name}】（全班各扣 ${CLASS_DRAW_COST} 分）`,
      points: -CLASS_DRAW_COST,
      snacks: 0,
      health: 0,
      operator: 'teacher',
    });
    return prize;
  });
}

/** 核銷學生背包中的實體使用卡；檢核員不得核銷自己的卡。核銷後依卡片的有效時間在大白板倒數 */
export async function redeemCard(classId: string, ownerSeat: number, cardUid: string, operator: string): Promise<void> {
  if (operator === `checker-${ownerSeat}`) throw new Error('檢核員不可核銷自己的卡片');
  await runTransaction(db, async (tx) => {
    const cRef = classRef(classId);
    const info = (await tx.get(cRef)).data() as ClassInfo;
    const sRef = studentRef(classId, ownerSeat);
    const s = (await tx.get(sRef)).data() as Student;
    const idx = s.backpack.findIndex((b) => b?.uid === cardUid);
    if (idx < 0) throw new Error('找不到這張卡片');
    const card = s.backpack[idx] as BackpackItem;
    if (card.kind !== 'card') throw new Error('只能核銷實體使用卡');
    const bp = [...s.backpack];
    bp[idx] = null;
    tx.update(sRef, { backpack: bp });
    const now = Date.now();
    const active: ActiveCard = { uid: card.uid, seat: ownerSeat, name: card.name, endsAt: now + cardMinutes(card) * 60000 };
    tx.update(cRef, { activeCards: [...info.activeCards.filter((a) => a.endsAt > now), active] });
    tx.set(doc(txCol(classId)), {
      at: Date.now(),
      seat: ownerSeat,
      type: 'redeem',
      note: `核銷使用卡【${card.name}】`,
      points: 0,
      snacks: 0,
      health: 0,
      operator,
    });
  });
}

export async function redeemTicket(classId: string, ticketUid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const info = (await tx.get(classRef(classId))).data() as ClassInfo;
    const prizes = info.classPrizes.map((t) => (t.uid === ticketUid ? { ...t, redeemed: true } : t));
    tx.update(classRef(classId), { classPrizes: prizes });
    const t = info.classPrizes.find((x) => x.uid === ticketUid);
    tx.set(doc(txCol(classId)), {
      at: Date.now(),
      seat: 0,
      type: 'redeem',
      note: `核銷班級大獎券【${t?.name ?? ''}】`,
      points: 0,
      snacks: 0,
      health: 0,
      operator: 'teacher',
    });
  });
}

/** 教師手動發放使用卡到學生背包 */
export async function grantCard(classId: string, seat: number, name: string, rarity: BackpackItem['rarity'], duration: number): Promise<void> {
  await runTransaction(db, async (tx) => {
    const sRef = studentRef(classId, seat);
    const s = (await tx.get(sRef)).data() as Student;
    const idx = s.backpack.findIndex((b) => b === null);
    if (idx < 0) throw new Error('背包已滿');
    const bp = [...s.backpack];
    bp[idx] = { uid: uid(), name, kind: 'card', rarity, at: Date.now(), duration };
    tx.update(sRef, { backpack: bp });
    tx.set(doc(txCol(classId)), {
      at: Date.now(), seat, type: 'grant', note: `老師發放【${name}】`, points: 0, snacks: 0, health: 0, operator: 'teacher',
    });
  });
}

/** 調整使用中卡片的剩餘時間（大白板長按 ＋／－），時間到或扣到 0 就移除 */
export async function adjustActiveCard(classId: string, uid: string, deltaMs: number): Promise<void> {
  await runTransaction(db, async (tx) => {
    const info = (await tx.get(classRef(classId))).data() as ClassInfo;
    const now = Date.now();
    const list = info.activeCards
      .map((a) => (a.uid === uid ? { ...a, endsAt: Math.max(now, a.endsAt) + deltaMs } : a))
      .filter((a) => a.endsAt > now);
    tx.update(classRef(classId), { activeCards: list });
  });
}
