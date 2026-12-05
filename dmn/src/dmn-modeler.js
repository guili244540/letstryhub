import DmnModeler from 'dmn-js/lib/Modeler';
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
import { buildDmnViewerPage } from './dmn-export.js';

import diagramXml from '/dmn/diagram/sample.dmn?raw';

// Toolbar-only DMN editor (EVOLUTION.md): clean, open, save, save-as,
// export page, download standalone editor. No properties panel, no click
// popup, no zoom strip, no canvas markers, no ehub:* attributes.
const modeler = new DmnModeler({
  container: '#canvas'
});

const openButton = document.getElementById('open');
const openInput = document.getElementById('open-file');
const saveButton = document.getElementById('save');
const cleanButton = document.getElementById('clean');
const saveAsButton = document.getElementById('save-as');
const exportButton = document.getElementById('export');
const statusEl = document.getElementById('status');

const EMPTY_DIAGRAM_XML = `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="https://www.omg.org/spec/DMN/20191111/MODEL/" xmlns:dmndi="https://www.omg.org/spec/DMN/20191111/DMNDI/" xmlns:dc="http://www.omg.org/spec/DMN/20180521/DC/" xmlns:di="http://www.omg.org/spec/DMN/20180521/DI/" id="Definitions_Empty" name="Empty" namespace="http://camunda.org/schema/1.0/dmn">
  <dmndi:DMNDI>
    <dmndi:DMNDiagram id="DMNDiagram_Empty" />
  </dmndi:DMNDI>
</definitions>`;

function timestampName(prefix) {
  const now = new Date();
  const ts = [
    String(now.getFullYear()),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0')
  ].join('');
  return `${prefix}${ts}`;
}

async function downloadXml(xml, fileName) {
  const blob = new Blob([xml], { type: 'application/xml' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${fileName}.dmn`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function openDiagram(xml) {
  try {
    await modeler.importXML(xml);
    statusEl.textContent = 'Diagram loaded.';
  } catch (err) {
    statusEl.textContent = 'Failed to load diagram: ' + err.message;
    console.error(err);
  }
}

openButton.addEventListener('click', () => openInput.click());

openInput.addEventListener('change', () => {
  const file = openInput.files[0];
  if (!file) return;
  file.text().then(openDiagram);
  openInput.value = '';
});

saveButton.addEventListener('click', async () => {
  try {
    const { xml } = await modeler.saveXML({ format: true });
    const fileName = timestampName('DmnSource');
    await downloadXml(xml, fileName);
    statusEl.textContent = `Saved ${fileName}.dmn.`;
  } catch (err) {
    statusEl.textContent = 'Failed to save: ' + err.message;
  }
});

cleanButton.addEventListener('click', () => {
  if (!window.confirm('Clean the diagram? All current content will be lost.')) {
    statusEl.textContent = 'Clean cancelled.';
    return;
  }
  openDiagram(EMPTY_DIAGRAM_XML);
});

saveAsButton.addEventListener('click', async () => {
  try {
    const { xml } = await modeler.saveXML({ format: true });
    if (window.showSaveFilePicker) {
      let handle;
      try {
        handle = await window.showSaveFilePicker({
          suggestedName: `${timestampName('DmnSource')}.dmn`,
          types: [
            {
              description: 'DMN file',
              accept: { 'application/xml': ['.dmn', '.xml'] }
            }
          ]
        });
      } catch (err) {
        if (err && err.name === 'AbortError') {
          statusEl.textContent = 'Save-as cancelled.';
          return;
        }
        throw err;
      }
      const writable = await handle.createWritable();
      await writable.write(xml);
      await writable.close();
      statusEl.textContent = `Saved ${handle.name}.`;
      return;
    }
    const fileName = window.prompt('Save DMN as', timestampName('DmnSource'));
    if (!fileName) {
      statusEl.textContent = 'Save-as cancelled.';
      return;
    }
    await downloadXml(xml, fileName.replace(/\.dmn$/, ''));
    statusEl.textContent = `Saved ${fileName.replace(/\.dmn$/, '')}.dmn.`;
  } catch (err) {
    statusEl.textContent = 'Failed to save: ' + err.message;
  }
});

exportButton.addEventListener('click', async () => {
  try {
    const { xml } = await modeler.saveXML({ format: true });
    if (xml.includes('</script')) {
      throw new Error('diagram XML cannot be embedded in a page');
    }
    const fileName = timestampName('DmnViewer');
    const html = buildDmnViewerPage({ title: `DMN \u2013 ${fileName}`, xml });
    const blob = new Blob([html], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${fileName}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
    statusEl.textContent =
      `Exported ${fileName}.html — fully standalone, no lib/ folder needed.`;
  } catch (err) {
    statusEl.textContent = 'Export failed: ' + err.message;
  }
});

// Download the fully standalone editor (dmn/page/dmnEditor.html, copied
// next to the bundle by npm run build). Resolved against the document
// base so the button also works when dist/ is served from a sub-path.
document.getElementById('download-standalone').addEventListener('click', async () => {
  if (location.protocol === 'file:') {
    statusEl.textContent = 'The standalone editor is the file dmnEditor.html ' +
      'located next to this page (in the dmn/page/ folder of the repository).';
    return;
  }
  try {
    // In dev the file lives in dmn/page/ (the build copies it next to the
    // bundle); resolving from the root there would hit the dev-server
    // fallback, which serves dmn.html with a 200 status.
    const editorUrl = new URL(
      import.meta.env.DEV ? '/dmn/page/dmnEditor.html' : 'dmnEditor.html',
      document.baseURI
    );
    let res = await fetch(editorUrl);
    if (!res.ok) {
      // Some hosting setups (and over-eager extensions) rewrite or strip the
      // .html extension. Retry once with the extensionless path before
      // giving up.
      res = await fetch(new URL('dmnEditor', editorUrl));
    }
    if (!res.ok) {
      throw new Error('HTTP ' + res.status);
    }
    const blob = new Blob([await res.text()], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dmnEditor.html';
    a.click();
    URL.revokeObjectURL(a.href);
    statusEl.textContent = 'Downloaded dmnEditor.html — fully standalone, works offline via file://.';
  } catch (err) {
    statusEl.textContent = 'Download failed: ' + err.message +
      ' — the file is dmnEditor.html, next to this page.';
  }
});

openDiagram(diagramXml);
