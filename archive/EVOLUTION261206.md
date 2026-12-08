# Evolution: link BPMN business rule tasks to their DMN decision

> **Status: COMPLETE (plan agreed 2026-12-06, all slices implemented).** This
> plan adds a semantic link from BPMN business rule tasks to the related
> DMN decision: a dedicated `ehub:dmn` attribute on the BPMN side, shown
> as an "Open DMN decision" action in the click popup and editable in the
> properties panel, carrying an optional decision reference that the DMN
> viewer resolves on load (URL hash/query parameter) to highlight and
> scroll to that decision. The existing generic `ehub:url` stays as the
> fallback. Work slice by slice (section 4); each slice must leave
> `npm run check:pages` and `npm run build` green. When the plan is
> complete, archive this file in `archive/` with a dated name
> (`EVOLUTIONyymmdd.md`) and reset it to the empty placeholder. The
> structure that worked in the previous rounds is recorded in
> [archive/EVOLUTION261030.md](archive/EVOLUTION261030.md),
> [archive/EVOLUTION261030_2.md](archive/EVOLUTION261030_2.md),
> [archive/EVOLUTION261031.md](archive/EVOLUTION261031.md),
> [archive/EVOLUTION261031_2.md](archive/EVOLUTION261031_2.md),
> [archive/EVOLUTION261102.md](archive/EVOLUTION261102.md) and
> [archive/EVOLUTION261205.md](archive/EVOLUTION261205.md), now complete.

## 1. Goal

From a BPMN business rule task, the user can open the related DMN and
land directly on the relevant decision:

- a dedicated `ehub:dmn` attribute (value: DMN page URL, optionally with
  a `#decision=<id>` or `?decision=<id>` suffix) stored in the `.bpmn`
  XML like every other `ehub:*` attribute, so it persists across saves
  and stays compatible with other standard BPMN tools;
- the change applies **only to `bpmn:businessRuleTask` elements**: the
  click popup shows an "Open DMN decision" action (distinct from the
  generic link) only when the clicked element is a business rule task
  with `ehub:dmn` set;
- the properties panel of the editor exposes the `ehub:dmn` field only
  when the selected element is a business rule task;
- the DMN viewer (`dmn/src/dmn-viewer.js`, `dmn/page/dmnSample.html`,
  exported DMN pages) reads the decision reference from the URL on load
  and, when present, selects/centers/highlights that decision in the
  DRD; without a reference it behaves exactly as today.

Explicitly out of scope: native BPMN `calledElement` resolution across
files, embedding the DMN viewer inside the BPMN page, any change to the
DMN toolbar-only scope (no links/comments/popups on DMN elements
themselves), and any change to `ehub:url` semantics.

Checkable when done: `npm run dev` — click a business rule task with
`ehub:dmn` set in the editor and in the viewer, the popup offers "Open
DMN decision"; opening it lands on the DMN page with the referenced
decision selected; the standalone and exported pages behave identically;
`npm run check:pages` green; BPMN elements without `ehub:dmn` are
unchanged.

## 2. Current state (inventory)

- `bpmn/src/links.js` — shared `ehub:*` attribute helpers
  (`getElementText`, `getElementUrl`, `getElementComment`, popup field
  lists `POPUP_FIELDS` / `POPUP_IMPLEMENTATION_FIELDS`, `buildPopupText`
  / `buildFlatPopupText`, `hasEhubContent`, `updateContentMarkers`).
  Only `ehub:url` exists as a link-like attribute today.
- `bpmn/src/comments.js` + `comment-popup-style.js` — click popup; the
  URL is rendered as a clickable anchor (`target="_blank"`) via
  `buildPopupText`'s `{ url, urlText, text }` result.
- `bpmn/src/properties-panel.js` — editor side panel with one input per
  `ehub:*` attribute, persisted via `modeling.updateProperties`.
- `bpmn/src/modeler.js` / `viewer.js` and the standalone/exported pages
  all consume the shared modules above (single-source architecture,
  `npm run inline-lib`); the surface matrix in AGENTS.md applies.
- `bpmn/diagram/sample.bpmn` — `Task_InspectTire` (a
  `bpmn:businessRuleTask`) already demonstrates the generic mechanism
  with `ehub:url=".../dmn/dmnSample.html"`; this plan upgrades that
  pattern to a semantic `ehub:dmn`.
- `dmn/src/dmn-viewer.js`, `dmn/page/dmnSample.html`, DMN export via
  `bpmn/src/export-template.js` (`options` flavor) — the DMN viewer
  imports the XML on load; nothing reads `location.hash`/`location.search`
  today. dmn-js 18.1.0 is vendored and pinned.
- `bpmn/src/ehub.json` — BPMN moddle extension descriptor declaring the
  `ehub:*` attributes; a new attribute must be added there (and the
  inline copy in `bpmn/page/bpmnEditor.html` kept identical).

## 3. Design rules going forward

1. **Each slice is shippable on its own** and must leave
   `npm run check:pages` green; BPMN surfaces without `ehub:dmn` must
   behave exactly as before (regression gate: `npm run build` + manual
   BPMN smoke test).
2. **Single-source stays single-source.** The new attribute's read/write
   helpers, popup content and markers go in `bpmn/src/links.js` (and the
   popup rendering in `bpmn/src/comments.js`); the standalone and
   exported pages pick them up via `npm run inline-lib`. The DMN-side
   hash parsing goes in `dmn/src/dmn-viewer.js`. Never hand-edit
   generated pages.
3. **Parameterize per-surface differences; do not unify silently**
   (same rule as the implementation-label prefixes).
