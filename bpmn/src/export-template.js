// Single source of truth for the standalone viewer page template.
//
// Used by:
//   - bpmn/src/export-page.js (Vite BPMN editor, lib imported at build time)
//   - dmn/src/dmn-export.js (Vite DMN editor, dmn-js lib imported at build time)
//   - bpmn/page/bpmnEditorOnLine.html / bpmn/page/bpmnEditor.html (standalone editor,
//     lib from the #viewer-lib blob or fetched from lib/)
//   - scripts/inline-lib.mjs (generates bpmn/page/bpmnSample.html and dmn/page/dmnSample.html)
//
// The file is deliberately dependency-free: it has no imports, so it can run
// as a plain ES module (Node, Vite) and can be inlined verbatim into the
// editor pages by scripts/inline-lib.mjs. For that reason it must never
// contain the closing-tag sequence of a script or style element anywhere,
// not even inside a string or a comment: the HTML parser would end the host
// page's script block early. Hence the split "<" + "/script" forms below.
//
// BPMN is the default flavor: callers that omit `options` get exactly the
// historical BPMN viewer page. DMN callers pass options ({ viewerCtor:
// 'DmnJS', dataId: 'dmn-data', kind: 'DMN', setup, onImported }) and their own
// lib/modules, so the same template serves both diagram types.

export function buildStandaloneViewerPage({ title, xml, lib, modules, favicon, options = {} }) {
  const viewerCtor = options.viewerCtor || 'BpmnJS';
  const dataId = options.dataId || 'bpmn-data';
  const kind = options.kind || 'BPMN';

  // Assembled at runtime, never written literally: see the header comment.
  const SCRIPT_CLOSE = '<' + '/script';
  const STYLE_CLOSE = '<' + '/style';
  const embeddables = [
    ['title', title],
    ['diagram XML', xml],
    ['viewer library', lib.js],
    ...lib.css.map((css, i) => [`stylesheet ${i + 1}`, css]),
    ...Object.entries(modules).map(([name, content]) => [`${name} module`, content])
  ];
  for (const [name, content] of embeddables) {
    if (String(content).includes(SCRIPT_CLOSE) || String(content).includes(STYLE_CLOSE)) {
      throw new Error(`${name} contains a closing tag and cannot be embedded`);
    }
  }

  const S = '<' + 'script';

  const faviconLink = favicon
    ? `    <link rel="icon" type="image/svg+xml" href="${favicon}">\n`
    : '';

  const styleTags = lib.css.map((css) => `    <style>${css}</style>`).join('\n');
  const moduleTags = Object.values(modules)
    .map((content) => `\n    ${S}>${content}\n    </${''}script>\n`)
    .join('');

  // Statements run right after the viewer is created. The BPMN default
  // wires the shared popup/zoom/marker modules; DMN passes its own (none —
  // toolbar-only scope, no element-level features).
  const setup = options.setup !== undefined ? options.setup : `
        // Page CSS, attribute helpers, canvas markers, popup DOM, the
        // flat popup content builder and zoom controls all come from the
        // shared modules embedded above as plain script blocks (single
        // sources under bpmn/src/, forwarded by every caller of the template).
        // The template inlines nothing by hand anymore.
        setupCommentPopup(viewer.get('eventBus'), buildFlatPopupText, hasEhubContent);
        setupZoomControls(viewer.get('canvas'), document.getElementById('canvas'));
`;

  // Statements run once importXML resolves. The BPMN default fits the
  // viewport and refreshes the content markers; DMN fits the viewport of
  // the active (DRD) view, which is a diagram-js instance.
  const onImported = options.onImported !== undefined ? options.onImported : `                viewer.get('canvas').zoom('fit-viewport');
                const canvas = viewer.get('canvas');
                viewer.get('elementRegistry').getAll().forEach((element) => {
                    updateContentMarkers(canvas, element);
                });`;

  const viewerScript = `
        const viewer = new ${viewerCtor}({ container: '#canvas' });
${setup}
        const xml = document.getElementById('${dataId}').textContent.trim();
        viewer.importXML(xml)
            .then(() => {
${onImported}
            })
            .catch(err => console.error('Could not display ${kind} diagram:', err));`;
  return `<!DOCTYPE html>
<html lang="en" data-canvas-border>
<head>
    <meta charset="UTF-8">
    <title>${title}</title>
${faviconLink}    ${S}>${lib.js}
    </${''}script>
${styleTags}
</head>
<body>
    <div id="canvas"></div>

    <script type="text/plain" id="${dataId}">
${xml}
    </${''}script>
${moduleTags}
    ${S}>${viewerScript}
    </${''}script>
</body>
</html>
`;
}
