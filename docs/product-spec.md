# PressReady Product Spec

## Problem

Independent authors often have manuscripts in Word or plain text but do not have the production knowledge required to prepare files for Kindle Direct Publishing or IngramSpark. Existing tools often produce attractive-looking but unreliable proofs, leaving authors to discover formatting errors only after upload rejection or a bad print proof.

PressReady should reduce that risk by acting like a simple publishing guide with a serious preflight engine behind it.

## Target Users

- Independent authors publishing fiction or nonfiction
- Small presses preparing multiple titles
- Editors or book designers who want faster preflight checks
- Authors who have used simple formatting tools and were disappointed by the results

## Core Outcome

The user says what kind of book they want to make, uploads one or more manuscript files and assets, answers plain-English questions, reviews proposed changes, approves a draft proof, receives pricing guidance, and receives platform-specific or local files that are ready to check/upload or clearly marked as blocked with reasons.

## Non-Goals For MVP

- Full professional cover design
- Marketplace account integration
- Direct upload to KDP or IngramSpark
- Heavy collaborative editing
- AI rewriting of the manuscript content
- Replacing professional copyediting

## Core Workflow

1. Ask what the user wants to make in ordinary language.
2. Import one manuscript or several source documents.
3. Compile readable sources into one working manuscript.
4. Scan and classify content.
5. Clean text and formatting issues.
6. Review inferred book structure.
7. Review or create images, cover concepts, and decorative elements.
8. Build or confirm front matter.
9. Build or confirm back matter.
10. Generate table of contents and navigation.
11. Translate plain choices into platform settings.
12. Generate draft proof.
13. Run deep review.
14. Recommend a realistic launch price range.
15. Export local and platform files.
16. Guide the user through final platform publication, with human approval required.

## Simple UX Rule

The normal interface should not ask the user for production terms such as trim, bleed, gutter, PDF/X, EPUB navigation, or font embedding. The user should see ordinary choices such as paperback, hardback, ebook, colour illustrations, local PDF, and local EPUB. When the user asks what platform or format suits a book, PressReady should give a reasoned recommendation in plain English before applying any setting. Advanced production settings may exist, but they should not be the main path.

## Chat-Led Intake

The app should support a plain-English conversation where the user can describe the book, troubleshoot decisions, ask what platforms the book suits, and ask what to do next. The chat may eventually become the main interface, but the app should keep approval gates and visible checklists so the user can see what has been decided.

The chat should be able to interpret requests such as:

- "I have six Word files that should become an omnibus."
- "Make each file a separate part."
- "I want a paperback, Kindle ebook, and local PDF."
- "Use colour illustrations and help me create a cover."
- "What platforms would this book suit?"

The chat must present its interpretation back to the user before applying consequential settings.

## Multi-Document Input

PressReady should support several source documents for one work. Each source should keep:

- source filename
- source order
- intended role such as part, chapter, appendix, front matter, or back matter
- readable text status
- word count
- warnings

The user should be able to reorder sources before compilation. Generated reports and manifests should preserve the source list.

## Inclusive Output Scope

PressReady should not assume every book is a prose paperback. It should support plain-language requests for specialised works including:

- novels and memoirs
- illustrated non-fiction
- graphic novels, comics and manga-style books
- photo books and art books
- cookbooks
- children's books
- poetry
- academic or notes-heavy books
- workbooks and manuals
- large print editions
- local PDF/EPUB/web books
- audiobook or narration/script packages

Specialised outputs may need different checks and different production engines. If PressReady cannot yet generate a final file for a specialised format, it should say so plainly and still prepare the best draft proof, checklist, assets list and validation report it can.

## Visual Book Checks

For visual books, the app should check and ask about:

- page image order
- missing page images
- whether artwork can be cropped
- whether important art reaches the page edge
- text readability inside images, including captions, labels and speech bubbles
- image resolution for print and screen
- colour consistency and contrast
- image ownership, licence and credits
- cover image versus full print cover needs
- whether the ebook should be flexible text or fixed-page layout

## Work Dashboard

Each work should have a single dashboard showing:

- current status and next action
- manuscript/proof access
- selected formats and platforms
- image and cover state
- specialised output checks
- price advice
- local EPUB/PDF files
- platform packages
- changelog
- performance diagnostics when platform reporting is available

## Quality Gates

PressReady should stop final export when it detects serious issues, including:

- Missing book title
- No body chapters detected
- Broken heading hierarchy
- Missing or ambiguous copyright information
- Images below required print resolution
- Missing image rights or credit confirmation
- Unsupported or unembedded fonts in print output
- EPUB validation failure
- PDF preflight failure
- Invalid trim size or margin combination
- Unresolved author decisions

The user may override some warnings, but must explicitly acknowledge the likely consequence.

## Tone

The product should sound professional, direct, and calm. It should not shame the author or overpromise. It should explain what is wrong, why it matters, and what choices are available.

Example:

> This image is likely too low resolution for print at the selected trim size. You can replace it, mark it ebook-only, reduce its printed size, or continue with a print quality warning.

The user-facing version should be plainer:

> This image may print blurry. You can replace it, use it only in the ebook, make it smaller, or continue with a warning.
