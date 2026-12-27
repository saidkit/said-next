# Upgrade playbook said-next-0.4.0 -- the short task and spec forms, one Checker gone, a project always runs a process

- rollout: said-next-0.4.0
- plugin: said >=1.0.1
- from: said-next@0.3.0
- to: said-next@0.4.0
- after: said-next-0.3.0

One ordered pass that brings a lane stamped 0.3.0 onto said-next 0.4.0. The release follows said 1.0.0 and 1.0.1: the short spec and task templates, the process file, the Checker `completeness` out of `SAID.reviewers:` and of the UX pages, one review of the screens a feature, and a `## Process` section that always holds one live import. A step already done is a no-op. **Docs only: nothing under `web/` or `server/` changes, no paid run, no commit unless the project's owner asks.**

## Preconditions

- **said 1.0.0 and 1.0.1 first.** The lane has walked the said plugin's own playbooks `said-1.0.0` and `said-1.0.1` (`upgrade/` of the plugin's repository) to the stamp `SAID.version: said@1.0.1`. They ask again the questions open tasks wait on, remove the Checkers the plugin no longer has, name the scripts of your own to mend, and switch a process on. Where `said-1.0.0` replaces the two templates, use the files of step 2 below. What one playbook has done is a no-op in the other.
- **The stamp** of the lane reads `SAID.starter: said-next@0.3.0`. A lane stamped below it walks the earlier playbooks first, each with its own source and its own checks.
- **The source:** a checkout of the 0.4.0 release commit of the starter, in any folder. Below it is `R`; the steps copy from it.
- **The owner decides.** Each change of `CLAUDE.md`, an ADR, a rules page or a checklist is shown as exact lines and waits for a yes.
- **A lane whose `docs/` is a git repo of its own** changes and commits the files under `docs/` in that repo.
- **Bash:** the blocks below are bash (in zsh, run `bash` first) and only read. `T` is the lane root, the directory holding the `CLAUDE.md` with the `## Lane` block, `SAID_PLUGIN` the said plugin directory, the folder that holds `skills/`. Each block exits 0 only when its step is done.

## Order (each step presupposes the prior)

The ADR copies first, then the forms, then the pages that speak of them, then the live import, which switches on the process file step 2 brought. The stamp goes last: a stamp set before the other steps claims a walk that has not happened.

## Step 1 -- The S01 and S04 copies

Replace the lane's copies of `ADR-NEXT-S01` and `ADR-NEXT-S04` with `R`'s files, body verbatim; keep any section the lane added. In S01 one section changed, "The process is a file the instructions import", and one `**Amended:**` line came in. In S04 two lines changed: the Problem paragraph states the stamp rule in words, and the last line names the lane's own stack record (`ADR-NEXT-S02` in `R`). Check with C1.

## Step 2 -- The templates, the features page and the process file

1. **`docs/features/template.md` and `docs/features/template-tasks.md`:** bring to `R`'s text. The lane keeps its id shape (`<FEAT><NN>-NEXT-<NN>` in `R`), its ADR prefix, its surfaces and any section it added. The spec is Purpose, Non-goals, Sources and Requirements, each requirement with its acceptance lines. A task is an outcome title, Status, Covers, Why, Decisions and Acceptance, then `### Fix` and `### Notes` at its close. Specs and tasks already written stay as they are; they still read.
2. **`docs/features/README.md`:** the `/said:add-task` line shows `[bug] [lane=<LANE>]`; a priority does nothing any more. The line on `docs/screens/` goes in a lane that has no such folder. A lane that keeps one leaves the line, without the words "Refs / Reading list".
3. **`docs/process-said.md`:** take `R`'s file whole. In it `/said:review-ux` runs once a feature, before `/said:review-qa`, and at a task's close only where the task asks for it. A lane that changed its copy carries its own lines over by hand and shows them to the owner. A lane that runs another process, its own `docs/process-<id>.md`, skips this item; C2 then reads `process file: another`.

Check with C2.

## Step 3 -- The `CLAUDE.md` lines and the README line

Propose to the owner as one diff:

1. `SAID.reviewers:` loses `completeness`: `[web-ux]`, with any Checker of the lane's own.
2. In the shortname table the `earn-its-place-ADR` row names `/said:review-qa` alone. The rows `feature-structure-ADR` and `service-adapter-ADR` end with "a lane's rule lines / a task that cites it": a task has no `Refs:` line any more.
3. In the comment under `## Process` these words go: `; to switch the process off, comment out the import`. `R`'s last sentence there, on the TODO, is about the starter: a lane leaves it out.
4. In a lane that kept the starter's `README.md`, the line on `process-<id>.md` ends with `; replace or switch it off there`: these words go too.

