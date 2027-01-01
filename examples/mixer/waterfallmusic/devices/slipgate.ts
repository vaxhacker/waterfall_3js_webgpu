import type { AudioFrame, Device, Dial, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const wrap = (n: number, length: number) => ((n % length) + length) % length
const clip = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
const dial = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  step: 1,
  unit,
})
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value),
  choices,
})
const cycle = (key: string, label: string, value: number) => dial(key, label, 1, 16, value, ' steps')

const dials: Dial[] = [
  menu('take', 'Slice route', ['Straight', 'Backwards', 'Swap L/R', 'Left only', 'Right only'], 1),
  cycle('takeEvery', 'Take every', 4),
  dial('shift', 'Slip', -12, 12, -2, ' steps'),
  cycle('shiftEvery', 'Slip every', 5),
  dial('copies', 'Strikes', 1, 8, 3, '×'),
  cycle('rollEvery', 'Roll every', 4),
  dial('bend', 'Pitch lift', -12, 12, 7, ' st'),
  cycle('bendEvery', 'Lift every', 7),
  dial('glide', 'Glide', 0, 100, 12, ' ms'),
  cycle('weightEvery', 'Accent every', 4),
  dial('weight', 'Contrast', 0, 100, 32, '%'),
  dial('release', 'Gate tail', 0, 100, 75, '%'),
  menu('grab', 'Hold slice', ['Off', 'On']),
  dial('cue', 'Held slice', 1, 24 * 16, 1),
  dial('roll', 'Held strikes', 1, 8, 4, '×'),
  dial('lift', 'Held pitch', -12, 12, 0, ' st'),
  menu('keys', 'Note holds', ['Off', 'On']),
  dial('lowCut', 'Low cut', 0, 900, 32, ' Hz'),
  dial('highCut', 'High cut', 200, 18000, 8900, ' Hz'),
  dial('follow', 'Follower', -100, 100, 25, '%'),
  dial('drive', 'Drive', 0, 100, 14, '%'),
  dial('orbit', 'Pan motion', 0, 100, 30, '%'),
  menu('spacing', 'Echo L / R', ['1/16 · 1/8', '1/8 · 3/16', '75 · 115 ms', '180 · 240 ms']),
  dial('echo', 'Stereo echo', 0, 75, 10, '%'),
  dial('room', 'Short room', 0, 75, 9, '%'),
  dial('press', 'Compression', 0, 100, 15, '%'),
  dial('mix', 'Wet mix', 0, 100, 88, '%'),
]

// A host automation ramp can briefly send fractions between integer stops.
function snapped(values: Patch): Patch {
  const patch: Patch = {}
  for (const d of dials) {
    const v = values[d.key]
    patch[d.key] = v !== undefined && Number.isFinite(v) ? Math.round(clip(v, d.min, d.max)) : d.value
  }
  return patch
}

// Each lane keeps its own phase. A held slice replaces just the current read
// head, so the underlying path remains addressable on every transport seek.
function slice(p: Patch, score: Score, step: number, programmed = false) {
  // Snap short notes to the sixteenth they cross. Tiny errors from the
  // seconds-to-score conversion must not extend a gate past an exact step.
  const note =
    !programmed && p.keys
      ? score.notes.findLast(n => n.at < step + 1 - 1e-8 && n.at + n.length > step + 1e-8)
      : undefined
  const held = !programmed && (!!p.grab || !!note)
  const on = (period: number) => (step + 1) % period === 0
  const section = wrap(step + (on(p.shiftEvery!) ? p.shift! : 0), score.length)
  return {
    index: held ? wrap(p.cue! - 1, score.length) : section,
    count: held ? p.roll! : on(p.rollEvery!) ? p.copies! : 1,
    pitch: held ? clip(p.lift! + (note ? note.note - 60 : 0), -24, 24) : on(p.bendEvery!) ? p.bend! : 0,
    route: !held && on(p.takeEvery!) ? p.take! : 0,
    gain: (step % p.weightEvery! === 0 ? 1 : 1 - p.weight! / 100) * (note ? note.velocity / 127 : 1),
    held,
  }
}

function read(input: Float32Array, position: number) {
  const i = Math.floor(position)
  const v = input[i]!
  return v + (input[i + 1 === input.length ? 0 : i + 1]! - v) * (position - i)
}

