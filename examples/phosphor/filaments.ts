import { link } from '@phosphor/sdk/orbit-pass'
import { ramps } from '@phosphor/sdk/fractal'
import type { Scene } from '@phosphor/sdk/model'
import type { Motion } from '@phosphor/sdk/music'

// The two targets exchange roles each frame. Keep the soft glow and the
// high-contrast highlights on the display side of this loop.
const evolve = `#version 300 es
precision highp float;
uniform sampler2D past, ramp, wave;
uniform vec2 size;
uniform vec4 clock, music, shape, pose, color;
uniform int geometry;
out vec4 result;
mat2 turn(float a) {
  float s=sin(a),c=cos(a);
  return mat2(c,s,-s,c);
}
vec3 ink(float u) {
  return texture(ramp,vec2(u+color.x,.5)).rgb;
}
void main() {
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=(uv-.5)*size/size.y;
  float t=clock.x, dt=clock.y, low=music.x, hit=music.y, high=music.z;
  float twist=shape.x, fold=shape.y, angle=shape.z;
  p-=pose.xy;
  float r=length(p)+.0001;
  float a=atan(p.y,p.x);
  float phase=.65*t+angle;
  vec2 c=turn(phase*.36)*p;
  vec2 current=sin(7.*p.yx+vec2(t,-.75*t)+2.4*sin(4.*p+phase));
  float torque=.35*sin(9.*r-1.2*t)+.33*twist+.24*pose.z;
  float expansion=.14+.65*hit+.11*cos(10.*r-1.7*t);
  vec2 q=turn(dt*torque)*p*exp(-dt*expansion);
  q+=dt*(.045+.058*music.w)*current;
  vec2 prev=.5+(q+pose.xy)*size.y/size;
  // A ribbon of stereo samples, with a tapered seam on the circle.
  float u=geometry==1 ? uv.x : a*.15915494+.5;
  vec2 xy=(texture(wave,vec2(u,.5)).rg-.5)*clock.w*sin(3.141593*u);
  vec2 center;
  float d, thread, hue;
  vec2 portal=vec2(0.);
  if (geometry==3) {
    // Two faceted windows, each looking back into the previous pair.
    // Each has its own orbit, spin and scale. A kick shifts the balance.
    float side=p.x<0. ? -1. : 1.;
    vec2 axis=vec2(.308+.021*sin(.91*t),.073*sin(.69*t+angle));
    vec2 local=p-side*axis;
    float phi=atan(local.y,local.x)+side*(.34*t+twist);
    float radius=.224+.034*low+.034*hit+side*(.022+.019*pose.z);
    radius+=fold*(.021*cos(6.*phi)+.012*sin(3.*phi-t));
    d=length(local)-radius-.041*xy.x;
    thread=d+.037+.014*sin(9.*phi+.9*t)+.04*xy.y;
    center=vec2(3.*cos(phi),3.*sin(phi))*(1.+3.1*d);
    hue=.077*side+.071*sin(3.*phi)+.6*d;
    portal=turn(side*(.38+.23*sin(.41*t)+.21*twist)+angle*.28)*local*(.67/radius);
  } else if (geometry==0) {
    // Concentric crowns. A new attack opens the throat of the tunnel.
    float w=a+phase+twist*r*3.;
    float petals=sin(7.*w+1.5*sin(3.*w-t));
    float radius=.21+.052*low+.041*hit+.073*fold*petals+.026*cos(3.*w+phase);
    d=r-radius-xy.x*.083;
    thread=r-radius*(1.16+.15*cos(5.*w+t))-xy.y*.069;
    center=vec2(log(r+.045)*1.7-.6*t,2.*sin(4.*w+.6*log(r))+.8*fold*petals);
    hue=.21*center.y+.87*r+.08*cos(w);
  } else if (geometry==1) {
    // Two counter-wound surfaces crossing an audio-displaced spine.
    float x=c.x*5.8+phase;
    float spine=.16*sin(x+.72*sin(t+x*.4))+.095*fold*sin(2.4*x-t);
    float loop=(.083+.058*low)*cos(2.3*x+1.4*t);
    d=c.y-spine-loop-xy.x*.13;
    thread=c.y-spine+loop-xy.y*.13;
    center=vec2(x*.54+twist*c.y*2.,(c.y-spine*.62)*5.+.32*cos(x*2.+t));
    hue=c.x*.57+.4*spine+loop;
  } else {
    // Inversion in a translating lattice makes infinitely nested apertures.
    vec2 z=turn(.27*phase)*p*(2.65-.42*low);
    z+=.12*current*fold;
    center=z;
    float scale=1.;
    d=thread=1.;
    for(int i=0;i<5;i++) {
      z=abs(z)-vec2(.77+.08*cos(phase),.55+.07*sin(phase));
      float k=clamp(1.06/(.11+dot(z,z)),.6,4.25);
      scale*=k;
      z=turn(.54+.33*twist+.12*angle)*z*k;
      d=min(d,abs(length(z)-1.-xy.x*.21)/scale);
      thread=min(thread,abs(z.y-xy.y*.18)/scale);
    }
    // Cap the apparent width of deep echoes. In a tightly folded region
    // many neighboring pixels can approach the same ring.
    d*=1.3*sqrt(scale);
    thread*=1.65*sqrt(scale);
    hue=.27*log(scale)+.2*sin(3.*a+phase);
  }
  // Fold the same field at several scales. The closest curves carry fine
  // spectral lines, while the larger arches keep the silhouette readable.
  vec3 light=vec3(0.);
  mat2 rot=turn(.68+.39*twist+.08*sin(.52*t));
  float width=max(.0009,1.12/size.y);
  float envelope=geometry==2 ? .54 : exp(-abs(d)*7.);
  for (int i=0;i<5;i++){
    float j=float(i);
    center=rot*abs(center)-vec2(.77+.17*sin(t*.42),.66+fold*.27);
    center*=1.51;
    float strand=length(center)-(.72+.15*sin(phase+j*2.));
    float line=.012/(.012+abs(strand));
    light+=ink(hue+j*.151)*line*line*(.32+.62*envelope+.4*high);
  }
  vec2 df=abs(vec2(d,thread));
  vec2 wire=width/(width+df);
  vec2 mist=.015/(df+.015);
  float gain=geometry==2 ? .61 : .94;
  light+=gain*(ink(hue)*(.95*wire.x+.31*mist.x)+ink(hue+.37)*(.94*wire.y+.23*mist.y));
  light+=gain*(.41+.69*high)*(wire.x*wire.x+wire.y*wire.y);
  // Fine sparks come from the crossing of two thin travelling bands.
  float sparks=geometry==1
    ? pow(max(0.,sin(84.*c.x-3.*t)*cos(89.*d+phase)),10.)
    : pow(max(0.,sin(91.*r-4.*t)*sin(17.*a+2.*t)),14.);
  light+=ink(hue+.21)*sparks*envelope*(.26+2.1*high);
  if(geometry==2)light*=.36+.49*smoothstep(.19,.8,length(light));
  if(geometry==3) light*=.17+.83*smoothstep(-.042,.009,d);
  vec3 fresh=light*(.76+.32*low+.48*hit);
  if (dt>0.) {
    vec3 old=texture(past,prev).rgb;
    if(geometry==3) {
      vec2 src=.5+portal*size.y/size;
      vec3 echo=textureLod(past,clamp(src,vec2(0.),vec2(1.)),1.).rgb;
      vec2 edge=min(src,1.-src);
      echo*=smoothstep(0.,.025,min(edge.x,edge.y));
      // Spatial recursion has a fixed gain per generation, independent
      // of the shutter time used for the surrounding wake.
      float mask=1.-smoothstep(-.024,.002,d);
      old=mix(old,echo*.89,mask);
    }
    float decay=exp(-dt*(mix(13.,1.7,clock.z)+(geometry==2?2.1:0.)));
    vec3 carry=old*decay;
    // Stable over sustained notes; specular whites never feed back.
    // Mix by intensity instead of retaining three unrelated channel
    // maxima, so overlapping trails keep their original colour.
    if (dot(carry,carry)>dot(fresh,fresh)) fresh=carry;
  }
  result=vec4(fresh,1.);
}`

