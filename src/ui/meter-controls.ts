import { html } from 'lit'
import { choices, colors, deliveries, delivery, ranges, type Ink, type MeterSettings, type switches } from '@waterfallsim/studio/ui/meter-settings'

type Change = (edits: Partial<MeterSettings>) => void
const descriptions: Record<string,string> = {
  sample:'Sample peak', truePeak:'True peak', ppm1:'PPM I', ppm2:'PPM II', rms:'RMS', vu:'VU',
  Estimate:'Voice estimate', Mark:'Manual marks', 'M−3/S':'Mid −3 / Side', 'M−6/S':'Mid −6 / Side',
}
export function pick(label: string, value: string, items: readonly string[], apply: (value: string) => void) {
  return html`<label>${label}<select @change=${(e: Event) => apply((e.currentTarget as HTMLSelectElement).value)}>
    ${items.map(item => html`<option value=${item} .selected=${value === item}>${descriptions[item] ?? item}</option>`)}
  </select></label>`
}
export function toggle(label: string, active: boolean, action: () => void, title = label) {
  return html`<button type="button" aria-pressed=${active} title=${title} @click=${action}>${label}</button>`
}
export function setup(c: MeterSettings, update: Change) {
  const select = (key: keyof typeof choices, label: string) =>
    pick(label,c[key],choices[key],value => update({ [key]: value }))
  const option = (key: keyof typeof switches, label: string, title?: string) =>
    toggle(label,c[key],() => update({ [key]:!c[key] }),title)
  const number = (key: keyof typeof ranges, label: string) => {
    const [min,max,step] = ranges[key]
    return html`<label>${label}<input type="number" min=${min} max=${max} step=${step} .value=${String(c[key])}
      @change=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        if (Number.isFinite(input.valueAsNumber)) update({ [key]: input.valueAsNumber })
        else input.value = String(c[key])
      }}></label>`
  }
  const deliveryMenu = pick('Delivery',delivery(c),[...Object.keys(deliveries),'Custom'],name => {
    const pair = deliveries[name as keyof typeof deliveries]
    if (pair) update({ target:pair[0], limit:pair[1], gate:10 })
  })
  const color = (key: Ink, label: string) => html`<label>${label}<input type="color" .value=${c[key]}
    @input=${(e: Event) => update({ [key]:(e.currentTarget as HTMLInputElement).value })}></label>`
  return {
    select, option, number, deliveryMenu,
    levels:html`<div class="inputs">
      ${select('matrix','Channels')}${select('weight','Weight')}${select('peak','Peak')}${select('average','Average')}
      ${select('dynamics','Dynamics')}${number('integration','Integrate ms')}${number('hold','Hold s')}${number('fallout','Fall dB/s')}
      ${c.average === 'vu' ? number('vuRef','0 VU dBFS') : number('reference','Ref dBFS')}
      ${number('top','Top dBFS')}${number('span','Range dB')}${number('overload','Over dBFS')}
      ${number('crestLow','Crest low')}${number('crestHigh','Crest high')}${number('rangeLow','Range low')}${number('rangeHigh','Range high')}
      ${option('aes17','AES17','A full-scale sine reads 0 dB RMS')}${option('latch','Latch peaks')}
      ${option('link','Link dynamics')}${option('fixed','Fixed bars')}
    </div><p>Channel, weighting and integration changes start a new pass. Loudness always uses K weighting on the original programme, or the mono sum in Mono.</p>`,
    loudness:html`<div class="inputs">${deliveryMenu}
      ${number('target','Target LUFS')}${number('limit','Limit dBTP')}
      ${pick('Relative gate',String(c.gate),['10','8','0'],gate => update({ gate:Number(gate) }))}
      ${number('luTop','Top LUFS')}${number('luSpan','Range LU')}${select('psr','PSR peak')}${select('dialogue','Dialogue')}
      ${option('relative','Relative LU')}${option('live','Current first')}${option('autoStop','Stop on pause')}${option('resetOnPlay','Reset on play')}
    </div><p>Gate 0 keeps the −70 LUFS floor only. Changes to gating, PSR or dialogue restart the loudness pass. Voice estimation detects periodic sound and can include music. Use manual marks for known speech.</p>`,
    scope:html`<div class="inputs">
      ${select('plot','Axes')}${select('stroke','Trace')}${select('density','Resolution')}${number('zoom','Zoom ×')}
      ${number('fade','Fade s')}${number('brightness','Light %')}${number('dim','Afterglow %')}${number('tail','Tail s')}
      ${option('log','Log scale')}${option('infinity','Infinity')}
    </div><p>Fade sets the time to lose 90% of the trace. Infinity keeps a dim second trace. Set tail to zero to retain it until cleared.</p>`,
    palette:html`<div class="tools">${Object.entries(colors).map(([name,pal]) =>
      html`<button @click=${() => update(pal)}>${name}</button>`)}${number('size','Size %')}</div>
      <div class="inputs">${color('glass','Screen')}${color('ink','Text')}${color('grid','Grid')}${color('left','Left / M')}
      ${color('right','Right / S')}${color('averageInk','Integrated')}${color('warm','Caution')}${color('hot','Over')}${color('scope','Trace')}</div>`,
  }
}
