import { studioBlock } from '@waterfallsim/studio/audio/field/block'
import { splitHigh, studioVoice, tuneBell } from '@waterfallsim/studio/audio/field/voicing'
import { channelWeights } from '@waterfallsim/studio/audio/field/pickup'

/** One sample clock for both stereo and labelled quad. No tempo or transport. */
export const fieldRoomProcessor = 'wf-field-room-1'
// Input 0 carries stereo and input 1 carries discrete quad. Each mic mixes its two
// rows from channelWeights, filters each ear in colour(), then splits into a
// direct signal and a send to one shared WaterRoom.
//
// The headphone pair delays a filtered L−R by round(.00018 × rate) frames, 8 at
// 44.1 kHz and 9 at 48 kHz. Transferring it as (L−x, R+x) keeps the sum feeding
// mono reflections unchanged, even when the channels sound quite different.
//
// Mic coefficients 0–11 are the pickup matrices. Index 12 is send gain, 13–14 are body
// and air gain changes relative to unity, 15–16 are filter coefficients and 17 is
// direct gain. Slots 18–27 are documented in voicing.ts. The first eight
// history samples belong to colour() alone. The Studio voice keeps its own
// state so returning to the original desk can clear it without a filter pop.
//
// WaterRoom keeps target t and smoothed p in the same layout. Slots 0–3 hold
// feedback gains, 4–5 set damping and diffusion, 6 is predelay in samples, 7–8 mix
// dry and wet. Each remaining triple stores a delay in samples and two ear gains.
// A unity tap panned hard left has gain .45 there. At delay 100.25 the two samples
// are .45 × .75 = .3375 and .45 × .25 = .1125.
//
// For a line of L samples, the feedback gain g satisfies g^(T × rate/L) = .001 for
// T = decay clamped to .12–6.2 s. That's a 60 dB drop from circulation alone.
// Filtering and mixing also affect the tail.
//
// For mean m across four lines, the diffuse return is m + (1−2d)(v−m) before the
// line gains. Both endpoints preserve energy. Halfway, only the mean remains. A
// return of (1,−1,0,0) vanishes at d=.5 and comes back inverted at d=1.
export const fieldRoomSource = () => String.raw`
const channelWeights = ${channelWeights.toString()}
const tuneBell = ${tuneBell.toString()}
const studioVoice = ${studioVoice.toString()}
const splitHigh = ${splitHigh.toString()}
const studioBlock = ${studioBlock.toString()}
const limit = (x, a, b) => Math.max(a, Math.min(b, x))
const unit = x => limit(x, 0, 1)
const amp = db => 10 ** (db * .05)
const ease = hz => 1 - Math.exp(-2 * Math.PI * Math.min(hz, sampleRate * .43) / sampleRate)
const soft = x => Math.abs(x) <= .88 ? x : Math.sign(x) * (.88 + .12 * Math.tanh((Math.abs(x) - .88) / .12))
const smooth = (s, x, n) => {
  for (let i = 0; i < s.length; i++) s[i] += (x[i] - s[i]) * n
}
// A short acoustic path around the head. The shadowed ear receives a
// delayed, darker copy. Transfer only the difference so a centre image
// stays put and the dry mono sum and mono early reflections are unchanged.
const earLag = Math.max(1, Math.round(sampleRate*.00018)), shadow = ease(850)
const studioSlew = 1-Math.exp(-1/(sampleRate*.012))
// A slot uses 28 coefficients, 8 colour states and 14 Studio states.
// Two extra values in the shared layout carry the active flag and peak.
function slot(block) {
  const shared = block?.state
  return {
    current: shared ? shared.subarray(0,28) : new Float64Array(28),
    target: block?.target ?? new Float64Array(28),
    edits: block?.edits ?? new Uint8Array(29),
    side: new Float32Array(earLag), pos: 0, low: 0, cross: 0, blend: 0,
    memory: shared ? shared.subarray(28,36) : new Float64Array(8),
    response: studioVoice(sampleRate, shared?.subarray(36,50)), active: false,
  }
}
function plan(slot, mic, headroom, first) {
  const t = slot.target
  slot.removing = !mic
  if (!mic) {
    t.fill(0, 0, 12)
    return
  }
  const { model:m, x, depth, height, level, send } = mic
  const distance = unit(Math.hypot((x - .5) * 1.25, depth - .89, (height - 1.5) / 10))
  const trim = amp(level) * headroom
  const v = mic.voice, studio = mic.studio && v
  channelWeights(t, mic, trim, studio ? v.shade : 0)
  if (v) tuneBell(t, sampleRate, v, !!studio, trim)
  t[12] = send * (.45 + 1.3 * distance)
  t[13] = amp(m.body + (m.focus ? 1.8 * (1 - distance) : 0)) - 1
  t[14] = amp(m.air - 4.7 * distance + .3 * (height - 1.5)) - 1
  if (studio) {
    t[13] = (1 + t[13]) * amp(v.proximity * (1 - distance) ** 3) - 1
    t[14] = (1 + t[14]) * amp(v.sheen) - 1
  }
  t[15] = ease(m.top * (1 - .43 * distance))
  t[16] = ease(m.cut)
  t[17] = 1 - .46 * distance
  slot.cross = (m.group === 'Spatial' && m.pattern === 'pair' ? .2 : 0) * unit(mic.width) * (1 - Math.abs(mic.pan))
  if (first || !slot.active) {
    slot.blend = slot.cross
    slot.current.set(t)
    if (!first) slot.current.fill(0,0,12)
  }
  slot.active = true
}
// The room moves delay read heads as well as gains. Stepping a read head
// once per 16 samples skips chunks of a reflection while dragging a stand.
const roomSlew = 1-Math.exp(-1/(sampleRate*.012))
const roomSettle = Math.ceil(sampleRate*.012*24)
const preFrames = Math.ceil(sampleRate*.016)
class WaterRoom {
  constructor() {
    this.pos = 0
    this.size = Math.ceil(sampleRate * .5)
    this.l = new Float32Array(this.size)
    this.r = new Float32Array(this.size)
    this.lengths = [.0297,.0367,.0411,.0479].map(seconds => Math.round(seconds * sampleRate) | 1)
    this.line = this.lengths.map(n=>new Float32Array(n))
    this.head = new Int32Array(4)
    this.lp = new Float64Array(4)
    this.v = new Float64Array(4)
    // Six sparse impulse taps, each with delay and two ear gains.
    this.t = new Float64Array(27)
    this.p = new Float64Array(27)
    this.reflections = false
    this.preFade = 0
    this.preNext = 0
    this.left = 0
    this.right = 0
  }
  configure(space,first) {
    const t=this.t
    for(let i=0;i<4;i++) t[i]=10**(-3*this.lengths[i]/(sampleRate*limit(space.decay,.12,6.2)))
    t[4]=ease(limit(space.cutoff,520,17600))
    t[5]=unit(space.diffuse)
    t[6]=limit(space.pre,.001,.16)*sampleRate
    t[7]=space.wet === 1 ? 0 : Math.cos(space.wet * Math.PI *.5)
    t[8]=Math.sin(space.wet * Math.PI *.5)
    const paths = space.paths
    for (let i=0;i<6;i++) {
      const j=9+i*3, tap=paths && paths[i]
      if (tap) {
        t[j]=limit(tap.delay,.0005,.48)*sampleRate
        if (!this.reflections) this.p[j]=t[j]
        t[j+1]=.45*tap.gain*Math.sqrt(.5*(1-tap.pan))
        t[j+2]=.45*tap.gain*Math.sqrt(.5*(1+tap.pan))
      } else {
        t[j+1]=t[j+2]=0
      }
    }
    if (paths) this.reflections=true
    if (first) this.p.set(t)
    if (!this.preFade) this.movePre()
    // A Room drag usually moves just the dry/wet pair. Compare against
    // the current state so a new edit never cuts a moving reflection short.
    this.settling=0
    this.mixOnly=true
    for(let i=0;i<t.length;i++) if(this.p[i]!==t[i]) {
      this.settling=roomSettle
      if (i!==7 && i!==8) {
        this.mixOnly=false
        break
      }
    }
  }
  movePre() {
    // Slewing a large delay increase can move the read head backwards.
    // Keep short edits continuous, limiting their initial speed change
    // to half a sample per frame. Crossfade larger jumps at fixed offsets.
    if (Math.abs(this.t[6]-this.p[6])*roomSlew>.5) {
      this.preNext=this.t[6]
      this.preFade=preFrames
    }
  }
  read(buf,offset) {
    let i = this.pos - offset
    if (i < 0) i += this.size
    // A smoothed delay just above an integer can wrap to exactly size.
    // Reading past the buffer would poison the feedback network with NaN.
    if (i === this.size) i = 0
    const a = i|0
    return buf[a] + (buf[a+1===this.size ? 0 : a+1] - buf[a]) * (i-a)
  }
  step(l,r) {
    const p=this.p, v=this.v, pre=this.p[6]
    // After 24 time constants even the longest delay is within 2 millionths
    // of a sample at 96 kHz. Skip the smoothing loop when the room is still.
    if (this.settling) {
      if (this.mixOnly) {
        p[7]+=(this.t[7]-p[7])*roomSlew
        p[8]+=(this.t[8]-p[8])*roomSlew
      } else smooth(p,this.t,roomSlew)
      if (!--this.settling) p.set(this.t)
    }
    if (this.preFade) p[6]=pre
    this.l[this.pos]=l
    this.r[this.pos]=r
    let left = this.read(this.l,p[6]) + .36*this.read(this.r,p[6]+sampleRate*.011)
    let right = this.read(this.r,p[6]) + .36*this.read(this.l,p[6]+sampleRate*.017)
    if (this.preFade) {
      // Complementary gains keep a constant input level unchanged. Apply
      // the same curve to both ears before driving the feedback network.
      const next=this.preNext
      const x=1-(--this.preFade)/preFrames, mix=x*x*(3-2*x)
      left+=mix*(this.read(this.l,next)+.36*this.read(this.r,next+sampleRate*.011)-left)
      right+=mix*(this.read(this.r,next)+.36*this.read(this.l,next+sampleRate*.017)-right)
      if (!this.preFade) {
        p[6]=next
        // A rapid edit can replace the destination while both taps play.
        // Finish the current fade, then take only the latest request.
        if (next!==this.t[6]) {
          this.movePre()
          this.mixOnly=false
          this.settling=roomSettle
        }
      }
    }
    let earlyL=0,earlyR=0
    if (this.reflections) {
      // Convolve the room send with the six arrivals directly. Delay
      // interpolation and coefficient smoothing avoid rebuilding a graph
      // or allocating an impulse buffer on every pointer event.
      let audible=false
      for (let j=9;j<27;j+=3) {
        if (p[j+1]+p[j+2]<1e-6 && this.t[j+1]+this.t[j+2]<1e-6) continue
        audible=true
        const mono=.5*(this.read(this.l,p[j])+this.read(this.r,p[j]))
        earlyL+=mono*p[j+1]
        earlyR+=mono*p[j+2]
      }
      if (!audible) this.reflections=false
    }
    if (++this.pos===this.size) this.pos=0
    for (let i=0;i<4;i++) {
      const x=this.line[i][this.head[i]]
      this.lp[i]+=p[4]*(x-this.lp[i])
      v[i]=this.lp[i]
    }
    const half=.5*(v[0]+v[1]+v[2]+v[3])
    // Convex combination of two norm-preserving feedback matrices.
    for (let i=0;i<4;i++) {
      const direct=i===0?left:i===1?right:i===2?(left+right)*.7071:(left-right)*.7071
      const feedback=(1-p[5])*v[i]+p[5]*(half-v[i])
      this.line[i][this.head[i]]=.34*direct+p[i]*feedback
      if (++this.head[i]===this.lengths[i]) this.head[i]=0
    }
    this.left=earlyL+.51*left+.53*(v[0]+v[2]-v[3])
    this.right=earlyR+.51*right+.53*(v[1]+v[2]+v[3])
  }
}

const low = ease(270), high = ease(3700)
function colour(x, coef, state, o) {
  state[o] += coef[16]*(x-state[o])
  const y=x-state[o]
  state[o+1]+=low*(y-state[o+1])
  state[o+2]+=high*(y-state[o+2])
  const eq=y+coef[13]*state[o+1]+coef[14]*(y-state[o+2])
  state[o+3]+=coef[15]*(eq-state[o+3])
  return state[o+3]
}
class FieldRoom extends AudioWorkletProcessor {
  constructor({processorOptions:frame}) {
    super()
    this.block = studioBlock(frame.block, sampleRate, studioSlew)
    this.m = Array.from({length:8},(_,j)=>slot(this.block?.slots[j]))
    this.split = splitHigh(sampleRate, this.block?.split)
    this.studio = 0
    this.room = new WaterRoom()
    this.peaks = new Float32Array(8)
    this.measured = 0
    // Offline measurements run without an editor. Live reports expire if
    // nobody reads the desk, even when the main thread stalls.
    this.remaining = frame.live ? 0 : Infinity
    this.step = 1-Math.exp(-16/(sampleRate*.012))
    this.apply(frame,true)
    this.port.onmessage = e => {
      if (!e.data) this.stopped=true
      else if (e.data==='watch') {
        if (!this.remaining) {
          this.peaks.fill(0)
          this.measured=sampleRate/16
        }
        this.remaining=sampleRate*.4
      } else this.apply(e.data,false)
    }
  }
  apply(frame,first) {
    let energy=0
    for (const voice of frame.mics) if(voice) energy+=Math.min(1,amp(voice.level)**2)
    const cap=.86/Math.sqrt(Math.max(1,energy))
    for(let j=0;j<8;j++) plan(this.m[j],frame.mics[j],cap,first)
    // When switching off, let the studio coefficients fade along with
    // the regular pickup matrix before retiring the extra filters.
    if (frame.mics.some(m => m && m.studio)) this.studio = Infinity
    else if (this.studio === Infinity) this.studio = roomSettle
    // Index only moving coefficients. Rebuild from the live position, so a
    // second edit or a room update cannot cut short a turn already in flight.
    // The first byte counts the indices in the remaining 28 bytes.
    this.settling = 0
    if (this.studio) for (let j=0;j<8;j++) {
      const voice=this.m[j], edits=voice.edits
      let count=0
      if (voice.active) for (let k=0;k<28;k++) {
        if (voice.current[k]!==voice.target[k]) edits[++count]=k
      }
      edits[0]=count
      if (count) this.settling=Math.ceil(sampleRate*.5)
    }
    this.room.configure(frame.space,first)
  }
  process(ins,outs) {
    if(this.stopped) return false
    const measuring=this.remaining>0
    const s=ins[0],q=ins[1],l=outs[0][0],r=outs[0][1],room=this.room
    const a=s[0],b=s[1],c=q[0],d=q[1],e=q[2],f=q[3]
    const fast=this.block && this.studio===Infinity && l.length===128
      && this.block.process(this.m,s,q,measuring ? this.peaks : undefined)
    if (fast) {
      const mix=this.block.mix
      for(let i=0;i<128;i++){
        room.step(mix[256+i],mix[384+i])
        l[i]=soft(mix[i]*room.p[7]+room.left*room.p[8])
        r[i]=soft(mix[128+i]*room.p[7]+room.right*room.p[8])
      }
    } else for(let i=0;i<l.length;i++){
      const al=a?a[i]:0,ar=b?b[i]:al
      const fl=c?c[i]:0,fr=d?d[i]:0,rl=e?e[i]:0,rr=f?f[i]:0
      const studio=this.studio>0
      let ha=0,hb=0,hc=0,hd=0,he=0,hf=0
      if(studio) {
        ha=this.split(0,al)
        hb=this.split(1,ar)
        hc=this.split(2,fl)
        hd=this.split(3,fr)
        he=this.split(4,rl)
        hf=this.split(5,rr)
      }
      let left=0,right=0,sendL=0,sendR=0
      const update=(i&15)===0
      for(let j=0;j<8;j++){
        const voice=this.m[j]
        if (!voice.active) continue
        const p=voice.current
        // Holding a moving pan for 16 frames adds sidebands around 3 kHz
        // at 48 kHz. Studio follows each sample. Keep Original unchanged.
        if (studio) {
          const edits=voice.edits
          for(let k=edits[0];k>0;k--) {
            const n=edits[k]
            p[n]+=(voice.target[n]-p[n])*studioSlew
          }
        } else if (update) smooth(p,voice.target,this.step)
        if (update) {
          if(voice.removing) {
            let peak=0
            for(let k=0;k<12;k++) peak+=Math.abs(p[k])
            if(peak<1e-6) {
              voice.active=false
              voice.memory.fill(0)
              voice.response.clear()
              voice.side.fill(0)
              voice.low=0
              continue
            }
          }
        }
        let x=p[0]*fl+p[1]*fr+p[2]*rl+p[3]*rr+p[8]*al+p[9]*ar
        let y=p[4]*fl+p[5]*fr+p[6]*rl+p[7]*rr+p[10]*al+p[11]*ar
        if(studio) {
          x+=p[18]*(p[0]*hc+p[8]*ha)+p[19]*(p[1]*hd+p[9]*hb)+p[20]*p[2]*he+p[21]*p[3]*hf
          y+=p[18]*(p[4]*hc+p[10]*ha)+p[19]*(p[5]*hd+p[11]*hb)+p[20]*p[6]*he+p[21]*p[7]*hf
        }
        let m=colour(x,p,voice.memory,0),n=colour(y,p,voice.memory,4)
        if(studio) {
          voice.response.tick(m,n,p)
          m=voice.response.left
          n=voice.response.right
        }
        if(voice.cross || voice.blend) {
          voice.blend+=studioSlew*(voice.cross-voice.blend)
          const cross=voice.blend*voice.side[voice.pos]
          voice.low+=shadow*((m-n)-voice.low)
          voice.side[voice.pos]=voice.low
          if(++voice.pos===earLag) voice.pos=0
          m-=cross
          n+=cross
          // After a capsule swap, never replay samples from the old pair.
          if(!voice.cross && voice.blend<1e-7) {
            voice.blend=voice.low=0
            voice.side.fill(0)
          }
        }
        if(measuring) this.peaks[j]=Math.max(this.peaks[j],Math.abs(m),Math.abs(n))
        left+=m*p[17]
        right+=n*p[17]
        sendL+=m*p[12]
        sendR+=n*p[12]
      }
      if(studio && this.studio !== Infinity && !--this.studio) {
        this.split.clear()
        for(let j=0;j<8;j++) this.m[j].response.clear()
      }
      room.step(sendL,sendR)
      l[i]=soft(left*room.p[7]+room.left*room.p[8])
      r[i]=soft(right*room.p[7]+room.right*room.p[8])
    }
    // After 40 time constants, round off the last floating-point residue.
    // Do this before the meter early return, including unattended live desks.
    if(this.settling && (this.settling-=l.length)<=0) {
      this.settling=0
      for(let j=0;j<8;j++) {
        const voice=this.m[j]
        if(voice.edits[0] && voice.active) voice.current.set(voice.target)
        voice.edits[0]=0
      }
    }
    if(!measuring) return true
    this.remaining=Math.max(0,this.remaining-l.length)
    this.measured+=l.length
    if(this.measured>=sampleRate/16) {
      this.port.postMessage(this.peaks)
      this.peaks.fill(0)
      this.measured=0
    }
    return true
  }
}
registerProcessor('wf-field-room-1',FieldRoom)
`
