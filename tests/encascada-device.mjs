import assert from 'node:assert/strict'

/** Each working diagram, its article and one reading that has to follow. */
const models = {
  'retreat-model': 'retreat', 'falling-model': 'falling', 'channel-model': 'discharge', 'pool-model': 'plunge-pool',
  'bow-model': 'spray-bow', 'columns-model': 'basalt-columns', 'power-model': 'hydropower', 'year-model': 'seasons',
  'reflection-model': 'reflected-light', 'haze-model': 'sun-shafts', 'miniature-model': 'model-scale',
}

export async function checkEncascada(page) {
  const size = page.viewportSize()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1068, height: 720 })
  await page.evaluate(() => {
    const book = document.createElement('encascada-book')
    book.id = 'book-test'
    book.style.cssText = 'position:fixed;inset:0;z-index:500;width:100vw;height:100dvh'
    book.signals = []
    // Reading must never change the scene. Every request to the simulator is
    // written down here, and pictures of scenes are answered with one pixel.
    for (const type of ['tune', 'visit-scene', 'open-instrument', 'open-section'])
      book.addEventListener(type, ({ detail }) => book.signals.push([type, detail]))
    book.addEventListener('scene-picture', ({ detail }) => {
      book.signals.push(['scene-picture', detail.index])
      detail.display('data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA=')
    })
    document.body.append(book)
  })
  const book = page.locator('#book-test')
  const key = (name) => book.getByRole('navigation', { name: 'Encyclopedia' }).getByRole('button', { name, exact: true })
  const heading = (name) => book.getByRole('heading', { level: 2, name, exact: true })
  const signals = () => book.evaluate((el) => el.signals.splice(0))
  const requests = async () => (await signals()).filter(([type]) => type !== 'scene-picture')
  const open = async (id) => {
    await book.evaluate((el, article) => el.go({ screen: 'article', id: article }), id)
    await book.locator('article-page article').waitFor()
    // The page before it also has an article. Scroll only once the new page
    // has been put in its own place.
    await page.waitForFunction((el) => !el.arrived && !el.settling, await book.elementHandle())
  }
  const focused = () => page.evaluate(() => {
    let el = document.activeElement
    while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement
    return el?.textContent.trim() || el?.getAttribute('aria-label') || el?.localName
  })
  try {
    // Opening Contents leaves every article one click away.
    const list = book.locator('article-index')
    const articles = list.getByRole('link')
    const byId = (id) => list.locator(`[data-id="${id}"]`)
    const browse = book.getByRole('navigation', { name: 'Browse' })
    const order = book.getByRole('combobox', { name: 'Order' })
    const media = book.getByRole('combobox', { name: 'Illustrations' })
    await list.getByRole('heading', { name: /How falls work/ }).waitFor()
    assert.equal(await key('Contents').getAttribute('aria-current'), 'page')
    assert.ok(await key('Back').isDisabled() && await key('Forward').isDisabled())
    await book.locator('scene-thumb').first().waitFor()
    await page.waitForFunction(() => document.querySelector('#book-test').signals.some(([type]) => type === 'scene-picture'))
    assert.deepEqual(await requests(), [], 'opening the book asks the simulator for nothing but a picture')

    // The worksheet is a page in this book with its own history and focus.
    await book.evaluate(el => {
      el.renderer = () => {
        el.playing = true
        return () => { el.playing = false }
      }
    })
    const cover = book.locator('featured-fall')
    await cover.getByRole('button', { name: 'Play', exact: true }).click()
    assert.equal(await book.evaluate(el => el.playing), true)
    await key('Calculator').press('Enter')
    await book.locator('title-band h2:focus').waitFor()
    assert.equal(await focused(), 'Waterfall calculator')
    assert.equal(await book.evaluate(el => el.playing), false, 'Calculator releases the live picture')
    assert.equal(await key('Calculator').getAttribute('aria-current'), 'page')
    await book.getByRole('spinbutton', { name: /Vertical drop/ }).fill('18')
    await page.keyboard.press('Alt+ArrowLeft')
    await list.waitFor()
    await cover.getByRole('button', { name: 'Play', exact: true }).waitFor()
    await book.evaluate(el => { el.renderer = undefined })
    await key('Forward').click()
    assert.equal(await book.getByRole('spinbutton', { name: /Vertical drop/ }).inputValue(), '18')
    await key('Back').click()
    await list.waitFor()
    assert.deepEqual(await requests(), [], 'opening the calculator stays in Encascada')

    // Find by a local name, with the keyboard alone, and come back to it.
    await key('Contents').click()
    const field = book.getByRole('searchbox', { name: 'Search articles' })
    assert.ok(await field.evaluate((el) => el.matches(':focus')), 'Contents puts the caret in its box')
    await field.pressSequentially('mosi oa tunya')
    assert.equal(await articles.first().getAttribute('aria-label'), 'Victoria Falls')
    await field.press('Enter')
    await heading('Victoria Falls').waitFor()
    await book.locator('title-band h2:focus').waitFor()
    assert.equal(await focused(), 'Victoria Falls', 'the new article is read out')
    await key('Back').click()
    assert.equal(await field.inputValue(), 'mosi oa tunya')
    await key('Forward').click()
    await heading('Victoria Falls').waitFor()
    await page.keyboard.press('Alt+ArrowLeft')
    await field.waitFor()
    await field.fill('xylophone')
    await book.getByText('No article matches').waitFor()
    assert.equal(await list.count(), 0)
    await field.press('Escape')
    assert.equal(await field.inputValue(), '')
    await field.fill('kaieteur')
    await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, composed: true })
    assert.equal(await field.inputValue(), 'kaieteur', 'IME confirmation must not open an article')

    // The focused link disappears before the next frame. Immediate Back must
    // stay inside the reader, even when the heading is still being built.
    const rapid = await field.evaluate(async el => {
      const book = document.querySelector('#book-test')
      const send = (target, key, altKey = false) => target.dispatchEvent(
        new KeyboardEvent('keydown', { key, altKey, bubbles: true, composed: true, cancelable: true }))
      send(el, 'Enter')
      await book.updateComplete
      const opened = book.stop.screen
      let active = document.activeElement
      while (active.shadowRoot?.activeElement) active = active.shadowRoot.activeElement
      send(active, 'ArrowLeft', true)
      await book.updateComplete
      return [opened, book.stop.screen]
    })
    assert.deepEqual(rapid, ['article', 'contents'])
    await byId('kaieteur').and(page.locator(':focus')).waitFor()
    await book.getByRole('button', { name: 'Clear search', exact: true }).click()
    const count = Number((await book.getByRole('status').textContent()).split(' ')[0])
    assert.ok(count > 80, `${count} articles`)

    assert.equal(await articles.count(), count)
    // One heading for each subject of topics and one for each region.
    assert.equal(await list.getByRole('heading').count(), await page.evaluate(() => new Set(window.model.entries.map(e => e.region ?? e.subject)).size))
    await browse.getByRole('button', { name: 'Modeling', exact: true }).click()
    assert.equal(await articles.count(), 10)
    const examples = book.getByRole('complementary', { name: 'Featured reading' })
    await examples.getByRole('link', { name: /Gullfoss/ }).click()
    await heading('Gullfoss').waitFor()
    await key('Back').click()
    await examples.getByRole('button', { name: /A waterfall on a table/ }).click()
    const table = book.locator('miniature-model')
    await table.getByText('8 L/s', { exact: true }).waitFor()
    await table.getByRole('slider', { name: 'River speed' }).fill('4')
    await table.getByText('Both jets hit the shelf.').waitFor()
    await table.getByRole('slider', { name: 'Model scale' }).fill('50')
    await table.getByText('20 cm', { exact: true }).waitFor()
    await key('Back').click()
    assert.equal(await browse.getByRole('button', { name: 'Modeling' }).getAttribute('aria-current'), 'location')
    assert.deepEqual(await requests(), [], 'a scale experiment stays in the book')
    await browse.getByRole('button', { name: 'South America' }).click()
    await byId('kaieteur').click()
    await heading('Kaieteur Falls').waitFor()
    await key('Back').click()
    assert.equal(await browse.getByRole('button', { name: 'South America' }).getAttribute('aria-current'), 'location')
    assert.equal(await byId('victoria').count(), 0)
    await browse.getByRole('button', { name: 'All articles' }).click()
    await media.selectOption('diagram')
    assert.equal(await articles.count(), await page.evaluate(() => window.model.entries.filter(e => e.diagram).length))
    for (const id of Object.values(models)) await byId(id).waitFor()
    await media.selectOption('scene')
    assert.equal(await articles.count(), await page.evaluate(() => window.model.entries.filter(e => e.scenes?.length).length))
    await media.selectOption('')
    // The menus follow the filters, also when these are cleared for them.
    await media.selectOption('diagram')
    await field.fill('zzzz')
    await book.getByRole('button', { name: 'Clear search and filters' }).click()
    assert.equal(await articles.count(), count)
    assert.equal(await media.inputValue(), '')

    // Optional A–Z, initials and arrow keys still work without a letter bar.
    await order.selectOption('alphabetical')
    assert.equal(await articles.count(), count)
    await field.press('ArrowDown')
    const current = list.locator('[role=link]:focus')
    const title = () => current.getAttribute('aria-label')
    assert.match(await title(), /^A/)
    await current.press('k')
    const firstK = await title()
    assert.match(firstK, /^K/)
    await current.press('ArrowDown')
    const name = await title()
    assert.notEqual(firstK, name)
    await current.press('Enter')
    await heading(name).waitFor()
    await page.keyboard.press('Alt+ArrowLeft')
    await current.waitFor()
    assert.equal(await title(), name)
    assert.equal(await order.inputValue(), 'alphabetical')
    assert.ok(await book.evaluate(el => el.page.place) > 100, 'the index kept its scroll position')

    // An article: its outline, its links and its picture box.
    await open('kaieteur')
    await book.getByRole('navigation', { name: 'Outline' }).getByRole('button', { name: 'Sources', exact: true }).click()
    assert.equal(await focused(), 'Sources')
    const see = book.locator('article-page aside').getByRole('link', { name: 'Angel Falls' })
    await see.focus()
    const place = await book.evaluate((el) => el.page.place)
    assert.ok(place > 100)
    await see.press('Enter')
    await heading('Angel Falls').waitFor()
    await key('Back').click()
    await heading('Kaieteur Falls').waitFor()
    await page.waitForFunction((at) => Math.abs(document.querySelector('#book-test').page.place - at) < 3, place)
    await signals()
    await book.getByRole('button', { name: 'Load scene' }).click()
    const index = await page.evaluate(() => window.model.presets.findIndex((preset) => preset.name === 'Kaieteur Falls'))
    assert.deepEqual(await requests(), [['visit-scene', { index }]])
    for (const caption of ['Falling water.', 'Where it is.', 'How high it is.']) {
      await book.getByRole('button', { name: 'Next picture' }).click()
      await book.locator('media-box').getByText(caption).waitFor()
    }
    for (const link of await book.locator('article-page .sources a').all()) {
      assert.match(await link.getAttribute('href'), /^https?:/)
      assert.equal(await link.getAttribute('rel'), 'noreferrer')
    }
    await open('white-water')
    await book.getByRole('link', { name: 'Foam', exact: true }).click()
    await open('sound')
    await book.getByRole('link', { name: 'Falls', exact: true }).click()
    assert.deepEqual(await requests(), [['open-section', 'foam'], ['open-instrument', 'falls']])

    await open('spray-bow')
    const scene = 'The Sun at Your Back'
    await book.getByRole('link', { name: scene, exact: true }).first().click()
    await book.getByRole('button', { name: 'Load scene', exact: true }).waitFor()
    const bow = book.locator('bow-model')
    const sun = bow.locator('track-bar').getByRole('slider', { name: 'Height of the sun' })
    await sun.press('ArrowRight')
    assert.deepEqual(await requests(), [], 'a link offers a picture and the diagram only edits itself')
    const target = await page.evaluate(title => window.model.presets.findIndex(p => p.name === title), scene)
    await bow.getByRole('button', { name: scene, exact: true }).click()
    assert.deepEqual(await requests(), [['visit-scene', { index: target, elevation: Number(await sun.inputValue()) }]])
    await sun.press('Home')
    assert.equal(Number(await sun.inputValue()), 0, 'the diagram can put the sun on the horizon')
    await bow.getByRole('button', { name: scene, exact: true }).click()
    assert.deepEqual(await requests(), [['visit-scene', { index: target, elevation: 4 }]], 'a loaded scene uses the simulator minimum')

    await checkScreens(page, book, key, heading)
    await open('rendering-light')
    const comparison = book.locator('article-page .comparison')
    await comparison.getByRole('slider').fill('80')
    assert.equal(await comparison.evaluate(el => el.style.getPropertyValue('--split')), '80%')
    assert.deepEqual(await comparison.locator('img').evaluateAll(images => Promise.all(images.map(async image => {
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    }))), [[1280, 720], [1280, 720]])
    await checkModels(page, book, open)
    assert.deepEqual((await requests()).filter(([type]) => type === 'tune'), [], 'no diagram writes to the scene')
    await checkCalculator(book, open)
    assert.deepEqual(await requests(), [], 'the worksheet does not change the scene')
    await checkOptions(book, key)
    await checkRetreat(page, book, open)
    await checkQuickBack(page, book, open)
    await checkRest(page, book, open)
    await checkPhone(page, book, open)
  } finally {
    await page.locator('#book-test').evaluateAll((all) => { for (const el of all) el.remove() })
    await page.emulateMedia({ reducedMotion: null })
    await page.setViewportSize(size)
  }
  console.log('Encascada · search, history, articles, atlas, scale, timeline, eleven diagrams, calculator, options and 320 px width passed')
}

