import { explain, term, hideTip } from './glossary'
import { cast } from '../characters'
import { chains, clans, elements, roles } from '../core/config'
import { describe } from '../skills/definitions'
import { statusInfo } from '../effects/status'
import { portrait } from './art'
export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
export const app = $('#app'),
  overlay = $('#overlay')
export const esc = (t: string) =>
  t
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const icon = (k: string) =>
  '<i class="ico" style="--icon:url(' + new URL('./icons/', document.baseURI).href + k + '.svg)"></i>'
export const btn = (a: string, t: string, cls = '', disabled = false) =>
  '<button ' +
  (a === 'sound' ? 'aria-label="切换音乐和音效" ' : '') +
  'data-a="' +
  a +
  '" class="' +
  cls +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  t +
  '</button>'
export const back = (where = 'home') => btn(where, '返回', 'back')
export const head = (title: string, sub = '', where = 'home') =>
  '<header>' + back(where) + '<h2>' + title + '</h2><small>' + sub + '</small></header>'
export const badge = (id: number) =>
  '<b class="badge el' + cast[id].el + '">' + elements[cast[id].el] + '</b>'
export const rowName = (pos: number) => ['前', '中', '后'][pos % 3]
export const title = (id: number) => badge(id) + cast[id].name
export function card(id: number, act: string, selected = false, chosen = '') {
  const h = cast[id]
  return (
    '<button class="card el' +
    h.el +
    (selected ? ' selected' : '') +
    '" data-a="' +
    act +
    '" data-drag="h' +
    id +
    '">' +
    portrait(id) +
    badge(id) +
    '<small>' +
    roles[h.role] +
    '</small><strong>' +
    h.name +
    '</strong>' +
    (chosen ? '<em>' + chosen + '</em>' : '') +
    '</button>'
  )
}
export function skillInfo(id: number) {
  const h = cast[id],
    a = h.arc
  return [
    [
      '奥义',
      a.name,
      '耗能 ' +
        a.cost +
        ' · 冷却 ' +
        a.cd +
        ' · 入场 ' +
        a.entry +
        ' · 优先 ' +
        a.priority +
        '<br>' +
        describe(a.fx) +
        (a.fx.some((f) => f.kind === '伤害') ? '。命中引发' + chains[h.start] : ''),
    ],
    [
      '普攻',
      h.basic,
      '造成 ' +
        Math.round(h.normal * 100) +
        '% ' +
        (h.mag > h.atk ? '法术' : '物理') +
        '伤害，' +
        (h.role === 5 ? 87 : 52) +
        '% 触发' +
        chains[h.start] +
        (h.role === 3 ? '。另为伤员恢复 48% 法强的生命。' : '。'),
    ],
    [
      '追打',
      h.chase,
      chains[h.input] +
        ' → ' +
        chains[h.output] +
        '，伤害 ' +
        Math.round(h.ratio * 100) +
        '%，每回合最多 ' +
        h.limit +
        ' 次。',
    ],
    ...h.passives.map((p, i) => ['被动' + (i + 1), p.name, p.trigger + ' · ' + describe(p.fx)]),
  ]
    .map(
      ([t, n, d]) =>
        '<div class="skill"><b>' +
        explain(t) +
        '</b><section><strong>' +
        n +
        '</strong><p>' +
        explain(d) +
        '</p></section></div>',
    )
    .join('')
}
export function details(id: number) {
  const h = cast[id]
  return (
    '<div class="detail"><div class="bio">' +
    portrait(id, true) +
    '<div><h2>' +
    title(id) +
    '</h2>' +
    roles[h.role] +
    ' · ' +
    clans[h.clan] +
    '<p>' +
    h.story +
    '</p></div></div><div class="sheet"><div class="stats">' +
    ['生命', '攻击', '法强', '物防', '法防', '先攻', '暴击率', '暴击伤害', '控制抗性']
      .map(
        (n, i) =>
          '<span>' +
          term(n) +
          ' <b>' +
          [h.hp, h.atk, h.mag, h.def, h.res, h.spd, h.crit + '%', h.power + '%', h.ten + '%'][i] +
          '</b></span>',
      )
      .join('') +
    '</div><small class="termHint">点按带虚线的词查看说明</small>' +
    skillInfo(id) +
    '</div></div>'
  )
}
export function tutorial() {
  return (
    explain(
      '<h3>一　布阵与克制</h3><p>选择四名不同的灵将，拖动或点选后落位。面向对手的内侧为前排。普攻先找同一横线上的前排，然后寻找邻线。前、中排分别减伤 10%、4%，先攻 +8、+4。同阵营上阵两人，彼此输出提升 6%。</p><h4>火 → 风 → 雷 → 土 → 水 → 火</h4><p>顺向伤害增加 22%，逆向降低 10%。强攻破阵、防御护卫、治疗续航，控制、辅助和连击负责创造机会。</p><h3>二　出手与追打</h3><p>双方每轮获得 40 能量，上限 100。可先点战场中的目标，再点底部奥义。未选敌人时优先同线，治疗默认生命比例最低者。点选后以边框标出，连续点击只选中目标。长按任一灵将约半秒看图鉴和当时的状态，长按技能或预告看招式。查看时战斗继续，单机可先暂停。</p><p>单机可暂停下令，或切换自动与三档速度。每排由上至下，前排、中排、后排依次跳过空格，得到固定的行动位。普攻按行动位从小到大。双方各可在普攻前预告一次奥义，先比奥义优先级（大者先），再比行动位（小者先）、实时先攻（高者先）、前后排，完全相同时按种子和回合轮换。预告后有 5.2 秒反制，每队可最后改一次。点敌方预告可选中施术者。被打断不扣费。</p><p>受击触发浮空等状态后，先攻优先的队友立即追打同一目标，转交下一种状态。每人每轮 1 次，连击型 2 次，最多追加 8 次。霸体、闪避、目标退场即中止。十轮后以双方四位主将剩余生命百分比之和定胜负。</p><h3>三　状态辞典</h3><p>状态计算包含施加当轮。同名刷新较久的期限，护盾与毒单独叠加。控制依次以定身、混乱、沉默、麻痹、封印为先，最多一轮，随后清醒一轮。净化去除负面，驱散去除除清醒外的增益。轮末顺序为中毒、燃烧、再生、到期移除。</p>',
    ) +
    Object.entries(statusInfo)
      .map(([k, d]) => '<p><b>' + term(k) + '</b>　' + d + '</p>')
      .join('')
  )
}
export function close() {
  hideTip()
  overlay.innerHTML = ''
}
export function modal(label: string, html: string, wide = false) {
  hideTip()
  overlay.innerHTML =
    '<div class="shade"><div role="dialog" aria-modal="true" class="modal ' +
    (wide ? 'wide' : '') +
    '"><div class="title"><h2>' +
    label +
    '</h2>' +
    btn('close', '关闭', 'plain') +
    '</div><div class="content">' +
    html +
    '</div></div></div>'
}
let timer: number
export function toast(t: string) {
  const el = $('#toast')
  el.textContent = t
  el.classList.add('show')
  clearTimeout(timer)
  timer = window.setTimeout(() => el.classList.remove('show'), 3000)
}
