"""Check the transparent gutter around every shipped fallback animation frame."""
from pathlib import Path
import re
from PIL import Image

dist = Path(__file__).resolve().parents[1] / 'dist'
sheets = re.findall(r'"\./(art/(?:rigframes|stances)/[0-9-]+(?:idle)?\.webp)"',
                    (dist / 'sw.js').read_text())
assert len(sheets) == len(set(sheets)) == 140
errors = []
count = 0
for path in sheets:
    if 'stances/' in path:
        width, height, cols, rows = 224, 264, 16, 1
    elif '-idle.' in path:
        width, height, cols, rows = 336, 396, 12, 1
    else:
        width, height, cols, rows = 112, 132, 16, 10
    with Image.open(dist / path) as sheet:
        assert sheet.size == (cols * width, rows * height), path
        alpha = sheet.getchannel('A')
    for row in range(rows):
        for col in range(cols):
            x, y = col * width, row * height
            bounds = alpha.crop((x, y, x + width, y + height)).getbbox()
            count += 1
            if not bounds or min(bounds[0], bounds[1], width - bounds[2], height - bounds[3]) == 0:
                errors.append((path, row, col, bounds))
assert not errors, (len(errors), errors[:12])
assert count == 10800
print(f'{count} complete frames on {len(sheets)} sheets')

outfits = re.findall(r'"\./(art/wardrobe/[0-9]+\.webp)"', (dist / 'sw.js').read_text())
assert len(outfits) == len(set(outfits)) == 20
for path in outfits:
    with Image.open(dist / path) as sheet:
        assert sheet.size == (168 * 12, 198 * 2), path
        alpha = sheet.getchannel('A')
    for i in range(24):
        x, y = (i % 12) * 168, (i // 12) * 198
        bounds = alpha.crop((x, y, x + 168, y + 198)).getbbox()
        assert bounds and min(bounds[0], bounds[1], 168-bounds[2], 198-bounds[3]) > 0, (path, i, bounds)
print('480 complete wardrobe frames on 20 sheets')

# The two transformed silhouettes are rendered from the articulated add-ons.
forms = re.findall(r'"\./(art/(?:stances|rigframes)/form[01]\.webp)"', (dist / 'sw.js').read_text())
assert len(forms) == len(set(forms)) == 4
count = 0
for path in forms:
    w, h, rows = (224, 264, 1) if '/stances/' in path else (112, 132, 10)
    with Image.open(dist / path) as sheet:
        assert sheet.size == (16*w, rows*h)
        alpha = sheet.getchannel('A')
    for i in range(16*rows):
        x, y = (i % 16) * w, (i // 16) * h
        bounds = alpha.crop((x, y, x + w, y + h)).getbbox()
        assert bounds and min(bounds[0], bounds[1], w-bounds[2], h-bounds[3]) > 0, (path, i, bounds)
        count += 1
assert count == 352
print(f'{count} complete form frames on {len(forms)} sheets')
