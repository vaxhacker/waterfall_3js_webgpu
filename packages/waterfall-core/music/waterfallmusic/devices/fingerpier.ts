import type { Device, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'

const cells = [0.5, 1, 4 / 3, 2, 4]
const cellNames = ['1/32', '1/16', '1/8 triplet', '1/8', '1/4']
function spread(p: Patch, x: number, flip = false) {
  const arc = p.tension! / 100
  // A signed quadratic changes the gaps while preserving both endpoints.
  const t = x + arc * x * (1 - x)
  const a = flip ? p.high! : p.low!
  const b = flip ? p.low! : p.high!
  return a + (b - a) * t
}

function strum(p: Patch, score: Score, light?: (hit: Hit, rank: number, flip: boolean) => void) {
  const cell = cells[Math.round(p.cell!)]!
  const until = score.until ?? score.length
  const sorted = score.notes.slice(0, 512).sort((a, b) => a.at - b.at)
  const result: Hit[] = []
  let chords = 0
  for (let i = 0; i < sorted.length; ) {
    // Anchor each window to its first note. A stream of slightly late
    // attacks must never join unrelated chords by transitive proximity.
    let stop = i + 1
    const limit = sorted[i]!.at + p.gather! / 100 + 1e-8
    while (stop < sorted.length && sorted[stop]!.at <= limit) stop++
    const group = sorted.slice(i, stop)
    const pitches = [...new Set(group.map(h => h.note))].sort((a, b) => a - b)
    const alternate = !!p.alternate && chords % 2 === 1
    if (pitches.length > 1) chords++
    for (const hit of group) {
      const rank = pitches.indexOf(hit.note)
      const fraction = pitches.length > 1 ? rank / (pitches.length - 1) : 0
      const move = pitches.length > 1 ? (spread(p, fraction, alternate) * cell) / 100 : 0
      if (move === 0 && hit.at + hit.length <= until) {
        result.push({ ...hit })
        if (pitches.length > 1) light?.(hit, fraction, alternate)
        continue
      }
      const end = Math.min(until, hit.at + hit.length)
      const latest =
        (p.anchorEnd ? Math.min(end, score.length) : score.length) - Math.min(1 / 192, hit.length)
      const at = Math.max(0, Math.min(latest, hit.at + move))
      const length = Math.min(p.anchorEnd ? end - at : hit.length, until - at)
      if (length > 0) {
        const output = { ...hit, at, length }
        result.push(output)
        if (pitches.length > 1) light?.(output, fraction, alternate)
      }
    }
    i = stop
  }
  return { notes: result.sort((a, b) => a.at - b.at), chords }
}

const percent = (key: string, label: string, value: number) => ({
  key,
  label,
  min: -100,
  max: 100,
  value,
  step: 1,
  unit: '%',
  advanced: key === 'low' || key === 'high',
})
const signed = (n: number) => (n > 0 ? '+' + n : String(n))
export const device: Device = {
  id: 'fingerpier',
  title: 'Finger Pier',
  kind: 'transform',
  accent: '#ffdc88',
  surface: '#2c1720',
  help: 'Spread each chord from bass to treble. The two brass stops move the first and last voices. Single notes keep their timing.',
  dials: [
    percent('low', 'Bass offset', 0),
    percent('high', 'Treble offset', 42),
    percent('tension', 'Curve', 18),
    { key: 'cell', label: 'Full travel', min: 0, max: 4, step: 1, value: 1, choices: cellNames },
    { key: 'gather', label: 'Group within', min: 0, max: 50, step: 1, value: 0, unit: '% of 1/16' },
    {
      key: 'alternate',
      label: 'Stroke',
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: ['Repeat', 'Alternate'],
    },
    {
      key: 'anchorEnd',
      label: 'Release',
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: ['Move with note', 'Keep end'],
    },
  ],
  presets: [
    { name: 'Amber pick', patch: {} },
    { name: 'Upstream', patch: { low: 58, high: -28, tension: -64, anchorEnd: 1, gather: 6 } },
    { name: 'Double sweep', patch: { low: -20, high: 85, tension: 68, cell: 2, gather: 10, alternate: 1 } },
    { name: 'Fingertip', patch: { low: 14, high: 0, tension: 0, cell: 0, gather: 22 } },
  ],
  process(p, score) {
    return { notes: strum(p, score).notes }
  },
  face(state) {
    const { html, svg, patch: p, change, tick } = state
    // Light the displaced pitch rank, including a reversed stroke. A lone
    // note passes through the device and must not light a chord string.
    const lit = new Set<number>()
    const { chords } = strum(p, state, (hit, rank, flip) => {
      if (hit.at <= tick && tick < hit.at + hit.length) lit.add(Math.round(rank * 8) + (flip ? 9 : 0))
    })
    const x = (v: number) => 180 + v * 1.58
    const strings = Array.from({ length: 9 }, (_, i) => i / 8)
    const path = (flip = false) => strings.map(t => x(spread(p, t, flip)) + ',' + (102 - 92 * t)).join(' ')
    const travel = (Math.abs(p.high! - p.low!) * cells[Math.round(p.cell!)]!) / 100
    const stop = (key: 'low' | 'high', name: string) => html`<label class="fingerpier-stop">
      <span>${name} <output>${signed(p[key]!)}%</output></span>
      <div><input type="range" aria-label=${name + ' voice handle'} min="-100" max="100" step="1"
        .value=${String(p[key])} aria-valuetext=${signed(p[key]!) + ' percent of grid cell'}
        @input=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLInputElement).value) })}/></div>
    </label>`
    return html`<section class="fingerpier-board" aria-label="Chord timing">
      <style>
        .unit[data-model="fingerpier"] .fingerpier-board{
          container-type:inline-size;min-width:0;padding:clamp(8px,1.2cqi,15px);
          color:#ffedc7;border-radius:12px 12px 23px 23px;border:1px solid #10090b;
          background:
            linear-gradient(94deg,#160b0bd9 0%,transparent 1.5% 98%,#10070be0 100%),
            repeating-linear-gradient(89deg,#fdb57706 0 2px,#37090916 3px 4px,#17061014 5px 7px),
            repeating-radial-gradient(ellipse 280% 44% at 100% 55%,transparent 4px,#ffd89108 5px,#ffeda80b 6px,#0001 7px,transparent 10px),
            linear-gradient(130deg,#7c3840,#3d1621 44%,#571c24);
          font:700 12px/1.25 Arial,sans-serif;
          box-shadow:inset 0 2px #ffe1ab7d,inset 0 -5px 8px #180811bf,0 3px 5px #0008
        }
        .fingerpier-board *{min-width:0;box-sizing:border-box}
        .fingerpier-board .fp-top,.fingerpier-board .fp-key,.fingerpier-board .fp-foot{
          display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px 10px
        }
        .fingerpier-board .fp-top{
          color:#3a1a0e;border-radius:5px;padding:6px 12px;font:700 12px monospace;
          background:linear-gradient(113deg,#8f5828,#ffdb87 9%,#a97034 57%,#ffe79f 90%,#a3662c);
          box-shadow:inset 0 1px #fffcd9,inset 0 -2px #592811,0 2px 4px #1903128c
        }
        .fingerpier-board .fp-top b{font:italic 700 21px/1.1 Georgia,serif;letter-spacing:-.03em;text-shadow:0 1px #ffefb478}
        .fingerpier-board .fp-top span{background:#2a1013;color:#ffeaaa;border:1px solid #2f140e;
          padding:5px 9px;border-radius:3px;box-shadow:inset 0 2px 2px #080506,0 1px #fff5}
        .fingerpier-board .fingerpier-stop{
          display:block;padding-top:6px;background:transparent;font:800 12px Arial,sans-serif;
          text-transform:uppercase;letter-spacing:.09em
        }
        .fingerpier-board .fingerpier-stop span{display:flex;align-items:center;justify-content:space-between}
        .fingerpier-board .fingerpier-stop output{
          color:#ffd787;letter-spacing:normal;font:700 14px monospace;text-shadow:0 1px 3px #090404
        }
        .fingerpier-board .fingerpier-stop div{
          margin:0 6.1111%;background:
            linear-gradient(#2c1216,#120609 58%,#dba078) center/100% 6px no-repeat,
            repeating-linear-gradient(90deg,#ffeaba99 0 1px,transparent 1px 6.25%) center/100% 14px no-repeat
        }
        .fingerpier-board .fingerpier-stop input{
          appearance:none;display:block;height:42px;cursor:ew-resize;width:calc(100% + 20px);
          max-width:none;padding:0;margin:0 -10px;background:transparent;border:0;touch-action:pan-y
        }
        .fingerpier-board .fingerpier-stop input::-webkit-slider-thumb{
          appearance:none;border-radius:4px;height:30px;width:20px;border:1px solid #ffe5a7;
          background:linear-gradient(90deg,#9a4e2b,#ffe69a 31%,#bc802e 45%,#481c0b 48% 53%,#ffe38a 58%,#bc6f34);
          box-shadow:0 3px 4px #150707,inset 0 3px #fff6,inset 0 -4px #411c174d
        }
        .fingerpier-board .fingerpier-stop input::-moz-range-thumb{border-radius:4px;height:30px;width:20px;background:#ffc979;border:1px solid #fff5b5}
        .fingerpier-board .fingerpier-stop input:focus-visible{outline:2px solid #ffeace;outline-offset:-2px}
        .fingerpier-board .fp-bridge{
          position:relative;isolation:isolate;height:clamp(172px,27cqi,272px);border-radius:7px;overflow:hidden;
          background:
            linear-gradient(90deg,#201010 0%,#3d2416 4%,#2a1415 8%,transparent 12% 88%,#291316 92%,#4b2817 96%,#1c100e),
            repeating-linear-gradient(1deg,transparent 0 1px,#ffeac104 2px,#10060833 4px),
            radial-gradient(ellipse at center,#652c22,#220c10 74%);
          box-shadow:inset 0 3px 8px #110409,0 1px #f2c18685
        }
        .fingerpier-board .fp-bridge::before{
          content:"";position:absolute;z-index:-1;left:50%;top:50%;transform:translate(-50%,-50%);
          aspect-ratio:1;height:76%;border-radius:50%;border:3px solid #ac7735;
          background:linear-gradient(#250c1455,#1b0a0e9e),var(--cascade) center/cover,#0a0504;
          box-shadow:inset 0 0 14px 4px #16070c,0 0 0 3px #130f0d,0 0 0 5px #f7c376,
            0 0 0 7px #532618,0 0 0 9px #b17c43,0 0 0 12px #201014
        }
        .fingerpier-board .fp-bridge svg{display:block;width:100%;height:100%}
        .fingerpier-board .fp-key{color:#ecc9ac;margin:5px 6.11% 0;font:700 11px/1.2 monospace}
        .fingerpier-board .fp-foot{color:#ffedc8;font:700 12px monospace;padding:6px 8px;border-top:1px solid #d5966975}
        .fingerpier-board .fp-lamp{filter:drop-shadow(0 0 3px #ffb734)}
        @container (width < 360px){.fingerpier-board .fp-top{justify-content:center}}
      </style>
      <div class="fp-top"><b>Chord spread</b><span>${chords ? chords + (chords === 1 ? ' chord' : ' chords') : 'Waiting for chords'}</span></div>
      ${stop('high', 'Treble')}
      <div class="fp-bridge">
      <svg viewBox="0 0 360 112" preserveAspectRatio="none" role="img" aria-label=${'Timing curve with ' + lit.size + ' active strings'}>
        ${Array.from({ length: 9 }, (_, i) => svg`<path d=${`M${22 + i * 39.5} 0 V112`} stroke=${i === 4 ? '#fff0b0' : '#d89e76'} stroke-width="1" opacity=${i === 4 ? 0.66 : 0.26} vector-effect="non-scaling-stroke"/>`)}
        ${strings.map((t, i) => {
          const y = 102 - t * 92
          return svg`<g transform=${'translate(0,' + y + ')'}>
            <path d="M9 1H351" stroke="#130606" opacity=".85" stroke-width="1.6"/>
            <path d="M9 0H351" stroke=${i < 4 ? '#d69749' : '#d0bdb3'} stroke-width=${1.65 - i * 0.11}/>
            <path d="M9 -.34H351" stroke="#ffedc1" stroke-width=".43"/>
            <ellipse cx="10" rx="3.4" ry="3.5" fill="#582919" stroke="#f9c282"/>
            <ellipse cx="350" rx="3.4" ry="3.5" fill="#582919" stroke="#f9c282"/>
            <path d="M8 1L12 -1 M348 1L352 -1" stroke="#f1ca92" stroke-width="1.1"/>
          </g>`
        })}
        ${p.alternate ? svg`<polyline points=${path(true)} stroke="#ffa7cf" stroke-dasharray="3 3" stroke-width="1.7" fill="none"/>` : null}
        <polyline points=${path()} stroke="#250912" stroke-width="3.5" fill="none"/>
        <polyline points=${path()} stroke="#ffd878" stroke-width="1.6" fill="none"/>
        ${strings.map(
          (t, i) => svg`<g transform=${'translate(' + x(spread(p, t)) + ',' + (102 - t * 92) + ')'}>
          <ellipse cy=".8" rx="4.5" ry="4.1" fill="#18090b"/>
          <ellipse rx="4.3" ry="3.7" fill=${lit.has(i) ? '#fff4b0' : '#d56549'} stroke="#ffdf90"/>
          <ellipse cy="-1.3" rx="2.4" ry=".77" fill="#ffe9b6"/>
        </g>`,
        )}
        ${Array.from(lit, i => svg`<ellipse class="fp-lamp" cx=${x(spread(p, (i % 9) / 8, i >= 9))} cy=${102 - (i % 9) * 11.5} rx="5.6" ry="4.1" stroke="#fff5bf" stroke-width="1.1" fill="#ffcb60aa"/>`)}
      </svg>
      </div>
      <div class="fp-key"><span>Early</span><span>On beat</span><span>Late</span></div>
      ${stop('low', 'Bass')}
      <div class="fp-foot"><span>Span ${Number(travel.toFixed(3))} × 1/16</span><span>${p.alternate ? 'Alternating' : 'Repeat'} · ${cellNames[Math.round(p.cell!)]}</span></div>
    </section>`
  },
}
