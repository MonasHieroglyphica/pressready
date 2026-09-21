# PressReady Local Backend

Local FastAPI service for editable, versioned manuscript projects and genuine PDF/EPUB proofs. No hosting account is required. No publishing or third-party AI service is called by this backend. The optional `/guide` adapter belongs to the integration owner and is not implemented here.

## Run and Test

Use Python 3.12 or later and the verified pinned environment:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r server/requirements.lock
# Windows: load the repository runtime helper, where provided.
# Set WEASYPRINT_DLL_DIRECTORIES to your Pango/Fontconfig DLL directory.
# Set FONTCONFIG_FILE/FONTCONFIG_PATH when required by that runtime.
# Set JAVA_EXE and EPUBCHECK_JAR to enable independent validation.
.venv\Scripts\python.exe -m server
.venv\Scripts\python.exe -m pytest tests/backend -q
```

The default listener is `http://127.0.0.1:8878`. The Vite frontend at `http://127.0.0.1:5173` can proxy `/api` to that service. Set `PRESSREADY_ORIGINS` to a comma-separated explicit origin list if the frontend runs elsewhere. File-origin and arbitrary remote-origin requests are rejected. Do not expose the listener outside loopback; this is a single-user local service, not an authenticated multi-user deployment.

On Linux, WeasyPrint requires native Pango, Fontconfig, HarfBuzz, HarfBuzz-Subset and available fonts. On this Windows installation the separately configured Tesseract Pango runtime has been verified. `server/requirements.lock` records the actual complete tested Python environment, including optional packages installed by the runtime specialist. Native libraries, Java and EPUBCheck are separate dependencies, not silently replaced with fake validators.

## Storage and Privacy

SQLite JSON snapshots, immutable source originals, re-encoded images and revision-bound proofs live under `.pressready/` in the repository root by default. This directory must remain Git-ignored. `PRESSREADY_DATA_DIR` can place it elsewhere, preferably outside a synchronised folder. **OneDrive can synchronise files stored in this repository independently of PressReady.** To keep manuscripts off OneDrive, explicitly select a local, non-synchronised data directory before importing real documents.

Blobs use server-generated opaque IDs, never user filenames. Original names are display/download metadata only. No private storage directory is statically mounted. Images are re-encoded as PNG and served through `/api/assets/{id}`; originals are attachment downloads scoped to their book. SQLite uses transactions and an immediate writer lock for optimistic concurrency. A restoration creates a new revision rather than rewriting history.

## API Details

- `GET /api/health` returns `{status, capabilities}`; PDF capability performs a real small render. EPUBCheck capability reports executable availability; every EPUB build runs actual independent validation.
- `GET /api/books` returns `{books:[...]}`; `POST /api/books` accepts `{title?}` and returns a full project (HTTP 201).
- `GET/PUT /api/books/{id}` reads/saves the complete contract. PUT supplies the current revision; the server increments it. Stale writes return HTTP 409.
- `POST /api/books/{id}/import` accepts repeated multipart `files` and `revision`. All supplied files append atomically. Conversion failure or a stale revision commits nothing.
- `GET /api/books/{id}/history` returns `{versions:[{revision,title,createdAt,label}]}`. Restore accepts `{revision,targetRevision}`.
- `GET /api/books/{id}/sources/{sourceId}` returns the exact original. Source provenance cannot be changed through PUT, except section mappings referencing current or historically imported sections. Historical mappings need not match current section placement.
- `POST /api/books/{id}/editions/{editionId}/build` accepts `{revision}` and returns a synchronous build result. Rendering runs in a separate process with a 120-second timeout.
- `GET /api/books/{id}/builds` returns `{builds:[...]}` and marks historical builds `isCurrent:false, approved:false` when revisions differ.
- `POST /api/books/{id}/builds/{buildId}/approve` accepts `{revision}`. Missing outputs, altered SHA-256 hashes, stale revisions and any error-level check block approval.
- A build's `previewUrl` displays a real PDF or a safe full-manuscript HTML proof of its EPUB revision. `draftUrl` downloads the actual unapproved PDF/EPUB with a `DRAFT-` prefix. `downloadUrl` downloads only an approved, unchanged, current-revision publication.

`files` entries include name, bytes, mediaType, kind and SHA-256. Names contain edition, platform, project revision and build identity. URLs may be null when rendering cannot produce a file. `status:needs-review` includes warnings as well as errors; warnings do not block a deliberate proof approval. **Every build retains `finalUploadReady:false`: covers, platform acceptance, binding and full production checks have not been certified.**

## Import and Proof Boundaries

DOCX uses Mammoth for semantic headings, paragraphs, tables, emphasis, hyperlinks, images and notes, then BeautifulSoup and nh3 sanitisation. Credible top-level chapter headings split sections; material before a boundary and trailing notes remain in order. TXT supports strict UTF-8 (optional BOM) and BOM-marked UTF-16. Explicit `Chapter N` headings create boundaries. No encoding replacement silently loses text.

PDF import is explicitly text-only, using pypdf. PDF layout, tables, formatting, images and note structure cannot be reconstructed faithfully; the import report states this. Pages without extractable text block approval. OCR is not provided. Word tracked changes, equations, fields, comments, charts, embedded objects and other detected unsupported constructs are reported as blockers, not silently accepted. Resolve these in the original and re-import, or remove the affected source sections. Word visual styling, cropping and pagination are not retained; those limitations are reported as warnings.

Upload limits: 20 files, 25 MiB each, 100 MiB aggregate; DOCX archive expansion and member counts are bounded. Raster images are limited to 40 million pixels; animated/multipage images and SVG are rejected. Import reports are stored in project `issues` and source `warnings`, survive revisions and cannot be erased through a forged PUT. Some source warnings can be acknowledged with `answers['import-review:<sourceId>']='reviewed'` or `'confirmed'`; errors cannot be bypassed this way. Content-question decisions remain client-owned.

Only private `/api/assets/{id}` image URLs survive sanitisation. Renderers use a deny-by-default resource fetcher, with no HTTP, file, data or arbitrary local file fetching. Hyperlinks remain navigable links, not downloaded resources. `id`, `role`, `data-caption`, `data-credit` and `data-asset-id` are preserved. Inline CSS accepts only explicit `text-align` values; scripts, handlers, embeds and all resource-fetching CSS are stripped and reported. EPUB preview routes alone permit inline styles through CSP.

PDF checks use pypdf for readability, page dimensions, encryption and embedded fonts, plus Pillow image integrity/resolution checks. Black-and-white editions convert render-time images to grayscale. EPUB exports contain the real ZIP mimetype, EPUB 3 OPF manifest, spine, navigation, XHTML, CSS and embedded image files; independent EPUBCheck is required before approval. Notes are retained as linked semantic content, not guaranteed page-bottom print footnotes. No automatic certification of accessibility, PDF/X, print overflow, ISBN validity, image rights, covers or platform upload readiness is claimed.

## References

- [Mammoth documentation and security notes](https://github.com/mwilliamson/python-mammoth)
- [WeasyPrint runtime and resource-fetcher guidance](https://doc.courtbouillon.org/weasyprint/latest/first_steps.html)
- [W3C EPUBCheck](https://www.w3.org/publishing/epubcheck/)
