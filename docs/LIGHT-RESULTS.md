# Browser launch measurements · 1 January 2027

All times below are milliseconds. The light player has one live scene. The editor opens the simulator and its controls. The two workloads have different readiness tests.

## Editor

At 3440 × 1280 and 24 Mbit/s, matched runs compared Laptop mode at 4e1188388 with an intermediate build that moved the Quick shader set onto desktop Laptop links. Both measurements use completion of the fourth moving main frame. A matching pair ran on the same rental. These figures isolate the shader change before the later worker and weather changes.

| Browser | Pairs | GPUs | Baseline median | Quick median | Faster pairs |
| --- | ---: | ---: | ---: | ---: | ---: |
| Firefox with test preference | 33 | 25 | 38433 | 5978 | 33 |
| Opera | 30 | 25 | 22196 | 6983 | 30 |

The tests use hosted startup fixtures. The remote fixtures omit audio files and offline packaging. They do not verify a production release. The streamed editor candidate 19ed0d44309db102 added terrain reuse and on-demand rain. The figures below require four advancing main frames, reveal and a completed moving frame submitted after reveal. Each row includes successful Linux NVIDIA visits at 3440 × 1280 on the Laptop setting. The AMD column shows a separate headless run. The later build omitted unrelated sound settings from the initial terrain seed and enabled known tour stops. Its worker output was checked against the ordinary requested terrain. The editor times below predate that cleanup.

| Browser | GPUs | Cold visits | Cold median | Repeat median | AMD cold |
| --- | ---: | ---: | ---: | ---: | ---: |
| Firefox direct | 9 | 10 | 6162 | 2207 | 6201 |
| Firefox with test preference | 11 | 12 | 6161 | 2284 | — |
| Chrome | 10 | 10 | 6512 | 4230 | 6920 |
| Opera | 12 | 13 | 6397 | 4240 | 6087 |

Five failed or incomplete runs are excluded from those medians. Firefox direct ran out of memory on one GTX 1060 and did not complete on the RTX 3080 Ti or one RTX 5070 Ti. On that RTX 5070 Ti the separate Firefox test profile did not complete either, and Chrome failed on repeat.

For the RTX 3080 Ti, the editor measured 6624 ms in Firefox with the test preference, 9693 ms in Chrome and 9332 ms in Opera. The cold editor did not meet the 3000 ms target. An additional shader reduction was much slower and was discarded.

### Latest editor on integrated AMD

Build 924efe2112140c61 used Laptop mode with a 3440 × 1280 viewport and an 1100 × 409 canvas. Each cell is one completed motion measurement on the local Radeon. The bandwidth comparison uses separate runs. A higher transfer limit alone did not get the editor under three seconds.

| Browser | 24 Mbit/s cold | 24 repeat | 100 Mbit/s cold | 100 repeat |
| --- | ---: | ---: | ---: | ---: |
| Firefox | 4153 | 3002 | 4068 | 3295 |
| Chrome | 5403 | 3400 | 5090 | 3492 |
| Opera | 5804 | 3442 | 4765 | 3204 |

### Latest editor on NVIDIA

The same build ran on the Laptop setting under Linux at 24 Mbit/s. Firefox used the test preference for virtual displays. The GTX 1070 host had a Xeon E5-2630 v4. The RTX 3080 Ti host had a Xeon E5-2680 v4 and registered DDR4 memory. This was a separate rental from the earlier editor and player visits. These are viewport sizes. The simulator used a smaller internal canvas. Each cell reports cold and repeat times, in that order. Each browser ran 3440 × 1280 first, followed by 5120 × 1440 and then 3440 × 1440. A later cold profile may benefit from driver and OS caches. Treat the viewport comparisons as coverage checks. The four-second motion check and pause and resume run after the timed milestone.

| Model | Viewport | Canvas | Firefox | Chrome | Opera |
| --- | ---: | ---: | ---: | ---: | ---: |
| GTX 1070 | 3440x1280 | 1100x409 | 6961 / 2830 | 6645 / 4520 | 6700 / 3416 |
| GTX 1070 | 3440x1440 | 1100x460 | 3978 / 2343 | 5895 / 3754 | 6006 / 3686 |
| GTX 1070 | 5120x1440 | 1100x309 | 4180 / 2879 | 6150 / 3951 | 5560 / 3811 |
| RTX 3080 Ti | 3440x1280 | 1100x409 | 6198 / 2517 | 6802 / 5905 | 6811 / 5323 |
| RTX 3080 Ti | 3440x1440 | 1100x460 | 3831 / 2196 | 5679 / 5992 | 5520 / 5464 |
| RTX 3080 Ti | 5120x1440 | 1100x309 | 3693 / 2230 | 6418 / 7409 | 6253 / 7367 |

