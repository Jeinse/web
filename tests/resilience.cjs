// 只注入故障，成功判断要求公共信令、真实 DataChannel 与可观测的 TURN 候选对。
const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:3000/'
const tap = (p, k) =>
  p
    .locator('[data-a="' + k + '"]')
    .first()
    .click()
;(async () => {
  const browsers = await Promise.all(
    [0, 1].map(() => chromium.launch({ executablePath: process.env.CHROMIUM })),
  )
  const errors = []
  try {
    const pages = await Promise.all(
      browsers.map((b) => b.newPage({ viewport: { width: 1160, height: 720 } })),
    )
    const [a, b] = pages
    let requests = 0,
      block = 3
    await b.routeWebSocket(/\/peerjs\?/, (ws) => {
      if (++requests > block) ws.connectToServer()
    })
    for (const p of pages) {
      p.setDefaultTimeout(13000)
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(url)
      await tap(p, 'online')
      await tap(p, 'network')
      if (process.env.TEST_SIGNAL) await p.fill('#server', process.env.TEST_SIGNAL)
      await p.fill('#ice', process.env.TEST_ICE || '')
      await tap(p, 'applyNet')
    }
    await tap(a, 'host')
    await a
      .getByText(/信令已连接/)
      .first()
      .waitFor()
    const code = await a.locator('#roomcode').innerText()
    await b.fill('#code', code)
    await tap(b, 'join')
    await b
      .getByText(/已停止自动重试/)
      .first()
      .waitFor({ timeout: 45000 })
    assert.equal(requests, 3)
    assert.equal(await b.locator('[data-a=ready]').count(), 0)
    await tap(b, 'diagnose')
    const journal = await b.locator('#netJournal').innerText()
    assert.match(journal, /信令连接超时/)
    assert(!journal.includes(code))
    await tap(b, 'close')
    await tap(b, 'retryNet')
    await b.locator('[data-a=ready]').waitFor({ timeout: 21000 })
    assert.equal(requests, 4)
    console.log('信令超时后恰好重试两次，手动重连通过')
    for (const p of pages) {
      await tap(p, 'diagnose')
      await p
        .locator('#netJournal')
        .getByText(/实际路径/)
        .or(p.locator('#netJournal').filter({ hasText: /实际路径/ }))
        .first()
        .waitFor()
      const report = await p.locator('#netJournal').innerText()
      assert.match(report, /SDP stable/)
      assert.match(report, /DataChannel 已打开/)
      if (process.env.TEST_ICE) assert.match(report, /实际路径 · 中继/)
      assert(!report.includes(code) && !/\b\d+\.\d+\.\d+\.\d+\b|[a-z]+:[\w.]+:\d+|candidate:/.test(report))
      for (const conf of JSON.parse(process.env.TEST_ICE || '[]'))
        if (conf.credential) assert(!report.includes(conf.credential))
      await tap(p, 'close')
    }
    await tap(a, 'exitRoom')
    await b
      .locator('#toast')
      .filter({ hasText: /房主已退出/ })
      .waitFor()
    console.log('双端选路统计与脱敏检查、房主正常退出通过')
    await tap(b, 'online')
    await tap(a, 'host')
    await a
      .getByText(/信令已连接/)
      .first()
      .waitFor()
    const next = await a.locator('#roomcode').innerText()
    block = 5
    await b.fill('#code', next)
    await tap(b, 'join')
    await b.locator('[data-a=ready]').waitFor({ timeout: 35000 })
    await tap(b, 'diagnose')
    if (process.env.TEST_ICE) assert.match(await b.locator('#netJournal').innerText(), /ICE relay/)
    await tap(b, 'close')
    console.log('退出后可加入新房，首轮超时后通过新连接自动恢复')
    await a.close()
    await b
      .locator('#linkProgress')
      .filter({ hasText: /自动重试|已停止|找不到房间/ })
      .waitFor({ timeout: 26000 })
    await tap(b, 'exitRoom')
    assert.equal(await b.inputValue('#code'), next)
    await b.waitForTimeout(2200)
    assert(await b.locator('#code').isVisible())
    assert.deepEqual(errors, [])
    console.log('房主异常关闭后客方得到提示，退出后旧异步回调不再生效')
  } finally {
    await Promise.all(browsers.map((b) => b.close()))
  }
})()
