import type { Point, Sculpture } from './altar-sculpt'

// Open stone tracery. Each crossing belongs to a continuous stave.
export function sabbath({ tube, pier }: Sculpture) {
  pier(0, -.12, .06, [[1.54,.41,.24,.5],[1.66,.36,.19,.72],[1.81,.23,.15,.51]])
  const polar = (angle: number, radius: number, z: number): Point =>
    [radius * Math.sin(angle), 2.395 - radius * Math.cos(angle), z]
  const tau = Math.PI * 2
  for (const [r, w] of [[.745,.064],[.635,.023]] as const)
    tube(Array.from({length: 65}, (_,i) => polar(i*tau/64,r,0)), w, .65, 9)
  for (let i = 0; i < 5; i++) {
    const a = i*tau/5
    tube([polar(a,.72,.045),polar(a+2*tau/5,.72,.045)], .055, .82, 8)
    for (const side of [-1,1]) {
      const x = side*(.38+i*.128), h = 1.98-.08*i
      pier(x, -.18, .014, [[1.53,.056,.075,.37],[h,.056,.075,.65],[h+.11,.021,.029,.8]])
    }
  }
}
