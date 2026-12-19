import {cascade,dissolve,shoot} from './shoot'
import {maskRecipes} from './mask'
import {printRecipes} from './printmaking'
import {sunRecipes} from './suns'

const comix=shoot({
 theme:'Aero glass',region:'Open highlands',sky:'Sunlight',backdrop:'Spruit sunrise',look:'Comic ink',
 lineWeight:1.12,ink:1,inkDots:.06,inkShadow:.07,hatching:.16,inkLevels:6,
 printPaper:.23,printChroma:1.21,lineDetail:.28,inkLift:.035,misprint:0,
 flow:9.1,sideJets:0,reach:1.08,pulse:0,grain:0,exposure:-.25,bloom:12,
 frameRadius:15.6,framePitch:-6.2,frameY:4.78,frameZ:-2,frameX:-.72,
 fov:52,tiltArc:1.1,panArc:3.4,drift:.15,foliage:false,spray:46,mist:37,
},['Paper Current','illustration','underground comics','graphic','ink'])

export const inkCurrent=[
 comix('The Big Drip','I · Crooked teeth','The water comes through a crooked bite. The jaw is carved in the rock all the way around the outlet.','Clockwork spores',{
   ...maskRecipes['Big drip'],theme:'Graphite',maskScale:1.07,maskZ:-2.56,maskFangs:9,maskBite:.89,
   maskWidth:1.14,maskCrane:1.17,maskCheeks:1.06,maskPop:1.37,maskGlow:.19,
   frameYaw:6.1,frameRadius:13.2,framePitch:1.7,frameY:6.88,frameZ:-2.16,fov:48,
   sun:62,elevation:32,skyPower:.71,lip:.74,threadScale:2.76,fallShear:1.18,
   etchMix:.62,etchRipple:1.31,etchFlecks:1.06,etchPitch:8.6,etchBlack:.45,etchSkip:.23,etchFlow:1.63,
   monoMix:.93,monoTint:.16,monoHue:41,monoBlack:.045,monoWhite:.92,inkShadow:0,
   keyPower:39,keyX:-2.6,keyY:10,keyZ:3,keyHue:54,keyColor:.26,ambient:1.38,maskPatina:.73,
 },dissolve(21,4),['Basil Wolverton','Wolverton','grotesque','spaghetti','stippling','caricature']),
 comix('The Apricot Sea','II · The low desert','A nearly empty planet hangs above the channel. Only a hairline separates the mesas from the sky.','Split horizon',{
    ...sunRecipes['Amber twin'],theme:'Polar',sky:'Sunlight',backdrop:'Violet dusk',region:'Pyramids',
    bed:'Sandstone',terrainSeed:515,skyPower:1.18,horizonStyle:'Desert mesas',horizonHeight:.51,
    sunBSize:8.63,sunBAzimuth:22,sunBAlt:19,sun:-59,elevation:21,rockHeight:.41,rockWidth:.6,
    frameYaw:-13.4,framePitch:-11.4,frameX:1.77,frameY:4.72,frameRadius:19.4,fov:58,
    lineWeight:.63,lineDetail:.08,lineThreshold:.18,inkHue:212,inkLift:.27,inkShadow:0,
    hatching:.02,printChroma:.87,inkDots:0,printPaper:.12,inkLevels:8,inkBias:.23,exposure:.17,
    tintWaterAmount:67,tintWaterHue:192,tintStoneAmount:45,tintStoneHue:28,ambient:1.15,
    colorBands:.39,bandCount:7,bandArc:188,bandHue:245,bandKey:.07,bandTone:.58,bandLift:.33,
 },dissolve(25,5),['Mœbius','Moebius','Mobius','Jean Giraud','ligne claire','French comics','desert','pastel']),
 comix('A Quiet Appetite','III · A garden stares back','A wide eye and its twin watch an ascending veil. The shadows bend around the stems.','Spore print',{
    ...maskRecipes['Garden idol'],maskFangs:0,maskWidth:1.16,maskOdd:.88,maskJaw:.39,maskPop:1.22,maskScale:1.28,
    theme:'Canopy',region:'Bamboo grove',foliage:true,grass:34,hemp:0,shrubs:21,tendrils:22,
    mushroom:'Fly agaric',fungi:52,fungusSize:1.66,spores:18,foreground:.12,
    frameYaw:-9.6,frameY:5.98,framePitch:-4.2,fov:53,frameRadius:13.9,
    fallDirection:-.84,monoMix:1,monoSteps:6,monoWhite:.855,monoBlack:.07,
    etchMix:0.65,etchPitch:7.6,etchBlack:0.4,etchFlow:1.04,etchRipple:1.22,etchCross:.8,etchFlecks:0,
    printLight:.71,printAngle:27,lineWeight:1.71,inkLevels:3,inkShadow:.16,skyPower:.75,
   rockHeight:0.71,
 },cascade(23,6,11),['Jim Woodring','Woodring','woodcut','black and white','surreal','garden']),
 comix('The Night Crew','IV · Flood shift','A burst of red catches on the wet factory wall. Underneath, a narrow stripe of oil travels toward the viewer.','IDM',{
   theme:'Volcanic glass',region:'Power station',sky:'Sunset',backdrop:'Violet dusk',cityTowers:31,
   cityWorks:.62,cityPipes:2,barrelCount:1,barrelZ:3.6,barrelPower:1.66,barrelFlame:1.48,
   liquid:'Water',liquidB:'Oil',liquidMix:24,mixPattern:1,mixSwirl:.48,
   inkShadow:.33,lineWeight:1.88,hatching:.42,inkDots:.31,dotPitch:7.1,printPaper:.32,misprint:1.1,
   frameRadius:15.8,frameZ:-2,framePitch:-12,frameYaw:-8,frameY:4.8,fov:56,
   monoMix:.84,monoBlack:.12,monoWhite:.81,monoSteps:4,glowInk:1.12,glowInkHue:5,
   glowInkEdge:.24,glowInkBreak:.19,glowInkThreshold:.69,glowInkSoft:.12,exposure:.06,
 },{mode:'Cut',hold:20,in:0,out:0},['Spain Rodríguez','industrial','underground comix','red ink']),
 comix('Inside the Petal','V · Six plates of sugar','A moving fold passes through the water. The colored layers open and close at different speeds.','Prism tide',{
   ...printRecipes['Sugar paper'],theme:'Orchid',bed:'Opal',region:'Sea arch',terrainSeed:81,
   liquid:'Plasma',foliage:true,fungi:64,mushroom:'Prism',fungusSize:2.45,alienHue:302,tendrils:30,
   frameYaw:7,framePitch:15,frameY:2.78,frameRadius:13.2,frameZ:1.23,
   julia:0.59,juliaX:-.766,juliaY:.097,juliaZoom:1.62,detailDrift:.029,
   whirlSpeed:4.5,whirlRadius:2.3,whirlArms:5,whirlDepth:.49,flow:8.2,
   colorBands:0.7,bandArc:321,bandHue:227,bandLift:.33,bandKey:.71,bandClock:.009,
   printChroma:1.27,inkLevels:6,inkLift:.15,inkHue:268,lineWeight:.8,inkDots:0,hatching:.04,
   printPaper:0.06,lineDetail:0.1,grain:0,
 },cascade(22,5,16,47),['Jesse Jacobs','Jessa Jacobs','psychedelic','Julia','fractal','color separation']),
 comix('Soft Circuit','VI · Electric orchard','In a canopy of cable and leaf, two grippers wait for fruit that never arrives.','Signal garden',{
   theme:'Arcade phosphor',region:'Open highlands',sky:'Nebula',backdrop:'Aurora',bed:'Jade',
   machineArms:2,machineLift:5.48,machineReach:.96,machineGrip:.74,machinePaintHue:53,machineLightHue:320,
   machinePods:4,machineGlow:1.8,machinePatina:.64,foliage:true,tendrils:33,fungi:48,mushroom:'Amethyst',
   vineDensity:.87,vineFruit:.93,vineDrop:.39,vineHue:125,spores:41,alienHue:317,
   framePitch:-4.1,frameYaw:12.6,frameY:4.42,frameZ:.8,frameRadius:13.5,flow:5.4,
   printChroma:1.68,printAngle:49,misprint:1.32,hatching:.28,inkLevels:5,dotPitch:5.1,inkDots:.29,
   colorBands:.53,bandHue:299,bandArc:262,bandKey:.26,bandLift:.18,bandCount:9,bandClock:.007,exposure:.06,
   rateA:.06,depthA:13,shapeA:'Sine',routes:{machineGlow:1,alienHue:1},
 },dissolve(22,4),['Will Sweeney','Will Sweeny','surreal illustration','science fiction','screenprint']),
]

