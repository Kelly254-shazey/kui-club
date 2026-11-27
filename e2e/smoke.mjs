import { chromium } from 'playwright'
import fs from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const OUT = './.smoke'
fs.mkdirSync(OUT, { recursive: true })

const publicRoutes = [
  '/', '/resources', '/resources/r_01', '/projects', '/projects/p_01', '/questions', '/questions/q_01',
  '/groups', '/groups/g_01', '/events', '/events/e_01', '/ideas', '/forums', '/forums/t_01',
  '/discord', '/discord/recordings', '/search?q=react', '/offline',
  '/signin', '/signup', '/verify-email', '/forgot-password', '/reset-password', '/pending-approval',
  '/403', '/this-page-does-not-exist',
]

const studentRoutes = [
  '/dashboard', '/resources/upload', '/projects/new', '/projects/p_01/edit', '/questions/ask',
  '/notifications', '/membership', '/profile', '/settings', '/moderation', '/my/reports',
  '/groups/g_01/manage', '/admin', '/admin/users', '/admin/payments', '/admin/reports',
  '/admin/audit', '/admin/settings',
]

const browser = await chromium.launch()
const results = []

async function run(role, routes) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const consoleErrors = []
  const pageErrors = []
  const failed = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text())
  })
  page.on('pageerror', (err) => pageErrors.push(String(err)))
  page.on('requestfailed', (req) => failed.push(`${req.url()} :: ${req.failure()?.errorText}`))

  // Seed the demo role so protected routes render their intended layout
  await page.goto(`${BASE}/`)
  await page.evaluate((key) => sessionStorage.setItem('kui-demo-role', key), role)
  await page.reload()

  for (const route of routes) {
    consoleErrors.length = 0
    pageErrors.length = 0
    failed.length = 0
    let status = 'ok'
    let detail = ''
    try {
      const res = await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 25000 })
      if (res && res.status() >= 400) {
        status = 'http'
        detail = `status ${res.status()}`
      }
      await page.waitForTimeout(220)
      const body = (await page.locator('body').innerText()).trim()
      if (body.length < 20) {
        status = 'empty'
        detail = `body length ${body.length}`
      }
      if (/Something went wrong|Application error/i.test(body) && !/404/.test(route)) {
        status = 'errorboundary'
        detail = 'error boundary rendered'
      }
      if (consoleErrors.length || pageErrors.length) {
        status = status === 'ok' ? 'console' : status
        detail = [detail, ...pageErrors.slice(0, 2), ...consoleErrors.slice(0, 2)].filter(Boolean).join(' | ')
      }
    } catch (err) {
      status = 'crash'
      detail = String(err).slice(0, 200)
    }
    results.push({ role, route, status, detail })
    console.log(`${role.padEnd(8)} ${status.padEnd(14)} ${route}  ${detail}`)
  }

  // Screenshots for visual review
  const shots = role === 'student'
    ? [['/dashboard', 'dashboard'], ['/notifications', 'notifications'], ['/discord', 'discord'], ['/discord/recordings', 'recordings'], ['/profile', 'profile'], ['/settings', 'settings'], ['/admin', 'admin']]
    : [['/', 'landing'], ['/resources', 'resources'], ['/signup', 'signup'], ['/signin', 'signin'], ['/this-page-does-not-exist', '404']]
  for (const [route, name] of shots) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 25000 }).catch(() => {})
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${OUT}/${role}-${name}.png`, fullPage: false })
  }
  await context.close()
}

await run('student', publicRoutes)
await run('student', studentRoutes)
await run('guest', publicRoutes)

fs.writeFileSync(`${OUT}/smoke-results.json`, JSON.stringify(results, null, 2))
const bad = results.filter((r) => r.status !== 'ok')
console.log(`\n${results.length} route checks, ${results.length - bad.length} clean, ${bad.length} with issues`)
await browser.close()
