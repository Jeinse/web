import { chains } from '../core/config'
import type { Battle, Event } from '../battle/engine'
import type { Clip, Timeline } from './timeline'

// 相对于格子宽、高的比例。动画采样不依赖帧率，快照跳转、暂停和复盘使用同一演出时钟。
export type Pose =
  | '待机'
  | '受击'
  | '击退'
  | '倒地'
  | '小浮空'
  | '大浮空'
  | '格挡'
  | '定身'
  | '闪避'
  | '阵亡'
  | '复活'
  | '归位'
type Frame = { x: number; y: number; tilt: number; size: number }
export type Reaction = {
  id: number
  hit: Event
  cue: Clip['cue']
  skill: string
  at: number
  until: number
  pose: Pose
  before: Pose
  from: Frame
  push: { x: number; y: number }
  direction: number
  hold: boolean
}
export type Tracks = Map<number, Reaction[]>
const frame = (x = 0, y = 0, tilt = 0, size = 1): Frame => ({ x, y, tilt, size })
const rest = frame()
const mix = (a: Frame, b: Frame, t: number) =>
  frame(
    a.x + (b.x - a.x) * t,
    a.y + (b.y - a.y) * t,
    a.tilt + (b.tilt - a.tilt) * t,
    a.size + (b.size - a.size) * t,
  )
const smooth = (t: number) => t * t * (3 - 2 * t)
const release = (t: number) => 1 - (1 - t) ** 3
const idle = { pose: '待机' as Pose, frame: rest }

function kind(e: Event): Pose | undefined {
  if (e.cue === '阵亡' || e.cue === '消散') return '阵亡'
  if (e.cue === '复活') return '复活'
  if (e.output !== undefined) return chains[e.output] as Pose
  if (e.hp === 0 && e.amount) return '倒地'
  if (e.visual === '吸收' || e.guarded) return '格挡'
  if (e.visual === '替身' || e.visual === '闪避') return '闪避'
  if (e.status === '定身') return '定身'
  if ((e.amount || 0) > 0) return '受击'
}
// 峰值到滞空位置使用不同曲线。落地压缩、后仰和浮空高度是独立姿态。
function path(r: Reaction): [Frame, Frame, number] {
  const d = r.direction
  switch (r.pose) {
    case '击退':
      return [
        frame(0.34 * r.push.x, 0.34 * r.push.y - 0.055, 34 * d, 1.04),
        frame(0.25 * r.push.x, 0.25 * r.push.y, 23 * d, 0.99),
        0.29,
      ]
    case '倒地':
      return [frame(0.15 * d, 0.235, 96 * d, 0.85), frame(0.13 * d, 0.196, 79 * d, 0.93), 0.49]
    case '小浮空':
      return [frame(0.09 * d, -0.315, -12 * d, 1.04), frame(0.06 * d, -0.18, -7 * d, 1), 0.44]
    case '大浮空':
      return [frame(0.135 * d, -0.615, 23 * d, 1.06), frame(0.1 * d, -0.39, 15 * d, 1.02), 0.48]
    case '阵亡':
      return [frame(0.13 * d, 0.19, 79 * d, 0.89), frame(0.17 * d, 0.235, 86 * d, 0.8), 0.52]
    case '复活':
      return [frame(0, -0.115, -4 * d, 1.09), rest, 0.59]
    case '格挡':
      return [frame(0.052 * d, 0.035, 4 * d, 0.9), frame(0.02 * d, 0, 1 * d, 0.98), 0.24]
    case '定身':
      return [frame(0, 0.045, 0, 0.92), frame(0, 0.02, 0, 0.96), 0.26]
    case '闪避':
      return [frame(0.22 * d, -0.03, -14 * d, 0.91), frame(0.14 * d, 0, -5 * d, 0.97), 0.38]
    default: {
      const hard = r.hit.crit
      return [
        frame((hard ? 0.153 : 0.093) * d, -0.018, (hard ? 15 : 9) * d, 0.98),
        frame(-0.023 * d, 0.008, -3 * d),
        0.27,
      ]
    }
  }
}

