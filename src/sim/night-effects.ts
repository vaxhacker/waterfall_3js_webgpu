import {defineDials} from './dials'
import type {Settings} from './settings'

export const terminal = defineDials({
 codeHue:[144,'Phosphor hue',0,360,1,'°','Tint the glyphs across the sky and in water reflections.'],
 codeSpeed:[1,'Code fall speed',-4,4,.01,'×','Move each column at its own speed. Negative values send the rows upward.'],
 codeRows:[48,'Glyph rows',8,160,1,'','Count character rows from the horizon to the zenith. Fewer rows give larger letters.'],
 codeTrail:[.5,'Code trail',.04,1,.01,'','Leave trailing phosphor behind the leading symbol of each column.'],
 codeDensity:[.82,'Terminal density',0,1,.01,'','Reveal more columns without changing the pattern of active ones.'],
 codeGlow:[1.5,'Terminal brightness',0,6,.01,'×','Bring the leading glyphs above white for bloom or HDR.'],
 codeRefresh:[3,'Character refresh',0,24,.1,'Hz','Change symbols independently from the vertical drift. Zero freezes their shapes.'],
 codeLayers:[2,'Code depth',1,3,1,'','Stack up to three character fields with different spacing, rates and focus.'],
 codeSkew:[0,'Terminal slant',-1,1,.01,'','Draw sheared columns from an angled terminal.'],
 codeArc:[0,'Glyph waves',-3,3,.01,'','Bend streams of glyphs in a slow crosswind.'],
 codePulse:[.24,'Scan pulse',0,1,.01,'','Send an intermittent band of light down the rows.'],
 codeDream:[.06,'Spectral drift',0,1,.01,'','Spread glyph color around the hue wheel, column by column.'],
})
export const night = defineDials({
 pipes:[0,'Polished pipes',0,1,.01,'','Connect neighboring elbows in a tiling of reflective metal.'],
 pipeCells:[8,'Pipe grid',2,28,1,'','Set how many pipe tiles fill the height of the image.'],
 pipeGauge:[.21,'Pipe bore',.04,.43,.01,'','Set the radius of the pipe relative to its tile.'],
 pipeChrome:[.8,'Pipe chrome',0,1,.01,'','Mix enamel color with curved silver reflections.'],
 lattice:[0,'Vector tunnel',0,3,.01,'×','Fly through rings of light drawn along a spiraling tube.'],
 tunnelDepth:[12,'Tunnel rings',3,42,1,'','Space luminous rings along the tunnel axis.'],
 tunnelSides:[9,'Tunnel spokes',3,64,1,'','Set the number of longitudinal filaments.'],
 tunnelTwist:[.32,'Tunnel twist',-3,3,.01,'','Wind the tube in either direction, leaving the waterfall visible through its center.'],
 ribbons:[0,'Ribbon echoes',0,3,.01,'×','Draw a fan of shifting light traces over the scene.'],
 ribbonBands:[8,'Ribbon count',1,18,1,'','Change the number of individual trails.'],
 ribbonSpread:[.36,'Echo spacing',0,1,.01,'','Stretch the distance in time between successive line drawings.'],
 ribbonWidth:[.76,'Ribbon width',.1,5,.02,'×','Widen the phosphor traces and their halos.'],
 aquarium:[0,'Desktop aquarium',0,1,.01,'','Let schools of striped fish swim across the foreground with bubbles.'],
 tankSize:[1,'Aquarium scale',.4,3,.01,'×','Magnify the fish and bubbles in the desktop aquarium.'],
 tankShoals:[5,'Aquarium lanes',1,14,1,'','Add more independently swimming rows of fish.'],
 tankBubbles:[.66,'Tank aerator',0,2,.01,'×','Increase the brightness of tiny glass bubbles rising behind the shoal.'],
 saverHue:[191,'Desktop hue',0,360,1,'°','Choose the base color of the pipes, tunnel, aquarium and ribbons.'],
 saverRainbow:[.65,'Desktop spectrum',0,1,.01,'','Vary the hue of nearby fish, pipes or lines.'],
 saverSpin:[0,'Desktop spin',-90,90,.1,'°/s','Rotate the desktop effects about their center.'],
 saverOrigin:[0,'Tunnel height',-.5,.5,.01,'','Move the vanishing point and ribbon baseline up or down.'],
})

export const codeRecipes={
 'Green rain':{backdrop:'Matrix rain'},
 'IBM amber':{backdrop:'ASCII sky',codeRows:38,codeLayers:1,codeHue:32,codeGlow:2.43,codeRefresh:2},
 'Cold boot':{backdrop:'Matrix rain',codeHue:201,codeLayers:3,codeDensity:.56,codeSpeed:-.55,codeArc:.54,codeRefresh:10,codeDream:.17},
 'Text storm':{backdrop:'ASCII sky',codeHue:309,codeDream:.88,codeGlow:2.46,codeRows:61,codeSkew:.31,codeArc:1.7,codeSpeed:2.2,codePulse:.6},
} satisfies Record<string,Partial<Settings>>
export const nightRecipes={
 'Copper coil':{saverDim:.84,pipes:1,pipeGauge:.169,pipeChrome:.51,saverHue:21,saverRainbow:.078,saverRate:.54},
 'Deep spin':{saverDim:.68,lattice:1.51,saverRate:.46,saverSpin:4.1,saverRainbow:.95},
 'Sound check':{ribbons:1.81,saverDim:.81,ribbonBands:12,ribbonWidth:.58,ribbonSpread:.29},
 'Fishtank':{aquarium:1,tankShoals:7,tankBubbles:1.13,saverHue:8,saverRainbow:.83,saverDim:.78},
 'Jukebox':{ribbons:1.09,lattice:.83,saverSpin:8.8,saverDim:.84,saverHue:283,tunnelSides:5,tunnelDepth:7,tunnelTwist:-.78},
} satisfies Record<string,Partial<Settings>>
export function nightUniforms(s:Settings){
 const rad=Math.PI/180
 return [
   s.codeHue*rad,s.codeSpeed,s.codeRows,s.codeTrail,
   s.codeDensity,s.codeGlow,s.codeRefresh,s.codeLayers,
   s.codeSkew,s.codeArc,s.codePulse,s.codeDream,
   s.pipes,s.pipeCells,s.pipeGauge,s.pipeChrome,
   s.lattice,s.tunnelDepth,s.tunnelSides,s.tunnelTwist,
   s.ribbons,s.ribbonBands,s.ribbonSpread,s.ribbonWidth,
   s.aquarium,s.tankSize,s.tankShoals,s.tankBubbles,
   s.saverHue*rad,s.saverRainbow,s.saverSpin*rad,s.saverOrigin,
 ]
}
