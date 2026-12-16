import { advantage, chains, copy, rand, rules as R, hash } from '../core/config'
import { cast, validTeam, positionRank, formationSpeed, type Team } from '../characters'
import { isBad, isControl, control, type Status, type Buff } from '../effects/status'
import type { Aim, Effect, Trigger } from '../skills/definitions'
export type Side = 0 | 1
export type Unit = {
  uid: number
  side: Side
  id: number
  pos: number
  hp: number
  max: number
  ready: number
  used: number
  low: boolean
  revived: boolean
  counter: boolean
  bond: boolean
  summon: string
  until: number
  buffs: Partial<Record<Status, Buff>>
  damage: number
  heal: number
  controlled: number
}
export type Command = { actor: number; target: number }
export type Orders = [Command | null, Command | null]
export type Cue =
  | '普攻'
  | '奥义'
  | '追打'
  | '阵亡'
  | '消散'
  | '复活'
  | '反击'
  | '追加'
  | '打断'
  | '跳过'
  | '回合结束'
  | '余效'
  | '遗技'
  | '濒危'
  | '回合开始'
export type Event = {
  cue?: Cue
  status?: Status
  value?: Buff
  visual?: '吸收' | '闪避' | '替身' | '召唤' | '净化' | '驱散' | '状态'
  hp?: number
  shield?: number
  guarded?: boolean
  absorbed?: number
  input?: number
  output?: number
  energy?: number
  text: string
  actor?: number
  to?: number
  amount?: number
  crit?: boolean
  chain?: number
  combo?: number
  art?: boolean
}
export type Battle = {
  legacyOrder?: boolean
  seed: number
  rng: number
  turn: number
  round: number
  phase: '开始' | '行动' | '结算' | '结束'
  winner: number
  units: Unit[]
  energy: [number, number]
  order: number[]
  events: Event[]
  blocked: number[]
  teams: [Team, Team]
  boss: boolean
  carry?: number[]
}
export function create(a: Team, b: Team, seed: number, boss = false, carry?: number[]): Battle {
  if (!validTeam(a) || !validTeam(b) || !Number.isInteger(seed) || seed < 1 || seed > 0xffffffff)
    throw Error('阵型或种子无效')
  const teams = copy([a, b]) as [Team, Team]
  const units = teams.flatMap((team, side) =>
    team.map(({ id, pos }, i) => {
      const hero = cast[id],
        hp = Math.round(hero.hp * (boss && side === 1 ? (i === 0 ? 2.15 : 1.13) : 1))
      return {
        id,
        pos,
        max: hp,
        hp,
        uid: side * 4 + i,
        side: side as Side,
        ready: 1 + hero.arc.entry,
        used: 0,
        low: false,
        revived: false,
        counter: false,
        bond: team.filter((t) => cast[t.id].clan === hero.clan).length >= 2,
        summon: '',
        until: 0,
        buffs: {},
        damage: 0,
        heal: 0,
        controlled: 0,
      }
    }),
  )
  if (carry) {
    if (carry.length !== 4 || carry.some((n, i) => !Number.isInteger(n) || n < 1 || n > units[i].max))
      throw Error('生存生命值无效')
    carry.forEach((hp, i) => (units[i].hp = hp))
  }
  return {
    seed,
    carry,
    rng: seed,
    turn: 0,
    round: 0,
    phase: '开始',
    winner: -1,
    units,
    teams,
    boss,
    energy: [R.initial, R.initial],
    order: [],
    events: [],
    blocked: [],
  }
}
export const name = (u: Unit) => cast[u.id].name + u.summon
export const alive = (s: Battle, side: number) => s.units.filter((u) => u.side === side && u.hp > 0)
const enemy = (u: Unit) => (1 - u.side) as Side
const log = (s: Battle, text: string, a?: Unit, t?: Unit, data: Partial<Event> = {}) =>
  s.events.push({ text, actor: a?.uid, to: t?.uid, ...data })
