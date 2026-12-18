"""Planning suggestions: games, return-gift ideas, decor ideas and the to-do starters.

Rewrites those keys of catalog.json in place. Run from the repo root:
    python3 -I api/resources/catalog/tools/plan_content.py api/resources/catalog/catalog.json

Audiences: kids (up to 12), teens (13 to 19, the 18th birthday crowd), adults, family (mixed ages, weddings).
Event types: wedding, birthday, party, other. An item with no "types" suits every type.
Game ids g1..g18 are the original ones; schedule items point at them, so they must not change.
"""
import json
import sys

K, T, A, F = 'kids', 'teens', 'adults', 'family'

GAME_CATS = [
    {'id': 'icebreakers', 'label': 'Icebreakers', 'emoji': '🧊'},
    {'id': 'active', 'label': 'Dance & move', 'emoji': '🕺'},
    {'id': 'quiz', 'label': 'Quiz & guessing', 'emoji': '🧠'},
    {'id': 'table', 'label': 'Table games', 'emoji': '🎲'},
    {'id': 'outdoor', 'label': 'Outdoor', 'emoji': '🌳'},
]


def g(id, name, cat, mins, aud, text, how, need='', types=None):
    d = {'id': id, 'name': name, 'cat': cat, 'mins': mins, 'for': aud, 'text': text, 'how': how, 'need': need}
    if types:
        d['types'] = types
    return d


