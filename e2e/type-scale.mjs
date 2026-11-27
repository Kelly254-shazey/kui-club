// Measures the small end of the rendered type scale (or the tap targets)
// across the busiest mobile routes. Run against a dev server:
//   BASE_URL=http://127.0.0.1:5173 node e2e/type-scale.mjs
import { chromium } from 'playwright'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const routes = ['/', '/projects', '/resources', '/events', '/groups', '/questions']
const browser = await chromium.launch()

for (const width of [320, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  await page.goto(`${BASE}/`)
  await page.evaluate(() => localStorage.setItem('kui-theme', 'light'))
  await page.reload()
  for (const route of routes) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(600)
    const out = await page.evaluate(() => {
      const seen = new Map()
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const n = walker.currentNode
        const t = n.textContent.trim()
        if (!t || t.length < 3) continue
        const el = n.parentElement
        if (!el) continue
        const cs = getComputedStyle(el)
        if (cs.display === 'none' || cs.visibility === 'hidden') continue
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        const fs = parseFloat(cs.fontSize)
        if (fs >= 14) continue
        const key = `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).slice(0,2).join('.')}`
        if (seen.has(key)) continue
        seen.set(key, { key, fs, sample: t.slice(0, 28) })
      }
      return [...seen.values()].sort((a,b)=>a.fs-b.fs).slice(0, 14)
    })
    console.log(`\n=== ${width}px ${route}`)
    for (const o of out) console.log(`  ${o.fs.toFixed(1)}px  ${o.key}  "${o.sample}"`)
  }
  await ctx.close()
}
await browser.close()
