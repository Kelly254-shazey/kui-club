> **Historical report:** This describes the earlier demo frontend and its test results. It does not describe the current partial Laravel integration. See `API-INTEGRATION.md` for current status and blockers.

# KUI Informatics Club Platform — build report

**Date:** 24 November 2026
**Scope:** frontend only. Vite 8 + React 19 + TypeScript (strict) + React Router 7 + TanStack Query 5.
**Starting point:** no codebase was supplied. Phase 0 confirmed the only inputs were two PDFs, the club
crest and five wireframe screenshots, so every module was built from scratch.

---

## Phase 0 — Inspect inputs

| Input | Finding |
| --- | --- |
| `blueprint.pdf` (41,167 chars) | Actors, three product domains (A Learning, B Community, C Operations), access rules, status vocabularies, an open-questions table and a route map. |
| `frontend-spec.pdf` (29,110 chars) | Design direction, accessibility targets (WCAG 2.2 AA), route-level code splitting, error boundaries, API expectations, build order. |
| `kui-logo.jpeg` | Crest. Sampled palette: deep teal `#093341`, emerald `#29DBA1`, gold `#D9A441`. |
| 5 wireframes (1366×768) | Layout inspiration only — none was duplicated. |

Tooling notes: `pdftotext` was unavailable; extraction used `pypdf`. Node v20.20.2 / npm 10.8.2.

---

## Phase 1 — Requirements traceability

Every blueprint requirement was mapped to a route before implementation. The full matrix lives in
`src/app/Router.tsx` (route map) and `docs/API-INTEGRATION.md` (data contracts). Highlights:

- **Actors** — guest, student, member (subscription), trusted contributor, group leader, admin.
  All six exist as demo roles in `src/data/mock.ts` and drive `can()` in `src/lib/capabilities.ts`.
- **Access = role + membership + ownership**, enforced by Laravel; the UI only reflects it.
  Guards: `RequireAuth`, `RequireAdmin`, `RequireLeader`, `GuestOnly`.
- **Status vocabularies** implemented as typed unions in `src/data/types.ts`
  (`draft | in_review | published | restricted | removed | rejected`, `pending | accepted | declined`,
  `none | active | expiring | expired | payment_pending`, `scheduled | updated | cancelled`,
  `open | under_review | upheld | restored | appealed`).
- **Business rules encoded in the UI:** computing students join automatically, other departments go to
  pending approval; trusted contributors publish without review; premium content is gated on an active
  membership; one active rating per user per project; payment activation only after server verification.
- **Open decisions** (payment provider, plan names/prices, premium scope, approval ownership, OpenAPI,
  notification channels, language scope, data export) are recorded in `docs/API-INTEGRATION.md` §3 and
  were **not** invented.

---

## Phase 2 — Functional testing of every module

Two harnesses were written and run against the dev server:

| Harness | Coverage | Result |
| --- | --- | --- |
| `e2e/smoke.mjs` | 70 route renders — guest and student, every public, auth, app and admin route | 70/70 clean: no console errors, no failed requests, no error boundary |
| `e2e/interactions.mjs` | 67 behavioural checks | 67/67 pass |

Behaviour actually exercised (not just rendered): search narrowing and clearing, type filters,
command palette, 404, invalid sign-in, sign-in redirect, three-step sign-up including the
non-computing approval branch, notification mark-read and delivery switches, Discord invite modal
(both the "not configured" copy and the absence of a guessed link), recording search/topic filter/watch
modal, event register → cancel, group join request, project star rating and commenting, Q&A voting,
membership checkout, admin role-grant reason gating, moderation guard, profile editing, theme switch,
session revocation, skip link, keyboard tab order, mobile hamburger and bottom navigation, reduced motion.

Defects found during Phase 2 and fixed: literal `\u2019` escapes rendering in JSX, broken stepper
layout, clipped auth panel, dead `/membership/history` link, card-number fields contradicting the
"card details never touch this app" claim, icon-only links without accessible names.

---

## Phase 3 — Missing features implemented

Everything was missing, so this phase was the build itself. Beyond the blueprint's route map, the
following gaps were closed:

- `/admin/events` — create, edit and cancel club events with a mandatory cancellation reason.
- Blueprint path aliases so old links keep working: `/sign-up`, `/sign-in`, `/library/upload`,
  `/admin/roles`, `/moderation/queue`, `/moderation/appeals`.
- Moderation tabs are URL-driven (`?tab=appeals`) so views are shareable.
- Skip links in both shells; `SystemLayout` keeps signed-in users in the app chrome on 403/404.
- Fixed a subtle table bug: absolutely-positioned `.sr-only` headers escaped the `.table-wrap` scroll
  box and widened the document at 320px. `.table-wrap` is now a positioning context.

