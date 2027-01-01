import { html } from 'lit'
import { toggleButton } from '@waterfallsim/sdk/controls'
import {
  councilActive,
  councilPowers as powers,
  fullAutonomy,
  previewCouncil,
} from '@4xsimulator/sdk/council'
import { date, type Desk, type Faction, type Galaxy } from '@4xsimulator/sdk/model'

const duties = [
  [powers.diplomacy, 'Diplomacy', 'Initiate trade, peace or war.'],
  [powers.priorities, 'Priorities', 'Choose research and shift colony production.'],
  [powers.settlement, 'Settlement', 'Found colonies at surveyed worlds.'],
  [powers.construction, 'Construction', 'Build fleets and upgrade colonies.'],
  [powers.orders, 'Fleet orders', 'Send idle fleets to scout or attack.'],
  [powers.garrisons, 'Garrisons', 'Deploy troops to friendly worlds.'],
] as const

const mandates = [
  ['All powers', fullAutonomy],
  ['Home guard', powers.priorities | powers.construction | powers.garrisons],
  ['No settling', fullAutonomy & ~powers.settlement],
  ['None', 0],
] as const

function remit(g: Galaxy, id: number, mask: number) {
  if (!g.factions[id]!.ai) return 'These permissions take effect when AI is enabled for this realm.'
  if (!councilActive(g, id))
    return 'Direct command suspends this council. Permissions resume in observer mode.'
  if (!mask) return 'This council will make no new decisions.'
  const scout = !!(mask & powers.orders)
  const settle = !!(mask & powers.settlement)
  if (!scout && !settle) return 'The council will leave existing routes intact and issue no new ones.'
  if (!g.fleets.some(ship => ship.owner === id && !ship.science && !ship.mining))
    return mask & powers.construction
      ? 'Expeditions can begin once the realm builds a fleet.'
      : 'Expeditions need a fleet. The council cannot build one.'
  if (!scout) return 'Fleets can settle where they stop. The council cannot reroute them.'
  return settle
    ? 'Fleets can seek out and settle new worlds.'
    : 'Fleets can scout and fight without founding colonies.'
}

export function panel(d: Desk, realm: () => number) {
  let preview: { faction: Faction; orders: string[] } | undefined
  return () => {
    const g = d.game
    const id = realm()
    const f = g.factions[id]!
    const mask = f.autonomy ?? fullAutonomy
    const count = duties.filter(([bit]) => mask & bit).length
    const active = councilActive(g, id)
    const next = g.turn + 1
    const apply = (value: number, action: string) => {
      if (value === mask) return
      d.edit(
        draft => {
          draft.factions[id]!.autonomy = value
        },
        f.name + ' · ' + action,
      )
    }
    const rehearse = () => {
      preview = { faction: f, orders: previewCouncil(g, id) }
      d.refresh()
    }
    return html`<div class="card" style="border-left:3px solid ${f.color}">
      <strong>${count} of ${duties.length} powers delegated · ${f.policy}</strong>
      <p>${remit(g, id, mask)}</p>
    </div>
    <div class="row" role="group" aria-label="Council mandates">
      ${mandates.map(([text, value]) =>
        toggleButton({ text, pressed: value === mask }, () => apply(value, 'Council · ' + text)),
      )}
    </div>
    <div class="card" role="group" aria-label="Council permissions">
      ${duties.map(([bit, label, hint]) => {
        const pressed = !!(mask & bit)
        return html`<div style="display:grid;grid-template-columns:minmax(0,1fr) 60px;align-items:center;gap:8px">
          <div><b>${label}</b><p>${hint}</p></div>
          ${toggleButton({ text: pressed ? 'On' : 'Off', pressed, label, hint }, () =>
            apply(mask ^ bit, label + (pressed ? ' off' : ' on')),
          )}
        </div>`
      })}
    </div>
    <small>Existing orders continue. Other realms can still act and wars can end through exhaustion.</small>
    ${
      active && mask && next < Number.MAX_SAFE_INTEGER
        ? html`<div class="card">
          <button ?disabled=${d.speed > 0} @click=${rehearse}>
            ${d.speed > 0 ? 'Pause to preview decisions' : 'Preview next council · ' + date(next)}
          </button>
          ${
            preview?.faction === f
              ? html`<small>With current funds and borders, before any other realm acts.</small>
                ${
                  preview.orders.length
                    ? preview.orders.map(line => html`<p>${line}</p>`)
                    : html`<p>No new decisions this month.</p>`
                }`
              : null
          }
        </div>`
        : null
    }`
  }
}
