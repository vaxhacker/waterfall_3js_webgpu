import {irisMount,machineExcavated,machinePresent,wristOffset} from '../sim/machines'
import type {Settings} from '../sim/settings'
import {masonry,type Point,type Triangle} from './architecture'

const axis=-.72, tau=Math.PI*2, banks=[-1,1] as const
const bone=120, tendon=121, onyx=122, ivory=123, vein=124, pupil=125, cartilage=126
const iron=140, enamel=141, chrome=142, hose=143, caution=144, lamp=145, beacon=146
const cream=147, louver=148, windowPane=149, sign=150, grate=151, suit=152, visor=153
const front:Point=[0,0,1], up:Point=[0,1,0]
const {sin,cos,hypot}=Math
type Curve=(t:number)=>Point
function add(a:Point,b:Point,k=1):Point{return [a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]}
function mix(a:Point,b:Point,t:number){return add(a,add(b,a,-1),t)}
function cross(a:Point,b:Point):Point{
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
}
function unit(v:Point):Point{
  const d=hypot(...v)||1
  return [v[0]/d,v[1]/d,v[2]/d]
}
function curve(a:Point,b:Point,c:Point,d:Point):Curve{
  return t=>{
    const u=1-t,i=u*u*u,j=3*u*u*t,k=3*u*t*t,l=t*t*t
    return [
      i*a[0]+j*b[0]+k*c[0]+l*d[0],
      i*a[1]+j*b[1]+k*c[1]+l*d[1],
      i*a[2]+j*b[2]+k*c[2]+l*d[2],
    ]
  }
}

function shop(tri:Triangle,preview:boolean){
  const {block,face}=masonry(tri)

  // Sweep a smooth, tapered section down a centre line. Transport its
  // transverse frame from ring to ring so loose cables never flip over.
  function tube(path:Curve,r:number|((t:number)=>number),f:number,rings:number,sides=8,depth=1,cap=true,guide=front){
    const steps=preview?Math.ceil(rings*.58):rings
    const count=preview?Math.max(4,Math.ceil(sides*.6)):sides
    const radius=(t:number)=>typeof r==='number'?r:r(t)
    let previous:Point[]=[],previousNormals:Point[]=[]
    let v=guide
    for(let j=0;j<=steps;j++){
      const t=j/steps,p=path(t),a=Math.max(0,t-.001),b=Math.min(1,t+.001)
      const delta=add(path(b),path(a),-1),dir=unit(delta)
      const side=cross(v,dir)
      const u=unit(hypot(...side)<.01?cross(Math.abs(dir[2])>.94?up:front,dir):side)
      v=cross(dir,u)
      // A right-handed (u,v,dir) basis gives outward-facing triangles.
      const q=radius(t),slope=(radius(b)-radius(a))/Math.max(.000001,hypot(...delta))
      const points:Point[]=[],normals:Point[]=[]
      for(let i=0;i<count;i++){
        const angle=tau*i/count,c=cos(angle),s=sin(angle)
        points.push(add(add(p,u,c*q),v,s*q*depth))
        normals.push(unit(add(add(add([0,0,0],u,c),v,s/depth),dir,-slope)))
      }
      for(let i=0;i<count;i++){
        const k=(i+1)%count
        const left=points[i],right=points[k],lastLeft=previous[i],lastRight=previous[k]
        if(!left||!right)continue
        if(lastLeft&&lastRight){
          tri(lastLeft,lastRight,right,5.125,f,previousNormals[i],previousNormals[k],normals[k])
          tri(lastLeft,right,left,5.125,f,previousNormals[i],normals[k],normals[i])
        }
        if(cap&&j===0)tri(p,right,left,5.125,f)
        if(cap&&j===steps)tri(p,left,right,5.125,f)
      }
      previous=points
      previousNormals=normals
    }
  }
  function rod(a:Point,b:Point,r:number,f:number,sides=9){
    tube(t=>mix(a,b,t),r,f,1,sides)
  }
  function disc(p:Point,r:number,d:number,f:number,sides=20){
    rod(add(p,front,-d/2),add(p,front,d/2),r,f,sides)
  }
  function torus(p:Point,r:number,bore:number,f:number){
    tube(t=>add(p,[cos(tau*t)*r,sin(tau*t)*r,0]),bore,f,44,8,1,false)
  }
  // A tapered girder in the articulated arm's plane of rotation.
  function beam(a:Point,b:Point,w:number,d:number,f:number,end=w){
    const h=unit(cross(add(b,a,-1),front))
    function corner(p:Point,width:number,x:number,z:number){
      return add(add(p,h,x*width*.5),front,z*d*.5)
    }
    const q=[corner(a,w,-1,-1),corner(a,w,1,-1),corner(a,w,1,1),corner(a,w,-1,1)] as const
    const r=[corner(b,end,-1,-1),corner(b,end,1,-1),corner(b,end,1,1),corner(b,end,-1,1)] as const
    for(const i of [0,1,2,3] as const){
      const j=([1,2,3,0] as const)[i]
      face(q[i],r[i],r[j],q[j],f)
    }
    face(q[0],q[1],q[2],q[3],f)
    face(r[3],r[2],r[1],r[0],f)
  }
  // Only submerged supports enter the solver. The cap stays inside the
  // visible foot, so the surface can run under the overhead assemblies.
  function foot(p:Point,r:number,f:number){
    rod(add(p,up,-4),p,r,f,16)
    const at=(i:number):Point=>add(p,[r*.94*cos(i*tau/10),-.034,r*.94*sin(i*tau/10)])
    for(let i=0;i<10;i++)tri(add(p,up,-.034),at(i+1),at(i),4,.74)
  }
  return {tube,rod,disc,torus,beam,block,foot,preview}
}
type Shop=ReturnType<typeof shop>

