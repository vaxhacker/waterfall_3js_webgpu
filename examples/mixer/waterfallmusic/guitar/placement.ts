import { LitElement, html, svg, css, nothing } from 'lit'
import { pickupWeights } from '@waterfallmusic/sdk/guitar/pickup'
import { micInks, micDrawing } from '@waterfallmusic/sdk/guitar/mic-drawings'
import {
  arrange,
  capsules,
  centre,
  fieldMics,
  fitMic,
  layouts,
  micKey,
  moveMic,
  nudgeMic,
  placement,
  standMic,
  stands,
  type FieldMix,
  type Part,
  type Stand,
} from '@waterfallmusic/sdk/guitar/field-mic-design'
import { cabinetRails as rails, deskMix, deskPatch } from '@waterfallmusic/sdk/guitar/design'

const xPos = (x: number) => 0.085 + 0.83 * x
const yPos = (depth: number) => 0.88 - 0.58 * depth
const lines = rails.map((_, i) =>
  Array.from({ length: 51 }, (_, j) => {
    const x = j / 50
    return `${j ? 'L' : 'M'}${100 * xPos(x)} ${100 * yPos(centre(i, x))}`
  }).join(' '),
)
const groups = [...new Set(capsules.map(m => m.group))]
const positions = ['Across', 'Depth', 'Height', 'Aim', 'Tilt', 'Pan', 'Width', 'Level', 'Send'] as const

