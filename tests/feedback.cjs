const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const url = process.argv[2] || 'http://127.0.0.1:3000/'
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  try {
    const p = await browser.newPage({ viewport: { width: 1190, height: 760 } })
    p.setDefaultTimeout(11000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.goto(url)
    const by = (a) => p.locator('[data-a="' + a + '"]').first()
    const click = (a) => by(a).click()
    const search = (q) => p.fill('[data-search]', q)
    await click('gallery')
    assert.equal(await p.locator('[data-search]').count(), 1)
    for (const q of ['冰若云', '冰云', '冰', 'BRY', 'bRy', 'bingruoyun']) {
      await search(q)
      assert.ok(await by('pick:0').isVisible())
    }
    await search('ZYC')
    assert.equal(await p.locator('.card:visible').count(), 2)
    await search('找不到')
    await p.locator('.noMatches').waitFor()
    await click('erase')
    await click('pick:1')
    await p.locator('[data-term=守护]').first().hover()
    await p.getByText(/替队友分担35%/).waitFor()
    await p.locator('[data-term=回能]').first().click()
    await p.locator('#termTip').getByText(/回能/).waitFor()
    await click('close')
    await click('home')
    await click('trials')
    await click('trial:沙盒')
    const positions = () => p.locator('.slot strong').allInnerTexts()
    const initial = await positions()
    await search('brY')
    await click('pick:0')
    await click('erase')
    assert.deepEqual(await positions(), initial)
    await click('slot:3')
    assert.match(await by('slot:3').locator('small').innerText(), /1 位/)
    await click('sequence')
    await p.locator('.guideOrder').waitFor()
    await click('close')
    await click('enemy')
    await click('clear')
    for (const [id, pos] of [
      [0, 4],
      [1, 3],
      [4, 1],
      [3, 8],
    ]) {
      await click('pick:' + id)
      await click('slot:' + pos)
    }
    await click('fight')
    await p.locator('[data-forecast="1"]').waitFor()
    const first = Date.now()
    const actor = await p.locator('[data-forecast="1"]').getAttribute('data-a')
    await click('target:2')
    await click(actor)
    assert.equal(await p.locator('.foePick').count(), 1)
    assert.equal(await p.locator('.ownPick').count(), 1)
    await click('pause')
    const t = await p.locator('#counter').innerText()
    await p.waitForTimeout(450)
    assert.equal(await p.locator('#counter').innerText(), t)
    await click('pause')
    await p.locator('[data-phase=反制]').waitFor({ timeout: 22000 })
    const second = Date.now()
    assert.ok(second - first > 9600)
    await p.waitForTimeout(900)
    await click('cast:2')
    await p.locator('[data-forecast="0"] .outcome').getByText(/先发/).waitFor()
    const lockedEnergy = await p.locator('.banner.side0 .energy').innerText()
    await p.locator('[data-phase=锁定]').waitFor()
    const third = Date.now()
    assert.ok(third - second >= 4550)
    assert.equal(await p.locator('.banner.side0 .energy').innerText(), lockedEnergy)
    await p.locator('[data-cue=奥义]').waitFor()
    await p.locator('[data-forecast="1"] .failure').waitFor({ timeout: 19000 })
    await p.locator('[data-phase=决策]').waitFor({ timeout: 18000 })
    await click('pause')
    await click('logs')
    assert.match(await p.locator('.content').innerText(), /被打断/)
    assert.deepEqual(errors, [])
    console.log(
      '搜索与术语、切换站位、双选标识、暂停与实速反制通过。首次决策（含暂停）和反制分别用时',
      second - first,
      third - second,
      '毫秒',
    )
    await click('close')
    await click('quit')
    await click('home')
    await click('trials')
    await click('trial:沙盒')
    await click('diff:0')
    await click('enemy')
    await click('clear')
    for (const [id, pos] of [
      [0, 4],
      [1, 3],
      [2, 1],
      [3, 8],
    ]) {
      await click('pick:' + id)
      await click('slot:' + pos)
    }
    await click('fight')
    await click('target:5')
    await click('cast:0')
    const original = Number(await p.locator('[data-unit="5"]').getAttribute('data-hp'))
    // 只观察画面状态，在真实计时中记录每次出手与命中。
    await p.evaluate(() => {
      window.eventsSeen = []
      const observer = new MutationObserver(() => {
        const a = document.querySelector('.arena')
        if (!a || !a.dataset.cue) return
        const dest = a.querySelector('[data-unit="5"]')
        const line = [a.dataset.cue, Number(a.dataset.actor), Number(dest?.dataset.hp)]
        const last = window.eventsSeen.at(-1)
        if (!last || line.some((v, i) => v !== last[i]))
          window.eventsSeen.push([
            ...line,
            performance.now(),
            dest?.dataset.pose,
            dest?.querySelector('.reaction').style.transform,
            dest?.closest('[data-cell]').dataset.cell,
            a.querySelector('.hitText')?.textContent,
          ])
        if (a.dataset.cue === '普攻') observer.disconnect()
      })
      observer.observe(document.querySelector('#app'), {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-cue', 'data-actor', 'data-hp'],
      })
    })
    await click('confirm')
    await p.waitForFunction(() => window.eventsSeen.at(-1)?.[0] === '普攻', undefined, { timeout: 24000 })
    const observed = await p.evaluate(() => window.eventsSeen)
    assert.equal(observed[0][0], '奥义')
    assert.equal(observed[0][2], original)
    const launches = observed.filter(
      (event, i) => i === 0 || event[0] !== observed[i - 1][0] || event[1] !== observed[i - 1][1],
    )
    assert.deepEqual(
      launches.filter((e) => e[0] === '追打').map((e) => e[1]),
      [1, 2, 3, 0],
    )
    const hitEvents = observed.filter((e, i) => i > 0 && e[2] < observed[i - 1][2])
    assert.equal(hitEvents.length, 5)
    assert.deepEqual(
      hitEvents.map((e) => e[4]),
      ['大浮空', '小浮空', '倒地', '击退', '大浮空'],
    )
    assert.deepEqual(
      launches.slice(1, 5).map((e) => e[4]),
      ['大浮空', '小浮空', '倒地', '击退'],
    )
    assert(launches.slice(1, 5).every((e) => e[5] && e[5].includes('rotate')))
    assert.equal(new Set(observed.map((e) => e[6])).size, 1)
    assert.equal(launches[5][4], '待机')
    assert.equal(launches[5][5], '')
    console.log('实测受击姿态', hitEvents.map((e) => e[4]).join(' → '), '，连击后原位待机')

    for (let i = 0; i < 5; i++) {
      assert.ok(hitEvents[i][7]?.includes(String((i ? hitEvents[i - 1][2] : original) - hitEvents[i][2])))
      assert.ok(hitEvents[i][3] > launches[i][3] + 220)
      assert.ok(launches[i + 1][3] > hitEvents[i][3])
    }
    assert.deepEqual(errors, [])
    console.log(
      '五次命中各自扣血。四次追打至下一次出手的间隔为',
      launches.slice(1, 5).map((l, i) => Math.round(launches[i + 2][3] - l[3])),
      '毫秒',
    )
  } finally {
    await browser.close()
  }
})()
