# How Swallowed was made

The pictures go in `src/`. All of them are free for anyone to use.

| File | Picture |
| --- | --- |
| `ducreux.jpg`, `ducreux-all.jpg` | [Joseph Ducreux, Self-Portrait, Yawning](https://commons.wikimedia.org/wiki/File:Joseph_Ducreux_(French)_-_Self-Portrait,_Yawning_-_Google_Art_Project.jpg), by 1783. His face up close, and all of him |
| `angler.jpg` | [Humpback anglerfish](https://commons.wikimedia.org/wiki/File:Humpback_anglerfish.png), August Brauer, 1906 |
| `cleves.jpg` | [The Mouth of Hell, Hours of Catherine of Cleves](https://commons.wikimedia.org/wiki/File:Creatures_detail,_from-_Master_of_Catherine_of_Cleves_-_Mouth_of_Hell;_Final_Absolution_-_Google_Art_Project_(cropped).jpg), about 1440 |
| `brouwer.jpg` | [Adriaen Brouwer, The Bitter Potion](https://commons.wikimedia.org/wiki/File:The_Bitter_Potion_(SM_1076).png), about 1636 to 1638 |
| `pomo.jpg` | [The hellmouth, set design from Il Pomo d'Oro](https://www.metmuseum.org/art/collection/search/341709), Mathäus Küsel after Ludovico Ottavio Burnacini, 1668 |
| `acheron.jpg` | [Simon Marmion, The Beast Acheron](https://commons.wikimedia.org/wiki/File:Simon_Marmion_(Flemish,_active_1450_-_1489)_-_The_Beast_Acheron_-_Google_Art_Project.jpg), 1475 |

1. `fall.py` is the fall. Each picture gets a jaw: the mouth is an ellipse, and everything round it moves out of the way when it opens. The next picture hangs inside. After six of them the camera is exactly where it began.
2. `yawn.py` lets Ducreux finish his yawn.
3. `bite.py` pulls the anglerfish's teeth and sets them again in two rows.
4. `sign.py` is the same fish, chewing, 20 points tall.
5. `pack.py` puts it all in the theme.

Before it went in, the film was checked against the rule for people who can have seizures (WCAG 2.3.1). No part of it flashes more than three times in a second.
