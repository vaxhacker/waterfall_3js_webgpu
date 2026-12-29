import type { LoudFrame, MeterFrame, MeterSession } from '@waterfallsim/studio/audio/meter-session'
import { channelList, levelOffset, levelUnit, luUnit, names, type MeterSettings } from '@waterfallsim/studio/ui/meter-settings'

type Ctx = CanvasRenderingContext2D
export type Reading = {
  levels: MeterFrame[], loud: LoudFrame[], scope: Float32Array, bins: Float64Array,
}
export function snapshot(s: MeterSession, freeze = false): Reading {
  return { levels:freeze ? s.history.slice() : s.history, loud:freeze ? s.loud.slice() : s.loud,
    scope:s.scope, bins:s.distribution() }
}
export const fmt = (n: number | undefined, places = 1) =>
  n === -Infinity ? '−∞' : n === undefined || !Number.isFinite(n) ? '—' : n.toFixed(places).replace('-', '−')
export function duration(seconds: number) {
  const n = Math.floor(seconds)
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60].map(x => String(x).padStart(2,'0')).join(':')
}
export const clamp = (n: number) => Math.min(1, Math.max(0, n))
function text(ctx: Ctx, color: string, value: string, x: number, y: number,
  align: CanvasTextAlign = 'center', size = 10) {
  ctx.font = `500 ${size}px ui-monospace, monospace`
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(value, x, y)
}
function line(ctx: Ctx, color: string, x: number, y: number, end: number, bottom: number, width = 1) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(end, bottom)
  ctx.stroke()
}
export function surface(canvas: HTMLCanvasElement, c: MeterSettings) {
  const box = canvas.getBoundingClientRect()
  const ctx = canvas.getContext('2d')
  if (!ctx || box.width < 40 || box.height < 30) return
  const scale = Math.min(2, canvas.ownerDocument.defaultView?.devicePixelRatio || 1)
  const width = Math.round(box.width * scale), height = Math.round(box.height * scale)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.fillStyle = c.glass
  ctx.fillRect(0,0,box.width,box.height)
  return { ctx, w:box.width, h:box.height, c }
}
type Surface = NonNullable<ReturnType<typeof surface>>

