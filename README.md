# PressReady

PressReady is a local-first manuscript editing and proofing application built using open-source components. Authors work on their content, resolve specific questions and prepare separate ebook and print proofs. Preserved originals and explicit review take precedence over automatic conversion.

## Current Status

Local testing build verified 2026-09-21. The active application is a desktop-oriented React/TipTap browser workspace in `client/`, backed by local FastAPI in `server/`. It is not a packaged native desktop application. The earlier static prototype remains preserved in `app/`.

| Area | Present in source | Limitation |
| --- | --- | --- |
| Editing | Contents/files panels, central TipTap editor, contextual guide, edition proofs | Production-build desktop workflows passed at 1536 x 1024 and 1280 x 900 |
| Storage | SQLite projects/history and local originals, images and outputs | No cloud sync, accounts, storage encryption or verified backup workflow |
| Imports | TXT, Mammoth DOCX, credible top-level chapter splitting, PDF text extraction, still images | Not lossless Word conversion; no OCR |
| PDF | WeasyPrint renderer and basic pypdf inspection; actual PDF browser download verified | Not PDF/X certification or complete visual acceptance |
| EPUB | EPUB 3 packaging; backend independent EPUBCheck verification passed | Each new output still requires validation; missing/failed validation blocks approval |
| Approval | Revision-bound builds and output hashes | An approved proof is not an accepted platform submission |
| Guide | Deterministic local rules and bounded instructions | Optional AI is not implemented |

**Backend and frontend automated tests have passed; actual PDF browser download and backend EPUBCheck verification have passed. Production-build desktop workflows passed at 1536 x 1024 and 1280 x 900.** See the [verification record](docs/verification.md) for scope and evidence boundaries; test counts change as coverage develops. **No claim of 100% KDP/IngramSpark compliance is supported.** Covers, PDF/X and current platform validation remain missing final-readiness blockers. The backend retains `finalUploadReady: false`, including after proof approval.

## Local Operation

From the repository root, use the setup script once to prepare dependencies and build the frontend, then start PressReady in the same terminal:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/setup.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1
```

Open [PressReady](http://127.0.0.1:8878) when the server is ready. No second terminal is required. FastAPI serves the built frontend from `dist/` alongside `/api`, on loopback only. The start script runs `npm run build` if `dist/index.html` is missing; it does not automatically rebuild an existing bundle after source edits.

For frontend development only, run `npm run dev` in a separate terminal and open [the development workspace](http://127.0.0.1:5173); Vite proxies `/api` to the running local backend. Rebuild with `npm run build` when testing updated source through port 8878. Resolve port conflicts without stopping another service.

Setup requires Node.js 22 or newer, standard 64-bit Python 3.12 and native WeasyPrint/Pango prerequisites. Scripts use dependency locks and local Java/EPUBCheck tools under ignored `.tools/`; generated runtime files are distinct from the source-controlled scripts. Default setup runs `npm ci` and `npm run build`; `-SkipNpm` is backend-only and `-VerifyOnly` checks the existing installation without reinstalling/building. `scripts/start.ps1 -CheckOnly` checks runtime output without starting another server. `/api/health` reports capabilities, not successful validation of a particular book.

## Data And Privacy

`PRESSREADY_DATA_DIR` selects the library directory. The default `.pressready/` beneath the repository contains `pressready.sqlite3`, `blobs/` and `outputs/`. **This checkout is inside OneDrive: configure a private, non-synchronised directory before using real manuscripts.** Local-only application networking does not prevent operating-system synchronisation or backup.

Keep the service on loopback. There is no multi-user authentication; do not expose it through LAN sharing, tunnels or public proxies. No hosted deployment, accounts or credentials are part of this phase. Never commit private manuscripts, libraries, outputs or secrets.

## Documentation

- [Product specification](docs/product-spec.md) and [workflow](docs/workflow.md).
- [Architecture](docs/architecture.md) and [formal acceptance checklist](docs/acceptance-checklist.md).
- [Testing guide](docs/testing-guide.md) and [platform validation boundaries](docs/platform-requirements.md).
- [Roadmap](docs/mvp-plan.md), [repository notes](docs/repository.md), [decision log](docs/decision-log.md) and [handoff](CODEX_HANDOFF.md).

Open-source refers to the engine and supporting component dependencies, not a decision to publish or license PressReady itself as open source. Dependency notices and redistribution obligations remain relevant; public release, repository licensing, account creation and deployment require separate decisions.
