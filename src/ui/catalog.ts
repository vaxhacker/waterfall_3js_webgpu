import { horizonStyles, plantLayouts } from '../sim/scenery'
import {
  themes,
  planetTypes,
  moonTypes,
  boltTypes,
  stocks,
  beds,
  filters,
  distortions,
  dropObjects,
  shelters,
  horizons,
  looks,
  demos,
  plumageLevels,
  lettering,
  paths,
  regions,
  weatherTypes,
  detail,
  liquids,
  models,
  sizes,
  skies,
  spaces,
  controls,
  shapes,
  type Parameter,
  type Settings,
} from '../sim/settings'

import { waterfallShapes } from '../sim/designer'
import { nozzles } from '../sim/pour'
import { skipPatterns } from '../sim/skipping'
import { stoneColors, stoneShapes } from '../sim/stone'
import { mushrooms } from '../sim/life'
import { destination } from '../sim/modulation'
import { macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import { fixtures, lampParts } from '../sim/lighting'
import type { Field, SettingKey } from './fields'
import { searchPaths } from './paths'
import { stationControls } from '../sim/station'
import { meridianControls } from '../sim/meridian-controls'

// Share control definitions across tabs, search results and pinned settings.
export const choices = {
  path: ['Camera path', paths],
  pattern: ['Distortion', distortions],
  liquid: ['Liquid', Object.keys(liquids)],
  liquidB: ['Liquid B', Object.keys(liquids)],
  ball: ['Drop object', dropObjects],
  region: ['Landscape', regions],
  backdrop: ['Skybox', horizons],
  horizonStyle: ['Distant terrain', horizonStyles],
  plantLayout: ['Planting pattern', plantLayouts],
  bed: ['Surface', beds],
  space: ['Space', spaces],
  birdDetail: ['Macaw detail', plumageLevels],
  planetType: ['Planet style', planetTypes],
  moonType: ['Moon style', moonTypes],
  boltType: ['Lightning style', boltTypes],
  weather: ['Weather', weatherTypes],
  shelter: ['Fire setting', shelters],
  sky: ['Lighting', skies],
  look: ['Texture mode', looks],
  filter: ['Filter', filters],
  demo: ['Demoscene effect', demos],
  theme: ['Window theme', themes],
  lettering: ['Text mode', lettering],
  stock: ['Stock emulation', stocks],
  size: ['Resolution · longest edge', sizes],
  quality: ['Wave mesh & particles', detail],
  model: ['Shading view', models],
  waterfallShape: ['Waterfall shape', waterfallShapes],
  nozzle: ['Nozzle shape', nozzles],
  skipPattern: ['Throw pattern', skipPatterns],
  skipShape: ['Rock shape', stoneShapes],
  skipColor: ['Rock color', stoneColors],
  mushroom: ['Mushroom variety', mushrooms],
  shapeA: ['LFO A · Waveform', shapes],
  shapeB: ['LFO B · Waveform', shapes],
  shapeC: ['LFO C · Waveform', shapes],
  shapeD: ['LFO D · Waveform', shapes],
} as const satisfies Record<SettingKey<string>, readonly [string, readonly string[]]>

export const switches = {
  chainCompress: 'Compress external input',
  altar: 'Stone altar',
  fire: 'Campfire',
  foliage: 'Vegetation',
  hdr: 'HDR output',
  bars: 'Cinema bars',
  inverted: 'Upside down',
  trace: 'Ray-traced refraction',
  aa: 'Anti-aliasing · FXAA',
  ao: 'Ambient occlusion',
  shadows: 'Sun shadows',
  pourLocked: 'Continuous pour',
  autoSkip: 'Auto-skip stones',
  riverEnabled: 'Upstream river',
  riverLinked: 'Link to waterfall',
  syncA: 'LFO A · Sync to tempo',
  envelopeA: 'LFO A · ADSR envelope',
  loopA: 'LFO A · Loop envelope',
  syncB: 'LFO B · Sync to tempo',
  envelopeB: 'LFO B · ADSR envelope',
  loopB: 'LFO B · Loop envelope',
  syncC: 'LFO C · Sync to tempo',
  envelopeC: 'LFO C · ADSR envelope',
  loopC: 'LFO C · Loop envelope',
  syncD: 'LFO D · Sync to tempo',
  envelopeD: 'LFO D · ADSR envelope',
  loopD: 'LFO D · Loop envelope',
} satisfies Record<SettingKey<boolean>, string>

export const isChoice = (key: Field): key is keyof typeof choices => Object.hasOwn(choices, key)
export const isSwitch = (key: Field): key is keyof typeof switches => Object.hasOwn(switches, key)

// Lamp and oscillator controls repeat the same labels inside their own groups.
const lampLabels = new Map<Parameter, string>()
for (const lamp of fixtures) {
  const name = lamp[0]!.toUpperCase() + lamp.slice(1) + ' light'
  for (const part of lampParts) {
    const key = `${lamp}${part}` as const
    lampLabels.set(key, name + ' · ' + controls[key][0])
  }
}
export const sliderLabel = (key: Parameter) => lampLabels.get(key) ?? destination(key)

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

// Keep the old shortcut searchable alongside the names people see in Sound.
// A source is an action, so finding one should also offer a way to connect it.
const sourceNames = new Set([
  'audio', 'sound', 'sidechain', 'side chain', 'audio input', 'audio input sidechain',
  'audio visualizer', 'audio visualiser', 'visualizer', 'visualiser', 'open audio visualizer',
  'open audio input sidechain', 'music', 'microphone', 'mic', 'connect mic', 'tab audio',
  'share tab audio', 'audio file', 'loopback', 'water impacts',
])
export const findsAudioInput = (query: string) => sourceNames.has(normalize(query))

export const isField = (key: string): key is Field =>
  Object.hasOwn(controls, key) || Object.hasOwn(choices, key) || Object.hasOwn(switches, key)

export const settingLabel = (key: Field) =>
  isChoice(key) ? choices[key][0] : isSwitch(key) ? switches[key] : sliderLabel(key)

const fields = Object.keys({ ...controls, ...choices, ...switches }) as Field[]
const synonyms: Partial<Record<Field, string>> = {
  ...Object.fromEntries(Object.keys(meridianControls).map((key) => [key, 'meridian isles island machinery'])),
  signalTower: 'meridian isles island lighthouse beacon',
  tideWheel: 'meridian isles island waterwheel water wheel mill',
  orrery: 'meridian isles island armillary observatory planets',
  skiff: 'meridian isles island boat rowboat dinghy ferry',
  ...Object.fromEntries(
    ['stackHeight', 'windows', ...Object.keys(stationControls)].map((key) => [
      key,
      'power station substation',
    ]),
  ),
  theme: 'Interface Windows Workbench Amiga Atari ST GEOS Mac OS X macOS Macintosh XP Vista desktop',
  look: 'Guild classic Briarfall',
  skipShape: 'stone',
  skipColor: 'stone colour',
  size: 'device limits laptop macbook cap battery frame rate fps performance',
  quality: 'gpu laptop device limits quality cap rendering',
  skipRadius: 'rock size',
  skipEnglish: 'rock stone spin curve',
  spin: 'rock skip',
  chainDepth: 'audio visualizer visualiser side chain music motion strength',
  chainGain: 'audio visualizer visualiser gain mic microphone tab audio loopback audio file',
  chainAdapt: 'music volume sensitivity mic microphone tab audio',
  chainHysteresis: 'gate closing margin',
  chainAdsr: 'trigger blend envelope',
  senseContacts: 'water impacts sensors',
  audioLevel: 'sound master volume playback speakers',
}
const index = fields.map((key) => {
  const label = normalize(settingLabel(key))
  const options = isChoice(key) ? choices[key][1].join(' ') : ''
  const qualified = searchPaths(key).map((path) => normalize(path) + ' ' + label)
  const text = normalize([...qualified, key, synonyms[key], key.replace(/[A-Z]/g, ' $&'), options].join(' '))
  return { key, label, qualified, text }
})

export function searchSettings(query: string, scene?: Settings) {
  const value = normalize(query)
  if (!value) return []
  const words = value.split(' ')
  // “mic” should find the microphone before “Mica glints” and “Micro normals”.
  const whole = ' ' + value + ' '
  const score = ({ label, qualified, text }: (typeof index)[number]) => {
    if (label === value || qualified.includes(value)) return 0
    if (label.startsWith(value + ' ')) return 1
    if ((' ' + label + ' ').includes(whole)) return 2
    if ((' ' + text + ' ').includes(whole)) return 3
    if (label.startsWith(value)) return 4
    return label.includes(value) ? 5 : 6
  }
  const matches = (text: string) => words.every((word) => text.includes(word))
  const results = index.filter(({ text }) => matches(text))
  // Keep both the fixed slot number and its scene-specific name searchable.
  if (scene)
    macros(scene).forEach(({ label }, i) => {
      const key = macroKeys[i]!
      const name = normalize(label)
      const text = name + ' macro ' + (i + 1)
      if (matches(text) && !results.some((entry) => entry.key === key))
        results.push({ key, text, label: name, qualified: [text] })
    })
  return results
    .map((entry) => ({ key: entry.key, label: entry.label, score: score(entry) }))
    .sort((a, b) => a.score - b.score || a.label.localeCompare(b.label))
    .map(({ key }) => key)
}

const storageKey = 'cascade.pins.v1'
export function readPins(): Field[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (Array.isArray(saved)) return [...new Set(saved.filter((key): key is Field => typeof key === 'string' && isField(key)))]
  } catch {
    // Storage can be unavailable in private windows and local files.
  }
  return []
}

export function writePins(pins: readonly Field[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(pins))
  } catch {
    // The current inspector still works when storage is unavailable.
  }
}
