# Platform Requirements

This document records the platform-specific assumptions PressReady should validate against. Requirements can change, so these checks must be versioned and periodically reviewed against official KDP and IngramSpark documentation.

## KDP Ebook

Likely outputs:

- EPUB
- DOCX, where appropriate
- KPF workflow support later

Checks:

- Valid ebook navigation
- Working table of contents
- No print-only layout assumptions
- Images optimized for ebook
- Links checked
- Front matter and back matter ordered sensibly
- No hidden Word artifacts

## KDP Print

Likely output:

- Print-ready interior PDF

Checks:

- Correct trim size
- Correct margins and gutter
- Page count compatible with selected format
- Embedded fonts
- No low-resolution images
- No text outside safe area
- Bleed handled correctly where required
- Blank pages intentional
- Page numbering correct

## IngramSpark Ebook

Likely output:

- EPUB 3

Checks:

- EPUB 3 validity
- Navigation document present
- Cover image supplied separately where required
- Metadata complete
- Image references valid
- Accessibility fields considered

## IngramSpark Print

Likely output:

- Print-ready PDF, with PDF/X compliance target where appropriate

Checks:

- Trim size matches product setup
- Interior PDF has correct page size
- Fonts embedded
- Images suitable for print
- Bleed and margins correct
- Color handling appropriate for interior type
- Page count and binding constraints satisfied
- No crop marks unless specifically required

## Validation Tooling Candidates

- EPUBCheck for EPUB validation
- PDF preflight tooling for PDF/X, fonts, trim, bleed, and image resolution
- DOCX parser for manuscript structure
- HTML/CSS layout engine for EPUB and print generation
- Image processing library for DPI, dimensions, and color checks

## Policy

PressReady should prefer official platform guidance over assumptions. If a requirement is uncertain, the app should label the check as advisory rather than definitive.

## Current Prototype Rules

As of 2026-08-02, the prototype contains a small versioned rules engine in `app/app.js`.

It checks:

- Platform: KDP or IngramSpark
- Format: ebook, paperback, or hardcover
- Trim size
- Bleed or no bleed
- Interior type
- Ebook layout
- Required output assets
- Estimated page count
- KDP inside margin guidance by page count
- KDP bleed sizing guidance
- IngramSpark ebook EPUB/JPG requirements
- Print image review blockers

It can now produce a basic EPUB 3 package and print-layout HTML source. It does not yet run EPUBCheck, produce print-ready PDF, produce PDF/X output, preflight PDF files, or validate cover files. These must be implemented before PressReady can truthfully claim upload-ready export.
