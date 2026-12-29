import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { launcher } from './app-launcher.mjs'

/** A sticky strip can cover knobs even when the whole face fits the preview. */
async function checkControls(preview, id) {
  const panel = id === 'panford' ? 'pan-ford-studio' : 'whitewater-studio'
  const placement = await preview.locator(panel).evaluate((el) => {
    const pan = el.localName === 'pan-ford-studio'
    const controls = el.shadowRoot.querySelector(pan ? '.groups' : '.face').getBoundingClientRect()
    const bar = el.shadowRoot.querySelector(pan ? '.line' : '.strip')
    const strip = bar.getBoundingClientRect()
    const routes = bar.querySelector('parameter-routes')
    const buttons = [...routes.shadowRoot.querySelectorAll('[data-bit]'), routes.querySelector('.pin')]
    const face = el.getBoundingClientRect()
    return {
      buttons: buttons.filter(button => {
        const rect = button.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 && rect.top >= strip.top - 1 && rect.bottom <= strip.bottom + 1 &&
          rect.left >= strip.left - 1 && rect.right <= strip.right + 1
      }).length,
      gap: strip.top - controls.bottom,
      bottom: face.bottom - strip.bottom,
      width: face.width - controls.width,
      rows: pan ? new Set([...el.shadowRoot.querySelectorAll('.groups section')].map(s => s.getBoundingClientRect().top)).size : 0,
    }
  })
  assert.equal(placement.buttons, 6, `${id} keeps A–D, SC and pin inside the strip`)
  assert.ok(placement.gap >= -1 && placement.bottom >= -1, `${id} routing strip: ${JSON.stringify(placement)}`)
  if (id === 'panford') assert.equal(placement.rows, 2, 'PAN•FORD shows both rows of the desktop console')
  else assert.ok(Math.abs(placement.width) < 1, 'WHITEWATER fills the clickable face')
}

const pictures = {
  ripplez: ['ripplez-studio', 1, 21],
  river: ['upstream-river', 1, 9],
  oldgrowth: ['old-growth-studio', 5, 15],
}

// Checking only the outline misses a face that put the bottom panel on
// top, or folded its controls into an inaccessible tab inside the picture.
const desktopPanels = {
  oldgrowth: ['old-growth-studio', '.picture', 'tree-scale', '.groups'],
  openwide: ['open-wide-studio', '.mouth', '.patient', '.sight'],
  stacks: ['stacks-studio', 'stacks-picture', 'falls-names', 'kind-list'],
}

async function checkDesktopLayout(preview, id) {
  if (id === 'encascada') {
    assert.ok(await preview.locator('catalog-page outline-list').isVisible(), 'Encascada keeps Browse beside the index')
    const counts = await preview.locator('article-index').evaluate(el => [el.chapters.length,
      el.getBoundingClientRect().height, el.parentElement.getBoundingClientRect().height])
    assert.equal(counts[0], 2)
    assert.ok(counts[1] >= counts[2], 'the sample fills the visible index')
  }
  if (id === 'dryft') {
    const channels = await preview.locator('dryft-studio .rack .channel').evaluateAll(items =>
      items.map(el => el.getBoundingClientRect().top))
    assert.equal(channels.length, 8)
    assert.equal(new Set(channels).size, 1, 'DRYFT keeps its eight channels together')
  }
  if (id === 'pelt') {
    const dial = await preview.locator('pelt-studio arc-slider').boundingBox()
    const buttons = await preview.locator('stone-picker button').evaluateAll(items =>
      items.map(el => el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2))
    assert.equal(buttons.length, 14)
    assert.ok(buttons.every(y => y >= dial.y && y <= dial.y + dial.height), 'MOSS stones flank the dial')
  }
  if (!Object.hasOwn(desktopPanels, id)) return
  const [panel, ...parts] = desktopPanels[id]
  const boxes = await preview.locator(panel).evaluate((el, selectors) =>
    selectors.map(selector => el.shadowRoot.querySelector(selector).getBoundingClientRect().toJSON()), parts)
  assert.ok(boxes.every((box, i) => box.width > 0 && (!i || box.left >= boxes[i - 1].right - 1)) &&
    Math.max(...boxes.map(b => b.top)) < Math.min(...boxes.map(b => b.bottom)), `${id} panels sit side by side`)
}