function dynamics(c: MeterSettings, n: number) {
  const [low, high] = c.dynamics === 'Range' ? [c.rangeLow,c.rangeHigh] : [c.crestLow,c.crestHigh]
  return n < low ? c.hot : n < high ? c.warm : c.left
}
function phase({ctx,w,c}: Surface, frame: MeterFrame | undefined) {
  const rail = (label: string, n: number | undefined, y: number, left: string, right: string) => {
    const x = w < 250 ? 62 : 83, width = w - x - 58
    text(ctx,c.ink,label,8,y,'left')
    text(ctx,c.ink,left,x-5,y,'right')
    text(ctx,c.ink,right,x+width+5,y,'left')
    line(ctx,c.grid,x,y,x+width,y,3)
    for (let j = 0; j <= 8; j++) {
      const t = x + width * j / 8
      line(ctx,j === 4 ? c.ink : c.grid,t,y-4,t,y+4)
    }
    const ink = label.startsWith('φ') && (n ?? 0) < 0 ? c.hot : c.left
    if (n !== undefined && Number.isFinite(n)) {
      const pos = x + width * (n+1)/2
      line(ctx,ink,x+width/2,y,pos,y,3)
      line(ctx,ink,pos,y-5,pos,y+5,3)
    }
    text(ctx,ink,fmt(n,2),w-6,y,'right')
  }
  rail(w < 250 ? 'φ' : 'φ Corr',frame?.correlation,12,'−','+')
  rail(w < 250 ? 'Bal' : 'Balance',frame?.balance,30,'L','R')
}
function steps(span: number, height: number) {
  return [1,2,3,6,9,12,18,24].find(s => s * height / span >= 16) ?? 36
}
export function bars(s: Surface, data: Reading, minimal: boolean) {
  const {ctx,w,h,c} = s
  const frame = data.levels.at(-1), loud = data.loud.at(-1), lu = c.dynamics === 'Loudness'
  const offset = levelOffset(c,lu)
  const top = lu ? c.luTop : c.top, span = lu ? c.luSpan : c.span
  const start = minimal ? 27 : 69, end = h - 24, height = end - start
  const y = (v: number) => start + height * clamp((top - v) / span)
  if (!minimal) phase(s,frame)
  const center = w / 2
  const step = steps(span,height)
  const gutter = 33, width = Math.min(62,(w - gutter * 2) / 5)
  const threshold = lu ? c.target : c.overload
  const scale = (v: number) => fmt(v - offset,0)
  for (let v = Math.floor((top - offset) / step) * step + offset; v >= top - span; v -= step) {
    const at = y(v)
    line(ctx,c.grid,gutter,at,w-gutter,at)
    text(ctx,c.ink,scale(v),gutter-5,at,'right')
    text(ctx,c.ink,scale(v),w-gutter+5,at,'left')
  }
  function column(x: number, size: number, v: number, color: string, limit: number) {
    const pos = y(v)
    ctx.fillStyle = c.grid + '59'
    ctx.fillRect(x,start,size,height)
    if (!Number.isFinite(pos)) return
    ctx.fillStyle = color
    ctx.fillRect(x,pos,size,end-pos)
    ctx.fillStyle = c.warm
    if (v > limit - 3) ctx.fillRect(x,pos,size,y(limit-3)-pos)
    ctx.fillStyle = c.hot
    if (v > limit) ctx.fillRect(x,pos,size,y(limit)-pos)
    ctx.fillStyle = c.glass + 'ad'
    for (let t = end; t > start; t -= 4) ctx.fillRect(x,t,size,1)
  }
  if (lu) {
    const lanes = [
      ['M',loud?.momentary,c.left], ['S',loud?.short,c.right],
      ['I',loud?.integrated,c.averageInk], ['TP',loud?.tp,c.warm],
    ] as const
    lanes.forEach(([label,v,color],i) => {
      const x = center + (i - 1.5) * width
      column(x-width*.37,width*.74,v ?? -Infinity,color,i === 3 ? c.limit : c.target)
      text(ctx,color,label,x,end+13)
      text(ctx,color,fmt(v === undefined ? v : v - (i === 3 ? 0 : offset)),x,start-14,'center',w < 240 ? 9 : 11)
    })
  } else {
    const kind = c.dynamics === 'Crest' ? 'crest' : 'span'
    const list = names(c)
    for (const [i, name] of list.entries()) {
      const ear = frame?.ears[i], sign = i ? 1 : -1
      const x = center + (list.length === 1 ? 0 : sign * width * 1.2)
      const ink = i ? c.right : c.left
      const left = x - width*.47
      column(left,width*.94,ear?.mean ?? -Infinity,ink,threshold)
      const peakX = x + sign * width*.68
      column(peakX-width*.105,width*.21,ear?.bar ?? -Infinity,c.ink,threshold)
      if (ear && Number.isFinite(ear.held)) line(ctx,ear.held >= threshold ? c.hot : c.ink,
        peakX-width*.16,y(ear.held),peakX+width*.16,y(ear.held),2)
      const amount = c.link && frame ? Math.max(...frame.ears.map(e => e[kind]).filter(Number.isFinite)) : ear?.[kind]
      const from = c.fixed ? top : (ear?.mean ?? -Infinity) + (amount ?? 0)
      const to = from - (amount ?? 0)
      const edge = x - sign * width * .7
      if (amount !== undefined && Number.isFinite(amount) && Number.isFinite(from)) {
        const color = dynamics(c, amount)
        line(ctx,color,edge,y(from),edge,y(to),Math.max(3,width*.16))
        text(ctx,color,fmt(amount),edge,start-14,'center',w < 240 ? 8 : 10)
      }
      text(ctx,ink,fmt(ear && ear.held-offset),peakX,start-14,'center',w < 240 ? 9 : 12)
      text(ctx,ink,name+' '+fmt(ear && ear.mean-offset),x,end+13,'center',11)
    }
  }
  if (threshold <= top && threshold >= top-span) line(ctx,c.warm,gutter,y(threshold),w-gutter,y(threshold))
  if (!minimal && w > 280) text(ctx,c.ink,lu ? luUnit(c) : levelUnit(c),center,h-11)
}

