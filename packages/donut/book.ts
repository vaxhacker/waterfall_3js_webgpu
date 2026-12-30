import { html, svg, nothing, type TemplateResult } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { downloadText } from '@waterfallsim/studio/ui/json-files'
import { rangeInput, selectField, toggleButton } from '@waterfallsim/sdk/controls'
import { Trail } from '@waterfallsim/studio/ui/reference/trail'
import '@waterfallsim/studio/ui/reference/history-buttons'
import '@waterfallsim/studio/ui/reference/tool-key'
import '@waterfallsim/studio/ui/reference/figure-canvas'
import { catalog, controlArticles, searchArticles, studies, worked, type Article, type ControlReading } from '@waterfallsim/donut/encyclopedia'
import { references, sources } from '@waterfallsim/donut/sources'
import { PRESETS, SHAPES, SHAPE_IDS, presetById, type ShapeId } from '@waterfallsim/donut/math'
import { preview } from '@waterfallsim/donut/preview'
import { opening, position, presetScene, type Scene } from '@waterfallsim/donut/scene'
import { seamSurvey, tableCsv } from '@waterfallsim/donut/research'
import { arrows } from '@waterfallsim/donut/plots'
import { calculusView } from '@waterfallsim/donut/laboratory'

const tabs = ['Contents','Atlas','Diagrams','Compare','Research','Calculator'] as const
type Tab = typeof tabs[number]
interface Stop {
  tab: Tab
  title: string
  section: string
  query: string
  sorted: boolean
  media: string
  article?: Article
}
const start = (tab: Tab): Stop => ({ tab, title: tab, section: '', query: '', sorted: false, media: '' })
const entryId = (a: Article) => a.section + '/' + (a.preset ?? a.title)
const field = (e: Event) => e.currentTarget as HTMLInputElement

/** Encascada's drawing surface supplies the clock and reduced-motion handling. */
export function drawWaves(c: CanvasRenderingContext2D, seconds: number) {
  c.fillStyle = '#0b343b'
  c.fillRect(0,0,640,138)
  for (let i=0; i<42; i++) {
    const beta = 2*Math.PI*i/42
    c.beginPath()
    for (let j=0; j<=144; j++) {
      const a = j*Math.PI/72
      const r = 98 + (39 + 8*Math.cos(3*a+seconds)) * Math.cos(beta)
      const x = r*Math.cos(a), y = r*Math.sin(a)*.51 + 34*Math.sin(beta)
      c.lineTo(513+x*.96+y*.28, 71+y*.96-x*.28)
    }
    c.strokeStyle = 'hsla('+(147+i*2.8)+',70%,70%,.63)'
    c.lineWidth = 1.1
    c.stroke()
  }
}

function exportData(label: string, rows: readonly Record<string,string | number>[]) {
  downloadText(tableCsv(rows), 'donut-' + label + '.csv', 'csv')
}

function bibliography(a?: Article) {
  const list = a ? references(a) : Object.values(sources)
  return html`<section class="citations"><h3>Sources &amp; further reading</h3>
    ${list.map((r,i) => html`<p><a href=${r.url} target="_blank" rel="noopener noreferrer">[${i+1}] ${r.title} ↗</a>
      <small>${r.scope}</small></p>`)}
    <small>The text and measurements work offline. Opening an external reference requires a connection.</small></section>`
}

/** A reading session is local to the host. Browsing, trying a diagram or
 * checking a worksheet never edits the simulator document. */
export class DonutBook {
  readonly trail = new Trail<Stop>(start('Contents'))
  private articles?: Article[]
  private reader: HTMLElement | undefined
  private options = false
  private large = false
  private playing = false
  private shape: ShapeId = 'horn'
  private angle = 64
  private radius = 40
  private phase = 125
  private offset = 0
  private curve = opening()
  private diagram = 'Interference'
  private readonly remember = (el: Element | undefined) => {
    this.reader = el as HTMLElement | undefined
    if (el) this.restore()
  }
  constructor(private readonly update: () => void) {}

  private restore() {
    this.update()
    requestAnimationFrame(() => { if (this.reader) this.reader.scrollTop = this.trail.scroll })
  }
  private go(stop: Stop) { this.trail.go(stop); this.restore() }
  private read(a: Article) { this.go({ ...this.trail.current, article: a, title: a.title }) }
  private travel(by: number) {
    if (by < 0) this.trail.back()
    else this.trail.forward()
    this.restore()
  }

