import type { IconOrder } from '@waterfallsim/studio/ui/icon-order'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { html, nothing, type TemplateResult } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import { presets, type Settings } from '@waterfallsim/studio/scene/settings'
import { tours, withFollow, type Follow, type Tour, type TourPlayer } from '@waterfallsim/studio/scene/tours'
import { icon, logo } from '@waterfallsim/studio/ui/icons'
import { sequenceSteps } from '@waterfallsim/studio/ui/sequence-controls'
import { cueChooser, tourHold } from '@waterfallsim/studio/ui/tours'

export function toolbarBrand(openHelp: () => void) {
  return html`
    <a
      class="brand"
      href=${brand.repository}
      target="_blank"
      rel="noopener noreferrer"
      title="View source on GitHub"
      aria-label=${`${brand.name} source on GitHub`}
      >${logo}${brand.wordmark}</a
    >
    <button class="mobile-help" aria-label="Open controls" @click=${openHelp}>
      ${logo}
    </button>
  `
}

interface SceneChooser {
  icons?: IconOrder | undefined
  pins?: TemplateResult | typeof nothing
  grip: TemplateResult | typeof nothing
  devices: Devices
  tour: TourPlayer | null
  index: number
  popup: string | null
  presenting: boolean
  mixing: boolean
  mixCollapsed: boolean
  macrosOpen: boolean
  ready: boolean
  loading: boolean
  live: Settings
  random: TemplateResult | typeof nothing
  hintStep(direction?: -1 | 1): void
  stepScene(direction: -1 | 1): void
  stepCue(direction: -1 | 1): void
  jumpToCue(index: number): void
  menu(name: 'tours' | 'presets', event: MouseEvent): void
  openMix(): void
  toggleMacros(): void
  holdTour(): void
  followTour(tour: Tour): void
  stopTour(): void
}

function browse(state: SceneChooser, direction: -1 | 1) {
  const label = direction < 0 ? 'Previous preset' : 'Next preset'
  return html`<button class="square" aria-label=${label} aria-description="" data-tip=${label}
    @pointerenter=${(event: PointerEvent) => { if (event.pointerType !== 'touch') state.hintStep(direction) }}
    @pointerleave=${() => state.hintStep()}
    @focus=${(event: FocusEvent) => { if ((event.currentTarget as HTMLElement).matches(':focus-visible')) state.hintStep(direction) }}
    @blur=${() => state.hintStep()}
    @click=${() => state.stepScene(direction)}
  >${icon(direction < 0 ? 'left' : 'right', 17)}</button>`
}

export function sceneChooser(state: SceneChooser) {
  const { tour, live } = state
  const showTours = state.popup === 'tours'
  return html`
    <div class="preset">
      <div class="glass chooser" ${state.icons?.bind ?? nothing}>
        ${
          tour
            ? sequenceSteps({
                item: 'cue', size: 17, buttonClass: 'square',
                previous: !!(tour.position || tour.tour.loop || tour.departing), next: !!tour.next,
                previousTitle: 'Previous cue (←)', nextTitle: 'Next cue (→) · Press again to move on sooner',
                step: state.stepCue,
              }, cueChooser(tour, state.jumpToCue))
            : html`${browse(state, -1)}
                <button
                  class="scene"
                  aria-expanded=${state.popup === 'presets'}
                  @click=${(e: MouseEvent) => state.menu('presets', e)}
                >
                  ${icon('gallery', 16)} <span role="status" aria-live="polite">${state.loading ? 'Loading… ' : ''}${presets[state.index]?.name}</span
                  ><small>${String(state.index + 1).padStart(2, '0')} / ${presets.length}</small
                  >${icon(state.popup === 'presets' ? 'up' : 'down', 15)}
                </button>
                ${browse(state, 1)}`
        }
        ${state.random}
        ${
          !tour
            ? html`<button
                class="mix-launch"
                aria-label="Scene crossfader"
                aria-pressed=${state.mixing}
                aria-expanded=${state.mixing && !state.mixCollapsed}
                aria-keyshortcuts=${state.devices.shortcut('mix') || nothing}
                title=${state.devices.hint('mix', 'Blend two live scenes with a crossfader')}
                ?disabled=${!state.ready}
                @click=${state.openMix}
              >
                A/B<span> mix</span>
              </button>`
            : nothing
        }
        ${state.presenting ? nothing : html`<studio-launch kind="macros" .binding=${state.devices.shortcut('macros')} .settings=${live} .expanded=${state.macrosOpen}
          @toggle-window=${state.toggleMacros}></studio-launch>`}
        <div class="tour-actions">
          ${tour ? tourHold(tour, state.holdTour) : nothing}
          ${tour ? html`<follow-action compact .tour=${tour.tour}
            @follow-change=${({ detail }: CustomEvent<Follow>) => state.followTour(withFollow(tour.tour, detail))}></follow-action>` : nothing}
          ${tour ? html`<button class="stop" aria-label="Stop tour"
            title=${`Stop ${tour.tour.name} · ${tour.position + 1} / ${tour.tour.cues.length}`}
            @click=${state.stopTour}><span class="stop-mark"></span></button>` : nothing}
          <button
            class="tour-options"
            aria-label="Choose a tour"
            title=${state.devices.hint('tours', tour ? `${tour.tour.name} · Browse or edit tours` : 'Browse tours')}
            aria-expanded=${showTours}
            @click=${(e: MouseEvent) => state.menu('tours', e)}
          >
            ${tour ? nothing : icon('slideshow', 16)}<span>Tours</span>
            ${!tour ? html`<small>${tours.length}</small>` : nothing}${icon(showTours ? 'up' : 'down', 14)}
          </button>
        </div>
        ${state.pins}
      </div>
      ${state.grip}
    </div>
  `
}
