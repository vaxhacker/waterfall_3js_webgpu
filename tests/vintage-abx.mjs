// Listening-room fixture only. Both references use the production kernel
// with the same knobs and input level. Match the output after the circuit.
import { makeVintage } from '../packages/waterfall-core/src/sim/vintage-kernel'
import { vintagePlan } from '../packages/waterfall-core/src/sim/vintage-filter'

// Apply short edge fades and one stereo gain. Preserve the attack of
// the test strike. The command-line field test uses the same input gain.
export function prepareLoop(channels, fadeIn) {
  let peak = 0.001
  for (const pcm of channels) {
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] *= Math.min(1, (pcm.length - i) / 600, fadeIn ? i / 600 : 1)
      peak = Math.max(peak, Math.abs(pcm[i]))
    }
  }
  for (const pcm of channels) for (let i = 0; i < pcm.length; i++) pcm[i] *= 0.45 / peak
}

export function matchedPair(rate, board, channels) {
  const frames = channels[0].length
  if (!frames || channels.length !== 2 || channels[1].length !== frames) throw Error('Choose a stereo loop.')
  const pair = [0, 5].map((color) => {
    const eq = { ...board, on: true, values: { ...board.values, color } }
    if (board.id === 'classicEx' && !color) eq.values.sat = 0
    const dsp = makeVintage(rate, vintagePlan(eq, rate))
    const pcm = [new Float32Array(frames), new Float32Array(frames)]
    dsp.process(0, channels[0], channels[1], pcm[0], pcm[1])
    let power = 0,
      peak = 0
    for (const channel of pcm) {
      for (let i = 0; i < frames; i++) {
        // Keep a ringing stage from cutting off sharply at the end of a take.
        channel[i] *= Math.min(1, (frames - 1 - i) / (0.005 * rate))
        const x = channel[i]
        peak = Math.max(peak, Math.abs(x))
        power += x * x
      }
    }
    const rms = Math.sqrt(power / (2 * frames))
    if (!Number.isFinite(rms) || rms < 1e-8) throw Error('Too little signal. Try another loop or open the filters.')
    return { pcm, rms, peak }
  })
  // One fixed gain per stereo pair preserves dynamics and the balance
  // between ears. Leave room under the safety shaper on both paths.
  const target = Math.min(0.06, ...pair.map(({ rms, peak }) => (0.28 * rms) / peak))
  return pair.map(({ pcm, rms }) => {
    for (const channel of pcm) for (let i = 0; i < frames; i++) channel[i] *= target / rms
    return pcm
  })
}

// Each trial is an independent draw. Replays never change its identity.
// Give no feedback about answers until the end of the eight trials.
export function blindRun(draw = Math.random) {
  const choices = Array.from({ length: 8 }, () => (draw() < 0.5 ? 0 : 1))
  let hits = 0,
    index = 0,
    played = false
  return {
    get progress() {
      return index
    },
    get count() {
      return choices.length
    },
    get score() {
      return index === choices.length ? hits : undefined
    },
    play(key) {
      if (index === choices.length) return
      if (key === 2) played = true
      return key === 2 ? choices[index] : key
    },
    answer(key) {
      if (!played || (key !== 0 && key !== 1)) return
      if (choices[index] === key) hits++
      index++
      played = false
    },
  }
}

/** One worker per comparison, two snapshots, no rendering on a replay.
 * Source and answer key remain in this document. Closing releases both. */
export async function compareBlind(output, recording, board, title, workerSource) {
  const dialog = document.getElementById('trial').content.firstElementChild.cloneNode(true)
  const status = dialog.querySelector('output')
  const buttons = [...dialog.querySelectorAll('[data-listen]')]
  const guesses = [...dialog.querySelectorAll('[data-answer]')]
  const context = output.context
  const run = blindRun()
  let voice, worker, url
  function stop() {
    voice?.()
    voice = undefined
    for (const key of buttons) key.setAttribute('aria-pressed', 'false')
  }
  function retire() {
    worker?.terminate()
    if (url) URL.revokeObjectURL(url)
    worker = undefined
    url = undefined
  }
  dialog.querySelector('strong').textContent = title
  dialog.querySelector('[data-stop]').onclick = stop
  dialog.querySelector('[data-close]').onclick = () => dialog.close()
  dialog.onclose = () => {
    stop()
    retire()
    dialog.remove()
  }
  document.body.append(dialog)
  dialog.showModal()
  try {
    const source = await recording
    if (!dialog.open) return
    url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }))
    worker = new Worker(url)
    worker.onerror = () => {
      status.textContent = 'Comparison unavailable. The browser could not start the local worker.'
      retire()
    }
    worker.onmessage = ({ data }) => {
      retire()
      if (!dialog.open) return
      if (data.error) {
        status.textContent = data.error
        return
      }
      const buffers = data.map(([left, right]) => {
        const buffer = context.createBuffer(2, left.length, context.sampleRate)
        buffer.copyToChannel(left, 0)
        buffer.copyToChannel(right, 1)
        return buffer
      })
      function update() {
        for (const guess of guesses) guess.disabled = true
        status.textContent =
          run.score === undefined
            ? `Trial ${run.progress + 1} of ${run.count} · Play X, then choose.`
            : `${run.score} of ${run.count} correct · Session complete`
        if (run.score !== undefined) dialog.querySelector('fieldset').disabled = true
      }
      for (const [key, button] of buttons.entries()) {
        button.disabled = false
        button.onclick = () => {
          stop()
          // Every key fades out the old excerpt and starts at the same
          // sample. Avoid a splice that would give away a change of path.
          const src = context.createBufferSource(),
            gain = context.createGain()
          src.buffer = buffers[run.play(key)]
          src.connect(gain).connect(output)
          const end = () => {
            gain.gain.setTargetAtTime(0, context.currentTime, 0.003)
            src.stop(context.currentTime + 0.018)
          }
          voice = end
          src.onended = () => {
            gain.disconnect()
            if (voice === end) {
              voice = undefined
              button.setAttribute('aria-pressed', 'false')
            }
          }
          button.setAttribute('aria-pressed', 'true')
          src.start(context.currentTime + 0.02)
          if (key === 2) for (const guess of guesses) guess.disabled = false
        }
      }
      for (const [key, button] of guesses.entries()) {
        button.onclick = () => {
          stop()
          run.answer(key)
          update()
          if (run.score === undefined) buttons[2].focus()
        }
      }
      update()
    }
    worker.postMessage({
      rate: context.sampleRate,
      board,
      channels: [source.getChannelData(0), source.getChannelData(1)],
    })
  } catch (error) {
    retire()
    status.textContent = error.message
  }
}
