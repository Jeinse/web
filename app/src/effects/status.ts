export const statusInfo = {
  中毒: '回合末损失最大生命的4.5%，最多三层',
  燃烧: '回合末损失最大生命的8.5%，再生效果减半',
  麻痹: '无法普攻、追打和反击',
  封印: '被动与追打失效',
  沉默: '无法使用奥义',
  混乱: '普攻改为攻击随机友方，无法使用奥义和追打',
  定身: '无法行动或反击',
  护盾: '优先吸收伤害，累加至最大生命的一半',
  免疫: '拒绝新负面效果',
  霸体: '阻止新追打链并中断正在进行的追打',
  再生: '回合末恢复9%最大生命',
  减伤: '受到的直接伤害降低30%',
  暴升: '暴击率提升22个百分点',
  攻升: '攻击、法术输出提升24%',
  破防: '两种防御降低38%',
  复活: '下一次致命伤害后恢复30%生命，每人限一次',
  结界: '受到的直接伤害降低14%，可与减伤相乘',
  守护: '替队友分担35%的直接伤害',
  替身: '抵消下一次直接伤害',
  闪避: '有25%概率避开直接攻击',
  反击: '被普攻命中后反击一次',
  迅捷: '先攻提升35',
  迟缓: '先攻降低35',
  清醒: '控制结束后的下一回合免控',
}
export type Status = keyof typeof statusInfo
export const control: Status[] = ['定身', '混乱', '沉默', '麻痹', '封印']
export const negative: Status[] = [...control, '中毒', '燃烧', '破防', '迟缓']
export const isControl = (name: Status) => control.includes(name)
export const isBad = (name: Status) => negative.includes(name)
export type Buff = { until: number; value: number }
