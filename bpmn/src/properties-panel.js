// Side properties panel for the selected element (link and comment today,
// more fields later). This avoids pulling in the full properties-panel for
// the demo; swap it later for bpmn-js-properties-panel if you need a richer
// UI.
//
// Single source of the panel (EVOLUTION.md, slice 2): the Vite editor
// imports it, and the standalone editor pages receive it in the
// #properties-panel-module marker block refilled by bpmn/scripts/inline-lib.mjs.
// The links.js import below is stripped there; the helpers are provided by
// the #links-module block that runs before this one.
import { getElementUrl, getElementUrlText, getElementComment, getElementText, getElementDmn, isBusinessRuleTask } from './links.js';

const TEXT_FIELDS = [
  { attr: 'ehub:input', label: 'Input', placeholder: 'Input\u2026' },
  { attr: 'ehub:output', label: 'Output', placeholder: 'Output\u2026' },
  { attr: 'ehub:validation', label: 'Validation', placeholder: 'Validation\u2026' },
  { attr: 'ehub:exception', label: 'Exception', placeholder: 'Exception\u2026' }
];

const IMPLEMENTATION_FIELDS = [
  { attr: 'ehub:implementationCurrent', label: 'Current', placeholder: 'Current\u2026' },
  { attr: 'ehub:implementationTarget', label: 'Target', placeholder: 'Target\u2026' },
  { attr: 'ehub:implementationTargetMethod', label: 'Target method', placeholder: 'Target method\u2026' }
];