// Successive vertebrae follow a single tendon. The fins point back along
// the curve, while a second chain of fine polished rails ties each pair.
function vaults({tube,foot,disc,preview}:Shop,s:Settings){
  const w=s.machineWidth,h=s.machineHeight,rows=Math.round(s.machineRibs)
  const stride=2.58,joints=Math.round(s.machineJoints)
  for(let row=0;row<rows;row++){
    const z=s.machineZ+row*stride
    for(const side of banks){
      const arch=(t:number):Point=>{
        const u=sin(t*Math.PI)
        const x=w*(1-t*t*t-.165*u+.18*u*u*u)
        return [axis+side*x,h*t+.41*u,z-.69*u-.28*sin(t*tau)]
      }
      const base=arch(0)
      foot(add(base,up,.29),.69,onyx)
      tube(arch,t=>.26+.29*(1-t)**6+.13*t**4,tendon,30,12,1.12)
      for(let k=0;k<joints;k++){
        const t=(k+.5)/joints
        const p=arch(t),u=sin(Math.PI*t)
        const radius=.36+.33*(1-t)**7+.21*t**6
        const step=(q:number)=>arch(t+(q-.5)*.87/joints)
        tube(step,q=>radius*(.94+.15*sin(q*Math.PI)-.17*q),bone,4,10,1.08)
        const tip=add(p,front,radius*.97)
        disc(tip,radius*.39,radius*.42,onyx,10)
        if(!preview||k%2===0)disc(add(tip,front,radius*.231),radius*.19,radius*.075,k%4===0?vein:ivory,8)
        if(s.machineSweep>0){
          const length=(.52+.77*u)*s.machineSweep
          const swept=curve(p,add(p,[side*.74,.17,.31],length),add(p,[side*.97,.71,.38],length),add(p,[side*.83,1.17,.14],length))
          tube(swept,q=>.011+radius*.57*(1-q)**1.35,ivory,5,6,.72)
        }
      }
      for(const sign of banks){
        const rail=(t:number)=>add(arch(t),[sign*.26*side,.04*t,.37+.24*(1-t)**4+.15*t**7])
        tube(rail,.066,sign>0?cartilage:ivory,25,6)
      }
      const root=add(base,[-.46*side,1.16,.42])
      disc(root,.144,.19,cartilage,14)
      disc(add(root,front,.097),.102,.023,vein,12)
      if(row+1<rows){
        // Pairs of returning ribs bend into a shared longitudinal spine.
        for(let i=0;i<4;i++){
          const t=.52+.13*i
          const a=arch(t),b=add(a,[0,0,stride])
          const line=curve(a,add(a,[-.52*side,-.53,.93]),add(b,[-.45*side,-.96,-1.1]),b)
          tube(line,q=>.074+.13*(1-sin(Math.PI*q)),i%2?bone:cartilage,9)
        }
      }
    }
    const skull:Point=[axis,h-.23,z]
    tube(t=>add(skull,[0,-.67*cos(t*Math.PI),.74*sin(t*Math.PI)]),t=>.02+.65*sin(t*Math.PI),onyx,15,16,.74,true,[1,0,0])
    for(let i=0;i<6;i++){
      const p=add(skull,[0,.09-i*.119,1.09-.029*i*i])
      disc(p,.31-i*.033,.12,i===5?vein:cartilage,12)
    }
  }
  if(rows>1)tube(t=>[axis,h+.07,s.machineZ+stride*(rows-1)*t],.35,bone,1,14,1,true,up)
}

