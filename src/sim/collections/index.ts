import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bank01 } from '@waterfallsim/studio/scene/collections/bank01'
import { bank02 } from '@waterfallsim/studio/scene/collections/bank02'
import { bank03 } from '@waterfallsim/studio/scene/collections/bank03'
import { bank04 } from '@waterfallsim/studio/scene/collections/bank04'
import { bank05 } from '@waterfallsim/studio/scene/collections/bank05'
import { bank06 } from '@waterfallsim/studio/scene/collections/bank06'
import { bank07 } from '@waterfallsim/studio/scene/collections/bank07'
import { bank08 } from '@waterfallsim/studio/scene/collections/bank08'
import { bank09 } from '@waterfallsim/studio/scene/collections/bank09'
import { bank10 } from '@waterfallsim/studio/scene/collections/bank10'
import { bank11 } from '@waterfallsim/studio/scene/collections/bank11'
import { bank12 } from '@waterfallsim/studio/scene/collections/bank12'
import { bank13 } from '@waterfallsim/studio/scene/collections/bank13'
import { bank14 } from '@waterfallsim/studio/scene/collections/bank14'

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
