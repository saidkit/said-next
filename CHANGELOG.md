# Changelog — said-next

The releases of this Next.js SAID starter, newest first. A cloned project records which release it is based on in its `## Lane` block (`SAID.starter:`, beside `SAID.version:` for the said plugin); this file says what each release is.

Renumbered 2026-12-29: release `1.N.P` is now `0.N.P`. A lane stamped with an old number sets `SAID.starter:` to the new one; nothing else changes.

## said-next@0.7.0 - 2026-12-31

Playbook: `upgrade/said-next-0.7.0.md` (rollout `said-next-0.7.0`). It needs said 1.6.0 or later. A lane whose own records carry the starter's name renames them; said 1.6.0 blocks it until then.

- `CLAUDE.md`: `SAID.adr-prefix: ADR-<LANE>-*`; the lines on where records lie name the two kinds apart.
- `docs/adr/README.md`, `docs/adr/template.md`: the starter's records (`ADR-NEXT-S<NN>`) and the lane's own (`ADR-<LANE>-<NNN>`) are told apart.
- `docs/features/template.md`, `template-tasks.md`: `<LANE>` stands where the starter's name stood.
- `docs/ux/feature-ux-rules.md`: the starter's set is named `ADR-NEXT-S*`.
- `docs/features/template.md`: a requirement carries the line `Breaks when:`, with what a person sees when it does not hold. Said 1.4.6 and later write it.
- `CHANGELOG.md`: the note on the renumbered releases.
- `upgrade/said-next-0.7.0.md` (new): the walk that renames a project's own records, checks C1 to C6.

## said-next@0.6.0 - 2026-12-29

Playbook: `upgrade/said-next-0.6.0.md` (rollout `said-next-0.6.0`). It needs said 1.3.0 or later.

- `docs/features/template.md` and `template-tasks.md`: a requirement has a full id, `REQ-<feature>-<NN>-<two to five words>`, where they showed `R1`. A feature opened under `R<n>` is finished under `R<n>`.
- `upgrade/said-next-0.6.0.md` (new): the playbook for a lane on 0.5.0, checks C1 and C2.

## said-next@0.5.0 - 2026-12-27

Playbook: `upgrade/said-next-0.5.0.md` (rollout `said-next-0.5.0`, read-only checks C1-C4). It needs said 1.0.1 or later, as 0.4.0 did. Three things a project must act on: Node 22.13 or later (24 and up also fits), the image takes `SITE_URL` when it is built, and `zod` 4 and `next-mdx-remote` 6 are majors.

The container and the environment:

- `web/dockerfile`, `web/.dockerignore`: the image builds and runs on Node 22. The build takes `--build-arg SITE_URL=...` and stops with a readable line without it, so the static pages carry the right address. The server's user can write the page cache, there is a health check, and no `.env` file enters the image. `web/public/.gitkeep` keeps the folder the image copies.
- `web/src/instrumentation.ts`, `web/src/lib/env.ts`: a wrong environment stops the server and names the variables, never their values. An empty optional variable counts as not set; an empty `SITE_URL` is an error. `web/.env.example` says when `SITE_URL` is needed.
- `web/next.config.ts`: the app folder is named as the root, so a lockfile in a parent folder does not move the standalone server; `next dev` writes no agent file of its own.

Commands and packages:

- `web/package.json`, `web/pnpm-lock.yaml`: `next` 16.4.6, `next-mdx-remote` 6, `zod` 4 and newer transitive packages; `pnpm audit --prod` finds nothing known. `engines` names the Node floor. `start` serves the standalone build.
- `web/Makefile`, `web/vitest.config.mts`: Vitest ships. `make test`, `make test-one K=<pattern>` and `make deps` (the frozen install) are new, and `make pre-commit` runs the tests.
- `web/eslint.config.mjs`: the rule against a plain `<img>` is on again.

The blog and the example form:

