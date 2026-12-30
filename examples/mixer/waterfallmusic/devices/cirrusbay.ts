import type { AudioFrame, Device, Dial, Hit, Patch, Source } from '@waterfallmusic/sdk/devices/types'

const letters = [...'ABCDEFGH']
const whiteKeys = [0, 2, 4, 5, 7, 9, 11, 12]
const dial = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  unit,
})
const mode = (key: string, label: string, choices: string[]): Dial => ({
  ...dial(key, label, 0, choices.length - 1, 0),
  choices,
})

const builtIns = ['Opal bow', 'Frost seeds', 'Nimbus']
const sourceNames = [...Array.from({ length: 16 }, (_, i) => 'Loaded ' + (i + 1)), ...builtIns]
const sounds: Source[] = []

// Prepare the chosen stereo strip only on first playback or display.
function sound(index: number): Source {
  if (sounds[index]) return sounds[index]!
  const rate = 24000
  const left = new Float32Array(rate * 2),
    right = new Float32Array(left.length)
  const pitch = 440 * 2 ** (-9 / 12)
  let seed = 1027,
    air = 0,
    shimmer = 0
  for (let i = 0; i < left.length; i++) {
    seed = (Math.imul(seed, 22695477) + 1) >>> 0
    const noise = seed / 2147483648 - 1
    air += 0.09 * (noise - air)
    shimmer += 0.012 * (noise - shimmer)
    const time = i / rate
    const p = 2 * Math.PI * pitch * time
    let body: number, side: number
    if (index === 0) {
      const bow = p + 0.24 * Math.sin(29 * time) + 0.11 * air
      const glow = 0.5 + 0.5 * Math.sin(5 * time)
      body =
        0.41 * Math.sin(bow) + 0.18 * Math.sin(bow * 2.001) + 0.24 * glow * Math.sin(bow * 4.002) + 0.22 * air
      side = 0.1 * Math.sin(bow * 3) * Math.cos(4 * time) + 0.12 * shimmer
    } else if (index === 1) {
      const strike = (time * 4) % 1
      const bend = p + 0.52 * Math.sin(p * 3.21) * Math.exp(-strike * 13)
      body = Math.exp(-2.3 * strike) * (0.48 * Math.sin(bend) + 0.31 * Math.sin(p * 2.005) + 0.18 * noise)
      side = 0.16 * Math.exp(-4 * strike) * Math.sin(p * 5.22)
    } else {
      const airspeed = 0.23 + 0.15 * Math.cos(time * 12)
      body =
        0.49 * air + 0.36 * shimmer + 0.29 * Math.sin(p + 3.1 * shimmer) + airspeed * Math.sin(p * 0.5 + air)
      side = 0.15 * Math.sin(2.005 * p + 4 * shimmer) + 0.13 * air
    }
    const gate = Math.min(1, time * 250, (2 - time) * 50)
    left[i] = gate * (body + side)
    right[i] = gate * (body - side)
  }
  const entry = { id: builtIns[index]!, rate, left, right }
  sounds[index] = entry
  return entry
}
const contours = new WeakMap<Source, string>()
function overview(source: Source) {
  const cached = contours.get(source)
  if (cached) return cached
  let trace = ''
  for (let i = 0; i < 260; i++) {
    let peak = 0
    for (let j = Math.floor((i * source.left.length) / 260); j < ((i + 1) * source.left.length) / 260; j++) {
      peak = Math.max(peak, Math.abs(source.left[j]!), Math.abs(source.right[j]!))
    }
    trace += 'M' + (18 + i * 1.4) + ' 129v-' + Math.round(peak * 22)
  }
  contours.set(source, trace)
  return trace
}