---

## Phase 4 — Discord coding nights and recording archive

`/discord` — hero, live schedule with upcoming/past tabs, community guidelines, FAQ, and an invite
button. **The invite URL is never invented.** It comes from `VITE_DISCORD_INVITE_URL`; when unset the
button opens a modal that explains the administrator must supply it, with the exact `.env.local` line.
`AdminSettings` mirrors the same field and validates the `https://discord.gg/` prefix.

`/discord/recordings` — search, topic chips, month filter, sort, pagination, and a watch modal. Copy
throughout states that Discord attachments are not permanent and that only approved, mirrored
recordings are published. No bot tokens, no scraping, no student Discord credentials anywhere.

---

## Phase 5 — Responsive and UX

- Mobile-first layout; bottom navigation under 1025px, drawer under 1025px, sticky headers.
- `e2e/responsive.mjs`: **434 page states** (7 widths × 2 themes × ~31 routes) — **0 horizontal overflow**,
  0 console errors.
- Fixed during this phase: topbar blowing out to 1066px at 768px, `.dash-columns` and `.meta-grid`
  min-content expansion, stats band forcing four columns on phones, night cards at 320px, long
  unbreakable `code` tokens.
- `prefers-reduced-motion` honoured globally (verified: computed `animation-duration` collapses).
- Skeletons on every query, empty states, error states with retry, offline page.
- Low-bandwidth: every route is its own chunk (87 + main, 110.9 kB gzip for the shell), images are WebP
  at q80 (11 files, 1.0 MB total, largest 152 KB), and no third-party runtime or font CDN is requested.
- Light theme: the one section that keeps a dark photographic surface (`.auth-visual`) pins the dark
  text tokens, so body copy never lands light-on-light. `.hero` **used** to pin them too — that was
  the mint-band problem: in light mode the whole landing opened on a dark teal photo. The light hero
  is now a smoke-white section (no photo) that follows the theme, and the photo returns only in dark
  mode. `.discord-hero` never pinned them — its copy sits on the themed panel, not on the photo.
- Mobile: the Discord hero's four feature items were a 2-column grid down to 320px, which squeezed
  "Moderated, student-first space" into a 4-line column. Now one column under 600px. The media panel
  also lost a `min-height` that, combined with `aspect-ratio`, forced a 352px grid track inside a
  320px viewport and clipped the paragraph's right edge.

### The legibility pass ("it is too tiny")

Two separate reports arrived together: the page scrolled sideways on a phone, and the type was too
small to read. They had different causes.

**Sideways scroll.** `.topbar-actions` was `flex: none`, so its children's min-content — the
sign-up pill plus three icon buttons — set the document width: **447px on a 320px phone**, on every
public route. Fixed by giving the bar away on phones: the sign-up pill leaves it (it is the first item
in the drawer), the icon buttons shrink, and below 380px the notifications bell leaves it too, since
the drawer has a Notifications entry. The bar is 176px at 320px.

**"Too tiny" was measurable, not a matter of taste.** Measuring every text node below 14px found a
type scale whose small end sat at **9.0–11.2px** (`.resource-thumb`, `.badge`, `.event-date-month`,
`.eyebrow`, `.tag`, `.bottom-nav-item`) and **137 inline `fontSize` styles** in JSX that no stylesheet
could override. Two rules now govern the system, both taken from Apple's iOS guidance rather than a
decorative instinct:

| Rule | Before | After |
| --- | --- | --- |
| Nothing a person must read is below | 9.0px | **12.5px** (0.78rem) |
| Nothing a person must tap is below | 34px | **44×44pt** |
| Body copy on a phone | 15.5px | **17px** (iOS body size) |

- Every `font-size` and inline `fontSize` below 0.78rem was remapped monotonically (**89 CSS values,
  116 JSX values**), so the hierarchy survives — a caption is still smaller than a label, it is just
  no longer 9px.
- `src/styles/legibility.css` (loaded last) owns the rest: the body size, a **17px root on phones** so
  every rem in the system grows together instead of being hand-picked, and the 44px touch-target floor
  for buttons, chips, tabs, pagination and the topbar controls.
- The switch is 42×24 — visually right, too short for a thumb. A transparent `::before` extends its
  hit area to 62×44 without moving the painted control.
