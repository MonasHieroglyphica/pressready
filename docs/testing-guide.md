# PressReady Testing Guide

This guide describes the current testable product slice.

## Open The App

Open `app/index.html` in a current Chrome or Edge browser.

## Test Inputs

Use:

- `samples/messy-manuscript.txt` for blocker and warning behavior
- `samples/clean-test-manuscript.txt` for a mostly clean ebook flow
- Any `.docx` manuscript for DOCX extraction testing

## Core Flow To Test

1. Import a manuscript.
2. Run the scan.
3. Review cleanup proposals.
4. Approve or inspect the proposed book map.
5. Review image and asset references.
6. Enter front/back matter metadata.
7. Select platform and format.
8. Add a cover file if testing ebook cover requirements.
9. Run the quality review.
10. Generate the proof report.
11. Go to Export.
12. Run export validation.
13. Download the manifest.
14. For ebook targets, download EPUB.
15. For print targets, download print layout.

## Fast Test Flow

1. Open `app/index.html`.
2. Select **Load clean sample**.
3. Review and approve cleanup.
4. Approve the book map.
5. Approve the asset plan.
6. Confirm the prefilled front/back matter.
7. Select KDP ebook.
8. Select **Generate test cover JPG**.
9. Run the quality check.
10. Apply safe fixes if any warnings appear.
11. Approve quality review.
12. Generate the proof report.
13. Run export validation.
14. Download the manifest.
15. Download EPUB.
16. Download test package.

## Expected Current Outputs

- Proof gate report: `.txt`
- Package manifest: `.json`
- Ebook target: `.epub`
- Print target: `-print-layout.html`
- Test bundle: `-pressready-test-package.zip`

## What Counts As Passing In This Build

The app is ready for product testing when:

- Text and DOCX import do not crash
- The staged workflow can be completed
- Blockers are visible before export
- Platform checks change when profile options change
- Quality checks flag obvious problems
- Cover metadata is shown when a cover file is selected
- Generated test cover satisfies the current ebook cover dimension test
- Safe fixes update the editable manuscript text
- Manifest downloads and contains profile/check data
- EPUB downloads for ebook targets after blockers are cleared
- Print layout downloads for print targets after decision blockers are cleared
- Test package ZIP downloads and contains manifest/report/proof/source files

## Known Limits

The app must not yet claim final upload readiness.

Still required before real KDP/IngramSpark submission:

- EPUBCheck validation
- Kindle Previewer or equivalent preview workflow
- PDF rendering
- PDF/X or print preflight
- font embedding checks
- cover PDF dimension validation
- image extraction and effective DPI checks
- footnote/endnote preservation checks
- tracked changes and comments handling

## Suggested Smoke Test

Use `samples/clean-test-manuscript.txt`.

For KDP ebook:

1. Import the file.
2. Approve cleanup.
3. Approve structure.
4. Approve assets.
5. Enter title, author, imprint, copyright year, language, and optional ISBN.
6. Choose KDP ebook.
7. Run and approve quality review.
8. Generate report.
9. Run export validation.
10. Download manifest.
11. Download EPUB.

For print:

1. Change output format to paperback.
2. Choose 6 x 9 in and no bleed.
3. Run export validation.
4. Download print layout.

The print layout is a PDF source, not a final upload PDF.
