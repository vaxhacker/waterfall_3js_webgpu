import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { downloadText, readJSON } from '@waterfallsim/studio/ui/json-files'
import { CameraNavigation } from '@waterfallsim/donut/navigation'
import { PresetGallery } from '@waterfallsim/donut/preset-browser'
import { appGroups } from '@waterfallsim/donut/workspace'
import { toolExample } from '@waterfallsim/donut/examples'
import { shapePalette, toolFigure } from '@waterfallsim/donut/figures'
import { PresetMixer } from '@waterfallsim/donut/mixer'
import { PinTools } from '@waterfallsim/donut/pin-tools'
import { SurveyTools } from '@waterfallsim/donut/instruments'
import { preview as miniature } from '@waterfallsim/donut/preview'
import { legend } from '@waterfallsim/donut/legend'
import type { PaintRange } from '@waterfallsim/donut/surface/engine'
import { handbook } from '@waterfallsim/donut/encyclopedia'
import { ReferenceApps } from '@waterfallsim/donut/reference'
import { html, nothing, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { selectField, toggleButton } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import {
  code, directionOf, fmtDeg, fmtNum, fmtPair, lengthOf, measureWalk, OPS, PRESETS,
  RUN_DEG_PER_S, runList, SHAPES, softenEnd, writeSum, type RunKind, type UV,
} from '@waterfallsim/donut/math'
import { CODES } from '@waterfallsim/donut/math/codes'
import { plain, printTerm, termAt } from '@waterfallsim/donut/math/formula'
import { chartTerms, isPrime, numberLine, setNumber } from '@waterfallsim/donut/math/primes'
import { addTitle, amountDown, amountUp, rowAmount, startStep } from '@waterfallsim/donut/math/row'
import { parseWhole } from '@waterfallsim/donut/math/parse'
import { pullView } from '@waterfallsim/donut/extraction'
import { calculusView } from '@waterfallsim/donut/laboratory'
import { livePoint, pathGraph } from '@waterfallsim/donut/paths'
import { LOOKS, type Camera } from '@waterfallsim/donut/math/projection'
import { lengthWorking, directionWorking } from '@waterfallsim/donut/math/working'
import { waveForm, waveFull, waveMove, waveShows, waveStartY } from '@waterfallsim/donut/math/wave'
import { readBetween, type Term } from '@waterfallsim/donut/math'
import { spreadSay } from '@waterfallsim/donut/math/spreads'
import { GUIDES, type Look } from '@waterfallsim/donut/guides'
import { guideView } from '@waterfallsim/donut/guide-view'
import { lesson } from '@waterfallsim/donut/lessons'
import { addNumber, DonutDocument, opening, position, readPoint, sample, sceneShape, morphReading, transition, type Scene } from '@waterfallsim/donut/scene'
import { fieldView, settings, type Setting } from '@waterfallsim/donut/settings'
import { arrows, ink, spectrum, trace } from '@waterfallsim/donut/plots'

export interface DonutApp extends DesktopApp {
  hint: string
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi))
const input = (e: Event) => e.currentTarget as HTMLInputElement

function picker(label: string, values: readonly string[], index: number, change: (index: number) => void) {
  return selectField({ label }, values.map((v, i) => html`<option .selected=${i === index} value=${i}>${v}</option>`),
    (_, i) => change(i))
}

/** Create one set per document. An external shell may install any subset of
 * these views. Only the Explorer calls reveal, once per setting row. */
export class DonutApps {
  readonly apps: DonutApp[]
  readonly mixer: PresetMixer
  readonly cameraControl: CameraNavigation
  readonly pins: PinTools
  private search = ''
  readonly gallery: PresetGallery
  private readonly views: Record<string, Camera> = { line: LOOKS.corner, loop: LOOKS.corner }
  private range: PaintRange = { maxAbsX: 1, maxAbsY: 1, maxLen: 1 }
  setRange(range: PaintRange) {
    if (range.maxAbsX === this.range.maxAbsX && range.maxAbsY === this.range.maxAbsY && range.maxLen === this.range.maxLen) return
    this.range = range
    this.update()
  }
  private guide = 0
  private step = 0
  private prior: Scene | undefined
  private selected = 7
  private timer = 0
  private running: RunKind | 'walk' | 'line' | null = null
  private error = ''
  private errorHome = ''
  private focus = ''
  private cached?: Scene
  private registry: Setting[] = []
  private get s() { return this.doc.value }
  private get fields() {
    if (this.s !== this.cached) {
      this.cached = this.s
      this.registry = [...settings(this.s, (patch, group) => this.edit(patch, group)), ...this.mixer.settings()]
    }
    return this.registry
  }

