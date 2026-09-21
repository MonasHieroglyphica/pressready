# Platform Validation Boundaries

This is a gap register, not current KDP/IngramSpark submission guidance. Current platform-rule research and final submission validation remain outstanding. Numerical rules must be checked against official guidance for the exact product before implementation/submission.

The legacy ruleset records an earlier 2026-08-02 review. That historical date does not establish current validity or imply those rules are implemented in the new backend.

| Area | Present in source | Missing final-readiness evidence/capability |
| --- | --- | --- |
| EPUB | Packaging and backend independent EPUBCheck verification passed | Current platform checks, validation of each new output, reader/preview and accessibility review |
| PDF interior | WeasyPrint, basic pypdf checks and actual PDF browser download verified | Complete preflight, appropriate gutter/bleed/binding rules and physical proof review |
| PDF/X | No certified conformance implementation | Applicable conformance target, output-intent/colour handling and independent validation |
| Covers | No complete production cover engine | Ebook cover and print wrap/spine/bleed/barcode validation as applicable |
| Images | Private references and approximate resolution checks | Final placement, crop, colour, rights and edition-specific verification |
| Platform catalogue | Destination, format and page-size choices | Current authoritative support matrix and rules |

**Covers, PDF/X and current platform validation are missing final-submission blockers.** Do not assume every platform requires the same PDF/X variant; applicability must be researched. EPUBCheck success and PDF readability do not guarantee publisher acceptance.

Future rules must record identifier, product scope, official source URL, review/source dates, version, applicability, severity and automated/manual evidence. Preserve unknown/unperformed states; never turn missing evidence into a pass. Record engine versions, project revision and output hash.

Technical errors block proof approval; warnings do not confer compliance. Draft access differs from approval, and approved proof download differs from a final upload package. Retain `finalUploadReady: false`. Never advertise 100% KDP/IngramSpark compliance or guaranteed acceptance.
