import assert from 'node:assert/strict'

// Count real Lit commits on the same mounted faces. A routed value can
// stay fixed while the author changes the underlying knob.
export async function checkMixerRefresh(app) {
  const changes = await app.evaluate(async el => {
    const view = document.createElement('instrument-view')
    view.standalone = view.playing = view.audible = true
    view.app = 'synth'
    view.style.display = 'none'
    const edits = []
    const sample = async (patch, live = {}) => {
      edits.length = 0
      view.base = { ...view.base, ...patch }
      view.settings = { ...view.base, ...live }
      await new Promise(requestAnimationFrame)
      return [...edits].sort()
    }
    view.settings = view.base = {
      ...el.lab.settings, routes: {}, audioLevel: 40, audioSynth: 37, audioMixFallsSolo: 0,
      audioFxSynthHoleBypass: 0, audioFxSynthHoleMix: 28, audioFxSynthHoleDecay: 8,
      effectChains: { Synth: ['EQ', 'Glue', 'Tape', 'BLKH0LE', 'Reverb'] },
    }
    document.body.append(view)
    try {
      await new Promise(requestAnimationFrame)
      const face = name => view.shadowRoot.querySelector(name)
      const hole = face('blkhole-device')
      const voice = face('synth-studio')
      const status = () => voice.shadowRoot.querySelector('.status').textContent.trim()
      const message = () => hole.shadowRoot.querySelector('.notes span').textContent.trim()
      const watch = (node, key) => node.addController({ hostUpdated() { edits.push(key) } })
      watch(view, 'host')
      for (const row of view.shadowRoot.querySelectorAll('rack-device')) watch(row.firstElementChild, row.dataset.device)
      const visual = await sample({ demoScale: 1.357 })
      const other = await sample({ audioMixFallsDry: -11, audioLevel: 60, audioBrin: 31, audioCity: 29, audioApollo: 23 })
      const pan = await sample({ audioMixSynthPan: 29 })
      const eq = await sample({ audioMixSynthBass: 4 })
      const volume = await sample({ audioLevel: 0 })
      const muted = status()
      await sample({ audioLevel: 55, audioMixFallsSolo: 1 })
      const solo = [status(), message()]
      await sample({ audioMixSynthMute: 1 })
      const both = message()
      await sample({ audioMixSynthMute: 0, audioMixFallsSolo: 0, audioMixSynthDry: -60,
        audioMixSynthTapeA: -60, audioMixSynthTapeB: -60 })
      const dry = message()
      const live = { audioFxSynthHoleDecay: 22 }
      await sample({ routes: { audioFxSynthHoleDecay: 1 } }, live)
      const underRoute = await sample({ audioFxSynthHoleDecay: 12 }, live)
      const lens = hole.shadowRoot.querySelector('hole-lens')
      const values = [lens.settings.audioFxSynthHoleDecay, lens.live.audioFxSynthHoleDecay]
      const linked = await sample({ depthA: 37 }, live)
      const equalizer = face('eq-studio')
      const toggle = equalizer.parentNode.shadowRoot.querySelector('header button')
      toggle.click()
      await new Promise(requestAnimationFrame)
      edits.length = 0
      view.settings = { ...view.settings, audioMixSynthBass: 9 }
      await new Promise(requestAnimationFrame)
      const folded = [...edits]
      toggle.click()
      await new Promise(requestAnimationFrame)
      // Simulate reopening a linked strip between gestures. A power-off
      // remembers its value, but a later manual fade to zero must not.
      const power = async () => {
        const strip = document.createElement('mix-strip')
        strip.horizontal = true
        strip.track = 'Steel'
        strip.settings = strip.base = view.base
        let patch
        strip.addEventListener('tune', event => { patch = event.detail })
        document.body.append(strip)
        try {
          await new Promise(requestAnimationFrame)
          strip.shadowRoot.querySelector('device-power').shadowRoot.querySelector('button').click()
          await sample(patch)
          return patch.audioSteel
        } finally {
          strip.remove()
        }
      }
      const restored = equalizer.settings.audioMixSynthBass
      await sample({ audioSteel: 43 })
      const levels = [await power()]
      await sample({ demoScale: 1.12 })
      levels.push(await power())
      await sample({ audioSteel: 0 })
      levels.push(await power())
      return { visual, other, pan, eq, volume, muted, solo, both, dry, underRoute, values, linked, folded,
        restored, levels, mounted: voice.isConnected && hole.isConnected && equalizer.isConnected }
    } finally {
      view.remove()
    }
  })
  assert.deepEqual(changes.visual, [])
  assert.deepEqual(changes.other, [])
  assert.deepEqual(changes.pan, ['host'])
  assert.deepEqual(changes.eq, ['EQ', 'host'])
  assert.deepEqual(changes.volume, ['BLKH0LE', 'Reverb', 'host'])
  assert.equal(changes.muted, 'Master level at zero')
  assert.deepEqual(changes.solo, ['Another strip soloed', 'Other strip soloed'])
  assert.equal(changes.both, 'Strip muted')
  assert.equal(changes.dry, 'Dry and sends off')
  assert.deepEqual(changes.underRoute, ['BLKH0LE', 'host'])
  assert.deepEqual(changes.values, [12, 22])
  assert.deepEqual(changes.linked, ['BLKH0LE', 'EQ', 'Glue', 'Reverb', 'Tape', 'host'])
  assert.deepEqual(changes.folded, ['host'])
  assert.equal(changes.restored, 9)
  assert.deepEqual(changes.levels, [0, 43, 20])
  assert.ok(changes.mounted)
  await checkSharedSources(app)
  await checkStereoClock(app)
}

