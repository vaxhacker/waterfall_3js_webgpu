;; WaterfallMusic  /  Audio kernels
;; ===========================================================================
;;
;;   mac     Mix one partition of a stereo room into the current spectrum.
;;   fft     Transform a power-of-two window of complex samples.
;;   advance Update a single Opal Falls voice's phase at every positive bin.
;;   spread  Diffuse both MISTBANK returns through four stereo all-passes.
;;   mistLate Run eight MISTBANK feedback paths in their original sum order.
;;   six     Rotate the six SPACEDUB phaser states in stereo.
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
;; MISTBANK uses two private memories and SPACEDUB uses a third. The six
;; layouts all start at byte zero. Only use the export that owns a layout.
;; Each Music insert owns its history for as long as its worklet lives.
;;
;; A room remembers every hand that clapped.
;; We count the fading echoes, bin by bin.
;; Conventions
;;   * Addresses are byte offsets. Audio delays and ring indices count
;;     frames. See the conversion to bytes at each f32 or stereo access.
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

  ;; -------------------------------------------------------------------------
  ;; 4    MISTBANK Buildup                                    export "spread"
  ;;
  ;; A wall remembers left and right,
  ;; four paths return the same first light.
  ;;
  ;; One call processes a stereo frame through all four sections. The vector
  ;; lanes are left and right, so mono input still has two lanes and there is
  ;; no odd-length tail to pad. Only ring writes round to f32.
  ;;
  ;; Byte 0 holds the f64 stereo result. Bytes 16..79 hold four rows of i32
  ;; frame counts in the order requested, current, previous, fade remaining.
  ;; Start the four interleaved stereo f32 rings at 128. Each contains mask+1
  ;; frames, a power of two greater than the longest requested delay.
  ;; The write position belongs to this instance. A complete fade to bypass
  ;; clears the rows and rings in the host. The position can keep cycling.

  (global $pos (mut i32) (i32.const 0))

  (func $pair (param $addr i32) (result v128)
    (f64x2.promote_low_f32x4 (v128.load64_zero (local.get $addr))))

  (func $stage (param $state i32) (param $lane i32) (param $mask i32) (param $fade i32)
       (param $x v128) (param $gain v128) (result v128)
    (local $new i32) (local $to i32) (local $left i32) (local $from i32)
    (local $base i32) (local $a v128) (local $b v128) (local $y v128)
    (local.set $base (i32.add (i32.const 128)
       (i32.shl (i32.mul (local.get $lane) (i32.add (local.get $mask) (i32.const 1))) (i32.const 3))))

    ;; Queue the latest request while an 18 ms crossfade runs. The first
    ;; nonzero delay starts immediately because there is no prior tap.
    (local.set $new (i32.load (local.get $state)))
    (local.set $to (i32.load offset=4 (local.get $state)))
    (local.set $left (i32.load offset=12 (local.get $state)))
    (if (i32.and (i32.eqz (local.get $left)) (i32.ne (local.get $new) (local.get $to)))
       (then
        (if (local.get $to) (then
          (i32.store offset=8 (local.get $state) (local.get $to))
          (local.set $left (local.get $fade))))
        (i32.store offset=4 (local.get $state) (local.tee $to (local.get $new)))))
    (local.set $b (call $pair (i32.add (local.get $base)
      (i32.shl (i32.and (i32.sub (global.get $pos) (local.get $to)) (local.get $mask)) (i32.const 3)))))
    (if (local.get $left) (then
      (local.set $from (i32.load offset=8 (local.get $state)))
      (local.set $a (call $pair (i32.add (local.get $base)
        (i32.shl (i32.and (i32.sub (global.get $pos) (local.get $from)) (local.get $mask)) (i32.const 3)))))
      (local.set $b (f64x2.add (local.get $b)
        (f64x2.div (f64x2.mul (f64x2.sub (local.get $a) (local.get $b))
         (f64x2.splat (f64.convert_i32_u (local.get $left))))
         (f64x2.splat (f64.convert_i32_u (local.get $fade))))))
      (i32.store offset=12 (local.get $state) (i32.sub (local.get $left) (i32.const 1)))))

    ;; All-pass recurrence. Read old state first, then write x + gain*y.
    ;; Each frame is two f32 samples, eight bytes even on the final write.
    (local.set $y (f64x2.sub (local.get $b) (f64x2.mul (local.get $gain) (local.get $x))))
    (v128.store64_lane 0 (i32.add (local.get $base) (i32.shl (global.get $pos) (i32.const 3)))
       (f32x4.demote_f64x2_zero (f64x2.add (local.get $x) (f64x2.mul (local.get $gain) (local.get $y)))))
    (local.get $y))

  (func (export "spread") (param $l f64) (param $r f64) (param $mask i32) (param $fade i32)
    (local $x v128)
    (local.set $x (f64x2.replace_lane 1 (f64x2.splat (local.get $l)) (local.get $r)))
    (local.set $x (call $stage (i32.const 16) (i32.const 0) (local.get $mask) (local.get $fade)
              (local.get $x) (v128.const f64x2 0.54 0.54)))
    (local.set $x (call $stage (i32.const 32) (i32.const 1) (local.get $mask) (local.get $fade)
              (local.get $x) (v128.const f64x2 -0.61 -0.61)))
    (local.set $x (call $stage (i32.const 48) (i32.const 2) (local.get $mask) (local.get $fade)
              (local.get $x) (v128.const f64x2 0.57 0.57)))
    (local.set $x (call $stage (i32.const 64) (i32.const 3) (local.get $mask) (local.get $fade)
              (local.get $x) (v128.const f64x2 -0.64 -0.64)))
    (global.set $pos (i32.and (local.get $mask) (i32.add (global.get $pos) (i32.const 1))))
    (v128.store (i32.const 0) (local.get $x)))


  ;; -------------------------------------------------------------------------
  ;; 5    MISTBANK Music feedback network                    export "mistLate"
  ;;
  ;; One stereo frame enters after early EQ. Each path reads the last trip
  ;; through its fixed ring, scatters through a moving diffuser, then loses
  ;; energy through two filters. Decode the stereo return before applying
  ;; the next trip's gain. Write feedback only after reading all eight paths.
  ;; Commit both output lanes last. A failed frame retires this instance.
  ;;
  ;; Byte offsets in this instance, all rows f64 until the two ring banks
  ;;   0    stereo return, written last to mark completion
  ;;   16   current fixed and moving delays, eight frame counts of each
  ;;   144  previous delays for the size edit crossfade
  ;;   272  bass state             336  treble state
  ;;   400  modulation value       464  change per frame
  ;;   528  path gain              592  target gain
  ;;   656  eight values for the orthogonal transform
  ;;   768  eight fixed f32 paths containing size frames each
  ;;   768 + 32 * size   eight moving f32 paths containing mask+1 frames each
  ;;
  ;; The host bounds fixed ages to the ring. Subtract once and wrap a
  ;; negative position once. The moving lines use a power-of-two mask, so
  ;; 32-bit wrap of the free-running sample clock preserves every address.

  (func $fixed (param $base i32) (param $head i32) (param $size i32) (param $age f64) (result f64)
    (local $p i32)
    (local.set $p (i32.sub (local.get $head) (i32.trunc_sat_f64_s (local.get $age))))
    (if (i32.lt_s (local.get $p) (i32.const 0)) (then (local.set $p (i32.add (local.get $p) (local.get $size)))))
    (f64.promote_f32 (f32.load (i32.add (local.get $base) (i32.shl (local.get $p) (i32.const 2))))))

  (func $readF (param $base i32) (param $p i32) (param $mask i32) (result f64)
    (f64.promote_f32 (f32.load (i32.add (local.get $base)
      (i32.shl (i32.and (local.get $p) (local.get $mask)) (i32.const 2))))))


  ;; Four-point Catmull–Rom. At age one the newer neighbour has yet to
  ;; be written, so use the same two-point interpolation as the JS room.
  (func $catmull (param $base i32) (param $head i32) (param $mask i32) (param $delay f64) (result f64)
    (local $age i32) (local $p i32) (local $t f64) (local $a f64) (local $b f64) (local $c f64) (local $d f64)
    (local.set $age (i32.trunc_sat_f64_s (f64.max (f64.const 1) (local.get $delay))))
    (local.set $p (i32.sub (local.get $head) (local.get $age)))
    (local.set $t (f64.max (f64.const 0) (f64.sub (local.get $delay) (f64.convert_i32_s (local.get $age)))))
    (local.set $b (call $readF (local.get $base) (local.get $p) (local.get $mask)))
    (local.set $c (call $readF (local.get $base) (i32.sub (local.get $p) (i32.const 1)) (local.get $mask)))
    (if (i32.eq (local.get $age) (i32.const 1)) (then
     (return (f64.add (local.get $b) (f64.mul (local.get $t) (f64.sub (local.get $c) (local.get $b)))))))
    (local.set $a (call $readF (local.get $base) (i32.add (local.get $p) (i32.const 1)) (local.get $mask)))
    (local.set $d (call $readF (local.get $base) (i32.sub (local.get $p) (i32.const 2)) (local.get $mask)))
    (f64.add (local.get $b)
     (f64.mul (f64.mul (f64.const 0.5) (local.get $t))
      (f64.add (f64.sub (local.get $c) (local.get $a))
       (f64.mul (local.get $t)
        (f64.add
         (f64.sub (f64.add (f64.sub (f64.mul (f64.const 2) (local.get $a)) (f64.mul (f64.const 5) (local.get $b)))
           (f64.mul (f64.const 4) (local.get $c))) (local.get $d))
         (f64.mul (local.get $t)
          (f64.sub (f64.add (f64.mul (f64.const 3) (f64.sub (local.get $b) (local.get $c)))
            (local.get $d)) (local.get $a)))))))))

  (func (export "mistLate")
    (param $x f64) (param $y f64) (param $head i32) (param $size i32) (param $time i32) (param $mask i32)
    (param $blend f64) (param $motion f64) (param $g f64) (param $through f64)
    (param $low f64) (param $sine f64) (param $high f64) (param $slew f64) (param $drive f64)
    (local $k i32) (local $p i32) (local $fixed i32) (local $curve i32)
    (local $a f64) (local $b f64) (local $d f64) (local $shift f64) (local $v f64) (local $h f64)
    (local $l f64) (local $r f64) (local $gain f64) (local $n f64) (local $tmp f64)
    (local.set $fixed (i32.const 768))
    (local.set $curve (i32.add (local.get $fixed) (i32.shl (local.get $size) (i32.const 5))))

    ;; 1 / sqrt(8) normalizes both the decoder and the feedback matrix.
    (local.set $n (f64.const 0.3535533905932738))

    ;; p is the byte offset into each f64 row. Read the current LFO value
    ;; before advancing it. JS supplies a new slope every 32 frames.
    (loop $paths
     (local.set $p (i32.shl (local.get $k) (i32.const 3)))
     (local.set $a (call $fixed (local.get $fixed) (local.get $head) (local.get $size) (f64.load offset=16 (local.get $p))))
     (local.set $shift (f64.mul (local.get $motion) (f64.load offset=400 (local.get $p))))
     (f64.store offset=400 (local.get $p) (f64.add (f64.load offset=400 (local.get $p)) (f64.load offset=464 (local.get $p))))
     (local.set $b (call $catmull (local.get $curve) (local.get $time) (local.get $mask)
        (f64.add (f64.load offset=80 (local.get $p)) (local.get $shift))))

     ;; A size edit crossfades both old and new paths at the same phase.
     (if (f64.ne (local.get $blend) (f64.const 0)) (then
      (local.set $a (f64.add (local.get $a) (f64.mul (local.get $blend)
        (f64.sub (call $fixed (local.get $fixed) (local.get $head) (local.get $size) (f64.load offset=144 (local.get $p))) (local.get $a)))))
      (local.set $b (f64.add (local.get $b) (f64.mul (local.get $blend)
        (f64.sub (call $catmull (local.get $curve) (local.get $time) (local.get $mask)
         (f64.add (f64.load offset=208 (local.get $p)) (local.get $shift))) (local.get $b)))))))

     ;; Alternating signs send each pair through opposite rotations.
     (f32.store (i32.add (local.get $curve) (i32.shl (i32.and (local.get $time) (local.get $mask)) (i32.const 2)))
       (f32.demote_f64 (f64.sub (f64.mul (local.get $through) (local.get $a)) (f64.mul (local.get $g) (local.get $b)))))
     (local.set $v (f64.add (f64.mul (local.get $g) (local.get $a)) (f64.mul (local.get $through) (local.get $b))))
     (local.set $g (f64.neg (local.get $g)))

     ;; One normalized high-pass lattice followed by a treble one-pole.
     (local.set $h (f64.mul (f64.const 0.5)
      (f64.sub (f64.mul (f64.add (f64.const 1) (local.get $low)) (local.get $v))
        (f64.mul (local.get $sine) (f64.load offset=272 (local.get $p))))))
     (f64.store offset=272 (local.get $p)
       (f64.add (f64.mul (local.get $low) (f64.load offset=272 (local.get $p))) (f64.mul (local.get $sine) (local.get $v))))
     (local.set $v (f64.load offset=336 (local.get $p)))
     (local.set $v (f64.add (local.get $v) (f64.mul (local.get $high) (f64.sub (local.get $h) (local.get $v)))))
     (f64.store offset=336 (local.get $p) (local.get $v))
     ;; Positive sign masks follow original decoder order, bits 0 to 7.
     (local.set $l (f64.add (local.get $l) (select (local.get $v) (f64.neg (local.get $v))
       (i32.and (i32.const 89) (i32.shl (i32.const 1) (local.get $k))))))
     (local.set $r (f64.add (local.get $r) (select (local.get $v) (f64.neg (local.get $v))
       (i32.and (i32.const 195) (i32.shl (i32.const 1) (local.get $k))))))

     ;; Smooth the feedback gain once per path and frame.
     (local.set $gain (f64.load offset=528 (local.get $p)))
     (local.set $gain (f64.add (local.get $gain) (f64.mul (local.get $slew)
       (f64.sub (f64.load offset=592 (local.get $p)) (local.get $gain)))))
     (f64.store offset=528 (local.get $p) (local.get $gain))
     (f64.store offset=656 (local.get $p) (f64.mul (local.get $v) (local.get $gain)))
     (local.set $fixed (i32.add (local.get $fixed) (i32.shl (local.get $size) (i32.const 2))))
     (local.set $curve (i32.add (local.get $curve) (i32.shl (i32.add (local.get $mask) (i32.const 1)) (i32.const 2))))
     (br_if $paths (i32.lt_u (local.tee $k (i32.add (local.get $k) (i32.const 1))) (i32.const 8))))
     ;; Orthogonal matrix, 3 layers of sum and difference.
     (local.set $tmp (f64.load (i32.const 656)))
     (f64.store (i32.const 656) (f64.add (local.get $tmp) (f64.load (i32.const 664))))
     (f64.store (i32.const 664) (f64.sub (local.get $tmp) (f64.load (i32.const 664))))
     (local.set $tmp (f64.load (i32.const 672)))
     (f64.store (i32.const 672) (f64.add (local.get $tmp) (f64.load (i32.const 680))))
     (f64.store (i32.const 680) (f64.sub (local.get $tmp) (f64.load (i32.const 680))))
     (local.set $tmp (f64.load (i32.const 688)))
     (f64.store (i32.const 688) (f64.add (local.get $tmp) (f64.load (i32.const 696))))
     (f64.store (i32.const 696) (f64.sub (local.get $tmp) (f64.load (i32.const 696))))
     (local.set $tmp (f64.load (i32.const 704)))
     (f64.store (i32.const 704) (f64.add (local.get $tmp) (f64.load (i32.const 712))))
     (f64.store (i32.const 712) (f64.sub (local.get $tmp) (f64.load (i32.const 712))))
     (local.set $tmp (f64.load (i32.const 656)))
     (f64.store (i32.const 656) (f64.add (local.get $tmp) (f64.load (i32.const 672))))
     (f64.store (i32.const 672) (f64.sub (local.get $tmp) (f64.load (i32.const 672))))
     (local.set $tmp (f64.load (i32.const 664)))
     (f64.store (i32.const 664) (f64.add (local.get $tmp) (f64.load (i32.const 680))))
     (f64.store (i32.const 680) (f64.sub (local.get $tmp) (f64.load (i32.const 680))))
     (local.set $tmp (f64.load (i32.const 688)))
     (f64.store (i32.const 688) (f64.add (local.get $tmp) (f64.load (i32.const 704))))
     (f64.store (i32.const 704) (f64.sub (local.get $tmp) (f64.load (i32.const 704))))
     (local.set $tmp (f64.load (i32.const 696)))
     (f64.store (i32.const 696) (f64.add (local.get $tmp) (f64.load (i32.const 712))))
     (f64.store (i32.const 712) (f64.sub (local.get $tmp) (f64.load (i32.const 712))))
     (local.set $tmp (f64.load (i32.const 656)))
     (f64.store (i32.const 656) (f64.add (local.get $tmp) (f64.load (i32.const 688))))
     (f64.store (i32.const 688) (f64.sub (local.get $tmp) (f64.load (i32.const 688))))
     (local.set $tmp (f64.load (i32.const 664)))
     (f64.store (i32.const 664) (f64.add (local.get $tmp) (f64.load (i32.const 696))))
     (f64.store (i32.const 696) (f64.sub (local.get $tmp) (f64.load (i32.const 696))))
     (local.set $tmp (f64.load (i32.const 672)))
     (f64.store (i32.const 672) (f64.add (local.get $tmp) (f64.load (i32.const 704))))
     (f64.store (i32.const 704) (f64.sub (local.get $tmp) (f64.load (i32.const 704))))
     (local.set $tmp (f64.load (i32.const 680)))
     (f64.store (i32.const 680) (f64.add (local.get $tmp) (f64.load (i32.const 712))))
     (f64.store (i32.const 712) (f64.sub (local.get $tmp) (f64.load (i32.const 712))))
     (local.set $k (i32.const 0))
     (local.set $fixed (i32.add (i32.const 768) (i32.shl (local.get $head) (i32.const 2))))

     ;; Permute by three before feeding back. Alternate input channels
     ;; and reverse the excitation sign every two paths.
     (loop $feed
      (local.set $tmp (f64.mul (select (local.get $y) (local.get $x) (i32.and (local.get $k) (i32.const 1)))
        (select (local.get $drive) (f64.neg (local.get $drive)) (i32.and (local.get $k) (i32.const 2)))))
      (f32.store (local.get $fixed)
       (f32.demote_f64 (f64.add (f64.mul (f64.load offset=656
          (i32.shl (i32.and (i32.add (local.get $k) (i32.const 3)) (i32.const 7)) (i32.const 3))) (local.get $n))
           (local.get $tmp))))
      (local.set $fixed (i32.add (local.get $fixed) (i32.shl (local.get $size) (i32.const 2))))
      (br_if $feed (i32.lt_u (local.tee $k (i32.add (local.get $k) (i32.const 1))) (i32.const 8))))
     (f64.store (i32.const 0) (f64.mul (local.get $n) (local.get $l)))
     (f64.store (i32.const 8) (f64.mul (local.get $n) (local.get $r))))


  ;; -------------------------------------------------------------------------
  ;; 6    SPACEDUB phaser                                         export "six"
  ;;
  ;; A private page per insert, with eight consecutive f64x2 pairs in its
  ;; first 128 bytes. Each pair holds left then right. Byte 0 is the mixed
  ;; return, 16 the previous wet frame, 32..127 the six first-order states.
  ;; The host supplies the gated stereo input, feedback and three pairs of
  ;; prewarped coefficients. Trigonometry and the final soft clip stay in JS.
  ;;
  ;; Process one stereo frame without padding. Each of the three pole pairs
  ;; shares u and v between its two sections. The orthogonal update keeps
  ;; the state bounded while the sweep moves. Retain separate multiplies
  ;; and adds so rounding agrees with the scalar implementation.

  (func $stereo (param $a f64) (param $b f64) (result v128)
    (f64x2.replace_lane 1 (f64x2.splat (local.get $a)) (local.get $b)))


  ;; The old state z contributes to both outputs. Capture it before
  ;; writing v*x + u*z so that the return still uses v*z - u*x.
  (func $rotate (param $zptr i32) (param $v v128) (param $u v128) (param $x v128) (result v128)
    (local $z v128)
    (local.set $z (v128.load (local.get $zptr)))
    (v128.store (local.get $zptr) (f64x2.add (f64x2.mul (local.get $v) (local.get $x)) (f64x2.mul (local.get $u) (local.get $z))))
    (f64x2.sub (f64x2.mul (local.get $v) (local.get $z)) (f64x2.mul (local.get $u) (local.get $x))))


  ;; The host clamps each pole between 18 Hz and 43% of the sample
  ;; rate. Consequently k is positive and 1+k stays away from zero.
  (func $two (param $offset i32) (param $k v128) (param $x v128) (result v128)
    (local $d v128) (local $u v128) (local $v v128)
    (local.set $d (f64x2.add (v128.const f64x2 1 1) (local.get $k)))
    (local.set $u (f64x2.div (f64x2.sub (v128.const f64x2 1 1) (local.get $k)) (local.get $d)))
    (local.set $v (f64x2.div (f64x2.mul (v128.const f64x2 2 2) (f64x2.sqrt (local.get $k))) (local.get $d)))
    (call $rotate (i32.add (local.get $offset) (i32.const 16)) (local.get $v) (local.get $u)
      (call $rotate (local.get $offset) (local.get $v) (local.get $u) (local.get $x))))

  (func (export "six") (param $l f64) (param $r f64) (param $fb f64)
     (param $al f64) (param $ar f64) (param $bl f64) (param $br f64) (param $cl f64) (param $cr f64)
     (local $input v128) (local $x v128)
     (local.set $input (call $stereo (local.get $l) (local.get $r)))
     (local.set $x (f64x2.add
      (f64x2.mul (local.get $input) (f64x2.splat (f64.sub (f64.const 1) (local.get $fb))))
      (f64x2.mul (f64x2.splat (local.get $fb)) (v128.load (i32.const 16)))))
     (local.set $x (call $two (i32.const 32) (call $stereo (local.get $al) (local.get $ar)) (local.get $x)))
     (local.set $x (call $two (i32.const 64) (call $stereo (local.get $bl) (local.get $br)) (local.get $x)))
     (local.set $x (call $two (i32.const 96) (call $stereo (local.get $cl) (local.get $cr)) (local.get $x)))

     ;; Feed back the wet frame. Only the return mixes in the dry signal.
     (v128.store (i32.const 16) (local.get $x))
     (v128.store (i32.const 0) (f64x2.mul (v128.const f64x2 0.5 0.5) (f64x2.add (local.get $input) (local.get $x)))))
)
