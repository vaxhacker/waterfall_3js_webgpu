// Read the controls the musician can play. Rotary controls wrap their
// range inside a flow-slider. Vertical faders put the key on the range.
export const sourceLevels = (editor) => editor.locator('input[type=range]')
export const levelKeys = (levels) =>
  levels.evaluateAll((items) =>
    items.map((input) => input.dataset.setting ?? input.getRootNode().host?.param),
  )