  constructor(readonly doc: DonutDocument, private readonly update: () => void,
    private readonly reveal?: (field: Setting) => void, show?: (id: string) => void, keep?: () => void) {
    this.cameraControl = new CameraNavigation(doc, () => this.stop())
    this.gallery = new PresetGallery(update, s => this.edit(s), (side,item) => {
      if ('data' in item) this.mixer.assignSaved(side,item)
      else this.mixer.assign(side,item.id)
      show?.('mix')
    })
    this.mixer = new PresetMixer(doc, update, () => this.stopRun(), () => this.gallery.saved)
    this.pins = new PinTools(doc,update,this.edit.bind(this),redo => this.move(redo),show)
    const tools = new SurveyTools(update,this.edit.bind(this))
    const radius = () => fieldView(this.fields.find(f => f.key==='loopSize')!)
    const finish = () => { if (!this.mixer.moving) this.doc.commit() }
    const guide = (id:string,title:string,hint:string) => {
      if (id==='mix') return nothing
      const group = appGroups.find(g=>g.tools.includes(id))!.id
      const example = toolExample(group,id,this.s)
      return toolFigure(group,id,title,hint,this.s,example.label,show || example.apply ? ()=>{
        if (example.apply) this.edit(example.apply(this.s))
        if (example.tool!==id) show?.(example.tool)
      }:undefined)
    }
    const app = (id: string, title: string, icon: DesktopApp['icon'], hint: string, view: () => TemplateResult,
      width = 370): DonutApp => ({
      id, title, icon, hint, width,
      view: () => html`<div class="instrument" data-tool=${id} @focusin=${() => { this.focus = id }}
        @pointerdown=${() => { this.focus = id }} @lostpointercapture=${finish} @keyup=${finish} @change=${finish}>
        ${guide(id,title,hint)}${view()}${this.errorHome === id && this.error ? html`<p role="alert">${this.error}</p>` : nothing}${help(title)}</div>`,
    })
    const reference = new ReferenceApps(update)
    const help = (title: string) => {
      if (title === 'Encyclopedia') return nothing
      const article = handbook.find(a => a.title === title)
      return article && html`<details><summary>About ${title}</summary>
        <article><strong>${article.summary}</strong>${article.paragraphs.map(p => html`<p>${p}</p>`)}</article></details>`
    }
    this.apps = [
      app('numbers', 'Numbers', 'plus', 'Drop numbers into the sum', () => this.numbers(show)),
      app('waves', 'Waves', 'sliders', 'Edit size, phase and frequency', () => this.waves(), 420),
      app('chart', 'Number Chart', 'gallery', 'Toggle 0–99 and explore primes', () => this.chart(), 424),
      app('ops', 'Operations', 'shuffle', 'Shift, smear or transform the list', () => this.operations()),
      app('codes', 'Codes', 'calculator', 'Turn waves by their remainders', () => this.codes()),
      app('mix', 'A/B mix', 'swap', 'Morph between presets, sweep and loop', () =>
        this.mixer.view(this.fields, keep ?? (() => this.mixer.stop()),show),420),
      app('pins', 'Pins', 'pin', 'Drop colored pins, measure routes, calipers, area, angles and circles', () => this.pins.view(),410),
      app('ruler', 'Ruler', 'meter', 'Distance, surface length and chords', () => tools.ruler(this.s),394),
      app('arc', 'Arc', 'replay', 'Draw a circular arc or sector', () =>
        html`${tools.circle(this.s,false)}${this.controls('arc')}${radius()}`,380),
      app('compass', 'Compass', 'pin', 'Draw a circle about the dot and set its radius', () =>
        html`${tools.circle(this.s,true)}${radius()}`,380),
      app('protractor', 'Protractor', 'meter', 'Angle between two chords at the pin', () => tools.protractor(this.s),390),
      app('inspector', 'Inspector', 'search', 'Inspect XYZ, tangents, normal and each wave', () => tools.inspector(this.s),405),
      app('shape', 'Shape', 'layers', 'Choose one of eleven surfaces', () => this.shape()),
      app('spread', 'Spread', 'pin', 'Arrange waves around a pin', () => this.spread()),
      app('paint', 'Paint', 'similar', 'Colour, scales and level lines', () => this.paint()),
      app('relief', 'Relief', 'scene', 'Raise the surface by a value', () => this.relief()),
      app('camera', 'Camera', 'camera', 'Orbit, pan, zoom and reset the view', () => this.camera()),
      app('probe', 'Position', 'probe', 'Move the dot and choose a line', () => this.probe()),
      app('measure', 'Measure', 'meter', 'Walk a path and count turns', () => this.measure(), 404),
      app('arrows', 'Complex Plane', 'right', 'Drag the tip or follow each arrow', () => this.plane()),
      app('scope', 'Scope', 'meter', 'Sweep two channels along the path', () => this.graph('scope')),
      app('xy', 'X-Y', 'similar', 'Track the pair along a path', () => this.graph('plane')),
      app('loop-coil', 'Path Corkscrew', 'replay', 'Rotate a measured path', () => this.cork(true)),
      app('length', 'Path Length', 'meter', 'Trace the length of the stored pair', () => this.graph('length')),
      app('turns', 'Direction & Count', 'replay', 'Inspect the accumulated turn', () => this.graph('turns')),
      app('calculus', 'Calculus', 'math', 'Drag a tangent and integrate the line', () =>
        html`${calculusView(this.s, this.edit.bind(this))}${this.controls('calculus')}`, 422),
      app('calculator', 'Calculator', 'calculator', 'Compute with complex numbers and the live dot', () => reference.calculator(this.s)),
      app('encyclopedia', 'Encyclopedia', 'list', 'Explore every app, formula, surface and guide', () => reference.encyclopedia(this.s,
        this.fields.map(f => ({ ...f, app: this.apps.find(a => a.id === f.owner)!.title }))), 610),
      app('research', 'Research', 'math', 'Test sampling error across preset lists', () => reference.research(), 420),
      app('appearance', 'Appearance', 'eye', 'Choose a light or dark desktop', () => html`${this.controls('appearance')}`),
      app('corkscrew', 'Corkscrew', 'replay', 'Trace the sum along a line', () => this.cork()),
      app('spectrum', 'Read Back', 'list', 'Recover amounts from the line', () => transition(this.s.mix) ? html`<p>Move the morph to either end to recover individual wave amounts.</p>` : this.s.spread === 'stripes' ? spectrum(this.s) : html`<p>Read Back needs stripes to identify waves by number.</p>`),
      app('pull', 'Pull a Number', 'probe', 'Turn back and average a wave', () => this.pull()),
      app('math', 'The Maths', 'calculator', 'Work through the formula at the dot', () => this.math()),
      app('presets', 'Presets', 'star', PRESETS.length+' presets · scenes, wave lists, favorites and saved surfaces', () => this.gallery.view(this.s), 426),
      app('guides', 'Guides', 'slideshow', 'Step through 33 experiments', () => this.guides(), 406),
      app('files', 'Files', 'folder', 'Save, reopen or start over', () => this.files()),
      app('history', 'History', 'clock', 'Undo or redo document edits', () => this.history()),
      app('explorer', 'Explorer', 'explorer', 'Search and edit individual values', () => this.explorer(), 460),
    ]
  }

