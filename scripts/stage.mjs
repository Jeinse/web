// 兼容 GitHub Pages 从 main 根目录发布。只清理由 Vite 上轮生成的带哈希文件。
import { cpSync, existsSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'
const approved = ['pack', 'index.html', 'brush.woff', 'brush-license.md', 'icons']
for (const f of readdirSync('dist')) if (!approved.includes(f)) throw Error('请先核实新增静态资源 ' + f)
if (existsSync('pack'))
  for (const f of readdirSync('pack'))
    if (/^(?:index|land)-[a-zA-Z0-9_-]{8}\.(?:css|js|svg)$/.test(f) && !existsSync('dist/pack/' + f))
      unlinkSync('pack/' + f)
for (const f of approved) cpSync('dist/' + f, f, { recursive: true })
writeFileSync('.nojekyll', '')
console.log('已生成仓库根目录的静态站点')
