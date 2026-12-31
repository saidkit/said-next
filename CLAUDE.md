# Claude.md - SAID-next Development Guide

## Lane
SAID lane definition. Every path below is relative to this lane's root.

- SAID.lane:         said-next
- SAID.version:      said@1.0.1
- SAID.starter:      said-next@0.6.0
- SAID.docs-root:    docs/
- SAID.mounts:       [web/, server/]
- SAID.feature-spec: docs/features/<id>.md
- SAID.task-log:     docs/features/<id>.tasks.md
- SAID.working:      docs/working/<id>/
- SAID.id-shape:     <FEAT><NN>-<LANE>-<NN>
- SAID.adr-prefix:   ADR-<LANE>-*
- SAID.surface:      web
- SAID.reviewers:    [web-ux]
- SAID.commands:     cd web && make pre-commit
- SAID.profile:      code

## Project Overview
**Project**: SAID-next — Next.js SSR + headless-CMS starter template
**Vision**: Next.js 16 App Router + React 19.2, TypeScript strict, single styling layer (project's choice), file-based MDX content, headless CMS
**Architecture**: thin App-Router routes (`web/src/app/`) compose features (`web/src/features/<name>/`) + shared components; RSC by default

**Composability**: stacks into any backend as the `web/` directory, or stands alone

## Quick Start
Start with **this file only**. Then load deeper context by task — see **Implementation References** (what to read before changing code) and **Context Loading** (what to load, when).

## Implementation References (Check BEFORE changing code)

| Creating / Changing...                                              | Read First                                            |
|---------------------------------------------------------------------|-------------------------------------------------------|
| ADR landscape (the starter's records, the lane's own, naming)       | `docs/adr/README.md`                                  |
| Repo structure / where code goes                                    | `docs/adr/ADR-NEXT-S01-repository-structure.md`       |
| Frontend stack (framework, validation, styling policy, data/state)  | `docs/adr/ADR-NEXT-S02-frontend-stack.md`             |
| Feature internals (anatomy, naming, RSC boundary, imports)          | `docs/adr/ADR-NEXT-S03-feature-structure.md`          |
| External systems / service modules (CMS, API)                       | `docs/adr/ADR-NEXT-S06-pure-service-modules.md`       |
| Cross-feature dependencies / wiring                                 | `docs/adr/ADR-NEXT-S05-dependency-injection.md`       |
| Build / deploy / CI / env / container                               | `docs/adr/ADR-NEXT-S10-deployment.md`                 |
| Rendering / caching / SEO (SSG, ISR, dynamic, metadata)             | `docs/adr/ADR-NEXT-S07-rendering-performance-seo.md`  |
| Client & shared state (theme, session-for-UI, providers)            | `docs/adr/ADR-NEXT-S08-client-shared-state.md`        |
| Error / loading / not-found boundaries                              | `docs/adr/ADR-NEXT-S09-error-handling.md`             |
| Coding conventions (how-to, code patterns)                          | `docs/conventions.md`                                 |
| Architecture overview                                               | `docs/vision.md`                                      |
| Content / CMS integration (the copy-paste lib)                      | `web/src/lib/cms/` (ADR-NEXT-S06)                     |
| Screen UX shape                                                     | `docs/ux/README.md`                                   |
| Screen UX review gate                                               | `docs/ux/feature-ux-checklist.md`                     |

## Context Loading Strategy

**Start light → add as needed → keep the working set lean (< ~50k tokens).**
When this starter is stacked under a root orchestrator, the root owns progressive loading - trim this to a pointer.

**1. Session start (always):** this guide.

**2. Add by task type:**
- Code review / understanding → `docs/conventions.md`
- Architecture → `docs/vision.md` + `docs/idea.md` + `docs/adr/`

**3. Load implementation files (only when editing):**
- Feature work → `web/src/features/<name>/`
- Routes / layout → `web/src/app/<route>/page.tsx` + `web/src/app/layout.tsx`
- Shared utils + service modules → `web/src/lib/`

## File Structure
- `docs/`
  - `idea.md` - business context (why)
  - `vision.md` - technical architecture (what)
  - `conventions.md` - code patterns (how)
  - `process-<id>.md` - the process this repo runs, imported by `CLAUDE.md` § Process
  - `features/` - the process's specs, task logs and templates (§ Process): read `README.md` for structure reference
  - `qa/feature-qa-checklist.md` - `R-GATE-*` definitions
  - `ux/` - screen UX shape (`README.md`), the UX review gate (`feature-ux-checklist.md`), the surface-contract registry (`feature-ux-rules.md`)
  - `adr/ADR-NEXT-SXX-topic.md` - STARTER ADRs, came with the starter
  - `adr/ADR-<LANE>-00x-topic.md` - the lane's own ADRs

## Navigation Map

| Type                    | Location                         | Load When                         |
|-------------------------|----------------------------------|-----------------------------------|
| Routes (thin pages)     | `web/src/app/<route>/page.tsx`   | adding / changing a route         |
| Root layout / providers | `web/src/app/layout.tsx`         | fonts, metadata, global providers |
| Feature modules         | `web/src/features/<name>/`       | building a feature                |
| Shared cross-feature UI | `web/src/components/` (made with the first shared component) | extracting shared UI |
| Shared utils + modules  | `web/src/lib/` (`@/lib/*`)       | utils / external-system seam      |
| Styling layer           | `web/src/app/globals.css`        | touching styling                  |
| File-based content      | `web/content/`                   | adding / editing MDX              |
| Tests                   | beside the code (`*.test.ts`)    | writing / debugging tests         |
| ADRs                    | `docs/adr/ADR-<LANE>-XXX-topic.md` | an architectural decision         |

## Development Commands

Run from the app dir (`cd web`) via `make` (each verb maps to a `package.json` script). Node 22.13 or later in 22, or 24 and up:

```bash
cd web && make install      # Install the dependencies, once after a clone
cd web && make dev          # Next.js dev server
cd web && make build        # Production build (standalone) — R-GATE-BUILD
cd web && make start        # Serve the production build
cd web && make lint         # R-GATE-LINT
cd web && make typecheck    # R-GATE-TYPECHECK
cd web && make test         # R-GATE-TEST
cd web && make test-one K=<pattern>  # Re-run the tests whose name matches; nothing matched fails
cd web && make pre-commit   # All gates
```

## Core Principles
- **Context Efficiency** - Load only what you need
- **KISS** - Simple solutions over complex
- **MVP First** - Working version, then improve
- **Test Everything** - Untested code is broken code
- **Type Safety** - Zod schemas for runtime validation, TypeScript for compile-time

## Significant ADRs (skill-referenced)

This table binds SAID STARTER ADRs shortnames -> this lane's concrete ADR file

| SAID shortname | This project's ADR file | Consumed by |
|---|---|---|
| earn-its-place-ADR | — not yet promoted to an ADR; the threshold is stated in `docs/adr/README.md` ("affects multiple features or is hard to reverse") | `/said:review-qa` |
| feature-structure-ADR | `docs/adr/ADR-NEXT-S03-feature-structure.md` | a lane's rule lines / a task that cites it |
| service-adapter-ADR | `docs/adr/ADR-NEXT-S06-pure-service-modules.md` | a lane's rule lines / a task that cites it |

## Claude Code Reminders
- **Before each implementation step, re-read `## Earned rules` and name the ids you apply.**
- **Before starting a unit of work (feature, task)**, re-read the process rules (`## Process rules` of the imported process).
- **Context Management**: Start with this guide only, add incrementally
- **File Loading**: Only load files you're actively editing
- **Quality Gates**: Always run `cd web && make pre-commit` before marking complete
- **UI change**: smoke a UI-affecting change in `make dev`
- **Read First**: Always read files before editing them
- **Diagrams**: Mermaid or nested outlines — NEVER ASCII/Unicode box-drawing characters
- **Markdown**: one line per paragraph; bullets one line each; no hard-wrap; prefer lists over tables - use tables only when necessary

## Quality Gates
Before marking complete, `cd web && make pre-commit` passes; it runs the four gates, defined in `docs/qa/feature-qa-checklist.md`:
- [ ] `make lint` clean - R-GATE-LINT
- [ ] `make typecheck` clean - R-GATE-TYPECHECK
- [ ] `make test` pass - R-GATE-TEST
- [ ] `make build` succeeds - R-GATE-BUILD
- [ ] No merge conflicts

---

**Usage Philosophy**: Start minimal, expand thoughtfully, clean up regularly.

---

## Earned rules
Full context in linked ADR or files:
- **R-NEXT-01** — **A page composes, it doesn't implement** — routes are thin entry points that call features + shared components → `docs/adr/ADR-NEXT-S01-repository-structure.md`
- **R-NEXT-02** — **RSC by default** — `"use client"` only at the edges (handlers, hooks, browser APIs) → `docs/adr/ADR-NEXT-S01-repository-structure.md`
- **R-NEXT-03** — **Static by default** — SSG for owned pages; ISR (`revalidate`) for external/CMS content; dynamic only per-request → `docs/adr/ADR-NEXT-S07-rendering-performance-seo.md`
- **R-NEXT-04** — **SEO rides the content contract** — `post.seo` on the content contract (`ADR-NEXT-S06`); `generateMetadata` / `sitemap` read it, adapters fill it; no vendor SEO calls in routes → `docs/adr/ADR-NEXT-S07-rendering-performance-seo.md`
- **R-NEXT-05** — **Ship a CI-built standalone container** — `output: "standalone"`; the gated `make build` inside the image is the shipped artifact; runtime env validated at boot; freshness = ISR, not redeploy → `docs/adr/ADR-NEXT-S10-deployment.md`
- **R-NEXT-06** — **Client state is a server-seeded residue** — escalate local → URL → Context → store; no global store, no client data cache; providers are `"use client"` islands seeded from the server (theme via pre-hydration script stays SSG) → `docs/adr/ADR-NEXT-S08-client-shared-state.md`
- **R-NEXT-07** — **Service-module seam** — external systems (CMS, APIs) sit behind pure modules in `web/src/lib/<service>/`; no raw fetch/SDK calls scattered across routes/UI → `docs/adr/ADR-NEXT-S06-pure-service-modules.md`
- **R-NEXT-08** — **Content is file-based** — read `web/content/` via a `web/src/lib/` loader, not inline in routes → `docs/adr/ADR-NEXT-S01-repository-structure.md`
- **R-NEXT-09** — **One styling layer** — a single explicit styling layer (the project's choice); no second framework competing with it → `docs/adr/ADR-NEXT-S01-repository-structure.md`
- **R-NEXT-10** — **Cross-feature wiring** — features never import another feature's internals; inject via a `Deps` interface at the route/server composition point → `docs/adr/ADR-NEXT-S05-dependency-injection.md`
- **R-NEXT-11** — **Errors: missing vs broken** — `notFound()` → `not-found.tsx` for expected; `throw` → `error.tsx` for unexpected; expected Server Action failures are returned, not thrown → `docs/adr/ADR-NEXT-S09-error-handling.md`
- **R-NEXT-12** — **Imports** — `@/` for `web/src/*`; relative only within a feature/route folder; `web/src/lib/` never imports from `web/src/app/` → `docs/adr/ADR-NEXT-S01-repository-structure.md`
- **R-GATE-LINT** — `cd web && make lint` clean before a task is marked complete → `docs/qa/feature-qa-checklist.md`
- **R-GATE-TYPECHECK** — `cd web && make typecheck` clean before a task is marked complete → `docs/qa/feature-qa-checklist.md`
- **R-GATE-TEST** — `cd web && make test` clean before a task is marked complete → `docs/qa/feature-qa-checklist.md`
- **R-GATE-BUILD** — `cd web && make build` succeeds before a task is marked complete → `docs/qa/feature-qa-checklist.md`
- **R-RELEASE-01** — Releases of this repo follow its release ADR → `docs/adr/ADR-NEXT-S11-release-procedure.md`
- **R-COMMIT-01** — Commits follow the process's rule R-PROCESS-COMMIT → `CLAUDE.md#process`

## Process
The process this repo runs (how work is planned, built, checked and closed) is the file imported below.
<!--To change the process, write `docs/process-<id>.md` and import it instead (`ADR-NEXT-S01` § The process is a file the instructions import). The starter ships the TODO below; a project replaces it with the live line at setup (`/said:setup --fix`). -->
<!--TODO: @docs/process-<id>.md-->

<!-- PROJECT-SPECIFIC SECTION — intentionally empty in the said-next starter.
     A consuming app appends its Route Map / Design System / Key Files here
     (Model A: one file = template + project section). -->

## Hard constraints
<!-- Custom standing directives for this project, one line each (for example "never run a test against the developer's own database"). They bind every session, agent and process; a broken one is a P0 in any review. Empty until the project defines one. -->
