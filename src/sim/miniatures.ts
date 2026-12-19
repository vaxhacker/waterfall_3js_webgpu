import {cascade,dissolve,shoot} from './shoot'

const still=shoot({
  theme:'Graphite',foliage:false,sky:'Sunlight',region:'Open highlands',
  drift:.08,bloom:13,flow:6,foam:36,mist:18,spray:24,wind:.1,
  pulse:0,vibrance:70,fallFlutter:.24,fallSpread:.01,fallSmoothing:.29,
  frameRadius:13.6,frameX:0,framePitch:4,fov:43,timeScale:.77,
  turbulence:.37,grass:0,ripple:35,breakup:.42,shrubs:0,
},['minimalist','stillness','slow cinema'])

export const miniatures=[
  still('Single Thread','White water · Slate','The high thread breaks just above its reflection.','Drones',{
    bed:'Slate',lip:.24,waterfallShape:'Horsetail',fallGather:83,fallBands:1,fallWaist:.46,fallFlare:.53,
    backdrop:'Open fields',terrainSeed:422,haze:1.23,vibrance:18,exposure:-.57,frameX:.77,frameYaw:9,frameY:3.36,
  },dissolve(18,5)),
  still('Three Measures of Chalk','Travertine · No wind','Three pale bands climb the wall while the pool holds still.','Rain glass',{
    region:'Redwall canyon',bed:'Marble',theme:'Polar',waterfallShape:'Curtain',
    fallBands:3,fallPleat:.03,fallGap:48,fallDirection:-.62,flow:9.3,lip:.67,frameRadius:15,
    frameY:3.38,framePitch:2,tintStoneAmount:72,tintStoneLightness:71,tintStoneSaturation:16,tintStoneHue:31,
    sky:'Sunset',sunlight:1.35,exposure:-.19,terrainSeed:415
  },cascade(16,4,3),['ascending','upward']),
  still('Red at a Distance','One planet · Quiet ice','A thin strip of moving water stays open as the banks ice over.','Airless sea',{
    region:'Lunar surface',sky:'Moonlight',bed:'Glacial ice',theme:'Lunar dust',
    backdrop:'Deep space',moonType:'Mars',moon:6.6,moonX:15,moonY:11,moonPhase:22,
    stars:.26,haze:.25,freeze:84,iceDrip:.16,lip:.48,frameRadius:16.8,framePitch:-3,frameY:4.3,
    frameX:.49,sunlight:1.28,vibrance:125,tintStoneAmount:50,tintStoneSaturation:6,terrainSeed:142,
  },dissolve(21,6)),
  still('The Sand Clock','Dry sand · Amber light','Watch fine dry grains turn a darker color at the foot of the drop.','Amber circuit',{
    liquid:'Sand',theme:'Amber',bed:'Sand',region:'Redwall canyon',horizonStyle:'Dune sea',horizonHeight:.62,
    sky:'Sunset',backdrop:'Sunset clouds',waterfallShape:'Hourglass',fallWaist:.16,fallFocus:52,lip:1.2,
    flow:13,frameRadius:14.4,frameY:2.9,framePitch:.5,frameYaw:-12,frameX:.46,
    mist:6,spray:12,sandGrain:.78,sandRidges:1.32,sandGlint:.62,sandWet:.17,terrainSeed:961,exposure:-.64,
  },{mode:'Iris',hold:16,in:1.7,out:2.2,irisEdge:78,irisX:52,irisY:52},['falling sand']),
  still('Nothing but Rings','Rain · Waterline','A few rings cross each other in a pool of dark stone.','Deep current',{
    flow:0,region:'Sea arch',bed:'Obsidian',sky:'Moonlight',backdrop:'Rogland night',
    autoSkip:true,skipInterval:7.2,skipHeight:.12,skipSpeed:6.1,skipRadius:.092,skipWidth:1.2,weather:'Drizzle',rain:24,ripple:112,rippleBands:2.46,mist:0,
    frameRadius:6.8,frameX:.26,frameY:.16,frameZ:2.7,framePitch:39,frameYaw:27,
    fillPower:8,fillZ:2,fillY:2.8,fillX:-1.4,fillHue:182,exposure:.32,timeScale:.6,
  },dissolve(24,6)),
  still('Unbroken Silver','Metal · A single bend','A silver ribbon twists into itself over a black mirror.','Stone radio',{
    liquid:'Liquid metal',region:'Basalt needles',bed:'Obsidian',waterfallShape:'Corkscrew',fallTwist:186,lip:.67,
    sky:'Moonlight',backdrop:'Aurora',theme:'Aero glass',skyPower:.64,vibrance:29,frameRadius:11,frameYaw:23,
    keyPower:31,keyX:-2.1,keyColor:.08,keyCone:151,exposure:-.35,flow:11.6,
  },cascade(17,5,7,-5)),
  still('Blue by Degrees','Glacier blue · Sixteen seconds','The last pale stream slowly closes as ice gathers on the lip.','Ice memory',{
    region:'Frozen moon',theme:'Polar',sky:'Moonlight',bed:'Glacial ice',freeze:48,iceHours:1,iceGrowth:2.3,frost:49,iceScatter:1.34,
    backdrop:'Snowy park',skyPower:.42,horizonStyle:'Glacier peaks',horizonHeight:.61,horizonDepth:1.1,
    terrainSeed:861,ambient:1.24,frameRadius:13.8,frameYaw:-28,framePitch:14,frameX:-.4,
    tintWaterHue:208,tintWaterSaturation:53,tintWaterAmount:61,ripple:14,
  },{mode:'Fade',hold:16,out:2.2,in:2.8,fadeLight:87,fadeHue:189,fadeTint:19,fadeInEase:.79,fadeBlur:19,fadeColor:10}),
  still('A Green Interval','Fern · Return to daylight','A low bank slowly puts out leaves. The last one opens just before the scene changes.','Returning light',{
    foliage:true,region:'Cedar ravine',backdrop:'Spruit sunrise',theme:'Canopy',lip:.49,terrainSeed:586,
    frameRadius:14.7,frameYaw:-12,framePitch:6,frameY:2.87,frameX:-1.1,waterfallShape:'Horsetail',fallGather:16,
    shrubs:32,grass:28,foreground:.31,growSeconds:18.5,growCycle:1,growWave:.49,growFront:-.88,plantAge:100,
    mossCover:1.18,vineDensity:.49,vineRock:1,vineDrop:.2,sun:14,elevation:26,shafts:47,
    aperture:11,focus:11.2,breath:.12,
  },dissolve(20,6),['plant growth','slow reveal']),
]
