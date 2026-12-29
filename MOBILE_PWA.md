# Cesarena mobile PWA — unpublished checkpoint

Base: published `chess-arena-codespaces` commit
`d111e2c6ddbe84a6b1c8e2450a8c6426e07cd0c7`.

This is a separate local draft to be integrated only after the current visual
drafts are approved. Do not push this branch or expose its development server.
No scene files, geometry, camera positions, materials, game rules or existing
visual drafts have been changed. Mobile CSS reserves toolbar space, keeps the
scene's original aspect ratio, uses a side-control layout on short landscape
phones, and supports minimum 44px primary touch targets. Touch swipe retains
the existing rotation logic and mobile pixel density is bounded to reduce work.

The install feature uses the existing web game, not a second chess engine or
an APK. The manifest supplies standalone display, landscape orientation and
regular/maskable icons. On an Android browser at a secure HTTPS deployment,
use Install Cesarena or the browser's Install app / Add to Home screen menu.
No final domain or public link is needed to prepare the code, but one is needed
for normal installation on a physical phone.

The production service worker uses fresh, network-only navigation and does
not cache game code, assets or models. If disconnected it displays a reconnect
message instead of a potentially stale build. Full offline gameplay is not
provided. The local development server does not register a new service worker.

## Verification
- Build: `npm ci && npm run build` — passed.
- Type check: `npx tsc --noEmit` — passed.
- All existing and new tests: `node --test tests/*.test.cjs` — 35/35 passed.
- Browser QA uses `scripts/pwa-smoke.cjs`, requiring Playwright and a Chromium
  with WebGL. Start the production server first at port 3031, then run
  `node scripts/pwa-smoke.cjs` (optional QA_URL, QA_ONLY=landscape/portrait/desktop,
  QA_OUTPUT and CHROMIUM executable path). Browser results are in the checkpoint
  evidence report. Real Android installation, device performance and native
  orientation behavior still require physical-device testing after HTTPS hosting.

## Integrating later
Use this as a reviewed patch against the approved branch. Since there may be
unmerged room drafts touching `app/page.tsx`, inspect and resolve conflicts
manually, run the full tests again, and validate both approved scenes against
their references before any authorized publication.