// Each horn runs from a rooted stalk to a bell facing the viewer. The
// mouth is open, with rings receding into it and a lamp set at the throat.
function organ({tube,foot,disc,torus,preview}:Shop,s:Settings,i:number){
  const side=i%2?1:-1,k=Math.floor(i/2),z=s.machineZ+3.08*k
  const scale=s.machineScale*(1-.13*k)
  const base:Point=[axis+s.machineWidth*side,0,z]
  const point=(x:number,y:number,d:number)=>add(base,[side*x,y,d],scale)
  foot(add(base,up,.37),.74*scale,onyx)
  const pipe=curve(point(0,-.15,0),point(.84,2.01,-.6),point(-.61,3.29,-1.23),point(-.61,3.29,.81))
  tube(pipe,t=>scale*(.46-.2*sin(Math.PI*t)+.19*t**4),onyx,22,18,1,false,[1,0,0])
  for(let j=0;j<12;j++){
    const t=(j+.5)/12
    tube(q=>pipe(t+(q-.5)*.047),q=>scale*(.52-.19*sin(Math.PI*t)+.19*t**4+.031*sin(q*Math.PI)),j%3===2?cartilage:bone,2,12,1,false,[1,0,0])
  }
  const mouth=point(-.61,3.29,.64)
  disc(mouth,.49*scale,.09*scale,tendon)
  disc(add(mouth,front,.051*scale),.23*scale,.047*scale,vein)
  disc(add(mouth,front,.085*scale),.17*scale,.048*scale,onyx)
  torus(point(-.61,3.29,.81),.66*scale,.069*scale,ivory)
  for(let j=0;j<8;j++){
    const a=j/7
    const back=curve(point(.05+.51*a,.09,.19),point(1.5+a,.75,-.47*a),point(1.53+a,4.4+a,-.83),point(.32+.84*a,5.58+.25*sin(tau*a)-2.11*a,-.86))
    tube(back,t=>scale*(.035+.139*sin(t*Math.PI)),j%2?bone:onyx,12,7)
    if(j%2||(preview&&j%4))continue
    const coil=curve(point(-.15,.09,.12),point(-1.5-.6*a,.81,-1.1*a),point(.15-.55*a,1.39,.74),point(-.52+.23*a,3.07,.28))
    tube(coil,(.061+.017*a)*scale,j%2?cartilage:ivory,12,7)
  }
  for(const sign of banks){
    const tusk=curve(point(-.61,3.82,-.68),point(-.61+sign*1.54,4.17,.77),point(-.61+sign*.85,2.83,1.16),point(-.61+sign*.32,1.92,1.31))
    tube(tusk,t=>scale*(.008+.211*(1-t)),bone,13,8)
  }
}

