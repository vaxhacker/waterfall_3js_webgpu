import { choiceMenu } from '@waterfallmusic/sdk/choice'
import type { Dial, Face, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'

const bands = Array.from({ length: 16 }, (_, i) => i)
const scales = [
  [0, 3, 5, 7, 10],
  [0, 2, 4, 7, 9],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 1, 3, 5, 7, 8, 10],
  [0, 4, 7, 11],
  [0, 2, 4, 6, 8, 10],
]
const modes = ['Off', 'Repeat', 'Once', 'Rise']
const periods = [0.5, 1, 1.5, 2, 3, 4, 6, 8]
const clocks = ['1/32', '1/16', '3/32', '1/8', '3/16', '1/4', '3/8', '1/2']
const cyan = '#64e6ef'
const gold = '#f8ba74'
const clamp = (x: number) => Math.max(0, Math.min(1, x))

function dial(key: string, label: string, min: number, max: number, value: number, unit = ''): Dial {
  return { key, label, min, max, step: 1, value, unit }
}

const dials: Dial[] = [
  { ...dial('threshold', 'Threshold', 0, 100, 58, '%'), hidden: true },
  dial('surge', 'Trigger turns', -4, 4, 1, '/loop'),
  dial('drift', 'Pitch turns', -4, 4, -1, '/loop'),
  dial('rise', 'Trigger phase', 0, 359, 22, '°'),
  dial('shift', 'Pitch phase', 0, 359, 88, '°'),
  dial('ripple', 'Ripple', 0, 100, 32, '%'),
  dial('fold', 'Pitch folds', 1, 7, 2),
  dial('root', 'Base note', 24, 84, 48),
  {
    ...dial('scale', 'Scale', 0, 5, 0),
    choices: ['Minor five', 'Major five', 'Dorian', 'Phrygian', 'Major 7', 'Whole tone'],
  },
  dial('octaves', 'Octaves', 1, 3, 2),
  dial('spread', 'Range overlap', 0, 100, 67, '%'),
  dial('color', 'Scale color', 0, 100, 84, '%'),
  dial('soft', 'Quiet velocity', 1, 127, 45),
  dial('loud', 'Peak velocity', 1, 127, 110),
  dial('bend', 'Accent curve', 0, 100, 56, '%'),
  dial('duration', 'Max gate', 1, 16, 3, ' steps'),
  { ...dial('hold', 'Release', 0, 1, 0), choices: ['Wave height', 'Next in band'] },
  dial('voices', 'Voices', 1, 8, 3),
  ...bands.flatMap(i => [
    { ...dial('mode' + i, 'Band ' + (i + 1), 0, 3, i % 4 === 0 ? 1 : 0), hidden: true },
    { ...dial('clock' + i, 'Clock ' + (i + 1), 0, 7, [3, 1, 3, 5, 4, 1, 3, 4][i % 8]!), hidden: true },
  ]),
]
const base = Object.fromEntries(dials.map(d => [d.key, d.value]))
function preset(name: string, pattern: string, patch: Patch) {
  const modes = Object.fromEntries(bands.map(i => ['mode' + i, Number(pattern[i])]))
  return { name, patch: { ...base, ...modes, ...patch } }
}

// The two surfaces wrap at the loop seam. A zero turn count leaves that surface stationary.
function level(p: Patch, i: number, phase: number, pitch: boolean) {
  const theta = (pitch ? phase * p.drift! + p.shift! / 360 : phase * p.surge! + p.rise! / 360) * Math.PI * 2
  const x = (i / 16) * Math.PI * 2
  const angle = theta + x * (pitch ? p.fold! : 1)
  const r = p.ripple! * 0.006
  return 0.5 + 0.5 * ((1 - r) * Math.sin(angle) + r * Math.sin(x * 3 - theta * 2 + Math.sin(angle)))
}

function degree(p: Patch, i: number, wave: number) {
  const scale = scales[p.scale!]!
  const overlap = p.spread! / 100
  const position = (wave * overlap + ((i + wave) / 16) * (1 - overlap)) * p.octaves!
  const octave = Math.min(Math.floor(position), p.octaves! - 1)
  // Shrink non-root regions towards the top of each octave, preserving their ordering.
  const color = p.color! / 100
  const bin = color ? Math.floor((1 - (1 - position + octave) / color) * scale.length) : 0
  return p.root! + octave * 12 + scale[Math.min(scale.length - 1, Math.max(0, bin))]!
}

interface Candidate extends Hit {
  band: number
}

