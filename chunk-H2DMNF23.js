import{G as be}from"./chunk-6IVNWO54.js";var bt=[2048,1024,512];function ke(t,e,i,r){let n=Math.min(t,e);return i&&n>0&&(n<=600||!r&&n<=1024)}function kt(t,e,i=!1){return i?t?1024:2048:e?.edge&&e.edge<=960?512:e?.quality==="Low"?1024:e?.quality==="Ultra"&&!e.edge?2048:t?1024:2048}function me(t=globalThis.navigator){if(!t)return!1;let{platform:e,userAgent:i,maxTouchPoints:r}=t;return/iPhone|iPad|iPod/i.test(i)||r>1&&(/^Mac/.test(e)||/Macintosh/i.test(i))}var oe="waterfallsim.graphics-opening",We=5*6e4,fe=class{constructor(e){this.store=e}store;token="";begin(e=Date.now()){try{let i=Number(this.store.getItem(oe));return this.mark(e),i>0&&e>=i&&e-i<We}catch{return!1}}mark(e=Date.now()){this.token=String(e);try{this.store.setItem(oe,this.token)}catch{}}complete(){try{this.store.getItem(oe)===this.token&&this.store.removeItem(oe)}catch{}}};function St(){try{return new fe(sessionStorage)}catch{return}}async function je(t=me()){let e=navigator.gpu;if(t){if(!e?.requestAdapter)throw Error("WebGPU is unavailable. Open the HTTPS site in Safari on iOS or iPadOS 26 or later.");let c=await e.requestAdapter();if(!c)throw Error("WebGPU did not provide a graphics device. Close other graphics tabs and try again.");return{adapter:c,device:await c.requestDevice()}}let i=()=>e?.requestAdapter({powerPreference:"high-performance"}),r=await i()??await i();if(!r)throw new Error("WebGPU is unavailable. Enable hardware acceleration in a WebGPU browser and open this page over HTTPS or localhost.");let n=await r.requestDevice({requiredFeatures:r.features.has("timestamp-query")?["timestamp-query"]:[],requiredLimits:{maxTextureDimension2D:Math.min(16384,r.limits.maxTextureDimension2D)}});return{adapter:r,device:n}}function Tt(){let t=globalThis.waterfallOpening;if(!t?.graphics)return je();let e=t.graphics;return delete t.graphics,e}function Lt(){let t=globalThis.waterfallOpening,e=t?.terrain;return e&&delete t.terrain,e}function Ue({info:t}){let e=t?.description||[t?.vendor,t?.architecture].filter(Boolean).join(" ");return!!t?.isFallbackAdapter||/llvmpipe|swiftshader|software rasterizer/i.test(e)}var Ze=()=>me()||ke(screen.width,screen.height,matchMedia("(pointer: coarse)").matches,matchMedia("(hover: hover)").matches);function Ft(t){let e=globalThis.waterfallOpening;!e?.graphics||Ze()||(e.pipelines=e.graphics.then(({adapter:i,device:r})=>Ue(i)?void 0:t(r),()=>{}))}function Xt(){let t=globalThis.waterfallOpening,e=t?.pipelines;return e&&delete t.pipelines,e}var Ke=.432,Je=2*Math.PI;function j(t,e,i){let r=Je*t/e;return[i*Math.sin(r),i*Math.cos(r)]}function $e(t){let e=t==="Inverted star"?[]:[[0,0,Ke]],i=[];function r(...n){let c;for(let a of n)c&&i.push([c,a]),c=a}switch(t){case"Upright star":for(let n=0;n<5;n++)r(j(n,5,.42),j(n+2,5,.42));break;case"Inverted star":for(let n=0;n<5;n++)r(j(n+.5,5,.42),j(n+2.5,5,.42));break;case"Solar wheel":e.push([0,0,.163],[0,0,.06]);for(let n=0;n<12;n++)r(j(n,12,.22),j(n,12,n%2?.31:.427));break;case"Three moons":for(let n=0;n<3;n++)e.push([...j(n,3,.151),.209]);break;case"Lotus":for(let n of[-1,1])r([0,.315],[n*.104,.105],[0,-.177],[n*.237,.137],[n*.205,-.054],[0,-.177],[n*.347,-.032],[n*.216,-.199],[0,-.238]);break;case"Compass rose":e.push([0,0,.066],[0,0,.251]);for(let n=0;n<8;n++)r(j(n,8,n%2?.275:.417),j(n+.5,8,.134),j(n+1,8,n%2?.417:.275));break;case"Mountain":r([-.397,-.156],[-.167,.144],[.043,-.156]),r([-.014,-.074],[.166,.198],[.392,-.156]),r([-.398,-.156],[.398,-.156]),e.push([-.033,.242,.076]);break;case"Tides":for(let n of[.03,-.114,-.258]){let c=.372+n*.28;r([-c,n],[-c/2,n+.077],[0,n],[c/2,n+.077],[c,n])}e.push([0,.231,.082]);break}return{lines:i,rings:e}}var Gt=Object.fromEntries(be.map(t=>[t,$e(t)]));var It=`// Filter a thin, incised line at distance. A shallow shoulder catches
// raking light even where the core of the cut is less than a pixel wide.
fn maskLine(d:f32,r:f32,aa:f32)->f32{
  return (1.-smoothstep(max(0.,r-aa),r+aa,abs(d)))*min(1.,2.*r/(r+aa));
}

fn fossilFinish(p:vec3f,n:vec3f,code:f32,wet:f32,px:f32)->FoundrySurface{
  let iris=hallTint(g.carving.z,.977);
  let rib=code>231.5;
  let bed=sat(select(code-220.,code-232.,rib));
  let inside=select(smoothstep(.052,.71,bed),bed,rib);
  let scale=max(.01,g.patina.z);
  let local=(p-g.maskOrigin.xyz)/scale;
  let x=local.x/g.maskOrigin.w;
  let a=abs(x);
  let stretch=g.fossil.x;
  let height=local.y/(.74+.26*stretch);
  let rise=1.+.68*(stretch-1.);
  let level=min(2.67,height)+max(0.,height-2.67)/rise;
  let y=level-.056*g.fossil.y*x*smoothstep(2.67,3.88,level)/rise;
  let q=vec3f(x,y,local.z);
  let aa=clamp(px/scale,.001,.29);
  let detail=1.-smoothstep(.015,.069,aa);
  let age=g.patina.y;
  let ink=g.patina.x;
  // Two non-parallel projections keep the bone grain short around
  // the curve of the temple and inside a socket.
  let uv=vec2f(x+.613*q.z,y-.28*q.z);
  let tilt=vec2f(.49*x-.71*q.z,.37*x+y+.36*q.z);
  let stone=fbm(uv*1.76);
  let grain=noise(tilt*8.5+stone*1.6);
  let pores=mix(.5,noise(uv*31.+tilt.yx*4.1),detail);
  let grainEdge=vec2f(noise(tilt*8.5+stone*1.6+vec2f(.43,0.)),
    noise(tilt*8.5+stone*1.6+vec2f(0.,.43)))-grain;
  let chips=smoothstep(.53,.72,.37*stone+.41*grain+.26*pores);
  let face=smoothstep(-.37,.72,q.z);
  let front=smoothstep(-.5,.31,y)*face;

  // Three fitted joints around the crown, one fork running down to
  // the brow, and hairline fractures from the lower orbital margins.
  let saw=abs(fract(vec2f(3.72,11.37)*y+vec2f(.17,.46))-.5)-.25;
  let wander=.184*saw.x+.106*saw.y+(grain-.5)*.091+(pores-.5)*.086;
  let trunk=.132-1.103*max(0.,3.51-y)+.73*max(0.,y-3.51)-.224*abs(y-3.2);
  let vault=x-.492+trunk+2.49*max(0.,3.213-y)+wander;
  let branch=x-.419-1.638*(y-3.464)+.67*max(0.,y-3.72)+wander;
  let crown=q.z+.33+.21*(y-3.65)+.31*(a-1.)+wander;
  let lower=a-1.331-.611*(y-1.)+.64*max(0.,y-1.197)+wander*.637;
  let crest=smoothstep(2.62,3.33,y);
  let fork=maskLine(branch,.014,aa)*smoothstep(3.391,3.5,y)*(1.-smoothstep(3.92,4.17,y));
  let joint=max(fork,max(maskLine(vault,.024,aa)*smoothstep(-.96,.02,q.z),maskLine(crown,.019,aa)));
  let cheek=maskLine(lower,.014,aa)*(1.-smoothstep(1.51,1.79,y))*smoothstep(.32,.83,y);
  let side=smoothstep(1.08,1.62,a)*(1.-smoothstep(-.54,.12,q.z));
  let temporal=length(vec2f((q.z+.919+.219*(y-2.22))/1.118,(y-2.087+.106*q.z)/.89));
  let parietal=maskLine(temporal-1.189+.64*wander,.015,aa)*smoothstep(1.72,2.21,y);
  let seam=max(max(crest*joint,cheek*front),.74*side*parietal)*g.fossil.z;
  let furrow=maskLine(vault,.056,aa)*crest*front*sign(vault)*g.fossil.z;

  // Short runs of parallel cuts under the orbit and along the jaw.
  // Slight changes in pressure interrupt the lines at the highlights.
  let asym=g.fossil.y*sign(x);
  let size=g.maskShape.x*(1.+.106*asym);
  let dx=a-.996-.05*asym;
  let eye=vec2f(dx,y-2.04-.178*asym-.096*dx)/size;
  let distance=length(eye*vec2f(.92,1.03));
  let lids=smoothstep(.61,.741,distance)*(1.-smoothstep(.913,1.363,distance))*front;
  let vaultArc=y-.239*a*a+.61*max(0.,a-1.18)+.038*grain;
  let brows=smoothstep(2.72,3.01,y)*(1.-smoothstep(3.12,3.88,y))*front;
  let ridges=distance+.117*eye.x*eye.x+.026*grain+.009*pores;
  let ruling=maskLine((fract(ridges*10.4)-.5)/10.4,.016,aa/size);
  let forehead=maskLine((fract(vaultArc*9.7)-.5)/9.7,.012,aa);
  let arc=maskLine((fract((temporal+.019*grain)*9.3)-.5)/9.3,.012,aa);
  let temple=arc*side*smoothstep(.361,.878,temporal)*(1.-smoothstep(.887,1.308,temporal));
  let jaw=g.maskShape.z;
  let bend=y+.82*jaw+.926*(a-1.393)*(a-1.393)-.27*q.z+.047*grain+.107*stone;
  let fan=maskLine((fract(bend*7.9)-.5)/7.9,.014,aa);
  let angle=smoothstep(1.29,1.68,a)*smoothstep(-1.6,.27,q.z);
  let strokes=angle*fan*(1.-smoothstep(-.53*jaw,.42,y))*smoothstep(.22,.78,.63*pores+.53*grain);
  let lines=max(max(ruling*lids,.81*forehead*brows),max(.77*temple,.69*strokes));
  let pressure=smoothstep(.21,.74,.47*grain+.29*stone+.34*pores);
  let graving=lines*(1.-smoothstep(.21,.79,n.y))*(.37+.74*pressure)*detail;
  let streak=maskLine(noise(tilt*vec2f(1.84,4.9)+stone)-.41,.025,aa*4.);
  let etch=ink*(1.15*graving+.26*streak*chips+.34*chips*detail);
  let poreShade=age*(.39*stone+.24*grain+.24*(1.-sat(n.y+.49))+.28*chips);
  let albedo=hallTint(g.carving.x,g.carving.y)*(.96+.053*n.y);
  let sockets=g.maskShape.w;
  let pitch=(1.+.853*asin(min(1.,a/1.402)))*sockets;
  let palate=smoothstep(.0,.18,y)*(1.-smoothstep(.24,.79,y))*smoothstep(.18,.57,q.z)*(1.-smoothstep(1.18,1.36,a));
  let root=maskLine(fract(.5*pitch+.5)-.5,.102,aa*.47*sockets)*palate*step(.5,sockets);
  let polished=maskLine(vault-.041,.012,aa)*crest*front*detail*g.fossil.z;
  let carved=1.-.88*sat(seam+etch+.63*root);
  let base=albedo*(1.-.86*min(1.,poreShade))*(carved+.32*polished);
  let rim=maskLine(bed-.718,.119,.016+1.73*aa);
  let lamp=rim*(.12+.71*pressure+.33*chips);
  let weather=select(1.,.78,rib)*mix(1.,.66,smoothstep(.0,1.,-y));
  let color=mix(base*weather*(1.-.24*wet),vec3f(.002),inside);
  let glimmer=select(seam*(.31+.83*grain),smoothstep(.066,.36,bed)*(.11+.44*pressure),rib);
  let glow=iris*(g.carving.w*.62*lamp*select(1.,0.,rib)+g.fossil.w*.94*glimmer);
  let rough=.51-.28*wet+.18*inside+.11*poreShade;
  let bump=vec3f(-.41*furrow,0.,0.)+vec3f(grainEdge,.47*grainEdge.x-.71*grainEdge.y)
      *(.084+.23*chips)*age*detail;
  return FoundrySurface(max(vec3f(.003),color),normalize(n+bump),rough,.014,glow);
}

// A carved face uses one continuously shaded surface for exposed stone
// (220) and the depths of the orbital and nasal cavities (221).
fn maskFinish(p:vec3f,n:vec3f,code:f32,wet:f32,px:f32)->FoundrySurface{
  if((code<221.5&&g.patina.w==0.)||(code>231.5&&code<232.5)){return fossilFinish(p,n,code,wet,px);}
  let finish=select(code,code-8.,code>232.5);
  let tint=hallTint(g.carving.x,g.carving.y);
  let accent=hallTint(g.carving.z,.96);
  let q=(p-g.maskOrigin.xyz)/max(.01,g.patina.z);
  let uv=q.xy+vec2f(.34,.51)*q.z;
  let footprint=px/max(.01,g.patina.z);
  let fleck=mix(noise(uv*14.),.5,smoothstep(.022,.082,footprint));
  let mottling=fbm(uv*1.9);
  let vein=noise(uv*vec2f(1.35,4.7)+mottling*3.1)+.12*fleck;
  let etching=(1.-smoothstep(.006,.069,abs(vein-.557)))*(1.-smoothstep(.01,.068,footprint));
  let stain=g.patina.y*(.4*mottling+.28*fleck+.27*(1.-sat(n.y+.58)));
  let cavity=sat(finish-220.);
  let inside=smoothstep(.04,.77,cavity);
  let bone=tint*max(.075,.92-.91*stain-.39*g.patina.x*etching)*(.92+.08*n.y);
  var color=mix(bone,vec3f(.008,.005,.005),inside);
  var rough=.49-.23*wet+.21*inside+.13*stain;
  var metal=.03;
  var glow=g.carving.w*accent*.22*inside*(1.-smoothstep(.66,1.,cavity));
  let armor=select(0.,1.,g.patina.w>0.);
  if(finish>226.5){
    // The broad ribs have dark patina. Wear leaves the narrower gold
    // returns burnished, with the same lamp and sky reflections as the gate.
    let tarnish=g.patina.y*smoothstep(.43,.72,.68*mottling+.22*fleck+.21*(1.-sat(n.y+.63)));
    let alloy=mix(tint*vec3f(.69,.53,.34),vec3f(.019,.117,.106),tarnish);
    color=alloy*(.79+.31*mottling-.21*g.patina.x*etching);
    metal=.53-.36*tarnish;
    rough=.37+.15*tarnish-.13*wet;
    glow=vec3f(0.);
    if(finish>229.5){
      color=accent*(.26+.27*mottling);
      metal=.12;
      rough=.24;
      glow=accent*g.carving.w*select(.11,.95,finish>230.5);
    }else if(finish>228.5){
      color=mix(tint,vec3f(1.,.61,.21),.35)*(.87-.17*tarnish);
      metal=.7;
      rough=.29+.08*stain;
    }else if(finish>227.5){
      color=mix(vec3f(.007,.012,.019),alloy,.049);
      rough=.59;
      metal=.16;
    }
  }else if(finish>221.5 && finish<224.5){
    let iris=smoothstep(.318,.522,finish-222.);
    let pupil=smoothstep(1.29,1.52,finish-222.);
    let shell=vec3f(.95,.877,.692)*mix(.1,1.,smoothstep(221.65,222.,finish));
    color=mix(shell,accent*(.57+.48*fleck),iris);
    color=mix(color,accent*(.29+.4*fleck),armor);
    color=mix(color,vec3f(.007,.004,.006),pupil*(1.-.84*armor));
    glow=accent*g.carving.w*mix(iris*(1.-pupil),.58+.86*iris,armor);
    rough=.16+.085*armor;
  }else if(finish>=224.5 && finish<225.5){
    let neck=smoothstep(.204,.452,finish-225.);
    let chisel=vec2f(q.x/g.maskOrigin.w*.96+q.z*.63,q.y)*vec2f(34.,3.2);
    let streak=mix(noise(chisel+vein*.73),.5,smoothstep(.012,.055,footprint));
    // Fine cracks run down from the sockets and take the same
    // ochre deposit as the worn cutting edges.
    let split=fract(.106*chisel.x+.213*vein+.173*q.y+.056*fleck)-.5;
    let chip=maskLine(split,.042,4.*footprint)*smoothstep(.234,.694,mottling);
    let age=g.patina.y;
    let shell=mix(tint,vec3f(.97,.873,.63),.69)*(.66-.61*stain+.49*streak);
    let residue=sat(.79*chip+.91*smoothstep(.106,.303,finish-225.));
    let enamel=mix(shell,shell*vec3f(.69,.43,.32),age*residue);
    color=mix(enamel,vec3f(.057,.027,.015),neck)*(1.-.21*wet);
    rough=.31-.17*wet+.13*age*residue;
  }else if(finish>=225.5){
    color=vec3f(1.);
    glow=vec3f(1.4);
  }else{
    color*=1.-armor*.77;
    metal+=armor*.27*(1.-inside);
    glow*=1.-armor;
  }
  return FoundrySurface(max(vec3f(.003),color),n,rough,metal,glow);
}
`;var Ct="rgba16float",Bt="depth32float";var Et={arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32x2"}]},Dt={arrayStride:64,stepMode:"instance",attributes:Array.from({length:4},(t,e)=>({shaderLocation:3+e,format:"float32x4",offset:16*e}))};var Vt=`struct Globals {
  vp: mat4x4f,
  inv: mat4x4f,
  light: mat4x4f,
  eye: vec4f,       // xyz, seconds
  sun: vec4f,       // direction, exposure
  fluid: vec4f,     // flow, log viscosity, surface tension, IOR
  waves: vec4f,     // ripple, travel, normal strength, reflections
  tint: vec4f,      // scattering, absorption
  scene: vec4f,     // material, sky, topology, liquid
  optics: vec4f,    // vibrance, bloom, shafts, mist
  physics: vec4f,   // gravity, wind, flight time, warp
  detail: vec4f,    // tessellation, noise, reflected camera, shadows
  fx: vec4f,        // wetness, foam, spray, water rays (0\u20133 live, 4 + sample for frozen paths)
  post: vec4f,      // AA, AO, debug, quality
  screen: vec4f,    // width, height, sun uv
  style:vec4f,      // mode, grain, map scale, region
  cascade:vec4f,    // fluidity, lip width, reach, breakup
  timing:vec4f,     // attack, sustain, decay, depth
  droplet:vec4f,    // size, stretch, variation, daylight
  ice:vec4f,        // fraction, icicles, frost, transmission
  storm:vec4f,      // type, rate, slant, speed
  weather:vec4f,    // size, fluff, surface water, leaves
  forest:vec4f,     // shrubs, grass, hemp, sway
  grove:vec4f,      // height, spread, autumn, vegetation
  math:vec4f,       // k, phase, harmonics, modulation
  fire:vec4f,       // power, height, temperature, flicker
  smoke:vec4f,      // sparks, smoke, steam, enabled
  stick:vec4f,      // tip xyz, temperature
  steam:vec4f,      // origin xyz, density
  lens:vec4f,       // focus, iris, bars, inversion
  pit:vec4f,        // origin xyz, stick visible
  flags:vec4f, // floating, roll, extended display, headroom
  breeze:vec4f,
  flex:vec4f,
  leaves:vec4f,
  cycle:vec4f,
  pattern:vec4f,
  filterFx:vec4f,
  pool:vec4f,
  surface:vec4f,
  river:vec4f,
  aim:vec4f,
  flock:vec4f,
  birds:vec4f,
  spray:vec4f,
  fractal:vec4f,
  rings:array<vec4f,8>,
  planet:vec4f,moon:vec4f,orbit:vec4f,celestial:vec4f,air:vec4f,
  bolt:vec4f,arcs:vec4f,flash:vec4f,
  film:vec4f,emulsion:vec4f,damage:vec4f,signal:vec4f,
  game:vec4f, // raster lines, vertex snap, worn gold, low haze
  canopy:vec4f,leaf:vec4f,
  thermal:vec4f, // superheat, rise speed, surface tension/density, kinematic viscosity
  vents:array<vec4f,48>,
  wild:vec4f, alien:vec4f, inlet:vec4f, channel:vec4f, // length, rapids, sill draft, backwater
  demo:vec4f, globe:vec4f, lensKit:vec4f, iris:vec4f, frost:vec4f,
  combustion:vec4f, plume:vec4f, horizon:vec4f,
  hydraulic:vec4f, resin:vec4f,
  drops:vec4f,
  paint:vec4f,ambient:vec4f,bounce:vec4f,lamps:array<vec4f,9>,lampWhite:array<vec4f,3>,lampAxis:array<vec4f,3>,
  nocturne:vec4f,
  upstream:vec4f, // turbulence, chop, foam, integrated travel in metres
  roots:array<vec4f,32>,
  materials:vec4f,
  finishDetail:vec4f,
  masonry:vec4f,
  skyGrade:vec4f, // contrast, saturation, blur, procedural star weight
  julia:vec4f,
  skipping:vec4f,
  streamBed:vec4f,
  trunk:vec4f, crown:vec4f, frond:vec4f, leafColor:vec4f,
  transition:vec4f,
  fallShape:vec4f,fallRibbons:vec4f,fallPath:vec4f,fallSite:vec4f,
  outline:vec4f,press:vec4f,dots:vec4f,paper:vec4f,
  cartridge:vec4f,video:vec4f,guild:vec4f,realm:vec4f,
  beat:vec4f,spectrum:vec4f,finish:vec4f,folio:vec4f,vellum:vec4f,
  focusRays:vec4f,expose:vec4f,trail:vec4f,timeLens:vec4f,lensTrim:vec4f,
  waterGrade:vec4f,stoneGrade:vec4f,plantGrade:vec4f,skyTintGrade:vec4f,
  fireGrade:vec4f,darkGrade:vec4f,midGrade:vec4f,brightGrade:vec4f,
  caps:vec4f,mycelium:vec4f,school:vec4f,diving:vec4f,reef:vec4f,
  wakeSize:vec4f,wakeWave:vec4f,wakeFx:vec4f,quench:vec4f,vapor:vec4f,condensate:vec4f,halo:vec4f,iceLight:vec4f,flare:vec4f,ghosts:vec4f,galaxy:vec4f,slick:vec4f,oilSkin:vec4f,
  emberFlow:vec4f,emberLight:vec4f,ashFlow:vec4f,pollenFlow:vec4f,flyFlow:vec4f,moteAir:vec4f,fogFlow:vec4f,fogSite:vec4f,mistFlow:vec4f,mistShape:vec4f,
  foil:vec4f, sparkle:vec4f, glitter:vec4f, // glitter.w selects metered mist arrivals
  flight:vec4f,bread:vec4f,enamel:vec4f,desktop:vec4f,saver:vec4f,
  code:vec4f,terminal:vec4f,scanline:vec4f,
  tunnel:vec4f,ribbons:vec4f,tank:vec4f,oscillo:vec4f,
  crystal:vec4f,
  passage:vec4f,
  ranges:vec4f, ridge:vec4f, whitewater:vec4f, minerals:vec4f, living:vec4f,
  riverWakes:array<vec4f,8>,
  whirl:vec4f, // centre, core radius, signed speed
  funnel:vec4f, // depression, inward pull, foam strength, arms
  sand:vec4f, // grain scale, moisture, glints, wind ripple relief
  ingredient:vec4f, // second tint and material id
  blend:vec4f, // ratio, marbling, width, curl
  marbling:vec4f, // stretch, travel, boundary, bubbles
  cascadePhase:vec4f, // integrated seconds and cycles over whole blocks, signed speed, lower spread
  fallMotion:vec4f, // discharge delay and flutter
  discharge:array<vec4f,4>,
  striae:vec4f,entrain:vec4f,plunging:vec4f,impactSpan:vec4f,impactAxis:vec4f,
  lunarDisc:vec4f,lunarLight:vec4f,lunarFace:vec4f,
  veilSky:vec4f,veilFold:vec4f,veilLight:vec4f,
  shardField:vec4f,shardShape:vec4f,shardOrbit:vec4f,shardLight:vec4f,
  season:vec4f,carpet:vec4f,lichens:vec4f,spores:vec4f,
  hypha:vec4f,climb:vec4f,ivy:vec4f,support:vec4f,
  shoots:array<vec4f,64>, // two pairs of growth stage and water supply per vector
  beams:vec4f, // mist density, light reach, forward scatter, turbulence
  lensLight:vec4f, // local flare gain, streak width and length, glare
  coating:vec4f, // tint amount, hue, aperture facets, prism ring
  fireBed:vec4f,fireFlow:vec4f,fireHeat:vec4f,fireLamp:vec4f,fireTrail:vec4f,
  wheelHub:vec4f, // pivot xyz, radius scale
  isleSkiff:vec4f, // centre xz, scale, heading
  isleTurn:vec4f, // axle yaw, jetty length, drive speed, boat lantern
  isleSignal:vec4f, // lamp hue, power, verdigris, reserved
  forgeGear:vec4f, // wheel phase, hammer tilt, age of impact, spark seed
  forgeFrame:vec4f, // hinge xy, furnace sine and cosine
  forgeDie:vec4f,forgeBase:vec4f, // world origins and independent scales
  forgeHeat:vec4f, // fire, blast, tap, gallery
  forgeFeed:vec4f, // race, sparks, throw, billet heat
  forgeMouth:vec4f, // firebox opening, scale
  stationLight:vec4f, // lit fraction, kelvin, variation, spill
  stationGlass:vec4f, // room depth, haze, reflections, bar width
  stationYard:vec4f, // gate lamps, kelvin, beacons, weathering
  stationSite:vec4f, // centre, wing offset, stack rim, bridge height
  stationHalls:array<vec4f,3>, // pitch, sill, crown, facade plane
  gateLamps:array<vec4f,3>, // mirrored x offset, height, depth, size
  roofShift:vec4f, // workers, interval, crossing time, shift index
  cityPlan:vec4f,cityBuild:vec4f,cityGlow:vec4f,cityLight:vec4f,cityAir:vec4f,cityCloud:vec4f,
  cityDrain:vec4f,cityHeat:vec4f,cityFuel:vec4f,citySteel:vec4f,barrels:array<vec4f,6>,
  steamJets:array<vec4f,16>,
  sludge:vec4f,fluorescence:vec4f,
  hall:vec4f,ceramic:vec4f,glaze:vec4f,tubes:vec4f,ballast:vec4f,
  tubeBody:vec4f,tubeSpread:vec4f,hallAir:vec4f,circuits:array<vec4f,24>,
  machinePlan:vec4f,machineSkin:vec4f,machineLight:vec4f,machineDrive:vec4f,
  stars:array<vec4f,6>, // axis/power, color/radius, corona/local spill/distant spill/daylight
  parhelia:array<vec4f,3>, // RGB azimuth offsets in radians and source elevation
  bowStars:array<vec4f,2>, // companion bow axes after arc pan and tilt, visible spill
  mono:vec4f,monoCurve:vec4f,monoColor:vec4f,engrave:vec4f,engraver:vec4f,cut:vec4f,plates:vec4f,offsetInk:vec4f,glowInk:vec4f,inkBreak:vec4f,diagram:vec4f,engraved:vec4f,
  carving:vec4f, // bone hue and saturation, iris hue and radiance
  maskOrigin:vec4f, // mouth position, jaw width
  fossil:vec4f, // brow height, asymmetry, seam depth and brightness
  maskShape:vec4f, // orbital scale, drip size, jaw length, upper tooth count
  patina:vec4f, // engraving, age, overall scale, headdress
  fangTips:array<vec4f,4>, // world position, height of the pool or bank below
  cel:vec4f,celLine:vec4f,celFilm:vec4f,celBack:vec4f,celEdge:vec4f,celResponse:vec4f,
  ega:vec4f,adventure:vec4f,brush:vec4f,knife:vec4f,canvas:vec4f,workstation:vec4f,wire:vec4f,vrSky:vec4f,modeler:vec4f,
  syrup:vec4f,coiling:vec4f,sugar:vec4f,
  brinkLight:vec4f,breakup:vec4f,breakupFlow:vec4f,raft:vec4f,rebound:vec4f,
  bubbleFeed:vec4f,bubbleCell:vec4f,bubbleRaft:vec4f,bubbleLight:vec4f,bubbleBody:vec4f,bubbleSkin:vec4f,
  bubbleDetail:vec4f, // size sorting, small bubbles, film width, ripple slope
  fir:vec4f,cone:vec4f,needles:vec4f,
  fanSource:vec4f,fanAxis:vec4f,fanCone:vec4f,fogNozzle:vec4f,fogAxis:vec4f,fogPulse:vec4f,jetTint:vec4f,
  orbitMap:vec4f,orbitFrame:vec4f,orbitTrap:vec4f,orbitGrade:vec4f,
  checkBall:vec4f,checkInk:vec4f,checkArc:vec4f,checkGrid:vec4f,checkTone:vec4f,
  millStock:vec4f,patinaWear:vec4f,millCoat:vec4f,millRelief:vec4f,
  webShrine:vec4f,webMotion:vec4f,webMill:vec4f,webCity:vec4f,webOrbit:vec4f,webStudy:vec4f,webInk:vec4f,
  sail:vec4f, mill:vec4f, // offset, cloth, billow, dye / brick, wear, patina, jetty
  webFinish:vec4f,webSurface:vec4f,webForm:vec4f,
  stormTravel:vec4f,gasPhase:vec4f,sparkPhase:array<vec4f,2>,
  hyper:vec4f, projection4:vec4f, soap:vec4f, lensFilm:vec4f, plasma:vec4f, contours:vec4f,
  crt:vec4f,crtBank:vec4f,crtStand:vec4f,crtVideo:vec4f,crtRaster:vec4f,crtScope:vec4f,
  worldLight:vec4f,worldAir:vec4f,worldCloud:vec4f,worldStorm:vec4f,worldRings:vec4f,worldHaze:vec4f,
  worldShape:vec4f, // polar flattening, Sun latitude, Earth lights, moon clearance
  jetSection:vec4f,jetEdge:vec4f,jetAir:vec4f,jetSpray:vec4f,
  skyPort:vec4f, // front wall z, lift progress
  scatterBody:vec4f, // multiple scatter, cell width, threads, transmitted edge
  bowOne:vec4f,bowTwo:vec4f, // cos(radius) per band, intensity
  bowTrim:vec4f, // angular width, moon gain, metal strands, roll
  quicksilver:vec4f, // extinction, roughness, reflection, contraction
  prismSource:vec4f, // direction to light, volumetric spray
  prismCenter:vec4f, // plume center and billow contrast
  prismExtent:vec4f, // reciprocal radii and drift
  prismAir:vec4f, // Alexander band, inner light, secondary width, rainfall
  prismWave:vec4f, // fringe amount, Airy scale, dispersion loss, fog
  prismColor:vec4f, // saturation, hue, polarization and filter angle
  metalFoot:vec4f, // terminal flare, meniscus height, collar width, wave transfer
  metalClock:vec4f, // flights of the beads, what is missing from the speed of the water, their seconds
  metalBlocks:vec4f, // whole blocks of 512 in those flights and in those seconds, the time of the scene over its blocks, and they
  layerShifts:array<vec4f,7>, // two layers in each, see layer-clocks.ts
  patterns:array<vec4f,8>, // sheet positions, clump size and whirlpool angle in radians
  poolPlaces:array<vec4f,4>, // how far the current has carried each pattern of the pool, two in each, see layer-clocks.ts
  swellTurns:vec4f, // of the four long waves in the pool, without whole turns
  moteShifts:array<vec4f,4>, // see mote-clocks.ts
  paceShifts:array<vec4f,3>, // see pace-clocks.ts
  pulsePlaces:vec4f, // what whole blocks of the seconds add to the pulses of the river and to its valve
  closeFocus:vec4f, // active, sharp half-depth, pupil clipping, reserved
  sphereCast:vec4f, // gain, mirrored fraction, caster count, IOR
  sphereCenters:array<vec4f,4>, // center and resting radius
  syrupCells:vec4f, // peak air radius, size bias, microbubbles, reflections
  wetPattern:vec4f, // mix, reciprocal tile width, moisture threshold, height
  wetMask:vec4f, // rock and masonry masks, contour blend, emission
  wetPigments:vec4f, // core and edge hue, reciprocal tile side, relief in m
  gradeMaster:vec4f, // active, mix, neutral threshold, active band count
  gradeNeutral:vec4f, // hue, tint, brightness, invert mask
  gradeMode:vec4f, // inspection, zone index, palette axis, reverse palette
  gradeMap:vec4f, // contrast, midpoint, retain light, neutral influence
  gradeRange:array<vec4f,3>, // height, wetness, speed
  gradeBand:array<vec4f,8>, // center, inverse half-width, feather, Q
  gradeTone:array<vec4f,8>, // hue, saturation, vibrance, exposure
  gradeDrive:array<vec4f,7>, // blend, EQ, palette, enabled
  gradeZone:array<vec4f,7>, // material trim, same units as gradeTone
  gradeCrayon:array<vec4f,7>, // material crayon in linear RGB, strength
  gradeStops:array<vec4f,5>, // linear RGB, sorted position
  printCurve:vec4f, // mix, middle gray, slope per stop, shadow bend
  printColor:vec4f, // highlight bend, black floor, bleach start and rate
  inkScreen:vec4f, // amount, last index, dither, spacing in output pixels
  inkStyle:vec4f, // weave
  inkRanges:array<vec4f,3>, // first, last, integer shift, crossfade
  reveal:vec4f, // 1 transmitted light, 2 material blend, exposure, bend, diffusion
  revealOptics:vec4f, // absorption multiplier, Color mask mix
  revealWeights:array<vec4f,2>, // per zone reveal after the fader
  coverage:vec4f, // spatial effect bitset
  sends:array<vec4f,14>, // 7 sends per effect, packed 4 + 3
  dye:vec4f, // opacity, vein strength, signed grade mask, matte paper
  dyeA:vec4f, dyeB:vec4f, dyeC:vec4f, // pigment RGB, basin, jet length, enabled
  dyeTravel:vec4f, // river metres, jet metres, pool drift, fine eddies
  dyeScale:vec4f, // source station, lip width, nozzle width and mixing
  fallNotches:vec4f, // uneven spacing, pattern phase, fray, thin threads
  rockLand:array<vec4f,3>, // pool xz, intercepted fraction and delayed impulse
  rockTrace:array<vec4f,90>, // 3 upper jets x 5 lanes x 6 points
  runoff:array<vec4f,4>, // delayed discharge beyond the first flight
  strikes:array<vec4f,8>, // eighths of the falls off a placed rock: pool xz and share
  hemp:vec4f, // leaflet width (0 for Classic), flowers, sheen, fiber contrast
  hempTone:vec4f, // RGB leaf tint and plum in bract folds
  dropShape:vec4f, // base ellipsoid length, taper, waist and lateral bend
  dropWave:vec4f, // oscillation amplitude, angular frequency, profile enabled, spare
  orrery:vec4f, // solar radius (0 for manual sky), power, daylight, pool tide
  planetSun:vec4f, // incident light at planet, planet behind solar disc
  moonSun:vec4f, // incident light at Moon, apparent host radius
  sheetMirror:vec4f, // world position of the capture and local mixing factor
  sheetFinish:vec4f, // reflected roughness, ripple strength, foam diffusion and gain
  lampWater:vec4f, // transmission amount, optical density, forward bias, moving caustics
  neon:vec4f, neonHue:vec4f, neonInk:vec4f, neonFlow:vec4f, neonRange:vec4f, neonSun:vec4f, neonPalm:vec4f,
  bash:vec4f, // strip height, block scale, video bits and XOR mask
  syncFault:vec4f, // playback timebase and delayed scan lines
  jetFlight:vec4f, // effective crosswind, freeze onset, growth per flight and ice at impact
  airOptics:vec4f, // total and warm vapour fractions, fusion/evaporation heat ratio, sun halo
  airLens:vec4f, // angle, phase speed, cell diameter, boundary in film space
  pondLife:vec4f, // pads, flowers, frogs, seed
  pondBed:vec4f, // center xz, spread, drift speed
  pondLeaf:vec4f, // hue, curl, weathering, water beads
  pondFlower:vec4f, // petal hue, blush, opening, tessellation level
  pondFilm:vec4f, // algae, duckweed, hue, leaf width
  pondFrog:vec4f, // body length, hue, breathing, leaf arcs
  pondSites:array<vec4f,58>, // xz, radius, individual seed
  pondLeaps:array<vec4f,6>, // position, azimuth, signed height, landing pulse
  palace:vec4f, // patina, lancet glow, ivory, tower height
  resort:vec4f, // half width (zero when off), shallow end Z, deep depth, floor rise
  resortTile:vec4f, // pitch, grout, polish, concrete
  resortGlaze:vec4f, // ceramic RGB, iron stains
  resortTrim:vec4f, // accent RGB, height of waterline band
  resortLines:vec4f, // lane count, depth marks, coping height and width
  resortLamps:vec4f, // lamp radiance RGB, pairs
  resortWater:vec4f, // volume RGB, amount
  resortShape:vec4f, // corner radius, lamp pitch, bezel radius, slope length per metre
  flood:vec4f, // level above tide, wet sheen strength, moss depth, enabled
  shore:vec4f, // low water, highest flood, shells and lichen, reserved
  highWater:array<vec4f,18>, // exposed and sheltered pairs, from -0.24 m in 6 cm bands
  dive:vec4f, // active, local water level, signed depth below surface, immersion
  diveGlass:vec4f, // residual film, seconds above water, entrained air, dry time
  clearJet:vec4f, valve:vec4f, nozzle:vec4f, jetCone:vec4f,
  relic:vec4f, // turquoise, amber, patina, burnished edges
  museum:vec4f, // carving strength, wet patina, raking light, ready layers
  slab:array<vec4f,6>,
  altarCut:vec4f, // engraving, line width, seal scale and pulse depth
  altarFinish:vec4f, // hue in turns, edge light, gold leaf and stone index
  lensPlane:vec4f, // optical centre and squared distance scale in full-film coordinates
  lensCurve:vec4f, // inverse bend, border fit, corner falloff (EV), graduated ND (EV)
  filterGlass:vec4f, // linear RGB transmission and polarizer strength
  filterAxis:vec4f, // world-space polarizer axis or graduated plate equation
  caldera:vec4f, // cooling distance, fissure width, inverse plate scale and heat pulse
  lavaFire:vec4f, // burning gas, flame height, sparks, ice around the falls
  moonRays:vec4f, // inverse width, softness and reach of the shafts, light past obstacles
  moonAir:vec4f, // light in mist, glow, ice ring, specular reflection
  moonTone:vec4f, // RGB multiplier on moonlight
  photoUV:vec4f, // film UV to pass UV, scale then bias
  sampling:vec4f, // output pixel pitch, samples, foliage pass, mirror mode (scene 0, fixed 1, screen -1, screen + forms -2)
  stability:vec4f, // spray, leaf edges, wet glints, contact shadows
  ingredientC:vec4f, ingredientD:vec4f, // added liquid RGB and material ID
  dose:vec4f, // final A, B, C and D shares, or all zero on the original A/B path
  realLand:vec4f, // landing line, suggested height in metres, shed mist, rising plume
  realMist:vec4f, // puffs, drop glow, two words of the feed over the last 12 s
  // The slower fall. Physics.z shapes the falls as drawn, this times the water in them.
  fallPace:vec4f, // the falling water's own seconds, the splash's flights, seconds in the air, their share of drawn ones
  fallBlocks:vec4f, // whole blocks of 512 in the seconds, the cycles, the water's own seconds and the splash's flights
  realBody:vec4f, // white water, trapped air, fold shading, strand growth
  realClump:vec4f, // open columns, falling clumps, clump size, surges
  surgeForm:vec4f, // surge size, surge pace, the water's clock in flights modulo 512
  surgeBeat:vec4f, // the same clock in spacings of the small and the large surges, whole and rest
  surgeSent:array<vec4f,8>, // sent by hand: place on the lip, flights since, size (0 ends the list), seed
  // The kind of surge. One with a time of its own puts its clock in the two above.
  surgeKind:vec4f, // place in the list of kinds, water left between, break-up, sway
  surgeSmall:vec4f, // small surges: flights between them, lanes and points per metre, depth in spacings
  surgeLarge:vec4f, // the same for large ones
  surgeFront:vec4f, // roundness, size of the points and of their teeth, steady speed
  surgeTail:vec4f, // spacings the trail lasts, how much less at the sides, softness of a front, and how narrow drifting dust is
  surgeLife:vec4f, // age of the first and the last, age at which all of it fades in, from and to
  surgeNeed:vec4f, // least heavy water for small and large ones, spacings to look down, edge
  waders:array<vec4f,9>, // deer in the pool: the middle of their fore and of their hind legs, all 0 after the last
  lakeCliff:vec4f, // stripes, width of the shallow shelf, seed of the beds, height of one
  stain:vec4f, // light the water takes out per metre, RGB, and light its clay turns back
  stainForm:vec4f, // share of stained water (0 for none), clear streaks, how far it has replaced the look of clean water, how much of it the pool keeps
  stormSky:vec4f, // cloud cover, fraction of sunlight blocked, wind travel and cloud evolution in noise cells
  redwoods:vec4f, // redwoods overhead: shade, fog per metre, sway, which grove
  treeLamps:array<vec4f,14>, // light of each Christmas tree: foot of the glow and its height, then color and how wide it is
  bankLight:vec4f, // sky occlusion strength, grid spacing, half a texel, edge fade width
  geometry:vec4f, // projected size multiplier (zero disables refinement), close detail, reserved
  weight:vec4f, // the clock of all that falls: its pace, how far it has come, and that over whole blocks of 512 and the blocks
  // Falls that boil in mid-air, all zero where none do. See boilUniforms in cascade.ts.
  boil:vec4f, // how much boils away, the flight at which it starts, at which the last is gone, size of the bank
  boilFeed:vec4f, // the river that made the fog, now and about two, five and nine seconds back
  boilRiver:array<vec4f,4>, // the river at the stations of discharge as if none had boiled away
  lipFlow:vec4f, // exposure, rock count, signed current, local foam
  lipStones:array<vec4f,12>, // pairs: lane, station, radii; height, crown xz, skew
  capillary:vec4f, // length in metres, tan(wall tilt/4), wave speed and strength at fresh impacts
  capillaryTrain:vec4f, // strength at the falls, cycle, wave number and viscous decay rate
  shroomCrown:vec4f, // height, rim curl, tilt, lobes
  shroomStem:vec4f, // width, bend, twist, foot
  shroomDye:vec4f, // hue shift, saturation, color spread, stem tint
  shroomPattern:vec4f, // rings, stripes, repeats, accent hue
  shroomDance:vec4f, // sway, breath, tempo, synchrony
  shroomFlow:vec4f, // spiral, pattern speed, hue speed, glow wave
  previousWater:mat4x4f,
  paths:vec4f, // frame stamp, pixel stride, survey side, bounce limit
  transport:vec4f, // volumetric sunlight, falling veil, focus rays, mirror scale
}
@group(0) @binding(0) var<uniform> g: Globals;
struct SprayDepth {
  low:vec3f, width:u32,
  high:vec3f, height:u32,
  depth:array<f32>,
}
@group(0) @binding(15) var<storage,read> sprayDepth:SprayDepth;
fn spraySlice(i:u32,w:u32,f:vec2f)->f32{
  let a=mix(sprayDepth.depth[i],sprayDepth.depth[i+1u],f.x);
  let b=mix(sprayDepth.depth[i+w],sprayDepth.depth[i+w+1u],f.x);
  return mix(a,b,f.y);
}
// Continue a receiver's sun ray to the plume boundary when it starts
// outside the volume. Interpolate optical depth before exponentiation.
fn sprayTransmission(p:vec3f)->f32{
  if(g.transport.x==0.||g.sun.y<=0.){return 1.;}
  let lo=sprayDepth.low;
  let hi=sprayDepth.high;
  let inv=1./select(g.sun.xyz,vec3f(.000001),abs(g.sun.xyz)<vec3f(.000001));
  let entry=min((lo-p)*inv,(hi-p)*inv);
  let t=max(0.,max(entry.x,max(entry.y,entry.z)));
  let uv=(p+t*g.sun.xyz-lo)/max(hi-lo,vec3f(.001));
  if(any(abs(uv-.5)>vec3f(.5001))){return 1.;}
  let w=sprayDepth.width;
  let h=sprayDepth.height;
  if(w<2u||h<2u){return 1.;}
  let dims=vec3f(vec3u(w,h,arrayLength(&sprayDepth.depth)/(w*h)));
  let q=clamp(uv*dims-.5,vec3f(0.),dims-1.);
  let cell=vec3u(min(q,dims-2.));
  let f=q-vec3f(cell);
  let i=cell.x+w*(cell.y+h*cell.z);
  let tau=mix(spraySlice(i,w,f.xy),spraySlice(i+w*h,w,f.xy),f.z);
  return exp(-min(4.,max(0.,tau)));
}
// The Lake cliff formation stands in open water, src/sim/lake-cliff.ts.
fn atLake()->bool{return g.style.w==14.;}
// The banks hold the power station, the pyramids, the bamboo or the altar. Any
// other bank is compiled with false here, see landParts() in land-parts.ts.
fn hasObjects()->bool{return true;}
@group(0) @binding(1) var grain: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var shadowDepth: texture_depth_2d;
@group(0) @binding(4) var shadowFilter: sampler_comparison;
@group(0) @binding(13) var<storage,read> floorField:array<vec4f>;
// (elevation, depth, unit-width discharge X and Z). Interpolate the
// same cell-centred field sampled for collisions by HardFloor.sample.
fn floorSample(p:vec2f)->vec4f {
  let n=i32(g.checkTone.y);
  let uv=(p-vec2f(0.,g.pool.y))/g.pool.x+.5;
  let q=clamp(uv*f32(n)-.5,vec2f(0.),vec2f(f32(n-1)));
  let cell=min(vec2i(q),vec2i(n-2));
  let index=cell.y*n+cell.x;
  let f=q-vec2f(cell);
  let a=mix(floorField[index],floorField[index+1],f.x);
  let b=mix(floorField[index+n],floorField[index+n+1],f.x);
  return mix(a,b,f.y);
}
fn floorLevel(p:vec2f)->f32 {
  let cell=floorSample(p);
  return cell.x+cell.y;
}
fn floorGradient(p:vec2f,water:f32)->vec2f {
  let dx=g.pool.x/g.checkTone.y;
  let d=vec2f(dx*.5,0.);
  let plane=vec2f(1.,water);
  let x=floorSample(p+d).xy-floorSample(p-d).xy;
  let z=floorSample(p+d.yx).xy-floorSample(p-d.yx).xy;
  return vec2f(dot(x,plane),dot(z,plane))/dx;
}
const PI = 3.14159265;
const CONSOLE = 5.;
const FANTASY = 6.;
const N64 = 9.;
const GUILD = 10.;
const PULSE = 11.;
const CARTOON = 13.;
const ANIME = 14.;
const OILS = 15.;
const VRML = 16.;
// How far a pattern has come, at so much a second of the scene. A pace that moves
// would send all of the past to another place, so pace-clocks.ts hands over what
// has to go on top, which is nothing while the setting rests.
const PACE_SWAY=0u; const PACE_GUSTS=1u; const PACE_ARMS=2u;
const PACE_GLOW=3u; const PACE_DEMO=4u; const PACE_MARBLING=5u; const PACE_BENDS=6u; const PACE_DRIPS=7u;
const PACE_DANCE=8u; const PACE_DRIFT=9u; const PACE_CYCLE=10u; const PACE_BAND=11u;
fn paceCome(pace:f32,clock:u32)->f32{return g.eye.w*pace+g.paceShifts[clock/4u][clock%4u];}
// Radius-based Bond and Weber numbers compare gravity and relative
// motion to surface pressure. Viscous resistance opposes the deformation.
// Saturating the fourth root keeps the display stable across six orders
// of magnitude of liquid viscosity. This is a shape closure, not CFD.
fn bubbleStrain(radius:f32,relative:f32)->f32{
  let r=max(1.e-5,radius);
  let sigma=max(1.e-9,g.thermal.z);
  let forcing=r*(abs(g.physics.x)*r+relative*relative)/sigma;
  let oh=g.thermal.w*inverseSqrt(sigma*r);
  let root=sqrt(sqrt(forcing));
  return root/(root+2.54+1.65*sqrt(oh));
}

fn syrupPhase(id:f32)->f32{return select(0.,1.,id==1.||id==15.||id==16.);}
// Green optical depth per reference cell. The red and blue bands
// approximate amber pigments. Maple transmission is independent of drag.
fn syrupTransmission(id:f32,path:f32)->vec3f{
  let maple=-log(max(.01,g.fallMotion.z));
  let depth=select(select(.19,.41,id==15.),maple/2.45,id==16.);
  return exp(-path*g.tint.w*depth*vec3f(.29,1.,3.94));
}
fn syrupPigment(id:f32,pigment:vec3f)->vec3f{
  if(id!=16.){return pigment;}
  let light=g.fallMotion.z;
  return vec3f(.045+light*1.14,.005+.54*light*light,.001+.043*light*light*light);
}
fn syrupLane(pitch:f32,travel:Fallen)->f32{
  let drift=g.syrup.w*(.142*sin(clockAngle(travel,7.2,1.9*pitch))+.061*sin(clockAngle(travel,16.1,-2.7*pitch)));
  return fract(.5+pitch+drift+.25*(1.+cos(PI*g.syrup.z)))-.5;
}
// Orbit grows near contact. Use the signed integrated flight phase for
// both the strand and the pool, avoiding a jump as temperature changes.
fn syrupBend(t:f32,seed:f32)->vec2f{
  let wave=sin(clockAngle(fallFlight(t),8.21,seed));
  let coil=clockAngle(clockScaled(fallFlight(0.),g.coiling.y,COILS),-2.*PI,seed)+31.*(1.-t);
  let radius=g.coiling.x*(.064+.19*(1.-g.syrup.x))*smoothstep(.86,.99,t);
  return g.sugar.w*(vec2f(.21,.12)*g.syrup.w*wave*t+radius*vec2f(cos(coil),sin(coil)));
}
fn isEffluent(id:f32)->bool{return id==13.||id==14.;}
const POLYGON = 17.;
fn modelView()->bool{return g.style.x==VRML||g.style.x==POLYGON;}
fn raster()->vec2f {
  let height=min(g.screen.y,g.game.x);
  return round(g.screen.xy*(height/g.screen.y));
}
fn lensDistance(uv:vec2f)->f32{
 return length((uv-g.timeLens.xy)*vec2f(g.screen.x/g.screen.y,1.))/max(g.timeLens.z,.00001);
}
fn lensMask(uv:vec2f)->f32{
 return 1.-smoothstep(1.-g.timeLens.w,1.,lensDistance(uv));
}
// Thin lens circle of confusion in sensor heights. The blur trim
// magnifies small circles for miniature shots. Close focus uses the
// real radius and an optional band approximating stacked focus planes.
fn focusRadius(depth:f32,y:f32)->f32{
  let close=g.closeFocus.x;
  let f=g.iris.w;
  let minFocus=mix(.5,max(.071,(f+1.)*.001),close);
  let focus=max(minFocus,g.lens.x+(y-.5)*g.iris.z);
  let coc=max(0.,abs(depth-focus)-g.closeFocus.y*close)/max(.07,depth);
  let diameter=f*f*coc/(g.lensKit.x*max(1.,1000.*focus-f)*g.frost.w);
  return min(.064,g.lens.y*diameter*mix(15.,.5,close));
}
fn sat(x:f32)->f32 { return clamp(x,0.,1.); }
// Share the long waves with the wet stone shader. The first component
// is displacement, so the compiler can drop the slopes on the rock pass.
fn swell(p:vec2f,d:vec2f,f:f32,turn:f32)->vec3f {
  let modulation=dot(p,d.yx)*1.8+g.eye.w*0.72;
  let angle=(f*dot(p,d)+g.math.y+g.math.w*sin(modulation))*g.cycle.x-turn;
  let derivative=f*d+g.math.w*1.8*cos(modulation)*d.yx;
  return vec3f(sin(angle),cos(angle)*derivative*g.cycle.x);
}
// Free surface and its analytic world-space slopes. The same surface is
// used at the wet line on stone, through the caustic pass and at contacts.
fn poolStage()->f32{return g.orrery.w+g.flood.x;}
// Directions only flip Y. Points and the reflected eye also translate
// by twice the moving plane height. The ordinary pass stays in world space.
fn scenePoint(p:vec3f)->vec3f{
  return vec3f(p.x,p.y*(1.-2.*g.detail.z)+2.*g.detail.z*poolStage(),p.z);
}
fn mirrorEye()->vec3f{
  return vec3f(g.eye.x,2.*poolStage()-g.eye.y,g.eye.z);
}
fn whirlSurface(p:vec2f)->vec3f{
  // This offset also reaches the wet shoreline and floating props.
  if(g.whirl.w==0.){return vec3f(poolStage(),0.,0.);}
  let q=(p-g.whirl.xy)/g.whirl.z;
  let h=g.funnel.x*exp(-dot(q,q));
  return vec3f(poolStage()-h,2.*h*q/g.whirl.z);
}
fn poolSwell(p:vec2f)->vec3f {
  let a=0.043*swell(p,vec2f(0.48,0.88),g.math.x,g.swellTurns.x)
        +0.022*swell(p,vec2f(-0.87,0.49),3.65,g.swellTurns.y)
        +0.018*g.math.z*swell(p,vec2f(0.48,0.88),2.*g.math.x,g.swellTurns.z)
        +0.012*swell(p,vec2f(-0.36,0.93),7.8,g.swellTurns.w);
  return a*g.surface.z/(1.+g.fluid.y*.61);
}
fn openWater()->f32 {
  return ingredientShare(0.)*(1.-smoothstep(.04,.94,g.ice.x));
}
// Extra light transport on clean, moving water in Ultra photorealistic.
// A partial ice cover or liquid blend gradually takes the effect away.
fn cascadeDetail()->f32{
  if(g.style.x!=4.||g.post.w<1.||g.stainForm.x>0.){return 0.;}
  return openWater()*(1.-whiteIce())*sat(5.*abs(g.cascadePhase.z));
}
// Scenes that leave Real falls at zero draw the falls with this off, so that
// they do not pay for it.
override realFalls:bool=true;
override surges:bool=true; // the same for scenes without surges
override surgeKinds:bool=true; // and for surges that are tongues as they come
// Water that starts to freeze soon stops falling in clumps and foam, so ice
// keeps its own look.
fn whiteIce()->f32{return smoothstep(0.,.3,g.ice.x);}
// How far the white water light replaces the older one: running water in the
// photographic looks. Stylised looks keep their own.
fn whiteLight()->f32{
  let photo=g.style.x==3.||g.style.x==4.;
  return select(0.,g.realBody.x*(1.-whiteIce()),photo&&realFalls);
}
// White water returns every colour alike. The cyan of the day sky and the
// orange of a low sun are far stronger here than in real ones, so foam lit
// by them takes only a part. At night the colour carries the mood.
fn paleLight(c:vec3f)->vec3f{
  let night=g.scene.y>1.5;
  return mix(vec3f(dot(c,vec3f(.2126,.7152,.0722))),c,select(.3,.65,night));
}
// Liquid methane also makes a bow. Keep this optical fraction separate
// from the water-specific foam, spray force and ice simulation.
fn bowFluid()->f32 {
  return (ingredientShare(0.)+ingredientShare(9.))*(1.-smoothstep(.04,.94,g.ice.x));
}
fn hash(x:f32)->f32 {
  var p=fract(vec3f(x)*vec3f(0.1031,0.1030,0.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
fn noise(p:vec2f)->f32 {
  return textureSampleLevel(grain,linear,p/512.,0.).r;
}
fn fbm(p:vec2f)->f32 {
  return 0.51*noise(p)+0.26*noise(p*2.07)+0.14*noise(p*4.19)+0.065*noise(p*8.32)+0.025*noise(p*16.4);
}
// A common plant clock keeps roots, fronds and contact shadows in phase.
// Scatter changes the start, while the last shoot still finishes at 100%.
fn plantProgress(p:vec3f,seed:f32)->f32{
  if(g.season.x>=1.){return 1.;}
  if(g.season.x<=0.){return 0.;}
  let width=min(.89,.62*g.season.y+.61*abs(g.season.z));
  let edge=smoothstep(.4,14.,length(p.xz-vec2f(0.,2.)));
  let phase=select(1.-edge,edge,g.season.z>=0.);
  let weight=g.season.y+abs(g.season.z);
  let lag=width*(g.season.y*hash(seed)+abs(g.season.z)*phase)/max(.0001,weight);
  return smoothstep(lag,lag+1.-width,g.season.x);
}
fn skyTint()->vec3f {
  var tint=vec3f(0.65,0.9,1.0);
  if (g.scene.y==1.) {tint=vec3f(0.92,0.73,0.66);}
  if (g.scene.y==2.) {tint=vec3f(0.21,0.4,0.75);}
  if (g.scene.y==3.) {tint=vec3f(0.66,0.24,0.99);}
  if(g.orrery.x>0.){
    let twilight=smoothstep(-.18,.09,g.sun.y);
    tint*=mix(vec3f(.025,.05,.12),vec3f(1.),twilight*(.075+.925*g.orrery.z));
  }
  // The cloud deck cuts the direct beam more than diffuse skylight.
  tint*=mix(vec3f(1.),vec3f(.69,.78,.91),g.stormSky.y);
  return canopyTint(tint);
}
fn solarColor()->vec3f {
  if(g.orrery.x>0.&&g.scene.y==0.){return mix(vec3f(6.,1.94,.46),vec3f(6.4,5.43,3.67),smoothstep(-.05,.28,g.sun.y));}
  if (g.scene.y==1.) {return vec3f(6.,2.3,0.7);}
  if (g.scene.y==2.) {return vec3f(0.68,1.24,2.2);}
  if (g.scene.y==3.) {return vec3f(1.9,0.65,3.75);}
  return vec3f(6.4,5.43,3.67);
}
fn boltTint()->vec3f{return mix(vec3f(1.,.65,.41),vec3f(.39,.63,1.),g.arcs.z);}
fn lightColor()->vec3f {
  return solarColor()*g.droplet.w+boltTint()*g.flash.x*(.83+1.75*g.flash.w);
}
fn satelliteTint(body:vec4f)->vec3f{
 let warm=body.w==0.||body.w==2.||(body.w>=6.&&body.w<=10.);
 return select(vec3f(.53,.74,1.),vec3f(1.,.65,.37),warm);
}
fn moonTint()->vec3f{return satelliteTint(g.moon)*g.moonTone.rgb;}
fn satelliteLight(body:vec4f,tint:vec3f,power:f32,glint:f32,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 if(power==0.){return vec3f(0.);}
 let d=vec3f(sin(body.y)*cos(body.z),sin(body.z),-cos(body.y)*cos(body.z));
 return tint*power*(c*sat(dot(n,d))+pow(sat(dot(n,normalize(v+d))),mix(118.,6.,rough))*((1.-rough)*glint));
}
// A finite orange source at the hearth and a smaller, hotter source at
// the die. Evaluate the same emitters on stone, metal and the water plane.
fn forgeSpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
  var sum=vec3f(0.);
  for(var i=0;i<2;i++){
    let die=i==1;
    let source=select(g.forgeMouth,g.forgeDie,die);
    let size=source.w;
    if(size<=0.){continue;}
    let d=(warp(source.xyz)-p)/size;
    let d2=max(.001,dot(d,d));
    if(d2>32.){continue;}
    let r=select(.58,.28,die);
    let power=select(9.3*g.forgeHeat.x,1.71*g.forgeFeed.w,die);
    let l=d*inverseSqrt(d2);
    let half=normalize(l+v+vec3f(.0,.00001,.0));
    let spread=sat(rough+r*.29*inverseSqrt(d2));
    let gloss=pow(sat(dot(n,half)),mix(151.,5.,spread));
    let spec=(1.-rough)*gloss*(.19+.63*pow(1.-sat(dot(v,n)),4.));
    let hot=mix(vec3f(1.,.114,.012),vec3f(1.,.323,.049),sat(power*.079));
    let falloff=power*(1.-smoothstep(12.,32.,d2))/(r*r+d2);
    sum+=hot*falloff*(c*(.077+sat(dot(n,l)))+spec);
  }
  return sum;
}
// Closest point of a luminous strip to a target. At length zero
// all consumers reduce to the original point source exactly.
fn lampVector(id:u32,p:vec3f)->vec3f{
 let center=g.lamps[id*3u].xyz-p;
 let axis=g.lampAxis[id].xyz;
 return center-axis*clamp(dot(center,axis)/max(1e-8,dot(axis,axis)),-1.,1.);
}
// The plain opening has none of these additional light sources.
fn otherLights()->bool{return true;}
fn rig(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 var light=c*vec3f(.41,.57,1.)*g.ambient.w*(.6+.4*n.y);
 light+=satelliteLight(g.moon,moonTint(),g.bounce.x,g.moonAir.w,n,v,c,rough)+satelliteLight(g.planet,satelliteTint(g.planet),g.bounce.y,1.,n,v,c,rough);
 if(otherLights()){
   light+=shardSpill(p,n,v,c,rough);
   light+=foundrySpill(p,n,v,c,rough);
   light+=hallSpill(p,n,v,c,rough);
   light+=companionSpill(n,v,c,rough);
   light+=machineSpill(p,n,v,c,rough);
   if(g.forgeBase.w>0.){light+=forgeSpill(p,n,v,c,rough);}
 }
 if(g.lamps[0].w+g.lamps[3].w+g.lamps[6].w<=0.){return light;}
 for(var j=0u;j<3u;j++){
   let src=g.lamps[j*3u];
   if(src.w<=0.){continue;}
   let aim=g.lamps[j*3u+1u];
   let style=g.lamps[j*3u+2u];
   let diff=lampVector(j,p);
   let d2=max(.0001,dot(diff,diff));
   let l=diff*inverseSqrt(d2);
   let cone=select(smoothstep(aim.w,aim.w+(1.-aim.w)*style.w,dot(aim.xyz,-l)),1.,aim.w<-.99999);
   let tint=g.lampWhite[j].rgb;
   let spec=pow(sat(dot(n,normalize(l+v))),mix(172.,4.,sat(rough+style.z*.32*inverseSqrt(d2))));
   let fres=.045+.955*pow(1.-sat(dot(n,v)),5.);
   let diffuse=sat(dot(n,l));
   light+=tint*cone*src.w/(d2+style.z*style.z)*(c*(.045+diffuse)+(.15+fres)*spec*(1.-rough));
 }
 return light;
}
fn strike(p:vec3f,n:vec3f,v:vec3f,c:vec3f)->vec3f{
 if(g.flash.x<.001){return vec3f(0.);}
 let delta=vec3f(g.arcs.x,clamp(p.y+.8,.4,9.),.5-p.y*.44)-p;
 let h=normalize(delta);
 return g.flash.x*boltTint()*(c*(.17+sat(dot(n,h)))+.62*pow(sat(dot(n,normalize(h+v))),48.))*19./(1.46+dot(delta,delta));
}
fn slickFilm(thickness:f32,cosine:f32)->vec3f{
 // Snell's law gives the two-pass optical path through the film. Only
 // the air \u2192 oil interface reverses phase for a film on water.
 let optical=2.*thickness*sqrt(max(0.,g.fluid.w*g.fluid.w+cosine*cosine-1.));
 let phase=2.*PI*optical/vec3f(640.,545.,453.);
 // Average over finite sensor bands with a Gaussian coherence envelope.
 // Fringes fade toward neutral at high orders and grazing angles.
 let sigma=phase*vec3f(.055,.048,.043);
 return .5-.5*cos(phase)*exp(-.5*sigma*sigma)*smoothstep(.02,.28,cosine);
}
fn arrivalFlow(travel:f32)->f32{
  let u=sat(travel)*15.;
  let i=u32(u);
  let j=min(15u,i+1u);
  let flow=mix(g.discharge[i/4u][i%4u],g.discharge[j/4u][j%4u],fract(u));
  return mix(g.fluid.x,flow,g.fallMotion.x);
}
// Velocity of a material point on the ballistic sheet. Reuse at the pool
// seam so a speed mask doesn't cut off just above the foam.
fn sheetSpeed(travel:f32,height:f32)->f32{
  let span=(1.48+.75*sqrt(max(0.,arrivalFlow(travel))/10.5))*g.cascade.z;
  return length(vec2f(span,2.*height*travel))*abs(g.cascadePhase.z)/g.physics.z;
}

// The clocks of the falls, see fall-clock.wgsl. Only the functions from here to
// splashFlight may read them.
// A layer whose pace a setting can change. The setting times a clock that has
// run for days is another place in the pattern at the smallest move of the
// setting, so layer-clocks.ts adds up how far each layer has come. What it hands
// over goes on top of this product, and is nothing while the setting rests.
const MESH=0u; const MESH_FOLDS=1u; const MESH_BENDS=2u; const MESH_WAVE=3u;
const SHEET=4u; const GAS=5u; const CRUST=6u; const GRIT=7u; const COILS=8u;
const MELT_CLUMPS=9u; const MELT_CRUST=10u;
const RINGS=11u; const LAVA_CRAWL=12u; const LAKE=13u;
fn clockScaled(f:Fallen,rate:f32,layer:u32)->Fallen{
  let pair=g.layerShifts[layer/2u];
  let shift=select(pair.xy,pair.zw,(layer&1u)==1u);
  return Fallen(f.over*rate+f.marks*shift.x,f.marks,shift.y);
}
// How far the crust on a pool of lava has come.
fn lavaDrift(by:f32)->vec2f{return vec2f(.032,.16)*clockWhole(clockScaled(sceneSeconds(by),g.cascade.x,LAVA_CRAWL));}
// The patterns that every pixel of the sheet looks up. The processor hands over how
// far each has come, in cells of its noise and with whole rounds left out, so that
// a pixel only adds it to a place that counts from the lip. See layer-clocks.ts.
const SWIRL=0u; const STRANDS=1u; const FINE=2u; const LUMPS=3u; const STRIAE=4u; const WISPS=5u;
const FRONT=6u; const TURBULENCE=7u; const BUBBLES=8u;
const FACE=9u; const POCKETS=10u; const FILAMENTS=11u; const GRANULES=12u; const AIR_CELLS=13u; const NEEDLES=14u;
const EDDIES=15u; const COMB=16u; const RIDGE=17u; const RIDGE_CURL=18u; const BEADING=19u; const BRAIDS=20u;
const DRIFTS=21u; const COLUMN=22u; const COLUMN_EDGES=23u; const LANES=24u; const LANE_THREADS=25u; const FRAYS=26u; const BUNDLES=27u;
const LARGE_CLUMPS=28u; const SMALL_CLUMPS=29u;
fn carried(p:vec2f,pattern:u32)->vec2f{return vec2f(p.x,p.y+g.patterns[pattern/4u][pattern%4u]);}
fn layerScaled(p:FallCells,by:f32,layer:u32)->FallCells{return FallCells(p.x*by,clockScaled(p.y,by,layer));}
// The clock of the streaks in the sheet, from that of water and that of syrup.
fn sheetClock(water:Fallen,syrup:Fallen,layer:u32)->Fallen{return clockScaled(clockMixed(water,syrup),1.,layer);}
fn clockMixed(water:Fallen,syrup:Fallen)->Fallen{return Fallen(mix(water.over,1.61*syrup.over,g.sugar.w),1.,0.);}

// When the water left the lip that is this many flights from it now.
fn fallFlight(lane:f32)->Fallen{return Fallen(lane-g.cascadePhase.y,1.,-g.fallBlocks.y);}
// The same for a bead of liquid metal, which can be behind the water.
fn beadFlight(lane:f32)->Fallen{return Fallen(lane-g.metalClock.x,1.,-g.metalBlocks.x);}
fn beadSeconds(by:f32)->Fallen{return Fallen(by-g.metalClock.z,1.,-g.metalBlocks.y);}
// The seconds of the falls, for the pulses at the lip.
fn fallSeconds(by:f32)->Fallen{return Fallen(g.cascadePhase.x+by,1.,g.fallBlocks.x);}
// The same without whole rounds of ten blocks, for a slide. All its patterns
// have paces with one decimal, so they come round again with every ten.
fn slideSeconds()->f32{return g.cascadePhase.x+512.*(g.fallBlocks.x-10.*round(g.fallBlocks.x*.1));}
// The falling sheet carries seconds since the release, less those over whole
// blocks. From them its flights from the lip.
fn releaseSeconds(lane:f32)->f32{return lane*g.fallPace.z-g.cascadePhase.x;}
fn releaseLane(release:f32)->f32{return (release+g.cascadePhase.x)/g.fallPace.z;}
// The clock that the folds in the sheet count in, from the time to release
// that the pulses use. They stay as long as drawn when the fall takes longer.
fn foldClock(release:f32)->Fallen{
  let lane=releaseLane(release);
  return Fallen(release+lane*(g.physics.z-g.fallPace.z)+(g.cascadePhase.x-g.metalClock.z),1.,-g.metalBlocks.y);
}
// The seconds of the falling water on its own, which takes longer when it is tall.
fn waterSeconds(by:f32)->Fallen{return Fallen(by-g.fallPace.x,1.,-g.fallBlocks.z);}
// The flights of the splash, which keeps its speed.
fn splashClock(by:f32)->Fallen{return Fallen(g.fallPace.y+by,1.,g.fallBlocks.w);}
fn splashFlight(lane:f32)->Fallen{return Fallen(lane-g.fallPace.y,1.,-g.fallBlocks.w);}
// The time of the scene, which nothing slows or turns back.
fn sceneSeconds(by:f32)->Fallen{return Fallen(g.metalBlocks.z+by,1.,g.metalBlocks.w);}
// What falls keeps its path under any gravity and only takes longer or less long
// over it, by the root. The speed at which falling water throws up a splash goes
// with the root too. So splashes, drips and films are drawn as on Earth, by a clock
// with this pace, and all of them land. At 9.81 it is the time of the scene.
// Anything a wind or a flow moves meanwhile needs seconds of the scene: divide by
// the pace. A speed in metres per second is the drawn one times the pace.
fn weightPace()->f32{return g.weight.x;}
fn weightTime()->f32{return g.weight.y;}
fn weightSeconds(by:f32)->Fallen{return Fallen(g.weight.z+by,1.,g.weight.w);}
fn fallNoise(p:FallCells)->f32{return noise(fallAt(p));}
fn fallFbm(p:FallCells)->f32{
  return 0.51*fallNoise(p)+0.26*fallNoise(fallScaled(p,vec2f(2.07)))+0.14*fallNoise(fallScaled(p,vec2f(4.19)))
    +0.065*fallNoise(fallScaled(p,vec2f(8.32)))+0.025*fallNoise(fallScaled(p,vec2f(16.4)));
}

fn driftNoise(p:DriftCells)->f32{return noise(driftAt(p));}

// What the river sends this many seconds from now, and what it sent when this
// water left the lip. Any pixel may ask, so the processor takes the whole blocks of
// these seconds in rounds of the pulse and of the valve, see pulsePlaces in cascade.ts.
fn flowPulse(later:f32)->f32{return riverPulse(g.cascadePhase.x+later);}
// Keep the pressure band under the original sheet. The last station of
// the whole river is zero on ordinary falls. Use arrivalFlow for power.
fn landingSpeed()->f32{
  let whole=max(arrivalFlow(1.),g.boilRiver[3].w);
  return sqrt(max(0.,whole*flowPulse(-g.fallPace.z)/10.5));
}
fn releasePulse(release:f32)->f32{return riverPulse(-release);}
// Seconds of the scene, which run on when the falls stand still.
fn sceneAhead()->f32{return g.metalBlocks.z-g.cascadePhase.x+512.*(g.metalBlocks.w-g.fallBlocks.x);}
fn riverPulse(t:f32)->f32{
  let length=g.timing.x+g.timing.y+g.timing.z;
  let u=fract(t/length+g.pulsePlaces.x)*length;
  let k=min(u/g.timing.x,(length-u)/g.timing.z);
  let pulse=mix(1.,smoothstep(0.,1.,k),g.timing.w);
  if(g.valve.x<=0.){return pulse;}
  // Symmetric about zero. Delay a cohort at its departure time, including
  // the negative time convention used by the falling sheet.
  let x=t*g.valve.y;
  let a=x+g.pulsePlaces.y+g.valve.w*(.183*sin(1.17*x+g.pulsePlaces.z)+.136*sin(3.09*x+g.pulsePlaces.w));
  let duty=g.valve.z;
  let edge=min(.046,.48*min(duty,1.-duty));
  return pulse*(1.-g.valve.x*smoothstep(-edge,edge,abs(a-floor(a+.5))-.5*duty));
}
// Wien approximation at 650, 550 and 450 nm, normalized to red.
// Keeping radiance separate lets the camera meter the incandescent core.
fn glowColor(kelvin:f32)->vec3f {
  let inv=1./max(500.,kelvin);
  return vec3f(1.,2.30544*exp(-4024.55*inv),6.28788*exp(-9837.79*inv));
}
// A dry inner ring and softened snow line follow the surviving fire.
fn unmelted(p:vec3f)->f32 {
 if(g.smoke.w<=0.){return 1.;}
 let r=length(p-warp(g.pit.xyz));
 let width=.76+.16*g.fire.y+.34*g.combustion.x;
 return mix(1.,smoothstep(.45*width,1.39*width,r),g.smoke.w);
}
fn flicker()->f32 {
  let clock=g.gasPhase.y;
  let pulse=.114*sin(clock*4.21)+.066*sin(clock*8.73+1.2);
  let fuel=.29*(noise(vec2f(clock*4.7,17.))-.5);
  return 1.+g.fire.w*(pulse+fuel);
}
// Local crosswind and buoyant rise compete. The same bounded shear is
// used by the volume, the surface lights and the CPU water hit test.
fn fireBend(h:f32)->f32 {
  let speed=g.combustion.y*sqrt(g.physics.x*h);
  return .72*h*tanh(.85*g.fireFlow.x/max(.45,speed));
}
// Linear-light tinting keeps the original detail and dynamic range.
fn gradeTarget(c:vec3f,grade:vec4f)->vec3f{
 if(grade.w<=0.){return c;}
 let light=dot(c,vec3f(.2126,.7152,.0722));
 let painted=grade.rgb*(.018+light*2.4)+c*.07;
 return mix(c,painted,grade.w);
}
// Christmas trees glow over their whole height. The nearest part of the glow
// lights what is around them for a few meters, and smooth things mirror all of it.
fn treeLight(p:vec3f,n:vec3f,view:vec3f,albedo:vec3f,rough:f32)->vec3f {
  let ray=reflect(-view,n);
  let level=dot(ray.xz,ray.xz)+1e-5;
  let mirror=(1.-rough)*(1.-rough)*(.05+.95*pow(1.-sat(dot(n,view)),5.));
  // Light goes into clear water and glass and mostly stays there.
  let paint=albedo*(.2+.8*smoothstep(.12,.4,rough));
  var sum=vec3f(0.);
  for(var i=0u;i<7u;i++){
    let foot=g.treeLamps[2u*i];
    if(foot.w<=0.){break;}
    let lamp=g.treeLamps[2u*i+1u];
    let d=warp(vec3f(foot.x,clamp(p.y+.8*lamp.w,foot.y,foot.y+foot.w),foot.z))-p;
    let far=length(d);
    let gap=max(0.,far-lamp.w);
    let near=1./((.4+gap*gap)*(1.+.08*gap*gap));
    // How high the mirrored ray passes the tree, and how far beside its middle.
    let along=max(0.,dot(d.xz,ray.xz))/level;
    let up=(p.y+ray.y*along-foot.y)/foot.w;
    let miss=distance(d.xz,ray.xz*along)/(lamp.w*max(.3,1.3-up)+.5*rough*far);
    let image=exp(-2.5*miss*miss)*smoothstep(-.35,.05,up)*smoothstep(1.3,.7,up);
    sum+=lamp.rgb*(paint*near*(.1+.9*sat(.25+.75*dot(n,d)/max(.001,far)))+mirror*image*2.4/foot.w);
  }
  // The brighter the day, the less of it the eye sees.
  return sum/(1.+.16*max(0.,solarColor().g*g.droplet.w-1.3));
}
fn fireLight(p:vec3f,n:vec3f,view:vec3f,albedo:vec3f,rough:f32)->vec3f {
  let glow=hearthLight(p,n,view,albedo,rough);
  if(dot(g.treeLamps[1].rgb,vec3f(1.))<=0.){return glow;}
  return glow+treeLight(p,n,view,albedo,rough);
}
fn hearthLight(p:vec3f,n:vec3f,view:vec3f,albedo:vec3f,rough:f32)->vec3f {
  if(g.fire.x==0. && g.stick.w<.01){return vec3f(0.);}
  let h=g.fire.y*max(.03,g.smoke.w);
  let speed=g.combustion.y*sqrt(g.physics.x*h);
  let lean=fireBend(h);
  let radius=g.fireLamp.y;
  let clock=g.gasPhase.x;
  let pulse=flicker();
  let gas=glowColor(g.fire.z*(1.+.38*g.fireHeat.x-.56*g.fireHeat.y));
  let chroma=mix(gas,vec3f(.12,.42,1.),.92*smoothstep(1.,6.,g.fireHeat.z));
  let coal=glowColor(g.fireLamp.w);
  // Two finite-radius emitters sample the hot bed and the rising gases.
  // The hand-held stick is an independent emitter even away from the pit.
  var result=vec3f(0.);
  for(var i=0;i<3;i++){
    let stick=i==2;
    if((stick&&g.stick.w<.01)||(!stick&&g.fire.x==0.)){continue;}
    let top=i==1;
    let lift=select(.16,.56,top);
    let wander=g.combustion.x*g.combustion.z*lift;
    let shift=vec3f(lean*lift+.29*wander*sin(clock*3.1),h*lift*pulse,.31*wander*cos(clock*4.45));
    let lamp=select(g.pit.xyz+shift,g.stick.xyz+vec3f(0.,.09*g.stick.w,0.),stick);
    let d=warp(lamp)-p;
    let distance2=max(1e-6,dot(d,d));
    let dir=d*inverseSqrt(distance2);
    let area=select(radius,.16,stick);
    let weight=select(g.fireLamp.z,1.-g.fireLamp.z,top);
    let flux=select(g.fire.x*weight*6.5,g.stick.w*g.stick.w*.31,stick);
    let falloff=flux*pulse/(distance2+area*area);
    let halfDir=normalize(dir+view+vec3f(0.,.00001,0.));
    let nl=sat(dot(n,dir));
    let spread=sat(rough+area*.28*inverseSqrt(distance2));
    let spec=pow(sat(dot(n,halfDir)),mix(147.,4.,spread));
    let fresnel=.045+.955*pow(1.-sat(dot(view,halfDir)),5.);
    let reflection=(1.-rough)*spec*(.28+2.1*fresnel)*(.32+.68*nl);
    let light=select(coal,chroma,top||stick);
    result+=light*falloff*(albedo*(.072+nl)+reflection);
  }
  return gradeTarget(result,g.fireGrade);
}
fn guildPaint(c:vec3f,p:vec3f,plant:bool)->vec3f{
 let moss=smoothstep(.001,.042,c.g-c.r);
 var paint=c*mix(vec3f(1.),vec3f(.88,.4+.74*g.guild.z,.7),moss);
 if(!plant){
   let seam=abs(noise(p.xz*2.+p.y*2.7)-.45);
   paint+=vec3f(.31,.155,.032)*g.guild.w*(1.-smoothstep(.01,.055,seam))*(1.-moss);
 }
 return paint;
}
fn waterPaint(source:vec3f)->vec3f{
 let c=gradeTarget(source,g.waterGrade);
 if(g.style.x!=GUILD){return c;}
 let value=dot(c,vec3f(.21,.72,.07));
 let azure=mix(vec3f(.018,.18,.23),vec3f(.69,1.,.91),sat(value));
 return mix(c,azure*(.42+value),g.realm.z);
}
fn airDensity(forward:f32)->f32{
  let snow=select(0.,g.storm.y*.021,g.storm.x==6.);
  let shower=g.stormSky.x*g.storm.y*select(.012,.018,g.storm.x>=5.);
  return (.002+.010*g.optics.w+snow+shower)*(1.+.95*forward);
}
fn atmospheric(p:vec3f,inputColor:vec3f)->vec3f {
  var c=inputColor;
  if(g.style.x==PULSE){
    let a=p.xz+vec2f(.72,1.03);
    let time=g.eye.w*g.beat.x*2.*PI;
    let phase=(length(a)+p.y*.74)*2.*PI/g.beat.y-time+
      g.spectrum.w*atan2(a.y,a.x)+g.beat.z*sin(1.7*p.x+p.z*1.19+time*.6+p.y);
    let crest=.5+.5*cos(phase);
    let rgb=.5+.5*cos(g.spectrum.x+g.spectrum.y*(3.4*crest+1.5*sin(phase*.5))+vec3f(0.,-2.094,2.094));
    let lightness=dot(c,vec3f(.21,.72,.07));
    c=mix(c,rgb*(.06+lightness*1.6)+c*.2+rgb*g.beat.w*pow(crest,7.),g.spectrum.z);
  }
  if(any(g.finish.xyz!=vec3f(0.,1.,1.))){
    let n=vec3f(.57735027);
    let axis=n*dot(n,c);
    c=axis+g.finish.y*((c-axis)*cos(g.finish.x)+cross(n,c)*sin(g.finish.x));
    c=.18*pow(max(c,vec3f(0.))/.18,vec3f(g.finish.z));
  }
  let v=p-g.eye.xyz;
  let d=length(v);
  if(g.hall.x>0.&&g.ballast.z>0.){
    let fluorescent=g.hallAir.rgb;
    let glass=fluorescent*(.095+g.tubes.x*.124)*g.tubeSpread.w+skyTint()*.079;
    c=mix(c,glass,1.-exp(-g.ballast.z*max(0.,d-3.4)*.083));
  }
  let forward=pow(sat(dot(normalize(v),g.sun.xyz)),5.);
  let haze=skyTint()*0.46+lightColor()*(forward*0.092+0.004);
  let density=airDensity(forward);
  let fog=1.-exp(-max(0.,d-7.)*density*g.air.w);
  if(g.style.x==GUILD||g.style.x==N64){
    let fogGain=select(g.video.x,g.realm.y,g.style.x==GUILD);
    let farHaze=mix(vec3f(.23,.36,.51),haze,.53);
    return mix(c,farHaze,1.-exp(-fogGain*.029*max(0.,d-8.)-fog*.67));
  }
  if(g.style.x==FANTASY){
    let bank=exp(-max(0.,p.y-.25)*.46);
    let mist=1.-exp(-g.game.w*(bank*.024+.009)*max(0.,d-3.));
    let scatter=mix(vec3f(.105,.149,.158),vec3f(.82,.48,.12),forward*.9);
    return mix(mix(c,haze,fog*.53),scatter,mist);
  }
  return mix(c,haze,fog);
}
@group(0) @binding(8) var milkyWay:texture_2d<f32>;
@group(0) @binding(7) var rockMaps:texture_2d_array<f32>;
fn material(uv:vec2f,id:i32,lod:f32)->vec4f{
 let ready=(u32(g.materials.x)&(1u<<u32(id)))!=0u;
 let level=max(lod,select(3.,0.,ready))-f32(12u-textureNumLevels(rockMaps));
 if(g.style.x==N64&&id<10){
   // Two triangles per texel cell. Sample just the three corners surrounding the point.
   let grid=g.cartridge.x;
   let cell=uv*grid-.5;
   let f=fract(cell);
   let upper=f.x+f.y>1.;
   let weights=select(f,1.-f,upper);
   let stride=select(1.,-1.,upper)/grid;
   let origin=(floor(cell)+select(.5,1.5,upper))/grid;
   let mip=max(level,log2(f32(textureDimensions(rockMaps).x)/grid));
   let a=textureSampleLevel(rockMaps,linear,origin,id,mip);
   let b=textureSampleLevel(rockMaps,linear,origin+vec2f(stride,0.),id,mip);
   let c=textureSampleLevel(rockMaps,linear,origin+vec2f(0.,stride),id,mip);
   let nearest=select(select(a,b,weights.x>.5),c,weights.y>.5);
   return mix(nearest,a+(b-a)*weights.x+(c-a)*weights.y,g.cartridge.y);
 }
 return textureSampleLevel(rockMaps,linear,uv,id,max(level,0.));
}
fn ridges(pos:vec2f)->f32{
  if(g.fractal.x<.001){return .5;}
  var p=pos*g.fractal.y+vec2f(g.eye.w*g.fractal.z);
  var amp=.54;
  var sum=0.;
  for(var i=0;i<i32(g.fractal.w);i++){
    let r=1.-abs(2.*noise(p)-1.);
    sum+=amp*r*r;
    p=vec2f(1.65*p.x-1.25*p.y,1.25*p.x+1.65*p.y)+vec2f(r*1.1,8.1);
    amp*=.49;
  }
  return sum;
}
// Lava travels in material coordinates. Keep the thermal gradient in
// channel space so the plates darken as they pass the cooling front.
fn meltPulse(run:f32)->f32{
  return g.caldera.w*sin(1.93*g.eye.w-6.1*run);
}
fn meltRadiance(heat:f32)->vec3f{
  let h=sat(heat);
  return g.river.z*vec3f(4.8*pow(h,3.1),1.2*pow(h,6.7),.105*pow(h,13.));
}
fn lavaBead(seed:f32, rim:f32, run:f32)->vec3f{
  let cool=smoothstep(-.38,.27,run-g.caldera.x);
  let core=.86+.18*fract(59.4*seed)-.25*cool*g.river.w+.15*meltPulse(run);
  return meltRadiance(core-.39*rim*g.river.w)+vec3f(.046,.017,.012);
}
// The travelling crust at one point: its plates, seams and heat. Flames
// read the same field, so they stand on the seams the surface shows.
struct LavaCrust {
  heat:f32, liquid:f32, skin:f32, fine:f32, raft:f32,
  dist:f32, // to the nearest seam, in plates
}
fn lavaCrust(p:vec2f,run:f32,aa:f32)->LavaCrust{
  // Large folds travel with the lava. Shearing the plate coordinates
  // breaks up the repeated pentagons without another Voronoi pass.
  let curl=vec2f(fbm(p*1.11),fbm(p*.89+5.33))-.5;
  let flow=vec2f(noise(p*.53+7.4),noise(p*.41-32.1))-.5;
  let q=p+1.41*curl+.87*flow;
  let fine=mix(fbm(p*12.+curl*2.),.5,smoothstep(.008,.14,aa));
  return crustOf(q,211.*(floor(q.y)+vec3f(-1.,0.,1.)),curl,flow,fine,noise(q*4.14+curl*1.24),run,aa);
}
// The same crust on the falls, where a clock moves it. The rows of plates come
// round with the noise, or all plates would change with every block. They are
// ready before the loop: worked out in it, they make the whole shader of the pool
// half as slow again, lava or not.
fn fallingCrust(p:FallCells,run:f32,aa:f32)->LavaCrust{
  let curl=vec2f(fallFbm(fallScaled(p,vec2f(1.11))),fallFbm(fallMoved(fallScaled(p,vec2f(.89)),vec2f(5.33))))-.5;
  let flow=vec2f(fallNoise(fallMoved(fallScaled(p,vec2f(.53)),vec2f(7.4))),fallNoise(fallMoved(fallScaled(p,vec2f(.41)),vec2f(-32.1))))-.5;
  let q=fallMoved(fallMoved(p,1.41*curl),.87*flow);
  let fine=mix(fallFbm(fallMoved(fallScaled(p,vec2f(12.)),curl*2.)),.5,smoothstep(.008,.14,aa));
  let at=fallAt(q);
  let rows=floor(at.y)+vec3f(-1.,0.,1.);
  return crustOf(at,211.*(rows-512.*floor(rows/512.+.5)),curl,flow,fine,fallNoise(fallMoved(fallScaled(q,vec2f(4.14)),curl*1.24)),run,aa);
}
fn crustOf(q:vec2f,rows:vec3f,curl:vec2f,flow:vec2f,fine:f32,grain:f32,run:f32,aa:f32)->LavaCrust{
  let cell=floor(q);
  let at=fract(q);
  // The nearest two cells define a moving raft and the incandescent
  // edge it shares with its neighbour. Integer seeds keep plates stable.
  var nearPair=vec2f(9.);
  var raft=0.;
  for(var j=-1;j<=1;j++){
    for(var i=-1;i<=1;i++){
      let offset=vec2f(f32(i),f32(j));
      let id=cell.x+f32(i)+rows[j+1];
      let site=offset+.15+.7*vec2f(hash(id),hash(id+85.75));
      let d=dot(site-at,site-at);
      if(d<nearPair.x){
        nearPair=vec2f(d,nearPair.x);
        raft=hash(id+19.3);
      }else{
        nearPair.y=min(nearPair.y,d);
      }
    }
  }
  let dist=sqrt(nearPair.y)-sqrt(nearPair.x);
  let pulse=meltPulse(run);
  // Older plates turn into basalt while younger skins still transmit
  // light. Cooling proceeds unevenly across the surface of each raft.
  let cooled=smoothstep(-.23,.14,run-g.caldera.x+.31*curl.y+.27*flow.x-.115*pulse);
  let thickness=g.river.w*(.16+1.03*cooled)*(.86+.74*(raft-.5)+1.18*curl.x+.89*flow.x);
  let skin=smoothstep(.018,.61,thickness-.087*pulse);
  // A stretched seam glows unevenly. A closed one welds back together.
  let opening=.57+.77*flow.y+.98*curl.y+.46*(grain-.5)+.21*pulse;
  let width=.004+.195*g.caldera.y*g.caldera.y*max(.08,opening*1.72);
  let seam=1.-smoothstep(width-aa,width+aa,dist);
  let glow=exp(-dist*(9.2+6.*grain));
  let liquid=sat(.806+.27*curl.y+.43*(fine-.5)+.24*flow.y+.2*pulse);
  let scaleGlow=smoothstep(.06,.84,opening);
  let blister=smoothstep(.55,.8,grain+.13*flow.y+.4*(fine-.5))*smoothstep(.58,.91,raft);
  let fissure=sat(.035+.16*grain+.07*pulse+.26*blister+(.73*seam+.36*glow)*(.34+.72*scaleGlow));
  let heat=mix(liquid,fissure,skin);
  return LavaCrust(heat,liquid,skin,fine,raft,dist);
}
fn lavaSkin(material:vec2f,run:f32,pixel:f32)->vec3f{
  let scale=g.caldera.z;
  return crustLight(lavaCrust(material*scale,run,clamp(pixel*scale,.008,.25)),pixel*scale);
}
fn fallingSkin(material:FallCells,run:f32,pixel:f32)->vec3f{
  let scale=g.caldera.z;
  return crustLight(fallingCrust(layerScaled(material,scale,CRUST),run,clamp(pixel*scale,.008,.25)),pixel*scale);
}
fn crustLight(c:LavaCrust,pixel:f32)->vec3f{
  let stone=vec3f(.043,.035,.038)*(.14+c.fine*1.26)*(.48+.95*c.raft)*c.skin;
  let resolved=stone+meltRadiance(c.heat);
  // Integrate tiny joints into their local glow in a distant shot.
  let average=mix(meltRadiance(c.liquid),vec3f(.031,.024,.022)+meltRadiance(.52)*(.16+.78*g.caldera.y),c.skin);
  return mix(resolved,average,smoothstep(.125,.4,pixel));
}
// The sky planet's molten ground has its own coordinate system.
fn magma(p:vec2f)->vec3f{
  let drift=p+1.35*vec2f(fbm(p*2.41),fbm(p*1.61+5.7));
  let coarse=fbm(drift*1.54);
  let seams=abs(coarse-.48)*4.8;
  let hot=1.-smoothstep(.02,.2+.69*(1.-g.river.w),seams);
  let fine=fbm(drift*23.);
  let cracks=1.-smoothstep(.002,.028,abs(fbm(drift*6.)-.52));
  let heat=sat(hot*.94+cracks*.37+fine*.19+(1.-g.river.w)*.37);
  let crust=vec3f(.028,.019,.017)*(.26+fine*1.27);
  return crust+g.river.z*vec3f(6.2*pow(heat,2.7),1.48*pow(heat,5.6),.096*pow(heat,12.));
}
fn angles(dir:vec3f)->vec2f{
 return vec2f(.5+atan2(dir.x,-dir.z)/(2.*PI),.5-asin(clamp(dir.y,-1.,1.))/PI);
}
// Approximate thin two-sided leaf transmission with a broad back-facing
// lobe and a narrower forward lobe. Absorbed blue light warms the edge.
fn leafGlint(n:vec3f,eye:vec3f)->vec3f {
  let angle=sat(dot(-eye,g.sun.xyz));
  let lobe=mix(pow(angle,13.),pow(angle,2.),g.ridge.w);
  let transmission=.21*sat(dot(-n,g.sun.xyz))+.37*lobe;
  return g.ridge.z*transmission*vec3f(1.,.91,.52);
}
fn sky(dir:vec3f)->vec3f {return environment(dir,0.);}
// Shade the full sky once for a filtered, linear-light reflection
// pyramid. Direct views retain native-resolution discs and star fields.
@group(0) @binding(9) var radianceMap:texture_2d<f32>;
@group(0) @binding(10) var worldB:texture_2d<f32>;
fn environment(dir:vec3f,rough:f32)->vec3f{
 let level=clamp(rough*7.,0.,f32(textureNumLevels(radianceMap)-1u));
 let uv=angles(dir);
 let limit=.5*exp2(ceil(level))/f32(textureDimensions(radianceMap).y);
 return textureSampleLevel(radianceMap,linear,vec2f(uv.x,clamp(uv.y,limit,1.-limit)),level).rgb;
}
// A place as the sun sees it: across, up and toward the sun, in metres.
fn sunPlane(p:vec3f)->vec3f{
  let side=normalize(select(vec3f(g.sun.z,0.,-g.sun.x),vec3f(1.,0.,0.),abs(g.sun.y)>.999));
  return vec3f(dot(p,side),dot(p,cross(g.sun.xyz,side)),dot(p,g.sun.xyz));
}
// Sun that comes through the crowns of the redwoods, 1 in a pool of light.
// It is the same all along a ray, so a pool on the ground ends its shaft.
fn canopyLight(p:vec3f)->f32{
  if(g.redwoods.x<=0.){return 1.;}
  return canopyGaps(p,0.);
}
// The same for fog, which looks in paces. Holes narrower than a pace of that
// many metres melt into their average, or they would come and go.
fn canopyGaps(p:vec3f,pace:f32)->f32{
  if(g.redwoods.x<=0.){return 1.;}
  // The wind sets how far the crowns sway, not their pace. Times the age of the
  // scene a pace would throw every pool of light about when the wind changes.
  let t=.76*g.eye.w;
  let sway=g.redwoods.z*min(1.,2.5*g.breeze.x*g.cycle.x);
  let still=sunPlane(p).xy;
  let q=still+.30*sway*vec2f(sin(.61*t),sin(.47*t+1.3))+g.redwoods.w*vec2f(17.3,41.9);
  // No tree stands over the water, so the falls keep an opening of their own.
  let open=1.-smoothstep(1.5,7.5,length(still-sunPlane(vec3f(-.7,3.,-1.)).xy));
  let apart=smoothstep(.50,.68,.64*noise(q*.27)+.36*noise(q*.71+7.)+.15*open);
  // Between the sprays of a crown. The limbs that hold them sway a little apart.
  let r=mat2x2f(.8,.6,-.6,.8)*q+.14*sway*vec2f(sin(.53*t+2.),sin(.39*t));
  let holes=smoothstep(.43,.63,.62*noise(r*1.05+31.)+.38*noise(r*2.4+11.));
  let through=mix(mix(holes,.42,smoothstep(.5,2.2,pace)),1.,.22*open);
  // The crowns close from about 30 metres up and end at about 90.
  let above=1.-smoothstep(40.,88.,p.y);
  return 1.-g.redwoods.x*above*(1.-apart*through);
}
fn shadow(p:vec3f)->f32{
  if(g.detail.w==0.){return 1.;}
  if(g.redwoods.x<=0.){return castShadow(p);}
  return castShadow(p)*mix(1.,canopyLight(p),1.-g.ambient.y);
}
fn castShadow(p:vec3f) -> f32 {
  let q=g.light*vec4f(p,1.);
  let uv=q.xy*vec2f(0.5,-0.5)+0.5;
  if(q.z<=0.||q.z>=1.||any(uv<vec2f(0.))||any(uv>vec2f(1.))){return 1.;}
  // A separable tent tracks the fractional light texel as the receiver
  // moves. Four hardware comparison taps integrate sixteen texel weights.
  // The 90 m light depth range means even 0.00065 can detach a shadow
  // by almost six centimetres. The caster already includes slope bias.
  let px=1./f32(textureDimensions(shadowDepth).x);
  let t=g.stability.w;
  let f=fract(uv/px-.5);
  let w=3.-2.*f;
  let a=mix(vec2f(-.85),-(1.-f)/w-f,t);
  let b=mix(vec2f(.85),1.+f/(4.-w)-f,t);
  let weights=mix(vec2f(.5),w*.25,t);
  let r=px*g.finishDetail.z;
  let z=q.z-mix(.00065,.00015,t);
  let l0=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*a,z);
  let r0=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*vec2f(b.x,a.y),z);
  let l1=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*vec2f(a.x,b.y),z);
  let r1=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+r*b,z);
  let amount=mix(mix(r1,l1,weights.x),mix(r0,l0,weights.x),weights.y);
  let border=min(uv,1.-uv);
  let coverage=smoothstep(.001,.054,min(border.x,border.y));
  return mix(1.,amount,(1.-g.ambient.y)*coverage);
}
fn warp(source:vec3f)->vec3f {
  var pos=source;
  let mode=g.pattern.x;
  let t=2.*PI*paceCome(g.cycle.z*g.cycle.x,PACE_BENDS);
  let radius=length(source.xz);
  let strength=g.cycle.w*(1.-smoothstep(5.,12.,radius));
  if(mode>0.&&strength>0.){
    let f=g.pattern.y*g.cycle.x;
    if(mode==1.){
      let a=(pos.y*.22*f+sin(t+pos.y)*.51)*strength*(1.-smoothstep(2.5,5.3,radius));
      pos=vec3f(pos.x*cos(a)-pos.z*sin(a),pos.y,pos.x*sin(a)+pos.z*cos(a));
    }else if(mode==2.){
      pos*=1.+strength*.21*sin(t+pos.y*f*.61);
    }else if(mode==3.){
      pos+=vec3f(sin(t*2.+pos.y*f),.21*sin(pos.x*f+t),cos(t*g.cycle.y+pos.y*f))*strength;
    }else if(mode==4.){
      let a=atan2(source.z,source.x);
      pos.y+=strength*sin(a*g.cycle.y+t)*sin(radius*f);
      pos*=1.+.12*strength*cos(a*g.cycle.y+t);
    }else if(mode==5.){
      pos.y+=sin(radius*2.7*f+t)*strength*.54;
    }else{
      pos.y+=strength*(abs(fract((pos.x+pos.z)*f*.53+t*.06)-.5)-.25)*1.92;
    }
  }
  if(g.scene.z<2.){return pos;}
  let twist=g.scene.z==3.;
  let k=g.physics.w*(1.-smoothstep(4.,11.,length(pos.xz)));
  if(g.scene.z==5.){return pos+vec3f(0.,(pos.x*pos.x-pos.z*pos.z)*0.045*k,0.);}
  if(g.scene.z==4.){
    let b=sin(pos.z*0.54+g.eye.w*0.4)*0.52*k;
    return vec3f(pos.x*cos(b)-pos.y*sin(b),pos.y*cos(b)+pos.x*sin(b),pos.z+sin(pos.x*0.8)*k);
  }
  let a=select(sin(pos.z*0.47+g.eye.w*0.26)*0.42*k,k*pos.y*0.12*(1.-smoothstep(3.,6.,radius)),twist);
  let sc=vec2f(sin(a),cos(a));
  if(twist){return vec3f(pos.x*sc.y-pos.z*sc.x,pos.y,pos.z*sc.y+pos.x*sc.x);}
  return vec3f(pos.x*sc.y-pos.y*sc.x,pos.y*sc.y+pos.x*sc.x,pos.z);
}
fn clip(p:vec3f)->vec4f {
  let q=g.vp*vec4f(scenePoint(p),1.);
  if(modelView() && g.modeler.w>0.&&q.w>.001){
    let fine=vec2f(g.screen.x/g.screen.y,1.)*160.;
    let snapped=round(q.xy*fine/q.w)*q.w/fine;
    return vec4f(mix(q.xy,snapped,g.modeler.w),q.zw);
  }
  if(g.style.x==CONSOLE && q.w>.001){
    let grid=raster()*.5;
    let ndc=q.xy/q.w;
    return vec4f(mix(ndc,round(ndc*grid)/grid,g.game.y)*q.w,q.zw);
  }
  return q;
}
fn ray(uv:vec2f)->vec3f {
  let t=g.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.98,1.);
  return normalize(t.xyz/t.w-g.eye.xyz);
}
fn project(pos:vec3f)->vec2f {
  let t=g.vp*vec4f(pos,1.);
  return t.xy/t.w*vec2f(0.5,-0.5)+0.5;
}
fn schlick(f0:f32,c:f32)->f32 {return f0+(1.-f0)*pow(1.-sat(c),5.);}
fn ggx(n:vec3f,v:vec3f,rough:f32,f0:f32)->f32 {
  let h=normalize(v+g.sun.xyz);
  let nl=sat(dot(n,g.sun.xyz));
  let nv=sat(dot(n,v));
  let nh=sat(dot(n,h));
  let a2=pow(rough,4.);
  let d=nh*nh*(a2-1.)+1.;
  let k=pow(rough+1.,2.)/8.;
  let vis=0.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
  return min(20.,schlick(f0,dot(v,h))*vis*a2*nl/(PI*d*d));
}
struct Quad {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f,
}
@vertex fn quad(@builtin(vertex_index) id:u32)->Quad {
  let p=vec2f(f32((id<<1u)&2u),f32(id&2u));
  return Quad(vec4f(p*2.-1.,0.999999,1.),vec2f(p.x,1.-p.y));
}

// The optical layers share the flow solver. Keep A/B-only frames on the
// original interpolation path, including pure and identical endpoints.
fn otherLiquids()->bool{return true;}
fn dosed()->bool {
 return g.dose.z+g.dose.w>0.;
}
fn batchShares()->vec4f {
 if(dosed()){return g.dose;}
 return vec4f(1.-g.blend.x,g.blend.x,0.,0.);
}
fn phaseShare(id:f32,w:vec4f)->f32 {
 let a=select(0.,1.,g.scene.w==id);
 let b=select(0.,1.,g.ingredient.w==id);
 if(!dosed()){return mix(a,b,w.y);}
 let c=select(0.,1.,g.ingredientC.w==id);
 let d=select(0.,1.,g.ingredientD.w==id);
 return dot(w,vec4f(a,b,c,d));
}
fn ingredientShare(id:f32)->f32 {
 return phaseShare(id,batchShares());
}
fn phaseTint(w:vec4f)->vec3f {
 if(!dosed()){return mix(g.tint.rgb,g.ingredient.rgb,w.y);}
 return g.tint.rgb*w.x+g.ingredient.rgb*w.y+g.ingredientC.rgb*w.z+g.ingredientD.rgb*w.w;
}
fn pouredTint()->vec3f {
 return phaseTint(batchShares());
}
// Secondary lighting and spray historically followed the primary finish.
// Dosed scenes retain A even at 100% B, so use the complete batch there.
fn finishTint()->vec3f {
 if(!dosed()){return g.tint.rgb;}
 return phaseTint(g.dose);
}
fn finishShare(id:f32)->f32 {
 if(!dosed()){return select(0.,1.,g.scene.w==id);}
 return phaseShare(id,g.dose);
}
fn phaseCount(w:vec4f)->i32 {
 if(w.w>0.){return 4;}
 if(w.z>0.){return 3;}
 return select(1,2,w.y>0.);
}
fn phaseMaterial(i:i32)->vec4f {
 if(i<2){return select(vec4f(g.tint.rgb,g.scene.w),g.ingredient,i==1);}
 return select(g.ingredientC,g.ingredientD,i==3);
}
fn syrupWeight(w:vec4f)->f32 {
 let a=syrupPhase(g.scene.w);
 let b=syrupPhase(g.ingredient.w);
 if(!dosed()){return mix(a,b,w.y);}
 return dot(w,vec4f(a,b,syrupPhase(g.ingredientC.w),syrupPhase(g.ingredientD.w)));
}
fn syrupTint(w:vec4f)->vec3f {
 let a=syrupPigment(g.scene.w,g.tint.rgb);
 let b=syrupPigment(g.ingredient.w,g.ingredient.rgb);
 if(!dosed()){return mix(a,b,w.y);}
 return a*w.x+b*w.y+syrupPigment(g.ingredientC.w,g.ingredientC.rgb)*w.z+
    syrupPigment(g.ingredientD.w,g.ingredientD.rgb)*w.w;
}
fn syrupFilter(path:f32)->vec3f {
 let a=syrupTransmission(g.scene.w,path);
 let b=syrupTransmission(g.ingredient.w,path);
 if(!dosed()){return mix(a,b,g.blend.x);}
 return a*g.dose.x+b*g.dose.y+syrupTransmission(g.ingredientC.w,path)*g.dose.z+
    syrupTransmission(g.ingredientD.w,path)*g.dose.w;
}

struct Phases {
 weights:vec4f,
 seam:f32,
}
// A repeated material occupies a single optical layer. In particular,
// water coverage and evaporation must be applied only once to the sheet.
fn mergePhases(shares:vec4f)->vec4f {
 var w=shares;
 if(g.scene.w==g.ingredient.w){w.x+=w.y;w.y=0.;}
 if(g.ingredientC.w==g.scene.w){w.x+=w.z;w.z=0.;}
 else if(g.ingredientC.w==g.ingredient.w){w.y+=w.z;w.z=0.;}
 if(g.ingredientD.w==g.scene.w){w.x+=w.w;w.w=0.;}
 else if(g.ingredientD.w==g.ingredient.w){w.y+=w.w;w.w=0.;}
 else if(g.ingredientD.w==g.ingredientC.w){w.z+=w.w;w.w=0.;}
 return w;
}
fn phaseEdge(w:f32,f:f32)->f32 {
 let edge=w+2.32*(.49-f)*4.*w*(1.-w);
 let separate=smoothstep(.5-g.marbling.z,.5+g.marbling.z,edge);
 return mix(w,separate,g.blend.y);
}
// The same eddies displace all three boundaries. C enters the 100 mL
// base first, then D is measured against that larger volume. This leaves
// the A:B proportion intact and keeps every patch a convex combination.
fn stirred(st:vec2f)->Phases {
 let w=g.blend.x;
 let extra=dosed();
 let pure=g.scene.w==g.ingredient.w||w<=0.||w>=1.;
 if(pure){
   if(!extra){return Phases(vec4f(1.,0.,0.,0.),0.);}
   let id=select(g.scene.w,g.ingredient.w,w>=1.);
   if((g.dose.z==0.||g.ingredientC.w==id)&&(g.dose.w==0.||g.ingredientD.w==id)){
     return Phases(select(vec4f(1.,0.,0.,0.),vec4f(0.,1.,0.,0.),w>=1.),0.);
   }
 }
 if(g.blend.y==0.){
   if(extra){return Phases(mergePhases(g.dose),0.);}
   return Phases(vec4f(1.-w,w,0.,0.),0.);
 }
 let t=paceCome(g.marbling.y,PACE_MARBLING);
 let u=(st-vec2f(0.,t*.43))/vec2f(g.blend.z,g.blend.z*g.marbling.x);
 let twist=vec2f(fbm(u*.78+t*.058),fbm(u*.71-t*.041+71.))-.5;
 let p=u+twist*g.blend.w*2.06;
 var b=select(w,0.,g.scene.w==g.ingredient.w);
 if(!pure){b=phaseEdge(w,fbm(p));}
 let join=4.*b*(1.-b);
 if(!extra){return Phases(vec4f(1.-b,b,0.,0.),join);}
 var c=0.;
 var d=0.;
 if(g.dose.z>0.){c=phaseEdge(g.dose.z/(1.-g.dose.w),fbm(p+vec2f(87.,19.)/16.));}
 if(g.dose.w>0.){d=phaseEdge(g.dose.w,fbm(p+vec2f(-44.,72.)/16.));}
 let base=(1.-c)*(1.-d);
 let shares=vec4f((1.-b)*base,b*base,c*(1.-d),d);
 return Phases(mergePhases(shares),max(join,4.*max(c*(1.-c),d*(1.-d))));
}
fn mixtureFoam(phases:Phases,a:f32)->vec3f {
 return skyTint()*g.marbling.w*g.blend.y*phases.seam*smoothstep(.59,.89,a);
}

// Add a suspended layer without losing the grazing reflection of the
// surrounding pool. edge = fine aeration on the curtain, scum on the pool.
fn contaminated(id:f32, tint:vec3f, base:vec3f, coarse:f32, fine:f32, edge:f32)->vec3f{
  let foam=sat(edge*g.sludge.x);
  if(id==13.){
    let settled=tint*(.18+.67*coarse+.36*fine);
    let raft=vec3f(.362,.284,.133)*(.52+.53*fine);
    return mix(mix(base,settled,g.sludge.w*.92),raft,foam);
  }
  let pulse=1.-g.fluorescence.z*(.5-.5*cos(g.eye.w*2.*PI*g.fluorescence.w));
  let fleck=g.fluorescence.y*(1.-smoothstep(.014,.091,abs(fine*.45+coarse*.55-.61)));
  let acid=tint*(.13+.33*coarse+.14*fine)+vec3f(.061,.17,.014)*foam;
  return mix(base,acid,.79)+(tint*.76+vec3f(.067,.018,.002))*pulse*g.fluorescence.x*
    (.17+.38*coarse+fleck*(.21+.89*foam));
}

// Each effluent has its own scattering and luminescence model.
fn phaseEffluent(w:vec4f,base:vec3f,coarse:f32,fine:f32,edge:f32)->vec3f {
 if(!isEffluent(g.scene.w)&&!isEffluent(g.ingredient.w)&&
    !isEffluent(g.ingredientC.w)&&!isEffluent(g.ingredientD.w)){return base;}
 if(!dosed()){
   let a=select(base,contaminated(g.scene.w,g.tint.rgb,base,coarse,fine,edge),isEffluent(g.scene.w));
   let b=select(base,contaminated(g.ingredient.w,g.ingredient.rgb,base,coarse,fine,edge),isEffluent(g.ingredient.w));
   return mix(a,b,w.y);
 }
 var result=base;
 for(var i=0;i<phaseCount(w);i++){
    let m=phaseMaterial(i);
    if(w[i]>0.&&isEffluent(m.w)){
      result+=w[i]*(contaminated(m.w,m.rgb,base,coarse,fine,edge)-base);
    }
 }
 return result;
}

// Analytic box filter for a unit checker. Integration over a pixel footprint
// fades both the horizon and the sphere's poles without stochastic shimmer.
fn checkerIntegral(x:vec2f)->vec2f{
 return 1.-abs(2.*fract(x*.5)-1.);
}
fn checkerValue(q:vec2f)->f32{
 let size=max(fwidth(q)*g.sampling.x,vec2f(.0001));
 let a=(checkerIntegral(q+.5*size)-checkerIntegral(q-.5*size))/size;
 return .5+.5*a.x*a.y;
}
fn checkerTint(h:f32)->vec3f{
 return clamp(3.*abs(2.*fract(h+vec3f(0.,.666667,.333333))-1.)-1.,vec3f(0.),vec3f(1.));
}
fn checkerBoard(p:vec2f)->vec3f{
  let angle=g.checkGrid.z;
  let rot=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle));
  let coord=rot*(p+vec2f(0.,-g.eye.w*g.checkGrid.w))/g.checkGrid.x;
  let tile=checkerValue(coord);
  let ink=checkerTint(g.checkGrid.y)*.23+vec3f(.013);
  return mix(ink,vec3f(.81,.87,.96),mix(.5,tile,g.checkTone.x));
}
fn checkerShadow(p:vec2f)->f32{
  let center=g.checkBall.xz-g.checkBall.y*g.sun.xz/max(.48,g.sun.y);
  let offset=p-mix(g.checkBall.xz,center,.31);
  let radius=g.checkBall.w*(.89+.28*g.checkArc.y);
  return 1.-.72*exp(-dot(offset,offset)/(radius*radius)-.55*g.checkArc.y);
}

// Nearest pair, shared by the ceramic wall and the refracting water.
// Lighting stays constant-cost when the length or fixture count changes.
fn resortLampDelta(p:vec3f)->vec3f{
  let run=g.resort.y+3.26;
  let start=g.resortShape.x;
  let spacing=g.resortShape.y;
  let slot=clamp(floor((p.z+3.26-start)/spacing),0.,g.resortLamps.w-1.);
  let z=start+(slot+.5)*spacing;
  let depth=g.resort.z-g.resort.w*z/run;
  return vec3f(g.resort.x-abs(p.x+.72),p.y+min(.42,depth*.51),p.z+3.26-z);
}
`;var ie=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],de=Object.fromEntries(ie.map((t,e)=>[t,e])),E={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},ve=E.fore[2][1];function U({leg:t,deep:e,long:i,wide:r,neck:n,skull:c,bone:a,muscle:s,mane:o=E.mane,tail:l=1}){let d=b=>b<ve?b*t:ve*t+(b-ve)*e,f=([b,P,X])=>[b*r,d(P),X*i],m=b=>b.map(f),[x,u,g,...p]=E.spine,[,v,T]=E.spine[3],[,w,L]=f(E.spine[3]),O=p.map(([,b,P])=>{let X=n.long*(b-v),G=n.long*(P-T),h=Math.sin(n.up),k=Math.cos(n.up);return[0,w+X*k+G*h,L+G*k-X*h]}),I=c/E.skull;return{spine:[...m([x,u,g]),...O],tail:[f(E.tail[0]),f(E.tail[1].map((b,P)=>E.tail[0][P]+l*(b-E.tail[0][P])))],switch:l,fore:m(E.fore),hind:m(E.hind),skull:c,ring:E.ring.map(b=>b*I*(1+.3*(n.girth[2]/I-1))),trunk:E.trunk.map(([b,P,X,G,h])=>[b*i,d(P),X*r,G*e,h*e]),neck:E.neck.map((b,P)=>b.map(X=>X*n.girth[P])),bone:a,muscle:s,mane:o,upper:[r,e,i],lower:[a,t,a]}}var et={"White-tailed deer":{male:U({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:E,fawn:U({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:U({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:U({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:U({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:U({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:U({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:U({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},ze=new Map;function Wt(t){let e=`${t.kind} ${t.role}`,i=ze.get(e);return i||(i=tt(t,et[t.kind][t.role]),ze.set(e,i)),i}function tt(t,e){let i={},[r,n,c,a,s,o,l]=e.spine;Object.assign(i,{pelvis:r,loin:n,chest:c,neck1:a,neck2:s,neck3:o,head:l,tail1:e.tail[0],tail2:e.tail[1]});for(let[u,g]of[["L",1],["R",-1]]){let p=(v,T)=>v.forEach((w,L)=>{let[O,I,b]=T[L];i[w+u]=[g*O,I,b]});p(["blade","arm","forearm","cannon","pastern","hoof"],e.fore),p(["thigh","gaskin","shank","fetlock","claw"],e.hind)}let[d,f,m]=e.ring,x=e.skull;return{animal:t,build:e,at:i,skull:x,ring:{middle:[0,-.09*x,-.06*x],axis:[0,.78,.626],wide:d,nape:f,throat:m}}}var at={fur:0,horn:1,antler:2,gland:3},Z=(t,e=0,i=1)=>Math.min(i,Math.max(e,t)),st=(t,e,i,r,n)=>e+.5*n*(i-t+n*(2*t-5*e+4*i-r+n*(3*(e-i)+r-t))),re=31,Se=class{data;limbs=[];owner;reach;constructor(e,i=3){let r=[],n=[],c=e.flatMap(a=>a.pair?[a,nt(a)]:[a]);for(let a of[...c.filter(s=>!s.carve),...c.filter(s=>s.carve)]){let s=a.stations,o=s.length-1,l=n.length,d=typeof a.joint=="string"?[a.joint]:a.joint,f=u=>{let g=Math.min(o-1,Math.floor(u)),p=u-g,v=T=>s[Z(g+T,0,o)];return v(0).map((T,w)=>{let L=st(v(-1)[w],v(0)[w],v(1)[w],v(2)[w],p);return w<3?L:Math.max(5e-4,L)})},m=o*(o>1?i*(a.swept?2:1):1),x=u=>{let g=f(Math.max(0,u-1)*o/m),p=f(Math.min(m,u+1)*o/m),v=[0,1,2].map(w=>p[w]-g[w]),T=Math.hypot(...v)||1e-6;return v.map(w=>w/T)};for(let u=0;u<m;u++){let g=f(u*o/m),p=f((u+1)*o/m),v=[p[0]-g[0],p[1]-g[1],p[2]-g[2]],T=Math.hypot(...v)||1e-6,w=v.map(G=>G/T),L=a.side??[1,0,0],O=L[0]*w[0]+L[1]*w[1]+L[2]*w[2],I=L.map((G,h)=>G-O*w[h]),b=Math.hypot(...I),P=I.map(G=>G/b),X=[w[1]*P[2]-w[2]*P[1],w[2]*P[0]-w[0]*P[2],w[0]*P[1]-w[1]*P[0]];r.push(g[0],g[1],g[2],v[0],v[1],v[2],...P,...X,...w,g[3],g[4],g[5],p[3],p[4],p[5],u*o/m,(u+1)*o/m,1/(T*T),a.swept?1+(u===0?1:0)+(u===m-1?2:0):0,...x(u),...x(u+1)),n.push(this.limbs.length)}this.limbs.push({tube:a,first:l,last:n.length,blend:a.blend??.02,soft:a.soft??.015,joints:s.map((u,g)=>de[d[Math.min(g,d.length-1)]])})}this.data=new Float32Array(r),this.owner=new Int32Array(n),this.reach=new Float32Array(n.length);for(let a=0;a<n.length;a++){let s=a*re,o=this.data;this.reach[a]=.5/Math.sqrt(o[s+23])+Math.max(o[s+15],o[s+16],o[s+17],o[s+18],o[s+19],o[s+20])}}near(e,i,r,n){let{data:c,reach:a,limbs:s}=this,o=[];for(let l of s)for(let d=l.first;d<l.last;d++){let f=d*re,m=e-c[f]-.5*c[f+3],x=i-c[f+1]-.5*c[f+4],u=r-c[f+2]-.5*c[f+5],g=n+l.blend+a[d];m*m+x*x+u*u<g*g&&o.push(d)}return o}along=0;elsewhere=!1;piece(e,i,r,n,c=!1){let a=this.data,s=e*re,o=i-a[s],l=r-a[s+1],d=n-a[s+2],f=(o*a[s+3]+l*a[s+4]+d*a[s+5])*a[s+23],m=!1;this.elsewhere=!1;let x=a[s+24];if(x){let F=o*a[s+25]+l*a[s+26]+d*a[s+27],R=(a[s+3]-o)*a[s+28]+(a[s+4]-l)*a[s+29]+(a[s+5]-d)*a[s+30];if(m=F>=0&&R>=0,m?f=F/(F+R||1):this.elsewhere=F<0?!(x-1&1):!(x-1&2),c&&this.elsewhere)return 9}f=Z(f);let u=o-f*a[s+3],g=l-f*a[s+4],p=d-f*a[s+5],v=u*a[s+6]+g*a[s+7]+p*a[s+8],T=u*a[s+9]+g*a[s+10]+p*a[s+11],w=m?0:u*a[s+12]+g*a[s+13]+p*a[s+14],L=a[s+15]+f*(a[s+18]-a[s+15]),O=T>0?16:17,I=a[s+O]+f*(a[s+O+3]-a[s+O]),b=Math.min(L,.5*(a[s+16]+a[s+17]+f*(a[s+19]+a[s+20]-a[s+16]-a[s+17])));this.along=a[s+21]+f*(a[s+22]-a[s+21]);let P=v/L,X=T/I,G=w/b,h=Math.sqrt(P*P+X*X+G*G);if(h<1e-4)return-Math.min(L,I);let k=P/L,S=X/I,H=G/b;return h*(h-1)/Math.sqrt(k*k+S*S+H*H)}tube={d:9,u:0,piece:0,next:0};nearest(e,i,r,n,c){let{owner:a,tube:s}=this,o=a[e[i]],l=!1;for(s.d=9,s.u=0,s.piece=e[i];i<e.length&&a[e[i]]===o;i++){let d=this.piece(e[i],r,n,c,l),f=!this.elsewhere;(f===l?d>=s.d:l)||(l=f,s.d=d,s.u=this.along,s.piece=e[i])}return s.next=i,s}distance(e,i,r,n){let c=9;for(let a=0;a<n.length;){let s=this.limbs[this.owner[n[a]]],{d:o,next:l}=this.nearest(n,a,e,i,r);a=l;let d=s.blend,f=s.tube.carve?c+o:c-o,m=Math.max(0,d-Math.abs(f))/d,x=m*m*d*.25;c=s.tube.carve?Math.max(c,-o)+x:Math.min(c,o)-x}return c}owners(e,i,r,n){let{data:c}=this,a=[];for(let p=0;p<n.length;){let v=this.limbs[this.owner[n[p]]],{d:T,u:w,piece:L,next:O}=this.nearest(n,p,e,i,r);p=O,!v.tube.carve&&!v.tube.relief&&a.push({d:T,u:w,limb:v,piece:L})}let s=Math.min(...a.map(({d:p})=>p)),o=new Float32Array(ie.length),l=[0,0,0],d=0,f=0,m=0,x=a[0];for(let p of a){let{limb:v,d:T,u:w,piece:L}=p,{tube:O}=v;T===s&&(x=p);let I=Math.exp((s-T)/.06);if(I>.004)for(let h=0;h<3;h++)l[h]+=I*(O.flow?.[h]??(O.lay??1)*c[L*re+12+h]);let b=Math.exp((s-T)/v.soft);if(b<.004)continue;let P=Math.min(v.joints.length-2,Math.floor(w)),X=w-P,G=X*X*(3-2*X);o[v.joints[P]]+=b*(1-G),o[v.joints[P+1]]+=b*G,d+=b*(O.fur??.012),f+=b*(O.breath??0),m+=b}let u=[...o.keys()].sort((p,v)=>o[v]-o[p]).slice(0,4),g=u.reduce((p,v)=>p+o[v],0);return{joints:u,weights:u.map(p=>o[p]/g),lay:l,fur:d/m,breath:f/m,skin:at[x.limb.tube.skin??"fur"]}}},he=t=>t.replace(/[LR]$/,e=>e==="L"?"R":"L"),nt=t=>({...t,joint:typeof t.joint=="string"?he(t.joint):t.joint.map(he),stations:t.stations.map(([e,...i])=>[-e,...i]),...t.side?{side:[t.side[0],-t.side[1],-t.side[2]]}:{},...t.flow?{flow:[-t.flow[0],t.flow[1],t.flow[2]]}:{}}),ot=ie.map(t=>de[he(t)]),ae=40,Zt={arrayStride:ae,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm16x4"},{shaderLocation:2,offset:20,format:"snorm8x4"},{shaderLocation:3,offset:24,format:"uint8x4"},{shaderLocation:4,offset:28,format:"unorm8x4"},{shaderLocation:5,offset:32,format:"unorm8x4"},{shaderLocation:6,offset:36,format:"float32"}]},it=.16,Pe=class{room=4096;view=new DataView(new ArrayBuffer(this.room*ae));indices=[];count=0;add(e){if(this.count===this.room){let o=new Uint8Array(this.view.buffer);this.room*=2;let l=new Uint8Array(this.room*ae);l.set(o),this.view=new DataView(l.buffer)}let{view:i}=this,r=this.count*ae,n=(o,l)=>i.setInt16(o,Math.round(32767*Z(l,-1)),!0),c=(o,l)=>i.setInt8(o,Math.round(127*Z(l,-1))),a=(o,l)=>i.setUint8(o,Math.round(255*Z(l)));for(let[o,l]of e.p.entries())i.setFloat32(r+4*o,l,!0);for(let[o,l]of e.n.entries())n(r+12+2*o,l);n(r+18,e.breath??0);for(let[o,l]of(e.lay??[0,-1,0]).entries())c(r+20+o,l);c(r+23,(e.fur??0)/it);let s=255;for(let o=0;o<4;o++){i.setUint8(r+24+o,e.joints[o]??0);let l=o===0?0:Math.round(255*(e.weights[o]??0));s-=l,o&&i.setUint8(r+28+o,l)}return i.setUint8(r+28,s),i.setUint8(r+32,e.skin),a(r+33,e.shade??1),a(r+34,e.thin??0),a(r+35,e.spare??0),i.setFloat32(r+36,e.own??0,!0),this.count++}face(...e){this.indices.push(...e)}done(){return{vertices:this.view.buffer.slice(0,this.count*ae),indices:new Uint32Array(this.indices)}}};function Kt(t,e,i,r){let[n,c,a]=e.cell,s=e.min[0]<=0,o=s?-.5*n:e.min[0],[,l,d]=e.min,f=Math.ceil((e.max[0]-o)/n)+1,m=Math.ceil((e.max[1]-l)/c)+1,x=Math.ceil((e.max[2]-d)/a)+1,u=.4*Math.min(n,a),g=new Float32Array(f*m*x).fill(1),p=(h,k,S)=>h+f*(k+m*S),v=6,T=Math.ceil((f-1)/v),w=Math.ceil((m-1)/v),L=Math.ceil((x-1)/v),O=[],I=.5*v*Math.hypot(n,c,a);for(let h=0;h<L;h++)for(let k=0;k<w;k++)for(let S=0;S<T;S++){let H=o+(S+.5)*v*n,F=l+(k+.5)*v*c,R=d+(h+.5)*v*a,y=t.near(H,F,R,I+.03),z=y.length?t.distance(H,F,R,y):9,A=Math.abs(z)>2.2*I+.01;if(O.push(A?void 0:y),!(A&&z>0))for(let C=h*v;C<=Math.min(x-1,(h+1)*v);C++)for(let B=k*v;B<=Math.min(m-1,(k+1)*v);B++)for(let q=S*v;q<=Math.min(f-1,(S+1)*v);q++){let _=p(q,B,C);A?g[_]=-1:g[_]===1&&(g[_]=t.distance(o+q*n,l+B*c,d+C*a,y)-u)}}let b=(h,k,S,H,F)=>{let y=(C,B,q)=>t.distance(C-.01*F[0],B-.01*F[1],q-.01*F[2],H),z=[y(h+.03,k,S)-y(h-.03,k,S),y(h,k+.03,S)-y(h,k-.03,S),y(h,k,S+.03)-y(h,k,S-.03)],A=Math.hypot(...z)||1;return[z[0]/A,z[1]/A,z[2]/A]},P=new Map,X=(h,k,S)=>{let H=p(h,k,S),F=P.get(H);if(F)return F;let R=O[Math.floor(h/v)+T*(Math.floor(k/v)+w*Math.floor(S/v))]??[],y=0,z=0,A=0,C=0;for(let M=0;M<12;M++){let V=M>>2,te=M&1,Y=M>>1&1,N=V===0?[0,te,Y]:V===1?[te,0,Y]:[te,Y,0],Q=g[p(h+N[0],k+N[1],S+N[2])],K=g[p(h+N[0]+ +(V===0),k+N[1]+ +(V===1),S+N[2]+ +(V===2))];if(Q<0==K<0)continue;let J=Q/(Q-K);y+=N[0]+(V===0?J:0),z+=N[1]+(V===1?J:0),A+=N[2]+(V===2?J:0),C++}y=o+(h+y/C)*n,z=l+(k+z/C)*c,A=d+(S+A/C)*a;let B=s&&h===0;B&&(y=0);let q=[0,1,0];for(let M=0;M<2;M++){let te=t.distance(y,z,A,R),Y=B?0:t.distance(y+8e-4,z,A,R)-t.distance(y-8e-4,z,A,R),N=t.distance(y,z+8e-4,A,R)-t.distance(y,z-8e-4,A,R),Q=t.distance(y,z,A+8e-4,R)-t.distance(y,z,A-8e-4,R),K=Math.hypot(Y,N,Q)||1;if(q=[Y/K,N/K,Q/K],M)break;let J=Z(te*2*8e-4/K,-.7*c,.7*c);B||(y-=J*q[0]),z-=J*q[1],A-=J*q[2]}let _=t.owners(y,z,A,R),$=M=>Z(t.distance(y+M*q[0],z+M*q[1],A+M*q[2],R)/M),se=Z(.35*$(.012)+.35*$(.03)+.3*$(.06)),D=_.lay[0]*q[0]+_.lay[1]*q[1]+_.lay[2]*q[2],W=_.lay.map((M,V)=>M-D*q[V]),De=Math.hypot(...W)||1,ne=W.map(M=>M/De),ce=[y,z,A],{skin:He,fur:xe,breath:Ne}=_,ge={shade:se,skin:He,fur:xe,breath:Ne,...r?.(ce,b(y,z,A,R,q),xe)},we=i.add({...ge,p:ce,n:q,lay:ne,joints:_.joints,weights:_.weights}),Ve=B?we:i.add({...ge,p:[-y,z,A],n:[-q[0],q[1],q[2]],lay:[-ne[0],ne[1],ne[2]],joints:_.joints.map(M=>ot[M]),weights:_.weights}),ye={left:we,right:Ve,p:ce};return P.set(H,ye),ye},G=h=>e.keep?.(...h)??1;for(let h=0;h<x-1;h++)for(let k=0;k<m-1;k++)for(let S=0;S<f-1;S++){let H=g[p(S,k,h)]<0;for(let F=0;F<3;F++){let R=g[p(S+ +(F===0),k+ +(F===1),h+ +(F===2))]<0;if(H===R)continue;let[y,z]=F===0?[[0,1,0],[0,0,1]]:F===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(S<y[0]+z[0]||k<y[1]+z[1]||h<y[2]+z[2])continue;let A=[[0,0],[1,0],[1,1],[0,1]].map(([D,W])=>X(S-D*y[0]-W*z[0],k-D*y[1]-W*z[1],h-D*y[2]-W*z[2]));if(A.every(({p:D})=>G(D)<=0))continue;H||A.reverse();let[C,B,q,_]=A,$=(D,W)=>(D[0]-W[0])**2+(D[1]-W[1])**2+(D[2]-W[2])**2,se=$(C.p,q.p)<$(B.p,_.p)?[C,B,q,C,q,_]:[B,q,_,B,_,C];i.face(...se.map(D=>D.left)),i.face(...se.reverse().map(D=>D.right))}}}function Jt(t,e,i){let r=e[0].length,n=(o,l)=>[o[0]-l[0],o[1]-l[1],o[2]-l[2]],c=o=>{let l=Math.hypot(...o);return l>1e-12?[o[0]/l,o[1]/l,o[2]/l]:void 0},a=[0,-1,0],s=e.map((o,l)=>{let d=o.map((f,m)=>{let x=n(o[(m+1)%r],o[(m+r-1)%r]),u=n(e[Math.min(e.length-1,l+1)][m],e[Math.max(0,l-1)][m]);return c([x[1]*u[2]-x[2]*u[1],x[2]*u[0]-x[0]*u[2],x[0]*u[1]-x[1]*u[0]])});return a=c(d.reduce((f,m)=>m?[f[0]+m[0],f[1]+m[1],f[2]+m[2]]:f,[0,0,0]))??a,o.map((f,m)=>t.add({...i(l,m),p:f,n:d[m]??a}))});for(let o=0;o+1<e.length;o++)for(let l=0;l<r;l++){let d=(l+1)%r,[f,m,x,u]=[s[o][l],s[o][d],s[o+1][d],s[o+1][l]];t.face(f,m,x,f,x,u)}}var Yt=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x2"}]},{arrayStride:52,stepMode:"instance",attributes:[{shaderLocation:2,offset:0,format:"float32x4"},{shaderLocation:3,offset:16,format:"float32x4"},{shaderLocation:4,offset:32,format:"snorm16x4"},{shaderLocation:5,offset:40,format:"unorm8x4"},{shaderLocation:6,offset:44,format:"unorm8x4"},{shaderLocation:7,offset:48,format:"uint32"}]}],Qt={arrayStride:52,stepMode:"instance",attributes:[...[0,1,2,3].map(t=>({shaderLocation:t,offset:12*t,format:"float32x3"})),{shaderLocation:4,offset:48,format:"uint32"}]};var Ae=t=>new Map(Object.entries(t).flatMap(([e,{passes:i}])=>Object.entries(i).map(([r,n])=>[`${e} ${r}`,n]))),ta=t=>({arrayStride:16*t,stepMode:"instance",attributes:Array.from({length:t},(e,i)=>({shaderLocation:i,format:"float32x4",offset:16*i}))});var qe=`struct XmasBarkOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32, @location(4) uv:vec3f }
fn xmasTrunkPoint(index:u32,id:u32)->array<vec3f,2>{
  let tree=xmas.trees[id];
  let h=f32(index/13u)/16.;
  let a=6.28318*f32(index%13u)/12.;
  let out=vec3f(cos(a),0.,sin(a));
  let up=pow(h,1.3);
  let r=tree.form.y*(1.-.96*pow(up,.9))+.0015;
  return array<vec3f,2>(out*r+vec3f(0.,up*tree.place.w,0.),out);
}
/** \`what\` is the tree, and the light at the foot, halfway up and at the top. */
@vertex fn xmasTrunkVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->XmasBarkOut{
  let id=u32(what.x);
  let q=xmasTrunkPoint(index,id);
  let p=xmasPlace(q[0],id);
  let h=q[0].y/xmas.trees[id].place.w;
  return XmasBarkOut(clip(p),p,q[0],q[1],id,vec3f(f32(index%13u)/12.,h,select(mix(what.z,what.w,2.*h-1.),mix(what.y,what.z,2.*h),h<.5)));
}
@vertex fn xmasTrunkSun(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->@builtin(position) vec4f{
  return xmasSunPlace(xmasTrunkPoint(index,u32(what.x))[0],u32(what.x));
}
/** Bark, in meters around the wood and along it: 0 in the cracks, 1 on the scales. */
fn xmasBark(at:vec2f)->f32{return sat(1.7*(.62*noise(at*vec2f(150.,34.))+.38*noise(at*vec2f(430.,170.)+7.))-.35);}
@fragment fn xmasTrunkFS(v:XmasBarkOut)->ZonePixel{
  let pixel=length(fwidth(v.local))*g.sampling.x;
  if(xmasSunk(v.p)){discard;}
  let at=vec2f(6.28318*xmas.trees[v.id].form.y*v.uv.x,v.local.y);
  let high=xmasBark(at);
  let slope=vec2f(xmasBark(at+vec2f(.002,0.)),xmasBark(at+vec2f(0.,.002)))-high;
  let out=normalize(v.n);
  let fine=1.-smoothstep(.002,.008,pixel);
  let n=normalize(out-fine*1.3*(vec3f(-out.z,0.,out.x)*slope.x+vec3f(0.,slope.y,0.)));
  var paint=mix(xmasOwn(XMAS_FIR,5u).rgb*.4,mix(vec3f(.23,.21,.185),xmasOwn(XMAS_FIR,5u).rgb,.3),mix(.6,high,fine));
  // The saw left pale wood at the foot, and the bark chipped at its edge.
  paint=mix(paint,vec3f(.4,.3,.19)*(.8+.3*noise(at*vec2f(600.,60.))),1.-smoothstep(.012,.016,at.y+.012*high));
  var m=xmasPlain(paint,n);
  m.rough=.85;
  m.coat=.12;
  m.open=v.uv.z*(.6+.4*high);
  return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasLimbIn { @location(0) root:vec4f, @location(1) form:vec4f, @location(2) more:vec4f, @builtin(vertex_index) index:u32 }
/** The middle line of a bough, as boughPoint in shape.ts has it. */
fn xmasLimbLine(v:XmasLimbIn,t:f32)->vec3f{
  let last=max(0.,t-.6);
  let up=v.form.y*t-v.form.z*t*t+v.form.w*last*last*6.25;
  let turn=v.form.x+v.more.x*t;
  return v.root.xyz+v.root.w*vec3f(t*cos(turn),up,t*sin(turn));
}
fn xmasLimbPoint(v:XmasLimbIn)->array<vec3f,2>{
  let t=f32(v.index/6u)/8.;
  let middle=xmasLimbLine(v,t);
  let frame=xmasFrame(normalize(xmasLimbLine(v,t+.02)-xmasLimbLine(v,t-.02)));
  let a=6.28318*f32(v.index%6u)/5.;
  let n=frame*vec3f(cos(a),0.,sin(a));
  return array<vec3f,2>(middle+n*v.more.y*(1.-.93*pow(t,.5)),n);
}
@vertex fn xmasLimbVS(v:XmasLimbIn)->XmasBarkOut{
  let id=u32(v.more.z);
  let q=xmasLimbPoint(v);
  let p=xmasPlace(q[0],id);
  let t=f32(v.index/6u)/8.;
  return XmasBarkOut(clip(p),p,q[0],q[1],id,vec3f(f32(v.index%6u)/5.,t*v.root.w,t));
}
@vertex fn xmasLimbSun(v:XmasLimbIn)->@builtin(position) vec4f{return xmasSunPlace(xmasLimbPoint(v)[0],u32(v.more.z));}
@fragment fn xmasLimbFS(v:XmasBarkOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let grain=noise(vec2f(v.uv.x*8.,v.uv.y*60.)+v.local.xz*3.);
  var m=xmasPlain(mix(vec3f(.115,.095,.078),xmasOwn(XMAS_FIR,5u).rgb*.8,v.uv.z)*(.55+.8*grain),normalize(v.n));
  m.open=mix(.15,.8,v.uv.z*v.uv.z);
  return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasForkIn {
  @location(0) root:vec4f, // where it starts, length of the shoot in the middle
  @location(1) along:vec4f, // its way, tree
  @location(2) light:vec4f, // its own number, light at both ends, side shoots against the middle one: 4 more at the end of a twig, 8 more on the leader
  @location(3) more:vec4f, // how far it is rolled over, how white it is, radius of the wood, needles
  @builtin(vertex_index) index:u32,
}
struct XmasForkOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) side:vec3f,
  @location(4) paint:vec4f, // color, light that reaches it
  @location(5) uv:vec3f, // across, along, 1 for the underside, 2 for wood
  @location(6) @interpolate(flat) id:u32,
}
/** One shoot of a fork: where it starts, the ways across it, along it and up from it, and its length. */
struct XmasShoot { root:vec3f, across:vec3f, along:vec3f, up:vec3f, long:f32 }
/** Pairs of side shoots, as pairsOf in fir.ts has it, and how long they are against the one in the middle. */
fn xmasSides(v:XmasForkIn)->vec2f{
  let pairs=1.+min(2.,floor(v.root.w/.19));
  return vec2f(pairs,(v.light.w%4.)*(1.2-.2*pairs));
}
/** The young ends turn up to the light. */
fn xmasRise(v:XmasForkIn,t:f32)->vec3f{return vec3f(0.,.14*step(4.,v.light.w)*step(v.light.w,8.)*t*t,0.);}
/** \`hand\` is 0 for the shoot in the middle, -1 and 1 for those at its sides, whose pairs count from the trunk. */
fn xmasShoot(v:XmasForkIn,hand:f32,pair:f32)->XmasShoot{
  let along=v.along.xyz;
  let level=normalize(cross(along,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(along.y)>.98)));
  let up=cross(level,along)*cos(v.more.x)+level*sin(v.more.x);
  let across=cross(along,up);
  if(hand==0.){return XmasShoot(v.root.xyz,across,along,up,v.root.w);}
  let sides=xmasSides(v);
  let at=pair/sides.x;
  let own=hash(91.*v.light.x+7.*hand+13.*pair);
  let open=.78+.34*own;
  let way=normalize(along*cos(open)+across*hand*sin(open)+up*(.55*fract(17.*own)-.3));
  let top=normalize(up-way*dot(up,way));
  return XmasShoot(v.root.xyz+v.root.w*(along*at+xmasRise(v,at)),cross(way,top),way,top,v.root.w*sides.y*(.75+.5*fract(31.*own)));
}
/** The wood of a shoot. */
fn xmasSpine(v:XmasForkIn,shoot:XmasShoot,t:f32)->vec3f{return shoot.root+shoot.long*(shoot.along*t+xmasRise(v,t));}
struct XmasNeedle { p:vec3f, n:vec3f, side:vec3f, uv:vec3f, open:f32, young:f32, snow:f32, there:bool }
/** One corner of a needle, or of the wood in the middle. \`view\` is the way to the
 * eye or to the sun, \`pixel\` the meters that a pixel covers. */
fn xmasNeedle(v:XmasForkIn,view:vec3f,pixel:f32)->XmasNeedle{
  let own=xmasOwn(XMAS_FIR,0u);
  let bend=xmasOwn(XMAS_FIR,1u);
  let corner=v.index%4u;
  let end=select(0.,1.,corner==1u||corner==2u);
  let side=select(-1.,1.,corner>=2u);
  let quad=v.index/4u;
  let sides=xmasSides(v);
  let wood=1u+2u*u32(sides.x);
  var o:XmasNeedle;
  if(quad<wood){
    let hand=select(select(-1.,1.,quad%2u==0u),0.,quad==0u);
    let shoot=xmasShoot(v,hand,f32((max(quad,1u)-1u)/2u));
    let real=v.more.z*(1.-.4*end)*(1.-.3*abs(hand));
    let wide=max(real,.5*pixel);
    let face=normalize(cross(shoot.along,view)+vec3f(1e-5));
    // The needles on top grow over it.
    o.p=xmasSpine(v,shoot,end*1.01-.02)+face*side*wide-shoot.up*(real+.001);
    o.young=real/wide;
    o.n=normalize(view-shoot.along*dot(view,shoot.along)+vec3f(1e-5));
    o.side=face;
    o.uv=vec3f(side,end,2.);
    o.open=mix(v.light.y,v.light.z,end)*.6;
    o.there=hand==0.||sides.y>.05;
    return o;
  }
  let k=f32(quad-wood);
  o.there=k<v.more.w;
  if(!o.there){return o;}
  // Every number of needles, taken from the first, is spread evenly over all shoots.
  let bunch=1.+2.*sides.x*sides.y;
  let place=fract(k*.8191725+v.light.x)*bunch;
  let beside=max(0.,place-1.)/max(sides.y,.001);
  let hand=select(select(-1.,1.,fract(.5*beside)>=.5),0.,place<1.);
  let t=select(fract(beside),place,place<1.);
  let shoot=xmasShoot(v,hand,floor(.5*beside));
  let along=shoot.along;
  let up=shoot.up;
  let around=2.*fract(k*.6710436+v.light.x*7.31)-1.;
  let low=abs(around); // 0 on top of the twig, 1 below
  let r=fract(k*.5497005+v.light.x*3.7);
  let r2=fract(r*57.31);
  let flat=own.w*step(v.light.w,8.);
  let last=select(step(4.,v.light.w),1.,hand!=0.);
  let tilt=mix(3.1416*low,.28+1.36*pow(low,.7),flat);
  let out=up*cos(tilt)+shoot.across*sign(around)*sin(tilt);
  // Those on top lie forward, and those at the tip close around the bud.
  let ahead=bend.x*mix(1.,.55+.45*low,flat)*(1.-.62*t*t*t*last)+.22*(r-.5);
  let way=along*cos(ahead)+out*sin(ahead);
  let long=own.x*(.74+.4*r2)*mix(1.,.72+.28*low,flat)*(1.-.3*pow(abs(2.*t-1.),5.));
  // All needles together cover as much as the real ones, however few there are,
  // and none is thinner than a pixel.
  let real=own.z*v.root.w*bunch*own.y/v.more.w;
  let need=1.1*pixel;
  let keep=min(1.,real/need);
  let shown=select(1.,smoothstep(keep,keep-.12,(k+.5)/v.more.w),keep<1.);
  o.there=shown>0.;
  let wide=.5*max(real,need);
  let lifted=up+.5*out+along*.2;
  let face=normalize(lifted-way*dot(lifted,way));
  let above=dot(face,view);
  let turned=normalize(select(-face,face,above>0.)+view*.8);
  let across=normalize(cross(way,turned)+vec3f(1e-5));
  o.p=xmasSpine(v,shoot,.02+.98*t)+way*long*shown*end+mix(up,along,.4)*long*bend.y*end+across*side*wide*mix(.9,1.1,end);
  // Far away many needles share a pixel, and only the light on the whole spray is left.
  let blur=smoothstep(.0012,.008,pixel);
  let far=smoothstep(.004,.02,pixel);
  o.n=normalize(mix(select(-face,face,above>0.)+.4*out,up+.35*(1.-far)*out+.5*view,blur*(.7+.25*far)));
  o.side=across*(1.-blur);
  o.uv=vec3f(side,end,select(1.,0.,above>0.));
  o.open=mix(v.light.y,v.light.z,t)*mix(mix(.45,1.,end)*(1.-.45*low),.58,.8*far);
  o.young=last*smoothstep(.2,1.,t)*(.35+.65*end)*(.6+.4*r);
  // Snow is caught between the upper needles, over the wood, in patches. The ends of the needles stay green.
  if(v.more.y>0.){
    let q=xmasSpine(v,shoot,t);
    let gap=.5+.3*sin(43.*q.x+13.*q.y)*sin(39.*q.z-11.*q.y+3.*q.x)+.25*sin(97.*q.x-31.*q.z+60.*v.light.x);
    let each=(1.-smoothstep(.2,.45+.5*v.more.y,low))*mix(1.,.2+.6*v.more.y,end)*(.75+.25*r2);
    // From far away it is one pale spray, not white needles between green ones.
    o.snow=smoothstep(0.,.4,v.more.y+.12*t-.55*gap)*mix(each,(.38+.35*v.more.y)*select(.3,1.,above>0.),mix(.85*blur,1.,far));
    o.n=normalize(mix(o.n,up+vec3f(0.,.6,0.),.6*o.snow));
  }
  return o;
}
@vertex fn xmasForkVS(v:XmasForkIn)->XmasForkOut{
  let id=u32(v.along.w);
  let world=xmas.trees[id].place.xyz+v.root.xyz;
  let q=xmasNeedle(v,xmasView(world),xmasPixelSize(world));
  var o:XmasForkOut;
  if(!q.there){o.pos=vec4f(2.,2.,2.,1.);return o;}
  o.p=xmasPlace(q.p,id);
  o.pos=clip(o.p);
  o.local=q.p;
  o.n=q.n;
  o.side=q.side;
  o.uv=q.uv;
  o.id=id;
  let tone=.75+.5*fract(v.light.x*13.7);
  var paint=mix(xmasOwn(XMAS_FIR,2u).rgb,xmasOwn(XMAS_FIR,3u).rgb,q.young);
  if(q.uv.z==1.){paint=mix(paint,xmasOwn(XMAS_FIR,4u).rgb,.6);}
  // Wood that is thinner than a pixel takes the color of the needles around it.
  if(q.uv.z==2.){paint=mix(xmasOwn(XMAS_FIR,2u).rgb,xmasOwn(XMAS_FIR,5u).rgb,q.young);}
  o.paint=vec4f(mix(paint*tone,.75*XMAS_SNOW,q.snow),q.open);
  return o;
}
@vertex fn xmasForkSun(v:XmasForkIn)->@builtin(position) vec4f{
  let q=xmasNeedle(v,g.sun.xyz,.012);
  if(!q.there){return vec4f(2.,2.,2.,1.);}
  return xmasSunPlace(q.p,u32(v.along.w));
}
@fragment fn xmasForkFS(v:XmasForkOut)->ZonePixel{
  let line=fwidth(v.uv.x);
  if(xmasSunk(v.p)){discard;}
  let look=xmasOwn(XMAS_FIR,1u);
  let wood=v.uv.z==2.;
  let n=normalize(v.n+v.side*v.uv.x*.6);
  var m=xmasPlain(v.paint.rgb,n);
  // Close up a needle has a groove along its middle, and two pale stripes below.
  let x=abs(v.uv.x);
  let stripes=smoothstep(.1,.3,x)*(1.-smoothstep(.55,.75,x));
  m.paint*=1.+select(1.-smoothstep(.2,.7,line),0.,wood)*select(.5*smoothstep(0.,.4,x)-.4,1.1*stripes-.5,v.uv.z==1.);
  m.open=v.paint.a;
  m.thin=select(look.w,0.,wood);
  m.rough=select(mix(.65,.4,length(v.side)),.8,wood);
  m.coat=select(look.z*(.4+.6*length(v.side)),.1,wood);
  // Needles pass much light on to each other, and the sun shines through the
  // outer twigs. It comes out yellower than it went in.
  let ahead=sat(dot(-xmasView(v.p),g.sun.xyz));
  let sky=skyTint()*(.3+.7*g.ambient.x)*m.open*(.6+.42*n.y);
  let sun=lightColor()*shadow(v.p+g.sun.xyz*.16)*m.thin*(.07+.5*ahead*ahead*ahead);
  m.glow=gradeTarget(m.paint*(sky+vec3f(1.3,1.1,.45)*sun),g.plantGrade);
  return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasPadIn {
  @location(0) start:vec4f, // where it begins, tree
  @location(1) middle:vec4f, // its own number
  @location(2) end:vec4f, // columns of the mesh
  @location(3) form:vec4f, // half its width, its height, light at both ends
  @builtin(vertex_index) index:u32,
}
struct XmasPadOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32,
  @location(4) at:vec4f, // along, over, meters along, light
  @location(5) @interpolate(flat) high:f32,
}
/** Where a corner of the mesh is: along the pad, and over it from one hand to the other. */
fn xmasPadAt(v:XmasPadIn)->vec2f{
  let columns=u32(v.end.w);
  return vec2f(f32(v.index/(columns+1u))/(1.5*v.end.w),3.5*f32(v.index%(columns+1u))/v.end.w-.18);
}
fn xmasPadPoint(v:XmasPadIn,at:vec2f,pixel:f32)->vec3f{
  let s=at.x;
  let bend=2.*v.middle.xyz-.5*(v.start.xyz+v.end.xyz);
  let line=mix(mix(v.start.xyz,bend,s),mix(bend,v.end.xyz,s),s);
  let way=normalize(v.end.xyz-v.start.xyz+vec3f(1e-5,0.,0.));
  let across=normalize(vec3f(-way.z,0.,way.x)+vec3f(0.,0.,1e-5));
  let own=40.*v.middle.w;
  let c=cos(at.y);
  // It thins out toward the trunk and lies thick and round on the end, with an
  // uneven edge at each side.
  let round=select(pow(s/.7,.7),sqrt(max(0.,1.-pow((s-.7)/.3,2.))),s>.7);
  let wide=max(v.form.x,.8*pixel)*round*(1.+.26*sin(7.*s+own+1.4*c)+.17*sin(16.*s+2.7*own-2.*c));
  let high=max(v.form.y,.5*pixel)*round*(1.+.24*sin(9.*s+1.7*own)+.13*sin(21.*s+.7*own+3.*c));
  // Its edges sink in between the needles.
  return line+across*wide*c+vec3f(0.,high*(sin(at.y)-.25)-.3*wide*c*c+.4*xmasOwn(XMAS_FIR,0u).x*round,0.);
}
@vertex fn xmasPadVS(v:XmasPadIn)->XmasPadOut{
  let id=u32(v.start.w);
  let pixel=xmasPixelSize(xmas.trees[id].place.xyz+v.end.xyz);
  let at=xmasPadAt(v);
  let q=xmasPadPoint(v,at,pixel);
  // The ends are points, so look at the slopes a little inside them.
  let s=clamp(at.x,.04,.96);
  let along=xmasPadPoint(v,vec2f(s+.02,at.y),pixel)-xmasPadPoint(v,vec2f(s-.02,at.y),pixel);
  let over=xmasPadPoint(v,vec2f(s,at.y+.05),pixel)-xmasPadPoint(v,vec2f(s,at.y-.05),pixel);
  var o:XmasPadOut;
  o.p=xmasPlace(q,id);
  o.pos=clip(o.p);
  o.local=q;
  o.n=normalize(cross(along,over)+vec3f(0.,1e-9,0.));
  o.id=id;
  o.high=v.form.y;
  o.at=vec4f(at,at.x*distance(v.start.xyz,v.end.xyz)+9.*v.middle.w,mix(v.form.z,v.form.w,at.x)*(.55+.45*sat(sin(at.y))));
  return o;
}
@vertex fn xmasPadSun(v:XmasPadIn)->@builtin(position) vec4f{return xmasSunPlace(xmasPadPoint(v,xmasPadAt(v),.012),u32(v.start.w));}
@fragment fn xmasPadFS(v:XmasPadOut)->ZonePixel{
  // Needles break its edges, and a thin crust all over. What is finer than a pixel fades out.
  let pixel=length(fwidth(v.local))*g.sampling.x;
  let thin=1.-smoothstep(.006,.024,v.high);
  let c=cos(v.at.y);
  let edge=min(sat(sin(v.at.y)+.18),1.6*(1.-abs(2.*v.at.x-1.)));
  let ragged=(.9+.7*thin)*(noise(vec2f(110.*v.at.z,3.*c))-.5)+.8*(noise(vec2f(260.*v.at.z,7.*c+40.))-.5)*smoothstep(.012,.003,pixel)
    +(.25+.25*thin)*sin(1900.*v.at.z+16.*abs(c))*smoothstep(.0016,.0006,pixel);
  let depth=edge-.3-.25*thin-ragged;
  if(xmasSunk(v.p)||depth<0.){discard;}
  let view=xmasView(v.p);
  let n=normalize(v.n);
  // At the rim the needles show through.
  let paint=mix(1.4*xmasOwn(XMAS_FIR,3u).rgb,.8*XMAS_SNOW,.25+.75*smoothstep(0.,.3+.2*thin,depth));
  var m=xmasPlain(paint,n*select(-1.,1.,dot(n,view)>-.2));
  m.open=v.at.w;
  m.rough=.85;
  m.thin=.4;
  m.coat=.1;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}
`;var Te=`/** How bright a lamp is in the show, by its place on the wire. */
fn xmasLampShow(order:f32)->f32{
  let own=xmasOwn(XMAS_LIGHTS,0u);
  let beat=own.w;
  if(own.z==1.){return 1.-.8*pow(.5+.5*sin(beat*round(700.+900.*hash(order+7.))/1000.+6.28*hash(order)),3.);}
  if(own.z==2.){return .74+.26*sin(.6*beat-2.2*order/xmasOwn(XMAS_LIGHTS,1u).w);}
  if(own.z==3.){return .18+.82*pow(.5+.5*sin(.42*order-1.3*beat),2.);}
  return 1.;
}
fn xmasLampColor(order:f32)->vec3f{
  let which=u32(order)%u32(xmasOwn(XMAS_LIGHTS,7u).x);
  return xmasOwn(XMAS_LIGHTS,2u+which).rgb*xmasLampShow(order)*xmasOwn(XMAS_LIGHTS,0u).x;
}
/** How much of the lamps' light shows on other things: all of it at night, less
 * by day, and least when gold lamps add to a golden evening, where the needles
 * would lose their green. */
fn xmasLampPart()->f32{
  let sun=solarColor();
  let mean=xmasOwn(XMAS_LIGHTS,1u);
  let evening=mix(.42,.75,smoothstep(.15,.45,mean.b/max(.001,mean.r)));
  return mix(1.-.5*smoothstep(1.3,5.,sun.g*g.droplet.w),evening,smoothstep(2.,7.,sun.r/sun.b));
}
/** Lamps on this tree: trees below 3 m carry fewer, and smaller ones. */
fn xmasLampCount(id:u32)->f32{return floor(xmasOwn(XMAS_LIGHTS,1u).w*min(1.,xmas.trees[id].place.w/3.)+.5);}
fn xmasLampScale(id:u32)->f32{return pow(min(1.,xmas.trees[id].place.w/3.),.8);}
/** Meters from one lamp to the next. */
fn xmasLampSpacing(id:u32)->f32{return xmasOwn(XMAS_LIGHTS,7u).w*xmas.trees[id].place.w*sqrt(xmasOwn(XMAS_LIGHTS,1u).w/max(1.,xmasLampCount(id)));}
/** How deep a lamp sits in the tree, and how far off the even climb: stray() in lights.ts. */
fn xmasLampStray(order:f32)->vec2f{
  return vec2f(.44*pow(.5+.5*sin(.83*order+2.*sin(.19*order)),2.),.2*sin(.47*order+1.7*sin(.13*order)));
}
/** The tree's own lights on one of its pieces. The string climbs evenly, so the
 * height and the bearing tell the two lamps before and after on the turn below
 * and on the one above. Each fades out before another takes its place. All
 * others together give a warm glow from inside. */
fn xmasLampLight(m:XmasMatter,local:vec3f,id:u32,n:vec3f,view:vec3f)->vec3f{
  let glow=xmasOwn(XMAS_LIGHTS,0u).x;
  let mean=xmasOwn(XMAS_LIGHTS,1u);
  let way=xmasOwn(XMAS_LIGHTS,7u);
  let many=xmasLampCount(id);
  if(glow*many<=0.){return vec3f(0.);}
  let tree=xmas.trees[id];
  let tall=tree.place.w;
  let h=local.y/tall;
  let low=tree.form.w/tall;
  let r=length(local.xz);
  let out=vec3f(local.x,0.,local.z)/max(r,.001);
  let side=vec3f(-out.z,0.,out.x);
  let power=1.+way.z;
  let whole=pow(1.-low,power);
  let span=whole-pow(.045,power);
  let bearing=atan2(local.z,local.x+1e-5)/6.28318-tree.form.z;
  let turns=way.y*sqrt(many/mean.w);
  let turn=floor(turns*(h-low)-bearing);
  let reach=xmasLampSpacing(id);
  // On a small tree more twigs lie beside each lamp, so each gets less.
  let size=xmasLampScale(id);
  // Snow beside a lamp stays below white.
  let dull=m.paint*(1.-.7*m.metal)/(1.+1.2*m.paint);
  let tint=mix(vec3f(.25),m.paint,m.metal)*m.coat;
  let wrap=.35+.5*m.thin;
  var sum=vec3f(0.);
  for(var k=0.;k<2.;k+=1.){
    let at=low+(turn+k+bearing)/turns;
    let thin=pow(max(.001,1.-at),way.z);
    let place=many*(whole-max(0.,1.-at)*thin)/span-.5;
    let climb=span/(many*power*thin);
    let skin=tree.form.x*thin*min(1.,.72+2.4*at);
    for(var j=0.;j<2.;j+=1.){
      let order=floor(place)+j;
      if(order<0.||order>=many){continue;}
      let stray=xmasLampStray(order);
      let up=(order-place)*climb;
      let around=clamp(6.28318*turns*up,-2.,2.);
      // The foliage ends well inside or outside the outline. Beside a lamp this
      // piece tells where, as the lamp lies on the same twigs.
      let mine=skin*(1.-stray.x);
      let far=mix(clamp(r,.65*mine,1.25*mine),.92*mine,.2);
      let d=out*(far*(1.-.5*around*around)-r)+side*far*around+vec3f(0.,(at+up+stray.y/turns-h)*tall,0.);
      let d2=dot(d,d);
      let near=sat(1.-d2/(reach*reach));
      if(near<=0.){continue;}
      let l=d/sqrt(d2+1e-5);
      let face=sat((dot(n,l)+wrap)/(1.+wrap));
      let shine=pow(sat(dot(n,normalize(l+view))),mix(700.,8.,sqrt(m.rough)))*(1.-m.rough);
      sum+=xmasLampColor(order)*near*near*(dull*face*.03*size*size*size/(d2+.002*size*size)+tint*shine*7.);
    }
  }
  let skin=.92*tree.form.x*pow(sat(1.-h),way.z);
  let inside=1.-smoothstep(.45,1.05,r/max(.05,skin));
  // Below the boughs their light comes down on presents and snow.
  let under=smoothstep(low+.02,low-.03,h)*(.5+.5*n.y)*tree.form.x/(tree.form.x+3.*max(0.,r-.8*tree.form.x));
  let warm=(.16+.6*inside)*smoothstep(1.02,.9,h)*(.4+.6*m.open)+.55*under;
  // Shiny things mirror the lit boughs behind them.
  let behind=sat(.35-.8*dot(reflect(-view,n),out))*(1.-m.rough)*smoothstep(1.05,.95,h);
  return xmasLampPart()*(sum*(.5+.5*m.open)+(dull*warm+tint*behind*.32)*mean.rgb*glow*sqrt(mean.w/380.));
}

struct XmasWireOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32 }
struct XmasWireIn { @location(0) a:vec4f, @location(1) b:vec4f, @location(2) c:vec4f, @location(3) d:vec4f, @location(4) e:vec4f, @location(5) f:vec4f, @builtin(vertex_index) index:u32 }
/** Two insulated strands, twisted, over three stretches from lamp to lamp. */
@vertex fn xmasWireVS(v:XmasWireIn)->XmasWireOut{
  let id=u32(v.a.w);
  let row=v.index/7u;
  let part=min(row/12u,2u);
  let lamps=array<vec3f,6>(v.a.xyz,v.b.xyz,v.c.xyz,v.d.xyz,v.e.xyz,v.f.xyz);
  let a=lamps[part+1u];
  let b=lamps[part+2u];
  let leave=.5*(b-lamps[part]);
  let arrive=.5*(lamps[part+3u]-a);
  let t=f32(row-12u*part)/12.;
  let s=1.-t;
  let long=distance(a,b);
  let way=normalize(6.*s*t*(b-a)+s*(1.-3.*t)*leave+t*(3.*t-2.)*arrive+vec3f(0.,.0001,0.));
  // It hangs a little between the twigs.
  let q=a*(1.+2.*t)*s*s+b*(3.-2.*t)*t*t+leave*t*s*s-arrive*s*t*t-vec3f(0.,.4*long*s*t*(.3+.7*hash(v.b.w+f32(part)+3.)),0.);
  let angle=6.28318*f32(v.index%7u)/6.;
  let frame=xmasFrame(way);
  let n=frame*vec3f(cos(angle),0.,sin(angle));
  let twist=abs(cos(angle-long*t*170.));
  let wide=max(.0011*(1.+twist)*xmasLampScale(id),.55*xmasPixelSize(xmas.trees[id].place.xyz+q));
  let p=xmasPlace(q+n*wide,id);
  return XmasWireOut(clip(p),p,q,n,id);
}
@fragment fn xmasWireFS(v:XmasWireOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var m=xmasPlain(vec3f(.016,.062,.026),normalize(v.n));
  m.rough=.38;
  m.open=.6;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

/** 0 for a clear mini lamp, 1 for a fat painted one. */
fn xmasLampFat()->f32{return smoothstep(1.15,2.2,xmasOwn(XMAS_LIGHTS,0u).y);}
fn xmasLampSize(id:u32)->f32{return .0062*xmasOwn(XMAS_LIGHTS,0u).y*xmasLampScale(id);}
/** Outline of socket and glass, from -1 at the wire over 0 at the rim of the
 * socket to 1 at the tip: along and across, in radii of the glass. */
fn xmasLampForm(t:f32,fat:f32)->vec2f{
  if(t<0.){
    let rim=smoothstep(-.22,-.12,t);
    return vec2f(mix(2.6,2.,fat)*(1.+t),mix(.78+.22*rim,.7+.16*rim,fat)*smoothstep(-1.02,-.9,t));
  }
  let mini=.8*sqrt(max(0.,1.-t*t*t));
  let old=pow(max(0.,1.-t),.62)*(.6+1.3*sqrt(t));
  return vec2f(mix(2.6+3.3*t,2.+4.1*t,fat),mix(mini,old,fat));
}
struct XmasBulbOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32, @location(4) t:f32, @location(5) @interpolate(flat) light:vec3f, @location(6) @interpolate(flat) along:vec3f }
@vertex fn xmasBulbVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) what:vec4f)->XmasBulbOut{
  let id=u32(at.w);
  let fat=xmasLampFat();
  let row=f32(index/13u);
  // Five rows for the socket. The rest lie closer together at the tip.
  let k=(row-5.)/9.;
  let t=select(k*(1.6-.6*k),row/5.-1.,row<5.);
  let a=6.28318*f32(index%13u)/12.;
  let form=xmasLampForm(t,fat);
  let slope=xmasLampForm(min(1.,t+.01),fat)-xmasLampForm(t-.01,fat);
  let frame=xmasFrame(what.xyz);
  let across=frame*vec3f(cos(a),0.,sin(a));
  let n=normalize(across*max(.0001,slope.x)-what.xyz*slope.y);
  let size=max(xmasLampSize(id),.6*xmasPixelSize(xmas.trees[id].place.xyz+at.xyz));
  let q=at.xyz+(what.xyz*form.x+across*form.y)*size;
  let p=warp(xmasWorld(at.xyz,id)+q-at.xyz);
  return XmasBulbOut(clip(p),p,q,n,id,t,xmasLampColor(what.w),what.xyz);
}
@fragment fn xmasBulbFS(v:XmasBulbOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let n=normalize(v.n);
  let view=xmasView(v.p);
  let fat=xmasLampFat();
  if(v.t<0.){
    var m=xmasPlain(vec3f(.01,.042,.018),n);
    m.rough=.42;
    m.glow=v.light*.12*smoothstep(-.3,0.,v.t);
    return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
  }
  let hue=v.light/max(.001,max(v.light.r,max(v.light.g,v.light.b)));
  let power=max(v.light.r,max(v.light.g,v.light.b));
  // How near the line of sight passes the filament.
  let middle=sat(dot(n,normalize(view-v.along*dot(view,v.along)+vec3f(0.,.0001,0.))));
  var m=xmasPlain(mix(vec3f(.05),vec3f(.16),fat)*(.15+hue),n);
  m.rough=.06;
  m.coat=1.;
  let wire=exp(-pow((v.t-.4)/.24,2.))*pow(middle,22.);
  let clear=hue*(.35+1.5*middle*middle)*(1.-.45*v.t)+mix(hue,vec3f(1.,.9,.74),.55)*9.*wire;
  let painted=hue*(.16+1.25*pow(middle,1.6)*(1.-.6*v.t*v.t))+mix(hue,vec3f(1.,.9,.74),.2)*1.7*exp(-pow((v.t-.34)/.2,2.))*pow(middle,9.);
  m.glow=power*mix(clear,painted,fat);
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasHaloOut { @builtin(position) pos:vec4f, @location(0) uv:vec2f, @location(1) @interpolate(flat) light:vec3f, @location(2) @interpolate(flat) heart:vec3f }
struct XmasHaloIn {
  @location(0) a:vec4f, @location(1) alongA:vec4f, @location(2) b:vec4f, @location(3) alongB:vec4f,
  @location(4) c:vec4f, @location(5) alongC:vec4f, @location(6) d:vec4f, @location(7) alongD:vec4f, @builtin(vertex_index) index:u32
}
/** The glow in the eye around each lamp. A few pixels wide at the least, and
 * dimmer where that is more than the lamp covers. */
@vertex fn xmasHaloVS(v:XmasHaloIn)->XmasHaloOut{
  let index=v.index;
  let at=array<vec4f,4>(v.a,v.b,v.c,v.d)[index/4u];
  let what=array<vec4f,4>(v.alongA,v.alongB,v.alongC,v.alongD)[index/4u];
  if(at.w<0.){return XmasHaloOut(vec4f(0.),vec2f(0.),vec3f(0.),vec3f(0.));}
  let id=u32(at.w);
  let c=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u];
  let size=xmasLampSize(id);
  let fat=xmasLampFat();
  let q=xmasPlace(at.xyz+what.xyz*size*3.8,id);
  let pixel=xmasPixelSize(q);
  let view=xmasView(q);
  let side=normalize(cross(view,vec3f(0.,1.,.01)));
  // The heart is the lamp itself, once it is too small to be drawn as a thing.
  let heart=max(1.5*size,.95*pixel);
  let wide=max(.045*xmasLampScale(id)+4.*size,5.5*pixel);
  let small=smoothstep(1.6,.8,size/pixel);
  let shown=pow(min(1.,size/(.5*pixel)),1.4);
  let p=q+view*(2.*size+.01)+(side*c.x+cross(side,view)*c.y)*wide;
  // What the haze leaves of it.
  let clear=max(vec3f(0.),atmospheric(q,vec3f(1.))-atmospheric(q,vec3f(0.)));
  let light=xmasLampColor(what.w)*clear*shown;
  // Halos that would run into each other are fainter, so that each lamp stays a point.
  let room=.5*xmasLampSpacing(id)/wide;
  let part=xmasLampPart();
  let soft=mix(.3,.17,fat)*min(1.,room*room)*part;
  return XmasHaloOut(select(clip(p),vec4f(0.),xmasSunk(q)),c,light,vec3f(wide/heart,mix(mix(.8,.12,fat),5.5,small)*sqrt(part),soft));
}
@fragment fn xmasHaloFS(v:XmasHaloOut)->ZonePixel{
  let r=length(v.uv);
  let soft=pow(sat(1.-r),2.6)*v.heart.z;
  let core=exp(-pow(r*v.heart.x,2.))*sat(4.-4.*r);
  let power=max(v.light.r,max(v.light.g,v.light.b));
  return zonePixel(vec4f(v.light*(soft+core*v.heart.y)+power*vec3f(1.,.86,.66)*core*core*core*.3*v.heart.y,0.),Z_PROPS);
}
`;var Le=`// Glass balls and small ornaments. Each hangs from a place on a twig, upright by
// its weight, and is drawn in measures of its own: 1 is its size in meters.
struct XmasHung {
  @location(0) at:vec4f, // where it hangs, size
  @location(1) paint:vec4f, // color, tree
  @location(2) accent:vec4f, // second color, finish: see xmasGlassFS and xmasFigureFS
  @location(3) more:vec4f, // kind, its own number, bearing of its front, meters from the hook to its origin
  @location(4) form:vec4f, // columns of the mesh, sky that reaches it, pattern or rods, unused
  @builtin(vertex_index) index:u32,
}
struct XmasHungOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f,
  @location(3) q:vec3f, // place in its own measures: x right, y up, z to its front
  @location(4) uv:vec2f, // around and along, 0 to 1
  @location(5) @interpolate(flat) paint:vec4f, @location(6) @interpolate(flat) accent:vec4f,
  @location(7) @interpolate(flat) more:vec4f, @location(8) @interpolate(flat) form:vec4f,
}
/** Its own axes in those of the tree, turned and swinging a little in the wind. */
fn xmasTurned(q:vec3f,v:XmasHung,live:f32)->vec3f{
  let t=xmas.more.w;
  let phase=6.283*v.more.y;
  let wind=xmas.more.y*live;
  let a=v.more.z+wind*.25*sin(.41*t+phase);
  let d=vec3f(sin(a),0.,-cos(a))*q.x+vec3f(0.,q.y,0.)+vec3f(cos(a),0.,sin(a))*q.z;
  let tilt=wind*.1*vec2f(sin(1.9*t+1.7*phase)+.4*sin(2.7*t+phase),sin(1.6*t+2.3*phase));
  return d+vec3f(-tilt.x*d.y,tilt.x*d.x+tilt.y*d.z,-tilt.y*d.y);
}
/** Share of fresh snow on a face that looks up this much. A dusting leaves ornaments bare. */
fn xmasCap(up:f32)->f32{
  let load=smoothstep(.3,.95,xmas.more.x);
  let edge=mix(1.05,.42,load);
  return smoothstep(edge-.04,edge+.14,up)*step(.001,load);
}
fn xmasHungAt(v:XmasHung,q:vec3f,n:vec3f,live:f32)->array<vec3f,2>{
  let face=xmasTurned(n,v,live);
  let heap=v.at.w*.2*xmasCap(face.y)*smoothstep(.3,1.,xmas.more.x);
  return array<vec3f,2>(xmasTurned(q*v.at.w-vec3f(0.,v.more.w,0.),v,live)+vec3f(0.,heap,0.),face);
}
fn xmasHungOut(v:XmasHung,q:vec3f,n:vec3f,uv:vec2f)->XmasHungOut{
  let id=u32(v.paint.w);
  let d=xmasHungAt(v,q,n,1.);
  // All of it moves with its hook, so that it keeps its shape.
  let p=warp(xmasWorld(v.at.xyz,id)+d[0]);
  return XmasHungOut(clip(p),p,v.at.xyz+d[0],d[1],q,uv,v.paint,v.accent,v.more,v.form);
}
fn xmasHungSun(v:XmasHung,q:vec3f,n:vec3f)->vec4f{return xmasSunPlace(v.at.xyz+xmasHungAt(v,q,n,0.)[0],u32(v.paint.w));}

/** The light of all lamps together, and of one of them. */
fn xmasLampsMean()->vec3f{return xmasOwn(XMAS_LIGHTS,1u).rgb*xmasOwn(XMAS_LIGHTS,0u).x*xmasOwn(XMAS_BAUBLES,0u).y;}
fn xmasLampSeen(own:f32)->vec3f{
  return xmasOwn(XMAS_LIGHTS,2u+u32(4.99*fract(own*41.))).rgb*xmasLampShow(floor(own*900.))*xmasOwn(XMAS_LIGHTS,0u).x;
}
/** What a mirror on the tree sees in a direction: the scene, the dark boughs on
 * the side of the trunk, and the lamps on them. The lamps stand in fixed places
 * around each ornament. \`blur\` is the width in radians of all that one pixel sees. */
fn xmasAround(dir:vec3f,local:vec3f,seed:f32,rough:f32,blur:f32,open:f32)->vec3f{
  let wide=sqrt(blur*blur+rough*rough*.8);
  let level=log2(max(1.,blur*f32(textureDimensions(radianceMap).y)/PI))/7.;
  // A little soft at the least: the ball draws half the sky together, and thin clouds would look like scratches.
  let sky=environment(dir,max(.46,max(1.8*rough,level)))*mix(1.6,.4,smoothstep(.1+wide,-.25-wide,dir.y));
  let out=normalize(vec3f(local.x,.3*length(local.xz)+.001,local.z));
  // The tips of the boughs stand out against the sky.
  let at=dir*9.+61.*seed;
  let tips=.7*(noise(at.xy)+noise(at.zy)-1.);
  let soft=1./(1.+170.*blur*blur+130.*pow(rough,3.));
  let depth=dot(dir,out)-.7*(1.-open)+.6*tips*soft;
  let boughs=max(smoothstep(.1+wide,-.1-wide,depth),.85*smoothstep(.6,.86,dir.y+.5*tips*soft));
  let snow=xmas.more.x*mix(.4,smoothstep(.35,.7,noise(at.zx*1.3+at.y)),soft);
  let relief=.35+3.2*(tips+.5)*(tips+.5)*soft+.8*(1.-soft);
  let green=(mix(vec3f(.02,.07,.028),XMAS_SNOW*.45,snow)*skyTint()*.5*open+mix(vec3f(.17,.21,.09),XMAS_SNOW*.5,snow)*xmasLampsMean())*relief;
  var seen=mix(sky,green,boughs);

  // One lamp in each cell of a net of directions, in rows like the string that carries them.
  let turn=atan2(dir.z,dir.x)/6.28318+.5;
  let rise=(asin(clamp(dir.y,-1.,1.))+.16*sin(12.5664*turn+6.*seed))/PI*8.+4.;
  let row=floor(rise);
  let ring=max(.25,cos((row-3.5)*PI/8.));
  let many=ceil(14.*ring);
  let along=turn*many;
  let cell=floor(along);
  let own=hash(cell+31.*row+97.*seed);
  let off=(vec2f(along-cell,rise-row)-.5-.4*(vec2f(own,hash(own*713.+3.))-.5))*vec2f(6.28318*ring/many,PI/8.);
  // Some are close by, most are farther off.
  let close=pow(fract(own*7.3),3.);
  let small=.016+.03*close;
  let spread=sqrt(small*small+wide*wide*.5);
  let inside=smoothstep(.5,.3,max(abs(along-cell-.5),abs(rise-row-.5)));
  let point=(.35+close)*exp(-dot(off,off)/(spread*spread))*small*small/(spread*spread)*inside;
  let lit=step(fract(own*29.7),xmasOwn(XMAS_BAUBLES,0u).x);
  seen+=xmasLampSeen(own)*lit*boughs*20.*mix(point,.004,smoothstep(.08,.22,spread));
  // The nearest lamp hangs above and a little to one side, and lights the glass around its picture.
  let side=select(-1.,1.,fract(seed*17.)>.5);
  let near=normalize(out*1.1+vec3f(-out.z,0.,out.x)*side*(.4+.4*fract(seed*5.))+vec3f(0.,.8,0.));
  let gap=acos(clamp(dot(dir,near),-1.,1.));
  let size=.0025+wide*wide*.5;
  return seen+xmasLampSeen(seed)*xmasOwn(XMAS_BAUBLES,0u).y*(18.*pow(.0025/size,.55)*exp(-gap*gap/size)+.26*exp(-gap*gap*3.)+.03);
}

/** How far the skin turns within a pixel, in radians: that wide a piece of the world is in it. */
fn xmasBend(n:vec3f)->f32{return min(.7,max(length(dpdx(n)),length(dpdy(n)))*g.sampling.x);}
/** Glass, metal and lacquer. */
struct XmasGlaze {
  paint:vec3f, n:vec3f, rough:f32,
  metal:f32, // silvered from behind: reflections take the color
  coat:f32, // clear and hard on the outside: white reflections, strongest at the rim
  dull:f32, // share of the color that shows in any light
  spark:f32, // glitter
}
fn xmasGlazed(z:XmasGlaze,v:XmasHungOut,bend:f32,open:f32,extra:vec3f)->ZonePixel{
  let view=xmasView(v.p);
  let n=normalize(z.n+view*max(0.,.03-dot(z.n,view)));
  let nv=sat(dot(n,view));
  let rough=pow(pow(z.rough,4.)+.35*bend*bend,.25);
  let rim=z.coat*(.04+.96*pow(1.-nv,5.))*(1.-.7*z.rough);
  let tint=z.paint*z.metal*(1.-rim)+rim;
  let snow=xmasCap(normalize(v.n).y+.22*(noise(v.local.xz*140.)-.5));
  var shine=xmasAround(reflect(-view,n),v.local,v.more.y,z.rough,2.*bend,open)*tint;
  shine+=lightColor()*shadow(v.p+n*.03)*min(ggx(n,view,max(.08,rough),.04),8.)*(tint+.25*z.coat);
  // A ball of a few pixels has no picture in it any more, but still its color.
  let dull=min(1.,z.dull*(1.+.9*smoothstep(.07,.28,bend)));
  var m=xmasPlain(mix(z.paint*dull,XMAS_SNOW,snow),normalize(mix(n,vec3f(0.,1.,0.),.35*snow)));
  m.rough=mix(z.rough,1.,snow);
  m.coat=0.;
  // The side of the tree and the belly lie in the shade.
  m.open=open*mix(.25,1.,smoothstep(-.7,.8,dot(n,normalize(vec3f(v.local.x,.7*length(v.local.xz)+.001,v.local.z)))));
  m.glow=(shine+extra+z.paint*z.spark)*(1.-snow);
  return xmasPixel(m,v.p,v.local,u32(v.paint.w),41.,v.pos);
}
/** Coverage of a painted band around d=0, with its edges as soft as a pixel. */
fn xmasBand(d:f32,half:f32,pixel:f32)->f32{return sat((half-abs(d))/pixel+.5)*min(1.,2.*half/pixel);}
/** Flakes of glitter in a skin at q, each tilted its own way. They grow with the
 * distance, so that none is finer than a pixel, and then calm down to a sheen. */
fn xmasGlitter(q:vec3f,n:vec3f,view:vec3f,pixel:f32,seed:f32)->f32{
  let level=clamp(log2(.6/pixel),2.,6.6);
  let near=normalize(view+vec3f(.3*sin(9.*seed),.8,.3*cos(9.*seed)));
  var sum=0.;
  for(var k=0u;k<2u;k++){
    let cell=floor(q*exp2(floor(level)+f32(k)));
    let id=dot(cell,vec3f(1.,57.,113.))+31.*seed;
    let tilt=vec3f(hash(id),hash(id+17.3),hash(id+41.9))-.5;
    let face=sat(dot(normalize(n+1.1*tilt),near));
    sum+=(.35+.9*hash(id+5.1)+6.*pow(face,48.))*select(1.-fract(level),fract(level),k==1u);
  }
  return mix(1.05,sum,smoothstep(2.6,4.6,level));
}

/** Skin of a glass body: 0 ball, 1 drop, 2 onion with a spire below, 3 ball with
 * a pressed star in front. a goes around, b from pole to pole. */
fn xmasGlassSkin(kind:u32,a:f32,b:f32)->vec3f{
  let ring=vec3f(sin(a),0.,cos(a))*sin(b);
  if(kind==1u){return ring*1.13*pow(max(0.,sin(.5*b)),.8)+vec3f(0.,.12+1.22*cos(b),0.);}
  if(kind==2u){
    let low=sat((b/PI-.58)/.42);
    return ring*(1.-.62*smoothstep(0.,.75,low))+vec3f(0.,.86*cos(b)-.78*low*low,0.);
  }
  if(kind==3u){
    let far=sin(b);
    var z=cos(b);
    if(b<.72){
      let t=far/sin(.72);
      z=cos(.72)-(1.-t)*(.42+.13*cos(8.*a)*sin(PI*t));
    }
    return vec3f(ring.x,ring.z,z);
  }
  return ring+vec3f(0.,cos(b),0.);
}
fn xmasGlassPoint(v:XmasHung)->array<vec3f,3>{
  let fine=u32(v.form.x);
  let kind=u32(v.more.x);
  let uv=vec2f(f32(v.index%(fine+1u)),2.*f32(v.index/(fine+1u)))/v.form.x;
  let a=6.28318*uv.x;
  let b=PI*uv.y;
  let c=clamp(b,.03,PI-.03);
  let n=normalize(cross(xmasGlassSkin(kind,a,c+.02)-xmasGlassSkin(kind,a,c-.02),xmasGlassSkin(kind,a+.02,c)-xmasGlassSkin(kind,a-.02,c)));
  return array<vec3f,3>(xmasGlassSkin(kind,a,b),select(n,-n,kind==3u),vec3f(uv,0.));
}
@vertex fn xmasGlassVS(v:XmasHung)->XmasHungOut{
  let s=xmasGlassPoint(v);
  return xmasHungOut(v,s[0],s[1],s[2].xy);
}
@vertex fn xmasGlassSun(v:XmasHung)->@builtin(position) vec4f{
  let s=xmasGlassPoint(v);
  return xmasHungSun(v,s[0],s[1]);
}
/** Finish: 0 is mirror glass, 1 satin, 2 glitter all over. */
@fragment fn xmasGlassFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let q=v.q;
  let pixel=max(1e-4,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x);
  let bend=xmasBend(v.n);
  let a=atan2(q.x,q.z);
  let far=max(.12,length(q.xz));
  let kind=u32(v.form.z);
  // Painted on: a belt, a swirl, icing that runs down, fine rings, or dots.
  var trim=0.;
  if(kind==1u){
    trim=max(xmasBand(q.y,.2,pixel),xmasBand(abs(q.y)-.3,.022,pixel));
  }else if(kind==2u){
    trim=xmasBand(fract(a*.7958+q.y*.8+v.more.y)-.5,.23,pixel*(.8/far+.8));
  }else if(kind==3u){
    trim=sat((q.y-.42-.13*sin(7.*a+9.*v.more.y)-.07*sin(3.*a))/(pixel*1.6)+.5);
  }else if(kind==4u){
    trim=xmasBand((fract(q.y*4.5+.5)-.5)/4.5,.02,pixel)*smoothstep(.85,.75,abs(q.y));
  }else if(kind==5u){
    let row=floor(q.y*3.6+.5);
    let many=max(4.,round(11.*sqrt(max(0.,1.-row*row/12.96))));
    let along=(fract(a/6.28318*many+.5*abs(row%2.))-.5)*6.28318*far/many;
    trim=sat((.055-length(vec2f(along,q.y-row/3.6)))/pixel+.5);
  }
  let dented=u32(v.more.x)==3u;
  if(dented){
    // A star of foil on the eight pleats of the dent, and a ring around it.
    let far=length(q.xy);
    let point=abs(2.*fract(atan2(q.x,q.y)*1.27324+.5)-1.);
    trim=max(sat((mix(.27,.6,point)-far)/(1.6*pixel)+.5),xmasBand(far-.68,.03,pixel))*step(0.,q.z);
  }
  let satin=min(v.accent.w,1.);
  let all=sat(v.accent.w-1.);
  let paint=mix(v.paint.rgb,v.accent.rgb,trim);
  let pressed=f32(dented)*trim;
  let grain=max(all*(1.-trim),trim*(1.-pressed)*(1.-.8*all));
  let n=normalize(v.n);
  var z=XmasGlaze(paint,n,mix(mix(.03,.34,satin),.6,grain),mix(mix(.95,.62,satin),.3,grain),mix(mix(1.,.35,satin),.1,grain),mix(mix(.3,.5,satin),.7,grain),0.);
  if(grain>.01){
    let flakes=xmasGlitter(q,n,xmasView(v.p),pixel,v.more.y);
    let light=dot(skyTint()*.3+xmasLampsMean()*.8+lightColor()*.05,vec3f(.33));
    z.dull*=mix(1.,.3+.7*min(flakes,1.6),grain);
    z.spark=grain*max(0.,flakes-1.)*light*.8;
  }
  return xmasGlazed(z,v,bend,v.form.y,vec3f(0.));
}

// A metal cap, its loop, and the wire hook over the twig. The rows of the mesh go
// along all three. Where one ends and the next begins, a ring has no width.
const XMAS_CAP=array<vec4f,5>(vec4f(0.,.17,0.,1.),vec4f(.15,.17,.4,.9),vec4f(.18,.14,.9,.4),vec4f(.2,.005,1.,0.),vec4f(.15,-.05,.3,-1.));
fn xmasHookPoint(v:XmasHung)->array<vec3f,2>{
  let fine=u32(v.form.x);
  let row=v.index/(fine+1u);
  let a=6.28318*f32(v.index%(fine+1u))/v.form.x;
  let size=v.at.w;
  let neck=-v.more.w;
  if(row<5u){
    let s=XMAS_CAP[row]*vec4f(v.more.x,v.more.x,1.,1.);
    let crimp=select(1.,1.+.05*cos(a*.5*v.form.x),row==3u);
    return array<vec3f,2>(vec3f(sin(a)*s.x*crimp*size,s.y*size+neck,cos(a)*s.x*crimp*size),vec3f(sin(a)*s.z,s.w,cos(a)*s.z));
  }
  let top=neck+.17*v.more.x*size;
  let eye=.085*size;
  var c=vec3f(0.);
  var out=vec3f(1.,0.,0.);
  var side=vec3f(0.,0.,1.);
  var end=false;
  if(row<16u){
    let t=6.28318*f32(clamp(row,6u,15u)-6u)/9.;
    out=vec3f(sin(t),-cos(t),0.);
    c=vec3f(0.,top+eye*.8,0.)+out*eye;
    end=row==5u;
  }else{
    // Up from the loop, over the twig, and a little way down behind it.
    let t=f32(clamp(row,17u,26u)-17u)/9.;
    let twig=.011+.05*size;
    let over=twig*.6;
    side=vec3f(1.,0.,0.);
    if(t<.36){
      out=vec3f(0.,0.,1.);
      c=vec3f(0.,mix(top+eye*1.7,over,t/.36),0.);
    }else{
      let turn=min(1.,(t-.36)/.5)*3.6;
      out=vec3f(0.,sin(turn),cos(turn));
      c=vec3f(0.,over,-twig)+out*twig;
    }
    end=row==16u||row==27u;
  }
  let wire=select(max(.016*size,.4*xmasPixelSize(xmas.trees[u32(v.paint.w)].place.xyz+v.at.xyz)),0.,end);
  let n=out*cos(a)+side*sin(a);
  return array<vec3f,2>(c+n*wire,n);
}
@vertex fn xmasHookVS(v:XmasHung)->XmasHungOut{
  let id=u32(v.paint.w);
  let s=xmasHookPoint(v);
  let d=xmasTurned(s[0],v,1.);
  let p=warp(xmasWorld(v.at.xyz,id)+d);
  return XmasHungOut(clip(p),p,v.at.xyz+d,xmasTurned(s[1],v,1.),s[0]/v.at.w,vec2f(0.),v.paint,v.accent,v.more,v.form);
}
@vertex fn xmasHookSun(v:XmasHung)->@builtin(position) vec4f{return xmasSunPlace(v.at.xyz+xmasTurned(xmasHookPoint(v)[0],v,0.),u32(v.paint.w));}
@fragment fn xmasHookFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  return xmasGlazed(XmasGlaze(v.paint.rgb,normalize(v.n),.22,.85,.4,.25,0.),v,xmasBend(v.n),v.form.y,vec3f(0.));
}

// The small ornaments. The numbers are those of \`figures\` in baubles.ts.
const XMAS_CANE=0u; const XMAS_BELL=1u; const XMAS_STAR=2u; const XMAS_RODS=3u; const XMAS_ICICLE=4u; const XMAS_CONE=5u;
const XMAS_HEART=6u; const XMAS_COOKIE=7u; const XMAS_ACORN=8u; const XMAS_MUSHROOM=9u; const XMAS_SWEET=10u;
// Turned pieces: radius and height, from the top down. They start at xmasLathe.
const XMAS_TURNED=array<vec2f,61>(
  // Bell: outside, lip, inside, clapper.
  vec2f(0.,0.),vec2f(.2,-.02),vec2f(.36,-.13),vec2f(.45,-.35),vec2f(.49,-.65),vec2f(.55,-.92),vec2f(.68,-1.15),vec2f(.86,-1.3),vec2f(.88,-1.36),vec2f(.8,-1.37),
  vec2f(.6,-1.15),vec2f(.48,-.9),vec2f(.4,-.4),vec2f(0.,-.2),vec2f(0.,-1.25),vec2f(.14,-1.29),vec2f(.2,-1.42),vec2f(.14,-1.55),vec2f(0.,-1.6),
  // Acorn: stalk, cup, nut.
  vec2f(0.,0.),vec2f(.07,0.),vec2f(.06,-.12),vec2f(.12,-.2),vec2f(.42,-.24),vec2f(.63,-.4),vec2f(.68,-.6),vec2f(.62,-.7),vec2f(.55,-.7),vec2f(.56,-.95),vec2f(.47,-1.25),vec2f(.28,-1.5),vec2f(.07,-1.6),vec2f(.03,-1.7),vec2f(0.,-1.72),
  // Mushroom: hat, gills, stem with a ring.
  vec2f(0.,0.),vec2f(.34,-.04),vec2f(.64,-.2),vec2f(.83,-.46),vec2f(.86,-.64),vec2f(.76,-.7),vec2f(.5,-.62),vec2f(.2,-.6),vec2f(.18,-.8),vec2f(.34,-.88),vec2f(.19,-.94),vec2f(.2,-1.25),vec2f(.28,-1.55),vec2f(.2,-1.7),vec2f(0.,-1.72),
  // Wrapped sweet, lying: paper, sweet, paper.
  vec2f(0.,-.86),vec2f(.4,-1.08),vec2f(.3,-.86),vec2f(.1,-.6),vec2f(.34,-.48),vec2f(.47,-.26),vec2f(.5,0.),vec2f(.47,.26),vec2f(.34,.48),vec2f(.1,.6),vec2f(.3,.86),vec2f(0.,.86));
fn xmasLathe(kind:u32)->vec2u{
  if(kind==XMAS_BELL){return vec2u(0u,19u);}
  if(kind==XMAS_ACORN){return vec2u(19u,15u);}
  if(kind==XMAS_MUSHROOM){return vec2u(34u,15u);}
  return vec2u(49u,12u);
}
/** Outline of a flat piece around its middle. */
fn xmasOutline(kind:u32,a:f32)->vec2f{
  let d=vec2f(sin(a),cos(a));
  if(kind==XMAS_HEART){
    return vec2f(16.*d.x*d.x*d.x,13.*d.y-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.)*.06;
  }
  // The gingerbread man: from his belly to the end of his head, arms and legs.
  let limbs=array<vec3f,5>(vec3f(0.,.62,.36),vec3f(.68,.2,.2),vec3f(-.68,.2,.2),vec3f(.36,-.76,.23),vec3f(-.36,-.76,.23));
  var far=.36;
  for(var i=0u;i<5u;i++){
    let limb=limbs[i].xy;
    let long=length(limb);
    let along=dot(d,limb)/long;
    let edge=limbs[i].z/max(1e-3,abs(d.x*limb.y-d.y*limb.x)/long);
    if(along>0.){far=max(far,select(edge,long*along+sqrt(max(0.,limbs[i].z*limbs[i].z-long*long*(1.-along*along))),edge*along>long));}
  }
  return d*far;
}
/** Meters along a cane for a row of its mesh: closer together at the round ends. */
fn xmasCaneAt(row:f32)->f32{
  let edge=min(row,26.-row);
  let s=select(.1+(edge-3.)*.1375,.1*(1.-sqrt(max(0.,1.-edge*edge/9.))),edge<3.);
  return select(s,2.95-s,row>13.);
}
/** The skin of a figure, its loop at the origin. c goes around, row along. */
fn xmasFigureSkin(kind:u32,c:f32,row:f32,seed:f32)->vec3f{
  let a=6.28318*c;
  if(kind==XMAS_CANE){
    // Up the stick and around the crook that lies on the twig.
    let s=xmasCaneAt(row);
    let bend=clamp((s-1.72)/.31,0.,PI);
    let out=vec3f(-cos(bend),sin(bend),0.);
    let rest=vec2f(min(0.,s-1.72),max(0.,s-1.72-.31*PI));
    let end=min(s,2.95-s)/.1;
    let wide=.105*sqrt(max(0.,1.-pow(1.-min(1.,end),2.)));
    let p=out*.31+vec3f(0.,-.205+rest.x-rest.y,0.)+(out*cos(a)+vec3f(0.,0.,sin(a)))*wide;
    return vec3f(p.x*.98-p.y*.18,p.x*.18+p.y*.98,p.z);
  }
  if(kind==XMAS_ICICLE){
    let t=row/22.;
    return vec3f(sin(a),0.,cos(a))*.19*pow(max(0.,1.-t),.8)*min(1.,.5+9.*t)*(1.+.2*cos(3.*a+15.*t))+vec3f(.05*sin(5.*t+6.*seed)*t,-2.4*t,0.);
  }
  if(kind==XMAS_HEART||kind==XMAS_COOKIE){
    let s=array<f32,8>(0.,.55,.84,.96,1.,.96,.8,0.)[u32(clamp(row,0.,7.))];
    let next=array<f32,8>(0.,.55,.84,.96,1.,.96,.8,0.)[u32(clamp(row+1.,0.,7.))];
    let t=mix(s,next,fract(row));
    let thick=.13*sqrt(max(0.,1.-pow(t,select(9.,5.,kind==XMAS_COOKIE))));
    return vec3f(xmasOutline(kind,a)*t+vec2f(0.,-.98),select(-1.,1.,row<4.)*thick);
  }
  let span=xmasLathe(kind);
  let k=u32(clamp(row,0.,f32(span.y-1u)));
  let s=mix(XMAS_TURNED[span.x+k],XMAS_TURNED[span.x+min(k+1u,span.y-1u)],row-f32(k));
  if(kind==XMAS_SWEET){
    let fold=1.+.2*cos(7.*a)*smoothstep(.6,.8,abs(s.y));
    return vec3f(s.y,-.5+sin(a)*s.x*fold,cos(a)*s.x*fold);
  }
  return vec3f(sin(a)*s.x,s.y,cos(a)*s.x);
}
/** Flat straws and the branches of a snowflake: both ends, half the width, and depth. */
fn xmasRod(k:u32,flake:bool)->array<vec4f,2>{
  if(!flake){
    let a=PI*f32(k)/12.;
    let d=vec2f(sin(a),cos(a))*select(1.,.8,k%2u==1u);
    return array<vec4f,2>(vec4f(d,.045,.012*(f32(k%4u)-1.5)),vec4f(-d,.045,.012*(f32(k%4u)-1.5)));
  }
  if(k<3u){
    let a=PI*f32(k)/3.;
    let d=vec2f(sin(a),cos(a));
    return array<vec4f,2>(vec4f(d,.05,0.),vec4f(-d,.05,0.));
  }
  let arm=(k-3u)%6u;
  let level=(k-3u)/12u;
  let side=select(-1.,1.,((k-3u)/6u)%2u==1u);
  let a=PI*f32(arm)/3.;
  let foot=vec2f(sin(a),cos(a))*(.62-.27*f32(level));
  let b=a+side*PI/3.;
  return array<vec4f,2>(vec4f(foot,.042,.0),vec4f(foot+vec2f(sin(b),cos(b))*(.3-.05*f32(level)),.042,0.));
}
fn xmasFigurePoint(v:XmasHung)->array<vec3f,3>{
  let kind=u32(v.more.x);
  let seed=v.more.y;
  let fine=u32(v.form.x);
  if(kind==XMAS_CONE){
    // Scales in a spiral, wide open near the tip. Each is a kite, folded along its middle.
    let k=f32(v.index/8u);
    let t=(k+.5)/v.form.z;
    let a=2.39996*k;
    let out=vec3f(sin(a),0.,cos(a));
    let side=vec3f(cos(a),0.,-sin(a));
    let core=.5*pow(sin(PI*(.16+.8*t)),.8);
    let long=(.2+.34*sin(PI*(.12+.78*t)))*sqrt(60./v.form.z);
    let corner=array<vec3f,8>(vec3f(0.,0.,0.),vec3f(-.62,.62,0.),vec3f(0.,1.,.1),vec3f(0.,.55,.2),vec3f(0.,0.,0.),vec3f(0.,.55,.2),vec3f(0.,1.,.1),vec3f(.62,.62,0.))[v.index%8u];
    let way=normalize(out-vec3f(0.,.25+.9*t,0.));
    let up=normalize(vec3f(0.,1.,0.)+out*(.25+.9*t));
    let p=vec3f(0.,-.12-1.72*t,0.)+out*core*.55+(way*corner.y+side*corner.x+up*corner.z)*long;
    return array<vec3f,3>(p,normalize(up+out),vec3f(corner.y,t,0.));
  }
  let row=v.index/(fine+1u);
  let column=v.index%(fine+1u);
  let c=f32(column)/v.form.x;
  if(kind==XMAS_STAR){
    let a=6.28318*c;
    let far=select(1.,.43,column%2u==1u);
    let p=vec3f(vec2f(sin(a),cos(a))*far*f32(row==1u),.24*(1.-f32(row)));
    return array<vec3f,3>(p-vec3f(0.,1.,0.),vec3f(0.,0.,1.),vec3f(c,length(p.xy),0.));
  }
  if(kind==XMAS_RODS){
    let rod=xmasRod(row/4u,v.form.z>0.);
    let end=rod[select(0u,1u,row%4u>=2u)];
    let along=normalize(rod[1].xy-rod[0].xy);
    let across=vec2f(-along.y,along.x);
    let open=f32(row%4u==1u||row%4u==2u);
    let corner=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[column%4u];
    let thick=select(.016,.04,v.form.z>0.);
    // The ends run out in a point.
    let tip=along*(1.-open)*select(-1.,1.,row%4u>=2u)*end.z*1.5;
    let p=vec3f(end.xy+tip+across*corner.x*end.z*open,end.w+corner.y*thick*open);
    return array<vec3f,3>(p-vec3f(0.,1.,0.),vec3f(0.,0.,1.),vec3f(0.));
  }
  let r=f32(row);
  let p=xmasFigureSkin(kind,c,r,seed);
  let around=xmasFigureSkin(kind,c+.01,r,seed)-xmasFigureSkin(kind,c-.01,r,seed);
  let along=xmasFigureSkin(kind,c,r+.45,seed)-xmasFigureSkin(kind,c,max(0.,r-.45),seed);
  var n=cross(along,around);
  if(dot(n,n)<1e-10){n=select(vec3f(0.,-1.,0.),vec3f(0.,1.,0.),row==0u);}
  if(kind==XMAS_HEART||kind==XMAS_COOKIE){n=-n;if(row==0u||row==7u){n=vec3f(0.,0.,select(-1.,1.,row==0u));}}
  return array<vec3f,3>(p,normalize(n),vec3f(c,r,0.));
}
@vertex fn xmasFigureVS(v:XmasHung)->XmasHungOut{
  let s=xmasFigurePoint(v);
  return xmasHungOut(v,s[0],s[1],s[2].xy);
}
@vertex fn xmasFigureSun(v:XmasHung)->@builtin(position) vec4f{
  let s=xmasFigurePoint(v);
  return xmasHungSun(v,s[0],s[1]);
}
/** Finish: 0 polished metal, 1 lacquer and sugar, 2 wood, straw and bark, 3 felt and dough. */
@fragment fn xmasFigureFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let kind=u32(v.more.x);
  let q=v.q;
  let uv=v.uv;
  let pixel=max(1e-4,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x);
  let view=xmasView(v.p);
  let bend=xmasBend(v.n);
  let facet=normalize(cross(dpdx(v.p),dpdy(v.p))+view*1e-9);
  var n=normalize(v.n);
  var paint=v.paint.rgb;
  var open=v.form.y;
  if(kind==XMAS_STAR||kind==XMAS_RODS||kind==XMAS_CONE){
    // Folded and flat pieces show their facets.
    n=select(-facet,facet,dot(facet,view)>0.);
  }
  if(kind==XMAS_CANE){
    let s=xmasCaneAt(uv.y);
    let turn=fract(uv.x+s*1.9);
    // One broad stripe and one thin beside it.
    paint=mix(paint,v.accent.rgb,max(xmasBand(turn-.3,.21,pixel*2.),xmasBand(turn-.76,.045,pixel*2.)));
  }else if(kind==XMAS_BELL){
    if(uv.y>9.3&&uv.y<14.){open*=.35;}
    paint=mix(paint,v.accent.rgb,xmasBand(q.y+1.02,.035,pixel)+xmasBand(q.y+.42,.03,pixel));
  }else if(kind==XMAS_STAR){
    // Foil is never quite flat.
    n=normalize(n+.3*(vec3f(noise(q.xy*7.),noise(q.yx*7.+17.),noise(q.xy*5.+51.))-.5));
  }else if(kind==XMAS_RODS&&v.form.z==0.){
    // Thread ties the straws in the middle, where they lie over one another.
    let far=length(q.xy+vec2f(0.,1.));
    paint*=(.55+.45*smoothstep(.05,.6,far))*(.8+.4*noise(vec2f(far*5.,atan2(q.x,q.y+1.)*40.)));
    paint=mix(paint,v.accent.rgb,max(xmasBand(far-.3,.03,pixel),xmasBand(far,.09,pixel)));
  }else if(kind==XMAS_CONE){
    paint=mix(paint*.35,mix(paint,v.accent.rgb,smoothstep(.72,1.,uv.x)),smoothstep(.1,.8,uv.x));
    open*=.4+.6*uv.x;
  }else if(kind==XMAS_HEART||kind==XMAS_COOKIE){
    let y=q.y+.98;
    let grain=noise(vec2f(q.x*30.+90.*v.more.y,q.y*2.5));
    let crumbs=noise(q.xy*70.+90.*v.more.y);
    paint*=select(select(1.,.72+.5*grain,v.accent.w>1.5),.82+.36*crumbs,v.accent.w>2.5);
    // A sewn or iced border, and what makes him a man.
    var line=xmasBand(uv.y-2.62,.2,pixel*9.);
    if(kind==XMAS_COOKIE){
      let x=abs(q.x);
      line=max(line,sat((.05-length(vec2f(x-.13,y-.7)))/pixel+.5));
      line=max(line,xmasBand(length(vec2f(x,y-.62))-.17,.02,pixel)*step(y,.57));
      line=max(line,sat((.06-min(length(vec2f(x,y-.18)),length(vec2f(x,y+.08))))/pixel+.5));
    }else{line*=step(.4,fract(atan2(q.x,y)*4.5));}
    if(q.z>0.){paint=mix(paint,v.accent.rgb,line);}
  }else if(kind==XMAS_ACORN){
    if(uv.y<7.5){
      let net=vec2f(uv.x*14.+uv.y*.5,uv.x*14.-uv.y*.5);
      paint=v.accent.rgb*(.55+.6*sat(2.2*length(fract(net)-.5)));
    }else{paint*=.8+.35*noise(vec2f(uv.x*60.,uv.y));}
  }else if(kind==XMAS_MUSHROOM){
    if(uv.y>4.5){paint=v.accent.rgb*select(1.,.6+.4*sat(cos(uv.x*188.)*.5+.5),uv.y<7.);}
    else{
      let net=vec2f(uv.x*7.+.5*floor(uv.y*.9),uv.y*.9);
      let spot=(fract(net)-.5)*vec2f(6.28318*max(.2,length(q.xz))/7.,.42);
      paint=mix(paint,vec3f(.9,.86,.78),sat((.085-length(spot))/pixel+.5)*step(.35,uv.y));
    }
  }else if(kind==XMAS_SWEET){
    paint=mix(paint,v.accent.rgb,xmasBand(fract(uv.x*4.+q.x*.55)-.5,.22,pixel*1.6));
  }
  let made=v.accent.w;
  if(made>1.5){
    var m=xmasPlain(paint,n);
    m.rough=select(.62,.95,made>2.5);
    m.coat=select(.3,.05,made>2.5);
    m.open=open;
    // Light comes through straw.
    m.thin=select(0.,.7,kind==XMAS_RODS);
    let snow=xmasCap(n.y);
    m.paint=mix(m.paint,XMAS_SNOW,snow);
    return xmasPixel(m,v.p,v.local,u32(v.paint.w),41.,v.pos);
  }
  return xmasGlazed(XmasGlaze(paint,n,select(.12,.16,made>.5),select(.92,0.,made>.5),1.,select(.1,.95,made>.5),0.),v,bend,open,vec3f(0.));
}
/** Clear glass: what is behind shows through, its edges are dark and its ridges catch the lamps. */
@fragment fn xmasClearFS(v:XmasHungOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let bend=xmasBend(v.n);
  let n=normalize(v.n);
  let view=xmasView(v.p);
  let nv=dot(n,view);
  if(nv<0.){discard;}
  let seed=v.more.y;
  let rim=.12+.88*pow(1.-nv,2.5);
  var shine=xmasAround(reflect(-view,n),v.local,seed,.04,2.*bend,v.form.y)*rim*2.5;
  shine+=lightColor()*shadow(v.p+n*.03)*min(ggx(n,view,max(.1,bend),.04),8.)*.6;
  // The light of the lamps behind it gathers in the glass.
  shine+=v.paint.rgb*xmasAround(normalize(-view-.8*n),v.local,seed,.05,3.*bend,v.form.y)*.8;
  shine+=v.paint.rgb*(skyTint()*.2+xmasLampsMean()*.12)*(.2+rim)*v.form.y;
  let snow=xmasCap(n.y);
  let held=max(.34+.58*pow(1.-nv,1.3),snow);
  let light=mix(shine,XMAS_SNOW*(skyTint()*.4+xmasLampsMean()*.3),snow);
  return zonePixel(vec4f(atmospheric(v.p,light),held),Z_PROPS);
}
`;var Fe=`// Garlands: tinsel, beads and ribbon. All three follow pieces of one line
// around the tree (garlandLine in garlands.ts), and the bow at the top is made
// of the same ribbon.
struct XmasPiece {
  @location(0) a:vec4f,     // where it starts, the tree
  @location(1) wayA:vec4f,  // direction there times its length, meters along the line
  @location(2) b:vec4f,     // where it ends, the width of the whole ribbon or the size of a bead
  @location(3) wayB:vec4f,
  @location(4) outA:vec4f,  // which way it faces, how wide it is
  @location(5) outB:vec4f,
  @location(6) more:vec4f,  // columns or strips, its own number, notch in the end of a tail, how much light the bow has of its own
  @builtin(vertex_index) index:u32,
}
/** A place on the line and the direction there. */
fn xmasAlong(v:XmasPiece,t:f32)->array<vec3f,2>{
  let s=1.-t;
  let p=v.a.xyz*(1.+2.*t)*s*s+v.wayA.xyz*t*s*s+v.b.xyz*t*t*(3.-2.*t)-v.wayB.xyz*t*t*s;
  let d=(v.b.xyz-v.a.xyz)*6.*t*s+v.wayA.xyz*s*(1.-3.*t)+v.wayB.xyz*t*(3.*t-2.);
  return array<vec3f,2>(p,normalize(d+vec3f(0.,1e-6,0.)));
}
/** How much of the sky and the lamps a side of the garland sees, from the way it
 * faces: the side toward the tree lies in the needles. */
fn xmasFree(n:vec3f,local:vec3f)->f32{
  return .3+.7*smoothstep(-.8,.5,dot(n,normalize(local*vec3f(1.,0.,1.)+vec3f(1e-4,0.,0.))));
}
/** The light of all lamps together that fills the air at the boughs. It is
 * bounced about before it gets here, so it is paler than the lamps. */
fn xmasFill(local:vec3f,id:u32)->vec3f{
  let mean=xmasOwn(XMAS_LIGHTS,1u).rgb*xmasOwn(XMAS_LIGHTS,0u).x;
  let h=local.y/xmas.trees[id].place.w;
  return mix(mean,vec3f(dot(mean,vec3f(.2126,.7152,.0722))),.3)*smoothstep(1.25,.9,h)*smoothstep(-.05,.1,h);
}
/** How much of the lamps shows as a mirror image in something small and bright.
 * They stand around it in a few directions of its own, so a slow look around
 * makes them come and go calmly. */
fn xmasSpark(local:vec3f,n:vec3f,view:vec3f,seed:f32,tight:f32)->f32{
  let out=normalize(local*vec3f(1.,0.,1.)+vec3f(1e-4,.2,0.));
  let around=normalize(cross(out,vec3f(0.,1.,0.)));
  let to=reflect(-view,n);
  var sum=0.;
  for(var i=0.;i<4.;i+=1.){
    let a=6.283*hash(seed*91.+i*7.3)*.4+1.5708*i;
    let lamp=normalize(out*(.25+.5*hash(seed*57.+i*3.1))+around*cos(a)+cross(around,out)*sin(a));
    sum+=pow(sat(dot(to,lamp)),tight);
  }
  return sum;
}

/** What polished metal sees around a tree at night: the lit boughs below it and
 * three broad pools of light, so that every face has a tone of its own. */
fn xmasRoom(to:vec3f)->f32{
  return .1+.5*smoothstep(.2,-.7,to.y)+1.1*pow(sat(dot(to,vec3f(.61,.4,.68))),5.)
    +.8*pow(sat(dot(to,vec3f(-.86,.2,.47))),7.)+.8*pow(sat(dot(to,vec3f(.12,.35,-.93))),5.);
}
/** Satin shines in bands across its threads, where it bends. */
fn xmasSheen(n:vec3f,along:vec3f,view:vec3f)->f32{
  var sum=0.;
  for(var i=0.;i<3.;i+=1.){
    let to=vec3f(.9*sin(.7+2.1*i),.44,.9*cos(.7+2.1*i));
    let t=dot(along,normalize(to+view));
    sum+=pow(max(0.,1.-t*t),22.)*sat(.15+dot(n,to));
  }
  return sum;
}

struct XmasTinselOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) around:vec3f, @location(4) up:f32, @location(5) @interpolate(flat) id:u32, @location(6) @interpolate(flat) seed:f32 }
/** A strip of foil that stands out from the thread. */
@vertex fn xmasTinselVS(v:XmasPiece)->XmasTinselOut{
  let id=u32(v.a.w);
  let k=f32(v.index/4u);
  let corner=v.index%4u;
  let seed=hash(k*1.37+811.*v.more.y);
  let t=(k+.5)/v.more.x;
  let line=xmasAlong(v,t);
  let frame=xmasFrame(line[1]);
  let a=2.39996*k+6.283*v.more.y;
  let around=frame[0]*cos(a)+frame[2]*sin(a);
  let dir=normalize(around+line[1]*(fract(seed*7.)-.5)*1.3);
  let turn=6.283*fract(seed*13.);
  let q=normalize(cross(dir,line[1]));
  let side=q*cos(turn)+cross(dir,q)*sin(turn);
  let long=mix(v.outA.w,v.outB.w,t)*(.62+.42*seed);
  let pixel=xmasPixelSize(xmas.trees[id].place.xyz+line[0]);
  let up=select(0.,1.,corner==1u||corner==2u);
  let half=max(.0018,.85*pixel)*(1.-.45*up)*select(-1.,1.,corner>=2u);
  // The end of a strip curls over.
  let local=line[0]+dir*long*up+side*half;
  let p=xmasPlace(local,id);
  // Strips finer than a pixel take the light of the whole rope.
  let n=mix(cross(dir,side),around*1.2,smoothstep(.001,.005,pixel)*.85);
  return XmasTinselOut(clip(p),p,local,n,around,up,id,seed);
}
@fragment fn xmasTinselFS(v:XmasTinselOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let view=xmasView(v.p);
  var n=normalize(v.n);
  n=select(-n,n,dot(n,view)>0.);
  let string=xmasOwn(XMAS_GARLANDS,0u).rgb;
  var m=xmasPlain(string,n);
  m.metal=.7;
  m.rough=.3;
  m.coat=1.;
  m.open=xmasFree(normalize(v.around),v.local)*mix(.35,1.,v.up);
  // From afar its glints run together into one glow.
  let pixel=xmasPixelSize(v.p);
  let far=smoothstep(.003,.014,pixel);
  let fine=smoothstep(.001,.005,pixel);
  let glint=xmasSpark(v.local,n,view,v.seed,mix(26.,6.,fine))*mix(1.,.36,fine);
  m.glow=mix(string,vec3f(1.),.3*sat(glint))*xmasFill(v.local,v.id)*m.open*(mix(.06,.42,far)+.28*xmasRoom(reflect(-view,n))+3.4*glint);
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasBeadOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32, @location(4) @interpolate(flat) seed:f32 }
/** Beads on their thread, one large and three small ones in each piece. */
@vertex fn xmasBeadVS(v:XmasPiece)->XmasBeadOut{
  let id=u32(v.a.w);
  let columns=u32(v.more.x);
  let rings=columns/2u+1u;
  let row=v.index/(columns+1u);
  let bead=row/rings;
  let large=v.b.w;
  // The middle of each bead, in radii of the large one: 6.1 in all, see beadGroup.
  let middle=array<f32,4>(1.02,2.68,3.88,5.08)[bead];
  let line=xmasAlong(v,middle/6.1);
  let frame=xmasFrame(line[1]);
  let a=6.28318*f32(v.index%(columns+1u))/f32(columns);
  let b=3.14159*f32(row%rings)/f32(rings-1u);
  let n=frame*vec3f(cos(a)*sin(b),-cos(b),sin(a)*sin(b));
  // From afar they close up into one clear line.
  let size=max(select(.57,1.,bead==0u)*large,1.05*xmasPixelSize(xmas.trees[id].place.xyz+line[0]));
  // At its poles a bead is as thin as the thread, which goes on to the next one.
  let local=line[0]+n*size+(n-line[1]*dot(n,line[1]))*.1*large*(1.-sin(b));
  let p=xmasPlace(local,id);
  return XmasBeadOut(clip(p),p,local,n,id,hash(911.*v.more.y+f32(bead)));
}
@fragment fn xmasBeadFS(v:XmasBeadOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let view=xmasView(v.p);
  let n=normalize(v.n);
  let own=xmasOwn(XMAS_GARLANDS,0u);
  var m=xmasPlain(own.rgb,n);
  m.metal=.8*(1.-smoothstep(.2,.4,own.w));
  m.rough=own.w;
  m.coat=1.;
  m.open=xmasFree(n,v.local);
  // Polished, it is dark with the lamps as bright points in it. From afar all of
  // that runs together into one warm tone.
  let nv=sat(dot(n,view));
  let fill=xmasFill(v.local,v.id)*m.open;
  let matte=max(smoothstep(.002,.009,xmasPixelSize(v.p)),smoothstep(.1,.4,own.w));
  let room=xmasRoom(reflect(-view,n));
  let body=mix(.05+.75*room*room+.5*pow(1.-nv,3.),.2+.35*room+.4*(1.-nv)*(1.-nv),matte)+.4*xmasSpark(v.local,n,view,v.seed,6.);
  m.glow=fill*(own.rgb*body+mix(vec3f(1.),own.rgb,.35)*4.*xmasSpark(v.local,n,view,v.seed,mix(130.,24.,matte)));
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasRibbonOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) along:vec3f, @location(4) uv:vec4f, @location(5) @interpolate(flat) id:u32, @location(6) @interpolate(flat) what:vec2f }
struct XmasRibbonPoint { local:vec3f, n:vec3f, along:vec3f, uv:vec4f }
/** A place on a ribbon: \`u\` from -1 to 1 across it, \`t\` along the piece. */
fn xmasRibbonAt(v:XmasPiece,u:f32,t:f32)->vec3f{
  let line=xmasAlong(v,t);
  let wide=mix(v.outA.w,v.outB.w,t);
  let full=v.b.w;
  let far=mix(v.wayA.w,v.wayB.w,t)/full;
  let out=mix(v.outA.xyz,v.outB.xyz,t);
  let across=normalize(cross(line[1],out));
  let face=cross(across,line[1]);
  // Gathered cloth lies in pleats. Open, it arches a little, and its wires wave.
  let tight=1.-wide/full;
  let pleat=.17*tight*cos(8.6*u+1.3*sin(far*1.7));
  let wave=(1.-tight)*(.1*(1.-u*u)+u*abs(u)*.085*sin(far*2.3+2.*u)+.028*sin(far*4.1+1.9*u));
  return line[0]+across*u*.5*wide+face*full*(pleat+wave);
}
fn xmasRibbonPoint(v:XmasPiece)->XmasRibbonPoint{
  let columns=u32(v.more.x);
  let u=2.*f32(v.index%(columns+1u))/v.more.x-1.;
  let t=f32(v.index/(columns+1u))/(v.more.x+2.)*(1.-v.more.z*(1.-abs(u)));
  let e=.02;
  let local=xmasRibbonAt(v,u,t);
  let dt=xmasRibbonAt(v,u,t+e)-xmasRibbonAt(v,u,t-e);
  let du=xmasRibbonAt(v,u+e,t)-xmasRibbonAt(v,u-e,t);
  return XmasRibbonPoint(local,normalize(cross(du,dt)),normalize(dt),vec4f(u,mix(v.wayA.w,v.wayB.w,t),1.-mix(v.outA.w,v.outB.w,t)/v.b.w,v.b.w));
}
@vertex fn xmasRibbonVS(v:XmasPiece)->XmasRibbonOut{
  let id=u32(v.a.w);
  let q=xmasRibbonPoint(v);
  let p=xmasPlace(q.local,id);
  return XmasRibbonOut(clip(p),p,q.local,q.n,q.along,q.uv,id,v.more.yw);
}
@vertex fn xmasRibbonSun(v:XmasPiece)->@builtin(position) vec4f{return xmasSunPlace(xmasRibbonPoint(v).local,u32(v.a.w));}
/** Velvet or satin with a woven metal edge over a wire, and foil on its back. */
@fragment fn xmasRibbonFS(v:XmasRibbonOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let view=xmasView(v.p);
  let along=normalize(v.along);
  let full=v.uv.w;
  let pixel=xmasPixelSize(v.p);
  var n=normalize(v.n);
  let face=dot(n,view)>0.;
  n=select(-n,n,face);
  let across=cross(n,along);
  let cloth=xmasOwn(XMAS_GARLANDS,1u);
  let trim=xmasOwn(XMAS_GARLANDS,2u).rgb;
  let edge=max(.1,1.6*pixel/full);
  let u=abs(v.uv.x);
  let band=smoothstep(1.-edge-pixel/full,1.-edge+pixel/full,u);
  let nv=sat(dot(n,view));
  var m=xmasPlain(cloth.rgb,n);
  // The nap of velvet leans in patches, and it is brightest where it is seen from the side.
  let nap=noise(vec2f(v.uv.x*full*170.,v.uv.y*130.))-.5;
  let velvet=cloth.rgb*(.42+1.5*pow(1.-nv,1.7)+.3*nap*smoothstep(.004,.001,pixel));
  // Threads of satin run along it and stretch its shine across.
  let thread=(noise(vec2f(v.uv.x*full*2600.,v.uv.y*90.))-.5)*smoothstep(.0011,.0003,pixel);
  // A bow is satin on both sides.
  let bow=v.what.y;
  let satin=cloth.w<.5||bow>0.;
  m.paint=select(velvet,cloth.rgb*(1.+.25*thread),satin);
  m.rough=select(.95,.34,satin);
  m.metal=select(0.,.6,satin);
  m.coat=select(0.,.9,satin);
  m.thin=.2;
  if(satin){m.n=normalize(n+across*thread*.35);}
  let weave=sin(v.uv.y*3900.)*sin(v.uv.x*full*2300.)*smoothstep(.0008,.0002,pixel);
  let metal=max(band,select(1.-bow,0.,face));
  let bump=select(-1.,1.,v.uv.x>0.)*band*smoothstep(1.-.6*edge,1.,u)*.9;
  m.paint=mix(m.paint,trim*(1.+.3*weave),metal);
  m.metal=mix(m.metal,.95,metal);
  m.rough=mix(m.rough,mix(.38,.28,band),metal);
  m.coat=mix(m.coat,1.,metal);
  m.n=normalize(m.n+across*bump+along*.18*weave*metal);
  m.open=xmasFree(n,v.local)*(1.-.45*sat(v.uv.z)*(.5+.5*cos(8.6*v.uv.x)));
  let fill=xmasFill(v.local,v.id)+xmasTopLight()*bow*.55;
  let shine=select(0.,.75*xmasSheen(m.n,along,view),satin)*(1.-metal);
  m.glow=fill*m.open*(m.paint*(.1+.8*metal*xmasRoom(reflect(-view,m.n)))+mix(vec3f(.4),m.paint,.88)*shine);
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}
`;var Xe=`// The piece at the top of the tree. Everything is placed in its own lengths
// from the tip of the leader, so it stands upright there and moves with it.
/** Its light, 0 when it is not lit. */
fn xmasTopLight()->vec3f{return xmasOwn(XMAS_TOPPER,1u).rgb*xmasOwn(XMAS_TOPPER,0u).x;}
/** How dark the scene is: a lamp that fills the air at night is lost in the sun. */
fn xmasTopNight()->f32{return 1.-smoothstep(.9,4.4,dot(lightColor(),vec3f(.2126,.7152,.0722)));}
/** The lamps shine up at it from all the boughs below, lit or not. */
fn xmasTopFill(local:vec3f,id:u32)->vec3f{return 1.6*xmasFill(vec3f(local.x,.95*xmas.trees[id].place.w,local.z),id);}
fn xmasTopPlace(id:u32,q:vec3f)->vec3f{return q+vec3f(0.,xmas.trees[id].place.w,0.);}
/** Each piece is turned a little of its own, as a hand leaves it. */
fn xmasTopTurned(q:vec3f,id:u32)->vec3f{
  let a=.3*(xmas.trees[id].form.z-.5);
  return vec3f(q.x*cos(a)+q.z*sin(a),q.y,q.z*cos(a)-q.x*sin(a));
}

// The star. \`k\` is 0 in its middle and 1 on its outline, and every height is a
// function of k alone, so each half of an arm is made of flat faces: the inner
// star, a cut line that lets the light out, and the bevel of the frame.
const XMAS_STAR_K=array<f32,7>(0.,.5,.525,.59,.615,.93,1.);
const XMAS_STAR_Z=array<f32,7>(.32,.12,.06,.06,.2,.06,.032);
const XMAS_STAR_LIFT=.52; // its middle above the tip
const XMAS_STAR_NOTCH=.42; // the inner corners
fn xmasStarHigh(k:f32)->f32{
  var z=XMAS_STAR_Z[0];
  for(var i=1u;i<7u;i++){z=mix(z,XMAS_STAR_Z[i],sat((k-XMAS_STAR_K[i-1u])/(XMAS_STAR_K[i]-XMAS_STAR_K[i-1u])));}
  return z;
}
struct XmasStarOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) q:vec3f, @location(3) @interpolate(flat) what:vec4f }
fn xmasStarPoint(index:u32)->vec3f{
  let row=index/11u;
  let back=row>6u;
  let i=select(row,13u-row,back);
  let a=.628319*f32(index%11u);
  let r=XMAS_STAR_K[i]*select(1.,XMAS_STAR_NOTCH,index%11u%2u==1u);
  return vec3f(r*sin(a),r*cos(a),XMAS_STAR_Z[i]*select(1.,-1.,back));
}
fn xmasStarLocal(q:vec3f,id:u32,size:f32)->vec3f{return xmasTopPlace(id,xmasTopTurned(q+vec3f(0.,XMAS_STAR_LIFT,0.),id)*size);}
@vertex fn xmasStarVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->XmasStarOut{
  let id=u32(what.x);
  let q=xmasStarPoint(index);
  let local=xmasStarLocal(q,id,what.y);
  let p=xmasPlace(local,id);
  return XmasStarOut(clip(p),p,local,q,what);
}
@vertex fn xmasStarSun(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->@builtin(position) vec4f{
  return xmasSunPlace(xmasStarLocal(xmasStarPoint(index),u32(what.x),what.y),u32(what.x));
}
@fragment fn xmasStarFS(v:XmasStarOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let id=u32(v.what.x);
  let pixel=max(.004,.7*xmasPixelSize(v.p)/v.what.y);
  // Fold the star into half an arm.
  let around=atan2(v.q.x,v.q.y);
  let arm=round(around/1.256637)*1.256637;
  let r=length(v.q.xy);
  let f=vec2f(sin(around-arm),cos(around-arm))*r;
  let e=normalize(vec2f(1.-XMAS_STAR_NOTCH*.809017,XMAS_STAR_NOTCH*.587785));
  let k=(abs(f.x)*e.x+f.y*e.y)/e.y;
  // Both slopes are taken over a pixel, which rounds every edge a little.
  let w=pixel/e.y;
  let slope=(xmasStarHigh(k+w)-xmasStarHigh(max(0.,k-w)))/(w+min(k,w))/e.y;
  let half=clamp(f.x/pixel,-1.,1.);
  let away=vec2f(cos(arm),-sin(arm))*e.x*half+vec2f(sin(arm),cos(arm))*e.y;
  let side=select(-1.,1.,v.q.z>0.);
  let rim=smoothstep(.985,.999,k)*smoothstep(.034,.03,abs(v.q.z));
  let n=normalize(mix(vec3f(-slope*away,side),vec3f(away,0.),rim));
  let cut=sat((k-.518)/w+.5)*sat((.597-k)/w+.5);
  // The inner star is cut along its ridges too, from near the middle outward.
  let ridge=sat((.011-abs(f.x))/pixel+.5)*smoothstep(.09,.15,f.y)*smoothstep(.47,.4,k)*min(1.,.016/pixel);
  let light=xmasTopLight();
  let gold=xmasOwn(XMAS_TOPPER,2u).rgb;
  let grain=(noise(vec2f(f.x*190.,k*2100.))-.5)*smoothstep(.012,.004,pixel);
  var m=xmasPlain(gold*(1.+.2*grain),xmasTopTurned(n,id));
  m.rough=mix(.24,.34,step(.6,k))+.12*grain;
  m.metal=.96;
  m.coat=1.;
  m.open=1.-.75*cut;
  let open=max(cut,ridge);
  m.paint*=1.-.7*open;
  // Light in the cuts, and what of it spills over the faces beside them.
  let spill=.2*exp(-abs(k-.557)*13.)+.1*exp(-abs(f.x)*26.)*smoothstep(.62,.2,k)+.012;
  m.glow=light*(open*mix(vec3f(2.6),vec3f(4.6,3.9,3.1),cut)+spill*gold*2.2)
    +gold*(xmasTopFill(v.local,id)+light*.45)*pow(xmasRoom(reflect(-xmasView(v.p),m.n)),1.5)*(1.-open);
  return xmasPixel(m,v.p,v.local,id,41.,v.pos);
}

// Everything that is not the star or a ribbon: shapes over two numbers, \`u\`
// around or across from 0 to 1, \`t\` along from 0 to 1. The numbers are the ones
// of \`forms\` in topper.ts.
const XMAS_COIL=0; const XMAS_SPIRE=1; const XMAS_GOWN=2; const XMAS_SLEEVE=3; const XMAS_BALL=4; const XMAS_HAIR=5; const XMAS_FEATHER=6; const XMAS_RING=7;
struct XmasForm {
  @location(0) what:vec4f, // shape, tree, meters of one length, columns
  @location(1) at:vec4f,   // place, rows
  @location(2) a:vec4f,
  @location(3) b:vec4f,
  @builtin(vertex_index) index:u32,
}
/** Half the width of the gown and the body at a height. */
fn xmasGown(y:f32)->f32{
  let skirt=.062+.215*pow(sat(1.-y/.46),1.3)+.012*sat(1.-y/.05);
  let chest=.062+.026*smoothstep(.46,.7,y);
  let neck=mix(.088,.018,smoothstep(.7,.8,y));
  return select(select(neck,chest,y<.7),skirt,y<.46);
}
/** A glass bulb around a height on the axis. */
fn xmasSpireBulb(y:f32,middle:f32,high:f32,wide:f32)->f32{let q=(y-middle)/high;return wide*sqrt(max(0.,1.-q*q));}
fn xmasSpireWide(y:f32)->f32{
  let neck=select(.034,0.,y>.08);
  let point=.03*pow(sat((1.-y)/.52),.8)*step(.46,y)+.0012;
  let bulbs=max(max(xmasSpireBulb(y,.175,.115,.128),xmasSpireBulb(y,.375,.082,.083)),xmasSpireBulb(y,.487,.03,.04));
  let rings=max(xmasSpireBulb(y,.288,.012,.045),max(xmasSpireBulb(y,.452,.009,.034),xmasSpireBulb(y,.062,.012,.046)));
  return max(max(neck,point),max(bulbs,rings));
}
fn xmasFormAt(v:XmasForm,u:f32,t:f32)->vec3f{
  let a=6.283185*u;
  let round=vec3f(sin(a),0.,cos(a));
  switch(i32(v.what.x)){
    // A wire wound around the leader, wider at its foot.
    case XMAS_COIL:{
      let turn=6.283185*6.*u;
      let r=mix(.17,.055,u);
      let out=vec3f(sin(turn),0.,cos(turn));
      let b=6.283185*t;
      return out*(r+.011*cos(b))+vec3f(0.,mix(-.5,.09,u)+.011*sin(b),0.);
    }
    case XMAS_SPIRE:{
      let y=mix(-.07,1.,t);
      return round*xmasSpireWide(y)+vec3f(0.,y,0.);
    }
    case XMAS_GOWN:{
      let y=.8*t*mix(1.,t,.25);
      let fall=sat(1.-y/.46);
      // Pleats open toward the hem, which hangs lower at each fold.
      let fold=2.*pow(abs(cos(9.*a)),.8)-1.;
      let r=xmasGown(y)*(1.+fold*(.012+.1*pow(fall,.7)));
      let flat=mix(.86,.66,smoothstep(.4,.7,y))+.34*smoothstep(.74,.8,y);
      return vec3f(sin(a)*r,y-.035-.01*fold*smoothstep(.12,0.,y),cos(a)*r*flat-.02*fall);
    }
    // From the shoulder over the elbow to the wrist, wide and hanging at its end.
    case XMAS_SLEEVE:{
      let s=1.-t;
      let c=v.at.xyz*s*s+2.*v.a.xyz*s*t+v.b.xyz*t*t;
      let frame=xmasFrame(normalize(2.*(v.a.xyz-v.at.xyz)*s+2.*(v.b.xyz-v.a.xyz)*t));
      let ring=frame*vec3f(cos(a),0.,sin(a));
      let r=mix(.037,.027,t)*mix(.86,1.,smoothstep(0.,.3,t))*(1.+.06*cos(7.*a+9.*t)*t);
      return c+ring*r+vec3f(0.,-.05*t*t*smoothstep(.1,-1.,ring.y),0.);
    }
    case XMAS_BALL:{
      let b=3.14159*t;
      let q=vec3f(round.x*sin(b),cos(b),round.z*sin(b))*v.a.xyz;
      return v.at.xyz+vec3f(q.x,q.y*cos(v.a.w)-q.z*sin(v.a.w),q.z*cos(v.a.w)+q.y*sin(v.a.w));
    }
    // Hair lies around the head, leaves the front open and falls down the back.
    case XMAS_HAIR:{
      let b=3.14159*t;
      let d=vec3f(round.x*sin(b),cos(b),round.z*sin(b));
      let face=smoothstep(.5,.72,d.z)*smoothstep(.74,.56,d.y);
      let low=sat(-d.y);
      let wave=1.+.035*sin(11.*a)*sin(b);
      return v.at.xyz+vec3f(d.x*.055*(1.-.12*low),d.y*.06*(1.+1.9*low),d.z*.056*(1.-.35*low)-.012-.012*low)*wave*(1.-.42*face);
    }
    case XMAS_FEATHER:{
      let x=2.*u-1.;
      let wide=v.b.w*pow(sat(t*5.),.6)*sqrt(sat(1.-pow(sat((t-.45)/.55),2.4)));
      let side=normalize(cross(v.a.xyz,v.b.xyz));
      return v.at.xyz+v.a.xyz*v.a.w*t+side*wide*(x+.35*t*t)-v.b.xyz*(.16*v.a.w*t*t+.3*wide*x*x);
    }
    default:{
      let b=6.283185*t;
      let q=round*(v.a.x+v.a.y*cos(b))+vec3f(0.,v.a.y*sin(b),0.);
      return v.at.xyz+vec3f(q.x,q.y*cos(v.a.w)-q.z*sin(v.a.w),q.z*cos(v.a.w)+q.y*sin(v.a.w));
    }
  }
}
/** Relief of the angel's face, seen from the front: brow, nose, closed lids and lips. */
fn xmasFace(d:vec2f)->f32{
  let x=abs(d.x);
  let nose=.0075*exp(-pow(d.x/.0052,2.))*smoothstep(-.013,-.008,d.y)*smoothstep(.02,.0,d.y);
  let eye=vec2f((x-.0155)/.0095,(d.y-.006)/.0062);
  let lid=vec2f((x-.0155)/.0065,(d.y-.0045)/.0034);
  let lips=vec2f(d.x/.0085,(d.y+.0225)/.0032);
  return nose-.0055*exp(-dot(eye,eye))+.003*exp(-dot(lid,lid))+.0022*exp(-dot(lips,lips))*(1.-.7*exp(-pow((d.y+.0225)/.0008,2.)));
}
/** The leader stands inside it, so it is pushed down over the tip. */
fn xmasFormLocal(q:vec3f,length:f32,id:u32)->vec3f{
  return xmasTopPlace(id,xmasTopTurned(q-vec3f(0.,xmasOwn(XMAS_TOPPER,0u).y,0.),id)*length);
}
struct XmasFormOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) along:vec3f, @location(4) q:vec3f, @location(5) uv:vec2f, @location(6) @interpolate(flat) what:vec4f, @location(7) @interpolate(flat) size:vec2f }
fn xmasFormUv(v:XmasForm)->vec2f{
  let columns=u32(v.what.w)+1u;
  return vec2f(f32(v.index%columns)/v.what.w,f32(v.index/columns)/v.at.w);
}
@vertex fn xmasFormVS(v:XmasForm)->XmasFormOut{
  let id=u32(v.what.y);
  let uv=xmasFormUv(v);
  let q=xmasFormAt(v,uv.x,uv.y);
  // Ends that close in a point take their direction from just beside it.
  let e=.004;
  let t=clamp(uv.y,.006,.994);
  let u=select(uv.x,clamp(uv.x,.01,.99),i32(v.what.x)==XMAS_FEATHER);
  let du=xmasFormAt(v,u+e,t)-xmasFormAt(v,u-e,t);
  let dt=xmasFormAt(v,u,t+e)-xmasFormAt(v,u,t-e);
  let local=xmasFormLocal(q,v.what.z,id);
  let p=xmasPlace(local,id);
  return XmasFormOut(clip(p),p,local,xmasTopTurned(normalize(cross(du,dt)),id),xmasTopTurned(normalize(dt),id),q,uv,v.what,vec2f(v.a.w,v.b.w));
}
@vertex fn xmasFormSun(v:XmasForm)->@builtin(position) vec4f{
  let id=u32(v.what.y);
  let uv=xmasFormUv(v);
  return xmasSunPlace(xmasFormLocal(xmasFormAt(v,uv.x,uv.y),v.what.z,id),id);
}
@fragment fn xmasFormFS(v:XmasFormOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let id=u32(v.what.y);
  let kind=i32(v.what.x);
  let view=xmasView(v.p);
  let pixel=xmasPixelSize(v.p)/v.what.z;
  var n=normalize(v.n);
  n=select(-n,n,dot(n,view)>0.);
  let along=normalize(v.along);
  let across=cross(n,along);
  let light=xmasTopLight();
  let metal=xmasOwn(XMAS_TOPPER,2u).rgb;
  let ivory=vec3f(.84,.75,.6);
  let nv=sat(dot(n,view));
  var m=xmasPlain(metal,n);
  // Most of it is gold.
  m.metal=.96;
  m.rough=.26;
  m.coat=1.;
  switch(kind){
    case XMAS_SPIRE:{
      let y=v.q.y;
      let bulb=smoothstep(.284,.292,y);
      let point=smoothstep(.448,.456,y);
      m.paint=mix(mix(xmasOwn(XMAS_TOPPER,3u).rgb,xmasOwn(XMAS_TOPPER,4u).rgb,bulb),metal,point);
      let ring=smoothstep(.0,.004,.012-abs(y-.288))+smoothstep(.0,.004,.009-abs(y-.452))+smoothstep(.0,.004,.012-abs(y-.062))+step(y,.05);
      m.paint=mix(m.paint,metal,sat(ring));
      // Four fluted hollows are pressed into the large bulb. They mirror upside down.
      let a=atan2(v.q.x,v.q.z);
      let turn=a-1.570796*round(a/1.570796);
      let h=vec2f(turn*.128,(y-.175)*1.05)/.062;
      let r=length(h);
      let hollow=smoothstep(1.,1.-max(.05,2.*pixel/.062),r);
      let spoke=atan2(h.y,h.x);
      let level=normalize(cross(vec3f(0.,1.,0.),n));
      let radial=(level*h.x+cross(n,level)*h.y)/max(.05,r);
      m.n=normalize(mix(n,n-radial*(.75*r+.1)+cross(n,radial)*.4*sin(8.*spoke)*r,hollow));
      m.paint=mix(m.paint,metal,hollow*.8);
      // The long point is twisted while it is soft.
      m.n=normalize(m.n+level*.5*point*sin(6.*a+70.*y)*smoothstep(.22,.08,pixel/xmasSpireWide(y)));
      // Bands of fine white frost beside the bulbs' widest place.
      let frost=smoothstep(.004,.001,abs(abs(y-.375)-.034)-.003)+smoothstep(.004,.001,abs(abs(y-.175)-.078)-.004);
      m.metal=mix(.94,.1,sat(frost));
      m.paint=mix(m.paint,vec3f(.9,.88,.84),sat(frost)*.85);
      m.rough=mix(.05,.7,sat(frost));
      // It mirrors the lights of the tree below it and glows a little from inside.
      let clear=1.-sat(frost);
      let to=reflect(-view,m.n);
      let below=xmasTopFill(v.local,id)*smoothstep(.15,-.7,to.y)*1.4;
      m.glow=m.paint*((below*.8+(xmasTopFill(v.local,id)*.6+light*.4)*.45*pow(xmasRoom(to),2.))*clear+light*(.03+.7*pow(1.-nv,3.)+.35*point*smoothstep(1.05,.5,y)))
        +mix(vec3f(1.),m.paint,.4)*(light*.7+below)*2.4*xmasSpark(v.local,m.n,view,.61,90.)*clear;
    }
    case XMAS_GOWN:{
      let y=v.q.y+.035;
      let fall=sat(1.-y/.46);
      let fold=pow(abs(cos(9.*atan2(v.q.x,v.q.z/.86))),.8);
      let hem=smoothstep(.016,.012,y);
      let sash=smoothstep(.016,.012,abs(y-.462))+smoothstep(.0045,.002,abs(y-.034));
      let trim=sat(hem+sash);
      m.paint=mix(ivory,metal,trim);
      m.metal=mix(.12,.95,trim);
      m.rough=mix(.42,.3,trim);
      m.coat=mix(.8,1.,trim);
      m.thin=.35*(1.-trim);
      m.open=mix(1.,.45+.55*fold,sat(3.*fall));
      // The lamp is under her skirt, and the cloth glows where it is single.
      let skirt=smoothstep(0.,.5,fall);
      // Her sleeves shade what is under them.
      let under=1.-.6*smoothstep(.5,.6,y)*smoothstep(.76,.7,y)*smoothstep(-.02,.05,v.q.z);
      m.open*=under;
      m.glow=light*(1.-trim)*vec3f(1.,.8,.55)*(.95*fold*fold*skirt*(1.-.45*fall)+(.12+.2*xmasRoom(reflect(-view,n)))*under)
        +light*metal*trim*.45*xmasRoom(reflect(-view,n));
    }
    case XMAS_SLEEVE:{
      m.paint=mix(ivory,metal,smoothstep(.93,.95,v.uv.y));
      m.metal=mix(.12,.95,smoothstep(.93,.95,v.uv.y));
      m.rough=.42;
      m.coat=.8;
      m.glow=light*mix(vec3f(1.,.8,.55)*(.08+.2*xmasRoom(reflect(-view,n))),metal*.4,smoothstep(.93,.95,v.uv.y));
    }
    case XMAS_BALL:{
      m.paint=vec3f(.86,.66,.5);
      m.metal=0.;
      m.rough=.45;
      m.coat=.7;
      // The head, the one with a lean of its own, has a calm carved face with closed eyes.
      if(v.size.x>.1&&v.size.x<.2){
        let d=v.q-vec3f(0.,.866,.016);
        let w=max(.0012,pixel);
        let bend=vec2f(xmasFace(d.xy+vec2f(w,0.))-xmasFace(d.xy-vec2f(w,0.)),xmasFace(d.xy+vec2f(0.,w))-xmasFace(d.xy-vec2f(0.,w)))/(2.*w);
        m.n=normalize(m.n-xmasTopTurned(vec3f(bend,0.),id)*smoothstep(.01,.03,d.z));
      }
      m.glow=light*m.paint*(.05+.17*xmasRoom(reflect(-view,m.n))+.12*sat(m.n.y));
    }
    case XMAS_HAIR:{
      let strand=(noise(vec2f(v.uv.x*300.,v.uv.y*14.))-.5)*smoothstep(.01,.002,pixel);
      m.paint=metal*vec3f(.8,.72,.7)*(1.+.7*strand);
      m.rough=.38;
      m.metal=.8;
      m.n=normalize(n+across*strand*.8);
      m.glow=light*metal*(.05+.35*xmasRoom(reflect(-view,m.n)));
    }
    case XMAS_FEATHER:{
      let x=2.*v.uv.x-1.;
      let t=v.uv.y;
      // Barbs run out from the shaft at a slant.
      let barb=sin(t*v.size.x*520.-abs(x)*v.size.y*380.)*smoothstep(.006,.002,pixel);
      let shaft=smoothstep(1.4*pixel/v.size.y+.05,.02,abs(x))*(1.-t);
      let tip=smoothstep(.5,1.,t);
      m.paint=mix(ivory*(1.+.12*barb),metal,.75*shaft+.55*tip*tip);
      m.metal=.8*shaft+.5*tip*tip;
      m.rough=.45;
      m.coat=.8;
      m.thin=.5;
      m.n=normalize(n+along*.16*barb+across*.35*x);
      // Each lies partly under the ones above it.
      m.open=mix(.35,1.,smoothstep(.05,.6,t))*(1.-.2*abs(x));
      m.glow=light*mix(ivory,metal,.4)*(.05+.2*t*t+.14*xmasRoom(reflect(-view,m.n)))*m.open;
    }
    case XMAS_RING:{m.glow=light*vec3f(3.4,3.,2.4)*(.4+.6*nv);}
    default:{m.glow=light*metal*.12*smoothstep(-.3,.1,v.q.y);}
  }
  if(kind!=XMAS_SPIRE){m.glow+=xmasTopFill(v.local,id)*m.paint*m.open*(.08+mix(.16,.7,m.metal)*xmasRoom(reflect(-view,m.n)));}
  return xmasPixel(m,v.p,v.local,id,41.,v.pos);
}

struct XmasGloryOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) uv:vec2f, @location(2) @interpolate(flat) what:vec4f }
/** The soft light around it, a round card that faces the eye. */
@vertex fn xmasGloryVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->XmasGloryOut{
  let id=u32(what.x);
  let c=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u];
  let q=xmasPlace(xmasTopPlace(id,vec3f(0.,what.z*what.y,0.)),id);
  let view=xmasView(q);
  let side=normalize(cross(view,vec3f(0.,1.,.01)));
  let p=q+view*what.y*1.1+(side*c.x+cross(side,view)*c.y)*what.y*4.6;
  return XmasGloryOut(clip(p),q,c*4.6,what);
}
@fragment fn xmasGloryFS(v:XmasGloryOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let r=length(v.uv);
  let edge=sat(1.-r/4.6);
  // Faint rays over the five points.
  let a=atan2(v.uv.x,v.uv.y);
  let ray=pow(.5+.5*cos(5.*a),14.)*v.what.w;
  let soft=.24*exp(-r*r*.9)+.1/(1.+r*r*1.7)+.05*ray*exp(-r*.95);
  return zonePixel(vec4f(mix(xmasTopLight(),vec3f(.8*xmasOwn(XMAS_TOPPER,0u).x),.35)*soft*edge*edge*(.35+.65*v.what.w)*mix(.1,1.,xmasTopNight())*.85,0.),Z_PROPS);
}
`;var Me=`/** What lies on the ground stays there. Only the tree above it sways. */
fn xmasLie(p:vec3f,id:u32)->vec3f{return warp(xmas.trees[id].place.xyz+p);}
/** Nearer to the eye than the stones it lies on. */
fn xmasNudge(p:vec3f,most:f32)->vec3f{
  let toEye=scenePoint(g.eye.xyz)-p;
  let away=length(toEye);
  return p+toEye/away*min(most,.1*away);
}
/** Clip space of what lies there. Stones and moss are rougher than the ground
 * that carries it, so its depth is a little nearer than its place. */
fn xmasLain(p:vec3f)->vec4f{
  let q=clip(p);
  let near=clip(xmasNudge(p,.045));
  return vec4f(q.xy,near.z/near.w*q.w,q.w);
}
fn xmasStill(p:vec3f,id:u32)->f32{return xmasPixelSize(xmas.trees[id].place.xyz+p);}
/** 0 to 3 are the colors of the theme, 4 is kraft paper, 5 is white. */
fn xmasGiftPaint(which:f32)->vec3f{
  if(which>4.5){return vec3f(.86,.83,.77);}
  if(which>3.5){return vec3f(.42,.27,.145);}
  return xmasOwn(XMAS_GIFTS,1u+u32(which)).rgb;
}
/** 1 inside of a shape that is \`d\` away. What gets finer than a pixel turns into its mean. */
fn xmasGiftInk(d:f32,px:f32)->f32{return sat(.5-d/px);}
fn xmasGiftFar(px:f32,size:f32)->f32{return smoothstep(.45,1.1,px/size);}

struct XmasGiftIn { @location(0) at:vec4f, @location(1) up:vec4f, @location(2) side:vec4f, @location(3) size:vec4f, @location(4) paint:vec4f, @location(5) more:vec4f, @builtin(vertex_index) index:u32 }
struct XmasGiftOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) q:vec3f, @location(3) n:vec3f,
  @location(4) @interpolate(flat) up:vec4f, @location(5) @interpolate(flat) side:vec4f, @location(6) @interpolate(flat) size:vec4f,
  @location(7) @interpolate(flat) paint:vec4f, @location(8) @interpolate(flat) more:vec4f,
}
fn xmasGiftPower(x:f32,e:f32)->f32{return sign(x)*pow(abs(x)+1e-6,e);}
/** A box with round edges, a drum or a soft parcel, from the middle of its
 * underside over its walls to the middle of its top: place and normal. */
fn xmasGiftFace(index:u32,size:vec3f,shape:f32,columns:u32,edge:f32)->array<vec3f,2>{
  let n=columns/4u;
  let arc=select(3u,5u,columns>16u);
  let i=(index%(columns+1u))%columns;
  let j=index/(columns+1u);
  let corner=i/n;
  let a=(f32(corner)+f32(i%n)/f32(n-1u))*1.570796;
  let dir=vec2f(cos(a),sin(a));
  let low=j<=arc;
  let k=select(j-arc-1u,j-1u,low);
  if(j==0u){return array<vec3f,2>(vec3f(0.),vec3f(0.,-1.,0.));}
  if(j==2u*arc+1u){return array<vec3f,2>(vec3f(0.,size.y,0.),vec3f(0.,1.,0.));}
  let b=(f32(k)/f32(arc-1u)-select(0.,1.,low))*1.570796;
  if(shape>1.5&&shape<2.5){
    // Like a cushion, pulled in where the ribbon goes around.
    let c=6.283185*f32(i)/f32(columns);
    let t=(f32(j)/f32(2u*arc+1u)-.5)*3.14159;
    let flat=vec2f(xmasGiftPower(cos(c),.42),xmasGiftPower(sin(c),.42))*pow(max(cos(t),0.),.5);
    let tie=exp(-pow(flat.x*4.5,2.))+exp(-pow(flat.y*4.5,2.));
    let y=.5+.5*xmasGiftPower(sin(t),.85)*(1.-.17*sat(tie));
    let m=vec3f(xmasGiftPower(cos(c),1.4)*size.y/size.x*.5,1.3*xmasGiftPower(sin(t),1.15),xmasGiftPower(sin(c),1.4)*size.y/size.z*.5);
    return array<vec3f,2>(vec3f(flat.x*size.x,y*size.y,flat.y*size.z),normalize(m+vec3f(0.,1e-3,0.)));
  }
  let round=select(edge,size.x,shape>.5&&shape<1.5);
  let core=(size.xz-round)*vec2f(select(1.,-1.,corner==1u||corner==2u),select(1.,-1.,corner>=2u));
  let flat=core+dir*(round-edge+edge*cos(b));
  let y=select(size.y-edge+edge*sin(b),edge+edge*sin(b),low);
  return array<vec3f,2>(vec3f(flat.x,y,flat.y),vec3f(cos(b)*dir.x,sin(b),cos(b)*dir.y));
}
fn xmasGiftEdge(size:vec3f)->f32{return clamp(.035*min(size.y,2.*min(size.x,size.z)),.003,.009);}
@vertex fn xmasGiftVS(v:XmasGiftIn)->XmasGiftOut{
  let id=u32(v.at.w);
  let q=xmasGiftFace(v.index,v.size.xyz,v.up.w,u32(v.more.x),xmasGiftEdge(v.size.xyz));
  let local=v.at.xyz+mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*q[0];
  let p=xmasLie(local,id);
  return XmasGiftOut(xmasLain(p),p,local,q[0],q[1],v.up,v.side,v.size,v.paint,vec4f(v.more.yzw,v.at.w));
}
@vertex fn xmasGiftSun(v:XmasGiftIn)->@builtin(position) vec4f{
  let q=xmasGiftFace(v.index,v.size.xyz,v.up.w,u32(v.more.x),xmasGiftEdge(v.size.xyz));
  return xmasSunPlace(v.at.xyz+mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*q[0],u32(v.at.w));
}

fn xmasGiftStar(q:vec2f,r:f32)->f32{
  let a=abs(fract(atan2(q.x,q.y)/1.2566371+.5)-.5)*1.2566371;
  let p=length(q)*vec2f(cos(a),sin(a));
  // From a point of the star to the next hollow.
  let tip=vec2f(r,0.);
  let dent=.44*r*vec2f(.809,.588);
  let way=normalize(dent-tip);
  return dot(p-tip,vec2f(-way.y,way.x))*-1.;
}
fn xmasGiftTree(q:vec2f,r:f32)->f32{
  // Three skirts, one above the other, and a short trunk.
  let y=q.y/r;
  let tier=clamp(floor((y+.75)/.55),0.,2.);
  let top=-.75+.55*(tier+1.)+.24*(2.-tier)*.5;
  let wide=(.72-.17*tier)*sat((top-y)/(.55+.12*(2.-tier)));
  let body=max(abs(q.x)/r-wide,max(-.75-y,y-1.02))*.8;
  return min(body,max(abs(q.x)/r-.11,abs(y+.85)-.13))*r;
}
/** How much of the second color (x) and of the third (y) a printed paper shows. */
fn xmasGiftPrint(uv:vec2f,kind:f32,px:f32,scale:f32)->vec2f{
  if(kind<.5||kind>5.5){return vec2f(0.);}
  if(kind<1.5){ // stripes, a broad one and a fine one
    let d=abs(fract(uv.x/(.052*scale))-.5)*.052*scale;
    let broad=mix(xmasGiftInk(d-.0085*scale,px),.33,xmasGiftFar(px,.02*scale));
    let fine=mix(xmasGiftInk(abs(d-.0145*scale)-.0014*scale,px),.11,xmasGiftFar(px,.006*scale));
    return vec2f(broad,fine);
  }
  if(kind>4.5){ // plaid
    let cell=.075*scale;
    let d=abs(fract(uv/cell)-.5)*cell;
    let band=vec2f(xmasGiftInk(d.x-.013*scale,px),xmasGiftInk(d.y-.013*scale,px));
    let thin=vec2f(xmasGiftInk(abs(d.x-.026*scale)-.0012*scale,px),xmasGiftInk(abs(d.y-.026*scale)-.0012*scale,px));
    return vec2f(mix((band.x+band.y)*.5,.35,xmasGiftFar(px,.03*scale)),mix(max(thin.x,thin.y),.1,xmasGiftFar(px,.005*scale)));
  }
  let cell=select(select(.062,.05,kind<3.5),.036,kind<2.5)*scale;
  let g0=uv/cell;
  let row=floor(g0.y);
  let g1=vec2f(g0.x+.5*fract(row*.5)*2.,g0.y);
  let own=floor(g1);
  let q=(fract(g1)-.5)*cell;
  if(kind<2.5){return vec2f(mix(xmasGiftInk(length(q)-.27*cell,px),.23,xmasGiftFar(px,.5*cell)),0.);}
  if(kind<3.5){
    let turn=6.28*hash(own.x*7.3+own.y*31.7);
    let size=cell*(.3+.14*hash(own.x*3.1+own.y*17.));
    let s=vec2f(q.x*cos(turn)-q.y*sin(turn),q.x*sin(turn)+q.y*cos(turn));
    return vec2f(mix(xmasGiftInk(xmasGiftStar(s,size),px),.15,xmasGiftFar(px,.6*cell)),0.);
  }
  let other=step(.72,hash(own.x*5.7+own.y*13.3));
  let tree=mix(xmasGiftInk(xmasGiftTree(q-vec2f(0.,-.02*cell),.36*cell),px),.2,xmasGiftFar(px,.6*cell));
  return select(vec2f(tree,0.),vec2f(0.,mix(xmasGiftInk(xmasGiftStar(q,.3*cell),px),.15,xmasGiftFar(px,.6*cell))),other>.5);
}
/** Slope of small creases in paper, along both of its directions. */
fn xmasGiftCrease(uv:vec2f)->vec2f{
  let h=noise(uv);
  return vec2f(noise(uv+vec2f(.4,0.))-h,noise(uv+vec2f(0.,.4))-h);
}
/** Snow that has settled on something of the heap, more of it out from under the tree. */
fn xmasGiftSnow(local:vec3f,up:f32,id:u32)->f32{
  let snow=xmas.more.x;
  if(snow<=0.){return 0.;}
  let out=smoothstep(.35,1.05,length(local.xz)/xmas.trees[id].form.x);
  let grain=.5*noise(local.xz*9.+7.)+.3*noise(local.xz*31.)+.2*noise(local.xz*90.);
  return smoothstep(.0,.17,smoothstep(.45,.95,up)*snow*(.62+.5*out)+grain*.7-.76)*smoothstep(.3,.7,up);
}
@fragment fn xmasGiftFS(v:XmasGiftOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let id=u32(v.more.w);
  let px=max(xmasPixelSize(v.p),1e-4);
  let size=v.size.xyz;
  let q=v.q;
  var n=normalize(v.n);
  let shape=v.up.w;
  let wall=abs(n);
  let scale=clamp(2.6*min(size.x,size.z)+.45,.6,1.5);
  var uv=vec2f(q.x,0.);
  var dent=0.;
  var lean=vec3f(0.);
  var lid=0.;
  if(shape<.5){
    if(wall.x>max(wall.y,wall.z)){
      // The folded end: the sides are tucked in first, then the upper flap comes
      // down and the lower one over it, each cut off at 45 degrees.
      let e=size.z-abs(q.z);
      let t=size.y-q.y;
      let far=min(.62*size.y,1.1*size.z);
      let lower=min((e-q.y)*.707,far-q.y);
      let upper=min((e-t)*.707,far-t);
      let line=max(.0022,.8*px);
      let strong=.55*min(1.,.0034/line);
      if(lower>0.){
        uv=vec2f(size.x+q.y,q.z);
        lean=vec3f(0.,-.13,0.);
        dent=-.25*strong*exp(-lower/line);
      }else if(upper>0.){
        uv=vec2f(size.x+t,q.z);
        lean=vec3f(0.,.1,0.);
        dent=strong*exp(lower/line);
      }else{
        uv=vec2f(size.x+e,q.y);
        lean=vec3f(0.,0.,-.2*sign(q.z));
        dent=strong*exp(max(lower,upper)/line)+.16;
      }
    }else if(wall.y>wall.z){uv=vec2f(q.x,size.y+size.z-q.z);}
    else{uv=vec2f(q.x,select(-q.y,q.y,n.z>0.));}
  }else if(shape<1.5){
    if(wall.y>.7){uv=q.xz;}
    else{uv=vec2f(atan2(q.z,q.x)*size.x,q.y);}
    // A lid with a rim that stands out a little.
    lid=step(size.y-max(.3*size.y,.02),q.y);
    let rim=size.y-max(.3*size.y,.02)-q.y;
    if(rim>0.&&wall.y<.7){dent=.6*exp(-rim/max(.005,px));}
    else if(wall.y<.7){n=normalize(n+vec3f(0.,-.35*exp(rim/max(.002,px)),0.));}
  }else{uv=q.xz*1.1;}
  let foil=v.paint.w;
  let kraft=v.paint.x>3.5&&v.paint.x<4.5;
  let printed=xmasGiftPrint(uv+v.size.w*.37,v.side.w,px,scale)*(1.-lid);
  var paint=mix(mix(xmasGiftPaint(v.paint.x),xmasGiftPaint(v.paint.y),printed.x),xmasGiftPaint(v.paint.z),printed.y);
  if(lid>.5){paint=xmasGiftPaint(v.paint.y);}
  let near=1.-smoothstep(.0015,.006,px);
  if(kraft){paint*=.86+.28*mix(.5,noise(uv*vec2f(700.,160.)),near);}
  // Paper is never quite flat. It is creased most along the edges and folds.
  let edge=min(min(size.x-abs(q.x),size.z-abs(q.z)),min(q.y,size.y-q.y));
  let soft=step(1.5,shape);
  let creases=xmasGiftCrease(uv*42.+31.*v.size.w)*(.32+.5*exp(-max(edge,0.)/.02)+2.4*soft)+xmasGiftCrease(uv*11.+13.*v.size.w)*(.5+1.6*soft);
  let crumple=creases*mix(.55,1.05,foil)*mix(.45,1.,near)*(1.-lid);
  n=normalize(n+lean*select(1.,.6,foil>.5)+vec3f(crumple.x,0.,crumple.y)*wall.y+vec3f(crumple.x,crumple.y,0.)*wall.z+vec3f(0.,crumple.y,crumple.x)*wall.x);
  var m=xmasPlain(paint,n);
  m.rough=select(mix(.42,.2,foil),.86,kraft);
  m.metal=.88*foil;
  m.coat=select(mix(.55,1.,foil),.08,kraft);
  // The ribbon around it, a band each way.
  let band=v.more.x;
  if(band>.5){
    let twine=band>3.5;
    let half=select(clamp(.075*2.*min(size.x,size.z),.007,.02),.0022,twine);
    let off=v.more.z;
    var d=1.;
    if(wall.x<.75){d=abs(q.x-off*size.x)-half;}
    if(band<1.5||band>2.5){if(wall.z<.75){d=min(d,abs(q.z-.6*off*size.z)-half);}}
    if(twine){d=min(d,min(select(1.,abs(q.x-off*size.x-.007)-half,wall.x<.75),select(1.,abs(q.z-.6*off*size.z-.007)-half,wall.z<.75)));}
    let on=xmasGiftInk(d,max(px,.0006))*select(1.,min(1.,half/px*1.6),twine);
    dent=max(dent*(1.-on),.5*(1.-on)*exp(-max(d,0.)/max(.0035,.8*px))*min(1.,.006/px));
    let rib=cos(d*2600.)*.1*(1.-smoothstep(.0003,.0009,px));
    let color=select(xmasGiftPaint(v.paint.z),vec3f(.62,.46,.27),twine);
    m.paint=mix(m.paint,color*(.9+.3*smoothstep(-half,0.,d)),on);
    m.n=normalize(mix(m.n,normalize(v.n)+vec3f(rib,.25*rib,rib)*(1.-wall)+.35*creases.xyx*(1.-wall),on));
    m.rough=mix(m.rough,select(.34,.9,twine),on);
    m.metal=mix(m.metal,select(.35,0.,twine),on);
    m.coat=mix(m.coat,select(.9,0.,twine),on);
  }
  m.paint*=1.-sat(dent);
  m.n=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*m.n;
  // Less light gets in near the ground, on sides that look at the trunk, and deep under the boughs.
  let out=length(v.local.xz)/xmas.trees[id].form.x;
  m.open=mix(.5,1.,smoothstep(0.,.45,q.y/max(.1,size.y)))*mix(.55,1.,smoothstep(.2,1.,out))*(.8+.2*dot(m.n.xz,normalize(v.local.xz+1e-4)));
  let snow=xmasGiftSnow(v.local,m.n.y,id);
  m.paint=mix(m.paint,XMAS_SNOW,snow);
  m.rough=mix(m.rough,.8,snow);
  m.metal*=1.-snow;
  m.coat*=1.-.8*snow;
  return xmasPixel(m,v.p,v.local,id,41.,v.pos);
}

// Snow that has settled as a cushion on a present.
@vertex fn xmasGiftCapVS(v:XmasGiftIn)->XmasGiftOut{
  let id=u32(v.at.w);
  let deep=v.size.y*smoothstep(.22,1.,xmas.more.x);
  let size=vec3f(v.size.x,max(deep,.001),v.size.z);
  let q=xmasGiftFace(v.index,size,v.up.w,u32(v.more.x),min(.49*size.y,.02));
  let way=vec2f(q[1].x,q[1].z);
  let wave=noise(v.at.xz*31.+q[0].xz*26.)-.5;
  let bulge=vec3f(way.x,0.,way.y)*(.014*wave-.003)+vec3f(0.,select(0.,.5*wave*size.y,q[0].y>.6*size.y),0.);
  let local=v.at.xyz+mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*(q[0]+bulge);
  let p=xmasLie(local,id);
  return XmasGiftOut(select(xmasLain(p),vec4f(0.,0.,-1.,1.),deep<.002),p,local,q[0],q[1],v.up,v.side,vec4f(size,v.size.w),v.paint,vec4f(v.more.yzw,v.at.w));
}
fn xmasGroundSnow(local:vec3f,n:vec3f,px:f32)->XmasMatter{
  let soft=xmasGiftCrease(local.xz*19.)*.9+xmasGiftCrease(local.xz*90.)*.35*(1.-smoothstep(.002,.008,px));
  var m=xmasPlain(XMAS_SNOW,normalize(n+vec3f(soft.x,0.,soft.y)));
  m.rough=.75;
  m.coat=.12;
  m.thin=.25;
  return m;
}
@fragment fn xmasGiftCapFS(v:XmasGiftOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let n=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*normalize(v.n);
  var m=xmasGroundSnow(v.local,n,xmasPixelSize(v.p));
  m.open=.75+.25*sat(n.y);
  return xmasPixel(m,v.p,v.local,u32(v.more.w),41.,v.pos);
}

// Ribbons: the loops of a bow, its tails and curls, the knot, and a small tag.
struct XmasBowIn { @location(0) at:vec4f, @location(1) up:vec4f, @location(2) side:vec4f, @location(3) form:vec4f, @location(4) more:vec4f, @location(5) paint:vec4f, @builtin(vertex_index) index:u32 }
struct XmasBowOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) uv:vec2f, @location(4) @interpolate(flat) look:vec4f, @location(5) @interpolate(flat) id:u32 }
/** A ribbon that lies on the face from the knot outward and falls over the edge,
 * \`far\` away: how far out, and how high over the face. */
fn xmasTrail(x:f32,far:f32)->vec2f{
  let r=.012;
  let over=x-(far-r);
  if(over<=0.){return vec2f(x,0.);}
  let turn=min(over/r,1.35);
  let rest=max(0.,over-1.35*r);
  return vec2f(far-r+r*sin(turn)+rest*.22,-r*(1.-cos(turn))-rest*.975);
}
/** The middle line of a ribbon at \`t\`: out, up and across, and half its width. */
fn xmasRibbonLine(t:f32,kind:f32,form:vec4f,more:vec4f)->vec4f{
  let long=form.x;
  if(kind<.5){ // a loop
    let b=.785398*sin(3.14159*(t-.5));
    let r=long*sqrt(max(0.,cos(2.*b)));
    let a=form.z+more.x*b;
    return vec4f(r*cos(a),max(.002,r*sin(a)+.004),more.y*sin(3.14159*t)*r,form.y*mix(.3,1.,smoothstep(0.,.5*long,r)));
  }
  if(kind<1.5){ // a tail with a notch
    let q=xmasTrail(t*long,more.x);
    let wave=.5-.5*cos(6.283*(t*1.6+more.z));
    return vec4f(q.x,q.y+.004+.13*form.y*3.*wave*smoothstep(0.,.2,t),more.y*t*t*long,form.y*mix(.4,1.,smoothstep(0.,.16,t)));
  }
  if(kind<2.5){ // a curl
    let turns=6.283185*more.y*t;
    let r=form.z*(.55+.45*sin(3.14159*min(1.,t*1.2)));
    let q=xmasTrail(t*long,more.x);
    return vec4f(q.x+r*.35*sin(turns*.5),q.y+.003+r*(1.-cos(turns+more.z)),r*sin(turns+more.z)*1.1,form.y*(1.-.6*smoothstep(.85,1.,t)));
  }
  if(kind<3.5){ // the knot
    let a=mix(-.35,3.49,t);
    return vec4f(long*cos(a),long*.95*max(0.,sin(a))+.002,0.,form.y*(1.-.16*sin(a)));
  }
  // The tag on its string
  let on=smoothstep(.2,.3,t);
  return vec4f(t*long,.006+.02*long*sin(3.*t),.1*long*(1.-t),mix(.0009,form.y,smoothstep(.2,.36,t)));
}
@vertex fn xmasBowVS(v:XmasBowIn)->XmasBowOut{
  let id=u32(v.at.w);
  let columns=u32(v.paint.y);
  let t=f32(v.index%(columns+1u))/v.paint.y;
  let across=f32(v.index/(columns+1u))-1.;
  let kind=v.up.w;
  let here=xmasRibbonLine(t,kind,v.form,v.more);
  let before=xmasRibbonLine(max(0.,t-.02),kind,v.form,v.more);
  let after=xmasRibbonLine(min(1.,t+.02),kind,v.form,v.more);
  let along=normalize(after.xyz-before.xyz+vec3f(1e-6,0.,0.));
  // Across the ribbon: level, and square to the line.
  let wide=normalize(vec3f(0.,0.,1.)-along*along.z);
  var q=here.xyz+wide*across*max(here.w,.55*xmasStill(v.at.xyz,id));
  if(kind>.5&&kind<1.5&&across==0.&&t==1.){q-=along*here.w*.9;}
  // A ribbon arches a little across its width.
  let n=cross(wide,along);
  q+=n*select(.1,.02,kind>3.5)*here.w*(1.-across*across);
  let axes=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz));
  let local=v.at.xyz+axes*q;
  let p=xmasLie(local,id);
  return XmasBowOut(xmasLain(p),p,local,axes*(n+wide*across*.28),vec2f(t,across),vec4f(kind,v.paint.x,v.paint.zw),id);
}
@fragment fn xmasBowFS(v:XmasBowOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let view=xmasView(v.p);
  let px=xmasPixelSize(v.p);
  var n=normalize(v.n);
  let inner=dot(n,view)<0.;
  n=select(n,-n,inner);
  let kind=v.look.x;
  var m=xmasPlain(xmasGiftPaint(v.look.y),n);
  if(kind>3.5){
    m.paint=mix(vec3f(.5,.36,.2),vec3f(.8,.74,.62),step(.2,v.uv.x));
    let t=(v.uv.x-.36)/.64;
    let hole=length(vec2f((v.uv.x-.32)*2.2,v.uv.y*.55))-.07;
    let line=step(abs(v.uv.y),.62-.3*step(.6,t))*step(.18,t)*(1.-smoothstep(.02,.05,abs(fract(t*4.)-.5)-.04))*step(t,.85);
    m.paint*=1.-.75*line*(1.-smoothstep(.0012,.003,px));
    m.paint=mix(m.paint,vec3f(.03),sat(-hole*40.)*step(.24,v.uv.x));
    m.rough=.8;
    m.coat=.1;
  }else{
    let wired=smoothstep(.72,.9,abs(v.uv.y))*(1.-smoothstep(.001,.004,px));
    m.paint*=select(1.,.6,inner&&kind<.5)*(1.+.3*wired);
    m.rough=.3+.12*wired;
    m.metal=.4;
    m.coat=.95;
    // Deep in the bow it is dark.
    m.open=mix(.4,1.,smoothstep(.02,.4,min(v.uv.x,select(1.,1.-v.uv.x,kind<.5))));
  }
  let snow=xmasGiftSnow(v.local,n.y,v.id)*.8;
  m.paint=mix(m.paint,XMAS_SNOW,snow);
  m.coat*=1.-snow;
  m.metal*=1.-snow;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

// The cloth around the foot.
struct XmasSkirtIn {
  @location(0) a:vec4f, @location(1) b:vec4f, @location(2) c:vec4f, @location(3) d:vec4f, @location(4) e:vec4f, @location(5) f:vec4f, @location(6) h:vec4f, @location(7) i:vec4f,
  @location(8) place:vec4f, // column and ring, tree, size: below 0 under a toy train
  @location(9) loose:vec4f, @builtin(vertex_index) index:u32,
}
struct XmasSkirtOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) uv:vec4f, @location(4) @interpolate(flat) id:u32, @location(5) @interpolate(flat) sewn:f32 }
fn xmasSkirtBlend(t:f32)->vec4f{
  let s=t*t;
  let c=s*t;
  return .5*vec4f(-c+2.*s-t,3.*c-5.*s+2.,-3.*c+4.*s+t,c-s);
}
const XMAS_SKIRT=vec2f(48.,10.);
/** A point of the cloth, and how high it is in its folds, from -1 to 1. */
fn xmasSkirtPoint(v:XmasSkirtIn,t:vec2f)->vec4f{
  let w=xmasSkirtBlend(t.x);
  let q=mat4x2f(
    mat4x2f(v.a.xy,v.a.zw,v.b.xy,v.b.zw)*w,mat4x2f(v.c.xy,v.c.zw,v.d.xy,v.d.zw)*w,
    mat4x2f(v.e.xy,v.e.zw,v.f.xy,v.f.zw)*w,mat4x2f(v.h.xy,v.h.zw,v.i.xy,v.i.zw)*w)*xmasSkirtBlend(t.y);
  let a=(v.place.x+t.x)/XMAS_SKIRT.x*6.283185;
  let s=(v.place.y+t.y)/XMAS_SKIRT.y;
  let own=xmas.trees[u32(v.place.z)].form.z*40.;
  let free=mix(mix(v.loose.x,v.loose.y,t.x),mix(v.loose.z,v.loose.w,t.x),t.y);
  // Broad folds that open toward the edge, and small gathers around the trunk.
  let broad=sin(a*11.+1.7*sin(a*4.+own)+own)*.62+.38*sin(a*19.+2.2*sin(a*3.-own)+3.*s);
  let small=sin(a*31.+1.4*sin(a*5.+own));
  let fold=mix(small,broad,smoothstep(.12,.45,s))*mix(.35,1.,free);
  let tall=abs(v.place.w)*(.036*pow(s,1.4)*free+.008*smoothstep(0.,.08,s)*(1.-smoothstep(.2,.55,s)));
  let r=q.x+tall*.45*fold;
  return vec4f(r*cos(a),q.y+tall*(.8+fold),r*sin(a),fold*smoothstep(0.,.1,s));
}
@vertex fn xmasSkirtVS(v:XmasSkirtIn)->XmasSkirtOut{
  let id=u32(v.place.z);
  let t=vec2f(f32(v.index%5u),f32(v.index/5u))/4.;
  let here=xmasSkirtPoint(v,t);
  let local=here.xyz;
  let n=normalize(cross(xmasSkirtPoint(v,t+vec2f(0.,.08)).xyz-local,local-xmasSkirtPoint(v,t+vec2f(.08,0.)).xyz));
  let p=xmasLie(local,id);
  return XmasSkirtOut(xmasLain(p),p,local,n,vec4f((v.place.xy+t)/XMAS_SKIRT,abs(v.place.w),here.w),id,step(0.,v.place.w));
}
@fragment fn xmasSkirtFS(v:XmasSkirtOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let px=max(xmasPixelSize(v.p),1e-4);
  let view=xmasView(v.p);
  let own=xmasOwn(XMAS_GIFTS,0u);
  var n=normalize(v.n);
  n=select(n,-n,dot(n,view)<0.);
  let s=v.uv.y;
  let r=length(v.local.xz);
  let long=s*v.uv.z;
  let near=1.-smoothstep(.0015,.006,px);
  let fuzz=xmasGiftCrease(v.local.xz*150.)*near+xmasGiftCrease(v.local.xz*27.)*.8+xmasGiftCrease(v.local.xz*9.+3.)*1.1;
  // Velvet is dark where one looks into it, and lighter where the nap was brushed.
  let nap=.6*noise(v.local.xz*7.+17.)+.4*noise(v.local.xz*23.);
  let dye=xmasGiftPaint(own.x);
  var paint=mix(vec3f(dot(dye,vec3f(.3,.59,.11))),dye,.84)*(.36+.44*nap);
  // A row of small trees and stars sewn on, between two seams.
  let many=max(12.,round(6.283*v.uv.z*.8/.17));
  let cell=6.283*.8*v.uv.z/many;
  let at=vec2f((fract(v.uv.x*many)-.5)*cell,.8*v.uv.z-long);
  let star=fract(floor(v.uv.x*many)*.5)>.25;
  let sewn=select(xmasGiftTree(at,.36*cell),xmasGiftStar(at,.33*cell),star);
  let patch0=mix(xmasGiftInk(sewn,px),.25*step(abs(at.y),.3*cell),xmasGiftFar(px,.2*cell));
  let seam=min(abs(long-.8*v.uv.z-.55*cell),abs(long-.8*v.uv.z+.55*cell));
  let stitch=xmasGiftInk(seam-.0022,px)*smoothstep(.2,.35,abs(fract(v.uv.x*many*6.)-.5))*min(1.,.0044/px);
  // Under a track the sewn row would show in pieces between the sleepers.
  let motif=max(patch0,stitch)*v.sewn;
  paint=mix(paint,xmasGiftPaint(own.z),motif);
  let raised=v.sewn*(1.-motif)*exp(-abs(sewn)/max(.004,px))*.3;
  // A plush edge
  let trim=smoothstep(-.6*px,.6*px,long-.925*v.uv.z);
  let tuft=.75+.5*noise(v.local.xz*70.);
  paint=mix(paint*(1.-raised)*(1.-.22*near+.44*near*noise(v.local.xz*260.)),xmasGiftPaint(own.y)*tuft,trim);
  paint*=1.-.45*exp(-abs(long-.925*v.uv.z)/max(.006,px))*(1.-trim);
  var m=xmasPlain(paint,normalize(n+vec3f(fuzz.x,0.,fuzz.y)*mix(.7,2.2,trim)));
  m.rough=.95;
  m.coat=0.;
  // Felt and velvet shine softly where one looks along them.
  m.paint*=1.+1.5*pow(1.-sat(dot(n,view)),2.5);
  // Little light gets down between the folds, and under the hem.
  m.paint*=mix(.38,1.,smoothstep(-1.05,.35,v.uv.w));
  m.open=mix(.45,1.,smoothstep(.15,1.,r/xmas.trees[v.id].form.x));
  m.paint=mix(m.paint,XMAS_SNOW,xmasGiftSnow(v.local,n.y,v.id));
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

// The stand: a ring around the sawn trunk, its screws, and four legs that each find the ground.
struct XmasStandOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) look:vec4f }
@vertex fn xmasStandVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f,@location(1) form:vec4f)->XmasStandOut{
  let id=u32(what.x);
  let a=6.283185*f32(index%9u)/8.;
  let t=f32(index/9u)/8.;
  let edge=vec2f(xmasGiftPower(cos(a),.4),xmasGiftPower(sin(a),.4));
  let round=vec2f(cos(a),sin(a));
  let out=vec3f(cos(what.z),0.,sin(what.z));
  let across=vec3f(-out.z,0.,out.x);
  var local:vec3f;
  var n:vec3f;
  if(what.y<.5){ // the ring: over its rim from the inside to the outside
    let b=6.283185*t;
    let dir=vec3f(cos(b),0.,sin(b));
    local=dir*(form.x+form.z*.5*edge.x)+vec3f(0.,form.y+form.w*edge.y,0.);
    n=dir*round.x+vec3f(0.,round.y,0.);
  }else if(what.y<1.5){ // a leg: from the ring outward, bent down to its foot
    let bend=smoothstep(.1,.95,t);
    let at=vec2f(mix(form.x,form.z,1.-pow(1.-t,1.35)),mix(form.y,form.w,pow(bend,1.3)));
    let thick=.1*form.x+.006;
    local=out*(at.x+thick*edge.y*bend)+vec3f(0.,at.y+thick*edge.y*(1.-.6*bend),0.)+across*edge.x*thick*mix(1.5,2.3,t);
    n=normalize(across*round.x+(vec3f(0.,1.,0.)+out*bend)*round.y);
  }else{ // a screw with a bar through its end
    let x=mix(.9*form.x,form.x+form.z,t);
    let thick=form.w*select(1.,2.2,t>.8);
    local=out*x+vec3f(0.,form.y+thick*round.y,0.)+across*thick*round.x;
    n=across*round.x+vec3f(0.,round.y,0.);
  }
  let p=xmasLie(local,id);
  return XmasStandOut(xmasLain(p),p,local,n,vec4f(what.xyw,0.));
}
@fragment fn xmasStandFS(v:XmasStandOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let wood=v.look.z>.5&&v.look.y>.5&&v.look.y<1.5;
  let grain=noise(vec2f(atan2(v.local.z,v.local.x)*40.,length(v.local.xz)*18.));
  var m=xmasPlain(select(vec3f(.028,.034,.03),vec3f(.36,.2,.09)*(.6+.7*grain),wood),normalize(v.n));
  m.rough=select(.45,.75,wood);
  m.coat=select(.7,.2,wood);
  m.open=.5;
  return xmasPixel(m,v.p,v.local,u32(v.look.x),41.,v.pos);
}

// What lies on the ground without a body of its own: soft shade under the tree, needles and snow.
struct XmasGroundIn {
  @location(0) place:vec4f, @location(1) a:vec4f, @location(2) b:vec4f, @location(3) c:vec4f, @location(4) d:vec4f, @location(5) e:vec4f,
  @location(6) f:vec4f, @location(7) h:vec4f, @location(8) i:vec4f, @location(9) j:vec4f, @builtin(vertex_index) index:u32,
}
struct XmasGroundOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) cover:f32, @location(4) @interpolate(flat) id:u32 }
@vertex fn xmasGroundVS(v:XmasGroundIn)->XmasGroundOut{
  let id=u32(v.place.w);
  var all=array<vec4f,9>(v.a,v.b,v.c,v.d,v.e,v.f,v.h,v.i,v.j);
  let x=v.index%4u;
  let z=v.index/4u;
  let k=(z+1u)*6u+x+1u;
  let here=all[k/4u][k%4u];
  let y=floor(here)*.001;
  let slope=vec2f(floor(all[(k+1u)/4u][(k+1u)%4u])-floor(all[(k-1u)/4u][(k-1u)%4u]),floor(all[(k+6u)/4u][(k+6u)%4u])-floor(all[(k-6u)/4u][(k-6u)%4u]))*.0005/v.place.z;
  let deep=.03*smoothstep(.4,1.,xmas.more.x)*fract(here);
  let local=vec3f(v.place.x+f32(x)*v.place.z,y+deep,v.place.y+f32(z)*v.place.z);
  let p=xmas.trees[id].place.xyz+local;
  return XmasGroundOut(clip(warp(xmasNudge(p,.065))),p,local,normalize(vec3f(-slope.x,1.,-slope.y)),fract(here)/.9,id);
}
/** Fallen needles in cells of a hand's breadth: how much of one covers this place, and its shade. */
fn xmasGroundNeedles(p:vec2f,px:f32)->vec2f{
  let cell=.03;
  let own=floor(p/cell);
  let r=hash(own.x*12.7+own.y*37.3+3.);
  let turn=6.283*hash(own.x*5.1+own.y*71.9);
  let q=(fract(p/cell)-.5-vec2f(r-.5,.5-hash(r*91.))*.3)*cell;
  let along=vec2f(cos(turn),sin(turn));
  let d=max(abs(dot(q,vec2f(-along.y,along.x)))-.0007,abs(dot(q,along))-.0095);
  let wide=max(px,.0004);
  return vec2f(xmasGiftInk(d,wide)*min(1.,.0014/px*1.4)*step(.3,r),r);
}
@fragment fn xmasGroundFS(v:XmasGroundOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let tree=xmas.trees[v.id];
  let r=length(v.local.xz)/tree.form.x;
  let px=max(xmasPixelSize(v.p),1e-4);
  let cover=sat(v.cover);
  // The patch of snow around the foot grows outward. It ends in lobes and crumbs, not in a mist.
  let patchy=.5*noise(v.local.xz*4.+11.)+.27*noise(v.local.xz*13.)+.15*noise(v.local.xz*41.)+.08*noise(v.local.xz*130.);
  let deep=1.1*(mix(.55,1.7,smoothstep(.45,1.,xmas.more.x))-r)+1.5*(patchy-.5)-1.6*(1.-cover)-1.6*(1.-smoothstep(.36,.56,xmas.more.x));
  let snow=smoothstep(0.,max(.07,3.*px),deep);
  var needles=0.;
  var tone=0.;
  let thick=cover*(1.-snow)*smoothstep(1.35,.5,r);
  if(px<.006){
    let one=xmasGroundNeedles(v.local.xz,px);
    let two=xmasGroundNeedles(v.local.zx*1.13+5.3,px);
    needles=max(one.x,two.x)*step(1.-thick,.15+.8*noise(v.local.xz*9.));
    tone=select(two.y,one.y,one.x>two.x);
  }
  needles*=1.-smoothstep(.003,.006,px);
  let dark=.42*cover*smoothstep(1.2,.25,r)*(1.-.55*snow);
  let laid=snow+(1.-snow)*needles;
  let a=1.-(1.-laid)*(1.-dark);
  if(a<.004){discard;}
  var m=xmasGroundSnow(v.local,v.n,px);
  m.paint*=mix(.72,1.,smoothstep(0.,.22,deep));
  m.paint=mix(m.paint,mix(vec3f(.035,.07,.02),vec3f(.2,.1,.035),tone),needles*(1.-snow)/max(laid,.001));
  m.open=mix(.6,1.,smoothstep(.2,1.,r));
  let lit=select(vec3f(0.),atmospheric(v.p,xmasLit(m,v.p,v.local,v.id,xmasView(v.p))),laid>.002);
  return zonePixel(vec4f(lit*laid*(1.-dark)/a,a),Z_STONE);
}

// Soft shade where something touches what it lies on.
struct XmasShadeOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) at:vec2f, @location(2) @interpolate(flat) form:vec4f }
@vertex fn xmasShadeVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) up:vec4f,@location(2) side:vec4f,@location(3) form:vec4f)->XmasShadeOut{
  let c=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u]*(form.xy+form.z);
  let p=xmas.trees[u32(at.w)].place.xyz+at.xyz+side.xyz*c.x+cross(side.xyz,up.xyz)*c.y;
  return XmasShadeOut(clip(warp(xmasNudge(p,up.w))),p,c,vec4f(form.xyz,side.w));
}
@fragment fn xmasShadeFS(v:XmasShadeOut)->ZonePixel{
  let far=length(max(abs(v.at)-v.form.xy+.3*v.form.z,vec2f(0.)))/(1.3*v.form.z);
  let dark=v.form.w*pow(sat(1.-far),2.);
  if(dark<.004||xmasSunk(v.p)){discard;}
  return zonePixel(vec4f(vec3f(0.),dark),Z_STONE);
}
`;var Oe=`// The toy train on its round track. Its measures are widths of a car, and the
// clock of the part counts how many of them it has run.
struct XmasToyIn {
  @location(0) at:vec4f,   // middle: forward, up, to the right; how it lies
  @location(1) half:vec4f, // half sizes, what it is made of
  @location(2) more:vec4f, // how far behind the lamp, width of a car in meters, tree, columns of its mesh
  @location(3) a:vec4f, @location(4) b:vec4f, @location(5) c:vec4f, // see xmasTrackAt
  @builtin(vertex_index) index:u32,
}
struct XmasToyOut {
  @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) q:vec3f, @location(3) n:vec3f,
  @location(4) face:f32, @location(5) @interpolate(flat) stuff:f32, @location(6) @interpolate(flat) id:u32,
  @location(7) @interpolate(flat) half:vec4f, // half sizes of a box, and the width of a car in meters
}
/** A place on the track, and which way it goes there. */
struct XmasTrackSpot { at:vec3f, ahead:vec3f, up:vec3f, side:vec3f }
/** \`a\` begins with the radius and the mean height; then come four waves of the height, and the middle of the circle. */
fn xmasTrackAt(a:vec4f,b:vec4f,c:vec4f,turn:f32)->XmasTrackSpot{
  let k=vec2f(cos(turn),sin(turn));
  let k2=vec2f(k.x*k.x-k.y*k.y,2.*k.x*k.y);
  let k3=vec2f(k2.x*k.x-k2.y*k.y,k2.x*k.y+k2.y*k.x);
  let k4=vec2f(k2.x*k2.x-k2.y*k2.y,2.*k2.x*k2.y);
  let high=a.y+dot(a.zw,k)+dot(b.xy,k2)+dot(b.zw,k3)+dot(c.xy,k4);
  let rise=a.w*k.x-a.z*k.y+2.*(b.y*k2.x-b.x*k2.y)+3.*(b.w*k3.x-b.z*k3.y)+4.*(c.y*k4.x-c.x*k4.y);
  let ahead=normalize(vec3f(-k.y,rise/a.x,k.x));
  let side=vec3f(-k.x,0.,-k.y);
  return XmasTrackSpot(vec3f(c.z+a.x*k.x,high,c.w+a.x*k.y),ahead,cross(side,ahead),side);
}
/** Its bearing after \`far\` widths of a car. A track is a whole number of them long. */
fn xmasTrackTurn(far:f32,radius:f32,wide:f32)->f32{return 6.283185*fract(far/round(6.283185*radius/wide));}
/** Place, normal and the place on the piece itself, which is what its paint goes by. */
fn xmasToyPoint(v:XmasToyIn)->array<vec3f,3>{
  let pose=v.at.w;
  let half=v.half.xyz;
  let wide=v.more.y;
  let far=xmasOwn(XMAS_GIFTS,5u).x;
  let still=pose>4.5;
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(select(far-v.more.x,v.more.x,still),v.a.x,wide));
  // Trestles stand upright, whatever the track does.
  let upright=pose>5.5;
  let axes=mat3x3f(select(spot.ahead,normalize(vec3f(spot.ahead.x,0.,spot.ahead.z)),upright),select(spot.up,vec3f(0.,1.,0.),upright),spot.side);
  let round=pose>.5&&pose<3.5;
  var size=vec3f(half.x,2.*half.y,half.z);
  if(pose==1.){size=vec3f(half.y,2.*half.x,half.y);}
  if(pose==3.){size=vec3f(half.x,2.*half.z,half.x);}
  if(pose>6.5){size=vec3f(half.x,half.y,half.x);}
  let face=xmasGiftFace(v.index,size,select(0.,1.,round),u32(v.more.w),min(.022,.4*min(size.x,min(.5*size.y,size.z))));
  var q=face[0];
  var n=face[1];
  // The wheels turn by the way they go.
  let roll=far/max(half.x,.05);
  if(pose==1.){
    q=vec3f(q.y-half.x,q.x,q.z);
    n=vec3f(n.y,n.x,n.z);
  }else if(pose==3.){
    let c=cos(roll);
    let s=sin(roll);
    q=vec3f(q.x*c+q.z*s,q.z*c-q.x*s,q.y-half.z);
    n=vec3f(n.x*c+n.z*s,n.z*c-n.x*s,n.y);
  }else if(pose>6.5){
    // It hangs from its head, and leans to the side or along the track.
    q=vec3f(q.x,-q.y,q.z)+half.z*q.y*select(vec3f(0.,0.,1.),vec3f(1.,0.,0.),pose>7.5);
    n=vec3f(n.x,-n.y,n.z);
  }else{q.y-=half.y;}
  if(pose==4.){
    // The rod goes around with the pins of the large wheels.
    q+=vec3f(sin(far/.27),cos(far/.27),0.)*.14;
  }
  let paint=select(face[0],vec3f(face[0].x/half.x,face[0].y,face[0].z/half.x),pose==3.);
  return array<vec3f,3>(spot.at+axes*(v.at.xyz+q)*wide,axes*n,paint);
}
@vertex fn xmasToyVS(v:XmasToyIn)->XmasToyOut{
  let id=u32(v.more.z);
  let q=xmasToyPoint(v);
  let p=xmasLie(q[0],id);
  let flat=abs(xmasGiftFace(v.index,vec3f(1.,1.,1.),1.,u32(v.more.w),.05)[1].y);
  return XmasToyOut(xmasLain(p),p,q[0],q[2],q[1],flat,v.half.w,id,vec4f(v.half.xyz,v.more.y));
}
@vertex fn xmasToySun(v:XmasToyIn)->@builtin(position) vec4f{return xmasSunPlace(xmasToyPoint(v)[0],u32(v.more.z));}
@fragment fn xmasToyFS(v:XmasToyOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  let stuff=v.stuff;
  let px=xmasPixelSize(v.p);
  // How far a point on the long side of a box is from its edge
  let inner=min(v.half.x-abs(v.q.x),v.half.y-abs(v.q.y-v.half.y))+select(9.,0.,abs(v.q.z)>v.half.z-.01);
  let fine=px/v.half.w;
  // Enamelled tin
  var m=xmasPlain(xmasGiftPaint(min(stuff,5.)),normalize(v.n));
  m.rough=.24;
  m.coat=.85;
  if(stuff>5.5&&stuff<6.5){ // iron
    m.paint=vec3f(.03,.032,.037);
    m.rough=.42;
    m.coat=.6;
  }else if(stuff>6.5&&stuff<7.5){ // brass
    m.paint=vec3f(.8,.5,.17);
    m.metal=.95;
    m.rough=.22;
    m.coat=1.;
  }else if(stuff>7.5&&stuff<8.5){m.glow=vec3f(1.,.62,.27)*5.;
  }else if(stuff>8.5&&stuff<9.5){ // a wheel: rim, hub and six spokes
    let r=length(v.q.xz);
    let part=abs(fract(atan2(v.q.z,v.q.x)*.954930)-.5)*1.0472*r;
    let bar=max(smoothstep(.13,.08,.5236*r-part),max(smoothstep(.72,.78,r),smoothstep(.3,.24,r)));
    let solid=mix(bar,.7,smoothstep(.008,.02,px))*v.face+1.-v.face;
    let rim=smoothstep(.86,.9,r)*v.face+1.-v.face;
    m.paint=mix(m.paint*.05,mix(xmasGiftPaint(0.),vec3f(.5,.5,.52),rim),solid);
    m.metal=.9*rim*solid;
    m.open=mix(.3,1.,solid);
  }else if(stuff>9.5&&stuff<10.5){ // sleepers and trestles
    m.paint=vec3f(.115,.079,.05)*(.5+.9*noise(vec2f(v.q.x+v.q.y,v.q.z*.12)*160.+v.local.xz*40.));
    m.rough=.85;
    m.coat=.1;
  }else if(stuff>10.5&&stuff<11.5){m.glow=vec3f(1.,.5,.15)*.8*(1.-xmasGiftInk(min(inner,abs(v.q.x))-.022,fine));
  }else if(stuff>11.5&&stuff<12.5){ // coal
    let lump=xmasGiftCrease(v.q.xz*46.+3.);
    m.paint=vec3f(.02);
    m.n=normalize(m.n+3.*vec3f(lump.x,0.,lump.y));
    m.rough=.35;
  }else if(stuff<.5||stuff>12.5){
    if(stuff>12.5){m.paint=xmasOwn(XMAS_GIFTS,5u).yzw;}
    // A line of gold paint around the sides of the cab and the cars
    let line=xmasGiftInk(abs(inner-.055)-.011,fine)*(1.-xmasGiftFar(fine,.05));
    m.paint=mix(m.paint,vec3f(.8,.5,.17),line);
    m.metal=.8*line;
  }
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasTrackIn { @location(0) what:vec4f, @location(1) tree:vec4f, @location(2) a:vec4f, @location(3) b:vec4f, @location(4) c:vec4f, @builtin(vertex_index) index:u32 }
struct XmasRailOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) n:vec3f, @location(3) @interpolate(flat) id:u32 }
/** A piece of a rail: where it begins, how far it turns, its side and the width of a car. */
@vertex fn xmasRailVS(v:XmasTrackIn)->XmasRailOut{
  let id=u32(v.tree.x);
  let spot=xmasTrackAt(v.a,v.b,v.c,v.what.x+v.what.y*f32(v.index%7u)/6.);
  let row=v.index/7u;
  let across=select(-1.,1.,row>1u);
  let top=row==1u||row==2u;
  let half=max(.026*v.what.w,.45*xmasStill(spot.at,id));
  let local=spot.at+spot.side*(v.what.z*v.what.w+across*half)-spot.up*select(.07*v.what.w,0.,top);
  let p=xmasLie(local,id);
  return XmasRailOut(xmasLain(p),p,local,spot.side*across*.7+spot.up*select(.05,.9,top),id);
}
@fragment fn xmasRailFS(v:XmasRailOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var m=xmasPlain(vec3f(.56,.55,.53),normalize(v.n));
  m.metal=.95;
  m.rough=.28;
  m.coat=1.;
  return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

// What goes with the train and has no body: steam, the light of its lamp, and the shade under it.
struct XmasPuffOut { @builtin(position) pos:vec4f, @location(0) p:vec3f, @location(1) local:vec3f, @location(2) at:vec2f, @location(3) @interpolate(flat) look:vec4f, @location(4) @interpolate(flat) id:u32 }
fn xmasCorner(index:u32)->vec2f{return array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u];}
/** A round thing that faces the eye. */
fn xmasPuffAt(local:vec3f,id:u32,size:f32,corner:vec2f)->vec3f{
  let p=xmasLie(local,id);
  let view=xmasView(p);
  let side=normalize(cross(view,vec3f(0.,1.,.01)));
  return p+(side*corner.x+cross(side,view)*corner.y)*size;
}
@vertex fn xmasSteamVS(v:XmasTrackIn)->XmasPuffOut{
  let id=u32(v.tree.x);
  let wide=v.what.w;
  let far=xmasOwn(XMAS_GIFTS,5u).x;
  // Each puff stays over the place where it left the chimney, rises and thins out.
  let age=fract(far/7.+v.what.z);
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(far-v.what.y-6.4*age,v.a.x,wide));
  let local=spot.at+(spot.up*(1.42+1.5*age)+spot.side*.35*age*sin(9.*v.what.z)+vec3f(.5,0.,.2)*age*age)*wide;
  let at=xmasCorner(v.index);
  let p=xmasPuffAt(local,id,(.1+.5*sqrt(age))*wide,at);
  return XmasPuffOut(clip(p),p,local,at,vec4f(.55*pow(1.-age,1.6)*smoothstep(0.,.05,age),v.what.z,0.,0.),id);
}
@fragment fn xmasSteamFS(v:XmasPuffOut)->ZonePixel{
  let lump=.6*noise(v.at*5.+97.*v.look.y)+.4*noise(v.at*13.+41.*v.look.y);
  let a=v.look.x*smoothstep(1.,.15,length(v.at)+.7*(lump-.5));
  if(a<.004||xmasSunk(v.p)){discard;}
  var m=xmasPlain(vec3f(.8,.8,.82),normalize(xmasView(v.p)*.6+vec3f(0.,.8,0.)));
  m.coat=0.;
  m.thin=.8;
  return zonePixel(vec4f(atmospheric(v.p,xmasLit(m,v.p,v.local,v.id,xmasView(v.p))),a),Z_PROPS);
}
const XMAS_LAMP=vec3f(1.,.6,.25);
@vertex fn xmasBeamVS(v:XmasTrackIn)->XmasPuffOut{
  let id=u32(v.tree.x);
  let wide=v.what.w;
  let far=xmasOwn(XMAS_GIFTS,5u).x-v.what.y;
  if(v.what.x<.5){
    let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(far,v.a.x,wide));
    let local=spot.at+spot.up*1.08*wide;
    let q=xmasLie(local,id);
    let view=xmasView(q);
    let at=vec2f(f32(v.index%9u)/4.-1.,f32(v.index/9u)-1.);
    let p=xmasPuffAt(local,id,max(.62*wide,4.*xmasPixelSize(q)),at)+view*.02;
    return XmasPuffOut(clip(p),p,local,at,vec4f(0.,.95*smoothstep(-.05,.7,dot(spot.ahead,view)),0.,0.),id);
  }
  // Light that lies on the track ahead.
  let along=f32(v.index%9u)/8.;
  let side=f32(v.index/9u)-1.;
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(far+.3+5.6*along,v.a.x,wide));
  let local=spot.at+(spot.side*side*mix(.3,1.5,along)-spot.up*.06)*wide;
  let p=xmas.trees[id].place.xyz+local;
  return XmasPuffOut(clip(warp(xmasNudge(p,.06))),p,local,vec2f(along,side),vec4f(1.,.3,0.,0.),id);
}
@fragment fn xmasBeamFS(v:XmasPuffOut)->ZonePixel{
  if(xmasSunk(v.p)){discard;}
  var soft=pow(sat(1.-length(v.at)),2.5);
  if(v.look.x>.5){
    let across=sat(1.-v.at.y*v.at.y);
    soft=across*across*smoothstep(0.,.12,v.at.x)*pow(1.-v.at.x,1.7);
  }
  return zonePixel(vec4f(XMAS_LAMP*soft*v.look.y,0.),Z_PROPS);
}
@vertex fn xmasUnderVS(v:XmasTrackIn)->XmasPuffOut{
  let id=u32(v.tree.x);
  let wide=v.what.w;
  let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(xmasOwn(XMAS_GIFTS,5u).x-v.what.y,v.a.x,wide));
  let at=xmasCorner(v.index);
  let local=spot.at+(spot.ahead*at.x*(v.what.z+.25)+spot.side*at.y*.72-spot.up*.06)*wide;
  let p=xmas.trees[id].place.xyz+local;
  return XmasPuffOut(clip(warp(xmasNudge(p,.055))),p,local,at,vec4f(0.),id);
}
@fragment fn xmasUnderFS(v:XmasPuffOut)->ZonePixel{
  let edge=smoothstep(vec2f(1.),vec2f(.55),abs(v.at));
  let dark=.6*edge.x*edge.y;
  if(dark<.004||xmasSunk(v.p)){discard;}
  return zonePixel(vec4f(vec3f(0.),dark),Z_STONE);
}
`;var Ge=`// How everything on a Christmas tree meets the light, so that it stays one tree.
struct XmasMatter {
  paint:vec3f,  // colour in linear light
  n:vec3f,      // normal of the fine relief
  rough:f32,    // 0 mirror, 1 chalk
  metal:f32,    // 1 when reflections take the colour of the paint
  coat:f32,     // strength of its reflections, 1 for glass and foil, 0 for felt
  open:f32,     // sky and lamps that reach it, 0 deep inside the tree, 1 outside
  thin:f32,     // light that comes through from behind
  glow:vec3f,   // light of its own
}
fn xmasPlain(paint:vec3f,n:vec3f)->XmasMatter{return XmasMatter(paint,n,.7,0.,.25,1.,0.,vec3f(0.));}
fn xmasView(p:vec3f)->vec3f{return normalize(scenePoint(g.eye.xyz)-p);}
const XMAS_SNOW=vec3f(.86,.91,.96);
/** Drop what lies under the water in the pool's mirror. */
fn xmasSunk(p:vec3f)->bool{return g.detail.z>0.&&p.y<poolStage();}

/** Light on a piece of the tree in the scene's sun, sky, lamps and fire, and in
 * the tree's own lights (xmasLampLight in lights.wgsl). */
fn xmasLit(m:XmasMatter,p:vec3f,local:vec3f,id:u32,view:vec3f)->vec3f{
  let n=normalize(m.n+view*max(0.,.03-dot(m.n,view)));
  let day=lightColor()*shadow(p+n*.03);
  let nl=dot(n,g.sun.xyz);
  let nv=sat(dot(n,view));
  let dull=m.paint*(1.-m.metal);
  let f0=mix(vec3f(.04),m.paint,m.metal);
  let fresnel=f0+(max(vec3f(1.-m.rough),f0)-f0)*pow(1.-nv,5.);
  var lit=dull*(skyTint()*(.26+.17*n.y)*m.open*(.3+.7*g.ambient.x)+day*.36*sat(nl)+lightColor()*.03*m.open);
  lit+=m.paint*m.thin*day*.3*sat(-nl)*(.3+.7*pow(sat(dot(-view,g.sun.xyz)),3.));
  lit+=day*min(ggx(n,view,max(.06,m.rough),.04),8.)*m.coat*mix(vec3f(1.),m.paint/max(.04,max(m.paint.r,max(m.paint.g,m.paint.b))),m.metal);
  if(m.coat>0.){lit+=environment(reflect(-view,n),m.rough)*fresnel*m.coat*m.open;}
  lit+=(rig(p,n,view,m.paint,m.rough)+hearthLight(p,n,view,m.paint,m.rough)+strike(p,n,view,m.paint))*m.open;
  lit+=xmasLampLight(m,local,id,n,view);
  return lit;
}
/** Through haze and grading, as the eye gets it. Alpha 34 marks a plant, 41 a thing. */
fn xmasAired(color:vec3f,glow:vec3f,p:vec3f,mark:f32,at:vec4f)->ZonePixel{
  let plant=mark<36.;
  let lit=select(color,gradeTarget(color,g.plantGrade),plant)+glow;
  return gradeSample(vec4f(atmospheric(p,lit),select(119.,120.,plant)),select(Z_PROPS,Z_PLANTS,plant),p.y,gradeRain(p.y),0.,at.xy);
}
/** The usual end of a fragment stage. \`p\` is in the scene, \`local\` in tree space. */
fn xmasPixel(m:XmasMatter,p:vec3f,local:vec3f,id:u32,mark:f32,at:vec4f)->ZonePixel{
  return xmasAired(xmasLit(m,p,local,id,xmasView(p)),m.glow,p,mark,at);
}
`;var Re=`// Where everything on a Christmas tree is. Parts give places in tree space
// (shape.ts): meters from the foot of the trunk, axes as in the scene.
struct XmasTree {
  place:vec4f, // foot, height
  form:vec4f, // widest radius, trunk radius, its own number, height of the lowest boughs
}
struct XmasLook {
  more:vec4f, // snow, sway, trees, seconds
  parts:array<vec4f,48>, // eight rows for each part, see xmasOwn
  trees:array<XmasTree,7>,
}
@group(1) @binding(0) var<uniform> xmas:XmasLook;

// The places of the parts in the list of trees.ts.
const XMAS_FIR=0u; const XMAS_LIGHTS=1u; const XMAS_BAUBLES=2u; const XMAS_GARLANDS=3u; const XMAS_TOPPER=4u; const XMAS_GIFTS=5u;
/** One of the eight rows that a part fills in look(). */
fn xmasOwn(part:u32,row:u32)->vec4f{return xmas.parts[part*8u+row];}

/** How far the wind moves a place on a tree. It goes by the place alone, so
 * needles, lamps and everything that hangs at one spot move as one. */
fn xmasSway(p:vec3f,id:u32)->vec3f{
  let tree=xmas.trees[id];
  let t=xmas.more.w;
  let up=max(0.,p.y)/tree.place.w;
  let out=length(p.xz);
  let phase=6.283*tree.form.z+.31*tree.place.x+.23*tree.place.z;
  // The top leans slowly, and each bough bobs in its own time.
  let gust=.6+.4*sin(.37*t+phase);
  let lean=vec2f(sin(1.13*t+phase)+.45*sin(1.97*t+1.7*phase),.7*sin(.93*t+2.1*phase))*gust*up*up*.012*tree.place.w;
  let around=atan2(p.z,p.x+1e-5);
  let bob=sin(2.1*t+3.*around+5.2*up+phase)*.6+.4*sin(3.3*t-2.*around+9.*up);
  let soft=out*out/(out+.35*tree.form.x+.01);
  return xmas.more.y*vec3f(lean.x,gust*bob*soft*.045,lean.y);
}
/** The same place once snow has bent the boughs down. What stands under them stays. */
fn xmasLaden(p:vec3f,id:u32)->vec3f{
  let tree=xmas.trees[id];
  let heavy=xmas.more.x*xmas.more.x*smoothstep(.6,1.3,p.y/tree.form.w);
  return p-vec3f(0.,.07*heavy*dot(p.xz,p.xz)/tree.form.x,0.);
}
/** A place on a tree as it stands in the scene, before the scene bends. */
fn xmasWorld(p:vec3f,id:u32)->vec3f{return xmas.trees[id].place.xyz+xmasLaden(p,id)+xmasSway(p,id);}
/** The same as the camera sees it. Give this to clip() and to the fragment stage. */
fn xmasPlace(p:vec3f,id:u32)->vec3f{return warp(xmasWorld(p,id));}
/** Clip space of the sun. The map holds still trees, so nothing sways in it. */
fn xmasSunPlace(p:vec3f,id:u32)->vec4f{
  let q=g.light*vec4f(warp(xmas.trees[id].place.xyz+xmasLaden(p,id)),1.);
  return vec4f(q.xy,max(q.z,0.),q.w);
}
/** Meters that one pixel covers here. Nothing drawn may be finer than about this. */
fn xmasPixelSize(p:vec3f)->f32{
  return 2.*clip(p).w/(length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y))*g.screen.y)*g.sampling.x;
}
/** Two directions across a tangent. */
fn xmasFrame(along:vec3f)->mat3x3f{
  let side=normalize(cross(along,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(along.y)>.95)));
  return mat3x3f(side,along,cross(side,along));
}
`;var le=7,ue={fir:{shader:qe,passes:{trunk:{vertex:"xmasTrunkVS",fragment:"xmasTrunkFS",sun:"xmasTrunkSun",rows:1},limb:{vertex:"xmasLimbVS",fragment:"xmasLimbFS",sun:"xmasLimbSun",rows:3},fork:{vertex:"xmasForkVS",fragment:"xmasForkFS",sun:"xmasForkSun",rows:4},snow:{vertex:"xmasPadVS",fragment:"xmasPadFS",sun:"xmasPadSun",cut:!0,rows:4}}},lights:{shader:Te,passes:{wire:{vertex:"xmasWireVS",fragment:"xmasWireFS",rows:6},bulb:{vertex:"xmasBulbVS",fragment:"xmasBulbFS",rows:2},halo:{vertex:"xmasHaloVS",fragment:"xmasHaloFS",rows:8,blend:"glow"}}},baubles:{shader:Le,passes:{glass:{vertex:"xmasGlassVS",fragment:"xmasGlassFS",sun:"xmasGlassSun",rows:5},figure:{vertex:"xmasFigureVS",fragment:"xmasFigureFS",sun:"xmasFigureSun",rows:5},clear:{vertex:"xmasFigureVS",fragment:"xmasClearFS",rows:5,blend:"over"},hook:{vertex:"xmasHookVS",fragment:"xmasHookFS",sun:"xmasHookSun",rows:5}}},garlands:{shader:Fe,passes:{tinsel:{vertex:"xmasTinselVS",fragment:"xmasTinselFS",rows:le},beads:{vertex:"xmasBeadVS",fragment:"xmasBeadFS",rows:le},ribbon:{vertex:"xmasRibbonVS",fragment:"xmasRibbonFS",sun:"xmasRibbonSun",rows:le}}},topper:{shader:Xe,passes:{star:{vertex:"xmasStarVS",fragment:"xmasStarFS",sun:"xmasStarSun",rows:1},form:{vertex:"xmasFormVS",fragment:"xmasFormFS",sun:"xmasFormSun",rows:4},bow:{vertex:"xmasRibbonVS",fragment:"xmasRibbonFS",sun:"xmasRibbonSun",rows:le},halo:{vertex:"xmasGloryVS",fragment:"xmasGloryFS",rows:1,blend:"glow"}}},gifts:{shader:Me+Oe,passes:{gift:{vertex:"xmasGiftVS",fragment:"xmasGiftFS",sun:"xmasGiftSun",rows:6},bow:{vertex:"xmasBowVS",fragment:"xmasBowFS",rows:6},skirt:{vertex:"xmasSkirtVS",fragment:"xmasSkirtFS",rows:10},stand:{vertex:"xmasStandVS",fragment:"xmasStandFS",rows:2},cap:{vertex:"xmasGiftCapVS",fragment:"xmasGiftCapFS",rows:6},bed:{vertex:"xmasToyVS",fragment:"xmasToyFS",sun:"xmasToySun",rows:6},toy:{vertex:"xmasToyVS",fragment:"xmasToyFS",rows:6},rail:{vertex:"xmasRailVS",fragment:"xmasRailFS",rows:5},ground:{vertex:"xmasGroundVS",fragment:"xmasGroundFS",rows:10,blend:"over"},shade:{vertex:"xmasShadeVS",fragment:"xmasShadeFS",rows:4,blend:"over"},under:{vertex:"xmasUnderVS",fragment:"xmasUnderFS",rows:5,blend:"over"},beam:{vertex:"xmasBeamVS",fragment:"xmasBeamFS",rows:5,blend:"glow"},steam:{vertex:"xmasSteamVS",fragment:"xmasSteamFS",rows:5,blend:"over"}}}},ka=[Re,Ge,...Object.values(ue).map(({shader:t})=>t)],za=Ae(ue),Sa=Object.keys(ue.fir.passes).map(t=>`fir ${t}`);var pt=/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,xt=/^\s*(?:@\w+(?:\([^)]*\))?\s*)*(?:(fn)|struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/,_e=new Map;function pe(t){let e=xt.exec(t);return{text:t,name:e?.[2],fn:!!e?.[1],uses:new Set(t.match(/(?<![\w.])[A-Za-z_]\w*/g)),calls:new Set(t.match(/\b[A-Za-z_]\w*(?=\s*\()/g))}}function gt(t){let e=_e.get(t);if(e)return e;let i=t.replace(pt," ").replace(/^[ \t]+/gm,""),r=[],n=0,c=0;for(let{0:a,index:s}of i.matchAll(/[{}()[\];]/g))a==="{"||a==="("||a==="["?n++:a!==";"&&n--,!(n||a!=="}"&&a!==";")&&(r.push(pe(i.slice(c,s+1))),c=s+1);if(n||i.slice(c).trim())throw Error("Incomplete shader file");return _e.set(t,r),r}function ee(...t){let e=new Map;for(let i of t){let r=pe(`
${i}`);if(!r.name)throw Error("Unnamed shader replacement");e.set(r.name,r)}return e}var wt={stain:{asks:/\bif\((?=stained\w*\(\)\)\{)/,replace:ee("const stainedWater=false;")},lake:{asks:/\bif\((?=atLake\(\)(?:&&|\)\{))/,replace:ee("fn atLake()->bool{return false;}")},objects:{asks:/\bif\((?=hasObjects\(\)(?:&&|\)\{))/,replace:ee("fn hasObjects()->bool{return false;}")},slide:{asks:/\bif\((?=bySlide\(\)\)\{)/,replace:ee("fn bySlide()->bool{return false;}")},flooding:{asks:/\bif\((?=flooding&&)/},drawing:{asks:/\bif\((?=drawing(?:&&|\)\{))/},realSheet:{asks:/\bif\((?=realFalls&&)/},surges:{asks:/\bif\((?=surges&&)/},sky:{asks:/\bif\((?=otherSkies\(\)\)\{)/},spray:{asks:/\bif\((?=otherSpray\(\)(?:&&|\)\{))/},lighting:{asks:/\bif\((?=otherLights\(\)\)\{|g\.style\.x==N64&&id<10\)\{)/,replace:ee("fn warp(source:vec3f)->vec3f{return source;}")},water:{asks:/\bif\((?=(?:otherLiquids|poolExtras)\(\)(?:&&|\)\{))/,replace:ee("fn dyeCoat(base:vec3f,world:vec2f,track:vec2f,span:f32,pool:bool,froth:f32)->vec4f{return vec4f(base,1.);}","fn dosed()->bool{return false;}","fn stirred(st:vec2f)->Phases{return Phases(vec4f(1.,0.,0.,0.),0.);}","fn phaseCount(w:vec4f)->i32{return 1;}","fn phaseMaterial(i:i32)->vec4f{return vec4f(g.tint.rgb,0.);}","fn phaseShare(id:f32,w:vec4f)->f32{return select(0.,1.,id==0.);}","fn syrupWeight(w:vec4f)->f32{return 0.;}")}},Ie=new WeakMap;function Ce(t,e){let i=1;for(;e<t.length;e++){let r=t.charAt(e);if("({[".includes(r))i++;else if(")}]".includes(r)&&--i===0)return e+1}throw Error("Unclosed shader block")}function yt(t,e){let{asks:i,replace:r}=wt[t],n=e.name&&r?.get(e.name);if(n)return n;if(!i.test(e.text))return e;let c=Ie.get(e)??{};if(c[t])return c[t];let{text:a}=e;for(let o=i.exec(a);o;o=i.exec(a)){let l=Ce(a,o.index+o[0].length);for(;/\s/.test(a.charAt(l));)l++;if(a[l]!=="{")throw Error(`Expected a block for ${t} in ${e.name}`);let d=Ce(a,l+1),f=a.slice(0,o.index),m=a.slice(d),x=/^\s*else\b/.exec(m);a=x?f+m.slice(x[0].length):f.replace(/\belse\s*$/,"")+m}let s=pe(a);return c[t]=s,Ie.set(e,c),s}var Ee=new WeakMap,Aa=(t,...e)=>Ee.get(t)?.(...e)??t,Be=class{constructor(e,i,...r){this.device=e;this.label=i;this.files=r}device;label;modules=new Map;files;index;module(...e){return this.without([],...e)}without(e,...i){let r=[i.join(),...e].join(" without "),n=this.modules.get(r);if(!n){let c=this.reach(i,e);n=this.device.createShaderModule({label:this.label,code:c}),this.modules.set(r,n),e.length&&Ee.set(n,(...a)=>this.without(e.filter(s=>!a.includes(s)),...i))}return n}reach(e,i){if(!this.index){let s=this.files.flatMap(gt);this.index={all:s,named:new Map(s.map(o=>[o.name,o]))}}let{all:r,named:n}=this.index,c=new Map,a=s=>{if(!s||c.has(s))return;let o=i.reduce((l,d)=>yt(d,l),s);c.set(s,o.text);for(let l of o.uses){let d=n.get(l);d&&(!d.fn||o.calls.has(l))&&a(d)}};for(let s of e){if(!n.has(s))throw Error(`${this.label} has no ${s}`);a(n.get(s))}for(let s of r)s.name||a(s);return r.map(s=>c.get(s)).join("")}};export{Ke as a,Gt as b,It as c,Ct as d,Bt as e,Et as f,Dt as g,ie as h,de as i,Wt as j,Vt as k,at as l,Se as m,ot as n,ae as o,Zt as p,Pe as q,Kt as r,Jt as s,bt as t,kt as u,me as v,St as w,Tt as x,Lt as y,Ue as z,Ze as A,Ft as B,Xt as C,Yt as D,Qt as E,Ae as F,ta as G,ue as H,ka as I,za as J,Sa as K,Aa as L,Be as M};
