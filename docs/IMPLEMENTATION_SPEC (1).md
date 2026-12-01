# substrate — Mobile App Implementation Spec

**Audience:** coding agents implementing the Android/iOS client and its supporting API.
**Scope of this document:** the design system, the five dashboard-area screens, every interaction in the approved prototype, and the backend contracts those screens depend on.

**Reference prototype:** `substrate-android-interactive.html`. Where this document and the prototype disagree, this document wins. The prototype's hardcoded arrays are throwaway fixtures — do not port them as production data.

---

## 0. Ground rules

Read these before writing code.

1. **Build the design system first.** No screen work begins until tokens and primitives from §1–§2 exist and render. No screen may define a one-off color, font size, or radius that is not a token.
2. **Nothing is hardcoded.** Every number the prototype shows (64% progress, 91% Databases, "12 day streak") comes from an API in production. If an endpoint doesn't exist yet, call a repository method backed by a fake — never inline the value in the view.
3. **Every async surface has four states:** loading, empty, error, loaded. A screen with only a loaded state is not done. Specified per screen in §3.
4. **The prototype's mentor replies are keyword matching.** They are a placeholder for a real LLM call. See §5.3 — do not ship keyword matching.
5. **Definition of done** for any task = the acceptance criteria in that section pass, plus §8 (accessibility) and §9 (testing) for the surfaces touched.

---

## 1. Design tokens

Implement as a single source of truth (Compose `Theme`/`MaterialTheme` extension, SwiftUI `Environment`, or a shared JSON if the tokens are cross-platform). Both themes must be defined at the same time; dark mode is not a later pass.

### 1.1 Color

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#FAFAF9` | `#15171C` | Screen background |
| `surface` | `#FFFFFF` | `#1B1E25` | Cards, sheets, nav bar |
| `border` | `#E7E5E0` | `#2A2E38` | Card outlines, dividers |
| `borderSoft` | `#F0EFEB` | `#20232C` | Progress tracks, list separators, pressed states |
| `text` | `#1C1E22` | `#EDEEF2` | Primary text |
| `textMuted` | `#6B6E75` | `#9599A6` | Body copy, descriptions |
| `textFaint` | `#A2A5AB` | `#666B7A` | Labels, metadata, timestamps |
| `indigo` | `#4A56C7` | `#7C87F0` | Interactive + AI. Active nav, primary progress, FAB, links |
| `indigoSoft` | `#EEF0FC` | `#262B4A` | Indigo backgrounds (mentor strip, active nav pill) |
| `teal` | `#1E9E77` | `#3FCE9E` | Completion and healthy progress |
| `tealSoft` | `#E6F5EF` | `#173B31` | Teal tag backgrounds |
| `amber` | `#B0700C` | `#E3A94B` | Attention: streaks, weak areas, medium difficulty |
| `amberSoft` | `#FBF1DF` | `#3A2C10` | Amber tag backgrounds |
| `danger` | `#C24A34` | `#E8785E` | Hard difficulty, destructive actions, error states |
| `dangerSoft` | `#FBE4E1` | `#3D211B` | Danger tag backgrounds |

**Semantic rules — enforce in review:**
- Indigo means *interactive or AI-generated*. Never decorative.
- Teal means *done or healthy*. Amber means *needs attention*. Danger means *broken or destructive*.
- A skill bar's color is derived from its value, not passed in: `>= 70` teal, `40–69` amber, `< 40` danger. AI Engineering is the one exception — it uses indigo to mark the AI track.
- Never encode meaning in color alone (§8).

### 1.2 Typography

Three families, three jobs. Ship the font files with the app; do not rely on a network fetch.

| Family | Use |
|---|---|
| **Space Grotesk** (600) | Display: screen titles, card headlines, stat numbers, avatar initials |
| **Inter** (400/500/600) | UI and body: everything not display or mono |
| **JetBrains Mono** (400/500) | Data and labels: section labels, percentages, durations, difficulty tags, step counters, code |

