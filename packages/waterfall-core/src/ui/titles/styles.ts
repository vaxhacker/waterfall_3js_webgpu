import { bonusStage } from '@waterfallsim/studio/ui/titles/bonus-stage'
import { eveningBulletin } from '@waterfallsim/studio/ui/titles/evening-bulletin'
import { heavyRotation } from '@waterfallsim/studio/ui/titles/heavy-rotation'
import { holidayTape } from '@waterfallsim/studio/ui/titles/holiday-tape'
import { lostKingdom } from '@waterfallsim/studio/ui/titles/lost-kingdom'
import { midnightMotel } from '@waterfallsim/studio/ui/titles/midnight-motel'
import type { TitleStyle } from '@waterfallsim/studio/ui/titles/style'
import type { StyleId } from '@waterfallsim/studio/scene/tour-intro'
import { trailhead } from '@waterfallsim/studio/ui/titles/trailhead'
import { wideRelease } from '@waterfallsim/studio/ui/titles/wide-release'

export const titleStyles: Readonly<Record<StyleId, TitleStyle>> = {
  kingdom: lostKingdom, film: wideRelease, rotation: heavyRotation, bulletin: eveningBulletin,
  motel: midnightMotel, tape: holidayTape, stage: bonusStage, trail: trailhead,
}
