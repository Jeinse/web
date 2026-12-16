// 所有几何均在独立 SVG 内绘制，图鉴、战场和卡片只改变取景。
export const gold = 'url(#gold)',
  paper = '#fff0d5',
  night = 'url(#night)',
  gem = 'url(#gem)',
  cloth = 'url(#fold)',
  pale = '#f9d28b',
  ink = '#101b31',
  bronze = '#aa6435',
  hair = 'url(#silk)',
  skin = 'url(#skin)'
export const p = (d: string, fill = night, stroke = 'none', w = 3) =>
  '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>'
export const line = (d: string, stroke = pale, w = 3) => p(d, 'none', stroke, w)
export const g = (transform: string, art: string, opacity = 1) =>
  '<g transform="' + transform + '" opacity="' + opacity + '">' + art + '</g>'
export const at = (x: number, y: number, art: string, s = 1, a = 0) =>
  g('translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')', art)
export const dot = (x: number, y: number, r: number, fill = gold, stroke = 'none', w = 2) =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width="' +
  w +
  '"/>'
export const repeat = (n: number, f: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => f(i)).join('')
export const fan = (n: number, shape: string) => repeat(n, (i) => g('rotate(' + (i * 360) / n + ')', shape))
export const twins = (art: string) => art + g('translate(456 0) scale(-1 1)', art)
export const jewel = (x: number, y: number, r: number) =>
  at(
    x,
    y,
    p('M0 -24L15 0 0 24 -15 0Z', gold, bronze, 1) +
      p('M0 -17L9 0 0 15 -9 0Z', gem) +
      p('M0 -15V0L-8 0Z', paper),
    r / 24,
  )
export const flower = (x: number, y: number, s = 1) =>
  at(
    x,
    y,
    fan(6, p('M0 0Q-25 -19 0 -35Q23 -18 0 0', gem, pale, 2) + line('M0 0V-16', pale, 1.5)) + dot(0, 0, 8),
    s,
  )
export const gear = (x: number, y: number, r: number) =>
  at(
    x,
    y,
    fan(12, p('M-5 -28V-42H6V-28Z', gold)) +
      dot(0, 0, 31, night, gold, 6) +
      dot(0, 0, 23, gem, pale) +
      fan(6, dot(0, -18, 2, paper)) +
      jewel(0, 0, 14),
    r / 42,
  )
export const tassel = (x: number, y: number, s = 1) =>
  at(
    x,
    y,
    line('M0 0V47') +
      dot(0, 18, 7) +
      jewel(0, 40, 13) +
      p('M0 51L13 101 -3 90 -13 106Z', cloth, pale, 1.5) +
      line('M0 58L3 89', pale, 1),
    s,
  )
export const feather = (x: number, y: number, s = 1, a = 0) =>
  at(
    x,
    y,
    p('M0 0Q-36 -34 -3 -110Q22 -64 13 -53L3 -47L17 -49Q17 -21 0 0', paper, pale, 2) +
      p('M0 0L-4 -80Q-13 -24 0 0', cloth) +
      line('M-2 -6L11 -43', bronze, 1),
    s,
    a,
  )
