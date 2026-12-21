// Native stage checks and the illustrated picker strips share one reference
// frame. The usual gallery-native command takes --post-samples --width=320.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function postSamples(m, dir, width, height, base, expose) {
  const records = {}
  const snapshot = async (label, patch, reference) => {
    const reader = {}
    const shot = await expose(m.applyPatch(base, patch), label, reader)
    const frame = Buffer.from(reader.reference)
    let changed = 0, squares = 0
    if (reference) {
      for (let i = 0; i < frame.length; i += 4) {
        let peak = 0
        for (let c = i; c < i + 3; c++) {
          const delta = frame[c] - reference[c]
          squares += delta * delta
          peak = Math.max(peak, Math.abs(delta))
        }
        if (peak > 1) changed++
      }
    }
    const rms = Math.sqrt(squares / (3 * width * height))
    records[label] = { ...shot, changed, rms }
    console.log(label, changed, rms.toFixed(2))
    return frame
  }
  const clear = await snapshot('base', {})
  const strip = async (name, patches) => {
    const list = []
    for (const [key, patch] of Object.entries(patches)) {
      const label = name + '-' + key.toLowerCase().replaceAll(' ', '-')
      const frame = await snapshot(label, patch, clear)
      assert.equal(frame.equals(clear), key === 'Clear' || key === 'Off', key)
      list.push(frame)
    }
    const file = join(dir, name + '.rgba')
    await writeFile(file, Buffer.concat(list))
    try {
      execFileSync('convert', [
        '-size', width + 'x' + (height * list.length), '-depth', '8', 'rgba:' + file,
        '-quality', '78', join(dir, name + '.webp'),
      ], { stdio: 'inherit', timeout: 30000 })
    } finally {
      await unlink(file)
    }
  }
  await strip('demo-modes', Object.fromEntries(m.demos.map(demo => [demo, { demo, demoMix: 1 }])))
  await strip('demo-programs', m.demoPrograms)
  await strip('orbit-programs', m.juliaPrograms)
  const demo = m.demoPrograms['Glass rosette']
  const julia = m.juliaPrograms['Peacock tail']
  const combined = { ...demo, ...julia }
  const a = await snapshot('demo', demo, clear)
  const b = await snapshot('julia', julia, clear)
  const both = await snapshot('combined', combined, clear)
  for (const [name, patch, reference] of [
    ['no-demo', { demoBypass: true }, b],
    ['no-julia', { juliaBypass: true }, a],
    ['no-effects', { demoBypass: true, juliaBypass: true }, clear],
    ['zero-both', { demoMix: 0, julia: 0 }, clear],
  ]) {
    const result = await snapshot(name, { ...combined, ...patch }, reference)
    assert.ok(result.equals(reference), name)
  }
  for (const [name, patch] of [
    ['dry-sheet', { sendJuliaSheet: 0, sendDemoMixSheet: 0 }],
    ['no-lens', { orbitLens: 0 }],
    ['no-light', { orbitLight: 0 }],
    ['folds', { demoFolds: 4 }],
    ['ridge', { detailGain: 1, detailScale: 4 }],
  ]) {
    const result = await snapshot(name, { ...combined, ...patch }, both)
    assert.ok(!result.equals(both), name)
  }
  const after = await snapshot('return', {}, clear)
  assert.ok(after.equals(clear))
  const poses = new Set(Object.values(records).map(r => JSON.stringify([r.eye, r.look, r.time])))
  assert.equal(poses.size, 1)
  await writeFile(join(dir, 'review.json'), JSON.stringify(records, null, 2))
}
