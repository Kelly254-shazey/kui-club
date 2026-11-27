import { chromium } from 'playwright'
import fs from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const OUT = './.smoke/responsive'
fs.mkdirSync(OUT, { recursive: true })

const publicRoutes = ['/', '/resources', '/projects', '/questions', '/groups', '/events', '/discord', '/discord/recordings', '/ideas', '/forums', '/search?q=laravel', '/signup', '/signin', '/pending-approval', '/forgot-password', '/reset-password', '/verify-email', '/403', '/nope']
const appRoutes = ['/dashboard', '/notifications', '/profile', '/settings', '/membership', '/my/reports', '/resources/upload', '/projects/new', '/questions/ask', '/moderation', '/admin', '/admin/users']

const widths = [320, 360, 390, 768, 1024, 1280, 1440]
const browser = await chromium.launch()
const rows = []

for (const theme of ['dark', 'light']) {
  for (const width of widths) {
    // Real phones report a layout viewport, not a shrunken desktop one — and
    // body { overflow-x: hidden } hides horizontal overflow from scrollWidth
    // on desktop emulation. Without isMobile this harness passed while the
    // page actually scrolled sideways on a phone.
    const ctx = await browser.newContext({
      viewport: { width, height: 900 },
      ...(width < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
    })
    const page = await ctx.newPage()
    const errs = []
    page.on('pageerror', (e) => errs.push(String(e)))
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })

    await page.goto(`${BASE}/`)
    await page.evaluate(([t, k]) => {
      localStorage.setItem('kui-theme', t)
      sessionStorage.setItem('kui-demo-role', k)
    }, [theme, 'student'])
    await page.reload()

    for (const route of [...publicRoutes, ...appRoutes]) {
      errs.length = 0
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
      await page.waitForTimeout(700)
      const m = await page.evaluate(() => {
        const de = document.documentElement
        // Widest element that is allowed to be clipped by its own scroller.
        const wide = [...document.querySelectorAll('body *')]
          .filter((el) => {
            if (el.closest('.table-wrap, .tabs, .chip-row, .marquee, [class*="scroll"]')) return false
            // Fixed, clipped, aria-hidden backdrop — it is as wide as the
            // document, so it reports the symptom, never the cause.
            if (el.classList.contains('bg-aurora')) return false
            const b = el.getBoundingClientRect()
            return b.width > 0 && b.right > de.clientWidth + 1
          })
          .slice(0, 2)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className || '').slice(0, 28)}`)
        return { docW: de.scrollWidth, clientW: de.clientWidth, innerW: window.innerWidth, wide }
      })
      const overflow = m.docW > m.clientW + 1 || m.wide.length > 0
      rows.push({ theme, width, route, overflow, docW: m.docW, clientW: m.clientW, wide: m.wide, errs: [...errs] })
      if (overflow) console.log(`OVERFLOW ${theme} ${width}px ${route} doc=${m.docW}/${m.clientW} ${m.wide.join(' ')}`)
      if (errs.length) console.log(`ERR ${theme} ${width}px ${route}: ${errs[0].slice(0, 110)}`)
    }
    await ctx.close()
  }
}

fs.writeFileSync('./.smoke/responsive-matrix.json', JSON.stringify(rows, null, 2))
const bad = rows.filter((r) => r.overflow || r.errs.length)
console.log(`\n${rows.length} checks across ${widths.length} widths x 2 themes — ${bad.length} issues`)

// Screenshots: mobile dark + light, tablet, desktop light
const shots = [
  [390, 'dark', '/', 'm390-landing'],
  [390, 'light', '/', 'm390-landing-light'],
  [390, 'dark', '/dashboard', 'm390-dashboard'],
  [390, 'dark', '/discord', 'm390-discord'],
  [390, 'dark', '/signup', 'm390-signup'],
  [390, 'dark', '/profile', 'm390-profile'],
  [768, 'dark', '/', 't768-landing'],
  [768, 'light', '/dashboard', 't768-dashboard-light'],
  [1440, 'light', '/', 'd1440-landing-light'],
  [1440, 'light', '/resources', 'd1440-resources-light'],
]
if (process.env.SKIP_SHOTS !== '1') for (const [width, theme, route, name] of shots) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 } })
  const page = await ctx.newPage()
  await page.goto(`${BASE}/`)
  await page.evaluate(([t, k]) => { localStorage.setItem('kui-theme', t); sessionStorage.setItem('kui-demo-role', k) }, [theme, 'student'])
  await page.reload()
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: false })
  await ctx.close()
}
console.log('screenshots written')
await browser.close()
