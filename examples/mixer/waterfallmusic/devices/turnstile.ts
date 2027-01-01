import { noteLimit } from '@waterfallmusic/sdk/devices/types'
import type { AudioFrame, Device, Dial, Face, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const names = ['Through', 'Splice', 'Glide', 'Splice · Glide', 'Glide · Splice']
const gates = ['cellA', 'cellB', 'cellC', 'cellD']
const widths = [0.25, 0.5, 1, 2, 4]
const tau = Math.PI * 2

const targets = ['Read rate', 'Glide bend', 'Wet level', 'Return']
const strips = ['laneA', 'laneB']
const steps = [1, 2, 3, 4]
const laneDials = strips.flatMap((key, i): Dial[] => {
  const label = 'Motion ' + key.slice(-1)
  return [
    {
      key: key + 'Target',
      label: label + ' to',
      min: 0,
      max: 3,
      step: 1,
      value: i ? 1 : 0,
      choices: [...targets],
    },
    { key: key + 'Amount', label: label + ' depth', min: -100, max: 100, step: 1, value: 0, unit: '%' },
    {
      key: key + 'Span',
      label: label + ' step',
      min: 0,
      max: 4,
      step: 1,
      value: i ? 2 : 1,
      choices: ['1/64', '1/32', '1/16', '1/8', '1/4'],
    },
    {
      key: key + 'Mode',
      label: label + ' mode',
      min: 0,
      max: 3,
      step: 1,
      value: i ? 1 : 0,
      choices: ['Cycle', 'Glide', 'Once', 'Glide once'],
    },
    { key: key + 'Length', label: label + ' length', min: 1, max: 4, step: 1, value: 4, unit: 'steps' },
    ...steps.map((n, j) => ({
      key: key + n,
      label: label + ' · ' + n,
      min: -100,
      max: 100,
      step: 1,
      value: (i ? [20, -55, 80, -15] : [-35, 50, 10, -70])[j]!,
      unit: '%',
    })),
  ]
})

// Integrate the interpolated rate exactly. Changing a lane's speed bends the
// read head without jumping backwards when a fresh value arrives.
function motion(p: Patch, key: string) {
  const step = widths[Math.round(p[key + 'Span']!)]!
  const amount = p[key + 'Amount']! / 100
  const once = p[key + 'Mode']! >= 2
  const smooth = Math.round(p[key + 'Mode']!) % 2 === 1
  const length = Math.round(p[key + 'Length']!)
  const values = steps.slice(0, length).map(n => (p[key + n]! * amount) / 100)
  values.push(values[once ? length - 1 : 0]!)
  const areas = [0]
  for (let i = 0; i < length; i++) {
    const mean = smooth ? (values[i]! + values[i + 1]!) / 2 : values[i]!
    areas.push(areas[i]! + mean)
  }
  return (elapsed: number, integrate = false) => {
    const phase = elapsed / step
    if (once && phase >= length)
      return integrate
        ? (areas[length]! + (phase - length) * values[length - 1]!) * step
        : values[length - 1]!
    const i = Math.floor(phase) % length
    const f = phase - Math.floor(phase)
    const a = values[i]!,
      delta = smooth ? values[i + 1]! - a : 0
    if (!integrate) return a + delta * f
    return step * (Math.floor(phase / length) * areas[length]! + areas[i]! + a * f + (delta * f * f) / 2)
  }
}

function throwLane(p: Patch, key: string) {
  let seed = key === 'laneA' ? 8971 : 22093
  for (const i of steps) seed = Math.imul(seed ^ (p[key + i]! + 103), 1664525) + 1013904223
  const result: Patch = {}
  for (const i of steps) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    result[key + i] = Math.round((seed / 4294967296) * 200) - 100
  }
  if (!p[key + 'Amount']) result[key + 'Amount'] = 40
  return result
}

interface Passage {
  at: number
  path: number
  splice: number
  glide: number
}

