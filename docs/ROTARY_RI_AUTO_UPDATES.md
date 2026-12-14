# Rotary International Automatic News

Scope: public RSS headlines only. No Gmail access, private correspondence,
article-body copying, photos, tracking pixels, governance records or automatic
translation. The separately curated 68 forwarded topics are not edited.

## Source And Schedule

Official RSS: https://www.rotary.org/rss.xml
Rotary recommends RSS for club websites:
https://brandcenter.rotary.org/en-us/our-brand/promote-rotary/websites

The Refresh Rotary International news workflow runs at 05:23 and 17:23 UTC,
and can be started manually. GitHub schedules are best-effort, not an SLA.
The source is fetched by CI, never by visitors' browsers. Client CSP still has
connect-src none. Clicking a headline deliberately opens the official article.

At most 12 unique headlines, publication dates and canonical public article links
are kept, newest first. The JSON source is assets/data/rotary-ri-news.json;
rotary-ri-news-data.js is generated from it, not separately maintained.

## Failure And Freshness

Only a complete validated download advances fetchedAt. Publication dates remain
the publisher's dates, never the download date. Source and metadata SHA-256 hashes
bind a successful retrieval to its contents.

A network, TLS, HTTP, redirect, encoding, XML, title, URL or date failure preserves
the last good entries, hashes and successful date. lastAttemptAt and error status
record the failed attempt. The UI shows an error or, after 48 hours without a
successful check, a stale-data warning. A corrupt local cache fails without overwrite.

XML is parsed with pinned fast-xml-parser, with a 1 MiB body limit, bounded items,
no DTD/entities and a fixed HTTPS source/redirect allowlist. Article URLs must be
public rotary.org article paths without credentials, query strings or fragments.
No supplied HTML is inserted or executed. Titles are escaped again by the UI.

## Publication

The updater cannot change arbitrary source files: the workflow stages only the JSON,
generated JS, index fingerprints and MANIFEST.json after unit/integration, browser
flow, carousel and SEC gates pass. Git push is non-forced; a concurrent main update
fails instead of overwriting it. Contents-write and Pages-write permissions are
restricted to this workflow job on RC-Silesia/WEBSITE main. No additional PAT is needed.

The current site publishes from main/root using legacy GitHub Pages. The workflow
checks that configuration without changing it and explicitly requests a Pages
build after a bot commit. GITHUB_TOKEN pushes alone do not trigger Pages:
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
Build API permissions:
https://docs.github.com/en/rest/pages/pages#request-a-github-pages-build

If RSS fails but the cache is valid, tests still run, the preserved cache/error status
can be published, and the final workflow status is failure. If validation or tests
fail, nothing is committed. Build-request failure is also visible in Actions.

## Local Verification

```sh
npm run sync:rotary-ri
node staging/layer-navigator/build-manifest.cjs
npm run ci:gates
npm run check:navigator-security
npm run test:navigator-flows
npm run test:navigator-carousel
```

Feed tests use synthetic responses for outages, malformed data, redirect/size
rejection and unchanged-cache guarantees. The initial local fetch is a real
official-source retrieval. CI execution, publication and deployment are separate
observations; local PASS does not establish that the schedule has been activated.

## Residual Dependency Finding

The local npm audit on 2026-12-13 reported one high-severity finding for the
pre-existing sharp 0.33.x image-processing tool. RSS synchronization does not
import sharp or process images; install scripts are disabled in this workflow.
It was not changed in the RSS release. The editorial pilot subsequently required
image normalization and upgraded sharp to pinned 0.35.6 on 2026-12-14. The local
npm audit then reported zero findings; image upload/conversion is tested in the
editorial suite. This closes that dependency finding for the tested lockfile,
not a general security certification or assurance about future advisories.