/** The atlas, the scale chart and the timeline, by pointer and by key. */
async function checkScreens(page, book, key, heading) {
  await key('Atlas').click()
  const map = book.locator('atlas-page world-map')
  const falls = book.getByRole('listbox', { name: 'Falls on the map' })
  const chosen = (list) => list.getByRole('option', { selected: true })
  await falls.getByRole('option', { name: 'Gullfoss' }).click()
  await book.locator('entry-card').getByRole('link', { name: 'Gullfoss' }).waitFor()
  const everywhere = await falls.getByRole('option').count()
  await book.getByRole('combobox', { name: 'Show' }).selectOption({ label: 'Oceania' })
  await falls.getByRole('option', { name: 'Gullfoss' }).waitFor({ state: 'detached' })
  await falls.getByRole('option', { name: 'Wallaman Falls' }).waitFor()
  assert.ok((await falls.getByRole('option').count()) < everywhere / 4, 'one region lists only its own falls')
  const pins = await map.evaluate(el => el.pins.map(pin => pin.name).sort())
  const titles = await falls.getByRole('option').evaluateAll(items => items.map(el => el.textContent.trim()).sort())
  assert.deepEqual(pins, titles, 'filtering the atlas must remove pins outside the region')
  const sight = () => map.evaluate((el) => [el.zoom, ...el.center])
  const before = await sight()
  await book.getByRole('button', { name: 'Closer' }).click()
  const closer = await sight()
  assert.ok(closer[0] > before[0])
  await map.locator('[tabindex="0"]').focus()
  await page.keyboard.press('ArrowRight')
  assert.ok((await sight())[1] > closer[1], 'arrow keys move the map')
  await page.keyboard.press('Alt+ArrowLeft')
  await book.locator('bow-model').waitFor()
  await page.keyboard.press('Alt+ArrowRight')
  await map.waitFor()
  assert.equal(await key('Atlas').getAttribute('aria-current'), 'page')
  // Click the pin that a list choice brought into view.
  await book.getByRole('combobox', { name: 'Show' }).selectOption({ label: 'Whole world' })
  const at = await map.evaluate((el) => {
    const pin = el.pins.find(({ id }) => id === 'wallaman')
    const { left, top } = el.getBoundingClientRect()
    const [x, y] = el.place(pin)
    return [left + x, top + y]
  })
  await page.mouse.click(...at)
  assert.equal((await chosen(falls).textContent()).trim(), 'Wallaman Falls')
  const [bar, box] = [await chosen(falls).boundingBox(), await falls.boundingBox()]
  assert.ok(bar.y >= box.y && bar.y + bar.height <= box.y + box.height, 'the list follows the map')

  await key('To scale').click()
  const bars = book.getByRole('listbox', { name: /^Height of falls/ })
  await bars.focus()
  await bars.press('Home')
  await bars.press('ArrowRight')
  assert.match(await chosen(bars).textContent(), /Angel Falls/)
  const top = book.getByRole('slider', { name: 'Top of the chart' })
  const read = await top.getAttribute('aria-valuetext')
  await top.press('Home')
  assert.notEqual(await top.getAttribute('aria-valuetext'), read)
  await book.getByRole('radio', { name: 'Flow' }).check()
  const flows = book.getByRole('listbox', { name: /^Flow of falls/ })
  assert.equal(await book.locator('entry-card').getByText('Angel Falls').count(), 0, 'a fall without flow data is no longer selected')
  const place = book.getByRole('combobox', { name: 'Place' })
  await place.selectOption({ label: 'Antarctica' })
  await book.getByText('No flow measurements available.', { exact: false }).waitFor()
  assert.equal(await flows.count(), 0)
  assert.equal(await top.count(), 0, 'the scale slider has no effect on an empty chart')
  await place.selectOption({ label: 'Whole world' })
  await flows.focus()
  await flows.press('Home')
  await flows.press('Enter')
  await heading('Denmark Strait Cataract').waitFor()

  await key('Timeline').click()
  const dates = book.getByRole('listbox', { name: 'Events since 1500' })
  // A card has room for two lines. More would be cut off.
  const cut = (list) => list.getByRole('option').evaluateAll((all) => all.filter((card) => card.scrollHeight > card.clientHeight + 1).map((card) => card.textContent.trim()))
  assert.deepEqual(await cut(dates), [])
  await dates.focus()
  await dates.press('End')
  const last = await chosen(dates).boundingBox()
  assert.ok(last.x > 0 && last.x + last.width < 1068, 'the chosen date is in view')
  await book.getByRole('radio', { name: 'Rock and ice' }).check()
  const ages = book.getByRole('listbox', { name: 'Events in rock and ice' })
  assert.deepEqual(await cut(ages), [])
  await ages.getByRole('option').first().dblclick()
  await heading('Jog Falls').waitFor()
}

