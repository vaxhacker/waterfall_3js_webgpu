import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

/** Every setting of the window, group by group, by the name on the page. */
const groups = {
  Notes: { knobs: { Pitch: 'audioPanFordRoot', 'Length of loop': 'audioPanFordBars', 'Notes per loop': 'audioPanFordNotes',
    'First note': 'audioPanFordEntry', 'Silence at end': 'audioPanFordRest', 'Behind the beat': 'audioPanFordLate' },
    others: ['audioPanFordInterval'] },
  Tone: { knobs: { Depth: 'audioPanFordDepth', Overtones: 'audioPanFordHarmonics', 'Note length': 'audioPanFordLength', Attack: 'audioPanFordTouch' } },
  Movement: { knobs: { Pulse: 'audioPanFordPulse', 'Pulse speed': 'audioPanFordRate', Drift: 'audioPanFordDrift', 'Background hum': 'audioPanFordHum' } },
  Echo: { knobs: { 'Fade time': 'audioPanFordTailDecay', Amount: 'audioPanFordSpace', 'Notes with echo': 'audioPanFordEcho', Darkness: 'audioPanFordDamp',
    'Repeat in seconds': 'audioPanFordTime', 'Repeat in beats': 'audioPanFordBeats' }, others: ['audioPanFordTail', 'audioPanFordSync'] },
  Output: { knobs: { Volume: 'audioPanFord', Fader: 'audioMixPanFordDry', 'Send A': 'audioMixPanFordTapeA', 'Send B': 'audioMixPanFordTapeB' },
    others: ['audioMixPanFordMute', 'audioMixPanFordSolo'] },
}