type Marker = 'target' | 'limit' | 'overload'
export function chartGeometry(w: number, h: number, c: MeterSettings, lu: boolean) {
  const left = w > 330 ? 82 : 49, right = w - 48
  const start = lu ? 26 : c.wave ? 64 : 14, end = h-24
  const span = lu ? c.luSpan : c.span, top = lu ? c.luTop : c.top
  const y = (n: number) => start + (end-start)*clamp((top-n)/span)
  const keys: Marker[] = lu ? ['target','limit'] : ['overload']
  const markers = keys.map(key => ({ key, value:c[key], y:y(c[key]) }))
  if (markers.length === 2 && Math.abs(markers[0]!.y - markers[1]!.y) < 18) {
    const middle = Math.max(start+10,Math.min(end-10,(markers[0]!.y + markers[1]!.y)/2))
    markers[0]!.y = middle + 9
    markers[1]!.y = middle - 9
  }
  return { left, right, start, end, span, top, y, markers, unit:levelOffset(c,lu) }
}

export function timeline(s: Surface, data: Reading, lu: boolean, probe?: number) {
  const { ctx, w, h, c } = s
  const { left,right,start,end,span,top,y,markers,unit } = chartGeometry(w,h,c,lu)
  const count = c.seconds * 20, dx = (right-left)/count, dy = (end-start)/span
  const levels = data.levels.slice(-count), loud = data.loud.slice(-count)
  const n = lu ? loud.length : levels.length
  const x = (i: number) => right - (n-i-.5)*dx
  const bins = new Float64Array(181)
  const series = channelList(c)
  if (lu) bins.set(data.bins, 50)
  else for (const frame of levels) for (const i of series) {
    const j = Math.round(frame.ears[i].mean) + 120
    if (j >= 0 && j < bins.length) bins[j] = bins[j]! + 1
  }
  const largest = Math.max(1,...bins)
  for (const [j, v] of bins.entries()) {
    const value = j-120
    if (!v || value > top || value < top-span) continue
    ctx.fillStyle = c.right+'ac'
    ctx.fillRect(3,y(value)-dy*.45,(left-36)*v/largest,Math.max(1,dy*.9))
  }
  const step = steps(span,end-start)
  for (let v = Math.floor((top-unit)/step)*step+unit; v >= top-span; v-=step) {
    line(ctx,c.grid,left,y(v),right,y(v))
    text(ctx,c.ink,fmt(v-unit,0),left-6,y(v),'right')
  }
  const timeTicks = w < 380 ? 2 : 5
  for (let i = 0; i <= timeTicks; i++) {
    const at = left+(right-left)*i/timeTicks
    line(ctx,c.grid,at,start,at,end)
    text(ctx,c.ink,i === timeTicks ? 'now' : fmt(c.seconds*(i/timeTicks-1), c.seconds < 5 ? 1 : 0)+'s',at,h-10)
  }
  if (lu) {
    for (let i = 0; i < n; i++) {
      const row = loud[i]!
      ctx.fillStyle = row.tp > c.limit ? c.hot : c.grid
      ctx.fillRect(x(i)-dx/2,3,Math.max(1,dx),5)
      if (row.speech) {
        ctx.fillStyle = c.ink
        ctx.fillRect(x(i)-dx/2,11,Math.max(1,dx),5)
      }
    }
  } else if (c.wave) {
    for (const k of series) {
      const mid = series.length === 2 ? 16+k*24 : 28
      line(ctx,c.grid,left,mid,right,mid)
      for (let i = 0; i < n; i++) {
        const ear = levels[i]!.ears[k], scale = series.length === 2 ? 11 : 22
        const wave = (v: number) => mid - Math.max(-1,Math.min(1,v))*scale
        line(ctx,k ? c.right : c.left,x(i),wave(ear.min),x(i),wave(ear.max),Math.max(1,dx))
      }
    }
  }
  function curve(ink: string, value: (index: number) => number, width = 1.4) {
    ctx.beginPath()
    ctx.strokeStyle = ink
    ctx.lineWidth = width
    let active = false
    for (let i = 0; i < n; i++) {
      const v = value(i)
      if (!Number.isFinite(v)) { active = false; continue }
      if (active) ctx.lineTo(x(i),y(v))
      else ctx.moveTo(x(i),y(v))
      active = true
    }
    ctx.stroke()
  }
  if (lu) {
    if (c.m) curve(c.left,i => loud[i]!.momentary)
    if (c.s) curve(c.right,i => loud[i]!.short,2)
    if (c.i) curve(c.averageInk,i => loud[i]!.integrated,2)
    if (c.tp) curve(c.warm,i => loud[i]!.tp,1)
    if (c.d) curve(c.ink,i => loud[i]!.short + loud[i]!.psr)
  } else {
    const kind = c.dynamics === 'Range' ? 'span' : 'crest'
    for (const k of series) {
      if (c.dynamic && (!c.combined || k === series[0])) {
        for (let i = 0; i < n; i++) {
          const row = levels[i]!, ear = row.ears[k]
          const amount = c.combined ? Math.max(...series.map(j => row.ears[j][kind]).filter(Number.isFinite)) : ear[kind]
          const base = c.combined ? Math.max(...series.map(j => row.ears[j].mean)) : ear.mean
          if (Number.isFinite(amount)) line(ctx,dynamics(c,amount)+'50',x(i),y(base),x(i),y(base+amount),Math.max(1,dx))
        }
      }
      const color = k ? c.right : c.left
      if (c.peaks) curve(color+'a6',i => levels[i]!.ears[k].peak,1)
      curve(color,i => levels[i]!.ears[k].mean,2)
    }
  }
  for (const m of markers) {
    const color = m.key === 'limit' ? c.hot : c.warm
    ctx.setLineDash([4,4])
    line(ctx,color,left,y(m.value),right,y(m.value))
    ctx.setLineDash([])
    ctx.fillStyle = color
    ctx.fillRect(right+1,m.y-8,45,16)
    text(ctx,c.glass,fmt(m.value),right+23,m.y)
  }
  if (probe === undefined || !n) return ''
  const index = Math.min(n-1,Math.max(0,n-Math.ceil((1-probe)*count)))
  line(ctx,c.ink,x(index),2,x(index),end)
  if (lu) {
    const row = loud[index]!
    return duration(row.time)+' · M '+fmt(row.momentary-unit)+' · S '+fmt(row.short-unit)+' · I '+fmt(row.integrated-unit)+' '+luUnit(c)+' · TP '+fmt(row.tp)+' dBTP'
  }
  const row = levels[index]!
  return duration(row.time)+' · '+series.map(i => names(c)[i]+' '+fmt(row.ears[i].mean-unit)+' / '+fmt(row.ears[i].peak-unit)).join(' · ')+' '+levelUnit(c)
}

