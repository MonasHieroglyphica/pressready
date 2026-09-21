# Formal Acceptance Checklist

Updated 2026-09-21. Backend/frontend automated tests, actual PDF browser download and backend EPUBCheck verification have passed; see `verification.md`. Production-build desktop workflows passed at 1536 x 1024 and 1280 x 900. Unchecked items below are broader acceptance requirements not yet individually signed off; passing a suite does not automatically satisfy every item. Record reviewer, date, exact working-tree state, environment, steps and outcome using `testing-guide.md`.

## Local And Content Gate

- [ ] LOC-01: Repository setup is reproducible, builds the frontend, reports missing dependencies and supports single-terminal startup at port 8878.
- [ ] LOC-02: Loopback-only operation and a private non-synchronised data directory are verified.
- [ ] LOC-03: Projects, originals, assets and history survive restart without loss.
- [ ] LOC-04: Stale/concurrent saves cannot silently overwrite work; recovery and history restore are tested.
- [ ] LOC-05: Consistent database/binary backup and crash/disk-full recovery are verified.
- [ ] UX-01: Desktop manuscript-centred navigation, contextual questions and edition workflows are usable.
- [ ] UX-02: Originals/provenance remain intact; unsupported DOCX/PDF/image content is reported accurately.
- [ ] UX-03: Editor round-trips tables, images, notes, captions, links and identifiers without silent loss.
- [ ] UX-04: Questions remain content-specific; stale answers and deferred decisions cannot silently alter or approve content.
- [ ] UX-05: Save, error, busy, undo and recovery states survive switching/reopening as intended.
- [ ] UX-06: Keyboard, screen-reader and desktop-window checks show usable controls without overlap within the desktop-only scope.

## Interior Proof Gate

- [x] PRF-01: Actual fixture PDFs rendered; geometry, fonts and an illustrated page were inspected. Arbitrary manuscript acceptance remains separate.
- [x] PRF-02: Actual fixture EPUBs passed EPUBCheck 5.4.0; the final report contains no errors or warnings.
- [ ] PRF-03: Missing/failed/timed-out engines or validators produce blockers, not misleading success.
- [x] PRF-04: Proof revision/edition and file hashes match; altered/missing output rejection is tested.
- [x] PRF-05: Technical errors and stale revisions prevent approval/current approved download in the tests.
- [x] PRF-06: Draft access is distinct from approval; editing requires a new proof.
- [ ] PRF-07: Pagination, navigation, tables, notes and image placement receive actual output review.
- [x] PRF-08: Approved proofs retain `finalUploadReady: false` and platform limitations.

## Security And Dependencies Gate

- [ ] SEC-01: Local client/origin/host restrictions and no public exposure are verified.
- [ ] SEC-02: Sanitisation, archive limits, path containment, cross-book assets and renderer fetch restrictions are tested.
- [ ] SEC-03: Offline/no-egress behaviour is observed; credentials and AI are not required locally.
- [ ] SEC-04: Private-data handling, OneDrive risk and actual OS access controls are reviewed.
- [ ] DEP-01: Open-source component notices and dependency/font/sample/asset usage or redistribution obligations are reviewed; no public source release is assumed.
- [ ] DEP-02: Reproducible setup, contribution boundaries and recovery documentation are ready for the intended distribution.

## Final Submission Gate: Blocked

- [ ] PUB-01: Ebook and print covers are supplied/produced and independently validated.
- [ ] PUB-02: Applicable PDF/X generation and independent conformance/preflight are implemented and evidenced.
- [ ] PUB-03: Current official KDP/IngramSpark rules are versioned and tested for each product.
- [ ] PUB-04: Bleed, gutters, binding/page counts, colour, metadata and final imagery meet applicable checks.
- [ ] PUB-05: Platform/reader preview and required physical proof review are recorded for exact outputs.
- [ ] PUB-06: Human submission approval records caveats without promising 100% compliance or acceptance.

## Future Cloud And AI Gate

- [ ] FUT-01: Separate approval precedes Netlify/Supabase accounts, region/cost/retention decisions and provisioning.
- [ ] FUT-02: Hosted authentication, tenant isolation, storage, workers, quotas, secrets and rollback pass testing before deployment.
- [ ] FUT-03: Upload is opt-in; local operation remains independent of accounts.
- [ ] FUT-04: Optional AI has approved data handling, explicit consent and reversible reviewed suggestions.

## Planned Product Gates

- [ ] PLN-01: Image generation and cover preparation support reviewed assets, rights/credits and independently validated edition output.
- [ ] PLN-02: Pricing research cites dated comparisons by genre, format and market; final prices require author approval.
- [ ] PLN-03: Multi-platform submission uses secure credentials and explicit approval of destination, files, metadata and price before each consequential write.
- [ ] PLN-04: Searchable library provides work/edition status, performance, change logs and downloadable editions with provenance.
- [ ] PLN-05: Sales dashboards use authorised accessible data and distinguish unavailable data from zero activity.
- [ ] PLN-06: Graphic-novel/fixed-layout output validates reading order, artwork, crop, bleed and embedded-text readability.
- [ ] PLN-07: Notes conversion, reference links and index pagination are verified for each edition without invented content.

Sign-off: automated checks and specified PDF/EPUB verification passed; production-build desktop workflows passed. Broader local/interior-proof and security acceptance await sign-off. Final submission remains blocked; cloud, optional AI and the listed product extensions remain planned, not deployed or implemented in full.
