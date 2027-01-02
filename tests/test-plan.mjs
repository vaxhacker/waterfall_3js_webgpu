import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path/posix'
import { availableParallelism } from 'node:os'
import { cpuLanes } from './cores.mjs'

// Files that take longest go first, so that no process is still busy with one
// of them after the others have finished. The tests named here also leave the
// rest of their file to other processes. The lists only affect how long a run
// takes: a test or file which is not in them runs with the others.
const windows = 'sdk-music-device-windows.test.mjs'
const long = {
  'redwood-view.test.mjs': [],
  [windows]: [],
  // Either audit can outlast an entire batch. Let the pool schedule each
  // independently instead of making another gallery wait behind it.
  'sharing.test.mjs': [],
  'release-audit.test.mjs': [],
  'moving-path.test.mjs': [
    'each still path hears its own movement until the next one takes over',
    'nothing that turns with a band, or has yet to build up, leaves it too loud',
    'a page that answers late leaves no hole in a bounce',
  ],
  'parameters.test.mjs': [],
  'sdk-music-monkey.test.mjs': [],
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
const timed = ['gist-sharing.test.mjs', 'sdk-music-preset-tags.test.mjs', 'sdk-music-history.test.mjs']

// Some suites install a partial document while running. A UI module loaded
// beside one can take it for a real page. Others define the elements of whole
// windows, and a process can define an element only once.
const apart = [
  'event-log.test.mjs', 'drivers-attack.test.mjs', 'drivers-sweep.test.mjs', 'drivers-random.test.mjs',
  'achievements.test.mjs', 'old-growth.test.mjs',
  'sound-output.test.mjs', 'app-pace.test.mjs', 'loupe.test.mjs', 'setting-explorer.test.mjs',
  'sdk-midi-devices.test.mjs', 'playback-continuity.test.mjs', 'ground-edits.test.mjs', 'scene-waits.test.mjs',
  'landscape-worker.test.mjs', 'render-13.test.mjs', 'reliefs.test.mjs',
  // Each bundles its own copy of the shared Music controls.
  'sdk-music.test.mjs', 'sdk-music-bindings.test.mjs', 'sdk-music-catalog.test.mjs',
  'sdk-music-recall.test.mjs', 'sdk-music-scheduler.test.mjs', 'sdk-generators.test.mjs',
  // Its tests replace parts of the page with their own, each for one device.
  'sdk-music-devices.test.mjs',
  // These play a desk into memory and put its audio classes in the global scope.
  'sdk-music-loop.test.mjs', 'sdk-music-running-edit.test.mjs', 'sdk-music-edit-worker.test.mjs', 'sdk-music-song-time.test.mjs',
  'sdk-music-held-sound.test.mjs', 'sdk-music-export.test.mjs', 'sdk-music-render-completion.test.mjs', 'sdk-music-rendering.test.mjs',
  // These still hold 0.9 to 2.5 GB when they are done, windows and songs that Node keeps until
  // the process ends. Two of them in one process passed the 4 GB that it may use on GitHub.
  'sdk-music-transport-bar.test.mjs', 'sdk-music-tracks.test.mjs', 'sdk-music-device-facts.test.mjs',
  'sdk-music-explorer-coverage.test.mjs',
  'sdk-music-explorer-details.test.mjs',
  'sdk-music-explorer-folders.test.mjs',
  'sdk-music-explorer-jumps.test.mjs',
  'sdk-music-explorer-search.test.mjs',
  'sdk-music-explorer-values.test.mjs',
  'sdk-music-explorer-workspace.test.mjs',
  'sdk-music-explorer.test.mjs', 'sdk-music-elements.test.mjs', 'sdk-music-catalog-stage.test.mjs',
]

const only = (names) => `(?:${names.map((name) => name.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')})$`

/** The files that an npm test entry runs: itself, or its imports. */
async function filesOf(entry) {
  if (entry.endsWith('.test.mjs')) return [entry]
  const source = await readFile(entry, 'utf8')
  return Array.from(source.matchAll(/^import ['"](.+\.test\.mjs)['"]/gm), ([, file]) => join(dirname(entry), file))
}

// The 1.32 window suite took 733 s in one worker. A–F and the rest
// each take about half. Above ten SDK lanes even a half outlasts the
// other files, so divide both halves again. Keep new titles in the run.
function windowJobs(file, lanes) {
  const groups = lanes > 10 ? ['[Aa]', '[B-Fb-f]', '[G-Sg-s]'] : ['[A-Fa-f]']
  const patterns = groups.map(group => '^ ?' + group)
  patterns.push('^(?!<root>|' + groups.map(group => ' ?' + group).join('|') + ').')
  return patterns.map(pattern => ({ files: [file], pattern }))
}

function jobsFor(file) {
  const name = file.split('/').at(-1)
  if (name === windows) return windowJobs(file, 2)
  const names = long[name]
  if (!names?.length) return [{ files: [file] }]
  // Node also runs a test when the pattern matches one of its parents, and
  // the outermost one is called <root>. Node 22 and later also try the names
  // of all parents joined, with a space before each and '' for the root.
  return [...names.map((name) => '^' + only([name])), `^(?!<root>| ?${only(names)}).`].map((pattern) => ({ files: [file], pattern }))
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

export const redwoodLanes = cpuLanes()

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

// Imported bundles live until process exit. Small CPU allocations used to put
// dozens of them in one heap. Bound that lifetime even with a single worker.
export const defaultBatchSize = 12

/** Divide an entry's files over processes. Each job is a list of files, with
 * a pattern when it runs only some of their tests. */
export async function testPlan(entry, processes, batchSize = Number(process.env.CASCADE_TEST_BATCH_SIZE ?? defaultBatchSize)) {
  if (!Number.isSafeInteger(batchSize) || batchSize < 1) throw Error('CASCADE_TEST_BATCH_SIZE must be a positive integer')
  const files = await filesOf(entry)
  if (!files.length || new Set(files).size !== files.length)
    throw Error(`Expected a nonempty list of unique test files in ${entry}`)
  const named = (names) => names.flatMap((name) => files.filter((file) => file.endsWith('/' + name)))
  const first = named(Object.keys(long))
  const alone = named(timed)
  const separate = named(apart)
  const rest = files.filter((file) => ![first, alone, separate].some((list) => list.includes(file)))
  const divided = first.flatMap(jobsFor)
  // Each worker retains the imported bundles until it exits. Smaller
  // batches let memory-constrained hosts reclaim them between jobs.
  const hands = []
  for (const hand of distribute(rest, processes)) {
    for (let i = 0; i < hand.files.length; i += batchSize)
      hands.push({ files: hand.files.slice(i, i + batchSize) })
  }
  return { together: [...divided, ...separate.map((file) => ({ files: [file] })), ...hands], alone: alone.map((file) => ({ files: [file] })) }
}

// Relative worker costs from 1.31 and 1.32 Studio and World runs. For a
// filtered file use the cost of one part. Estimates never select tests.
const weights = new Map([
  [60, ['sdk-music-device-windows']],
  [32, ['release-audit', 'sharing', 'drivers-attack']],
  [24, ['redwood-view', 'looks', 'lake-cliff', 'parameters']],
  [18, ['sdk-music-monkey', 'sidechain', 'cataract', 'sdk-music-explorer', 'drivers-sweep', 'music-output']],
  [14, ['deer', 'marais', 'tours', 'rock-spray', 'good-places', 'sdk-music-tracks', 'setting-explorer',
    'real-falls', 'moving-path', 'script-honest', 'sdk-music-elements', 'audio', 'simulation']],
  [10, ['ice-cone', 'rock-pile', 'scene-waits', 'sdk-music-explorer-folders', 'resort', 'stacks',
    'sdk-music-device-facts', 'drivers', 'mixer-stone', 'orrery-clock', 'water-light', 'sdk-music-piano-roll']],
  [8, ['multiband', 'macros', 'sdk-music-chaos-gestures', 'sdk-music-transport-bar', 'scene-effects', 'crossfader',
    'sdk-music', 'tinsel', 'sdk-music-explorer-workspace', 'palm-room', 'sdk-music-loop', 'lfo-phase', 'palm-view']],
  [6, ['sdk-music-original-abyss', 'sdk-music-pad-interaction', 'scene-search', 'hush', 'sdk-music-song-keeper',
    'bedrock', 'vintage-eq', 'palm-grove', 'sdk-music-catalog-stage', 'sdk-music-history', 'hemp', 'squirts-exact',
    'living-score', 'sdk-music-undo', 'orrery', 'layer-clocks', 'gist-sharing', 'sound-output', 'achievements']],
  [4, ['redwoods', 'sdk-music-dsp-lab', 'deer-monitor', 'lens', 'render-13', 'webmcp', 'drivers-random',
    'sdk-music-explorer-values', 'landscape-worker', 'sdk-music-rendering', 'altar', 'sdk-music-script',
    'device-budget', 'tree-roots', 'environmental', 'mixer-strip-refresh', 'edit-history-controller',
    'sdk-music-drumwelt', 'random', 'color', 'script-things', 'photo', 'pelt', 'runner', 'script-prompt',
    'waterfall-script', 'documentation', 'scene-switch', 'manchester', 'spheres', 'scene-script']],
].flatMap(([weight, names]) => names.map(name => [name + '.test.mjs', weight])))
function cost(file, overrides) {
  const name = file.split('/').at(-1)
  return overrides?.get(name) ?? weights.get(name) ?? 1
}

// Relative costs from two-worker CPU shards. Apply these after batching so
// the new order keeps the same imports together, including audio's partners.
const cpuCosts = new Map([
  [42, ['audio']],
  [15, ['scene-effects']],
  [14, ['resort']],
  [12, ['lake-cliff', 'sdk-music-held-sound']],
  [10, ['palm-grove', 'palm-room']],
  [6, ['sdk-music-chosen-bars', 'sdk-music-devices']],
  [5, ['moving-path', 'sdk-music-running-edit', 'sdk-music-inserts']],
  [2, ['stacks']],
].flatMap(([weight, names]) => names.map(name => [name + '.test.mjs', weight])))
function weight({ files, pattern }) {
  const first = files[0]
  // The catch-all runs most macros but only a few seconds of palm checks.
  const rest = pattern?.startsWith('^(?!')
  // On two-CPU runners the A–F window checks took 471–685 seconds,
  // compared with about 350 for the other titles.
  if (pattern && first.endsWith('/' + windows)) return rest ? 35 : 56
  if (rest && first.endsWith('/macros.test.mjs')) return 28
  if (rest && first.endsWith('/palm-view.test.mjs')) return 1
  return files.reduce((total, file) => total + cost(file, cpuCosts), 0)
}

// Keep the original import order within each process. Files in a process
// share their imported bundles and catalogs. Pair large suites with small ones.
export function distribute(files, processes) {
  const hands = Array.from({ length: Math.min(files.length, 2 * processes) }, () => ({ files: [], load: 0 }))
  const order = new Map(files.map((file, i) => [file, i]))
  for (const file of [...files].sort((a, b) => cost(b) - cost(a))) {
    const hand = hands.reduce((a, b) => a.load <= b.load ? a : b)
    hand.files.push(file)
    hand.load += cost(file)
  }
  return hands.map(({ files }) => ({ files: files.sort((a, b) => order.get(a) - order.get(b)) }))
}

// Keep the usual ceiling of four unless the caller explicitly asks for
// more. One Music worker can retain nearly 4 GiB. For larger pools reserve
// that much per lane and leave 2 GiB for the parent and child tools.
export function sdkLanes(value = process.env.CASCADE_TEST_WORKERS ?? '4', available = availableParallelism(),
  memory = process.availableMemory?.()) {
  const requested = cpuLanes(value, available)
  const capacity = memory === undefined ? 4 : Math.floor((memory / 2 ** 30 - 2) / 4)
  return Math.min(requested, Math.max(4, capacity))
}

// Standalone SDK workers run one file at a time. Some long files normally
// run inside a larger Studio batch, whose weight is a poor estimate here.
const sdkCosts = new Map([
  ['sdk-music-held-sound.test.mjs', 16],
  ['sdk-music-rendering.test.mjs', 9],
  ['sdk-music-returns.test.mjs', 7],
  ['sdk-music-inserts.test.mjs', 7],
  ['sdk-music-devices.test.mjs', 6],
  ['sdk-music-chosen-bars.test.mjs', 5],
])
function sdkCost({ files: [file], pattern }) {
  if (pattern && file.endsWith('/' + windows)) return cost(file) / 2
  return cost(file, sdkCosts)
}

// The two serial scripts remain the inventory for every worker budget.
// A single lane runs whole files, avoiding the cost of a second import.
export async function sdkPlan(lanes = 1) {
  const { scripts } = JSON.parse(await readFile('package.json', 'utf8'))
  const files = Object.entries(scripts).filter(([name]) => /^test:sdk:\d+$/.test(name)).flatMap(([name, command]) => {
    const [node, test, serial, ...paths] = command.split(' ')
    if (node !== 'node' || test !== '--test' || serial !== '--test-concurrency=1' ||
      !paths.length || paths.some(path => !/^tests\/[\w./-]+\.test\.mjs$/.test(path)))
      throw Error('Expected a list of SDK test files in ' + name)
    return paths
  })
  if (!files.length || new Set(files).size !== files.length) throw Error('Expected unique SDK source tests')
  const together = [], alone = []
  for (const file of files) {
    const name = file.split('/').at(-1)
    if (timed.includes(name)) alone.push({ files: [file] })
    else if (lanes > 1 && name === windows) together.push(...windowJobs(file, lanes))
    else together.push({ files: [file] })
  }
  together.sort((a, b) => sdkCost(b) - sdkCost(a))
  return { together, alone }
}

/** Share one worker budget across npm test. Each process still belongs to
 * one group. Only the timed checks have to wait for every other worker. */
export async function cpuPlan(entries, processes, shard, batchSize) {
  if (!entries.length || entries.some(entry => !/^tests\/[-\w./]+\.mjs$/.test(entry)) || new Set(entries).size !== entries.length)
    throw Error('Specify each CPU test entry once')
  // Shards must deal the same ordered jobs even if a runner can use only
  // one core. Plan with CI's two lanes, then runJobs applies the local limit.
  const lanes = shard ? 2 : processes
  const plans = await Promise.all(entries.map(entry => testPlan(entry, lanes, batchSize)))
  const owners = new Set()
  for (const { together, alone } of plans) {
    // A name filter can split one file across several jobs within its group.
    const files = new Set([...together, ...alone].flatMap(job => job.files))
    for (const file of files) {
      if (owners.has(file)) throw Error(`More than one CPU group runs ${file}`)
      owners.add(file)
    }
  }
  const together = plans.flatMap(plan => plan.together)
  // Redwood uses several workers internally. Start it first so other
  // workers never sit idle waiting for the whole group to become free.
  const gallery = job => job.files[0].endsWith('/redwood-view.test.mjs')
  together.sort((a, b) => Number(gallery(b)) - Number(gallery(a)) || weight(b) - weight(a))
  const alone = plans.flatMap(plan => plan.alone)
  if (!shard) return { together, alone, groups: plans }

  // All machines must compute the same partitions, regardless of local CPU count.
  if (entries.length !== 1 || !/^[1-9]\d*\/[1-9]\d*$/.test(shard))
    throw Error('Expected one CPU suite and a shard such as 1/4')
  const [part, count] = shard.split('/').map(Number)
  if (part > count || count > together.length) throw Error('Invalid CPU shard ' + shard)
  return partitionJobs(together, alone, count)[part - 1]
}

// Assign the longest remaining job to the next free worker. Simulate the
// same two workers on each CI machine. Redwood runs first and occupies both.
// Time measurements run after both workers on their machine have finished.
export function partitionJobs(together, alone, count) {
  const shards = Array.from({ length: count }, () => ({ together: [], alone: [], early: 0, late: 0 }))
  for (const job of together) {
    const shard = shards.reduce((a, b) => a.early < b.early || (a.early === b.early && a.late <= b.late) ? a : b)
    shard.together.push(job)
    const end = shard.early + weight(job)
    if (job.files[0].endsWith('/redwood-view.test.mjs')) shard.late = end
    shard.early = Math.min(shard.late, end)
    shard.late = Math.max(shard.late, end)
  }
  for (const job of alone) {
    const shard = shards.reduce((a, b) => a.late <= b.late ? a : b)
    shard.alone.push(job)
    shard.late += weight(job)
  }
  return shards.map(({ together, alone }) => ({ together, alone }))
}