Of 36 completed visits, 6 reached the motion milestone below 3000 ms. There were 0 missing or unsuccessful visits in started browser runs.

All six sub-three-second results were repeat visits in Firefox. None of the 18 cold visits met the target. On the RTX 3080 Ti at 5120 × 1440, repeat visits in Chrome and Opera took 7409 ms and 7367 ms despite reusing cached assets. A repeat visit is not guaranteed to be faster.

#### Where the cold editor spends time

The following milestones share one navigation clock. The work overlaps. Each value is elapsed time, in milliseconds. A terrain reply can arrive during shader compilation. The remaining gap includes waiting for GPU work and the first moving frames. No single column is an isolated CPU or GPU duration.

| GPU at 3440 × 1280 | Browser | Mbit/s | Script | Mesh | App | Terrain | Reveal | Motion |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| AMD integrated | Chrome | 24 | 1646 | 1875 | 2874 | 4481 | 5338 | 5403 |
| AMD integrated | Firefox | 24 | 1840 | 2074 | 3027 | 3441 | 3836 | 4153 |
| AMD integrated | Opera | 24 | 2628 | 3632 | 3648 | 4900 | 5743 | 5804 |
| AMD integrated | Chrome | 100 | 509 | 588 | 2014 | 2477 | 5024 | 5090 |
| AMD integrated | Firefox | 100 | 654 | 724 | 2261 | 2530 | 3808 | 4068 |
| AMD integrated | Opera | 100 | 1700 | 2367 | 2561 | 3847 | 4685 | 4765 |
| GTX 1070 | Chrome | 24 | 1630 | 1856 | 4226 | 5741 | 6565 | 6645 |
| GTX 1070 | Firefox | 24 | 1731 | 1961 | 3507 | 5877 | 6552 | 6961 |
| GTX 1070 | Opera | 24 | 1619 | 1848 | 4109 | 5408 | 6603 | 6700 |
| RTX 3080 Ti | Chrome | 24 | 1616 | 1845 | 3195 | 4107 | 6198 | 6802 |
| RTX 3080 Ti | Firefox | 24 | 1685 | 1915 | 3022 | 5304 | 5898 | 6198 |
| RTX 3080 Ti | Opera | 24 | 1624 | 1851 | 3189 | 4145 | 6223 | 6811 |

The streamed terrain was reused on 31 of 36 completed NVIDIA visits in this group. The next editor experiment should measure how much work can be deferred until after the opening scene, with separate checks for saved scenes and the first edit. A three-second full editor is still unproven.

## Light player

The timer starts at navigation and ends on the first advancing frame after four moving frames with visible controls and a pause and resume cycle. “Late” counts times of 3000 ms or longer. “Late reset” covers the longer sequence that also turns, zooms and resets the camera. The maximum is the slowest measured visit. Every result includes a completed control check. A missing report is not a passing time.

The suite uses a loopback server sharing 24 Mbit/s across requests. A new browser profile starts each cold run. Repeat visits reuse that profile. The main suite ran 3440 × 1280 first and 5120 × 1440 second on the NVIDIA hosts. A cold profile can still encounter a warm driver cache. This excludes browser process startup and public-network latency. The Firefox direct path on some Linux virtual displays stalled before the first submitted frame completed. Compatibility uses the player’s own pixel copy into a 2D canvas with normal presentation preferences. Firefox test preference changes the browser’s presentation preference for the test only. Both keep WebGPU rendering. Chrome and Opera use Vulkan with WebGPU enabled. The suite enabled WebGPU explicitly, including a Firefox blocklist override. Driver cache state was uncontrolled. None of these tests measure physical display scanout.

NVIDIA hosts ran Linux under Xvfb with Firefox 162.0.2, Google Chrome 159.0.8154.112 and Opera 143. The AMD machine used Firefox 161, Chrome 154 and Opera 143. The capped fixture uses player-1b7f173d437cda8f.js. The native option uses player-f9e4c3e5527cab33.js. They share the same 507648-byte compressed ravine mesh. The integrated player and camera controls are included in both. Results are measured samples, not guarantees about other laptops or operating systems.

