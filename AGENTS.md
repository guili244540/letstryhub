# Git policy

Read-only git commands (status, diff, log, show, etc.) are allowed and encouraged
for inspecting the repository.

Do not commit, push, create branches, stash, or otherwise modify git state.
In local sessions, make file edits only and leave the repository in a
dirty working state; the owner handles all state-changing git operations.
Never assume whether changes are committed; check `git status` first.

In remote coding sessions (Vibe Code Web sandboxes), creating a working
branch, committing to it, and opening a pull request is allowed as the
final step of the task. Never push directly to main. `development` and
`experimental` are the two integration branches: working branches should
be cut from one of them (not from `main`) and pull requests should target
that same branch. The owner handles promoting integration branches to
`main`.

Before starting any changes, the agent must ask the owner which
integration branch to work from: `development` or `experimental`. The
answer decides both the base branch and the PR target. If the owner does
not answer, default to `development` and state that assumption
explicitly.

Before committing (and especially before pushing), verify the branch is
still usable:

1. Check the current branch (`git branch --show-current`) and the state
   of its pull request (`gh pr view <branch> --json state`).
2. If the PR was already merged (or the branch was deleted), do not
   push to it: create a fresh branch cut from the up-to-date base
   branch (`origin/development` or `origin/experimental`, whichever the
   task targets) and move the commits there (rebase), then open a new PR.
3. If no PR exists yet for the branch, open one after the first commit
   rather than letting a branch accumulate work without review.

This avoids a common failure mode: the owner merges a PR while the agent
is still working, so a later commit lands on a dead branch and never
reaches `development`.


# Development

- Keep the bpmn.io watermark visible (license requirement).
- **Repository layout**: each diagram type lives in its own top-level
  folder — `bpmn/` (diagram, page, src) and `dmn/` (diagram, page, src,
  mirroring `bpmn/`; the DMN editor/viewer landed via
  `archive/EVOLUTION261205.md`). The root keeps the shared build
  tooling and docs: `package.json`, `vite.config*.js`, `index.html`,
  `viewer.html`, `scripts/`, `scratchpad/`, `dist/` (build output),
  `.github/`, `AGENTS.md`, `README.md`.
  When the DMN app is built out, its sources/pages/scripts go under
  `dmn/` the same way, and the root tooling is extended to serve them.
- **Single-source architecture in place** (the transition is complete;
  the archived plan is `archive/EVOLUTION261030.md`): every piece of CSS and
  JavaScript shared between the surfaces lives in exactly one module
  under `bpmn/src/`, and all derived artifacts are regenerated from it by
  `npm run inline-lib` (+ `npm run build` for `dist/`). The shared
  modules and how they reach each surface:
  - `bpmn/src/comment-popup-style.js` + `bpmn/src/comments.js` — click popup
    (CSS + DOM/logic) — `#comment-popup-module` marker block.
  - `bpmn/src/links.js` — attribute read/write, canvas markers,
    popup text builders (`buildPopupText` grouped, `buildFlatPopupText`
    flat) — `#links-module` marker block.
  - `bpmn/src/zoom-controls.js` — zoom strip — `#zoom-controls-module` marker
    block.
  - `bpmn/src/properties-panel.js` — properties/link panel —
    `#properties-panel-module` marker block (editor pages only).
  - `bpmn/src/page-style.js` — shared page CSS, injected at runtime as
    `<style id="page-style">` — `#page-style-module` marker block.
  - The Vite app imports the modules; the standalone editor pages receive
    them as the marker blocks in `<head>`; the export template receives
    them as its `modules` parameter and embeds them in every exported
    page and in `bpmnSample.html`.
  Marker-block execution order matters: `#links-module` must run
  before `#properties-panel-module` (its `links.js` import is stripped
  during inlining).
  To change shared CSS/JS, edit the `bpmn/src/` module and regenerate with
  `npm run inline-lib` (`npm run check:pages` verifies the sync without
  writing); the copies in the standalone pages are generated output.
  Inlinable modules must stay dependency-free: no bare imports
  (`bpmn-js/...`), no Vite-specific syntax (`?raw` — allowed only in the
  never-inlined wrapper `bpmn/src/export-page.js`), no `</script` or `</style`
  sequences anywhere in the file (checked by `scripts/inline-lib.mjs`).
  Genuinely per-surface code stays in its surface (open/save/export
  buttons, `file://` messaging, label prefixes passed as parameters —
  e.g. the editor's "Implementation – " popup labels, the flat labels of
  exported pages, `ctrlRequired`).
- **Evolution plans** live in `EVOLUTION.md` (currently the empty
  placeholder). Completed plans are archived
  read-only with dated names: `archive/EVOLUTION261030.md` (single-source
  CSS/JS architecture), `archive/EVOLUTION261030_2.md` (standalone editor
  download from the dist site) and `archive/EVOLUTION261205.md` (DMN
  editor/viewer on dmn-js); short summaries live in the README
  "Changelog" section, not here. When a new architectural evolution
  is agreed, write its plan in `EVOLUTION.md` (same structure: goal →
  inventory → rules → slices → constraints → verification), and when
  it completes, archive it in `archive/` with a dated name
  (`EVOLUTIONyymmdd.md`) and reset `EVOLUTION.md` to the empty
  placeholder. While a plan is in progress, AGENTS.md and README.md
  carry a "transition in progress" notice, exactly as
  `archive/EVOLUTION261030.md` describes.
