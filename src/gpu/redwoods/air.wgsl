// Fog that hangs between the redwoods, and the sun that comes through it.
// Each view has a grid of its own, as the mist of the falls has. It is a
// function of place, settings and scene time, so pause and Photo repeat it.
const RED_AIR_NEAR=.5;
const RED_AIR_FAR=130.;
@group(1) @binding(0) var redAirOut:texture_storage_3d<rgba16float,write>;
@group(1) @binding(1) var redBillows:texture_3d<f32>;
@group(1) @binding(2) var redRepeat:sampler;

fn redAirSlice(s:f32)->f32{return RED_AIR_NEAR*pow(RED_AIR_FAR/RED_AIR_NEAR,s);}
// Fog in a metre of air: a thin sheet on the water, clear air between the
// trunks, and banks that drift through the crowns.
fn redFog(p:vec3f)->f32{
  let t=g.eye.w*g.breeze.x*g.cycle.x;
  let drift=vec3f(cos(g.breeze.y),.02,sin(g.breeze.y))*t*(.22+.4*abs(g.physics.y));
  let slow=textureSampleLevel(redBillows,redRepeat,(p-drift)*vec3f(.016,.043,.016),0.);
  let quick=textureSampleLevel(redBillows,redRepeat,(p-1.6*drift)*vec3f(.047,.093,.047)+.13*slow.zwz,0.);
  let y=max(0.,p.y-poolStage());
  let crowns=smoothstep(14.,46.,y)*(1.-smoothstep(78.,118.,y));
  let sheet=exp(-y/2.4);
  let bank=smoothstep(.28,.82,.62*slow.x+.38*quick.x);
  return g.redwoods.y*(.34+.55*crowns+.5*sheet+(.95+.6*crowns)*bank);
}
// The nearest trunks stand in clearer air, so that their bark still shows.
fn redOpening(metres:f32)->f32{return mix(.22,1.,smoothstep(3.,30.,metres));}
// Sun and sky that fog at a place sends toward the eye. u is the cosine
// between the line of sight and the sun.
fn redGlow(p:vec3f,u:f32,sun:f32)->vec3f{
  let q=1.25-u;
  let beam=lightColor()*(.034+.026/(q*sqrt(q)))*sun;
  // Under the crowns the sky is mostly wood. It opens on the way up, so the
  // fog is dark at the feet of the trees and pale between their tops.
  let up=smoothstep(2.,64.,p.y-poolStage());
  let shut=g.redwoods.x*(1.-up);
  let sky=skyTint()*mix(.30,.085,shut)*(.33+.67*g.ambient.x);
  return sky+vec3f(.010,.014,.007)*shut+lightColor()*.007*(1.+.8*up)+beam;
}
fn redAirSun(p:vec3f,pace:f32)->f32{
  if(g.detail.w==0.){return 1.;}
  let gaps=canopyGaps(p,pace);
  if(gaps<.02){return 0.;}
  return gaps*castShadow(p)*redFarShade(p);
}
@compute @workgroup_size(8,8,1)
fn redAirMarch(@builtin(global_invocation_id) id:vec3u){
  let dims=textureDimensions(redAirOut);
  let dir=mistRay((vec2f(id.xy)+.5)/vec2f(dims.xy));
  let seen=length(dir);
  let line=normalize(dir)*vec3f(1.,1.-2.*g.detail.z,1.);
  let u=dot(line,g.sun.xyz);
  let count=f32(dims.z);
  let looks=select(1,2,dims.z>40u);
  // Metres that one look moves across the sun's rays.
  let across=length(cross(line,g.sun.xyz))*seen/f32(looks);
  var light=vec3f(0.);
  var clear=1.;
  var a=0.;
  for(var k=0u;k<dims.z;k++){
    let b=redAirSlice(f32(k+1u)/count);
    if(clear>.004){
      let p=scenePoint(g.eye.xyz+dir*(.5*(a+b)));
      var sun=0.;
      for(var i=0;i<looks;i++){
        let s=(f32(i)+.5)/f32(looks);
        sun+=redAirSun(scenePoint(g.eye.xyz+dir*mix(a,b,s)),across*(b-a));
      }
      let through=exp(-redFog(p)*redOpening(.5*seen*(a+b))*seen*(b-a));
      light+=clear*(1.-through)*redGlow(p,u,sun/f32(looks));
      clear*=through;
    }
    textureStore(redAirOut,vec3u(id.xy,k),vec4f(light,clear));
    a=b;
  }
}
struct RedAirView { @builtin(position) pos:vec4f, @location(0) uv:vec2f }
@vertex fn redAirVS(@builtin(vertex_index) i:u32)->RedAirView{
  let c=vec2f(f32((i<<1u)&2u),f32(i&2u));
  return RedAirView(vec4f(c*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),c);
}
@fragment fn redAirFS(v:RedAirView)->ZonePixel{
  let dir=mistRay(v.uv);
  let w=mistBehind(v.pos.xy,dir);
  let air=mistSample(v.uv,sat(log(max(1.,w/RED_AIR_NEAR))/log(RED_AIR_FAR/RED_AIR_NEAR)));
  let cover=1.-air.a;
  return gradeSample(vec4f(air.rgb/max(.0001,cover),cover),Z_PLANTS,g.eye.y+dir.y*w,0.,1.,v.pos.xy);
}