Check with C3.

## Step 4 -- The UX and QA pages

1. **`docs/ux/feature-ux-rules.md`:** the section "The `completeness` Checker" goes, and "+ the `completeness` oracle" at the head. The middle dots of the header line become commas, "No token/count echoed ... the consumer HALTs." becomes "A missing token or count is a remark.", and the verdict file is one a feature, `review-<checker-id>-<feature-id>.md`: "Every Checker run writes" becomes "The Checker's one run a feature writes". The rules, their count and the token do not change.
2. **`docs/ux/feature-ux-grammar.md`:** stays, `/said:uxtoc` reads it. The section "Trust tiers", the key `oracle-containers:` and the two mentions of the removed check go. The header line, the containers and the token do not change.
3. **`docs/ux/feature-ux-checklist.md`:** the head says that the review runs once a feature, and a section "Reference screens" comes in. Name there, by shape, a screen of your own to compare a new one with; with none named, none is compared.
4. **`docs/ux/README.md`** and **`docs/qa/feature-qa-checklist.md`:** the lines that speak of `Refs`, a `Reading list` or a run of the QA checklist at a task's close come to `R`'s words.

A lane keeps its own rules, containers and checklist lines. Check with C4.

## Step 5 -- The live import

Run C5. Nothing to do where it names a process, the usual case after `said-1.0.1`. Else run `/said:setup --fix`: it offers a process file and the exact line, and writes them on the owner's yes. The line takes the place of the TODO or of the import in a comment. Check with C5.

## Step 6 -- Stamp the lane

Set by hand, last: `SAID.starter: said-next@0.4.0` in the `## Lane` block, proposed to the owner as a diff. `SAID.version:` was set by the plugin's own playbooks and stays, said@1.0.1 or later. The change of the `## Lane` block makes the test rows of every gate record read `gate owed` once: run `/said:review-qa <feature-id>` of an open feature after the stamp, not before. Check with C6, then run the lane's `SAID.commands:` line: it passes as it did before the walk.

## Verify

**C1 -- the ADR copies.** `R` is the checkout of the 0.4.0 release commit. Expect `S01 copy: ok`, `S04 copy: ok`.

```bash
T="${T:-.}"; N=0
s=$(ls "${R:?set R to the checkout of the 0.4.0 release commit}"/docs/adr/ADR-*-S01-*.md 2>/dev/null | head -n 1)
f=$(ls "$T"/docs/adr/ADR-*-S01-*.md 2>/dev/null | head -n 1)
part() { awk '/^## /{p=0} /^## The process is a file the instructions import$/{p=1} p' "$1"; }
if [ -n "$s" ] && [ -n "$f" ] && grep -qF '(said-next 0.4.0:' "$f" && [ "$(part "$f")" = "$(part "$s")" ]; then echo "S01 copy: ok"
else echo "S01 copy: not 0.4.0 (${f:-absent})"; N=$((N+1)); fi
f=$(ls "$T"/docs/adr/ADR-*-S04-versions-and-upgrades.md 2>/dev/null | head -n 1)
if [ -n "$f" ] && grep -qF "a hand-set marker per release, a release history, marker not migration" "$f" && ! grep -qF "(the stamp rule: the marker, the release history" "$f"; then echo "S04 copy: ok"
else echo "S04 copy: not 0.4.0 (${f:-absent})"; N=$((N+1)); fi
exit $N
```

**C2 -- the templates and the process file.** Expect `spec template: ok`, `tasks template: ok`, `features page: ok`, `process file: ok` (or `process file: another`).