function cut(p: Patch, f: AudioFrame, left: Float32Array, right: Float32Array) {
  const n = left.length
  const span = n / f.length
  const fade = Math.round(f.rate * 0.0018)
  const glide = (f.rate * p.glide!) / 1000
  let previous = 1
  for (let step = 0; step < f.length; step++) {
    const s = slice(p, f, step)
    const prior = step ? slice(p, f, step - 1) : undefined
    if (prior?.held && !s.held) previous = 2 ** (slice(p, f, step - 1, true).pitch / 12)
    const speed = 2 ** (s.pitch / 12)
    const reverse = s.route === 1
    const inL = s.route === 2 || s.route === 4 ? f.right : f.left
    const inR = s.route === 2 || s.route === 3 ? f.left : f.right
    const start = Math.round((s.index + (reverse ? 1 : 0)) * span) - (reverse ? 1 : 0)
    const first = Math.round(step * span)
    const easing = Math.min(span, glide)
    for (let strike = 0; strike < s.count; strike++) {
      const begin = Math.round((step + strike / s.count) * span)
      const end = Math.round((step + (strike + 1) / s.count) * span)
      const length = end - begin
      const ramp = Math.min(fade, Math.floor(length / 4))
      const tail = length * (1 - p.release! / 100)
      let pos = start
      for (let i = begin; i < end; i++) {
        // Retain the rounding of wrap for fractional reads within this pass.
        const x = pos >= 0 && pos + n < 2 * n ? pos + n - n : wrap(pos, n)
        const gain = s.gain * (tail ? Math.min(1, (end - i) / tail) : 1)
        left[i] = read(inL, x) * gain
        right[i] = read(inR, x) * gain
        const t = easing ? Math.min(1, (i - first) / easing) : 1
        pos += (reverse ? -1 : 1) * (previous + (speed - previous) * t)
      }
      // Crossfade the end into the next head before its attack. Continuous
      // reads keep their original samples, including the first transient.
      if (begin && ramp && length) {
        const continuous =
          strike === 0 &&
          prior &&
          !reverse &&
          prior.count === 1 &&
          s.route === prior.route &&
          s.index === prior.index + 1 &&
          s.pitch === 0 &&
          prior.pitch === 0 &&
          s.gain === prior.gain &&
          !tail
        if (!continuous) {
          const size = Math.min(ramp, begin)
          for (let k = 1; k <= size; k++) {
            const weight = 0.5 + 0.5 * Math.cos((Math.PI * k) / (size + 1))
            const at = wrap(start - (reverse ? -1 : 1) * k * speed, n)
            const j = begin - k
            left[j] = left[j]! * (1 - weight) + read(inL, at) * s.gain * weight
            right[j] = right[j]! * (1 - weight) + read(inR, at) * s.gain * weight
          }
        }
      }
    }
    previous = speed
  }
}

