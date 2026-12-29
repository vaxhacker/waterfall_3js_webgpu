import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Use deterministic meters for visual checks. For the closed-send case,
// wire the real button to a studio and inspect its final stereo output.
export async function checkMultitapDevice(page, bundle) {
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 1500 })
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle, applyPatch } = window.model
    const host = document.createElement('main')
    host.id = 'tap-test'
    host.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;z-index:500;background:#11222b;box-sizing:border-box'
    host.theme = theme => {
      updateWindowStyle(host.style, { ...defaults, ...palette(theme), theme })
      host.style.background = theme === 'Lagoon' ? '#11222b' : '#bec4ca'
    }
    host.theme('Lagoon')
    host.settings = {
      ...defaults, audioTempo: 120, audioReturnEchoBypass: 1, audioReturnEchoMs: 41,
      audioReturnEchoFeedback: 48.7, audioMixFallsTapeA: -16, audioTapeALevel: -12,
    }
    host.writes = []
    host.commands = []
    host.restore = []
    host.hands = new Map()
    host.addEventListener('hold-setting', event => {
      if (event.composedPath()[0].localName !== 'tap-ruler') return
      const { key, hold } = event.detail
      if (hold.value === undefined) host.hands.delete(key)
      else host.hands.set(key, hold)
    })
    host.reads = 0
    host.state = 'active'
    host.peak = 0.57
    host.addEventListener('get-audio', e => e.detail({
      get area() { return host.area },
      ping: request => {
        const { mode, track, area, previewTaps } = request
        host.ping = [mode, track, area === host.area, previewTaps]
        return host.deck?.ping(request) ?? true
      },
      tapMeter: () => {
        host.reads++
        return { state: host.state, pingAge: host.pingAge, peaks: [0, 0, 0.42, 0, 0, 0.24, 0, 0, 0, 0.09, 0, 0, 0, 0, 0.05, 0, host.peak] }
      },
      meterLevels: () => [0.19, 0.13],
    }))
    host.addEventListener('tune', ({ detail }) => {
      host.writes.push(detail)
      host.settings = host.firstElementChild.settings = applyPatch(host.settings, detail, host.held)
      if (host.firstElementChild.base) host.firstElementChild.base = host.settings
    })
    host.addEventListener('echo-stroke', ({ detail }) => host.restore.push(detail.before))
    for (const event of ['toggle-audio', 'map-lfo', 'pin-setting'])
      host.addEventListener(event, ({ detail }) => host.commands.push([event, detail]))
    host.mount = async tag => {
      const el = document.createElement(tag)
      el.settings = host.settings
      el.pins = []
      el.running = true
      host.replaceChildren(el)
      await el.updateComplete
    }
    document.body.append(host)
    return host.mount('echo-device')
  })
  const panel = page.locator('#tap-test')
  const role = (kind, name) => panel.getByRole(kind, { name, exact: true })
  const button = name => role('button', name)
  const dial = name => role('slider', name)
  const field = name => role('combobox', name)
  const read = key => panel.evaluate((el, k) => el.settings[k], key)
  const writes = () => panel.evaluate(el => el.writes.length)
  const tap = n => button(`Tap ${n}`)
  const preset = field('Return A Echo preset')
  const draw = async (a, b, cancel = false) => {
    // Explorer centers the precise dial. The drawing surface above it can
    // be clipped by the mixer, so bring the ruler into view before measuring.
    await panel.locator('tap-ruler').scrollIntoViewIfNeeded()
    const start = await tap(a).locator('.track').boundingBox()
    const end = await tap(b).locator('.track').boundingBox()
    await page.mouse.move(start.x + start.width / 2, start.y + start.height * 0.25)
    await page.mouse.down()
    await page.mouse.move(end.x + end.width / 2, end.y + end.height * 0.75, { steps: 3 })
    if (cancel) {
      assert.ok(await read(`audioReturnEchoTap${a}Level`) > 70, 'the stroke reached the tap before cancellation')
      if (await panel.evaluate(el => el.held?.has('mist'))) {
        assert.ok((await read('octopus')).targets[0].at > 70)
        assert.equal(await read('mist'), 60)
      }
      await page.keyboard.press('Escape')
    }
    await page.mouse.up()
  }
  try {
    assert.equal(await writes(), 0)
    assert.equal(await field('Echo mode').inputValue(), '0')
    assert.equal(await panel.locator('tap-ruler').count(), 0)
    assert.equal(await button('Apply Return A Echo preset').count(), 0)
    await preset.selectOption({ label: 'Skipping stones' })
    await preset.selectOption({ label: 'Skipping stones' })
    assert.equal(await writes(), 1)
    assert.equal(await read('audioReturnEchoMode'), 1)
    assert.equal(await read('audioReturnEchoBypass'), 1)
    assert.equal(await read('audioReturnEchoMs'), 41)
    assert.equal(await read('audioReturnEchoFeedback'), 48.7)
    assert.match(await panel.locator('.status').innerText(), /Bypassed/)
    assert.equal(await panel.evaluate(el => el.reads), 0)
    await role('switch', 'Echo').click()
    assert.equal(await preset.inputValue(), 'Skipping stones')
    assert.equal(await panel.locator('.pad').count(), 16)
    const grid = role('radiogroup', 'Echo grid')
    await grid.getByRole('radio', { name: '8 per beat' }).click()
    assert.equal(await read('audioReturnEchoGrid'), 0)
    await page.keyboard.press('ArrowRight')
    assert.equal(await read('audioReturnEchoGrid'), 1)
    await page.keyboard.press('End')
    assert.equal(await read('audioReturnEchoGrid'), 2)
    assert.equal(await preset.inputValue(), 'Skipping stones')
    const beforePing = await writes()
    for (const measured of [false, true]) {
      await panel.evaluate((el, active) => {
        el.area = active ? { taps: [] } : undefined
        el.ping = undefined
      }, measured)
      await button('Ping return').click()
      assert.deepEqual(await panel.evaluate(el => el.ping), ['mix', 'TapeA', true, true])
      assert.equal(await writes(), beforePing)
    }
    // With every send closed, a preview must not pick and edit a source.
    await panel.evaluate(async el => {
      el.beforePreview = el.settings
      const quiet = Object.fromEntries(Object.keys(el.settings)
        .filter(key => /^audioMix.*(TapeA|TapeB|Dry)$/.test(key)).map(key => [key, -60]))
      el.settings = el.firstElementChild.settings = { ...el.settings, ...quiet }
      el.area = el.ping = undefined
      const ctx = new OfflineAudioContext(2, 48000, 48000)
      el.context = ctx
      el.deck = window.model.createStudio(ctx, ctx.destination, {
        noise: ctx.createBuffer(2, 144000, 48000), start: 0, gorge: ctx.createBuffer(1, 512, 48000),
        rooms: new Map(), recording: Promise.resolve(),
        fields: { request: () => ({ ready: Promise.resolve(), release() {} }) },
      })
      el.deck.update(17, 0, el.settings, 0)
      await el.deck.ready
      if (el.deck.tapMeter()) throw Error('Expected a dormant return')
    })
    await panel.getByText('No input send', { exact: true }).waitFor()
    await button('Ping return').click()
    assert.deepEqual(await panel.evaluate(el => el.ping), ['mix', 'TapeA', true, true])
    assert.equal(await writes(), beforePing)
    assert.equal(await read('audioMixFallsTapeA'), -60)
    const heard = await panel.evaluate(async el => {
      try {
        await el.deck.ready
        const before = el.deck.tapMeter()?.pingAge
        const pcm = await el.context.startRendering()
        if (before !== 0 || el.deck.tapMeter()?.pingAge !== 1) throw Error('Ping did not follow studio audio time')
        return [0, 1].map(channel => {
          const data = pcm.getChannelData(channel)
          const peak = (lo, hi) => data.subarray(lo, hi).reduce((p, x) => Math.max(p, Math.abs(x)), 0)
          return [peak(0, 17800), peak(18000, 22000), peak(36000, 40000)]
        })
      } finally {
        el.deck.close()
        el.deck = el.context = undefined
      }
    })
    for (const [early, first, second] of heard) {
      assert.ok(early < 1e-5 && first > .0001 && second > .0001, 'Studio output ' + JSON.stringify(heard))
    }
    console.log('Ping return → Skipping stones → studio stereo peaks with no sends', heard)
    await panel.evaluate(el => { el.firstElementChild.settings = { ...el.settings, audioLevel: 0 } })
    await panel.getByText('Master at zero', { exact: true }).waitFor()
    assert.equal(await button('Ping return').count(), 0)
    await panel.evaluate(el => { el.firstElementChild.settings = { ...el.settings, audioTapeBSolo: 1 } })
    await button('Solo A too').waitFor()
    assert.equal(await button('Ping return').count(), 0)
    await panel.evaluate(el => { el.settings = el.firstElementChild.settings = el.beforePreview })
    await panel.evaluate(el => { el.peak = 1.4 })
    const warning = panel.getByText('Over 0 dB · Lower tap levels', { exact: true })
    await warning.waitFor()
    const unchanged = await warning.evaluate(async status => {
      const host = document.querySelector('#tap-test')
      const until = host.reads + 3
      const end = performance.now() + 4000
      let writes = 0
      const observer = new MutationObserver(changes => { writes += changes.length })
      observer.observe(status, { childList: true })
      for (const pad of status.getRootNode().querySelectorAll('.pad'))
        observer.observe(pad, { attributes: true, attributeFilter: ['style'] })
      while (host.reads < until && performance.now() < end) await new Promise(requestAnimationFrame)
      observer.disconnect()
      return [host.reads >= until, writes]
    })
    assert.deepEqual(unchanged, [true, 0])
    await panel.evaluate(el => { el.peak = 0.57 })
    await warning.waitFor({ state: 'hidden' })
    // At 120 BPM a 375 ms strike crosses the third sixteenth on both
    // plots. The playhead must leave the plot when the preview ends.
    await panel.evaluate(el => { el.pingAge = .375 })
    await panel.locator('tap-play .ping-line[x="125"]').waitFor({ state: 'attached' })
    await panel.screenshot({ path: '.cache/ripple.png' })
    await button('Edit taps').click()
    await panel.locator('tap-ruler .ping-line[x="80"]').waitFor({ state: 'attached' })
    const gridTarget = panel.locator('[data-setting="audioReturnEchoGrid"]')
    assert.equal(await gridTarget.count(), 1)
    assert.ok(await gridTarget.isVisible())
    await panel.evaluate(el => { el.pingAge = 3 })
    await panel.locator('tap-ruler .ping-line[x="-8"]').waitFor({ state: 'attached' })
    await panel.evaluate(el => { el.peak = 1.4 })
    await panel.getByText('Over 0 dB · Lower tap levels', { exact: true }).waitFor()
    await panel.evaluate(el => { el.peak = 0.57; el.state = 'unavailable' })
    await panel.getByText('AudioWorklet unavailable', { exact: true }).waitFor()
    await panel.evaluate(el => { el.state = 'active' })
    await panel.getByText('AudioWorklet unavailable', { exact: true }).waitFor({ state: 'hidden' })
    assert.equal(await panel.locator('.stem').count(), 16)
    const gridTime = dial('Grid')
    assert.equal(await gridTime.inputValue(), '2')
    await gridTime.press('ArrowLeft')
    assert.equal(await read('audioReturnEchoGrid'), 1)
    assert.match(await gridTime.getAttribute('aria-valuetext'), /6 per beat · 83 ms/)
    await gridTime.press('End')
    assert.match(await panel.locator('.readout').innerText(), /375 ms/)
    assert.match(await panel.locator('.readout').innerText(), /500 ms.*50.0%/)
    await page.mouse.move(1100, 900)
    for (const [width, theme] of [[900, 'Lagoon'], [650, 'Lagoon'], [390, 'Lagoon'], [270, 'Lagoon'],
      [900, 'Windows 3.11']]) {
      await page.setViewportSize({ width, height: 1500 })
      await panel.evaluate((el, [w, theme]) => {
        el.style.width = `${w}px`
        el.theme(theme)
      }, [width, theme])
      await panel.screenshot({ path: `.cache/multitap-${width}${theme === 'Lagoon' ? '' : '-light'}.png` })
    }
    await page.setViewportSize({ width: 1200, height: 1050 })
    await panel.evaluate(el => {
      el.style.width = '900px'
      el.theme('Lagoon')
    })
    const overflow = await panel.evaluate(async el => {
      const device = el.firstElementChild, root = device.shadowRoot
      const ruler = root.querySelector('tap-ruler')
      const issues = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [1080, 930, 820, 752, 740, 716, 650, 623, 605, 600, 520, 500, 499, 410, 390,
          354, 320, 303, 270, 247, 242]) {
          el.style.width = `${width}px`
          const faces = root.querySelectorAll('.chassis, .screen, .bank, .signal, .transport, .device-choice, beat-strip, flow-slider, device-strip, parameter-routes')
          const check = () => {
            for (const node of [device, ...faces, ...ruler.shadowRoot.querySelectorAll('.readout, .heading, .cells, .footer, .stem')]) {
              if (node.scrollWidth > node.clientWidth + 1)
                issues.push([theme, width, node.param ?? node.className, node.clientWidth, node.scrollWidth])
            }
            const grid = root.querySelector('.transport beat-strip').getBoundingClientRect()
            const ping = root.querySelector('.transport select').getBoundingClientRect()
            if (grid.right > ping.left && grid.bottom > ping.top)
              issues.push([theme, width, 'Clock overlap'])
          }
          check()
          const before = root.querySelector('.bank').getBoundingClientRect().top
          device.live = { ...el.settings, audioTempo: 40, audioReturnEchoTap3Spacing: 8, audioReturnEchoRegen: 85,
            audioReturnEchoTap3Feedback: 100, audioReturnEchoTap3Level: 100, audioTapeBSolo: 1 }
          await device.updateComplete
          await ruler.updateComplete
          check()
          const movement = root.querySelector('.bank').getBoundingClientRect().top - before
          if (Math.abs(movement) > 1) issues.push([theme, width, 'Vertical shift', movement])
          device.live = undefined
          await device.updateComplete
          await ruler.updateComplete
        }
      }
      el.style.width = '900px'
      el.theme('Lagoon')
      return issues
    })
    assert.deepEqual(overflow.slice(0, 20), [])
    await panel.evaluate(el => {
      el.firstElementChild.live = { ...el.settings, audioReturnEchoTap3Level: 36.5, audioReturnEchoMode: 0 }
    })
    assert.equal(await dial('Level').inputValue(), '70.8')
    assert.equal(await panel.locator('.live').count(), 1)
    assert.match(await panel.locator('.value').innerText(), /36.5%/)
    assert.equal(await panel.locator('.status').innerText(), 'Stereo mode')
    await panel.evaluate(el => { el.firstElementChild.live = undefined })
    const before = await writes()
    await tap(6).click()
    assert.equal(await tap(6).getAttribute('aria-pressed'), 'true')
    assert.equal(await dial('Level').inputValue(), '50.1')
    await tap(6).press('ArrowRight')
    await tap(7).press('ArrowLeft')
    await field('Draw lane').selectOption({ label: 'Pan' })
    assert.equal(await writes(), before)
    await tap(6).press('ArrowDown')
    assert.equal(await read('audioReturnEchoTap6Pan'), 24)
    assert.equal(await preset.inputValue(), '')
    await button('Edit value · Tap feedback').click()
    await panel.getByLabel('Exact value · Tap feedback').fill('47.325')
    await panel.getByLabel('Exact value · Tap feedback').press('Enter')
    assert.equal(await read('audioReturnEchoTap6Feedback'), 47.325)
    await dial('Spacing').press('ArrowRight')
    assert.equal(await read('audioReturnEchoTap6Spacing'), 3)
    for (const source of ['LFO A', 'LFO B', 'LFO C', 'LFO D'])
      await button(`${source} · Timing`).click()
    await checkSidechain(button('Sidechain · Timing'), 'audioReturnEchoTap6Timing')
    await button('Pin Timing').click()
    assert.deepEqual(await panel.evaluate(el => el.commands), [
      ...[1, 2, 4, 8].map(bit => ['map-lfo', { key: 'audioReturnEchoTap6Timing', bit }]),
      ['pin-setting', 'audioReturnEchoTap6Timing'],
    ])
    await field('Draw lane').selectOption({ label: 'Level' })
    await checkTapHands(page, panel, tap)
    await draw(1, 8, true)
    assert.equal(await read('audioReturnEchoTap1Level'), 0)
    assert.equal(await read('audioReturnEchoTap6Level'), 50.1)
    await draw(1, 8)
    const stroke = await panel.evaluate(el => el.restore)
    assert.equal(stroke.length, 1)
    assert.equal(Object.keys(stroke[0]).length, 8)
    assert.equal(stroke[0].audioReturnEchoTap3Level, 70.8)
    assert.ok(await read('audioReturnEchoTap1Level') > 70)
    assert.ok(await read('audioReturnEchoTap8Level') < 30)
    assert.equal(await read('audioReturnEchoTap6Pan'), 24)
    const levels = await panel.evaluate(el => Object.entries(el.settings).filter(([k]) =>
      k.startsWith('audioReturnEchoTap') && k.endsWith('Level')))
    await field('Echo mode').selectOption({ label: 'Stereo' })
    assert.equal(await dial('Offset').inputValue(), '41')
    await role('switch', 'Echo').click()
    await preset.selectOption({ label: 'Deep dub' })
    assert.equal(await read('audioReturnEchoBypass'), 1)
    for (const [key, value] of levels) assert.equal(await read(key), value)
    await preset.selectOption({ label: 'Bank to bank' })
    assert.equal(await field('Ping-pong').inputValue(), '1')
    assert.equal(await read('audioReturnEchoBypass'), 1)
    assert.equal(await read('audioReturnEchoFeedback'), 76)
    assert.equal(await read('audioMixFallsTapeA'), -16)
    assert.equal(await read('audioTapeALevel'), -12)
    assert.ok(await panel.evaluate(el => el.writes.every(patch =>
      Object.keys(patch).every(k => k.startsWith('audioReturnEcho')))))
    await field('Echo mode').selectOption({ label: 'Stereo' })
    const navigation = await writes()
    await panel.evaluate(async el => {
      await el.mount('sound-mixer')
      el.firstElementChild.style.height = '1020px'
    })
    const reveal = key => panel.evaluate((el, k) => el.firstElementChild.reveal(k), key)
    assert.ok(await reveal('audioReturnEchoTap13Timing'))
    assert.equal(await tap(13).getAttribute('aria-pressed'), 'true')
    assert.equal(await field('Draw lane').inputValue(), 'Timing')
    assert.match(await panel.locator('.inspecting').innerText(), /Stored Multitap/)
    assert.ok(await reveal('audioReturnEchoMs'))
    assert.equal(await writes(), navigation)
    assert.equal(await read('audioReturnEchoMode'), 0)
    await field('Echo mode').selectOption({ label: 'Multitap' })
    await field('Draw lane').selectOption({ label: 'Level' })
    // The embedded device receives its visit through the mixer.
    await tap(3).focus()
    await page.keyboard.down('ArrowUp')
    try {
      assert.deepEqual(await panel.evaluate(el => [...el.hands.keys()]), ['audioReturnEchoTap3Level'])
      await panel.evaluate(async el => {
        const mixer = el.firstElementChild
        mixer.scene = {}
        await mixer.updateComplete
      })
      assert.equal(await panel.evaluate(el => el.hands.size), 0)
    } finally { await page.keyboard.up('ArrowUp') }
    await draw(1, 6)
    assert.ok(await read('audioReturnEchoTap1Level') > 70)
    assert.ok(await reveal('audioLimiterGain'))
    await button('Undo change').click()
    assert.equal(await read('audioReturnEchoTap1Level'), 0)
    assert.equal(await read('audioReturnEchoTap2Level'), 56)
    assert.equal(await read('audioReturnEchoBypass'), 1)
    await reveal('audioReturnEchoTap1Level')
    await panel.evaluate(el => {
      const target = { key: 'mist', low: 60, home: 60, high: 100, at: 0, curve: 1 }
      el.settings = el.firstElementChild.settings = {
        ...el.settings, mist: 60,
        octopus: { source: 'audioReturnEchoTap1Level', targets: [target] },
      }
      el.held = new Map([['mist', { valueIn: () => 15 }]])
    })
    await draw(1, 6, true)
    assert.equal((await read('octopus')).targets[0].at, 0)
    assert.equal(await read('mist'), 60)
    await draw(1, 6)
    assert.ok((await read('octopus')).targets[0].at > 70)
    await panel.evaluate(el => { el.held = undefined })
    await button('Undo change').click()
    assert.equal((await read('octopus')).targets[0].at, 0)
    assert.equal(await read('mist'), 60)
    assert.equal(await read('audioReturnEchoTap1Level'), 0)
    assert.equal(Object.hasOwn((await panel.evaluate(el => el.writes.at(-1))), 'mist'), false)
    await draw(1, 6)
    assert.ok(await read('mist') > 60)
    await panel.evaluate(el => {
      el.settings = el.firstElementChild.settings = window.model.applyPatch(el.settings, { mist: 29 })
    })
    assert.equal(await button('Undo change').count(), 0, 'a newer arm edit retires the desk action')
    assert.equal(await read('mist'), 29)
    assert.ok(await panel.evaluate(el => !el.commands.some(([k]) => k === 'toggle-audio')))
    console.log('Multitap drawing, cancellation, precision, A–D, SC, search, undo, power and compact widths passed')
  } finally {
    await panel.evaluate(el => el.remove())
    await page.setViewportSize(previous)
  }
  await touch(page.context().browser(), bundle)
}

