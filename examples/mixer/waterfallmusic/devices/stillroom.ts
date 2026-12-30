import type { AudioFrame, Device, Dial, Face, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const slots = [1, 2, 3, 4, 5, 6, 7, 8]
const divisions = [0.25, 0.5, 1, 2, 4]
const white = [0, 2, 4, 5, 7, 9, 11, 12]
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const maxMs = 400

function field(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  step = 1,
): Dial {
  return { key, label, min, max, value, step, unit, advanced: true }
}

function options(key: string, label: string, choices: string[], value = 0): Dial {
  return { ...field(key, label, 0, choices.length - 1, value), choices }
}

const switches = ['Off', 'On']
// Each stop stores an independent read head, window, motion and return.
function stop(
  slot: number,
  position: number,
  size: number,
  dwell: number,
  transpose: number,
  smear: number,
  level: number,
  feedback: number,
): Dial[] {
  return [
    field('position', 'Position', 0, 100, position, '%', 0.1),
    field('size', 'Window', 8, maxMs, size, 'ms'),
    field('dwell', 'Dwell', 1, 64, dwell, 'steps'),
    field('level', 'Level', 0, 125, level, '%'),
    field('shift', 'Pitch shift', -12, 12, 0, 'st', 0.01),
    field('transpose', 'Transpose', -24, 24, transpose, 'st'),
    field('jitter', 'Pitch jitter', 0, 12, 0.07, 'st', 0.01),
    field('feedback', 'Return', 0, 90, feedback, '%'),
    field('smear', 'Overlap', 1, 8, smear, 'grains'),
    field('glide', 'Read glide', 0, 800, 32, 'ms'),
    field('slew', 'Level glide', 0, 800, 18, 'ms'),
    options('snap', 'Grid snap', switches),
    options('reverse', 'Reverse', switches),
  ].map(d => ({ ...d, key: d.key + slot, label: `${slot} · ${d.label}` }))
}

const dials = [
  field('mix', 'Wet', 0, 100, 68, '%'),
  field('scene', 'Edit scene', 1, 8, 1),
  options('mode', 'Scene play', ['Cycle', 'Hold', 'Manual']),
  field('count', 'Scenes', 1, 8, 4),
  options('division', 'Step', ['1/64', '1/32', '1/16', '1/8', '1/4'], 2),
  field('holdAt', 'Hold at', 0, 24, 0, '× 1/16', 1 / 64),
  options('freeze', 'Freeze', switches),
  field('latch', 'Freeze at', 0, 24, 4, '× 1/16', 1 / 64),
  field('history', 'Memory', 0.1, 60, 8, 's', 0.1),
  field('attack', 'Attack', 1, 50, 36, '%'),
  field('decay', 'Decay', 1, 50, 48, '%'),
  field('scatter', 'Scatter', 0, 100, 18, '%'),
  field('pan', 'Pan jitter', 0, 100, 24, '%'),
  field('move', 'Read ramp', -100, 100, 0, '%'),
  field('period', 'Ramp cycle', 1, 64, 8, '× 1/16'),
  field('seed', 'Seed', 1, 9999, 7591),
  options('filter', 'Cut filters', switches, 1),
  field('highpass', 'Low cut', 20, 12000, 62, 'Hz'),
  field('lowpass', 'High cut', 80, 20000, 11500, 'Hz'),
  field('resonance', 'Resonance', 0, 100, 21, '%'),
  field('echo', 'Echo mix', 0, 100, 16, '%'),
  field('lowSteps', 'Bass time', 1, 16, 3, '× 1/16'),
  field('highSteps', 'Treble time', 1, 16, 2, '× 1/16'),
  field('lowReturn', 'Bass return', 0, 92, 25, '%'),
  field('highReturn', 'High return', 0, 92, 38, '%'),
  field('splitHz', 'Crossover', 80, 12000, 1170, 'Hz'),
  field('splitRes', 'Split peak', 0, 100, 14, '%'),
  field('sweep', 'Split depth', 0, 4, 0.75, 'oct', 0.01),
  field('cycle', 'Split cycle', 1, 64, 16, '× 1/16'),
  field('pulse', 'Peak depth', 0, 100, 0, '%'),
  field('pulseCycle', 'Peak cycle', 1, 64, 12, '× 1/16'),
  options('keyFreeze', 'Key freeze', switches),
  options('keyScene', 'Key scenes', switches),
  field('split', 'First key', 0, 115, 48, 'MIDI'),
  options('keyPitch', 'Key pitch', switches),
  options('keyGate', 'Key trigger', switches),
  ...stop(1, 93, 68, 4, 0, 4, 92, 16),
  ...stop(2, 28, 138, 2, 12, 5, 74, 8),
  ...stop(3, 62, 44, 2, 7, 3, 80, 12),
  ...stop(4, 15, 210, 8, -12, 6, 96, 19),
  ...stop(5, 74, 102, 2, -5, 4, 88, 32),
  ...stop(6, 41, 24, 3, 19, 2, 63, 14),
  ...stop(7, 5, 322, 4, 0, 8, 84, 47),
  ...stop(8, 86, 86, 1, 5, 3, 79, 8),
]
const fields = new Map(dials.map(d => [d.key, d]))
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

function sequence(p: Patch) {
  const times = slots.slice(0, p.count!).map(s => p['dwell' + s]! * divisions[p.division!]!)
  const total = times.reduce((a, b) => a + b, 0)
  function at(tick: number) {
    if (p.mode === 2) return p.scene!
    let t = (p.mode === 1 ? Math.min(tick, p.holdAt!) : tick) % total
    for (let k = 0; k < times.length; k++) {
      t -= times[k]!
      if (t < 0) return k + 1
    }
    return 1
  }
  return { at, times, total }
}

// For coincident keys, release first, then use the last attack. Releasing
// a top note uncovers a still-held lower voice. Scene keys latch separately.
function remotes(p: Patch, score: Score) {
  const edges: { time: number; id: number; note: number; down: boolean }[] = []
  if (p.keyFreeze || p.keyScene || p.keyPitch || p.keyGate) {
    score.notes.forEach(({ at, note, length }, id) => {
      edges.push({ time: at, id, note, down: true }, { time: at + length, id, note, down: false })
    })
    if (p.keyFreeze) {
      for (const c of score.controls) {
        if (c.cc === 64) edges.push({ time: c.at, id: -1, note: 0, down: c.value >= 64 })
      }
    }
    edges.sort((a, b) => a.time - b.time || Number(a.down) - Number(b.down))
  }
  const held = new Map<number, number>()
  let index = 0,
    pedal = false
  const state = { scene: 0, pitch: 0, on: !p.keyGate, frozen: false }
  function advance(tick: number) {
    if (index >= edges.length || edges[index]!.time > tick) return false
    const priorPitch = state.pitch,
      priorScene = state.scene,
      wasOn = state.on
    let trigger = false
    while (index < edges.length && edges[index]!.time <= tick) {
      const { id, note, down } = edges[index++]!
      if (id < 0) pedal = down
      else if (!down) held.delete(id)
      else {
        held.set(id, note)
        if (p.keyGate) trigger = true
        const button = white.indexOf(note - p.split!)
        if (button >= 0 && p.keyScene) state.scene = button + 1
      }
    }
    state.pitch = 0
    if (p.keyPitch) for (const note of held.values()) state.pitch = note - p.split! - 12
    state.on = !p.keyGate || held.size > 0
    state.frozen = !!p.keyFreeze && (held.size > 0 || pedal)
    return trigger || state.pitch !== priorPitch || state.scene !== priorScene || state.on !== wasOn
  }
  return { advance, state }
}

// Topology-preserving state variable section. The two channels share
// coefficients while each integrator keeps its own history.
function section(rate: number, frequency: number, peak: number, high = false) {
  const a = [0, 0],
    b = [0, 0]
  let g = 0,
    k = 0,
    norm = 0
  function tune(hz: number, resonance: number) {
    g = Math.tan(Math.PI * clamp(hz / rate, 0.0001, 0.44))
    k = 1.55 - 1.3 * clamp(resonance / 100, 0, 1)
    norm = 1 / (1 + g * (g + k))
  }
  tune(frequency, peak)
  function run(x: number, side: number) {
    const band = norm * (a[side]! + g * (x - b[side]!))
    const low = b[side]! + g * band
    a[side] = 2 * band - a[side]!
    b[side] = 2 * low - b[side]!
    return high ? x - k * band - low : low
  }
  return { tune, run }
}

function delay(frames: number, step: number, max: number, feedback: number) {
  const size = Math.min(max, Math.max(1, Math.round(frames * step)))
  const pair = [new Float32Array(size), new Float32Array(size)]
  return (x: number, i: number, side: number) => {
    const tape = pair[side]!,
      head = i % size,
      sample = tape[head]!
    tape[head] = Math.tanh(x + sample * feedback * 0.01)
    return sample
  }
}

function render(p: Patch, frame: AudioFrame) {
  const { rate, tempo, left, right } = frame
  const length = left.length
  if (!length || !p.mix) return
  const frames = (rate * 15) / tempo
  const clock = sequence(p)
  const keys = remotes(p, frame)
  const cut = p.freeze ? Math.round(p.latch! * frames) : Infinity
  const memory = Math.max(1, Math.min(length, Math.round(rate * p.history!)))
  const tapeL = new Float32Array(memory),
    tapeR = new Float32Array(memory)
  const span = Math.ceil((rate * maxMs) / 1000) + 1
  const cloudL = new Float32Array(span),
    cloudR = new Float32Array(span)
  const hp = section(rate, p.highpass!, p.resonance!, true)
  const lp = section(rate, p.lowpass!, p.resonance!)
  const split = section(rate, p.splitHz!, p.splitRes!)
  const bass = delay(frames, p.lowSteps!, p.echo ? length : 1, p.lowReturn!)
  const treble = delay(frames, p.highSteps!, p.echo ? length : 1, p.highReturn!)
  const scenes = slots.map(s => {
    const read = (key: string) => p[key + s]!
    const slew = (ms: number) => (ms ? -Math.expm1(-1000 / (rate * ms)) : 1)
    return {
      pos: read('position') * 0.01,
      gain: read('level') * 0.01,
      duration: Math.round((read('size') * rate) / 1000),
      reverse: read('reverse'),
      pitch: read('shift') + read('transpose'),
      jitter: read('jitter'),
      snap: read('snap'),
      density: read('smear'),
      feedback: read('feedback') * 0.01,
      glide: slew(read('glide')),
      slew: slew(read('slew')),
    }
  })
  const attack = p.attack! / 100,
    decay = p.decay! / 100
  const mix = p.mix! / 100,
    echo = p.echo! / 100
  let seed = p.seed!
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }

  let written = 0,
    next = 0,
    active = 0,
    pos = 0,
    level = 0
  let scene = scenes[0]!
  // Scatter entire windowed grains into a short stereo overlap buffer
  // at launch. They read only the history already written at this instant.
  function launch(i: number, tick: number) {
    const available = Math.min(memory, written)
    const duration = Math.max(2, Math.min(scene.duration, Math.max(rate * 0.004, available) | 0))
    const ramp = ((((tick / p.period!) % 1) - 0.5) * p.move!) / 100
    const center = (pos + ramp) * (available - 1)
    const grid = frames * divisions[p.division!]!
    const anchor = scene.snap ? Math.round(center / grid) * grid : center
    const scatter = random() * p.scatter! * 0.01 * duration
    const pitch = scene.pitch + keys.state.pitch + scene.jitter * random()
    const speed = (scene.reverse ? -1 : 1) * 2 ** (clamp(pitch, -48, 48) / 12)
    // Reflect at the ends of the snapshot so either edge can be the
    // center of an audible grain without leaking across to the other end.
    const last = available - 1
    const target = clamp(anchor + scatter, 0, last)
    let cursor = target - Math.floor(duration / 2) * speed
    const balance = random() * p.pan! * 0.01
    const gain = 0.8 / (scene.density * (1 - (attack + decay) * 0.5))
    const l = gain * Math.sqrt(1 - balance),
      r = gain * Math.sqrt(1 + balance)
    const base = written - available
    for (let j = 0; j < duration && i + j < length; j++, cursor += speed) {
      const phaseRead = last ? Math.abs(cursor) % (2 * last) : 0
      const x = phaseRead > last ? 2 * last - phaseRead : phaseRead
      const floor = Math.floor(x),
        f = x - floor
      const u = (base + floor) % memory
      const v = floor < last ? (u + 1) % memory : u
      const phase = j / (duration - 1)
      const edge = Math.min(1, phase / attack, (1 - phase) / decay)
      const env = edge * edge * (3 - 2 * edge)
      const k = (i + j) % span
      cloudL[k] = cloudL[k]! + (tapeL[u]! * (1 - f) + tapeL[v]! * f) * env * l
      cloudR[k] = cloudR[k]! + (tapeR[u]! * (1 - f) + tapeR[v]! * f) * env * r
    }
    next = i + Math.max(1, Math.round(duration / scene.density))
  }

  for (let i = 0; i < length; i++) {
    const tick = (i + 0.5) / frames
    const changed = keys.advance(tick)
    if (changed || i === 0 || Math.floor(tick * 4) !== Math.floor(((i - 0.5) / frames) * 4)) {
      const slot = keys.state.scene || clock.at(tick)
      if (slot !== active || changed) {
        scene = scenes[slot - 1]!
        if (!active) {
          level = scene.gain
          pos = scene.pos
        }
        active = slot
        next = i
      }
    }
    pos += (scene.pos - pos) * scene.glide
    level += ((keys.state.on ? scene.gain : 0) - level) * scene.slew
    if (keys.state.on && written && i >= next && (written >= 0.004 * rate || i >= cut || keys.state.frozen))
      launch(i, tick)

    const k = i % span
    let l = cloudL[k]! * level,
      r = cloudR[k]! * level
    cloudL[k] = cloudR[k] = 0
    if (p.filter) {
      l = lp.run(hp.run(l, 0), 0)
      r = lp.run(hp.run(r, 1), 1)
    }
    if (i < cut && !keys.state.frozen) {
      const w = written++ % memory
      tapeL[w] = Math.tanh(left[i]! + l * scene.feedback)
      tapeR[w] = Math.tanh(right[i]! + r * scene.feedback)
    }
    if (echo) {
      if (!(i % 16)) {
        const hz = p.splitHz! * 2 ** (p.sweep! * Math.sin((2 * Math.PI * tick) / p.cycle!))
        const peak = p.splitRes! + p.pulse! * Math.sin((2 * Math.PI * tick) / p.pulseCycle!)
        split.tune(hz, peak)
      }
      const a = split.run(l, 0),
        b = split.run(r, 1)
      l += echo * (bass(a, i, 0) + treble(l - a, i, 0) - l)
      r += echo * (bass(b, i, 1) + treble(r - b, i, 1) - r)
    }
    left[i] = left[i]! * (1 - mix) + Math.tanh(l) * mix
    right[i] = right[i]! * (1 - mix) + Math.tanh(r) * mix
  }
}

