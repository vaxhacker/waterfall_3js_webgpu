import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { availableParallelism } from 'node:os'

// Files that take longest go first, so that no process is still busy with one
// of them after the others have finished. The tests named here also leave the
// rest of their file to other processes. The lists only affect how long a run
// takes: a test or file which is not in them runs with the others.
const long = {
  'redwood-view.test.mjs': [],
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

// Some suites install a partial document while running. A UI module loaded
// beside one can take it for a real page. Others define the elements of whole
// windows, and a process can define an element only once.
const apart = [
  'event-log.test.mjs', 'drivers-attack.test.mjs', 'drivers-sweep.test.mjs', 'drivers-random.test.mjs',
  'achievements.test.mjs', 'old-growth.test.mjs',
  'app-pace.test.mjs', 'loupe.test.mjs', 'setting-explorer.test.mjs',
]

const only = (names) => `(?:${names.map((name) => name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')})$`

/** The files that an npm test entry runs: itself, or its imports. */
async function filesOf(entry) {
  if (entry.endsWith('.test.mjs')) return [entry]
  const source = await readFile(entry, 'utf8')
  return Array.from(source.matchAll(/^import ['"](.+\.test\.mjs)['"]/gm), ([, file]) => join(dirname(entry), file))
}

function jobsFor(file) {
  const names = long[file.split('/').at(-1)]
  if (!names?.length) return [{ files: [file] }]
  // Node also runs a test when the pattern matches one of its parents, and
  // the outermost one is called <root>. Node 22 and later also try the names
  // of all parents joined, with a space before each and '' for the root.
  return [...names.map((name) => '^' + only([name])), `^(?!<root>| ?${only(names)}).`].map((pattern) => ({ files: [file], pattern }))
}

// Keep the regular suites small even when Node sees every core of the host.
export function cpuLanes(value = process.env.CASCADE_TEST_WORKERS ?? '4', available = availableParallelism()) {
  if (!/^[1-8]$/.test(value)) throw new Error('CASCADE_TEST_WORKERS must be an integer from 1 to 8')
  return Math.min(Number(value), available)
}

// Keep the memory footprint of one device by default on small GPUs and the
// software adapter, which can use all available cores for a single draw.
export function gpuLanes(value = process.env.CASCADE_GPU_WORKERS ?? '1') {
  if (!/^[1-4]$/.test(value)) throw new Error('CASCADE_GPU_WORKERS must be an integer from 1 to 4')
  return Math.min(Number(value), availableParallelism())
}

/** Native suites own their device until their process exits. Keep each in
 * its own process even with several lanes. Start the long gallery jobs first. */
export function nativePlan(files) {
  if (!files.length) throw new Error('No native tests specified')
  const first = ['webgpu-audit', 'rock-slide-pictures', 'palm-view']
  const longest = first.flatMap(name => files.filter(file => file.endsWith(`/${name}.test.mjs`)))
  const rest = files.filter(file => !longest.includes(file))
  return { together: [...longest, ...rest].flatMap(jobsFor), alone: [] }
}

export const redwoodLanes = Math.min(4, cpuLanes())

/** The redwood gallery runs several workers inside its test so that it can
 * check all the views against a single threshold. Count them in the budget. */
export async function runJobs(jobs, processes, run) {
  const active = new Set()
  let free = processes
  for (const job of jobs) {
    const lanes = job.files[0].endsWith('/redwood-view.test.mjs') ? Math.min(processes, redwoodLanes) : 1
    while (free < lanes) await Promise.race(active)
    free -= lanes
    const task = run(job).finally(() => {
      free += lanes
      active.delete(task)
    })
    active.add(task)
  }
  await Promise.all(active)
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
  const divided = first.flatMap(jobsFor)
  // Deal the short files like cards. Files in one process share the bundles
  // and catalogs that they load, so do not start a process for each.
  const hands = Array.from({ length: Math.min(rest.length, 2 * processes) }, () => ({ files: [] }))
  for (const [i, file] of rest.entries()) hands[i % hands.length].files.push(file)
  return { together: [...divided, ...separate.map((file) => ({ files: [file] })), ...hands], alone: alone.map((file) => ({ files: [file] })) }
}
