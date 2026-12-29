import { html, nothing } from 'lit'
import { duration, fmt, type Reading } from '@waterfallsim/studio/ui/meter-plots'
import { levelUnit, luUnit, names, reference, type MeterSettings, type Panel } from '@waterfallsim/studio/ui/meter-settings'

function cell(label: string, n: number | undefined, unit: string, color = '', detail = '') {
  return html`<div class="value" style=${color ? 'color:'+color : ''}>
    <span>${label}</span><b>${fmt(n)}</b><small>${detail || unit}</small></div>`
}
export function readouts(panel: Panel, c: MeterSettings, data: Reading) {
  const row = data.levels.at(-1), lu = data.loud.at(-1)
  const unit = luUnit(c), offset = c.relative ? c.target : 0
  const level = (n: number | undefined) => n === undefined ? n : n - offset
  const pair = (label: string, a: number | undefined, max: number | undefined, ink: string) =>
    cell(label,level(c.live ? a : max),unit,ink,(c.live ? 'Max ' : 'Now ')+fmt(level(c.live ? max : a))+' '+unit)
  const labels = names(c)
  if (panel === 'RMS values') {
    const ear = row?.ears
    const values = [
      ['Sample peak','sp'], ['True peak','tp'], ['Peak max','maxPeak'], [c.average === 'vu' ? 'VU' : c.reference ? 'RMS rel' : 'RMS','mean'],
      ['Mean max','maxMean'], ['RMS','rms'], ['RMS · 3 s','short'], ['RMS · all','integrated'],
      ['Crest','crest'], ['Range · 3 s','span'],
    ] as const
    return html`<table><thead><tr><th>${duration(row?.time ?? 0)}</th>${labels.map(n => html`<th>${n}</th>`)}<th>Unit</th></tr></thead>
      <tbody>${values.map(([name,key]) => {
        if (key === 'rms' && c.average === 'rms' && !c.reference) return nothing
        const rel = key === 'mean' || key === 'maxMean'
        const unit = rel ? levelUnit(c) : (key === 'tp' || (key === 'maxPeak' && c.peak === 'truePeak')) ? 'dBTP' : key === 'crest' || key === 'span' ? 'dB' : 'dBFS'
        return html`<tr><th>${name}</th>${labels.map((_,i) =>
          html`<td>${fmt(ear ? ear[i]![key] - (rel ? reference(c) : 0) : undefined)}</td>`)}<td>${unit}</td></tr>`
      })}</tbody></table>
      <div class="values">${cell('Overall 3 s',row?.overallShort,'dBFS')}${cell('Overall all',row?.overall,'dBFS')}
      ${labels.length > 1 ? cell('Δ '+labels[1]+'−'+labels[0],row?.delta === -Infinity || row?.delta === Infinity ? undefined : row?.delta,'dB',c.right) : nothing}</div>
      ${labels.length > 1 ? html`<div class="delta" title="Integrated energy difference, ±3 dB">
        <span>${labels[0]} −3</span><i><b style=${'left:'+Math.max(0,Math.min(100,50+50*(row?.delta || 0)/3))+'%'}></b></i><span>+3 ${labels[1]}</span></div>` : nothing}`
  }
  if (panel === 'Loudness' || panel === 'LU values') {
    return html`<div class="values">
      ${pair('Momentary',lu?.momentary,lu?.maxM,c.left)}
      ${pair('Short · 3 s',lu?.short,lu?.maxS,c.right)}
      ${cell('Integrated',level(lu?.integrated),unit,c.averageInk,unit+' · '+fmt(c.target,1)+' ref')}
      ${cell('TP max',lu?.maxTP,'dBTP',(lu?.maxTP ?? -Infinity) > c.limit ? c.hot : c.warm,'dBTP · '+fmt(c.limit)+' max')}
      ${cell('Range',lu?.range,'LU')}
      ${cell('PLR',lu?.plr,'LU')}
      ${cell('PSR',lu?.psr,'LU','',Number.isFinite(lu?.minPSR) ? 'Min '+fmt(lu?.minPSR)+' LU' : 'LU')}
      ${cell(lu?.open ? 'Gate open' : 'Gated',level(lu?.gate),unit,lu?.open ? c.left : c.warm)}
      ${c.dialogue !== 'Off' ? cell(c.dialogue === 'Mark' ? 'Marked I' : 'Voice est.',level(lu?.dialogue),unit,c.ink,
        unit+' · '+duration(lu?.speechTime ?? 0)) : nothing}
    </div>`
  }
  if (panel === 'Levels' || panel === 'Minimal') {
    return html`<div class="summary">${c.dynamics === 'Loudness' ?
      html`M · S · I ${unit} / TP dBTP · ${lu?.open ? 'Gate open' : 'Gated'}` :
      html`${c.peak === 'truePeak' ? 'TP' : c.peak.toUpperCase()} · ${c.average.toUpperCase()} ${levelUnit(c)} · ${c.dynamics} dB`}</div>`
  }
  if (panel === 'Goniometer') return html`<div class="summary">${c.plot} · ${c.zoom.toFixed(2)}× · ${fmt(row?.correlation,2)} φ</div>`
  return nothing
}
