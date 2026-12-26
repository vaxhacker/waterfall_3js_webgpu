import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const near = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`)
const program = name => m.orreryPrograms.find(p => p.name === name).patch
const night = { orreryEnabled: false, moon: 5, moonX: -14, moonY: 22, moonLight: 8, moonPhase: 0, moonSpeed: 0, worldSunHeight: 0, mist: 40 }
const scene = patch => m.validateSettings({ ...m.defaults, ...night, ...patch })
const state = (patch, time = 0) => m.moonState(scene(patch), time)

test('Moonbeamz owns the light of the moon, and nothing else edits its keys', () => {
  assert.deepEqual([...m.instruments.moonbeamz.keys], [...m.moonbeamKeys])
  assert.equal(new Set(m.moonbeamKeys).size, 12)
  for (const key of m.moonbeamKeys) {
    assert.deepEqual(Object.keys(m.instruments).filter(id => m.instruments[id].keys.includes(key)), ['moonbeamz'], key)
    assert.equal(m.instrumentFor(key), 'moonbeamz', key)
    assert.ok(m.assignable(key), key)
  }
  // The recipe there can still set the moonbow. The slider lives here.
  const fields = [...m.lightBank.fields, ...m.lightBank.groups.flatMap(g => g.fields)]
  assert.ok(!fields.includes('bowMoon'))
  for (const key of ['moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed', 'moonType', 'craters', 'orreryShadow', 'lunarHalo', 'lunarSpill'])
    assert.equal(m.instrumentFor(key), 'orrery', key)
})

test('every new dial is neutral by default and absent from older scenes and links', () => {
  const fresh = Object.keys(m.moonlight.defaults)
  const { renderer, rig, sim, output, maps, device, s } = setup({ ...night, moonShafts: 0 })
  const frame = patch => {
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    const data = device.log.uniforms.find(u => u.length > 3000)
    return ['moonRays', 'moonAir', 'moonTone'].map(name => readGlobal(data, name))
  }
  assert.deepEqual(frame({}), [[1, 1, 1, 0], [0, 0, 0, 1], [1, 1, 1, 0]])
  const [rays, air, tone] = frame({ moonBeamWidth: 2, moonBeamSoftness: .5, moonBeamReach: 2, moonBeamShade: .25, moonBeamMist: 3, moonCorona: 1, moonRing: 2, moonGlint: 3, moonWarmth: 1 })
  assert.deepEqual(rays, [.5, 2, .5, .75])
  assert.equal(air[0], 3)
  near(air[2], 2 * air[1], 1e-6)
  assert.equal(air[3], 3)
  assert.ok(tone[0] > 1 && tone[2] < 1)
  // Glow and ring go dark with the source, before any shader runs.
  for (const patch of [{ moonY: -3 }, { moon: 0 }, { moonLight: 0 }])
    assert.deepEqual(frame({ moonCorona: 3, moonRing: 3, ...patch })[1].slice(1, 3), [0, 0])
  // These two scenes compose their own moonlight. Older scenes must stay neutral.
  const moonlight = new Map([
    ['Bridalveil Falls', { moonWarmth: .25, moonGlint: 2.5, moonCorona: 1 }],
    ['The Beacon Holds Its Breath', { moonWarmth: -.3, moonCorona: .89 }],
  ])
  for (const [i, { name }] of m.presets.entries()) {
    const preset = m.preset(i)
    const overrides = moonlight.get(name)
    for (const key of fresh) assert.equal(preset[key], overrides?.[key] ?? m.defaults[key], name + ' ' + key)
    moonlight.delete(name)
  }
  assert.equal(moonlight.size, 0)
  const old = { ...m.preset(3) }
  for (const key of fresh) delete old[key]
  assert.deepEqual(m.validateSettings(old), m.preset(3))
  renderer.destroy(); output.destroy(); maps.destroy()
  assert.equal(device.log.live, 0)
})

test('the instrument reads the same moon as Orrery, Beamz and the renderer', () => {
  const clock = { ballastTurns: 0, restartTurns: 0 }
  const cases = [
    scene({}), scene({ moonPhase: 118 }), scene({ moonY: -9 }), scene({ moonPhase: 180 }), scene({ moonSpeed: .5 }),
    ...['Copper moon', 'Twin arcs', 'Totality'].map(name => scene({ ...program(name) })),
    scene({ ...program('Copper moon'), orreryPhaseLock: true, moonPhase: 70 }),
  ]
  for (const s of cases) for (const time of [0, 7.5]) {
    const own = m.moonState(s, time)
    const sky = s.orreryEnabled ? m.orreryAt(s, time) : m.manualSky(s, time)
    assert.deepEqual([own.altitude, own.azimuth, own.radius, own.phase], [sky.moon.altitude, sky.moon.azimuth, sky.moon.radius, sky.moon.phase])
    const meter = m.beamMeter({ ...s, moonShafts: 80 }, time, clock, false)
    near(.8 * own.gain, meter.beams)
    near(own.bounce, meter.bounce)
    near(Math.hypot(...own.sun), 1, 1e-6)
    // Direction of the light on the painted disc against the shared phase.
    near((1 + own.sun[2]) / 2, own.phase, 1e-6)
    if (s.orreryEnabled) near(own.bounce, sky.moon.bounce)
  }
})

/** Shares of the painted face that are sunlit and in the umbra. */
function face(own) {
  let lit = 0, umbra = 0, right = 0, n = 0
  for (let j = 0; j < 120; j++) for (let i = 0; i < 120; i++) {
    const x = (i + .5) / 60 - 1, y = (j + .5) / 60 - 1
    if (x * x + y * y >= 1) continue
    const spot = m.discLight(own, x, y)
    n++
    lit += spot.sunlit
    if (x > 0) right += spot.sunlit
    umbra += spot.umbra
  }
  return { lit: lit / n, umbra: umbra / n, right: right / Math.max(1e-9, lit) }
}

test('the drawing shows the phase, eclipse and horizon of the shared sky', () => {
  const full = state({}), crescent = state({ moonPhase: 118 }), waning = state({ moonPhase: -118 }), dark = state({ moonPhase: 180 })
  for (const own of [full, crescent, waning, dark]) {
    // The lit area of a disc is its phase. The soft terminator trims a bit.
    near(face(own).lit, own.phase, .04)
    assert.equal(face(own).umbra, 0)
  }
  assert.ok(face(crescent).right > .97 && face(waning).right < .03, 'waxing and waning light opposite limbs')
  const copper = m.moonState(scene(program('Copper moon')), 0)
  assert.ok(copper.eclipse > .3)
  assert.ok(face(copper).umbra > .3 && face(copper).lit > .95, 'an eclipse is not a phase')
  const clear = m.moonState(scene({ ...program('Copper moon'), orreryShadow: 0 }), 0)
  assert.equal(face(clear).umbra, 0)
  assert.ok(clear.gain > copper.gain)
  for (const [own, name] of [
    [full, 'Full moon'], [crescent, 'Waxing crescent'], [waning, 'Waning crescent'], [dark, 'New moon'], [copper, 'Partial eclipse'],
    [state({ moonPhase: 60 }), 'Waxing gibbous'], [state({ moonPhase: -90 }), 'Last quarter'], [state({ moonY: -9 }), 'Below horizon'], [state({ moon: 0 }), 'No moon'],
  ]) assert.equal(m.moonName(own), name)
})

test('an orbiting moon waxes while its lit part grows, wherever it is seen from', () => {
  const named = new Set()
  for (const patch of [program('Earth clock'), { ...program('Earth clock'), orreryLatitude: -34 }, program('Twin arcs'), program('Totality')]) {
    for (let day = 0; day < 60; day += .7) {
      const at = orreryDay => scene({ ...patch, orreryDay, orreryRate: .001 }), s = at(day), own = m.moonState(s, 40)
      const [word, part] = m.moonName(own, s, 40).split(' ')
      const waxing = { Waxing: true, First: true, Waning: false, Last: false }[word]
      if (waxing === undefined) continue
      assert.equal(waxing, m.moonState(at(day + .05), 40).phase > own.phase, `${word} ${part} on day ${day}`)
      named.add(`${word} ${part}`)
    }
  }
  assert.ok(named.size >= 4, [...named].join())
})

test('each effect says why it cannot appear, and the drawing leaves it out', () => {
  const all = { moonShafts: 100, moonBeamMist: 2, moonCorona: 1, moonRing: 1, bowMoon: 3, bowGain: 1 }
  const reasons = (patch, view) => {
    const s = scene({ ...all, ...patch }), own = m.moonState(s, 0)
    const look = m.lookFor(s, own)
    const text = Object.fromEntries(m.moonEffects.map(id => [id, m.effectState(s, own, id, view).reason]))
    return { text, look }
  }
  const good = reasons({})
  assert.deepEqual(Object.values(good.text), Array(7).fill(''))
  for (const key of ['light', 'beams', 'mist', 'corona', 'ring', 'glint', 'bow']) assert.ok(good.look[key] > 0, key)
  for (const [patch, reason] of [
    [{ moon: 0 }, 'No moon'], [{ moonY: -4 }, 'Below horizon'], [{ moonPhase: 180 }, 'New moon'], [{ moonLight: 0 }, 'Moonlight off'],
  ]) {
    const { text, look } = reasons(patch)
    for (const id of m.moonEffects) assert.equal(text[id], reason === 'Moonlight off' && id === 'light' ? 'Off' : reason, id)
    for (const key of ['beams', 'mist', 'corona', 'ring', 'bow']) assert.equal(look[key], 0, key)
  }
  assert.equal(reasons({ mist: 0, spray: 0 }).text.mist, 'No mist or spray')
  assert.equal(reasons({ moonShafts: 0 }).text.mist, 'Raise Moon beams')
  assert.equal(reasons({ moonShafts: 0 }).text.beams, 'Off')
  assert.equal(reasons({ bowGain: 0 }).text.bow, 'Spray rainbow is off')
  const s = scene(all), own = m.moonState(s, 0), lens = { fov: 50, aspect: 1.6 }
  const facing = m.moonView(s, own, { ...lens, forward: own.axis }), away = m.moonView(s, own, { ...lens, forward: own.axis.map(n => -n) })
  assert.deepEqual(facing, { beams: true, bow: false })
  assert.equal(away.beams, false)
  assert.equal(m.effectState(s, own, 'beams', away).reason, 'Moon is out of view')
  assert.equal(m.effectState(s, own, 'bow', facing).reason, 'Turn away from the moon')
})

test('the glass projects the fan that the trims describe', () => {
  const plan = m.glassPlan(1052, 586, false), s = { moonBeamWidth: 1, moonBeamSoftness: 1, moonBeamReach: 1, moonBeamShade: 1, moonWarmth: 0 }
  const profile = patch => m.fanProfile({ ...s, ...patch }, plan), sum = a => a.reduce((t, v) => t + v, 0)
  const wide = p => p.reduce((n, v) => n + (v > .2), 0), roughness = p => p.reduce((t, v, i) => t + Math.abs(v - (p[i - 1] ?? 0)), 0)
  assert.ok(wide(profile({ moonBeamWidth: 3 })) > 1.5 * wide(profile({ moonBeamWidth: .3 })))
  assert.ok(roughness(profile({ moonBeamSoftness: .2 })) > 1.5 * roughness(profile({ moonBeamSoftness: 3 })), 'soft edges are smoother')
  assert.ok(sum(profile({ moonBeamShade: 0 })) > sum(profile({})), 'less shadow lets more light through')
  for (const at of [0, .25, .7, 1]) near(m.spreadAt(m.spreadFor(at)), at, 1e-9)
  // The diamonds slide outward with the width, and every grip stays in the glass.
  for (const [w, h, phone] of [[1052, 586, false], [362, 632, true], [320, 420, true], [430, 700, true]]) for (const moonBeamWidth of [.3, 1, 3]) {
    const own = m.glassPlan(w, h, phone), { beams, grips, halo } = m.glassLayout(own, { ...m.defaults, moonBeamWidth })
    for (const [x, y] of [...beams, ...Object.values(grips), halo]) assert.ok(x > 10 && x < w - 10 && y > 10 && y < h - 10, `${w} ${x} ${y}`)
  }
  const spread = moonBeamWidth => m.glassLayout(plan, { ...m.defaults, moonBeamWidth }).beams
  assert.ok(spread(3)[0][0] < spread(.3)[0][0] && spread(3)[1][0] > spread(.3)[1][0])
  // Every setting belongs to one light, and each light starts with its level.
  assert.deepEqual(Object.values(m.opticKeys).flat().sort(), [...m.moonbeamKeys].sort())
  assert.equal(m.snap(.8149, .3, 3, .01), .81)
})

test('the example keeps its lip and foot in place at every size, inside its stills', () => {
  const { x, lip, foot, aspect } = m.exampleFalls
  for (const [w, h, phone] of [[1052, 586, false], [362, 632, true], [320, 420, true], [430, 700, true], [430, 900, true], [640, 340, true]]) {
    const plan = m.glassPlan(w, h, phone), box = h - plan.scene.top, cut = m.exampleCrop(plan, w / box)
    const at = v => plan.scene.top + ((v - cut.y) / cut.height + .5) * box
    near(at(lip), plan.scene.lip, 1e-6)
    near(at(foot), plan.scene.foot, 1e-6)
    near(cut.x, x)
    const stretch = w / box / (cut.width * aspect / cut.height)
    assert.ok(stretch > .999 && stretch < 1.101, `${w} × ${h} stretches the falls by ${stretch}`)
    assert.ok(cut.width < 1.2 && cut.y - cut.height / 2 > -.001 && cut.y + cut.height / 2 < 1.001, `${w} × ${h} reads past the stills`)
  }
})

test('the example shows a trim over every scene, and goes dark without a moon', () => {
  const all = { moonShafts: 100, moonBeamMist: 2, bowMoon: 3 }
  const look = patch => { const s = scene({ ...all, ...patch }); return m.lookFor(s, m.moonState(s, 0)) }
  // The scene has no spray, no rainbow and other water. The example has its own.
  assert.deepEqual(look({ mist: 0, spray: 0, bowGain: 0, liquid: 'Magma' }), look({}))
  assert.equal(look({ moonShafts: 0 }).mist, 0, 'the cloud catches the beams')
  // Their light is in the color of the moon. Here it would count twice.
  const dim = look({ moonLight: 1 })
  assert.ok(dim.light < look({}).light)
  for (const id of ['mist', 'glint', 'bow']) assert.equal(dim[id], look({})[id], id)
  for (const patch of [{ moon: 0 }, { moonY: -4 }, { moonLight: 0 }]) {
    const { tint, ...rest } = look(patch)
    assert.ok(Object.values(rest).every(v => v === 0), JSON.stringify(patch))
  }
  for (const v of look({ moonWarmth: 0, moonType: 'Cratered' }).tint) near(v, 1)
  assert.ok(look({ moonWarmth: 1 }).tint[0] > look({ moonWarmth: 1 }).tint[2], 'a warm trim')
})

test('presets, links and modulation change only the light of the moon', () => {
  const start = m.validateSettings({ ...m.preset(5), sunHalo: 1.7, halo: .4, keyPower: 12, lampMist: .3, shafts: 60 })
  const others = [...m.instruments.suno.keys, ...m.instruments.beamz.keys, ...m.instruments.orrery.keys]
  for (const [name, patch] of Object.entries({ ...m.moonbeamPrograms, Plain: m.plainMoonlight })) {
    for (const key of Object.keys(patch)) assert.ok(m.moonbeamKeys.includes(key), `${name} sets ${key}`)
    const next = m.applyPatch(start, patch)
    for (const key of others) assert.deepEqual(next[key], start[key], `${name} changed ${key}`)
    const saved = m.validateSettings(JSON.parse(JSON.stringify(next)))
    assert.deepEqual(saved, m.validateSettings(next))
    const hash = m.presetPatch(5, saved)
    assert.deepEqual(m.restorePatch(5, hash, assert.fail), saved, name)
    for (const key of Object.keys(hash)) if (key in m.moonlight.defaults) assert.notEqual(saved[key], m.defaults[key], 'a link carries only what changed')
  }
  const routed = m.validateSettings({ ...start, ...night, moonShafts: 100, routes: { moonShafts: 1, moonCorona: 2 } })
  assert.deepEqual([routed.routes.moonShafts, routed.routes.moonCorona], [1, 2])
  for (const key of m.moonbeamKeys) assert.equal(m.instrumentEntry(key, m.validateSettings({ ...start, ...night, moonShafts: 50, bowGain: 1 })).focus, key)
  assert.equal(m.instrumentEntry('moonBeamWidth', scene({ moonShafts: 0 })).focus, 'moonShafts')
  assert.equal(m.instrumentEntry('moonRing', scene({ moonLight: 0 })).focus, 'moonLight')
})

if (process.env.CASCADE_DAWN) test('Dawn draws each trim, and none of them when the moon gives no light', async () => {
  const { gpu, globals } = nativeGpu()
  const kept = Object.fromEntries(Object.keys(globals).map(key => [key, globalThis[key]]))
  Object.assign(globalThis, globals)
  const width = 384, height = 216
  const device = await (await gpu.requestAdapter()).requestDevice()
  const errors = []
  device.addEventListener('uncapturederror', e => errors.push(e.error.message))
  const { GPUTextureUsage: T, GPUBufferUsage: B } = globals
  const maps = device.createTexture({ size: [64, 64, 24], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
  const output = device.createTexture({ size: [width, height], format: 'rgba8unorm', usage: T.RENDER_ATTACHMENT | T.COPY_SRC })
  const buffer = device.createBuffer({ size: 1536 * height, usage: B.MAP_READ | B.COPY_DST })
  let renderer
  try {
    device.queue.writeTexture({ texture: maps }, new Uint8Array(64 * 64 * 24 * 4).fill(120), { bytesPerRow: 256, rowsPerImage: 64 }, [64, 64, 24])
    const base = m.validateSettings({
      ...m.preset(m.presets.findIndex(p => p.name === 'Lunar Falls')), ...night, moonX: 0, moonY: 14, framePitch: -7, frameYaw: 0, frameRadius: 16,
      frameY: 4.6, frameZ: -1.6, fov: 56, planet: 0, sunlight: 0, shadows: false, bloom: 0, shafts: 0, quality: 'Low', aa: false, ripple: 0, shutter: 0,
    })
    const camera = new m.CameraRig(), sim = new m.Simulation()
    camera.frame(base)
    camera.arrival = base.settle
    camera.update(width / height, base.fov, 0, base)
    renderer = new m.Renderer(device, output.format, maps, base)
    renderer.syncTerrain(base, sim)
    const draw = async patch => {
      renderer.render(output, camera, sim, m.validateSettings({ ...base, ...patch }), 0)
      const cmd = device.createCommandEncoder()
      cmd.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow: 1536 }, [width, height])
      device.queue.submit([cmd.finish()])
      await buffer.mapAsync(globals.GPUMapMode.READ)
      const data = new Uint8Array(buffer.getMappedRange()).slice()
      buffer.unmap()
      return data
    }
    const changed = (a, b) => a.reduce((n, v, i) => n + (Math.abs(v - b[i]) > 3), 0)
    const energy = a => a.reduce((sum, v) => sum + v, 0)
    const beams = { moonShafts: 140 }
    const plain = await draw({}), rays = await draw(beams)
    assert.ok(changed(rays, plain) > 5000, 'no shafts')
    for (const patch of [{ moonBeamWidth: 2.6 }, { moonBeamSoftness: .3 }, { moonBeamReach: 2.4 }, { moonBeamShade: 0 }, { moonBeamMist: 4 }, { moonWarmth: 1 }])
      assert.ok(changed(await draw({ ...beams, ...patch }), rays) > 400, JSON.stringify(patch))
    for (const patch of [{ moonCorona: 2 }, { moonRing: 3 }, { moonGlint: 4 }])
      assert.ok(changed(await draw(patch), plain) > 100, JSON.stringify(patch))
    assert.ok(energy(await draw({ ...beams, moonBeamReach: 2.4 })) > energy(rays))
    const loud = { moonShafts: 200, moonCorona: 3, moonRing: 3, moonBeamMist: 4 }
    for (const off of [{ moon: 0 }, { moonLight: 0 }, { moonY: -8 }])
      assert.equal(changed(await draw({ ...off, ...loud }), await draw(off)), 0, JSON.stringify(off))
    assert.deepEqual(errors, [])
    assert.ok(gpu)
  } finally {
    renderer?.destroy(); maps.destroy(); output.destroy(); buffer.destroy(); device.destroy()
    Object.assign(globalThis, kept)
  }
})
