import { numberField } from '@waterfallsim/studio/ui/number-field'
import { html, css } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { almanac } from '@4xsimulator/sdk/almanac'
import { advance } from '@4xsimulator/sdk/campaign'
import { planetAccount } from '@4xsimulator/sdk/economy'
import { date, starTypes, type Desk } from '@4xsimulator/sdk/model'
import {
  environment,
  setTerrainSeed,
  surfaceGrowth,
  terrainSeed,
  visibleSurface,
  type SurfaceMap,
} from '@4xsimulator/sdk/surface'
import { surfaceControls } from '@4xsimulator/sdk/surface-controls'
import { surfaceView } from '@4xsimulator/sdk/surface-view'

export const planetStyles = css`
  #desktop-planet:not([floating]){left:max(8px,calc((100vw - var(--window-width))/2))}
  .planet-lab{--mark:#93f0d9;--plate:#133445;font-variant-numeric:tabular-nums}
  .planet-lab .head,.planet-lab .columns{display:grid;align-items:start;gap:14px;grid-template-columns:minmax(0,1.65fr) minmax(305px,1fr)}
  .planet-lab .head{align-items:end}
  .planet-lab .clock-row{display:flex;align-items:center;gap:5px}
  .planet-lab .clock-row span{margin-right:auto;font-size:13px;font-weight:650}
  .planet-lab .clock-row button{padding-inline:9px}
  .planet-lab .stack{align-content:start;gap:10px;min-width:0}
  .planet-lab .stats{display:grid;gap:8px;grid-template-columns:repeat(4,minmax(0,1fr))}
  .planet-lab .stats div{display:grid;align-content:start;border-left:2px solid #799fb060;padding-left:9px}
  .planet-lab .stats b{font-size:18px;line-height:1.35}
  .planet-lab .stats small{font-size:11px}
  .planet-lab .colony{display:flex;justify-content:space-between;flex-wrap:wrap;gap:7px}
  .planet-lab .colony b{color:#ffda9e}
  .planet-lab summary{color:var(--mark);font-size:13px;cursor:pointer;padding:5px 0}
  .planet-lab details p+p{margin-top:5px}
  @container(max-width:750px){
    .planet-lab .head,.planet-lab .columns{grid-template-columns:minmax(0,1fr);gap:10px}
    .planet-lab .clock-row span{font-size:14px}
  }
  @container(max-width:425px){
    .planet-lab .stats{grid-template-columns:repeat(2,minmax(0,1fr))}
    .planet-lab .stats b{font-size:16px}
    .planet-lab .clock-row button{padding-inline:7px}
  }
`

const signed = (n: number) => (n > 0 ? '+' : '') + n
const metric = (name: string, value: string) => html`<div><small>${name}</small><b>${value}</b></div>`

// Give a polar grid cell less weight than an equatorial one.
const measures = new WeakMap<SurfaceMap, { ice: string; fertile: string }>()
function coverage(map: SurfaceMap) {
  let result = measures.get(map)
  if (result) return result
  let total = 0,
    ice = 0,
    fertile = 0
  for (let y = 0; y < map.height; y++) {
    const weight = Math.sin((Math.PI * (y + 0.5)) / map.height)
    total += weight * map.width
    for (let x = 0; x < map.width; x++) {
      const cell = map.cells[y * map.width + x]!
      if (cell.ice) ice += weight
      if (cell.fertility >= 50) fertile += weight
    }
  }
  result = {
    ice: ((ice * 100) / total).toFixed(1) + '%',
    fertile: ((fertile * 100) / total).toFixed(1) + '%',
  }
  measures.set(map, result)
  return result
}