export const speed = (u: Unit) =>
  formationSpeed(u.id, u.pos) + (u.buffs.迅捷 ? 35 : 0) - (u.buffs.迟缓 ? 35 : 0)
function priority(s: Battle, a: Unit, b: Unit) {
  return (
    speed(b) - speed(a) ||
    (a.pos % 3) - (b.pos % 3) ||
    (a.side === b.side ? a.pos - b.pos : a.side === (s.seed + s.round) % 2 ? -1 : 1)
  )
}
// 行动位由开局阵型决定，不因队友阵亡而重新编号。召唤物接在主将之后。
export const rank = (s: Battle, u: Unit) => (u.summon ? 5 : positionRank(s.teams[u.side], u.pos))
export function actionOrder(s: Battle, a: Unit, b: Unit) {
  return (s.legacyOrder ? 0 : rank(s, a) - rank(s, b)) || priority(s, a, b)
}
export function castOrder(s: Battle, a: Command, b: Command) {
  const u = s.units[a.actor],
    v = s.units[b.actor]
  return cast[v.id].arc.priority - cast[u.id].arc.priority || actionOrder(s, u, v)
}
export function sorted(s: Battle, units: Unit[]) {
  return [...units].sort((a, b) => priority(s, a, b))
}
const weak = (list: Unit[]) => [...list].sort((a, b) => a.hp / a.max - b.hp / b.max || a.uid - b.uid)[0]
const strong = (list: Unit[]) =>
  [...list].sort(
    (a, b) =>
      Math.max(cast[b.id].atk, cast[b.id].mag) - Math.max(cast[a.id].atk, cast[a.id].mag) || a.uid - b.uid,
  )[0]
export function front(s: Battle, u: Unit) {
  const d = (v: Unit) => Math.abs(Math.floor(v.pos / 3) - Math.floor(u.pos / 3)) * 4 + (v.pos % 3)
  return alive(s, enemy(u)).sort((a, b) => d(a) - d(b) || a.pos - b.pos)[0]
}
export const friendly = (u: Unit) => cast[u.id].arc.fx.some((f) => f.aim === '友方')
export const defaultTarget = (s: Battle, u: Unit) => (friendly(u) ? weak(alive(s, u.side)) : front(s, u))
export function unavailable(s: Battle, u: Unit) {
  if (s.phase !== '行动') return '非行动阶段'
  if (u.hp <= 0 || u.summon) return '不可行动'
  if (u.buffs.沉默 || u.buffs.定身 || u.buffs.混乱) return '被控制'
  if (u.ready > s.round) return '冷却 ' + (u.ready - s.round)
  if (cast[u.id].arc.cost > s.energy[u.side]) return '能量不足'
  return ''
}
export function canCast(s: Battle, side: number, c: Command | null): c is Command {
  if (!c || Object.keys(c).length !== 2 || !Number.isInteger(c.actor) || !Number.isInteger(c.target))
    return false
  const u = s.units[c.actor],
    v = s.units[c.target]
  return !!(
    u &&
    v &&
    u.side === side &&
    v.hp > 0 &&
    !unavailable(s, u) &&
    v.side === (friendly(u) ? side : enemy(u))
  )
}
export function applyStatus(s: Battle, u: Unit, k: Status, n = 1, turns = 2) {
  if (
    u.hp <= 0 ||
    (isBad(k) && u.buffs.免疫) ||
    (isControl(k) && u.buffs.清醒) ||
    (k === '复活' && u.revived)
  )
    return false
  const old = u.buffs[k]
  if (isControl(k)) {
    const prior = control.find((c) => u.buffs[c])
    if (prior && control.indexOf(prior) <= control.indexOf(k)) return false
    if (prior) delete u.buffs[prior]
    turns = 1
  }
  const value =
    k === '护盾'
      ? Math.min(Math.floor(u.max * 0.5), (old?.value || 0) + n)
      : k === '中毒'
        ? Math.min(3, 1 + (old?.value || 0))
        : n
  u.buffs[k] = { value, until: Math.max(s.round + turns - 1, old?.until || 0) }
  return true
}
const energy = (s: Battle, i: Side, n: number) =>
  (s.energy[i] = Math.min(R.cap, Math.max(0, s.energy[i] + n)))