- The Vite app (`bpmn/src/`) and the standalone pages (`bpmn/page/`) are parallel
  implementations: a behavior change is only complete once the standalone
  pages reflect it too (directly or via `export-page.js`).
- Element-level behaviors (links, comments, markers, click popups, zoom
  controls...) exist on several parallel surfaces and have diverged
  before (a feature shipped in the editor and exported pages but not in
  the viewer). When adding or changing one, walk the full surface matrix
  and cover every applicable surface in the same change:
  - editor: `bpmn/src/modeler.js` + `bpmn/src/properties-panel.js` ->
    `bpmn/page/bpmnEditorOnLine.html` -> `bpmn/page/bpmnEditor.html` (generated)
  - viewer: `bpmn/src/viewer.js` -> `bpmn/page/bpmnSample.html` (generated from
    `bpmn/src/export-template.js` by `npm run inline-lib`; never hand-edit it)
  - export: `bpmn/src/export-template.js` is the single source of the export
    template. `bpmn/src/export-page.js` (Vite) and the `#export-template` block
    injected into the editor pages by `npm run inline-lib` both use it;
    `bpmn/page/bpmnSample.html` is generated from it too. Never duplicate the
    template elsewhere: change `bpmn/src/export-template.js` and regenerate.
  - dmn: `dmn/src/dmn-modeler.js` + `dmn/src/dmn-viewer.js` +
    `dmn/src/dmn-export.js` -> `dmn.html` / `dmn-viewer.html` (Vite) ->
    `dmn/page/dmnEditorOnLine.html` -> `dmn/page/dmnEditor.html` (generated)
    and `dmn/page/dmnSample.html` (generated); sample diagram
    `dmn/diagram/sample.dmn`. DMN is toolbar-only (clean, open, save,
    save-as, export, download standalone) — no links, comments, popups,
    markers, zoom strip or properties panel. The export template
    (`bpmn/src/export-template.js`) is shared: BPMN is its default flavor,
    DMN callers pass `options` (`viewerCtor: 'DmnJS'`, `dataId: 'dmn-data'`,
    `kind: 'DMN'`, `setup`, `onImported`) and their own lib/modules.
  Shared attribute reading/writing belongs in `bpmn/src/links.js` (or another
  shared module), not duplicated per file; the copies in the standalone
  pages are generated and regenerated by `npm run inline-lib`. Before
  opening a PR, re-check
  each surface against the matrix; a feature present on one surface and
  missing on another is an incomplete change, not a follow-up.
- Develop features in the Vite app (`index.html` + `bpmn/src/`) first:
  `npm run dev` serves only that app at localhost:5173 — the files under
  `bpmn/page/` are not part of it and changing them alone has no effect there.
- `npm run build` copies `bpmn/page/bpmnEditor.html` into `dist/` (a plugin in
  `vite.config.js`), and the editor app header downloads it via the
  "Download standalone editor" button. If that copy step ever breaks,
  the dist-deployed site loses the download — keep the button and the
  copy plugin in sync.
- After changing `bpmn/page/bpmnEditorOnLine.html`, `bpmn/src/export-template.js`,
  or `bpmn/diagram/sample.bpmn`, regenerate the derived pages with
  `npm run inline-lib`; never hand-edit `bpmn/page/bpmnEditor.html` or
  `bpmn/page/bpmnSample.html`.
- The sample diagram lives in `bpmn/diagram/sample.bpmn` (the single source of
  truth). Never paste diagram XML into a page by hand: edit the .bpmn file
  and run `npm run inline-lib`, which injects it into the `#bpmn-data`
  blocks of the standalone pages. `npm run check:pages` verifies the sync
  without writing (exits non-zero on drift) — use it in CI or before
  merging.
- `bpmn/page/lib/*.js` and the inlined lib assets are generated output
  (`npm run build:extras`, `npm run inline-lib`) — do not edit them by hand.
- `bpmn/page/bpmnSample.html` is generated output too (`npm run inline-lib`),
  built from `bpmn/src/export-template.js` — do not edit it by hand.
- bpmn-js is vendored at a pinned version (18.31.0); do not upgrade it
  casually — upgrades require regenerating bundles and re-checking licenses.
- The Ehub extension descriptor in `bpmn/src/ehub.json` must stay identical to
  the inline copy in `bpmn/page/bpmnEditor.html`.
- There is no test suite: verify changes in the browser with `npm run dev`
  (editor and viewer), and test exported pages by opening them from the file
  system, not only via the dev server. In headless sandboxes where a browser
  is unavailable, run the builds and state clearly which checks were not
  performed so the owner can verify them after pulling the PR.