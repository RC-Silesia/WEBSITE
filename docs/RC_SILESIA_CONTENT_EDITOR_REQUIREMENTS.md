# RC Silesia Content Editing

Status: core local editorial pilot implemented; full acceptance and online hosting/authentication pending.
Owner requirement recorded: 2026-12-14.

## Authorized Editors

The club secretary or a website administrator designated by the board must be
able to add, edit and publish events, posters and club communications without
editing code or using Git. Neither role requires hosting or security administration.

Editorial access must be individually granted and revocable. Membership, access
to the pilot, an email domain or a technical hosting role must not automatically
grant publication rights. Hosting administrators and content editors are distinct
permissions, even when the same designated person holds both.

## Editorial Workflow

- Create and save a draft event with title, description, place, date and time.
  Interpret event dates and status in Europe/Warsaw, as on the current site.
- Upload a poster or photograph, add alternative text and a caption, and record
  its publication/consent status. Uploading does not itself approve publication.
- Create a club communication with a topic, source and publication date.
- Preview desktop and mobile presentation before publishing.
- Edit, unpublish and restore earlier versions, with an author/time change log.
- Publish through the editorial interface; technical validation and deployment
  happen behind the interface, not as manual coding tasks for the editor.

## Boundaries

Enforce access and write permissions on the server or publishing service, not
with a hidden frontend button or browser-only password. Protect drafts and their
attachments as well as the editor, and reject unauthorized writes.

Validate files, text and URLs before publication. Keep the existing photo
repetition limits, source references, safe rendering and public/private boundaries.
Editing a page must not imply approval of a policy, agreement or other formal act.

The Rotary International RSS namespace remains a separate validated import.
Editors must not be able to fabricate its successful-fetch dates or source hashes.
Selecting a CMS, provider, authentication method, costs and retention rules is
still a deployment decision; this requirement does not select or activate them.

## Acceptance

A designated editor must complete draft creation, poster upload, preview,
publication, correction and unpublication without changing code or using Git.
Test each operation with an authorized account and verify rejection for an
unauthorized or revoked account. Verify that unpublished attachments cannot be
retrieved anonymously and that a failed publication leaves the last good version
available. Record the tested release and the board's editorial assignments.

## Local Implementation

Run `npm run editor:pilot` from the repository root using Node 24. The server binds
only to 127.0.0.1. It reports the private path to a single-use manager link, valid
for ten minutes. Do not copy that file into the site or repository. See
[the pilot operating notes](RC_SILESIA_EDITOR_PILOT.md).

The manager can grant a person the whole site or a selection of its 45 sections.
The three-person maximum is global, not three per section. Pending invitations
reserve a seat. Assigning several sections to one person still consumes one seat.
An authorization change invalidates sessions; revocation immediately frees a seat.
Zero editors is allowed during setup or emergency revocation, but no publication
is then possible. The manager does not automatically have editorial rights.

The local API enforces the limit transactionally in SQLite and checks grants on
every write. Drafts, uploads, credentials and audit records stay outside the site.
Publication builds a separate complete static release, then switches the active
release within the database transaction. A failed build retains the previous
release. It does not publish to GitHub or alter the source worktree.

The local pilot uses one-use bearer access links, not verified email identity or
an online login service. Real board appointments, individual online accounts,
HTTPS, backups and retention must be configured before remote deployment.
Structured communication source/date fields and an in-panel desktop/mobile
page-preview selector are not yet implemented; the current form has a plain-text
preview, and browser tests separately exercise both viewport sizes. Existing
source documents and complex archive cards are not editable through this pilot.
