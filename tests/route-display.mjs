import assert from 'node:assert/strict'

// Both paths must use the same black case and LCD controls, even under a
// desktop theme. A native track with only accent-color used to slip through.
export async function checkRouteDisplay(editor, expected) {
  const amount = editor.locator('route-amount')
  assert.equal(await amount.getByRole('slider').getAttribute('aria-valuetext'), expected)
  const digits = amount.getByRole('button').locator('svg')
  assert.equal(await digits.locator('path').count(), expected.length - 1)
  assert.ok(await digits.isVisible())
  const controls = editor.locator('route-amount input[type=range], route-range input[type=range]')
  const tracks = await controls.evaluateAll(inputs => inputs.map(input => {
    const glass = getComputedStyle(input.closest('.lcd'))
    return [getComputedStyle(input).appearance, glass.backgroundImage, glass.color]
  }))
  assert.equal(tracks.length, 3)
  assert.equal(tracks[0][0], 'none')
  assert.notEqual(tracks[0][1], 'none')
  assert.deepEqual(tracks[1], tracks[0])
  assert.deepEqual(tracks[2], tracks[0])
  assert.deepEqual(await editor.evaluate(el => {
    const style = getComputedStyle(el)
    return [style.borderStyle, style.borderColor]
  }), ['solid', 'rgb(5, 6, 7)'])
  for (const part of [editor, amount, editor.locator('route-range')])
    assert.ok(await part.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  // High contrast removes the gradient. Keep the panel opaque over the instrument.
  const page = editor.page()
  await page.emulateMedia({ forcedColors: 'active' })
  try {
    assert.ok(await editor.evaluate(el => {
      const style = getComputedStyle(el)
      return style.backgroundImage === 'none' && style.backgroundColor.startsWith('rgb(')
    }), 'The routing panel must have a solid background in high contrast')
  } finally {
    await page.emulateMedia({ forcedColors: null })
  }
}
