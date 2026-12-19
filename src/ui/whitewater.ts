import {waterRecipes,whitewater} from '../sim/whitewater'
import type { ParameterBankSpec } from './parameter-bank'

export const sprayBank:ParameterBankSpec={
 title:'whitewater',
 help:'Choose a starting point for the fall and plunge pool. Foam and mist controls stay where you set them.',
 recipes:waterRecipes,base:whitewater.defaults,
 fields:['airPath','airPockets','frothSize','sideJets'],
 groups:[
   {title:'Moving threads',fields:['threadScale','fallShear','threadSoftness','rollWater']},
   {title:'Impact & plume',fields:['plumeHeight','plumeSpread','impactWidth','foamVeins']},
 ]
}
