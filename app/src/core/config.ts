export const GAME = '胶粘大作战'
export const rules = {
  rounds: 10,
  cap: 100,
  regen: 40,
  initial: 0,
  energy: [20, 40, 60, 80],
  cool: [2, 2, 3, 3],
  enter: [0, 0, 1, 1],
  elementBonus: 1.22,
  elementResist: 0.9,
  armorBase: 520,
  bond: 0.06,
  rowDef: [0.1, 0.04, 0],
  rowSpeed: [8, 4, 0],
  buff: { 攻升: 0.24, 暴升: 22, 破防: 0.38, 减伤: 0.3, 结界: 0.14, 毒: 0.045, 燃烧: 0.085, 再生: 0.09 },
  chaseLimit: 8,
  minDamage: 1,
  maxSummon: 2,
  lowHP: 0.36,
  // 生命、攻击、法强、物防、法防、先攻、暴击、暴伤、抗性
  stats: [
    [3120, 700, 490, 235, 225, 112, 22, 165, 8],
    [4520, 508, 430, 435, 322, 88, 9, 145, 21],
    [3010, 450, 640, 215, 252, 126, 13, 150, 14],
    [3320, 360, 605, 232, 278, 92, 10, 142, 18],
    [3530, 480, 548, 284, 282, 107, 13, 150, 17],
    [3150, 621, 500, 242, 214, 118, 19, 158, 9],
  ],
  roleScale: [1, 1, 1.065, 0.952, 1.03, 1],
  kitScale: [
    [1, 0.91, 1.2, 0.8, 1, 1.01],
    [1, 1.24, 0.97, 1.1, 0.951, 1.01],
    [1.12, 0.9, 1.08, 0.98, 1.09, 1.12],
    [0.88, 0.93, 1.1, 0.872, 1.24, 0.966],
    [1, 1.19, 1, 0.96, 0.84, 1.049],
    [1.02, 0.82, 0.93, 0.92, 1.15, 1.01],
    [0.946, 0.982, 1.1, 0.952, 1.04, 1],
  ],
  variantScale: [1, 1, 1, 1, 1, 1, 1],
  normal: [1.04, 0.88, 0.94, 0.68, 0.9, 0.91],
  chase: [0.55, 0.45, 0.53, 0.41, 0.5, 0.48],
  tick: 1150,
  onlineTick: 1450,
}
export const elements = ['火', '风', '雷', '土', '水']
export const roles = ['强攻', '防御', '控制', '治疗', '辅助', '连击']
export const clans = ['玄潮', '丹霞', '月隐', '苍庭']
export const chains = ['大浮空', '小浮空', '倒地', '击退']
export const advantage = (el: number, target: number) =>
  (el + 1) % 5 === target ? rules.elementBonus : (target + 1) % 5 === el ? rules.elementResist : 1
export function hash(v: unknown) {
  const str = JSON.stringify(v)
  let h = 2166136261
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}
export function seed() {
  return crypto.getRandomValues(new Uint32Array(1))[0] || 1
}
export function rand(state: { rng: number }) {
  let x = state.rng | 0
  x ^= x << 13
  x ^= x >>> 17
  x ^= x << 5
  state.rng = x >>> 0
  return state.rng / 4294967296
}
export const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v))
