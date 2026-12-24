import type { Settings } from './settings'

/** What a scene was before it was done over, where an old link would no longer
 * make a picture. Links, tours and A/B slots leave a value out when it equals the
 * one here, so those made before the change open as they were sent. The camera
 * in them stands where it stood, and the new focus and plants do not fit it. */
export const earlierScenes: Readonly<Record<string, Partial<Settings>>> = {
  // Until 1.6.1 it was seen from six metres.
  'Hemp Garden': {
    frameRadius: 6.1, frameYaw: 16.8, framePitch: 4, frameX: -4.05, frameY: 2.2,
    focus: 5.6, aperture: 20, ao: true, hempForm: 'Classic fans', hempFlower: 72,
  },
}
