# MVP Plan

## MVP Goal

Build a local-first web app that imports one or more `.docx` or `.txt` manuscript files, asks plain-English publishing questions, detects structure and common production issues, walks the user through approvals, and exports a local EPUB/PDF source plus platform-specific test packages.

## Phase 1: Project Foundation

- Define app architecture.
- Choose document parsing libraries.
- Choose EPUB generation path.
- Choose PDF generation path.
- Create sample manuscripts for testing.
- Create initial platform rule definitions.

## Phase 2: Import And Scan

- Upload `.txt`.
- Upload `.docx`.
- Upload several source documents for one work.
- Compile multiple readable files into one working manuscript.
- Preserve source order and source warnings in reports.
- Accept PDF uploads but block them until the production PDF text-extraction engine exists.
- Extract plain text and document structure.
- Detect headings, chapters, scene breaks, images, and notes.
- Produce a manuscript scan report.

## Phase 3: Review Workflow

- Show detected book map.
- Allow user to accept, rename, reorder, or exclude sections.
- Track unresolved decisions.
- Preserve original file.
- Record approved changes.

## Phase 4: Front And Back Matter

- Add guided front matter builder.
- Add guided back matter builder.
- Add editable templates for copyright, imprint, dedication, author bio, acknowledgements, and related books.
- Require user approval before insertion.

## Phase 5: Export

- Generate EPUB 3.
- Generate local EPUB.
- Generate printable local proof source.
- Generate internal proof PDF once the PDF renderer exists.
- Generate change log.
- Generate platform readiness report.

## Phase 5A: Simple User Dashboard

- Add a book dashboard with status, next action, selected formats, changelog, file access, and performance placeholder.
- Hide production jargon behind an advanced production details section.
- Keep the primary actions as upload, answer questions, review draft, approve, prepare files, and publish guide.
- Add a source-document list for multi-file works with simple reorder controls.
- Add a plain-English guide chat that can answer suitability questions, explain platform choices, and apply a publishing plan after approval.

## Phase 5B: Images, Cover, And Pricing

- Create simple in-app cover concepts and decorative elements for draft review.
- Add image ownership, credit, crop, and print-quality prompts.
- Add draft pricing advice based on format, colour/B&W, book type, page count, platform and later live comparable-title research.
- Add specialised checks for graphic novels/comics, photo books, cookbooks, academic books, workbooks and large print.
- Add planning outputs for fixed-layout EPUB, web book, comic/image package and print upload package.

## Phase 6: Validation

- Run EPUB validation.
- Run basic PDF checks.
- Flag blocking issues.
- Require explicit override for remaining warnings.

## Phase 7: Platform Presets

- Add KDP ebook preset.
- Add KDP print preset.
- Add IngramSpark ebook preset.
- Add IngramSpark print preset.

## Phase 8: Production Export Engine

- Generate EPUB 3 packages with navigation document. Initial browser implementation exists.
- Validate EPUB output with EPUBCheck or equivalent.
- Generate print-layout HTML source. Initial browser implementation exists.
- Generate print-ready interior PDF.
- Add PDF preflight checks for page size, fonts, image resolution, crop marks, annotations, and bleed.
- Add cover asset validation for ebook JPG and print cover PDF.
- Keep final export blocked until all selected platform requirements pass.

## Phase 9: Manuscript Quality Engine

- Add dictionary-backed spelling checks.
- Add punctuation and grammar checks.
- Add style profile controls for fiction, nonfiction, academic, and illustrated books.
- Add in-app correction workflow.
- Track accepted, rejected, and deferred corrections.
- Include unresolved quality findings in final readiness reports.

## Recommended First Technical Shape

- Frontend: React or similar component-based web UI
- Backend: Node.js service for parsing, validation, and export orchestration
- Document parsing: DOCX parser plus text parser
- EPUB generation: structured HTML/CSS packaged as EPUB 3
- PDF generation: HTML/CSS print rendering or a dedicated publishing engine
- Storage: local project folders at first

## First Demo Scenario

1. User uploads a messy `.txt` manuscript.
2. App detects 12 chapters and 3 possible front matter sections.
3. App asks whether one ambiguous section is a dedication or epigraph.
4. User confirms the structure.
5. App generates front matter from approved metadata.
6. App creates a TOC.
7. App produces an EPUB and proof report.
8. App blocks final export because the copyright page is incomplete.
9. User adds imprint and copyright details.
10. App exports final package.

## Success Criteria

- The app catches obvious manuscript structure errors.
- The user can understand and resolve every blocking issue.
- No ambiguous structural guess is silently incorporated.
- The exported EPUB validates.
- The proof report clearly explains readiness for each selected platform.
