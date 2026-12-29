import { html } from 'lit'

// One fixed plate in the device's shadow root. The host sets the ink and opacity.
// The white cuts expose the highlights on the brushed metal.
export const engraving = html`<svg class="engraving" viewBox="0 0 1000 700" preserveAspectRatio="none"
  aria-hidden="true" focusable="false" fill="currentColor" stroke-linejoin="round" stroke-linecap="round">
  <defs>
    <pattern id="shale" width="11" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-19)">
      <path d="M0 1H11M0 5H11" stroke="currentColor" stroke-width="1.6"/>
    </pattern>
    <pattern id="basalt" width="7" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
      <path d="M1 0V11M5 0V11" stroke="currentColor" stroke-width="1.9"/>
    </pattern>
    <g id="fir">
      <path stroke="#fff" stroke-width="1.5" paint-order="stroke" d="M0-131l5 22-3-1 9 14-6-2 6 10 5 4-9-1 3 8 9 7-10-2 8 9-5-1 13 10-11-2 6 6-14-4
      10 8 8 1-5 2 12 10-15-4 4 6-12-6 7 9 18 9-12-1 7 7-25-9L2 1h-5l1-25-26 9 7-6-14 2 14-8 9-9-17 5 10-10-9 2
      15-12 4-7-13 5 7-9-9 2 18-14-10 3 8-8-8 2 13-16-8 3 8-12-5 1 8-14-4 2z"/>
      <path fill="#fff" d="M-1-108L0-85 5-77-2-82ZM-2-72L-14-57-3-65-1-37ZM3-63L17-50 7-54Z
        M-5-54L-22-38-10-45ZM2-48L22-37 7-41 5-32ZM-4-37L-21-22-6-30Z"/>
    </g>
    <g id="grove">
      <use href="#fir" transform="translate(11 0) scale(.46 .55)"/>
      <use href="#fir" transform="translate(41 -3) scale(-.88 .85)"/>
      <use href="#fir" transform="translate(70 5) scale(.6 .66)"/>
      <use href="#fir" transform="translate(90 1) scale(.42)"/>
      <use href="#fir" transform="translate(114 -7) scale(-.77 .99)"/>
      <use href="#fir" transform="translate(139 -1) scale(.5 .74)"/>
      <use href="#fir" transform="translate(154 6) scale(-.42 .49)"/>
    </g>
    <g id="ledge" fill="#fff">
      <path d="M0 0Q41-13 114-9Q43-8 0 0M20 2Q83-10 134-5Q83-6 20 2M41 6L98-3 117-1 99-1Z
        M10 11L31 5 24 9ZM89 5L126 1 135 5 125 3Z"/>
    </g>
    <g id="chute">
      <path fill="#fff" d="M0 0Q24-8 46 0C74 44 41 138 87 213L-17 217C13 161-17 38 0 0"/>
      <path d="M0 0C-14 50 17 136-17 217C12 173 3 83 1 70Q-4 19 0 0M7-1C-2 57 26 99 4 186C30 113 2 56 7-1
        M23 3C40 45 11 136 31 201C17 131 45 58 23 3M45 0C63 41 31 151 87 213C44 144 72 40 45 0
        M39 3C50 52 25 138 56 195C33 125 57 35 39 3M25 102Q20 168 49 214Q26 164 25 102"/>
      <path fill="none" stroke="currentColor" stroke-width="1.2" d="M11 9q8 41 6 76M15 1q7 22 5 58M20 9q3 20 2 28
        M34 7q4 22-1 61m-1 15q-4 45 5 71M52 47q-4 68 9 102M15 139q-2 34-17 62M12 184l-5 16"/>
    </g>
    <g id="spume">
      <path fill="#fff" d="M0 1Q-8-15 4-18Q-1-30 13-29Q10-48 25-44Q30-62 47-52Q49-35 61-39Q76-49 77-30
        Q101-31 93-13Q106-14 106 2Z"/>
      <path d="M1 0Q-8-13 5-18Q1-28 13-29Q-1-30 3-20Q-11-15 1 0M14-26Q11-46 27-42Q30-57 44-52
        Q28-60 24-45Q10-48 14-26M47-36Q54-45 64-40Q76-49 79-29Q75-46 63-37Q54-43 47-36M74-21Q86-35 92-23
        Q86-31 74-21M31-29Q39-42 48-28Q38-39 31-29M4-6Q9-19 19-14Q8-17 4-6"/>
      <path stroke="currentColor" stroke-dasharray="1 5" stroke-width="2" fill="none" d="M6-31q2-17 15-23m29-6q13 6 16 13M81-37q10-2 18 9"/>
    </g>
  </defs>

  <g style="transform-origin:center;transform:scaleX(var(--engraving-zoom,1))">
    <!-- High country and the tree line -->
    <g opacity=".62">
      <path d="M0 86L79 63 106 70 188 1 236 49 248 46 313 89 380 68 407 75 449 49 487 58 542 11 585 57 626 41
        646 50 702 28 742 71 814 21 861 41 876 34 1000 95V187H0Z" fill="url(#shale)"/>
      <path d="M116 71L187 0 228 61 205 39 192 48 171 35ZM267 109L380 67 405 85 375 75 342 101 340 88ZM429 105L544 9
        590 64 558 41 567 68 542 45 515 92 520 58 479 89 496 65ZM620 82L703 27 742 76 708 49 698 73 691 44Z"/>
      <path d="M0 72L63 74 125 120 219 88 251 116 295 122 352 150 434 163 479 152 565 160 670 95 718 108 768 68 874 107
        926 74 1000 71V202H0Z" fill="#fff"/>
      <use href="#grove" transform="translate(234 170) scale(.55 .35) rotate(11)"/>
      <use href="#grove" transform="translate(403 183) scale(-.45 .23)"/>
      <use href="#grove" transform="translate(562 173) scale(.49 .31) rotate(-12)"/>
      <use href="#grove" transform="translate(656 148) scale(.74 .42) rotate(-16)"/>
    </g>
    <path d="M388 133q8-6 18 0-1-11 16-15-13 7-14 20-12-7-20-5M442 109q9-2 12 4 3-12 16-10-11 2-15 14-5-7-13-8
      M518 131q7-5 13-1 2-10 14-10-9 2-13 14-6-6-14-3"/>
    <path fill="none" stroke="currentColor" stroke-width="1.7" d="M58 62h145m15 0h40m316 6h163M269 93h96m-68 5h48
      m324-5h158M99 107h122m-33 7h97m386-4h111M360 161h170m-204 6h100m59 2h115m-201 4h75"/>

    <!-- Split basalt, undercut by the river -->
    <path fill="url(#basalt)" d="M0 122L100 93 123 119 175 130 229 111 274 168 354 176 596 173 713 136 756 127
      772 94 821 79 854 99 1000 64V546H0Z"/>
    <path d="M0 103L105 81 123 118 73 121 16 159 87 139 128 149 142 180 151 144 215 133 193 145 177 199 212 185
      235 139 267 176 338 175 285 205 272 300 257 331 259 231 215 248 185 323 190 255 128 285 103 353 104 276 54 302
      0 294V246L102 205 64 204 0 215ZM1000 87L921 106 859 155 811 162 777 205 717 215 715 282 693 208 660 220 600 171
      663 165 702 131 755 116 814 75 870 94 933 45 1000 38ZM1000 160L930 192 907 231 886 225 856 281 867 197 791 232
      802 298 785 271 783 237 760 239 738 309 740 222 853 165 890 173 943 143 1000 121Z"/>
    <path d="M0 212L87 187 143 191 205 162 252 156 210 168 148 196 84 193 0 226ZM0 251L89 220 132 220 230 190
      133 232 93 227 0 260ZM695 177L798 119 878 101 785 128ZM751 227L857 164 888 170 1000 124 1000 131 888 177
      859 171ZM791 252L897 216 1000 166 1000 175 900 220Z" fill="#fff"/>
    <use href="#grove" transform="translate(-7 120) scale(1.24 .91)"/>
    <use href="#grove" transform="translate(270 167) scale(-.93 1.04) rotate(9)"/>
    <use href="#grove" transform="translate(722 146) scale(1.38 .98) rotate(-12)"/>

    <!-- Water sheets, with breaks in the lip and a rock in the curtain -->
    <path d="M276 255L307 176 334 168 365 176 392 165 461 177 539 170 556 177 611 162 665 171 702 243 647 220 595 185
      562 192 584 376H303L335 189Z"/>
    <use href="#chute" transform="translate(301 184) scale(.69 .98)"/>
    <use href="#chute" transform="translate(340 180) scale(1.9 1.27)"/>
    <use href="#chute" transform="translate(489 181) scale(-1.68 1.66)"/>
    <use href="#chute" transform="translate(477 178) scale(1.21 1.62)"/>
    <use href="#chute" transform="translate(557 181) scale(.67 .77)"/>
    <use href="#chute" transform="translate(594 175) scale(1.09 .93)"/>
    <path d="M367 384L378 306 391 264 410 273 411 298 448 345 425 327 436 403 391 355 402 421Z"/>
    <path d="M378 374L383 301 395 271 392 300 409 318 390 313ZM411 309L426 333 428 364Z" fill="#fff"/>

    <!-- A shelf dividing the upper and lower falls -->
    <path d="M0 338L122 284 185 296 260 275 269 307 250 329 318 341 333 383 391 387 401 415 359 478 257 509 0 547Z
      M552 372L611 323 651 341 720 288 782 301 826 252 898 296 1000 231V570L581 519 607 444Z" fill="#fff"/>
    <path d="M0 338L122 284 185 296 260 275 269 307 250 329 318 341 333 383 391 387 401 415 359 478 257 509 0 547Z
      M552 372L611 323 651 341 720 288 782 301 826 252 898 296 1000 231V570L581 519 607 444Z" fill="url(#shale)"/>
    <path d="M0 364L139 302 208 306 259 275 200 327 280 339 310 369 266 345 210 346 194 405 193 356 68 424 120 371
      0 409ZM76 448L183 405 264 381 302 404 365 392 340 423 301 417 274 441 229 442 147 502 177 451 94 472 0 520 0 457Z
      M549 371L606 320 644 346 705 323 678 353 627 361 671 389 743 353 799 364 853 327 912 320 1000 262V326L978 317
      923 371 935 331 885 381 903 340 833 358 773 401 766 377 735 397 723 450 711 386 641 446Z"/>
    <use href="#ledge" transform="translate(0 169) rotate(-16)"/>
    <use href="#ledge" transform="translate(84 203) rotate(-10)"/>
    <use href="#ledge" transform="translate(702 170) rotate(-24)"/>
    <use href="#ledge" transform="translate(871 181) rotate(-13)"/>
    <use href="#ledge" transform="translate(143 339) scale(.8 .69) rotate(-14)"/>
    <use href="#ledge" transform="translate(679 370) scale(.76 .72) rotate(-10)"/>
    <use href="#grove" transform="translate(15 352) scale(1.46 1.53) rotate(-8)"/>
    <use href="#grove" transform="translate(997 285) scale(-1.53 1.39) rotate(-9)"/>
    <use href="#fir" transform="translate(713 335) scale(.75 .8)"/>
    <use href="#fir" transform="translate(688 337) scale(.5 .49)"/>

    <path d="M219 392Q260 375 306 381T365 397L391 428 412 462 379 474 251 405Z
      M544 372Q580 359 627 368T688 379L712 415 634 430 578 400Z"/>
    <use href="#spume" transform="translate(231 390) scale(.87 1.13)"/>
    <use href="#spume" transform="translate(289 402) scale(.83 .66)"/>
    <use href="#spume" transform="translate(556 373) scale(.81 .57)"/>
    <use href="#spume" transform="translate(604 367) scale(.69 .75)"/>
    <path fill="#fff" d="M256 376Q308 390 343 379L368 400 279 400ZM572 372Q620 381 653 357L668 392 560 388Z"/>
    <use href="#chute" transform="translate(276 387) scale(.56 .73)"/>
    <use href="#chute" transform="translate(385 398) scale(-1.64 .8)"/>
    <use href="#chute" transform="translate(626 369) scale(-.76 .85)"/>
    <use href="#chute" transform="translate(637 379) scale(.99 .91)"/>
    <path d="M701 399Q731 383 760 382L790 389 810 423 784 415 773 460 763 420 717 413Z"/>
    <use href="#chute" transform="translate(786 388) scale(-.54 .72)"/>

    <path d="M232 382Q242 369 258 378Q244 374 232 382M267 383Q304 377 322 385Q301 375 267 383M291 389Q313 383 326 393Q315 380 291 389
      M548 372Q565 362 586 364Q567 359 548 372M624 378Q656 367 672 384Q663 367 624 378"/>
    <!-- Mist and reflected currents -->
    <path d="M0 536L266 534 373 498 566 496 744 519 1000 572V700H0Z" fill="#fff"/>
    <use href="#spume" transform="translate(237 545) scale(1.35 1.1)"/>
    <use href="#spume" transform="translate(334 537) scale(.89 1.63)"/>
    <use href="#spume" transform="translate(397 510) scale(.77 1.05)"/>
    <use href="#spume" transform="translate(445 523) scale(1.4 1.69)"/>
    <use href="#spume" transform="translate(558 531) scale(.95 1.22)"/>
    <use href="#spume" transform="translate(627 554) scale(1.81 1.22)"/>
    <g fill="none" stroke="currentColor" stroke-width="2">
      <path d="M204 545q38-7 73-2m12 2h44m-140 8q88-8 214 0m19 0h95m-78-15h72m37 0h118m-316-10h94m16-12h111m-60 8h101
        M557 560h219m-154 7h73m-331 6h149m41 0h89m-327-12h79m-174 19h138m434-4h-67m11 11h136"/>
      <path d="M252 576q126 1 196 18t151 3q23-4 52-3m-273-9q106 22 191 4M310 600q99 0 168 17t175 0q50-7 105-5
        M445 600q99 14 211-1M254 617q58-10 156 9m131 6q75-1 130-11m-168 19q101 2 241-20m-526 6q99-11 197 11
        M292 631q65 0 180 27t327-3M359 637q171 33 287 12m-455 29q141-17 282 0t235-7m-396 16q148 16 228 11"/>
    </g>
    <path d="M320 652Q415 648 529 685Q439 667 320 652M479 569Q590 585 716 571Q556 581 479 569
      M364 546Q466 540 534 547ZM528 663Q585 671 694 654Q594 673 528 663M282 594Q326 578 426 607Q344 589 282 594
      M300 569Q356 560 421 571Q353 565 300 569M670 606Q623 615 553 614Z"/>
    <path d="M0 495L132 428 206 457 229 490 276 501 315 564 232 569 333 581 368 610 274 603 282 622 362 642 410 700H0Z
      M1000 366L932 406 875 407 794 463 811 495 729 536 731 561 660 596 732 601 695 632 566 671 520 700H1000Z"/>
    <path fill="#fff" d="M0 534L128 455 211 473 233 524 202 485 132 463ZM48 533L129 478 111 516 116 492ZM95 547L167 490
      206 504 165 500ZM124 570L216 535 271 507 297 547 269 520 246 544 207 546ZM241 593L321 587 344 596ZM111 628L224 603
      188 616 253 622 101 672 167 637ZM163 699L284 642 324 655 275 653ZM334 676L286 669 356 665 387 699Z
      M759 555L837 500 827 479 928 428 1000 422 923 443 839 486 859 504ZM808 545L931 469 956 488 1000 465
      957 498 926 483ZM700 588L833 543 804 571 910 534 824 577 758 580 779 565ZM762 605L879 576 1000 526 891 585Z
      M642 666L826 615 816 635 949 599 1000 615 942 612 808 648 819 624ZM705 680L799 653 733 678Z"/>
    <use href="#ledge" transform="translate(190 525) scale(.72 1) rotate(-9)"/>
    <use href="#ledge" transform="translate(-8 607) scale(1.6 1.3) rotate(-15)"/>
    <use href="#ledge" transform="translate(9 662) rotate(-20)"/>
    <use href="#ledge" transform="translate(194 686) scale(.75 1) rotate(-13)"/>
    <use href="#ledge" transform="translate(814 516) rotate(-25)"/>
    <use href="#ledge" transform="translate(818 571) scale(1.3 .96) rotate(-19)"/>
    <use href="#ledge" transform="translate(660 650) scale(1.28 .8) rotate(-20)"/>
    <use href="#ledge" transform="translate(791 665) scale(1.7 1.6) rotate(-14)"/>
    <use href="#grove" transform="translate(-23 523) scale(1.26 1.23) rotate(-11)"/>
    <use href="#grove" transform="translate(1040 473) scale(-1.52 1.85) rotate(-10)"/>
  </g>
</svg>`
