import type { VideoInput, Output } from '@phosphor/sdk/live'
import { html, nothing } from 'lit'
import { rangeInput, indexedSelect, selectField } from '@waterfallsim/sdk/controls'
import { dialOptions } from '@waterfallsim/sdk/parameters'
import { icon } from '@waterfallsim/studio/ui/icons'
import {
  dials,
  forms,
  keys,
  looks,
  palettes,
  menus,
  pages,
  type Key,
  type Picture,
  type Scene,
} from '@phosphor/sdk/model'
import { bands, triggers } from '@phosphor/sdk/music'
import { fractals } from '@phosphor/sdk/programs'
import { thumbnail } from '@phosphor/sdk/light'

export class Editor {
  private samples = forms.map((_, form) => thumbnail({ ...dials.defaults, form }))
  private lenses: string[] = []
  private page = 0
  private contact: { id: number; target: HTMLElement; pad: boolean; blend?: number } | undefined
  /** Sliders whose drag was cancelled while the pointer is still down. */
  private readonly dropped = new Map<number, HTMLInputElement>()
  private watching: AbortController | undefined

  constructor(
    private picture: Picture,
    private input: VideoInput,
    private output: Output,
    private reveal: (key: Key) => void,
    private openScript: () => void,
    private refresh: () => void,
  ) {}

  private begin = (event: PointerEvent) => {
    this.release(event.pointerId)
    // A second finger can take over after cancellation while the first is still down.
    if (event.button !== 0) return
    const target = event.target as HTMLElement
    const pad = target.id === 'lens'
    if (!pad && !target.matches('input[type=range]')) return
    if (this.contact) {
      // A native slider can keep sending input even after the first finger lifts.
      event.preventDefault()
      if (!pad && target !== this.contact.target) this.drop(event.pointerId, target as HTMLInputElement)
      return
    }
    // A pointer can disappear before capture. No release would finish its preview.
    try {
      target.setPointerCapture(event.pointerId)
    } catch (error) {
      if (!(error instanceof DOMException)) throw error
      event.preventDefault()
      return
    }
    // Hand over any number still being typed before starting the next edit.
    if (pad || event.isPrimary) target.focus({ preventScroll: true })
    if (!target.hasPointerCapture(event.pointerId)) {
      event.preventDefault()
      return
    }
    this.contact = { id: event.pointerId, target, pad }
    if (!pad && !this.keyOf(target)) this.input.endMix = () => this.finish(false)
    this.picture.start()
    if (pad) this.move(event)
  }
  private move = (event: PointerEvent) => {
    if (this.contact?.id !== event.pointerId || !this.contact.pad) return
    const r = this.contact.target.getBoundingClientRect()
    const clamp = (n: number) => Math.min(1, Math.max(0, n))
    const twist = Math.round(clamp((event.clientX - r.left - 12) / (r.width - 24)) * 200) - 100
    const fold = Math.round(clamp((r.bottom - 12 - event.clientY) / (r.height - 24)) * 100)
    this.picture.edit({ twist, fold })
  }
  private end = (event: PointerEvent) => {
    if (event.pointerId !== this.contact?.id) return
    this.finish(event.type !== 'pointerup')
    // The browser took the pointer away. No release will follow.
    if (event.type === 'pointercancel') this.release(event.pointerId)
  }
  finish = (cancel = true) => {
    const grab = this.contact
    this.contact = undefined
    this.input.endMix = undefined
    this.picture.finish(cancel)
    if (cancel && grab?.blend !== undefined) this.input.setMix(grab.blend)
    if (cancel && grab && !grab.pad) this.drop(grab.id, grab.target as HTMLInputElement)
    if (grab?.target.hasPointerCapture(grab.id)) grab.target.releasePointerCapture(grab.id)
  }
  /** The document is going away, and the release with it. */
  close() {
    this.finish()
    for (const id of [...this.dropped.keys()]) this.release(id)
  }
  /** The browser keeps moving a held slider after a cancel. Ignore it until
   * that pointer lets go, whatever other keys and pointers do meanwhile. */
  private drop(id: number, slider: HTMLInputElement) {
    this.dropped.set(id, slider)
    slider.addEventListener('input', this.ignore, { capture: true })
    if (this.watching) return
    this.watching = new AbortController()
    const { signal } = this.watching
    const over = (event: PointerEvent) => {
      // A move with no button down means the release went elsewhere.
      if (event.type !== 'pointermove' || !event.buttons) this.release(event.pointerId)
    }
    for (const type of ['pointerup', 'pointercancel', 'pointermove'] as const)
      document.addEventListener(type, over, { capture: true, signal })
  }
  private release(id: number) {
    const slider = this.dropped.get(id)
    if (!slider) return
    this.dropped.delete(id)
    this.restore(slider)
    if (![...this.dropped.values()].includes(slider))
      slider.removeEventListener('input', this.ignore, { capture: true })
    if (this.dropped.size) return
    this.watching?.abort()
    this.watching = undefined
  }
  // Explorer and Light sculptor can show the same setting. Only the
  // cancelled thumb should ignore input until its own pointer lets go.
  private ignore = (event: Event) => {
    event.stopImmediatePropagation()
    this.restore(event.currentTarget as HTMLInputElement)
  }
  /** Video mix belongs to the feed, so it has no key and no undo step. */
  private blend(n: number) {
    const grab = this.contact
    if (grab && !grab.pad && !this.keyOf(grab.target)) grab.blend ??= this.input.mix
    this.input.setMix(n)
  }
  private keyOf(slider: HTMLElement) {
    return slider.closest<HTMLElement>('[data-key]')?.dataset.key as Key | undefined
  }
  private restore(slider: HTMLInputElement) {
    const key = this.keyOf(slider)
    slider.value = String(key ? this.picture.value[key] : Math.round(this.input.mix))
  }
  private nudge = (e: KeyboardEvent) => {
    const { twist, fold } = this.picture.value
    const step = e.shiftKey ? 10 : 1
    switch (e.key) {
      case 'ArrowRight':
        this.picture.edit({ twist: Math.min(100, twist + step) })
        break
      case 'ArrowLeft':
        this.picture.edit({ twist: Math.max(-100, twist - step) })
        break
      case 'ArrowUp':
        this.picture.edit({ fold: Math.min(100, fold + step) })
        break
      case 'ArrowDown':
        this.picture.edit({ fold: Math.max(0, fold - step) })
        break
      default:
        return
    }
    e.preventDefault()
  }