- Consequences that had to be chased: five 44px controls plus the crest do not fit in 320px (the bell
  leaves the bar), and the larger type exposed **three `1fr` grid tracks that were silently clipping**:
  `.hero-inner`, `.plan-grid` and the admin bar chart all had `1fr` columns, which keep an automatic
  min-content floor — a long unbreakable child (the hero badge, a plan price, a "W11" axis label)
  widened the track past the viewport while `overflow: hidden` hid the evidence. All are now
  `minmax(0, 1fr)`, and the chart shows every other week label below 420px.
- Three search placeholders were truncated mid-word at 320px ("Search projects by name or ta"); they
  are now "Search projects", "Search groups", "Search recordings".
- The guide launcher sat on top of the app shell's tab bar and covered "More". It now clears it.
- Verified with `e2e/responsive.mjs` (**434 states, 0 overflow**), a 31-route × 4-width × 3-role sweep
  (**0 overflow**), and `e2e/a11y.mjs` (0 violations) — larger type does not change any colour
  pair, so the contrast results hold.

---

### Dark is the default (2026-11-25)

The brief changed: dark mode is now what a first visit sees. Three things had to agree, or the page
would flash:

| Layer | Change |
| --- | --- |
| Tokens | Already correct — `:root` carries the dark ramp, `[data-theme='light']` overrides it. Nothing moved. |
| `ThemeProvider` | Initial state was `stored === 'dark' ? 'dark' : 'light'`, i.e. light unless you had opted in. Inverted: **dark unless `kui-theme=light` is stored.** |
| `index.html` | An inline script applies a stored `light` **before first paint**, so the browser never paints dark and then repaints light. |
| `theme-color` | `#06343D` → `#071F2B`, the dark `--bg`, so the phone's UI chrome matches the page. |

Verified: a fresh profile paints `dark` on the first frame (`rgb(7, 31, 43)`), a stored `light`
survives a reload, and the toggle still persists both ways.

### Portal audit (2026-11-25) — "all portals and their pages"

`e2e/portal-audit.mjs` walks **35 routes across the four portals** (public, auth, student app, admin) at
1440px and 390px, checking horizontal overflow, children clipped by an ancestor, text under the 12.5px
floor and console errors. Result: **0 issues** after the fixes below.

| Finding | Portal | Fix |
| --- | --- | --- |
| **The admin console had no navigation on a phone.** `.admin-sidebar` is `display: none` below 900px and nothing replaced it — an admin could reach the overview and nothing else. | admin | Added a mobile drawer to `AdminLayout` (menu button in the topbar, backdrop, all 8 destinations, preview-as, sign out). 5 interaction checks cover it. |
| The guide launcher sat **on top of** the mobile drawer backdrop (900 vs 850). | all | Backdrop raised to 950. A modal drawer must not share the screen with a floating button. |
| The guide launcher was a bare icon in the corner — easy to miss for a feature whose job is "direct people how to navigate". | all | It reads **"Guide"** next to the icon on desktop; the compact round launcher stays on phones. |
| `**bold**` and `` `code` `` in the markdown hint rendered at 11.3px. | app | `.answer-text code` 0.8em → 0.92em (12.95px). |
| The 12-week admin chart lost its right edge behind `overflow: hidden` at 320px. | admin | `minmax(0, 1fr)` track, 4px gap, every other week label hidden below 420px. |
| `.page-head-actions` badge ("Trusted contributor · publishes instantly") was one unbreakable line. | app | Wraps, and the badge text wraps with it. |

### Backend readiness (2026-11-25) — "ready to receive the backend"

Before this pass the app was *not* ready, in a way that would have bitten on day one: 34 feature modules
imported `mockApi` directly, and six pages imported the raw mock **arrays** to build filter chips. The
moment a real backend answered, the list would update and the filters would still show demo values.

**The seam.** Every page now imports `api` from `src/api/index.ts` and nothing else.

| Piece | Path | Role |
| --- | --- | --- |
| Seam | `src/api/index.ts` | The only import in feature modules. `VITE_API_MODE` picks the implementation. |
| Contract | `src/api/contract.ts` | `ApiClient` **derived from the mock's own type** — add a method to the mock and every other implementation fails to compile until it matches. |
| Transport | `src/api/http.ts` | Bearer token, single-flight 401 refresh with one replay, terminal-401 sign-out via `kui:unauthorized`, 422 field details, timeouts, offline. No endpoint paths. |
| Live placeholder | `src/api/index.ts` | Satisfies `ApiClient`, refuses every call with `ApiNotAvailableError` naming the method. |
| Config | `.env.example` | Every `VITE_*` variable, with what happens when it is unset. |

