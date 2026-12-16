import { statusInfo, isControl, type Status } from '../effects/status'
import { chains } from '../core/config'
import type { Action, Aim, Trigger } from '../skills/definitions'

const status = Object.fromEntries(
  Object.entries(statusInfo).map(([k, v]) => [
    k,
    v +
      '。' +
      (isControl(k as Status)
        ? '命中率受控制抗性影响，仅持续当轮，自然结束后清醒一轮。'
        : k === '清醒'
          ? '无法被驱散。'
          : '施加当轮计入持续时间，同名刷新至较晚到期日。' +
            (k === '反击'
              ? '每轮最多一次。'
              : k === '守护'
                ? '定身时无法分担，多人守护取首位符合条件者。'
                : '')),
  ]),
) as Record<Status, string>
const dictionary: Record<Action | Aim | Trigger, string> = {
  ...status,
  目标: '施术者指定的敌人。未指定时，优先同一横线前排，再找最近的邻线。',
  全敌: '施放时所有存活的敌方单位，包含分身和召唤物。',
  全友: '施放时所有存活的友方单位，包括自身和召唤物。',
  敌列: '目标所在横线上的所有敌人，包括前、中、后排。竖屏时为同一纵列。',
  敌排: '与目标同在前排、中排或后排的所有敌人。',
  后卫: '自动选择敌方现存最靠后的一人。同排取队伍中的第一人。',
  强敌: '自动选择攻击力或法强面板最高的存活敌人，同值按队伍顺序。',
  自身: '施术者自己，仅在存活时生效。',
  友方: '可手选存活队友或自身。未点选时优先剩余生命比例最低者。',
  伤员: '自动选择友方生命比例最低的一人。同值取队伍中靠前者。',
  主力: '自动选择攻击力或法强面板最高的友方单位，同值按队伍顺序。',
  伤害: '百分比乘以较高的攻击或法强，再计算防御、属性、站位、增益和暴击。护盾优先吸收直接伤害。',
  治疗: '按施术者法强与技能倍率立即恢复生命，最多恢复到满血。对阵亡者无效。',
  回能: '效果触发时为本方增加标注点数的共享能量，上限 100。超出的部分舍弃。',
  减能: '命中时立即扣除目标队伍的共享能量，最低为 0。可能让准备中的奥义因能量不足中断。',
  吸能: '立即扣除对手现有能量并转给己方。最多吸取标注点数，己方总量不超过 100。',
  净化: '立即解除目标全部负面效果，包括控制、中毒、燃烧。不能解除已经发生的打断。',
  驱散: '立即清除目标的增益和护盾，清醒除外。无法移除阵营羁绊。',
  召唤: '空格中出现灵体，拥有召唤者 50% 最大生命，普攻输出为本体的 56%。当轮及下轮可行动，共存上限两只，不能施放奥义或追打，不参与胜负判定。',
  分身: '召出拥有本体 36% 最大生命的影子，普攻输出为本体的 56%。当轮及下轮可行动，与召唤物共享两个名额，不能施放奥义或追打。',
  追击: '在本技能中追加一段标注倍率的攻击，不消耗独立追打次数。',
  重置: '立即清除所选队友的奥义冷却。不能作用于自己或召唤物，仍需消耗能量。',
  打断: '在同一行动窗口内抢先命中准备中的施术者，即可取消其奥义，不退回已完成的招式。被打断者不扣能量且不进入冷却。',
  追加普攻: '被动触发时额外进行一次标注倍率的普攻，可触发反击，不会递归触发自身或另起追打链。',
  开场: '仅在第一回合恢复能量后触发一次。被封印时不触发。',
  回合: '双方各行动一轮。作为被动触发条件时，在每轮开始恢复能量后触发，被封印或阵亡时不触发。',
  普攻后: '普通攻击命中并存活后触发。混乱、封印、闪避或被替身抵消时不触发。',
  追打后: '每次追打命中后触发，受本轮追打次数限制。',
  濒危: '生命首次被打至最大值 36% 或以下且仍存活时触发，每局一次。',
  阵亡: '生命归零且没有成功复活时触发。被封印时无法触发阵亡被动。',
}
export const terms: Record<string, string> = {
  ...dictionary,
  ...Object.fromEntries(
    chains.map((k) => [
      k,
      '这是追打的接续条件。命中产生' +
        k +
        '后，能接此状态且还有次数的队友立即追打。仅在本条连携中有效，不改变真实站位。',
    ]),
  ),
  奥义: '每次普攻前每队可提交一招，先预告再结算。仅成功释放才消耗能量并进入冷却。',
  普攻: '每回合按行动位自动执行一次。命中后可能开启追打。麻痹或定身时跳过。',
  追打: '队友触发匹配状态后按实时先攻自动接力，不消耗能量。每人每回合一次，连击型两次，一条链最多追加八次。霸体、失手或目标退场会中止。',
  被动: '条件满足时自动生效，不消耗能量。封印会阻止触发。',
  耗能: '奥义成功时扣除的团队共享能量。能量不足时不能施放。',
  能量: '全队共用，上限 100，每轮开始恢复 40。奥义结算前会再次核对余额。',
  灵能: '即团队能量。每轮开始恢复 40，上限 100，同队成员共同使用。',
  冷却: '本次成功施放后到再次可用的回合间隔。例如第 1 回合施放，冷却 2 则第 3 回合可用。',
  入场: '入场冷却。数值为 1 时第一回合不可用，第二回合起可用。为 0 时开局即可使用。',
  优先: '奥义优先级，数字越大越先释放。同值先比行动位，再比实时先攻。点击先后不决定顺序。',
  行动位:
    '前排到后排，每排由上至下略过空格，开战时固定为 1 至 4。普攻按小号先动。奥义优先级相同时也按小号先动。',
  先攻: '基础先攻加站位加成和迅捷、迟缓修正。同一行动位先攻高者先动。追打直接比较实时先攻。',
  反制: '预告后的应对时间。每队最多改一次指令，可用打断、控制、吸能或保护技能改变结果。锁定后不再接受指令。',
  生命: '归零时检查复活，否则阵亡。十轮后比较四位主将剩余生命比例之和。',
  攻击: '物理输出基础值。高于或等于法强时，普通与技能伤害使用攻击计算。',
  物理: '使用攻击计算的直接伤害，由目标物防减免。',
  法术: '使用法强计算的直接伤害，由目标法防减免。',
  法强: '法术输出与直接治疗的基础值。高于攻击时使用法强计算伤害。',
  物防: '降低物理伤害。实际防御为 520 时，物理伤害减半。',
  法防: '降低法术伤害。实际防御为 520 时，法术伤害减半。',
  暴击率: '每次直接攻击独立计算暴击概率，可被暴升提高。',
  暴击伤害: '暴击的总伤害倍率。例如 165% 表示造成常规伤害的 1.65 倍。',
  暴击: '直接攻击按暴击率触发，伤害乘以该角色的暴击伤害倍率。',
  控制抗性: '控制生效概率乘以一减抗性。例如基础 90%、抗性 20% 时实际为 72%。不影响直接打断。',
  控制: '定身、混乱、沉默、麻痹、封印由强到弱互斥，强者覆盖弱者。触发当轮有效，结束后清醒一轮。',
  羁绊: '同队上阵至少两位同阵营灵将，他们的直接输出增加 6%，整场生效，不叠加。',
  前排: '靠近对手，直接减伤 10%，先攻增加 8。同一条线上的普攻先命中前排。',
  中排: '中间一排，直接减伤 4%，先攻增加 4。',
  后排: '远离对手，没有站位减伤或先攻加成，注意针对后卫的技能。',
}
const keys = new RegExp(
  Object.keys(terms)
    .sort((a, b) => b.length - a.length)
    .join('|'),
  'g',
)
export const term = (word: string, label = word) =>
  '<span role="button" tabindex="0" class="term" data-term="' +
  word +
  '" aria-label="解释' +
  word +
  '">' +
  label +
  '</span>'