export function sample(r: Reaction, ms: number): { pose: Pose; frame: Frame } {
  const elapsed = ms - r.at
  if (elapsed < 0) return { pose: r.before, frame: r.from }
  if (ms >= r.until && !r.hold) return idle
  const [peak, end, apex] = path(r)
  const air = r.pose === '大浮空' || r.pose === '小浮空'
  const span = r.until - r.at
  const motion = r.hold
    ? Math.min(span, air ? 850 : 480)
    : Math.min(span * (air ? 0.67 : 0.59), air ? 540 : 320)
  const t = Math.min(1, elapsed / Math.max(1, motion))
  if (t === 1 && !r.hold) {
    const u = (elapsed - motion) / (span - motion)
    const eased = air ? u * u : smooth(u)
    return { pose: '归位', frame: mix(end, rest, eased) }
  }
  const k = t < apex ? t / apex : (t - apex) / (1 - apex)
  const pose =
    t < apex
      ? mix(r.from, peak, r.pose === '倒地' ? smooth(k) : release(k))
      : mix(peak, end, air ? k * k : smooth(k))
  return { pose: r.pose, frame: pose }
}
export function poseAt(track: Reaction[] | undefined, ms: number) {
  if (track) for (let i = track.length - 1; i >= 0; i--) if (track[i].at <= ms) return sample(track[i], ms)
  return idle
}

export function reactions(
  timeline: Timeline,
  battle: Battle,
  project?: (attacker: number, target: number) => { x: number; y: number } | undefined,
): Tracks {
  const map: Tracks = new Map()
  const add = (c: Clip, e: Event, at: number) => {
    const id = e.to,
      pose = kind(e)
    if (id === undefined || !pose) return
    const target = battle.units[id],
      actor = battle.units[e.actor ?? -1]
    if (!target) return
    const dir = target.side ? 1 : -1
    const direction =
      actor?.side === target.side ? (Math.sign((target.pos % 3) - (actor.pos % 3)) || 1) * dir : dir
    let track = map.get(id)
    if (!track) {
      track = []
      map.set(id, track)
    }
    const last = track[track.length - 1]
    // 定身与伤害在同一击时，仍显示锁阵，身体以实际挑起状态为先。
    if (last?.at === at) {
      if (last.hit.output !== undefined || pose === '定身') return
      track.pop()
    }
    const until = Math.min(
      c.start + c.duration - 15,
      at + (['受击', '格挡', '闪避'].includes(pose) ? 440 : 785),
    )
    const push = (pose === '击退' && actor && project?.(actor.uid, id)) || { x: direction, y: 0 }
    const item: Reaction = {
      push,
      id,
      hit: e,
      cue: c.cue,
      skill: c.lead.text,
      at,
      until,
      pose,
      direction,
      hold: false,
      from: rest,
      before: '待机',
    }
    track.push(item)
  }
  for (const c of timeline.clips) {
    if (c.cue === '阵亡' || c.cue === '消散') add(c, c.lead, c.start)
    for (const { event, at } of c.hits) add(c, event, c.start + at)
  }
  for (const track of map.values()) {
    for (let i = 0; i < track.length; i++) {
      const r = track[i],
        prior = track[i - 1],
        next = track[i + 1]
      if (prior) {
        const previous = sample(prior, r.at)
        r.before = previous.pose
        r.from = previous.frame
      }
      const continues =
        next &&
        r.hit.output !== undefined &&
        ((next.hit.input === r.hit.output && next.hit.combo === Number(r.hit.combo) + 1) ||
          (next.pose === '闪避' && next.cue === '追打'))
      r.hold = !!continues || r.hit.hp === 0 || r.pose === '阵亡'
      if (r.hold && next) r.until = next.at
    }
  }
  return map
}
