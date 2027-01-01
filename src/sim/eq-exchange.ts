import {
  autoThreshold, bandID, bands, eqKey, filterChoices, movingFields, outputEQControls, outputEQDefaults, type EQField, type Tuning,
} from '@waterfallsim/sdk/audio/eq/bands'

// A file describes the authored EQ, including any dormant second curve.
// The mixer translates these Master addresses to the destination strip.
// Never serialize a live modulation frame, device rate or routing here.
type Curve = Tuning<'audio'>
type Cell = readonly [field: EQField, choices?: readonly string[]]
const format = 'Tideglass EQ,1'
const header = 'Curve,Band,Enabled,Shape,Hz,Gain dB,Q'
// Bands that move add columns and a new number. A curve that stands still is
// written the old way, so that older editions can open it.
const movingFormat = 'Tideglass EQ,2'
const movingHeader = header + ',Range dB,Threshold dB,Attack %,Release %,Spectral'
const firmFormat = 'Tideglass EQ,3'
const firmHeader = movingHeader + ',Firm'
const auto = 'Auto'
const toggle = ['0', '1']

// These names are part of the file format. Keep them separate from UI
// captions so editing a label or translating an editor cannot break a file.
const globals = new Map<string, Cell>([
  ['Mode', ['Mode', ['Stereo', 'Mid/Side', 'Left/Right']]],
  ['Engine', ['Engine', ['Classic', 'Minimum', 'Linear STD', 'Linear High', 'Linear Max',
    'Matched', 'Linear STD Matched', 'Linear High Matched', 'Linear Max Matched', 'Natural']]],
  ['Oversample', ['Oversample', toggle]],
  ['Bypass', ['Bypass', toggle]],
  ['Mix %', ['Mix']],
  ['Trim dB', ['Trim']],
  ['Low cut Hz', ['LowCut']],
  ['High cut Hz', ['HighCut']],
  ['Gain scale %', ['Scale']],
  ['Adaptive Q', ['Adaptive', toggle]],
  ['Width %', ['Width']],
])

// A cut's slope distinguishes filters of the same type. Derive it from
// the number of second-order stages, keeping the numeric codes internal.
const steep = (stages: number) => stages === 1 ? '' : ' ' + 12 * stages + ' dB/oct'
const shapes = filterChoices.map(([, type, stages]) => ({
  peaking: 'Bell' + steep(stages), lowshelf: 'Low shelf' + steep(stages), highshelf: 'High shelf' + steep(stages),
  notch: 'Notch', bandpass: 'Band-pass',
  highpass: 'Low cut ' + 12 * stages + ' dB/oct', lowpass: 'High cut ' + 12 * stages + ' dB/oct',
})[type])

// Primary means Stereo, Mid or Left. Secondary means the stored
// second curve, Side or Right. Editing Mode never renames a band.
const rows = new Map<string, Cell[]>()
const movingRows = new Map<string, Cell[]>()
const firmRows = new Map<string, Cell[]>()
for (const lane of [0, 1] as const) {
  for (const [index, band] of bands.entries()) {
    const id = bandID(lane, band.id)
    const curve = lane ? 'Secondary' : 'Primary'
    rows.set(curve + ',' + (index + 1), [
      [`${id}On`, toggle], [`${id}Type`, shapes], [`${id}Hz`], [`${id}Gain`], [`${id}Q`],
    ])
    firmRows.set(curve + ',' + (index + 1), [[`${id}Firm`, toggle]])
    movingRows.set(curve + ',' + (index + 1), [
      [`${id}Range`], [`${id}Threshold`], [`${id}Attack`], [`${id}Release`], [`${id}Spectral`, toggle],
    ])
  }
}

function checked(field: EQField, value: number) {
  // The saved range is wider than the active dial for some shapes. A
  // shelf still owns the Q of its previous bell. Do not clamp it away.
  const [, min, max] = outputEQControls[eqKey('audio', field)]
  if (!Number.isFinite(value) || value < min || value > max)
    throw Error(`EQ ${field} must be between ${min} and ${max}.`)
  return value
}

