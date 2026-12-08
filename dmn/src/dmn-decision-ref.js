// DMN-side decision reference (EVOLUTION.md slice 4): a BPMN business rule
// task can link straight to one decision of a DMN page via ehub:dmn
// (".../dmnSample.html#decision=<id>", or "?decision=<id>"). The DMN
// viewer reads the reference from the URL on load and, when a matching
// decision exists, selects and scrolls to it in the DRD. An unknown or
// missing reference degrades gracefully to the default view — it never
// breaks import.
//
// Single source for every DMN viewer surface: dmn/src/dmn-viewer.js imports
// it, and the standalone/exported DMN pages embed it as a plain script
// block (scripts/inline-lib.mjs, dmn/src/dmn-export.js,
// dmn/page/dmnEditorOnLine.html all forward it to the shared export
// template). Dependency-free and free of closing-tag sequences, like every
// module that gets inlined into a page.

// The decision id from the URL, or null. The hash is preferred: hashes
// also work from file://, while query strings may be stripped by some
// browsers when a local file is opened.
export function getDmnDecisionRef(loc) {
  loc = loc || (typeof location !== 'undefined' ? location : null);
  if (!loc) return null;
  const hash = (loc.hash || '').replace(/^#/, '');
  if (hash) {
    const value = new URLSearchParams(hash).get('decision');
    if (value) return value;
  }
  const search = (loc.search || '').replace(/^\?/, '');
  if (search) {
    const value = new URLSearchParams(search).get('decision');
    if (value) return value;
  }
  return null;
}

// Select and center the referenced decision in the active (DRD) view.
// Returns true when a matching decision was found and focused.
export function focusDmnDecisionFromUrl(viewer, loc) {
  const ref = getDmnDecisionRef(loc);
  if (!ref) return false;
  const activeViewer = viewer.getActiveViewer();
  const element = activeViewer.get('elementRegistry').get(ref);
  if (!element) return false;
  activeViewer.get('selection').select(element);
  activeViewer.get('canvas').scrollToElement(element, { top: 40, right: 40, bottom: 40, left: 40 });
  return true;
}
