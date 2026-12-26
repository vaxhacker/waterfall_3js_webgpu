import assert from 'node:assert/strict'

/** Stacks in its window: the one step that brings the surges, taps and drags
 * along the lip, the letters as a slider, the bars, the scale, the kinds, the
 * real falls by name, what a small window opens, and the wide one. */
export async function checkStacks(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#stacks-test')
  const role = (kind, name) => view.getByRole(kind, { name, exact: true })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const patch = values => view.evaluate((el, values) => el.set(values), values)
  const sent = () => view.evaluate(el => el.sent.splice(0))
  const box = async (locator) => {
    const { x, y, width, height } = await locator.boundingBox()
    return { x, y, width, height, right: x + width, bottom: y + height }
  }
  const drag = async (from, to, steps = 12) => {
    await page.mouse.move(...from)
    await page.mouse.down()
    await page.mouse.move(...to, { steps })
    await page.mouse.up()
  }
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'stacks-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;height:690px;z-index:9999'
    // A camera 20 m in front of the falls, level with their middle.
    const rig = { camera: {
      matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -.72, 3.24, 17, 1] },
      projectionMatrix: { elements: [1.4, 0, 0, 0, 0, 2.5, 0, 0, 0, 0, -1, -1, 0, 0, -.2, 0] },
    } }
    const base = { ...defaults, look: 'Ultra photorealistic', liquid: 'Water', freeze: 0 }
    Object.assign(el, { standalone: true, app: 'stacks', base, rig, edits: [], prepared: [], sent: [], glasses: 0, playing: true })
    el.watchVideo = (_, scene) => {
      el.glasses++
      el.draw = async () => {
        scene.cut()
        scene.drawn()
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      }
      return () => { el.glasses-- }
    }
    el.set = values => {
      el.base = applyPatch(el.base, values)
      el.settings = el.base
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', e => { el.edits.push(e.detail); el.set(e.detail) })
    el.addEventListener('prepare-surges', e => el.prepared.push(e.detail))
    el.addEventListener('send-surge', e => el.sent.push(e.detail))
    el.set({})
    document.body.append(el)
  })
  try {
    const edits = () => view.evaluate(el => el.edits.splice(0))
    const ready = () => view.evaluate(el => el.prepared.splice(0))
    // Opening it changes nothing. One button brings the whole look, in one edit.
    const start = role('button', 'Start the surges')
    await start.waitFor()
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.deepEqual((await ready()).map(patch => patch.realSurges), [1], 'the button is made ready once')
    assert.equal(await view.evaluate(el => el.glasses), 1, 'one live picture for the falls and the letters')
    assert.equal(await view.locator('lip-launcher').count(), 0)
    await start.click()
    const first = await edits()
    assert.equal(first.length, 1, 'one step for Undo')
    assert.equal(first[0].realSurges, 1)
    assert.equal(first[0].realHeight, 60)
    assert.equal(await start.count(), 0)
    assert.deepEqual((await ready()).map(patch => Object.keys(patch)), [['surgeKind']], 'then the other kinds are made ready')

    // Tap the falls anywhere: the push comes from the lip above.
    await view.evaluate(el => el.draw())
    const lip = await box(view.locator('lip-launcher')), marker = view.locator('lip-launcher i')
    await page.mouse.click(lip.x + lip.width / 2, lip.y + lip.height * .6)
    const [middle, ...more] = await sent()
    assert.equal(more.length, 0)
    assert.ok(Math.abs(middle.across) < .1 && middle.size === 1, JSON.stringify(middle))
    const one = (await box(marker)).width
    await patch({ surgeSize: 2 })
    assert.ok((await box(marker)).width > 1.7 * one, 'the marker is as wide as the push')
    await page.mouse.click(lip.x + 12, lip.y + 60)
    assert.deepEqual(await sent(), [{ across: -1, size: 2 }])
    const came = await view.evaluate(el => ({ surgeKind: el.base.surgeKind, realHeight: el.base.realHeight }))
    await patch({ surgeKind: 'Billows', realHeight: 10, surgeEdge: 2, surgeWidth: 4 })
    await page.mouse.click(lip.x + 12, lip.y + 60)
    const [big] = await sent()
    assert.ok(big.size > .5 && big.size < 1.6, `a tap keeps the size that the falls keep: ${big.size}`)
    await patch({ ...came, surgeEdge: 1, surgeWidth: 1 })
    await patch({ surgeSize: .5 })
    await drag([lip.x + 80, lip.y + 70], [lip.right - 80, lip.y + 90])
    const laid = await sent()
    assert.ok(laid.length >= 4 && laid.every((push, i) => !i || push.across > laid[i - 1].across), JSON.stringify(laid))
    await patch({ surgeSize: 1 })
    const place = role('slider', 'Place on the lip')
    await place.press('Home')
    await place.press('Enter')
    await place.press('ArrowRight')
    await place.press(' ')
    assert.deepEqual((await sent()).map(({ across }) => across), [-1, -.95])
    await page.keyboard.down('Enter')
    for (let i = 0; i < 5; i++) await page.keyboard.down('Enter')
    await page.keyboard.up('Enter')
    assert.equal((await sent()).length, 1, 'a held key is one push')
    assert.equal(await view.evaluate(el => el.edits.length), 0, 'taps change no setting')

    // The letters are a slider, whose value hangs from the edge of the water.
    const word = role('slider', 'Surges'), letters = await box(view.locator('surge-word svg')), tag = view.locator('surge-word p')
    assert.equal(await word.getAttribute('aria-valuetext'), '1.00')
    const at = share => letters.x + letters.width * (.03125 + .9375 * share)
    await page.mouse.click(at(.4), letters.y + 50)
    assert.ok(Math.abs(await base('realSurges') - .4) < .011)
    await drag([at(.4), letters.y + 50], [at(.7), letters.y + 50])
    assert.ok(Math.abs(await base('realSurges') - .7) < .02)
    const edge = await box(view.locator('surge-word i')), hung = await box(tag)
    assert.ok(Math.abs(edge.x + edge.width / 2 - at(await base('realSurges'))) < 1.5, 'the edge is where the water ends')
    assert.ok(hung.x <= edge.x + 1 && hung.right >= edge.right - 1, 'the value hangs from the edge')
    await word.press('ArrowRight')
    await word.press('Shift+ArrowLeft')
    assert.ok(Math.abs(await base('realSurges') - .61) < .02)
    for (const [value, side] of [[0, 'left'], [1, 'right']]) {
      await patch({ realSurges: value })
      const { x, right } = await box(tag)
      assert.ok(x >= letters.x && right <= letters.right, `the value stays inside at the ${side}`)
    }

    // A tap on a value types it, a drag from there moves it.
    const height = view.locator('height-scale p'), tall = await box(height)
    await page.mouse.click(tall.x + tall.width / 2, tall.y + tall.height / 2)
    await role('textbox', 'Exact value · Height').fill('140')
    await page.keyboard.press('Enter')
    assert.equal(await base('realHeight'), 140)
    const higher = await box(height)
    assert.ok(higher.y < tall.y)
    await drag([higher.x + 30, higher.y + 16], [higher.x + 30, higher.y + 76])
    assert.ok(await base('realHeight') < 100)
    await role('slider', 'Height').press('Home')
    assert.equal(await base('realHeight'), 10, 'the lowest falls that do not flicker')
    assert.equal(await role('slider', 'Height').getAttribute('aria-valuetext'), `${await base('realHeight')} m`)

    // The scale stops at ten metres, and the hand never slips.
    await patch({ realHeight: 16 })
    const { x, y } = await box(height), seen = []
    await page.mouse.move(x + 30, y + 16)
    await page.mouse.down()
    for (let i = 1; i <= 60; i++) {
      await page.mouse.move(x + 30, y + 16 + 3 * Math.min(i, 60 - i))
      seen.push(await base('realHeight'))
    }
    await page.mouse.up()
    assert.equal(Math.min(...seen), 10)
    assert.ok(seen.every((m, i) => !i || Math.abs(m - seen[i - 1]) <= 1), seen.join(' '))
    assert.ok(Math.abs(seen.at(-1) - 16) <= 1, `back at ${seen.at(-1)} m`)
    await patch({ realHeight: 60 })

    // Chrome moves a native range on touchstart as well. The marker stays under the finger.
    const taken = await view.locator('lip-launcher input').evaluate(el => !el.dispatchEvent(new TouchEvent('touchstart', { cancelable: true, bubbles: true })))
    assert.ok(taken)

    // Either end of the bar follows the hand. The strokes crowd with the pace.
    const bar = await box(view.locator('surge-bar drawn-slider').first())
    await drag([bar.right - bar.width / 5, bar.y + 8], [bar.right + 4, bar.y + 8])
    assert.equal(await base('surgeSize'), 2)
    await drag([bar.x + 3, bar.y + 8], [bar.x + bar.width / 2, bar.y + 8])
    assert.equal(await base('surgeSize'), .5)
    const strokes = () => view.locator('surge-bar').nth(1).locator('rect').count()
    assert.equal(await strokes(), 11)
    await role('slider', 'Surge pace').press('Shift+ArrowRight')
    assert.ok(await base('surgeRate') > 1.2)
    assert.ok(await strokes() > 12)

    // Pulled past what the water has time for, the falls keep a calm pace. The rest of the strokes stay faint.
    const pace = role('slider', 'Surge pace'), faint = () => view.locator('surge-bar').nth(1).locator('.faint').count()
    assert.equal(await faint(), 0)
    await edits()
    await pace.press('End')
    assert.equal((await edits()).length, 1, 'in one step')
    const calm = await base('surgeRate')
    assert.ok(calm > 1.2 && calm < 2.5, `a calm pace: ${calm}`)
    assert.ok(await faint() > 3)
    assert.equal(await pace.getAttribute('aria-valuetext'), calm.toFixed(2))
    await patch({ realHeight: 60, surgeRate: 1 })
    assert.equal(await faint(), 0, 'changed elsewhere it is what it is')

    // A kind comes as its picture shows it. The arrows go round the list.
    await edits()
    const kind = name => role('radio', name)
    await kind('Billows').click()
    const [chosen, ...rest] = await edits()
    assert.equal(rest.length, 0)
    assert.equal(chosen.surgeKind, 'Billows')
    assert.equal(await base('surgeRate'), 1, 'with its own pace')
    assert.equal(await kind('Billows').getAttribute('aria-checked'), 'true')
    await kind('Billows').press('ArrowLeft')
    assert.equal(await base('surgeKind'), 'Rockets')
    const focused = () => page.evaluate(() => {
      let el = document.activeElement
      while (el?.shadowRoot?.activeElement && !el.kind) el = el.shadowRoot.activeElement
      return el?.kind
    })
    await page.waitForTimeout(100)
    assert.equal(await focused(), 'Rockets')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowRight')
    assert.equal(await base('surgeKind'), 'Rolls', 'the focus follows')
    await kind('Tongues').click()
    await page.keyboard.press('ArrowUp')
    const kinds = await view.locator('kind-list > *, kind-picture').evaluateAll(all => all.map(el => el.kind))
    assert.equal(await base('surgeKind'), kinds.at(-1))
    const list = await box(view.locator('kind-list')), last = await box(kind(kinds.at(-1)))
    assert.ok(last.right <= list.right + 1, 'the last one slides into view')

    // The real falls slide out beside the scale, and go after a choice.
    const falls = role('button', 'Falls'), shape = role('button', 'Shape'), names = view.locator('falls-names')
    assert.equal(await names.isVisible(), false)
    await falls.click()
    assert.equal(await falls.getAttribute('aria-expanded'), 'true')
    await edits()
    await names.getByRole('button', { name: /^Skógafoss/ }).click()
    assert.equal((await edits()).length, 1)
    assert.equal(await base('realHeight'), 60)
    assert.equal(await base('surgeKind'), 'Tongues')
    assert.equal(await names.isVisible(), false)

    // Every slider covers the word when it is asked for, whole and in reach.
    const bars = view.locator('surge-bar:visible'), cover = view.locator('surge-word')
    assert.equal(await bars.count(), 2)
    await shape.click()
    const all = await view.locator('surge-bar').count()
    assert.equal(await bars.count(), all)
    assert.equal(await cover.isVisible(), false)
    await role('slider', 'Sway').press('Shift+ArrowRight')
    assert.equal(await base('surgeSway'), .1)

    // Billows keep a calm tail. It follows the size, in the same step.
    await patch({ surgeKind: 'Billows', surgeSize: 1, surgeTail: 1 })
    await edits()
    await role('slider', 'Surge tail').press('End')
    const calmTail = await base('surgeTail')
    assert.ok(calmTail < 3, `a calm tail: ${calmTail}`)
    await role('slider', 'Surge size').press('End')
    assert.ok(await base('surgeTail') < calmTail)
    assert.equal((await edits()).length, 2, 'one step each')
    await role('slider', 'Surge size').press('Home')
    assert.ok(await base('surgeTail') > calmTail, 'and it comes back')
    await patch({ surgeKind: 'Tongues', surgeSize: 1, surgeTail: 1 })

    // Enter on a bar types its number.
    await role('slider', 'Surge size').press('Enter')
    await page.keyboard.type('1.3')
    await page.keyboard.press('Enter')
    assert.equal(await base('surgeSize'), 1.3)
    await patch({ surgeSize: 1 })

    // Fall time reads and takes seconds.
    const time = role('slider', 'True fall time')
    assert.match(await time.getAttribute('aria-valuetext'), /^3\.\d s$/)
    await pace.press('End')
    const longest = await base('surgeRate')
    await time.press('Home')
    assert.equal(await base('realPace'), .6, 'no faster than is calm')
    assert.ok(await base('surgeRate') < longest, 'faster water brings slower surges')
    await time.press('End')
    assert.deepEqual([await base('realPace'), await base('surgeRate')], [1, longest], 'and the pace comes back with the time')
    await patch({ surgeRate: 1 })
    await role('button', 'Edit value · True fall time').click()
    await role('textbox', 'Exact value · True fall time').fill('2.5')
    await page.keyboard.press('Enter')
    assert.equal(await time.getAttribute('aria-valuetext'), '2.5 s')

    // Surprise me is one step, and Start over brings back the scene as it was.
    await edits()
    await role('button', 'Surprise me').click()
    assert.equal((await edits()).length, 1)
    assert.notEqual(await base('surgeKind'), 'Tongues')
    await role('button', 'Start over').click()
    assert.equal((await edits()).length, 1)
    assert.deepEqual(await view.evaluate(el => ['realSurges', 'realHeight', 'surgeKind', 'surgeSway'].map(key => el.base[key] === window.model.defaults[key])), [true, true, true, true])
    await role('button', 'Start over').click()
    assert.equal((await edits()).length, 0, 'there is nothing left to bring back')
    // Another scene can have the same name. Nothing of the one before goes into it.
    const before = await view.evaluate(el => el.base)
    await role('button', 'Surprise me').click()
    await view.evaluate(async el => {
      el.sceneToken = {}
      await el.updateComplete
    })
    await edits()
    await role('button', 'Start over').click()
    assert.equal((await edits()).length, 0, 'the new scene stays as it is')
    await patch(before)
    await shape.click()
    assert.ok(await cover.isVisible())
    await start.click()

    // Repeat opens with a zigzag, in one step. The view makes room for it.
    const again = role('button', 'Repeat'), board = view.locator('push-board'), strip = board.locator('div'), pushes = board.locator('.push')
    const pattern = async () => (await base('surgePattern')).split(' ').filter(Boolean).map(one => one.split(':').map(Number))
    const turn = value => view.evaluate(async (el, value) => { el.readTurn = () => value; await el.updateComplete; await el.draw() }, value)
    await turn(0)
    await edits()
    await again.click()
    assert.equal((await edits()).length, 1)
    assert.deepEqual((await pattern()).map(([across]) => Math.sign(across)), [-1, 1, -1, 1, -1, 1])
    // With every picture the sizes are read first, then the pushes move. The
    // other way round the browser lays out the window a second time.
    for (let i = 0; i < 30; i++) await view.evaluate(el => el.draw())
    const order = await view.locator('stacks-picture').evaluate(async picture => {
      const root = picture.shadowRoot, seen = [], board = root.querySelector('push-board'), { follow } = board
      const sizes = [root.querySelector('scene-glass'), root.querySelector('.free')], { get } = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')
      board.follow = function () { seen.push('move'); follow.call(this) }
      for (const part of sizes) Object.defineProperty(part, 'offsetWidth', { configurable: true, get() { seen.push('read'); return get.call(this) } })
      await document.querySelector('#stacks-test').draw()
      delete board.follow
      for (const part of sizes) delete part.offsetWidth
      return seen
    })
    assert.ok(order.includes('read') && order.lastIndexOf('read') < order.indexOf('move'), order.join())
    const drawn = await view.locator('surge-bar').evaluateAll(async bars => {
      const bar = bars.find(({ param }) => param === 'realPace'), { render } = bar, app = document.querySelector('#stacks-test')
      let count = 0
      bar.render = function () { count++; return render.call(this) }
      for (const surgeSway of [.2, 0]) {
        app.set({ surgeSway })
        await app.draw()
      }
      delete bar.render
      return count
    })
    assert.equal(drawn, 0, 'Fall time rests while another setting moves')
    assert.equal(await again.getAttribute('aria-pressed'), 'true')
    for (let i = 0; i < 30; i++) { await view.evaluate(el => el.draw()); await page.waitForTimeout(40) }
    const roof = await box(strip)
    assert.ok(roof.height > 100, `room over the lip: ${roof.height}`)
    // They sink with the clock of the falls, and come in again at the top.
    const tops = () => pushes.evaluateAll(all => all.map(el => el.getBoundingClientRect().bottom - 6))
    const [soon] = await tops()
    assert.ok(Math.abs(roof.bottom - soon - .1 * roof.height) < 2, 'the first one comes in six tenths of a second')
    await turn(.05)
    assert.ok(Math.abs((await tops())[0] - soon - .05 * roof.height) < 2)
    await turn(.15)
    assert.ok((await tops())[0] < roof.y + .1 * roof.height, 'over the lip it starts again')
    await turn(1)
    // Clear leaves the board open. A tap places one, a drag moves it, another tap takes it away.
    await role('button', 'Clear').click()
    assert.equal(await base('surgePattern'), '')
    assert.ok(await board.isVisible())
    const middle2 = roof.x + roof.width / 2
    await page.mouse.click(middle2, roof.bottom - .5 * roof.height)
    const [[across, moment]] = await pattern()
    assert.ok(Math.abs(across) <= 4 && Math.abs(moment - 50) <= 1, `${across}:${moment}`)
    await edits()
    await drag([middle2, roof.bottom - .5 * roof.height - 4], [middle2 + 40, roof.bottom - .5 * roof.height - 30])
    const [[beside, later]] = await pattern()
    assert.ok(beside > 10 && later > 55, `${beside}:${later}`)
    assert.equal((await pattern()).length, 1)
    const only = await box(pushes.first())
    await page.mouse.click(only.x + only.width / 2, only.y + 12)
    assert.equal(await base('surgePattern'), '')
    // A tap on the falls joins the round, in one step. It comes down with it, not a second time.
    await sent()
    await edits()
    await page.mouse.click(middle2, roof.bottom + 60)
    const [[tapped, now], ...others] = await pattern()
    assert.ok(!others.length && Math.abs(tapped) <= 4 && now === 0, `${tapped}:${now}`)
    assert.deepEqual([(await edits()).length, (await sent()).length], [1, 0])
    // A drag joins as the pushes it lays.
    await role('button', 'Clear').click()
    await drag([roof.x + 30, roof.bottom + 60], [roof.right - 30, roof.bottom + 60])
    assert.ok((await pattern()).length >= 3, await base('surgePattern'))
    assert.equal((await sent()).length, 0)
    await role('button', 'Clear').click()
    // The keyboard does the same, and there is never a ninth.
    const field = role('button', 'Place a push')
    await field.press('Enter')
    assert.deepEqual(await pattern(), [[0, 50]])
    await pushes.first().press('ArrowRight')
    await pushes.first().press('ArrowUp')
    assert.deepEqual(await pattern(), [[5, 54]])
    await pushes.first().press('Delete')
    assert.equal(await base('surgePattern'), '')
    for (let i = 0; i < 10; i++) await field.press('Enter')
    assert.equal((await pattern()).length, 8)
    assert.equal(await board.getByRole('status').textContent(), 'There is no room for more')
    await edits()
    await page.mouse.click(middle2, roof.bottom + 60)
    assert.deepEqual([(await edits()).length, (await sent()).length], [0, 1], 'then a tap falls once')
    // A round made short outside Stacks: they hang as far apart as they fall.
    const [written, usual] = [await base('surgePattern'), await base('surgeRound')]
    await patch({ surgeRound: 3 })
    const packed = (await tops()).sort((a, b) => a - b), deep = (await box(strip)).height
    assert.ok(packed.every((top, i) => !i || Math.abs(top - packed[i - 1] - .125 * deep) < 2), packed.join(' '))
    await patch({ surgeRound: usual })
    assert.equal(await base('surgePattern'), written, 'and nothing is written')
    assert.equal((await edits()).length, 0)
    const moments = (await pattern()).map(([, at]) => at)
    assert.ok(moments.every((at, i) => !i || at === moments[i - 1] || (at - moments[i - 1]) * .06 >= .45), moments.join(' '))
    // A shorter round moves them apart. A longer one brings them back.
    const placed = await base('surgePattern'), round = role('slider', 'Round')
    await round.press('Home')
    assert.ok(await base('surgeRound') < 6)
    assert.equal((await pattern()).length, 8)
    await role('button', 'Edit value · Round').click()
    await role('textbox', 'Exact value · Round').fill('6')
    await page.keyboard.press('Enter')
    assert.deepEqual([await base('surgeRound'), await base('surgePattern')], [6, placed])
    // Off and on again brings the same ones.
    await again.click()
    assert.equal(await base('surgePattern'), '')
    assert.equal(await board.count(), 0)
    await again.click()
    assert.equal(await base('surgePattern'), placed)
    assert.equal(await falls.isVisible(), false, 'the board and the names need the same place')
    await again.click()
    await view.evaluate(el => el.draw())
    await page.mouse.click(lip.x + lip.width / 2, lip.y + lip.height * .6)
    assert.deepEqual([(await sent()).length, await base('surgePattern')], [1, ''], 'without Repeat every push falls once')

    // Where nothing can come down it says why, and mends it.
    await patch({ freeze: 100 })
    assert.equal(await view.locator('.stop output').textContent(), 'The falls are frozen.')
    await role('button', 'Thaw them').click()
    assert.equal(await base('freeze'), 0)
    assert.equal(await view.locator('.stop').count(), 0)

    // On a low screen the falls give way and the controls stay whole.
    const controls = async () => ({ word: (await box(view.locator('surge-word'))).height, foot: (await box(view.locator('.bars'))).height, kinds: (await box(view.locator('kind-list'))).height, falls: (await box(view.locator('.free'))).height })
    const roomy = await controls()
    await view.evaluate(el => { el.style.height = '560px' })
    const low = await controls()
    assert.deepEqual([low.word, low.foot, low.kinds], [roomy.word, roomy.foot, roomy.kinds])
    assert.ok(low.falls > 200 && low.falls < roomy.falls)
    await view.evaluate(el => { el.style.width = '360px' })
    const narrow = await view.evaluate(el => {
      const studio = el.shadowRoot.querySelector('stacks-studio').shadowRoot.querySelector('article')
      return [studio.scrollWidth <= studio.clientWidth, studio.scrollHeight <= studio.clientHeight]
    })
    assert.deepEqual(narrow, [true, true], 'nothing hangs over at phone width')

    // A jump from search or Explorer shows the control, whatever is folded away,
    // and gives it the keyboard. It changes nothing in the scene.
    const jumps = ['surgeSway', 'realSurges', 'realPace', 'surgeRound', 'surgeSize', 'surgePattern', 'surgeRate', 'realHeight', 'surgeKind', 'surgeWidth']
    const land = key => view.evaluate(async (el, key) => {
      const landed = await window.model.revealSetting(el, key)
      await el.updateComplete
      let on = document.activeElement
      while (on?.shadowRoot?.activeElement) on = on.shadowRoot.activeElement
      const { width, height, left, top } = on.getBoundingClientRect(), room = el.getBoundingClientRect()
      const inside = left + width / 2 > room.left && left + width / 2 < room.right && top + height / 2 > room.top && top + height / 2 < room.bottom
      return [landed, width > 8 && height > 8 && inside && on.checkVisibility({ visibilityProperty: true })]
    }, key)
    const jumpTo = async (key) => {
      await edits()
      assert.deepEqual(await land(key), [true, true], key)
      assert.equal((await edits()).length, 0, `${key}: a jump changes nothing`)
      if (key === 'surgePattern' || key === 'surgeKind') return
      const before = await base(key)
      await page.keyboard.press('ArrowRight')
      assert.notEqual(await base(key), before, `${key} takes the arrow keys`)
    }
    await patch({ realSurges: .5, realHeight: 60, realPace: .8 })
    for (const key of jumps) await jumpTo(key)
    await role('button', 'Falls').click().catch(() => {})
    for (const key of jumps.toReversed()) await jumpTo(key)
    await again.click()
    assert.equal(await board.count(), 0)

    // With room for all of it nothing is folded away, and nothing overlaps.
    await page.setViewportSize({ width: 1300, height: 860 })
    await view.evaluate(el => { el.style.cssText += ';width:1262px;height:757px' })
    assert.equal(await shape.isVisible(), false)
    assert.equal(await bars.count(), all)
    assert.ok(await again.isVisible())
    const places = Object.fromEntries(await Promise.all(['stacks-picture', 'height-scale', 'falls-names', 'kind-list', '.bars'].map(async part => [part, await box(view.locator(part))])))
    assert.ok(places['stacks-picture'].right <= places['height-scale'].x + 1 && places['height-scale'].right <= places['falls-names'].x + 1 && places['falls-names'].right <= places['kind-list'].x + 1)
    assert.ok(places['kind-list'].bottom <= places['.bars'].y + 1)
    const named = await names.getByRole('button').evaluateAll(all => all.map(el => el.scrollWidth <= el.clientWidth))
    assert.ok(named.length >= 6 && named.every(Boolean), 'every name fits its column')
    // The chosen one and the height are one bar.
    await names.getByRole('button', { name: /^Victoria/ }).click()
    const held = await box(view.locator('height-scale p')), like = await box(names.locator('[aria-pressed=true]'))
    assert.ok(Math.abs(held.y - like.y) < .6 && Math.abs(held.bottom - like.bottom) < .6 && Math.abs(held.right - like.x) < 1.5, JSON.stringify([held, like]))
    // In a window that was closed in between, a thin fall is no thinner than the first time.
    const thin = names.getByRole('button', { name: /^Upper Yosemite/ }), full = await base('lip')
    await thin.click()
    const width = await base('lip')
    assert.ok(width < .6 * full)
    await view.evaluate(async el => {
      el.app = 'foam'
      await el.updateComplete
      el.app = 'stacks'
      await el.updateComplete
    })
    await thin.click()
    assert.equal(await base('lip'), width)
    await view.evaluate(el => el.remove())
  } finally {
    await page.evaluate(() => document.querySelector('#stacks-test')?.remove())
    await page.setViewportSize(viewport)
  }
  console.log('Stacks taps, letters, bars, scale, kinds, real falls, folds, pushes that come round, reasons, jumps and sizes passed')
}
