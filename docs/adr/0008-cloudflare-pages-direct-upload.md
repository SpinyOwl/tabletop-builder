# 0008. Deploy to Cloudflare Pages by direct upload from CI

- Status: Accepted
- Date: 2026-12-09

## Context

The web app is a static site. The repository uses the SHA-256 git object format, which third-party git integrations may not read.

## Decision

GitHub Actions builds and tests the site, then uploads `apps/web/dist` to the Cloudflare Pages project `tabletop-builder` with Wrangler. `main` is production (`tabletop-builder.spinyowl.com`); every PR gets a preview URL.

## Consequences

- The deployed build is exactly the one CI tested.
- Without the `CLOUDFLARE_*` secrets the deploy job is skipped and CI stays green. Setup steps: [deployment.md](../deployment.md).
