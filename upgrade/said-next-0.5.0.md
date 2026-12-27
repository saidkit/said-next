# Upgrade playbook said-next-0.5.0 -- the container builds, tests ship, WordPress shows every post, the documents match the code

- rollout: said-next-0.5.0
- plugin: said >=1.0.1
- from: said-next@0.4.0
- to: said-next@0.5.0
- after: said-next-0.4.0

One ordered pass that brings a lane stamped 0.4.0 onto said-next 0.5.0. Unlike 0.4.0, this release changes the app under `web/`. A step already done is a no-op. No commit unless the project's rules or its owner ask for one.

## What changes for a project

- **Node 22.13 or later in 22, or 24 and up**, on every machine and in CI. The test runner does not start on Node 20.9, the floor named before.
- **The image needs the site's address when it is built:** `docker build --build-arg SITE_URL=https://www.example.com .`. Static pages carry the address, so each public address has its own image. A pipeline that builds the image must pass it.
- **`make pre-commit` runs the tests too**, and `make start` serves the standalone build, so it needs `make build` first.
- **`zod` 4 and `next-mdx-remote` 6** are majors. Schemas of your own keep working if they use what the starter used. In a post, `{expressions}` still run; a site that renders MDX written by strangers removes `blockJS: false` in `Article.tsx`.
- **The blog index is paged** by 20 at `/blog/page/<n>`, and the sitemap reads every post. A CMS adapter of your own must honour `page` and `perPage` and return the count of all posts as `total`.

## Preconditions

- **The stamp** of the lane reads `SAID.starter: said-next@0.4.0`. A lane stamped below it walks the earlier playbooks first.
- **The source:** a clone of the starter with its tags, at the 0.5.0 release commit, in any folder. Below it is `R`.
- **A clean git tree** in the lane, so that every change of this pass can be read as a diff and undone.
- **The owner decides.** Each change of `CLAUDE.md`, an ADR or a checklist is shown as exact lines and waits for a yes.
- **Bash:** the blocks are bash (in zsh, run `bash` first), one shell for the whole pass. `T` is the lane root, the directory holding the `CLAUDE.md` with the `## Lane` block. The blocks of steps 1 and 2 define and use `plan`; the check blocks only read, and each exits 0 only when its step is done.

## Order (each step presupposes the prior)

The plan first, as it compares the lane with 0.4.0. Then the files, the merges, the documents. The stamp goes last: a stamp set before the other steps claims a walk that has not happened.

## Step 1 -- The plan, and what to leave alone

Set `R`, `T` and `SKIP`, then print the plan. It compares each file the release changed with the lane's copy and writes nothing.

`SKIP` names the paths to leave as they are, separated by spaces:

- **A test runner of your own:** `web/vitest.config.mts` and the starter's tests (each `new` line that ends in `.test.ts`), or port them. Keep your `test` script, leave `vitest` out of `package.json`, and after step 2 point the Makefile's `test-one` at your runner. The Testing row of `ADR-NEXT-S02` and the `R-GATE-TEST` line then name your runner.
- **A dockerfile of your own:** `web/dockerfile`, `web/.dockerignore`. Then check five things in yours: every stage is on Node 22.13 or later (`node:22-alpine`; pnpm refuses the install below it); `SITE_URL` is a build argument, the build fails without it, and the running image has the same value; no `.env` file gets into the image; `public/` and `.next/static` are copied beside the standalone server; the server's user can write `.next/cache`, where renewed pages go.
- **WordPress taken out:** `web/src/lib/cms/wordpress-text.ts`, `web/src/lib/cms/wordpress.test.ts`.

