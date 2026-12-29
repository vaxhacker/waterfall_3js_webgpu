import type { AsciiArt } from '@waterfallsim/studio/ui/ascii-picture'

/** The falls at Waterfall Co., seventy-eight columns wide. A row of `ink` says
 * what each character is: star, moon, rock, water, the edge of the water,
 * foam, pool or ring. Only the water moves. */
const rows = [
  '           .        \'    \'                      .     \'\'    aaaaaa   * *',
  '   *      +                     .                     \'   .d888888b.  .',
  '  ____________      ____         .            \'  .        (88888888)',
  '__|.:#|.:+#|:#______|.:#___                +      ____.   \'Y888888P`    ______',
  ':#|.:#|.:+#|:-|:#|:#|.:#|:#_____(a888a88888a)__   |.:#    . """"""      |:#|.:',
  ':#|.:#|.:+#|:#|:#|:#|.:#|:#|.:#|(:HH: :8||: )+#___|.:#                  |:#|.:',
  ':#|.:#|.:+#|:#|:#|:#|.:#|:#|.:#|(|H#:::8||| )+#|:#|.:#__________________|:#|.:',
  ':#|.:%|-::%|:%|:#|:#|.:%|:-|.:#|(|##|::#||| )+#|:#|.:#|:#|.:+#|:#|:#|.:#|:#|.:',
  ':%|.:%|.::%|:%|:%|:%|.:%|:%|.:#|(|#8|::#:#| )+#|:#|.:%|:#|.:+#|:#|:#|.:#|:%|.:',
  ':%|.:%|.::%|:%|:%|:%|.:%|:%|.:%(8|#8|::#:8H  )%|:#|.-%|:#|.:+#|-#|:#|.:#|:%|-:',
  '.:|.:+|.::+|:+|:%|:%|.:+|:%|(88888888888888||888)%|.:%|.:|.:+#|:#|:#| .:|:%|',
  '.:| .:|.::+|.:|:+|:+|.:+|:+|(|||8|H8|:|||||::|H#)%| .:|.:|  .:|.:|.:| .:|:+|',
  ' .| .:|  .:|.:|:+|.:| .:|.:|(H|:#||#|:||||||||H#)%| .:\' .|  .:|.:|.:\'  .|-+',
  ' .\'  .|  .:\' .|.:|.:| .:|.:(|#| #||H.....:||||##|)\'  .\' .   \' \' .\' .\'  .|.:',
  ' .\'  .   \' \' .|.:\' .\'  ..:ooOooooooooOOOOoooooo::..:.   .   \' \' .\' .\'  .|.:',
  '-------               -.:oooOO88OOO8888888OO888o::oooo::.   -~~~-',
  '     (   --(--~~(~~~(-          :oooooo::...:o:::.       )   )~~~-)     )--~~~',
  '      (       (      (     (    (            )    )     )   -~=)==~~-  )   ---',
  '    (        (       (      (     (        )     )    --)~======)===~~~~-)',
] as const
const ink = [
  '           s        s    s                      s     ss    mmmmmm   s s',
  '   s      s                     s                     s   mmmmmmmmmm  s',
  '  rrrrrrrrrrrr      rrrr         s            s  s        mmmmmmmmmm',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrr                s      rrrrs   mmmmmmmmmm    rrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrreeeeeeeeeeeeerr   rrrr    s mmmmmm      rrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrewwwwwwwwwwwerrrrrrrrr                  rrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrewwwwwwwwwwwerrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrewwwwwwwwwwwerrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrewwwwwwwwwwwerrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrewwwwwwwwwwwwwerrrrrrrrrrrrrrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrrrrrrrrrreeeeeeeeeeeeeeeeeeeeerrrrrrrrrrrrrrrrrrrr rrrrrr',
  'rrr rrrrrrrrrrrrrrrrrrrrrrrrewwwwwwwwwwwwwwwwwwwerr rrrrrr  rrrrrrrrr rrrrrr',
  ' rr rrr  rrrrrrrrrrrr rrrrrrewwwwwwwwwwwwwwwwwwwerr rrr rr  rrrrrrrrr  rrrr',
  ' rr  rr  rrr rrrrrrrr rrrrrewwwwwwwwfffffwwwwwwwwer  rr r   r r rr rr  rrrr',
  ' rr  r   r r rrrrr rr  ffffffffffffffffffffffffffffff   r   r r rr rr  rrrr',
  'ppppppp               pffffffffffffffffffffffffffffffffff   ppppp',
  '     o   ppoppppopppop          ffffffffffffffffff       o   oppppo     oppppp',
  '      o       o      o     o    o            o    o     o   pppoppppp  o   ppp',
  '    o        o       o      o     o        o     o    ppopppppppoppppppppo',
] as const

const title = [
  ' aab  .,  ab                     .dPY       88 "8P aaaP    aabP ,aPba  Yaaaaa,',
  '  8b .8b  P  ,a,, a8,  ,a, ,,.,,,88,  ,a,,  8P d8  .8P     d8P  8b  "   88  88',
  '  88 P88 P aP  8P 8P a8`d8 d8P`` 8P a8` 8P d8  8P  d8      d8   \'888,  d8badP`',
  '  d8P \'8P  8P d8 .8P 88`   88   d8  88 .8P 88 d8P  88   a  88  a   88  88',
  '   P   P   PPPPP  PP"\'PPP` PP   88  "PPPPY PP YPY PPPPPPP PPP  PbdPP  PPPP',
  '                                8P',
] as const

export const waterfall: AsciiArt = {
  label: 'WaterfallLISP, under a waterfall between basalt columns in the moonlight',
  rows, ink, title,
}
