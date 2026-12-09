import { useEffect, useRef, useState } from 'react';
import PixelFish from '../../components/PixelFish';
import Sprite from '../../components/Sprite';
import { shownTool } from '../../services/fishEngine';
import { spawn, step, type Bounds, type Swimmer } from '../../services/swimEngine';
import type { CheckField, DailyCheck, FeedEvent, Student } from '../../types';

interface Props {
  students: Student[];
  /** 科任班：小燈顯示今天的課堂表現次數（最多 3 格），不是作業／訂正／運動 */
  subject: boolean;
  check: DailyCheck;
  highlight: number[];
  /** 最新一次丟點心；載入後出現的新事件才會播放 */
  feed: FeedEvent | null;
  onPick: (s: Student) => void;
}

const BUBBLES = [8, 22, 37, 51, 66, 80, 93];

/** 依座號產生固定的偽隨機數，讓每條魚的路線穩定但彼此錯開 */
function rand(seat: number, salt: number): number {
  const x = Math.sin(seat * 97.13 + salt * 13.7) * 10000;
  return x - Math.floor(x);
}

/** 落在魚缸裡的點心：x、y 是點心中心在魚缸內的像素位置 */
interface Drop {
  id: string;
  seat: number | null;
  x: number;
  y: number;
  born: number;
}

/** 吃到點心時浮起的「+1 點心」 */
interface Bite {
  id: string;
  seat: number;
  x: number;
  y: number;
}

const SINK_SPEED = 45;
const FISH_W = 90;
const FISH_H = 50;
const SNACK = 48;
/** 搶到的魚超過這麼久還沒咬到（例如系統關閉動態），就直接算吃到 */
const EAT_DEADLINE = 9000;
/** 點心先往下飄一下，大家看清楚了，搶到的魚才衝過去 */
const NOTICE_DELAY = 1200;

const FIELDS: CheckField[] = ['homework', 'correction', 'exercise'];

/** 今日三格健康（作業／訂正／運動）：三格全滿是綠色，沒滿的已完成格是橘色，未完成是灰色 */
function HealthCells({ s, check, subject }: { s: Student; check: DailyCheck; subject: boolean }) {
  const done = subject ? Math.min(FIELDS.length, s.dailyHealth) : FIELDS.filter((f) => check[f][s.seat]).length;
  const on = done === FIELDS.length ? '#3E8B6B' : '#D98A3D';
  return (
    <div className="flex gap-[3px] mt-0.5">
      {FIELDS.map((f, k) => (
        <span key={f} className="w-3 h-1.5 rounded-[1px]" style={{ background: k < done ? on : '#9AA0A6' }} />
      ))}
    </div>
  );
}

function Tag({ s }: { s: Student }) {
  return <div className="text-xs font-bold text-ink bg-ivory/80 rounded px-1.5 whitespace-nowrap">{s.seat} 號</div>;
}

