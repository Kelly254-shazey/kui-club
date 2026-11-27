import { chromium } from 'playwright'
import fs from 'node:fs'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5174'
const OUT = '/tmp/pw/audit'
fs.mkdirSync(OUT, { recursive: true })

const PUBLIC = ['/', '/resources', '/projects', '/questions', '/groups', '/events', '/ideas', '/forums', '/discord', '/discord/recordings', '/search?q=react']
const AUTH = ['/signin', '/signup', '/forgot-password', '/reset-password', '/verify-email', '/pending-approval']
const APP = ['/dashboard', '/notifications', '/membership', '/profile', '/settings', '/my/reports', '/moderation', '/resources/upload', '/projects/new', '/questions/ask']
const ADMIN = ['/admin', '/admin/users', '/admin/payments', '/admin/reports', '/admin/events', '/admin/audit', '/admin/settings']

const groups = [
  { name: 'public', routes: PUBLIC, role: 'guest' },
  { name: 'auth', routes: AUTH, role: 'guest' },
  { name: 'app', routes: APP, role: 'student' },
  { name: 'admin', routes: ADMIN, role: 'admin' },
]

const browser = await chromium.launch()
const problems = []

for (const g of groups) {
  for (const [w, h, tag] of [[1440, 900, 'd'], [390, 844, 'm']]) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      deviceScaleFactor: 1,
      ...(w < 500 ? { isMobile: true, hasTouch: true } : {}),
    })
    const page = await ctx.newPage()
    const errs = []
    page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 120)))
    page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 120)) })
    await page.goto(`${BASE}/`)
    await page.evaluate(([r]) => {
      localStorage.removeItem('kui-theme') // dark default
      sessionStorage.setItem('kui-demo-role', r)
    }, [g.role])
    await page.reload()

    for (const route of g.routes) {
      errs.length = 0
      await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
      await page.waitForTimeout(700)
      const m = await page.evaluate(() => {
        const de = document.documentElement
        const clipped = [...document.querySelectorAll('body *')]
          .filter((el) => {
            if (el.closest('.table-wrap,.tabs,.chip-row,.marquee,[class*="scroll"]')) return false
            if (el.classList.contains('bg-aurora')) return false
            const r = el.getBoundingClientRect()
            return r.width > 0 && r.right > de.clientWidth + 1
          })
          .slice(0, 3)
          .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 30)}`)
        // text that runs outside the viewport
        const tiny = []
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
          const n = walker.currentNode
          const t = n.textContent.trim()
          if (t.length < 3) continue
          const el = n.parentElement
          if (!el) continue
          const cs = getComputedStyle(el)
          if (cs.display === 'none' || cs.visibility === 'hidden') continue
          const r = el.getBoundingClientRect()
          if (!r.width || !r.height) continue
          const fs = parseFloat(cs.fontSize)
          if (fs < 12.4) tiny.push(`${fs.toFixed(1)}px ${t.slice(0, 22)}`)
        }
        return { docW: de.scrollWidth, clientW: de.clientWidth, clipped, tiny: [...new Set(tiny)].slice(0, 3) }
      })
      const slug = `${g.name}-${tag}-${route.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'home'}`
      await page.screenshot({ path: `${OUT}/${slug}.png`, fullPage: false })
      const issues = []
      if (m.docW > m.clientW + 1) issues.push(`doc ${m.docW}/${m.clientW}`)
      if (m.clipped.length) issues.push('clipped ' + m.clipped.join(' '))
      if (m.tiny.length) issues.push('tiny ' + m.tiny.join(' | '))
      if (errs.length) issues.push(errs[0])
      if (issues.length) problems.push(`${g.name} ${tag} ${route}: ${issues.join('; ')}`)
    }
    await ctx.close()
  }
}

await browser.close()
console.log(`\n${problems.length} problems`)
problems.forEach((p) => console.log(' ', p))