- `web/src/features/blog/`, `web/src/app/blog/`, `web/src/app/globals.css`: the index is paged by 20 at `/blog/page/<n>`, with links to the pages before and after; no post is left out.
- `web/src/app/sitemap.ts`: lists every post and `/contact`, and renews hourly.
- `web/src/features/blog/components/Article.tsx`: `{expressions}` in a post keep working under `next-mdx-remote` 6.
- `web/src/lib/json-ld.ts`: the structured data of a post cannot close its `<script>` element.
- `web/src/lib/cms/`: the WordPress adapter reads every page of posts, turns HTML entities into text (`wordpress-text.ts`), and puts the canonical link and the structured data on the site's own address. WordPress is optional: the comment in `create-cms-client.ts` says what to delete.
- `web/src/features/contact/`: the types moved to `types/contact.types.ts`, as ADR-NEXT-S03 asks; the form uses the calls of `zod` 4.
- `web/content/blog/hello-said-next.mdx`: the paths it names start at `web/`.
- Tests beside the code: the environment, the structured data, both CMS adapters, the reading of posts, the form.

The documents:

- `CLAUDE.md`: the Node floor, `make install`, `make test` and `make test-one`, a Tests row, the four gates as a checklist, the rule `R-GATE-TEST`. `R-NEXT-04` names ADR-NEXT-S06 as the content contract.
- `README.md`: what a new project renames and replaces, the two example features, the install of the plugin, the first feature. WordPress is a section of its own: how to switch it on, how to take it out.
- `server/README.md`: the stack is optional; two checkouts on one machine need `docker compose -p <name>`.
- `docs/conventions.md`: the examples match the code of the starter; under service modules, YES is the typed contract and NOT the vendor's SDK in a route.
- `docs/qa/feature-qa-checklist.md`: `R-GATE-TEST`. The starter ships no git hook and no CI, and the text no longer says it does.
- `docs/vision.md`: the paths start at `web/`; tests are part of the starter.
- ADR-NEXT-S02: Vitest is in the core, and Rule 9 names it as the exception; Playwright stays an addition. Rule 3: the pages of a static list are a path, not a query.
- ADR-NEXT-S10: Rules 4 and 7, `SITE_URL` is the one value given when the image is built, so each public address has its own image. The Node floor is 22.13, and the examples match the shipped files.
- ADR-NEXT-S06, ADR-NEXT-S07: the examples are the code of `web/src/lib/cms/` and of the routes.
- ADR-NEXT-S01, S05, S08, S09: what the starter ships and what a project adds is told apart; references to other repos are gone.
- `docs/adr/README.md`, `docs/adr/template.md`: where the paths start, and the form of a feature id.
- `upgrade/said-next-0.5.0.md`: the playbook for a lane on 0.4.0, checks C1-C4.

## said-next@0.4.0 - 2026-12-27

Playbook: `upgrade/said-next-0.4.0.md` (rollout `said-next-0.4.0`, read-only checks C1-C6). It needs said 1.0.1 or later; walk the plugin's own playbooks `said-1.0.0` and `said-1.0.1` first.

