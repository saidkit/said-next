# ADR-NEXT-S01: Repository Structure (Next.js SSR)

**Date:** 2026-06-23
**Status:** Accepted
**Amended:** 2026-12-17 (said-next 0.3.0: the process is a file `CLAUDE.md` imports)
**Amended:** 2026-12-27 (said-next 0.4.0: the starter ships the import as a TODO that a project replaces at setup; of the said skills only `/said:setup` checks `## Process`)
**Class:** System (portable across Next.js SSR web projects)

## Problem

A Next.js (App Router) SSR website needs a predictable internal organization so that features land in the same places every time, server/client boundaries are obvious, and context loading stays targeted. Without a canonical layout, route code, shared UI, utilities, external-API access, and styling drift into ad-hoc locations.

**Context:**
- App Router + React Server Components by default; server runtime (`output: standalone`).
- Single app (not a monorepo) — but external integrations (CMS, etc.) still need a seam.
- Optimised for both humans and LLMs finding code by convention.

## Decision

**A single Next.js app with a conventional `src/` layout. Routes compose components; shared logic lives in `src/lib/`; external systems sit behind pure service modules; the design system is the styling layer.**

### Canonical layout

The app folder is `web/`; the paths below and in the other STARTER ADRs start there. `components/` and `ds/` are made when the project first needs them.

```
web/
├── src/
│   ├── app/                      # App Router — ROUTES ONLY (thin entry points)
│   │   ├── layout.tsx            # root layout: fonts→CSS vars, metadata, JSON-LD
│   │   ├── page.tsx              # thin: resolves deps, calls a feature + shared components
│   │   ├── globals.css           # global rules + styling-layer imports + token overrides
│   │   └── <route>/              # one folder per route
│   │       ├── page.tsx          # route entry (RSC) — resolves deps, calls feature(s)
│   │       └── [slug]/           # dynamic segment (generateStaticParams)
│   ├── features/                 # FEATURE MODULES — where capability lives (see ADR-NEXT-S03)
│   │   └── <name>/               # e.g. blog/, booking/: components, hooks, server/, <name>.types.ts
│   ├── components/               # shared, cross-feature UI primitives
│   │   └── ds/                   # design-system primitives (RSC-safe)
│   ├── lib/                      # shared utilities + pure service modules (import as @/lib/*)
│   │   └── <service>/            # external-system wrapper (e.g. cms/) — see ADR-NEXT-S06
│   └── ds/                       # vendored design system (CSS) — the styling layer
├── content/                      # file-based content (e.g. MDX) read at build/request
├── public/                       # static assets
├── next.config.ts                # output: "standalone"; build via turbopack
├── tsconfig.json                 # strict; "@/*" → src/*
├── eslint.config.mjs             # flat config
└── dockerfile                    # standalone container build
```

### Rules

1. **A page composes; it doesn't implement.** 
  - `page.tsx` is a thin entry point — it resolves dependencies (services via factories, ADR-NEXT-S06/S05) and calls a **feature** (`src/features/<name>/`) plus shared `src/components/`. 
  - Markup, state, and data logic live in the feature, never inline in the page.
2. **Features are the unit of implementation.** 
  - A cohesive capability (blog, booking, concierge, …) lives in `src/features/<name>/` and owns its components, hooks, server logic, and types — see ADR-NEXT-S03. 
  - **Routes call features.** Use route groups `(group)/` only when a subtree needs its own layout/isolation.
3. **RSC by default; `"use client"` only at the edges** - (handlers, hooks, browser APIs).
   - Presentational sections and `components/ds` primitives stay server components.
4. **External systems behind pure service modules in `src/lib/<service>/`** 
  - never scatter raw fetch/SDK calls across routes/UI. The module is the swappable seam (e.g. a CMS client behind a contract). See ADR-NEXT-S06.
5. **`src/lib/` is domain-agnostic-to-app utilities + services.** 
  - UI imports from it via `@/lib/*`; `src/lib/` never imports from `src/app/`.
6. **Styling layer is explicit.** 
  - The design system (vendored CSS in `src/ds/` + rules in `globals.css`) owns visuals; no second CSS framework competing with it.
7. **Content is file-based** under `content/`, read by a `src/lib/` loader — not inlined
   in routes. Static assets in `public/`.
8. **Imports:** 
  - `@/` alias for `src/*`; 
  - relative imports only within a route/feature folder. 
  - No `../../` reaching across the tree.

### Dependency direction

```
app/<route>/page.tsx  →  features/<name>/*  →  lib/* (utils, services)  →  external (CMS, …)
                      ↘   components/* (shared UI)   ↗
```

