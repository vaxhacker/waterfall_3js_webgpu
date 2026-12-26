import { explorerRows } from './explorer-rows.mjs'
import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

// Measure painted pixels. Computed background-color misses button bevels,
// translucent overlays and text or icons inherited across a shadow root.
export async function contrast(page, targets) {
  const areas = []
  for (const [name, target] of targets) {
    const box = await target.boundingBox()
    assert.ok(box, name)
    areas.push({ name, ...box })
  }
  const capture = async () =>
    (await page.screenshot({ scale: 'css', animations: 'disabled' })).toString('base64')
  const rendered = await capture()
  for (const [, target] of targets) {
    await target.evaluate((node) => {
      const style = document.createElement('style')
      style.className = 'contrast-probe'
      style.textContent =
        '[data-measure-ink], [data-measure-ink] * { -webkit-text-fill-color: transparent !important; text-shadow: none !important; }' +
        '[data-measure-ink] :is(svg, waterfall-orb) { visibility: hidden !important }'
      node.getRootNode().append(style)
      node.setAttribute('data-measure-ink', '')
    })
  }
  let surfaces
  try {
    surfaces = await capture()
  } finally {
    for (const [, target] of targets) {
      await target.evaluate((node) => {
        node.removeAttribute('data-measure-ink')
        node.getRootNode().querySelector('.contrast-probe')?.remove()
      })
    }
  }
  return page.evaluate(
    async ({ rendered, surfaces, areas }) => {
      async function raster(source) {
        const image = new Image()
        image.src = 'data:image/png;base64,' + source
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.width
        canvas.height = image.height
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(image, 0, 0)
        return ctx
      }
      const actual = await raster(rendered)
      const blank = await raster(surfaces)
      function linear(byte) {
        const c = byte / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      function light(data, i) {
        return 0.2126 * linear(data[i]) + 0.7152 * linear(data[i + 1]) + 0.0722 * linear(data[i + 2])
      }
      return areas.map(({ name, x, y, width, height }) => {
        const region = [Math.ceil(x), Math.ceil(y), Math.floor(width), Math.floor(height)]
        const a = actual.getImageData(...region).data
        const b = blank.getImageData(...region).data
        const ink = []
        for (let i = 0; i < a.length; i += 4) {
          const ratio = (light(a, i) + 0.05) / (light(b, i) + 0.05)
          if (Math.abs(ratio - 1) > 0.05) ink.push(Math.max(ratio, 1 / ratio))
        }
        // Ignore antialiasing on edges. Three isolated bright pixels on a
        // blinking meter shouldn't be enough to pass for legible text.
        ink.sort((a, b) => b - a)
        return [name, ink.length, Number((ink[Math.max(3, Math.floor(0.05 * ink.length))] ?? 1).toFixed(2))]
      })
    },
    { rendered, surfaces, areas },
  )
}

export async function inspectDesktopInk(fixture, page) {
  const menu = launcher(fixture)
  const old = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 884 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await menu.choose('interface')
  const panel = fixture.locator('studio-window#interface')
  const theme = panel.getByLabel('Window theme', { exact: true })
  const original = await theme.inputValue()
  const close = panel.getByRole('button', { name: 'Close UI Settings', exact: true })
  const explorer = explorerRows(fixture)
  const keys = new Map()
  const read = async (title, targets) => {
    const readings = await contrast(page, targets)
    for (const [k, count, ratio] of readings) keys.set(title + ' ' + k, { count, ratio })
    console.log(title, JSON.stringify(readings))
  }
  const restore = panel.getByRole('button', { name: 'Restore palette', exact: true })
  const studios = ['explorer', 'macros'].map((key) => [
    key,
    fixture.locator('studio-launch[kind=' + key + '] button:visible'),
  ])
  const dock = ['Orbit', 'Pour', 'Splash', 'Skip', 'Drop'].map((label) => [
    label,
    fixture.getByRole('button', { name: label, exact: true }),
  ])
  const rows = ['~scene', 'Fluid', 'World', 'Motion', 'Render'].map((id) => [id, explorer.row(id).locator('> .row')])
  const targets = [
    ...studios,
    ...dock,
    ['tour', fixture.locator('.tour-options')],
    ['scene', fixture.locator('button.scene')],
    ['apps', menu.trigger],
  ]
  const themeName = 'Atari ST'
  const editor = [
    ['caption',panel.locator('h2 .handle').first()],
    ['group',panel.locator('#display')],
    ['theme',theme],
    ['value',panel.getByRole('button',{name:'Edit value · Glass hue',exact:true})],
    ['label',panel.locator('.colors flow-slider label').first()],
    ['sample',panel.locator('.sample input')],
  ]
  const nativeLists = await page.evaluate(() =>
    CSS.supports('appearance: base-select') && CSS.supports('selector(select::picker(select))'),
  )
  const check = [
    'DOS ASCII','Windows 3.11','Windows 98','Windows Me','Windows XP','Windows 7','Windows 11',
    'CDE','Solaris OpenWindows','Sun NeWS','OSF/Motif','NeXTSTEP','SGI IRIX','OS/2 Warp',themeName,
  ]
  for (const name of check) {
    await theme.selectOption(name)
    await page.mouse.move(1,1)
    await read('Display ' + name,editor)
    if (!nativeLists) continue
    await theme.click()
    await page.mouse.move(1,1)
    await read('List ' + name,[['choice',theme.locator('option:checked')]])
    await page.keyboard.press('Escape')
    assert.equal(await theme.inputValue(),name)
  }
  await theme.selectOption(themeName)
  await page.mouse.move(1, 1)
  assert.ok(await restore.isDisabled())
  await read('Disabled', [['restore', restore]])
  await close.click()
  await page.mouse.move(1, 1)
  await read(themeName, targets)
  const show = open => fixture.evaluate((el, open) => { el.explorerOpen = open; el.requestUpdate(); return el.updateComplete }, open)
  await show(true)
  await read('Explorer', rows)
  await show(false)
  const selected = fixture.locator('.dock [data-editor][aria-pressed="true"]')
  const priorTool = await selected.getAttribute('data-editor')
  for (const [label, control] of [studios[0], dock[1], dock[3], targets.at(-3), targets.at(-1)]) {
    const tool = label === 'Pour' || label === 'Skip' ? label.toLowerCase() : null
    const editor = tool && fixture.locator('studio-window#' + tool)
    await control.hover()
    await read('Hover', [[label, control]])
    await page.mouse.down()
    try {
      await read('Pressed', [[label, control]])
      // Two screenshots can take longer than a hold. Finish the same
      // gesture on every machine, then leave the next check a clean desk.
      if (editor) await editor.waitFor({ state: 'visible' })
    } finally {
      await page.mouse.move(5, 400)
      await page.mouse.up()
    }
    if (editor) {
      assert.equal(await selected.getAttribute('data-editor'), tool)
      await editor.getByRole('button', { name: 'Close ' + label, exact: true }).click()
      await editor.waitFor({ state: 'detached' })
      await fixture.locator('.dock [data-editor="' + priorTool + '"]').click()
      assert.equal(await selected.getAttribute('data-editor'), priorTool)
    }
  }
  for (const width of [850, 390]) {
    await page.setViewportSize({ width, height: 848 })
    await page.mouse.move(1, 1)
    const visible = []
    for (const [name, element] of [...studios, ...dock, ['apps', menu.trigger]]) {
      if (await element.isVisible()) visible.push([name, element])
    }
    assert.ok(visible.length >= 7, width + ' icon launchers and tools')
    await read('Icons ' + width, visible)
  }
  await page.setViewportSize({ width: 1440, height: 884 })
  await menu.choose('interface')
  await theme.selectOption(original)
  await close.click()
  await page.setViewportSize(old)
  for (const [label, { count, ratio }] of keys) {
    const meets = label.startsWith('Icons') || label.startsWith('Disabled') ? 3 : 4.5
    assert.ok(
      count >= 10 && ratio >= meets,
      label + ' measured ' + ratio + ' across ' + count + ' glyph pixels',
    )
  }
}