// Gate order is part of the score. A later release of a held key leaves
// the other head running from its own origin.
function schedule(p: Patch, score: Score) {
  const spans: Passage[] = []
  if (!p.trigger) {
    const size = Math.max(1, Math.round(p.hold!))
    for (let at = 0; at < score.length; at += size) {
      spans.push({ at, path: Math.round(p[gates[(at / size) % 4]!]!), splice: at, glide: at })
    }
    return spans
  }
  const grid = p.trigger === 2 ? 0.5 : 0
  const presses = score.notes.slice(0, noteLimit(score)).map((hit, index) => {
    const at = grid ? Math.ceil(hit.at / grid) * grid : hit.at
    return { at, end: at + hit.length, index, head: hit.note % 2 }
  })
  const points = new Set([0])
  for (const key of presses) {
    points.add(key.at)
    points.add(key.end)
  }
  const sorted = [...points].filter(at => at >= 0 && at < score.length).sort((a, b) => a - b)
  presses.sort((a, b) => a.at - b.at || a.index - b.index)
  for (const at of sorted) {
    let s: (typeof presses)[number] | undefined
    let g: (typeof presses)[number] | undefined
    for (const key of presses) {
      if (key.at > at) break
      if (key.end <= at) continue
      if (key.head === 0) s = key
      else g = key
    }
    const first = s && g && (s.at < g.at || (s.at === g.at && s.index < g.index))
    const path = s && g ? (first ? 3 : 4) : s ? 1 : g ? 2 : 0
    const next = { at, path, splice: s?.at ?? 0, glide: g?.at ?? 0 }
    const prior = spans.at(-1)
    if (prior?.path !== path || prior.splice !== next.splice || prior.glide !== next.glide) spans.push(next)
  }
  return spans
}

// In the host's complete-pass buffer, compose the two read positions
// from output back to input. No extra audio pass or external source is needed.
function reader(p: Patch) {
  const a = motion(p, 'laneA'),
    b = motion(p, 'laneB')
  const aTarget = p.laneATarget!,
    bTarget = p.laneBTarget!
  const offset = (destination: number, elapsed: number, integrate = false) =>
    (aTarget === destination ? a(elapsed, integrate) : 0) +
    (bTarget === destination ? b(elapsed, integrate) : 0)

  const width = widths[Math.round(p.window!)]!
  const speed = p.speed! / 100
  const depth = p.bend! / 100
  const duration = p.travel!
  const capture = p.capture!
  const direction = Math.round(p.direction!)
  const curve = Math.round(p.curve!)
  function splice(t: number, origin: number) {
    const elapsed = Math.max(0, t - origin)
    const shift = capture > 0 ? Math.floor(elapsed / capture) * capture : 0
    const distance = (elapsed - shift) * speed + offset(0, elapsed, true) - offset(0, shift, true)
    const phase = distance / width
    let u = phase - Math.floor(phase)
    if (direction === 1 || (direction === 2 && Math.abs(Math.floor(phase) % 2) === 1)) u = 1 - u
    if (direction === 3) {
      // Four equal pieces in a fixed permutation, with motion inside each intact.
      const piece = Math.floor(u * 4)
      u += piece === 1 ? 0.25 : piece === 2 ? -0.25 : 0
    }
    const head = Math.max(0, origin + shift - p.lookback!)
    return head + width * u
  }
  function glide(t: number, origin: number) {
    // Splice can reach back before Glide engaged. Preserve that earlier audio
    // so the whole lookback window doesn't latch onto a single sample.
    if (t < origin) return t
    const elapsed = t - origin
    const period = Math.floor(elapsed / duration)
    const u = elapsed / duration - period
    // Integrated velocity gives a continuous read position through the turn.
    const turn =
      curve === 0 ? u * (1 - u) : curve === 1 ? Math.sin(tau * u) / tau : Math.sin(tau * u * 2) * 0.115
    const bend = Math.max(-1, Math.min(1, depth + offset(1, elapsed)))
    return origin + duration * (period + u + bend * turn)
  }
  function read(t: number, b: Passage) {
    switch (b.path) {
      case 1:
        return splice(t, b.splice)
      case 2:
        return glide(t, b.glide)
      case 3:
        return splice(glide(t, b.glide), b.splice)
      case 4:
        return glide(splice(t, b.splice), b.glide)
      default:
        return t
    }
  }
  return { read, offset }
}

function sample(data: Float32Array, x: number) {
  const pos = Math.max(0, Math.min(data.length - 1, x))
  const n = Math.floor(pos)
  return data[n]! + (data[Math.min(data.length - 1, n + 1)]! - data[n]!) * (pos - n)
}

