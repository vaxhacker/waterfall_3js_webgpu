import { sliderLabel } from '../settings/catalog'
import { modelIds, modelKeys } from '../buildings/worlds/wrlds-settings'
import { blendNames, shareOf } from '../../simulation/water/liquids/liquid-mix'
import { moteLayers } from '../../simulation/air/motes/mote-layers'
import { lichenGrows, mossGrows } from '../../simulation/plants/moss/moss'
import { moteCounts } from '../../simulation/air/motes/motes'
import { sceneMask } from '../../simulation/modulation/scene-signals'
import { syrupShare } from '../../simulation/water/liquids/syrup'
import { displayActive } from '../../simulation/picture/film/philter'
import { html, nothing } from 'lit'
import { activeFilter, activeProfile } from '../../simulation/camera/lens/lens-profiles'
import { colorTargets } from '../../simulation/picture/color/color'
import { anySolo, busAudible, mixerBuses, mixKey, type MeterId } from '../../simulation/sound/mixer/mixer'
import { hasSaver } from '../../simulation/picture/saver/saver-programs'
import { textureIds, type Parameter, type Settings } from '../../simulation/settings/settings'
import { bandEnabled, bands, zones } from '../../simulation/picture/zones'
import { sendKey } from '../../simulation/picture/zone-effects'
import { fallsLook } from '../../simulation/water/falls/real-falls'
import { appDirectory, appGlyph, type AppId } from './app-directory'
import { definitionOf } from './apps'
import type { Field } from '../settings/fields'
import { returnStatus } from '../sound/mixer/return-status'
import { sensorRoute } from '../modulation/sensors/sensor-layout'
import { mixerAddress } from '../sound/mixer/mixer-address'
import { instrumentFor, instrumentOn } from './instrument-catalog'

const extras = {
  Master: 'M4 3v18m8-18v18m8-18v18M1 8h6v3H1ZM9 14h6v3H9ZM17 5h6v3h-6Z',
  TapeA: 'M8 7l-5 5 5 5M4 12h10a5 5 0 0 0 0-10M12 17h4a6 6 0 0 0 6-6',
  TapeB: 'M4 9v6M8 6v12M12 3v18M16 6v12M20 9v6',
}
function glyph(path: string, size: number) {
  return html`<svg class="app-icon" style=${size < 18 ? "vertical-align:middle;pointer-events:none;margin-inline-end:4px" : nothing} aria-hidden="true" width=${size} height=${size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7">
    <path d=${path} /></svg>`
}

export const appIcon = (id: AppId, size = 20) => glyph(appGlyph(id), size)
export function sourceIcon(id: MeterId, size = 18) {
  if (id === 'TapeA' || id === 'TapeB' || id === 'Master') return glyph(extras[id], size)
  const app = instrumentOn(id)
  return appIcon(app ?? 'spectra', size)
}
export function ownerIcon(key: Field, path = '') {
  const app = instrumentFor(key)
  const mixer = app ? undefined : mixerAddress(key)
  if (app || path.startsWith('Color')) return appIcon(app ?? 'color', 14)
  return mixer ? sourceIcon(mixer.track, 14) : nothing
}
export function appBus(id: AppId) {
  if (id === 'mixer') return 'Master'
  const app = appDirectory[id]
  return 'bus' in app ? app.bus : undefined
}

const strips = new Map(mixerBuses.map(item => [item.id, item]))

/** Enabled is a property of the saved strip. A dry peak is a separate,
 * observed quantity. For example, lowering Dry leaves the sends audible. */
export function sourceStatus(s: Settings | undefined, id: MeterId, solo = s && anySolo(s), owner?: AppId) {
  if (!s || id === 'Master') return ''
  if (id === 'TapeA' || id === 'TapeB') return returnStatus(s, id)
  if (s[mixKey(id, 'Mute')] >= .5) return 'Muted'
  if (!busAudible(s, id, solo)) return 'Solo excluded'
  if (s[mixKey(id, 'Dry')] <= -60) return 'Dry off'
  if (strips.get(id)?.sources.every(key => !s[key] || (owner && instrumentFor(key) !== owner))) return 'Source off'
  return ''
}

function grading(s: Settings) {
  if (colorTargets.some(id => s[`tint${id}Amount`])) return 'Scene tints'
  if (zones.some(id => s[`zone${id}Shift`] || s[`zone${id}Brightness`] ||
    s[`zone${id}Saturation`] || s[`zone${id}Crayon`])) return 'Material adjustments'
  if (s.gradeBypass || !s.gradeMix) return ''
  if (s.paletteAmount) return 'Palette'
  if (s.toneMix) return 'Tone curve'
  if (s.eqMix && (s.neutralBrightness || s.neutralTint || bands.some(n => bandEnabled(s, n) && s[`eq${n}Amount`] &&
    (s[`eq${n}Shift`] || s[`eq${n}Brightness`] || s[`eq${n}Saturation`] || s[`eq${n}Vibrance`])))) return 'Color EQ'
  return ''
}

