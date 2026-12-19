import type {Settings} from '../sim/settings'
import type {Point,Triangle} from './architecture'

const bone=220, socket=221, enamel=222, iris=223, pupil=224, tooth=225, highlight=226, crease=227
const tau=2*Math.PI
type Sculpted=[Point,Point]
/** Build the mask around a free opening, with a lighter preview mesh.
 * The taper is differential, so normals keep following crooked teeth. */
export function gargoyle(s:Settings,tri:Triangle,preview=false){
 if(!s.maskScale)return
 const size=s.maskScale,w=s.maskWidth
 function form(center:Point,radii:Point,finish:number,tilt=0,taper=0,resolution=1){
  const n=Math.max(6,Math.round((preview?12:26)*resolution))
  const m=Math.max(5,Math.round(n*.72))
  const [x,y,z]=center,[a,b,c]=radii
  const co=Math.cos(tilt),si=Math.sin(tilt)
  const ring=(j:number):Sculpted[]=>{
    const t=Math.PI*(j/m-.5),v=Math.sin(t),scale=1+taper*v
    const points:Sculpted[]=[]
    for(let i=0;i<n;i++){
      const u=tau*i/n
      const h=Math.cos(u)*Math.cos(t),k=Math.sin(u)*Math.cos(t)
      const dx=a*h*scale,dy=b*v,dz=c*k*scale
      const nx=h/(a*scale),ny=(v-taper*(1-v*v)/scale)/b,nz=k/(c*scale)
      const length=Math.hypot(nx,ny,nz)
      points.push([
        [s.maskX+size*(x+co*dx-si*dy),s.maskY+size*(y+si*dx+co*dy),s.maskZ+size*(z+dz)],
        [(co*nx-si*ny)/length,(si*nx+co*ny)/length,nz/length],
      ])
    }
    return points
  }
  let row=ring(0)
  for(let j=0;j<m;j++){
    const next=ring(j+1)
    for(let i=0;i<n;i++){
      const right=(i+1)%n
      const [a,na]=row[i]!,[b,nb]=row[right]!,[c,nc]=next[i]!,[d,nd]=next[right]!
      if(j>0)tri(a,c,b,5.125,finish,na,nc,nb)
      if(j<m-1)tri(b,c,d,5.125,finish,nb,nc,nd)
    }
    row=next
  }
 }
 // Raised skull cap, arched maxilla, bridge and split nose.
 form([0,1.89*s.maskCrane+.32,-.38],[2.62*w,2.15*s.maskCrane,1.46],bone,0,-.05,1.37)
 form([0,.34,.49],[2.22*w,.62,.78],bone)
 form([0,1.22,.84],[.32*w,.89,.46],bone,-.1*s.maskOdd)
 for(const side of [-1,1]){
   const jaw=s.maskJaw
   const x=side*2.22*w
   form([x,.48,.08],[.92*s.maskCheeks+.19,.93,.98],bone,side*.34,-.19)
   if(jaw>0){
    form([x,-1.33*jaw,-.26],[.42,1.84*jaw,.69],bone,side*.098,.28)
    form([x*.94,-2.84*jaw,.02],[.6,.44*jaw,.61],bone,side*.38)
   }
   const ex=side*1.06*w,ey=1.71+.21*side*s.maskOdd,r=.78*s.maskEyes*(1+.149*side*s.maskOdd)
   form([ex,ey,.88],[1.29*r,1.21*r,.46],socket,side*.27)
   form([ex,ey+.77*r,.96],[1.41*r,.41*r,.49],bone,side*(.19+.19*s.maskOdd))
   form([ex,ey-.86*r,1.04],[1.03*r,.17*r,.16],bone,-side*.15)
   if(s.maskPop>.015){
     const pop=Math.min(1,s.maskPop*1.63)
     const z=.83+.76*s.maskPop
     form([ex,ey,z],[1.02*r*pop,.99*r*pop,.83*r*pop],enamel)
     const px=ex+side*s.maskLook*r*.41,py=ey-r*(.22+.074*s.maskOdd*side)
     const front=z+r*pop*(.792-.054*s.maskLook*s.maskLook)
     form([px,py,front],[.45*r*pop,.48*r*pop,.103*r*pop],iris,0,0,.72)
     form([px,py,front+.094*r*pop],[.263*r*pop,.27*r*pop,.071*r*pop],pupil,0,0,.72)
     form([px-.09*r*pop,py+.124*r*pop,front+.158*r*pop],[.066*r*pop,.081*r*pop,.024*r*pop],highlight,0,0,.52)
   }
   form([side*.215,.64,1.34],[.097+.21*s.maskPop,.18+.21*s.maskPop,.26+s.maskPop*.16],bone,.32*side,.08)
   form([side*.17,.535,1.624+s.maskPop*.16],[.113,.21,.094],crease,-.38*side,0,.65)
   for(let j=0;j<4;j++){
     form([side*(1.93*w+.16*j),.34+.058*Math.cos(j),.96-.036*j],[.047,.172-.018*j,.049],crease,-side*.34,0,.46)
   }
 }
 for(let i=0;i<s.maskFangs;i++){
    const u=(i+.5)/s.maskFangs*2-1
    const h=s.maskBite*(.53+.18*Math.sin(i*1.89)*s.maskOdd+.164*Math.abs(u))
    form([u*2.04*w,.11-h*.5,.86-.31*u*u],[1.98*w/s.maskFangs,h*.76,.27],tooth,s.maskOdd*.22*Math.sin(7.37*i),.35,.69)
 }
}