// A spiral diaphragm. Foils emerge from behind the bowl and curl up
// around the inner lens, casting real shadows and reflected silhouettes.
function iris({disc,torus,tube,foot,preview}:Shop,s:Settings){
  const r=s.machineIris,{y,z}=irisMount(s)
  const p:Point=[axis,y,z]
  const at=(radius:number,a:number,depth:number):Point=>add(p,[radius*cos(a),radius*sin(a),depth],r)
  disc(p,.93*r,.17*r,onyx,56)
  for(const [radius,d,bore,f] of [[.98,0,.073,bone],[.84,.09,.034,ivory],[.47,.153,.025,vein],[.37,.22,.074,bone],[.262,.244,.025,cartilage]] as const){
    torus(add(p,front,d*r),radius*r,bore*r,f)
  }
  const bladeCount=36
  for(let i=0;i<bladeCount;i++){
    const a=i*tau/bladeCount
    const vane=(t:number)=>at(.39+.58*t,a-.29+.52*t**.78,.119+.084*sin(t*Math.PI))
    tube(vane,t=>r*(.022+.055*sin(t*Math.PI)),i%4?bone:ivory,7,8,.75)
    const spur=curve(at(.83,a,.08),at(1.09,a+.08,.13),at(1.25,a+.22,-.02),at(1.29+.17*cos(4*a),a+.37,-.03))
    tube(spur,t=>r*(.004+.073*(1-t)),i%2?cartilage:bone,6,7,.74)
    if(!preview||i%2===0)disc(at(.72,a+.06,.241),.022*r,.043*r,i%3?onyx:vein,7)
  }
  disc(add(p,front,.189*r),.28*r,.12*r,vein,40)
  tube(t=>add(p,front,r*(.246+.138*t)),t=>r*(.005+.197*Math.sqrt(1-t*t)),pupil,10,28,1,true,up)
  for(const side of banks){
    const base:Point=[axis+side*(.72+r),.32,z+.61]
    foot(base,.52,bone)
    for(let j=0;j<6;j++){
      const root=add(base,[side*(j-2.5)*.16,0,.11*sin(j)])
      const arc=curve(root,add(root,[side*2,.34*y,-.13*j]),add(root,[-side*1.26,.51*y,.27*j]),add(p,[side*(.83+.017*j)*r,-.14*r,-.11*j]))
      tube(arc,.086+j*.013,j%2?cartilage:bone,17,7)
    }
  }
}

function weir({block,tube,rod}:Shop,s:Settings){
  if(!machineExcavated(s)||s.riverEnabled)return
  const industrial=s.machineBays+s.machineArms+s.machineHoist+s.machineCrew>0,w=Math.max(5.23,s.machineWidth+1.2)
  block(axis,1.17,-4.71,2*w,10.31,2.66,industrial?iron:tendon,true)
  block(axis,6.34,-3.42,2*w,.135,.32,industrial?chrome:ivory)
  for(const side of banks){
    for(let i=0;i<11;i++){
      const x=axis+side*((i+1)*w/11-.21)
      if(industrial){
        block(x,2.69,-3.26,w*.079,7.14,.25,i%4?louver:enamel)
        rod([x,4.42,-3.14],[x,6.22,-3.14],.057,chrome,6)
      }else{
        const stem=curve([x,-.67,-3.3],[x-side*1.26,1.95,-2.93],[x+side*.91,4.12,-3.51],[x,6.24,-3.29])
        tube(stem,t=>w*(.035+.014*cos(tau*3*t)),i%3?bone:cartilage,18)
      }
    }
  }
}