  private controls(owner: string) {
    return this.fields.filter(field => field.owner === owner).map(fieldView)
  }

  private attempt(action: () => void) {
    this.error = ''
    try { action() } catch (err) {
      this.errorHome = this.focus
      this.error = err instanceof Error ? err.message : 'Unable to apply this change.'
    }
    this.update()
  }

  private edit(patch: Partial<Scene>, group?: string) {
    this.stop()
    this.attempt(() => this.doc.edit(patch, group))
  }

  stop() { this.mixer.stop(); this.stopRun() }
  private stopRun() {
    if (!this.running) return
    window.clearInterval(this.timer)
    this.running = null
    this.doc.commit()
    this.update()
  }

  private run(mode: RunKind | 'walk' | 'line') {
    const was = this.running
    this.stop()
    if (was === mode) return
    const base = this.s
    const start = performance.now()
    this.running = mode
    this.update()
    this.timer = window.setInterval(() => {
      const t = (performance.now() - start) / 1000
      if (mode === 'line') {
        const c = SHAPES[base.shapeId][base.lineAxis]
        this.doc.edit({ probe: { ...base.probe, [base.lineAxis]: c.min + Math.min(t/5, 1) * (c.max - c.min) } }, mode)
        if (t >= 5) this.stop()
      } else if (mode === 'walk') {
        const f = (base.loopT + t / 6) % 2
        this.doc.edit({ loopT: base.measure === 'between' ? 1 - Math.abs(f - 1) : f % 1 }, 'walk')
      } else this.doc.edit({ terms: runList(base.terms, mode, t * RUN_DEG_PER_S[mode]) }, mode)
    }, 60)
  }

