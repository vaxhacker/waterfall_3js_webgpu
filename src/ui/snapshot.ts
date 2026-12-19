import { tagPNG } from '../sim/png'

/** The next presented frame is requested in SDR even when the display is HDR.
 * Register the clipboard write synchronously to preserve the user activation. */
export class FrameCapture {
  private resolveFrame!: (image: Blob) => void
  private rejectFrame!: (reason: Error) => void
  private fileName = 'Cascɐdè.png'
  private readonly data = new Promise<Blob>((resolve, reject) => {
    this.resolveFrame = resolve
    this.rejectFrame = reject
  })
  private copy?: Promise<boolean>
  constructor(clipboard = false) {
    if (clipboard) {
      try {
        const item = new ClipboardItem({ 'image/png': this.data })
        this.copy = navigator.clipboard.write([item]).then(
          () => true,
          () => false,
        )
      } catch {
        this.copy = Promise.resolve(false)
      }
    }
  }
  cancel(message = 'The frame could not be captured.') {
    this.rejectFrame(new Error(message))
  }
  encode(canvas: HTMLCanvasElement, scene: string) {
    this.fileName = `Cascɐdè-${canvas.width}x${canvas.height}-${Date.now()}.png`
    try {
      canvas.toBlob((blob) => {
        if (!blob) return this.cancel('The browser could not encode this resolution.')
        void tagPNG(blob, scene).then(this.resolveFrame, this.rejectFrame)
      }, 'image/png')
    } catch {
      this.cancel()
    }
  }
  async finish() {
    try {
      const blob = await this.data
      if (this.copy && (await this.copy)) return 'PNG copied to the clipboard.'
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = this.fileName
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
      return this.copy ? 'Clipboard unavailable. Saved a PNG file instead.' : 'PNG saved.'
    } catch (error) {
      return error instanceof Error ? error.message : 'Could not save this frame.'
    }
  }
}