GAMES = [
    # ---- the original 18, retagged ----
    g('g1', 'Two truths & a shaadi lie', 'icebreakers', 15, [F, A], 'Guess which story about the couple is made up.',
      ['Collect three short stories about the couple: two true, one invented.', 'Read them out, or print them on cards for each table.',
       'Tables vote for the lie.', 'The couple reveals the answer. Tables that got it right win a small prize.'], 'Cards or a mic', ['wedding']),
    g('g2', 'Find the guest', 'icebreakers', 20, [T, A, F], 'Bingo cards with clues like "has been to Goa 5 times".',
      ['Make a 4×4 grid of clues that fit your guests ("can do a cartwheel", "was born in another city").',
       'Hand everyone a card and a pen as they arrive.', 'Guests find someone who matches a square and get their name written in it.',
       'First to finish a full line shouts "Bingo!" and wins.'], 'Printed cards, pens'),
    g('g3', 'Emoji movie charades', 'quiz', 20, [T, A, F], 'Act out movie titles using only emojis on a phone.',
      ['Split into two teams.', 'One player gets a movie title and types it as emojis only, then shows their team.',
       'The team has 60 seconds to guess.', 'Swap teams each round. Most correct guesses after 8 rounds wins.'], 'Phones, a timer'),
    g('g4', 'Dance-off by family side', 'active', 25, [F], "Bride's side vs groom's side, three songs each.",
      ["Pick a DJ and three songs for each side.", 'Each side gets one song at a time on the dance floor.',
       'Guests cheer, and the loudest cheer wins the round.', 'Best of three wins bragging rights for the rest of the night.'], 'Music, a DJ', ['wedding']),
    g('g5', 'Freeze dance', 'active', 10, [K, T, F], 'Music stops, everyone freezes. Last one moving is out.',
      ['Play upbeat music and get everyone dancing.', 'Stop the music without warning.',
       'Anyone still moving is out and becomes a judge.', 'Keep going until one dancer is left.'], 'Music'),
    g('g6', 'Hook-step relay', 'active', 15, [T, A, F], 'Each team learns one viral hook step and passes it on.',
      ['Split into teams of 4 to 6 standing in lines.', 'Show the first person in each line a hook step on a phone.',
       'They teach it to the next person without the video, and so on down the line.', 'The last person performs. The closest to the original wins.'], 'A phone with videos, music'),
    g('g7', 'Mocktail mixology', 'table', 30, [T, A], 'Teams invent a mocktail and name it after the guest of honour.',
      ['Set out juices, soda, fruit, mint and ice.', 'Teams of three get 10 minutes to mix one drink and name it.',
       'The guest of honour tastes each one.', 'The winning drink goes on the drinks menu for the rest of the night.'], 'Juices, soda, fruit, cups'),
    g('g8', 'Antakshari', 'quiz', 30, [T, A, F], 'Sing a song starting with the last letter of the previous song.',
      ['Split into two teams.', 'Team one sings a few lines of any song.',
       'Team two must start a new song with the last letter of the one just sung.', 'A team that can\'t think of a song in 30 seconds loses the point.'], ''),
    g('g9', 'Who said it?', 'quiz', 15, [T, A, F], 'Guess which guest gave which funny answer.',
      ['Before the party, ask guests a fun question ("worst haircut you had?").',
       'Read the answers out one by one.', 'Everyone guesses who wrote it.', 'A point for each right guess. Most points wins.'], 'Answers collected beforehand'),
    g('g10', 'Tambola', 'table', 40, [A, F], 'Housie tickets, a number caller and small prizes.',
      ['Hand out tambola tickets and pens.', 'The caller draws numbers one at a time and reads them out.',
       'Players strike numbers on their tickets.', 'Prizes for early five, each line and full house.'], 'Tambola tickets, number board'),
    g('g11', 'Codenames: party edition', 'table', 30, [T, A], 'Two teams, one-word clues, guess the hidden words.',
      ['Lay out a 5×5 grid of word cards.', 'Each team picks a spymaster who sees the secret key.',
       'Spymasters give one-word clues plus a number.', 'Teams guess words. Avoid the assassin card. First to find all their words wins.'], 'Codenames set or printed cards'),
    g('g12', 'Teen patti (chips only)', 'table', 30, [A], 'A friendly round with chips, no real money.',
      ['Give everyone the same number of chips.', 'Deal three cards each and play standard rounds.',
       'Set a time limit.', 'Most chips at the end wins a prize.'], 'Playing cards, chips', ['party', 'other']),
    g('g13', 'Lawn games corner', 'outdoor', 30, [K, T, A, F], 'Ring toss, giant Jenga and cornhole for anyone to drop in.',
      ['Set up two or three games on the lawn.', 'Put a small sign with the rules next to each.',
       'Guests play whenever they like.', 'Keep a scoreboard and give a prize at the end of the night.'], 'Ring toss, giant Jenga or cornhole'),
    g('g14', 'Treasure hunt', 'outdoor', 30, [K, T, F], 'Clues hidden around the venue lead to a prize.',
      ['Write 6 to 8 clues that lead from one spot to the next.', 'Hide them before guests arrive.',
       'Give teams the first clue.', 'The first team to reach the treasure wins it.'], 'Clue cards, a prize'),
    g('g15', 'Sack race', 'outdoor', 15, [K, F], 'Hop to the finish line in a sack.',
      ['Mark a start and finish line.', 'Each player stands in a sack holding the top.',
       'On "go", everyone hops to the finish.', 'Run heats, then a final.'], 'Sacks or pillowcases'),
    g('g16', 'Musical chairs', 'active', 15, [K, F], 'One fewer chair each round until one player is left.',
      ['Put chairs in a circle, one fewer than players.', 'Play music while everyone walks around.',
       'When the music stops, everyone sits. Whoever is left standing is out.', 'Take away a chair and repeat until one winner.'], 'Chairs, music'),
    g('g17', 'Face-painting station', 'table', 40, [K], 'A corner where kids pick a design from a board.',
      ['Set up a table with face paints, brushes and wipes.', 'Put up a board with 6 simple designs.',
       'Kids queue and pick one.', 'Snap a photo of each painted face for the album.'], 'Face paints, wipes, a helper'),
    g('g18', 'Balloon pop hunt', 'active', 15, [K], 'Pop balloons to find the one with a prize note.',
      ['Put small notes inside balloons: most say "try again", a few say "prize".', 'Blow them up and scatter them.',
       'Kids pop balloons by sitting on them.', 'Whoever finds a prize note swaps it for a gift.'], 'Balloons, paper slips, prizes'),
    # ---- teens and 18th birthdays ----
    g('g19', 'Most likely to', 'icebreakers', 15, [T, A], 'Everyone points at who is most likely to do something.',
      ['Read out a prompt like "most likely to become famous".', 'On three, everyone points at one person.',
       'Whoever gets the most fingers explains themselves in 10 seconds.', 'Keep prompts kind and funny.'], 'A list of prompts'),
    g('g20', 'Truth or dare: party edition', 'icebreakers', 20, [T], 'Truths and dares that are fun but never embarrassing.',
      ['Write truths and dares on slips in two bowls. Keep them light ("do your best runway walk").',
       'Sit in a circle and spin a bottle.', 'The person it points at picks truth or dare and draws a slip.', 'Anyone can pass once per game.'], 'Two bowls, slips, a bottle'),
    g('g21', 'Guess the baby photo', 'quiz', 15, [T, A, F], 'Match baby photos to the guests in the room.',
      ['Ask close friends for a baby photo before the party.', 'Number the photos and pin them on a board.',
       'Guests write down who they think each one is.', 'Reveal the answers. Most right wins.'], 'Printed baby photos, answer slips', ['birthday', 'wedding']),
    g('g22', 'How well do you know the birthday star?', 'quiz', 15, [K, T, A, F], 'A quick quiz about the guest of honour.',
      ['Write 10 questions about the birthday person (favourite food, first phone, dream trip).',
       'Hand out answer sheets.', 'Read the questions out, then let the birthday person give the real answers.',
       'The best friend title goes to the highest score.'], 'Question sheet, pens', ['birthday']),
    g('g23', 'Reel challenge', 'active', 25, [T, A], 'Teams recreate a trending reel and post it to the album.',
      ['Split into teams of 3 to 5.', 'Each team picks a trending reel to recreate.',
       'Give them 10 minutes to rehearse and film it.', 'Upload the videos to the party album and let everyone vote with reactions.'], 'Phones'),
    g('g24', 'Finish the lyric', 'quiz', 15, [T, A], 'Music stops mid-line and teams sing the rest.',
      ['Make a playlist of songs everyone knows.', 'Play each song and pause it mid-line.',
       'The first team to sing the next line correctly wins the point.', 'Play 15 songs. Highest score wins.'], 'Speaker, playlist'),
    g('g25', 'Never have I ever (clean)', 'icebreakers', 15, [T], 'Fold a finger if you have done it.',
      ['Everyone holds up ten fingers.', 'Take turns saying "Never have I ever…" with something you haven\'t done.',
       'Anyone who has done it folds a finger.', 'Last person with fingers up wins.'], ''),
    g('g26', 'Photo scavenger hunt', 'outdoor', 30, [T, A, F], 'Teams race to snap a list of photos and upload them to the album.',
      ['Make a list of 10 photos to take ("a selfie with the cake", "someone mid-laugh", "a team pyramid").',
       'Split into teams and share the list.', 'Teams take the photos and upload them to the shared album.',
       'The first team to upload all ten wins. The album fills up as a bonus.'], 'Phones, the list'),
    g('g27', 'Compliment bottle', 'icebreakers', 10, [K, T], 'Spin the bottle, then give that person a real compliment.',
      ['Sit in a circle.', 'Spin a bottle.', 'Give the person it points to a genuine compliment.', 'They spin next.'], 'A bottle'),
    g('g28', 'Time capsule letters', 'table', 20, [T, A, F], 'Guests write notes to be opened on a future birthday.',
      ['Set out cards, envelopes and pens.', 'Guests write a note or prediction for the birthday person.',
       'Seal them in a box labelled with an opening date (next birthday, or age 21).', 'Take a photo of the sealed box for the album.'], 'Cards, envelopes, a box', ['birthday']),
    # ---- kids ----
    g('g29', 'Pass the parcel', 'active', 15, [K], 'Unwrap a layer each time the music stops.',
      ['Wrap a small prize in many layers of paper, with a sweet between layers.', 'Kids sit in a circle and pass the parcel while music plays.',
       'When the music stops, whoever holds it unwraps one layer.', 'Whoever unwraps the last layer wins the prize.'], 'Wrapped parcel, music'),
    g('g30', 'Simon says', 'active', 10, [K], 'Only follow the instruction if Simon says so.',
      ['One grown-up is Simon.', 'Give instructions like "Simon says touch your nose".',
       'Kids only follow when you start with "Simon says".', 'Anyone who moves on a trick instruction sits down.'], ''),
    g('g31', 'Pin the candle on the cake', 'table', 15, [K], 'Blindfolded kids stick a paper candle on a cake poster.',
      ['Draw a big cake on chart paper and stick it on a wall.', 'Give each child a paper candle with their name.',
       'Blindfold them, spin them gently twice and point them at the wall.', 'Closest candle to the top of the cake wins.'], 'Chart paper, paper candles, a blindfold', ['birthday']),
    g('g32', 'Lemon and spoon race', 'outdoor', 15, [K, F], 'Race to the finish without dropping the lemon.',
      ['Give each racer a spoon and a lemon.', 'Hold the spoon in your mouth or hand with the lemon on top.',
       'Race to the finish line.', 'Drop the lemon and you go back to the start.'], 'Spoons, lemons'),
    g('g33', 'Hot potato', 'active', 10, [K], 'Pass the ball fast. Holding it when the music stops means you are out.',
      ['Kids sit in a circle.', 'Pass a soft ball around while music plays.',
       'When the music stops, whoever holds the ball is out.', 'Play until one child is left.'], 'Soft ball, music'),
    g('g34', 'Draw it fast', 'table', 15, [K, F], 'Quick-draw pictionary with easy words.',
      ['Write easy words on slips (cat, rocket, ice cream).', 'A child picks a slip and draws it on a board.',
       'Their team guesses within 45 seconds.', 'Swap teams each turn.'], 'Paper or a whiteboard, markers'),
    g('g35', 'Bubble station', 'outdoor', 20, [K], 'Giant bubble wands and a bubble machine.',
      ['Fill trays with bubble mix.', 'Hand out wands of different sizes.',
       'Challenge kids to make the biggest bubble.', 'Take photos of the best ones for the album.'], 'Bubble mix, wands'),
    # ---- adults ----
    g('g36', 'Murder mystery lite', 'quiz', 45, [A], 'Everyone gets a character card. Find the culprit before dessert.',
      ['Give each guest a character card with a secret on arrival.', 'Announce a "crime" after the welcome drinks.',
       'Guests question each other through the evening.', 'Before dessert, everyone names their suspect. The host reveals who did it.'], 'Character cards (printable kits are online)'),
    g('g37', 'Heads up', 'quiz', 15, [T, A, F], 'Hold a phone to your forehead and guess the word from clues.',
      ['One player holds a phone showing a word to their forehead.', 'Their team gives clues without saying the word.',
       'Tilt down for a correct guess, up to skip.', 'Most words in 60 seconds wins.'], 'A phone with a word list'),
    g('g38', 'Blind taste test', 'table', 20, [T, A], 'Guess the snack or drink with your eyes closed.',
      ['Prepare 6 small cups of different snacks or drinks.', 'Blindfold one player from each team.',
       'They taste and guess what each one is.', 'Most right answers wins.'], 'Cups, snacks, a blindfold'),
    g('g39', 'Karaoke battle', 'active', 30, [T, A, F], 'Teams take turns singing, and guests vote.',
      ['Set up a mic and lyrics on a screen or phone.', 'Teams pick a song each round.',
       'Everyone votes with cheers or a show of hands.', 'Three rounds, and the winner picks the next song for the dance floor.'], 'Mic, speaker, lyrics'),
    # ---- weddings ----
    g('g40', 'The shoe game', 'quiz', 15, [F, A], 'The couple answer questions by raising each other\'s shoes.',
      ['The couple sit back to back, each holding one of their own shoes and one of their partner\'s.',
       'The host asks questions like "who is the better cook?".', 'They raise the shoe of whoever the answer is.',
       'Guests laugh at every disagreement.'], 'The couple\'s shoes', ['wedding']),
    g('g41', 'Couple trivia', 'quiz', 15, [F, A], 'Tables answer questions about how the couple met.',
      ['Write 10 questions about the couple.', 'Put answer sheets on each table.',
       'Read the questions out between courses.', 'The winning table gets dessert first.'], 'Answer sheets', ['wedding']),
    g('g42', 'Ring in the bowl', 'table', 10, [F], 'The couple race to find a ring in a bowl of milk and petals.',
      ['Fill a bowl with milk, rose petals and a ring.', 'The couple put their hands in at the same time.',
       'Whoever finds the ring first wins the round.', 'Best of three. Family cheers for their side.'], 'Bowl, milk, petals, a ring', ['wedding']),
]

