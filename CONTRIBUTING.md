# Add things to Dress Code

Anyone can. You don't need to code for the first two.

- [Share a theme you made](#share-a-theme-you-made)
- [Tell us something looks wrong](#tell-us-something-looks-wrong)
- [Write one by hand](#write-one-by-hand), in CSS
- [Look after the gallery](#look-after-the-gallery)

## Share a theme you made

1. Make it in the [theme maker](https://emiliohurtado.github.io/dress-code/make.html) and click **Share it**. The file lands in your downloads.
2. Open [the form](https://github.com/EmilioHurtado/dress-code/issues/new?template=theme.yml) and drop the file in. You need a free GitHub account.
3. A robot checks the file and replies with pictures of how it looks. If something is wrong it says what.
4. A person takes a look. Once they say yes, it is in the gallery for everyone.

### What goes up

- **Your own picture, or one that's out of copyright.** Name the original either way, and link to it.
- **You can read on it.** Go wild on the home screen and while Claude thinks. Go quiet when there are words.
- **It's kind.** Nothing hateful, nothing sexual, nobody's face without their say.
- **It's honest.** The cause link goes where it says it goes.

A theme file holds colors, a typeface, up to two pictures and the label. No code. [`dress.js`](dress.js) reads it and writes every rule itself, so a theme from a stranger can change how the page looks and nothing else. It can't hide a button, call another site or read a word.

## Tell us something looks wrong

Claude changes often, and themes can slip. [Tell us here](https://github.com/EmilioHurtado/dress-code/issues/new?template=problem.yml). A screenshot helps the most.

## Write one by hand

Offshore, Uphill and the others that come with Dress Code are CSS, and you can go as far as you like.

1. Copy the project with **Fork**, and load your copy in your browser (steps 2 to 4 of [Get it](README.md#get-it)).
2. Make a folder, `themes/your-theme/`, with a `theme.css` in it. This much already works:

   ```css
   html[data-mode]{
     --dc-page:#10202e; --dc-panel:#1a3043; --dc-deep:#0a1620;   /* the room */
     --dc-q:#fff3dc; --dc-a:#e9e1d0; --dc-mute:#a3b3b6;          /* your words, Claude's words, small print */
     --dc-head:#f2a65e; --dc-mark:#c67a3c;                       /* the accent */
     --dc-sheet:#1a3043; --dc-line:#38536a;
     --dc-read:Charter,Georgia,serif; --dc-show:Cochin,Georgia,serif;
   }
   ```
3. Add a `preview.webp`, 640 by 360, for the menu, and a bigger one at `site/hang/your-theme.webp`, 1240 by 775, for the gallery.
4. Copy the entry for Fern in `themes.json` and change it to yours: the name, the line, where the picture is from, your cause, and the list of files.
5. Click the bow tie and pick your theme. Refresh Claude after each change.
6. When you like it, send a pull request.

**Where things live**

| | |
| --- | --- |
| `shared/colors.css` | turns your few colors into every color Claude uses |
| `shared/page.css` | the reading layout |
| `shared/picture.css` | clears away the flat panels, so a picture reaches every edge. List it after `page.css` if your theme has one |
| `shared/quiet.css` | hides Claude's tools until you reach for them |
| `themes/offshore/theme.css` | copy the `html:has(…)` lines near the top to tell home, thinking and reading apart |
| `apps/` | the iPhone and Mac apps. They pack the same themes, so a theme you write works there too |
| `tools/` | the scripts that cut the figures out, gave them joints and raised the sea. `tools/pack.py` puts pictures inside a theme |

**Two rules, because chats are private:** no scripts, and nothing loaded from other sites. Pictures go inside the theme.

Start every name with `--dc-`, so it can never clash with one of Claude's own. The same goes for the names of animations.

## Look after the gallery

When a theme comes in, the robot replies with pictures of it. Check the picture, the name and both links. If it's good, add the label **add to gallery**. It goes up by itself, the maker gets a thank you, and the post closes. To take one down, delete its file from `gallery/`.
