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
