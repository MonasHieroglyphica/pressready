# Decision Log

## 2026-09-21: Local-First Direction

React/TipTap with loopback FastAPI and SQLite/files supersedes the earlier Node.js backend proposal. The manuscript-centred desktop workspace uses a contextual deterministic guide. Preserve the static `app/` prototype.

Backend/frontend automated tests, actual PDF browser download and backend independent EPUBCheck verification have passed; production-build desktop workflows passed at 1536 x 1024 and 1280 x 900. Runtime setup and smoke verification also passed. Revision-bound proof approval does not establish upload readiness. Covers, PDF/X and current platform validation remain missing blockers; no 100% compliance claim is supported.

Optional AI is not implemented. Netlify/Supabase and accounts are future scope, not deployed; no credentials, account creation or deployment are authorised by the specifications. Open-source means engine/component dependencies, not a decision to release or license PressReady publicly. The OneDrive checkout requires a separate non-synchronised library location for local-only storage.

Scope is explicitly desktop-only. Credible top-level DOCX/TXT chapter splitting is implemented. Planned goals include image generation/covers, genre/format pricing research, approval-gated multi-platform publishing, richer searchable-library/performance/change-log/download views, sales dashboards where data is accessible, graphic-novel/fixed-layout editions and notes/index production. These remain explicit future requirements rather than claims of complete implementation.

Standard startup now serves the built frontend and API from one local process at port 8878. Setup builds the frontend by default; start builds it when missing. Vite on 5173 remains optional developer mode. Final browser testing continues; passing runtime smoke does not establish complete UI acceptance.

The entries below are historical; current product, architecture and acceptance specifications take precedence where direction has changed.

## 2026-07-05: Product Name

The project name is PressReady.

## 2026-07-05: Core Positioning

PressReady is a publication readiness tool, not a simple formatter or converter.

The product should avoid lazy, error-prone output by requiring user approval before ambiguous fixes are incorporated into the proof.

## 2026-07-05: Workflow Shape

The app should use a stepped production workflow:

1. Import manuscript.
2. Clean text.
3. Review structure.
4. Build front matter.
5. Build back matter.
6. Review images.
7. Generate TOC and navigation.
8. Select platform preset.
9. Produce internal proof.
10. Validate.
11. Export final upload package.

## 2026-07-05: MVP Boundary

The first version should focus on manuscript interior preparation. Cover design is out of scope, except for basic cover validation and platform warnings.
