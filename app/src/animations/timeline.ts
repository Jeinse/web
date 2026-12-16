import { cast } from '../characters'
import { type Battle, type Event, type Cue } from '../battle/engine'
import { timing as T } from '../battle/timing'

export type Beat = { event: Event; at: number }
export type Clip = { start: number; duration: number; cue: Cue; lead: Event; hits: Beat[]; contact: number }
export type Timeline = { clips: Clip[]; duration: number }
const lengths: Record<Cue, number> = {
  回合开始: T.opening,
  回合结束: T.roundEnd,
  普攻: T.basic,
  奥义: T.arc,
  追打: T.chase,
  阵亡: T.death,
  复活: T.revive,
  消散: T.death,
  打断: T.basic,
  跳过: T.skipped,
  余效: T.effect,
  反击: T.follow,
  追加: T.follow,
  遗技: T.follow,
  濒危: T.effect,
}
// 同一段范围技共享冲击点。同一目标的多段命中分开，同一次攻击的阵亡在命中后依次演出。
export function sequence(events: Event[]): Timeline {
  const clips: Clip[] = []
  let active: Clip | undefined
  const make = (lead: Event, cue: Cue): Clip => {
    const duration = lengths[cue]
    const c = {
      lead,
      cue,
      duration,
      start: 0,
      contact: Math.round(duration * (cue === '奥义' ? 0.49 : cue === '余效' ? 0.23 : 0.425)),
      hits: [] as Beat[],
    }
    clips.push(c)
    return c
  }
  for (const e of events) {
    if (e.cue) {
      if (e.cue === '回合开始') continue
      if (e.cue === '阵亡' || e.cue === '消散') {
        make(e, e.cue)
        continue
      }
      if (e.cue === '复活') {
        const revive = make(e, e.cue)
        revive.hits.push({ event: e, at: revive.contact })
        // 同一招剩余的段数必须在复活之后扣血。
        active = undefined
        continue
      }
      active = make(e, e.cue)
      continue
    }
    if (!e.amount && !e.visual) continue
    if (!active) active = make(e, '余效')
    // 护卫分担、追打被动和附加治疗归属当前招式。阵亡被动之后的原招剩余命中另起一段。
    if ((active.cue === '遗技' || active.cue === '濒危') && e.actor !== active.lead.actor)
      active = make(e, '余效')
    const before = active.hits.filter((x) => x.event.to === e.to)
    const count = before.filter(
      (x) => x.event.amount || ['吸收', '替身', '闪避'].includes(x.event.visual || ''),
    ).length
    const offset =
      e.visual === '状态' || e.visual === '净化' || e.visual === '驱散' ? Math.max(0, count - 1) : count
    active.hits.push({ event: e, at: active.contact + T.impactGap * offset })
    active.duration = Math.max(active.duration, active.contact + T.impactGap * offset + 500)
  }
  let elapsed = 0
  for (const c of clips) {
    c.start = elapsed
    c.hits.sort((a, b) => a.at - b.at)
    elapsed += c.duration
  }
  return { clips, duration: elapsed + T.between }
}
export function visualTarget(c: Clip) {
  const contact = c.hits.find(
    (b) =>
      b.event.combo || (b.event.to === c.lead.to && ['吸收', '替身', '闪避'].includes(b.event.visual || '')),
  )
  if (contact) return contact.event.to
  const hit = c.hits.find((b) => (b.event.amount || 0) > 0 && b.event.to === c.lead.to)
  return (
    (hit || c.hits.find((b) => (b.event.amount || 0) > 0) || c.hits.find((b) => b.event.amount))?.event.to ??
    c.lead.to
  )
}
export function motionKind(c: Clip, s: Battle) {
  if (c.cue === '阵亡' || c.cue === '消散') return '退场'
  if (c.cue === '复活') return '复苏'
  if (c.cue === '回合结束' || c.cue === '打断' || c.cue === '跳过' || c.cue === '余效') return '提示'
  if (c.cue === '追打' || c.cue === '反击' || c.cue === '追加') return '突进'
  if (c.hits.some((h) => (h.event.amount ?? 0) < 0) && !c.hits.some((h) => (h.event.amount ?? 0) > 0))
    return '治疗'
  if (
    new Set(c.hits.filter((h) => (h.event.amount ?? 0) > 0).map((h) => h.event.to)).size > 1 &&
    c.cue === '奥义'
  )
    return '群攻'
  const u = s.units[c.lead.actor ?? -1]
  if (!u) return '提示'
  const role = cast[u.id].role
  if (c.cue === '奥义' && role === 2) return '控制'
  if (role === 2 || role === 3 || role === 4) return c.cue === '普攻' ? '弹道' : '法术'
  return role === 0 && u.pos % 3 === 2 ? '弹道' : '突进'
}
