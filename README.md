# GTAIM6

An open-city 3D action game that runs in the browser (three.js).

## Play

Open `index.html` in a modern browser. It loads the pictures from `assets/art.js`, so keep the `assets` folder next to it.
(With GitHub Pages turned on for this repository it can also be played on a phone.)

Served from a web address (GitHub Pages, for example) it can be installed: use Add to Home Screen on a phone,
or the install button in the address bar on a computer. It then opens like an app and runs without a connection.

## Build from source

The source is in `src/`. It needs Python 3 and Node 20 or later, and nothing to install.

```sh
python3 src/build.py   # writes index.html (the game) and src/game.out.js (the script alone)
sh tools/check.sh      # every check, as CI runs it
```

`index.html`, `sw.js` and `assets/art.js` are build output: change the files in `src/`, run the build and commit the result.
CI fails when they don't match the source.

### Checks

`tools/check.sh` runs, in order:

1. `python3 src/build.py --check`: the committed `index.html` and `assets/` match the source
2. a parse of the built script
3. `node dup.js` (from `src/`): no name is declared twice
4. `node --test tests/*.test.js`: unit tests for the save layer, frame timing, the resolution governor and key names
5. ESLint (`eslint.config.mjs`) on the built script: no undefined or unused names

GitHub Actions runs the same script on every pull request (`.github/workflows/check.yml`).

### How the source fits together

All game files share one scope: `build.py` joins them into a single script, in this order.

- `save.js`, `timing.js`, `keys.js` – small helpers with no game state, tested in `tests/`
- `surf.js` – brick, stone, pavement and puddle shaders
- `game.js` – the core: city, people, cars, missions, HUD
- `engine*.js`, `art.js`, `modules/*.js` – feature modules, inserted into the core in the order of `MODULES` in `build.py`

A module can change a core function by wrapping it:

```js
const _tick5 = tick;
tick = dt => { _tick5(dt); updateMyFeature(dt); };
```

so a module may only rely on modules listed before it. New features go in `src/modules/` as their own file.

- `page.html` – the page: markup and base styles, with placeholders the build fills
- `glass.css`, `theme.css`, `ui.css` – styles added to the page in that order
- `vendor/three.min.js` – the bundled three.js (r180)
- `sw.js` – the service worker the build fills in (offline play); `manifest.webmanifest` and `assets/icons` make it installable
- `assets/fonts` – Barlow Condensed and Pixelify Sans (SIL Open Font License, see the OFL files there)