/** Every control of every diagram has to change its picture and its numbers,
 * and no setting may lead to a number that is not one. */
async function checkModels(page, book, open) {
  await key(book, 'Diagrams').click()
  assert.equal(await book.locator('diagrams-page picture-key').count(), Object.keys(models).length)
  await scrollDiagrams(page, book)
  // A shared bench must keep its home even when a new article sorts ahead of it.
  for (const [label, home] of [
    ['One second of river', 'discharge'], ['Falling water', 'falling'], ['A waterfall on a table', 'model-scale'],
  ]) {
    await book.locator('diagrams-page').getByRole('button', { name: label }).click()
    await book.locator('article-page article').waitFor()
    assert.equal(await book.evaluate(el => el.stop.id), home)
    await key(book, 'Back').click()
  }
  for (const [tag, id] of Object.entries(models)) {
    await open(id)
    const model = book.locator(tag)
    const painted = () => model.locator('figure-canvas canvas').first().evaluate((canvas) => {
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
      let sum = 0
      for (let i = 0; i < data.length; i += 4) sum = (sum * 31 + data[i] + data[i + 1] * 7 + data[i + 2] * 13) % 2147483647
      return sum
    })
    const words = () => model.evaluate((el) => {
      const read = (node) => node.nodeType === Node.TEXT_NODE ? node.data
        : [...(node.assignedNodes?.() ?? []), ...(node.shadowRoot ?? node).childNodes].map(read).join(' ')
      return read(el)
    })
    // What a control changes, apart from its own reading.
    const outcome = async () => JSON.stringify([await painted(), await model.locator('value-list, .formula, [slot="caption"]').allInnerTexts()])
    const settle = () => model.evaluate(async (el) => { await el.updateComplete; await new Promise(requestAnimationFrame) })
    const sane = async (when) => assert.doesNotMatch(await words(), /NaN|Infinity|undefined|∞|\[object/, `${tag}: ${when}`)
    await model.locator('figure-canvas canvas').first().waitFor()
    await sane('as it opens')
    const views = model.getByRole('radio')
    for (let view = 0; view < Math.max(1, await views.count()); view++) {
      if (await views.count()) await views.nth(view).check()
      await settle()
      const sliders = model.getByRole('slider')
      assert.ok(await sliders.count(), `${tag} has a control`)
      for (let i = 0; i < await sliders.count(); i++) {
        const slider = sliders.nth(i)
        const label = await slider.evaluate((el) => el.getAttribute('aria-label') ?? el.labels[0].textContent)
        const text = () => slider.getAttribute('aria-valuetext')
        assert.ok(label && await text(), `${tag}: a slider without a name or a value`)
        const [start, result] = [await text(), await outcome()]
        // Charts are sliders too, drawn rather than native.
        const { value, native, last } = await slider.evaluate((el) => el.localName === 'input'
          ? { value: el.value, native: true, last: Number(el.value) >= Number(el.max) }
          : { last: el.ariaValueNow === el.ariaValueMax })
        await slider.press(last ? 'PageDown' : 'PageUp')
        await settle()
        assert.notEqual(await text(), start, `${tag}: ${label} reads out`)
        assert.notEqual(await outcome(), result, `${tag}: ${label} changes something`)
        for (const end of ['Home', 'End']) {
          await slider.press(end)
          await settle()
          await sane(`${label} at its ${end}`)
        }
        if (native) await slider.fill(value)
        await settle()
      }
    }
    // Every printed label explains its part in the caption.
    const labels = model.locator('callout-layer button')
    const told = new Set()
    for (let i = 0; i < await labels.count(); i++) {
      await labels.nth(i).focus()
      told.add(await model.locator('plate-frame [slot="caption"] strong').textContent())
    }
    assert.equal(told.size, await labels.count(), `${tag}: ${[...told]}`)
    // A grip can be dragged, and lands where the pointer is let go.
    const grips = model.locator('drag-handle')
    for (let i = 0; i < await grips.count(); i++) {
      const grip = grips.nth(i)
      const { x, y, width, height } = await grip.locator('.grip').boundingBox()
      const read = () => grip.getByRole('slider').getAttribute('aria-valuetext')
      const start = await read()
      const [ax, ay] = await grip.evaluate((el) => { const [a, b] = el.along; const d = Math.hypot(a, b); return [a / d, b / d] })
      const middle = [x + width / 2, y + height / 2]
      const values = [start]
      for (const way of [24, -24]) {
        await page.mouse.move(...middle)
        await page.mouse.down()
        await page.mouse.move(middle[0] + ax * way, middle[1] + ay * way, { steps: 3 })
        await page.mouse.up()
        await settle()
        values.push(await read())
      }
      assert.ok(new Set(values).size > 1, `${tag}: a grip that does not move, ${values}`)
    }
    const table = model.getByRole('button', { name: 'Table' })
    if (await table.count()) {
      await table.first().click()
      assert.ok(await model.getByRole('table').first().getByRole('row').count() > 3)
    }
  }
}
const key = (book, name) => book.getByRole('navigation', { name: 'Encyclopedia' }).getByRole('button', { name, exact: true })

async function checkOptions(book, press) {
  await press('Options').click()
  const panel = book.getByRole('dialog', { name: 'Options' })
  const scale = () => book.evaluate((el) => getComputedStyle(el.page).getPropertyValue('--reading').trim())
  assert.equal(await scale(), '1')
  await panel.getByRole('radio', { name: 'Largest' }).check()
  assert.equal(await scale(), '1.32')
  await panel.getByRole('radio', { name: 'Normal' }).check()
  await panel.press('Escape')
  await panel.waitFor({ state: 'detached' })
  assert.ok(await press('Options').evaluate((el) => el.matches(':focus')), 'the panel gives the focus back')
}

/** The cap at Niagara breaks once for each pull, and the last one it lost
 * before 1950 can still be looked at and played again. */
async function checkRetreat(page, book, open) {
  await open('retreat')
  const model = book.locator('retreat-model')
  const settle = () => model.evaluate(async (el) => { await el.updateComplete; await new Promise(requestAnimationFrame) })
  for (const cap of ['30', '31']) {
    await model.getByRole('slider', { name: 'Cap thickness' }).fill(cap)
    await model.getByRole('slider', { name: 'Years' }).fill('6000')
    await settle()
    const read = () => model.evaluate((el) => el.elapsed)
    const depth = () => model.getByRole('slider', { name: 'Depth of the notch' }).inputValue().then(Number)
    const before = await read()
    const from = await depth()
    const { x, y, width, height } = await model.locator('drag-handle .grip').boundingBox()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    for (let by = 10; by <= 300; by += 10) {
      await page.mouse.move(x + width / 2 + by, y + height / 2)
      await settle()
    }
    await page.mouse.up()
    const years = (await read()) - before
    // The gorge grows 0.24 m a year here, and a slab is about 20 m.
    assert.ok(years > 0 && years < 86, `one slab goes, not many: ${years} years with a cap of ${cap} m`)
    assert.ok((await depth()) < from || (await depth()) < 1, 'the notch starts again after the break')
  }
  await model.getByRole('slider', { name: 'Years' }).press('End')
  await model.getByRole('radio', { name: 'Blocks clear' }).check()
  await settle()
  assert.ok(await model.getByRole('radio', { name: 'Blocks clear' }).isChecked())
  await model.getByText('The river clears the blocks.').waitFor()
  await model.getByRole('slider', { name: 'Years' }).press('End')
  await model.getByRole('button', { name: 'Play', exact: true }).click()
  await model.getByRole('button', { name: 'Pause', exact: true }).click()
  assert.ok((await model.evaluate((el) => el.elapsed)) < 6000, 'Play starts again from the beginning')
}

/** Two quick steps back leave the page between them where it was. */
async function checkQuickBack(page, book, open) {
  await open('victoria')
  await open('niagara')
  // A new page settles at its top one frame after it opens.
  await page.waitForFunction(() => !document.querySelector('#book-test').settling)
  await book.evaluate(async (el) => { el.page.place = 600; await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))) })
  assert.equal(await book.evaluate((el) => el.page.place), 600)
  await open('retreat')
  await book.evaluate(async (el) => { el.turn(-1, true); await el.updateComplete; el.turn(-1, true); await el.updateComplete })
  await book.getByRole('heading', { level: 2, name: 'Victoria Falls' }).waitFor()
  await page.keyboard.press('Alt+ArrowRight')
  await page.waitForFunction(() => Math.abs(document.querySelector('#book-test').page?.place - 600) < 2)
}

