import { regressionScene } from './fixtures/scene.mjs'
// The three uses of the Orrery as pure functions: turn a body on the
// top-down dial, place it in the sky, run the clock and find events.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { PerspectiveCamera, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: ['orrery', 'orrery-plan', 'orrery-programs', 'sky-clock', 'sky-state', 'sky-edit', 'settings', 'recipe', 'scene-crop', 'sky-projection', 'modulation', 'macro-dials']
      .map(name => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n') + `\nexport * from './packages/waterfall-core/src/ui/orrery-motion'
      export { presetIndex, formerScene } from './packages/waterfall-core/src/sim/config'
      export { default as formerSettings } from './packages/waterfall-core/src/sim/removed-scenes.json'`,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.bin': 'binary' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const near = (a, b, epsilon, note = '') => assert.ok(Math.abs(a - b) <= epsilon, `${note} ${a} ≉ ${b} ± ${epsilon}`)
const scene = name => m.preset(m.presets.findIndex(p => p.name === name))
const program = name => ({ ...m.defaults, ...m.orreryPrograms.find(p => p.name === name).patch })
const apart = (a, b) => m.separation(a.axis, b.axis) * 180 / Math.PI
const named = ['Hidden Sanctuary', 'The Dreaming Reef', 'Lunar Falls', 'Two Dawns at Longdendale']
const crowded = { ...m.defaults, moon: 4, planet: 8, moonY: 22, latitude: 31, sunBPower: 1, sunCPower: .9, lunarRadius: 11,
  sunBAlt: 12, sunCAlt: 40, lunarElevation: 25, moonSpeed: .02, orbitSpeed: -.03 }

test('Engaging orbits moves nothing in the named scenes and a crowded sky, and undoing it restores every value', () => {
  for (const [name, s] of [...named.map(name => [name, scene(name)]), ['crowded', crowded]]) {
    for (const seconds of [0, 41, 5000]) {
      const manual = { ...s, orreryEnabled: false }
      const patch = m.matchCurrentSky(manual, seconds)
      const running = m.applyPatch(manual, patch)
      assert.deepEqual(m.skyMoves(m.skyAt(manual, seconds), m.skyAt(running, seconds)), [], name)
      // Only the orbital model and the switches for tracking are touched.
      for (const key of Object.keys(manual)) if (!(key in patch)) assert.equal(running[key], manual[key], key)
      assert.ok(Object.keys(patch).every(key => key.startsWith('orrery') || /^sun[BC]Track$/.test(key)))
      const undo = Object.fromEntries(Object.keys(patch).map(key => [key, manual[key]]))
      assert.deepEqual(m.applyPatch(running, undo), manual)
    }
  }
})

test('Leaving orbits names each body that returns to its hand-placed position', () => {
  const s = { ...scene('Two Dawns at Longdendale'), orreryEnabled: false, moon: 3 }
  const running = m.applyPatch(s, { ...m.matchCurrentSky(s, 0), orreryRate: .01 })
  const before = m.skyAt(running, 60), after = m.skyAt({ ...running, orreryEnabled: false }, 60)
  const moves = m.skyMoves(before, after)
  assert.ok(moves.length > 0)
  for (const { id, degrees } of moves) near(degrees, apart(before.bodies[id], after.bodies[id]), 1e-9)
  assert.ok(!moves.some(({ id }) => !before.bodies[id].on && !after.bodies[id].on))
})

test('Orbits set off sideways, so no body flips over the zenith or is thrown up the sky by a drag', () => {
  // Follow the Sun of every height in the gallery through a day, two degrees at
  // a time. The higher it stands at noon, the faster its bearing goes by.
  const heights = new Map(m.presets.map((_, i) => {
    const s = { ...m.preset(i), orreryEnabled: false }
    return [Math.round(Math.abs(m.skyAt(s, 0).bodies.sun.altitude)), s]
  }))
  for (const [height, s] of heights) if (height < 75) {
    const running = { ...s, ...m.matchCurrentSky(s, 0) }, step = 2 / 360 / Math.abs(running.orreryRate * running.orrerySpin)
    const bearings = Array.from({ length: 181 }, (_, i) => m.skyAt(running, i * step).bodies.sun.azimuth), most = 2.5 / Math.cos(Math.max(45, height) * Math.PI / 180)
    for (const [i, to] of bearings.entries()) if (i) near(m.wrapDegrees(to - bearings[i - 1]), 0, most, `${height}° high, step ${i}`)
  }
  for (const name of named) {
    const s = scene(name), running = { ...s, ...m.matchCurrentSky({ ...s, orreryEnabled: false }, 41) }, before = m.skyAt(running, 41)
    for (const id of ['sun', 'moon', 'planet']) if (before.bodies[id].on) {
      const { azimuth, altitude } = before.bodies[id]
      const after = m.skyAt({ ...running, ...m.turnTo(running, id, before, azimuth + 20, 41) }, 41).bodies[id]
      near(m.wrapDegrees(after.azimuth - azimuth), 20, .01, id)
      near(after.altitude, altitude, 7, `${name} ${id}`)
    }
  }
})

test('Whatever moves a body by itself is named, and letting go leaves the body where it is set', () => {
  let moved = 0
  // Include motion in retired skies that can still be opened from a link.
  const names = [...m.presets.map(p => p.name), ...Object.keys(m.formerSettings)]
  for (const name of names) {
    const s = regressionScene(m, name), skies = [3, 4.3, 6.1, 9.7, 16].map(t => m.skyAt(m.modulate(s, t), t).bodies), set = m.skyAt(s, 3).bodies
    for (const id of m.bodyIds) if (skies[0][id].on) for (const of of ['azimuth', 'altitude']) {
      const motion = m.motionOf(s, id, of, 3), note = `${name}: ${id} ${of}`
      if (skies.some(sky => Math.abs(m.wrapDegrees(sky[id][of] - skies[0][id][of])) > .05)) {
        moved++
        assert.ok(motion || m.orbitOf(s, id) === 'running', `${note} moves and nothing says why`)
      }
      if (!motion) continue
      const still = { ...s, ...motion.release }
      assert.equal(m.motionOf(still, id, of, 3), undefined, `${note} still moves`)
      near(m.wrapDegrees(m.skyAt(still, 3).bodies[id][of] - set[id][of]), 0, .001, note)
    }
  }
  assert.ok(moved > 20, String(moved))
})

test('The words for what moves a body name every mover that reaches it', () => {
  const by = (patch, id = 'sun', of = 'azimuth') => m.motionOf({ ...m.defaults, ...patch }, id, of, 5)?.by
  const orbit = { ...m.matchCurrentSky(m.defaults, 5), orreryRate: .002 }, drift = { planet: 6, orbitSpeed: .4 }
  assert.equal(by({}), undefined)
  assert.equal(by({ routes: { sun: 1 } }), 'LFO A')
  assert.equal(by({ routes: { sun: 5 } }), 'LFO A+C')
  assert.equal(by({ routes: { sun: 18 } }), 'LFO B + Sidechain')
  assert.equal(by({ routes: { sun: 1 } }, 'sun', 'altitude'), undefined)
  assert.equal(by({ routes: { flow: 1 } }), undefined)
  assert.equal(by(drift, 'planet'), 'Drifting')
  assert.equal(by(drift, 'planet', 'altitude'), undefined)
  assert.equal(by({ ...drift, routes: { longitude: 2 } }, 'planet'), 'Drift + LFO B')
  // The orbits are a matter of their own. They are held and never let go.
  const turns = (patch, id = 'sun') => m.orbitOf({ ...m.defaults, ...patch }, id)
  assert.deepEqual([turns({}), turns(orbit), turns({ ...orbit, orreryRate: 0 }), turns({ ...orbit, sunBPower: 1, sunBTrack: 0 }, 'B')], [undefined, 'running', 'held', undefined])
  assert.equal(by(orbit), undefined)
  // A macro moves nothing until a mapping turns it.
  const target = key => ({ key, low: 0, high: 9, home: m.defaults[key], at: .5, curve: 1 }), routes = { [m.macroKeys[0]]: 1 }
  const macroMap = [{ label: 'Dawn', targets: [target('sun'), target('flow')] }]
  assert.equal(by({ macroMap }), undefined)
  assert.equal(by({ macroMap, routes }), 'Dawn')
  assert.deepEqual(m.motionOf({ ...m.defaults, macroMap, routes }, 'sun', 'azimuth', 5).release.macroMap[0].targets, [target('flow')])
})

test('Orrery detaches only the automated Octopus arm that moves this reading', () => {
  const target = (key, home, low, high) => ({ key, home, low, high, at: 50, curve: 1 })
  const source = 'octopusInput', sun = target('sun', 0, -90, 90)
  const other = [target('elevation', 30, 4, 60), target('mist', 30, 0, 90)]
  const octopus = { source, targets: [sun, ...other] }, detached = { source, targets: other }
  const s = { ...m.defaults, orreryEnabled: false, sun: 0, elevation: 30, mist: 30, octopus,
    shapeA: 'Square', depthA: 25, phaseA: 0, macroMap: [], routes: {} }
  const motion = scene => m.motionOf(scene, 'sun', 'azimuth', 0)
  assert.equal(motion(s), undefined, 'manual input')
  const active = { ...s, routes: { octopusInput: 1 } }, { by, sources, release } = motion(active)
  assert.deepEqual([by, sources, release], ['Octopus', 1, { octopus: detached }])
  const stopped = m.applyPatch(active, release)
  assert.equal(motion(stopped), undefined)
  const before = m.modulate(active, 0), after = m.modulate(stopped, 0)
  assert.notEqual(before.sun, s.sun)
  assert.equal(after.sun, s.sun)
  for (const key of [source, 'elevation', 'mist']) {
    assert.notEqual(before[key], s[key], key)
    assert.equal(after[key], before[key], key)
  }

  // A master can feed the input while also turning the Sun directly.
  const feed = target(source, 50, 0, 100), macro = { label: 'Dawn', targets: [feed] }
  const via = { ...s, macroMap: [macro], routes: { macro1: 2 } }
  assert.deepEqual(motion(via).release, { octopus: detached })
  assert.equal(motion(via).sources, 2)
  const routes = { macro1: 2, octopusInput: 16 }
  const together = { ...s, routes: { ...routes, sun: 4 }, chainLanes: { octopusInput: 33 },
    macroMap: [{ ...macro, targets: [feed, sun] }] }
  const all = motion(together)
  assert.equal(all.by, 'LFO C + Dawn + Octopus')
  assert.equal(all.sources, 22)
  assert.deepEqual(all.release, { routes, macroMap: [macro], octopus: detached })
  assert.equal(motion(m.applyPatch(together, all.release)), undefined)
  // A picture connection cannot reach a master or tempo, even if supplied directly.
  assert.equal(motion({ ...via, routes: { macro1: 16 }, chainLanes: { macro1: 33 } }), undefined)
  assert.equal(motion({ ...via, routes: { macro1: 18 }, chainLanes: { macro1: 33 } }).sources, 2)
  assert.equal(motion({ ...s, octopus: { ...octopus, source: 'audioTempo' },
    routes: { audioTempo: 16 }, chainLanes: { audioTempo: 33 } }), undefined)

  const sky = program('Spring tide')
  const latitude = target('orreryLatitude', sky.orreryLatitude, -40, 40)
  const north = target('orreryBearing', sky.orreryBearing, -90, 180)
  const orbit = { ...sky, routes: active.routes, octopus: { source, targets: [latitude, north, other[1]] } }
  const turn = m.motionOf(orbit, 'sun', 'azimuth', 5)
  assert.equal(turn.by, 'Octopus on Latitude + North')
  assert.deepEqual(turn.release, { octopus: { source, targets: [other[1]] } })
})

test('A line and its notice name every setting that is let go, when it moves more than the reading above', () => {
  const sky = { ...crowded, ...program('Spring tide') }
  const words = (routes, id = 'sun', of = 'azimuth', s = sky) => {
    const { by, freed, release } = m.motionOf({ ...s, routes }, id, of, 5)
    assert.deepEqual(release.routes, {})
    return [by, freed]
  }
  // Each of these moves every body of the model at once. North turns no height.
  for (const [key, name] of [['orreryLatitude', 'Latitude'], ['orreryBearing', 'North'], ['orreryTilt', 'Axial tilt']])
    for (const id of ['sun', 'moon', 'planet']) for (const of of key === 'orreryBearing' ? ['azimuth'] : ['azimuth', 'altitude'])
      assert.deepEqual(words({ [key]: 2 }, id, of), [`LFO B on ${name}`, `LFO B let go of ${name}.`], `${id} ${of}`)
  assert.deepEqual(words({ orreryLatitude: 1, orreryBearing: 16 }), ['LFO A + Sidechain on Latitude + North', 'LFO A + Sidechain let go of Latitude + North.'])
  // A setting that is the number itself goes without saying in the line.
  assert.deepEqual(words({ moonX: 1 }, 'moon', 'azimuth', crowded), ['Drift + LFO A', 'LFO A let go of Azimuth.'])
})

test('A dial drag tracks the pointer along each path and leaves the other bodies alone', () => {
  const skies = [
    crowded, { ...crowded, ...m.matchCurrentSky(crowded, 41) },
    ...['Twin arcs', 'Retrograde', 'Earth clock', 'Titan clock', 'Totality'].map(name => ({ ...crowded, ...program(name), orreryMoonRadius: 2,
      orreryPlanetRadius: 3, sunBPower: 1, sunCPower: 1, lunarRadius: 9, sunBTrack: 1, sunCTrack: -.5, sunBAlt: 30, orreryLunarTrack: 1 })),
  ]
  for (const s of skies) for (const id of m.bodyIds) for (const target of [-170, -20, 0, 77, 143]) {
    const before = m.skyAt(s, 41)
    const patch = m.turnTo(s, id, before, target, 41)
    const after = m.skyAt({ ...s, ...patch }, 41)
    const star = s.orreryEnabled && ['B', 'C', 'lunar'].includes(id)
    // Near the Sun a planet on a solar orbit never reaches some bearings.
    const solar = s.orreryEnabled && s.orrerySolar && id === 'planet'
    // Titan's parent passes overhead and underfoot, where a path has only two bearings.
    const overhead = s.orreryEnabled && Math.abs(after.bodies[id].altitude) > 89.9
    // A distant star can meet the lower limit of its altitude dial.
    if (!solar && !overhead && (!star || !Object.keys(patch).some(k => patch[k] === m.controls[k][1])))
      near(m.wrapDegrees(after.bodies[id].azimuth - target), 0, s.orreryEnabled ? 2e-3 : .051, `${id} to ${target}`)
    const allowed = !s.orreryEnabled ? [m.bearings[id]] : id === 'sun' ? ['orrerySeason']
      : id === 'moon' ? ['orreryMoonMean'] : id === 'planet' ? ['orreryPlanetMean'] : Object.keys(patch).filter(k => /^(sun[BC]|lunar)/.test(k))
    assert.ok(Object.keys(patch).every(k => allowed.includes(k)), id + JSON.stringify(patch))
    if (id !== 'sun') for (const other of m.bodyIds)
      if (other !== id) assert.ok(apart(before.bodies[other], after.bodies[other]) < 1e-9, `${id} moved ${other}`)
    assert.deepEqual(m.turnTo(s, id, before, before.bodies[id].azimuth, 41), {})
  }
})

test('A planet around the Sun turns to every bearing it can reach', () => {
  const s = { ...crowded, ...program('Earth clock'), orreryPlanetRadius: 3 }
  assert.ok(s.orrerySolar)
  for (let mean = -170; mean < 180; mean += 35) {
    const goal = m.skyAt({ ...s, orreryPlanetMean: mean }, 41).bodies.planet.azimuth
    const next = { ...s, ...m.turnTo(s, 'planet', m.skyAt(s, 41), goal, 41) }
    near(m.wrapDegrees(m.skyAt(next, 41).bodies.planet.azimuth - goal), 0, 2e-3, String(mean))
  }
})

test('The observatory places a body at the pointer, above or below the horizon', () => {
  for (const s of [crowded, { ...crowded, ...m.matchCurrentSky(crowded, 41) }]) {
    for (const id of ['moon', 'planet', 'B', 'lunar']) for (const [azimuth, altitude] of [[12, 40], [-140, 8], [66, -30]]) {
      const next = { ...s, ...m.placeInSky(s, id, m.skyAt(s, 41), azimuth, altitude, 41) }
      const body = m.skyAt(next, 41).bodies[id]
      near(m.wrapDegrees(body.azimuth - azimuth), 0, .01, id)
      near(body.altitude, altitude, .01, id)
    }
  }
  // The orbital Sun takes the nearest point of the year and nothing else.
  const s = program('Twin arcs')
  const goal = m.skyAt({ ...s, orrerySeason: 100 }, 0).bodies.sun
  const patch = m.placeInSky(s, 'sun', m.skyAt(s, 0), goal.azimuth, goal.altitude, 0)
  assert.deepEqual(Object.keys(patch), ['orrerySeason'])
  near(patch.orrerySeason, 100, 1e-4)
})

test('Changing speed, direction or holding the clock keeps the sky at the same instant', () => {
  const base = { ...crowded, ...program('Earth clock'), sunBPower: 1, sunCPower: 1, sunBTrack: 1, sunCTrack: 1, lunarRadius: 9 }
  for (const seconds of [0, 41, 5000, 90000]) for (const from of [.0005, -.004, 0]) {
    const s = { ...base, orreryDay: 3, orreryRate: from }
    const day = m.dayAt(s, seconds), before = m.skyAt(s, seconds)
    for (const rate of [0, .0005, -.0005, .1, -.1]) {
      const patch = m.setClock(s, seconds, day, rate)
      const next = { ...s, ...patch }
      for (const key of Object.keys(patch)) {
        const [, min, max] = m.controls[key]
        assert.ok(next[key] >= min && next[key] <= max, key)
      }
      const after = m.skyAt(next, seconds)
      for (const id of ['sun', 'moon', 'planet'])
        assert.ok(apart(before.bodies[id], after.bodies[id]) < .01, `${id} ${seconds} ${from}→${rate}`)
      assert.equal(Math.sign(next.orreryRate), Math.sign(rate))
      if (seconds <= 41) assert.deepEqual(Object.keys(patch).sort(), ['orreryDay', 'orreryRate'])
    }
  }
})

test('Winding the clock forward and back returns to the same sky', () => {
  const s = { ...program('Twin arcs'), orreryRate: 0, orreryDay: 2 }
  const there = { ...s, ...m.setClock(s, 30, 9.25) }
  near(m.dayAt(there, 30), 9.25, 1e-6)
  const back = { ...there, ...m.setClock(there, 30, 2) }
  assert.deepEqual(back, s)
  // Backward time retraces forward time.
  const forward = m.skyAt({ ...s, orreryRate: .01 }, 100), reverse = m.skyAt({ ...s, orreryRate: -.01 }, -100)
  for (const id of m.bodyIds) near(apart(forward.bodies[id], reverse.bodies[id]), 0, 1e-6)
})

test('Event search finds the staged eclipses and spaces new moons by a synodic month', () => {
  const s = { ...program('Totality'), orreryMoonPeriod: 27.322 }
  const next = m.findEvent(s, 'new', 1, 1), again = m.findEvent(s, 'new', next.day, 1)
  near(again.day - next.day, 29.53, .02)
  const previous = m.findEvent(s, 'new', next.day, -1)
  near(previous.day, 0, .001)
  assert.equal(previous.name, 'New moon')
  const full = m.findEvent(s, 'full', 0, 1)
  near(full.day, 29.53 / 2, .02)
  const eclipse = m.findEvent(s, 'eclipse', 5, -1)
  assert.equal(eclipse.name, 'Solar eclipse')
  near(eclipse.day, 0, .001)
  assert.match(eclipse.detail, /100% covered, above horizon/)
  const copper = program('Copper moon')
  assert.equal(m.findEvent(copper, 'eclipse', 5, -1).name, 'Lunar eclipse')
  // Phases held by hand draw no shadow, so no lunar eclipse is promised.
  assert.notEqual(m.findEvent({ ...copper, orreryPhaseLock: true }, 'eclipse', 5, -1)?.name, 'Lunar eclipse')
})

test('An event a few hours away is found, and one just reached is left for the one after it', () => {
  for (const name of ['Totality', 'Twin arcs', 'Earth clock', 'Titan clock']) {
    const s = program(name)
    for (const kind of s.orreryMoonRadius ? ['new', 'full', 'eclipse', 'meeting'] : ['meeting']) for (const direction of [1, -1]) {
      const event = m.findEvent(s, kind, 1, direction)
      if (!event) continue
      for (const hours of [1, 2.4, 6, 9]) {
        const found = m.findEvent(s, kind, event.day - direction * hours / 24, direction)
        near(found.day, event.day, .001, `${name}, ${kind}, ${hours} h`)
      }
      // The clock keeps six digits of a day, so it can stop a hair short.
      for (const short of [0, 1e-6]) {
        const after = m.findEvent(s, kind, event.day - direction * short, direction)
        if (after) assert.ok(direction * (after.day - event.day) > 1, `${name}, ${kind}`)
      }
    }
  }
})

test('Events jump to what the sky then shows, in both directions', () => {
  for (const name of ['Twin arcs', 'Earth clock', 'Spring tide', 'Retrograde']) {
    const s = program(name)
    for (const kind of ['new', 'full', 'eclipse', 'meeting']) for (const direction of [1, -1]) {
      const event = m.findEvent(s, kind, 4, direction)
      if (!event) continue
      assert.ok(direction * (event.day - 4) > 0)
      const there = { ...s, ...m.setClock(s, 500, event.day) }
      const { bodies, orbit } = m.skyAt(there, 500)
      if (kind === 'new') near(orbit.solarGap, event.gap, .01)
      if (kind === 'full') near(180 - orbit.solarGap, event.gap, .01)
      if (kind === 'meeting' && s.orreryMoonRadius) near(apart(bodies.moon, bodies.planet), event.gap, .01)
      if (kind === 'eclipse') assert.ok(orbit.hidden > 0 || orbit.eclipse > 0)
    }
  }
  const titan = program('Titan clock')
  assert.equal(m.findEvent(titan, 'meeting', 0, 1).name, 'Planet meets Sun')
  // A steep path never brings them together, and the name says so.
  const steep = m.findEvent({ ...titan, orreryPlanetInclination: 90, orreryPlanetNode: titan.orrerySeason + 60 }, 'meeting', 0, 1)
  assert.ok(steep.gap > 15)
  assert.equal(steep.name, 'Planet nearest Sun')
})

test('Moon phases are named from both the lit part and the direction of change', () => {
  const s = { ...program('Totality'), orreryDay: 0 }
  const name = day => m.phaseName(m.skyAt({ ...s, orreryDay: day }, 0).bodies.moon.light, m.moonWaxing(s, day))
  assert.deepEqual([0, 3.5, 7.38, 11, 14.77, 18, 22.15, 26].map(name),
    ['New', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full', 'Waning gibbous', 'Last quarter', 'Waning crescent'])
})

test('The camera frame agrees with Three for bodies inside and outside the picture', () => {
  const camera = new PerspectiveCamera(48, 16 / 9, .1, 100)
  for (const [x, y, z] of [[0, 2, 15], [6, 4, 12], [-9, 1, -8]]) {
    camera.position.set(x, y, z)
    camera.lookAt(0, 4, 0)
    camera.updateMatrixWorld(true)
    for (let azimuth = -180; azimuth < 180; azimuth += 15) for (let altitude = -80; altitude <= 80; altitude += 10) {
      const axis = m.skyAxis(azimuth, altitude)
      const p = camera.position.clone().addScaledVector(new Vector3(...axis), 50).project(camera)
      assert.equal(m.inFrame(camera, axis, 0), Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1)
    }
  }
})

test('The horizon view gives back the direction it shows and frames what the camera sees', () => {
  for (let azimuth = -175; azimuth <= 175; azimuth += 25) for (let altitude = -80; altitude <= 80; altitude += 16) {
    const { x, y } = m.toDisc(azimuth, altitude), back = m.fromDisc(x, y)
    assert.ok(Math.hypot(x, y) <= m.skyDisc + .001)
    near(back.azimuth, azimuth, 1e-6)
    near(back.altitude, altitude, 1e-6)
  }
  const camera = new PerspectiveCamera(40, 1.63, .1, 100)
  camera.position.set(9, 7, 12)
  camera.lookAt(-1, 2, 0)
  camera.updateMatrixWorld()
  const edge = m.cameraEdge(camera, 24)
  assert.equal(edge.length, 96)
  for (const [i, [across, down]] of [[0, [0, 0]], [12, [.5, 0]], [24, [1, 0]], [48, [1, 1]], [84, [0, .5]]]) {
    const axis = m.skyAxis(edge[i].azimuth, edge[i].altitude)
    const seen = m.inPicture(camera, 9 + 1000 * axis[0], 7 + 1000 * axis[1], 12 + 1000 * axis[2])
    near(seen.x, across, 1e-4)
    near(seen.y, down, 1e-4)
  }
})

test('The large glass holds the falls at one place in its picture', () => {
  const camera = new PerspectiveCamera(40, 1.63, .1, 100)
  camera.position.set(2, 4, 24)
  camera.lookAt(0, 4, 0)
  camera.updateMatrixWorld()
  for (const shape of [1100 / 704, 390 / 488]) {
    const crop = m.fallsAt(camera, shape, 1.6, .5, .6)
    assert.ok(crop.x - crop.width / 2 >= -1e-6 && crop.x + crop.width / 2 <= 1 + 1e-6)
    assert.ok(crop.y - crop.height / 2 >= -1e-6 && crop.y + crop.height / 2 <= 1 + 1e-6)
    near(crop.width * 1.63 / crop.height, shape, 1e-6)
    near(crop.x, m.inPicture(camera, 0, 4, 0).x, .02)
  }
})
