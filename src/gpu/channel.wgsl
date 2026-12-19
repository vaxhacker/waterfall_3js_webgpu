// Shared by the landscape, its shadow and the falling sheet. Distance d is
// measured upstream in metres, starting at the row that rolls over the sill.
const BRINK = vec3f(-.72,6.48,-3.26);
// Offset neighbouring shoals across the bed. The same relief controls the
// gravel, the standing waves and the white water just downstream of them.
fn riffle(d:f32,u:f32)->f32{
 let ledge=sin(4.6*u+d*.67);
 let bar=cos(5.1*u-d*1.32);
 let across=d+.48*ledge+u*.65+.24*bar;
 let peak=max(0.,cos(across*2.23+.73*sin(d*.89-2.7*u)));
 let shoal=smoothstep(-.69,.58,bar*.67+sin(8.7*u+d*.96)*.51);
 return g.streamBed.y*peak*peak*mix(.08,1.,shoal)*smoothstep(.66,2.24,d);
}
fn channelSection(d:f32)->vec3f {
  let span=g.channel.x;
  let u=min(1.,d/span);
  let head=smoothstep(.71,1.,u);
  let bend=g.inlet.w*min(1.,span/12.)*(sin(5.*u)*smoothstep(.0,.3,u)-.41*head);
  let widen=smoothstep(0.,min(4.5,span*.51),d);
  let width=mix(3.9*g.cascade.y,g.inlet.x*(1.+.052*sin(d*1.45)+.033*sin(d*2.7)),widen);
  let rise=g.streamBed.x*d+.11*smoothstep(0.,1.35,d);
  return vec3f(BRINK.x+bend,width*(.5-.21*head),BRINK.y+rise);
}
fn sillZ(x:f32,d:f32)->f32 {
  return BRINK.z-d+(.115*sin(x*2.11)+.053*sin(x*5.18))*(1.-smoothstep(0.,1.45,d));
}

// The reference channel has a 3 m half-width. Move each bank, its boulders
// and vegetation together so a live bend or width edit never opens a seam.
fn riverBank(p:vec3f)->vec3f {
  let d=max(0.,BRINK.z-p.z);
  let section=channelSection(d);
  let r=abs(p.x-BRINK.x);
  let edge=r-3.;
  let margin=smoothstep(5.,15.,edge);
  let x=mix(section.x+sign(p.x-BRINK.x)*(section.y*min(1.,r/3.)+max(edge,0.)),p.x,margin);
  let bed=mix(.18,g.inlet.y,smoothstep(0.,2.9,d));
  let rift=sin(p.z*2.13+x)*.06+.065*sin(x*1.74-p.z*.7);
  let toe=smoothstep(-.82,-.055,edge+rift);
  let bottom=mix(-bed*(1.-.68*riffle(d,(p.x-BRINK.x)/3.)),.22+rift,toe);
  let shelf=mix(bottom,.8+rift,smoothstep(-.08,1.6,edge));
  let spring=d+min(1.,g.channel.x*.07)*(.55+.33*sin(2.2*x)+.19*sin(4.1*x));
  let source=smoothstep(g.channel.x-1.19,g.channel.x-.16,spring);
  let hill=1.06+.29*sin(x*1.74)+.44*cos(p.z+x*.91);
  let height=mix(shelf,max(shelf,hill),source);
  let y=section.z+height+p.y-BRINK.y;
  return vec3f(x,y,sillZ(x,d)+max(0.,p.z-BRINK.z));
}
