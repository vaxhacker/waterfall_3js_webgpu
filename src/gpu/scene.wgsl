@fragment fn atmosphere(q:Quad)->@location(0) vec4f {
  var dir=ray(q.uv);
  dir.y*=1.-2.*g.detail.z;
  return vec4f(sky(dir),1.);
}
struct Geometry {
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) kind: vec2f,
}
struct Varyings {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) kind:vec2f,
}
@group(0) @binding(7) var rockMaps:texture_2d_array<f32>;
fn triplanar(p:vec3f,w:vec3f,layer:i32,lod:f32)->vec3f{
  return textureSampleLevel(rockMaps,linear,p.zy,layer,lod).rgb*w.x+
    textureSampleLevel(rockMaps,linear,p.xz,layer,lod).rgb*w.y+
    textureSampleLevel(rockMaps,linear,p.xy,layer,lod).rgb*w.z;
}
fn displace(v:Geometry)->vec3f {
  var p=v.p;
  let kind=floor(v.kind.x);
  if(kind>=7.){
    let density=select(select(g.forest.y,g.forest.x,kind==7.||kind==11.||kind==12.),g.forest.z,kind==10.);
    if(fract(v.kind.x)>=density){return vec3f(0.,-80.,0.);}
    if(kind==10.){p=v.n+(p-v.n)*vec3f(g.grove.y,g.grove.x,g.grove.y);}
  }
  if(kind>=7. || kind==3. || kind==1.){
    let gust=sin(dot(p.xz,vec2f(0.85,0.43))+g.eye.w*1.7)+0.35*sin(g.eye.w*4.2+p.z*2.);
    let bend=select(sat(p.y*0.84),sat(p.y-v.n.y),kind==10.);
    let wind=g.forest.w*bend*(0.04+abs(g.physics.y)*0.045);
    p.x+=wind*(gust+0.56*g.physics.y);
    p.z+=wind*0.28*cos(g.eye.w*1.3+p.x);
  }
  if(v.kind.x==5.){
    if(g.scene.z==0.){return vec3f(0.,-100.,0.);}
    p.y+=sin(g.eye.w*0.53+p.x)*0.6;
  }
  return warp(p);
}
@vertex fn shadowVS(v:Geometry)->@builtin(position) vec4f {return g.light*vec4f(displace(v),1.);}
@vertex fn rockVS(v:Geometry)->Varyings {
  let p=displace(v);
  let normal=select(v.n,normalize(vec3f(p.x-v.n.x,0.4,p.z-v.n.z)),floor(v.kind.x)==10.);
  return Varyings(clip(p),p,normal,vec2f(floor(v.kind.x),v.kind.y));
}
fn bedColor()->vec3f {
  if(g.scene.x==1.){return vec3f(0.53,0.82,0.98);}
  if(g.scene.x==2.){return vec3f(0.51,0.19,0.066);}
  if(g.scene.x==3.){return vec3f(0.033,0.023,0.04);}
  if(g.scene.x==4.){return vec3f(0.56,0.58,0.62);}
  return vec3f(0.125,0.135,0.123);
}
@group(0) @binding(6) var<storage,read> moisture:array<vec4f>;
@fragment fn rockFS(v:Varyings)->@location(0) vec4f {
  let p=v.world;
  if(g.detail.z>0. && p.y<0.){discard;}
  let view=normalize(g.eye.xyz-p);
  let kind=i32(v.kind.x+0.5);
  let plant=kind==1 || kind==2 || kind==3 || kind>=7;
  var n=normalize(v.normal);
  let uv=vec2f(p.x+p.z*0.72,p.y+p.z*0.58-p.x*0.16);
  let fine=fbm(uv*12.);
  let blotch=fbm(uv*1.6+fine*0.42);
  let tile=clamp(vec2i((p.xz/24.+0.5)*g.detail.x),vec2i(0),vec2i(i32(g.detail.x)-1));
  let splatter=moisture[tile.y*i32(g.detail.x)+tile.x].w;
  let wet=g.fx.x*max(max(select(0.,g.storm.y*0.83,g.storm.x>0. && g.storm.x<5.),splatter),(1.-smoothstep(0.05,1.65+blotch*1.3,p.y))*sat((8.-length(p.xz))*0.8+0.3));
  var color=bedColor();
  var rough=mix(0.8,0.17,wet);
  var metallic=0.;
  if(plant){
    color=select(vec3f(0.056,0.135,0.035),vec3f(0.074,0.145,0.016),kind==3);
    if(kind==7){
      color=mix(vec3f(0.081,0.16,0.018),mix(vec3f(0.98,0.46,0.024),vec3f(0.71,0.033,0.007),smoothstep(0.43,0.68,blotch)),smoothstep(0.42,0.94,g.grove.z+blotch*0.42));
    }
    if(kind==8){color=mix(vec3f(0.13,0.22,0.038),vec3f(0.53,0.32,0.095),g.grove.z);}
    if(kind==9){color=vec3f(0.83,0.74,0.51);}
    if(kind==10){color=vec3f(0.068,0.225,0.023);}
    if(kind==11){color=vec3f(0.042,0.15,0.052);}
    if (kind==2||kind==12){color=vec3f(0.075,0.046,0.025);}
    if(g.scene.x==1.){color=mix(color,bedColor(),0.75);}
    n=normalize(n+vec3f(fine-0.5,0.2,blotch-0.5));
  } else {
    let layers=fbm(vec2f(uv.x*2.,(p.y-p.x*0.132-p.z*0.06)*11.)+blotch*2.);
    let vein=smoothstep(0.06,0.23,abs(layers-0.54));
    let spots=textureSampleLevel(grain,linear,uv*0.093,0.).rgb-0.5;
    let moss=select(0.,smoothstep(0.51,0.7,blotch*0.84+fine*0.21+n.y*0.26)*smoothstep(-0.1,0.39,p.y),g.scene.x==0.);
    let stone=fbm(uv*48.+layers*2.);
    let seams=smoothstep(0.01,0.064,abs(layers+fine*0.1-0.50));
    color*=max(0.1,0.12+1.28*layers+vein*0.51+spots.b*0.42+(stone-0.5)*1.6)*(0.54+0.46*seams);
    color=mix(color,vec3f(0.103,0.165,0.025)*(0.08+fine+stone*0.83+spots.r*0.72),moss);
    color*=1.-0.52*wet;
    n=normalize(n+(spots*0.56+vec3f(fine-0.5,layers-0.5,blotch-0.5))*(0.68+0.45*moss));
    if(g.style.x>=2.){
      let scale=g.style.z/3.;
      let q=p*vec3f(scale,-scale,scale);
      let lod=max(0.,log2(2048.*scale*distance(p,g.eye.xyz)/g.screen.y));
      var w=pow(abs(n),vec3f(5.));
      w/=max(0.001,w.x+w.y+w.z);
      let base=pow(triplanar(q,w,0,lod),vec3f(2.2));
      let arm=triplanar(q,w,2,lod);
      var bump=triplanar(q,w,1,lod)*2.-1.;
      let axes=vec3f(w.z+w.y,w.x+w.z,w.y+w.x);
      if(g.style.x==4.){
        let detailQ=q*3.63+0.52;
        bump+=0.4*(triplanar(detailQ,w,1,lod+1.8)*2.-1.);
        color*=0.7+triplanar(detailQ,w,0,lod+1.8);
      }
      let tangent=vec3f(bump.x*axes.x,-bump.y*axes.y,(bump.x*w.x+bump.y*w.y));
      n=normalize(n+tangent*0.84);
      let reflectance=base*(bedColor()*5.6+0.21);
      let growth=vec3f(0.073,0.146,0.014)*smoothstep(0.18,0.65,base.g+0.21);
      color=mix(color,mix(reflectance,growth,moss*0.83)*arm.r*(1.-wet*0.48),0.8);
      rough=mix(max(0.35,arm.g),0.13,wet);
    }
    if(g.scene.x==4. || g.scene.x==3. || g.scene.x==1.){
      rough=0.12+0.13*fine;
      metallic=select(0.25,0.85,g.scene.x==4.);
    }
    if(p.y<0.){
      let flow=p.xz*3.+g.eye.w*0.39;
      let caustic=abs(fbm(flow)+fbm(flow.yx*1.2-g.eye.w*0.6)-1.);
      color*=1.+2.6*exp(-caustic*30.);
    }
  }
  let snow=smoothstep(0.59,0.91,n.y*0.47+blotch*0.65+g.ice.z*0.54-0.18)*g.ice.z*smoothstep(-0.01,0.34,p.y);
  color=mix(color,vec3f(0.79,0.89,1.),snow);
  let l=shadow(p+n*0.022);
  let light=select(sat(dot(n,g.sun.xyz)),0.22+0.68*abs(dot(n,g.sun.xyz)),plant);
  let ambient=skyTint()*(0.19+0.17*n.y)+vec3f(0.015,0.043,0.047);
  let spec=ggx(n,view,rough,mix(0.04,0.66,metallic));
  color*=v.kind.y*max(0.08,0.94+1.5*(blotch-0.5)+0.7*(fine-0.5));
  let rim=pow(1.-sat(dot(n,view)),3.);
  let reflectedLight=max(0.,dot(n,normalize(vec3f(-0.4,0.9,0.2))));
  let warmth=pow(sat(fbm(p.xz*0.6+p.y*0.12)+0.21),4.);
  var lit=color*lightColor()*reflectedLight*warmth*0.38+rim*skyTint()*0.026+color*(ambient+lightColor()*(light*l*0.34))+lightColor()*l*spec*0.74;
  if(!plant){
    let reflectedDir=reflect(-view,n);
    lit+=sky(reflectedDir)*max(0.,reflectedDir.y+0.3)*schlick(0.04,dot(view,n))*(0.48*wet+metallic);
    if(g.scene.w==4.||g.scene.w==5.){lit+=g.tint.rgb*0.48*wet;}
  }
  if(plant){
    let backlit=pow(sat(dot(-view,g.sun.xyz)),4.)*(0.13+l*0.38);
    lit+=lightColor()*color*backlit;
    if(g.style.x>=3. && kind>=7 && kind<=11){
      let dew=pow(sat(dot(n,normalize(view+g.sun.xyz))),48.)*l*wet;
      lit+=lightColor()*(dew*0.15+pow(rim,2.)*0.012);
    }
  }
  if(g.style.w==2.){lit*=0.34;}
  lit+=fireLight(p,n,view,color,rough);
  return vec4f(atmospheric(p,lit),1.);
}
