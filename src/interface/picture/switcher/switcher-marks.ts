/** A small drawing for every switch of the TOASTER. What is filled is the arriving scene. */
import { svg } from 'lit'
import type { Switch } from '../../../simulation/picture/switcher/switcher'

const dots = Array.from({ length: 40 }, (_, i) => `M${3 + (i % 10) * 4.6 + (Math.floor(i / 10) % 2) * 2.3} ${4 + Math.floor(i / 10) * 7}h2.3v3.5h-2.3z`).join('')
const rows = (paths: number[], width: (i: number) => string) => paths.map(width).join('')

const drawings: Record<Switch, string> = {
  Dissolve: dots,
  Across: 'M0 0H24V30H0z',
  Down: 'M0 0H48V15H0z',
  Corner: 'M0 0H34L10 30H0z',
  'Barn doors': 'M14 0H34V30H14z',
  Blinds: rows([0, 1, 2, 3, 4], (i) => `M0 ${i * 6}H48v3H0z`),
  Checkers: rows([...Array(15).keys()], (i) => (i % 2 ? '' : `M${(i % 5) * 9.6} ${Math.floor(i / 5) * 10}h9.6v10h-9.6z`)),
  Zigzag: 'M0 0H20L28 5 20 10 28 15 20 20 28 25 20 30H0z',
  Box: 'M13 7H35V23H13z',
  Circle: 'M24 5a10 10 0 1 0 .01 0z',
  Diamond: 'M24 3 38 15 24 27 10 15z',
  Star: 'M24 3 27 11.5 36 11.7 28.8 17 31.4 25.6 24 20.5 16.6 25.6 19.2 17 12 11.7 21 11.500z',
  Heart: 'M24 26C10 17 12 6 18.5 6 22 6 24 9 24 10.5 24 9 26 6 29.5 6 36 6 38 17 24 26z',
  Clock: 'M24 15V0H48V30H36z',
  Push: 'M27 0H48V30H27zM8 13h8V9l7 6-7 6v-4H8z',
  Slide: 'M0 0H48V13H0zM22 16h4v5h4l-6 7-6-7h4z',
  Squeeze: 'M22 0H48V30H22zM3 0h2v30H3zM8 0h2v30H8zM13 0h2v30h-2z',
  Spin: 'M17 5 36 9 31 25 12 21z',
  'Page peel': 'M48 8V30H22zM22 30 26 12 48 8z',
  Tiles: 'M1 1H15V14H1zM17 1H31V14H17zM1 16H15V29H1zM38 1h4v13h-4zM22 16h4v13h-4z',
  Drips: 'M0 0H48V10q-3 0-3 5t-3 0-3-4-3 9-3 5-3-9-4 2-3 12-4-8-4-7-4 6-4 5-3-7-5 0z',
  Toast: 'M13 27V14Q9 12 10 8 12 3 24 3T38 8Q39 12 35 14V27z',
  'Luma key': 'M8 24 18 8 25 17 30 11 41 24zM34 4a3 3 0 1 0 .01 0z',
  'Chroma key': 'M24 5a4.5 4.5 0 1 0 .01 0zM13 30q0-13 11-13t11 13z',
  Inset: 'M27 15H45V27H27z',
}

export const switchMark = (name: Switch) => svg`<svg viewBox="0 0 48 30" aria-hidden="true">
  <path d=${drawings[name]} fill="currentColor"/></svg>`

export const switchPath = (name: Switch) => drawings[name]
