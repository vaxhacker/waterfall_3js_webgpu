import assert from 'node:assert/strict'

const groups = {
  Generator: { Phrase: ['Phrase', 'Root', 'Tempo'], Timing: ['Pace', 'First note', 'Silence', 'Late'] },
  Synthesis: { Tone: ['Harmonics', 'Depth', 'Touch', 'Length'] },
  Movement: { Movement: ['Pulse', 'Rate', 'Drift', 'Hum'] },
  Tail: { Body: ['Echoes', 'Space', 'Decay'], Returns: ['Every', 'Damping', 'Decay'] },
}

/** The PAN•FORD window with a made-up voice and a still for its waterfall. */
export async function checkPanFord(page) {
  const original = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle } = window.model
    const el = document.createElement('pan-ford-studio')
    el.id = 'pan-ford-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(1100px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    Object.assign(el, { settings: { ...defaults, audioTempo: 96 }, running: false, playing: true, pins: [], changes: [], heard: [], reads: 0 })
    updateWindowStyle(el.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon' })
    el.addEventListener('tune', ({ detail }) => {
      el.changes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    el.addEventListener('map-lfo', ({ detail: { key, bit } }) => {
      const { settings: s } = el
      el.settings = { ...s, routes: { ...s.routes, [key]: (s.routes[key] ?? 0) ^ bit } }
    })
    el.addEventListener('pin-setting', ({ detail }) => { el.pins = [...el.pins, detail] })
    for (const name of ['instrument-note', 'begin-voice', 'wake-voice', 'clear-tail', 'toggle-playback', 'open-mixer', 'play-tour', 'recipe-applied', 'map-lfo', 'route-amount']) {
      el.addEventListener(name, ({ detail }) => el.heard.push([name, detail?.name ?? detail ?? null]))
    }
    const wave = hz => Float32Array.from({ length: 8192 }, (_, i) => 0.3 * Math.sin(2 * Math.PI * hz * i / 48000))
    const traces = { deep: wave(37), reed: wave(110), tail: wave(37) }
    // Time moves only while the voice is read, like a real audio clock.
    el.readVoice = () => (el.reads++, el.off ? undefined
      : { time: el.reads / 20, rate: 48000, phase: 0.3, cycle: 6, points: [[123.5, Math.floor(el.reads / 40) * 2]], sounding: !el.gap, sent: 0, traces, note: 0 })
    document.body.append(el)
  })
  const host = page.locator('#pan-ford-test'), glass = host.locator('phrase-glass'), strip = host.locator('.strip')
  const button = name => host.getByRole('button', { name, exact: true })
  const face = name => strip.getByRole('slider', { name, exact: true }).first()
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const last = () => host.evaluate(el => el.changes.at(-1))
  const heard = name => host.evaluate((el, name) => el.heard.splice(0).filter(([n]) => n === name).map(([, d]) => d), name)
  const field = id => glass.locator(`#${id}`).textContent()
  const picture = () => glass.locator('#phrase').evaluate(canvas => canvas.toDataURL())
  const shown = () => host.locator('article').getAttribute('data-strip')
  /** Nothing in the console may reach over the picture or out of the window. */
  const contained = async where => {
    const out = await host.evaluate(el => {
      const root = el.shadowRoot, box = root.querySelector('.strip').getBoundingClientRect(), found = []
      const visit = node => {
        for (const child of node.querySelectorAll('*')) {
          const r = child.getBoundingClientRect()
          if (r.width && r.height && !child.closest('.lanes,svg') && (r.top < box.top - 1 || r.left < -1 || r.right > innerWidth + 1)) found.push(child.className || child.localName)
          if (child.shadowRoot) visit(child.shadowRoot)
        }
      }
      visit(root.querySelector('.strip'))
      const wide = root.querySelector('article')
      return wide.scrollWidth > wide.clientWidth + 1 ? [...found, 'article'] : found
    })
    assert.deepEqual(out, [], where)
  }
  const drag = async (target, dx, dy) => {
    const { x, y, width, height } = await target.boundingBox()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2 + dx / 2, y + height / 2 + dy / 2, { steps: 4 })
    await page.mouse.move(x + width / 2 + dx, y + height / 2 + dy, { steps: 4 })
    await page.mouse.up()
  }
  try {
    // Opening the window writes nothing and explains the silence.
    await glass.getByRole('status').getByText('Audio off or paused').waitFor()
    assert.equal(await host.evaluate(el => el.changes.length), 0)
    const pluck = host.locator('.trigger')
    // From silence the one switch raises the level, turns the water off and
    // asks for sound. A second press puts both back.
    await host.evaluate(el => { el.settings = { ...el.settings, audioPanFord: 0 } })
    await glass.getByRole('button', { name: 'Turn on' }).click()
    assert.ok(await read('audioPanFord') > 0 && await read('audioMixPanFordSolo') === 1)
    assert.deepEqual(await heard('wake-voice'), ['PanFord'])
    await host.evaluate(el => { el.running = true })
    await glass.getByRole('button', { name: 'Water', exact: true }).click()
    assert.equal(await read('audioMixPanFordSolo'), 0)
    await glass.getByRole('button', { name: 'On', exact: true }).click()
    assert.equal(await read('audioPanFord'), 0)
    // A scene that already has the bass keeps its water.
    await host.evaluate(el => { el.running = false; el.settings = { ...el.settings, audioPanFord: 40 } })
    await glass.getByRole('button', { name: 'Turn on' }).click()
    assert.deepEqual([await read('audioPanFord'), await read('audioMixPanFordSolo')], [40, 0])
    await host.evaluate(el => { el.changes.length = el.heard.length = 0 })
    assert.ok(await pluck.isDisabled())
    assert.equal(await field('bar'), '––')
    await page.waitForTimeout(150)
    const still = await picture()
    await page.waitForTimeout(150)
    assert.equal(await picture(), still, 'the display rests while nothing plays')
    const company = JSON.parse(await (await import('node:fs/promises')).readFile('src/brand.json', 'utf8')).company
    assert.ok(await host.getByRole('img', { name: company }).isVisible())

    // A first preset makes a silent instrument audible, a second keeps its level.
    await host.evaluate(el => { el.running = true })
    await host.evaluate(el => { el.settings = { ...el.settings, audioPanFord: 0 } })
    await host.locator('[data-opens=Presets]').click()
    const presets = host.locator('preset-strip')
    await presets.getByRole('button', { name: 'Slow ford preset' }).click()
    assert.ok(await read('audioPanFord') > 0, 'the values a new scene starts with can be chosen')
    await page.waitForFunction(() => document.querySelector('#pan-ford-test').heard.some(([n]) => n === 'begin-voice'))
    assert.equal(await shown(), 'Presets', 'the prints stay for another try')
    assert.equal(await presets.locator('[aria-pressed=true]').count(), 1)
    await host.evaluate(el => { el.settings = { ...el.settings, audioPanFord: 12 } })
    await presets.getByRole('button', { name: 'Standing water preset' }).click()
    assert.equal(await read('audioPanFord'), 12)
    assert.ok(await read('audioPanFordHum') > 0)
    await contained('presets')
    await button('Tour').click()
    await host.evaluate(el => { el.heard.length = 0 })
    await button('Play Sounding Line').click()
    assert.deepEqual(await heard('play-tour'), ['Sounding Line'])
    await page.keyboard.press('Escape')
    assert.equal(await shown(), 'Home')
    await button('Next preset').click()
    assert.equal(await host.locator('.chosen b').textContent(), 'Far bank')
    await button('Previous preset').click()
    await host.locator('[data-opens=Presets]').click()
    await presets.getByRole('button', { name: 'Slow ford preset' }).click()
    await host.locator('[data-opens=Presets]').click()

    // The hand key plays the root, and is named for it.
    await page.waitForTimeout(200)
    await host.evaluate(el => { el.heard.length = 0 })
    assert.equal(await pluck.getAttribute('aria-label'), 'Play a low B')
    await pluck.click()
    assert.deepEqual(await heard('instrument-note'), [{ note: 0, velocity: 1 }])

    // Root is heard at once: a sounding note bends, a gap gets a note.
    for (const [gap, notes] of [[false, 0], [true, 1]]) {
      await host.evaluate((el, gap) => { el.gap = gap; el.tune({ audioPanFordRoot: gap ? 2 : 3 }) }, gap)
      await page.waitForTimeout(120)
      assert.equal((await heard('instrument-note')).length, notes)
    }

    // Live readings come from the voice.
    assert.equal(await field('bar'), '04')
    assert.equal(await field('bars'), '12')
    assert.match(await field('note'), /^B2 +123\.5 Hz$/)
    const moving = await picture()
    await page.waitForTimeout(250)
    assert.notEqual(await picture(), moving)

    // Every group and page opens in the console, every control answers.
    await host.evaluate(el => { el.settings = { ...el.settings, audioPanFordTail: 1, audioPanFordSync: 1 } })
    for (const [group, pages] of Object.entries(groups)) {
      await button(group).click()
      assert.equal(await shown(), group)
      for (const [i, [name, labels]] of Object.entries(pages).entries()) {
        if (i) await button(name).click()
        await contained(`${group}, ${name}`)
        for (const label of labels) {
          const control = face(label), key = await control.getAttribute('data-setting')
          const before = await read(key)
          await control.press(before > (await control.evaluate(el => (Number(el.min) + Number(el.max)) / 2)) ? 'Home' : 'End')
          assert.notEqual(await read(key), before, `${label} by keyboard`)
          const turned = await read(key), low = await control.evaluate(el => el.valueAsNumber <= Number(el.min))
          await drag(control, low ? 60 : -60, low ? -60 : 60)
          assert.notEqual(await read(key), turned, `${label} by dragging`)
          const mapping = host.locator('mapping-line')
          assert.ok(await mapping.isVisible(), `${label} shows what moves it`)
          if (await mapping.locator('.keep').count()) assert.equal(await mapping.evaluate(el => el.param), key)
        }
      }
      await page.keyboard.press('Escape')
      assert.equal(await shown(), 'Home', `Escape leaves ${group}`)
      assert.equal(await host.evaluate(el => el.shadowRoot.activeElement?.dataset.opens), group, 'the keyboard is back on the heading')
    }

    // Choices step or press in place.
    await button('Generator').click()
    const figure = await read('audioPanFordInterval')
    await button('Previous Figure').click()
    assert.equal(await read('audioPanFordInterval'), figure - 1)
    await button('Next Figure').click()
    assert.equal(await read('audioPanFordInterval'), figure)
    await button('Generator').click()
    assert.equal(await shown(), 'Home', 'the same heading goes back')
    await button('24').click()
    assert.deepEqual(await last(), { audioPanFordBars: 24 })
    await button('12').click()
    assert.equal(await shown(), 'Home')
    await button('Tail').click()
    await button('Returns').click()
    await button('Free').click()
    assert.deepEqual(await last(), { audioPanFordSync: 0 })
    assert.equal(await face('Every').getAttribute('data-setting'), 'audioPanFordTime')
    await button('Clear').click()
    assert.deepEqual(await heard('clear-tail'), [null])
    await page.keyboard.press('Escape')

    // A press opens the mapping. The amount takes the place of the controls.
    await face('Depth').click()
    const line = host.locator('mapping-line')
    assert.equal(await shown(), 'Synthesis')
    await line.locator('[data-bit="1"]').click()
    assert.deepEqual(await heard('map-lfo'), [{ key: 'audioPanFordDepth', bit: 1 }])
    await line.locator('.depth').click()
    await contained('the amount')
    assert.equal(await strip.locator('setting-face').count(), 0)
    await line.locator('#amt').press('Home')
    assert.deepEqual(await heard('route-amount'), [{ key: 'audioPanFordDepth', bit: 1, amount: -1 }])
    await page.keyboard.press('Escape')
    assert.equal(await shown(), 'Synthesis', 'Escape first closes the amount')
    assert.equal(await strip.locator('setting-face').count(), 4)
    await line.locator('[data-bit="16"]').click({ button: 'right' })
    await line.locator('.lanes button').nth(1).click()
    assert.equal((await heard('route-amount')).at(-1).lane, 1)
    await contained('the sidechain inputs')
    await line.locator('.keep').click()
    assert.deepEqual(await host.evaluate(el => el.pins), ['audioPanFordDepth'])
    assert.equal(await line.locator('.keep').getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    assert.equal(await shown(), 'Home')

    // The handles on the glass move the first note, its depth and the tail.
    const entry = await read('audioPanFordEntry'), depth = await read('audioPanFordDepth'), decay = await read('audioPanFordTailDecay')
    await drag(glass.locator('#anchor'), 90, -30)
    assert.ok(await read('audioPanFordEntry') > entry && await read('audioPanFordDepth') !== depth)
    await drag(glass.locator('#tail'), 60, 0)
    assert.ok(await read('audioPanFordTailDecay') > decay)
    await page.keyboard.press('Escape')
    await glass.getByRole('button', { name: 'Pause the scene' }).click()
    assert.deepEqual(await heard('toggle-playback'), [null])
    await button('Generator').click()
    await glass.locator('#phrase').click({ position: { x: 60, y: 120 } })
    assert.equal(await shown(), 'Home', 'open water goes back')

    // Views and the mixer open in the same place.
    await button('Lines on the glass').click()
    await contained('views')
    const lines = host.locator('choice-list')
    const whole = await picture()
    await lines.getByRole('button', { name: 'Water', exact: true }).click()
    assert.notEqual(await picture(), whole)
    await lines.getByRole('button', { name: 'Full mix' }).click()
    await button('Level and sends').click()
    await contained('mixer')
    await button('Mute').click()
    assert.deepEqual(await last(), { audioMixPanFordMute: 1 })
    await glass.getByRole('status').getByText('PAN•FORD muted').waitFor()
    assert.ok(await pluck.count() === 0)
    await button('Mute').click()
    await button('Solo').click()
    assert.deepEqual(await last(), { audioMixPanFordSolo: 1 })
    await button('Open Mixer').click()
    assert.deepEqual(await heard('open-mixer'), ['audioMixPanFordDry'])
    await button('Sends').click()
    await face('Send A').press('End')
    assert.ok('audioMixPanFordTapeA' in await last())
    await button('Level and sends').click()

    // A search finds the control of every setting of the window.
    const keys = await host.evaluate(el => Object.keys(el.settings).filter(k => k.startsWith('audioPanFord')))
    for (const key of keys) {
      const found = await host.evaluate(async (el, key) => {
        el.openSetting(key)
        await el.updateComplete
        const look = root => [...root.querySelectorAll('*')].some(n => n.dataset?.setting === key || n.shadowRoot && look(n.shadowRoot))
        return look(el.shadowRoot.querySelector('.strip'))
      }, key)
      const swapped = { audioPanFordBeats: 'audioPanFordSync', audioPanFordTime: 'audioPanFordSync' }[key]
      assert.ok(found || swapped, `${key} has a control`)
    }
    await page.keyboard.press('Escape')
    await host.evaluate(el => el.show(undefined))

    // The tail may outlive its voice, and the window may outlive both.
    await host.evaluate(el => { el.off = true })
    await page.waitForTimeout(150)
    assert.equal(await field('bar'), '––')
    await host.evaluate(el => { el.off = false })

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForTimeout(600)
    const reads = await host.evaluate(el => el.reads)
    await page.waitForTimeout(700)
    assert.ok(await host.evaluate(el => el.reads) - reads <= 3, 'reduced motion draws twice a second')
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    for (const width of [1100, 900, 640, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      for (const open of [undefined, ...Object.keys(groups), 'Mixer', 'Presets', 'Views']) {
        await host.evaluate((el, open) => { el.show(open); return el.updateComplete }, open)
        await contained(`${open ?? 'closed'} at ${width}`)
      }
      await host.evaluate(el => el.show(undefined))
      const over = await host.evaluate(el => {
        const [name, plate, bank] = ['.name', 'maker-plate', '.bank'].map(q => el.shadowRoot.querySelector(q).getBoundingClientRect())
        return plate.left < name.right - 1 || plate.right > bank.left + 1 || !plate.width
      })
      assert.ok(!over, `the company plate has its own place at ${width}`)
    }
    const before = await host.evaluate(el => el.reads)
    await host.evaluate(el => { el.running = false })
    await page.waitForTimeout(200)
    assert.ok(await host.evaluate(el => el.reads) <= before + 6, 'a stopped window stops reading')
    console.log('PAN•FORD presets, every page and control, mapping, handles, views, mixer, search and five widths passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    if (original) await page.setViewportSize(original)
  }
}

if (process.argv[1]?.endsWith('pan-ford-device.mjs')) {
  const { build } = await import('esbuild'), { chromium } = await import('playwright-core'), { litStyles } = await import('../build/styles.mjs')
  const { outputFiles } = await build({
    stdin: { resolveDir: '.', contents: `import './src/ui/pan-ford'; import { defaults, palette } from './src/sim/settings'
      import { updateWindowStyle } from './src/ui/window-theme'; window.model = { defaults, palette, updateWindowStyle }` },
    bundle: true, write: false, format: 'iife', target: 'es2022', plugins: [litStyles],
    loader: { '.wasm': 'binary', '.bin': 'binary', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.woff2': 'dataurl', '.wav': 'dataurl', '.svg': 'dataurl' },
  })
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage(), errors = []
    page.setDefaultTimeout(8000)
    page.on('pageerror', error => errors.push(error.message))
    await page.setContent('<!doctype html><body style="margin:0">')
    await page.addScriptTag({ content: outputFiles[0].text })
    await checkPanFord(page)
    assert.deepEqual(errors, [])
  } finally { await browser.close() }
}