/** Nothing runs in a book that is still, out of view or closed. */
async function checkRest(page, book, open) {
  await page.evaluate(() => {
    window.timers = new Set()
    const { setInterval: start, clearInterval: stop } = window
    window.restore = () => Object.assign(window, { setInterval: start, clearInterval: stop })
    window.setInterval = (...args) => { const id = start(...args); window.timers.add(id); return id }
    window.clearInterval = (id) => { window.timers.delete(id); stop(id) }
  })
  const running = () => page.evaluate(() => window.timers.size)
  try {
    await open('retreat')
    await page.waitForTimeout(250)
    assert.equal(await running(), 0, 'nothing moves for people who asked for less motion')
    // Play is a request of their own, and lasts until Pause.
    const years = book.getByRole('slider', { name: 'Years' })
    const start = await years.getAttribute('aria-valuetext')
    await years.press('Home')
    await book.getByRole('button', { name: 'Play', exact: true }).click()
    await page.waitForFunction(() => window.timers.size > 0)
    await page.waitForFunction((at) => {
      const slider = document.querySelector('#book-test').shadowRoot.querySelector('article-view').shadowRoot.querySelector('retreat-model')
      return slider.elapsed > at
    }, 0)
    await book.getByRole('button', { name: 'Pause', exact: true }).click()
    await page.waitForFunction(() => window.timers.size === 0)
    // Stepping to an end must not drop the focus.
    await years.press('End')
    const back = book.getByRole('button', { name: 'Step back', exact: true })
    const forward = book.getByRole('button', { name: 'Step forward', exact: true })
    assert.ok(await forward.isDisabled())
    await back.press('Enter')
    await forward.press('Enter')
    assert.ok(await forward.isDisabled() && await forward.evaluate((el) => el.matches(':focus')))
    await years.press('End')
    assert.notEqual(await years.getAttribute('aria-valuetext'), start)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => window.timers.size > 0)
    await book.evaluate((el) => (el.style.display = 'none'))
    await page.waitForFunction(() => window.timers.size === 0)
    await book.evaluate((el) => (el.style.display = ''))
    await page.waitForFunction(() => window.timers.size > 0)
    await book.evaluate((el) => { window.shelf = el; el.remove() })
    await page.waitForFunction(() => window.timers.size === 0)
    await page.evaluate(() => { document.body.append(window.shelf); delete window.shelf })
    await book.locator('retreat-model').waitFor()
  } finally {
    await page.evaluate(() => window.restore())
    await page.emulateMedia({ reducedMotion: 'reduce' })
  }
}

