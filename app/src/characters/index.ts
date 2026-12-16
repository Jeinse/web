import names from './cast.json'
import { arts, personal, squad } from '../skills/definitions'
import { rules as R, hash, clans } from '../core/config'
const paths = ['踏火', '听潮', '封星', '采露', '布云', '逐影']
const ruins = ['无昼峡', '浮灯渡', '雾钟楼', '青藤坞', '沉沙原', '千鸟崖', '雪镜湖']
const vows = [
  '为了锻成能斩断噩梦的赤刃',
  '为护送最后一队迁徙的山灵',
  '为了重写掌控四季的残卷',
  '为了找回能让石花绽放的泉水',
  '为了拼起破碎的天象盘',
  '为了追上百年前失踪的流星',
]
const tales = [
  '曾在风暴中守了整整七夜',
  '拾到一张不断改变的星图',
  '与不肯说话的白鹿结下契约',
  '听见过来自未来的钟声',
  '意外放出了沉睡的雾灵',
  '从断桥下救起一群纸鹤',
  '在冰封后醒来时已过百年',
]
export const cast = names.map((name, id) => {
  const role = id % 6,
    v = Math.floor(id / 6) % 7,
    clan = (v + role) % 4,
    el = (role * 2 + v) % 5
  const [hp, atk, mag, def, res, spd, crit, power, ten] = R.stats[role]
  const input = (id + 3) % 4,
    output = (input + 1 + (v % 3 === 2 ? 1 : 0)) % 4
  const boost = R.roleScale[role] * R.variantScale[v] * R.kitScale[v][role]
  return {
    id,
    name,
    role,
    v,
    el,
    clan,
    hp: hp + 40 * (v - 3),
    atk: Math.round(atk * boost),
    mag: Math.round(mag * boost),
    def,
    res,
    spd: spd + 3 - v,
    crit,
    power,
    ten,
    arc: arts[role][v],
    basic: paths[role] + '式',
    normal: R.normal[role],
    chase: '连携·' + paths[role],
    input,
    output,
    start: id % 4,
    limit: role === 5 ? 2 : 1,
    ratio: R.chase[role],
    passives: [personal[(v + role) % 7], squad[(v * 3 + role) % 7]],
    story:
      clans[clan] +
      '的' +
      name +
      '曾游历' +
      ruins[v] +
      '，' +
      tales[(v + role) % 7] +
      '。' +
      vows[role] +
      '，如今加入了五灵之战。',
  }
})
// 仅为 1.0 录像还原当时的配置指纹。新时序集中在 battle/timing.ts。
export const legacyVersion = hash([{ ...R, tick: 1150, onlineTick: 1450 }, cast])
export const version = hash([legacyVersion, '阵位优先-2'])
// 以本方朝向为准。先前排，再中、后排，每排由上至下，跳过空格。
export const cellOrder = (pos: number) => (pos % 3) * 3 + Math.floor(pos / 3)
export const positionRank = (team: Team, pos: number) =>
  1 + team.filter((t) => cellOrder(t.pos) < cellOrder(pos)).length
export const formationSpeed = (id: number, pos: number) => cast[id].spd + R.rowSpeed[pos % 3]
export type Hero = (typeof cast)[number]
export type Slot = { id: number; pos: number }
export type Team = Slot[]
export const validTeam = (t: unknown): t is Team =>
  Array.isArray(t) &&
  t.length === 4 &&
  t.every(
    (u) =>
      u &&
      typeof u === 'object' &&
      Object.keys(u).length === 2 &&
      Number.isInteger(u.id) &&
      !!cast[u.id] &&
      Number.isInteger(u.pos) &&
      u.pos >= 0 &&
      u.pos < 9,
  ) &&
  new Set(t.map((u) => u.pos)).size === 4 &&
  new Set(t.map((u) => u.id)).size === 4
export const line = (ids: number[]) => ids.map((id, i) => ({ id, pos: [4, 3, 1, 8][i] }))
export function preview(team: Team, first: number) {
  const result = [first],
    left = new Map(team.map((l) => [l.id, cast[l.id].limit]))
  let status = cast[first].start
  while (result.length <= R.chaseLimit) {
    const next = team
      .filter((l) => cast[l.id].input === status && left.get(l.id)!)
      .sort(
        (a, b) =>
          cast[b.id].spd + R.rowSpeed[b.pos % 3] - cast[a.id].spd - R.rowSpeed[a.pos % 3] ||
          (a.pos % 3) - (b.pos % 3) ||
          a.pos - b.pos,
      )[0]
    if (!next) break
    result.push(next.id)
    left.set(next.id, left.get(next.id)! - 1)
    status = cast[next.id].output
  }
  return result
}
export function place(team: Team, id: number, pos: number): Team {
  const next = team.map((x) => ({ ...x })),
    prior = next.find((x) => x.id === id),
    to = next.find((x) => x.pos === pos)
  if (!cast[id] || !Number.isInteger(pos) || pos < 0 || pos > 8) return team
  if (prior) {
    if (to) to.pos = prior.pos
    prior.pos = pos
  } else if (to) to.id = id
  else if (next.length < 4) next.push({ id, pos })
  else return team
  return next
}
