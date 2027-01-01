import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compactShader } from '../build/shader-text.mjs'
import { clocksHanded, settingsInClocks } from './shader-clocks.mjs'
import { topLevelShaders } from './wgsl-parts.mjs'

const shaders = topLevelShaders()
const handed = clocksHanded(Object.values(shaders))
const found = (clock) => Object.fromEntries(Object.entries(shaders).flatMap(([file, text]) => {
  const settings = [...new Set(settingsInClocks(text, handed).filter((place) => place.clock === clock).map(({ setting }) => setting))].sort()
  return settings.length ? [[file, settings.join(' ')]] : []
}))

const falls = {
  // Drops from the tips of the ice.
  'falls.wgsl': 'fangTips jetSection.y',
  // The threads lie closer across the melt, where no clock runs.
  'lava-blaze.wgsl': 'striae.x',
  'lava-fire.wgsl': 'striae.x',
  // The wakes in liquid metal.
  'pool.wgsl': 'fluid.z metalFoot.z physics.x physics.z waves.y',
}
const scene = {
  'aquarium.wgsl': 'enamel.w physics.x school.w tank.y thermal.w thermal.z',
  'botany.wgsl': 'nocturne.x',
  'breakfast.wgsl': 'flight.y flight.z',
  'common.wgsl': 'beat.x checkGrid.w checkGrid.x checkGrid.z fractal.z',
  'desktop.wgsl': 'enamel.w',
  'digital.wgsl': 'code.y code.z horizon.x scanline.x scanline.y terminal.z',
  'dive-bubbles.wgsl': 'bubbleCell.x bubbleCell.y fluid.y physics.x pool.z',
  'drawing.wgsl': 'celFilm.x',
  'drop-profile.wgsl': 'dropWave.y',
  'effluent.wgsl': 'fluorescence.w',
  'elements.wgsl': 'leaves.z',
  'falls.wgsl': 'cascadePhase.z physics.x rings spray.z',
  'forge.wgsl': 'forgeGear.w',
  'foundry.wgsl': 'cityCloud.z cityGlow.w ice.x physics.x',
  'frog.wgsl': 'pondSites',
  'lava-blaze.wgsl': 'lavaFire.y physics.x',
  'lava-fire.wgsl': 'physics.x',
  'macaw.wgsl': 'birds.x flock.w flock.x flock.y',
  'machines.wgsl': 'machineDrive.w machineLight.w',
  'marine.wgsl': 'school.w',
  'monitor.wgsl': 'enamel.w',
  // The seed of the particles, which nothing moves by itself.
  'motes.wgsl': 'moteAir.x',
  'neon.wgsl': 'neonRange.w neonRange.y',
  // The basin in the window of TOXIC. Its frequency comes from packages/waterfall-core/src/sim/effluent-clock.ts.
  'outfall.wgsl': 'fluorescence.w',
  'palm-grove.wgsl': 'frond.w',
  'palms.wgsl': 'frond.w',
  'planetarium.wgsl': 'worldCloud',
  'pond-film.wgsl': 'pondBed.w pondLife.x pondSites',
  'pool.wgsl': 'isleTurn.z skipping.z slick.y sludge.y sludge.z',
  'post.wgsl': 'airLens.y emulsion.x enamel.w fractal.z signal.x',
  'printmaking.wgsl': 'engraved.y offsetInk.x',
  'rainbow.wgsl': 'prismExtent.w',
  'skycity.wgsl': 'cityCloud.z ice.x',
  'traces.wgsl': 'enamel.w oscillo.z',
  'tree-roots.wgsl': 'frond.w',
  'veil.wgsl': 'shardOrbit.w veilFold.w',
  'waterfront.wgsl': 'isleTurn.z',
  'weather.wgsl': 'thermal.y',
  'web-light.wgsl': 'webMotion.y webOrbit.z',
}

// A setting times the time a scene has been open puts a pattern somewhere else as
// soon as the setting moves. After a day a slider or a morph then sends it past by
// the thousand. Give a layer of the water a name in packages/waterfall-core/src/sim/layer-clocks.ts and take
// its pace through clockScaled.
test('no setting is multiplied into a clock of the falls, save for these', () => {
  assert.deepEqual(found('falls'), falls)
})

// These were there before that rule. A new one needs a sum of its own on the
// processor, as packages/waterfall-core/src/sim/pace-clocks.ts, packages/waterfall-core/src/sim/layer-clocks.ts and the clocks in
// packages/waterfall-core/src/sim/optics.ts have.
test('no further setting is multiplied into the time of the scene', () => {
  assert.deepEqual(found('scene'), scene)
})

test('those checks see a setting through names, brackets and vectors', () => {
  const settings = (line) => settingsInClocks(compactShader(`fn a(){${line}}`)).map(({ clock, setting }) => `${clock} ${setting}`)
  for (const [line, ...wanted] of [
    ['let a=g.eye.w*g.waves.y;', 'scene waves.y'],
    ['let a=sin(.3*g.waves.y*g.eye.w+2.);', 'scene waves.y'],
    ['let pace=2.*g.waves.y;let t=g.eye.w;let a=(t+k)*pace;', 'scene waves.y'],
    ['let a=noise(vec2f(x,g.eye.w+k)*g.waves.y);', 'scene waves.y'],
    ['let a=g.eye.w/(1.+g.waves.y);', 'scene waves.y'],
    ['let a=clockCells(fallFlight(t),6.*g.cell.x,0.);', 'falls cell.x'],
    ['let by=vec2f(1.,g.cell.x);let a=fallScaled(p,by);', 'falls cell.x'],
    ['let a = sin( g.eye.w * 2. * PI * g.waves.y );', 'scene waves.y'],
    ['let a = 1. - (2. * cos(g.eye.w\n      * g.waves.y)); // by g.wind.x', 'scene waves.y'],
    ['let a=sin(g.eye.w*2.)*g.waves.y;'],
    ['let a=g.eye.w*2.+g.waves.y;'],
    ['let a=clockScaled(fallFlight(t),6.*g.cell.x,FOLDS);'],
  ]) assert.deepEqual(settings(line), wanted, line)
})

test('those checks follow the time of the scene into the functions that get it', () => {
  const text = `
fn ring(at:f32,t:f32)->f32{return sin(at-t*g.waves.y);}
fn wave(at:vec2f,now:f32)->f32{return ring(at.x*g.wind.x,now);}
fn a()->f32{let t=g.eye.w;return wave(vec2f(1.),t);}
fn b(t:f32)->f32{return t*g.waves.z;}
fn c()->f32{return b(.5);}`
  assert.deepEqual(settingsInClocks(text).map(({ line, clock, setting }) => `${line} ${clock} ${setting}`), ['2 scene waves.y'])
})
