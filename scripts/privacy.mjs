import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)
const names = JSON.parse(readFileSync('app/src/characters/cast.json', 'utf8'))
if (
  !names.every((n) => typeof n === 'string' && /^[\u3400-\u9fff]{2,6}$/.test(n)) ||
  new Set(names).size !== names.length
)
  throw Error('公开配置必须仅含唯一的幻想名')
const raw = existsSync('private/source')
  ? readFileSync('private/source', 'utf8')
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim().split(/\s+/)[0])
      .filter((n) => /^[\u3400-\u9fff]{2,6}$/.test(n))
  : []
if (existsSync('private/review.json')) {
  const review = JSON.parse(readFileSync('private/review.json', 'utf8'))
  if (review.length !== names.length || !names.every((x) => review.some((r) => r[2] === x)))
    throw Error('本地复核记录与导出幻想名不符')
}
const files = existsSync('dist')
  ? readdirSync('dist', { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => e.parentPath + '/' + e.name)
  : []
for (const file of new Set([...tracked, ...files])) {
  if (
    /(?:^|\/)(private|\.env)|\.(?:csv|xls[x]?|png|jpg|jpeg|webp|tsv|map)$|名单|值日|映射|roster|students/i.test(
      file,
    )
  )
    throw Error('发现不应发布的文件类型')
  if (!existsSync(file)) continue
  const data = readFileSync(file, 'utf8')
  if (
    raw.some((name) => data.includes(name)) ||
    /-----BEGIN (?:RSA |OPENSSH )?PRIVATE KEY-----|github_pat_[a-zA-Z0-9_]{40}/.test(data)
  )
    throw Error('检查未通过，请在本地排查姓名或敏感信息')
  if (
    (file.includes('/dist/') || file.startsWith('dist/') || file.startsWith('pack/')) &&
    /private\/(?:source|review)|pinyin-pro/.test(data)
  )
    throw Error('发现开发期名单工具')
}
console.log(
  '通过：' +
    names.length +
    ' 个唯一幻想名，' +
    tracked.length +
    ' 个跟踪项、' +
    files.length +
    ' 个构建文件。' +
    (raw.length ? '已逐项排查本地姓名。' : '当前未向扫描器提供真名。'),
)
