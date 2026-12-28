struct Cover {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) alpha: f32,
}

@vertex
fn cover(@builtin(vertex_index) id: u32, @builtin(instance_index) opacity: u32) -> Cover {
  return Cover(vec4f(f32((id << 1u) & 2u) * 2. - 1., f32(id & 2u) * 2. - 1., 0., 1.), f32(opacity) / 65535.);
}

@fragment
fn black(frag: Cover) -> @location(0) vec4f {
  return vec4f(0., 0., 0., frag.alpha);
}
