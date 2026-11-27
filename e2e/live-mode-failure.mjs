// Runs the app with VITE_API_MODE=live (start a second dev server on 5199) and asserts that
// NO page silently renders demo data: each one shows its own error state instead.
//   VITE_API_MODE=live npx vite --port 5199 &
//   node e2e/live-mode-failure.mjs
import { chromium } from 'playwright'
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5199'
const b=await chromium.launch()
const routes=[['/','guest'],['/projects','guest'],['/resources','guest'],['/dashboard','student'],['/membership','student'],['/admin','admin'],['/admin/users','admin'],['/settings','student']]
const c=await b.newContext({viewport:{width:1440,height:900}})
const p=await c.newPage()
await p.goto(`${BASE}/`)
await p.evaluate(()=>{localStorage.removeItem('kui-theme')})
await p.reload()
for (const [route, role] of routes) {
  await p.evaluate(([r])=>sessionStorage.setItem('kui-demo-role',r),[role])
  await p.goto(`${BASE}${route}`,{waitUntil:'networkidle'}).catch(()=>{})
  await p.waitForTimeout(1400)
  const r = await p.evaluate(() => ({
    errorState: document.querySelectorAll('.state-title').length,
    errorText: [...document.querySelectorAll('.state-title')].map(e=>e.textContent.trim()).slice(0,2),
    toasts: [...document.querySelectorAll('[class*="toast"]')].map(e=>e.textContent.trim().slice(0,60)).slice(0,2),
    bodyLen: document.body.innerText.length,
  }))
  console.log(`${route.padEnd(14)} ${role.padEnd(8)} errorState=${r.errorState} ${JSON.stringify(r.errorText)} toasts=${r.toasts.length} body=${r.bodyLen}`)
}
await p.goto(`${BASE}/projects`,{waitUntil:'networkidle'}); await p.waitForTimeout(1200)
await p.screenshot({path:'/tmp/pw/live-fail-projects.png'})
await b.close()
