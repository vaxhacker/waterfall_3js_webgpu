// Compare the release's published menu, notes, search entries and presentation order with a migrated tree.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { build } from 'esbuild'
import { checkoutPath } from './checkout-paths.mjs'

if (!process.argv[2]) throw new Error('Usage: node build/compare-apps.mjs <release checkout>')

async function directory(dir) {
  const target = 'src/interface/apps/app-directory.ts'
  const path = resolve(dir, checkoutPath(dir, target))
  const before = path !== resolve(dir, target)
  const contents = readFileSync(path, 'utf8') + (before ? '\nexport {entries,appNotes}\n' : '')
  const output = await build({
    stdin: { resolveDir: dirname(path), contents, loader: 'ts' },
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    loader: {
      '.bin': 'empty',
      '.svg': 'empty',
      '.wgsl': 'empty',
      '.webp': 'empty',
      '.css': 'empty',
    },
  })
  return import(
    'data:text/javascript;base64,' + Buffer.from(output.outputFiles[0].contents).toString('base64')
  )
}
const [old, next] = await Promise.all([directory(process.argv[2]), directory(process.cwd())])
const ids = old.findApps().ids
assert.deepEqual([...ids].sort(), Object.keys(next.appDirectory).sort())
const changed = []
const queries = new Set([''])
for (const id of ids) {
  const a = old.appDirectory[id],
    b = next.appDirectory[id],
    notes = old.appNotes?.[id] ?? a,
    words = old.entries?.[id][0] ?? a.words
  for (const [key, l, r] of [
    ['title', a.title, b.title],
    ['group', a.group, b.group],
    ['words', words, b.words],
    ['family', old.familyOf(id), next.familyOf(id)],
    ['glyph', old.appGlyph(id), next.appGlyph(id)],
    ...['tags', 'lore', 'use'].map((key) => [key, notes[key], b[key]]),
  ]) {
    if (JSON.stringify(l) !== JSON.stringify(r)) changed.push([id, key, l, r])
  }
  for (const q of [a.title, id, ...notes.tags.map((t) => '#' + t), ...words.split(/\s+/)])
    queries.add(q)
}
console.log('Apps', ids.length, 'metadata differences', changed.length)
for (const change of changed.slice(0, 12)) console.log(JSON.stringify(change).slice(0, 260))
const diff = ids.filter((id, i) => id !== next.findApps().ids[i])
console.log('Different positions', diff.length, diff.join(','))
const searches = []
for (const q of queries) {
  if (JSON.stringify(old.findApps(q)) !== JSON.stringify(next.findApps(q))) searches.push(q)
}
console.log(
  'Searches',
  queries.size,
  'different result lists',
  searches.length,
  JSON.stringify(searches.slice(0, 20)),
)
assert.deepEqual(changed, [])
assert.deepEqual(old.appCatalog, next.appCatalog)
for (const order of old.appOrders) {
  const recent = new Set(['shroomz', 'lens', 'designer', 'openwide'])
  assert.deepEqual(
    old.findApps('', undefined, order, recent),
    next.findApps('', undefined, order, recent),
  )
}
assert.deepEqual(searches, [])
console.log(
  'Every entry, menu position, group, glyph, note, tag and tested search matches the release.',
)
