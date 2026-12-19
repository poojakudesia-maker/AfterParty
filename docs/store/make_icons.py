"""Build every PhotoDump icon from the logo artwork.

Run: python3 -I docs/store/make_icons.py docs/brand/photodump-logo-source.png <out-folder> [font.ttf]
Copy the app files (icon, favicon, splash-icon, android-icon-*) to app/assets/images and the store files to docs/store.

The source is the 1024x1024 logo: a rounded purple square (117..906 px, corner radius ~148) on white.
"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops

SRC, OUT = sys.argv[1], sys.argv[2]
FONT = sys.argv[3] if len(sys.argv) > 3 else None
os.makedirs(OUT, exist_ok=True)
BOX, R = (117, 117, 907, 907), 148
# Colours of the logo's background near each corner (top-left, top-right, bottom-left, bottom-right).
CORNERS = [(106, 83, 234), (125, 55, 234), (150, 48, 228), (151, 38, 226)]
DARK_BG, LIGHT_BG = '#140A26', '#F8F5FF'

src = Image.open(SRC).convert('RGB')
art = src.crop(BOX)                      # 790x790, white in the corners
N = art.size[0]


def corner_gradient(size):
    """Bilinear blend of the four corner colours, so filled corners match the artwork."""
    small = Image.new('RGB', (2, 2))
    for (x, y), col in zip([(0, 0), (1, 0), (0, 1), (1, 1)], CORNERS):
        small.putpixel((x, y), col)
    return small.resize((size, size), Image.BILINEAR)


def rounded_mask(size, r, inset=0, blur=0):
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([inset, inset, size - 1 - inset, size - 1 - inset], r, fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m


# Full-bleed square: artwork over the corner gradient, so stores can apply their own mask.
square = corner_gradient(N)
square.paste(art, (0, 0), rounded_mask(N, R, inset=3, blur=1.5))
# The logo as drawn (rounded, transparent outside) for splash, favicon and the feature graphic.
rounded = art.convert('RGBA')
rounded.putalpha(rounded_mask(N, R, inset=2, blur=1))


def save(im, name, size=None):
    if size:
        im = im.resize((size, size), Image.LANCZOS)
    im.save(os.path.join(OUT, name), optimize=True)
    print(name, im.size, im.mode)


# Expo app icon (iOS needs no transparency) and the Play Store listing icon: 512x512, 32-bit PNG, full square.
save(square.resize((1024, 1024), Image.LANCZOS), 'icon.png')
save(square.convert('RGBA'), 'play-icon-512.png', 512)

# Android adaptive icon, 1024 = 108dp. Launchers show the middle 72dp and may cut it to a circle of 66dp,
# so the artwork sits at 62dp with a soft edge that fades into a background of the same gradient.
A = 1024
art_px = round(A * 62 / 108)
bg = corner_gradient(A)
save(bg, 'android-icon-background.png')
fg = Image.new('RGBA', (A, A), (0, 0, 0, 0))
piece = square.resize((art_px, art_px), Image.LANCZOS).convert('RGBA')
piece.putalpha(rounded_mask(art_px, int(art_px * 0.18), inset=int(art_px * 0.02), blur=art_px * 0.025))
fg.paste(piece, ((A - art_px) // 2, (A - art_px) // 2), piece)
save(fg, 'android-icon-foreground.png')

# Themed (monochrome) icon for Android 13+: only the alpha counts. Use the artwork's dark outlines as line art.
gray = square.convert('L')
lines = gray.point(lambda v: 255 if v < 70 else 0).filter(ImageFilter.MaxFilter(3))
lines = ImageChops.multiply(lines, rounded_mask(N, R, inset=24))
mono = Image.new('RGBA', (A, A), (0, 0, 0, 0))
lp = lines.resize((art_px, art_px), Image.LANCZOS)
white = Image.new('RGBA', (art_px, art_px), (255, 255, 255, 255))
mono.paste(white, ((A - art_px) // 2, (A - art_px) // 2), lp)
save(mono, 'android-icon-monochrome.png')

# Splash image and web favicon keep the rounded shape on a transparent background.
save(rounded, 'splash-icon.png', 1024)
save(rounded, 'favicon.png', 48)
save(rounded, 'pwa-192.png', 192)
save(rounded, 'pwa-512.png', 512)

# Play Store feature graphic: 1024x500, 24-bit PNG (no transparency).
W, H = 1024, 500
fgimg = Image.new('RGB', (W, H))
grad = Image.linear_gradient('L').resize((W, H)).transpose(Image.ROTATE_90).resize((W, H))
fgimg = Image.composite(Image.new('RGB', (W, H), (150, 40, 226)), Image.new('RGB', (W, H), (98, 70, 236)), grad)
glow = Image.new('L', (W, H), 0)
ImageDraw.Draw(glow).ellipse([40, 20, 500, 480], fill=120)
fgimg = Image.composite(Image.new('RGB', (W, H), (190, 150, 255)), fgimg, glow.filter(ImageFilter.GaussianBlur(70)))
logo = rounded.resize((380, 380), Image.LANCZOS)
shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sm = Image.new('L', (W, H), 0)
sm.paste(logo.split()[3], (70, 72))
shadow = Image.composite(Image.new('RGB', (W, H), (40, 10, 80)), fgimg, sm.filter(ImageFilter.GaussianBlur(18)).point(lambda v: v * 0.55))
fgimg = shadow
fgimg.paste(logo, (60, 60), logo)
d = ImageDraw.Draw(fgimg)
if FONT:
    big, mid = ImageFont.truetype(FONT, 52), ImageFont.truetype(FONT, 27)
    d.text((480, 150), 'Plan the party.', font=big, fill=(255, 255, 255))
    d.text((480, 214), 'Keep every photo.', font=big, fill=(198, 255, 120))
    d.text((482, 305), 'RSVPs, games, decor and one', font=mid, fill=(236, 228, 255))
    d.text((482, 343), 'shared album for all your guests.', font=mid, fill=(236, 228, 255))
fgimg.save(os.path.join(OUT, 'feature-graphic-1024x500.png'), optimize=True)
print('feature-graphic-1024x500.png', fgimg.size, fgimg.mode)
