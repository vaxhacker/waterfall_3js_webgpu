import { html, type TemplateResult } from 'lit'
import type { DebrisMark } from '@waterfallsim/studio/scene/debris'
import type { Lab } from '@waterfallsim/studio/runtime'
import { opposite, type SceneSlot, type Side } from '@waterfallsim/studio/scene/crossfader'
import { airState } from '@waterfallsim/studio/scene/environment'
import { modulate } from '@waterfallsim/studio/scene/modulation'
import { presets, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Intro } from '@waterfallsim/studio/scene/tour-intro'
import type { Tour, TourPlayer } from '@waterfallsim/studio/scene/tours'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import { definitions } from '@waterfallsim/studio/ui/apps'
import type { ColorPick } from '@waterfallsim/studio/ui/color-console'
import { instrumentOwner } from '@waterfallsim/studio/ui/instrument-owner'
import type { InstrumentView } from '@waterfallsim/studio/ui/instrument-view'
import type { StudioHost } from '@waterfallsim/studio/ui/script-studio'
import { sceneToken, type SceneOwner } from '@waterfallsim/studio/ui/loaded-scenes'
import type { PlayTourAt } from '@waterfallsim/studio/ui/tours'

export type EditorId = Exclude<AppId, 'widget'>

/** What the scene hands to every open window. */
export interface WindowView {
  live: Settings
  base: Settings
  frame: () => Settings
  scene: string | number
  owner: SceneOwner
  sceneName: string | undefined
}

interface Inputs {
  /** A temporary launcher preview, never written to the scene. */
  sample?: Settings
  base: Settings
  index: number
  error: boolean
  history: InstrumentView['history']
  loupe: InstrumentView['loupe']
}

type Handler<T> = (event: CustomEvent<T>) => void
interface Frame {
  visit: object
  mixerSide: Side | undefined
  mixerFrame: (slot: SceneSlot) => Settings
  seen: WindowView
  live: Lab['glance']
  away: boolean
  cover: boolean
  separate: boolean
  reviewing: boolean
  loaded: Settings | undefined
  inputScene: SceneOwner
  tour: TourPlayer | null
  sample: string | undefined
  ramp: readonly string[] | undefined
  concealed: boolean
  sessions: InstrumentView['sessions']
  moving: InstrumentView['moving']
  broadcast: InstrumentView['broadcast']
  readOpenApps: InstrumentView['readOpenApps']
  readOpened: InstrumentView['readOpened']
  pickColor: Handler<ColorPick>
  sound: () => void
  startTour: Handler<Tour>
  presentTour: Handler<Tour>
  playFromMarker: Handler<PlayTourAt>
  draftPlayback: Handler<'pause' | 'resume'>
  draftScene: Handler<{ index: number; scene: string }>
  showIntro: Handler<Intro>
}

/** The menu samples the scene without the editing services of a live frame.
 * Windows and inline answers share both the frame and the component templates. */
export class AppHost {
  constructor(private readonly lab: Lab) {}

  private readonly readSignalTime = () => this.lab.sim.signalTime
  private readonly readSimTime = () => this.lab.sim.time
  private readonly readTargetDistance = () => this.lab.camera.targetDistance
  private readonly readTransit = () => this.lab.sim.transit
  private readonly readTurn = () => this.lab.sim.surges.turn
  private readonly readTerrain = () => this.lab.sim.terrain
  private readonly readLand = () => this.lab.land
  private readonly readQuench = () => this.lab.sim.quench
  private readonly readMotes = () => this.lab.sim.motes
  private readonly readPaces = () => this.lab.sim.paces
  private readonly readSpheres = () => this.lab.sim
  private readonly readDebris = () => {
    const marks: DebrisMark[] = []
    for (const b of this.lab.sim.bodies) if (b.debris) marks.push({ x: b.p.x, z: b.p.z, form: b.debris })
    return marks
  }
  private readonly handleDebris = (event: CustomEvent<'release' | 'clear'>) => {
    const { lab } = this
    if (event.detail === 'clear') lab.sim.clearDebris()
    else if (event.detail === 'release') lab.sim.dropDebris(lab.live)
    lab.invalidate()
  }
  private readonly liveSwitch = () => this.lab.crossfader?.switcher