Lower layers never import upward. **Features never import another feature's internals** - share via `components/`, `lib/`, or dependency injection (ADR-NEXT-S05). Routes stay sideways-independent; cross-feature code goes up into `components/`/`lib/`.

## The process is a file the instructions import

The repo's development process (how work is planned, built, checked and closed) is not written into `CLAUDE.md`. It lives in one file, `docs/process-<id>.md`, which `CLAUDE.md` imports from its `## Process` section. The starter ships `docs/process-said.md` and leaves the import line as a TODO, `<!--TODO: @docs/process-<id>.md-->`; a repo built from it writes the live line of the process it runs.

- **The section.** `## Process` names the process in words and holds one live import line, `@docs/process-<id>.md`; the starter ships a TODO in its place, and a project replaces it at setup. It sits after `## Earned rules`.
- **The TODO.** The starter ships the import in an HTML comment, `<!--TODO: @docs/process-<id>.md-->`, and a project replaces it with the live line at setup (`/said:setup --fix`); without a live import `/said:setup` reports a BLOCKER. Claude Code does not expand an import inside a comment. That is a checked fact, not a documented one; the starter's `upgrade/import-off-check.sh` checks it. If the comment ever expands, the import goes in a code span instead (`` `@docs/process-<id>.md` ``), which is documented as not expanded.
- **Changing it.** Write `docs/process-<other>.md`, then point the import line at it and change the section's first line. The old file may stay in the repo, not imported.
- **What a process file holds:**
  - the process id and the skills or agents that run it;
  - where the plan lives;
  - the unit of work and its templates;
  - the path of a unit;
  - who commits, when, and where;
  - what closes a unit;
  - its own rules, in a `## Process rules` section, one line each under an `R-PROCESS-*` id
  - the precedence: Hard constraints, then earned rules, then the process's rules and the QA contract, then conventions and rule files, then the plan, then the specs.
- **What a process file must not hold:**
  - a stack gate (those stay in `CLAUDE.md` and the QA checklist);
  - an earned rule (those stay in `CLAUDE.md`);
  - anything a script parses.
- **What stays in `CLAUDE.md`**, whatever the process: `## Lane` and `## Earned rules`, because the engine's scripts read them there and do not follow imports; the stack's commands, references and gates; and the project part with `## Hard constraints`.
- **The file is the repo's own.** A starter or plugin ships one only as a starting copy; the repo edits it. Of the said skills only `/said:setup` checks `## Process`. `/said:impl`, `/said:said` and `/said:debrief` read the commit rule there when `R-COMMIT-01` points to it, and commit nothing when no process is on. The other skills run on a repo whatever it says.

## Out of scope (project concerns, not this STARTER ADR)

- The **multi-stage repo** (any outer layout the consuming project wraps this in) - project-specific; owned by the consuming project.
- **Rendering/perf posture** (SSG-first, ISR-for-CMS) - see ADR-NEXT-S07.
- **Feature internals** - see ADR-NEXT-S03 (feature structure). **Wiring / DI** — see ADR-NEXT-S05.
- **External-service wrapper internals** — see ADR-NEXT-S06 (pure service modules).

## Alternatives considered

1. Thin `app/` routes + `src/features/` (logic) + shared `components/`/`lib/` (chosen) 
  - **Chosen** — routes stay thin; features are reusable + testable
2. "Route is the feature" — logic inside `app/<route>/` 
  - Rejected — pages accrete logic; no reuse across routes; hard to test
3. Flat `app/` with no `features/`/`components/`/`lib/` split
  - Rejected — everything in routes; no seams
4. Monorepo (`apps/*` + `packages/*`)
  - Rejected — single web app; no second consumer to justify the overhead

## Consequences

**Positive:** predictable locations for humans + LLMs; clean RSC/client split; one swappable seam per external system; styling layer unambiguous; targeted context loading.

**Negative:** more folders than a flat app; discipline required to keep raw API calls out of routes (enforced by ADR-NEXT-S06 + code review).

## Related

- **Instance:** the consuming project realizes this layout via its feature specs (`docs/features/`), which also choose the styling layer.
- **Feature internals:** ADR-NEXT-S03 (feature structure) — the anatomy of `src/features/<name>/`.
- **Service modules:** [ADR-NEXT-S06](ADR-NEXT-S06-pure-service-modules.md) (pure service modules) — the `src/lib/<service>/` seam.
- **Dependency injection:** ADR-NEXT-S05 — how routes/features receive services (day-one).
- **Conventions:** `../conventions.md`.
