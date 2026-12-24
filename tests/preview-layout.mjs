import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { launcher } from './app-launcher.mjs'

/** Capture the actual UI at device-pixel scale without mounting a second
 * editor or altering the scene. Measurements use the transformed CSS box. */
export async function auditPreviews(fixture, page, { samples, validate = true } = {}) {
  const { trigger, dialog, search, show } = launcher(fixture)
  const reports = []
  const original = await fixture.evaluate((el) => JSON.stringify(el.lab.settings))
  for (const [width, height, only] of samples ?? [
    [1600, 900],
    [1280, 720],
    [1024, 660],
    [820, 560],
  ]) {
    await page.setViewportSize({ width, height })
    await trigger.click()
    await search.waitFor()
    // A # with no tag after it leaves nothing out, so every app is in one list.
    await search.fill('#')
    const ids = await dialog.getByRole('option').evaluateAll((rows) => rows.map((el) => el.dataset.app))
    const preview = dialog.locator('app-showcase .frame > app-preview')
    const layout = await dialog.boundingBox()
    let frame
    for (const id of only ?? ids) {
      await (await show(id)).hover()
      await preview.evaluate(async (el, wanted) => {
        const end = performance.now() + 2500
        while (el.app !== wanted && performance.now() < end)
          await new Promise((resolve) => requestAnimationFrame(resolve))
        await el.updateComplete
        await document.fonts.ready
        for (let i = 0; i < 4; i++) await new Promise((resolve) => requestAnimationFrame(resolve))
      }, id)
      const data = await preview.evaluate((el) => {
        const fit = el.shadowRoot.querySelector('.screen')
        const outer = el.shadowRoot.querySelector('.device')
        const device = outer.querySelector('instrument-view')?.shadowRoot?.firstElementChild ?? outer.querySelector('color-console, side-chain, sound-mixer')
        const face = device?.getBoundingClientRect()
        const bounds = outer.getBoundingClientRect()
        const room = fit.getBoundingClientRect()
        const css = getComputedStyle(fit)
        const caption = el.getRootNode().querySelector('app-caption')
        const body = caption.getBoundingClientRect()
        const pair = (r) => (r ? [Math.round(r.width), Math.round(r.height)] : [0, 0])
        return {
          app: el.app,
          caption: caption.app,
          captionOverlap: room.bottom - body.top,
          overflow: [caption.scrollWidth - caption.clientWidth, caption.scrollHeight - caption.clientHeight],
          layout: [outer.offsetWidth, outer.offsetHeight],
          area: pair(room),
          ui: pair(bounds),
          face: pair(face),
          tag: device?.localName,
          stretch: device
            ? [device.scrollWidth - device.clientWidth, device.scrollHeight - device.clientHeight]
            : [],
          // As wide as the frame. A short face is centred, a tall one starts at the top.
          sides: [bounds.left - room.left, room.right - bounds.right],
          above: bounds.top - room.top,
          below: room.bottom - bounds.bottom,
          // A see-through face shows the paper of its frame.
          paper: [el, el.parentElement].map((part) => getComputedStyle(part).backgroundColor).find((color) => color !== 'rgba(0, 0, 0, 0)'),
          frame: css.boxShadow !== 'none' || css.backgroundColor !== 'rgba(0, 0, 0, 0)',
          inert: fit.inert,
        }
      })
      const newBox = await dialog.boundingBox()
      const drift = Math.max(...Object.keys(newBox).map((k) => Math.abs(newBox[k] - layout[k])))
      reports.push({ width, height, drift, ...data })
      if (
        [
          'skip', 'pour', 'loupe',
          'agate',
          'designer',
          'skybox',
          'darkroom','color',
          'interface',
          'grains',
          'orrery',
          'sensor',
          'input',
          'mixer',
          'spectra',
          'resort',
        ].includes(id)
      )
        await page.screenshot({ path: `.cache/preview-${width}-${id}.png` })
      if (validate) {
        assert.equal(data.app, id)
        assert.equal(data.caption, id)
        assert.ok(data.captionOverlap <= 0 && data.overflow.every(n => n <= 1), JSON.stringify(data))
        assert.ok(data.sides.every((n) => Math.abs(n) < 1) && data.ui.every((n) => n > 40), JSON.stringify(data))
        assert.ok(data.below >= 0 ? Math.abs(data.above - data.below) < 1.5 : Math.abs(data.above) < 1, JSON.stringify(data))
        // Its own color fills what a short face leaves free.
        assert.ok(data.below < 1 || data.paper, JSON.stringify(data))
        frame ??= data.area
        assert.deepEqual(data.area, frame, id)
        assert.ok(data.inert && !data.frame && drift <= 1, JSON.stringify(data))
      }
    }
    console.log(width, height, reports.length, 'previews')
    await search.press('Escape')
    await search.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  await writeFile('.cache/preview-report.json', JSON.stringify(reports, null, 2))
  assert.equal(await fixture.evaluate((el) => JSON.stringify(el.lab.settings)), original)
  return reports
}
