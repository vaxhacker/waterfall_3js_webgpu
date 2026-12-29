// What stands off the coat: moss and beard lichen that hang, spore stalks and
// red-capped cups. When the stone changes, mossMeasure counts the places on it
// for each of them and mossSurvey writes down as many as there is room for. For
// each view mossPick marks those that have grown and are near enough to see, and
// the small passes after it write them down. The same view always gets the
// same list in the same order, since soft edges blend.
const HANGS = 0u;
const STALKS = 1u;
const CUPS = 2u;
const siteRoom = array<u32, 3>(131072u, 262144u, 131072u);
// Strands close by, simpler ones far off, cups and stalks. A strand that comes
// near moves from one list to another and must find room there, so stalks, which
// come in thousands, keep to their own. All lists share a buffer.
const NEAR = 0u;
const FAR = 1u;
const CUP = 2u;
const STALK = 3u;
const itemRoom = array<u32, 4>(6144u, 24576u, 4096u, 6144u);
const itemStart = array<u32, 4>(0u, 6144u, 30720u, 34816u);
// Metres for one pixel where strands turn into the simpler kind.
const farPixel = .0036;

struct Site {
  at: vec3f,
  face: u32,
} // place, and the packed normal of the stone, or onSlide

// The stone of a slide has a normal and a distance to the water that moves, so
// its places name a corner of it.
const onSlide = 1u << 24u;
// A bank that follows the river and the lip, and a course of a pyramid. That one
// never faces down, so its normal takes less room, and what erosion takes from
// it follows at wornAt. Roots name their tree in the same bits.
const riverside = 1u << 25u;
const worn = 1u << 29u;
const wornAt = 16u;
const treeAt = 25u;
const onRoot = 1u << 31u;

fn sliding(face: u32) -> bool {
  return face < onRoot && (face & onSlide) != 0u;
}

// A bank that the water of a slide may run over, more of it or less as the flow
// moves. Roots are never one.
const besideSlide = 1u << 30u;

struct Item {
  root: vec4f, // foot, length
  face: vec4f, // normal of the stone, seed
  make: vec4f, // what it is, kind of moss, width of a pixel there, how much of it shows
}

struct Survey {
  triangles: u32,
  corners: u32, // 0 in order, 1 by whole words, 2 by half words
  sort: u32, // bank, tree roots, a rock of its own, or that of a slide
  start: u32, // first of its corners in the list, and what they count from
  base: u32,
  beside: u32, // 1 for banks that the water of a slide may run over
  firstTriangle: u32, // a large mesh can span several survey batches
  spare2: u32,
  place: array<vec4f, 3>, // rows of the matrix that stands a rock in the scene
}

@group(1) @binding(2) var<uniform> survey: Survey;
@group(1) @binding(3) var<storage, read> stoneData: array<f32>;
@group(1) @binding(4) var<storage, read> stoneIndex: array<u32>;
@group(1) @binding(5) var<storage, read_write> sites: array<Site>;
@group(1) @binding(6) var<storage, read_write> tally: array<atomic<u32>, 200>; // places written down, from 4 on those that there are, and from 8 on the foot of each tree
@group(1) @binding(7) var<storage, read_write> lists: array<Item>;
@group(1) @binding(8) var<storage, read_write> order: array<u32, 16>;
@group(1) @binding(9) var<storage, read_write> marks: array<u32>;
@group(1) @binding(10) var<storage, read_write> crowd: Crowd;
@group(1) @binding(11) var<storage, read> slideStone: array<f32>;
@group(1) @binding(2) var<storage, read> items: array<Item>;

// Every place has a rank of its own. When more want to show than a list can
// hold, those of the lowest rank stay, so that a moving view keeps the same ones.
const allRanks = 65536u;
const rankSteps = 256u;
// Places that one invocation counts and writes down, and how many of these runs there are.
const runLength = 128u;
const runs = 4096u;

struct Crowd {
  ranked: array<atomic<u32>, 1024>, // of each list, how many have a rank in each step
  cut: vec4u, // ranks from here on do not fit
  runs: array<vec4u, runs>, // where each run starts in the four lists
  kept: array<u32, 40960>, // the places in all lists, and above keptBits how much of each shows
}

const keptBits = 19u;
const keptShare = 8191.;

var<workgroup> held: array<vec4u, 256>;

fn siteStart(what: u32) -> u32 {
  return select(select(0u, siteRoom[0], what > 0u), siteRoom[0] + siteRoom[1], what > 1u);
}

fn stoneCorner(triangle: u32, corner: u32) -> u32 {
  let i = survey.start + triangle * 3u + corner;
  var at = i;
  if (survey.corners == 1u) {
    at = stoneIndex[i];
  }
  if (survey.corners == 2u) {
    at = (stoneIndex[i / 2u] >> (16u * (i % 2u))) & 0xffffu;
  }
  return (survey.base + at) * 8u;
}

fn stonePoint(at: u32) -> vec3f {
  return
    vec4f(stoneData[at], stoneData[at + 1u], stoneData[at + 2u], 1.) * mat3x4f(
      survey.place[0],
      survey.place[1],
      survey.place[2],
    );
}