async function checkTapHands(page, panel, tap) {
  const key = n => `audioReturnEchoTap${n}Level`
  const keys = [1, 2, 3, 4, 5].map(key)
  const held = () => panel.evaluate(el => [...el.hands.keys()])
  const levels = () => panel.evaluate((el, keys) => keys.map(k => el.settings[k]), keys)
  const count = () => panel.evaluate(el => el.writes.length)
  const cut = () => panel.evaluate(async el => {
    const echo = el.firstElementChild
    const ruler = echo.shadowRoot.querySelector('tap-ruler')
    echo.editVisit = {}
    await echo.updateComplete
    await ruler.updateComplete
    return echo.editVisit === ruler.scene
  })
  const reset = () => panel.evaluate(el => {
    const echo = el.firstElementChild
    echo.base = undefined
    echo.settings = el.settings = el.saved
  })
  await panel.evaluate(el => {
    const echo = el.firstElementChild
    echo.editVisit = {}
    echo.base = el.saved = el.settings
    echo.settings = { ...el.saved, audioReturnEchoTap1Level: 40, audioReturnEchoTap3Level: 18 }
  })
  const before = await count()
  await tap(1).focus()
  await page.keyboard.down('ArrowDown')
  assert.deepEqual(await held(), [], 'a step at the saved floor takes no hold')
  await page.keyboard.up('ArrowDown')
  assert.equal(await count(), before)
  await tap(3).focus()
  await page.keyboard.down('Shift')
  await page.keyboard.down('ArrowUp')
  try {
    assert.equal((await levels())[2], 70.9)
    assert.deepEqual(await held(), [key(3)])
    assert.equal(await tap(3).getAttribute('data-manual-hold'), '')
    assert.ok(await cut())
    assert.deepEqual(await held(), [])
    await page.keyboard.down('ArrowUp')
    assert.equal(await count(), before + 1, 'a held key cannot cross a visit')
  } finally {
    await page.keyboard.up('ArrowUp')
    await page.keyboard.up('Shift')
  }
  await reset()
  const initial = await levels()
  const from = await tap(1).locator('.track').boundingBox()
  const to = await tap(5).locator('.track').boundingBox()
  const stroke = async () => {
    await page.mouse.move(from.x + from.width / 2, from.y + from.height * .15)
    await page.mouse.down()
    assert.deepEqual(await held(), [])
    await page.mouse.move(to.x + to.width / 2, to.y + to.height * .55)
    assert.deepEqual(await held(), keys, 'one fast movement takes every interpolated tap')
    assert.equal(await panel.locator('.track[data-manual-hold]').count(), 5)
  }
  await stroke()
  await tap(1).dispatchEvent('lostpointercapture', { pointerId: 999 })
  assert.deepEqual(await held(), keys)
  await panel.evaluate(el => {
    el.firstElementChild.settings = el.settings = { ...el.settings, audioReturnEchoTap3Level: 13.25 }
  })
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await held(), [])
  assert.deepEqual(await levels(), initial.with(2, 13.25), 'Escape spares a newer tap edit')
  await reset()
  await stroke()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.mouse.up()
  assert.deepEqual(await held(), [])
  assert.deepEqual(await levels(), initial)
  const lane = panel.getByRole('combobox', { name: 'Draw lane' })
  for (const reason of ['fold', 'lane', 'cut']) {
    await stroke()
    const end = await count()
    if (reason === 'cut') assert.ok(await cut())
    else if (reason === 'lane') await lane.selectOption('Pan')
    else await panel.evaluate(el => el.setAttribute('folded', ''))
    assert.deepEqual(await held(), [])
    await page.mouse.move(from.x, from.y)
    await page.mouse.up()
    assert.equal(await count(), end, reason)
    assert.deepEqual(await panel.evaluate(el => el.restore), [])
    await panel.evaluate(el => el.removeAttribute('folded'))
    if (reason === 'lane') await lane.selectOption('Level')
    await reset()
  }
}