The multi-resolution suite recorded 3391 completed NVIDIA visits across 31 models. The capped matrix has all six sizes, cold and repeat, in Firefox compatibility, Chrome and Opera for 31 models. The native matrix has the same coverage for 31 models. The table includes successful visits from incomplete runs and retries.

### Coverage and misses

These counts include both rendering budgets. The primary NVIDIA group uses Firefox compatibility, Chrome and Opera. The additional NVIDIA group uses the Firefox test preference. The AMD group includes both direct Firefox and compatibility. These are visit totals, so repeated machines carry more weight. P95 uses nearest rank.

| Group | Visits | Median | P95 | Max | Late | Late reset |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| NVIDIA primary · cold | 1292 | 1200 | 2325 | 9490 | 16 | 56 |
| NVIDIA primary · repeat | 1292 | 774 | 2137 | 3984 | 7 | 36 |
| NVIDIA test preference · cold | 404 | 1166 | 1603 | 3466 | 6 | 6 |
| NVIDIA test preference · repeat | 403 | 757 | 841 | 1687 | 0 | 0 |
| AMD · cold | 48 | 878 | 1231 | 1270 | 0 | 0 |
| AMD · repeat | 48 | 538 | 706 | 791 | 0 | 0 |

For the primary NVIDIA group, 2561 of 2584 completed visits reached interaction below 3000 ms. The no-report count for that group is 116. All no-report cases are excluded from timing statistics. A fast card alone did not guarantee a fast start. On one RTX 4090, Chrome at native 5120 × 1440 completed the first frame at 2027 ms, four moving frames at 3298 ms and the pause and resume cycle at 3574 ms.

### Native ultrawide examples

These are cold visits from specific rentals, including the Xeon E5-2690 v4 DDR4 system with the RTX 3080 Ti. The two GTX 1660 systems show how much the host can matter. The slowest scaled Firefox run on the Core i3-6098P took 9490 ms at 3440 × 1280. The WebGPU device became available at 8689 ms and the landscape at 3929 ms. A smaller canvas alone cannot address that wait.

| GPU | CPU | Viewport | Firefox compatibility | Chrome | Opera |
| --- | ---: | ---: | ---: | ---: | ---: |
| RTX 3080 Ti | Xeon® E5-2690 v4 | 3440x1280 | 1471 | 1578 | 1641 |
| RTX 3080 Ti | Xeon® E5-2690 v4 | 3440x1440 | 1280 | 1419 | 1472 |
| RTX 3080 Ti | Xeon® E5-2690 v4 | 5120x1440 | 1343 | 1705 | 1701 |
| GTX 1060 | Xeon® E5-2697A v4 | 3440x1280 | 1261 | 1463 | 1766 |
| GTX 1060 | Xeon® E5-2697A v4 | 3440x1440 | 1235 | 1265 | 1713 |
| GTX 1060 | Xeon® E5-2697A v4 | 5120x1440 | 1270 | 1718 | 2259 |
| GTX 1660 | Core™ i3-6098P | 3440x1280 | 3219 | 2361 | 1839 |
| GTX 1660 | Core™ i3-6098P | 3440x1440 | 3026 | 2355 | — |
| GTX 1660 | Core™ i3-6098P | 5120x1440 | 3419 | 2746 | 2358 |
| GTX 1660 | Xeon® E5-2673 v4 | 3440x1280 | 1500 | 1323 | 1360 |
| GTX 1660 | Xeon® E5-2673 v4 | 3440x1440 | 1370 | 863 | 862 |
| GTX 1660 | Xeon® E5-2673 v4 | 5120x1440 | 1341 | 1043 | 1089 |

### NVIDIA cold runs on verified interruptible Vast hosts

| Mode | GPUs | Visits | Median | P95 | Max | Late | Late reset |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| capped · Firefox compatibility | 31 | 232 | 1233 | 1708 | 9490 | 5 | 6 |
| capped · Firefox test preference | 31 | 222 | 1154 | 1646 | 3466 | 6 | 6 |
| capped · Chrome | 31 | 222 | 1158 | 2484 | 3178 | 2 | 12 |
| capped · Opera | 31 | 227 | 1159 | 2284 | 2915 | 0 | 9 |
| native · Firefox compatibility | 31 | 212 | 1262 | 1751 | 3419 | 6 | 6 |
| native · Firefox test preference | 29 | 182 | 1180 | 1521 | 1643 | 0 | 0 |
| native · Chrome | 31 | 198 | 1082 | 2398 | 3685 | 3 | 13 |
| native · Opera | 31 | 201 | 1078 | 2427 | 2947 | 0 | 10 |

