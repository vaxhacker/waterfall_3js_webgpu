import { html, nothing } from 'lit'
import type { Settings } from '../sim/settings'
import { settingLabel } from './catalog'
import { emit } from './events'
import type { Field } from './fields'
import { foamAppKeys, foamIdle, type FoamKey } from './foam-settings'
import { frondzIdle, frondzKeys } from './frondz-settings'
import { settingEntry } from './setting-entry'

/** Use the same conditions as the app. A hint must never turn a feature on. */
export function guidance(key: Field, scene: Settings) {
  const entry = settingEntry(key, scene)
  if (entry.hint) return entry
  if (frondzKeys.includes(key) && frondzIdle(key, scene))
    return { focus: 'palms' as const, hint: 'Plant palms first.' }
  if (foamAppKeys.some(k => k === key)) {
    const hint = foamIdle(scene, key as FoamKey)
    if (hint) return { focus: scene.foam <= 0 ? 'foam' as const : hint === 'Only water has bubbles' ? 'liquid' as const : 'foamFilm' as const, hint }
  }
  const falling = scene.foliage && (scene.leafFall || scene.routes.leafFall)
  if (key === 'rain' || key === 'flakes' || key === 'slant' || (key === 'fallSpeed' && !falling) || key === 'snowCover' || key === 'fluff') {
    if (scene.weather === 'Clear') return { focus: 'weather' as const, hint: 'Weather is Clear.' }
    if ((key === 'snowCover' || key === 'fluff') && scene.weather !== 'Snow' && scene.weather !== 'Blizzard')
      return { focus: 'weather' as const, hint: 'Choose Snow or Blizzard.' }
    if (key !== 'rain' && !scene.rain && !scene.routes.rain) return { focus: 'rain' as const, hint: 'Intensity is zero.' }
  }
  return
}

export function guidanceLink(host: HTMLElement, key: Field, scene: Settings) {
  const reason = guidance(key, scene)
  if (!reason) return nothing
  return html`<div class="reason"><small>Inactive · ${reason.hint}</small>
    <button @click=${() => emit(host, 'choose-setting', reason.focus)}>Show ${settingLabel(reason.focus)}</button></div>`
}
