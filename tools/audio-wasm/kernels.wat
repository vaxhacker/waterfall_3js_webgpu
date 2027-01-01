;; WaterfallMusic  /  Audio kernels
;; ===========================================================================
;;
;;   mac     Mix one partition of a stereo room into the current spectrum.
;;   fft     Transform a power-of-two window of complex samples.
;;   advance Update a single Opal Falls voice's phase at every positive bin.
;;
;; Read alongside src/audio/fourier.ts, src/audio/reverb-processor.ts and
;; examples/mixer/waterfallmusic/constellation/opalfall.ts.
;; Rebuild with node tools/audio-wasm/generate.mjs. Use --check to compare
;; the assembled module with the bytes embedded in the offline player.
;;
;; The host compiles this module once and supplies a fixed memory per instance.
;; A room keeps its own input history. An FFT plan can serve several processors
;; in the same audio scope because its scratch is overwritten on every call.
;; Opal keeps eight independent phase histories in a third memory.
;; All three layouts start at byte zero of their own fixed buffer.
;;
;; A room remembers every hand that clapped.
;; We count the fading echoes, bin by bin.
;; Conventions
;;   * All pointers, offsets, strides and exclusive limits count BYTES.
;;   * One f32 occupies 4 bytes, one f64 occupies 8, one v128 occupies 16.
;;   * [x, y] denotes the low and high f64 lanes of one vector.
;;   * Locals start at zero on each call. Memory persists between calls.
;;
;; Numerical contract
;;   In mac, each finite f32 product fits exactly in f64. Round the running
;;   sum after each addition in the same order as the JavaScript reference.
;;   In fft, both inputs are doubles. Keep each multiplication separate from
;;   the following addition so both round at the same points as in JavaScript.
;;
;; No kernel allocates, grows memory or calls back into JavaScript.

