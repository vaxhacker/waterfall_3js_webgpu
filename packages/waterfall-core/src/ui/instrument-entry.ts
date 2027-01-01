import { darkInscription } from '@waterfallsim/studio/scene/altar'
import { desktopFor } from '@waterfallsim/studio/scene/desktops'
import { micKey, stands } from '@waterfallsim/studio/scene/field-mic-design'
import { zoomProfile } from '@waterfallsim/studio/scene/lens'
import { activeProfile } from '@waterfallsim/studio/scene/lens-profiles'
import { materialInDose } from '@waterfallsim/studio/scene/material-studio'
import { moonEntry } from '@waterfallsim/studio/scene/moonlight'
import { radial } from '@waterfallsim/studio/scene/post-programs'
import { inTime, scriptureRhythm } from '@waterfallsim/studio/scene/scripture-design'
import { channels, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { skyboxEntry } from '@waterfallsim/studio/scene/skybox-programs'
import { textureEntry } from '@waterfallsim/studio/scene/texture-programs'
import { sendFor, spatialActive } from '@waterfallsim/studio/scene/zone-effects'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { detailGate } from '@waterfallsim/studio/ui/growroom-settings'
import { instrumentFor } from '@waterfallsim/studio/ui/instrument-catalog'
import { liquidGate } from '@waterfallsim/studio/ui/liquid-programs'

const delayDials: readonly Field[] = [
  'audioScriptureWidth','audioScriptureLeft','audioScriptureRight','audioScriptureDuck',
  'audioScriptureFeedback','audioScriptureAttack','audioScriptureRelease',
  'audioScriptureLeftNote','audioScriptureRightNote',
]
const timedDials: readonly string[] = [...Object.keys(scriptureRhythm.controls), 'scriptureWords'].filter(key => key !== 'audioScriptureTiming')
const echoNotes: Partial<Record<Field, Parameter>> = {
  audioScriptureLeft: 'audioScriptureLeftNote', audioScriptureRight: 'audioScriptureRightNote',
}
/** Why Timing leaves a control idle, and the control that wakes it. */
export function scriptureRhythmIdle(key: Field, s: Settings): { focus: Field; hint: string } | undefined {
  const timed = inTime(s) || !!s.routes.audioScriptureTiming
  if (!timed) return timedDials.includes(key)
    ? { focus: 'audioScriptureTiming', hint: 'Choose In time to use this.' } : undefined
  if (key === 'audioScriptureGap') return { focus: 'audioScriptureBars', hint: 'In time counts its pause in bars.' }
  const note = echoNotes[key]
  if (note && (s[note] || s.routes[note])) return { focus: note, hint: 'This echo follows a note. Choose In ms to set it here.' }
}
export function scriptureTimingIdle(key: Field, s: Settings) {
  const mode = Math.round(s.audioScriptureMode)
  if (mode && (key === 'audioScriptureJitter' || key === 'audioScriptureGap' || key === 'audioScriptureBars' || key === 'audioScriptureSpread'))
    return 'Select Continuous playback to use this stored setting.'
  if (mode === 2 && key === 'audioScriptureLead')
    return 'On cue plays immediately. Start delay applies to Continuous and Once.'
}

export function scriptureDelayIdle(s: Settings) {
  return s.audioScriptureWet || s.routes.audioScriptureWet
    ? undefined : 'Raise Echo level to enable the delay.'
}

/** Search may arrive before an effect is enabled. Lead to the one control
 * that exposes its settings without silently changing the user's scene. */
export function instrumentEntry(key: Field, s: Settings): { focus: Field; hint?: string } {
  if (instrumentFor(key) === 'river' && key !== 'riverEnabled' && key !== 'waterwaySource') {
    if (!s.riverEnabled) return { focus: 'riverEnabled', hint: `Turn on Upstream river to set ${settingLabel(key)}.` }
    if (key === 'riverSpeed' && !s.riverLinked)
      return { focus: 'riverLinked', hint: 'Turn on Link to waterfall to set Feed velocity.' }
    if (s.riverLinked && ['riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'].includes(key))
      return { focus: 'riverLinked', hint: `Turn off Link to waterfall to set ${settingLabel(key)}.` }
  }
  if (key.startsWith('audioFieldMic') && key.endsWith('Mute')) {
    const stand = stands.find(n => micKey(n, 'Mute') === key)
    if (stand && !Math.round(s[micKey(stand, 'Model')]))
      return { focus: micKey(stand, 'Model'), hint: `Choose mic ${stand} to use Mute.` }
  }
  if (key === 'metalTension' && !materialInDose('gallium', s))
    return { focus: 'tension', hint: 'Gallium uses the base liquid’s tension. Use Liquid metal in a secondary inlet to edit its tension separately.' }
  if (key === 'magmaViscosity' && !materialInDose('caldera', s))
    return { focus: 'viscosity', hint: 'Caldera uses the base liquid’s viscosity. Use Magma in a secondary inlet to edit its viscosity separately.' }
  if (key === 'worksCrest' && !s.worksSpill && !s.routes.worksSpill)
    return { focus: 'worksSpill', hint: 'Raise Spillway width to set the crest.' }
  if (key === 'dropHertz' && !s.dropPulse && !s.routes.dropPulse)
    return { focus: 'dropPulse', hint: 'Raise Pulse to set its rate.' }
  if (key === 'stretch' && !s.variance && !s.routes.variance)
    return { focus: 'variance', hint: 'Raise Variation to stretch the drops.' }
  if (key === 'dropBias' && s.dropMin === s.dropMax && !s.routes.dropMin && !s.routes.dropMax)
    return { focus: 'dropMin', hint: 'Set two different radii to use Size bias.' }
  const rhythm = scriptureRhythmIdle(key, s)
  if (rhythm) return rhythm
  const reason = scriptureTimingIdle(key, s)
  if (reason) return { focus: 'audioScriptureMode', hint: reason }
  if (delayDials.includes(key)) {
    const hint = scriptureDelayIdle(s)
    if (hint) return { focus: 'audioScriptureWet', hint }
  }
  if (instrumentFor(key, s) === 'liquid') {
    const gate = liquidGate(key, s)
    if (gate) return gate
  }
  for (const id of channels) {
    if (key === 'division' + id && !s[`sync${id}`])
      return { focus: `sync${id}`, hint: 'Switch on Sync to edit beats per cycle.' }
    if (key === 'rate' + id && s[`sync${id}`])
      return { focus: `sync${id}`, hint: 'Switch off Sync to edit the free rate.' }
  }
  if (key === 'lensZoom' && activeProfile(s) !== zoomProfile)
    return { focus: 'lensProfile', hint: 'Fit the 80–200 mm Tele zoom to use the zoom ring.' }
  if (key === 'lensMm' && activeProfile(s) === zoomProfile) return { focus: 'lensZoom', hint: 'The zoom ring sets the focal length of this lens.' }
  if (key === 'lensCharacter' && s.lensProfile === 'Original')
    return { focus: 'lensProfile', hint: 'Choose a lens profile to adjust its character.' }
  if ((key === 'gradStops' || key === 'gradPosition' || key === 'gradSoftness') && s.opticalFilter !== 'Graduated ND')
    return { focus: 'opticalFilter', hint: 'Fit the graduated ND filter to adjust the gradient.' }
  if (key === 'filterAngle' && s.opticalFilter !== 'Graduated ND' && s.opticalFilter !== 'Circular polarizer')
    return { focus: 'opticalFilter', hint: 'Graduated ND and the circular polarizer can rotate.' }
  if (key === 'filterStrength' && s.opticalFilter === 'None')
    return { focus: 'opticalFilter', hint: 'Choose an optical filter to adjust its strength.' }
  if (instrumentFor(key, s) === 'textures' && key !== 'look') return textureEntry(key as Parameter, s)
  if (instrumentFor(key) === 'growroom') {
    const gate = detailGate(key, s)
    if (gate) return gate
  }
  if (instrumentFor(key) === 'altar' && darkInscription(s, key))
    return { focus: 'sigil', hint: 'Raise Altar glow to adjust the colour, edge light and pulse.' }
  const sky = skyboxEntry(key, s) ?? moonEntry(key, s)
  if (sky) return sky
  if ((key === 'pixel' || key === 'filterMix') && s.filter === 'None') {
    return { focus: 'filter', hint: 'Choose a display format in PHiLTER to edit strength and pixel size.' }
  }
  if(key.startsWith('desktop') && (!desktopFor(s.theme) || key==='desktopStripe'&&!desktopFor(s.theme)?.stripes)) {
    return {focus:'theme',hint:key==='desktopStripe'?'Stripes are available in Amiga Workbench and striped desktops.':'Select a classic desktop theme to edit its window effects.'}
  }
  const fx = sendFor(key)
  if (key === 'demoFolds' && !radial(s.demo) && s.demo !== 'Off')
    return { focus: 'demo', hint: 'Choose Tunnel or Kaleidoscope for radial folds.' }
  if (fx === 'demoMix' && !spatialActive(s, fx)) {
    if (s.demoBypass || s.demo === 'Off') return { focus: 'demoBypass', hint: 'Switch SCENE.EXE on to edit material levels.' }
    return { focus: 'demoMix', hint: 'Raise Mix to edit material levels.' }
  }
  if ((fx === 'julia' || fx === 'orbitLens' || fx === 'orbitLight') && !spatialActive(s, fx)) {
    if (s.juliaBypass) return { focus: 'juliaBypass', hint: 'Switch Julia on to use material levels.' }
    if (!s.julia) return { focus: 'julia', hint: 'Raise Julia mix to use material levels.' }
    return { focus: fx, hint: fx === 'orbitLens' ? 'Raise Refraction to edit material levels.' : 'Raise Orbit light to edit material levels.' }
  }
  if (fx === 'glitch' && !spatialActive(s, fx)) {
    return s.bashBypass
      ? { focus: 'bashBypass', hint: 'Switch Distortion on to use material levels.' }
      : { focus: 'glitch', hint: 'Raise the Corruption T-bar to use material levels.' }
  }
  if (fx === 'halation' && !spatialActive(s, fx)) {
    return s.filmBypass
      ? { focus: 'filmBypass', hint: 'Switch Film on to use halation.' }
      : !s.filmWet
        ? { focus: 'filmWet', hint: 'Raise Film wet/dry to use halation.' }
        : { focus: 'halation', hint: 'Raise Halation to use material levels.' }
  }
  return { focus: key }
}
