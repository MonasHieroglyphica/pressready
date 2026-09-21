# Roadmap And Account Boundaries

Local-first React/TipTap, FastAPI and SQLite/files supersede the earlier Node.js backend proposal. This roadmap describes staged intent, not completed delivery.

1. **Local foundation:** preserve `app/`, finish desktop editor/guide/persistence/import integration and reproducible setup. Credible top-level chapter splitting and searchable local library basics exist; automated tests and runtime verification have passed. Final desktop UI testing continues. Use a non-synchronised data directory.
2. **Interior proofs:** extend verified PDF browser download and backend EPUBCheck coverage to complete revision/hash approval, failure recovery, accessibility and visual acceptance. No platform-ready claim follows from the existing passes.
3. **Assets and production:** add image generation, reviewed illustrations and cover concepts, then production cover dimensions/wrap/spine/bleed validation. Implement applicable PDF/X preflight and complete image/font/colour/binding/current publisher checks. Generation remains optional and separately consented.
4. **Specialist editions:** develop graphic-novel and fixed-layout outputs with page order, crop and readable embedded text; extend notes/reference handling, controlled footnote/endnote conversion, glossary and real edition-specific index pagination. Existing imported notes and section kinds do not establish full specialist production support.
5. **Research and work management:** research pricing by genre, format and market with dated comparable titles and cost assumptions. Expand the searchable library into work/edition status, performance, readable change logs and downloadable editions. Add sales dashboards only where authorised platform data is accessible; show unavailable data honestly.
6. **Optional AI:** not implemented. Define opt-in disclosure, payload minimisation, retention/residency and safe credentials. Suggestions require review; no background manuscript upload. Core local work remains account-free.
7. **Optional cloud and publishing:** Netlify frontend and Supabase accounts/database/storage are planned, not deployed. Develop multi-platform publication guidance and, where supported, submission integrations with secure credentials and explicit approval of destination, files, metadata and price. No publisher or cloud credentials are needed for local preparation.

PressReady uses open-source engine dependencies. This is not a roadmap to publish PressReady itself as open source or authorisation to select a public source licence. Review applicable dependency notices and distribution obligations for any separately approved distribution.

## Account Setup Boundaries

- Obtain explicit approval for provider, account owner, regions, costs, data categories and retention before provisioning.
- The owner completes sign-up, MFA, recovery and billing directly; never request passwords or recovery codes in documentation/chat.
- Design authentication, tenant-scoped access and server-side secret management. Privileged Supabase keys must never reach browser code, source control or logs.
- Specify a separate render-worker host/queue, quotas and cancellation. Netlify frontend plus Supabase is not a complete deployment of the existing FastAPI renderer.
- Validate audit, deletion, backup, export and local-to-cloud migration/rollback. Upload only explicitly selected data after consent.
- Test in an approved environment and obtain a separate deployment/launch decision. Account creation, configuration, deployment and launch are distinct approvals.

Publishing credentials must be stored through an approved secure mechanism and never requested in plain-text project documents, committed or embedded in the frontend. Users review the exact submission and approve each consequential publisher action; preparing a package does not authorise uploading or launching it. Platform API availability must be checked before promising automation. Collaboration and billing need separate specifications. This roadmap authorises no external mutation or credential collection.
