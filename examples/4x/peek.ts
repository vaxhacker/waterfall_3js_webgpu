import { contact } from '@4xsimulator/sdk/perspective'
import { captionColor, light, type Context, type Point } from '@4xsimulator/sdk/chart-ink'
import { territorialTitle } from '@4xsimulator/sdk/domains'
import { commander, speedLabel, travelMonths, shipCount, siteOf, strength } from '@4xsimulator/sdk/fleet'
import {
  specialColors,
  neighbours,
  owner,
  starTypes,
  type Fleet,
  type Galaxy,
  type System,
} from '@4xsimulator/sdk/model'
import { deposit, scanned } from '@4xsimulator/sdk/voyages'
import { landmarks, liveable } from '@4xsimulator/sdk/works'

const tau = Math.PI * 2
const palette = {
  ...specialColors,
  Forest: '#6bca6a',
  Tundra: '#a1c6d0',
  Crystal: '#c086fe',
  Toxic: '#c5dc67',
  Garden: '#64c09c',
  Ocean: '#519de8',
  Desert: '#f1ae6a',
  Ice: '#bbe9fd',
  Barren: '#a6a1af',
  Volcanic: '#df6244',
  'Gas giant': '#d59f86',
}

function worlds(c: Context, g: Galaxy, s: System, width: number) {
  const step = Math.min(37, (width - 52) / s.planets.length)
  const start = (width - step * s.planets.length) / 2
  c.save()
  c.translate(start, 89)
  c.fillStyle = '#7dbde843'
  c.fillRect(0, -0.5, s.planets.length * step, 1)
  const sun = c.createRadialGradient(0, 0, 0, 0, 0, 17)
  sun.addColorStop(0, '#fff')
  sun.addColorStop(0.25, light[s.star])
  sun.addColorStop(0.33, light[s.star] + '74')
  sun.addColorStop(1, light[s.star] + '00')
  c.fillStyle = sun
  c.fillRect(-17, -17, 34, 34)
  for (const p of s.planets) {
    c.translate(step, 0)
    const r = Math.min(5 + p.size * 0.45, step * 0.33)
    const surface = c.createRadialGradient(-r * 0.51, -r * 0.4, 0, -r * 0.45, -r * 0.36, r * 1.54)
    surface.addColorStop(0, '#edf9ff')
    surface.addColorStop(0.3, palette[p.climate])
    surface.addColorStop(0.53, palette[p.climate])
    surface.addColorStop(0.87, '#0a1229')
    surface.addColorStop(1, '#344867')
    c.fillStyle = surface
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.fill()
    c.lineWidth = 1.1
    if (p.climate === 'Gas giant') {
      c.beginPath()
      c.ellipse(0, 0, 1.43 * r, 0.32 * r, -0.33, -0.37, 3.51)
      c.strokeStyle = '#ffdeb6'
      c.stroke()
    } else {
      c.beginPath()
      c.arc(0, 0, r - 0.5, 2.77, 4.97)
      c.strokeStyle = '#e0f7ffa8'
      c.stroke()
    }
    if (p.owner >= 0) {
      c.beginPath()
      c.arc(0, 0, r + 2.5, 0, tau)
      c.strokeStyle = captionColor(g.factions[p.owner]!.color)
      c.lineWidth = 1.5
      c.stroke()
    }
  }
  c.restore()
}

function count(n: number, noun: string) {
  return n + ' ' + noun + (n === 1 ? '' : 's')
}

function hidden(g: Galaxy, s: System) {
  return !contact(g, g.systems.indexOf(s))
}

type Row = (text: string, y: number, ink?: string, font?: string, room?: number) => void

function fleetDetails(row: Row, g: Galaxy, f: Fleet, s: System, full: boolean) {
  const to = g.systems[f.path.at(-1) ?? -1]
  const site = siteOf(g, f)
  const local = s.planets[site]?.name ?? landmarks[-site - 1]?.name
  const name = (v: System) => (hidden(g, v) ? 'Uncharted star' : v.name)
  const route = to ? ' → ' + name(to) : local && !hidden(g, s) ? ' · ' + local : ''
  row(name(s) + route, 69, '#effaff', '600 12px')
  if (!full) return

  const officer = commander(g, f)
  const realm = g.factions[f.owner]!
  let status = f.explore ? 'Auto survey' : 'Holding'
  if (f.science && !officer) status = 'Assign a scientist to depart'
  else if (to)
    status =
      count(f.path.length, 'jump') + ' · ' + travelMonths(realm, f.path.length, f.passage) + ' mo at cruise'
  else if (f.mining) {
    status = 'Prospecting'
    if (g.observer || f.owner === g.player) {
      if (!scanned(s, f.owner)) status = 'Survey needed'
      else status = deposit(s, site) ? 'Extracting resources' : 'Choose a mining site'
    }
  }
  row(status, 89, '#a6e9e4')
  if (f.mining) row(speedLabel(realm), 108)
  else if (f.science) row(officer ? 'Scientist · ' + officer.name : 'No scientist', 108)
  else row(strength(g, f) + ' strength · ' + (officer?.name ?? 'No general'), 108)
}

