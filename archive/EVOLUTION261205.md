# Evolution: DMN editor and viewer (toolbar only)

> **Status: IN PROGRESS.** This plan adds a DMN editor/viewer based on
> [dmn-js](https://github.com/bpmn-io/dmn-js) (the library behind
> https://demo.bpmn.io/dmn). Scope: the same *toolbar* as the BPMN editor —
> clean diagram, open, save, save as, export page, download standalone
> editor — plus a read-only sample viewer. **No element-level features**:
> no links, no comments, no click popup, no canvas markers, no zoom strip,
> no properties panel, no `ehub:*` attributes. Work slice by slice
> (section 4); each slice must leave `npm run check:pages` and
> `npm run build` green. When the plan is complete, archive this file in
> `archive/` with a dated name (`EVOLUTIONyymmdd.md`) and reset it to the
> empty placeholder. The structure that worked in the previous rounds is
> recorded in
> [archive/EVOLUTION261030.md](archive/EVOLUTION261030.md),
> [archive/EVOLUTION261030_2.md](archive/EVOLUTION261030_2.md),
> [archive/EVOLUTION261031.md](archive/EVOLUTION261031.md),
> [archive/EVOLUTION261031_2.md](archive/EVOLUTION261031_2.md) and
> [archive/EVOLUTION261102.md](archive/EVOLUTION261102.md), now complete.

## 1. Goal

A DMN toolkit parallel to the BPMN one, built on dmn-js, offering on every
surface (Vite app, standalone pages, exported pages, sample viewer):

- open / save / save-as / clean of `.dmn` files;
- export of the current diagram into a single, fully self-contained
  read-only viewer HTML file;
- a fully standalone, offline-capable DMN editor page (analogous to
  `bpmn/page/bpmnEditor.html`), downloadable from the app header.

Explicitly out of scope: `ehub:*` attributes, links, comments, click
popups, canvas markers, zoom strip, side properties panel, extra popup
fields — all of these stay BPMN-only.

Checkable when done: `dmn/` contains `diagram/`, `src/`, `page/` mirroring
the BPMN structure; `npm run dev` serves a DMN editor and viewer with the
six toolbar actions working; the standalone DMN pages work from `file://`;
an exported DMN page is self-contained; the BPMN surfaces are unchanged.

## 2. Current state (inventory)

- `bpmn/` is complete: `bpmn/src/` (`modeler.js`, `viewer.js`,
  `properties-panel.js`, `export-page.js`, `standalone-extras.js`,
  `ehub.json`, plus the shared modules `links.js`, `comments.js`,
  `comment-popup-style.js`, `zoom-controls.js`, `page-style.js`,
  `export-template.js`, `plain-module.js`); `bpmn/page/` holds
  `bpmnEditorOnLine.html` (source), `bpmnEditor.html` + `bpmnSample.html`
  (generated), and vendored `lib/` (pinned bpmn-js 18.31.0 + licenses);
  `bpmn/diagram/sample.bpmn` is the sample diagram.
- Root tooling is shared and DMN-agnostic: `package.json`,
  `vite.config.js` (inputs `index.html` + `viewer.html`, copies the
  standalone editor into `dist/`), `vite.config.extras.js`,
  `scripts/inline-lib.mjs` (generates the `bpmn/page/` derived pages),
  `.github/workflows/static.yml` (deploys `bpmn/page/` to Pages).
- `dmn/` currently contains only `dmn/diagram/sample.dmn` (exported from
  https://demo.bpmn.io/dmn).
- `dmn-js` is not yet a dependency; no dmn-js assets are vendored.

### 2.1 BPMN reference: how the toolbar features are implemented (what to transpose)

All six actions live in the BPMN editor header (`index.html` buttons) and
are wired in `bpmn/src/modeler.js`; the standalone editor
(`bpmn/page/bpmnEditorOnLine.html`) carries the same buttons inline.

| Feature | BPMN implementation | DMN transposition |
| --- | --- | --- |
| Clean diagram | `clean` button → `confirm()` → `openDiagram(EMPTY_DIAGRAM_XML)` (an empty `bpmn:definitions` string in `modeler.js`) | Same flow with an empty DMN `definitions` XML string (`dmn/src/dmn-modeler.js`) |
| Open | hidden `<input type="file" accept=".bpmn,.xml">` → `file.text()` → `modeler.importXML(xml)` | `accept=".dmn,.xml"` → `dmnModeler.importXML(xml)` |
| Save | `modeler.saveXML({ format: true })` → Blob download as `BpmnSource<timestamp>.bpmn` | `saveXML({ format: true })` → `DmnSource<timestamp>.dmn` |
| Save as | `window.showSaveFilePicker` with `suggestedName: ...dmn`-style name and `.bpmn/.xml` accept types; fallback to `prompt()` + Blob download | Same, with `.dmn` names/types |
| Export page | `saveXML` → `buildStandalonePage({ title, xml })` from `bpmn/src/export-page.js`, which wraps the single-source template `bpmn/src/export-template.js` and embeds the viewer lib as a JSON blob → Blob download `BpmnViewer<timestamp>.html` | A thin DMN wrapper around the same `export-template.js`, embedding the **dmn** navigated-viewer lib instead → `DmnViewer<timestamp>.html` |
| Download standalone editor | Fetch `bpmnEditor.html` (`/bpmn/page/bpmnEditor.html` in dev, relative `bpmnEditor.html` in the built app, extensionless fallback) → Blob download; `file://` shows a hint instead. The file is copied into `dist/` by a `vite.config.js` plugin | Same handler fetching `dmnEditor.html`; copy plugin also copies `dmn/page/dmnEditor.html` into `dist/` |

The read-only sample viewer (`bpmn/src/viewer.js` →
`bpmn/page/bpmnSample.html`) is a NavigatedViewer that imports the sample
XML — for DMN it is a dmn-js NavigatedViewer importing
`dmn/diagram/sample.dmn`, with no popup/zoom modules attached.

## 3. Design rules going forward

1. **Each slice is shippable on its own** and must leave
   `npm run check:pages` green, with the BPMN surfaces untouched
   (regression gate: `npm run build` + manual BPMN smoke test).
2. **Single-source stays single-source.** The DMN standalone pages are
   generated by `scripts/inline-lib.mjs` from the same sources as the BPMN
   ones where the code is generic — notably `bpmn/src/export-template.js`
   (export/ viewer page template) and `bpmn/src/page-style.js` (layout
   CSS). DMN-specific code lives under `dmn/` (`dmn/src/dmn-modeler.js`,
   `dmn/src/dmn-viewer.js`, DMN export wrapper). Never hand-edit generated
   pages; never duplicate the export template.
3. **No element-level features on DMN.** Do not wire `links.js`,
   `comments.js`, `zoom-controls.js` or `properties-panel.js` into the DMN
   surfaces, and do not add `ehub:*` attributes to `dmn/diagram/sample.dmn`
   — no DMN ehub moddle descriptor is needed at all.
4. **Handle dmn-js multi-view.** The dmn-js modeler switches between DRD,
   decision table and literal expression views (`views.changed`); the
   toolbar actions only need `modeler.importXML` / `saveXML`, which operate
   on the whole model, so no per-view wiring is required for this scope.
5. **Pin and vendor dmn-js** like bpmn-js: pinned version in
   `package.json`, dist bundles (modeler + navigated viewer), CSS and
   dmn-font assets plus upstream LICENSE texts vendored into
   `dmn/page/lib/`, bpmn.io watermark kept visible.
6. **Surface parity per slice**: a DMN feature is only done when it exists
   on the Vite app, the standalone pages, and the exported pages — walk
   the matrix in AGENTS.md (extended with `dmn/` rows) before declaring a
   slice complete.

## 4. Steps (slices, in order)

1. **Dependency and assets.** Add `dmn-js` (pinned) to `package.json`;
   vendor the dmn-js dist bundles (modeler + navigated viewer), CSS and
   dmn-font assets plus LICENSE texts into `dmn/page/lib/`.
   Verify: `npm install`, `npm run build`, `npm run check:pages` green.
2. **Vite DMN app.** Add root entries `dmn.html` (editor) and
   `dmn-viewer.html` (viewer) and register them as inputs in
   `vite.config.js`; create `dmn/src/dmn-modeler.js` (the six toolbar
   actions per section 2.1, no panel, no popup/zoom) and
   `dmn/src/dmn-viewer.js` (read-only, loads `dmn/diagram/sample.dmn`).
   Verify: `npm run dev`, open/save/save-as/clean/export a `.dmn`.
3. **Standalone DMN pages.** Create `dmn/page/dmnEditorOnLine.html`
   modeled on `bpmn/page/bpmnEditorOnLine.html` (references to `lib/` →
   `dmn/page/lib/`, `#export-template` block, `#dmn-data` block for the
   sample diagram, `#page-style-module` for layout CSS — no links/popup/
   zoom/panel marker blocks); extend `scripts/inline-lib.mjs` to generate
   `dmn/page/dmnEditor.html` (fully inlined) and `dmn/page/dmnSample.html`,
   and to include the DMN pages in `npm run check:pages`.
4. **Export and standalone download.** Add a DMN export wrapper (analogous
   to `bpmn/src/export-page.js`) embedding the dmn navigated-viewer blob via
   the shared `bpmn/src/export-template.js`; add the "Download standalone
   editor" button to the DMN pages; extend the `vite.config.js` copy plugin
   to also copy `dmn/page/dmnEditor.html` into `dist/`.
5. **Deployment and docs.** Extend `.github/workflows/static.yml` to
   deploy the DMN pages alongside the BPMN ones; add a DMN section to
   README.md; keep the `dmn/` rows of the surface matrix in AGENTS.md up to
   date; then archive this plan.

## 5. Constraints and non-goals

- Toolbar-only scope: no links, comments, popups, markers, zoom strip or
  properties panel on DMN surfaces (rule 3). Any element-level feature is a
  separate future plan.
- No behavior change to the BPMN surfaces; any user-visible difference
  there must be justified separately.
- dmn-js stays at a pinned version; upgrades are a deliberate multi-step
  process (regenerate bundles, re-check licenses), same as bpmn-js.
- `dist/` is disposable — regenerated by `npm run build`, never edited,
  never committed. Generated pages under `dmn/page/` are never hand-edited.
- There is no test suite; verification is by browser smoke tests (section 6).

## 6. Verification protocol (after each slice)

1. `npm run check:pages` — exits non-zero on drift (must cover the DMN
   pages once slice 3 lands).
2. `npm run inline-lib`, `npm run build`, `npm run build:extras` complete
   cleanly.
3. Manual smoke test of every affected surface: `npm run dev` (DMN editor
   and viewer — clean, open, save, save-as, export, download standalone,
   and switching between DRD/table/literal-expression views), standalone
   pages opened from the file system (`file://`), and one exported page.
   Also re-smoke the BPMN surfaces (regression gate).
4. In a sandbox without a browser, at minimum run steps 1-2 and state
   clearly which browser checks were not performed.

## 7. Status checklist

- [x] Slice 1 — dependency and assets
- [x] Slice 2 — Vite DMN app
- [x] Slice 3 — standalone DMN pages
- [x] Slice 4 — export and standalone download
- [x] Slice 5 — deployment and docs
