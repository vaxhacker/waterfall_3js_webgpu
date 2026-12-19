import {barrelPositions} from '../sim/foundry'
import type {Settings} from '../sim/settings'

type Point=[number,number,number]
type Triangle=(a:Point,b:Point,c:Point,material:number,shade:number)=>void
const tau=2*Math.PI
const banks=[-1,1] as const
const axis=-.72

// Buried blocks contribute to the solver's shoreline. Everything else
// shares the static machinery pass, with the finish in the final attribute.
const footing=0,crete=32,panel=33,grate=34,iron=35,pipe=36,steel=37,paint=38,cable=39
const office=40,loft=41,glass=42,hotel=43,tube=44,pink=45,lamp=46,warning=47,beacon=48
const screen=49,screenB=50,transit=51,thrust=52,louvre=53,drain=54,soffit=55,drum=64

function cross(a:Point,b:Point):Point{
  return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
}
function unit([x,y,z]:Point):Point{
  const k=1/Math.hypot(x,y,z)
  return [x*k,y*k,z*k]
}
function yard(tri:Triangle,preview:boolean){
  function face(a:Point,b:Point,c:Point,d:Point,f:number){
    const material=f===footing?4:5.125,shade=f===footing?.84:f
    tri(a,b,c,material,shade)
    tri(a,c,d,material,shade)
  }
  // Half extents on each axis. A narrower or offset top forms a batter,
  // a corbel or the visibly tapered belly of a levitating foundation.
  function box(x:number,y:number,z:number,w:number,h:number,d:number,f:number,
    tw=w,td=d,shift=0){
    const q=(i:number,top:boolean):Point=>[
      x+(top?shift:0)+(i===0||i===3?-1:1)*(top?tw:w),
      y+(top?h:-h),
      z+(i<2?1:-1)*(top?td:d),
    ]
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face(q(i,false),q(j,false),q(j,true),q(i,true),f)
    }
    face(q(0,true),q(1,true),q(2,true),q(3,true),f)
    face(q(0,false),q(3,false),q(2,false),q(1,false),f)
  }
  function rod(a:Point,b:Point,r:number,f:number,sides=preview?5:8,cap=false){
    const dir=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]])
    const u=unit(cross(dir,Math.abs(dir[2])>.95?[1,0,0]:[0,0,1]))
    const v=cross(dir,u)
    function vertex(p:Point,i:number):Point{
      const c=r*Math.cos(i*tau/sides),s=r*Math.sin(i*tau/sides)
      return [p[0]+u[0]*c+v[0]*s,p[1]+u[1]*c+v[1]*s,p[2]+u[2]*c+v[2]*s]
    }
    for(let i=0;i<sides;i++){
      const p=vertex(a,i),q=vertex(a,i+1),r=vertex(b,i+1),s=vertex(b,i)
      face(p,q,r,s,f)
      if(cap){
        tri(a,q,p,5.125,f)
        tri(b,s,r,5.125,f)
      }
    }
  }
  function light(x:number,y:number,z:number,w:number,h:number,f:number){
    box(x,y,z,w+.048,h+.048,.061,iron)
    box(x,y,z+.069,w,h,.014,f)
  }
  return {box,face,rod,light,preview}
}
type Yard=ReturnType<typeof yard>

