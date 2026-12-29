import { blinkAt, catPose, cycle, point, scentAt, type Action, type Cat } from '@waterfallsim/studio/scene/felis/pose'
import { drinkPose, lapCount, touchAt, type Drinking } from '@waterfallsim/studio/scene/felis/drink'
import { buildFor, shapeTail, type Profile } from '@waterfallsim/studio/scene/felis/profile'
import type { Build } from '@waterfallsim/studio/scene/felis/conformation'
import { creek } from '@waterfallsim/studio/ui/felis/creek'
import { bankCamera, drawDrink, lap } from '@waterfallsim/studio/ui/felis/drinking'
import { Plate } from '@waterfallsim/studio/ui/felis/plate'
import { Skin, type Study } from '@waterfallsim/studio/ui/felis/skin'
import { drawCat, type Camera } from '@waterfallsim/studio/ui/felis/specimen'

export type Take = Action | 'Drink'
export type Frame = { cat: Cat, drink?: Drinking }
export type Controls = {
  action: Take, profile: Profile, build: Build | undefined, sniff: boolean, look: number, lower: number, nod: number,
}

export function solve({ action, profile, build, sniff, look, lower, nod }: Controls, time: number): Frame {
  if (action === 'Drink') {
    const drink = drinkPose(time, profile)
    return { cat: drink.cat, drink }
  }
  const dip = sniff ? lower + (.92 - lower) * scentAt(time, action === 'Stalk' ? 1.22 : cycle) : lower
  const cat = catPose(time, action, look, dip, build ? profile.carry : 0, nod, build ?? buildFor(profile))
  if (!build) shapeTail(cat, profile)
  return { cat }
}

export const contactsFor = (profile: Profile) => Array.from({ length: lapCount }, (_, i) => {
  const time = touchAt(i), { cat, tip } = drinkPose(time, profile)
  return { time, x: cat.travel + tip.x, z: tip.z }
})

export function riverView(camera: Camera, view: Study['view']) {
  // The creek uses a forward ray/plane intersection. Below the horizon
  // or behind the bank switch to the studio's contact guides.
  return camera.target === 'Body' && !camera.pixel && view === 'Coat' &&
    Math.abs(camera.yaw) <= 50 && camera.pitch >= 3 && camera.pitch <= 40
}

export class Stage {
  private plate?: Plate
  private transparent = false
  private events: ReturnType<typeof contactsFor> = []
  private body = ''
  draw(frame: Frame, settings: Study, profile: Profile, camera: Camera, blink: boolean, near: boolean, width: number) {
    const { cat, drink } = frame
    const river = !!drink && riverView(camera, settings.view)
    const height = width * (drink && camera.target === 'Body' ? 9 / 16 : .625)
    if (!this.plate || this.plate.width !== width || this.plate.height !== height || river !== this.transparent) {
      this.plate = new Plate(width, height, river)
      this.transparent = river
    }
    const plate = this.plate
    const close = blink ? Math.max(settings.close, blinkAt(cat.time), drink?.squint ?? 0) : settings.close
    const study = { ...settings, time: cat.time, close, ...(drink && { jaw: drink.jaw, water: drink.waterLevel }) }
    const shot = drink && camera.target === 'Body' ? bankCamera(drink, near) : undefined
    if (shot) {
      shot.yaw = camera.yaw
      shot.pitch = camera.pitch
      if (!near && profile.tail === 'Full' && (profile.motion === 'Tip flick' ||
        profile.motion === 'Upright' || profile.carry > .3)) {
        shot.center.y = 25
        shot.width = 123
      }
      shot.width /= camera.zoom
    }
    if (river && drink && shot) {
      if (this.body !== profile.body) {
        this.events = contactsFor(profile)
        this.body = profile.body
      }
      creek(plate, drawDrink(plate, cat.time, near, drink, study, shot), this.events)
    } else {
      drawCat(plate, cat, study, drink ? { ...camera, ...(shot && { frame: shot }), pixel: false } : camera)
      if (drink) {
        const s = new Skin(plate, study)
        if (study.view !== 'Rig') lap(s, drink)
        if (shot) {
          for (let z = -10; z <= 10; z += 5) {
            const x = Math.min(drink.edge, 40)
            s.stroke(point(-41, 0, z), point(x, 0, z), 0x9dafa5, 1, .35)
            if (x < 40) s.stroke(point(x, drink.waterLevel, z), point(40, drink.waterLevel, z), 0x6bdce6, 1, .65)
          }
        }
        plate.finish(camera.pixel)
      }
    }
    return plate
  }
}
