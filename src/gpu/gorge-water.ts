/**
 * The shaders of the two falls in the Basalt gorge. They are those of every
 * other falls, with their path, their foot and their clock replaced by
 * gorge-water.wgsl. No other scene compiles any of this.
 */
import { landingZ, LEAN, lowerDrop, lowerLipZ, upperLevel } from '@waterfallsim/studio/scene/basalt-gorge'
import {
  lowerSteps,
  lowerTable,
  plannedFeed,
  plannedLip,
  poolFlights,
  softEdge,
  upperFoot,
  upperSteps,
  upperTable,
} from '@waterfallsim/studio/scene/gorge-flow'
import courses from './gorge-water.wgsl'

const list = (rows: readonly (readonly number[])[], type: string) =>
  `array<${type},${rows.length}>(${rows.map(row => `${type}(${row.map(v => v.toFixed(4)).join()})`).join()})`
const tables = `
const LEAN=${LEAN.toFixed(6)};
const LOWER_DROP=${lowerDrop};
const UPPER_LEVEL=${upperLevel};
const LOWER_LIP=${lowerLipZ};
const THROW=${(landingZ - lowerLipZ).toFixed(3)};
const POOL_FLIGHTS=${poolFlights};
const UPPER_STEPS=${upperSteps};
const LOWER_STEPS=${lowerSteps};
const UPPER_FOOT=${upperFoot.toFixed(3)};
const PLANNED_LIP=${plannedLip};
const PLANNED_FEED=${plannedFeed};
const SOFT_EDGE=${softEdge};
const UPPER_FALL=${list(upperTable, 'vec3f')};
const LOWER_FALL=${list(lowerTable, 'vec2f')};
`

export function courseFiles(files: readonly string[]) {
  return [...files, tables, courses]
}

/** Triangles of the pool between the falls, as upperPoolVS counts them. */
export const upperPoolVertices = 20 * 44 * 6
