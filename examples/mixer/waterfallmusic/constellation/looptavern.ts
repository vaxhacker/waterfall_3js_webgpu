import { audioModule } from '@waterfallsim/sdk/audio/module'
import {
  breakCard,
  held,
  loopCard,
  preparedSample,
  sampleDial,
} from '@waterfallmusic/sdk/constellation/legowelt'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { processorLoad, processorPort } from '@waterfallmusic/sdk/constellation/voices'

const dials: Dial[] = [
  sampleDial('sourceCard', 'Tape', held(0)),
  { key: 'speed', label: 'Card speed', min: 25, max: 200, step: 1, value: 100, unit: '%' },
  { key: 'head', label: 'Head delay', min: 0.25, max: 4, step: 0.25, value: 1, unit: ' steps' },
  { key: 'feedback', label: 'Dub feedback', min: 0, max: 85, step: 1, value: 42, unit: '%' },
  { key: 'wow', label: 'Wow & flutter', min: 0, max: 100, step: 1, value: 17, unit: '%' },
  { key: 'drive', label: 'Record drive', min: 0, max: 100, step: 1, value: 35, unit: '%' },
  { key: 'wear', label: 'Tape wear', min: 0, max: 100, step: 1, value: 57, unit: '%' },
  { key: 'blend', label: 'Head blend', min: 0, max: 100, step: 1, value: 47, unit: '%' },
  { key: 'cue', label: 'Cue point', min: 0, max: 95, step: 1, value: 0, unit: '%', hidden: true },
  { key: 'span', label: 'Loop length', min: 5, max: 100, step: 1, value: 30, unit: '%', hidden: true },
  { key: 'reverse', label: 'Reverse', min: 0, max: 1, step: 1, value: 0, hidden: true },
  { key: 'feed', label: 'Record source', min: 0, max: 2, step: 1, value: 0, hidden: true },
  {
    key: 'rewind',
    label: 'Cue request',
    min: 0,
    max: 65535,
    step: 1,
    value: 0,
    hidden: true,
    actionOnly: true,
  },
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

/** A host can map standard seven-bit CC messages without opening a MIDI
 * port here. Only continuous controls are mapped, never the live input. */
export const tapeControllers = [
  'speed',
  'head',
  'feedback',
  'wow',
  'drive',
  'wear',
  'blend',
  'cue',
  'span',
] as const
export function tapeCC(controller: number, value: number): Patch | undefined {
  if (!Number.isInteger(controller) || !Number.isInteger(value) || value < 0 || value > 127) return
  const key = tapeControllers[controller - 16]
  if (!key) return
  const { min, max, step } = dials.find(d => d.key === key)!
  return { [key]: min + step * Math.round((value * (max - min)) / (127 * step)) }
}

/** Span is a percentage of the tape remaining after the cue point. The last
 * few milliseconds overlap the first so the splice works in either direction. */
export function tapeRegion(sample: { signal: Float32Array; rate: number }, p: Patch) {
  const start = Math.floor((sample.signal.length * p.cue!) / 100)
  const length = Math.max(1, Math.round(((sample.signal.length - start) * p.span!) / 100))
  const splice = Math.min(Math.round(sample.rate * 0.006), Math.floor(length / 4))
  return { start, length, splice, cycle: length - splice }
}

export function tapeDisplay(p: Patch) {
  const sample = preparedSample(p.sourceCard!)
  return { ...tapeRegion(sample, p), signal: sample.signal, rate: sample.rate }
}

export type TapeControls = {
  region: ReturnType<typeof tapeRegion>
  signal?: Float32Array
  patch: Patch
  increment: number
  delay: number
}

type TapeEvent = { frame: number; controls?: TapeControls }

/** The two paths share one motor. Recording writes the nonlinear, filtered
 * input to a separate moving-head delay. Neither path edits the source card. */
export function tavernDeck(rate: number) {
  const smooth = 1 - Math.exp(-1 / (0.006 * rate))
  const fade = 1 / (0.004 * rate)
  const size = Math.ceil(2.1 * rate) + 2
  const turn = 2 * Math.PI
  let write = 0,
    valid = 0
  let current: TapeControls | undefined
  const events: TapeEvent[] = []
  let nextEvent = 0
  function queue(event: TapeEvent) {
    // Pulses arrive in chronological order. A withdrawal takes back only
    // unplayed events so a tape never rewinds on an edit.
    if (nextEvent) {
      events.splice(0, nextEvent)
      nextEvent = 0
    }
    if (event.controls) events.push(event)
    else while (events.length && events.at(-1)!.frame >= event.frame) events.pop()
  }
  let tape: Float32Array = new Float32Array(0)
  let start = Infinity,
    position = 0,
    motor = 0,
    lag = 0,
    wow = 0,
    phase = 0
  let drive = 1,
    feedback = 0,
    wear = 0,
    mix = 0
  let left = 0,
    right = 0,
    oldL = 0,
    oldR = 0,
    join = 0

  function head() {
    const tapeDelay = new Float32Array(size)
    const history = new Float64Array(8)
    let cursor = 0
    function process(x: number, delay: number) {
      const frames = Math.floor(delay)
      const fraction = delay - frames
      const i = (write + size - frames) % size
      const a = valid >= frames ? tapeDelay[i]! : 0
      const b = valid > frames ? tapeDelay[(i || size) - 1]! : 0
      const echo = a + fraction * (b - a)
      // The feedback path never crosses the input drive. The slope of
      // tanh is at most one and the seven FIR weights sum to one.
      const k = cursor
      history[k] = Math.tanh(drive * x + echo * feedback)
      const center = history[(k + 5) & 7]!
      const blurred =
        (history[k]! +
          history[(k + 2) & 7]! +
          6 * (history[(k + 7) & 7]! + history[(k + 3) & 7]!) +
          15 * (history[(k + 6) & 7]! + history[(k + 4) & 7]!) +
          20 * center) /
        64
      tapeDelay[write] = center + wear * (blurred - center)
      cursor = (k + 1) & 7
      return echo
    }
    return {
      process,
      clear() {
        history.fill(0)
      },
    }
  }
  const l = head(),
    r = head()

  function update(next: TapeControls) {
    const p = next.patch,
      before = current?.patch
    if (next.signal) tape = next.signal
    if (!current) {
      motor = next.increment
      lag = next.delay
      wow = p.wow! / 100
      drive = 1 + p.drive! * 0.04
      feedback = p.feedback! / 100
      wear = p.wear! / 100
      mix = p.blend! / 100
    }
    const replace = (!!next.signal && p.feed !== 2) || before?.feed !== p.feed
    const rewind = replace || (p.feed !== 2 && p.rewind !== before?.rewind)
    if (rewind || (p.feed !== 2 && (before?.cue !== p.cue || before?.span !== p.span))) {
      oldL = left
      oldR = right
      join = 0
      position = rewind || !current ? 0 : (position * next.region.cycle) / current.region.cycle
    }
    if (replace) {
      valid = 0
      l.clear()
      r.clear()
      phase = 0
    }
    current = next
  }

  function read(at: number) {
    const i = Math.floor(at)
    const a = tape[i] ?? 0
    return a + (at - i) * ((tape[i + 1] ?? a) - a)
  }
  function loop(at: number, region: TapeControls['region']) {
    const { start, cycle, splice } = region
    const x = at - Math.floor(at / cycle) * cycle
    if (!splice && x > cycle - 1) {
      const last = tape[start + cycle - 1]!
      return last + (x - cycle + 1) * (tape[start]! - last)
    }
    const sample = read(start + x)
    if (x >= splice) return sample
    const tail = read(Math.min(start + cycle + x, start + region.length - 1))
    const t = x / splice
    return tail + (sample - tail) * t * t * (3 - 2 * t)
  }

  function render(
    first: number,
    inL: Float32Array | undefined,
    inR: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    if (!current || !tape.length) return
    for (let i = Math.max(0, start - first); i < outL.length; i++) {
      while (nextEvent < events.length && events[nextEvent]!.frame <= first + i)
        update(events[nextEvent++]!.controls!)
      const { patch: p, increment, delay, region } = current
      motor += (increment - motor) * smooth
      lag += (delay - lag) * smooth
      drive += (1 + p.drive! * 0.04 - drive) * smooth
      feedback += (p.feedback! / 100 - feedback) * smooth
      wear += (p.wear! / 100 - wear) * smooth
      mix += (p.blend! / 100 - mix) * smooth
      wow += (p.wow! / 100 - wow) * smooth
      phase = (phase + 1 / rate) % 10
      const flutter = wow * (0.021 * Math.sin(turn * 0.7 * phase) + 0.004 * Math.sin(turn * 6.3 * phase))
      const step = motor * (1 + flutter)
      // Integrate multiple substeps when the motor crosses more than one
      // source sample per output frame. Keep work bounded on fast tunings.
      let card = 0
      if (p.feed !== 2) {
        const reads = Math.min(8, Math.max(1, Math.ceil(Math.abs(step))))
        for (let j = 0; j < reads; j++) card += loop(position + step * ((j + 0.5) / reads - 0.5), region)
        card /= reads
        position += step
        position -= Math.floor(position / region.cycle) * region.cycle
      }
      const liveL = inL?.[i] ?? 0,
        liveR = inR?.[i] ?? liveL
      const dryL = p.feed === 2 ? liveL : p.feed ? (card + liveL) * 0.7 : card
      const dryR = p.feed === 2 ? liveR : p.feed ? (card + liveR) * 0.7 : card
      const distance = lag + rate * 0.09 * flutter
      const wetL = l.process(dryL, distance)
      const wetR = r.process(dryR, distance + rate * 0.003 * wow)
      write = (write + 1) % size
      valid = Math.min(size, valid + 1)
      join = Math.min(1, join + fade)
      left = (1 - join) * oldL + join * 0.4 * (dryL + (wetL - dryL) * mix)
      right = (1 - join) * oldR + join * 0.4 * (dryR + (wetR - dryR) * mix)
      outL[i] = left
      outR[i] = right
    }
  }
  return {
    update,
    queue,
    render,
    launch(frame: number) {
      start = frame
    },
  }
}

const install = audioModule(
  () => `
const deck = ${tavernDeck.toString()}
registerProcessor('wf-loop-tavern', class extends AudioWorkletProcessor {
  constructor() {
    super()
    this.live = true
    this.deck = deck(sampleRate)
    this.port.onmessage = ({ data }) => {
      if (data === null) this.live = false
      else if (data === 'received') this.port.postMessage(data)
      else if (typeof data === 'number') this.deck.launch(data)
      else if ('frame' in data) this.deck.queue(data)
      else this.deck.update(data)
    }
  }
  process(inputs, outputs) {
    if (!this.live) return false
    this.deck.render(currentFrame, inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1])
    return true
  }
})
`,
)

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  const rate = ctx.sampleRate
  let script: ScriptProcessorNode | undefined
  let live: ReturnType<typeof processorPort> | undefined
  let loading: ReturnType<typeof processorLoad> | undefined
  let deck: ReturnType<typeof tavernDeck> | undefined
  let controls: TapeControls | undefined,
    // The same without the CCs, as the deck was last told.
    panel: TapeControls | undefined,
    first: number | undefined,
    closed = false
  let tempo = 120
  let automated = false
  // Pulse callbacks run ahead of the audio clock. A panel update must
  // inherit only the CCs that have already reached their playback frame.
  const pending: { frame: number; overrides: Patch }[] = []
  let heldCC: Patch | undefined
  function automate(frame: number, patch: Patch, root: number, overrides: Patch) {
    pending.push({ frame, overrides: { ...overrides } })
    queue({ frame, controls: readings({ ...patch, ...overrides }, root) })
  }
  const waiting: TapeEvent[] = []
  function queue(event: TapeEvent) {
    if (live) live.send(event)
    else if (deck) deck.queue(event)
    else waiting.push(event)
  }
  function readings(p: Patch, root: number): TapeControls {
    const sample = preparedSample(p.sourceCard!)
    return {
      patch: { ...p },
      region: tapeRegion(sample, p),
      increment: ((((((p.reverse ? -1 : 1) * p.speed!) / 100) * root) / 110) * sample.rate) / rate,
      delay: Math.min(2 * rate, Math.max(0.01 * rate, (p.head! * rate * 15) / tempo)),
    }
  }
  function launch(frame: number) {
    if (live) live.send(frame)
    else deck?.launch(frame)
  }
  function refresh() {
    if (controls) live!.send({ ...controls, signal: preparedSample(controls.patch.sourceCard!).signal })
    if (first !== undefined) launch(first)
    waiting.splice(0).forEach(queue)
  }
  function buffered() {
    if (closed) return
    deck = tavernDeck(rate)
    if (controls) deck.update({ ...controls, signal: preparedSample(controls.patch.sourceCard!).signal })
    if (first !== undefined) deck.launch(first)
    waiting.splice(0).forEach(queue)
    script = ctx.createScriptProcessor(512, 2, 2)
    let frame = Math.round(ctx.currentTime * rate)
    script.onaudioprocess = ({ inputBuffer: from, outputBuffer: to }) => {
      deck?.render(
        frame,
        from.getChannelData(0),
        from.getChannelData(1),
        to.getChannelData(0),
        to.getChannelData(1),
      )
      frame += to.length
    }
    input.connect(script).connect(output)
  }
  // A script processor sounds up to two of its buffers late, which is 21 ms. An export
  // would play this loop behind the drums, so there only the worklet will do.
  if (!ctx.audioWorklet && !('startRendering' in ctx)) buffered()
  else {
    const installed = install(ctx).then(() => {
      if (closed || ctx.state === 'closed') return
      const node = new AudioWorkletNode(ctx, 'wf-loop-tavern', {
        outputChannelCount: [2],
        channelCount: 2,
        channelCountMode: 'explicit',
      })
      live = processorPort(ctx, node, 'Loop Tavern')
      input.connect(node).connect(output)
      refresh()
    })
    loading = processorLoad(ctx, 'Loop Tavern', installed, buffered)
  }
  return {
    input,
    get ready() {
      return live ? live.ready : loading?.ready
    },
    update(p, root, bpm) {
      if (closed) return
      tempo = bpm
      const frame = Math.round(ctx.currentTime * rate)
      while (pending.length && pending[0]!.frame <= frame) heldCC = pending.shift()!.overrides
      const before = panel
      panel = readings(p, root)
      controls = heldCC ? readings({ ...p, ...heldCC }, root) : panel
      // The deck plays the CCs by itself, at their frames. Told again from here, a CC
      // could come after the next one and take it back.
      if (
        before &&
        before.increment === panel.increment &&
        before.delay === panel.delay &&
        dials.every(d => before.patch[d.key] === p[d.key])
      )
        return
      const swap = before?.patch.sourceCard !== p.sourceCard
      const message = swap ? { ...controls, signal: preparedSample(p.sourceCard!).signal } : controls
      if (live) live.send(message)
      else deck?.update(message)
    },
    pulse(p, { time, root, gesture }) {
      if (closed) return
      if (first === undefined) {
        first = Math.round(time * rate)
        launch(first)
      }
      const overrides: Patch = {}
      let active = false
      for (const [key, value] of Object.entries(gesture?.cc ?? {})) {
        const changes = tapeCC(Number(key), value)
        if (!changes) continue
        Object.assign(overrides, changes)
        active = true
      }
      if (active || automated) automate(Math.round(time * rate), p, root, overrides)
      for (const { cc, value, at } of gesture?.controls ?? []) {
        const changes = tapeCC(cc, value)
        if (!changes) continue
        Object.assign(overrides, changes)
        active = true
        automate(Math.round((time + at) * rate), p, root, overrides)
      }
      automated = active
    },
    cancelPulses(from) {
      if (closed) return
      const frame = Math.round(from * rate)
      while (pending.length && pending.at(-1)!.frame >= frame) pending.pop()
      queue({ frame })
      // Restore the saved dials if the next pulse no longer contains CCs.
      automated = true
    },
    close() {
      closed = true
      input.disconnect()
      loading?.close()
      live?.close()
      if (script) script.onaudioprocess = null
      script?.disconnect()
      controls = panel = deck = undefined
    },
  }
}

