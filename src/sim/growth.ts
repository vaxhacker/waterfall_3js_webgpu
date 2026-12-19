import {defineDials} from './dials'
import type {Settings} from './settings'

export const growth=defineDials({
 plantAge:[100,'Growth progress',0,100,.1,'%','Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props.'],
 growSeconds:[0,'Growth duration',0,180,.1,'s','Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider.'],
 growCycle:[0,'Regrowth loop',0,1,.01,'','Blend from a single growth cycle to a repeating rise and retreat.'],
 growWave:[.24,'Germination scatter',0,.98,.01,'','Vary start times between individual clusters. At zero they all emerge together.'],
 growFront:[0,'Growth wave',-1,1,.01,'','Send a wave of growth from the water toward the banks. Negative values grow toward the water.'],
 mossCover:[1,'Moss carpet',0,2,.01,'×','Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet.'],
 mossScale:[1,'Moss patch size',.05,4,.01,'m','Group moss into small scattered spots or large connected islands.'],
 mossHue:[90,'Moss hue',0,360,1,'°','Change the moss from deep olive to a more exotic color.'],
 mossPile:[.65,'Moss pile',0,2,.01,'×','Build up the fine normal texture and rim light of the moss cushion.'],
 lichen:[0,'Lichen colonies',0,1,.01,'','Grow tightly clustered crusts on bare faces, with a pale irregular rim.'],
 lichenSize:[.27,'Lichen size',.03,1.8,.01,'m','Control the characteristic size of lichen colonies.'],
 lichenHue:[39,'Lichen hue',0,360,1,'°','Choose the color of lichen deposits.'],
 mold:[0,'Mold spread',0,1,.01,'','Stain sheltered pockets with irregular clusters of dark mold.'],
 moldHue:[163,'Mold hue',0,360,1,'°','Tint dense spores where moisture accumulates.'],
 moldFuzz:[.54,'Mold fuzz',0,2,.01,'×','Raise the soft veil around damp clusters.'],
 growthWet:[.52,'Dampness bias',0,1,.01,'','Favor shaded wet patches, including fresh splashes and rain.'],
 fungus:[0,'Mycelium',0,1,.01,'','Spread fine branching fungal filaments across rock, concrete and wood.'],
 fungusScale:[.53,'Mycelium scale',.08,3,.01,'m','Change the spacing between branching veins.'],
 fungusGlow:[0,'Foxfire',0,6,.01,'×','Add light to the growing tips and threads of mycelium.'],
 fungusHue:[158,'Foxfire hue',0,360,1,'°','Set the hue of luminous fungal filaments.'],
 propGrowth:[0,'Overgrown structures',0,1,.01,'','Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible.'],
 vineDensity:[0,'Climbing vines',0,1,.01,'','Populate supported surfaces with rooted creepers. Turn Foliage on to show the leaf geometry.'],
 vineDrop:[0,'Hanging vines',0,1,.01,'','Drape pendant leaves from ledges and cliff edges.'],
 vineReach:[1,'Vine reach',0,1,.01,'','Stop vines partway up a wall or let them reach the top of each support.'],
 vineSize:[1,'Ivy leaf size',.12,2.8,.01,'×','Grow individual ivy blades from their joints along the stem.'],
 vineWind:[.48,'Ivy flutter',0,3,.01,'×','Let leaf tips sway in the wind while each root stays attached.'],
 vineHue:[106,'Ivy hue',0,360,1,'°','Set the dominant color of climbing leaves.'],
 vineFruit:[.23,'Creeper flowers',0,1,.01,'','Open small groups of flowers as a shoot reaches maturity.'],
 bloomHue:[328,'Creeper flower hue',0,360,1,'°','Tint flowers on mature climbing shoots.'],
 vineGlow:[0,'Flower glow',0,5,.01,'×','Set the emission of luminous flowers growing along the vines.'],
 vineWall:[.58,'Vine wall coverage',0,1,.01,'','Control the share of roots attached to man-made structures.'],
 vineRock:[.76,'Vine cliff coverage',0,1,.01,'','Control the share of roots attached to natural stone.'],
})
export const growthRecipes={
 'Orangery':{propGrowth:.92,mossCover:1.1,lichen:.39,vineDensity:.95,vineWall:1,vineRock:.23,vineSize:1.34,vineDrop:.63,vineHue:96,vineFruit:.64},
 'Rain forest':{propGrowth:.68,mossCover:1.45,lichen:.24,mold:.42,fungus:.21,vineDensity:.78,vineDrop:.97,vineSize:1.38,vineHue:112,vineRock:.97,growthWet:.34},
 'Foxfire':{propGrowth:.86,lichen:.54,lichenHue:177,mold:.3,fungus:.76,fungusGlow:3.15,vineDensity:.67,vineDrop:.61,vineHue:162,vineFruit:.55,vineGlow:1.8,bloomHue:258},
 'Reclaim':{propGrowth:1,mossCover:1.32,lichen:.52,vineDensity:1,vineDrop:.83,vineWall:1,vineRock:.58,vineSize:1.44,growSeconds:18,growCycle:1,growWave:.52,growFront:.69},
 'Salt air':{mossCover:.28,lichen:.68,lichenHue:34,lichenSize:.42,propGrowth:.77,mold:.27,moldFuzz:1.3},
 'Bare stone':{mossCover:0}
} satisfies Record<string,Partial<Settings>>

export function growthAt(s:Settings,time:number){
 if(!s.growSeconds)return s.plantAge/100
 const u=time/s.growSeconds
 const cycle=.5-.5*Math.cos(u*Math.PI)
 return (Math.min(1,u)*(1-s.growCycle)+cycle*s.growCycle)*s.plantAge/100
}
export function growthUniforms(s:Settings,time:number){
 const rad=Math.PI/180
 return [growthAt(s,time),s.growWave,s.growFront,s.growthWet,
  s.mossCover,s.mossScale,s.mossHue*rad,s.mossPile,
  s.lichen,s.lichenSize,s.lichenHue*rad,s.propGrowth,
  s.mold,s.moldHue*rad,s.moldFuzz,s.fungus,
  s.fungusScale,s.fungusGlow,s.fungusHue*rad,s.vineDensity,
  s.vineDrop,s.vineReach,s.vineSize,s.vineWind,
  s.vineHue*rad,s.vineFruit,s.bloomHue*rad,s.vineGlow,
  s.vineWall,s.vineRock,0,0]
}
