import { html, nothing, svg } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls/select'
import { midiSource, midiKinds, sourceLabel, type MidiKind } from '@waterfallsim/sdk/input/names'
import { midiIcons, type MidiInputs, type MidiIcon } from '@waterfallsim/studio/controls/midi-input'

const row = (n: number) => Array.from({ length:n }, (_, i) => i)
const knobs = (y: number) => row(6).map(i => svg`<g transform="translate(${15+i*14} ${y})">
  <circle r="5.6" fill="#0d171f"/><circle r="4.4" fill="#455468"/>
  <path d="M0 0v-5" stroke="#ffd786" stroke-width="2" transform="rotate(${i*29-78})"/></g>`)
const pads = (width: number, height: number, x: number, y: number) =>
  row(width*height).map(i => svg`<rect x=${x+i%width*10} y=${y+Math.floor(i/width)*10}
    width="8" height="8" rx="1.5" fill=${['#8de6d5','#9ad3ff','#ffb869','#e891a8'][i%4]}/>`)

/** Product-independent miniatures. An explicit choice always wins over model-name hints. */
export function midiPicture(kind: MidiIcon) {
  const body = {
    Keys: svg`<rect x="5" y="5" width="90" height="43" rx="4" fill="#9eaeb2"/>
      <rect x="9" y="9" width="15" height="6" fill="#23404a"/>${pads(4,1,49,8)}
      ${row(14).map(i => svg`<rect x=${8+6*i} y="20" width="5.4" height="25" fill="#fff8e5"/>`)}
      ${[0,1,3,4,5,7,8,10,11,12].map(i=>svg`<rect x=${12+6*i} y="20" width="4" height="15" fill="#101a25"/>`)}`,
    Pads: svg`<rect x="15" y="2" width="70" height="50" rx="4" fill="#536370"/>
      ${pads(4,4,21,8)}<circle cx="72" cy="17" r="8" fill="#1b2a3d" stroke="#82eee1"/>${pads(2,2,63,28)}`,
    Knobs: svg`<rect x="6" y="4" width="88" height="46" rx="5" fill="#84959a"/>${[13,27,41].map(knobs)}`,
    Faders: svg`<rect x="6" y="4" width="88" height="46" rx="5" fill="#819397"/>${knobs(12)}
      ${row(6).map(i=>svg`<path d="M${15+14*i} 20v25" stroke="#192a31" stroke-width="3"/>
      <rect x=${10+14*i} y=${[24,35,20,31,27,36][i]} width="10" height="7" rx="1" fill="#fff4d5"/>`)}`,
    Pedal: svg`<path d="M7 15H91L97 44H3Z" fill="#67788e"/><path d="M10 15H90" stroke="#abbcd4" stroke-width="6"/>
      ${row(4).map(i=>svg`<circle cx=${17+i*16} cy="33" r="5" fill="#e0dacc" stroke="#293140" stroke-width="2"/>
      <circle cx=${17+i*16} cy="23" r="2" fill="#ff9668"/>`)}<path d="M72 9H85L90 41H71Z" fill="#17242c"/>`,
    MIDI: svg`<circle cx="50" cy="27" r="22" stroke="#96e8d1" stroke-width="4" fill="#0d1c24"/>
      ${row(5).map(i=>svg`<circle cx="36" cy="27" r="3.2" fill="#e6dfc4" transform="rotate(${45*i} 50 27)"/>`)}
      <path d="M50 42v7" stroke="#96e8d1" stroke-width="5"/>`,
  }
  return svg`<svg viewBox="0 0 100 54" aria-hidden="true" data-midi-icon=${kind}>${body[kind]}</svg>`
}

const titles = ['Control change','Note velocity','Poly pressure','Program change','Channel pressure','Pitch up','Pitch down','Start','Continue','Stop']
export function midiPanel(midi: MidiInputs, selected: string, levels: Map<string, number>, pick: (id: string) => void) {
  const { port, channel, kind, number } = midiSource(selected)!
  const device = midi.describe().find(d => d.port === port)
  const numbered = ['cc','note','program','poly'].includes(kind)
  const global = ['start','continue','stop'].includes(kind)
  const id = (n: number) => 'midi:' + port + ':' + channel + ':' + kind + n
  const bank = Math.floor(number / 16)
  function choose(ch: number, type: MidiKind) {
    const keyed = ['cc','note','program','poly'].includes(type)
    const system = ['start','continue','stop'].includes(type)
    pick('midi:' + port + ':' + (system ? 1 : ch) + ':' + type + (keyed ? number : ''))
  }
  return html`<div class="midi-panel">
    <div><b>${device?.name ?? 'MIDI inputs'}</b>
      <button ?disabled=${midi.requesting} @click=${() => midi.connected ? midi.disconnect() : midi.connect()}>
        ${midi.connected ? 'Disconnect MIDI' : 'Connect MIDI'}</button></div>
    <small role="status">${midi.status}</small>
    ${device ? html`<div><label><input type="checkbox" .checked=${device.enabled}
      @change=${() => midi.configure(port, device.icon, !device.enabled)}> Input ${port}</label>
      ${indexedSelect({label:'Device icon'}, midiIcons, midiIcons.indexOf(device.icon),
        i => midi.configure(port, midiIcons[i]!, device.enabled))}</div>` : nothing}
    <div>${global ? nothing : indexedSelect({label:'MIDI input channel'}, row(16).map(i=>'Ch '+(i+1)),channel,n=>choose(n,kind),1)}
      ${indexedSelect({label:'MIDI message'}, titles,midiKinds.indexOf(kind),i=>choose(channel,midiKinds[i]!))}
      ${numbered ? indexedSelect({label:'Number bank'},row(8).map(i=>i*16+'–'+(i*16+15)),bank,n=>pick(id(n*16))) : nothing}</div>
    ${numbered ? html`<div class="midi-grid">${row(16).map(i=>{
      const source = id(bank*16+i)
      return html`<button aria-label=${sourceLabel(source)} aria-pressed=${selected===source}
        style=${'--amount:'+Math.round((levels.get(source)??0)*100)+'%'} @click=${()=>pick(source)}>${bank*16+i}</button>`
    })}</div>` : nothing}
    <small>Choose a source or use Learn, then move a control. Absolute follows the position of a fader.</small>
  </div>`
}
