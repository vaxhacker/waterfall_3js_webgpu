import assert from 'node:assert/strict'
import { stat } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { deer, deerChoices } from './src/sim/deer'
      export * from './src/sim/placed-deer'
      export { validateSettings } from './src/sim/config'
      export { groundUnder, landOf } from './src/gpu/deer-sites'
      export { walk } from './src/gpu/deer-gait'
      export { deerMotion } from './src/gpu/deer-motion'
      export { poseFloats, solvePose } from './src/gpu/deer-pose'
      export { rigOf } from './src/gpu/deer-rig'
      export { drawLand, poolArea } from './src/ui/deer-land'
      export { Herding, herdingOf } from './src/ui/herding'
      export { herdInView, isPlain, isWhole, looksOf } from './src/ui/herd-view'
      export { coverOf, openingShots, pictureShapes } from './src/ui/opening-view'
      export { antlers, coat, hushIdle, hushKeys, hushLooks, watching } from './src/ui/hush-settings'
      export { otherLocations } from './src/ui/setting-locations'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const h = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const scene = (name) => {
  const s = m.preset(m.presets.findIndex((p) => p.name === name))
  return { s, terrain: m.landscapes.read(s).terrain }
}
const { s: base, terrain } = scene('Golden Hour')
const herding = (deer) => new h.Herding({ ...base, deer }, terrain)
const buck = { role: 'male', stance: 'Standing' }
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('HUSH holds every deer setting once', () => {
  const all = ['deer', ...Object.keys(h.deer.controls), ...Object.keys(h.deerChoices)].sort()
  assert.deepEqual([...h.hushKeys].sort(), all)
  assert.deepEqual(Object.keys(h.otherLocations).filter((key) => h.otherLocations[key].includes('Apps › HUSH')).sort(), all)
})

test('every look sets every deer setting and stands on the ground of very different scenes', () => {
  for (const at of ['Golden Hour', 'Hidden Sanctuary', 'Milkweed at Noon']) {
    const { s, terrain } = scene(at)
    for (const [name, look] of Object.entries(h.hushLooks)) {
      assert.deepEqual(Object.keys(look).sort(), [...h.hushKeys].sort(), name)
      const { herd, slots } = new h.Herding(h.validateSettings({ ...s, ...look }), terrain)
      assert.equal(herd.length, slots.filter(Boolean).length, `${name}: every deer finds a place in ${at}`)
      for (const deer of herd) assert.equal(deer.stance, slots[deer.slot].stance, `${name}: ${deer.animal.role} in ${at}`)
    }
  }
})

test('every look shows a whole deer in the opening picture, on a phone held upright and on a computer', () => {
  assert.deepEqual(h.pictureShapes, [390 / 844, 1440 / 900])
  const wide = ['Ice Cathedral', 'First Snow', 'Hailstone', 'Milkweed at Noon']
  for (const at of ['Golden Hour', 'The Drowned Arcade', 'Silver Meadow', 'Caldera', 'Paper Canyon', 'The Sunken Forum', 'Lunar Falls', 'Four Stacks', ...wide]) {
    const { s, terrain } = scene(at)
    for (const [name, look] of Object.entries(h.hushLooks)) {
      const there = h.validateSettings({ ...s, ...look, deer: h.herdInView({ ...s, ...look }, terrain) }), { herd } = new h.Herding(there, terrain), land = h.landOf(there, terrain), cover = h.coverOf(there, terrain, land)
      const [phone, desk] = h.openingShots(there, terrain).map((shot) => herd.filter((deer) => h.isWhole(shot, deer, land)).map((deer) => h.isPlain(shot, deer, cover)))
      assert.ok(desk.includes(true), `${name}: no whole deer in plain sight on a computer in ${at}`)
      // An upright phone opens these on the falls and the pool, with no ground in sight.
      if (!wide.includes(at)) {
        assert.ok(phone.length, `${name}: no whole deer on a phone in ${at}`)
        // The reeds of this shore stand in front of whoever drinks there.
        assert.ok(phone.includes(true) || `${at}, ${name}` === 'Silver Meadow, Drinking at dusk', `${name}: plants hide the deer on a phone in ${at}`)
      }
      assert.equal(herd.length, h.readDeer(look.deer).filter(Boolean).length, `${name}: somebody is missing in ${at}`)
    }
  }
})

test('the doe of the fallow herd walks in most scenes, with every hoof in reach of the ground', () => {
  const names = ['Hidden Sanctuary', 'Golden Hour', 'The Drowned Arcade', 'Ember Grotto', 'First Snow', 'Jade Monsoon', 'Red Maple Pass', 'Silver Meadow', 'Hailstone', 'Caldera', 'Paper Canyon', 'Lunar Falls'], still = [], out = new Float32Array(h.poseFloats)
  for (const at of names) {
    const { s, terrain } = scene(at), there = { ...s, ...h.hushLooks['Fallow herd'] }, doe = new h.Herding({ ...there, deer: h.herdInView(there, terrain) }, terrain).herd.find(({ stance }) => stance === 'Walking')
    if (!doe.route.length) still.push(at)
    const rig = h.rigOf(doe.animal), rest = h.deerMotion(doe, { deerMovement: 0, deerAlert: 0 }, 0)
    for (const path of doe.route) for (let gone = 0; gone <= path.length; gone += .02) {
      const pose = h.walk(doe, path, gone), { spot } = h.solvePose(rig, { ...rest, ...pose }, out, 0, doe.size)
      for (const [i, joint] of ['pasternL', 'pasternR', 'fetlockL', 'fetlockR'].entries()) if (!pose.feet[i].fold) {
        // On level ground this comes to 1.2 of the height at rest, as the heel lifts, and to more on a step down.
        const up = pose.y + doe.size * spot[joint].y - pose.feet[i].y
        assert.ok(up > 0 && up < 1.8 * doe.size * rig.at[joint][1], `${at}: ${joint} ${up.toFixed(3)} m over its hoof after ${gone.toFixed(2)} m`)
      }
    }
  }
  assert.ok(still.length < 5, `she stands still in ${still.join(', ')}`)
})

