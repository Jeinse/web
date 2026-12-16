import { type Battle, type Orders, type Side, unavailable } from './engine'

// 毫秒。玩家的决策与反制使用真实时间，其他时间按房主倍速播放。
export const timing = {
  opening: 1500,
  firstPlan: 10000,
  midPlan: 3600,
  response: 5200,
  lock: 1450,
  quickPlan: 420,
  autoReveal: 1050,
  between: 300,
  roundEnd: 2250,
  basic: 1280,
  arc: 2280,
  chase: 1050,
  follow: 980,
  death: 1080,
  revive: 1160,
  effect: 810,
  skipped: 900,
  impactGap: 205,
}
export type Phase = '决策' | '反制' | '锁定' | '演出'
export type Clock = {
  phase: Phase
  duration: number
  left: number
  quick: boolean
  replied: [boolean, boolean]
}
export function period(phase: Phase, duration: number, quick = false): Clock {
  return { phase, duration, left: duration, quick, replied: [false, false] }
}
export const opensRound = (s: Battle) => s.events.some((e) => e.cue === '回合开始')
export function planning(s: Battle, manual: (uid: number) => boolean) {
  const opening = opensRound(s)
  const quick = !s.units.some((u) => manual(u.uid) && u.hp && !u.summon && (opening || !unavailable(s, u)))
  const ms = quick ? timing.quickPlan : opening ? timing.firstPlan : timing.midPlan
  return period('决策', ms + (opening ? timing.opening : 0), quick)
}
export const canSubmit = (clock: Clock, i: Side) =>
  clock.left > 0 && (clock.phase === '决策' || (clock.phase === '反制' && !clock.replied[i]))
export function nextPeriod(clock: Clock, orders: Orders, confirm = false): Clock | null {
  if (!orders.some(Boolean)) return null
  if (clock.phase === '决策' && !clock.quick && !confirm) return period('反制', timing.response)
  if (clock.phase === '决策' || clock.phase === '反制')
    return period('锁定', clock.quick ? timing.autoReveal : timing.lock, clock.quick)
  return null
}
export const clockRate = (c: Clock, speed: number) => (c.quick || c.phase === '演出' ? speed : 1)
export const validClock = (c: Clock) =>
  !!c &&
  ['决策', '反制', '锁定', '演出'].includes(c.phase) &&
  typeof c.quick === 'boolean' &&
  Number.isFinite(c.duration) &&
  c.duration > 0 &&
  c.duration <= 180000 &&
  Number.isFinite(c.left) &&
  c.left >= 0 &&
  c.left <= c.duration &&
  Array.isArray(c.replied) &&
  c.replied.length === 2 &&
  c.replied.every((x) => typeof x === 'boolean')
