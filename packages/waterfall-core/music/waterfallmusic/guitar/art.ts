import { html, svg, nothing, type TemplateResult } from 'lit'
import { illustratedChoice as choice, illustratedMenu } from '@waterfallmusic/sdk/illustrated'
import { studioDiagrams } from '@waterfallsim/studio/ui/studio-diagrams'
import { valveModels } from '@waterfallsim/studio/scene/valve-design'
import {
  arrange,
  capsules,
  layouts,
  micKey,
  parts,
  placement,
  stands,
  type FieldMix,
} from '@waterfallmusic/sdk/guitar/field-mic-design'
import { micDrawing, micInks } from '@waterfallmusic/sdk/guitar/mic-drawings'
import {
  rigOptions,
  rigDesign,
  rigPrograms,
  fieldCapture,
  cabinetRails,
  type RigEffect,
} from '@waterfallmusic/sdk/guitar/design'
import { captures, type CabinetMic } from '@waterfallmusic/sdk/guitar/captures'
import { companion } from '@waterfallmusic/sdk/guitar/cabinet'

type Art = TemplateResult
const gold = '#ffcd83',
  mint = '#94e7d2'
const tile = (
  drawing: Art,
  ink = gold,
) => html`<svg aria-hidden="true" viewBox="0 0 84 50" width="84" height="50" fill="none" style=${'color:' + ink}>
 <rect x=".5" y=".5" width="83" height="49" rx="5" fill="#0c1418" stroke="#ffffff29"/>${drawing}</svg>`

