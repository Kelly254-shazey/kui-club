import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const axeSource = fs.readFileSync(path.resolve('node_modules/axe-core/axe.min.js'), 'utf8')

const routes = ['/', '/resources', '/projects', '/questions', '/groups', '/events', '/discord', '/discord/recordings', '/search?q=react', '/signup', '/signin', '/404']
const appRoutes = ['/dashboard', '/notifications', '/profile', '/settings', '/membership', '/admin']

const browser = await chromium.launch()
const findings = []

for (const theme of ['dark', 'light']) {
  for (const role of ['guest', 'student', 'admin']) {
    const list = role === 'guest' ? routes : role === 'admin' ? appRoutes : appRoutes.filter((r) => !r.startsWith('/admin'))
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${BASE}/`)
    await page.evaluate(([t, k]) => { localStorage.setItem('kui-theme', t); sessionStorage.setItem('kui-demo-role', k) }, [theme, role])
    await page.reload()

    for (const route of list) {
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
      await page.waitForTimeout(350)
      await page.evaluate(axeSource)
      const res = await page.evaluate(async () => {
        // @ts-expect-error axe injected
        return await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } })
      })
      for (const v of res.violations) {
        findings.push({
          theme, role, route, id: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.length,
          targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')),
          failure: v.nodes[0]?.failureSummary?.slice(0, 160) ?? '',
        })
      }
    }
    await ctx.close()
  }
}

const serious = findings.filter((f) => f.impact === 'serious' || f.impact === 'critical')
const moderate = findings.filter((f) => f.impact === 'moderate')
const minor = findings.filter((f) => f.impact === 'minor')

const byId = {}
for (const f of findings) {
  const key = `${f.id}|${f.theme}|${f.role}`
  byId[key] = byId[key] || { ...f, count: 0 }
  byId[key].count += 1
}

console.log(`\n${findings.length} violation instances: ${serious.length} serious/critical, ${moderate.length} moderate, ${minor.length} minor\n`)
for (const f of Object.values(byId).sort((a, b) => (a.impact < b.impact ? 1 : -1))) {
  console.log(`${f.impact.padEnd(9)} ${f.id.padEnd(34)} ${f.theme}/${f.role}  nodes=${f.nodes}`)
  console.log(`          ${f.help}`)
  console.log(`          ${f.targets.join(' | ')}`)
  if (f.failure) console.log(`          ${f.failure.replace(/\n/g, ' ')}`)
  console.log()
}
fs.writeFileSync('./.smoke/a11y.json', JSON.stringify({ findings, serious, moderate, minor }, null, 2))
await browser.close()
