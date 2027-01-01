#!/usr/bin/env python3
"""Makes the home-screen icons in assets/icons from the logo in src/art.js. Needs Pillow (pip install pillow).
Run it again only if the logo changes."""
import base64
import io
import os
import re

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
art = open(os.path.join(ROOT, 'src', 'art.js'), encoding='utf-8').read()
logo = Image.open(io.BytesIO(base64.b64decode(re.search(r'"logo": "data:image/\w+;base64,([^"]+)"', art).group(1)))).convert('RGBA')
os.makedirs(os.path.join(ROOT, 'assets', 'icons'), exist_ok=True)
for size in (192, 512):
    im = Image.new('RGBA', (size, size), '#0d0f16')
    glow = ImageDraw.Draw(im)
    for r in range(size // 2, 0, -2):           # a soft teal-to-pink glow behind the logo
        t = r / (size / 2)
        glow.ellipse([size / 2 - r, size / 2 - r, size / 2 + r, size / 2 + r], fill=(int(13 + 40 * (1 - t)), int(15 + 30 * (1 - t)), int(22 + 50 * (1 - t))))
    w = int(size * .78)                         # inside the safe zone of a maskable icon
    mark = logo.resize((w, round(logo.height * w / logo.width)), Image.LANCZOS)
    im.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    im.convert('RGB').save(os.path.join(ROOT, 'assets', 'icons', f'icon-{size}.png'), optimize=True)
print('icons written')
