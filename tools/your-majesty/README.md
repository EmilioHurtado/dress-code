# How Your Majesty was made

Louis XIV was a dancer. He danced the Sun in the *Ballet de la Nuit* when he was fourteen, and it stuck. So this is his portrait, doing what he was best at.

1. `king.png` is [Rigaud's portrait](https://collections.louvre.fr/en/ark:/53355/cl010066115), 1701. `cut.py` lifts the king off the painting.
2. `rig.py` cuts him into cape, thighs, calves, shoes and cane, and walks him through twelve steps. The red heels are his own.
3. `cast.py` cuts out everyone else: [Raphael's two cherubs](https://commons.wikimedia.org/wiki/File:Raffaels_Angels.jpg), [Fra Angelico's trumpet angel](https://commons.wikimedia.org/wiki/File:Fra_Angelico_-_Angel_Playing_a_short_trumpet_or_clarion,_detail_from_the_Linaiuoli_Triptych,_1433,_not_brightened.jpg), and the curtain and crown from behind the king.
4. `pack.py` takes the gold lilies off his robe and writes `themes/your-majesty/art.css`.
