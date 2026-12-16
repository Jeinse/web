const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 840 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 80))
    })
    await p.goto(process.argv[2] || 'http://127.0.0.1:3000/')
    const drawings = async () => {
      await p.click('[data-a=gallery]')
      const values = await p.evaluate(async () => {
        const hash = async (img) => {
          await img.decode()
          if (!img.naturalWidth || !img.naturalHeight) throw Error('立绘加载失败')
          const bytes = await (await fetch(img.src)).arrayBuffer()
          return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).join('.')
        }
        const result = []
        for (const button of document.querySelectorAll('.card')) {
          button.click()
          result.push([
            await hash(button.querySelector('img')),
            await hash(document.querySelector('.bio img')),
          ])
          document.querySelector('[data-a=close]').click()
        }
        return result.flat()
      })
      assert.equal(new Set(values).size, 84)
      return values
    }
    const first = await drawings()
    await p.reload()
    assert.deepEqual(await drawings(), first)
    assert.deepEqual(errors, [])
    console.log('全部 42 张头像与 42 张立绘解码成功，刷新后逐张摘要相同')
  } finally {
    await browser.close()
  }
})()
