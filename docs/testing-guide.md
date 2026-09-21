# Testing Guide

**Backend and frontend automated tests have passed. Actual PDF browser download and backend EPUBCheck verification have passed. Production-build desktop workflows passed at 1536 x 1024 and 1280 x 900.** See `verification.md` for the reported verification scope; counts are deliberately not fixed in general documentation. The remaining procedures below support broader acceptance and regression testing. Use a disposable non-synchronised data directory and cleared/synthetic fixtures, never a real author's library.

After verified setup, inspect current manifests and run the relevant checks using the prepared environment:

```powershell
npm test
npm run build
python -m pytest tests/backend
```

Use the prepared Python environment for engine-dependent tests. For runtime smoke checks, prefer `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1 -CheckOnly`; this loads the required environment without starting another server. Advanced shell use of `scripts/runtime-env.ps1` requires a process permitting scripts. Frontend tests cover domain questions/contracts; backend files cover imports, integrity and exports. Record each new run separately. Missing engines, skipped tests and mocked execution must be distinguished from actual renderer/validator passes.

## Integrated QA

1. Run standard setup/start and verify the built frontend and API together at `http://127.0.0.1:8878`, with no required second terminal. Test missing-bundle build behaviour separately; rebuild after source changes so QA does not inspect stale `dist/`. Vite port 5173 is optional developer mode. Verify local health/runtime capabilities, then import clean/messy TXT, representative DOCX, text/scanned PDF and image fixtures. Compare original bytes and extraction findings.
2. Edit/reorder/switch sections; exercise formatting, tables, images, captions, links and notes. Reopen and compare content/identifiers.
3. Exercise guide answers, stale questions, retained/deferred changes and unsupported instructions without silent rewrites.
4. Interrupt saves, trigger two-window revision conflicts, test recovery and restore; verify no silent overwrite or erased history.
5. Generate actual PDF/EPUB, inspect rendered content and validator reports, compare previews/downloads and record hashes.
6. Test error/missing-validator/stale-revision/tampered-file approval rejection; distinguish draft from approved download.
7. Inspect supported desktop window sizes, keyboard navigation, focus, modal behaviour and accessible status messages. The application is desktop-only; mobile testing is outside scope.
8. Observe network behaviour after dependencies are installed; verify no manuscript/asset transfer to external services.

Security checks must exercise hostile origins/hosts, non-local requests, oversized/malformed archives, unsafe HTML, path traversal, cross-book references, remote/local-file renderer fetching and resource exhaustion. Test crash/disk-full behaviour and consistent database-plus-files backup/restore.

Separately smoke-test `app/index.html` and its existing samples/exports without modifying the prototype. Legacy success is not new-application or current-platform verification.

Record date, reviewer, exact working-tree state, environment/tool versions, fixture, command/manual steps, expected/actual result, report/screenshot/output hash and pass/fail/blocked/not-run status. Re-run affected checks after concurrent changes. Use the formal acceptance checklist for sign-off.
