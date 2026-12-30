import { html, nothing, svg } from 'lit'
import { rigDesign, rigOptions, rigPrograms, type RigEffect, type RigKey } from '@waterfallsim/studio/scene/guitar-design'
import { colorPower } from '@waterfallsim/studio/scene/color-design'
import { InsertDevice } from '@waterfallsim/studio/ui/insert-device'
import styles from './styles/guitar-device.css'

// The illustrations identify the selected hardware, even with audio stopped.
function valves(hot: number) {
  return svg`<defs>
    <linearGradient id="glass">
      <stop stop-color="#ab9c80"/><stop offset=".13" stop-color="#493326"/><stop offset=".35" stop-color="#241c19"/>
      <stop offset=".74" stop-color="#120f10"/><stop offset="1" stop-color="#a49484"/>
    </linearGradient>
    <radialGradient id="ember"><stop stop-color="#ffe088"/><stop offset=".36" stop-color="#ff7d28"/>
      <stop offset="1" stop-color="#f83c0a" stop-opacity="0"/></radialGradient>
  </defs>
  ${[40, 105, 170].map((x,i) => svg`<g transform="translate(${x} 0)">
    <path d="M-22 80V23Q-22 15 -10 13L0 9L10 13Q22 15 22 23V80Z" fill="url(#glass)" stroke="#d8c7a897"/>
    <path d="M-7 77V22M7 77V22" stroke="#98826b" stroke-width="3"/>
    <rect x="-15" y="26" width="30" height="38" rx="2" fill="#130f0e" stroke="#b38153"/>
    <path d="M-11 28V61H11V28M-4 28V61H4V28" fill="none" stroke="#564538" stroke-width="3"/>
    <g opacity=${hot}>
      <ellipse cy="65" rx="27" ry="19" fill="url(#ember)"/>
      <ellipse cy="26" rx="20" ry="10" fill="url(#ember)"/>
      <path d="M-3 65V27H3V65" fill="none" stroke="#ff8b3d" stroke-width="1.8"/>
    </g>
    <path d="M-19 26V55M16 18Q19 21 19 30" stroke="#fff4d599" stroke-width="2" stroke-linecap="round"/>
    <rect x="-23" y="76" width="46" height="9" rx="2" fill="url(#glass)" stroke="#150f0d"/>
    <path d="M-21 78H21" stroke="#ddc3a6"/>
    <path d="M-13 85V90M-6 85V90M6 85V90M13 85V90" stroke="#c59961" stroke-width="3"/>
    <text y="50" text-anchor="middle" font-size="10" fill="#ffedcb">V${i + 1}</text>
  </g>`)}`
}

function speakers(index: number, position: number, condenser: boolean, blend: number) {
  const cones = index < 2 ? [[75, 48]] : index === 2 ? [[46, 48], [106, 48]] : [[53, 27], [97, 27], [53, 69], [97, 69]]
  const r = [29, 36, 28, 20, 17][index]!
  function mic(x: number, y: number, angle: number, wide: boolean, strength: number) {
    return svg`<g opacity=${.4 + .6 * strength} transform="translate(${x} ${y}) rotate(${angle})">
      <path d="M0 0H-26" stroke="currentColor" stroke-dasharray="3 3"/>
      <path d="M38 0H82" stroke="#c6b18e" stroke-width="3"/>
      <rect x="1" y=${wide ? -10 : -7} width=${wide ? 20 : 13} height=${wide ? 20 : 14} rx="5" fill="#e3d5b5" stroke="#08090a"/>
      <rect x=${wide ? 19 : 12} y="-6" width="25" height="12" rx="2" fill="#433b36" stroke="#fcdaa5"/>
      <path d="M5 -6V6M9 -6V6M18 0H32" stroke="#8b7863" stroke-width="2"/>
    </g>`
  }
  return svg`<defs><radialGradient id="cone"><stop stop-color="#c1aa83"/><stop offset=".32" stop-color="#544237"/>
    <stop offset=".34" stop-color="#120f0c"/><stop offset=".76" stop-color="#695f50"/>
    <stop offset=".81" stop-color="#161617"/><stop offset=".9" stop-color="#635747"/><stop offset="1" stop-color="#171616"/>
    </radialGradient></defs>
    <rect x="12" y="3" width="127" height="90" rx="6" fill="#1f1b19" stroke="#ad895c" stroke-width="3"/>
    ${cones.map(([x,y]) => svg`<circle cx=${x} cy=${y} r=${r} fill="url(#cone)" stroke="#a19074"/>`)}
    <path d="M21 12h3m103 0h3M21 84h3m103 0h3" stroke="#e0cba5" stroke-width="3"/>
    ${blend ? mic(121, 65, 19, !condenser, blend) : ''}
    ${mic(position === 2 ? 165 : 122, position === 1 ? 34 : 47, position === 1 ? -26 : 0, condenser, 1 - blend)}`
}

