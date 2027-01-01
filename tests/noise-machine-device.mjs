import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Render the generator before the strip and Master EQ. No speaker output.
async function renderNoise(page) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { audioNodes, noiseBuffer } from './packages/waterfall-core/src/sim/audio-nodes'
      export { createNoiseMachine } from './packages/waterfall-core/src/sim/noise-machine'` },
    bundle: true, write: false, format: 'esm', target: 'es2022',
  })
  return page.evaluate(async source => {
    const { audioNodes, createNoiseMachine, noiseBuffer } = await import(source)
    const rate = 48000
    async function render(color, target, shape = 0, extra = {}) {
      const ctx = new OfflineAudioContext(2, rate * 2, rate)
      const nodes = audioNodes(ctx)
      const water = ctx.createBufferSource()
      if (color === 3) {
        water.buffer = noiseBuffer(ctx)
        water.start()
      }
      const update = createNoiseMachine(nodes, water, water, ctx.destination)
      update({ ...window.model.defaults, audioNoiseMachine: 50, audioNoiseMachineColor: color,
        audioNoiseMachineARate: 1, audioNoiseMachinePeriod: 2, audioNoiseMachineAShape: shape,
        audioNoiseMachineADepth: target === undefined ? 0 : 100, audioNoiseMachineATarget: target ?? 0, ...extra })
      const buffer = await ctx.startRendering()
      nodes.stop()
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      // Compare the difference of adjacent averages across three octaves.
      // White loses half the energy per octave down, pink keeps it and
      // brown doubles it. The first half second includes the fade in.
      function band(width) {
        let energy = 0
        for (let i = rate / 2; i <= left.length - 2 * width; i += width * 2) {
          let difference = 0
          for (let j = i; j < i + width; j++) difference += left[j] - left[j + width]
          energy += difference ** 2
        }
        return energy / width
      }
      function power(data, center) {
        let energy = 0
        for (let i = center * rate - 2400; i < center * rate + 2400; i++) energy += data[i] ** 2
        return energy / 4800
      }
      return {
        ratio: band(64) / band(8),
        first: [power(left, .25), power(right, .25)],
        high: [power(left, 1.25), power(right, 1.25)],
        low: [power(left, 1.75), power(right, 1.75)],
        crest: power(left, .625),
      }
    }
    return {
      white: await render(0), pink: await render(1), brown: await render(2), ocean: await render(3),
      level: await render(0, 0), tone: await render(0, 1), pan: await render(0, 2, 1),
      free: await render(0, 0, 0, {
        audioNoiseMachineBRate: .5, audioNoiseMachineBDepth: 100, audioNoiseMachineBShape: 0, audioNoiseMachineBTarget: 2,
      }),
      shared: await render(0, 0, 0, {
        audioNoiseMachineBRate: 1, audioNoiseMachineBDepth: 100, audioNoiseMachineBShape: 0, audioNoiseMachineBTarget: 0,
      }),
    }
  }, `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