fn placeSeed(p: vec3f) -> f32 {
  return hash(dot(p, vec3f(127.1, 311.7, 74.7)));
}

// A triangle of the stone and how many places of each sort it has.
// `loss` is what full erosion takes from the height of each corner.
struct Piece {
  a: vec3f,
  b: vec3f,
  c: vec3f,
  n: vec3f,
  start: f32,
  count: vec3u,
  face: u32,
  loss: vec3f,
}

fn stonePiece(local: u32) -> Piece {
  if (local >= survey.triangles) {
    return Piece();
  }
  let triangle = survey.firstTriangle + local;
  let first = stoneCorner(triangle, 0u);
  let a = stonePoint(first);
  if (length(a.xz) > 13.) {
    return Piece();
  }
  let b = stonePoint(stoneCorner(triangle, 1u));
  let c = stonePoint(stoneCorner(triangle, 2u));
  let kind = stoneData[first + 6u];
  var n = vec3f(stoneData[first + 3u], stoneData[first + 4u], stoneData[first + 5u]);
  var what = 0u;
  var loss = vec3f(0.);
  if (survey.sort == 1u) {
    // Leaves, and trunks of palms, whose corners are not places.
    let part = u32(kind) >> 6u;
    if (part == 1u || part == 3u) {
      return Piece();
    }
    let tree = u32(kind) & 63u;
    for (var i = 0u; i < 3u; i++) {
      atomicStore(&tally[8u + 3u * tree + i], bitcast<u32>(n[i]));
    }
    what = onRoot | (tree << treeAt);
    let code = u32(stoneData[first + 7u]);
    n = shootNormal(vec2f(f32((code >> 12u) & 63u), f32(code >> 18u)) / 63.);
  } else if (survey.sort == 0u) {
    if (!mossBears(kind)) {
      return Piece();
    }
    what = select(0u, riverside, stoneData[first + 7u] < 0.);
    if (kind == 6.4375) {
      what |= worn;
      for (var i = 0u; i < 3u; i++) {
        loss[i] = (stoneData[stoneCorner(triangle, i) + 7u] - 1.) % 2.;
      }
    }
  }
  let sheet = cross(b - a, c - a);
  let area = .5 * length(sheet);
  if (area < 1e-6) {
    return Piece();
  }
  let rows = survey.place;
  n =
    normalize(
      vec3f(
        dot(cross(rows[1].xyz, rows[2].xyz), n),
        dot(cross(rows[2].xyz, rows[0].xyz), n),
        dot(cross(rows[0].xyz, rows[1].xyz), n),
      ),
    );
  let under = smoothstep(.1, -.35, n.y);
  let steep = smoothstep(.5, .1, abs(n.y));
  let flat = smoothstep(.15, .6, n.y);
  // Stalks and cups are only seen from close by, where people look at the falls.
  let near = smoothstep(9.5, 7.5, length(a.xz - vec2f(0., 1.)));
  let wanted = area * vec3f(45. * under + 8. * steep, 260. * flat * near, 100. * flat * near);
  let start = hash(f32(triangle) * .731 + dot(a, vec3f(7.1, 3.3, 5.7)));
  let odd = vec3f(hash(start * 97.), hash(start * 97. + 13.), hash(start * 97. + 26.));
  let facing =
    select(vec4f(n, 0.), vec4f(n.xz / dot(abs(n), vec3f(1.)), 0., 0.), (what & (worn | onRoot)) == worn);
  let face =
    select(
      pack4x8snorm(facing) | what | select(0u, besideSlide, survey.beside != 0u),
      onSlide | (first / 8u),
      survey.sort == 3u,
    );
  return Piece(a, b, c, n, start, min(vec3u(8u), vec3u(wanted + odd)), face, loss);
}

// A place on it, and the loss there.
fn piecePoint(piece: Piece, what: u32, i: u32) -> vec4f {
  let seed = hash(piece.start * 531. + f32(what * 16u + i) * 7.13);
  let turn = hash(seed * 917. + 3.1);
  let r = sqrt(hash(seed * 389. + 1.7));
  let part = vec3f(1. - r, r * (1. - turn), r * turn);
  return vec4f(piece.a * part.x + piece.b * part.y + piece.c * part.z, dot(piece.loss, part));
}

// Where the stone of a place is drawn now, as displace and treePoint have it,
// and how much of the growth it carries there.
struct Stand {
  p: vec3f,
  share: f32,
}

fn siteStand(site: Site) -> Stand {
  var p = site.at;
  var share = 1.;
  if (site.face >= onRoot) {
    let tree = (site.face >> treeAt) & 63u;
    let at = 8u + 3u * tree;
    let foot =
      bitcast<vec3f>(vec3u(atomicLoad(&tally[at]), atomicLoad(&tally[at + 1u]), atomicLoad(&tally[at + 2u])));
    share = plantProgress(foot, 13.71 * f32(tree) + .7);
    p = foot + (p - foot) * share;
  } else if (!sliding(site.face)) {
    if ((site.face & riverside) != 0u) {
      p = riverBank(p);
    }
    if ((site.face & worn) != 0u) {
      p.y -= courseLoss(1. + f32((site.face >> wornAt) & 255u) / 255.);
    }
  }
  return Stand(warp(p), share);
}

