import {codeRecipes,nightRecipes} from './night-effects'
import {cascade,dissolve,shoot} from './shoot'

const screen=shoot({
  theme:'Arcade phosphor',region:'Open highlands',frameRadius:16,framePitch:-4,frameY:4.7,frameX:0,
  foliage:false,sky:'Moonlight',backdrop:'Deep space',skyPower:.75,ambient:.63,
  flow:8.7,foam:42,spray:23,mist:31,timeScale:.81,bloom:29,exposure:-.48,
},['After Dark','screensaver','retro','desktop'])

export const afterHours=[
  screen('Green Screen at the End of the World','Terminal · Downpour','The reflected characters fracture where the rain hits the pool.','Stone radio',{
    ...codeRecipes['Green rain'],region:'Basalt needles',frameRadius:14.4,frameY:4.95,frameYaw:1,
    codeSpeed:.79,codeRows:33,codeDensity:.79,codeTrail:.68,codeLayers:2,
    weather:'Drizzle',rain:23,bed:'Obsidian',tintWaterAmount:62,tintWaterHue:139,skyPower:1.28,terrainSeed:172,
    keyPower:13,keyHue:137,keyColor:.94,keyX:-1,keyY:5.3,keyZ:1.3,keyCone:170,
  },{mode:'Bitshift',hold:11,out:.49,in:.56,bitRows:48,bitShift:54,bitSteps:17,bitLoss:6},['Matrix','digital rain']),
  screen('The Plumbing Department','Copper · Elbow joints','Trace a length of pipe across the bends. It might come around for a second pass.','Clockwork spores',{
    ...nightRecipes['Copper coil'],theme:'Amber',pipeCells:6,pipeGauge:.19,saverSpin:-2.3,
    saverDim:.91,saverRate:.46,pipes:.95,region:'Power station',windows:1.05,frameY:6.6,framePitch:4,exposure:-.38,
  },{mode:'Wipe',hold:10,out:.82,in:.84,wipeSlats:6,wipeEdge:7,wipeAngle:90},['pipes','Truchet']),
  screen('Executive Aquarium','Seven lanes · Blue glass','Striped fish drift past the last lit offices. Tiny bubbles rise between them.','Deep current',{
    ...nightRecipes.Fishtank,theme:'Aero glass',saverCity:.48,saverDim:.78,saverRate:.48,
    tankShoals:6,tankSize:1.14,saverHue:11,backdrop:'Milky Way',region:'Sea arch',skyPower:1.4,exposure:-.31,
    frameRadius:13,framePitch:5,frameY:2.45,terrainSeed:884,
  },dissolve(14,3),['fish','aquarium']),
  screen('Nothing on Channel Three','Raster · Slow ribbons','A pair of television colors unravels over the scan lines.','Tape dub',{
    ...nightRecipes['Sound check'],theme:'Liquid neon',saverRate:.54,saverHue:268,
    saverRainbow:.47,ribbonBands:13,ribbonSpread:.44,filter:'CRT',filterMix:.67,
    framePitch:4,frameY:3.2,backdrop:'Violet dusk',bloom:45,flow:15,liquid:'Plasma',
  },{mode:'Ring mod',hold:12,in:.96,out:.79,ringCount:9,ringCycles:-2,ringBend:11},['oscilloscope','ribbons']),
  screen('The Diner at Light Speed','Breakfast · Wormhole','Follow the chrome wings into the tunnel. Watch for loose toast between the wings.','Split horizon',{
    ...nightRecipes['Deep spin'],toasters:16,toastScale:1.13,toastSlices:10,toastSpeed:-1.16,toastGlide:.46,
    toastHue:319,toastChrome:.94,toastSeed:81,toastHeat:.82,saverDim:.93,saverStars:.36,
    tunnelSides:6,tunnelDepth:13,tunnelTwist:.64,saverRate:.58,theme:'Orchid',
  },cascade(13,2.8,38,51),['toasters','hyperspace']),
  screen('Escape Key Observatory','Amber terminal · Signal tower','The beacon turns under a low ceiling of amber type.','Signal garden',{
    ...codeRecipes['IBM amber'],theme:'Amber',signalTower:.88,signalPower:1.46,horizonStyle:'Forest rim',
    horizonHeight:.58,frameYaw:-7,frameX:-.38,frameY:5.3,skyPower:.64,codeTrail:.69,codeDensity:.88,codeSkew:-.082,
    planet:0,codeRows:32,terrainSeed:744,frameRadius:17.2,codeRefresh:1.1,moon:0,
  },{mode:'Iris',hold:14,out:1.08,in:1.22,irisX:28,irisY:28,irisEdge:32},['ASCII','text mode']),
  screen('Ninety-Nine Open Windows','Terminal · Winged appliances','The columns bend faster than the machines can fly.','IDM',{
    ...codeRecipes['Text storm'],toasters:11,toastSpeed:1.32,toastScale:1.24,toastChrome:.55,
    toastHue:184,toastFlap:2.1,toastSlices:17,codeRows:43,codeSpeed:1.37,codePulse:.3,
    frameRadius:14.4,framePitch:-8,frameY:5.16,skyPower:.62,region:'Lunar surface',bed:'Chrome',theme:'Liquid neon',
  },{mode:'Bitshift',hold:11,out:.45,in:.77,bitRows:113,bitSteps:11,bitLoss:5,bitShift:96},['ASCII','flying toasters']),
  screen('Last Screen before Sleep','Afterglow · A quiet knot','The outer loops of the rose slip through a slower set of curves.','Ambient drift',{
    ...nightRecipes.Jukebox,theme:'Graphite',saverRose:1.08,saverPetals:5,
    saverRainbow:.46,ribbons:.54,ribbonBands:4,lattice:.52,saverSpin:1.7,saverRate:.29,
    tunnelDepth:6,tunnelSides:5,tunnelTwist:.28,saverHue:192,saverDim:.97,framePitch:1,frameY:2.12,
    tempo:74,depthA:5,rateA:.064,routes:{saverHue:1},exposure:-.29,
  },dissolve(21,6,6),['rose','vector']),
]