// A linked detector opens both filters together. The echoes have independent
// taps, while the two early room reflections cross the stereo image.
function render(values: Patch, f: AudioFrame) {
  const p = snapped(values)
  const { left, right, rate } = f
  const n = left.length
  if (!n || !p.mix) return
  const l = new Float32Array(n)
  const r = new Float32Array(n)
  cut(p, f, l, r)
  const tick = n / f.length
  const delays = [
    [tick, tick * 2],
    [tick * 2, tick * 3],
    [0.075 * rate, 0.115 * rate],
    [0.18 * rate, 0.24 * rate],
  ][p.spacing!]!
  const lTap = Math.max(1, Math.round(delays[0]!))
  const rTap = Math.max(1, Math.round(delays[1]!))
  const early = Math.max(1, Math.round(rate * 0.013))
  const late = Math.max(1, Math.round(rate * 0.029))
  const echo = p.echo! / 100
  const room = p.room! / 100
  const drive = p.drive! / 25
  const pan = p.orbit! / 100
  const mix = p.mix! / 100
  const attack = 1 - Math.exp(-1 / (0.003 * rate))
  const decay = 1 - Math.exp(-1 / (0.09 * rate))
  const hp = 1 - Math.exp((-2 * Math.PI * p.lowCut!) / rate)
  const open = p.highCut! === 18000 && !p.follow
  const cutoff = (-2 * Math.PI * p.highCut!) / rate
  const follow = p.follow! / 50
  const press = p.press! / 100
  const scale = 1 / Math.max(1, (echo + 0.72 * room) / 0.85)
  let floorL = 0,
    floorR = 0,
    topL = 0,
    topR = 0,
    energy = 0,
    peak = 0
  for (let i = 0; i < n; i++) {
    let a = l[i]!,
      b = r[i]!
    const level = Math.max(Math.abs(a), Math.abs(b))
    energy += (level - energy) * (level > energy ? attack : decay)
    const lp =
      open ? 1 : 1 - Math.exp(cutoff * 2 ** (follow * Math.min(1, 2 * energy)))
    floorL += hp * (a - floorL)
    floorR += hp * (b - floorR)
    topL += lp * (a - floorL - topL)
    topR += lp * (b - floorR - topR)
    a = (topL * (1 + drive)) / (1 + drive * Math.abs(topL))
    b = (topR * (1 + drive)) / (1 + drive * Math.abs(topR))
    const sweep = pan * Math.sin((Math.PI * i) / (tick * 2))
    a *= 1 - Math.max(0, sweep)
    b *= 1 + Math.min(0, sweep)
    const tailL = room * ((i >= early ? r[i - early]! : 0) * 0.44 - (i >= late ? l[i - late]! : 0) * 0.28)
    const tailR = room * ((i >= early ? l[i - early]! : 0) * 0.44 - (i >= late ? r[i - late]! : 0) * 0.28)
    // Bound the combined feedback, even at maximum echo and room.
    a += scale * (echo * (i >= lTap ? l[i - lTap]! : 0) + tailL)
    b += scale * (echo * (i >= rTap ? r[i - rTap]! : 0) + tailR)
    l[i] = a
    r[i] = b
    const absolute = Math.max(Math.abs(a), Math.abs(b))
    peak = Math.max(absolute, peak * (1 - decay))
    const gain = mix / (1 + press * Math.max(0, peak * 3 - 1))
    left[i] = clip(left[i]! * (1 - mix) + gain * a, -1, 1)
    right[i] = clip(right[i]! * (1 - mix) + gain * b, -1, 1)
  }
}

