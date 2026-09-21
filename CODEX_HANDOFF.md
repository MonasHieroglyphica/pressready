# PressReady Codex Handoff

Inspection: 2026-09-21. Workspace: `C:\Users\aefre\OneDrive\bookapp`.

Read `AGENTS.md`, `README.md`, `docs/architecture.md`, `docs/acceptance-checklist.md` and `docs/platform-requirements.md`, then inspect current source. The active implementation is in `client/` and `server/`; preserve the original `app/` prototype.

## Repository Workflow

Inspect Git status before editing and preserve concurrent changes. Coordinate module ownership when using parallel workers; temporary worker assignments are not project-wide restrictions.

The user requested a committed, pushed implementation for continuation on other devices. At session close, review and commit authorised changes and push to `origin/main`, without rewriting history or including private library data. Account provisioning, deployment and actual publication require separate approval. On another device, clone the existing repository, read this handoff and run the setup procedure; do not rebuild from scratch.

## Implementation And Limits

React/TipTap provides a content-first desktop browser workspace. FastAPI serves the built `dist/` frontend and API together on loopback port 8878. Vite on 5173 is optional development mode only. SQLite stores projects and revisions; disk files retain originals, private images and outputs. Mammoth imports DOCX, pypdf extracts PDF text, Pillow handles images, WeasyPrint renders PDFs and the EPUB worker invokes independent EPUBCheck when available.

Technical errors block proof approval. Builds bind to project revision and output hash. `finalUploadReady` remains false. Covers, PDF/X and current KDP/IngramSpark validation are missing submission blockers; never claim 100% compliance. Optional AI is not implemented. Netlify/Supabase and accounts are future scope, not deployed services, and require no credentials now.

## Verification And Next Steps

Backend/frontend tests and the complete desktop PDF/EPUB workflow pass against the production build. Fresh runtime setup, verification-only and runtime-only checks also passed. See `docs/verification.md` for counts, environment and boundaries. Broader accessibility, security, recovery and platform submission acceptance remain separate requirements.

Use `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1` with standard 64-bit Python 3.12, Node.js 22+ and native Pango prerequisites. Default setup installs frontend dependencies and builds `dist/`. Launch with `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1`, then open `http://127.0.0.1:8878`; no second terminal is needed. Start builds the frontend only when `dist/index.html` is absent, so explicitly rebuild after source changes. `npm run dev` on port 5173 is optional developer mode. `setup.ps1 -VerifyOnly` checks the existing installation; `start.ps1 -CheckOnly` runs runtime smoke checks without another server. Generated/downloaded runtime state is under ignored `.tools/`; repository scripts are separate. Do not disturb an existing backend.

Configure a non-synchronised `PRESSREADY_DATA_DIR`: the repository-relative default lies inside OneDrive. A recovery JSON download is not a complete binary/history backup. Complete the formal checklist and record exact tests and unperformed checks before acceptance.

The product is explicitly desktop-only. DOCX/TXT chapter splitting at credible top-level headings is now implemented. Preserve the planned image generation/covers, genre/format pricing research, approval-gated multi-platform publishing, richer searchable-library/performance/change-log/download views, accessible sales dashboards, graphic-novel/fixed-layout and notes/index goals in `docs/product-spec.md`; do not imply these extensions are all working. Open-source describes engine dependencies, not authorisation to publish or license PressReady itself.
