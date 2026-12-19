import {sessionNotes} from './audio-design'
import {cascade,dissolve,shoot} from './shoot'
import type {Settings} from './settings'
import type {SlideOptions} from './slides'

// Keep one musical phrase in view for a whole shot. Camera beats are slow
// enough to leave space for the hi-hats, granular water and call responses.
const ambient=shoot({
  frameRadius:14.55,framePitch:6,frameY:3.19,frameX:-.28,fov:46,
  drift:.15,fallFlutter:.44,fallSpread:.065,fallSmoothing:.28,
  shapeA:'Sine',rateA:.037,depthA:6,shapeB:'Smooth random',rateB:.07,depthB:7,
  shapeC:'Sine',syncC:true,divisionC:16,depthC:7,shapeD:'Triangle',rateD:.017,depthD:10,
},['headphones','electronic','sessions','sound design'])

function track(name:string,description:string,sound:keyof typeof sessionNotes,patch:Partial<Settings>,exit:SlideOptions,tags:string[]){
  return ambient(name,description,sessionNotes[sound],sound,{
    ...patch,routes:{audioOrbit:1,audioPlayhead:2,audioVowel:8,...patch.routes}
  },exit,tags)
}
export const frequencies=[
  track('Under the Mango Trees','01 · Dub on a flooded terrace','Sunken orchard',{
    region:'Sea arch',theme:'Lagoon',terrainSeed:871,backdrop:'Spruit sunrise',horizonStyle:'Tropical karst',
    sky:'Sunlight',sun:18,elevation:21,
    riverEnabled:true,riverWidth:3.9,palms:8,palmHeight:1.06,palmDroop:1.09,
    birds:5,flight:.74,leafFall:17,grass:63,hemp:48,pollen:447,
    rayFocus:1.21,rayPrism:1.7,mist:36,frameRadius:16.1,framePitch:12.4,frameYaw:12,frameY:2.74,
    tintWaterHue:176,tintWaterAmount:24,exposure:-.72,routes:{sway:1,caustics:4},
  },dissolve(33,5.6),['Androcell','efflorescence','dub','macaws']),
  track('Bees in the Amp','02 · Stepping bass and bright grains','Amber circuit',{
    region:'Pyramids',theme:'Amber',terrainSeed:318,sky:'Sunset',backdrop:'Sunset clouds',horizonStyle:'Dune sea',
    liquid:'Honey',liquidB:'Water',liquidMix:27,mixPattern:.86,mixSwirl:1.2,flow:12.4,waterfallShape:'Serpentine',fallBend:.66,
    frameRadius:17.7,frameYaw:-9,framePitch:5,frameY:3.79,bed:'Copper',foliage:false,
    glitter:763,glitterSize:15,glitterSpread:.18,glitterGain:1.16,shutter:.16,trailThreshold:.83,
    sun:18,elevation:13,flare:.57,exposure:-1.01,routes:{mixSwirl:1,glitterSpin:4,flare:8},
  },cascade(27,4.3,21,-8),['Androcell','honey','psy dub']),
  track('Through the Other Side','03 · Two voices trading places','Split horizon',{
    sky:'Nebula',backdrop:'Violet dusk',theme:'Liquid neon',region:'Basalt needles',bed:'Ametrine',
    space:'Saddle',warp:.2,pattern:'Lissajous',amplitude:.32,frequency:1.32,rate:.17,
    liquid:'Plasma',liquidB:'Liquid metal',liquidMix:31,mixPattern:.82,mixScale:1.9,
    waterfallShape:'Split fan',fallFlare:1.29,lip:1.16,frameYaw:9,frameY:3.38,
    frameRadius:15.7,framePitch:2,rayFocus:1.46,flow:13,exposure:-.71,
    keyPower:25,keyX:-3,keyY:3.7,keyZ:-.8,keyColor:.99,keyHue:340,keyCone:165,
    fillPower:18,fillHue:188,fillX:2.28,fillZ:-.81,fillColor:.95,lampMist:.39,
    routes:{mixSpeed:2,fallGap:4,audioSynthFM:1,detailGain:4},
  },{mode:'Ring mod',hold:22,out:1.01,in:1.08,ringCount:18,ringBend:9,ringCycles:-1.6},['Infected Mushroom','Converting Vegetarians','The Other Side','psytrance']),
  track('The Spores Have Clocks','04 · Polyrhythm in the undergrowth','Clockwork spores',{
    sky:'Moonlight',backdrop:'Aurora',region:'Cedar ravine',theme:'Orchid',
    terrainSeed:626,mushroom:'Mixed grove',fungi:55,spores:78,capGlow:2.13,bioGlow:1.82,
    fungus:.64,fungusGlow:.78,fungusScale:.43,fungusHue:169,mossCover:1.32,lichen:.31,
    alienHue:278,efflorescence:.41,frameRadius:9.7,frameY:1.62,frameZ:.96,framePitch:6.4,frameYaw:-15,
    aperture:9,focus:9,focusPull:2.7,fStop:1.6,rain:24,weather:'Drizzle',glitter:345,glitterHue:311,
    depthC:12,routes:{capGlow:4,alienHue:1,audioSynthSweep:2,focus:8},exposure:-.66,
  },dissolve(23,3.6,8),['Infected Mushroom','Converting Vegetarians','The Other Side','microbreaks','psychedelic mushrooms']),
  track('Shallow End, 3:17 AM','05 · Tape chords at the pool','Poolside VHS',{
    region:'Open highlands',backdrop:'Violet dusk',sky:'Sunset',theme:'Aero glass',waterfallShape:'Curtain',flow:14.3,
    palms:7,riverEnabled:false,palmTint:22,frameYaw:2,framePitch:-1,frameY:4.36,frameRadius:16.7,
    foreground:.19,skyPower:1.16,filter:'VHS',filterMix:.55,stock:'Kodak Gold 200',filmMix:.29,grain:8,
    skyDrift:.24,exposure:-.67,fillPower:22,fillX:3,fillZ:2,fillHue:302,fillColor:1,ambient:.61,
    routes:{filmMix:1,skyPower:4,grain:2},timeScale:.67,
  },dissolve(39,6.63),['Ambient Swim','Adult Swim','vaporwave','late night']),
  track('Garden on the Switchboard','06 · Concrete in bloom','Signal garden',{
    region:'Power station',theme:'Canopy',sky:'Sunset',backdrop:'Spruit sunrise',skyPower:.44,
    terrainSeed:614,windows:1.31,windowCoverage:84,windowKelvin:2990,gateLights:.61,
    frameRadius:14.3,frameY:6.6,frameYaw:13,framePitch:.3,frameX:.51,frameZ:-2.1,
    mossCover:1.42,vineWall:1,vineRock:.82,vineDensity:1,vineDrop:.96,vineSize:1.72,vineFruit:.72,vineGlow:.4,
    bloomHue:22,vineHue:96,propGrowth:1,mold:.33,lichen:.45,growSeconds:28,growWave:.43,growFront:.64,
    pollen:941,pollenSize:12,impactMist:46,flow:10.2,sun:16,elevation:17,exposure:-.75,
    routes:{vineWind:1,windowSpill:8,audioChantMotion:4},path:'Dolly',push:.05,
  },cascade(34,6,9),['Ambient Swim','Adult Swim','Brutal Garden','reclamation','time lapse']),
  track('Canticle for an Empty Roof','07 · A solo voice between columns','Cloister at dusk',{
    region:'Ancient ruins',theme:'Amber',sky:'Sunset',backdrop:'Violet dusk',terrainSeed:871,
    frameYaw:-13,frameY:3.5,frameRadius:17.2,framePitch:5.2,waterfallShape:'Horsetail',lip:.52,
    sun:33,elevation:12,skyPower:.82,foliage:true,grass:26,leafFall:27,mossCover:1.19,
    lichen:.49,propGrowth:.67,vineDensity:.43,vineDrop:.24,wind:.54,shafts:76,ambient:.73,
    grain:5,exposure:-.74,routes:{audioChantVibrato:2,shafts:8,skyPower:1},
  },dissolve(35,6.5),['chant','Gregorian','sacred','vocal']),
  track('The Choir below the Dam','08 · Parallel fifths in a concrete hall','The long aisle',{
    region:'Power station',theme:'Graphite',sky:'Moonlight',backdrop:'Deep space',foliage:false,terrainSeed:165,
    skyPower:.32,starlight:.037,tintShadowsAmount:21,tintShadowsHue:223,windows:1.46,windowCoverage:39,
    windowKelvin:4160,windowHaze:.66,gateLights:.81,frameRadius:18,framePitch:-3,frameYaw:0,frameY:6.73,
    frameX:0,stackHeight:.84,spray:34,flow:16,exposure:-.7,
    shutter:.32,trailMix:.62,trailThreshold:.9,routes:{windows:1,skyPower:4},
  },dissolve(39,7),['chant','organum','Gregorian','cathedral','drones']),
  track('Lanterns after Rain','09 · Woodblock and response','River lanterns',{
    region:'Bamboo grove',sky:'Moonlight',backdrop:'Violet dusk',theme:'Canopy',terrainSeed:821,
    frameRadius:12,frameY:2.35,framePitch:8,frameYaw:4,lip:.87,flow:8.64,wetness:98,wind:.18,
    leafFall:16,leafSize:.79,efflorescence:.23,glitter:386,glitterHue:42,glitterSpread:.055,
    glitterHeight:3.6,glitterGain:2.31,glitterSize:24,glitterFall:.02,glitterDrift:.32,
    lampMist:.59,keyX:-3,keyY:1.25,keyZ:1.63,keyPower:18,keyHue:33,keyCone:180,keyColor:.89,
    fillPower:9,fillHue:32,fillColor:.96,fillY:1.34,fillZ:-1,fillX:2.73,exposure:-.54,
    routes:{glitterGain:4,lampMist:8,audioChantReply:1}
  },cascade(33,5,7),['Thai chant','chant','antiphonal','bamboo']),
  track('The Birds Answer First','10 · A dawn chorus','Returning light',{
    region:'Open highlands',theme:'Lagoon',terrainSeed:623,backdrop:'Alpine valley',sky:'Sunlight',
    horizonStyle:'Forest rim',horizonHeight:.66,framePitch:5,frameRadius:17.7,frameYaw:6,frameY:4.18,
    skyPower:.68,sunlight:1.01,elevation:19,sun:17,birds:6,flight:.84,birdGlow:1.38,bloom:28,shafts:42,
    palms:3,foliage:true,shrubs:64,flow:12.43,foreground:.32,leafFall:12,exposure:-.53,
    mist:72,impactMist:42,routes:{mist:8,leafScatter:4,focusPull:1}
  },dissolve(37,6),['birds','ambient','answering voices']),
]