  private numbers(show?: (id:string)=>void) {
    const s = this.s
    const shape = SHAPES[s.shapeId]
    const add = (n: number) => this.edit({ terms: addNumber(this.s.terms, n) })
    const touch = (event: PointerEvent, n: number) => {
      if (event.pointerType === 'mouse') return
      const chip = event.currentTarget as HTMLButtonElement
      const drop = chip.closest('.instrument')!.querySelector<HTMLElement>('.drop')!
      if (event.type === 'pointerdown') {
        chip.setPointerCapture(event.pointerId)
        chip.dataset.dragged = ''
        return
      }
      if (!chip.hasPointerCapture(event.pointerId)) return
      const {clientX:x, clientY:y} = event
      const r = drop.getBoundingClientRect()
      const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
      if (event.type === 'pointermove') {
        const b = chip.getBoundingClientRect()
        if (x < b.left || x > b.right || y < b.top || y > b.bottom) chip.dataset.dragged = 'yes'
        drop.toggleAttribute('data-hit',inside)
        return
      }
      drop.removeAttribute('data-hit')
      if (inside && event.type === 'pointerup') {
        chip.dataset.dragged = 'yes'
        add(n)
      }
    }
    const chips = [-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6,2.5]
    const links=[['shape','Shape',shape.name],['spread','Spread',s.spread],['paint','Paint',s.paintAll?'four':s.paint],['relief','Relief',s.relief]] as const
    const active=transition(s.mix)
    return html`${show?html`<div class="quick-values">
      ${links.map(([tool,title,value])=>html`<button title=${'Change '+title} @click=${()=>show?.(tool)}>
        <small>${title}</small>${value}</button>`)}
      <button @click=${()=>show?.('mix')} title="Morph two shapes">A/B<br>Morph</button></div>`:nothing}
      <h3>${addTitle(shape.n)}</h3>
      <div class="chips">${chips.map(n => html`<button draggable="true" aria-label=${'Add ' + n}
        @dragstart=${(e: DragEvent) => e.dataTransfer?.setData('application/x-donut-number', String(n))}
        @pointerdown=${(e: PointerEvent) => touch(e,n)}
        @pointermove=${(e: PointerEvent) => touch(e,n)}
        @pointerup=${(e: PointerEvent) => touch(e,n)}
        @pointercancel=${(e: PointerEvent) => touch(e,n)}
        @click=${(e: MouseEvent) => {
          const chip = e.currentTarget as HTMLButtonElement
          if (!e.detail || !chip.dataset.dragged) add(n)
          delete chip.dataset.dragged
        }}>${n}</button>`)}</div>
      <form class="row" @submit=${(e: SubmitEvent) => {
        e.preventDefault()
        const field = (e.currentTarget as HTMLFormElement).querySelector('input')!
        const parsed = parseWhole(field.value, shape.n === 'half', shape.n === 'any')
        if (parsed.ok) { add(parsed.n); field.value = '' }
        else this.attempt(() => { throw Error(parsed.why) })
      }}>
        <input aria-label="Number" inputmode="decimal" maxlength="24" placeholder="−99 to 99">
        <button class="primary">Add</button>
      </form>
      <div class="drop" @dragover=${(e: DragEvent) => e.preventDefault()} @drop=${(e: DragEvent) => {
        e.preventDefault()
        const raw = e.dataTransfer?.getData('application/x-donut-number')
        if (raw && chips.includes(Number(raw))) add(Number(raw))
      }}>
        <small>Tap a number or drop it here</small>
        <canvas class="preview" width="480" height="210" aria-label="Drop a wave on the surface"></canvas>
      </div>
      <button class="sum-readout" ?disabled=${!show} title="Show the working at the dot" @click=${()=>show?.('math')}>
        ${active ? html`<span>z = (1 − f) z₀ + f z₁</span>` : sample(s,()=>html`<span>x = ${this.whole('cos')}</span>
          <span>y = ${this.whole('sin')}</span>`)}
      </button>
      ${active?html`<small>Editing waves returns to ${shape.name}. Open A/B Morph to change the mix.</small>`:html`<p>${writeSum(shape, s.terms)}</p>`}
      <small>Repeat a number to raise its size up to 3. Try 2.5 to test the seam.</small>`
  }

  private lane(t: Term, full: number) {
    const len = lengthOf(t.amount)
    const phase = directionOf(t.amount) ?? 0
    const wave = waveForm(t.n, 320)
    const y = waveStartY(t.n, len, phase, 320, full) ?? 12
    const status = waveShows(t.n, len, 320, full)
    return html`<svg class="plot" viewBox="0 0 320 24" role="img" aria-label=${'Wave ' + t.n + ' · ' + status}>
      <path stroke="#889fcb66" d="M0 12H320"/>
      <path d=${wave.d} transform=${waveMove(t.n,len,phase,320,full)} stroke="var(--aqua)"
        vector-effect="non-scaling-stroke" fill=${status === 'fine' ? '#81f3df66' : 'none'}/>
      <circle cx="3" cy=${y} r="2.4" fill="white"/></svg>`
  }

