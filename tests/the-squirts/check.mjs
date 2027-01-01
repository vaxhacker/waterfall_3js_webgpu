import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { capture, compare, serialize } from './fingerprint.mjs'
import { checkMusic } from './music-drift.mjs'
import { jogChecks } from './jog.mjs'
import { passiveEffects } from './passive.mjs'
import { auditions } from './listen.mjs'
import { discoveries, makeMap } from './pairs.mjs'
import { prepare } from './rack.mjs'

const reference = new URL('./reference.json', import.meta.url)
const json = file => JSON.parse(readFileSync(file, 'utf8'))
const node = (script, ...args) => execFileSync(process.execPath,
  [fileURLToPath(new URL(script, import.meta.url)), ...args], { stdio: 'inherit' })

// A retry must never replace a failed attempt or bless its measurements.
// Only the final result marks a completed run. Keep it outside the website.
export async function checkRelease({ version, release, revision, full, against,
  archive = process.env.WATERFALL_SQUIRT_ARCHIVE || '.cache/TheSquirts' }) {
  const base = resolve(archive, version, release)
  mkdirSync(base, { recursive: true })
  const root = mkdtempSync(join(base, Date.now() + '-'))
  console.log('TheSquirts evidence', root)
  const save = (name, data) => writeFileSync(join(root, name), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' })
  const run = { version, release, revision, full, node: process.version, started: new Date().toISOString() }
  save('run.json', run)
  try {
    const bench = await prepare()
    const snapshot = capture(bench)
    writeFileSync(join(root, 'fingerprint.json'), serialize(snapshot), { flag: 'wx' })
    const changes = compare(json(reference), snapshot)
    save('changes.json', changes)
    if (against) save('comparison.json', { against, changes: compare(json(against), snapshot) })
    if (changes.length) {
      console.error(changes.slice(0, 5))
      throw Error(`${changes.length} audio changes outside tolerance. Inspect ${join(root, 'changes.json')}`)
    }
    const musicProbes = await checkMusic(root)
    const jog = jogChecks(bench, snapshot.seed, full)
    save('jog.json', jog)
    const passive = passiveEffects(bench, snapshot.seed, full)
    save('passive.json', passive)
    const gestures = jog.motion.reduce((sum, row) => sum + row.count, 0)
    const result = { ...run, musicProbes, devices: Object.keys(snapshot.devices).length, gestures, idleSweeps: passive.sweeps }
    console.log('TheSquirts checked', gestures, 'wheel gestures and', passive.sweeps, 'idle sweeps')
    if (full) {
      // The static fingerprints cannot expose state carried across a live
      // mode switch. Exercise those boundaries before the long rack run.
      for (const suite of ['hardware', 'jog', 'blkhole', 'multitap', 'environmental', 'scene-sensors', 'audio-nodes']) {
        node('../' + suite + '.test.mjs')
      }
      const rows = join(root, 'responses.jsonl')
      node('./run.mjs', '--suite', 'deep', '--seed', String(snapshot.seed), '--out', rows)
      const map = makeMap(rows, join(root, 'TheSquirts.html'))
      save('ordinary-peaks.json', map.overs)
      const picks = discoveries(map)
      const trios = auditions(bench, join(root, 'masked'), snapshot.seed, picks)
      for (const [i, pick] of picks.entries()) pick.trio = trios - picks.length + i + 1
      save('discoveries.json', picks)
      Object.assign(result, { ...map.summary, trios, discoveries: picks.length })
    }
    save('passed.json', { ...result, finished: new Date().toISOString() })
    console.log('TheSquirts passed', result.devices, 'device fingerprints', root)
    return root
  } catch (error) {
    save('failed.json', { error: error.message, stack: error.stack })
    throw error
  }
}
