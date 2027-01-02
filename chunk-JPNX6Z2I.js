import{z as q}from"./chunk-ZR6PUDWK.js";function V(t){if(t.hash)return!1;let{search:e}=t;if(e?.includes("cascade-update")){let a=new URLSearchParams(e);a.delete("cascade-update"),e="?"+a.toString()}return/^\?lite=(quick|1|ultra)$/.test(e)}var ze=[2048,1024,512];function Y(t,e,a,l){let o=Math.min(t,e);return a&&o>0&&(o<=600||!l&&o<=1024)}function ke(t,e,a=!1){return a?t?1024:2048:e?.edge&&e.edge<=960?512:e?.quality==="Low"?1024:e?.quality==="Ultra"&&!e.edge?2048:t?1024:2048}function p(t=globalThis.navigator){if(!t)return!1;let{platform:e,userAgent:a,maxTouchPoints:l}=t;return/iPhone|iPad|iPod/i.test(a)||l>1&&(/^Mac/.test(e)||/Macintosh/i.test(a))}function d({info:t}){let e=t?.description||[t?.vendor,t?.architecture].filter(Boolean).join(" ");return!!t?.isFallbackAdapter||/llvmpipe|swiftshader|software rasterizer/i.test(e)}var h=()=>p()||Y(screen.width,screen.height,matchMedia("(pointer: coarse)").matches,matchMedia("(hover: hover)").matches);var J=["Auto","Light","Full only"],X="cascade.loading.v1";function ee(){try{let t=localStorage.getItem(X);return J.find(e=>e===t)??"Auto"}catch{return"Auto"}}function qe(t){try{localStorage.setItem(X,t)}catch{}}function Xe(t,e,a){if(t==="Full only")return;let l=t==="Light"||e>0&&e<1080;return{delay:a?0:350,edge:Math.min(e||1/0,l?640:1024),fps:l?15:24}}async function _(t){let e=()=>navigator.gpu?.requestAdapter(t);return await e()??await e()}function g(t){return Object.assign(new Error(t),{name:"WebGPUUnavailable"})}async function te(t=p()){let e=navigator.gpu;if(t){if(!e?.requestAdapter)throw g("WebGPU is unavailable. Open the HTTPS site in Safari on iOS or iPadOS 26 or later.");let o=await e.requestAdapter();if(!o)throw g("WebGPU did not provide a graphics device. Close other graphics tabs and try again.");return{adapter:o,device:await o.requestDevice()}}let a={powerPreference:"high-performance"},l=await _(a);if(!l)throw g("WebGPU is unavailable. Enable hardware acceleration in a WebGPU browser and open this page over HTTPS or localhost.");try{return await T(l)}catch(o){if(!(o instanceof Error)||!/external instance reference no longer exists/i.test(o.message))throw o;let s=await e?.requestAdapter(a);if(!s||s===l)throw o;return T(s)}}async function T(t){let e=await t.requestDevice({requiredFeatures:t.features.has("timestamp-query")?["timestamp-query"]:[],requiredLimits:{maxTextureDimension2D:Math.min(16384,t.limits.maxTextureDimension2D)}});return{adapter:t,device:e}}function A(t,e){let a=globalThis.waterfallOpening?.pack;if(a?.device===t){for(let l of a.jobs.values())if(l.code===e)return l.shader}}function je(t){let e=globalThis.waterfallOpening,a=e?.pack;if(!(!e||!a))return delete e.pack,a.device===t?a.jobs:void 0}function Fe(){let t=globalThis.waterfallOpening;if(!t?.graphics)return t&&delete t.pipelines,te();let e=t.graphics;return delete t.graphics,e}function Ie(t,e){let a=globalThis.waterfallOpening;if(!a||a.scans)return;let l=fetch(t).then(async o=>{if(!o.ok)throw Error("Unable to load landscape scans.");if(!o.body||!e||a.terrain!==e)return o.arrayBuffer();let[s,n]=o.body.tee();try{e.postMessage({landscape:n},[n])}catch{n.cancel().catch(()=>{})}return new Response(s).arrayBuffer()});l.catch(()=>{}),a.scans={url:t,body:l}}function Me(t){let e=globalThis.waterfallOpening,a=e?.scans;if(!(!e||!a)&&(delete e.scans,a.url===t||new URL(a.url,location.href).href===new URL(t,location.href).href))return a.body}function Le(){let t=globalThis.waterfallOpening,e=t?.terrain;return e&&delete t.terrain,e}function Ze(t){let e=globalThis.waterfallOpening;!e?.graphics||e.pipelines||h()||(e.pipelines=e.graphics.then(async({adapter:a,device:l})=>(e.priority&&await e.priority,d(a)?void 0:t(l)),()=>{}))}function Ge(){let t=globalThis.waterfallOpening,e=t?.pipelines;return e&&delete t.pipelines,e??t?.priority?.then(()=>{})}var ae=.432,oe=2*Math.PI;function c(t,e,a){let l=oe*t/e;return[a*Math.sin(l),a*Math.cos(l)]}function le(t){let e=t==="Inverted star"?[]:[[0,0,ae]],a=[];function l(...o){let s;for(let n of o)s&&a.push([s,n]),s=n}switch(t){case"Upright star":for(let o=0;o<5;o++)l(c(o,5,.42),c(o+2,5,.42));break;case"Inverted star":for(let o=0;o<5;o++)l(c(o+.5,5,.42),c(o+2.5,5,.42));break;case"Solar wheel":e.push([0,0,.163],[0,0,.06]);for(let o=0;o<12;o++)l(c(o,12,.22),c(o,12,o%2?.31:.427));break;case"Three moons":for(let o=0;o<3;o++)e.push([...c(o,3,.151),.209]);break;case"Lotus":for(let o of[-1,1])l([0,.315],[o*.104,.105],[0,-.177],[o*.237,.137],[o*.205,-.054],[0,-.177],[o*.347,-.032],[o*.216,-.199],[0,-.238]);break;case"Compass rose":e.push([0,0,.066],[0,0,.251]);for(let o=0;o<8;o++)l(c(o,8,o%2?.275:.417),c(o+.5,8,.134),c(o+1,8,o%2?.417:.275));break;case"Mountain":l([-.397,-.156],[-.167,.144],[.043,-.156]),l([-.014,-.074],[.166,.198],[.392,-.156]),l([-.398,-.156],[.398,-.156]),e.push([-.033,.242,.076]);break;case"Tides":for(let o of[.03,-.114,-.258]){let s=.372+o*.28;l([-s,o],[-s/2,o+.077],[0,o],[s/2,o+.077],[s,o])}e.push([0,.231,.082]);break}return{lines:a,rings:e}}var We=Object.fromEntries(q.map(t=>[t,le(t)]));var Ce="rgba16float",Ue="depth32float",Be={arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32x2"}]},Qe={arrayStride:64,stepMode:"instance",attributes:Array.from({length:4},(t,e)=>({shaderLocation:3+e,format:"float32x4",offset:16*e}))},De={arrayStride:4,attributes:[{shaderLocation:0,format:"uint32",offset:0}]},Ve={arrayStride:4,stepMode:"instance",attributes:[{shaderLocation:0,offset:0,format:"uint32"}]};var et="./assets/field-WZEQD745.bin";var R=t=>new Map(Object.entries(t).flatMap(([e,{passes:a}])=>Object.entries(a).map(([l,o])=>[`${e} ${l}`,o])));function tt(t,e){let a=t.get(e);if(a===void 0)throw new Error(`Unknown part pass "${e}"`);return a}var at=t=>({arrayStride:16*t,stepMode:"instance",attributes:Array.from({length:t},(e,a)=>({shaderLocation:a,format:"float32x4",offset:16*a}))});var O=`struct XmasBarkOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) @interpolate(flat) id:u32,@location(4) uv:vec3f,
}

fn xmasTrunkPoint(index:u32,id:u32)->array<vec3f,2>{
let tree=xmas.trees[id];
let h=f32(index/13u)/16.;
let a=6.28318*f32(index%13u)/12.;
let out=vec3f(cos(a),0.,sin(a));
let up=pow(h,1.3);
let r=tree.form.y*(1.-.96*pow(up,.9))+.0015;
return array<vec3f,2>(out*r+vec3f(0.,up*tree.place.w,0.),out);
}


@vertex fn xmasTrunkVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->XmasBarkOut{
let id=u32(what.x);
let q=xmasTrunkPoint(index,id);
let p=xmasPlace(q[0],id);
let h=q[0].y/xmas.trees[id].place.w;
return XmasBarkOut(clip(p),p,q[0],q[1],id,vec3f(f32(index%13u)/12.,h,select(mix(what.z,what.w,2.*h-1.),mix(what.y,what.z,2.*h),h<.5),),);
}

@vertex fn xmasTrunkSun(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->@builtin(position) vec4f{return xmasSunPlace(xmasTrunkPoint(index,u32(what.x))[0],u32(what.x));}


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
var paint=mix(xmasOwn(XMAS_FIR,5u).rgb*.4,mix(vec3f(.23,.21,.185),xmasOwn(XMAS_FIR,5u).rgb,.3),mix(.6,high,fine),);

paint=mix(paint,vec3f(.4,.3,.19)*(.8+.3*noise(at*vec2f(600.,60.))),1.-smoothstep(.012,.016,at.y+.012*high),);
var m=xmasPlain(paint,n);
m.rough=.85;
m.coat=.12;
m.open=v.uv.z*(.6+.4*high);
return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasLimbIn{
@location(0) root:vec4f,@location(1) form:vec4f,@location(2) more:vec4f,@builtin(vertex_index) index:u32,
}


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
var m=xmasPlain(mix(vec3f(.115,.095,.078),xmasOwn(XMAS_FIR,5u).rgb*.8,v.uv.z)*(.55+.8*grain),normalize(v.n),);
m.open=mix(.15,.8,v.uv.z*v.uv.z);
return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasForkIn{
@location(0) root:vec4f,@location(1) along:vec4f,@location(2) light:vec4f,@location(3) more:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasForkOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) side:vec3f,@location(4) paint:vec4f,@location(5) uv:vec3f,@location(6) @interpolate(flat) id:u32,
}


struct XmasShoot{
root:vec3f,across:vec3f,along:vec3f,up:vec3f,long:f32,
}


fn xmasSides(v:XmasForkIn)->vec2f{
let pairs=1.+min(2.,floor(v.root.w/.19));
return vec2f(pairs,(v.light.w%4.)*(1.2-.2*pairs));
}


fn xmasRise(v:XmasForkIn,t:f32)->vec3f{return vec3f(0.,.14*step(4.,v.light.w)*step(v.light.w,8.)*t*t,0.);}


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
return XmasShoot(v.root.xyz+v.root.w*(along*at+xmasRise(v,at)),cross(way,top),way,top,v.root.w*sides.y*(.75+.5*fract(31.*own)),);
}


fn xmasSpine(v:XmasForkIn,shoot:XmasShoot,t:f32)->vec3f{return shoot.root+shoot.long*(shoot.along*t+xmasRise(v,t));}

struct XmasNeedle{
p:vec3f,n:vec3f,side:vec3f,uv:vec3f,open:f32,young:f32,snow:f32,there:bool,
}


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

let bunch=1.+2.*sides.x*sides.y;
let place=fract(k*.8191725+v.light.x)*bunch;
let beside=max(0.,place-1.)/max(sides.y,.001);
let hand=select(select(-1.,1.,fract(.5*beside)>=.5),0.,place<1.);
let t=select(fract(beside),place,place<1.);
let shoot=xmasShoot(v,hand,floor(.5*beside));
let along=shoot.along;
let up=shoot.up;
let around=2.*fract(k*.6710436+v.light.x*7.31)-1.;
let low=abs(around);
let r=fract(k*.5497005+v.light.x*3.7);
let r2=fract(r*57.31);
let flat=own.w*step(v.light.w,8.);
let last=select(step(4.,v.light.w),1.,hand!=0.);
let tilt=mix(3.1416*low,.28+1.36*pow(low,.7),flat);
let out=up*cos(tilt)+shoot.across*sign(around)*sin(tilt);

let ahead=bend.x*mix(1.,.55+.45*low,flat)*(1.-.62*t*t*t*last)+.22*(r-.5);
let way=along*cos(ahead)+out*sin(ahead);
let long=own.x*(.74+.4*r2)*mix(1.,.72+.28*low,flat)*(1.-.3*pow(abs(2.*t-1.),5.));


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

let blur=smoothstep(.0012,.008,pixel);
let far=smoothstep(.004,.02,pixel);
o.n=normalize(mix(select(-face,face,above>0.)+.4*out,up+.35*(1.-far)*out+.5*view,blur*(.7+.25*far),),);
o.side=across*(1.-blur);
o.uv=vec3f(side,end,select(1.,0.,above>0.));
o.open=mix(v.light.y,v.light.z,t)*mix(mix(.45,1.,end)*(1.-.45*low),.58,.8*far);
o.young=last*smoothstep(.2,1.,t)*(.35+.65*end)*(.6+.4*r);

if(v.more.y>0.){
let q=xmasSpine(v,shoot,t);
let gap=.5+.3*sin(43.*q.x+13.*q.y)*sin(39.*q.z-11.*q.y+3.*q.x)+.25*sin(97.*q.x-31.*q.z+60.*v.light.x);
let each=(1.-smoothstep(.2,.45+.5*v.more.y,low))*mix(1.,.2+.6*v.more.y,end)*(.75+.25*r2);

o.snow=smoothstep(0.,.4,v.more.y+.12*t-.55*gap)*mix(each,(.38+.35*v.more.y)*select(.3,1.,above>0.),mix(.85*blur,1.,far),);
o.n=normalize(mix(o.n,up+vec3f(0.,.6,0.),.6*o.snow));
}
return o;
}

@vertex fn xmasForkVS(v:XmasForkIn)->XmasForkOut{
let id=u32(v.along.w);
let world=xmas.trees[id].place.xyz+v.root.xyz;
let q=xmasNeedle(v,xmasView(world),xmasPixelSize(world));
var o:XmasForkOut;
if(!q.there){
o.pos=vec4f(2.,2.,2.,1.);
return o;
}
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

let x=abs(v.uv.x);
let stripes=smoothstep(.1,.3,x)*(1.-smoothstep(.55,.75,x));
m.paint*=1.+select(1.-smoothstep(.2,.7,line),0.,wood)*select(.5*smoothstep(0.,.4,x)-.4,1.1*stripes-.5,v.uv.z==1.,);
m.open=v.paint.a;
m.thin=select(look.w,0.,wood);
m.rough=select(mix(.65,.4,length(v.side)),.8,wood);
m.coat=select(look.z*(.4+.6*length(v.side)),.1,wood);


let ahead=sat(dot(-xmasView(v.p),g.sun.xyz));
let sky=skyTint()*(.3+.7*g.ambient.x)*m.open*(.6+.42*n.y);
let sun=lightColor()*shadow(v.p+g.sun.xyz*.16)*m.thin*(.07+.5*ahead*ahead*ahead);
m.glow=gradeTarget(m.paint*(sky+vec3f(1.3,1.1,.45)*sun),g.plantGrade);
return xmasPixel(m,v.p,v.local,v.id,34.,v.pos);
}

struct XmasPadIn{
@location(0) start:vec4f,@location(1) middle:vec4f,@location(2) end:vec4f,@location(3) form:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasPadOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) @interpolate(flat) id:u32,@location(4) at:vec4f,@location(5) @interpolate(flat) high:f32,
}


fn xmasPadAt(v:XmasPadIn)->vec2f{
let columns=u32(v.end.w);
return vec2f(f32(v.index/(columns+1u))/(1.5*v.end.w),3.5*f32(v.index%(columns+1u))/v.end.w-.18,);
}

