import {dissolve,shoot} from './shoot'

// Identical axis and low camera across the first two rooms. The last
// shot looks the other way down the same arcade.
const room=shoot({
 region:'Open highlands',bed:'Marble',theme:'Aero glass',sky:'Moonlight',backdrop:'Violet dusk',
 hallBays:8,hallAisles:2,hallWidth:4.55,hallLength:4.8,hallRails:2,
 hallMist:.23,hallCeiling:1,skyPower:.32,ambient:.64,sunlight:.1,haze:.38,
 exposure:-.43,grain:5,bloom:18,wetness:67,flow:6.3,sideJets:0,lip:.89,airPath:1.11,
 ripple:25,foam:52,mist:34,spray:34,plumeHeight:.63,plumeSpread:.79,wind:.03,
 foliage:false,frameY:2.1,framePitch:-4.8,frameX:-.72,frameZ:-2.14,frameRadius:11.2,fov:53,
 panArc:2.4,tiltArc:.42,drift:.1,sway:.13,depth:2.1,basin:36,
 audioRoom:3,audioReverb:51,audioRoot:60,audioPad:22,audioTail:11,
},['Last Exit','liminal','empty','pool rooms','interior','fluorescent'])

export const lastExit=[
 room('After Closing','I · The municipal baths','The shallow end is lit. Listen for the low note that remains between the splashes.','Drones',{
    backdrop:'Spruit sunrise',sky:'Sunlight',hallSigns:0,hallWidth:4.8,hallArch:.98,frameYaw:-5.3,
    tubePower:1.62,tubeTint:.29,tubeHue:168,ambient:.75,skyPower:.46,tileTint:.36,frameY:2.31,
    tileWidth:.18,hallHeight:7.83,tileWear:.38,waterfallShape:'Veil',exposure:-.58,
 },dissolve(21,4),['pool','porcelain','drone']),
 room('Last Exit','II · No passengers','One arrow is still lit over the water. Its reflection points down the opposite platform.','Night relay',{
    theme:'Graphite',hallWidth:3.54,hallDeck:.86,hallArch:0,hallLength:6,hallSigns:4,hallRails:0,
    frameRadius:13.5,framePitch:-3.1,frameYaw:1.4,hallHeight:7.23,hallMist:.24,
    tubeFault:.32,tubeFlicker:.32,tubePower:1.24,tubeTint:.68,tubeHue:39,exitGlow:3,
    tileHue:57,tileTint:.28,tileWidth:.43,tileWear:.71,skyPower:.12,ambient:.21,flow:3.2,
    bloom:47,grain:10,exposure:-.87,rimPower:4,rimHue:45,rimColor:.91,rimX:2,rimY:4.3,rimZ:-2,
 },dissolve(24,5),['railway','subway','concourse','night']),
 room('Nine Steps Under','III · The flooded stair','A pair of stairs rises from below the surface. Each landing has a light and a door without a handle.','The long aisle',{
    theme:'Polar',hallDeck:-.71,hallStairs:7,hallStep:3.52,hallWidth:3.11,hallRails:0,hallSigns:0,
    frameX:-3.78,frameZ:1.4,frameYaw:13.1,frameY:1.68,frameRadius:8.75,framePitch:-1.9,
    hallLength:5.66,hallArch:1.18,hallMist:.46,tubeTint:.6,tubeHue:206,tubePower:1.19,
    tileWidth:.32,tileTint:.45,tileHue:211,flow:2.1,spray:8,mist:7,fov:63,
 },dissolve(22,4),['stairs','flood','blue']),
 room('A Room for Noon','IV · Skylight','A square of daylight interrupts the rhythm of the tubes. The pool has no deep end.','Poolside VHS',{
    theme:'Amber',sky:'Sunlight',backdrop:'Spruit sunrise',hallCeiling:.58,hallSigns:0,hallAisles:1,
    hallArch:1.31,hallWidth:4.6,hallBeam:1.08,hallLength:4.23,hallHeight:8.57,hallRails:4,
    tileHue:43,tileTint:.33,tileWidth:.21,tileWear:.07,tubePower:.26,skyPower:.85,sunlight:1.2,
    elevation:63,sun:21,shafts:44,exposure:-.72,framePitch:5.6,frameYaw:7,frameY:2.86,frameRadius:13.3,
    airPockets:.14,flow:9.2,threadSoftness:2.14,rollWater:.32,hallMist:.08,
 },dissolve(22,5),['skylight','sun','baths']),
 room('The Wrong Floor','V · Service level','Red light leaks into a low passage. There is no number on this floor of the building.','Stone radio',{
    theme:'Volcanic glass',hallBack:1,hallArch:0,hallStairs:2,hallWidth:5.3,hallLength:3.72,hallHeight:6.72,
    frameYaw:-12,frameX:1.68,frameRadius:10.2,framePitch:-3.7,hallBeam:.97,hallSigns:2,hallRails:0,
    tileHue:23,tileTint:.45,tubeHue:6,tubeTint:1,tubePower:2.09,tubeFault:.27,tubeFlicker:.16,
    skyPower:.08,sunlight:0,ambient:.11,hallMist:.36,exitGlow:.92,bloom:37,exposure:-1.3,
    grain:14,lip:.37,flow:4.1,reach:.53,mist:13,depth:5.6,frameY:1.64,shadows:false,
 },dissolve(23,5),['red','basement','horror']),
 room('The Other End','VI · A corridor without a clock','Turn away from the fall. The last lit bay is just out of reach.','Airless sea',{
    theme:'Lunar dust',hallBays:12,hallLength:4.14,hallWidth:3.33,hallArch:1.19,hallAisles:4,hallStairs:4,hallDeck:.11,
    hallBeam:.89,hallMist:.62,hallSigns:0,hallRails:1,frameYaw:179,frameZ:10,frameY:1.24,frameRadius:8.7,framePitch:-1.2,
    tileTint:.12,tileWidth:.31,tubeHue:143,tubeTint:.31,tubePower:.97,tubeFault:.18,tubeFlicker:.05,
    ambient:.49,bloom:36,exposure:-.76,flow:1,ripple:9,spray:2,haze:.82,basin:54,
 },dissolve(25,5),['hallway','endless','infinity']),
]