fn placeOpen(p: vec3f) -> bool {
  return p.y >= .02;
}

@compute @workgroup_size(64)
fn mossMeasure(@builtin(global_invocation_id) id: vec3u) {
  let piece = stonePiece(id.x);
  for (var what = 0u; what < 3u; what++) {
    for (var i = 0u; i < piece.count[what]; i++) {
      if (placeOpen(piecePoint(piece, what, i).xyz)) {
        atomicAdd(&tally[4u + what], 1u);
      }
    }
  }
}

// An exclusive scan in lane order. All lanes get their start in held.
// Lane zero also gets the end, for the next group or the draw counts.
fn scanBlock(lane: u32, size: u32, first: vec4u, count: vec4u) -> vec4u {
  held[lane] = count;
  workgroupBarrier();
  var end = first;
  if (lane == 0u) {
    for (var k = 0u; k < size; k++) {
      let here = held[k];
      held[k] = end;
      end += here;
    }
  }
  workgroupBarrier();
  return end;
}

// Prefix sums over the occupied runs. Both the survey and view selection
// use the same scratch space. A short mesh need only scan its own runs.
fn scanRuns(lane: u32, length: u32, first: vec4u) -> vec4u {
  let each = (length + 255u) / 256u;
  let start = lane * each;
  let stop = min(start + each, length);
  var count = vec4u(0u);
  for (var k = start; k < stop; k++) {
    count += crowd.runs[k];
  }
  let end = scanBlock(lane, 256u, first, count);
  var next = held[lane];
  for (var k = start; k < stop; k++) {
    let here = crowd.runs[k];
    crowd.runs[k] = next;
    next += here;
  }
  return end;
}

// Atomic allocation scrambles soft-edge blending between two surveys of
// the same surface. Keep the sampled points in mesh, triangle and point
// order. Until mossPick, marks has two words per triangle in this batch.
const surveyGroup = 64u;
const surveyBatch = runs * surveyGroup;

@compute @workgroup_size(64)
fn mossSelect(
  @builtin(global_invocation_id) id: vec3u,
  @builtin(local_invocation_index) lane: u32,
  @builtin(workgroup_id) group: vec3u,
) {
  let piece = stonePiece(id.x);
  // One byte per kind, one bit per point. Record the selection once.
  var mask = 0u;
  var count = vec4u(0u);
  for (var what = 0u; what < 3u; what++) {
    let share = .98 * f32(siteRoom[what]) / f32(max(1u, atomicLoad(&tally[4u + what])));
    for (var i = 0u; i < piece.count[what]; i++) {
      let p = piecePoint(piece, what, i).xyz;
      if (!placeOpen(p) || hash(placeSeed(p) * 211. + 3.) > share) {
        continue;
      }
      mask |= 1u << (8u * what + i);
      count[what]++;
    }
  }
  marks[id.x] = mask;
  let total = scanBlock(lane, surveyGroup, vec4u(0u), count);
  if (lane == 0u) {
    crowd.runs[group.x] = total;
  }
  // Up to 63 earlier triangles with eight points each fit in nine bits.
  let local = held[lane];
  marks[surveyBatch + id.x] = local.x | (local.y << 9u) | (local.z << 18u);
}

@compute @workgroup_size(256)
fn mossOffsets(@builtin(local_invocation_index) lane: u32) {
  var first = vec4u(0u);
  if (lane == 0u) {
    for (var k = 0u; k < 3u; k++) {
      first[k] = atomicLoad(&tally[k]);
    }
  }
  let groups = (survey.triangles + surveyGroup - 1u) / surveyGroup;
  let end = scanRuns(lane, groups, first);
  if (lane == 0u) {
    for (var k = 0u; k < 3u; k++) {
      atomicStore(&tally[k], end[k]);
    }
  }
}

@compute @workgroup_size(64)
fn mossSurvey(@builtin(global_invocation_id) id: vec3u, @builtin(workgroup_id) group: vec3u) {
  let mask = marks[id.x];
  if (mask == 0u) {
    return;
  }
  let piece = stonePiece(id.x);
  let local = marks[surveyBatch + id.x];
  for (var what = 0u; what < 3u; what++) {
    var bits = (mask >> (8u * what)) & 255u;
    var slot = crowd.runs[group.x][what] + ((local >> (9u * what)) & 511u);
    while (bits != 0u && slot < siteRoom[what]) {
      let point = piecePoint(piece, what, firstTrailingBit(bits));
      sites[siteStart(what) + slot] = Site(point.xyz, piece.face | (u32(255. * point.w + .5) << wornAt));
      bits &= bits - 1u;
      slot++;
    }
  }
}