// Spread rows from the head of the channel outward. A stable index keeps
// each building's footprint and facade fixed as more blocks are added.
function skyline({box,rod,light,preview}:Yard,s:Settings){
  let seed=s.citySeed|0
  const rand=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  for(let i=0;i<Math.round(s.cityTowers);i++){
    const row=Math.floor(i/10),slot=i%10
    const order=[1,2,0,3,4][Math.floor(slot/2)]??0
    const side=slot%2?1:-1
    const x=axis+((order+.5)*side+rand()*.23-.115+.48*(row%2))*5.27*s.citySpread
    const z=-12.8-s.citySetback-row*6.3+rand()*1.19
    const w=(1.46+rand()*.82)*s.citySpread,d=1.55+.85*rand()
    const elevation=s.cityLift
    const floor=-.4+elevation*(.84+.51*rand())
    const tall=(order===0&&row===0?.54:1)*s.cityHeight
    const top=floor+(8.7+row*3.2+rand()*(11+row*3))*tall
    const band=i%3===1?pink:tube
    const facade=[office,loft,glass,hotel][Math.floor(rand()*4)]??office
    const facing=z+d
    const cap=top-(1.1+3.6*rand())*tall
    const offset=(rand()-.5)*w*.62
    box(x,(floor+cap)/2,z,w,(cap-floor)/2,d,facade)
    const rake=facade===glass?.27*side:0
    box(x+offset,(cap+top)/2,z,w*.66,(top-cap)/2,d*.88,facade,
      w*(.66-Math.abs(rake)),d*.88,rake*w)
    box(x,cap,z,w+.14,.11,d+.14,steel)
    box(x+offset+rake*w,top,z,(.71-Math.abs(rake))*w,.146,d*.91,iron)
    box(x-w*.76,(cap+floor)/2,facing,.13,(cap-floor)/2,.14,iron)
    if(i%3!==2)light(x-w*.76,(cap+floor)/2,facing+.13,.038,(cap-floor)*.43,band)
    if(i%4===0||row<2){
      const vents=Math.max(1,Math.floor((cap-floor)/4.8))
      for(let j=1;j<vents;j++){
        const y=floor+(cap-floor)*j/vents
        box(x,y,z,w+.12,.079,d+.14,iron)
        if(j%3===1)box(x,y-.084,facing+.11,w*.91,.027,.029,band)
      }
      box(x+.49*w,top+.34,z,.23*w,.34,.65*d,louvre)
      box(x+offset,top+.77,z,.098,.77,.098,iron)
      box(x+offset,top+1.58,z,.09,.1,.09,beacon)
      if(!preview){
        box(x+.14*w,top+.65,z-.41,.054,.65,.054,steel)
        box(x-.5*w,cap+.57,z+.54*d,.32,.52,.31,panel)
        if(row<2&&i%3===1){
          const mast=x+offset+rake*w
          rod([mast,top+.16,z],[mast,top+3.06,z],.058,steel,5)
          box(mast,top+2.13,z,.33,.46,.13,louvre)
          box(mast,top+3.12,z,.085,.074,.09,beacon)
        }
      }
    }
    if(elevation>0){
      // Exposed undercrofts give the sky towers a silhouette on all sides.
      box(x,floor-.49,z,w*.48,.92,d*.48,panel,w+.28,d+.28)
      box(x,floor+.41,z,w+.31,.13,d+.31,iron)
      box(x,floor+.54,z,w+.29,.061,d+.29,band)
      box(x,floor-1.56,z,w*.42,.14,d*.41,iron)
      box(x,floor-1.7,z,w*.37,.034,d*.37,thrust)
      for(const edge of banks){
        const cx=x+edge*w*.77
        box(cx,floor-.43,z,w*.21,.72,d*.53,iron,w*.35,d*.62)
        box(cx,floor-1.16,z,w*.19,.048,d*.47,thrust)
        if(!preview&&row<3){
          box(cx,floor-1.81,z,.049,.63,.049,steel)
          box(cx,floor-2.43,z,.055,.073,.055,warning)
          for(const sign of banks){
            rod([cx,floor-.97,z+sign*d*.49],[x+edge*w*1.03,floor+.49,z+sign*d],.076,steel,5)
            box(cx,floor-.51,z+sign*d*.57,.21*w,.29,.081,louvre)
          }
        }
      }
    }
  }
  if(!s.cityBridge)return
  const y=s.cityBridge,z=-7.25-s.citySetback*.35
  // Two active tracks cross the gap, with separate underground-style
  // window strips and suspended power cables between support pylons.
  for(const side of banks){
    const x=axis+side*(s.cityChannel+1.7)
    const ground=s.cityLift>0?Math.max(-1,y-2.36):-1
    box(x,(ground+y)/2,z,.43,(y-ground)/2,.79,panel)
    box(x,y-.57,z,.45,.4,.86,iron,1.57,1.03)
    box(x,y+.68,z,.21,.85,.78,iron)
    light(x,y+.85,z+.84,.11,.46,warning)
  }
  box(axis,y,z,24,.21,1,iron)
  box(axis,y-.11,z+1.05,24,.041,.049,pink)
  box(axis,y+.41,z,24,.31,.68,transit)
  box(axis,y+.85,z,24,.12,.76,panel)
  box(axis,y+.96,z+.68,24,.023,.04,tube)
  for(let i=-9;i<=9;i++){
    const at=i*2.37
    box(at,y+.82,z+.91,.046,.83,.047,steel)
    rod([at,y+1.66,z+.91],[at+2.37,y+1.66,z+.91],.024,cable,4)
    if(i%3===0)box(at,y+1.74,z+.91,.08,.076,.08,beacon)
  }
}

