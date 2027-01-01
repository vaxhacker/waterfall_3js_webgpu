;; Dynamic EQ, one band's cascade, up to 128 frames per call. The detector
;; stays in dynamic-eq.ts so the manual and learned knees use the very same
;; Math.log10 and Math.expm1 as the reference. Here we turn that movement in
;; dB into a filter at *each sample*. A slower control rate changes the sound.
;;
;; Two ears share a curve, each keeps its own past.
;; When the last note falls, the quiet poles ring last.
;;
;; Byte offsets in private scratch. A worklet scope lends this instance to
;; one synchronous call at a time. No imports, callbacks or growing memory.
;; All values are binary64, with the same operation order as dynamicKernel.
;;     0  up to 128 detector movements, before Scale
;;  1024  left or single lane, in place        2048  right, in place
;;  3072  final gain, scale, instantaneous dB
;;  3200  4 pairs of delay registers per section, up to 8 sections
;;  3840  terms at rest   4224  terms now   (5 doubles per section each)
;;  4608  9 working coefficients per section, up to byte 5184
;;  8192  241 rows at 0.25 dB steps, up to 40 doubles per row, end 85312
(module
  (memory (export "memory") 2 2)

  ;; One-sided cubic interpolation. The two halves meet at unity, but an
  ;; adaptive bell can have different slopes on either side. Stay within
  ;; the two bracketing values to keep both poles and inverse poles stable.
  (func $look (param $out i32) (param $stride i32) (param $db f64)
    (local $u f64) (local $t f64) (local $one f64) (local $two f64) (local $three f64)
    (local $index i32) (local $start i32) (local $origin i32)
    (local $p i32) (local $q i32) (local $end i32)
    (local $a v128) (local $b v128) (local $c v128) (local $d v128)
    (local $v v128) (local $lo v128) (local $hi v128)
    (local.set $u (f64.mul (f64.add (local.get $db) (f64.const 30)) (f64.const 4)))
    (local.set $index (i32.trunc_f64_u (local.get $u)))
    (if (i32.eq (local.get $index) (i32.const 240)) (then (local.set $index (i32.const 239))))
    (local.set $origin (select (i32.const 0) (i32.const 120) (i32.lt_u (local.get $index) (i32.const 120))))
    (local.set $start (i32.sub (local.get $index) (i32.const 1)))
    (if (i32.lt_s (local.get $start) (local.get $origin)) (then (local.set $start (local.get $origin))))
    (if (i32.gt_u (local.get $start) (i32.add (local.get $origin) (i32.const 117)))
      (then (local.set $start (i32.add (local.get $origin) (i32.const 117)))))
    (local.set $t (f64.sub (local.get $u) (f64.convert_i32_u (local.get $start))))
    (local.set $one (f64.sub (local.get $t) (f64.const 1)))
    (local.set $two (f64.sub (local.get $t) (f64.const 2)))
    (local.set $three (f64.sub (local.get $t) (f64.const 3)))
    (local.set $a (f64x2.splat (f64.div (f64.mul (f64.mul (f64.neg (local.get $one)) (local.get $two)) (local.get $three)) (f64.const 6))))
    (local.set $b (f64x2.splat (f64.mul (f64.mul (f64.mul (local.get $t) (local.get $two)) (local.get $three)) (f64.const 0.5))))
    (local.set $c (f64x2.splat (f64.mul (f64.mul (f64.mul (f64.neg (local.get $t)) (local.get $one)) (local.get $three)) (f64.const 0.5))))
    (local.set $d (f64x2.splat (f64.div (f64.mul (f64.mul (local.get $t) (local.get $one)) (local.get $two)) (f64.const 6))))
    (local.set $p (i32.mul (local.get $start) (local.get $stride)))
    (local.set $q (i32.mul (local.get $index) (local.get $stride)))
    (local.set $end (i32.add (local.get $out) (local.get $stride)))
    ;; Here the lanes are adjacent coefficients. For an odd stride the
    ;; high half of the final pair lands in unused padding and is ignored.
    ;; All designed terms are positive finite values, so pmin/pmax have
    ;; the same ordering as min/max without NaN or signed-zero fixups.
    (loop $pairs
      (local.set $v (f64x2.mul (local.get $a) (v128.load offset=8192 (local.get $p))))
      (local.set $v (f64x2.add (local.get $v)
        (f64x2.mul (local.get $b) (v128.load offset=8192 (i32.add (local.get $p) (local.get $stride))))))
      (local.set $v (f64x2.add (local.get $v)
        (f64x2.mul (local.get $c) (v128.load offset=8192 (i32.add (local.get $p) (i32.mul (local.get $stride) (i32.const 2)))))))
      (local.set $v (f64x2.add (local.get $v)
        (f64x2.mul (local.get $d) (v128.load offset=8192 (i32.add (local.get $p) (i32.mul (local.get $stride) (i32.const 3)))))))
      (local.set $lo (v128.load offset=8192 (local.get $q)))
      (local.set $hi (v128.load offset=8192 (i32.add (local.get $q) (local.get $stride))))
      (v128.store (local.get $out)
        (f64x2.pmax (f64x2.pmin (local.get $lo) (local.get $hi))
          (f64x2.pmin (f64x2.pmax (local.get $lo) (local.get $hi)) (local.get $v))))
      (local.set $p (i32.add (local.get $p) (i32.const 16)))
      (local.set $q (i32.add (local.get $q) (i32.const 16)))
      (br_if $pairs (i32.lt_u (local.tee $out (i32.add (local.get $out) (i32.const 16))) (local.get $end)))))

  ;; The still path already plays the reference EQ. Divide it out here:
  ;; move the zeros from rest to now, then the poles from rest to now.
  ;; Each half is one trapezoidal filter. Cache the coefficients for a
  ;; stationary gain, including a band below threshold with a ringing tail.
  (func $tune (param $stride i32)
    (local $j i32) (local $k i32) (local $g f64) (local $d f64) (local $ratio f64) (local $top f64)
    (loop $sections
      (local.set $g (f64.load offset=3856 (local.get $j)))
      (local.set $d (f64.load offset=3864 (local.get $j)))
      (local.set $ratio (f64.div (f64.load offset=4240 (local.get $j)) (local.get $g)))
      (local.set $top (f64.div (f64.load offset=4256 (local.get $j)) (f64.load offset=3872 (local.get $j))))
      (f64.store offset=4608 (local.get $k) (local.get $g))
      (f64.store offset=4616 (local.get $k) (f64.div (f64.const 1)
        (f64.add (f64.const 1) (f64.mul (local.get $g) (f64.add (local.get $g) (local.get $d))))))
      (f64.store offset=4624 (local.get $k) (local.get $top))
      (f64.store offset=4632 (local.get $k) (f64.mul (local.get $top)
        (f64.sub (f64.mul (f64.load offset=4248 (local.get $j)) (local.get $ratio)) (local.get $d))))
      (f64.store offset=4640 (local.get $k) (f64.mul (local.get $top)
        (f64.sub (f64.mul (local.get $ratio) (local.get $ratio)) (f64.const 1))))
      (local.set $g (f64.load offset=4224 (local.get $j)))
      (local.set $d (f64.load offset=4232 (local.get $j)))
      (local.set $ratio (f64.div (f64.load offset=3840 (local.get $j)) (local.get $g)))
      (f64.store offset=4648 (local.get $k) (local.get $g))
      (f64.store offset=4656 (local.get $k) (f64.div (f64.const 1)
        (f64.add (f64.const 1) (f64.mul (local.get $g) (f64.add (local.get $g) (local.get $d))))))
      (f64.store offset=4664 (local.get $k)
        (f64.sub (f64.mul (f64.load offset=3848 (local.get $j)) (local.get $ratio)) (local.get $d)))
      (f64.store offset=4672 (local.get $k) (f64.sub (f64.mul (local.get $ratio) (local.get $ratio)) (f64.const 1)))
      (local.set $k (i32.add (local.get $k) (i32.const 72)))
      (br_if $sections (i32.lt_u (local.tee $j (i32.add (local.get $j) (i32.const 40))) (local.get $stride)))))

  ;; A call is one block, including any short final block. At the first
  ;; sample both curves must be reloaded even if neither dial has moved,
  ;; because the previous call could belong to a different band or song.
  (func (export "run") (param $frames i32) (param $sections i32)
    (param $gain f64) (param $scale f64) (param $toGain f64) (param $toScale f64)
    (param $glide f64) (param $low f64) (param $high f64)
    (local $stride i32) (local $end i32) (local $n i32) (local $j i32) (local $k i32)
    (local $db f64) (local $now f64) (local $rest f64)
    (local $x v128) (local $a v128) (local $b v128) (local $g v128) (local $mid v128) (local $bottom v128)
    (local.set $stride (i32.mul (local.get $sections) (i32.const 40)))
    (local.set $end (i32.mul (local.get $sections) (i32.const 64)))
    (local.set $rest (f64.const nan))
    (local.set $db (f64.const nan))
    (loop $samples
      (local.set $gain (f64.add (local.get $gain) (f64.mul (local.get $glide) (f64.sub (local.get $toGain) (local.get $gain)))))
      (local.set $scale (f64.add (local.get $scale) (f64.mul (local.get $glide) (f64.sub (local.get $toScale) (local.get $scale)))))
      (local.set $now (f64.add (local.get $gain) (f64.mul (f64.load (local.get $n)) (local.get $scale))))
      (if (i32.or (f64.ne (local.get $gain) (local.get $rest)) (f64.ne (local.get $db) (local.get $now)))
        (then
          (if (f64.ne (local.get $gain) (local.get $rest))
            (then
              (local.set $rest (local.get $gain))
              (call $look (i32.const 3840) (local.get $stride)
                (f64.max (local.get $low) (f64.min (local.get $high) (local.get $gain))))))
          (local.set $db (local.get $now))
          (call $look (i32.const 4224) (local.get $stride)
            (f64.max (local.get $low) (f64.min (local.get $high) (local.get $now))))
          (call $tune (local.get $stride))))

      ;; Now each SIMD lane is an ear. Never vectorize across time: the
      ;; previous sample's energy belongs in the next pair of integrators.
      ;; A mono lane ignores the second ear. No horizontal sums or FMA.
      (local.set $x (v128.load64_lane offset=2048 1 (local.get $n) (v128.load64_zero offset=1024 (local.get $n))))
      (local.set $j (i32.const 0))
      (local.set $k (i32.const 0))
      (loop $cascade
        (local.set $a (v128.load offset=3200 (local.get $j)))
        (local.set $b (v128.load offset=3216 (local.get $j)))
        (local.set $g (v128.load64_splat offset=4608 (local.get $k)))
        (local.set $mid (f64x2.mul (f64x2.add (local.get $a) (f64x2.mul (local.get $g) (f64x2.sub (local.get $x) (local.get $b))))
          (v128.load64_splat offset=4616 (local.get $k))))
        (local.set $bottom (f64x2.add (local.get $b) (f64x2.mul (local.get $g) (local.get $mid))))
        (v128.store offset=3200 (local.get $j) (f64x2.sub (f64x2.add (local.get $mid) (local.get $mid)) (local.get $a)))
        (v128.store offset=3216 (local.get $j) (f64x2.sub (f64x2.add (local.get $bottom) (local.get $bottom)) (local.get $b)))
        (local.set $x (f64x2.add
          (f64x2.add (f64x2.mul (v128.load64_splat offset=4624 (local.get $k)) (local.get $x))
            (f64x2.mul (v128.load64_splat offset=4632 (local.get $k)) (local.get $mid)))
          (f64x2.mul (v128.load64_splat offset=4640 (local.get $k)) (local.get $bottom))))

        (local.set $a (v128.load offset=3232 (local.get $j)))
        (local.set $b (v128.load offset=3248 (local.get $j)))
        (local.set $g (v128.load64_splat offset=4648 (local.get $k)))
        (local.set $mid (f64x2.mul (f64x2.add (local.get $a) (f64x2.mul (local.get $g) (f64x2.sub (local.get $x) (local.get $b))))
          (v128.load64_splat offset=4656 (local.get $k))))
        (local.set $bottom (f64x2.add (local.get $b) (f64x2.mul (local.get $g) (local.get $mid))))
        (v128.store offset=3232 (local.get $j) (f64x2.sub (f64x2.add (local.get $mid) (local.get $mid)) (local.get $a)))
        (v128.store offset=3248 (local.get $j) (f64x2.sub (f64x2.add (local.get $bottom) (local.get $bottom)) (local.get $b)))
        (local.set $x (f64x2.add (local.get $x)
          (f64x2.add (f64x2.mul (v128.load64_splat offset=4664 (local.get $k)) (local.get $mid))
            (f64x2.mul (v128.load64_splat offset=4672 (local.get $k)) (local.get $bottom)))))
        (local.set $k (i32.add (local.get $k) (i32.const 72)))
        (br_if $cascade (i32.lt_u (local.tee $j (i32.add (local.get $j) (i32.const 64))) (local.get $end))))
      (v128.store64_lane offset=1024 0 (local.get $n) (local.get $x))
      (v128.store64_lane offset=2048 1 (local.get $n) (local.get $x))
      (br_if $samples (i32.lt_u (local.tee $n (i32.add (local.get $n) (i32.const 8))) (i32.mul (local.get $frames) (i32.const 8)))))
    (f64.store (i32.const 3072) (local.get $gain))
    (f64.store (i32.const 3080) (local.get $scale))
    (f64.store (i32.const 3088) (local.get $db)))
)
