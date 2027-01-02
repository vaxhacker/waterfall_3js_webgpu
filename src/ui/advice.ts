/**
 * The help text of every setting.
 */
import { coreAdvice } from '@waterfallsim/studio/scene/core-settings'
import { altarDials } from '@waterfallsim/studio/scene/altar'
import { ingredientDials, lava } from '@waterfallsim/studio/scene/lava'
import { beadShape } from '@waterfallsim/studio/scene/drop-profile'
import { originalSuspension } from '@waterfallsim/studio/scene/suspended'
import { lensAdvice } from '@waterfallsim/studio/scene/lens'
import { mixtureAdvice } from '@waterfallsim/studio/scene/liquid-mix'
import { nozzle } from '@waterfallsim/studio/scene/nozzle'
import { cascadeAdvice } from '@waterfallsim/studio/scene/cascade'
import { cycleHelp } from '@waterfallsim/studio/scene/forecast-cycle'
import { diveAdvice } from '@waterfallsim/studio/scene/dive-design'
import { frameAdvice } from '@waterfallsim/studio/scene/framing'
import { illuminationAdvice } from '@waterfallsim/studio/scene/illumination'
import { moonlight } from '@waterfallsim/studio/scene/moonlight'
import { night, terminal } from '@waterfallsim/studio/scene/night-effects'
import { reliefs } from '@waterfallsim/studio/scene/reliefs'
import { terraces } from '@waterfallsim/studio/scene/terraces'
import { relics } from '@waterfallsim/studio/scene/relics'
import { orreryAdvice } from '@waterfallsim/studio/scene/orrery'
import { planetarium } from '@waterfallsim/studio/scene/planetarium'
import { foundry } from '@waterfallsim/studio/scene/foundry'
import { effluent } from '@waterfallsim/studio/scene/effluent'
import { liminal } from '@waterfallsim/studio/scene/liminal'
import { resort } from '@waterfallsim/studio/scene/resort'
import { machines } from '@waterfallsim/studio/scene/machines'
import { suns } from '@waterfallsim/studio/scene/suns'
import { printmaking } from '@waterfallsim/studio/scene/printmaking'
import { mask } from '@waterfallsim/studio/scene/mask'
import { palace } from '@waterfallsim/studio/scene/palace'
import { drawing } from '@waterfallsim/studio/scene/drawing'
import { neon } from '@waterfallsim/studio/scene/neon'
import { syrup } from '@waterfallsim/studio/scene/syrup'
import { evergreen } from '@waterfallsim/studio/scene/evergreen'
import { airjet } from '@waterfallsim/studio/scene/airjet'
import { orbits } from '@waterfallsim/studio/scene/orbits'
import { checker } from '@waterfallsim/studio/scene/checker'
import { floorDials } from '@waterfallsim/studio/scene/hard-floor'
import { industrial } from '@waterfallsim/studio/scene/industrial'
import { webWorld } from '@waterfallsim/studio/scene/vr-world'
import { idle } from '@waterfallsim/studio/scene/idle'
import { sceneMasters } from '@waterfallsim/studio/scene/macro-dials'
import { growth } from '@waterfallsim/studio/scene/growth'
import { wetPatterns } from '@waterfallsim/studio/scene/wet-patterns'
import { stability } from '@waterfallsim/studio/scene/stability'
import { waterLight } from '@waterfallsim/studio/scene/water-light'
import { dyeAdvice } from '@waterfallsim/studio/scene/dye'
import { flightControls } from '@waterfallsim/studio/scene/decompression'
import { nappe } from '@waterfallsim/studio/scene/nappe'
import { groupAdvice } from '@waterfallsim/studio/scene/setting-groups'
import { scriptureWordsAdvice } from '@waterfallsim/studio/scene/scripture-words'
import { whitewater } from '@waterfallsim/studio/scene/whitewater'
import { veil } from '@waterfallsim/studio/scene/veil'
import { sandAdvice } from '@waterfallsim/studio/scene/sand'
import { whirlAdvice } from '@waterfallsim/studio/scene/whirlpool'
import { stationAdvice } from '@waterfallsim/studio/scene/station'
import { waterfrontAdvice } from '@waterfallsim/studio/scene/waterfront'
import { sceneryAdvice } from '@waterfallsim/studio/scene/scenery'
import { saverAdvice } from '@waterfallsim/studio/scene/saver'
import { moteAdvice } from '@waterfallsim/studio/scene/motes'
import { oilAdvice } from '@waterfallsim/studio/scene/oil'
import { skyAdvice } from '@waterfallsim/studio/scene/sky'
import { splashAdvice } from '@waterfallsim/studio/scene/splash'
import { steamAdvice } from '@waterfallsim/studio/scene/steam'
import { fireAdvice } from '@waterfallsim/studio/scene/fire'
import { lifeAdvice } from '@waterfallsim/studio/scene/life'
import { pond } from '@waterfallsim/studio/scene/pond'
import { works } from '@waterfallsim/studio/scene/headworks-design'
import { flood } from '@waterfallsim/studio/scene/flood-memory'
import { rippleAdvice } from '@waterfallsim/studio/scene/ripples'
import { chainAdvice } from '@waterfallsim/studio/scene/sidechain-design'
import { insertAdvice } from '@waterfallsim/studio/scene/insert-design'
import { audioAdvice } from '@waterfallsim/studio/scene/audio-design'
import { effectAdvice } from '@waterfallsim/studio/scene/zone-effects'
import { gradeAdvice } from '@waterfallsim/studio/scene/zones'
import { colorAdvice } from '@waterfallsim/studio/scene/color'
import { opticsAdvice } from '@waterfallsim/studio/scene/optics'
import { textureAdvice } from '@waterfallsim/studio/scene/textures'
import { designerAdvice } from '@waterfallsim/studio/scene/designer'
import { pourAdvice } from '@waterfallsim/studio/scene/pour'
import { skipAdvice } from '@waterfallsim/studio/scene/skipping'
import { fixtures, lampParts, lampHelp, type LampKey } from '@waterfallsim/studio/scene/lighting'
import { channels, type Settings, type Channel } from '@waterfallsim/studio/scene/settings'
const lfoHelp = {
  chance: 'Chance of opening a probability gate for the first half of each cycle. Choose Probability gate in Waveform.',
  shape: 'Choose how sliders move each cycle. Sine is smooth. Hold picks a new random value.',
  sync: 'Use beats per cycle at the shared LFO tempo. Turn off for cycles per second.',
  rate: 'Set how many cycles play each second.',
  depth: 'Set how far the signal moves each assigned slider.',
  phase: 'Offset the starting point in the waveform.',
  division: 'With Sync on, turn from ×4 to ÷32. Click the ratio to type an exact number of beats per cycle.',
  envelope: 'Shape this LFO with attack, decay, sustain and release. Switch on to start.',
  envelopeTo: 'Choose what the envelope opens and closes: the depth, or how much FM, Fold or Squish bends the wave.',
  loop: 'Repeat after release. Turn off for a single pass.',
  delay: 'Wait before the attack. In a loop it is a rest between two passes.',
  attack: 'Time to rise from zero to full strength.',
  attackCurve: 'Curve the rise. Right starts fast and settles slowly, left starts slowly. Zero is a straight line.',
  decay: 'Time to fall from full strength to the sustain level.',
  decayCurve: 'Curve the fall to the sustain level. Right drops fast at first, left drops late. Zero is a straight line.',
  sustain: 'Strength that is left after decay.',
  hold: 'How long to stay at the sustain level.',
  release: 'Time to fade from the sustain level to zero.',
  releaseCurve: 'Curve the fade to zero. Right drops fast at first, left drops late. Zero is a straight line.',
  fm: 'Let another LFO speed this one up and slow it down. At zero it keeps its own pace.',
  fmFrom: 'Choose the LFO that bends the speed of this one.',
  fold: 'Push the wave past its peaks and fold it back, for extra bumps in each cycle. Square waves have no peaks to fold.',
  squish: 'Lean the wave. Right rises slowly and drops fast, left the other way round. It sets the width of a square.',
}
const oscillators = Object.fromEntries(
  channels.flatMap((id) => Object.entries(lfoHelp).map(([key, text]) => [key + id, `LFO ${id} · ${text}`])),
) as Record<`${keyof typeof lfoHelp}${Channel}`, string>