async function checkSharedSources(app) {
  const result = await app.evaluate(async el => {
    const studio = document.createElement('sound-studio')
    studio.track = 'Drone'
    studio.style.display = 'none'
    studio.settings = studio.base = { ...el.lab.settings, audioBrin: 12 }
    document.body.append(studio)
    try {
      await new Promise(requestAnimationFrame)
      const source = studio.shadowRoot.querySelector('#brin')
      const editor = source.shadowRoot.querySelector('brin-studio')
      let updates = 0
      editor.addController({ hostUpdated() { updates++ } })
      studio.settings = { ...studio.settings, audioBrin: 52 }
      await new Promise(requestAnimationFrame)
      const hidden = updates
      studio.shadowRoot.querySelector('button[aria-controls=brin]').click()
      await new Promise(requestAnimationFrame)
      return { hidden, updates, level: editor.settings.audioBrin, visible: editor.isConnected && !source.hidden }
    } finally {
      studio.remove()
    }
  })
  assert.deepEqual(result, { hidden: 0, updates: 1, level: 52, visible: true })
}

// Open the second meter later, as when scrolling the strip bank. The
// surviving meter keeps sampling until its own reader is removed.
async function checkStereoClock(app) {
  const result = await app.evaluate(async () => {
    const start = window.setInterval
    const stop = window.clearInterval
    const active = new Set()
    const reads = [0, 0]
    const meters = reads.map((_, i) => {
      const meter = document.createElement('stereo-meter')
      meter.style.cssText = `position:fixed;left:5px;top:${i * 25 + 10}px;width:180px`
      meter.bus = meter.label = i ? 'Master' : 'Falls'
      meter.reader = () => { reads[i]++; return [.5, .25] }
      return meter
    })
    const wait = async check => {
      const end = performance.now() + 2500
      while (!check() && performance.now() < end) await new Promise(requestAnimationFrame)
      if (!check()) throw Error('Meter failed to start')
    }
    try {
      window.setInterval = (callback, delay, ...args) => {
        const id = start(callback, delay, ...args)
        if (delay === 33) active.add(id)
        return id
      }
      window.clearInterval = id => { active.delete(id); stop(id) }
      for (const [i, meter] of meters.entries()) {
        document.body.append(meter)
        await wait(() => reads[i] > 0)
      }
      const counts = [active.size]
      const peaks = [...meters[1].shadowRoot.querySelectorAll('[role=meter]')]
        .map(rail => rail.getAttribute('aria-valuetext'))
      const layers = [getComputedStyle(meters[1]).willChange]
      meters[0].style.display = 'none'
      await wait(() => !meters[0].hasAttribute('data-active'))
      layers.push(getComputedStyle(meters[0]).willChange)
      meters[0].remove()
      const before = [...reads]
      await wait(() => reads[1] > before[1])
      counts.push(active.size)
      meters[1].reader = undefined
      await meters[1].updateComplete
      counts.push(active.size)
      layers.push(getComputedStyle(meters[1]).willChange)
      return { counts, peaks, layers, retired: reads[0] === before[0] }
    } finally {
      for (const meter of meters) meter.remove()
      window.setInterval = start
      window.clearInterval = stop
    }
  })
  assert.deepEqual(result.counts, [1, 1, 0])
  assert.deepEqual(result.peaks, ['-6.0 dBFS', '-12.0 dBFS'])
  assert.deepEqual(result.layers, ['transform', 'auto', 'auto'])
  assert.ok(result.retired)
}
