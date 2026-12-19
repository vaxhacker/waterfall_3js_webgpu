import {defineDials} from './dials'
import type {Settings} from './settings'

export const liminal=defineDials({
 hallBays:[0,'Gallery bays',0,12,1,'','Build repeating rooms along the pool. Set zero to remove the building and its lights.'],
 hallCut:[1,'Clear natural banks',0,1,1,'','Excavate the banks for a tiled interior. At zero the columns and walkways share the existing cliffs.'],
 hallWidth:[4.32,'Pool half-width',2.3,12,.01,'m','Move the platforms and pillars away from the axis of the water.'],
 hallLength:[4.5,'Bay length',2.25,8,.01,'m','Set the spacing of crossbeams, lights and side arches.'],
 hallHeight:[7.55,'Gallery ceiling',6.6,15,.01,'m','Raise the fluorescent ceiling. Its opening stays aligned with the waterfall.'],
 hallBeam:[.56,'Column thickness',.15,1.6,.01,'m','Widen the square tiled supports and their footings.'],
 hallDeck:[.16,'Platform height',-.85,2.4,.01,'m','Lift the station platforms or leave them below the waterline.'],
 hallAisles:[1,'Side aisles',0,4,1,'','Repeat the colonnade into the wings to create a maze of parallel rooms.'],
 hallArch:[.68,'Arch rise',0,1.5,.01,'×','Curve the soffits between pillars. Zero gives a square passage.'],
 hallCeiling:[1,'Roof coverage',0,1,.01,'','Cover the side aisles first, then close the central skylight.'],
 hallBack:[1,'Spillway wall',0,1,1,'','Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain.'],
 hallStairs:[0,'Stair flights',0,7,1,'','Send stairs up the galleries. Flights alternate sides and land on water-fed platforms.'],
 hallStep:[2.83,'Flight height',.35,5,.01,'m','Set the rise to the blank landing at the end of each stair.'],
 hallRails:[1,'Pool ladders',0,8,1,'','Repeat stainless grab rails and ladder rungs at the pool edge.'],
 hallSigns:[1,'Exit signs',0,8,1,'','Hang illuminated exit arrows under alternate beams.'],
 tileWidth:[.23,'Tile pitch',.08,1.25,.005,'m','Set the ceramic tile spacing on the floor, pillars and walls.'],
 tileGrout:[.026,'Grout seam',.002,.13,.001,'','Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes.'],
 tileHue:[182,'Ceramic hue',0,360,1,'°','Color the ceramic glaze and the stripe above the water line.'],
 tileTint:[.24,'Ceramic saturation',0,1,.01,'','Move from porcelain white to saturated glazed tiles.'],
 tileWear:[.22,'Waterline stains',0,1,.01,'','Collect mineral stains in joints, particularly near standing water.'],
 tileGlaze:[.71,'Glaze',0,1,.01,'','Control the broad, polished reflections on the ceramic faces.'],
 tileStripe:[.64,'Lane stripe',0,1,.01,'','Draw a course of darker tiles around the pool at shoulder height.'],
 tubePower:[1.35,'Tube brightness',0,8,.01,'×','Light the tubes and cast a matching wash on the nearby surface.'],
 tubeHue:[155,'Tube hue',0,360,1,'°','Shift the color of the fluorescent lighting independently of the glaze.'],
 tubeTint:[.21,'Tube saturation',0,1,.01,'','Move from neutral overhead lights to tinted fluorescent tubes.'],
 tubeFault:[.07,'Broken fixtures',0,1,.01,'','Leave a repeatable fraction of the fluorescent fixtures dark.'],
 tubeFlicker:[.04,'Ballast drift',0,.65,.01,'','Slowly vary brightness across individual rows. Zero keeps every tube steady.'],
 tubeRate:[.42,'Ballast frequency',.02,1.25,.01,'Hz','Set the pace of the gentle brightness changes.'],
 hallMist:[.23,'Gallery haze',0,2,.01,'×','Let distant rooms and their reflections fade into colored air.'],
 exitGlow:[1.35,'Exit glow',0,8,.01,'×','Light the directional signs separately from the ceiling tubes.'],
})
export const hallTerrain=['hallBays','hallCut','hallWidth','hallLength','hallHeight','hallBeam','hallDeck','hallAisles','hallArch','hallCeiling','hallBack','hallStairs','hallStep','hallRails','hallSigns'] as const satisfies readonly (keyof typeof liminal.defaults)[]
export function excavated(s:Settings){return s.hallBays>0&&s.hallCut>0}
export function liminalUniforms(s:Settings){
 const rad=Math.PI/180
 return [s.hallBays,s.hallWidth,s.hallLength,s.hallHeight,
 s.tileWidth,s.tileGrout,s.tileHue*rad,s.tileTint,
 s.tileWear,s.tileGlaze,s.tileStripe,s.hallDeck,
 s.tubePower,s.tubeHue*rad,s.tubeTint,s.tubeFault,
 s.tubeFlicker,s.tubeRate,s.hallMist,s.exitGlow]
}
export const hallRecipes={
 'Pool rooms':{hallBays:8,hallAisles:3,hallArch:.97,hallRails:3,hallSigns:0,tileWidth:.17,tileHue:178,hallCeiling:.79},
 'Night train':{hallBays:9,hallLength:5.6,hallWidth:3.45,hallAisles:1,hallDeck:1.21,hallArch:0,hallStairs:3,hallRails:0,hallSigns:5,tubeHue:47,tubeTint:.65,tubeFault:.53},
 'Endless stairs':{hallBays:10,hallBack:0,hallArch:1.29,hallLength:5.47,hallStairs:7,hallStep:3.88,hallAisles:2,tileWidth:.43,tubeFault:.31,hallMist:.48},
 'Open baths':{hallBays:6,hallDeck:-.21,hallCeiling:.19,hallRails:5,hallSigns:0,tubePower:.36,tileHue:214,tileTint:.61},
 'Remove building':{}
} satisfies Record<string,Partial<Settings>>