# ---- return-gift ideas. price is a typical price per piece in INR; q is the Amazon search phrase ----
def gift(id, name, emoji, price, aud, q, types=None):
    d = {'id': id, 'name': name, 'emoji': emoji, 'price': price, 'for': aud, 'q': q}
    if types:
        d['types'] = types
    return d


GIFTS = [
    gift('r1', 'Colouring book & crayons', '🖍️', 150, [K], 'kids colouring book with crayons return gift'),
    gift('r2', 'Mini puzzle', '🧩', 120, [K], 'mini jigsaw puzzle kids return gift'),
    gift('r3', 'Bubble wand set', '🫧', 90, [K], 'bubble wand kids party favour'),
    gift('r4', 'Stationery kit', '✏️', 180, [K], 'kids stationery kit return gift'),
    gift('r5', 'Slime or clay kit', '🧪', 200, [K], 'clay slime kit kids return gift'),
    gift('r6', 'Sticker book', '⭐', 100, [K], 'sticker book kids party favour'),
    gift('r7', 'Storybook', '📚', 220, [K], 'kids story book return gift'),
    gift('r8', 'Water bottle', '🥤', 250, [K, T], 'kids water bottle return gift'),
    gift('r9', 'Phone stand', '📱', 150, [T, A], 'mobile phone stand desk'),
    gift('r10', 'Mini Bluetooth speaker', '🔊', 600, [T, A], 'mini bluetooth speaker'),
    gift('r11', 'Scrunchie & clip set', '🎀', 150, [T], 'scrunchies hair clips set'),
    gift('r12', 'Instant-photo frame', '🖼️', 250, [T, A, F], 'photo frame polaroid style'),
    gift('r13', 'LED string lights', '✨', 300, [T, A], 'led fairy string lights room decor'),
    gift('r14', 'Keychain with name initial', '🔑', 120, [T, A], 'alphabet initial keychain'),
    gift('r15', 'Insulated tumbler', '☕', 450, [T, A, F], 'insulated tumbler with lid'),
    gift('r16', 'Pocket notebook set', '📓', 180, [T, A], 'pocket notebook set'),
    gift('r17', 'Card game', '🃏', 300, [T, A], 'party card game'),
    gift('r18', 'Lip balm & hand cream set', '🧴', 250, [T, A], 'lip balm hand cream gift set'),
    gift('r19', 'Scented candle', '🕯️', 250, [A, F], 'scented candle gift'),
    gift('r20', 'Succulent plant', '🪴', 200, [A, F], 'succulent plant pot gift'),
    gift('r21', 'Coffee mug', '☕', 250, [A, F], 'ceramic coffee mug gift'),
    gift('r22', 'Coaster set', '🟤', 300, [A, F], 'coaster set gift'),
    gift('r23', 'Dry fruit box', '🥜', 350, [A, F], 'dry fruits gift box'),
    gift('r24', 'Chocolate box', '🍫', 200, [K, T, A, F], 'chocolate gift box'),
    gift('r25', 'Mini mithai box', '🍬', 120, [F, A], 'sweets gift box', ['wedding', 'party']),
    gift('r26', 'Personalised diya', '🪔', 80, [F, A], 'decorative diya gift', ['party']),
    gift('r27', 'Potli bag', '👝', 150, [F], 'potli bag return gift', ['wedding']),
    gift('r28', 'Silver-plated coin', '🪙', 500, [F], 'silver plated coin gift', ['wedding']),
    gift('r29', 'Seed paper thank-you cards', '🌱', 60, [A, F, T], 'plantable seed paper cards'),
    gift('r30', 'Board game (travel size)', '🎲', 400, [K, T, F], 'travel board game'),
]

