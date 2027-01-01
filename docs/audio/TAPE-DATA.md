# The tape drives beside a PDP-11 or VAX

Imagine a drive searching for a block. The supply reel turns, the take-up pack grows, the direction reverses and the drive stops. A visitor hears a rhythm. The computer receives a block number and some bytes. Recreating those two experiences requires different evidence.

A PDP-11 or VAX identifies a **host family**. A controller, transport, recording format and operating-system convention complete the description. This matters even within one DEC catalog. A TU56 and a TU58 both offer addressable storage. Their media, head arrangements and controllers differ. A TS11 works with members of both computer families. A TK50 stores data serially across many passes.

[Magnetic recording history](TAPE-MEDIA.md) · [Head geometry and speed](TAPE-PHYSICS.md) · [The speaker monitor](TAPE-TRANSPORT.md)

## What is moving?

| Transport | Organization | Speed or capacity anchor | What a simulation should show |
| --- | --- | --- | --- |
| TU56 DECtape with TC11 | ¾-inch tape. Ten tracks paired into five logical channels. Bidirectional block search. | 93 IPS nominal. One PDP-11 format has 578 blocks of 256 words. | Data, timing and marks have distinct jobs. The deck can reverse before reaching the end. |
| TU58 DECtape II | Small preformatted cartridge. Two tracks, 256 blocks on each. Each block carries 512 bytes. | 30 IPS read/write. 262,144 bytes per cartridge. | Address a block, choose direction and wait for travel. A second cartridge in the unit does not imply two concurrent transfers. |
| TS11 | Nine-track open reel. 1,600 bits/in per track, phase encoding. UNIBUS interface for PDP-11 and VAX-11. | 45 IPS read/write. At full data rate, 72,000 payload bytes/s before gaps and other overhead. | Head reads parallel rows. Consecutive records are separated by real travel through an interrecord gap. |
| TM78 controller and TU78 drive | VAX/VMS lists nine tracks with 1,600 PE or 6,250 GCR. | 125 IPS. Table 6–1 lists 200,000 or 781,250 bytes/s. | Change density without changing reel speed. Different bytes per second do not imply a different motor pitch. |
| TK50 | ½-inch, 600 ft cartridge. Serial serpentine, 22 tracks. MicroVAX II and several MicroPDP-11 configurations. | 75 IPS, 6,667 bits/in, up to 95 Mbytes formatted. DEC quotes 62.5 kB/s peak and 45 kB/s user data. | Follow one long lane, step the head and return along another. Reversal is ordinary progress. |

**Primary references for the table**

