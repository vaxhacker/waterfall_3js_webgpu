import assert from 'node:assert/strict'

/** Placement stays in sight when HUSH opens. Expanding the two sections
 * should make every control reachable by scrolling inside the window. */
async function inspectHush(studio, automated) {
  const shell = (studio.getRootNode().host ?? studio).closest('studio-window')
  const content = shell.shadowRoot.querySelector('#content'), root = studio.shadowRoot
  const lost = [], rest = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  const sliders = [...root.querySelectorAll('flow-slider')]
  const layouts = root.querySelector('.layouts'), looks = root.querySelector('.looks')
  const box = el => el.getBoundingClientRect()
  function check(el, name) {
    const pos = box(el), edge = box(content)
    if (!pos.width || !pos.height || pos.top < edge.top - 1 || pos.bottom > edge.bottom + 1
      || pos.left < edge.left - 1 || pos.right > edge.right + 1) lost.push(name)
  }
  await rest()
  const map = root.querySelector('deer-map')
  if (!automated) {
    if (layouts.open || looks.open || root.querySelector('deer-portrait')) lost.push('started expanded')
    for (const el of [map, ...root.querySelectorAll('.count button, .this .heads, .this .poses')]) check(el, el.localName)
    layouts.open = looks.open = true
  } else {
    const keys = sliders.map(el => el.param), { settings } = studio
    const live = Object.fromEntries(keys.map(key => [key, settings[key] > .5 ? settings[key] - .13 : settings[key] + .13]))
    Object.assign(studio, { live: { ...settings, ...live },
      settings: { ...settings, routes: Object.fromEntries(keys.map(key => [key, 1])) } })
    await studio.updateComplete
    if (root.querySelectorAll('.level output').length !== keys.length) lost.push('missing live reading')
  }
  await rest()
  const top = shell.getRootNode().querySelector('.top')
  if (top && box(shell).top < box(top).bottom) lost.push('overlaps the toolbar')
  if (content.scrollWidth > content.clientWidth + 1) lost.push('horizontal overflow')
  const controls = []
  function walk(node) {
    for (const child of node.querySelectorAll('*')) {
      if (child.shadowRoot) walk(child.shadowRoot)
      if (child.matches('button, input, select, summary, [role=slider]') && child.checkVisibility({ visibilityProperty: true })) controls.push(child)
    }
  }
  walk(root)
  function reach(el) {
    el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    check(el, el.ariaLabel ?? el.textContent.trim())
  }
  for (const el of [...controls, root.querySelector('maker-mark')]) reach(el)
  const parts = ['.count', 'deer-map', '.hint', '.this', '.layouts', '.looks'].map(name => box(root.querySelector(name)))
  for (let i = 1; i < parts.length; i++) if (parts[i].top < parts[i - 1].bottom - 1) lost.push('sections overlap')
  for (const el of sliders) {
    const name = el.shadowRoot.querySelector('label span')
    if (name.getClientRects().length > 1 || name.offsetHeight > 22) lost.push(el.param + ' wraps')
    if (automated) {
      el.mapping = true
      await el.updateComplete
      reach(el)
      el.mapping = false
      await el.updateComplete
    }
  }
  return { controls: controls.length, lost, width: box(map).width, height: box(map).height, sliders: sliders.length }
}

export async function checkHushFit(app, page) {
  const start = page.viewportSize()
  const shell = app.locator('studio-window#hush'), studio = shell.locator('hush-studio')
  try {
    for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900], [1512, 982], [1600, 900], [1600, 1000]]) {
      await page.setViewportSize({ width, height })
      await app.evaluate((el) => el.openApp(new CustomEvent('app', { detail: 'hush' })))
      await studio.waitFor()
      for (const automated of [false, true]) {
        if (automated) await studio.getByRole('button', { name: 'Next ready-made look' }).click()
        const result = await studio.evaluate(inspectHush, automated)
        const at = `HUSH at ${width} × ${height}${automated ? ', automated' : ''}`
        assert.equal(result.sliders, 10, at)
        assert.ok(result.controls >= 46, `${at} has ${result.controls} controls`)
        assert.ok(result.width >= 365 && result.height >= 290, `${at} has a map of ${result.width} × ${result.height}`)
        assert.deepEqual(result.lost, [], at)
      }
      await app.evaluate((el) => el.closeApp(new CustomEvent('app', { detail: 'hush' })))
      await shell.waitFor({ state: 'detached' })
    }
  } finally {
    await page.setViewportSize(start)
  }
  console.log('HUSH · placement in sight, all settings reachable on six screens, automated too')
}
