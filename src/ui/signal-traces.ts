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

  constructor(private canvas: HTMLCanvasElement) {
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
      fill.addColorStop(0,'#92edffae')
      fill.addColorStop(1,'#37b1bf13')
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
    this.bins=bins
    this.left=left
    this.right=right
    const {ctx, canvas:{width:w,height:h}}=this
    ctx.clearRect(0,0,w,h)
    if(!this.fill) return
    const x=0.04*w, y=0.97*h, width=0.92*w
    if(bins){
      const dx=width/bins.length, height=h*0.94
      ctx.beginPath()
      ctx.moveTo(x,y)
      for(let i=0;i<bins.length;i++)ctx.lineTo(x+(i+0.5)*dx,y-height*bins[i]!)
      ctx.lineTo(x+width,y)
      ctx.lineWidth=this.scale*1.1
      ctx.strokeStyle='#b0f4ff85'
      ctx.stroke()
      ctx.closePath()
      ctx.fillStyle=this.fill
      ctx.fill()
    }
    if(left)this.wave(left,x,width,h,'#a3befe99')
    if(right)this.wave(right,x,width,h,'#fcbf9273')
  }
  private wave(values:Float32Array, x:number, width:number, height:number, color:string) {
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