// Metres for one pixel at a point, and whether it is in view at all.
fn strandPixel(p: vec3f) -> f32 {
  let q = g.vp * vec4f(scenePoint(p), 1.);
  let room = 1.15 * q.w + .8;
  if (q.w < .05 || abs(q.x) > room || abs(q.y) > room) {
    return 0.;
  }
  return mossPixel(q.w);
}

// The stone at a place: its normal and how clear of water it is. Beside a slide
// the moss there is lower and what stands on it shorter, and `room` is as far as
// something can hang. All that grows there is chosen without regard to the
// water, so that nothing turns into something else when that moves.
struct Seat {
  n: vec3f,
  bare: f32,
  moss: f32,
  tall: f32,
  room: f32,
}

fn siteSeat(site: Site, p: vec3f) -> Seat {
  if (!sliding(site.face)) {
    let packed = unpack4x8snorm(site.face).xyz;
    let n =
      select(normalize(packed), shootNormal(.5 * packed.xy + .5).xzy, (site.face & (worn | onRoot)) == worn);
    var bare = mossScour(p);
    if ((site.face & (besideSlide | onRoot)) == besideSlide) {
      // Before the picture bends it, as the water of the slide is known.
      let bank = select(site.at, riverBank(site.at), (site.face & riverside) != 0u);
      if (slideWets(bank) > 0.) {
        bare = 0.;
      }
    }
    return Seat(n, bare, 1., 1., 1e3);
  }
  let at = (site.face - onSlide) * 8u;
  let n = vec3f(slideStone[at + 3u], slideStone[at + 4u], slideStone[at + 5u]);
  let away = slideAway(p, n, slideStone[at + 7u]);
  return Seat(n, mossShore(p), slideHigh(away), smoothstep(.15, .5, away), max(0., away - .1));
}

// One more than the list it belongs to, and 0 for nothing.
struct Found {
  list: u32,
  item: Item,
}

fn mossFind(at: u32) -> Found {
  var what = HANGS;
  if (at >= siteStart(CUPS)) {
    what = CUPS;
  } else if (at >= siteStart(STALKS)) {
    what = STALKS;
  }
  if (at - siteStart(what) >= min(siteRoom[what], atomicLoad(&tally[what]))) {
    return Found();
  }
  let site = sites[at];
  let seed = placeSeed(site.at);
  let chance = hash(seed * 71. + 5.);
  // Low quality and the mirror show half of them.
  if (moss.detail.x < 5. && fract(seed * 91.) > .5) {
    return Found();
  }
  let stand = siteStand(site);
  let p = stand.p;
  let share = stand.share;
  if (share <= 0.) {
    return Found();
  }
  // A smaller footprint keeps fine stalks and more joints on hanging strands.
  let scale = select(1., .5 + 1.2 * g.geometry.y, g.geometry.x > 0. && g.detail.z == 0.);
  let pixel = strandPixel(p) / scale;
  if (pixel <= 0. || p.y < poolStage() + .03) {
    return Found();
  }
  let seat = siteSeat(site, p);
  let n = seat.n;
  let place = mossGround(p, n);
  let bare = seat.bare;
  if (bare < .05) {
    return Found();
  }
  let hold = mossHold(p, n, place.x * (1. - .5 * moss.kind.w), .5, moss.grow.x * share * bare, 3.) * bare;
  if (what == CUPS) {
    let crust = crustHold(p, n, place.y, moss.crust.x * share * bare);
    if (u32(moss.kind.y) != REDCUP && (u32(moss.kind.y) != MIXED || faceNoise(p, n, 2.1, 131.) < .62)) {
      return Found();
    }
    let grown = smoothstep(.55 * chance, .55 * chance + .4, crust);
    let tall = (.011 + .017 * fract(seed * 37.)) * grown * (.6 + .4 * moss.crust.w) * seat.tall;
    let shows = smoothstep(1., 2.6, tall / pixel);
    if (grown < .15 || shows <= 0.) {
      return Found();
    }
    return Found(CUP + 1u, Item(vec4f(p - n * .002, tall), vec4f(n, seed), vec4f(3., 0., pixel, shows)));
  }
  if (what == STALKS) {
    if (chance > moss.grow.w || hold < .25 || seat.tall < .05) {
      return Found();
    }
    let kind = mossChoice(p, n, place.x, .5).kind;
    let shows = smoothstep(.3, .7, .0013 / pixel);
    if (kind == CURTAIN || shows <= 0.) {
      return Found();
    }
    // Stalks come up in crowds.
    if (faceNoise(p, n, 5.7, 43.) < .62 - .35 * moss.grow.w) {
      return Found();
    }
    let m = mossBuild(kind);
    let lay = Lay(m, n, 0., hold, 1., 1., moss.form.x * seat.moss);
    let foot = p + n * max(0., mossPile(p, lay).high - .4 * m.shoot);
    let grown = smoothstep(.25, .7, hold) * seat.tall;
    return
      Found(
        STALK + 1u,
        Item(
          vec4f(foot, (.024 + .028 * fract(seed * 37.)) * moss.form.y * grown),
          vec4f(n, seed),
          vec4f(2., f32(kind), pixel, shows),
        ),
      );
  }
  if (moss.form.z <= 0.) {
    return Found();
  }
  // With distance there are fewer, each as much wider. One that goes draws itself in.
  let kept = clamp(.0026 / pixel, .1, 1.);
  let stays = sat((kept - fract(seed * 29.)) / (.25 * kept));
  if (stays <= 0.) {
    return Found();
  }
  // Beards want dry bright air, moss the wet.
  let lichen = u32(moss.kind.y);
  let crust =
    select(
      0.,
      crustHold(p, n, place.y + .12, moss.crust.x * share * bare),
      lichen == BEARD || (lichen == MIXED && fract(seed * 53.) < .45),
    );
  let kind = mossChoice(p, n, place.x, .5).kind;
  let willing = select(.3, 1., kind == CURTAIN);
  let beard = crust > hold * step(chance, willing);
  let firm = select(hold, crust, beard);
  if (!beard && chance > willing) {
    return Found();
  }
  let grown = smoothstep(.7 * chance, .7 * chance + .3, firm);
  let free = select(.55, 1., n.y < -.1);
  // It keeps clear of water at its full length, so that coming closer never
  // lets it reach the water and go.
  let full =
    min(
      moss.form.z * (.3 + .7 * fract(seed * 17.)) * free * grown * (1. - .6 * moss.kind.w * f32(!beard)),
      p.y - poolStage() - .06,
    );
  let clear =
    select(1., smoothstep(.15, .45, mossScour(p - vec3f(0., full, 0.) + n * .05)), !sliding(site.face));
  let long = min(full, seat.room) * stays * clear;
  if (long < .015) {
    return Found();
  }
  return
    Found(
      select(NEAR, FAR, pixel > farPixel) + 1u,
      Item(vec4f(p, long), vec4f(n, seed), vec4f(select(0., 1., beard), f32(kind), pixel, 1. / sqrt(kept))),
    );
}