- `CLAUDE.md`: `SAID.version: said@1.0.1`. `SAID.reviewers:` is `[web-ux]`: the plugin no longer ships the Checker `completeness`.
- `CLAUDE.md`: the comment under `## Process` no longer offers to switch the process off. The starter still ships the import as a TODO; a project replaces it with the live line at setup (`/said:setup --fix`). Until then `/said:setup` reports a BLOCKER, in a fresh copy of this starter too.
- `CLAUDE.md`: the shortname table no longer names `/said:debrief` or a task's `Refs:`.
- `README.md`: the `process-<id>.md` line says that a project replaces the shipped TODO at setup.
- `README.md`: "After cloning" has a step that switches the process on.
- `docs/features/template.md`: the short spec. Purpose, Non-goals, Sources, Requirements, each requirement with its acceptance lines; the hints name what a Next.js feature shows (a route and how it renders, its states, a route handler, a content file).
- `docs/features/template-tasks.md`: the short task. An outcome title, Status, Covers, Why, Decisions, Acceptance, then Fix and Notes at the close. A held task carries its question with the options, and an answer lifts only the question it names.
- `docs/features/README.md`: the `/said:add-task` line takes a lane and no priority; the line on `docs/screens/` is gone, a folder this starter does not have.
- `docs/process-said.md`: the file every SAID starter ships now. The screens are reviewed once a feature, before `/said:review-qa`; a held task built ahead is committed when its checks pass, and again at its close.
- `docs/ux/feature-ux-rules.md`: the `completeness` section is gone; a missing header line is a remark, no HALT; the Checker writes one verdict a feature. The seven rules and the token do not change.
- `docs/ux/feature-ux-grammar.md`: the parts that served `completeness` are gone (the trust tiers, `oracle-containers:`). `/said:uxtoc` reads the rest as before.
- `docs/ux/feature-ux-checklist.md`: the review runs once a feature; a section "Reference screens", empty in the starter.
- `docs/ux/README.md`, `docs/qa/feature-qa-checklist.md`: no `Refs`, no `Reading list`; `/said:review-qa` runs the lane's command once a feature.
- ADR-NEXT-S01: `## Process` holds one live import line, no longer "at most one"; the item on switching the process off is now about the TODO the starter ships. Of the said skills only `/said:setup` checks the section; `/said:impl`, `/said:said` and `/said:debrief` read the commit rule there when `R-COMMIT-01` points to it, and commit nothing when no process is on.
- ADR-NEXT-S04: the stamp rule is stated in words, where it named a record that only the plugin's own repo holds.
- `upgrade/said-next-0.4.0.md`: the playbook for a lane on 0.3.0, checks C1-C6.
- The playbook 0.3.0 stays as released. Where it says that a lane can switch its process off, or that no said skill reads `## Process`, this release replaces it.
- Nothing under `web/` or `server/` changed.

## said-next@0.3.0 - 2026-12-17

Playbook: `upgrade/said-next-0.3.0.md` (rollout `said-next-0.3.0`).