- [TU56 maintenance manual, introduction](https://bitsavers.org/pdf/dec/dectape/tu56/DEC-00-HRTC-D_TU56_Mantenance_Manual_Jan73.pdf#page=8) and [Section 3.2.2 on track pairing](https://bitsavers.org/pdf/dec/dectape/tu56/DEC-00-HRTC-D_TU56_Mantenance_Manual_Jan73.pdf#page=25). The [PDP-11 TMS-11 guide, Appendix F](https://www.bitsavers.org/pdf/dec/pdp11/typeset-11/EK-T11SY-OP-001_TMS-11_System_Managers_and_Usrs_Guide_Feb1975.pdf#page=107) gives the TC11 format. Other controllers use other formats.
- [PDP-11/44 technical manual](https://bitsavers.org/pdf/dec/pdp11/1144/1144_SystemTechMan.pdf#page=30) and [1982 Systems and Options Summary, TU58](https://www.bitsavers.org/pdf/dec/pdp11/catalogs/PDP-11_Systems_and_Options_Summary_April-June_1982.pdf#page=198). DEC's 262 KB and 256 KiB here represent the same byte count using different units.
- [TS11 technical manual, section 1.1](https://www.bitsavers.org/pdf/dec/magtape/ts11/EK-OTS11-TM-003_TS11techMan.pdf#page=13) and [specifications](https://www.bitsavers.org/pdf/dec/magtape/ts11/EK-OTS11-TM-003_TS11techMan.pdf#page=22). See also the [1981 Peripherals Handbook](https://www.bitsavers.org/pdf/dec/handbooks/EB-20443-20_Peripherals_Handbook_1981.pdf#page=115).
- [VAX/VMS I/O User's Reference Manual, Part I, chapter 6](https://www.bitsavers.org/pdf/dec/vax/vms/4.4/AA-Z600C-TE_VAX_VMS_4.4_IO_Users_Reference_Manual_Part1_198604.pdf#page=159) and [TU78 user guide](https://www.bitsavers.org/www.computer.museum.uq.edu.au/pdf/EK-0TU78-UG-002%20TU78%20Magnetic%20Tape%20Transport%20User%27s%20Guide.pdf#page=9). PE means phase encoding. GCR means group-coded recording.
- [1986 Supermicrosystems Handbook, p. 3-12](https://www.bitsavers.org/pdf/dec/vax/handbook/Supermicrosystems_Handbook_1986.pdf#page=57) and [TK50 technical manual, writing data](https://www.bitsavers.org/pdf/dec/magtape/tk50/EK-0TK50-TM-001_TK50_Tape_Drive_Subsystem_Technical_Manual_Jul85.pdf#page=36). The capacity belongs to a formatted cartridge under specified conditions.

## Four ways to read a track diagram

### TU56 · duplicated channels

```text
physical tracks       10
functional channels    5      timing   mark   data 0   data 1   data 2
recorded copies        2      each pair separated across the tape
```

The timing channel clocks transfers. The mark channel identifies portions of the format. The remaining channels carry three-bit characters. The controller sees one logical signal from each physical pair. The manual describes reduced sensitivity to debris and skew. This is an unusually good example of why counting stripes on a medium does not tell you how many independent signals you can record.

For the cited 16-bit PDP-11 layout, `578 × 256 × 2 = 295,936` bytes before filesystem reservations. DEC's quoted 33,300 three-bit characters per second at 93 IPS belongs to a different layer than that block capacity. One gives a channel rate, the other a logical volume size.

**Try it.** Request block 310, then 317, then 313. Track the last mark seen, wind toward the target, reverse when necessary, acquire a valid header, transfer a block and settle. Run this trace forward and backward. A large gap between addresses should cost motion. Let a simulated speck obscure one copy, then both. Label that a teaching model unless the exact electronic combining circuit has been reproduced.

### TU58 · small blocks, large seeks

Think of a list of addressed blocks on a long ribbon. On the cited mechanism there are 512 of them. A directory read and the following data read can be far apart even when the host issued two small requests. Track command time, positioning, read time, verification and host transfer individually. The `30 IPS` transport specification alone cannot tell you how long a program takes to load.

A useful display has **requested block**, **current block**, **direction** and **last completed transfer**. Put the activity light on the unit that is moving. Do not show a fictional second simultaneous stream on a single-controller TU58 pair.

### TS11 and TU78 · records separated by distance

A nine-track controller reads an eight-bit character plus parity across the width. See the [controller format diagrams](https://www.bitsavers.org/pdf/westernPeripherals/TC-151_QBus_Unformatted_TM11_Tape_Controller/91000497A_TC-151_Tape_Controller_Hardware_198108.pdf#page=59). The density in the TS11 example describes rows along the path. `45 × 1,600 = 72,000` rows per second during data. Multiplying by nine would count physical bit positions, including parity. Quoting that as nine payload bytes per row would be wrong.

In the [TS11 specification](https://www.bitsavers.org/pdf/dec/magtape/ts11/EK-OTS11-TM-003_TS11techMan.pdf#page=22) the minimum interrecord gap is 0.5 inch. At a constant 45 IPS that much tape travels past the head in about 11.11 ms. A practical operation can take longer. Ignore framing and stops for a first estimate,

`seconds ≥ bytes / 72000 + gaps × 0.5 / 45`.

| Same 8,192 payload bytes | Data time | Minimum internal gap time | Ideal lower bound |
| --- | ---: | ---: | ---: |
| One 8,192-byte record | 113.78 ms | 0 | 113.78 ms |
| Sixteen 512-byte records | 113.78 ms | 166.67 ms | 280.44 ms |

Times are rounded after calculation. The comparison excludes the gap after the final record, acceleration, preambles, retries and host stalls. It explains how one machine can move the same bytes with a different cadence. In an audio sketch, place the mechanical events from that schedule. Avoid triggering a clunk on every data row.

### TK50 · one long folded path

```text
pass 1    BOT ═══════════════════════════════▶ EOT
pass 2    BOT ◀═══════════════════════════════ EOT
pass 3    BOT ═══════════════════════════════▶ EOT
          schematic traversal order, independent of physical lane numbers
```

Direction changes select the other read/write cores. A 600 ft traverse at 75 IPS takes 96 seconds before turnaround overhead. Twenty-two idealized full-length traversals take 2,112 seconds, or 35 min 12 s. At DEC's nominal 45,000 user bytes/s, 95 million bytes would take about 35 min 11 s. The close result is a scale check with rounded catalog values. It cannot predict usable length, startup, host behavior, retries or a measured backup time.

The peak calculation also checks the organization. `75 × 6,667 / 8 ≈ 62,503` bytes/s. Multiplying by 22 would assume simultaneous lanes where the drive actually makes multiple passes. Use a bounded host buffer. On a simulated starvation, show a deceleration, a reposition if the selected mechanism requires one, and re-acquisition. Leave a clean continuous transfer alone.

## Preserve the difference between a file and a transport

The [SIMH magnetic tape format](https://simh.trailing-edge.com/docs/simh_magtape.pdf#page=1) describes an image as a sequence of data records and metadata. In its standard layout a record has a little-endian four-byte length, payload, a padding byte for odd counts and a matching trailing length. Tape marks are separate objects. This encoding can support forward and backward stepping in a file. The file's framing bytes and pad are simulator conventions. They do not describe where the physical machine put parity, gaps or transitions. A block image of DECtape has different needs.

For an original demonstrator, generate artificial record lengths and file marks locally. Make no assumption that the image contains PCM. A digital audio recorder with sampled channels and an error-management scheme is also distinct from these computer peripherals. Waterfall's [digital deck path](../../packages/waterfall-core/src/audio/tape-deck.ts) supplies no evidence of DEC peripheral emulation.

## A drive you could hear and inspect

1. **Host.** Emit timestamped load, locate, read, space, stop and rewind requests. Make a short list reproducible. Preserve queue order and distinguish end of file, end of medium and a failed read.
2. **Format.** Resolve the target into a reusable description of blocks, gaps, lanes or record marks. Report bytes and current logical position. A different sound preset must leave the returned bytes identical.
3. **Transport.** Integrate signed speed and tape length on a fixed clock. Derive each reel's angular speed from its own radius. Model acceleration and braking. Add a buffer loop or vacuum column only when documented for that transport. The [IBM 726 example](https://www.computerhistory.org/storageengine/tape-unit-developed-for-data-storage/) is evidence for a particular design.
4. **Sound.** As a creative approximation, separate steady air handling, rotational motor orders, a short actuator impulse and decaying cabinet modes. Drive them from measured or explicitly invented physical parameters. A motor order has frequency `n × RPM / 60`. The TS11 row rate of 72 kHz is not a speaker tone. Do not let the row rate alias into a whistle.
5. **Presentation.** A single app can display reel motion, current record, selected lane, direction and elapsed time. An optional sonification can map a successful read to a sound. Label it and route it explicitly. The graphics engine never fires the audio event.

**Acceptance exercise.** Run a contiguous read, a backward search, the two 8,192-byte cases and a serpentine turnaround. Compare requested and returned bytes, timestamped motion, mark count, lane and final position. Repeat with sound disabled and frame rate reduced. The trace must be unchanged. For acoustic authenticity, record a known drive with permission, log its mode and distance to the microphone, then compare motor orders and event timing. No vintage drive was recorded for this study.
