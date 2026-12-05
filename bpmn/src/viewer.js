import NavigatedViewer from 'bpmn-js/lib/NavigatedViewer';
import 'bpmn-js/dist/assets/diagram-js.css';
import 'bpmn-js/dist/assets/bpmn-js.css';
import ehubModdle from './ehub.json';
import './page-style.js';
import { updateContentMarkers, buildPopupText, hasEhubContent } from './links.js';
import { setupCommentPopup } from './comments.js';
import { setupZoomControls } from './zoom-controls.js';

import diagramXml from '/bpmn/diagram/sample.bpmn?raw';

const viewer = new NavigatedViewer({
  container: '#canvas',
  moddleExtensions: { ehub: ehubModdle }
});

setupCommentPopup(viewer.get('eventBus'), buildPopupText, hasEhubContent);
setupZoomControls(viewer.get('canvas'), document.getElementById('canvas'));

async function openDiagram(xml) {
  const statusEl = document.getElementById('status');
  try {
    await viewer.importXML(xml);

    const elementRegistry = viewer.get('elementRegistry');
    const canvas = viewer.get('canvas');
    for (const element of elementRegistry.getAll()) {
      updateContentMarkers(canvas, element);
    }

    statusEl.textContent = 'Click a highlighted element to see its details.';
  } catch (err) {
    statusEl.textContent = 'Failed to load diagram: ' + err.message;
    console.error(err);
  }
}

openDiagram(diagramXml);
