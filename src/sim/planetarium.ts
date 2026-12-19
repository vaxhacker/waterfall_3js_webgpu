import {defineDials} from './dials'
import type {Settings} from './settings'

export const planetarium=defineDials({
  worldPower:[1,'Planet radiance',0,6,.01,'×','Brighten the planet, its rings and its atmosphere. Planet bounce controls the light reaching the falls.'],
  worldHue:[214,'Surface hue',0,360,1,'°','Set the color used by Planet tint. High spots and cloud details stay visible through the tint.'],
  worldTint:[0,'Planet tint',0,1,.01,'','Color the surface of the planet without changing the background sky.'],
  worldNight:[0,'Night side',0,1,.01,'','Reveal features on the dark side with soft reflected light.'],
  limbHue:[204,'Atmosphere hue',0,360,1,'°','Color the layer of air seen edge-on around the disc.'],
  limbPower:[0,'Atmosphere glow',0,5,.01,'×','Scatter light around the sunlit rim. Zero removes this extra layer.'],
  limbWidth:[1,'Atmosphere depth',.1,6,.01,'×','Spread the glow outward and farther across the visible face.'],
  limbSunset:[0,'Twilight band',0,4,.01,'×','Light the curved boundary between day and night in the atmosphere color.'],
  cloudCover:[0,'Upper cloud cover',0,1,.01,'','Raise a second moving cloud layer. Earth’s mapped clouds have a separate Cloud cover setting.'],
  cloudHue:[41,'Upper cloud hue',0,360,1,'°','Tint the illuminated tops of the moving clouds.'],
  cloudScale:[1,'Cloud scale',.25,5,.01,'×','Enlarge the plumes, curls and streaks in the upper cloud deck.'],
  cloudSpeed:[.5,'High winds',-10,10,.01,'°/s','Drift the clouds relative to the surface. Change the sign to reverse the wind.'],
  zonalBands:[0,'Cloud bands',0,2,.01,'×','Stretch the plumes along lines of latitude into fine belts.'],
  stormEye:[0,'Cyclone radius',0,48,.1,'°','Twist the upper clouds around a dark eye. Give the clouds some cover to see the storm.'],
  stormLongitude:[-12,'Cyclone longitude',-180,180,1,'°','Move the eye east or west on the rotating planet.'],
  stormLatitude:[17,'Cyclone latitude',-89,89,1,'°','Set the storm’s latitude from the equator toward either pole.'],
  ringPitch:[16,'Ring opening',-85,85,.1,'°','Tip the rings toward the camera. At zero the rings appear edge-on. Negative angles bring the far side forward.'],
  ringSpan:[1,'Ring extent',.2,2.4,.01,'×','Stretch the bands and gaps outward from the inner edge of the ring system.'],
  ringHue:[37,'Ring hue',0,360,1,'°','Color the sunlit material in the rings. Ring opacity sets how much of the sky shines through.'],
  ringShade:[0,'Ring shadows',0,1,.01,'','Cast the rings’ shadows across the planet and the planet’s shadow onto the rings.'],
  aerialHaze:[0,'Horizon haze',0,3,.01,'×','Wrap the horizon in colored air between the camera and the stars. The Sun lights the haze from behind.'],
  hazeHue:[34,'Horizon hue',0,360,1,'°','Set the color of the distant air and cloud banks.'],
  hazeAltitude:[14,'Haze height',1,80,.1,'°','Raise the haze above the horizon toward the zenith.'],
  hazeClouds:[0,'Cloud banks',0,2,.01,'×','Break up horizon haze with layers of cloud. Use Sky drift to move them across the valley.'],
})

