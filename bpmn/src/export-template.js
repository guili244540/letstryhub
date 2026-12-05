// Single source of truth for the standalone viewer page template.
//
// Used by:
//   - bpmn/src/export-page.js (Vite online editor, lib imported at build time)
//   - bpmn/page/bpmnEditorOnLine.html / bpmn/page/bpmnEditor.html (standalone editor,
//     lib from the #viewer-lib blob or fetched from lib/)
//   - bpmn/scripts/inline-lib.mjs (generates bpmn/page/bpmnSample.html)
//
// The file is deliberately dependency-free: it has no imports, so it can run
// as a plain ES module (Node, Vite) and can be inlined verbatim into the
// editor pages by bpmn/scripts/inline-lib.mjs. For that reason it must never
// contain the closing-tag sequence of a script or style element anywhere,
// not even inside a string or a comment: the HTML parser would end the host
// page's script block early. Hence the split "<" + "/script" forms below.

export function buildStandaloneViewerPage({ title, xml, lib, modules, favicon }) {
  // Assembled at runtime, never written literally: see the header comment.
  const SCRIPT_CLOSE = '<' + '/script';
  const STYLE_CLOSE = '<' + '/style';
  for (const [name, content] of [
    ['title', title],
    ['diagram XML', xml],
    ['viewer library', lib.js],
    ['diagram-js.css', lib.diagramCss],
    ['bpmn-js.css', lib.bpmnCss],
    ['style module', modules.style],
    ['popup module', modules.popup],
    ['links module', modules.links],
    ['zoom module', modules.zoom]
  ]) {
    if (String(content).includes(SCRIPT_CLOSE) || String(content).includes(STYLE_CLOSE)) {
      throw new Error(`${name} contains a closing tag and cannot be embedded`);
    }
  }

  const S = '<' + 'script';

  const faviconLink = favicon
    ? `    <link rel="icon" type="image/svg+xml" href="${favicon}">\n`
    : '';

  const viewerScript = `
        const viewer = new BpmnJS({ container: '#canvas' });

        // Page CSS, attribute helpers, canvas markers, popup DOM, the
        // flat popup content builder and zoom controls all come from the
        // shared modules embedded above as plain script blocks (single
        // sources under bpmn/src/, forwarded by every caller of the template).
        // The template inlines nothing by hand anymore.
        setupCommentPopup(viewer.get('eventBus'), buildFlatPopupText, hasEhubContent);
        setupZoomControls(viewer.get('canvas'), document.getElementById('canvas'));

        const xml = document.getElementById('bpmn-data').textContent.trim();
        viewer.importXML(xml)
            .then(() => {
                viewer.get('canvas').zoom('fit-viewport');
                const canvas = viewer.get('canvas');
                viewer.get('elementRegistry').getAll().forEach((element) => {
                    updateContentMarkers(canvas, element);
                });
            })
            .catch(err => console.error('Could not display BPMN diagram:', err));`;
  return `<!DOCTYPE html>
<html lang="en" data-canvas-border>
<head>
    <meta charset="UTF-8">
    <title>${title}</title>
${faviconLink}    ${S}>${lib.js}
    </${''}script>
    <style>${lib.diagramCss}</style>
    <style>${lib.bpmnCss}</style>
</head>
<body>
    <div id="canvas"></div>

    <script type="text/plain" id="bpmn-data">
${xml}
    </${''}script>

    ${S}>${modules.style}
    </${''}script>

    ${S}>${modules.popup}
    </${''}script>

    ${S}>${modules.links}
    </${''}script>

    ${S}>${modules.zoom}
    </${''}script>

    ${S}>${viewerScript}
    </${''}script>
</body>
</html>
`;
}