// The loop planner and the renderer must agree on transparency.
// Gated output suppresses the dry signal. Either motion lane can bring
// wet audio back even when the Wet level dial reads zero.
export function turnstileDry(p: Patch) {
  return (
    !p.mix &&
    !p.gate &&
    !((p.laneATarget === 2 && p.laneAAmount) || (p.laneBTarget === 2 && p.laneBAmount))
  )
}

function render(p: Patch, frame: AudioFrame) {
  const { rate, left, right } = frame
  const count = Math.min(left.length, right.length)
  if (!count || turnstileDry(p)) return
  const sourceL = left.slice(0, count)
  const sourceR = right.slice(0, count)
  const spans = schedule(p, frame)
  const { read, offset } = reader(p)
  const samples = (rate * 15) / frame.tempo
  const smooth = Math.round(rate * p.seam! * 0.001)
  const delay = Math.max(1, Math.round(samples * widths[Math.round(p.window!)]!))
  // How many samples the read head may leap before the seam is faded again. A splice
  // can skip a quarter of the window, and a fast Scrub travels over four samples per tick.
  const jump = Math.max(4, delay / 8)
  const feedback = p.returnLevel! / 100
  const hop = Math.round(rate * p.grain! * 0.0005)
  const pitch = 2 ** (p.grainTune! / 12)
  const blend = p.mix! / 100
  let idx = 0
  let grainStart = -1,
    first = 0,
    second = 0
  let last = -1,
    fade = 0
  let beforeL = 0,
    beforeR = 0,
    wetL = 0,
    wetR = 0
  // Store exactly one window of wet signal. Dry level never drives the return.
  const memoryL = new Float32Array(delay)
  const memoryR = new Float32Array(delay)
  for (let i = 0; i < count; i++) {
    const t = i / samples
    const changed = idx + 1 < spans.length && t >= spans[idx + 1]!.at
    while (idx + 1 < spans.length && t >= spans[idx + 1]!.at) idx++
    const b = spans[idx]!
    const position = Math.max(0, Math.min(count - 1, read(t, b) * samples))

    const slot = i % delay
    const dryL = sourceL[i]!,
      dryR = sourceR[i]!
    const elapsed = t - b.at
    const gain = b.path ? Math.min(1, Math.max(0, blend + offset(2, elapsed))) : 0
    const direct = p.gate ? 0 : 1 - gain
    let tapL: number, tapR: number
    if (hop > 0 && b.path) {
      // Two Hann windows offset by half a grain sum to unity. The centers
      // follow the routing, while pitch changes only the within-grain read.
      if (i === 0 || changed || i - grainStart >= hop) {
        grainStart = i
        first = position
        second = read(t + hop / samples, b) * samples
      }
      const age = i - grainStart
      const gainB = 0.5 - 0.5 * Math.cos((Math.PI * age) / hop)
      const x = first + age * pitch,
        y = second + (age - hop) * pitch
      tapL = sample(sourceL, x) * (1 - gainB) + sample(sourceL, y) * gainB
      tapR = sample(sourceR, x) * (1 - gainB) + sample(sourceR, y) * gainB
    } else {
      tapL = sample(sourceL, position)
      tapR = sample(sourceR, position)
    }
    const regen = Math.min(0.7, Math.max(0, feedback + offset(3, elapsed)))
    const outL = b.path ? tapL + regen * memoryL[slot]! : 0
    const outR = b.path ? tapR + regen * memoryR[slot]! : 0
    memoryL[slot] = outL
    memoryR[slot] = outR
    const targetL = direct * dryL + gain * outL
    const targetR = direct * dryR + gain * outR
    if (i > 0 && (changed || Math.abs(position - last) > jump)) {
      beforeL = wetL
      beforeR = wetR
      fade = smooth
    }
    last = position
    // Ease only discontinuous jumps. Normal rate changes stay sample accurate.
    const keep = fade > 0 ? fade-- / (smooth + 1) : 0
    wetL = targetL * (1 - keep) + beforeL * keep
    wetR = targetR * (1 - keep) + beforeR * keep
    const divisor = !b.path && !keep ? 1 : Math.max(1, Math.abs(wetL), Math.abs(wetR))
    left[i] = wetL / divisor
    right[i] = wetR / divisor
  }
}

