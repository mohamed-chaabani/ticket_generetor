# AGENTS.md

## Commands
- `npm run dev` — Vite only (no Rust), port 1420 strict. Use for frontend changes.
- `npm run build` — `tsc && vite build` — typechecks first, fails on unused locals/params.
- `npm run tauri dev` / `npm run tauri build` — Tauri wrapper; runs `beforeDevCommand`/`beforeBuildCommand` from `src-tauri/tauri.conf.json` (`devUrl http://localhost:1420`, `frontendDist ../dist`).
- No test/lint/format scripts. Verify with `npx tsc --noEmit` and `npm run build`. No CI workflows.

## Architecture
- Frontend entry: `src/main.tsx` → `src/App.tsx` → `src/components/LabelPrintModal.tsx` (single main UI, stateful form + JsBarcode canvas + `#print-area` for multi-copy print).
- Styling: `src/index.css` holds Tailwind directives, Google Fonts import (Inter/JetBrains Mono/Barcode), `.barcode-lines`, spin-button hide, `@media print` (hides `body *` except `#print-area`, hides `.no-print`).
- Stack: Tauri 2 + Vite 8 + React 19 + TypeScript 6 (bundler, `strict`, `noUnusedLocals`/`noUnusedParameters`, `isolatedModules`) + Tailwind 3 + `@tailwindcss/forms` + `jsbarcode` 3.
- Rust: `src-tauri/src/lib.rs` exposes `greet` command, `src-tauri/src/main.rs` calls `ticket_generetor_lib::run()`. `tauri-plugin-opener` only plugin. Config `src-tauri/tauri.conf.json`, `Cargo.toml` edition 2021.

## Vite/Tauri Quirks
- `vite.config.ts` uses `TAURI_DEV_HOST` env for `server.host`/`hmr` (port 1421 when set), `strictPort: true` on 1420, `clearScreen: false`, ignores `**/src-tauri/**`. Missing `@types/node` is silenced with `// @ts-expect-error`.
- `tailwind.config.js` content is `["./index.html","./src/**/*.{js,ts,jsx,tsx}"]`, extends `fontFamily.barcode`, `colors.brand`. Requires `postcss.config.js` (`tailwindcss`, `autoprefixer`).

## Windows Build Gotcha
- Toolchain `x86_64-pc-windows-msvc` requires VS Build Tools 2022 + **Desktop development with C++** workload (MSVC v143 + Windows SDK) for `link.exe`. Without it `npm run tauri dev` fails with `linker 'link.exe' not found`; `npm run dev` still works. `x86_64-pc-windows-gnu` exists but also needs MinGW. Click **Modifier** in VS Installer if Build Tools already installed but workload missing.

## Conventions
- Tailwind only; `src/App.css` was removed. Keep styles in `src/index.css` + className.
- `LabelPrintModal.tsx` handles F9 (reset) and Esc (Tauri `getCurrentWindow().close()` fallback) via `window` keydown listener, and renders barcodes by stripping `-` for CODE128.
- No existing `AGENTS.md`/`CLAUDE.md`/`.cursor`/`.github`/`opencode.json` instructions to preserve.
