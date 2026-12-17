"""Builds catalog.json's invite_templates: 10 original designs for each vibe theme.
Run: python3 -I api/resources/catalog/tools/invite_templates.py api/resources/catalog/catalog.json
Each design = a layout (drawn by the app's invite-card.tsx) + palette + fonts + decoration."""
import json, sys

F = {  # font sets: display, script, body
    'serif':  ('PlayfairDisplay_700Bold', 'GreatVibes_400Regular', 'Poppins_400Regular'),
    'italic': ('PlayfairDisplay_400Regular_Italic', 'GreatVibes_400Regular', 'Poppins_400Regular'),
    'bebas':  ('BebasNeue_400Regular', 'Pacifico_400Regular', 'Poppins_600SemiBold'),
    'retro':  ('Pacifico_400Regular', 'Caveat_700Bold', 'Poppins_600SemiBold'),
    'neon':   ('Monoton_400Regular', 'Pacifico_400Regular', 'Poppins_600SemiBold'),
    'royal':  ('Cinzel_700Bold', 'GreatVibes_400Regular', 'Poppins_400Regular'),
    'pop':    ('Poppins_800ExtraBold', 'Pacifico_400Regular', 'Poppins_600SemiBold'),
    'hand':   ('Caveat_700Bold', 'Caveat_700Bold', 'Poppins_400Regular'),
}

def p(bg, bg2, ink, ink2, accent, accent2):
    return {'bg': bg, 'bg2': bg2, 'ink': ink, 'ink2': ink2, 'accent': accent, 'accent2': accent2}

