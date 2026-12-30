import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { transferEQ } from '../build/sdk-eq.mjs'

const read = async path => JSON.parse(await readFile(path, 'utf8'))

async function files(t) {
  const dir = await mkdtemp(join(tmpdir(), 'sdk-eq-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const source = join(dir, 'source.json')
  const setup = join(dir, 'setup.json')
  const edited = join(dir, 'edited.json')
  const scene = await read('tests/fixtures/mix-v1.json')
  scene.settings.effectChains = { Falls: ['Glue', 'EQ'], Master: ['Tape', 'Glue', 'EQ'], TapeB: [] }
  await writeFile(source, JSON.stringify(scene))
  return { dir, source, setup, edited, scene }
}

test('a real v1 scene exports authored Falls values and reopens the edited EQ on Master', async t => {
  const { source, setup, edited, scene, dir } = await files(t)
  await transferEQ(['export', source, 'Falls', setup])
  const file = await read(setup)
  assert.equal(file.kind, 'waterfall.eq')
  assert.equal(file.schema, 1)
  assert.equal(file.implementationVersion, (await read('package.json')).version)
  assert.equal(Object.keys(file.values).length, 91)
  // The historical strip uses other addresses and has a live route on Bass.
  assert.equal(file.values.audioEqAGain, scene.settings.audioMixFallsBass)
  assert.equal(file.values.audioEqCGain, scene.settings.audioMixFallsMid)
  Object.assign(file.values, {
    audioEqMode: 1, audioEqEngine: 3, audioEqOversample: 1, audioEqBypass: 1, audioEqTrim: -4.512, audioEqSideHOn: 0, audioEqSideHHz: 739.5,
  })
  await writeFile(setup, JSON.stringify(file))
  await transferEQ(['apply', source, 'Master', setup, edited])
  assert.deepEqual(await read(edited), { ...scene, settings: { ...scene.settings, ...file.values } })
  assert.deepEqual(await read(source), scene)
  assert.deepEqual(await read(setup), file)
  const again = join(dir, 'round-trip.json')
  await transferEQ(['export', edited, 'Master', again])
  assert.deepEqual(await read(again), file)

  // A strip uses local addresses, even when the EQ is absent from its rack.
  const strip = join(dir, 'strip.json')
  await transferEQ(['apply', source, 'TapeB', setup, strip])
  const result = await read(strip)
  assert.equal(result.settings.audioTapeBBass, file.values.audioEqAGain)
  assert.equal(result.settings.audioFxTapeBEqSideHHz, 739.5)
  assert.equal(result.settings.audioEqTrim, undefined)
  assert.deepEqual(result.settings.effectChains, scene.settings.effectChains)
  assert.deepEqual(result.settings.routes, scene.settings.routes)
  const stripSetup = join(dir, 'return.json')
  await transferEQ(['export', strip, 'TapeB', stripSetup])
  assert.deepEqual(await read(stripSetup), file)
})

test('scene export resolves fractional EQ choices like playback and preserves continuous values', async t => {
  const { source, setup, scene } = await files(t)
  Object.assign(scene.settings, {
    audioEqEngine: 1.5, audioEqOversample: 0.49, audioEqBypass: 0.5, audioEqMode: 1.6,
    audioEqAdaptive: 0.35, audioEqSideHOn: 0.75, audioEqSideHType: 2.1,
    audioEqMix: 51.32, audioEqTrim: -1.2345, audioEqSideHHz: 570.5,
  })
  await writeFile(source, JSON.stringify(scene))
  await transferEQ(['export', source, 'Master', setup])
  const { values } = await read(setup)
  assert.deepEqual([values.audioEqEngine, values.audioEqOversample, values.audioEqBypass, values.audioEqMode], [2, 0, 1, 2])
  assert.deepEqual([values.audioEqAdaptive, values.audioEqSideHOn, values.audioEqSideHType], [0, 1, 2])
  assert.deepEqual([values.audioEqMix, values.audioEqTrim, values.audioEqSideHHz], [51.32, -1.2345, 570.5])
  assert.deepEqual(await read(source), scene)
})

test('bad inputs leave no output and neither command can overwrite a file', async t => {
  const { source, setup, edited, scene } = await files(t)
  await assert.rejects(transferEQ(['export', source, 'Falls']), /node build\/sdk-eq/)
  await assert.rejects(transferEQ(['export', source, 'unknown', edited]), /Unknown track/)
  await assert.rejects(transferEQ(['export', source, 'Falls', source]), { code: 'EEXIST' })
  await transferEQ(['export', source, 'Falls', setup])
  await assert.rejects(transferEQ(['apply', source, 'Master', setup, source]), { code: 'EEXIST' })
  assert.deepEqual(await read(source), scene)
  const file = await read(setup)
  file.values.audioEqSideHOn = 0.5
  await writeFile(setup, JSON.stringify(file))
  await assert.rejects(transferEQ(['apply', source, 'Master', setup, edited]), /audioEqSideHOn/)
  for (const [patch, message] of [
    [{ version: 2 }, /scene version/],
    [{ crossfader: {} }, /crossfader/],
    [{ physics: null }, /scene structure/],
    [{ camera: { ...scene.camera, radius: -10 } }, /number/],
  ]) {
    await writeFile(source, JSON.stringify({ ...scene, ...patch }))
    await assert.rejects(transferEQ(['export', source, 'Falls', edited]), message)
  }
  await writeFile(source, '{')
  await assert.rejects(transferEQ(['export', source, 'Falls', edited]), SyntaxError)
  await assert.rejects(readFile(edited), { code: 'ENOENT' })
})

test('editing a legacy parent strip cannot change an inherited child EQ', async t => {
  const { source, setup, edited, scene } = await files(t)
  // Before the mixer split Apollo into its own strip, it inherited Field.
  scene.settings.audioApollo = 17
  await writeFile(source, JSON.stringify(scene))
  await transferEQ(['export', source, 'Falls', setup])
  await assert.rejects(transferEQ(['apply', source, 'Field', setup, edited]), /change other settings/)
  await assert.rejects(readFile(edited), { code: 'ENOENT' })
  assert.deepEqual(await read(source), scene)
})