function generate(p: Patch, length: number): Hit[] {
  const candidates: Candidate[] = []
  const floor = p.threshold! / 100
  const resolution = 32
  const low = Math.min(p.soft!, p.loud!)
  const range = Math.abs(p.loud! - p.soft!)
  for (const i of bands) {
    const mode = p['mode' + i]!
    if (!mode) continue
    const clock = periods[p['clock' + i]!]! * resolution
    let open = false
    let struck = false
    for (let n = 0; n < length * resolution; n++) {
      if (mode === 1 && n % clock) continue
      const at = n / resolution
      const a = level(p, i, at / length, false)
      const rising = !open && a > floor
      open = a > floor
      if (!open) {
        struck = false
        continue
      }
      if (mode === 3 ? !rising : n % clock !== 0 || (mode === 2 && struck)) continue
      struck = true
      const b = level(p, i, at / length, true)
      const power = clamp((a - floor) / (1 - floor)) ** (2 ** (1 - p.bend! / 50))
      const gate = p.hold ? length : Math.max(0.125, (a + b) * 0.5 * p.duration!)
      candidates.push({
        at,
        band: i,
        note: degree(p, i, b),
        velocity: Math.round(low + range * power),
        length: Math.min(length - at, gate),
      })
    }
  }
  // Resolve simultaneous pitches strongest first. Release the oldest voice at capacity.
  candidates.sort((a, b) => a.at - b.at || b.velocity - a.velocity)
  const active: Candidate[] = []
  const notes: Candidate[] = []
  for (const hit of candidates) {
    for (let j = active.length - 1; j >= 0; j--) {
      const old = active[j]!
      if (old.at + old.length <= hit.at) active.splice(j, 1)
    }
    if (active.some(old => old.at === hit.at && old.note === hit.note)) continue
    if (active.length >= p.voices! && active[0]!.at === hit.at) continue
    for (let j = active.length - 1; j >= 0; j--) {
      const old = active[j]!
      if (old.note === hit.note || (p.hold && old.band === hit.band)) {
        old.length = hit.at - old.at
        active.splice(j, 1)
      }
    }
    if (active.length >= p.voices!) {
      const old = active.shift()!
      old.length = hit.at - old.at
    }
    active.push(hit)
    notes.push(hit)
  }
  return notes.map(({ at, note, velocity, length }) => ({ at, note, velocity, length }))
}

