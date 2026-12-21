import assert from 'node:assert/strict'

export async function addEffect(host, effect) {
  const picker = host.locator('rack-add face-picker')
  await picker.getByRole('combobox').click()
  await picker.locator(`[role="option"][data-id="${effect}"]`).click()
}

export async function checkRack(page) {
  await page.evaluate(() => {
    const { defaults } = window.model
    const bench = document.createElement('div')
    bench.id = 'rack-test'
    bench.style.cssText =
      'position:fixed;inset:0;background:#10191d;padding:8px;z-index:999;overflow:auto;color:white'
    const mixer = document.createElement('sound-mixer')
    const standalone = document.createElement('instrument-view')
    standalone.standalone = true
    standalone.app = 'falls'
    standalone.readTime = () => 2
    standalone.hidden = true
    standalone.style.maxWidth = '840px'
    mixer.style.cssText = 'height: min(800px,95vh)'
    let state = { ...defaults, effectChains: { Falls: [], Chant: [], Master: [], TapeA: [], TapeB: [] } }
    const apply = (patch) => {
      state = { ...state, ...patch }
      standalone.settings = standalone.base = mixer.settings = mixer.base = state
    }
    apply({})
    bench.addEventListener('tune', (e) => apply(e.detail))
    bench.append(mixer, standalone)
    document.body.append(bench)
  })
  const bench = page.locator('#rack-test')
  try {
    const mixer = bench.locator('sound-mixer')
    const strip = (id) => mixer.locator(`mix-strip[track="${id}"]`)
    const order = () => mixer.locator('rack-device').evaluateAll((els) => els.map((el) => el.dataset.device))
    const add = (effect) => addEffect(mixer, effect)
    const state = () => mixer.evaluate((el) => el.settings.effectChains)
    const before = await state()
    assert.equal(await mixer.locator('strip-eq').count(), 0)
    await strip('Chant').locator('.status').click()
    assert.equal(await strip('Chant').locator('.owner').getAttribute('aria-pressed'), 'true')
    await strip('Falls').locator('.mute').click()
    assert.equal(await strip('Chant').locator('.owner').getAttribute('aria-pressed'), 'true')
    await strip('Falls').locator('.owner').click()
    assert.deepEqual(await state(), before)
    assert.deepEqual(await order(), ['Source'])
    const picker = mixer.locator('rack-add face-picker')
    const trigger = picker.getByRole('combobox', { name: 'Add effect to Falls' })
    await trigger.click()
    for (const [id, face] of [['Glue','master-compressor'], ['EQ','eq-studio'], ['Tape','tape-studio']]) {
      await picker.locator(`[role="option"][data-id="${id}"]`).hover()
      await picker.locator('app-preview .screen[inert] ' + face).waitFor()
      assert.deepEqual(await state(), before, 'Browsing an insert must keep the rack intact')
    }
    await page.screenshot({path:'.cache/rack-add-preview.png'})
    await trigger.press('Escape')
    assert.equal(await picker.locator('app-preview').count(),0)
    assert.deepEqual(await order(), ['Source'])
    await trigger.press('ArrowDown')
    await trigger.press('g')
    await picker.locator('app-preview master-compressor').waitFor()
    await trigger.press('Enter')
    await add('EQ')
    await add('Tape')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape'])
    assert.equal(await mixer.locator('rack-add face-picker').count(), 0)
    await mixer.getByLabel('Position of Tape').press('Home')
    assert.deepEqual(await order(), ['Source', 'Tape', 'Glue', 'EQ'])
    const header = (key) => mixer.locator(`rack-device[data-device="${key}"] h3`)
    for (const key of ['Tape', 'Glue', 'EQ']) await header(key).dblclick()
    await header('Tape').dragTo(header('EQ'))
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape'])
    await mixer.getByRole('button', { name: 'Remove Glue compressor' }).click()
    assert.deepEqual(await order(), ['Source', 'EQ', 'Tape'])
    await mixer.locator('.chain-title').click()
    assert.equal(await mixer.locator('.editor').count(), 0)
    await strip('Master').locator('.owner').click()
    await add('EQ')
    await add('Converter')
    assert.deepEqual(await order(), ['Sound', 'EQ', 'Converter', 'Limiter'])
    await strip('TapeA').locator('.owner').click()
    await add('Tape')
    assert.deepEqual(await order(), ['Echo', 'Tape'])
    await strip('TapeB').locator('.owner').click()
    await add('Glue')
    assert.deepEqual(await order(), ['Reverb', 'Glue'])
    assert.deepEqual((await state()).Master, ['EQ', 'Converter'])
    await strip('Falls').locator('.owner').click()
    assert.deepEqual(await order(), ['Source', 'EQ', 'Tape'])
    await page.screenshot({ path: '.cache/strip-chain.png' })
    const app = bench.locator(':scope > instrument-view')
    await bench.evaluate((el) => {
      el.firstElementChild.style.display = 'none'
      el.lastElementChild.style.display = 'block'
      el.lastElementChild.hidden = false
    })
    await app.getByRole('button', { name: /Falls · Channel/ }).click()
    await addEffect(app, 'Glue')
    assert.deepEqual((await state()).Falls, ['EQ', 'Tape', 'Glue'])
    await app.locator('mix-strip').getByRole('button', { name: 'Mute Falls' }).click()
    assert.equal(await mixer.evaluate((el) => el.settings.audioMixFallsMute), 0)
    for (const width of [1024, 390, 320]) {
      await page.setViewportSize({ width, height: 830 })
      const bar = app.locator('mix-strip')
      const diff = await bar.evaluate((el) => el.scrollWidth - el.clientWidth)
      assert.ok(diff <= 2, `Horizontal strip overflow ${diff} at ${width}`)
      await bench.evaluate((el) => {
        el.scrollTop = 0
      })
      await page.screenshot({ path: `.cache/strip-app-${width}.png` })
    }
  } finally {
    await bench.evaluate((el) => el.remove())
    await page.setViewportSize({ width: 1200, height: 800 })
  }
}