function face(state: Face) {
  const { html, svg, patch: p, change, length, tick } = state
  const { read } = reader(p),
    spans = schedule(p, state)
  const now = Math.max(0, tick % length)
  const at = (t: number) => spans.findLast(b => b.at <= t) ?? spans[0]!
  const points = (n: number) => {
    const t = (length * n) / 240
    return [n * 2, 94 - 82 * Math.max(0, Math.min(1, read(t, at(t)) / length))]
  }
  const path = Array.from({ length: 241 }, (_, n) => points(n).join(',')).join(' ')
  const cuts = spans
    .slice(0, 128)
    .map(
      b =>
        svg`<path d=${'M' + (480 * b.at) / length + ' 5v96'} stroke="#644251" stroke-dasharray="2 5"></path>`,
    )
  const active = at(now)
  const running = (state.now?.() ?? tick) >= 0
  const stop = spans.find(b => b.at > now)?.at ?? length
  const progress = (now - active.at) / Math.max(0.001, stop - active.at)
  const hardware = (splice: boolean) => {
    const label = splice ? 'Splice' : 'Glide'
    const start = splice ? active.splice : active.glide
    const engaged = active.path === (splice ? 1 : 2) || active.path >= 3
    const stateName = engaged ? (p.trigger && running ? 'Held' : 'In') : 'Out'
    const angle = engaged ? (now - start) * 90 * (splice ? 1 : -1) : 0
    return html`<div class="turnstile-head" data-lit=${String(engaged)} aria-label=${label + ' ' + stateName}>
      <div class="turnstile-reel">
      <svg aria-hidden="true" viewBox="0 0 132 132">
        <circle r="59" cx="66" cy="66" fill="#1c0f1a40" stroke="#f4bf97" stroke-width="1.4"></circle>
        <circle r="54" cx="66" cy="66" fill="none" stroke="#2d1522" stroke-width="6"></circle>
        <circle r="42" cx="66" cy="66" fill="none" stroke="#efa079" stroke-opacity=".5" stroke-width=".7"></circle>
        <g transform=${'rotate(' + angle + ' 66 66)'}>
        ${[0, 120, 240].map(
          deg => svg`<g transform=${'rotate(' + deg + ' 66 66)'}>
          <path d="M58 58L54 13Q66 9 78 13L74 58Z" fill="#e9ac7a" stroke="#492332" stroke-width="2"></path>
          <path d="M57 14H73L69 56H62Z" fill="#693848"></path>
          <circle cx="66" cy="25" r="4" stroke="#f8deae" fill="#1a111b"></circle>
        </g>`,
        )}
        <circle r="22" cx="66" cy="66" stroke="#f7c998" stroke-width="2" fill="#322330"></circle>
        <circle r="15" cx="66" cy="66" stroke="#9e7271" stroke-width="3" fill="#271925"></circle>
        <path d="M61 61H71V71H61Z" stroke="#ffe4c2" fill="#190f1d"></path>
        <path d="M66 4V15" stroke="currentColor" stroke-width="4"></path>
        </g>
        ${Array.from({ length: 32 }, (_, k) => svg`<path transform=${'rotate(' + k * 11.25 + ' 66 66)'} d=${k % 4 ? 'M66 7V9' : 'M66 5V11'} stroke="currentColor" stroke-width="1.6"></path>`)}
        ${engaged ? svg`<circle r="62" cx="66" cy="66" stroke="currentColor" stroke-dasharray=${390 * progress + ' 390'} transform="rotate(-90 66 66)" stroke-width="3" fill="none"></circle>` : null}
      </svg>
      </div><div class="turnstile-head-id"><b>${label}</b><span>${stateName}</span></div>
    </div>`
  }
  const edited = (key: string, value: Patch) =>
    change({ ...value, ...(!p[key + 'Amount'] ? { [key + 'Amount']: 40 } : {}) })
  function lane(key: string) {
    const target = targets[p[key + 'Target']!]
    const span = widths[p[key + 'Span']!]!
    const current = Math.floor((now - active.at) / span)
    const size = p[key + 'Length']!
    const cursor = p[key + 'Mode']! >= 2 ? Math.min(size - 1, current) : current % size
    const label = 'Motion ' + key.slice(-1)
    return html`<div class="turnstile-lane">
      <strong>${label} · ${target} · ${p[key + 'Amount']}%</strong>
      <button type="button" aria-label=${'Roll ' + label} @click=${() => change(throwLane(p, key))}>Roll</button>
      <div>${steps.map((n, i) => {
        const value = p[key + n]!
        return html`<button type="button" class="turnstile-slider" style=${'--ts-left:' + (50 + Math.min(value, 0) * 0.5) + '%;--ts-width:' + Math.abs(value) * 0.5 + '%'} aria-label=${label + ' step ' + n + ', ' + value + ' percent'} ?disabled=${i >= size} aria-current=${String(cursor === i)} @click=${() => edited(key, { [key + n]: value >= 100 ? -100 : Math.min(100, value + 25) })}>${value > 0 ? '+' : ''}${value}</button>`
      })}</div></div>`
  }
  const copyLane = () => {
    const values: Patch = {}
    for (const suffix of ['Target', 'Amount', 'Span', 'Mode', 'Length', ...steps])
      values['laneB' + suffix] = p['laneA' + suffix]!
    change(values)
  }
  const captureNotes = () => {
    const values: Patch = {}
    state.notes.slice(0, 4).forEach((note, i) => {
      values['laneA' + (i + 1)] = Math.round((200 * (note.velocity - 1)) / 126) - 100
    })
    edited('laneA', values)
  }
  return html`<style>
    .turnstile-plate{container-type:inline-size;position:relative;box-sizing:border-box;padding:clamp(8px,1.6cqi,16px);
      border-radius:9px;color:#ffecd0;font:600 12px/1.25 system-ui,sans-serif;
      background:repeating-linear-gradient(95deg,#3915260a 1px 2px,transparent 2px 4px),
       linear-gradient(100deg,#754750,#371c2c 4% 96%,#5d3543);
      border:1px solid #250d1e;box-shadow:inset 0 2px #efba9280,inset 0 -4px #170b16,0 3px 9px #1708169e}
    .turnstile-plate *{min-width:0;box-sizing:border-box}
    .turnstile-plate button{font:inherit;min-height:40px;cursor:pointer;border-radius:4px;color:#fee5c5;border:1px solid #29121e;
      background:linear-gradient(#77515a,#52313e 45%,#3b2230 50%,#422536);
      padding:4px;box-shadow:inset 0 1px #ffe1b973,inset 0 -2px #311322,0 2px 2px #1f0d1a}
    .turnstile-plate button:hover:enabled{border-color:#ffe8be}
    .turnstile-plate button:focus-visible{outline:2px solid #ffedba;outline-offset:1px}
    .turnstile-plate button:disabled{opacity:.5;cursor:default}
    .turnstile-plate .turnstile-deck{display:grid;align-items:stretch;gap:clamp(6px,1.5cqi,14px);grid-template-columns:min(19%,155px) 1fr min(19%,155px);
      padding:9px;border-radius:6px;border:1px solid #220e1b;box-shadow:inset 0 1px #ffdec799,inset 0 -3px #663240;
      background:repeating-linear-gradient(0deg,#fee7bc1c 0 1px,transparent 1px 3px),
      linear-gradient(118deg,#77404a,#cc805c 13%,#9d5f4f 25%,#f0b97b 43%,#ac6754 53%,#e89c69 81%,#8d4440)}
    .turnstile-plate .turnstile-head{display:grid;gap:6px;justify-items:stretch;align-content:center;color:#b3938a}
    .turnstile-plate .turnstile-head[data-lit=true]{color:#ffcc7e}
    .turnstile-plate .turnstile-reel{width:100%;max-width:136px;aspect-ratio:1;justify-self:center;
      background:radial-gradient(circle,#1e091b77 0%,transparent 56%,#29192a 63%),var(--cascade) center/cover;
      box-shadow:inset 0 2px 3px 2px #1b0e19,0 2px #ffcd95,0 -2px #5c2a31;border-radius:50%}
    .turnstile-plate .turnstile-head:last-child .turnstile-reel{background-position:center 63%}
    .turnstile-plate .turnstile-head svg{display:block;width:100%;height:auto}
    .turnstile-plate .turnstile-head-id{display:flex;align-items:center;justify-content:space-around;gap:2px 4px;flex-wrap:wrap;
      font:700 11px/1.2 ui-monospace,monospace;text-transform:uppercase;border-radius:4px;background:#2c1623;
      box-shadow:inset 0 2px 3px #140813,0 1px #ffdaac91;padding:5px}
    .turnstile-plate .turnstile-head-id b{color:#ffebda}
    .turnstile-plate .turnstile-head-id span::before{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:4px;
      background:#693e46;box-shadow:0 1px #deb39577,inset 0 1px #1c0413}
    .turnstile-plate [data-lit=true] .turnstile-head-id span::before{background:#fff8aa;box-shadow:0 0 5px 2px #ff8135}
    .turnstile-plate .turnstile-monitor{display:flex;flex-direction:column;background:linear-gradient(160deg,#452738,#190f1c 50%,#281525);
      padding:8px 10px;color:#ffcd92;border:4px solid;border-color:#21121d #533140 #92565a #553140;
      box-shadow:inset 0 2px 8px #000b,0 0 0 2px #2e1423;border-radius:12px}
    .turnstile-plate .turnstile-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px;
      font:600 12px/1.2 ui-monospace,monospace}
    .turnstile-plate .turnstile-top b{letter-spacing:.06em;text-transform:uppercase;color:#ffb069;text-shadow:0 0 6px #ff845f9e}
    .turnstile-plate .turnstile-scope{display:block;margin:6px 0;width:100%;min-height:94px;flex:1;height:110px;
      background:repeating-linear-gradient(#0d091938 0 1px,transparent 1px 3px),
      repeating-linear-gradient(90deg,#f4b47d12 0 1px,transparent 1px 6.25%);border-block:1px solid #c38a6f55}
    .turnstile-plate .turnstile-track{height:6px;border-radius:2px;background:repeating-linear-gradient(90deg,transparent 0 calc(6.25% - 2px),#251624 calc(6.25% - 2px) 6.25%),
      linear-gradient(90deg,#f9a264 var(--ts-travel),#683846 var(--ts-travel))}
    .turnstile-plate .turnstile-cells{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:10px 0}
    .turnstile-plate .turnstile-cells button{position:relative;background:linear-gradient(#80545e,#452433 40%,#351b2a 45%,#623848);
      border-radius:7px;box-shadow:inset 0 2px #d99c858c,inset 0 -5px #220e1e,0 2px 4px #160917;
      padding:7px 4px 11px;min-height:65px;line-height:1.25;font-size:13px}
    .turnstile-plate .turnstile-cells button[aria-current=true]{background:linear-gradient(#ffe9bd,#ffb679 50%,#db855f 57%,#ffc282);
     color:#39182c;box-shadow:inset 0 2px #ffefd5,inset 0 -4px #ad5948,0 0 9px #f7844e66}
    .turnstile-plate .turnstile-cells small{display:flex;gap:6px;justify-content:center;align-items:center;font:700 13px monospace;margin-bottom:6px}
    .turnstile-plate .turnstile-cells small::before,.turnstile-plate .turnstile-cells small::after{content:'';width:20px;height:3px;background:#211020;box-shadow:0 1px #ffebba38}
    .turnstile-plate .turnstile-cells button[aria-current=true] small::before,.turnstile-plate .turnstile-cells button[aria-current=true] small::after{background:#fff5cb;box-shadow:0 0 4px #fff9ab}
    .turnstile-plate .turnstile-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
    .turnstile-plate .turnstile-lane{display:grid;grid-template-columns:1fr auto;align-items:center;gap:5px;
      background:linear-gradient(125deg,#31202b,#1d101d);padding:7px;border-radius:8px;box-shadow:inset 0 2px 4px #130a10,0 1px #ffcca15e}
    .turnstile-plate .turnstile-lane strong{color:#edc4b6;font:700 12px/1.3 ui-monospace,monospace}
    .turnstile-plate .turnstile-lane>button{padding:4px 11px;min-height:32px}
    .turnstile-plate .turnstile-lane div{grid-column:1/-1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
    .turnstile-plate .turnstile-lane .turnstile-slider{font:700 13px/1 monospace;min-height:46px;padding:4px;
      color:#bbe6e0;background:linear-gradient(#432d39,#241726);box-shadow:inset 0 1px #ffc9954a,0 1px #000}
    .turnstile-plate .turnstile-lane button[aria-current=true]{color:#d0fff1;outline:1px solid #94efd5;outline-offset:-2px;box-shadow:inset 0 0 11px #68e7d14a}
    .turnstile-plate .turnstile-slider::before{content:'';display:block;height:8px;border-radius:3px;margin:0 3px 6px;
      background:linear-gradient(90deg,transparent calc(50% - 1px),white calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px)),
        linear-gradient(90deg,#130e1e var(--ts-left),#75d8c5 var(--ts-left) calc(var(--ts-left) + var(--ts-width)),#130e1e calc(var(--ts-left) + var(--ts-width)))}
    .turnstile-plate .turnstile-action{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px}
    .turnstile-plate .turnstile-action button{flex:1 1 68px}
    @container (width<650px){
      .turnstile-plate .turnstile-pair{grid-template-columns:1fr}
      .turnstile-plate .turnstile-deck{grid-template-columns:1fr 1fr;gap:7px}
      .turnstile-plate .turnstile-monitor{grid-column:1/-1;grid-row:1}
      .turnstile-plate .turnstile-head{grid-template-columns:min(45%,80px) 1fr;align-items:center}
      .turnstile-plate .turnstile-head-id{display:grid;justify-items:center;padding-inline:2px}
      .turnstile-plate .turnstile-cells{gap:5px}}
    @container (width<404px){
      .turnstile-plate .turnstile-cells{grid-template-columns:1fr 1fr}
      .turnstile-plate .turnstile-cells button{min-height:54px;font-size:12px}
      .turnstile-plate .turnstile-scope{height:90px}
      .turnstile-plate .turnstile-head-id{font-size:10px}
      .turnstile-plate .turnstile-deck{padding:6px}}
  </style>
  <section class="turnstile-plate" aria-label="Turnstile routing">
    <div class="turnstile-deck">
    ${hardware(true)}
    <div class="turnstile-monitor">
    <div class="turnstile-top"><b>${names[active.path]}</b><span>Input · ${Math.min(length, read(now, active)).toFixed(2)} steps</span></div>
    <svg class="turnstile-scope" viewBox="0 0 480 106" preserveAspectRatio="none" role="img" aria-label="Input position against playback time">
      <path d="M0 12H480M0 53H480M0 94H480" stroke="#a764664f"></path>
      <path d="M0 94L480 12" stroke="#c594a2" stroke-dasharray="5 8"></path>
      ${cuts}
      <polygon points=${'0,106 ' + path + ' 480,106'} fill="#ff93492b"></polygon>
      <polyline points=${path} stroke="#ff8c4e42" fill="none" stroke-width="6" vector-effect="non-scaling-stroke"></polyline>
      <polyline points=${path} stroke="#ffbf88" fill="none" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"></polyline>
      <path d=${'M' + (480 * now) / length + ' 0v106'} stroke="#9ef9de" stroke-width="2" vector-effect="non-scaling-stroke"></path>
      <circle cx=${(480 * now) / length} cy=${94 - 82 * Math.max(0, Math.min(1, read(now, active) / length))} r="4" fill="#fff9bb" stroke="#422130"></circle>
    </svg>
    <div class="turnstile-track" aria-hidden="true" style=${'--ts-travel:' + progress * 100 + '%'}></div>
    </div>${hardware(false)}
    </div>
    <div class="turnstile-cells">
      ${
        p.trigger
          ? [0, 1, 2, 3].map(
              (mode, i) =>
                html`<button type="button" aria-current="false" @click=${() => change({ trigger: 0, [gates[i]!]: mode + 1 })}><small>${gates[i]!.slice(-1)}</small>Use cell · ${names[mode + 1]}</button>`,
            )
          : gates.map((key, i) => {
              const current = Math.round(p[key]!)
              const next = (current + 1) % names.length
              return html`<button type="button" aria-current=${String(Math.floor(now / p.hold!) % 4 === i)} aria-label=${'Cell ' + key.slice(-1) + ', ' + names[current] + '. Change to ' + names[next]} @click=${() => change({ [key]: next })}><small>${key.slice(-1)}</small>${names[current]}</button>`
            })
      }
    </div>
    <div class="turnstile-pair">${strips.map(lane)}</div>
    <div class="turnstile-action">
      <button type="button" @click=${() => change({ ...throwLane(p, 'laneA'), ...throwLane(p, 'laneB') })}>Roll both</button>
      <button type="button" @click=${copyLane}>Copy A to B</button>
      <button type="button" ?disabled=${!state.notes.length} @click=${captureNotes}>Velocity to A</button>
    </div>
  </section>`
}

