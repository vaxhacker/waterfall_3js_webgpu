import assert from 'node:assert/strict'
import { readFile, writeFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { curtainStudy } from './curtain-detector.mjs'
import { curtainRegions, curtainSettings } from './curtain-region.mjs'

// Project on the central frame. Keep the camera drift alongside the score
// so an animation of the camera cannot silently count as a clean still view.
export function observeCurtains(width, height, frames) {
  const study = curtainStudy(width, height, frames)
  let first, projection, settings
  let count = 0, camShift = 0
  function observe(s, rig, sim) {
    const matrix = rig.vp.elements
    assert.ok(matrix.length === 16 && Array.from(matrix).every(Number.isFinite), 'Invalid curtain camera')
    first ??= Array.from(matrix)
    for (let i = 0; i < 16; i++) camShift = Math.max(camShift, Math.abs(matrix[i] - first[i]))
    if (count === Math.floor(frames / 2)) {
      projection = curtainRegions(s, rig, width, height, sim)
      settings = curtainSettings(s)
    }
    count++
  }
  return {
    sample(rgba, s, rig, sim) {
      study.sample(rgba)
      observe(s, rig, sim)
    },
    sampleLuma(gray, s, rig, sim) {
      study.sampleLuma(gray)
      observe(s, rig, sim)
    },
    report() {
      assert.equal(count, frames, 'Incomplete curtain observation')
      const result = study.report(projection)
      if (camShift > .001 && result.status === 'quiet') result.status = 'unresolved'
      return { ...result, camShift, settings }
    },
  }
}

// A failed rerun may have overwritten individual PNGs. Never leave a
// stale aggregate pointing at a mixture of captures from two runs.
export async function startSurvey(dir) {
  for (const name of ['curtains.json', 'curtains.html']) {
    try {
      await unlink(join(dir, name))
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
}

// Write the summary from the scenes captured in THIS invocation. A file
// from a previous run in the same directory is never counted as coverage.
export async function writeSurvey(dir, scans, caption = '') {
  assert.ok(scans.length, 'No scenes were scanned')
  const ids = new Set()
  const totals = {}
  for (const scan of scans) {
    const { index, sequence, luma, status, folder = '' } = scan
    assert.ok(Number.isInteger(index) && index >= 0)
    assert.match(folder, /^(?:[a-z0-9_-]+\/)?$/i)
    assert.match(sequence, /^[a-f0-9]{64}$/)
    assert.match(luma, /^[a-f0-9]{64}$/)
    assert.ok(!ids.has(folder + index), 'Duplicate survey view')
    ids.add(folder + index)
    totals[status] = (totals[status] ?? 0) + 1
  }
  const data = JSON.stringify({ caption, totals, scans })
  const page = await readFile(new URL('./curtain-survey.html', import.meta.url), 'utf8')
  await writeFile(join(dir, 'curtains.json'), `${data}\n`)
  await writeFile(join(dir, 'curtains.html'), page.replace('/* survey data */ { scans: [] }', () => data.replaceAll('<', '\\u003c')))
  console.log('Curtain survey', JSON.stringify(totals), join(dir, 'curtains.html'))
}
