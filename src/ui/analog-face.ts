import { html, svg } from 'lit'
import { analogBands, analogModels, type AnalogModel } from '@waterfallsim/studio/scene/analog-design'
import { toneCurve } from '@waterfallsim/sdk/audio/eq'

// Painted here so the picker has no assets to load and no second audio graph.
// Each face and plot uses the four settings that would be heard on selection.
const plates = {
  Program: ['#27587a','#182736','#efdbac','LC curve · Program','58 Hz  ·  10.5 kHz'],
  Broadcast: ['#756b56','#302d27','#f2cb70','LC curve · 2 dB','Four mid taps'],
  Cinema: ['#51665d','#172f29','#f6e1bb','LC curve · Film','Eight mid taps'],
  'Air Coil': ['#5a6382','#252438','#b2f6ef','LC curve · Air','72 Hz  ·  14.2 kHz'],
  Clean:    ['#455454', '#202928', '#cfddd5', 'Three bands', '135 Hz  ·  6.5 kHz'],
  Passive:  ['#427b94', '#204664', '#fae9c9', 'Coupled shelves', '92 Hz  ·  270 Hz'],
  'Class A': ['#605654', '#342f31', '#ff8266', 'Wide shelves', '110 Hz  ·  12 kHz'],
  Discrete: ['#323c4f', '#101824', '#72bcfe', 'Proportional Q', '100 Hz  ·  5 kHz'],
} as const
const knobs = ['Low', 'Mid', 'Hz', 'High'] as const
export type ToneKnob = (typeof knobs)[number]

export function tonePosition(name: ToneKnob, value: number) {
  // The frequency dial gives equal travel to equal ratios. Halfway is √(120 ×
  // 8000) ≈ 980 Hz, while the gain dials center on 0 dB.
  return name === 'Hz' ? Math.log(value / 120) / Math.log(8000 / 120) : (value + 9) / 18
}

export function toneText(name: ToneKnob, value: number) {
  if (name === 'Hz') return String(Math.round(value))
  return value === 0 ? '0.0' : (value > 0 ? '+' : '−') + Math.abs(value).toFixed(1)
}

export const analogChoices = analogModels.map((id) => {
  const [light, dark, cap] = plates[id]
  return {
    id, label: id, group: id === 'Clean' || id === 'Passive' || id === 'Class A' || id === 'Discrete'
      ? 'Original curves' : 'Vintage curves · LC bells',
    diagram: html`<svg aria-hidden="true" viewBox="0 0 150 62" width="78" height="34">
      <rect width="150" height="62" rx="4" fill=${dark} />
      <path d="M1 2H149V29H1Z" fill=${light} />
      <path d="M6 2V60M144 2V60" stroke="#fff4" stroke-width="2" />
      ${knobs.map((_,i) => svg`<g transform="translate(${27+32*i} 31)">
        <circle r="14" fill="#151515" stroke="#eee" stroke-dasharray="2 3"/>
        <circle cy="-2" r="10" fill=${i===2 ? '#e5ae5c' : cap}/>
        <path d="M0 -2V-12" stroke="#111" stroke-width="3" transform="rotate(${i*35-60})" />
        <path d="M-7 21H7" stroke="#f9ead6" stroke-width="3" />
      </g>`)}
    </svg>`,
  }
})

function knob(name: ToneKnob, i: number, value: number, color: string) {
  const angle = tonePosition(name,value) * 270 - 135
  return svg`<g transform="translate(${314+i*151} 127)" text-anchor="middle" fill="#fff3d9">
    <text y="-84" font-size="23" letter-spacing="2" font-weight="700">${name === 'Hz' ? name : name.toUpperCase()}</text>
    ${Array.from({length:25},(_,n) => svg`
      <path d="M0 -56V${n%3?-63:-70}" stroke="#fff3d9" stroke-width=${n%3?2:4}
        transform="rotate(${n*11.25-135})" />`)}
    <circle cy="7" r="51" fill="#0a080978"/>
    <circle r="50" fill="url(#rubber)" stroke="#0d0b0a" stroke-width="2"/>
    <circle r="46" fill="#222" stroke="#12100f" stroke-dasharray="3 4" stroke-width="8"/>
    <circle cy="-4" r="39" fill=${color}/>
    <circle cy="-4" r="39" fill="url(#glint)" stroke="#fff6" stroke-width="2"/>
    <path transform="translate(0 -4) rotate(${angle})" d="M0 -8V-38" stroke="#19140d" stroke-width="6" />
    <text y="87" font-size="24" font-weight="600" font-variant-numeric="tabular-nums">${toneText(name,value)} ${name==='Hz'?'Hz':'dB'}</text>
  </g>`
}

