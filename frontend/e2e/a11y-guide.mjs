import { chromium } from 'playwright'
import fs from 'fs'
const axe=fs.readFileSync('node_modules/axe-core/axe.min.js','utf8')
const BASE='http://127.0.0.1:5174'
const b=await chromium.launch(); const seen=new Map()
for (const theme of ['light','dark']) for (const role of ['guest','student','admin']) {
  const c=await b.newContext({viewport:{width:1280,height:900}}); const p=await c.newPage()
  await p.goto(`${BASE}/`); await p.evaluate(([t,r])=>{localStorage.setItem('kui-theme',t);sessionStorage.setItem('kui-demo-role',r)},[theme,role]); await p.reload()
  for (const r of ['/','/dashboard','/resources','/events']) {
    await p.goto(`${BASE}${r}`,{waitUntil:'networkidle'}).catch(()=>{})
    await p.waitForTimeout(250)
    const fab = await p.$('.assistant-fab'); if(!fab) continue
    await fab.click(); await p.waitForTimeout(450)
    await p.addScriptTag({content:axe})
    const res=await p.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}}))
    for(const v of res.violations) for(const n of v.nodes){
      const key=v.id+' :: '+(n.html.match(/class="([^"]{0,40})/)?.[1]||n.html.slice(0,30))
      if(!seen.has(key)) seen.set(key,{id:v.id,impact:v.impact,help:v.help,html:n.html.slice(0,140).replace(/\s+/g,' '),route:r})
    }
    await p.keyboard.press('Escape'); await p.waitForTimeout(250)
  }
  await c.close()
}
console.log('open-panel violations:',seen.size)
for(const v of seen.values()) console.log(`\n${v.impact} ${v.id} (${v.help})\n  ${v.html}`)
await b.close()
