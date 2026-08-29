# PressReady Codex Handoff

Use this file when continuing PressReady from another Codex instance or another device.

## Repository

- GitHub: https://github.com/MonasHieroglyphica/pressready
- Clone URL: https://github.com/MonasHieroglyphica/pressready.git
- Default branch: `main`
- Original local folder: `C:\Users\aefre\OneDrive\bookapp`

## Continuation Prompt

Paste this into a new Codex task on another device:

```text
I want to continue work on PressReady.

Repository:
https://github.com/MonasHieroglyphica/pressready

Please clone or open the repo, read README.md, CODEX_HANDOFF.md, docs/product-spec.md, docs/platform-requirements.md, docs/workflow.md, docs/testing-guide.md, and docs/decision-log.md, then inspect the current app in app/.

Important product goal:
PressReady must prepare manuscripts for Kindle Direct Publishing and IngramSpark through an approval-gated workflow. It should import text or DOCX manuscripts, clean and structure the text, detect and flag errors, request user decisions before ambiguous changes, prepare front matter, back matter, TOC, copyright, imprint and dedication material, validate against platform-specific requirements, and produce export assets only after a proof gate has passed or warnings have been explicitly overridden.

Important quality boundary:
Do not claim the app produces final upload-ready KDP or IngramSpark files unless that is actually implemented and verified. The current prototype has browser-side EPUB and print-layout HTML generation, but final production readiness still needs external EPUBCheck or equivalent validation, Kindle/platform preview workflow, proper PDF rendering, PDF preflight, font embedding checks, image extraction/effective DPI checks, and cover validation.

Before changing code:
1. Check `git status`.
2. Pull the latest `main`.
3. Read the docs listed above.
4. Summarise the current state and the next safest implementation step.

When you make changes:
1. Keep edits focused.
2. Run the relevant local checks or manual browser checks.
3. Update docs when behaviour changes.
4. Commit changes with a clear message.
5. Push to `origin/main` unless I explicitly say not to.
```

## End-of-Session Rule

Codex cannot reliably detect that a human has closed a session. To keep GitHub current, use this phrase before stopping:

```text
Finish session: commit and push all PressReady changes.
```

When that instruction is given, Codex should:

1. Run `git status --short --branch`.
2. Review changed files.
3. Run relevant checks.
4. Commit the changes with a clear message.
5. Push to `origin/main`.
6. Report the commit hash and any checks that were not run.

If there are no changes, Codex should say the repository is already clean and avoid creating an empty commit.