export function writeEQCurve(settings: Curve): string {
  function formatCell([field, choices]: Cell) {
    const value = checked(field, settings[eqKey('audio', field)])
    if (choices) {
      // Older JSON files allow fractional selectors. Resolve them at
      // the same half step as playback, without changing continuous data.
      const label = choices[Math.round(value)]
      if (label === undefined) throw Error(`Invalid EQ ${field} choice.`)
      return label
    }
    if (field.endsWith('Threshold') && value > 0) return auto
    // Use round-trip precision rather than the dial's display step.
    return Object.is(value, -0) ? '-0' : String(value)
  }

  // The same number of columns throughout, including the first two-column
  // section. Only finite numbers and closed vocabulary names enter the CSV.
  const moves = [...movingRows.values()].flat().some(([field]) => {
    const key = eqKey('audio', field)
    return checked(field, settings[key] ?? outputEQDefaults[key]) !== outputEQDefaults[key]
  })
  const firm = [...firmRows.values()].flat().some(([field]) => {
    const key = eqKey('audio', field)
    return checked(field, settings[key] ?? outputEQDefaults[key]) >= .5
  })
  const rest = ','.repeat(firm ? 11 : moves ? 10 : 5)
  const lines = [(firm ? firmFormat : moves ? movingFormat : format) + rest]
  for (const [name, cell] of globals) lines.push(name + ',' + formatCell(cell) + rest)
  lines.push(firm ? firmHeader : moves ? movingHeader : header)
  for (const [name, cells] of rows)
    lines.push(name + ',' + [...cells, ...(firm || moves ? movingRows.get(name)! : []), ...(firm ? firmRows.get(name)! : [])].map(formatCell).join(','))
  return lines.join('\r\n') + '\r\n'
}

// Accept the common spreadsheet variants (BOM, CRLF and quoted cells).
// This schema has no free text. Commas, quotes and line breaks inside
// cells would be invalid in every column and are rejected at validation.
function cells(line: string) {
  return line.split(',').map(value => value.trim().replace(/^"([^"]*)"$/, '$1'))
}

export function readEQCurve(text: string): Curve {
  // Bound work before splitting arbitrary input. Legitimate files are
  // about one kilobyte, even with high-precision numbers and long names.
  if (text.length > 16384) throw Error('EQ curve is too large.')
  const lines = text.trim().split(/\r\n?|\n/)
  const pairs = globals.size + 1
  if (lines.length !== pairs + 1 + rows.size) throw Error('Expected a complete EQ curve with 16 bands.')

  // Construct a new value only from the declared cells. Until every
  // global and band has been seen once, no partial patch can escape.
  const curve: Partial<Curve> = {}
  let moves = false, firm = false
  function read([field, choices]: Cell, value: string, line: number) {
    const key = eqKey('audio', field)
    if (Object.hasOwn(curve, key)) throw Error(`Duplicate EQ row at line ${line}.`)
    if (choices) {
      const index = choices.indexOf(value)
      if (index < 0) throw Error(`Invalid EQ ${field} choice at line ${line}.`)
      curve[key] = index
      return
    }
    if (field.endsWith('Threshold') && value === auto) {
      curve[key] = autoThreshold
      return
    }
    // Number alone accepts blanks and hexadecimal. Require a complete
    // decimal token. Scientific notation preserves very small gains.
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value))
      throw Error(`Invalid EQ number at line ${line}.`)
    curve[key] = checked(field, Number(value))
  }

  for (const [index, line] of lines.entries()) {
    const parts = cells(line)
    if (index < pairs) {
      if (index === 0) firm = parts.slice(0, 2).join(',') === firmFormat
      if (parts.length < 2 || parts.length > (firm ? 13 : 12) || parts.slice(2).some(Boolean))
        throw Error(`Invalid EQ columns at line ${index + 1}.`)
      if (index === 0) {
        moves = firm || parts.slice(0, 2).join(',') === movingFormat
        if (!moves && parts.slice(0, 2).join(',') !== format) throw Error('Unknown EQ curve format.')
        continue
      }
      const cell = globals.get(parts[0]!)
      if (!cell) throw Error(`Unknown EQ setting at line ${index + 1}.`)
      read(cell, parts[1]!, index + 1)
    } else if (index === pairs) {
      if (parts.join(',') !== (firm ? firmHeader : moves ? movingHeader : header)) throw Error('Invalid EQ band header.')
    } else {
      const name = parts[0] + ',' + parts[1]
      const row = [...rows.get(name) ?? [], ...(moves && movingRows.get(name) || []), ...(firm && firmRows.get(name) || [])]
      if (!row.length || parts.length !== row.length + 2) throw Error(`Invalid EQ band at line ${index + 1}.`)
      for (const [i, cell] of row.entries()) read(cell, parts[i + 2]!, index + 1)
    }
  }
  // Only omitted generations receive defaults. A v2 curve keeps all five original dials.
  if (!firm) for (const lane of [0, 1] as const) for (const band of bands) for (const field of movingFields) {
    const key = eqKey('audio', `${bandID(lane, band.id)}${field}`)
    if (!moves || field === 'Firm') curve[key] = outputEQDefaults[key]
  }
  return curve as Curve
}