function scope(path: string, ink = mint) {
  return tile(
    svg`<path d="M5 12H79M5 25H79M5 38H79M23 5V45M42 5V45M61 5V45" stroke="#34505a" stroke-width=".8"/>
 <path d=${path} fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/>`,
    ink,
  )
}
const bypass = scope('M6 25H78')
const clipped = [
  scope('M5 25Q12 10 18 10H28Q34 10 42 25T56 40H66Q72 40 79 25'),
  scope('M5 25L11 10H35L49 40H73L79 25'),
  scope('M5 25V8H37V39H65V33H75V25H79'),
]
function conversion(mode: number) {
  if (mode === 2) return scope('M6 28H20Q25 28 27 31T33 24L36 35L42 6L48 35L51 24Q55 34 59 30T65 28H78')
  // Dry and wet pulses line up. Denser ticks show the extra oversampling.
  return tile(svg`<path d="M6 24H78" stroke="#34505a"/>
    <path d="M6 19H34L42 5L50 19H78" stroke=${mint} stroke-width="2.5"/>
    <path d="M6 43H34L42 29L50 43H78" stroke=${gold} stroke-width="2.5"/>
    <path d="M6 24H78" stroke="#c9d7dd" stroke-width="3" stroke-dasharray=${mode === 1 ? '2 4' : '2 10'}/>`)
}
function amp(index: number) {
  const fill = ['#495967', '#c38a45', '#2e3539', '#704331', '#252425'][index]
  const panel = ['#d6e1db', '#412714', '#131112', '#bd8150', '#dda549'][index]
  const grille = ['#223039', '#8c6035', '#9aa2a0', '#472923', '#191817'][index]
  return tile(svg`<path d="M30 9V5H54V9" stroke="#998577" stroke-width="3"/>
 <rect x="6" y="8" width="72" height="37" rx="4" stroke="#e8d3aa" fill=${fill}/>
 <rect x="10" y="12" width="64" height="20" rx="2" fill=${grille}/>
 ${Array.from({ length: 15 }, (_, i) => svg`<path d=${`M${11 + i * 4} 13l${index === 3 ? 5 : 2} 18`} stroke="#ffedbc4d" stroke-width="1.5"/>`)}
 <path d="M10 17H74M10 22H74M10 27H74" stroke="#090c1059"/>
 <path d="M34 22H50" stroke="#fff1c1" stroke-width="3"/>
 <rect x="10" y="33" width="64" height="9" fill=${panel}/>
 <circle cx="15" cy="37.5" r="2" fill="#ff4d33"/>
 ${Array.from({ length: [5, 3, 6, 4, 7][index]! }, (_, i) => svg`<circle cx=${68 - i * 7} cy="37.5" r="2.3" stroke="#f2dcaf" fill="#12100e"/>`)}
 `)
}
function tube(pair: boolean, kind: number) {
  const w = [10, 12, 8, 11][kind]!,
    top = [10, 5, 4, 6][kind]!
  return tile(
    svg`${(pair ? [26, 58] : [42]).map(
      x => svg`<g transform="translate(${x} 0)">
 <path d=${`M${-w} 38V${top + 7}Q${-w} ${top} -3 ${top}L0 ${top - 2}L3 ${top}Q${w} ${top} ${w} ${top + 7}V38Z`} stroke="#f4dfce" fill="#65402b"/>
 <path d="M-6 15V34H6V15" stroke="#140f0e" stroke-width="4"/>
 <ellipse cy="28" rx="7" ry="10" fill="#fe6c164d"/>
 <path d="M-3 32V17H3V32" stroke="#ffb358" stroke-width="2.4"/>
 <path d="M-5 12V26M-4 19H4M-4 26H4" stroke="#ffe6b6"/>
 <rect x=${-w - 1} y="36" width=${w * 2 + 2} height="6" rx="1" fill="#c0a588"/>
 <path d="M-5 42v4M0 42v4M5 42v4" stroke="#ffdf9f" stroke-width="2"/></g>`,
    )}`,
  )
}
function pedal(kind: number) {
  return tile(svg`<rect x="20" y="4" width="44" height="42" rx="4" fill=${['#399d82', '#c0632e', '#905497'][kind]} stroke="#ffffffac"/>
 <path d="M16 19h4M64 19h4" stroke="#bbb" stroke-width="5"/>
 ${[29, 42, 55].map(x => svg`<circle cx=${x} cy="13" r="4" fill="#1c2023" stroke="#eee2b9"/><path d=${`M${x} 13l1 -3`} stroke="#fff"/>`)}
 <path d="M27 22H57" stroke="#ffffffa3" stroke-width="2"/><circle cx="42" cy="34" r="6" fill="#3b393a" stroke="#ddd"/>
 <circle cx="42" cy="34" r="3" fill="#eee"/><circle cx="56" cy="28" r="2" fill="#ffdf82"/>`)
}
function box(index: number, mic?: CabinetMic) {
  const many = index > 1
  const cones =
    index < 2
      ? [[42, 25]]
      : index === 2
        ? [
            [25, 25],
            [59, 25],
          ]
        : [
            [32, 15],
            [52, 15],
            [32, 35],
            [52, 35],
          ]
  const r = [13, 17, 14, 9, 7.5][index]!
  return tile(svg`<rect x=${index === 2 ? 6 : 19} y="3" width=${index === 2 ? 72 : 46} height="44" rx="3" stroke=${many ? '#998674' : '#efcf8c'} fill="#32251b" stroke-width="2"/>
    ${cones.map(
      ([x, y]) => svg`<circle cx=${x} cy=${y} r=${r} fill="#161514" stroke="#75695d"/>
    <circle cx=${x} cy=${y} r=${r * 0.73} fill="#554838" stroke="#2a2015"/><circle cx=${x} cy=${y} r=${r * 0.33} fill="#181512" stroke="#cfb492"/>`,
    )}
    ${mic ? svg`<path d="M69 42V23L52 14" stroke="#eee2c9" stroke-width="2"/><rect x="44" y="10" width=${mic === 'end' ? 18 : 11} height=${mic === 'end' ? 7 : 12} rx="2" fill="#b5b7ae" stroke="#161819" transform="rotate(22 50 13)"/>` : nothing}`)
}
function axis(i: number) {
  return tile(svg`<path d="M8 7H19L25 19V31L19 43H8Z" stroke="#dcc397" fill="#523f35"/>
 <path d="M25 25H78" stroke="#779f9b" stroke-dasharray="3 3"/>
 <g transform=${`translate(${i === 2 ? 58 : 32} ${i === 1 ? 16 : 25}) rotate(${i === 1 ? -27 : 0})`}>
 <rect y="-5" width="11" height="10" rx="3" stroke="#fff" fill="#8d8a7e"/><path d="M11 0h14" stroke="#baa688" stroke-width="6"/></g>`)
}
function microphone(id: number, inks = false) {
  return tile(svg`${inks ? micInks : nothing}<g transform="translate(30 2) scale(.55)">${micDrawing(id)}</g>`)
}
function polar(id: number) {
  const model = capsules[id]!
  if (!id) return bypass
  const path = Array.from({ length: 73 }, (_, j) => {
    const theta = (j * Math.PI) / 36,
      dot = Math.cos(theta)
    const r =
      19 *
      (model.pattern === 'eight'
        ? Math.abs(dot)
        : 1 -
          model.focus +
          model.focus *
            ((1 + dot) / 2) ** (model.pattern === 'dish' ? 12 : model.pattern === 'beam' ? 6 : 1.35))
    return `${j ? 'L' : 'M'}${(42 + r * Math.sin(theta)).toFixed(2)} ${(25 - r * dot).toFixed(2)}`
  }).join(' ')
  return tile(svg`<circle cx="42" cy="25" r="19" stroke="#476269"/><path d="M18 25H66M42 3V47" stroke="#37484e"/>
  <path d=${path} fill="#8ff0d22b" stroke="#96eacc" stroke-width="1.7"/>`)
}
function stage(mix: FieldMix, highlight = 0, inks = false) {
  return tile(svg`${inks ? micInks : nothing}<path d="M8 12H76M8 25H76M8 38H76" stroke="#c5b397" stroke-dasharray="3 2"/>
 ${stands.map(n => {
   if (!mix[micKey(n, 'Model')]) return nothing
   const p = placement(mix, n)
   return svg`<circle cx=${8 + 68 * p.x} cy=${43 - 36 * p.depth} r="3.8" stroke="#19282d" fill=${highlight === n ? gold : mint}/>`
 })}`)
}
const pill = (text: string) =>
  tile(
    svg`<text x="42" y="30" font-family="system-ui" font-weight="700" font-size="13" text-anchor="middle" fill="currentColor">${text}</text>`,
  )