| Style | Family | Size | Weight | Line height | Extra |
|---|---|---|---|---|---|
| `displayLarge` | Space Grotesk | 20 | 600 | 1.2 | letter-spacing −0.01em. Screen titles |
| `displayMedium` | Space Grotesk | 19 | 600 | 1.25 | Greeting name, profile name, card headlines |
| `displaySmall` | Space Grotesk | 16 | 600 | 1.3 | Sheet titles, challenge titles |
| `bodyLarge` | Inter | 14.5 | 400 | 1.5 | Primary body |
| `bodyMedium` | Inter | 13 | 400 | 1.5 | Card descriptions |
| `bodySmall` | Inter | 11.5 | 400 | 1.45 | Dense card copy |
| `labelLarge` | Inter | 14.5 | 600 | 1.2 | Button text |
| `labelMedium` | Inter | 13.5 | 600 | 1.2 | List item titles |
| `labelSmall` | Inter | 10.5 | 600 | 1.2 | Bottom nav labels |
| `monoLabel` | JetBrains Mono | 11 | 400 | 1.2 | Section labels. **Always uppercase, letter-spacing 0.05em** |
| `monoData` | JetBrains Mono | 11.5 | 400 | 1.2 | Percentages, durations |
| `monoTag` | JetBrains Mono | 10 | 500 | 1.2 | Difficulty and category tags, uppercase |

All sizes scale with the OS font-size setting. Layouts must survive 200% text scale without clipping (§8).

### 1.3 Spacing, radius, elevation

- **Spacing scale (dp):** 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 26, 32. Screen horizontal padding is **20**. Vertical gap between sections is **22**. Gap between stacked cards is **10–12**.
- **Radius:** `sm` 5 (tags) · `md` 9–10 (small cards, buttons, icon tiles) · `lg` 14 (search bar, stat boxes) · `xl` 16 (list cards, mentor strip) · `2xl` 18 (primary cards) · `sheet` 24 top corners only · `pill` 20+ (chips, streak chip).
- **Elevation:** effectively flat. Cards use a 1dp `border` outline, **not** a shadow. The only shadowed elements are the FAB (`0 8 18 -4 rgba(74,86,199,0.5)`) and modal sheets. Do not add Material default elevation to cards.

### 1.4 Motion

| Motion | Duration | Curve |
|---|---|---|
| Press feedback (scale 0.96–0.98) | 100ms | ease-out |
| Tab / view transition (fade + 6dp rise) | 180ms | ease |
| Accordion expand/collapse | 250ms | ease |
| Bottom sheet in/out | 280ms | `cubic-bezier(.2,.9,.25,1)` |
| Progress bar & ring fill on first appear | 1000–1200ms | `cubic-bezier(.2,.8,.2,1)` |
| Toast in/out | 200ms | ease |

Every one of these must be disabled or reduced to an instant state change when the OS **reduce-motion** setting is on. Progress bars in that mode render at their final value immediately.

---

## 2. Component library

Build these as reusable primitives before any screen. Each needs a preview/storybook entry in light and dark.

### 2.1 `Card`
Container. `surface` background, 1dp `border`, radius `2xl` (18) for primary or `xl` (16) for list items, padding 16–20. No shadow.

### 2.2 `SectionLabel`
`monoLabel`, uppercase, `textFaint`, margin-bottom 10. Optional trailing action link (`indigo`, Inter 600, 12sp).

### 2.3 `Button`
- `primary` — `text` background, `bg` foreground, full width, padding 13, radius 12, `labelLarge`. Inverts correctly in dark mode.
- `outline` — transparent, 1.5dp `border`, `text` foreground.
- `small` — auto width, padding 9×16, radius 10, 13sp.
- All: 0.97 scale on press, min touch target 48×48dp, disabled state at 40% opacity, and a loading state that swaps the label for a spinner and blocks repeat taps.

### 2.4 `ProgressBar`
Height 6, `borderSoft` track, radius 4, fill color per §1.1 rules. Animates from 0 to value on first appear only — not on every recomposition.

### 2.5 `ProgressRing`
Circular. r=27, stroke 7, `borderSoft` track, `indigo` fill, round cap, starts at 12 o'clock (rotate −90°). Centered label `displaySmall`-ish (14sp, Space Grotesk 600) showing `current/target`. Same animate-once rule.

### 2.6 `Tag`
`monoTag`, uppercase, padding 3×8, radius `sm`. Variants: `easy`/`done` (tealSoft/teal), `medium`/`warning` (amberSoft/amber), `hard`/`error` (dangerSoft/danger), `info` (indigoSoft/indigo).

### 2.7 `Chip` (filter)
Height 36, padding 9×15, radius `pill`, 13sp Inter 600. Inactive: `surface` bg, `border` outline, `textMuted`. Active: `text` bg, `bg` foreground, no outline. Horizontally scrollable row, 8dp gaps, edge padding 20.

