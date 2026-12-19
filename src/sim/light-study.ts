import {cascade,dissolve,shoot} from './shoot'

const light=shoot({
  sky:'Moonlight',backdrop:'Rogland night',region:'Basalt needles',theme:'Liquid neon',fov:47,frameRadius:14.2,
  frameYaw:7,framePitch:4,frameY:3.4,skyPower:.25,sunlight:.21,ambient:.39,exposure:-.66,
  lampFlare:.59,lampMist:.84,lampReach:15,lampScatter:.47,flareCoating:.67,flareLength:1.33,
  mist:56,spray:50,impactMist:50,flareIris:.32,flareRing:.26,highlights:2.6,
},['lens','flare','cinematography','heavy lighting'])

export const lightStudy=[
  light('The Two Operators','Crossed beams · Wet basalt','Look for blue and magenta shadows separating inside the spray.','Night relay',{
    region:'Cedar ravine',keyPower:55,keyX:-2,keyY:4.8,keyZ:-1,keyHue:317,keyColor:.9,keyAzimuth:151,keyTilt:-8,keyCone:42,
    rimPower:42,rimX:3,rimY:4,rimZ:-.72,rimHue:188,rimColor:.88,rimAzimuth:-144,rimTilt:-27,rimCone:29,
    lampMist:1.3,lampFlare:.9,skyPower:.18,exposure:-.87,bloom:48,pollen:410,pollenHue:310,frameYaw:2,
  },cascade(13,3,17),['magenta','cyan']),
  light('Sundog Passage','Ice crystals · Sunlit veil','A solar pillar rises behind a narrow white fall. The two spots beside it are sundogs.','Ice memory',{
    region:'Frozen moon',theme:'Polar',sky:'Sunlight',foliage:false,bed:'Glacial ice',backdrop:'Snowy park',skyPower:.61,
    frameRadius:17,framePitch:-5,frameY:4.8,frameX:0,frameYaw:-3,sun:3,elevation:17,
    sunlight:1.13,ambient:.7,sundogs:1.64,parhelion:6.1,pillar:1.23,halo:1.26,haloWidth:1.2,
    flare:1.35,flareSize:1.14,flareStreak:1.73,flareLength:2.4,flareWidth:1.5,flareCount:7,
    freeze:28,iceVeins:.84,weather:'Snow',rain:8,exposure:-1.78,shafts:48,lip:.78,terrainSeed:725,
  },dissolve(14,3.8),['solar halo','ice']),
  light('Amber in the Bell Jar','Gold leaf · Optical glass','A few bright flecks pass the focus plane and dissolve into amber discs.','Dawn canopy',{
    region:'Bamboo grove',theme:'Amber',sky:'Sunset',backdrop:'Spruit sunrise',sun:22,elevation:24,ambient:.94,sunlight:1.29,skyPower:.73,
    frameRadius:20.5,framePitch:5,frameY:2.9,frameYaw:11,frameX:-.29,terrainSeed:432,
    keyPower:47,keyHue:38,keyColor:.91,keyX:-2.6,keyY:4.45,keyZ:.6,keyCone:118,glitter:679,
    glitterHue:42,glitterGain:1.55,glitterSpread:.08,glitterSize:21,glitterZ:4.1,glitterHeight:5.6,
    aperture:22,fStop:2,lensMm:50,bokeh:1.1,focus:15,focusPull:2.1,leafFall:23,leafScatter:.95,foreground:.53,
    exposure:-1.07,lampFlare:.39,lampMist:.63,waterfallShape:'Bell',fallFlare:1.3,
  },{mode:'Iris',hold:16,in:1,out:1.35,irisX:31,irisY:44,irisEdge:88},['glitter','50mm','bokeh']),
  light('Burning through the Glass','Coal bed · Steam','The wall catches the pulse of the coals. Douse them to replace the flames with steam.','Stone radio',{
    region:'Cavern',theme:'Volcanic glass',fire:true,shelter:'Deep cave',firePower:3.31,flame:1.93,flameGlow:1.37,
    flameTwist:128,flameSplit:1.24,fireDraft:.73,embers:93,ash:864,smoke:44,fuelLoad:1.4,sparkSize:6.6,
    frameRadius:8.4,frameX:-2.06,frameY:1.45,framePitch:9,frameYaw:9,frameZ:1.12,caveHeight:1.15,
    fillPower:19,fillX:2.44,fillY:3,fillZ:-1,fillHue:202,fillColor:.91,fillCone:150,
    lampMist:.55,lampFlare:.37,mist:26,flow:8.1,bloom:56,steam:152,exposure:-.92,
  },dissolve(15,3.7),['campfire','embers','steam']),
  light('Ultraviolet Orchard','Blacklight · Ghost fruit','The wet walls glow first. Purple flowers unfold above the floodlights.','Spore print',{
    region:'Ancient ruins',theme:'Orchid',backdrop:'Violet dusk',terrainSeed:344,foliage:true,
    vineSize:1.72,vineFruit:.9,bloomHue:290,vineHue:168,vineGlow:1.81,vineDrop:.84,vineDensity:1,vineWall:1,
    fungus:.39,fungusGlow:1.03,propGrowth:1,mossCover:1.25,lichen:.26,growSeconds:10,growFront:.71,
    keyPower:39,keyHue:278,keyColor:.96,keyZ:1,keyY:4.28,keyX:3,keyCone:132,
    fillPower:23,fillHue:165,fillColor:1,fillX:-3.6,fillY:1.48,fillZ:.44,fillRadius:1,
    frameRadius:13.1,frameYaw:-15,frameY:3.24,frameX:.2,fungi:18,capGlow:2.7,exposure:-1.12,
  },cascade(18,4,29,11),['foxfire','plant growth']),
  light('Parallax at Dam Seven','Searchlight · Rain','Floodlight moves across the spray while distant rooms appear behind the glass.','Signal garden',{
    region:'Power station',theme:'Graphite',backdrop:'Milky Way',terrainSeed:117,horizonStyle:'Basalt fjord',horizonHeight:.99,foliage:false,skyPower:.33,windows:1.78,windowCoverage:86,windowKelvin:2840,
    windowSpill:1.22,gateLights:1.14,stackBeacons:1.04,weather:'Rain',rain:17,wetness:100,
    stackHeight:.61,flareVeil:.43,frameRadius:21.4,frameY:6.21,framePitch:3.6,frameX:.27,frameYaw:-13,
    keyPower:73,keyHue:192,keyColor:.84,keyX:-4.3,keyY:7,keyZ:-2,keyTilt:-21,keyAzimuth:112,keyCone:42,
    lampMist:.8,lampTexture:.45,lampFlare:.61,flareRing:.52,flareLength:2.29,flareWidth:.8,
    rateA:.058,depthA:12,routes:{keyAzimuth:1},flow:17,exposure:-.82,
  },{mode:'Wipe',hold:15,out:.95,in:.94,wipeAngle:24,wipeEdge:65,wipeSlats:3},['substation','floodlight']),
  light('The Aperture Opens','Solar ghosts · High summer','Follow a row of glass reflections from the sun to the lower corner.','Poolside VHS',{
    sky:'Sunlight',region:'Sea arch',backdrop:'Sunset clouds',theme:'Aero glass',skyPower:.57,ambient:.87,sunlight:1.53,
    frameRadius:15,framePitch:-5,frameY:4.25,frameYaw:9,sun:2,elevation:19,flare:1.78,flareSize:1.24,flareStreak:2.1,
    flareCoating:.91,flareLength:2.36,flareWidth:1.92,flareCount:9,flareFringe:1.2,flareSpikes:14,
    shafts:118,waterfallShape:'Split fan',fallWaist:.71,palms:5,birds:4,birdGlow:1.4,exposure:-.85,terrainSeed:775,
  },dissolve(14,4),['solar','macaw']),
  light('Runway beneath the Tide','Light trails · Midnight','Each skip draws a thin turquoise arc. Follow the last one into the dark.','Deep current',{
    region:'Sea arch',theme:'Lagoon',skyPower:.41,backdrop:'Milky Way',galaxyGain:1.6,flow:6,
    rimPower:32,rimX:-2.71,rimY:3.5,rimZ:-1,rimHue:213,rimColor:.96,rimCone:131,rimAzimuth:170,rimTilt:-22,
    frameRadius:14.2,frameY:1.75,frameZ:1.1,framePitch:14,frameX:0,frameYaw:-4,aperture:3,focus:10,
    autoSkip:true,skipInterval:2.11,skipGlow:3.8,skipHue:179,skipSpeed:10.2,skipRadius:.12,
    shutter:.24,trailMix:.8,trailColor:.48,trailThreshold:.46,skipMist:1.2,exposure:-.42,bloom:61,
  },cascade(19,4,12,-6),['light painting','long exposure','skip']),
]
