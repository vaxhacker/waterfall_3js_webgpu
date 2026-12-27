import { html } from 'lit'
import type { Settings } from '../sim/settings'
import { jumpTo, settingPlace } from './setting-place'

/** Instruments follow the scene transport. Open its owner for edits. */
export function clockLink(host: HTMLElement, s: Settings) {
  const owner = settingPlace('audioTempo').name
  return html`<button type="button" class="clock-link" title=${'Edit tempo and swing in ' + owner}
    @click=${() => jumpTo(host, 'audioTempo')}>
    <span>Master clock ↗</span><b>${Math.round(s.audioTempo)} BPM · ${Math.round(s.audioSwing)}% swing</b>
  </button>`
}
