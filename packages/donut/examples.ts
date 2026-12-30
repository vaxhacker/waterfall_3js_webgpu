import { nativeUV } from '@waterfallsim/donut/math/deform'
import { dropPin, pinColors, surveyFor, surveyPatch } from '@waterfallsim/donut/math/pins'
import { presetById } from '@waterfallsim/donut/math'
import { position, presetScene, type Scene } from '@waterfallsim/donut/scene'

/** An example can open a companion tool without editing anything, or apply
 * a single undoable experiment. Existing pin surveys are never replaced. */
export interface ToolExample {
  label:string
  tool:string
  apply?:(s:Scene)=>Partial<Scene>
}

export function toolExample(group:string,id:string,s:Scene):ToolExample {
  const at=(u:number,v:number)=>nativeUV(s.shapeId,{u,v})
  const wave=(key:string)=>presetScene(s,presetById(key)!)
  switch(group) {
    case 'wave-lab':
      return {label:'Try beats · 5 + 6',tool:'waves',apply:()=>({...wave('beat'),spread:'stripes'})}
    case 'gallery':
      return {label:'Morph two shapes',tool:'mix'}
    case 'surface':
      return {label:'Try raised ripples',tool:'relief',apply:()=>({...wave('one'),...position('disc'),
        spread:'rings',paint:'x',paintAll:false,relief:'x',reliefSize:2})}
    case 'measurement':
      if (id==='arc'||id==='compass') return {label:'Try '+(id==='arc'?'a quarter turn':'a full circle'),tool:id,
        apply:()=>({probe:at(.5,.5),loopSize:.18,arcStart:0,arcSweep:id==='arc'?90:360,measure:'off',showArc:true})}
      if (id==='pins' && !surveyFor(s).pins.length) return {label:'Try a pin triangle',tool:id,apply:()=>{
        let next=s
        for (const [p,color,name] of [[at(.06,.34),pinColors.Coral,'A'],[at(.25,.18),pinColors.Gold,'B'],
            [at(.41,.44),pinColors.Mint,'C']] as const) next={...next,...dropPin(next,p,color,name)}
        return surveyPatch(next,{closed:true})
      }}
      return {label:'Compare path & chord',tool:id==='protractor'?id:'ruler',
        apply:()=>({probe:at(.08,.3),probe2:at(.4,.5),pin:at(.24,.21),measure:'between',loopT:1,showArc:false})}
    case 'inspection':
      return {label:'Inspect the midpoint',tool:'inspector',apply:()=>({probe:at(.5,.5)})}
    case 'graphs':
      return {label:'Trace a standing wave',tool:'xy',apply:()=>({...wave('standing'),spread:'stripes',
        probe:at(.12,.4),lineAxis:'u',measure:'off'})}
    case 'analysis':
      return {label:'Integrate a half sine',tool:'calculus',apply:()=>({...position('donut'),mix:null,
        terms:[{...wave('one').terms[0]!,n:1}],spread:'stripes',component:'y',lineAxis:'u',lower:0,upper:.5,tangent:.125})}
    case 'library':
      return id==='guides'?{label:'Look up the maths',tool:'encyclopedia'}:{label:'Try a guided experiment',tool:'guides'}
    default:
      return id==='explorer'?{label:'Review your edits',tool:'history'}:{label:'Explore live values',tool:'explorer'}
  }
}
