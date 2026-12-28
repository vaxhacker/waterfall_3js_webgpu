import { html, type TemplateResult } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { triode } from '../audio/triode'
import { valveModels } from '../sim/valve-design'

export { valveModels }

/** Keep the actual dials in the owning strip's shadow tree so they retain
 * the standard pin, sidechain, automation, keyboard and reveal behavior. */
interface Socket {
  label: string
  model: number
  drive: number
}

function socket({ label, model, drive }: Socket, bias: number, sag: number) {
  const kind = Math.round(model)
  return html`<div class="socket" ?data-hot=${!!kind}>
    <i aria-hidden="true" style=${'--filament:' + (kind ? Math.min(1, .53 + drive / 60) : .08)}></i>
    <div><b>${label} · ${valveModels[kind]}</b>
      ${guard([kind, bias, sag], () => {
        if (!kind) return html`<span>Original path</span>`
        // Solve DC locally. These values describe the chosen circuit with
        // no signal, including while playback is stopped.
        const stage = triode(96000)
        stage.set(kind, 0, bias / 100, sag / 100)
        const { plate, current } = stage.meter
        return html`<span>Idle ${plate.toFixed(1)} V<br>${(current * 1000).toFixed(2)} mA</span>`
      })}
    </div>
  </div>`
}

export function valveBank(sockets: readonly Socket[], bias: number, sag: number, ...controls: TemplateResult[]) {
  return html`<section class="valve-bank" aria-label="Valve circuits">
    <div class="sockets" data-tip="Idle plate voltage and current at the selected cathode and supply settings.">
      ${sockets.map(s => socket(s, bias, sag))}
    </div>
    <div class="valve-controls">${controls}</div>
  </section>`
}
