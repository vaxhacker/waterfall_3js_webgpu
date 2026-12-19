import {defineDials} from './dials'
import type {Settings} from './settings'

export const effluent=defineDials({
 scum:[.67,'Surface scum',0,1.5,.01,'','Gather suspended waste into rafts along the foam.'],
 flocSize:[1,'Clump scale',.08,6,.01,'m','Grow or shrink the mottled patches of sediment and the broken edges of the slick.'],
 flocTravel:[.67,'Scum travel',-2,2,.01,'×','Carry scum down the pool or pull it back toward the falls.'],
 sludge:[.81,'Suspended sludge',0,1,.01,'','Increase dark suspended sediment in sewage. The specular layer rides above it.'],
 wasteGlow:[1.08,'Effluent glow',0,6,.01,'×','Drive the glow of the fictional toxic liquid. Strong settings give the bloom filter bright filaments to spread.'],
 wasteFlecks:[.68,'Luminous flecks',0,2,.01,'×','Concentrate the brightest fluorescent streaks into the edges of the stirring field.'],
 wastePulse:[0,'Pulse depth',0,1,.01,'','Modulate the toxic emission at the selected pulse rate.'],
 wasteRate:[.23,'Pulse frequency',.01,3,.01,'Hz','Set the number of glow cycles per second.'],
})
export const effluentRecipes={
 'Storm drain':{scum:.41,flocSize:.45,flocTravel:1.26,sludge:.66},
 'Stagnant':{scum:1.35,flocSize:2.61,flocTravel:.02,sludge:.98},
 'Reactor leak':{wasteGlow:1.91,wasteFlecks:1.68,wastePulse:.57,wasteRate:.17},
 'Dead channel':{wasteGlow:.18,wasteFlecks:.13,scum:1.22}
} satisfies Record<string,Partial<typeof effluent.defaults>>
export function effluentUniforms(s:Settings){
 return [s.scum,s.flocSize,s.flocTravel,s.sludge,s.wasteGlow,s.wasteFlecks,s.wastePulse,s.wasteRate]
}
