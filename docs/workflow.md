# Workflow

Current desktop-only content-first specification. Automated checks and specified PDF/EPUB verification have passed; production-build desktop workflows passed at 1536 x 1024 and 1280 x 900. The earlier staged flow remains in the preserved `app/` prototype.

1. Open the local library or import multiple sources. Retain originals and expose partial/unsupported extraction; credible top-level DOCX/TXT headings now split chapters while preserving source linkage. Publishing intention is optional.
2. Work in the central manuscript. Select, create, rename and reorder sections; consult Files and resolve save failures before leaving unsaved work.
3. Answer contextual guide questions, review narrow corrections or keep the original. Deferral is not approval; no invented metadata or rights statements.
4. Choose editions and inspect format, size, colour and ISBN settings. These are intended configurations, not certified platform availability.
5. Flush edits, build an actual proof and inspect its findings and content. Missing content/assets, renderer failures and failed/missing EPUBCheck block approval. Draft access may remain available for diagnosis.
6. Approve only the reviewed revision and file. The server rejects stale revisions, technical errors and absent/changed output. Editing requires a fresh proof for current approval/download.
7. Treat the download as an interior proof. Cover validation, applicable PDF/X, current platform preflight and external preview remain final-submission blockers. No direct publisher upload is implemented and `finalUploadReady` remains false.
