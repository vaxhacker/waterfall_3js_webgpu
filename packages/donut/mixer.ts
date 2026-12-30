import { html } from 'lit'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { rangeInput, selectField } from '@waterfallsim/sdk/controls'
import { glideStep, SweepClock, sweepPatterns } from '@waterfallsim/sdk/sweep'
import '@waterfallsim/studio/ui/ab-slider'
import { blends, type DonutDocument, type Mix, type Scene } from '@waterfallsim/donut/scene'
import { nativeUV, defaultMotion, easings, fronts, matches, motionDials, type MotionKey } from '@waterfallsim/donut/math/deform'
import { morphFigure } from '@waterfallsim/donut/figures'
import { shapeSlot, shapeStudies, shapeStudy, capture, mixLayers, mixScene, presetSlot, startMix, swapMix } from '@waterfallsim/donut/morph'
import { presetSections, type SavedSurface } from '@waterfallsim/donut/gallery'
import { PRESETS, SHAPES, SHAPE_IDS } from '@waterfallsim/donut/math'
import { fieldView, type Setting } from '@waterfallsim/donut/settings'

/** Public A/B controller. Opening or browsing leaves the scene unchanged.
 * The animation uses Studio's clock and records a pass as one edit. */
export class PresetMixer {
  private frame = 0
  private destination: number | undefined
  private touching = false
  private draft?: { scene: Scene; mix: Mix }
  private clock: SweepClock | undefined
  private playingScene: Scene | undefined
  constructor(readonly doc: DonutDocument, private update: () => void, private interrupt: () => void,
    private saved: () => readonly SavedSurface[] = () => []) {}

  get mix() {
    const scene = this.doc.value
    if (scene.mix) return scene.mix
    if (this.draft?.scene !== scene) {
      const mix = startMix(scene)
      mix.b = shapeSlot(mix.b,scene.shapeId==='sphere'?'donut':'sphere')
      this.draft = { scene,mix }
    }
    return this.draft.mix
  }

  stop() {
    if (!this.frame) return
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.destination = undefined
    this.playingScene = undefined
    this.clock = undefined
    this.doc.commit()
    this.update()
  }

  private apply(mix: Mix, group?: string) {
    this.doc.edit(mixScene(this.doc.value,mix),group)
  }
  tune(patch: Partial<Mix>, group?: string) {
    this.interrupt()
    if (patch.seconds && this.clock) {
      this.clock.retime(patch.seconds)
      this.apply({ ...this.mix, ...patch },'ab-play')
      this.playingScene = this.doc.value
      return
    }
    this.stop()
    this.apply({ ...this.mix, ...patch },group)
  }
  assign(side: 'a'|'b', id: string) {
    const slot = id ? presetSlot({ ...this.doc.value, ...this.mix[side].deck },id) :
      { preset:'', title:'Captured ' + side.toUpperCase(), deck:capture(this.doc.value) }
    this.tune({ [side]:slot })
  }
  /** A mix carries its own copy, so renaming or deleting a saved entry cannot change playback. */
  assignSaved(side: 'a'|'b', item: SavedSurface) {
    this.tune({ [side]:{title:item.name,preset:'',deck:structuredClone(item.data)} })
  }
  swap() {
    if (!this.frame || this.destination !== undefined) { this.tune(swapMix(this.mix)); return }
    this.apply(swapMix(this.mix),'ab-play')
    this.playingScene = this.doc.value
  }

  get moving() { return !!this.frame }

