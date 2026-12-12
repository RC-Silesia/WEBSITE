# Expanded Navigator Security Port

Status: STAGING_PREVIEW / NOT_PRODUCTION_READY.
Date: 2026-12-12. Baseline public UI commit: 8f2080bc547b8fdb0657c0b3ec81a771479d2ea5.

The expanded club UI is retained. The source security apparatus is pinned to
049710928211c42732ae59fc702b4a0e966d5670 (Claude Navigator implementation).
This is an adaptation of five SEC controls, not adoption of all pilot gates,
independent acceptance, a penetration test, a WCAG certificate or production authorization.

## Protections

- CSP: default/connect/object/base/form none; scripts, styles, fonts and local video self;
  images self/data. No unsafe-inline, unsafe-eval, remote tiles or network exceptions.
- Referrer policy no-referrer; new-window links noopener noreferrer.
- Text escaped at rendering; URL protocols and credentials checked; local asset paths,
  numeric image dimensions, color values and document tag names restricted.
- Local mock forms remain non-transmitting and do not persist their contents.
- Newsletter HTML has a restrictive separate CSP with a SHA-256-bound stylesheet.
- Operator section remains hidden in staging; noindex retained.

## Adaptations And Coverage

SEC-01 visits all routes and template previews at desktop/mobile sizes, loads all
68 communications and explicitly opens the offline map. Both foreign requests
and external attempts stopped by CSP fail the gate. There is no map exception.

SEC-02 inspects the policy and measures violations across those views. Local video
uses media-src self. SEC-03 poisons text and URL fields in core nodes, sources,
expert cards, club/feature data and communications, inspecting each rendered view.
Structural identifiers, dates and control enums retain their schemas. The expanded
UI renders experts in its knowledge disclosure rather than a separate board profile;
the test requires actual expert-card DOM coverage. It does not claim two profiles.

SEC-04 checks every new-window link and referrer/noindex metadata.
SEC-05 adds only two legitimate keys to the original storage contract:
rcs.navigator.scroll.v1 (known routes with finite nonnegative positions, session only)
and rcs.privacyNotice.acknowledged (literal 1). Analytics remain opt-in. Extra tracking
keys and analytic session creation when disabled remain failing negative controls.

Mutants copy the complete runtime/assets and release.js, excluding test apparatus.
Missing prerequisites and unapplied mutants remain inconclusive, never PASS.
Reports bind runtime files and verifier files to SHA-256 plus Node/Playwright/Chromium
versions. Reports/screenshots stay outside the public delivery by default.

The original negative controls are retained; an additional unescaped communication
title control covers the new renderer. Unit tests check mutation anchors, bounded
cleanup, asset preservation, URL validation, catalogue privacy and newsletter hashes.
Browser flow checks cover arrows/swipe, filters/pagination, RYE images, a nonblank
local map, video metadata, document availability, newsletter download and mock-form
privacy. Browser emulation is not a physical-phone or assistive-technology test.

## Commands

From the repository root, Node 24:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npx playwright install --with-deps chromium
npm run ci:gates
node staging/layer-navigator/checks/security.mjs --out=/path/outside/repo/security
node staging/layer-navigator/checks/full-ui-flows.mjs --out=/path/outside/repo/flows
node scripts/serve-navigator.mjs
```

GitHub Actions runs the same checks. Local results do not establish remote CI results.
The loopback-only preview server is read-only and manifest-allowlisted. Its response
headers include framing, referrer, content-type and permissions restrictions.
GitHub Pages does not inherit that server's headers: meta CSP/referrer remain effective,
but production hosting must separately configure header-only controls, HTTPS and operations.

## Public Communications Boundary

The catalogue contains neutral topic summaries, forwarding dates and public contextual
resources, not private mail exports or exact-message permalinks. Mailbox identifiers,
recipients, personalized links, internal finances and membership spreadsheets are absent.
The private evidence mapping is not published. Topics do not establish club adoption,
funding decisions or current event availability.
