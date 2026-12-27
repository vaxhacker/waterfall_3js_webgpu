/**
 * The shaders of the two falls in the Basalt gorge. They are those of every
 * other falls, with their path, their foot and their clock replaced by
 * gorge-water.wgsl. No other scene compiles any of this.
 */
import { landingZ, LEAN, lowerDrop, lowerLipZ, upperLevel } from '../sim/basalt-gorge'
import { lowerSteps, lowerTable, plannedFeed, plannedLip, poolFlights, softEdge, upperFoot, upperSteps, upperTable } from '../sim/gorge-flow'
import courses from './gorge-water.wgsl'

const list = (rows: readonly (readonly number[])[], type: string) =>
  `array<${type},${rows.length}>(${rows.map((row) => `${type}(${row.map((v) => v.toFixed(4)).join()})`).join()})`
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

/** What changes in the text of the falls: the sheet and the drops learn which
 * of the two falls they belong to before anything else runs. */
const changes: readonly (readonly [from: string, to: string])[] = [
  // Six sheets instead of three. The second three are the lower fall.
  ['@vertex fn fallsVS(@builtin(vertex_index) id:u32,@builtin(instance_index) sourceIndex:u32)->Ribbon{', 'fn courseSheet(id:u32,sourceIndex:u32)->Ribbon{'],
  ['let sheet=sheetPoint(instance,x,t,0.,0.);', 'let sheet=courseJet(instance,x,t);'],
  ['vec3f(x,sheet.clock+sheet.lag.x*g.fallPace.z,fall)', 'vec3f(x,sheet.clock,fall)'],
  ['@fragment fn fallsFS(r:Ribbon)->ZonePixel {', '@fragment fn fallsFS(r:Ribbon)->ZonePixel {\n  course=select(0u,1u,r.ledge.x>.5);'],
  // The delay of the lower fall is no film of water spreading over a rock.
  ['if(r.ledge.x>0.){', 'if(false){'],
  // Water has a look of its own here. Every other liquid keeps the common one.
  ['if(alpha<.024){discard;}', 'if(alpha<.024&&!photoWater){discard;}'],
  ['if(realFalls&&airy>0.&&inSheet&&!fades&&alpha<.3*whiteSolid){discard;}', ''],
  ['color=combined+mixtureFoam(phases,fine);', `color=combined+mixtureFoam(phases,fine);
  if(photoWater){
    var own=courseWater(r,s,waterPixel);
    if(stained()){own=vec4f(own.rgb*stainFoam(.8),own.a);}
    if(surging>0.&&inSheet){
      let surge=surgeWater(track,t+r.ledge.x,t,waterPixel,surging);
      own=vec4f(own.rgb*mix(surge.shade,pow(surge.light,1.5),surge.cover),max(own.a*surge.body,surge.cover*edge));
    }
    // Behind the rim it is the pool, or the stream over it, that is in sight.
    let back=(coursePoint(0.,1.).z-p.z)*select(.5,9.,course==1u);
    let shown=own.a*min(1.,pulse*3.)*(1.-smoothstep(.06,1.,back))*smoothstep(-.04,.06,p.y-poolStage());
    color=mix(color,own.rgb,waterPart);
    alpha=mix(alpha,shown,waterPart);
    whiteAir=mix(whiteAir,1.,waterPart);
    whiteSolid=waterPart;
    if(alpha<.03){discard;}
  }`],
  ['fn waterSpray(id:u32,i:u32)->SprayParticle{', 'fn waterSpray(id:u32,i:u32)->SprayParticle{\n  course=dropCourse(i);'],
  ['fn materialSpray(id:u32,i:u32)->Particle {', 'fn materialSpray(id:u32,i:u32)->Particle {\n  course=dropCourse(i);'],
]

/** The files of the falls for this land, given those of all falls. */
export function courseFiles(files: readonly string[]) {
  const left = new Set(changes)
  const own = files.map((file) => {
    let text = file
    for (const change of changes) if (text.includes(change[0])) {
      text = text.replace(...change)
      left.delete(change)
    }
    return text
  })
  if (left.size) throw Error(`The falls have changed: ${[...left].map(([from]) => from).join(' and ')} is gone`)
  return [...own, tables, courses]
}

/** The mist hangs at the foot of the upper fall. */
export const courseMist = `
fn mistRelease(lane:u32,x:f32,t:f32,flow:f32)->vec3f{
  let s=stream(0u);
  let h=t*t;
  let wide=s.y*g.cascade.y*mix(.13+.87*flow,1.,g.ice.x)*(.94+h*g.cascadePhase.w);
  let plain=vec3f(s.x+wide*x+(.19+.38*g.jetFlight.x)*h,s.z*(1.-h),s.w+t*(1.48+.75*flow)*g.cascade.z);
  return siteFlight(plain,x,t,flow)+vec3f(0.,poolStage()*h,0.);
}
`
/** Triangles of the pool between the falls, as upperPoolVS counts them. */
export const upperPoolVertices = 20 * 44 * 6
