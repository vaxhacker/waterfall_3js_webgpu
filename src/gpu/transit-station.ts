import type {Settings} from '../sim/settings'
import {masonry,type Point,type Triangle} from './architecture'

// The units digit selects a finish. The tens distinguish the stationary
// pieces, the outward train and its upside-down return in transitMotion.
const iron=0, brass=1, paint=2, ivory=3, glass=4, lamp=5, cabin=6, plate=7, red=8, green=9
const axis=-.72, start=-3.26, pitch=4.86
const sides=[-1,1]

function mount(tri:Triangle,bank:number,x:number,y:number,z:number,up:number){
 // Half a turn about the track keeps the triangle winding on the ceiling.
 const place=([u,v,w]:Point):Point=>[x+up*u,y+up*v,z+w]
 return masonry((a,b,c,kind,finish)=>tri(place(a),place(b),place(c),kind,bank+finish))
}
type Kit=ReturnType<typeof mount>

// Stencil the same route plate on either side of the gate and on both
// cabs. Both departure arrows point at the zero in the middle.
function zero({face,block}:Kit,y:number,z:number,size:number,twoSided:boolean,preview:boolean){
 block(0,y,z,size*2.08,size*.73,.16,iron)
 block(0,y,z,size*1.96,size*.61,.176,plate)
 const n=preview?10:20
 for(const side of twoSided?sides:[Math.sign(z)]){
   const point=(u:number,v:number):Point=>[side*size*u,y+size*v,z+side*.09]
   const arc=(i:number,r:number)=>point(r*.76*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n))
   for(let i=0;i<n;i++)face(arc(i,.233),arc(i+1,.233),arc(i+1,.143),arc(i,.143),iron)
   for(const sign of sides){
     const p=(u:number,v:number)=>point(u*sign,v*sign)
     face(p(.31,-.046),p(.84,-.046),p(.84,.046),p(.31,.046),iron)
     face(p(.26,0),p(.435,-.184),p(.501,-.125),p(.38,0),iron)
     face(p(.26,0),p(.38,0),p(.501,.125),p(.435,.184),iron)
   }
 }
}
function gate(kit:Kit,preview:boolean){
 const {block}=kit
 // The narrow gantry carries both posts even if the gate overhangs a bank.
 block(0,-.06,0,2.144,.14,.965,iron)
 block(0,-.062,0,2.153,.051,.978,brass)
 for(const side of sides){
   const x=.78*side
   block(x,1.21,0,.14,2.42,.16,brass)
   block(x,.51,0,.37,1.02,.68,paint)
   block(x,1.038,0,.39,.085,.71,iron)
   block(x,.091,0,.41,.182,.72,iron)
   block(x,.83,0,.381,.067,.701,ivory)
   block(x,1.3,0,.213,.39,.24,iron)
   block(x,1.3,0,.113,.266,.25,side>0?red:green)
   block(x,2.197,0,.233,.19,.2,paint)
 }
 block(0,2.98,0,1.69,.093,.14,brass)
 block(0,3.059,0,1.4,.078,.131,paint)
 block(0,.795,0,1.42,.057,.059,brass)
 zero(kit,2.61,0,1,true,preview)
}

