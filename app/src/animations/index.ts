import { reactions, poseAt, type Tracks } from './reactions'
import { type Battle, type Event } from '../battle/engine'
import { cast } from '../characters'
import { chains, copy } from '../core/config'
import { isControl, isBad, type Status } from '../effects/status'
import { battler, buffsUI } from '../ui/arena'
import { sequence, motionKind, visualTarget, type Clip, type Timeline } from './timeline'

const glow = ['#ff925a', '#71ffbe', '#cf9aff', '#ffcf73', '#75e0ff']
const center = (el: Element) => {
  const box = el.getBoundingClientRect()
  return { x: box.left + box.width / 2, y: box.top + box.height * 0.56 }
}
type Point = { x: number; y: number }
const move = (x: number, y: number) => 'translate3d(' + x + 'px,' + y + 'px,0)'

// 所有关键帧与血条均读取同一个演出时钟。移动只作用于立绘，不移动九宫格或命中区域。
export class Presentation {
  readonly timeline: Timeline
  readonly view: Battle
  private index = -1
  private consumed = 0
  private playing: { anim: Animation; start: number }[] = []
  private tracks: Tracks
  private reduced: boolean
  constructor(
    private root: HTMLElement,
    before: Battle,
    private after: Battle,
    reduced: boolean,
  ) {
    this.timeline = sequence(after.events)
    this.tracks = this.makeTracks()
    this.view = copy(before)
    this.reduced = reduced
  }
  private layout = ''
  private makeTracks() {
    this.layout = innerWidth + 'x' + innerHeight
    return reactions(this.timeline, this.after, (from, to) => {
      const a = this.unit(from),
        b = this.unit(to)
      if (!a || !b || a === b) return
      const start = center(a),
        end = center(b)
      const dx = end.x - start.x,
        dy = end.y - start.y,
        length = Math.hypot(dx, dy)
      if (!length) return
      return { x: dx / length, y: dy / length }
    })
  }
  private unit(id?: number) {
    return this.root.querySelector<HTMLElement>('[data-unit="' + id + '"]')
  }
  private position(el: HTMLElement, ms: number) {
    const base = center(el)
    if (this.reduced) return base
    const { frame } = poseAt(this.tracks.get(Number(el.dataset.unit)), ms)
    return { x: base.x + el.offsetWidth * frame.x, y: base.y + el.offsetHeight * frame.y }
  }
  // 受击层跨越整条时间线，单个出手片段清理只影响外层冲刺和一次性特效。
  private moveTargets(ms: number) {
    for (const [id, track] of this.tracks) {
      const el = this.unit(id)
      if (!el) continue
      const layer = el.querySelector<HTMLElement>('.sprite:not(.echo) .reaction')!
      const { pose, frame: f } = poseAt(track, ms)
      if (el.dataset.pose !== pose) el.dataset.pose = pose
      // 血条随抛起高度抬升，受击标记与选中热区仍留在原格。
      const health = el.querySelector<HTMLElement>('.health')!
      health.style.top = !this.reduced && f.y < 0 ? 2 + 100 * f.y + '%' : ''
      if (pose === '待机' || this.reduced) layer.style.transform = ''
      else
        layer.style.transform =
          'translate3d(' +
          100 * f.x +
          '%,' +
          100 * f.y +
          '%,0) rotate(' +
          f.tilt +
          'deg) scale(' +
          f.size +
          ')'
    }
  }
  private tagPosition(el: HTMLElement) {
    const p = center(el)
    const sign = el.closest('.side1') ? 1 : -1
    return {
      x: Math.max(38, Math.min(innerWidth - 38, p.x + sign * el.offsetWidth * 0.32)),
      y: p.y + el.offsetHeight * 0.19,
    }
  }
  private get message() {
    return this.root.querySelector<HTMLElement>('.actionText')!
  }
  private setFlag(el: HTMLElement | undefined | null, css: string, text: string) {
    if (!el) return
    el.classList.add(css)
    el.querySelector('.stateFlag')!.textContent = text
  }
  private track(el: HTMLElement, keys: Keyframe[], duration: number, start = 0) {
    const anim = el.animate(keys, { duration, fill: 'both', easing: 'linear' })
    anim.pause()
    this.playing.push({ anim, start })
  }
  private fx(cls: string, p: Point, content = '', color = '#ffda8b') {
    const el = document.createElement('i')
    el.className = 'sceneFx ' + cls
    el.textContent = content
    el.style.left = p.x + 'px'
    el.style.top = p.y + 'px'
    el.style.setProperty('--fx', color)
    this.root.append(el)
    return el
  }
  private float(text: string, p: Point, color: string, start: number, duration: number, style = 'hitText') {
    const el = this.fx(style, p, text, color)
    this.track(
      el,
      [
        { opacity: 0, transform: 'translate(-50%,-35%) scale(.72)' },
        { opacity: 1, offset: 0.18, transform: 'translate(-50%,-66%) scale(1.12)' },
        { opacity: 1, offset: 0.65, transform: 'translate(-50%,-90%)' },
        { opacity: 0, transform: 'translate(-50%,-140%)' },
      ],
      duration,
      start,
    )
  }
  private impact(p: Point, color: string, offset: number, critical = false, healing = false, area = false) {
    if (this.reduced) return
    const radius = area ? 2.45 : critical ? 1.8 : 1.22
    this.track(
      this.fx('shock', p, '', color),
      [
        { opacity: 0, transform: 'translate(-50%,-50%) scale(.1)' },
        { opacity: 1, offset: 0.15 },
        { opacity: 0, transform: 'translate(-50%,-50%) scale(' + radius + ')' },
      ],
      360,
      offset,
    )
    if (!healing)
      this.track(
        this.fx('cut', p, '', color),
        [
          { opacity: 0.2, transform: 'translate(-50%,-50%) rotate(-36deg) scaleX(.04)' },
          { opacity: 1, offset: 0.34 },
          { opacity: 0, transform: 'translate(-50%,-50%) rotate(-36deg) scaleX(1.27)' },
        ],
        260,
        offset,
      )
    const count = critical ? 10 : 6
    for (let j = 0; j < count; j++) {
      const angle = (2 * Math.PI * j) / count
      const particle = this.fx(healing ? 'star' : 'fleck', p, healing ? '+' : '', color)
      this.track(
        particle,
        [
          { opacity: 0, transform: 'none' },
          { opacity: 1, offset: 0.1 },
          {
            opacity: 0,
            transform:
              move(Math.sin(angle) * 46, healing ? -30 - j * 10 : Math.cos(angle) * 39) + ' rotate(120deg)',
          },
        ],
        435,
        offset,
      )
    }
  }
  private lunge(actor: HTMLElement, dest: HTMLElement, c: Clip, color: string) {
    const from = center(actor),
      to = this.position(dest, c.start + c.contact),
      dx = to.x - from.x,
      dy = to.y - from.y
    const reach = Math.max(0.55, 1 - Math.min(58, dest.offsetWidth * 0.32) / Math.max(1, Math.hypot(dx, dy)))
    const sign = Math.sign(dx) || 1
    const sprite = actor.querySelector<HTMLElement>('.sprite')!
    const k = [
      { transform: 'none', filter: 'brightness(1)' },
      {
        offset: 0.22,
        transform: move(-dx * 0.065, -dy * 0.065 + 3) + ' scale(.96) rotate(' + -6 * sign + 'deg)',
        filter: 'brightness(1.23)',
        easing: 'cubic-bezier(.6,.02,.9,.6)',
      },
      {
        offset: c.contact / c.duration,
        transform: move(dx * reach, dy * reach) + ' scale(1.11) rotate(' + sign * 7 + 'deg)',
        filter: 'brightness(1.38) drop-shadow(0 0 7px ' + color + ')',
      },
      {
        offset: c.contact / c.duration + 0.075,
        transform: move(dx * reach, dy * reach) + ' scale(1.09) rotate(' + sign * 4 + 'deg)',
        easing: 'cubic-bezier(.15,.7,.24,.96)',
      },
      { offset: 0.86, transform: move(-dx * 0.014, -dy * 0.014) + ' scale(.98)', filter: 'brightness(1)' },
      { transform: 'none' },
    ]
    this.track(sprite, k, c.duration)
    if (!this.reduced) {
      const echo = sprite.cloneNode(true) as HTMLElement
      echo.classList.add('echo')
      actor.append(echo)
      this.track(
        echo,
        [
          { opacity: 0, transform: 'none' },
          { opacity: 0.36, offset: 0.22, transform: move(dx * 0.1, dy * 0.1) },
          { opacity: 0, transform: move(dx * reach, dy * reach) },
        ],
        c.contact * 0.64,
        c.contact * 0.57,
      )
    }
  }
  private cast(actor: HTMLElement, dest: HTMLElement, c: Clip, color: string) {
    const a = center(actor),
      b = this.position(dest, c.start + c.contact),
      dx = b.x - a.x,
      dy = b.y - a.y
    const sprite = actor.querySelector<HTMLElement>('.sprite')!
    this.track(
      sprite,
      [
        { transform: 'none' },
        {
          transform: 'translateY(-11%) scale(1.09)',
          filter: 'brightness(1.22) drop-shadow(0 0 9px ' + color + ')',
          offset: 0.29,
        },
        { transform: 'translateY(-4%)', offset: 0.58 },
        { transform: 'none' },
      ],
      c.duration,
    )
    this.track(
      this.fx('sigil', a, '', color),
      [
        { opacity: 0, transform: 'translate(-50%,-50%) scale(.1)' },
        { opacity: 0.9, offset: 0.65 },
        { opacity: 0, transform: 'translate(-50%,-50%) scale(1.3) rotate(135deg)' },
      ],
      c.contact,
    )
    if (actor === dest) return
    const dir = ' rotate(' + Math.atan2(dy, dx) + 'rad)'
    this.track(
      this.fx('bolt', a, '', color),
      [
        { opacity: 0, transform: move(0, 0) + dir + ' scale(.1)' },
        { opacity: 1, offset: 0.22 },
        { opacity: 1, offset: 0.93 },
        { opacity: 0, transform: move(dx, dy) + dir + ' scale(1.1)' },
      ],
      c.contact * 0.6,
      c.contact * 0.4,
    )
  }
  private start(c: Clip) {
    const e = c.lead,
      kind = motionKind(c, this.after),
      actor = this.unit(e.actor),
      dest = this.unit(visualTarget(c)),
      u = this.after.units[e.actor ?? -1]
    const color = kind === '治疗' ? '#61ffb2' : u ? glow[cast[u.id].el] : '#ffe9a6'
    if (u && (c.cue === '奥义' || c.cue === '打断')) {
      const flag = this.root.querySelector<HTMLElement>('[data-forecast="' + u.side + '"] .outcome')
      if (flag) {
        flag.textContent = c.cue === '奥义' ? '释放成功' : '已打断'
        flag.classList.add(c.cue === '奥义' ? 'success' : 'failure')
      }
      actor?.classList.remove('preparing')
    }
    this.root.dataset.cue = c.cue
    this.root.dataset.motion = kind
    this.root.dataset.actor = String(e.actor ?? '')
    this.message.textContent =
      (e.chain
        ? e.chain + ' 连 · '
        : c.cue === '奥义'
          ? '释放成功 · '
          : c.cue === '遗技'
            ? '阵亡被动 · '
            : c.cue === '普攻'
              ? '普攻 · '
              : '') + e.text
    const display = this.root.querySelector<HTMLElement>('.upNext')!
    display.textContent = e.chain ? '第 ' + (e.chain - 1) + ' 段追打' : c.cue
    if (c.cue === '回合结束') {
      this.float(
        '第 ' + this.after.round + ' 回合结束',
        { x: innerWidth * 0.5, y: innerHeight * 0.46 },
        '#ffdf99',
        0,
        c.duration * 0.88,
        'ribbon',
      )
      return
    }
    if (!actor) return
    if (kind === '退场') {
      this.setFlag(actor, 'dying', c.cue)
      const pic = actor.querySelector<HTMLElement>('.sprite')!
      this.float(c.cue, this.position(actor, c.start), '#ffe6d2', 20, c.duration * 0.94, 'outText')
      this.track(
        pic,
        [
          { opacity: 1 },
          { opacity: 1, offset: 0.17, filter: 'grayscale(1)' },
          {
            opacity: 0,
            filter: 'grayscale(1) brightness(.48)',
            transform: this.reduced ? 'none' : 'translateY(6%) scale(.87)',
          },
        ],
        c.duration * 0.91,
      )
      return
    }
    if (kind === '复苏') {
      this.setFlag(actor, 'reviving', '复活')
      return
    }
    if (c.cue === '打断') {
      this.setFlag(actor, 'interrupted', '打断')
      this.float('打断', center(actor), '#ffafa0', 0, 990)
      return
    }
    if (kind === '提示' || c.cue === '遗技') return
    this.setFlag(
      actor,
      'perform',
      e.chain ? e.chain + ' 连' : c.cue === '奥义' ? '施放' : c.cue === '濒危' ? '濒危' : '出手',
    )
    actor.style.setProperty('--aura', color)
    if (e.chain && dest)
      this.float(
        chains[e.input!],
        this.tagPosition(dest),
        '#ffe4a0',
        0,
        Math.round(c.contact * 0.91),
        'tagText',
      )
    if (!this.reduced && dest) {
      if (kind === '突进' && actor !== dest) this.lunge(actor, dest, c, color)
      else this.cast(actor, dest, c, color)
    }
    if (e.energy !== undefined) {
      const board = this.root.querySelector('.banner.side' + u.side)!
      board.querySelector('.energy')!.textContent = String(e.energy)
      board.querySelector<HTMLElement>('.bar i')!.style.width = e.energy + '%'
    }
  }
  private hit(c: Clip, e: Event, at: number) {
    if (e.to === undefined) return
    const id = e.to
    if (e.visual === '召唤') {
      const v = { ...copy(this.after.units[id]), hp: e.hp!, buffs: {} }
      this.view.units[id] = v
      const cell = this.root.querySelector<HTMLElement>('[data-cell="' + v.side + '-' + v.pos + '"]')!
      cell.innerHTML = battler(v, this.view)
    }
    const t = this.view.units[id],
      el = this.unit(id)
    if (!el || !t) return
    if (e.hp !== undefined) {
      t.hp = e.hp
      el.querySelector<HTMLElement>('.health i')!.style.width = Math.ceil((100 * e.hp) / t.max) + '%'
      el.dataset.hp = String(t.hp)
    }
    if (e.shield !== undefined) {
      if (e.shield && t.buffs.护盾) t.buffs.护盾.value = e.shield
      if (!e.shield) delete t.buffs.护盾
    }
    if (e.status && isControl(e.status)) {
      for (const k of Object.keys(t.buffs) as Status[]) if (isControl(k)) delete t.buffs[k]
    }
    if (e.status && e.value) t.buffs[e.status] = copy(e.value)
    if (e.cue === '复活') t.buffs = {}
    if (e.visual === '替身') delete t.buffs.替身
    if (e.visual === '净化' || e.visual === '驱散')
      for (const k of Object.keys(t.buffs) as Status[])
        if (k !== '清醒' && isBad(k) === (e.visual === '净化')) delete t.buffs[k]
    el.querySelector('.buffs')!.innerHTML = buffsUI(t, this.view.round)
    el.classList.toggle('rooted', !!t.buffs.定身)
    const dest = this.position(el, c.start + at)
    const healing = (e.amount || 0) < 0
    const color = healing
      ? '#73ffb9'
      : e.crit
        ? '#ffae5d'
        : e.actor !== undefined
          ? glow[cast[this.after.units[e.actor].id].el]
          : '#fff1a0'
    if (e.output !== undefined) {
      this.float(chains[e.output], this.tagPosition(el), '#fff0a3', at, 475, 'tagText')
    }
    if (e.guarded || e.absorbed || e.visual === '吸收') {
      if (!this.reduced)
        this.track(
          this.fx('ward', dest, '', '#87edff'),
          [
            { opacity: 0, transform: 'translate(-50%,-50%) scale(.5)' },
            { opacity: 1, offset: 0.16, transform: 'translate(-50%,-50%) scale(1.14)' },
            { opacity: 0.88, offset: 0.39, transform: 'translate(-50%,-50%) scale(.89)' },
            { opacity: 0, transform: 'translate(-50%,-50%) scale(1.25)' },
          ],
          410,
          at,
        )
      if (e.guarded || e.visual === '吸收') this.setFlag(el, 'blocking', e.guarded ? '分担' : '格挡')
    }
    if (e.amount) {
      if (!e.guarded) this.setFlag(el, healing ? 'recovering' : 'receiving', healing ? '回复' : '受击')
      const title = (healing ? '+' : e.crit ? '暴击 −' : '−') + Math.abs(e.amount)
      this.float(
        title,
        { x: dest.x, y: dest.y - 5 },
        healing ? '#8affbd' : e.crit ? '#ffbd6e' : '#ffe8c0',
        at,
        Math.min(690, c.duration - at),
        e.crit ? 'hitText critical' : 'hitText',
      )
      this.impact(dest, color, at, e.crit, healing, motionKind(c, this.after) === '群攻')
      if (!this.reduced && !healing) {
        this.track(
          el.querySelector<HTMLElement>('.reaction')!,
          [
            { filter: 'brightness(1)' },
            { offset: 0.24, filter: 'brightness(1.7) saturate(.65)' },
            { filter: 'brightness(1)' },
          ],
          172,
          at,
        )
        if (e.crit)
          this.track(
            this.root.querySelector<HTMLElement>('.fields')!,
            [
              { transform: 'none' },
              { transform: 'translateX(3px)' },
              { transform: 'translateX(-3px)' },
              { transform: 'none' },
            ],
            165,
            at,
          )
      }
      if (c.hits.find((h) => h.event.amount)?.event === e) tone(healing ? 660 : e.crit ? 95 : 172, 0.17)
    }
    if (e.visual) {
      const label = e.status || e.visual
      if (e.status && isControl(e.status) && !this.reduced)
        this.track(
          this.fx('binding', dest, e.status === '定身' ? '定' : '封', '#e2aeff'),
          [
            { opacity: 0, transform: 'translate(-50%,-50%) rotate(40deg) scale(1.6)' },
            { opacity: 1, offset: 0.24 },
            { opacity: 0.75, offset: 0.7 },
            { opacity: 0, transform: 'translate(-50%,-50%) scale(.8)' },
          ],
          650,
          at,
        )
      const layer = c.hits.filter((h) => h.event.to === id && h.event.visual).findIndex((h) => h.event === e)
      this.float(
        label,
        {
          x: dest.x,
          y:
            dest.y +
            el.offsetHeight * 0.22 -
            (layer + (c.hits.some((h) => h.event.to === id && h.event.output !== undefined) ? 1 : 0)) * 21,
        },
        '#fff3b4',
        at,
        Math.min(640, c.duration - at),
        'tagText',
      )
    }
  }
  private clear(c: Clip) {
    this.playing.forEach((a) => a.anim.cancel())
    this.playing = []
    this.root.querySelectorAll('.sceneFx,.echo').forEach((e) => e.remove())
    if (c.cue === '阵亡' || c.cue === '消散') {
      const unit = this.unit(c.lead.actor)
      if (unit) {
        const side = this.after.units[c.lead.actor!].side
        if (unit.classList.contains('ownPick') || unit.classList.contains('foePick'))
          this.root.querySelector('.banner.side' + side + ' .focusLabel')!.textContent = ''
        unit.classList.add('fallen')
        unit.remove()
        this.view.units[c.lead.actor!].hp = 0
      }
    }
    this.root.querySelectorAll('.unit').forEach((el) => {
      el.classList.remove(
        'blocking',
        'perform',
        'receiving',
        'recovering',
        'reviving',
        'interrupted',
        'dying',
      )
      el.querySelector('.stateFlag')!.textContent = el.classList.contains('preparing') ? '准备' : ''
    })
  }
  advance(elapsed: number) {
    if (this.layout !== innerWidth + 'x' + innerHeight) this.tracks = this.makeTracks()
    const list = this.timeline.clips
    while (this.index < list.length) {
      if (this.index < 0) {
        this.index = 0
        this.consumed = 0
        if (!list.length) return
        this.start(list[0])
      }
      const c = list[this.index],
        ms = elapsed - c.start
      while (this.consumed < c.hits.length && c.hits[this.consumed].at <= ms) {
        const hit = c.hits[this.consumed++]
        this.hit(c, hit.event, hit.at)
      }
      if (ms < c.duration) {
        for (const { anim, start } of this.playing) anim.currentTime = ms - start
        break
      }
      this.clear(c)
      this.index++
      this.consumed = 0
      if (this.index < list.length) this.start(list[this.index])
    }
    this.moveTargets(elapsed)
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