export const planetariumRecipes={
  Mercury:{
    planetType:'Mercury',planet:13.7,planetPhase:69,earthLongitude:-13,earthTilt:14,rotation:.9,ringTilt:-14,rings:0,
    worldPower:1.31,worldNight:.12,worldTint:.07,worldHue:29,
  },
  Venus:{
    planetType:'Venus',planet:14.6,planetPhase:-58,earthLongitude:16,earthTilt:11,rotation:-.8,ringTilt:7,rings:0,
    worldPower:1.03,worldNight:.13,limbHue:38,limbPower:1.38,limbWidth:2.23,limbSunset:.48,
    cloudCover:.64,cloudHue:51,cloudScale:1.21,cloudSpeed:-1.76,zonalBands:.42,
    aerialHaze:1.24,hazeHue:32,hazeAltitude:19,hazeClouds:1.18,
  },
  Earth:{
    planetType:'Earth',planet:12.8,planetPhase:79,earthLongitude:44,earthTilt:18,earthClouds:.43,rotation:.9,ringTilt:-21,rings:0,
    worldPower:1.07,limbHue:203,limbPower:1.24,limbWidth:1.27,limbSunset:.16,
    aerialHaze:.42,hazeHue:193,hazeAltitude:12,hazeClouds:.46,
  },
  Mars:{
    planetType:'Mars',planet:15.7,planetPhase:-52,earthLongitude:-59,earthTilt:-21,rotation:1,ringTilt:12,rings:0,
    worldPower:1.03,worldNight:.14,limbHue:40,limbPower:.33,limbWidth:.71,limbSunset:.29,
    cloudCover:.38,cloudHue:27,cloudScale:1.65,cloudSpeed:1.16,zonalBands:.13,
    aerialHaze:.47,hazeHue:22,hazeAltitude:15,hazeClouds:1.27,
  },
  Jupiter:{
    planetType:'Jupiter',planet:21.4,planetPhase:43,earthLongitude:-94,earthTilt:-8,rotation:1.1,ringTilt:-17,rings:0,
    worldPower:1.02,limbHue:32,limbPower:.82,limbWidth:.93,limbSunset:.17,
    cloudCover:.18,cloudHue:35,cloudScale:.78,cloudSpeed:1.04,zonalBands:1.67,
  },
  Saturn:{
    planetType:'Saturn',planet:10.4,planetPhase:-52,earthLongitude:-8,earthTilt:-18,rotation:.8,ringTilt:19,rings:.98,
    ringPitch:-18,ringSpan:1.32,ringHue:37,ringShade:.84,
    worldPower:1.21,worldNight:.19,limbHue:43,limbPower:.55,limbWidth:1.31,
    cloudCover:.39,cloudHue:47,cloudScale:1.14,cloudSpeed:1.75,zonalBands:1.69,
  },
  Uranus:{
    planetType:'Uranus',planet:11.6,planetPhase:-52,earthLongitude:43,earthTilt:-23,rotation:-.8,ringTilt:77,rings:.93,
    ringPitch:-23,ringSpan:.59,ringHue:201,ringShade:.63,
    worldPower:.94,worldNight:.21,limbHue:169,limbPower:1.06,limbWidth:1.71,limbSunset:.26,
    cloudCover:.21,cloudHue:180,cloudScale:1.31,cloudSpeed:-1.38,zonalBands:1.25,
  },
  Neptune:{
    planetType:'Neptune',planet:15.2,planetPhase:45,earthLongitude:-4,earthTilt:-12,rotation:.8,ringTilt:18,rings:0,
    worldPower:.97,worldNight:.16,limbHue:209,limbPower:1.26,limbWidth:1.27,limbSunset:.31,
    cloudCover:.47,cloudHue:196,cloudScale:1.05,cloudSpeed:2.32,zonalBands:1.39,
    stormEye:15.7,stormLongitude:21,stormLatitude:-13,
    aerialHaze:.62,hazeHue:226,hazeAltitude:13,hazeClouds:.67,
  },
  Clear:{planet:0,rings:0},
} satisfies Record<string,Partial<Settings>>

export function planetariumUniforms(s:Settings){
  const rad=Math.PI/180
  return [
    s.worldPower,s.worldHue*rad,s.worldTint,s.worldNight,
    s.limbHue*rad,s.limbPower,s.limbWidth,s.limbSunset,
    s.cloudCover,s.cloudHue*rad,s.cloudScale,s.cloudSpeed*rad,
    s.zonalBands,s.stormEye*rad,s.stormLongitude*rad,s.stormLatitude*rad,
    s.ringPitch*rad,s.ringSpan,s.ringHue*rad,s.ringShade,
    s.aerialHaze,s.hazeHue*rad,s.hazeAltitude*rad,s.hazeClouds,
  ]
}
