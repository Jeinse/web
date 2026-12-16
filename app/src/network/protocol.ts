import { canSubmit, validClock, type Clock } from '../battle/timing'
import { copy } from '../core/config'
import { canCast, create, digest, step, type Battle, type Orders } from '../battle/engine'
import { cellOrder, validTeam, type Team } from '../characters'
export function validRequest(s: Battle, m: any, coop: boolean, clock: Clock) {
  return (
    !!m &&
    typeof m === 'object' &&
    Object.keys(m).length === 4 &&
    validClock(clock) &&
    m.phase === clock.phase &&
    canSubmit(clock, coop ? 0 : 1) &&
    s.phase === '行动' &&
    m.turn === s.turn &&
    m.seed === s.seed &&
    (m.cmd === null ||
      (Object.keys(m.cmd || {}).length === 2 &&
        canCast(s, coop ? 0 : 1, m.cmd) &&
        (!coop || [2, 3].includes(m.cmd.actor))))
  )
}
export const validText = (s: unknown): s is string =>
  typeof s === 'string' && s.trim().length > 0 && s.length <= 120
export type Snapshot = {
  clock: Clock
  state: Battle
  checksum: string
  orders: Orders[]
  pending: Orders
  speed: number
  autos: boolean[]
  ready: boolean[]
  done: boolean
  coop: boolean
}
export function validateSnapshot(m: Snapshot, before?: (state: Battle) => void) {
  const s = m?.state
  if (
    !s ||
    s.legacyOrder ||
    !validClock(m.clock) ||
    (m.clock.phase !== '演出' && s.phase !== '行动') ||
    !Array.isArray(s.teams) ||
    s.teams.length !== 2 ||
    !s.teams.every(validTeam) ||
    typeof s.boss !== 'boolean' ||
    m.coop !== s.boss ||
    !Array.isArray(m.orders) ||
    m.orders.length !== s.turn ||
    s.turn > 220 ||
    !Array.isArray(m.pending) ||
    m.pending.length !== 2 ||
    (m.clock.phase === '演出' && m.pending.some(Boolean)) ||
    (m.clock.phase === '锁定' && !m.pending.some(Boolean)) ||
    ![1, 2, 3].includes(m.speed) ||
    typeof m.done !== 'boolean' ||
    ![m.autos, m.ready].every(
      (a) => Array.isArray(a) && a.length === 2 && a.every((v) => typeof v === 'boolean'),
    )
  )
    throw Error('无效的房间同步信息')
  const clean = create(...s.teams, s.seed, s.boss)
  for (const cmds of m.orders) {
    if (
      clean.phase === '结束' ||
      !Array.isArray(cmds) ||
      cmds.length !== 2 ||
      !cmds.every((cmd, i) => cmd === null || canCast(clean, i, cmd))
    )
      throw Error('不合法的战斗指令')
    if (before && clean.turn === s.turn - 1) before(copy(clean))
    step(clean, cmds)
  }
  if (
    clean.turn !== s.turn ||
    !m.pending.every((cmd, i) => cmd === null || canCast(clean, i, cmd)) ||
    digest(clean) !== m.checksum ||
    digest(s) !== m.checksum ||
    (m.done && clean.winner < 0)
  )
    throw Error('战局状态不一致')
  return clean
}
export function coTeam(a: Team, b: Team) {
  const firstTwo = (team: Team) => [...team].sort((x, y) => cellOrder(x.pos) - cellOrder(y.pos)).slice(0, 2)
  const pair = firstTwo(a).map((v) => ({ ...v }))
  for (const slot of firstTwo(b)) {
    if (pair.some((v) => v.id === slot.id)) return null
    const pos = pair.some((v) => v.pos === slot.pos)
      ? [3, 0, 6, 4, 1, 7, 5, 2, 8].find((p) => !pair.some((v) => v.pos === p))!
      : slot.pos
    pair.push({ id: slot.id, pos })
  }
  return pair
}
