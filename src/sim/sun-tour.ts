import {cascade,dissolve,shoot} from './shoot'
const orbit=shoot({
  theme:'Amber',backdrop:'Milky Way',sky:'Sunset',region:'Frozen moon',foliage:false,skyPower:.38,
  frameRadius:16.4,frameX:-.72,frameY:4.71,framePitch:-11.1,frameZ:-2,
  fov:58,rockHeight:.46,rockWidth:.73,opening:2.11,panArc:3,tiltArc:.7,drift:.1,
  mist:54,foam:61,pulse:0,shafts:34,ambient:.93,haze:.42,bloom:34,exposure:-.85,
  sunBPower:1.24,sunBSize:3.54,sunBAzimuth:-18.2,sunBAlt:17,sunBHue:208,sunBTint:.9,
  sun:22,sunRadius:2.48,elevation:15,flare:.24,flareSpikes:8,flareFringe:.42,
  airPockets:.76,plumeSpread:.81,threadSoftness:1.31,rayFocus:1,
},['Binary Light','multiple suns','binary stars','science fiction','sunset'])
export const binaryLight=[
 orbit('Double Exposure','I · A blue evening','White water passes between two suns. Look for the blue edge on the shaded bank.','Returning light',{
   theme:'Lagoon',terrainSeed:170,bed:'Glacial ice',flow:8.6,skyYaw:23,galaxyGain:1.71,
   fallSpread:.28,sunBPower:1.64,sunBSize:3.82,sunBSpill:1.31,sunBTint:.96,
   sun:24,elevation:17,sunRadius:2.11,sunlight:.83,
 },dissolve(22,5),['dual suns','twin suns','blue star']),
 orbit('Evensong on Salt','II · Parhelion','A small white star crosses the shoulder of an amber giant. The molten river turns to bronze at grazing angles.','Amber circuit',{
   region:'Pyramids',bed:'Sandstone',sky:'Moonlight',skyPower:.24,sun:-21,sunRadius:2.34,elevation:18,sunlight:1.14,
   sunBAzimuth:23.2,sunBAlt:21.7,sunBSize:8.5,sunBHue:17,sunBTint:.97,sunBPower:1.31,sunBHalo:1.12,
   frameYaw:-2.1,frameY:4.82,framePitch:-10.5,frameX:-1.78,terrainSeed:738,liquid:'Liquid metal',
   lip:.91,flow:7.9,wetness:36,fallDirection:-.82,threadScale:1.28,airPath:1.26,haze:.56,
   rateA:.021,depthA:4,routes:{sunBAzimuth:1},routeAmounts:{sunBAzimuth:{1:.21}},
 },cascade(24,6,11),['dual suns','twin suns','red giant','pyramids','upward']),
 orbit('Two Days on Cinder','III · Red tide','A dim sun hangs over a volcanic shore. Its white companion gives the crust a cold rim.','Night relay',{
   region:'Outer space',theme:'Volcanic glass',sky:'Sunlight',bed:'Obsidian',terrainSeed:27,
   sunBAzimuth:-28,sunBAlt:18.2,sunBSize:6.32,sunBHue:3,sunBTint:.99,sunBPower:1.13,
   sun:14,elevation:24,sunRadius:1.52,skyPower:.17,sunlight:.53,frameYaw:11.3,framePitch:-13.4,
   liquid:'Magma',lip:1.34,flow:6.7,skyYaw:-46,galaxyGain:2.12,plumeHeight:.41,flare:.14,exposure:-1.23,
 },dissolve(24,5),['dual suns','twin suns','lava','volcanic']),
 orbit('Three Colors of Noon','IV · Conjunction','Three colors meet on the lip. Move the third star and follow the green specular streak on the surface.','Folded halo',{
   theme:'Orchid',region:'Lunar surface',bed:'Ametrine',terrainSeed:843,sky:'Sunlight',skyYaw:64,galaxyGain:2.2,
   sunBAzimuth:-23.2,sunBPower:1.12,sunBAlt:16.1,sunBSize:4.14,sunBHue:312,
   sunCPower:1.37,sunCTint:.92,sunCAzimuth:0,sunCAlt:25,sunCSize:1.61,sunCHue:164,
   sun:25,elevation:15,sunRadius:2.01,sunlight:.51,exposure:-.89,framePitch:-13.2,
   liquid:'Methane',flow:13.4,reflection:127,airPath:1.22,rockHeight:.4,tiltArc:1.3,
 },cascade(23,6,15),['triple suns','three stars','conjunction'])
]
