// 拼音在构建时仅从公开幻想名生成，不在浏览器中加载拼音字典或名单。
declare const __SPELLINGS__: string[][]
export const normalize = (text: string) =>
  text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f\s'·-]/g, '')
    .toLowerCase()
export function matches(name: string, syllables: string[], input: string) {
  const q = normalize(input)
  if (!q) return true
  if (/[\u3400-\u9fff]/.test(q)) {
    let i = 0
    for (const ch of name) if (q[i] === ch) i++
    return i === q.length
  }
  const full = syllables.join(''),
    short = syllables.map((s) => s[0]).join('')
  return full.includes(q) || short.includes(q)
}
export function applySearch(container: HTMLElement) {
  const q = container.querySelector<HTMLInputElement>('[data-search]')?.value || ''
  let count = 0
  container.querySelectorAll<HTMLElement>('.card[data-a^="pick:"]').forEach((card) => {
    const i = Number(card.dataset.a!.split(':')[1])
    card.hidden = !matches(card.querySelector('strong')!.textContent!, __SPELLINGS__[i], q)
    if (!card.hidden) count++
  })
  container.querySelector<HTMLElement>('.noMatches')!.hidden = !!count
  container.querySelector<HTMLElement>('.hits')!.textContent = count + ' 位'
  container.querySelector<HTMLButtonElement>('[data-a=erase]')!.hidden = !q
}
