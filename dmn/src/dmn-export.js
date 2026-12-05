// DMN wrapper around the single shared export template
// (bpmn/src/export-template.js, also used by the BPMN editor and to generate
// the sample viewer pages): embeds the vendored dmn-js navigated-viewer
// bundle and styles instead of the bpmn-js ones. Toolbar-only scope, so the
// only shared module embedded into exported pages is the page style — no
// popup, links, zoom or properties-panel modules (EVOLUTION.md rule 3).

import viewerJs from '/dmn/page/lib/dmn-navigated-viewer.development.js?raw';
import diagramJsCss from '/dmn/page/lib/diagram-js.css?raw';
import dmnSharedCss from '/dmn/page/lib/dmn-js-shared.css?raw';
import dmnDrdCss from '/dmn/page/lib/dmn-js-drd.css?raw';
import dmnDecisionTableCss from '/dmn/page/lib/dmn-js-decision-table.css?raw';
import dmnDecisionTableControlsCss from '/dmn/page/lib/dmn-js-decision-table-controls.css?raw';
import dmnLiteralExpressionCss from '/dmn/page/lib/dmn-js-literal-expression.css?raw';
import dmnBoxedExpressionCss from '/dmn/page/lib/dmn-js-boxed-expression.css?raw';
import dmnBoxedExpressionControlsCss from '/dmn/page/lib/dmn-js-boxed-expression-controls.css?raw';
import dmnFontCss from '/dmn/page/lib/dmn-font/css/dmn-embedded.css?raw';
import pageStyleJs from '/bpmn/src/page-style.js?raw';
import faviconSvg from '/bpmn/src/flowchart.svg?raw';

import { buildStandaloneViewerPage } from '/bpmn/src/export-template.js';
import { toPlainModule } from '/bpmn/src/plain-module.js';

// The page style is the only shared module exported pages carry (single
// source: bpmn/src/page-style.js, same assembly as bpmn/src/export-page.js).
const modules = {
  style: toPlainModule([{ name: 'bpmn/src/page-style.js', content: pageStyleJs }])
};

export function buildDmnViewerPage({ title, xml }) {
  return buildStandaloneViewerPage({
    title,
    xml,
    modules,
    favicon: 'data:image/svg+xml;base64,' + btoa(faviconSvg),
    lib: {
      js: viewerJs,
      css: [
        diagramJsCss,
        dmnSharedCss,
        dmnDrdCss,
        dmnDecisionTableCss,
        dmnDecisionTableControlsCss,
        dmnLiteralExpressionCss,
        dmnBoxedExpressionCss,
        dmnBoxedExpressionControlsCss,
        dmnFontCss
      ]
    },
    options: {
      viewerCtor: 'DmnJS',
      dataId: 'dmn-data',
      kind: 'DMN',
      setup: '',
      onImported: "                viewer.getActiveViewer().get('canvas').zoom('fit-viewport');"
    }
  });
}
