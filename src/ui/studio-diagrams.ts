import { glueModels } from '../sim/glue-models'
import { glueDiagrams } from './glue-response'
import { html, svg } from 'lit'
import { mistbankOptions } from '../sim/mistbank-design'
import { tapeStocks } from '../sim/coating-design'
import { clocks, converterBanks, converterFilters, filterPositions, filterTypes, noiseTypes, quantizers,
  valvePositions } from '../sim/converter-design'
import { coilNames } from '../sim/echo-reel-design'
import { flightModes } from '../sim/flight-design'
import { scriptureCadences, scriptureLandings, scriptureTimings } from '../sim/scripture-design'
import { valveModels } from '../sim/valve-design'
import { tankNames } from '../sim/vintage-room-design'
import type { FaceChoice } from './face-picker'
import type { PictureOption } from './picture-choice'

// Choice diagrams are schematic. The scopes on each device read live signals.
type Sketch = readonly [trace: string, reference?: string]
const flat = 'M5 9H67'
const low = 'M5 9H28C40 9 43 32 67 32'
const ramp = 'M7 33L65 5'
const zero = 'M5 19H67M36 4V34'
const wire = 'M4 19H68'
const chip = 'M27 10H45V28H27ZM30 22H34V18H38V14H42'
const head = 'M28 19H44M33 16L36 12L39 16M33 22L36 26L39 22'
const before = 'M5 19a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M9 16H19M11 23L14 20L17 23'
const after = 'M49 19a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M53 16H63M55 23L58 20L61 23'
const links = 'M5 19H27M45 19H67'
const spring = 'M4 19h8q3 -19 6 0t6 0t6 0t6 0t6 0t6 0t6 0t6 0h8'
function rhythm(places: number[], answering = false): Sketch {
  const ticks = places.map(i => `M${6 + i * 4} ${answering && i >= 8 ? '20v10' : '8v11'}`)
  return [ticks.join(''), 'M4 19H68M6 26v4M22 26v4M38 26v4M54 26v4']
}
const eighths = [0, 2, 4, 6, 8, 10, 12, 14]
function landing(at: number): Sketch {
  const x = 7 + at * 20
  return [`M${x} 14h16v10h-16Z`, 'M7 19h56']
}
const diagrams = new Map<readonly string[], readonly Sketch[]>([
  [mistbankOptions.audioMistClock, [
    ['M6 28L20 12L35 26L47 10L66 22', wire],
    rhythm([0]), rhythm([0, 8]), rhythm([0, 4, 8, 12]), rhythm(eighths),
    rhythm(Array.from({ length: 16 }, (_, i) => i)),
    // At the shortest intervals zoom in to one beat.
    ...[8, 16].map((count): Sketch => [
      Array.from({ length: count }, (_, i) => `M${6 + i * 60 / count} 6v13`).join(''),
      'M4 19H68M6 25v6M66 25v6',
    ]),
  ]],
  [mistbankOptions.audioMistFeel, [
    rhythm([0, 4, 8, 12]), rhythm([0, 8/3, 16/3, 8, 32/3, 40/3]), rhythm([0, 6, 12]),
  ]],
  [mistbankOptions.audioMistMode, [
    ['M7 12H65M7 26H65', 'M7 19H65'], ['M7 10L36 19L65 10M7 28L36 19L65 28', wire],
  ]],
  // Both return EQs share one option list.
  [mistbankOptions.audioMistEarlyShape, [
    ['M5 7H24C36 7 36 24 48 24H67', 'M5 24H67'],
    ['M5 24H16C27 24 26 6 36 6S45 24 56 24H67', 'M5 24H67'],
    ['M5 24H24C36 24 36 7 48 7H67', 'M5 24H67'],
  ]],
  [filterTypes, [
    [flat], [low], ['M5 32C29 32 32 9 44 9H67'],
    ['M5 32C22 32 24 7 36 7S50 32 67 32'], ['M5 9H23C32 9 32 32 36 32S40 9 49 9H67'],
  ]],
  [converterFilters, [[flat], [low]]],
  [quantizers, [
    [ramp, zero], ['M7 31H18V25H30V19H42V13H54V7H65', zero],
    ['M7 34H12V28H24V22H36V16H48V10H60V4H65', zero],
  ]],
  [noiseTypes, [['M5 32L36 6L67 32', 'M5 32H67'], ['M15 32V10H57V32', 'M5 32H67']]],
  [clocks, [
    ['M4 19H12V9H20V6H28V12H36V23H44V31H52V29H60V19H68', 'M4 19Q20 -9 36 19T68 19'],
    ['M4 19Q20 -9 36 19T68 19'],
  ]],
  [converterBanks, [
    ['M23 19H54M23 13V25M54 13V25', wire],
    ['M6 19H66M6 13V25M66 13V25', wire],
  ]],
  [filterPositions, [
    ['M5 11H10Q15 11 18 21T24 27', chip + 'M45 19H67'],
    ['M48 11H53Q58 11 61 21T67 27', chip + 'M5 19H27'],
  ]],
  [valvePositions, [[before, chip + links], [after, chip + links], [before + after, chip + links]]],
  [valveModels, [
    [ramp, zero], ['M6 30C26 30 32 8 44 8H66', ramp], ['M6 32C28 31 46 6 66 6', ramp],
  ]],
  [tapeStocks, [
    ['M6 31C27 31 45 7 66 7', zero],
    ['M6 30C40 30 22 8 66 8C39 8 53 30 6 30Z', zero],
    ['M6 33C37 33 30 5 66 5C37 5 42 33 6 33Z', zero],
  ]],
  [flightModes, [
    [wire, 'M12 15V9H57V15'], ['M5 19H67M14 19V7H58V19M14 19V31H58V19', head],
  ]],
  [tankNames, [
    ['M5 31H9V4V31H16V17V31H25V10V31H32V22V31H38V15V31H46V25V31H52V23V31H60V28V31H67'],
    ['M5 6H12V11H19V15H26V19H33V22H40V25H47V27H54V29H61V30H67', 'M5 32H67'],
    ['M5 19Q11 -8 17 19T29 19Q35 2 41 19T53 19Q60 9 67 19', 'M5 7Q22 7 66 17M5 31Q22 31 66 21'],
    [spring, 'M4 7H68M4 31H68'],
    ['M5 32Q10 6 30 6H43V32H67', 'M5 32H67M43 5V32'],
  ]],
  [coilNames, [[spring], [spring, 'M6 8l5 -4 5 8 5 -8 5 8 5 -8 5 8 5 -8 5 8 5 -8 5 8 5 -8 5 4M6 30l5 -4 5 8 5 -8 5 8 5 -8 5 8 5 -8 5 8 5 -8 5 8 5 -8 5 4']]],
  [scriptureTimings, [
    ['M6 20Q12 4 19 19T31 19T40 19T46 19T57 19L66 19'], rhythm([0, 4, 8, 12]),
  ]],
  [scriptureLandings, [landing(0), landing(2), landing(1)]],
  [scriptureCadences, [
    rhythm(eighths), rhythm([0, 3, 6, 8, 11, 14]), rhythm(Array.from({ length: 12 }, (_, i) => i * 4 / 3)),
    rhythm([0, 4, 8, 12]), rhythm(eighths, true),
  ]],
])
// Short captions fit directly under each drawing. Keep the full names
// on the radio buttons for assistive technology and voice control.
const patterns = new Map<readonly string[], readonly PictureOption[]>()
for (const [names, labels] of [
  [scriptureTimings, scriptureTimings],
  [scriptureLandings, ['First', 'Last', 'Picked']],
  [scriptureCadences, ['Even', 'Dotted', 'Triplets', 'Slow', 'Reply']],
] as const) {
  const traces = diagrams.get(names)
  if (!traces) continue
  patterns.set(names, names.map((name, i) => {
    const [trace, reference] = traces[i] ?? ['']
    return { id: name, label: labels[i] ?? name, name,
      picture: html`<svg aria-hidden="true" viewBox="0 0 72 38" fill="none" stroke="currentColor">
        ${reference ? svg`<path d=${reference} opacity=".55" stroke-width="1.6"/>` : ''}
        <path d=${trace} stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    }
  }))
}
export const rhythmChoices = (names: readonly string[]) => patterns.get(names)

const illustrated = new WeakMap<readonly string[], readonly FaceChoice[]>()

export function studioDiagrams(names: readonly string[]) {
  // Only build the seven reference traces when someone opens a Glue
  // control. Browsing a different instrument shouldn't run its detector.
  if (names === glueModels && !diagrams.has(names)) diagrams.set(names, glueDiagrams())
  const paths = diagrams.get(names)
  if (!paths || paths.length !== names.length) return
  const ready = illustrated.get(names)
  if (ready) return ready
  const choices = names.map((name, i) => {
    const [trace, reference] = paths[i]!
    return { id: name, label: name, diagram: html`<svg aria-hidden="true" viewBox="0 0 72 38" width="72" height="38">
      <rect width="72" height="38" rx="4" fill="#081b20"/>
      <path d="M5 9H67M5 19H67M5 29H67M20 4V34M36 4V34M52 4V34" stroke="#254045" fill="none"/>
      ${reference ? svg`<path d=${reference} fill="none" stroke="#e9b46d" stroke-width="1.4"/>` : ''}
      <path d=${trace} stroke="#93edd5" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.2" fill="none"/>
    </svg>` }
  })
  illustrated.set(names, choices)
  return choices
}
