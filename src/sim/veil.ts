import {defineDials} from './dials'
import type {Settings} from './settings'

// All three layers can stand alone. A zero radius, opacity or instance
// count removes that layer and its contribution to the lighting rig.
export const veil=defineDials({
  lunarRadius:[0,'Great moon radius',0,36,.1,'°','Set the angular radius of a second, cratered moon. Zero removes it and its light.'],
  lunarAzimuth:[-17,'Moon bearing',-180,180,.1,'°','Turn the great moon around the horizon. Zero faces the head of the falls.'],
  lunarElevation:[15,'Moon altitude',-45,90,.1,'°','Raise the great moon above the ridgeline. Negative values put it below the horizon.'],
  lunarPhase:[-19,'Great moon phase',-180,180,.1,'°','Move from a waxing crescent through a full moon at zero to a waning crescent.'],
  lunarHue:[208,'Moon hue',0,360,1,'°','Tint the bright highlands, the atmospheric glow and the reflected light together.'],
  lunarPower:[1.7,'Moon radiance',0,8,.01,'×','Set the brightness of the sunlit face. Zero leaves a dark disc against the sky.'],
  lunarHalo:[1,'Moon corona',0,4,.01,'×','Scatter light from the illuminated rim into the surrounding air.'],
  lunarSpill:[.68,'Moonlight on the falls',0,4,.01,'×','Light water and wet stone from the direction of the great moon. Its apparent area and phase also affect the light.'],
  lunarRoll:[16,'Moon rotation',-180,180,.1,'°','Rotate the crater field and the line between night and day on the disc.'],
  lunarRelief:[1,'Crater relief',0,2,.01,'×','Bring out dark lava plains, bright impact rays and the relief of crater rims.'],
  lunarAsh:[.12,'Earthshine',0,1,.01,'','Reveal the shadowed surface with soft reflected light, most visible at crescent phases.'],
  lunarCloud:[.37,'Passing clouds',0,2,.01,'×','Draw thin banks of cloud across the great moon. Sky drift controls their travel.'],

  veilDensity:[0,'Canopy density',0,3,.01,'×','Hang translucent folds across the sky. The moon and stars shine through at low density.'],
  veilBearing:[-5,'Canopy bearing',-180,180,.1,'°','Move the point where the folds gather around the horizon.'],
  veilHeight:[32,'Canopy altitude',0,90,.1,'°','Lift the highest point of the canopy toward the zenith.'],
  veilSpan:[46,'Canopy span',8,135,.1,'°','Set the angle from the gathering point to the lowest part of the drape.'],
  veilSag:[22,'Canopy sag',0,72,.1,'°','Deepen the hanging curve between the support and the open sky.'],
  veilBillow:[1,'Billowing',0,2,.01,'×','Vary the depth of the folds and the movement of the fabric.'],
  veilFolds:[7,'Silk folds',1,24,1,'','Gather the fabric into a few broad folds or many fine pleats.'],
  veilSpeed:[.16,'Canopy wind',-2,2,.01,'×','Set the speed and direction of the travelling ripples. Zero holds the canopy still.'],
  veilHue:[40,'Silk hue',0,360,1,'°','Tint the light caught in the folds and the suspended threads.'],
  veilGlow:[.66,'Silk backlight',0,4,.01,'×','Light the underside of the folds. Zero leaves the canopy in silhouette.'],
  veilFringe:[.55,'Loose threads',0,2,.01,'×','Lengthen the irregular streamers trailing below the edge of the canopy.'],
  veilHaze:[.42,'Valley light',0,1,.01,'','Carry the color of the canopy through the distant haze, whitewater and ambient light.'],

  shardCount:[0,'Suspended crystals',0,64,1,'','Set the number of floating six-sided crystals. Zero removes them and their light.'],
  shardX:[-.67,'Crystal center X',-8,8,.01,'m','Move the group across the stream.'],
  shardY:[2.34,'Crystal height',.1,12,.01,'m','Move the center of the group above the pool.'],
  shardZ:[1.5,'Crystal center Z',-6,12,.01,'m','Move the group downstream, toward the viewing bank.'],
  shardLength:[1.23,'Crystal length',.05,5,.01,'m','Set the tip-to-tip length of the largest crystals.'],
  shardWidth:[.17,'Crystal width',.02,.65,.01,'×','Change the width relative to length, from fine needles to broad prisms.'],
  shardTilt:[18,'Crystal tilt',-140,140,.1,'°','Lean the tips away from the center. Negative angles turn them inward.'],
  shardVariation:[.61,'Crystal variation',0,1,.01,'','Break up the symmetry with differences in length, tilt and spacing.'],
  shardRadius:[3.46,'Orbit radius',0,10,.01,'m','Spread the crystals into a ring around their common center.'],
  shardSpread:[1.72,'Height spread',0,8,.01,'m','Separate the crystals vertically and set how far they bob as they orbit.'],
  shardAngle:[20,'Orbit angle',-180,180,.1,'°','Rotate the whole group. With one crystal, place it along the orbit.'],
  shardSpeed:[2.4,'Orbit speed',-48,48,.1,'°/s','Carry the crystals around the ring. Reverse the motion with a negative value or freeze it at zero.'],
  shardHue:[216,'Crystal hue',0,360,1,'°','Choose the color emitted by the crystals and reflected by the pool.'],
  shardPower:[3.28,'Crystal radiance',0,10,.01,'×','Brighten the light inside the facets. Zero leaves dark reflective crystal.'],
  shardGlow:[1,'Crystal aura',0,4,.01,'×','Scatter colored light around the tips and the brighter facets.'],
  shardSpill:[1,'Crystal light spill',0,5,.01,'×','Cast the moving light of the crystal ring onto nearby water, plants and stone.'],
})

