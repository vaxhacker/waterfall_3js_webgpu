// Where files belong, and the script that puts them there.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path/posix'
import { test } from 'node:test'
import { layers, place, topics } from '../build/folders.mjs'
import { plan, traceMove } from '../build/moved-paths.mjs'

const files = (await readdir('src', { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath ?? entry.path, entry.name).replaceAll('\\', '/'))

const isIn = (folders, file) => folders.some((folder) => file.startsWith(folder + '/'))

test('every source file has one place, and nothing shares it', () => {
  const homeless = files.filter((file) => !place(file))
  assert.deepEqual(homeless, [], 'Add a word for them to build/folders.mjs')
  const places = files.map(place)
  const shared = places.filter((path, i) => places.indexOf(path) !== i)
  assert.deepEqual(shared, [])
  const current = Object.keys(layers).map((layer) => 'src/' + layer)
  if (files.some((file) => isIn(current, file))) {
    const left = files.filter((file) => file !== place(file))
    assert.deepEqual(left, [], 'Run node build/move-files.mjs to find leftover files')
  }
})

test('every folder of a layer is in the table', () => {
  const known = Object.entries(topics).flatMap(([topic, things]) =>
    Object.keys(things).map((thing) => join(topic, thing)),
  )
  const strays = files.map(place).filter((file) => {
    const [, layer, ...path] = file.split('/')
    const folder = path.slice(0, -1).join('/')
    return layer in layers && folder && !known.includes(folder)
  })
  assert.deepEqual(strays, [], 'Add their folder to build/folders.mjs')
})

test('the simulation imports neither the interface nor the renderer', async () => {
  const [simulation, ...others] = Object.entries(layers).map(([now, old]) => [`src/${now}`, old])
  for (const file of files.filter((name) => isIn(simulation, name) && name.endsWith('.ts'))) {
    const text = await readFile(file, 'utf8')
    for (const [, path] of text.matchAll(/\b(?:from|import)[\s(]*['"](\.[^'"]*)['"]/g)) {
      const target = join(file, '..', path)
      assert.ok(!isIn(others.flat(), target), `${file} imports ${target}`)
    }
  }
})

test('the page shows the folders as they are in the table', async () => {
  const page = await readFile('docs/architecture/FOLDERS.md', 'utf8')
  const shown = page.slice(page.indexOf('\n## Topics')).match(/^ *[\w-]+\/ {2,}.*$/gm)
  const tree = Object.entries(topics).flatMap(([topic, things]) =>
    Object.entries(things).map(([thing, [about]]) =>
      `${thing === '.' ? topic : `  ${thing}`}/`.padEnd(20).concat(about),
    ),
  )
  assert.deepEqual(shown, tree)
})

// A small app with one file of each kind.
const before = {
  'src/main.ts': "import { sow } from './sim/poppies'\nimport './ui/opium-app'",
  'src/sim/poppies.ts': "import type { Settings } from './settings'\n// See gpu/poppy-bed.ts.",
  'src/sim/settings.ts': '',
  'src/gpu/poppy-bed.ts': "import shader from './poppy.wgsl'\nimport { sow } from '../sim/poppies'",
  'src/gpu/poppy.wgsl': '',
  'src/ui/opium-app.ts': `import css from './styles/opium.css'
    new Worker(new URL('../gpu/prepare-worker.ts', import.meta.url))`,
  'src/ui/styles/opium.css': "@import './toolbar.css';",
  'src/ui/styles/toolbar.css': '',
  'src/gpu/prepare-worker.ts': '',
  'tests/poppies.test.mjs': `
    ['poppies', 'settings'].map((name) => \`export * from './src/sim/\${name}'\`)
    for (const shader of ['poppy']) read('src/gpu/' + shader + '.wgsl')
    b.onLoad({ filter: /[/]gpu[/]poppy-bed[.]ts$/ })
    readFile('src/gpu/poppy.wgsl')`,
  'src/achievements/ink.css': '',
  'src/ui/styles/README.md': '[Ink](../../achievements/ink.css), [OPIUM](opium.css)',
  'docs/GROUND.md': '[Poppies](../src/sim/poppies.ts#L1) in `src/sim`',
}
const after = {
  'src/main.ts':
    "import { sow } from './simulation/plants/poppies/poppies'\nimport './interface/plants/poppies/opium-app'",
  'src/simulation/plants/poppies/poppies.ts':
    "import type { Settings } from '../../settings/settings'\n// See renderer/plants/poppies/poppy-bed.ts.",
  'src/simulation/settings/settings.ts': '',
  'src/renderer/plants/poppies/poppy-bed.ts':
    "import shader from './poppy.wgsl'\nimport { sow } from '../../../simulation/plants/poppies/poppies'",
  'src/renderer/plants/poppies/poppy.wgsl': '',
  'src/interface/plants/poppies/opium-app.ts': `import css from './opium.css'
    new Worker(new URL('../../../renderer/land/terrain/prepare-worker.ts', import.meta.url))`,
  'src/interface/plants/poppies/opium.css': "@import '../../shell/toolbar.css';",
  'src/interface/shell/toolbar.css': '',
  'src/renderer/land/terrain/prepare-worker.ts': '',
  'tests/poppies.test.mjs': `
    ['plants/poppies/poppies', 'settings/settings'].map((name) => \`export * from './src/simulation/\${name}'\`)
    for (const shader of ['plants/poppies/poppy']) read('src/renderer/' + shader + '.wgsl')
    b.onLoad({ filter: /[/]renderer[/]plants[/]poppies[/]poppy-bed[.]ts$/ })
    readFile('src/renderer/plants/poppies/poppy.wgsl')`,
  'src/interface/achievements/ink.css': '',
  'src/interface/README.md': '[Ink](achievements/ink.css), [OPIUM](plants/poppies/opium.css)',
  'docs/GROUND.md': '[Poppies](../src/simulation/plants/poppies/poppies.ts#L1) in `src/simulation`',
}

/** The files after a move, and what the script could not follow. */
function move(app) {
  const { moves, homeless, rewrite } = plan(Object.keys(app))
  const texts = Object.entries(app).map(([file, text]) => [file, rewrite(file, text)])
  return {
    app: Object.fromEntries(texts.map(([file, { text }]) => [moves.get(file) ?? file, text])),
    unknown: [...homeless, ...texts.flatMap(([, { unknown }]) => unknown)],
  }
}

test('imports, links, lists of names and patterns follow the files', () => {
  assert.deepEqual(move(before), { app: after, unknown: [] })
})

test('a list of samples is moved with its folder in a single pass', () => {
  const sample = 'tests/deer.mjs'
  const result = move({
    'src/ui/samples/deer-poses.webp': '',
    [sample]: "for (const name of ['deer-poses']) stat('src/ui/samples/' + name + '.webp')",
  })
  assert.deepEqual(result.unknown, [])
  assert.equal(
    result.app[sample],
    "for (const name of ['objects/deer/deer-poses']) stat('src/interface/' + name + '.webp')",
  )
  assert.deepEqual(move(result.app), result)
})

test('a second run changes nothing', () => {
  assert.deepEqual(move(after), { app: after, unknown: [] })
})

test('files and lines from a branch before the move find their place later', () => {
  const merged = move({
    ...after,
    'src/gpu/poppy-seed.ts': "import { sow } from '../sim/poppies'\nimport './poppy-bed'",
    'src/simulation/settings/settings.ts': "export * from './poppies'",
  })
  assert.deepEqual(merged, {
    app: {
      ...after,
      'src/renderer/plants/poppies/poppy-seed.ts':
        "import { sow } from '../../../simulation/plants/poppies/poppies'\nimport './poppy-bed'",
      'src/simulation/settings/settings.ts': "export * from '../plants/poppies/poppies'",
    },
    unknown: [],
  })
})

test('what the script cannot follow, it names', () => {
  const { unknown } = move({
    ...before,
    'src/sim/zeppelin-of-lead.ts': '',
    'tests/odd.mjs': "readFile(`src/gpu/${file}.wgsl`)\nreaddir('src/gpu')",
  })
  assert.deepEqual(unknown, [
    'src/sim/zeppelin-of-lead.ts',
    'tests/odd.mjs:1 src/gpu/',
    "tests/odd.mjs:2 readdir('src/gpu')",
  ])
})

test('style recognizes an exact path rewrite and still checks edits and copies', () => {
  const shell = 'src/main.ts'
  const source = 'src/sim/poppies.ts'
  const next = place(source)
  const old = { [source]: 'export const n = 1', [shell]: "import { n } from './sim/poppies'" }
  const changed = move(old).app
  const history = traceMove(Object.keys(old), (name) => name in changed)
  const read = (file) => old[file]
  assert.equal(history.original(next), source)
  assert.equal(history.original('src/new.ts'), undefined)
  assert.ok(history.onlyPaths(next, changed[next], read))
  assert.ok(history.onlyPaths(shell, changed[shell], read))
  assert.ok(!history.onlyPaths(next, 'export const n = 2', read))
  assert.ok(!history.onlyPaths(shell, "import { n } from './elsewhere'", read))
  const copy = traceMove(Object.keys(old), () => true)
  assert.equal(copy.original(next), undefined)
})
