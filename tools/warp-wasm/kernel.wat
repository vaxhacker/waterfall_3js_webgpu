;; One Wave and DRUMWELT search both channels for a common splice position.
;; Two candidate positions travel together. Keep the probes and additions
;; in JS order inside each lane so a tie always chooses the same grain.
;;
;; A fixed page holds two planes of 4096 f32 source frames at 0 and 16384,
;; 48 reference probes at 32768 (offset, left, right and stereo power, f64),
;; and up to 512 pairs of f64 scores at 34304. All addresses count bytes.
;; Two grains pass like boats in mist.
;; Both shores hear the same small seam.
(module
  (memory (export "memory") 1 1)

  ;; warp-simd.ts copies the trim in playback order, even for reverse audio.
  ;; $base is the first copied frame in that coordinate system. $start and
  ;; $stride count frames, so subtract $base only after flooring each probe.
  ;; The host bounds the last probe within the copy and supplies whole pairs.
  ;; Both loops run at least once. The reader handles an odd final candidate
  ;; and keeps the scalar path for unsupported windows or unavailable SIMD.
  (func (export "score") (param $start f64) (param $stride f64)
      (param $base i32) (param $probes i32) (param $pairs i32)
    (local $a f64) (local $b f64) (local $probe i32) (local $end i32)
    (local $out i32) (local $x i32) (local $y i32)
    (local $u v128) (local $v v128) (local $dl v128) (local $dr v128)
    (local $error v128) (local $power v128) (local $score v128)
    (local.set $end (i32.shl (local.get $probes) (i32.const 5)))
    (local.set $a (local.get $start))
    (loop $pair
      (local.set $b (f64.add (local.get $a) (local.get $stride)))
      (local.set $probe (i32.const 0))
      (local.set $error (v128.const i32x4 0 0 0 0))
      (local.set $power (v128.const i32x4 0 0 0 0))
      (loop $point
        ;; Preserve floor(pos + i * step) even near a fractional trim edge.
        ;; The host supplies non-negative recording coordinates.
        (local.set $x (i32.shl (i32.sub
          (i32.trunc_f64_u (f64.add (local.get $a) (f64.load offset=32768 (local.get $probe))))
          (local.get $base)) (i32.const 2)))
        (local.set $y (i32.shl (i32.sub
          (i32.trunc_f64_u (f64.add (local.get $b) (f64.load offset=32768 (local.get $probe))))
          (local.get $base)) (i32.const 2)))
        ;; Lanes 0 and 1 follow positions a and b. Gather their left samples
        ;; into u and right samples into v. Promoting before subtraction keeps
        ;; the reference and both candidates at JavaScript Number precision.
        (local.set $u (f64x2.promote_low_f32x4
          (v128.load32_lane 1 (local.get $y) (v128.load32_zero (local.get $x)))))
        (local.set $v (f64x2.promote_low_f32x4
          (v128.load32_lane offset=16384 1 (local.get $y) (v128.load32_zero offset=16384 (local.get $x)))))
        (local.set $dl (f64x2.sub (v128.load64_splat offset=32776 (local.get $probe)) (local.get $u)))
        (local.set $dr (f64x2.sub (v128.load64_splat offset=32784 (local.get $probe)) (local.get $v)))
        ;; Normalize the squared stereo mismatch by the combined energy of
        ;; both windows. Accumulate across probes before dividing so a nearly
        ;; silent point cannot outweigh the transient that determines the cut.
        (local.set $error (f64x2.add (local.get $error)
          (f64x2.add (f64x2.mul (local.get $dl) (local.get $dl))
                     (f64x2.mul (local.get $dr) (local.get $dr)))))
        (local.set $power (f64x2.add (local.get $power)
          (f64x2.add (f64x2.add (v128.load64_splat offset=32792 (local.get $probe))
                                (f64x2.mul (local.get $u) (local.get $u)))
                     (f64x2.mul (local.get $v) (local.get $v)))))
        (br_if $point (i32.lt_u
          (local.tee $probe (i32.add (local.get $probe) (i32.const 32))) (local.get $end))))
      ;; Splice differences use a small denominator bias. The pitch search
      ;; instead rejects quiet pairs to keep the prior pitch in silence.
      (if (i32.eq (local.get $probes) (i32.const 16))
        (then (local.set $score (f64x2.div (local.get $error)
          (f64x2.add (local.get $power) (v128.const f64x2 1e-12 1e-12)))))
        (else (local.set $score (v128.bitselect (v128.const f64x2 1 1)
          (f64x2.div (local.get $error) (local.get $power))
          (f64x2.lt (local.get $power) (v128.const f64x2 1e-8 1e-8))))))
      (v128.store offset=34304 (local.get $out) (local.get $score))
      (local.set $out (i32.add (local.get $out) (i32.const 16)))
      (local.set $a (f64.add (local.get $b) (local.get $stride)))
      (br_if $pair (local.tee $pairs (i32.sub (local.get $pairs) (i32.const 1))))))
)