```bash
R="${R:?set R to the clone of the starter at the 0.5.0 release commit}"; T="${T:-.}"; SKIP="${SKIP:-}"
old() { git -C "$R" show "said-next-v0.4.0:$1" 2>/dev/null; }
plan() {
  git -C "$R" diff --name-status --no-renames said-next-v0.4.0 HEAD -- web server docs | while IFS="$(printf '\t')" read -r s f; do
    part=$(printf '%s\n' "$f" | sed -nE 's#^(web/src/(features|app)/[^/]+)/.*#\1#p')
    case " $SKIP " in *" $f "*) echo "skip   $f"; continue ;; esac
    if [ "$s" = D ]; then
      [ -e "$T/$f" ] || continue
      if old "$f" | cmp -s - "$T/$f"; then echo "remove $f"; else echo "merge  $f"; fi
    elif [ ! -e "$T/$f" ]; then
      if [ "$s" = A ] && { [ -z "$part" ] || [ -d "$T/$part" ]; }; then echo "new    $f"; else echo "gone   $f"; fi
    elif cmp -s "$R/$f" "$T/$f"; then echo "done   $f"
    elif old "$f" | cmp -s - "$T/$f"; then echo "copy   $f"
    else echo "merge  $f"; fi
  done
}
plan
```

- `copy`: the lane never changed the file, take `R`'s. `new`: the file did not exist. `remove`: it moved elsewhere.
- `merge`: the lane changed it; step 3. A merged file stays `merge` in a later run of the plan; C1 and C2 say when it is done.
- `gone`: the lane deleted the file or the example feature it belongs to; it stays deleted. The sitemap lists `/contact`: a lane without that page deletes the line from `web/src/app/sitemap.ts` after step 2. ADR files that the lane renamed also show as `gone`: treat those as `merge`.

## Step 2 -- Copy

Show the owner the `docs/adr/` and `docs/qa/` lines of the plan first. Then:

```bash
plan | while read -r v f; do
  case "$v" in
    copy|new) mkdir -p "$(dirname "$T/$f")" && cp "$R/$f" "$T/$f" ;;
    remove) rm "$T/$f" ;;
  esac
done
plan | grep -E '^(merge|gone|skip)'
```

## Step 3 -- Merge by hand

For each `merge` line, read `git -C "$R" diff said-next-v0.4.0 HEAD -- <file>` and carry the change over. The usual ones:

1. **`web/package.json`:** the `engines` block; the scripts `start` and `test`; `next` and `eslint-config-next` `^16.4.6`, `next-mdx-remote` `^6.0.0`, `zod` `^4.6.7`; `vitest` `^4.1.12` in `devDependencies`, unless you keep your own runner.
2. **`web/pnpm-lock.yaml`:** a lane that added no package takes `R`'s file. Any other lane keeps its own, runs `make install`, then `pnpm update` in `web/` for the transitive packages, and restores the ranges in `package.json` if that rewrote them. `pnpm audit --prod` shows what is left.
3. **`web/Makefile`:** the targets `deps`, `test`, `test-one` and `start`, and `pre-commit: lint typecheck test build`. With a runner of your own, `test-one` calls it.
4. **`web/next.config.ts`:** `agentRules: false`, `outputFileTracingRoot` and `turbopack.root`.
5. **`web/src/app/globals.css`:** the pager's lines. **`web/src/app/sitemap.ts`:** the `revalidate` line, and `/contact` if you have the page.
6. **`docs/conventions.md`, an ADR:** `R`'s text, with the sections and rules of your own kept.

Then `cd web && make install`, delete `web/.next` (the types of moved files stay there otherwise), and `make pre-commit`. Check with C1 and C2.

## Step 4 -- The `CLAUDE.md` lines

Propose to the owner as one diff, from `git -C "$R" diff said-next-v0.4.0 HEAD -- CLAUDE.md`:

1. **Development Commands:** the Node sentence, `make install`, `make test`, `make test-one K=<pattern>`; "(husky / CI entry point)" goes, unless the project has made one.
2. **Navigation Map:** the Tests row, and the note on the shared UI folder.
3. **Claude Code Reminders:** the **Quality Gates** line. **Quality Gates:** the checklist of four gates in place of the paragraph.
4. **Earned rules:** the new `R-GATE-TEST` line; in `R-NEXT-04`, "the S04 contract" becomes "the content contract (`ADR-NEXT-S06`)".

A lane that kept the starter's `README.md` takes what it wants from `R`'s: the WordPress section and the Commands block changed. Check with C3.

## Step 5 -- Stamp the lane