// Bearing races, seals and a bolt circle around the pin. Reuse the same
// assembly at the shoulder, elbow, wrist and the trolley's pulley.
function bearing({disc,preview}:Shop,p:Point,r:number,d:number){
  disc(p,r,d,iron)
  for(const face of banks){
    const at=(z:number)=>add(p,front,face*(d*.5+z*r))
    disc(at(.063),r*.916,r*.14,enamel)
    disc(at(.15),r*.56,.096*r,hose)
    disc(at(.21),r*.394,.097*r,chrome,12)
    disc(at(.27),r*.262,.081*r,iron,6)
    if(preview||face<0)continue
    for(let i=0;i<8;i++){
      const a=tau*i/8
      disc(add(at(.146),[cos(a),sin(a),0],r*.726),r*.063,.079*r,chrome,6)
    }
  }
}

function arm(kit:Shop,s:Settings,side:number){
  const {rod,block,beam,foot,tube,disc}=kit
  const z=s.machineZ,x=axis+side*s.machineWidth
  const a:Point=[x,1.92,z],c:Point=[axis+side*wristOffset(s),s.machineLift,z]
  // Equal-length links meet on the upper half of the perpendicular
  // bisector of the segment between the shoulder and wrist.
  const line=add(c,a,-1),half=hypot(...line)*.5
  const rise=Math.sqrt(3.75**2-half*half)
  const b=add(mix(a,c,.5),unit(cross(line,front)),side*rise)
  foot([x,.49,z],1.3,iron)
  for(const [y,h,r,f] of [[.55,.17,1.34,caution],[.71,.23,1.21,hose],[.93,.24,1.14,enamel],[1.13,.17,.98,chrome]] as const){
    rod([x,y-h/2,z],[x,y+h/2,z],r,f,22)
  }
  block(x,1.43,z,1.52,.61,1.28,enamel)
  for(const sign of banks)block(x+sign*.64,1.6,z,.21,.72,1.35,iron)
  block(x,1.44,z+.651,.84,.16,.063,louver)

  function segment(start:Point,end:Point,w:number){
    const delta=add(end,start,-1)
    const normal=unit(cross(delta,front))
    const pt=(t:number,n:number,d:number)=>add(add(mix(start,end,t),normal,w*n),front,d)
    beam(start,end,w,.79,iron,w*.7)
    for(const sign of banks){
      const face=(t:number,n:number,d:number)=>pt(t,n,sign*d)
      beam(face(.03,0,.46),face(.74,.03,.46),w*.93,.187,enamel,w*.71)
      beam(face(.19,.16,.56),face(.51,.15,.56),w*.31,.041,louver)
      beam(face(.22,-.17,.56),face(.62,-.11,.56),w*.12,.022,cream)
      beam(face(.64,0,.56),face(.83,0,.54),w*.68,.079,caution,w*.53)
      // The outer ram ends in a chromed piston. Its short mounts share
      // their pins with the box girder, keeping the linkage closed.
      const p=pt(.062,sign*.6,0),q=pt(.87,sign*.53,0)
      beam(pt(.064,sign*.31,0),p,.33,.54,enamel)
      beam(pt(.87,sign*.24,0),q,.26,.46,enamel)
      rod(p,mix(p,q,.56),.146,iron)
      rod(mix(p,q,.49),mix(p,q,.58),.163,cream)
      rod(mix(p,q,.58),q,.087,chrome)
      for(let j=0;j<3;j++){
        const d=sign*(.29-.11*j)
        const line=curve(pt(.026,.16,d),pt(.06,1.81+j*.19,d),pt(.74,.85+.21*j,d),pt(.92,.25,d))
        tube(line,j===0?.064:.042,j===2?chrome:hose,14,6)
      }
    }
  }
  segment(a,b,1.21)
  segment(b,c,.91)
  bearing(kit,a,.82,1.55)
  bearing(kit,b,.72,1.29)
  bearing(kit,c,.49,1.09)
  const head=add(c,up,-.58)
  block(head[0],head[1],z,.81,.39,.79,iron)
  block(head[0],head[1],z+.41,.73,.23,.053,enamel)
  block(head[0],head[1],z+.46,.43,.092,.043,lamp)
  rod(add(c,up,-.74),add(c,up,-.81),.25,lamp)
  for(const sign of banks){
    const knuckle=add(c,[sign*.327,-.68,0])
    const pivot=add(c,[sign*(.43+.41*s.machineGrip),-1.16+.12*s.machineGrip,0])
    const tip=add(c,[sign*(.048+.81*s.machineGrip),-1.53+.098*s.machineGrip,0])
    beam(knuckle,pivot,.23,.48,enamel,.19)
    beam(pivot,tip,.193,.44,chrome,.047)
    disc(knuckle,.143,.58,iron,12)
    disc(pivot,.12,.55,iron,12)
    disc(add(pivot,front,.28),.068,.034,cream,6)
  }
}