function face({ patch, html, svg, tick, now, change, ...score }: Face) {
  const p = { ...defaults, ...patch }
  const clock = sequence(p)
  const keys = remotes(p, score)
  keys.advance(tick)
  const selected = p.scene!,
    current = keys.state.scene || clock.at(tick)
  const x = p['position' + selected]!,
    ms = p['size' + selected]!
  const y = (ms - 8) / (maxMs - 8)
  const freeze = !!p.freeze
  const held = keys.state.frozen || (freeze && tick >= p.latch!)
  const stopped = (now?.() ?? tick) < 0
  const latchTime = (fallback: number) => {
    const t = now?.() ?? tick
    return t < 0 ? fallback : clamp(Math.round(t * 64) / 64, 0, 24)
  }
  const display = (v: number) => Number(v.toFixed(3))
  const slotName = (s: number) => `Scene ${s} · ${p['dwell' + s]} steps`
  const padName = `Scene ${selected} position ${x}% and window ${ms} ms. Use the arrow keys.`
  function point(event: PointerEvent) {
    const pad = event.currentTarget as HTMLElement
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      pad.setPointerCapture(event.pointerId)
    } else if (!pad.hasPointerCapture(event.pointerId)) return
    const bounds = pad.getBoundingClientRect()
    const u = clamp((event.clientX - bounds.left) / bounds.width, 0, 1)
    const v = clamp((bounds.bottom - event.clientY) / bounds.height, 0, 1)
    change({
      ['position' + selected]: Math.round(u * 1000) / 10,
      ['size' + selected]: Math.round(8 + v * (maxMs - 8)),
    })
  }
  function arrows(event: KeyboardEvent) {
    const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
    if (dx || dy) {
      event.preventDefault()
      const distance = event.shiftKey ? 10 : 1
      change({
        ['position' + selected]: clamp(x + dx * distance, 0, 100),
        ['size' + selected]: clamp(ms + dy * distance, 8, maxMs),
      })
    }
  }
  function pick(event: Event, key: string) {
    change({ [key]: Number((event.currentTarget as HTMLInputElement).value) })
  }
  function control(key: string) {
    const d = fields.get(key)!,
      value = p[key]!
    const name = 'Still Room ' + d.label,
      short = d.label.replace(/^\d · /, '')
    if (d.choices === switches) {
      return html`<button type="button" class="sr-switch" aria-label=${name} aria-pressed=${!!value}
        @click=${() => change({ [key]: value ? 0 : 1 })}><i></i>${short}</button>`
    }
    if (d.choices || key === 'count') {
      return html`<label class="sr-menu">${short}
        <select aria-label=${name} @change=${(e: Event) => pick(e, key)}>
          ${(d.choices ?? slots.map(String)).map((s, i) => html`<option value=${i + d.min} .selected=${i + d.min === value}>${s}</option>`)}
        </select></label>`
    }
    const ratio = (100 * (value - d.min)) / (d.max - d.min)
    return html`<label class="sr-strip" title=${name}>
      <span>${short}</span><output>${display(value)} ${d.unit}</output>
      <input aria-label=${name} type="range" min=${d.min} max=${d.max} step=${d.step}
        .value=${String(value)} style=${`--sr-fill:${ratio}%`}
        @input=${(e: Event) => pick(e, key)}>
    </label>`
  }
  const pages: [string, string[]][] = [
    [
      'Scene',
      ['shift', 'transpose', 'jitter', 'feedback', 'smear', 'glide', 'slew', 'snap', 'reverse'].map(
        k => k + selected,
      ),
    ],
    ['Cloud', ['attack', 'decay', 'scatter', 'pan', 'move', 'period', 'seed']],
    ['Memory', ['count', 'division', 'history', 'latch', 'holdAt']],
    [
      'Filters',
      [
        'filter',
        'highpass',
        'lowpass',
        'resonance',
        'splitHz',
        'splitRes',
        'sweep',
        'cycle',
        'pulse',
        'pulseCycle',
      ],
    ],
    ['Echo', ['echo', 'lowSteps', 'highSteps', 'lowReturn', 'highReturn']],
    ['MIDI', ['keyFreeze', 'keyScene', 'split', 'keyPitch', 'keyGate']],
  ]
  // Keep the editor page local to this instrument face, outside saved sound settings.
  function page(event: Event, index: number) {
    const editor = (event.currentTarget as HTMLElement).closest('.sr-editor')!
    editor.querySelectorAll('.sr-tabs button').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(index === i))
    })
    editor.querySelectorAll<HTMLElement>('.sr-bank').forEach((b, i) => {
      b.hidden = index !== i
    })
  }
  const etched = slots.map(s => {
    const px = p['position' + s]! * 6,
      py = 150 - ((p['size' + s]! - 8) * 150) / (maxMs - 8)
    const bright = s === selected || s === current
    const tint = s === current ? '#a3fff1' : '#99d1ec'
    return svg`<g opacity=${bright ? 1 : s <= p.count! ? 0.65 : 0.24}>
      <path d=${`M${px} 150V${py}`} stroke=${tint} stroke-dasharray="3 3" />
      <path d=${`M${px - 5} ${py}l5 -5 5 5 -5 5Z`} fill=${tint} stroke="#193240"/>
    </g>`
  })
  const shards = Array.from({ length: 64 }, (_, i) => {
    const pos = x * 6,
      height = 150 * (1 - y)
    const spread = 16 + ms * 0.33 + p.scatter! * 0.56
    const t = (i * 0.61803399 + p.seed! * 0.007) % 1
    const offset = (t * 2 - 1) * spread
    const pt = height + Math.sin(i * 43.21 + p.seed!) * (4 + 1.8 * p['smear' + selected]!)
    const amplitude = (3 + p['level' + selected]! * 0.31) * (1 - Math.abs(t - 0.5) * 1.6)
    const slope = p['reverse' + selected] ? -1 : 1
    const trace = `M${pos + offset} ${pt + amplitude} q${4 * slope} ${-amplitude} ${12 * slope} ${-amplitude * 1.8}`
    return svg`<path d=${trace} stroke=${['#beacff', '#53e2ff', '#7afdc6', '#fff6ad'][i % 4]}
      stroke-width=${i % 3 ? 1.5 : 3.5} opacity=${0.25 + 0.7 * t} stroke-linecap="round"/>`
  })
  const headX = x * 6,
    headY = 150 * (1 - y)
  const playTick = p.mode === 1 ? Math.min(p.holdAt!, tick) : tick
  const spanSteps = clock.total / divisions[p.division!]!
  const readout =
    freeze && p.latch === 0
      ? 'EMPTY'
      : held
        ? 'FROZEN'
        : freeze && p.latch! >= score.length
          ? 'AFTER PASS'
          : freeze
            ? 'ARMED'
            : stopped
              ? 'STANDBY'
              : 'WRITING'
  const rampX = clamp(p['position' + current]! + (((tick / p.period!) % 1) - 0.5) * p.move!, 0, 100) * 6
  const rampY = 150 - ((p['size' + current]! - 8) * 150) / (maxMs - 8)
  return html`<style>
    .sr-metal {
      position:relative; padding:clamp(8px,1.65cqi,17px); min-width:0;
      border:1px solid #292f34; border-radius:9px; color:#28333a;
      background:repeating-linear-gradient(0deg,#ffffff11 0 1px,#312c2612 1px 2px,transparent 2px 5px),
        linear-gradient(105deg,#afa894,#eae2ce 22%,#c2bda9 55%,#ebe4d7 86%,#b7b09c);
      box-shadow:inset 0 2px 1px #fff9ed,inset 0 -3px 2px #625e56,0 3px 5px #0007;
      font:700 12px/1.25 Arial,sans-serif;
    }
    .sr-metal * {box-sizing:border-box;min-width:0}
    .sr-metal button {font:700 12px/1.1 Arial,sans-serif; padding:6px;min-height:34px;
      color:#f4f1e8;border:1px solid #2a3036;border-radius:4px;
      background:linear-gradient(#576269,#303d45 53%,#344148);
      box-shadow:inset 0 1px #ffffff54,inset 0 -2px #101a24,0 1px 1px #fff9}
    .sr-metal button[aria-pressed=true] {color:#182b35;border-color:#473d2f;
      background:linear-gradient(#fff8cb,#ffcd75 56%,#e8a556);box-shadow:inset 0 2px 3px #85532d77,0 1px 1px #fff9}
    .sr-metal button:hover {border-color:#02728c;filter:brightness(1.13)}
    .sr-metal :focus-visible {outline:3px solid #006185; outline-offset:2px}
    .sr-top,.sr-row,.sr-lcdline,.sr-loop,.sr-tabs {display:flex;gap:5px;align-items:center}
    .sr-top {flex-wrap:wrap;margin-bottom:9px}
    .sr-brand {display:flex;align-items:center;gap:9px;margin-right:auto;letter-spacing:.14em;
      text-shadow:0 1px #fff9; font-size:11px}
    .sr-brand b {font:italic 900 22px/1 Arial,sans-serif;letter-spacing:-.08em;color:#374852}
    .sr-brand::before,.sr-brand::after {content:"";display:block;flex:0 0 10px;height:10px;border-radius:50%;
      box-shadow:0 1px #fff,0 -1px #3c3933;
      background:linear-gradient(132deg,transparent 42%,#313634 43% 52%,transparent 53%),radial-gradient(ellipse at 30% 20%,#ecdfca,#736d5e)}
    .sr-top .sr-row {flex-wrap:wrap}
    .sr-row button,.sr-tabs button {flex:1 0 auto}
    .sr-metal i {width:8px;height:8px;display:inline-block;border-radius:50%;margin-right:5px;
      border:1px solid #1d3035;background:#253235;box-shadow:0 1px #ffffff55,inset 0 2px 2px #0006}
    .sr-metal [aria-pressed=true] i,.sr-metal [data-playing] i {
      background:#acfffa;box-shadow:0 0 6px 1px #43e5e4,inset 0 -1px #1baaba}
    .sr-main {display:grid;gap:9px;grid-template-columns:minmax(0,1.55fr) minmax(270px,1fr)}
    .sr-lcd {display:grid;grid-template-rows:auto 1fr auto;border-radius:6px;overflow:hidden;
      background:#0a212c;color:#cbfbff;border:3px solid #28363d;
      box-shadow:0 -1px 2px #151b1b,0 1px 1px 1px #fff7; font:700 12px/1.25 monospace}
    .sr-lcdline {padding:6px 8px;justify-content:space-between;flex-wrap:wrap}
    .sr-lcdline b {color:#ffdc8c}
    .sr-map {position:relative;min-height:126px;touch-action:none;cursor:crosshair;isolation:isolate;overflow:hidden;
      background:linear-gradient(180deg,#041f32,#096582 67%,#14364d)}
    .sr-map::before {content:"";position:absolute;inset:0;z-index:-1;
      background:linear-gradient(110deg,#092536a1,#04263b38 50%,#0f324a92),var(--cascade) center 46%/cover;
      filter:grayscale(1) contrast(1.35);mix-blend-mode:luminosity;opacity:.63}
    .sr-map::after {content:"";position:absolute;inset:0;pointer-events:none;
      background:repeating-linear-gradient(0deg,#06192426 0 1px,transparent 1px 3px);
      box-shadow:inset 0 0 22px 1px #06172795}
    .sr-map:focus-visible {outline:2px solid #ffcf73;outline-offset:-3px}
    .sr-map svg {position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .sr-grid,.sr-bank,.sr-pads {display:grid;gap:6px}
    .sr-grid {grid-template-columns:repeat(2,minmax(0,1fr));align-content:center}
    .sr-grid .sr-strip:last-child {grid-column:1/-1}
    .sr-strip {display:grid;align-content:center;grid-template-columns:1fr auto;align-items:center;
      gap:3px; padding:5px 7px 1px;border:1px solid #524f443d;
      background:linear-gradient(#fdf7e651,#fffbe333);box-shadow:inset 0 1px #ffffff85;border-radius:4px}
    .sr-strip span,.sr-menu {text-shadow:0 1px #fff8}
    .sr-strip output {font:700 11px/1.3 monospace; color:#0b4250;text-align:right}
    .sr-strip input {grid-column:1/-1;width:100%;height:26px;border:0;margin:0;cursor:pointer;
      appearance:none; background:repeating-linear-gradient(to right,#40443d69 0 1px,transparent 1px 10%) 0 50%/100% 11px no-repeat}
    .sr-strip input::-webkit-slider-runnable-track {height:6px;border:1px solid #303635;border-radius:3px;
      background:linear-gradient(90deg,#3dbfc0,#67fff8 var(--sr-fill),#1a333a var(--sr-fill));box-shadow:0 1px #fff9,inset 0 1px 2px #0005}
    .sr-strip input::-webkit-slider-thumb {appearance:none;width:16px;height:21px;margin-top:-8px;border:1px solid #454440;
      background:linear-gradient(90deg,#706e66,#f3ede0 16%,#b4afa3 42%,#37424a 43% 56%,#e7e1d2 57%,#928d84);
      box-shadow:0 2px 3px #0007,inset 0 2px #fffc,inset 0 -2px #6d695f;border-radius:3px}
    .sr-strip input::-moz-range-track {height:5px;background:#15313a}
    .sr-strip input::-moz-range-thumb {height:20px;width:15px;background:#eae2ce;border:1px solid #32322f}
    .sr-loop {margin:9px 0 5px;justify-content:space-between;flex-wrap:wrap}
    .sr-loop strong {font:bold 11px/1.3 monospace;letter-spacing:.03em}
    .sr-tape {position:relative;display:flex;gap:2px;flex:1 1 115px;background:#1f3139;padding:2px;
      border-radius:3px;box-shadow:0 1px #fff9}
    .sr-tape span {display:block;height:8px;background:#718995}
    .sr-tape span[data-sounding] {background:#61fcec;box-shadow:0 0 5px #6df7ff99}
    .sr-tape b {position:absolute;top:0;bottom:0;width:2px;background:#fff9dc;box-shadow:0 0 3px #000}
    .sr-pads {grid-template-columns:repeat(8,minmax(0,1fr));margin-bottom:10px}
    .sr-metal .sr-pads button {display:flex;align-items:center;justify-content:space-evenly;gap:2px;min-height:43px;
      padding:5px 3px;flex-wrap:wrap;font-size:15px}
    .sr-metal .sr-pads button[data-out]:not([aria-pressed=true]) {background:#626562}
    .sr-pads span {font:700 11px/1.2 monospace}
    .sr-tabs {display:grid;grid-template-columns:repeat(6,minmax(0,1fr));margin-bottom:6px}
    .sr-bank:not([hidden]) {grid-template-columns:repeat(auto-fit,minmax(min(144px,100%),1fr));align-items:stretch}
    .sr-bank[hidden] {display:none}
    .sr-menu {display:flex;align-items:center;justify-content:space-between;gap:5px;padding:5px}
    .sr-menu select {flex:1;background:#253943;color:#c7ffff;min-height:32px}
    .sr-hint {grid-column:1/-1;font:600 12px/1.4 system-ui;padding:3px 2px}
    .sr-metal .sr-switch {min-height:43px}
    @container (width < 690px) {
      .sr-main {grid-template-columns:1fr}
      .sr-grid {grid-template-columns:repeat(3,minmax(0,1fr))}
      .sr-grid .sr-strip:last-child {grid-column:2/-1}
      .sr-pads {grid-template-columns:repeat(4,minmax(0,1fr))}
      .sr-bank:not([hidden]) {grid-template-columns:repeat(3,minmax(0,1fr))}
    }
    @container (width < 490px) {
      .sr-grid,.sr-bank:not([hidden]) {grid-template-columns:repeat(2,minmax(0,1fr))}
      .sr-grid .sr-strip:last-child {grid-column:1/-1}
      .sr-tabs {grid-template-columns:repeat(3,minmax(0,1fr))}
      .sr-top .sr-row {width:100%}
      .sr-strip {grid-template-columns:auto;gap:1px;padding:5px 6px 1px}
      .sr-strip output {text-align:left}
      .sr-brand {margin:2px auto 4px}
      .sr-menu {flex-wrap:wrap}
      .sr-lcdline {font-size:11px}
    }
    @container (width < 320px) {
      .sr-top .sr-row {display:grid;grid-template-columns:repeat(2,1fr)}
      .sr-metal .sr-tabs button {font-size:11px;padding:5px 2px}
    }
  </style>
  <section class="sr-metal" aria-label="Still Room granular editor">
    <div class="sr-top">
      <div class="sr-brand"><b>SR8</b> STEREO MEMORY</div>
      <div class="sr-row">
        <button type="button" aria-pressed=${freeze} @click=${() => change(freeze ? { freeze: 0 } : { freeze: 1, latch: latchTime(p.latch!) })}><i></i>Freeze</button>
        ${['Cycle', 'Hold', 'Manual'].map(
          (label, mode) => html`<button type="button" aria-pressed=${p.mode === mode}
          @click=${() => change(mode === 1 ? { mode, holdAt: latchTime(p.holdAt!) } : { mode })}>${label}</button>`,
        )}
      </div>
    </div>
    <div class="sr-main">
      <div class="sr-lcd">
        <div class="sr-lcdline"><b>${readout}</b><span>${freeze ? `AT ${display(p.latch!)} × 1/16` : `${p.history} s MAX`}</span><span>${score.tempo} BPM</span></div>
        <div class="sr-map" role="group" aria-label=${padName} tabindex="0"
          @pointerdown=${point} @pointermove=${point} @keydown=${arrows}>
          <svg viewBox="0 0 600 150" preserveAspectRatio="none" fill="none" aria-hidden="true">
            ${Array.from({ length: 15 }, (_, i) => svg`<path stroke="#c6faff" opacity=${i % 4 === 3 ? 0.45 : 0.18} d=${`M${(i + 1) * 37.5} 0v150`}/>`)}
            ${[30, 60, 90, 120].map(v => svg`<path stroke="#bbfaff" opacity=".23" d=${`M0 ${v}h600`}/>`)}
            ${etched}
            <g>${shards}</g>
            <path d=${`M${rampX} 0v150`} stroke="#99fff2" stroke-dasharray="5 3" stroke-width="1.5"/>
            <circle cx=${rampX} cy=${rampY} r="5" fill="#90ffee" stroke="#123e48" stroke-width="2"/>
            <path stroke="#ffe5a5" stroke-width="1.5" d=${`M${headX} 0v150M0 ${headY}h600`}/>
            <circle cx=${headX} cy=${headY} r="10" stroke="#0a202e" stroke-width="5"/>
            <circle cx=${headX} cy=${headY} r="10" stroke="#ffdc93" stroke-width="3"/>
          </svg>
        </div>
        <div class="sr-lcdline"><b>EDIT ${selected}</b><span>${display(x)}% / ${ms} ms</span><span>PLAY ${current}</span></div>
      </div>
      <div class="sr-grid">${['position', 'size', 'dwell', 'level'].map(key => control(key + selected))}${control('mix')}</div>
    </div>
    <div class="sr-loop">
      <strong>${p.count} SCENES</strong>
      <div class="sr-tape" aria-hidden="true">
        ${clock.times.map((duration, i) => html`<span style=${`flex:${duration}`} ?data-sounding=${current === i + 1}></span>`)}
        ${!keys.state.scene && p.mode !== 2 ? html`<b style=${`left:${100 * ((playTick % clock.total) / clock.total)}%`}></b>` : null}
      </div>
      <strong>${spanSteps} × ${fields.get('division')!.choices![p.division!]}</strong>
    </div>
    <div class="sr-pads">
      ${slots.map(
        s => html`<button type="button" aria-label=${slotName(s)} title=${slotName(s)}
        aria-pressed=${s === selected} ?data-playing=${s === current} ?data-out=${s > p.count!}
        @click=${() => change({ scene: s })}><b><i></i>${s}</b><span>×${p['dwell' + s]}</span></button>`,
      )}
    </div>
    <div class="sr-editor">
      <div class="sr-tabs">${pages.map(
        ([label], i) => html`<button type="button" aria-pressed=${i === 0}
        @click=${(e: Event) => page(e, i)}>${label}</button>`,
      )}</div>
      ${pages.map(
        ([, list], i) => html`<div class="sr-bank" ?hidden=${i !== 0}>
        ${list.map(control)}
        ${i === 2 ? html`<div class="sr-hint">Memory fills from the start of each pass. Freeze stops capture and filter return. Hold stops scene changes.</div>` : null}
        ${i === 3 ? html`<div class="sr-hint">Low and high cuts shape the cloud. Crossover and peak motion shape the two echo bands.</div>` : null}
        ${i === 5 ? html`<div class="sr-hint">Scene keys ${white.map(n => n + p.split!).join(' · ')}. Pitch center ${p.split! + 12}. Key freeze also follows the sustain pedal.</div>` : null}
      </div>`,
      )}
    </div>
  </section>`
}

