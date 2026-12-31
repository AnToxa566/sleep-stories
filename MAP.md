# Project map

A short text map for the owner: which modules exist, what each is for, which invariants must not break, and why the key decisions were made. It is an index, not a copy: the reasoning lives in [ARCHITECTURE.md](ARCHITECTURE.md) and the threat model in [SECURITY.md](SECURITY.md). Rules are named by number: "A-n" is Architecture rule n and "S-n" is Security rule n in [AGENTS.md](AGENTS.md); "§n" is a section of ARCHITECTURE.md.

Update this file only when a module or boundary appears, an invariant is added, or an architectural decision is made or changed (AGENTS.md, "The project map"). Keep it at 180 lines or fewer and delete what is out of date. Last reviewed: 2026-11-05.

## 1. The system in five lines

- A phone app plays a queue of short Russian stories so a person can fall asleep (§1).
- The app talks to exactly two things: the API (with the user's JWT) and Supabase Auth (to sign in). It never reads tables and never holds a provider key (§2, S-1, S-3).
- The API (NestJS on Cloud Run) owns authorization, the database (Prisma on Supabase Postgres), the queue and the generation pipeline (§4).
- Stories are made by background jobs (Cloud Tasks) calling an LLM, then a TTS provider, then storing one audio file (§6).
- Nothing that costs money starts on its own: a person starts it, within 20 generations per rolling 24 hours (A-10, §6 "Generation is explicit").

## 2. Modules and who may import whom (§3)

| Module | Responsible for | May import |
|---|---|---|
| `packages/contracts` | Zod schemas and types for every boundary: request and response bodies, job payloads, structured LLM output | only `zod` |
| `apps/api` | Everything with a key, a user id or a table | `contracts` |
| `apps/mobile` | Screens, navigation, local state, audio playback | `contracts` |

The apps never import each other (A-1). Contracts stay framework-free: no React Native, Nest or Prisma.

Inside `contracts` the folders follow the domain (`common`, `preferences`, `queue`, `topics`, `listens`). `server` holds what the app and the API do not exchange, and no other folder imports from it. Layout and dependency rules: [packages/contracts/README.md](packages/contracts/README.md).

## 3. API modules (`apps/api/src/app`, §4 to §6)

Dependencies go one way and lint enforces them; the table of who may import whom is in [apps/api/README.md](apps/api/README.md).

| Folder | Responsible for |
|---|---|
| `preferences` | The person and their settings: `/me`, onboarding, the `users` row, interests, voices with signed sample URLs |
| `listens` | One listen report per story and the rule of a heard story; never changes the queue (§6) |
| `generation` | Limits, job records, the start plan, story state, and the content services (topic suggester, story writer, audio renderer) with the prompts |
| `topics` | The «Темы» list, what a person may be offered, topics on request |
| `queue` | The night queue: read, edit, reorder, add, replace, top-up, rebuild, continue, the explicit start of generation (§6 "The user-facing queue API") |
| `internal` | `/internal/*`: Google OIDC only, the job runner, the sweeper and the three handlers (S-4, §6 "How jobs run") |
| `providers` | The only place that touches paid or secret SDKs: LLM, TTS, storage, auth admin, job queue (A-2, §4) |
| `platform` | Technical base: the deny-by-default JWT guard, the user id only from the verified token (S-2, §8); Zod-checked env that fails at boot; the Prisma service, TLS pinning, `lockUserRow` (the one place that locks the `users` row); response validation that fails closed and one error body shape (S-5) |

## 3b. Deployment scripts (`infra/`, §12)

| Piece | Responsible for |
|---|---|
| `infra/*.sh`, `infra/README.md` | Bash scripts for Google Cloud, with the runbook: foundation (`bootstrap.sh`, `set-secret.sh`), image and deploy (`push-image.sh`, `deploy.sh`), live checks (`smoke.sh`), alerts and a budget (`alerts.sh`). Every `gcloud` call goes through one wrapper (`lib.sh`); `DRY_RUN=1` prints and runs nothing; `check.sh` is the offline check. Checked offline; first run by the owner on 2026-11-07 (deployment reported working) |

## 3c. Android release (`apps/mobile/release`, §12)

| Piece | Responsible for |
|---|---|
| `apps/mobile/release/*.sh`, `README.md` | Bash scripts for the release APK, with the runbook for a web developer: `create-key.sh` (the key, once), `build-release.sh` (build on this Mac, sign after the build, verify, record), `verify-apk.sh` (signature, permissions, manifest, bundle scan), `check.sh` (offline check). The key lives OUTSIDE the repository, in `~/sleep-stories-keys`. Checked offline and by one real build with a throwaway key; the owner has not made the real key or APK yet |

## 4. Mobile modules (`apps/mobile/src`, §7 to §9)

| Folder | Responsible for |
|---|---|
| `app` | Expo Router routes (tabs «Сегодня», «Темы», «Библиотека», «Настройки»; stack «Замена», «Рассказчик», «Интересы», «Стили», player) |
| `features/auth`, `features/gate` | Encrypted persistent session; where a person is sent after launch (§8) |
| `features/onboarding` | Three steps: voice, interests, styles |
| `features/today`, `features/topics` | The queue screen and the topic lists, filters, menus |
| `features/library` | «Библиотека»: the heard stories in groups by the phone's calendar date (`GET /api/topics/heard`; the list reads only; its menu adds to or removes from the queue and unmarks, through the existing hooks, no playing; the rows and the menu sheet come from `topics`; §7 «Библиотека») |
| `features/player` | The night player: modes, listen reports, the lock-screen control (§7 "The stories player") |
| `features/settings` | «Настройки»: shows the person's choices, email and allowance (with a sheet that says when spent generations return); «Удалить аккаунт» (the typed email is checked in the app only; `DELETE /api/me`, then sign-out, nothing read in between); of the rest only «Выйти» and the changes of the narrator («Рассказчик», `PUT /api/me/voice`), the interests («Интересы», `PUT /api/me/interests`) and the styles («Стили», `PUT /api/me/styles`) work (§7) |
| `api`, `config` | The API client, the reads and cache keys several features share (what one feature alone uses lives in it), and public config (Supabase URL and publishable key only) |
| `ui`, `theme`, `strings.ts` | Dark-only look, no pure white; all Russian copy in one module (A-8, §9) |
| `format` | Pure formatting of numbers and clock times for Russian copy |

Lint keeps two directions: `ui` knows no feature ([ui/README.md](apps/mobile/src/ui/README.md)); a feature (`settings` too: its route hands it the allowance from `today`) imports no other feature except `auth`, and `today` and `library` also `topics` ([features/README.md](apps/mobile/src/features/README.md)).

## 5. Invariants (do not break; the text is in AGENTS.md)

- **Money:** story jobs only from an explicit action, under the `users` row lock, 20 per 24 hours (A-10). Guarded by `architecture.spec.ts` and `queue-rule-10.spec.ts`.
- **Keys and identity:** keys only on the server; the user id only from the JWT (S-1, S-2).
- **Data access:** RLS on every table with no policies; private buckets; signed URLs per request, paths in the database (S-3, S-8).
- **Content vs per-user state:** `topics`, `stories`, `story_audio` have no owner; the listen outcome is derived, never stored (A-4).
- **Privacy of typed text:** what a person typed is never shown to anyone else; only system-proposed topics are reused (S-10).
- **Boundaries:** every crossing goes through a Zod schema (S-5); user text never enters system prompts; model output is never executed (S-7).
- **Queue:** it changes only by the person's own actions; a failed job leaves the item and shows the failed state (§6).

## 6. Key decisions and why

| Decision | Why (one line) | Where |
|---|---|---|
| All data through the API; RLS on, no policies | One authorization layer, written in TypeScript; costs no direct Supabase queries from the app | §4 |
| Prisma Migrate owns the schema; Supabase is only the host | One place defines the schema and gives a typed client; `auth` schema stays Supabase's | §4 |
| Content separate from per-user state | A story made for one person can be offered to another with no migration | §5 |
| The queue references topics, not stories | A topic can be queued before its story exists | §5 |
| User intent and job health are separate axes | Merging them into one enum makes states ambiguous | §5 |
| A story is generated whole (one LLM call, one TTS request, one file) | Stories are short; no chunking or ffmpeg is needed | §4 |
| Background work only through Cloud Tasks | Cloud Run throttles background CPU; Cloud Tasks gives retries without Redis | §4, §10 |
| Generation is explicit and capped | The audio is the expensive stage; the owner decided on 2026-10-31 that nothing is generated on its own | §6 |
| The library groups heard stories by the phone's calendar date, on the client | The server sends a time and an order; «today» is the phone's day (owner, 2026-12-27) | §7 «Библиотека» |
| Topics can be asked for, within the shared suggestion cap | «Подобрать темы» on «Темы» (owner, 2026-11-22); new topics join the list only, never the queue, and the person sees the cap | §6 "Topics on request" |
| Provider adapters set `maxRetries: 0`, forward no error text | Cloud Tasks owns retries; an SDK error can echo the request | §4 |
| Stories are reused across people only if system-proposed | Typed text is private by construction | §6, S-10 |
| Account deletion keeps all content and the `failed` jobs | Nobody can reach the private content; a failed job keeps a broken topic from being offered again | §5 "Deleting an account" |
| Dark-only UI, plain `StyleSheet` with a tokens file | No extra dependency; one place for the palette | §7, §9 |
| No microphone; a touch continues the night, the screen stays on and dims | The background-audio spike showed the microphone path is not workable | §7, §10 |
| Encrypted persistent session on the device | The session survives restarts without keeping a token in plain storage | §8 |
| `expo-audio` for the player, with a lock-screen control per story | Chosen 2026-11-03; the long-run library is still the owner's choice | §7, §11 item 1 |
| Alerts and a budget do not stop spending; the Google Cloud ceiling is `--max-instances=1` | A Google Cloud budget only sends email; provider spend is bounded only by the vendor limits and the 5-per-day allowance. Two log alerts (enqueue failed, Scheduler sweep failed) cover the failures nobody would see; vendor limits are set by hand | §12 |
| Private, Android-only, one user in practice; cheapest option everywhere (Cloud Run scale-to-zero, one instance, europe-west1; Supabase Free; local APK builds; deploy and migrate by a button) | The app is made for the owner's wife; scale problems are solved when they appear | §12 |
| The release APK is signed after the Gradle build; the key stays outside the repository and is the app's identity | The generated `android/` folder is git-ignored and signs release with the debug key; an update installs only if signed with the same key, so losing the key or password means uninstall and sign in again. Password in the password manager; the key folder on a cloud drive and a USB stick, kept apart from the password, copied again after each release | §12 |

## 7. Not decided and not built

Open problems are the owner's decisions; stop and ask (A-9, §11). Deferred and rejected ideas are in §10 (series of stories, mood filters, Sentry, Redis, SQLite, microphone). Not built yet: CI, password reset, email confirmation, Google sign-in, ratings, the story menu of «Библиотека», the typed-topics field. The production deployment (`infra/`: Cloud Run, the Cloud Tasks queue, the Scheduler job) exists since 2026-11-07, owner-reported (ARCHITECTURE.md section 12). The Cloud Tasks adapter in `apps/api` is built.
