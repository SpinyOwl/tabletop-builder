# Deployment: Cloudflare Pages

The web app is a static site (`apps/web/dist`). GitHub Actions builds it and uploads it with Wrangler (Direct Upload), so the build runs in the same CI that tests it.

- Pages project: `tabletop-builder`
- Production branch: `main` → `https://tabletop-builder-24r.pages.dev` and the custom domain
- Custom domain: `tabletop-builder.spinyowl.com`
- Pull requests: preview at `https://<branch>.tabletop-builder-24r.pages.dev`, link in the job summary
- SPA fallback: `apps/web/public/_redirects` (`/* /index.html 200`)
- Cache headers: `apps/web/public/_headers` (hashed assets are immutable, `sw.js` is never cached so a new deploy is found at once)
- Offline: `vite-plugin-pwa` (config in `apps/web/vite.config.ts`) builds `sw.js` and `manifest.webmanifest`. The service worker precaches the app, every lazy chunk and the export fonts (`.woff`); UI font subsets (`.woff2`) are cached on first use. After a deploy the app shows «Есть новая версия» and switches only when asked (`app/UpdatePrompt.tsx`). It is registered only in production builds on the web, not in Tauri.

## One-time setup

1. Cloudflare dashboard → **My Profile → API Tokens → Create Token** → template **Edit Cloudflare Workers**, or a custom token with **Account · Cloudflare Pages · Edit**.
2. Copy the **Account ID** from the Workers & Pages overview.
3. GitHub → repository **Settings → Secrets and variables → Actions** → add:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
4. Re-run the CI workflow on `main`. The first run creates the `tabletop-builder` Pages project.
5. Cloudflare dashboard → **Workers & Pages → tabletop-builder → Custom domains → Set up a custom domain** → `tabletop-builder.spinyowl.com`. With `spinyowl.com` on Cloudflare DNS the CNAME is added automatically.

Until the secrets exist, the deploy job is skipped with a notice and CI stays green.

## Why not Cloudflare's Git integration

The repository uses SHA-256 object format, which third-party Git integrations may not read. Direct Upload from Actions avoids that and deploys exactly what CI tested.

# Desktop releases: GitHub Releases

The desktop app is released from tags. `.github/workflows/release.yml` runs only on a pushed `v*` tag, never in regular CI.

- Push a tag such as `v0.3.0` (`git tag v0.3.0 && git push origin v0.3.0`). The version comes from the tag: `scripts/set-desktop-version.mjs` writes it into `tauri.conf.json` and `apps/web/package.json` (the version the app shows) before the build, so nothing is bumped by hand.
- `tauri-apps/tauri-action` builds on three runners and attaches the installers to a **draft** release named «Tabletop Builder v0.3.0»:
  - Windows: `.msi` and the NSIS `-setup.exe`
  - macOS: one universal `.dmg` (Apple silicon and Intel)
  - Linux: `.AppImage` and `.deb` (built on Ubuntu 22.04, so they run on it and newer systems; the `.deb` registers the `.ttb` MIME type from `apps/desktop/src-tauri/linux/`)
- Check the draft on GitHub (**Releases**), edit the notes and publish it.
- Updates: the release also carries signed update bundles (`.sig`) and `latest.json`. Installed apps read `https://github.com/SpinyOwl/tabletop-builder/releases/latest/download/latest.json` at start and from Help → «Check for updates», so they are offered a release once it is published (drafts are not seen). See [ADR 0014](adr/0014-desktop-releases-and-updates.md).
- The installers are not code-signed: Windows SmartScreen and macOS Gatekeeper warn on first start (the release notes say how to get past them). Signing needs a paid certificate (Windows) and an Apple Developer account (macOS) and can be added later as workflow secrets.

## Updater key (one-time setup)

Update bundles are signed with Tauri's updater key; the public half is `plugins.updater.pubkey` in `apps/desktop/src-tauri/tauri.conf.json`. A release fails without the private half:

1. GitHub → repository **Settings → Secrets and variables → Actions → New repository secret**:
   - `TAURI_SIGNING_PRIVATE_KEY`: the whole content of the private key file.
   - `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`: its password (an empty key password needs no secret).
2. Keep the key file in a password manager, not in the repository. With a lost key, installed apps cannot verify new updates: generate a new pair (`pnpm --filter @ttb/desktop tauri signer generate -w <file>`), put the new public key in `tauri.conf.json`, and users reinstall once.
