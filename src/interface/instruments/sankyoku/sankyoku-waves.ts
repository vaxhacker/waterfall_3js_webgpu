import { partKey, players, playerName, type Sankyoku } from '../../../simulation/instruments/sankyoku/sankyoku-design'
import { sankyokuPattern, sounds, type Pulse } from '../../../simulation/instruments/sankyoku/sankyoku-rhythm'
import type { SankyokuFrame } from '../../../simulation/instruments/sankyoku/sankyoku'

export const tint = { Koto: '#fdd888', Shamisen: '#ff997b', Flute: '#a5ebe1', Drum: '#d5baff' }
const tau = 2 * Math.PI

function pearl(pen: CanvasRenderingContext2D, x: number, y: number, radius: number, mark: Pulse['mark'], color: string) {
  const open = mark === 'ma' || mark === 'rest'
  pen.fillStyle = open ? '#191114' : color
  pen.strokeStyle = color
  pen.lineWidth = 1.1
  pen.beginPath()
  if (mark === 'accent') {
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * tau - Math.PI / 2
      const length = radius * (i % 2 ? 1.1 : 1.93)
      pen.lineTo(x + Math.cos(a) * length, y + Math.sin(a) * length)
    }
    pen.closePath()
  } else {
    pen.arc(x, y, radius, 0, tau)
  }
  pen.fill()
  pen.stroke()
  if (!open) {
    pen.fillStyle = mark === 'accent' ? '#7d4023' : '#fffce1'
    pen.beginPath()
    pen.arc(x - 0.16 * radius, y - 0.19 * radius, radius * 0.54, 0, tau)
    pen.fill()
  }
}

export const pathStart = (width: number) => width < 291 ? 75 : 91
export const pathWidth = (width: number) => width - pathStart(width) - 10
const laneY = (i: number) => 0.458 + i * 0.148
export const pathAt = (y: number) => players[Math.round((y - laneY(0)) / (laneY(1) - laneY(0)))]

/** A continuous time coordinate along the horizontal axis, with four
 * curved parts. Only the attack lights and cursor come from live audio. */
export function drawWaves(canvas: HTMLCanvasElement, s: Sankyoku, frame?: SankyokuFrame) {
  const pen = canvas.getContext('2d')
  if (!pen) return
  const w = canvas.clientWidth, h = canvas.clientHeight
  const small = w < 291
  const first = pathStart(w)
  const width = pathWidth(w)
  const x = (t: number) => first + width * t
  pen.clearRect(0, 0, w + 1, h + 1)
  if (s.audioSankyokuMa) {
    const from = x(1 - s.audioSankyokuMa / 100)
    pen.fillStyle = '#040204aa'
    pen.fillRect(from, h * 0.37, width * s.audioSankyokuMa / 100, h * 0.63)
  }
  pen.lineWidth = 0.7
  pen.strokeStyle = '#ecd7b252'
  const beats = Math.round(s.audioSankyokuCycle)
  for (let i = 0; i <= beats; i++) {
    const start = x(i / beats)
    pen.beginPath()
    pen.moveTo(start, h * 0.384)
    pen.lineTo(start, h * 0.384 + (i % 4 ? 3 : 6))
    pen.moveTo(start, h * 0.97)
    pen.lineTo(start, h * 0.97 - (i % 4 ? 3 : 6))
    pen.stroke()
  }
  if (frame?.phase !== undefined) {
    const cursor = x(frame.phase)
    pen.strokeStyle = '#fffbe9d9'
    pen.lineWidth = 1
    pen.beginPath()
    pen.moveTo(cursor, h * 0.368)
    pen.lineTo(cursor, h * 0.977)
    pen.stroke()
  }
  for (const [i, id] of players.entries()) {
    const line = sankyokuPattern(s, id, frame?.cycle ?? 0)
    const audible = s[partKey(id, 'Mix')] && line.some(sounds)
    const color = tint[id]
    const start = h * laneY(i)
    const y = (t: number) => start + Math.sin(t * tau * 1.36 - 0.77 * i) * 5.6 - 2.1 * Math.sin(t * tau * 2.4)
    pen.globalAlpha = audible ? 1 : 0.56
    pen.fillStyle = color
    pen.font = `600 ${small ? 10 : 11.5}px Georgia, serif`
    pen.textBaseline = 'middle'
    pen.textAlign = 'left'
    pen.fillText(playerName[id], 8, start, first - 17)
    pen.lineWidth = 1
    pen.strokeStyle = color
    for (let k = 0; k < 3; k++) {
      pen.globalAlpha = (audible ? 1 : 0.32) * (k === 0 ? 0.83 : 0.25)
      pen.beginPath()
      for (let j = 0; j <= 80; j++) {
        const t = j / 80
        pen.lineTo(x(t), y(t) + k * (2.4 + Math.sin(t * tau + i) * 1.32))
      }
      pen.stroke()
    }
    pen.globalAlpha = audible ? 1 : 0.62
    const size = Math.min(3.36, width * 0.228 / Math.max(1, line.length))
    for (const pulse of line) {
      const t = pulse.position
      if (pulse.mark === 'ma') pen.globalAlpha = 0.32
      pearl(pen, x(t), y(t), size, pulse.mark, color)
    }
    for (const light of frame?.lights ?? []) {
      if (light.player !== id || !audible) continue
      pen.globalAlpha = light.intensity
      pen.fillStyle = '#fffadf'
      pen.shadowColor = color
      pen.shadowBlur = 15
      pen.beginPath()
      pen.arc(x(light.position), y(light.position), 6 + 5 * light.intensity, 0, tau)
      pen.fill()
      pen.shadowBlur = 0
    }
    pen.globalAlpha = 1
  }
}
