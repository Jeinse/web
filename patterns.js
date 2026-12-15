// 周期由关卡时间决定，重玩或暂停时无需重置计时器。
window.wave = function wave(s, dt, emit) {
  const { level, time: t, duration, w, h, player: p } = s;
  if (t >= duration - 1) return;
  const { sin, cos, PI } = Math;
  const pace = 1 + (Math.max(w, h) - 500) / 2800;

  function beat(start, end, interval, play) {
    const elapsed = t - start + 1e-8;
    if (elapsed < 0 || t >= end) return;
    const n = Math.floor(elapsed / interval);
    if (elapsed - n * interval < dt) play(n);
  }

  function shot(x, y, angle, speed, color, r = 8) {
    speed *= pace;
    // 靠边时，至少留出约半秒反应时间。
    if (Math.hypot(x - p.x, y - p.y) < speed * .52 + 16) return;
    emit(x, y, cos(angle) * speed, sin(angle) * speed, color, r);
  }

  function fan(x, y, angle, count, spread, speed, color, r) {
    for (let i = 0; i < count; i++) {
      shot(x, y, angle + (i / (count - 1) - .5) * spread, speed, color, r);
    }
  }

  // 扇形只在发射瞬间瞄准。玩家贴近发射点时，改从对边发球。
  function aim(n, count, spread, speed) {
    let x = n % 2 ? w - 2 : 2;
    let y = h * (.48 + .34 * sin(n * 1.8));
    if (Math.hypot(x - p.x, y - p.y) < 225) x = w - x;
    fan(x, y, Math.atan2(p.y - y, p.x - x), count, spread, speed, 1, 8);
  }

  function rain(n, spacing, speed) {
    const step = w / Math.ceil(w / spacing);
    for (let i = 0; i * step < w - 1; i++) {
      const x = (i + (.18 + n * .38) % 1) * step;
      shot(x, 2, PI / 2, speed + 15 * sin(i * 2 + n), (i + n) % 2, 7);
    }
  }

  // 保证每条通道都有缺口，宽屏上按比例增加通道数。
  function lanes(n, side, gap, speed) {
    const span = side ? h : w;
    const lane = span / Math.max(1, Math.round(span / 410));
    const center = lane / 2 + (lane / 2 - gap / 2 - 22) * .78 * sin(n * 1.04);
    const pitch = span / Math.ceil(span / 26);
    for (let a = pitch / 2; a < span; a += pitch) {
      if (Math.abs(a % lane - center) < gap / 2) continue;
      if (side) shot(side > 0 ? 2 : w - 2, a, side > 0 ? 0 : PI, speed, n % 2);
      else shot(a, 2, PI / 2, speed, n % 2);
    }
  }

  function spiral(n, arms, speed) {
    const x = w * (.5 + .25 * sin(n * .088));
    for (let i = 0; i < arms; i++) {
      const angle = i * 2 * PI / arms + n * .16;
      if (sin(angle) > .08) shot(x, 4, angle, speed, i % 2, 7);
    }
  }

  if (level === 0) {
    // 广场：雨点、摆动的钟摆、带缺口的队列。
    beat(.4, 7, .96, n => rain(n, 87, 127));
    beat(7.3, 14.5, .82, n => {
      const x = w * (.5 + .33 * sin(n * .72));
      fan(x, 2, PI / 2 + .43 * sin(n * .72), 9, 2.12, 138, n % 2);
    });
    beat(15, 23.5, 1.65, n => lanes(n, 0, 166, 145));
    beat(24, 29, .8, n => rain(n, 78, 151));
    beat(24.4, 29, 1.42, n => fan(w / 2, 2, PI / 2, 9, 2.35, 146, n % 2));
    beat(3.7, 29, 2.78, n => aim(n, 3, .36, 151));
  } else if (level === 1) {
    // 球场：左右斜传、横穿球场的队列、两边交叉的折返扇形。
    beat(.4, 8.5, .88, n => aim(n, 7, 1.52, 168));
    beat(1.3, 8.5, 1.48, n => rain(n, 100, 149));
    beat(9, 16, 1.42, n => lanes(n, 1, 143, 160));
    beat(9.3, 16, 2.07, n => aim(n, 5, .94, 167));
    beat(16.7, 25, .61, n => {
      const right = n % 2;
      const bounce = Math.abs(n % 8 - 4) / 4;
      const y = h * (.12 + bounce * .66);
      const angle = .62 - bounce;
      fan(right ? w - 2 : 2, y, right ? PI - angle : angle, 7, 1.36, 175, right);
    });
    beat(25.7, 32.7, 1.43, n => lanes(n, 0, 143, 160));
    beat(26.3, 39, 1.71, n => aim(n, 5, .87, 178));
    beat(33.2, 39, 1.04, n => {
      const y = h * (.32 + .21 * sin(n * 1.38));
      fan(2, y, .43, 8, 1.45, 168, 0);
      fan(w - 2, y, PI - .43, 8, 1.45, 168, 1);
    });
  } else {
    // 夜考：扇形开场，两段螺旋之间穿插不同方向的队列。
    beat(.4, 10, .59, n => {
      const sweep = sin(n * .54);
      fan(w * (.5 + .36 * sweep), 2, PI / 2 + .6 * sweep, 11, 2.48, 173, n % 2, 7);
    });
    beat(10.5, 20, 1.41, n => lanes(n, 0, 132, 169));
    beat(11, 20, 1.9, n => fan(w * (.25 + .5 * (n % 2)), h - 2, -PI / 2, 9, 2.2, 144, 1, 7));
    beat(20.5, 31, .23, n => spiral(n, 10, 166));
    beat(31.5, 38.3, 1.41, n => lanes(n, -1, 139, 170));
    beat(32.4, 38.3, 1.75, n => rain(n, 92, 157));
    beat(38.8, 49, .2, n => spiral(n, 12, 177));
    beat(40, 49, 2.2, n => rain(n, 101, 147));
    beat(2.6, 49, 2.12, n => aim(n, 5, .74, 180));
  }
};
