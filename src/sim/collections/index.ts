import type { Settings } from '../settings'
import { bank01 } from './bank01'
import { bank02 } from './bank02'
import { bank03 } from './bank03'
import { bank04 } from './bank04'
import { bank05 } from './bank05'
import { bank06 } from './bank06'

// These are ordinary preset values. Resolve each shot once at catalog creation.
// Scene edits, controls, macros and imports always own the running state.
export const collections = {
  bank01, // Water and weather
  bank02, // Landmarks and expeditions
  bank03, // Material studies
  bank04, // Space and planetary light
  bank05, // Optical and kinetic studies
  bank06, // Games and old machines
} as const

export const performances: Readonly<Record<string, Partial<Settings>>> = {
  ...bank01,
  ...bank02,
  ...bank03,
  ...bank04,
  ...bank05,
  ...bank06,
}
