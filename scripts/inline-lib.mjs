// Inlines the vendored lib/ assets into the standalone pages so they become
// fully self-contained HTML files (no lib/ folder needed next to them), and
// embeds the viewer-library blob used by the export feature of the editor.
//
// bpmn/page/bpmnEditor.html is generated from bpmn/page/bpmnEditorOnLine.html
// and dmn/page/dmnEditor.html from dmn/page/dmnEditorOnLine.html (the light
// source pages that reference lib/). The standalone editors and the light
// editors share the same code; only the asset delivery differs.
//
// Idempotent: safe to run repeatedly.
// Usage: npm run inline-lib            (sync + inline, writes files)
//        npm run inline-lib -- --check (verify only, exit 1 when out of sync)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { XMLValidator } from 'fast-xml-parser';
import { toPlainModule } from '../bpmn/src/plain-module.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

// Git checks the files out with CRLF on Windows (core.autocrlf), while the
// generated pages use LF. Normalize on read so the result is platform
// independent and running the script never mixes line endings.
function readText(path) {
  return readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
}

const VIEWER_LIB_ID = 'viewer-lib';

// A </script> or </style> sequence inside an inlined asset would close the
// tag early and break the page, so refuse to inline instead of corrupting it.
function assertEmbeddable(name, content, closing) {
  if (content.toLowerCase().includes(closing)) {
    throw new Error(`${name} contains "${closing}" and cannot be inlined`);
  }
}

// Replace <script src="lib/x.js"></script> and <link ... href="lib/x.css">
// references with inline content.
function inlineRefs(html, libDir) {
  html = html.replace(/<script src="lib\/([^"]+)"><\/script>/g, (match, file) => {
    const content = readText(join(libDir, file));
    assertEmbeddable(file, content, '</script');
    return `<script>\n/* Inlined from lib/${file} */\n${content.trimEnd()}\n</script>`;
  });
  html = html.replace(/<link\b[^>]*href="lib\/([^"]+)"[^>]*>/g, (match, file) => {
    const content = readText(join(libDir, file));
    assertEmbeddable(file, content, '</style');
    return `<style>\n/* Inlined from lib/${file} */\n${content.trimEnd()}\n</style>`;
  });
  return html;
}

// The export feature of the standalone editor needs the viewer library as
// strings, to embed them into every exported page. Store them as a JSON
// blob that the export code reads at runtime. "</script" inside the JSON is
// escaped to "<\/script" (a valid JSON escape) so it cannot close the tag.
function injectViewerLibBlob(html, surface) {
  const blob = {
    js: readText(join(surface.libDir, surface.viewerLib.js)),
    css: surface.viewerLib.css.map((file) => readText(join(surface.libDir, file)))
  };
  assertEmbeddable(surface.viewerLib.js, blob.js, '</script');

  const json = JSON.stringify(blob).replace(/<\/script/gi, '<\\/script');
  const block = `<script type="application/json" id="${VIEWER_LIB_ID}">${json}</script>`;
  const marker = new RegExp(
    `<script type="application/json" id="${VIEWER_LIB_ID}">[\\s\\S]*?</script>`);

  if (marker.test(html)) {
    // Function replacement: block contains "$&"-style sequences that a string
    // replacement would interpret as patterns.
    return html.replace(marker, () => block);
  }
  // Function replacement for the same reason as above.
  return html.replace('</head>', () => `${block}\n</head>`);
}

// Embed the sample diagram into the page's data block so the sample diagram
// lives in exactly one place. The block is normalized to the same shape in
// every page, so a diagram change produces a small, reviewable diff.
// A malformed embedded diagram breaks the whole page at runtime (the
// browser console shows an "unparsable content" error). Validate it here so
// the build fails loudly instead of shipping a broken page.
function assertValidXml(name, xml) {
  const result = XMLValidator.validate(xml);
  if (result !== true) {
    const { msg, line, col } = result.err;
    throw new Error(`${name}: invalid XML at line ${line}, column ${col}: ${msg}`);
  }
}

function injectDiagram(html, diagramXml, file, blockId) {
  assertEmbeddable('sample diagram', diagramXml, '</script');
  const marker = new RegExp(`<script type="text\\/plain" id="${blockId}">[\\s\\S]*?<\\/script>`);
  if (!marker.test(html)) {
    throw new Error(`${file}: ${blockId} block not found`);
  }
  const block = `<script type="text/plain" id="${blockId}">\n${diagramXml.trimEnd()}\n    </script>`;
  // Function replacement: block may contain "$&"-style sequences.
  return html.replace(marker, () => block);
}

