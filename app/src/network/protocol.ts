import { canCast, create, digest, step, type Battle, type Orders } from '../battle/engine'
import { validTeam, type Team } from '../characters'
export function validRequest(s: Battle, m: any, coop: boolean) {
  return (
    !!m &&
    typeof m === 'object' &&
    Object.keys(m).length === 3 &&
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
export function validateSnapshot(m: Snapshot) {
  const s = m?.state
  if (
    !s ||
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
  const pair = a.slice(0, 2).map((v) => ({ ...v }))
  for (const slot of b.slice(0, 2)) {
    if (pair.some((v) => v.id === slot.id)) return null
    const pos = pair.some((v) => v.pos === slot.pos)
      ? [3, 0, 6, 4, 1, 7, 5, 2, 8].find((p) => !pair.some((v) => v.pos === p))!
      : slot.pos
    pair.push({ id: slot.id, pos })
  }
  return pair
}
