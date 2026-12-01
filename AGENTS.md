# Outfit Studio

An ai-space app made inside ai-space (`docs/app-studio.md`). This directory is its source; what runs is the installed package built with `space app build outfit-studio`.

## Architecture

- `space.yaml` — spec-2 package manifest (`requires`, `model`, `launch`, `widgets`, `offline`, `backup`, `i18n`). Never bump `version` manually; `space app build` bumps patch version automatically.
- `server.ts` — Bun HTTP server on `127.0.0.1:${PORT}` (`idleTimeout: 255`, `development: false`, `/healthz`).
- `src/types.ts` — shared types, area enum, upload limits.
- `src/prompt.ts` — virtual try-on prompt builder (`img1` person + optional `img2` garment reference, scope, background preservation).
- `src/store.ts` — `bun:sqlite` lookbook persistence and content-addressed image storage under `SPACE_APP_DATA_DIR/files/` with magic-byte sniffing and reference-counted file cleanup.
- `src/model.ts` — Space `/api/model/image` client (`tag: "tryon"`, `timeout: false`, no hardcoded model).
- `src/api.ts` — REST routes (`/api/status`, `/api/looks`, `/api/looks/:id`, `/api/looks/:id/cancel`, `/api/files/:name`, `/api/widget`) and in-flight `AbortController` tracking.
- `public/` — full-bleed try-on UI (`index.html`, `style.css`, `app.ts`) bundled by Bun's HTML import.
- `test/app.test.ts` — unit and end-to-end API tests (`bun test`).

## Rules

- Bun built-in APIs only (`Bun.serve`, `bun:sqlite`, `fetch`, `Bun.file`), no `node_modules`.
- Keep all runtime data under `SPACE_APP_DATA_DIR`.
- Call image models only through `src/model.ts` (`POST /api/model/image`) with `tag: "tryon"`; never name a hardcoded model in requests.
- Keep `/_space/usage.js` and `/_space/feedback.js` injected at runtime in `public/index.html`.
- Keep the three app page rules: full-bleed layout, complete `zh` / `en` dictionary with 中 / EN switch, and system / light / dark theme toggle applied in `<head>` before first paint.

## Commands

- Run tests: `bun test`
- Pack and install into this Space: `space app build outfit-studio`
- Open in browser: `space app open outfit-studio`