const routes = ['Across', 'Return', 'Hold', 'White keys']
const dials: Dial[] = [
  { ...dial('source', 'Sound', 1, sourceNames.length, 1), choices: sourceNames },
  mode('route', 'Path', routes),
  dial('count', 'Regions', 1, 8, 5),
  dial('focus', 'Edit region', 1, 8, 1),
  dial('split', 'First key', 0, 115, 48, 'MIDI'),
  mode('keyboard', 'Pitch', ['Follow notes', 'Fixed']),
  mode('gate', 'Voice', ['Gated', 'Latch to end']),
  dial('transpose', 'Transpose', -24, 24, 0, 'st'),
  dial('glide', 'Transition', 0, 100, 30, '%'),
  dial('density', 'Overlap', 50, 500, 245, '%'),
  dial('scatter', 'Position spread', 0, 250, 9, 'ms'),
  dial('width', 'Pan spread', 0, 100, 54, '%'),
  dial('seed', 'Grain seed', 1, 999, 37),
  dial('rise', 'Grain rise', 1, 50, 34, '%'),
  dial('fall', 'Grain fall', 1, 50, 47, '%'),
  dial('attack', 'Voice attack', 0, 600, 9, 'ms'),
  dial('decay', 'Voice decay', 1, 900, 240, 'ms'),
  dial('sustain', 'Sustain', 0, 100, 78, '%'),
  dial('release', 'Release', 0, 2000, 170, 'ms'),
  dial('echo', 'Echo mix', 0, 100, 19, '%'),
  dial('lowTime', 'Bass delay', 1, 16, 5, '× 1/16'),
  dial('highTime', 'Treble delay', 1, 16, 3, '× 1/16'),
  dial('lowReturn', 'Bass return', 0, 85, 32, '%'),
  dial('highReturn', 'Treble return', 0, 85, 44, '%'),
  { ...dial('cross', 'Crossover', 100, 6000, 850, 'Hz'), step: 10 },
  dial('resonance', 'Resonance', 0, 100, 24, '%'),
  dial('tide', 'Cutoff motion', 0, 100, 32, '%'),
  dial('period', 'Motion cycle', 1, 24, 8, '× 1/16'),
  ...letters.flatMap((key, i) => [
    dial('start' + key, key + ' position', 0, 100, [2, 14, 44, 75, 31, 9, 58, 87][i]!, '%'),
    dial('size' + key, key + ' grain', 10, 300, [84, 125, 65, 150, 94, 53, 110, 168][i]!, 'ms'),
    dial('stay' + key, key + ' dwell', 1, 32, [2, 1, 2, 1, 2, 2, 3, 3][i]!, '× 1/16'),
    dial('pitch' + key, key + ' interval', -24, 24, 0, 'st'),
    dial('dust' + key, key + ' detune', 0, 300, 12, 'ct'),
    dial('gain' + key, key + ' level', 0, 100, 86, '%'),
  ]),
].map(d =>
  /^(source|route|count|focus|(?:start|size|stay|pitch|dust|gain)[A-H])$/.test(d.key)
    ? { ...d, advanced: true }
    : d,
)

function regions(p: Patch) {
  return letters.map(k => ({
    key: k,
    start: p['start' + k]!,
    size: p['size' + k]!,
    stay: p['stay' + k]!,
    pitch: p['pitch' + k]!,
    dust: p['dust' + k]!,
    gain: p['gain' + k]!,
  }))
}

type Region = ReturnType<typeof regions>[number]

function path(p: Patch, bank: Region[]) {
  const order = bank.slice(0, p.count!)
  if (p.route === 1) order.reverse()
  const steps = order.reduce((sum, r) => sum + r.stay, 0)
  function cursor(at: number, note?: number) {
    if (p.route! >= 2) {
      const index = p.route === 3 && note !== undefined ? whiteKeys.indexOf(note - p.split!) : -1
      const current = bank[index < 0 ? p.focus! - 1 : index]!
      return { current, next: current, blend: 0 }
    }
    let position = Math.max(0, at) % steps
    let i = 0
    while (i < order.length - 1 && position >= order[i]!.stay) position -= order[i++]!.stay
    const current = order[i]!
    const slide = (current.stay * p.glide!) / 100
    const fraction = slide ? Math.max(0, 1 - (current.stay - position) / slide) : 0
    return { current, next: order[(i + 1) % order.length]!, blend: smooth(fraction) }
  }
  return { cursor, steps, order }
}
function smooth(x: number) {
  return x * x * (3 - 2 * x)
}