const face: Device['face'] = state => {
  const { html, svg, change, length, tick } = state
  const p = snapped(state.patch)
  const now = wrap(Math.max(0, Math.floor(tick)), length)
  const columns = Array.from({ length }, (_, i) => slice(p, state, i, true))
  const current = slice(p, state, now)
  const landing = columns[(now + 1) % length]!
  const width = 480 / length
  const inset = Math.min(1, width / 10)
  const stride = length <= 24 ? 1 : 2 ** Math.ceil(Math.log2(length / 16))
  const cue = wrap(p.cue! - 1, length)
  const aim = (e: PointerEvent) => {
    const button = e.currentTarget as HTMLButtonElement
    if (!button.hasPointerCapture(e.pointerId) || button.dataset.slipgateHold !== 'pointer') return
    const rect = button.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const col = clip(Math.floor(((e.clientX - rect.left) * length) / rect.width), 0, length - 1)
    const roll = clip(8 - Math.floor(((e.clientY - rect.top) * 8) / rect.height), 1, 8)
    const last = button.dataset.slipgateHeld
    const value = [1, col + 1, roll].join(',')
    if (last === value) return
    button.dataset.slipgateHeld = value
    const [grab, previous, strikes] = last?.split(',').map(Number) ?? []
    change(
      { grab: 1, cue: col + 1, roll },
      last ? { grab: grab!, cue: previous!, roll: strikes! } : undefined,
    )
  }
  const start = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0) return
    const target = e.currentTarget as HTMLButtonElement
    if (target.dataset.slipgateHold) return
    target.setPointerCapture(e.pointerId)
    target.dataset.slipgateHold = 'pointer'
    target.dataset.slipgateRestore = [p.grab!, p.cue!, p.roll!].join(',')
    aim(e)
  }
  const release = (e: Event) => {
    const target = e.currentTarget as HTMLButtonElement
    if (!target.dataset.slipgateHold) return
    if (e.type.startsWith('pointer') && !(e as PointerEvent).isPrimary) return
    if (e.type === 'keyup' && target.dataset.slipgateHold !== 'key') return
    if (
      (e.type.startsWith('pointer') || e.type === 'lostpointercapture') &&
      target.dataset.slipgateHold !== 'pointer'
    )
      return
    const saved = target.dataset.slipgateRestore?.split(',').map(Number)
    const held = target.dataset.slipgateHeld?.split(',').map(Number)
    delete target.dataset.slipgateHeld
    delete target.dataset.slipgateHold
    delete target.dataset.slipgateRestore
    if (held && saved)
      change(
        { grab: saved[0]!, cue: saved[1]!, roll: saved[2]! },
        { grab: held[0]!, cue: held[1]!, roll: held[2]! },
      )
    else if (!saved) change({ grab: 0 }, { grab: 1 })
  }
  const key = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase()
    const target = e.currentTarget as HTMLButtonElement
    if (['q', ' ', 'enter'].includes(k)) {
      e.preventDefault()
      if (e.type === 'keyup') release(e)
      else if (!e.repeat && !target.dataset.slipgateHold) {
        target.dataset.slipgateHold = 'key'
        if (p.grab) target.dataset.slipgateRestore = [p.grab!, p.cue!, p.roll!].join(',')
        change({ grab: 1 })
      }
    } else if (e.type === 'keydown') {
      if (k === 'escape') release(e)
      else if (k === 'arrowleft' || k === 'arrowright') {
        e.preventDefault()
        change({ cue: wrap(cue + (k === 'arrowleft' ? -1 : 1), length) + 1 })
      } else if (k === 'arrowup' || k === 'arrowdown') {
        e.preventDefault()
        change({ roll: clip(p.roll! + (k === 'arrowup' ? 1 : -1), 1, 8) })
      }
    }
  }

  const stamp = (n: number) => String(n + 1).padStart(2, '0')
  const route = ['Forward', 'Reverse', 'Swap L/R', 'Left', 'Right'][current.route]
  const position = Math.max(0, tick) % 1
  const strand = (i: number, destination: number) => {
    const from = (i + 0.5) * width
    const to = (destination + 0.5) * width
    return `M${from} 30 C${from} 68 ${to} 56 ${to} 91`
  }
  return html`<section class="slipgate-press" aria-label="Slice repeater">
    <style>
      .slipgate-press{
        container-type:inline-size;position:relative;isolation:isolate;padding:clamp(10px,1.6cqi,17px);
        color:#fcfcfc;--live:#fff9e0;--ice:#7fffe8;--amber:#ffad4c;--orange:#ff6e26;
        border:1px solid #100f0f;border-radius:5px;
        background:repeating-linear-gradient(120deg,#ffffff04 0 1px,transparent 1px 4px),
          linear-gradient(94deg,#232321,#43413d 28%,#302f2e 52%,#171919);
        min-width:0;font:700 12px/1.2 monospace;
        box-shadow:inset 0 2px 1px #ffffff42,inset 0 -3px 2px #080807,0 2px 6px #040403
      }
      .slipgate-press::before,.slipgate-press::after{content:"";position:absolute;inset:0 auto 0 1px;width:5px;
        background:linear-gradient(#ffe3b68a,transparent 4% 95%,#20170ee6),#ec752a;
        border:1px solid #161005;border-radius:2px;z-index:-1}
      .slipgate-press::after{left:auto;right:1px}
      .slipgate-press .sg-header{display:grid;align-items:stretch;grid-template-columns:minmax(115px,1.6fr) repeat(3,minmax(0,1fr));gap:6px}
      .slipgate-press .sg-run{padding:4px;display:flex;align-items:center;justify-content:space-around;
        gap:7px;color:#171811;background:linear-gradient(179deg,#ffc16e,#f27e2f);border-radius:2px 9px 2px 2px;
        box-shadow:inset 0 1px #fffa,0 1px 2px #000b}
      .slipgate-press .sg-run b{font:italic 900 clamp(16px,2.7cqi,24px)/1.1 Arial,sans-serif;letter-spacing:-.05em}
      .slipgate-press .sg-run span{font:700 12px/1.2 monospace}
      .slipgate-press .sg-run i{display:block;flex:1;max-width:54px;height:23px;
        background:repeating-linear-gradient(117deg,#201d17 0 4px,transparent 4px 7px)}
      .slipgate-press .sg-meter{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;
        background:repeating-linear-gradient(#ffffff05 0 1px,transparent 1px 3px),linear-gradient(#060807,#151715);
        box-shadow:inset 0 3px 4px #000,0 1px #ffffff55;border-radius:3px;padding:5px 3px;
        color:var(--live);text-transform:uppercase;font-size:11px}
      .slipgate-press .sg-meter b{font:700 clamp(19px,3.4cqi,26px)/1 monospace;
        text-shadow:0 0 8px currentColor;letter-spacing:.03em}
      .slipgate-press .sg-meter span{white-space:nowrap}
      .slipgate-press .sg-meter.sg-next{color:var(--ice)}
      .slipgate-press .sg-meter.sg-cue{color:var(--amber)}
      .slipgate-press .sg-label{display:flex;gap:6px;align-items:center;justify-content:space-between;
        margin:9px 1px 4px;color:#ded9cf;text-transform:uppercase;font-size:11px;letter-spacing:.06em}
      .slipgate-press .sg-label b{color:var(--amber);font-size:12px}
      .slipgate-press .sg-label .sg-line{flex:1;height:5px;background:repeating-linear-gradient(105deg,#0d0e0d 0 2px,transparent 2px 6px)}
      .slipgate-press .sg-deck{background:#121510;padding:4px;box-shadow:0 -1px 2px #030505,0 2px 1px #ffffff40;
        border-radius:5px;border:1px solid #070b09}
      .slipgate-press button{
        padding:0;margin:0;box-sizing:border-box;position:relative;display:block;overflow:hidden;
        width:100%;height:clamp(174px,26cqi,239px);border:none;border-radius:2px;touch-action:none;
        user-select:none;-webkit-touch-callout:none;cursor:crosshair;
        background:linear-gradient(#071411d6,#0c1b18a1 20%,#0617158a 60%,#132125b8 78%,#071917de),
          var(--cascade) center 48% / cover no-repeat,#061418;
        box-shadow:inset 0 0 8px #050504
      }
      .slipgate-press button[aria-pressed=true]{box-shadow:inset 0 0 15px 2px #ff7629,0 0 0 2px #ff9d4f}
      .slipgate-press button:focus-visible{outline:3px solid #fff;outline-offset:2px}
      .slipgate-press button svg{display:block;width:100%;height:100%;pointer-events:none}
      .slipgate-press .sg-target{pointer-events:none;position:absolute;transform:translate(-50%,-50%);
        width:17px;height:17px;border-radius:50%;border:2px solid #fff;
        background:radial-gradient(at 38% 30%,#ffd6a7,#f46320 46%,#b03815);box-shadow:0 2px 5px #230b0699,0 0 7px #ff9953}
      .slipgate-press .sg-numbers{pointer-events:none;display:grid;grid-template-columns:repeat(var(--slices),minmax(0,1fr));
        align-items:center;justify-items:center;color:#cbcfc8;font:bold 11px/1 monospace;padding:7px 0 3px}
      .slipgate-press .sg-numbers i{font-style:normal}
      .slipgate-press .sg-numbers i[aria-current=true]{color:#fff;text-shadow:0 0 5px #fff}
      .slipgate-press .sg-numbers i.queued{color:var(--ice)}
      .slipgate-press .sg-foot{display:flex;align-items:center;gap:5px;flex-wrap:wrap;justify-content:space-between;
        margin:9px 1px 0;color:#e0e0d9;font-size:11px}
      .slipgate-press .sg-foot b{color:var(--amber)}
      .slipgate-press .sg-foot span{display:flex;align-items:center;gap:5px}
      .slipgate-press .sg-key{padding:3px 6px;background:linear-gradient(#696967,#343634);border-radius:3px;
        font:700 12px/1 monospace;border:1px solid #0e0e0e;box-shadow:0 1px #000,inset 0 1px #ffffff60}
      .slipgate-press .sg-foot i{display:inline-block;height:13px;width:6px;border-radius:1px;background:#131510;box-shadow:0 1px #fff4}
      .slipgate-press .sg-foot i.on{background:var(--amber);box-shadow:0 0 4px #ffae5266}
      @container (width < 530px){
        .slipgate-press .sg-header{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
        .slipgate-press .sg-run{grid-column:1/-1;padding:3px 7px}
        .slipgate-press .sg-run i{height:13px;max-width:100%}
        .slipgate-press .sg-meter{gap:3px}
        .slipgate-press .sg-meter span{width:100%;text-align:center}
        .slipgate-press .sg-meter b{font-size:22px}
        .slipgate-press .sg-numbers i:nth-child(even){visibility:hidden}
        .slipgate-press .sg-numbers i[aria-current=true],.slipgate-press .sg-numbers i.queued{visibility:visible}
        .slipgate-press .sg-numbers{font-size:10px}
      }
      @container (width < 335px){
        .slipgate-press .sg-numbers i[aria-current=true],.slipgate-press .sg-numbers i.queued{visibility:inherit}
        .slipgate-press .sg-numbers i:nth-child(even){visibility:hidden}
        .slipgate-press .sg-label{letter-spacing:0}
      }
    </style>
    <div class="sg-header">
      <div class="sg-run"><b>${current.held ? 'HELD' : 'PATH'}</b><i></i><span>${stamp(now)} / ${length}</span></div>
      <output class="sg-meter"><span>Read</span><b>${stamp(current.index)}</b>${current.count}×</output>
      <output class="sg-meter sg-next"><span>Next</span><b>${stamp(landing.index)}</b>${landing.count}×</output>
      <output class="sg-meter sg-cue"><span>Cue</span><b>${stamp(cue)}</b>${p.roll}×</output>
    </div>
    <div class="sg-label"><span>${route}</span><i class="sg-line"></i><b>${current.pitch > 0 ? '+' : ''}${current.pitch} st</b></div>
    <div class="sg-deck">
    <button type="button" aria-pressed=${current.held}
      aria-label=${`Hold slice ${cue + 1}, ${p.roll} strikes. Left or right changes slice. Up or down changes strikes. Hold Q or Space to play.`}
      title="Hold to repeat · across for slice · up for faster repeats"
      @contextmenu=${(e: Event) => e.preventDefault()}
      @pointerdown=${start} @pointermove=${aim}
      @pointercancel=${release} @pointerup=${release} @lostpointercapture=${release}
      @keydown=${key} @keyup=${key} @blur=${release}>
      <svg viewBox="0 0 480 128" preserveAspectRatio="none" aria-hidden="true">
        ${Array.from({ length: 7 }, (_, i) => svg`<path d=${`M0 ${16 * (i + 1)}h480`} stroke="#a0bfb9" stroke-opacity=".33" stroke-dasharray="1 2" vector-effect="non-scaling-stroke"/>`)}
        ${columns.map((s, i) => {
          const x = i * width
          const dest = (s.index + 0.5) * width
          const color = i === now ? '#fff8df' : s.route ? '#ffa454' : '#85e5d0'
          const h = 7 + 14 * s.gain
          return svg`<g>
            <rect x=${x} width=${width} height="128" fill=${i === now ? '#fffce52e' : i % 2 ? '#10222257' : '#0716181f'}/>
            <path d=${`M${x} 0V128`} stroke="#091510" opacity=".7" vector-effect="non-scaling-stroke"/>
            <rect x=${x + inset} y="2" width=${width - 2 * inset} height="26" fill="#091011" rx="2"/>
            <path d=${`M${x + 2 * inset} 26h${width - 4 * inset}l-${3 * inset} -${h}h-${width - 7 * inset}Z`} fill=${color} opacity=${0.4 + 0.58 * s.gain}/>
            <path d=${`M${x + 2 * inset} ${26 - h}h${width - 7 * inset}`} stroke="#fff" opacity=".6" vector-effect="non-scaling-stroke"/>
            <path d=${strand(i, s.index)} fill="none" stroke="#040a0c" stroke-width="4" stroke-opacity=".5" vector-effect="non-scaling-stroke"/>
            <path d=${strand(i, s.index)} fill="none" stroke=${color} stroke-width="1.6"
              opacity=${s.index === i ? 0.63 : 0.95} stroke-dasharray=${s.route ? '3 2' : 'none'} vector-effect="non-scaling-stroke"/>
            <rect x=${dest - 2} y="88" width="4" height="4" fill=${color}/>
            <rect x=${x + inset} y="94" width=${width - 2 * inset} height="25" rx="2" fill="#050c0f" fill-opacity=".78"/>
            ${Array.from(
              { length: s.count },
              (_, j) => svg`<rect x=${x + inset + (j * width) / s.count} y=${99 - s.pitch * 0.42}
              width=${Math.max(width / (s.count * 2), width / s.count - 2 * inset)} height="14" rx="1" fill=${color} opacity=${i === now ? 1 : 0.8}/>`,
            )}
          </g>`
        })}
        <path d=${strand(now, current.index)} fill="none" stroke="#172521" stroke-width="7" vector-effect="non-scaling-stroke"/>
        <path d=${strand(now, current.index)} fill="none" stroke=${current.held ? '#ffaf51' : '#fffce8'} stroke-width="3.5" vector-effect="non-scaling-stroke"/>
        <path d=${`M${(now + position) * width} 0v29`} stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/>
        <rect x=${cue * width + inset} y="2" width=${width - 2 * inset} height="124" fill="#ff79231f" stroke="#ff983f" stroke-width="2" rx="2" vector-effect="non-scaling-stroke"/>
        <path d=${`M0 ${136 - p.roll! * 16}h480`} stroke="#ffc378" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>
        <path d=${`M${landing.index * width + 2 * inset} 123h${width - 4 * inset}`} stroke="#85ffe8" stroke-width="4" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      </svg>
      <span aria-hidden="true" class="sg-target" style=${'left:' + (100 * (cue + 0.5)) / length + '%;top:' + (8.5 - p.roll!) * 12.5 + '%'}></span>
    </button>
    <div class="sg-numbers" aria-hidden="true" style=${'--slices:' + length}>
      ${columns.map((_, i) =>
        i % stride
          ? null
          : html`<i style=${'grid-column:' + (i + 1)}
        aria-current=${i === current.index} class=${i === landing.index ? 'queued' : ''}>${i + 1}</i>`,
      )}
    </div>
    </div>
    <div class="sg-foot">
      <span><kbd class="sg-key">Q</kbd> Hold</span>
      <span><b>${p.lift! > 0 ? '+' : ''}${p.lift} st</b>
      ${Array.from({ length: 8 }, (_, j) => html`<i class=${j < p.roll! ? 'on' : ''}></i>`)}</span>
      <span>${state.tempo} BPM</span>
    </div>
  </section>`
}

