(module
  ;; One synchronous call per embedded mono take. The host puts the packed
  ;; bytes and four lookahead zeros in pages 0..3. Pages 4..9 hold at most
  ;; 98,304 Float32 samples. The host verifies both sizes and copies the
  ;; result out before another take can use this scratch.
  (memory (export "memory") 10 10)
  ;; Big-endian bit position, reset past the sample count on every call.
  ;; A 32-bit window always covers the next 24 bits, even across bytes.
  (global $cursor (mut i32) (i32.const 32))
  (func $window (result i32) (local $p i32)
    (local.set $p (i32.shr_u (global.get $cursor) (i32.const 3)))
    (i32.shl
      (i32.or
        (i32.or
          (i32.shl (i32.load8_u (local.get $p)) (i32.const 24))
          (i32.shl (i32.load8_u offset=1 (local.get $p)) (i32.const 16)))
        (i32.or
          (i32.shl (i32.load8_u offset=2 (local.get $p)) (i32.const 8))
          (i32.load8_u offset=3 (local.get $p))))
      (i32.and (global.get $cursor) (i32.const 7))))
  (func $get (param $bits i32) (result i32) (local $x i32)
    (if (i32.eqz (local.get $bits)) (then (return (i32.const 0))))
    (local.set $x (i32.shr_u (call $window) (i32.sub (i32.const 32) (local.get $bits))))
    (global.set $cursor (i32.add (global.get $cursor) (local.get $bits)))
    (local.get $x))
  ;; Each block of up to 256 frames begins with 2 predictor bits and
  ;; 4 Rice parameter bits. A run of 24 ones escapes to a 20-bit code.
  ;; Predictors span blocks. Unfold the signed delta, then normalize the
  ;; reconstructed 16-bit PCM with an exact power of two. Return the bit
  ;; position so the host can reject truncation or extra data.
  (func (export "decode") (param $dest i32) (param $count i32) (result i32)
    (local $index i32) (local $order i32) (local $low i32) (local $high i32)
    (local $code i32) (local $delta i32) (local $guess i32)
    (local $a i32) (local $b i32) (local $c i32)
    (global.set $cursor (i32.const 32))
    (block $end
      (loop $each
        (br_if $end (i32.ge_u (local.get $index) (local.get $count)))
        (if (i32.eqz (i32.and (local.get $index) (i32.const 255))) (then
          (local.set $order (call $get (i32.const 2)))
          (local.set $low (call $get (i32.const 4)))))
        (local.set $high (i32.clz (i32.xor (call $window) (i32.const -1))))
        (if (i32.ge_u (local.get $high) (i32.const 24))
          (then
            (global.set $cursor (i32.add (global.get $cursor) (i32.const 24)))
            (local.set $code (call $get (i32.const 20))))
          (else
            (global.set $cursor (i32.add (global.get $cursor) (i32.add (i32.const 1) (local.get $high))))
            (local.set $code (i32.or (i32.shl (local.get $high) (local.get $low)) (call $get (local.get $low))))))
        (local.set $delta (i32.xor (i32.shr_u (local.get $code) (i32.const 1))
           (i32.sub (i32.const 0) (i32.and (local.get $code) (i32.const 1)))))
        (local.set $guess
          (select
            (select (local.get $a) (i32.const 0) (local.get $order))
            (select
              (i32.sub (i32.mul (local.get $a) (i32.const 2)) (local.get $b))
              (i32.add (i32.mul (i32.sub (local.get $a) (local.get $b)) (i32.const 3)) (local.get $c))
              (i32.eq (local.get $order) (i32.const 2)))
            (i32.lt_u (local.get $order) (i32.const 2))))
        (local.set $c (local.get $b))
        (local.set $b (local.get $a))
        (local.set $a (i32.add (local.get $guess) (local.get $delta)))
        (f32.store (local.get $dest) (f32.mul (f32.convert_i32_s (local.get $a)) (f32.const 0.000030517578125)))
        (local.set $dest (i32.add (local.get $dest) (i32.const 4)))
        (local.set $index (i32.add (local.get $index) (i32.const 1)))
        (br $each)))
    (global.get $cursor)))
