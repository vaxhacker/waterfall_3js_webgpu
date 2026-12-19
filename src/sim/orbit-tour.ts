import {planetariumRecipes as world} from './planetarium'
import {cascade,dissolve,shoot} from './shoot'

// The overlooks and rivers are imagined. Each planet starts from the same
// recipe as its button in the inspector. Angles, color and time are staged.
const orbit=shoot({
  region:'Lunar surface',sky:'Moonlight',backdrop:'Milky Way',foliage:false,bed:'Slate',
  stars:.86,skyPower:.72,haze:.17,sunlight:.5,shafts:0,mist:9,
  frameY:4.74,frameZ:-1.6,fov:59,rockHeight:.48,rockWidth:.69,opening:2.65,
  drift:.1,panArc:3,tiltArc:.8,reflection:131,normal:59,fallGather:97,planetLight:2.8,ambient:.72,vibrance:112,
  rateA:.04,depthA:4,shapeA:'Sine',rateB:.02,depthB:5,shapeB:'Triangle',
},['planetarium','planets','planetary tour','solar system','space','imagined landscapes'])

export const orbitTour=[
  orbit('Mercury · Quicksilver','I · Crater rays','Liquid metal reflects the falls. Look for bright impact rays on the half-lit globe above them.','Airless sea',{
    ...world.Mercury,theme:'Graphite',terrainSeed:579,frameYaw:-15,frameX:2.23,framePitch:-10.7,frameRadius:15.85,
    longitude:-6,latitude:22,craters:1.53,skyYaw:44,skyPower:.47,galaxyTilt:-24,galaxyGain:2.31,
    sky:'Sunlight',sun:47,elevation:17,sunlight:.55,sunRadius:.84,flare:.15,flareFringe:.82,flareSpikes:10,shafts:12,
    liquid:'Liquid metal',liquidB:'Oil',liquidMix:15,mixPattern:.8,waterfallShape:'Split fan',fallArch:.35,fallGap:3,fallFlare:.69,fallWaist:.86,
    gravity:3.7,flow:9.1,lip:1.17,normal:44,foam:14,reflection:149,shutter:.03,
    keyPower:16,keyColor:.83,keyHue:192,rimPower:25,rimColor:.8,rimHue:27,ambient:.86,exposure:-.7,
    routes:{flare:1,fallFlutter:2},
  },dissolve(21,4),['Mercury','impact craters']),
  orbit('Venus · Sulfur Sky','II · The cloud deck','Dark streaks sweep through Venus’s clouds. An imagined river of lava cuts through the amber haze below.','Drones',{
    ...world.Venus,theme:'Amber',terrainSeed:238,frameYaw:10,frameX:-2.31,frameRadius:15.55,framePitch:-11.1,
    longitude:13,latitude:20,stars:.48,sky:'Sunset',skyYaw:74,skyPower:.21,skyDrift:.38,galaxyGain:1.21,galaxyTilt:17,sun:-31,elevation:17,
    shafts:26,flare:.16,sunlight:.55,haze:.78,region:'Basalt needles',bed:'Lava rock',tintStoneHue:36,tintStoneAmount:39,
    liquid:'Magma',waterfallShape:'Curtain',fallBands:4,fallGap:-5,fallPleat:.24,lip:1.4,magmaHeat:.57,crust:.75,
    gravity:8.87,flow:15.8,ash:460,rockWidth:.72,keyPower:14,keyColor:.85,keyHue:31,exposure:-.85,
    routes:{hazeClouds:1,magmaHeat:2},
  },cascade(24,5,18,-9),['Venus','atmosphere','sulfuric acid clouds']),
  orbit('Earth · The Blue Hour','III · City lights','Watch the city lights come on across the night side of Earth. Fireflies blink among the palms below.','Green return',{
    ...world.Earth,theme:'Canopy',terrainSeed:831,frameYaw:-8,frameX:1.11,frameRadius:14.9,frameY:4.35,framePitch:-10.5,fov:55,
    longitude:-9,latitude:21,region:'Open highlands',bed:'Mossy basalt',foliage:true,foreground:.31,shrubs:52,grass:44,
    autumn:14,leafFall:6,fireflies:332,flyGlow:.75,palms:4,palmHeight:.64,leafTransmission:1.26,
    waterfallShape:'Horsetail',fallWaist:1.72,fallFlare:1.87,fallArch:.39,flow:11.6,
    skyYaw:35,skyPower:.66,galaxyTilt:36,galaxyGain:2.21,sun:62,elevation:23,sunlight:.85,haze:.32,
    fillPower:7,fillHue:171,fillColor:.74,rimPower:18,rimHue:206,rimColor:.89,keyPower:11,keyHue:31,keyColor:.82,
    exposure:-.25,ambient:1.27,vibrance:98,routes:{limbPower:1,flyGlow:2},
  },dissolve(25,5),['Earth','Blue Marble','night lights']),
  orbit('Mars · Rust Tide','IV · A river of sand','Blue light cuts through the red dust. The imagined falls below Mars carry grains of sand past banks of red stone.','Stone radio',{
    ...world.Mars,theme:'Volcanic glass',terrainSeed:467,frameYaw:9.2,frameX:-2.78,framePitch:-10.8,frameY:4.55,frameRadius:16.8,fov:62,
    longitude:13,latitude:20,stars:.36,sun:-33,elevation:14,sunRadius:.59,sunlight:1.25,flare:.27,shafts:25,
    skyPower:.29,skyYaw:142,skyDrift:.46,galaxyGain:1.82,galaxyTilt:17,region:'Redwall canyon',bed:'Sandstone',rockWidth:.81,rockHeight:.43,
    horizonStyle:'Desert mesas',horizonHeight:.43,horizonDepth:.43,tintStoneHue:15,tintStoneSaturation:65,tintStoneAmount:41,
    liquid:'Sand',waterfallShape:'Bell',fallWaist:1.57,fallFlare:.78,fallArch:.5,sandGlint:1.38,sandRidges:1.43,sandWet:.28,
    tintWaterHue:23,tintWaterAmount:33,tintWaterSaturation:88,flow:12.1,gravity:3.71,ash:290,wind:.9,
    keyHue:29,keyColor:.91,keyPower:34,rimPower:36,rimHue:13,rimColor:.82,fillPower:14,fillHue:17,fillColor:.84,
    ambient:1.36,exposure:-.35,vibrance:102,routes:{aerialHaze:1,sandGlint:2},
  },cascade(22,5,25,19),['Mars','red planet','dust storm','blue sunset']),
  orbit('Jupiter · The Turning Sea','V · Belts and zones','Two currents of ivory and copper twist beneath the striped clouds of Jupiter. Watch for a small moon crossing the disc.','Deep current',{
    ...world.Jupiter,theme:'Amber',terrainSeed:127,frameYaw:-22,frameX:2.97,framePitch:-11.9,frameY:4.61,frameRadius:16.4,
    longitude:1,latitude:25,moon:2.2,moonType:'Cratered',moonX:-18,moonSpeed:1.43,moonPhase:82,moonY:24,
    skyPower:.49,skyYaw:46,galaxyTilt:-24,galaxyGain:2.3,sun:84,planetLight:1.1,region:'Frozen moon',bed:'Glacial ice',rockHeight:.4,
    liquid:'Water',liquidB:'Honey',liquidMix:49,mixPattern:.77,mixScale:1.8,mixSpeed:-.57,
    waterfallShape:'Corkscrew',fallTwist:-92,fallWaist:1.23,fallGap:-17,flow:18.3,gravity:5.92,foam:53,lip:1.33,
    whirlSpeed:3.21,whirlZ:4.1,whirlDepth:.43,whirlArms:4,whirlRadius:2.21,whirlFoam:.64,
    keyHue:28,keyColor:.92,keyPower:21,rimHue:23,rimColor:.65,rimPower:17,exposure:-.5,vibrance:99,
    routes:{mixBias:1,fallTwist:2},
  },cascade(25,5,24,-26),['Jupiter','Great Red Spot','moon transit']),
  orbit('Saturn · Between the Rings','VI · The Cassini Division','A sliver of dark sky divides Saturn’s bright rings. Their shadow cuts a second arc across the clouds.','Ambient drift',{
    ...world.Saturn,theme:'Lunar dust',terrainSeed:834,frameYaw:17,framePitch:-12.9,frameRadius:16.8,frameX:-3.47,frameY:5.33,fov:62,
    longitude:1,latitude:22.1,rockHeight:.41,galaxyTilt:-24,skyYaw:28,skyPower:.67,galaxyGain:1.67,sun:-69,
    liquid:'Methane',temperature:-170,boilingPoint:-161.5,waterfallShape:'Veil',fallWaist:.97,fallFlare:.94,lip:1.49,
    gravity:1.47,flow:7.1,fallDirection:.69,glitter:390,glitterSize:12,glitterHue:44,glitterFall:.06,
    keyPower:12,keyColor:.84,keyHue:191,rimPower:29,rimColor:.89,rimHue:193,fillPower:19,fillHue:31,fillColor:.78,
    exposure:-.35,ambient:1.19,routes:{ringPitch:1,earthTilt:1,glitterGain:2},
  },dissolve(27,5),['Saturn','rings','Cassini Division']),
  orbit('Uranus · Sideways Light','VII · The tilted sea','The rings stand nearly upright. Beneath them a ribbon of mint-green light climbs from the pool to the ice.','Ice memory',{
    ...world.Uranus,theme:'Lagoon',terrainSeed:372,frameYaw:4,frameX:-2.86,frameRadius:15.5,framePitch:-14,frameY:5.5,fov:63,
    longitude:15,latitude:20.8,region:'Frozen moon',bed:'Glacial ice',backdrop:'Aurora',skyPower:.38,skyYaw:7,skyRise:-.07,stars:.48,
    liquid:'Plasma',liquidB:'Methane',liquidMix:63,mixPattern:.41,waterfallShape:'Hourglass',fallWaist:1.78,fallFlare:1.2,fallDirection:-.68,
    gravity:4.23,flow:7.7,freeze:31,frost:42,tintWaterAmount:34,tintWaterHue:161,tintWaterSaturation:84,
    weather:'Snow',rain:18,flakes:.5,fluff:59,glitter:350,glitterHue:164,glitterFall:0,glitterSize:9,glitterGain:1.15,
    keyPower:14,keyColor:.92,keyHue:165,rimPower:19,rimHue:209,rimColor:.8,sun:-76,sunlight:.35,
    ambient:.74,exposure:-.65,routes:{fallDirection:1,limbPower:2},
  },dissolve(23,5),['Uranus','ice giant','rings']),
  orbit('Neptune · Eye of the Wind','VIII · The outer blue','White streamers wind around a dark eye. Below them the last river of the journey falls in a long blue curve.','Sounding',{
    ...world.Neptune,theme:'Polar',terrainSeed:627,frameYaw:-27,frameRadius:15.1,frameX:2.77,frameY:4.56,framePitch:-9.4,
    longitude:7,latitude:19.7,bed:'Obsidian',skyPower:.64,galaxyTilt:-41,galaxyGain:2.2,skyYaw:72,skyDrift:-.54,
    liquid:'Methane',temperature:-170,boilingPoint:-161.5,liquidB:'Plasma',liquidMix:19,mixPattern:.9,mixScale:1.31,
    waterfallShape:'Serpentine',fallWave:-1.05,fallWaist:1.53,fallFlare:1.4,gravity:4.6,flow:10.7,wind:.8,foam:69,
    planetLight:1.6,fillPower:22,fillHue:254,fillColor:.88,keyPower:19,keyHue:194,keyColor:.94,rimPower:36,rimHue:213,rimColor:.86,
    sun:69,sunlight:.35,groundFog:52,exposure:-.45,vibrance:102,routes:{stormEye:1,limbPower:2},
  },dissolve(27,6),['Neptune','ice giant','cyclone','dark spot']),
]