(module
  (memory (import "env" "memory") 1)

  ;; -------------------------------------------------------------------------
  ;; 1    Stereo room convolution                                export "mac"
  ;; -------------------------------------------------------------------------
  ;;
  ;; Each call contributes one input spectrum times one impulse response (IR)
  ;; spectrum. The caller chooses the pair from the history ring, skips silent
  ;; input and clears the sum once per OUTPUT slice. Subsequent calls add to it.
  ;;
  ;; Memory in increasing address order
  ;;
  ;;   0                  $limit
  ;;   |    sum (f64)     |    input history (f32)    |    room IR (f32)    |
  ;;                             ^ $heard                    ^ $ir
  ;;                             one selected slice          one partition
  ;;
  ;; Each bin contains a complex value for each ear. The stored signal and IR
  ;; are compact f32 values. The running sum keeps full f64 precision.
  ;;
  ;;                     left ear          right ear          next bin
  ;;                   real    imag       real    imag
  ;;   $heard / $ir      +0      +4         +8     +12           +16
  ;;   $sum              +0      +8        +16     +24           +32
  ;;
  ;; A 4096-frame slice uses an 8192-point FFT. Keeping DC through Nyquist
  ;; gives 4097 bins per ear, 65,552 input bytes and 131,104 sum bytes.
  ;; The host supplies a positive $limit divisible by 32, so each trip
  ;; through the loop covers one complete bin.
  ;;
  ;; Lane arithmetic for one ear
  ;;
  ;;   signal = a + ib                 IR = e + if
  ;;   [a, a] * [e, f]                 gives [ ae, af]
  ;;   [b, b] * [f, e] with sign flip  gives [-bf, be]
  ;;   new sum = [(oldReal + ae) - bf, (oldImag + af) + be]
  ;;
  ;; The shuffle indices are byte numbers. Bytes 0..7 hold the low double
  ;; and 8..15 hold the high double. Repeating a range broadcasts one lane.
  ;; Reversing the two ranges swaps the lanes without reversing any bytes.

  (func (export "mac")
    (param $heard i32)
    (param $ir    i32)
    (param $limit i32)

    (local $sum i32)     ;; Cursor in the accumulator. Always starts at zero.
    (local $ab  v128)    ;; [a, b]   input
    (local $ef  v128)    ;; [e, f]   impulse response
    (local $fe  v128)    ;; [f, e]   swapped for the imaginary product

    (loop $bin
      ;; Left ear ------------------------------------------------------------
      ;;
      ;; Read exactly two adjacent floats from each spectrum. load64_zero
      ;; fills the unused half of the vector with zero. The promotion reads
      ;; just the low pair and converts both values to doubles exactly.
      (local.set $ab
        (f64x2.promote_low_f32x4
          (v128.load64_zero (local.get $heard))))
      (local.set $ef
        (f64x2.promote_low_f32x4
          (v128.load64_zero (local.get $ir))))
      (local.set $fe
        (i8x16.shuffle 8 9 10 11 12 13 14 15  0 1 2 3 4 5 6 7
          (local.get $ef) (local.get $ef)))

      (v128.store (local.get $sum)
        (f64x2.add
          ;; Add [ae, af] to the old sum before the second product.
          (f64x2.add
            (v128.load (local.get $sum))
            (f64x2.mul
              (i8x16.shuffle 0 1 2 3 4 5 6 7  0 1 2 3 4 5 6 7
                (local.get $ab) (local.get $ab))
              (local.get $ef)))

          ;; IEEE negative zero has only the sign bit set. XOR therefore
          ;; negates bf while leaving be untouched, yielding [-bf, be].
          (v128.xor
            (f64x2.mul
              (i8x16.shuffle 8 9 10 11 12 13 14 15  8 9 10 11 12 13 14 15
                (local.get $ab) (local.get $ab))
              (local.get $fe))
            (v128.const f64x2 -0.0 0.0))))

      ;; Right ear -----------------------------------------------------------
      ;;
      ;; Same operations, offset by one complex number. The inputs advance
      ;; by 8 bytes and the sum by 16. Keep both ears in this bin until both
      ;; stores finish so there is only one set of cursor updates.
      (local.set $ab
        (f64x2.promote_low_f32x4
          (v128.load64_zero offset=8 (local.get $heard))))
      (local.set $ef
        (f64x2.promote_low_f32x4
          (v128.load64_zero offset=8 (local.get $ir))))
      (local.set $fe
        (i8x16.shuffle 8 9 10 11 12 13 14 15  0 1 2 3 4 5 6 7
          (local.get $ef) (local.get $ef)))

      (v128.store offset=16 (local.get $sum)
        (f64x2.add
          (f64x2.add
            (v128.load offset=16 (local.get $sum))
            (f64x2.mul
              (i8x16.shuffle 0 1 2 3 4 5 6 7  0 1 2 3 4 5 6 7
                (local.get $ab) (local.get $ab))
              (local.get $ef)))
          (v128.xor
            (f64x2.mul
              (i8x16.shuffle 8 9 10 11 12 13 14 15  8 9 10 11 12 13 14 15
                (local.get $ab) (local.get $ab))
              (local.get $fe))
            (v128.const f64x2 -0.0 0.0))))

      ;; Advance one stereo bin. The last iteration writes the Nyquist bin
      ;; through byte $limit - 1, then stops exactly at the history boundary.
      (local.set $heard (i32.add (local.get $heard) (i32.const 16)))
      (local.set $ir    (i32.add (local.get $ir)    (i32.const 16)))
      (local.set $sum   (i32.add (local.get $sum)   (i32.const 32)))
      (br_if $bin (i32.lt_u (local.get $sum) (local.get $limit)))
    )
  )

  ;; -------------------------------------------------------------------------
  ;; 2    Forward radix-2 Fourier transform                       export "fft"
  ;; -------------------------------------------------------------------------
  ;;
  ;; The host accepts powers of two from 4 to 32768. It copies N real samples
  ;; and N imaginary samples into separate arrays and copies the result back.
  ;; All coefficients and reversed indices are prepared once per window size.
  ;;
  ;; For B = 8 * N bytes, workletFourier lays out six planes of N doubles
  ;; followed by N / 2 unsigned 32-bit offsets. There is no padding between
  ;; the planes. Adding B always finds the companion of a real component.
  ;;
  ;;   Byte range     Contents                       Access during fft
  ;;   [0B, 1B)       Input, real                    read
  ;;   [1B, 2B)       Input, imaginary               read
  ;;   [2B, 3B)       Result, real                   write, then update in place
  ;;   [3B, 4B)       Result, imaginary              write, then update in place
  ;;   [4B, 5B)       Cosines in stage order         read
  ;;   [5B, 6B)       Negative sines in stage order  read
  ;;   [6B, 6B + 2N)  Byte offsets for input pairs   read
  ;;
  ;; This is an unnormalized forward transform. The negative sign for the
  ;; forward rotation is already in the sine table. Callers get the inverse
  ;; by swapping real and imaginary arrays on entry and exit and accounting
  ;; for 1 / N once. The room stores that scale in its prepared IR spectra.

  (func (export "fft")
    (param $bytes  i32)    ;; B      Length of a single plane
    (param $half   i32)    ;; B / 2  Distance between the first pair of inputs
    (param $result i32)    ;; 2B     First real output
    (param $cos    i32)    ;; 4B     First cosine table entry
    (param $rev    i32)    ;; 6B     Cursor in the reversed offset table

    ;; Input permutation and the first two stages.
    (local $out  i32)      ;; Output offset within the real plane
    (local $src  i32)      ;; Address of the first input in a pair
    (local $x    i32)      ;; Address of the upper butterfly output
    (local $y    i32)      ;; Address of the lower butterfly output

    ;; Nested loops for stages, blocks within a stage and pairs within a block.
    (local $span i32)      ;; Half a block in bytes
    (local $end  i32)      ;; Exclusive end of this block's first half
    (local $coef i32)      ;; Cosine cursor. Sine lives at $coef + $bytes.
    (local $base i32)      ;; First real value of the current block
    (local $stop i32)      ;; Exclusive end of the real result plane

    ;; Each lane now carries a separate butterfly. Real and imaginary
    ;; components use different vectors so the inner loop needs no shuffles.
    (local $ur v128)  (local $ui v128)    ;; Upper inputs
    (local $vr v128)  (local $vi v128)    ;; Lower inputs
    (local $c  v128)  (local $s  v128)    ;; Rotation coefficients
    (local $re v128)  (local $im v128)    ;; Rotated lower inputs

    ;; Two more addresses for combining four consecutive transforms.
    ;; a and b are their intermediate sum and difference, respectively.
    (local $z i32)  (local $w i32)  (local $angle i32)
    (local $ar v128)  (local $ai v128)
    (local $br v128)  (local $bi v128)

    ;; 2.1    Combine the first two stages while values are in registers
    ;; -----------------------------------------------------------------------
    ;;
    ;; For four adjacent outputs the reversed input order is a, b, c, d.
    ;; The two offsets supply a and c. Each partner lies half a window later.
    ;;
    ;;   Example for N = 8       a   b   c   d
    ;;   First output group      0   4   2   6
    ;;   Second output group     1   5   3   7
    ;;
    ;; A broadcast of a plus [b, -b] produces the pair [a+b, a-b]. Toggle the
    ;; sign bit in the high lane to negate b exactly, even for signed zero.
    ;; Keeping both pairs in registers avoids reading back scalar stores.
    ;;
    ;;   u = [a+b, a-b]                      v = [c+d, c-d]
    ;;   x receives u + v*w                  y receives u - v*w
    ;;
    ;; Every four-point group uses table entries 2 and 3 for w. Use those
    ;; stored coefficients directly. Rounding cos(pi/2) to zero here would
    ;; change the result compared with the JavaScript reference.
    (local.set $c (v128.load offset=16 (local.get $cos)))
    (local.set $s
      (v128.load offset=16 (i32.add (local.get $cos) (local.get $bytes))))

    (loop $first
      (local.set $x (i32.add (local.get $result) (local.get $out)))
      (local.set $y (i32.add (local.get $x) (i32.const 16)))

      ;; The real and imaginary components occupy planes one window apart.
      ;; Rotate only the second pair. Keep each product rounded separately.
      (local.set $src (i32.load (local.get $rev)))
      (local.set $ur
        (f64x2.add
          (v128.load64_splat (local.get $src))
          (v128.xor
            (v128.load64_splat (i32.add (local.get $src) (local.get $half)))
            (v128.const f64x2 0.0 -0.0))))
      (local.set $src (i32.add (local.get $src) (local.get $bytes)))
      (local.set $ui
        (f64x2.add
          (v128.load64_splat (local.get $src))
          (v128.xor
            (v128.load64_splat (i32.add (local.get $src) (local.get $half)))
            (v128.const f64x2 0.0 -0.0))))

      (local.set $src (i32.load offset=4 (local.get $rev)))
      (local.set $vr
        (f64x2.add
          (v128.load64_splat (local.get $src))
          (v128.xor
            (v128.load64_splat (i32.add (local.get $src) (local.get $half)))
            (v128.const f64x2 0.0 -0.0))))
      (local.set $src (i32.add (local.get $src) (local.get $bytes)))
      (local.set $vi
        (f64x2.add
          (v128.load64_splat (local.get $src))
          (v128.xor
            (v128.load64_splat (i32.add (local.get $src) (local.get $half)))
            (v128.const f64x2 0.0 -0.0))))

      (local.set $re
        (f64x2.sub
          (f64x2.mul (local.get $vr) (local.get $c))
          (f64x2.mul (local.get $vi) (local.get $s))))
      (local.set $im
        (f64x2.add
          (f64x2.mul (local.get $vr) (local.get $s))
          (f64x2.mul (local.get $vi) (local.get $c))))

      (v128.store (local.get $x)
        (f64x2.add (local.get $ur) (local.get $re)))
      (v128.store (i32.add (local.get $x) (local.get $bytes))
        (f64x2.add (local.get $ui) (local.get $im)))
      (v128.store (local.get $y)
        (f64x2.sub (local.get $ur) (local.get $re)))
      (v128.store (i32.add (local.get $y) (local.get $bytes))
        (f64x2.sub (local.get $ui) (local.get $im)))

      ;; Two 32-bit offsets produce four f64 outputs on each plane.
      (local.set $out (i32.add (local.get $out) (i32.const 32)))
      (local.set $rev (i32.add (local.get $rev) (i32.const 8)))
      (br_if $first (i32.lt_u (local.get $out) (local.get $bytes)))
    )

    ;; For the minimum legal window the four-point stage was also the final
    ;; stage. Do not start an eight-point butterfly past the result boundary.
    (if (i32.eq (local.get $bytes) (i32.const 32)) (then (return)))

    ;; 2.2    Combine two stages in one pass over short blocks
    ;; -----------------------------------------------------------------------
    ;;
    ;; A span is the byte length of one completed transform in one plane.
    ;; Start with four-point transforms. Each pair of stages consumes four
    ;; adjacent spans. Keep both intermediate results in registers so the
    ;; second stage needs no extra trip through memory.
    ;;
    ;;   Read            x           y           z           w
    ;;   Stage 1         u = x + y*t   v = x - y*t
    ;;                   a = z + w*t   b = z - w*t
    ;;   Stage 2         x = u + a*p   z = u - a*p
    ;;                   y = v + b*q   w = v - b*q
    ;;
    ;; Each symbol denotes two complex numbers, one per SIMD lane. For an
    ;; offset i in a span of S bytes, the cosine table supplies twiddles t,
    ;; p and q at S+i, 2S+i and 3S+i. Their sines are one plane further on.
    ;; The separate multiplies, sums and differences match the JS order.
    ;;
    ;; One stage may remain. Also switch to ordinary two-way merges when
    ;; each span reaches 256 samples (2048 bytes). Four widely separated
    ;; streams cost more on the larger windows in the audio benchmarks.
    ;; This limit affects the traversal only. It never drops a stage.
    (local.set $span (i32.const 32))
    (local.set $stop (i32.add (local.get $result) (local.get $bytes)))

    (block $tail
      (loop $pair
        (br_if $tail (i32.ge_u (local.get $span) (local.get $half)))
        (br_if $tail (i32.ge_u (local.get $span) (i32.const 2048)))
        (local.set $base (local.get $result))

        (loop $group
          (local.set $x    (local.get $base))
          (local.set $end  (i32.add (local.get $x)   (local.get $span)))
          (local.set $coef (i32.add (local.get $cos) (local.get $span)))

          (loop $four
            (local.set $y (i32.add (local.get $x) (local.get $span)))
            (local.set $z (i32.add (local.get $y) (local.get $span)))
            (local.set $w (i32.add (local.get $z) (local.get $span)))

            ;; First merge on x and y. Keep both outputs in u and v.
            (local.set $c (v128.load (local.get $coef)))
            (local.set $s
              (v128.load (i32.add (local.get $coef) (local.get $bytes))))
            (local.set $ur (v128.load (local.get $x)))
            (local.set $ui
              (v128.load (i32.add (local.get $x) (local.get $bytes))))
            (local.set $vr (v128.load (local.get $y)))
            (local.set $vi
              (v128.load (i32.add (local.get $y) (local.get $bytes))))
            (local.set $re
              (f64x2.sub
                (f64x2.mul (local.get $vr) (local.get $c))
                (f64x2.mul (local.get $vi) (local.get $s))))
            (local.set $im
              (f64x2.add
                (f64x2.mul (local.get $vr) (local.get $s))
                (f64x2.mul (local.get $vi) (local.get $c))))
            (local.set $vr
              (f64x2.sub (local.get $ur) (local.get $re)))
            (local.set $ur
              (f64x2.add (local.get $ur) (local.get $re)))
            (local.set $vi
              (f64x2.sub (local.get $ui) (local.get $im)))
            (local.set $ui
              (f64x2.add (local.get $ui) (local.get $im)))

            ;; First merge on z and w. Keep both outputs in a and b.
            (local.set $ar (v128.load (local.get $z)))
            (local.set $ai
              (v128.load (i32.add (local.get $z) (local.get $bytes))))
            (local.set $br (v128.load (local.get $w)))
            (local.set $bi
              (v128.load (i32.add (local.get $w) (local.get $bytes))))
            (local.set $re
              (f64x2.sub
                (f64x2.mul (local.get $br) (local.get $c))
                (f64x2.mul (local.get $bi) (local.get $s))))
            (local.set $im
              (f64x2.add
                (f64x2.mul (local.get $br) (local.get $s))
                (f64x2.mul (local.get $bi) (local.get $c))))
            (local.set $br
              (f64x2.sub (local.get $ar) (local.get $re)))
            (local.set $ar
              (f64x2.add (local.get $ar) (local.get $re)))
            (local.set $bi
              (f64x2.sub (local.get $ai) (local.get $im)))
            (local.set $ai
              (f64x2.add (local.get $ai) (local.get $im)))

            ;; Second merge on the two sums. Write to x and z.
            (local.set $angle (i32.add (local.get $coef) (local.get $span)))
            (local.set $c (v128.load (local.get $angle)))
            (local.set $s
              (v128.load (i32.add (local.get $angle) (local.get $bytes))))
            (local.set $re
              (f64x2.sub
                (f64x2.mul (local.get $ar) (local.get $c))
                (f64x2.mul (local.get $ai) (local.get $s))))
            (local.set $im
              (f64x2.add
                (f64x2.mul (local.get $ar) (local.get $s))
                (f64x2.mul (local.get $ai) (local.get $c))))
            (v128.store (local.get $z)
              (f64x2.sub (local.get $ur) (local.get $re)))
            (v128.store (local.get $x)
              (f64x2.add (local.get $ur) (local.get $re)))
            (v128.store (i32.add (local.get $z) (local.get $bytes))
              (f64x2.sub (local.get $ui) (local.get $im)))
            (v128.store (i32.add (local.get $x) (local.get $bytes))
              (f64x2.add (local.get $ui) (local.get $im)))

            ;; Second merge on the two differences. Write to y and w.
            (local.set $angle (i32.add (local.get $angle) (local.get $span)))
            (local.set $c (v128.load (local.get $angle)))
            (local.set $s
              (v128.load (i32.add (local.get $angle) (local.get $bytes))))
            (local.set $re
              (f64x2.sub
                (f64x2.mul (local.get $br) (local.get $c))
                (f64x2.mul (local.get $bi) (local.get $s))))
            (local.set $im
              (f64x2.add
                (f64x2.mul (local.get $br) (local.get $s))
                (f64x2.mul (local.get $bi) (local.get $c))))
            (v128.store (local.get $w)
              (f64x2.sub (local.get $vr) (local.get $re)))
            (v128.store (local.get $y)
              (f64x2.add (local.get $vr) (local.get $re)))
            (v128.store (i32.add (local.get $w) (local.get $bytes))
              (f64x2.sub (local.get $vi) (local.get $im)))
            (v128.store (i32.add (local.get $y) (local.get $bytes))
              (f64x2.add (local.get $vi) (local.get $im)))

            ;; Advance a pair of f64 values in each quarter and table.
            (local.set $coef (i32.add (local.get $coef) (i32.const 16)))
            (local.set $x    (i32.add (local.get $x)    (i32.const 16)))
            (br_if $four (i32.lt_u (local.get $x) (local.get $end)))
          )

          (local.set $base
            (i32.add (local.get $base)
              (i32.shl (local.get $span) (i32.const 2))))
          (br_if $group (i32.lt_u (local.get $base) (local.get $stop)))
        )
        (local.set $span (i32.shl (local.get $span) (i32.const 2)))
        (br $pair)
      )
    )
    (if (i32.eq (local.get $span) (local.get $bytes)) (then (return)))

    ;; 2.3    Finish one stage at a time for long or unpaired spans
    ;; -----------------------------------------------------------------------
    ;;
    ;; This loop also handles eight-point windows, which have only one
    ;; stage after the initial four-point block. Even the smallest span
    ;; contains four doubles. Both vector reads are always in bounds.
    (loop $stage
      (local.set $base (local.get $result))

      (loop $block
        (local.set $x    (local.get $base))
        (local.set $end  (i32.add (local.get $x)   (local.get $span)))
        (local.set $coef (i32.add (local.get $cos) (local.get $span)))

        (loop $butterfly
          ;; 2.4    Four butterflies per iteration, two f64 lanes at a time
          ;; -----------------------------------------------------------------
          ;;
          ;;   Upper half at x     [u(k), u(k+1)]
          ;;   Lower half at y     [v(k), v(k+1)]     y = x + span
          ;;   Twiddle at coef     [w(k), w(k+1)]     w = c + i*s
          ;;
          ;; Read all four input vectors before storing either result.
          ;; The output replaces the input in the same two halves.
          (local.set $y (i32.add (local.get $x) (local.get $span)))

          (local.set $ur (v128.load (local.get $x)))
          (local.set $ui
            (v128.load (i32.add (local.get $x) (local.get $bytes))))
          (local.set $vr (v128.load (local.get $y)))
          (local.set $vi
            (v128.load (i32.add (local.get $y) (local.get $bytes))))

          (local.set $c (v128.load (local.get $coef)))
          (local.set $s
            (v128.load (i32.add (local.get $coef) (local.get $bytes))))

          ;; Rotate v by the angle stored for each lane.
          ;;   Re(v*w) = vr*c - vi*s
          ;;   Im(v*w) = vr*s + vi*c
          (local.set $re
            (f64x2.sub
              (f64x2.mul (local.get $vr) (local.get $c))
              (f64x2.mul (local.get $vi) (local.get $s))))
          (local.set $im
            (f64x2.add
              (f64x2.mul (local.get $vr) (local.get $s))
              (f64x2.mul (local.get $vi) (local.get $c))))

          ;; Upper half receives u + v*w.
          (v128.store (local.get $x)
            (f64x2.add (local.get $ur) (local.get $re)))
          (v128.store (i32.add (local.get $x) (local.get $bytes))
            (f64x2.add (local.get $ui) (local.get $im)))

          ;; Lower half receives u - v*w.
          (v128.store (local.get $y)
            (f64x2.sub (local.get $ur) (local.get $re)))
          (v128.store (i32.add (local.get $y) (local.get $bytes))
            (f64x2.sub (local.get $ui) (local.get $im)))

          ;; The second pair uses the same addresses plus one vector.
          ;; The smallest span is four doubles, and every larger span
          ;; doubles it. The second load always fits, even at the end of
          ;; the block. One loop branch now covers four butterflies.
          (local.set $ur (v128.load offset=16 (local.get $x)))
          (local.set $ui
            (v128.load offset=16 (i32.add (local.get $x) (local.get $bytes))))
          (local.set $vr (v128.load offset=16 (local.get $y)))
          (local.set $vi
            (v128.load offset=16 (i32.add (local.get $y) (local.get $bytes))))

          (local.set $c (v128.load offset=16 (local.get $coef)))
          (local.set $s
            (v128.load offset=16
              (i32.add (local.get $coef) (local.get $bytes))))

          (local.set $re
            (f64x2.sub
              (f64x2.mul (local.get $vr) (local.get $c))
              (f64x2.mul (local.get $vi) (local.get $s))))
          (local.set $im
            (f64x2.add
              (f64x2.mul (local.get $vr) (local.get $s))
              (f64x2.mul (local.get $vi) (local.get $c))))

          (v128.store offset=16 (local.get $x)
            (f64x2.add (local.get $ur) (local.get $re)))
          (v128.store offset=16 (i32.add (local.get $x) (local.get $bytes))
            (f64x2.add (local.get $ui) (local.get $im)))

          (v128.store offset=16 (local.get $y)
            (f64x2.sub (local.get $ur) (local.get $re)))
          (v128.store offset=16 (i32.add (local.get $y) (local.get $bytes))
            (f64x2.sub (local.get $ui) (local.get $im)))

          ;; Advance the upper input and coefficient cursors by four doubles.
          ;; The next iteration derives the lower cursor from the new x.
          (local.set $coef (i32.add (local.get $coef) (i32.const 32)))
          (local.set $x    (i32.add (local.get $x)    (i32.const 32)))
          (br_if $butterfly (i32.lt_u (local.get $x) (local.get $end)))
        )

        ;; $end marks the midpoint. Step over the completed lower half.
        (local.set $base (i32.add (local.get $end) (local.get $span)))
        (br_if $block (i32.lt_u (local.get $base) (local.get $stop)))
      )

      ;; The final stage had a single block spanning the entire window.
      ;; After doubling, $span equals B and the result is in natural order.
      (local.set $span (i32.add (local.get $span) (local.get $span)))
      (br_if $stage (i32.lt_u (local.get $span) (local.get $bytes)))
    )
  )

  ;; -------------------------------------------------------------------------
  ;; 3    Opal Falls phase advance                           export "advance"
  ;; -------------------------------------------------------------------------
  ;;
  ;; For each pitch-shifted voice, advance all phase accumulators once per
  ;; hop. Even bins with no energy need a phase when they become audible.
  ;; JavaScript still picks the strongest neighbour and sums the output.
  ;;
  ;;   0                stride            2 * stride       ...   9 * stride
  ;;   | frequency bins | phases, voice 0 | phases, voice 1 ...   voice 7 |
  ;;
  ;; Each plane is (half + 1) doubles long. JavaScript writes the frequency
  ;; plane once, and reads the phases directly. There is no copying per hop.
  ;; half is an even power of two. Process [0, half) in pairs. The unused DC
  ;; lane at zero makes this a whole number of pairs. Stop before Nyquist.
  ;; A stride includes the final, untouched Nyquist slot so the base of a
  ;; phase plane may be only 8-byte aligned. Wasm allows unaligned loads.

  (func (export "advance")
    (param $ptr   i32)  ;; Start of this voice in the phase bank.
    (param $end   i32)  ;; Number of bytes before the Nyquist bin.
    (param $delta f64)  ;; Pitch ratio minus one, constant for this hop.
    (local $i i32)
    (local $x v128)
    (local $q v128)
    (local $r v128)
    (local $tau v128)

    (local.set $tau (f64x2.splat (f64.const 6.283185307179586)))
    (loop $bins
      ;; Match the signal path's order of operations in each lane.
      ;; A hop advances a quarter of the analysis window. Multiplying by
      ;; tau / 4 folds the exact binary scaling into the constant.
      (local.set $x
        (f64x2.add (v128.load (local.get $ptr))
          (f64x2.mul
            (f64x2.mul
              (v128.load (local.get $i))
              (f64x2.splat (local.get $delta)))
            (f64x2.splat (f64.const 1.5707963267948966)))))

      ;; JavaScript % truncates toward zero. Work on the magnitude so that
      ;; both lanes use the same correction even for downward pitch shifts.
      (local.set $q
        (f64x2.trunc (f64x2.div (f64x2.abs (local.get $x)) (local.get $tau))))

      ;; Subtract complete turns without rounding the product q * tau.
      ;; hi = Math.fround(tau), lo = tau - hi. Both products are exact for
      ;; the small integer turn counts in Opal (at most a few thousand).
      ;; Using just x - q * tau can lose bits that accumulate at each hop.
      (local.set $r
        (f64x2.sub
          (f64x2.sub (f64x2.abs (local.get $x))
            (f64x2.mul (local.get $q)
              (f64x2.splat (f64.const 6.2831854820251465))))
          (f64x2.mul (local.get $q)
            (f64x2.splat (f64.const -1.7484556025237907e-7)))))

      ;; Just below a whole turn, division may round up to the next integer.
      ;; A negative remainder identifies that lane. Add exactly one turn
      ;; there, then copy the original sign bit, including negative zero.
      (local.set $r
        (f64x2.add (local.get $r)
          (v128.and (local.get $tau)
            (f64x2.lt (local.get $r) (v128.const f64x2 0 0)))))
      (v128.store (local.get $ptr)
        (v128.bitselect (local.get $x) (local.get $r) (v128.const f64x2 -0 -0)))

      ;; Each trip consumes two f64 bins (16 bytes) from each plane.
      (local.set $ptr (i32.add (local.get $ptr) (i32.const 16)))
      (local.set $i (i32.add (local.get $i) (i32.const 16)))
      (br_if $bins (i32.lt_u (local.get $i) (local.get $end)))
    )
  )
)