- ADR-NEXT-S01, a new section "The process is a file the instructions import": the repo's process lives in `docs/process-<id>.md`, imported by the one live line of a `## Process` section after `## Earned rules`; it says what a process file holds and must not hold, and what stays in `CLAUDE.md` whatever the process. Its header gains an `**Amended:**` line.
- `docs/process-said.md` (new), the starter's default process, the same file every SAID starter ships: the per-change loop, the SAID workflow, a `## Feature organization` section and the Task Log Rules, with its own rules in a `## Process rules` section (`R-PROCESS-UNIT`, `R-PROCESS-DONE`, `R-PROCESS-COMMIT`); `CLAUDE.md` does not copy them, and the engine's scripts do not read them.
- `CLAUDE.md`: `## Workflow Process`, `## SAID workflow` and `## Task Log Rules` move to `docs/process-said.md`, which replaces them as a whole: their said-next-only lines (the Spec TOC line, the `### Implementation` sentence, the Fix sections line, the Test step's commands) are dropped, not moved; the `## Lane` prose becomes the one line "SAID lane definition. Every path below is relative to this lane's root."; the feature rows of Implementation References, Context Loading and the Navigation Map, the task-log words of Quality Gates and the commit-policy reminder are removed, and the process's `## Feature organization` says what the feature rows said; File Structure is a nested list with the `process-<id>.md` and `features/` lines in place of the box-drawing tree; Significant ADRs takes the shorter intro and the "SAID shortname" column; Claude Code Reminders gains the process-rules line and "**UI change**: smoke a UI-affecting change in `make dev`" (the old Test step held it); the heading `## Earned rules` gains the line "Full context in linked ADR or files:"; a `## Process` section holds the import, which the starter ships as the TODO comment `<!--TODO: @docs/process-<id>.md-->` for the repo to fill; a `## Hard constraints` section is added at the end; the middle dots of two lines become commas.
- ADR-NEXT-S11, the release procedure (new): the tag `said-next-v<semver>`, the landing branch `master`, who pushes, when a release is done, and the steps; `CLAUDE.md` names it in a new `R-RELEASE-01` line. The ADR index and the README list it; the README's ADR list also names versions and upgrades.
- The commit policy changes: the session commits each task to the feature branch when it closes green, the default branch moves only by a release (the process's rule `R-PROCESS-COMMIT`). `CLAUDE.md` § Earned rules names it in an `R-COMMIT-01` line; a project overrides the policy by rewriting that line. The per-change loop drops its step "Wait - Get approval before coding". The line "No commits without explicit user request." leaves `docs/conventions.md`. The Act and Inspect lines of the process say when each gate runs: `/said:review-ux` at each task's close, the Inspect gates once every task is Done.
- README: the `process-<id>.md` line in the documentation list.
- `upgrade/import-off-check.sh` (new): checks on a signed-in Claude Code that the live import expands and its off forms (an HTML comment, a code span) do not (ADR-NEXT-S01); it exits non-zero when either fails, the live control included.
- `upgrade/said-next-0.3.0.md`: the playbook for a lane on 0.2.0, checks C1-C4.

## said-next@0.2.0 - 2026-11-22

- The `## Lane` block is stamped `said@0.28.0`.
- The SAID phases are named Scope, Act, Inspect, Debrief in the workflow section; the numbered phases are gone. `review-qa` is Inspect's hygiene gate in the QA checklist.

## said-next@0.1.0 - 2026-11-04

- The `## Lane` block is stamped `said@0.26.0`: the lane passes the said upgrade checks up to that release.
- The task template carries the operator-question hold: the `**Blocked-on question:**` field and the `## Lifted holds` section, lifted only by a recorded ruling.
- The completeness recompute runs from `skills/board/`, the script's new home.

## said-next@0.0.3 - 2026-09-14

Completeness surface last-mile — a web adopter can now run the completeness gate:
- Ships `docs/ux/feature-ux-grammar.md` — the comma-schema `surface=web` grammar (unit=Screen; containers Columns;Sections;Row actions; token UXG-WEB-1). The completeness oracle injects this as `SAID_GRAMMAR`; without it the recompute halted "no grammar" for every web adopter rolled from this starter.
- Backports the `completeness` Checker recipe (`docs/ux/feature-ux-rules.md`) to the current single-source model: `said-capture: process-spawn` (+ `said-env: SAID_GRAMMAR;SAID_SURFACE`); DESIGNED is grammar-driven (element-projection RULE + injected grammar, attribute-set aware); the retired `toc-checksum:` self-cert is dropped for the no-seal model (the operator hand-edits `toc.md` freely).

## said-next@0.0.2 - 2026-09-06

- The `## Lane` block carries key lines only. Anything a lane wants to explain about a key goes in its docs, not under the key: a consumer greps the block for a value and must find exactly one line per key.

## said-next@0.0.1 - 2026-09-06

- The version marker key is `SAID.version:` (was `template-version`) and sits directly under `SAID.lane:`. Value shape and meaning unchanged; an absent or old key still reads as unversioned.

## said-next@0.0.0 - 2026-09-04

Surface-contract shape complete:
- Lane meta-parameters on the `## Lane` block (declare · bind · consume · compose).
- The consume-contract registry (`docs/ux/feature-ux-rules.md`) with a proof-of-load sentinel.
- The surface-Checker model — `SAID.surface: web` + `SAID.reviewers: [web-ux, completeness]`.
- Per-feature `Surface:` field + the completeness Checker (the uxtoc basis→contract lifecycle).
