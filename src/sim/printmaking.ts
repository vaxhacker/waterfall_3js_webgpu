import {defineDials} from './dials'
import type {Settings} from './settings'

// The press is independent of the material look. It follows film and delivery
// formats so a monochrome print stays neutral even with a simulated color CRT.
export const printmaking=defineDials({
 glowInk:[0,'Fluorescent ink',0,2,.01,'×','Print a thin accent on selected ridges after monochrome conversion. Zero leaves the underlying ink untouched.'],
 glowInkHue:[154,'Accent pigment',0,360,1,'°','Set the color laid down by the luminous ink plate.'],
 glowInkThreshold:[.63,'Accent threshold',0,1,.01,'','Restrict the accent to the brightest areas or bring it down into darker relief.'],
 glowInkSoft:[.13,'Accent rolloff',.01,.5,.01,'','Feather the boundary between ink and paper around the selected brightness.'],
 glowInkEdge:[.89,'Accent on edges',0,1,.01,'','Move the fluorescent pigment from flat light areas to silhouettes and ridges.'],
 glowInkBreak:[.36,'Accent gaps',0,.99,.01,'','Interrupt the color plate in patches. Raise to leave only small luminous marks.'],
 glowInkSpread:[5,'Accent patch size',1,34,.1,'px','Change the size of the gaps on the printed page.'],
 glowInkSecond:[0,'Accent hue range',-180,180,1,'°','Push the brightest cuts toward a second pigment. Zero keeps the accent a single hue.'],
 diagram:[0,'Celestial diagram',0,1,.01,'','Overlay an engraved dial with orbit circles, scales and a moving needle.'],
 diagramX:[.5,'Diagram X',0,1,.001,'','Place the center of the engraved dial across the image.'],
 diagramY:[.33,'Diagram Y',0,1,.001,'','Place the engraved dial vertically, measured from the top.'],
 diagramSize:[.26,'Diagram radius',.025,1,.001,'','Set its radius as a fraction of frame height.'],
 diagramMarks:[36,'Scale divisions',3,120,1,'','Divide the outer ring into small engraved time marks.'],
 diagramSpeed:[.022,'Needle revolutions',-.4,.4,.001,'Hz','Advance the arm along the scale or reverse it. Zero keeps it still.'],
 diagramWeight:[1,'Engraving width',.25,4,.01,'px','Adjust the line weight of the instrument at 1080 lines.'],
 diagramPhase:[12,'Needle angle',-180,180,1,'°','Set the starting angle of the dial arm.'],
 monoMix:[0,'Monochrome mix',0,1,.01,'','Set one for black and white. Lower the mix to leave part of the original color.'],
 monoRed:[.21,'Red sensitivity',0,2,.01,'×','Lighten red features in the monochrome print. The three channel weights normalize automatically.'],
 monoGreen:[.72,'Green sensitivity',0,2,.01,'×','Emphasize foliage against rocks and water. All zero weights restore standard luminance.'],
 monoBlue:[.07,'Blue sensitivity',0,2,.01,'×','Brighten blue water or push it toward black by reducing its contribution.'],
 monoBlack:[.03,'Print black point',0,.48,.005,'','Set the value below which the print is solid ink.'],
 monoWhite:[.96,'Paper white point',.52,1.3,.005,'','Set the brightest tone the paper can reproduce. HDR headroom stays neutral above it.'],
 monoGamma:[1,'Midtone exponent',.2,3,.01,'','Darken the midtones above one or open up shadow detail below one.'],
 monoSteps:[0,'Gray steps',0,32,1,'','Set zero for a smooth tonal curve. One gives a two-value black-and-white silhouette.'],
 monoHue:[213,'Print hue',0,360,1,'°','Tint the shadows of a single-ink or split-tone print.'],
 monoTint:[0,'Ink saturation',0,1,.01,'','Set zero for neutral gray, or introduce a pigment in the darks and middle values.'],
 monoPaper:[40,'Paper hue',0,360,1,'°','Choose the highlight pigment for split-toned prints.'],
 monoSplit:[0,'Split toning',0,1,.01,'','Introduce a second pigment in the lights. Use Ink saturation to control both colors.'],
 etchMix:[0,'Engraving mix',0,1,.01,'','Build up the drawing with bent hatching, small ink deposits, outlines and incised highlights.'],
 etchPitch:[7,'Cut spacing',2,28,.1,'px','Distance between strokes at a 1080-line display. Fine marks are filtered at distance.'],
 etchAngle:[34,'Cut direction',-90,90,1,'°','Orient the primary layer of hatching.'],
 etchRipple:[.48,'Stroke bend',0,3,.01,'×','Curl strokes into a flowing network. Set zero to leave the cuts straight.'],
 etchFlow:[.81,'Follow contours',0,3,.01,'×','Bend line spacing with the value of the surface beneath the pen.'],
 etchBlack:[.53,'Ink pressure',0,1,.01,'','Thicken lines and close more of the shadows.'],
 etchCross:[.5,'Second pass',0,1,.01,'','Cross the first set of marks at an angle in deeper shadows.'],
 etchFlecks:[.31,'Stippling',0,1.5,.01,'','Scatter stationary flecks of ink with a denser pattern in the shadows.'],
 etchScratch:[0,'Scratchboard',0,1,.01,'','Start with a field of ink and cut highlights out of it instead of shading a light page.'],
 etchSkip:[.14,'Broken strokes',0,1,.01,'','Break continuous lines into short cuts of variable length.'],
 etchEdge:[.54,'Draw contours',0,1,.01,'','Outline silhouettes from scene depth and local changes of tone.'],
 etchColor:[.15,'Wash under ink',0,1,.01,'','Preserve color between ink lines. Pair this with a monochrome print for toned engravings.'],
 colorBands:[0,'Contour bands',0,1,.01,'','Map brightness to separate color plates. Use the speed dial to cycle them.'],
 bandCount:[7,'Plate count',2,24,1,'','Choose the number of distinct tones in the color separation.'],
 bandHue:[212,'First pigment',0,360,1,'°','Choose the starting color for the darkest contour.'],
 bandArc:[200,'Palette span',-720,720,1,'°','Spread the plates through a range of hues. Negative values reverse the order.'],
 bandClock:[0,'Plate speed',-.6,.6,.001,'Hz','Move through the spectrum with the simulation clock. Zero leaves the palette fixed.'],
 bandKey:[.17,'Plate keyline',0,1,.01,'','Draw ink in the narrow spaces between colored plates.'],
 bandTone:[.62,'Pigment saturation',0,1,.01,'','Control pigment strength separately from the paper color.'],
 bandLift:[.18,'Light underpaint',0,1,.01,'','Lighten colored shadows while preserving near-black outlines.'],
})
export const printRecipes={
 'Black & white':{monoMix:1},
 'Red filter':{monoMix:1,monoRed:1.2,monoGreen:.28,monoBlue:.02,monoBlack:.06,monoGamma:1.23},
 'Silver print':{monoMix:1,monoBlack:.09,monoWhite:.92,monoGamma:.92,monoBlue:.2,monoTint:.08},
 'Carbon copy':{monoMix:1,monoSteps:1,monoGamma:1.12,monoBlack:.06,monoWhite:.87},
 'Sepia':{monoMix:1,monoHue:34,monoTint:.37,monoPaper:43,monoSplit:.65,monoGamma:1.12,monoBlack:.055,monoWhite:1.02,monoRed:.32,monoGreen:.57,monoBlue:.11},
 'Cyanotype':{monoMix:1,monoTint:.93,monoHue:218,monoGamma:1.27,monoBlack:.09},
 'Selenium':{monoMix:1,monoHue:277,monoTint:.28,monoPaper:34,monoSplit:.72},
 'Scratchboard':{monoMix:1,etchMix:.89,etchScratch:1,etchPitch:5.9,etchRipple:.63,etchSkip:.64,etchColor:.04,etchBlack:.69,etchEdge:.72,etchAngle:-41},
 'Nib & dot':{etchMix:.84,etchCross:.71,etchPitch:8.5,etchFlecks:1.17,etchSkip:.23,etchRipple:.92,monoMix:.85},
 'Sugar paper':{colorBands:.82,bandArc:266,bandCount:6,bandKey:.59,bandLift:.36,bandTone:.88},
 'Cycle inks':{colorBands:.84,bandArc:420,bandCount:10,bandClock:.019,bandLift:.24,bandTone:.97},
 'Neon cut':{monoMix:1,etchMix:.84,etchScratch:1,etchSkip:.43,glowInk:1.19,glowInkHue:157,glowInkBreak:.27},
 'Star chart':{diagram:.86,monoMix:1,monoTint:.31,monoHue:29,etchMix:.28},
 'Unprinted':{}
} satisfies Record<string,Partial<typeof printmaking.defaults>>

