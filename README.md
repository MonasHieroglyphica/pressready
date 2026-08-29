# PressReady

PressReady turns a rough manuscript into plain-English publishing steps and platform-aware files for Kindle Direct Publishing, IngramSpark, and local distribution.

The product is not a blind file converter. Its core promise is quality control: PressReady scans the manuscript, identifies structural and production problems, asks the author for decisions where needed, and only creates final upload files after the proof has passed platform-specific checks or the author has explicitly overridden remaining warnings.

## Product Promise

From messy manuscript to reviewed proof and ready-to-check files, with no silent guesses.

## Initial Platforms

- Kindle Direct Publishing ebook
- Kindle Direct Publishing paperback/hardcover
- IngramSpark ebook
- IngramSpark print

## Initial Inputs

- Plain text
- Microsoft Word `.docx`
- PDF manuscripts, once the production text-extraction engine is added

Later inputs may include Markdown, RTF, Google Docs exports, and existing EPUB files.

## Initial Outputs

- Cleaned manuscript package
- EPUB 3 ebook file
- Printable local proof source
- Print-layout source for later PDF rendering
- Platform readiness report
- Change log
- Metadata worksheet
- Draft price recommendation

Cover and image creation are now part of the product direction. The browser prototype can create simple test covers and decorative placeholders; production use still needs a proper asset generator, rights tracking, crop tools, and print-quality validation.

## Guiding Principles

- Do not silently invent structure.
- Ask before making ambiguous changes.
- Keep a visible change log.
- Block final export when serious publication errors remain.
- Support deliberate override, but make the risk plain.
- Treat ebook and print as different production targets.
- Prefer boring, compliant output over decorative templates.

## Project Status

This repository currently contains the product planning foundation for PressReady and a first local prototype in `app/`.

Open `app/index.html` in a browser to try the prototype. It imports plain text and DOCX manuscripts, detects a provisional book map, proposes cleanup actions, flags production issues, reviews image references, collects front/back matter basics, selects a publishing target, runs platform checks, runs text quality checks, produces a proof gate report, and can generate first-pass production assets.

The visible interface is now organised around a simple book dashboard and publishing guide: describe the book, ask what route suits it, upload text, answer questions, review the draft, receive price advice, prepare files, and follow a publishing guide. Production details remain available in an advanced section but are not the normal user path.

The manuscript upload step can accept multiple source files. The prototype compiles readable text/DOCX sources into a single working manuscript, records the source order, allows simple reordering, and includes the source list in reports and manifests. PDF source files are accepted but blocked until the production PDF text-extraction engine exists.

The start screen uses a single plain-English guide intake rather than separate instruction boxes. In this browser prototype it is a deterministic local planner rather than a live AI assistant: it interprets common requests such as omnibus, paperback, Kindle ebook, local PDF, IngramSpark, colour illustrations and hardback, answers platform-suitability questions with reasons, then applies the suggested settings only after user approval.

DOCX support currently extracts readable manuscript text, likely heading paragraphs, and embedded image placements. Full Word styling, footnotes/endnotes, comments, tracked changes, and image resolution checks are later production tasks.

The prototype can also download:

- A proof gate report as plain text
- A package manifest as JSON
- An internal HTML proof when blocking decisions have been resolved
- A basic EPUB 3 package for ebook targets
- A local EPUB even when the main edition is print
- A local PDF source file that can be printed to PDF from the browser
- A print-layout HTML source file for print targets
- A bundled ZIP test package with manifest, report, proof, and source assets

The internal proof and print layout are deliberately marked as not upload-ready. Final KDP/IngramSpark export still requires external EPUB validation, proper print PDF generation, PDF preflight, and cover asset validation.

## Current Rules Engine

The prototype includes an early in-browser rules engine with platform profiles for:

- KDP ebook
- KDP paperback
- KDP hardcover
- IngramSpark ebook
- IngramSpark paperback
- IngramSpark hardcover

It records required outputs, selected trim size, bleed status, interior type, ebook layout, estimated page count, KDP margin warnings, IngramSpark ebook asset requirements, print PDF requirements, and image-related blockers.

The user interface avoids those production terms in the normal flow. Plain choices such as paperback, ebook, colour illustrations, local PDF, and local EPUB are translated into these settings internally.

The prototype now recognises a wider set of book shapes, including graphic novels/comics, photo or art books, cookbooks, academic or notes-heavy books, large print editions, workbooks, children's books and audiobook/script packages. Visual book choices add checks for page image order, crop risk, text readability inside images, colour consistency, image rights, and source-image quality. Some specialised outputs are planning/checklist items in this static prototype rather than final production files.

Rules were last reviewed on 2026-08-02 against official KDP and IngramSpark guidance. These rules must remain versioned and periodically reviewed.

## Current Quality Checks

The prototype can flag:

- Common spelling errors from a built-in starter list
- Repeated words
- Repeated spaces
- Spacing before punctuation
- Unmatched straight double quotes
- Placeholder text such as TODO or INSERT
- Possible missing terminal punctuation
- Page-number references that may be unsafe for ebook output

These checks are a first pass only. A production version needs a full proofreading engine, a larger dictionary, author style settings, and in-app correction tools.

## Current Export Engine

The prototype can generate a basic EPUB 3 package in the browser. The EPUB includes:

- `mimetype`
- `META-INF/container.xml`
- `EPUB/package.opf`
- `EPUB/nav.xhtml`
- `EPUB/content.xhtml`
- `EPUB/styles/book.css`

It can also generate print-layout HTML using the selected trim size, bleed setting, and margin guidance. This is a layout source for PDF production, not the final PDF itself.

The app also includes tester shortcuts:

- embedded clean and messy sample manuscripts
- embedded omnibus sample from two source documents
- generated 1600 x 2560 JPG test cover
- safe text-fix pass for simple spelling, spacing, repeated-word, and punctuation-spacing issues
- test package ZIP export

Before PressReady can truthfully claim upload-ready export, the next required work is:

- EPUBCheck integration or equivalent validation
- Kindle Previewer / platform preview workflow
- PDF renderer
- PDF preflight checks
- font embedding checks
- image extraction and effective DPI checks
- cover file validation

See `docs/testing-guide.md` for the current test plan.