**No invented endpoints.** `VITE_API_MODE=live` throws rather than guessing a path. Verified end to end
by running the app in that mode: every data page renders its own error state, the landing renders
**0 demo project cards** and an honest "we could not load the showcase" message, and a toast fires for
background queries. Nothing silently shows demo data as if it were real.

**Nothing fails silently.** 28 files used `useQuery` with no error branch. Every page-level query now
has one (`ErrorState` with retry), and a global `QueryCache`/`MutationCache` handler toasts for the
background queries nobody is listening to — deduplicated per message so four simultaneous 500s do not
stack four toasts.

**The mock leak, closed.** Ten pages imported `@/data/mock` directly:

| Page | Was | Now |
| --- | --- | --- |
| Projects, Groups, Ideas, Questions, Events, Forums | facet chips counted from the mock arrays | derived from the **query result** |
| Landing | 3 featured projects + upcoming events from the mock arrays | `api.projects.list` / `api.events.list` |
| Discord | past recordings and the archive count from the mock arrays | `api.recordings.list` / `api.events.list` |
| Recordings | topic chips from the mock array | **`api.recordings.facets()`** — a paginated list cannot know its own facets |
| Resources | per-type counts from the mock array | **`api.resources.facets()`** — same reason |
| Ask a question | duplicate scan over the mock array | `api.questions.list` |

Two `facets()` methods were added to the contract because a **paginated** list genuinely cannot produce
them. That is the pattern the backend will need to provide; the mock implements it over its own data so
the contract stays honest. `DEMO_USERS` in `AuthContext` is the one remaining mock import, and it is
correct there — it *is* the demo identity provider until real auth exists.

**Migration is now additive.** Write `src/api/live.ts` against `ApiClient`, change one line in
`src/api/index.ts`, and the compiler lists every method still owed. Full plan in
`docs/API-INTEGRATION.md` §5.

### The colour system (the club's crest, blended with the university's colours)

**The mark keeps its own colours.** The crest was supplied as a JPEG and sampled by pixel frequency,
not guessed: deep teal `#093341` (65% of the image), emerald `#29DBA1`, and gold braces around
`#D9A441`. The logo's fills are exactly those — no recolouring, no substitution. Only its geometry
was ever rebuilt, as crisp SVG.

**Everything else is a blend with Kibabii University's corporate colours** (royal blue `#172D5E`,
gold `#E3B140` / `#F5C340`, white):

- The **accent** is the crest emerald `#29DBA1` — links, focus rings, active states, primary buttons.
- The **deep surfaces** are a teal⇄royal-blue mix (`--bg #071F2B`), so the dark theme reads as the
  university's navy *through* the club's teal rather than as either one alone.
- **Gold** is shared: the crest braces and the university's official gold sit in the same family, so
  `--gold-300 #E3B140` covers both premium/pinned flags and the hero's closing word.
- **`--royal-500 #24488C`** exists as a token in its own right and is used in gradients and washes,
  so the university's blue is present without competing with the emerald for "click me".

**Background: smoke white by default.** The app now opens in the light theme on `#F5F6F7` — a
neutral smoke white with no mint cast — and dark mode is an opt-in toggle. The light hero is no
longer a photographic dark band: the mint circuit-board photo is dropped in light mode and replaced
with soft emerald and royal-blue washes, white cards and dark ink. The photo returns in dark mode,
where it belongs to the same teal family as the crest.

**Rules enforced**

1. **Hue is stable across themes; only lightness moves.** Warning is always amber-orange — never
   brown in one theme and gold in the other. Every semantic ink is redefined per theme.
2. **A pill is mixed from its own ink** with `color-mix(in srgb, var(--warning) 12%, transparent)`,
   so a badge and its label can never drift apart.
3. **One meaning per colour.** Emerald = brand + positive/active. Amber = needs attention. Red =
   ended/blocked. Cyan = informational/scheduled. Violet = appeals. **Grey = taxonomy** (event type,
   resource type, project category, topic) — categories are labels, not signals.
4. **Solid emerald fills carry a fixed ink.** `--accent-fill #29DBA1` and `--accent-ink #062A33`
   never change with the theme, so a primary button is always dark-on-emerald at 8.47:1.

**The mark is the supplied artwork, not a redrawn approximation.** The crest arrives as
`public/images/kui-crest.png` — a tight crop of the club's own JPEG with the deep-teal field left
intact, shown as a rounded badge at 44px in the header and 52px in the footer. Nothing is vectorised,
recoloured or simplified, so the band, the emerald disc and the gold braces are exactly as supplied.
An earlier pass had replaced it with a hand-built SVG; that was the wrong call and is gone.

