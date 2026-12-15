import { $ } from '../ui/common'
import type { Battle } from '../battle/engine'
import { cast } from '../characters'
export function animate(s: Battle, ms: number, reduced: boolean) {
  const root = $('.arena')
  if (!root || reduced) return
  const events = s.events.filter((e) => e.art || e.amount || e.chain)
  let seq = 0
  const slice = Math.min(180, (ms * 0.8) / Math.max(1, events.length))
  const unit = (id?: number) => root.querySelector<HTMLElement>('[data-unit="' + id + '"]')
  for (const ev of events) {
    const delay = seq++ * slice
    const actor = unit(ev.actor),
      dest = unit(ev.to)
    if (!actor && !dest) continue
    const box = (dest || actor)!.getBoundingClientRect()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    function burst(className: string, text: string, left: number, top: number, to: string, duration: number) {
      const el = document.createElement('div')
      el.className = className
      el.textContent = text
      el.style.left = left + 'px'
      el.style.top = top + 'px'
      root.append(el)
      el.animate(
        [
          { opacity: 0, transform: 'translate(-50%,-50%) scale(.5)' },
          { opacity: 1, offset: 0.2, transform: 'translate(-50%,-50%) scale(1.1)' },
          { opacity: 1, offset: 0.63 },
          { opacity: 0, transform: to },
        ],
        { delay, duration, fill: 'both' },
      )
    }
    if (ev.art || ev.chain) {
      burst(
        'spell',
        ev.chain ? ev.chain + ' 连击' : cast[s.units[ev.actor!].id].arc.name,
        innerWidth * 0.5,
        innerHeight * (ev.chain ? 0.55 : 0.28),
        'translate(-50%,-100%)',
        Math.min(ms * 0.75, 680),
      )
    }
    if (ev.amount) {
      if (actor && ev.amount > 0) {
        const a = actor.getBoundingClientRect(),
          dx = x - a.x - a.width / 2,
          dy = y - a.y - a.height / 2
        actor.animate(
          [
            { transform: 'none' },
            {
              transform: 'translate(' + dx * 0.15 + 'px,' + dy * 0.16 + 'px)',
              filter: 'brightness(1.6) drop-shadow(-8px 0 4px #ffe396)',
            },
            { transform: 'none' },
          ],
          { duration: Math.min(ms * 0.35, 320), delay },
        )
        const ray = document.createElement('i')
        ray.className = 'ray'
        ray.style.cssText =
          'left:' +
          (x - dx) +
          'px;top:' +
          (y - dy) +
          'px;width:' +
          Math.hypot(dx, dy) +
          'px;rotate:' +
          Math.atan2(dy, dx) +
          'rad'
        root.append(ray)
        ray.animate(
          [
            { opacity: 0, scale: '0 1' },
            { opacity: 1, scale: '1 1' },
            { opacity: 0, scale: '1 .2' },
          ],
          { delay, duration: Math.min(245, ms * 0.32), fill: 'both' },
        )
      }
      burst(
        'number ' + (ev.amount < 0 ? 'heal' : ev.crit ? 'crit' : ''),
        (ev.amount < 0 ? '+' : ev.crit ? '暴击 −' : '−') + Math.abs(ev.amount),
        x,
        y - 15,
        'translate(-50%,-170%)',
        Math.min(620, ms * 0.57),
      )
      for (let j = 0; j < 6; j++)
        burst('particle', '', x, y, 'translate(' + Math.cos(j) * 52 + 'px,' + Math.sin(j) * 52 + 'px)', 260)
      if (ev.crit)
        $('.fields').animate(
          [
            { transform: 'translateX(0)' },
            { transform: 'translateX(4px)' },
            { transform: 'translateX(-4px)' },
            { transform: 'none' },
          ],
          { delay, duration: 160 },
        )
    }
  }
}
let context: AudioContext | undefined
let pulse = 0
export function tune(enabled: boolean) {
  if (!enabled) {
    clearInterval(pulse)
    pulse = 0
    context?.suspend()
    return
  }
  if (!window.AudioContext) return
  context ??= new AudioContext()
  context.resume().catch(() => {})
  let beat = 0
  if (!pulse)
    pulse = window.setInterval(() => {
      const notes = [0, 7, 12, 14, 16, 14, 12, 7, 5, 9, 12, 17, 16, 12, 9, 7]
      tone(146.83 * 2 ** (notes[beat++ % 16] / 12), 1.45, 0.027)
    }, 510)
}
export function tone(freq = 520, time = 0.16, volume = 0.05) {
  if (!context || context.state !== 'running') return
  const osc = context.createOscillator(),
    gain = context.createGain(),
    t = context.currentTime
  osc.frequency.value = freq
  osc.type = 'sine'
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.018)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + time)
  osc.connect(gain).connect(context.destination)
  osc.start()
  osc.stop(t + time + 0.1)
}
