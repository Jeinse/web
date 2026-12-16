const { chromium } = require('playwright'),
  assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  try {
    for (const mobile of [false, true]) {
      const p = await browser.newPage({
        isMobile: mobile,
        hasTouch: mobile,
        viewport: mobile ? { width: 844, height: 390 } : { width: 1250, height: 820 },
      })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.setDefaultTimeout(4500)
      const key = (a) => p.locator('[data-a="' + a + '"]').first()
      const click = (a) => (mobile ? key(a).tap() : key(a).click())
      const press = async (a, ms, move = 0, cancel = false) => {
        const r = await key(a).boundingBox(),
          x = r.x + r.width * 0.48,
          y = r.y + r.height * 0.58
        if (mobile) {
          const s = await p.context().newCDPSession(p)
          const touch = (type, dx = 0) =>
            s.send('Input.dispatchTouchEvent', {
              type,
              touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x: x + dx, y }],
            })
          await touch('touchStart')
          if (move) await touch('touchMove', move)
          await p.waitForTimeout(ms)
          await touch(cancel ? 'touchCancel' : 'touchEnd')
          await s.detach()
        } else {
          await p.mouse.move(x, y)
          await p.mouse.down()
          if (move) await p.mouse.move(x + move, y)
          await p.waitForTimeout(ms)
          await p.mouse.up()
        }
      }
      await p.goto(process.argv[2] || 'http://127.0.0.1:3000/')
      await click('single')
      await click('fight')
      await click('pause')
      const selected = () =>
        p.locator('.ownPick,.foePick').evaluateAll((all) => all.map((e) => Number(e.dataset.unit)).sort())
      for (const i of [0, 4]) {
        for (let j = 0; j < 3; j++) await click('target:' + i)
        if (!mobile) await key('target:' + i).dblclick()
      }
      assert.deepEqual(await selected(), [0, 4])
      const modal = p.locator('[role=dialog]')
      assert.equal(await modal.count(), 0)
      await press('target:1', 210)
      assert.deepEqual(await selected(), [1, 4])
      await press('target:5', 680, 23)
      if (mobile) await press('target:5', 240, 0, true)
      await p.waitForTimeout(360)
      assert.equal(await modal.count(), 0)
      assert.deepEqual(await selected(), [1, 4])
      assert(
        await key('target:5').evaluate(
          (el) => !el.dispatchEvent(new MouseEvent('contextmenu', { cancelable: true, bubbles: true })),
        ),
      )
      for (const i of [0, 5]) {
        const name = await key('target:' + i)
          .locator('.health b')
          .innerText()
        await press('target:' + i, 630, 3)
        await p.locator('.detail').waitFor()
        assert((await modal.innerText()).includes(name))
        assert.deepEqual(await selected(), [1, 4])
        await click('close')
        assert.equal(await modal.count(), 0)
      }
      await press('cast:0', 650)
      assert.match(await modal.innerText(), /技能详情/)
      await click('close')
      await click('target:6')
      assert.deepEqual(await selected(), [1, 6])
      assert.deepEqual(errors, [])
      console.log(
        mobile ? '触屏' : '鼠标',
        '单选、连点、短按、移出、菜单阻止、长按敌我图鉴与技能、关闭后切换通过',
      )
      await p.close()
    }
  } finally {
    await browser.close()
  }
})()
