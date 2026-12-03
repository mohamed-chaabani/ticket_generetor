# AGENTS.md

## Commands
- `npm run dev` — Vite only (no Rust), port 1420 `strictPort`. Use for frontend-only changes.
- `npm run build` — `tsc && vite build`; typechecks first and fails on unused locals/params (`noUnusedLocals`/`noUnusedParameters`).
- `npm run tauri dev` / `npm run tauri build` — runs `beforeDevCommand`/`beforeBuildCommand` from `src-tauri/tauri.conf.json` (`devUrl http://localhost:1420`, `frontendDist ../dist`).
- No test/lint/format scripts, no CI. Verify with `npx tsc --noEmit` then `npm run build`.

## Architecture
- Single-screen app: `src/main.tsx` → `src/App.tsx` → `src/components/LabelPrintModal.tsx` (all UI/state live there; `App.tsx` is a one-line wrapper).
- Stack: Tauri 2 + Vite 8 + React 19 + TypeScript ~6 (bundler resolution, `strict`, `isolatedModules`, `noEmit`) + Tailwind 3 + `@tailwindcss/forms` + `jsbarcode` 3 + `tauri-plugin-printer-v2` 0.6.
- Rust: `src-tauri/src/lib.rs` registers `tauri-plugin-opener`, `tauri-plugin-printer-v2`, and a `greet` command (the frontend never invokes `greet`). `main.rs` calls `ticket_generetor_lib::run()`.
- Tauri permissions live in `src-tauri/capabilities/default.json` (`printer-v2:default` etc.). New plugin calls need a matching permission here or they fail at runtime.

## Printing (the core feature)
- Print does NOT use `window.print()` or a `#print-area`. `LabelPrintModal.tsx` builds a full HTML string (inline styles, barcode canvas → PNG data URL) and sends it via `printHtml({ html, printerId, pageWidth, pageHeight, copies })` from `tauri-plugin-printer-v2`.
- `getPrinters()` runs on mount; chosen printer persisted in `localStorage["selectedPrinter"]`.
- JsBarcode uses CODE128 and receives the reference with `-` stripped (`reference.replace(/-/g, "")`).

## Vite/Tauri Quirks
- `vite.config.ts`: `TAURI_DEV_HOST` env sets `server.host` and HMR port 1421; port 1420 is strict; `clearScreen: false`; watches ignore `**/src-tauri/**`; missing `@types/node` silenced with `// @ts-expect-error`.
- `tailwind.config.js` content scans `./index.html` and `./src/**/*.{js,ts,jsx,tsx}`; extends `fontFamily.barcode` (`Libre Barcode 128`) and `colors.brand`. Fonts loaded via Google Fonts import in `src/index.css` (Inter, JetBrains Mono, Libre Barcode 39/128). Requires `postcss.config.js` (`tailwindcss`, `autoprefixer`).

## Conventions
- Tailwind only; styles go in `src/index.css` + className (no `App.css`; `.no-print` classes exist in markup but there is no `@media print` CSS — printing is plugin-based).
- Keyboard: F9 resets the form (window keydown listener in `LabelPrintModal.tsx`). The Esc/close handler is commented out — do not assume Esc closes the window.
- UI copy is French (toast messages, window title "impression éthiquette"); amounts in TND.
- Uncommitted work may be in progress (`git status` before editing) — treat working-tree state as the source of truth.

## Windows Build Gotcha
- Toolchain `x86_64-pc-windows-msvc` needs VS Build Tools 2022 + **Desktop development with C++** workload (MSVC v143 + Windows SDK) for `link.exe`. Without it `npm run tauri dev` fails with `linker 'link.exe' not found`; `npm run dev` still works. If Build Tools are installed but the workload is missing, add it via **Modifier** in VS Installer.
