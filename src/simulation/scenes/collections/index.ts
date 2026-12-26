import type { Settings } from '../../settings/settings'
import { bank01 } from './bank01'
import { bank02 } from './bank02'
import { bank03 } from './bank03'
import { bank04 } from './bank04'
import { bank05 } from './bank05'
import { bank06 } from './bank06'
import { bank07 } from './bank07'
import { bank08 } from './bank08'
import { bank09 } from './bank09'
import { bank10 } from './bank10'
import { bank11 } from './bank11'
import { bank12 } from './bank12'
import { bank13 } from './bank13'
import { bank14 } from './bank14'

// These are ordinary preset values. Resolve each shot once at catalog creation.
// Scene edits, controls, macros and imports always own the running state.
export const collections = {
  bank01, // Water and weather
  bank02, // Landmarks and expeditions
  bank03, // Material studies
  bank04, // Space and planetary light
  bank05, // Optical and kinetic studies
  bank06, // Games and old machines
  bank07, // Electronic performance
  bank08, // Showpieces and suspension
  bank09, // Nocturnes and story worlds
  bank10, // Ambient and experimental records
  bank11, // Cities and synthetic landscapes
  bank12, // Print, paint and living scores
  bank13, // Water that looks like something else
  bank14, // Things in the wrong place
} as const

export const performances: Readonly<Record<string, Partial<Settings>>> = {
  ...bank01,
  ...bank02,
  ...bank03,
  ...bank04,
  ...bank05,
  ...bank06,
  ...bank07,
  ...bank08,
  ...bank09,
  ...bank10,
  ...bank11,
  ...bank12,
  ...bank13,
  ...bank14,
}