fn xmasPadPoint(v:XmasPadIn,at:vec2f,pixel:f32)->vec3f{
let s=at.x;
let bend=2.*v.middle.xyz-.5*(v.start.xyz+v.end.xyz);
let line=mix(mix(v.start.xyz,bend,s),mix(bend,v.end.xyz,s),s);
let way=normalize(v.end.xyz-v.start.xyz+vec3f(1e-5,0.,0.));
let across=normalize(vec3f(-way.z,0.,way.x)+vec3f(0.,0.,1e-5));
let own=40.*v.middle.w;
let c=cos(at.y);


let round=select(pow(s/.7,.7),sqrt(max(0.,1.-pow((s-.7)/.3,2.))),s>.7);
let wide=max(v.form.x,.8*pixel)*round*(1.+.26*sin(7.*s+own+1.4*c)+.17*sin(16.*s+2.7*own-2.*c));
let high=max(v.form.y,.5*pixel)*round*(1.+.24*sin(9.*s+1.7*own)+.13*sin(21.*s+.7*own+3.*c));

return line+across*wide*c+vec3f(0.,high*(sin(at.y)-.25)-.3*wide*c*c+.4*xmasOwn(XMAS_FIR,0u).x*round,0.);
}

@vertex fn xmasPadVS(v:XmasPadIn)->XmasPadOut{
let id=u32(v.start.w);
let pixel=xmasPixelSize(xmas.trees[id].place.xyz+v.end.xyz);
let at=xmasPadAt(v);
let q=xmasPadPoint(v,at,pixel);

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
o.at=vec4f(at,at.x*distance(v.start.xyz,v.end.xyz)+9.*v.middle.w,mix(v.form.z,v.form.w,at.x)*(.55+.45*sat(sin(at.y))),);
return o;
}

@vertex fn xmasPadSun(v:XmasPadIn)->@builtin(position) vec4f{return xmasSunPlace(xmasPadPoint(v,xmasPadAt(v),.012),u32(v.start.w));}

@fragment fn xmasPadFS(v:XmasPadOut)->ZonePixel{

let pixel=length(fwidth(v.local))*g.sampling.x;
let thin=1.-smoothstep(.006,.024,v.high);
let c=cos(v.at.y);
let edge=min(sat(sin(v.at.y)+.18),1.6*(1.-abs(2.*v.at.x-1.)));
let ragged=(.9+.7*thin)*(noise(vec2f(110.*v.at.z,3.*c))-.5)+.8*(noise(vec2f(260.*v.at.z,7.*c+40.))-.5)*smoothstep(.012,.003,pixel)+(.25+.25*thin)*sin(1900.*v.at.z+16.*abs(c))*smoothstep(.0016,.0006,pixel);
let depth=edge-.3-.25*thin-ragged;
if(xmasSunk(v.p)||depth<0.){discard;}
let view=xmasView(v.p);
let n=normalize(v.n);

let paint=mix(1.4*xmasOwn(XMAS_FIR,3u).rgb,.8*XMAS_SNOW,.25+.75*smoothstep(0.,.3+.2*thin,depth));
var m=xmasPlain(paint,n*select(-1.,1.,dot(n,view)>-.2));
m.open=v.at.w;
m.rough=.85;
m.thin=.4;
m.coat=.1;
return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}
`;var j=`
fn xmasLampShow(order:f32)->f32{
let own=xmasOwn(XMAS_LIGHTS,0u);
let beat=own.w;
if(own.z==1.){return 1.-.8*pow(.5+.5*sin(beat*round(700.+900.*hash(order+7.))/1000.+6.28*hash(order)),3.,);}
if(own.z==2.){return .74+.26*sin(.6*beat-2.2*order/xmasOwn(XMAS_LIGHTS,1u).w);}
if(own.z==3.){return .18+.82*pow(.5+.5*sin(.42*order-1.3*beat),2.);}
return 1.;
}

fn xmasLampColor(order:f32)->vec3f{
let which=u32(order)%u32(xmasOwn(XMAS_LIGHTS,7u).x);
return xmasOwn(XMAS_LIGHTS,2u+which).rgb*xmasLampShow(order)*xmasOwn(XMAS_LIGHTS,0u).x;
}


fn xmasLampPart()->f32{
let sun=solarColor();
let mean=xmasOwn(XMAS_LIGHTS,1u);
let evening=mix(.42,.75,smoothstep(.15,.45,mean.b/max(.001,mean.r)));
return mix(1.-.5*smoothstep(1.3,5.,sun.g*g.droplet.w),evening,smoothstep(2.,7.,sun.r/sun.b));
}


fn xmasLampCount(id:u32)->f32{return floor(xmasOwn(XMAS_LIGHTS,1u).w*min(1.,xmas.trees[id].place.w/3.)+.5);}

fn xmasLampScale(id:u32)->f32{return pow(min(1.,xmas.trees[id].place.w/3.),.8);}


fn xmasLampSpacing(id:u32)->f32{return xmasOwn(XMAS_LIGHTS,7u).w*xmas.trees[id].place.w*sqrt(xmasOwn(XMAS_LIGHTS,1u).w/max(1.,xmasLampCount(id)));}


fn xmasLampStray(order:f32)->vec2f{return vec2f(.44*pow(.5+.5*sin(.83*order+2.*sin(.19*order)),2.),.2*sin(.47*order+1.7*sin(.13*order)),);}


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

let size=xmasLampScale(id);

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

let under=smoothstep(low+.02,low-.03,h)*(.5+.5*n.y)*tree.form.x/(tree.form.x+3.*max(0.,r-.8*tree.form.x));
let warm=(.16+.6*inside)*smoothstep(1.02,.9,h)*(.4+.6*m.open)+.55*under;

let behind=sat(.35-.8*dot(reflect(-view,n),out))*(1.-m.rough)*smoothstep(1.05,.95,h);
return xmasLampPart()*(sum*(.5+.5*m.open)+(dull*warm+tint*behind*.32)*mean.rgb*glow*sqrt(mean.w/380.));
}

struct XmasWireOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) @interpolate(flat) id:u32,
}

struct XmasWireIn{
@location(0) a:vec4f,@location(1) b:vec4f,@location(2) c:vec4f,@location(3) d:vec4f,@location(4) e:vec4f,@location(5) f:vec4f,@builtin(vertex_index) index:u32,
}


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
let way=normalize(6.*s*t*(b-a)+s*(1.-3.*t)*leave+t*(3.*t-2.)*arrive+vec3f(0.,.0001,0.),);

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


fn xmasLampFat()->f32{return smoothstep(1.15,2.2,xmasOwn(XMAS_LIGHTS,0u).y);}

fn xmasLampSize(id:u32)->f32{return .0062*xmasOwn(XMAS_LIGHTS,0u).y*xmasLampScale(id);}


fn xmasLampForm(t:f32,fat:f32)->vec2f{
if(t<0.){
let rim=smoothstep(-.22,-.12,t);
return vec2f(mix(2.6,2.,fat)*(1.+t),mix(.78+.22*rim,.7+.16*rim,fat)*smoothstep(-1.02,-.9,t),);
}
let mini=.8*sqrt(max(0.,1.-t*t*t));
let old=pow(max(0.,1.-t),.62)*(.6+1.3*sqrt(t));
return vec2f(mix(2.6+3.3*t,2.+4.1*t,fat),mix(mini,old,fat));
}

struct XmasBulbOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) @interpolate(flat) id:u32,@location(4) t:f32,@location(5) @interpolate(flat) light:vec3f,@location(6) @interpolate(flat) along:vec3f,
}

@vertex fn xmasBulbVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) what:vec4f,)->XmasBulbOut{
let id=u32(at.w);
let fat=xmasLampFat();
let row=f32(index/13u);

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

struct XmasHaloOut{
@builtin(position) pos:vec4f,@location(0) uv:vec2f,@location(1) @interpolate(flat) light:vec3f,@location(2) @interpolate(flat) heart:vec3f,
}

struct XmasHaloIn{
@location(0) a:vec4f,@location(1) alongA:vec4f,@location(2) b:vec4f,@location(3) alongB:vec4f,@location(4) c:vec4f,@location(5) alongC:vec4f,@location(6) d:vec4f,@location(7) alongD:vec4f,@builtin(vertex_index) index:u32,
}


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

let heart=max(1.5*size,.95*pixel);
let wide=max(.045*xmasLampScale(id)+4.*size,5.5*pixel);
let small=smoothstep(1.6,.8,size/pixel);
let shown=pow(min(1.,size/(.5*pixel)),1.4);
let p=q+view*(2.*size+.01)+(side*c.x+cross(side,view)*c.y)*wide;

let clear=max(vec3f(0.),atmospheric(q,vec3f(1.))-atmospheric(q,vec3f(0.)));
let light=xmasLampColor(what.w)*clear*shown;

let room=.5*xmasLampSpacing(id)/wide;
let part=xmasLampPart();
let soft=mix(.3,.17,fat)*min(1.,room*room)*part;
return XmasHaloOut(select(clip(p),vec4f(0.),xmasSunk(q)),c,light,vec3f(wide/heart,mix(mix(.8,.12,fat),5.5,small)*sqrt(part),soft),);
}

@fragment fn xmasHaloFS(v:XmasHaloOut)->ZonePixel{
let r=length(v.uv);
let soft=pow(sat(1.-r),2.6)*v.heart.z;
let core=exp(-pow(r*v.heart.x,2.))*sat(4.-4.*r);
let power=max(v.light.r,max(v.light.g,v.light.b));
return zonePixel(vec4f(v.light*(soft+core*v.heart.y)+power*vec3f(1.,.86,.66)*core*core*core*.3*v.heart.y,0.,),Z_PROPS,);
}
`;var F=`
struct XmasHung{
@location(0) at:vec4f,@location(1) paint:vec4f,@location(2) accent:vec4f,@location(3) more:vec4f,@location(4) form:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasHungOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) q:vec3f,@location(4) uv:vec2f,@location(5) @interpolate(flat) paint:vec4f,@location(6) @interpolate(flat) accent:vec4f,@location(7) @interpolate(flat) more:vec4f,@location(8) @interpolate(flat) form:vec4f,
}


fn xmasTurned(q:vec3f,v:XmasHung,live:f32)->vec3f{
let t=xmas.more.w;
let phase=6.283*v.more.y;
let wind=xmas.more.y*live;
let a=v.more.z+wind*.25*sin(.41*t+phase);
let d=vec3f(sin(a),0.,-cos(a))*q.x+vec3f(0.,q.y,0.)+vec3f(cos(a),0.,sin(a))*q.z;
let tilt=wind*.1*vec2f(sin(1.9*t+1.7*phase)+.4*sin(2.7*t+phase),sin(1.6*t+2.3*phase));
return d+vec3f(-tilt.x*d.y,tilt.x*d.x+tilt.y*d.z,-tilt.y*d.y);
}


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

let p=warp(xmasWorld(v.at.xyz,id)+d[0]);
return XmasHungOut(clip(p),p,v.at.xyz+d[0],d[1],q,uv,v.paint,v.accent,v.more,v.form);
}

fn xmasHungSun(v:XmasHung,q:vec3f,n:vec3f)->vec4f{return xmasSunPlace(v.at.xyz+xmasHungAt(v,q,n,0.)[0],u32(v.paint.w));}


fn xmasLampsMean()->vec3f{return xmasOwn(XMAS_LIGHTS,1u).rgb*xmasOwn(XMAS_LIGHTS,0u).x*xmasOwn(XMAS_BAUBLES,0u).y;}

fn xmasLampSeen(own:f32)->vec3f{return xmasOwn(XMAS_LIGHTS,2u+u32(4.99*fract(own*41.))).rgb*xmasLampShow(floor(own*900.))*xmasOwn(XMAS_LIGHTS,0u).x;}


fn xmasAround(dir:vec3f,local:vec3f,seed:f32,rough:f32,blur:f32,open:f32)->vec3f{
let wide=sqrt(blur*blur+rough*rough*.8);
let level=log2(max(1.,blur*f32(textureDimensions(radianceMap).y)/PI))/7.;

let sky=environment(dir,max(.46,max(1.8*rough,level)))*mix(1.6,.4,smoothstep(.1+wide,-.25-wide,dir.y),);
let out=normalize(vec3f(local.x,.3*length(local.xz)+.001,local.z));

let at=dir*9.+61.*seed;
let tips=.7*(noise(at.xy)+noise(at.zy)-1.);
let soft=1./(1.+170.*blur*blur+130.*pow(rough,3.));
let depth=dot(dir,out)-.7*(1.-open)+.6*tips*soft;
let boughs=max(smoothstep(.1+wide,-.1-wide,depth),.85*smoothstep(.6,.86,dir.y+.5*tips*soft));
let snow=xmas.more.x*mix(.4,smoothstep(.35,.7,noise(at.zx*1.3+at.y)),soft);
let relief=.35+3.2*(tips+.5)*(tips+.5)*soft+.8*(1.-soft);
let green=(mix(vec3f(.02,.07,.028),XMAS_SNOW*.45,snow)*skyTint()*.5*open+mix(vec3f(.17,.21,.09),XMAS_SNOW*.5,snow,)*xmasLampsMean())*relief;
var seen=mix(sky,green,boughs);


let turn=atan2(dir.z,dir.x)/6.28318+.5;
let rise=(asin(clamp(dir.y,-1.,1.))+.16*sin(12.5664*turn+6.*seed))/PI*8.+4.;
let row=floor(rise);
let ring=max(.25,cos((row-3.5)*PI/8.));
let many=ceil(14.*ring);
let along=turn*many;
let cell=floor(along);
let own=hash(cell+31.*row+97.*seed);
let off=(vec2f(along-cell,rise-row)-.5-.4*(vec2f(own,hash(own*713.+3.))-.5))*vec2f(6.28318*ring/many,PI/8.,);

let close=pow(fract(own*7.3),3.);
let small=.016+.03*close;
let spread=sqrt(small*small+wide*wide*.5);
let inside=smoothstep(.5,.3,max(abs(along-cell-.5),abs(rise-row-.5)));
let point=(.35+close)*exp(-dot(off,off)/(spread*spread))*small*small/(spread*spread)*inside;
let lit=step(fract(own*29.7),xmasOwn(XMAS_BAUBLES,0u).x);
seen+=xmasLampSeen(own)*lit*boughs*20.*mix(point,.004,smoothstep(.08,.22,spread));

let side=select(-1.,1.,fract(seed*17.)>.5);
let near=normalize(out*1.1+vec3f(-out.z,0.,out.x)*side*(.4+.4*fract(seed*5.))+vec3f(0.,.8,0.));
let gap=acos(clamp(dot(dir,near),-1.,1.));
let size=.0025+wide*wide*.5;
return seen+xmasLampSeen(seed)*xmasOwn(XMAS_BAUBLES,0u).y*(18.*pow(.0025/size,.55)*exp(-gap*gap/size)+.26*exp(-gap*gap*3.)+.03);
}


fn xmasBend(n:vec3f)->f32{return min(.7,max(length(dpdx(n)),length(dpdy(n)))*g.sampling.x);}


struct XmasGlaze{
paint:vec3f,n:vec3f,rough:f32,metal:f32,coat:f32,dull:f32,spark:f32,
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

let dull=min(1.,z.dull*(1.+.9*smoothstep(.07,.28,bend)));
var m=xmasPlain(mix(z.paint*dull,XMAS_SNOW,snow),normalize(mix(n,vec3f(0.,1.,0.),.35*snow)));
m.rough=mix(z.rough,1.,snow);
m.coat=0.;

m.open=open*mix(.25,1.,smoothstep(-.7,.8,dot(n,normalize(vec3f(v.local.x,.7*length(v.local.xz)+.001,v.local.z)))),);
m.glow=(shine+extra+z.paint*z.spark)*(1.-snow);
return xmasPixel(m,v.p,v.local,u32(v.paint.w),41.,v.pos);
}


fn xmasBand(d:f32,half:f32,pixel:f32)->f32{return sat((half-abs(d))/pixel+.5)*min(1.,2.*half/pixel);}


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
let n=normalize(cross(xmasGlassSkin(kind,a,c+.02)-xmasGlassSkin(kind,a,c-.02),xmasGlassSkin(kind,a+.02,c)-xmasGlassSkin(kind,a-.02,c),),);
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