export function analogFace(model: AnalogModel, low: number, mid: number, hz: number, high: number, rate = 48000) {
  const [light,dark,cap,style,points] = plates[model]
  const max = Math.min(20000, rate * 0.49)
  const span = Math.log(max/20)
  const frequencies = Array.from({length:201}, (_,i) => 20*Math.exp(span*i/200))
  const curve = toneCurve(analogBands(model,low,mid,hz,high),frequencies,rate)
  // Each plot takes the next 3 dB division that fits its own peak. In Clean, a +3
  // dB and a +9 dB bell at 1 kHz can both reach the top of the plot. The vertical
  // scale changes with the curve.
  const range = Math.max(3, Math.ceil(Math.max(...curve.map(Math.abs))/3)*3)
  const path = curve.map((db,i) => `${70+i*3.94},${(355-78*db/range).toFixed(2)}`).join(' ')
  const values = {Low:low, Mid:mid, Hz:hz, High:high}
  return html`<svg viewBox="0 0 902 490" width="902" height="490" style="display:block;font-family:Arial,sans-serif">
    <defs>
      <linearGradient id="face" x2="0" y2="1">
        <stop stop-color=${light}/><stop offset="1" stop-color=${dark}/>
      </linearGradient>
      <linearGradient id="glint" x2=".45" y2="1">
        <stop stop-color="#fff" stop-opacity=".6"/><stop offset=".58" stop-color="#fff" stop-opacity=".05"/>
        <stop offset="1" stop-color="#000" stop-opacity=".24"/>
      </linearGradient>
      <linearGradient id="rubber" x2=".35" y2="1">
        <stop stop-color="#666"/><stop offset=".5" stop-color="#222"/><stop offset="1" stop-color="#010101"/>
      </linearGradient>
    </defs>
    <rect width="902" height="490" fill="#131c20"/>
    <rect width="902" height="244" fill="url(#face)"/>
    <path d="M0 2H902M33 2V241M869 2V241" stroke="#fff4" stroke-width="3"/>
    <path d="M0 243H902M31 2V241M867 2V241" stroke="#0007" stroke-width="3"/>
    ${[17,885].map(x => [21,222].map(y => svg`<g transform="translate(${x} ${y})">
      <circle r="9" fill="url(#rubber)" stroke="#fff5"/>
      <path d="M-4 4 4 -4" stroke="#121212" stroke-width="4"/>
    </g>`))}
    <g fill="#fff4de" text-anchor="middle">
      <text x="144" y="83" font-family="Georgia,serif" font-style="italic" font-size=${model.length > 7 ? 34 : 44} font-weight="bold">${model}</text>
      <path d="M62 106H226" stroke="#fff4de" stroke-width="2"/>
      <text x="144" y="147" font-size="18" font-weight="bold">${style}</text>
      <text x="144" y="182" font-size="20">${points}</text>
    </g>
    ${knobs.map((name,i) => knob(name,i,values[name], name==='Hz' ? '#edb466' : cap))}
    <g font-size="20" fill="#d7dee1">
      ${[-1,0,1].map(v=>svg`<path d="M70 ${355-78*v}H858" stroke=${v?'#364348':'#73858b'} stroke-width="2"/>
        <text x="52" y=${362-78*v} text-anchor="end">${v===0?'dB':v>0?'+'+range:'−'+range}</text>`)}
      ${[20,50,100,200,500,1000,2000,5000,10000,20000].filter(f=>f<=max).map(f=> {
        const x=70+788*Math.log(f/20)/span
        return svg`<path d="M${x} 263V447" stroke="#3e4d52" />
          <text x=${x} y="474" text-anchor="middle">${f>=1000?f/1000+'k':f}</text>`
      })}
    </g>
    <polyline points=${path} fill="none" stroke="#ffcb79" stroke-width="5" stroke-linejoin="round"/>
  </svg>`
}
