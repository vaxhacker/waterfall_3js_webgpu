import dualsenseedge from './dualsense-edge.json'
import dualsense from './dualsense.json'
import dualshock from './dualshock.json'
import xboxelite from './xbox-elite.json'
import xboxseries from './xbox-series.json'
import xbox from './xbox.json'
import joycon from './joy-con.json'
import switchpro from './switch-pro.json'
import steam from './steam.json'
import eightBitDo from './8bitdo.json'
import sensa from './sensa.json'
import generic from './generic.json'

export interface Model {
  title: string
  family: string
  accent: string
  buttons: readonly string[]
  match: string
  hid?: { vendorId: number; productId: number }
}

// Recognition selects artwork and legends only. A matching name does not
// grant permission or imply the browser exposes any output capabilities.
export const models: readonly Model[] = [
  dualsenseedge, dualsense, dualshock, xboxelite, xboxseries, xbox, joycon, switchpro, steam, eightBitDo, sensa, generic,
]
const matches = models.map(model => ({ model, pattern: new RegExp(model.match, 'i') }))
export const identify = (name: string) => matches.find(m => m.pattern.test(name))?.model ?? generic
export const senseFilters = models.flatMap(model => model.hid ? [model.hid] : []).sort((a,b) => a.productId - b.productId)
export function legends(model: Model, description: string) {
  return description.replace(/\b(LT|RT|LB|RB)\b/g, word => model.buttons[generic.buttons.indexOf(word)] ?? word)
}