export function planetApp(d: Desk): DesktopApp {
  return {
    id: 'planet',
    title: 'Planet Simulator',
    icon: 'layers',
    description: 'Explore the globe and surface atlas. Simulate oceans, climate, seasons and colony growth.',
    width: 984,
    view() {
      const { game: g, system: i, planet: j } = d
      const system = g.systems[i]!,
        p = system.planets[j]!
      const env = environment(g, i, j)
      const map = visibleSurface(env)
      const gas = env.climate === 'Gas giant'
      const account = planetAccount(g, i, j)
      const step = (n: number) => {
        d.speed = 0
        d.edit(
          game => advance(game, n),
          n === 1 ? 'Advanced the galaxy one month' : 'Advanced the galaxy one year',
        )
      }
      const seed = terrainSeed(g, i, j)
      const reshape = (next: number) =>
        d.edit(draft => setTerrainSeed(draft, i, j, next), p.name + ' · New terrain seed')
      const period = Number(env.period.toPrecision(3))
      const flux = Number(env.flux.toPrecision(3))
      return html`<section class="instrument planet-lab" data-panel="planet">
        <div class="head">
          <div class="grid">
            <label>Star system${indexedSelect(
              { label: 'Star system' },
              g.systems.map(s => s.name),
              i,
              k => d.select(k),
            )}</label>
            <label>Planet · ${p.climate}${indexedSelect(
              { label: 'Planet' },
              system.planets.map(q => q.name),
              j,
              k => d.select(i, k),
            )}</label>
          </div>
          <div class="clock-row" role="group" aria-label="Galaxy clock">
            <span><small style="display:block">Galaxy clock</small>${date(g.turn)}</span>
            <button class="primary" aria-label=${d.speed ? 'Pause galaxy' : 'Run galaxy'} title="Run the galaxy at one month per second or pause" @click=${() => {
              d.speed = d.speed ? 0 : 1
            }}>${d.speed ? 'Pause' : 'Run'}</button>
            <button title="Advance the whole galaxy one month" @click=${() => step(1)}>+1 mo</button>
            <button title="Advance the whole galaxy twelve months" @click=${() => step(12)}>+1 yr</button>
          </div>
        </div>
        <div class="columns">
          <div class="stack">
            ${surfaceView(map)}
            <div class="stats">
              ${metric(gas ? 'Cloud deck' : 'Global mean', env.temperature.toFixed(1) + ' °C')}
              ${metric('Equilibrium', env.target.toFixed(1) + ' °C')}
              ${gas ? metric('Pressure', env.pressure + ' kPa') : metric('Ice cover', coverage(map).ice)}
              ${gas ? metric('Axial tilt', env.tilt + '°') : metric('Fertile land', coverage(map).fertile)}
            </div>
            <div class="card">
              <div class="colony">
                <strong>${g.factions[p.owner]?.name ?? 'Unclaimed'}</strong>
                <b>${account ? p.population.toLocaleString() + ' residents · ' + signed(account.growth) + ' next month' : 'No settlement'}</b>
              </div>
              <small>${
                gas
                  ? 'Cloud conditions have no effect on colony growth.'
                  : p.surface
                    ? 'Climate effect on monthly growth before colony limits · ' +
                      signed(surfaceGrowth(p)) +
                      '.'
                    : 'Natural climate · Edit a setting to include climate in colony growth.'
              }</small>
              <small>${starTypes[system.star]} · ${p.orbit} AU · ${flux}× Earth sunlight · ${period} mo per orbit</small>
            </div>
            <details>
              <summary>${gas ? 'Cloud' : 'Terrain'} seed · ${seed}</summary>
              <div class="grid" style="align-items:end">
                ${numberField(gas ? 'Cloud seed' : 'Terrain seed', seed, 0, 4294967295, 'Enter an integer between 0 and 4294967295.', reshape, true)}
                <button @click=${() => reshape((Math.imul(1664525, seed) + 1013904223) >>> 0)}>${gas ? 'New storms' : 'New terrain'}</button>
              </div>
              <p>${gas ? 'Move storms and change the bands.' : 'Generate new continents and rivers.'} Climate settings, population and resources stay in place. Undo restores the old seed.</p>
            </details>
            <details>
              <summary>How the planet affects your galaxy</summary>
              <p>Run, +1 mo and +1 yr advance every empire. Use Undo to return to the previous state. Browsing maps and sampling sites leave the clock and the colony alone.</p>
              <p>Oceans respond immediately. Temperature approaches equilibrium each month, more slowly in dense air and on wet worlds. Orbit, starlight and pressure set the baseline. Axial tilt shifts the sun between hemispheres.</p>
              ${
                gas
                  ? null
                  : html`<p>Fertile land counts areas with fertility of at least 50% as a share of the planet. Ice cover includes both land and ocean. These maps show modeled conditions. Growth uses global settings and temperature.</p>
              <p>Edited climates can add two residents per month. Temperatures outside 8–28 °C, water outside 20–85%, pressure outside 60–160 kPa and tilt over 60° reduce the bonus, down to a penalty of three. Housing, supplies and migration still affect the final count.</p>`
              }
              <p>Restore natural climate removes the adjustment and returns this planet to equilibrium. Changing the world’s climate class also clears the adjustment.</p>
            </details>
          </div>
          <div class="stack">
            ${surfaceControls(d, env)}
            ${almanac(d, env)}
          </div>
        </div>
      </section>`
    },
  }
}