// Two independent delay lines. The complementary high band subtracts the
// resonant low pass so the split itself sums to the original signal.
function reflections(p: Patch, frame: AudioFrame, step: number) {
  if (!p.echo) return
  const { rate } = frame
  const lowTime = Math.max(1, Math.round(step * p.lowTime!))
  const highTime = Math.max(1, Math.round(step * p.highTime!))
  const lowReturn = p.lowReturn! / 100,
    highReturn = p.highReturn! / 100,
    wet = p.echo / 100
  const damping = 1.7 - p.resonance! / 100
  const phaseStep = (2 * Math.PI) / (step * p.period!)
  for (const channel of [frame.left, frame.right]) {
    const low = new Float32Array(Math.min(lowTime, channel.length))
    const high = new Float32Array(Math.min(highTime, channel.length))
    let a = 0,
      b = 0,
      g = 0,
      normal = 0
    for (let i = 0; i < channel.length; i++) {
      if (i % 16 === 0) {
        const hz = p.cross! * 2 ** ((Math.sin(phaseStep * i) * p.tide!) / 100)
        g = Math.tan(Math.PI * Math.min(0.45, hz / rate))
        normal = 1 / (1 + g * (g + damping))
      }
      const dry = channel[i]!
      const band = (a + g * (dry - b)) * normal
      const bass = b + g * band
      a = 2 * band - a
      b = 2 * bass - b
      const li = i % lowTime,
        hi = i % highTime
      const l = low[li]!,
        h = high[hi]!
      low[li] = bass + l * lowReturn
      high[hi] = dry - bass + h * highReturn
      channel[i] = dry * (1 - wet) + (l + h) * wet
    }
  }
}

function render(p: Patch, frame: AudioFrame) {
  const { rate, left, right, root } = frame
  left.fill(0)
  right.fill(0)
  if (!frame.notes.length) return
  const source = p.source! > 16 ? sound(p.source! - 17) : frame.sources?.[p.source! - 1]
  if (!source?.id || !(source.rate > 0) || !Number.isFinite(source.rate) || !(rate > 0) || !(root > 0)) return
  const last = Math.min(source.left.length, source.right.length) - 1
  const length = Math.min(left.length, right.length)
  if (last < 0 || !length) return
  const ms = rate / 1000
  const step = (15 * rate) / frame.tempo
  const { cursor } = path(p, regions(p))
  const notes = frame.notes
    .slice(0, 512)
    .filter(
      n =>
        Number.isInteger(n.note) &&
        n.note >= 0 &&
        n.note <= 127 &&
        Number.isInteger(n.velocity) &&
        n.velocity > 0 &&
        n.velocity <= 127 &&
        Number.isFinite(n.length) &&
        n.length > 0 &&
        n.at >= 0 &&
        n.at < frame.length,
    )
    .sort((a, b) => a.at - b.at)
  if (!notes.length) return
  const { left: sl, right: sr, rate: sourceRate } = source
  const rise = p.rise! / 100,
    fall = p.fall! / 100
  const attack = Math.max(1, Math.round(ms * p.attack!))
  const decay = ms * p.decay!,
    sustain = p.sustain! / 100
  const release = Math.round(ms * p.release!)
  const overlap = p.density! / 100
  const pitchRatio = (source.rate / rate) * (root / 440)
  function amp(t: number) {
    return t < attack ? t / attack : 1 - (1 - sustain) * Math.min(1, (t - attack) / decay)
  }

  function voice(note: Hit, index: number) {
    const start = Math.round(note.at * step)
    const off = p.gate ? length : Math.round((note.at + note.length) * step)
    // Bound the number of sounding voices including release tails. The ninth
    // onset retires the oldest voice with a short fade into the handoff.
    const next = notes[index + 8]
    const end = Math.min(length, off + release, next ? Math.round(next.at * step) : length)
    if (end <= start) return
    const releaseLevel = amp(off - start)
    const fade = Math.min(2 * ms, (end - start) / 2)
    const level = (0.64 * note.velocity) / 127 / Math.max(1, overlap * 0.65)
    const bend = Number.isFinite(note.bend) ? Math.max(-24, Math.min(24, note.bend!)) : 0
    const key = p.keyboard ? 0 : note.note - 60 + bend
    let seed = (p.seed! + Math.imul(start + 1, 48271) + Math.imul(index + 1, 11777)) >>> 0
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      return seed / 2147483648 - 1
    }
    for (let base = start; base < end; ) {
      const { current, next, blend } = cursor(base / step, note.note)
      const mix = (k: 'start' | 'size' | 'gain' | 'dust' | 'pitch') =>
        current[k] + (next[k] - current[k]) * blend
      const span = Math.max(2, Math.round(ms * mix('size')))
      const delta = mix('pitch') + p.transpose! + key + (random() * mix('dust')) / 100
      const speed = pitchRatio * 2 ** (delta / 12)
      const anchor = Math.min(
        last,
        Math.max(0, (last * mix('start')) / 100 + (random() * p.scatter! * sourceRate) / 1000),
      )
      const pan = (random() * p.width!) / 100
      const gain = (level * mix('gain')) / 100
      const l = gain * Math.sqrt(1 - pan),
        r = gain * Math.sqrt(1 + pan)
      const stop = Math.min(end, base + span)
      for (let i = base; i < stop; i++) {
        const age = i - base
        // Reflect excursions at the recording boundaries without wrapping
        // unrelated endpoints together. One-frame sources stay at frame zero.
        const phase = last ? (anchor + age * speed) % (2 * last) : 0
        const read = phase <= last ? phase : 2 * last - phase
        const a = Math.floor(read),
          b = Math.min(last, a + 1),
          part = read - a
        const envelope = i < off ? amp(i - start) : releaseLevel * (1 - (i - off) / release)
        const window = smooth(Math.min(1, age / (span * rise), (span - 1 - age) / (span * fall)))
        const volume = envelope * window * Math.min(1, (end - i - 1) / fade)
        left[i] = left[i]! + l * volume * (sl[a]! + (sl[b]! - sl[a]!) * part)
        right[i] = right[i]! + r * volume * (sr[a]! + (sr[b]! - sr[a]!) * part)
      }
      base += Math.max(1, Math.round(span / overlap))
    }
  }
  notes.forEach(voice)
  reflections(p, frame, step)
  for (const channel of [left, right]) {
    for (let i = 0; i < channel.length; i++)
      channel[i] = Number.isFinite(channel[i]) ? Math.tanh(channel[i]!) : 0
  }
}