function pumpHouse(kit:Shop,s:Settings){
  const {block,disc,rod,torus,beam,tube,preview}=kit
  const count=Math.round(s.machineBays),stride=4.3
  for(const side of banks){
    const wall=axis+side*(s.machineWidth+1.78)
    const bank=axis+side*(s.machineWidth+2.67)
    for(let j=0;j<count;j++){
      const z=s.machineZ+j*stride,top=8.7+(side===1?1.71:0)+(j%2)*1.34
      const ctr=z-stride*.5
      const x=wall+side*2.09
      block(bank,-1.65,ctr,4.18,4.23,stride,iron,true)
      block(bank,.51,ctr,4.31,.21,stride,grate)
      block(x,(top+.36)/2,ctr,4.15,top-.36,stride,iron)
      block(x,3.1,z,4.07,4.71,.073,enamel)
      block(x,top-.61,z,3.97,1.16,.12,louver)
      block(wall,top*.51,ctr,.34,top,stride*.89,louver)
      block(wall,.51*top,z,.43,top,.41,enamel)
      block(x,top+.1,ctr,4.42,.21,stride,chrome)
      block(x,top+.73,ctr,2.73,1.13,2.61,louver)
      for(const h of [1.81,5.31,7.74]){
        const b=wall-.47*side
        block(b,h,ctr,1.28,.17,stride,iron)
        block(b-.71*side,h-.12,ctr,.071,.19,stride,caution)
        block(b-.65*side,h+.91,ctr,.07,.064,stride,cream)
        block(b-.65*side,h+.51,ctr,.046,.042,stride,chrome)
        for(let i=0;i<4;i++){
          const end=z-i*stride/4
          block(b-.65*side,h+.47,end,.067,.9,.067,cream)
          block(wall-.21*side,h+.94,end-.57,.04,1.1,.91,windowPane)
        }
        block(b-.76*side,h-.19,ctr,.051,.033,1.57,lamp)
      }
      block(wall-side*1.3,2.72,z+.57,.18,.23,.41,lamp)
      block(wall-side*.61,2.89,z+.38,1.74,.11,.176,iron)
      for(let k=0;k<4;k++){
        const xx=x+(k-1.5)*.95
        const height=top+1.6+1.41*sin(k+j+side)
        rod([xx,top,ctr+.91],[xx,height,ctr+.91],.189,chrome)
        rod([xx,height-.14,ctr+.91],[xx,height,ctr+.91],.233,enamel)
        block(xx,2.97,z+.12,.74,4.07,.14,louver)
      }
      // A shrouded fan sits above a riveted duct. The blades have actual
      // pitch and the wire guard is raised clear of the swept volume.
      const fan:Point=[x,6.31,z+.27]
      disc(fan,1.92,.62,cream,32)
      disc(add(fan,front,.35),1.63,.14,hose,32)
      torus(add(fan,front,.47),1.75,.14,iron)
      const rim=(a:number,r:number,d:number)=>add(fan,[cos(a)*r,sin(a)*r,d])
      for(let i=0;i<12;i++){
        const a=i*tau/12
        beam(rim(a,.29,.55),rim(a+.42,1.55,.51),.25,.11,i%3?iron:chrome,.51)
        disc(rim(a+.14,1.89,.32),.052,.091,chrome,6)
        if(i%2===0)rod(rim(a,.27,.69),rim(a,1.76,.69),.038,iron,5)
      }
      disc(add(fan,front,.63),.41,.37,enamel)
      disc(add(fan,front,.83),.23,.074,chrome)
      if(!preview)torus(add(fan,front,.69),1.17,.024,chrome)
      // The pipe bends around the corner and runs down behind the deck.
      for(let k=0;k<3;k++){
        const q=x+(k-1)*.56
        tube(curve([q,4.51,z+.31],[q,.97,z+.31],[q,1.76,z+1.17],[q,-.04,z+1.17]),.207,k===0?enamel:chrome,9)
        rod([q,3.14,z+.371],[q,3.44,z+.371],.247,iron)
      }
    }
  }
}

