import assert from 'node:assert/strict'

// Use the same capture edge and encoder as a clip, without a microphone,
// camera or file. Both copies of a short burst share one encoded track.
// Measuring the gap cancels codec priming and the recorder's startup time.
export async function checkMasteringCapture(page, source) {
  const report = await page.evaluate(async code => {
    const { FallsAudio, createEqualizer, outputEQDefaults } =
      await import('data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(code))))
    const host = new FallsAudio()
    let capture, recorder, eq
    try {
      await host.resume()
      const output = host.output
      const ctx = output.context
      output.disconnect(ctx.destination)
      const rate = ctx.sampleRate
      // Exercise a second attachment. Closing the old capture must leave
      // the active one connected, even if cleanup fires twice.
      const old = host.capture()
      capture = host.capture()
      old.detach()
      old.track.stop()
      old.detach()
      const chunks = []
      recorder = new MediaRecorder(new MediaStream([capture.track]), {
        mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000,
      })
      const clip = new Promise((resolve, reject) => {
        recorder.ondataavailable = event => chunks.push(event.data)
        recorder.onerror = event => reject(event.error)
        recorder.onstop = () => resolve(new Blob(chunks))
      })
      eq = createEqualizer(ctx, 'audio')
      eq.update({ ...outputEQDefaults, audioEqEngine: 4, audioEqTrim: -6 })
      eq.output.connect(output)
      const input = ctx.createBufferSource()
      input.buffer = ctx.createBuffer(1, Math.floor(rate * .065), rate)
      const pcm = input.buffer.getChannelData(0)
      for (let i = 0; i < pcm.length; i++) {
        // A smooth envelope makes the center of energy insensitive to
        // lossy encoding of the first and last few samples.
        pcm[i] = .16 * Math.sin(2 * Math.PI * 800 * i / rate) * Math.sin(Math.PI * i / pcm.length) ** 2
      }
      input.connect(output)
      input.connect(eq.input)
      recorder.start()
      // Stop driving the EQ before its first delayed sample can arrive.
      // Schedule the end against audio time so a busy UI cannot stop early.
      const end = ctx.createConstantSource()
      end.offset.value = 0
      end.connect(output)
      const finished = new Promise(resolve => { end.onended = resolve })
      const start = ctx.currentTime + .3
      input.start(start)
      end.start()
      end.stop(start + pcm.length / rate + eq.seconds + .25)
      await finished
      recorder.stop()
      const decoded = await ctx.decodeAudioData(await (await clip).arrayBuffer())
      const signal = decoded.getChannelData(0)
      const first = signal.findIndex(value => Math.abs(value) > .025)
      if (first < 0) throw Error('Silent EQ recording')
      // Split halfway between the two bursts. A missing delayed copy,
      // double latency, a truncated tail or a second dry wire must fail.
      const boundary = first + Math.round(4096 * decoded.sampleRate / rate)
      function energy(from, to) {
        let sum = 0, moment = 0
        for (let i = from; i < to; i++) {
          const power = signal[i] ** 2
          sum += power
          moment += i * power
        }
        return { sum, center: moment / sum }
      }
      const dry = energy(0, boundary), wet = energy(boundary, signal.length)
      return {
        rate, delayMs: 1000 * (wet.center - dry.center) / decoded.sampleRate,
        trimDb: 10 * Math.log10(wet.sum / dry.sum), dryEnergy: dry.sum,
      }
    } finally {
      if (recorder?.state === 'recording') recorder.stop()
      capture?.detach()
      capture?.track.stop()
      eq?.disconnect()
      host.close()
    }
  }, source)
  const label = JSON.stringify(report)
  assert.ok(report.dryEnergy > .25, label)
  assert.ok(Math.abs(report.delayMs - 8192000 / report.rate) < 5, label)
  assert.ok(Math.abs(report.trimDb + 6) < .5, label)
  console.log('Mastering capture after source stop', report)
}
