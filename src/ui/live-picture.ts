import { LitElement } from 'lit'
import { Brushwork } from '@waterfallsim/studio/ui/brushwork'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'

export interface Sheet {
  /** CSS pixels. */
  width: number
  height: number
  /** Canvas pixels in one CSS pixel. */
  density: number
}

/**
 * A drawing that keeps up with its settings, its size and the screen it is on.
 * It rests while nobody can see it and shares every frame with the page. The
 * old picture stays up until the new one is whole.
 */
export abstract class LivePicture extends LitElement {
  protected showing = false
  private release: (() => void) | undefined
  private readonly brush = new Brushwork(() => {
    const sheet = this.measure()
    return sheet && this.paint(sheet)
  }, () => this.blank)
  private readonly resize = new ResizeObserver(() => this.repaint())

  /** Yield wherever the drawing may pause until the next frame. */
  protected abstract paint(sheet: Sheet): Iterator<unknown>
  /** Whether the sheet is still empty. A first picture gets more of a slow frame. */
  protected get blank() { return false }
  /** Runs whenever the drawing appears, disappears or gets new settings. */
  protected refresh?(): void

  /** An update is complete when the drawing on screen matches the settings. */
  protected override async getUpdateComplete() {
    const complete = await super.getUpdateComplete()
    await this.brush.settled
    return complete
  }
  private measure(): Sheet | undefined {
    const { clientWidth: width, clientHeight: height } = this
    if (!width || !height || !this.showing) return
    return { width, height, density: Math.min(2, Math.max(1.5, devicePixelRatio), 1440 / width) }
  }
  protected repaint() {
    if (this.showing && this.hasUpdated) this.brush.request()
    this.refresh?.()
  }

  override connectedCallback() {
    super.connectedCallback()
    // This box also changes when the window moves to a sharper screen.
    try { this.resize.observe(this, { box: 'device-pixel-content-box' }) } catch { this.resize.observe(this) }
    this.release = watchMeter(this, seen => {
      this.seen = seen
      this.wake()
    })
    document.addEventListener('visibilitychange', this.wake)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    this.release?.()
    document.removeEventListener('visibilitychange', this.wake)
    this.seen = false
    this.wake()
    this.brush.stop()
    super.disconnectedCallback()
  }
  private seen = false
  private readonly wake = () => {
    this.showing = this.seen && !document.hidden
    this.repaint()
  }
  protected override updated() {
    this.repaint()
  }
}

/** Transfer the finished drawing when available. A plain 2D canvas can also display the same offscreen frame. */
export function showPicture(canvas: HTMLCanvasElement, picture: OffscreenCanvas | ImageBitmap) {
  canvas.width = picture.width
  canvas.height = picture.height
  const bitmap = canvas.getContext('bitmaprenderer')
  if (bitmap) bitmap.transferFromImageBitmap('transferToImageBitmap' in picture ? picture.transferToImageBitmap() : picture)
  else canvas.getContext('2d')?.drawImage(picture, 0, 0)
}
