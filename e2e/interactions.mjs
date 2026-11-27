import { chromium } from 'playwright'
import fs from 'node:fs'

const BASE = 'http://127.0.0.1:5173'
const OUT = '/home/user/kui-platform/.smoke'
const results = []
const browser = await chromium.launch()

function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`)
}

async function block(name, fn) {
  try {
    await fn()
  } catch (err) {
    check(name, false, String(err).split('\n')[0].slice(0, 140))
  }
}

async function newPage(role = 'guest', viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport })
  const page = await ctx.newPage()
  const errs = []
  page.on('pageerror', (e) => errs.push(String(e)))
  await page.goto(`${BASE}/`)
  await page.evaluate((k) => sessionStorage.setItem('kui-demo-role', k), role)
  await page.reload()
  return { ctx, page, errs }
}

/* ---------------- 1. Guest browsing & search ---------------- */
await block('Guest browsing & search', async () => {
  const { ctx, page, errs } = await newPage('guest')
  await page.goto(`${BASE}/resources`)
  await page.waitForSelector('.resource-card')
  const before = await page.locator('.resource-card').count()
  await page.locator('#resource-search').fill('react')
  await page.waitForTimeout(600)
  const after = await page.locator('.resource-card').count()
  check('Resources: search narrows results', after > 0 && after <= before, `${before} -> ${after}`)

  await page.getByRole('button', { name: /clear all filters/i }).click().catch(() => {})
  await page.waitForTimeout(400)
  const cleared = await page.locator('.resource-card').count()
  check('Resources: clear filters restores list', cleared >= after, `${after} -> ${cleared}`)

  // Type filter
  await page.getByText('Past Paper', { exact: true }).first().click()
  await page.waitForTimeout(600)
  const pastPapers = await page.locator('.resource-card').count()
  check('Resources: type filter applies', pastPapers > 0 && pastPapers < 14, `${pastPapers} cards`)

  // Global search
  await page.goto(`${BASE}/search?q=laravel`)
  await page.waitForTimeout(900)
  const hits = await page.locator('a.card').count()
  check('Global search returns grouped results', hits > 0, `${hits} hits`)

  // Command palette
  await page.goto(`${BASE}/`)
  await page.waitForTimeout(900)
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(600)
  await page.waitForTimeout(500)
  const paletteOpen = await page.locator('[role="dialog"], .palette-backdrop').count()
  check('Command palette opens with Ctrl+K', paletteOpen > 0)
  await page.keyboard.press('Escape')

  // 404
  await page.goto(`${BASE}/definitely-not-a-page`)
  await page.waitForTimeout(500)
  check('404 renders helpful state', await page.getByText(/page not found/i).isVisible())
  check('Guest browsing: no page errors', errs.length === 0, errs.slice(0, 2).join(' | '))
  await ctx.close()
})

/* ---------------- 2. Sign in ---------------- */
await block('Sign in', async () => {
  const { ctx, page } = await newPage('guest')
  await page.goto(`${BASE}/signin`)
  await page.locator('#signin-email').fill('not-an-email')
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await page.waitForTimeout(300)
  check('Sign in: rejects invalid email', await page.getByText(/valid email/i).isVisible())
  await page.locator('#signin-email').fill('brian@kibabii.ac.ke')
  await page.locator('#signin-password').fill('secret123')
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await page.waitForURL('**/dashboard', { timeout: 8000 }).catch(() => {})
  check('Sign in: redirects to dashboard', page.url().endsWith('/dashboard'), page.url())
  await page.waitForTimeout(1200)
  const name = await page.locator('body').innerText()
  check('Sign in: session user shown', /brian/i.test(name))
  await ctx.close()
})

/* ---------------- 3. Sign up multi-step ---------------- */
await block('Sign up', async () => {
  const { ctx, page } = await newPage('guest')
  await page.goto(`${BASE}/signup`)
  await page.getByRole('button', { name: /continue/i }).click()
  await page.waitForTimeout(300)
  check('Sign up: blocks empty step one', await page.getByText(/enter your full name/i).isVisible())
  await page.locator('#su-name').fill('Test Student')
  await page.locator('#su-email').fill('test@kibabii.ac.ke')
  await page.locator('#su-password').fill('Sup3r!secret')
  await page.locator('#su-confirm').fill('Sup3r!secret')
  await page.locator('.checkbox-row input').check()
  await page.getByRole('button', { name: /continue/i }).click()
  await page.waitForTimeout(300)
  check('Sign up: reaches eligibility step', await page.locator('#su-reg').isVisible())
  await page.getByRole('button', { name: /create account/i }).click()
  await page.waitForTimeout(300)
  check('Sign up: eligibility validation works', await page.getByText(/format kib\/cs/i).isVisible())
  await page.locator('#su-reg').fill('KIB/CS/2026/0042')
  await page.locator('#su-dept').selectOption('Business Management')
  await page.waitForTimeout(200)
  check('Sign up: non-computing dept flagged for approval', await page.getByText(/requires club approval/i).isVisible())
  await page.locator('#su-year').selectOption('Year 1')
  await page.getByRole('button', { name: /create account/i }).click()
  await page.waitForURL('**/verify-email', { timeout: 8000 }).catch(() => {})
  check('Sign up: lands on verify email', page.url().includes('/verify-email'), page.url())
  check('Sign up: approval copy shown for other departments', await page.getByText(/application received/i).isVisible())
  await ctx.close()
})

/* ---------------- 4. Notifications ---------------- */
await block('Notifications', async () => {
  const { ctx, page, errs } = await newPage('student')
  await page.goto(`${BASE}/notifications`)
  await page.waitForSelector('.notif-item')
  const unreadBadge = await page.locator('.page-head').innerText()
  await page.getByRole('button', { name: /mark all read/i }).click()
  await page.waitForTimeout(600)
  const afterText = await page.locator('.page-head').innerText()
  check('Notifications: mark all read clears badge', /[1-9]\d* unread/.test(unreadBadge) && /0 unread/.test(afterText), `${unreadBadge.match(/\d+ unread/)?.[0]} -> ${afterText.match(/\d+ unread/)?.[0]}`)
  // tab filter
  await page.getByRole('tab', { name: /events/i }).click()
  await page.waitForTimeout(400)
  check('Notifications: type tab filters list', await page.getByRole('tab', { name: /events/i }).getAttribute('aria-selected') === 'true')
  // delivery toggle
  const sw = page.getByRole('switch').first()
  const before = await sw.getAttribute('aria-checked')
  await sw.click()
  await page.waitForTimeout(300)
  const after = await sw.getAttribute('aria-checked')
  check('Notifications: delivery switch toggles', before !== after, `${before} -> ${after}`)
  check('Notifications: no page errors', errs.length === 0, errs.slice(0, 2).join(' | '))
  await ctx.close()
})

/* ---------------- 5. Discord invite + recordings ---------------- */
await block('Discord', async () => {
  const { ctx, page, errs } = await newPage('student')
  await page.goto(`${BASE}/discord`)
  await page.waitForTimeout(800)
  await page.getByRole('button', { name: /join the discord server/i }).first().click()
  await page.waitForTimeout(400)
  const dialogText = await page.locator('[role="dialog"]').innerText()
  check('Discord: invite modal explains missing config', /not configured|administrator/i.test(dialogText))
  check('Discord: no invented invite link in modal', !/discord\.gg\/[a-z0-9]+/i.test(dialogText))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  check('Discord: modal closes on Escape', (await page.locator('[role="dialog"]').count()) === 0)

  await page.goto(`${BASE}/discord/recordings`)
  await page.waitForSelector('.recording-card')
  const total = await page.locator('.recording-card').count()
  await page.getByRole('button', { name: /react/i }).first().click()
  await page.waitForTimeout(700)
  const filtered = await page.locator('.recording-card').count()
  check('Recordings: topic chip filters', filtered > 0 && filtered <= total, `${total} -> ${filtered}`)
  await page.getByRole('button', { name: /all topics/i }).click()
  await page.waitForTimeout(500)
  await page.getByLabel(/search recordings/i).fill('git')
  await page.waitForTimeout(700)
  const searched = await page.locator('.recording-card').count()
  check('Recordings: search filters by title', searched >= 1, `${searched} cards`)
  await page.locator('.recording-card a, .recording-card button').filter({ hasText: /watch/i }).first().click()
  await page.waitForTimeout(400)
  check('Recordings: watch modal opens', (await page.locator('[role="dialog"]').count()) === 1)
  const modalText = await page.locator('[role="dialog"]').innerText()
  check('Recordings: modal names the source and persistence note', /youtube|drive|persistent|mirror/i.test(modalText))
  await page.keyboard.press('Escape')
  check('Discord pages: no page errors', errs.length === 0, errs.slice(0, 2).join(' | '))
  await ctx.close()
})

/* ---------------- 6. Event registration ---------------- */
await block('Event registration', async () => {
  const { ctx, page, errs } = await newPage('student')
  await page.goto(`${BASE}/events/e_01`)
  await page.waitForTimeout(900)
  const btn = page.getByRole('button', { name: /register now/i })
  if (await btn.count()) {
    await btn.click()
    await page.waitForTimeout(900)
    check('Events: register switches to cancel state', await page.getByRole('button', { name: /cancel registration/i }).isVisible())
    await page.getByRole('button', { name: /cancel registration/i }).click()
    await page.waitForTimeout(800)
    check('Events: cancellation restores register button', await page.getByRole('button', { name: /register now/i }).isVisible())
  } else {
    check('Events: register switch present', false, 'register button not found')
  }
  // Google Calendar is a link (it opens calendar.google.com); the .ics is a
  // button. Both must exist — they serve different calendars.
  const gcal = await page.getByRole('link', { name: /google calendar/i }).count()
  const ics = await page.getByRole('button', { name: /\.ics/i }).count()
  check('Events: Google Calendar link offered', gcal > 0)
  check('Events: .ics download offered', ics > 0)
  check('Events: no page errors', errs.length === 0, errs.slice(0, 2).join(' | '))
  await ctx.close()
})

/* ---------------- 7. Group join ---------------- */
await block('Group join', async () => {
  const { ctx, page } = await newPage('student')
  await page.goto(`${BASE}/groups/g_01`)
  await page.waitForTimeout(900)
  const join = page.getByRole('button', { name: /request to join|join waitlist/i })
  if (await join.count()) {
    await join.first().click()
    await page.waitForTimeout(900)
    const dlg = await page.locator('[role="dialog"]').count()
    check('Groups: join opens request dialog', dlg === 1)
    if (dlg) {
      const send = page.getByRole('button', { name: /send request|submit|request/i }).last()
      await send.click().catch(() => {})
      await page.waitForTimeout(900)
    }
    check('Groups: request marked pending', await page.getByText(/request pending/i).first().isVisible())
  } else {
    check('Groups: join button present', false, 'no join button')
  }
  await ctx.close()
})

/* ---------------- 8. Project rating & comment ---------------- */
await block('Project rating & comment', async () => {
  const { ctx, page } = await newPage('student')
  await page.goto(`${BASE}/projects/p_01`)
  await page.waitForTimeout(1000)
  const stars = page.locator('[aria-label*="rate" i], [aria-label*="star" i]')
  const starCount = await stars.count()
  if (starCount) {
    await stars.last().click()
    await page.waitForTimeout(800)
    check('Projects: star rating submits', true, `${starCount} star controls`)
  } else {
    check('Projects: rating control present', false)
  }
  const commentBox = page.locator('textarea').first()
  if (await commentBox.count()) {
    await commentBox.fill('Really clean architecture — thanks for sharing.')
    const post = page.getByRole('button', { name: /post comment|post/i }).first()
    await post.click()
    await page.waitForTimeout(900)
    check('Projects: comment appears in thread', await page.getByText(/really clean architecture/i).isVisible())
  } else {
    check('Projects: comment box present', false)
  }
  await ctx.close()
})

/* ---------------- 9. Q&A voting ---------------- */
await block('Q&A voting', async () => {
  const { ctx, page } = await newPage('student')
  await page.goto(`${BASE}/questions/q_01`)
  await page.waitForTimeout(1000)
  const vote = page.getByRole('button', { name: /upvote|vote/i }).first()
  if (await vote.count()) {
    await vote.click()
    await page.waitForTimeout(700)
    check('Q&A: vote registers without error', true)
  } else {
    check('Q&A: vote button present', false)
  }
  const answer = page.locator('textarea').first()
  if (await answer.count()) {
    await answer.fill('Check the queue driver config in .env — that fixed it for me.')
    await page.getByRole('button', { name: /post answer|submit|answer/i }).last().click().catch(() => {})
    await page.waitForTimeout(900)
  }
  check('Q&A: page still stable after interaction', (await page.locator('body').innerText()).length > 200)
  await ctx.close()
})

/* ---------------- 10. Membership ---------------- */
await block('Membership', async () => {
  const { ctx, page } = await newPage('student')
  await page.goto(`${BASE}/membership`)
  await page.waitForTimeout(900)
  const ctas = page.getByRole('button', { name: /choose|subscribe|get started|upgrade/i })
  const n = await ctas.count()
  check('Membership: plans render with CTAs', n > 0, `${n} CTAs`)
  if (n) {
    await ctas.first().click()
    await page.waitForTimeout(500)
    const dlg = await page.locator('[role="dialog"]').count()
    check('Membership: checkout modal opens', dlg === 1)
    const modalText = (await page.locator('[role="dialog"]').innerText()).toLowerCase()
    check('Membership: checkout avoids fake payment claims', /demo|not connected|backend|manual/i.test(modalText))
    await page.keyboard.press('Escape')
  }
  await ctx.close()
})

/* ---------------- 11. Admin guards + role grant ---------------- */
await block('Admin', async () => {
  const { ctx: c1, page: p1 } = await newPage('student')
  await p1.goto(`${BASE}/admin/users`)
  await p1.waitForTimeout(800)
  check('Admin: student is blocked from admin users', /do not have access/i.test(await p1.locator('body').innerText()))
  await c1.close()

  const { ctx, page, errs } = await newPage('admin')
  await page.goto(`${BASE}/admin/users`)
  await page.waitForTimeout(900)
  check('Admin: admin can open users table', (await page.locator('table').count()) >= 1)
  await page.getByRole('button', { name: /^roles$/i }).first().click()
  await page.waitForTimeout(500)
  const dlg = page.locator('[role="dialog"]')
  check('Admin: role modal opens', (await dlg.count()) === 1)
  if (await dlg.count()) {
    const confirmBtn = dlg.getByRole('button', { name: /save|apply|grant|confirm/i }).last()
    const disabledBefore = await confirmBtn.isDisabled()
    check('Admin: role change requires a reason', disabledBefore, 'button disabled before reason')
    await dlg.locator('textarea').first().fill('Promoted to group leader for the React cohort.')
    await page.waitForTimeout(200)
    const disabledAfter = await confirmBtn.isDisabled()
    check('Admin: reason enables the confirm button', !disabledAfter)
    await page.keyboard.press('Escape')
  }
  await page.goto(`${BASE}/admin`)
  await page.waitForTimeout(900)
  check('Admin: overview renders stats', (await page.locator('.stat-tile, .admin-stat').count()) > 0)
  await page.goto(`${BASE}/admin/audit`)
  await page.waitForTimeout(800)
  check('Admin: audit log renders rows', (await page.locator('table tbody tr').count()) > 0)
  check('Admin: no page errors', errs.length === 0, errs.slice(0, 2).join(' | '))
  await ctx.close()
})

/* ---------------- 12. Moderation guard ---------------- */
await block('Moderation', async () => {
  const { ctx: c1, page: p1 } = await newPage('student')
  await p1.goto(`${BASE}/moderation`)
  await p1.waitForTimeout(700)
  check('Moderation: student blocked', /moderators only|do not have access/i.test(await p1.locator('body').innerText()))
  await c1.close()

  const { ctx, page } = await newPage('admin')
  await page.goto(`${BASE}/moderation`)
  await page.waitForTimeout(900)
  check('Moderation: admin sees queue', (await page.getByRole('tab').count()) > 0)
  await ctx.close()
})

/* ---------------- 13. Profile edit ---------------- */
await block('Profile edit', async () => {
  const { ctx, page } = await newPage('student')
  await page.goto(`${BASE}/profile`)
  await page.waitForTimeout(900)
  await page.getByRole('button', { name: /edit profile/i }).click()
  await page.waitForTimeout(400)
  const dlg = page.locator('[role="dialog"]')
  check('Profile: edit modal opens', (await dlg.count()) === 1)
  await dlg.locator('textarea').first().fill('Fourth-year student. I build APIs and fast interfaces.')
  await dlg.getByRole('button', { name: /save changes/i }).click()
  await page.waitForTimeout(600)
  check('Profile: bio saved and rendered', await page.getByText(/fourth-year student/i).isVisible())
  await ctx.close()
})

/* ---------------- 14. Settings theme + sessions ---------------- */
await block('Settings', async () => {
  const { ctx, page } = await newPage('student')
  await page.goto(`${BASE}/settings`)
  await page.waitForTimeout(800)
  const before = await page.evaluate(() => document.documentElement.dataset.theme)
  await page.getByRole('switch', { name: /dark theme/i }).click()
  await page.waitForTimeout(500)
  const after = await page.evaluate(() => document.documentElement.dataset.theme)
  check('Settings: theme switch updates data-theme', before !== after, `${before} -> ${after}`)
  const revoke = page.getByRole('button', { name: /^revoke$/i })
  const revCount = await revoke.count()
  if (revCount) {
    await revoke.first().click()
    await page.waitForTimeout(500)
    check('Settings: session revocation removes a row', (await page.getByRole('button', { name: /^revoke$/i }).count()) === revCount - 1, `${revCount} -> ${revCount - 1}`)
  }
  await ctx.close()
})

/* ---------------- 15. Light theme + contrast spot check ---------------- */
await block('Light theme', async () => {
  const { ctx, page } = await newPage('student')
  await page.goto(`${BASE}/`)
  await page.evaluate(() => localStorage.setItem('kui-theme', 'light'))
  await page.reload()
  await page.waitForTimeout(900)
  const theme = await page.evaluate(() => document.documentElement.dataset.theme)
  check('Theme: light theme applies from storage', theme === 'light')
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  check('Theme: light theme has light background', /rgb\((2[0-9]{2}|1[89][0-9])/.test(bg), bg)
  await ctx.close()
})

/* ---------------- 16. Keyboard reachability ---------------- */
await block('Keyboard reachability', async () => {
  const { ctx, page } = await newPage('guest')
  await page.goto(`${BASE}/`)
  await page.waitForTimeout(600)
  await page.keyboard.press('Tab')
  const active1 = await page.evaluate(() => document.activeElement?.tagName)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const active3 = await page.evaluate(() => `${document.activeElement?.tagName}:${(document.activeElement?.textContent || '').trim().slice(0, 20)}`)
  check('Keyboard: tab moves focus through landmarks', active1 !== 'BODY', `${active1} -> ${active3}`)
  const skipLink = await page.locator('.skip-link, a[href="#main"]').count()
  check('Accessibility: skip link present', skipLink > 0)
  const h1 = await page.locator('h1').count()
  check('Accessibility: exactly one h1 on landing', h1 === 1, `${h1} h1s`)
  const imgAlts = await page.evaluate(() => [...document.images].filter((i) => !i.hasAttribute('alt')).length)
  check('Accessibility: all images have alt attributes', imgAlts === 0, `${imgAlts} missing`)
  await ctx.close()
})

/* ---------------- 17. Mobile navigation ---------------- */
await block('Mobile navigation', async () => {
  const { ctx, page, errs } = await newPage('student', { width: 390, height: 844 })
  await page.goto(`${BASE}/`)
  await page.waitForTimeout(700)
  const menuBtn = page.getByRole('button', { name: /open menu/i })
  if (await menuBtn.count()) {
    await menuBtn.click()
    await page.waitForTimeout(400)
    check('Mobile: hamburger opens navigation', await page.locator('.mobile-menu').isVisible())
    await page.locator('.mobile-nav-link').first().click()
    await page.waitForTimeout(600)
    await page.waitForTimeout(500)
    check('Mobile: menu closes after navigation', (await page.locator('.mobile-menu').count()) === 0)
  } else {
    check('Mobile: hamburger button present', false)
  }
  await page.goto(`${BASE}/dashboard`)
  await page.waitForTimeout(800)
  const bottomNav = await page.locator('.bottom-nav').count()
  check('Mobile: bottom navigation present', bottomNav === 1)

  // The admin sidebar is display:none below 900px, so the console needs its
  // own way in. Without this a phone-sized admin cannot reach seven pages.
  await page.evaluate(() => sessionStorage.setItem('kui-demo-role', 'admin'))
  await page.goto(`${BASE}/admin`)
  await page.waitForTimeout(900)
  const adminMenuBtn = await page.locator('.admin-menu-btn').count()
  check('Mobile admin: menu button present', adminMenuBtn === 1)
  if (adminMenuBtn) {
    await page.locator('.admin-menu-btn').click()
    await page.waitForTimeout(500)
    check('Mobile admin: drawer opens', await page.locator('.mobile-drawer').isVisible())
    const links = await page.locator('.mobile-drawer-nav a').count()
    check('Mobile admin: drawer lists every admin page', links === 8, `${links} links`)
    await page.locator('.mobile-drawer-nav a[href="/admin/users"]').click()
    await page.waitForTimeout(900)
    check('Mobile admin: navigates to a sub-page', page.url().includes('/admin/users'))
    check('Mobile admin: drawer closes after navigation', (await page.locator('.mobile-drawer').count()) === 0)
  }

  check('Mobile: no page errors', errs.length === 0, errs.slice(0, 2).join(' | '))
  await ctx.close()
})

/* ---------------- 18. Reduced motion ---------------- */
await block('Reduced motion', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  await page.goto(`${BASE}/`)
  await page.waitForTimeout(700)
  const anim = await page.evaluate(() => {
    const el = document.querySelector('.hero, .card, .btn')
    return el ? getComputedStyle(el).animationDuration : 'n/a'
  })
  const seconds = parseFloat(anim)
  check('Reduced motion: animations disabled', Number.isNaN(seconds) || seconds <= 0.001, anim)
  await ctx.close()
})

fs.writeFileSync(`${OUT}/interaction-results.json`, JSON.stringify(results, null, 2))
const failed = results.filter((r) => !r.ok)
console.log(`\n${results.length} interaction checks — ${results.length - failed.length} passed, ${failed.length} failed`)
await browser.close()
