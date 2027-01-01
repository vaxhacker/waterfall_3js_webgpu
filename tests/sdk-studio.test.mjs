import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { coreOwner } from '../build/sdk-boundary.mjs'
import { policy, publicNames } from '../build/sdk-check.mjs'
import { hostFiles, studioPlan } from '../build/sdk-studio.mjs'

test('the actual shell, startup scripts and workers use only exported SDK and peer paths', async () => {
  const { files, manifest, imports } = await studioPlan()
  const names = publicNames(manifest)
  for (const file of hostFiles) {
    assert.ok(!files.has(file))
    assert.ok(imports[file].some(id => names.has(id)), file)
  }
  assert.ok(imports['packages/waterfall-core/src/main.ts'].includes('@waterfallsim/studio/app/launch'))
  assert.equal(manifest.exports['./app/launch'], './src/launch.ts')
  // Exercise a side-effect registration, a lazy editor and a type-only reference.
  for (const name of ['runtime', 'ui/desktop', 'ui/event-capture', 'ui/app-preset-manager', 'ui/quick-morph']) {
    assert.ok(imports['packages/waterfall-core/src/launch.ts'].includes('@waterfallsim/studio/' + name))
  }
  for (const file of files) assert.equal(coreOwner(file), undefined, file)
  assert.ok(files.has('packages/waterfall-core/src/gpu/video-effects.wgsl'))
  assert.equal(manifest.exports['./ui/desktop-window'], './src/ui/desktop-window.ts')
  assert.ok(files.has('packages/waterfall-core/src/lab.ts'))
  const sdk = JSON.parse(await readFile('packages/waterfall-core/sdk/package.json', 'utf8'))
  assert.equal(manifest.peerDependencies[sdk.name], sdk.version)
  // Every shipped source file has a public name. Resources and the ambient
  // declarations are the only non-module files.
  const code = [...files].filter(file => file.endsWith('.ts')).sort()
  const exported = Object.values(manifest.exports).filter(path => path.endsWith('.ts')).map(path => 'packages/waterfall-core/' + path.slice(2)).sort()
  assert.deepEqual(code, exported)
})

test('the public map cannot hide a wildcard, shadow a package entry or export the product', async () => {
  const sdk = JSON.parse(await readFile('packages/waterfall-core/sdk/package.json', 'utf8'))
  const check = entries => policy(sdk, { name: '@waterfallsim/studio', exports: entries })
  assert.throws(() => check({ './*': './ui/*' }), /explicit/)
  assert.throws(() => check({ './a': './lab.ts', './b': './lab.ts' }), /Duplicate/)
  for (const path of [...hostFiles.map(file => './' + file.slice('packages/waterfall-core/src/'.length)), './ui/range-field.ts',
    './sim/history-tree.ts', '../other.ts', './ui/../lab.ts', './assets.d.ts'])
    assert.throws(() => check({ './bad': path }), /Invalid Studio/)
})