function quay({box,rod,light,preview}:Yard,s:Settings,side:number){
  const wall=axis+side*s.cityChannel
  const gate=axis+side*3.23
  const h=6.12*s.cityWorks
  const under=-s.depth-.38
  const glow=side===-1?tube:pink
  if(s.cityWorks>0){
    // Recess the solid foundation behind the wet concrete facing.
    const from=wall+side*2.47
    box(from,(under+.24)/2,2.44,2.36,(.24-under)/2,5.92,footing)
    box(from,.04,2.44,2.49,.36,6,crete)
    box(from,.41,2.44,2.57,.08,6.04,grate)
    box(wall-side*.113,.28,2.44,.039,.032,6,glow)
    box(wall+side*3.48,h*.5,2.29,2.35,h*.5,5.67,crete)
    box(wall+side*3.48,h,2.29,2.41,.16,5.77,panel)
    // Cantilevered galleries, service stairs and illuminated soffits.
    const levels=Math.max(1,Math.floor(h/1.93))
    for(let i=0;i<levels;i++){
      const y=.67+h*(i+.9)/levels
      box(wall+side*1.37,y,2.31,1.13,.095,5.48,iron)
      box(wall+side*.19,y+.021,2.31,.08,.08,5.5,steel)
      for(let j=0;j<6;j++){
        const z=-2.04+1.82*j
        box(wall+side*1.1,y-.83,z,.063,.45,.64,j%3===0?louvre:loft)
        box(wall+side*.21,y+.36,z,.042,.36,.04,iron)
        if((2*i+j+side)%4!==0)box(wall+side*.34,y-.097,z,.093,.021,.71,glow)
        if((i+j)%3===0)box(wall+side*.091,y+.021,z,.021,.081,.47,paint)
        if(!preview)rod([wall+side*.31,y-.11,z],[wall+side*1.17,y-.72,z],.061,iron,4)
      }
      box(wall+side*.21,y+.69,2.24,.051,.042,5.44,steel)
    }
    // Leave the entire crest exposed. The sill and wet backing plate
    // sit downstream of the rock, behind the falling water.
    const wide=Math.max(.66,(s.cityChannel-2.64)*.53)
    const x=axis+side*(2.63+wide)
    box(x,3.22,-2.94,wide,3.2,.29,crete)
    box(gate,3.31,-2.41,.48,3.09,.31,panel)
    box(gate,6.52,-2.48,.67,.21,.52,steel)
    light(gate,3.59,-2.08,.091,2.13,glow)
    for(const dx of banks)box(gate+dx*.35,3.36,-2.07,.046,2.92,.094,iron)
    for(let i=0;i<6;i++){
      box(gate,1.14+.85*i,-2.07,.47,.043,.062,iron)
      if(!preview)box(gate+side*.39,1.14+.85*i,-1.97,.053,.068,.039,steel)
    }
    // Rooftop equipment and a guarded access ladder above the lip.
    const roof=wall+side*1.54
    const ly=h*.51+5.56
    box(roof,6.45,-4.76,2.22,2.34,1.57,panel)
    box(roof,ly,-4.65,1.93,2.6,1.32,office)
    box(roof,ly+2.61,-4.65,2.09,.11,1.48,steel)
    box(roof,ly+2.52,-3.13,2.1,.06,.04,glow)
    box(roof,ly+2.97,-4.38,.95,.37,.64,louvre)
    box(roof-side*.86,ly+3.76,-4.75,.48,1.04,.46,pipe)
    box(roof-side*.86,ly+4.73,-4.75,.49,.071,.47,beacon)
    for(const sign of banks)
      box(wall+side*.61+.24*sign,4.28,-1.86,.027,3.76,.047,steel)
    for(let j=0;j<25;j++)box(wall+side*.61,.64+j*.307,-1.84,.26,.024,.04,paint)
    if(side===-1){
      box(axis,3.12,-3.31,2.74,3.21,.32,crete)
      box(axis,6.33,-3.25,2.78,.073,.17,paint)
      box(axis,6.06,-2.96,2.74,.065,.043,soffit)
      for(let j=0;j<7;j++)box(axis-2.54+j*.845,3.29,-2.89,.048,2.67,.086,iron)
    }
  }
  // Pipe racks have independent anchors so the user can keep just the
  // plumbing on a natural rock bank.
  for(let i=0;i<Math.round(s.cityPipes);i++){
    const x=gate+side*(.71+.36*i)
    const top=6.8+(.77+.36*i)*s.cityWorks
    const r=i%2?.12:.19
    rod([x,.24,-1.82],[x,top,-1.82],r,pipe,12,true)
    rod([x,top,-5.4],[x,top,-1.78],r,pipe,12,true)
    for(let j=0;j<=4;j++){
      const y=.52+(top-.52)*j/4
      rod([x,y-.057,-1.82],[x,y+.057,-1.82],r+.047,j===3?paint:steel,10,true)
    }
    if(i%2===0)box(x,top+.06,-1.68,.06,.091,.08,warning)
  }
  for(let i=side<0?0:1;i<Math.round(s.citySigns);i+=2){
    const row=Math.floor(i/2)
    const z=-1.02+2.24*row
    const x=wall+side*(.23+.2*(row%2))
    const y=4.85+Math.sin(i*2.73)*1.4+row*.51
    const w=.41+.14*(i%3),height=1.34+.45*(i%2)
    box(x+side*.49,y*.5,z-.29,.082,y*.52,.094,iron)
    for(const sign of banks)
      box(x,y+height*.71*sign,z-.22,w+.19,.054,.043,steel)
    box(x,y,z,w+.097,height+.124,.14,iron)
    box(x,y,z+.16,w,height,.026,i%3===0?screenB:screen)
    box(x+w*side,y,z+.211,.026,height,.027,glow)
    box(x,y-height,z+.22,w,.031,.024,glow)
    for(const sign of banks)box(x+(w+.081)*sign,y,z+.014,.031,height*.92,.16,steel)
    if(row===0){
      // Short catenaries hang between the sign mast and the service roof.
      for(let k=0;k<3;k++){
        const end=gate+side*(1.04+.37*k)
        const p=(u:number):Point=>[x+u*(end-x),y+height+u*(7.5-y-height)-4*u*(1-u)*(1.2+k*.33),z-.28-u*1.86]
        for(let j=0;j<9;j++)rod(p(j/9),p((j+1)/9),.022,cable,4)
      }
    }
  }
}