const page=shoot({
 theme:'Graphite',region:'Open highlands',bed:'Marble',sky:'Moonlight',backdrop:'Rogland night',
 frameY:4.25,frameRadius:14.2,framePitch:-4,frameZ:-1.8,frameX:-.72,fov:47,panArc:3,drift:.1,
 exposure:-.14,sideJets:0,bloom:12,sun:53,elevation:38,airPockets:.69,skyPower:.51,flow:6.6,
 monoMix:1,monoGamma:1.15,monoBlack:.07,monoWhite:.89,foliage:false,pulse:0,foam:52,mist:24,
},['The Black Index','illustration','ink','engraving','monochrome','noir'])
export const blackIndex=[
 page('Water for Bones','I · The mineral spring','Two dark sockets sit above the teeth of a little stone reservoir. A trace of turquoise remains in the water.','Tape dub',{
   ...maskRecipes['Old bone'],theme:'Lunar dust',sky:'Sunlight',backdrop:'Spruit sunrise',skyPower:.48,
   maskScale:1.12,maskCrane:1.07,maskZ:-2.6,maskOdd:.12,maskBite:.46,maskCheeks:.39,maskTint:.27,
   maskEyes:1,frameY:5.69,frameRadius:14.8,framePitch:-6.4,frameYaw:9,
   monoMix:.56,monoHue:34,monoTint:.42,monoPaper:172,monoSplit:.76,monoGamma:1,grain:14,
   etchMix:.19,etchFlecks:.75,etchPitch:4.6,tintWaterHue:174,tintWaterAmount:74,rockHeight:.56,
 },dissolve(23,5),['Jason Limon','Limon','skull','turquoise','patina']),
 page('A Measure of Rain','II · A sky in cross section','A brass instrument measures the wet season. Follow the long hand around the engraved scale.','Cloister at dusk',{
   ...printRecipes['Star chart'],region:'Ancient ruins',sky:'Sunlight',backdrop:'Open fields',
   theme:'Amber',orrery:1.25,jetty:6,jettyX:-2.35,jettyZ:2.31,meridianDial:127,skyPower:.65,
   diagramX:0.151,diagramY:0.193,diagramSize:0.158,diagramSpeed:.012,diagramWeight:1.68,
   monoMix:.96,monoGamma:.84,monoTint:.48,monoHue:34,monoWhite:.88,monoBlack:.04,etchMix:.54,
   etchPitch:5.5,etchAngle:39,etchFlecks:.6,etchBlack:.4,etchFlow:.48,etchRipple:.14,
   frameRadius:15.1,frameX:-1.48,framePitch:-3.2,frameY:3.84,frameZ:.12,frameYaw:14.4,weather:'Rain',rain:9,
 },dissolve(25,5),['Daniel Martin Diaz','anatomy','orrery','diagram','cosmology']),
 page('The Lacquer Garden','III · A vein of red','One plate of vermilion catches the flowers along the water. The rest of the garden stays in shadow.','River lanterns',{
   theme:'Volcanic glass',region:'Ancient ruins',backdrop:'Red eclipse',bed:'Obsidian',sky:'Sunset',
   skyPower:0.92,frameRadius:14.5,frameYaw:13.6,frameY:3.7,framePitch:0.44,exposure:0.71,ambient:1.6,
   foliage:true,hemp:38,shrubs:68,grass:51,vineDensity:1,vineReach:1,vineDrop:.95,vineFruit:1,vineGlow:1.26,
   vineHue:26,fungi:21,mushroom:'Inkcap',fungusSize:1.13,leafFall:14,foreground:.26,flow:5.2,lip:.63,
   etchMix:0.46,etchBlack:0.35,etchFlecks:.21,etchPitch:6.7,etchColor:.23,monoGamma:0.73,monoBlack:0.018,
   glowInk:1.1,glowInkHue:1,glowInkThreshold:0.73,glowInkEdge:0.73,glowInkBreak:.32,glowInkSoft:.065,
   keyPower:48,keyX:-3.8,keyY:7,keyZ:1,eclipse:0.42,
 },dissolve(21,5),['Takato Yamamoto','Ajoato Yamamato','ink flowers','vermilion','tendrils']),
 page('The White Cut','IV · Concrete and rain','There is no gray paint in the tunnel. The wall turns silver only where the strokes cut through.','Night relay',{
   ...printRecipes.Scratchboard,theme:'Graphite',hallBays:8,hallWidth:4.4,hallMist:.21,hallDeck:.82,hallLength:5.31,
   hallAisles:2,hallStairs:2,hallArch:.07,hallSigns:2,hallRails:0,tubePower:1.44,tubeFault:.19,tubeTint:.02,
   frameY:1.76,framePitch:1.4,frameYaw:-7.2,frameX:-0.8,frameZ:1,frameRadius:13.8,fov:56,
   etchPitch:7.1,etchMix:0.76,etchFlow:.42,etchRipple:.16,etchEdge:.86,etchScratch:1,etchSkip:.53,
   monoBlack:0.16,monoGamma:1.15,monoWhite:0.86,monoSteps:5,exposure:-0.21,flow:7,lip:0.69,
 },dissolve(24,4),['Thomas Ott','scratchboard','black and white','tunnel','liminal']),
 page('Neon Mycelium','V · Acid under glass','Thin fluorescent cuts glint among the ridges. The hue shifts a few degrees with each breath.','Spore print',{
   ...printRecipes['Neon cut'],theme:'Arcade phosphor',region:'Frozen moon',bed:'Lava rock',sky:'Nebula',backdrop:'Deep space',
   machineRibs:3,machineIris:1.9,machineFlutes:.94,machineGlow:.71,machineLightHue:121,liquid:'Methane',
   foliage:true,mushroom:'Prism',fungi:54,fungusSize:1.56,fungus:1,fungusGlow:1.44,tendrils:36,alienHue:139,
   etchPitch:7.9,etchMix:0.8,etchFlow:1.12,etchSkip:.37,etchBlack:0.39,etchFlecks:.96,etchRipple:1.22,etchCross:.86,
   glowInk:0.91,glowInkHue:122,glowInkThreshold:0.68,glowInkBreak:.29,glowInkSpread:6.3,glowInkEdge:0.94,glowInkSecond:14,
   frameRadius:12.71,frameY:3.36,framePitch:1.35,frameZ:.22,frameYaw:-7,monoBlack:0.02,monoGamma:0.84,monoSteps:7,
   rateA:.06,depthA:5,shapeA:'Sine',routes:{glowInkHue:1},
   exposure:0.51,skyPower:1.2,ambient:1.83,keyPower:44,keyY:8.5,
 },cascade(23,6,11,18),['Tetsunori Tawaraya','tetsunoritawaraya','scratchboard','fluorescent','neon','fungus'])
]
