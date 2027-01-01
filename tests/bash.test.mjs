import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { exactValue, applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { bashKeys, bashPrograms } from './packages/waterfall-core/src/sim/bash-programs'
      export { zones } from './packages/waterfall-core/src/sim/zones'
      export { sendKey } from './packages/waterfall-core/src/sim/zone-effects'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const { defaults, exactValue, applyPatch, bashKeys, bashPrograms, zones, sendKey } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('Glitch & Bash programs set eighteen distortion parameters and preserve power, filters, material sends and automation', () => {
  const dials = [
    'glitch', 'tear', 'split', 'blockLoss', 'scramble', 'glitchSeed',
    'bashSort', 'bashBus', 'bashPlane', 'bashDither', 'bashHold', 'bashMosh',
    'bashHeight', 'bashWidth', 'bashBits', 'bashFlip', 'bashTrail', 'bashJitter',
  ]
  const sends = zones.map(zone => sendKey('glitch', zone))
  assert.deepEqual([...bashKeys].sort(), [...dials, ...sends, 'maskGlitch', 'bashBypass'].sort())
  const base = {
    ...defaults, ...bashPrograms['Signal collapse'], bashBypass: true, sendGlitchPool: 24.3,
    filter: 'CRT', filterMix: .38, pixel: 9, rasterLines: 360,
    maskGlitch: 89, routes: { glitch: 1, bashJitter: 16 }, gravity: 5.17,
  }
  const unique = new Set()
  for (const [name, patch] of Object.entries(bashPrograms)) {
    assert.deepEqual(Object.keys(patch).sort(), [...dials].sort(), name)
    let manual = base
    for (const key of dials) {
      assert.equal(exactValue(key, String(patch[key])), patch[key], `${name} ${key}`)
      manual = applyPatch(manual, { [key]: patch[key] })
    }
    const snapshot = dials.map(key => patch[key]).join()
    assert.ok(!unique.has(snapshot), name)
    unique.add(snapshot)
    const applied = applyPatch(base, patch)
    assert.deepEqual(manual, applied, name)
    assert.deepEqual(applied, { ...base, ...patch }, name)
  }
  assert.deepEqual(applyPatch(defaults, bashPrograms['Clean signal']), defaults)
})
