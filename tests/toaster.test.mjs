import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export * from './packages/waterfall-core/src/sim/switcher'
    export { ProgramFade } from './packages/waterfall-core/src/sim/program-fade'
    export { shadeProgram } from './packages/waterfall-core/src/gpu/program-fade'
    export * from './packages/waterfall-core/src/sim/video-effects'
    export { Crossfader } from './packages/waterfall-core/src/sim/crossfader'
    export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
    export { SwitcherPass } from './packages/waterfall-core/src/gpu/switcher'
    export { VideoEffects } from './packages/waterfall-core/src/gpu/video-effects'
    export { photoSample, photoWindow } from './packages/waterfall-core/src/sim/photo'
    export { pairedMorph } from './packages/waterfall-core/src/sim/slides'
  `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const { switches, switcherDefaults, defaults, preset } = m

const lunar = m.presets.findIndex((p) => p.name === 'Lunar Falls')
const create = () => new m.Crossfader({ index: 0, settings: preset(0) }, lunar)

test('every scene in the library starts without a video effect', () => {
  assert.equal(m.videoEffectsActive(defaults), false)
  for (const [i, { name }] of m.presets.entries()) assert.equal(m.videoEffectsActive(preset(i)), false, name)
  // What shapes the copies does nothing without them.
  assert.equal(m.videoEffectsActive({ ...defaults, vtZoom: 5, vtTurn: 3, vtTint: 9 }), false)
  assert.equal(m.videoEffectsActive({ ...defaults, vtFeedback: 1 }), true)
})

test('a mix without the switcher saves as before, and one with it returns whole', () => {
  const mix = create()
  assert.ok(!('switcher' in mix.serialize()))
  assert.ok(!('switcher' in mix.frame()))
  mix.switchTo({ name: 'Heart', soft: 31, beats: 4 })
  const saved = mix.serialize()
  assert.deepEqual(saved.switcher, { name: 'Heart', soft: 31, beats: 4 })
  const back = m.Crossfader.restore(JSON.parse(JSON.stringify(saved)))
  assert.deepEqual(back.switcher, { ...switcherDefaults, name: 'Heart', soft: 31, beats: 4 })
  for (const switcher of [null, 3, [], { name: 'Sheep' }, { soft: 101 }, { soft: '4' }, { beats: 3 }, { invert: 1 }, { extra: 1 }])
    assert.throws(() => m.Crossfader.restore({ ...saved, switcher }), JSON.stringify(switcher))
})

test('both scenes keep their own settings under a wipe, and a layer leaves the camera with the first', () => {
  const mix = create(), a = mix.slot('A').settings, b = mix.slot('B').settings
  mix.switchTo({ name: 'Circle' })
  mix.seek(0.3)
  assert.equal(mix.frame().settings, a)
  assert.equal(mix.frame().target, b)
  mix.seek(0.8)
  assert.equal(mix.side, 'B')
  assert.equal(mix.frame().settings, b)
  for (const name of ['Luma key', 'Chroma key', 'Inset']) {
    mix.switchTo({ name })
    mix.seek(1)
    assert.equal(mix.side, 'A', name)
    assert.ok(mix.shows('B'), name)
  }
})

test('the length in beats follows the tempo within the limits of a mix', () => {
  const length = (beats, tempo) => m.switchSeconds({ ...switcherDefaults, beats }, 7, tempo)
  assert.equal(length(0, 120), 7)
  assert.equal(length(4, 120), 2)
  assert.equal(length(4, 0), 7)
  assert.equal(length(16, 20), 30)
  assert.equal(length(1, 300), 0.25)
})

test('a blend moves the knobs from one scene to the other, the hue the short way', () => {
  const a = { ...defaults, vtChroma: 140, vtHue: 170 }, b = { ...defaults, vtFeedback: 80, vtHue: -170 }
  const half = m.videoEffectsBetween(a, b, .5)
  assert.deepEqual([half.vtChroma, half.vtFeedback, Math.abs(half.vtHue)], [120, 40, 180])
  assert.equal(m.videoEffectsBetween(a, b, 0).vtHue, 170)
  assert.equal(m.videoEffectsBetween(a, b, 1).vtChroma, 100)
  const [left, right] = m.pairedMorph(a, b).at(.5, false, 0)
  assert.equal(Math.abs(left.vtHue), 180)
  assert.equal(left.vtFeedback, right.vtFeedback)
})

// ---- on the graphics card -------------------------------------------------
const native = process.env.CASCADE_DAWN ? nativeGpu() : undefined
if (native) Object.assign(globalThis, native.globals)
const device = await (await native?.gpu.requestAdapter())?.requestDevice()
const W = 64, H = 36, format = 'rgba16float'
const usage = native && GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST

const half = new Float32Array(1), bits = new Uint32Array(half.buffer)
/** Good for the plain numbers of this test: zero, and 2^-14 up to 8. */
function toHalf(x) {
  if (x < 2 ** -14) return 0
  half[0] = x
  return ((((bits[0] >> 23) & 255) - 112) << 10) | ((bits[0] >> 13) & 1023)
}
function fromHalf(h) {
  const e = (h >> 10) & 31, f = h & 1023
  return (h >> 15 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * (f / 1024))
}
function picture(color, [W, H] = [64, 36]) {
  const texture = device.createTexture({ size: [W, H], format, usage }), data = new Uint16Array(W * H * 4)
  for (let i = 0; i < W * H; i++) data.set([...color((i % W + .5) / W, (Math.floor(i / W) + .5) / H), 1].map(toHalf), i * 4)
  device.queue.writeTexture({ texture }, data, { bytesPerRow: W * 8 }, [W, H])
  return texture
}
/** Draw into a fresh picture and read it: a list of [r, g, b]. */
async function draw(encode, [W, H] = [64, 36]) {
  const output = device.createTexture({ size: [W, H], format, usage })
  const buffer = device.createBuffer({ size: W * 8 * H, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
  device.pushErrorScope('validation')
  const cmd = device.createCommandEncoder()
  encode(cmd, output)
  cmd.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow: W * 8 }, [W, H])
  device.queue.submit([cmd.finish()])
  assert.equal((await device.popErrorScope())?.message, undefined)
  await buffer.mapAsync(GPUMapMode.READ)
  const raw = new Uint16Array(buffer.getMappedRange())
  const pixels = Array.from({ length: W * H }, (_, i) => [0, 1, 2].map((c) => fromHalf(raw[i * 4 + c])))
  buffer.destroy()
  output.destroy()
  return pixels
}
const close = (a, b, slack = .004) => a.every((x, i) => Math.abs(x - b[i]) <= slack)
const gpuTest = (name, run) => test(name, { skip: !device && 'needs CASCADE_DAWN' }, run)

gpuTest('every switch starts on the first scene alone and ends on the second', async () => {
  const red = [.75, .125, .125], blue = [.125, .25, .75]
  const one = picture(() => red), two = picture(() => blue), pass = new m.SwitcherPass(device)
  const at = (name, p, patch = {}) =>
    draw((cmd, output) => pass.draw(cmd, one, two, output, { ...switcherDefaults, name, ...patch }, p))
  for (const name of switches) {
    const layer = m.isLayer(name), patch = { border: 60, soft: 40 }
    assert.ok((await at(name, 0, patch)).every((c) => close(c, red)), `${name} at 0`)
    if (!layer) assert.ok((await at(name, 1, patch)).every((c) => close(c, blue)), `${name} at 1`)
    // Just before the ends nothing jumps, apart from the small slice that is still on its way.
    if (layer) continue
    const share = async (p) => (await at(name, p)).filter(([r, , b]) => b > r).length / (W * H)
    const early = await share(.03), middle = await share(.6), late = await share(.98)
    assert.ok(early < .25, `${name} begins with ${early}`)
    assert.ok(late > .75, `${name} ends with ${late}`)
    if (name !== 'Dissolve') assert.ok(middle > 0, `${name} shows nothing at 0.6`)
  }
  pass.destroy()
})

gpuTest('keys and the inset show the parts they should', async () => {
  const ground = [.25, .25, .25], sky = [.1, .35, .9], sun = [.95, .9, .8]
  const one = picture(() => ground), two = picture((x) => (x < .5 ? sky : sun)), pass = new m.SwitcherPass(device)
  const at = (patch) => draw((cmd, output) => pass.draw(cmd, one, two, output, { ...switcherDefaults, soft: 0, ...patch }, 1))
  const left = (pixels) => pixels[W * 18 + 8], right = (pixels) => pixels[W * 18 + 56]
  const luma = await at({ name: 'Luma key', level: 60 })
  assert.ok(close(left(luma), ground) && close(right(luma), sun), 'bright parts')
  const chroma = await at({ name: 'Chroma key', keyHue: 220, level: 45 })
  assert.ok(close(left(chroma), ground) && close(right(chroma), sun), `blue cut out ${left(chroma)} ${right(chroma)}`)
  const turned = await at({ name: 'Chroma key', keyHue: 220, level: 45, invert: true })
  assert.ok(close(left(turned), sky) && close(right(turned), ground), 'only blue')
  const inset = await at({ name: 'Inset', x: 100, y: 100, size: 50 })
  assert.ok(close(inset[0], ground) && close(inset.at(-1), sun), 'inset in the corner')
  pass.destroy()
})

gpuTest('neutral effects change nothing, strobe holds and the copies fade away', async () => {
  const effects = new m.VideoEffects(device), look = picture((x, y) => [x, y, .5])
  const black = picture(() => [0, 0, 0]), light = picture((x, y) => (Math.hypot((x - .5) * 16 / 9, y - .5) < .2 ? [.5, 1, .25] : [0, 0, 0]))
  const show = (source, patch, time, paused = false) => draw((cmd, output) => {
    const input = effects.input(output)
    cmd.copyTextureToTexture({ texture: source }, { texture: input }, [W, H])
    effects.draw(cmd, output, { ...defaults, ...patch }, time, paused)
  })
  const plain = await show(look, {}, 0)
  assert.ok(plain.every(([r, g, b], i) => close([r, g, b], [(i % W + .5) / W, (Math.floor(i / W) + .5) / H, .5])), 'neutral')
  const gray = await show(look, { vtChroma: 0 }, 0)
  assert.ok(gray.every(([r, g, b]) => close([r, g], [g, b])), 'no color')
  const tiles = new Set((await show(look, { vtMosaic: 100 }, 0)).map(String))
  assert.ok(tiles.size < 90, `${tiles.size} colors in the mosaic`)

  // Held for a second, also while pictures come without the clock moving on.
  effects.forget()
  const strobe = { vtStrobe: 1 }, dark = (pixels) => pixels.every((c) => close(c, [0, 0, 0]))
  assert.ok(!dark(await show(light, strobe, 1)))
  assert.ok(!dark(await show(black, strobe, 1)))
  assert.ok(!dark(await show(black, strobe, 1.5)))
  assert.ok(dark(await show(black, strobe, 1.5, true)), 'a pause shows the scene as it is')
  assert.ok(dark(await show(black, strobe, 2.1)))
  // A restart sets the clock back while a still and copies are there.
  await show(light, { ...strobe, vtFeedback: 90 }, 2.2)
  assert.ok(dark(await show(black, { ...strobe, vtFeedback: 90 }, .1)), 'nothing is left after a restart')

  effects.forget()
  const feed = { vtFeedback: 90, vtZoom: 5 }, total = (pixels) => pixels.reduce((sum, c) => sum + c[1], 0)
  const first = total(await show(light, feed, 1))
  let now = first
  for (let i = 1; i <= 40; i++) {
    const pixels = await show(light, feed, 1 + i / 60)
    assert.ok(pixels.every((c) => c.every((x) => x <= 1.01)), 'copies never build up')
    now = total(pixels)
  }
  assert.ok(now > first * 1.5, `copies around the light: ${first} to ${now}`)
  for (let i = 41; i <= 130; i++) now = total(await show(black, feed, 1 + i / 60))
  assert.ok(now < first * .02, `copies are gone: ${now}`)
  // In a pause the copies stand still, however often the picture is drawn.
  effects.forget()
  let running
  for (let i = 0; i <= 30; i++) running = await show(light, feed, 1 + i / 60)
  for (let i = 0; i < 3; i++) {
    const again = await show(light, feed, 1.5, true)
    assert.ok(again.every((c, i) => close(c, running[i])), 'the same picture in a pause')
  }
  const lower = await show(light, { ...feed, vtVideo: 0 }, 1.5, true)
  assert.ok(total(lower) < total(running), 'an edit shows in a pause')
  // Another size goes on with the copies of the one before.
  const before = total(await show(light, feed, 1.5))
  const small = await draw((cmd, output) => {
    effects.input(output)
    effects.draw(cmd, output, { ...defaults, ...feed }, 1.52, false)
  }, [32, 18])
  assert.ok(total(small) * 4 > before * .4, 'copies survive another size')
  // A photo has neither.
  assert.ok(dark(await show(black, { ...feed, ...strobe }, undefined)))
  effects.destroy()
})

gpuTest('the tiles of a large photo join into the same edges as one picture', async () => {
  const plan = { width: 128, height: 72, passWidth: 64, passHeight: 36, stride: 2, samples: 1, exposures: 4 }
  const pass = new m.SwitcherPass(device), effects = new m.VideoEffects(device)
  const red = [.75, .125, .125], blue = [.125, .25, .75], full = [128, 72]
  const [one, two] = [picture(() => red), picture(() => blue)], [bigOne, bigTwo] = [picture(() => red, full), picture(() => blue, full)]
  for (const name of ['Circle', 'Zigzag', 'Heart', 'Page peel']) {
    const desk = { ...switcherDefaults, name, soft: 0 }
    const whole = await draw((cmd, output) => pass.draw(cmd, bigOne, bigTwo, output, desk, .5), full)
    let wrong = 0
    for (let layer = 0; layer < 4; layer++) {
      const film = { plan, offset: m.photoSample(plan, layer, 0) }
      const tile = await draw((cmd, output) => pass.draw(cmd, one, two, output, desk, .5, film))
      tile.forEach((c, i) => {
        const x = (i % W) * 2 + (layer % 2), y = Math.floor(i / W) * 2 + (layer >> 1)
        if (!close(c, whole[y * 128 + x], .05)) wrong++
      })
    }
    assert.ok(wrong < 128 * 72 * .004, `${name}: ${wrong} pixels differ`)
  }
  // Every pixel of a mosaic tile has one color, also across the tiles of the photo.
  const colors = new Map(), look = { ...defaults, vtMosaic: 100 }
  for (let layer = 0; layer < 4; layer++) {
    const film = { plan, offset: m.photoSample(plan, layer, 0) }, window = m.photoWindow(film)
    const source = picture((x, y) => [x * window[0] + window[2], y * window[1] + window[3], .5].map((v) => Math.max(0, Math.min(1, v))))
    const tile = await draw((cmd, output) => {
      cmd.copyTextureToTexture({ texture: source }, { texture: effects.input(output) }, [W, H])
      effects.draw(cmd, output, look, undefined, false, { film })
    })
    tile.forEach((c, i) => {
      const x = (i % W) * 2 + (layer % 2) + .5, y = Math.floor(i / W) * 2 + (layer >> 1) + .5
      const key = `${Math.floor(x / 128 * 6 * 16 / 9)} ${Math.floor(y / 72 * 6)}`
      colors.set(key, [...(colors.get(key) ?? []), c])
    })
  }
  for (const [key, list] of colors) assert.ok(list.every((c) => close(c, list[0], .02)), `mosaic tile ${key}`)
  pass.destroy()
  effects.destroy()
})

test('only finite switcher looks travel between A/B and a cue, with no shared state or clock', () => {
  assert.deepEqual(m.videoTransitions, switches.slice(0, 22))
  assert.equal(m.videoWipes.length, 14)
  assert.equal(m.videoMoves.length, 8)
  assert.equal(new Set(m.videoTransitions).size, 22)
  for (const name of m.videoTransitions) {
    const live = { ...switcherDefaults, name, beats: 8, invert: true, keyHue: 0 }
    for (const key of m.dialsOf(name)) live[key] = m.switcherDials[key][3]
    const look = m.copyVideoTransition(live)
    assert.deepEqual(Object.keys(look), ['name', ...m.dialsOf(name)])
    const saved = m.saveVideoTransition(look)
    const back = m.readVideoTransition(JSON.parse(JSON.stringify(saved)))
    assert.deepEqual(back, look)
    assert.notEqual(look, saved)
    assert.notEqual(saved, back)
    const full = m.switcherFor(back)
    assert.equal(full.beats, 0)
    assert.equal(full.invert, false)
    assert.equal(full.keyHue, switcherDefaults.keyHue)
    live.name = 'Inset'
    assert.equal(back.name, name)
  }
  assert.deepEqual(m.readVideoTransition({ name: 'Across', soft: 4 }), m.defaultVideoTransition)
  for (const name of m.videoLayers) assert.equal(m.copyVideoTransition({ ...switcherDefaults, name }), undefined)
  for (const value of [null, [], {}, ...m.videoLayers.map(name => ({name})), {name:'missing'}, {name:'Across', beats:0},
    {name:'Across', invert:false}, {name:'Push', soft:1}, {name:'Box', x:-1}, {name:'Box', y:NaN}, {name:'Across', soft:'4'}])
    assert.throws(() => m.readVideoTransition(value))
})

test('a beat belongs to the mix clock and never to a particular mounted view', () => {
  const mix = create()
  const beat = { tick: 1, tempo: 120 }
  mix.readBeat = () => beat
  mix.seconds = 7
  mix.seek(.37)
  mix.switchTo({ name: 'Zigzag', beats: 4 })
  mix.play()
  assert.equal(mix.waiting, true)
  assert.equal(mix.running, true)
  assert.equal(mix.advance(.25), false)
  assert.equal(mix.position, .37)
  const back = m.Crossfader.restore(mix.serialize())
  assert.equal(back.moving, false)
  assert.equal(back.seconds, 7)
  assert.equal(back.switcher.beats, 4)
  beat.tempo = 90
  assert.equal(mix.advance(.25), true)
  assert.equal(mix.position, .37+.125/2)
  assert.equal(mix.waiting, false)
  assert.equal(mix.passTime, 2)
  mix.switchTo({ name: 'Page peel' })
  mix.advance(.5)
  assert.equal(mix.position, .37+.625/2)
  mix.advance(2)
  assert.equal(mix.position, 1)
  assert.equal(mix.passTime, 240/90)
  mix.switchTo({ beats: 0 })
  assert.equal(mix.passTime, 7)
})

test('a one-shot beat move can start on the frame where the wait ends', () => {
  for (const start of [0, 1]) {
    const mix = create()
    mix.seek(start)
    mix.readBeat = () => ({ tick: 3, tempo: 120 })
    mix.switchTo({ name: 'Across', beats: 1 })
    mix.play()
    assert.equal(mix.waiting, true)
    assert.equal(mix.advance(.125), true)
    assert.equal(mix.waiting, false)
    assert.equal(mix.position, start)
    assert.equal(mix.running, true)
    mix.advance(.125)
    assert.equal(mix.position, start ? .75 : .25)
    mix.advance(.375)
    assert.equal(mix.position, 1 - start)
    assert.equal(mix.running, false)
  }
})

test('a beat move from B survives rounding at the starting end', () => {
  const mix = create()
  mix.seek(1)
  mix.readBeat = () => ({ tick: 3, tempo: 125 })
  mix.switchTo({ name: 'Across', beats: 1 })
  mix.play()
  // Six 20 ms frames cover the wait, leaving a fraction too small to move off B.
  for (let i = 0; i < 6; i++) mix.advance(.02)
  assert.equal(mix.waiting, false)
  assert.equal(mix.running, true)
  assert.equal(mix.position, 1)
  mix.advance(.02)
  assert.ok(mix.position < 1)
  for (let i = 0; i < 3; i++) mix.advance(.2)
  assert.equal(mix.position, 0)
  assert.equal(mix.running, false)
})

test('a stopped, manually moved or replaced mix cannot start a queued beat later', () => {
  for (const command of [
    m => m.stop(), m => m.take(), m => m.seek(.2), m => m.follow(.72), m => m.clearSwitcher(),
    m => m.switchTo({name: 'Slide'}), m => m.choose('B', 0), m => m.swap(), m => m.switchTo({beats: 1}),
  ]) {
    const mix = create()
    mix.readBeat = () => ({ tick: 1, tempo: 60 })
    mix.switchTo({ name: 'Across', beats: 2 })
    mix.seek(.37)
    mix.loop = true
    mix.play()
    assert.equal(mix.waiting, true)
    command(mix)
    mix.advance(1)
    const position = mix.position
    mix.advance(1)
    assert.equal(mix.position, position, String(command))
    assert.equal(mix.running, false)
  }
})

test('layer audio stays with the base through swap and restore, old files still use the fader', () => {
  const mix = create()
  mix.switchTo({name: 'Inset'})
  assert.equal(mix.nextAction, 'Show layer')
  mix.take()
  assert.equal(mix.position, 1)
  assert.equal(mix.nextAction, 'Hide layer')
  assert.equal(mix.audioProgress, 0)
  mix.swap()
  assert.equal(mix.nextAction, 'Hide layer')
  assert.equal(mix.audioProgress, 0)
  assert.equal(mix.side, 'B')
  const saved = mix.serialize()
  assert.equal(saved.holdBaseAudio, true)
  assert.equal(m.Crossfader.restore(saved).audioProgress, 0)
  delete saved.holdBaseAudio
  const legacy = m.Crossfader.restore(saved)
  assert.equal(legacy.audioProgress, 1)
  legacy.switchTo({size: 66})
  assert.equal(legacy.audioProgress, 1)
  assert.throws(() => m.Crossfader.restore({...saved, holdBaseAudio:'yes'}))
  mix.switchTo({name: 'Circle'})
  mix.seek(.5)
  assert.equal(mix.audioProgress, .5)
  const next = mix.nextAction
  mix.take()
  assert.equal(next, 'Take to A')
  assert.equal(mix.position, 0)
  assert.ok(!('holdBaseAudio' in mix.serialize()))
})

test('the picture can fade up again while paused or halfway to black', () => {
  const fade = new m.ProgramFade()
  assert.equal(fade.advance(60_000), false)
  fade.toggle(60_100)
  assert.ok(fade.advance(60_350))
  assert.equal(fade.opacity, .25)
  assert.ok(fade.advance(60_600))
  assert.equal(fade.opacity, .5)
  fade.toggle(60_600)
  fade.advance(60_850)
  assert.equal(fade.opacity, .25)
  fade.advance(61_200)
  assert.equal(fade.opacity, 0)
  fade.toggle(61_400)
  fade.advance(62_500)
  assert.equal(fade.opacity, 1)
  assert.equal(fade.advance(3_600_000), false)
  fade.toggle(3_600_000)
  fade.advance(3_601_000)
  assert.equal(fade.opacity, 0)
})

gpuTest('the final program texture, including HDR highlights, fades down and returns intact', async () => {
  const source = [1.5, .5, .125]
  for (const amount of [0, .25, .75, 1, .5, 0]) {
    const pixels = await draw((cmd, output) => {
      cmd.beginRenderPass({ colorAttachments: [{ view: output.createView(), loadOp: 'clear', storeOp: 'store',
        clearValue: [...source, 1] }] }).end()
      m.shadeProgram(device, cmd, output, amount)
    })
    assert.ok(pixels.every(rgb => close(rgb, source.map(c => c * (1-amount)))), String(amount))
  }
})

gpuTest('an eight-bit Program fade preserves neutral gray across every tile and channel', async () => {
  const width = 512, height = 288, bytesPerRow = width * 4
  for (const format of ['rgba8unorm', 'bgra8unorm']) {
    const texture = device.createTexture({ size: [width, height], format, usage })
    const buffer = device.createBuffer({ size: height * bytesPerRow, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    try {
      for (const amount of [1, 13/14, 9/14, .5, .25, 0, .25, .5, 13/14, 1]) {
        device.pushErrorScope('validation')
        const cmd = device.createCommandEncoder()
        cmd.beginRenderPass({ colorAttachments: [{ view: texture.createView(), loadOp: 'clear', storeOp: 'store',
          clearValue: [1, 1, 1, 1] }] }).end()
        m.shadeProgram(device, cmd, texture, amount)
        cmd.copyTextureToBuffer({ texture }, { buffer, bytesPerRow }, [width, height])
        device.queue.submit([cmd.finish()])
        assert.equal((await device.popErrorScope())?.message, undefined)
        await buffer.mapAsync(GPUMapMode.READ)
        const data = new Uint8Array(buffer.getMappedRange())
        const expected = Math.round((1-amount)*255)
        const bad = data.findIndex((v,i) => Math.abs(v - (i % 4 === 3 ? 255 : expected)) > 1)
        assert.equal(bad, -1, `${format} opacity ${amount}, byte ${bad} was ${data[bad]}, expected ${expected}`)
        buffer.unmap()
      }
    } finally {
      texture.destroy()
      buffer.destroy()
    }
  }
})
