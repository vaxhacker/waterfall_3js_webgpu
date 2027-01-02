import { html, svg } from 'lit'
import { dragPoint } from '@waterfallsim/sdk/input/pointer'
import { keyButton } from '@waterfallmusic/sdk/choice'
import { hertz, listenToKey, readPump, scales, type PumpView } from '@waterfallmusic/sdk/constellation/pumphouse'
import { filterLevel, keyFilters } from '@waterfallmusic/sdk/constellation/pumphouse-kernel'
import type { Patch } from '@waterfallmusic/sdk/constellation/types'
import type { Surface } from '@waterfallmusic/sdk/constellation/faces/surface'
import type { Draw, Face } from '@waterfallmusic/sdk/constellation/faces/types'
import { lights, registerDipScope } from '@waterfallmusic/sdk/dip-scope'
import { waterfallLogo } from '@waterfallmusic/sdk/waterfall-logo'

/** Both drawings have the same size, so that they line up beside each other. */
const width = 360
const height = 132
const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
/** The dials move in steps of a half, and so does a drag. */
const half = (value: number) => Math.round(2 * value) / 2

interface Grip {
  readonly x: number
  readonly y: number
  /** The settings that put it at a place. Its own place leaves them as they are. */
  move(at: { x: number; y: number }, patch: Patch): Patch
}
/** A point that a drag moves. The ring is as large as a fingertip and the dot is what shows. */
function handle({ readPatch, change, patch }: Face, { x, y, move }: Grip, ink: string) {
  const drag = (event: PointerEvent) => {
    const at = dragPoint(event)
    if (at) change(move(at, readPatch?.() ?? patch))
  }
  return svg`<g class="grip" @pointerdown=${drag} @pointermove=${drag}>
    <circle cx=${x} cy=${y} r="15" fill="transparent"/>
    <circle cx=${x} cy=${y} r="5" fill="#050709" stroke=${ink} stroke-width="2.5"/>
  </g>`
}

// ── What the sidechain hears ──────────────────────────────────────────────
const left = 10
const wide = width - 2 * left
const middle = 62
/** Units of the drawing for one dB. 24 dB fit above and below the middle. */
const perDb = 2.2
const columns = Array.from({ length: 86 }, (_, i) => (100 * i) / 85)
const across = (dial: number) => left + (wide * dial) / 100
const dialAt = (x: number) => half(within((100 * (x - left)) / wide, 0, 100))
const up = (db: number) => middle - perDb * within(db, -26, 24)

export function earGrips(p: Patch, rate: number): Record<'keyLow' | 'keyHigh' | 'bell', Grip> {
  const filters = keyFilters(rate, p, scales)
  const cut = (key: 'keyLow' | 'keyHigh'): Grip => ({
    x: across(p[key]!),
    y: up(filterLevel(filters, scales.hertz(p[key]!), rate)),
    move: ({ x }) => ({ [key]: dialAt(x) }),
  })
  return {
    keyLow: cut('keyLow'),
    keyHigh: cut('keyHigh'),
    // At the height of its own gain. A cut that overlaps it pulls the curve down and not the point.
    bell: {
      x: across(p.bell!),
      y: up(p.bellGain!),
      move: ({ x, y }) => ({ bell: dialAt(x), bellGain: half(within((middle - y) / perDb, -18, 18)) }),
    },
  }
}

/** A column of light for each step of the scale: the loudest bin in it, from -84 dB at the
 * floor to -12 dB at the top. */
function spectrum({ spectrum: bins, rate }: PumpView) {
  if (!bins) return ''
  const bin = (dial: number) => (2 * bins.length * scales.hertz(dial)) / rate
  const step = columns[1]! / 2
  return columns
    .map(dial => {
      let top = -Infinity
      const end = Math.min(bins.length - 1, Math.ceil(bin(dial + step)))
      for (let i = Math.max(1, Math.floor(bin(dial - step))); i <= end; i++) top = Math.max(top, bins[i]!)
      const high = within((top + 84) / 72, 0, 1) * 108
      return `M${across(dial).toFixed(1)} ${height - 12}v${(-high).toFixed(1)}`
    })
    .join('')
}

