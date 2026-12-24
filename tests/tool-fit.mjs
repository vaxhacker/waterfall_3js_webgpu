import assert from 'node:assert/strict'

const tools = ['orbit', 'pour', 'splash', 'skip', 'drop', 'loupe', 'speed']

/** Every control of a tool is in sight as soon as its window opens, down to
 * the last one: nothing scrolls, and nothing waits behind a fold. The window
 * stays between the toolbar and the dock, and beside the Simulation panel. */
export async function checkToolFit(app, page) {
  const start = page.viewportSize(), wrong = []
  try {
    for (const [width, height] of [[1440, 900], [1280, 800]]) {
      await page.setViewportSize({ width, height })
      for (const id of tools) {
        await app.evaluate((el, id) => el.openApp(new CustomEvent('app', { detail: id })), id)
        const shell = app.locator('studio-window#' + id)
        await shell.locator('tool-face section').waitFor()
        // A recipe adds a line about itself.
        if (id === 'skip') await shell.locator('preset-picker select').selectOption({ label: 'Counterpoint' })
        await page.waitForTimeout(150)
        const { controls, lost, over } = await shell.evaluate(outOfSight)
        const at = `${id} at ${width} × ${height}`
        assert.ok(controls >= 3, `${at} has its controls`)
        if (lost.length) wrong.push(`${at}, out of sight: ${lost.join(', ')}`)
        if (over.length) wrong.push(`${at} lies over ${over.join(', ')}`)
        await app.evaluate((el, id) => el.closeApp(new CustomEvent('app', { detail: id })), id)
        await shell.waitFor({ state: 'detached' })
      }
    }
  } finally {
    await page.setViewportSize(start)
  }
  assert.ok(!wrong.length, wrong.join('\n'))
  console.log('Tool windows · every control in sight without scrolling at 1440 × 900 and 1280 × 800')
}

/** The controls that are folded away or stand outside the open part of the
 * window, and the bars that the window lies over. */
function outOfSight(shell) {
  const content = shell.shadowRoot.querySelector('#content'), edge = content.getBoundingClientRect()
  const lost = content.scrollHeight - content.clientHeight > 1 ? [`${content.clientHeight} of ${content.scrollHeight} pixels in sight`] : []
  let controls = 0
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) walk(el.shadowRoot)
      // The entry behind a value opens with a click on it.
      if (!el.matches('button, input, select') || el.hidden) continue
      controls++
      const box = el.getBoundingClientRect()
      if (!box.height || box.top < edge.top - 1 || box.bottom > edge.bottom + 1) lost.push(el.ariaLabel ?? el.getRootNode().host?.param ?? el.textContent.trim())
    }
  }
  walk(shell.querySelector('instrument-view').shadowRoot)
  const frame = shell.getBoundingClientRect()
  const over = ['.top', '.dock', 'flow-inspector'].filter((name) => {
    const bar = shell.getRootNode().querySelector(name)?.getBoundingClientRect()
    return bar?.width && frame.left < bar.right && frame.right > bar.left && frame.top < bar.bottom && frame.bottom > bar.top
  })
  return { controls, lost, over }
}