@compute @workgroup_size(64)
fn mossPick(@builtin(global_invocation_id) id: vec3u) {
  let list = mossFind(id.x).list;
  if (list == 0u) {
    marks[id.x] = 0u;
    return;
  }
  let rank = min(u32(hash(placeSeed(sites[id.x].at) * 173. + 9.) * f32(allRanks)), allRanks - 1u);
  marks[id.x] = list | (rank << 3u);
  atomicAdd(&crowd.ranked[(list - 1u) * rankSteps + rank * rankSteps / allRanks], 1u);
}

@compute @workgroup_size(256)
fn mossCut(@builtin(local_invocation_index) i: u32) {
  for (var list = 0u; list < 4u; list++) {
    held[i][list] = atomicLoad(&crowd.ranked[list * rankSteps + i]);
  }
  workgroupBarrier();
  if (i > 3u) {
    return;
  }
  let room = f32(itemRoom[i]) * .98;
  var before = 0.;
  var cut = allRanks;
  for (var step = 0u; step < rankSteps; step++) {
    let here = f32(held[step][i]);
    if (before + here > room) {
      cut = u32((f32(step) + (room - before) / here) * f32(allRanks / rankSteps));
      break;
    }
    before += here;
  }
  crowd.cut[i] = cut;
}

@compute @workgroup_size(64)
fn mossCount(@builtin(global_invocation_id) id: vec3u) {
  var found = vec4u(0u);
  for (var i = 0u; i < runLength; i++) {
    let mark = marks[id.x * runLength + i];
    found +=
      select(
        vec4u(0u),
        vec4u(1u),
        (vec4u(mark & 7u) == vec4u(1u, 2u, 3u, 4u)) & (vec4u(mark >> 3u) < crowd.cut),
      );
  }
  crowd.runs[id.x] = found;
}

@compute @workgroup_size(256)
fn mossSum(@builtin(local_invocation_index) i: u32) {
  let total = scanRuns(i, runs, vec4u(0u));
  if (i == 0u) {
    for (var list = 0u; list < 4u; list++) {
      order[4u * list + 1u] = min(total[list], itemRoom[list]);
    }
  }
}

@compute @workgroup_size(64)
fn mossPlace(@builtin(global_invocation_id) id: vec3u) {
  var next = crowd.runs[id.x];
  for (var i = 0u; i < runLength; i++) {
    let at = id.x * runLength + i;
    let mark = marks[at];
    if (mark == 0u) {
      continue;
    }
    let list = (mark & 7u) - 1u;
    let rank = mark >> 3u;
    let cut = crowd.cut[list];
    if (rank >= cut) {
      continue;
    }
    let slot = next[list];
    next[list] += 1u;
    if (slot >= itemRoom[list]) {
      continue;
    }
    // The next to give way are already drawing themselves in.
    let leaving = min(.15 * f32(cut), 2. * f32(allRanks - cut));
    let share = sat(f32(cut - rank) / max(1., leaving));
    crowd.kept[itemStart[list] + slot] = at | (u32(share * keptShare + .5) << keptBits);
  }
}

