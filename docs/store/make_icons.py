"""Run: python3 -I docs/store/make_icons.py <out-folder>. Copy the app icons to app/assets/images. """
"""PhotoDump icon set: a stack of instant photos (gold behind, white in front) on royal purple."""
import sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = sys.argv[1]
P1, P2, GOLD, WHITE, INK = (74, 20, 156), (178, 124, 255), (255, 201, 60), (255, 255, 255), (107, 33, 214)

def gradient(w, h):
    g = Image.new('RGB', (w, h))
    px = g.load()
    for y in range(h):
        for x in range(w):
            t = min(1, max(0, (x * 0.45 + y * 0.9) / (w * 0.45 + h * 0.9)))
            px[x, y] = tuple(int(P2[i] * (1 - t) + P1[i] * t) for i in range(3))
    return g

def card(size, frame, photo, mono=False):
    """One instant photo: frame with a thicker bottom, photo window, a sun and hills inside."""
    w, h = size, int(size * 1.18)
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    r = int(w * 0.07)
    d.rounded_rectangle([0, 0, w - 1, h - 1], r, fill=frame)
    m = int(w * 0.09)
    win = [m, m, w - m, m + (w - 2 * m)]
    if mono:
        d.rounded_rectangle(win, int(r * 0.6), fill=(0, 0, 0, 0))
        return im
    d.rounded_rectangle(win, int(r * 0.6), fill=photo)
    ww = win[2] - win[0]
    sx, sy, sr = win[0] + ww * 0.7, win[1] + ww * 0.3, ww * 0.12
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=GOLD)
    d.polygon([(win[0], win[3]), (win[0] + ww * 0.32, win[1] + ww * 0.52), (win[0] + ww * 0.62, win[3])], fill=(255, 255, 255, 235))
    d.polygon([(win[0] + ww * 0.38, win[3]), (win[0] + ww * 0.68, win[1] + ww * 0.62), (win[2], win[3])], fill=(255, 255, 255, 170))
    return im

def glyph(S, mono=False):
    """The photo stack on a transparent S×S canvas."""
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    cw = int(S * 0.56)
    back = card(cw, (255, 255, 255, 255) if mono else GOLD + (255,), (0, 0, 0, 0) if mono else (255, 225, 140, 255), mono=mono).rotate(14, resample=Image.BICUBIC, expand=True)
    front = card(cw, WHITE + (255,), INK + (255,), mono=mono).rotate(-8, resample=Image.BICUBIC, expand=True)
    if not mono:
        sh = Image.new('RGBA', front.size, (0, 0, 0, 0)); sh.paste((20, 0, 50, 110), mask=front.split()[3])
        sh = sh.filter(ImageFilter.GaussianBlur(S * 0.02))
    bx, by = int(S * 0.5 - back.width * 0.5 + S * 0.07), int(S * 0.5 - back.height * 0.5 - S * 0.03)
    fx, fy = int(S * 0.5 - front.width * 0.5 - S * 0.05), int(S * 0.5 - front.height * 0.5 + S * 0.03)
    im.alpha_composite(back, (bx, by))
    if not mono: im.alpha_composite(sh, (fx + int(S * 0.012), fy + int(S * 0.025)))
    im.alpha_composite(front, (fx, fy))
    if not mono:  # a little sparkle
        d = ImageDraw.Draw(im); cx, cy, a = S * 0.8, S * 0.2, S * 0.06
        d.polygon([(cx, cy - a), (cx + a * 0.25, cy - a * 0.25), (cx + a, cy), (cx + a * 0.25, cy + a * 0.25), (cx, cy + a), (cx - a * 0.25, cy + a * 0.25), (cx - a, cy), (cx - a * 0.25, cy - a * 0.25)], fill=GOLD)
    return im

def full_icon(S):
    big = S * 2
    bg = gradient(big // 4, big // 4).resize((big, big), Image.BICUBIC).convert('RGBA')
    bg.alpha_composite(glyph(big))
    return bg.resize((S, S), Image.LANCZOS)

os.makedirs(OUT, exist_ok=True)
full_icon(1024).convert('RGB').save(f'{OUT}/icon.png')
full_icon(512).convert('RGB').save(f'{OUT}/play-icon-512.png')
full_icon(48).save(f'{OUT}/favicon.png')
# Android adaptive: glyph inside the middle 2/3 so launcher masks don't clip it
fg = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); fg.alpha_composite(glyph(680).resize((680, 680), Image.LANCZOS), (172, 172))
fg.resize((512, 512), Image.LANCZOS).save(f'{OUT}/android-icon-foreground.png')
gradient(128, 128).resize((512, 512), Image.BICUBIC).save(f'{OUT}/android-icon-background.png')
mo = Image.new('RGBA', (864, 864), (0, 0, 0, 0)); mo.alpha_composite(glyph(570, mono=True), (147, 147))
mo.resize((432, 432), Image.LANCZOS).save(f'{OUT}/android-icon-monochrome.png')
glyph(456).resize((228, 228), Image.LANCZOS).save(f'{OUT}/splash-icon.png')

# Play Store feature graphic 1024×500
fgr = gradient(256, 125).resize((1024, 500), Image.BICUBIC).convert('RGBA')
fgr.alpha_composite(glyph(720).resize((360, 360), Image.LANCZOS), (650, 70))
d = ImageDraw.Draw(fgr)
def font(sz, bold=True):
    for f in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if bold else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()
d.text((64, 150), 'photo', font=font(84), fill=WHITE)
w = d.textlength('photo', font=font(84))
d.text((64 + w, 150), 'dump', font=font(84), fill=GOLD)
d.text((66, 272), 'Plan the party. Share the album.', font=font(34, False), fill=(240, 232, 255))
d.text((66, 322), 'RSVPs, invites and everyone\'s photos in one link.', font=font(24, False), fill=(220, 205, 250))
fgr.convert('RGB').save(f'{OUT}/feature-graphic-1024x500.png')
print('done')