const finish = `#version 300 es
precision highp float;
uniform sampler2D field;
uniform vec2 size;
uniform float glint;
out vec4 result;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=(uv-.5);
  vec2 fringe=p*(.0014+.003*glint);
  vec3 sharp=textureLod(field,uv,0.).rgb;
  vec3 nearGlow=textureLod(field,uv,2.).rgb;
  vec3 air=textureLod(field,uv,4.).rgb;
  vec3 flare=textureLod(field,uv,6.).rgb;
  sharp.r=mix(sharp.r,textureLod(field,uv+fringe,0.).r,.44);
  sharp.b=mix(sharp.b,textureLod(field,uv-fringe,0.).b,.44);
  vec3 x=max(vec3(0.),sharp*1.24-.24*nearGlow);
  // Emphasize isolated light and retain dark gaps between the lines.
  x+=.28*nearGlow+.32*air+.23*flare;
  x*=max(.46,1.12-.97*dot(p,p));
  vec3 chroma=x-vec3(dot(x,vec3(.24,.63,.13)));
  x=max(vec3(0.),x+.43*chroma);
  result=vec4(1.-exp(-x*1.68),1.);
}`

function create() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false, stencil: false })
  if (!gl) return
  const warp = link(gl, evolve),
    display = link(gl, finish)
  if (!warp || !display) return
  function locations<T extends string>(program: WebGLProgram, names: readonly T[]) {
    return Object.fromEntries(names.map(k => [k, gl!.getUniformLocation(program, k)])) as Record<
      T,
      WebGLUniformLocation
    >
  }
  const u = locations(warp, ['size', 'clock', 'music', 'shape', 'pose', 'color', 'geometry'])
  const v = locations(display, ['size', 'glint'])
  gl.useProgram(warp)
  gl.uniform1i(gl.getUniformLocation(warp, 'ramp'), 1)
  gl.uniform1i(gl.getUniformLocation(warp, 'wave'), 2)
  const limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
  function texture(repeat = false, mip = false) {
    const g = gl!
    const item = g.createTexture()
    if (!item) throw new Error('No texture')
    g.bindTexture(g.TEXTURE_2D, item)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_NEAREST : g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, repeat ? g.REPEAT : g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
    return item
  }
  gl.activeTexture(gl.TEXTURE1)
  texture(true)
  gl.activeTexture(gl.TEXTURE2)
  texture()
  const samples = new Uint8Array(960)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 480, 1, 0, gl.RG, gl.UNSIGNED_BYTE, null)
  gl.activeTexture(gl.TEXTURE0)
  const fb = gl.createFramebuffer()
  if (!fb) return
  const pair = [texture(false, true), texture(false, true)]
  let last = -1,
    read = 0,
    fw = 0,
    fh = 0
  const draw = (
    ctx: CanvasRenderingContext2D,
    s: Scene,
    m: Motion,
    t: number,
    dt: number,
    detail: number,
    trace?: Float32Array,
  ) => {
    const { width: w, height: h } = ctx.canvas
    if (gl.isContextLost() || Math.max(w, h) > limit) return
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      dt = 0
    }
    if (gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h) return
    const scale = Math.min(1, (detail === 1 ? 3840 : detail > 0.6 ? 1920 : 1280) / Math.max(w, h))
    const x = Math.max(1, Math.round(w * scale)),
      y = Math.max(1, Math.round(h * scale))
    if (x !== fw || y !== fh) {
      gl.activeTexture(gl.TEXTURE0)
      for (const item of pair) {
        gl.bindTexture(gl.TEXTURE_2D, item)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, x, y, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      if (gl.getError() !== gl.NO_ERROR) return
      fw = x
      fh = y
      dt = 0
    }
    if (last !== s.palette) {
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1024, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, ramps[s.palette]!)
      last = s.palette
    }
    gl.activeTexture(gl.TEXTURE2)
    const traceGain = trace ? Math.min(1, m.trace) : 0
    if (trace && traceGain)
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.round(127.5 + 127.5 * Math.tanh(trace[i]! * 2.3))
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 480, 1, gl.RG, gl.UNSIGNED_BYTE, samples)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, pair[read]!)
    read = 1 - read
    const target = pair[read]!
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0)
    if (!dt && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return
    gl.viewport(0, 0, x, y)
    gl.useProgram(warp)
    gl.uniform2f(u.size, x, y)
    gl.uniform4f(u.clock, t, s.trail ? dt : 0, Math.min(1, (s.trail + 0.42 * m.trail) * 0.01), traceGain)
    gl.uniform4f(u.music, m.size, m.kick, m.sparks, m.ripple)
    gl.uniform4f(u.shape, (s.twist + m.twist) * 0.01, (s.fold + m.fold) * 0.01, m.angle, 0)
    gl.uniform4f(u.pose, 0.18 * m.panX, 0.18 * m.panY, m.spin, 0)
    gl.uniform4f(u.color, m.hue / 360 + 0.11 * m.tint + 0.075 * t, 0, 0, 0)
    gl.uniform1i(u.geometry, s.form - 6)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, target)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.viewport(0, 0, w, h)
    gl.useProgram(display)
    gl.uniform2f(v.size, w, h)
    gl.uniform1f(v.glint, m.sparks)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (gl.isContextLost()) return
    ctx.drawImage(canvas, 0, 0)
    return 'WebGL 2 · ' + x + ' × ' + y + ' field · ' + w + ' × ' + h + ' output'
  }
  return draw
}

export class Filaments {
  private pass: ReturnType<typeof create>
  private failed = false
  private rejected = 0
  draw(...args: Parameters<NonNullable<ReturnType<typeof create>>>) {
    if (this.failed || typeof WebGL2RenderingContext === 'undefined') return
    const { width, height } = args[0].canvas
    const edge = Math.max(width, height)
    if (this.rejected && edge >= this.rejected) return
    try {
      this.pass ??= create()
      const result = this.pass?.(...args)
      if (result) return result
      if (this.pass) {
        this.rejected = edge
        return
      }
    } catch {
      // Keep the Canvas renderer available even when allocation fails.
    }
    this.failed = true
    return
  }
}