@fragment fn xmasGlassFS(v:XmasHungOut)->ZonePixel{
if(xmasSunk(v.p)){discard;}
let q=v.q;
let pixel=max(1e-4,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x);
let bend=xmasBend(v.n);
let a=atan2(q.x,q.z);
let far=max(.12,length(q.xz));
let kind=u32(v.form.z);

var trim=0.;
if(kind==1u){trim=max(xmasBand(q.y,.2,pixel),xmasBand(abs(q.y)-.3,.022,pixel));}else if(kind==2u){trim=xmasBand(fract(a*.7958+q.y*.8+v.more.y)-.5,.23,pixel*(.8/far+.8));}else if(kind==3u){trim=sat((q.y-.42-.13*sin(7.*a+9.*v.more.y)-.07*sin(3.*a))/(pixel*1.6)+.5);}else if(kind==4u){trim=xmasBand((fract(q.y*4.5+.5)-.5)/4.5,.02,pixel)*smoothstep(.85,.75,abs(q.y));}else if(kind==5u){
let row=floor(q.y*3.6+.5);
let many=max(4.,round(11.*sqrt(max(0.,1.-row*row/12.96))));
let along=(fract(a/6.28318*many+.5*abs(row%2.))-.5)*6.28318*far/many;
trim=sat((.055-length(vec2f(along,q.y-row/3.6)))/pixel+.5);
}
let dented=u32(v.more.x)==3u;
if(dented){

let far=length(q.xy);
let point=abs(2.*fract(atan2(q.x,q.y)*1.27324+.5)-1.);
trim=max(sat((mix(.27,.6,point)-far)/(1.6*pixel)+.5),xmasBand(far-.68,.03,pixel))*step(0.,q.z,);
}
let satin=min(v.accent.w,1.);
let all=sat(v.accent.w-1.);
let paint=mix(v.paint.rgb,v.accent.rgb,trim);
let pressed=f32(dented)*trim;
let grain=max(all*(1.-trim),trim*(1.-pressed)*(1.-.8*all));
let n=normalize(v.n);
var z=XmasGlaze(paint,n,mix(mix(.03,.34,satin),.6,grain),mix(mix(.95,.62,satin),.3,grain),mix(mix(1.,.35,satin),.1,grain),mix(mix(.3,.5,satin),.7,grain),0.,);
if(grain>.01){
let flakes=xmasGlitter(q,n,xmasView(v.p),pixel,v.more.y);
let light=dot(skyTint()*.3+xmasLampsMean()*.8+lightColor()*.05,vec3f(.33));
z.dull*=mix(1.,.3+.7*min(flakes,1.6),grain);
z.spark=grain*max(0.,flakes-1.)*light*.8;
}
return xmasGlazed(z,v,bend,v.form.y,vec3f(0.));
}



const XMAS_CAP=array<vec4f,5>(vec4f(0.,.17,0.,1.),vec4f(.15,.17,.4,.9),vec4f(.18,.14,.9,.4),vec4f(.2,.005,1.,0.),vec4f(.15,-.05,.3,-1.),);

fn xmasHookPoint(v:XmasHung)->array<vec3f,2>{
let fine=u32(v.form.x);
let row=v.index/(fine+1u);
let a=6.28318*f32(v.index%(fine+1u))/v.form.x;
let size=v.at.w;
let neck=-v.more.w;
if(row<5u){
let s=XMAS_CAP[row]*vec4f(v.more.x,v.more.x,1.,1.);
let crimp=select(1.,1.+.05*cos(a*.5*v.form.x),row==3u);
return array<vec3f,2>(vec3f(sin(a)*s.x*crimp*size,s.y*size+neck,cos(a)*s.x*crimp*size),vec3f(sin(a)*s.z,s.w,cos(a)*s.z),);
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
return XmasHungOut(clip(p),p,v.at.xyz+d,xmasTurned(s[1],v,1.),s[0]/v.at.w,vec2f(0.),v.paint,v.accent,v.more,v.form,);
}

@vertex fn xmasHookSun(v:XmasHung)->@builtin(position) vec4f{return xmasSunPlace(v.at.xyz+xmasTurned(xmasHookPoint(v)[0],v,0.),u32(v.paint.w));}

@fragment fn xmasHookFS(v:XmasHungOut)->ZonePixel{
if(xmasSunk(v.p)){discard;}
return xmasGlazed(XmasGlaze(v.paint.rgb,normalize(v.n),.22,.85,.4,.25,0.),v,xmasBend(v.n),v.form.y,vec3f(0.),);
}


const XMAS_CANE=0u;
const XMAS_BELL=1u;
const XMAS_STAR=2u;
const XMAS_RODS=3u;
const XMAS_ICICLE=4u;
const XMAS_CONE=5u;
const XMAS_HEART=6u;
const XMAS_COOKIE=7u;
const XMAS_ACORN=8u;
const XMAS_MUSHROOM=9u;
const XMAS_SWEET=10u;





const XMAS_TURNED=array<vec2f,61>(vec2f(0.,0.),vec2f(.2,-.02),vec2f(.36,-.13),vec2f(.45,-.35),vec2f(.49,-.65),vec2f(.55,-.92),vec2f(.68,-1.15),vec2f(.86,-1.3),vec2f(.88,-1.36),vec2f(.8,-1.37),vec2f(.6,-1.15),vec2f(.48,-.9),vec2f(.4,-.4),vec2f(0.,-.2),vec2f(0.,-1.25),vec2f(.14,-1.29),vec2f(.2,-1.42),vec2f(.14,-1.55),vec2f(0.,-1.6),vec2f(0.,0.),vec2f(.07,0.),vec2f(.06,-.12),vec2f(.12,-.2),vec2f(.42,-.24),vec2f(.63,-.4),vec2f(.68,-.6),vec2f(.62,-.7),vec2f(.55,-.7),vec2f(.56,-.95),vec2f(.47,-1.25),vec2f(.28,-1.5),vec2f(.07,-1.6),vec2f(.03,-1.7),vec2f(0.,-1.72),vec2f(0.,0.),vec2f(.34,-.04),vec2f(.64,-.2),vec2f(.83,-.46),vec2f(.86,-.64),vec2f(.76,-.7),vec2f(.5,-.62),vec2f(.2,-.6),vec2f(.18,-.8),vec2f(.34,-.88),vec2f(.19,-.94),vec2f(.2,-1.25),vec2f(.28,-1.55),vec2f(.2,-1.7),vec2f(0.,-1.72),vec2f(0.,-.86),vec2f(.4,-1.08),vec2f(.3,-.86),vec2f(.1,-.6),vec2f(.34,-.48),vec2f(.47,-.26),vec2f(.5,0.),vec2f(.47,.26),vec2f(.34,.48),vec2f(.1,.6),vec2f(.3,.86),vec2f(0.,.86),);

fn xmasLathe(kind:u32)->vec2u{
if(kind==XMAS_BELL){return vec2u(0u,19u);}
if(kind==XMAS_ACORN){return vec2u(19u,15u);}
if(kind==XMAS_MUSHROOM){return vec2u(34u,15u);}
return vec2u(49u,12u);
}


fn xmasOutline(kind:u32,a:f32)->vec2f{
let d=vec2f(sin(a),cos(a));
if(kind==XMAS_HEART){return vec2f(16.*d.x*d.x*d.x,13.*d.y-5.*cos(2.*a)-2.*cos(3.*a)-cos(4.*a)+2.)*.06;}

let limbs=array<vec3f,5>(vec3f(0.,.62,.36),vec3f(.68,.2,.2),vec3f(-.68,.2,.2),vec3f(.36,-.76,.23),vec3f(-.36,-.76,.23),);
var far=.36;
for(var i=0u;i<5u;i++){
let limb=limbs[i].xy;
let long=length(limb);
let along=dot(d,limb)/long;
let edge=limbs[i].z/max(1e-3,abs(d.x*limb.y-d.y*limb.x)/long);
if(along>0.){far=max(far,select(edge,long*along+sqrt(max(0.,limbs[i].z*limbs[i].z-long*long*(1.-along*along))),edge*along> long,),);}
}
return d*far;
}


fn xmasCaneAt(row:f32)->f32{
let edge=min(row,26.-row);
let s=select(.1+(edge-3.)*.1375,.1*(1.-sqrt(max(0.,1.-edge*edge/9.))),edge<3.);
return select(s,2.95-s,row>13.);
}


fn xmasFigureSkin(kind:u32,c:f32,row:f32,seed:f32)->vec3f{
let a=6.28318*c;
if(kind==XMAS_CANE){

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


fn xmasRod(k:u32,flake:bool)->array<vec4f,2>{
if(!flake){
let a=PI*f32(k)/12.;
let d=vec2f(sin(a),cos(a))*select(1.,.8,k%2u==1u);
return array<vec4f,2>(vec4f(d,.045,.012*(f32(k%4u)-1.5)),vec4f(-d,.045,.012*(f32(k%4u)-1.5)),);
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
return array<vec4f,2>(vec4f(foot,.042,.0),vec4f(foot+vec2f(sin(b),cos(b))*(.3-.05*f32(level)),.042,0.),);
}

fn xmasFigurePoint(v:XmasHung)->array<vec3f,3>{
let kind=u32(v.more.x);
let seed=v.more.y;
let fine=u32(v.form.x);
if(kind==XMAS_CONE){

let k=f32(v.index/8u);
let t=(k+.5)/v.form.z;
let a=2.39996*k;
let out=vec3f(sin(a),0.,cos(a));
let side=vec3f(cos(a),0.,-sin(a));
let core=.5*pow(sin(PI*(.16+.8*t)),.8);
let long=(.2+.34*sin(PI*(.12+.78*t)))*sqrt(60./v.form.z);
let corner=array<vec3f,8>(vec3f(0.,0.,0.),vec3f(-.62,.62,0.),vec3f(0.,1.,.1),vec3f(0.,.55,.2),vec3f(0.,0.,0.),vec3f(0.,.55,.2),vec3f(0.,1.,.1),vec3f(.62,.62,0.),)[v.index%8u];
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
if(kind==XMAS_HEART||kind==XMAS_COOKIE){
n=-n;
if(row==0u||row==7u){n=vec3f(0.,0.,select(-1.,1.,row==0u));}
}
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

n=select(-facet,facet,dot(facet,view)>0.);
}
if(kind==XMAS_CANE){
let s=xmasCaneAt(uv.y);
let turn=fract(uv.x+s*1.9);

paint=mix(paint,v.accent.rgb,max(xmasBand(turn-.3,.21,pixel*2.),xmasBand(turn-.76,.045,pixel*2.)),);
}else if(kind==XMAS_BELL){
if(uv.y>9.3&&uv.y<14.){open*=.35;}
paint=mix(paint,v.accent.rgb,xmasBand(q.y+1.02,.035,pixel)+xmasBand(q.y+.42,.03,pixel));
}else if(kind==XMAS_STAR){

n=normalize(n+.3*(vec3f(noise(q.xy*7.),noise(q.yx*7.+17.),noise(q.xy*5.+51.))-.5));
}else if(kind==XMAS_RODS&&v.form.z==0.){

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
if(uv.y>4.5){paint=v.accent.rgb*select(1.,.6+.4*sat(cos(uv.x*188.)*.5+.5),uv.y<7.);}else{
let net=vec2f(uv.x*7.+.5*floor(uv.y*.9),uv.y*.9);
let spot=(fract(net)-.5)*vec2f(6.28318*max(.2,length(q.xz))/7.,.42);
paint=mix(paint,vec3f(.9,.86,.78),sat((.085-length(spot))/pixel+.5)*step(.35,uv.y));
}
}else if(kind==XMAS_SWEET){paint=mix(paint,v.accent.rgb,xmasBand(fract(uv.x*4.+q.x*.55)-.5,.22,pixel*1.6));}
let made=v.accent.w;
if(made>1.5){
var m=xmasPlain(paint,n);
m.rough=select(.62,.95,made>2.5);
m.coat=select(.3,.05,made>2.5);
m.open=open;

m.thin=select(0.,.7,kind==XMAS_RODS);
let snow=xmasCap(n.y);
m.paint=mix(m.paint,XMAS_SNOW,snow);
return xmasPixel(m,v.p,v.local,u32(v.paint.w),41.,v.pos);
}
return xmasGlazed(XmasGlaze(paint,n,select(.12,.16,made>.5),select(.92,0.,made>.5),1.,select(.1,.95,made>.5),0.,),v,bend,open,vec3f(0.),);
}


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

shine+=v.paint.rgb*xmasAround(normalize(-view-.8*n),v.local,seed,.05,3.*bend,v.form.y)*.8;
shine+=v.paint.rgb*(skyTint()*.2+xmasLampsMean()*.12)*(.2+rim)*v.form.y;
let snow=xmasCap(n.y);
let held=max(.34+.58*pow(1.-nv,1.3),snow);
let light=mix(shine,XMAS_SNOW*(skyTint()*.4+xmasLampsMean()*.3),snow);
return zonePixel(vec4f(atmospheric(v.p,light),held),Z_PROPS);
}
`;var I=`
struct XmasPiece{
@location(0) a:vec4f,@location(1) wayA:vec4f,@location(2) b:vec4f,@location(3) wayB:vec4f,@location(4) outA:vec4f,@location(5) outB:vec4f,@location(6) more:vec4f,@builtin(vertex_index) index:u32,
}


fn xmasAlong(v:XmasPiece,t:f32)->array<vec3f,2>{
let s=1.-t;
let p=v.a.xyz*(1.+2.*t)*s*s+v.wayA.xyz*t*s*s+v.b.xyz*t*t*(3.-2.*t)-v.wayB.xyz*t*t*s;
let d=(v.b.xyz-v.a.xyz)*6.*t*s+v.wayA.xyz*s*(1.-3.*t)+v.wayB.xyz*t*(3.*t-2.);
return array<vec3f,2>(p,normalize(d+vec3f(0.,1e-6,0.)));
}


fn xmasFree(n:vec3f,local:vec3f)->f32{return .3+.7*smoothstep(-.8,.5,dot(n,normalize(local*vec3f(1.,0.,1.)+vec3f(1e-4,0.,0.))));}


fn xmasFill(local:vec3f,id:u32)->vec3f{
let mean=xmasOwn(XMAS_LIGHTS,1u).rgb*xmasOwn(XMAS_LIGHTS,0u).x;
let h=local.y/xmas.trees[id].place.w;
return mix(mean,vec3f(dot(mean,vec3f(.2126,.7152,.0722))),.3)*smoothstep(1.25,.9,h)*smoothstep(-.05,.1,h);
}


fn xmasSpark(local:vec3f,n:vec3f,view:vec3f,seed:f32,tight:f32)->f32{
let out=normalize(local*vec3f(1.,0.,1.)+vec3f(1e-4,.2,0.));
let around=normalize(cross(out,vec3f(0.,1.,0.)));
let to=reflect(-view,n);
var sum=0.;
for(var i=0.;i<4.;i+=1.){
let a=6.283*hash(seed*91.+i*7.3)*.4+1.5708*i;
let lamp=normalize(out*(.25+.5*hash(seed*57.+i*3.1))+around*cos(a)+cross(around,out)*sin(a),);
sum+=pow(sat(dot(to,lamp)),tight);
}
return sum;
}


fn xmasRoom(to:vec3f)->f32{return .1+.5*smoothstep(.2,-.7,to.y)+1.1*pow(sat(dot(to,vec3f(.61,.4,.68))),5.)+.8*pow(sat(dot(to,vec3f(-.86,.2,.47))),7.)+.8*pow(sat(dot(to,vec3f(.12,.35,-.93))),5.);}


fn xmasSheen(n:vec3f,along:vec3f,view:vec3f)->f32{
var sum=0.;
for(var i=0.;i<3.;i+=1.){
let to=vec3f(.9*sin(.7+2.1*i),.44,.9*cos(.7+2.1*i));
let t=dot(along,normalize(to+view));
sum+=pow(max(0.,1.-t*t),22.)*sat(.15+dot(n,to));
}
return sum;
}

struct XmasTinselOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) around:vec3f,@location(4) up:f32,@location(5) @interpolate(flat) id:u32,@location(6) @interpolate(flat) seed:f32,
}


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

let local=line[0]+dir*long*up+side*half;
let p=xmasPlace(local,id);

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

let pixel=xmasPixelSize(v.p);
let far=smoothstep(.003,.014,pixel);
let fine=smoothstep(.001,.005,pixel);
let glint=xmasSpark(v.local,n,view,v.seed,mix(26.,6.,fine))*mix(1.,.36,fine);
m.glow=mix(string,vec3f(1.),.3*sat(glint))*xmasFill(v.local,v.id)*m.open*(mix(.06,.42,far)+.28*xmasRoom(reflect(-view,n))+3.4*glint);
return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasBeadOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) @interpolate(flat) id:u32,@location(4) @interpolate(flat) seed:f32,
}


