import { planning } from '../app/src/battle/timing'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coTeam, validRequest, validateSnapshot, validText } from '../app/src/network/protocol'
import { create, step, digest, type Orders } from '../app/src/battle/engine'
import { line, version } from '../app/src/characters'
import { codePattern, newCode, parseOptions, protocol, validPacket } from '../app/src/network/link'

test('同队、旧局、跨权、回合过期、快照篡改', () => {
  const a = line([0, 1, 2, 3]),
    b = line([5, 4, 0, 1]),
    s = create(a, b, 843)
  step(s)
  const clock = planning(s, () => true)
  const cmd = { actor: 4, target: 0 },
    m = { turn: 1, seed: 843, cmd, phase: '决策' }
  assert.ok(validRequest(s, m, false, clock))
  for (const bad of [
    { ...m, turn: 0 },
    { ...m, seed: 55 },
    { ...m, cmd: { actor: 4, target: 4 } },
    { ...m, cmd: { actor: 0, target: 4 } },
    { ...m, cmd: { actor: 4, target: 1000 } },
  ])
    assert.ok(!validRequest(s, bad, false, clock))
  const snap = {
    state: s,
    clock,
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

test('握手拒绝错误协议、配置版本、序号和未知消息，校验房号和网络配置', () => {
  const msg = { p: protocol, v: version, k: 'ready', n: 2, d: null }
  assert.ok(validPacket(msg))
  for (const bad of [
    { ...msg, p: protocol - 1 },
    { ...msg, v: '' },
    { ...msg, n: 0 },
    { ...msg, n: 1.5 },
    { ...msg, k: 'unknown' },
    null,
    {},
  ])
    assert.ok(!validPacket(bad))
  for (let i = 0; i < 200; i++) assert.ok(codePattern.test(newCode()))
  assert.ok(!validText(' ') && !validText('长'.repeat(121)) && validText('准备好了'))
  assert.equal(parseOptions('', '').secure, true)
  assert.throws(() => parseOptions('ftp://example.org', ''))
  assert.throws(() => parseOptions('', '[{"urls":"https://example.org"}]'))
  assert.equal(parseOptions('https://example.org/peer', '[]').path, '/peer')
})