test('a look keeps its name wherever its deer stand, and loses it with one of them', () => {
  const look = h.hushLooks['Red stag'], herd = h.readDeer(look.deer), named = (deer) => h.looksOf(h.hushLooks, { ...base, deer })['Red stag'].deer === deer
  assert.ok(named(look.deer))
  assert.ok(named(h.writeDeer(herd.map((deer) => deer && { ...deer, x: deer.x + 1, heading: 10 }))))
  assert.ok(!named(h.writeDeer(herd.slice(0, 2))))
  assert.ok(!named(h.writeDeer(herd.map((deer) => deer && { ...deer, stance: 'Lying down' }))))
})

test('deer are added beside each other until the scene is full', () => {
  let text = '', chosen = -1
  for (let i = 0; i < h.deerLimit; i++) {
    const added = herding(text).add(buck, chosen)
    assert.equal(added.slot, i)
    ;({ slot: chosen, deer: text } = added)
    assert.equal(herding(text).herd.length, i + 1, `deer ${i + 1} has a place`)
  }
  assert.equal(herding(text).full, true)
  assert.equal(herding(text).add(buck), undefined)
  // The place of one that left goes to the next, and the others stay.
  const without = herding(herding(text).remove(4)), again = without.add(buck, 0)
  assert.equal(without.at(4), undefined)
  assert.equal(again.slot, 4)
  assert.equal(without.chosen(4), 0, 'the first one takes over the ring')
  assert.equal(herding('').chosen(3), -1)
})

test('a deer goes where the hand puts it, and turns on the spot', () => {
  const { deer } = herding('').add(buck), start = herding(deer), held = start.hold(0)
  assert.equal(held.before, deer)
  const moved = herding(held.to(4.4, 3.2))
  assert.ok(apart(moved.at(0), { x: 4.4, z: 3.2 }) < .8)
  // Every step counts from the start, so a full turn comes back to where it was.
  let turned
  for (let angle = 0; angle <= 360; angle += 15) turned = held.face(held.heading + angle)
  assert.equal(turned, held.face(held.heading))
  assert.ok(apart(herding(turned).at(0), start.at(0)) < .15)
  // Far outside the scene it stays at the nearest ground, or where it was.
  const far = held.to(900, 900)
  assert.ok(far === undefined || h.readDeer(far)[0])
  assert.equal(h.readDeer(start.change(0, { stance: 'Lying down' }))[0].stance, 'Lying down')
})

test('a hand over the falls learns where the deer stands instead', () => {
  const { deer } = herding('').add(buck, -1, { x: 3.1, z: 2.6 }), falls = { x: -.7, z: -2 }, there = herding(herding(deer).hold(0).to(falls.x, falls.z))
  assert.ok(apart(there.at(0), falls) > 1, 'nobody stands under the falls')
  assert.equal(there.missed(0, falls), falls)
  assert.equal(there.missed(0, there.at(0)), undefined)
  assert.equal(there.missed(0, undefined), undefined)
})

test('the map shows water, land and white water where the scene has them', () => {
  const { x, z, across } = h.poolArea, w = 100, tall = 96, pixels = h.drawLand(terrain, h.poolArea, w, tall), ground = h.groundUnder(terrain)
  const mean = { water: [0, 0, 0, 0], land: [0, 0, 0, 0] }
  for (let j = 0; j < tall; j++) for (let i = 0; i < w; i++) {
    const at = 4 * (j * w + i), wx = x + (i + .5) * across / w, wz = z + (j + .5) * across / w, y = ground(wx, wz)
    assert.equal(pixels[at + 3], 255)
    if (wz < 1 || Math.abs(y) < .2) continue
    const sum = mean[y < 0 ? 'water' : 'land']
    for (let k = 0; k < 3; k++) sum[k] += pixels[at + k]
    sum[3]++
  }
  const [r, , b] = mean.water.map((v) => v / mean.water[3]), [lr, , lb] = mean.land.map((v) => v / mean.land[3])
  assert.ok(mean.water[3] > 500 && mean.land[3] > 500, 'both are on it')
  assert.ok(b >= r && lr > lb + 20, `water ${r.toFixed()}/${b.toFixed()}, land ${lr.toFixed()}/${lb.toFixed()}`)
  const foot = 4 * (Math.floor((-2.7 - z) / across * w) * w + Math.floor((-.72 - x) / across * w))
  assert.ok(pixels[foot] > 190, 'the falls are white')
})

test('a slider that does nothing says why', () => {
  const still = { ...base, deerMovement: 0, deerAntlers: 0, routes: {} }
  assert.match(h.hushIdle('deerAlert', still), /Raise Movement/)
  assert.match(h.hushIdle('deerVelvet', still), /Raise Antler age/)
  assert.equal(h.hushIdle('deerAlert', { ...still, routes: { deerMovement: 1 } }), undefined)
  for (const key of [...h.watching, ...h.antlers, ...h.coat]) assert.equal(h.hushIdle(key, { ...still, deerMovement: .4, deerAntlers: .5 }), undefined)
})

test('the pictures of the heads and poses stay small', async () => {
  for (const name of ['deer-heads', 'deer-poses']) assert.ok((await stat(`src/ui/samples/${name}.webp`)).size < 90_000, name)
})