function heal(s: Battle, u: Unit, t: Unit, n: number) {
  if (t.hp <= 0) return
  const value = Math.min(t.max - t.hp, Math.round(n))
  if (value <= 0) return
  t.hp += value
  u.heal += value
  log(s, name(t) + ' 回复 ' + value, u, t, { amount: -value, hp: t.hp })
}
function passive(s: Battle, u: Unit, trigger: Trigger, target?: Unit) {
  if (u.buffs.封印 || u.summon || (!u.hp && trigger !== '阵亡')) return
  for (const p of cast[u.id].passives)
    if (p.trigger === trigger) {
      log(s, name(u) + ' · ' + p.name, u, undefined, {
        cue: trigger === '阵亡' ? '遗技' : trigger === '濒危' ? '濒危' : undefined,
      })
      effects(s, u, target || front(s, u), p.fx)
    }
}
function loss(s: Battle, u: Unit, t: Unit, n: number, pierce = false, crit = false, guarded = false) {
  if (!t.hp) return
  let hit = Math.max(1, Math.round(n)),
    absorbed = 0
  if (t.buffs.护盾 && !pierce) {
    const absorb = Math.min(hit, t.buffs.护盾.value)
    absorbed = absorb
    hit -= absorb
    t.buffs.护盾.value -= absorb
    if (!t.buffs.护盾.value) delete t.buffs.护盾
    if (!hit) {
      log(s, name(t) + ' 护盾吸收', u, t, {
        visual: '吸收',
        guarded,
        absorbed,
        shield: t.buffs.护盾?.value || 0,
      })
      return
    }
  }
  hit = Math.min(hit, t.hp)
  t.hp -= hit
  if (u.side !== t.side) u.damage += hit
  log(s, (crit ? '暴击 · ' : '') + name(t) + ' −' + hit, u, t, {
    amount: hit,
    guarded,
    absorbed,
    crit,
    hp: t.hp,
    shield: t.buffs.护盾?.value || 0,
  })
  if (!t.hp) {
    if (t.buffs.复活 && !t.revived && !t.summon) {
      t.revived = true
      t.buffs = {}
      t.hp = Math.round(t.max * 0.3)
      log(s, name(t) + ' 复活', t, t, { cue: '复活', amount: -t.hp, hp: t.hp })
    } else {
      log(s, name(t) + ' 阵亡', t, t, { cue: '阵亡', hp: 0 })
      passive(s, t, '阵亡')
    }
  } else if (!t.low && t.hp / t.max <= R.lowHP) {
    t.low = true
    passive(s, t, '濒危')
  }
}
function strike(s: Battle, u: Unit, t: Unit, power: number, basic = false) {
  if (!t.hp) return false
  if (t.buffs.替身 || (t.buffs.闪避 && rand(s) < 0.25)) {
    log(s, name(t) + (t.buffs.替身 ? ' 替身' : ' 闪避'), u, t, { visual: t.buffs.替身 ? '替身' : '闪避' })
    delete t.buffs.替身
    return false
  }
  const a = cast[u.id],
    b = cast[t.id],
    magic = a.mag > a.atk
  const atk = (magic ? a.mag : a.atk) * (u.buffs.攻升 ? 1 + R.buff.攻升 : 1) * (u.bond ? 1 + R.bond : 1)
  const def = (magic ? b.res : b.def) * (t.buffs.破防 ? 1 - R.buff.破防 : 1)
  const crit = rand(s) * 100 < a.crit + (u.buffs.暴升 ? R.buff.暴升 : 0)
  let dmg =
    ((atk * power * R.armorBase) / (R.armorBase + def)) *
    advantage(a.el, b.el) *
    (1 - R.rowDef[t.pos % 3]) *
    (t.buffs.减伤 ? 1 - R.buff.减伤 : 1) *
    (t.buffs.结界 ? 1 - R.buff.结界 : 1) *
    (crit ? a.power / 100 : 1) *
    (u.summon ? 0.56 : 1) *
    (s.boss && u.uid === 4 ? 1.32 : 1)
  const guard = alive(s, t.side).find((v) => v !== t && v.buffs.守护 && !v.buffs.定身)
  if (guard) {
    loss(s, u, guard, dmg * 0.35, false, false, true)
    dmg *= 0.65
  }
  loss(s, u, t, Math.max(R.minDamage, dmg), false, crit)
  if (basic && t.hp && t.buffs.反击 && !t.counter && !t.buffs.麻痹 && !t.buffs.定身) {
    t.counter = true
    log(s, name(t) + ' 反击', t, u, { cue: '反击' })
    strike(s, t, u, 0.96)
  }
  return true
}
function summon(s: Battle, u: Unit, kind: string) {
  const group = alive(s, u.side)
  if (group.filter((v) => v.summon).length >= R.maxSummon) return
  const pos = [3, 0, 6, 4, 1, 7, 5, 2, 8].find((p) => !group.some((t) => t.pos === p))!
  const hp = Math.round(u.max * (kind === '分身' ? 0.36 : 0.5))
  const v = {
    ...u,
    uid: s.units.length,
    pos,
    hp,
    max: hp,
    buffs: {},
    damage: 0,
    heal: 0,
    controlled: 0,
    summon: kind === '分身' ? '·影' : '·灵',
    until: s.round + 1,
    bond: false,
  }
  s.units.push(v)
  s.order.push(v.uid)
  log(s, name(u) + ' 唤出' + name(v), u, v, { visual: '召唤', hp: v.hp })
}
function targets(s: Battle, u: Unit, t: Unit | undefined, a: Aim) {
  const friends = alive(s, u.side),
    foes = alive(s, enemy(u))
  switch (a) {
    case '全敌':
      return foes
    case '全友':
      return friends
    case '自身':
      return [u]
    case '敌列':
      return foes.filter((f) => Math.floor(f.pos / 3) === Math.floor((t?.pos ?? 0) / 3))
    case '敌排':
      return foes.filter((f) => f.pos % 3 === (t?.pos ?? 0) % 3)
    case '后卫':
      return foes.sort((a, b) => (b.pos % 3) - (a.pos % 3)).slice(0, 1)
    case '强敌':
      return [strong(foes)]
    case '伤员':
      return [weak(friends)]
    case '主力':
      return [strong(friends)]
    default:
      return t ? [t] : []
  }
}
export function effects(s: Battle, u: Unit, t: Unit | undefined, fx: Effect[]) {
  let contact: Unit | undefined
  for (const f of fx) {
    const k = f.kind
    for (const v of targets(s, u, t, f.aim)) {
      if (!v?.hp) continue
      const chance = f.chance * (isControl(k as Status) ? 1 - cast[v.id].ten / 100 : 1)
      if (chance < 1 && rand(s) >= chance) continue
      switch (k) {
        case '追加普攻':
          if (u.hp && v.hp) {
            log(s, name(u) + ' 追加普攻', u, v, { cue: '追加' })
            strike(s, u, v, cast[u.id].normal * f.n, true)
          }
          break
        case '伤害':
        case '追击':
          if (strike(s, u, v, f.n) && (!contact || v === t)) contact = v
          break
        case '治疗':
          heal(s, u, v, cast[u.id].mag * f.n)
          break
        case '回能':
          energy(s, u.side, f.n)
          break
        case '减能':
        case '吸能': {
          const delta = Math.min(f.n, s.energy[v.side])
          energy(s, v.side, -delta)
          if (k === '吸能') energy(s, u.side, delta)
          break
        }
        case '重置':
          if (v !== u && !v.summon) v.ready = s.round
          break
        case '净化':
        case '驱散':
          for (const key of Object.keys(v.buffs) as Status[])
            if (key !== '清醒' && isBad(key) === (k === '净化')) delete v.buffs[key]
          log(s, name(v) + ' · ' + k, u, v, { visual: k })
          break
        case '召唤':
        case '分身':
          summon(s, u, k)
          break
        case '打断':
          s.blocked.push(v.uid)
          break
        default:
          if (applyStatus(s, v, k, f.n, f.duration))
            log(s, name(v) + ' · ' + k, u, v, { visual: '状态', status: k, value: { ...v.buffs[k]! } })
      }
    }
  }
  return contact
}
// 标注真正命中主目标的事件，不将追打状态分配给分担伤害的守护者、旁侧目标或闪避者。
// 只向本步事件补充演出信息，保留原有的触发时机、随机数消耗和规则。
function markContact(s: Battle, u: Unit, t: Unit, chain: number, output: number, input?: number) {
  const hit = [...s.events]
    .reverse()
    .find(
      (e) =>
        e.to === t.uid && e.actor === u.uid && !e.guarded && ((e.amount ?? 0) > 0 || e.visual === '吸收'),
    )
  if (!hit) return
  hit.combo = chain
  hit.input = input
  if (!t.buffs.霸体) hit.output = output
}
function chase(s: Battle, u: Unit, t: Unit, init: number) {
  if (!t.buffs.霸体) markContact(s, u, t, 1, init)
  let status = init
  for (let n = 1; n <= R.chaseLimit && t.hp > 0 && !t.buffs.霸体; n++) {
    const v = sorted(s, alive(s, u.side)).find((v) => {
      const a = cast[v.id],
        b = v.buffs
      return !v.summon && !b.定身 && !b.封印 && !b.麻痹 && !b.混乱 && a.input === status && v.used < a.limit
    })
    if (!v) break
    const a = cast[v.id]
    v.used++
    log(s, name(v) + ' · ' + a.chase + ' ' + chains[status] + ' → ' + chains[a.output], v, t, {
      cue: '追打',
      input: status,
      output: a.output,
      chain: n + 1,
    })
    if (!strike(s, v, t, a.ratio)) break
    markContact(s, v, t, n + 1, a.output, status)
    passive(s, v, '追打后', t)
    status = a.output
  }
}
export const nextActor = (s: Battle) =>
  s.order
    .map((uid) => s.units[uid])
    .filter((u) => u.hp)
    .sort((a, b) => actionOrder(s, a, b))[0]
