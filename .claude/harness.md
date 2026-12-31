# Harness

- Harness by: Anton Bohachuk
- Version: 0.1.0
- Source: https://anton-bohachuk.dev/tools/harness/latest.md
- Changelog: https://anton-bohachuk.dev/tools/harness/changelog.md
- Installed: 2026-12-31
- Updated: never

The bootstrap was modelled on this repository, so nothing was generated from its templates: 0.1.0 is the version that later updates are compared against.

## Local deviations

Differences from the 0.1.0 template. An update must keep them.

- No `docs/` folder: `ARCHITECTURE.md`, `SECURITY.md` and `BUGS.md` are at the repository root.
- `MAP.md` stays as the owner's text map (AGENTS.md, "The project map"), although 0.1.0 dropped it.
- `AGENTS.md` and `ARCHITECTURE.md` are longer than the targets of about 200 and 300 lines.
- The procedure for fixing a bug is in `AGENTS.md` ("Tests and bugs") and `.claude/agent-brief.md`; `BUGS.md` holds only lessons and entries.
- `/feature` is `.claude/commands/feature.md`, not a skill (the template allows both).
- `CLAUDE.md` also carries a short note and the Nx managed block, besides the `@AGENTS.md` import.