// Use the effect's controls, independently of whether its editor is open.
export function sceneActivity(id: AppId, s?: Settings) {
  if (!s) return ''
  const defined = definitionOf(id)
  if (defined) return defined.active?.(s) ?? ''
  switch (id) {
    case 'resort': return s.resortEnabled ? 'Swimming pool' : ''
    case 'hall': return !s.hallBypass && s.hallBays > 0 ? 'Gallery' : ''
    case 'saver': return !s.saverBypass && hasSaver(s) ? 'Screensaver layers' : ''
    case 'beamz': {
      const lamps = +!!s.keyPower + +!!s.fillPower + +!!s.rimPower
      return lamps ? lamps === 1 ? '1 lamp' : `${lamps} lamps` : ''
    }
    case 'suno': return s.sunlight ? s.sky : ''
    case 'moonbeamz': return (s.orreryEnabled ? s.orreryMoonRadius : s.moon) && s.moonLight ? s.moonShafts ? 'Moon beams' : 'Moonlight' : ''
    case 'orrery': return s.orreryEnabled ? 'Orbital motion' : ''
    case 'wrlds': return modelIds.filter(model => s[modelKeys[model]] > 0).map(model => sliderLabel(modelKeys[model])).join(' + ')
    case 'designer': return s.flow ? 'Water flow' : ''
    case 'headworks': return !s.worksEnabled ? '' : s.fallDirection <= 0 ? 'Held' : 'Gate control'
    case 'flood': return s.floodEnabled && !s.hardFloor ? 'Flood cycle' : ''
    case 'whitewater': return s.flow ? 'Falling water' : ''
    case 'stacks': return ['Surge', 'Kinds'].includes(fallsLook(s)) ? 'Surges' : ''
    case 'foam': return s.flow && s.foam ? 'Pool foam' : ''
    case 'waterway': return s.riverEnabled || s.waterwayEntry !== 'Match' ? 'Waterway' : ''
    case 'river': return !s.riverEnabled ? '' : s.riverLinked ? 'River channel' : 'Independent river'
    case 'icicle': return s.freeze > 0 ? 'Ice' : ''
    case 'spheres': return s.orbCount >= .5 ? 'Suspended spheres' : ''
    case 'liquid': return blendNames(s).join(' + ')
    case 'gallium': return shareOf(s, 'Liquid metal') > 0 ? 'Liquid metal' : ''
    case 'caldera': return shareOf(s, 'Magma') > 0 ? 'Magma' : ''
    case 'walker': return syrupShare(s) > 0 ? 'Syrup' : ''
    case 'altar': return !s.altar ? '' : s.sigil ? s.altarMark : s.altarForm
    case 'droplets': return s.flow && s.spray ? 'Spray' : ''
    case 'growroom': return !s.foliage ? '' : s.hemp ? s.hempForm : s.shrubs || s.grass || s.foreground ? 'Banks' : ''
    case 'pelt': return [mossGrows(s) && 'Moss', lichenGrows(s) && 'Lichen'].filter(Boolean).join(' + ')
    case 'hush': return s.deer ? 'Deer' : ''
    case 'oldgrowth': return !s.redwoods ? '' : s.redwoodKind === 'Giant sequoia' ? 'Sequoias' : 'Redwoods'
    case 'tinsel': return s.xmasTrees ? 'Christmas trees' : ''
    case 'dryft': {
      const layers = moteCounts(s).slice(0, moteLayers.length).filter(Boolean).length
      return layers ? layers === 1 ? '1 layer' : `${layers} layers` : ''
    }
    case 'campfire': return s.fire ? 'Campfire' : ''
    case 'forecast': return s.weather !== 'Clear' && s.rain ? s.weather : s.lightning ? 'Lightning' : ''
    case 'skybox': return s.backdrop === 'Landscape' ? '' : s.backdrop
    case 'chroma': return s.dyeEnabled && s.riverEnabled ? s.dyeHold ? 'Held print' : 'Dye' : ''
    case 'grip': return s.diveEnabled ? 'Waterline' : s.path !== 'Manual' ? s.path : s.breath ? 'Sway' : ''
    case 'lens': return activeProfile(s) !== 'Original' || activeFilter(s) !== 'None' || s.lensMm || s.followFocus || (s.aperture && textureIds.indexOf(s.look) >= 2) ? 'Lens' : ''
    case 'textures': return s.look
    case 'darkroom':
      if (s.filmBypass || !s.filmWet) return ''
      if (s.grain || s.contrast !== 1 || s.localContrast || (s.stock !== 'Neutral' && s.filmMix)) return 'Film'
      return s.halation && zones.some(z => s[sendKey('halation', z)]) ? 'Halation' : ''
    case 'philter': return displayActive(s) ? s.filter : ''
    case 'demo':
      return !s.demoBypass && s.demo !== 'Off' && s.demoMix && zones.some(z => s[sendKey('demoMix', z)]) ? s.demo : ''
    case 'julia':
      return !s.juliaBypass && s.julia && zones.some(z => s[sendKey('julia', z)]) ? 'Fractal orbit' : ''
    case 'bash':
      return !s.bashBypass && s.glitch && zones.some(z => s[sendKey('glitch', z)]) ? 'Distortion' : ''
    case 'color': return grading(s)
    case 'sensor': return sceneMask(s) ? 'Scene routing' : ''
    case 'input': return (Object.keys(s.routes) as Parameter[]).some(key => ((s.routes[key] ?? 0) & 16) && !sensorRoute(s.chainLanes[key] ?? 0, false)) ? 'Sidechain routing' : ''
    case 'lfo': return Object.values(s.routes).some(mask => (mask ?? 0) & 15) ? 'LFO routing' : ''
    default: return ''
  }
}