function ear(state: Face, view: PumpView | undefined) {
  const { patch: p } = state
  const rate = view?.rate ?? state.sampleRate ?? 48000
  const filters = keyFilters(rate, p, scales)
  const curve = columns
    .map(dial => `${across(dial).toFixed(1)} ${up(filterLevel(filters, scales.hertz(dial), rate)).toFixed(1)}`)
    .join('L')
  const grips = earGrips(p, rate)
  return svg`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Sidechain EQ">
    ${[100, 1000, 10000].map(hz => {
      const x = across((100 * Math.log(hz / 20)) / Math.log(1000))
      return svg`<path d="M${x} 6V${height - 12}" stroke=${lights.dark}/>
        <text x=${x} y=${height - 2}>${hertz(hz).replace('.0', '')}</text>`
    })}
    <path d="M${left} ${middle}H${left + wide}" stroke="#ffffff2e"/>
    ${view ? svg`<path d=${spectrum(view)} stroke=${lights.key} stroke-width="2.6" opacity=".3"/>` : null}
    <path class="lit" d="M${curve}" fill="none" stroke=${lights.key} stroke-width="2.2" stroke-linejoin="round"/>
    ${handle(state, grips.keyLow, lights.key)}${handle(state, grips.keyHigh, lights.key)}${handle(state, grips.bell, '#fff')}
  </svg>`
}

// ── The shape of one dip ──────────────────────────────────────────────────
const top = 16
const deep = 2.05
/** Each part has the room that its dial has turned, so the shortest attack can still be held. */
function shape(p: Patch) {
  const shut = left + 14 + 0.62 * p.attack!
  const held = shut + 24 + 0.3 * p.hold!
  return { shut, held, open: held + 24 + 1.02 * p.release!, low: top + deep * p.depth! }
}
/** What is left of a dip halfway through its recovery, where the point that bends it sits. */
const midway = (bend: number) => 0.5 ** scales.power(bend)

export function dipGrips(p: Patch): Record<'attack' | 'hold' | 'bend' | 'release', Grip> {
  const { shut, held, open, low } = shape(p)
  return {
    attack: {
      x: shut,
      y: low,
      move: ({ x, y }) => ({
        attack: half(within((x - left - 14) / 0.62, 0, 100)),
        depth: half(within((y - top) / deep, 0, 48)),
      }),
    },
    hold: {
      x: held,
      y: low,
      move: ({ x }, now) => ({ hold: Math.round(within((x - shape(now).shut - 24) / 0.3, 0, 200)) }),
    },
    bend: {
      x: (held + open) / 2,
      y: top + (low - top) * midway(p.bend!),
      move({ y }, now) {
        // Without a dip there is no curve to bend.
        if (now.depth! < 1) return {}
        const share = within((y - top) / (deep * now.depth!), midway(-100), midway(100))
        const power = Math.log(share) / Math.log(0.5)
        return { bend: Math.round(within((-100 * Math.log(power)) / Math.log(3), -100, 100)) }
      },
    },
    release: {
      x: open,
      y: top,
      move: ({ x }, now) => ({ release: half(within((x - shape(now).held - 24) / 1.02, 0, 100)) }),
    },
  }
}

function dip(state: Face, view: PumpView | undefined) {
  const { patch: p } = state
  const auto = p.auto! >= 0.5
  // In Auto the release is the one that was found, on the same scale as the dial.
  const release = auto && view ? within((100 * Math.log(view.release / 10)) / Math.log(100), 0, 100) : p.release!
  const drawn = { ...p, release }
  const { shut, held, open, low } = shape(drawn)
  const grips = dipGrips(drawn)
  const power = scales.power(p.bend!)
  const start = left + 14
  const steps = Array.from({ length: 25 }, (_, i) => i / 24)
  // An attack closes the same share of what is left in every moment, to 95 % at its end.
  const falling = steps.map(u => {
    const y = top + ((low - top) * Math.expm1(-3 * u)) / Math.expm1(-3)
    return `${(start + (shut - start) * u).toFixed(1)} ${y.toFixed(1)}`
  })
  const rising = steps.map(
    u => `${(held + (open - held) * u).toFixed(1)} ${(top + (low - top) * (1 - u) ** power).toFixed(1)}`,
  )
  const line = `M${left} ${top}H${start}L${falling.join('L')}L${rising.join('L')}H${left + wide}`
  const now = view ? within(view.slices[view.slices.length - 1]!, 0, 48) : 0
  return svg`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Shape of a dip">
    ${[12, 24, 36, 48].map(
      db => svg`<path d="M${left} ${top + deep * db}H${left + wide}" stroke=${lights.dark}/>
        <text x=${left + wide} y=${top + deep * db - 3} text-anchor="end">-${db}</text>`,
    )}
    <path d=${line + 'Z'} fill=${lights.dip} opacity=".2"/>
    ${now > 0.05 ? svg`<rect x=${left} y=${top} width=${wide} height=${deep * now} fill=${lights.dip} opacity=".18"/>` : null}
    <path class="lit" d=${line} fill="none" stroke=${lights.dip} stroke-width="2.4" stroke-linejoin="round"/>
    ${now > 0.05 ? svg`<path class="lit" d="M${left} ${top + deep * now}H${left + wide}" stroke=${lights.out} stroke-width="1.5"/>` : null}
    ${handle(state, grips.bend, lights.out)}${auto ? null : handle(state, grips.release, lights.out)}
    ${handle(state, grips.hold, lights.out)}${handle(state, grips.attack, lights.dip)}
  </svg>`
}

