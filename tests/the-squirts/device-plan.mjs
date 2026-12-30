// Share deterministic patches, ordering and clocks across the audio and MIDI labs.
import { random, fields, probes } from './probes.mjs'

export function devicePlan({ m, initial, exposed }, seed, midi) {
  const items = []
  function add(name, patch, probe = 'blips', rate = 48000, field = 'stereo', tempo = 150, rhythm = 0) {
    items.push({ name, patch, probe, rate: midi ? 48000 : rate, field, seed, tempo, rhythm })
  }
  add('default', initial)
  for (const [i, p] of m.presets.entries()) add('program ' + i, { ...initial, ...p.patch })
  if (midi && Object.hasOwn(initial, 'stepSource')) {
    for (const advance of [0, 1]) add('probe track ' + advance, { ...initial, stepSource: 1, advance })
  }
  for (const d of exposed) {
    for (const [edge, v] of [
      ['min', d.min],
      ['max', d.max],
    ])
      add(d.key + ' ' + edge, { ...initial, [d.key]: v })
  }
  const rng = random(seed)
  for (const [i, probe] of probes.entries()) {
    const patch = { ...initial }
    if (probe !== 'silence')
      for (const d of exposed) {
        const steps = Math.floor((d.max - d.min) / d.step + 1e-8)
        patch[d.key] = Math.min(d.max, d.min + d.step * Math.floor(rng() * (1 + steps)))
      }
    add(
      'mix ' + probe,
      patch,
      probe,
      [44100, 48000, 96000, 32000][i % 4],
      fields[i % fields.length],
      [90, 173, 220, 127][i % 4],
      i % 6,
    )
  }
  return items
}

// Exercise a sparse, uneven input. Empty cells between attacks distinguish
// counting events from advancing on the grid. Clear the fixture on bypass.
export function inputSteps(score, patch, silent) {
  if (!Object.hasOwn(patch, 'stepSource')) return
  const on = patch.stepSource && !silent
  for (const [step, note, velocity] of [
    [1, 56, 107],
    [2, 64, 72],
    [5, 61, 81],
    [8, 73, 118],
  ])
    score.setStep(1, step, { note, velocity: on ? velocity : 0, gate: 75 })
}
