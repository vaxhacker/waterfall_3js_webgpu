import {dissolve,shoot} from './shoot'
import type {ReelScene} from './reels'

// The station repeats one destination. Turn around to see the other
// platform and only reveal the two tracks together in the last shot.
const platform=shoot({
 region:'Open highlands',bed:'Marble',theme:'Graphite',sky:'Sunlight',backdrop:'Spruit sunrise',
 hallBays:9,hallLength:4.6,hallAisles:2,hallDeck:.46,hallHeight:8.3,
 hallRails:0,hallSigns:0,hallMist:.19,hallArch:.86,tileWidth:.48,tileWear:.18,
 transitGates:9,transitInset:0,trolleyCars:1,trolleyRate:.023,transitRate:.051,trolleyHue:5,trolleyTint:.89,
 foliage:false,flow:4.7,lip:.69,sideJets:0,foam:28,mist:14,spray:8,
 ambient:1.31,skyPower:.62,sunlight:.18,haze:.23,ripple:12,bloom:12,grain:0,
 panArc:1.7,tiltArc:.4,drift:.1,breath:0,basin:52,depth:2.2,
 audioRoom:3,audioReverb:46,audioRoot:60,
},['The Return Ticket','surreal','maze','trolley','railway','Paul Kirchner','Kirchener Paul','Kirchner Paul','Kirchner','Kirchener','Paul'])

const night={
 sky:'Moonlight',backdrop:'Violet dusk',theme:'Aero glass',
 trolleyCars:2,trolleyLight:1.6,ambient:.62,skyPower:.36,exposure:-.45,grain:6,flow:2.1,
 tubeFault:.14,tileTint:.41,
} as const

export const ticketTour:ReelScene[]=[
 platform('Platform Zero','I · The flooded concourse','The water climbs the wall. Two arrows point to zero above every turnstile.','Drones',{
  look:'Comic ink',printChroma:0,inkLift:0,printPaper:0,lineWeight:.55,lineDetail:.46,lineThreshold:.07,
  monoMix:1,monoTint:0,monoBlack:.09,monoWhite:.72,monoGamma:1.04,
  etchMix:.14,etchPitch:7.9,etchBlack:.34,etchAngle:-32,etchRipple:.08,etchFlow:.27,
  etchCross:.19,etchFlecks:.04,etchSkip:.04,etchColor:.12,
  ink:.96,inkLevels:4,inkShadow:.64,inkBias:.16,hatching:.41,crossHatch:.42,inkDots:0,hatchScale:5.5,
  printLight:.91,tileTint:.59,tileHue:215,fallDirection:-.68,hallStairs:4,tubePower:.91,
  ambient:.58,exposure:-.15,flow:6.3,hallWidth:5.22,transitInset:.03,
  trolleyX:1.98,trolleyY:.26,trolleyZ:2.14,trolleyTravel:.59,
  frameX:-.65,frameY:2.17,frameZ:1,frameYaw:-11,framePitch:-3.5,frameRadius:10.6,fov:54,
 },dissolve(24,4),['black and white','thin ink','monochrome','comic strip']),
 platform('All Change','II · The transfer','Each gate admits you to the queue for the next gate.','Poolside VHS',{
  ...night,look:'Comic ink',ink:.68,hatching:.19,inkDots:.13,lineWeight:.5,inkLevels:7,
  inkBias:.05,printPaper:.31,printChroma:.8,
  hallAisles:3,hallDeck:.18,hallLength:5.09,hallWidth:4.3,hallMist:.35,
  tubeHue:268,tubeTint:.44,tubePower:1.1,tileHue:258,bloom:13,
  transitInset:1.97,transitHue:47,transitLight:1.18,
  trolleyX:-2.77,trolleyY:.18,trolleyZ:8.29,trolleyTravel:1.68,trolleyHue:7,
  frameX:-7.1,frameY:1.78,frameZ:10,frameYaw:179,framePitch:-.4,frameRadius:9.95,fov:54,panArc:.55,
 },dissolve(20,3),['ticket','turnstile','queue','violet']),
 platform('Up Service','III · The overhead line','The signal changes. A train rolls along the ceiling above the flooded concourse.','Night relay',{
  ...night,frameYaw:170,frameRadius:8.9,frameZ:9.2,framePitch:-10,frameY:3.83,fov:61,
  hallWidth:5.14,transitInset:.01,transitLight:.7,
  trolleyOverhead:1,trolleyY:7.38,trolleyX:-2.09,trolleyZ:10.03,trolleyTravel:1.27,
  transitInverted:1,trolleyHue:188,transitHue:42,
  tileHue:186,tubeHue:175,tubeTint:.53,tubePower:1.4,hallMist:.49,bloom:21,
 },dissolve(23,4),['overhead','inverted track','art deco','night']),
 platform('The Return Ticket','IV · The terminus','Your train is coming back. So is the one you left on the ceiling.','The long aisle',{
  trolleyTwin:1,trolleyX:2.28,trolleyY:.56,trolleyZ:3.8,trolleyTravel:1.27,trolleyRate:.022,
  frameY:4.15,frameZ:1.7,framePitch:0,frameYaw:0,frameRadius:14.75,fov:57,panArc:.7,tiltArc:.1,
  hallDeck:.15,hallWidth:5.37,hallLength:4.35,hallArch:1.17,hallCeiling:.73,hallHeight:8.16,
  hallMist:.08,transitGates:3,transitInverted:1,
  tileHue:48,tileTint:.38,tubeHue:34,tubeTint:.62,tubePower:1.2,exposure:-.3,flow:7.4,
  sunlight:1.1,skyPower:.72,elevation:66,sun:89,
 },dissolve(23,4),['return line','twins','platform']),
]