/** The PAN•FORD window with a made-up voice and a still for its waterfall. */
export async function checkPanFord(page) {
  const original = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle } = window.model
    const el = document.createElement('pan-ford-studio')
    el.id = 'pan-ford-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(1280px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    Object.assign(el, { settings: { ...defaults, audioTempo: 96 }, running: false, pins: [], changes: [], holds: [], heard: [], reads: 0, scene: {} })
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
    el.addEventListener('hold-setting', ({ detail: { key, hold } }) => el.holds.push([key, hold.value ?? null]))
    for (const name of ['instrument-note', 'begin-voice', 'wake-voice', 'clear-tail', 'recipe-applied', 'map-lfo', 'route-amount']) {
      el.addEventListener(name, ({ detail }) => el.heard.push([name, detail?.name ?? detail ?? null]))
    }
    const wave = hz => Float32Array.from({ length: 8192 }, (_, i) => 0.3 * Math.sin(2 * Math.PI * hz * i / 48000))
    const traces = { deep: wave(37), reed: wave(110) }
    // Time moves only while the voice is read, like a real audio clock.
    el.readVoice = () => (el.reads++, el.off ? undefined
      : { time: el.reads / 20, rate: 48000, phase: 0.3, cycle: 6, points: [[123.5, Math.floor(el.reads / 40) * 2]], sounding: !el.gap, sent: 0, traces, note: 0 })
    document.body.append(el)
  })
  const host = page.locator('#pan-ford-test'), glass = host.locator('phrase-glass'), line = host.locator('[data-param="audioPanFordDepth"] parameter-routes')
  const button = name => host.getByRole('button', { name, exact: true })
  const group = name => host.getByRole('region', { name, exact: true })
  const knob = (where, name) => group(where).getByRole('slider', { name, exact: true })
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const put = patch => host.evaluate((el, patch) => { el.settings = { ...el.settings, ...patch }; return el.updateComplete }, patch)
  const last = () => host.evaluate(el => el.changes.at(-1))
  const heard = name => host.evaluate((el, name) => el.heard.splice(0).filter(([n]) => n === name).map(([, d]) => d), name)
  const field = id => glass.locator(`#${id}`).textContent()
  const picture = () => glass.locator('#phrase').evaluate(canvas => canvas.toDataURL())
  /** Nothing leaves its group, covers another control or runs out of the window. */
  const contained = async where => {
    const out = await host.evaluate(el => {
      const root = el.shadowRoot, found = [], box = e => e.getBoundingClientRect()
      const apart = (a, b) => a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1
      const words = [...root.querySelectorAll('.cell')].flatMap(cell => {
        if (cell.hasAttribute('data-rest') && !cell.getClientRects().length) return []
        const inside = [...cell.querySelectorAll('beat-strip,setting-face,.read span,precise-value,.transpose,.tag,key-rack,choice-wheel,button')]
        return inside.map(e => ({ cell: cell.dataset.cell ?? 'stop', box: box(e), group: box(cell.closest('section')) }))
      })
      for (const { cell, box: a, group } of words) if (a.left < group.left - 1 || a.right > group.right + 1 || a.bottom > group.bottom + 1) found.push(`${cell} leaves its group`)
      for (const [i, a] of words.entries()) for (const b of words.slice(i + 1)) if (a.cell !== b.cell && !apart(a.box, b.box)) found.push(`${a.cell} over ${b.cell}`)
      const wide = root.querySelector('article')
      if (wide.scrollWidth > wide.clientWidth + 1) found.push('article')
      return [...new Set(found)]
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
    assert.equal(await host.locator('.trigger,.strike,[data-setting="audioTempo"]').count(), 0)
    assert.equal(await host.getByRole('button', {name: /^Play [A-G]/}).count(), 0)
    // From silence the one switch raises the volume and asks for sound. Every
    // other sound keeps playing.
    await put({ audioPanFord: 0 })
    await glass.getByRole('button', { name: 'Turn on' }).click()
    const usual = await read('audioPanFord')
    assert.ok(usual > 0)
    assert.equal(await host.evaluate(el => el.changes.some(c => Object.keys(c).some(k => k.endsWith('Solo')))), false)
    assert.deepEqual(await heard('wake-voice'), ['PanFord'])
    await host.evaluate(el => { el.running = true })
    await glass.getByRole('button', { name: 'Turn off' }).click()
    assert.equal(await read('audioPanFord'), 0)
    // Off and on again keeps the volume.
    await put({ audioPanFord: 30 })
    await glass.getByRole('button', { name: 'Turn off' }).click()
    await glass.getByRole('button', { name: 'Turn on' }).click()
    assert.equal(await read('audioPanFord'), 30)
    await put({ audioPanFord: 0 })
    await glass.getByRole('button', { name: 'Turn on' }).click()
    assert.equal(await read('audioPanFord'), usual)
    // A scene that already has the bass keeps its volume and leaves the solo group untouched.
    await host.evaluate(el => { el.running = false })
    await put({ audioPanFord: 40 })
    await glass.getByRole('button', { name: 'Turn on' }).click()
    assert.deepEqual([await read('audioPanFord'), await read('audioMixPanFordSolo')], [40, 0])
    const locked = { audioMixFallsSolo: 1, audioMixPanFordMute: 1, audioMixPanFordDry: -60, audioTapeASolo: 1 }
    const saved = Object.fromEntries(await Promise.all(Object.keys(locked).map(async k => [k, await read(k)])))
    await put({ ...locked, audioPanFord: 0 })
    await glass.getByRole('button', { name: 'Turn on' }).click()
    assert.ok(await read('audioPanFord') > 0)
    assert.equal(await read('audioMixPanFordSolo'), 0)
    for (const [key, value] of Object.entries(locked)) assert.equal(await read(key), value, key)
    await put({ ...saved, audioPanFord: 40 })
    await host.evaluate(el => { el.changes.length = el.heard.length = 0 })
    assert.equal(await field('bar'), '––')
    await page.waitForTimeout(150)
    const still = await picture()
    await page.waitForTimeout(150)
    assert.equal(await picture(), still, 'the display rests while nothing plays')
    const company = JSON.parse(await (await import('node:fs/promises')).readFile('src/brand.json', 'utf8')).company
    assert.ok(await host.getByRole('img', { name: company }).isVisible())

    // Every setting is on the page at once, and the page fits a 900 pixel screen under its title.
    const keys = Object.values(groups).flatMap(({ knobs, others = [] }) => [...Object.values(knobs), ...others])
    const ford = await host.evaluate(el => Object.keys(el.settings).filter(k => k.startsWith('audioPanFord')))
    assert.deepEqual(ford.filter(key => !keys.includes(key)), ['audioPanFordStrike'], 'a setting without a control')
    const shown = await host.evaluate(el => [...el.shadowRoot.querySelectorAll('[data-cell]')].filter(c => c.checkVisibility()).flatMap(c => c.dataset.cell.split(' ')))
    assert.deepEqual(shown.toSorted(), keys.toSorted())
    assert.ok(await host.evaluate(el => el.scrollHeight) <= 836, 'no scrolling')
    await contained('the page')

    // A first preset makes a silent instrument audible, a second keeps its volume.
    await host.evaluate(el => { el.running = true })
    await put({ audioPanFord: 0 })
    const presets = host.getByRole('group', { name: 'Preset' })
    assert.equal(await presets.getByRole('button').count(), 5)
    await presets.getByRole('button', { name: 'Slow ford' }).click()
    assert.ok(await read('audioPanFord') > 0, 'the values a new scene starts with can be chosen')
    assert.ok((await heard('begin-voice')).length)
    assert.equal(await presets.locator('[aria-pressed=true]').count(), 1)
    await put({ audioPanFord: 12 })
    await presets.getByRole('button', { name: 'Standing water' }).click()
    assert.equal(await read('audioPanFord'), 12)
    assert.ok(await read('audioPanFordHum') > 10)
    assert.equal(await presets.locator('[aria-pressed=true]').textContent(), 'Standing water')
    await presets.getByRole('button', { name: 'Slow ford' }).click()

    // Editing pitch changes the next scheduled note without playing a test tone.
    await host.evaluate(el => { el.heard.length = 0 })
    for (const gap of [false, true]) {
      await host.evaluate((el, gap) => { el.gap = gap; el.tune({ audioPanFordRoot: gap ? 2 : 3 }) }, gap)
      await page.waitForTimeout(120)
      assert.deepEqual(await heard('instrument-note'), [])
    }

    // Live readings come from the voice.
    assert.equal(await field('bar'), '04')
    assert.equal(await field('bars'), '12')
    assert.match(await field('note'), /^B2 +123\.5 Hz$/)
    const moving = await picture()
    await page.waitForTimeout(250)
    assert.notEqual(await picture(), moving)

    // Every knob answers the keyboard and a drag, and the last one is remembered.
    // Nothing on the page moves while it does.
    const places = () => host.evaluate(el => [...el.shadowRoot.querySelectorAll('.cell')].map(c => { const { x, y } = c.getBoundingClientRect(); return [x, y].map(Math.round).join() }).join(' '))
    const before = await places()
    for (const [name, { knobs }] of Object.entries(groups)) for (const [label, key] of Object.entries(knobs)) {
      await put({ audioPanFordTail: 1, audioPanFordSync: key === 'audioPanFordTime' ? 0 : 1 })
      const control = knob(name, label), was = await read(key)
      assert.equal(await control.getAttribute('data-setting'), key)
      await control.press(was > (await control.evaluate(el => (Number(el.min) + Number(el.max)) / 2)) ? 'Home' : 'End')
      assert.notEqual(await read(key), was, `${label} by keyboard`)
      const turned = await read(key), low = await control.evaluate(el => el.valueAsNumber <= Number(el.min))
      if (key === 'audioPanFordBeats') await drag(control, low ? 40 : -40, 0)
      else await drag(control, 0, low ? -60 : 60)
      assert.notEqual(await read(key), turned, `${label} by dragging`)
      assert.equal(await host.evaluate(el => el.picked), key)
    }
    assert.equal(await places(), before, 'the controls keep their places')

    // A cut can keep all the same numbers and an echo mode can make
    // the same cell inert. In both cases drop the captured drag.
    for (const [group, label, key, saved, live] of [
      ['Tone', 'Depth', 'audioPanFordDepth', 20, 75],
      ['Echo', 'Repeat in seconds', 'audioPanFordTime', 1, 3],
    ]) {
      await host.evaluate((el, { key, saved, live }) => {
        el.base = { ...el.settings, audioPanFordTail: 1, audioPanFordSync: 0, [key]: saved }
        el.settings = { ...el.base, [key]: live }
        el.holds.length = el.changes.length = 0
        return el.updateComplete
      }, { key, saved, live })
      const area = await knob(group, label).boundingBox()
      const x = area.x + area.width / 2, y = area.y + area.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      try {
        assert.deepEqual(await host.evaluate(el => el.holds), [[key, saved]], 'a knob starts at the written value')
        await host.evaluate((el, key) => {
          if (key === 'audioPanFordDepth') el.scene = {}
          else el.settings = { ...el.settings, audioPanFordSync: 1 }
          return el.updateComplete
        }, key)
        assert.deepEqual(await host.evaluate(el => el.holds), [[key, saved], [key, null]], 'release before the finger rises')
        await page.mouse.move(x, y - 40, { steps: 4 })
      } finally {
        await page.mouse.up()
      }
      assert.deepEqual(await host.evaluate(el => el.changes), [], 'no stale turn after a mode or visit change')
      await host.evaluate(el => { el.base = undefined })
    }

    // Choices step or press in place. What does not apply is dimmed in place.
    await put({ audioPanFordInterval: 3, audioPanFordTail: 0 })
    await button('Previous Pattern').click()
    assert.equal(await read('audioPanFordInterval'), 2)
    await button('Next Pattern').click()
    assert.equal(await read('audioPanFordInterval'), 3)
    const dimmed = () => host.evaluate(el => [...el.shadowRoot.querySelectorAll('[data-off]')].map(c => c.dataset.cell))
    assert.deepEqual(await dimmed(), ['audioPanFordSync', 'audioPanFordTime', 'audioPanFordBeats'])
    await group('Echo').getByRole('button', { name: 'Spring', exact: true }).click()
    assert.deepEqual(await last(), { audioPanFordTail: 1 })
    assert.deepEqual(await dimmed(), ['audioPanFordTime'])
    await group('Echo').getByRole('button', { name: 'Seconds', exact: true }).click()
    assert.deepEqual(await last(), { audioPanFordSync: 0 })
    assert.deepEqual(await dimmed(), ['audioPanFordBeats'])
    assert.equal(await places(), before)
    await button('Stop echo').click()
    assert.deepEqual(await heard('clear-tail'), [null])
    await button('Mute').click()
    assert.deepEqual(await last(), { audioMixPanFordMute: 1 })
    await glass.getByRole('status').getByText('PAN•FORD muted').waitFor()
    await button('Mute').click()
    await button('Solo').click()
    assert.deepEqual(await last(), { audioMixPanFordSolo: 1 })
    assert.equal(await button('Solo').getAttribute('data-tip'), 'Hear only PAN•FORD.')
    await button('Solo').click()

    // Routing lives on the back. Switching faces leaves the sound alone.
    await knob('Tone', 'Depth').click()
    const unchanged = await host.evaluate(el => el.settings)
    await button('Routing').click()
    assert.deepEqual(await host.evaluate(el => el.settings), unchanged)
    assert.equal(await host.locator('[data-param="audioPanFordStrike"]').count(), 0)
    assert.equal(await host.locator('[data-selected]').first().getAttribute('data-param'), 'audioPanFordDepth')
    const onBack = await places()
    await line.locator('[data-bit="1"]').click()
    assert.deepEqual(await heard('map-lfo'), [{ key: 'audioPanFordDepth', bit: 1 }])
    await line.locator('[data-bit="1"]').click({ button: 'right' })
    assert.equal(await places(), onBack, 'the popup moves no control')
    await line.locator('#amt').press('Home')
    assert.deepEqual(await heard('route-amount'), [{ key: 'audioPanFordDepth', bit: 1, amount: -1 }])
    await page.keyboard.press('Escape')
    assert.equal(await line.locator('#amt').count(), 0)
    const routingEvents = () => host.evaluate(el => el.heard.splice(0).filter(([type]) => type === 'map-lfo' || type === 'route-amount'))
    await checkSidechain(line.locator('[data-bit="16"]'), 'audioPanFordDepth', 'right')
    assert.deepEqual(await routingEvents(), [])
    await host.getByRole('button', { name: 'Pin Depth' }).click()
    assert.deepEqual(await host.evaluate(el => el.pins), ['audioPanFordDepth'])
    const routes = await read('routes')
    await put({ routes: { ...routes, audioPanFordStrike: 16 } })
    const legacy = host.locator('[data-param="audioPanFordStrike"]')
    await legacy.getByText('Note trigger').waitFor()
    await put({ routes })
    await legacy.waitFor({ state: 'detached' })
    await button('Back to instrument').click()
    await host.evaluate(el => el.openSetting('audioPanFordStrike'))
    await legacy.waitFor()
    await host.evaluate(el => el.openSetting('audioPanFordDepth'))
    await button('Routing').waitFor()

    // The handles on the glass move the first note, its depth and the echo.
    await put({ audioPanFordEntry: 10, audioPanFordDepth: 50, audioPanFordTailDecay: 6, audioPanFordBars: 12, audioTempo: 96, audioPanFordNotes: 8, audioPanFordRest: 0 })
    await drag(glass.locator('#anchor'), 90, -30)
    assert.ok(await read('audioPanFordEntry') > 10 && await read('audioPanFordDepth') !== 50)
    await drag(glass.locator('#tail'), 60, 0)
    assert.ok(await read('audioPanFordTailDecay') > 6)

    // A horizontal pull owns the first note only. The other axis can
    // change elsewhere. Neither one should write through a scene switch.
    await put({ audioPanFordEntry: 10, audioPanFordDepth: 50 })
    await host.evaluate(el => { el.holds.length = 0 })
    const anchor = glass.locator('#anchor'), area = await anchor.boundingBox()
    const x = area.x + area.width / 2, y = area.y + area.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    try {
      await page.mouse.move(x + 45, y, { steps: 3 })
      assert.deepEqual(await host.evaluate(el => el.holds), [['audioPanFordEntry', 10]])
      await put({ audioPanFordDepth: 69 })
      await page.mouse.move(x + 70, y, { steps: 3 })
      assert.equal(await read('audioPanFordDepth'), 69)
      await host.evaluate(el => { el.scene = {}; el.changes.length = 0; return el.updateComplete })
      await anchor.evaluate(el => el.updateComplete)
      assert.deepEqual(await host.evaluate(el => el.holds.at(-1)), ['audioPanFordEntry', null])
      await page.mouse.move(x + 110, y - 25, { steps: 3 })
    } finally {
      await page.mouse.up()
    }
    assert.deepEqual(await host.evaluate(el => el.changes), [])

    // A search finds the control of every setting of the window.
    for (const key of keys) {
      const found = await host.evaluate(async (el, key) => {
        el.openSetting(key)
        await el.updateComplete
        const cell = el.shadowRoot.querySelector(`[data-cell~="${key}"]`), { top, bottom } = cell.getBoundingClientRect()
        return el.picked === key && top >= 0 && bottom <= innerHeight
      }, key)
      assert.ok(found, `${key} is on show and in hand`)
    }

    // The window may outlive its voice.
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

    for (const width of [1440, 1100, 900, 640, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await page.waitForTimeout(60)
      await contained(`${width} wide`)
    }
    const idle = await host.evaluate(el => el.reads)
    await host.evaluate(el => { el.running = false })
    await page.waitForTimeout(200)
    assert.ok(await host.evaluate(el => el.reads) <= idle + 6, 'a stopped window stops reading')
    // The chain and its separate window supply a titlebar. A window may
    // have no named column around it, so the instrument needs its own width.
    await page.setViewportSize({ width: 1100, height: 900 })
    const stored = await host.evaluate(async el => {
      el.remove()
      el.setAttribute('data-titled', '')
      el.style.maxHeight = 'none'
      document.body.append(el)
      await el.updateComplete
      return el.settings
    })
    const dial = await host.locator('[data-cell="audioPanFordRoot"] setting-face').elementHandle()
    for (const width of [680, 300, 960]) {
      const shape = await host.evaluate(async (el, width) => {
        el.style.width = width + 'px'
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        const root = el.shadowRoot
        const rect = selector => root.querySelector(selector).getBoundingClientRect()
        const power = root.querySelector('phrase-glass').shadowRoot.querySelector('.power')
        const words = [...power.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
        const range = document.createRange()
        range.selectNodeContents(words)
        return {
          powerLines: range.getClientRects().length,
          tonePair: rect('.tone').top === rect('.movement').top,
          echoPair: rect('.echo').top === rect('.output').top,
          knob: rect('.tone setting-face').width,
          side: rect('.tone .read').left >= rect('.tone setting-face').right,
        }
      }, width)
      assert.equal(shape.powerLines, 1, `power label at ${width}`)
      assert.equal(shape.tonePair, width >= 640)
      assert.equal(shape.echoPair, width >= 840)
      assert.equal(shape.side, width === 300)
      assert.ok(shape.knob >= (width === 960 ? 56 : 44))
      assert.ok(await dial.evaluate(el => el.isConnected), 'the same knob stays mounted')
      await contained(`titled ${width} wide`)
    }
    assert.deepEqual(await host.evaluate(el => el.settings), stored)
    await put({ audioPanFordRoot: 2, audioPanFord: 30 })
    await host.evaluate(el => { el.musicInput = 'notes' })
    await glass.getByText('Playback stopped').waitFor()
    const transpose = knob('Voice', 'Transpose')
    assert.equal(await transpose.getAttribute('aria-valuetext'), '0 st')
    await transpose.press('ArrowUp')
    assert.equal(await read('audioPanFordRoot'), 3)
    assert.equal(await transpose.getAttribute('aria-valuetext'), '+1 st')
    const silent = await picture()
    await host.evaluate(el => { el.running = true; el.gap = false })
    await glass.getByText(/^B2 +123\.5 Hz$/).waitFor()
    assert.ok(await picture() !== silent, 'Notes shows the live signal')
    for (const musicInput of ['notes', 'free', 'gate']) {
      for (const width of [300, 680, 960]) {
        await host.evaluate(async (el, { musicInput, width }) => {
          el.musicInput = musicInput
          el.style.width = width + 'px'
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        }, { musicInput, width })
        await contained(`Music ${musicInput} at ${width}`)
      }
    }
    console.log('PAN•FORD page, presets, every control, mapping, handles, search, six widths and all three Music inputs at three rack widths passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    if (original) await page.setViewportSize(original)
  }
}

if (process.argv[1]?.endsWith('pan-ford-device.mjs')) {
  const { build } = await import('esbuild'), { launchChrome } = await import('./launch-chrome.mjs'), { litStyles } = await import('../build/styles.mjs')
  const { outputFiles } = await build({
    stdin: { resolveDir: '.', contents: `import './src/ui/pan-ford'; import { defaults, palette } from './src/sim/settings'
      import { updateWindowStyle } from './src/ui/window-theme'; window.model = { defaults, palette, updateWindowStyle }` },
    bundle: true, write: false, format: 'iife', target: 'es2022', plugins: [litStyles],
    loader: { '.wasm': 'binary', '.bin': 'binary', '.webp': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.woff2': 'dataurl', '.wav': 'dataurl', '.svg': 'dataurl' },
  })
  const browser = await launchChrome({ channel: 'chrome', headless: true })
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