export function printmakingUniforms(s:Settings){
 const total=s.monoRed+s.monoGreen+s.monoBlue
 const weight=total>0?[s.monoRed/total,s.monoGreen/total,s.monoBlue/total]:[.2126,.7152,.0722]
 const rad=Math.PI/180
 return [s.monoMix,...weight,s.monoBlack,s.monoWhite,s.monoGamma,s.monoSteps,
  s.monoHue*rad,s.monoTint,s.monoPaper*rad,s.monoSplit,
  s.etchMix,s.etchPitch,s.etchAngle*rad,s.etchRipple,
  s.etchFlow,s.etchBlack,s.etchCross,s.etchFlecks,
  s.etchScratch,s.etchSkip,s.etchEdge,s.etchColor,
  s.colorBands,s.bandCount,s.bandHue*rad,s.bandArc*rad,
  s.bandClock,s.bandKey,s.bandTone,s.bandLift,
 s.glowInk,s.glowInkHue*rad,s.glowInkThreshold,s.glowInkSoft,
 s.glowInkEdge,s.glowInkBreak,s.glowInkSpread,s.glowInkSecond*rad,
 s.diagram,s.diagramX,s.diagramY,s.diagramSize,
 s.diagramMarks,s.diagramSpeed,s.diagramWeight,s.diagramPhase*rad]
}