```bash
T="${T:-.}"; N=0; F="$T/docs/features"
if grep -q '^## Requirements' "$F/template.md" && grep -q '^## Purpose' "$F/template.md" && ! grep -qE '^## (What & Why|Acceptance Criteria|Definition of Done|Feature Tasks|Context to load)' "$F/template.md"; then echo "spec template: ok"; else echo "spec template: older form"; N=$((N+1)); fi
if grep -q '^### Why' "$F/template-tasks.md" && grep -qF '**Covers:**' "$F/template-tasks.md" && grep -qF -- '`- <id>-A: <option>`' "$F/template-tasks.md" && ! grep -qE '^### (Problem|Approach|Reading list)|^\*\*(Priority|Refs|Files):' "$F/template-tasks.md"; then echo "tasks template: ok"; else echo "tasks template: older form"; N=$((N+1)); fi
if [ ! -f "$F/README.md" ]; then echo "features page: absent"; N=$((N+1))
elif grep -nE '\[priority=|Reading list' "$F/README.md"; then echo "features page: older form"; N=$((N+1)); else echo "features page: ok"; fi
P="$T/docs/process-said.md"
if grep -qE '^@([^ ]*/)?process-' "$T/CLAUDE.md" && ! grep -qE '^@([^ ]*/)?process-said\.md' "$T/CLAUDE.md"; then echo "process file: another"
elif grep -qF 'is committed when its checks pass, and again at its close' "$P" && grep -qF '/said:review-ux <feature-id>' "$P" && ! grep -qF 'Rules applied:' "$P"; then echo "process file: ok"
else echo "process file: not 0.4.0"; N=$((N+1)); fi
exit $N
```

**C3 -- the `CLAUDE.md` lines and the README line.** Expect `reviewers: ok`, `shortname rows: ok`, `comment: ok`.

```bash
T="${T:-.}"; N=0; C="$T/CLAUDE.md"
[ -f "$C" ] || { echo "no CLAUDE.md under T"; exit 1; }
L="$(grep -E '^[[:space:]]*[-*]?[[:space:]]*SAID\.reviewers:' "$C")"
case "$L" in "") echo "reviewers: no such key"; N=$((N+1)) ;; *completeness*) echo "reviewers: still names completeness"; N=$((N+1)) ;; *) echo "reviewers: ok" ;; esac
if grep -nE '^\| earn-its-place-ADR .*/said:debrief|^\| [a-z-]+-ADR .*`Refs:`' "$C"; then echo "shortname rows: older form"; N=$((N+1)); else echo "shortname rows: ok"; fi
if grep -n 'to switch the process off' "$C" || grep -nF 'replace or switch it off there' "$T/README.md" 2>/dev/null; then echo "comment: still offers to switch the process off"; N=$((N+1)); else echo "comment: ok"; fi
exit $N
```

**C4 -- the UX and QA pages.** Expect `UX and QA pages: ok`; else the lines still to change stand above.

```bash
T="${T:-.}"; N=0; U="$T/docs/ux"
[ -f "$U/feature-ux-rules.md" ] || { echo "no docs/ux/feature-ux-rules.md under T"; exit 1; }
grep -nHE 'said-checker:[[:space:]]*completeness|`completeness`|[Cc]ompleteness Checker|consumer HALTs|review-<checker-id>-<task>' "$U/feature-ux-rules.md" && N=1
grep -nHE '`completeness`|completeness capture|^oracle-containers:|hollow FAIL' "$U/feature-ux-grammar.md" 2>/dev/null && N=1
grep -qF '/said:review-ux <feature-id>' "$U/feature-ux-checklist.md" 2>/dev/null && grep -q '^## Reference screens' "$U/feature-ux-checklist.md" || { echo "feature-ux-checklist.md: older head"; N=1; }
grep -nHE 'Reading list|`Refs`' "$U/README.md" 2>/dev/null && N=1
grep -nHE 'reads this file at task close|`Refs:` lines' "$T/docs/qa/feature-qa-checklist.md" 2>/dev/null && N=1
[ $N = 0 ] && echo "UX and QA pages: ok"
exit $N
```

**C5 -- the process.** Expect `process: <id> (@<file>)`.

```bash
T="${T:-.}"
OUT="$(python3 "${SAID_PLUGIN:?set to the said plugin directory}/skills/setup/setup_check.py" --root "$T" 2>&1)"
if printf '%s\n' "$OUT" | grep -F '[BLOCKER] ## Process'; then echo "process: none on"; exit 1; fi
printf '%s\n' "$OUT" | sed -n 's/^ *\(process: .*\)$/\1/p' | grep . || { echo "process: not checked (is the plugin 1.0.1 or later, and T the lane root?)"; exit 1; }
```

**C6 -- the stamp.** Expect `SAID.starter: said-next@0.4.0`.

```bash
T="${T:-.}"
grep -nE 'SAID\.starter:[[:space:]]*said-next@0\.4\.0([^0-9]|$)' "$T/CLAUDE.md" || { echo "stamp: not 0.4.0"; exit 1; }
```