### 2.8 `BottomSheet`
Modal. `surface`, radius 24 top only, max height 78% of screen (mentor sheet 72% fixed). 36×4 handle centered at top. Header row: title (`displaySmall`) + 28×28 close button. Scrollable body. Backdrop `rgba(10,10,12,0.45)`.
**Must support:** tap-backdrop to dismiss, swipe-down to dismiss, hardware/system back to dismiss, and focus trapping while open.

### 2.9 `Toast`
Top-anchored, 56dp from top, `text` bg / `bg` fg, 12.5sp Inter 600, padding 10×18, radius 24. Auto-dismisses after 2000ms. Only one at a time — a new toast replaces the current one. Non-blocking, never carries an action the user must take.

### 2.10 `BottomNav`
Height 88 (includes safe-area inset), `surface` at 95% opacity with blur, 1dp top `border`. Five slots: Home, Learn, **FAB**, Practice, Profile. Icons 22dp, labels `labelSmall`. Active = `indigo` icon + label. Center FAB: 52×52, radius 16, `indigo`, white icon, raised −26dp above the bar, with the specified shadow.

### 2.11 `Avatar`
Square-rounded (radius 10 at 38dp, 18 at 72dp). `text` background, `bg` foreground, initials in Space Grotesk 600. Falls back to initials whenever no image is set.

---

## 3. Screens

Five destinations. Tab state is preserved per-tab (each keeps its own scroll position and navigation stack). Switching tabs never re-fetches data that is still fresh (§5.5).

### 3.1 Home

The question this screen answers: **what should I learn today.** Order is fixed — it descends from "resume what you were doing" to "here's why."

Top to bottom:
1. **App bar** — "Good {morning|afternoon|evening}" (`textFaint`, 12.5sp) over the user's name (`displayMedium`); right side: streak chip (🔥 + count, amber pill) and 38dp avatar.
2. **Search bar** — button, not an input. Tapping opens the search overlay (§4.3).
3. **Continue Learning** — `Card`. Lesson title (`displayMedium`), why-this-next description, `ProgressBar`, meta row ("Step 6 of 10" / "64%") in `monoData`, primary button "Resume lesson".
4. **Today's Goal** — `Card`, horizontal: `ProgressRing` (66dp) + text "Complete **30 min** of System Design today to keep your streak alive."
5. **Your Path** — horizontally scrollable node chain. Node = dot (11dp) + label. Dot states: `done` teal, `current` indigo with 4dp `indigoSoft` halo, `locked`/upcoming `border` grey. Connectors are 2dp lines, teal when the preceding node is done. Tapping a node shows its status.
6. **Recommended for you** — horizontal carousel, 200dp cards. Each: reason tag (`WEAK AREA` amber / `NEXT UP` indigo / `KEEP GOING` teal), title, one-line rationale. **The tag is the point** — a recommendation must always state why it was surfaced.
7. **Skill Map** — `Card` with up to 5 rows: name (100dp) + `ProgressBar` + `monoData` percentage.
8. **Daily Challenge** — `Card`: difficulty tag, title (`displaySmall`), description, outline button "Start challenge".
9. **Mentor strip** — `indigoSoft` card, icon tile + one-line insight, opens the mentor sheet.

**States:** loading = skeleton placeholders matching each card's shape (no spinners on the whole screen). Empty (new user, no progress) = Continue Learning is replaced by a "Start your first lesson" card and the path shows only unstarted nodes. Error = inline retry card in place of the failed section; one failed section must not blank the screen.

**Acceptance:** progress bar and ring animate once on first load; pull-to-refresh re-fetches; greeting matches device time; streak chip hidden entirely when streak is 0.

### 3.2 Learn

Screen title "Learn", then a vertical list of track cards.

