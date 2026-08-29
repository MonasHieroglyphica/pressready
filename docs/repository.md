# Repository Notes

PressReady is now intended to be maintained as a git repository.

## Local Repository

The working project folder is:

`C:\Users\aefre\OneDrive\bookapp`

The default branch should be `main`.

## Remote Repository

The preferred remote should be a private GitHub repository named:

`pressready`

Once the remote repository exists, connect it with:

```powershell
git remote add origin https://github.com/<owner>/pressready.git
git push -u origin main
```

Replace `<owner>` with the GitHub user or organisation that owns the repository.

## Current Commit

The local repository was initialised on branch `main` with the initial commit:

`f50a929 Initial PressReady prototype`

Because the repository lives inside OneDrive, the project folder itself should sync between devices where OneDrive is available. For robust software development, GitHub or another hosted git remote is still strongly recommended.

## Current Limitation

This environment does not currently have GitHub CLI installed and no GitHub token is available in the shell. A remote repository could not be created automatically from the command line during setup.
