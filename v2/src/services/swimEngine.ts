/** 魚缸游動引擎：每條魚自己漫游、碰壁轉彎；搶食時朝飼料衝過去（參考 Reynolds steering 的 wander / seek） */

export interface Swimmer {
  x: number;
  y: number;
  angle: number;
  turn: number;
  speed: number;
  face: 1 | -1;
}

export interface Bounds {
  width: number;
  top: number;
  bottom: number;
}

/** 體型越大游得越穩越慢，小魚比較靈活 */
export function baseSpeed(stage: number): number {
  return [0, 70, 60, 50, 42][stage] ?? 45;
}

export function spawn(seed: number, stage: number, b: Bounds): Swimmer {
  const r = (k: number) => {
    const v = Math.sin(seed * 97.13 + k * 13.7) * 10000;
    return v - Math.floor(v);
  };
  return {
    x: 20 + r(1) * (b.width - 120),
    y: b.top + r(2) * (b.bottom - b.top),
    angle: r(3) > 0.5 ? 0 : Math.PI,
    turn: 0,
    speed: baseSpeed(stage) * (0.8 + r(4) * 0.4),
    face: 1,
  };
}

const MAX_TILT = 0.55;
const MARGIN = 60;

function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** 往目標角度轉，每秒最多轉 rate 弧度 */
function steerTo(angle: number, target: number, rate: number, dt: number): number {
  const diff = wrapAngle(target - angle);
  return angle + Math.max(-rate * dt, Math.min(rate * dt, diff));
}

/** 前進一格；target 有值時衝向飼料，沒有時隨機漫游並避開缸壁 */
export function step(f: Swimmer, dt: number, b: Bounds, target?: { x: number; y: number }): Swimmer {
  let { angle, turn } = f;
  let speed = f.speed;

  if (target) {
    angle = steerTo(angle, Math.atan2(target.y - f.y, target.x - f.x), 4, dt);
    speed = f.speed * 2.4;
  } else {
    turn = Math.max(-0.8, Math.min(0.8, turn + (Math.random() - 0.5) * 3 * dt));
    angle += turn * dt;
    // 碰到缸壁就鏡射轉身（側面視角的魚在壁前掉頭），水平與上下各自處理，不會卡在角落
    const right = b.width - MARGIN - 40;
    if ((f.x < MARGIN && Math.cos(angle) < 0) || (f.x > right && Math.cos(angle) > 0)) {
      angle = Math.PI - angle;
      turn = -turn;
    }
    if ((f.y < b.top && Math.sin(angle) < 0) || (f.y > b.bottom && Math.sin(angle) > 0)) {
      angle = -angle;
      turn = -turn;
    }
    // 魚以水平游為主，限制上下傾斜
    const tilt = Math.asin(Math.max(-1, Math.min(1, Math.sin(angle))));
    if (Math.abs(tilt) > MAX_TILT) angle = Math.cos(angle) >= 0 ? Math.sign(tilt) * MAX_TILT : Math.PI - Math.sign(tilt) * MAX_TILT;
  }

  const x = Math.max(4, Math.min(b.width - 60, f.x + Math.cos(angle) * speed * dt));
  const y = Math.max(b.top - 20, Math.min(b.bottom + 10, f.y + Math.sin(angle) * speed * dt));
  const c = Math.cos(angle);
  const face: 1 | -1 = c > 0.15 ? 1 : c < -0.15 ? -1 : f.face;
  return { ...f, x, y, angle: wrapAngle(angle), turn, face };
}

/** 飼料落下的水平位置（%），大白板動畫與搶食目標共用 */
export function pelletLeftPct(i: number): number {
  return 8 + ((i * 37) % 84);
}
