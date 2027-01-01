# How Divalicious was made

1. `orchids.png` is [Haeckel's plate 74](https://commons.wikimedia.org/wiki/File:Haeckel_Orchidae.jpg), 1904, at full size. `cutorchid.py` works out what the plain paint behind the flowers looks like, everywhere, and takes it away.
2. `grade.py` prints the flowers again. Dark goes to plum, middle to wine, light to old gold, and leaves stay green.
3. `skin.png` and `half.png` are the two sides of [Elsie Lower's fig](https://commons.wikimedia.org/wiki/File:Pomological_Watercolor_POM00001045.jpg), 1910. `figs.py` follows an outline drawn by hand, and also makes the velvet.
4. `pack.py` writes `themes/divalicious/art.css`.
