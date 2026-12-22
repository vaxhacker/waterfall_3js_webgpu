import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

function luminance(color) {
  const rgb = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color)
  assert.ok(rgb, `Expected an opaque desktop color, received ${color}`)
  const [r, g, b] = rgb.slice(1).map((channel) => {
    const n = Number(channel) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// A selected button may have light text on dark fill or the reverse.
function contrastRatio(foreground,background) {
  const ratio = (luminance(foreground) + 0.05) / (luminance(background) + 0.05)
  return Math.max(ratio,1/ratio)
}

export async function verifyDesktops(page) {
  await mkdir('.cache/desktop', { recursive: true })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const { launcher } = await import('./app-launcher.mjs')
  await launcher(page.locator('cascade-lab')).choose('interface')
  const field = page.locator('studio-window#interface').getByLabel('Window theme', { exact: true })
  const groups = await field.locator('optgroup').evaluateAll((list) => list.map((x) => x.label))
  assert.deepEqual(groups, ['Glass', 'Early desktops', 'Windows', 'Macintosh', 'Workstations'])
  const stations = field.locator('optgroup[label=Workstations] option')
  const desktopNames = await stations.allTextContents()
  assert.deepEqual(desktopNames, ['CDE', 'Solaris OpenWindows', 'Sun NeWS', 'OSF/Motif', 'NeXTSTEP', 'SGI IRIX', 'OS/2 Warp'])
  const key = launcher(page.locator('cascade-lab')).trigger
  const keyBounds = await key.boundingBox()
  const themes = await field.locator('optgroup:not(:first-child) option').allTextContents()
  const header = page.locator('flow-inspector header').first()
  const panel = page.locator('flow-inspector')
  const seen = new Set()
  const app = page.locator('cascade-lab')
  await app.evaluate((root) => {
    const { lab } = root
    const invalidate = lab.invalidate.bind(lab)
    window.themeInvalidations = []
    // Late texture decode legitimately wakes the canvas. Count only
    // synchronous redraw requests from actual theme edits.
    let selection
    root.addEventListener(
      'tune',
      (e) => {
        selection = e.detail.theme
        if (selection) window.themeChanges = (window.themeChanges ?? 0) + 1
        queueMicrotask(() => {
          selection = undefined
        })
      },
      true,
    )
    lab.invalidate = () => {
      if (selection) window.themeInvalidations.push(selection)
      invalidate()
    }
  })
  for (const theme of [...themes, 'Lagoon']) {
    await field.selectOption(theme)
    await page.waitForFunction((name) => document.querySelector('cascade-lab').lab.live.theme === name, theme)
    const view = await header.evaluate((h) => {
      const style = getComputedStyle(h)
      const selected = getComputedStyle(h.getRootNode().querySelector('nav button[aria-pressed=true]'))
      return {
        bar: style.getPropertyValue('--desk-bar'),
        width: h.clientWidth,
        scroll: h.scrollWidth,
        ink: style.color,
        selection: selected.getPropertyValue('--desk-pick'),
        text: selected.color,
        fill: selected.backgroundColor,
      }
    })
    if (desktopNames.includes(theme)) {
      assert.equal(await key.getAttribute('data-finish'), theme === 'Sun NeWS' ? 'mono' : theme === 'OS/2 Warp' ? 'pixel' : 'workstation')
      const bounds = await key.boundingBox()
      assert.equal(bounds.width, keyBounds.width, theme)
      assert.equal(bounds.height, keyBounds.height, theme)
      assert.equal(bounds.height, 56, theme)
    }
    assert.ok(view.scroll <= view.width + 1, theme)
    assert.equal(!!view.bar, theme !== 'Lagoon', theme)
    if (view.selection) {
      const [foreground, background] = await button('Macros').evaluate((el) => {
        const style = getComputedStyle(el)
        return [style.color, style.backgroundColor]
      })
      assert.ok(contrastRatio(foreground,background) >= 4.5, theme + ' macro button')
      const contrast = contrastRatio(view.text,view.fill)
      assert.ok(contrast >= 4.5, `${theme} selected tab contrast ${contrast.toFixed(2)}`)
    }
    seen.add(view.bar)
    if (
      [
        'Amiga Workbench',
        'Atari ST',
        'DOS ASCII',
        'GEOS 64',
        'CDE',
        'Solaris OpenWindows',
        'Sun NeWS',
        'OSF/Motif',
        'NeXTSTEP',
        'SGI IRIX',
        'OS/2 Warp',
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
      await panel.screenshot({ path: `.cache/desktop/${theme.replaceAll('/', '-')}.png` })
      if (['Windows 3.11', 'Windows 95', 'Amiga Workbench', 'Lagoon', 'DOS ASCII'].includes(theme))
        await page.screenshot({ path: `.cache/desktop/screen-${theme}.png` })
    }
  }
  assert.ok(seen.size > 20)
  const [redraws, changes] = await app.evaluate(() => [window.themeInvalidations, window.themeChanges])
  assert.equal(changes, themes.length + 1)
  assert.deepEqual(redraws, [], 'paused scene redrawn by a theme change')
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
