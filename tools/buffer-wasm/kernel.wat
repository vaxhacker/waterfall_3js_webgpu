;; WaterfallMusic | the Buffering Branch
;;
;;   @  adventurer (the audio clock)     +  closed door (edit boundary)
;;   .  prepared square                 #  unexplored corridor
;;
;;       heard      now       short         reserve
;;   <...............@..........+..............#######>
;;       immutable     all      | retractable voices only
;;
;; "You hear a distant click."  A turn in the editor can take longer than
;; an entire corridor. Web Audio keeps walking. Work in absolute device
;; seconds (f64, as in AudioContext), never wall time or animation frames.
;; This kernel plans future events. It does not delay the pressure plate
;; under @, advance the transport, invoke JS or wait for a worker.
;;
;; Each planner owns one private workspace. The host binds a fixed memory
;; when instantiating the module. A larger part gets a larger instance at
;; preparation time, never inside an audio callback. No pointers survive a
;; call. No grow, allocation, locks, imported functions or alternate engine.
;;
;;   byte       0   reversible lookahead in seconds (plan)
;;              8   chosen crossfade duration (handover)
;;             16   output count (pack, i32)
;;            128   128 signed i32 counts indexed by MIDI velocity
;;            640   padding
;;           1024   A | [f64 seconds, f64 event] ... + one spare
;;   512 + size/2   B | [f64 seconds, f64 event] ... + one spare
;;           size   end, size = pages * 65536
;;
;; A 1-page workspace holds two banks of 2016 records. Budget at most
;; 2015 input events. Even 2015 distinct changes AFTER time zero leave
;; room for the initial silence. The banks never alias. The host limits
;; size to 1 GiB, keeping every byte offset and merge stride in range.
;;
;; Stable merge passes swap A and B. pack writes into the unused bank.
;; A gain change shares an instant with a release or a second attack.
;; Preserve wire order on ties exactly, including simultaneous CC11.
;; Scalar comparisons keep f64 rounding at every scheduling boundary.
;; SIMD is a poor match for data-dependent branches and scattered counts.
(module
  (import "env" "memory" (memory 1))
  (func $capacity (result i32)
    (i32.sub (i32.shl (memory.size) (i32.const 11)) (i32.const 33)))

  ;; On a responsive device coalesce an edit for a fraction of one batch.
  ;; The original 16 ms lead for native audio graph installation is intact.
  ;; When the device reports no batch or the scheduler saw pressure, keep
  ;; one whole tick for the editor instead of starting more renders.
  (func (export "edit") (param $batch f64) (param $lead f64) (result f64)
    (if (result f64) (i32.and
      (i32.and (f64.gt (local.get $batch) (f64.const 0)) (f64.le (local.get $batch) (f64.const 0.032)))
      (f64.le (local.get $lead) (f64.const 0.08)))
      (then (f64.max (f64.const 0.004) (f64.mul (local.get $batch) (f64.const 0.25))))
      (else (f64.const 0.016))))

  ;; A costly turn buys extra insurance on the NEXT few turns. A repeating
  ;; 128 ms stall needs a longer reserve than the steady 16 ms refill.
  ;; Pay back 50 ms per second of clean running. A suspended tab (>500 ms)
  ;; forgets its estimate. An explicit window (including offline export)
  ;; is authoritative. -1 denotes Auto. The base includes one audio batch
  ;; plus two regular timer ticks, even at 4096 frames and 32 kHz.
  (func (export "plan") (param $batch f64) (param $gap f64)
        (param $prior f64) (param $fixed f64) (result f64)
    (local $base f64) (local $lead f64)
    (if (f64.ge (local.get $fixed) (f64.const 0))
      (then
        (f64.store (i32.const 0) (local.get $fixed))
        (return (local.get $fixed))))
    (local.set $base (f64.max (f64.const 0.08) (f64.add (local.get $batch) (f64.const 0.032))))
    (if (f64.le (local.get $gap) (f64.const 0.5))
      (then
        (local.set $lead (f64.sub (local.get $prior) (f64.mul (local.get $gap) (f64.const 0.05))))
        (if (f64.gt (local.get $gap) (f64.sub (local.get $base) (f64.const 0.016)))
          (then (local.set $lead (f64.max (local.get $lead)
            (f64.add (local.get $gap) (f64.const 0.048))))))))
    (f64.store (i32.const 0)
      (f64.max (local.get $base) (f64.min (local.get $lead) (f64.const 0.3))))
    (local.get $base))

  ;; The Amulet of Yendor cannot be in two places at once. An edit
  ;; reserves the OLD score until the transport hands over all voices and
  ;; gates together. Stop and mute override even the longest preparation.
  (func (export "reserve") (param $now f64) (param $seconds f64)
        (param $prepared f64) (param $end f64) (result f64)
    (f64.min (local.get $end)
      (f64.max (f64.add (local.get $now) (local.get $seconds)) (local.get $prepared))))

  ;; Normal gates refill at half coverage. The speculative pass ignores
  ;; the watermark. Return an absolute endpoint, with now = no work.
  (func (export "gate") (param $now f64) (param $until f64)
        (param $stop f64) (param $extra f64) (result f64)
    (if (f64.gt (local.get $extra) (f64.const 0))
      (then (return (f64.min (local.get $stop) (f64.add (local.get $now) (local.get $extra))))))
    (if (f64.gt (local.get $until) (f64.add (local.get $now) (f64.const 0.4)))
      (then (return (local.get $now))))
    (f64.min (local.get $stop) (f64.add (local.get $now) (f64.const 0.8))))

  ;; Keys and pads have a separate, short queue. Budget one playing block
  ;; plus enough WHOLE blocks to cover a refill and an output clock jump.
  ;; A completion callback may lag behind several already played blocks.
  ;; JS removes those sources by device time before supplying $queued.
  (func (export "preview") (param $batch f64) (param $block f64)
        (param $delay f64) (param $queued f64) (result f64)
    (local $span f64)
    (local.set $span (f64.max (local.get $batch) (f64.min
      (f64.mul (f64.const 2) (local.get $delay))
      (f64.add (local.get $batch) (local.get $delay)))))
    (f64.sub (f64.add (f64.const 1) (f64.ceil (f64.div (local.get $span) (local.get $block))))
      (local.get $queued)))

  ;; Two sorted corridors, a single exit. Addresses and strides are bytes.
  ;; Each pass consumes adjacent runs of $width bytes. Copy the complete
  ;; 16-byte record, even for an unpaired tail. The final short run ends
  ;; at $end. No read from an empty run, even for a single remaining item.
  (func $min (param $a i32) (param $b i32) (result i32)
    (select (local.get $a) (local.get $b) (i32.lt_u (local.get $a) (local.get $b))))
  (func $other (param $bank i32) (result i32)
    (i32.sub (i32.add (i32.const 1536) (i32.shl (memory.size) (i32.const 15))) (local.get $bank)))
  (func $sort (param $count i32) (result i32)
    (local $src i32) (local $dst i32) (local $width i32) (local $size i32)
    (local $left i32) (local $right i32) (local $mid i32) (local $end i32)
    (local $limit i32) (local $out i32) (local $item i32) (local $takeLeft i32)
    (local.set $src (i32.const 1024))
    (local.set $size (i32.shl (local.get $count) (i32.const 4)))
    (local.set $width (i32.const 16))
    (block $done (loop $pass
      (br_if $done (i32.ge_u (local.get $width) (local.get $size)))
      (local.set $dst (call $other (local.get $src)))
      (local.set $out (local.get $dst))
      (local.set $left (local.get $src))
      (local.set $limit (i32.add (local.get $src) (local.get $size)))
      (loop $pair
        (local.set $mid (call $min (i32.add (local.get $left) (local.get $width)) (local.get $limit)))
        (local.set $right (local.get $mid))
        (local.set $end (call $min (i32.add (local.get $mid) (local.get $width)) (local.get $limit)))
        (loop $merge
          (local.set $takeLeft (i32.eq (local.get $right) (local.get $end)))
          (if (i32.and (i32.lt_u (local.get $left) (local.get $mid))
                       (i32.lt_u (local.get $right) (local.get $end)))
            (then (local.set $takeLeft
              (f64.le (f64.load (local.get $left)) (f64.load (local.get $right))))))
          (if (local.get $takeLeft)
            (then (local.set $item (local.get $left))
              (local.set $left (i32.add (local.get $left) (i32.const 16))))
            (else (local.set $item (local.get $right))
              (local.set $right (i32.add (local.get $right) (i32.const 16)))))
          (i64.store (local.get $out) (i64.load (local.get $item)))
          (i64.store offset=8 (local.get $out) (i64.load offset=8 (local.get $item)))
          (local.set $out (i32.add (local.get $out) (i32.const 16)))
          (br_if $merge (i32.or (i32.lt_u (local.get $left) (local.get $mid))
                                (i32.lt_u (local.get $right) (local.get $end)))))
        (local.set $left (local.get $end))
        (br_if $pair (i32.lt_u (local.get $left) (local.get $limit))))
      (local.set $src (local.get $dst))
      (local.set $width (i32.shl (local.get $width) (i32.const 1)))
      (br $pass)))
    (local.get $src))

  ;; The stack of potions has a count. Using one leaves the others.
  ;; Matching notes at the same velocity can overlap, so a bit alone loses
  ;; unisons. Increment/decrement a count and descend only on the last
  ;; release of the loudest velocity. No Map, key spread or sort callback.
  ;;
  ;;     1..127  attack     -127..-1  release     128..255  CC11 + 128
  ;;     gain = held maximum * channel volume * expression / 127^3
  ;;
  ;; Return the output bank as a byte address and its record count at +16
  ;; in the page header. Zero rejects the WHOLE batch before publication.
  (func (export "pack") (param $n i32) (param $volume f64) (param $expression f64) (result i32)
    (local $src i32) (local $end i32) (local $bank i32) (local $out i32)
    (local $time f64) (local $code i32) (local $v i32) (local $high i32)
    (local $ptr i32) (local $level f64) (local $count i32)
    (if (i32.gt_u (local.get $n) (call $capacity)) (then (return (i32.const 0))))
    (memory.fill (i32.const 128) (i32.const 0) (i32.const 512))
    (local.set $src (call $sort (local.get $n)))
    (local.set $end (i32.add (local.get $src) (i32.shl (local.get $n) (i32.const 4))))
    (local.set $bank (call $other (local.get $src)))
    (local.set $out (local.get $bank))
    (memory.fill (local.get $out) (i32.const 0) (i32.const 16))
    (block $done (loop $event
      (br_if $done (i32.ge_u (local.get $src) (local.get $end)))
      (local.set $time (f64.load (local.get $src)))
      (local.set $code (i32.trunc_sat_f64_s (f64.load offset=8 (local.get $src))))
      (local.set $src (i32.add (local.get $src) (i32.const 16)))
      (if (i32.or (i32.eqz (local.get $code))
                  (i32.gt_u (i32.add (local.get $code) (i32.const 127)) (i32.const 382)))
        (then (return (i32.const 0))))
      (if (i32.ge_s (local.get $code) (i32.const 128))
        (then (local.set $expression (f64.convert_i32_s (i32.sub (local.get $code) (i32.const 128)))))
        (else
          (local.set $v (select (local.get $code) (i32.sub (i32.const 0) (local.get $code))
            (i32.gt_s (local.get $code) (i32.const 0))))
          (local.set $ptr (i32.shl (local.get $v) (i32.const 2)))
          (local.set $count (i32.add (i32.load offset=128 (local.get $ptr))
            (select (i32.const 1) (i32.const -1) (i32.gt_s (local.get $code) (i32.const 0)))))
          (if (i32.lt_s (local.get $count) (i32.const 0)) (then (return (i32.const 0))))
          (i32.store offset=128 (local.get $ptr) (local.get $count))
          (br_if $event (i32.lt_u (local.get $v) (local.get $high)))
          (local.set $high (local.get $v))
          (block $held (loop $lower
            (br_if $held (i32.eqz (local.get $high)))
            (br_if $held (i32.load offset=128 (i32.shl (local.get $high) (i32.const 2))))
            (local.set $high (i32.sub (local.get $high) (i32.const 1)))
            (br $lower)))))
      (local.set $level (f64.div (f64.mul
        (f64.mul (f64.convert_i32_u (local.get $high)) (local.get $volume))
        (local.get $expression)) (f64.const 2048383)))
      (if (f64.ne (local.get $time) (f64.load (local.get $out)))
        (then
          (br_if $event (f64.eq (local.get $level) (f64.load offset=8 (local.get $out))))
          (local.set $out (i32.add (local.get $out) (i32.const 16)))
          (f64.store (local.get $out) (local.get $time))))
      (f64.store offset=8 (local.get $out) (local.get $level))
      (br $event)))
    (i32.store (i32.const 16) (i32.add (i32.const 1)
      (i32.shr_u (i32.sub (local.get $out) (local.get $bank)) (i32.const 4))))
    (local.get $bank))

  ;; Search for a trap-free square between two sets of attacks.
  ;;
  ;;                     +----- 6 ms -----+  2 ms   +----- 6 ms -----+
  ;;   ...    ^          [     fade 0     ]         [     fade 1     ]
  ;;          attack          ^ blocked                   clear
  ;;
  ;; The transport supplies the same five candidates as the scalar path.
  ;; Each hit blocks one sample BEFORE the fade through its last instant.
  ;; Search in time order, without sorting in the common case. If all five
  ;; are blocked, stable-sort once and find the widest usable gap. Never
  ;; postpone the edit beyond the final candidate. The host copies both
  ;; answers together, before touching the Web Audio graph.
  (func (export "handover") (param $n i32) (param $first f64) (param $stride f64)
        (param $fade f64) (param $sample f64) (result f64)
    (local $i i32) (local $p i32) (local $end i32) (local $size i32)
    (local $at f64) (local $last f64) (local $hit f64) (local $opens f64)
    (local $closes f64) (local $span f64) (local $best f64)
    (if (i32.gt_u (local.get $n) (call $capacity)) (then (return (f64.const -1))))
    (local.set $size (i32.shl (local.get $n) (i32.const 4)))
    (f64.store (i32.const 8) (local.get $fade))
    (loop $candidate
      (local.set $at (f64.add (local.get $first) (f64.mul (f64.convert_i32_u (local.get $i)) (local.get $stride))))
      (local.set $p (i32.const 1024))
      (block $blocked (loop $scan
        (if (i32.ge_u (local.get $p) (i32.add (i32.const 1024) (local.get $size)))
          (then (return (local.get $at))))
        (local.set $hit (f64.load (local.get $p)))
        (br_if $blocked (i32.and
          (f64.ge (local.get $hit) (f64.sub (local.get $at) (local.get $sample)))
          (f64.le (local.get $hit) (f64.add (local.get $at) (local.get $fade)))))
        (local.set $p (i32.add (local.get $p) (i32.const 16)))
        (br $scan)))
      (local.set $i (i32.add (local.get $i) (i32.const 1)))
      (br_if $candidate (i32.lt_u (local.get $i) (i32.const 5))))
    (local.set $last (local.get $at))
    (local.set $best (local.get $sample))
    (local.set $p (call $sort (local.get $n)))
    (local.set $end (i32.add (local.get $p) (local.get $size)))
    (local.set $hit (f64.sub (local.get $first) (f64.mul (local.get $sample) (f64.const 2))))
    (block $done (loop $gap
      (local.set $opens (f64.max (local.get $first)
        (f64.add (local.get $hit) (f64.mul (local.get $sample) (f64.const 2)))))
      (br_if $done (f64.gt (local.get $opens) (local.get $last)))
      (local.set $hit (if (result f64) (i32.eq (local.get $p) (local.get $end))
        (then (f64.add (f64.add (local.get $last) (local.get $fade)) (local.get $sample)))
        (else (f64.load (local.get $p)))))
      (local.set $closes (f64.sub (local.get $hit) (local.get $sample)))
      (local.set $span (f64.min (local.get $fade) (f64.sub (local.get $closes) (local.get $opens))))
      (if (f64.gt (local.get $span) (local.get $best))
        (then
          (local.set $best (local.get $span))
          (local.set $at (f64.min (local.get $last) (f64.sub (local.get $closes) (local.get $span))))))
      (local.set $p (i32.add (local.get $p) (i32.const 16)))
      (br_if $gap (i32.le_u (local.get $p) (local.get $end)))))
    (f64.store (i32.const 8) (local.get $best))
    (local.get $at))
)
