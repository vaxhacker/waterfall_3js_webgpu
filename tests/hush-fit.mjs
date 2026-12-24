import assert from 'node:assert/strict'

/** All of HUSH is in sight as soon as its window opens on a computer, and
 * nothing scrolls: with its deer, with every setting automated, and with the
 * LFO buttons of any one of them open. On a low
 * screen the toolbar above it stays free. */
export async function checkHushFit(app, page) {
  const start = page.viewportSize(), wrong = []
  const shell = app.locator('studio-window#hush'), studio = shell.locator('hush-studio')
  try {
    for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900], [1512, 982], [1600, 900], [1600, 1000]]) {
      await page.setViewportSize({ width, height })
      await app.evaluate((el) => el.openApp(new CustomEvent('app', { detail: 'hush' })))
      await studio.waitFor()
      await studio.getByRole('button', { name: 'Next ready-made look' }).click()
      for (const automated of [false, true]) {
        const { controls, lost, map } = await studio.evaluate(outOfSight, automated)
        const at = `HUSH at ${width} × ${height}${automated ? ', automated' : ''}`
        // Ten sliders with an LFO and a pin button each, eleven pictures, and what adds and removes deer.
        assert.ok(controls >= 46, `${at} has ${controls} controls`)
        assert.ok(map.width >= 365 && map.height >= 290, `${at} has a map of ${map.width} × ${map.height}`)
        wrong.push(...lost.map((what) => `${at}: ${what}`))
      }
      await app.evaluate((el) => el.closeApp(new CustomEvent('app', { detail: 'hush' })))
      await shell.waitFor({ state: 'detached' })
    }
    assert.ok(!wrong.length, wrong.join('\n'))
  } finally {
    await page.setViewportSize(start)
  }
  console.log('HUSH · every control in sight on six screens, automated too')
}

/** What stands outside the open part of the window or over something else. */
async function outOfSight(studio, automated) {
  const { host: view } = studio.getRootNode(), shell = view.closest('studio-window'), content = shell.shadowRoot.querySelector('#content')
  const root = studio.shadowRoot, sliders = [...root.querySelectorAll('flow-slider')], keys = sliders.map(({ param }) => param), lost = []
  if (automated) {
    // The longest readings: every live value differs from its setting.
    const { settings } = studio, live = { ...settings, ...Object.fromEntries(keys.map((key) => [key, settings[key] > .5 ? settings[key] - .13 : settings[key] + .13])) }
    Object.assign(studio, { live, settings: Object.assign(Object.create(settings), { routes: Object.fromEntries(keys.map((key) => [key, 1])) }) })
    await studio.updateComplete
    if (root.querySelectorAll('.level output').length !== keys.length) lost.push('not every slider shows its live value')
  }
  const rest = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  const scrolls = (when) => {
    const over = content.scrollHeight - content.clientHeight
    if (over > 0) lost.push(`scrolls ${over} pixels ${when}`)
  }
  await rest()
  scrolls('as it opens')

  const edge = content.getBoundingClientRect(), all = []
  const walk = (root) => {
    for (const el of root.querySelectorAll('*')) {
      if (el.shadowRoot) walk(el.shadowRoot)
      if (el.matches('button, input, select, [role=slider]') && el.checkVisibility({ visibilityProperty: true })) all.push(el)
    }
  }
  walk(root)
  for (const el of [...all, root.querySelector('maker-mark')]) {
    const box = el.getBoundingClientRect()
    if (box.top < edge.top - 1 || box.bottom > edge.bottom + 1 || box.left < edge.left - 1 || box.right > edge.right + 1) lost.push('out of sight: ' + (el.ariaLabel ?? el.textContent.trim()))
  }
  // Nothing in a column reaches into the next part of it, and no name breaks.
  for (const parts of [['.watching', '.this', '.count'], ['.antlers', '.all', 'maker-mark'], ['look-pill', 'deer-map']]) {
    const boxes = parts.map((name) => root.querySelector(name).getBoundingClientRect())
    boxes.slice(1).forEach(({ top }, i) => { if (top < boxes[i].bottom - .5) lost.push(`${parts[i]} reaches over ${parts[i + 1]}`) })
  }
  for (const el of sliders) {
    const name = el.shadowRoot.querySelector('label span')
    if (name.getClientRects().length > 1 || name.offsetHeight > 22) lost.push(`the name ${el.param} breaks`)
  }
  const bar = shell.getRootNode().querySelector('.top').getBoundingClientRect(), frame = shell.getBoundingClientRect()
  if (innerHeight < 990 && frame.top < bar.bottom) lost.push('lies over the toolbar')

  if (automated) for (const el of sliders) {
    el.mapping = true
    await el.updateComplete
    scrolls(`with the LFO buttons of ${el.param}`)
    el.mapping = false
    await el.updateComplete
  }
  const { width, height } = root.querySelector('deer-map').getBoundingClientRect()
  return { controls: all.length, lost, map: { width, height } }
}
