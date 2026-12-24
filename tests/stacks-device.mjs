import assert from 'node:assert/strict'

/** Stacks in its window: the one step that brings the surges, taps and drags
 * along the lip, the letters as a slider, the bars, the scale and a phone. */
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
  const drag = async (from, to) => {
    await page.mouse.move(...from)
    await page.mouse.down()
    await page.mouse.move(...to, { steps: 12 })
    await page.mouse.up()
  }
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'stacks-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;height:650px;z-index:9999'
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
    // Opening it changes nothing. One button brings the whole look, in one edit.
    const start = role('button', 'Start the surges')
    await start.waitFor()
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.deepEqual(await view.evaluate(el => el.prepared.map(patch => patch.realSurges)), [1], 'the button is made ready once')
    assert.equal(await view.evaluate(el => el.glasses), 1, 'one live picture for the falls and the letters')
    assert.equal(await view.locator('lip-launcher').count(), 0)
    await start.click()
    const edits = await view.evaluate(el => el.edits.splice(0))
    assert.equal(edits.length, 1, 'one step for Undo')
    assert.equal(edits[0].realSurges, 1)
    assert.equal(edits[0].realHeight, 60)
    assert.equal(await start.count(), 0)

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
    assert.equal(await role('slider', 'Height').getAttribute('aria-valuetext'), `${await base('realHeight')} m`)

    // Under 9 m a line of words takes room from the scale. The hand never slips.
    await patch({ realHeight: 30 })
    const { x, y } = await box(height), seen = []
    await page.mouse.move(x + 30, y + 16)
    await page.mouse.down()
    for (let i = 1; i <= 60; i++) {
      await page.mouse.move(x + 30, y + 16 + 3 * Math.min(i, 60 - i))
      seen.push(await base('realHeight'))
    }
    await page.mouse.up()
    assert.ok(Math.min(...seen) < 9, `down to ${Math.min(...seen)} m`)
    assert.ok(seen.every((m, i) => !i || Math.abs(Math.log2(m / seen[i - 1])) < .25), seen.join(' '))
    assert.ok(Math.abs(seen.at(-1) - 30) <= 1, `back at ${seen.at(-1)} m`)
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
    const strokes = () => view.locator('surge-bar path').last().evaluate(el => el.getAttribute('d').split('M').length - 1)
    assert.equal(await strokes(), 12)
    await role('slider', 'Surge pace').press('Shift+ArrowRight')
    assert.ok(await base('surgeRate') > 1.2)
    assert.ok(await strokes() > 13)

    // Where nothing can come down it says why, and mends it.
    await patch({ freeze: 100 })
    assert.equal(await view.locator('.stop output').textContent(), 'The falls are frozen.')
    await role('button', 'Thaw them').click()
    assert.equal(await base('freeze'), 0)
    assert.equal(await view.locator('.stop').count(), 0)

    // On a low screen the falls give way and the controls stay whole.
    const controls = async () => ({ word: (await box(view.locator('surge-word'))).height, foot: (await box(view.locator('footer'))).height, falls: (await box(view.locator('.free'))).height })
    const roomy = await controls()
    await view.evaluate(el => { el.style.height = '480px' })
    const low = await controls()
    assert.deepEqual([low.word, low.foot], [roomy.word, roomy.foot])
    assert.ok(low.falls > 200 && low.falls < roomy.falls)
    await view.evaluate(el => { el.style.width = '360px' })
    const narrow = await view.evaluate(el => {
      const studio = el.shadowRoot.querySelector('stacks-studio').shadowRoot.querySelector('article')
      return [studio.scrollWidth <= studio.clientWidth, studio.scrollHeight <= studio.clientHeight]
    })
    assert.deepEqual(narrow, [true, true], 'nothing hangs over at phone width')
    await view.evaluate(el => el.remove())
  } finally {
    await page.evaluate(() => document.querySelector('#stacks-test')?.remove())
    await page.setViewportSize(viewport)
  }
  console.log('Stacks taps, letters, bars, scale, reasons and sizes passed')
}