function settings(input: Patch): Patch {
  const patch: Patch = {}
  for (const d of dials) {
    const x = input[d.key]
    patch[d.key] =
      x !== undefined && Number.isFinite(x)
        ? Math.min(d.max, Math.max(d.min, d.min + d.step * Math.round((x - d.min) / d.step)))
        : d.value
  }
  return patch
}

export const device: Device = {
  id: 'cirrusbay',
  title: 'Cirrus Bay',
  kind: 'instrument',
  help: 'Select a built-in sound or a loaded pad in occupied order. Empty choices are silent. Drag across the map to move the selected pin and up to lengthen grains.',
  surface: '#2a2641',
  accent: '#ffbb85',
  dials,
  presets: [
    { name: 'Sea lace', patch: { route: 0, count: 5 } },
    {
      name: 'Copper hail',
      patch: {
        route: 1,
        count: 4,
        glide: 0,
        stayA: 1,
        stayB: 1,
        stayC: 1,
        stayD: 1,
        sizeA: 27,
        sizeB: 39,
        sizeC: 16,
        sizeD: 45,
        pitchB: 12,
        pitchD: -12,
        scatter: 23,
        width: 87,
        density: 72,
        rise: 4,
        fall: 49,
        attack: 1,
        decay: 68,
        sustain: 38,
        release: 40,
        echo: 27,
        lowTime: 3,
        highTime: 1,
      },
    },
    {
      name: 'Night mooring',
      patch: {
        route: 2,
        focus: 1,
        startA: 23,
        sizeA: 265,
        transpose: -12,
        dustA: 24,
        glide: 60,
        density: 424,
        attack: 150,
        release: 890,
        scatter: 57,
        echo: 32,
        highReturn: 66,
        tide: 93,
      },
    },
    {
      name: 'Eight inlets',
      patch: {
        route: 3,
        count: 8,
        keyboard: 1,
        density: 160,
        rise: 9,
        fall: 50,
        attack: 1,
        release: 62,
        scatter: 0,
        echo: 12,
        split: 48,
      },
    },
    {
      name: 'Orchid ascent',
      patch: {
        source: 17,
        count: 6,
        density: 318,
        width: 82,
        glide: 74,
        sizeC: 208,
        stayA: 3,
        sizeA: 181,
        startC: 57,
        release: 720,
        highTime: 5,
        echo: 31,
      },
    },
    {
      name: 'Glacier dust',
      patch: {
        source: 18,
        route: 1,
        count: 4,
        glide: 9,
        density: 126,
        scatter: 3,
        width: 88,
        sizeA: 52,
        startB: 37,
        sizeC: 39,
        attack: 2,
        release: 118,
        highTime: 2,
        echo: 34,
      },
    },
    {
      name: 'Overcast',
      patch: {
        source: 19,
        route: 2,
        focus: 4,
        transpose: -12,
        density: 356,
        scatter: 74,
        width: 93,
        sizeD: 298,
        attack: 72,
        release: 950,
        echo: 39,
        lowReturn: 51,
      },
    },
  ],
  render: (patch, frame) => render(settings(patch), frame),
  face({ html, svg, patch, change, tick, notes }) {
    const p = settings(patch)
    const strip = p.source! > 16 ? sound(p.source! - 17) : undefined
    const bank = regions(p)
    const traversal = path(p, bank)
    const selected = bank[p.focus! - 1]!
    const note = notes.findLast(n => n.at <= tick && (p.gate || tick < n.at + n.length))
    const { current, next, blend } = traversal.cursor(tick, note?.note)
    const x = (pos: number) => 18 + pos * 3.64
    const y = (size: number) => 112 - (size - 10) * 0.32
    const pos = x(selected.start),
      height = y(selected.size)
    const liveX = x(current.start + blend * (next.start - current.start))
    const liveY = y(current.size + blend * (next.size - current.size))
    const point = (e: PointerEvent) => {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
      const px = (400 * (e.clientX - rect.left)) / rect.width
      const py = (130 * (e.clientY - rect.top)) / rect.height
      change({
        ['start' + selected.key]: Math.min(100, Math.max(0, Math.round((px - 18) / 3.64))),
        ['size' + selected.key]: Math.min(300, Math.max(10, Math.round(10 + (112 - py) / 0.32))),
      })
    }
    const nudge = (e: KeyboardEvent) => {
      const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
      if (!dx && !dy) return
      e.preventDefault()
      e.stopPropagation()
      const n = e.shiftKey ? 1 : 5
      change({
        ['start' + selected.key]: Math.max(0, Math.min(100, selected.start + dx * n)),
        ['size' + selected.key]: Math.max(10, Math.min(300, selected.size + dy * n)),
      })
    }
    const pick = (key: string, options: string[], offset = 0) => html`<label>
      ${dials.find(d => d.key === key)!.label}
      <select aria-label=${'Cirrus Bay ' + key} @change=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLSelectElement).value) })}>
      ${options.map((name, i) => html`<option .selected=${p[key] === i + offset} value=${i + offset}>${name}</option>`)}
      </select>
    </label>`
    const fine = ['stay', 'pitch', 'dust', 'gain'].map(k => {
      const key = k + selected.key
      const d = dials.find(item => item.key === key)!
      return html`<label><span>${d.label}</span><output>${p[key]}${d.unit}</output>
        <input aria-label=${'Region ' + d.label} type="range" min=${d.min} max=${d.max} step="1" .value=${String(p[key])}
          @input=${(e: Event) => change({ [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}>
      </label>`
    })
    return html`
      <style>
        .cirrusbay-face{
          container-type:inline-size;min-width:0;border-radius:22px 5px;padding:12px;
          border:1px solid #1c142a;color:#261c38;font:600 12px/1.3 system-ui;
          background:repeating-linear-gradient(0deg,#ffffff20 0 1px,transparent 1px 3px),
           linear-gradient(139deg,#fff0dc,#c0afd0 38%,#efe5f3 72%,#9b88ac);
          box-shadow:inset 0 2px 1px #fff,inset 0 -3px #6b607c,0 3px 7px #120829
        }
        .cirrusbay-face .cb-pick{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:8px}
        .cirrusbay-face .cb-pick label{min-width:0;text-transform:uppercase;letter-spacing:.12em;font-size:10px}
        .cirrusbay-face select{display:block;width:100%;padding:4px;min-height:34px;color:#ffe5cb;
          background:#322647;border-radius:8px 3px;border:1px solid #1e1630;
          box-shadow:inset 0 2px 3px #120c23,0 1px #fff}
        .cirrusbay-face .cb-line{display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap}
        .cirrusbay-face .cb-small{color:#38264b;font:700 11px/1.35 ui-monospace,monospace;letter-spacing:.02em}
        .cirrusbay-face .cb-map{width:100%;height:clamp(159px,29cqw,241px);position:relative;
          border-radius:28px 6px 28px 6px;outline:2px solid #37284d;
          background:linear-gradient(142deg,#120e3dde 2%,#45386ca8 47%,#682f6866 72%,#29132d9e),
            var(--cascade) center 47%/cover;
          cursor:crosshair;touch-action:none;overflow:hidden;margin:12px 0;
          box-shadow:inset 0 3px 12px #090822,0 2px 2px #fffc}
        .cirrusbay-face .cb-map svg{width:100%;height:100%;display:block;pointer-events:none}
        .cirrusbay-face .cb-pin{
          position:absolute;pointer-events:none;display:grid;place-items:center;transform:translate(-50%,-50%);
          width:21px;height:21px;line-height:1;border-radius:50%;font:bold 12px monospace;
          background:radial-gradient(circle at 41% 24%,#fff,#bebeef 70%,#74658d);
          color:#261f38;box-shadow:0 0 0 1px #261833,0 2px 3px #0008;
        }
        .cirrusbay-face .cb-pin[data-muted]{opacity:.65}
        .cirrusbay-face .cb-pin[data-edit]{z-index:2;background:#ffd398;outline:2px solid #ffb78e;outline-offset:3px}
        .cirrusbay-face .cb-deck{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px;margin:9px 0}
        .cirrusbay-face .cb-deck button{min-width:0;width:100%;position:relative;
          font:700 15px/1.2 ui-monospace,monospace;display:grid;justify-items:center;align-content:center;
          min-height:51px;color:#fff6ff;background:linear-gradient(#79698d,#453757 62%,#362c46);
          border:1px solid #2a1c3b;border-radius:9px 3px;cursor:pointer;padding:3px;
          box-shadow:inset 0 1px #e7d9f5b3,inset 0 -3px #1e19304f,0 2px 2px #22133361}
        .cirrusbay-face .cb-deck button small{font:12px/1.2 ui-monospace,monospace;color:inherit}
        .cirrusbay-face .cb-deck button[aria-current=true]::after{content:'';position:absolute;top:5px;right:5px;
          width:6px;height:6px;border-radius:50%;background:#eaffff;box-shadow:0 0 4px 2px #94ffdf}
        .cirrusbay-face .cb-deck button[aria-pressed=true]{border-color:#5d3042;color:#33213a;background:linear-gradient(#ffdcb6,#efa479)}
        .cirrusbay-face .cb-deck button:hover{outline:1px solid #3d2547}
        .cirrusbay-face :focus-visible{outline:2px solid #fff;outline-offset:1px}
        .cirrusbay-face .cb-fine{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2px 10px;
          padding:8px 10px 3px;border-radius:11px 3px;color:#f7edf6;background:#392b49;box-shadow:inset 0 2px 3px #130c20}
        .cirrusbay-face .cb-fine label{display:flex;align-content:end;flex-wrap:wrap;gap:1px 4px;justify-content:space-between}
        .cirrusbay-face .cb-fine output{font:600 12px/1.3 monospace;color:#ffc995}
        .cirrusbay-face .cb-fine input{accent-color:#ffbb85;min-width:0;width:100%;margin:0;height:27px}
        @container (width < 520px){
          .cirrusbay-face .cb-deck{grid-template-columns:repeat(4,minmax(0,1fr))}
          .cirrusbay-face .cb-fine{grid-template-columns:repeat(2,minmax(0,1fr))}
        }
        @container (width < 360px){
          .cirrusbay-face .cb-pick {grid-template-columns:1fr 1fr}
          .cirrusbay-face .cb-pick label:first-child {grid-column:1/-1}
        }
      </style>
      <section class="cirrusbay-face" aria-label="Cirrus Bay regions">
        <div class="cb-pick">${pick('source', sourceNames, 1)}${pick('route', routes)}${pick(
          'count',
          letters.map((_, i) => String(i + 1)),
          1,
        )}</div>
        <div class="cb-map" role="slider" tabindex="0" aria-label=${'Region ' + selected.key + ' position, up and down adjust grain size'}
          aria-valuemin="0" aria-valuemax="100" aria-valuenow=${selected.start}
          aria-valuetext=${selected.start + ' percent, ' + selected.size + ' milliseconds'}
          @keydown=${nudge}
          @pointerdown=${(e: PointerEvent) => {
            if (e.button === 0 && e.isPrimary) {
              ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
              point(e)
            }
          }}
          @pointermove=${(e: PointerEvent) => {
            if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) point(e)
          }}>
          <svg viewBox="0 0 400 130" preserveAspectRatio="none" aria-hidden="true">
            ${strip ? svg`<path d=${overview(strip)} fill="none" stroke="#ffe2b8" stroke-width=".94" opacity=".82"/>` : null}
            ${[18, 109, 200, 291, 382].map(v => svg`<path d=${'M' + v + ' 9v112'} stroke="#96c3d5" opacity=".25" stroke-dasharray="2 4"/>`)}
            ${[19.2, 65.6, 112].map(v => svg`<path d=${'M9 ' + v + 'h382'} stroke="#a1cadd" opacity=".16"/>`)}
            ${Array.from({ length: 6 }, (_, i) => svg`<path d=${'M0 ' + (92 + i * 6) + ' Q65 ' + (134 - i * 5) + ' 142 114 T286 ' + (102 + i * 4) + ' T406 ' + (82 + i * 8)} fill="none" opacity=".3" stroke="#74ced3" />`)}
            ${p.route! < 2 ? svg`<polygon points=${traversal.order.map(r => x(r.start) + ',' + y(r.size)).join(' ')} stroke="#fff8d4" stroke-dasharray="4 3" stroke-width="1.55" opacity=".94" fill="none"/>` : null}
            ${bank.map((r, i) => svg`<circle cx=${x(r.start)} cy=${y(r.size)} r=${3 + 0.022 * r.gain} fill=${r === selected ? '#ffc795' : '#9dd8f0'} opacity=${i < p.count! || p.route! >= 2 ? 1 : 0.28} />`)}
            ${Array.from({ length: Math.ceil(p.density! / 15) }, (_, i) => {
              const phase = (i + 1) * 2.4 + 0.27 * tick
              const span = Math.sqrt(i + 1)
              return svg`<circle cx=${liveX + span * (3 + p.scatter! / 25) * Math.cos(phase)} cy=${liveY + Math.sin(phase) * span * 3} r=${1 + (i % 3) * 0.35} fill="#90f7dd" opacity=".8"/>`
            })}
            <circle cx=${liveX} cy=${liveY} r="8" fill="none" stroke="#80f4d5" stroke-width="1.8" />
            <path d=${'M' + pos + ' 0v130M0 ' + height + 'h400'} stroke="#ffc795" opacity=".5" stroke-dasharray="2 3" />
            <circle cx=${pos} cy=${height} r="12" stroke="#ffc795" stroke-width="1.6" fill="none"/>
          </svg>
          ${bank.map(
            (
              r,
              i,
            ) => html`<span class="cb-pin" aria-hidden="true" ?data-edit=${r === selected} ?data-muted=${i >= p.count! && p.route! < 2}
            style=${'left:' + x(r.start) / 4 + '%;top:' + y(r.size) / 1.3 + '%'}>${r.key}</span>`,
          )}
        </div>
        <div class="cb-line cb-small">
          <span class="cb-mark">EDIT ${selected.key} · ${selected.start}% · ${selected.size} ms</span>
          <span class="cb-cloud">${p.route! < 2 ? traversal.steps + ' × 1/16' : p.route === 2 ? 'HELD' : 'KEYS'} · ${current.key}</span>
        </div>
        <div class="cb-deck" role="group" aria-label="Edit region">
          ${bank.map(
            (
              r,
              i,
            ) => html`<button type="button" aria-label=${'Region ' + r.key + ', ' + r.start + ' percent, ' + r.size + ' milliseconds, ' + r.stay + ' sixteenths'} aria-pressed=${r === selected ? 'true' : 'false'} aria-current=${r === current ? 'true' : 'false'} @click=${() => change({ focus: i + 1 })}>
            ${r.key}<small>${p.route === 3 ? p.split! + whiteKeys[i]! : p.route === 2 || i < p.count! ? '×' + r.stay : '—'}</small>
          </button>`,
          )}
        </div>
        <div class="cb-fine">${fine}</div>
      </section>`
  },
}