### NVIDIA repeat runs

| Mode | Visits | Median | P95 | Max | Late | Late reset |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| capped · Firefox compatibility | 232 | 766 | 836 | 1478 | 0 | 0 |
| capped · Firefox test preference | 222 | 722 | 840 | 1175 | 0 | 0 |
| capped · Chrome | 222 | 1100 | 2623 | 3726 | 5 | 13 |
| capped · Opera | 227 | 863 | 2065 | 2846 | 0 | 6 |
| native · Firefox compatibility | 212 | 775 | 843 | 1199 | 0 | 0 |
| native · Firefox test preference | 181 | 773 | 843 | 1687 | 0 | 0 |
| native · Chrome | 198 | 818 | 2456 | 3984 | 2 | 11 |
| native · Opera | 201 | 694 | 2212 | 2900 | 0 | 6 |

### Native resolution by viewport

| Viewport | Firefox compatibility max | Chrome max | Opera max | Firefox test preference max |
| --- | ---: | ---: | ---: | ---: |
| 3440x1280 | 3219 | 3070 | 2192 | 1641 |
| 5120x1440 | 3419 | 3574 | 2947 | 1643 |
| 1920x1080 | 3212 | 2116 | 1172 | 1576 |
| 3440x1440 | 3026 | 2734 | 1927 | 1550 |
| 2560x1440 | 3147 | 2371 | 1629 | 1603 |
| 3840x2160 | 3401 | 3685 | 2851 | 1584 |

The distribution below combines the three primary browser modes across NVIDIA hosts, using cold native visits only.

| Viewport | Visits | Median | P95 | Max | Late | Late reset |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 3440x1280 | 103 | 1390 | 2050 | 3219 | 2 | 2 |
| 5120x1440 | 103 | 1274 | 2577 | 3574 | 2 | 10 |
| 1920x1080 | 102 | 908 | 1523 | 3212 | 1 | 1 |
| 3440x1440 | 101 | 1227 | 1873 | 3026 | 1 | 2 |
| 2560x1440 | 101 | 1115 | 1629 | 3147 | 1 | 1 |
| 3840x2160 | 101 | 1279 | 2795 | 3685 | 2 | 13 |

### Integrated AMD Radeon

The local workstation used a Ryzen 9 7950X3D integrated Raphael GPU with RADV, isolated headless profiles and a shared machine under a single idle-priority CPU allocation. It is an integrated graphics test, not a physical laptop. These are cold native runs, with one browser-profile pair per size and mode.

| Viewport | Firefox direct | Chrome | Opera | Firefox compatibility |
| --- | ---: | ---: | ---: | ---: |
| 3440x1280 | 1169 | 597 | 585 | 1075 |
| 5120x1440 | 1037 | 611 | 640 | 1021 |
| 1920x1080 | 1025 | 477 | 825 | 1030 |
| 3440x1440 | 1010 | 562 | 575 | 1177 |
| 2560x1440 | 1023 | 489 | 487 | 970 |
| 3840x2160 | 1002 | 688 | 674 | 1270 |

### Native GPU results

Each cell shows the slowest cold time for that model and browser. A dagger marks incomplete coverage of the six cold and six repeat visits. A dash means no valid cold measurement. Different rentals of the same model may have different CPUs, drivers and RAM.