export const device: Module = {
  id: 'looptavern',
  trackGesture: true,
  title: 'Loop Tavern',
  kind: 'instrument',
  accent: '#ffbf70',
  help: 'Speed changes pitch and loop time together. Head blend mixes the direct sound with the moving tape head. Falls taps the Falls strip while the deck runs. CC16–24 control speed, head, feedback, wow, drive, wear, blend, cue and length.',
  patterns: true,
  tone: ['sourceCard', 'speed', 'head', 'feedback', 'wow', 'drive', 'wear', 'blend', 'cue', 'span'],
  capture: p => !!p.feed,
  create,
  dials,
  presets: [
    { name: 'Amber hour', patch: initial },
    {
      name: 'Velvet stairs',
      patch: {
        ...initial,
        sourceCard: held(2),
        speed: 50,
        head: 2,
        feedback: 61,
        cue: 2,
        span: 18,
        drive: 51,
        wear: 82,
        blend: 58,
      },
    },
    {
      name: 'Last ferry',
      patch: {
        ...initial,
        sourceCard: held(5),
        speed: 75,
        reverse: 1,
        head: 1.5,
        feedback: 68,
        span: 13,
        wow: 43,
        blend: 65,
      },
    },
    {
      name: 'Counter service',
      patch: {
        ...initial,
        sourceCard: held(6),
        speed: 150,
        span: 9,
        head: 0.75,
        feedback: 28,
        wow: 4,
        wear: 18,
        drive: 22,
        blend: 39,
      },
    },
    {
      name: 'House band opener',
      patch: {
        ...initial,
        sourceCard: breakCard(2),
        span: 100,
        head: 0.75,
        feedback: 18,
        wow: 8,
        wear: 30,
        drive: 40,
        blend: 16,
      },
    },
    {
      name: 'House band closer',
      patch: {
        ...initial,
        sourceCard: breakCard(8),
        speed: 75,
        span: 100,
        head: 3,
        feedback: 55,
        wow: 38,
        wear: 78,
        drive: 66,
        blend: 40,
      },
    },
    {
      name: 'Border radio',
      patch: {
        ...initial,
        sourceCard: loopCard(1),
        span: 100,
        head: 1.5,
        feedback: 38,
        wow: 26,
        wear: 64,
        drive: 30,
        blend: 28,
      },
    },
    {
      name: 'Rental tape',
      patch: {
        ...initial,
        sourceCard: loopCard(8),
        speed: 75,
        span: 100,
        head: 3,
        feedback: 60,
        wow: 45,
        wear: 85,
        drive: 58,
        blend: 45,
      },
    },
    {
      name: 'Regatta morning',
      patch: {
        ...initial,
        sourceCard: loopCard(7),
        span: 100,
        head: 2,
        feedback: 30,
        wow: 6,
        wear: 14,
        drive: 18,
        blend: 24,
      },
    },
  ],
}
