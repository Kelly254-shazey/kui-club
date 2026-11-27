import { chromium } from 'playwright'
const BASE='http://127.0.0.1:5174'
const routes=['/','/resources','/projects','/questions','/groups','/events','/discord','/discord/recordings','/ideas','/forums','/membership','/signin','/signup','/dashboard','/notifications','/profile','/settings','/search?q=react','/admin','/admin/users','/admin/events','/admin/payments','/admin/reports','/admin/audit','/admin/settings','/moderation','/my/reports','/resources/upload','/projects/new','/404']
const widths=[320,360,390,414]
const b=await chromium.launch(); let bad=0
for (const role of ['guest','student','admin']) {
  for (const w of widths) {
    const c=await b.newContext({viewport:{width:w,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}); const p=await c.newPage()
    await p.goto(`${BASE}/`); await p.evaluate((r)=>{localStorage.setItem('kui-theme','light');sessionStorage.setItem('kui-demo-role',r)},role); await p.reload()
    for (const r of routes) {
      await p.goto(`${BASE}${r}`,{waitUntil:'domcontentloaded'}).catch(()=>{})
      await p.waitForTimeout(700)
      const m=await p.evaluate(()=>{
        const de=document.documentElement
        const over=[...document.querySelectorAll('body *')].filter(el=>{
          const b=el.getBoundingClientRect(); return b.width>0 && b.right>de.clientWidth+1 && !el.closest('.table-wrap,.tabs,.chip-row,.marquee')
        }).slice(0,3).map(el=>({t:el.tagName.toLowerCase(),c:(el.className||'').toString().slice(0,34),r:Math.round(el.getBoundingClientRect().right)}))
        return {docW:de.scrollWidth, clientW:de.clientWidth, over}
      })
      if (m.docW>m.clientW+1 || m.over.length) { bad++; console.log('ISSUE',role,w,r,JSON.stringify(m)) }
    }
    await c.close()
  }
}
console.log('mobile overflow issues:',bad)
await b.close()
