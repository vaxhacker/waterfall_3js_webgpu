import assert from 'node:assert/strict'

// Track only the recorder strip. Music and other water in the preset
// could otherwise hide a dead microphone. Meter on the audio thread so
// no UI event loop stall can hide a bad block between two polls.
export async function checkFieldMotion(page) {
  const result = await page.evaluate(async () => {
    const { areaResponse, createStudio, moveMic, soundLibrary, tour } = window.fixture
    const ctx = new AudioContext({ sampleRate: 48000 })
    const studio = createStudio(ctx, ctx.createGain(), soundLibrary(ctx))
    try {
      await ctx.resume()
      const url = URL.createObjectURL(new Blob([`
        registerProcessor('field-motion', class extends AudioWorkletProcessor {
          frames = 0
          peak = 0
          process([input], [output]) {
            for (const track of input) for (const sample of track)
              this.peak = Math.max(this.peak, Math.abs(sample))
            this.frames += output[0].length
            if (this.frames >= sampleRate / 10) {
              this.port.postMessage(this.peak)
              this.peak = this.frames = 0
            }
            return true
          }
        })
      `], { type: 'text/javascript' }))
      try { await ctx.audioWorklet.addModule(url) } finally { URL.revokeObjectURL(url) }
      const probe = new AudioWorkletNode(ctx, 'field-motion')
      const peaks = [], takes = [], changes = []
      probe.port.onmessage = ({ data }) => peaks.push(data)
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      for (const index of [0, 1, 5, 0]) {
        const cue = tour.cues[index].settings
        if (takes.length) changes.push(peaks.length)
        const area = areaResponse(cue)
        let scene = { ...cue, audioFieldRigMix: 100, audioFieldRigListen: 1 }
        const update = () => studio.update(1, 1, scene, ctx.currentTime, area)
        update()
        await studio.ready
        await wait(300)
        if (!takes.length) {
          studio.inputs.Field.connect(probe)
          probe.connect(ctx.destination)
          // The processor also runs before the initial clip is connected.
          // Start the gesture only once the strip has actually sounded.
          const deadline = performance.now() + 5000
          while (!peaks.some(p => p > .00001)) {
            if (performance.now() > deadline) throw Error('Field strip never started')
            await wait(20)
          }
          peaks.splice(0, peaks.findIndex(p => p > .00001))
        }
        for (let i = 0; i < 60; i++) {
          const move = moveMic(1, .5 + .49 * Math.sin(i / 6), .5 + .46 * Math.cos(i / 4), scene.audioFieldMic1Rail)
          scene = { ...scene, ...move }
          update()
          await wait(16)
        }
        const field = studio.readField()
        takes.push([field?.take, field?.state, field?.source?.impulse])
      }
      return { takes, changes, silent: peaks.flatMap((p, i) => p === 0 ? [i] : []), windows: peaks.length, low: Math.min(...peaks), high: Math.max(...peaks) }
    } finally {
      studio.close()
      await ctx.close()
    }
  })
  console.log('Field motion · 48 kHz', result)
  assert.deepEqual(result.takes, [7, 8, 9, 7].map(take => [take, 'loop', true]))
  assert.ok(result.windows >= 36)
  assert.ok(result.low > .00001 && Number.isFinite(result.high), 'recorder stopped or produced invalid audio during a drag')
}
