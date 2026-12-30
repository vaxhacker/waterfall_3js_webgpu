import assert from 'node:assert/strict'

/** Expression belongs to the channel strip. Tide Glass cannot reach it from a
 * saved patch, and the strip's own fader scales the synth, a pad and a gate.
 * Neither an active transport nor physical MIDI is required. */
export async function timedCCChecks(page) {
  const result = await page.evaluate(() => {
    const Project = window.waterfallMusic.project.constructor
    const project = new Project()
    const { sequence, sampler, receiver } = project
    try {
      project.receive('Wf33',1)
      sequence.clock(100, 2)
      sequence.setChannel(1, { volume: 127 })
      sequence.setStep(1, 1, { note: 60, velocity: 127, gate: 100 })
      const source = new AudioBuffer({ numberOfChannels: 1, length: 7200, sampleRate: 48000 })
      source.getChannelData(0).fill(0.5)
      sampler.loadBuffer(1, source)
      sampler.route({ channel: 1, keyPad: 1 })
      const reference = receiver.render()
      sequence.editChain(1, { add: 'tideglass' })
      sequence.editChain(1, {
        configure: 'tideglass',
        patch: { route1: 12, mode: 2, amount: 100, ceiling: 124, attack: 0.25, decay: 0.25, sustain: 25, release: 0 },
      })
      const sent = sequence.messages().filter(e => e.automation).length
      sequence.setChannel(1, { expression: 31 })
      const wf = receiver.render()
      const pad = sampler.render(sequence)
      let error = 0
      let peak = 0
      for (let side = 0; side < 2; side++) {
        const dry = reference.getChannelData(side)
        const wet = wf.getChannelData(side)
        const sample = pad.getChannelData(side)
        const level = 31 / 127
        for (let i = 0; i < 7200; i++) {
          peak = Math.max(peak, Math.abs(wet[i]))
          error = Math.max(error, Math.abs(wet[i] - dry[i] * level), Math.abs(sample[i] - 0.5 * level))
        }
      }
      project.tune({ audioRoar: 64 })
      project.receive('Falls', 1)
      const gates = [0, 0.04, 0.09, 0.2, 0.39].map(t => Math.round(project.frame(t, true).audioRoar * 127 / 64))
      return { error, peak, gates, sent }
    } finally {
      project.close()
    }
  })
  assert.equal(result.sent, 0)
  assert.ok(result.error < 1e-6 && result.peak > 0, JSON.stringify(result))
  assert.deepEqual(result.gates, [31, 31, 31, 0, 31])
}
