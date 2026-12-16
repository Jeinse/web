import { test } from 'node:test'
import assert from 'node:assert/strict'
import { line } from '../app/src/characters'
import { create, step, digest, applyStatus, type Event } from '../app/src/battle/engine'
import { sequence } from '../app/src/animations/timeline'
import { reactions, poseAt, sample } from '../app/src/animations/reactions'
import { parseOptions, planIce, selectedPath, Candidates, iceReason, Journal } from '../app/src/network/ice'
import { chains } from '../app/src/core/config'

const a = line([0, 1, 2, 3])
function match(team = a) {
  const s = create(team, a, 42)
  step(s)
  return s
}
test('实际五连逐击承接同一目标姿态，末段落地后才归位', () => {
  const s = match()
  step(s, [{ actor: 0, target: 5 }, null])
  const original = digest(s),
    positions = s.units.map((u) => u.pos)
  const tl = sequence(s.events),
    track = reactions(tl, s).get(5)!
  assert.deepEqual(
    track.map((r) => r.pose),
    [...chains, '大浮空'],
  )
  assert.deepEqual(
    track.map((r) => r.hit.combo),
    [1, 2, 3, 4, 5],
  )
  assert.deepEqual(
    track.map((r) => r.hit.actor),
    [0, 1, 2, 3, 0],
  )
  for (let i = 0; i < track.length; i++) {
    const r = track[i]
    assert.equal(tl.clips[i].start + tl.clips[i].contact, r.at)
    if (!i) continue
    assert.equal(r.before, track[i - 1].pose)
    assert.equal(r.hit.input, track[i - 1].hit.output)
    const f = sample(track[i - 1], r.at).frame
    assert.deepEqual(poseAt(track, r.at).frame, f)
    assert.ok(Math.abs(f.tilt) > 1)
    for (let t = track[i - 1].at + 30; t < r.at; t += 13) assert.notEqual(poseAt(track, t).pose, '待机')
  }
  assert.ok(sample(track[0], track[0].at + 360).frame.y < -0.5)
  assert.ok(sample(track[1], track[1].at + 360).frame.y > -0.35)
  assert.ok(sample(track[2], track[2].at + 265).frame.tilt > 75)
  assert.ok(sample(track[3], track[3].at + 158).frame.x > 0.26)
  const last = track.at(-1)!
  assert.equal(poseAt(track, last.until - 10).pose, '归位')
  assert.deepEqual(poseAt(track, last.until), poseAt(track, 0))
  assert.equal(digest(s), original)
  assert.deepEqual(
    s.units.map((u) => u.pos),
    positions,
  )
})
test('追打致命击从上一姿态转至阵亡或复活，霸体不生成虚假挑起', () => {
  for (const revive of [true, false]) {
    const s = match(),
      u = s.units[5]
    u.hp = 940
    if (revive) applyStatus(s, u, '复活')
    step(s, [{ actor: 0, target: 5 }, null])
    const track = reactions(sequence(s.events), s).get(5)!
    assert.equal(track[1].hit.hp, 0)
    assert.equal(track[1].cue, '追打')
    assert.equal(track[2].pose, revive ? '复活' : '阵亡')
    assert.equal(track[2].before, track[1].pose)
    assert.deepEqual(track[2].from, sample(track[1], track[2].at).frame)
    if (!revive) assert.equal(track.length, 3)
  }
  const s = match()
  applyStatus(s, s.units[5], '霸体')
  step(s, [{ actor: 0, target: 5 }, null])
  assert.equal(reactions(sequence(s.events), s).get(5)![0].pose, '受击')
})
test('范围技、守护和多目标独立维护轨迹，不把主目标的挑起误派给队友', () => {
  const s = match(line([24, 1, 2, 3]))
  s.round = 3
  s.energy[0] = 100
  step(s, [{ actor: 0, target: 5 }, null])
  const all = reactions(sequence(s.events), s)
  for (const uid of [4, 5, 6, 7]) {
    const track = all.get(uid)!
    assert.equal(track[0].cue, '奥义')
    assert.equal(track[0].pose, uid === 5 ? '大浮空' : '受击')
  }
  const t = match()
  applyStatus(t, t.units[4], '守护')
  step(t, [{ actor: 0, target: 5 }, null])
  const guard = reactions(sequence(t.events), t).get(4)!
  assert.equal(guard[0].pose, '格挡')
  assert.equal(guard[0].hit.combo, undefined)
  const fx: Event[] = [
    { cue: '奥义', actor: 4, to: 0, text: '演出测试' },
    { actor: 4, to: 0, text: '', amount: 15, output: 3 },
    { actor: 4, to: 1, text: '', status: '定身', visual: '状态' },
    { actor: 4, to: 2, text: '', visual: '吸收' },
    { actor: 4, to: 3, text: '', visual: '闪避' },
  ]
  const tracks = reactions(sequence(fx), s)
  assert.deepEqual(
    [...tracks.values()].map((tr) => tr[0].pose),
    ['击退', '定身', '格挡', '闪避'],
  )
  assert(sample(tracks.get(0)![0], tracks.get(0)![0].at + 120).frame.x < 0)
})
test('ICE 配置校验，自动选择中继策略及全程仅中继模式', () => {
  const base = parseOptions('', '')
  assert.equal(base.config.iceServers.length, 3)
  assert(!base.hasTurn)
  assert.equal(planIce(base, 1).iceTransportPolicy, 'all')
  assert.throws(() => parseOptions('', '', true))
  for (const s of [
    '[{"urls":[]}]',
    '[{"urls":"turn:x"}]',
    '[{"urls":"turns://bad"}]',
    '[{"urls":"stun:a@b"}]',
  ])
    assert.throws(() => parseOptions('', s))
  const servers = JSON.stringify([
    {
      urls: ['turn:example.invalid:3478?transport=udp', 'turns:example.invalid:443?transport=tcp'],
      username: 'test',
      credential: crypto.randomUUID(),
    },
  ])
  for (const force of [true, false]) {
    const opts = parseOptions('', servers, force)
    assert.deepEqual(
      [0, 1, 2].map((i) => planIce(opts, i).iceTransportPolicy),
      force ? ['relay', 'relay', 'relay'] : ['all', 'relay', 'all'],
    )
  }
})
test('候选对统计只以真实已选择路径为准，缺字段时不猜测；日志有界', () => {
  const report = new Map() as unknown as RTCStatsReport
  const add = (key: string, v: unknown) => (report as any).set(key, v)
  add('transport', { type: 'transport', selectedCandidatePairId: 'ok' })
  add('ok', { localCandidateId: 'local', remoteCandidateId: 'remote' })
  assert.equal(selectedPath(report), '未知')
  add('local', { candidateType: 'srflx' })
  add('remote', { candidateType: 'host' })
  assert.equal(selectedPath(report), '直连')
  add('remote', { candidateType: 'relay' })
  assert.equal(selectedPath(report), '中继')
  const ice = new Candidates()
  assert.match(iceReason(ice, false, false), /本机/)
  ice.record({ type: 'host' } as RTCIceCandidate)
  assert.match(iceReason(ice, false, false), /对方/)
  assert.match(iceReason(ice, true, true), /中继/)
  const j = new Journal()
  for (let i = 0; i < 123; i++) j.log(ice.summary())
  assert.equal(j.text().split('\n').length, 96)
})