// Paint the graticule separately from the phosphor. Persistence has a bounded
// cost even with infinity enabled. Repainting a frozen frame never ages it.
export class StereoTrace {
  private key = ''
  private readonly normal = document.createElement('canvas')
  private readonly retained = document.createElement('canvas')
  private last: Float32Array | undefined
  private time = 0
  reset() { this.key = '' }
  draw(surface: Surface, data: Reading) {
    const { ctx,w,h,c } = surface
    phase(surface,data.levels.at(-1))
    const radius = Math.max(1,Math.min(w-34,h-74)/2)
    const x = w/2, y = (h+38)/2, xy = c.plot === 'Lissajous'
    ctx.save()
    ctx.translate(x,y)
    for (let j = 1; j <= 4; j++) {
      ctx.beginPath()
      ctx.strokeStyle = c.grid + (j === 4 ? 'ff' : '90')
      ctx.lineWidth = 1
      ctx.arc(0,0,radius*j/4,0,Math.PI*2)
      ctx.stroke()
    }
    for (let i = 0; i < 72; i++) {
      const r = radius - (i % 3 === 0 ? 5 : 2)
      const a = i * Math.PI / 36, dx = Math.sin(a), dy = Math.cos(a)
      line(ctx,c.grid,r*dx,r*dy,radius*dx,radius*dy)
      if (!(i%9)) line(ctx,c.grid,0,0,r*dx,r*dy)
    }
    text(ctx,c.ink,xy ? 'R+' : '+1',0,-radius-9)
    text(ctx,c.ink,xy ? 'L+' : '−1',radius+8,0)
    text(ctx,c.ink,xy ? 'R−' : 'M',0,radius+9)
    text(ctx,c.ink,xy ? 'L−' : 'S',-radius-8,0)
    if (!xy) {
      const d = (radius+10)*Math.SQRT1_2
      text(ctx,c.left,'L',-d,-d)
      text(ctx,c.right,'R',d,-d)
    }
    const key = [c.plot,c.stroke,c.density,c.scope,c.log,c.zoom,c.infinity].join('/')
    if (key !== this.key) {
      this.key = key
      this.last = undefined
      this.normal.width = this.normal.height = this.retained.width = this.retained.height = 640
    }
    if (data.scope !== this.last) {
      const at = data.levels.at(-1)?.time ?? 0
      const elapsed = Math.max(.05,at-this.time)
      this.time = at
      this.last = data.scope
      if (c.infinity) this.trace(this.retained,data.scope,c,c.tail ? elapsed/c.tail : 0)
      this.trace(this.normal,data.scope,c,elapsed/c.fade)
    }
    const paint = (canvas: HTMLCanvasElement, intensity: number) => {
      ctx.globalAlpha = intensity * c.brightness/100
      ctx.drawImage(canvas,-radius,-radius,radius*2,radius*2)
    }
    if (c.infinity) paint(this.retained,c.dim/100)
    ctx.shadowColor = c.scope+'88'
    ctx.shadowBlur = 3
    paint(this.normal,1)
    ctx.restore()
  }
  private trace(canvas: HTMLCanvasElement, points: Float32Array, c: MeterSettings, decay: number) {
    const ctx = canvas.getContext('2d')!
    if (decay) {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 1 - 10 ** -decay
      ctx.fillStyle = '#000'
      ctx.fillRect(0,0,640,640)
    }
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = .84
    ctx.fillStyle = ctx.strokeStyle = c.scope
    ctx.lineWidth = 1.8
    ctx.beginPath()
    const stride = c.density === '½×' ? 8 : c.density === '1×' ? 4 : 2
    let drawing = false
    for (let i = 0; i < points.length; i += stride) {
      let l = 0, r = 0
      for (let j = i; j < i+stride; j+=2) {
        const a = points[j]!, b = points[j+1]!
        if (a*a + b*b > l*l + r*r) { l = a; r = b }
      }
      const xy = c.plot === 'Lissajous'
      const a = xy ? l : (r-l)*.5, b = xy ? r : (l+r)*.5
      const length = Math.hypot(a,b)
      if (length < 1e-7) { drawing = false; continue }
      const scale = 318 * Math.min(1, c.log ? Math.log1p(99*length*c.zoom)/Math.log(100) : length*c.zoom) / length
      const x = 320+a*scale, y = 320-b*scale
      if (c.stroke === 'Dot') ctx.fillRect(x-2,y-2,4,4)
      else if (drawing) ctx.lineTo(x,y)
      else ctx.moveTo(x,y)
      drawing = true
    }
    if (c.stroke === 'Line') ctx.stroke()
  }
}
