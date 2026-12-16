import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pinyin } from 'pinyin-pro'
import { cast, line, place, positionRank, legacyVersion } from '../app/src/characters'
import {
  create,
  step,
  applyStatus,
  castOrder,
  actionOrder,
  digest,
  nextActor,
  type Orders,
} from '../app/src/battle/engine'
import {
  planning,
  canSubmit,
  clockRate,
  nextPeriod,
  period,
  timing,
  validClock,
} from '../app/src/battle/timing'
import { sequence } from '../app/src/animations/timeline'
import { coTeam, validRequest, validateSnapshot } from '../app/src/network/protocol'
import { replay } from '../app/src/storage'
import { counterPlan, plan, formation } from '../app/src/ai'
import { terms, explain } from '../app/src/ui/glossary'
import { matches } from '../app/src/ui/search'
import { statusInfo } from '../app/src/effects/status'

const team = line([0, 1, 2, 3])
const orderA = { actor: 0, target: 5 },
  orderB = { actor: 4, target: 1 }
function start(a = team, b = team) {
  const s = create(a, b, 42)
  step(s)
  return s
}

test('一个搜索框接受中文、间隔字、全拼和同首字母多结果', () => {
  const match = (s: string, q: string) => matches(s, pinyin(s, { toneType: 'none', type: 'array' }), q)
  for (const q of ['未歌', '未', '歌', 'WG', 'wg', 'WeiGe', 'wèi ge']) assert.ok(match('未歌', q))
  assert.ok(match('冰若云', '冰云'))
  assert.deepEqual(
    cast.filter((h) => match(h.name, 'ZYC')).map((h) => h.name),
    ['紫夜潮', '照影川'],
  )
  assert.ok(cast.every((h) => match(h.name, h.name) && !match(h.name, 'zzz0')))
})
test('42 位灵将的状态、被动触发、效果与目标均可就地查询', () => {
  for (const key of Object.keys(statusInfo)) assert.ok(terms[key])
  for (const h of cast) {
    for (const p of h.passives) assert.ok(terms[p.trigger])
    for (const f of [h.arc, ...h.passives].flatMap((p) => p.fx)) {
      for (const key of [f.aim, f.kind])
        assert.ok(terms[key] && explain(key).includes('data-term="' + key + '"'), key)
    }
  }
})
test('换位与队伍数组顺序独立，固定顺位、同位先攻、控制与特殊奥义优先', () => {
  const moved = place(team, 0, 3)
  assert.equal(positionRank(team, 4), 3)
  assert.equal(positionRank([...moved].reverse(), 3), 1)
  const s = start(moved)
  assert.equal(nextActor(s).uid, 0)
  assert.ok(castOrder(s, orderA, orderB) < 0)
  assert.ok(castOrder(s, orderB, orderA) > 0)
  assert.ok(castOrder(s, { actor: 6, target: 0 }, orderA) < 0)
  s.units[1].hp = 0
  const t = start()
  const first = t.units[0],
    second = t.units[4]
  assert.ok(actionOrder(t, first, second) > 0)
  applyStatus(t, first, '迅捷')
  assert.ok(castOrder(t, orderA, orderB) < 0)
  applyStatus(t, first, '迟缓')
  t.round++
  assert.ok(castOrder(t, orderA, orderB) < 0)
  assert.deepEqual(
    coTeam(team, line([4, 5, 6, 7]))?.map((h) => h.id),
    [1, 2, 5, 6],
  )
})
test('预告不消耗能量，留足反制时间。过期、重复和锁定后输入被拒绝', () => {
  const s = start(),
    before = digest(s)
  const c = planning(s, () => true)
  assert.equal(c.duration, timing.firstPlan + timing.opening)
  assert.equal(clockRate(c, 3), 1)
  const m = { phase: '决策', turn: s.turn, seed: s.seed, cmd: orderB }
  assert.ok(validRequest(s, m, false, c))
  assert.equal(digest(s), before)
  c.left = 0
  assert.ok(!validRequest(s, m, false, c))
  const r = nextPeriod(c, [null, orderB])!
  assert.equal(r.phase, '反制')
  assert.ok(r.duration >= 5000)
  assert.ok(!validRequest(s, m, false, r))
  assert.ok(canSubmit(r, 0))
  const counter = counterPlan(s, 0, orderB, 2)!
  assert.equal(counter.actor, 2)
  assert.equal(counter.target, 4)
  r.replied[0] = true
  assert.ok(!canSubmit(r, 0))
  const locked = nextPeriod(r, [counter, orderB])!
  assert.ok(!canSubmit(locked, 1))
  assert.equal(digest(s), before)
  step(s, [counter, orderB])
  assert.equal(s.events.find((e) => e.cue === '打断')?.actor, 4)
  assert.equal(s.units[4].ready, 1)
  assert.ok(!validClock({ ...locked, left: -1 }))
})
test('房主快照同步预告与时钟，重连能重建命中之前的生命和事件队列', () => {
  const s = start()
  const orders: Orders[] = [[null, null]]
  const make = () => ({
    state: s,
    clock: planning(s, () => true),
    checksum: digest(s),
    orders,
    pending: [orderA, null] as Orders,
    speed: 1,
    autos: [false, false],
    ready: [true, true],
    done: false,
    coop: false,
  })
  assert.deepEqual(validateSnapshot(make()), s)
  const invalid = make()
  invalid.clock.left = 1e20
  assert.throws(() => validateSnapshot(invalid))
  const old = digest(s)
  const cmds: Orders = [orderA, null]
  orders.push(cmds)
  step(s, cmds)
  const sent = {
    ...make(),
    clock: period('演出', sequence(s.events).duration),
    pending: [null, null] as Orders,
  }
  const remote = validateSnapshot(sent, (v) => assert.equal(digest(v), old))
  assert.deepEqual(sequence(remote.events), sequence(s.events))
})
test('五连按命中顺序播放，攻击读数和演出与引擎状态分离', () => {
  const s = start(),
    before = s.units[5].hp
  step(s, [orderA, null])
  const result = digest(s),
    timeline = sequence(s.events)
  const chase = timeline.clips.filter((c) => c.cue === '追打')
  assert.deepEqual(
    chase.map((c) => c.lead.actor),
    [1, 2, 3, 0],
  )
  assert.deepEqual(
    chase.map((c) => c.lead.chain),
    [2, 3, 4, 5],
  )
  let end = 0
  for (const c of timeline.clips) {
    assert.ok(c.start >= end)
    assert.ok(c.contact < c.duration)
    if (c.cue === '追打') {
      assert.ok(c.duration >= 800 && c.duration <= 1200)
      assert.ok(c.hits.some((h) => h.event.amount && h.event.hp! < before))
    }
    end = c.start + c.duration
  }
  assert.ok(timeline.duration >= end)
  assert.equal(digest(s), result)
})
test('复活与阵亡分开演出，致命一击后不中途继续追打，末位阵亡先于结算页', () => {
  for (const revive of [true, false]) {
    const s = start()
    for (const u of s.units.slice(4)) u.hp = 0
    const v = s.units[5]
    v.hp = 1
    v.buffs = {}
    if (revive) applyStatus(s, v, '复活')
    step(s, [orderA, null])
    const clips = sequence(s.events).clips
    assert.equal(clips[0].cue, '奥义')
    assert.equal(clips[1].cue, revive ? '复活' : '阵亡')
    if (!revive) {
      assert.equal(s.winner, 0)
      assert.equal(clips.length, 2)
    }
  }
})
test('多角色阵亡与阵亡被动不漏播，旧版录像仍可用旧顺序复算', () => {
  const a = line([0, 1, 2, 3]),
    b = formation(710, [], '随机')
  const s = create(a, b, 13)
  s.legacyOrder = true
  const orders: Orders[] = []
  while (s.winner === -1) {
    const commands: Orders = [plan(s, 0, 1), plan(s, 1, 1)]
    orders.push(commands)
    step(s, commands)
  }
  const tape = {
    version: legacyVersion,
    teams: s.teams,
    seed: s.seed,
    orders,
    boss: false,
    mode: '人机',
    side: 0 as const,
    when: 0,
    winner: s.winner,
    result: digest(s),
  }
  assert.equal(digest(replay(tape)), digest(s))
  const t = start(line([24, 1, 2, 3]), line([4, 5, 6, 7]))
  t.round = 2
  t.energy[0] = 100
  for (const v of t.units.slice(4)) {
    v.hp = 1
    v.buffs = {}
  }
  step(t, [{ actor: 0, target: 4 }, null])
  const clips = sequence(t.events).clips
  assert.equal(clips.filter((c) => c.cue === '阵亡').length, 4)
  assert.ok(clips.some((c) => c.cue === '遗技'))
  assert.equal(t.winner, 0)
})

test('多段攻击击破复活后，后续扣血在重新起身后演出', () => {
  const s = start(line([5, 1, 2, 3]))
  const victim = s.units[5]
  victim.hp = 1
  victim.buffs = {}
  applyStatus(s, victim, '复活')
  step(s, [{ actor: 0, target: 5 }, null])
  const actual = s.events.filter((e) => e.to === 5 && e.amount).map((e) => e.hp)
  const shown = sequence(s.events).clips.flatMap((c) =>
    c.hits.filter((h) => h.event.to === 5 && h.event.amount).map((h) => h.event.hp),
  )
  assert.ok(victim.revived && actual.length >= 3)
  assert.deepEqual(shown, actual)
})