Set by hand, last: `SAID.starter: said-next@0.5.0` in the `## Lane` block, proposed to the owner as a diff. `SAID.version:` stays. Check with C4, then run the lane's `SAID.commands:` line: exit 0.

## Verify

**C1 -- the packages.** Expect `packages: ok`.

```bash
T="${T:-.}"; N=0; P="$T/web/package.json"
[ -f "$P" ] || { echo "no web/package.json under T"; exit 1; }
grep -q '"node": "^22.13.0 || >=24.0.0"' "$P" || { echo "engines: absent"; N=1; }
grep -q '"test":' "$P" || { echo "test script: absent"; N=1; }
grep -q '"start": "next start"' "$P" && { echo "start script: still next start"; N=1; }
grep -qE '"next": "[^"]*16\.([4-9]|[1-9][0-9])\.' "$P" || { echo "next: below 16.4"; N=1; }
grep -qE '"zod": "[^"0-9]*3\.' "$P" && { echo "zod: still 3"; N=1; }
grep -qE '"next-mdx-remote": "[^"0-9]*[1-5]\.' "$P" && { echo "next-mdx-remote: still 5"; N=1; }
[ $N = 0 ] && echo "packages: ok"
exit $N
```

**C2 -- the app and its documents.** Expect `app: ok`; else the lines still to change stand above.

```bash
T="${T:-.}"; N=0; W="$T/web"
[ -d "$W/src" ] || { echo "no web/src under T"; exit 1; }
for t in deps test; do grep -qE "^$t:" "$W/Makefile" || { echo "Makefile: no target $t"; N=1; }; done
grep -qE '^pre-commit:.* test( |$)' "$W/Makefile" || { echo "Makefile: pre-commit runs no tests"; N=1; }
grep -q 'process.exit(1)' "$W/src/instrumentation.ts" || { echo "instrumentation.ts: a wrong environment does not stop the server"; N=1; }
grep -q 'SITE_URL' "$W/dockerfile" || { echo "dockerfile: takes no SITE_URL"; N=1; }
grep -qE '^(\*\*/)?\.env' "$W/.dockerignore" || { echo ".dockerignore: .env files get into the image"; N=1; }
grep -rnF 'JSON.stringify(post.seo.jsonLd)' "$W/src/app" && N=1
[ ! -f "$W/src/lib/cms/wordpress.ts" ] || grep -q moveHeadToSite "$W/src/lib/cms/wordpress.ts" || { echo "wordpress.ts: older form"; N=1; }
grep -nHE '@/lib/content|getAllPosts' "$T/docs/conventions.md" && N=1
grep -nH '\.husky/pre-commit' "$T/docs/qa/feature-qa-checklist.md" && [ ! -d "$T/.husky" ] && [ ! -d "$W/.husky" ] && N=1
grep -q '/contact`' "$W/src/app/sitemap.ts" && [ ! -d "$W/src/app/contact" ] && { echo "sitemap.ts: lists /contact, the page is gone"; N=1; }
grep -qE 'FROM node:([0-9]|1[0-9]|2[01])[.-]' "$W/dockerfile" && { echo "dockerfile: Node below 22"; N=1; }
[ $N = 0 ] && echo "app: ok"
exit $N
```

**C3 -- the `CLAUDE.md` lines.** Expect `CLAUDE.md: ok`.

```bash
T="${T:-.}"; N=0; C="$T/CLAUDE.md"
[ -f "$C" ] || { echo "no CLAUDE.md under T"; exit 1; }
grep -q '^- \*\*R-GATE-TEST\*\*' "$C" || { echo "R-GATE-TEST: absent"; N=1; }
grep -q 'make test-one' "$C" || { echo "commands: no make test-one"; N=1; }
grep -nE 'three gate rules|the S04 contract' "$C" && N=1
[ $N = 0 ] && echo "CLAUDE.md: ok"
exit $N
```

**C4 -- the stamp.** Expect `SAID.starter: said-next@0.5.0`.

```bash
T="${T:-.}"
grep -nE 'SAID\.starter:[[:space:]]*said-next@0\.5\.0([^0-9]|$)' "$T/CLAUDE.md" || { echo "stamp: not 0.5.0"; exit 1; }
```