| GPU | Firefox compatibility | Chrome | Opera | Firefox test preference |
| --- | ---: | ---: | ---: | ---: |
| GTX 1060 | 1270 | 1972 | 2259 | 1308 |
| GTX 1070 | 1393 | 744 | 924 | 1303 |
| GTX 1070 Ti | 1393 | 762 | 954 | 1310 |
| GTX 1080 | 1210 | 578 | 775 | 1187 |
| GTX 1080 Ti | 1399 | 796 | 913 | 1262 |
| GTX 1660 | 3419 | 2795 | 2358 | 1566 |
| GTX 1660 S | 1436 | 1998 | 2293 | 1338 |
| GTX 1660 Ti | 1811 | 1268 | 1390 | 1643 |
| RTX 2060 | 1459 | 1902 | 2022 | 1369 |
| RTX 2070 | 1368 | 1005 | 1094 | 1359 |
| RTX 3050 | 977 | 1627 | 1771 | 969 |
| RTX 3060 | 1331 | 1033 | 1164 | 1229 |
| RTX 3060 Ti | 1840 | 2855 | 2851 | — |
| RTX 3070 | 1298 | 1996 | 2427 | 1269 |
| RTX 3070 Ti | 1233 | 1843 | 1957 | 1142 |
| RTX 3080 | 991 | 579 | 611 | 1005 |
| RTX 3080 Ti | 1471 | 1822 | 1808 | — |
| RTX 3090 | 1421 | 2329 | 2809 | 1420 |
| RTX 3090 Ti | 1576 | 902 | 1044 | 1510 |
| RTX 4060 | 1490 | 1230 | 1344 | 1455 |
| RTX 4060 Ti | 967 | 2168 | 2571 | 953 † |
| RTX 4070 | 1106 | 2551 | 2659 | 1094 |
| RTX 4070 Ti | 1576 | 1278 | 1484 | 1630 |
| RTX 4080 | 1591 | 1185 | 1307 | 1486 |
| RTX 4090 | 1812 | 3685 | 2947 | 1239 |
| RTX 5060 | 1280 | 1646 | 1866 | 1236 |
| RTX 5060 Ti | 1153 | 2398 | 2577 | 1103 |
| RTX 5070 | 1418 | 1623 | 1407 | 1198 |
| RTX 5070 Ti | 1501 | 1238 | 1405 | 1548 † |
| RTX 5080 | 1597 | 1164 | 1398 | 899 |
| RTX 5090 | 919 | 1655 | 1747 | 940 |

### Capped GPU results

Each cell shows the slowest cold time for that model and browser. A dagger marks incomplete coverage of the six cold and six repeat visits. A dash means no valid cold measurement. Different rentals of the same model may have different CPUs, drivers and RAM.

| GPU | Firefox compatibility | Chrome | Opera | Firefox test preference |
| --- | ---: | ---: | ---: | ---: |
| GTX 1060 | 1335 | 1854 | 2070 | 1315 |
| GTX 1070 | 1235 | 693 | 936 | 1331 |
| GTX 1070 Ti | 1296 | 733 | 906 | 1312 |
| GTX 1080 | 1273 | 589 | 739 | 1225 |
| GTX 1080 Ti | 1298 | 750 | 941 | 1204 |
| GTX 1660 | 9490 | 3178 | 2332 | 3466 |
| GTX 1660 S | 1496 | 2013 | 1994 | 1346 |
| GTX 1660 Ti | 1719 | 1275 | 1310 | 1646 |
| RTX 2060 | 1417 | 2945 | 1673 | 1393 |
| RTX 2070 | 1382 | 893 | 1119 | 1342 |
| RTX 3050 | 944 | 1514 | 1627 | 990 |
| RTX 3060 | 1550 | 1912 | 1777 | 1309 |
| RTX 3060 Ti | 1729 | 3028 | 2708 | 1861 |
| RTX 3070 | 1270 | 1946 | 1970 | 1246 |
| RTX 3070 Ti | 1728 | 1784 | 1659 | 1064 |
| RTX 3080 | 974 | 585 | 639 | 967 |
| RTX 3080 Ti | 1277 | 1726 | 1855 | 1275 |
| RTX 3090 | 2124 | 2484 | 2359 | 1408 |
| RTX 3090 Ti | 1640 | 970 | 1051 | 1201 |
| RTX 4060 | 1390 | 1174 | 1305 | 1381 |
| RTX 4060 Ti | 1589 | 2566 | 2444 | 960 |
| RTX 4070 | 1080 | 2472 | 2185 | 1094 |
| RTX 4070 Ti | 1601 | 1322 | 1457 | 1498 |
| RTX 4080 | 1723 | 1237 | 1275 | 1383 |
| RTX 4090 | 1240 | 2755 | 2777 | 994 |
| RTX 5060 | 1216 | 1633 | 1750 | 1209 |
| RTX 5060 Ti | 1111 | 2325 | 2130 | 1144 |
| RTX 5070 | 1376 | 1739 | 1695 | 1278 |
| RTX 5070 Ti | 1360 | 1221 | 1292 | 1232 |
| RTX 5080 | 1615 | 2620 | 2915 | 1738 |
| RTX 5090 | 1129 | 1625 | 1432 | 727 |

