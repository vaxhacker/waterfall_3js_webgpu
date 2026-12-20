// Conductor Fresnel from the complex IOR. The material uses one measured
// wavelength as a neutral approximation. Both polarizations tend to 1
// at grazing incidence. There is no transmitted bed under pure metal.
fn metalPower(cosine:f32)->f32 {
 let c=sat(abs(cosine));
 let sin2=1.-c*c;
 let eta=g.fluid.w;
 let k=g.quicksilver.x;
 let u=eta*eta-k*k-sin2;
 let ab=sqrt(u*u+4.*eta*eta*k*k);
 let x=2.*c*sqrt(max(0.,(ab+u)*.5));
 let y=ab+c*c;
 let z=c*c*ab+sin2*sin2;
 return sat(.5*(y-x)/(y+x)*(1.+(z-x*sin2)/(z+x*sin2)));
}
fn silverLight(n:vec3f,v:vec3f,rough:f32,radiance:vec3f,visibility:f32)->vec3f{
 let surf=select(-n,n,dot(n,v)>0.);
 let f=metalPower(dot(surf,v));
 let lit=ggx(surf,v,max(.056,rough),metalPower(1.))*lightColor()*visibility;
 return g.quicksilver.z*(radiance*f+min(vec3f(14.),lit));
}
fn silverBead(n:vec3f,v:vec3f,visibility:f32)->vec3f{
 let rough=g.quicksilver.y;
 return silverLight(n,v,rough,environment(reflect(-v,n),rough),visibility);
}

// The bow is evaluated on individual airborne droplets. A reflected
// light cone intersects the eye only along a narrow band. cos(a+d) ≈
// cos(a) − sin(a) d avoids acos for each sampled fragment.
fn bowLobe(mu:f32,axis:vec3f)->vec3f {
 let width=g.bowTrim.x*sqrt(max(vec3f(.001),1.-axis*axis));
 let d=(mu-axis)/width;
 return exp(-.5*d*d);
}
fn bowPair(mu:f32)->vec3f{
 let one=bowLobe(mu,g.bowOne.xyz);
 let d=(mu-g.bowTwo.xyz)/(g.prismAir.z*g.bowTrim.x*sqrt(max(vec3f(.001),1.-g.bowTwo.xyz*g.bowTwo.xyz)));
 let two=exp(-.5*d*d);
 return one+g.bowTwo.w*two;
}
fn spraySpectrum(view:vec3f,visibility:f32)->vec3f{
 let gain=g.bowOne.w*openWater();
 if(gain<=.0001){return vec3f(0.);}
 let sun=solarColor()*g.droplet.w*visibility*smoothstep(0.,.1,g.sun.y);
 var l=sun*bowPair(dot(view,g.prismSource.xyz))*.42;
 if(g.bowTrim.y>0.&&g.bounce.x>0.&&g.moon.z>0.){
   let moon=vec3f(sin(g.moon.y)*cos(g.moon.z),sin(g.moon.z),-cos(g.moon.y)*cos(g.moon.z));
   let arc=bowPair(dot(view,moon));
   // Preserve a faint color separation in low light.
   let tint=mix(vec3f(dot(arc,vec3f(.21,.71,.08))),arc,.52);
   l+=tint*vec3f(.69,.81,1.)*g.bounce.x*g.bowTrim.y;
 }
 return l*gain;
}

// A sphere of radius r subtends sin²(a) = r² / distance². Approximate its
// filtered solid angle at the mirror direction and conserve its energy as
// the material roughens. Use the actual lamp positions, cones and colors.
fn fixtureReflection(p:vec3f,ray:vec3f,rough:f32)->vec3f{
 var sum=vec3f(0.);
 for(var j=0u;j<3u;j++){
   let src=g.lamps[j*3u];
   if(src.w<=0.){continue;}
   let aim=g.lamps[j*3u+1u];
   let style=g.lamps[j*3u+2u];
   let diff=src.xyz-p;
   let d2=max(.0001,dot(diff,diff));
   let l=diff*inverseSqrt(d2);
   let cone=select(smoothstep(aim.w,aim.w+(1.-aim.w)*style.w,dot(aim.xyz,-l)),1.,aim.w<-.99999);
   let tint=mix(vec3f(1.),.5+.5*cos(style.x+vec3f(0.,-2.0944,2.0944)),style.y);
   let r2=style.z*style.z;
   let sigma2=sat(r2/d2)+rough*rough*.93;
   let energy=min(32.,src.w/max(.0001,d2*sigma2));
   let halfWidth=.5*sigma2;
   let response=1.-smoothstep(.42*halfWidth,1.46*halfWidth,1.-dot(ray,l));
   sum+=tint*cone*energy*response;
 }
 return sum;
}
