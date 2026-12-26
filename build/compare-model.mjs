// Says whether this checkout has the same settings, scenes, tours and seeded
// scenes as another one, in the same order.
//   node build/compare-model.mjs ../other-checkout
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'

async function model(dir) {
  // Captions come from gallery.ts, or from presets.ts in a checkout that has it.
  const captions = existsSync(resolve(dir, 'src/sim/presets.ts')) ? 'presets' : 'gallery'
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve(dir),
      contents: `
        export * as settings from './src/simulation/settings/settings'
        export * as random from './src/simulation/scenes/random'
        export * as catalog from './src/interface/settings/catalog'
        export { category, note } from './src/sim/${captions}'
        export { randomScene } from './src/simulation/scenes/sharing/config'
        export { sceneRecipe } from './src/simulation/settings/recipe'
        export { entryCode } from './src/simulation/scenes/sharing/share'
        export { tours } from './src/simulation/tours/tours'
        export { advice } from './src/interface/settings/advice'
      `,
    },
    platform: 'node',
    target: 'es2022',
    format: 'esm',
    bundle: true,
    write: false,
    loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

// JSON keeps the order of keys, and `sorted` forgets it. A row that moved and
// a value that changed are then reported under different names.
const sorted = (value) =>
  Array.isArray(value) ? value.map(sorted)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])]))
    : value
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex')

function facts({ settings: s, random, catalog, category, note, randomScene, sceneRecipe, entryCode, tours, advice }) {
  const names = s.presets.map(({ name }) => name)
  const scenes = names.map((_, i) => s.preset(i))
  const roll = (options, from = s.defaults) => {
    const { index, sound, settings } = randomScene(from, { ...random.shuffleDefaults, ...options }, () => {
      throw Error('A seeded scene drew an unseeded number')
    })
    return sorted([index, sound, settings])
  }
  const lists = Object.keys(s).sort().filter((key) => Array.isArray(s[key]) && key !== 'presets')
  const words = [...Object.values(catalog.choices).map(([label]) => label), ...Object.values(catalog.switches), 'palm', 'river', 'light', 'glass']
  return {
    'exported names': Object.keys(s).sort(),
    'option lists': [...lists, 'palettes', 'lfoDials', 'initialClock', 'liquids'].map((key) => [key, s[key]]),
    'default values': sorted(s.defaults),
    'default order': Object.keys(s.defaults),
    'optional settings': Object.keys(s.motionDefaults),
    'slider ranges': sorted(s.controls),
    'slider order': Object.keys(s.controls),
    'scene names': names,
    'scene data': sorted(s.presets),
    'scene settings': sorted(scenes),
    'scene search views': names.map((_, i) => sorted(s.presetView(i))),
    'scene links': names.map((name) => entryCode(name)),
    'scene captions': names.map((name) => [category(name), note(name)]),
    'recipe order': scenes.map((scene) => sceneRecipe(scene)),
    tours: sorted(tours),
    'setting help': sorted(advice),
    // Every reader makes a set of a lock group.
    'lock groups': Object.entries(random.lockGroups).map(([name, keys]) => [name, [...keys].sort()]),
    'choice names': sorted(catalog.choices),
    'choice order': Object.keys(catalog.choices),
    'search results': words.map((word) => catalog.searchSettings(word)),
    'seeded scenes': ['river', 'crest', 0, 21].flatMap((seed) => [
      ...Object.keys(random.recipes).map((recipe) => roll({ seed, recipe, includeAudio: true })),
      roll({ seed, wild: true, includeAudio: true, includeDisplay: true }),
      roll({ seed, remix: true, currentIndex: 5 }, s.preset(5)),
    ]),
  }
}

const other = process.argv[2]
if (!other) throw Error('Pass the path of the checkout to compare with')
const [here, there] = [facts(await model('.')), facts(await model(other))]
const different = Object.keys(here).filter((key) => hash(here[key]) !== hash(there[key]))
console.log(
  different.length ? `Different: ${different.join(', ')}` : `All ${Object.keys(here).length} are the same, for ${here['scene names'].length} scenes`,
)
process.exitCode = different.length ? 1 : 0
