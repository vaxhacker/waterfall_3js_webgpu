import { oxide } from '@waterfallsim/studio/audio/oxide'
import { html, svg } from 'lit'
import { diodePair, warmModels, warmStage, type WarmModel } from '@waterfallsim/studio/scene/audiowarmer-color'
import { squeeze } from '@waterfallsim/studio/scene/audiowarmer-design'

const plates = {
  Original: ['#285c64', '#ffbd64', 'Soft saturation', 'Bright shelf and smooth compression'],
  'Studio 15': ['#81432a', '#ffcd80', '15 ips tape', '63 Hz head bump and softer highs'],
  Triode: ['#583747', '#ffb570', 'Single-ended valve', 'Even harmonics and slow bias recovery'],
  'Line Iron': ['#274c56', '#9de2d4', 'Line transformer', 'Bass saturates before the treble'],
  Germanium: ['#533a30', '#f79967', 'Opposed diodes', 'A firm knee and a rounded top end'],
  'Original HD': ['#24505f', '#9fdcf5', 'Soft saturation, less folding', 'The Original curve with cleaner highs'],
} as const

function drawing(name: WarmModel) {
  if (name === 'Studio 15') return svg`
    <path d="M11 31L32 54H92L113 31" fill="none" stroke="#e6d9bc" stroke-width="3"/>
    <rect x="44" y="44" width="36" height="8" rx="2" fill="#e6d9bc"/>
    ${[34, 90].map(x => svg`<g transform="translate(${x} 25)">
      <circle r="23" fill="#d5caaf" stroke="#11191b" stroke-width="2"/>
      <circle r="17" fill="#a9946d"/>
      ${[0,120,240].map(r=>svg`<rect x="-4.5" y="-18" width="9" height="11" rx="4" transform="rotate(${r})" fill="#262829"/>`)}
      <circle r="5" fill="#2c2320"/><circle r="2" fill="currentColor"/></g>`)}`
  if (name === 'Triode') return svg`
    <path d="M38 47V21Q38 7 55 6L62 1L69 6Q86 7 86 21V47Z" stroke="#ffe7ae" stroke-width="2" fill="#d878363d"/>
    <rect x="42" y="10" width="40" height="35" rx="11" fill="#f596432e"/>
    <path d="M53 49V19L62 35L71 19V49" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
    ${[16,23,30,37].map(y=>svg`<path d="M46 ${y}h32" stroke="#ffe8b2" stroke-width="1.5"/>`)}
    <rect x="35" y="45" width="54" height="10" rx="3" fill="#bba882"/>
    <path d="M46 55v6M57 55v6M67 55v6M78 55v6" stroke="#ffe6bd" stroke-width="3"/>`
  if (name === 'Line Iron') return svg`
    <rect x="26" y="6" width="72" height="50" rx="3" fill="#152125" stroke="#b0bec1" stroke-width="3"/>
    <rect x="38" y="16" width="48" height="30" rx="4" fill="#172c31" stroke="#768c91" stroke-width="2"/>
    ${[17,78].map(x=>svg`<g transform="translate(${x} 13)">
      <rect width="29" height="36" rx="4" fill="#8e4829"/>
      ${[3,8,13,18,23,28,33].map(y=>svg`<path d="M2 ${y}h25" stroke="#efad67" stroke-width="3"/>`)}</g>`)}
    <path d="M58 8V54M66 8V54" stroke="currentColor" stroke-width="3"/>`
  if (name === 'Germanium') return svg`
    <path d="M3 32H22V14H102V46H22V32M102 32H121" stroke="#e2b477" stroke-width="3" fill="none"/>
    ${[0,180].map(r=>svg`<g transform="rotate(${r} 62 30)">
      <rect x="35" y="5" width="54" height="18" rx="8" fill="#a4462a" stroke="currentColor" stroke-width="2"/>
      <rect x="73" y="5" width="8" height="18" fill="#201d1a"/>
      <rect x="42" y="8" width="28" height="4" rx="2" fill="#ffd7a5"/></g>`)}`
  return svg`${[28,22,16,10,4].map((r,i)=>svg`<circle cx="62" cy="30" r=${r}
      fill=${['#cd6b2d','#df933a','#f5ca77','#5ebab3','#145c6d'][i]}/>`)}`
}

