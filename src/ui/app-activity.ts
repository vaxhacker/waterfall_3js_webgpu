import { sourceOn } from '@waterfallsim/studio/scene/arrival'
import { colorTargets } from '@waterfallsim/studio/scene/color'
import { anySolo, busAudible, mixerBuses, mixKey, type MeterId } from '@waterfallsim/studio/scene/mixer'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { bandEnabled, bands, zones } from '@waterfallsim/studio/scene/zones'
import { type AppId, appDirectory, appGlyph } from '@waterfallsim/studio/ui/app-directory'
import { definitionOf } from '@waterfallsim/studio/ui/apps'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { instrumentFor, instrumentOn } from '@waterfallsim/studio/ui/instrument-catalog'
import { mixerAddress } from '@waterfallsim/studio/ui/mixer-address'
import { returnStatus } from '@waterfallsim/studio/ui/return-status'
import { sensorRoute } from '@waterfallsim/studio/ui/sensor-layout'
import { html, nothing } from 'lit'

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
  const strip = strips.get(id)
  if (strip && (id === 'Falls' ? !sourceOn(s, strip) :
    strip.sources.every(key => !s[key] || (owner && instrumentFor(key) !== owner)))) return 'Source off'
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
    case 'color': return grading(s)
    case 'input': return (Object.keys(s.routes) as Parameter[]).some(key => ((s.routes[key] ?? 0) & 16) && !sensorRoute(s.chainLanes[key] ?? 0, false)) ? 'Sidechain routing' : ''
    default: return ''
  }
}
