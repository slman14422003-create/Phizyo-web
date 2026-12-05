# Changelog

## Unreleased: dialogs and safe updates
- Patients filter and sort is a dropdown (popover anchored under the button, closes on outside tap or Escape) instead of a bottom sheet. `openFilterSheet(trigger)` in js/patients-list.js, styles in css/dialogs.css.
- New `css/dialogs.css` (layer `pages`, loaded after `motion.css`): one look for every non-page modal. Confirm dialogs (`openModal` with `alert:true`, used by `confirmDialog`) now show a round icon (trash for destructive, info otherwise), a centred title and message, and full-width pill buttons stacked on phones and side by side on desktop. Bottom sheets and info modals share the same head, close button and footer buttons.
- Fixed: destructive button text was dark on red (`#2A0E08`); it now uses `--on-red`. Sheet corners are rounded on top only on phones. The drag handle was off-centre in RTL and is now centred. `confirm-msg` keeps line breaks (`white-space:pre-line`).
- "What's new" is a sheet. Safe Mode no longer uses the native `confirm()`; it has its own styled dialog (ar, en, fa, tr strings).
- Update codes: `update.json` (`level` = `optional` | `required`, `minVersion`) is written into `version.json` by `build.mjs`. A `required` build, or a running version below `minVersion`, cannot be snoozed and shows a different message; it still waits while the person is typing.
- Crash protection: automatic update attempts stop after 3 per target build in 10 minutes (no reload loop); a protected snapshot is written before an update is applied; a missing lazy chunk in an old tab now looks for the new build and updates (`staleRecover`); the service worker retries each precache file once, keeps the newest previous cache for one more generation and falls back to it when a file is missing; if the first start of a new build fails, app caches and the worker are cleared once and the page reloads (data is not touched).

## Unreleased: design system, accessibility, motion (Parts B and C)
- CSS layer order (declared at the top of css/tokens.css): tokens, base, components (nested: design, report, features, redesign, enhance, app), pages, overrides. css/report.css is unlayered in source; build.mjs wraps it in `@layer components.report` for the bundle and writes it raw for the standalone print file. No `!important` remains.
- Token scale: spacing `--sp-0..8` plus half steps, type `--fs-*`, radii `--r-*`, rings `--ring-accent` and `--ring-danger`, z-index `--z-*`, motion `--dur-fast/base/slow/enter/draw` (120/200/320/480/800 ms), `--ease-out`, `--ease-spring`, touch target `--tap` (44px). Off-scale spacing and font values were kept on purpose, because snapping them by 1px broke the schedule toolbar.
- Rename map: v2.js to schedule-tools.js, app-ui.js to app-chrome.js, v2.css to timeline-tools.css, fixes.css to typography.css, modern.css to enhancements.css. New files: js/a11y.js, scripts/contrast.mjs.
- Reduced-motion semantics: reduced means `data-motion=reduce`, or the OS setting when `data-motion` is not `full`. `full` now wins over the OS setting everywhere.
- Home: "Log session" and "Today's sessions" are primary. Schedule, My cases, Favorites and User guide moved into a "More" sheet (closed with qaClose()). Quick-add labels now equal the titles of what they open.
- Accessibility: 44px touch targets, focus rings on search wrappers, `scripts/contrast.mjs` (6 palettes, light and dark, runs in `npm test`), toasts announced through a persistent `#toastLive` region, roving tabindex and arrow keys on tablists, focus trap and focus restore for the quick-add and More sheets.
- Contrast fixes: accent shifted slightly for terracotta, ocean, emerald, rose and graphite (light) and violet (dark); `--btn-ink` now follows `--on-accent` (was light ink on a light accent in dark theme).
- Empty and error states for patients, cases, programs, schedule and favorites. Error state is `role=alert` with a retry button; test it with `phizyoTest.failList("patients")`.
- Motion: only transform and opacity for new animations. mo-pulse and mo-shimmer now animate pseudo-elements with transform/opacity; the @property count-up and `.page-enter .count` are removed (finance stats count up once per view from JS). Documented exceptions: `stroke-dashoffset` for the pain curve and program ring (pathLength=1), the `look-anim` colour transition used only during a theme change, and the sheet backdrop colour driven by drag position.
- New: drag-to-dismiss fades the backdrop and uses rAF, swipe rows use rAF and `--ease-out`, save checkmark on session, payment and patient saves, lock-screen shake and fade, program progress ring, stagger limited to the first 6 items, `will-change` only while animating.
- Visual changes: `.welcome` ink follows the palette, radii snapped to the radius scale (under 1 percent pixel diff), `.skip-chip` padding is logical, accent shades above, Home layout.

## Unreleased: long-running stability (Part A)
- Storage is now per record (`v3:p:<id>`, cases, programs, settings, misc) instead of one blob. A save writes only changed records.
- Verified migration from the old `main`/`prev` blob: new records are written and read back before the old keys are deleted; a failed check rolls back and leaves the old data.
- Multi-tab safety: Web Locks around writes, a BroadcastChannel message after each save, and a revision check inside the write transaction. A stale tab is refused, never overwrites. An idle tab reloads itself; a tab with an open modal or unsaved edits shows a banner (Reload / Download my copy).
- Rolling snapshots (about 1 per 15 min for the last hour, per 4 h for the last day, per day for the last week) plus protected snapshots before deletions and migration; size and count caps. New Settings screen "Restore from snapshot".
- Safe Mode after two failed starts in a row (restore snapshot, export data, export raw records, copy report). One failure shows a retry screen.
- Persistent error log (100 entries, scrubbed) and "Copy diagnostic report" in Settings.
- Storage health: persist() request, warning at 80 percent, QuotaExceededError sheet with export.
- Day rollover and calendar refresh recompute from `Date.now()` on visibility, focus, pageshow and online.
- Fixed unhandled View Transition rejections on fast navigation.
- Source files reformatted from single-line to multi-line.
- Tests: `scripts/store.unit.mjs` (node), `scripts/browser-smoke.mjs`, `scripts/endurance.mjs`, `scripts/visual.mjs` (Playwright, skip when unavailable).
