import type { Device, Dial, Face, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const modes = [
  { name: 'Chromatic', steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
  { name: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
  { name: 'Minor', steps: [0, 2, 3, 5, 7, 8, 10] },
  { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Pentatonic', steps: [0, 2, 4, 7, 9] },
]
const forms = [
  { name: 'Silent', tones: [] },
  { name: 'Major', tones: [0, 4, 7] },
  { name: 'Minor', tones: [0, 3, 7] },
  { name: 'Open fifth', tones: [0, 7] },
  { name: 'Sus 2', tones: [0, 2, 7] },
  { name: 'Sus 4', tones: [0, 5, 7] },
  { name: 'Major 7', tones: [0, 4, 7, 11] },
  { name: 'Minor 7', tones: [0, 3, 7, 10] },
  { name: 'Seventh', tones: [0, 4, 7, 10] },
  { name: 'Diminished', tones: [0, 3, 6] },
  { name: 'Augmented', tones: [0, 4, 8] },
  { name: 'Sixth', tones: [0, 4, 7, 9] },
  { name: 'Minor 6', tones: [0, 3, 7, 9] },
  { name: 'Add 9', tones: [0, 4, 7, 14] },
  { name: 'Minor 9', tones: [0, 3, 7, 10, 14] },
  { name: 'Quartal', tones: [0, 5, 10, 15] },
  { name: 'Cut A', tones: [] },
  { name: 'Cut B', tones: [] },
]
const slots = [1, 2, 3, 4]
const cuts = ['cutA', 'cutB']
const colors = ['#fbbd78', '#c6b0ff', '#81dfda', '#ffa4bc']
const num = (key: string, label: string, min: number, max: number, value: number, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  value,
  unit,
  step: 1,
})
const menu = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...num(key, label, 0, choices.length - 1, value),
  choices,
})
const dials: Dial[] = [
  menu('key', 'Key', names),
  menu(
    'mode',
    'Root scale',
    modes.map(m => m.name),
  ),
  num('velocity', 'Velocity', 1, 127, 91),
  num('spread', 'Roll', -70, 70, 9, '%'),
  ...slots.flatMap(i => [
    menu(
      'form' + i,
      'Chord ' + i,
      forms.map(f => f.name),
      [14, 5, 6, 0][i - 1]!,
    ),
    num('root' + i, 'Root ' + i, 0, 127, [50, 57, 53, 55][i - 1]!),
    num('invert' + i, 'Inversion ' + i, -5, 5, [0, -1, 1, 0][i - 1]!),
    num('width' + i, 'Width ' + i, 1, 8, [2, 1, 1, 1][i - 1]!, 'parts'),
    num('duration' + i, 'Length ' + i, 1, 16, 7, '/8'),
    num('offset' + i, 'Offset ' + i, -7, 7, 0, '/8'),
  ]),
  num('cutA', 'Cut A bits', 0, 2047, 578),
  num('cutB', 'Cut B bits', 0, 2047, 324),
]
function read(values: Patch): Patch {
  const out: Patch = {}
  for (const d of dials) {
    const v = values[d.key]
    out[d.key] =
      v !== undefined && Number.isFinite(v) ? Math.min(d.max, Math.max(d.min, Math.round(v))) : d.value
  }
  return out
}
function label(n: number) {
  return names[n % 12]! + (Math.floor(n / 12) - 1)
}
function rootFor(p: Patch, index: number) {
  const requested = p['root' + index]!
  const mode = modes[p.mode!]!
  // Resolve to the closest in-range scale root, preferring the lower on a tie.
  for (let k = 0; k < 12; k++) {
    for (const key of [requested - k, requested + k]) {
      if (key >= 0 && key <= 127 && mode.steps.includes((key + 12 - p.key!) % 12)) return key
    }
  }
  return requested
}
function voice(p: Patch, i: number) {
  const form = p['form' + i]!
  const cut = cuts[form - 16]
  const offsets = cut
    ? [0, ...Array.from({ length: 11 }, (_, j) => j + 1).filter(n => p[cut]! & (1 << (n - 1)))]
    : forms[form]!.tones
  const base = rootFor(p, i)
  const notes = offsets.map(n => n + base)
  const inversion = p['invert' + i]!
  // Rotate individual voices beyond the outside note even for open extensions.
  for (let k = 0; k < Math.abs(inversion) && notes.length; k++) {
    if (inversion > 0) {
      const low = notes.shift()!
      const top = notes.at(-1) ?? low
      notes.push(low + 12 * (1 + Math.floor((top - low) / 12)))
    } else {
      const high = notes.pop()!
      const bottom = notes[0] ?? high
      notes.unshift(high - 12 * (1 + Math.floor((high - bottom) / 12)))
    }
  }
  return { base, form, notes: notes.filter(n => n >= 0 && n <= 127) }
}
function layout(p: Patch, length: number) {
  const parts = slots.reduce((sum, i) => sum + (p['form' + i] ? p['width' + i]! : 0), 0)
  let start = 0
  return slots.map(i => {
    const chord = voice(p, i)
    const width = chord.form ? (length * p['width' + i]!) / Math.max(1, parts) : 0
    const onset = start + (width * p['offset' + i]!) / 8
    const at = Math.max(0, onset)
    const end = Math.min(length, onset + (width * p['duration' + i]!) / 8)
    start += width
    const events: Hit[] = []
    if (end > at) {
      const ordered = p.spread! < 0 ? [...chord.notes].reverse() : chord.notes
      ordered.forEach((note, index) => {
        const roll = ((index / Math.max(1, ordered.length - 1)) * Math.abs(p.spread!)) / 100
        const when = at + (end - at) * roll
        events.push({ at: when, length: end - when, note, velocity: p.velocity! })
      })
    }
    return { ...chord, at, end, events }
  })
}
function process(values: Patch, score: Score) {
  const p = read(values)
  const notes = layout(p, score.length).flatMap(card => card.events)
  // Same-key overlaps remain separate paired events, preserving each card's duration.
  return { notes: notes.sort((a, b) => a.at - b.at) }
}
function face({ html, svg, change, tick, patch, length }: Face) {
  const p = read(patch)
  const cards = layout(p, length)
  const events = cards.flatMap(card => card.events)
  const pitches = events.map(note => note.note)
  const bottom = pitches.length ? Math.min(...pitches) : 48
  const top = pitches.length ? Math.max(...pitches) : 72
  const y = (n: number) => 48 - ((n - (bottom + top) / 2) * 80) / Math.max(16, top - bottom)
  const sounding = (h: Hit) => h.at <= tick && tick < h.at + h.length
  const grid = Array.from({ length: 17 }, (_, i) => i)
  const blocks = Array.from({ length: 13 }, (_, i) => i)
  return html`<section class="pillarchord" aria-label="Chord arcade">
  <style>
    .unit[data-model="pillarchord"] .art{--pc-bronze:linear-gradient(#ffdf98,#af793a 18%,#6a4727 64%,#e4b574);--pc-inlay:linear-gradient(95deg,#40231f,#6e3930 32%,#50251d 75%,#381d1c)}
    .pillarchord{position:relative;container-type:inline-size;padding:10px;min-width:0;
      background:repeating-linear-gradient(87deg,#30100f21 0 1px,transparent 2px 6px,#ffcaaf0c 7px 8px,transparent 8px 12px),var(--pc-inlay);
      color:#f6ead2;border-radius:6px;border:1px solid #cfa476;box-shadow:inset 0 0 0 3px #210f0d,inset 0 0 0 4px #b6824a,inset 0 0 15px 5px #1d0c09,0 3px 5px #0009;
      font:600 12px/1.35 Arial,sans-serif}
    .pillarchord *{box-sizing:border-box;min-width:0}
    .pillarchord .pc-bezel{padding:5px;background:var(--pc-bronze);border:1px solid #160f0c;border-radius:5px;box-shadow:0 2px 3px #12080ac9}
    .pillarchord .pc-screen{overflow:hidden;border:1px solid #1b130b;padding:5px 5px 0;border-radius:2px;background:linear-gradient(115deg,#d7f8ee0a 0 36%,transparent 37% 71%,#fff7e909 72%),#0c1d21;box-shadow:inset 0 4px 6px #000c}
    .pillarchord .pc-head{display:flex;justify-content:space-between;align-items:center;color:#c2d9d4;font:700 11px/1.2 monospace;letter-spacing:.05em;gap:5px;flex-wrap:wrap;padding:1px 4px 5px;text-transform:uppercase}
    .pillarchord .pc-head span:first-child{color:#f6dea5}
    .pillarchord .pc-score{display:block;height:clamp(76px,12cqi,113px);width:100%;border-top:1px solid #365253}
    .pillarchord .pc-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:9px}
    .pillarchord .pc-bay{position:relative;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto 1fr auto;gap:5px;align-items:center;padding:6px 6px 8px;
      background:linear-gradient(90deg,#110b09a6,transparent 8% 92%,#180907aa),repeating-linear-gradient(92deg,#ffffff04 0 1px,transparent 1px 3px),linear-gradient(#67362a,#341919);
      border:1px solid #a9764b;border-radius:4px;box-shadow:0 2px 4px #0e0303,inset 0 1px #ca9965;text-align:center}
    .pillarchord .pc-bay[data-now]{border-color:var(--pc-ink);box-shadow:0 2px 5px #0e0303,inset 0 0 12px #ffbd672c}
    .pillarchord .pc-chord{display:flex;align-items:center;justify-content:center;gap:6px;font:700 18px/1.15 Georgia,serif;letter-spacing:.035em;color:var(--pc-ink);text-shadow:0 2px #130907}
    .pillarchord .pc-chord i{width:9px;height:9px;border-radius:50%;background:radial-gradient(circle at 38% 24%,#896863,#482823 42%,#201312);box-shadow:0 0 0 1px #120707,0 1px 0 1px #dbab70}
    .pillarchord .pc-bay[data-now] .pc-chord i{background:radial-gradient(circle at 39% 27%,white,var(--pc-ink) 56%,#604331);box-shadow:0 0 0 1px #21130c,0 0 9px var(--pc-ink)}
    .pillarchord .pc-cove{position:relative;isolation:isolate;margin:auto;width:min(100%,200px);aspect-ratio:180/137;overflow:hidden;border-radius:50% 50% 2px 2px/58% 58% 2px 2px;
      background:linear-gradient(#130f1599,#18151150 48%,#0a111bd1),var(--cascade) var(--pc-photo) 60%/cover;
      box-shadow:0 -1px #160b08,0 2px 2px #c09252,inset 0 0 16px 6px #17110d}
    .pillarchord .pc-cove svg{position:absolute;inset:0;display:block;width:100%;height:100%}
    .pillarchord .pc-hint{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:3px;color:#e7cbae;line-height:16px;min-height:34px;overflow-wrap:anywhere}
    .pillarchord .pc-hint b{font:700 11px/1.5 monospace;min-width:21px;color:#e4d2b4;padding:1px 2px;background:#160f10;border-radius:3px;box-shadow:0 1px #9b6644,inset 0 1px 2px #000}
    .pillarchord .pc-hint b[data-tone]{color:var(--pc-ink);text-shadow:0 0 6px var(--pc-ink)}
    .pillarchord .pc-stops{display:grid;align-self:end;gap:5px}
    .pillarchord button{cursor:pointer;touch-action:manipulation;min-height:44px;min-width:0;padding:4px;white-space:normal;overflow-wrap:anywhere;
      border:1px solid #261510;border-radius:4px;text-shadow:0 1px #100505;color:#f5e2cc;background:linear-gradient(#5b433a,#302020 56%,#372524);
      box-shadow:inset 0 1px #a0765e,inset 0 -2px #261412,0 2px 2px #100806cc;font:700 12px/1.22 Arial,sans-serif}
    .pillarchord button:hover{filter:brightness(1.16)}
    .pillarchord button:focus-visible{outline:2px solid white;outline-offset:1px}
    .pillarchord button:active{transform:translateY(1px)}
    .pillarchord .pc-form{color:#382218;text-shadow:0 1px #fff9df;background:linear-gradient(#fffae3 0,#ecdab6 58%,#fff3d2 90%,#b8996b 91%);box-shadow:0 2px 3px #0f0504,inset 0 0 0 1px #fffddc99;letter-spacing:.01em}
    .pillarchord .pc-cut{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:stretch;gap:4px;padding:6px;background:#220e0f;border-radius:4px;margin-top:8px;border:1px solid #975b3f}
    .pillarchord .pc-cut strong{align-self:center;text-align:center;font:italic bold 15px Georgia,serif;color:#ffd8a4}
    .pillarchord button[aria-pressed=true]{background:linear-gradient(#cd8d41,#ffdf9b 70%);color:#392716;text-shadow:none;box-shadow:inset 0 2px 4px #784729,0 0 6px #edb94b66}
    @container(min-width:510px){
      .pillarchord .pc-cards{grid-template-columns:repeat(4,minmax(0,1fr))}
      .pillarchord .pc-cut{grid-template-columns:repeat(6,minmax(0,1fr))}
    }
    @container(min-width:760px){
      .pillarchord .pc-stops{grid-template-columns:minmax(0,1fr) minmax(64px,.72fr)}
      .pillarchord .pc-cut{grid-template-columns:repeat(12,minmax(0,1fr))}
      .pillarchord .pc-bay{padding:10px}
    }
    @container(max-width:285px){
      .pillarchord .pc-cards{gap:4px}
      .pillarchord .pc-head{letter-spacing:0;font-size:10px}
      .pillarchord .pc-bay{padding:5px 3px}
      .pillarchord .pc-chord{font-size:16px}
    }
    @container(max-width:200px){.pillarchord .pc-cards{grid-template-columns:1fr}}
  </style>
  <div class="pc-bezel"><div class="pc-screen">
   <div class="pc-head"><span>${names[p.key!]!} · ${modes[p.mode!]!.name}</span><span>${events.length} notes</span></div>
   <svg class="pc-score" role="img" aria-label="Voicings and durations" viewBox="0 0 480 96" preserveAspectRatio="none">
    ${grid.map(j => svg`<path d=${'M' + 30 * j + ' 0V96'} stroke=${j % 4 ? '#283d40' : '#59716a'} stroke-width=".75"/>`)}
    ${grid.map(j => svg`<path d=${'M0 ' + 6 * j + 'H480'} stroke="#314548" stroke-width=".5" opacity=".65"/>`)}
    ${cards.map(
      (card, i) =>
        svg`<g fill=${colors[i]}>${card.events.map(
          h => svg`<g transform=${'translate(' + (480 * h.at) / length + ' ' + y(h.note) + ')'}>
      <rect y="-2" width=${(480 * h.length) / length} height="4" opacity=${sounding(h) ? 1 : 0.78} rx=".9"/>
      <rect y="-2.7" width="1.8" height="5.4" fill="#fff9e0"/>
    </g>`,
        )}</g>`,
    )}
    ${tick >= 0 ? svg`<path d=${'M' + (480 * tick) / length + ' 0V96'} stroke="#fff8d9" stroke-width="1.35"/>` : null}
   </svg>
  </div></div>
  <div class="pc-cards">${cards.map(({ notes, events: tones, at, end, form, base }, j) => {
    const i = j + 1
    const key = 'form' + i
    const shift = (step: number) =>
      change({ [key]: 1 + ((form - 1 + step + forms.length - 1) % (forms.length - 1)) })
    const keys = notes.map(label).join(' ')
    const lit = (note: number) => tones.some(h => h.note === note && sounding(h))
    return html`<div class="pc-bay" style=${'--pc-ink:' + colors[j] + ';--pc-photo:' + (j * 28 + 8) + '%'} ?data-now=${tones.some(sounding)}>
      <div class="pc-chord"><i></i>${i} · ${label(base)}</div>
      <div class="pc-cove"><svg aria-hidden="true" viewBox="0 0 180 137">
        <path d="M5 130V84A85 78 0 0 1 175 84V130" fill="none" stroke="#2e1a11" stroke-width="10"/>
        <path d="M5 130V84A85 78 0 0 1 175 84V130" fill="none" stroke="#cda570" stroke-width="6"/>
        <path d="M12 130V85A78 72 0 0 1 168 85V130" fill="none" stroke="#ffe5a6" stroke-width="1.2"/>
        ${blocks.map(k => svg`<path transform=${'rotate(' + (k - 6) * 13 + ' 90 88)'} d="M90 4v9" stroke="#3c2517" stroke-width="1.5"/>`)}
        <path d="M79 4L101 4L97 20H83Z" stroke="#412710" stroke-width="2" fill="#e5bc81"/>
        <path d="M90 6L95 11L90 16L85 11Z" fill=${colors[j]}/>
        ${notes.map((n, k) => {
          const pitchStep = 142 / notes.length
          const width = Math.min(24, pitchStep * 0.83)
          const x = 19 + pitchStep * (k + 0.5) - width / 2
          const capacity = 106 - Math.abs(x + width / 2 - 90) * 0.59
          const h = Math.min(capacity, 25 + (n - notes[0]!) * 2.8)
          const active = lit(n)
          return svg`<g transform=${'translate(' + x + ' ' + (125 - h) + ')'}>
            <rect x="-1" y="-2" width=${width + 3} height=${h + 5} rx="3" fill="#160e0b"/>
            <rect width=${width} height=${h} fill=${colors[j]} opacity=${active ? 1 : 0.7}/>
            <rect width=${width * 0.16} height=${h} fill="#1c1012" opacity=".36"/>
            <rect x=${width * 0.29} width=${width * 0.18} height=${h} fill="#fffbee" opacity=".7"/>
            <rect x=${width * 0.74} width=${width * 0.22} height=${h} fill="#281a14" opacity=".45"/>
            <rect x="-1" y="-2" width=${width + 2} height="4" rx="1" fill="#edcc91"/>
            <path d=${'M1 ' + (h - 17) + ' l' + (width / 2 - 1) + ' -4 l' + (width / 2 - 1) + ' 4 v5 H1Z'} fill="#1c1110"/>
            <rect x="1" y=${h - 13} width=${width - 2} height="2" fill=${active ? '#fffcdc' : '#dab986'}/>
          </g>`
        })}
        <path d="M3 126H177V134H3Z" fill="#412715"/><path d="M3 126H177M3 132H177" stroke="#ffdb9d" stroke-width="2"/>
      </svg></div>
      <span class="pc-hint">${!form ? 'Vacant' : !notes.length ? 'Out of range' : end <= at ? 'Outside loop' : notes.map(n => html`<b ?data-tone=${lit(n)}>${label(n)}</b>`)}</span>
      <div class="pc-stops">${
        form
          ? html`<button type="button" class="pc-form" title="Next voicing · Left and right change direction"
        aria-label=${'Chord ' + i + ', ' + forms[form]!.name + ', ' + keys + '. Next voicing'}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            e.stopPropagation()
            shift(e.key === 'ArrowLeft' ? -1 : 1)
          }
        }} @click=${() => shift(1)}>${forms[form]!.name}</button>
        <button type="button" aria-label=${'Remove chord ' + i} @click=${() => change({ [key]: 0 })}>Remove</button>`
          : html`<button type="button" class="pc-form" style="grid-column:1/-1" aria-label=${'Add chord ' + i} @click=${() => change({ [key]: 1 })}>+ Add</button>`
      }</div>
    </div>`
  })}</div>
  ${cuts.map((key, k) =>
    cards.some(c => c.form === 16 + k)
      ? html`<div class="pc-cut">
   <strong>${forms[16 + k]!.name}</strong>
   ${Array.from({ length: 11 }, (_, j) => html`<button type="button" aria-label=${forms[16 + k]!.name + ' add ' + (j + 1) + ' semitones'} aria-pressed=${Boolean(p[key]! & (1 << j))} @click=${() => change({ [key]: p[key]! ^ (1 << j) })}>+${j + 1}</button>`)}
  </div>`
      : null,
  )}
  </section>`
}
export const device: Device = {
  id: 'pillarchord',
  title: 'Pillar Chord',
  kind: 'generator',
  accent: '#fbbd78',
  surface: '#321e20',
  help: 'Each arch holds one chord. Width divides the loop into shares. Length and offset use eighths of that share. Cut A and B let you choose intervals. Root scale snaps only the bass before inversion.',
  dials: dials.map(field => (/^(form[1-4]|cut[AB])$/.test(field.key) ? { ...field, advanced: true } : field)),
  face,
  process,
  presets: [
    { name: 'Sandstone', patch: {} },
    {
      name: 'Wide steps',
      patch: {
        form1: 3,
        form2: 15,
        form3: 4,
        form4: 3,
        root1: 38,
        root2: 48,
        root3: 55,
        root4: 43,
        invert2: 0,
        invert3: -1,
        width1: 1,
        width3: 2,
        offset3: 1,
        duration1: 4,
        spread: -36,
        velocity: 112,
      },
    },
    {
      name: 'Carved glass',
      patch: {
        form1: 16,
        form2: 17,
        form3: 16,
        root1: 60,
        root2: 62,
        root3: 65,
        invert2: 2,
        invert3: -2,
        cutA: 578,
        cutB: 1044,
        spread: 63,
        offset2: 2,
        duration1: 11,
        duration3: 5,
      },
    },
    {
      name: 'Still arch',
      patch: { form1: 6, form2: 0, form3: 0, root1: 53, spread: 0, duration1: 8, velocity: 76 },
    },
  ],
}
