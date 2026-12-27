import { darkroomKeys } from '../sim/darkroom-programs'
import { lensKeys } from '../sim/lens'
import { activeProfile, activeFilter } from '../sim/lens-profiles'
import { philterKeys, displayActive } from '../sim/philter'
import { textureIds } from '../sim/settings'
import { textureKeys } from '../sim/texture-programs'
import { sendKey } from '../sim/zone-effects'
import { zones } from '../sim/zones'
import { gripKeys } from './motion-layout'
import { defineApp } from './app-definition'

export const imageApps = [
  defineApp({
    id: 'lens',
    title: 'LENS',
    group: 'Video',
    heading: 'Image',
    element: 'lens-controls',
    keys: lensKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'readTargetDistance', 'watchVideo'],
    active: (s) =>
      activeProfile(s) !== 'Original' ||
      activeFilter(s) !== 'None' ||
      s.lensMm ||
      s.followFocus ||
      (s.aperture && textureIds.indexOf(s.look) >= 2)
        ? 'Lens'
        : '',
    words:
      'camera lens multnomah benson bridge bokeh iris aperture f stop autofocus auto focus follow waterfall pick macro prime optical blur zoom depth field exposure shutter',
    glyph: 'M2 6h20v14H2zM7 6l2-3h6l2 3M17 13a5 5 0 1 1-10 0 5 5 0 0 1 10 0M10 13a2 2 0 0 1 2-2M19 9h.5',
    tags: ['camera', 'focus', 'optics'],
    use: 'Choose a lens, set the aperture and bring a plane of the scene into focus.',
    lore: 'The lens case still smells of leather and wet stone.',
  }),
  defineApp({
    id: 'grip',
    title: 'GR1PH4ND',
    group: 'Video',
    heading: 'Image',
    element: 'grip-hand',
    keys: gripKeys,
    needs: ['windowLive', 'windowRig'],
    active: (s) => (s.diveEnabled ? 'Waterline' : s.path !== 'Manual' ? s.path : s.breath ? 'Sway' : ''),
    words:
      'grip hand griphand camera motion path travel framing entrance drift orbit crane dolly roll starting view waterline underwater dive bubbles wet lens drip muffle pan fly flyover animation',
    glyph: 'M2 6h13v9H2zM15 9l6-3v9l-6-3M8 15v3l-4 4m4-4 4 4M4 3h8M1 10h4',
    tags: ['camera', 'motion', 'orbit'],
    use: 'Set a camera move, from a slow drift to a sweeping pass over the lip.',
    lore: 'Cable car No. 2 came back with a camera in place of its seats.',
  }),
  defineApp({
    id: 'textures',
    title: 'Textures',
    group: 'Video',
    heading: 'Image',
    element: 'texture-studio',
    keys: textureKeys,
    needs: ['scene', 'live', 'running', 'readTime', 'watchVideo'],
    active: (s) => s.look,
    words:
      'texture mode materials finish roughness relief comic ink anime cartoon oils sgi vrml cgi ega dos playstation ps1 n64 voxel medieval guild pulse elden ring retro film photorealistic art style painting drawing pixels',
    glyph: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5M7 5l10 5M7 10l10-5',
    tags: ['image', 'material', 'retro'],
    use: 'Switch the rendering style and tune its surfaces, edges and detail.',
    lore: 'A tray of rock samples, each cut from a different decade.',
  }),
  defineApp({
    id: 'darkroom',
    title: 'Darkroom',
    group: 'Video',
    heading: 'Image',
    element: 'darkroom-studio',
    keys: darkroomKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => {
      if (s.filmBypass || !s.filmWet) return ''
      if (s.grain || s.contrast !== 1 || s.localContrast || (s.stock !== 'Neutral' && s.filmMix)) return 'Film'
      return s.halation && zones.some((z) => s[sendKey('halation', z)]) ? 'Halation' : ''
    },
    words: 'camera film grain print photo vintage analog filters black white monochrome exposure contrast',
    glyph: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 4l5 8m6-6-6 10m7-1H9m6 5L9 10M4 17l6-10M4 9h10',
    tags: ['image', 'film', 'grain'],
    use: 'Pick a film stock and blend its color response and grain into the image.',
    lore: 'Leave the negatives to dry above the red lamp.',
  }),
  defineApp({
    id: 'philter',
    title: 'PHiLTER',
    group: 'Video',
    heading: 'Image',
    element: 'philter-studio',
    keys: philterKeys,
    needs: ['live', 'running', 'readTime', 'watchVideo'],
    active: (s) => (displayActive(s) ? s.filter : ''),
    words:
      'filter filters video display format jpeg gif interlaced bbs ansi crt game boy vhs halftone dos vga pixels vintage old tv ascii 8 bit',
    glyph: 'M3 4h18v16H3zM6 7v5m4-5v5m4-5v5m4-5v5M6 16h4m4 0h4',
    tags: ['image', 'filter', 'retro'],
    use: 'Process the picture with old displays, interlacing and digital compression.',
    lore: 'A stack of mislabeled signal adapters from the video cupboard.',
  }),
] as const