// An inspection plate on the crane carries two cut-metal characters
// (水厂, waterworks). Keeping strokes in the mesh also mirrors the sign.
function plate({block,beam}:Shop,x:number,y:number,z:number){
  block(x,y,z,2.34,1.02,.081,sign)
  const stroke=(a:number,b:number,c:number,d:number)=>{
    beam([x+a,y+b,z+.048],[x+c,y+d,z+.048],.067,.023,cream)
  }
  stroke(-.47,.39,-.47,-.36)
  stroke(-.47,-.35,-.61,-.3)
  stroke(-.83,.12,-.59,.12)
  stroke(-.59,.12,-.68,-.091)
  stroke(-.68,-.091,-.88,-.26)
  stroke(-.19,.237,-.394,.034)
  stroke(-.45,.11,-.33,-.135)
  stroke(-.33,-.135,-.11,-.28)
  stroke(.2,.31,.89,.31)
  stroke(.23,.31,.21,-.12)
  stroke(.21,-.12,.091,-.36)
}

function overhead(kit:Shop,s:Settings){
  const {block,beam,tube,rod,foot}=kit
  const h=s.machineHoist,w=s.machineWidth+1.5,z=s.machineZ
  const trolley=axis+w*.31
  for(const side of banks){
    const x=axis+side*w
    foot([x,.41,z],.67,iron)
    block(x,h/2,z,.62,h,.77,enamel)
    block(x,h/2,z+.41,.33,h,.074,louver)
    block(x,h+.49,z,.87,.84,.92,iron)
    const trail=2.25
    for(let k=0;k<2;k++){
      const f=side<0?1:-1
      const q=z+.28*k
      tube(curve([x,h,q],[x,h-trail-.25*k,q+.47],[x+f*w*.62,h-trail,q+.51],[axis,h,q]),.039,hose,17,5)
    }
    beam([x,h*.69,z],[x-side*1.73,h,z],.24,.39,iron)
    block(x,h+1.37,z,.13,.93,.13,iron)
    block(x,h+1.91,z,.21,.27,.21,beacon)
  }
  for(const dy of [0,1.04]){
    block(axis,h+dy,z,w*2+.83,.23,.81,enamel)
    block(axis,h+dy,z+.41,w*2+.83,.093,.051,caution)
  }
  for(let i=0;i<16;i++){
    const x=axis-w+i*w/8
    const a=h+(i%2)*1.04,b=h+((i+1)%2)*1.04
    beam([x,a,z],[x+w/8,b,z],.117,.24,iron)
  }
  plate(kit,axis,h+.51,z+.46)
  block(axis,h-.32,z,1.47,.36,.69,iron)
  block(axis,h-.55,z,1.15,.14,.49,lamp)
  block(trolley,h+.23,z,1.53,1.22,1.31,enamel)
  block(trolley,h+.27,z+.69,1.29,.63,.11,windowPane)
  const pulley:Point=[trolley,Math.max(.14,h-2.71),z+.78]
  for(const side of banks){
    const x=trolley+side*.22
    rod([x,h+.11,z+.78],[x,pulley[1],z+.78],.043,hose,6)
  }
  bearing(kit,pulley,.35,.53)
  tube(t=>add(pulley,[.21*sin(4.6*t),-.24-.5*t+.088*sin(6.9*t),0]),.067,chrome,11,7)
}

