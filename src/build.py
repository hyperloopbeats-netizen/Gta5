#!/usr/bin/env python3
"""Build the game: python3 src/build.py (from anywhere).

python3 src/build.py --check only checks that the committed index.html matches the source.

The game is one script made of plain files that share a single scope:
  save.js, timing.js, keys.js   small helpers with tests in tests/, loaded first
  surf.js                       brick, stone, pavement and puddle shaders
  game.js                       the core: city, people, cars, missions, HUD
  MODULES below                 feature modules, inserted into the core in this order
  loading.js                    the loading screen; build.py puts a step between modules so it can be drawn

A module can replace a core function by wrapping it, for example
  const _tick5 = tick; tick = dt => { _tick5(dt); ... };
so a module may only rely on modules listed before it.

page.html is the page around the script. Its placeholders are filled with
the CSS files, three.js (vendor/three.min.js) and the script.

Writes index.html at the root of the repository (the game, one self-contained page)
and src/game.out.js (the script alone, for the checks).
"""
import hashlib
import json
import os
import sys

SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(SRC)
HELPERS = ['save.js', 'timing.js', 'keys.js', 'fx-math.js', 'surf.js', 'shader-one.js']
CORE = 'game.js'
# (file, what the loading screen says while it runs)
MODULES = [
    ('engine.js', 'Reflections and vehicles'),            # reflections, sparks, vehicle damage, motorcycle and helicopter
    ('engine3.js', 'Sky, facades and weapons'),           # sky, facades, car detail, weather audio, movement, guns, stores, partner
    ('engine4.js', 'Controls'),                           # glass HUD and touch controls
    ('engine5.js', 'Crews and venues'),                   # ballistics and glass, armed citizens, gangs and crews, big venues
    ('engine6.js', 'The map'),                            # map kernel and venue crews
    ('art.js', 'Pictures'),                               # pictures cut from the supplied art (written to assets/art.js, see ART_FILE)
    ('engine7.js', 'Streets'),                            # one world from the art, denser streets
    ('engine8.js', 'Light and the beach'),                # richer light, walk-in places, daily life, the beach
    ('engine9.js', 'Towers, crowds and music'),           # towers, casino, posters, crowd, music, camera, finishing pass, frame budget
    ('engine10.js', 'Your home and the hills'),           # home, the hills, the west side, the long beach
    ('engine11.js', 'Indoors and radio'),                 # indoors, radio, solid people, street fights, quality settings
    ('modules/dialog.js', ''),                            # dialogs and settingBtn(); after engine11, which builds the Settings tab
    ('engine12.js', 'Traffic'),                           # solid traffic, carjacking, tills, more guns
    ('engine13.js', 'Residents and gardens'),             # falls, residents, gardens, casino tables, fixtures, hunger
    ('engine14.js', 'Homes, lots and garages'),           # residence, parking lots, body shops, stadium gates, routed citizens, car and bike detail
    ('engine15.js', 'Birds and street life'),             # drying puddles, full-detail traffic, Lucia, gun panic, birds and street items, home together
    ('modules/vehicle-steps.js', ''),
    ('modules/car-lights.js', ''),
    ('modules/water.js', ''),
    ('modules/gpu-recovery.js', ''),
    ('modules/controls.js', ''),
    ('modules/key-hints.js', ''),
    ('modules/controls-card.js', ''),
    ('modules/shop-stats.js', ''),
    ('modules/mixer.js', ''),
    ('modules/haptics.js', ''),
    ('modules/gamepad.js', ''),
    ('modules/save-slots.js', ''),
    ('modules/install.js', ''),
    ('modules/act2.js', ''),
    ('modules/retry.js', ''),
    ('modules/accessibility.js', ''),
    ('modules/tutorial.js', ''),
    ('modules/photo-mode.js', ''),
    ('modules/achievements.js', ''),
    ('modules/vfx.js', ''),
    ('modules/hud.js', ''),
    ('modules/world-upgrade.js', 'Upgrading Saltline'),
    ('modules/player-ragdoll.js', ''),
    ('modules/ghost.js', 'Ghost afterlife and hospital wake-up'),
    ('modules/holiday.js', 'Holiday lights and decor'),
    ('modules/swim-upgrade.js', 'Pool and ocean swimming'),
    ('modules/gas-stations.js', 'Gas stations and traffic'),
    ('modules/beach-holiday-fireworks.js', 'Beach holiday decor and fireworks'),
    ('modules/destructibles.js', ''),
    ('modules/weapons-upgrade.js', 'Upgrading optics and weapons'),
    ('modules/biker-ragdoll.js', 'Adding biker ragdoll physics'),
    ('modules/bird-hunt.js', 'Adding bird hunting effects'),
    ('modules/map-drop.js', 'Adding map teleport and drop animations'),
    ('modules/home-experience.js', 'Upgrading home TV, bath, and lighting'),
    ('modules/lucia-ragdoll.js', 'Adding Lucia touch and ragdoll physics'),
    ('modules/entry-traffic-peds.js', 'Upgrading vehicle entry, traffic flow, and crowds'),
    ('modules/pipeline.js', 'Optimizing render pipeline'),
    ('modules/law-arsenal.js', 'Upgrading police pursuit & heavy arsenal'),
    ('modules/blast-ragdoll.js', 'Adding blast ragdoll & vehicle impact physics'),
    ('modules/gun-fx-ammo.js', 'Syncing weapon ammo & gunplay FX'),
    ('modules/lucia-actions.js', 'Adding Lucia commands & parkour moves'),
    ('modules/drone-cam.js', 'Setting up drone chase camera'),
    ('modules/multiplayer.js', 'Connecting Saltline Online'),
    ('modules/gun-visuals.js', 'Tracers and muzzle blasts'),
    ('modules/wall-damage.js', ''),
    ('modules/hd-audio.js', 'HD sound'),
    ('modules/police-upgrade.js', 'Police waves and barricades'),
    ('modules/lucia-dock.js', ''),
    ('modules/travel-bubble.js', ''),
    ('modules/home-front.js', ''),
    ('modules/hud-tidy.js', 'Top HUD tidy-up'),
    ('modules/shop-upgrade.js', ''),
    ('modules/yard-breakables.js', ''),
    ('modules/headlights.js', ''),
    ('modules/home-damage.js', 'Home damage and repair'),
    ('modules/extras.js', ''),
    ('modules/city-fill.js', 'Parks and buildings for empty lots'),
    ('modules/glass-blood.js', 'Glass and blood'),
    ('modules/pro-aim.js', 'Pro aim'),
    ('modules/comic-police.js', 'Comic police chases'),
    ('modules/prison.js', 'Saltline State Prison'),
    ('modules/arrest.js', 'Arrests and booking'),
    ('modules/car-jack.js', 'Police pull you out of a stolen car'),
    ('modules/ammo-app.js', 'Ammo app on the phone and at the desk'),
    ('modules/swat-command.js', 'SWAT and the command post'),
    ('modules/police-breach.js', 'Police tactics and breaching'),
    ('modules/hospital-life.js', 'Hospital staff'),
    ('modules/lucia-commando.js', 'Lucia commando'),
    ('modules/job-card.js', 'Prison or a job'),
    ('modules/park-life.js', 'Courts, cafes and lights by the parks'),
    ('modules/airport.js', 'Saltline International Airport'),
    ('modules/media-tv.js', 'Your own songs and videos on the TV, and TV from bed'),
    ('modules/holo-glasses.js', 'Holo glasses'),
    ('modules/factory-islands.js', 'Saltline Motors and Saltline Silicon islands'),
    ('modules/theatre-island.js', 'The Saltline Grand theatre island'),
    ('modules/south-islands.js', 'Bus & Mail Depot, Rail Depot and the Superpark'),
    ('modules/rail-lines.js', 'The Harbour Rail and the Sky Link'),
    ('modules/boxing.js', 'Boxing'),
    ('modules/parkour.js', 'Jumping onto things, climbing, vaulting and flips'),
    ('modules/body-language.js', 'Head turns, watch and phone'),
    ('modules/cam-fit.js', 'Home cameras keep both of you in view'),
    ('modules/home-meals.js', 'Dinner at home'),
    ('modules/dog-manners.js', 'Biscuit keeps out of the furniture'),
    ('modules/bbq-burgers.js', 'Burgers on the grill'),
    ('modules/grocery-stores.js', 'Grocery stores'),
    ('modules/tree-areas.js', 'Taller trees and groves in the empty spaces'),
    ('modules/sun-core.js', 'The Digital Sun Core sky'),
    ('modules/aim-vancouver.js', 'AIM Vancouver logos'),
    ('modules/gas-boom.js', 'Gas station logos and explosions'),
    ('modules/crash-guard.js', 'Lighter mode after the phone restarts the game'),
    ('modules/cine-clean.js', 'Clean screen during cinematics'),
    ('modules/long-shot.js', 'Level of detail for long shots'),
]
CSS = ['glass.css', 'theme.css', 'ui.css', 'hud.css', 'law-arsenal.css', 'multiplayer.css']
# The pictures (about 670 KB) are served as their own file, so the page is a third smaller and the browser keeps
# them between updates. They stay data URLs inside a script, so the game also works opened from disk.
ART_FILE = 'assets/art.js'
MODULE_MARK = '/* feature modules (MODULES in build.py) are inserted here */\n'