const lamps = Object.fromEntries(
  fixtures.flatMap((id) => lampParts.map((part) => [id + part, lampHelp[part]])),
) as Record<LampKey, string>
export const advice: Record<Exclude<keyof Settings, 'routes'>, string> = {
  stoppedVoices: 'Keep switched-off instruments silent while preserving their modulation connections.',
  fallsOff: 'Keep Falls silent while its controls are mapped. Switch Falls on to hear the mapped levels again.',
  explorerFolders: 'Organize shortcuts saved with this scene. Personal folders stay on this device.',
  effectChains: 'Choose the effects in each signal chain and drag their headers to change the processing order.',
  vintageFX: 'Add EQ+ to place a vintage equalizer anywhere in the rack. Vintage on other effects follows their bypass and position.',
  vintageEQ: 'Open EQ+ at the start of the rack to edit a saved vintage equalizer.',
  macroLibrary: 'Save named macro positions for this scene. Picking a preset moves the faders while keeping their assignments.',
  octopus: 'Mix up to three signals. Map the combined envelope to eight controls with independent ranges and curves.',
  macroMap: 'Rename a master slider, choose its targets and shape each range.',
  macroLook: 'Choose the wallpaper, controls and labels of the Macros panel for this scene.',
  ...coreAdvice,
  ...lamps,
  ...moteAdvice,
  ...saverAdvice,
  ...oilAdvice,
  ...skyAdvice,
  ...cycleHelp,
  ...diveAdvice,
  ...frameAdvice,
  ...sceneryAdvice,
  ...whirlAdvice,
  ...stationAdvice,
  ...waterfrontAdvice,
  ...illuminationAdvice,
  ...moonlight.advice,
  ...night.advice,
  ...altarDials.advice,
  altarForm: 'Change the stone silhouette on the same foundation in the pool.',
  altarMark: 'Choose the upright engraving on the front of the stone.',
  altarStone: 'Finish the altar alone. Basalt uses the original scene stone.',
  ...lava.advice,
  ...ingredientDials.advice,
  ...beadShape.advice,
  ...terminal.advice,
  ...terraces.advice,
  ...relics.advice,
  ...reliefs.advice,
  ...planetarium.advice,
  ...orreryAdvice,
  ...foundry.advice,
  ...effluent.advice,
  ...liminal.advice,
  ...resort.advice,
  resortEnabled: 'Replace the landscape with a swimming pool or fit it inside the active gallery. Switch off to restore the scene and keep the design.',
  ...machines.advice,
  ...suns.advice,
  ...printmaking.advice,
  ...mask.advice,
  ...palace.advice,
  ...drawing.advice,
  ...neon.advice,
  ...syrup.advice,
  ...evergreen.advice,
  ...airjet.advice,
  ...orbits.advice,
  ...checker.advice,
  ...floorDials.advice,
  floodEnabled: 'Raise the pool and leave a wet line as it recedes. Switching off clears the stain when time runs. Hard floor uses a separate volume.',
  hardFloor: 'Replace the pool with a hard floor. Pour water to form puddles or let the falls flood it. Switching back to the pool clears the puddles.',
  ...industrial.advice,
  ...webWorld.advice,
  ...idle.advice,
  ...growth.advice,
  ...wetPatterns.advice,
  ...sceneMasters.advice,
  ...whitewater.advice,
  ...nappe.advice,
  ...groupAdvice,
  audioTekherLoop: 'Lock the most recent BAD MATH steps, including rests, bursts and pitch choices. Release to resume evolution.',
  ...scriptureWordsAdvice,
  ...flightControls.advice,
  ...dyeAdvice,
  ...waterLight.advice,
  ...stability.advice,
  ...originalSuspension.advice,
  ...veil.advice,
  ...sandAdvice,
  ...splashAdvice,
  ...steamAdvice,
  ...fireAdvice,
  ...lifeAdvice,
  ...pond.advice,
  ...works.advice,
  worksDivider: 'Divider proportions the metered flow between the falls and the bypass. Sluice stores water behind the blade and frees the crest when lifted above the stream.',
  worksEnabled: 'Store the river supply behind a moving gate. Its release feeds the fall, and the arriving water sets pool height instead of the flood cycle. Reverse and suspended falls bypass the gate.',
  ...flood.advice,
  ...rippleAdvice,
  ...chainAdvice,
  ...audioAdvice,
  ...insertAdvice,
  routeRanges: 'Set each mapping’s minimum, maximum, input scale and response curve.',
  routeAmounts: 'Individual strength and direction of each mapping.',
  chainLanes: 'Choose an input band, scene follower or scene trigger for each sidechain destination. The full input follows the level of the connected source.',
  ...colorAdvice,
  ...gradeAdvice,
  ...effectAdvice,
  ...opticsAdvice,
  ...cascadeAdvice,
  ...nozzle.advice,
  ...mixtureAdvice,
  ...lensAdvice,
  ...textureAdvice,
  ...designerAdvice,
  ...pourAdvice,
  ...skipAdvice,
  liquid: 'Loads the density, viscosity, optical properties and boiling point of a liquid.',
  look: 'Choose how the world is shaded. Terrain and plant placement stay fixed.',
  region: 'Build a new landscape and reset the camera to its establishing shot.',
  backdrop: 'Replace the horizon without changing the terrain. Water reflects the selected panorama.',
  sky: 'Change the color and strength of sunlight and ambient sky light.',
  weather: 'Choose what falls through the air, then raise intensity.',
  shelter: 'Landscape encloses the fire only in a cavern. Open bank removes the shelter.',
  bed: 'Change how stone and the submerged bed scatter and reflect light.',
  space: 'Bend the scene or connect opposite pool edges with a twist.',
  path: 'Move the camera automatically. Upstream frames the optional river.',
  filter: 'Choose a display format after film and lens effects. PHiLTER changes the finished image.',
  philterBypass: 'Compare the original output without losing the selected format, strength or pixel size.',
  stock: 'Choose a film-inspired response curve. Set its contribution with stock strength.',
  theme:
    'Choose the color, glass and shape of the windows. Classic desktops also change the controls, lettering and title bars.',
  lettering: 'Style interface text independently of world shading.',
  size: 'Set the longest output edge. Auto can reduce resolution to keep motion smooth.',
  quality: 'Increase simulation grid density, spray count and reflection detail.',
  model: 'Inspect normals, surface height or depth instead of the finished image.',
  ball: 'Pick what to drop. The hollow rubber duck rights itself in the current. Dense objects such as steel sink.',
  birdDetail: 'Higher tiers add wing layers, facial markings and bill detail.',
  demo: 'Remap screen coordinates or composite animated bands of light.',
  planetType: 'Select a planet. Give it a positive angular radius to reveal it.',
  moonType: 'Choose a second celestial body with its own orbit and illumination.',
  boltType:
    'Switch between vertical forks, chained arcs, sheet glow, multi-contact strikes and cloud crawlers.',
  pattern: 'Apply a periodic deformation to the world. Increase deformation to see it.',
  ...oscillators,
  avenue: 'Set the Waterfall Avenue mastering chain on a strip or the shared Master.',
  px24: 'Draw two looping patterns for sound, picture or both.',
  lfoClock: 'Playhead and envelope trigger times for the eight oscillators.',
  hdr: 'Use extended display range on compatible hardware. PNG saves in standard range.',
  fire: 'Light the hearth and enable heating a stick. Shelter is a separate choice.',
  inverted: 'Rotate the view and pointer controls by 180 degrees.',
  bars: 'Mask the top and bottom of the image for a widescreen composition.',
  aa: 'Soften stair steps along high-contrast edges with a screen-space pass.',
  ao: 'Darken tight creases using nearby depth samples.',
  trace: 'Follow refracted rays through the visible depth buffer for a more accurate pool bed.',
  shadows: 'Project the sun shadow map onto the world.',
  foliage: 'Show the bank vegetation. Palms and alien flora have independent counts.',
  riverLinked: 'Share flow, chop, turbulence and foam with the waterfall. Turn off to tune only the river.',
  riverEnabled: 'Connect the upstream channel to the lip. Turn off to use the direct flow control.',
  altar: 'Build a carved basalt altar in the shallows.',
  rackVoice: 'Choose a performance to recall its circuit settings and wiring. Studio routes stay connected.',
  rackWire: 'Move the gold lead to change the signal path and keep your dial positions.',
  rackMix: 'Blend the processed return into the clean picture. Zero silences the rack.',
  rackSeed: 'Move the interference pattern and carrier phase without changing the wiring.',
  rackBend: 'Pull groups of scan lines sideways. Loose lock feeds interference back into the timebase.',
  rackRoll: 'Lose vertical sync. Cross zero to reverse the direction of travel.',
  rackSnow: 'Mix in broadband noise and bursts of interference.',
  rackGhost: 'Add a delayed reflection of the transmission. Go below zero for an inverted echo.',
  rackBleed: 'Delay and soften colour while retaining faster brightness transitions.',
  rackPhase: 'Rotate the colour decoder reference. Saturated parts change hue first.',
  rackFold: 'Drive the signal through repeated folds, turning highlights back into shadows.',
  rackEdge: 'Feed sharp changes in brightness back into the picture for outline and ringing effects.',
  rackCarrier: 'Mix in the video oscillator. Line pairs sets its spatial frequency.',
  rackPitch: 'Set the density of the injected waveform. Raise Raster injection to see it.',
  rackReturn: 'Return the last picture to this one during playback. Higher gain extends its memory.',
  rackSpin: 'Rotate and enlarge each return. Raise Loop gain to see the trail.',
  rackFreeze: 'Keep one picture in the return. Turn Return twist to rotate the held frame over the live input.',
  rackRiftOff: 'Switch the RIFT scan processor in or out. Bright areas lift the beam.',
  rackLift: 'Raise bright parts of each scan line into peaks. Use the RIFT switch to see them.',
  rackLines: 'Choose the number of horizontal sweeps from top to bottom.',
  rackBypass: 'Bypass VideoRack and keep the control positions and modulation.',
  rackSyncOff: 'Bypass Receiver and keep the control positions and modulation.',
  rackAirOff: 'Bypass Aerial and keep the control positions and modulation.',
  rackColorOff: 'Bypass Spectra and keep the control positions and modulation.',
  rackFoldOff: 'Bypass Thorns and keep the control positions and modulation.',
  rackPatternOff: 'Bypass Lattice and keep the control positions and modulation.',
  rackLoopOff: 'Bypass Reprise and keep the control positions and modulation.',
  saverBypass: 'Hide all screensaver effects and keep their settings. The water, camera, sound and dropped objects stay live.',
  hallBypass: 'Remove the gallery, its lighting and its room reflections. Switch back on to rebuild the same room.',
  filmBypass: 'Compare with the film processing bypassed. Your settings and underlying camera remain unchanged.',
  demoBypass: 'Bypass the screen effect while keeping its selection, material levels and modulation.',
  juliaBypass: 'Bypass orbit light and refraction. World surface texture and its drift remain independent.',
  bashBypass: 'Switch off video damage without losing the preset, damage amounts or material levels.',
}
