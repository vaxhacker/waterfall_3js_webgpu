import assert from 'node:assert/strict'
import { test } from 'node:test'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

if (process.env.CASCADE_DAWN)
  test('a landing reaches vegetation before stone, recoils and dries locally on the simulation clock', async () => {
    const count = 1001
    const code = await withParts(`
      struct Frame {
        physics:vec4f, weather:vec4f, scene:vec4f, pattern:vec4f, fx:vec4f,
        surgeLandings:array<vec4f,8>,
      }
      var<private> g:Frame;
      fn poolStage()->f32{return .25;}
      fn openWater()->f32{return 1.;}
      @group(0) @binding(0) var<storage,read_write> out:array<vec4f>;
      @compute @workgroup_size(32)
      fn proof(@builtin(global_invocation_id) id:vec3u){
        if(id.x>=1001u){return;}
        let time=f32(id.x)/200.;
        let row=id.y;
        var p=vec3f(3.,.65,1.);
        if(row==1u){p.x=-1.;}
        if(row==2u){p.y=9.;}
        if(row==3u){g.weather.z=1.;}
        if(row==4u){g.physics.y=4.;}
        g.fx=vec4f(1.);
        if(row==5u){g.fx.x=0.;}
        if(row==6u){g.fx.z=0.;}
        if(row!=7u){g.surgeLandings[0]=vec4f(1.,1.,time,1.);}
        if(row==8u){for(var k=1u;k<8u;k++){g.surgeLandings[k]=g.surgeLandings[0];}}
        if(row==9u){g.surgeLandings[0].w=.3;}
        let a=landingBend(p);
        let film=landingFilm(p,vec3f(-1.,0.,0.));
        let back=landingFilm(p,vec3f(1.,0.,0.));
        out[1001u*row+id.x]=vec4f(a.x,a.z,film,back);
      }`, 'scene', 'common')
    const data = await shaderProof(process.env.CASCADE_DAWN, code, count, 10)
    const at = (row, t, channel = 0) => data[4 * (count * row + Math.round(t * 200)) + channel]
    assert.ok(data.every(Number.isFinite))
    assert.equal(at(0, .3), 0, 'no motion before arrival')
    assert.ok(at(0, .4) > 0 && at(0, .4, 2) === 0, 'air first')
    assert.ok(at(0, .55) > .07 && at(1, .55) === -at(0, .55))
    assert.ok(at(0, .95) < 0, 'recoil')
    assert.ok(at(0, .82, 2) > .6 && at(0, .82, 3) === 0, 'only the facing side gets wet')
    assert.ok(at(3, .55) < at(0, .55) && at(3, 2, 2) > at(0, 2, 2), 'wet leaves move less, damp stone retains water')
    assert.ok(at(4, .3) > 0, 'crosswind advances arrival')
    assert.ok(at(9, .55) < at(0, .55) && at(9, .82, 2) < at(0, .82, 2))
    for (let i = 0; i < count; i++) {
      const t = i / 200
      for (const row of [2, 7]) for (let c = 0; c < 4; c++) assert.equal(at(row, t, c), 0)
      for (const row of [5, 6]) assert.equal(at(row, t, 2), 0)
      assert.ok(Math.abs(at(8, t)) <= .17, 'overlapping pushes stay bounded')
      if (i > 0 && i < count - 1) {
        const velocity = (at(0, t + .005) - at(0, t - .005)) * 100
        assert.ok(Math.abs(velocity - at(0, t, 1)) < .025, 'speed mask matches motion')
      }
    }
    for (let row = 0; row < 10; row++) for (let c = 0; c < 4; c++) assert.equal(at(row, 5, c), 0)
  })