**The background photograph is a photograph of people.** `hero-human.jpg` shows four computing
students laughing around one laptop in a lab — the point of the club, not a circuit board. It is used
in both themes: in light mode it sits under a smoke-white scrim (0.99 → 0.10) so the copy stays
legible while the faces read through on the right; in dark mode it sits under a teal-navy scrim.
The sign-in panel uses the same shot, so the human thread continues past the landing page.

**Colour coding, surface by surface.** The header is smoke white with a hairline; the active nav item
is a solid emerald pill with the fixed dark ink, so "where am I" is answered by colour alone. Cards
are white with teal hairlines, category tags stay grey, and statuses keep their semantic inks. The
footer is the one deliberate brand block: the crest's deep teal in both themes, emerald column
headings, gold for the "built by students" line, and a royal-blue wash in the corner so the
university's blue is present without competing. Avatar tones were re-derived from the same palette,
each paired with an ink that clears 4.9:1 on its lightest stop.

**Verified:** every ink was measured against its *own* 12% tint blended over the panel, because axe
computes the blended colour rather than the raw ink. All sixteen ink/theme pairs pass; the full axe
route × theme × role matrix reports **0 violations**. One real defect surfaced this way — dark
`--danger` measured 4.16:1 against the dashboard's card backdrop rather than the 4.70:1 it scored on
a plain panel — and was lightened to `#FF8A8A` (5.08:1 there, 5.73:1 on the plain panel).

| Token | Dark ink | Light ink | Used for |
| --- | --- | --- | --- |
| accent | `#6FE9C7` | `#086B50` | brand accent, positive status |
| success | `#4ADE80` | `#166534` | confirmed, approved, upheld |
| warning | `#FB923C` | `#A83A0A` | pending, in review, waitlist |
| danger | `#FF8A8A` | `#B91C1C` | cancelled, suspended, high severity |
| info | `#38BDF8` | `#0C6782` | informational, low severity |
| purple | `#C4B5FD` | `#6D28D9` | appeals |
| neutral | `#A9B6CC` | `#4B5B73` | taxonomy labels |
| gold | `#E3B140` | `#8A5A00` | premium, pinned, elevated |

### The guide — navigation help that is honest about what it is

People do not read navigation; they ask. So there is a floating guide on every page
(`src/features/assistant/`) that answers "where is…" and takes you there.

**It is not an LLM and does not pretend to be one.** `guide.ts` is a small, inspectable router:
twelve intents, hand-written replies, and links that point at real routes. It matches an utterance
by requiring *every* word of a keyword to appear (with light stemming, so "papers" finds "paper"),
then scores by phrase length — a scattered pile of one-word overlaps cannot win. When nothing
matches it says *"I did not catch that, and I would rather say so than guess"* rather than inventing
an answer. Eleven unit tests pin this behaviour, including the two failure modes that matter: a
guest asking to upload is sent to sign-in rather than to a page they cannot use, and a non-admin
asking for the moderation queue is told to ask Dr. Grace instead of being linked somewhere forbidden.

**It is personal without being creepy.** The greeting uses the signed-in person's name, offers
different shortcuts for guests, members and admins, and never claims knowledge it does not have.
"Custom for everyone" here means *relevant to who you are*, not *surveilling you* — nothing is
stored, nothing is sent anywhere.

**It is a real dialog, not a div with a shadow.** `role="dialog" aria-modal="true"`, focus moves in
on open and returns to the launcher on close, Tab is trapped, Escape closes, the log scrolls to the
newest message, and on screens under 560px it becomes a bottom sheet. Opening it adds zero axe
violations, including the `best-practice` tag set.

### Visual restraint (the "does not look generated" pass)

The fastest way to make an interface look machine-generated is a gradient headline, a neon glow and
a dozen competing accents. All three are gone:

- The hero's accent phrase is **flat emerald**, not a four-stop gradient — one colour, doing the work.
- Radii moved to 8 / 12 / 16 / 22 / 28 and buttons became **pills**, which is what gives the surface
  its calm: nothing on screen has a hard corner except the content itself.
- Shadows went from tight dark edges to **wide, low-opacity** ones (`0 24px 48px -30px`), so cards sit
  *on* the page rather than being punched out of it.
- Cards carry a hairline plus a whisper of shadow, not a heavy border; hover lifts 2px, not 3.
- Glows were cut roughly in half everywhere they survived.

The photography is unchanged — students in a lab, not a circuit board — and the palette is still the
crest's emerald on smoke white, with gold only where it means something.

### Portals and routing (fixed after review)

