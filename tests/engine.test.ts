import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cast, line, validTeam, preview, version } from '../app/src/characters'
import {
  applyStatus,
  canCast,
  create,
  digest,
  effects,
  front,
  step,
  type Orders,
  checkWin,
} from '../app/src/battle/engine'
import { formation, plan } from '../app/src/ai'
import { rules as R } from '../app/src/core/config'
import { replay } from '../app/src/storage'
import { control, isBad, statusInfo, type Status } from '../app/src/effects/status'
const team = line([0, 1, 2, 3])
const fight = () => create(team, line([4, 5, 6, 7]), 32)
test('英雄配置、阵型和追打预览', () => {
  assert.ok(cast.length >= 12)
  assert.equal(new Set(cast.map((v) => v.name)).size, cast.length)
  cast.forEach((h) => {
    assert.ok(h.arc.fx.length && h.basic && h.chase && h.story)
    assert.equal(h.passives.length, 2)
  })
  assert.ok(validTeam(team))
  assert.ok(!validTeam(line([1, 1, 2, 3])))
  assert.ok(!validTeam(team.slice(1)))
  for (const pos of [9, -1, 1, 2.3]) assert.ok(!validTeam([{ id: 0, pos }, ...team.slice(1)]))
  assert.deepEqual(preview(team, 0), [0, 1, 2, 3, 0])
  const s = fight()
  assert.equal(front(s, s.units[0]).pos, 3)
})
test('能量、奥义、冷却、先攻、连携终止与非法操作', () => {
  const s = create(team, team, 42)
  step(s)
  const c = { actor: 0, target: 5 }
  assert.equal(s.round, 1)
  assert.ok(canCast(s, 0, c))
  assert.ok(!canCast(s, 1, c))
  assert.ok(!canCast(s, 0, { actor: 0, target: 1 }))
  assert.ok(!canCast(s, 0, { actor: -1, target: 5 }))
  s.energy[0] = 19
  assert.ok(!canCast(s, 0, c))
  s.energy[0] = 40
  step(s, [c, null])
  assert.ok(s.energy[0] < 40)
  assert.equal(s.units[0].ready, 3)
  assert.equal(s.events.filter((e) => e.chain).length, 4)
  s.energy[0] = 100
  assert.ok(!canCast(s, 0, c))
  assert.ok(s.units.some((v) => v.hp < v.max))
  assert.equal(s.order.length, 7)
})
test('同窗打断，不消耗被打断者能量；霸体阻断', () => {
  const s = create(team, team, 332)
  step(s)
  applyStatus(s, s.units[4], '霸体')
  step(s, [
    { actor: 2, target: 4 },
    { actor: 4, target: 0 },
  ])
  assert.equal(s.units[4].ready, 1)
  assert.equal(s.energy[1], 46)
  assert.equal(s.events.filter((e) => e.art).length, 1)
  assert.equal(s.events.filter((e) => e.chain && e.to === 4).length, 0)
})
test('状态优先级、免疫、毒上限、护盾、净化与驱散', () => {
  const s = fight()
  step(s)
  const t = s.units[3]
  for (const key of Object.keys(statusInfo) as Status[]) {
    t.buffs = {}
    assert.ok(applyStatus(s, t, key))
    assert.ok(t.buffs[key])
    effects(s, t, t, [{ kind: isBad(key) ? '净化' : '驱散', aim: '自身', n: 1, chance: 1, duration: 1 }])
    if (key !== '清醒') assert.ok(!t.buffs[key])
  }
  t.buffs = {}
  for (const k of [...control].reverse()) applyStatus(s, t, k)
  assert.deepEqual(Object.keys(t.buffs), ['定身'])
  for (let i = 0; i < 8; i++) applyStatus(s, t, '中毒')
  assert.equal(t.buffs.中毒?.value, 3)
  applyStatus(s, t, '护盾', 9000)
  assert.equal(t.buffs.护盾?.value, t.max / 2)
  applyStatus(s, t, '免疫')
  assert.ok(!applyStatus(s, t, '燃烧'))
  s.phase = '结算'
  step(s)
  assert.ok(t.buffs.清醒)
  assert.ok(t.hp < t.max)
})
test('受控跳过、复活只触发一次、入场冷却、十回合判定', () => {
  const s = fight()
  step(s)
  const u = s.units[2]
  s.order = [2]
  applyStatus(s, u, '定身')
  step(s)
  assert.ok(s.events.at(-1)?.text.includes('无法普攻'))
  u.hp = 1
  applyStatus(s, u, '复活', 1, 3)
  applyStatus(s, u, '燃烧')
  step(s)
  assert.ok(u.revived && u.hp > 0)
  assert.ok(!applyStatus(s, u, '复活'))
  const a = create(line([6, 7, 8, 9]), team, 5)
  step(a)
  a.energy[0] = 100
  assert.ok(!canCast(a, 0, { actor: 0, target: 4 }))
  a.round = R.rounds
  a.phase = '开始'
  checkWin(a)
  assert.equal(a.winner, 2)
})
test('每个英雄参战，同种子和指令序列决定唯一结果，无无限追打', () => {
  for (let i = 0; i < 100; i++) {
    const a = line([0, 1, 2, 3].map((n) => (i * 4 + n) % cast.length)),
      b = formation(1711 + i, [], '随机')
    const s = create(a, b, i + 1)
    const orders: Orders[] = []
    while (s.winner < 0) {
      assert.ok(s.turn < 205)
      const cmds: Orders = [plan(s, 0, i % 3), plan(s, 1, 2)]
      orders.push(cmds)
      step(s, cmds)
      assert.ok(s.events.every((e) => !e.chain || e.chain <= R.chaseLimit + 1))
      assert.ok(s.energy.every((e) => e >= 0 && e <= R.cap))
      assert.ok(s.units.every((u) => Number.isFinite(u.hp) && u.hp >= 0 && u.hp <= u.max))
    }
    assert.deepEqual(
      replay({
        version,
        when: 0,
        teams: [a, b],
        seed: i + 1,
        orders,
        boss: false,
        mode: '测试',
        side: 0,
        winner: s.winner,
        result: digest(s),
      }),
      s,
    )
  }
})