@vertex fn xmasBeadVS(v:XmasPiece)->XmasBeadOut{
let id=u32(v.a.w);
let columns=u32(v.more.x);
let rings=columns/2u+1u;
let row=v.index/(columns+1u);
let bead=row/rings;
let large=v.b.w;

let middle=array<f32,4>(1.02,2.68,3.88,5.08)[bead];
let line=xmasAlong(v,middle/6.1);
let frame=xmasFrame(line[1]);
let a=6.28318*f32(v.index%(columns+1u))/f32(columns);
let b=3.14159*f32(row%rings)/f32(rings-1u);
let n=frame*vec3f(cos(a)*sin(b),-cos(b),sin(a)*sin(b));

let size=max(select(.57,1.,bead==0u)*large,1.05*xmasPixelSize(xmas.trees[id].place.xyz+line[0]));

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


let nv=sat(dot(n,view));
let fill=xmasFill(v.local,v.id)*m.open;
let matte=max(smoothstep(.002,.009,xmasPixelSize(v.p)),smoothstep(.1,.4,own.w));
let room=xmasRoom(reflect(-view,n));
let body=mix(.05+.75*room*room+.5*pow(1.-nv,3.),.2+.35*room+.4*(1.-nv)*(1.-nv),matte,)+.4*xmasSpark(v.local,n,view,v.seed,6.);
m.glow=fill*(own.rgb*body+mix(vec3f(1.),own.rgb,.35)*4.*xmasSpark(v.local,n,view,v.seed,mix(130.,24.,matte)));
return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasRibbonOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) along:vec3f,@location(4) uv:vec4f,@location(5) @interpolate(flat) id:u32,@location(6) @interpolate(flat) what:vec2f,
}

struct XmasRibbonPoint{
local:vec3f,n:vec3f,along:vec3f,uv:vec4f,
}


fn xmasRibbonAt(v:XmasPiece,u:f32,t:f32)->vec3f{
let line=xmasAlong(v,t);
let wide=mix(v.outA.w,v.outB.w,t);
let full=v.b.w;
let far=mix(v.wayA.w,v.wayB.w,t)/full;
let out=mix(v.outA.xyz,v.outB.xyz,t);
let across=normalize(cross(line[1],out));
let face=cross(across,line[1]);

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
return XmasRibbonPoint(local,normalize(cross(du,dt)),normalize(dt),vec4f(u,mix(v.wayA.w,v.wayB.w,t),1.-mix(v.outA.w,v.outB.w,t)/v.b.w,v.b.w),);
}

@vertex fn xmasRibbonVS(v:XmasPiece)->XmasRibbonOut{
let id=u32(v.a.w);
let q=xmasRibbonPoint(v);
let p=xmasPlace(q.local,id);
return XmasRibbonOut(clip(p),p,q.local,q.n,q.along,q.uv,id,v.more.yw);
}

@vertex fn xmasRibbonSun(v:XmasPiece)->@builtin(position) vec4f{return xmasSunPlace(xmasRibbonPoint(v).local,u32(v.a.w));}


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

let nap=noise(vec2f(v.uv.x*full*170.,v.uv.y*130.))-.5;
let velvet=cloth.rgb*(.42+1.5*pow(1.-nv,1.7)+.3*nap*smoothstep(.004,.001,pixel));

let thread=(noise(vec2f(v.uv.x*full*2600.,v.uv.y*90.))-.5)*smoothstep(.0011,.0003,pixel);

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
`;var M=`
fn xmasTopLight()->vec3f{return xmasOwn(XMAS_TOPPER,1u).rgb*xmasOwn(XMAS_TOPPER,0u).x;}


fn xmasTopNight()->f32{return 1.-smoothstep(.9,4.4,dot(lightColor(),vec3f(.2126,.7152,.0722)));}


fn xmasTopFill(local:vec3f,id:u32)->vec3f{return 1.6*xmasFill(vec3f(local.x,.95*xmas.trees[id].place.w,local.z),id);}

fn xmasTopPlace(id:u32,q:vec3f)->vec3f{return q+vec3f(0.,xmas.trees[id].place.w,0.);}


fn xmasTopTurned(q:vec3f,id:u32)->vec3f{
let a=.3*(xmas.trees[id].form.z-.5);
return vec3f(q.x*cos(a)+q.z*sin(a),q.y,q.z*cos(a)-q.x*sin(a));
}




const XMAS_STAR_K=array<f32,7>(0.,.5,.525,.59,.615,.93,1.);
const XMAS_STAR_Z=array<f32,7>(.32,.12,.06,.06,.2,.06,.032);
const XMAS_STAR_LIFT=.52;
const XMAS_STAR_NOTCH=.42;

fn xmasStarHigh(k:f32)->f32{
var z=XMAS_STAR_Z[0];
for(var i=1u;i<7u;i++){z=mix(z,XMAS_STAR_Z[i],sat((k-XMAS_STAR_K[i-1u])/(XMAS_STAR_K[i]-XMAS_STAR_K[i-1u])));}
return z;
}

struct XmasStarOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) q:vec3f,@location(3) @interpolate(flat) what:vec4f,
}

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

@vertex fn xmasStarSun(@builtin(vertex_index) index:u32,@location(0) what:vec4f)->@builtin(position) vec4f{return xmasSunPlace(xmasStarLocal(xmasStarPoint(index),u32(what.x),what.y),u32(what.x));}

@fragment fn xmasStarFS(v:XmasStarOut)->ZonePixel{
if(xmasSunk(v.p)){discard;}
let id=u32(v.what.x);
let pixel=max(.004,.7*xmasPixelSize(v.p)/v.what.y);

let around=atan2(v.q.x,v.q.y);
let arm=round(around/1.256637)*1.256637;
let r=length(v.q.xy);
let f=vec2f(sin(around-arm),cos(around-arm))*r;
let e=normalize(vec2f(1.-XMAS_STAR_NOTCH*.809017,XMAS_STAR_NOTCH*.587785));
let k=(abs(f.x)*e.x+f.y*e.y)/e.y;

let w=pixel/e.y;
let slope=(xmasStarHigh(k+w)-xmasStarHigh(max(0.,k-w)))/(w+min(k,w))/e.y;
let half=clamp(f.x/pixel,-1.,1.);
let away=vec2f(cos(arm),-sin(arm))*e.x*half+vec2f(sin(arm),cos(arm))*e.y;
let side=select(-1.,1.,v.q.z>0.);
let rim=smoothstep(.985,.999,k)*smoothstep(.034,.03,abs(v.q.z));
let n=normalize(mix(vec3f(-slope*away,side),vec3f(away,0.),rim));
let cut=sat((k-.518)/w+.5)*sat((.597-k)/w+.5);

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

let spill=.2*exp(-abs(k-.557)*13.)+.1*exp(-abs(f.x)*26.)*smoothstep(.62,.2,k)+.012;
m.glow=light*(open*mix(vec3f(2.6),vec3f(4.6,3.9,3.1),cut)+spill*gold*2.2)+gold*(xmasTopFill(v.local,id)+light*.45)*pow(xmasRoom(reflect(-xmasView(v.p),m.n)),1.5)*(1.-open);
return xmasPixel(m,v.p,v.local,id,41.,v.pos);
}




const XMAS_COIL=0;
const XMAS_SPIRE=1;
const XMAS_GOWN=2;
const XMAS_SLEEVE=3;
const XMAS_BALL=4;
const XMAS_HAIR=5;
const XMAS_FEATHER=6;
const XMAS_RING=7;

struct XmasForm{
@location(0) what:vec4f,@location(1) at:vec4f,@location(2) a:vec4f,@location(3) b:vec4f,@builtin(vertex_index) index:u32,
}


fn xmasGown(y:f32)->f32{
let skirt=.062+.215*pow(sat(1.-y/.46),1.3)+.012*sat(1.-y/.05);
let chest=.062+.026*smoothstep(.46,.7,y);
let neck=mix(.088,.018,smoothstep(.7,.8,y));
return select(select(neck,chest,y<.7),skirt,y<.46);
}


fn xmasSpireBulb(y:f32,middle:f32,high:f32,wide:f32)->f32{
let q=(y-middle)/high;
return wide*sqrt(max(0.,1.-q*q));
}

fn xmasSpireWide(y:f32)->f32{
let neck=select(.034,0.,y>.08);
let point=.03*pow(sat((1.-y)/.52),.8)*step(.46,y)+.0012;
let bulbs=max(max(xmasSpireBulb(y,.175,.115,.128),xmasSpireBulb(y,.375,.082,.083)),xmasSpireBulb(y,.487,.03,.04),);
let rings=max(xmasSpireBulb(y,.288,.012,.045),max(xmasSpireBulb(y,.452,.009,.034),xmasSpireBulb(y,.062,.012,.046)),);
return max(max(neck,point),max(bulbs,rings));
}

fn xmasFormAt(v:XmasForm,u:f32,t:f32)->vec3f{
let a=6.283185*u;
let round=vec3f(sin(a),0.,cos(a));
switch(i32(v.what.x)){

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

let fold=2.*pow(abs(cos(9.*a)),.8)-1.;
let r=xmasGown(y)*(1.+fold*(.012+.1*pow(fall,.7)));
let flat=mix(.86,.66,smoothstep(.4,.7,y))+.34*smoothstep(.74,.8,y);
return vec3f(sin(a)*r,y-.035-.01*fold*smoothstep(.12,0.,y),cos(a)*r*flat-.02*fall);
}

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

case XMAS_HAIR:{
let b=3.14159*t;
let d=vec3f(round.x*sin(b),cos(b),round.z*sin(b));
let face=smoothstep(.5,.72,d.z)*smoothstep(.74,.56,d.y);
let low=sat(-d.y);
let wave=1.+.035*sin(11.*a)*sin(b);
return v.at.xyz+vec3f(d.x*.055*(1.-.12*low),d.y*.06*(1.+1.9*low),d.z*.056*(1.-.35*low)-.012-.012*low,)*wave*(1.-.42*face);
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


fn xmasFace(d:vec2f)->f32{
let x=abs(d.x);
let nose=.0075*exp(-pow(d.x/.0052,2.))*smoothstep(-.013,-.008,d.y)*smoothstep(.02,.0,d.y);
let eye=vec2f((x-.0155)/.0095,(d.y-.006)/.0062);
let lid=vec2f((x-.0155)/.0065,(d.y-.0045)/.0034);
let lips=vec2f(d.x/.0085,(d.y+.0225)/.0032);
return nose-.0055*exp(-dot(eye,eye))+.003*exp(-dot(lid,lid))+.0022*exp(-dot(lips,lips))*(1.-.7*exp(-pow((d.y+.0225)/.0008,2.)));
}


fn xmasFormLocal(q:vec3f,length:f32,id:u32)->vec3f{return xmasTopPlace(id,xmasTopTurned(q-vec3f(0.,xmasOwn(XMAS_TOPPER,0u).y,0.),id)*length);}

struct XmasFormOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) along:vec3f,@location(4) q:vec3f,@location(5) uv:vec2f,@location(6) @interpolate(flat) what:vec4f,@location(7) @interpolate(flat) size:vec2f,
}

fn xmasFormUv(v:XmasForm)->vec2f{
let columns=u32(v.what.w)+1u;
return vec2f(f32(v.index%columns)/v.what.w,f32(v.index/columns)/v.at.w);
}

@vertex fn xmasFormVS(v:XmasForm)->XmasFormOut{
let id=u32(v.what.y);
let uv=xmasFormUv(v);
let q=xmasFormAt(v,uv.x,uv.y);

let e=.004;
let t=clamp(uv.y,.006,.994);
let u=select(uv.x,clamp(uv.x,.01,.99),i32(v.what.x)==XMAS_FEATHER);
let du=xmasFormAt(v,u+e,t)-xmasFormAt(v,u-e,t);
let dt=xmasFormAt(v,u,t+e)-xmasFormAt(v,u,t-e);
let local=xmasFormLocal(q,v.what.z,id);
let p=xmasPlace(local,id);
return XmasFormOut(clip(p),p,local,xmasTopTurned(normalize(cross(du,dt)),id),xmasTopTurned(normalize(dt),id),q,uv,v.what,vec2f(v.a.w,v.b.w),);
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

m.n=normalize(m.n+level*.5*point*sin(6.*a+70.*y)*smoothstep(.22,.08,pixel/xmasSpireWide(y)),);

let frost=smoothstep(.004,.001,abs(abs(y-.375)-.034)-.003)+smoothstep(.004,.001,abs(abs(y-.175)-.078)-.004,);
m.metal=mix(.94,.1,sat(frost));
m.paint=mix(m.paint,vec3f(.9,.88,.84),sat(frost)*.85);
m.rough=mix(.05,.7,sat(frost));

let clear=1.-sat(frost);
let to=reflect(-view,m.n);
let below=xmasTopFill(v.local,id)*smoothstep(.15,-.7,to.y)*1.4;
m.glow=m.paint*((below*.8+(xmasTopFill(v.local,id)*.6+light*.4)*.45*pow(xmasRoom(to),2.))*clear+light*(.03+.7*pow(1.-nv,3.)+.35*point*smoothstep(1.05,.5,y)))+mix(vec3f(1.),m.paint,.4)*(light*.7+below)*2.4*xmasSpark(v.local,m.n,view,.61,90.)*clear;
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

let skirt=smoothstep(0.,.5,fall);

let under=1.-.6*smoothstep(.5,.6,y)*smoothstep(.76,.7,y)*smoothstep(-.02,.05,v.q.z);
m.open*=under;
m.glow=light*(1.-trim)*vec3f(1.,.8,.55)*(.95*fold*fold*skirt*(1.-.45*fall)+(.12+.2*xmasRoom(reflect(-view,n),))*under)+light*metal*trim*.45*xmasRoom(reflect(-view,n));
}
case XMAS_SLEEVE:{
m.paint=mix(ivory,metal,smoothstep(.93,.95,v.uv.y));
m.metal=mix(.12,.95,smoothstep(.93,.95,v.uv.y));
m.rough=.42;
m.coat=.8;
m.glow=light*mix(vec3f(1.,.8,.55)*(.08+.2*xmasRoom(reflect(-view,n))),metal*.4,smoothstep(.93,.95,v.uv.y),);
}
case XMAS_BALL:{
m.paint=vec3f(.86,.66,.5);
m.metal=0.;
m.rough=.45;
m.coat=.7;

if(v.size.x>.1&&v.size.x<.2){
let d=v.q-vec3f(0.,.866,.016);
let w=max(.0012,pixel);
let bend=vec2f(xmasFace(d.xy+vec2f(w,0.))-xmasFace(d.xy-vec2f(w,0.)),xmasFace(d.xy+vec2f(0.,w))-xmasFace(d.xy-vec2f(0.,w)),)/(2.*w);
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

let barb=sin(t*v.size.x*520.-abs(x)*v.size.y*380.)*smoothstep(.006,.002,pixel);
let shaft=smoothstep(1.4*pixel/v.size.y+.05,.02,abs(x))*(1.-t);
let tip=smoothstep(.5,1.,t);
m.paint=mix(ivory*(1.+.12*barb),metal,.75*shaft+.55*tip*tip);
m.metal=.8*shaft+.5*tip*tip;
m.rough=.45;
m.coat=.8;
m.thin=.5;
m.n=normalize(n+along*.16*barb+across*.35*x);

m.open=mix(.35,1.,smoothstep(.05,.6,t))*(1.-.2*abs(x));
m.glow=light*mix(ivory,metal,.4)*(.05+.2*t*t+.14*xmasRoom(reflect(-view,m.n)))*m.open;
}
case XMAS_RING:{m.glow=light*vec3f(3.4,3.,2.4)*(.4+.6*nv);}
default:{m.glow=light*metal*.12*smoothstep(-.3,.1,v.q.y);}
}
if(kind!=XMAS_SPIRE){m.glow+=xmasTopFill(v.local,id)*m.paint*m.open*(.08+mix(.16,.7,m.metal)*xmasRoom(reflect(-view,m.n)));}
return xmasPixel(m,v.p,v.local,id,41.,v.pos);
}