function systemDetails(c: Context, row: Row, g: Galaxy, i: number, width: number, full: boolean) {
  const s = g.systems[i]!
  const info = count(neighbours(g, i).length, 'lane') + ' · Height ' + Math.round(100 * s.z)
  if (hidden(g, s)) {
    row(info, 69)
    if (full) {
      row('Send a science ship with a scientist', 89)
      row('to chart planets and deposits.', 107)
    }
    return
  }
  const pop = s.planets.reduce((sum, p) => sum + p.population, 0)
  const suitable = s.planets.filter(p => liveable(p, g.factions[g.player])).length
  const summary = count(s.planets.length, 'world') + ' · ' + suitable + ' habitable · ' + pop + ' pop.'
  if (!full) return row(summary, 69)
  row(starTypes[s.star] + ' · ' + info, 69)
  worlds(c, g, s, width)
  row(summary, 115, '#effaff', '600 12px')
  const n = s.works?.length ?? 0
  const formations = count(g.fleets.filter(v => v.at === i).length, 'formation')
  row(formations + ' · ' + n + (n === 1 ? ' system facility' : ' system facilities'), 134, '#aec5db')
}

/** Preserve the hit target on touch screens, even in a short landscape viewport. */
export function quickView(
  c: Context,
  g: Galaxy,
  point: Point,
  w: number,
  h: number,
  deck: number,
  i: number,
  id: number,
) {
  const f = id < 0 ? undefined : g.fleets.find(v => v.id === id)
  const at = f?.at ?? i
  const s = g.systems[at]
  if (!s || w < 220 || h < 240) return
  const uncharted = hidden(g, s)
  const top = h <= 510 ? 58 : 74
  const bottom = h - deck - 6
  const gap = h <= 510 ? 28 : 34
  const side = Math.max(point.x, w - point.x) - gap - 10
  const width = Math.min(282, side >= 240 && h < 510 ? side : w - 20)
  const right = point.x + gap + width <= w - 10
  const beside = right || point.x - gap - width >= 10
  const above = point.y - top > bottom - point.y
  const space = beside ? bottom - top : Math.max(point.y - top, bottom - point.y) - gap
  const full = f || uncharted ? 122 : 151
  const height = space >= full ? full : space >= 82 ? 82 : space >= 56 ? 56 : 28
  if (space < height) return
  const x = beside ? point.x + (right ? gap : -gap - width) : point.x - width / 2
  const y = beside ? point.y - height / 2 : point.y + (above ? -gap - height : gap)
  const nation = g.factions[f?.owner ?? owner(s)]
  const accent = nation ? captionColor(nation.color) : '#ffd995'
  c.save()
  c.translate(
    Math.round(Math.max(10, Math.min(w - width - 10, x))),
    Math.round(Math.max(top, Math.min(bottom - height, y))),
  )
  c.beginPath()
  c.roundRect(0.5, 0.5, width - 1, height - 1, 10)
  const glass = c.createLinearGradient(0, 0, width * 0.5, height)
  glass.addColorStop(0, '#142a43fc')
  glass.addColorStop(1, '#060e20fc')
  c.fillStyle = glass
  c.fill()
  c.strokeStyle = '#7db0d99e'
  c.lineWidth = 1
  c.stroke()
  c.clip()
  c.fillStyle = accent
  c.fillRect(0, 9, 3, Math.min(34, height - 18))
  c.textBaseline = 'middle'
  c.textAlign = 'left'
  const row = (text: string, y: number, ink = '#d7e7f6', font = '12px', room = width - 28) => {
    c.font = font + ' system-ui'
    c.fillStyle = ink
    if (c.measureText(text).width > room) {
      const chars = Array.from(text)
      let lo = 0,
        hi = chars.length
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (c.measureText(chars.slice(0, mid).join('') + '…').width <= room) lo = mid
        else hi = mid
      }
      text = chars.slice(0, lo).join('') + '…'
    }
    c.fillText(text, 14, y)
  }
  const title = f?.name ?? (uncharted ? 'Uncharted star' : s.name)
  const type = f
    ? f.mining
      ? 'Mining'
      : f.science
        ? 'Science'
        : count(shipCount(f), 'ship')
    : scanned(s, g.player)
      ? 'Mapped'
      : s.surveyed.includes(g.player)
        ? 'Charted'
        : 'Unsurveyed'
  c.font = 'bold 11px system-ui'
  const badge = width - 14 - c.measureText(type.toUpperCase()).width
  c.fillStyle = '#a6e9e4'
  const baseline = height === 28 ? 14 : 20
  c.fillText(type.toUpperCase(), badge, baseline)
  row(title, baseline, '#f5fbff', 'bold 16px', badge - 24)
  if (height >= 56) {
    const affiliation = nation
      ? nation.name + (f ? '' : ' · ' + territorialTitle(g, at, owner(s)))
      : 'Unclaimed'
    row(affiliation, 41, accent, '600 12px')
  }
  if (height > 56) {
    c.fillStyle = '#acd3ff2e'
    c.fillRect(14, 54, width - 28, 1)
    if (f) fleetDetails(row, g, f, s, height === full)
    else systemDetails(c, row, g, i, width, height === full)
  }
  c.restore()
}