// The list used to grow beyond the book. Counting keys alone misses this.
async function scrollDiagrams(page, book) {
  const frame = book.locator('diagrams-page page-frame')
  const last = frame.getByRole('button').last()
  const { width, height } = page.viewportSize()
  await page.mouse.move(width / 2, height / 2)
  await page.mouse.wheel(0, 5000)
  await page.waitForFunction(el => el.place > 0 && el.shadowRoot.querySelector('.page').scrollHeight - el.clientHeight - el.place < 2,
    await frame.elementHandle())
  const at = await frame.evaluate(el => el.place)
  const box = await last.boundingBox()
  assert.ok(box.y >= 0 && box.y + box.height <= height, 'last diagram fits inside the book')
  await last.click()
  await book.locator('haze-model').waitFor()
  await key(book, 'Back').click()
  await page.waitForFunction(([el, top]) => Math.abs(el.place - top) < 2, [await frame.elementHandle(), at])
}

/** Each screen on the smallest phone: nothing sticks out sideways. */
async function checkPhone(page, book, open) {
  await page.setViewportSize({ width: 320, height: 568 })
  const fits = async (name) => {
    await page.waitForTimeout(80)
    const wide = await book.evaluate((el) => {
      const out = []
      const look = (root) => {
        for (const node of root.querySelectorAll('*')) {
          const { overflowX, display, visibility } = getComputedStyle(node)
          const { right, left, width } = node.getBoundingClientRect()
          const scrolls = node.scrollWidth > node.clientWidth + 1 && ['auto', 'scroll'].includes(overflowX) && !node.closest('.strip, .table, .frame, .formula')
          if (scrolls && display !== 'none') out.push(`${node.localName}.${node.className} scrolls sideways`)
          if (node.localName === 'button' && width && visibility !== 'hidden' && (left < -1 || right > 321) && !node.closest('.strip')) out.push(`${node.ariaLabel ?? node.textContent} ends at ${Math.round(right)}`)
          if (node.shadowRoot) look(node.shadowRoot)
        }
      }
      look(el.shadowRoot)
      return out
    })
    assert.deepEqual(wide, [], name)
  }
  await key(book, 'Contents').click()
  const scope = book.getByRole('combobox', { name: 'Topic or place' })
  const article = (name) => book.locator('article-index').getByRole('link', { name, exact: true })
  const cover = book.locator('featured-fall')
  await cover.getByRole('button', { name: 'Next picture' }).click()
  await cover.getByRole('link', { name: 'Gullfoss' }).waitFor()
  assert.ok((await article('Falling water').boundingBox()).y < 340)
  await scope.selectOption('south-america')
  await article('Kaieteur Falls').click()
  await key(book, 'Back').click()
  assert.equal(await scope.inputValue(), 'south-america')
  await cover.getByRole('link', { name: 'Gullfoss' }).waitFor()
  await book.getByRole('searchbox').fill('mosi oa tunya')
  await book.getByRole('button', { name: 'Clear search and filters' }).click()
  assert.equal(await scope.inputValue(), '')
  assert.equal(await book.getByRole('searchbox').inputValue(), '')
  await article('Victoria Falls').waitFor()
  for (const name of ['Contents', 'Atlas', 'To scale', 'Timeline', 'Diagrams']) {
    await key(book, name).click()
    await fits(name)
  }
  await scrollDiagrams(page, book)
  await key(book, 'Calculator').click()
  await book.locator('waterfall-calculator summary').click()
  await fits('calculator page')
  await page.setViewportSize({ width: 410, height: 780 })
  await key(book, 'Back').click()
  const picture = book.locator('diagrams-page picture-key canvas').first()
  await page.waitForFunction(el => el.width === Math.round(el.clientWidth * Math.min(2, devicePixelRatio)), await picture.elementHandle())
  await page.setViewportSize({ width: 320, height: 568 })
  await open('yosemite')
  await book.locator('details.calculator > summary').click()
  await book.locator('waterfall-calculator summary').click()
  await fits('embedded calculator')
  const lessons = await page.evaluate(() => window.model.entries.filter(e => e.subject === 'modeling').map(e => e.id))
  for (const id of new Set(['kaieteur', ...Object.values(models), ...lessons])) {
    await open(id)
    await fits(id)
    if (id === 'seasons') {
      const ticks = await book.locator('play-strip .ticks span').evaluateAll(nodes => nodes.map(node => {
        const { left, right } = node.getBoundingClientRect()
        return { left, right }
      }))
      assert.equal(ticks.length, 12)
      assert.ok(ticks.every((tick, i) => i === 0 || tick.left > ticks[i - 1].right), 'month labels must never overlap')
    }
    const note = book.locator('plate-frame .print')
    if (!(await note.count())) continue
    const [{ y, height }, caption] = [await note.boundingBox(), await book.locator('plate-frame [slot="caption"]').boundingBox()]
    assert.ok(y + height <= caption.y + 1, `${id}: the words under the picture run into its caption`)
  }
}