import { image } from '../app/src/ui/art'
import { designs, stances, cuts, ornaments, coats, props, moods } from '../app/src/ui/designs'
import { cast } from '../app/src/characters'

test('42 位灵将形象按 ID 固定，去掉配色与角色名后仍有独立造型', () => {
  assert.equal(cast.length, 42)
  assert.equal(designs.length, cast.length)
  for (const [i, pool] of [cuts, ornaments, coats, props, moods, stances].entries()) {
    assert.equal(new Set(designs.map((d) => d[i])).size, pool.length)
  }
  for (const full of [false, true]) {
    const drawings = cast.map((h) => image(h.id, full))
    assert.deepEqual(
      drawings,
      cast.map((h) => image(h.id, full)),
    )
    const plain = drawings.map((s) =>
      s.replaceAll(/#[0-9a-fA-F]{6,8}/g, '').replaceAll(/viewBox="[^"]*"/g, ''),
    )
    assert.equal(new Set(plain).size, cast.length)
    for (const svg of drawings) assert.doesNotMatch(svg, /NaN|undefined|<script|href=/)
  }
})
test('手机竖屏按两格之间的方向击退，复位后真实阵位不变', () => {
  const s = match(),
    positions = s.units.map((u) => u.pos)
  step(s, [{ actor: 0, target: 5 }, null])
  const tl = sequence(s.events),
    r = reactions(tl, s, () => ({ x: 0, y: -1 }))
      .get(5)!
      .find((r) => r.pose === '击退')!
  const f = sample(r, r.at + 168).frame
  assert.equal(f.x, 0)
  assert.ok(f.y < -0.3)
  assert.deepEqual(
    positions,
    s.units.map((u) => u.pos),
  )
})
