# Product Specification

Status: local-first implementation in progress; inspected 2026-09-21. This specifies intended behaviour, not completed acceptance.

## Content-First Desktop UX

PressReady serves authors, editors and small presses preparing reviewed interior proofs using open-source engine dependencies. This does not imply an authorised public open-source release of PressReady. The application is explicitly desktop-only; mobile UX is not an acceptance target. The first screen offers import and a saved local library. Opening a book presents Contents/Files at left, the central TipTap manuscript editor and a contextual guide at right. Book details, history and edition proofs are secondary tools, not a mandatory chat interview.

Current source includes section creation, renaming/reordering, formatting, lists, links, tables, image insertion, read/edit modes, zoom, autosave feedback, undo, history restoration and proof review. Backend/frontend automated tests and PDF browser download/backend EPUBCheck verification have passed; production-build desktop workflows passed at 1536 x 1024 and 1280 x 900. Broader accessibility and semantic round-trip acceptance require their own evidence. Use ordinary language for author decisions while keeping technical findings inspectable.

The guide derives specific questions from current content and missing metadata. Authors may accept a narrow correction, retain the original, supply information or defer. Deferral is not approval. Deferred questions are persisted in the project's `answers` under `deferred:<question-id>` keys and survive reopening once the project is saved. The guide supports bounded literal instructions and is not an AI assistant.

## Integrity

Preserve each source's original bytes, filename, kind, size, warnings and section relationship. DOCX/TXT imports now split sections at credible top-level headings, preserving source linkage and content order; they do not split inside tables or notes. Explicit TXT chapter headings and credible DOCX headings supply boundaries. Sources without credible boundaries remain intact rather than receiving invented chapter structure. Reordering working sections must not rewrite originals. DOCX conversion is semantic rather than lossless; PDF extraction is text-only with no OCR. Supported still-image import does not establish rights clearance or print suitability.

Save failures must stay visible. A project recovery JSON is not a complete backup of original files, assets and history. Ambiguous edits, rights statements, glossary definitions and index page references must not be invented.

## Editions And Boundaries

One book may have multiple local/KDP/IngramSpark editions with ebook/paperback/hardcover, page-size, colour and optional ISBN settings. These application choices are not a current platform support catalogue. Builds and approvals concern exact revisions; edits require fresh proofs.

Draft inspection is separate from proof approval, and proof approval is separate from final submission. Covers, PDF/X and current platform validation remain missing. Optional AI, pricing research, OCR, professional cover design, direct uploads, accounts, billing, cloud sync, collaboration and specialist fixed-layout outputs are future work, not implemented product promises.

## Planned Product Capabilities

The following goals remain part of the product specification. They are planned phases, not claims of working integrations or production acceptance.

| Goal | Planned behaviour and approval boundary |
| --- | --- |
| Image generation and covers | Generate optional illustrations, decorative assets and cover concepts; support uploaded artwork, editing, placement, captions and rights/credits. Develop production ebook covers and print wrap/spine/bleed output with validation. Review generated assets and approve their use before publication. |
| Pricing research | Research comparable titles by genre, format and market; distinguish observed prices from suggested ranges, account for production/distribution costs and date the evidence. Authors approve the final price. No live pricing research is currently claimed. |
| Multi-platform publishing | Prepare edition-specific packages and publication guidance for multiple destinations. Where supported, add authenticated submission only with securely managed credentials, an explicit preview of destination/files/metadata/price and final user approval. Preparation must remain useful without publisher credentials. |
| Searchable work library | Extend the existing local title/author search into a searchable catalogue of works, sources and editions, with status, next actions, performance information, a readable change log and downloadable editions/build history. Existing library/history/proof downloads do not imply this entire dashboard is complete. |
| Sales and performance dashboards | Import or connect authorised sales/performance data where platform access permits. Show source, scope and last update; distinguish unavailable data from zero sales. Do not promise universal API access or invent metrics. |
| Graphic novels and fixed layout | Support ordered page artwork, reading order, crops, bleed, embedded-text readability and appropriate fixed-layout ebook/print packages. Validate each format separately rather than treating reflowable EPUB as equivalent. |
| Notes and scholarly apparatus | Preserve and review notes, references and links; develop controlled footnote/endnote conversion, glossary support and indexes with real edition-specific page references. Existing section kinds/imported notes are not a complete indexing or scholarly-layout engine. |

These goals extend to illustrated nonfiction, art/photo books, cookbooks, children's books, poetry, academic works, manuals and large-print editions. Unsupported specialist output must remain a clear limitation with a useful draft/checklist where possible. Optional AI and remote asset generation require opt-in data handling; no manuscript transfer or rewriting occurs merely because a goal appears in the roadmap.