  render(id: EditorId, inputs: Inputs, frame?: Frame, listener?: StudioHost): TemplateResult {
    const { lab } = this, { sim } = lab
    const { index, error } = inputs
    const seen = frame?.seen
    const base = seen?.base ?? inputs.sample ?? inputs.base
    const settings = () => seen ? lab.crossfader ? seen.frame() : seen.live : inputs.sample ?? lab.live
    switch (id) {
      case 'mixer': {
        const side = frame?.mixerSide
        const mix = side && lab.crossfader
        const bank = side && mix?.slot(side)
        const other = side && mix?.slot(opposite(side))
        return html`<sound-mixer .deck=${bank ?? lab.crossfader?.active} ?preview=${!frame} .mix=${mix} .side=${side}
        .otherSettings=${other && frame?.mixerFrame(other)}
        .base=${bank?.settings ?? base} .scene=${bank ? sceneToken(bank) : frame?.visit}
        .settings=${bank && frame ? frame.mixerFrame(bank) : settings()}
        .audioState=${lab.audio.state} .paused=${sim.paused}
        .watchVideo=${frame && !error ? lab.watchVideo : undefined} .rig=${frame ? lab.camera : undefined}
        .reader=${lab.audio.enabled && !frame?.away ? lab.audio.meterLevels : undefined}
        .sampleRate=${lab.audio.sampleRate}
        @toggle-audio=${frame?.sound}></sound-mixer>`
      }
      case 'color': return html`<color-console .base=${base} .editVisit=${frame?.visit} .sceneKey=${seen?.scene ?? index}
        .settings=${settings()} .reader=${frame || lab.ready ? lab.readColorScope : undefined}
        .inkReader=${frame ? lab.readInk : undefined} .inspectGrade=${frame ? lab.previewGrade : undefined}
        .concealed=${frame?.concealed} .sample=${frame?.sample} .ramp=${frame?.ramp}
        @pick-color=${frame?.pickColor}></color-console>`
      case 'input': return html`<side-chain .preview=${frame ? undefined : lab.chain}
        .owner=${frame && (lab.crossfader?.active ?? frame.inputScene)}
        .paused=${sim.paused} .playing=${lab.audio.enabled} .settings=${settings()}
        @play-tour=${frame?.startTour}></side-chain>`
      case 'timeline': {
        if (!frame) return html`<tour-editor preview></tour-editor>`
        const { tour } = frame
        return html`<tour-editor .liveSwitch=${lab.crossfader ? this.liveSwitch : undefined}
          .scrub=${lab.scrubTour} .settings=${lab.settings} .index=${index} .player=${tour}
          .touring=${tour?.tour} .paused=${sim.paused} .cued=${!!tour?.cued}
          .playing=${!sim.paused && !frame.cover && (!tour?.held || tour.departing)}
          @present-tour=${frame.presentTour} @play-tour-at=${frame.playFromMarker}
          @tour-playback=${frame.draftPlayback} @choose-tour-scene=${frame.draftScene}
          @show-intro=${frame.showIntro}></tour-editor>`
      }
    }

    const { needs } = definitions[id]
    const rig = needs.includes('rig') || needs.includes('camera') || (frame && needs.includes('windowRig'))
    const origin = needs.includes('origin')
    const material = id === 'liquid' || id === 'walker'
    // Sample before the material blend so previews apply it only once.
    const source = !seen
      ? inputs.sample ?? (material || id === 'droplets' || id === 'tension' ? modulate(base, sim.signalTime, lab.chain) : lab.live)
      : id === 'bindings' ? seen.live
      : frame && !frame.away && lab.crossfader && definitions[id].group === 'Sound' ? frame.mixerFrame(lab.crossfader.active)
      : frame?.separate && id === 'icicle' && !frame.away ? airState(seen.frame(), sim.time, sim.airMotion)
      : frame?.separate || material ? seen.frame() : seen.live
    const dye = frame && needs.includes('dye') ? sim.dye : undefined
    const live = frame?.live
    return html`<instrument-view .deck=${lab.crossfader?.active} ?standalone=${!!frame} .scriptHost=${listener} .app=${id}
      .doused=${needs.includes('doused') && sim.quench.out}
      .owner=${seen && instrumentOwner(id, seen.owner)} .editVisit=${frame?.visit}
      .origin=${origin ? frame?.loaded : undefined}
      .sceneName=${seen ? seen.sceneName : presets[lab.crossfader?.active.index ?? index]?.name}
      .audio=${lab.audio} .playing=${!sim.paused} .audible=${lab.audio.state === 'running' && (!needs.includes('jog') || !frame?.broadcast?.speakersMuted)}
      .watchVideo=${error ? undefined : lab.watchVideo} .watchSky=${error ? undefined : lab.watchSky}
      .watchPool=${frame && needs.includes('watchPool') && !error ? lab.watchPool : undefined}
      .readTime=${id === 'lfo' || id === 'px24' || (frame && id === 'waterfallscript') ? this.readSignalTime : this.readSimTime}
      .readTransit=${this.readTransit} .readWasteTurn=${lab.readWasteTurn}
      .pathClock=${id === 'pathfinder' && frame ? lab.paths : undefined}
      .readTerrain=${this.readTerrain} .readLand=${this.readLand}
      .readQuench=${this.readQuench} .readMotes=${this.readMotes} .readPaces=${this.readPaces}
      .readTurn=${frame && this.readTurn} .readTargetDistance=${this.readTargetDistance}
      .readBeamClock=${frame && needs.includes('readClock') ? lab.readBeamClock : undefined}
      .readSails=${frame && needs.includes('readSails') ? lab.readSails : undefined}
      .renderer=${frame && id === 'encascada' && lab.ready && !frame.away && !frame.reviewing ? lab.preview : undefined}
      .noHdr=${listener && !lab.hdrAvailable ? lab.hdrMessage : undefined}
      .rig=${rig ? lab.camera : undefined} .terrain=${frame && needs.includes('terrain') ? sim.terrain : undefined}
      .black=${frame && needs.includes('black') && lab.programFade.black}
      .broadcast=${id === 'onair' ? frame?.broadcast : undefined}
      .loupe=${id === 'loupe' ? inputs.loupe : undefined}
      .history=${id === 'history' || listener ? inputs.history : undefined}
      .sessions=${id === 'history' ? frame?.sessions : undefined} .moving=${listener && frame?.moving}
      .readOpenApps=${frame?.readOpenApps} .readOpened=${frame?.readOpened}
      .prepareTerrain=${frame && needs.includes('prepareTerrain') ? lab.prepareTerrain : undefined}
      .readSpheres=${frame && needs.includes('readSpheres') ? this.readSpheres : undefined}
      .readDebris=${needs.includes('readDebris') ? this.readDebris : undefined}
      @debris-action=${id === 'debris' ? this.handleDebris : undefined}
      .dye=${dye} .traceRevision=${!dye || !live ? undefined :
        sim.paused || live.dyeHold || !live.dyeEnabled || !live.riverEnabled || live.freeze >= 100
          ? dye.revision : Number(dye.canUndoWash)}
      .settings=${source} .base=${base}></instrument-view>`
  }
}