/** Inspect the first visible frame, before the usual font and layout wait. */
async function checkPictures(preview, id) {
  const [panel, count, controls] = pictures[id]
  const first = await preview.locator(panel).evaluate(async studio => {
    await studio.updateComplete
    const root = studio.shadowRoot
    const scale = root.querySelector('tree-scale')
    if (scale) await scale.updateComplete
    let host = studio
    while (host && host.localName !== 'app-preview') host = host.getRootNode().host
    const device = host.shadowRoot.querySelector('.device')
    for (let i = 0; i < 120; i++) {
      await new Promise(resolve => requestAnimationFrame(resolve))
      if (getComputedStyle(device).visibility !== 'visible') continue
      const roots = scale ? [root, scale.shadowRoot] : [root]
      const images = roots.flatMap(r => [...r.querySelectorAll('img')])
      return {
        images: images.length,
        ready: images.every(img => img.src.startsWith('data:image/webp;base64,') && img.complete && img.naturalWidth > 0),
        live: roots.some(r => !!r.querySelector('pool-basin,river-block,redwood-glass,foot-drawing,far-trees')),
        // OLD GROWTH's Arrangement is a numeric seed entry.
        controls: root.querySelectorAll('flow-slider, .number-entry').length,
      }
    }
  })
  assert.deepEqual(first, { images: count, ready: true, live: false, controls }, id)
}

/** Capture the actual UI at device-pixel scale without mounting a second
 * editor or altering the scene. Measurements use the transformed CSS box. */
export async function auditPreviews(fixture, page, { samples, validate = true } = {}) {
  const { trigger, dialog, search } = launcher(fixture)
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
    const ids = await dialog.getByRole('option').evaluateAll((rows) => rows.map((el) => el.dataset.app))
    const preview = dialog.locator('app-preview')
    const layout = await dialog.boundingBox()
    for (const id of only ?? ids) {
      await dialog.locator(`[data-app="${id}"]`).hover()
      if (validate && pictures[id]) await checkPictures(preview, id)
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
        const hit = el.shadowRoot.querySelector('.hit').getBoundingClientRect()
        const room = fit.getBoundingClientRect()
        const css = getComputedStyle(fit)
        const caption = el.closest('.preview').querySelector('app-caption')
        const body = caption.getBoundingClientRect()
        const pair = (r) => (r ? [Math.round(r.width), Math.round(r.height)] : [0, 0])
        return {
          app: el.app,
          caption: caption.app,
          captionOverlap: body.bottom - room.top,
          overflow: [caption.scrollWidth - caption.clientWidth, caption.scrollHeight - caption.clientHeight],
          layout: [outer.offsetWidth, outer.offsetHeight],
          area: pair(room),
          ui: pair(bounds),
          hitError: Math.max(...['left', 'top', 'right', 'bottom'].map(k => Math.abs(hit[k] - bounds[k]))),
          face: pair(face),
          tag: device?.localName,
          stretch: device
            ? [device.scrollWidth - device.clientWidth, device.scrollHeight - device.clientHeight]
            : [],
          // Centred across, and right under the caption.
          placed: [bounds.x + bounds.width / 2 - room.x - room.width / 2, bounds.y - room.y],
          edge: Math.min(
            bounds.left - room.left,
            room.right - bounds.right,
            bounds.top - room.top,
            room.bottom - bounds.bottom,
          ),
          coverage: Math.max(bounds.width / room.width, bounds.height / room.height),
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
          'panford', 'whitewater', 'spheres', 'ripplez',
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
        await checkDesktopLayout(preview, id)
        if (id === 'panford' || id === 'whitewater') await checkControls(preview, id)
        if (id === 'ripplez') {
          assert.deepEqual(data.layout, [640, 800])
          const water = await preview.locator('img.puddle').boundingBox()
          const panel = await preview.locator('ripplez-studio .panel').boundingBox()
          assert.ok(panel.y - water.y > water.height * .85, 'the control panel clears both rings')
        }
        if (id === 'spheres') assert.equal(data.layout[0], 640, 'Spheres uses its desktop sleeve width')
        assert.ok(data.captionOverlap <= 0 && data.overflow.every(n => n <= 1), JSON.stringify(data))
        assert.ok(
          data.edge >= -1 &&
            data.hitError < 1 &&
            data.coverage >= 0.985 &&
            data.placed.every((k) => Math.abs(k) < 1) &&
            data.ui.every((n) => n > 40),
          JSON.stringify(data),
        )
        assert.ok(data.inert && !data.frame && drift <= 1, JSON.stringify(data))
      }
    }
    console.log(width, height, reports.length, 'previews')
    await search.press('Escape')
  }
  await writeFile('.cache/preview-report.json', JSON.stringify(reports, null, 2))
  assert.equal(await fixture.evaluate((el) => JSON.stringify(el.lab.settings)), original)
  return reports
}