// 仅标注项目内的技能与教程文本，绝不将聊天或用户输入当作 HTML。
export const explain = (text: string) =>
  text
    .split(/(<[^>]+>)/g)
    .map((s) => (s.startsWith('<') ? s : s.replace(keys, (w) => term(w))))
    .join('')
let selected: HTMLElement | undefined,
  pinned = false
export function hideTip() {
  document.querySelector('#termTip')?.remove()
  selected?.removeAttribute('aria-describedby')
  selected = undefined
  pinned = false
}
function showTip(el: HTMLElement, click = false) {
  if (click && el === selected && pinned) return hideTip()
  const key = el.dataset.term!
  if (!terms[key]) return
  hideTip()
  selected = el
  pinned = click
  const tip = document.createElement('aside')
  tip.id = 'termTip'
  tip.setAttribute('role', 'tooltip')
  const head = document.createElement('strong')
  head.textContent = key
  const dismiss = document.createElement('button')
  dismiss.textContent = '×'
  dismiss.ariaLabel = '关闭解释'
  dismiss.onclick = hideTip
  const duration = el.nextSibling?.textContent?.match(/^\d*\((\d+)回合\)/)?.[1]
  const text = (duration ? '本招持续 ' + duration + ' 回合。' : '') + terms[key]
  tip.append(dismiss, head, document.createTextNode(text))
  document.body.append(tip)
  el.setAttribute('aria-describedby', tip.id)
  const b = el.getBoundingClientRect(),
    w = tip.offsetWidth,
    h = tip.offsetHeight
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.x + b.width / 2 - w / 2)) + 'px'
  tip.style.top = Math.max(6, b.bottom + h + 14 < innerHeight ? b.bottom + 9 : b.top - h - 9) + 'px'
}
export function bindTerms() {
  const source = (e: Event) => (e.target as HTMLElement)?.closest?.<HTMLElement>('[data-term]')
  document.addEventListener('pointerover', (e) => {
    const el = source(e)
    if (e.pointerType === 'mouse' && el && !pinned) showTip(el)
  })
  document.addEventListener('pointerout', (e) => {
    if (!pinned && source(e) === selected) hideTip()
  })
  document.addEventListener(
    'click',
    (e) => {
      const el = source(e)
      if (el) {
        e.stopPropagation()
        showTip(el, true)
      } else if (!(e.target as HTMLElement).closest('#termTip')) hideTip()
    },
    true,
  )
  document.addEventListener(
    'keydown',
    (e) => {
      const el = source(e)
      if (e.key === 'Escape' && selected) {
        e.stopPropagation()
        hideTip()
      }
      if (el && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        e.stopPropagation()
        showTip(el, true)
      }
    },
    true,
  )
  document.addEventListener(
    'scroll',
    (e) => {
      if ((e.target as HTMLElement).id !== 'termTip') hideTip()
    },
    true,
  )
  window.addEventListener('resize', hideTip)
}
