# Architecture Specification

Updated 2026-09-21. Backend/frontend automated checks, actual PDF browser download and backend EPUBCheck verification have passed. Production-build desktop workflows passed at 1536 x 1024 and 1280 x 900; complete security and release acceptance are separate gates. See `verification.md`. Open-source refers to component dependencies, not authorisation to publish PressReady's source.

```text
Local browser: built React + TipTap frontend
    | same-origin frontend and /api on port 8878
Loopback FastAPI serves dist/ and API
    |-- SQLite: books, versions, blobs metadata, builds
    |-- Disk: originals, normalised images, proof outputs
    |-- Import: Mammoth / pypdf / Pillow / HTML sanitisation
    `-- Bounded Python worker
         |-- WeasyPrint PDF + basic pypdf checks
         `-- EPUB 3 packaging + independent EPUBCheck

app/ remains the separate legacy browser prototype.
No cloud or AI services are connected.
Optional development: Vite on 5173 proxies /api to 8878.
```

## Component Responsibilities

| Source | Responsibility |
| --- | --- |
| `client/src/App.tsx` | Library, import, section order, workspace, history and recovery |
| `client/src/components/BookEditor.tsx` | TipTap schema and editor controls |
| `client/src/components/Guide.tsx`, `client/src/domain/questions.ts` | Deterministic contextual questions and literal instructions |
| `client/src/components/Editions.tsx` | Edition configuration and proof approval UI |
| `client/src/useBook.ts` | Debounced saves, conflict feedback and project undo |
| `client/src/domain/types.ts`, `server/models.py` | Project/build contracts and server validation |
| `server/app.py`, `server/routes.py` | API, request guards, revision gates and downloads |
| `server/storage.py` | Transactions, snapshots and contained private-file lookup |
| `server/imports.py`, `server/sanitization.py` | Source parsing, findings and HTML/asset restrictions |
| `server/exports.py`, `server/worker.py` | Capabilities, rendering, validation and build records |

## Data And Transactions

`PRESSREADY_DATA_DIR` selects the root, defaulting to repository-relative `.pressready/`. SQLite uses WAL and foreign keys. `books` holds current JSON, `versions` snapshots, `blobs` source/asset metadata and `builds` proof records. Originals/images live under `blobs/`, outputs under `outputs/`.

Projects carry identity, metadata, revision, ordered sections, sources, answers, editions, messages, issues and timestamps. Sections carry kind, HTML and optional source linkage. Editions carry destination, format, size, colour and optional ISBN. Pydantic rejects extra contract fields and duplicate collection IDs.

Revision is an optimistic lock token. Mutations acquire a write transaction, reject stale revisions with HTTP 409 and append history. Restore creates a new revision. Ordinary project updates cannot rewrite source provenance; source-section membership is checked. Frontend autosave, TipTap undo, project undo and persisted history are distinct mechanisms.

SQLite transactions do not make arbitrary disk writes universally crash-atomic. Interrupted imports, disk exhaustion, WAL-aware backups and recovery require tests. No migration framework, complete backup/restore interface or at-rest encryption is claimed.

## API Surface

- `GET /api/health`: engine capabilities, not book validation.
- `GET/POST /api/books`; `GET/PUT /api/books/{book_id}`: library and revision-checked saves.
- `GET .../history`; `POST .../restore`: snapshots and revision-checked restore.
- `POST .../import`: multipart files plus revision; `GET .../sources/{source_id}`: preserved original.
- `GET /api/assets/{asset_id}`: opaque local image lookup, not user authentication.
- `POST .../editions/{edition_id}/build`; `GET .../builds`: edition proofs and records.
- `POST .../builds/{build_id}/approve`: current revision, no technical errors and verified file hash required.
- `GET .../builds/{build_id}/preview`, `/draft`, `/download`: inspection, draft access and approved current-build download respectively.

## Import And Engines

Inspected upload limits are 20 files, 25 MiB each and 100 MiB total. TXT supports UTF-8 and BOM-marked UTF-16. Mammoth converts DOCX with external file access disabled and unsupported-construct findings. pypdf extracts text and reports pages without text; no OCR is supplied. Pillow normalises supported still images. Original bytes remain separate.

DOCX/TXT imports use `split_sections` to recognise credible top-level headings as section boundaries. The algorithm avoids splitting within tables/notes, preserves preceding material and order, and assigns each resulting section its original source ID. Absent credible boundaries, content is retained without invented divisions.

Sanitised HTML and private assets feed builds. Import review may acknowledge specified warnings, never missing-content errors. Guide/backend answer-key compatibility needs integrated verification.

The render subprocess has a 120-second limit. WeasyPrint uses an allowlisted asset fetcher: the synthetic `https://pressready.invalid/` base resolves private bytes, not an external rendering service. Current CSS uses selected page dimensions and fixed 0.75-inch margins; it does not calculate platform gutters/bleed. Basic pypdf checks inspect readable pages, dimensions and discovered font embedding, not PDF/X conformance.

EPUB packaging creates navigation, manifest, spine, content, CSS and images. Internal ZIP/XML checks precede independent EPUBCheck. Discovery uses an executable or `EPUBCHECK_JAR` plus Java (`JAVA_EXE` supported). A 60-second validator timeout, absence or failure blocks approval; a report is retained when execution completes. Availability is not a passing result.

Builds record revision, edition, checks, file size/hash, URLs and approval. SHA-256 is checked before approval/download. `finalUploadReady` remains false. Timeouts bound execution but do not constitute an operating-system sandbox.

## Local Security

The standard application binds to `127.0.0.1:8878`, serving the `dist/` frontend and API in one process. Default setup builds the frontend; the launcher builds it if missing. An existing bundle must be rebuilt explicitly after source changes. Vite on port 5173 is an optional development proxy, not a required user-facing service. Client-address, origin and trusted-host checks, body limits, sanitisation, path containment and renderer fetch restrictions exist. They are not a completed security audit. CORS is not authentication.

This service assumes one trusted local user. No tenant isolation or login is implemented. Do not expose it through public bindings, LAN sharing, tunnels or reverse proxies. Same-user local processes are outside the intended protection boundary. POSIX-style file mode arguments do not establish verified Windows ACL protection.

Choose a private non-synchronised library: this OneDrive checkout would otherwise allow OS-level sync of default data. Backups must consistently include SQLite state and binaries. No telemetry/cloud/AI credentials are required; installation and OS network behaviour are separate from application networking. Offline/no-egress claims require observation.

## Future Hosted Boundary

Netlify frontend hosting and Supabase authentication/database/storage are future choices, not deployed components. A hosted render service, job queue, quotas, cancellation, authenticated API, tenant-safe storage, audit, backups and migration/rollback need separate design. Merely publishing the frontend does not securely host this local backend.

Before provisioning, obtain owner approval for providers, regions, costs, data handling and retention. Before deployment, require threat modelling, tenant isolation tests and secret management. Never place privileged Supabase credentials in browser code. Local projects must not upload silently and local operation must remain account-independent. See `mvp-plan.md`.

Future image-generation, pricing-research, publisher-submission and sales-data adapters must remain optional and separate from local storage/rendering. Each needs a declared data contract, availability/error states and credential boundaries. Publisher writes require explicit approval of the destination and payload; sales reads require authorised access and provenance. Richer searchable-library, performance, change-log and downloadable-edition views should consume recorded local or authorised external data, not inferred activity. Graphic-novel/fixed-layout and notes/index engines require separate output models and validation. None of these planned adapters is implied by the current render API.