# ---- decor ideas: scene is drawn by app/src/components/decor-art.tsx; pal = [background, main, second, accent] ----
def dec(id, title, scene, pal, themes, text, types=None):
    d = {'id': id, 'title': title, 'scene': scene, 'pal': pal, 'themes': themes, 'text': text}
    if types:
        d['types'] = types
    return d


DECOR = [
    # boho
    dec('d1', 'Pampas & macramé backdrop', 'arch', ['#F3E8DA', '#D8BFA0', '#A97C55', '#FFF6E5'], ['boho'], 'Dried pampas grass, a cream macramé hanging and fairy lights behind the main photo spot.'),
    dec('d2', 'Low floor seating', 'seating', ['#EFE2D0', '#B5651D', '#E3C9A8', '#6B4F3A'], ['boho'], 'Rugs, jute mats and big cushions around a low table.'),
    dec('d3', 'Terracotta candle clusters', 'table', ['#F2E4D3', '#C2703D', '#8A5A3B', '#FFD48A'], ['boho'], 'Mismatched clay pots with tealights down the middle of every table.'),
    dec('d4', 'Fairy-light canopy', 'lights', ['#2E2620', '#F6D58E', '#C8A27A', '#FFF3D6'], ['boho', 'minimal'], 'Strings of warm lights draped overhead, crossing the room.'),
    dec('d5', 'Naked cake with dried flowers', 'cake', ['#F4EADF', '#EADBC8', '#C98F6B', '#8A6A4A'], ['boho'], 'A semi-naked cake with pampas and dried roses on a wooden stand.', ['birthday']),
    dec('d6', 'Rattan chair photo corner', 'booth', ['#F1E5D4', '#C9A06B', '#7B5B3A', '#E9D8C4'], ['boho'], 'A big rattan peacock chair with a rug and plants for portraits.'),
    dec('d7', 'Dried-flower aisle', 'entrance', ['#F5EDE2', '#D9B99B', '#A8784F', '#FFFFFF'], ['boho'], 'Bunches of dried flowers in jars lining the walkway.', ['wedding']),
    # bollywood
    dec('d8', 'Neon dialogue wall', 'neon', ['#1A0F24', '#FF4FA3', '#FFD23F', '#7A3CFF'], ['bollywood', 'y2k'], 'A neon sign with a famous filmy line against a dark backdrop.'),
    dec('d9', 'Movie-poster photo booth', 'booth', ['#2A0E12', '#E63946', '#FFD166', '#F1FAEE'], ['bollywood'], 'A giant poster frame with the guest of honour as the star, plus props.'),
    dec('d10', 'Red-carpet entry', 'entrance', ['#1C1014', '#C1121F', '#FFD166', '#F8F1E5'], ['bollywood'], 'A red carpet with gold stanchions and a "Now showing" board.'),
    dec('d11', 'Popcorn & clapperboard tables', 'table', ['#FFF4E0', '#E63946', '#1D1D1D', '#FFD166'], ['bollywood'], 'Striped popcorn tubs, mini clapperboards and film-reel runners on each table.'),
    dec('d12', 'Marquee bulb letters', 'lights', ['#160D10', '#FFD166', '#E63946', '#FFF6D5'], ['bollywood'], 'Light-up letters spelling the name or age next to the stage.'),
    dec('d13', 'Film-reel cake', 'cake', ['#FFF1E6', '#1D1D1D', '#E63946', '#FFD166'], ['bollywood'], 'A black-and-gold cake with a film-reel topper.', ['birthday']),
    dec('d14', 'Sangeet stage drapes', 'canopy', ['#2B0F1E', '#B5179E', '#FFD166', '#F72585'], ['bollywood', 'desi-glam'], 'Layered satin drapes and spotlights framing the dance stage.', ['wedding', 'party']),
    # y2k
    dec('d15', 'Chrome balloon garland', 'balloons', ['#EDE6FF', '#C0C0D8', '#FF8AD8', '#8AD8FF'], ['y2k'], 'Silver chrome, pink and baby-blue balloons in a big garland.'),
    dec('d16', 'Holographic backdrop', 'arch', ['#F3EDFF', '#B8F2FF', '#FFB8E8', '#D7B8FF'], ['y2k'], 'Iridescent foil curtain with butterfly cut-outs behind the photo spot.'),
    dec('d17', 'Iridescent table glam', 'table', ['#FBF5FF', '#D7B8FF', '#FF8AD8', '#8AD8FF'], ['y2k'], 'Holographic runners, glitter confetti and mini disco balls on the tables.'),
    dec('d18', 'Pastel heart cake', 'cake', ['#FFF0F8', '#FFB8E0', '#FFFFFF', '#FF5CB0'], ['y2k'], 'A vintage piped heart cake with cherries and silver sprinkles.', ['birthday']),
    dec('d19', 'Inflatable lounge', 'seating', ['#EEF6FF', '#FF8AD8', '#8AD8FF', '#C9B8FF'], ['y2k'], 'Clear inflatable chairs and fluffy cushions in a chill corner.'),
    dec('d20', 'Flip-phone photo booth', 'booth', ['#F2E9FF', '#B57CFF', '#FF8AD8', '#FFFFFF'], ['y2k'], 'A giant cardboard flip phone frame with a glitter screen.'),
    # minimal
    dec('d21', 'White hoop with greenery', 'arch', ['#F7F7F4', '#FFFFFF', '#7D9D7A', '#D9D9D2'], ['minimal'], 'A thin metal hoop with eucalyptus on one side. Clean and modern.'),
    dec('d22', 'Single-stem long table', 'table', ['#FAFAF7', '#E8E6DF', '#7D9D7A', '#BFB8A8'], ['minimal'], 'White linen with single stems in glass bottles and simple candles.'),
    dec('d23', 'Monochrome balloon cluster', 'balloons', ['#F5F5F2', '#FFFFFF', '#D7D2C8', '#1F1F1F'], ['minimal'], 'White, sand and black balloons in an organic cluster.'),
    dec('d24', 'Two-tone minimal cake', 'cake', ['#F7F6F2', '#FFFFFF', '#E6E1D6', '#1F1F1F'], ['minimal'], 'A smooth white cake with a black acrylic number topper.', ['birthday']),
    dec('d25', 'Welcome sign on an easel', 'entrance', ['#F6F5F1', '#FFFFFF', '#1F1F1F', '#A7A29A'], ['minimal', 'beach'], 'A clear acrylic sign with the name and date in fine lettering.'),
    # desi glam
    dec('d26', 'Marigold toran entry', 'entrance', ['#3A0F14', '#FF9F1C', '#FFD23F', '#2A9D8F'], ['desi-glam'], 'Strings of marigold and mango leaves framing the doorway.'),
    dec('d27', 'Gota-patti drapes', 'canopy', ['#4A0E1F', '#E9C46A', '#B5172B', '#FFF1D0'], ['desi-glam'], 'Red and gold drapes with gota-patti borders over the main area.'),
    dec('d28', 'Mehendi floor cushions', 'seating', ['#FFF4E0', '#E76F51', '#2A9D8F', '#F4A261'], ['desi-glam'], 'Bright bolsters and block-print cushions on white sheets.'),
    dec('d29', 'Brass diya walkway', 'lights', ['#24100C', '#E9C46A', '#FF9F1C', '#FFF1D0'], ['desi-glam'], 'Brass diyas and urlis with floating flowers along the path.'),
    dec('d30', 'Jharokha photo frame', 'booth', ['#3D0C11', '#E9C46A', '#C9184A', '#FFF1D0'], ['desi-glam'], 'A carved window frame with marigolds for photos.'),
    dec('d31', 'Gold-leaf cake', 'cake', ['#FFF6E5', '#F2D7A6', '#C9A227', '#B5172B'], ['desi-glam'], 'A cream cake with gold leaf and fresh roses.', ['birthday']),
    dec('d32', 'Marigold mandap', 'arch', ['#3A0F14', '#FF9F1C', '#FFD23F', '#C9184A'], ['desi-glam'], 'Four pillars wrapped in marigold with a floral canopy.', ['wedding']),
    # beach
    dec('d33', 'Driftwood arch with linen', 'arch', ['#EAF6F6', '#C9B79C', '#FFFFFF', '#5FB3B3'], ['beach'], 'A driftwood frame draped with white linen and palm leaves.'),
    dec('d34', 'Lantern path', 'lights', ['#0F2A3A', '#FFD48A', '#5FB3B3', '#F4E3C3'], ['beach'], 'Rattan lanterns with candles lining the way in.'),
    dec('d35', 'Seashell tablescape', 'table', ['#F2FAFA', '#5FB3B3', '#F4E3C3', '#E58F65'], ['beach'], 'Sand-coloured runners, shells and small glass jars with candles.'),
    dec('d36', 'Cabana lounge', 'seating', ['#E8F6F5', '#5FB3B3', '#F4E3C3', '#E58F65'], ['beach'], 'Striped cushions under a white cabana for relaxed seating.'),
    dec('d37', 'Tropical balloon wall', 'balloons', ['#EAFBF4', '#2EC4B6', '#FFBF69', '#FF6B6B'], ['beach'], 'Teal, coral and sunny balloons with monstera leaves.'),
    dec('d38', 'Ocean wave cake', 'cake', ['#F0FBFB', '#9AD9DB', '#FFFFFF', '#E58F65'], ['beach'], 'A blue ombré cake with a white chocolate wave and shells.', ['birthday']),
    # generic extras so every theme has enough for every event type
    dec('d39', 'Balloon arch with the name', 'balloons', ['#FFF3F8', '#FF8FB1', '#FFD166', '#7B61FF'], ['boho', 'bollywood', 'minimal', 'desi-glam'], 'A half-arch of balloons with the guest of honour\'s name in big letters.', ['birthday', 'party', 'other']),
]

