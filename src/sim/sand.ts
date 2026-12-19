import {shareOf} from './liquid-mix'
import type { Settings } from './settings'

export const sandDefaults={sandGrain:1,sandWet:.06,sandGlint:.58,sandRidges:1,sandRelease:.78}
export const sandControls={
  sandGrain:['Grain scale',.25,4,.01,'×'],
  sandWet:['Sand moisture',0,1,.01,''],
  sandGlint:['Mica glints',0,2,.01,'×'],
  sandRidges:['Dune relief',0,2,.01,'×'],
  sandRelease:['Grain rebound',0,1,.01,''],
} as const
export const sandAdvice:Record<keyof typeof sandDefaults,string>={
  sandGrain:'Vary the size of grains across the bed and falling veils.',
  sandWet:'Dampen the sand for a deeper colour, tighter clumps and shorter bounces.',
  sandGlint:'Catch small points of direct sun on mineral facets.',
  sandRidges:'Raise the wind ripples in the surface of the sand.',
  sandRelease:'Make thrown and poured grains scatter on impact. Wet sand quickly comes to rest.',
}
export function sandUniforms(s:Settings){
  return [s.sandGrain,s.sandWet,s.sandGlint,s.sandRidges]
}
export function grainRestitution(s:Settings) {
  return shareOf(s,'Sand')*.53*s.sandRelease*(1-.92*s.sandWet)
}
