# Bug journal

Why each bug got through, and what not to do again. The rules for fixing a bug are in AGENTS.md, "Tests and bugs".

- Every agent reads **Lessons** before planning, writing or reviewing code: `sed -n '/^## Lessons/,/^## Entries/p' BUGS.md`. **Entries** are read only when needed (`grep`).
- Lessons stay short, because every agent pays for them in tokens: one line each, merged when two say the same thing, removed when a lint rule or a test now enforces them.
- No secrets, email addresses, story text or other personal data here.

## Lessons

- L-1: A prompt must know what the code adds around the model output (for example the spoken kind word before a title).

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

### 2026-12-16: the kind word is heard twice («Сказка, сказка о ёжике»)
- Cause: the topics prompt did not say that the voicing puts «Сказка», «История» or «Факт» before the title (`audio-renderer/spoken-text.ts`).
- Why it got through: the two were written apart, and the doubling shows only in real generated audio.
- Do not: word a prompt without checking what the code adds around the model output (L-1).
- Guard: MANUAL CHECK REQUIRED. Suggest new topics with `topics-v2` and read the titles: none starts with «Сказка», «История», «Факт» or «Рассказ». Topics suggested before keep their old titles (owner, 2026-12-16: no code fix for them).
- Same mistake elsewhere: the story prompt already forbids a title and an introduction in the text.

### 2026-12-16: stories comment on their own mood («и в этом есть своя тишина»)
- Cause: not proven. The story prompt did not forbid a comment after a description, asked for a quieter and quieter ending and for returning images, and limited «тихо» but not «тишина».
- Why it got through: it shows only after listening to several real stories.
- Do not: ask a model for a mood without saying that details and pace create it, not words about it.
- Guard: MANUAL CHECK REQUIRED. Generate 3 to 5 stories with `story-v2` (paid) and look for such comments.
- Same mistake elsewhere: the topics prompt asks only for titles, so no such comment can appear there.