struct XmasGloryOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) uv:vec2f,@location(2) @interpolate(flat) what:vec4f,
}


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

let a=atan2(v.uv.x,v.uv.y);
let ray=pow(.5+.5*cos(5.*a),14.)*v.what.w;
let soft=.24*exp(-r*r*.9)+.1/(1.+r*r*1.7)+.05*ray*exp(-r*.95);
return zonePixel(vec4f(mix(xmasTopLight(),vec3f(.8*xmasOwn(XMAS_TOPPER,0u).x),.35)*soft*edge*edge*(.35+.65*v.what.w)*mix(.1,1.,xmasTopNight())*.85,0.,),Z_PROPS,);
}
`;var L=`
fn xmasLie(p:vec3f,id:u32)->vec3f{return warp(xmas.trees[id].place.xyz+p);}


fn xmasNudge(p:vec3f,most:f32)->vec3f{
let toEye=scenePoint(g.eye.xyz)-p;
let away=length(toEye);
return p+toEye/away*min(most,.1*away);
}


fn xmasLain(p:vec3f)->vec4f{
let q=clip(p);
let near=clip(xmasNudge(p,.045));
return vec4f(q.xy,near.z/near.w*q.w,q.w);
}

fn xmasStill(p:vec3f,id:u32)->f32{return xmasPixelSize(xmas.trees[id].place.xyz+p);}


fn xmasGiftPaint(which:f32)->vec3f{
if(which>4.5){return vec3f(.86,.83,.77);}
if(which>3.5){return vec3f(.42,.27,.145);}
return xmasOwn(XMAS_GIFTS,1u+u32(which)).rgb;
}


fn xmasGiftInk(d:f32,px:f32)->f32{return sat(.5-d/px);}

fn xmasGiftFar(px:f32,size:f32)->f32{return smoothstep(.45,1.1,px/size);}

struct XmasGiftIn{
@location(0) at:vec4f,@location(1) up:vec4f,@location(2) side:vec4f,@location(3) size:vec4f,@location(4) paint:vec4f,@location(5) more:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasGiftOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) q:vec3f,@location(3) n:vec3f,@location(4) @interpolate(flat) up:vec4f,@location(5) @interpolate(flat) side:vec4f,@location(6) @interpolate(flat) size:vec4f,@location(7) @interpolate(flat) paint:vec4f,@location(8) @interpolate(flat) more:vec4f,
}

fn xmasGiftPower(x:f32,e:f32)->f32{return sign(x)*pow(abs(x)+1e-6,e);}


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

let c=6.283185*f32(i)/f32(columns);
let t=(f32(j)/f32(2u*arc+1u)-.5)*3.14159;
let flat=vec2f(xmasGiftPower(cos(c),.42),xmasGiftPower(sin(c),.42))*pow(max(cos(t),0.),.5);
let tie=exp(-pow(flat.x*4.5,2.))+exp(-pow(flat.y*4.5,2.));
let y=.5+.5*xmasGiftPower(sin(t),.85)*(1.-.17*sat(tie));
let m=vec3f(xmasGiftPower(cos(c),1.4)*size.y/size.x*.5,1.3*xmasGiftPower(sin(t),1.15),xmasGiftPower(sin(c),1.4)*size.y/size.z*.5,);
return array<vec3f,2>(vec3f(flat.x*size.x,y*size.y,flat.y*size.z),normalize(m+vec3f(0.,1e-3,0.)),);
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

let tip=vec2f(r,0.);
let dent=.44*r*vec2f(.809,.588);
let way=normalize(dent-tip);
return dot(p-tip,vec2f(-way.y,way.x))*-1.;
}

fn xmasGiftTree(q:vec2f,r:f32)->f32{

let y=q.y/r;
let tier=clamp(floor((y+.75)/.55),0.,2.);
let top=-.75+.55*(tier+1.)+.24*(2.-tier)*.5;
let wide=(.72-.17*tier)*sat((top-y)/(.55+.12*(2.-tier)));
let body=max(abs(q.x)/r-wide,max(-.75-y,y-1.02))*.8;
return min(body,max(abs(q.x)/r-.11,abs(y+.85)-.13))*r;
}


fn xmasGiftPrint(uv:vec2f,kind:f32,px:f32,scale:f32)->vec2f{
if(kind<.5||kind>5.5){return vec2f(0.);}
if(kind<1.5){

let d=abs(fract(uv.x/(.052*scale))-.5)*.052*scale;
let broad=mix(xmasGiftInk(d-.0085*scale,px),.33,xmasGiftFar(px,.02*scale));
let fine=mix(xmasGiftInk(abs(d-.0145*scale)-.0014*scale,px),.11,xmasGiftFar(px,.006*scale));
return vec2f(broad,fine);
}
if(kind>4.5){

let cell=.075*scale;
let d=abs(fract(uv/cell)-.5)*cell;
let band=vec2f(xmasGiftInk(d.x-.013*scale,px),xmasGiftInk(d.y-.013*scale,px));
let thin=vec2f(xmasGiftInk(abs(d.x-.026*scale)-.0012*scale,px),xmasGiftInk(abs(d.y-.026*scale)-.0012*scale,px),);
return vec2f(mix((band.x+band.y)*.5,.35,xmasGiftFar(px,.03*scale)),mix(max(thin.x,thin.y),.1,xmasGiftFar(px,.005*scale)),);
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
let tree=mix(xmasGiftInk(xmasGiftTree(q-vec2f(0.,-.02*cell),.36*cell),px),.2,xmasGiftFar(px,.6*cell),);
return select(vec2f(tree,0.),vec2f(0.,mix(xmasGiftInk(xmasGiftStar(q,.3*cell),px),.15,xmasGiftFar(px,.6*cell))),other>.5,);
}


fn xmasGiftCrease(uv:vec2f)->vec2f{
let h=noise(uv);
return vec2f(noise(uv+vec2f(.4,0.))-h,noise(uv+vec2f(0.,.4))-h);
}


fn xmasGiftSnow(local:vec3f,up:f32,id:u32)->f32{
let snow=xmas.more.x;
if(snow<=0.){return 0.;}
let out=smoothstep(.35,1.05,length(local.xz)/xmas.trees[id].form.x);
let grain=.5*noise(local.xz*9.+7.)+.3*noise(local.xz*31.)+.2*noise(local.xz*90.);
return smoothstep(.0,.17,smoothstep(.45,.95,up)*snow*(.62+.5*out)+grain*.7-.76)*smoothstep(.3,.7,up,);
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
if(wall.x> max(wall.y,wall.z)){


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
}else if(wall.y> wall.z){uv=vec2f(q.x,size.y+size.z-q.z);}else{uv=vec2f(q.x,select(-q.y,q.y,n.z>0.));}
}else if(shape<1.5){
if(wall.y>.7){uv=q.xz;}else{uv=vec2f(atan2(q.z,q.x)*size.x,q.y);}

lid=step(size.y-max(.3*size.y,.02),q.y);
let rim=size.y-max(.3*size.y,.02)-q.y;
if(rim>0.&&wall.y<.7){dent=.6*exp(-rim/max(.005,px));}else if(wall.y<.7){n=normalize(n+vec3f(0.,-.35*exp(rim/max(.002,px)),0.));}
}else{uv=q.xz*1.1;}
let foil=v.paint.w;
let kraft=v.paint.x>3.5&&v.paint.x<4.5;
let printed=xmasGiftPrint(uv+v.size.w*.37,v.side.w,px,scale)*(1.-lid);
var paint=mix(mix(xmasGiftPaint(v.paint.x),xmasGiftPaint(v.paint.y),printed.x),xmasGiftPaint(v.paint.z),printed.y,);
if(lid>.5){paint=xmasGiftPaint(v.paint.y);}
let near=1.-smoothstep(.0015,.006,px);
if(kraft){paint*=.86+.28*mix(.5,noise(uv*vec2f(700.,160.)),near);}

let edge=min(min(size.x-abs(q.x),size.z-abs(q.z)),min(q.y,size.y-q.y));
let soft=step(1.5,shape);
let creases=xmasGiftCrease(uv*42.+31.*v.size.w)*(.32+.5*exp(-max(edge,0.)/.02)+2.4*soft)+xmasGiftCrease(uv*11.+13.*v.size.w)*(.5+1.6*soft);
let crumple=creases*mix(.55,1.05,foil)*mix(.45,1.,near)*(1.-lid);
n=normalize(n+lean*select(1.,.6,foil>.5)+vec3f(crumple.x,0.,crumple.y)*wall.y+vec3f(crumple.x,crumple.y,0.)*wall.z+vec3f(0.,crumple.y,crumple.x)*wall.x,);
var m=xmasPlain(paint,n);
m.rough=select(mix(.42,.2,foil),.86,kraft);
m.metal=.88*foil;
m.coat=select(mix(.55,1.,foil),.08,kraft);

let band=v.more.x;
if(band>.5){
let twine=band>3.5;
let half=select(clamp(.075*2.*min(size.x,size.z),.007,.02),.0022,twine);
let off=v.more.z;
var d=1.;
if(wall.x<.75){d=abs(q.x-off*size.x)-half;}
if(band<1.5||band>2.5){
if(wall.z<.75){d=min(d,abs(q.z-.6*off*size.z)-half);}
}
if(twine){d=min(d,min(select(1.,abs(q.x-off*size.x-.007)-half,wall.x<.75),select(1.,abs(q.z-.6*off*size.z-.007)-half,wall.z<.75),),);}
let on=xmasGiftInk(d,max(px,.0006))*select(1.,min(1.,half/px*1.6),twine);
dent=max(dent*(1.-on),.5*(1.-on)*exp(-max(d,0.)/max(.0035,.8*px))*min(1.,.006/px));
let rib=cos(d*2600.)*.1*(1.-smoothstep(.0003,.0009,px));
let color=select(xmasGiftPaint(v.paint.z),vec3f(.62,.46,.27),twine);
m.paint=mix(m.paint,color*(.9+.3*smoothstep(-half,0.,d)),on);
m.n=normalize(mix(m.n,normalize(v.n)+vec3f(rib,.25*rib,rib)*(1.-wall)+.35*creases.xyx*(1.-wall),on,),);
m.rough=mix(m.rough,select(.34,.9,twine),on);
m.metal=mix(m.metal,select(.35,0.,twine),on);
m.coat=mix(m.coat,select(.9,0.,twine),on);
}
m.paint*=1.-sat(dent);
m.n=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*m.n;

let out=length(v.local.xz)/xmas.trees[id].form.x;
m.open=mix(.5,1.,smoothstep(0.,.45,q.y/max(.1,size.y)))*mix(.55,1.,smoothstep(.2,1.,out))*(.8+.2*dot(m.n.xz,normalize(v.local.xz+1e-4)));
let snow=xmasGiftSnow(v.local,m.n.y,id);
m.paint=mix(m.paint,XMAS_SNOW,snow);
m.rough=mix(m.rough,.8,snow);
m.metal*=1.-snow;
m.coat*=1.-.8*snow;
return xmasPixel(m,v.p,v.local,id,41.,v.pos);
}


@vertex fn xmasGiftCapVS(v:XmasGiftIn)->XmasGiftOut{
let id=u32(v.at.w);
let deep=v.size.y*smoothstep(.22,1.,xmas.more.x);
let size=vec3f(v.size.x,max(deep,.001),v.size.z);
let q=xmasGiftFace(v.index,size,v.up.w,u32(v.more.x),min(.49*size.y,.02));
let way=vec2f(q[1].x,q[1].z);
let wave=noise(v.at.xz*31.+q[0].xz*26.)-.5;
let bulge=vec3f(way.x,0.,way.y)*(.014*wave-.003)+vec3f(0.,select(0.,.5*wave*size.y,q[0].y>.6*size.y),0.,);
let local=v.at.xyz+mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz))*(q[0]+bulge);
let p=xmasLie(local,id);
return XmasGiftOut(select(xmasLain(p),vec4f(0.,0.,-1.,1.),deep<.002),p,local,q[0],q[1],v.up,v.side,vec4f(size,v.size.w),v.paint,vec4f(v.more.yzw,v.at.w),);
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


struct XmasBowIn{
@location(0) at:vec4f,@location(1) up:vec4f,@location(2) side:vec4f,@location(3) form:vec4f,@location(4) more:vec4f,@location(5) paint:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasBowOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) uv:vec2f,@location(4) @interpolate(flat) look:vec4f,@location(5) @interpolate(flat) id:u32,
}


fn xmasTrail(x:f32,far:f32)->vec2f{
let r=.012;
let over=x-(far-r);
if(over<=0.){return vec2f(x,0.);}
let turn=min(over/r,1.35);
let rest=max(0.,over-1.35*r);
return vec2f(far-r+r*sin(turn)+rest*.22,-r*(1.-cos(turn))-rest*.975);
}


fn xmasRibbonLine(t:f32,kind:f32,form:vec4f,more:vec4f)->vec4f{
let long=form.x;
if(kind<.5){

let b=.785398*sin(3.14159*(t-.5));
let r=long*sqrt(max(0.,cos(2.*b)));
let a=form.z+more.x*b;
return vec4f(r*cos(a),max(.002,r*sin(a)+.004),more.y*sin(3.14159*t)*r,form.y*mix(.3,1.,smoothstep(0.,.5*long,r)),);
}
if(kind<1.5){

let q=xmasTrail(t*long,more.x);
let wave=.5-.5*cos(6.283*(t*1.6+more.z));
return vec4f(q.x,q.y+.004+.13*form.y*3.*wave*smoothstep(0.,.2,t),more.y*t*t*long,form.y*mix(.4,1.,smoothstep(0.,.16,t)),);
}
if(kind<2.5){

let turns=6.283185*more.y*t;
let r=form.z*(.55+.45*sin(3.14159*min(1.,t*1.2)));
let q=xmasTrail(t*long,more.x);
return vec4f(q.x+r*.35*sin(turns*.5),q.y+.003+r*(1.-cos(turns+more.z)),r*sin(turns+more.z)*1.1,form.y*(1.-.6*smoothstep(.85,1.,t)),);
}
if(kind<3.5){

let a=mix(-.35,3.49,t);
return vec4f(long*cos(a),long*.95*max(0.,sin(a))+.002,0.,form.y*(1.-.16*sin(a)));
}

let on=smoothstep(.2,.3,t);
return vec4f(t*long,.006+.02*long*sin(3.*t),.1*long*(1.-t),mix(.0009,form.y,smoothstep(.2,.36,t)),);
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

let wide=normalize(vec3f(0.,0.,1.)-along*along.z);
var q=here.xyz+wide*across*max(here.w,.55*xmasStill(v.at.xyz,id));
if(kind>.5&&kind<1.5&&across==0.&&t==1.){q-=along*here.w*.9;}

let n=cross(wide,along);
q+=n*select(.1,.02,kind>3.5)*here.w*(1.-across*across);
let axes=mat3x3f(v.side.xyz,v.up.xyz,cross(v.side.xyz,v.up.xyz));
let local=v.at.xyz+axes*q;
let p=xmasLie(local,id);
return XmasBowOut(xmasLain(p),p,local,axes*(n+wide*across*.28),vec2f(t,across),vec4f(kind,v.paint.x,v.paint.zw),id,);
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

m.open=mix(.4,1.,smoothstep(.02,.4,min(v.uv.x,select(1.,1.-v.uv.x,kind<.5))));
}
let snow=xmasGiftSnow(v.local,n.y,v.id)*.8;
m.paint=mix(m.paint,XMAS_SNOW,snow);
m.coat*=1.-snow;
m.metal*=1.-snow;
return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}


struct XmasSkirtIn{
@location(0) a:vec4f,@location(1) b:vec4f,@location(2) c:vec4f,@location(3) d:vec4f,@location(4) e:vec4f,@location(5) f:vec4f,@location(6) h:vec4f,@location(7) i:vec4f,@location(8) place:vec4f,@location(9) loose:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasSkirtOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) uv:vec4f,@location(4) @interpolate(flat) id:u32,@location(5) @interpolate(flat) sewn:f32,
}

