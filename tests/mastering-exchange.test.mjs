import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { readEQCurve, writeEQCurve } from './packages/waterfall-core/src/sim/eq-exchange'
      export { eqRecipes, filterChoices, outputEQDefaults } from './packages/waterfall-core/src/sim/equalizer'
    `,
  },
  bundle: true, minify: true, format: 'esm', target: 'es2022', write: false,
})
const { writeEQCurve, readEQCurve, eqRecipes, filterChoices, outputEQDefaults } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('EQ CSV preserves the complete schema across factory presets and all shape codes', () => {
  for (const preset of Object.values(eqRecipes('audio'))) {
    const csv = writeEQCurve(preset)
    assert.deepEqual(readEQCurve(csv), preset)
    const columns = preset.audioEqEFirm ? 13 : 7
    assert.ok(csv.trim().split('\r\n').every(line => line.split(',').length === columns))
  }
  for (const type of filterChoices.keys()) {
    // A muted shelf can retain the Q of its last bell. The second curve
    // is dormant in Stereo but its previous cuts must survive reloading.
    const curve = {
      ...outputEQDefaults, audioEqAOn: 0, audioEqAQ: 17.83, audioEqAGain: .01,
      audioEqSideHOn: 1, audioEqSideHType: type, audioEqSideHGain: 1.9e-9,
      audioEqSideHHz: 18392.125, audioEqTrim: -1.23456789, audioEqBypass: 1,
    }
    // An editor can pass the whole scene. Only EQ addresses may leave it.
    const csv = writeEQCurve({ ...curve, audioLevel: 43, name: '=1+2', sampleRate: 48000 })
    assert.doesNotMatch(csv, /audioLevel|=1\+2|sampleRate|48000/)
    assert.deepEqual(readEQCurve(csv), curve)
  }
})

// Author a small table from scratch to keep the field meanings independent
// of the exporter. A matching pair of swapped columns could pass round trips.
const fixture = `Tideglass EQ,1
Engine,Linear High
Mode,Mid/Side
Trim dB,-3.25
Mix %,72
Bypass,0
Oversample,1
Adaptive Q,1
Width %,115
Gain scale %,-11
Low cut Hz,27
High cut Hz,16700
Curve,Band,Enabled,Shape,Hz,Gain dB,Q
${['Secondary', 'Primary'].flatMap(lane =>
  Array.from({ length: 8 }, (_, i) => [lane, 8 - i, 1, 'Bell', 400, 0, 1].join(',')),
).join('\n')}`

test('a hand-edited curve imports named shapes, reordered bands, BOM and spreadsheet quoting', () => {
  const text = fixture.replace('Secondary,6,1,Bell,400,0,1', 'Secondary,6,0,Low cut 24 dB/oct,88,-2.72,1.22')
  const quoted = text.split('\n').map(line => line.split(',').map(value => '"' + value + '"').join(',')).join('\r\n')
  const curve = readEQCurve('\uFEFF' + quoted + '\r\n')
  assert.deepEqual(readEQCurve(text), curve)
  assert.equal(curve.audioEqMode, 1)
  assert.equal(curve.audioEqEngine, 3)
  assert.equal(curve.audioEqScale, -11)
  assert.equal(curve.audioEqWidth, 115)
  assert.equal(curve.audioEqSideFOn, 0)
  assert.equal(curve.audioEqSideFType, 9)
  assert.equal(curve.audioEqSideFHz, 88)
  assert.equal(curve.audioEqSideFGain, -2.72)
  assert.equal(curve.audioEqSideFQ, 1.22)
  assert.equal(curve.audioEqFHz, 400)
})

test('EQ CSV rejects partial data, ambiguous choices, extra addresses and invalid numbers', () => {
  for (const [original, replacement] of [
    ['Tideglass EQ,1', 'Tideglass EQ,2'], ['Bypass,0', 'Bypass,0,unexpected'],
    ['Mode,Mid/Side', 'Mode,Mono'], ['Bypass,0', 'Bypass,0.5'], ['Mix %,72', 'Mix %,101'],
    ['Trim dB,-3.25', 'Trim dB,-25'], ['Width %,115', 'Width %,1e9999'],
    ['Adaptive Q,1', 'audioLevel,42'], ['Oversample,1', '__proto__,1'],
    ['Low cut Hz,27', 'High cut Hz,17000'], ['Enabled,Shape', 'Shape,Enabled'],
    ['Primary,1,', 'Primary,2,'], ['Primary,1,', 'Secondary,9,'], ['Primary,1,', 'Primary,1,1,'],
    ['1,Bell', '2,Bell'], ['1,Bell', '1,Unknown'], ['1,Bell', '1,"Bell'],
    ...['', '19', '20001', 'NaN', 'Infinity', '1 2', '1,200', '0x100', '=440'].map(token => [',400,', ',' + token + ',']),
    [',400,0,1', ',400,24.001,1'], [',400,0,1', ',400,0,0'],
  ]) {
    const bad = fixture.replace(original, replacement)
    assert.notEqual(bad, fixture)
    assert.throws(() => readEQCurve(bad), Error, replacement)
  }
  assert.throws(() => readEQCurve(fixture.split('\n').slice(0, -1).join('\n')))
  assert.throws(() => readEQCurve(fixture + '\nPrimary,1,1,Bell,80,0,1'))
  assert.throws(() => readEQCurve(' '.repeat(17000) + fixture))
  assert.throws(() => writeEQCurve({ ...outputEQDefaults, audioEqHType: -0.1 }))
  assert.throws(() => writeEQCurve({ ...outputEQDefaults, audioEqCHz: NaN }))
})

test('a band that moves adds columns, and a still curve stays readable for older editions', () => {
  const still = writeEQCurve(outputEQDefaults)
  assert.equal(still.split('\r\n')[0], 'Tideglass EQ,1,,,,,')
  const curve = { ...outputEQDefaults, audioEqCRange: -7.5, audioEqCThreshold: -32.5, audioEqCSpectral: 1,
    audioEqSideHRange: 12, audioEqSideHAttack: 3, audioEqSideHRelease: 97 }
  const csv = writeEQCurve(curve), lines = csv.trim().split('\r\n')
  assert.equal(lines[0], 'Tideglass EQ,2,,,,,,,,,,')
  assert.ok(lines.every(line => line.split(',').length === 12))
  assert.match(csv, /Primary,3,1,Bell,[^\r]*,-7\.5,-32\.5,50,50,1\r/)
  assert.match(csv, /Secondary,8,[^\r]*,12,Auto,3,97,0\r/)
  assert.deepEqual(readEQCurve(csv), curve)
  for (const [from, to] of [['Auto', 'auto'], [',12,Auto', ',31,Auto'], ['Range dB', 'Range'], ['EQ,2', 'EQ,1'], ['EQ,2', 'EQ,3']])
    assert.throws(() => readEQCurve(csv.replace(from, to)), Error, from)
})

test('older fractional selectors export their audible choices without quantizing dials', () => {
  const data = { ...outputEQDefaults, audioEqHType: 1.5, audioEqMode: 1.49, audioEqEngine: 2.5,
    audioEqHOn: .499, audioEqOversample: .5, audioEqHGain: .027 }
  assert.deepEqual(readEQCurve(writeEQCurve(data)), { ...data, audioEqHType: 2, audioEqMode: 1,
    audioEqEngine: 3, audioEqHOn: 0, audioEqOversample: 1 })
})

test('Firm travels in v3 only when enabled and v2 keeps the original dynamics', () => {
  const old = { ...outputEQDefaults, audioEqCRange: -5, audioEqCThreshold: -26 }
  const firm = { ...old, audioEqSideHFirm: 1, audioEqCFirm: 1 }
  const text = writeEQCurve(firm)
  assert.ok(text.startsWith('Tideglass EQ,3,'))
  assert.ok(text.trim().split('\r\n').every(line => line.split(',').length === 13))
  assert.deepEqual(readEQCurve(text), firm)
  assert.throws(() => readEQCurve(text.replace('EQ,3', 'EQ,2')))
  assert.throws(() => readEQCurve(text.replace('Spectral,Firm', 'Spectral,Unknown')))
  assert.deepEqual({ ...firm, ...readEQCurve(writeEQCurve(old)) }, old)
})
