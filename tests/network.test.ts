import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coTeam, validRequest, validateSnapshot } from '../app/src/network/protocol'
import { create, step, digest, type Orders } from '../app/src/battle/engine'
import { line } from '../app/src/characters'
test('同队、旧局、跨权、回合过期、快照篡改', () => {
  const a = line([0, 1, 2, 3]),
    b = line([5, 4, 0, 1]),
    s = create(a, b, 843)
  step(s)
  const cmd = { actor: 4, target: 0 },
    m = { turn: 1, seed: 843, cmd }
  assert.ok(validRequest(s, m, false))
  for (const bad of [
    { ...m, turn: 0 },
    { ...m, seed: 55 },
    { ...m, cmd: { actor: 4, target: 4 } },
    { ...m, cmd: { actor: 0, target: 4 } },
    { ...m, cmd: { actor: 4, target: 1000 } },
  ])
    assert.ok(!validRequest(s, bad, false))
  const snap = {
    state: s,
    checksum: digest(s),
    orders: [[null, null] as Orders],
    pending: [null, cmd] as Orders,
    coop: false,
    autos: [true, false],
    ready: [true, true],
    done: false,
    speed: 1,
  }
  assert.equal(digest(validateSnapshot(snap)), digest(s))
  s.units[2].hp = 22
  snap.checksum = digest(s)
  assert.throws(() => validateSnapshot(snap))
  assert.equal(coTeam(a, a), null)
  assert.equal(new Set(coTeam(a, b)!.map((v) => v.pos)).size, 4)
})
