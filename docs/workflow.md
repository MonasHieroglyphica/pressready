# PressReady Workflow

## 1. Import

The user starts a project by uploading a `.docx` or `.txt` manuscript.

PressReady records:

- Original file name
- File type
- Word count
- Paragraph count
- Detected images
- Detected headings
- Detected footnotes or endnotes
- Existing front matter candidates
- Existing back matter candidates

The original file should be preserved unchanged.

## 2. Manuscript Scan

The scan identifies:

- Chapter starts
- Part divisions
- Scene breaks
- Front matter candidates
- Back matter candidates
- Tables
- Images
- Footnotes
- Endnotes
- Block quotes
- Lists
- Links
- Repeated formatting anomalies

The result is a proposed book map, not a final structure.

## 3. Text Cleanup

The app proposes cleanup actions such as:

- Normalize smart quotes
- Normalize dashes
- Normalize ellipses
- Remove trailing spaces
- Collapse accidental blank paragraphs
- Replace fake spacing with semantic breaks
- Standardize chapter heading styles
- Detect repeated manual page breaks

Each cleanup category should show examples before approval.

## 4. Structure Review

The user reviews the inferred structure:

- Title page
- Copyright page
- Dedication
- Epigraph
- Foreword
- Preface
- Introduction
- Parts
- Chapters
- Epilogue
- Acknowledgements
- About the author
- Also by the author
- Notes
- Bibliography

The user can accept, rename, reorder, exclude, or add sections.

## 5. Front Matter

PressReady should help create or confirm:

- Title page
- Subtitle
- Author name
- Publisher or imprint
- Copyright notice
- Edition statement
- ISBN placeholders
- Rights notice
- Disclaimer
- Dedication
- Epigraph
- Foreword or preface

Ambiguous legal or rights language should be presented as editable templates, not treated as legal advice.

## 6. Back Matter

PressReady should help create or confirm:

- Acknowledgements
- About the author
- Also by the author
- Newsletter or website call-to-action
- Bibliography
- Endnotes
- Permissions and credits

## 7. Images

For each image, PressReady should show:

- Placement
- Intended output: ebook, print, or both
- Print size
- Effective DPI
- Color mode
- Caption
- Alt text
- Credit or rights note
- Bleed or non-bleed status

Serious image issues should block print export unless overridden.

## 8. TOC And Navigation

PressReady generates:

- EPUB navigation table of contents
- Optional visual table of contents
- PDF bookmarks
- Internal links where appropriate

The user must approve which sections appear in the TOC.

## 9. Platform Preset

The user selects one or more presets:

- KDP ebook
- KDP print
- IngramSpark ebook
- IngramSpark print

Each preset applies its own validation checklist and output rules.

## 10. Internal Proof

Before final export, PressReady produces an internal proof with:

- Proof watermark or proof label
- Issue list
- Change log
- Platform readiness score
- Open questions

## 11. Final Export

Final export is available only after:

- Required decisions are resolved
- Blocking checks pass or are explicitly overridden
- The user approves the proof

The export package should include the final upload file, a report, and a record of warnings.
