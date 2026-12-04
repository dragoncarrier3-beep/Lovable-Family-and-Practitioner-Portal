# PLECS Family & Practitioner Portal — Interactive Demo

An interactive, client-ready **demonstration** of the PLECS Learning portal: a warm, phone-first parent portal, a calm practitioner caseload console, and an admin area — all sharing one data layer, so an action in one view shows up in the others.

> **Fictional data only.** Every family, child, practitioner and organisation is invented. Data lives in your browser (localStorage) and is filtered in the interface. That is **not** production security — see [Production limitations](#production-limitations).

---

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build
npm run test:alloc   # allocation engine fixtures (3 families, both gateway modes)
```

Node 18+ recommended. No API keys, databases or environment variables are needed.

### Deploy to Vercel

1. Push the folder to a Git repository and **Import Project** in Vercel (or run `npx vercel`).
2. Framework preset: **Vite** · Build command `npm run build` · Output `dist`.
3. No environment variables. `vercel.json` already rewrites every route to `index.html` so deep links (e.g. `/practitioner/family/fam-oliver`) work on refresh.

---

## The 5-minute presentation

Open the **Presenter guide** in the dark top bar — each step switches persona and opens the right screen, and a timer can record the walkthrough. **Reset** (top bar) restores the starting data before a presentation.

| # | Persona | What to show |
|---|---|---|
| 1 | Sarah (parent) | Home: Oliver's nine colour-coded areas, Round 2 journey, this week's activities |
| 2 | Sarah | Tick **Practise the bedtime routine** |
| 3 | Sarah | Sleep moves 70% → 75% — calculated from the points ledger |
| 4 | Sarah | Submit the **weekly check-in** (privacy note beside free text) |
| 5 | Emma (coach) | Overview KPIs: check-ins received 6 → 7; priority action centre |
| 6 | Emma | Weekly forms — Oliver's new check-in at the top |
| 7 | Emma | Oliver's family workspace (the view is logged in the audit trail) |
| 8 | Emma | Questionnaires → complete Nutrition Level 2 *together on a call* (“Fill sample answers”) → explained recommendation |
| 9 | Emma | Goal planning: approve, set date, **Publish plan**; Consult actions: publish “Practise a consistent evening routine this week.” |
| 10 | Sarah | The new goal and consult action appear in This week |
| 11 | Emma | Reviews: rate “Build a consistent evening routine” 3–4 → it graduates and the next goal is recommended |
| 12 | Sarah | Ask Nat: a suggested question, then the safety-escalation demo |
| 13 | Jess (Foundations) | Five areas only — no literacy, specialist questionnaires or centre-only steps |
| 14 | Emma | Program insights + the adjustable, clearly labelled efficiency estimate |

Other personas: **Daniel** (partner-centre practitioner — sees only his organisation's two families) and **Program Admin** (everything). `/signin` previews sign-up, consent, two-factor and session timeout.

---

## Architecture

- **Vite + React 18 + TypeScript**, Tailwind CSS, Radix primitives in shadcn-style components (`src/components/ui`), Lucide icons, Recharts, Framer Motion, Sonner toasts, canvas-confetti.
- Brand: Chelsea Market (headings) + Poppins (body); PLECS colours as soft accents; one accent per goal area (`src/lib/areas.ts`).

```
src/
  data/        types.ts (domain model) · goalBank.ts (sample bank, resources, codes) · seed.ts (fictional dataset, relative dates)
  lib/         engine.ts (pure allocation / graduation / level rules) · dates.ts · askNat.ts · areas.ts
  store/       store.ts (repository + subscription) · actions.ts (every mutation) · selectors.ts (derived figures, access filter)
  components/  layouts, demo bar & presenter guide, Ask Nat panel, questionnaire runner, UI primitives
  pages/       parent/ · practitioner/ · admin/ · shared/ (welcome, sign-in preview, insights, notifications)
scripts/       test-allocation.ts
```

- **Repository pattern.** UI reads state through `useDemo()` and changes it only through `store/actions.ts`. The `DemoRepository` interface (`load/save/clear`) is implemented with localStorage today; in production each action becomes a Lovable Cloud query or server function, without rewriting screens.
- **Everything is calculated.** Progress bars, KPIs, flags and insights come from selectors over the underlying records (points ledger, tasks, forms, consults) — nothing on a dashboard is hard-coded.
- **Pure engine.** `src/lib/engine.ts` has no React or storage, so it can be unit-tested and ported to a database/edge function.

---

## Demo assumptions (all configurable in Admin → Allocation rules)

| Rule | Demo value | Status |
|---|---|---|
| Ordering | rated 3–4 never selected → gateway first → lowest rating → sequence (alt: gateway = sequence 0) | to confirm vs Excel |
| Active goals per area | 2 (manual additions warn, never block) | from brief |
| Active goals in total | 14 | to confirm |
| Graduation | 2 consecutive reviews at 3–4 **and** ≥ 10 goal points | proposed |
| Points | 5 per task (awarded once), 5 per rating-improvement step, 100 per area level; never decrease from ratings | proposed |
| Next-level questionnaire | gateways held + 75% of the level achieved; safety net opens it if no goal is waiting | proposed |
| Progress target | 10 goals per area (“6 of 10 goals achieved”) | proposed |

- **Sample goal bank** of ~100 goals across nine areas. The **10 gateway goals** follow the brief's wording; all other goals, focus areas, activities and resources are invented. The real 339-goal bank is imported from the spreadsheet.
- **Assessment codes** are invented (`DEMO-…`) to show the code → target mapping.
- **Ask Nat** uses deterministic sample answers and keyword safety rules — no AI API. Answers are illustrative and not written by Natalie.
- **Efficiency comparison** is an adjustable, illustrative estimate (default 400 → 110 min/week = 290 min, 72.5%, ≈ 251 h/year). It is not a measured result. “Prototype measurements” lists real interaction timings recorded in this browser only.

---

## Production mapping (Lovable Cloud)

- **Tables** mirror `src/data/types.ts`: organisations, programs, profiles, user_roles, families, family_practitioners, goal_bank, family_goals, goal_ratings, tasks, point_events, check_ins, learning_forms, consults, session_feedback, school_dates, ask_nat_messages, notifications, audit_log, resources, onboarding_steps, notices, questionnaire_runs, assessment_codes, assessment_results.
- **Row-level security** (never loosened to “fix” a blocked query):
  - Parents: rows where `family.parent_user_id = auth.uid()`.
  - Practitioners: family's `org_id` = their organisation **and** a `family_practitioners` row for them.
  - Admin: all rows, via `has_role(auth.uid(), 'admin')`.
- **Roles** in a separate `user_roles` table, checked by a `SECURITY DEFINER` `has_role()` function. A `handle_new_user` trigger always inserts `parent`, ignoring any sign-up metadata. No insert/update policy lets a user touch their own role; only admin sessions can.
- **Two-factor** enforced in policies via the JWT `aal2` claim (not just the UI); authenticator app first, SMS/email code fallback for parents. Shorter session timeout for practitioners.
- **Audit triggers** on family-scoped tables; profile views logged through a server function.
- **Server functions** for allocation/graduation, notification emails (generic text only), and Ask Nat (server-side AI over approved guide content, no child names or health results sent).
- **Region**: choose Asia Pacific when enabling the backend, after confirming with Lovable exactly where that data is stored.

## Production limitations

- Frontend filtering and localStorage are **demonstration behaviour, not security**. Anyone with the browser can read the demo data.
- Authentication, two-factor, emails, push notifications and Ask Nat escalations are **simulated** — nothing is sent.
- No claim is made of Australian privacy compliance, data residency or a completed security test. Those belong to the production build (RLS, admin-only roles, enforced 2FA, secure sessions, independent security check).
- LearnDash single sign-on and course-progress sync are **not** implemented; “My courses” links to plecslearning.com.au.

## Testing checklist

```bash
npm run typecheck    # TypeScript
npm run build        # production build
npm run test:alloc   # 3 fixture families × 2 gateway modes — must print “All … cases passed”
```

Manual: run the presenter guide end to end; check 375 / 390 / 768 / 1440 px widths; confirm Sarah sees only Oliver, Daniel sees only Archie and Zoe, Jess sees five areas; tick and un-tick a task to confirm points are never awarded twice; reset the demo.
