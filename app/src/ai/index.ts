import {
  alive,
  canCast,
  defaultTarget,
  friendly,
  type Battle,
  type Command,
  type Side,
} from '../battle/engine'
import { cast, preview, line, type Team } from '../characters'
import { advantage, rand } from '../core/config'
export function plan(s: Battle, side: Side, difficulty = 1, filter: (id: number) => boolean = () => true) {
  let highest = -Infinity,
    best: Command | null = null
  if (s.phase !== '行动' || (difficulty === 0 && s.turn % 3 !== 0)) return null
  const team = alive(s, side),
    foes = alive(s, 1 - side)
  for (const u of team) {
    if (!filter(u.id)) continue
    const h = cast[u.id],
      targets = friendly(u) ? team : foes
    for (const t of targets) {
      const cmd = { actor: u.uid, target: t.uid }
      if (!canCast(s, side, cmd)) continue
      const hero = cast[t.id],
        missing = 1 - t.hp / t.max
      let score = h.arc.priority * 0.13 + Math.min(h.arc.cost, 60) * 0.025
      if (friendly(u)) {
        const reset = h.arc.fx.some((f) => f.kind === '重置')
        if (reset && (t === u || t.ready <= s.round || t.summon)) continue
        score +=
          missing * (h.role === 3 ? 9 : 3) +
          (reset ? hero.arc.cost / 15 : 0) +
          (h.role === 4 ? hero.atk / 400 : 0)
        if (h.role === 3 && missing < 0.2 && h.v !== 2) continue
      } else {
        const chain = preview(
          team.filter((v) => !v.summon).map((v) => ({ id: v.id, pos: v.pos })),
          u.id,
        ).length
        score += missing * 2 + advantage(h.el, hero.el) * 2 + Math.max(hero.atk, hero.mag) / 420
        if (h.role === 3 && !team.some((v) => v.hp < v.max * 0.76)) continue
        if (difficulty === 2) {
          score += chain * 0.63 + (t.hp < 1060 && h.role === 0 ? 4 : 0) + (hero.role === 3 ? 1 : 0)
          if (h.role === 2)
            score +=
              t.buffs.清醒 || t.buffs.免疫
                ? -5
                : t.ready <= s.round && s.energy[t.side] >= hero.arc.cost
                  ? 3
                  : 0
          if (t.buffs.霸体 || t.summon) score -= 2
          for (const f of h.arc.fx)
            if (f.aim === '敌排' || f.aim === '敌列')
              score += foes.filter((k) =>
                f.aim === '敌排' ? k.pos % 3 === t.pos % 3 : Math.floor(k.pos / 3) === Math.floor(t.pos / 3),
              ).length
        }
      }
      if (difficulty === 0 && t !== defaultTarget(s, u)) continue
      if (score > highest) {
        highest = score
        best = cmd
      }
    }
  }
  return best
}
export function formation(seed: number, exclude: number[] = [], type = '推荐'): Team {
  const r = { rng: seed || 1 }
  const pool = cast.filter((h) => !exclude.includes(h.id)).map((h) => h.id)
  function take(ids: number[]) {
    return ids[Math.floor(rand(r) * ids.length)]
  }
  let top = -1,
    out: Team = []
  for (let j = 0; j < (type === '随机' ? 1 : 55); j++) {
    const picked: number[] = []
    for (const role of [0, 1, 2, 3]) {
      const remain = pool.filter((id) => !picked.includes(id))
      const preferred = remain.filter((id) =>
        role === 1 || role === 3 ? cast[id].role === role : ![1, 3].includes(cast[id].role),
      )
      picked.push(take(type === '随机' || !preferred.length ? remain : preferred))
    }
    const tm = line(picked),
      score =
        tm.reduce((n, v) => n + preview(tm, v.id).length, 0) + new Set(picked.map((id) => cast[id].role)).size
    if (score > top) {
      top = score
      out = tm
    }
  }
  return out
}
