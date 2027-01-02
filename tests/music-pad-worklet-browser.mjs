// Run with node tests/music-pad-worklet-browser.mjs. Compare the worklet's
// output before the speaker, where we can check every sample even on a CI VM.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const capture = `
class Capture extends AudioWorkletProcessor {
  constructor({ processorOptions: { start, length } }) {
    super()
    this.start = start
    this.length = length
    this.frames = 0
    this.samples = new Float32Array(length * 2)
  }
  process([input], [[output]]) {
    // The input can keep this node running after the requested capture
    // has been transferred, especially while the page is still busy.
    if (this.frames === this.length) return false
    const until = currentFrame + output.length
    if (until <= this.start) return true
    const from = Math.max(0, this.start - currentFrame)
    const to = Math.min(output.length, this.start + this.length - currentFrame)
    if (currentFrame + from !== this.start + this.frames || !input[0] || !input[1])
      throw Error('Missing pad frames at ' + this.frames)
    for (let i = from; i < to; i++) {
      this.samples[this.frames] = input[0][i]
      this.samples[this.length + this.frames++] = input[1][i]
    }
    if (this.frames < this.length) return true
    this.port.postMessage(this.samples, [this.samples.buffer])
    return false
  }
}
registerProcessor('capture-pads', Capture)
`

async function compare({ code, rate }) {
  const sound = Float32Array.from({ length: 64000 }, (_, i) => .32 * Math.sin(i * .081) + .19 * Math.cos(i * .113))
  const length = Math.round(rate * .61)
  const count = 9
  const strike = i => Math.round(rate * .059 * i)
  const edit = Math.round(rate * .126) // two voices sounding, six strikes still queued
  async function play(busy, retime) {
    const context = new AudioContext({ sampleRate: rate, latencyHint: 'interactive' })
    const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }))
    let timeout
    try {
      await context.audioWorklet.addModule(url)
      const pad = new AudioWorkletNode(context, 'music-pad', {
        numberOfInputs: 0, outputChannelCount: [2],
        processorOptions: { root: 440, turns: new Uint32Array(16) },
      })
      await context.resume()
      // Start inside a quantum and leave enough time for the worklet to prepare all the hits.
      const start = Math.ceil((context.currentTime + .24) * rate / 128) * 128 + 33
      const tap = new AudioWorkletNode(context, 'capture-pads', {
        channelCount: 2, outputChannelCount: [2], processorOptions: { start, length },
      })
      const lights = [], turns = [], acks = []
      const done = new Promise((resolve, reject) => {
        let samples
        const check = () => {
          if (samples && lights.length >= count && acks.length >= count) resolve(samples)
        }
        timeout = setTimeout(() => reject(Error('Pad capture timeout at ' + rate)), 6000)
        for (const [name, node] of [['pad', pad], ['capture', tap]]) node.onprocessorerror = event => {
          reject(Error(name + ' failed at ' + rate + ' Hz (busy=' + busy + ', retime=' + retime + ') ' + event.message))
        }
        tap.port.onmessage = ({ data }) => { samples = data; check() }
        pad.port.onmessage = ({ data }) => {
          if (data.type === 'ack') acks.push(data.rev)
          if (data.type === 'light') {
            lights.push(data.rev)
            turns.push(data.turn)
          }
          check()
        }
      })
      // Capture emits silence. The actual output never reaches a speaker.
      pad.connect(tap).connect(context.destination)
      const patch = { preset: 0, 'p0.warp': 4, 'p0.warpRatio': 150, 'p0.warpQuality': 2,
        'p0.voices': 2, 'p0.pan': 31, 'p0.crush': 16 }
      // Only the reference knows the future setting at preparation time. The
      // busy run must apply the edit to hits already waiting inside the worklet.
      const settings = { warp: 4, warpQuality: 2, warpRatio: 75, warpAnchor: 70, warpTarget: 34 }
      const changed = { ...patch, ...Object.fromEntries(Object.entries(settings).map(([k, v]) => ['p0.' + k, v])) }
      for (let i = 0; i < count; i++) pad.port.postMessage({
        type: 'down', scheduled: true, key: 'key' + i, rev: i + 1, note: 36, velocity: 100 + i, tempo: 120,
        patch: retime && !busy && strike(i) > edit ? changed : patch,
        at: (start + strike(i)) / rate, sounds: i ? [] : [[0, { rate, left: sound, right: sound }]],
      })
      if (retime) pad.port.postMessage({
        type: 'warp', rev: count + 1, at: (start + edit) / rate, pad: 0, settings, tempo: 120,
      })
      let layouts = 0, blockedMs = 0
      if (busy) {
        const main = document.querySelector('main')
        // Check the rendering clock synchronously, before yielding to any message
        // callbacks. Give slower hosts room to cover the entire capture in one task.
        const frame = () => Math.round(context.currentTime * rate) - start
        if (frame() >= 0) throw Error('Pad playback began before layout stress at ' + rate)
        const begin = performance.now()
        do {
          main.replaceChildren(...Array.from({ length: 64 }, () => document.createElement('button')))
          main.style.width = 400 + layouts % 150 + 'px'
          void main.offsetHeight
          layouts++
          blockedMs = performance.now() - begin
        } while (blockedMs < 760 || (frame() < length && blockedMs < 3000))
        if (frame() < length) throw Error('Audio clock stalled after ' + frame() + ' frames at ' + rate)
      }
      const samples = await done
      for (const replies of [lights, turns, acks])
        if (replies.length !== count || replies.some((rev, i) => rev !== i + 1)) throw Error('Missed or reordered pad reply')
      return { samples, layouts, blockedMs }
    } finally {
      clearTimeout(timeout)
      URL.revokeObjectURL(url)
      await context.close()
    }
  }
  let original
  const runs = []
  for (const retime of [false, true]) {
    const { samples: reference } = await play(false, retime)
    const { samples, layouts, blockedMs } = await play(true, retime)
    let changedWhilePlaying = false
    for (let i = 0; i < samples.length; i++) {
      const frame = i % length
      if (!Number.isFinite(samples[i]) || !Object.is(samples[i], reference[i]))
        throw Error('Pad mismatch at ' + rate + ' Hz, channel ' + Math.floor(i / length) + ', frame ' + frame + ', retime ' + retime)
      if (original && !Object.is(original[i], samples[i])) {
        if (frame < edit) throw Error('Early Warp edit at frame ' + frame)
        if (frame < strike(3)) changedWhilePlaying = true
      }
    }
    if (retime && !changedWhilePlaying) throw Error('Warp missed sounding voices at ' + rate)
    original = samples
    const audible = [0, 1].every(side => samples.subarray(side * length, (side + 1) * length).some(x => Math.abs(x) > .00001))
    runs.push({ rate, retime, layouts, blockedMs: Math.round(blockedMs), frames: length, audible })
  }
  return runs
}

export async function checkPadWorklet(browser) {
  const { outputFiles } = await build({
    entryPoints: ['examples/mixer/waterfallmusic/devices/pad-processor.ts'],
    bundle: true, write: false, format: 'iife', target: 'es2022', minify: true,
  })
  const page = await browser.newPage()
  try {
    // localhost is a secure context for AudioWorklet. Serve only the in-memory fixture.
    await page.route('http://localhost/**', route => route.fulfill({ contentType: 'text/html', body: '<main></main>' }))
    await page.goto('http://localhost/')
    for (const rate of [44100, 48000, 96000]) {
      const runs = await page.evaluate(compare, { rate, code: outputFiles[0].text + '\n' + capture })
      for (const result of runs) {
        assert.ok(result.layouts > 0 && result.audible, JSON.stringify(result))
        console.log(result)
      }
    }
  } finally {
    await page.close()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const browser = await launchChrome({ channel: 'chrome', headless: true,
    args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-gpu'] })
  try {
    await checkPadWorklet(browser)
  } finally {
    await browser.close()
  }
}