export const warmthKind = (id: WarmModel) => plates[id][2]
export const warmthChoices = warmModels.map((id, index) => ({
  id, label: id, group: id === 'Original HD' ? 'High definition' : index ? 'Vintage emulations' : '',
  diagram: html`<svg aria-hidden="true" viewBox="0 0 124 62" width="56" height="30"
    style="color:${plates[id][1]};background:${plates[id][0]};border-radius:4px">${drawing(id)}</svg>`,
}))

// A fixed tone goes through just the selected colour stage. No AudioContext,
// microphone, scene write or connection to the running strip.
export function warmthFace(name: WarmModel, heat: number, stock = 0, bias = 0, flux = 40) {
  const [paint, glow, kind, note] = plates[name]
  const coating = oxide(192000)
  coating.set(stock, bias / 100, flux / 100)
  const id = warmModels.indexOf(name), voice = warmStage(192000, diodePair(), coating)
  const hot = heat - 12, amplitude = 10 ** ((hot - squeeze(hot)) / 20)
  // At 192 kHz, 800 samples make one 240 Hz cycle. All twelve cycles use the same
  // voice so its filters and bias carry over to the last trace.
  const period = 800, wave = new Float64Array(period)
  const probe = Float64Array.from({ length: period }, (_, i) => amplitude * Math.sin(2 * Math.PI * i / period))
  for (let cycle = 0; cycle < 12; cycle++) voice.render(id, probe, wave, period)
  // At Heat 12, Triode gave a mean near +0.013 and Original near −0.014. Removing
  // that offset before scaling lets the trace show the asymmetry of the wave about
  // its own center.
  let peak = .0001, mean = 0
  for (const v of wave) mean += v / period
  for (const v of wave) peak = Math.max(peak, Math.abs(v - mean))
  const trace = (input: boolean) => Array.from({ length: 401 }, (_, i) => {
    // Four samples per plot step put exactly two periods in 400 intervals. Point
    // 401 repeats the first.
    const pos = i * 4 % period
    const y = input ? Math.sin(2 * Math.PI * pos / period) : (wave[pos]! - mean) / peak
    return `${50 + i * 2},${(336 - 83 * y).toFixed(2)}`
  }).join(' ')
  return html`<svg width="902" height="490" viewBox="0 0 902 490" aria-hidden="true"
      style="display:block;font-family:Arial,sans-serif;color:${glow}">
    <rect width="902" height="490" fill=${paint} rx="9"/>
    <rect x="12" y="12" width="878" height="466" rx="5" fill="none" stroke="#f8e8c884" stroke-width="2"/>
    ${[26,876].map(x=>[26,464].map(y=>svg`<circle cx=${x} cy=${y} r="6" fill="#181e20" stroke="#d9c797"/>`))}
    <g transform="translate(540 36) scale(2.4)">${drawing(name)}</g>
    <text x="50" y="54" font-size="21" font-weight="bold" letter-spacing="3" fill=${glow}>${name.startsWith('Original') ? 'AUDIOWARMER' : 'VINTAGE EMULATION'}</text>
    <text x="48" y="119" font-family="Georgia,serif" font-size="65" font-weight="bold" font-style="italic" fill="#fff1ce">${name}</text>
    <text x="50" y="163" font-size="27" fill="#fff1ce">${kind}</text>
    <text x="50" y="198" font-size="23" fill="#fff1ce">${note}</text>
    <rect x="32" y="217" width="838" height="241" rx="8" fill="#101f21" stroke="#070e0f" stroke-width="5"/>
    ${Array.from({length:17},(_,i)=>svg`<path d="M${50+i*50} 240v192" stroke="#c7dfca28" stroke-width="2"/>`)}
    <path d="M50 252H850M50 336H850M50 420H850" stroke="#c7dfca36" stroke-width="2"/>
    <polyline points=${trace(true)} stroke="#c4dacb" stroke-dasharray="9 7" fill="none" stroke-width="3"/>
    <polyline points=${trace(false)} stroke=${glow} fill="none" stroke-width="4"/>
    <text x="50" y="448" fill="#cad9d5" font-size="19">240 Hz · Input dashed · Levels normalized</text>
    <text x="850" y="448" text-anchor="end" fill=${glow} font-size="20">Heat ${heat.toFixed(1)} dB</text>
  </svg>`
}
