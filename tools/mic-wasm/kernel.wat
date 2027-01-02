;; Studio microphones, one 128-frame block. See room-processor.ts
;; for the reference mix, head shadow, stand removal and shared room return.
;; All offsets below are bytes. Inputs are six planar f32 arrays at 0.
;; Four planar f64 results at 3072 preserve direct and send precision.
;; 7168 holds six high-band states. 7232 holds sample-rate constants.
;; 7296 holds the 12 ms smoothing coefficient. Eight slots of 512 bytes
;; start at 8192. Their targets start at 12288 with the same stride.
;; Both hosts see the same state, so switching needs no crossfade.
;; Eight stands in the rain.
;; A drop leaves the room twice,
;; once as sound, once as a wall's reply.
(module
  (memory (export "memory") 1 1)

  ;; One trapezoidal low-pass stage. The saved value is the state at the
  ;; next sample boundary, twice today's midpoint minus the previous state.
  (func $low (param $x f64) (param $k f64) (param $ptr i32) (result f64)
    (local $s f64) (local $y f64)
    (local.set $s (f64.load (local.get $ptr)))
    (local.set $y (f64.add (local.get $s)
      (f64.mul (local.get $k) (f64.sub (local.get $x) (local.get $s)))))
    (f64.store (local.get $ptr) (f64.sub (f64.mul (f64.const 2) (local.get $y)) (local.get $s)))
    (local.get $y))

  ;; Exponential smoothing uses a different update from $low. Save the
  ;; output itself so the next sample closes the same fraction k of the
  ;; remaining gap. The host derives k from the rate and the time constant.
  (func $follow (param $x f64) (param $k f64) (param $ptr i32) (result f64)
    (local $s f64)
    (local.set $s (f64.load (local.get $ptr)))
    (local.set $s (f64.add (local.get $s)
      (f64.mul (local.get $k) (f64.sub (local.get $x) (local.get $s)))))
    (f64.store (local.get $ptr) (local.get $s))
    (local.get $s))

  ;; Split off the high band once per input, before visiting the stands.
  ;; Each stand applies its own directional correction to that band. Moving
  ;; this recurrence into the stand loop would advance it several times per
  ;; sample and change the cutoff whenever another microphone was enabled.
  (func $split (param $x f64) (param $ptr i32) (result f64)
    (local $h f64)
    (local.set $h (f64.mul (f64.sub (local.get $x) (f64.load (local.get $ptr)))
      (f64.load (i32.const 7232))))
    (f64.store (local.get $ptr) (f64.add (local.get $x)
      (f64.mul (f64.load (i32.const 7240)) (local.get $h))))
    (local.get $h))

  ;; p is the stand's current coefficient array. Each ear has four
  ;; ordinary colour states at c and two bell integrators at v.
  (func $tone (param $x f64) (param $p i32) (param $c i32) (param $v i32) (result f64)
    (local $y f64) (local $bass f64) (local $treble f64)
    (local $s f64) (local $z f64) (local $band f64) (local $low f64)
    (local.set $y (f64.sub (local.get $x)
      (call $follow (local.get $x) (f64.load offset=128 (local.get $p)) (local.get $c))))
    (local.set $bass (call $follow (local.get $y) (f64.load (i32.const 7248))
      (i32.add (local.get $c) (i32.const 8))))
    (local.set $treble (call $follow (local.get $y) (f64.load (i32.const 7256))
      (i32.add (local.get $c) (i32.const 16))))
    (local.set $x (f64.add (f64.add (local.get $y)
      (f64.mul (f64.load offset=104 (local.get $p)) (local.get $bass)))
      (f64.mul (f64.load offset=112 (local.get $p)) (f64.sub (local.get $y) (local.get $treble)))))
    (local.set $x (call $follow (local.get $x) (f64.load offset=120 (local.get $p))
      (i32.add (local.get $c) (i32.const 24))))

    ;; The bell reads both old integrators before updating either one.
    ;; Its band output colours the signal while the low output feeds only
    ;; the next sample. Compute both outputs from the old states before either store.
    (local.set $s (f64.load (local.get $v)))
    (local.set $z (f64.load offset=8 (local.get $v)))
    (local.set $band (f64.add (f64.mul (f64.load offset=176 (local.get $p)) (local.get $s))
      (f64.mul (f64.load offset=184 (local.get $p)) (f64.sub (local.get $x) (local.get $z)))))
    (local.set $low (f64.add (f64.add (local.get $z)
      (f64.mul (f64.load offset=184 (local.get $p)) (local.get $s)))
      (f64.mul (f64.load offset=192 (local.get $p)) (f64.sub (local.get $x) (local.get $z)))))
    (f64.store (local.get $v) (f64.sub (f64.mul (f64.const 2) (local.get $band)) (local.get $s)))
    (f64.store offset=8 (local.get $v) (f64.sub (f64.mul (f64.const 2) (local.get $low)) (local.get $z)))
    (f64.add (local.get $x) (f64.mul (local.get $band) (f64.load offset=200 (local.get $p)))))

  ;; Linked power detector. Apply the fast deviation from mean gain to
  ;; the low band alone. Slot offsets 352 through 392 hold its six states.
  (func $gain (param $l f64) (param $r f64) (param $p i32) (result f64 f64)
    (local $d f64) (local $a f64) (local $b f64) (local $energy f64)
    (local $gain f64) (local $mean f64)
    (local.set $d (f64.div (f64.load offset=208 (local.get $p))
      (f64.max (f64.const 0.0001) (f64.load offset=216 (local.get $p)))))
    (local.set $a (call $low (f64.mul (local.get $d) (local.get $l))
      (f64.load (i32.const 7264)) (i32.add (local.get $p) (i32.const 352))))
    (local.set $b (call $low (f64.mul (local.get $d) (local.get $r))
      (f64.load (i32.const 7264)) (i32.add (local.get $p) (i32.const 360))))
    (local.set $energy (f64.add (f64.mul (local.get $a) (local.get $a)) (f64.mul (local.get $b) (local.get $b))))
    (local.set $energy (call $low
      (call $low (local.get $energy) (f64.load (i32.const 7272)) (i32.add (local.get $p) (i32.const 368)))
      (f64.load (i32.const 7272)) (i32.add (local.get $p) (i32.const 376))))
    (local.set $gain (f64.div (f64.const 1) (f64.sqrt (f64.add (f64.const 1) (local.get $energy)))))
    (local.set $mean (f64.add (f64.const 1) (call $follow
      (call $follow (f64.sub (local.get $gain) (f64.const 1))
        (f64.load (i32.const 7280)) (i32.add (local.get $p) (i32.const 384)))
      (f64.load (i32.const 7280)) (i32.add (local.get $p) (i32.const 392)))))
    (local.get $mean)
    (f64.sub (local.get $gain) (local.get $mean)))

  ;; Both ears share the detector. Apply mean gain across the spectrum,
  ;; then add only the fast correction to the twice-filtered low band.
  ;; At DC the two gains sum to the instantaneous detector gain.
  (func $drive (param $x f64) (param $mean f64) (param $fast f64) (param $s i32) (result f64)
    (f64.add (f64.mul (local.get $x) (local.get $mean))
      (f64.mul (local.get $fast) (call $low
        (call $low (local.get $x) (f64.load (i32.const 7288)) (local.get $s))
        (f64.load (i32.const 7288)) (i32.add (local.get $s) (i32.const 8))))))

  ;; Byte 416 counts the indices in bytes 417..444. At each sample,
  ;; move only the edited coefficients. The target for each f64 is 4096
  ;; bytes above its current value. JS uses the same list and recurrence.
  (func $move (param $p i32) (param $n i32)
    (local $at i32)
    (loop $coefficient
      (local.set $at (i32.add (local.get $p)
        (i32.shl (i32.load8_u offset=416 (i32.add (local.get $p) (local.get $n))) (i32.const 3))))
      (drop (call $follow (f64.load offset=4096 (local.get $at)) (f64.load (i32.const 7296)) (local.get $at)))
      (br_if $coefficient (local.tee $n (i32.sub (local.get $n) (i32.const 1))))))

  ;; block.ts calls only for a full block with at least one active stand.
  ;; $end is the byte just past the last active slot, at most 12288. Holes
  ;; below it keep their slot numbers and are skipped via the flag at +400.
  ;; The host handles removal fades, head shadow and short blocks in JS.
  ;; State survives those changes because both paths use the same slots.
  (func (export "run") (param $end i32)
    (local $p i32) (local $i i32) (local $o i32) (local $n i32)
    (local $al f64) (local $ar f64) (local $fl f64) (local $fr f64) (local $rl f64) (local $rr f64)
    (local $ha f64) (local $hb f64) (local $hc f64) (local $hd f64) (local $he f64) (local $hf f64)
    (local $l f64) (local $r f64) (local $mean f64) (local $fast f64)
    (local $left f64) (local $right f64) (local $sendL f64) (local $sendR f64)
    (loop $sample
      (local.set $al (f64.promote_f32 (f32.load offset=0 (local.get $i))))
      (local.set $ha (call $split (local.get $al) (i32.const 7168)))
      (local.set $ar (f64.promote_f32 (f32.load offset=512 (local.get $i))))
      (local.set $hb (call $split (local.get $ar) (i32.const 7176)))
      (local.set $fl (f64.promote_f32 (f32.load offset=1024 (local.get $i))))
      (local.set $hc (call $split (local.get $fl) (i32.const 7184)))
      (local.set $fr (f64.promote_f32 (f32.load offset=1536 (local.get $i))))
      (local.set $hd (call $split (local.get $fr) (i32.const 7192)))
      (local.set $rl (f64.promote_f32 (f32.load offset=2048 (local.get $i))))
      (local.set $he (call $split (local.get $rl) (i32.const 7200)))
      (local.set $rr (f64.promote_f32 (f32.load offset=2560 (local.get $i))))
      (local.set $hf (call $split (local.get $rr) (i32.const 7208)))
      (local.set $left (f64.const 0))
      (local.set $right (f64.const 0))
      (local.set $sendL (f64.const 0))
      (local.set $sendR (f64.const 0))
      (local.set $p (i32.const 8192))
      (loop $stand
        (if (f64.ne (f64.load offset=400 (local.get $p)) (f64.const 0)) (then
          (if (local.tee $n (i32.load8_u offset=416 (local.get $p)))
            (then (call $move (local.get $p) (local.get $n))))
          ;; Keep the summation order of the JS stereo and quad matrices.
          ;; The front high bands combine stereo and quad at the same bearing.
          (local.set $l (f64.add (f64.add (f64.add (f64.add (f64.add (f64.mul (f64.load offset=0 (local.get $p)) (local.get $fl))
            (f64.mul (f64.load offset=8 (local.get $p)) (local.get $fr)))
            (f64.mul (f64.load offset=16 (local.get $p)) (local.get $rl)))
            (f64.mul (f64.load offset=24 (local.get $p)) (local.get $rr)))
            (f64.mul (f64.load offset=64 (local.get $p)) (local.get $al)))
            (f64.mul (f64.load offset=72 (local.get $p)) (local.get $ar))))
          (local.set $l (f64.add (local.get $l)
            (f64.add (f64.add (f64.add (f64.mul (f64.load offset=144 (local.get $p)) (f64.add (f64.mul (f64.load offset=0 (local.get $p)) (local.get $hc))
                (f64.mul (f64.load offset=64 (local.get $p)) (local.get $ha))))
            (f64.mul (f64.load offset=152 (local.get $p)) (f64.add (f64.mul (f64.load offset=8 (local.get $p)) (local.get $hd))
                (f64.mul (f64.load offset=72 (local.get $p)) (local.get $hb)))))
            (f64.mul (f64.mul (f64.load offset=160 (local.get $p)) (f64.load offset=16 (local.get $p))) (local.get $he)))
            (f64.mul (f64.mul (f64.load offset=168 (local.get $p)) (f64.load offset=24 (local.get $p))) (local.get $hf)))))
          (local.set $l (call $tone (local.get $l) (local.get $p)
            (i32.add (local.get $p) (i32.const 224)) (i32.add (local.get $p) (i32.const 288))))
          (local.set $r (f64.add (f64.add (f64.add (f64.add (f64.add (f64.mul (f64.load offset=32 (local.get $p)) (local.get $fl))
            (f64.mul (f64.load offset=40 (local.get $p)) (local.get $fr)))
            (f64.mul (f64.load offset=48 (local.get $p)) (local.get $rl)))
            (f64.mul (f64.load offset=56 (local.get $p)) (local.get $rr)))
            (f64.mul (f64.load offset=80 (local.get $p)) (local.get $al)))
            (f64.mul (f64.load offset=88 (local.get $p)) (local.get $ar))))
          (local.set $r (f64.add (local.get $r)
            (f64.add (f64.add (f64.add (f64.mul (f64.load offset=144 (local.get $p)) (f64.add (f64.mul (f64.load offset=32 (local.get $p)) (local.get $hc))
                (f64.mul (f64.load offset=80 (local.get $p)) (local.get $ha))))
            (f64.mul (f64.load offset=152 (local.get $p)) (f64.add (f64.mul (f64.load offset=40 (local.get $p)) (local.get $hd))
                (f64.mul (f64.load offset=88 (local.get $p)) (local.get $hb)))))
            (f64.mul (f64.mul (f64.load offset=160 (local.get $p)) (f64.load offset=48 (local.get $p))) (local.get $he)))
            (f64.mul (f64.mul (f64.load offset=168 (local.get $p)) (f64.load offset=56 (local.get $p))) (local.get $hf)))))
          (local.set $r (call $tone (local.get $r) (local.get $p)
            (i32.add (local.get $p) (i32.const 256)) (i32.add (local.get $p) (i32.const 320))))
          (call $gain (local.get $l) (local.get $r) (local.get $p))
          (local.set $fast)
          (local.set $mean)
          (local.set $l (call $drive (local.get $l) (local.get $mean) (local.get $fast)
            (i32.add (local.get $p) (i32.const 304))))
          (local.set $r (call $drive (local.get $r) (local.get $mean) (local.get $fast)
            (i32.add (local.get $p) (i32.const 336))))
          ;; One maximum per stand. The host folds these into its meter window.
          (f64.store offset=408 (local.get $p) (f64.max (f64.load offset=408 (local.get $p))
            (f64.max (f64.abs (local.get $l)) (f64.abs (local.get $r)))))
          (local.set $left (f64.add (local.get $left)
            (f64.mul (local.get $l) (f64.load offset=136 (local.get $p)))))
          (local.set $right (f64.add (local.get $right)
            (f64.mul (local.get $r) (f64.load offset=136 (local.get $p)))))
          (local.set $sendL (f64.add (local.get $sendL)
            (f64.mul (local.get $l) (f64.load offset=96 (local.get $p)))))
          (local.set $sendR (f64.add (local.get $sendR)
            (f64.mul (local.get $r) (f64.load offset=96 (local.get $p)))))
        ))
        (local.set $p (i32.add (local.get $p) (i32.const 512)))
        (br_if $stand (i32.lt_u (local.get $p) (local.get $end))))
      ;; $i steps by four bytes per input frame. Doubling it indexes each
      ;; f64 output plane. Write the dry pair and the room sends separately
      ;; so a single room return can process all stands after this pass.
      (local.set $o (i32.shl (local.get $i) (i32.const 1)))
      (f64.store offset=3072 (local.get $o) (local.get $left))
      (f64.store offset=4096 (local.get $o) (local.get $right))
      (f64.store offset=5120 (local.get $o) (local.get $sendL))
      (f64.store offset=6144 (local.get $o) (local.get $sendR))
      (local.set $i (i32.add (local.get $i) (i32.const 4)))
      (br_if $sample (i32.lt_u (local.get $i) (i32.const 512))))))