@compute @workgroup_size(64)
fn mossShape(@builtin(global_invocation_id) id: vec3u) {
  var list = STALK;
  while (id.x < itemStart[list]) {
    list--;
  }
  if (id.x - itemStart[list] >= order[4u * list + 1u]) {
    return;
  }
  let kept = crowd.kept[id.x];
  var item = mossFind(kept & ((1u << keptBits) - 1u)).item;
  item.root.w *= f32(kept >> keptBits) / keptShare;
  lists[id.x] = item;
}

// A ribbon that hangs in the wind: a point `t` of the way down.
fn hangPoint(item: Item, own: f32, part: f32, long: f32, t: f32) -> vec3f {
  let n = item.face.xyz;
  let turn = 6.2832 * own;
  let away = vec3f(cos(turn), 0., sin(turn));
  let loose = normalize(vec3f(n.x, 0., n.z) + away * .35);
  let p =
    item.root.xyz
      - n * .006
      + loose * (.026 * smoothstep(0., .18, t) + .03 * long * sin(t * 4. + turn) * t)
      + away * .012 * part
      - vec3f(0., long * t, 0.);
  return p + windSample(p, t * t * min(1., long * 1.6) * .55, item.face.w * 9.).xyz;
}

// Half the width of a drop. The stone of a window stands further from the eye.
fn dropSize() -> f32 {
  return select(.0027, .0081, any(moss.detail.zw != vec2f(0.)));
}

// A drop gathers at the tip of hanging moss, lets go and falls to the pool.
fn dropPoint(item: Item, corner: vec2u) -> Strand {
  let seed = item.face.w;
  let own = hash(seed * 61.);
  let period = mix(11., 3., moss.tone.w) * (.7 + .6 * own);
  let clock = fract(weightTime() / period + own * 7.) * period;
  let gather = period * .72;
  let fall = max(0., clock - gather);
  let speed = 9.8 * fall;
  var p = hangPoint(item, own, 0., item.root.w, .97) - vec3f(0., 4.9 * fall * fall, 0.);
  let wanted =
    step(fract(seed * 23.), moss.tone.w)
      * (1. - moss.kind.w)
      * step(item.make.x, .5)
      * step(poolStage(), p.y);
  let round = dropSize() * smoothstep(0., gather * .8, clock) * wanted;
  let half = max(round, .5 * item.make.z) * step(1e-5, round);
  let view = normalize(scenePoint(g.eye.xyz) - p);
  let side = normalize(cross(vec3f(0., 1., 0.), view));
  let up = cross(view, side);
  let at = 2. * vec2f(corner) - 1.;
  p += half * (side * at.x + up * at.y * (1. + min(5., speed * weightPace() * .008 / dropSize())));
  let make = vec4f(4., 0., item.make.z, sat(round * round / (half * half + 1e-9)));
  return Strand(clip(p), p, view, side, vec4f(at, 0., half), make, seed);
}

struct Strand {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) side: vec3f,
  @location(3) uv: vec4f, // across from -1 to 1, metres along, share of the length, half width
  @location(4) @interpolate(flat) make: vec4f,
  @location(5) @interpolate(flat) seed: f32,
}

const quadStep =
  array<vec2u, 6>(vec2u(0u, 0u), vec2u(1u, 0u), vec2u(0u, 1u), vec2u(0u, 1u), vec2u(1u, 0u), vec2u(1u, 1u));

