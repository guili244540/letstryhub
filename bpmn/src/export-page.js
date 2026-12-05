// Builds a standalone viewer page for a diagram, using the single shared
// template in bpmn/src/export-template.js (also used by the standalone editor
// pages and to generate bpmn/page/bpmnSample.html). The Vite app imports the
// viewer library at build time via ?raw; the page-building logic itself
// lives in the template module.
//
// The shared modules embedded into every exported page are assembled here
// from the same bpmn/src/ sources that bpmn/scripts/inline-lib.mjs inlines into the
// standalone pages: the popup module (comment-popup-style.js + comments.js),
// the links module and the zoom module. Keep the assembly lists in sync
// with bpmn/scripts/inline-lib.mjs.

import viewerJs from '/bpmn/page/lib/bpmn-navigated-viewer.development.js?raw';
import diagramJsCss from '/bpmn/page/lib/diagram-js.css?raw';
import bpmnJsCss from '/bpmn/page/lib/bpmn-js.css?raw';
import commentsJs from './comments.js?raw';
import commentPopupStyleJs from './comment-popup-style.js?raw';
import linksJs from './links.js?raw';
import zoomControlsJs from './zoom-controls.js?raw';
import pageStyleJs from './page-style.js?raw';
import faviconSvg from './flowchart.svg?raw';

import { buildStandaloneViewerPage } from './export-template.js';
import { toPlainModule } from './plain-module.js';

// Single-file modules become plain script bodies directly; the popup
// module concatenates its style + DOM files in dependency order.
const modules = {
  style: toPlainModule([{ name: 'bpmn/src/page-style.js', content: pageStyleJs }]),
  popup: toPlainModule([
    { name: 'bpmn/src/comment-popup-style.js', content: commentPopupStyleJs },
    { name: 'bpmn/src/comments.js', content: commentsJs }
  ]),
  links: toPlainModule([{ name: 'bpmn/src/links.js', content: linksJs }]),
  zoom: toPlainModule([{ name: 'bpmn/src/zoom-controls.js', content: zoomControlsJs }])
};

export function buildStandalonePage({ title, xml }) {
  return buildStandaloneViewerPage({
    title,
    xml,
    modules,
    favicon: 'data:image/svg+xml;base64,' + btoa(faviconSvg),
    lib: {
      js: viewerJs,
      diagramCss: diagramJsCss,
      bpmnCss: bpmnJsCss
    }
  });
}
