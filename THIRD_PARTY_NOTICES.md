# Third-party notices

This repository includes software developed by third parties. The MIT license
at the root of this repository applies only to the original code and does not
cover the components below.

## bpmn-js (vendored in `bpmn/page/lib/`)

- Homepage: https://github.com/bpmn-io/bpmn-js
- Copyright (c) 2014-present Camunda Services GmbH
- License: bpmn.io license — MIT-style terms plus the following condition:
  the "bpmn.io" watermark displayed as part of rendered diagrams (bottom-right
  of the canvas) must not be removed, changed, or visually obscured.
- Full text: `bpmn/page/lib/LICENSE-bpmn-js`

## diagram-js (CSS vendored in `bpmn/page/lib/`; bundled from npm in the Vite build)

- Homepage: https://github.com/bpmn-io/diagram-js
- Copyright (c) 2014-present Camunda Services GmbH
- License: MIT — `bpmn/page/lib/LICENSE-diagram-js`

## bpmn-font (vendored in `bpmn/page/lib/bpmn-embedded.css`)

- Homepage: https://github.com/bpmn-io/bpmn-font
- License: MIT (font embedded as base64 data URIs inside the CSS file)

## bpmn-js-create-append-anything (bundled into `bpmn/page/lib/bpmn-js-extras.js`)

- Homepage: https://github.com/bpmn-io/bpmn-js-create-append-anything
- Adds the "..." create/append menu to the palette and context pad
- License: MIT — see the package LICENSE for details

## bpmn-js-color-picker (bundled into `bpmn/page/lib/bpmn-js-extras.js`)

- Homepage: https://github.com/bpmn-io/bpmn-js-color-picker
- Adds the color picker (brush icon) to the context pad
- License: MIT — see the package LICENSE for details

## Material Icons (favicon, `bpmn/src/flowchart.svg`)

- Homepage: https://developers.google.com/fonts/docs/material_icons
- Icon: "flowchart" (embedded as `bpmn/src/flowchart.svg`, recolored deep blue)
- License: Apache License 2.0
- Copyright (c) Google LLC

## dmn-js (vendored in `dmn/page/lib/`)

- Homepage: https://github.com/bpmn-io/dmn-js
- Copyright (c) 2014-present Camunda Services GmbH
- License: bpmn.io license — MIT-style terms plus the following condition:
  the "bpmn.io" watermark displayed as part of rendered diagrams (bottom-right
  of the canvas) must not be removed, changed, or visually obscured.
- Full text: `dmn/page/lib/LICENSE-dmn-js`

## diagram-js (CSS vendored in `dmn/page/lib/` as well; bundled from npm in the Vite build)

- Same terms as listed above — `dmn/page/lib/LICENSE-diagram-js`

## dmn-font (vendored in `dmn/page/lib/dmn-font/css/dmn-embedded.css`)

- Homepage: https://github.com/bpmn-io/dmn-font
- License: SIL Open Font License 1.1 (font embedded as base64 data URIs
  inside the CSS file) — `dmn/page/lib/LICENSE-dmn-font`

## npm dependencies (`node_modules/`, not distributed)

bpmn-js, diagram-js, bpmn-moddle and dmn-js (with its dmn-js-* sub-packages)
are installed via npm for the Vite build. Their licenses are the same as
listed above and apply to the built output in `dist/` accordingly.
