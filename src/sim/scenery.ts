import type { Settings } from './settings'

export const plantLayouts=['Wild bank','Waterside','Grove','Cultivated'] as const
export const horizonStyles = ['None','Forest rim','Basalt fjord','Desert mesas','Dune sea','Tropical karst','Glacier peaks'] as const
export const sceneryDefaults = {
  plantLayout:'Wild bank',rootShade:1,plantVariation:.54,
  horizonStyle:'None',horizonHeight:1,horizonDepth:.65,horizonDistance:1,horizonRoughness:1,horizonTurn:0,
  leafTransmission:.64,leafScatter:.5,sprayLight:.85,sprayThickness:1,waterfallFoam:1,
  efflorescence:0,crystalScale:1,mineralHeight:1,mineralGlint:.42,
  bloomScatter:.56,biolumeFalloff:1,
} as const
export const sceneryControls={
  rootShade:['Root shade',0,2,.01,'×'],
  plantVariation:['Growth variation',0,1,.01,''],
  horizonHeight:['Ridge height',.1,2,.01,'×'],
  horizonDepth:['Aerial haze',0,2,.01,'×'],
  horizonDistance:['Range distance',.4,4,.01,'×'],
  horizonRoughness:['Ridge detail',0,2,.01,'×'],
  horizonTurn:['Range bearing',-180,180,.1,'°'],
  leafTransmission:['Leaf translucency',0,2,.01,'×'],
  leafScatter:['Leaf scattering',0,1,.01,''],
  sprayLight:['Spray translucency',0,2,.01,'×'],
  sprayThickness:['Optical thickness',0,2,.01,'×'],
  waterfallFoam:['Whitewater',0,2,.01,'×'],
  efflorescence:['Efflorescence',0,1,.01,''],
  crystalScale:['Mineral scale',.1,5,.01,'×'],
  mineralHeight:['Mineral tide line',0,5,.01,'m'],
  mineralGlint:['Crystal glint',0,2,.01,'×'],
  bloomScatter:['Bloom spread',0,1,.01,''],
  biolumeFalloff:['Glow falloff',.2,3,.01,'×'],
} as const
export const sceneryAdvice: Record<keyof typeof sceneryDefaults,string>={
  plantLayout:'Set the growing pattern along the banks. Waterside favours damp spots, Grove clusters clumps and Cultivated plants in rows.',
  rootShade:'Darken leaves and stems where they meet the soil. Contact shading follows roots as the shore moves.',
  plantVariation:'Mix the scale and hue of neighbouring plants without moving their roots.',
  horizonStyle:'Choose the distant terrain between the bank and the sky. It moves with the camera and reflects in the pool.',
  horizonHeight:'Raise or lower the silhouette of the distant ranges.',
  horizonDepth:'Scatter more skylight between the layers to suggest humid air or suspended dust.',
  horizonDistance:'Move distant land closer for stronger parallax as you orbit.',
  horizonRoughness:'Break up smooth summits with ridges, spires and eroded edges.',
  horizonTurn:'Turn the distant range independently of the sky.',
  leafTransmission:'Let sunlight pass through thin leaves, especially when seen against the sun.',
  leafScatter:'Spread the transmitted light across the leaf instead of concentrating it along the sun direction.',
  sprayLight:'Backlight the thin edges of falling water and spray.',
  sprayThickness:'Change how far light penetrates the falling water without changing its flow rate.',
  waterfallFoam:'Adjust how much entrained air whitens the falling ribbons.',
  efflorescence:'Accumulate pale salt crystals where wet stone dries above the waterline.',
  crystalScale:'Increase the size of mineral clusters on the rock.',
  mineralHeight:'Set the upper edge of the evaporation band above the pool.',
  mineralGlint:'Catch the sun on exposed facets of salt deposits.',
  bloomScatter:'Spread the light from bright surfaces across a larger area of the lens.',
  biolumeFalloff:'Concentrate the glow around the luminous parts of living organisms.',
}
export function sceneryUniforms(s:Settings){
  return [horizonStyles.indexOf(s.horizonStyle),s.horizonHeight,s.horizonDepth,s.horizonDistance,
  s.horizonRoughness,s.horizonTurn*Math.PI/180,s.leafTransmission,s.leafScatter,
  s.sprayLight,s.sprayThickness,s.waterfallFoam,s.bloomScatter,
  s.efflorescence,s.crystalScale,s.mineralHeight,s.mineralGlint,
  s.biolumeFalloff,s.rootShade,s.plantVariation,0]
}