  private diagramView(name: string) {
    const slider = (label: string, value: number, max: number, change: (n:number) => void, step = 1) =>
      html`<label>${label} · ${value}°${rangeInput({label,value,min:0,max,step,unit:'°',tip:'Change the example angle',
        change:n => { change(n); this.update() }})}</label>`
    if (name === 'Interference') {
      const s = opening()
      s.probe.u = this.angle
      return html`<p>Move the angle. The arrows are 2 cis A and cis 3A. Their sum has length √(5 + 4 cos 2A).</p>
        ${slider('Angle',this.angle,360,n => { this.angle = n })}${arrows(s)}`
    }
    if (name === 'Tangent') {
      return html`<p>Drag across the curve to move the tangent. This is a private copy of the opening wave.</p>
        ${calculusView(this.curve,p => { this.curve = { ...this.curve, ...p }; this.update() })}`
    }
    if (name === 'Compass') {
      const r = this.radius/100
      const rows = studies().compass.rows.filter(row => row.radius===r && row.colatitude===90)
      const row = rows[0]!
      return html`<p>Compare a sheet (teal) and the unit sphere (gold). Both circles use the same distance from their centre. The gold ring shows the smaller radius in its own plane.</p>
        <svg class="plot" viewBox="0 0 320 184" role="img" aria-label="Planar circle and spherical section to the same scale">
          <circle cx="160" cy="92" r=${140*r} stroke="#81efde" stroke-width="2" fill="none"/>
          <circle cx="160" cy="92" r=${140*Math.sin(r)} stroke="#ffbe5c" stroke-dasharray="4 2" stroke-width="2" fill="none"/>
          <path stroke="white" d=${'M160 92h'+140*r}/><circle cx="160" cy="92" r="2" fill="white"/>
        </svg>
        <label>Radius · ${r.toFixed(2)}${rangeInput({label:'Compass experiment radius',
          min:10,max:60,step:1,value:this.radius,unit:'hundredths',tip:'Compare equal radii on two surfaces',
          change:n => { this.radius=n; this.update() }})}</label>
        <output>sin(r)/r = ${row.expected.toFixed(7)} · ${((1-row.paired)*100).toFixed(3)}% shorter</output>
        <table><thead><tr><th>Sides</th><th>÷ 2πr</th><th>÷ sheet</th></tr></thead>
        <tbody>${rows.map(a => html`<tr><td>${a.segments}</td><td>${a.raw.toFixed(7)}</td><td>${a.paired.toFixed(7)}</td></tr>`)}</tbody></table>`
    }
    const cusp = name === 'Simpson'
    const rows = cusp ? studies().cusps.rows.filter(r => r.n === 16).map(r => [r.error] as const) :
      studies().phase.rows.map(r => [r.before, r.after] as const)
    const i = cusp ? this.phase/5 : this.offset
    const max = cusp ? .0013 : .51
    const y = (n:number) => 120-108*n/max
    const x = (j:number) => 10+300*j/(rows.length-1)
    return html`<p>${cusp ? 'Mean error at n = 16. The curve visits 72 starting phases. Compare 0°, 30° and 125°.' :
      'Error against grid origin. Teal uses five samples. Gold adds the five shifted samples. One full sweep is a single grid cell.'}</p>
      <svg class="plot" viewBox="0 0 320 140" role="img" aria-label="Absolute error by phase">
        <path d="M10 8V120H310" fill="none" stroke="#aac1ce"/>
        ${Array.from({length:rows[0]!.length}, (_,k) => svg`<polyline stroke=${k ? '#ffbe5c' : '#81efde'} stroke-width="1.7"
          fill="none" points=${rows.map((r,j) => x(j)+','+y(r[k]!)).join(' ')}/>`)}
        <path stroke="white" d=${'M'+x(i)+' 8V120'}/><circle fill="white" cx=${x(i)} cy=${y(rows[i]![0])} r="3.5"/>
      </svg>
      ${cusp ? slider('Starting phase',this.phase,355,n => { this.phase=n },5) :
        slider('Phase difference added',this.offset,359,n => { this.offset=n })}
      <output>Absolute error · ${rows[i]!.map(v => v.toPrecision(6)).join(' → ')}</output>
      <details><summary>Table of errors</summary><table><thead><tr><th>Phase</th><th>${cusp ? 'Error' : 'First'}</th>
        ${cusp ? '' : html`<th>Combined</th>`}</tr></thead><tbody>${rows.map((r,j) =>
          html`<tr><td>${cusp ? j*5 : j}°</td>${r.map(v => html`<td>${v.toPrecision(6)}</td>`)}</tr>`)}</tbody></table></details>`
  }