// The module only owns the panel; each caller wires the click popup
// (setupCommentPopup) with its own content builder, because the surfaces
// label the fields differently today (bpmn/src/links.js groups the
// implementation fields; the standalone editor page prefixes each label).
export function setupPropertiesPanel(modeler, panelEl) {
  const modeling = modeler.get('modeling');
  const eventBus = modeler.get('eventBus');

  const heading = document.createElement('h3');
  heading.textContent = 'Properties';

  function makeField(field) {
    const label = document.createElement('label');
    label.textContent = field.label;
    label.htmlFor = field.attr;
    const input = document.createElement('textarea');
    input.id = field.attr;
    input.rows = 2;
    input.maxLength = 1000;
    input.placeholder = field.placeholder;
    input.style.width = '100%';
    input.style.display = 'none';
    label.style.display = 'none';
    input.addEventListener('change', () => {
      if (!current) return;
      modeling.updateProperties(current, { [field.attr]: input.value || undefined });
    });
    field.labelEl = label;
    field.inputEl = input;
  }

  const noneSelected = document.createElement('p');
  noneSelected.textContent = 'Select an element to edit its properties.';

  const implHeading = document.createElement('h4');
  implHeading.textContent = 'Implementation';
  implHeading.style.margin = '0.75rem 0 0';
  implHeading.style.fontSize = '0.85rem';
  implHeading.style.display = 'none';

  const label = document.createElement('label');
  label.textContent = 'Link url';
  label.htmlFor = 'link-input';

  const input = document.createElement('input');
  input.type = 'url';
  input.id = 'link-input';
  input.placeholder = 'https://example.org/docs';
  input.style.width = '100%';

  const linkTextLabel = document.createElement('label');
  linkTextLabel.textContent = 'Link text';
  linkTextLabel.htmlFor = 'link-text-input';

  const linkTextInput = document.createElement('input');
  linkTextInput.type = 'text';
  linkTextInput.id = 'link-text-input';
  linkTextInput.maxLength = 1000;
  linkTextInput.placeholder = 'Text shown for the link\u2026';
  linkTextInput.style.width = '100%';

  const commentLabel = document.createElement('label');
  commentLabel.textContent = 'Comment';
  commentLabel.htmlFor = 'comment-input';

  const commentInput = document.createElement('textarea');
  commentInput.id = 'comment-input';
  commentInput.rows = 4;
  commentInput.maxLength = 1000;
  commentInput.placeholder = 'Type a comment\u2026';
  commentInput.style.width = '100%';

  // DMN decision link: only meaningful on bpmn:businessRuleTask elements,
  // so the field is shown for those only (links.js gates the attribute the
  // same way, on every surface).
  const dmnLabel = document.createElement('label');
  dmnLabel.textContent = 'DMN decision url';
  dmnLabel.htmlFor = 'dmn-input';

  const dmnInput = document.createElement('input');
  dmnInput.type = 'url';
  dmnInput.id = 'dmn-input';
  dmnInput.maxLength = 1000;
  dmnInput.placeholder = 'https://example.org/dmn/dmnSample.html#decision=<id>';
  dmnInput.style.width = '100%';

  [...TEXT_FIELDS, ...IMPLEMENTATION_FIELDS].forEach(makeField);

  panelEl.append(
    heading,
    noneSelected,
    label,
    input,
    linkTextLabel,
    linkTextInput,
    commentLabel,
    commentInput,
    dmnLabel,
    dmnInput
  );
  for (const field of TEXT_FIELDS) {
    panelEl.append(field.labelEl, field.inputEl);
  }
  panelEl.append(implHeading);
  for (const field of IMPLEMENTATION_FIELDS) {
    panelEl.append(field.labelEl, field.inputEl);
  }

  label.style.display = 'none';
  input.style.display = 'none';
  linkTextLabel.style.display = 'none';
  linkTextInput.style.display = 'none';
  commentLabel.style.display = 'none';
  commentInput.style.display = 'none';
  dmnLabel.style.display = 'none';
  dmnInput.style.display = 'none';
  noneSelected.style.display = 'block';

  let current = null;

  eventBus.on('selection.changed', ({ newSelection }) => {
    current = newSelection.length === 1 ? newSelection[0] : null;
    render();
  });

  input.addEventListener('change', () => {
    if (!current) return;
    modeling.updateProperties(current, { 'ehub:url': input.value || undefined });
  });

  linkTextInput.addEventListener('change', () => {
    if (!current) return;
    modeling.updateProperties(current, { 'ehub:urlText': linkTextInput.value || undefined });
  });

  commentInput.addEventListener('change', () => {
    if (!current) return;
    modeling.updateProperties(current, { 'ehub:comment': commentInput.value || undefined });
  });

  dmnInput.addEventListener('change', () => {
    if (!current) return;
    modeling.updateProperties(current, { 'ehub:dmn': dmnInput.value || undefined });
  });

  function render() {
    if (current) {
      noneSelected.style.display = 'none';
      label.style.display = 'block';
      input.style.display = 'block';
      input.value = getElementUrl(current) || '';
      linkTextLabel.style.display = 'block';
      linkTextInput.style.display = 'block';
      linkTextInput.value = getElementUrlText(current) || '';
      commentLabel.style.display = 'block';
      commentInput.style.display = 'block';
      commentInput.value = getElementComment(current) || '';
      const isBrt = isBusinessRuleTask(current);
      dmnLabel.style.display = isBrt ? 'block' : 'none';
      dmnInput.style.display = isBrt ? 'block' : 'none';
      dmnInput.value = getElementDmn(current) || '';
      implHeading.style.display = 'block';
      for (const field of [...TEXT_FIELDS, ...IMPLEMENTATION_FIELDS]) {
        field.labelEl.style.display = 'block';
        field.inputEl.style.display = 'block';
        field.inputEl.value = getElementText(current, field.attr) || '';
      }
    } else {
      noneSelected.style.display = 'block';
      label.style.display = 'none';
      input.style.display = 'none';
      linkTextLabel.style.display = 'none';
      linkTextInput.style.display = 'none';
      commentLabel.style.display = 'none';
      commentInput.style.display = 'none';
      dmnLabel.style.display = 'none';
      dmnInput.style.display = 'none';
      implHeading.style.display = 'none';
      for (const field of [...TEXT_FIELDS, ...IMPLEMENTATION_FIELDS]) {
        field.labelEl.style.display = 'none';
        field.inputEl.style.display = 'none';
      }
    }
  }
}
