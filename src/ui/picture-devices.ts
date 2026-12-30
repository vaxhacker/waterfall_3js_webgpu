import { waterfallMark } from '@waterfallsim/studio/ui/waterfall-mark'
import { spacing } from '@waterfallsim/studio/scene/video-tape'
import { html, svg } from 'lit'
import { dub, keysOf, writer } from '@waterfallsim/studio/scene/picture-devices'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { videoPreview } from '@waterfallsim/studio/ui/video-preview'
import styles from './styles/picture-devices.css'

const points = [1, 2, 3, 4, 5, 6] as const
type Point = typeof points[number]

abstract class PicturePanel extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, watchVideo: { attribute: false } }
  declare live?: Settings
  declare watchVideo?: VideoFeed

  constructor() {
    super()
    videoPreview(this)
  }

  protected face(id: 'videodub' | 'lightwriter', subtitle: string) {
    const name = id.toUpperCase()
    return html`<header>
      <div><strong>${name}</strong><small>${subtitle}</small></div>
      <preset-picker instant compact subject=${name} .bank=${appBanks[id]} .settings=${this.settings}></preset-picker>
    </header>`
  }
  protected switch(key: 'dubSync' | 'dubFreeze' | 'dubReverse' | 'penLight' | 'penSparks' | 'penRate', name: string, level = 1) {
    const on = key === 'penRate' ? this.settings[key] < 0 : this.settings[key] !== 0
    return html`<button type="button" aria-pressed=${on} @click=${() =>
      this.tune({ [key]: key === 'penRate' ? -(this.settings[key] || .18) : on ? 0 : level })
    }><i></i>${name}</button>`
  }
  protected monitor() {
    return html`<div class="scope"><canvas aria-label="Live output"></canvas></div>`
  }
  protected section(title: string, keys: Parameter[]) {
    return html`<section><h3>${title}</h3>${keys.map(key => this.liveLevel(key, { live: this.live, inPlace: true }))}</section>`
  }
}

class VideoDub extends PicturePanel {
  protected override render() {
    const s = this.live ?? this.settings
    const gap = spacing(s)
    const keys = keysOf(dub)
    return html`<article aria-label="VIDEODUB">
      ${this.face('videodub', '03  /  DIGITAL VIDEO DELAY')}
      <div class="displays">
        ${this.monitor()}
        <div class="heads">
          <output>${s.dubMix ? s.dubFreeze >= 0.5 ? 'HOLD' : 'REC' : 'DRY'} · ${s.dubReverse >= 0.5 ? 'REV' : 'FWD'} · ${s.dubSync >= 0.5 ? Math.round(s.audioTempo) + ' BPM · Tap spacing' : 'Free spacing · ms'}</output>
          ${[s.dubA,s.dubB,s.dubC].map((gain,i) => html`<div class="tap">
            <span>0${i+1}</span><i style=${'--level:' + gain + '%'}></i>
            <span>${Math.min(4, gap*(i+1)).toFixed(2)} s</span></div>`)}
          <small>4 s memory · Set all taps to zero for RGB only.</small>
        </div>
      </div>
      <div class="banks">
        ${this.section('01 / Transport', keys.slice(0,4))}
        ${this.section('02 / Taps', keys.slice(4,7))}
        ${this.section('03 / RGB offset', keys.slice(7,10))}
        ${this.section('04 / Return', keys.slice(10))}
      </div>
      <footer>${waterfallMark}<div class="keys">${this.switch('dubSync','Sync')}${this.switch('dubReverse','Rev')}${this.switch('dubFreeze','Hold')}</div></footer>
    </article>`
  }
}

class LightWriter extends PicturePanel {
  private drag: { id: number, point: Point } | undefined
  private start(event: PointerEvent, point: Point) {
    if (this.drag || event.button !== 0) return
    this.drag = { id: event.pointerId, point }
    this.gestures.capture(event, () => { this.drag = undefined })
  }
  private move(event: PointerEvent) {
    if (event.pointerId !== this.drag?.id) return
    const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
    const n = this.drag.point
    this.tune({ [`penX${n}`]: Math.round(x * 480 - 240) / 20, [`penY${n}`]: Math.round((1-y)*240) / 20 })
  }
  private end(event: PointerEvent) {
    if (this.drag?.id === event.pointerId) this.drag = undefined
  }
  private pad() {
    const s = this.settings
    const p = points.map(n => [120 + 10 * s[`penX${n}`], 120 - 10 * s[`penY${n}`]] as const)
    const curve = p.map(([x,y],i) => {
      const a = p[(i+5)%6]!, b = p[(i+1)%6]!, c = p[(i+2)%6]!
      return `C${x+(b[0]-a[0])/6} ${y+(b[1]-a[1])/6} ${b[0]-(c[0]-x)/6} ${b[1]-(c[1]-y)/6} ${b[0]} ${b[1]}`
    }).join(' ')
    return html`<div class="plot"><svg viewBox="0 0 240 120" preserveAspectRatio="none" aria-label="Ribbon path, front elevation"
      @pointermove=${this.move} @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}>
      <path d=${'M'+p[0]!.join(' ')+curve} fill="none" stroke=${'hsl('+s.penHue+' 100% 72%)'} stroke-width="2"
        stroke-dasharray=${(this.live ?? s).penLight ? 'none' : '5 3'}/>
      ${points.map((n,i) => svg`<g transform=${'translate('+p[i]!.join(' ')+')'} @pointerdown=${(e:PointerEvent) => this.start(e,n)}>
        <circle r="8"/><text y="3" text-anchor="middle">${n}</text></g>`)}
    </svg></div>`
  }
  protected override render() {
    const keys = keysOf(writer)
    return html`<article class="writer" aria-label="LIGHTWRITER">
      ${this.face('lightwriter', '06  /  SPATIAL LIGHT PLOTTER')}
      <div class="displays">${this.monitor()}${this.pad()}</div>
      <div class="keys">
        ${this.switch('penLight','Pen',2)}
        <p>Drag the numbered points across the banks. Use Z for depth. Switch Pen on to draw.</p>
      </div>
      <div class="banks">
        ${this.section('01 / Stroke', keys.slice(0,4))}${this.section('02 / Motion', keys.slice(4,8))}
        ${points.map(n => this.section('Point 0' + n, [`penX${n}`,`penY${n}`,`penZ${n}`]))}
      </div>
      <footer>${waterfallMark}<div class="keys">${this.switch('penSparks','Sparks',32)}${this.switch('penRate','Rev')}</div></footer>
    </article>`
  }
}
customElements.define('video-dub', VideoDub)
customElements.define('light-writer', LightWriter)