fn xmasSkirtBlend(t:f32)->vec4f{
let s=t*t;
let c=s*t;
return .5*vec4f(-c+2.*s-t,3.*c-5.*s+2.,-3.*c+4.*s+t,c-s);
}

const XMAS_SKIRT=vec2f(48.,10.);


fn xmasSkirtPoint(v:XmasSkirtIn,t:vec2f)->vec4f{
let w=xmasSkirtBlend(t.x);
let q=mat4x2f(mat4x2f(v.a.xy,v.a.zw,v.b.xy,v.b.zw)*w,mat4x2f(v.c.xy,v.c.zw,v.d.xy,v.d.zw)*w,mat4x2f(v.e.xy,v.e.zw,v.f.xy,v.f.zw)*w,mat4x2f(v.h.xy,v.h.zw,v.i.xy,v.i.zw)*w,)*xmasSkirtBlend(t.y);
let a=(v.place.x+t.x)/XMAS_SKIRT.x*6.283185;
let s=(v.place.y+t.y)/XMAS_SKIRT.y;
let own=xmas.trees[u32(v.place.z)].form.z*40.;
let free=mix(mix(v.loose.x,v.loose.y,t.x),mix(v.loose.z,v.loose.w,t.x),t.y);

let broad=sin(a*11.+1.7*sin(a*4.+own)+own)*.62+.38*sin(a*19.+2.2*sin(a*3.-own)+3.*s,);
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
let n=normalize(cross(xmasSkirtPoint(v,t+vec2f(0.,.08)).xyz-local,local-xmasSkirtPoint(v,t+vec2f(.08,0.)).xyz,),);
let p=xmasLie(local,id);
return XmasSkirtOut(xmasLain(p),p,local,n,vec4f((v.place.xy+t)/XMAS_SKIRT,abs(v.place.w),here.w),id,step(0.,v.place.w),);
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

let nap=.6*noise(v.local.xz*7.+17.)+.4*noise(v.local.xz*23.);
let dye=xmasGiftPaint(own.x);
var paint=mix(vec3f(dot(dye,vec3f(.3,.59,.11))),dye,.84)*(.36+.44*nap);

let many=max(12.,round(6.283*v.uv.z*.8/.17));
let cell=6.283*.8*v.uv.z/many;
let at=vec2f((fract(v.uv.x*many)-.5)*cell,.8*v.uv.z-long);
let star=fract(floor(v.uv.x*many)*.5)>.25;
let sewn=select(xmasGiftTree(at,.36*cell),xmasGiftStar(at,.33*cell),star);
let patch0=mix(xmasGiftInk(sewn,px),.25*step(abs(at.y),.3*cell),xmasGiftFar(px,.2*cell));
let seam=min(abs(long-.8*v.uv.z-.55*cell),abs(long-.8*v.uv.z+.55*cell));
let stitch=xmasGiftInk(seam-.0022,px)*smoothstep(.2,.35,abs(fract(v.uv.x*many*6.)-.5))*min(1.,.0044/px);

let motif=max(patch0,stitch)*v.sewn;
paint=mix(paint,xmasGiftPaint(own.z),motif);
let raised=v.sewn*(1.-motif)*exp(-abs(sewn)/max(.004,px))*.3;

let trim=smoothstep(-.6*px,.6*px,long-.925*v.uv.z);
let tuft=.75+.5*noise(v.local.xz*70.);
paint=mix(paint*(1.-raised)*(1.-.22*near+.44*near*noise(v.local.xz*260.)),xmasGiftPaint(own.y)*tuft,trim,);
paint*=1.-.45*exp(-abs(long-.925*v.uv.z)/max(.006,px))*(1.-trim);
var m=xmasPlain(paint,normalize(n+vec3f(fuzz.x,0.,fuzz.y)*mix(.7,2.2,trim)));
m.rough=.95;
m.coat=0.;

m.paint*=1.+1.5*pow(1.-sat(dot(n,view)),2.5);

m.paint*=mix(.38,1.,smoothstep(-1.05,.35,v.uv.w));
m.open=mix(.45,1.,smoothstep(.15,1.,r/xmas.trees[v.id].form.x));
m.paint=mix(m.paint,XMAS_SNOW,xmasGiftSnow(v.local,n.y,v.id));
return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}


struct XmasStandOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) @interpolate(flat) look:vec4f,
}

@vertex fn xmasStandVS(@builtin(vertex_index) index:u32,@location(0) what:vec4f,@location(1) form:vec4f,)->XmasStandOut{
let id=u32(what.x);
let a=6.283185*f32(index%9u)/8.;
let t=f32(index/9u)/8.;
let edge=vec2f(xmasGiftPower(cos(a),.4),xmasGiftPower(sin(a),.4));
let round=vec2f(cos(a),sin(a));
let out=vec3f(cos(what.z),0.,sin(what.z));
let across=vec3f(-out.z,0.,out.x);
var local:vec3f;
var n:vec3f;
if(what.y<.5){

let b=6.283185*t;
let dir=vec3f(cos(b),0.,sin(b));
local=dir*(form.x+form.z*.5*edge.x)+vec3f(0.,form.y+form.w*edge.y,0.);
n=dir*round.x+vec3f(0.,round.y,0.);
}else if(what.y<1.5){

let bend=smoothstep(.1,.95,t);
let at=vec2f(mix(form.x,form.z,1.-pow(1.-t,1.35)),mix(form.y,form.w,pow(bend,1.3)));
let thick=.1*form.x+.006;
local=out*(at.x+thick*edge.y*bend)+vec3f(0.,at.y+thick*edge.y*(1.-.6*bend),0.)+across*edge.x*thick*mix(1.5,2.3,t);
n=normalize(across*round.x+(vec3f(0.,1.,0.)+out*bend)*round.y);
}else{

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


struct XmasGroundIn{
@location(0) place:vec4f,@location(1) a:vec4f,@location(2) b:vec4f,@location(3) c:vec4f,@location(4) d:vec4f,@location(5) e:vec4f,@location(6) f:vec4f,@location(7) h:vec4f,@location(8) i:vec4f,@location(9) j:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasGroundOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) cover:f32,@location(4) @interpolate(flat) id:u32,
}

@vertex fn xmasGroundVS(v:XmasGroundIn)->XmasGroundOut{
let id=u32(v.place.w);
var all=array<vec4f,9>(v.a,v.b,v.c,v.d,v.e,v.f,v.h,v.i,v.j);
let x=v.index%4u;
let z=v.index/4u;
let k=(z+1u)*6u+x+1u;
let here=all[k/4u][k%4u];
let y=floor(here)*.001;
let slope=vec2f(floor(all[(k+1u)/4u][(k+1u)%4u])-floor(all[(k-1u)/4u][(k-1u)%4u]),floor(all[(k+6u)/4u][(k+6u)%4u])-floor(all[(k-6u)/4u][(k-6u)%4u]),)*.0005/v.place.z;
let deep=.03*smoothstep(.4,1.,xmas.more.x)*fract(here);
let local=vec3f(v.place.x+f32(x)*v.place.z,y+deep,v.place.y+f32(z)*v.place.z);
let p=xmas.trees[id].place.xyz+local;
return XmasGroundOut(clip(warp(xmasNudge(p,.065))),p,local,normalize(vec3f(-slope.x,1.,-slope.y)),fract(here)/.9,id,);
}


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
tone=select(two.y,one.y,one.x> two.x);
}
needles*=1.-smoothstep(.003,.006,px);
let dark=.42*cover*smoothstep(1.2,.25,r)*(1.-.55*snow);
let laid=snow+(1.-snow)*needles;
let a=1.-(1.-laid)*(1.-dark);
if(a<.004){discard;}
var m=xmasGroundSnow(v.local,v.n,px);
m.paint*=mix(.72,1.,smoothstep(0.,.22,deep));
m.paint=mix(m.paint,mix(vec3f(.035,.07,.02),vec3f(.2,.1,.035),tone),needles*(1.-snow)/max(laid,.001),);
m.open=mix(.6,1.,smoothstep(.2,1.,r));
let lit=select(vec3f(0.),atmospheric(v.p,xmasLit(m,v.p,v.local,v.id,xmasView(v.p))),laid>.002);
return zonePixel(vec4f(lit*laid*(1.-dark)/a,a),Z_STONE);
}


struct XmasShadeOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) at:vec2f,@location(2) @interpolate(flat) form:vec4f,
}

@vertex fn xmasShadeVS(@builtin(vertex_index) index:u32,@location(0) at:vec4f,@location(1) up:vec4f,@location(2) side:vec4f,@location(3) form:vec4f,)->XmasShadeOut{
let c=array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.),)[index%4u]*(form.xy+form.z);
let p=xmas.trees[u32(at.w)].place.xyz+at.xyz+side.xyz*c.x+cross(side.xyz,up.xyz)*c.y;
return XmasShadeOut(clip(warp(xmasNudge(p,up.w))),p,c,vec4f(form.xyz,side.w));
}

@fragment fn xmasShadeFS(v:XmasShadeOut)->ZonePixel{
let far=length(max(abs(v.at)-v.form.xy+.3*v.form.z,vec2f(0.)))/(1.3*v.form.z);
let dark=v.form.w*pow(sat(1.-far),2.);
if(dark<.004||xmasSunk(v.p)){discard;}
return zonePixel(vec4f(vec3f(0.),dark),Z_STONE);
}
`;var Z=`
struct XmasToyIn{
@location(0) at:vec4f,@location(1) half:vec4f,@location(2) more:vec4f,@location(3) a:vec4f,@location(4) b:vec4f,@location(5) c:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasToyOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) q:vec3f,@location(3) n:vec3f,@location(4) face:f32,@location(5) @interpolate(flat) stuff:f32,@location(6) @interpolate(flat) id:u32,@location(7) @interpolate(flat) half:vec4f,
}


struct XmasTrackSpot{
at:vec3f,ahead:vec3f,up:vec3f,side:vec3f,
}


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


fn xmasTrackTurn(far:f32,radius:f32,wide:f32)->f32{return 6.283185*fract(far/round(6.283185*radius/wide));}


fn xmasToyPoint(v:XmasToyIn)->array<vec3f,3>{
let pose=v.at.w;
let half=v.half.xyz;
let wide=v.more.y;
let far=xmasOwn(XMAS_GIFTS,5u).x;
let still=pose>4.5;
let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(select(far-v.more.x,v.more.x,still),v.a.x,wide));

let upright=pose>5.5;
let axes=mat3x3f(select(spot.ahead,normalize(vec3f(spot.ahead.x,0.,spot.ahead.z)),upright),select(spot.up,vec3f(0.,1.,0.),upright),spot.side,);
let round=pose>.5&&pose<3.5;
var size=vec3f(half.x,2.*half.y,half.z);
if(pose==1.){size=vec3f(half.y,2.*half.x,half.y);}
if(pose==3.){size=vec3f(half.x,2.*half.z,half.x);}
if(pose>6.5){size=vec3f(half.x,half.y,half.x);}
let face=xmasGiftFace(v.index,size,select(0.,1.,round),u32(v.more.w),min(.022,.4*min(size.x,min(.5*size.y,size.z))),);
var q=face[0];
var n=face[1];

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

q=vec3f(q.x,-q.y,q.z)+half.z*q.y*select(vec3f(0.,0.,1.),vec3f(1.,0.,0.),pose>7.5);
n=vec3f(n.x,-n.y,n.z);
}else{q.y-=half.y;}
if(pose==4.){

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

let inner=min(v.half.x-abs(v.q.x),v.half.y-abs(v.q.y-v.half.y))+select(9.,0.,abs(v.q.z)> v.half.z-.01,);
let fine=px/v.half.w;

var m=xmasPlain(xmasGiftPaint(min(stuff,5.)),normalize(v.n));
m.rough=.24;
m.coat=.85;
if(stuff>5.5&&stuff<6.5){

m.paint=vec3f(.03,.032,.037);
m.rough=.42;
m.coat=.6;
}else if(stuff>6.5&&stuff<7.5){

m.paint=vec3f(.8,.5,.17);
m.metal=.95;
m.rough=.22;
m.coat=1.;
}else if(stuff>7.5&&stuff<8.5){m.glow=vec3f(1.,.62,.27)*5.;}else if(stuff>8.5&&stuff<9.5){

let r=length(v.q.xz);
let part=abs(fract(atan2(v.q.z,v.q.x)*.954930)-.5)*1.0472*r;
let bar=max(smoothstep(.13,.08,.5236*r-part),max(smoothstep(.72,.78,r),smoothstep(.3,.24,r)));
let solid=mix(bar,.7,smoothstep(.008,.02,px))*v.face+1.-v.face;
let rim=smoothstep(.86,.9,r)*v.face+1.-v.face;
m.paint=mix(m.paint*.05,mix(xmasGiftPaint(0.),vec3f(.5,.5,.52),rim),solid);
m.metal=.9*rim*solid;
m.open=mix(.3,1.,solid);
}else if(stuff>9.5&&stuff<10.5){

m.paint=vec3f(.115,.079,.05)*(.5+.9*noise(vec2f(v.q.x+v.q.y,v.q.z*.12)*160.+v.local.xz*40.));
m.rough=.85;
m.coat=.1;
}else if(stuff>10.5&&stuff<11.5){m.glow=vec3f(1.,.5,.15)*.8*(1.-xmasGiftInk(min(inner,abs(v.q.x))-.022,fine));}else if(stuff>11.5&&stuff<12.5){

let lump=xmasGiftCrease(v.q.xz*46.+3.);
m.paint=vec3f(.02);
m.n=normalize(m.n+3.*vec3f(lump.x,0.,lump.y));
m.rough=.35;
}else if(stuff<.5||stuff>12.5){
if(stuff>12.5){m.paint=xmasOwn(XMAS_GIFTS,5u).yzw;}

let line=xmasGiftInk(abs(inner-.055)-.011,fine)*(1.-xmasGiftFar(fine,.05));
m.paint=mix(m.paint,vec3f(.8,.5,.17),line);
m.metal=.8*line;
}
return xmasPixel(m,v.p,v.local,v.id,41.,v.pos);
}

struct XmasTrackIn{
@location(0) what:vec4f,@location(1) tree:vec4f,@location(2) a:vec4f,@location(3) b:vec4f,@location(4) c:vec4f,@builtin(vertex_index) index:u32,
}

struct XmasRailOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) n:vec3f,@location(3) @interpolate(flat) id:u32,
}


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


struct XmasPuffOut{
@builtin(position) pos:vec4f,@location(0) p:vec3f,@location(1) local:vec3f,@location(2) at:vec2f,@location(3) @interpolate(flat) look:vec4f,@location(4) @interpolate(flat) id:u32,
}

fn xmasCorner(index:u32)->vec2f{return array<vec2f,4>(vec2f(-1.,-1.),vec2f(1.,-1.),vec2f(1.,1.),vec2f(-1.,1.))[index%4u];}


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

let age=fract(far/7.+v.what.z);
let spot=xmasTrackAt(v.a,v.b,v.c,xmasTrackTurn(far-v.what.y-6.4*age,v.a.x,wide));
let local=spot.at+(spot.up*(1.42+1.5*age)+spot.side*.35*age*sin(9.*v.what.z)+vec3f(.5,0.,.2)*age*age)*wide;
let at=xmasCorner(v.index);
let p=xmasPuffAt(local,id,(.1+.5*sqrt(age))*wide,at);
return XmasPuffOut(clip(p),p,local,at,vec4f(.55*pow(1.-age,1.6)*smoothstep(0.,.05,age),v.what.z,0.,0.),id,);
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
return XmasPuffOut(clip(p),p,local,at,vec4f(0.,.95*smoothstep(-.05,.7,dot(spot.ahead,view)),0.,0.),id,);
}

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
`;var G=`
struct XmasMatter{
paint:vec3f,n:vec3f,rough:f32,metal:f32,coat:f32,open:f32,thin:f32,glow:vec3f,
}

fn xmasPlain(paint:vec3f,n:vec3f)->XmasMatter{return XmasMatter(paint,n,.7,0.,.25,1.,0.,vec3f(0.));}

fn xmasView(p:vec3f)->vec3f{return normalize(scenePoint(g.eye.xyz)-p);}

