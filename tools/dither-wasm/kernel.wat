(module
  ;; Fixed storage. One 64K-frame f32 channel at 0, interleaved PCM at 0x40000,
  ;; two four-double channel checkpoints at 0xa0000. No imports or memory growth.
  (memory (export "memory") 11 11)
  ;; Two draws per channel, four per frame. Hash at the absolute draw index,
  ;; salting inside the mixer so different seeds do not merely shift the stream.
  (func $uniform (param $x i32) (param $seed i32) (result f64)
    (local.set $x (i32.mul (i32.add (local.get $x) (i32.const 1)) (i32.const 0x9e3779b1)))
    (local.set $x (i32.xor (local.get $x) (local.get $seed)))
    (local.set $x (i32.mul (i32.xor (local.get $x) (i32.shr_u (local.get $x) (i32.const 16))) (i32.const 0x7feb352d)))
    (local.set $x (i32.mul (i32.xor (local.get $x) (i32.shr_u (local.get $x) (i32.const 15))) (i32.const 0x846ca68b)))
    (f64.mul (f64.const 0x1p-32) (f64.convert_i32_u
      (i32.xor (local.get $x) (i32.shr_u (local.get $x) (i32.const 16))))))
  ;; Keep exact Math.round tie behavior, even just below +0.5.
  (func $round (param $x f64) (result f64) (local $lo f64)
    (local.set $lo (f64.floor (local.get $x)))
    (f64.add (local.get $lo)
      (f64.convert_i32_u (f64.ge (f64.sub (local.get $x) (local.get $lo)) (f64.const 0.5)))))
  ;; See README for the ABI. $top is 2^(precision-1), $shift is the PCM padding.
  ;; Method 0 is triangular, 1 rectangular, 2 round, 3 truncate toward zero.
  ;; Return a mask of source over, output present, L/R present, black and rail hit.
  (func (export "channel")
    (param $n i32) (param $ch i32) (param $stride i32) (param $full f64) (param $ix i32)
    (param $top f64) (param $shift i32) (param $mode i32) (param $a f64) (param $b f64)
    (param $color f64) (param $gain f64) (param $hold i32) (param $seed i32) (result i32)
    (local $src i32) (local $dst i32) (local $p i32) (local $flags i32) (local $code i32)
    (local $x f64) (local $u f64) (local $t f64) (local $d f64) (local $w f64) (local $q f64)
    (local $e1 f64) (local $e2 f64) (local $last f64) (local $zeros i32) (local $bad i32)
    (if (i32.eqz (local.get $n)) (then (return (i32.const 0))))
    (local.set $dst (i32.add (i32.const 0x40000) (i32.shr_u (i32.mul (local.get $ch) (local.get $stride)) (i32.const 1))))
    (local.set $p (i32.add (i32.const 0xa0000) (i32.shl (local.get $ch) (i32.const 5))))
    ;; Load the last acknowledged errors and triangle, plus silence in frames.
    ;; Incoming and outgoing state belong to this side only.
    (local.set $e1 (f64.load (local.get $p)))
    (local.set $e2 (f64.load offset=8 (local.get $p)))
    (local.set $last (f64.load offset=16 (local.get $p)))
    (local.set $zeros (i32.trunc_f64_s (f64.load offset=24 (local.get $p))))
    (loop $frame
      (local.set $x (f64.div (f64.promote_f32 (f32.load (local.get $src))) (local.get $full)))
      (local.set $bad (i32.eqz (f64.lt (f64.abs (local.get $x)) (f64.const inf))))
      (if (local.get $bad) (then (local.set $x (f64.const 0))))
      (if (f64.eq (local.get $x) (f64.const 0))
        (then (local.set $zeros (i32.add (local.get $zeros) (i32.const 1))))
        (else
          (local.set $zeros (i32.const 0))
          (local.set $flags (i32.or (local.get $flags) (i32.shl (i32.const 4) (local.get $ch))))))
      (if (i32.or (local.get $bad) (i32.and (i32.ge_s (local.get $hold) (i32.const 0))
            (i32.gt_s (local.get $zeros) (local.get $hold))))
        (then
          (local.set $code (i32.const 0))
          (local.set $e1 (f64.const 0)) (local.set $e2 (f64.const 0)) (local.set $last (f64.const 0))
          (local.set $flags (i32.or (local.get $flags) (i32.const 16))))
        (else
          (local.set $flags (i32.or (local.get $flags) (f64.gt (f64.abs (local.get $x)) (f64.const 1))))
          (local.set $d (f64.const 0))
          (if (i32.lt_u (local.get $mode) (i32.const 2))
            (then
              (local.set $u (call $uniform (local.get $ix) (local.get $seed)))
              (if (i32.eqz (local.get $mode))
                (then
                  (local.set $t (f64.sub (local.get $u) (call $uniform (i32.add (local.get $ix) (i32.const 1)) (local.get $seed))))
                  (local.set $d (f64.mul (local.get $gain)
                    (f64.add (local.get $t) (f64.mul (local.get $color) (local.get $last)))))
                  (local.set $last (local.get $t)))
                (else (local.set $d (f64.sub (local.get $u) (f64.const 0.5)))))))
          ;; w is the pre-dither input to the quantizer, in output steps. Feed
          ;; back q - w so the transfer shapes both the dither and rounding error.
          (local.set $w (f64.add
            (f64.sub (f64.mul (local.get $x) (local.get $top)) (f64.mul (local.get $a) (local.get $e1)))
            (f64.mul (local.get $b) (local.get $e2))))
          (local.set $q (if (result f64) (i32.eq (local.get $mode) (i32.const 3))
            (then (f64.trunc (local.get $w))) (else (call $round (f64.add (local.get $w) (local.get $d))))))
          (if (i32.or (f64.lt (local.get $q) (f64.neg (local.get $top))) (f64.ge (local.get $q) (local.get $top)))
            (then
              ;; Clamp in double precision before converting to an integer.
              ;; Clear the history so a rail hit cannot ring into the next sample.
              (local.set $flags (i32.or (local.get $flags) (i32.const 32)))
              (local.set $q (f64.max (f64.neg (local.get $top))
                (f64.min (local.get $q) (f64.sub (local.get $top) (f64.const 1)))))
              (local.set $e1 (f64.const 0)) (local.set $e2 (f64.const 0)) (local.set $last (f64.const 0)))
            (else
              (local.set $e2 (local.get $e1))
              (local.set $e1 (f64.sub (local.get $q) (local.get $w)))))
          (local.set $code (i32.shl (i32.trunc_f64_s (local.get $q)) (local.get $shift)))
          (if (local.get $code) (then (local.set $flags (i32.or (local.get $flags) (i32.const 2)))))))
      (i32.store16 align=1 (local.get $dst) (local.get $code))
      (if (i32.eq (local.get $stride) (i32.const 6))
        (then (i32.store8 offset=2 (local.get $dst) (i32.shr_u (local.get $code) (i32.const 16)))))
      (local.set $src (i32.add (local.get $src) (i32.const 4)))
      (local.set $dst (i32.add (local.get $dst) (local.get $stride)))
      (local.set $ix (i32.add (local.get $ix) (i32.const 4)))
      (br_if $frame (i32.ne (local.tee $n (i32.sub (local.get $n) (i32.const 1))) (i32.const 0))))
    (f64.store (local.get $p) (local.get $e1))
    (f64.store offset=8 (local.get $p) (local.get $e2))
    (f64.store offset=16 (local.get $p) (local.get $last))
    (f64.store offset=24 (local.get $p) (f64.convert_i32_u (local.get $zeros)))
    (local.get $flags)))
