// Coherent moving folds in a normalized falling coordinate. The normal
// acceleration stretches them into long streaks near the bottom. Displace
// before space warping so the reflected sheet follows the original.
fn currentFold(u:f32,t:f32,progress:f32,layer:f32,seed:f32)->vec3f{
 let xy=vec2f((u+seed)*4.13,progress*5.36+layer*1.76)/g.breakupFlow.w;
 let bulge=noise(xy+vec2f(0.,1.73))-.5;
 let trough=noise(vec2f(xy.y,xy.x)*vec2f(1.24,2.79)+2.4*bulge)-.5;
 let roll=sin(6.28*(xy.x*.29+bulge*.28)+xy.y*1.3)*.43;
 let toe=smoothstep(.25,.95,t);
 let choppy=(g.breakup.y*bulge+g.breakupFlow.x*roll*.47)*toe;
 let edge=(.7+1.81*abs(u))*trough*toe*g.breakup.z;
 let brink=g.brinkLight.x*(1.-smoothstep(.08,.36,t));
 let up=mix(.18*trough,.41*bulge,.42);
 return vec3f(.18*choppy+.21*edge,up*brink+.16*choppy,.37*choppy+.27*edge+.21*brink*trough);
}

// Snell refraction of the image behind the clear head. Distance through
// the sheet is bounded near grazing angles, then Beer attenuation takes
// over. Fade near the viewport edges where the off-screen scene is unknown.
fn transmittedSheet(p:vec3f,v:vec3f,n:vec3f,thickness:f32,fallback:vec3f)->vec3f {
 if(g.brinkLight.z<=0.||g.detail.z>0.){return fallback;}
 let rayIn=refract(-v,select(n,-n,dot(n,v)<0.),1./max(1.001,g.fluid.w));
 let distance=thickness/max(.26,abs(dot(n,rayIn)));
 let screen=project(p+rayIn*distance*g.brinkLight.z);
 let edge=min(screen,1.-screen);
 let inside=smoothstep(.001,.029,min(edge.x,edge.y));
 let bg=textureSampleLevel(backdrop,linear,clamp(screen,vec2f(.001),vec2f(.999)),0.).rgb;
 let absorption=exp(-distance*g.tint.w*max(vec3f(.02),1.06-g.tint.rgb));
 return mix(fallback,bg*absorption+g.tint.rgb*(1.-absorption),inside);
}
struct Cataract {color:vec3f,coverage:f32}
fn cataract(v:Ribbon,view:vec3f,old:vec3f,uv:vec2f,footprint:f32,visibility:f32,clump:f32,air:f32,entrained:f32)->Cataract{
 let down=v.coords.z;
 let upper=1.-smoothstep(.01,.64,down);
 let falling=smoothstep(.24,.93,down);
 let spray=g.cascade.w*min(1.3,g.fallMotion.y)*(1.-g.ice.x);
 let face=vec2f(uv.x*.51,uv.y*3.84)/g.breakupFlow.w;
 let turbulence=flowNoise(face+vec2f(clump,2.31*clump))-.5;
 let twist=g.breakupFlow.x*turbulence*(.34+1.73*down);
 let pocket=flowNoise(face*vec2f(.86,1.54)+vec2f(twist,twist*.57));
 let filament=thread((face+vec2f(twist,pocket*.33))*vec2f(11.36,2.41),footprint*4.83);
 let granules=thread((face+pocket*.53)*vec2f(26.,12.),footprint*14.);
 let bulge=.52*pocket+.28*filament+.2*clump;
 let flume=(bulge-.5)*g.breakup.y;
 let profile=(.43-filament)*g.breakup.w+.36*flume;
 // A rippling, cylindrical face follows the bend of the ballistic arc.
 let side=(filament-.5)*.67+(clump-.5)*.51+twist*.47;
 let n=normalize(vec3f(side,.16+upper*upper+.28*turbulence, .39+down+.24*upper*bulge));
 let fres=schlick(pow((g.fluid.w-1.)/(g.fluid.w+1.),2.),sat(abs(dot(n,view))));
 let glint=ggx(n,view,.105+.21*entrained,.027)*lightColor()*visibility;
 let reflected=environment(reflect(-view,n),.092+.27*entrained);
 let d=g.breakup.x*max(.17,1.26+1.18*flume-down*.96);
 let base=mix(g.tint.rgb*skyTint()*.28,old,.49);
 var color=old;
 if(upper>.001){
    let clear=transmittedSheet(v.world,view,n,d,base);
    let strength=sat(upper*g.brinkLight.y*(1.04-air*.75));
    color=mix(color,mix(clear,reflected,fres),strength);
 }
 color+=g.brinkLight.w*(.65*min(glint,vec3f(1.18))+.4*fres*reflected)*(.22+upper*.78);
 let path=smoothstep(.19,.79,bulge);
 let airLight=lightColor()*pow(sat(dot(-view,g.sun.xyz)),6.)*visibility;
 let rim=g.breakupFlow.z*(.08+down*.15)*path*(1.-air*.77);
 color+=rim*(airLight+.34*skyTint())*g.whitewater.x;
 let fold=clamp(1.+(1.68*flume-.72*profile+.41*g.breakup.w*(granules-.5))*(.51+falling),.28,1.61);
 let hollow=g.breakupFlow.y*(1.-smoothstep(.19,.51,pocket))*.63;
 color*=max(.18,fold*(1.-hollow));
 let fringe=smoothstep(.27,.49,abs(v.coords.x));
 let rip=smoothstep(.18,.52,bulge+.35*(granules-.5));
 let coverage=mix(1.,rip,sat((.24+fringe)*falling*g.breakup.z*spray));
 return Cataract(color,coverage);
}