const XMAS_SNOW=vec3f(.86,.91,.96);


fn xmasSunk(p:vec3f)->bool{return g.detail.z>0.&&p.y<poolStage();}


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


fn xmasAired(color:vec3f,glow:vec3f,p:vec3f,mark:f32,at:vec4f)->ZonePixel{
let plant=mark<36.;
let lit=select(color,gradeTarget(color,g.plantGrade),plant)+glow;
return gradeSample(vec4f(atmospheric(p,lit),select(119.,120.,plant)),select(Z_PROPS,Z_PLANTS,plant),p.y,gradeRain(p.y),0.,at.xy,);
}


fn xmasPixel(m:XmasMatter,p:vec3f,local:vec3f,id:u32,mark:f32,at:vec4f)->ZonePixel{return xmasAired(xmasLit(m,p,local,id,xmasView(p)),m.glow,p,mark,at);}
`;var K=`
struct XmasTree{
place:vec4f,form:vec4f,
}

struct XmasLook{
more:vec4f,parts:array<vec4f,48>,trees:array<XmasTree,7>,
}

@group(1) @binding(0) var<uniform> xmas:XmasLook;


const XMAS_FIR=0u;
const XMAS_LIGHTS=1u;
const XMAS_BAUBLES=2u;
const XMAS_GARLANDS=3u;
const XMAS_TOPPER=4u;
const XMAS_GIFTS=5u;


fn xmasOwn(part:u32,row:u32)->vec4f{return xmas.parts[part*8u+row];}


fn xmasSway(p:vec3f,id:u32)->vec3f{
let tree=xmas.trees[id];
let t=xmas.more.w;
let up=max(0.,p.y)/tree.place.w;
let out=length(p.xz);
let phase=6.283*tree.form.z+.31*tree.place.x+.23*tree.place.z;

let gust=.6+.4*sin(.37*t+phase);
let lean=vec2f(sin(1.13*t+phase)+.45*sin(1.97*t+1.7*phase),.7*sin(.93*t+2.1*phase))*gust*up*up*.012*tree.place.w;
let around=atan2(p.z,p.x+1e-5);
let bob=sin(2.1*t+3.*around+5.2*up+phase)*.6+.4*sin(3.3*t-2.*around+9.*up);
let soft=out*out/(out+.35*tree.form.x+.01);
return xmas.more.y*vec3f(lean.x,gust*bob*soft*.045,lean.y);
}


fn xmasLaden(p:vec3f,id:u32)->vec3f{
let tree=xmas.trees[id];
let heavy=xmas.more.x*xmas.more.x*smoothstep(.6,1.3,p.y/tree.form.w);
return p-vec3f(0.,.07*heavy*dot(p.xz,p.xz)/tree.form.x,0.);
}


fn xmasWorld(p:vec3f,id:u32)->vec3f{return xmas.trees[id].place.xyz+xmasLaden(p,id)+xmasSway(p,id);}


fn xmasPlace(p:vec3f,id:u32)->vec3f{return warp(xmasWorld(p,id));}


fn xmasSunPlace(p:vec3f,id:u32)->vec4f{
let q=g.light*vec4f(warp(xmas.trees[id].place.xyz+xmasLaden(p,id)),1.);
return vec4f(q.xy,max(q.z,0.),q.w);
}


fn xmasPixelSize(p:vec3f)->f32{return 2.*clip(p).w/(length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y))*g.screen.y)*g.sampling.x;}


fn xmasFrame(along:vec3f)->mat3x3f{
let side=normalize(cross(along,select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(along.y)>.95)));
return mat3x3f(side,along,cross(side,along));
}
`;var u=7,w={fir:{shader:O,passes:{trunk:{vertex:"xmasTrunkVS",fragment:"xmasTrunkFS",sun:"xmasTrunkSun",rows:1},limb:{vertex:"xmasLimbVS",fragment:"xmasLimbFS",sun:"xmasLimbSun",rows:3},fork:{vertex:"xmasForkVS",fragment:"xmasForkFS",sun:"xmasForkSun",rows:4},snow:{vertex:"xmasPadVS",fragment:"xmasPadFS",sun:"xmasPadSun",cut:!0,rows:4}}},lights:{shader:j,passes:{wire:{vertex:"xmasWireVS",fragment:"xmasWireFS",rows:6},bulb:{vertex:"xmasBulbVS",fragment:"xmasBulbFS",rows:2},halo:{vertex:"xmasHaloVS",fragment:"xmasHaloFS",rows:8,blend:"glow"}}},baubles:{shader:F,passes:{glass:{vertex:"xmasGlassVS",fragment:"xmasGlassFS",sun:"xmasGlassSun",rows:5},figure:{vertex:"xmasFigureVS",fragment:"xmasFigureFS",sun:"xmasFigureSun",rows:5},clear:{vertex:"xmasFigureVS",fragment:"xmasClearFS",rows:5,blend:"over"},hook:{vertex:"xmasHookVS",fragment:"xmasHookFS",sun:"xmasHookSun",rows:5}}},garlands:{shader:I,passes:{tinsel:{vertex:"xmasTinselVS",fragment:"xmasTinselFS",rows:u},beads:{vertex:"xmasBeadVS",fragment:"xmasBeadFS",rows:u},ribbon:{vertex:"xmasRibbonVS",fragment:"xmasRibbonFS",sun:"xmasRibbonSun",rows:u}}},topper:{shader:M,passes:{star:{vertex:"xmasStarVS",fragment:"xmasStarFS",sun:"xmasStarSun",rows:1},form:{vertex:"xmasFormVS",fragment:"xmasFormFS",sun:"xmasFormSun",rows:4},bow:{vertex:"xmasRibbonVS",fragment:"xmasRibbonFS",sun:"xmasRibbonSun",rows:u},halo:{vertex:"xmasGloryVS",fragment:"xmasGloryFS",rows:1,blend:"glow"}}},gifts:{shader:L+Z,passes:{gift:{vertex:"xmasGiftVS",fragment:"xmasGiftFS",sun:"xmasGiftSun",rows:6},bow:{vertex:"xmasBowVS",fragment:"xmasBowFS",rows:6},skirt:{vertex:"xmasSkirtVS",fragment:"xmasSkirtFS",rows:10},stand:{vertex:"xmasStandVS",fragment:"xmasStandFS",rows:2},cap:{vertex:"xmasGiftCapVS",fragment:"xmasGiftCapFS",rows:6},bed:{vertex:"xmasToyVS",fragment:"xmasToyFS",sun:"xmasToySun",rows:6},toy:{vertex:"xmasToyVS",fragment:"xmasToyFS",rows:6},rail:{vertex:"xmasRailVS",fragment:"xmasRailFS",rows:5},ground:{vertex:"xmasGroundVS",fragment:"xmasGroundFS",rows:10,blend:"over"},shade:{vertex:"xmasShadeVS",fragment:"xmasShadeFS",rows:4,blend:"over"},under:{vertex:"xmasUnderVS",fragment:"xmasUnderFS",rows:5,blend:"over"},beam:{vertex:"xmasBeamVS",fragment:"xmasBeamFS",rows:5,blend:"glow"},steam:{vertex:"xmasSteamVS",fragment:"xmasSteamFS",rows:5,blend:"over"}}}},bt=[K,G,...Object.values(w).map(({shader:t})=>t)],zt=R(w),kt=Object.keys(w.fir.passes).map(t=>`fir ${t}`);var qt={arrayStride:40,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm16x4"},{shaderLocation:2,offset:20,format:"snorm8x4"},{shaderLocation:3,offset:24,format:"uint8x4"},{shaderLocation:4,offset:28,format:"unorm8x4"},{shaderLocation:5,offset:32,format:"unorm8x4"},{shaderLocation:6,offset:36,format:"float32"}]},ue=32,Xt={arrayStride:ue,stepMode:"instance",attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm8x4"},{shaderLocation:2,offset:16,format:"snorm8x4"},{shaderLocation:3,offset:20,format:"uint8x4"},{shaderLocation:4,offset:24,format:"unorm8x4"},{shaderLocation:5,offset:28,format:"unorm8x4"}]},_t={arrayStride:48,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm16x4"},{shaderLocation:2,offset:20,format:"snorm16x4"},{shaderLocation:3,offset:28,format:"uint8x4"},{shaderLocation:4,offset:32,format:"float32x2"},{shaderLocation:5,offset:40,format:"unorm8x4"},{shaderLocation:6,offset:44,format:"unorm8x4"}]},Tt={arrayStride:32,stepMode:"instance",attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm8x4"},{shaderLocation:2,offset:16,format:"snorm8x4"},{shaderLocation:3,offset:20,format:"uint8x4"},{shaderLocation:4,offset:24,format:"unorm8x4"},{shaderLocation:5,offset:28,format:"unorm8x4"}]};var y=class{resources=[];add(e){return this.resources.push(e),e}upload(e,a,l,o){let s=this.add(e.createBuffer({label:a,size:Math.max(4,l.byteLength),usage:o|GPUBufferUsage.COPY_DST}));return e.queue.writeBuffer(s,0,l),s}destroy(){for(let e of this.resources.reverse())e.destroy();this.resources.length=0}};function Rt(t){let e=new y;try{return t(e)}catch(a){throw e.destroy(),a}}var jt=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x2"}]},{arrayStride:52,stepMode:"instance",attributes:[{shaderLocation:2,offset:0,format:"float32x4"},{shaderLocation:3,offset:16,format:"float32x4"},{shaderLocation:4,offset:32,format:"snorm16x4"},{shaderLocation:5,offset:40,format:"unorm8x4"},{shaderLocation:6,offset:44,format:"unorm8x4"},{shaderLocation:7,offset:48,format:"uint32"}]}],Ft={arrayStride:52,stepMode:"instance",attributes:[...[0,1,2,3].map(t=>({shaderLocation:t,offset:12*t,format:"float32x3"})),{shaderLocation:4,offset:48,format:"uint32"}]};var H=`
fn releasePoint(s:vec4f,x:f32,t:f32,flow:f32)->vec3f{
let h=t*t;
let span=s.y*g.cascade.y*mix(.13+.87*flow,1.,g.ice.x)*(.94+g.cascadePhase.w*h);
let reach=(1.48+.75*flow)*g.impactAxis.w;
let p=vec3f(s.x+span*x+(.19+.38*g.jetFlight.x)*h,s.z*(1.-h),s.w+t*reach);
if(g.fallShape.x>0.){return siteFlight(sculptFall(p,s,x,t,span),x,t,flow);}
return p;
}

fn detach(lane:u32,x:f32,depart:f32,history:f32)->DetachedBead{
let s=stream(lane);
let age=depart+history;
let flow=sqrt(runoffFlow(age)*releasePulse(releaseSeconds(age))/10.5);
let step=.002;
let at=releasePoint(s,x,depart,flow);
let prior=releasePoint(s,x,depart-step,flow);
return DetachedBead(at,(at-prior)/(step*g.physics.z));
}



fn skyRadiance(dir:vec3f,rough:f32)->vec3f{
let sun=sat(dot(dir,g.sun.xyz));
let uv=dir.xz/(abs(dir.y)+.17);
let cloud=smoothstep(.39,.81,fbm(uv*2.3+g.eye.w*.016));
var color=mix(skyTint()*.98,skyTint()*vec3f(.20,.42,.63),sat(dir.y*1.7));
color+=cloud*skyTint()*.74;
if(g.grove.w>0.){
let leaves=woodland(dir,.48+rough*6.+g.skyGrade.z)*mix(vec3f(.98,1.,1.06),vec3f(1.,.65,.44),g.scene.y,);
color=mix(leaves,color,smoothstep(.33,.86,dir.y)*.54);
}
var opening=1.;
if(g.stormSky.x>0.){
let bank=stormBank(dir,color,true);
color=bank.rgb;
opening=(1.-bank.a)*(1.-g.stormSky.y);
}
let luminance=dot(color,vec3f(.2126,.7152,.0722));
color=max(vec3f(0.),mix(vec3f(luminance),color,g.skyGrade.y));
color*=g.horizon.w*pow(clamp(luminance/.18,.025,3.),g.skyGrade.x-1.);
let disc=smoothstep(1.-.0004*g.ambient.z*g.ambient.z,1.-.00005*g.ambient.z*g.ambient.z,sun);
return gradeTarget(color,g.skyTintGrade)+opening*lightColor()*(g.airOptics.w*(pow(sun,8.)*.21+pow(sun,170.)*1.7)+disc*15.*exp(-rough*32.));
}

fn distantTerrain(dir:vec3f,background:vec3f,pixel:vec2f)->DistantSample{return DistantSample(background,1.,postGate(24.,0.,0.));}




fn sharedGrade(rgb:vec3f,zone:u32,height:f32,wet:f32,speed:f32,pixel:vec2f,coverage:f32,)->vec3f{return rgb;}

@fragment fn fallsFS(r:Ribbon)->ZonePixel{
let t=sat(r.coords.z);
let discharge=runoffFlow(t+r.ledge.x)*releasePulse(r.coords.y);
let toe=select(r.localY,r.world.y,g.detail.z>0.);
if(discharge<=.01||toe<-.22||g.ice.x>.999){discard;}

let flight=fallFlight(releaseLane(r.coords.y));
let track=r.source.y*5.+r.layer*36.;
let spacing=select(14.,select(10.,6.,surgeKinds),surges);
let broad=noise(vec2f(track*.57,clockCells(flight,5.,0.)));
let envelope=noise(vec2f(track,clockCells(flight,spacing,0.)));
let thread=noise(vec2f(6.4*track+.84*envelope,clockCells(flight,54.,0.)));
let grains=.24*broad+.31*envelope+.45*thread;
let edge=1.-smoothstep(.25+.21*grains,.5,abs(r.coords.x));
let skin=r.layer>.5;
let foam=smoothstep(.21,.78,grains+.07*t+.05*r.tongue);
let weight=select(.13+.74*foam,.32*smoothstep(.36,.81,grains),skin);
var alpha=weight*edge*smoothstep(.01,.24,discharge);
if(r.source.x>.5){alpha*=.62*(1.-smoothstep(.32,.87,g.fallShape.x*g.fallPath.w));}
if(alpha<.005){discard;}
let sun=lightColor()*shadow(r.world);
let light=skyTint()*.57+(.1+.23*grains)*sun;
let body=mix(g.tint.rgb*.46,vec3f(.82,.9,1.),.36+.64*foam);
let color=body*light*mix(.77,1.16,grains);
return gradeSample(vec4f(color,alpha),Z_SHEET,r.world.y,1.,discharge,r.pos.xy);
}

@fragment fn poolFS(v:Pool)->ZonePixel{
let uv=v.pos.xy/vec2f(textureDimensions(opaque));
let z=readDepth(uv);
if(v.foam.x<0.||z<v.pos.z||(g.checkTone.y>0.&&v.film<.0001)){discard;}
let below=textureLoad(opaque,vec2i(v.pos.xy),0);
let view=normalize(g.eye.xyz-v.world);
let q=v.world.xz*vec2f(9.,18.);
let ripple=textureSampleLevel(grain,linear,(q+vec2f(.5,-1.)*g.subTravel.w)/512.,0.).rg-.5;
let n=normalize(v.normal+vec3f(ripple.x,0.,ripple.y)*.2*g.waves.z);
let thickness=min(10.,distance(point(uv,z),v.world));
let transmission=exp(-thickness*g.tint.w*vec3f(1.8,.84,.65));
let fresnel=sat((.16+.76*pow(1.-sat(dot(view,n)),3.))*g.waves.w*g.surface.w);
let foam=sat((v.foam.x+.55*v.roller.x+.43*abs(v.foam.y))*(.7+.95*ripple.x)*g.fx.y);
let daylight=lightColor()*shadow(v.world);
let light=skyTint()*.55+daylight*(.15+.35*sat(dot(n,g.sun.xyz)));
let under=mix(g.tint.rgb*.4*light,below.rgb,transmission);
let glint=pow(sat(dot(reflect(-view,n),g.sun.xyz)),92.);
let sampleUV=clamp(mirrorUV(uv+n.xz*vec2f(.044,.13)),vec2f(.002),vec2f(.998));
var reflection:vec3f;
if(g.sampling.w<0.){reflection=compactReflection(sampleUV,v.world).rgb;}else{reflection=mirrorAt(sampleUV);}
let reflected=mix(under,reflection,fresnel)+glint*daylight;
let tag=select(1.+.25*max(foam,fresnel),below.a,below.a>=44.&&below.a<64.);
let color=mix(reflected,light,foam);
return gradeSample(vec4f(color,tag),Z_POOL,v.world.y,1.,abs(v.riseSpeed),v.pos.xy);
}

