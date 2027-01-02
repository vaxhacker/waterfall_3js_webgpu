// The desk of sound-desk.mjs with a channel worker that a test holds in its hand.
//
// The worker renders with the real code, in the same thread, and only when the test
// lets it answer. So a test can look at what is heard while a render is on its way.
import assert from 'node:assert/strict'
import { desk as open, rate } from './sound-desk.mjs'

/** The channel that the instrument is on. */
export const channel = 3
/** Enough turns for every promise between the page and a worker. */
export const microtasks = async () => { for (let i = 0; i < 40; i++) await null }
const steady = (patch, { left, right }) => {
  left.fill(patch.v31 / 100)
  right.fill(patch.v31 / 100)
}

/** A desk whose channel worker answers only when a test says so. Abyssal Engine plays a
 * steady level, a hundredth of its Output fader, so that a gap or a cut shows. `synth`
 * is another sound for it. */
export function workerDesk(t, api, synth = steady) {
  const abyssal = api.deviceBank.get('abyssal')
  const view = open(t, api)
  const { song, s, ctx, transport } = view
  const count = { page: 0, worker: 0 }
  let inWorker = false
  // No mock of node:test, which would keep each sound that it was called with.
  const { render } = abyssal
  abyssal.render = (patch, frame) => {
    count[inWorker ? 'worker' : 'page']++
    synth(patch, frame)
  }
  t.after(() => { abyssal.render = render })
  /** What each message asked for, and the bytes that came back. A test can change the jobs
   * until it lets the worker answer. */
  const sent = []
  const due = []
  let broken
  class HeldWorker {
    render = api.channelRenderer()
    constructor() { broken = () => this.onerror({ message: 'no sound today', preventDefault() {} }) }
    postMessage(message) {
      if (!message.jobs) return
      // What crosses here is a copy, as in a browser.
      const { id, jobs } = structuredClone(message)
      const entry = { jobs, channels: jobs.map(job => job.channel), bytes: 0 }
      sent.push(entry)
      due.push(() => {
        if (this.closed) return
        inWorker = true
        let parts
        try {
          parts = jobs.map(this.render)
        } catch ({ message }) {
          // As in channel-worker.ts.
          return this.onmessage({ data: { id, error: true, reason: message } })
        } finally {
          inWorker = false
        }
        const transfer = parts.flatMap(({ left, right }) => [left.buffer, right.buffer])
        entry.bytes = transfer.reduce((sum, { byteLength }) => sum + byteLength, 0)
        this.onmessage({ data: structuredClone({ id, parts }, { transfer }) })
      })
    }
    terminate() { this.closed = true }
  }
  const globals = {
    document: { getElementById: id => (id === 'music-channel-worker' ? { textContent: '/* test */' } : null) },
    Worker: HeldWorker,
  }
  for (const [key, value] of Object.entries(globals)) {
    const saved = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => (saved ? Object.defineProperty(globalThis, key, saved) : delete globalThis[key]))
  }
  song.receive('Wf33', 0)
  s.clock(120, 16)
  s.setBars(4)
  s.setChannel(channel, { volume: 127, expression: 127 })
  /** Let the workers answer, and the page act on it, until nobody waits. */
  const serve = async () => {
    for (let round = 0; round < 12; round++) {
      await microtasks()
      if (transport.playing) view.run(ctx.currentTime + 0.05)
      if (!due.length) return
      for (const reply of due.splice(0)) reply()
    }
    assert.fail('the desk asks for the same sound again and again')
  }
  // A drone rises in 60 ms out of silence, or out of a sound that is unlike it.
  const settle = () => view.run(ctx.currentTime + 0.1)
  const turn = patch => s.editChain(channel, { configure: 'abyssal', patch })
  return {
    ...view,
    count,
    due,
    sent,
    serve,
    /** Let some time pass, in seconds, without an answer from the workers. */
    async wait(seconds) {
      await microtasks()
      view.run(ctx.currentTime + seconds)
      await microtasks()
    },
    settle,
    /** The newest worker breaks down. */
    fail: () => broken(),
    turn,
    /** Choose a program. The titlebar does it in these two steps, see `load` in programs.ts. */
    program(patch) {
      turn(patch)
      song.dispatchEvent(new CustomEvent('device-program', { detail: 'Abyssal Engine' }))
    },
    add: () => { s.editChain(channel, { add: 'abyssal' }); turn({ v31: 50 }) },
    async play() {
      const started = transport.play()
      for (let i = 0; i < 12 && transport.starting; i++) {
        await microtasks()
        for (const reply of due.splice(0)) reply()
      }
      await started
      assert.ok(transport.playing, transport.error)
      view.run(transport.start + 0.1)
    },
    hear: (from, to = ctx.currentTime) => ctx.listen(song.destination(channel), from, to, 1)[0],
    /** The level of a player past any fade, or 0. */
    level: () => ctx.listen(song.destination(channel), ctx.currentTime - 1 / rate, ctx.currentTime, 1)[0][0],
  }
}
