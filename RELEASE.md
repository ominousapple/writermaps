# How to publish

Checked against Obsidian's own pages on 2026-12-27. Since May 2026 plugins are submitted on https://community.obsidian.md, not with a pull request.
Read [Submit your plugin](https://docs.obsidian.md/Plugins/Releasing/Submit+your+plugin) again before starting, because this may change.

## 1. Decide (only you can)

- **Name.** Done: **WM Writer Maps** (shown to people), id `writer-maps`. Free on 2026-12-28; check again just before submitting. The id can never be changed after publishing. Keep the `.storymap` ending, or maps you already have stop opening.
- **Author** in `manifest.json`. Done: `ominousapple`.
- **LICENSE.** Done: MIT. Anyone may use, share and change it.
- **Support.** Submitting means promising to look after it.

## 2. Try it out first (one or two weeks)

1. Use it yourself in the practice vault, then in a copy of a real one.
2. Put it on GitHub as below and make a release, but do not submit yet.
3. Ask 5 to 10 writers to try it with the BRAT plugin, which installs straight from GitHub. Ask for one Mac and one Linux user: only Windows has been tested.
4. Try a `.riv` exported from a **free** Rive account. Rive adds a splash screen to those, and how it looks on a map has not been tested.

## 3. Put it on GitHub

The repository is this `plugin` folder on its own: `README.md`, `LICENSE` and `manifest.json` must be at the top. Do not upload `test-vault`, `archive` or `proof`.

    npm run ready        (runs every check, and says what is missing)

Commit `package-lock.json` too. Do not commit `main.js`; the release builds it.

## 4. Make a release

1. Put the same version in `manifest.json`, `package.json` and `versions.json`.
2. Make a tag that is exactly that version, such as `1.0.0`, with no `v`, and push it.
3. GitHub builds it (`.github/workflows/release.yml`) and makes a **draft** with `main.js`, `manifest.json` and `styles.css`, plus proof that they came from this code.
4. Install the draft's files in a practice vault, then press Publish.

## 5. Submit

1. Sign in at https://community.obsidian.md with your Obsidian account and connect GitHub.
2. Plugins > New plugin > the repository address > accept the rules > Submit.
3. Automatic checks usually answer within minutes. Fix any errors and release a higher version. Warnings do not stop it.
4. Once it passes, it should be in Obsidian within a day.

**What reviewers may ask about**

| Question | Answer |
|---|---|
| The canvas menu uses something unofficial | One method, in `src/obsidian/canvas.ts`. Checked before use, put back when the plugin is turned off, and three official ways do the same |
| `main.js` is 4 MB | The Rive player (WebAssembly) is inside, so nothing is ever downloaded. It only plays `.riv` files people add. The plugin draws everything else itself and never makes `.riv` data; `npm run ready` checks this |
| It lists all files in the vault | Only names, to find maps and pieces |

## 6. After that

- Announce it in the Obsidian forum (Share & showcase) and Discord, with a short clip of zooming from the stars into the inn. That is what no other map plugin shows.
- Every later version is checked too. A version that fails can be taken out of the search, so run `npm run ready` and the tests in `HANDOFF.md` each time.
- When Obsidian has a new version, run `obsidian.mjs` first: the canvas menu is the most likely thing to break.

## When Rive is updated

`npm run ready` stops until this is done, because a new Rive can contain other software.

1. On https://github.com/rive-app/rive-wasm open the tag of the new version. `wasm/build_wasm.sh` (the `PREMAKE_HEAVY_FLAGS` line) says which parts are switched on.
2. `wasm/submodules` there points to the exact `rive-runtime` commit. Its `dependencies` and `scripting` folders name each library and version.
3. Copy the licence of anything new or changed into `THIRD-PARTY.md`, unchanged. Already known: versions after 2.61.0 add **Opus** (BSD, notice required).
4. Change the "Checked for" line in `THIRD-PARTY.md`, and add new names to `NOTICES` in `ready.mjs`.
