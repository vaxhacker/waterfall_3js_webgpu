import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { coreOwner } from '../build/sdk-boundary.mjs'
import { dependency, hostFiles, publicNames, studioPlan } from '../build/sdk-studio.mjs'

test('the actual shell, startup scripts and workers use only exported SDK and peer paths', async () => {
  const { files, manifest, imports } = await studioPlan()
  const names = publicNames(manifest)
  for (const file of hostFiles) {
    assert.ok(!files.has(file))
    assert.ok(imports[file].some(id => names.has(id)), file)
  }
  // Exercise a side-effect registration, a lazy editor and a type-only reference.
  for (const name of ['runtime', 'ui/event-capture', 'ui/app-preset-manager', 'ui/quick-morph']) {
    assert.ok(imports['src/main.ts'].includes('@waterfallsim/studio/' + name))
  }
  for (const file of files) assert.equal(coreOwner(file), undefined, file)
  assert.ok(files.has('src/gpu/video-effects.wgsl'))
  assert.ok(files.has('src/lab.ts'))
  const sdk = JSON.parse(await readFile('packages/sdk/package.json', 'utf8'))
  assert.equal(manifest.peerDependencies[sdk.name], sdk.version)
  const { compilerOptions: { paths } } = JSON.parse(await readFile('tsconfig.json', 'utf8'))
  assert.deepEqual(new Set(Object.keys(paths)), publicNames(sdk))
  for (const [id, path] of Object.entries(paths)) assert.deepEqual(path, ['./packages/sdk/' + id.slice(sdk.name.length + 1) + '.ts'])
})

test('no private host imports, wildcard exports, copied core implementation or reverse dependency', () => {
  const allowed = new Set(['@waterfallsim/sdk/history'])
  assert.throws(() => publicNames({ name: 'studio', exports: { './*': './src/*' } }), /explicit/)
  for (const file of hostFiles) {
    assert.equal(dependency(file, '@waterfallsim/sdk/history', allowed), undefined)
    for (const id of ['./lab', '../sim/settings', '@waterfallsim/studio/src/lab', '@waterfallsim/sdk/internal', 'lit/../x']) {
      assert.throws(() => dependency(file, id, allowed), /public import/)
    }
  }
  const from = 'src/ui/editor.ts'
  assert.throws(() => dependency(from, '../main', allowed), /import the host/)
  assert.throws(() => dependency(from, '../sim/history-tree', allowed), /sdk\/history/)
  assert.throws(() => dependency(from, './range-field.ts', allowed), /sdk\/controls/)
  assert.throws(() => dependency(from, '../../packages/sdk/input', allowed), /leaves the Studio/)
})