// A succession of rounded rectangular sections gives a streamlined nose,
// a wraparound windscreen and a rolled roof with a narrow overhang.
function coach({face,block}:Kit,preview:boolean){
 const quarter=preview?2:5
 const count=4*(quarter+1)
 function ring(y:number,w:number,d:number) {
   return (i:number):Point=>{
     const corner=Math.floor((i%count)/(quarter+1))
     const x=(corner===0||corner===3?1:-1)*(w-.38),z=(corner<2?1:-1)*(d-.38)
     const theta=(corner+(i%(quarter+1))/quarter)*Math.PI*.5
     return [x+Math.cos(theta)*.38,y,z+Math.sin(theta)*.38]
   }
 }
 let previous=ring(.36,.945,2.04)
 function cap(up:number){
   const center:Point=[0,previous(0)[1],0]
   for(let i=1;i<count;i+=2)face(center,previous(i+up),previous(i),previous(i-up),iron)
 }
 cap(-1)
 function course(y:number,w:number,d:number,f:number){
   const next=ring(y,w,d)
   for(let i=0;i<count;i++)face(previous(i),next(i),next(i+1),previous(i+1),f)
   previous=next
 }
 course(.52,1.08,2.18,iron)
 course(.62,1.09,2.19,brass)
 course(1.28,1.09,2.19,paint)
 course(1.36,1.1,2.2,ivory)
 course(1.45,1.1,2.2,paint)
 course(1.5,1.09,2.19,brass)
 course(1.61,1.06,2.16,ivory)
 course(2.47,1.06,2.16,glass)
 course(2.56,1.06,2.16,ivory)
 course(2.74,1.072,2.172,paint)
 course(2.81,1.136,2.236,iron)
 course(2.9,1.11,2.21,brass)
 course(3.03,.92,2,ivory)
 course(3.1,.64,1.72,ivory)
 cap(1)
 block(0,.332,0,1.74,.13,3.9,iron)

 // Circular headlamp, trim and hubs. Turn the wheel faces out to the sides.
 function disk(x:number,y:number,z:number,r:number,d:number,finish:number,wheel=false){
   const count=preview?10:20
   function p(i:number,ext:number):Point{
     const theta=i*Math.PI*2/count,h=r*Math.cos(theta),v=r*Math.sin(theta)
     return wheel?[x+ext,y+v,z-h]:[x+h,y+v,z+ext]
   }
   for(let i=0;i<count;i++)face(p(i,-d),p(i+1,-d),p(i+1,d),p(i,d),finish)
   for(let i=0;i<count;i+=2){
     face(wheel?[x+d,y,z]:[x,y,z+d],p(i,d),p(i+1,d),p(i+2,d),finish)
     face(wheel?[x-d,y,z]:[x,y,z-d],p(i+2,-d),p(i+1,-d),p(i,-d),finish)
   }
 }
 for(const end of sides){
   block(0,2.06,end*2.16,.064,.96,.05,ivory)
   for(const side of sides){
     block(.668*side,2.07,end*2.16,.068,.94,.075,ivory)
     block(.577*side,1.07,end*2.2,.149,.08,.037,lamp)
     disk(.723*side,.224,1.365*end,.224,.076,iron,true)
     disk(.802*side,.224,1.365*end,.114,.015,brass,true)
     // A pair of lit folding doors breaks the band of dark glazing.
     const x=1.087*side
     block(x,1.56,end*.316,.079,2.042,.619,ivory)
     block(x,1.01,end*.316,.085,.848,.512,paint)
     block(x,2.024,end*.316,.086,.811,.48,cabin)
     block(x,1.531,end*.121,.117,.207,.041,brass)
   }
   for(let i=0;i<3;i++)block(0,.79+.103*i,end*2.192,1.29,.032,.036,brass)
   disk(0,1,end*2.23,.233,.071,iron)
   disk(0,1,end*2.304,.193,.017,brass)
   disk(0,1,end*2.323,.157,.013,lamp)
   block(0,.483,2.19*end,1.44,.132,.191,iron)
   block(0,.386,2.286*end,.334,.147,.29,brass)
   zero({face,block},2.666,end*2.22,.48,false,preview)
   for(const z of [-1.715,-1.142,-.637,.637,1.142,1.715]){
     block(1.06*end,2.04,z,.051,.94,.066,ivory)
   }
   block(1.09*end,.468,0,.258,.103,1.4,iron)
   block(1.156*end,.514,0,.136,.046,1.418,brass)
 }

 // One spring-loaded diamond carries a shoe against the overhead wire.
 block(0,3.144,0,.838,.104,1.632,iron)
 block(0,3.784,0,.962,.053,.117,brass)
 for(const side of sides)for(const arm of sides)for(const half of sides){
   const l=side*.255-.024,r=l+.048,b=3.486,h=b+.297*arm,z=.67*half
   face([l,b-.025,z],[r,b-.025,z],[r,h-.025,0],[l,h-.025,0],iron)
   face([l,b+.025,z],[l,h+.025,0],[r,h+.025,0],[r,b+.025,z],iron)
   face([l,b-.025,z],[l,h-.025,0],[l,h+.025,0],[l,b+.025,z],iron)
   face([r,b-.025,z],[r,b+.025,z],[r,h+.025,0],[r,h-.025,0],iron)
 }
}

export function transitArchitecture(s:Settings,tri:Triangle,preview=false){
 if(!s.transitGates&&!s.trolleyCars)return
 for(let i=0;i<s.transitGates;i++){
   const z=start+s.hallLength*(i+.5)
   for(const side of sides){
     const x=axis+side*(s.hallWidth+s.transitInset)
     gate(mount(tri,180,x,s.hallDeck,z,1),preview)
     if(s.transitInverted)gate(mount(tri,180,x,s.hallHeight,z,-1),preview)
   }
 }
 if(!s.trolleyCars)return
 for(const line of s.trolleyTwin?sides:[1]){
   const x=axis+line*s.trolleyX,y=line>0?s.trolleyY:s.hallHeight+s.hallDeck-s.trolleyY
   const up=line*(s.trolleyOverhead?-1:1)
   // Track reaches past both extremes of the live Travel slider.
   const lo=Math.min(start,s.trolleyZ-15),hi=Math.max(start+s.hallLength*s.hallBays,s.trolleyZ+15+(s.trolleyCars-1)*pitch)
   const {block}=mount(tri,180,x,y,(lo+hi)/2,up)
   const d=hi-lo
   for(const side of sides){
     block(.723*side,-.085,0,.063,.1,d,iron)
     block(.723*side,-.018,0,.105,.036,d,brass)
   }
   for(let z=.3;z<d;z+=1.14)block(0,-.176,z-d/2,1.98,.102,.158,iron)
   block(0,3.814,0,.017,.017,d,iron)
   for(let j=0;j<s.trolleyCars;j++){
     const kit=mount(tri,line>0?190:200,x,y,s.trolleyZ+j*pitch,up)
     coach(kit,preview)
   }
 }
}