### Additional laptop and ultrawide viewports

These separate visits use native pixels, including the 5120 × 1600 and 3840 × 1080 viewports. They are excluded from the six-size totals above. Firefox direct uses the standard presentation preference, with WebGPU enabled. A dash indicates no completed measurement.

| GPU | Viewport | Firefox compatibility cold / repeat | Chrome | Opera | Firefox direct |
| --- | ---: | ---: | ---: | ---: | ---: |
| GTX 1060 | 5120x1600 | 1298 / 775 | 2173 / 2108 | 2525 / 1814 | — / — |
| GTX 1060 | 3840x1600 | 1221 / 748 | 1570 / 1688 | 1713 / 1460 | — / — |
| GTX 1060 | 3840x1080 | 1176 / 748 | 1179 / 1321 | 1302 / 1026 | — / — |
| GTX 1060 | 2560x1080 | 1167 / 759 | 908 / 905 | 1087 / 699 | — / — |
| GTX 1060 | 2560x1600 | 1275 / 761 | 1178 / 1152 | 1420 / 1012 | — / — |
| GTX 1060 | 1366x768 | 1137 / 727 | 499 / 379 | 600 / 396 | — / — |
| RTX 3080 Ti | 5120x1600 | 2623 / 1006 | 1674 / 701 | 1998 / 677 | 2547 / 925 |
| RTX 3080 Ti | 3840x1600 | 2252 / 832 | 1211 / 747 | 993 / 581 | 2628 / 834 |
| RTX 3080 Ti | 3840x1080 | 2372 / 809 | 970 / 482 | 973 / 509 | 1638 / 816 |
| RTX 3080 Ti | 2560x1080 | 1630 / 811 | 957 / 398 | 833 / 447 | 2921 / 793 |
| RTX 3080 Ti | 2560x1600 | 1670 / 809 | 1083 / 524 | 906 / 506 | 4886 / 794 |
| RTX 3080 Ti | 1366x768 | 1715 / 844 | 895 / 372 | 655 / 389 | 3269 / 1134 |

82 of 84 completed additional visits finished the pause and resume cycle below 3000 ms. There were 12 unsuccessful or missing visits in started browser runs.

| GPU | Browser | Result | Visits |
| --- | ---: | ---: | ---: |
| GTX 1060 | Firefox direct | Missing output | 4 |
| GTX 1060 | Firefox direct | Timed out | 8 |

On the second RTX 3080 Ti, Firefox direct needed 4886 ms at 2560 × 1600 and 3269 ms at 1366 × 768. The corresponding device acquisition marks were 4281 and 2967 ms from navigation. On the GTX 1060 virtual display, direct presentation timed out before four moving frames. The remaining scheduled pairs produced no output when that browser run ended. All 72 additional visits in the three primary modes finished the pause and resume cycle inside three seconds.

### Exceptions and limits