function face({ html, svg, patch: p, tick, length, notes, change }: Face) {
  const t = Math.max(0, tick) % length
  const gate = p.threshold! / 100
  const actives = bands.filter(i => p['mode' + i])
  const x = (i: number) => 18 + i * 36
  const y = (i: number, pitch: boolean) => (pitch ? 175 : 92) - level(p, i, t / length, pitch) * 70
  const line = (pitch: boolean) => bands.map(i => x(i) + ',' + y(i, pitch)).join(' ')
  const rotate = () =>
    change(
      Object.fromEntries(
        bands.flatMap(i => [
          ['mode' + i, p['mode' + ((i + 15) % 16)]!],
          ['clock' + i, p['clock' + ((i + 15) % 16)]!],
        ]),
      ),
    )
  return html`
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12px">
      <span style="color:${cyan}">● Trigger</span><span style="color:${gold}">◆ Pitch</span>
      <span style="margin-left:auto;font-variant-numeric:tabular-nums">${actives.length} bands · ${notes.length} notes</span>
    </div>
    <svg viewBox="0 0 576 224" role="img" aria-label="Trigger and pitch waves by band, with generated notes below" style="display:block;width:100%;background:#0d1419;border-radius:7px;margin:6px 0">
      <rect y="22" width="576" height=${70 * (1 - gate)} fill="#164b50" opacity=".43" />
      ${bands.map(i => svg`<path d="M${i * 36} 10v173" stroke="#23313b"/>`)}
      ${Array.from(
        { length: p.octaves! + 1 },
        (_, i) => svg`
        <path d="M0 ${105 + (i * 70) / p.octaves!}h576" stroke="#553e32" stroke-dasharray="4 5" />`,
      )}
      <path d="M0 ${92 - gate * 70}h576" stroke="#97d5db" stroke-dasharray="7 3"/>
      <polyline points=${line(false)} stroke=${cyan} opacity=".4" fill="none"/>
      <polyline points=${line(true)} stroke=${gold} opacity=".42" fill="none"/>
      ${bands.map(i => {
        const hot = p['mode' + i] && level(p, i, t / length, false) > gate
        return svg`<g opacity=${p['mode' + i] ? 1 : 0.42}>
          <line x1=${x(i)} x2=${x(i)} y1=${y(i, false)} y2=${92 - gate * 70}
            stroke=${cyan} stroke-width="8" stroke-linecap="round" opacity=${hot ? 0.44 : 0.06}/>
          <circle cx=${x(i)} cy=${y(i, false)} r=${hot ? 7 : 5} fill=${hot ? cyan : '#0d1419'} stroke=${cyan} stroke-width="2.5"/>
          <path d="M${x(i)} ${y(i, true) - 6}l6 6-6 6-6-6Z" fill=${p['mode' + i] ? gold : '#121d21'} stroke=${gold} stroke-width="2"/>
        </g>`
      })}
      <rect y="188" width="576" height="36" fill="#1c2830"/>
      ${notes.map(
        n => svg`<rect x=${(n.at * 576) / length} width=${Math.max(1, (n.length * 576) / length - 1)}
        y=${219 - ((n.note - p.root!) * 27) / (12 * p.octaves!)} height="3.5" rx="1.5"
        fill=${n.at <= t && n.at + n.length > t ? '#fff' : gold} opacity=${0.4 + n.velocity / 212}/>`,
      )}
      <path d="M${(t * 576) / length} 186v38" stroke=${cyan} stroke-width="2"/>
    </svg>
    <div style="display:flex;align-items:center;gap:7px;font-size:12px;flex-wrap:wrap">
      <label style="display:flex;align-items:center;gap:5px;flex:4 1 190px;font-variant-numeric:tabular-nums">
        Threshold <input type="range" min="0" max="100" .value=${String(p.threshold)} style="min-width:50px;flex:1;width:70px;height:32px;margin:0;accent-color:${cyan}"
          @input=${(e: Event) => change({ threshold: (e.target as HTMLInputElement).valueAsNumber })}/>
        ${p.threshold}%
      </label>
      <div style="display:flex;flex:1 0 150px;gap:6px">
        <button type="button" style="flex:3;padding-inline:4px" @click=${rotate}>Shift bands</button>
        <button type="button" style="flex:2;padding-inline:4px" @click=${() => change(Object.fromEntries(bands.map(i => ['mode' + i, actives.length ? 0 : 1])))}>
          ${actives.length ? 'Clear' : 'All on'}
        </button>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">
      ${[0, 4, 8, 12].map(
        start => html`
        <div style="flex:1 1 220px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px">
          ${bands.slice(start, start + 4).map(i => {
            const key = 'mode' + i
            const mode = p[key]!
            const next = (mode + 1) % modes.length
            const clock = 'clock' + i
            return html`<div style="display:grid;min-width:0;gap:2px">
              <button type="button" title="Band ${i + 1} · switch to ${modes[next]}" aria-label="Band ${i + 1}, ${modes[mode]}. Change to ${modes[next]}"
                style="padding:4px 0;min-width:0;font-size:12px;line-height:1.25;background:${mode ? '#113b41' : '#202730'};color:${mode ? cyan : '#adbac7'};border-color:${mode ? '#338c91' : '#33414c'}"
                @click=${() => change({ [key]: next })}>${i + 1}<br/>${modes[mode]}</button>
              ${choiceMenu(
                html,
                {
                  label: `Band ${i + 1} interval`,
                  style:
                    'font:inherit;font-size:12px;min-width:0;width:100%;padding-inline:3px;color:#ebeff3;background:#222d36;border:1px solid #46535f;border-radius:4px',
                  disabled: mode === 3,
                  choices: clocks.map(name => (mode === 3 ? 'Edge' : name)),
                },
                p[clock]!,
                n => change({ [clock]: n }),
              )}
            </div>`
          })}
        </div>`,
      )}
    </div>
    <div style="font-size:12px;line-height:1.4;color:#bccad2;margin-top:6px">
      ${
        notes.length
          ? `${actives.filter(i => p['mode' + i] === 1).length} repeat · ${actives.filter(i => p['mode' + i] === 2).length} once · ${actives.filter(i => p['mode' + i] === 3).length} rise`
          : actives.length
            ? 'No hits at this threshold and phase'
            : 'All bands off'
      }
    </div>`
}

export const generator: Generator = {
  id: 'rill',
  title: 'Rill Tide',
  accent: cyan,
  help: 'Two looping waves shape attacks and pitch across sixteen independent bands.',
  dials,
  presets: [
    preset('Skipping stones', '1000100010001000', {}),
    preset('Estuary glass', '0200300200030020', {
      drift: 2,
      fold: 3,
      scale: 4,
      color: 66,
      hold: 1,
      rise: 210,
      ripple: 61,
      voices: 4,
    }),
    preset('Undercurrent', '0010000000000100', {
      root: 36,
      octaves: 1,
      scale: 3,
      clock2: 1,
      clock13: 4,
      voices: 1,
      duration: 1,
      color: 40,
      threshold: 31,
      surge: -2,
    }),
    preset('Spray', '3030303030303030', {
      root: 60,
      surge: 3,
      fold: 5,
      ripple: 74,
      duration: 1,
      scale: 1,
      soft: 67,
      threshold: 67,
    }),
  ],
  generate,
  face,
}
