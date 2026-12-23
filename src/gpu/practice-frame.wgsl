// The practice pool has no scene, so it fills only the fields that the
// shared swell and ring functions read. The order matches practiceFrame.
struct Globals {
  eye:vec4f,waves:vec4f,fluid:vec4f,physics:vec4f,cascade:vec4f,math:vec4f,cycle:vec4f,surface:vec4f,
  ice:vec4f,crystal:vec4f,detail:vec4f,pool:vec4f,wakeSize:vec4f,wakeWave:vec4f,wakeFx:vec4f,
  rings:array<vec4f,8>,
  pondLife:vec4f,pondFrog:vec4f,pondLeaps:array<vec4f,6>,pondSites:array<vec4f,58>,
}
