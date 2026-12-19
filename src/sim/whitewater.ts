import { defineDials } from './dials'
import type { Settings } from './settings'
import {designerUniforms} from './designer'

export const whitewater=defineDials({
 threadScale:[1,'Thread frequency',.12,3,.01,'×','Pack more narrow streams across the same lip. The smallest strands soften as the camera moves away.'],
 fallShear:[.71,'Velocity variation',0,2,.01,'×','Offset travel between adjacent paths. Set zero to make the falling bands arrive together.'],
 threadSoftness:[1,'Thread softness',0,3,.01,'×','Blend fine strands where many cross a pixel to reduce flicker. Raise this for a silkier look.'],
 rollWater:[.85,'Turbulent curl',0,2,.01,'×','Roll moving streaks into small billows as the water breaks up.'],
 airPath:[.77,'Aeration distance',.05,1.8,.01,'×','Set the fraction of flight needed to build an opaque white cascade. A long path keeps the crest clearer.'],
 airPockets:[.91,'Air pockets',0,2,.01,'×','Vary entrained air in traveling patches of the falling sheet.'],
 frothSize:[1,'Froth size',.15,3,.01,'×','Grow the bright patches within the moving whitewater.'],
 sideJets:[1,'Side jets',0,1,.01,'','Fade secondary streams without narrowing the main lip. Gathering still brings them together in shaped falls.'],
 plumeHeight:[1.09,'Plume height',0,3,.01,'×','Lift mist above the impact line. Mist density and Spray control its visibility.'],
 plumeSpread:[1,'Plume spread',.05,2.5,.01,'×','Expand the spray sideways as it leaves the pool.'],
 impactWidth:[1,'Impact depth',.2,3,.01,'×','Broaden the pressure band and impact foam along the current. The same footprint feeds the wave solver.'],
 foamVeins:[.8,'Foam streaks',0,1.6,.01,'×','Open gaps between streaks of whitewater in the plunge pool.'],
})
export const waterRecipes={
 'Fine lace':{threadScale:1.86,fallShear:.51,threadSoftness:1.14,airPath:.87,airPockets:1.08,frothSize:.5,foamVeins:1.35},
 'Flood mist':{airPath:.45,airPockets:1.37,frothSize:1.55,plumeHeight:2.17,plumeSpread:1.61,impactWidth:1.57,foamVeins:.47},
 'Silk veil':{threadScale:.48,threadSoftness:2.57,rollWater:.18,fallShear:.12,sideJets:.07,airPockets:.25,airPath:1.14,plumeHeight:.45,plumeSpread:.54},
 'Broken glass':{threadScale:.78,rollWater:1.7,fallShear:1.51,airPath:1.48,airPockets:1.82,impactWidth:.71,foamVeins:1.15},
 'Natural spray':{},
} satisfies Record<string,Partial<typeof whitewater.defaults>>

// Reduced form of sculptFall at the pool. For a twisted jet, rotate
// the impact axes and compress the span with the same bounded z travel.
export function landingShape(s:Settings,shape=designerUniforms(s)) {
 const mix=shape[0]
 const turn=shape[6]*Math.PI*2
 const dx=1+mix*(Math.cos(turn)-1)
 const dz=mix*Math.sin(turn)
 const length=Math.hypot(dx,dz)
 const scale=1+(Math.min(2.5,shape[1])-1)*mix
 const half=(s.riverEnabled?1.95:1.815)*s.lip*(.94+s.fallSpread)*scale
 return [half*length,shape[12]*mix,shape[13]*mix,shape[14]*mix,
   length<.001?1:dx/length,length<.001?0:dz/length,s.impactWidth,s.reach*(1-.48*Math.sqrt(s.freeze/100))] as const
}
export function primaryOnly(s:Settings,shape=designerUniforms(s)){
 return shape[0]*shape[11]>=.87 || !s.sideJets
}
export function sprayUniforms(s:Settings,shape=designerUniforms(s)){
 return [s.threadScale,s.fallShear,s.threadSoftness,s.rollWater,
   s.airPath,s.airPockets,s.frothSize,s.sideJets,
   s.plumeHeight,s.plumeSpread,Number(primaryOnly(s,shape)),s.foamVeins,
   ...landingShape(s,shape)]
}
