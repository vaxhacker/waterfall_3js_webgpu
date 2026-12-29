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
  ' 8   8  d8b  88888 8888 88b  8888  d8b  8    8     d88  d88 88b  8 88b  88888',
  ' 8   8 8   8   8   8    8  8 8    8   8 8    8    8    8    8  8 8 8  8   8',
  ' 8 8 8 88888   8   888  88P  888  88888 8    8    \'88, 8    88P  8 88P    8',
  ' 8d8b8 8   8   8   8    8 8  8    8   8 8    8       8 8    8 8  8 8      8',
  ' \'P P\' 8   8   8   8888 8  8 8    8   8 8888 8888 88P   88P 8  8 8 8      8',
] as const

export const waterfall: AsciiArt = {
  label: 'WaterfallScript, under a waterfall between basalt columns in the moonlight',
  rows, ink, title,
}