def read(name):
    with open(os.path.join(SRC, name), encoding='utf-8') as f:
        return f.read()


def fill(text, mark, value, where):
    n = text.count(mark)
    if n != 1:
        sys.exit(f'build.py: {where} should hold {mark!r} once, but holds it {n} times')
    return text.replace(mark, value)


# Signs, billboards and labels are drawn into canvas textures once, while the script starts. The game waits
# (at most 2.5 s) for its two web fonts so those textures are not baked with a fallback font.
FONT_GATE = (
    "(document.fonts && document.fonts.load ? Promise.race([\n"
    "  Promise.all(['800 40px \"Barlow Condensed\"', '600 20px \"Barlow Condensed\"', '700 40px \"Pixelify Sans\"'].map(f => document.fonts.load(f))),\n"
    "  new Promise(r => setTimeout(r, 2500)),\n"
    "]).catch(() => {}) : Promise.resolve()).then(() => {\n"
)


def script():
    core = read(CORE)
    total = 1 + sum(1 for _, label in MODULES if label)
    parts, done = [], 1
    for name, label in MODULES:
        if label:
            parts.append(f'await loadStep({done}, {total}, {label!r});\n'); done += 1
        code = read(name)
        if name == 'art.js':
            code = '/* the pictures are in ' + ART_FILE + ', loaded by the page before this script */\nconst ART = window.SALTLINE_ART || {};\n'
        parts.append(code.rstrip('\n') + '\n')
    body = fill(core, MODULE_MARK, ''.join(parts), CORE).rstrip('\n')
    if not body.endswith('})();'):
        sys.exit(f'build.py: {CORE} should end with the closing "}})();" of the game\'s scope')
    body = body[:-len('})();')] + 'loadDone();\n})().catch(loadFailed);\n'
    return (FONT_GATE + read('loading.js') + '(async()=>{\n"use strict";\n' + ''.join(read(h) for h in HELPERS)
            + "await loadStep(0, %d, 'Building the city');\n" % total + body + '});\n')


