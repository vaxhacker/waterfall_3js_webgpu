import { divineNotes } from './audio-design'
import { beatPresets } from './rhythm'
import { cascade,dissolve,shoot } from './shoot'

// The carrier, voices and reverbs are ordinary sound controls. Like every
// scene these stay silent until the listener explicitly enables output.
const halo=shoot({
  theme:'Orchid',sky:'Nebula',region:'Outer space',foliage:false,
  backdrop:'Milky Way',galaxyGain:1.67,bed:'Opal',haze:.38,bloom:45,highlights:3.2,
  frameRadius:14.2,frameY:3.2,frameX:0,framePitch:7,fov:48,flow:11.78,exposure:-.81,
  rateA:.046,shapeA:'Sine',depthA:6,rateB:.019,depthB:9,shapeB:'Triangle',
  syncC:true,divisionC:16,depthC:9,shapeC:'Sine',rateD:.03,depthD:4,shapeD:'Smooth random',
},['Divine Moment of Truth','DMT carrier','psychedelic','mandala','fractal'])
export const truth=[
  halo('Divine Moment of Truth','I · The ascending tone',divineNotes['Divine Moment of Truth'],'Divine Moment of Truth',{
    backdrop:'Aurora',space:'Orbit',warp:.28,pattern:'Kaleidoscope',folds:7,amplitude:.58,
    liquid:'Plasma',waterfallShape:'Corkscrew',fallDirection:-.67,fallTwist:244,
    demo:'Kaleidoscope',demoMix:.83,demoFolds:7,demoRate:.096,demoScale:1.17,
    detailLayers:6,detailGain:.62,whirlSpeed:-3.2,whirlDepth:.58,whirlArms:7,
    tintWaterAmount:46,tintWaterHue:283,glitter:726,glitterHue:201,glitterSpread:.46,
    routes:{detailScale:1,demoScale:2,glitterHue:8,audioCarrierSweep:4},
  },cascade(24,8,41,22),['carrier tone','reverse waterfall']),
  halo('Prism Tide','II · White light splits',divineNotes['Prism tide'],'Prism tide',{
    theme:'Liquid neon',region:'Sea arch',bed:'Ametrine',backdrop:'Violet dusk',sky:'Sunset',
    framePitch:56,frameY:.3,frameZ:1.88,frameX:-.54,frameRadius:9.7,foam:42,sun:4,elevation:21,foliage:true,foreground:.2,
    whirlSpeed:5.74,whirlDepth:.15,whirlFoam:1.46,whirlDraw:1.17,whirlRadius:1.43,whirlX:-.54,whirlZ:2.15,whirlArms:5,
    rayFocus:2.5,raySpread:2,rayPrism:4.8,caustics:1.56,rayDepth:1.1,
    demo:'Liquid glass',demoRate:.38,demoScale:1.07,demoMix:.2,
    keyPower:19,keyHue:329,keyColor:.96,keyCone:140,keyX:-2,keyZ:-.7,
    fillPower:38,fillHue:179,fillColor:.78,fillY:2,fillZ:.4,fillX:2.8,
    routes:{raySpread:1,rayPrism:8,demoRate:2,whirlDraw:4,audioOrbit:4},
  },cascade(26,5,32,-58),['whirlpool','caustics']),
  halo('Folded Halo','III · The well inside the bell',divineNotes['Folded halo'],'Folded halo',{
    frameYaw:21,framePitch:9,region:'Pyramids',space:'Klein bottle',pattern:'Helix',warp:.73,rate:.21,
    liquid:'Liquid metal',liquidB:'Plasma',liquidMix:44,mixPattern:.81,mixScale:2.18,mixSpeed:-.74,
    waterfallShape:'Bell',fallFlare:1.55,fallWaist:.4,pi:3.68,
    demo:'Kaleidoscope',demoFolds:12,demoMix:.95,demoScale:1.4,demoRate:-.121,folds:12,
    detailLayers:7,detailGain:.72,detailDrift:.18,backdrop:'ASCII sky',codeDensity:.63,codeHue:34,codeDream:.28,codeRows:22,codeRefresh:.77,
    shutter:.13,trailTint:291,trailColor:.6,trailThreshold:.86,exposure:-.56,
    routes:{pi:1,demoScale:2,mixBias:4,audioCarrierOffset:8},
  },{mode:'Ring mod',ringCount:11,ringColor:67,ringCycles:2.6,ringBend:14,hold:23,out:1.9,in:2.1},['pi','Klein bottle']),
  halo('Clear Return','IV · The far shore',divineNotes['Clear return'],'Clear return',{
    theme:'Lagoon',region:'Open highlands',bed:'Marble',terrainSeed:943,sky:'Sunlight',backdrop:'Spruit sunrise',
    skyPower:.73,frameRadius:17.8,frameY:3.6,frameYaw:-6,framePitch:3.9,horizonStyle:'Forest rim',horizonDepth:1.24,
    sun:8,elevation:16,shafts:71,ambient:1.13,flow:8,fallSpread:.04,foliage:true,shrubs:64,leafFall:9,
    growSeconds:21,growWave:.54,growFront:.6,hemp:49,birds:3,glitter:252,glitterFall:.08,glitterSize:9,
    routes:{mist:2,pollenLight:4,leafScatter:1,audioChantMotion:8},
  },dissolve(32,8),['daybreak','peaceful']),
]