@vertex
fn strandVS(@builtin(vertex_index) id: u32, @builtin(instance_index) which: u32) -> Strand {
  let item = items[which];
  let seed = item.face.w;
  let n = item.face.xyz;
  let corner = quadStep[id % 6u];
  let quad = id / 6u;
  let pixel = item.make.z;
  if (item.make.x == 3.) {
    return cupPoint(item, quad, corner);
  }
  if (quad == 24u) {
    return dropPoint(item, corner);
  }
  let toEye = normalize(scenePoint(g.eye.xyz) - item.root.xyz);
  var out: Strand;
  out.make = item.make;
  if (item.make.x == 2.) {
    // Four stalks of six joints: a thin seta that nods under its capsule.
    let stem = quad / 6u;
    let own = hash(seed * 61. + f32(stem) * 5.3);
    let turn = 6.2832 * hash(own * 83. + f32(stem));
    let joint = quad % 6u + corner.y;
    let t = array(0., .36, .7, .82, .9, .965, 1.)[joint];
    let plump = array(1., 1., .9, 1.4, 3.3, 2.9, .5)[joint];
    let tall = item.root.w * (.65 + .5 * own);
    let away = vec3f(cos(turn), 0., sin(turn));
    let rise = normalize(mix(n, vec3f(0., 1., 0.), .6) + away * .28 * own);
    let nod = max(0., t - .68) / .32;
    var p =
      item.root.xyz
        + away * .012 * hash(own * 19.)
        + rise * tall * (t - .16 * nod * nod)
        + away * tall * (.1 * t * t + .2 * nod * nod);
    p += windSample(p, .05 * t, seed * 9.).xyz;
    let half = max(.00065 * moss.form.y * plump, .5 * pixel * min(1., .5 + .5 * plump));
    let side = normalize(cross(rise + away * nod, toEye));
    let x = 2. * f32(corner.x) - 1.;
    out.p = p + side * half * x;
    out.normal = toEye;
    out.side = side;
    out.uv = vec4f(x, tall * t, t, half);
    out.seed = own;
    out.make.w *= min(1., .00065 * moss.form.y * plump / half * 1.4);
  } else {
    // Two ribbons of twelve joints, one shorter and turned aside. The second
    // narrows to nothing with distance, and far off there is one of six.
    let joints = select(12u, 6u, pixel > farPixel);
    let part = quad / joints;
    let own = hash(seed * 61. + f32(part) * 5.3);
    let t = f32(quad % joints + corner.y) / f32(joints);
    let long = item.root.w * select(1., .45 + .4 * own, part == 1u);
    let away = vec3f(cos(6.2832 * own), 0., sin(6.2832 * own));
    let p = hangPoint(item, own, f32(part), long, t);
    let taper = (1. - .59 * t) * (.84 + .16 * sin(19. * t + own * 23.));
    let half =
      select(.014 + .024 * own, .016 + .026 * own, item.make.x == 1.)
        * min(1., .45 + long * 2.5)
        * taper
        * smoothstep(-.08, .1, t)
        * item.make.w
        * select(1., 1. - smoothstep(.55 * farPixel, .95 * farPixel, pixel), part == 1u);
    out.make.w = 1.;
    let side = normalize(normalize(cross(vec3f(0., 1., 0.), toEye)) + .55 * (own - .5) * 2. * away);
    let x = 2. * f32(corner.x) - 1.;
    out.p = p + side * half * x;
    out.normal = normalize(cross(side, vec3f(0., 1., 0.)));
    out.normal *= sign(dot(out.normal, toEye) + 1e-4);
    out.side = side;
    out.uv = vec4f(x, long * t, t, half);
    out.seed = own;
  }
  out.pos = clip(out.p);
  if (item.make.x == 2.) {
    // The coat leaves the depth of its raised surface. A stalk stands in it,
    // so it is compared from as much nearer to the eye.
    let nearer = clip(out.p + toEye * mossLift() / max(.35, dot(n, toEye)));
    out.pos.z = nearer.z / max(1e-4, nearer.w) * out.pos.w;
  }
  return out;
}

// A goblet: up the outside, over the rim, and down into the bowl.
fn cupPoint(item: Item, quad: u32, corner: vec2u) -> Strand {
  let around = (quad % 8u + corner.x) % 8u;
  let ring = quad / 8u + corner.y;
  let high = array(0., .3, .56, .78, .95, 1., .94, .76, .7)[ring];
  let wide = array(.2, .15, .17, .36, .5, .47, .4, .2, .0)[ring];
  let seed = item.face.w;
  let up =
    normalize(
      mix(item.face.xyz, vec3f(0., 1., 0.), .65) + .22 * (vec3f(hash(seed * 31.), .5, hash(seed * 47.)) - .5),
    );
  let right = normalize(cross(up, vec3f(.31, .2, .93)));
  let ahead = cross(right, up);
  let turn = 6.2832 * f32(around) / 8. + seed * 9.;
  // Rims are uneven, and each cup widens in its own way.
  let uneven = 1. + .13 * sin(turn * 3. + seed * 40.) * smoothstep(.5, 1., high);
  let ray = (right * cos(turn) + ahead * sin(turn));
  let tall = item.root.w;
  let r = wide * (.5 + .35 * fract(seed * 7.)) * uneven;
  let p = item.root.xyz + up * tall * high * mix(1., uneven, .5) + ray * tall * r;
  let lean = array(.05, .02, -.35, -.8, -.2, 1., .9, .8, 1.)[ring];
  let outward = select(1., -1., ring > 5u);
  let normal = normalize(ray * outward * (1. - abs(lean) * .55) + up * lean);
  return
    Strand(
      clip(p),
      p,
      normal,
      right,
      vec4f(f32(around) / 8., tall * high, f32(ring) / 8., tall * r),
      item.make,
      seed,
    );
}

