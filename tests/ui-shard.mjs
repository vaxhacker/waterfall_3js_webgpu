import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'

// Approximate seconds from the 1.23 single-browser runs. The suite itself
// supplies membership, including newly added checks and renamed groups.
const costs = new Map(Object.entries({
  sound: 18, river: 50, plants: 61, boulder: 94, moon: 85, sky: 54, designer: 41, dryft: 65,
  panel: 42, city: 18, water: 21, forest: 28, synths: 11, hush: 27, tinsel: 15, explorer: 102,
  achievements: 92, titles: 13, darkroom: 43, halls: 43, weather: 53, foam: 19, macros: 28,
  equations: 23, settingJumps: 28, tension: 9, settings: 86, color: 29, instruments: 65,
  voices: 44, tapes: 31, glass: 63,
  'the volume at every entrance': 46, 'master volume during Match': 15, 'master volume during A/B': 19,
  bindings: 10, desktop: 31, sourceHistory: 12, appsButton: 21, titleRoom: 13, showNow: 15, launch: 37,
  'the sharing window': 13, 'the way back': 20, header: 9, pullouts: 15, toolFit: 12, previews: 15,
  handoffs: 13, appMenu: 33, appFolders: 6, presetManager: 7, customFolders: 7, mixerMapping: 7,
}))

// Partial coverage is available only on an explicit, standalone invocation.
// Never let a focus flag, a path rewrite or the packaged browser runner use it.
export function uiShard(url, argv = process.argv) {
  const args = argv.slice(2)
  if (!args.some(arg => arg.startsWith('--ui-shard'))) return
  const match = /^--ui-shard=(plan|[1-9]\d*)\/([1-9]\d*)$/.exec(args[0])
  const path = fileURLToPath(url)
  if (!match || args.length !== 1 || path !== argv[1])
    throw Error('Run the suite directly with only --ui-shard=1/3 or --ui-shard=plan/3')
  const part = match[1] === 'plan' ? 0 : Number(match[1])
  const count = Number(match[2])
  if (count > 16 || part > count) throw Error(`Invalid UI shard ${args[0]}`)
  return { suite: basename(path, '.mjs'), part, count }
}

export function uiPlans({ suite, count }, { alone = {}, sideBySide = {}, vulkan = [] }) {
  const names = Object.keys(sideBySide)
  if (count > names.length || names.some(name => Object.hasOwn(alone, name)))
    throw Error('UI shards require distinct groups and at least one independent group per shard')
  const cost = name => costs.get(name) ?? (name.startsWith('windows from ') ? 18 : suite === 'interface' ? 36 : 5)
  const groups = Array.from({ length: count }, () => [])
  // Keep every timing or sound check together in its original order.
  const load = groups.map((_, i) => i ? 0 : Object.keys(alone).reduce((sum, name) => sum + cost(name), 0))
  for (const name of names.sort((a, b) => cost(b) - cost(a))) {
    const index = load.indexOf(Math.min(...load))
    groups[index].push([name, sideBySide[name]])
    load[index] += cost(name)
  }
  return groups.map((entries, i) => ({
    alone: i === 0 ? alone : {}, sideBySide: Object.fromEntries(entries), vulkan,
  }))
}

export async function runUI(shard, run, parts, log = console.log) {
  if (!shard) return run(parts)
  const { suite, count, part } = shard
  const plans = uiPlans(shard, parts)
  const names = plans.map(plan => [...Object.keys(plan.alone), ...Object.keys(plan.sideBySide)])
  if (!part) {
    log('UI shard plan', JSON.stringify({ suite, count, names }))
    return
  }
  const summary = JSON.stringify({ suite, count, part, names: names[part - 1] })
  log('Running UI shard', summary)
  const useDefault = process.env.CASCADE_BROWSER_WORKERS === undefined
  if (useDefault) process.env.CASCADE_BROWSER_WORKERS = '1'
  try {
    await run(plans[part - 1])
  } finally {
    if (useDefault) delete process.env.CASCADE_BROWSER_WORKERS
  }
  log('Passed UI shard', summary)
}
