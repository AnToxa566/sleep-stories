# Bug journal

Why each bug got through, and what not to do again. The rules for fixing a bug are in AGENTS.md, "Tests and bugs".

- Every agent reads **Lessons** before planning, writing or reviewing code: `sed -n '/^## Lessons/,/^## Entries/p' BUGS.md`. **Entries** are read only when needed (`grep`).
- Lessons stay short, because every agent pays for them in tokens: one line each, merged when two say the same thing, removed when a lint rule or a test now enforces them.
- No secrets, email addresses, story text or other personal data here.

## Lessons

None yet.

## Entries

Newest first. Copy this template:

```
### YYYY-MM-DD: <symptom in one line>
- Cause: <what was wrong in the code>
- Why it got through: <the missing test, check, rule or context>
- Do not: <what to avoid, so the same mistake does not appear elsewhere; add it to Lessons as L-<n>>
- Guard: <spec and test name, or the manual check steps>
- Same mistake elsewhere: <where it was searched, what was found>
```
