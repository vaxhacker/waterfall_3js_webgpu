import assert from 'node:assert/strict'

/** Exercise a water studio inside the same movable window and settings
 * bindings as the interface, without rendering the whole landscape. */
export async function waterPanel(page, app, exercise) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(id => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = id
    shell.className = 'instrument'
    shell.heading = id.toUpperCase()
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = id
    view.standalone = true
    view.settings = view.base = { ...defaults }
    view.addEventListener('tune', ({ detail }) => {
      view.settings = view.base = applyPatch(view.base, detail)
    })
    shell.append(view)
    document.body.append(shell)
  }, app)
  const shell = page.locator('studio-window#' + app)
  const host = shell.locator('instrument-view'), panel = shell.locator(app + '-studio')
  const read = key => host.evaluate((el, key) => el.base[key], key)
  const button = name => panel.getByRole('button', { name, exact: true })
  const input = key => panel.locator(`[data-param="${key}"] flow-slider input[type=range]`)
  try {
    await panel.waitFor()
    await exercise({ host, panel, button, input, read })
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const clipped = await panel.evaluate(el => [...el.shadowRoot.querySelectorAll('article, section, button, flow-slider')]
        .filter(node => node.scrollWidth > node.clientWidth + 2).map(node => node.localName))
      assert.deepEqual(clipped, [], app + ' at ' + width)
      if (app === 'underwater' && width < 600) {
        const preview = panel.locator('.scope')
        const last = input('diveTurbulence')
        await last.scrollIntoViewIfNeeded()
        const screen = await preview.boundingBox(), slider = await last.boundingBox()
        assert.ok(screen.y >= 0 && screen.y + screen.height <= slider.y, 'keep the preview above the last slider')
      }
    }
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
