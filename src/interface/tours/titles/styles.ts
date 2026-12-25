import { bonusStage } from './bonus-stage'
import { eveningBulletin } from './evening-bulletin'
import { heavyRotation } from './heavy-rotation'
import { holidayTape } from './holiday-tape'
import { lostKingdom } from './lost-kingdom'
import { midnightMotel } from './midnight-motel'
import type { TitleStyle } from './style'
import type { StyleId } from '../../../simulation/tours/tour-intro'
import { trailhead } from './trailhead'
import { wideRelease } from './wide-release'

export const titleStyles: Readonly<Record<StyleId, TitleStyle>> = {
  kingdom: lostKingdom, film: wideRelease, rotation: heavyRotation, bulletin: eveningBulletin,
  motel: midnightMotel, tape: holidayTape, stage: bonusStage, trail: trailhead,
}
