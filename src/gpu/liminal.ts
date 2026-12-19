import type {Settings} from '../sim/settings'
import {masonry,type Triangle} from './architecture'

const tile=100, concrete=101, metal=102, frame=103, light=104, arrow=105, stripe=106, glazed=107
// Coordinates of the main waterfall at release. The weir sits just below
// the stream. An open hall keeps the real channel available behind it.
const axis=-.72, start=-3.26
export function poolHall(s:Settings,tri:Triangle,preview=false){
 if(!s.hallBays)return
 const {face,block}=masonry(tri)
 const bays=Math.round(s.hallBays), span=s.hallLength, roof=s.hallHeight, deck=s.hallDeck
 const width=s.hallWidth, pier=s.hallBeam, arc=Math.min((span-pier)*.63*s.hallArch,roof-deck-.82)
 const aisles=Math.round(s.hallAisles)
 const wing=2.5+aisles*span, end=start+bays*span, middle=(start+end)/2
 const extent=width+wing, length=bays*span
 const depth=9
 function grounded(x:number,top:number,z:number,w:number,d:number,finish:number){
   block(x,(top-depth)/2,z,w,top+depth,d,finish,true)
 }
 grounded(axis,-s.depth,middle,extent*2+.2,length+.2,tile)
 if(s.hallBack){
   if(!s.riverEnabled){
    grounded(axis,6.36,start-1.22,extent*2,2.37,tile)
    block(axis,6.354,start-.23,Math.min(width*2,8),.083,.65,metal)
    block(axis,6.23,start-.004,Math.min(width*2,8),.17,.085,frame)
    block(axis,roof-.1,start-1.5,extent*2,.23,3,concrete)
    block(axis,(roof+6.2)/2,start-2.71,extent*2,roof-6.17,.32,frame)
    for(const side of [-1,1]){
      block(axis+side*(width+wing/2),6.46,start-.93,wing,.24,1.8,concrete)
      block(axis+side*(width+wing/2),roof-.28,start-2.34,wing,.032,.1,light)
    }
   }
 }else{
   // The falling water emerges from a suspended supply header.
   block(axis,6.63,start-.2,2*width,.23,.57,metal)
   block(axis,(roof+6.69)/2,start-.37,2*width,roof-6.69,.15,concrete)
 }
 // A dark end gallery makes reverse views legible from the pool.
 block(axis,(roof-depth)/2,end+.75,extent*2,roof+depth,.2,concrete)
 const coverage=s.hallCeiling*extent
 for(const side of [-1,1]){
   const tank=axis+side*(width+wing/2)
   grounded(tank,deck,middle,wing,length,tile)
   block(axis+side*(width+.018),deck-.046,middle,.097,.105,length,glazed)
   block(axis+side*extent,(roof-depth)/2,middle,.26,roof+depth,length+.71,tile)
   block(axis+side*(extent-coverage/2),roof+.17,middle,coverage,.34,length+.48,concrete)
   for(let j=0;j<=aisles;j++){
     const x=axis+side*(width+.24+j*span)
     for(let i=0;i<=bays;i++){
       const z=start+i*span
       grounded(x,roof+.03,z,pier,pier,tile)
       block(x,deck+.13,z,pier+.113,.27,pier+.113,glazed)
       block(x,roof-.34,z,pier+.21,.36,pier+.18,concrete)
       if(i===bays)continue
       const zc=z+span/2
       block(x,roof-.22,zc,pier,.44,span,concrete)
       if(arc>0){
         const steps=preview?6:16
         const radius=(span-pier)/2
         const l=x-pier/2,r=x+pier/2
         const y=roof-.431,top=y+.006
         for(let step=0;step<steps;step++){
            const a=Math.PI*step/steps,b=Math.PI*(step+1)/steps
            const za=zc-radius*Math.cos(a),zb=zc-radius*Math.cos(b)
            const ya=y-arc*(1-Math.sin(a)),yb=y-arc*(1-Math.sin(b))
            face([l,ya,za],[l,yb,zb],[l,top,zb],[l,top,za],tile)
            face([r,ya,za],[r,top,za],[r,top,zb],[r,yb,zb],tile)
            face([l,ya,za],[r,ya,za],[r,yb,zb],[l,yb,zb],tile)
         }
       }
       // A pair of inset tubes beneath a diffuser and a dark housing.
       const lamp=x+side*(j===aisles?1.07:span*.5)
       const size=span*.48
       if(Math.abs(lamp-axis)>extent-coverage||j===0){
         const tx=j===0?x-side*(pier*.5+.065):lamp
         const ty=roof-(j===0?.68:.132)
         block(tx,ty,zc,.36,.13,size+.12,frame)
         for(const sign of [-1,1])block(tx+sign*.077,ty-.072,zc,.069,.047,size,light)
       }
     }
   }
   for(let j=0;j<s.hallRails;j++){
     if((j%2?1:-1)!==side)continue
     const z=start+span*(.53+Math.floor(j/2))
     if(z>end-.56)break
     const x=axis+side*(width-.25)
     for(const edge of [-1,1]){
       const p=z+edge*.334
       block(x,deck-.47,p,.062,2.06,.062,metal)
       block(x+side*.26,deck+.56,p,.58,.062,.062,metal)
       block(x+side*.51,deck+.264,p,.062,.59,.062,metal)
     }
     for(let rung=0;rung<5;rung++)block(x,deck-.17-rung*.287,z,.1,.048,.676,metal)
   }
 }
 for(let i=0;i<=bays;i++){
   const z=start+i*span
   block(axis,roof-.15,z,extent*2,.3,.27,concrete)
   if(i<s.hallSigns){
      const x=axis+(i%2?1:-1)*(width-1.12), height=roof-1.24
      block(x,height,z,1.29,.53,.137,frame)
      block(x,height,z,1.17,.434,.182,arrow)
      for(const dx of [-.48,.48])block(x+dx,height+.61,z,.025,.83,.025,metal)
   }
 }
 for(let i=0;i<Math.min(bays*2,s.hallStairs);i++){
   const side=i%2?1:-1
   const thread=Math.floor(i/2)
   const z0=start+(thread+.09)*span
   const x=axis+side*(width+Math.min(2.31,wing*.58))
   const w=Math.min(2.14,wing*.61),h=Math.min(s.hallStep,roof-deck-.8)
   const steps=Math.ceil(h/.179),d=span*.72/steps
   for(let step=0;step<steps;step++){
     const y=deck+h*(step+1)/steps,z=z0+(steps-step-.5)*d
     block(x,(deck+y)/2,z,w,y-deck,d+.001,tile,true)
     block(x,y-.016,z+d*.47,w,.033,.042,stripe)
   }
   block(x,deck+h/2,z0-.27,w,h,.54,tile,true)
   block(x,deck+h+.91,z0-.34,w*.57,1.82,.085,frame)
   block(x,deck+h+1.85,z0-.275,w*.58,.04,.075,light)
 }
}
