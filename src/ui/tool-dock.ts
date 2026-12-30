import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { html, nothing, type TemplateResult } from 'lit'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { tools, type Settings, type Tool } from '@waterfallsim/studio/scene/settings'
import { holdAction } from '@waterfallsim/studio/ui/hold-action'
import type { IconOrder } from '@waterfallsim/studio/ui/icon-order'
import { icon } from '@waterfallsim/studio/ui/icons'
import { action } from '@waterfallsim/studio/ui/shared'
import { toolIds } from '@waterfallsim/studio/ui/tool-catalog'

export const hints: Record<Tool, string> = {
  Orbit: 'Drag to orbit · Scroll to zoom · Shift + drag to pan',
  Pour: 'Hold and drag over the pool to pour',
  Splash: 'Click or flick to toss water',
  Skip: 'Click to aim or drag across the pool to skip a stone',
  Drop: 'Click to drop · Flick to throw · Choose the object with the arrow',
}

interface ToolDock {
  grip: TemplateResult
  icons: IconOrder
  devices: Devices
  hint(tool: Tool): string
  tool: Tool
  sim: Pick<Simulation, 'paused' | 'skips' | 'hearth'>
  live: Settings
  fire: boolean
  recovering: boolean
  magnifying: boolean
  probing: boolean
  message: string
  history: TemplateResult
  use(tool: Tool, gesture: 'tap' | 'hold'): void
  stick(action: 'Fire' | 'Pool' | 'Lift'): void
  stopPour(): void
  editLoupe(): void
  toggleLoupe(): void
  pause(): void
  step(): void
  speed(): void
}

export function toolDock(state: ToolDock) {
  const { tool, sim, live } = state
  const text =
    (state.recovering ? 'Restoring graphics…' : state.message) ||
    (state.magnifying ? '' : sim.paused
      ? state.probing ? 'Time frozen · Z changes source · + or − sets area' : 'Time frozen · Drag to orbit' + state.devices.prompt('bullet', 'for cinematic orbit')
      : tool === 'Skip' && sim.skips
        ? `${sim.skips} skips`
        : '')
  return html`<div class="glass dock" ${state.icons.bind} role="toolbar" aria-label="Interaction tools">
    ${
      !state.magnifying && tool === 'Drop' && live.ball === 'Stick' && !state.message
        ? html`<div class="hint wood">
            <span>${sim.paused ? 'Paused' : sim.hearth.state} · ${Math.round(100 * sim.hearth.heat)}%</span>
            ${state.fire ? html`<button @click=${() => state.stick('Fire')}>Toss into fire</button>` : nothing}
            <button @click=${() => state.stick('Lift')}>
              ${sim.hearth.state === 'Heating' ? 'Pull out' : 'Pick up'}
            </button>
            <button @click=${() => state.stick('Pool')}>
              ${sim.hearth.heat > 0 ? 'Quench' : 'Toss into pool'}
            </button>
          </div>`
        : live.pourLocked && !state.message
          ? html`<div class="hint wood">
              <span>${live.nozzle} flowing</span
              ><button
                @click=${() => state.stopPour()}
              >
                Stop pour
              </button>
            </div>`
          : text
            ? html`<div class="hint" role="status">${text}</div>`
            : nothing
    }
    ${tools.map(t => {
      const editor = toolIds[t]
      return html`<div class="tool-pair">
        <button
          class="tool"
          title=${`${t === 'Drop' ? `${live.ball} · ` : ''}${state.devices.hint(t, state.hint(t))} · Hold or press ↓ to edit`}
          aria-pressed=${!state.magnifying && !state.probing && tool === t}
          data-editor=${editor}
          aria-description=${`Click to use ${t}. Hold or press ↓ to open its editor.`}
          aria-keyshortcuts=${state.devices.shortcut(t) || nothing}
          ${holdAction(() => state.use(t, 'hold'))}
          @click=${() => state.use(t, 'tap')}
        >
          ${icon(t === 'Drop' && live.ball === 'Stick' ? 'Stick' : t, 22)}${t}
        </button>
      </div>`
    })}
    <div class="tool-pair">
      <button class="tool" aria-label="Loupe · Magnifying glass" aria-keyshortcuts=${state.devices.shortcut('loupe') || nothing} data-editor="loupe"
        aria-pressed=${state.magnifying}
        ${holdAction(() => state.editLoupe())}
        @click=${() => state.toggleLoupe()}
        title=${state.devices.hint('loupe', appTitles.loupe) + ' · Hold or press ↓ to edit. Click the image to pin, drag to move, wheel to zoom.'}>
        ${icon('loupe', 22)}Loupe
      </button>
    </div>
    <div class="line"></div>
    <div class="history">${state.history}</div>
    <div class="transport">
      <button
        class="pause"
        aria-label=${sim.paused ? 'Resume' : 'Pause'}
        title=${state.devices.hint('pause', 'Play / pause')}
        @click=${state.pause}
      >
        ${icon(sim.paused ? 'play' : 'pause', 21)}
      </button>
      ${sim.paused ? action('step', state.devices.hint('step', 'Advance one step'), () => state.step(), 17) : nothing}
      <div class="speed">
        <button
          title=${appTitles.speed} aria-label=${appTitles.speed}
          @click=${() => state.speed()}
        >
          ${live.timeScale.toFixed(2)}× ${icon('clock', 15)}
        </button>
      </div>
    </div>
    ${state.grip}
  </div>`
}
