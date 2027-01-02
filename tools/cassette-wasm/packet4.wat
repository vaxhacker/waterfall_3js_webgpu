;; Tape cassette v1, 4x. See src/audio/cassette.ts. Private fixed page per
;; instance. Offsets in bytes. Each input can have 1..128 stereo frames.
;; 0 / 16400      current / destination stock, 4097 f32 samples each
;; 33280 + 128*i  symmetric halfband taps, first half of 16, 8 f64
;; 34816          2 stages x 3072 bytes, left then right within each stage
;;                three mirrored rings per channel, 32 positions per ring
;; 44032 / 45056  memory and underbias per frame, f64
;; 46080 / 48128  drive and knee, f64 interleaved L R for each plane
;; 50176          nonlinear residual, f64 interleaved L R
;; 52224          stock blend per frame, f64
;; 53248          saved rings before this call, 6144 bytes
;; 62800 + 32*c   saved pin f64 and 2 byte cursors i32 for channel c
;;
;; Keep the arithmetic order of the JS halfbands, even branch before odd.
;; Each level interpolates, processes twice at double rate, then decimates.
;; The deepest level tracks the magnetic pin and returns only the difference.
;; The host accounts for the delay and adds back the linear signal once.
;;
;; At each reversal, the oxide keeps a little of the way it came.
;;
;; $s0 and $s1 are independent scalar channels. Interleaving shortens
;; the host transfer without requiring SIMD. A full frame occupies 16
;; bytes in each stereo plane. The last frame can be the only frame.
;; run checks n before touching history. No padding, imports or growth.
;; Keep binary64 accumulation in tap order. Reassociating the sums can
;; change which side of a magnetic reversal the next sample sees.
(module
  (memory (export "memory") 1 1)
  (global $memory (mut f64) (f64.const 0))
  (global $under (mut f64) (f64.const 0))
  (global $blend (mut f64) (f64.const 0))
  ;; Promote the two neighboring f32 values before interpolating in f64.
  ;; The nonnegative lookup coordinate has 256 steps per knee unit.
  ;; Capping below 4096 keeps index + 1 inside the 4097-point curve.
  ;; Negative blend selects current stock, 2 selects the exact endpoint.
  (func $lookup (param $f f64) (result f64)
    (local $index i32) (local $u f64) (local $v f64) (local $a f64)
    (local.set $index (i32.shl (i32.trunc_f64_u (local.get $f)) (i32.const 2)))
    (local.set $u (f64.sub (local.get $f) (f64.floor (local.get $f))))
    (local.set $a (f64.promote_f32 (f32.load (local.get $index))))
    (local.set $v (f64.add (local.get $a)
      (f64.mul (f64.sub (f64.promote_f32 (f32.load offset=4 (local.get $index))) (local.get $a)) (local.get $u))))
    (if (f64.ge (global.get $blend) (f64.const 0)) (then
      (local.set $a (f64.promote_f32 (f32.load offset=16400 (local.get $index))))

      (if (f64.eq (global.get $blend) (f64.const 2)) (then
        (return (f64.add (local.get $a)
          (f64.mul (f64.sub (f64.promote_f32 (f32.load offset=16404 (local.get $index))) (local.get $a)) (local.get $u))))))
      (local.set $v (f64.add (local.get $v) (f64.mul (global.get $blend)
        (f64.sub (f64.add (local.get $a)
          (f64.mul (f64.sub (f64.promote_f32 (f32.load offset=16404 (local.get $index))) (local.get $a)) (local.get $u)))
          (local.get $v)))))
    ))
    (local.get $v))

  ;; The pin remains at its last position until the normalized input
  ;; field x moves more than 0.11 times the positive knee k. Memory
  ;; weights this lag before the symmetric underbias threshold. Removing
  ;; x here lets the host delay the clean component without filtering it.
  (global $s0pin (mut f64) (f64.const 0))
  (func $s0_2 (param $x f64) (param $k f64) (result f64)
    (local $d f64) (local $f f64) (local $band f64)
    (local.set $band (f64.mul (f64.const 0.11) (local.get $k)))
    (global.set $s0pin (f64.max (f64.sub (local.get $x) (local.get $band))
      (f64.min (f64.add (local.get $x) (local.get $band)) (global.get $s0pin))))
    (local.set $d (f64.add (local.get $x)
      (f64.mul (global.get $memory) (f64.sub (global.get $s0pin) (local.get $x)))))
    (local.set $f (f64.min (f64.const 4095.999) (f64.div
      (f64.mul (f64.const 256) (f64.max (f64.const 0) (f64.sub (f64.abs (local.get $d)) (global.get $under))))
      (local.get $k))))
    (f64.sub (f64.mul (f64.mul (f64.copysign (f64.const 1) (local.get $d)) (local.get $k)) (call $lookup (local.get $f))) (local.get $x)))

  ;; At each rate the byte cursor steps back by 8 modulo 256. Mirror
  ;; every write at +256 so symmetric pairs read consecutive history even
  ;; across a wrap. The three 512-byte rings hold input, then even and odd
  ;; residuals. The 0.5 factor restores the gain after recombination.
  (global $s0at1 (mut i32) (i32.const 0))
  (func $s0_1 (param $x f64) (param $k f64) (result f64)
    (local $a i32) (local $h f64) (local $e f64) (local $o f64)
    (local.set $a (global.get $s0at1))
    (f64.store offset=37888 (local.get $a) (local.get $x))
    (f64.store offset=38144 (local.get $a) (local.get $x))
    (local.set $h (f64.add (f64.add (f64.add (f64.add (f64.const 0)
      (f64.mul (f64.load (i32.const 33408)) (f64.add (f64.load offset=37888 (local.get $a)) (f64.load offset=37944 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33416)) (f64.add (f64.load offset=37896 (local.get $a)) (f64.load offset=37936 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33424)) (f64.add (f64.load offset=37904 (local.get $a)) (f64.load offset=37928 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33432)) (f64.add (f64.load offset=37912 (local.get $a)) (f64.load offset=37920 (local.get $a))))))
    (local.set $e (call $s0_2 (f64.load offset=37920 (local.get $a)) (local.get $k)))
    (f64.store offset=38400 (local.get $a) (local.get $e))
    (f64.store offset=38656 (local.get $a) (local.get $e))
    (local.set $o (call $s0_2 (local.get $h) (local.get $k)))
    (f64.store offset=38912 (local.get $a) (local.get $o))
    (f64.store offset=39168 (local.get $a) (local.get $o))
    (global.set $s0at1 (i32.and (i32.sub (local.get $a) (i32.const 8)) (i32.const 248)))
    (f64.mul (f64.add (f64.add (f64.add (f64.add (f64.load offset=38432 (local.get $a))
      (f64.mul (f64.load (i32.const 33408)) (f64.add (f64.load offset=38920 (local.get $a)) (f64.load offset=38976 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33416)) (f64.add (f64.load offset=38928 (local.get $a)) (f64.load offset=38968 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33424)) (f64.add (f64.load offset=38936 (local.get $a)) (f64.load offset=38960 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33432)) (f64.add (f64.load offset=38944 (local.get $a)) (f64.load offset=38952 (local.get $a))))) (f64.const 0.5)))

  (global $s0at0 (mut i32) (i32.const 0))
  (func $s0_0 (param $x f64) (param $k f64) (result f64)
    (local $a i32) (local $h f64) (local $e f64) (local $o f64)
    (local.set $a (global.get $s0at0))
    (f64.store offset=34816 (local.get $a) (local.get $x))
    (f64.store offset=35072 (local.get $a) (local.get $x))
    (local.set $h (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.const 0)
      (f64.mul (f64.load (i32.const 33280)) (f64.add (f64.load offset=34816 (local.get $a)) (f64.load offset=34936 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33288)) (f64.add (f64.load offset=34824 (local.get $a)) (f64.load offset=34928 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33296)) (f64.add (f64.load offset=34832 (local.get $a)) (f64.load offset=34920 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33304)) (f64.add (f64.load offset=34840 (local.get $a)) (f64.load offset=34912 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33312)) (f64.add (f64.load offset=34848 (local.get $a)) (f64.load offset=34904 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33320)) (f64.add (f64.load offset=34856 (local.get $a)) (f64.load offset=34896 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33328)) (f64.add (f64.load offset=34864 (local.get $a)) (f64.load offset=34888 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33336)) (f64.add (f64.load offset=34872 (local.get $a)) (f64.load offset=34880 (local.get $a))))))
    (local.set $e (call $s0_1 (f64.load offset=34880 (local.get $a)) (local.get $k)))
    (f64.store offset=35328 (local.get $a) (local.get $e))
    (f64.store offset=35584 (local.get $a) (local.get $e))
    (local.set $o (call $s0_1 (local.get $h) (local.get $k)))
    (f64.store offset=35840 (local.get $a) (local.get $o))
    (f64.store offset=36096 (local.get $a) (local.get $o))
    (global.set $s0at0 (i32.and (i32.sub (local.get $a) (i32.const 8)) (i32.const 248)))
    (f64.mul (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.load offset=35392 (local.get $a))
      (f64.mul (f64.load (i32.const 33280)) (f64.add (f64.load offset=35848 (local.get $a)) (f64.load offset=35968 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33288)) (f64.add (f64.load offset=35856 (local.get $a)) (f64.load offset=35960 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33296)) (f64.add (f64.load offset=35864 (local.get $a)) (f64.load offset=35952 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33304)) (f64.add (f64.load offset=35872 (local.get $a)) (f64.load offset=35944 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33312)) (f64.add (f64.load offset=35880 (local.get $a)) (f64.load offset=35936 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33320)) (f64.add (f64.load offset=35888 (local.get $a)) (f64.load offset=35928 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33328)) (f64.add (f64.load offset=35896 (local.get $a)) (f64.load offset=35920 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33336)) (f64.add (f64.load offset=35904 (local.get $a)) (f64.load offset=35912 (local.get $a))))) (f64.const 0.5)))

  (global $s1pin (mut f64) (f64.const 0))
  (func $s1_2 (param $x f64) (param $k f64) (result f64)
    (local $d f64) (local $f f64) (local $band f64)
    (local.set $band (f64.mul (f64.const 0.11) (local.get $k)))
    (global.set $s1pin (f64.max (f64.sub (local.get $x) (local.get $band))
      (f64.min (f64.add (local.get $x) (local.get $band)) (global.get $s1pin))))
    (local.set $d (f64.add (local.get $x)
      (f64.mul (global.get $memory) (f64.sub (global.get $s1pin) (local.get $x)))))
    (local.set $f (f64.min (f64.const 4095.999) (f64.div
      (f64.mul (f64.const 256) (f64.max (f64.const 0) (f64.sub (f64.abs (local.get $d)) (global.get $under))))
      (local.get $k))))
    (f64.sub (f64.mul (f64.mul (f64.copysign (f64.const 1) (local.get $d)) (local.get $k)) (call $lookup (local.get $f))) (local.get $x)))

  (global $s1at1 (mut i32) (i32.const 0))
  (func $s1_1 (param $x f64) (param $k f64) (result f64)
    (local $a i32) (local $h f64) (local $e f64) (local $o f64)
    (local.set $a (global.get $s1at1))
    (f64.store offset=39424 (local.get $a) (local.get $x))
    (f64.store offset=39680 (local.get $a) (local.get $x))
    (local.set $h (f64.add (f64.add (f64.add (f64.add (f64.const 0)
      (f64.mul (f64.load (i32.const 33408)) (f64.add (f64.load offset=39424 (local.get $a)) (f64.load offset=39480 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33416)) (f64.add (f64.load offset=39432 (local.get $a)) (f64.load offset=39472 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33424)) (f64.add (f64.load offset=39440 (local.get $a)) (f64.load offset=39464 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33432)) (f64.add (f64.load offset=39448 (local.get $a)) (f64.load offset=39456 (local.get $a))))))
    (local.set $e (call $s1_2 (f64.load offset=39456 (local.get $a)) (local.get $k)))
    (f64.store offset=39936 (local.get $a) (local.get $e))
    (f64.store offset=40192 (local.get $a) (local.get $e))
    (local.set $o (call $s1_2 (local.get $h) (local.get $k)))
    (f64.store offset=40448 (local.get $a) (local.get $o))
    (f64.store offset=40704 (local.get $a) (local.get $o))
    (global.set $s1at1 (i32.and (i32.sub (local.get $a) (i32.const 8)) (i32.const 248)))
    (f64.mul (f64.add (f64.add (f64.add (f64.add (f64.load offset=39968 (local.get $a))
      (f64.mul (f64.load (i32.const 33408)) (f64.add (f64.load offset=40456 (local.get $a)) (f64.load offset=40512 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33416)) (f64.add (f64.load offset=40464 (local.get $a)) (f64.load offset=40504 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33424)) (f64.add (f64.load offset=40472 (local.get $a)) (f64.load offset=40496 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33432)) (f64.add (f64.load offset=40480 (local.get $a)) (f64.load offset=40488 (local.get $a))))) (f64.const 0.5)))

  (global $s1at0 (mut i32) (i32.const 0))
  (func $s1_0 (param $x f64) (param $k f64) (result f64)
    (local $a i32) (local $h f64) (local $e f64) (local $o f64)
    (local.set $a (global.get $s1at0))
    (f64.store offset=36352 (local.get $a) (local.get $x))
    (f64.store offset=36608 (local.get $a) (local.get $x))
    (local.set $h (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.const 0)
      (f64.mul (f64.load (i32.const 33280)) (f64.add (f64.load offset=36352 (local.get $a)) (f64.load offset=36472 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33288)) (f64.add (f64.load offset=36360 (local.get $a)) (f64.load offset=36464 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33296)) (f64.add (f64.load offset=36368 (local.get $a)) (f64.load offset=36456 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33304)) (f64.add (f64.load offset=36376 (local.get $a)) (f64.load offset=36448 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33312)) (f64.add (f64.load offset=36384 (local.get $a)) (f64.load offset=36440 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33320)) (f64.add (f64.load offset=36392 (local.get $a)) (f64.load offset=36432 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33328)) (f64.add (f64.load offset=36400 (local.get $a)) (f64.load offset=36424 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33336)) (f64.add (f64.load offset=36408 (local.get $a)) (f64.load offset=36416 (local.get $a))))))
    (local.set $e (call $s1_1 (f64.load offset=36416 (local.get $a)) (local.get $k)))
    (f64.store offset=36864 (local.get $a) (local.get $e))
    (f64.store offset=37120 (local.get $a) (local.get $e))
    (local.set $o (call $s1_1 (local.get $h) (local.get $k)))
    (f64.store offset=37376 (local.get $a) (local.get $o))
    (f64.store offset=37632 (local.get $a) (local.get $o))
    (global.set $s1at0 (i32.and (i32.sub (local.get $a) (i32.const 8)) (i32.const 248)))
    (f64.mul (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.add (f64.load offset=36928 (local.get $a))
      (f64.mul (f64.load (i32.const 33280)) (f64.add (f64.load offset=37384 (local.get $a)) (f64.load offset=37504 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33288)) (f64.add (f64.load offset=37392 (local.get $a)) (f64.load offset=37496 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33296)) (f64.add (f64.load offset=37400 (local.get $a)) (f64.load offset=37488 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33304)) (f64.add (f64.load offset=37408 (local.get $a)) (f64.load offset=37480 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33312)) (f64.add (f64.load offset=37416 (local.get $a)) (f64.load offset=37472 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33320)) (f64.add (f64.load offset=37424 (local.get $a)) (f64.load offset=37464 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33328)) (f64.add (f64.load offset=37432 (local.get $a)) (f64.load offset=37456 (local.get $a)))))
      (f64.mul (f64.load (i32.const 33336)) (f64.add (f64.load offset=37440 (local.get $a)) (f64.load offset=37448 (local.get $a))))) (f64.const 0.5)))

  ;; b = -2 selects frame controls. Otherwise m, u, b are constant.
  ;; Save state before processing so the host can replay a failed block.
  ;; Nonzero trap exercises recovery after writing output in the tests.
  (func (export "run") (param $n i32) (param $m f64) (param $u f64) (param $b f64) (param $trap i32)
    (local $a i32)
    (if (i32.gt_u (i32.sub (local.get $n) (i32.const 1)) (i32.const 127)) (then unreachable))
    (memory.copy (i32.const 53248) (i32.const 34816) (i32.const 6144))
    (f64.store (i32.const 62800) (global.get $s0pin))
    (i32.store (i32.const 62808) (global.get $s0at0))
    (i32.store (i32.const 62812) (global.get $s0at1))
    (f64.store (i32.const 62832) (global.get $s1pin))
    (i32.store (i32.const 62840) (global.get $s1at0))
    (i32.store (i32.const 62844) (global.get $s1at1))
    (global.set $memory (local.get $m))
    (global.set $under (local.get $u))
    (global.set $blend (local.get $b))
    (loop $again
      (if (f64.eq (local.get $b) (f64.const -2)) (then
        (global.set $memory (f64.load offset=44032 (i32.shr_u (local.get $a) (i32.const 1))))
        (global.set $under (f64.load offset=45056 (i32.shr_u (local.get $a) (i32.const 1))))
        (global.set $blend (f64.load offset=52224 (i32.shr_u (local.get $a) (i32.const 1))))
      ))
      (f64.store offset=50176 (local.get $a) (call $s0_0
        (f64.load offset=46080 (local.get $a))
        (f64.load offset=48128 (local.get $a))))
      (f64.store offset=50184 (local.get $a) (call $s1_0
        (f64.load offset=46088 (local.get $a))
        (f64.load offset=48136 (local.get $a))))
      (local.set $a (i32.add (local.get $a) (i32.const 16)))
      (br_if $again (i32.lt_u (local.get $a) (i32.shl (local.get $n) (i32.const 4)))))
    (if (local.get $trap) (then unreachable))
  ))
