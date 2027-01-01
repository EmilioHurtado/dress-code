# Dress Code for iPhone and Mac

The same themes as the browser extension, in an app of their own: Claude and ChatGPT edge to edge on an iPhone, and a window with no browser bar on a Mac. The iPhone app brings a Safari add-on too.

They aren't in the App Store yet, so for now you build them yourself. You need a Mac with Xcode 26, [Node](https://nodejs.org), and an Apple account. A free one is enough.

## Build one

1. Get the project, and open Terminal in its folder.
2. Pack the themes: `node apps/tools/looks.mjs`. Do it again whenever a theme changes.
3. For an iPhone, give your copy its own name: `node apps/tools/name.mjs com.yourname.dresscode`. Apple lets only one person use each name.
4. Open `apps/DressCodeForSafari.xcodeproj`.
5. Pick what to build at the top of the window: **DressCodeForSafari** for iPhone (iOS 26.2 or later), or **Dress Code for Mac** (macOS 14 or later).
6. For an iPhone, click the project, then **Signing & Capabilities**, and choose your own team for both targets. The Mac app needs no team.
7. Press Run.

With a free Apple account, an app you put on your iPhone stops opening after 7 days. Press Run again to renew it.

## Where things are

- `App/` is the iPhone app. `Room.swift` is the page itself, and `FittingRoom.swift` is where you swipe through themes.
- `Mac/` is the Mac app.
- `Extension/` is the Safari add-on. It hands Safari style files. No script of ours runs in a chat there.
- `App/stage.js` runs in the apps' pages. It puts the theme on and tells it when the page is busy. It doesn't keep what you write, or send it anywhere.
- `tools/looks.mjs` makes `Looks/`, `Shared/looks.json`, `Mac/stage-mac.js` and `Mac/pictures/` from the themes, so change a theme in `themes/`, never here.

## Good to know

- You sign in on Claude's or ChatGPT's own page.
- Google doesn't allow signing in to Gemini inside other apps, so Gemini works there only without an account. Use the browser extension for it.
- Before you share a change, check that your own team didn't get saved in the project file: `git diff apps/DressCodeForSafari.xcodeproj`.

Unofficial. Not made or endorsed by Anthropic, OpenAI or Google.
