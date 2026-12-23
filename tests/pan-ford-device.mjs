import assert from 'node:assert/strict'
import { checkFaceplateParts } from './faceplate-parts.mjs'

export async function checkPanFord(page) {
  await checkFaceplateParts(page)
  const original = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.setViewportSize({ width: 1200, height: 900 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle } = window.model
    const el = document.createElement('pan-ford-studio')
    el.id = 'pan-ford-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(920px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.settings = { ...defaults, audioTempo: 96 }
    el.running = false
    el.pins = []
    el.changes = []
    el.notes = []
    el.cleared = el.reads = 0
    updateWindowStyle(el.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon' })
    el.addEventListener('tune', ({ detail }) => {
      el.changes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    el.addEventListener('instrument-note', ({ detail }) => el.notes.push(detail))
    el.addEventListener('clear-tail', () => el.cleared++)
    const wave = hz => Float32Array.from({ length: 8192 }, (_, i) => 0.3 * Math.sin(2 * Math.PI * hz * i / 48000))
    const traces = { deep: wave(55), reed: wave(165), tail: wave(55) }
    // Time moves only while the voice is read, like a real audio clock.
    el.readVoice = () => (el.reads++, el.off ? undefined
      : { time: el.reads / 20, rate: 48000, phase: 0.3, cycle: 6, points: [[3, 0]], traces, bloom: 0.1 })
    document.body.append(el)
  })
  const host = page.locator('#pan-ford-test')
  const glass = host.locator('ford-glass')
  const button = name => host.getByRole('button', { name, exact: true })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const last = () => host.evaluate(el => el.changes.at(-1))
  const field = id => glass.locator(`#${id}`).textContent()
  const picture = () => glass.locator('canvas').evaluate(canvas => canvas.toDataURL())
  try {
    // Opening the window writes nothing and explains the silence.
    await glass.getByRole('status').getByText('Audio off or paused').waitFor()
    assert.equal(await host.evaluate(el => el.changes.length), 0)
    assert.ok(await button('Note').isDisabled() && await button('Clear tail').isDisabled())
    assert.equal(await field('bar'), '– / 8')
    await page.waitForTimeout(150)
    const still = await picture()
    await page.waitForTimeout(150)
    assert.equal(await picture(), still, 'the display rests while nothing plays')

    // A first preset makes a silent instrument audible, a second keeps its level.
    const picker = host.getByRole('combobox', { name: 'PAN•FORD preset' })
    await picker.selectOption('Slow ford')
    assert.ok(await read('audioPanFord') > 0, 'the values a new scene starts with can be chosen')
    await host.evaluate(el => { el.settings = { ...el.settings, audioPanFord: 0 } })
    await picker.selectOption('Long wait')
    const level = await read('audioPanFord')
    assert.ok(level > 0)
    assert.equal(await read('audioPanFordTail'), 1)
    await host.evaluate(el => { el.settings = { ...el.settings, audioPanFord: 12 } })
    await picker.selectOption('Standing water')
    assert.equal(await read('audioPanFord'), 12)

    // Live readings come from the voice. Every control is reachable.
    await host.evaluate(el => { el.running = true })
    await page.waitForFunction(() => document.querySelector('#pan-ford-test').reads > 3)
    assert.equal(await field('bar'), '5 / 16')
    assert.equal(await field('cycle'), '7')
    assert.equal(await field('note'), 'D1')
    const moving = await picture()
    await page.waitForTimeout(200)
    assert.notEqual(await picture(), moving)
    const names = ['Level', 'Space', 'Root', 'Phrase', 'Pace', 'Entry', 'Silence', 'Late', 'Depth', 'Harmonics', 'Touch',
      'Length', 'Echoes', 'Decay', 'Drift', 'Rate', 'Pulse', 'Hum', 'Damping', 'Return beats', 'Return time']
    for (const name of names) assert.ok(await dial(name).count() >= 1, name)
    await dial('Phrase').press('Home')
    assert.deepEqual(await last(), { audioPanFordBars: 1 })
    await dial('Touch').press('End')
    assert.deepEqual(await last(), { audioPanFordTouch: 100 })
    await host.getByRole('combobox', { name: 'Interval', exact: true }).selectOption('Fourth above')
    assert.deepEqual(await last(), { audioPanFordInterval: 5 })

    await button('Note').click()
    assert.deepEqual(await host.evaluate(el => el.notes.splice(0).at(-1)), { note: 0, velocity: 1 })
    await button('Clear tail').click()
    assert.equal(await host.evaluate(el => el.cleared), 1)
    // Choosing a preset plays one note, since its first may be half a minute away.
    await picker.selectOption('Far bank')
    await page.waitForFunction(() => document.querySelector('#pan-ford-test').notes.length === 1)

    // Return belongs to Spring. Bar sync swaps beats for seconds.
    assert.ok(await dial('Return beats').isDisabled() && await dial('Return time').isDisabled())
    await button('Spring').click()
    assert.deepEqual(await last(), { audioPanFordTail: 1 })
    assert.ok(await dial('Return time').isDisabled())
    await dial('Return beats').press('Home')
    assert.deepEqual(await last(), { audioPanFordBeats: 0.25 })
    await button('Bar sync').click()
    await dial('Return time').press('Home')
    assert.deepEqual(await last(), { audioPanFordTime: 0.08 })

    // The tail may outlive its voice, and the window may outlive both.
    await host.evaluate(el => { el.off = true })
    await page.waitForTimeout(120)
    assert.equal(await field('cycle'), '–')
    await host.evaluate(el => { el.off = false; el.settings = { ...el.settings, audioMixPanFordMute: 1 } })
    await glass.getByRole('status').getByText('PAN•FORD muted').waitFor()
    assert.ok(await button('Note').isDisabled())
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixPanFordMute: 0 } })

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForTimeout(600)
    const calm = await picture()
    await page.waitForTimeout(700)
    assert.equal(await picture(), calm, 'reduced motion holds the waves and the water still')
    await page.emulateMedia({ reducedMotion: 'no-preference' })

    for (const width of [920, 640, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await host.evaluate(el => el.updateComplete)
      const wide = await host.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('article, header, knob-bay, .output')]
        .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className || node.localName))
      assert.deepEqual(wide, [], `overflow at ${width}`)
      const { width: across, height } = await glass.locator('canvas').boundingBox()
      assert.ok(across > 220 && Math.abs(across - height) < 1, `glass ${across} × ${height} at ${width}`)
    }
    const before = await host.evaluate(el => el.reads)
    await host.evaluate(el => { el.running = false })
    await page.waitForTimeout(200)
    assert.ok(await host.evaluate(el => el.reads) <= before + 6, 'a stopped window stops reading')
    console.log('PAN•FORD presets, dials, tail switches, live glass and four widths passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    if (original) await page.setViewportSize(original)
  }
}