export const device: Device = {
  id: 'stillroom',
  title: 'Still Room',
  kind: 'effect',
  help: 'Feed stereo audio into the memory. Drag across the waterfall for position and up for longer grains. Manual plays the selected scene. Freeze remembers a point in the pass, so it needs the original input on replay.',
  accent: '#96e7e9',
  surface: '#243641',
  dials,
  presets: [
    { name: 'Pale Current', patch: {} },
    {
      name: 'Prism Lock',
      patch: {
        freeze: 1,
        latch: 2,
        count: 8,
        division: 1,
        mix: 86,
        echo: 33,
        lowSteps: 5,
        highSteps: 3,
        reverse2: 1,
        reverse4: 1,
        reverse7: 1,
        shift3: -0.14,
        jitter6: 0.82,
        smear5: 6,
        highpass: 195,
        lowpass: 8700,
        splitHz: 780,
        sweep: 1.5,
        pulse: 30,
        pan: 60,
      },
    },
    {
      name: 'Blue Hour',
      patch: {
        count: 2,
        dwell1: 6,
        dwell2: 10,
        position1: 78,
        position2: 31,
        size1: 247,
        size2: 380,
        smear1: 7,
        smear2: 8,
        glide1: 480,
        glide2: 750,
        slew1: 410,
        slew2: 350,
        jitter1: 0.17,
        jitter2: 0.27,
        shift1: -0.08,
        transpose2: -5,
        feedback1: 45,
        feedback2: 52,
        reverse2: 1,
        move: 43,
        period: 16,
        echo: 43,
        lowSteps: 6,
        highSteps: 4,
        lowpass: 3800,
        resonance: 48,
        lowReturn: 58,
        mix: 79,
      },
    },
    {
      name: 'Ice Letters',
      patch: {
        count: 6,
        position1: 84,
        position2: 39,
        size1: 18,
        size2: 64,
        size3: 28,
        size4: 37,
        size5: 13,
        size6: 54,
        dwell1: 1,
        dwell2: 2,
        dwell3: 1,
        dwell4: 1,
        dwell5: 2,
        dwell6: 1,
        smear1: 1,
        smear2: 2,
        smear3: 1,
        smear4: 2,
        smear5: 1,
        smear6: 2,
        reverse3: 1,
        reverse5: 1,
        snap1: 1,
        snap2: 1,
        transpose1: 12,
        transpose2: 0,
        transpose4: 19,
        transpose6: 7,
        attack: 4,
        decay: 36,
        pan: 80,
        echo: 24,
        lowSteps: 1,
        highSteps: 4,
        history: 0.5,
        mix: 82,
      },
    },
    {
      name: 'Submerged',
      patch: {
        count: 1,
        size1: 190,
        transpose1: -12,
        shift1: -0.1,
        position1: 46,
        smear1: 6,
        move: -63,
        period: 12,
        feedback1: 57,
        lowpass: 1950,
        highpass: 44,
        resonance: 54,
        sweep: 2.5,
        cycle: 8,
        pulse: 43,
        pulseCycle: 6,
        splitHz: 415,
        echo: 64,
        lowReturn: 71,
        highReturn: 47,
        lowSteps: 3,
        highSteps: 5,
        mix: 74,
      },
    },
  ],
  render(p, frame) {
    render({ ...defaults, ...p }, frame)
  },
  face,
}
