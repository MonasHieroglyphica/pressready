# PressReady

PressReady turns a rough manuscript into a platform-ready publishing package for Kindle Direct Publishing and IngramSpark.

The product is not a blind file converter. Its core promise is quality control: PressReady scans the manuscript, identifies structural and production problems, asks the author for decisions where needed, and only creates final upload files after the proof has passed platform-specific checks or the author has explicitly overridden remaining warnings.

## Product Promise

From messy manuscript to platform-ready proof, with no silent guesses.

## Initial Platforms

- Kindle Direct Publishing ebook
- Kindle Direct Publishing paperback/hardcover
- IngramSpark ebook
- IngramSpark print

## Initial Inputs

- Plain text
- Microsoft Word `.docx`

Later inputs may include Markdown, RTF, Google Docs exports, and existing EPUB files.

## Initial Outputs

- Cleaned manuscript package
- EPUB 3 ebook file
- Print-ready interior PDF
- Platform readiness report
- Change log
- Metadata worksheet

Cover creation is intentionally out of the first core workflow, except for validating supplied cover files and warning about platform issues.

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

DOCX support currently extracts readable manuscript text, likely heading paragraphs, and embedded image placements. Full Word styling, footnotes/endnotes, comments, tracked changes, and image resolution checks are later production tasks.

The prototype can also download:

- A proof gate report as plain text
- A package manifest as JSON
- An internal HTML proof when blocking decisions have been resolved
- A basic EPUB 3 package for ebook targets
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