Three shells exist — public, student app, admin console — and they disagreed about where each identity
belongs. Concrete faults found and fixed:

| Fault | Symptom | Fix |
| --- | --- | --- |
| Admin landed on the student dashboard | Signing in as Dr. Grace put you in `/dashboard`, in the student shell | `homeFor(user)` resolver; sign-in, `GuestOnly` and the switcher all use it |
| First visit opened signed in | A brand-new visitor saw "Brian / Student" in the header | `readInitialRole()` defaults to `guest` |
| `/moderation` had no guard | Any student could load the moderation queue | New `RequireModerator` → `/403` for non-moderators |
| `/moderation` was orphaned | No link to it from either shell | Added "Moderation queue" to the admin nav |
| `/my/reports` was orphaned | No link to it anywhere | Added "My reports" to the student nav |
| Admin shell had no switcher or sign-out | Once in `/admin` you were stuck there | "Preview as" added to the admin sidebar |
| Three copies of the role list | Labels differed per shell ("Member" vs "Member (paid student)") | Single `DEMO_OPTIONS` in `src/lib/demo.ts` |

**Switching identity mid-route** was the subtle one. Changing role while sitting on `/admin` made the
admin guard see a non-admin user and bounce to `/403` before the navigation won; changing role *before*
entering `/admin` had the guard reject the still-non-admin user. `useDemoSwitch()` handles both
directions — the URL moves first when leaving the console, the identity moves first when entering it —
with the pending switch held at module scope because the dropdown that owns the `<select>` unmounts
itself on change.

**Verified:** 12/12 transitions across the identity matrix (6 targets × starting from `/admin` and
`/dashboard`) land on the right path in the right shell as the right person; guests have no switcher by
design because they are signed out. Covered by unit tests in `capabilities.test.ts` and `demo.test.ts`.

### Calendar integration (Google Calendar + .ics)

"Add to calendar" used to mean one thing: download an `.ics` file and hope the user imports it. That is
not what a student means by "add it to my calendar". There are now two paths:

**Add to Google Calendar** (primary). This opens `calendar.google.com/calendar/render?action=TEMPLATE`
with the event pre-filled, in a new tab. The reader is already signed in to their own Google account, so
one confirmation click puts the event in **their** calendar — no API key, no OAuth client, no backend.

Worth being explicit about the limit: this does **not** silently write to someone's calendar. Doing that
would require a Google Cloud client ID, an OAuth consent screen and a server-side token exchange, and
none of that exists here. A frontend that appears to write to a stranger's calendar without consent
would be worse than useless. The template link is the correct, documented approach for this use case.

**Download .ics** (secondary) stays for Outlook, Apple Calendar and Thunderbird.

Both paths convert **East Africa Time (UTC+3, no DST) to a real UTC instant** first. The previous `.ics`
emitted a bare local timestamp (`20261203T190000` with no zone), which RFC 5545 interprets in the
*reader's* timezone — so the same event landed three hours off for anyone not in Nairobi. The Google link
also sets `ctz=Africa/Nairobi` so it displays in campus time wherever the reader is.

Covered by 10 unit tests in `src/lib/calendar.test.ts`: EAT→UTC conversion (including the midnight
crossover), the render endpoint, the `dates` range, query-string escaping for titles containing `&`,
and RFC 5545 escaping of commas and semicolons in `.ics` fields.

## Phase 6 — API review

Full review in `docs/API-INTEGRATION.md`. Summary:

- The app makes **zero** calls to `/api/v1`; every page reads `mockApi`.
- `src/api/http.ts` is a real transport (cookies, CSRF hook, timeout, normalised errors) that is
  deliberately endpoint-free because **no OpenAPI spec exists**.
- 40+ required endpoints are listed as **proposals and backend dependencies**, grouped by domain.
- Eight blocking contract decisions are recorded as open stakeholder questions.
- The UI's error handling for 401/403/404/409/422/429/network is documented and implemented.

---

## Phase 7 — Security and accessibility

**Accessibility** — `e2e/a11y.mjs` runs axe-core (WCAG 2.2 A/AA + best practice) over 46 page states
(public, student and admin routes in both themes): **0 violations**.

> **Correction to an earlier claim.** The first version of that harness listed the tag set
> `wcag2a, wcag2aa, wcag21aa, wcag22aa, best-practice` and **omitted `wcag21a`**, so the WCAG 2.5.3
> *Label in Name* rule never ran. Re-running with the complete tag set surfaced **8 real defects**
> (`label-content-name-mismatch`, serious): brand link, search trigger, notification bell, account menu,
> project cards, resource cards, recording thumbnails and the auth logo all had `aria-label` text that
> did not contain the visible text. All eight are fixed — the control's visible text is now part of its
> accessible name — and the harness ships with `wcag21a` included. Lesson recorded: a passing scan only
> proves the rules that were actually configured to run.

