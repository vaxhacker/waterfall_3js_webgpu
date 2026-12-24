import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

/** What is painted by the end of the next picture. */
const painted = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
/** The name is all there and stands still, so it can be measured. */
async function settled(page) {
  await page.waitForFunction(() => !!titles.picture && titles.due > 0)
  await painted(page)
}

/** LEGEND without the app around it: its window, and the canvas over the
 * scene. tests/legend.test.mjs covers what is announced when, and
 * tests/on-air-browser.mjs the names in a stream. */
async function bundle() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/ui/legend-studio'
        import './src/ui/title-overlay'
        import { SceneTitles } from './src/ui/titles/scene-titles'
        const app = { ready: true, scene: 'Golden Hour', tour: undefined, moving: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }
        // A test can stop the clock to look at one moment.
        const titles = new SceneTitles({ addController() {} }, () => app, () => window.stopped ?? performance.now())
        const studio = Object.assign(document.createElement('legend-studio'), { titles, scene: app.scene })
        const overlay = Object.assign(document.createElement('title-overlay'), { titles })
        const box = document.createElement('div')
        box.id = 'box'
        box.append(studio)
        document.body.append(overlay, box)
        let frames = 0
        const next = requestAnimationFrame.bind(window)
        window.requestAnimationFrame = step => next(time => { frames++; step(time) })
        const canvas = () => overlay.shadowRoot.querySelector('canvas')
        /** Where the canvas has ink, and how much. */
        const ink = (from = canvas()) => {
          const { width, height } = from
          if (!width) return { count: 0 }
          const { data } = from.getContext('2d').getImageData(0, 0, width, height), found = { left: width, right: 0, top: height, bottom: 0, count: 0, sum: 0 }
          // Half as dense as the densest, so that a faint name has the same outline as a full one.
          let most = 40
          for (let i = 3; i < data.length; i += 4) most = Math.max(most, data[i])
          for (let i = 3; i < data.length; i += 4) if (data[i] > most / 2) {
            const x = (i >> 2) % width, y = Math.floor((i >> 2) / width)
            found.left = Math.min(found.left, x); found.right = Math.max(found.right, x)
            found.top = Math.min(found.top, y); found.bottom = Math.max(found.bottom, y)
            found.count++; found.sum += data[i]
          }
          return found
        }
        Object.assign(window, { app, titles, studio, overlay, canvas, ink, counted: () => frames })
      `,
    },
    loader: { '.webp': 'dataurl' },
    bundle: true, write: false, target: 'es2022',
  })
  return outputFiles[0].text
}

export async function checkLegend(browser) {
  const script = await bundle(), errors = [], origin = 'https://cascade.test/'
  const open = async (options = {}) => {
    const page = await browser.newPage({ viewport: { width: 1000, height: 640 }, ...options })
    page.setDefaultTimeout(8000)
    page.on('pageerror', error => errors.push(error.message))
    await page.route(origin, route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0;background:#123;--aqua:#62eed8;--tint:186 37%"><style>#box{position:relative;width:730px;z-index:2}</style><script>' + script.replaceAll('</script', '<\\/script') + '</script>',
    }))
    await page.goto(origin)
    await page.locator('title-sample canvas').nth(7).waitFor()
    return page
  }
  const page = await open(), studio = page.locator('legend-studio')
  const toggle = studio.getByRole('switch', { name: 'Show names' })

  // Off at first: no pixels and no frames.
  assert.equal(await toggle.getAttribute('aria-checked'), 'false')
  await page.waitForTimeout(400)
  const idle = await page.evaluate(() => counted())
  await page.waitForTimeout(500)
  assert.deepEqual(await page.evaluate(() => [canvas().width, canvas().height, counted()]), [0, 0, idle], 'it costs nothing without a name')

  // Every style shows the name in its own way, by the painter that viewers see.
  const pictures = () => studio.locator('title-sample').evaluateAll(all => all.map(one => one.shadowRoot.querySelector('canvas').toDataURL()))
  const before = await pictures()
  assert.equal(new Set(before).size, 8)
  await page.evaluate(() => { studio.scene = 'Red Maple' })
  await page.waitForTimeout(100)
  for (const [i, picture] of (await pictures()).entries()) assert.notEqual(picture, before[i], `sample ${i} follows the scene`)

  // A long word gets smaller, down to the size of a sample. No letter is cut at the sides.
  for (const scene of ['Seljalandsfoss', 'Hidden Sanctuary', 'Green Screen at the End of the World']) {
    await page.evaluate(name => { studio.scene = name }, scene)
    await page.waitForTimeout(100)
    const cut = await studio.locator('title-sample').evaluateAll(all => all.filter(one => {
      const from = one.shadowRoot.querySelector('canvas'), paper = from.getContext('2d')
      return [0, from.width - 2].some(x => {
        const { data } = paper.getImageData(x, 0, 2, from.height)
        return data.some((red, i) => i % 4 === 0 && red > 225 && data[i + 1] > 225 && data[i + 2] > 225)
      })
    }).map(one => one.kind))
    assert.deepEqual(cut, [], scene)
  }

  await toggle.click()
  await settled(page)
  assert.ok((await page.evaluate(() => ink())).count > 2000)
  const rest = await page.evaluate(() => counted())
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(() => counted()), rest, 'a name that stands still needs no frames')
  assert.notEqual(await page.evaluate(() => document.elementFromPoint(900, 560)?.localName), 'title-overlay', 'pointers go through it')

  // One switch for the scene on screen, and one choice for tours.
  const none = studio.getByRole('switch', { name: 'No name for this scene' })
  await none.click()
  await page.waitForFunction(() => canvas().width === 0)
  assert.deepEqual(await page.evaluate(() => titles.choices.silent), ['Golden Hour'])
  // It says how things are for the next scene, too.
  await page.evaluate(() => { app.scene = 'Red Maple'; studio.scene = 'Red Maple' })
  await page.waitForFunction(() => !studio.shadowRoot.querySelector('.scene slide-switch').checked)
  await page.evaluate(() => { app.scene = 'Golden Hour'; studio.scene = 'Golden Hour' })
  await page.waitForFunction(() => studio.shadowRoot.querySelector('.scene slide-switch').checked)
  await none.click()
  await settled(page)
  assert.equal(await studio.getByLabel('During a tour').inputValue(), 'Only its name')
  await studio.getByLabel('During a tour').selectOption('Every scene')
  await settled(page)

  // Another place and size show on the name that is up.
  const middle = await page.evaluate(() => ink())
  await studio.getByRole('button', { name: 'Evening Bulletin' }).click()
  await studio.getByLabel('Position').selectOption('Top left')
  await studio.getByLabel('Time').selectOption('Stays on')
  await settled(page)
  const corner = await page.evaluate(() => ink())
  assert.ok(corner.right < middle.right && corner.top >= 76 && corner.bottom < 320, `clear of the toolbar, in the corner: ${JSON.stringify(corner)}`)
  await studio.getByLabel('Size').selectOption('Large')
  await settled(page)
  assert.ok((await page.evaluate(() => ink())).count > corner.count * 1.3)
  await page.setViewportSize({ width: 800, height: 600 })
  await page.waitForFunction(() => canvas().width === 800)

  // The choices belong to this device.
  await page.reload()
  await page.locator('title-sample canvas').nth(7).waitFor()
  assert.deepEqual(await page.evaluate(() => titles.choices), { on: true, style: 'bulletin', place: 'Top left', size: 'Large', hold: 0, tours: 'Every scene', silent: [] })
  assert.equal(await toggle.getAttribute('aria-checked'), 'true')
  assert.equal(await studio.getByRole('button', { name: 'Evening Bulletin' }).getAttribute('aria-pressed'), 'true')
  await studio.getByRole('button', { name: 'Show now' }).click()
  await page.waitForFunction(() => ink().count > 2000)
  await toggle.click()
  await page.waitForFunction(() => canvas().width === 0)

  // The picture in the Apps menu stands still.
  await page.evaluate(() => { studio.preview = true })
  const quiet = await page.evaluate(() => counted())
  await studio.locator('title-sample').first().hover({ force: true })
  await page.waitForTimeout(300)
  assert.equal(await page.evaluate(() => counted()), quiet)
  await page.evaluate(() => { studio.preview = false })

  for (const width of [730, 480, 304]) {
    await page.locator('#box').evaluate((el, w) => { el.style.width = `${w}px` }, width)
    const wide = await studio.evaluate(el => [el, ...el.renderRoot.querySelectorAll('*')].filter(node => node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline').map(node => node.localName))
    assert.deepEqual(wide, [], `fits in ${width} px`)
    const sample = await studio.locator('title-sample').first().boundingBox()
    assert.ok(sample.width > 130 && Math.abs(sample.width / sample.height - 16 / 9) < .02, `the samples are large enough to choose from: ${JSON.stringify(sample)}`)
  }

  // With reduced motion a name fades where it stands.
  const calm = await open({ reducedMotion: 'reduce' })
  await calm.evaluate(() => titles.choose({ on: true, style: 'rotation', hold: 0 }))
  const at = async part => {
    await calm.evaluate(part => { window.stopped = titles.showing.from + titles.pace.enter * 1000 * part }, part)
    await painted(calm)
    return calm.evaluate(() => ink())
  }
  const faint = await at(.25), full = await at(1.01)
  assert.ok(faint.count > 2000 && faint.sum / faint.count < .6 * full.sum / full.count, 'half of it is there')
  for (const edge of ['left', 'right', 'top', 'bottom']) assert.ok(Math.abs(faint[edge] - full[edge]) < 3, `${edge} moves: ${JSON.stringify({ faint, full })}`)
  assert.deepEqual(errors, [])
  await calm.close()
  await page.close()
  console.log('LEGEND · window, samples, names over the scene and reduced motion passed')
}

/** Names keep clear of the bars and buttons of the real page, wherever they
 * stand. `fixture` is the app without its graphics. */
export async function checkNameRoom(fixture, page) {
  const covered = []
  const look = async (view, change) => {
    await fixture.evaluate(change)
    await fixture.evaluate(async el => {
      el.titles.choose({ on: true, style: 'bulletin', hold: 0 })
      el.requestUpdate()
      await el.updateComplete
    })
    for (const [width, height] of [[1600, 900], [1440, 900], [1280, 800], [1000, 700], [820, 560], [844, 390], [390, 844], [320, 568]]) {
      await page.setViewportSize({ width, height })
      await painted(page)
      for (const place of ['Top left', 'Top', 'Top right', 'Bottom left', 'Bottom', 'Bottom right']) {
        // Another place shows at once, with no entrance.
        await fixture.evaluate((el, place) => el.titles.choose({ place }), place)
        await painted(page)
        const found = await fixture.evaluate(el => {
          const canvas = el.shadowRoot.querySelector('title-overlay').shadowRoot.querySelector('canvas'), paper = canvas.getContext('2d')
          const solid = (x, y, width, height) => {
            const { data } = paper.getImageData(x, y, Math.max(1, width), Math.max(1, height))
            let count = 0
            for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count++
            return count
          }
          if (!canvas.width || solid(0, 0, canvas.width, canvas.height) < 400) return ['no name']
          const density = canvas.width / innerWidth, find = name => el.shadowRoot.querySelector(name)
          const parts = ['.chooser', '.tour-actions', '.utilities', '.readouts', '.stats', '.dock', '.corner', 'scene-crossfader'].map(name => [name, find(name)])
          return [...parts, ['the sign of the stream', find('on-air-badge').shadowRoot.querySelector('div')]].filter(([, part]) => {
            const box = part?.getBoundingClientRect()
            // A little air between them, too.
            return box?.width && solid((box.x - 4) * density, (box.y - 4) * density, (box.width + 8) * density, (box.height + 8) * density)
          }).map(([name]) => name)
        })
        if (found.length) covered.push(`${view}, ${width} x ${height}, ${place}: ${found}`)
      }
    }
  }
  const shows = selector => fixture.evaluate((el, selector) => !!el.shadowRoot.querySelector(selector)?.getClientRects().length, selector)
  const sign = () => fixture.evaluate(el => !!el.shadowRoot.querySelector('on-air-badge').shadowRoot.querySelector('div')?.getClientRects().length)
  await look('controls', el => { el.panel = false })
  // No device here, so the mixer is opened as if there were one.
  await look('A/B mixer', el => {
    el.lab.ready = true
    el.openMix(1)
    el.lab.ready = false
  })
  assert.ok(await shows('scene-crossfader'))
  await look('Present', el => { el.resetTrack(); return el.setTour('manual') })
  assert.ok(await shows('.presenting') && !await sign())
  // A stand-in for a stream: the page only asks for its state.
  await look('Present on the air', ({ broadcast }) => {
    broadcast.state = 'retrying'
    broadcast.dispatchEvent(new Event('change'))
  })
  assert.ok(await shows('.presenting') && await sign())
  await look('hidden controls on the air', async el => {
    await el.setTour('idle')
    el.hide()
  })
  assert.ok(!await shows('.top') && await sign())
  await fixture.evaluate(el => {
    el.hide()
    el.broadcast.state = 'idle'
    el.broadcast.dispatchEvent(new Event('change'))
  })
  assert.deepEqual(covered, [])
}
