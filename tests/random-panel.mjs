import assert from 'node:assert/strict'
import { contrast } from './desktop-ink.mjs'

/** The die goes to another scene. The arrow beside it opens the menu, which
 * starts and stops random mode. Without a GPU scenes change with a cut. */
export async function checkRandomPanel(page, app, buttons, capture) {
  const panel = page.getByRole('dialog', { name: 'Random mode', exact: true })
  const [die, arrow] = [buttons.locator('.random'), buttons.locator('.random-options')]
  const inPanel = (name) => panel.getByRole('button', { name, exact: true })
  const state = () => app.evaluate((shell) => ({ scene: shell.lab.index, tour: shell.tour?.tour.name, next: shell.random?.next.tour.name }))
  await arrow.scrollIntoViewIfNeeded()
  await arrow.click()
  await panel.waitFor()
  assert.equal(await arrow.getAttribute('aria-expanded'), 'true')
  const frame = await panel.boundingBox(), view = page.viewportSize()
  assert.ok(frame.x >= 0 && frame.y >= 0 && frame.x + frame.width <= view.width && frame.y + frame.height <= view.height)
  assert.ok(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth))
  await arrow.click()
  assert.equal(await panel.isVisible(), false, 'the arrow closes it again')
  await arrow.click()
  await page.waitForTimeout(700)
  assert.equal(await app.locator('control-tip tip-surface').count(), 0, 'no tip covers the menu')
  const stay = panel.getByRole('combobox')
  await inPanel('Tours').click()
  assert.ok(await stay.isDisabled(), 'tours have their own time')
  await inPanel('Scenes').click()
  await stay.selectOption({ label: '30 s' })
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('waterfallsim.random.v1'))), { kind: 'Scenes', hold: 30 })
  await capture?.()
  await page.keyboard.press('Escape')
  assert.equal(await panel.isVisible(), false)
  assert.ok(await arrow.evaluate((node) => node.matches(':focus')))
  await die.press('ArrowDown')
  await panel.waitFor()
  await inPanel('Start').click()
  const { scene, next } = await state()
  assert.ok(next)
  assert.equal(await app.locator('.chooser .random-buttons[data-on]').count(), 1)
  const line = app.locator('.next-tour')
  assert.equal(await line.getByRole('status').innerText(), `Next: ${next}`)
  if (!await die.isVisible()) await app.evaluate((shell) => { shell.help(); return shell.updateComplete })
  await die.click()
  const after = await state()
  assert.notEqual(after.scene, scene)
  assert.ok(after.next && after.next !== next, 'it goes on at once, and so does random mode')
  await line.getByRole('button', { name: 'Stop random mode' }).click()
  assert.deepEqual(await state(), { ...after, next: undefined })
  assert.equal(await line.count(), 0)
}

/** Readable in every kind of theme, and clear of everything else at any size. */
export async function checkRandomLooks(page, app) {
  const panel = page.getByRole('dialog', { name: 'Random mode', exact: true })
  const faint = []
  for (const theme of ['Lagoon', 'DOS ASCII', 'Windows 95', 'Windows 11', 'Amiga Workbench', 'NeXTSTEP']) {
    await app.evaluate(async (shell, theme) => {
      await shell.setTheme(theme)
      shell.randomChoices = { kind: 'Both', hold: 60 }
      shell.random = { next: { tour: { name: 'Long Way Down to the Harbour' } } }
      shell.requestUpdate()
      await shell.updateComplete
    }, theme)
    await app.locator('.chooser .random-options').click()
    const targets = [['Scenes', panel.getByText('Scenes')], ['Both', panel.getByText('Both')], ['Stop', panel.getByText('Stop')],
      ['Stay', panel.locator('.row')], ['die', app.locator('.chooser .random')]]
    for (const [name, count, ratio] of await contrast(page, targets))
      if (count < 10 || ratio < 4.5) faint.push(`${theme}: ${name} ${ratio}`)
    await page.keyboard.press('Escape')
  }
  assert.deepEqual(faint, [])
  for (const [width, height] of [[320, 640], [360, 740], [390, 844], [476, 900], [600, 900], [606, 900], [810, 900], [811, 760],
    [844, 390], [921, 760], [1160, 760], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    const over = await app.evaluate((shell) => {
      const box = (query) => shell.shadowRoot.querySelector(query)?.getBoundingClientRect()
      const [text, cross] = [box('.next-tour span'), box('.next-tour button')]
      return ['.chooser', '.utilities', '.readouts', '.dock', '.mobile-help'].filter((query) => {
        const other = box(query)
        return other?.width && other.left < cross.right && other.right > text.left && other.top < cross.bottom && other.bottom > text.top
      })
    })
    assert.deepEqual(over, [], `${width} × ${height}`)
  }
  await app.evaluate((shell) => { shell.random = undefined; shell.requestUpdate(); return shell.updateComplete })
}
