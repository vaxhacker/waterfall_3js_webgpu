import {veil,veilRecipes} from '../sim/veil'
import type {ParameterBankSpec} from './parameter-bank'

export const veilBank:ParameterBankSpec={
  title:'moonfall',
  help:'Raise the moon, hang a canopy or suspend crystals over the pool. Each layer fades out at zero. The recipes change only these three layers.',
  recipes:veilRecipes,base:veil.defaults,
  fields:['lunarRadius','veilDensity','shardCount'],
  groups:[
    {title:'Great moon',open:true,fields:['lunarAzimuth','lunarElevation','lunarPhase','lunarRoll','lunarRelief','lunarHue','lunarPower','lunarHalo','lunarAsh','lunarCloud','lunarSpill']},
    {title:'Silk canopy',fields:['veilBearing','veilHeight','veilSpan','veilSag','veilBillow','veilFolds','veilSpeed','veilHue','veilGlow','veilFringe','veilHaze']},
    {title:'Floating crystals',fields:['shardX','shardY','shardZ','shardLength','shardWidth','shardTilt','shardVariation','shardRadius','shardSpread','shardAngle','shardSpeed','shardHue','shardPower','shardGlow','shardSpill']},
  ]
}
