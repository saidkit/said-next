# ADR-NEXT-S10: Deployment (Next.js SSR)

**Date:** 2026-06-29
**Status:** Accepted
**Class:** System (portable across Next.js SSR web projects)

> Patterns (GitHub CI builds the image, the host pulls + runs) are portable across Next.js SSR projects: it fixes *how an app ships to production*, not *where* — the concrete host / orchestrator (Dokploy, K8s, Fly, Vercel) is a project choice (Out of scope), and the freshness posture (which route is SSG vs ISR) stays owned by S07 and is only *delivered* here.

## Problem

A Next.js SSR app must decide how it turns source into a running production process — what artifact ships, who builds it, and how configuration and content freshness reach it — before every project improvises its own pipeline. Two failure modes recur.

- **Build coupled to runtime.** Building on the host makes the artifact non-reproducible (it depends on the box's toolchain), ties build capacity to serving capacity, and turns rollback into a rebuild rather than a re-point.
- **Freshness via redeploy.** Treating a content edit as a code change forces a rebuild + redeploy for every CMS update — slow, and it couples editorial cadence to the deploy pipeline instead of the framework's revalidation primitives.

**Context:**
- `output: "standalone"` produces a self-contained Node server (a minimal `server.js` + traced dependencies), container-deployable, not a static bundle (ADR-NEXT-S02 Rule 6).
- Next 16 / Turbopack build; the runtime is a Node process (≥22.13, the floor the locked tools need), so `next/image` optimization, ISR, and Server Actions all run — none of which a static export can serve. `next/image` depends on sharp, whose musl/Alpine binary must be provisioned (`libc6-compat`) or optimization throws at request time.
- The freshness contract (static-by-default, ISR-for-CMS, `revalidatePath`/`revalidateTag`) is owned by ADR-NEXT-S07; deployment only has to give it a runtime with a writable/shared incremental cache.
- Configuration reaches code through the ADR-NEXT-S06 service-module seam and a validated `process.env`, along a strict build-vs-runtime seam: `NEXT_PUBLIC_*` is inlined into the client bundle at build time and must be environment-invariant; runtime secrets and env-varying config load — and validate once — at container start, not at build.

## Decision

**Ship a containerized Node server built from `output: "standalone"`, produced by CI (never on the host) and gated fail-closed through `make`; runtime config is validated at boot, and content freshness is ISR / on-demand revalidation, never a redeploy.**

The starter ships the dockerfile, the gates and the boot check. The CI workflow and the revalidation route are the project's to add.

### Rules

1. **Standalone server, not static export.** `next.config` sets `output: "standalone"` so the build emits a self-contained Node server that a container runs; routes that can prerender still do (SSG/ISR per S07), but the deploy target is a server, not a CDN-only static tree. (ADR-NEXT-S02 Rule 6; S07 rejects `output: "export"`.)
2. **Build in CI, run as a container.** CI builds a multi-stage image (`deps` → `builder` → `runner`), copies the standalone output into a slim Node Alpine runner (floor **≥22.13**; the example pins `node:22-alpine`), runs as a **non-root** user, listens on `HOSTNAME=0.0.0.0` and caller-overridable `PORT` (default `3000`; `EXPOSE` is documentation-only), and provisions sharp's musl runtime (`libc6-compat`) so `next/image` works on Alpine. The image carries a `HEALTHCHECK` that probes a **dedicated cheap liveness route (`/api/health`, no CMS I/O) on the runtime `PORT`** — so a `docker run -e PORT=…` override stays healthy and a CMS/upstream hiccup can't restart-loop a live process — or delegates readiness/liveness to the orchestrator (Out of scope). CI pushes to a registry; the host **pulls and runs** that image — it never builds on the box. (CI is the single build authority.)
3. **Gates fail-closed through `make`; the gated build is the shipped artifact.** CI runs `make lint` (R-GATE-LINT), `make typecheck` (R-GATE-TYPECHECK) and `make test` (R-GATE-TEST), then builds the image — and **R-GATE-BUILD (`make build`) runs *inside* the builder stage**, so there is exactly one build and it *is* the artifact that ships (never a second raw `next build`, no double build). `make` is the command facade with **no exemption**: the frozen dependency install goes through a `make deps` verb (→ `pnpm install --frozen-lockfile`, the reproducibility contract), not a raw `pnpm` call in the Dockerfile; and because the facade must stay authoritative in-container, **`make` is in both the `deps` and `builder` stages**: `deps` installs it and copies the `Makefile`, and `builder` starts from `deps`. A red gate blocks the image; there is no "deploy anyway." (conventions.md *Quality gates*; ADR-NEXT-S02 Rule 8.)
4. **Env validated at the boundary, split by build-vs-runtime, and fail-fast at boot.** `process.env` is parsed through Zod (ADR-NEXT-S02 Rule 3), along a strict seam:
   - **Runtime** secrets/config (`WORDPRESS_API_URL`, `REVALIDATE_SECRET`) arrive as container env at *start* and are **absent during `make build`** — so they are validated **once at process startup, in Next's `instrumentation.ts` `register()` hook**, behind `import 'server-only'`. A top-level module parse is rejected: it would evaluate during R-GATE-BUILD, when the secrets are absent. `register()` runs *after* container start but *before* the server accepts traffic, so a missing/malformed runtime secret **crashes boot** — the container never becomes healthy and never takes a request — instead of throwing deep in an RSC render through the S09 per-request boundary (reserved for data/render failures, not fatal deploy misconfiguration).
   - Build-time **`NEXT_PUBLIC_*`** values are inlined into the client bundle and must be **environment-invariant** (an app name, a feature flag). Anything that varies per environment is a *runtime* value read server-side and passed down as props, **never baked** via `ARG`. SITE_URL is the one exception: static pages carry it in their canonical links, robots.txt and sitemap, so it is a required build argument of the image, and an image build without it fails.
   - Env access stays **inside** service modules (ADR-NEXT-S06), not scattered through routes.
5. **`outputFileTracingIncludes` captures runtime assets.** Any non-JS file the app reads at request time — e.g. `content/**` MDX — is listed in `outputFileTracingIncludes` so the standalone tracer copies it into the image; otherwise the file-based loader 404s at runtime while working locally.
6. **Freshness = ISR / on-demand revalidation, not redeploy.** A content change flows through `export const revalidate = N` plus on-demand `revalidatePath` / `revalidateTag` webhooks (owned by S07), so an editorial edit never triggers a rebuild. The Node runtime this ADR ships is what lets `next/image` optimization and ISR run at all; the rendering/performance knobs stay owned by S07 — do not re-decide the posture here.
7. **One image, runtime config only (12-factor).** The **same** production image runs across every environment; behavior differs by **runtime-injected** env vars, not per-environment builds — promotion is re-pointing a tag, not rebuilding. This holds *only* because no env-varying value is baked into the client bundle (Rule 4). **Tagging:** each build is an immutable `:$SHA`; an environment is a moving pointer (e.g. `:staging`, `:prod`) re-pointed at a `:$SHA` to promote or roll back. The exception is SITE_URL (Rule 4): each public address has its own image.
8. **ISR needs a writable / shared incremental cache.** The runtime writes revalidated pages to `.next/cache`, so the runner stage **creates and `chown`s `.next/cache` to the non-root user** — a purely ephemeral or read-only filesystem loses the incremental cache and ISR silently degrades. For **multi-replica** deploys, configure a shared `cacheHandler` (Redis / S3-backed) via `next.config` so replicas share one cache. The concrete store is a project choice (Out of scope); its *necessity* under multi-replica is not.

### Build & ship — worked examples

```ts
// next.config.ts — Rules 1, 5
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "standalone",                       // Rule 1 — self-contained Node server
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],                // Rule 5 — MDX read at request time
  },
  // Rule 8 — multi-replica ISR adds a shared cacheHandler here
}
export default nextConfig
```

```dockerfile
# dockerfile — CI builds this; the host only pulls + runs (Rules 2, 3)
FROM node:22-alpine AS deps
WORKDIR /app
# Rules 2, 3 — sharp on musl, and the command facade in the container
RUN apk add --no-cache libc6-compat make
COPY Makefile package.json pnpm-lock.yaml ./
# Rule 3 — the facade verb for the frozen install
RUN corepack enable && make deps

# Rule 3 — make and pnpm are already in deps
FROM deps AS builder
# Rule 4 — the one build argument
ARG SITE_URL
RUN test -n "$SITE_URL" || { echo "SITE_URL is missing"; exit 1; }
ENV SITE_URL=$SITE_URL
COPY . .
# Rules 3, 7 — R-GATE-BUILD; the gated build IS the artifact
RUN make build

FROM node:22-alpine AS runner
WORKDIR /app
RUN apk add --no-cache libc6-compat
RUN addgroup -S nodejs && adduser -S nextjs -G nodejs
# The address again: pages renewed on the server carry the same one
ARG SITE_URL
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 SITE_URL=$SITE_URL
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Rule 8 — writable ISR cache
RUN mkdir -p .next/cache && chown nextjs:nodejs .next/cache
# Rule 2 — never root, and a health check that needs no CMS
USER nextjs
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" || exit 1
CMD ["node", "server.js"]
```

```ts
// src/instrumentation.ts — validate runtime env ONCE at boot, before serving (Rule 4)
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { serverEnv } = await import("@/lib/env")
    try {
      serverEnv()
    } catch (error) {
      // a throw alone leaves the server up, answering 500 to every request
      console.error(error instanceof Error ? error.message : error)
      process.exit(1)
    }
  }
}
```

```ts
// src/lib/env.ts — RUNTIME config: server-only (Rule 4; shortened)
import "server-only"
import { z } from "zod"

// The shipped file takes an empty value (`NAME=`) as not set, for all but SITE_URL.
const ServerEnv = z.object({
  CMS_CLIENT: z.enum(["mdx", "wordpress"]).default("mdx"),
  WORDPRESS_API_URL: z.url().optional(),        // required when CMS_CLIENT=wordpress
  SITE_URL: z.url().default("http://localhost:3000"),   // the image's build argument (Rule 4)
  REVALIDATE_SECRET: z.string().optional(),     // for the project's revalidation route (ADR-NEXT-S07)
})

let cached: z.infer<typeof ServerEnv> | undefined
export const serverEnv = () => (cached ??= ServerEnv.parse(process.env))  // memoized; the shipped file names the wrong variables, never their values
```

The remaining pieces follow the same rules and are elided for brevity: the `make deps` verb (`pnpm install --frozen-lockfile`) in the Makefile (Rule 3); the `/api/health` route — `export const dynamic = "force-dynamic"` + `GET = () => new Response("ok")`, liveness with no CMS I/O (Rule 2); the CI workflow — runner-side `make deps` / `lint` / `typecheck` / `test` gates, then `docker build --build-arg SITE_URL=…`/`push` of an immutable `:$SHA`, with runtime secrets injected at `docker run` (Rules 2, 3, 7); and the build-time `env.client.ts`, added with the first `NEXT_PUBLIC_*` value — a small Zod parse of environment-invariant `NEXT_PUBLIC_*` constants only (Rules 4, 7).

## Out of scope

- The concrete host / orchestrator (Dokploy, K8s, Fly, Vercel…) and its provisioning, ingress, TLS, secret store, and readiness/liveness probing — a project choice layered on this container.
- The multi-replica incremental-cache store (Redis / S3 `cacheHandler`) — Rule 8 mandates *a* shared cache when replicas > 1; the concrete backend is a project choice.
- Consuming-project dev-sandbox constraints (restricted registry, operator-run installs) — repo-specific (root `CLAUDE.md`), not a portable deployment decision.
- The rendering / caching / SEO posture (which route is static vs ISR, revalidation wiring) — owned by ADR-NEXT-S07; this ADR only gives it a runtime.

## Alternatives considered

- **Chosen** - **Containerized standalone built in CI**
  - portable, reproducible artifact; CI is the single build authority; a Node runtime serves ISR / Server Actions / image optimization
- Rejected - **Build on the host / VPS**
  - slow, non-reproducible (depends on the box's toolchain), couples build to runtime capacity, makes rollback a rebuild
- Rejected - **Static export (`output: "export"`)**
  - no ISR, Server Actions, or on-demand revalidation; CMS content can't refresh without a full rebuild
- Rejected - **Baking env-varying `NEXT_PUBLIC_*` per environment**
  - freezes an API address etc. into the client bundle, breaking one-image promotion; env-varying values stay runtime-resolved (Rules 4, 7)
- Rejected - **Validating runtime env lazily at first request (or eagerly at module top-level)**
  - top-level parse throws during R-GATE-BUILD (secrets absent); lazy-at-request surfaces a fatal misconfig through the S09 boundary and can pass a `/`-only healthcheck while every data route 500s. `instrumentation.ts` fails fast at boot instead (Rule 4)
- Rejected - **`HEALTHCHECK` on `/`**
  - `/` is SSR/ISR and can depend on the CMS, so an upstream outage restart-loops a healthy process; probe a CMS-free `/api/health` on the runtime `PORT` (Rule 2)
- Rejected as default - **Serverless / edge-only runtime**
  - standalone Node is the portable default; edge is opt-in per-route / middleware where a genuine need exists
- Rejected as default - **Platform-managed (e.g. Vercel) as the assumed target**
  - the template stays host-agnostic / container-first; a managed platform is an opt-in project choice

## Consequences

**Positive:**
- The production artifact is a portable, reproducible container — the same image runs in every environment that shares its public address, promotion is re-pointing a tag, and rollback is re-pointing it back.
- CI is the single build authority and R-GATE-BUILD runs inside the image, so the gated build *is* the shipped artifact — a red gate cannot reach production and there is no double build to drift.
- Fatal misconfiguration fails fast at boot via `instrumentation.ts`, so a broken deploy (e.g. `CMS_CLIENT=wordpress` without `WORDPRESS_API_URL`) never becomes healthy and never takes traffic — not a silently-green container serving request-time 500s.
- Content freshness is decoupled from deploys — an editorial edit revalidates via S07 primitives, never triggering a rebuild.

**Negative:**
- Requires a Node host (a static CDN alone is insufficient) — there is a running process to operate and observe (hence the `HEALTHCHECK` / delegated probe).
- The liveness probe deliberately targets a CMS-free `/api/health` on the runtime `PORT`, so it reports process liveness, not content readiness; app-vs-data failures are absorbed by ISR-stale serving + the S09 boundary, not by the healthcheck.
- ISR requires a writable `.next/cache` (single-replica, chowned in the runner) or a shared `cacheHandler` (multi-replica) — Rule 8; a purely ephemeral filesystem is unsupported for ISR.
- The build/runtime env seam is a real discipline: runtime secrets must stay server-only and validated at boot, and env-varying values must not become `NEXT_PUBLIC_*`, or the one-image invariant breaks — enforced by review.
- The image build is a CI dependency: no green pipeline, no deploy.

## Related

- **Standalone build & facade:** [ADR-NEXT-S02](ADR-NEXT-S02-frontend-stack.md) — `output: "standalone"` as the server posture (Rule 6) and `make` as the command facade (Rule 8).
- **Freshness / ISR runtime:** [ADR-NEXT-S07](ADR-NEXT-S07-rendering-performance-seo.md) — the SSG / ISR / revalidation posture this container runs; do not re-decide it here.
- **Error model:** [ADR-NEXT-S09](ADR-NEXT-S09-error-handling.md) — the per-request boundary (`error.tsx`) is for data/render failures; fatal config errors fail at boot (Rule 4), not through it.
- **Env inside modules:** [ADR-NEXT-S06](ADR-NEXT-S06-pure-service-modules.md) — env access lives in the service module, not routes; [ADR-NEXT-S02](ADR-NEXT-S02-frontend-stack.md) Rule 3 — `process.env` validated with Zod at the boundary.
- **Layout / config files:** [ADR-NEXT-S01](ADR-NEXT-S01-repository-structure.md) — where `next.config`, `dockerfile`, `instrumentation.ts`, and `content/` sit.
- **Conventions:** [`../conventions.md`](../conventions.md) (*Quality gates* — `make pre-commit` fails closed; the command facade — the frozen install is a `make deps` verb, never an inline package-manager command).