  private data() {
    const d = studies()
    return html`<section><h3>Replicate these studies</h3>
      <p>Run gridSurvey(), phaseSweep(), cuspSurvey(), compassSurvey() and seamSurvey() from the public research module. Download the rows computed here. Columns before and after are absolute errors, in units of the wave amount. Offset is in grid spacings. Cusp errors and refinement are means. Compass ratios divide by 2πr or the measured sheet perimeter.</p>
      <div class="buttons">${([['grids',d.grid.rows], ['origins',d.phase.rows], ['cusps',d.cusps.rows], ['compass',d.compass.rows]] as const).map(([id,rows]) =>
        html`<button @click=${() => exportData(id,rows)}>${id} · ${rows.length} CSV</button>`)}
        <button @click=${() => exportData('seam',seamSurvey().rows)}>seam · 899 CSV</button></div></section>`
  }

  render(s: Scene, controls: ControlReading[], calculator: () => TemplateResult, research: () => TemplateResult) {
    this.articles ??= catalog()
    const articles = [...this.articles, ...worked(s), ...controlArticles(controls)]
    const t = this.trail.current
    const chapter = (label: string, options: string[], selected: string, change: (value:string) => void) =>
      selectField({ label },options.map(name => html`<option .selected=${name === selected} value=${name}>${name || 'All chapters'}</option>`),change)
    const article = t.article ? articles.find(a => entryId(a) === entryId(t.article!)) : undefined
    const link = (a: Article) => html`<button class="book-link" @click=${() => this.read(a)}>${a.title}</button>`
    const experiments = articles.filter(a => a.section === 'Research')
    const diagrams = ['Interference','Tangent','Sampling','Simpson','Compass']
    const figure = (a: Article) => {
      if (/^Compass/.test(a.title)) return 'Compass'
      if (/Simpson|cusp/.test(a.title)) return 'Simpson'
      if (a.section === 'Research' || /Aliasing|Fourier/.test(a.title)) return 'Sampling'
      if (/Calculus|derivative|integral|Differentiating/.test(a.title)) return 'Tangent'
      if (/Complex|Interference|Getting started|Angles|Numbers/.test(a.title)) return 'Interference'
      return ''
    }
    const contents = () => {
      const amend = (patch:Partial<Stop>) => { this.trail.amend(patch); this.update() }
      const hits = searchArticles(articles,t.query,t.section).filter(a => t.media === 'Diagrams' ?
        !!figure(a) : t.media === 'Scenes' ? !!a.preset : true)
      if (t.sorted) hits.sort((a,b) => a.title.localeCompare(b.title))
      const open = () => { if (hits[0]) this.read(hits[0]) }
      return html`<div class="book-cover">
        <figure-canvas .width=${640} .height=${138} .paint=${drawWaves} .running=${this.playing} label="A torus drawn in waves"></figure-canvas>
        <div><b>Donut</b><span>Illustrated encyclopedia</span><small>${articles.length} entries · WaterfallSim</small></div></div>
        <form class="row" @submit=${(e:Event) => { e.preventDefault(); open() }}>
          <input type="search" aria-label="Search encyclopedia" placeholder="Find a subject or formula" .value=${t.query}
            @input=${(e: Event) => amend({ query: field(e).value })}>
          <button ?disabled=${!hits.length}>Read</button>
        </form>
        <div class="row">${chapter('Chapter',['',...new Set(articles.map(a => a.section))],t.section,section => amend({section}))}
          ${chapter('Media',['All media','Diagrams','Scenes'],t.media || 'All media',media => amend({media}))}</div>
        <div class="row"><b>${hits.length} entries</b>${toggleButton({text:'A–Z',pressed:t.sorted},
          () => amend({sorted:!t.sorted}))}</div>
        ${hits.length ? html`<div class="catalog" @keydown=${(e: KeyboardEvent) => {
          const list = Array.from((e.currentTarget as Element).querySelectorAll('button'))
          const i = list.indexOf(e.target as HTMLButtonElement)
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            list[(i+(e.key === 'ArrowDown' ? 1 : -1)+list.length)%list.length]?.focus()
          } else if (/^[a-z]$/i.test(e.key) && !e.altKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            list[hits.findIndex(a => a.title.toLowerCase().startsWith(e.key.toLowerCase()))]?.focus()
          }
        }}>${hits.map(a => html`<button class="book-link" @click=${() => this.read(a)}>
          <span>${a.title}</span><small>${a.section}</small></button>`)}</div>` :
          html`<p>No match. Try a shorter phrase or clear the chapter filter.</p>`}`
    }
    const body = () => {
      if (t.article) {
        if (!article) return html`<p>This entry belongs to a setting that is no longer present. Go back to Contents for the current list.</p>`
        const a = article
        const list = articles.filter(row => row.section === a.section)
        const i = list.indexOf(a)
        const sh = SHAPE_IDS.find(id => SHAPES[id].name === a.title)
        const scene = a.preset ? presetScene(opening(),presetById(a.preset)!) : sh ? { ...opening(), ...position(sh) } : null
        const fig = figure(a)
        return html`<article><small>${a.section} · ${i+1} / ${list.length}</small>
          <h2>${a.title}</h2><strong>${a.summary}</strong>
          ${scene ? preview(scene,'Illustration of '+a.title) : ''}
          ${a.paragraphs.map(p => html`<p>${p}</p>`)}
          ${fig ? html`<section><h3>Interactive diagram · ${fig}</h3>${this.diagramView(fig)}</section>` : ''}
          <details><summary>Calculator · try a value</summary><div class="worksheet">${calculator()}</div></details>
          ${a.section === 'Research' ? this.data() : ''}
          ${bibliography(a)}
          <section><h3>Read next</h3>${[list[i-1],list[i+1]].map(other => other ? link(other) : '')}</section>
        </article>`
      }
      switch (t.tab) {
        case 'Contents': return contents()
        case 'Calculator': return html`<h2>Calculator</h2><div class="worksheet">${calculator()}</div>`
        case 'Atlas': {
          const sh = SHAPES[this.shape]
          const a = articles.find(r => r.section === 'Shapes' && r.title === sh.name)!
          return html`<h2>Surface atlas</h2>
            ${selectField({label:'Atlas surface'},SHAPE_IDS.map(id =>
              html`<option value=${id} .selected=${id===this.shape}>${SHAPES[id].name}</option>`),
              value => { this.shape = value as ShapeId; this.update() })}
            ${preview({ ...opening(), ...position(this.shape) },sh.name)}
            <p>${a.summary}</p>${link(a)}
            <h3>Scenes on this surface</h3>
            ${articles.filter(r => r.preset && presetById(r.preset)?.scene?.shape === this.shape).map(link)}`
        }
        case 'Diagrams': return html`<h2>Working diagrams</h2>
          ${chapter('Diagram',diagrams,this.diagram,v => { this.diagram=v; this.update() })}
          ${this.diagramView(this.diagram)}
          <h3>Related reading</h3>${articles.filter(a => figure(a) === this.diagram).map(link)}`
        case 'Compare': {
          const presets = PRESETS.map(p => ({
            count:p.terms.length, article:articles.find(a => a.preset === p.id)!,
          })).sort((a,b) => b.count-a.count)
          const max = Math.max(...presets.map(p => p.count))
          return html`<h2>Lists to scale</h2><p>Each bar measures the number of rows in a preset. Select one to see the amounts and surface.</p>
            ${presets.map(p => html`<div>${link(p.article)} <b>${p.count}</b>
              <div style=${'background:#197773;height:5px;width:'+100*p.count/max+'%'}></div></div>`)}`
        }
        case 'Research': return html`<h2>Research notebook</h2>
          <p>Original measurements and derivations for this edition. Each study gives its assumptions, tests and limitations.</p>
          ${experiments.map(link)}${this.data()}
          <h3>Repeat a catalog trial</h3>${research()}${bibliography()}`
      }
    }
    return html`<div class="book" ?data-large=${this.large} @keydown=${(e:KeyboardEvent) => {
      if (e.altKey && ['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault()
        this.travel(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }}>
      <div class="bookbar">
        <history-buttons .back=${this.trail.behind?.title ?? ''} .forward=${this.trail.ahead?.title ?? ''}
          @travel=${(e:CustomEvent<number>) => this.travel(e.detail)}></history-buttons>
        <tool-key section label="Contents" .current=${!article && t.tab==='Contents'} @click=${() => this.go(start('Contents'))}></tool-key>
        <tool-key compact icon="calculator" label="Book calculator" hint="Open the worksheet" @click=${() => this.go(start('Calculator'))}></tool-key>
        <tool-key compact icon="options" label="Reading options" toggle .pressed=${this.options}
          @click=${() => { this.options=!this.options; this.update() }}></tool-key>
      </div>
      <div class="bookbar">${tabs.slice(1,-1).map(tab =>
        html`<tool-key section label=${tab} .current=${!article && t.tab===tab} @click=${() => this.go(start(tab))}></tool-key>`)}</div>
      ${this.options ? html`<div class="buttons options">
        ${toggleButton({text:'Large print',pressed:this.large}, () => { this.large=!this.large; this.update() })}
        ${toggleButton({text:'Moving cover',pressed:this.playing}, () => { this.playing=!this.playing; this.update() })}</div>` : nothing}
      <div class="paper" tabindex="0" ${ref(this.remember)}
        @scroll=${(e: Event) => this.trail.mark(field(e).scrollTop)}>${body()}</div>
    </div>`
  }
}
