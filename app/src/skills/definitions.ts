import type { Status } from '../effects/status'
import { rules as R } from '../core/config'
export type Aim =
  '目标' | '全敌' | '敌列' | '敌排' | '后卫' | '强敌' | '自身' | '全友' | '伤员' | '主力' | '友方'
export type Action =
  | '伤害'
  | '治疗'
  | '回能'
  | '吸能'
  | '减能'
  | '净化'
  | '驱散'
  | '召唤'
  | '分身'
  | '追击'
  | '重置'
  | '打断'
  | '追加普攻'
  | Status
export type Effect = { kind: Action; aim: Aim; n: number; duration: number; chance: number }
const e = (kind: Action, aim: Aim = '目标', n = 1, duration = 2, chance = 1): Effect => ({
  kind,
  aim,
  n,
  duration,
  chance,
})
const hit = (n: number, a: Aim = '目标') => e('伤害', a, n)
const heal = (n: number, a: Aim = '伤员') => e('治疗', a, n)
const buff = (k: Status, a: Aim = '自身', turns = 2, n = 1) => e(k, a, n, turns)
const cc = (k: Status, a: Aim = '目标', p = 0.9) => e(k, a, 1, 1, p)
const en = (n: number) => e('回能', '自身', n)
export type Skill = { name: string; cost: number; cd: number; entry: number; priority: number; fx: Effect[] }
function ult(name: string, tier: number, priority: number, ...fx: Effect[]): Skill {
  return { name, cost: R.energy[tier], cd: R.cool[tier], entry: R.enter[tier], priority, fx }
}
// 每个行列均对应一种独立的奥义机制。效果按书写顺序处理。
export const arts: Skill[][] = [
  [
    ult('断霞斩', 1, 4, hit(1.85), buff('燃烧', '目标')),
    ult('横渡苍江', 2, 3, hit(1.68, '敌排'), buff('破防', '敌排')),
    ult('星落长川', 2, 4, hit(2.35, '后卫'), e('减能', '目标', 10)),
    ult('落日鸣沙', 0, 5, hit(1.44), buff('暴升')),
    ult('碎月千山', 3, 3, e('驱散', '全敌'), hit(1.38, '全敌')),
    ult('破晓一线', 2, 4, hit(1.65, '敌列'), e('追击', '目标', 0.66)),
    ult('归刃无痕', 1, 4, e('驱散'), hit(1.94), heal(0.5, '自身')),
  ],
  [
    ult('玄岩护阵', 1, 6, buff('守护'), buff('护盾', '全友', 2, 224), hit(0.72)),
    ult('城阙不倾', 2, 6, buff('结界', '全友', 3), buff('霸体', '全友'), hit(1.21)),
    ult('孤峰还照', 0, 6, buff('反击', '自身', 3), buff('护盾', '自身', 3, 600), hit(0.78)),
    ult('重关夜锁', 1, 5, buff('减伤', '伤员'), hit(1.12), cc('定身')),
    ult('山灵降世', 2, 4, e('召唤', '自身'), buff('守护'), hit(1.26)),
    ult('长垣回雪', 1, 7, e('净化', '伤员'), buff('护盾', '伤员', 3, 1050), hit(0.97)),
    ult('铁壁流云', 1, 6, buff('减伤', '全友', 1), buff('护盾', '自身', 2, 640), hit(0.94)),
  ],
  [
    ult('静雷截脉', 1, 9, e('打断'), cc('沉默'), hit(1.48)),
    ult('风鸣百结', 1, 5, hit(1.15, '敌列'), cc('麻痹', '敌列', 0.82)),
    ult('烟笼寒潭', 2, 5, cc('混乱', '强敌'), hit(1.52, '强敌'), e('吸能', '目标', 15)),
    ult('冰弦禁曲', 1, 8, e('驱散'), cc('定身'), hit(1.19)),
    ult('断梦回廊', 2, 6, cc('封印', '全敌', 0.8), hit(1.03, '全敌')),
    ult('寒星迟暮', 0, 6, buff('迟缓', '敌排'), hit(0.98, '敌排')),
    ult('碧雾侵心', 2, 5, buff('中毒', '全敌', 3), cc('沉默', '后卫'), hit(0.83, '全敌')),
  ],
  [
    ult('春水渡厄', 1, 6, e('净化', '友方'), heal(1.53, '友方'), buff('再生', '友方')),
    ult('月华同沐', 2, 5, heal(1.07, '全友'), e('净化', '全友')),
    ult('逆旅回魂', 2, 7, buff('复活', '友方', 3), heal(1.32, '友方')),
    ult('兰露成珠', 0, 5, heal(1.36, '友方'), buff('闪避', '友方')),
    ult('碧海生花', 3, 6, buff('再生', '全友', 3), heal(0.98, '全友'), buff('免疫', '全友', 1)),
    ult('长夜引灯', 1, 5, heal(1.84, '友方'), buff('护盾', '友方', 3, 488), en(10)),
    ult('莲火轮转', 1, 4, hit(1.51), heal(1.59, '伤员')),
  ],
  [
    ult('天幕流光', 1, 7, buff('攻升', '全友'), en(15), hit(0.9)),
    ult('迭影留形', 1, 6, e('分身', '自身'), buff('迅捷', '主力'), hit(0.92)),
    ult('归时之印', 2, 6, e('重置', '友方'), en(20), buff('暴升', '友方')),
    ult('净夜苍穹', 1, 7, e('净化', '全友'), buff('免疫', '全友', 1), hit(1.32)),
    ult('潮汐窃月', 0, 6, e('吸能', '目标', 16), hit(1.17)),
    ult('断雨清风', 2, 7, e('驱散', '全敌'), buff('暴升', '全友'), hit(0.87, '全敌')),
    ult('星河为契', 1, 6, buff('替身', '友方'), buff('攻升', '友方', 3), heal(0.96, '友方')),
  ],
  [
    ult('逐电三叠', 1, 5, hit(0.75), hit(0.71), hit(0.69)),
    ult('雾影千回', 1, 4, buff('闪避'), hit(1.38), e('追击', '目标', 0.6)),
    ult('乱花飞雪', 2, 4, hit(0.67, '全敌'), hit(0.68, '全敌')),
    ult('疾影掠空', 0, 5, hit(0.68), hit(0.72), buff('迅捷')),
    ult('同心破阵', 2, 4, buff('破防', '敌列'), hit(1.56, '敌列'), en(10)),
    ult('追魂流羽', 1, 5, e('减能', '目标', 16), hit(1.02), hit(0.87)),
    ult('双生月轮', 2, 5, e('分身', '自身'), hit(1.1), hit(1.1)),
  ],
]
export type Trigger = '开场' | '回合' | '普攻后' | '追打后' | '濒危' | '阵亡'
const passive = (name: string, trigger: Trigger, ...fx: Effect[]) => ({ name, trigger, fx })
export const personal = [
  passive('燎原', '普攻后', e('燃烧', '目标', 1, 2, 0.38)),
  passive('踏浪', '普攻后', heal(0.52, '自身')),
  passive('镜遁', '开场', buff('替身')),
  passive('绝境', '濒危', buff('减伤'), heal(0.66, '自身')),
  passive('余烬', '阵亡', hit(0.56, '全敌')),
  passive('毒羽', '追打后', buff('中毒', '目标', 3)),
  passive('疾刃', '普攻后', e('追加普攻', '目标', 0.75, 1, 0.5)),
]
export const squad = [
  passive('星盟', '开场', buff('护盾', '全友', 2, 180)),
  passive('回潮', '回合', en(6)),
  passive('众志', '回合', buff('攻升', '主力', 1)),
  passive('甘霖', '回合', heal(0.46)),
  passive('冻云', '普攻后', e('破防', '目标', 1, 1, 0.6)),
  passive('共振', '追打后', en(9)),
  passive('引路', '开场', buff('迅捷', '全友', 3)),
]
export function describe(fx: Effect[]) {
  return fx
    .map((x) => {
      const n =
        x.kind === '伤害' || x.kind === '治疗' || x.kind === '追击' || x.kind === '追加普攻'
          ? Math.round(x.n * 100) + '%'
          : x.n > 1
            ? x.n
            : ''
      return (
        x.aim +
        '·' +
        (x.chance < 1 ? Math.round(x.chance * 100) + '%概率' : '') +
        x.kind +
        n +
        (![
          '伤害',
          '治疗',
          '回能',
          '吸能',
          '减能',
          '净化',
          '驱散',
          '召唤',
          '分身',
          '追击',
          '重置',
          '打断',
          '追加普攻',
        ].includes(x.kind)
          ? '(' + x.duration + '回合)'
          : '')
      )
    })
    .join('，')
}
