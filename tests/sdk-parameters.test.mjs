import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['packages/sdk/parameters.ts'], bundle: true, write: false,
  format: 'esm', platform: 'neutral', target: 'es2022',
})
const { defineDials, extendDials, dialOptions, readDialPatch, deviceDefaults, deviceProgram, readDevicePatch } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)
const base = defineDials({ gain: [0, 'Gain', -12, 12, 0.5, 'dB', 'Change level'] })
const bank = extendDials(base, { mix: [100, 'Mix', 0, 100, 1, '%', 'Wet signal'] })

test('an SDK field takes its bounds and hint from the same definition as its defaults', () => {
  const change = () => {}
  assert.deepEqual(dialOptions(bank, 'gain', -5, change), {
    label: 'Gain', min: -12, max: 12, step: 0.5, unit: 'dB', tip: 'Change level', value: -5, change,
  })
  assert.deepEqual(base.defaults, { gain: 0 })
  assert.deepEqual(bank.defaults, { gain: 0, mix: 100 })
  const patch = { gain: 1.125 }
  const values = readDialPatch(bank, patch)
  patch.gain = 0
  assert.deepEqual(values, { gain: 1.125 })
  assert.deepEqual(readDialPatch(bank, { mix: 0, gain: -12 }), { mix: 0, gain: -12 })
})

test('invalid dial patches leave the original values intact and never invoke accessors', () => {
  let read = false
  const target = { ...bank.defaults }
  for (const patch of [
    null, [], 3, { other: 0 }, { constructor: 3 }, { [Symbol()]: 3 },
    { get gain() { read = true; return 1 } },
    ...[null, '1', -1, 101, NaN, Infinity].map(mix => ({ gain: 1, mix })),
  ]) {
    assert.throws(() => Object.assign(target, readDialPatch(bank, patch)), /dial/i)
    assert.deepEqual(target, bank.defaults)
  }
  assert.equal(read, false)
})

test('a device snapshot rejects getters and foreign fields, and each program starts clean', () => {
  const spec = {id:'fixture',dials:[
    {key:'cut',label:'Cut',min:0,max:10,step:.25,value:3},
    {key:'bank',label:'Bank',min:0,max:1,step:1,value:0,hidden:true},
  ],presets:[{name:'Up',patch:{cut:4.125}},{name:'Next',patch:{bank:1}}]}
  let read = false
  for (const bad of [{cut:1}, {cut:1, bank:0.5}, {cut:NaN,bank:1}, {cut:1,bank:1,extra:0},
    Object.create({bank:0},{cut:{value:3},alien:{value:1}}), {get bank(){read=true; return 1},cut:1}])
    assert.throws(() => readDevicePatch(spec,bad))
  assert.equal(read,false)
  const patch = deviceProgram(spec,0)
  assert.deepEqual(patch,{cut:4.125,bank:0})
  patch.bank=1
  assert.deepEqual(deviceProgram(spec,1),{cut:3,bank:1})
  assert.deepEqual(deviceDefaults(spec),{cut:3,bank:0})
  assert.throws(()=>deviceProgram(spec,2))
})
