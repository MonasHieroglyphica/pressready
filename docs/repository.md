# Repository Notes

Workspace: `C:\Users\aefre\OneDrive\bookapp`. The recorded remote is [MonasHieroglyphica/pressready](https://github.com/MonasHieroglyphica/pressready); inspect current Git configuration/status before drawing conclusions about synchronisation or hosted contents.

`client/` and `server/` contain the local-first implementation. Backend/frontend automated tests have passed; production-build desktop workflows passed. `app/` is the preserved static prototype; `samples/` contains existing fixtures. `scripts/` holds portable setup/runtime launchers, with exact dependencies in the existing locks. Downloaded/generated `.tools/` runtime state remains ignored, separate from versioned script source. See `verification.md` for verified scope.

Review and commit authorised PressReady changes at session close, then push to the existing remote as requested by the user; preserve concurrent work. No deployment is part of this phase. Private `.pressready/` runtime data is not source. Configure a non-synchronised library because this checkout is inside OneDrive; synchronisation is not a verified SQLite backup.

Open-source engine dependencies do not imply permission or a plan to publish PressReady itself as open source. Any project licence or public distribution decision is separate; applicable third-party notices and obligations still apply.