const trace = studioDiagrams(valveModels)!
const responses = captures.map(({ samples }) => {
  const peak = samples.reduce((m, x) => Math.max(m, Math.abs(x)), 1)
  let path = ''
  for (let i = 0; i < 74; i++) {
    const window = samples.subarray(
      Math.floor((i * samples.length) / 74),
      Math.floor(((i + 1) * samples.length) / 74),
    )
    path += `M${5 + i} ${25 - (20 * Math.max(...window)) / peak}V${25 - (20 * Math.min(...window)) / peak}`
  }
  return scope(path, gold)
})
const measured = (i: number) => box(3, captures[i]!.mic)
const micChoice = (index: number, label: string, model: number, group?: string) =>
  choice(index, label, microphone(model), polar(model), group, microphone(model, true))
export const micChoices = [...new Set(capsules.map(m => m.group))].flatMap(group =>
  capsules.flatMap((m, i) => (m.group === group ? [micChoice(i, m.name, i, group)] : [])),
)
const setups = layouts.map((_, i) => arrange(i))
export const layoutChoices = layouts.map((label, i) => {
  const mix = setups[i]!,
    count = stands.filter(n => mix[micKey(n, 'Model')]).length
  return choice(i, label, stage(mix), pill(count === 1 ? '1 mic' : count + ' mics'))
})
export function currentLayout(mix: FieldMix) {
  const i = setups.findIndex(s =>
    stands.every(
      n =>
        s[micKey(n, 'Model')] === mix[micKey(n, 'Model')] &&
        (!s[micKey(n, 'Model')] || parts.every(part => s[micKey(n, part)] === mix[micKey(n, part)])),
    ),
  )
  return i < 0 ? undefined : i
}
export function listenChoices(mix: FieldMix) {
  return [
    choice(0, 'All stands', stage(mix), pill('Mix'), undefined, stage(mix, 0, true)),
    ...stands.flatMap(n => {
      const model = mix[micKey(n, 'Model')]
      return model
        ? [
            choice(
              n,
              `Mic ${n} · ${capsules[model]!.name}`,
              microphone(model),
              stage(mix, n),
              undefined,
              microphone(model, true),
            ),
          ]
        : []
    }),
  ]
}
export const railChoices = cabinetRails.map((label, i) =>
  choice(i, label, stage({ ...arrange(0), audioFieldMic1Rail: i }), axis(2 - i)),
)
const speakerArt = rigOptions.audioCabSpeaker.map((_, i) => box(i))
function levels(data: number[]) {
  return tile(
    svg`${data.map((d, i) => {
      const x = 10 + i * (64 / (data.length - 1)),
        h = 4 + Math.min(1, Math.max(0, d)) * 33
      return svg`<path d=${`M${x} 42V7`} stroke="#2e3a3f" stroke-width="6"/><path d=${`M${x} 42v-${h}`} stroke="#8adfc6" stroke-width="5"/>`
    })}`,
  )
}
function programChoices(effect: RigEffect) {
  return Object.entries(rigPrograms[effect]).map(([label, program]) => {
    const p = program as Record<string, number>
    const value = (key: string) => p[key] ?? 0
    if (effect === 'Pedal')
      return choice(
        label,
        label,
        pedal(value('audioPedalType')),
        levels([
          value('audioPedalGain') / 36,
          value('audioPedalWidth') / 100,
          value('audioPedalDynamics') / 100,
        ]),
      )
    if (effect === 'Amp')
      return choice(
        label,
        label,
        amp(value('audioAmpCircuit')),
        levels(['Bass', 'Mid', 'Treble'].map(name => value('audioAmp' + name) / 100)),
      )
    const c = value('audioCabCapture')
    if (c === fieldCapture)
      return choice(label, label, stage(setups[2]!), speakerArt[value('audioCabSpeaker')]!)
    if (c) return choice(label, label, measured(c - 1), responses[c - 1]!)
    return choice(label, label, speakerArt[value('audioCabSpeaker')]!, axis(value('audioCabPosition')))
  })
}
const programs = {
  Amp: programChoices('Amp'),
  Pedal: programChoices('Pedal'),
  Cabinet: programChoices('Cabinet'),
}
export function presetMenu(effect: RigEffect, selected: string | undefined, commit: (name: string) => void) {
  return illustratedMenu(
    {
      label: effect + ' preset',
      options: programs[effect],
      value: selected,
      placeholder: 'Custom',
    },
    commit,
  )
}
type Choice = Exclude<keyof typeof rigOptions, 'audioCabSolo'>
function options(key: Choice, variant: number) {
  const labels = rigOptions[key]
  const list = (draw: (i: number) => [Art, Art]) => labels.map((name, i) => choice(i, name, ...draw(i)))
  switch (key) {
    case 'audioAmpQuality':
    case 'audioPedalQuality':
      return list(i => [conversion(i), pill(['Shared', 'More CPU', 'Aligned'][i]!)])
    case 'audioAmpInput':
      return list(i => [
        tile(svg`<path d=${i ? 'M7 25H77' : 'M7 25H37M37 12V38M47 12V38M47 25H77'} stroke="currentColor" stroke-width="3"/>
          <g fill=${mint}><circle cx="8" cy="25" r="4"/><circle cx="76" cy="25" r="4"/></g>`),
        pill(i ? 'Resistor' : 'Capacitor'),
      ])
    case 'audioAmpOutputModel':
      return list(i => [
        i ? scope('M5 35H12C20 35 19 7 28 7S34 35 45 35Q65 35 78 19', gold) : scope('M5 28H79', gold),
        pill(i ? 'Speaker' : '8 Ω'),
      ])
    case 'audioPedalValve':
    case 'audioAmpValve2':
    case 'audioAmpValve':
      return list(i => {
        if (key === 'audioAmpValve2' && !i) return [tube(true, variant), trace[variant + 1]!.diagram!]
        const j = key === 'audioAmpValve' ? i + 1 : i
        return [j ? tube(false, j - 1) : bypass, trace[j]!.diagram!]
      })
    case 'audioAmpCircuit':
      return list(i => [amp(i), i ? pill(rigOptions.audioAmpPower[i]!) : pill('Voice')])
    case 'audioAmpPower':
      return list(i => [
        tube(true, (i || variant) - 1),
        i ? pill(['14 W', '55 W', '17 W', '55 W'][i - 1]!) : pill(rigOptions.audioAmpPower[variant]!),
      ])
    case 'audioAmpPreamp': {
      const all = list(i => [tube(i !== 1, i === 2 ? 1 : 0), pill(['Coupled', '1 stage', '2 stages'][i]!)])
      return variant ? all : [{ ...all[1]!, id: '0' }, all[2]!]
    }
    case 'audioAmpVoice':
      return list(i => [amp([2, 1, 0][i]!), pill(['60 Hz', '105 Hz', '28 Hz'][i]!)])
    case 'audioPedalType':
      return list(i => [pedal(i), clipped[i]!])
    case 'audioPedalFreq':
      return list(i => [
        scope(`M5 34H${7 + i * 19}q12 0 16 -20q4 20 16 20H79`),
        pill(['Low', 'Mid', 'High'][i]!),
      ])
    case 'audioCabMic':
      return labels.map((name, i) => micChoice(i, name, i ? 5 : 3))
    case 'audioCabPosition':
      return list(i => [axis(i), pill(['Center', 'Rim', 'Room'][i]!)])
    case 'audioCabSpeaker':
      return list(i => [speakerArt[i]!, pill(['1×10', '1×12', '2×12', '4×12', '4×10'][i]!)])
    case 'audioCabCapture':
      return [
        choice(fieldCapture, labels[fieldCapture]!, stage(setups[5]!), pill('8 stands'), 'Modeled speakers'),
        choice(0, labels[0]!, axis(0), pill('2 mics'), 'Modeled speakers'),
        ...captures.map((c, i) => choice(i + 1, c.name, measured(i), responses[i]!, 'Measured cabinets')),
      ]
    case 'audioCabSecond':
      return list(i => {
        const mic = i ? i - 1 : companion[variant - 1]!
        return [measured(mic), responses[mic]!]
      })
  }
}
// Reuse the SVG templates across every instance and every knob drag.
// Only these four controls change their illustrations with the patch.
type ReadChoice = (key: Choice) => number
function variantFor(key: Choice, read: ReadChoice) {
  switch (key) {
    case 'audioAmpPower':
      return read('audioAmpCircuit')
    case 'audioAmpPreamp':
      return Number(read('audioAmpCircuit') !== 0)
    case 'audioAmpValve2':
      return read('audioAmpValve')
    case 'audioCabSecond':
      return read('audioCabCapture')
    default:
      return 0
  }
}
const menus = new Map<string, ReturnType<typeof options>>()
export function modelMenu(key: Choice, read: ReadChoice, edit: (n: number) => void) {
  const variant = variantFor(key, read)
  const id = key + '/' + variant
  let choices = menus.get(id)
  if (!choices) {
    choices = options(key, variant)
    menus.set(id, choices)
  }
  const selected = read(key)
  const value = key === 'audioAmpPreamp' && !variant && selected === 1 ? 0 : selected
  return illustratedMenu(
    { label: rigDesign.controls[key][0], hint: rigDesign.advice[key], setting: key, value, options: choices },
    v => edit(Number(v)),
  )
}

const tones = [55, 110, 220, 440].map((f, i) => {
  const d = Array.from(
    { length: 75 },
    (_, j) => `${j ? 'L' : 'M'}${5 + j} ${25 - 14 * Math.sin((2 * Math.PI * (i + 1) * j) / 74)}`,
  ).join(' ')
  return choice(f, f + ' Hz', scope(d), pill('A' + (i + 1)))
})
export function frequencyMenu(value: number, edit: (n: number) => void) {
  return illustratedMenu({ label: 'Test frequency', value, options: tones }, v => edit(+v))
}