export async function checkNoiseMachine(page) {
  const readings = await renderNoise(page)
  const { white, pink, brown, ocean, level, tone, pan, free, shared } = readings
  const detail = JSON.stringify(readings)
  assert.ok(white.ratio > .08 && white.ratio < .2, detail)
  assert.ok(pink.ratio > .7 && pink.ratio < 1.4, detail)
  assert.ok(brown.ratio > 5 && brown.ratio < 11, detail)
  assert.ok(ocean.crest > 4 * ocean.low[0] && ocean.low[0] > 0, detail)
  for (const ear of [0, 1]) {
    assert.ok(level.high[ear] > 100 * level.low[ear], detail)
    assert.ok(tone.high[ear] > 10 * tone.low[ear], detail)
  }
  // One level cycle later, the pan has moved only half a cycle.
  assert.ok(free.first[1] > 3 * free.first[0] && free.high[0] > 3 * free.high[1], detail)
  assert.ok(free.high[0] > 100 * free.low[0], detail)
  assert.ok(shared.high[0] < 1.05 * level.high[0] && shared.low[0] < .01 * level.high[0], detail)
  assert.ok(pan.high[1] > 10 * pan.high[0] && pan.low[0] > 10 * pan.low[1], detail)
  console.log('Noise Machine energy ratios across three octaves', white.ratio, pink.ratio, brown.ratio)

  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle, palette } = window.model
    const el = document.createElement('noise-machine-studio')
    el.id = 'noise-machine-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    updateWindowStyle(el.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon' })
    el.settings = { ...defaults, audioField: 42, audioRoar: 53, audioMixNoiseMachineDry: -7 }
    el.pins = []
    el.writes = []
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    document.body.append(el)
  })
  const host = page.locator('#noise-machine-test')
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const power = host.getByRole('switch', { name: 'Noise', exact: true })
  const picker = host.getByRole('combobox', { name: 'Noise preset' })
  try {
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.equal(await host.evaluate(el => el.writes.length), 0)
    await picker.selectOption('White noise')
    assert.equal(await read('audioNoiseMachineColor'), 0)
    const level = await read('audioNoiseMachine')
    assert.ok(level > 0)
    await power.click()
    assert.equal(await read('audioNoiseMachine'), 0)
    await power.click()
    assert.equal(await read('audioNoiseMachine'), level)
    for (const [i, name] of ['White', 'Pink', 'Brown'].entries()) {
      await host.getByRole('button', { name, exact: true }).click()
      assert.equal(await read('audioNoiseMachineColor'), i)
    }
    const a = host.getByRole('region', { name: 'LFO A' })
    const b = host.getByRole('region', { name: 'LFO B' })
    await b.getByRole('slider', { name: 'Rate', exact: true }).press('Home')
    await b.getByRole('slider', { name: 'Depth', exact: true }).press('End')
    await a.getByRole('combobox', { name: 'Target', exact: true }).selectOption({ label: 'Pan' })
    await a.getByRole('combobox', { name: 'Shape', exact: true }).selectOption({ label: 'Triangle' })
    await a.getByRole('slider', { name: 'Depth', exact: true }).press('End')
    assert.equal(await read('audioNoiseMachineADepth'), 100)
    assert.equal(await read('audioNoiseMachineATarget'), 2)
    assert.equal(await read('audioNoiseMachineAShape'), 1)
    assert.equal(await read('audioNoiseMachineBRate'), .01)
    assert.equal(await read('audioNoiseMachineARate'), .12)
    assert.equal(await read('audioNoiseMachineBDepth'), 100)
    // Selecting a color is a single edit. Loading a preset also recalls its LFO settings.
    const voice = () => host.evaluate(el =>
      Object.fromEntries(Object.entries(el.settings).filter(([key]) => key.startsWith('audioNoiseMachine'))))
    const own = await voice()
    await host.getByRole('button', { name: 'Ocean', exact: true }).click()
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { audioNoiseMachineColor: 3 })
    assert.deepEqual(await voice(), { ...own, audioNoiseMachineColor: 3 })
    const period = host.getByRole('slider', { name: 'Wave period', exact: true })
    await period.focus()
    const before = await host.evaluate(el => {
      el.base = el.settings
      el.settings = { ...el.base, audioNoiseMachineColor: 1 }
      return el.writes.length
    })
    assert.ok(await period.evaluate(el => !el.disabled && el.matches(':focus')), 'A live color change keeps the period editable')
    assert.equal(await host.evaluate(el => window.model.revealSetting(el, 'audioNoiseMachineColor')), true)
    assert.ok(await host.getByRole('button', { name: 'Ocean', exact: true }).evaluate(el => el.matches(':focus')),
      'Explorer focuses the authored color even with a live override')
    assert.equal(await host.locator('.colors button[data-live]').getAttribute('aria-label'), 'Pink')
    await host.evaluate(el => { el.settings = el.base; el.base = undefined })
    assert.equal(await host.evaluate(el => el.writes.length), before)
    await picker.selectOption('Ocean waves')
    assert.equal(await read('audioNoiseMachineColor'), 3)
    assert.equal(await read('audioNoiseMachineBDepth'), 0)
    assert.equal(await read('audioNoiseMachineADepth'), 0)
    assert.equal(await read('audioField'), 42)
    assert.equal(await read('audioRoar'), 53)
    assert.equal(await read('audioMixNoiseMachineDry'), -7)
    for (const width of [1020, 940, 900, 560, 390, 320, 245]) {
      const size = await host.evaluate(async (el, width) => {
        el.style.width = `${width}px`
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        return el.scrollWidth
      }, width)
      assert.ok(size <= width + 1, `Noise Machine at ${width} px needs ${size} px`)
    }
  } finally {
    await host.evaluate(el => el.remove())
  }
}