  private steps(t: Term) {
    const length = lengthOf(t.amount)
    const angle = directionOf(t.amount) ?? 0
    const apply = (size: number, phase: number) => {
      const amount = rowAmount(size,phase)
      this.edit({ terms: this.s.terms.map(w => w.id === t.id ? { ...w, amount } : w) })
    }
    return html`<div class="buttons">
      <button ?disabled=${!length} @click=${() => apply(amountDown(length), angle)}>−0.5</button>
      <button ?disabled=${length >= 3} @click=${() => apply(amountUp(length), angle)}>+0.5</button>
      <button ?disabled=${!length} @click=${() => apply(length,startStep(angle,-1))}>−15°</button>
      <button ?disabled=${!length} @click=${() => apply(length,startStep(angle,1))}>+15°</button>
    </div>`
  }

  private waves() {
    const s = this.s
    const full = waveFull(Math.max(0, ...s.terms.map(t => lengthOf(t.amount))))
    const fields = this.fields.filter(f => f.owner === 'waves')
    return html`<div class="row"><b>${s.terms.length} waves</b>
      <button ?disabled=${!s.terms.length} @click=${() => this.edit({ terms: [] })}>Clear list</button></div>
      ${repeat(s.terms, t => t.id, (t, i) => html`<section>
        <div class="row"><strong style=${'color:' + ink(directionOf(t.amount) ?? 0)}>Wave ${t.n}</strong>
          <output>${fmtPair(t.amount)}</output>
          <button aria-label=${'Remove ' + t.n} @click=${() => this.edit({ terms: s.terms.filter(v => v !== t) })}>Remove</button>
        </div>
        ${this.lane(t, full)}${fields.slice(3 * i, 3 * i + 3).map(fieldView)}
        ${this.steps(t)}
      </section>`)}`
  }

  private chart() {
    const s = this.s
    const active = chartTerms(s.terms)
    const apply = (keep: (n: number) => boolean) => {
      let terms = s.terms
      for (let n = 0; n <= 99; n++) terms = setNumber(terms, n, keep(n))
      this.edit({ terms })
    }
    return html`${this.controls('chart')}<p>${numberLine(this.selected)}</p>
      <small>Gold corners mark primes. Filled cells show the size of the wave.</small>
      <div class="buttons"><button @click=${() => apply(isPrime)}>Primes</button>
        <button @click=${() => apply(n => this.selected !== 0 && n % this.selected === 0)}
          ?disabled=${!this.selected}>Multiples of ${this.selected}</button>
        <button @click=${() => apply(() => false)}>Clear chart</button></div>
      <div class="chart" style=${'--cols:' + s.columns} @keydown=${(e: KeyboardEvent) => {
        const by = new Map([['ArrowUp', -s.columns],['ArrowDown',s.columns],['ArrowLeft',-1],['ArrowRight',1]]).get(e.key)
        if (!by) return
        e.preventDefault()
        const target = e.target as HTMLButtonElement
        const n = clamp(Number(target.dataset.n) + by, 0, 99)
        ;(e.currentTarget as HTMLElement).querySelector<HTMLButtonElement>('[data-n="' + n + '"]')?.focus()
      }}>
        ${Array.from({ length: 100 }, (_, n) => {
          const t = active.get(n), amount = t ? lengthOf(t.amount) : 0
          const inspect = () => { this.selected = n; this.update() }
          return html`<button ?data-prime=${isPrime(n)} data-n=${n} title=${numberLine(n)}
            style=${'--level:' + Math.min(1, .5 + amount/6)} aria-pressed=${!!t}
            @pointerenter=${inspect} @focus=${inspect}
            @click=${() => this.edit({ terms: setNumber(s.terms, n, !t) })}>
            ${n}${t && Math.abs(amount-1)>1e-6 ? html`<sup>${fmtNum(amount)}</sup>` : nothing}</button>`
        })}</div>`
  }

