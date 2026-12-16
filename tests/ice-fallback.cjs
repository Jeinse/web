// 需由环境提供可用的测试 TURN。第一次禁用客方候选以注入故障，后续由浏览器真实协商。
const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:3000/'
const tap = (p, k) =>
  p
    .locator('[data-a="' + k + '"]')
    .first()
    .tap()
;(async () => {
  assert(process.env.TEST_ICE, '需要提供带临时凭据的测试 TURN 列表')
  const browsers = await Promise.all(
    [0, 1].map(() => chromium.launch({ executablePath: process.env.CHROMIUM })),
  )
  try {
    const errors = []
    const [a, b] = await Promise.all(
      browsers.map((browser, i) =>
        browser.newPage({
          isMobile: true,
          hasTouch: true,
          viewport: i ? { width: 390, height: 844 } : { width: 844, height: 390 },
        }),
      ),
    )
    for (const p of [a, b]) {
      p.setDefaultTimeout(16000)
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(url)
      await tap(p, 'online')
      await tap(p, 'network')
      if (process.env.TEST_SIGNAL) await p.fill('#server', process.env.TEST_SIGNAL)
      await p.fill('#ice', process.env.TEST_ICE)
      if (p === a) await p.check('#relay')
      await tap(p, 'applyNet')
    }
    await b.evaluate(() => {
      const Native = window.RTCPeerConnection
      window.sessions = []
      window.RTCPeerConnection = class extends Native {
        constructor(config) {
          super(sessions.length ? config : { ...config, iceServers: [], iceTransportPolicy: 'relay' })
          sessions.push(this)
        }
      }
    })
    await tap(a, 'host')
    await a
      .getByText(/信令已连接/)
      .first()
      .waitFor()
    const code = await a.locator('#roomcode').innerText()
    await b.fill('#code', code)
    await tap(b, 'join')
    await b
      .locator('#linkProgress')
      .filter({ hasText: /自动重试/ })
      .waitFor({ timeout: 24000 })
    assert.equal(await b.locator('[data-a=ready]').count(), 0)
    await b
      .locator('#linkProgress')
      .filter({ hasText: /连接成功 · 中继/ })
      .waitFor({ timeout: 26000 })
    await a.locator('[data-a=ready]').waitFor()
    const outcome = await b.evaluate(() =>
      sessions.map((s) => [s.connectionState, s.getConfiguration().iceTransportPolicy]),
    )
    assert.equal(outcome[0][0], 'closed')
    assert.deepEqual(outcome[1], ['connected', 'relay'])
    await tap(b, 'diagnose')
    const log = await b.locator('#netJournal').innerText()
    assert.match(log, /第 2 次连接 · ICE relay/)
    assert.match(log, /实际路径 · 中继/)
    await tap(b, 'close')
    console.log('首轮无 ICE 候选，失败连接已关闭，自动改用真实 TURN 成功')
    await b.context().setOffline(true)
    await b.locator('#linkProgress').filter({ hasText: /离线/ }).waitFor()
    await b.context().setOffline(false)
    await b.locator('[data-a=ready]').waitFor({ timeout: 27000 })
    await tap(b, 'chat')
    await b.fill('#words', '重入验证')
    await tap(b, 'send')
    await tap(a, 'chat')
    await a
      .locator('.messages')
      .filter({ hasText: /重入验证/ })
      .waitFor()
    assert.deepEqual(errors, [])
    console.log('触屏横竖屏双端通过浏览器离线与恢复测试，恢复后可收发消息')
  } finally {
    await Promise.all(browsers.map((b) => b.close()))
  }
})()
