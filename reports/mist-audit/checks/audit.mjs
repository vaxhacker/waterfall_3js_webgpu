import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { litStyles } from '../../../build/styles.mjs'
import { controls, evidence, presets } from './snapshots.mjs'
const here = process.cwd()
const { outputFiles } = await build({
  stdin: {
    contents: `
 export {controls,defaults,presets,presetView} from './packages/waterfall-core/src/sim/settings'
 export {assignable} from './packages/waterfall-core/src/sim/destinations'
 export {instrumentFor} from './packages/waterfall-core/src/ui/instrument-catalog'
 export {settingLocations,otherLocations,fallbackApps} from './packages/waterfall-core/src/ui/setting-locations'
 export {appTitles} from './packages/waterfall-core/src/app-titles'
 export {settingLabel,searchSettings} from './packages/waterfall-core/src/ui/catalog'
 export {settingPlace} from './packages/waterfall-core/src/ui/setting-place'
 export {pathFor} from './packages/waterfall-core/src/ui/paths'
 export {moteSources,moteCounts} from './packages/waterfall-core/src/sim/motes'
 export {MoteAir} from './packages/waterfall-core/src/sim/mote-air'
 export {forecastAt, applyForecast} from './packages/waterfall-core/src/sim/forecast-cycle'
 export {mistActive} from './packages/waterfall-core/src/gpu/mist'
 export {shareOf} from './packages/waterfall-core/src/sim/liquid-mix'
 export {ChamberAir} from './packages/waterfall-core/src/ui/dryft-air'
 export {gustAtOrigin} from './packages/waterfall-core/src/sim/weather-input'
 export {riverFlow} from './packages/waterfall-core/src/sim/discharge'
 `,
    resolveDir: here,
  },
  plugins: [litStyles],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'empty' },
  write: false,
})
let m
try {
  m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
} catch (err) {
  console.error(err.message)
  process.exit(1)
}
const allPaths = Object.entries(m.settingLocations).flatMap(([path, keys]) =>
  keys.split(' ').map((key) => [key, path]),
)
const byKey = new Map(allPaths)

function cell(value) {
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  return String(value ?? '')
}
for (const row of controls) {
  const k = row.key,
    dial = m.controls[k],
    owner = m.instrumentFor(k),
    fallback = m.fallbackApps.get(k)
  const actual = {
    label: m.settingLabel(k),
    jump: m.settingPlace(k).name,
    indexed_path: byKey.get(k),
    other_paths: (m.otherLocations[k] ?? []).join(' | '),
    default: m.defaults[k],
    unit: dial?.[4],
    min: dial?.[1],
    max: dial?.[2],
    step: dial?.[3],
    owner: m.appTitles[owner],
    fallback: m.appTitles[fallback],
    assignable: dial ? m.assignable(k) : null,
    search_path: m.pathFor(k),
  }
  for (const [key, value] of Object.entries(actual)) assert.equal(cell(value), row[key], k + ' ' + key)
}
// Authored factory values before automation, clock changes or user edits.
const scenes = m.presets.map(({ name }, idx) => {
  const s = m.presetView(idx),
    [fog, impact] = m.moteCounts(s),
    photo = s.look === 'Photorealistic' || s.look === 'Ultra photorealistic'
  return {
    idx,
    name,
    look: s.look,
    liquid: s.liquid,
    flow: m.riverFlow(s),
    freeze: s.freeze,
    photo,
    water: m.shareOf(s, 'Water'),
    fog,
    impact,
    ...Object.fromEntries(
      'wind bearing gust mistDrift airTemp fogOpacity mistOpacity plumeDensity mistRise spray mist groundFog impactMist realVeil realPlume fogClouds fogJetOpacity plumeHeight sprayGrain jetVeil moteWind weatherCycle weather redwoodFog haze fanPower lipRocks cityBasin citySluice outfallCount outfallFlow worksEnabled realHeight realPace'
        .split(' ')
        .map((k) => [k, s[k]]),
    ),
    requested: m.mistActive(s),
  }
})