**Track card (collapsed):** 36dp icon tile (`indigoSoft`/`indigo`), name, thin `ProgressBar`, percentage, chevron.
**Expanded:** lesson rows appear below with a 250ms height animation, chevron rotates 180°.
**Lesson row:** 18dp check circle (filled teal + white check when complete, outlined when not), lesson name (indigo + 600 when it's the current lesson), duration in `monoData`. Tapping opens the lesson detail sheet (§4.1).

**Accordion rule:** opening one track collapses the others. Expansion state persists while the tab is alive but resets on cold start.

**States:** loading = 3 skeleton track cards. Empty = "No tracks yet" with a CTA to onboarding. Error = full-screen retry.

### 3.3 Practice

Screen title "Practice", filter chip row, then a problem list.

**Chips:** `All` plus each distinct category (System Design, DSA, Debugging, Backend, AI Engineering). `All` is default and always first.
**Problem card:** top row = category (`monoLabel`) + difficulty tag; below = problem name (`labelMedium`).
**Filtering** is instant and client-side over the loaded page; changing filters must not refetch or lose scroll position at the top.

**States:** loading = 4 skeleton cards. Empty (filter matches nothing) = centered "No problems in this category yet." Error = retry. Paginate at 20 per page, infinite scroll with a footer spinner.

### 3.4 Profile

1. **Header** — 72dp avatar, name (`displayMedium`), "Backend Engineer track · Pro" (`textFaint`).
2. **Stat grid** — three boxes: Lessons, Problems, Day streak. Numbers in Space Grotesk 600 18sp, labels 10.5sp `textFaint`.
3. **Skill Map** — same component as Home, full list.
4. **Settings list** — rows of 34dp icon tile + label + trailing control:
   - **Dark mode** → toggle (42×25, `indigo` when on, 20dp knob, 200ms slide). Writes to persisted preference immediately and re-themes without a restart. Options: Light / Dark / **Follow system** (default).
   - **Notifications** → chevron to a sub-screen.
   - **Log out** → confirmation dialog before acting.

**Acceptance:** dark mode survives app restart; stats come from the API, not computed client-side.

### 3.5 AI Mentor (sheet, opened by the FAB)

See §4.2 — it is a sheet rather than a tab, reachable from the center FAB and from the Home mentor strip.

---

## 4. Interactions

Each of these is a discrete, testable behavior.

### 4.1 Lesson detail sheet
Opens from any lesson row or from "Resume lesson". Contains lesson title, summary body, and a primary "Mark as complete" button.
- "Resume lesson" on Home performs a compound action: switch to Learn tab → expand the containing track → open this sheet. Sequence must be visible, not instant, so the user understands where they landed.
- Completing: optimistically flips the row's check to teal, closes the sheet, shows toast "Marked complete — nice work", fires `POST /lesson-progress`. **On failure, revert the check and toast the error.**

### 4.2 AI Mentor chat sheet
72% height sheet. Message list + input row + send button.
- **Mentor bubbles:** left-aligned, `borderSoft` background, `text` foreground, 26dp "AI" avatar in `indigoSoft`.
- **User bubbles:** right-aligned, `indigo` background, white text, avatar shows user initials.
- Bubbles max 88% width, radius 14, 13sp, line height 1.5.
- **Send flow:** append user message → clear input → scroll to bottom → show three-dot typing indicator → stream the reply in → remove indicator. Typing indicator dots blink on a 1.2s cycle, 0.2s stagger.
- Input is disabled while a reply is in flight. Empty/whitespace-only messages do nothing.
- History loads on open and persists across sessions (§5.3).
- **Failure:** the user's message stays visible with a retry affordance. Never silently drop a sent message.

### 4.3 Search overlay
Full-screen, slides down from the top in 220ms.
- Auto-focuses the input and raises the keyboard.
- Filters **as you type**, debounced 200ms; empty query shows recent/suggested items rather than a blank screen.
- Result row: 32dp icon tile + name (`labelMedium`) + type-and-category line (`monoData`, e.g. "Lesson · System Design").
- No matches → `No results for "{query}"`.
- "Cancel" and system back both dismiss and drop the keyboard.

### 4.4 Daily challenge flow
Sheet with a stepped investigation. Each step shows `STEP n OF m` (`monoLabel`), the scenario text, and a button that advances. The final step's button reads "Complete challenge", closes the sheet, and toasts "Challenge solved — root cause identified".
Progress through steps must survive dismissing and reopening the sheet within the same session. This is a scripted flow in v1; §5.4 defines the evaluated version.

### 4.5 Toasts
Confirmations only, and only for actions with no other visible feedback. If the UI already changed (a check turned teal), consider whether the toast is redundant. Never use a toast for an error the user must act on — use inline error state instead.

---

## 5. Data & API contracts

REST, `/api/v1`, JSON. Bearer access token in `Authorization`, refresh token in a secure httpOnly store. All list endpoints paginate with `?page=&limit=` and return `{ data, pagination: { page, limit, total, hasMore } }`.

**Error envelope — uniform across every endpoint:**
```json
{ "error": { "code": "LESSON_NOT_FOUND", "message": "Human readable.", "requestId": "req_01H..." } }
```
Clients display `message`, log `requestId`, and branch on `code` — never on `message` text.

### 5.1 Models

```ts
User      { id, name, email, avatarUrl?, currentTrackId, plan: 'free'|'pro', streakDays, createdAt }
Track     { id, name, slug, iconKey, order, lessonCount, completedCount, progressPct }
Lesson    { id, trackId, title, slug, summary, durationMinutes, order, difficulty, isCompleted, isCurrent }
Skill     { id, name, score /* 0-100 */, trend: 'up'|'down'|'flat' }
PathNode  { id, name, order, status: 'done'|'current'|'locked' }
Problem   { id, title, slug, category, difficulty: 'easy'|'medium'|'hard', isSolved }
Recommendation { id, title, rationale, reason: 'weak_area'|'next_up'|'keep_going', targetType, targetId }
Challenge { id, title, description, difficulty, steps: ChallengeStep[], date }
ChallengeStep { order, prompt, expectedSignal? }
ChatMessage { id, sessionId, role: 'user'|'assistant', content, createdAt }
DailyGoal { targetMinutes, completedMinutes, subject }
```

### 5.2 Endpoints

| Method | Path | Returns |
|---|---|---|
| `GET` | `/dashboard` | Single aggregated payload for Home: `{ user, continueLearning, dailyGoal, path[], recommendations[], skills[], dailyChallenge, mentorInsight }` |
| `GET` | `/tracks` | `Track[]` |
| `GET` | `/tracks/:id/lessons` | `Lesson[]` |
| `GET` | `/lessons/:id` | Full lesson with content body |
| `POST` | `/lessons/:id/complete` | `{ lesson, updatedSkills[], streakDays }` |
| `GET` | `/problems?category=&difficulty=&page=` | Paginated `Problem[]` |
| `GET` | `/problems/:id` | Full problem |
| `GET` | `/search?q=` | `{ lessons[], problems[], projects[] }`, debounced server-side, ≤20 results |
| `GET` | `/skills` | `Skill[]` |
| `GET` | `/challenges/daily` | Today's `Challenge` |
| `POST` | `/challenges/:id/attempts` | `{ score, feedback, isComplete }` |
| `GET` | `/mentor/sessions/current` | `{ sessionId, messages[] }` |
| `POST` | `/mentor/messages` | Streams assistant reply (SSE) |
| `GET`/`PATCH` | `/me/preferences` | `{ theme, notifications }` |

**Home loads from one `/dashboard` call, not eight.** Mobile latency budget: p95 under 800ms. Server composes; client does not orchestrate.

### 5.3 The mentor is a real model call

Replace the prototype's keyword matching entirely.

- Route `POST /mentor/messages` through a **provider abstraction** (`AIProvider` interface with `complete(messages, opts)`), so the model vendor can change without touching call sites. No vendor SDK types leak past this layer.
- **Stream** the response (SSE) so text appears progressively; the typing indicator is the pre-first-token state only.
- **Context to include in the system prompt:** the learner's weak topics, last completed lessons, current track, and recent failed problems. This is what makes the mentor say "you struggled with consistency in your last two designs" — it is retrieved context, not a canned string.
- **Persist** every message; a session survives app restarts.
- **Guard rails, all server-side:** per-user rate limit, max tokens per request, monthly token budget with a graceful "limit reached" response, prompt-injection filtering on any user-supplied content interpolated into the prompt, and no secrets or other users' data in context.
- **Log** tokens in/out, latency, model, and cost per request.

### 5.4 Challenge evaluation
v1 ships the scripted stepper in §4.4. v2 replaces the final step with a free-text answer scored by the AI evaluator, returning `{ score, dimensions{}, feedback }`. The evaluator **teaches through hints and does not reveal the answer** on a first wrong attempt. Design the `POST /attempts` contract now so the client doesn't change later.

### 5.5 Client caching
- Cache-then-network: render cached data instantly, refresh in background, reconcile.
- TTLs: dashboard 5 min, tracks/lessons 30 min, problems 15 min, skills 5 min. Pull-to-refresh always bypasses.
- Offline: previously loaded lessons and the cached dashboard remain readable. Writes (lesson completion) queue and replay on reconnect.
- Optimistic updates for lesson completion and preference changes only; everything else waits for the server.

---

## 6. State & navigation

- **Unidirectional state.** Each screen has one immutable state object exposing `loading | error | data`. Views render state; they don't fetch.
- **Repository layer** between view models and the network. View models never touch HTTP or JSON.
- Tab state, scroll position, and per-tab back stacks survive tab switches and process death (save/restore instance state).
- **Deep links:** `substrate://lesson/{id}`, `substrate://problem/{id}`, `substrate://mentor`, `substrate://challenge/daily`. Every deep link must work from cold start, restoring a sane back stack (never a dead-end screen with no way back).
- System back: closes sheets → closes overlay → pops nav stack → returns to Home tab → exits.

---

## 7. Security

- Tokens in the platform keystore (Android Keystore / iOS Keychain). **Never** in shared preferences or `UserDefaults`.
- Certificate pinning on API hosts. TLS only; no cleartext traffic exemptions.
- Silent access-token refresh on 401 with a single retry; refresh failure logs the user out cleanly.
- No PII, tokens, or prompt content in analytics events or crash logs.
- Screenshot/recents obscuring on screens showing account data.
- Input validation client-side is a UX affordance only — the server validates everything again.

---

## 8. Accessibility — non-negotiable

- **Touch targets ≥ 48×48dp**, including path nodes, chips, close buttons, and the check circles on lesson rows.
- **Contrast ≥ 4.5:1** for body text, 3:1 for large text and meaningful UI boundaries, verified in **both** themes. `textFaint` on `bg` is the tightest pairing — measure it, and darken the token if it fails rather than shipping it.
- **Never color-alone.** Difficulty tags carry text ("MEDIUM"), not just amber. Path node status has a text description for screen readers. Skill bars announce their percentage.
- **Screen reader:** every icon-only control (FAB, close buttons, toggle) has a content description. Progress bars expose value and range. Sheets announce on open and trap focus. Toasts announce politely without stealing focus.
- **Reduce motion** disables all animation in §1.4.
- **Text scaling to 200%** without clipping or overlap — test the Home cards and bottom nav labels specifically.
- Full keyboard/switch-access traversal in a logical order.

Target WCAG 2.1 AA.

---

## 9. Testing & done

**Unit** — progress math, skill-color derivation, greeting-by-time-of-day, filter logic, state reducers.
**Integration** — repository against a mock server for each endpoint including 401/404/500/timeout.
**UI** — for each screen: renders loading, empty, error, and loaded; tab switching preserves scroll; accordion opens one and closes others; filter chips filter; search debounces and filters; sheets dismiss via backdrop, swipe, and back.
**E2E** — resume-lesson → complete → skill updates; send a mentor message → receive a streamed reply; filter and open a problem; toggle dark mode → restart → still dark.
**Accessibility** — automated scan plus a manual screen-reader pass on Home and the mentor sheet.
**Snapshot** — every component in light and dark, at default and 200% text scale.

**A task is done when:** its acceptance criteria pass, all four async states exist, both themes are correct, accessibility checks pass, tests are written and green, and no hardcoded strings or colors remain. Nothing merges in a broken state.

---

## 10. Build order

Ship in this sequence; each phase must be working before the next begins.

1. **Foundation** — tokens, typography, theme switching, component library with previews. No screens.
2. **Shell** — bottom nav, five empty destinations, tab state preservation, deep-link routing.
3. **Home** — against mocked `/dashboard`, all four states, animations.
4. **Learn & Practice** — accordion, filters, pagination, lesson sheet.
5. **Profile & settings** — persisted theme preference, stats.
6. **Mentor** — provider abstraction, streaming, history, rate limits, cost logging.
7. **Challenge flow** — scripted stepper, then evaluated attempts.
8. **Hardening** — offline queue, caching TTLs, accessibility audit, performance pass, crash-free-rate instrumentation.

---

## 11. Out of scope here

**Covered by a companion document:** the admin console — content authoring and publishing workflow, user management, subscriptions, AI cost controls, and analytics — is specified in `ADMIN_SPEC.md`. The two share the design tokens and component library defined in §1–§2 above; admin does not redefine them.

**Not yet specified anywhere.** Do not improvise these — each needs its own spec: the system-design diagram editor, the AI architecture evaluator, Listen Mode and voice interaction, the AI interviewer, project building, the payment provider integration itself (the admin spec covers the interface to it, not the provider layer), and the web client's article reader.
