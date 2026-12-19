import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

export async function verifyDesktops(page) {
  await mkdir('.cache/desktop', { recursive: true })
  const button = (name) => page.getByRole('button', { name, exact: true })
  await button('Render').click()
  await button('Interface glass').click()
  const field = page.getByLabel('Window theme', { exact: true })
  const groups = await field.locator('optgroup').evaluateAll((list) => list.map((x) => x.label))
  assert.deepEqual(groups, ['Glass', 'Early desktops', 'Windows', 'Macintosh'])
  const themes = await field.locator('optgroup:not(:first-child) option').allTextContents()
  const header = page.locator('flow-inspector header').first()
  const panel = page.locator('flow-inspector')
  const seen = new Set()
  for (const theme of [...themes, 'Lagoon']) {
    await field.selectOption(theme)
    await page.waitForFunction((name) => document.querySelector('cascade-lab').lab.live.theme === name, theme)
    const view = await header.evaluate((h) => {
      const style = getComputedStyle(h)
      return {
        bar: style.getPropertyValue('--desk-bar'),
        width: h.clientWidth,
        scroll: h.scrollWidth,
        ink: style.color,
      }
    })
    assert.ok(view.scroll <= view.width + 1, theme)
    assert.equal(!!view.bar, theme !== 'Lagoon', theme)
    seen.add(view.bar)
    if (
      [
        'Amiga Workbench',
        'Atari ST',
        'GEOS 64',
        'Windows 3.1',
        'Windows 3.11',
        'Windows 95',
        'Windows XP',
        'Windows 7',
        'Mac System 1',
        'Mac OS X Aqua',
        'macOS Dark',
        'Lagoon',
      ].includes(theme)
    ) {
      await panel.screenshot({ path: `.cache/desktop/${theme}.png` })
      if (['Windows 3.11', 'Windows 95', 'Amiga Workbench', 'Lagoon'].includes(theme))
        await page.screenshot({ path: `.cache/desktop/screen-${theme}.png` })
    }
  }
  assert.ok(seen.size > 20)
  await field.selectOption('Amiga Workbench')
  await page.setViewportSize({ width: 390, height: 820 })
  await page.screenshot({ path: '.cache/desktop/narrow.png' })
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
  console.log(
    'Window themes',
    themes.length,
    'title bar styles',
    seen.size,
    'restored Lagoon and checked phone width',
  )
}