export const device: Device = {
  id: 'turnstile',
  title: 'Turnstile',
  kind: 'effect',
  surface: '#211420',
  accent: '#ffbd87',
  help: 'Cycle each cell through dry, splice, glide and both orders. With keys, even notes hold Splice and odd notes hold Glide. Earlier holds feed later ones.',
  dials: [
    ...gates.map(key => ({
      key,
      label: 'Cell ' + key.slice(-1),
      min: 0,
      max: 4,
      step: 1,
      value: ({ cellA: 3, cellB: 2, cellC: 4, cellD: 1 } as Patch)[key]!,
      choices: [...names],
    })),
    { key: 'hold', label: 'Cell length', min: 1, max: 8, step: 1, value: 4, unit: 'steps' },
    {
      key: 'trigger',
      label: 'Engage',
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: ['Cells', 'Held keys', 'Keys on 32nds'],
    },
    {
      key: 'window',
      label: 'Slice',
      min: 0,
      max: 4,
      step: 1,
      value: 1,
      choices: ['1/64', '1/32', '1/16', '1/8', '1/4'],
    },
    { key: 'speed', label: 'Read rate', min: 0, max: 200, step: 5, value: 125, unit: '%' },
    {
      key: 'direction',
      label: 'Read order',
      min: 0,
      max: 3,
      step: 1,
      value: 2,
      choices: ['Forward', 'Reverse', 'Bounce', 'Swap middle'],
    },
    { key: 'capture', label: 'Recapture', min: 0, max: 8, step: 1, value: 2, unit: 'steps' },
    { key: 'lookback', label: 'Look back', min: 0, max: 4, step: 1, value: 1, unit: 'steps' },
    {
      key: 'curve',
      label: 'Trajectory',
      min: 0,
      max: 2,
      step: 1,
      value: 0,
      choices: ['Arc', 'Sine', 'Scrub'],
    },
    { key: 'travel', label: 'Glide span', min: 1, max: 8, step: 1, value: 3, unit: 'steps' },
    { key: 'bend', label: 'Glide bend', min: -100, max: 100, step: 1, value: -72, unit: '%' },
    { key: 'returnLevel', label: 'Return', min: 0, max: 70, step: 1, value: 20, unit: '%' },
    { key: 'seam', label: 'Smoothing', min: 0, max: 15, step: 1, value: 3, unit: 'ms' },
    { key: 'mix', label: 'Wet level', min: 0, max: 100, step: 1, value: 80, unit: '%' },
    { key: 'gate', label: 'Output', min: 0, max: 1, step: 1, value: 0, choices: ['Blend', 'Gated wet'] },
    { key: 'grain', label: 'Grain size', min: 0, max: 120, step: 1, value: 0, unit: 'ms' },
    { key: 'grainTune', label: 'Grain pitch', min: -24, max: 24, step: 1, value: 0, unit: 'st' },
    ...laneDials,
  ],
  presets: [
    { name: 'Half ticket', patch: { cellA: 3, cellB: 2, cellC: 4, cellD: 1 } },
    {
      name: 'Garden switch',
      patch: {
        cellA: 4,
        cellB: 2,
        cellC: 3,
        cellD: 1,
        laneAAmount: 60,
        laneBLength: 3,
        laneBAmount: 95,
        grain: 48,
        grainTune: -5,
        hold: 6,
      },
    },
    {
      name: 'Ash return',
      patch: {
        cellA: 0,
        cellB: 4,
        cellC: 1,
        cellD: 2,
        travel: 4,
        window: 2,
        curve: 2,
        hold: 2,
        bend: 85,
        speed: 65,
        returnLevel: 48,
        direction: 1,
      },
    },
    {
      name: 'Station glass',
      patch: {
        cellA: 1,
        cellB: 0,
        cellC: 3,
        cellD: 2,
        window: 0,
        speed: 155,
        curve: 1,
        hold: 3,
        capture: 1,
        lookback: 0,
        returnLevel: 9,
        travel: 2,
      },
    },
    {
      name: 'Late entry',
      patch: { trigger: 2, window: 3, curve: 1, bend: 67, speed: 50, mix: 100, direction: 0 },
    },
  ],
  render,
  face,
}
