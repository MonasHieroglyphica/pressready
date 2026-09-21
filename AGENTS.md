# PressReady Working Instructions

- Read the README, handoff and relevant specifications; verify claims against current code.
- Keep changes scoped to the user's request and coordinate file ownership when working in parallel.
- Preserve concurrent and untracked work. Preserve `app/` as the legacy prototype.
- Keep the desktop-only experience content-first: manuscript central, contextual questions alongside it. Do not introduce mobile acceptance requirements. The guide is deterministic; optional AI is not implemented.
- Preserve original files, deliberate prose and author decisions. Never silently rewrite ambiguous content.
- Keep the backend on loopback; do not add public bindings, tunnels, cloud services or credentials.
- Use a non-synchronised private `PRESSREADY_DATA_DIR`. OneDrive may sync the default repository-relative library independently of the application.
- Never commit private manuscripts, SQLite libraries, generated private proofs or secrets.
- Technical errors cannot be waived by warning acknowledgement. Keep revision/hash-bound proof approval.
- No 100% KDP/IngramSpark compliance claims. Covers, PDF/X and current platform validation are missing submission blockers; retain `finalUploadReady: false` until separately approved implementation and evidence justify a change.
- Netlify/Supabase, accounts and optional AI are future scope, not deployed or implemented services.
- The user requested that this implementation be committed and pushed for continuation on other devices. At session close, inspect the diff and tests, commit the authorised PressReady changes and push to the existing remote. Never commit secrets or unrelated work. Deployment, account creation and actual publication remain separate approval gates.
- Keep verification current. Separate automated execution, browser QA and external publishing validation. Keep test totals and limitations in dated verification records, not general specifications.
- Open-source refers to component/engine dependencies, not authorisation for a public PressReady source release or licence decision. Honour dependency obligations without assuming a release plan.
- Preserve the full planned product goals in the specification, clearly distinguished from implemented behaviour and authorised external actions.