function clipping(type: number) {
  const path = [
    'M3 48Q19 20 39 19T77 48T115 77T153 48T191 19L207 25',
    'M3 48L16 20H63L92 76H138L168 20H207',
    'M3 48V14H73V70H89V80H151V14H207',
  ][type]
  return svg`<path d="M2 48H208M51 6V90M105 6V90M159 6V90" stroke="#8efdd64a"/>
    <path d="M3 48Q41 -31 77 48T153 48T227 48" fill="none" stroke="#c5fff0a3" stroke-dasharray="3 3"/>
    <path d=${path} fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`
}

class GuitarDevice extends InsertDevice<RigKey> {
  static override styles = [...super.styles, styles]
  static override properties = { ...super.properties, effect: {} }
  declare effect: RigEffect
  protected readonly design = rigDesign
  protected get powerKey() { return colorPower[this.effect] }
  private read(key: RigKey) { return this.settings[this.keys[key]] }
  private switches(key: keyof typeof rigOptions) {
    const label = rigDesign.controls[key][0], field = this.keys[key], hint = rigDesign.advice[key]
    const selected = Math.round(this.writtenDials[field])
    return html`<div class="selector">
      <div class="switches" role="group" aria-label=${label}>
        ${rigOptions[key].map((name, i) => html`<button type="button" data-setting=${selected === i ? field : nothing} data-tip=${hint}
          aria-description=${hint} aria-pressed=${i === selected}
          @click=${() => this.pick(key, i)}>${name}</button>`)}
      </div>
      ${this.routing(field, label)}
    </div>`
  }
  private plate() {
    const item = (key: keyof typeof rigOptions) => rigOptions[key][Math.round(this.read(key))]
    const amp = this.effect === 'Amp', cab = this.effect === 'Cabinet'
    const name = amp ? item('audioAmpVoice') : cab ? item('audioCabSpeaker') : item('audioPedalType')
    const detail = amp ? `${item('audioAmpValve')} · Push-pull` : cab ? `${item('audioCabPosition')} · ${item('audioCabMic')}`
      : ['Feedback diodes', 'Shunt diodes', 'Biased gate'][Math.round(this.read('audioPedalType'))]
    return html`<div class="plate" aria-hidden="true">
      <div class="legend"><small>${amp ? 'Valve amplifier' : cab ? 'Speaker cabinet' : 'Drive pedal'}</small>
        <strong>${name}</strong><span>${detail}</span></div>
      <svg viewBox="0 0 210 96">${amp ? valves(this.bypassed ? 0 : .55 + .45 * (this.read('audioAmpMaster') + 12) / 36)
        : cab ? speakers(Math.round(this.read('audioCabSpeaker')), Math.round(this.read('audioCabPosition')),
          this.read('audioCabMic') >= .5, this.read('audioCabBlend') / 100) : clipping(Math.round(this.read('audioPedalType')))}</svg>
    </div>`
  }
  private bank(label: string, ...keys: RigKey[]) {
    return html`<div class="group"><h4>${label}</h4><div class="bank count-${keys.length}">${this.knobs(...keys)}</div></div>`
  }
  private controls() {
    switch (this.effect) {
      case 'Pedal': return html`
        <div class="row">${this.switches('audioPedalType')}${this.switches('audioPedalFreq')}${this.latch('audioPedalSub')}</div>
        ${this.bank('Input', 'audioPedalGain', 'audioPedalFocus', 'audioPedalWidth', 'audioPedalDynamics')}
        <div class="tail">${this.bank('Tone', 'audioPedalBass', 'audioPedalMid', 'audioPedalTreble')}
          ${this.bank('Output', 'audioPedalTrim', 'audioPedalMix')}</div>`
      case 'Amp': return html`
        <div class="row">${this.switches('audioAmpVoice')}${this.switches('audioAmpValve')}${this.latch('audioAmpMono')}</div>
        ${this.bank('Preamp', 'audioAmpGrid', 'audioAmpCathode', 'audioAmpSag', 'audioAmpFollow')}
        ${this.bank('Tone', 'audioAmpBass', 'audioAmpMid', 'audioAmpTreble', 'audioAmpPresence')}
        <div class="tail pair">${this.bank('Power amp', 'audioAmpMaster', 'audioAmpLoad')}
          ${this.bank('Output', 'audioAmpTrim', 'audioAmpMix')}</div>`
      case 'Cabinet': return html`
        ${this.switches('audioCabSpeaker')}
        <div class="row">${this.switches('audioCabPosition')}${this.switches('audioCabMic')}${this.latch('audioCabMono')}</div>
        <div class="tail">${this.bank('Microphones', 'audioCabRoom', 'audioCabBlend', 'audioCabDelay')}
          ${this.bank('Output', 'audioCabTrim', 'audioCabMix')}</div>`
    }
  }
  protected override render() {
    return html`<section class="chassis ${this.effect}" aria-label=${this.effect}>
      ${this.strip(this.effect, rigPrograms[this.effect])}${this.plate()}${this.controls()}
    </section>`
  }
}
customElements.define('guitar-device', GuitarDevice)
