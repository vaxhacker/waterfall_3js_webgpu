// A Truchet tiling connects the two available elbow orientations at
// matching tangents. Each pipe has a cylindrical normal and a seam collar.
fn pipework(p:vec2f,t:f32,scene:vec3f)->vec3f{
  let pos=p*g.pipes.y+vec2f(.38,-.16)*t;
  let tile=floor(pos);
  let rnd=hash(dot(tile,vec2f(31.,331.)));
  var q=fract(pos);
  if(rnd>.5){q.x=1.-q.x;}
  let turn=dot(q,vec2f(1.))>1.;
  q=select(q,1.-q,turn);
  let r=length(q);
  let rim=min(q.x,q.y);
  let collar=1.-smoothstep(.046,.058,rim);
  let wall=g.pipes.z*(1.+.14*collar);
  let d=(r-.5)/wall;
  let aa=clamp(g.pipes.y/g.screen.y/wall,.001,.35);
  let radial=normalize(q+.00001)*d;
  let z=sqrt(sat(1.-d*d));
  let n=vec3f(radial,z);
  let u=dot(n,normalize(vec3f(.32,-.69,.64)));
  let detail=.62+.26*sin(rim*133.+4.*t);
  let reflection=sin(d*7.8+2.*radial.x+.7*t);
  let trim=mix(1.,detail,collar);
  let stripe=.5+.45*reflection+.12*cos(28.*d+.5*t);
  let enamel=terminalInk(g.oscillo.x+(rnd-.5)*g.oscillo.y*6.28);
  let metal=mix(enamel*.58+.038,enamel*.37+.69*vec3f(.81,.92,1.)*stripe,g.pipes.w);
  let surface=metal*(.09+1.18*sat(u)+.21*z)*trim+.93*pow(sat(u),46.)+.28*pow(1.-z,4.);
  let shade=scene*(1.-.42*exp(-abs(d)*1.4));
  return mix(scene,mix(shade,surface,1.-smoothstep(1.-aa,1.+aa,abs(d))),g.pipes.x);
}
fn vectorRoad(p:vec2f,t:f32)->vec3f{
  let r=length(p);
  let z=-log(max(.002,r));
  let angle=(atan2(p.y,p.x+.00001)+g.tunnel.w*z+t*.31)/6.283185;
  let ring=z*g.tunnel.y*.42+t*2.1;
  let strand=angle*g.tunnel.z;
  let line=abs(fract(vec2f(ring,strand))-.5);
  let px=vec2f(.42*g.tunnel.y,.16*g.tunnel.z*(1.+abs(g.tunnel.w)))/(max(.002,r)*g.screen.y);
  let core=1.-smoothstep(vec2f(0.),.024+px,line);
  let glow=exp(-13.*line);
  let motion=terminalInk(g.oscillo.x+g.oscillo.y*(2.1*z+.34*t));
  let falloff=smoothstep(.016,.16,r)*exp(-r*1.3);
  return g.tunnel.x*falloff*motion*dot((.026*core/(px+.023)+.24*glow),vec2f(1.46,.84));
}
fn waveform(p:vec2f,t:f32)->vec3f{
  var ink=vec3f(0.);
  for(var i=0;i<i32(g.ribbons.y);i++){
    let trail=f32(i)/g.ribbons.y;
    let phase=t*1.31-trail*g.ribbons.z*4.;
    let axis=p.x-.096*sin(phase);
    let y=.24*sin(5.1*axis+1.16*phase)+.086*sin(13.41*axis-phase*2.06)+.038*cos(18.5*axis+phase);
    let d=abs(p.y-y);
    let weight=(1.-smoothstep(.00076*g.ribbons.w,.0016*g.ribbons.w+1.4/g.screen.y,d))+.18*exp(-d*164./g.ribbons.w);
    let tint=terminalInk(g.oscillo.x+g.oscillo.y*(.58*t+trail*6.+axis*2.));
    ink+=g.ribbons.x*(1.-.72*trail)*weight*tint;
  }
  return ink;
}
fn glassTank(pos:vec2f,t:f32,base:vec3f)->vec3f{
  let lanes=g.tank.z;
  var scene=base;
  // Evaluate a single school per lane instead of looping over all fish.
  let s=pos/g.tank.y;
  let grid=s.y*lanes+.14*sin(s.x*4.3+t*.92);
  let row=floor(grid);
  let a=hash(row*11.4+67.);
  let f=select(-1.,1.,a>.52);
  let time=t*(.4+.54*a);
  let u=s.x*f*lanes*.47-time*.83-3.*a;
  let key=row*82.+floor(u);
  let cy=fract(grid)-.5;
  let q=vec2f((fract(u)-.5)*2.4,cy-.081*sin(13.*u+key));
  let color=terminalInk(g.oscillo.x+g.oscillo.y*6.28*hash(key));
  let tailPoint=q+vec2f(.3,.09*sin(time*21.+a*6.28));
  let tail=step(abs(tailPoint.x+.145),.125)*(1.-smoothstep(.17,.18,abs(tailPoint.y)*.91+(tailPoint.x+.26)*.48));
  let body=length(q*vec2f(2.57,4.83));
  let mask=1.-smoothstep(.964,1.,body);
  let stripe=smoothstep(.1,.22,cos(q.x*32.+q.y*q.y*14.));
  let pupil=1.-smoothstep(.016,.027,length(q-vec2f(.21,-.031)));
  let scales=mix(.44+.56*color,.023+color,.84*stripe);
  let surface=(.46+1.69*(.3-q.y))*scales*(1.18-body*.55)+.72*exp(-73.*abs(q.y+.1));
  scene=mix(scene,color*(.39+.18*sin(q.y*88.)),tail*.74);
  scene=mix(scene,surface*(1.-pupil),mask);
  let lane=floor(s.x*9.);
  let bubble=vec2f(fract(s.x*9.)-.5,fract(4.*s.y+hash(lane)*7.+t*(.58+.27*hash(lane+2.)))-.5);
  let ring=length(bubble*vec2f(1.,2.25));
  let width=.014+.079*hash(lane+10.);
  scene+=vec3f(.24,.65,.96)*g.tank.w*exp(-75.*abs(ring-width))*(.38+.55*step(bubble.y,0.));
  return mix(base,scene,g.tank.x);
}
fn nightScreen(position:vec2f,time:f32,base:vec3f)->vec3f{
  let angle=g.oscillo.z*time;
  let rotated=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle));
  let p=rotated*(position-vec2f(0.,g.oscillo.w));
  var c=base;
  if(g.pipes.x>0.){c=pipework(p,time,c);}
  if(g.tunnel.x>0.){c+=vectorRoad(p,time);}
  if(g.ribbons.x>0.){c+=waveform(p,time);}
  if(g.tank.x>0.){c=glassTank(p,time,c);}
  return c;
}
