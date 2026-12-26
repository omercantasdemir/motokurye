# draws ikon.ico and ikon.rgba: a 50 sign, for a 50 cc bike
import sys
from PIL import Image, ImageDraw, ImageFont
from fontTools.ttLib import TTFont
f = TTFont('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2'); f.flavor = None; f.save('/tmp/bc.ttf')
S = 1024; im = Image.new('RGBA', (S, S)); d = ImageDraw.Draw(im)
d.ellipse((20, 20, S-20, S-20), fill='#d8232a'); d.ellipse((150, 150, S-150, S-150), fill='white')
d.text((S/2, S/2+8), '50', font=ImageFont.truetype('/tmp/bc.ttf', 590), fill='#14161b', anchor='mm')
im.resize((256, 256), Image.LANCZOS).save('ikon.ico', sizes=[(s, s) for s in (16, 24, 32, 48, 64, 128, 256)])
open('ikon.rgba', 'wb').write(im.resize((64, 64), Image.LANCZOS).tobytes())
