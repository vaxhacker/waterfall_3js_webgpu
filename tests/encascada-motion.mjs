import assert from 'node:assert/strict'

/** Every working diagram and the article that holds it. */
const models = {
  'retreat-model': 'retreat', 'falling-model': 'falling', 'channel-model': 'discharge', 'pool-model': 'plunge-pool',
  'bow-model': 'spray-bow', 'columns-model': 'basalt-columns', 'power-model': 'hydropower', 'year-model': 'seasons',
  'reflection-model': 'reflected-light', 'haze-model': 'sun-shafts', 'miniature-model': 'model-scale',
}
/** The inside of one drop has no water to move. */
const still = ['Inside one drop', 'One: the main bow', 'Two: the outer bow']

/** Work all eleven diagrams with motion on, each in a page of its own. */
export async function checkDiagramsInMotion(browser, code) {
  await Promise.all(Object.entries(models).map(async ([tag, id]) => {
    const page = await browser.newPage({ viewport: { width: 1180, height: 1000 }, reducedMotion: 'no-preference' })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.setDefaultTimeout(60000)
    try {
      await page.route('https://diagrams.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0">' }))
      await page.goto('https://diagrams.test/')
      await page.addScriptTag({ content: code })
      await page.evaluate(async (article) => {
        const book = document.createElement('encascada-book')
        book.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh'
        document.body.append(book)
        await book.updateComplete
        book.go({ screen: 'article', id: article })
      }, id)
      const model = page.locator(tag)
      await model.waitFor()
      await work(page, model, tag)
      assert.deepEqual(errors, [], tag)
    } finally {
      await page.close()
    }
  }))
}

async function work(page, model, tag) {
  const picture = () => model.locator('figure-canvas canvas').evaluate((canvas) => {
    if (!canvas.width) return 0
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
    let sum = 0
    for (let i = 0; i < data.length; i += 4) sum = (sum * 31 + data[i] + data[i + 1] * 7) % 2147483647
    return sum
  })
  // The host has no light DOM text. Read the visible numbers inside its
  // shadow root, including changes that leave the caption alone.
  const words = async () => (await model.locator('value-list dd, .formula, plate-frame [slot="caption"]').allInnerTexts()).join('\n')
  const changes = async (read, before, what) => {
    for (let i = 0; i < 200; i++) {
      if (await read() !== before) return
      await page.waitForTimeout(50)
    }
    assert.fail(`${tag}: ${what}`)
  }
  /** Wait until nothing moves for a while. */
  const rest = async (read) => {
    for (let i = 0; i < 100; i++) {
      const before = await read()
      await page.waitForTimeout(150)
      if (await read() === before) return
    }
    assert.fail(`${tag}: the picture never comes to rest`)
  }
  const views = model.getByRole('radio')
  const count = async () => Math.max(1, await views.count())
  for (let i = 0; i < await count(); i++) {
    let name = 'the picture'
    if (await views.count()) {
      const view = views.nth(i)
      name = await view.evaluate((el) => el.labels[0].textContent.trim())
      await view.check()
      assert.ok(await view.isChecked(), `${tag}: ${name} stays chosen`)
    }
    if (!still.includes(name)) await changes(picture, await picture(), `${name} stands still`)
    await controls(page, model, tag, `${tag}, ${name}`, { picture, words, changes, rest })
  }

  // Play carries the slider and the words along with the picture.
  const strip = model.locator('play-strip')
  if (await strip.count()) {
    const slider = strip.getByRole('slider')
    await slider.press('Home')
    const start = Number(await slider.inputValue())
    await strip.getByRole('button', { name: 'Play' }).click()
    await changes(async () => Number(await slider.inputValue()) > start, false, 'Play does not move the slider')
    await strip.getByRole('button', { name: 'Pause' }).click()
    const at = await slider.inputValue()
    await page.waitForTimeout(300)
    assert.equal(await slider.inputValue(), at, `${tag}: Pause holds the moment`)
  }
  const table = model.getByRole('button', { name: 'Table' })
  if (await table.count()) {
    await table.click()
    await model.getByRole('table').waitFor()
  }
}

/** The sliders, grips, presets and labels on show right now. */
async function controls(page, model, tag, where, { picture, words, changes, rest }) {
  for (const slider of await model.locator('.controls track-bar').getByRole('slider').all()) {
    const name = await slider.evaluate((el) => el.labels[0].textContent)
    const marks = await slider.evaluate((el) => [...el.parentElement.querySelectorAll('.ticks span')].map((mark) => {
      const { left, right } = mark.getBoundingClientRect()
      return { left, right }
    }))
    const color = tag === 'bow-model' && name === 'Color'
    assert.ok(color || marks.length > 1, `${where}: ${name} has numbers on its marks`)
    assert.ok(marks.every((mark, i) => !i || mark.left > marks[i - 1].right), `${where}: the marks of ${name} run together`)
    const was = await slider.inputValue()
    // Moving water changes the picture by itself. Hold it still first.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await rest(picture)
    // From one end to the other the drawing has to change, and so do the
    // figures. The height of the spray is the one slider with no figure.
    await slider.press('Home')
    const [low, figures] = [await picture(), await words()]
    if (tag === 'haze-model' && name === 'Forward bias') {
      const readings = model.locator('value-list dd')
      assert.equal(await readings.nth(1).innerText(), '1.00×', 'Zero bias scatters equally in all directions')
      const transmission = await readings.first().innerText()
      await slider.press('End')
      assert.equal(await readings.first().innerText(), transmission, 'Forward bias preserves transmission')
      assert.ok(parseFloat(await readings.nth(1).innerText()) > 1, 'Bias favors the view toward the sun')
    } else await slider.press('End')
    assert.notEqual(await slider.inputValue(), was === await slider.getAttribute('max') ? '' : was, `${where}: ${name} moves`)
    // Two sliders are for the figures alone. Efficiency is a loss inside the
    // machine, and blocks fall whatever the strength of the beam.
    const blocks = tag === 'retreat-model' && await model.evaluate((el) => el.account === 'blocks')
    if (name !== 'Efficiency' && !(blocks && name === 'Strength in tension')) await changes(picture, low, `${name} leaves the picture as it was`)
    if (name !== 'Height of the spray') await changes(words, figures, `${name} leaves the figures as they were`)
    await slider.fill(was)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
  for (const grip of await model.locator('drag-handle').all()) {
    const slider = grip.getByRole('slider')
    const before = await slider.getAttribute('aria-valuetext')
    let moved = false
    for (const [x, y] of [[50, 0], [-50, 0], [0, 50], [0, -50]]) {
      const box = await grip.locator('.grip').boundingBox()
      const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2]
      await page.mouse.move(cx, cy)
      await page.mouse.down()
      await page.mouse.move(cx + x, cy + y, { steps: 4 })
      await page.mouse.up()
      moved ||= await slider.getAttribute('aria-valuetext') !== before
    }
    assert.ok(moved, `${where}: the grip can be dragged`)
  }
  for (const key of await model.locator('.controls .keys').getByRole('button').all()) {
    await key.click()
    assert.equal(await key.getAttribute('aria-pressed'), 'true', `${where}: ${await key.innerText()} takes hold`)
  }
  for (const label of await model.locator('callout-layer').getByRole('button').all()) {
    await page.mouse.move(2, 2)
    await page.evaluate(() => document.activeElement?.blur())
    const before = await words()
    await label.focus()
    await changes(words, before, `${await label.getAttribute('aria-label') ?? await label.innerText()} has nothing to say`)
  }
}