@fragment
fn strandFS(v: Strand) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let what = u32(v.make.x + .5);
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let pixel = v.make.z;
  let moist = g.fx.x * g.weather.z * .83;
  var n = normalize(v.normal);
  var color = vec3f(0.);
  var alpha = v.make.w;
  var young = .5;
  var open = 1.;
  var rough = .85;
  if (what == 4u) {
    let ball = length(v.uv.xy);
    alpha *= 1. - smoothstep(.8, 1., ball);
    n = normalize(v.side * v.uv.x + cross(view, v.side) * v.uv.y + view * sqrt(max(.02, 1. - ball * ball)));
  } else if (what == 3u) {
    let red = smoothstep(.5, .6, v.uv.z) * (1. - smoothstep(.72, .86, v.uv.z));
    let bead = .5 + .5 * sin(v.uv.x * 6.2832 * 7. + v.seed * 20.);
    let scale = faceNoise(v.p, n, 900., v.seed * 50.) - .5;
    color = mix(vec3f(.17, .23, .12), vec3f(.37, .43, .29), sat(.55 + 1.1 * scale + .4 * (v.uv.z - .3)));
    color = mix(color, mix(vec3f(.5, .012, .01), vec3f(.68, .05, .025), bead), red);
    open = 1. - .6 * smoothstep(.8, 1., v.uv.z);
    n = normalize(n + .35 * scale * v.side);
  } else if (what == 2u) {
    let ripe = fract(v.seed * 7.3);
    let capsule = smoothstep(.76, .84, v.uv.z);
    let wine = moss.tone.y * (.35 + .9 * ripe);
    color = mix(mix(vec3f(.14, .17, .03), vec3f(.3, .12, .03), v.uv.z), vec3f(.26, .03, .02), sat(wine) * .8);
    color = mix(color, mix(vec3f(.24, .27, .05), vec3f(.33, .15, .04), ripe), capsule);
    color = mix(color, vec3f(.4, .07, .02), smoothstep(.95, .975, v.uv.z));
    n = normalize(view * sqrt(max(.05, 1. - v.uv.x * v.uv.x)) + v.side * v.uv.x);
    young = .7 + .3 * capsule;
    rough = .45;
    alpha *= 1. - smoothstep(.75, 1., abs(v.uv.x)) * .6;
  } else {
    let beard = what == 1u;
    let width = select(.19, .15, beard) * moss.form.y;
    let layer = select(CURTAIN, 8u, beard);
    let texel = width / f32(textureDimensions(mossTiles).x);
    let lod = max(0., log2(pixel * 1.1 / texel));
    let tile =
      textureSampleLevel(
        mossTiles,
        linear,
        vec2f(v.uv.x * v.uv.w, v.uv.y) / width + vec2f(v.seed * 5.3, v.seed * 3.7),
        layer,
        lod,
      );
    // Shoots end one by one toward the sides and the tip.
    let edge = abs(v.uv.x);
    let limit =
      select(.16, .2, beard)
        + .62 * edge * edge * edge
        + .62 * smoothstep(.6, 1., v.uv.z) * (.45 + .55 * edge);
    let soft = max(.05, .02 + .35 * smoothstep(1., 5., lod));
    alpha *= smoothstep(-soft, soft, tile.r - limit);
    let k = tile.ba * 2. - 1.;
    let tilt = k / max(.15, 1. - length(k));
    n = normalize(n + v.side * (.75 * v.uv.x - .45 * tilt.x) + vec3f(0., .35 * tilt.y, 0.));
    let own = hash(v.seed * 91.7 + .3);
    young = sat(tile.g * .8 + .25 * v.uv.z);
    open = mix(.35, 1., smoothstep(.15, .7, tile.r)) * mix(.7, 1., smoothstep(0., .2, v.uv.z));
    if (beard) {
      color =
        mix(
          vec3f(.12, .15, .08),
          mix(vec3f(.36, .42, .25), vec3f(.44, .46, .34), own),
          sat(.25 + tile.r * .9),
        );
      color = mix(color, color * vec3f(.62, .8, .5), moist);
      color = mossHue(color, moss.crust.z);
    } else {
      let m = mossBuild(select(u32(v.make.y), CURTAIN, u32(v.make.y) == PEAT));
      color =
        mossPigment(m, tile.r, young, .8, own, fract(own * 7.), faceNoise(v.p, n, 2.3, 71.), 0., moss.kind.w);
      let w = n * n;
      color *= 1. + 1.17 * mossGrain(v.p, w * w / max(.0001, dot(w, w)), pixel);
      color = mossHue(color, moss.tone.x) * mix(1., .66, moist);
    }
  }
  let s = Shoots(true, v.p, n, n, 1., young, 1., open, v.seed, v.seed, v.p, v.p, 0.);
  let shade = shadow(v.p + n * .01);
  var lit = mossLight(v.p, s, n, view, color, young, mix(rough, .45, moist), moist, shade, pixel);
  if (what == 4u) {
    lit = waterBead(v.p, n, view, vec3f(.03, .045, .02), shade);
  }
  if (g.style.w == 2.) {
    lit *= .34;
  }
  lit +=
    open * (rig(v.p, n, view, color, .9) + strike(v.p, n, view, color) + fireLight(v.p, n, view, color, .9));
  if (modelView()) {
    lit = modelSurface(v.p, n, view, color, lit, vec3f(1.));
  }
  if (alpha < select(.2, .03, what == 4u)) {
    discard;
  }
  if (g.neon.y > 0.) {
    lit = neonBanks(lit, v.p, pixel);
  }
  return
    gradeSample(
      vec4f(atmospheric(v.p, gradeTarget(lit, g.plantGrade)), alpha),
      Z_PLANTS,
      v.p.y,
      moist,
      0.,
      v.pos.xy,
    );
}
