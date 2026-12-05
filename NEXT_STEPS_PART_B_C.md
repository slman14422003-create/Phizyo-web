# Continue Phizyo-web: remaining work (Part B design system, Part C animation)

You are continuing work on Phizyo-web (My Phizyo), a framework-free RTL-first PWA. Execute after a short plan; do not ask questions; state assumptions in one line. Hard constraints: no framework, no new runtime dependencies, keep the strict CSP and the service-worker precache, keep RTL correct, run `npm test` and `node build.mjs` at the end. A Playwright chromium works in the dev sandbox, so verify in a real browser.

## Already done (Part A, do not redo; read README "Storage model" and CHANGELOG)
Per-record storage and verified migration (js/store.js, js/persist.js), multi-tab safety, rolling snapshots and restore screen (js/storage-ui.js), Safe Mode (js/safe-mode.js), persistent error log and diagnostic report, quota handling, day-rollover timers, content-visibility on lists (css/storage.css), i18n keys st.* snap.* diag.* in ar/en/fa/tr, tests: scripts/store.unit.mjs, browser-smoke.mjs, endurance.mjs, visual.mjs. All JS under js/ was reformatted to multi-line with esbuild (comments were dropped).

## Findings you must know
- Top-level names share one global scope. Duplicate function names silently override each other (this already caused a bug, `editingNow`). Before adding a global, grep for it. Existing dead duplicates (later file wins): navHTML, acctMenuHTML (ui-kit.js vs app-ui.js), pageTitle, setTop (nav.js vs app-ui.js), patientRow (patients-list.js vs app-ui.js), protoRow (search-library.js vs app-ui.js), openQuickAdd (shell.js vs app-ui.js). Remove the dead earlier copies carefully (scripts/unit.mjs loads core.js and ui-kit.js).
- data-motion values are `reduce` | `full` | `system` (settings.reduceMotion), not on/off. Helpers: motionReduced() in shell.js, `off()` in motion.js and native.js.
- Motion already exists: css/transitions.css (View Transitions, direction via `--ds` = -1 in RTL, `data-nav-dir`), css/motion.css, js/motion.js (rise-in via IntersectionObserver, ripple), swipeDismiss in ui-modal.js. Extend and tidy; do not duplicate. nav.js render() already handles unhandled VT promise rejections.
- Quick-add sheet is not in modalStack; close it with qaClose() (app-ui.js). scripts/visual.mjs must call qaClose() before each screen (the "sheet" capture leaks into the next screen). A baseline can be recreated from the unmodified CSS with `node build.mjs && node scripts/visual.mjs capture /tmp/base`; compare after changes with `diff`.
- CSS: 17 files listed between build:css markers in index.html (base, design, report, features, redesign, modern, app, v2, transitions, fixes, chip-forms, guide, motion, ios, howto, update, security, storage). report.css is also copied to dist as a standalone file for print: keep it unlayered. About 22 `!important` exist, mostly in reduced-motion blocks (app.css, base.css, design.css, howto.css, ios.css, motion.css, update.css) plus fixes.css.

## Part B: design system
1. Merge CSS into @layer tokens, base, components, pages, overrides with a documented order; remove every !important (move those rules into the later `overrides` layer, which beats earlier layers by layer order, and keep reduced-motion rules there); delete dead rules (class never referenced in js/, index.html or data/*.json; keep dynamically built prefixes). Layer order changes cascade semantics: file order must stay monotonic and you must diff screenshots (6 palettes x light/dark, plus LTR en) with scripts/visual.mjs.
2. One token scale in :root: spacing, type, radii, shadows, z-index layers, motion tokens. Replace hardcoded values.
3. Logical properties (inline-start/end, margin-inline, padding-block, inset-inline) instead of left/right.
4. Home hierarchy: "Log session" and "Today's sessions" primary; less-used quick actions into a "More" sheet; each label matches exactly what it opens.
5. Accessibility: 44px targets, visible focus rings, WCAG AA contrast in both themes (write a script that computes ratios from the tokens), aria-live toasts (check #announcer and toast), roles on custom controls.
6. Every list page: empty state and error state, each with an action button.
7. Rename vague files (v2.js, app-ui.js, fixes.css, modern.css) by role; update index.html, build lists and references; add CHANGELOG/README notes.

## Part C: animation
Only transform and opacity; respect data-motion and prefers-reduced-motion everywhere (reduced = instant or simple fade); pause infinite animations when the page is hidden (toggle a class on visibilitychange).
1. Motion tokens: 120/200/320 ms, shared ease-out and gentle spring curves.
2. Page transitions with View Transitions, direction-aware for RTL, fade fallback (mostly present: verify and tokenise).
3. Bottom sheets/modals: drag-to-dismiss following the finger with velocity snap and a backdrop fading with the drag; patient swipe rows driven by requestAnimationFrame and settling with the same easing.
4. Save confirmation checkmark micro-animation (session, payment, patient).
5. Lock screen (js/security.js): shake on wrong PIN, soft fade on unlock.
6. Progress ring for treatment programs, pain-score curve that draws progressively, count-up numbers only on finance statistics once per view.
7. Staggered list entrance limited to the first 6 items.
8. will-change only during animation, no layout thrash; verify with a Chromium trace (CPU throttled 4x) that no animation causes long tasks.

## Deliverables
i18n keys in ar, en, fa, tr (identical base keys or the build fails); updated tests; `npm test` and `node build.mjs` passing; CHANGELOG and README updates; final summary of what changed, what could not be verified, and follow-ups.