| Model | Pixels | Browser | Viewport | Visit | Motion | Interaction | Reset |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX 3060 Ti | capped | Chrome | 3840x2160 | cold | 2595 | 3028 | 3661 |
| GTX 1660 | capped | Chrome | 3840x2160 | cold | 2778 | 3178 | 3655 |
| GTX 1660 | capped | Firefox compatibility | 3440x1280 | cold | 9289 | 9490 | 9791 |
| GTX 1660 | capped | Firefox compatibility | 5120x1440 | cold | 2911 | 3111 | 3411 |
| GTX 1660 | capped | Firefox compatibility | 3440x1440 | cold | 2989 | 3191 | 3491 |
| GTX 1660 | capped | Firefox compatibility | 2560x1440 | cold | 3239 | 3440 | 3741 |
| GTX 1660 | capped | Firefox compatibility | 3840x2160 | cold | 2918 | 3119 | 3420 |
| GTX 1660 | capped | Firefox test preference | 3440x1280 | cold | 2954 | 3149 | 3450 |
| GTX 1660 | capped | Firefox test preference | 5120x1440 | cold | 3181 | 3381 | 3682 |
| GTX 1660 | capped | Firefox test preference | 1920x1080 | cold | 3089 | 3289 | 3591 |
| GTX 1660 | capped | Firefox test preference | 3440x1440 | cold | 2993 | 3194 | 3396 |
| GTX 1660 | capped | Firefox test preference | 2560x1440 | cold | 3199 | 3400 | 3701 |
| GTX 1660 | capped | Firefox test preference | 3840x2160 | cold | 3266 | 3466 | 3767 |
| RTX 5080 | capped | Chrome | 5120x1440 | repeat | 2804 | 3257 | 3927 |
| RTX 5080 | capped | Chrome | 3840x2160 | repeat | 3044 | 3532 | 4277 |
| RTX 4070 | capped | Chrome | 3840x2160 | repeat | 2656 | 3119 | 3811 |
| RTX 4090 | capped | Chrome | 5120x1440 | repeat | 2835 | 3356 | 4178 |
| RTX 4090 | capped | Chrome | 3840x2160 | repeat | 3107 | 3726 | 4561 |
| GTX 1660 | native | Firefox compatibility | 3440x1280 | cold | 3020 | 3219 | 3523 |
| GTX 1660 | native | Firefox compatibility | 5120x1440 | cold | 3219 | 3419 | 3719 |
| GTX 1660 | native | Firefox compatibility | 1920x1080 | cold | 3011 | 3212 | 3512 |
| GTX 1660 | native | Firefox compatibility | 3440x1440 | cold | 2826 | 3026 | 3329 |
| GTX 1660 | native | Firefox compatibility | 2560x1440 | cold | 2946 | 3147 | 3444 |
| GTX 1660 | native | Firefox compatibility | 3840x2160 | cold | 3207 | 3401 | 3708 |
| RTX 4090 | native | Chrome | 3440x1280 | cold | 2729 | 3070 | 3583 |
| RTX 4090 | native | Chrome | 5120x1440 | cold | 3298 | 3574 | 4627 |
| RTX 4090 | native | Chrome | 5120x1440 | repeat | 2851 | 3104 | 3821 |
| RTX 4090 | native | Chrome | 3840x2160 | cold | 3386 | 3685 | 4528 |
| RTX 4090 | native | Chrome | 3840x2160 | repeat | 3418 | 3984 | 4804 |

The late visits listed above come from the six-size set. Adding the separate laptop and ultrawide cases gives 3540 visits below 3000 ms out of 3571 completed visits. Across both suites 3469 finished the longer camera sequence within that budget. These totals include the additional Firefox test profile and repeated hosts.

Runner failures and interrupted outputs count separately. Provisioning failures that never reached a browser produced no measurements. Completed cases and missed reports are retained in the local study directory. The 3440 × 1280 preliminary player pilot used different builds and is excluded from the tables. In that pilot, Firefox default direct presentation failed on some hosts, including the DDR4 RTX 3080 Ti. The virtual-display workaround does not prove that default Firefox presentation works on the user’s computer.

Across the six-size runs, 197 planned visits in started browser runs did not produce a valid measurement. The per-model tables above include completed reruns, and the following counts retain the original attempts.

| Model | Pixels | Mode | Result | Visits |
| --- | ---: | ---: | ---: | ---: |
| GTX 1070 Ti | capped | Chrome | missing output | 12 |
| GTX 1070 Ti | native | Chrome | missing output | 12 |
| GTX 1660 | native | Opera | missing output | 6 |
| RTX 3060 Ti | native | Firefox test preference | missing output | 12 |
| RTX 3080 Ti | native | Firefox test preference | missing output | 12 |
| RTX 3090 Ti | capped | Chrome | missing output | 12 |
| RTX 3090 Ti | capped | Firefox compatibility | missing output | 4 |
| RTX 3090 Ti | capped | Firefox test preference | missing output | 12 |
| RTX 3090 Ti | capped | Opera | missing output | 12 |
| RTX 4060 Ti | capped | Firefox test preference | missing output | 12 |
| RTX 4060 Ti | capped | Opera | missing output | 2 |
| RTX 4060 Ti | native | Firefox test preference | missing output | 3 |
| RTX 5070 | native | Chrome | missing output | 12 |
| RTX 5070 | native | Firefox test preference | missing output | 12 |
| RTX 5070 | native | Opera | missing output | 12 |
| RTX 5070 Ti | native | Firefox test preference | missing output | 6 |
| RTX 5080 | native | Chrome | missing output | 12 |
| RTX 5080 | native | Firefox compatibility | missing output | 8 |
| RTX 5080 | native | Firefox test preference | missing output | 12 |
| RTX 5080 | native | Opera | missing output | 12 |

See [Light player and editor startup](LIGHT-PLAYER.md) for commands, profile differences and measured milestones.