// The favicon of the standalone pages: embedded as a base64 data URI so
// they stay single self-contained files (bpmn/src/flowchart.svg is the
// single source; the Vite pages import it via ?raw too).
const faviconDataUri = 'data:image/svg+xml;base64,' +
  Buffer.from(readText(join(root, 'bpmn', 'src', 'flowchart.svg')).trim()).toString('base64');
// Raw SVG in the href attribute would break out of the tag and leak markup
// into the page; the data URI must be pure base64.
if (faviconDataUri.includes('<')) {
  throw new Error('favicon data URI is not base64-encoded (contains raw markup)');
}

// A bare import (an npm package like "bpmn-js/...") inside a module that
// gets inlined would be silently dropped by toPlainModule and break at
// runtime: inlined modules may only import each other via relative paths
// (EVOLUTION.md slice 1, lesson 6).
function assertNoBareImports(name, content) {
  for (const match of content.matchAll(/^import\s.*?from\s+['"]([^'"]+)['"]/gm)) {
    if (!match[1].startsWith('./')) {
      throw new Error(`${name}: bare import "${match[1]}" cannot be inlined`);
    }
  }
  if (/^import\s['"]/.test(content)) {
    throw new Error(`${name}: side-effect imports cannot be inlined`);
  }
}

// Reads one shared module source and strips its ES-module syntax, so it can
// be refilled into a marker block and run as a plain script.
function readPlainModule(name) {
  const content = readText(join(root, name));
  assertNoBareImports(name, content);
  return toPlainModule([{ name, content }]);
}

// The comment-popup modules (styles + DOM/hover logic) inlined as one plain
// script block. Order matters: the style module defines the helpers the
// popup module calls.
function readPopupModule() {
  const sources = [
    { name: 'bpmn/src/comment-popup-style.js', content: readText(join(root, 'bpmn', 'src', 'comment-popup-style.js')) },
    { name: 'bpmn/src/comments.js', content: readText(join(root, 'bpmn', 'src', 'comments.js')) }
  ];
  for (const { name, content } of sources) assertNoBareImports(name, content);
  return toPlainModule(sources);
}

// The shared modules inlined into the BPMN editor pages as marker blocks
// (EVOLUTION.md slices 1-3). Order matters: the properties-panel module
// relies on the helpers the links block defines (its import is stripped by
// toPlainModule), so links-module must run before it. Keep the assembly in
// sync with bpmn/src/export-page.js, which builds the same plain modules for
// the Vite app's export feature.
const styleModule = readPlainModule('bpmn/src/page-style.js');
const linksModule = readPlainModule('bpmn/src/links.js');
const zoomModule = readPlainModule('bpmn/src/zoom-controls.js');
const propertiesPanelModule = readPlainModule('bpmn/src/properties-panel.js');
const popupModule = readPopupModule();

const BPMN_EDITOR_MODULE_BLOCKS = [
  { id: 'page-style-module', source: styleModule },
  { id: 'links-module', source: linksModule },
  { id: 'comment-popup-module', source: popupModule },
  { id: 'zoom-controls-module', source: zoomModule },
  { id: 'properties-panel-module', source: propertiesPanelModule }
];

// The modules embedded into every exported BPMN viewer page via the template
// (the properties panel is editor-only and never exported).
const BPMN_VIEWER_MODULES = { style: styleModule, popup: popupModule, links: linksModule, zoom: zoomModule };

// DMN is toolbar-only (EVOLUTION.md rule 3): its pages carry the shared page
// style only — no popup, links, zoom or properties-panel modules. The one
// exception is the decision-reference helper (dmn/src/dmn-decision-ref.js):
// the editor page carries its block only so the export can forward it, and
// the DMN viewer pages embed it so a linked decision gets focused on load.
const dmnDecisionRefModule = readPlainModule('dmn/src/dmn-decision-ref.js');
const DMN_EDITOR_MODULE_BLOCKS = [
  { id: 'page-style-module', source: styleModule },
  { id: 'dmn-decision-ref-module', source: dmnDecisionRefModule }
];
const DMN_VIEWER_MODULES = { style: styleModule, decisionRef: dmnDecisionRefModule };

// Per-surface configuration: where the vendored lib lives, which source page
// is synced/generated, which sample diagram is embedded, which viewer library
// the export feature ships, and how the shared export template is flavored.
const surfaces = [
  {
    name: 'bpmn',
    libDir: join(root, 'bpmn', 'page', 'lib'),
    sourcePage: 'bpmn/page/bpmnEditorOnLine.html',
    generated: [
      { source: 'bpmn/page/bpmnEditorOnLine.html', file: 'bpmn/page/bpmnEditor.html', viewerLib: true, diagram: true }
    ],
    sample: { file: 'bpmn/page/bpmnSample.html', title: 'BPMN (embedded diagram)' },
    diagram: { file: 'bpmn/diagram/sample.bpmn', blockId: 'bpmn-data', requireEhub: true },
    viewerLib: { js: 'bpmn-navigated-viewer.development.js', css: ['diagram-js.css', 'bpmn-js.css'] },
    moduleBlocks: BPMN_EDITOR_MODULE_BLOCKS,
    viewerModules: BPMN_VIEWER_MODULES,
    templateOptions: {}
  },
  {
    name: 'dmn',
    libDir: join(root, 'dmn', 'page', 'lib'),
    sourcePage: 'dmn/page/dmnEditorOnLine.html',
    generated: [
      { source: 'dmn/page/dmnEditorOnLine.html', file: 'dmn/page/dmnEditor.html', viewerLib: true, diagram: true }
    ],
    sample: { file: 'dmn/page/dmnSample.html', title: 'DMN (embedded diagram)' },
    diagram: { file: 'dmn/diagram/sample.dmn', blockId: 'dmn-data', requireEhub: false },
    viewerLib: {
      js: 'dmn-navigated-viewer.development.js',
      css: [
        'diagram-js.css',
        'dmn-js-shared.css',
        'dmn-js-drd.css',
        'dmn-js-decision-table.css',
        'dmn-js-decision-table-controls.css',
        'dmn-js-literal-expression.css',
        'dmn-js-boxed-expression.css',
        'dmn-js-boxed-expression-controls.css',
        'dmn-font/css/dmn-embedded.css'
      ]
    },
    moduleBlocks: DMN_EDITOR_MODULE_BLOCKS,
    viewerModules: DMN_VIEWER_MODULES,
    templateOptions: {
      viewerCtor: 'DmnJS',
      dataId: 'dmn-data',
      kind: 'DMN',
      setup: '',
      onImported: "                viewer.getActiveViewer().get('canvas').zoom('fit-viewport');\n                focusDmnDecisionFromUrl(viewer);"
    }
  }
];

// The source page carries the diagram too (it is deployed as the site root),
// so it must be synced like the generated files, not just read as input.
function syncSourcePage(surface, diagramXml) {
  const path = join(root, surface.sourcePage);
  const before = readText(path);
  // The source page is deployed as the site root, so it must carry the
  // export template like the generated pages do, not only the diagram.
  let after = injectExportTemplate(
    injectDiagram(stripExportTemplate(before), diagramXml, surface.sourcePage, surface.diagram.blockId),
    surface.sourcePage);
  for (const block of surface.moduleBlocks) {
    after = injectMarkerBlock(after, block.id, block.source, surface.sourcePage);
  }
  if (after !== before) {
    if (check) {
      outOfSync++;
      console.log(`${surface.sourcePage}: diagram out of date (run npm run inline-lib)`);
    } else {
      writeFileSync(path, after);
      console.log(`${surface.sourcePage}: diagram synced`);
    }
  } else {
    console.log(`${surface.sourcePage}: up to date`);
  }
}

let outOfSync = 0;

function reportSync(file, before, after) {
  if (before === null || after !== before) {
    if (check) {
      outOfSync++;
      console.log(`${file}: out of date (run npm run inline-lib)`);
    } else {
      writeFileSync(join(root, file), after);
      console.log(`${file}: updated`);
    }
  } else {
    console.log(`${file}: up to date`);
  }
}

// Inject bpmn/src/export-template.js (the single source of the export template,
// also used by the Vite apps and by the sample page generation) into the
// #export-template marker block of the editor pages. The module is
// dependency-free, so it runs verbatim as a plain script block.
const EXPORT_TEMPLATE_ID = 'export-template';

// Generic "refill marker block from source file" injector (EVOLUTION.md
// slice 1), modeled on injectExportTemplate: it replaces the content of the
// <script id="..."> marker block with the shared module's source, stripped
// of ES-module syntax so it runs as a plain script block. The block is
// refilled on every run, so the generated pages can never drift from bpmn/src/.
function injectMarkerBlock(html, id, source, file) {
  if (source.includes('</script')) {
    throw new Error(`${file}: module for #${id} contains "</script" and cannot be inlined`);
  }
  const block = `<script id="${id}">\n${source.trimEnd()}\n    </script>`;
  const marker = new RegExp(`<script id="${id}">[\\s\\S]*?</script>`);
  if (!marker.test(html)) {
    throw new Error(`${file}: #${id} block not found`);
  }
  return html.replace(marker, () => block);
}

function injectExportTemplate(html, file) {
  let template = readText(join(root, 'bpmn', 'src', 'export-template.js'));
  if (template.includes('</script')) {
    throw new Error('bpmn/src/export-template.js contains "</script" and cannot be inlined');
  }
  const decl = 'export function buildStandaloneViewerPage';
  if (!template.includes(decl)) {
    throw new Error(`bpmn/src/export-template.js: ${decl} not found`);
  }
  // The module uses `export function` for Vite/Node; as an inline plain
  // script it must become a plain function declaration.
  template = template.replace(decl, 'function buildStandaloneViewerPage');
  const block = `<script id="${EXPORT_TEMPLATE_ID}">\n${template.trimEnd()}\n    </script>`;
  const marker = new RegExp(`<script id="${EXPORT_TEMPLATE_ID}">[\\s\\S]*?</script>`);
  if (!marker.test(html)) {
    throw new Error(`${file}: #${EXPORT_TEMPLATE_ID} block not found`);
  }
  return html.replace(marker, () => block);
}

// The injected template carries placeholder markup of its own (a data
// block, a </head> line), which the other injections locate by first match.
// Empty the block before they run, so they only ever see the page's real
// markers; injectExportTemplate refills it afterwards.
function stripExportTemplate(html) {
  const marker = new RegExp(`<script id="${EXPORT_TEMPLATE_ID}">[\\s\\S]*?</script>`);
  return html.replace(marker, () => `<script id="${EXPORT_TEMPLATE_ID}"></script>`);
}

// Dynamic import needs a file:// URL: a bare absolute Windows path
// (D:\...) is rejected by the ESM loader (ERR_UNSUPPORTED_ESM_URL_SCHEME).
const { buildStandaloneViewerPage } = await import(
  pathToFileURL(join(root, 'bpmn', 'src', 'export-template.js')).href);

for (const surface of surfaces) {
  const diagramXml = readText(join(root, surface.diagram.file));
  assertValidXml(surface.diagram.file, diagramXml);
  if (surface.diagram.requireEhub && !diagramXml.includes('xmlns:ehub=')) {
    throw new Error(`${surface.diagram.file}: missing xmlns:ehub declaration`);
  }

  syncSourcePage(surface, diagramXml);

  for (const { source, file, viewerLib, diagram } of surface.generated) {
    const before = source
      ? readText(join(root, source))
      : readText(join(root, file));
    let out = stripExportTemplate(before);
    if (diagram) {
      out = injectDiagram(out, diagramXml, source || file, surface.diagram.blockId);
    }
    out = inlineRefs(out, surface.libDir);
    if (viewerLib) {
      out = injectViewerLibBlob(out, surface);
    }
    out = injectExportTemplate(out, file);
    for (const block of surface.moduleBlocks) {
      out = injectMarkerBlock(out, block.id, block.source, file);
    }
    if (/(src|href)="lib\//.test(out)) {
      throw new Error(`${file}: lib/ references remain after inlining`);
    }
    const path = join(root, file);
    let beforeOut = null;
    try {
      beforeOut = readText(path);
    } catch {
      // generated page does not exist yet
    }
    if (beforeOut === null || out !== beforeOut) {
      if (check) {
        outOfSync++;
        console.log(`${file}: out of date (run npm run inline-lib)`);
      } else {
        writeFileSync(path, out);
        console.log(`${file}: inlined (${Math.round(out.length / 1024)} KB)`);
      }
    } else {
      console.log(`${file}: up to date`);
    }
  }

  // The sample viewer page is generated wholesale from the same export
  // template the editors use, so exported pages and the sample viewer are
  // identical by construction instead of "kept in sync" by hand.
  {
    const lib = {
      js: readText(join(surface.libDir, surface.viewerLib.js)),
      css: surface.viewerLib.css.map((file) => readText(join(surface.libDir, file)))
    };
    const out = buildStandaloneViewerPage({
      title: surface.sample.title,
      xml: diagramXml.trimEnd(),
      modules: surface.viewerModules,
      favicon: faviconDataUri,
      lib,
      options: surface.templateOptions
    });
    let before;
    try {
      before = readText(join(root, surface.sample.file));
    } catch {
      before = null; // sample page does not exist yet
    }
    reportSync(surface.sample.file, before, out);
  }
}

if (check && outOfSync > 0) {
  console.log(`${outOfSync} file(s) out of date`);
  process.exit(1);
}