// Outlet origins match outfallVS. Independent pylons support short pipes,
// while the high setting suspends the aqueduct on tension rods.
function outlets({box,rod,preview}:Yard,s:Settings){
  const r=s.outfallWidth*.5,y=s.outfallHeight
  for(let i=0;i<Math.round(s.outfallCount);i++){
    const side=i%2?1:-1
    const x=axis+side*(s.cityChannel-.53)
    const z=-.27+Math.floor(i/2)*2.18
    const p=(d:number):Point=>[x+side*d,y,z]
    const count=preview?12:24
    rod(p(0),p(3.41),r+.045,pipe,count,true)
    rod(p(-.025),p(.087),r+.093,steel,count,true)
    rod(p(-.027),p(-.026),r,drain,count,true)
    for(const u of [.19,1.26,2.48,3.32])rod(p(u),p(u+.089),r+.085,paint,count,true)
    if(!preview){
      for(let j=0;j<10;j++){
        const a=j*tau/10,dy=Math.sin(a)*(r+.054),dz=Math.cos(a)*(r+.054)
        box(x-.032*side,y+dy,z+dz,.028,.024,.023,iron)
      }
    }
    box(x+side*2.01,y-r-.15,z,1.42,.098,r+.25,panel)
    if(y<5.7){
      box(x+side*2.19,y*.5-.25,z,.36,y*.5+.25,.41,crete)
    }else{
      box(x+side*2.07,y+1.57,z,1.43,.168,r+.27,iron)
      box(x+side*2.07,y+1.73,z,1.51,.067,r+.31,steel)
      box(x+side*2.07,y-r-.31,z,1.07,.096,r+.13,iron)
      for(const sign of banks){
        box(x+side*1.4,y+.58,z+sign*(r+.19),.061,1.04+r,.064,steel)
        box(x+side*2.72,y+.58,z+sign*(r+.19),.061,1.04+r,.064,steel)
        const rail=z+sign*(r+.24)
        box(x+side*2.06,y+2.32,rail,1.45,.038,.031,steel)
        for(const t of [.67,1.38,2.07,2.69,3.43])box(x+side*t,y+2.06,rail,.029,.28,.031,iron)
        box(x+side*2.04,y-r-.37,z+sign*r,.86,.06,.058,thrust)
        if(!preview){
          rod([x+side*1.39,y-r-.21,rail],[x+side*2.73,y+1.56,rail],.05,steel,5)
          rod([x+side*2.73,y-r-.21,rail],[x+side*1.39,y+1.56,rail],.048,iron,5)
          box(x+side*3.04,y+1.56,rail,.32,.063,.039,paint)
          box(x+side*1.08,y+1.56,rail,.43,.059,.039,lamp)
        }
      }
      const gate=x+side*2.08
      box(gate,y+2.04,z,.59,.26,r+.04,louvre)
      box(gate,y+2.34,z,.61,.055,r+.09,iron)
      box(gate,y-r-.42,z,.84,.035,.48*r,thrust)
    }
    box(x+side*.58,y+r+.12,z,.122,.063,.082,warning)
  }
}

