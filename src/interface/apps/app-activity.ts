/**
 * The icon of an app, a strip or a setting, and what each of them does in the
 * current scene.
 */
import { html, nothing } from 'lit'
import { anySolo, busAudible, mixerBuses, mixKey, type MeterId } from '../../simulation/sound/mixer/mixer'
import type { Settings } from '../../simulation/settings/settings'
import { appDirectory, appGlyph, type AppId } from './app-directory'
import type { Field } from '../settings/fields'
import { returnStatus } from '../sound/mixer/return-status'
import { mixerAddress } from '../sound/mixer/mixer-address'
import { instrumentFor, instrumentOn, instruments, isInstrument } from './instrument-catalog'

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
  return isInstrument(id) ? instruments[id].bus : undefined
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

/** What an app does in this scene, for its light in the menu. It goes by the
 * effect's own controls, whether or not a window is open. */
export const sceneActivity = (id: AppId, s?: Settings) => (s && appDirectory[id].active?.(s)) ?? ''
