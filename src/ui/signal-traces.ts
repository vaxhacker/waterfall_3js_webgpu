import type { EQScope } from '@waterfallsim/sdk/audio/eq/bands'
import { palettes, spectrumInk } from '@waterfallsim/studio/ui/spectrum-ink'

// The selected strip mirrors the editor's exact FFT frame. Use the scope as
// identity so two independent mixers or crossfading scenes cannot cross-talk.
// A thumbnail never opens a reader, requests a frame or runs another FFT.
const mirrors = new WeakMap<EQScope, Set<SignalTraces>>()

export function mirrorSpectrum(scope: EQScope, canvas: HTMLCanvasElement) {
  const trace = new SignalTraces(canvas, true)
  const views = mirrors.get(scope) ?? new Set<SignalTraces>()
  views.add(trace)
  mirrors.set(scope, views)
  return () => {
    views.delete(trace)
    trace.disconnect()
  }
}

export function shareSpectrum(scope: EQScope | undefined, bins?: Float32Array) {
  const views = scope && mirrors.get(scope)
  if (views) for (const view of views) view.paint(bins)
}

// Match SPECTRASCOPE's four-second window and 50 ms rows. The EQ reader
// supplies normalized 20 Hz–20 kHz bins, so no second FFT or tap is needed.
const rowMs = 50
const rows = 1 + 4000 / rowMs
const colors = spectrumInk(palettes['Jade falls'])

export class SignalWaterfall {
  readonly canvas = document.createElement('canvas')
  private readonly image: ImageData
  private previous = -rows

  constructor(width: number, private readonly ink = colors) {
    this.canvas.width = width
    this.canvas.height = rows
    this.image = new ImageData(width, rows)
  }

  push(bins: Float32Array) {
    // Shift the small source image by elapsed time, independent of pixel
    // density and timer jitter. Leave gaps after a hold or a stalled tab.
    const row = Math.floor(performance.now() / rowMs)
    // The live contour can refresh faster than history. Upload at most one
    // raster row per 50 ms interval, even on a high-refresh-rate display.
    if (row === this.previous) return
    const delta = Math.min(rows, row - this.previous)
    this.previous = row
    const pixels = this.image.data
    const stride = bins.length * 4
    if (delta > 0) {
      pixels.copyWithin(delta * stride, 0)
      if (delta > 5) pixels.fill(0, 0, delta * stride)
      else for (let i = 1; i < delta; i++) pixels.copyWithin(i * stride, 0, stride)
    }
    for (let i = 0; i < bins.length; i++) {
      const offset = Math.round(255 * (bins[i] ?? 0)) * 4
      for (let j = 0; j < 4; j++) pixels[4 * i + j] = this.ink[offset + j] ?? 0
    }
    this.canvas.getContext('2d')?.putImageData(this.image, 0, 0)
  }
}

/** Scope paint is independent of Lit's filter handles. Keep the editable
 * curve in SVG and draw just the live traces into a reusable pixel buffer.
 * Samples stay in the owner so that a frozen picture survives resizing. */
export class SignalTraces {
  private observer: ResizeObserver
  private ctx: CanvasRenderingContext2D
  private fill?: CanvasGradient
  private bins: Float32Array | undefined
  private left: Float32Array | undefined
  private right: Float32Array | undefined
  private scale = 1
  private waterfall: SignalWaterfall | undefined

  constructor(private canvas: HTMLCanvasElement, private compact = false) {
    this.ctx = canvas.getContext('2d')!
    this.observer = new ResizeObserver(([entry])=>{
      if (!entry) return
      const { width, height } = entry.contentRect
      if (!width || !height) return
      // The response curve, handles and labels remain vector-sharp. Only the
      // 512-bin live trace needs a pixel buffer, including in an expanded window.
      this.scale = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(720000 / (width * height)))
      const w=Math.max(1,Math.round(width*this.scale)), h=Math.max(1,Math.round(height*this.scale))
      if (this.canvas.width === w && this.canvas.height === h && this.fill) return
      this.canvas.width=w
      this.canvas.height=h
      const fill=this.ctx.createLinearGradient(0,0,0,h)
      fill.addColorStop(0, '#e1fdffbc')
      fill.addColorStop(.55, '#56dbfb59')
      fill.addColorStop(1, '#2a8eb41f')
      this.fill=fill
      this.redraw()
    })
    this.observer.observe(canvas)
  }
  disconnect(){
    this.observer.disconnect()
    this.paint()
  }
  paint(bins?: Float32Array, left?: Float32Array, right?: Float32Array, waterfall = false) {
    if (!bins && !left && !right && !this.bins && !this.left && !this.right) return
    this.bins=bins
    this.left=left
    this.right=right
    if (waterfall && bins) {
      if (this.waterfall?.canvas.width !== bins.length) this.waterfall = new SignalWaterfall(bins.length)
      this.waterfall.push(bins)
    } else this.waterfall = undefined
    this.redraw()
  }
  private redraw() {
    const {bins, left, right} = this
    const {ctx, canvas:{width:w,height:h}}=this
    ctx.clearRect(0,0,w,h)
    if(!this.fill) return
    const x = this.compact ? 0 : 0.04 * w, y = 0.97 * h, width = w - 2 * x
    if(bins){
      // Bins partition an interval. Their centres lie half a cell in from the
      // edges. Four bins in a 1000 px editor with 4% margins land at 155, 385, 615
      // and 845 px.
      const dx=width/bins.length, height=h*0.94
      if (this.waterfall) {
        ctx.save()
        ctx.globalAlpha = .85
        ctx.drawImage(this.waterfall.canvas, x, y - height, width, height)
        ctx.restore()
      }
      ctx.beginPath()
      // Only the measured contour gets an outline. Closing the fill first
      // would paint spurious vertical peaks at the ends of the spectrum.
      ctx.moveTo(x, y - height * (bins[0] ?? 0))
      for(let i=0;i<bins.length;i++)ctx.lineTo(x+(i+0.5)*dx,y-height*bins[i]!)
      ctx.lineTo(x + width, y - height * (bins.at(-1) ?? 0))
      ctx.lineWidth=this.scale*1.1
      ctx.lineJoin='round'
      ctx.strokeStyle = this.compact ? '#82d5f2bb' : '#9aeafaac'
      ctx.stroke()
      if (this.waterfall) return
      ctx.lineTo(x + width, y)
      ctx.lineTo(x, y)
      ctx.closePath()
      ctx.fillStyle=this.fill
      ctx.fill()
    }
    if(left)this.wave(left,x,width,h,bins ? '#aab8ff6b' : '#b2cbffb3')
    if(right)this.wave(right,x,width,h,bins ? '#ffada766' : '#ffc0999e')
  }
  private wave(values:Float32Array, x:number, width:number, height:number, color:string) {
    // Waveform samples include both endpoints, hence N−1 gaps for N samples. The
    // drawing doubles amplitudes before clamping. Samples of .5 and 1 both reach
    // 5% from the top, so a flat top here can be display gain alone.
    const ctx=this.ctx, dx=width/(values.length-1), base=height*.5, amplitude=height*.45
    ctx.beginPath()
    for(let i=0;i<values.length;i++){
      ctx.lineTo(x+i*dx,base-amplitude*Math.max(-1,Math.min(1,2*values[i]!)))
    }
    ctx.lineWidth=this.scale
    ctx.strokeStyle=color
    ctx.stroke()
  }
}