Fixed to get there: nested interactive controls in notification rows, icon-only links without names,
`aria-label` on a plain `div`, missing landmarks on auth pages, duplicate sidebar landmarks, heading
order in footers and card grids, and 23 colour-contrast failures (text tokens, badge variants and
danger buttons in light theme).

**Security** — no `dangerouslySetInnerHTML`; the Markdown renderer escapes raw HTML and only links to
`http(s)`/root-relative URLs; every `target="_blank"` carries `rel="noopener noreferrer"`; `safeUrl()`
guards every stored external link; no secrets in the bundle (only `VITE_*` public values); role checks
are cosmetic and documented as such — Laravel is the boundary.

---

## Phase 8 — Regression tests, build, lint

| Check | Command | Result |
| --- | --- | --- |
| Unit tests | `npm test` | **76 passed / 0 failed** (11 files) |
| Type check | `npx tsc -b` | **0 errors** (strict, `noUnusedLocals`, `noUnusedParameters`) |
| Lint | `npm run lint` | **0 errors**, 16 warnings (documented below) |
| Production build | `npm run build` | **passes**, 88 chunks (87 route-level + main), main bundle 110.9 kB gzip |
| Route smoke | `node e2e/smoke.mjs` | 70/70 |
| Interactions | `node e2e/interactions.mjs` | 72/72 |
| Responsive | `node e2e/responsive.mjs` | 434/434 — 0 overflow, 0 console errors |
| Mobile sweep | `node e2e/mobile-sweep.mjs` (31 routes × 320/360/390/414 × guest/student/admin) | **0 overflow** |
| Type scale | `node e2e/type-scale.mjs` | no text node below 13.3px at 320 or 390px |
| Touch targets | `node e2e/touch-targets.mjs` | no control below 44×44 at 390px, except inline text links |
| Accessibility | `node e2e/a11y.mjs` | 0 violation instances |
| Accessibility, guide open | `node e2e/a11y-guide.mjs` (2 themes × 3 roles × 4 routes) | 0 violations |
| Portal audit | `node e2e/portal-audit.mjs` (35 routes × 4 portals × desktop + mobile) | 0 overflow, 0 tiny text, 0 console errors |
| Live-mode failure | `node e2e/live-mode-failure.mjs` | 0 pages render demo data; 6 show an inline error state |

Remaining lint warnings (all non-blocking): 11 × `react(set-state-in-effect)` (session/theme
synchronisation), 4 × `react(only-export-components)` (deliberate co-location of a component and its
helper in one file), 1 × `no-did-update-set-state` (error-boundary reset).

---

## Phase 9 — Final report

### Module status

