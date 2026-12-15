import test from 'node:test'
import assert from 'node:assert/strict'
import { line, place, cast, version } from '../app/src/characters'
import { step, create, digest, applyStatus, effects, speed, type Orders } from '../app/src/battle/engine'
import { bracket, advance, recovery, shufflePool } from '../app/src/scenes/trials'
import type { Action } from '../app/src/skills/definitions'
import { replay } from '../app/src/storage'
import { plan } from '../app/src/ai'
import type { Status } from '../app/src/effects/status'
const a = line([0, 1, 2, 3]),
  b = line([4, 5, 6, 7])
const start = () => {
  const s = create(a, b, 561)
  step(s)
  for (const u of s.units) u.buffs = {}
  return s
}
const effect = (kind: Action, n = 1) => ({ kind, n, aim: '目标' as const, chance: 1, duration: 2 })
test('移动、交换、替换、阵容满员与错误格号', () => {
  assert.equal(place(a, 9, 6), a)
  assert.deepEqual(place(a, 9, 4)[0], { id: 9, pos: 4 })
  assert.deepEqual(
    place(a, 0, 3).map((e) => e.pos),
    [3, 4, 1, 8],
  )
  assert.equal(place(a, 1, 9), a)
  assert.equal(place([], 1, 0).length, 1)
  assert.equal(place(a, 0, 0)[0].pos, 0)
})
test('直接伤害、攻击暴击、守护、反击、替身、结界与破防', () => {
  function damage(buff?: Status, own = false) {
    const s = start(),
      [u, , , , v] = s.units
    if (buff) applyStatus(s, own ? u : v, buff, 200)
    effects(s, u, v, [effect('伤害')])
    return v.max - v.hp
  }
  const n = damage()
  assert.ok(damage('减伤') < n && damage('结界') < n && damage('护盾') === n - 200)
  assert.ok(damage('攻升', true) > n && damage('破防') > n)
  assert.equal(damage('替身'), 0)
  assert.equal(damage('闪避'), 0)
  const s = start(),
    [u, , , , v, guard] = s.units
  applyStatus(s, guard, '守护')
  applyStatus(s, v, '反击')
  effects(s, u, v, [effect('追加普攻')])
  assert.ok(guard.hp < guard.max && v.hp < v.max && u.hp < u.max && v.counter)
  const higher = speed(u)
  applyStatus(s, u, '迅捷')
  assert.equal(speed(u), higher + 35)
  applyStatus(s, u, '迟缓')
  assert.equal(speed(u), higher)
})
test('控制冲突、沉默、麻痹、混乱、封印、清醒和余效结算', () => {
  for (const k of ['沉默', '麻痹', '混乱', '封印'] as Status[]) {
    const s = start(),
      u = s.units[0]
    s.order = [0]
    applyStatus(s, u, k)
    step(s, [{ actor: 0, target: 4 }, null])
    if (k === '沉默' || k === '混乱') assert.ok(!s.events.some((e) => e.art))
    if (k === '麻痹') assert.equal(s.units[0].damage > 0, true)
    if (k === '混乱') assert.ok(s.units.slice(1, 4).some((v) => v.hp < v.max))
    if (k === '封印') assert.ok(!s.events.some((e) => e.text.includes('燎原')))
    step(s)
    assert.ok(!applyStatus(s, u, '定身'))
  }
  const s = start(),
    u = s.units[0]
  u.hp -= 500
  const hp = u.hp
  for (const k of ['中毒', '燃烧', '再生'] as Status[]) applyStatus(s, u, k)
  s.phase = '结算'
  step(s)
  assert.equal(u.hp, hp - Math.round(u.max * 0.085))
})
test('召唤数量与期限、分身、吸能、能量上限、重置冷却、治疗', () => {
  const s = start(),
    [u, v, , , enemy] = s.units
  effects(s, u, v, [effect('分身'), effect('召唤'), effect('召唤')])
  assert.equal(s.units.length, 10)
  assert.ok(s.units[8].summon !== s.units[9].summon)
  s.energy = [94, 11]
  effects(s, u, enemy, [effect('吸能', 20)])
  assert.deepEqual(s.energy, [100, 0])
  v.ready = 9
  v.hp = 1
  effects(s, u, v, [effect('重置'), effect('治疗')])
  assert.equal(v.ready, 1)
  assert.ok(v.hp > 1)
  s.phase = '结算'
  step(s)
  step(s)
  s.phase = '结算'
  step(s)
  assert.ok(!s.units[8].hp && !s.units[9].hp)
})
test('禁选池、淘汰赛、继承生命、录像校验', () => {
  const pool = shufflePool(992, [0, 1])
  assert.equal(pool.length, cast.length - 2)
  assert.ok(!pool.includes(1))
  let list = bracket(a, 487)
  assert.equal(list.length, 8)
  if (cast.length >= 32) assert.equal(new Set(list.flat().map((t) => t.id)).size, 32)
  for (let i = 4; i >= 1; i /= 2) {
    list = advance(list, 182).winners
    assert.equal(list.length, i)
  }
  const initial = start()
  initial.units[0].hp = 0
  const carry = recovery(initial)
  const s = create(a, b, 421, false, carry)
  assert.equal(s.units[0].hp, Math.round(s.units[0].max * 0.3))
  const orders: Orders[] = []
  while (s.winner < 0) {
    const cmd: Orders = [plan(s, 0, 2), plan(s, 1, 2)]
    orders.push(cmd)
    step(s, cmd)
  }
  const tape = {
    version,
    teams: s.teams,
    when: 1,
    seed: s.seed,
    carry,
    orders,
    boss: false,
    mode: '生存',
    winner: s.winner,
    result: digest(s),
    side: 0 as const,
  }
  assert.deepEqual(replay(tape), s)
  assert.throws(() => replay({ ...tape, carry: undefined }))
})
