# Agent brief

Read this file first. It replaces reading AGENTS.md, ARCHITECTURE.md and SECURITY.md from top to bottom, which costs about 22k tokens per agent. The sources stay authoritative: if this brief and a source disagree, the source wins, and you say so in your report. When you change a rule in AGENTS.md, change the matching line here.

## How to read the long documents

1. List the headings: `grep -n '^## \|^### ' ARCHITECTURE.md` (11 lines).
2. Read only the sections you need: `sed -n '<first>,<last>p' ARCHITECTURE.md`.
3. List the open problems with `sed -n '/^## 11\./,$p' ARCHITECTURE.md | grep '^[0-9]*\. \*\*' | cut -c1-90`. Never read all of section 11 unless the task touches it.
4. `SECURITY.md`: read the threat table and the checklist only when the task touches keys, auth, data access, storage, internal endpoints, prompts or the microphone.
5. Never print a whole file, a long log or a full diff. Use `grep`, `sed -n`, `head`, `tail`, `git diff --stat` and `git diff -- <path>`.

| Topic | Where |
|---|---|
| The owner's short map of modules, invariants and decisions (planner and architect read it) | MAP.md |
| Layers, tags, imports | ARCHITECTURE.md section 3 |
| API, database, local stack, TLS | section 4 |
| Tables and ownership | section 5 |
| Jobs and generation, the user-facing queue API, `POST /api/listens`, `/queue/continue` and `/queue/rebuild`; the definition of heard | section 6 |
| Mobile app, styling, session on the device, the stories player ("The stories player", "The end of the night"), the heard marks, the «Темы»/«Замена» filter chips and the ⋯ menu of the queue ("Heard stories, the filters…") | section 7 |
| Auth | section 8 |
| Look and copy | section 9 |
| Rejected and deferred ideas | section 10 |
| Open problems (not yours to decide); items 14 and 33 cover listens and the limits of continue and rebuild; 34 and 35 are the owner's thoughts, not decisions | section 11 |

## Rules in one line each (source: AGENTS.md)

Architecture:
1. `apps/mobile` and `apps/api` import only `packages/contracts`, never each other. `packages/contracts` imports only `zod`. Before changing it, read `packages/contracts/README.md` (layout and dependency rules). Before creating or moving any file in `apps/api/src/app` (one new file in an existing folder included), read `apps/api/README.md`, "Inside a folder". In every project a new concept or use case gets its own folder with its code and specs; never add it flat next to other logic (the short check is AGENTS.md "Layout: where a new file goes"). Before adding or moving a shared mobile component, read `apps/mobile/src/ui/README.md`. Before moving mobile feature files or adding an import between features, read `apps/mobile/src/features/README.md`. Before adding a query or a mutation hook, or any file to `apps/mobile/src/api`, read `apps/mobile/src/api/README.md`: it holds only what more than one part of the app needs.
2. Paid or secret-bearing SDKs (`@anthropic-ai/sdk`, the TTS SDK, the Supabase service-role client) only inside their adapter in `apps/api` (the service-role client: the storage service and the auth admin adapter; `architecture.spec.ts` checks the `@supabase/supabase-js` import).
3. Prisma Migrate owns the schema. No manual changes. No foreign keys into `auth`.
4. Story content has no owner column. Per-user state lives in the per-user tables. A listen outcome is derived, never stored. User intent and generation health are separate enums.
5. A story is generated whole: one LLM call, one TTS request, one audio file. No chunking, no ffmpeg.
6. Background work only through Cloud Tasks and Cloud Scheduler. No fire-and-forget after the response, no Redis, no BullMQ.
7. Only libraries named in ARCHITECTURE.md. A new dependency needs the owner's approval first.
8. UI is dark-only, no pure white, Russian copy in one strings module, one primary action per screen.
9. Anything under "Known open problems" is the owner's decision: stop and ask.
10. Nothing that costs money starts on its own: `write_story` and `render_audio` are created only by an explicit action of the person (main button, «Создать сейчас», «Повторить»), never by onboarding, the top-up, queue edits or a tap on a topic. Only `suggest_topics` is automatic. 20 generations per person per rolling 24 hours, checked on the server under the `users` row lock (ARCHITECTURE.md section 6, "Generation is explicit"). The queue edits (add, replace, «Другая история») and `GET /api/topics` create no job. `POST /api/queue/collect` («Собрать подборку», a tap) and `POST /api/queue/continue` (the tap during the waves in the player) create only `suggest_topics`, within 5 per 24 hours; `POST /api/queue/rebuild` («Пересобрать очередь», a tap) does the same and replaces the whole queue; `POST /api/listens` creates no job and no longer touches the queue. `architecture.spec.ts` enforces where story job payloads and the `users` row lock (`lockUserRow`) may be written; on the client `features/today/queue-rule-10.spec.ts` limits where the generate, collect and rebuild mutations may be named (the queries module and screen or menu components; a text scan; it cannot see an effect inside a component).

