import DmnNavigatedViewer from 'dmn-js/lib/NavigatedViewer';
import 'dmn-js/dist/assets/diagram-js.css';
import 'dmn-js/dist/assets/dmn-js-shared.css';
import 'dmn-js/dist/assets/dmn-js-drd.css';
import 'dmn-js/dist/assets/dmn-js-decision-table.css';
import 'dmn-js/dist/assets/dmn-js-decision-table-controls.css';
import 'dmn-js/dist/assets/dmn-js-literal-expression.css';
import 'dmn-js/dist/assets/dmn-js-boxed-expression.css';
import 'dmn-js/dist/assets/dmn-js-boxed-expression-controls.css';
import 'dmn-js/dist/assets/dmn-font/css/dmn-embedded.css';
import '/bpmn/src/page-style.js';

import diagramXml from '/dmn/diagram/sample.dmn?raw';
import { focusDmnDecisionFromUrl } from './dmn-decision-ref.js';

// Read-only DMN sample viewer: a dmn-js NavigatedViewer importing the sample
// XML. No popup, zoom strip or canvas markers (toolbar-only scope).
const viewer = new DmnNavigatedViewer({
  container: '#canvas'
});

async function openDiagram(xml) {
  const statusEl = document.getElementById('status');
  try {
    await viewer.importXML(xml);
    viewer.getActiveViewer().get('canvas').zoom('fit-viewport');
    focusDmnDecisionFromUrl(viewer);
    statusEl.textContent = 'Diagram loaded.';
  } catch (err) {
    statusEl.textContent = 'Failed to load diagram: ' + err.message;
    console.error(err);
  }
}

openDiagram(diagramXml);
