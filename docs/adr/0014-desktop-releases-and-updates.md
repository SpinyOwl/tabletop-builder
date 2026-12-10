# 0014. Desktop releases on GitHub, unsigned installers, signed updates

- Status: Accepted
- Date: 2026-12-10

## Context

The Tauri desktop app ([0002](0002-web-first-tauri-desktop.md)) needs installers for Windows, macOS and Linux and a way to reach users with fixes. Code-signing certificates (Windows) and an Apple Developer account (macOS notarisation) cost money every year; the project has neither yet. The repository and its CI already live on GitHub.

## Decision

- A pushed `v*` tag runs `.github/workflows/release.yml`: `tauri-apps/tauri-action` builds Windows MSI + NSIS, a universal macOS dmg, Linux AppImage + deb, and attaches them to a **draft** GitHub Release that the owner checks and publishes. The tag sets the version (`scripts/set-desktop-version.mjs`).
- Installers are **not code-signed** for now; the README and the release notes say how to get past SmartScreen and Gatekeeper.
- The app updates itself with `tauri-plugin-updater`. Update bundles are signed with a minisign key (Tauri's updater key, free); only the public key is in `tauri.conf.json`, the private key and its password are repository secrets. The release uploads `latest.json`, and the app reads `releases/latest/download/latest.json`, so only a published (not draft) release is offered.
- The app checks quietly at start and from Help → Check for updates, and asks «Version X is available — Update and restart / Later» before downloading.

## Consequences

- An update is installed only if its signature matches the public key, even though the installers themselves are unsigned. Losing the private key means users must reinstall by hand to get a build with a new key; it must be kept outside the repository (password manager).
- Users see OS warnings on first install until the installers are signed; signing can be added later as more workflow secrets without changing the updater.
- A release needs the `TAURI_SIGNING_PRIVATE_KEY` secret: without it the build of the update bundles fails.
- Regular CI is unaffected: the release workflow runs only on tags.