assert.equal(scenes.length, presets.length)
for (const s of scenes) {
  const outlet = (s.cityBasin > 0 || s.citySluice > 0) && s.outfallCount > 0 && s.outfallFlow > 0
  for (const [key, value] of Object.entries({ ...s, outlet })) {
    if (value !== undefined) assert.equal(cell(value), presets[s.idx][key], s.name + ' ' + key)
  }
}
console.log('Checked', controls.length, 'controls and', scenes.length, 'presets')
const search = {}
for (const word of [
  'mist drift',
  'mist',
  'fog',
  'mist opacity',
  'wind',
  'weather',
  'updraft',
  'humidity',
  'dew point',
  'crest mist',
  'impact mist',
  'ground fog',
  'waterfall mist',
]) {
  search[word] = m.searchSettings(word)
}
assert.deepEqual(search, evidence.search)
const weather = {
  ...m.defaults,
  routes: {},
  seasonStrength: 0,
  weather: 'Rain',
  weatherCycle: true,
  stormPhase: 0,
  stormRise: 10,
  stormHold: 10,
  stormClear: 10,
  stormBreak: 10,
  rain: 80,
  wind: 2,
  gust: 1,
  mistDrift: 1,
  mist: 100,
  haze: 1,
  breeze: 1,
  gustPeriod: 4,
}
const forecast = [5, 15, 25, 35].map((time) => {
  const s = { ...weather }
  m.applyForecast(s, time)
  return {
    time,
    phase: m.forecastAt(s, time).phase,
    wind: s.wind,
    gust: s.gust,
    mist: s.mist,
    mistDrift: s.mistDrift,
    haze: s.haze,
    rain: s.rain,
  }
})
assert.deepEqual(forecast, evidence.forecast)
// Hold the landing at one wet point while varying one parameter at time t = 3.
const hand = {
  ...weather,
  wind: 2,
  gust: 1.5,
  pi: Math.PI,
  weatherCycle: false,
  impactMist: 64,
  groundFog: 50,
  mistOpacity: 0.6,
  realPlume: 0.45,
  realHeight: 6.4,
  moteWind: 1,
}
const air = new m.MoteAir(),
  placement = (patch) => {
    const s = { ...hand, ...patch }
    air.update(s, undefined, 3, () => ({ x: 0, z: 0, cover: 1, flow: 1 }))
    return Object.fromEntries(
      ['fog', 'mist'].map((key) => [
        key,
        Array.from({ length: air.released(key) }, (_, i) => {
          const a = air.place(key, i)
          return [a.x, a.y, a.z, a.alpha]
        }),
      ]),
    )
  }
const original = placement({}),
  deltas = {}
for (const [k, v] of Object.entries({
  bearing: 90,
  gust: 0,
  mistDrift: 0,
  wind: -2,
  fanPower: 28,
  moteWind: 0,
  mistRise: 0,
  realPlume: 0,
  plumeDensity: 0,
  mist: 0,
  mistOpacity: 0,
})) {
  const test = placement({ [k]: v })
  deltas[k] = Object.fromEntries(
    ['fog', 'mist'].map((key) => [
      key,
      test[key].length
        ? Math.max(
            ...test[key].map((pos, i) =>
              Math.hypot(...pos.slice(0, 3).map((v, j) => v - original[key][i][j])),
            ),
          )
        : 'off',
    ]),
  )
}
assert.deepEqual(
  { originAt3: m.gustAtOrigin(hand, 3) * hand.wind, wind: hand.wind },
  { originAt3: evidence.air.originAt3, wind: evidence.air.wind },
)
for (const [key, delta] of Object.entries(deltas))
  for (const [layer, value] of Object.entries(delta)) {
    const expected = evidence.air.deltas[key][layer]
    assert.ok(value === expected || Math.abs(value - expected) < 1e-9, key + ' ' + layer)
  }
console.log('gust at 3s', m.gustAtOrigin(hand, 3) * hand.wind, 'deltas', deltas)
assert.equal(m.gustAtOrigin(hand, 3) * hand.wind, -1)
assert.deepEqual(deltas.bearing, { fog: 0, mist: 0 })
assert.deepEqual(deltas.mistDrift, { fog: 0, mist: 0 })
assert.equal(forecast[3].mist, 35)
assert.ok(deltas.wind.mist > 1)
assert.ok(deltas.mistRise.mist > 1)
assert.equal(deltas.mistRise.fog, 0)
assert.equal(search['mist opacity'].length, 2)
export { m as lab, scenes }

// Static source readings. Each case starts with a new chamber and no prior transit.
const sourceCases = []
for (const [name, patch] of [
  ['steady', {}],
  ['river off', { flow: 0 }],
  ['chutes only', { flow: 0, cityBasin: 1, outfallCount: 2, outfallFlow: 1 }],
  ['complete boil-away', { boilAway: 1 }],
  ['fully frozen', { freeze: 100 }],
  ['zero opacity', { mistOpacity: 0 }],
]) {
  const s = {
    ...m.defaults,
    flow: 10.5,
    fallDirection: 1,
    worksEnabled: false,
    freeze: 0,
    boilAway: 0,
    cityBasin: 0,
    citySluice: 0,
    outfallCount: 0,
    impactMist: 64,
    mistOpacity: 0.5,
    groundFog: 35,
    fogOpacity: 0.5,
    ...patch,
  }
  const chamber = new m.ChamberAir(() => ({ settings: s, live: s, seconds: 3 }))
  const layers = chamber.readings()
  const [fog, impact] = m.moteCounts(s)
  sourceCases.push({
    name,
    flow: s.flow,
    sources: m.moteSources(s),
    falls: chamber.sources.falls,
    fog,
    impact,
    meter: layers.find((r) => r.id === 'mist'),
  })
}
assert.deepEqual(sourceCases, evidence.sources)
assert.equal(sourceCases[2].falls, true)
assert.equal(sourceCases[2].sources.impact, false)
assert.equal(sourceCases[3].meter.cause, 'falls stopped')
assert.equal(sourceCases[3].flow, 10.5)
assert.ok(sourceCases.every((r) => r.fog === 35))