const breaks=shoot({
  theme:'Liquid neon',sky:'Moonlight',region:'Power station',foliage:false,backdrop:'Deep space',
  frameRadius:16.48,framePitch:5,frameX:0,frameY:3.61,fov:48,skyPower:.51,exposure:-.78,ambient:.57,
  audioTempo:128,tempo:128,audioBeat:10,audioSynth:41,audioSynthTone:1230,audioSynthPeak:7,
  audioSynthSweep:82,audioSynthGlide:42,audioSynthTune:-5,audioSynthFM:14,audioDrive:57,
  syncA:true,divisionA:4,shapeA:'Sine',depthA:9,syncB:true,divisionB:16,shapeB:'Triangle',depthB:10,
  syncC:true,divisionC:8,shapeC:'Sine',depthC:7,rateD:.109,shapeD:'Smooth random',depthD:9,
},['Into K-Space','Chemical Brothers','big beat','breaks','psychedelic'])

// Sixteen bars at 128 BPM per shot, including its exit.
function beat(name:keyof typeof beatPresets) {
  return {...beatPresets[name],tempo:128,audioTempo:128,audioEuclid:57}
}
export const kSpace=[
  breaks('Into K-Space','Pressure door · 128 BPM','A four-beat kick turns the gate lights into a slow pulse.','Amber circuit',{
    ...beat('Four floor'),region:'Power station',stackHeight:.6,frameRadius:17,frameY:5.51,
    keyPower:37,keyX:-3.59,keyZ:.27,keyY:4.27,keyColor:.93,keyHue:23,keyCone:101,
    rimPower:39,rimX:3.12,rimY:6,rimZ:-.49,rimColor:.95,rimHue:221,rimCone:129,
    lampMist:1.06,lampFlare:.59,windows:2.36,gateLights:1.25,bloom:47,waterfallShape:'Curtain',flow:15.8,
    routes:{gateLights:1,windows:2,lampFlare:4,audioSynthTone:2},
  },{mode:'Bitshift',hold:28.5,out:.75,in:.75,bitRows:79,bitLoss:5,bitSteps:13,bitShift:58}),
  breaks('Broken Orbit Club','Split beat · Spiral river','Bass and two opposing currents pull the mirrored sky into the water.','Split horizon',{
    ...beat('Broken orbit'),theme:'Orchid',region:'Lunar surface',sky:'Nebula',backdrop:'Red eclipse',
    space:'Vortex',warp:.61,pattern:'Ripple tunnel',frequency:1.31,amplitude:.56,bed:'Chrome',
    frameRadius:11.4,frameY:.7,frameZ:1.2,framePitch:48,flow:10,foam:30,whirlSpeed:7.2,whirlZ:2.13,whirlDepth:.09,whirlRadius:1.51,
    whirlDraw:2.19,whirlArms:4,whirlFoam:1.17,waterfallShape:'Corkscrew',fallTwist:-189,
    audioSynthPattern:2,audioSynthFM:37,audioDrive:65,exposure:-.45,shutter:.09,
    routes:{frequency:2,whirlSpeed:1,detailGain:8,audioSynthPeak:4},
  },cascade(26.25,3.75,63,-61)),
  breaks('The Floor Drops Out','Kaleidoscope · Acid green','The liquid changes direction inside an eight-sided shaft. The beat stays at 128.','Clockwork spores',{
    ...beat('Signal box'),region:'Basalt needles',space:'Möbius strip',theme:'Arcade phosphor',sky:'Nebula',
    liquid:'Plasma',liquidB:'Oil',liquidMix:28,mixPattern:.82,
    demo:'Kaleidoscope',demoMix:.88,demoRate:-.32,demoFolds:8,demoScale:.98,
    frameRadius:13,pattern:'Kaleidoscope',folds:8,waterfallShape:'Hourglass',fallWaist:.36,fallDirection:-.94,
    backdrop:'Matrix rain',codeGlow:2,codeHue:83,codeSpeed:1.54,codeRows:22,
    tintWaterHue:104,tintWaterSaturation:96,tintWaterAmount:72,detailGain:.63,
    rate:.31,amplitude:.41,audioSynthPattern:3,audioSynthFM:58,audioSwing:21,exposure:-.42,
    routes:{codeHue:4,amplitude:2,demoScale:1,audioSynthTone:4,audioDrive:8},
  },{mode:'Ring mod',hold:28.125,out:.9375,in:.9375,ringCount:17,ringBend:31,ringCycles:-4,ringColor:63}),
  breaks('Pale Blue Exit Sign','Downshift · Daybreak loop','A breakbeat rolls under a slower bass figure as the last city lights go out.','Tape dub',{
    ...beat('Tidal step'),region:'Sea arch',theme:'Aero glass',backdrop:'Violet dusk',sky:'Sunset',
    sun:13,elevation:11,skyPower:1.14,framePitch:4,frameYaw:9,frameRadius:14,frameY:2.2,
    foliage:true,palms:6,palmSway:1.62,flow:9.7,autoSkip:true,skipInterval:3.75,
    skipGlow:1.67,skipHue:188,skipShape:'Disc',skipColor:'Lapis',shutter:.28,trailTint:209,trailColor:.68,
    fillPower:24,fillY:3.18,fillZ:1.3,fillHue:190,fillColor:.97,fillRadius:1.13,lampMist:.46,
    filter:'VHS',filterMix:.31,exposure:-.51,audioSynthPattern:1,audioSynth:27,audioDrive:27,
    routes:{audioSynthTone:2,fillPower:4,trailGain:1,filmMix:8},
  },dissolve(24.375,5.625)),
]