Security:
1. Provider keys only on the server (Secret Manager, or a git-ignored env file locally). Never in the mobile app, contracts, logs, prompts or error responses.
2. The user id comes only from a verified Supabase JWT, never from body, query or headers. Every user-data query is scoped by it.
3. Every table has RLS on and no policies. The app never queries tables directly. Buckets are private; the app gets short-lived signed URLs from the API.
4. Every `/internal/*` endpoint verifies a Google OIDC token (audience and service account). A user JWT is refused. (Only exception: `JOB_QUEUE=local` for development, refused in production and on Cloud Run; SECURITY.md rule 4.)
5. Every boundary crossing (request, response, structured LLM output) goes through a Zod schema from `packages/contracts`. No `any` at a boundary.
6. Microphone audio never leaves the device.
7. User topic text is untrusted data, never put into system instructions. LLM output is plain text, never executed or used to pick tools or URLs.
8. The database stores storage paths, never signed URLs.
9. No secrets, tokens, emails or story text in logs.
10. Text a person typed, and stories made from it, are never shown to anyone else; reuse only topics with no `requested` `user_topics` row.

## Slices and reviewability (source: AGENTS.md, "Slices and reviewability")

1. Every feature is cut into vertical slices (data, API, UI). Target up to 8 significant files per slice; ceiling 10 to 12 files or about 400 changed lines of logic. The real test: the owner can read the change in one sitting.
2. Not counted: styles, pure boilerplate, generated files, lockfile, snapshots, mass trivial renames, tests (name them in the report), `.md` documents. Always counted: migrations and core files.
3. Over the ceiling: stop and cut BEFORE writing code, or justify and ask the owner. Cut along meaning; every slice leaves typecheck and unit tests green. No mechanical "10 files here, the rest next".
4. No code before a plan: files to touch, one line each (what and why), marked `core` or `boilerplate`; the owner approves.
5. After each slice, a report in Russian: was, is now, why; reading order; the 1 to 3 files with logic or risk; files that can be skimmed. Also "MAP.md: update needed, yes or no, and why".
6. One slice, one commit; the slice's own doc changes go in the same commit. The owner commits unless they wrote "commit the slices yourself".
7. Core (= risk tier `high`): `apps/api/prisma/**`; `apps/api/src/app/{platform/auth,platform/config,providers,internal,preferences/users,preferences/me,preferences/onboarding,preferences/story-styles}/**`; the generation start and limits (`queue/generate/**`, `platform/prisma/lock-user-row/**`, `generation/**` with the limits, the job records and the prompts) and the client generate, collect and rebuild mutations; `packages/contracts/src/**`; `architecture.spec.ts`, `queue-rule-10.spec.ts`, the boundary rules in `eslint.config.mjs`; `apps/mobile/src/features/auth/**` and the auth header in `apps/mobile/src/api`; `features/player/engine/night-engine.ts` and `player-machine.ts`; a new dependency, `app.json`, `eas.json`; `AGENTS.md`, `ARCHITECTURE.md`, `SECURITY.md`, `MAP.md`, `.claude/**`. Core: small slices, explain in detail. Boilerplate (`ui`, `theme`, `strings.ts`, screen layout, presentational components) is `low`: short diff, minimal review.
8. `MAP.md` (at most 180 lines) is the owner's map. Update it only for a new module or boundary, a new invariant, or an architectural decision made or changed; delete what is stale. Planner and architect read it; other agents need not.

