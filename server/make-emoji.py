# the squares /stats draws Rebuild with: each material on green (right), gold (wrong place) and grey (not there)
import json, re
from PIL import Image, ImageDraw, ImageFont
src = open('data.js').read()
mats = json.loads(re.search(r'const MATS=(\{.*?\});', src, re.S).group(1))
COL = {'y': '#5fd0a8', 'w': '#ffb02e', 'n': '#64788f'}
def tile(colour, pic=None, q=False):
    im = Image.new('RGBA', (384, 384)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((8, 8, 376, 376), 72, fill=colour)
    if pic:
        p = Image.open('i/' + pic).convert('RGBA'); p.thumbnail((312, 312), Image.LANCZOS)
        im.alpha_composite(p, ((384 - p.width) // 2, (384 - p.height) // 2))
    if q:
        d.text((192, 192), '?', font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 230), fill='#ffb02e', anchor='mm')
    return im.resize((96, 96), Image.LANCZOS)
# names are as short as Discord allows: a message holds many of them
for i, (key, (name, pic)) in enumerate(mats.items()):
    for m, c in COL.items():
        tile(c, pic).save(f'e/{m}{i}.png', optimize=True)
tile('#5fd0a8').save('e/ey.png'); tile('#212b3d', q=True).save('e/en.png'); tile('#212b3d').save('e/ee.png')
json.dump(list(mats), open('e/mats.json', 'w'))
# one for every item and block, named after its picture
for n in sorted(set(json.loads(re.search(r'= (\{.*\});', open('server/discord/pics.ts').read()).group(1)).values())):
    p = Image.open(f'i/{n[1:]}.webp').convert('RGBA'); p.thumbnail((96, 96), Image.LANCZOS)
    im = Image.new('RGBA', (96, 96)); im.alpha_composite(p, ((96 - p.width) // 2, (96 - p.height) // 2))
    im.save(f'e/{n}.png', optimize=True)