function landings({box,face,rod,preview}:Yard,s:Settings){
  const k=s.barrelScale
  for(const [i,{x,y,z}] of barrelPositions(s).entries()){
    const side=i%2?1:-1
    const bottom=-s.depth-.3
    // A watertight foundation touches the wave grid. The lip, grating,
    // steel drum and hoops remain clear of the solver's height field.
    const h=Math.max(.04,y-.13*k)
    box(x,(bottom+h)/2,z,.54*k,(h-bottom)/2,.49*k,footing)
    box(x,h-.23*k,z,.567*k,.24*k,.516*k,crete)
    box(x,y-.098*k,z,.638*k,.058*k,.526*k,paint)
    box(x,y-.025*k,z,.65*k,.025*k,.528*k,grate)
    box(x,y-.077*k,z+.527*k,.09*k,.025*k,.015*k,lamp)
    if(s.cityWorks>0){
      const to=axis+side*(s.cityChannel+.47)
      const half=Math.abs(x-to)*.5
      if(half>.65*k)box((x+to)/2,y-.081*k,z,half,.078*k,.374*k,grate)
    }
    const f=drum+4*i
    const n=preview?16:32
    const profile=[
      [0,.291,f],[.022,.32,f+1],[.048,.32,f+1],[.058,.305,f],
      [.26,.305,f],[.278,.32,f+1],[.307,.32,f+1],[.324,.305,f],
      [.59,.305,f],[.606,.32,f+1],[.634,.32,f+1],[.651,.305,f],
      [.874,.305,f],[.889,.32,f+1],[.92,.32,f+1],[.92,.287,f+1],
      [.875,.287,f+2],[.69,.285,f+2],
    ] as const
    function point(j:number,b:number,r:number):Point{
      return [x+k*r*Math.sin(tau*j/n),y+k*b,z+k*r*Math.cos(tau*j/n)]
    }
    for(const [j,[a,r,m]] of profile.entries()){
      const next=profile[j+1]
      if(!next)break
      const [b,t]=next
      for(let u=0;u<n;u++)face(point(u,a,r),point(u+1,a,r),point(u+1,b,t),point(u,b,t),m)
    }
    rod([x,y+.675*k,z],[x,y+.699*k,z],.286*k,f+3,n,true)
    if(!preview){
      for(let j=0;j<6;j++){
        const a=2.37*j+i
        rod([x+.09*k*Math.sin(a),y+.7*k,z+.08*k*Math.cos(a)],
          [x+.239*k*Math.cos(a),y+(.72+.14*(j%3)/2)*k,z+.22*k*Math.sin(a)],.045*k,f+2,6,true)
      }
    }
  }
}

export function foundryArchitecture(s:Settings,tri:Triangle,preview=false){
  if(!s.cityTowers&&!s.cityWorks&&!s.cityBridge&&!s.citySigns&&!s.cityPipes&&!s.outfallCount&&!s.barrelCount)return
  const mesh=yard(tri,preview)
  skyline(mesh,s)
  for(const side of banks)quay(mesh,s,side)
  outlets(mesh,s)
  landings(mesh,s)
}
