import assert from 'node:assert/strict'

const tools = ['orbit', 'pour', 'splash', 'skip', 'drop', 'loupe', 'speed']
const open = (app, id) => app.evaluate((el, id) => el.openApp(new CustomEvent('app', { detail: id })), id)
const close = async (app, id) => {
  await app.evaluate((el, id) => el.closeApp(new CustomEvent('app', { detail: id })), id)
  await app.locator('studio-window#' + id).waitFor({ state: 'detached' })
}
const explorer = (app, shown) => app.evaluate(async (el, shown) => {
  Object.assign(el, { explorerOpen: shown, ...(shown && { foreground: 'explorer' }) })
  el.requestUpdate()
  await el.updateComplete
}, shown)

/** Every control of a tool is in sight as soon as its window opens, down to
 * the last one, and nothing scrolls. Skip may keep a group closed, but shows
 * its name. The window leaves the toolbar, the dock and the buttons in the
 * corner free. */
export async function checkToolFit(app, page) {
  const start = page.viewportSize(), wrong = []
  const before = await app.evaluate((el) => el.explorerOpen)
  try {
    await explorer(app, false)
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 800], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      for (const id of tools) {
        await open(app, id)
        const shell = app.locator('studio-window#' + id)
        await shell.locator('tool-face section').waitFor()
        // A recipe adds a line about itself.
        if (id === 'skip') await shell.locator('preset-picker select').selectOption({ label: 'Counterpoint' })
        await page.waitForTimeout(150)
        const { controls, lost, over } = await shell.evaluate(outOfSight)
        const at = `${id} at ${width} × ${height}`
        assert.ok(controls >= 3, `${at} has its controls`)
        if (id === 'drop') {
          const sockets = await shell.locator('.tool-dials flow-slider [part=sockets]').evaluateAll(rows =>
            rows.map(row => {
              const box = row.getBoundingClientRect()
              return box.top + box.height / 2
            }))
          assert.equal(sockets.length, 3)
          assert.ok(Math.max(...sockets) - Math.min(...sockets) <= 1, `${at} offsets the Release height sockets`)
        }
        if (lost.length) wrong.push(`${at}, out of sight: ${lost.join(', ')}`)
        if (over.length) wrong.push(`${at} lies over ${over.join(', ')}`)
        await close(app, id)
      }
    }
    assert.ok(!wrong.length, wrong.join('\n'))
    await besideExplorer(app, page)
    await groupsOfSkip(app, page)
  } finally {
    await explorer(app, before)
    await page.setViewportSize(start)
  }
  console.log('Tool windows · every control in sight on four screens, room for Explorer, and the groups of Skip')
}

/** The controls that stand outside the open part of the window, and the bars
 * that the window lies over. */
function outOfSight(shell) {
  const content = shell.shadowRoot.querySelector('#content'), edge = content.getBoundingClientRect()
  const lost = content.scrollHeight - content.clientHeight > 1 ? [`${content.clientHeight} of ${content.scrollHeight} pixels in sight`] : []
  let controls = 0
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.parentElement?.closest('settings-details:not([open])')) continue
      if (el.shadowRoot) walk(el.shadowRoot)
      // The entry behind a value opens with a click on it.
      if (!el.matches('button, input, select, summary') || el.hidden) continue
      controls++
      const box = el.getBoundingClientRect()
      if (!box.height || box.top < edge.top - 1 || box.bottom > edge.bottom + 1) lost.push(el.ariaLabel ?? el.getRootNode().host?.param ?? el.textContent.trim())
    }
  }
  walk(shell.querySelector('instrument-view').shadowRoot)
  const frame = shell.getBoundingClientRect()
  const over = ['.top', '.dock', '.info'].filter((name) => {
    const bar = shell.getRootNode().querySelector(name).getBoundingClientRect()
    if (!bar.width) lost.push(name + ' has no place on the screen')
    return frame.left < bar.right && frame.right > bar.left && frame.top < bar.bottom && frame.bottom > bar.top
  })
  return { controls, lost, over }
}

/** A jump from Explorer covers no more of it than a tool of the
 * ordinary 656 pixels has to. */
async function besideExplorer(app, page) {
  for (const [width, height, most] of [[1440, 900, 50], [1366, 768, 124], [1280, 800, 0], [1920, 1080, 0]]) {
    await page.setViewportSize({ width, height })
    for (const [id, field] of [['skip', 'skipBands'], ['splash', 'crown'], ['pour', 'pourZ']]) {
      await explorer(app, true)
      await app.evaluate((el, [id, field]) => el.openInstrument(id, field), [id, field])
      const shell = app.locator('studio-window#' + id)
      await shell.locator('tool-face section').waitFor()
      await page.waitForTimeout(150)
      const hidden = await shell.evaluate((el) => {
        const one = el.getRootNode().querySelector('#explorer').getBoundingClientRect(), two = el.getBoundingClientRect()
        return Math.max(0, Math.min(one.right, two.right) - Math.max(one.left, two.left))
      })
      assert.ok(hidden <= most + 1, `${id} hides ${hidden} pixels of Explorer at ${width} × ${height}`)
      await close(app, id)
    }
  }
  await explorer(app, false)
}

/** Skip opens its groups where they all fit side by side with half of the
 * falls left, and closes them with the room. A group that the visitor closed
 * stays closed. */
async function groupsOfSkip(app, page) {
  const shell = app.locator('studio-window#skip')
  const groups = () => shell.locator('settings-details').evaluateAll((all) => all.map((el) => (el.shadowRoot.querySelector('details').open ? 1 : 0)).join(''))
  const at = async (width, height, wanted) => {
    await page.setViewportSize({ width, height })
    // Layout reacts to the resize on the next frame. Wait through its
    // ResizeObserver and the resulting component update before reading.
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    assert.equal(await groups(), wanted, `the open groups of Skip at ${width} × ${height}`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(app, 'skip')
  await shell.locator('tool-face section').waitFor()
  await at(1440, 900, '0000')
  await at(1920, 1000, '1111')
  const { lost } = await shell.evaluate(outOfSight), box = await shell.boundingBox()
  assert.deepEqual(lost, [])
  // The middle of the falls in the first scene is at 890 pixels.
  assert.ok(box.x + box.width < 892, `Skip ends at ${box.x + box.width} of 1920 pixels`)
  await at(1024, 700, '0000')
  await at(1920, 1000, '1111')
  await shell.locator('settings-details').nth(1).locator('summary').click()
  await shell.getByRole('button', { name: 'Fold Skip' }).click()
  await shell.getByRole('button', { name: 'Expand Skip' }).click()
  await at(1920, 1000, '1011')
  await at(1024, 700, '0000')
  await at(1920, 1000, '1011')
  await close(app, 'skip')
}
