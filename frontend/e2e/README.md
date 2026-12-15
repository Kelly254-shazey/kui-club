> **Historical demo harnesses:** These scripts rely on the removed demo roles/mock services and have not been updated or rerun for the Laravel integration. Do not use their earlier results as evidence for the current build.

# End-to-end checks

These scripts drive the built app in a real browser. They are **not** part of `npm test` — they need a
running dev server and Playwright installed locally.

```bash
npm i -D playwright axe-core
npx playwright install chromium
npm run dev -- --host 0.0.0.0 --port 5173     # terminal 1
node e2e/smoke.mjs                            # terminal 2
```

`BASE_URL` overrides the target, e.g. `BASE_URL=http://127.0.0.1:4173 node e2e/smoke.mjs` against `vite preview`.

| Script | What it asserts | Output |
| --- | --- | --- |
| `smoke.mjs` | Every route renders for guest and student with no console errors, no failed requests and no error boundary. | `.smoke/smoke-results.json`, screenshots |
| `responsive.mjs` | 434 page states across 320–1440px and both themes have no horizontal overflow and no console errors. | `.smoke/responsive-matrix.json`, screenshots |
| `interactions.mjs` | 67 behavioural checks: sign in, sign-up steps, filters, tabs, modals, registration, joining, rating, comments, admin guards, role reasons, theme switching, keyboard and mobile navigation. | `.smoke/interaction-results.json` |
| `a11y.mjs` | axe-core (WCAG 2.2 AA + best practice) across public, student and admin pages in both themes. | `.smoke/a11y.json` |
| `type-scale.mjs` | Prints the smallest rendered text on the busiest mobile routes at 320 and 390px. Anything under 14px is listed — the reading floor is 12.5px. | stdout |
| `touch-targets.mjs` | Lists every interactive control under 44×44 at 390px. Inline text links are expected; anything else is a defect. | stdout |
| `mobile-sweep.mjs` | 31 routes × 4 phone widths (320/360/390/414) × 3 roles (guest/student/admin): no document-level horizontal overflow. | stdout |
| `a11y-guide.mjs` | axe-core with the guide panel open — 2 themes × 3 roles × 4 routes. | stdout |
| `portal-audit.mjs` | Every route in every portal (public, auth, app, admin) at desktop and phone: horizontal overflow, clipped children, text under 12.5px, console errors. | stdout, screenshots |
| `live-mode-failure.mjs` | With `VITE_API_MODE=live` and no live client: asserts no page silently renders demo data — each shows an error state instead. | stdout |

`.smoke/` is scratch output and is not committed.