async function checkCalculator(book, open) {
  await open('brink')
  const summary = book.locator('details.calculator > summary')
  const calc = book.locator('waterfall-calculator')
  assert.equal(await calc.count(), 0, 'closed articles do not start a calculator')
  await summary.press('Enter')
  const field = name => calc.getByRole('spinbutton', { name })
  const results = calc.getByRole('status', { name: 'Waterfall results' })
  assert.match(await results.innerText(), /251\.1 kW/)
  await field(/Vertical drop/).fill('12.8')
  assert.match(await results.innerText(), /502\.3 kW/)
  await key(book, 'Calculator').click()
  assert.equal(await calc.count(), 1, 'only one worksheet is visible')
  assert.equal(await field(/Vertical drop/).inputValue(), '18', 'the toolbar keeps its own edits')
  await key(book, 'Calculator').click()
  await key(book, 'Back').click()
  await summary.waitFor()
  assert.equal(await field(/Vertical drop/).inputValue(), '12.8', 'Back restores the article example')
  await field(/Wet crest width/).fill('')
  await calc.getByRole('alert').waitFor()
  assert.equal(await results.count(), 0, 'invalid input must not leave stale results')
  await calc.getByRole('button', { name: 'Reset' }).click()
  assert.equal(await field(/Vertical drop/).inputValue(), '6.4')
  const method = calc.getByRole('combobox', { name: 'Calculate from' })
  await method.selectOption('landing')
  await field(/Downward angle/).fill('85')
  assert.match(await calc.getByRole('alert').innerText(), /below the landing point/)
  await method.selectOption('brink')
  await field(/Brink depth/).fill('0.34')
  await results.waitFor()
  await calc.getByRole('combobox', { name: 'Starting example' }).selectOption({ label: 'Laboratory sheet' })
  assert.equal(await field(/Launch speed/).inputValue(), '2.25')
  const track = calc.locator('track-bar input')
  await track.press('Home')
  assert.match(await calc.getByRole('img').getAttribute('aria-label'), /At 0 m down/)
  await calc.locator('graph-plot [role=slider]').press('End')
  assert.equal(await track.inputValue(), '100')
  await calc.getByRole('button', { name: 'Table' }).click()
  assert.equal(await calc.locator('graph-plot tbody tr').count(), 101)
  await calc.locator('summary').click()
  assert.ok(await calc.getByRole('link').count() >= 12)
  await summary.click()
  await summary.click()
  assert.equal(await field(/Launch speed/).inputValue(), '2.25', 'closing the worksheet keeps edits')
  await open('niagara')
  assert.equal(await calc.count(), 0)
  await summary.click()
  assert.equal(await field(/Discharge/).inputValue(), '2548.8')
  for (const [id, label, value] of [
    ['launch-angle', /Downward angle/, '15'],
    ['air-fraction', /Air at entry/, '60'],
    ['checking-models', /Launch speed/, '2.25'],
  ]) {
    await open(id)
    assert.equal(await calc.count(), 0, id)
    await summary.click()
    await results.waitFor()
    assert.equal(await field(label).inputValue(), value, id)
  }
  await open('dry-falls')
  assert.equal(await summary.count(), 0)
}
