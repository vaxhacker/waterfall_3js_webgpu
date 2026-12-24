import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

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
        const titles = new SceneTitles({ addController() {} }, () => app)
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
  await page.waitForFunction(() => ink().count > 2000)
  await page.waitForFunction(() => !!titles.due)
  await page.waitForTimeout(100)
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
  await page.waitForFunction(() => ink().count > 2000)
  assert.equal(await studio.getByLabel('During a tour').inputValue(), 'Only its name')
  await studio.getByLabel('During a tour').selectOption('Every scene')
  await page.waitForTimeout(100)

  // Another place and size show on the name that is up.
  const middle = await page.evaluate(() => ink())
  await studio.getByRole('button', { name: 'Evening Bulletin' }).click()
  await studio.getByLabel('Position').selectOption('Top left')
  await studio.getByLabel('Time').selectOption('Stays on')
  await page.waitForTimeout(200)
  const corner = await page.evaluate(() => ink())
  assert.ok(corner.right < middle.right && corner.top >= 76 && corner.bottom < 320, `clear of the toolbar, in the corner: ${JSON.stringify(corner)}`)
  await studio.getByLabel('Size').selectOption('Large')
  await page.waitForTimeout(200)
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
  const faint = await (await calm.waitForFunction(() => {
    const now = ink()
    return now.count > 2000 && now.sum / now.count < 200 && now
  })).jsonValue()
  await calm.waitForFunction(() => titles.due === Infinity)
  await calm.waitForTimeout(100)
  const full = await calm.evaluate(() => ink())
  for (const edge of ['left', 'right', 'top', 'bottom']) assert.ok(Math.abs(faint[edge] - full[edge]) < 6, `${edge} moves: ${JSON.stringify({ faint, full })}`)
  assert.deepEqual(errors, [])
  await calm.close()
  await page.close()
  console.log('LEGEND · window, samples, names over the scene and reduced motion passed')
}
