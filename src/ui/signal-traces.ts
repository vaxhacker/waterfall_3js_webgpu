import type { EQScope } from '@waterfallsim/sdk/audio/eq'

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

  constructor(private canvas: HTMLCanvasElement, private compact = false) {
    this.ctx = canvas.getContext('2d')!
    this.observer = new ResizeObserver(([entry])=>{
      if (!entry) return
      const { width, height } = entry.contentRect
      if (!width || !height) return
      this.scale = Math.min(3, window.devicePixelRatio || 1)
      const w=Math.max(1,Math.round(width*this.scale)), h=Math.max(1,Math.round(height*this.scale))
      if (this.canvas.width === w && this.canvas.height === h && this.fill) return
      this.canvas.width=w
      this.canvas.height=h
      const fill=this.ctx.createLinearGradient(0,0,0,h)
      fill.addColorStop(0, '#e1fdffbc')
      fill.addColorStop(.55, '#56dbfb59')
      fill.addColorStop(1, '#2a8eb41f')
      this.fill=fill
      this.paint(this.bins,this.left,this.right)
    })
    this.observer.observe(canvas)
  }
  disconnect(){
    this.observer.disconnect()
    this.paint()
  }
  paint(bins?: Float32Array, left?: Float32Array, right?: Float32Array) {
    if (!bins && !left && !right && !this.bins && !this.left && !this.right) return
    this.bins=bins
    this.left=left
    this.right=right
    const {ctx, canvas:{width:w,height:h}}=this
    ctx.clearRect(0,0,w,h)
    if(!this.fill) return
    const x = this.compact ? 0 : 0.04 * w, y = 0.97 * h, width = w - 2 * x
    if(bins){
      // Bins partition an interval. Their centres lie half a cell in from the
      // edges. Four bins in a 1000 px editor with 4% margins land at 155, 385, 615
      // and 845 px.
      const dx=width/bins.length, height=h*0.94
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
