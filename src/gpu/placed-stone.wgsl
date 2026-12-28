// A placed rock uses the scan shader with its own bed, moss and pigment.
// The bank defaults in scene.wgsl still apply to neighboring rocks.
var<private> placedBed: f32;
var<private> placedMoss: f32;
var<private> placedDye: vec4f;

fn bankBed() -> f32 {
  return placedBed;
}

fn bankMoss() -> f32 {
  return placedMoss;
}

fn stoneDye() -> vec4f {
  return placedDye;
}

@fragment
fn placedStoneFS(v: Scan) -> ZonePixel {
  placedBed = floor(v.data.y + .5);
  if (placedBed == 0.) {
    placedMoss = g.carpet.x;
  }
  if (placedBed > 90.) {
    placedBed = 13.;
    placedDye = vec4f(.55, .036, .018, .55);
  }
  return stoneLook(v);
}
