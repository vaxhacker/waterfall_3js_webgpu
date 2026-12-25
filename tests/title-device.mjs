import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

/** What is painted by the end of the next picture. */
const painted = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
/** The title is all there and stands still, so it can be measured. */
async function settled(page) {
  await page.waitForFunction(() => !!titles.picture && titles.due > 0)
  await painted(page)
}

/** The title of a tour without the app around it: its fields in the Tour
 * Editor, and the canvas over the scene. tests/tour-titles.test.mjs covers what
 * shows when, tests/tour-editing.mjs the undo steps, and
 * tests/on-air-browser.mjs the titles in a stream. */
async function bundle() {
  const { outputFiles } = await build({
    plugins: [litStyles],
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import './src/interface/tours/tour-intro'
        import './src/interface/tours/titles/title-overlay'
        import { TourTitles } from './src/interface/tours/titles/tour-titles'
        import { titleStyles } from './src/interface/tours/titles/styles'
        const app = { ready: true, start: undefined, intro: undefined, moving: false, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }
        // A test can stop the clock to look at one moment.
        const titles = new TourTitles({ addController() {} }, () => app, () => window.stopped ?? performance.now())
        const fields = Object.assign(document.createElement('tour-intro'), { tour: { name: 'Night bus', loop: true, cues: [] } })
        const seen = []
        fields.addEventListener('intro-change', ({ detail }) => { seen.push(detail); fields.tour = { ...fields.tour, intro: detail ?? undefined } })
        fields.addEventListener('show-intro', ({ detail }) => titles.show(detail))
        const overlay = Object.assign(document.createElement('title-overlay'), { titles })
        const box = document.createElement('div')
        box.id = 'box'
        box.append(fields)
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
          // Half as dense as the densest, so that a faint title has the same outline as a full one.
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
        Object.assign(window, { app, titles, titleStyles, fields, seen, overlay, canvas, ink, counted: () => frames })
      `,
    },
    loader: { '.webp': 'dataurl' },
    bundle: true, write: false, target: 'es2022',
  })
  return outputFiles[0].text
}

export async function checkTitles(browser) {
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
    await page.locator('tour-intro input').waitFor()
    return page
  }
  const page = await open(), fields = page.locator('tour-intro'), text = fields.getByLabel('Intro text')
  const show = fields.getByRole('button', { name: 'Show now' }), last = () => page.evaluate(() => seen.at(-1))

  // Without a text there is one empty field, no pixels and no frames.
  assert.equal(await text.inputValue(), '')
  assert.equal(await show.count(), 0)
  assert.equal(await fields.locator('details').count(), 0)
  await page.waitForTimeout(300)
  const idle = await page.evaluate(() => counted())
  await page.waitForTimeout(500)
  assert.deepEqual(await page.evaluate(() => [canvas().width, canvas().height, counted()]), [0, 0, idle], 'it costs nothing without a title')

  // The looks stay folded, and are not drawn, until someone opens them.
  await text.pressSequentially('Red Maple')
  assert.deepEqual(await last(), { text: 'Red Maple', style: 'kingdom', size: 'Medium', hold: 8 })
  assert.equal(await fields.locator('title-sample').count(), 0)
  await fields.getByText('Lost Kingdom').click()
  await fields.locator('title-sample canvas').nth(7).waitFor()
  await page.waitForTimeout(100)

  // Every style shows the text in its own way, by the painter that viewers see.
  const pictures = () => fields.locator('title-sample').evaluateAll(all => all.map(one => one.shadowRoot.querySelector('canvas').toDataURL()))
  const before = await pictures()
  assert.equal(new Set(before).size, 8)
  await text.pressSequentially(' Pass')
  await page.waitForTimeout(100)
  for (const [i, picture] of (await pictures()).entries()) assert.notEqual(picture, before[i], `sample ${i} follows the text`)

  // A long word gets smaller, down to the size of a sample. No letter is cut at the sides.
  for (const words of ['Seljalandsfoss', 'Hidden Sanctuary', 'Green Screen at the End of the World']) {
    await text.fill(words)
    await page.waitForTimeout(100)
    const cut = await fields.locator('title-sample').evaluateAll(all => all.filter(one => {
      const from = one.shadowRoot.querySelector('canvas'), paper = from.getContext('2d')
      return [0, from.width - 2].some(x => {
        const { data } = paper.getImageData(x, 0, 2, from.height)
        return data.some((red, i) => i % 4 === 0 && red > 225 && data[i + 1] > 225 && data[i + 2] > 225)
      })
    }).map(one => one.kind))
    assert.deepEqual(cut, [], words)
  }

  // Show now plays it as it is set, where it is set.
  await show.click()
  await settled(page)
  const middle = await page.evaluate(() => ink())
  assert.ok(middle.count > 2000)
  const rest = await page.evaluate(() => counted())
  await page.waitForTimeout(500)
  assert.equal(await page.evaluate(() => counted()), rest, 'a title that stands still needs no frames')
  assert.notEqual(await page.evaluate(() => document.elementFromPoint(900, 600)?.localName), 'title-overlay', 'pointers go through it')
  await fields.getByRole('button', { name: 'Evening Bulletin' }).click()
  assert.equal(await fields.getByRole('button', { name: 'Evening Bulletin' }).getAttribute('aria-pressed'), 'true')
  await fields.getByLabel('Position').selectOption('Top left')
  await fields.getByLabel('Time').selectOption('4 seconds')
  await text.fill('Red Maple')
  await show.click()
  await settled(page)
  const corner = await page.evaluate(() => ink())
  assert.ok(corner.right < 700 && corner.top >= 76 && corner.bottom < 320, `clear of the toolbar, in the corner: ${JSON.stringify(corner)}`)
  await fields.getByLabel('Size').selectOption('Large')
  await show.click()
  await settled(page)
  assert.ok((await page.evaluate(() => ink())).count > corner.count * 1.3)
  await page.setViewportSize({ width: 800, height: 600 })
  await page.waitForFunction(() => canvas().width === 800)
  assert.deepEqual(await last(), { text: 'Red Maple', style: 'bulletin', place: 'Top left', size: 'Large', hold: 4 })
  await fields.getByLabel('Position').selectOption({ index: 0 })
  assert.equal(await page.evaluate(() => seen.at(-1).place), undefined, 'back where the style belongs')
  await page.waitForFunction(() => canvas().width === 0)

  // Cleared, it is gone. Written again, it looks as it did.
  await text.fill('')
  assert.equal(await last(), null)
  assert.equal(await show.count(), 0)
  await text.fill('  ')
  assert.equal(await last(), null, 'a space is no text')
  await text.fill('First Snow')
  assert.deepEqual(await last(), { text: 'First Snow', style: 'bulletin', place: undefined, size: 'Large', hold: 4 })

  assert.ok(await fields.locator('title-sample').first().isVisible(), 'and its looks are still unfolded')
  for (const [width, columns] of [[1190, 8], [730, 4], [480, 2], [304, 2]]) {
    await page.locator('#box').evaluate((el, w) => { el.style.width = `${w}px` }, width)
    await painted(page)
    const wide = await fields.evaluate(el => [el, ...el.renderRoot.querySelectorAll('*')].filter(node => node.scrollWidth > node.clientWidth + 1 && getComputedStyle(node).display !== 'inline').map(node => `${node.localName}.${node.className} ${node.scrollWidth} > ${node.clientWidth}`))
    assert.deepEqual(wide, [], `fits in ${width} px`)
    const boxes = await fields.locator('title-sample').evaluateAll(all => all.map(one => { const { x, width, height } = one.getBoundingClientRect(); return { x, width, height } }))
    assert.equal(new Set(boxes.map(({ x }) => Math.round(x))).size, columns, `${width} px`)
    assert.ok(boxes[0].width > 120 && Math.abs(boxes[0].width / boxes[0].height - 16 / 9) < .02, `large enough to choose from: ${JSON.stringify(boxes[0])}`)
  }

  // With reduced motion a title fades where it stands.
  const calm = await open({ reducedMotion: 'reduce' })
  await calm.evaluate(() => { window.stopped = 1000; titles.show({ text: 'Golden Hour', style: 'rotation', size: 'Medium', hold: 15 }) })
  const at = async part => {
    await calm.evaluate(part => { window.stopped = 1000 + titleStyles.rotation.enter * 1000 * part }, part)
    await painted(calm)
    return calm.evaluate(() => ink())
  }
  const faint = await at(.25), full = await at(1.01)
  assert.ok(faint.count > 2000 && faint.sum / faint.count < .6 * full.sum / full.count, 'half of it is there')
  for (const edge of ['left', 'right', 'top', 'bottom']) assert.ok(Math.abs(faint[edge] - full[edge]) < 3, `${edge} moves: ${JSON.stringify({ faint, full })}`)
  assert.deepEqual(errors, [])
  await calm.close()
  await page.close()
  console.log('Tour titles · fields, samples, titles over the scene and reduced motion passed')
}

/** Titles keep clear of the bars and buttons of the real page, wherever they
 * stand. `fixture` is the app without its graphics. */
export async function checkTitleRoom(fixture, page) {
  const covered = []
  const look = async (view, change) => {
    await fixture.evaluate(change)
    await fixture.evaluate(async el => {
      el.requestUpdate()
      await el.updateComplete
    })
    for (const [width, height] of [[1600, 900], [1440, 900], [1280, 800], [1000, 700], [820, 560], [844, 390], [390, 844], [320, 568]]) {
      await page.setViewportSize({ width, height })
      await painted(page)
      for (const place of ['Top left', 'Top', 'Center', 'Bottom left', 'Bottom', 'Bottom right']) {
        // All there at once, with no entrance.
        await fixture.evaluate((el, place) => el.titles.show({ text: 'Golden Hour', style: 'bulletin', place, size: 'Medium', hold: 15 }, -5000), place)
        await painted(page)
        const found = await fixture.evaluate(el => {
          const canvas = el.shadowRoot.querySelector('title-overlay').shadowRoot.querySelector('canvas'), paper = canvas.getContext('2d')
          const solid = (x, y, width, height) => {
            const { data } = paper.getImageData(x, y, Math.max(1, width), Math.max(1, height))
            let count = 0
            for (let i = 3; i < data.length; i += 4) if (data[i] > 128) count++
            return count
          }
          if (!canvas.width || solid(0, 0, canvas.width, canvas.height) < 400) return ['no title']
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
  await look('controls', el => { el.windows.set('explorer', false) })
  // No device here, so the mixer is opened as if there were one.
  await look('A/B mixer', el => {
    el.lab.ready = true
    el.mix.open(1)
    el.lab.ready = false
  })
  assert.ok(await shows('scene-crossfader'))
  await look('Present', el => { el.tours.reset(); return el.setTour('manual') })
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

/** Show now in the app itself, on a desk and on a phone. The windows stand
 * aside for the title and come back. Without a GPU the scene stays black. */
export async function checkShowNow(browser, script) {
  for (const phone of [false, true]) {
    const page = await browser.newPage({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, hasTouch: phone, isMobile: phone })
    page.setDefaultTimeout(8000)
    const errors = [], url = 'https://cascade.test/', where = phone ? 'phone' : 'desk'
    page.on('pageerror', error => errors.push(error.stack || error.message))
    await page.route(url, route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><toolbar-fixture></toolbar-fixture>',
    }))
    await page.goto(url)
    await page.addScriptTag({ content: script })
    const app = page.locator('toolbar-fixture'), editor = app.locator('tour-editor'), show = editor.getByRole('button', { name: 'Show now' })
    await app.evaluate(async (el, phone) => {
      el.full = true
      el.math = !phone
      for (const id of ['explorer', 'macros']) el.windows.set(id, !phone)
      await el.setTour('tour')
      const sheet = document.createElement('style')
      sheet.textContent = '.loading{display:none}'
      el.shadowRoot.append(sheet)
      el.canvas = el.shadowRoot.querySelector('canvas')
      // The test can move the clock of the titles on.
      el.skew = 0
      el.titles.clock = () => performance.now() + el.skew
      el.touched = []
      el.canvas.addEventListener('pointerdown', () => el.touched.push('scene'))
      el.openApp({ detail: 'timeline' })
    }, phone)
    // No tour of the app has a title until someone writes one.
    await editor.getByLabel('Intro text').fill('Night bus')
    await editor.getByLabel('Intro text').blur()
    await show.waitFor()
    await editor.evaluate(el => {
      el.addEventListener('click', () => el.getRootNode().host.touched.push('editor'))
      // A step to undo and one to redo, so that a change to either would show.
      el.follow({ loop: false })
      el.follow({ loop: false, after: {} })
      el.history(true)
    })
    const press = target => phone ? target.tap() : target.click()
    const pressAt = (x, y) => phone ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)
    /** What lies over the scene, and what the editor holds. */
    const read = () => app.evaluate(el => {
      const windows = [...el.shadowRoot.querySelectorAll('studio-window, live-math')]
      const { draft, past, future } = el.shadowRoot.querySelector('tour-editor') ?? {}
      let at = document.activeElement
      while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement
      return {
        shown: windows.filter(one => one.checkVisibility()).map(({ id, localName }) => id || localName),
        steps: [past?.length, future?.length], draft: JSON.stringify(draft), title: el.titles.picture?.intro.text,
        focus: at?.textContent.trim(), touched: el.touched.splice(0), scrolled: el.shadowRoot.querySelector('#timeline')?.shadowRoot.querySelector('#content').scrollTop,
      }
    })
    // The size at which a phone does not zoom in, and controls for a finger.
    if (phone) {
      const [summary] = await editor.locator('tour-intro').evaluate(el => [el.renderRoot.querySelector('summary').ariaLabel])
      assert.equal(summary, 'Title style: Lost Kingdom')
      await editor.locator('tour-intro summary').tap()
      const sizes = await editor.locator('tour-intro').evaluate(el => ({
        low: [...el.renderRoot.querySelectorAll('input, select, button, summary')].filter(one => one.getBoundingClientRect().height < 40).map(one => one.localName),
        letters: getComputedStyle(el.renderRoot.querySelector('input')).fontSize,
      }))
      assert.deepEqual(sizes, { low: [], letters: '16px' })
      await app.evaluate(el => { el.shadowRoot.querySelector('#timeline').shadowRoot.querySelector('#content').scrollTop = 60 })
    }
    await app.evaluate(el => { el.touched.length = 0 })
    const before = await read()
    assert.ok(before.shown.includes('timeline') && (phone || before.shown.length === 4), `${where}: ${before.shown}`)
    assert.ok(!phone || before.scrolled > 0, 'the phone is scrolled')
    const spot = await show.boundingBox(), centre = [spot.x + spot.width / 2, spot.y + spot.height / 2]
    const play = async () => {
      await press(show)
      await page.waitForFunction(() => { const el = document.querySelector('toolbar-fixture'); return el.titles.picture && el.titlePreview.on })
      await painted(page)
      await app.evaluate(el => { el.touched.length = 0 })
    }
    const back = async what => {
      await page.waitForFunction(() => !document.querySelector('toolbar-fixture').titlePreview.on)
      // A click that comes late would land by now.
      await page.waitForTimeout(phone ? 400 : 60)
      const { title, ...now } = await read(), { title: none, ...old } = before
      assert.deepEqual(now, { ...old, focus: 'Show now' }, `${where}, ${what}`)
    }

    // All of the title is over the bare scene.
    await play()
    const lies = await app.evaluate(el => {
      el.skew += 3000
      return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => {
        const canvas = el.shadowRoot.querySelector('title-overlay').shadowRoot.querySelector('canvas'), { width, height } = canvas
        const { data } = canvas.getContext('2d').getImageData(0, 0, width, height), over = new Set(), scale = width / innerWidth
        for (let y = 0; y < height; y += 6) for (let x = 0; x < width; x += 6) {
          const at = 4 * (y * width + x)
          // Letters, and not the bars of the film or the shade behind them.
          if (data[at + 3] > 200 && data[at] > 200) over.add(el.shadowRoot.elementFromPoint(x / scale, y / scale) === el.canvas ? 'scene' : el.shadowRoot.elementFromPoint(x / scale, y / scale)?.localName)
        }
        done([...over])
      })))
    })
    assert.deepEqual(lies, ['scene'], where)
    assert.deepEqual((await read()).shown, [], `${where}: nothing covers it`)

    // It ends by itself.
    await app.evaluate(el => { el.skew += 60000 })
    await page.waitForTimeout(200)
    await app.evaluate(el => el.titles.dispatchEvent(new Event('change')))
    await back('at the end')

    // A press on the scene brings the windows back, and that is all it does. The button lies right there again.
    await play()
    await pressAt(...centre)
    await back('a press on the scene')
    // The next press is a normal one, also after a press that was dragged away and had no click.
    await play()
    if (!phone) {
      await page.mouse.move(...centre)
      await page.mouse.down()
      await page.mouse.move(centre[0] + 90, centre[1] + 40, { steps: 4 })
      await page.mouse.up()
      await back('a drag over the scene')
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => document.querySelector('toolbar-fixture').titlePreview.on)
      assert.deepEqual((await read()).touched, ['editor'], 'only the button itself')
    }
    await page.keyboard.press('Escape')
    await back('Escape')

    // Another title, and none.
    await play()
    await app.evaluate(el => el.titles.show({ text: 'Another', style: 'tape', size: 'Medium', hold: 4 }))
    await back('another title')
    await play()
    await app.evaluate(el => el.titles.set(undefined))
    await back('no title')

    // The toolbar works as ever.
    await play()
    await press(app.getByRole('button', { name: 'Apps', exact: true }).first())
    await app.getByRole('dialog', { name: 'Apps' }).waitFor()
    assert.ok(!await app.evaluate(el => el.titlePreview.on))
    await page.keyboard.press('Escape')

    // Closed in the meantime, the editor stays closed and the others return.
    await play()
    await app.evaluate(el => { el.windows.set('timeline', false); el.requestUpdate() })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(60)
    assert.deepEqual((await read()).shown, before.shown.filter(id => id !== 'timeline'), where)
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('Show now · the windows stand aside and come back, on a desk and on a phone, passed')
}
