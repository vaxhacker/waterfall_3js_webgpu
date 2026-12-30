import { html, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import type { Desk } from '@4xsimulator/sdk/model'
import { setSurface, type Environment, type Parameters } from '@4xsimulator/sdk/surface'

export function surfaceControls(d: Desk, env: Environment): TemplateResult {
  const { system: i, planet: j } = d
  const world = d.game.systems[i]!.planets[j]!
  const edit = (patch: Partial<Parameters> | null, title: string) => {
    if (d.system === i && d.planet === j) d.edit(g => setSurface(g, i, j, patch), world.name + ' · ' + title)
  }
  const field = (
    key: keyof Parameters,
    name: string,
    unit: string,
    min: number,
    max: number,
    low: string,
    high: string,
    tip: string,
  ) => {
    const value = env[key]
    const commit = (next: number) => {
      if (next !== value) edit({ [key]: next }, name + ' ' + next + ' ' + unit)
    }
    // Preview in the adjacent number field. Only a completed gesture edits the galaxy.
    const preview = (e: Event) => {
      const slider = e.currentTarget as HTMLInputElement
      const number = slider.closest('.grid')?.querySelector<HTMLInputElement>('input[type=number]')
      if (e.type === 'pointercancel') slider.value = String(value)
      if (number) number.value = slider.value
      slider.setAttribute('aria-valuetext', slider.value + ' ' + unit)
    }
    return html`<div class="grid" style="grid-template-columns:100px minmax(0,1fr);align-items:end">
      ${numberField(name + ' (' + unit + ')', value, min, max, tip, commit, true)}
      <label title=${tip}>
        <span style="display:flex;justify-content:space-between;gap:4px"><span>${low}</span><span>${high}</span></span>
        <input type="range" aria-label=${name} aria-description=${tip} aria-valuetext=${value + ' ' + unit}
          min=${min} max=${max} step="1" .value=${String(value)} style="margin:0"
          @input=${preview} @pointercancel=${preview}
          @change=${(e: Event) => commit((e.currentTarget as HTMLInputElement).valueAsNumber)}>
      </label>
    </div>`
  }
  const giant = env.climate === 'Gas giant'
  return html`<section class="card" aria-label="Climate controls">
    <div class="row">
      <h3>Climate controls</h3>
      <button ?disabled=${!world.surface} title=${world.surface ? 'Restore the original settings and temperature' : 'This world already uses its natural climate'}
        @click=${() => edit(null, 'Restored natural climate')}>Restore natural climate</button>
    </div>
    ${keyed(
      [i, j, env.seed, env.climate].join('/'),
      html`<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr))">
        ${giant ? null : field('water', 'Water', '%', 0, 100, 'Dry', 'Ocean', 'Share of the surface covered by water, including ice.')}
        ${field('tilt', 'Axial tilt', '°', 0, 90, 'Upright', 'Sideways', 'Tilt the axis to change the strength of the seasons.')}
        ${field('pressure', 'Pressure', 'kPa', 0, 500, 'Vacuum', 'Dense air', 'Atmospheric pressure in kilopascals.')}
        ${field('forcing', 'Heat offset', '°C', -80, 80, 'Cooler', 'Warmer', 'Add or subtract heat from the equilibrium temperature.')}
      </div>`,
    )}
    <small>${giant ? 'Gas giants have no solid surface for oceans.' : 'Water includes ice. More water slows warming and cooling.'}
      Higher pressure traps heat. Mean temperature adjusts each month.</small>
  </section>`
}