fn quickStone(c:vec3f,p:vec3f,n:vec3f,wet:f32)->vec3f{
let uv=vec2f(p.x+.4*p.z,p.z+p.y);
let lichen=.66*noise(uv*2.)+.34*noise(uv*19.);
let moss=sat(smoothstep(.38,.81,lichen+.16*n.y)*g.guild.z);
let stone=c*mix(vec3f(.56,.53,.42),vec3f(.37,.48,.11),moss);
return stone*(.62+.8*lichen)*(1.-.34*wet);
}

@fragment fn rockFS(v:Varyings)->ZonePixel{
if(g.detail.z>0.&&v.world.y<poolStage()){discard;}
let kind=i32(v.kind.x+.5);
let plant=kind==1||kind==2||kind==3||kind>=7;
let n=normalize(v.normal);
let uv=select(v.world.xz,vec2f(v.world.x+.47*v.world.z,-v.world.y),abs(n.y)<.62);
let lod=log2(max(.0001,2048.*.38*g.style.z*g.sampling.x*length(fwidth(v.world))));
let scan=material(uv*.38*g.style.z,0,lod).rgb;
let wet=sat(1.-v.world.y)*g.fx.x;
let base=select(quickStone(scan,v.world,n,wet),vec3f(.13,.29,.06)*(.7+.35*v.kind.y),plant);
let light=skyTint()*(.39+.15*n.y)+.78*lightColor()*sat(dot(n,g.sun.xyz))*shadow(v.world);
let tag=select(1.,10.+f32(kind),plant);
return gradeSample(vec4f(base*light,tag),select(Z_STONE,Z_PLANTS,plant),v.world.y,wet,v.motion,v.pos.xy,);
}

@fragment fn scanFS(v:Scan)->ZonePixel{
let id=i32(round(v.data.x));
let plant=id>=7;
let lod=log2(max(.0001,2048.*g.sampling.x*max(length(dpdx(v.uv)),length(dpdy(v.uv)))));
let tex=material(v.uv,id,lod);
if(tex.a<.41||(g.detail.z>0.&&v.p.y<poolStage())){discard;}
let n=normalize(v.n);
let wet=sat(1.-v.p.y)*g.fx.x;
let light=skyTint()*(.39+.15*n.y)+.78*lightColor()*sat(dot(n,g.sun.xyz))*shadow(v.p);
let base=select(quickStone(tex.rgb,v.p,n,wet),tex.rgb*.73,plant);
let tag=select(1.,20.+f32(id),plant);
return gradeSample(vec4f(base*light,tag),select(Z_STONE,Z_PLANTS,plant),v.p.y,wet,v.motion,v.pos.xy);
}

@fragment fn particleFS(v:SprayParticle)->ZonePixel{
let r2=dot(v.uv,v.uv);
if(v.attrs.y<.0001||r2>=1.||(g.detail.z>0.&&v.world.y<poolStage())){discard;}
let shell=1.-r2;
let color=skyTint()*.63+lightColor()*(.075+.12*shell);
let soft=v.attrs.x==SPRAY_HAZE||v.attrs.x==SPRAY_TUFT;
let fleck=noise(4.*v.uv+v.grain.w);
let opacity=sat(v.attrs.y)*shell*shell*select(.67,.07+.3*fleck,soft);
return gradeSample(vec4f(color,opacity),Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
}
`;function de(t){if(!t.includes("/*"))return t.replace(/\/\/[^\n\r]*/g,"");let e=/\/\/[^\r\n]*|\/\*/g,a=/\/\*|\*\//g,l="",o=0;for(let s=e.exec(t);s;s=e.exec(t)){if(l+=t.slice(o,s.index)+" ",s[0]==="/*"){let n=1;for(a.lastIndex=e.lastIndex;n;){let r=a.exec(t);if(!r)throw Error("Unclosed WGSL comment");n+=r[0]==="/*"?1:-1}e.lastIndex=a.lastIndex}o=e.lastIndex}return l+t.slice(o)}var he=new Set(["++","--","//","/*","*/","->","&&","||","<<",">>","==","!=","<=",">=","+=","-=","*=","/=","%=","&=","|=","^="]);function E(t){return de(t).replace(/\s+/g,(a,l,o)=>{let s=o.charAt(l-1),n=o.charAt(l+a.length);return!s||!n?a.includes(`
`)?`
`:"":a.includes(`
`)&&(/[;{}]/.test(s)||n==="}")?a.replace(/[^\n]/g,""):/[\w.\u0080-\uffff]/.test(s)&&/[\w.\u0080-\uffff]/.test(n)||s===")"&&/[\w@]/.test(n)||s===">"&&o[l-2]!=="-"&&/[a-zA-Z_]/.test(n)||he.has(s+n)?" ":""}).replace(/\{\n([^;{}\n]+;)\n\}/g,"{$1}")}var ge=/^\s*(?:@\w+(?:\([^)]*\))?\s*)*(?:(fn)|struct|const|override|alias|var(?:<[^>]*>)?)\s+(\w+)/,W=new Map;function b(t){let e=ge.exec(t);return{text:t,name:e?.[2],fn:!!e?.[1],uses:new Set(t.match(/(?<![\w.])[A-Za-z_]\w*/g)),calls:new Set(t.match(/\b[A-Za-z_]\w*(?=\s*\()/g))}}function U(t){let e=W.get(t);if(e)return e;let a=E(t),l=[],o=0,s=0;for(let{0:n,index:r}of a.matchAll(/[{}()[\];]/g))n==="{"||n==="("||n==="["?o++:n!==";"&&o--,!(o||n!=="}"&&n!==";")&&(l.push(b(a.slice(s,r+1).replace(/^[\r\n]{2,}/,`
`))),s=r+1);if(o||a.slice(s).trim())throw Error("Incomplete shader file");return W.set(t,l),l}function $(...t){let e=new Map;for(let a of t){let l=b(`
${a}`);if(!l.name)throw Error("Unnamed shader replacement");e.set(l.name,l)}return e}var we={surfaceDetail:{gates:[]},stormClouds:{gates:["g.stormSky.x>0."]},precipitation:{gates:["mode>=4.5","mode<3.5","abs(mode-4.)<0.5"],replace:$("@vertex fn weatherVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{return driftingLeaf(id,i);}")},postExtras:{replace:$("fn pressDraw(sourceColor:vec3f,point:vec2f,uv:vec2f)->vec3f{return sourceColor;}"),gates:["g.prismSource.w>0.","g.flare.x+g.lensLight.x>0.","g.style.x==CONSOLE","g.style.x==7.","g.style.x==N64||g.style.x==GUILD","g.style.x==N64","g.style.x==1.","g.style.x==2.","g.style.x==FANTASY","g.style.x==GUILD","g.style.x==CONSOLE||g.style.x==N64","g.style.x==8.","g.demo.x>0.","g.demo.x==3.","g.julia.x>0.","fractalLevel>0.","damageLevel>0.","g.dive.x>0.","g.post.y>0.","g.soap.y+g.plasma.y+g.desktop.x+g.saver.y>0."]},stain:{gates:["stained()","stainedPool()"],replace:$("const stainedWater=false;")},lake:{gates:["atLake()"],replace:$("fn atLake()->bool{return false;}")},gorge:{gates:["inGorge()"],replace:$("fn inGorge()->bool{return false;}")},courses:{gates:["twoCourses"],replace:$("const twoCourses=false;")},regionalObjects:{gates:["hasRegionalObjects()"],replace:$("fn hasRegionalObjects()->bool{return false;}")},objects:{gates:["hasObjects()"],replace:$("fn hasObjects()->bool{return false;}")},slide:{gates:["bySlide()"],replace:$("fn bySlide()->bool{return false;}")},flooding:{gates:["flooding"]},drawing:{gates:["drawing"]},realSheet:{gates:["realFalls"]},surges:{gates:["surges"]},sky:{gates:["otherSkies()"]},spray:{gates:["otherSpray()"]},lighting:{gates:["otherLights()","threePointFilter()"],replace:$("fn warp(source:vec3f)->vec3f{return source;}")},water:{gates:["otherLiquids()","poolExtras()"],replace:$("fn dyeCoat(base:vec3f,world:vec2f,track:vec2f,span:f32,pool:bool,froth:f32)->vec4f{return vec4f(base,1.);}","fn dosed()->bool{return false;}","fn stirred(st:vec2f)->Phases{return Phases(vec4f(1.,0.,0.,0.),0.);}","fn phaseCount(w:vec4f)->i32{return 1;}","fn phaseMaterial(i:i32)->vec4f{return vec4f(g.tint.rgb,0.);}","fn phaseShare(id:f32,w:vec4f)->f32{return select(0.,1.,id==0.);}","fn syrupWeight(w:vec4f)->f32{return 0.;}")}},N=new WeakMap;function S(t,e){let a=1;for(;e<t.length;e++){let l=t.charAt(e);if("({[".includes(l))a++;else if(")}]".includes(l)&&--a===0)return e+1}throw Error("Unclosed shader block")}function B(t,e){for(;t.startsWith("(")&&S(t,1)===t.length;)t=t.slice(1,-1);if(e.includes(t))return!0;if(!t.includes("&&"))return!1;let a=-1;for(let l=0;l<t.length;l++)if(t[l]==="("||t[l]==="[")l=S(t,l+1)-1;else{if(t.startsWith("||",l))return!1;a<0&&t.startsWith("&&",l)&&(a=l)}return a>0&&B(t.slice(0,a),e)}function Q(t,e){if(t==="postExtras"&&e.name!=="finish"&&e.name!=="pressDraw"||t==="precipitation"&&e.name!=="weatherVS"&&e.name!=="weatherFS")return e;let{gates:a,replace:l}=we[t],o=e.name&&l?.get(e.name);if(o)return o;if(!e.fn||!a.some(i=>e.text.includes(i)))return e;let s=N.get(e)??{};if(s[t])return s[t];let{text:n}=e,r=/\bif\b([^;{}]+)\{/g;for(let i=r.exec(n);i;i=r.exec(n)){let x=i[1]?.trim();if(!x||!B(x,a))continue;let v=S(n,r.lastIndex),f=n.slice(0,i.index),z=n.slice(v),k=/^\s*else\b/.exec(z),P=k?f:f.replace(/\belse\s*$/,"");n=P+z.slice(k?.[0].length??0),r.lastIndex=P.length}let m=n===e.text?e:b(n);return s[t]=m,N.set(e,s),m}var D=new WeakMap;function Ht(t,e){return U(t).map(a=>Q(e,a).text).join("")}var Et=(t,...e)=>D.get(t)?.(...e)??t;function ye(t){let e=t.flatMap(U);return{all:e,named:new Map(e.map(a=>[a.name,a]))}}var C=class{constructor(e,a,...l){this.device=e;this.label=a;this.files=l}device;label;modules=new Map;files;index;quickIndex;module(...e){return this.without([],...e)}without(e,...a){let l=[a.join(),...e].join(" without "),o=this.modules.get(l);if(!o){let s=this.reach(a,e),n=e.includes("surfaceDetail"),r=n?`Quick ${this.label}`:this.label;o=(n?A(this.device,s):void 0)??this.device.createShaderModule({label:r,code:s}),this.modules.set(l,o),e.length&&D.set(o,(...m)=>this.without(e.filter(i=>!m.includes(i)),...a))}return o}reach(e,a){let l=a.includes("surfaceDetail"),o=l?"quickIndex":"index";this[o]??=ye(l?[...this.files,H]:this.files);let{all:s,named:n}=this[o],r=new Map,m=i=>{if(!i||r.has(i))return;let x=a.reduce((v,f)=>Q(f,v),i);r.set(i,x.text);for(let v of x.uses){let f=n.get(v);f&&(!f.fn||x.calls.has(v))&&m(f)}};for(let i of e){if(!n.has(i))throw Error(`${this.label} has no ${i}`);m(n.get(i))}for(let i of s)i.name||m(i);return s.map(i=>r.get(i)).join("")}};var Ct=`
fn maskLine(d:f32,r:f32,aa:f32)->f32{return(1.-smoothstep(max(0.,r-aa),r+aa,abs(d)))*min(1.,2.*r/(r+aa));}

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


let uv=vec2f(x+.613*q.z,y-.28*q.z);
let tilt=vec2f(.49*x-.71*q.z,.37*x+y+.36*q.z);
let stone=fbm(uv*1.76);
let grain=noise(tilt*8.5+stone*1.6);
let pores=mix(.5,noise(uv*31.+tilt.yx*4.1),detail);
let grainEdge=vec2f(noise(tilt*8.5+stone*1.6+vec2f(.43,0.)),noise(tilt*8.5+stone*1.6+vec2f(0.,.43)),)-grain;
let chips=smoothstep(.53,.72,.37*stone+.41*grain+.26*pores);
let face=smoothstep(-.37,.72,q.z);
let front=smoothstep(-.5,.31,y)*face;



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
let bump=vec3f(-.41*furrow,0.,0.)+vec3f(grainEdge,.47*grainEdge.x-.71*grainEdge.y)*(.084+.23*chips)*age*detail;
return FoundrySurface(max(vec3f(.003),color),normalize(n+bump),rough,.014,glow);
}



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
}else if(finish>221.5&&finish<224.5){
let iris=smoothstep(.318,.522,finish-222.);
let pupil=smoothstep(1.29,1.52,finish-222.);
let shell=vec3f(.95,.877,.692)*mix(.1,1.,smoothstep(221.65,222.,finish));
color=mix(shell,accent*(.57+.48*fleck),iris);
color=mix(color,accent*(.29+.4*fleck),armor);
color=mix(color,vec3f(.007,.004,.006),pupil*(1.-.84*armor));
glow=accent*g.carving.w*mix(iris*(1.-pupil),.58+.86*iris,armor);
rough=.16+.085*armor;
}else if(finish>=224.5&&finish<225.5){
let neck=smoothstep(.204,.452,finish-225.);
let chisel=vec2f(q.x/g.maskOrigin.w*.96+q.z*.63,q.y)*vec2f(34.,3.2);
let streak=mix(noise(chisel+vein*.73),.5,smoothstep(.012,.055,footprint));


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
`;var Bt=`
fn contaminated(id:f32,tint:vec3f,base:vec3f,coarse:f32,fine:f32,edge:f32)->vec3f{
let foam=sat(edge*g.sludge.x);
if(id==13.){
let settled=tint*(.18+.67*coarse+.36*fine);
let raft=vec3f(.362,.284,.133)*(.52+.53*fine);
return mix(mix(base,settled,g.sludge.w*.92),raft,foam);
}
let pulse=1.-g.fluorescence.z*(.5-.5*cos(g.eye.w*2.*PI*g.fluorescence.w));
let fleck=g.fluorescence.y*(1.-smoothstep(.014,.091,abs(fine*.45+coarse*.55-.61)));
let acid=tint*(.13+.33*coarse+.14*fine)+vec3f(.061,.17,.014)*foam;
return mix(base,acid,.79)+(tint*.76+vec3f(.067,.018,.002))*pulse*g.fluorescence.x*(.17+.38*coarse+fleck*(.21+.89*foam));
}
`;export{ae as a,We as b,Ct as c,Ce as d,Ue as e,Be as f,Qe as g,De as h,Ve as i,Bt as j,qt as k,ue as l,Xt as m,_t as n,Tt as o,y as p,Rt as q,V as r,ze as s,ke as t,p as u,d as v,h as w,J as x,ee as y,qe as z,Xe as A,je as B,Fe as C,Ie as D,Me as E,Le as F,Ze as G,Ge as H,et as I,jt as J,Ft as K,R as L,tt as M,at as N,w as O,bt as P,zt as Q,kt as R,Ht as S,Et as T,C as U};