T = {
  'boho': [
    ('arch', 'Terracotta Arch', 'serif', 'leaves', p('#F4E9DC', '#C96F4A', '#4A2E22', '#FFF4EA', '#A4532F', '#7A7F4C')),
    ('sunburst', 'Boho Rainbow', 'italic', 'rainbow', p('#F7EFE6', '#E3B98F', '#4A2E22', '#4A2E22', '#C96F4A', '#D9A066')),
    ('bignum', 'Desert Bloom', 'serif', 'florals', p('#EAD7C3', '#F4E9DC', '#5A3A2B', '#5A3A2B', '#C96F4A', '#8C9465')),
    ('frame', 'Pampas Frame', 'italic', 'leaves', p('#FBF6EF', '#EFE2D2', '#4A2E22', '#4A2E22', '#B98B5E', '#8C9465')),
    ('photo', 'Sunset Medallion', 'serif', 'sun', p('#C96F4A', '#F4D7B5', '#FFF6EC', '#4A2E22', '#F4D7B5', '#FFE3C2')),
    ('polaroid', 'Dried Flowers', 'hand', 'florals', p('#EFE3D3', '#FFFFFF', '#4A2E22', '#4A2E22', '#C96F4A', '#8C9465')),
    ('wave', 'Clay & Olive', 'serif', 'dots', p('#F4E9DC', '#7A7F4C', '#4A2E22', '#FFF8EE', '#C96F4A', '#E3B98F')),
    ('ticket', 'Wanderer Ticket', 'serif', 'sun', p('#E9DCCB', '#C96F4A', '#4A2E22', '#FFF4EA', '#7A7F4C', '#F4E9DC')),
    ('confetti', 'Terrazzo', 'pop', 'terrazzo', p('#F6EEE4', '#FFFFFF', '#4A2E22', '#4A2E22', '#C96F4A', '#8C9465')),
    ('arch', 'Golden Hour', 'italic', 'sun', p('#8E4A2E', '#F2C894', '#FFF1E2', '#5A2E1C', '#F2C894', '#E39B5B')),
  ],
  'bollywood': [
    ('marquee', 'Opening Night', 'bebas', 'stars', p('#12060A', '#8B0F1E', '#FFE9B0', '#FFE9B0', '#F2B632', '#FF5A5A')),
    ('sunburst', 'Filmy Rays', 'bebas', 'rays', p('#FFD23F', '#E8432E', '#2A0A0A', '#2A0A0A', '#C2185B', '#FFF1C1')),
    ('bignum', 'Superstar', 'bebas', 'stars', p('#8B0F1E', '#5E0914', '#FFE9B0', '#FFE9B0', '#F2B632', '#FFFFFF')),
    ('ticket', 'Housefull', 'bebas', 'film', p('#1A0A0E', '#F2B632', '#FFF1D6', '#2A0A0A', '#E8432E', '#FFE9B0')),
    ('frame', 'Golden Era', 'royal', 'sparkles', p('#2B0B12', '#3D1019', '#F7D98B', '#F7D98B', '#D4AF37', '#B8862B')),
    ('confetti', 'Dance Number', 'pop', 'confetti', p('#D6246E', '#FFFFFF', '#FFFFFF', '#2A0A0A', '#FFD23F', '#3DD6C8')),
    ('photo', 'Spotlight', 'bebas', 'rays', p('#140A1F', '#2D1446', '#FFE9B0', '#FFE9B0', '#F2B632', '#D6246E')),
    ('polaroid', 'Behind the Scenes', 'hand', 'film', p('#F4E3C1', '#FFFFFF', '#2A0A0A', '#2A0A0A', '#C2185B', '#E8432E')),
    ('wave', 'Masala Pop', 'pop', 'stars', p('#FFF1C1', '#C2185B', '#2A0A0A', '#FFF1C1', '#E8432E', '#FFD23F')),
    ('arch', 'Palace Set', 'royal', 'sparkles', p('#5E0914', '#F2B632', '#FFE9B0', '#3D0610', '#F2B632', '#FFD98A')),
  ],
  'y2k': [
    ('bignum', 'Chrome Age', 'neon', 'chrome', p('#0E0B1F', '#26204A', '#F4F1FF', '#F4F1FF', '#FF4FB4', '#5CF2FF')),
    ('confetti', 'Butterfly Clip', 'retro', 'butterflies', p('#FFD6F0', '#FFFFFF', '#5B1A5E', '#5B1A5E', '#FF4FB4', '#B79CFF')),
    ('sunburst', 'Glitter Burst', 'pop', 'sparkles', p('#B79CFF', '#FF4FB4', '#1B0F3A', '#1B0F3A', '#C8FF4D', '#5CF2FF')),
    ('ticket', 'All Access', 'pop', 'checker', p('#C8FF4D', '#1B0F3A', '#1B0F3A', '#C8FF4D', '#FF4FB4', '#FFFFFF')),
    ('photo', 'Flip Phone', 'retro', 'sparkles', p('#5CF2FF', '#FFFFFF', '#1B0F3A', '#1B0F3A', '#FF4FB4', '#B79CFF')),
    ('polaroid', 'Sticker Pack', 'hand', 'butterflies', p('#FFF0FA', '#FFFFFF', '#5B1A5E', '#5B1A5E', '#FF4FB4', '#5CF2FF')),
    ('marquee', 'Pixel Party', 'neon', 'sparkles', p('#120A2A', '#1E1240', '#C8FF4D', '#C8FF4D', '#FF4FB4', '#5CF2FF')),
    ('wave', 'Bubblegum', 'retro', 'dots', p('#FFFFFF', '#FF4FB4', '#5B1A5E', '#FFFFFF', '#B79CFF', '#5CF2FF')),
    ('frame', 'Holo Card', 'pop', 'chrome', p('#E9E4FF', '#FFFFFF', '#2B1A5E', '#2B1A5E', '#B79CFF', '#FF4FB4')),
    ('arch', 'Dreamy Portal', 'retro', 'sparkles', p('#1B0F3A', '#B79CFF', '#F4F1FF', '#1B0F3A', '#FF4FB4', '#5CF2FF')),
  ],
  'minimal': [
    ('frame', 'Ivory Line', 'serif', 'none', p('#FBFAF7', '#FBFAF7', '#1F1D1A', '#1F1D1A', '#B9B2A6', '#1F1D1A')),
    ('bignum', 'Big Type', 'pop', 'none', p('#FFFFFF', '#F2F2F2', '#111111', '#111111', '#E9E4DC', '#111111')),
    ('arch', 'Sage Arch', 'italic', 'none', p('#F6F5F0', '#DDE3D5', '#2E332B', '#2E332B', '#9AA88E', '#2E332B')),
    ('wave', 'Blush Split', 'serif', 'none', p('#FFFFFF', '#F3D9D3', '#2A2422', '#2A2422', '#C99A8F', '#2A2422')),
    ('photo', 'Moonlit', 'italic', 'dots', p('#1C1C1E', '#2C2C2E', '#F2F2F2', '#F2F2F2', '#BDB6A8', '#F2F2F2')),
    ('ticket', 'Monochrome Pass', 'pop', 'none', p('#F3F3F1', '#111111', '#111111', '#F3F3F1', '#9A9A96', '#111111')),
    ('polaroid', 'Gallery Wall', 'hand', 'none', p('#ECEAE6', '#FFFFFF', '#1F1D1A', '#1F1D1A', '#B9B2A6', '#1F1D1A')),
    ('confetti', 'Soft Dots', 'serif', 'dots', p('#FAF7F2', '#FFFFFF', '#2A2422', '#2A2422', '#D9CBB8', '#9AA88E')),
    ('sunburst', 'Quiet Sun', 'italic', 'rainbow', p('#FBFAF7', '#EDE7DE', '#2A2422', '#2A2422', '#D9CBB8', '#B9B2A6')),
    ('frame', 'Navy Note', 'royal', 'none', p('#14213D', '#1B2A4E', '#F2EEE6', '#F2EEE6', '#C9B88C', '#F2EEE6')),
  ],
  'desi-glam': [
    ('arch', 'Jharokha', 'royal', 'mandala', p('#0F4D3A', '#F5E6C4', '#F7D98B', '#5A1020', '#D4AF37', '#E0457B')),
    ('frame', 'Gold Leaf', 'royal', 'mandala', p('#6E1423', '#5A1020', '#F7D98B', '#F7D98B', '#D4AF37', '#F2A007')),
    ('wave', 'Haldi Toran', 'italic', 'toran', p('#FFF4D6', '#F2A007', '#5A2A00', '#3A1A00', '#E0457B', '#2E7D32')),
    ('bignum', 'Monogram', 'royal', 'mandala', p('#F5E6C4', '#EAD3A2', '#5A1020', '#5A1020', '#B8862B', '#0F4D3A')),
    ('photo', 'Rani Pink', 'royal', 'toran', p('#E0457B', '#FFD9E6', '#FFF4F7', '#5A1020', '#F7D98B', '#F2A007')),
    ('sunburst', 'Diya Glow', 'royal', 'rays', p('#2A0B14', '#5A1020', '#F7D98B', '#F7D98B', '#D4AF37', '#F2A007')),
    ('ticket', 'Sangeet Pass', 'bebas', 'mandala', p('#0F4D3A', '#F7D98B', '#F7D98B', '#0F4D3A', '#E0457B', '#F2A007')),
    ('marquee', 'Baraat Lights', 'royal', 'toran', p('#1A0710', '#3A0B1C', '#F7D98B', '#F7D98B', '#F2A007', '#E0457B')),
    ('polaroid', 'Mehendi Memories', 'hand', 'florals', p('#E9F0D8', '#FFFFFF', '#2F3B12', '#2F3B12', '#6B8E23', '#F2A007')),
    ('confetti', 'Phoolon Ki Baarish', 'italic', 'petals', p('#FFF1F5', '#FFFFFF', '#5A1020', '#5A1020', '#E0457B', '#F2A007')),
  ],
  'beach': [
    ('wave', 'Shoreline', 'retro', 'waves', p('#F3E3C3', '#1E88A8', '#14495A', '#FFFFFF', '#FF7F66', '#FFC857')),
    ('sunburst', 'Sunset Sail', 'retro', 'rays', p('#FFE2B8', '#FF9A6B', '#5A2A1A', '#5A2A1A', '#FF7F66', '#FFC857')),
    ('photo', 'Island Time', 'retro', 'palms', p('#7FD1D9', '#E9FBFC', '#0F3D4A', '#0F3D4A', '#FF7F66', '#FFFFFF')),
    ('polaroid', 'Postcard', 'hand', 'shells', p('#E8F6F8', '#FFFFFF', '#14495A', '#14495A', '#FF7F66', '#1E88A8')),
    ('ticket', 'Boarding Pass', 'pop', 'waves', p('#FFFFFF', '#1E88A8', '#14495A', '#FFFFFF', '#FF7F66', '#7FD1D9')),
    ('bignum', 'Golden Sand', 'pop', 'palms', p('#F3E3C3', '#FFF6E2', '#5A3A1A', '#5A3A1A', '#FF7F66', '#1E88A8')),
    ('confetti', 'Pineapple Punch', 'retro', 'confetti', p('#FFC857', '#FFFFFF', '#3A2A00', '#3A2A00', '#FF7F66', '#1E88A8')),
    ('frame', 'Coastal Note', 'italic', 'shells', p('#F7FBFC', '#EAF5F7', '#14495A', '#14495A', '#7FD1D9', '#FF7F66')),
    ('arch', 'Tide Pool', 'retro', 'waves', p('#0F3D4A', '#7FD1D9', '#E9FBFC', '#0F3D4A', '#FFC857', '#FF7F66')),
    ('marquee', 'Tiki Night', 'bebas', 'palms', p('#0F2A33', '#14495A', '#FFE2B8', '#FFE2B8', '#FFC857', '#FF7F66')),
  ],
}

out = []
for theme, rows in T.items():
    assert len(rows) == 10, theme
    for i, (layout, name, font, deco, pal) in enumerate(rows, 1):
        d, s, b = F[font]
        out.append({'id': f'{theme}-{i:02d}', 'theme': theme, 'name': name, 'layout': layout, 'fonts': {'display': d, 'script': s, 'body': b}, 'deco': deco, 'pal': pal})

path = sys.argv[1]
cat = json.load(open(path))
cat['invite_templates'] = out
json.dump(cat, open(path, 'w'), ensure_ascii=False, indent=2)
print(len(out), 'designs;', len({o["layout"] for o in out}), 'layouts;', sorted({o["deco"] for o in out}))
