const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    p.setDefaultTimeout(12000)
    const errors = []
    p.on('pageerror', (x) => errors.push(x.message))
    await p.goto(process.argv[2] || 'http://127.0.0.1:3000/')
    const button = (a) => p.locator('[data-a="' + a + '"]').first(),
      click = (a) => button(a).click()
    await click('single')
    const before = await button('slot:3').locator('strong').innerText()
    await button('slot:3').dragTo(button('slot:1'))
    await p.waitForTimeout(320)
    assert.equal(await button('slot:1').locator('strong').innerText(), before)
    await button('pick:8').dragTo(button('slot:3'))
    await p.waitForTimeout(320)
    assert.equal(
      await button('pick:8').locator('strong').innerText(),
      await button('slot:3').locator('strong').innerText(),
    )
    await click('save')
    await click('combo')
    await click('close')
    await click('fight')
    await click('pause')
    await click('cast:0')
    await click('speed')
    await click('speed')
    await click('auto')
    await click('pause')
    await p.locator('.result').waitFor({ timeout: 250000 })
    const result = await p.locator('.result h2').innerText()
    const stats = await p.locator('.resultRow').allInnerTexts()
    await click('records')
    await click('replay:0')
    await p.locator('.arena').waitFor()
    await p.locator('.result').waitFor({ timeout: 250000 })
    assert.equal(await p.locator('.result h2').innerText(), result)
    assert.deepEqual(await p.locator('.resultRow').allInnerTexts(), stats)
    assert.deepEqual(errors, [])
    console.log('拖动换位、替换上阵、暂停、奥义、三倍速、自动、人机结算、录像逐项复核均通过')
  } finally {
    await browser.close()
  }
})()
