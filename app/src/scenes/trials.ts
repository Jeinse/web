import { cast, line, validTeam, type Team } from '../characters'
import { create, step, type Battle } from '../battle/engine'
import { plan, formation } from '../ai'
import { rand } from '../core/config'

export const trials = [
  ['随机', '随机选将', '从随机抽取的 12 位灵将中选 4 人出战。'],
  ['禁选', '禁选竞技场', '你和对手各禁 2 位灵将，双方共用禁用名单。'],
  ['生存', '连续生存', '同一阵容迎战三队，每场结束恢复 30% 最大生命。'],
  ['沙盒', '阵容测试沙盒', '切换编辑己方和对手，验证站位与追打。'],
  ['锦标赛', '班级锦标赛', '八队单败淘汰，你对阵七支由电脑指挥的队伍。平局由守擂方晋级。'],
  ['双人', '双人合战首领', '前往联机大厅，邀请朋友各执两将，合力迎战首领。'],
]
export function shufflePool(seed: number, excluded: number[] = []) {
  const r = { rng: seed }
  const pool = cast.map((h) => h.id).filter((id) => !excluded.includes(id))
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand(r) * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool
}
export function bracket(team: Team, seed: number) {
  if (!validTeam(team)) throw Error('请先上阵四位灵将')
  const pool = shufflePool(
    seed,
    team.map((t) => t.id),
  )
  return [
    team,
    ...Array.from({ length: 7 }, (_, i) =>
      pool.length >= 28 ? line(pool.slice(i * 4, i * 4 + 4)) : formation(seed + i, [], '随机'),
    ),
  ]
}
export const squadName = (team: Team) => cast[team[0].id].name + '队'
// 玩家在第一个对局，其他场次也使用完整引擎，平局按左侧守擂论。
export function advance(teams: Team[], seed: number) {
  const winners = [teams[0]],
    results: string[] = []
  for (let i = 2; i < teams.length; i += 2) {
    const s = create(teams[i], teams[i + 1], (seed + i) >>> 0 || 1)
    while (s.winner < 0) step(s, [plan(s, 0, 2), plan(s, 1, 2)])
    const winner = teams[s.winner === 1 ? i + 1 : i]
    winners.push(winner)
    results.push(squadName(teams[i]) + ' 对 ' + squadName(teams[i + 1]) + ' · ' + squadName(winner) + '晋级')
  }
  return { winners, results }
}
export const recovery = (s: Battle) =>
  s.units.slice(0, 4).map((u) => Math.min(u.max, u.hp + Math.round(0.3 * u.max)))
