/**
 * LENS: the lens, its filter, the aperture and what is in focus.
 * Its window is in lens-controls.ts.
 */
import { lensKeys } from '../../../simulation/camera/lens/lens'
import { activeFilter, activeProfile } from '../../../simulation/camera/lens/lens-profiles'
import { textureIds } from '../../../simulation/settings/settings'
import { defineApp } from '../../apps/app-definition'

export const lensApp = defineApp({
  id: 'lens',
  title: 'LENS',
  group: 'Video',
  heading: 'Image',

  element: 'lens-controls',
  keys: lensKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo', 'readTargetDistance'],
  active: (s) => {
    const fitted = activeProfile(s) !== 'Original' || activeFilter(s) !== 'None'
    const blurred = s.aperture && textureIds.indexOf(s.look) >= 2
    return fitted || s.lensMm || s.followFocus || blurred ? 'Lens' : ''
  },

  words:
    'camera lens bokeh iris aperture f stop autofocus auto focus follow waterfall pick macro prime optical blur zoom depth field exposure shutter',
  glyph:
    'M2 6h20v14H2zM7 6l2-3h6l2 3M17 13a5 5 0 1 1-10 0 5 5 0 0 1 10 0M10 13a2 2 0 0 1 2-2M19 9h.5',
  tags: ['camera', 'focus', 'optics'],
  use: 'Choose a lens, set the aperture and bring a plane of the scene into focus.',
  lore: 'The lens case still smells of leather and wet stone.',
})
