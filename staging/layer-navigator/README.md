# RC Silesia Navigator

Status: STAGING_PREVIEW / NOT_PRODUCTION_READY.

This frontend replaces the earlier layer-map preview at
`https://rc-silesia.github.io/WEBSITE/staging/layer-navigator/`.
The public root and the original staging page remain separate and unchanged.

## Features

- Original public sections represented by 45 navigation nodes.
- Original RC Silesia logo, Rotary blue and gold, responsive layer navigation.
- Ten carousel slides with one image, poster or video per slide; mobile arrows,
  swipe gestures, keyboard controls, manual play and pause.
- RYE and Rotaract, Rotary principles, seven service areas, partners and Twin Club.
- Thirteen events with date/type filters and eleven posters; photo gallery.
- Local agreement PDF, statute DOCX, video and standalone newsletter HTML export.
- Nine contact topics and three support categories, all mock-only.
- Statutory bodies, policies, media tabs and local ngOs template previews.
- On-demand Leaflet 1.9.4 with a bundled Natural Earth Poland outline; no external tiles or fabricated coordinates.
- Komunikaty Rotary: 68 curated public topics, eleven categories, search and pagination.
- Browser history, per-view scroll, disclosure state, privacy information and footer.

## Verification

From the repository root:

```sh
npm run check:navigator
npm run ci:gates
npm run check:navigator-security
npm run test:navigator-flows
node scripts/serve-navigator.mjs
```

After changing any files in this directory:

```sh
node staging/layer-navigator/build-manifest.cjs
```

The builder versions local JS/CSS by content hash and regenerates `MANIFEST.json`.
The package is self-contained and can be served by a static HTTP server.
The static tests cover routes, local assets, dates, rendering, photo repetition,
carousel targets, navigation logic and privacy defaults. They are not WCAG
certification, a physical-phone test or evidence of production readiness.

## Boundaries

No live payments, form submission, subscriptions, mailing provider, private member
portal or operational backend are activated. Analytics and demographic collection
are disabled by default. Local ngOs templates do not execute formal actions.
Unconfigured social widgets stay disabled. There are no external tile requests,
even after opening the map. Leaflet and the generalized outline are bundled locally
with their license/source notices. External links are deliberate navigation, not embeds.

`planting-data.js` contains no approved production points. The validator requires
public metadata, an explicit publication marker, valid coordinates and an evidence
link. A marker is not a formal authorization or an access-control system.

Materials were migrated from the existing public staging, not newly approved for
production. Image rights and consents, current officials and formal document
adoption require separate confirmation. Source policies with missing resolutions
remain unverified. Event date status is separate from editorial approval.

Local audit receipts, original pilot archives and private workspace paths are not
part of this public delivery. Full i18n and production integrations were not
implemented in the original UI and are not represented as active here.

## Security Scope

The five browser security controls and their negative controls were ported and
adapted to this expanded runtime. See ../../docs/NAVIGATOR_SECURITY_PORT.md.
Strict CSP, no-referrer, safe URL/asset handling and escaped rendering apply without
network exceptions. The newsletter export has a hash-bound inline stylesheet.
These are automated engineering checks, not a security certificate or formal
acceptance of the separate pilot work order. The GitHub workflow runs on relevant changes.
