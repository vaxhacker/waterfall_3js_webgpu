(module
  ;; Four stereo transposed direct form II sections. One f64x2 vector
  ;; holds the two ears at the same instant. Frames are sequential.
  ;;
  ;; One instance per stereo cascade. The host owns 0..319 (coefficients)
  ;; and 512..4607 (planar inputs). The kernel updates 320..447 (delays)
  ;; and 4608..8703 (planar outputs). 448..511 is slack. Pairs are L,R.
  ;; Fix one page at setup so all host views survive for the whole run.
  (memory (export "memory") 1 1)
  (func (export "process") (param $n i32) (result i32)
    (local $p i32) (local $end i32)
    (local $x v128) (local $y v128) (local $ok v128)
    (local $b0_0 v128)
    (local $b1_0 v128)
    (local $b2_0 v128)
    (local $a1_0 v128)
    (local $a2_0 v128)
    (local $z1_0 v128)
    (local $z2_0 v128)
    (local $b0_1 v128)
    (local $b1_1 v128)
    (local $b2_1 v128)
    (local $a1_1 v128)
    (local $a2_1 v128)
    (local $z1_1 v128)
    (local $z2_1 v128)
    (local $b0_2 v128)
    (local $b1_2 v128)
    (local $b2_2 v128)
    (local $a1_2 v128)
    (local $a2_2 v128)
    (local $z1_2 v128)
    (local $z2_2 v128)
    (local $b0_3 v128)
    (local $b1_3 v128)
    (local $b2_3 v128)
    (local $a1_3 v128)
    (local $a2_3 v128)
    (local $z1_3 v128)
    (local $z2_3 v128)

    ;; Unsigned count also catches negative i32. Check before any writes.
    ;; Return status 1 for invalid length, 0 for success including empty.
    (if (i32.gt_u (local.get $n) (i32.const 256)) (then (return (i32.const 1))))
    (if (i32.eqz (local.get $n)) (then (return (i32.const 0))))
    (local.set $p (i32.const 512))
    (local.set $end (i32.add (local.get $p) (i32.shl (local.get $n) (i32.const 3))))
    ;; Load coefficients and both filter delays once per block.
    (local.set $b0_0 (v128.load (i32.const 0)))
    (local.set $b1_0 (v128.load (i32.const 16)))
    (local.set $b2_0 (v128.load (i32.const 32)))
    (local.set $a1_0 (v128.load (i32.const 48)))
    (local.set $a2_0 (v128.load (i32.const 64)))
    (local.set $z1_0 (v128.load (i32.const 320)))
    (local.set $z2_0 (v128.load (i32.const 336)))
    (local.set $b0_1 (v128.load (i32.const 80)))
    (local.set $b1_1 (v128.load (i32.const 96)))
    (local.set $b2_1 (v128.load (i32.const 112)))
    (local.set $a1_1 (v128.load (i32.const 128)))
    (local.set $a2_1 (v128.load (i32.const 144)))
    (local.set $z1_1 (v128.load (i32.const 352)))
    (local.set $z2_1 (v128.load (i32.const 368)))
    (local.set $b0_2 (v128.load (i32.const 160)))
    (local.set $b1_2 (v128.load (i32.const 176)))
    (local.set $b2_2 (v128.load (i32.const 192)))
    (local.set $a1_2 (v128.load (i32.const 208)))
    (local.set $a2_2 (v128.load (i32.const 224)))
    (local.set $z1_2 (v128.load (i32.const 384)))
    (local.set $z2_2 (v128.load (i32.const 400)))
    (local.set $b0_3 (v128.load (i32.const 240)))
    (local.set $b1_3 (v128.load (i32.const 256)))
    (local.set $b2_3 (v128.load (i32.const 272)))
    (local.set $a1_3 (v128.load (i32.const 288)))
    (local.set $a2_3 (v128.load (i32.const 304)))
    (local.set $z1_3 (v128.load (i32.const 416)))
    (local.set $z2_3 (v128.load (i32.const 432)))

    (loop $frames
      ;; One frame per step even for odd counts. Each load/store touches
      ;; only eight bytes in its plane. No speculative read at the tail.
      (local.set $x (v128.load64_lane offset=2048 1 (local.get $p)
        (v128.load64_zero (local.get $p))))

      ;; Band 0. Keep both products separate and add the old z2 last.
      (local.set $y (f64x2.add
        (f64x2.mul (local.get $b0_0) (local.get $x)) (local.get $z1_0)))
      (local.set $z1_0 (f64x2.add (f64x2.sub
        (f64x2.mul (local.get $b1_0) (local.get $x))
        (f64x2.mul (local.get $a1_0) (local.get $y))) (local.get $z2_0)))
      (local.set $z2_0 (f64x2.sub
        (f64x2.mul (local.get $b2_0) (local.get $x))
        (f64x2.mul (local.get $a2_0) (local.get $y))))
      ;; Abs(y) < inf excludes both infinities and NaN. Clear to +0 by
      ;; masking bits, since multiplying a NaN by zero leaves a NaN.
      (local.set $ok (f64x2.lt (f64x2.abs (local.get $y)) (v128.const f64x2 inf inf)))
      (if (i32.eqz (i64x2.all_true (local.get $ok)))
        (then
          (local.set $z1_0 (v128.and (local.get $z1_0) (local.get $ok)))
          (local.set $z2_0 (v128.and (local.get $z2_0) (local.get $ok)))
          (local.set $y (v128.and (local.get $y) (local.get $ok)))))
      (local.set $x (local.get $y))

      ;; Band 1. Keep both products separate and add the old z2 last.
      (local.set $y (f64x2.add
        (f64x2.mul (local.get $b0_1) (local.get $x)) (local.get $z1_1)))
      (local.set $z1_1 (f64x2.add (f64x2.sub
        (f64x2.mul (local.get $b1_1) (local.get $x))
        (f64x2.mul (local.get $a1_1) (local.get $y))) (local.get $z2_1)))
      (local.set $z2_1 (f64x2.sub
        (f64x2.mul (local.get $b2_1) (local.get $x))
        (f64x2.mul (local.get $a2_1) (local.get $y))))
      ;; Abs(y) < inf excludes both infinities and NaN. Clear to +0 by
      ;; masking bits, since multiplying a NaN by zero leaves a NaN.
      (local.set $ok (f64x2.lt (f64x2.abs (local.get $y)) (v128.const f64x2 inf inf)))
      (if (i32.eqz (i64x2.all_true (local.get $ok)))
        (then
          (local.set $z1_1 (v128.and (local.get $z1_1) (local.get $ok)))
          (local.set $z2_1 (v128.and (local.get $z2_1) (local.get $ok)))
          (local.set $y (v128.and (local.get $y) (local.get $ok)))))
      (local.set $x (local.get $y))

      ;; Band 2. Keep both products separate and add the old z2 last.
      (local.set $y (f64x2.add
        (f64x2.mul (local.get $b0_2) (local.get $x)) (local.get $z1_2)))
      (local.set $z1_2 (f64x2.add (f64x2.sub
        (f64x2.mul (local.get $b1_2) (local.get $x))
        (f64x2.mul (local.get $a1_2) (local.get $y))) (local.get $z2_2)))
      (local.set $z2_2 (f64x2.sub
        (f64x2.mul (local.get $b2_2) (local.get $x))
        (f64x2.mul (local.get $a2_2) (local.get $y))))
      ;; Abs(y) < inf excludes both infinities and NaN. Clear to +0 by
      ;; masking bits, since multiplying a NaN by zero leaves a NaN.
      (local.set $ok (f64x2.lt (f64x2.abs (local.get $y)) (v128.const f64x2 inf inf)))
      (if (i32.eqz (i64x2.all_true (local.get $ok)))
        (then
          (local.set $z1_2 (v128.and (local.get $z1_2) (local.get $ok)))
          (local.set $z2_2 (v128.and (local.get $z2_2) (local.get $ok)))
          (local.set $y (v128.and (local.get $y) (local.get $ok)))))
      (local.set $x (local.get $y))

      ;; Band 3. Keep both products separate and add the old z2 last.
      (local.set $y (f64x2.add
        (f64x2.mul (local.get $b0_3) (local.get $x)) (local.get $z1_3)))
      (local.set $z1_3 (f64x2.add (f64x2.sub
        (f64x2.mul (local.get $b1_3) (local.get $x))
        (f64x2.mul (local.get $a1_3) (local.get $y))) (local.get $z2_3)))
      (local.set $z2_3 (f64x2.sub
        (f64x2.mul (local.get $b2_3) (local.get $x))
        (f64x2.mul (local.get $a2_3) (local.get $y))))
      ;; Abs(y) < inf excludes both infinities and NaN. Clear to +0 by
      ;; masking bits, since multiplying a NaN by zero leaves a NaN.
      (local.set $ok (f64x2.lt (f64x2.abs (local.get $y)) (v128.const f64x2 inf inf)))
      (if (i32.eqz (i64x2.all_true (local.get $ok)))
        (then
          (local.set $z1_3 (v128.and (local.get $z1_3) (local.get $ok)))
          (local.set $z2_3 (v128.and (local.get $z2_3) (local.get $ok)))
          (local.set $y (v128.and (local.get $y) (local.get $ok)))))
      (local.set $x (local.get $y))
      (v128.store64_lane offset=4096 0 (local.get $p) (local.get $x))
      (v128.store64_lane offset=6144 1 (local.get $p) (local.get $x))
      (local.set $p (i32.add (local.get $p) (i32.const 8)))
      (br_if $frames (i32.lt_u (local.get $p) (local.get $end))))
    ;; Carry only the two delays per section across calls. No growth,
    ;; imports, callbacks, allocation, relaxed SIMD or host math helpers.
    (v128.store (i32.const 320) (local.get $z1_0))
    (v128.store (i32.const 336) (local.get $z2_0))
    (v128.store (i32.const 352) (local.get $z1_1))
    (v128.store (i32.const 368) (local.get $z2_1))
    (v128.store (i32.const 384) (local.get $z1_2))
    (v128.store (i32.const 400) (local.get $z2_2))
    (v128.store (i32.const 416) (local.get $z1_3))
    (v128.store (i32.const 432) (local.get $z2_3))
    (i32.const 0)))