| Module | Initial status | Final status | Tests passed | Remaining issues |
| --- | --- | --- | --- | --- |
| Design system & tokens | Not present | Complete — crest teal/emerald blended with KIBU royal blue + gold, **dark default** + smoke-white theme, Space Grotesk/Inter/JetBrains Mono, pill buttons and Apple-quiet surfaces | Contrast verified by axe (0 violations), both themes | Fonts are self-hosted via Fontsource; no subsetting audit |
| UI primitives (22 components) | Not present | Complete — pill buttons, no gradients | Button 5, Tabs 2, RatingStars 4 | — |
| Type scale & touch targets | 9.0–11.2px captions, 34px buttons | Complete — 12.5px reading floor, 44×44 tap floor, 17px body on phones | `e2e/type-scale.mjs` (no text node below 13.3px at 320/390), `e2e/touch-targets.mjs` (no control below 44px except inline text links) | Chip rows wrap to 5–6 lines on a 320px phone; a collapsible filter panel would shorten the page |
| Layouts, routing, guards | Not present | Complete — 4 shells, lazy routes, 4 guards, error boundary | 70 route renders, alias redirects | Route-level `loader`/`action` not used (no backend yet) |
| Home / landing | Not present | Complete — hero, pulse, features, showcase, testimonials, FAQ | Route render, 0 console errors, axe clean | Copy is demo copy; needs club sign-off |
| Auth (6 pages) | Not present | Complete — validation, password toggle, multi-step sign-up, approval branch | SignUp 3 unit, 6 interaction checks | No real session; demo sign-in only |
| Resources (3 pages) | Not present | Complete — filters, pagination, detail, upload with review copy | Search/filter/clear interactions | Upload does not persist (no endpoint) |
| Projects (3 pages) | Not present | Complete — browse, detail with rating + comments, new/edit form | Rating + comment interactions | Draft persistence is sessionStorage only |
| Q&A (3 pages) | Not present | Complete — list, markdown answers, votes, ask with duplicate notice | Voting + answer interactions | — |
| Ideas | Not present | Complete | Route render | — |
| Forums (2 pages) | Not present | Complete — categories, thread replies | Route render | Reply does not persist |
| Groups (3 pages) | Not present | Complete — browse, detail, leader console | Join-request flow | Leader actions are local state only |
| Events (2 pages) | Not present | Complete — list/calendar, detail, `.ics`, register/cancel | Register → cancel round trip | Capacity is client-enforced in demo |
| Dashboard | Not present | Complete — stats, activity, announcements, quick actions | Route render + axe | — |
| Membership & payments | Not present | Complete UI — plans, server-verified checkout copy, history | Checkout modal, honest-payment copy check | **Payment is simulated**; provider undecided; prices are demo |
| Notifications | Not present | Complete — tabs, mark read/all, delivery switches, 45s polling | Mark-all, tab filter, switch toggle | No push channel; no backend persistence |
| Discord coding nights | Not present | Complete — schedule, guidelines, FAQ, configurable invite | Invite modal copy, no guessed link | Invite URL intentionally unset until admin supplies it |
| Recording archive | Not present | Complete — search/topic/month/sort/pagination, watch modal | Topic filter, search, modal | Recording URLs come from admin data only |
| Admin overview | Not present | Complete — stats, weekly chart, attention queue, audit list | Route render + axe | Numbers are mock |
| Admin users & roles | Not present | Complete — filters, table, role modal with mandatory reason | Guard block, modal, reason gating | Audit writes are simulated |
| Admin payments | Not present | Complete — stats, filter table, reconciliation modal | Route render + axe | No provider API |
| Admin reports | Not present | Complete — queue, decisions, appeals | Route render + axe | — |
| Admin events | Not present | Complete — create/edit/cancel with reason | Route render, modal open, 8 rows | Changes are local state |
| Admin audit | Not present | Complete — append-only table, filters | Row count check | — |
| Admin settings | Not present | Complete — Discord invite validation, feature flags | Route render + axe | Flags are local state |
| Moderation | Not present | Complete — queue/appeals/decisions, reason required, URL tabs | Guard block, tab render | Decisions are local state |
| My reports | Not present | Complete | Route render | — |
| Profile & settings | Not present | Complete — edit modal, theme, sessions, removal request | Edit + save, theme switch, session revoke | 2FA button explains it is pending backend |
| Search & command palette | Not present | Complete — grouped results, Ctrl+K, keyboard navigation | Palette opens, grouped results | Search is client-side |
| Guide (navigation assistant) | Not present | Complete — 12 intents, role-aware greeting, action links, dialog a11y, mobile sheet | 11 unit tests + axe 0 with the panel open | Rule-based only; a real assistant would replace `answer()` |
| Error states | Not present | Complete — 403, 404, offline, route fallback, error boundary | 404 render, guard redirect | — |
| API layer | Not present | **Complete seam** — `api` is the only import in 34 feature modules; `ApiClient` derived from the mock's type so implementations cannot drift; transport handles bearer tokens, single-flight 401 refresh, terminal sign-out, 422 field details | 6 contract tests, 76 total, type check, live-mode failure path verified | **No `/api/v1` calls yet — blocked on the OpenAPI spec.** `VITE_API_MODE=live` refuses every call with `ApiNotAvailableError` rather than faking a response |

### Honest limits

1. **Nothing talks to a backend yet.** Every list, write and confirmation is simulated in the browser;
   refreshing loses local changes by design. The seam to change that is one file (`src/api/index.ts`),
   the contract is typed, and the transport already handles tokens, refresh and field errors — but no
   endpoint has been invented to fill it.
2. **Payment is a simulation.** The UI never claims otherwise — the checkout modal says so explicitly.
3. **The Discord invite is unset** until an administrator provides it.
4. **E2E scripts are not part of `npm test`**; they need Playwright and a running server (see `e2e/README.md`).
5. **Lint warnings remain (16)**, all documented above; none are errors.
6. **The guide launcher floats over content**, as any FAB does — on a wide table it can cover a row's
   action button until you scroll. A draggable or edge-collapsing launcher would fix it; that is a
   design decision, not a defect.

### Running it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # 59 unit tests
npm run build        # production build
npm run lint         # 0 errors
```
