import { css, html } from 'lit'
import { OrthographicCamera, Vector3 } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { LivePicture, type Sheet, showPicture } from '@waterfallsim/studio/ui/live-picture'
import { readyRenderer } from '@waterfallsim/studio/ui/world-gl'
import type { ModelId } from '@waterfallsim/studio/ui/wrlds-settings'

/** Middle height, half width, half height and heading that frame each model. */
const frames: Record<ModelId, readonly [middle: number, wide: number, tall: number, heading: number]> = {
  temple: [1.9, 2.55, 3.55, .55], mill: [2.65, 3.1, 4.2, -.42], towers: [1.7, 1.25, 3, .6], ships: [.08, 1.08, .62, .6], study: [0, 1.85, 1.05, .6],
}
/** The settings that show in a picture this small. */
const shown = ['vrInlay', 'vrGrain', 'vrTrim', 'vrMachHue', 'vrMachLamp', 'vrFloors', 'vrOrb', 'vrSailDye', 'vrSailCloth', 'vrSailBelly', 'vrSailStart', 'vrMillRoof', 'vrMillBrick', 'vrMillAge'] as const

/** One model as a desktop icon: a hard shade per face, a dark outline and a
 * checked shadow. Drawn from the scene's own model and kept until its looks change. */
export class WorldIcon extends LivePicture {
  static override properties = {
    model: {},
    form: { type: Number },
    finish: { type: Number },
    settings: { attribute: false, hasChanged: (a?: Settings, b?: Settings) => a !== b && (!a || !b || shown.some(key => a[key] !== b[key])) },
  }
  static override styles = css`:host { display: block; position: relative; } canvas { position: absolute; inset: 0; width: 100%; height: 100%; }`
  declare model: ModelId
  declare form: number
  declare finish: number
  declare settings: Settings

  protected override *paint({ width, height, density }: Sheet) {
    const gl = yield* readyRenderer(), canvas = this.renderRoot.querySelector('canvas')
    if (!gl || !canvas) return
    const w = Math.round(width * density), h = Math.round(height * density)
    const [middle, wide, tall, heading] = this.model === 'study' && this.form
      ? [0, 1.05, 1.27, -.28] as const : frames[this.model]
    let halfTall = tall * 1.06, halfWide = halfTall * w / h
    if (halfWide < wide * 1.12) {
      halfWide = wide * 1.12
      halfTall = halfWide * h / w
    }
    const camera = new OrthographicCamera(-halfWide, halfWide, halfTall, -halfTall, .1, 80)
    camera.position.copy(new Vector3(0, this.model === 'ships' ? 5.4 : 4.6, 10).normalize().multiplyScalar(30)).add(new Vector3(0, middle, 0))
    camera.lookAt(0, middle, 0)
    camera.updateMatrixWorld()
    gl.icon(this.model, camera, heading, this.settings, { form: this.form, finish: this.finish }, w, h)
    const layer = () => {
      const sheet = new OffscreenCanvas(w, h), ink = sheet.getContext('2d')
      if (!ink) throw Error('No canvas')
      return { sheet, ink }
    }
    const shape = layer(), dark = layer(), cast = layer(), whole = layer()
    shape.ink.drawImage(gl.canvas, 0, 0)
    dark.ink.drawImage(shape.sheet, 0, 0)
    dark.ink.globalCompositeOperation = 'source-in'
    dark.ink.fillStyle = '#14131c'
    dark.ink.fillRect(0, 0, w, h)
    cast.ink.setTransform(1, 0, -.45, .34, 5 * density + h * .4, h * .625)
    cast.ink.drawImage(dark.sheet, 0, 0)
    cast.ink.resetTransform()
    cast.ink.globalCompositeOperation = 'destination-out'
    for (let y = 0; y < h; y += 2) for (let x = y / 2 % 2 * 2; x < w; x += 4) cast.ink.fillRect(x, y, 2, 2)
    whole.ink.globalAlpha = .75
    whole.ink.drawImage(cast.sheet, 0, 0)
    whole.ink.globalAlpha = 1
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) whole.ink.drawImage(dark.sheet, x * density, y * density)
    whole.ink.drawImage(shape.sheet, 0, 0)
    showPicture(canvas, whole.sheet)
  }
  protected override render() { return html`<canvas aria-hidden="true"></canvas>` }
}
customElements.define('world-icon', WorldIcon)