// Two optional repair stations. Each technician faces the inspection
// panel, with an air hose running from the backpack to a helmet coupling.
function station({block,foot,rod,tube,disc}:Shop,s:Settings,side:number){
  const x=axis+side*(s.machineWidth*.61+.27),z=s.machineZ+2.08
  const p=(dx:number,y:number,dz:number):Point=>[x-side*dx,y+.33,z+dz]
  for(const k of banks){
    foot(p(.63*k,-.094,.01),.28,iron)
    block(x,.216,z+.49*k,2.1,.19,.096,caution)
  }
  block(x,.22,z,2.13,.22,.96,grate)
  block(x-side*.56,.78,z,.22,.93,.42,iron)
  block(x-side*.55,1.26,z,.39,.25,.56,enamel)
  block(x-side*.56,1.39,z,.32,.022,.42,hose)
  for(const k of banks){
    block(x-side*(.56+.093*k),1.407,z,.066,.019,.26,k===1?beacon:lamp)
    const ankle=p(k*.18,.117,k*.083),knee=p(.076+k*.105,.491,k*.114)
    block(ankle[0]-.041*side,.412,ankle[2],.31,.15,.168,hose)
    rod(ankle,knee,.105,suit)
    rod(knee,p(k*.067,.86,k*.102),.119,suit)
    rod(mix(ankle,knee,.49),mix(ankle,knee,.65),.11,cream)
    disc(knee,.079,.18,iron,9)
    const shoulder=p(.13,1.258,k*.206),elbow=p(.212,1.037,k*.292),hand=p(.445,1.132,k*.134)
    rod(shoulder,elbow,.091,suit)
    rod(elbow,hand,.081,suit)
    rod(mix(elbow,hand,.59),mix(elbow,hand,.8),.086,cream)
    rod(mix(elbow,hand,.83),hand,.086,hose)
    rod(p(-.189,.866,.09*k),p(-.112,1.382,.09*k),.087,iron)
  }
  const torso=(t:number)=>p(t*.132,.79+t*.591,0)
  tube(torso,t=>.147+.053*sin(Math.PI*t),suit,5,10,1.25)
  rod(torso(.19),torso(.32),.218,iron)
  rod(torso(.94),torso(1.1),.142,hose)
  tube(t=>p(.189,1.365+.375*t,0),t=>.046+.151*sin(Math.PI*t)**.66,cream,8,12)
  tube(t=>p(.287,1.488+.156*t,0),t=>.091+.055*sin(Math.PI*t),visor,5,10)
  disc(p(.141,1.557,0),.073,.419,iron,9)
  tube(curve(p(-.107,1.24,.13),p(-.224,1.28,.32),p(.117,1.01,.34),p(.195,1.53,.193)),.027,hose,11,6)
  block(x+.63*side,.606,z,.46,.56,.74,iron)
  block(x+.63*side,.617,z+.38,.36,.32,.03,louver)
  block(x+.63*side,.93,z,.34,.091,.53,caution)
  rod(p(-.81,.64,-.18),p(-.81,1.42,-.18),.028,chrome,6)
  rod(p(-.81,1.43,-.18),p(-.81,1.54,-.18),.045,beacon,7)
}

export function machineSculpture(s:Settings,tri:Triangle,preview=false){
  if(!machinePresent(s))return
  const kit=shop(tri,preview)
  weir(kit,s)
  if(s.machineRibs>=.5)vaults(kit,s)
  for(let i=0;i<Math.round(s.machinePods);i++)organ(kit,s,i)
  if(s.machineIris)iris(kit,s)
  if(s.machineBays>=.5)pumpHouse(kit,s)
  for(let i=0;i<Math.round(s.machineArms);i++)arm(kit,s,i?1:-1)
  if(s.machineHoist)overhead(kit,s)
  for(let i=0;i<Math.round(s.machineCrew);i++)station(kit,s,i?1:-1)
}
