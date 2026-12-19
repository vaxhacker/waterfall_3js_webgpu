// Fixed angular-size stars. Horizon fade is computed on the source
// radius so grazing companions set gradually over a full disc.
fn companionSky(dir:vec3f)->vec3f {
 var sum=vec3f(0.);
 if(g.stars[0].w+g.stars[3].w==0.){return sum;}
 for(var i=0u;i<6u;i+=3u){
    let light=g.stars[i];
    if(light.w==0.){continue;}
    let tint=g.stars[i+1u];
    let radius=2.*sin(.5*tint.w);
    let r=length(dir-light.xyz)/radius;
    let aa=max(.006,1.36/(g.screen.y*radius));
    let limb=.41+.59*sqrt(sat(1.-r*r));
    let sun=limb*4.65*(1.-smoothstep(1.-aa,1.+aa,r));
    let halo=g.stars[i+2u].x;
    let corona=halo*(1.26*exp(-max(0.,r-1.)*3.1)+.61*exp(-r/(1.+halo*.94)));
    sum+=tint.rgb*light.w*(sun+corona)*smoothstep(-.08,.02,dir.y);
 }
 return sum;
}
fn companionSpill(n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 var sum=vec3f(0.);
 if(g.stars[0].w+g.stars[3].w==0.){return sum;}
 for(var i=0u;i<6u;i+=3u){
    let light=g.stars[i];
    if(light.w==0.){continue;}
    let tint=g.stars[i+1u];
    let power=light.w*g.stars[i+2u].y*smoothstep(-tint.w,tint.w,light.y);
    let nl=sat(dot(n,light.xyz));
    let spread=max(.026,rough*rough+tint.w*.63);
    let highlight=sat(dot(reflect(-v,n),light.xyz));
    let spec=(1.-rough)*pow(highlight,clamp(2./(spread*spread),2.,2048.))*.48/(.15+spread);
    sum+=power*tint.rgb*(c*.87*nl+vec3f(spec));
 }
 return sum;
}
