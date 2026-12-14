# RC Silesia Editorial Pilot

Status: LOCAL PILOT ONLY. Not public-hosting authorization or security certification.

## Start

Use Node 24 and `npm ci --ignore-scripts`. Then run:

```sh
npm run editor:pilot
```

The server prints its loopback URL and a private file containing a single-use
manager URL. Optional CLI arguments: `--port=58222` and `--data=ABSOLUTE_PRIVATE_PATH`.
The default private directory is `.rc-silesia-editor-pilot` in the user's home.
It must not be within the repository, public directory or a publicly shared drive.
The process must remain running for the local site and editor to work.

## Roles

- Manager: assigns or revokes the secretary / board-designated editors. This
  role cannot publish unless separately assigned one of the three editor seats.
- Editor: can draft and publish only in the expressly assigned sections.
- Whole-site editor: occupies one seat, with access to all supported sections.

No real club member or administrator is pre-authorized. The manager supplies
names/emails and scopes. Email is an assignment label in this local pilot, not
verified identity. Access links are bearer secrets: share them only with the
designated person. No invitations are sent automatically.

There are at most three active grants across the entire site, including grants
whose invitation has not yet been used. Multiple sections do not multiply seats.
Scopes apply to exact sections, not implicitly to descendants. A fourth grant is
rejected inside a database transaction, including concurrent requests.
The last grant may be revoked for safety; publication then pauses until an editor
is appointed. Session lifetime is eight hours; invitation lifetime is one hour.
Changing a grant or issuing a replacement invitation invalidates existing sessions.

## Content

The site footer links to `editor.html`. Editors can add events and posters, add
club communications in Aktualnosci, and replace the title/introduction/body of
assigned sections. The form handles plain text, not executable HTML. Existing
source documents, original event archives and complex source cards are retained;
this pilot is not a full visual page builder or a document-approval system.

PNG/JPEG/WebP uploads are bounded, decoded and rewritten to WebP with sharp 0.35.6,
auto-oriented and stripped of metadata by default. SVG, animation, oversized
files and images above the pixel limit are rejected. Alt text and an explicit
publication-rights declaration are required when publishing an image. This
declaration is not independent proof of rights or consent.

Saves create private drafts. Preview does not publish them. Publish creates a
complete static release in the private storage directory and atomically updates
the active release pointer. Concurrent stale edits are rejected. Restoring an
earlier revision creates a draft; it does not automatically republish it.
Unpublishing removes the entry and generated image from the currently served
release. Previously downloaded material cannot be recalled.

The source checkout and public GitHub Pages site are never rewritten by this
pilot. Local publications are visible at the editorial server's site URL after
reload. Older releases, audit records and draft revisions remain on private disk;
restarting the server rebuilds the live snapshot with the current application
code while preserving stored publications and private drafts.
Backup, retention, disk quotas and online deployment operations still need an owner.
The RSS import is separate; its source hashes and successful-fetch dates are not
editable through this panel. Public snapshot files contain no account roster.

## Limits And Checks

The server rejects foreign Host/Origin values and stores only hashed random
session/invitation secrets. Cookies are HttpOnly/SameSite=Strict. This HTTP setup
is deliberately loopback-only: do not expose it through a public reverse proxy,
tunnel or port forwarding as an online account system. Deploy verified identities,
HTTPS and protected private storage first. Static hosting alone cannot run this API.

```sh
npm run test:editor
npm run test:editor-ui
npm run ci:gates
```

Tests use isolated temporary sites and synthetic accounts, not the real pilot.
They cover the global cap, session revocation, department isolation, forged roles,
draft privacy, image conversion, publication rollback, optimistic conflicts,
revision restore, publication/unpublication and desktop/mobile editing workflows.
This is not a penetration test, formal club acceptance or physical-phone test.

## Hosting Decision Pending

The correspondence supplied by the Owner on 2026-12-14 does not establish a
hosting service, deployment directory or supported runtime. Account creation
with home.pl and the District's shared-template proposal are not deployment
parameters or authorization to change DNS. No hosting or migration was activated.
Before online deployment, obtain the exact service/domain, runtime support,
private storage and login options, deployment access and a board decision about
using this application versus the District template. This local Node API must
not be uploaded to a static/PHP-only account as though it would work there.