export const face: Draw = state => {
  if (typeof customElements !== 'undefined') registerDipScope()
  const { patch: p, readPatch = () => p, change, running } = state
  const view = running ? readPump(p) : undefined
  const auto = p.auto! >= 0.5
  return html`
    <music-dip-scope class="ph-glass" label="Sidechain, sound and gain reduction" .read=${() => readPump(readPatch())}></music-dip-scope>
    <div class="ph-pair">
      <div class="ph-glass">
        <div class="ph-head">
          <span>Sidechain EQ</span>
          ${keyButton(html, { label: 'Listen to the sidechain', pressed: !!view?.listening, disabled: !view }, 'Listen', () =>
            listenToKey(readPatch(), !readPump(readPatch())?.listening),
          )}
        </div>
        ${ear(state, view)}
      </div>
      <div class="ph-glass">
        <div class="ph-head">
          <span>Envelope</span>
          ${
            auto && view
              ? html`<output>${view.threshold.toFixed(0)} dB · ${Math.round(view.release)} ms</output>`
              : null
          }
          ${keyButton(html, { label: 'Auto', pressed: auto }, 'Auto', () => change({ auto: auto ? 0 : 1 }))}
        </div>
        ${dip(state, view)}
      </div>
    </div>`
}

/** A rack unit of black anodized metal: three displays under glass, knobs with a ring of
 * lights, the company's logo lit from behind, and a strip of tape with the name on it. */