// A stage tailored to the speaker, using the recorder's placement, stand
// drawings and pickup functions. Only the highlighted stand is UI state.
class CabinetPlacement extends LitElement {
  static override properties = {
    patch: { attribute: false },
    change: { attribute: false },
    speaker: { type: String },
    picked: { state: true },
  }
  declare patch: Record<string, number>
  declare change: (p: Record<string, number>) => void
  declare speaker: string
  declare picked: Stand
  constructor() {
    super()
    this.picked = 1
  }
  override disconnectedCallback() {
    this.drag = undefined
    super.disconnectedCallback()
  }
  private drag: { id: number; n: Stand; ox: number; oy: number; box: DOMRect; rail: number } | undefined
  private commit(values: Partial<FieldMix>) {
    if (this.isConnected) this.change(deskPatch(values))
  }
  private point(e: PointerEvent, mix: FieldMix, n: Stand, grip: boolean) {
    if (!e.isPrimary || e.button !== 0 || this.drag || !mix[micKey(n, 'Model')]) return
    const stage = this.renderRoot.querySelector<HTMLElement>('.stage')!
    const box = stage.getBoundingClientRect(),
      p = placement(mix, n)
    if (!box.width || !box.height) return
    this.picked = n
    this.drag = {
      id: e.pointerId,
      n,
      box,
      rail: p.rail,
      ox: grip ? e.clientX - box.left - xPos(p.x) * box.width : 0,
      oy: grip ? e.clientY - box.top - yPos(p.depth) * box.height : 0,
    }
    stage.setPointerCapture(e.pointerId)
    if (!grip) this.move(e)
  }
  private move(e: PointerEvent) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    const x = ((e.clientX - d.box.left - d.ox) / d.box.width - 0.085) / 0.83
    const depth = (0.88 - (e.clientY - d.box.top - d.oy) / d.box.height) / 0.58
    const patch = moveMic(d.n, x, depth, d.rail)
    d.rail = patch[micKey(d.n, 'Rail')]!
    this.commit(patch)
  }
  private end(e: PointerEvent) {
    if (this.drag?.id === e.pointerId) this.drag = undefined
  }
  private key(e: KeyboardEvent, mix: FieldMix, n: Stand) {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
    if (!dx && !dy) return
    e.preventDefault()
    e.stopPropagation()
    this.picked = n
    this.commit(nudgeMic(mix, n, dx, dy))
  }
  private stand(mix: FieldMix, n: Stand) {
    const id = mix[micKey(n, 'Model')],
      mic = standMic(mix, n)
    if (!id || !mic) return nothing
    const selected = n === this.picked
    const muted =
      (mix.audioFieldRigListen ? mix.audioFieldRigListen !== n : mix[micKey(n, 'Mute')] === 1) ||
      mic.level <= -60
    const directional = mic.model.focus > 0 || mic.model.pattern === 'sphere'
    return html`<button type="button" class="pin" style=${`left:${100 * xPos(mic.x)}%;top:${100 * yPos(mic.depth)}%;--angle:${mic.aim}deg;--elevation:${Math.round(4 * mic.height)}px`}
    aria-pressed=${selected} ?data-quiet=${muted} aria-label=${`Move mic ${n} · ${mic.model.name}`}
    title=${`${mic.model.name} · Drag or use the arrow keys`} aria-description="Drag or use the arrow keys to move this mic."
    @pointerdown=${(e: PointerEvent) => {
      e.stopPropagation()
      this.point(e, mix, n, true)
    }}
    @click=${() => {
      this.picked = n
    }} @keydown=${(e: KeyboardEvent) => this.key(e, mix, n)}>
    ${selected ? html`<i class=${directional ? 'beam' : 'ring'}></i>` : nothing}
    <svg aria-hidden="true" viewBox="0 0 44 84">${micDrawing(id)}</svg><b>${n}</b>
  </button>`
  }
  private slider(mix: FieldMix, n: Stand, part: Part) {
    const key = micKey(n, part)
    const [, min, max, step, unit] = fieldMics.controls[key]
    return html`<label class="slider"><span>${part} <b>${mix[key]}${unit}</b></span>
    <input aria-label=${`Mic ${n} ${part}`} type="range" min=${min} max=${max} step=${step}
      .value=${String(mix[key])} @input=${(e: Event) => this.commit({ [key]: (e.target as HTMLInputElement).valueAsNumber })}></label>`
  }
  protected override render() {
    if (!this.patch || !this.change) return nothing
    const mix = deskMix(this.patch),
      n = this.picked
    const id = mix[micKey(n, 'Model')],
      p = placement(mix, n),
      mute = micKey(n, 'Mute')
    const weights = pickupWeights(standMic(mix, n), 2)
    const preset = html`<select aria-label="Mic layout" @change=${(event: Event) => {
      const menu = event.currentTarget as HTMLSelectElement
      this.picked = 1
      this.commit(arrange(Number(menu.value)))
      menu.value = ''
    }}>
      <option value="" disabled selected>Load layout…</option>
      ${layouts.map((name, i) => html`<option value=${i}>${name}</option>`)}
    </select>`
    const select = html`<select aria-label="Capsule" @change=${(event: Event) =>
      this.commit(fitMic(mix, n, Number((event.currentTarget as HTMLSelectElement).value)))}>
      ${groups.map(
        group => html`<optgroup label=${group}>
        ${capsules.map((c, i) =>
          c.group === group ? html`<option value=${i} .selected=${id === i}>${c.name}</option>` : nothing,
        )}
      </optgroup>`,
      )}
    </select>`
    return html`
    <div class="top"><strong>Mic placement</strong><label>${preset}</label>
      <label>Listen <select aria-label="Listen" @change=${(event: Event) =>
        this.commit({ audioFieldRigListen: Number((event.currentTarget as HTMLSelectElement).value) })}>
        <option value="0" .selected=${!mix.audioFieldRigListen}>All stands</option>
        ${stands.map(
          i => html`<option value=${i} .selected=${mix.audioFieldRigListen === i}
          ?disabled=${!mix[micKey(i, 'Model')]}>Mic ${i}</option>`,
        )}
      </select></label>
    </div>
    <div class="stands">${stands.map(
      i => html`<button type="button" aria-label=${`Edit stand ${i}`} aria-pressed=${i === n}
     @click=${() => {
       this.picked = i
     }} title=${capsules[mix[micKey(i, 'Model')]]!.name}>${i}<i ?data-on=${!!mix[micKey(i, 'Model')]}></i></button>`,
    )}</div>
    <div class="stage" @pointerdown=${(e: PointerEvent) => this.point(e, mix, n, false)}
     @pointermove=${this.move} @pointerup=${this.end} @lostpointercapture=${this.end} @pointercancel=${this.end}>
     <div class="box" aria-hidden="true"><i></i><strong>${this.speaker}</strong><i></i></div>
     <svg class="rails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
       ${micInks}${lines.map((line, i) => svg`<path d=${line} stroke=${p.rail === i ? '#ffdb89' : '#ccb896'}/>`)}
     </svg>
     ${stands.map(i => this.stand(mix, i))}
     <span>${id ? `0${n} · ${rails[p.rail]} · ${Math.round(100 * p.x)}% across` : 'Choose a capsule below'}</span>
    </div>
    <div class="selectors"><label>Mic ${n} ${select}</label>
      ${
        id
          ? html`<label>Rail <select aria-label="Rail" @change=${(event: Event) =>
              this.commit({
                [micKey(n, 'Rail')]: (event.currentTarget as HTMLSelectElement).selectedIndex,
                [micKey(n, 'Depth')]: 0,
              })}>
          ${rails.map((rail, i) => html`<option .selected=${p.rail === i}>${rail}</option>`)}
        </select></label>
      <button type="button" aria-pressed=${!!mix[mute]} @click=${() => this.commit({ [mute]: Number(!mix[mute]) })}>Mute</button>`
          : nothing
      }
    </div>
    ${
      id
        ? html`<div class="info">Mic ${n} · ${capsules[id]!.name} <b>Pickup · L ${weights[0]!.toFixed(2)} &nbsp; R ${weights[1]!.toFixed(2)}</b></div>
      <div class="faders">${positions.map(part => this.slider(mix, n, part))}</div>`
        : nothing
    }`
  }
  static override styles = css`
 :host {display:grid;gap:10px;min-width:0;container:desk / inline-size;color:#fff1d8;font:600 13px system-ui}
 *{box-sizing:border-box;min-width:0}
 .top,.selectors,.stands,.faders{display:grid;align-items:center;gap:8px}
 .top,.faders{grid-template-columns:repeat(3,minmax(0,1fr))}
 .top strong{font:italic 700 23px Georgia,serif}
 .selectors{grid-template-columns:1.3fr 1fr auto}
 label,.info{display:flex;align-items:center;gap:8px;white-space:nowrap}
 .info{white-space:normal;flex-wrap:wrap;justify-content:space-between;font-size:12px;color:#deceb3}
 .stands{grid-template-columns:repeat(8,1fr);gap:4px}
 select,button{background:#161b1d;color:#fff4de;border:1px solid #87735d;border-radius:5px;padding:7px;min-height:37px;font:inherit;cursor:pointer}
 select{flex:1}
 .stands i{display:inline-block;border-radius:50%;background:#554e46;width:6px;height:6px;margin-left:6px}
 .stands i[data-on]{background:#99d7c5;box-shadow:0 0 4px #628576}
 button[aria-pressed=true]{background:#ffda91;color:#241505}
 button[aria-pressed=true] i[data-on]{background:#006453}
 button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid white;outline-offset:2px}
 .stage{position:relative;height:clamp(255px,42cqi,322px);border:1px solid #8d7253;border-radius:6px;isolation:isolate;overflow:hidden;touch-action:none;user-select:none;cursor:crosshair;
 background:linear-gradient(#110f10 0%,#392c23 19%,#78563a 20%,#271c18 100%)}
 .stage::before{content:"";position:absolute;inset:20% 0 0;background:repeating-linear-gradient(0deg,#0002 0 1px,#fff1 1px 2px,transparent 2px 23px),repeating-linear-gradient(90deg,#fff1 0 1px,transparent 1px 68px);transform:perspective(310px) rotateX(28deg) scale(1.4)}
 .stage>*:not(button),.pin>*{pointer-events:none}
 .box{position:absolute;top:2%;left:22%;width:56%;height:21%;display:flex;justify-content:space-around;align-items:center;border:3px solid #120e09;border-radius:5px;color:#ffdeb0;font:italic 700 clamp(11px,2.2cqi,18px) Georgia,serif;background:repeating-linear-gradient(90deg,#32271d,#32271d 1px,#211b18 1px,#211b18 3px);box-shadow:0 6px 15px #120b08}
 .box i{height:82%;aspect-ratio:1;border-radius:50%;background:radial-gradient(#b39869 4%,#604d38 24%,#191512 31%,#493b2d 58%,#070604 64%,#957758 69%,#110e0c 71%)}
 .stage>span{position:absolute;right:5px;bottom:4px;background:#171410dd;padding:3px 7px;border-radius:3px;font:11px ui-monospace,monospace}
 .rails{position:absolute;inset:0;width:100%;height:100%}
.rails>path{stroke-width:1.4;stroke-dasharray:4 6;vector-effect:non-scaling-stroke;fill:none}
 .pin,.pin[aria-pressed=true]{position:absolute;transform:translate(-50%,-75%);border:none;background:none;cursor:grab;touch-action:none;width:44px;height:74px;padding:0}
 .pin[aria-pressed=true]{z-index:2;filter:drop-shadow(0 0 5px #ffc97788)}
 .pin svg{position:absolute;height:54px;width:32px;bottom:calc(10px + var(--elevation));left:6px;filter:drop-shadow(2px 3px 2px #0009)}
 .pin::before{content:"";position:absolute;bottom:9px;left:21px;height:24px;background:#9d8c78;width:3px}
 .pin b{position:absolute;left:11px;bottom:0;padding:2px;border:1px solid #f3d194;background:#241913;color:#fae4c2;width:22px;border-radius:50%}
 .pin[data-quiet] svg{opacity:.42}
 .pin[aria-pressed=true] b{background:#ffda91;color:#211605}
 .pin i{position:absolute;bottom:40%;left:50%;border-radius:50%;width:105px;height:105px;transform:translate(-50%,50%) rotate(var(--angle));background:conic-gradient(from -35deg,#ffdc8966 0 70deg,transparent 70deg);border:1px dashed #ffe8c386}
 .pin .ring{background:#ffdc8925}
 .slider{display:grid;gap:2px;background:#130e0c66;padding:6px 10px;border-radius:5px}
 .slider span{display:flex;justify-content:space-between}
 input{width:100%;margin:0;accent-color:#ffda91;height:23px;cursor:ew-resize}
 .info b,.slider b{color:#ffda91;font:12px ui-monospace,monospace}
 @media (pointer: coarse) {button,select {min-height:44px} input {height:36px}}
 @container desk (width < 510px){
  .top,.selectors{grid-template-columns:1fr auto}
  .top strong,.selectors label:first-child{grid-column:1/-1}
  .top label{flex-direction:column;align-items:stretch;gap:2px}
  .top label:last-child{flex-direction:row;align-items:center}
  .faders{grid-template-columns:repeat(2,minmax(0,1fr))}
  .stands button{padding:3px}
  .stands i{margin-left:3px}
 }
 @container desk (width < 345px){
  .top,.selectors{grid-template-columns:1fr}
  .stands{grid-template-columns:repeat(4,1fr)}
 }
 `
}
export function registerPlacement(registry: CustomElementRegistry) {
  if (!registry.get('music-mics')) registry.define('music-mics', CabinetPlacement)
}