def art():
    code = read('art.js').strip()
    if not code.startswith('/* art cut from your images */\nconst ART = {') or not code.endswith('};'):
        sys.exit('build.py: art.js should hold one "const ART = {...};"')
    return '/* pictures for GTAIM6, made by src/build.py from src/art.js */\nwindow.SALTLINE_ART = ' + code[code.index('{'):] + '\n'


def art_src(art_js):
    return f'{ART_FILE}?v={hashlib.sha256(art_js.encode()).hexdigest()[:10]}'


def page(js, art_js):
    html = read('page.html')
    html = fill(html, '<!--@ART@-->', f'<script src="{art_src(art_js)}"></script>', 'page.html')
    html = fill(html, '/*@CSS@*/', ''.join(read(c) for c in CSS), 'page.html')
    html = fill(html, '/*@THREE@*/', read('vendor/three.min.js'), 'page.html')
    return fill(html, '/*@GAME@*/', js, 'page.html')


def service_worker(html, art_js):
    # every file the game needs, so it can run offline; the version changes whenever any of them does
    files = ['./', 'index.html', 'manifest.webmanifest', art_src(art_js)]
    for folder in ('assets/fonts', 'assets/icons', 'assets/intro'):
        files += sorted(f'{folder}/{n}' for n in os.listdir(os.path.join(ROOT, folder)) if n.endswith(('.woff2', '.png')))
    h = hashlib.sha256(html.encode())
    h.update(art_js.encode())
    for f in files[2:]:
        if not f.startswith(ART_FILE):
            h.update(open(os.path.join(ROOT, f), 'rb').read())
    sw = fill(read('sw.js'), '/*@VERSION@*/', h.hexdigest()[:12], 'sw.js')
    return fill(sw, '/*@FILES@*/', json.dumps(files), 'sw.js')


def main():
    js, art_js = script(), art()
    html = page(js, art_js)
    out = {os.path.join(ROOT, 'index.html'): html, os.path.join(ROOT, ART_FILE): art_js, os.path.join(ROOT, 'sw.js'): service_worker(html, art_js)}
    if '--check' in sys.argv:
        # index.html and the assets are committed so the game can be opened straight from the repository
        # (and GitHub Pages); this fails when they no longer match the source
        for path, text in out.items():
            ok = os.path.exists(path) and open(path, encoding='utf-8').read() == text
            if not ok:
                sys.exit(f'build.py: {os.path.relpath(path, ROOT)} is out of date. Run python3 src/build.py and commit the result.')
        print('index.html and assets are up to date')
        return
    os.makedirs(os.path.join(ROOT, 'assets'), exist_ok=True)
    with open(os.path.join(SRC, 'game.out.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    for path, text in out.items():
        with open(path, 'w', encoding='utf-8') as f:
            f.write(text)


if __name__ == '__main__':
    main()