export const surface: Surface = p => html`
  <style>
    article:has(> .ph-rack) { padding:0;border:1px solid #000;border-radius:3px;background:#0d1013 }
    article:has(> .ph-rack) > .casting { display:none }
    article .ph-rack { --hull:#0d1013;--accent:#ff8a3d;--light:#e8f6ff;--seam:#39424a;--corner:3px;
      --letter:system-ui,sans-serif;--legend:600 11px var(--letter);position:relative;
      display:grid;grid-template-columns:minmax(0,1fr);gap:10px;padding:12px 34px 14px;border-radius:2px;
      background:repeating-linear-gradient(#ffffff05 0 1px,transparent 1px 3px),linear-gradient(175deg,#23292e,#101417 38%,#0b0e10);
      box-shadow:inset 0 1px #ffffff3d,inset 0 -1px #000 }
    /* The ears that screw into the rack, each with two slots. */
    article .ph-rack::before,article .ph-rack::after { content:'';position:absolute;inset:0 auto 0 0;width:23px;
      background:radial-gradient(7px 4.5px at 50% 24px,#000 92%,#ffffff2e 96%,transparent),
        radial-gradient(7px 4.5px at 50% calc(100% - 24px),#000 92%,#ffffff2e 96%,transparent);
      box-shadow:1px 0 #000,2px 0 #ffffff14 }
    article .ph-rack::after { inset:0 0 0 auto;box-shadow:-1px 0 #000,-2px 0 #ffffff14 }
    article .ph-top { display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px }
    article .ph-top tape-label { flex:none;transform:rotate(-1.4deg) }
    article .ph-top .connections { flex:0 1 230px;--accent:#4ff0dc;--light:#d4fff8;--seam:#2c6a63 }
    article .ph-top .waterfall-logo { width:clamp(128px,23cqi,196px);margin-left:auto;
      filter:drop-shadow(0 0 7px #4ff0dc59) }
    article .ph-glass { min-width:0;border-radius:3px;
      background:linear-gradient(172deg,#ffffff14,#ffffff05 26%,transparent 27%),#050709;
      box-shadow:inset 0 0 0 1px #ffffff1f,inset 0 3px 10px #000,0 1px #ffffff1f }
    article .ph-pair { display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:10px;margin-top:10px }
    article .ph-pair > div { padding:5px 8px 4px }
    article .ph-head { display:flex;align-items:center;gap:8px;min-height:30px;font:var(--legend);color:#ffffff99 }
    article .ph-head > span { margin-right:auto }
    article .ph-head output { color:var(--accent);font-variant-numeric:tabular-nums }
    article .ph-head :is(button, music-key) { min-height:26px;padding:3px 11px;font:var(--legend);border-radius:3px;
      border-color:#39424a;background:#12161a;color:var(--light) }
    article .ph-head :is(button, music-key)[aria-pressed=true] { color:#0b0d10;background:var(--accent);
      border-color:transparent;box-shadow:0 0 12px color-mix(in srgb,var(--accent) 65%,transparent) }
    article .ph-pair > div:first-child { --accent:#4ff0dc }
    article .ph-pair svg { display:block;width:100%;height:auto;touch-action:pan-y }
    article .ph-pair text { font:500 9px system-ui,sans-serif;fill:#ffffff70;text-anchor:middle }
    article .ph-pair text[text-anchor=end] { text-anchor:end }
    article .ph-pair .lit { filter:drop-shadow(0 0 4px currentColor) }
    article .ph-pair > div:first-child svg { color:#4ff0dc }
    article .ph-pair > div:last-child svg { color:#ff8a3d }
    article .ph-pair .grip { cursor:grab;touch-action:none }
    article .ph-pair .grip:active { cursor:grabbing }
    article .ph-bench { display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:10px }
    article .ph-bench > div { min-width:0;display:grid;align-content:start;gap:8px;padding:10px 4px 0;border-top:1px solid #ffffff24 }
    article .ph-ear { --accent:#4ff0dc;--light:#d4fff8 }
    article .ph-rack .cluster[data-style=dial] { grid-template-columns:repeat(auto-fit,minmax(70px,1fr)) }
    article .ph-rack .cluster[data-style=dial] label { justify-items:center;text-align:center }
    article .ph-rack .cluster[data-style=dial] label > span { display:grid;justify-items:center;gap:1px;font:var(--legend);color:#ffffffb3 }
    article .ph-rack .channel output { color:var(--accent);font:600 12px var(--letter);font-variant-numeric:tabular-nums }
    /* Twenty-eight lights around a plain black cap with one white line. */
    article .ph-rack .rotor { width:54px;height:54px;background:radial-gradient(circle,#0d1013 60%,transparent 62%),
      repeating-conic-gradient(from 220deg,#0d1013 0 3deg,transparent 3deg 10deg),
      conic-gradient(from 220deg,var(--accent) var(--travel),#2b333a var(--travel) 280deg,transparent 281deg) }
    article .ph-rack .rotor::before { inset:8px;background:linear-gradient(155deg,#49525a,#14181c 62%);
      box-shadow:0 4px 7px #000d,inset 0 1px #ffffff42 }
    article .ph-rack .rotor::after { inset:10px;box-shadow:none;
      background:linear-gradient(#fff,#fff) 50% 2px/2px 10px no-repeat,linear-gradient(#20262b,#14181c) }
    @container (max-width:440px) {
      article .ph-rack { padding:10px 10px 12px }
      article .ph-rack::before,article .ph-rack::after { display:none }
      article .ph-top .waterfall-logo { margin-left:0 }
    }
  </style>
  <section class="ph-rack">
    <div class="ph-top"><tape-label text="PUMP" .scale=${1.7}></tape-label>${p.inlet}${p.power}${waterfallLogo}</div>
    ${p.notice}
    ${p.art}
    <div class="ph-bench">
      <div class="ph-ear" role="group" aria-label="Sidechain">
        ${p.dials('keyGain keyLow keyHigh bell bellGain bellWidth', 'dial')}
      </div>
      <div role="group" aria-label="Compressor">
        ${p.dials('threshold ratio knee depth attack hold release bend', 'dial')}
      </div>
    </div>
    ${p.dials('circuit ahead color output $level')}
    ${p.programs}
  </section>`
