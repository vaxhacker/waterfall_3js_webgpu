/**
 * How every part of a redwood is drawn: its shader and its passes.
 *
 * The first pipelines of the page need only this. What grows the parts brings
 * the scenes along, so nothing here may import it.
 */
import { namedPasses } from '@waterfallsim/studio/graphics/part-passes'
import mossShader from '../moss-skin.wgsl'
import shoreShader from '../shore.wgsl'
import type { RedwoodDrawing } from '@waterfallsim/studio/graphics/redwoods/parts'
import trunkShader from './trunk.wgsl'
import footShader from './foot.wgsl'
import crownShader from './crown.wgsl'
import floorShader from './floor.wgsl'
import hazeShader from './haze.wgsl'
import lightShader from './light.wgsl'
import shapeShader from './shape.wgsl'

export const drawings = {
  trunk: {
    shader: trunkShader,
    passes: {
      bark: { vertex: 'redTrunkVS', fragment: 'redTrunkFS', sun: 'redTrunkSun', rows: 2 },
      // The few patches that a burnt hollow cuts a hole into.
      mouth: {
        vertex: 'redTrunkVS',
        fragment: 'redMouthFS',
        sun: 'redTrunkSun',
        rows: 2,
        cut: true,
      },
      loose: { vertex: 'redLooseVS', fragment: 'redLooseFS', rows: 2, cut: true },
    },
  },
  foot: {
    shader: footShader,
    passes: {
      cave: { vertex: 'redCaveVS', fragment: 'redCaveFS', rows: 2 },
      sill: { vertex: 'redSillVS', fragment: 'redSillFS', rows: 6 },
      root: { vertex: 'redRootVS', fragment: 'redRootFS', sun: 'redRootSun', rows: 10 },
      bed: { vertex: 'redBedVS', fragment: 'redBedFS', rows: 10, cut: true },
      shed: { vertex: 'redShedVS', fragment: 'redShedFS', rows: 3, cut: true },
      shoot: { vertex: 'redShootVS', fragment: 'redShootFS', rows: 2, cut: true },
    },
  },
  crown: {
    shader: crownShader,
    passes: {
      limb: { vertex: 'redLimbVS', fragment: 'redLimbFS', sun: 'redLimbSun', rows: 3 },
      elder: { vertex: 'redElderVS', fragment: 'redLimbFS', sun: 'redElderSun', rows: 3 },
      twig: { vertex: 'redTwigVS', fragment: 'redLimbFS', rows: 3 },
      spray: {
        vertex: 'redSprayVS',
        fragment: 'redSprayFS',
        sun: 'redSpraySun',
        sunCut: 'redSprayCut',
        rows: 3,
        cut: true,
      },
      sprayEdge: {
        vertex: 'redSprayEdgeVS',
        fragment: 'redSprayEdgeFS',
        rows: 3,
        cut: true,
        blend: true,
        only: 'scene',
      },
    },
  },
  floor: {
    shader: floorShader,
    passes: {
      log: { vertex: 'redLogVS', fragment: 'redLogFS', sun: 'redLogSun', rows: 5, only: 'scene' },
      break: {
        vertex: 'redLogVS',
        fragment: 'redBreakFS',
        sun: 'redLogSun',
        rows: 5,
        only: 'scene',
      },
      shard: { vertex: 'redShardVS', fragment: 'redShardFS', rows: 5, only: 'scene' },
      duff: { vertex: 'redDuffVS', fragment: 'redDuffFS', rows: 14, cut: true, only: 'scene' },
      bit: { vertex: 'redBitVS', fragment: 'redBitFS', rows: 14, cut: true },
      sorrel: { vertex: 'redSorrelVS', fragment: 'redSorrelFS', rows: 14, cut: true },
      fern: {
        vertex: 'redFernVS',
        fragment: 'redFernFS',
        sun: 'redFernSun',
        sunCut: 'redFernCut',
        rows: 3,
        cut: true,
      },
      young: {
        vertex: 'redYoungVS',
        fragment: 'redYoungFS',
        sun: 'redYoungSun',
        sunCut: 'redYoungGap',
        rows: 2,
        cut: true,
      },
      cut: { vertex: 'redCutVS', fragment: 'redCutFS', sun: 'redCutSun', rows: 1, only: 'scene' },
      soil: { vertex: 'redSoilVS', fragment: 'redSoilFS', rows: 1, only: 'window' },
    },
  },
} as const satisfies Readonly<Record<string, RedwoodDrawing>>

/** Every file that draws a redwood, for one family of shaders. */
export const redwoodShaders = [
  shoreShader,
  mossShader,
  shapeShader,
  lightShader,
  hazeShader,
  ...Object.values(drawings).map(({ shader }) => shader),
]
export const redwoodPasses = namedPasses<RedwoodDrawing['passes'][string]>(drawings)