CHECKLIST = [
    {'phase': 'before', 'title': 'Book photographer & DJ', 'due_offset_hours': -336},
    {'phase': 'before', 'title': 'Order marigold garlands', 'due_offset_hours': -168, 'types': ['wedding']},
    {'phase': 'before', 'title': 'Order the birthday cake', 'due_offset_hours': -72, 'types': ['birthday']},
    {'phase': 'before', 'title': 'Buy candles, cake knife & party poppers', 'due_offset_hours': -48, 'types': ['birthday']},
    {'phase': 'before', 'title': 'Print QR code standees for tables', 'due_offset_hours': -72},
    {'phase': 'before', 'title': 'Props: photo booth frames & signs', 'due_offset_hours': -48},
    {'phase': 'during', 'title': 'Put QR standees on every table', 'due_offset_hours': -2},
    {'phase': 'during', 'title': 'Remind guests to upload before reveal', 'due_offset_hours': 3},
    {'phase': 'after', 'title': 'Return rented decor', 'due_offset_hours': 48},
    {'phase': 'after', 'title': 'Share recap reel with family', 'due_offset_hours': 72},
]

# The basics every event needs, in their own list. key lets the app tick "decor" when a final decor is picked.
BASICS = [
    {'key': 'venue', 'title': 'Venue booked', 'due_offset_hours': -504},
    {'key': 'caterer', 'title': 'Caterer booked', 'due_offset_hours': -336},
    {'key': 'decorator', 'title': 'Decorator booked', 'due_offset_hours': -336},
    {'key': 'food', 'title': 'Food menu finalised', 'due_offset_hours': -168},
    {'key': 'decor', 'title': 'Decor finalised', 'due_offset_hours': -168},
]

