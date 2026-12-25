import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

// Files that take longest go first, so that no process is still busy with one
// of them after the others have finished. The tests named here also leave the
// rest of their file to other processes. The lists only affect how long a run
// takes: a test or file which is not in them runs with the others.
const long = {
  'simulation.test.mjs': [
    'cascade morph staggers the water, light and lens without rebuilding terrain each frame',
    'all scene recipes reproduce every preset and tour stop using only available controls',
    'both randomization profiles respect slider limits and the display budget',
    'the categorized gallery covers every scene and all equation groups evaluate at live settings',
  ],
  'macros.test.mjs': [
    'every scene has a distinct score, eight macro presets and seven non-centre visual stops per fader',
    'every factory bank keeps the sources running through singles, pairs and all simultaneous stops',
    'every scene keeps hand-edited pivots through storage and A/B performance',
    'all active masters accept bipolar LFO motion and a detector on every preset',
  ],
  'palm-view.test.mjs': [1, 2, 3, 4].map((part) => `no look hides the falls of a scene that opens, part ${part} of 4`),
  'redwood-view.test.mjs': [1, 2, 3, 4].map((part) => `in no scene and no look a foot ends over the ground or hides the falls, part ${part} of 4`),
  'multiband.test.mjs': [],
  'sidechain.test.mjs': [],
  'crossfader.test.mjs': [],
  'cataract.test.mjs': [],
  'orrery.test.mjs': [],
  'rock-spray.test.mjs': [],
  'hemp.test.mjs': [],
}

// These compare processor time with a limit, so nothing may run beside them.
const timed = ['gist-sharing.test.mjs']

const apart = [
  // While these tests replace the page or the audio context, another bundle
  // loading Lit would mistake the temporary document for a real browser.
  'event-log.test.mjs', 'drivers-attack.test.mjs', 'drivers-sweep.test.mjs', 'drivers-random.test.mjs',
  'ensemble.test.mjs', 'scripture.test.mjs', 'old-growth.test.mjs', 'scene-preparation.test.mjs',
  // Whole windows define elements that can be registered only once per process.
  'app-pace.test.mjs', 'loupe.test.mjs', 'setting-explorer.test.mjs',
]

const only = (names) => `(?:${names.map((name) => name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')})$`

/** The files that an npm test entry runs: itself, or its imports. */
async function filesOf(entry) {
  if (entry.endsWith('.test.mjs')) return [entry]
  const source = await readFile(entry, 'utf8')
  return Array.from(source.matchAll(/^import ['"](.+\.test\.mjs)['"]/gm), ([, file]) => join(dirname(entry), file))
}

/** Divide an entry's files over processes. Each job is a list of files, with
 * a pattern when it runs only some of their tests. */
export async function testPlan(entry, processes) {
  const files = await filesOf(entry)
  const named = (names) => names.flatMap((name) => files.filter((file) => file.endsWith('/' + name)))
  const first = named(Object.keys(long))
  const alone = named(timed)
  const separate = named(apart)
  const rest = files.filter((file) => ![first, alone, separate].some((list) => list.includes(file)))
  const divided = first.flatMap((file) => {
    const names = long[file.split('/').at(-1)]
    if (!names.length) return [{ files: [file] }]
    // Node also runs a test when the pattern matches one of its parents, and
    // the outermost one is called <root>. Node 22 and later also try the names
    // of all parents joined, with a space before each and '' for the root.
    return [...names.map((name) => '^' + only([name])), `^(?!<root>| ?${only(names)}).`].map((pattern) => ({ files: [file], pattern }))
  })
  // Deal the short files like cards. Files in one process share the bundles
  // and catalogs that they load, so do not start a process for each.
  const hands = Array.from({ length: Math.min(rest.length, 2 * processes) }, () => ({ files: [] }))
  for (const [i, file] of rest.entries()) hands[i % hands.length].files.push(file)
  return { together: [...divided, ...separate.map((file) => ({ files: [file] })), ...hands], alone: alone.map((file) => ({ files: [file] })) }
}
