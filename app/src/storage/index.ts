import { legacyVersion, version, validTeam, type Team } from '../characters'
import { create, digest, step, type Battle, type Orders } from '../battle/engine'
export type Tape = {
  version: string
  when: number
  teams: [Team, Team]
  seed: number
  boss: boolean
  carry?: number[]
  orders: Orders[]
  result: string
  side: 0 | 1
  mode: string
  winner: number
}
export function startTape(t: Tape) {
  const s = create(...t.teams, t.seed, t.boss, t.carry)
  if (t.version === legacyVersion) s.legacyOrder = true
  return s
}
export function replay(t: Tape) {
  if (
    (t.version !== version && t.version !== legacyVersion) ||
    !t.teams.every(validTeam) ||
    t.orders.length > 240
  )
    throw Error('战卷版本不兼容')
  const s = startTape(t)
  for (const orders of t.orders) step(s, orders)
  if (digest(s) !== t.result) throw Error('战卷校验失败')
  return s
}
export function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('jz:' + key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}
export function save(key: string, v: unknown) {
  try {
    localStorage.setItem('jz:' + key, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
export function record(s: Battle, orders: Orders[], side: 0 | 1, mode: string) {
  const tape: Tape = {
    version,
    when: Date.now(),
    teams: s.teams,
    seed: s.seed,
    boss: s.boss,
    carry: s.carry,
    orders,
    result: digest(s),
    side,
    mode,
    winner: s.winner,
  }
  return save('tapes', [tape, ...read<Tape[]>('tapes', [])].slice(0, 20))
}