async function touch(browser, bundle) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
    deviceScaleFactor: 2, reducedMotion: 'reduce',
  })
  try {
    page.setDefaultTimeout(5000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const origin = 'https://cascade.test/'
    await page.route(origin, route => route.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width,initial-scale=1">',
    }))
    await page.goto(origin)
    await page.addScriptTag({ content: bundle })
    await page.evaluate(async () => {
      const { defaults, updateWindowStyle, applyPatch } = window.model
      const win = document.createElement('studio-window')
      win.id = 'mixer'
      win.heading = 'Channel mixer'
      const el = document.createElement('sound-mixer')
      el.showAll = true
      el.base = el.settings = { ...defaults, audioReturnEchoMode: 1, audioReturnEchoBypass: 1 }
      el.pins = []
      el.writes = []
      el.addEventListener('tune', ({ detail }) => {
        el.writes.push(detail)
        el.base = el.settings = applyPatch(el.base, detail)
      })
      updateWindowStyle(win.style, el.settings)
      win.append(el)
      document.body.append(win)
      document.body.style.cssText = 'margin:0;background:#123'
      await el.updateComplete
      await el.reveal('audioReturnEchoMode')
    })
    const mixer = page.locator('sound-mixer')
    const echo = mixer.locator('echo-device')
    await echo.getByRole('button',{name:'Edit taps',exact:true}).tap()
    const tap = echo.getByRole('button', { name: 'Tap 16', exact: true })
    await tap.tap()
    assert.equal(await tap.getAttribute('aria-pressed'), 'true')
    assert.equal(await mixer.evaluate(el => el.writes.length), 0)
    await page.locator('studio-window#mixer').screenshot({ path: '.cache/multitap-phone.png' })
    await echo.getByRole('button', { name: 'Edit value · Level', exact: true }).tap()
    const value = echo.getByLabel('Exact value · Level', { exact: true })
    await value.fill('68.2')
    await value.press('Enter')
    assert.deepEqual(await mixer.evaluate(el => el.writes), [{ audioReturnEchoTap16Level: 68.2 }])
    assert.equal(await mixer.evaluate(el => el.settings.audioReturnEchoBypass), 1)
    assert.deepEqual(errors, [])
    console.log('Return A tap selection and exact edit on a 390 px touch mixer passed')
  } finally {
    await page.close()
  }
}