/** 班級魚缸主舞台：魚卵沉在沙地上；孵化後的魚自由漫游、可互相重疊，搶食時衝向飼料 */
export default function FishTank({ students, check, subject, highlight, feed, onPick }: Props) {
  const eggs = students.filter((s) => s.fishStage === 0);
  const fish = students.filter((s) => s.fishStage > 0);
  const boxRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<number, { body: HTMLElement; face: HTMLElement }>());
  const state = useRef(new Map<number, Swimmer>());
  const drops = useRef(new Map<string, Drop>());
  const dropNodes = useRef(new Map<string, HTMLElement>());
  const [dropIds, setDropIds] = useState<string[]>([]);
  const [bites, setBites] = useState<Bite[]>([]);
  const [nobody, setNobody] = useState(false);
  const seenFeed = useRef<string | null | undefined>(undefined);

  // 新的丟點心事件：在魚缸頂端放一顆點心（剛打開大白板時的舊事件不播）
  useEffect(() => {
    if (seenFeed.current === undefined) {
      seenFeed.current = feed?.id ?? null;
      return;
    }
    if (!feed || feed.id === seenFeed.current) return;
    seenFeed.current = feed.id;
    // 還沒更新的舊版手機丟來的點心格式不同，直接略過（舊版手機重新整理後就會換新版）
    if (typeof feed.x !== 'number') return;
    const width = boxRef.current?.clientWidth ?? 800;
    drops.current.set(feed.id, { id: feed.id, seat: feed.seat, x: feed.x * width, y: -SNACK, born: performance.now() });
    setDropIds((ids) => [...ids, feed.id]);
    if (feed.seat !== null) return;
    setNobody(true);
    const t = window.setTimeout(() => setNobody(false), 4000);
    return () => window.clearTimeout(t);
  }, [feed]);

  const removeDrop = (id: string) => {
    drops.current.delete(id);
    setDropIds((ids) => ids.filter((x) => x !== id));
  };

  const eat = (d: Drop) => {
    removeDrop(d.id);
    if (d.seat === null) return;
    const bite = { id: d.id, seat: d.seat, x: d.x, y: Math.max(48, d.y) };
    setBites((b) => [...b, bite]);
    window.setTimeout(() => setBites((b) => b.filter((x) => x.id !== bite.id)), 1600);
    const node = nodes.current.get(d.seat);
    const mouth = node?.body.querySelector<HTMLElement>('[data-chomp]');
    if (mouth) {
      mouth.classList.remove('chomp');
      void mouth.offsetWidth;
      mouth.classList.add('chomp');
    }
    // 搶到的魚冒金光一下，跟被捕魚網抓到時一樣
    if (node) {
      node.body.classList.remove('gold-glow');
      void node.body.offsetWidth;
      node.body.classList.add('gold-glow');
      window.setTimeout(() => node.body.classList.remove('gold-glow'), 1800);
    }
  };
  const stageKey = fish.map((s) => `${s.seat}:${s.fishStage}`).join(',');

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const stages = new Map(fish.map((s) => [s.seat, s.fishStage]));
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const box = boxRef.current;
      if (box) {
        const b: Bounds = { width: box.clientWidth, top: box.clientHeight * 0.06, bottom: box.clientHeight - 150 };
        const floor = box.clientHeight - 40;
        // 點心慢慢下沉：有魚搶的點心停在魚游得到的深度，沒魚搶的沉到沙地後消失
        drops.current.forEach((d) => {
          const stop = d.seat === null ? floor : b.bottom + FISH_H / 2;
          d.y = Math.min(stop, d.y + SINK_SPEED * dt);
          const node = dropNodes.current.get(d.id);
          if (node) node.style.transform = `translate(${d.x - SNACK / 2}px, ${d.y - SNACK / 2}px)`;
          if (d.seat === null && now - d.born > EAT_DEADLINE) removeDrop(d.id);
          else if (d.seat !== null && (now - d.born > EAT_DEADLINE || !stages.has(d.seat))) eat(d);
        });
        const seen = [...drops.current.values()].filter((d) => d.seat !== null && now - d.born > NOTICE_DELAY);
        stages.forEach((stage, seat) => {
          const prev = state.current.get(seat) ?? spawn(seat, stage, b);
          // 看到點心，所有魚都衝過去搶：搶到的魚游最快、碰到就吃掉；
          // 其他魚衝到點心旁邊撲空，點心被吃掉後再散開
          const mine = seen.find((d) => d.seat === seat);
          const rival = mine ? undefined : seen[0];
          let target: { x: number; y: number } | undefined;
          if (mine) target = { x: mine.x - FISH_W / 2, y: mine.y - FISH_H / 2 };
          else if (rival) {
            const cx = prev.x + FISH_W / 2;
            const cy = prev.y + FISH_H / 2;
            const dist = Math.max(1, Math.hypot(rival.x - cx, rival.y - cy));
            const gap = Math.min(dist, 50 + (seat % 3) * 14);
            target = { x: rival.x - ((rival.x - cx) / dist) * gap - FISH_W / 2, y: rival.y - ((rival.y - cy) / dist) * gap - FISH_H / 2 };
          }
          const next = step(prev, dt, b, target, mine ? 3.2 : 2.2);
          if (mine && Math.hypot(next.x + FISH_W / 2 - mine.x, next.y + FISH_H / 2 - mine.y) < 28) eat(mine);
          state.current.set(seat, next);
          const n = nodes.current.get(seat);
          if (n) {
            n.body.style.transform = `translate(${next.x}px, ${next.y}px)`;
            n.face.style.transform = `scaleX(${next.face})`;
          }
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // 只在魚的組成或階段改變時重建迴圈
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageKey]);

  const bind = (seat: number) => (el: HTMLButtonElement | null) => {
    const face = el?.querySelector<HTMLElement>('[data-face]');
    if (el && face) nodes.current.set(seat, { body: el, face });
    else nodes.current.delete(seat);
  };

  return (
    <div ref={boxRef} className="relative rounded-2xl overflow-hidden border border-line h-full min-h-[440px]"
      style={{ background: 'linear-gradient(180deg,#C7D8D4 0%,#A9C4C2 45%,#8FAFAC 100%)' }}>
      {BUBBLES.map((x, i) => (
        <span key={x} className="bubble absolute bottom-0" style={{ left: `${x}%`, animationDelay: `${i * 1.3}s` }}>
          <Sprite src="stage/bubble.png" w={8} h={8} scale={2} />
        </span>
      ))}
      {[3, 18, 47, 71, 90].map((x, i) => (
        <span key={x} className="absolute bottom-6" style={{ left: `${x}%` }}>
          <Sprite src={i % 2 ? 'stage/rock.png' : 'stage/seaweed.png'} w={i % 2 ? 24 : 16} h={i % 2 ? 12 : 32} scale={3} />
        </span>
      ))}
      <div className="absolute bottom-0 inset-x-0 h-8" style={{ background: 'repeating-linear-gradient(90deg,#D8CBB0 0 12px,#CDBE9F 12px 24px)' }} />

      {fish.map((s) => (
        <button key={s.seat} ref={bind(s.seat)} onClick={() => onPick(s)}
          className="absolute left-0 top-0 flex flex-col items-center will-change-transform"
          style={{ zIndex: highlight.includes(s.seat) ? 15 : 5 + s.fishStage }}>
          <div data-face className={highlight.includes(s.seat) ? 'gold-glow-hold' : ''}>
            <div className="bob" style={{ animationDelay: `-${rand(s.seat, 7) * 3}s` }}>
              <div data-chomp>
                <PixelFish species={s.fishSpecies} color={s.fishColor} stage={s.fishStage}
                  armor={s.equippedArmor} sword={s.equippedSword} roleId={shownTool(s)} />
              </div>
            </div>
          </div>
          <Tag s={s} />
          <HealthCells s={s} check={check} subject={subject} />
        </button>
      ))}

      {eggs.map((s, i) => (
        <button key={s.seat} onClick={() => onPick(s)}
          className={`absolute flex flex-col items-center ${highlight.includes(s.seat) ? 'z-20 gold-glow-hold' : 'z-10'}`}
          style={{ bottom: i % 2 ? 4 : 18, left: `${1 + (i * 94) / Math.max(1, eggs.length)}%` }}>
          <div className="egg-rock" style={{ animationDelay: `-${rand(s.seat, 8) * 4}s` }}>
            <PixelFish species="" color={s.fishColor} stage={0}
              armor={s.equippedArmor} sword={s.equippedSword} roleId={shownTool(s)} />
          </div>
          <Tag s={s} />
          <HealthCells s={s} check={check} subject={subject} />
        </button>
      ))}

      {dropIds.map((id) => (
        <span key={id} ref={(el) => { if (el) dropNodes.current.set(id, el); else dropNodes.current.delete(id); }}
          className="absolute left-0 top-0 z-[14] pointer-events-none will-change-transform" style={{ transform: 'translateY(-40px)' }}>
          <span className="snack-sway block drop-shadow-[0_2px_3px_rgba(62,58,53,0.35)]"><Sprite src="items/snack.png" scale={3} alt="點心" /></span>
          {/* 撒下來時旁邊飄落的米粒 */}
          {[-22, -10, 6, 18, 30, 40].map((dx, i) => (
            <span key={i} className="rice absolute block w-1.5 h-1.5 bg-ivory border border-[#3E3A35]/60"
              style={{ left: SNACK / 2 + dx - 3, top: 8, animationDelay: `${i * 90}ms`, ['--fall' as string]: `${50 + (i % 3) * 22}px` }} />
          ))}
        </span>
      ))}

      {nobody && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[16] bg-ivory/95 border border-line rounded-full px-4 py-1.5 text-sm text-ink/80 shadow pointer-events-none">
          沒有魚來搶（魚卵不會吃，孵化成魚苗後才會搶食）
        </div>
      )}

      {bites.map((b) => (
        <div key={b.id} className="absolute z-[16] pointer-events-none" style={{ left: b.x, top: b.y }}>
          {[[-26, -18], [24, -22], [-18, 16], [20, 14], [0, -30]].map(([dx, dy], i) => (
            <span key={i} className="crumb absolute block w-2 h-2 bg-[#E9DFC9] border border-[#3E3A35]"
              style={{ ['--dx' as string]: `${dx}px`, ['--dy' as string]: `${dy}px` }} />
          ))}
          <div className="bite-pop">
          <div className="-translate-x-1/2 -translate-y-full flex items-center gap-1 bg-ivory/95 border border-line rounded-full px-2.5 py-0.5 text-sm font-bold text-earth whitespace-nowrap shadow">
            <Sprite src="items/snack.png" scale={1} />{b.seat} 號 +1 點心
          </div>
          </div>
        </div>
      ))}
    </div>
  );
}