export const device: Device = {
  id: 'slipgate',
  title: 'Slipgate',
  kind: 'effect',
  surface: '#0e2429',
  accent: '#8cf4dc',
  help: 'Hold the pad to repeat a slice. Drag across for position and up for more strikes. Release to rejoin the path. C4 (60) holds at unison.',
  dials,
  presets: [
    { name: 'Underpass', patch: {} },
    {
      name: 'Rail switch',
      patch: {
        take: 2,
        takeEvery: 3,
        shift: 3,
        shiftEvery: 4,
        copies: 5,
        rollEvery: 5,
        bend: -7,
        bendEvery: 3,
        glide: 25,
        weight: 48,
        release: 44,
        roll: 6,
        lift: -5,
        orbit: 57,
        drive: 32,
        room: 0,
        echo: 17,
        spacing: 1,
      },
    },
    {
      name: 'Wire taps',
      patch: {
        take: 0,
        shift: 0,
        copies: 2,
        rollEvery: 2,
        bend: 12,
        bendEvery: 4,
        glide: 0,
        weightEvery: 3,
        weight: 69,
        release: 18,
        roll: 8,
        lift: 7,
        lowCut: 220,
        highCut: 5900,
        follow: 65,
        drive: 39,
        orbit: 80,
        spacing: 2,
        echo: 35,
        room: 14,
        press: 42,
      },
    },
    {
      name: 'Negative space',
      patch: {
        take: 1,
        takeEvery: 2,
        shift: -1,
        shiftEvery: 3,
        copies: 1,
        bend: -12,
        bendEvery: 2,
        glide: 85,
        release: 96,
        weight: 17,
        roll: 2,
        lift: -12,
        highCut: 4200,
        follow: -35,
        orbit: 46,
        spacing: 3,
        echo: 27,
        room: 45,
        press: 35,
        mix: 62,
      },
    },
  ],
  face,
  render,
}