# Rough rates for showing an INR price in another currency. Only for filtering suggestions by budget.
CURRENCIES = [
    {'code': 'INR', 'symbol': '₹', 'per_inr': 1, 'amazon': 'www.amazon.in'},
    {'code': 'USD', 'symbol': '$', 'per_inr': 0.012, 'amazon': 'www.amazon.com'},
    {'code': 'GBP', 'symbol': '£', 'per_inr': 0.0095, 'amazon': 'www.amazon.co.uk'},
    {'code': 'EUR', 'symbol': '€', 'per_inr': 0.011, 'amazon': 'www.amazon.de'},
    {'code': 'AED', 'symbol': 'AED ', 'per_inr': 0.044, 'amazon': 'www.amazon.ae'},
    {'code': 'CAD', 'symbol': 'C$', 'per_inr': 0.016, 'amazon': 'www.amazon.ca'},
    {'code': 'AUD', 'symbol': 'A$', 'per_inr': 0.018, 'amazon': 'www.amazon.com.au'},
    {'code': 'SGD', 'symbol': 'S$', 'per_inr': 0.016, 'amazon': 'www.amazon.sg'},
]


def check():
    ids = [x['id'] for x in GAMES]
    assert len(ids) == len(set(ids))
    assert all(f'g{i}' in ids for i in range(1, 19)), 'original game ids must stay'
    cats = {c['id'] for c in GAME_CATS}
    for x in GAMES:
        assert x['cat'] in cats and len(x['how']) >= 3, x['id']
    themes = ['boho', 'bollywood', 'y2k', 'minimal', 'desi-glam', 'beach']
    for th in themes:
        for ty in ['wedding', 'birthday', 'party', 'other']:
            n = [d for d in DECOR if th in d['themes'] and ('types' not in d or ty in d['types'])]
            assert len(n) >= 4, (th, ty, len(n))
    for aud in [K, T, A, F]:
        for ty in ['wedding', 'birthday', 'party', 'other']:
            assert len([x for x in GIFTS if aud in x['for'] and ('types' not in x or ty in x['types'])]) >= 3, (aud, ty)
            assert len([x for x in GAMES if aud in x['for'] and ('types' not in x or ty in x['types'])]) >= 6, (aud, ty)


if __name__ == '__main__':
    check()
    path = sys.argv[1]
    with open(path, encoding='utf-8') as f:
        cat = json.load(f)
    cat['game_cats'] = GAME_CATS
    cat['games'] = GAMES
    cat['decor'] = DECOR
    cat['gift_ideas'] = GIFTS
    cat['currencies'] = CURRENCIES
    cat['checklist_starter'] = CHECKLIST
    cat['basics'] = BASICS
    cat['audiences'] = [
        {'id': K, 'label': 'Kids', 'emoji': '🧸'}, {'id': T, 'label': 'Teens', 'emoji': '🎧'},
        {'id': A, 'label': 'Adults', 'emoji': '🥂'}, {'id': F, 'label': 'All ages', 'emoji': '👨‍👩‍👧'},
    ]
    cat.pop('gift_starter', None)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(cat, f, ensure_ascii=False, indent=2)
        f.write('\n')
    print('games', len(GAMES), 'decor', len(DECOR), 'gift ideas', len(GIFTS))
