# Repository Notes

PressReady is now intended to be maintained as a git repository.

## Local Repository

The working project folder is:

`C:\Users\aefre\OneDrive\bookapp`

The default branch should be `main`.

## Remote Repository

The GitHub remote is:

`https://github.com/MonasHieroglyphica/pressready`

The repository is currently public. The local `main` branch tracks `origin/main`.

The clone URL is:

```powershell
git clone https://github.com/MonasHieroglyphica/pressready.git
```

If the remote ever needs to be reconnected manually:

```powershell
git remote add origin https://github.com/MonasHieroglyphica/pressready.git
git push -u origin main
```

## Current Commit

The local repository was initialised on branch `main` with these initial commits:

- `f50a929 Initial PressReady prototype`
- `de96618 Document repository setup`

Because the repository lives inside OneDrive, the project folder itself should sync between devices where OneDrive is available. For robust software development, GitHub or another hosted git remote is still strongly recommended.

## Codex Handoff

See `CODEX_HANDOFF.md` in the repository root for the prompt and working rules to continue PressReady from another Codex instance.
