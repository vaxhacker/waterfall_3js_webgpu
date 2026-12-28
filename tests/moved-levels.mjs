import assert from 'node:assert/strict'

/** Automation moves every slider of a window at once, first to its low end and
 * then to its high end, so each one also shows its longest value. The value
 * takes the place of the set one, every name keeps to one line, nothing
 * overlaps, and the window is as high as it is at rest. `patch` wakes every slider. */
export async function checkMovedLevels(page, shell, panel, patch) {
  const host = shell.locator('instrument-view')
  const rows = () => panel.evaluate(el => [...el.shadowRoot.querySelectorAll('.level')].map(level => {
    // Seeds have an always-visible number entry. Other levels show the value on a slider.
    const slider = level.querySelector('flow-slider'), root = slider?.shadowRoot ?? level.querySelector('.number-entry')
    const edge = level.getBoundingClientRect().right, value = root.querySelector('precise-value')
    const figure = value.shadowRoot.querySelector('output, input')
    const parts = [root.querySelector('label span, .field-name'), value, root.querySelector('.map'), (slider ?? root).querySelector('.pin')]
      .filter(Boolean).map(part => part.getBoundingClientRect())
    return {
      key: level.dataset.param, idle: 'idle' in level.dataset, broken: parts[0].height > 24,
      figure: figure instanceof HTMLInputElement ? figure.value : figure.textContent,
      crowded: parts.some((part, i) => part.right > (parts[i + 1]?.left ?? edge) + 1),
    }
  }))
  const before = await host.evaluate(({ settings, base }) => ({ settings, base })), keys = (await rows()).map(({ key }) => key)
  const heights = new Map()
  const named = (found, trait) => found.filter(row => row[trait]).map(({ key }) => key)
  for (const end of [undefined, 1, 2]) {
    const figures = await host.evaluate((view, { end, keys, patch }) => {
      const { controls } = window.model, moved = end ? Object.fromEntries(keys.map(key => [key, controls[key][end]])) : {}
      view.base = { ...view.base, ...patch, routes: end ? Object.fromEntries(keys.map(key => [key, 1])) : {} }
      view.settings = { ...view.base, ...moved }
      return keys.map(key => view.settings[key].toFixed(String(controls[key][3]).split('.')[1]?.length ?? 0))
    }, { end, keys, patch })
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720], [390, 844]]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
      const at = `at ${width} × ${height}, ${['at rest', 'every low end', 'every high end'][end ?? 0]}`, now = await rows()
      assert.deepEqual(named(now, 'idle'), [], `awake ${at}`)
      assert.deepEqual(now.filter(({ figure }, i) => !figure.startsWith(figures[i])), [], `the figure is the live one ${at}`)
      assert.deepEqual(named(now, 'broken'), [], `every name keeps to one line ${at}`)
      assert.deepEqual(named(now, 'crowded'), [], `nothing overlaps ${at}`)
      const high = await shell.evaluate(el => el.shadowRoot.querySelector('#content').scrollHeight)
      if (!end) heights.set(width, high)
      assert.equal(high, heights.get(width), `the height of the window ${at}`)
    }
  }
  assert.equal(await panel.locator('.level output').filter({ hasText: '→' }).count(), 0, 'nothing stands beside a name')
  await host.evaluate((view, before) => Object.assign(view, before), before)
}
