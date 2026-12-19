import {defineDials} from './dials'
import type {Settings} from './settings'

export const stationArt=defineDials({
 transitGates:[0,'Fare gates',0,12,1,'','Repeat the illuminated stops at the gallery bay interval. Zero removes the gates.'],
 transitInset:[.78,'Gate setback',-4,6,.01,'m','Move the gates back from the platform edge or leave them standing over the water.'],
 transitInverted:[0,'Ceiling gates',0,1,1,'','Repeat the gates upside down over each platform. Raise Gallery ceiling to separate the two rows.'],
 trolleyCars:[0,'Trolley cars',0,4,1,'','Place a train and its rails in the pool. Zero removes both.'],
 trolleyX:[1.45,'Track offset',-12,12,.01,'m','Slide the line sideways from the waterfall axis.'],
 trolleyY:[.18,'Track height',-2,15,.01,'m','Raise the running rails out of the flood.'],
 trolleyZ:[2,'First car',-12,48,.01,'m','Move the first car along the rails at the midpoint of its journey.'],
 trolleyOverhead:[0,'Invert cars',0,1,1,'','Hang cars upside down from the track. Raise Track height first.'],
 trolleyTwin:[0,'Return line',0,1,1,'','Run a second train the other way. Its rails mirror the first across the gallery center.'],
 trolleyTravel:[1.2,'Trolley travel',0,12,.01,'m','Set the distance the train moves to either side of its starting point.'],
 trolleyRate:[.025,'Return frequency',0,.12,.001,'Hz','Set the number of round trips per second. Zero parks the train.'],
 trolleyHue:[5,'Enamel hue',0,360,1,'°','Choose the paint on the trolley and the fare gates.'],
 trolleyTint:[.87,'Enamel saturation',0,1,.01,'','Fade the colored paint to grey.'],
 trolleyLight:[1,'Headlamps',0,6,.01,'×','Light the cabs and destination boards.'],
 transitLight:[1,'Signal lamps',0,6,.01,'×','Light the signals and signs at the fare gates.'],
 transitRate:[.068,'Signal frequency',0,.3,.001,'Hz','Set the pace of the passing signal. Zero holds the lights steady.'],
 transitHue:[38,'Trolley lamp hue',0,360,1,'°','Tint the headlamps, doors and destination signs. The signals stay red and green.'],
})
export const transitTerrain=['transitGates','transitInset','transitInverted','trolleyCars','trolleyX','trolleyY','trolleyZ','trolleyOverhead','trolleyTwin'] as const satisfies readonly (keyof typeof stationArt.defaults)[]
export function stationArtUniforms(s:Settings){
 const rad=Math.PI/180
 return [s.trolleyTravel,s.trolleyRate,s.trolleyHue*rad,s.trolleyTint,
  s.trolleyLight,s.transitLight,s.transitRate,s.transitHue*rad]
}
export const transitRecipes={
 'Local':{transitGates:5,trolleyCars:1},
 'Night express':{transitGates:8,trolleyCars:3,trolleyY:7,trolleyOverhead:1,trolleyHue:185,trolleyLight:2},
 'Return service':{transitGates:6,transitInverted:1,trolleyCars:1,trolleyTwin:1,trolleyX:2.12,trolleyY:.42},
 'Remove transit':{}
} satisfies Record<string,Partial<Settings>>
