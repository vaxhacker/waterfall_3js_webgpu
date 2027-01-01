// Compare two trusted checkouts of the same release, before and after moving
// an editor. Supply the reference tree, with dependencies, as the argument.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'

async function directory(dir) {
  const core = resolve(dir, 'packages/waterfall-core')
  const root = existsSync(resolve(core, 'src')) ? core : resolve(dir)
  const entry = existsSync(resolve(root, 'src/ui/instrument-entry.ts')) ? 'instrument-entry' : 'instrument-catalog'
  const { outputFiles } = await build({
    stdin: {
      resolveDir: root,
      contents: `
        export * from './src/ui/app-directory'
        export { appNotes } from './src/ui/app-notes'
        export { controls, defaults } from './src/sim/settings'
        export { choices, switches, textSettings, settingLabel } from './src/ui/catalog'
        export { pathFor, searchPaths } from './src/ui/paths'
        export { instrumentFor } from './src/ui/instrument-catalog'
        export { instrumentEntry } from './src/ui/${entry}'
      `,
    },
    // Include the search terms in the comparison without publishing a table
    // that only the launcher should read.
    plugins: [{
      name: 'launcher-terms',
      setup(b) {
        b.onLoad({ filter: /[\\/]app-directory\.ts$/ }, ({ path }) => ({
          loader: 'ts', contents: `${readFileSync(path, 'utf8')}\nexport { entries }\n`,
        }))
      },
    }],
    platform: 'node', target: 'es2022', bundle: true, format: 'esm', write: false,
    loader: { '.bin': 'empty', '.svg': 'empty', '.wgsl': 'empty', '.webp': 'empty', '.css': 'empty' },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

if (!process.argv[2]) throw Error('Usage: node build/compare-apps.mjs <reference checkout>')
const [before, after] = await Promise.all([directory(process.argv[2]), directory(process.cwd())])
const ids = Object.keys(before.appDirectory).sort()
assert.ok(ids.length)
assert.deepEqual(Object.keys(after.appDirectory).sort(), ids, 'launcher IDs')
assert.deepEqual(after.appCatalog, before.appCatalog, 'menu order')
assert.deepEqual(after.appOrders, before.appOrders, 'sort options')
const queries = new Set([''])
for (const id of ids) {
  const describe = m => ({
    title: m.appDirectory[id].title, group: m.appDirectory[id].group, family: m.familyOf(id),
    glyph: m.appGlyph(id), words: m.entries[id][0], notes: m.appNotes[id], embedded: m.canEmbed(id),
  })
  const item = describe(before)
  assert.deepEqual(describe(after), item, id)
  for (const word of [id, item.title, ...item.notes.tags.map(tag => `#${tag}`), ...item.words.split(/\s+/)])
    queries.add(word)
}
for (const query of queries) assert.deepEqual(after.findApps(query), before.findApps(query), `search ${query}`)
const recent = new Set(ids.slice(-5).reverse())
for (const order of before.appOrders) {
  for (const favorites of [undefined, recent])
    assert.deepEqual(after.findApps('', favorites, order, recent), before.findApps('', favorites, order, recent), order)
}
console.log(ids.length, 'apps and', queries.size, 'searches match')

const fields = m => Object.keys({ ...m.controls, ...m.choices, ...m.switches, ...m.textSettings })
const keys = fields(before)
assert.ok(keys.length)
assert.deepEqual(fields(after), keys, 'setting keys and order')
const cases = [
  {}, { riverEnabled: false }, { riverEnabled: true, riverLinked: false },
  { riverEnabled: true, riverLinked: true }, { filter: 'CRT' },
]
for (const patch of cases) {
  const scene = { ...before.defaults, ...patch }
  for (const key of keys) {
    const destination = m => ({
      owner: m.instrumentFor(key, scene), path: m.pathFor(key, scene), entry: m.instrumentEntry(key, scene),
    })
    assert.deepEqual(destination(after), destination(before), `${key} ${JSON.stringify(patch)}`)
    if (patch === cases[0]) {
      assert.equal(after.settingLabel(key), before.settingLabel(key), key)
      assert.deepEqual(after.searchPaths(key), before.searchPaths(key), key)
    }
  }
}
console.log(keys.length, 'settings match across', cases.length, 'configurations')
