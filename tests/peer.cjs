const { chromium } = require('playwright'),
  assert = require('assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:3000/',
  local = !!process.env.TEST_SIGNAL,
  boss = process.argv[3] === 'boss'
const c = (p, a) =>
    p
      .locator('[data-a="' + a + '"]')
      .first()
      .click(),
  errors = []
;(async () => {
  const browsers = await Promise.all(
    [0, 1].map(() => chromium.launch({ executablePath: process.env.CHROMIUM })),
  )
  const pages = []
  try {
    for (let i = 0; i < 2; i++) {
      const p = await browsers[i].newPage({ viewport: { width: 1240, height: 780 } })
      pages.push(p)
      p.setDefaultTimeout(12000)
      p.on('pageerror', (e) => {
        errors.push(e.message)
        console.log(i, e.message)
      })
      p.on('console', (m) => {
        if (m.type() === 'error') console.log('browser', i, m.text().slice(0, 150))
      })
      await p.addInitScript(() => {
        window.conns = []
        const Native = RTCPeerConnection
        window.RTCPeerConnection = class extends Native {
          constructor(o) {
            super(o)
            window.conns.push(this)
          }
        }
      })
      await p.goto(url, { waitUntil: 'domcontentloaded' })
      await c(p, 'online')
      {
        await c(p, 'network')
        if (local) await p.fill('#server', process.env.TEST_SIGNAL)
        await p.fill('#ice', process.env.TEST_ICE || '')
        await c(p, 'applyNet')
      }
    }
    const [a, b] = pages
    await c(a, boss ? 'boss' : 'host')
    await a.getByText('信令已连接', { exact: false }).first().waitFor({ timeout: 16500 })
    const code = await a.locator('#roomcode').innerText()
    await b.fill('#code', code)
    await c(b, 'join')
    await b.locator('[data-a=ready]').waitFor({ timeout: 18000 })
    console.log(
      '连接已建立',
      local ? '指定信令' : '公共信令',
      await b.evaluate(() => conns.map((c) => c.connectionState)),
    )
    await c(a, 'chat')
    await a.fill('#words', '山海相逢')
    await c(a, 'send')
    await c(a, 'close')
    await b.waitForTimeout(200)
    await c(b, 'chat')
    assert.match(await b.locator('.messages').innerText(), /山海/)
    await c(b, 'close')
    if (boss) {
      await c(b, 'pick:5')
      await c(b, 'slot:4')
      await c(b, 'pick:6')
      await c(b, 'slot:3')
    }
    await c(a, 'ready')
    await c(b, 'ready')
    await b.locator('.arena').waitFor()
    console.log('已开战')
    await c(b, boss ? 'cast:3' : 'cast:4')
    await a.locator('[data-forecast="' + (boss ? 0 : 1) + '"]').waitFor()
    if (!boss) {
      const prevClock = await b.locator('#counter').innerText()
      const r = await b.locator('[data-unit="0"]').boundingBox()
      await b.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
      await b.mouse.down()
      await b.locator('.detail').waitFor()
      await b.mouse.up()
      await c(a, 'aim:4')
      await c(a, 'cast:2')
      await b.locator('[data-forecast="0"]').waitFor()
      assert(await b.locator('.detail').isVisible())
      assert.notEqual(await b.locator('#counter').innerText(), prevClock)
      await c(b, 'close')
      console.log('客方长按查阅期间正常接收房主指令和时钟')
      for (const p of [a, b]) {
        assert.match(await p.locator('[data-forecast="0"]').innerText(), /先发/)
        assert.match(await p.locator('[data-forecast="1"]').innerText(), /后发/)
      }
    }
    console.log('双方预告与先发提示已同步')
    await a.waitForTimeout(180)
    await c(a, 'auto')
    await c(b, 'auto')
    await c(a, 'speed')
    await c(a, 'speed')
    await b.waitForTimeout(1600)
    if (process.argv[3] === 'reconnect') {
      const count = await b.evaluate(() => {
        conns.at(-1).close()
        return conns.length
      })
      await b.waitForFunction(
        (before) => conns.length > before && conns.at(-1).connectionState === 'connected',
        count,
        { timeout: 27000 },
      )
      console.log('已重新连接')
    }
    await Promise.all(pages.map((p) => p.locator('.result').waitFor({ timeout: 300000 })))
    const results = await Promise.all(
      pages.map((p) =>
        p.evaluate(() => {
          let t = JSON.parse(localStorage.getItem('jz:tapes'))[0]
          return [t.seed, t.result, t.orders.length, t.winner, t.side]
        }),
      ),
    )
    console.log('双方结果', results)
    assert.deepEqual(results[0].slice(0, 4), results[1].slice(0, 4))
    assert.equal(results[0][4], 0)
    assert.equal(results[1][4], boss ? 0 : 1)
    await c(b, 'again')
    await a.locator('#roomcode').waitFor()
    await b.locator('#roomcode').waitFor()
    assert(!errors.length)
    console.log('回房成功')
  } catch (e) {
    for (let p of pages) console.log((await p.locator('body').innerText()).slice(-370))
    throw e
  } finally {
    await Promise.all(browsers.map((b) => b.close()))
  }
})()