export const veilRecipes={
  'Blue moon':{lunarRadius:14,lunarAzimuth:-17,lunarElevation:15,lunarPhase:-12,lunarHalo:1.34},
  'Ash crescent':{lunarRadius:16,lunarAzimuth:13,lunarElevation:16,lunarPhase:124,lunarAsh:.25,lunarHue:35,lunarRoll:42,lunarPower:2.71},
  'Gold silk':{veilDensity:1.52,veilHeight:27,veilSag:24,veilSpan:38,veilHue:38,veilGlow:1.28,veilHaze:.68},
  'Black silk':{lunarRadius:13,lunarHue:24,lunarPower:2.13,lunarAzimuth:14,veilDensity:2.12,veilHeight:26,veilGlow:.17,veilFringe:1.28,veilHue:31},
  'Sapphire':{shardCount:11,shardPower:4.22,shardHue:217,shardLength:1.75,shardSpill:1.34},
  'Star crown':{shardCount:16,shardLength:1.14,shardSpread:.1,shardVariation:.13,shardTilt:38,shardY:4.65,shardRadius:2.14,shardHue:188,shardSpeed:-5.1},
  'Moonfall':{lunarRadius:16,veilDensity:.75,veilHeight:32,veilHue:197,veilGlow:.43,shardCount:9,shardGlow:1.34},
  'Clear':{},
} satisfies Record<string,Partial<Settings>>

export function veilUniforms(s:Settings){
  const rad=Math.PI/180
  return [
    s.lunarRadius*rad,s.lunarAzimuth*rad,s.lunarElevation*rad,s.lunarPhase*rad,
    s.lunarHue*rad,s.lunarPower,s.lunarHalo,s.lunarSpill,
    s.lunarRoll*rad,s.lunarRelief,s.lunarAsh,s.lunarCloud,
    s.veilDensity,s.veilBearing*rad,s.veilHeight*rad,s.veilSpan*rad,
    s.veilSag*rad,s.veilBillow,s.veilFolds,s.veilSpeed,
    s.veilHue*rad,s.veilGlow,s.veilFringe,s.veilHaze,
    Math.round(s.shardCount),s.shardX,s.shardY,s.shardZ,
    s.shardLength,s.shardWidth,s.shardTilt*rad,s.shardVariation,
    s.shardRadius,s.shardSpread,s.shardAngle*rad,s.shardSpeed*rad,
    s.shardHue*rad,s.shardPower,s.shardGlow,s.shardSpill,
  ]
}
