import { html, svg, nothing, type TemplateResult } from 'lit'
import { atmosphere, nextTemperature } from '@4xsimulator/sdk/atmosphere'
import { date, type Desk } from '@4xsimulator/sdk/model'
import type { Environment } from '@4xsimulator/sdk/surface'

function latitude(degrees: number) {
  const angle = +Math.abs(degrees).toFixed(1)
  return angle ? angle + '° ' + (degrees > 0 ? 'N' : 'S') : 'Equator'
}

function outlook(d: Desk, env: Environment, months: number) {
  const system = d.game.systems[d.system]!
  const planet = system.planets[d.planet]!
  const samples = [env]
  // Step only the thermal state. All other planet settings remain fixed.
  for (let i = 1; i <= months; i++) {
    const sample = atmosphere(planet, system.star, env.turn + i, env.seed)
    if (planet.surface)
      sample.temperature = nextTemperature({ ...sample, temperature: samples[i - 1]!.temperature })
    samples.push(sample)
  }
  return samples
}

export function almanac(d: Desk, env: Environment): TemplateResult {
  const months = Math.min(12, Number.MAX_SAFE_INTEGER - 1 - env.turn)
  if (!months) return html`<small>End of calendar</small>`
  const samples = outlook(d, env, months)
  const last = samples[months]!
  const shifting = Math.abs(env.target - env.temperature) >= 0.1
  const stable = env.target === env.temperature ? 'Steady' : 'Change under 0.1 °C'
  const low = Math.min(env.temperature, env.target)
  const high = Math.max(env.temperature, env.target)
  const x = (i: number) => 55 + (246 * i) / months
  const y = (c: number) => 11 + (43 * (high - c)) / (high - low)
  const equator = shifting ? 99 : 34
  const baseline = env.tilt ? equator + 44 : 80
  const readout = samples.map(
    s => date(s.turn) + ' · ' + s.temperature.toFixed(1) + ' °C · Sun overhead at ' + latitude(s.season),
  )
  return html`<div class="card">
    <div class="row"><h3>${months}-month forecast</h3><small style="text-align:right">Through ${date(last.turn)}</small></div>
    <p>Global mean <strong>${env.temperature.toFixed(1)}${shifting ? ' → ' + last.temperature.toFixed(1) : ''} °C</strong>
      ${shifting ? html` · <span style="color:#ffd494">Equilibrium ${env.target.toFixed(1)} °C</span>` : ' · ' + stable}</p>
    ${
      shifting || env.tilt
        ? html`
      <svg role="img" aria-label=${readout.join('. ')} viewBox="0 0 320 ${baseline + 6}"
        style="display:block;width:100%;max-width:436px;margin:auto;font:13px ui-monospace,monospace;fill:#c3ddec">
        ${
          shifting
            ? svg`
          <text x="47" y="15" text-anchor="end">${high.toFixed(1)}</text>
          <text x="47" y="58" text-anchor="end">${low.toFixed(1)}</text>
          <path d="M55 ${y(env.target)}H301" stroke="#ffd494" stroke-width="1.5" stroke-dasharray="4 4"/>
          <polyline points=${samples.map((s, i) => x(i) + ',' + y(s.temperature)).join(' ')}
            stroke="var(--mark)" stroke-width="2" fill="none"/>
          ${samples.map((s, i) => svg`<circle cx=${x(i)} cy=${y(s.temperature)} r=${i === months ? 3.5 : 2.3} fill="var(--mark)"/>`)}
        `
            : nothing
        }
        ${
          env.tilt
            ? svg`
          <text x="47" y=${equator - 20} text-anchor="end">${env.tilt}°N</text>
          <text x="47" y=${equator + 28} text-anchor="end">${env.tilt}°S</text>
          <path d="M48 ${equator}H309" stroke="#b4d8ec88"/>
          ${samples.map(({ season }, i) => {
            const rise = (24 * season) / env.tilt
            return svg`<rect x=${x(i) - 6} y=${equator - Math.max(0, rise)} width="12" height=${Math.abs(rise)}
              rx="2" fill=${rise > 0 ? '#81dce9' : '#b7a3ff'}/>`
          })}
        `
            : nothing
        }
        ${samples.map(
          (_, i) => svg`
          ${
            i % 3 === 0 || i === months
              ? svg`<text x=${x(i)} y=${baseline} text-anchor="middle">${i ? '+' + i : 'Now'}</text>`
              : nothing
          }
          <rect x=${x(i) - 10} width="20" height=${baseline} fill="transparent"><title>${readout[i]}</title></rect>
        `,
        )}
      </svg>`
        : nothing
    }
    <small>${
      env.tilt
        ? html`Overhead sun · ${latitude(env.season)} → ${latitude(last.season)}`
        : 'With no axial tilt, the sun stays over the equator.'
    }
      ${env.tilt && env.period < 2 ? ' An orbit takes less than two months, so monthly samples can miss seasons.' : ''}</small>
  </div>`
}