When you change one of these lines, change AGENTS.md too.

## Acceptance criteria (source: AGENTS.md, "Acceptance criteria")

1. Every plan opens with numbered criteria (`AC-1`…), as many as the request really has, never padded: observable behaviour, each with a check (`test`, `command`, `code`, `manual`) and the slice that closes it. The owner approves them with the plan; after that they change only with the owner.
2. Three statuses, no others: `PASS` (only with evidence: spec and test name, command result line, or `file:line` for `code`), `FAIL`, `MANUAL CHECK REQUIRED` (in Russian reports «требуется мануальная проверка»).
3. What only a device or a real external service can show is `MANUAL CHECK REQUIRED`, never `PASS` by reading the code. A criterion with an automatic part and a manual part is split in two.
4. A feature with a `FAIL` or an unfinished manual check is not reported as accepted.

## Tests and bugs (source: AGENTS.md, "Tests and bugs")

Before planning, writing or reviewing code read the lessons of past bugs: `sed -n '/^## Lessons/,/^## Entries/p' BUGS.md`.

1. Test behaviour (a criterion, a rule, a bug, logic that can go wrong), not getters, constants, copy, styles or wiring. No target number and no coverage target.
2. A test must be able to fail; for a guard of a rule, break the code, see red, restore it.
3. One behaviour, one level: do not repeat in mocks what an int-spec proves. Check results, not calls, unless the call is the behaviour.
4. No imitation tests for what only a device or a real service shows: `MANUAL CHECK REQUIRED`.
5. A bug (wrong behaviour in committed code): test of the correct behaviour first, see it fail for the right reason, fix, see it pass, search for the same mistake elsewhere (report, do not fix unasked), add a `BUGS.md` entry in the same commit.

## Working rules

- Language: code, comments, commit messages and docs in English; user-facing copy in Russian. TypeScript strict.
- Run tasks as `npx nx <target> <project> --outputStyle=static` and filter the output to the result lines (`| grep -E "Tests:|error|✖|Successfully|Failed"`). Never guess a flag: check `--help` once. Do not add `--skip-nx-cache` unless a cached result is suspect.
- Check the current documentation before writing setup code for a dependency, and for a native Expo module read the native signature in `node_modules/<pkg>` as well as its types. Pin exact versions.
- Nothing is done because it looks right. Pass or fail output is the only evidence.
- Do not commit unless the owner asks. Commit types: chore, feat, docs, build, refactor.
- Screen designs: the source of truth is a claude.ai artifact; `design/` (git-ignored) is its local copy, one file per screen or flow (table in ARCHITECTURE.md section 9). The main session pulls it first (AGENTS.md, "Source design"); subagents cannot reach the artifact, so they read `design/` and say so if they were not told it is fresh. If it is missing, stop; never invent a design. It contains mistakes: there are NO series of stories ("Продолжить серию" is a designer's error; ARCHITECTURE.md section 10). Anything in a design that the architecture lacks is a question for the owner, not a requirement.

## Open problems today (run the command in step 3 for the current list)

Which audio library the stories player keeps (it is built on expo-audio with the config plugin (microphone off) and a lock-screen control for each story player, decided 2026-11-03 and untested on a device; continuing the night from the lock screen is deferred), TTS provider, background audio on iOS, the Prisma CLI's unverified TLS, rotation of the pinned Supabase CA, the Cloud Tasks queue, the Scheduler and the production deployment (job chaining, stuck jobs and double delivery are decided in cycle 3b-1; the handlers and the trigger after onboarding are done in cycle 3b-2; the Scheduler sweep runs every 10 minutes, owner 2026-11-06), duplicate listens (and a listen lost to a kill), the open conditions of account deletion (item 15: a `requested` topic must stay unreachable after its author is deleted), shutdown hooks, rating placement, orphaned audio, packaging of the built API, quotas and cost control, sign-in providers, email confirmation and account enumeration, session edge cases (item 27), who refills the queue (onboarding, the button «Собрать подборку» and the tap during the waves are the triggers today; the automatic refill is open), how the app learns when everything is ready (item 30), two people with one topic and different voices (item 31), how the app learns the allowance (item 32).
