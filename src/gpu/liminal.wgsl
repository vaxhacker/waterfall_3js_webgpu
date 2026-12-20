// Light and geometry use the same cell centers. The brightest contribution
// follows the nearest point on the tube, not a point at its center.
fn hallTint(angle:f32,purity:f32)->vec3f{
 let dye=.5+.5*cos(angle+vec3f(0.,-2.0944,2.0944));
 return mix(vec3f(1.),dye*dye,purity);
}
fn ballastLevel(p:vec3f)->f32{
 let index=floor((p.z+3.26)/g.hall.z);
 let side=select(-43.,19.,p.x>-.72);
 let key=hash(216.3+index*3.41+side);
 let dip=sin(g.eye.w*g.ballast.y*6.283+key*4.13);
 return step(g.tubes.w,key)*g.tubes.x*(1.-g.ballast.x*(.55+.45*dip));
}
fn hallSpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 if(g.hall.x<.5||g.tubes.x==0.){return vec3f(0.);}
 let zc=clamp(floor((p.z+3.26)/g.hall.z),0.,g.hall.x-1.)*g.hall.z+g.hall.z*.5-3.26;
 let signX=select(-1.,1.,p.x>-.72);
 let pos=vec3f(-.72+g.hall.y*signX,g.hall.w-.73,zc);
 let dest=pos+vec3f(0.,0.,clamp(p.z-zc,-g.hall.z*.24,g.hall.z*.24));
 let toLamp=dest-p;
 let distance2=dot(toLamp,toLamp);
 let dir=toLamp*inverseSqrt(max(.001,distance2));
 let nl=sat(dot(dir,n));
 let bounce=.23+.37*sat(n.y);
 let spec=pow(sat(dot(reflect(-v,n),dir)),mix(96.,5.,rough))*(1.-rough);
 let diffuse=c*(nl*1.32+bounce)+spec*.86;
 return hallTint(g.tubes.y,g.tubes.z)*ballastLevel(pos)*diffuse*6.4/(distance2+2.1);
}
fn hallMaterial(p:vec3f,n:vec3f,v:vec3f,finish:i32,px:f32)->FoundrySurface{
 let tint=hallTint(g.ceramic.z,g.ceramic.w);
 let bulb=hallTint(g.tubes.y,g.tubes.z);
 let dry=1.-smoothstep(.0,.54,p.y);
 if(finish==104){
   let strip=ballastLevel(p);
   return FoundrySurface(vec3f(.34),n,.23,.2,bulb*strip*4.71);
 }
 if(finish==105){
    let side=select(-1.,1.,p.x>-.72);
    let dx=side*(p.x+.72)-(g.hall.y-1.12);
    let dy=p.y-g.hall.w+1.24;
    let line=abs(dy)<.032&&abs(dx)<.39;
    let arrow=abs(abs(dy)-.37+dx)<.047&&dx>.224;
    let color=select(vec3f(.003,.22,.106),vec3f(.79,.98,.89),line||arrow);
    return FoundrySurface(color,n,.19,.1,color*g.ballast.w);
 }
 if(finish==102||finish==103){
    return FoundrySurface(select(vec3f(.18,.214,.208),vec3f(.041,.047,.04),finish==103),n,.195,.82,vec3f(0.));
 }
 if(finish==110||finish==111){
    let level=select(.84,1.86,finish==110)*ballastLevel(p);
    return FoundrySurface(vec3f(.29),n,.21,.13,bulb*level);
 }
 if(finish==112){
    let veins=noise(vec2f(dot(p.xy,vec2f(19.,31.)),p.z*.92));
    return FoundrySurface(tint*vec3f(.37,.162,.052)*(.67+.42*veins),n,.33,.06,vec3f(0.));
 }
 if(finish==113){
    let brush=.76+.25*noise(p.xy*vec2f(2.,73.));
    let glow=bulb*ballastLevel(p)*.024*pow(1.-sat(dot(n,v)),2.);
    return FoundrySurface(tint*brush*.029,n,.34,.46,glow);
 }
 let side=abs(n.x)>abs(n.z);
 let floorFace=abs(n.y)>.84;
 let u=select(select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),side),vec3f(1.,0.,0.),floorFace);
 let b=select(vec3f(0.,1.,0.),vec3f(0.,0.,1.),floorFace);
 let uv=vec2f(dot(p,u),dot(p,b));
 let pitch=select(g.ceramic.x,1.16,finish==101);
 let point=uv/pitch;
 let local=fract(point)-.5;
 let delta=.5-abs(local);
 let width=clamp(px/pitch,.002,.85);
 let edge=min(delta.x,delta.y);
 let aa=1.-smoothstep(.13,.44,width);
 let mortar=select(g.ceramic.y,.009,finish==101);
 let face=mix(1.-2.*mortar,smoothstep(mortar*.5-width*.52,mortar*.5+width*.52,edge),aa);
 let line=exp(-abs(delta-mortar*.66)*39.)*aa;
 let bevel=sign(local)*line*.19;
 let tileSeed=noise(floor(point)*2.61);
 let wear=fbm(uv*vec2f(4.3,1.6));
 let dirt=g.glaze.x*sat(.27+dry*.7+.4*wear-.44*face);
 let grain=aa*noise(uv*108.);
 let stripe=1.-smoothstep(.41,.56,abs(floor(point.y)-floor((1.43+g.glaze.w)/pitch)));
 let band=select(stripe*g.glaze.z,0.,floorFace||finish==101);
 let porcelain=tint*(.71-.35*band)*(.85+.19*tileSeed+.048*grain);
 var color=mix(vec3f(.164,.166,.135),porcelain,face);
 if(finish==101){color=vec3f(.32,.34,.31)*(.5+.32*wear+.17*face+.15*tileSeed);}
 if(finish==107){color=tint*.26;}
 if(finish==106){color=vec3f(.76,.49,.094);}
 // A fluted dark ceramic backing reads through the transparent upper
 // sheet. Reduce the grooves to their mean as they become subpixel.
 if(finish==108){
    let streak=noise(uv*vec2f(12.,.57));
    let groove=cos(uv.x*53.)*(1.-smoothstep(.015,.084,px));
    color*=.107+.065*groove+.084*streak;
 }
 if(finish==109){color*=.38;}
 color*=1.-dirt*vec3f(.61,.54,.74);
 let norm=normalize(n+u*bevel.x+b*bevel.y);
 let gloss=g.glaze.y*face*(1.-.41*dirt);
 let rough=select(mix(.61,.132,gloss),.68,finish==101);
 let graz=schlick(.04,sat(dot(v,norm)));
 var sheen=bulb*g.tubes.x*gloss*(.068+.13*graz);
 if(finish==108){
   let wash=exp(-abs(p.y-6.128)*3.32);
   sheen=bulb*g.tubes.x*gloss*(.008+.11*wash+.015*graz);
 }
 if(finish==109){
   let bay=fract((-p.z-3.26)/g.hall.z);
   let wash=exp(-abs(bay-.36)*g.hall.z*1.64)*smoothstep(.17,3.,p.y-g.glaze.w);
   sheen=bulb*ballastLevel(p)*color*(.064+1.87*wash);
 }
 return FoundrySurface(color,norm,rough,.085*gloss,sheen);
}