  private choose(patch: Partial<Scene>) {
    // Like a typed number, a choice has its own undo step even when a
    // second finger is still on the slider or pad.
    if (this.contact) this.finish()
    this.picture.edit(patch)
  }

  private exact(key: Key) {
    const [label, min, max, step, unit] = dials.controls[key]
    const commit = (e: Event) => {
      const input = e.currentTarget as HTMLInputElement
      if (input.value && input.validity.valid) {
        this.choose({ [key]: input.valueAsNumber })
      }
      input.value = String(this.picture.value[key])
    }
    return html`<span class="exact">
      <input type="number" aria-label=${label + ' exact'} min=${min} max=${max} step=${step}
        .value=${String(this.picture.value[key])} @change=${commit}
        @keydown=${(e: KeyboardEvent) => {
          const input = e.currentTarget as HTMLInputElement
          if (e.key === 'Escape') {
            e.preventDefault()
            input.value = String(this.picture.value[key])
          }
          if (e.key === 'Enter') input.blur()
        }}>${unit}</span>`
  }
  private control(key: Key) {
    const [label] = dials.controls[key]
    const value = this.picture.value[key]
    const change = (n: number) => this.picture.edit({ [key]: n })
    const choices = menus[key]
    if (choices) return indexedSelect({ label }, choices, value, change)
    return html`<span class="scale" style=${
      '--amount:' +
      (((value - dials.controls[key][1]) / (dials.controls[key][2] - dials.controls[key][1])) * 100) +
      '%'
    }>
      ${rangeInput(dialOptions(dials, key, value, change))}
    </span>${this.exact(key)}`
  }
  private row(key: Key, explorer = false) {
    return html`<div class="parameter" data-key=${key} title=${dials.advice[key]}>
      <span class="label">${dials.controls[key][0]}
      </span>
      ${this.control(key)}
      ${
        explorer
          ? html`<button aria-label=${'Reveal ' + dials.controls[key][0]} title="Reveal in Sculpt"
        @click=${() => this.reveal(key)}>${icon('open', 16)}</button>`
          : nothing
      }
    </div>`
  }
  private looks() {
    const p = this.picture
    const match = p.match
    const pinned = match >= looks.length
    const label = pinned
      ? 'Unpin look'
      : match >= 0
        ? 'Edit this look to pin a variation'
        : p.full
          ? 'Unpin a look to free a slot'
          : 'Pin this look locally'
    return html`<div class="presets">
      <button class="flux" title="Cycle Flux spiral, phoenix and prism with Julia glass at 92% strength"
        @click=${() => {
          this.finish()
          p.nextFlux()
        }}>Flux</button>
      ${selectField(
        {
          label: 'Visual look',
          id: 'looks',
          hint: 'Recalls the sculpture, fractals and video effects. Keeps your music model and strength.',
        },
        html`<option value="-1" disabled .selected=${match < 0}>Custom</option>
        ${p.presets.map((preset, i) => html`<option value=${i} .selected=${match === i}>${preset.name}</option>`)}`,
        id => {
          this.finish()
          p.edit(p.presets[Number(id)]!.values)
        },
      )}
      <button class="clear-look" aria-label="Clear look" title="Clear the effects and return to a plain Halo. Undo restores the look."
        @click=${() => {
          this.finish()
          p.clearLook()
        }}>Clear</button>
      <button aria-label=${label} aria-pressed=${pinned} title=${label} ?disabled=${!pinned && (match >= 0 || p.full)}
        @click=${() => p.pin()}>${icon('star', 18)}</button>
    </div>`
  }
  private pad() {
    const { twist, fold } = this.picture.value
    return html`<div class="pad">
      <div class="section"><strong>Sculpt</strong><span>Drag to twist & fold</span></div>
      <div id="lens" role="group" tabindex="0" aria-label="Twist and fold pad"
        aria-description="Drag the point or use arrow keys. Shift moves ten percent." @keydown=${this.nudge}>
        <canvas aria-hidden="true" width="480" height="250"></canvas>
        <div class="bounds"><div style=${'left:' + (50 + twist / 2) + '%;top:' + (100 - fold) + '%'}><i></i></div></div>
      </div>
      <div class="axes">
        ${(['twist', 'fold'] as const).map(k => html`<span data-key=${k}>${dials.controls[k][0]}${this.exact(k)}</span>`)}
      </div>
    </div>`
  }
  private switchPage(i: number) {
    this.finish()
    this.page = i
    this.refresh()
  }
  locate(key: Key) {
    const i = pages.findIndex(page => page.fields.some(k => k === key))
    if (i >= 0 && i !== this.page) this.switchPage(i)
  }
  private shape() {
    const p = this.picture.value
    return html`
      <div class="forms" data-key="form">
        ${forms.map(
          (
            name,
            i,
          ) => html`<button aria-pressed=${p.form === i} @click=${() => this.choose({ form: i })}>
          <img alt="" src=${this.samples[i]}>${name}</button>`,
        )}
      </div>
      <div class="swatches" data-key="palette" aria-label="Palette">
        ${palettes.map(
          (
            { name, colors },
            i,
          ) => html`<button title=${name} aria-label=${name} aria-pressed=${i === p.palette}
          @click=${() => this.choose({ palette: i })}><i style=${'background:linear-gradient(110deg,' + colors.join(',') + ')'}></i>
        </button>`,
        )}
      </div>
      ${this.pad()}
      ${this.row('trail')}${this.row('drift')}
      <button class="script" @click=${this.openScript}>WaterfallScript</button>
`
  }
  private orbits() {
    const p = this.picture.value
    const families = ['JUL1A', 'Folded planes', 'Julia sets', 'Powers & roots', 'Deep space', 'Picture traps']
    const group = Math.floor(p.fractal / 6)
    const turn = (by: number) => {
      const first = ((group + families.length + by) % families.length) * 6
      this.choose({ fractal: first || 1 })
    }
    return html`<div class="orbit-bank">
        <button aria-label="Previous fractal family" @click=${() => turn(-1)}>‹</button>
        <strong>${families[group]} <small>${group + 1} / ${families.length}</small></strong>
        <button aria-label="Next fractal family" @click=${() => turn(1)}>›</button>
      </div>
      <div class="forms lenses" data-key="fractal">
      ${fractals.slice(group * 6, group * 6 + 6).map(({ name }, index) => {
        const i = group * 6 + index
        this.lenses[i] ??= thumbnail({ ...dials.defaults, fractal: i, mix: 96 })
        return html`<button aria-pressed=${p.fractal === i} @click=${() => this.choose({ fractal: i })}>
        <img alt="" src=${this.lenses[i]}>${name}</button>`
      })}
      </div>
      ${this.row('fractal')}${this.row('mix')}${this.row('depth')}${this.row('zoom')}${this.row('detail')}${this.row('lens')}
      <p class="help">${!p.fractal ? 'Choose an orbit to bend the sculpture through a fractal.' : !p.mix ? 'Raise Fractal mix to see the selected orbit.' : fractals[p.fractal]!.value?.pictureTrap ? 'The closest pass through the trap picks a pixel from your sculpture or video. Raise Refraction to fill the orbit with it.' : (2 ** p.depth).toLocaleString() + '× from Depth. Each step doubles the view toward a boundary. Fine-tune with Zoom.'}</p>`
  }
  private video() {
    return html`<div class="video">
      ${this.input.panel(n => this.blend(n))}
      ${this.row('bash')}${this.row('damage')}
      ${this.row('rack')}${this.row('wet')}
      ${this.row('toaster')}${this.row('send')}
      ${this.output.panel()}
      <p class="help">Digital damage feeds the analog rack, then the video mixer. Choose Off or set a mix to zero to bypass a stage.</p>
    </div>`
  }
  private sculpt() {
    const p = this.picture.value
    const active = [
      false,
      p.fractal && p.mix,
      this.input.feed ||
        this.output.active ||
        (p.bash && p.damage) ||
        (p.rack && p.wet) ||
        (p.toaster && p.send),
    ]
    return html`
    ${this.looks()}
    <div class="music">
      ${this.row('model')}
      <p class="help">${p.strength ? this.picture.response.tip : 'Music disconnected. Raise Strength to resume.'}</p>
      ${this.row('strength')}
      <div class="meters" aria-label="Sens0R levels and triggers"><b>Sens0R</b>
        ${bands.map((key, i) => html`<span>${['Bass', 'Mid', 'High'][i]}<span class="bar"><i data-meter=${key}></i></span><i class="edge" data-meter=${triggers[i]}></i></span>`)}
      </div>
    </div>
    <div class="tabs" role="group" aria-label="Picture controls">
      ${pages.map(({ name }, i) => html`<button aria-pressed=${this.page === i} ?data-live=${!!active[i]} @click=${() => this.switchPage(i)}>${name}</button>`)}
    </div>
    ${this.page === 0 ? this.shape() : this.page === 1 ? this.orbits() : this.video()}`
  }
  view(explorer = false) {
    return html`<div class=${explorer ? 'panel tree' : 'panel sculpt'} @pointerdown=${this.begin}
      @pointermove=${this.move} @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}>
      ${
        explorer
          ? html`<details open><summary>World</summary>
        <details open><summary>Phosphor</summary>${keys.map(key => this.row(key, true))}</details>
      </details>`
          : this.sculpt()
      }
      ${this.picture.warning ? html`<div role="status">${this.picture.warning}</div>` : nothing}
    </div>`
  }
}
