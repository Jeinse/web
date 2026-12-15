import { cast } from '../app/src/characters'
import { formation, plan } from '../app/src/ai'
import { create, step } from '../app/src/battle/engine'
import { rand, roles } from '../app/src/core/config'
const games = Number(process.argv[2] || 2000)
const sample = () => ({ n: 0, wins: 0, damage: 0, heal: 0, cc: 0, rounds: 0 })
const totals = cast.map(sample),
  types = roles.map(sample),
  squads = new Map<string, ReturnType<typeof sample>>(),
  rng = { rng: 1419391 }
let turns = 0,
  draws = 0
const next = () => Math.floor(rand(rng) * 4294967295) || 1
for (let i = 0; i < games; i++) {
  const s = create(formation(next(), [], '随机'), formation(next(), [], '随机'), next())
  while (s.winner < 0) {
    if (s.turn > 216) throw Error('步数异常')
    step(s, [plan(s, 0, 2), plan(s, 1, 2)])
  }
  turns += s.round
  draws += +(s.winner === 2)
  s.teams.forEach((team, side) => {
    const key = team
      .map((t) => cast[t.id].role)
      .sort()
      .map((i) => roles[i])
      .join('/')
    const record = squads.get(key) || sample()
    squads.set(key, record)
    record.n++
    record.wins += s.winner === side ? 1 : s.winner === 2 ? 0.5 : 0
  })
  for (const u of s.units.filter((v) => !v.summon)) {
    for (const t of [totals[u.id], types[cast[u.id].role]]) {
      t.n++
      t.wins += s.winner === u.side ? 1 : s.winner === 2 ? 0.5 : 0
      t.damage += u.damage
      t.heal += u.heal
      t.cc += u.controlled
      t.rounds += s.round
    }
  }
}
console.log(
  '# 平衡报告\n\n固定种子 1419391 · ' +
    games +
    ' 场 · 双方独立随机阵容 · 困难策略 · 平均 ' +
    (turns / games).toFixed(2) +
    ' 回合 · 平局 ' +
    draws +
    ' 场。平局按半胜计算。控制覆盖为轮末受控次数占参战局总轮数。\n',
)
console.log('|角色或定位|出场|胜率|场均伤害|场均治疗|受控覆盖|\n|---|---:|---:|---:|---:|---:|')
const ratio = (x: number, n: number) => ((100 * x) / n).toFixed(1) + '%'
for (const list of [types, totals])
  list.forEach((t, i) =>
    console.log(
      '|' +
        [
          list === types ? roles[i] : cast[i].name,
          t.n,
          ratio(t.wins, t.n),
          Math.round(t.damage / t.n),
          Math.round(t.heal / t.n),
          ratio(t.cc, t.rounds),
        ].join('|') +
        '|',
    ),
  )
console.log('\n## 出场最多的十种阵容\n')
for (const [k, t] of [...squads].sort((a, b) => b[1].n - a[1].n).slice(0, 10))
  console.log('- ' + k + '，' + t.n + ' 场，胜率 ' + ratio(t.wins, t.n))
