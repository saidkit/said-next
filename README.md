# SAID-next - Structured AI Delivery for Next.js

AI-native **Next.js 16** starter: RSC-first, contract-driven content, ships as a standalone container. Self-contained - its own conventions, ADRs, scaffold, and AI development guide (`CLAUDE.md`).

## Quickstart

Needs Node 22.13 or later in 22, or 24 and up, and pnpm.

```bash
git clone <your-fork> said-next
cd said-next/web
make install
make dev # http://localhost:3000
```

Boots in **MDX mode** by default - the seed post in `web/content/blog/` renders through the CMS contract, no backend required. WordPress is an option (below), same routes.

## What's included

### Documentation (`docs/`)
- **`CLAUDE.md`** - AI development guide (entry point for Claude Code)
- **`conventions.md`** - code patterns, the RSC boundary, import rules
- **`process-<id>.md`** - the process this repo runs, imported by `CLAUDE.md` § Process; the starter ships a TODO there, a project replaces it at setup (`/said:setup --fix`)
- **`idea.md` / `vision.md`** - project context templates
- **`adr/ADR-NEXT-SXX`** - STARTER ADRs, provided by the starter (repo structure, stack, features, versions and upgrades, service modules, DI, deployment, rendering/SEO, client state, error handling, release procedure)
- **`features/`, `ux/`, `qa/`** - feature-spec + task-log stencils, UX shape specs, quality-gate checklists

### The Next app (`web/`)
- **`src/app/`** - routes: home, blog index, its further pages and `[slug]`, `contact`, `sitemap`/`robots`, `api/health`, `error`/`not-found`/`loading` boundaries
- **`src/features/blog/`** - the reference feature: `server/` loaders (RSC + `cache()`), prop-driven components
- **`src/features/contact/`** - the example of a form: a Server Action with Zod, one client component; it sends nothing yet
- **`src/lib/cms/`** - the **content contract** + adapters (see below)
- **`src/lib/env.ts` + `src/instrumentation.ts`** - boot-time env validation (fail-fast, ADR-NEXT-S10)

### The CMS library (`web/src/lib/cms/`) - copy-paste into any derived project
A single `CmsClient` contract with swappable adapters (ADR-NEXT-S06):

- `cms-client.ts` - the contract + domain types (`Post`, `Seo`, …). No provider dependency.
- `mdx.ts` - **MDX adapter** (default): reads `web/content/blog/*.mdx`.
- `wordpress.ts` + `wordpress-text.ts` + `rank-math.ts` - **WordPress adapter** (optional): `wp-json` REST, Zod-validated, SEO via Rank Math. Lift these three files to add a WordPress source.
- `create-cms-client.ts` - env-selected factory. Consumers call this, never an adapter.

SEO rides `post.seo` (ADR-NEXT-S07): `generateMetadata`, JSON-LD, and `sitemap.ts` read the contract - never a vendor API.

## WordPress (optional)

The site runs on MDX alone and needs none of this. To switch WordPress on, start the throwaway local stack, or use the address of your own WordPress:

```bash
cd server
cp .env.example .env
docker compose up -d        # WordPress at http://localhost:8080
```

Then in `web/.env`: `CMS_CLIENT=wordpress` and `WORDPRESS_API_URL=http://localhost:8080`, and `cd web && make dev` - the blog renders from WordPress through the same contract, no source changes (ADR-NEXT-S05). Setup details: [`server/README.md`](server/README.md).

An image is built from the MDX posts: a container started with `CMS_CLIENT=wordpress` shows the seed content until the first hourly renewal.

To take WordPress out: delete `server/`, `wordpress.ts`, `wordpress-text.ts`, `rank-math.ts` and `wordpress.test.ts` in `web/src/lib/cms/`, and the `case "wordpress"` in `create-cms-client.ts`; `make pre-commit` then passes. What is left in `web/src/lib/env.ts` and `web/.env.example` does nothing and can go too.

## Commands

From `web/`, run through `make` (the command facade → `package.json` scripts):

```bash
cd web
make dev          # dev server
make build        # production build (standalone) - R-GATE-BUILD
make lint         # R-GATE-LINT
make typecheck    # R-GATE-TYPECHECK
make test         # R-GATE-TEST
make pre-commit   # all gates
```

## After cloning

1. Update the name in `web/package.json`; write `docs/idea.md`, a blank for your product; `docs/vision.md` describes the starter's architecture, so keep what holds for your project and change the rest.
2. Rename the site: a visitor sees "said-next" as the title and the header link in `web/src/app/layout.tsx`, with a description of the starter there, and in the text of the home page, `web/src/app/page.tsx`.
3. Replace the seed post in `web/content/blog/`: a post starts with `title`, `date` and `excerpt`, and the type `Frontmatter` in `web/src/lib/cms/mdx.ts` lists every field; wire your CMS via `web/.env` if you have one.
4. The example features: `blog` is the content site itself, keep it as the pattern to copy. The `contact` form thanks the visitor and sends nothing: put your email or CRM service into `web/src/features/contact/server/submit.ts`. If you need no form, delete `web/src/features/contact/`, `web/src/app/contact/`, the Contact link in `web/src/app/layout.tsx` and the `/contact` line in `web/src/app/sitemap.ts`. After you delete a route, delete `web/.next` too, or `make typecheck` still looks for it.
5. Pick a styling layer (`web/src/app/globals.css` is intentionally minimal - ADR-NEXT-S02).
6. **Switch the process on:** install the `said` plugin, 1.0.1 or later (`claude plugin marketplace add saidkit/said-skills`, then `claude plugin install said@saidkit`), and run `/said:setup --fix`. It offers `docs/process-said.md` or a process file of your own, and on your yes writes the import line in place of the TODO under `## Process` in `CLAUDE.md`. Until then `/said:setup` reports a BLOCKER.
7. Read `CLAUDE.md`, then `docs/adr/README.md` for the decision landscape.
8. Create your first feature: a spec `docs/features/<FEAT>-01.md` and its task log `docs/features/<FEAT>-01.tasks.md`, where `<FEAT>` is a short name in capitals that you choose, for example `SHOP-01.md`, with `/said:scope-grill <idea>` and then `/said:architect`, or by hand from `template.md` and `template-tasks.md` there.

## License

MIT - see [LICENSE](./LICENSE).
