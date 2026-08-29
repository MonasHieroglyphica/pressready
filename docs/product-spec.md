# PressReady Product Spec

## Problem

Independent authors often have manuscripts in Word or plain text but do not have the production knowledge required to prepare files for Kindle Direct Publishing or IngramSpark. Existing tools often produce attractive-looking but unreliable proofs, leaving authors to discover formatting errors only after upload rejection or a bad print proof.

PressReady should reduce that risk by acting like a preflight and production assistant.

## Target Users

- Independent authors publishing fiction or nonfiction
- Small presses preparing multiple titles
- Editors or book designers who want faster preflight checks
- Authors who have used simple formatting tools and were disappointed by the results

## Core Outcome

The user uploads a manuscript, answers structured questions, reviews proposed changes, and receives platform-specific files that are ready to upload or clearly marked as blocked with reasons.

## Non-Goals For MVP

- Full cover design
- Marketplace account integration
- Direct upload to KDP or IngramSpark
- Heavy collaborative editing
- AI rewriting of the manuscript content
- Replacing professional copyediting

## Core Workflow

1. Import manuscript.
2. Scan and classify content.
3. Clean text and formatting issues.
4. Review inferred book structure.
5. Build or confirm front matter.
6. Build or confirm back matter.
7. Review images and assets.
8. Generate table of contents and navigation.
9. Select platform preset.
10. Generate internal proof.
11. Validate proof.
12. Export final upload package.

## Quality Gates

PressReady should stop final export when it detects serious issues, including:

- Missing book title
- No body chapters detected
- Broken heading hierarchy
- Missing or ambiguous copyright information
- Images below required print resolution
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