  scrub(destination: number) {
    this.interrupt()
    if (this.destination !== undefined) { this.destination = destination; return }
    this.stop()
    this.destination = destination
    this.playingScene = this.doc.value
    let last = performance.now(), velocity = 0
    const tick = (now:number) => {
      if (this.doc.value !== this.playingScene || this.destination === undefined) { this.stop(); return }
      const m = this.mix
      const step = glideStep(m.position,velocity,this.destination,Math.max(0,now-last)/1000,m.glideMs)
      velocity = step.velocity
      last = now
      if (step.position !== m.position) {
        this.apply({ ...m,position:step.position },'mix.fader')
        this.playingScene = this.doc.value
      }
      if (step.settled && !this.touching) { this.stop(); return }
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }
  cancel() {
    this.stop()
    if (this.doc.value.mix) this.doc.edit({ ...this.mix.original, mix:null })
  }
  play(loop: boolean) {
    this.interrupt()
    this.stop()
    const start = this.mix
    const low = start.from/1000, high = start.to/1000
    const origin = Math.max(low,Math.min(high,start.position))
    const back = origin > (low+high)/2
    const end = back ? low : high
    if (loop) this.clock = new SweepClock(start,start.seconds,origin)
    let last = performance.now(), position = origin
    this.playingScene = this.doc.value
    const tick = (now: number) => {
      if (this.doc.value !== this.playingScene) { this.stop(); return }
      if (now-last < 1000/30) { this.frame = requestAnimationFrame(tick); return }
      const dt = (now-last)/1000
      last = now
      const delta = dt * (high-low)/this.mix.seconds
      position = this.clock ? this.clock.advance(dt) :
        back ? Math.max(low, position-delta) : Math.min(high, position+delta)
      this.apply({ ...this.mix, position: this.mix.flipped === start.flipped ? position : 1-position },'ab-play')
      this.playingScene = this.doc.value
      if (!loop && position === end) { this.stop(); return }
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
    this.update()
  }

  settings(): Setting[] {
    const m = this.mix
    const fields: Setting[] = []
    const add = (id: string, label: string, reading: string, domain: string, control: Setting['control']) =>
      fields.push({ key: 'mix.' + id, owner: 'mix', label, reading, domain, control })
    const choice = (key: string, label: string, reading: string, domain: string,
      items: readonly string[], select: (index:number) => void) =>
      add(key,label,reading,domain,() => html`<label class="choice"><span>${label}</span>${
        selectField({label},items.map((name,i) => html`<option value=${i} .selected=${reading===name}>${name}</option>`),
          (_,i) => select(i))}</label>`)
    for (const side of ['a','b'] as const) {
      const slot = m[side]
      choice('shape-'+side,'Shape '+side.toUpperCase(),SHAPES[slot.deck.shapeId].name,'Keep the waves and change the surface',
        SHAPE_IDS.map(id=>SHAPES[id].name),i=>this.tune({[side]:shapeSlot(slot,SHAPE_IDS[i]!)}))
      add(side,'Preset '+side.toUpperCase(),slot.title,'Capture or select one of '+PRESETS.length+' presets or a saved surface', () =>
        html`<div class="deck"><button title="Capture the current surface" aria-label=${'Capture to '+side.toUpperCase()}
          @click=${() => this.assign(side,'')}>${side.toUpperCase()} ↓</button>
          ${selectField({label:'Preset '+side.toUpperCase()},[
            html`<option .selected=${!slot.preset} value="">${slot.preset ? 'Capture current' : slot.title}</option>`,
            this.saved().length ? html`<optgroup label="Saved here">${this.saved().map(item =>
              html`<option value=${'saved:'+item.name}>${item.name}</option>`)}</optgroup>` : '',
            ...presetSections.map(group => html`<optgroup label=${group.name}>${group.items.map(p =>
              html`<option value=${p.id} .selected=${slot.preset===p.id}>${p.name}</option>`)}</optgroup>`)
          ],id => {
            if (!id.startsWith('saved:')) return this.assign(side,id)
            const item = this.saved().find(row => row.name === id.slice(6))
            if (item) this.assignSaved(side,item)
          })}
          <small>${SHAPES[slot.deck.shapeId].name} · ${slot.deck.terms.length} ${slot.deck.terms.length===1 ? 'wave':'waves'}</small></div>`)
    }
    const percent = (v:number) => +(v/10).toFixed(1)+'%'
    add('position','Scene crossfader',percent(m.position*1000),'A to B · 0% to 100%', () =>
      html`<ab-slider .a=${m.a.title} .b=${m.b.title} .position=${m.position}
        .range=${{from:m.from,to:m.to}}
        @span-change=${(e:CustomEvent<{from:number;to:number}>) => this.tune(e.detail,'mix.trim')}
        @pointerdown=${() => { this.touching=true }}
        @pointerup=${() => { this.touching=false }} @pointercancel=${() => { this.touching=false }}
        @lostpointercapture=${() => { this.touching=false }}
        @scrub=${(e:CustomEvent<number>) => this.scrub(e.detail)}
        @seek=${(e:CustomEvent<number>) => this.tune({position:e.detail})}></ab-slider>`)
    choice('mode','Blend',m.mode,blends.join(' · '),blends,i => this.tune({ mode:blends[i]! }))
    const style = m.motion
    for (const [key,label,options] of [['ease','Easing',easings],['front','Start order',fronts],['match','Match points',matches]] as const)
      choice(key,label,style[key],options.join(' · '),options,i=>this.tune({motion:{...style,[key]:options[i]!}}))
    for (const key of Object.keys(motionDials) as MotionKey[]) {
      const [label,min,max,step,unit] = motionDials[key]
      const value = style[key]
      const change = (n:number) => {
        if (!Number.isFinite(n)) return
        const v = Math.max(min,Math.min(max,step===1?Math.round(n):n))
        this.tune({motion:{...this.mix.motion,[key]:v}},'mix.motion.'+key)
      }
      add('motion.'+key,label,value+unit,min+unit+' to '+max+unit,() => html`<div class="dial">
        <span>${label}</span>${rangeInput({label,min,max,value,step,unit,change,tip:label})}
        ${numberInput({name:'Exact '+label,value,min,max,tip:label,change,integer:step===1})}<small>${unit}</small>
      </div>`)
    }
    choice('pattern','Loop pattern',m.pattern,sweepPatterns.join(' · '),sweepPatterns,i => this.tune({ pattern:sweepPatterns[i]! }))
    for (const key of ['seconds','glideMs','delay','from','to'] as const) {
      const [label,min,max,step,unit] = ({
        glideMs:['Glide',0,500,1,'ms'],seconds: ['Time per pass',.25,60,.25,'s'],delay:['Delay',0,30,.25,'s'],
        from:['Loop start',0,m.to-1,1,'‰'],to:['Loop end',m.from+1,1000,1,'‰'],
      } as const)[key]
      const value = m[key]
      const change = (v:number) => {
        if (!Number.isFinite(v)) return
        this.tune({[key]:Math.max(min,Math.min(max,step===1?Math.round(v):v))},'mix.'+key)
      }
      add(key,label,value+unit,min+unit+' to '+max+unit,() => html`<div class="dial">
        <span>${label}</span>${rangeInput({label,min,max,value,step,unit,change,tip:label})}
        ${numberInput({name:'Exact '+label, value, min, max, tip:label, change, integer:step===1})}<small>${unit}</small>
      </div>`)
    }
    return fields
  }

  view(fields: Setting[], keep: () => void, show?:(id:string)=>void) {
    const m = this.mix
    const {dual,t,a,b} = mixLayers(m)
    const control = (id:string) => fieldView(fields.find(f => f.key==='mix.'+id)!)
    const live = !!this.doc.value.mix
    const geometric = !dual && (a.shapeId!==b.shapeId || m.mode==='Shape morph')
    return html`${morphFigure(m,dual)}
      ${control('position')}
      <div class="buttons">
        ${this.frame && this.destination === undefined ? html`<button class="primary" @click=${() => this.stop()}>Stop</button>` :
        html`<button class="primary" @click=${() => this.play(false)}>Sweep</button>
          <button @click=${() => this.play(true)}>Loop</button>`}
        <button @click=${() => this.swap()}>Swap</button>
        ${[25,50,75].map(n=>html`<button @click=${() => this.tune({position:n/100})}>${n}%</button>`)}
      </div>
      <div class="mix-slots">${(['a','b'] as const).map(side=>html`<div>
        ${control(side)}${control('shape-'+side)}
      </div>`)}</div>
      <div class="studies"><b>Try a shape change</b>
        ${shapeStudies.map(([name],i)=>html`<button @click=${(event:Event)=>{
          this.tune(shapeStudy(this.mix,i))
          const panel=(event.currentTarget as HTMLElement).closest('.instrument')
          panel?.querySelector('.morph-figure')?.scrollIntoView({block:'nearest'})
        }}>${name}</button>`)}
      </div>
      ${show && geometric && m.position>0 && m.position<1 ? html`<button @click=${()=>{
        this.stop()
        const from=(u:number)=>nativeUV(a.shapeId,{u,v:.5})
        this.doc.edit({probe:from(0),probe2:from(.5),measure:'between',showArc:false,loopT:1})
        show('ruler')
      }}>Measure across this shape →</button>`:''}
      <small>${dual ? 'Dissolve · instruments read ' + SHAPES[(t<.5?a:b).shapeId].name +
        ' on ' + ((t<.5)!==m.flipped?'A':'B') : geometric ?
        'Drag the rail to move each point. Change either shape to keep its waves. Presets load a complete side.' :
        'Each wave changes continuously. Choose two different shapes to move the mesh.'}</small>
      ${control('mode')}
      ${geometric ? html`${control('ease')}${control('front')}
        ${m.motion.front!=='Together'?control('motion.delay'):''}
        ${control('match')}
        <details open><summary>Spin, twist, lift & ripples</summary>
          <small>Effects peak halfway through each point’s journey. Both ends stay exact.</small>
          ${Object.keys(motionDials).filter(k=>k!=='delay').map(k=>control('motion.'+k))}
          <button @click=${()=>this.tune({motion:{...defaultMotion}})}>Reset motion</button>
        </details>`:''}
      ${control('seconds')}
      <details><summary>Loop and timing</summary>${control('pattern')}${control('delay')}${control('glideMs')}
        ${control('from')}${control('to')}
        <button @click=${() => this.tune({from:0,to:1000})}>Full range</button></details>
      <div class="buttons">
        <button ?disabled=${!live} @click=${keep}>Keep mix</button>
        <button ?disabled=${!live} @click=${() => { this.stop(); this.doc.edit({mix:null}) }}>${dual?'Use nearer side':geometric?'Waves on '+SHAPES[this.doc.value.shapeId].name:'Apply waves'}</button>
        <button ?disabled=${!live} @click=${() => this.cancel()}>Cancel mix</button>
      </div>
      <small>Keep mix preserves this shape and its controls. Save it in Workspace → Files. The upper rail trims the loop.
        A ↓ and B ↓ capture the native surface and waves. Editing waves exits a shape morph.</small>`
  }
}
