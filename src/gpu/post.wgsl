@group(1) @binding(0) var hdr:texture_2d<f32>;
@group(1) @binding(1) var sceneDepth:texture_depth_2d;
@group(1) @binding(3) var destination:texture_2d<f32>;
@group(1) @binding(2) var glow:texture_2d<f32>;

fn sampleHDR(uv:vec2f)->vec3f {
  return textureSampleLevel(hdr,linear,clamp(uv,vec2f(0.001),vec2f(0.999)),0.).rgb;
}
fn sampleZ(uv:vec2f)->f32 {
  return textureLoad(sceneDepth,clamp(vec2i(uv*g.screen.xy),vec2i(0),vec2i(g.screen.xy)-1),0);
}
fn luma(c:vec3f)->f32 {return dot(c,vec3f(0.2126,0.7152,0.0722));}
fn antialias(uv:vec2f,c:vec3f)->vec3f {
  let px=1./g.screen.xy;
  let a=luma(sampleHDR(uv+vec2f(-px.x,-px.y)));
  let b=luma(sampleHDR(uv+vec2f(px.x,-px.y)));
  let e=luma(sampleHDR(uv+vec2f(-px.x,px.y)));
  let d=luma(sampleHDR(uv+px));
  let lo=min(luma(c),min(min(a,b),min(e,d)));
  let hi=max(luma(c),max(max(a,b),max(e,d)));
  if(hi-lo<max(0.016,hi*0.12)){return c;}
  let dir=vec2f(e+d-a-b,a+e-b-d);
  let fit=1./(min(abs(dir.x),abs(dir.y))+max(0.008,(a+b+e+d)*0.032));
  let shift=clamp(dir*fit,vec2f(-7.),vec2f(7.))*px;
  let sharp=0.5*(sampleHDR(uv-shift/6.)+sampleHDR(uv+shift/6.));
  let soft=0.5*sharp+0.25*(sampleHDR(uv-shift/2.)+sampleHDR(uv+shift/2.));
  return select(soft,sharp,luma(soft)<lo || luma(soft)>hi);
}
@fragment fn bloomFS(q:Quad)->@location(0) vec4f {
  let uv=q.uv;
  var light=vec3f(0.);
  for(var i=0;i<16;i++){
    let a=f32(i)*2.4;
    let c=sampleHDR(uv+vec2f(cos(a),sin(a))*sqrt(f32(i))*0.004);
    light+=max(vec3f(0.),c-0.71)*0.0625;
  }
  let toSun=g.screen.zw-uv;
  var rays=0.;
  let jitter=noise(q.pos.xy);
  if(g.optics.z>0. && length(toSun)<1.45){
    for(var i=0;i<32;i++){
      let k=(f32(i)+jitter)/32.;
      let coord=uv+toSun*k*0.79;
      rays+=smoothstep(0.9974,0.99999,sampleZ(coord))*(1.-k);
    }
  }
  return vec4f(light,rays*exp(-length(toSun)*2.48)*0.0625);
}
// Photographic stage. ISO is relative to a metered ISO 100 exposure.
fn printFilm(v:vec3f,p:vec2f)->vec3f{
  var c=v;
  let stock=g.film.x;
  if(stock==1.){c=vec3f(.98,.92,.87)*v+vec3f(.042,.045,.059);}
  if(stock==2.){c=pow(v,vec3f(.92,1.,1.14))*vec3f(1.04,1.,.96);}
  if(stock==3.){c=mix(vec3f(luma(v)),v,1.32)*vec3f(1.04,1.06,1.11)-.052;}
  if(stock==4.){c=v*vec3f(1.04,.97,.93)+(1.-v)*vec3f(.008,.054,.097);}
  if(stock==5.){c=vec3f(dot(v,vec3f(.31,.59,.10))*1.12-.053);}
  let frame=floor(g.eye.w*g.emulsion.x);
  let xy=p/g.film.z+vec2f(37.,113.)*frame;
  let grains=textureSampleLevel(grain,linear,xy/512.,0.).rgb-.5;
  let chroma=vec3f(noise(xy+7.),noise(xy+67.),noise(xy+117.))-.5;
  let grainPower=g.style.y*.36*sqrt(g.film.y/100.)+select(0.,.067,g.style.x==2.);
  let result=(mix(v,c,g.emulsion.w)-.44)*g.emulsion.y+.44;
  return result+mix(vec3f(grains.r),chroma,g.film.w)*grainPower*(1.-.6*sat(luma(result)));
}
fn displayFormat(c:vec3f,p:vec2f)->vec3f{
  let mode=g.filterFx.x;
  let size=g.filterFx.z;
  let blocks=vec2f(size,size*select(1.,1.65,mode==4.));
  let uv=(floor(p/blocks)+.5)*blocks/g.screen.xy;
  let f=fract(p/blocks);
  let raw=sampleHDR(uv)*exp2(g.sun.w)*g.film.y/100.;
  let tile=pow(satColor(raw*(2.51*raw+.03)/(raw*(2.43*raw+.59)+.14)),vec3f(.455));
  var result=c;
  let y=luma(c);
  let dither=fract(dot(floor(p),vec2f(.75487766,.5698403)))-.5;
  if(mode==1.){
    let chroma=round((tile-luma(tile))*11.)/11.;
    let ringing=(y-luma(tile))*.17*cos(f.x*18.85);
    result=vec3f(round(y*28.)/28.+ringing-.04*step(f.x,.07))+chroma;
  }else if(mode==2.){
    let palette=vec3f(7.,7.,3.);
    result=round(mix(c,tile,.58)*palette+dither*.85)/palette;
  }else if(mode==3.){
    let even=step(.5,fract((p.y+floor(g.eye.w*30.))*.5));
    result=mix(c,tile,even*.46)*(1.-even*.36);
  }else if(mode==4.){
    // 5x5 bitmaps for space, dot, colon, plus, star, hash, full block.
    let glyph=array<u32,7>(0u,4194304u,131200u,4336772u,11053866u,11512810u,33554431u);
    let index=u32(clamp(round(luma(tile)*7.),0.,6.));
    let bit=u32(floor(f.y*5.)*5.+floor(f.x*5.));
    let ink=f32((glyph[index]>>bit)&1u);
    let ansi=step(vec3f(max(.17,max(tile.r,max(tile.g,tile.b))*.72)),tile);
    result=vec3f(.015,.027,.049)+ink*(ansi*.68+step(.5,luma(tile))*.32);
  }else if(mode==5.){
    let mask=cos(2.*PI*(p.x/size+vec3f(0.,.33,.67)));
    result=c*(.85+.16*mask+.14*sin(p.y*PI));
  }else if(mode==6.){
    result=array<vec3f,4>(vec3f(.043,.18,.15),vec3f(.19,.38,.2),vec3f(.52,.67,.086),vec3f(.74,.87,.29))[u32(round(sat(luma(tile))*3.))];
  }else if(mode==7.){
    let jitter=noise(vec2f(p.y*.3,floor(g.eye.w*24.)))-.5;
    result=vec3f(tile.r,c.g,c.b)*(.89+.089*sin(p.y*PI))+jitter*.19;
  }else if(mode==8.){
    result=mix(vec3f(.05,.02,.013),vec3f(.98,.91,.73),smoothstep(.58*(1.-luma(tile)),.63*(1.-luma(tile))+.04,length(f-.5)));
  }
  if(mode==9.||mode==10.){
    let cells=min(vec2f(320.,200.),g.screen.xy/size);
    let pix=floor(p/g.screen.xy*cells);
    let rgb=sampleHDR((pix+.5)/cells)*exp2(g.sun.w)*g.film.y/100.;
    let source=pow(satColor(rgb*(2.51*rgb+.03)/(rgb*(2.43*rgb+.59)+.14)),vec3f(.455));
    let grainCell=.11*(fract(dot(pix,vec2f(.75487,.56984)))-.5);
    let corrected=satColor(source+grainCell);
    if(mode==9.){
      var best=9.;
      for(var j=0u;j<16u;j++){
        let bit=vec3f(f32((j>>2u)&1u),f32((j>>1u)&1u),f32(j&1u));
        let palette=select(bit*(2./3.)+f32(j>>3u)/3.,vec3f(.667,.333,0.),j==6u);
        let dist=dot(palette-corrected,palette-corrected);
        if(dist<best){best=dist;result=palette;}
      }
    }else{
      result=round(corrected*5.)/5.;
      let gray=vec3f(round(luma(corrected)*39.)/39.);
      if(distance(gray,corrected)<distance(result,corrected)){result=gray;}
    }
  }
  return mix(c,result,g.filterFx.y);
}
fn satColor(c:vec3f)->vec3f{return clamp(c,vec3f(0.),vec3f(1.));}
@fragment fn finish(q:Quad)->@location(0) vec4f {
  var uv=q.uv;
  // Two independently simulated worlds. The moving seam follows a different
  // path at each column and keeps both endpoints free of lens displacement.
  let t=abs(g.signal.w);
  var blendWeight=0.;
  var arrivalUV=uv;
  if(t>0.){
    let cascade=g.signal.w<0.;
    let water=fbm(vec2f(uv.x*19.,uv.y*4.-t*3.))-.5;
    let seam=mix(.5,.12+.76*uv.y,select(.22,1.,cascade))+water*select(.09,.27,cascade);
    let halfWidth=select(.41,.19,cascade);
    blendWeight=smoothstep(seam-halfWidth,seam+halfWidth,t*1.24-.12);
    let field=vec2f(water,.24*sin(uv.x*19.+t*6.)+water)*select(.026,.084,cascade);
    uv=clamp(uv+field*blendWeight,vec2f(.001),vec2f(.999));
    arrivalUV=clamp(arrivalUV-field*(1.-blendWeight),vec2f(.001),vec2f(.999));
  }
  let phase=g.eye.w*g.demo.z;
  if(g.demo.x>0.&&g.demo.y>0.&&g.demo.x!=3.){
    let aspect=vec2f(g.screen.x/g.screen.y,1.);
    let center=(uv-.5)*aspect;
    let r=max(.001,length(center));
    let angle=atan2(center.y,center.x+.00001);
    var sampleAt=uv;
    if(g.demo.x==1.){
      let a=angle+.21*sin(2.*angle+phase)+phase*.25;
      let depth=-log(r)*g.demo.w+phase;
      sampleAt=vec2f(a*g.globe.x/(2.*PI),depth*.76+.27*sin(3.*a+phase));
    }else if(g.demo.x==2.){
      let slice=2.*PI/g.globe.x;
      let a=abs(fract((angle+phase*.27)/slice+.5)-.5)*slice+phase*.18;
      sampleAt=.5+r*g.demo.w*vec2f(sin(a),-cos(a))/aspect;
    }else{
      let p=center*11.*g.demo.w;
      sampleAt+=.061*vec2f(sin(phase*2.+p.y+cos(p.x-phase)),sin(p.x+.8*cos(p.y+phase)-phase));
    }
    let repeatUV=1.-abs(fract(sampleAt*.5)*2.-1.);
    uv=mix(uv,repeatUV,g.demo.y);
  }
  let clock=floor(g.eye.w*g.signal.x)+g.signal.y;
  let band=hash(floor(q.pos.y/19.)+clock*3.1);
  let block=noise(floor(q.pos.xy/(g.filterFx.z*5.))+clock*173.);
  let tear=step(1.-g.damage.x*.38,band)*g.damage.y;
  let loss=step(1.-g.damage.x*g.damage.w*.78,block);
  if(g.damage.x>0.){
    uv.x=fract(uv.x+g.damage.x*((hash(band)-.5)*tear+loss*(block-.5)*.5));
    uv.y=fract(uv.y+loss*(band-.5)*.38);
  }
  if(g.style.x==CONSOLE){uv=(floor(uv*raster())+.5)/raster();}
  if(g.style.x==7.){
    let cells=g.screen.xy/max(1.,g.screen.y/420.);
    uv=(floor(uv*cells)+.5)/cells;
  }
  var c=sampleHDR(uv);
  if(g.post.x>0.){c=antialias(uv,c);}
  if(g.lens.y>0. && g.style.x>=2.){
    let z=sampleZ(uv);
    let depth=0.07/(1.-z*0.9995625);
    // Thin lens circle of confusion in sensor heights. The blur trim
    // magnifies small circles for miniature and macro shots.
    let focus=max(.5,g.lens.x+(uv.y-.5)*g.iris.z);
    let coc=abs(depth-focus)/max(.07,depth);
    let f=g.iris.w;
    let diameter=f*f*coc/(g.lensKit.x*(1000.*focus-f)*g.frost.w);
    let radius=min(.064,g.lens.y*diameter*15.);
    if(radius*g.screen.y>.24){
      var blur=vec3f(0.);
      var weights=0.;
      let taps=i32(min(12.+10.*g.post.w,6.+ceil(radius*g.screen.y*3.)));
      let blades=g.lensKit.y;
      let halfArc=PI/blades;
      for(var i=0;i<taps;i++){
        let a=f32(i)*2.39996+g.lensKit.z;
        let theta=(fract((a-g.lensKit.z)/(2.*halfArc)+.5)-.5)*2.*halfArc;
        let polygon=mix(cos(halfArc)/cos(theta),1.,g.iris.x);
        let offset=vec2f(cos(a)*g.screen.y/g.screen.x*g.iris.y,sin(a)/sqrt(g.iris.y));
        let loc=uv+radius*polygon*sqrt(f32(i)/f32(taps))*offset;
        let b=sampleHDR(loc);
        let weight=(1.+min(luma(b),5.)*g.filterFx.w)*(.03+.97*smoothstep(-.005,.0001,sampleZ(loc)-z));
        weights+=weight;
        blur+=weight*b;
      }
      c=mix(c,blur/weights,smoothstep(0.24,1.65,radius*g.screen.y));
    }
  }
  var ao=0.;
  if(g.post.y>0.){
    let z=sampleZ(uv);
    for(var i=0;i<8;i++){
      let a=f32(i)*2.4;
      let dz=z-sampleZ(uv+vec2f(cos(a),sin(a))*0.002*(f32(i)+1.));
      ao+=smoothstep(0.000007,0.0002,dz)*(1.-smoothstep(0.0003,0.0014,dz));
    }
    c*=1.-ao*0.055;
  }
  var b=vec4f(0.);
  for(var j=-1;j<=1;j++){
    for(var i=-1;i<=1;i++){
      b+=textureSampleLevel(glow,linear,clamp(uv+vec2f(f32(i),f32(j))*0.003,vec2f(0.008),vec2f(0.992)),0.)/9.;
    }
  }
  c+=b.rgb*g.optics.y+lightColor()*b.a*g.optics.z*0.35;
  c+=b.rgb*vec3f(.39,.061,.016)*g.emulsion.z;
  if(g.damage.x>0.){
    let shift=vec2f(g.damage.z*g.damage.x*(.3+tear)/g.screen.x,0.);
    c=mix(c,vec3f(sampleHDR(uv+shift).r,c.g,sampleHDR(uv-shift).b),g.damage.x);
    c=mix(c,abs(c.brg-vec3f(block,.15,.3)),loss*g.damage.x);
  }
  c*=g.film.y/100.*exp2(g.sun.w)*(1.-0.72*dot(uv-0.5,uv-0.5));
  c=max(vec3f(0.),mix(vec3f(luma(c)),c,g.optics.x));
  c=max(vec3f(0.),c-0.012);
  let extended=(vec3f(1.)-exp(-max(c-1.,vec3f(0.))*.32))*max(0.,g.flags.w-1.)*g.flags.z;
  c=c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14);
  c=pow(clamp(c,vec3f(0.),vec3f(1.)),vec3f(1./2.2));

  if(g.style.x==1.){
    let paper=fbm(uv*470.);
    let ink=length(vec2f(dpdx(luma(c)),dpdy(luma(c))));
    let hatch=step(0.48,fract((q.pos.x+q.pos.y)*0.24));
    c=mix(c,vec3f(1.,0.79,0.51)*luma(c),0.7)*(0.79+paper*0.39)-sat(ink*2.)*0.38-hatch*sat(0.48-luma(c))*0.24;
  }else if(g.style.x==2.){
    c=mix(vec3f(0.042,0.066,0.083),vec3f(1.,0.937,0.822),c);
  }else if(g.style.x==FANTASY){
    let y=luma(c);
    let amber=smoothstep(.34,.88,y);
    let sepia=mix(vec3f(.59,.76,.83),vec3f(1.15,.98,.72),amber);
    c=mix(c,sepia*y,.54);
    c=(c-.37)*1.14+.35+vec3f(.017,.028,.034);
    c*=1.-.28*dot(uv-.5,uv-.5);
  }else if(g.style.x>=3.){
    let graded=c*(1.06-0.025*c)-0.017;
    c=mix(c,graded,0.75);
  }

  if(g.demo.x==3.){
    for(var i=0.;i<6.;i+=1.){
      let y=.5+.39*sin(phase*1.8+i*1.6+.62*sin(uv.x*5.*g.demo.w+phase+i));
      let k=sat(1.-abs(y-uv.y)*22./g.demo.w);
      let hue=.54+.46*cos(i*2.+phase+vec3f(0.,2.,4.));
      c=mix(c,hue*(.33+.98*k)+pow(k,8.)*.82,k*g.demo.y);
    }
  }
  c=printFilm(c,q.pos.xy);
  if(g.style.x==CONSOLE){
    let p=vec2u(floor(uv*raster()))%4u;
    let pattern=array<f32,16>(-4.,0.,-3.,1., 2.,-2.,3.,-1., -3.,1.,-4.,0., 3.,-1.,2.,-2.);
    let offset=(pattern[p.y*4u+p.x]+.5)*g.signal.z/8.;
    c=round(c*31.+offset)/31.;
  }
  if(g.style.x==8.){
    let px=vec2f(max(1.,g.screen.y/610.))/g.screen.xy;
    let zd=vec2f(sampleZ(uv+px*vec2f(1.,0.))-sampleZ(uv-px*vec2f(1.,0.)),sampleZ(uv+px*vec2f(0.,1.))-sampleZ(uv-px*vec2f(0.,1.)));
    let edges=smoothstep(.045,.43,length(zd)/max(.001,1.-sampleZ(uv)));
    let y=max(.001,luma(c));
    let tone=floor(y*g.paint.z+.4)/g.paint.z;
    let paper=vec3f(.036,.022,.033);
    let xy=q.uv*vec2f(g.screen.x/g.screen.y,1.)*815.;
    let hatch=step(.56,sin(.99*(xy.y+xy.x)))*(1.-smoothstep(.06,.41,y));
    let crossHatch=step(.54,sin(.87*(xy.y-xy.x)))*(1.-smoothstep(.05,.26,y));
    let pigment=max(vec3f(.01),mix(vec3f(y),c,1.42))*(tone+.07)/y;
    c=mix(pigment,paper,sat(edges*g.paint.x+.66*g.paint.y*(hatch+crossHatch)));
  }
  if(g.filterFx.x>0.){c=displayFormat(c,q.pos.xy);}
  var result=satColor(c)+extended;
  if(g.lens.z>0. && abs(uv.y-.5)>.394){result=vec3f(0.);}
  if(t>0.){
    let other=textureSampleLevel(destination,linear,arrivalUV,0.).rgb;
    result=sqrt(mix(result*result,other*other,blendWeight));
  }
  return vec4f(result,1.);
}
