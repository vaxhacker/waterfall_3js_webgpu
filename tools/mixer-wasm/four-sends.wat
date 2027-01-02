;; Lab only. 48k stereo × 128, fixed planar f32 strips 0..6. Inputs are
;; post-fader. 4,5,6 become reverb, parallel, dry at the same sample index.
;; 7168..7359 holds [value A,B, middle A,B, target A,B] f64 per source.
;; One render quantum per synchronous call, private memory per deck. No
;; imports, allocation, memory growth, locks, shared memory or message hop.
;; Only the controlled harness passes a compiled SIMD module. Without it
;; TapeProcessor keeps the native FourEngine.sends and these views are absent.
;; The host rebinds all seven stereo pairs on tape load. Aliasing those
;; views across decks or continuing after a failed load is invalid.
(module
 (memory (export "memory") 1 1)
 ;; $out is a byte offset to a left sample. Its right sample is exactly
 ;; 128 floats later. Promote both to double, add this track, then round
 ;; once to f32 *before* adding the next track, like Float32Array += in JS.
 ;; Summing four tracks in double and storing once would change the sound.
 ;; No clipping here: downstream strips and master still own saturation.
 (func $sum (param $out i32) (param $lr v128)
   (local $old v128) (local $new v128)
   (local.set $old (v128.load32_lane offset=512 1 (local.get $out) (v128.load32_zero (local.get $out))))
   (local.set $new (f32x4.demote_f64x2_zero (f64x2.add (f64x2.promote_low_f32x4 (local.get $old)) (local.get $lr))))
   (v128.store32_lane 0 (local.get $out) (local.get $new))
   (v128.store32_lane offset=512 1 (local.get $out) (local.get $new)))
 ;; For a settled strip, neighbouring samples of one plane share both
 ;; gains. Keep the exact f64 multiply/add and per-track f32 rounding.
 (func $adjacent (param $out i32) (param $pair v128)
   (v128.store64_lane 0 (local.get $out)
     (f32x4.demote_f64x2_zero
       (f64x2.add (f64x2.promote_low_f32x4 (v128.load64_zero (local.get $out))) (local.get $pair)))))
 (func $mix (export "mix") (param $coef f64)
   (local $i i32) (local $s i32) (local $o i32)
   (local $a v128) (local $b v128) (local $x v128)
   (local $v v128) (local $m v128) (local $t v128) (local $k v128) (local $snap v128)
   (local.set $k (f64x2.splat (local.get $coef)))
   ;; Each call owns all 3072 output bytes. Clear only the three outgoing
   ;; stereo pairs. Source strips 0..3 and glide state must survive.
   (memory.fill (i32.const 4096) (i32.const 0) (i32.const 3072))
   (loop $strip
    (local.set $v (v128.load offset=7168 (local.get $s)))
    (local.set $m (v128.load offset=7184 (local.get $s)))
    (local.set $t (v128.load offset=7200 (local.get $s)))
    (local.set $o (i32.const 4096))
    (block $finish
     ;; A reversal can pass the target with the middle stage still
     ;; moving. Compare both stages of both sends before skipping work.
     (if (i64x2.all_true (v128.and
           (f64x2.eq (local.get $v) (local.get $t))
           (f64x2.eq (local.get $m) (local.get $t))))
      (then
       ;; Like Glide.next(), use the target (including its signed zero)
       ;; and leave the stored stages alone. L then R, 256 samples total.
       (local.set $a (f64x2.splat (f64x2.extract_lane 0 (local.get $t))))
       (local.set $b (f64x2.splat (f64x2.extract_lane 1 (local.get $t))))
       (loop $steady
        (local.set $x (f64x2.promote_low_f32x4 (v128.load64_zero (local.get $i))))
        (call $adjacent (local.get $o) (f64x2.mul (local.get $a) (local.get $x)))
        (call $adjacent (i32.add (local.get $o) (i32.const 1024)) (f64x2.mul (local.get $b) (local.get $x)))
        (call $adjacent (i32.add (local.get $o) (i32.const 2048)) (local.get $x))
        (local.set $i (i32.add (local.get $i) (i32.const 8)))
        (local.set $o (i32.add (local.get $o) (i32.const 8)))
        (br_if $steady (i32.lt_u (local.get $o) (i32.const 5120))))
       (br $finish)))
    ;; One sample per iteration, not two successive samples. Initially
    ;; lane 0 tracks send A and lane 1 tracks B. Two cascaded exponential
    ;; stages use 1-exp(-1/(.002*48000)), preserving order on reversals.
    ;; Snap only when both residuals are tiny, even on a zero crossing.
    (loop $block
      (local.set $m (f64x2.add (local.get $m) (f64x2.mul (local.get $k) (f64x2.sub (local.get $t) (local.get $m)))))
      (local.set $v (f64x2.add (local.get $v) (f64x2.mul (local.get $k) (f64x2.sub (local.get $m) (local.get $v)))))
      (local.set $snap (v128.and
        (f64x2.lt (f64x2.abs (f64x2.sub (local.get $t) (local.get $v))) (v128.const f64x2 1e-7 1e-7))
        (f64x2.lt (f64x2.abs (f64x2.sub (local.get $t) (local.get $m))) (v128.const f64x2 1e-7 1e-7))))
      (local.set $v (v128.bitselect (local.get $t) (local.get $v) (local.get $snap)))
      (local.set $m (v128.bitselect (local.get $t) (local.get $m) (local.get $snap)))
      ;; Now the lanes are L and R, multiplied by the same per-send gain.
      ;; Advancing $i and $o by four bytes consumes 128 frames exactly,
      ;; ending before 4608. The final right dry store ends at byte 7167.
      (local.set $a (f64x2.splat (f64x2.extract_lane 0 (local.get $v))))
      (local.set $b (f64x2.splat (f64x2.extract_lane 1 (local.get $v))))
      (local.set $x (f64x2.promote_low_f32x4 (v128.load32_lane offset=512 1 (local.get $i) (v128.load32_zero (local.get $i)))))
      (call $sum (local.get $o) (f64x2.mul (local.get $a) (local.get $x)))
      (call $sum (i32.add (local.get $o) (i32.const 1024)) (f64x2.mul (local.get $b) (local.get $x)))
      (call $sum (i32.add (local.get $o) (i32.const 2048)) (local.get $x))
      (local.set $i (i32.add (local.get $i) (i32.const 4)))
      (local.set $o (i32.add (local.get $o) (i32.const 4)))
      (br_if $block (i32.lt_u (local.get $o) (i32.const 4608))))
    (v128.store offset=7168 (local.get $s) (local.get $v))
    (v128.store offset=7184 (local.get $s) (local.get $m))
    ;; The host copies both stages back. Targets stay read-only throughout.
    ;; Skip the right input plane, already consumed by the offset loads.
    (local.set $i (i32.add (local.get $i) (i32.const 512))))
    (local.set $s (i32.add (local.get $s) (i32.const 48)))
    (br_if $strip (i32.lt_u (local.get $i) (i32.const 4096)))))

 ;; Second candidate. Only bypass $mix if both stages of all eight
 ;; sends have settled. The host records which branch each block took.
 (func $settled (param $s i32) (result i32) (local $t v128)
   (local.set $t (v128.load offset=32 (local.get $s)))
   (i64x2.all_true (v128.and
     (f64x2.eq (v128.load (local.get $s)) (local.get $t))
     (f64x2.eq (v128.load offset=16 (local.get $s)) (local.get $t)))))
 (func $addPair (param $sum v128) (param $gain v128) (param $pair v128) (result v128)
   (f32x4.demote_f64x2_zero
     (f64x2.add (f64x2.promote_low_f32x4 (local.get $sum))
       (f64x2.mul (local.get $gain) (local.get $pair)))))
 (func (export "mixSteady") (param $coef f64) (result i32)
   (local $i i32) (local $raw v128) (local $x v128)
   (local $a v128) (local $b v128) (local $dry v128)
   (local $a0 v128) (local $a1 v128) (local $a2 v128) (local $a3 v128)
   (local $b0 v128) (local $b1 v128) (local $b2 v128) (local $b3 v128)
   (if (i32.eqz (i32.and
     (i32.and (call $settled (i32.const 7168)) (call $settled (i32.const 7216)))
     (i32.and (call $settled (i32.const 7264)) (call $settled (i32.const 7312)))))
     (then (call $mix (local.get $coef)) (return (i32.const 0))))
   ;; Read targets, including signed zero, without rewriting glide state.
   (local.set $a0 (v128.load64_splat (i32.const 7200)))
   (local.set $b0 (v128.load64_splat (i32.const 7208)))
   (local.set $a1 (v128.load64_splat (i32.const 7248)))
   (local.set $b1 (v128.load64_splat (i32.const 7256)))
   (local.set $a2 (v128.load64_splat (i32.const 7296)))
   (local.set $b2 (v128.load64_splat (i32.const 7304)))
   (local.set $a3 (v128.load64_splat (i32.const 7344)))
   (local.set $b3 (v128.load64_splat (i32.const 7352)))
   ;; Start each pair at +0 and preserve the order 0,1,2,3. Dry adds
   ;; two f32 values. Each send needs an f64 product before f32 rounding.
   ;; All three outputs are overwritten once, with no memory.fill.
   (loop $pair
     (local.set $a (v128.const i32x4 0 0 0 0))
     (local.set $b (local.get $a))
     (local.set $dry (local.get $a))
     (local.set $raw (v128.load64_zero offset=0 (local.get $i)))
     (local.set $x (f64x2.promote_low_f32x4 (local.get $raw)))
     (local.set $a (call $addPair (local.get $a) (local.get $a0) (local.get $x)))
     (local.set $b (call $addPair (local.get $b) (local.get $b0) (local.get $x)))
     (local.set $dry (f32x4.add (local.get $dry) (local.get $raw)))
     (local.set $raw (v128.load64_zero offset=1024 (local.get $i)))
     (local.set $x (f64x2.promote_low_f32x4 (local.get $raw)))
     (local.set $a (call $addPair (local.get $a) (local.get $a1) (local.get $x)))
     (local.set $b (call $addPair (local.get $b) (local.get $b1) (local.get $x)))
     (local.set $dry (f32x4.add (local.get $dry) (local.get $raw)))
     (local.set $raw (v128.load64_zero offset=2048 (local.get $i)))
     (local.set $x (f64x2.promote_low_f32x4 (local.get $raw)))
     (local.set $a (call $addPair (local.get $a) (local.get $a2) (local.get $x)))
     (local.set $b (call $addPair (local.get $b) (local.get $b2) (local.get $x)))
     (local.set $dry (f32x4.add (local.get $dry) (local.get $raw)))
     (local.set $raw (v128.load64_zero offset=3072 (local.get $i)))
     (local.set $x (f64x2.promote_low_f32x4 (local.get $raw)))
     (local.set $a (call $addPair (local.get $a) (local.get $a3) (local.get $x)))
     (local.set $b (call $addPair (local.get $b) (local.get $b3) (local.get $x)))
     (local.set $dry (f32x4.add (local.get $dry) (local.get $raw)))
     (v128.store64_lane offset=4096 0 (local.get $i) (local.get $a))
     (v128.store64_lane offset=5120 0 (local.get $i) (local.get $b))
     (v128.store64_lane offset=6144 0 (local.get $i) (local.get $dry))
     (local.set $i (i32.add (local.get $i) (i32.const 8)))
     (br_if $pair (i32.lt_u (local.get $i) (i32.const 1024))))
   (i32.const 1))
)