  private operations() {
    const s = this.s
    return html`<small>Each operation changes the whole list of waves.</small>
      <div class="buttons">${(['shift', 'smear'] as const).map(mode =>
        toggleButton({ text: (this.running === mode ? 'Stop ' : 'Run ') + mode, pressed: this.running === mode },
          () => this.run(mode)))}</div>
      ${OPS.map(op => html`<button class="entry" @click=${() => this.edit({ terms: op.apply(s.terms) })}>
        <b>${op.name(SHAPES[s.shapeId])}</b><small>${op.says(SHAPES[s.shapeId])}</small></button>`)}
      <button @click=${() => this.edit({ terms: softenEnd(s.terms) })}>Soften the end</button>`
  }

  private codes() {
    return html`<p>Divide each whole number by the chosen divisor. Its remainder sets the turn.
      A dash removes the wave.</p>
      ${Object.values(CODES).map(c => html`<button class="entry" @click=${() => this.edit({ terms: code(this.s.terms, c.id) })}>
        <b>Divide by ${c.divisor}</b><small>${c.turns.map(t => t === null ? '—' : t + '°').join(' · ')}</small></button>`)}`
  }

  private viewfinder(key: 'probe' | 'pin' | 'probe2') {
    const s = this.s
    const sh = SHAPES[s.shapeId]
    const drag = (event: PointerEvent) => {
      const canvas = event.currentTarget as HTMLCanvasElement
      if (event.type === 'pointerdown') {
        if (event.button !== 0) return
        canvas.setPointerCapture(event.pointerId)
      }
      if (!canvas.hasPointerCapture(event.pointerId)) return
      const box = canvas.getBoundingClientRect()
      const x = clamp((event.clientX - box.left) / box.width, 0, 1)
      const y = clamp((event.clientY - box.top) / box.height, 0, 1)
      const at: UV = { u: sh.u.min + x * (sh.u.max - sh.u.min), v: sh.v.max - y * (sh.v.max - sh.v.min) }
      this.edit({ [key]: at }, key)
    }
    return html`${miniature(s,'Drag a point on the surface', at => this.edit({ [key]: at },key))}
      <canvas class="finder" data-view=${key} width="480" height="240" role="img"
        aria-label="Drag across the unrolled surface" @pointerdown=${drag} @pointermove=${drag}
        @lostpointercapture=${() => this.doc.commit()}></canvas>
      <small>Drag across ${sh.u.plain} and up ${sh.v.plain}.</small>`
  }
  private shape() {
    const sh = SHAPES[this.s.shapeId]
    return html`${shapePalette(this.s.shapeId,id=>this.edit({...position(id,SHAPES[id].start,this.s.loop),
      loopT:this.s.measure==='between'?1:0}))}
      ${this.controls('shape')}<p>${sh.blurb}</p>
      <canvas class="preview" width="480" height="240" aria-label="Surface preview"></canvas>
      <p>${sh.u.name} × ${sh.v.name}</p>
      <small>Changing shape moves the dot and pin to the new starting position. Waves stay in place.</small>`
  }
  private spread() {
    const s = this.s
    return html`${this.viewfinder('pin')}${this.controls('spread')}
      <p>${spreadSay(s.spread, SHAPES[s.shapeId], s.probe, s.pin).formula}</p>
      <small>Stripes ignore the pin. Choosing a pin spread changes Multiplicity paint to Direction.</small>`
  }
  private paint() {
    return html`<canvas class="preview" width="480" height="240" aria-label="Paint preview"></canvas>
      ${legend(this.s, this.range)}
      ${this.controls('paint')}<small>Four at once shows Direction, X, Y and Length.
      Multiplicity counts patterns at (1, 0) and requires stripes.</small>`
  }
  private relief() {
    return html`<canvas class="preview" width="480" height="240" aria-label="Relief preview"></canvas>
      ${this.controls('relief')}<small>Choose a quantity and raise its height above zero to see the surface lift.</small>`
  }
  private camera() {
    const c = this.cameraControl
    return html`<canvas class="finder camera" data-view="camera" width="480" height="240" tabindex="0"
      aria-label="Drag to orbit the surface" @pointerdown=${c.down} @pointermove=${c.move}
      @pointerup=${c.up} @pointercancel=${c.up} @lostpointercapture=${c.up}
      @wheel=${c.wheel} @dblclick=${c.reset} @contextmenu=${(e:Event) => e.preventDefault()}
      @keydown=${c.key} @keyup=${c.commit}></canvas>
      <small>Drag here or on the big view. Scroll or pinch to zoom. Use two fingers or the middle button to pan.</small>
      ${this.controls('camera')}<button @click=${c.reset}>Reset view</button>`
  }
  private probe() {
    const s = this.s
    const at = livePoint(s)
    const p = readPoint(s, at)
    const direction = directionOf(p)
    return html`${this.viewfinder('probe')}${this.controls('probe')}
      ${s.measure !== 'off' ? html`<small>Marker at ${fmtNum(at.u)} · ${fmtNum(at.v)}.
        White dot ${fmtPair(readPoint(s))}</small>` : nothing}
      <output>${fmtPair(p)} · Length ${fmtNum(lengthOf(p))} · ${direction === null ? 'No direction' : fmtDeg(direction)}</output>
      <details><summary>Work through the pair</summary><p>${lengthWorking(p)}</p><p>${directionWorking(p)}</p></details>`
  }
  private measure() {
    const s = this.s
    const m = s.measure === 'off' ? null : sample(s, () => measureWalk(sceneShape(s), s.terms,
      s.measure as 'between' | 'loop', s.probe, s.probe2, s.loop, s.loopSize))
    const walk = m?.walk
    const validTurn = walk && !walk.throughPit && !walk.noJoin
    const between = walk && s.measure === 'between' ? sample(s, () =>
      readBetween(sceneShape(s), s.terms, s.probe, s.probe2, walk)) : null
    return html`${s.measure === 'between' ? this.viewfinder('probe2') : nothing}
      ${this.controls('measure')}
      ${m && walk ? html`<div class="row">${toggleButton({ text: this.running === 'walk' ? 'Stop' : 'Walk',
        pressed: this.running === 'walk' }, () => this.run('walk'))}
        <output>${fmtPair(readPoint(s, m.route.pointAt(s.loopT)))}</output></div>
        ${validTurn ? html`${trace(walk.cum)}<output>${fmtNum(walk.total)}° · ${fmtNum(walk.total / 360)} turns</output>` :
          html`<output>${walk.throughPit ? 'Zero · ' : ''}Turn —</output>`}
        <button @click=${() => this.edit({ loopT: 0 })}>Back to the start</button>
        ${between ? html`<output>Δu ${fmtNum(between.du)} · Δv ${fmtNum(between.dv)}
          <br>Angle between pairs ${between.angle === null ? 'undefined' : fmtNum(between.angle) + '°'}
          ${validTurn ? html`<br>${between.rate === null ? 'Range ' + fmtNum(between.maxDown) + '° to ' + fmtNum(between.maxUp) + '°' :
            'Rate ' + fmtNum(between.rate) + '° per u'}` : nothing}</output>` : nothing}
        ${walk.jumpInside ? html`<p>This loop encloses a discontinuity. Its turns cannot count zeros.</p>` : nothing}`
        : html`<small>Choose Between for a second point or Loop for a closed path.</small>`}`
  }
  private plane() {
    const s = this.s
    const mode = s.measure !== 'off' ? 'walk' : 'line'
    return html`${pathGraph(s, 'plane', mode === 'walk', this.edit.bind(this))}
      ${toggleButton({ text: this.running === mode ? 'Stop' : 'Follow the path', pressed: this.running === mode },
        () => this.run(mode))}
      ${arrows({ ...s, probe: livePoint(s) })}`
  }
  private graph(kind: 'scope' | 'plane' | 'turns' | 'length') {
    return html`${pathGraph(this.s, kind, true, this.edit.bind(this))}
      ${kind === 'scope' ? this.controls('scope') : nothing}`
  }
  private cork(measured = false) {
    const key = measured ? 'loop' : 'line'
    const options: Look[] = ['corner', 'front', 'above', 'end']
    const set = (cam: Camera) => { this.views[key] = cam; this.update() }
    return html`${pathGraph(this.s, 'coil', measured, this.edit.bind(this), this.views[key]!, set)}
      <div class="buttons">${options.map(look => toggleButton({ text: look, pressed: LOOKS[look] === this.views[key] },
        () => set(LOOKS[look])))}</div>`
  }
  private pull() {
    return html`${this.controls('pull')}${pullView(this.s, this.edit.bind(this), () => this.run('line'), this.running === 'line')}`
  }
  private whole(part:'cos'|'sin') {
    const s=this.s
    return s.terms.map((t,i) => {
      const { sign, body } = printTerm(SHAPES[s.shapeId],t,part)
      return (sign < 0 ? ' − ' : i ? ' + ' : '') + plain(body)
    }).join('') || '0'
  }
  private math() {
    const s=this.s, m=morphReading(s)
    if (m) return html`<h3>Local blend at the dot</h3>
      <output>f = ${fmtNum(m.f,5)}<br>z = (1 − f) z₀ + f z₁<br>
        z₀ = ${fmtPair(m.a)} on ${SHAPES[m.source].name}<br>
        z₁ = ${fmtPair(m.b)} on ${SHAPES[m.target].name}<br>
        z = ${fmtPair(readPoint(s))}</output>
      <p>Start order and easing set the local fraction f. The two values are sampled before mixing.</p>`
    return sample(s, () => html`<output>${writeSum(SHAPES[s.shapeId], s.terms)}</output>
      <h3>Whole function</h3>
      <output>x = ${this.whole('cos')}<br>y = ${this.whole('sin')}</output>
      <h3>At the dot · ${fmtPair(readPoint(s))}</h3>
      ${s.terms.map(t => {
        const at = termAt(SHAPES[s.shapeId], t, s.probe.u, s.probe.v)
        return html`<section><b>Wave ${t.n} · ${fmtPair(at.pair)}</b>
          <output>x = ${plain(at.xText)}<br>y = ${plain(at.yText)}</output></section>`
      })}`)
  }
  private guides() {
    const guide = GUIDES[this.guide]!
    const result = lesson(guide, this.step)
    const choose = (step: number) => {
      this.step = step
      this.update()
    }
    return html`${picker('Guide', GUIDES.map(g => g.title), this.guide, i => { this.guide = i; choose(0) })}
      <div class="row"><button ?disabled=${!this.step} @click=${() => choose(this.step - 1)}>Back</button>
        <b>${this.step + 1} / ${guide.steps.length}</b>
        <button ?disabled=${this.step === guide.steps.length - 1} @click=${() => choose(this.step + 1)}>Next</button></div>
      ${guideView(result, () => choose(Math.min(this.step + 1, guide.steps.length - 1)))}
      <button class="primary" @click=${() => {
        this.prior ??= this.s
        this.edit({ ...result.scene, dark: this.s.dark })
        if (result.step.walk) this.run('walk')
      }}>Use this scene</button>
      ${this.prior ? html`<button @click=${() => {
        this.edit(this.prior!)
        this.prior = undefined
      }}>Restore earlier scene</button>` : nothing}
      <small>Steps preview independently. Applying a step replaces the document.</small>`
  }

