export const holdTime = 550
const tolerance = 11
type Press = {
  pointer: number
  x: number
  y: number
  el: HTMLElement
  timer: number
  consume: boolean
}

// 只吞掉本次手势产生的合成 click。新的按下（包括弹层关闭按钮）立即解除保护。
export function bindPress(open: (unit?: string, skill?: string) => void) {
  const selector = '[data-unit],[data-hold]'
  let press: Press | undefined, swallow: number | undefined
  const cancel = () => {
    if (!press) return
    clearTimeout(press.timer)
    press.el.classList.remove('pressing')
    press.consume = true
  }
  const reset = () => {
    cancel()
    press = undefined
    swallow = undefined
  }
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary) {
        cancel()
        return
      }
      reset()
      const target = e.target as HTMLElement
      const el = target.closest<HTMLElement>(selector)
      if (!el || e.button !== 0 || target.closest('[data-term]')) return
      const { unit, hold: skill, a: action } = el.dataset
      const p: Press = {
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        el,
        consume: false,
        timer: 0,
      }
      press = p
      // 在异步释放捕获的浏览器中仍由 document 接管松手和取消事件。
      if (e.isTrusted && el.hasPointerCapture?.(e.pointerId) === false) el.setPointerCapture(e.pointerId)
      el.classList.add('pressing')
      p.timer = window.setTimeout(() => {
        if (press !== p || p.consume) return
        cancel()
        // 房主快照或阶段切换可能刚好重绘整个战场，按稳定编号复查同一个目标。
        const current = document.elementFromPoint(p.x, p.y)?.closest<HTMLElement>(selector)
        if (
          !current ||
          current.dataset.unit !== unit ||
          current.dataset.hold !== skill ||
          current.dataset.a !== action
        )
          return
        open(unit, skill)
      }, holdTime)
    },
    true,
  )
  const check = (e: PointerEvent) => {
    if (press?.pointer === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > tolerance)
      cancel()
  }
  document.addEventListener('pointermove', check, true)
  const end = (e: PointerEvent) => {
    if (!press || press.pointer !== e.pointerId) return
    check(e)
    if (press.consume || e.type === 'pointercancel') {
      swallow = e.pointerId
      if (e.cancelable) e.preventDefault()
    }
    cancel()
    press = undefined
  }
  document.addEventListener('pointerup', end, true)
  document.addEventListener('pointercancel', end, true)
  window.addEventListener(
    'click',
    (e) => {
      if (swallow === undefined || e.detail === 0) return
      if (!('pointerId' in e) || e.pointerId === swallow || e.pointerId === -1) {
        swallow = undefined
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  document.addEventListener(
    'contextmenu',
    (e) => {
      if (press || (e.target as HTMLElement).closest(selector)) e.preventDefault()
    },
    true,
  )
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', reset)
}
