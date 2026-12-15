// Measures the small end of the rendered type scale (or the tap targets)
// across the busiest mobile routes. Run against a dev server:
//   BASE_URL=http://127.0.0.1:5173 node e2e/touch-targets.mjs
import { chromium } from 'playwright'
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const routes = ['/', '/projects', '/resources', '/events', '/dashboard', '/settings']
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
const page = await ctx.newPage()
await page.goto(`${BASE}/`)
await page.evaluate(() => { localStorage.setItem('kui-theme', 'light'); sessionStorage.setItem('kui-demo-role', 'student') })
await page.reload()
for (const route of routes) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {})
  await page.waitForTimeout(600)
  const out = await page.evaluate(() => {
    const els = [...document.querySelectorAll('a,button,input,select,textarea,[role=button],[role=tab]')]
    const seen = new Map()
    for (const el of els) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden' || cs.display === 'none') continue
      if (el.closest('.table-wrap,.tabs,.chip-row,.marquee')) continue
      const key = `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).slice(0,2).join('.')}`
      const prev = seen.get(key)
      if (prev) { prev.n++; continue }
      seen.set(key, { key, w: Math.round(r.width), h: Math.round(r.height), fs: parseFloat(cs.fontSize), txt: (el.textContent||'').trim().slice(0,18) })
    }
    return [...seen.values()].filter(v => v.h < 44 || v.w < 44).sort((a,b)=>a.h-b.h)
  })
  console.log(`\n=== 390px ${route} — ${out.length} small targets`)
  for (const o of out.slice(0, 18)) console.log(`  ${o.w}x${o.h}  ${o.fs.toFixed(1)}px  ${o.key}  "${o.txt}" x${o.n??1}`)
}
await browser.close()