  private files() {
    const save = () => downloadText(this.doc.save(), 'donut.json', 'json')
    const load = async (e: Event) => {
      const file = input(e).files?.[0]
      input(e).value = ''
      if (!file) return
      const before = this.s
      try {
        const text = await readJSON(file)
        if (before !== this.s) throw Error('The document changed. Choose the file again.')
        this.stop()
        this.doc.open(text)
        this.error = ''
      } catch {
        this.errorHome = 'files'
        this.error = 'Unable to open this file. Your work is unchanged.'
      }
      this.update()
    }
    return html`<h3>Donut scene · JSON</h3>
      <p>Save the surface, waves, camera, pin, drawing tools and both sides of an A/B mix. Playback opens paused.</p>
      <button class="primary" @click=${save}>Save scene</button>
      <label>Open scene<input type="file" accept=".json,application/json" @change=${load}></label>
      <button @click=${() => this.edit({ ...opening(), dark: this.s.dark })}>Start over</button>
      <small>Opening a scene or starting over can be undone.</small>`
  }

  move(redo: boolean) {
    this.stop()
    if (redo) this.doc.redo()
    else this.doc.undo()
  }
  private history() {
    return html`<div class="buttons">
      <button ?disabled=${!this.doc.canUndo} @click=${() => this.move(false)}>Undo</button>
      <button ?disabled=${!this.doc.canRedo} @click=${() => this.move(true)}>Redo</button>
      </div><small>Each drag, run or sweep is one edit. Use Ctrl or ⌘ with Z to undo, Shift and Z to redo.</small>
      <output>${writeSum(SHAPES[this.s.shapeId], this.s.terms)}</output>`
  }

  private explorer() {
    const { matches } = searchQuery(this.search)
    const groups = this.apps.map(app => ({
      title: app.title, rows: this.fields.filter(f => f.owner === app.id &&
        matches(searchEntry(f.label,[app.title,f.key]))),
    })).filter(g => g.rows.length)
    return html`<input aria-label="Find setting" type="search" placeholder="Search settings" .value=${this.search}
      @input=${(e: Event) => { this.search = input(e).value; this.update() }}>
      ${groups.length ? groups.map(g => html`<details open><summary>${g.title}</summary>
        ${g.rows.map(f => html`<section>
          <div class="row"><code>${f.key}</code>
            ${this.reveal ? html`<button aria-label=${'Reveal ' + f.label} @click=${() => this.reveal?.(f)}>↗</button>` : nothing}
          </div>${fieldView(f)}</section>`)}
        </details>`) : html`<p>No settings match.</p>`}`
  }
}
