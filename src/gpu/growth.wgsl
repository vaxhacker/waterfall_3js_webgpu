// Attach a shoot to the support used by the terrain, shadow and mirror passes.
// The material fraction is constant across a shoot, the join across a leaf.
fn creeperPoint(v:Geometry,kind:f32)->vec3f {
  let priority=fract(v.kind.x);
  let hanging=v.kind.y>=4.;
  let building=(u32(v.kind.y)&2u)!=0u;
  let reach=select(g.hypha.w,g.climb.x,hanging)*select(g.support.y,g.support.x,building);
  let joint=fract(v.kind.y);
  if(priority>reach || (kind==15. && hash(priority*532.+joint*327.)>g.ivy.y)){
    return vec3f(0.,-80.,0.);
  }
  let stage=min(g.climb.y,plantProgress(v.n,priority*782.));
  let growth=smoothstep(max(0.,joint-.065),joint,stage);
  let opening=smoothstep(joint,min(1.,joint+.05),stage);
  let extent=select(growth,g.climb.z*opening,kind>=14.);
  if(extent==0.){return vec3f(0.,-80.,0.);}
  let offset=(v.p-v.n)*extent;
  var p=v.n+offset;
  if(kind>=14.&&g.climb.w>0.){
    // Flex the tip about the petiole, leaving the root on the same triangle.
    let bend=windBend(v.n,sat(length(offset)*5.),priority*6.);
    p+=bend*g.climb.w*.21;
  }
  return warp(p);
}
fn leafPigment(angle:f32)->vec3f{
  let hue=.5+.5*cos(angle+vec3f(0.,-2.0944,2.0944));
  return hue*hue;
}
struct Colonies {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  glow:vec3f,
}
fn colonize(p:vec3f,n:vec3f,v:vec3f,wet:f32,footprint:f32,prop:bool,c:vec3f,rough:f32)->Colonies{
  var layer=Colonies(c,n,rough,vec3f(0.));
  let extra=select(max(0.,g.carpet.x-1.),g.carpet.x,prop);
  let cover=select(1.,g.lichens.w,prop);
  if(cover<=0. || g.season.x<=0. || extra+g.lichens.x+g.spores.x+g.spores.w==0.){return layer;}
  let uv=p.xy+vec2f(.53,.74)*p.z+vec2f(.4*p.y,-.13*p.x);
  let moisture=mix(.55,sat(.13+wet+.42*n.y-.18*dot(g.sun.xyz,n)),g.season.w);
  // Turbulent, regularly scoured spillways do not carry a continuous carpet.
  let underFall=smoothstep(1.55,3.15,abs(p.x))+smoothstep(5.92,6.64,p.y)+smoothstep(.85,3.1,abs(p.z+3.4));
  let sheltered=mix(.065,1.,sat(underFall));
  let coat=cover*sheltered*smoothstep(-.14,.32,p.y)*plantProgress(p,2.38);
  let clump=fbm(uv/g.carpet.y);
  let grit=textureSampleLevel(grain,linear,uv*.123,0.).rgb;
  let small=1.-smoothstep(.004,.054,footprint);
  let rim=pow(1.-sat(dot(n,v)),3.);
  if(extra>0.){
    let cushion=coat*sat(extra*3.)*smoothstep(.72,.94,clump+.44*moisture+.19*n.y+.16*(grit.z-.5)+.36*(extra-.45));
    let pile=small*g.carpet.w;
    let velvet=vec3f(.024,.028,.008)+leafPigment(g.carpet.z)*(.115+.087*clump);
    layer.base=mix(layer.base,velvet*(.68+.36*clump+pile*(.76*(grit.y-.5)+rim*.73)),cushion);
    layer.normal=normalize(n+(grit-.5)*.74*pile*cushion);
    layer.rough=mix(rough,.84,cushion);
  }
  if(g.lichens.x>0.){
    let cell=uv/g.lichens.y;
    let stripe=fbm(cell+vec2f(clump,-clump)*2.);
    let cut=stripe+.19*clump+.083*(grit.x-.5)*small+.41*g.lichens.x-.92;
    let aa=.016+min(.19,footprint*.38/g.lichens.y);
    let cap=coat*smoothstep(-aa,aa,cut)*sat(g.lichens.x*4.);
    let chalk=1.-smoothstep(.0,aa+.024,abs(cut));
    let pigment=leafPigment(g.lichens.z)*.35+.027;
    layer.base=mix(layer.base,pigment*(.51+.41*stripe+.36*small*(grit.g-.5))+.11*chalk,cap);
    layer.rough=mix(layer.rough,.89,cap);
  }
  if(g.spores.x>0.){
    let spores=fbm(uv*5.43-clump*.85)+.31*moisture+.22*small*(grit.r-.5);
    let stain=coat*smoothstep(.89,1.1,spores+.47*g.spores.x)*sat(4.*g.spores.x);
    let fuzz=g.spores.z*(.085*rim+.052*small*grit.y);
    layer.base=mix(layer.base,layer.base*.12+(.027+fuzz)*leafPigment(g.spores.y),stain);
    layer.rough=mix(layer.rough,.73,stain);
  }
  if(g.spores.w>0.){
    let field=uv/g.hypha.x;
    let warp=field+vec2f(clump,.5*noise(field*.44))*1.86;
    let branch=abs(fbm(warp)-.5);
    let filaments=abs(noise(warp*3.6)+.48*branch-.58);
    let band=clamp(footprint/g.hypha.x,.001,.22);
    let vein=(1.-smoothstep(.002,.017+band,branch))*.017/(.017+band);
    let fiber=(1.-smoothstep(.006,.043+band*2.,filaments))*(1.-smoothstep(.022,.113,branch))*.043/(.043+band*2.);
    let mycelium=coat*sat(3.*g.spores.w)*sat(vein+.8*fiber)*smoothstep(.45,.7,clump+.14*moisture+.56*(g.spores.w-.59));
    let glow=leafPigment(g.hypha.z);
    layer.base=mix(layer.base,vec3f(.38,.32,.23)+glow*.23,mycelium);
    layer.glow=glow*g.hypha.y*mycelium*(.28+.46*grit.z);
  }
  return layer;
}