function normal(s: Battle, u: Unit) {
  const a = cast[u.id],
    b = u.buffs
  s.order = s.order.filter((i) => i !== u.uid)
  if (b.定身 || b.麻痹) {
    log(s, name(u) + ' 无法普攻', u, undefined, { cue: '跳过' })
    return
  }
  const friends = alive(s, u.side).filter((v) => v !== u)
  const t = b.混乱 ? friends[Math.floor(rand(s) * friends.length)] || u : front(s, u)
  if (!t) return
  log(s, name(u) + ' · ' + a.basic, u, t, { cue: '普攻' })
  const landed = strike(s, u, t, a.normal, true)
  if (!u.hp || !landed || u.summon || b.混乱) return
  passive(s, u, '普攻后', t)
  if (!b.封印 && a.role === 3) heal(s, u, weak(alive(s, u.side)), a.mag * 0.48)
  if (t.hp && u.hp && rand(s) < (a.role === 5 ? 0.87 : 0.52)) chase(s, u, t, a.start)
}
function ultimate(s: Battle, u: Unit, v: Unit) {
  const a = cast[u.id],
    arc = a.arc
  u.ready = s.round + arc.cd
  energy(s, u.side, -arc.cost)
  log(s, name(u) + ' · ' + arc.name, u, v, { cue: '奥义', art: true, energy: s.energy[u.side] })
  const t = effects(s, u, v, arc.fx)
  if (t?.hp && u.hp) chase(s, u, t, a.start)
}
function begin(s: Battle) {
  s.round++
  s.phase = '行动'
  s.energy.forEach((_, i) => energy(s, i as Side, R.regen))
  log(s, '第 ' + s.round + ' 回合 · 双方回能 ' + R.regen, undefined, undefined, { cue: '回合开始' })
  for (const u of sorted(
    s,
    s.units.filter((v) => v.hp),
  )) {
    u.used = 0
    u.counter = false
    if (s.round === 1) passive(s, u, '开场')
    passive(s, u, '回合')
  }
  s.order = s.units.filter((v) => v.hp).map((v) => v.uid)
}
function settle(s: Battle) {
  log(s, '第 ' + s.round + ' 回合结束 · 余效结算', undefined, undefined, { cue: '回合结束' })
  for (const v of s.units.filter((u) => u.hp)) {
    const b = v.buffs
    if (control.some((k) => b[k])) v.controlled++
    if (b.中毒 || b.燃烧 || b.再生)
      log(s, name(v) + ' · ' + ['中毒', '燃烧', '再生'].filter((x) => b[x as Status]).join('、'), v, v, {
        cue: '余效',
      })
    if (b.中毒) loss(s, v, v, v.max * R.buff.毒 * b.中毒.value, true)
    if (b.燃烧) loss(s, v, v, v.max * R.buff.燃烧, true)
    if (b.再生) heal(s, v, v, v.max * R.buff.再生 * (b.燃烧 ? 0.5 : 1))
    for (const key of Object.keys(v.buffs) as Status[]) {
      if (v.buffs[key]!.until <= s.round) {
        delete v.buffs[key]
        if (isControl(key)) applyStatus(s, v, '清醒', 1, 2)
      }
    }
    if (v.hp && v.summon && v.until <= s.round) {
      v.hp = 0
      log(s, name(v) + ' 消散', v, v, { cue: '消散', hp: 0 })
    }
  }
  s.phase = '开始'
}
export function checkWin(s: Battle) {
  const hp = [0, 1].map((side) => alive(s, side).reduce((n, v) => n + (v.summon ? 0 : v.hp / v.max), 0))
  if (hp[0] && hp[1] && (s.round < R.rounds || s.phase !== '开始')) return
  s.phase = '结束'
  s.winner = Math.abs(hp[0] - hp[1]) < 1e-8 ? 2 : hp[0] > hp[1] ? 0 : 1
  log(s, s.winner === 2 ? '平局' : (s.winner ? '右方' : '左方') + '获胜')
}
// 每一步只关闭一次指令窗口；同窗双方奥义优先于本次普攻。
export function step(s: Battle, orders: Orders = [null, null]) {
  if (s.phase === '结束') return
  s.turn++
  s.events = []
  s.blocked = []
  if (s.phase === '开始') begin(s)
  else if (s.phase === '结算') settle(s)
  else {
    const legal = orders.filter((c, i): c is Command => canCast(s, i, c))
    legal.sort((a, b) => castOrder(s, a, b))
    for (const c of legal) {
      const u = s.units[c.actor]
      if (s.blocked.includes(c.actor) || !canCast(s, u.side, c)) {
        const reason = s.blocked.includes(c.actor)
          ? '遭到截断'
          : !u.hp
            ? '施术者阵亡'
            : !s.units[c.target]?.hp
              ? '目标失效'
              : unavailable(s, u) || '状态改变'
        log(s, name(u) + ' · ' + cast[u.id].arc.name + ' 被打断 · ' + reason, u, s.units[c.target], {
          cue: '打断',
        })
      } else ultimate(s, u, s.units[c.target])
    }
    const u = nextActor(s)
    if (u && front(s, u)) normal(s, u)
    if (!nextActor(s)) s.phase = '结算'
  }
  checkWin(s)
}
export const digest = (s: Battle) =>
  hash([
    s.seed,
    s.teams,
    s.boss,
    s.carry,
    s.rng,
    s.turn,
    s.round,
    s.phase,
    s.winner,
    s.units,
    s.energy,
    s.order,
  ])