4. **`ehub:dmn` is additive and business-rule-task-only.** `ehub:url`
   keeps its current meaning and rendering on every element type; an
   element may carry both, in which case the popup shows both actions.
   `ehub:dmn` is only *interpreted* on `bpmn:businessRuleTask` elements:
   the popup action and the panel field are gated on
   `element.type === 'bpmn:BusinessRuleTask'`; on any other element type
   the attribute is inert (still stored in the XML if set, but never
   surfaced). `hasEhubContent` and the canvas markers treat `ehub:dmn`
   like the other content attributes on business rule tasks only.
5. **Graceful degradation on the DMN side.** An unknown or missing
   decision reference must never break import: the viewer falls back to
   its current default view. Renaming a decision in the DMN therefore
   degrades to "opens the DMN, no highlight" rather than an error.
6. **Surface parity per slice**: the BPMN side of a slice is only done
   when it exists in the Vite app, the standalone editor/viewer pages
   and the exported pages; the DMN side when it exists in the Vite DMN
   viewer, `dmn/page/dmnSample.html` and exported DMN pages — walk the
   matrix in AGENTS.md before declaring a slice complete.
7. **DMN stays toolbar-only**: no `ehub:*` attributes, popups or markers
   on DMN elements; the only DMN-side change is reading the URL parameter
   in the viewer.

## 4. Steps (slices, in order)

1. **Attribute plumbing (BPMN).** Declare `ehub:dmn` in
   `bpmn/src/ehub.json` (keeping the inline copy in
   `bpmn/page/bpmnEditor.html` identical); add
   `getElementDmn`/`setElementDmn`-style helpers and the popup builders'
   handling of the new field in `bpmn/src/links.js`, gated on
   `element.type === 'bpmn:BusinessRuleTask'`; extend
   `hasEhubContent` and `updateContentMarkers` with the same gate.
   Verify:
   `npm run check:pages`, `npm run build` green; popup unchanged for
   elements without `ehub:dmn`.
2. **Popup action (BPMN).** Render `ehub:dmn` in the click popup
   (`bpmn/src/comments.js`) as a distinct "Open DMN decision" anchor
   (still `target="_blank"`), only for `bpmn:BusinessRuleTask` elements,
   alongside the generic link when both are set; add the matching CSS in
   `comment-popup-style.js`. Verify in
   `npm run dev` (editor + viewer) and on the standalone/exported pages.
3. **Properties panel (BPMN editor).** Add the `ehub:dmn` input to
   `bpmn/src/properties-panel.js` with `modeling.updateProperties`, shown
   only when the selected element is a `bpmn:BusinessRuleTask`.
   Verify in `npm run dev` and `bpmn/page/bpmnEditor.html` from
   `file://`.
4. **DMN viewer decision reference.** In `dmn/src/dmn-viewer.js`, parse
   `decision` from `location.hash` (`#decision=<id>`) or
   `location.search` (`?decision=<id>`) after import; when a matching
   decision exists, select and center it in the DRD (dmn-js views API);
   otherwise import exactly as today. Verify in `npm run dev`
   (`dmn-viewer.html#decision=...`), `dmn/page/dmnSample.html` from
   `file://` — note: hashes work from `file://`, query strings may be
   stripped by some browsers, so support both and prefer the hash —
   and one exported DMN page.
5. **Sample and docs.** Point `Task_InspectTire` in
   `bpmn/diagram/sample.bpmn` at its decision via `ehub:dmn` (keeping or
   dropping its `ehub:url` per what reads best); regenerate pages with
   `npm run inline-lib`; update README (feature description + changelog
   entry); then archive this plan.

## 5. Constraints and non-goals

- No native cross-file `calledElement`/DMN-reference resolution; the link
  is by convention (URL + decision id), not spec-enforced.
- No embedded DMN viewer inside the BPMN page; navigation stays a new
  tab (`target="_blank"`), consistent with `ehub:url`.
- DMN surfaces stay toolbar-only (rule 7); no `ehub:*` on DMN elements.
- No behavior change for elements without `ehub:dmn`; `ehub:url`
  semantics untouched.
- bpmn-js 18.31.0 and dmn-js 18.1.0 stay pinned; no library upgrades in
  this plan.
- `dist/` is disposable — regenerated by `npm run build`, never edited,
  never committed. Generated pages are never hand-edited.
- There is no test suite; verification is by browser smoke tests
  (section 6).

## 6. Verification protocol (after each slice)

1. `npm run check:pages` — exits non-zero on drift.
2. `npm run inline-lib`, `npm run build`, `npm run build:extras` complete
   cleanly.
3. Manual smoke test of every affected surface: `npm run dev` (BPMN
   editor + viewer, DMN viewer with and without `#decision=...`),
   standalone pages opened from the file system (`file://`, including
   `dmn/page/dmnSample.html#decision=...`), and one exported BPMN page
   plus one exported DMN page. Regression: a BPMN element without
   `ehub:dmn` shows no new popup action, and a non-business-rule-task
   element with `ehub:dmn` set shows no new popup action or panel field
   either.
4. In a sandbox without a browser, at minimum run steps 1-2 and state
   clearly which browser checks were not performed.

## 7. Status checklist

- [x] Slice 1 — attribute plumbing (BPMN): `ehub.json`, `links.js`
- [x] Slice 2 — popup "Open DMN decision" action (BPMN)
- [x] Slice 3 — properties panel field (BPMN editor)
- [x] Slice 4 — DMN viewer decision reference (`dmn/src/dmn-viewer.js`)
- [x] Slice 5 — sample diagram + docs + archive
