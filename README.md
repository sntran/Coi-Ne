# Coi Nè

Coi Nè is a set of educational web games for children of 3 to 5 years old.
"Coi nè!" means "Look at this!". Small children say it when they find something new.

The site is at <https://sntran.github.io/Coi-Ne/>.

> Built for An Nhiên and An Yên, with love from Mom Quỳnh Uyển and Dad Sơn.
>
> Làm tặng An Nhiên và An Yên, với tất cả tình thương của mẹ Quỳnh Uyển và ba Sơn.

The dedication is also on the first screen, below the Play button, and at the top of the About page.
The text is in `dedication.to` and `dedication.from` in the language files.

## Goal

The children in this family were born in the US. The parents were born in Vietnam. The games:

- Teach through curiosity and play.
- Teach the Vietnamese language and culture, with the traditional folk games that the parents played as children.
- Help the child connect Vietnamese and English. Vietnamese is the main language. English is a tap away.

The child does not have to read. The voice speaks each instruction. There are no timers, no lives,
no scores that go down, and no "game over" screen. A wrong answer gets a kind "Thử lại nha".

## How to play

1. Open the site. Tap the large red **Play** button. (iPad browsers speak only after a tap.)
2. The home screen is the map of the village (see "The village" below). Tap a place: the child and Sỏi, the dog, walk
   there. Each place has some games.
   The button with four squares, or the signpost near the house, opens the list of all the games.
   The first group of the list has the games that build something that stays: the houses and the farm.
   After it are the books of the library: stories that stop at a problem, and the child solves it.
   Then come the learning games, and the move games (Trò chơi vận động):
   the child stands in front of the camera and plays with the body. After them are the folk games (Trò chơi dân gian).
   The next group has the thinking games (Trò chơi trí tuệ): Go and chess puzzles, and two card games.
   The last group has the explore games: the floating market, the instruments, the festivals,
   Flock Ahead, a game for the car, and Smashterpiece, a game to carve a statue from a block of stone.
   The **sticker book** button is at the top left of the map.
3. Tap a game. The voice says the name of the game, and then the game opens.
4. In each game:
   - The **Home** button (the house) is at the top left. It goes back to the place, or to the list.
   - The **speaker** button speaks the instruction again.
   - The small **EN** button on a picture, a word, a color, a number, or a shape speaks the Vietnamese word
     and then the English word. In English mode, the button is **VI**.
5. After 5 correct answers in a row, the child gets a star. The games also grow with the child
   (see "How the games grow with the child" below). The child does not choose a level.
6. Each star also gives a new sticker for the sticker book, and a new thing for the room of the child.
7. After the rest time (20 minutes by default), Sỏi gets sleepy and asks the child to rest.
   A parent holds the button for 3 seconds to play again.

### Play with a game controller

All the games work with a game controller (gamepad): a Bluetooth or USB controller for Xbox, PlayStation,
Switch, or a different controller that the browser knows. Connect the controller to the phone, the tablet,
or the computer, and then press a button. A large finger comes on the screen, and an orange ring shows
the control under the finger.

| Button | What it does |
| --- | --- |
| D-pad (the arrow buttons) | Jumps the finger to the next control in that direction. At the end of a list, it scrolls the list. |
| Left or right stick | Moves the finger freely: to a place on a picture, along a letter to trace, or across the strings. |
| A (or X, or a trigger) | The finger. Press to tap. Hold to hold or to drag, and let go to drop. Hold A on the gear for 3 seconds to open the settings. |
| B (or Back) | Goes back: **No** in a question, the close button of the settings, or the **Home** button. |
| Y (or Start) | Speaks the instruction again. |

The buttons are for the place on the controller, not for the letter on it. On a Switch controller, A is the
bottom button. The finger does what a real finger does, so each game, each drag, and each instrument works
with no change. A touch on the screen hides the finger. Some browsers play sound only after a touch on the
screen: if you hear nothing, touch the **Play** button one time.

Flock Ahead and Smashterpiece are separate apps (see below). They do not use the controller yet.
In the move games, the controller can push the **Play with touch** button and play the touch mode.

### Play with the body: the move games

In the move games, the child looks at the screen and not down at it. The camera of the phone, the tablet,
or the computer sees the child, and the child plays with the hands and the body. Two children can play
together. The game can see three children, but two children have more space.

1. Put the device at the height of the eyes of the child, for example on a shelf or a table. A TV with a
   tablet or a computer connected to it is good too.
2. Make a clear space. The child stands about two steps (1.5 to 2 meters) from the camera.
3. Use a bright room. Light from the front of the child is best. A window behind the child makes the child dark.
4. Open the game. The first time, the browser asks for the camera: allow it. The first time, the game also
   downloads the body tracker (about 20 MB). Then it works offline.
5. Sỏi tells the child to step back or to come closer. When the camera sees the child well, the game starts.
   A ring in the color of each child shows the hands, and a star shows each child.
6. When nobody is in the picture, the game waits, and Sỏi asks the child to come back.

With no camera, or when the parent does not allow it, tap **Play with touch**: the same game works with taps.
The picture of the camera stays on the device. The game does not save it and does not send it.

### Each touch gets an answer

A child touches what looks nice, and does not know which pictures the game listens to. So no touch is lost:

- A control moves a little under the finger, also when the game waits. A finger that slides on the control is still a tap.
- A picture that no part of the game takes moves a little too, and a ring shows the place of the finger.
- After two such touches, the things that the child can use jump. After three, Sỏi says the instruction again. A touch on Sỏi
  does both at once.
- The child does not wait for the end of the words, when the game does not need them: in the card and board games, and in most
  move games with touch, the first good touch counts.

The rules are in `js/logic/lost.js`, and `js/core/lost.js` uses them in the stage of each game.

### How the games grow with the child

Each level has one or more **steps**. A higher step is the same game, a little harder:
larger numbers, more choices, more cards, faster moves, or a better Sỏi.

- After 3 good answers in a row, the game goes one step up.
- After 2 hard answers in a row, the game goes one step down. A hard answer is a wrong answer,
  or a round with many mistakes (for example a memory board with many turns, or a goat found only after the hint).
- At the last step of a level, a star takes the child to the next level. Sỏi says so. There is no question.
  In Cảm xúc and Tập viết, the next level is another kind of play (slow breaths, digits), not a harder one.
  There Sỏi asks first, and the child taps the green check for yes or the round arrow for no.
- If the new level is too hard (3 hard answers in a row at its first step), the game goes back to the
  last step of the level before. Sỏi says "Mình chơi lại trò quen một chút nha!"
- The child sees no step number and no "down". The next round is only a little easier.

The steps keep most answers correct, with some effort. Learning is fastest near 85% correct answers
([Wilson et al., 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6831579)). A study of popular preschool apps found
that most apps do not change the difficulty, and that children then drill the same skill with no progress.
The study tells apps to make the game harder as the child learns, and easier when the child has difficulty
([UC Irvine, 2018](https://news.uci.edu/2018/09/19/most-preschool-math-literacy-apps-not-designed-to-help-children-learn-uci-study-finds)).

The steps of each game are in `STEPS` in `js/logic/progress.js`. The rules for each step are in the
logic module of the game, for example `RANGES` in `js/logic/numbers.js`.

| Game | What a higher step changes |
| --- | --- |
| Số đếm | Level 1: 1–5, then 1–10, then 6–10. Level 2: 1–4, then 1–6, and a shorter look. Level 3: count to 10, 15, then 20. Level 4: from a large difference to a difference of 1 or 2, up to 20. Level 5: add to 5, 10, 15, then 20. |
| Quy luật | Step 2: 4 choices. |
| Phân loại | Level 1 step 2: 3 boxes. Level 2 step 2: 12 things. |
| Chữ cái | Level 2: 3, then 4 letters. Level 3: 4, 5, then 6 letters. |
| Thanh điệu | Level 3: 3, 4, then 5 tones. |
| Lật hình | Level 4: 12, 16, then 20 cards. |
| Ghép hình | Levels 2 and 3: more pieces need a turn. |
| Chợ nổi | More fruit, and at level 4 up to 4 bags. |
| Chia đều | More things, more friends, and at level 3 up to 4 rows of 5. |
| Tập tầm vông | More moves, faster moves, and at the top 4 cups. |
| Chi chi chành chành | The hand closes faster. At the top, two tricks. |
| Chơi chuyền | Level 3: 3, 4, then 5 sticks for each throw. |
| Nu na nu nống | Level 2 step 2: 4 friends. |
| Nhảy lò cò | Level 1 step 2: the next square shines only after a mistake. Level 2 step 2: the real rule. On the way back, pick up the pebble from the square before it. |
| Bịt mắt bắt dê | Smaller goats, and at the top 3 goats. |
| Rồng rắn lên mây | The doctor runs faster. |
| Ô ăn quan | Sỏi plays better. |
| Học đàn | Each step is the next lesson of the unit. See the row of Học đàn below. |
| Cờ vây | Each step is a new idea, from easy to hard. See the row of Cờ vây below. |
| Cờ vua | Each level has 3 steps, from easy to hard. See the row of Cờ vua below. |

Tô màu, Nhạc cụ, and Lễ hội are free play. Oẳn tù tì is a game of chance. These games have no steps.
Tập viết, Nối điểm, Sỏi trốn đâu?, Tìm điểm khác, Tìm đồ, Cảm xúc, Bài trái cây, and Câu cá have no steps yet. Their levels change the game,
but inside a level each round is the same.

### Settings for parents

Hold the gear button on the map for 3 seconds. The settings let you change:

- The language: Vietnamese (the default) or English.
- The voice: on or off. When the voice is off, the games show the text with a speaker icon.
- The speech rate.
- **Who speaks Vietnamese**: Mỹ Duyên, Thục Đoan, or the voice of the device. Tap a voice to hear it.
- The voice of the device for each language, if the device has more than one voice.
- **Record your own voice** (see below).
- The level of each game.
- **Open all the places of the village**: the child can go to all the places and all the games, with no repair and no star.
- **Season games**: when they are open, and a button that opens the calendar (see "The calendar").
- The **rest time**: off, 15, 20, or 30 minutes.
- The **About** page: the goal of Coi Nè, and the source and license of each picture.

Mỹ Duyên and Thục Đoan are Southern Vietnamese voices that are in the app (see "Voices of the app"). They work
the same on each device, also with no internet connection. The app downloads only the voice that you choose (32 to 37 MB).
On mobile data, it downloads only the parts that the games need, until there is Wi-Fi. The settings show the state of the
download.

English always uses the voice of the device. The settings also show if the device has a voice for English, and for
Vietnamese when you choose the voice of the device.
If a voice is missing, the games show the text with a speaker icon.
On an iPad, you can add a Vietnamese voice in **Settings → Accessibility → Spoken Content → Voices**.
On an Android phone, the list can show a Vietnamese voice before its data is on the phone. Then the voice
does not speak, and the games show the text. The last line of the voice settings tells what the voice did
with the last text, for example the error `synthesis-failed`. To get the data, open **Settings → System →
Languages → Text-to-speech output**, tap the gear of **Speech Services by Google**, choose **Install voice
data**, and download Vietnamese.

## The games

### The title screen

The name of the app is there in letters of clay. Each letter jumps and plays a note. Sỏi says hello, laughs, waves, or turns around when a
child touches Sỏi. Sometimes a butterfly, a sparrow, or a rooster with chicks comes to visit. There is only one of these at a time, so the
red Play button stays the main thing. When the device asks for less motion, nothing moves alone. The first picture of the screen is in
`index.html`, so the child sees Sỏi while the app loads.

### The village (Làng của con)

The child lives in a small village of the South: a house, a garden, a library, the yard of the đình, a banyan tree, and a
floating market on the canal. On the other side of the canal are a school, a workshop, a nhà rông, a field, and a car.

On the first day, three things are broken. A bubble on the map shows each of them:

| Repair | What the child does |
| --- | --- |
| The roof | Drag each tile piece to the hole with the same shape. |
| The garden | Pull out the weeds and count them. Then drag each plant to the bed with the same plant. |
| The bridge | Put the planks in the order of their numbers, 1 to 5. Then the clouds on the other side go away, and boats come. |

- A wrong piece goes back, and Sỏi says "Thử lại nha". After two mistakes, the right hole or plank shows itself. A repair
  that is not complete stays as it is for the next time.
- A place shows only 2 or 3 games at first. Each star from these games shows one more. So a small child does not see
  61 games at one time. The button with three points shows all the games of the place. A game that the child played before is always
  there. The list always has all the games, and a parent can open all the places in the settings.
- After the repairs, the bubbles show games at three places. The places change each day. There are never more than 3 bubbles.
- **The room** (Phòng của con) is the inside of the house, with the same posts, bricks, and shutters. The village is
  around it. Each repair and each star gives a thing, for example a lamp, a cat, or a fishbowl (16 things). The child drags the things into the room, moves them, and turns them with a tap. The frame on the wall shows
  the newest picture that the child saved in the Coloring game.
- There are no coins, no shop, no tasks with a time limit, and nothing gets lost.

The rules are in `js/logic/world.js`. The pictures are 3D toys that a tool draws one time (see "The pictures of the
village" below). The phone or the tablet shows only pictures, so the village needs no 3D graphics on the device.

Two games of the list also build something that stays.

Most games here are short rounds. These two games build something that stays: the houses of the village, and
the animals and the beds of the farm. The village is in the browser of the device, as the stars are.

| Game | Levels |
| --- | --- |
| Xây nhà (Build a house) | The child chooses one of two plans, and then taps blocks of the same kind that touch: wood, palm leaves, bricks, stones, and glass. The blocks go to the building site, and the house grows with each kind of material. The card shows how many are left. 12 places: a palm leaf house, a bridge, a house on stilts, a bakery, a school, a market, a đình, a nhà rông, and more. A complete house stays in the village, and a friend comes to visit. 1: 3 kinds of blocks. 2: 4 kinds, and a house needs more. 3: a group must have 3 blocks. 4: 5 kinds, and a group must have 3 blocks. |
| Nông trại (The farm) | A friend asks for vegetables or fruit. The child plants seeds, taps the cloud for rain, taps the sun, picks what grows, and gives it to the friend. After some friends, a hen, a duck, a pig, a scarecrow, a cow, a buffalo, and more beds come to the farm, and they stay. 1: one kind, up to 4. 2: two kinds, and sometimes eggs from the hen. 3: each plant gives 2, so the child thinks how many plants are enough. 4: two kinds, and each plant gives 2 or 3. |

Farm games and match games for adults often use a clock, coins, and lost harvests to call the player back. These
two games do not:

- There is no wrong tap in Xây nhà. A block that the house does not need goes away, and new blocks come. The board
  always has a group that helps.
- No plant dies, and nothing is late. The plants grow while the child plays, not after some hours. When the child
  comes back on a different day, the plants are a little bigger.
- There are no coins, no shop, and no messages.
- The village stays when a level changes. Only the browser data has it: when a parent deletes the data of the site,
  the village goes away.

### The library (Thư viện)

The library is next to the garden. It has books, and a book here is a story that stops when somebody has a problem. The child
solves the problem with the hands, and then the story goes on. Each page stands up from the paper as a small world.

| Book | What the child does | What the child learns |
| --- | --- | --- |
| Cây tre trăm đốt (The bamboo with one hundred joints) | Touches the pieces for the magic of Bụt ("Khắc nhập!"), and ten pieces come together. Hangs bamboo on the two sides of a pole. Joins bamboo to get over a stream. Takes the bamboo apart again ("Khắc xuất!"). | Counting by tens to 100 and back. Equal weights. Adding lengths. |
| Sơn Tinh, Thủy Tinh | Gives each animal its nine tusks, spurs, and manes. Puts earth on the hill while the water comes up. Closes the dike with sacks. Makes rain from the sea. | The parts of nine. Higher and lower. Lengths that fit. The way of the water. |
| Con quạ và bình nước (The crow and the jar) | Tries which things go under water. Puts stones into the jar until the crow can drink. Shares water into three cups. | What floats. Why water rises. The same amount in a thin cup and in a wide cup. |
| Cây khế (The star fruit tree) | Finds what a tree needs. Measures the cloth for a bag of three hands. Puts gold on the two sides of the bird. Takes gold away until the bird can fly. | Growing. Measuring. Equal weights. Too heavy. |

Four books are for older children, from about 6 years. They have the mark **6+** on the shelf, and the map does not call a small child
to them:

| Book | What the child does | What the child learns |
| --- | --- | --- |
| Trạng Lường cân voi (The scholar who weighed an elephant) | Floats a pomelo out of a deep hole. Uses a boat and stones to weigh an elephant. Weighs all the baskets of stones. Finds how thick one sheet of paper is. | Water lifts light things. The same weight. Multiplication (up to 8 × 8). Division. |
| Bánh chưng, bánh giầy (The square cake and the round cake) | Sets the clock for the pot. Puts the cakes of the king in equal rows. Shares cakes on plates. Cuts a cake with strings. | Hours on a clock. Times tables (up to 9 × 7). Division with a rest. Halves, quarters, sixths, eighths, and ninths. |
| Vừa gà vừa chó (Hens and dogs) | Puts enough coops for the hens. Chooses the jump of a dog over a pond with frogs. Finds how many hens and how many dogs there are from the heads and the legs. | Division, and what to do with the rest. Multiples. The old riddle "36 animals, 100 legs". |
| Chú Cuội cung trăng (Cuội on the moon) | Moves the sun so that the shadow of the tree covers Cuội. Turns the Earth. Moves the moon around the Earth. | Shadows. Day and night. Why the shape of the moon changes. |

In these books, the child thinks first, and then the world gives the answer: the hens run into the coops, the dog jumps, or the
clock turns. A product has the group first, as in the schools of Vietnam: 7 × 3 is seven, three times.

- **There is no answer to choose.** The idea is the only way to the goal. The hill must be higher than the water, or the water
  comes over it. The child tries, sees at once what happens, and tries again. Each thing can go back at no cost.
- The first try belongs to the child. When nothing happens for a time, or after some moves that did not help, Sỏi gives the
  idea in other words. After that, a hand shows a good move.
- The numbers grow in 3 steps. A book with all its problems solved gives a star.
- The book remembers its page. The arrow stays closed until the problem is solved. After the first time, all the pages are open.
- With **touch**, the child drags a thing, or taps it. With a **game controller**, A does the same. The **camera** button at the top
  starts the camera: the child holds a hand on a thing to take it, and on a place to put it. For the magic of Bụt, the two hands
  come together ("Khắc nhập!") or go apart ("Khắc xuất!").

The stories are old folk tales, and the texts are new. To make a new book, see "How to add a book" below.

### Learning games

| Game | Levels |
| --- | --- |
| Tô màu (Coloring) | Choose a picture in 8 groups (also Tết and Trung Thu). Tap a color, then tap an area. Undo, Clear, and Save. Saved pictures go to the Gallery. |
| Số đếm (Numbers) | 1: match a digit to a group. 2: quick look: see 1 to 6 pebbles for a short time, and tell the number without counting. 3: count to 20. 4: which group has more or fewer. 5: add to 10. |
| Chia đều (Fair share) | 1: share things between 2 or 3 friends, so that each friend has the same number. A friend with fewer things is sad. Drag a thing from one plate to another plate, or back to the pool. 2: each friend wants the same number of things. Fill the plates, then tell how many in all. Sỏi counts by plates: 2, 4, 6. 3: plant rice in rows, and count by rows. Then the field turns, and the total stays the same. |
| Quy luật (Patterns) | 1–3: AB. 4–6: AAB and ABB. 7–9: ABC. Colors, then shapes, then sizes. |
| Ghép hình (Shape builder) | Drag shapes into an outline. Tap a shape to turn it. 2, then 4, then 6 shapes. |
| Phân loại (Sorting) | Drag things into boxes. 1: one rule. 2: two rules, for example "big and red". |
| Chữ cái (Letters) | 29 Vietnamese letters or 26 English letters. 1: listen. 2: find the first letter of a picture. 3: find the letter that Sỏi says. |
| Thanh điệu (Tones) | 1: listen to the 6 tones of a syllable (ma, má, mà, mả, mã, mạ). 2: hear a word and choose its picture, for example cá or cà. 3: hear a syllable and choose its tone. The game never asks the child to hear the difference between hỏi and ngã, because they sound the same in the South. |
| Tập viết (Trace a letter) | Move a finger along the strokes of a letter. Start at the green dot. 1: letters. 2: digits. |
| Nối điểm (Dot-to-dot) | Tap the dots in order. A picture comes. 1: 10 dots or fewer. 2: up to 20 dots. |
| Lật hình (Memory pairs) | 4, then 6, then 8, then 12 cards. |
| Sỏi trốn đâu? (Where is Sỏi hiding?) | Words for places: on, under, in, behind, in front of, next to. 1: find Sỏi. 2: choose the right picture. 3: drag Sỏi to the place. |
| Tìm điểm khác (Spot the difference) | Two shelves with toys look the same, but some things are not the same. Tap each difference on either picture. A red ring marks it, and Sỏi tells what changed. 1: 3 differences: a thing is missing, or a thing is another thing. 2: 4 differences, and a thing can have new colors or be upside down. 3: 5 differences in smaller pictures, and a thing can be bigger. After 3 wrong taps, one difference shines. |
| Tìm đồ (Find it) | A pile of pictures. The list shows the things to find. A tap on another thing says its name, so the child learns words too. 1: find 3 things in 10 things that do not touch. 2: 18 things on top of each other. 3: 26 smaller things, find 4. 4: Sỏi hides in a pile of 30 things, and only a part of Sỏi shows. After 3 wrong taps, the thing shines. |
| Học đàn (Piano lessons) | A path of 41 small lessons, as in a first piano book. Each level is a unit of 5 or 6 lessons, and after 3 good rounds the next lesson comes. A star at the last lesson opens the next unit. The path follows two well-known ways to teach music to young children. The Kodály way: hear and sing before reading. The notes come in this order: Sol and Mi (the "cuckoo" call), La, Đô Rê Mi, the five notes Đô Rê Mi Sol La (Vietnamese folk songs use a five-note scale too), Fa, the low Sol and La, Si, and the high Đô. The rhythm comes with the notes: ta (one beat), ti-ti (two fast sounds), ta-a (one long sound), and suỵt (a rest), with stick signs. The Suzuki way: listen first, copy by ear, and learn a song part by part. There are four kinds of lessons. Echo: Sỏi plays a short melody, and the child plays it back; the melodies become longer in the round. Song: three plays. 1: Sỏi plays each part, and the child plays it with the next key lit. 2: the whole song with the lit keys. 3: the child reads the colored notes, and the keys do not shine. Find: the keys have no names, and the child finds Đô from the group of two black keys, and Fa from the group of three black keys. Rhythm: Sỏi plays a rhythm on a drum, and the child plays it back; the speed can be a little different. Units: 1: Sol and Mi, ta and ti-ti. 2: La, ta-a and the rest. 3: Đô Rê Mi, find Đô. 4: the five notes. 5: five fingers on Đô to Sol, find Fa (Ode to Joy, Lightly Row, Jingle Bells). 6: Đô to La, and the low Sol and La (Twinkle, Twinkle, Little Star; London Bridge; Old MacDonald). 7: Si and the high Đô, then the old songs again, with no end. A wrong key only plays its note: in an echo, Sỏi plays the melody again, and after a second mistake the keys shine. The songs are old folk songs or old music, free for all to use, or short songs made for Coi Nè. |
| Cảm xúc (Feelings) | 1: meet 6 faces of Sỏi. 2: a short story, then choose how Sỏi feels. 3: breathe slowly with Sỏi. |

### Move games (Trò chơi vận động)

| Game | Levels |
| --- | --- |
| Đầu, vai, đầu gối (Head, shoulders, knees) | Sỏi says a part of the body, and the child touches it with a hand: the head, the ears, the nose, the shoulders, the tummy, the knees, the toes, or both hands up. Each child holds the touch for a moment. With two or three children, the round ends when each child did it, and each child gets a cheer. Each level has 2 steps. 1: the head, the tummy, the shoulders, and hands up. 2: all the parts. 3: two parts in a row, then three parts, with numbered cards. 4: Sỏi says the parts in the other language (English for a Vietnamese child), and after each round Sỏi says the word in both languages. A card at the top shows the part. In step 2 of levels 1 and 2, and in level 4, the card comes only when the child needs help. When the camera cannot see the legs, the game does not ask for the knees and the toes. |
| Bắt bong bóng (Catch the bubbles) | Bubbles float near the children. A touch with a hand catches a bubble, and the bubble goes into the jar at the top. A wrong bubble only floats away, slowly. All the children fill the same jar together. Each level has 2 steps. 1: catch all the bubbles. 2: catch the bubbles of one color. 3: catch the bubbles with one number, then catch the numbers in order: 1, 2, 3, 4. 4: catch the letter that Sỏi says. |
| Bé làm tượng (Freeze like a statue) | The music plays, and the children dance. When the music stops, each child stands still like a statue. A ring over each child fills while the child stands still. A child that moves only makes the ring go down slowly, and Sỏi says "stand still". Each level has 2 steps. 1: stand still in any shape. 2: a shape: both hands up, the arms out to the sides, the hands on the head, or the hands on the hips. 3: also one hand up, stand on one leg, and the hands on the knees, and the statue stands for a longer time. 4: Sỏi says the shape in the other language, and after each round Sỏi says the word in both languages. A card at the top shows the shape. In step 2, and in level 4, the card comes only when the child needs help. When the camera cannot see the legs, the game does not ask for the shapes with the hips and the legs. |
| Con cò bay (Fly like a stork) | Sỏi says the folk verse "Con cò bay lả bay la". Each child has a stork. Each flap of the arms (up, then down) moves the stork nearer to the rice field. Each level has 2 steps. 1: fly the stork to the field. 2: then stand on one leg like a stork. 3: Sỏi says the number of flaps, and the clouds show the numbers. With one child, Sỏi counts each flap. 4: stand on one leg, then on the other leg. When the camera cannot see the legs, the game does not ask for one leg. |
| Nhảy dây (Jump the rope) | A long rope goes from a post to a coconut tree. Sỏi sits on the post and turns the rope. When the rope comes down to the ground, the children jump. A ring over each child counts the good jumps. A child that misses gets no jump, and the ring shakes a little. When nobody gets over the rope, the rope turns more slowly. Each level has 2 steps. 1: the rope stays on the ground, and each jump is good. 2: the rope turns slowly. 3: the rope turns faster, and Sỏi counts the jumps. 4: a low rope (jump) or a high rope at the head (sit down). Sỏi says which rope comes next. |
| Tàu lửa (The train) | The children run in place, and each step moves the train. Two or three children run the same train. Each level has 2 steps. 1: run to the end of the track and pick up a friend. 2: at a red light, stand still until the light is green. 3: stop the train at the station of the friend that Sỏi says. A stop at a wrong station is not bad: Sỏi says the name, and the train goes on. 4: stop at the station with the number that Sỏi says. |
| Trống lân (The lion drums) | For the evening of the Mid-Autumn Festival. Each child has two drums, at the left and at the right of the body. A hand that touches a drum plays it, and the lion dances. Each level has 2 steps. 1: play the drums freely, until the lion dances. 2: Sỏi plays a beat of 2 or 3 hits, and the children play the same beat. 3: a beat of 3 or 4 hits. 4: also a gong over the head. After a wrong drum the ring of the child shakes, and the child starts the beat again. After some wrong drums, or a long wait, Sỏi plays the beat again. |
| Hứng trái cây (Catch the fruit) | A monkey in a tree has a lot of fruit of the South, and lets it fall. Each child has a basket that goes with the body, and the child steps to the left or to the right to catch the fruit. All the children fill the same list at the top. Each level has 2 steps. 1: catch any fruit, and Sỏi says its name. 2: catch only the fruit that Sỏi says. 3: catch the correct number of one fruit, and Sỏi counts. 4: catch a list of 2 or 3 kinds of fruit. A fruit that is not on the list jumps out of the basket, and Sỏi says what it is. After 3 misses in a row, the fruit falls more slowly. |
| Thả diều (Fly the kite) | Each child has a kite, and paper stars hang on strings. The child holds the arms out like an airplane and leans to a side, and the kite flies to that side. Both arms up: the kite goes up. Both arms down: it goes down. Each level has 2 steps. 1: get all the stars; the height comes automatically. 2: Sỏi says the way: left or right, then also up or down. 3: get the stars in the order of the numbers. 4: Sỏi says 2 or 3 colors, and the children get the stars in that order from memory. The kite must stay on a wrong star for a moment before Sỏi says "try again", so a kite can fly over a star. |
| Đá cầu (Keep the shuttlecock up) | A shuttlecock with feathers comes down slowly, and the child hits it up again with the head, a hand, or a lifted leg. With two or three children, it goes from one child to the next. A shadow on the ground shows where it comes down. Each level has 2 steps. 1: hit it with any part of the body. 2: Sỏi says the number of hits and counts them. 3: Sỏi says the part: the head, a hand, or a leg, then also the left hand and the right hand. 4: in the evening, count down from 5 or 10, and the shuttlecock flies to the moon. When it falls on the ground, Sỏi throws it again, and the count stays. When the camera cannot see the legs, the game does not ask for a leg. |
| Ban nhạc tí hon (The little band) | The child pretends to play, and the instrument makes real music. An instrument shows on the body of each child: a violin, a đàn cò, a t'rưng, a guitar, or two drums. For the violin and the đàn cò, one hand moves like a bow: a fast hand is loud, a slow hand is soft, and a hand that rests is silent. The other hand finds the note. On the violin and the guitar, a hand that goes up makes a high note. On the đàn cò, a hand that goes down makes a high note, as on a real one. The guitar sounds when a hand goes up or down in front of the tummy, and the t'rưng and the drums sound when a hand hits them. A child who moves the bow with the left hand gets a turned instrument. To change the instrument, hold a hand in the ring over the head. All the notes come from one five-note scale, so two or three children always sound good together. Each level has 2 steps. 1: play freely, and animals come to listen. 2: play fast like the rabbit or slowly like the turtle. 3: play high like the chick or low like the water buffalo. 4: two things at the same time, for example fast and low; in step 2 of this level, Sỏi only plays, and the children play the same by ear. |
| Đảo tuyết (Snow island) | Each child has a snow island with cubes to build, and it stays from day to day. Below, "The snow island" tells how it works. It is open from 1 December until the mai tree comes. |
| Cây mai Tết (The Tết mai tree) | Each child has a mai tree for Tết: take off its leaves, water it each day, and open its flowers on the first day of Tết. It is open near Tết. Below, "The Tết mai tree" tells how it works. |
| Ông Táo về trời (The kitchen gods fly to the sky) | The child steers a carp with a kitchen god on it to the sky, and the carp becomes a dragon. It is open in the last week before Tết. Below, "The kitchen gods fly to the sky" tells how it works. |

#### The snow island (Đảo tuyết)

The snow island has no levels and no wrong answer. It is a world of cubes on a pink winter evening, with a wood
house, a pond, a forest, and a large tree in the middle. The child builds and decorates it, and it stays in the browser of the device.

**The way to the island is a magic snow globe.** It stands at the house of the child in the village, and it is larger than the other games. The
island of the child is in the glass, with all the things that the child built.

- When a present waits, snow comes out of the house on the map, and a bubble shows the globe. Sỏi says it one time.
- A tap on the globe: it shakes, it comes near, and the evening of the island comes around it. The first journey takes about 3.5
  seconds, and each later journey about 1.5 seconds. A tap or a button of a controller makes it shorter.
- In front of the camera, the child sees the own picture in the glass, and steps back until the whole body is in it. Then
  white snow fills the screen, and the island is there.
- On the way back, the island gets small and goes into the globe at the house. The new things are in the glass.
- When the device asks for less movement, the globe does not fly or shake.

| The child wants to | In front of the camera | With touch |
| --- | --- | --- |
| Make a friend dance | Put one hand up. A mitten shows on the screen. Move it over a friend. | Tap the friend. |
| Take a thing | Hold the hand on a thing at the top (1 second), or on a thing on the snow (1.5 seconds). A ring fills. | Drag the thing. |
| Put it down | Hold the hand on the snow (1 second). The tile is green. The thing is red when it cannot stand there. | Let go. A tap on a thing at the top also puts it on the snow. |
| Put down many | A new thing stays in the hand, so the child can put down more of them. | Tap the thing at the top again. |
| Stop | Hold the hand on the mitten at the right. | Let go. |
| Build with blocks | Choose the first button of the row at the top: it changes between the friends and the blocks. Move the hand over the snow to build a wall. Keep the hand still to build a tower. | Tap a block at the top. Then tap the snow, or draw a wall with the finger. |
| Turn it | Put it back on the same place. | Tap it (for the things that have a front). |
| Put it away | Hold it on the row at the top. | Drag it to the row at the top. |
| Take things away quickly | Choose the eraser, and hold it on a thing (0.8 seconds). | Choose the eraser, and tap the thing. |
| Throw a snowball | Choose the snowball button. One hand aims with the cross. The other hand goes up quickly. | Choose the snowball button, then tap a place. |
| See the other parts of the island | Move the hand to the edge of the screen. | Drag the snow. |
| See the presents | Hold the hand on the present at the right. | Tap the present at the right. |

- **A button in the other hand.** One hand points, and the other hand can hold a game controller or a small remote (for
  example a remote for slides). Its button (A, Enter, Space, or Page Down) chooses at once, so the child does not wait for
  the ring.
- **The snowballs.** A ball is very large when it leaves the child, and it gets small on its way to the thing. The thing
  bends, and pieces of it fly away for a moment. Nothing breaks. Each thing that a snowball hits dances and plays a note, and then gives the hit to its neighbors. A
  friend gives it to all four sides. A friend that slides, such as the penguin, gives it only along its line. The elephant
  throws a snowball with its trunk to the first thing in front of it, also when that thing is far away. Most decorations
  end the chain. So the child can build a long line of friends and see them dance one after the other.
- **Each friend has its own dance**: the rabbit jumps, the penguin slides, the dragon flies, and the fireworks go up. The
  trees of the forest let their snow fall.
- **A child with one hand** can also throw: hold the cross on a thing for 2.2 seconds.
- **The blocks** (snow, ice, stone, wood, logs, brick, bamboo, candy, and lantern) have no limit. A stack can have 5 things. All the other things
  can also be on the island more than one time. The island has 21 x 21 cells without the corners.
- **The presents.** There are 25. One waits on the first day and one comes on each new day. Sỏi also wishes for another move
  game, and its picture shows in a bubble over Sỏi. One good round of that game brings a present, so the child moves the
  whole body between two visits. Up to 5 presents wait in front of the tree, and nothing gets lost. There is
  no clock that counts down.
- **A present that opens** shakes, then the dark shape of the new friend shows, and then the friend dances. Sỏi says its
  name and a funny sentence. The presents stand on round stages of ice with their numbers. A tap on an open one says the
  sentence again, and the next ones have a lock.
- An island from an earlier version of the game (9 x 9 or 15 x 15 cells) moves to the middle of the large island with all
  its things.
- Two or three children can play together. Each child has a mitten in an own color.
- The camera picture is small, in the corner at the bottom right. When the camera does not see the hand, a thing in the hand goes back to
  its place.

The rules are in `js/logic/snow.js`: the island, the chain, the presents, the dances, the place of the hand, the edges, and
the throw.
`js/core/globe.js` and `css/globe.css` have the snow globe: the glass, the way in, and the way back.
`js/core/snow-view.js` draws the island on a canvas. It draws again only the parts where something moves, so that the
device has time for the camera. The snow in the air is in `js/core/snow-fx.js`, and the styles are in `css/snow.css`. The
pictures come from the models in `tools/world/snow.js` (the friends and the things) and `tools/world/snow-land.js` (the
ground, the house, the blocks, the forest, and the ice around the presents).

#### The Tết mai tree (Cây mai Tết)

In the South, families take all the leaves off their mai tree about two weeks before Tết, so that it is full of yellow
flowers on the first day of the year. In this game, the child does the same with a tree of its own. The game has no levels and no wrong answer.

| When | What the child does | In front of the camera | With touch |
| --- | --- | --- | --- |
| From the 15th day of the last lunar month (15 days before Tết) | Takes off the 48 twigs of leaves. A ladybug and a snail hide behind them. | Put a hand on a leaf, and pull it away. Both hands work. | Pull a leaf, move the finger over many leaves, or tap a leaf. |
| Then each day | Waters the tree: three times with the coconut dipper. | Move the hand to the jar, then over the tree. | Tap the jar, or drag the dipper to the tree. |
| Each day after the water | An animal comes, or there is a Tết decoration for the tree. | Move the hand to the decoration, then keep it at a place of the tree. | Drag it to the tree, or tap it. |
| From the first day of Tết | Opens the flowers. | Touch the golden buds. | Tap them. |

- **The buds grow with the real days.** The calendar shows the number of days until Tết. In the last three days, some buds
  open early.
- **Each flower plays a note** of one song. When all the 48 flowers are open, the animals dance and the petals fall. Then the flowers
  are an instrument.
- **The animals** are a butterfly, a sparrow, a dragonfly, a frog, a mantis, a rooster, and a goat. They greet the child
  when it touches them.
- **Nothing gets lost.** The tree waits when the child does not come for some days, and a child who starts late gets two
  gifts each day. Sỏi never says that the time is short. Each year has a new tree.
- Two or three children can work at one tree.
- **On a trip with the calendar of the house** (see below), the calendar in the game turns its pages too. After the water, the child taps
  it, and it is the next day: the buds are larger, an animal is there, and a thing hangs on the tree. This tree is a second tree. The
  tree of the year does not change.

The rules are in `js/logic/tet.js`. `js/core/tet-view.js` draws the tree, the animals, and the hands on a canvas. It draws
again only the parts where something moves. The styles are in `css/tet.css`. The pictures come from the models in `tools/world/tet-game.js`. `data/world.json` has the place of
each twig on the picture of the tree.

#### The kitchen gods fly to the sky (Ông Táo về trời)

Three kitchen gods live in each Vietnamese kitchen. On the 23rd day of the last lunar month they ride on carps to the sky, and
they tell Ngọc Hoàng, the Jade Emperor, about the year of the family. In this game, the child steers the carp. The game has no
levels and no wrong answer, and one flight takes about two minutes.

| Part | What the child does | In front of the camera | With touch |
| --- | --- | --- | --- |
| The river | The carps jump out of the water. | Put both arms up. | Tap the carp. |
| The sky | The carp catches five sky lanterns. The day becomes the evening. | Hold the arms out as an airplane, and lean. | Tap a lantern, or move the finger. |
| The gate of the sky | The carps jump through the gate and become dragons (cá chép hóa rồng). | Put both arms up. | Tap the gate. |
| The stars | The dragon flies along ways of stars. Each star plays a note. | Lean to the stars. | The dragon flies by itself, or goes to the finger. |
| The hall | The gods read their scroll, and Ngọc Hoàng laughs. | Look and listen. | Look and listen. |

- **In each lantern is a good thing that the child really did in this app**: for example, the child fixed the roof of the house, learned letters,
  or pulled the leaves off the mai tree. Sỏi says it, and it goes on the scroll. Each flight tells other things until all of them are told. For a
  new child, the gods tell things that are always true, for example that the child played with Sỏi.
- **Nothing gets lost.** A lantern that nobody catches comes again. After two such lanterns, the next one comes to the carp. A star that stays
  behind does not matter.
- **Two or three children fly together.** Each child has a carp with one god, there is a lantern for each child, and each carp
  becomes its own dragon. When one child flies, the other two gods follow, and then all three ride on one large dragon.

The rules are in `js/logic/tao.js`. `js/core/tao-view.js` draws the flight on a canvas: the body of a dragon is one straight picture that follows
a soft curve, in three views (from the side, from above, and between them). The styles and the colors of the sky are in `css/tao.css`. The pictures come from the models in
`tools/world/tet-tao.js`.

#### The Tết flower street (Đường hoa Tết)

Before Tết, the cities and villages of the South make a street of flowers (đường hoa), and boats bring the flowers on the rivers. In this
game, the child makes the flower street of the village. The street stays there until the end of the Tết season.

| Part | What the child does | In front of the camera | With touch |
| --- | --- | --- | --- |
| The boat | Each day, a boat brings two things: for example, a gate and a pot of marigolds. The child brings them to the street. | Put a hand on a thing to take it. Hold the hand still at a place to put it down. | Pull a thing to its place, or tap it. |
| The evening | After the last boat of the day, the lanterns and the trees give light. A button changes the day and the evening. | Hold a hand on the moon. | Tap the moon. |
| The ribbon | After nine boats, the street is full. The child cuts the red ribbon, and the street is open. | Touch the ribbon. | Tap the ribbon. |
| The open street | The people of the village come. The child can move each thing, or play music on the flowers. | Touch the things. Hold a hand on a thing to take it. | Tap or pull the things. |

- **There is no wrong place.** A gate needs a place over the street, a tree needs a large place, and a flower pot needs a small place. The free places
  for the thing in the hand have a gold ring. A thing always goes to the nearest one of them.
- **Each thing plays its own note**, and it dances when the child or a visitor touches it. The notes are higher at the far end of the street.
- **More things bring more visitors**: Sỏi, two children, the grandparents, and two goats walk through the street. In the year of the goat, one thing is a
  large goat made of flowers. In each other year it is a tower of rice cakes.
- **Nothing gets lost.** The boats of the days before wait at the landing. A child who starts one week late gets one boat after the other.
- Two or three children can carry things at the same time.
- On a trip with the calendar, the street is a second street. The street of the year does not change.

The rules are in `js/logic/hoa.js`. `js/core/street-view.js` draws the street, the boat, the visitors, and the evening on a canvas. The styles and
the colors of the lights are in `css/hoa.css`. The pictures come from the models in `tools/world/tet-street.js`. `data/world.json` has the
places of the street on the picture for a tall screen and for a wide screen.

#### The last evening of the year (Đêm giao thừa)

In the last evening of the year, the family sits at the pot of bánh tét in front of the house, and waits for the new year.

| Part | What the child does | In front of the camera | With touch |
| --- | --- | --- | --- |
| The fire | The child brings three logs to the fire. The fire grows, and the water boils. | Put a hand on the wood, and bring it to the fire. | Pull or tap the wood. |
| The cakes | The child takes four pairs of cakes out of the pot, and hangs them on the pole. | Put a hand on a cake, and bring it to the pole. | Pull or tap a cake. |
| Midnight | The family counts from five to one. Then the new year comes. | Count together. | Count together. |
| The fireworks | The child sends fireworks into the sky: balls, flowers, hearts, fish, and stars. | Put a hand up. The hand has a sparkler, and it writes with light. | Tap the sky, or draw on it. |

- After twelve fireworks, there is **a large finale with the animal of the new year**: a goat in 2027. Then the child can go on, or cook a new pot.
- There is no wrong moment: a hand that stays up sends fireworks too, but not so often.
- The family looks at the fireworks, and each firework plays its own notes. The sounds are soft, so that no child gets a fright.
- Two or three children can play at the same time.
- In the second game of the same evening the cakes are ready, and the family counts at once.

The rules and the shapes of the fireworks are in `js/logic/giaothua.js`. `js/core/night-view.js` draws the evening on a canvas. The colors of the
fireworks are in `css/giaothua.css`. The pictures come from the models in `tools/world/tet-night.js`.

#### The lion dance (Múa lân)

On the first day of Tết, the grandparents wait for the child in the flower street. Then the lion comes with the drum.

| Part | What the child does | In front of the camera | With touch |
| --- | --- | --- | --- |
| The wish (chúc Tết) | The child wishes the grandparents a happy new year, and gets a red envelope (lì xì) with a wish. | Cross the arms, or put the hands together in front of the chest. | Tap the grandparents. |
| The dance | The child leads the lion along the flower street. Each thing that the lion passes dances and plays its note. | Move a hand. The lion goes there. | Pull the lion. |
| The luck (hái lộc) | A lettuce, an envelope, and a scroll hang at three gates. The lion stands up and takes them. | Put two hands up. | Tap the luck. |

- It is **the street that the child made** with the flower boats. When some places are free, the village brings the other things for this day. The saved
  street does not change.
- After each luck, one more friend walks behind the lion. The scroll opens and shows **Chúc Mừng Năm Mới**, and all the street dances. Then the luck
  hangs at the gates again.
- There is one envelope for each day, and each day has a different wish. A trip with the calendar has its own envelopes.
- A second child leads **Ông Địa** with his fan. More children play the notes of the flowers.
- The drum plays while the lion moves, and it is softer while Sỏi speaks.

The rules are in `js/logic/lan.js`. `js/core/street-view.js` draws the street, also for this game. The pictures come from the models in
`tools/world/tet-lion.js`.

#### The season games

The snow island, the mai tree, the flower street, the flight of the kitchen gods, the last evening of the year, and the lion dance are large games for a season. The dates are in `js/logic/season.js`. It has a table of
the Tết days until 2050.

| Game | Open |
| --- | --- |
| Snow island | From 1 December until the day before the mai tree comes |
| Tết mai tree | From 15 days before Tết until the 15th day of the first lunar month |
| The flower street | From 14 days before Tết until 14 days after it |
| The kitchen gods | From the 23rd day of the last lunar month until the day before Tết |
| The last evening | From the day before Tết until the third day of Tết |
| The lion dance | From the first day of Tết until 14 days after it |

- Out of its season, a game is not in the list. The snow globe is still at the house, but it is small and asleep: a
  tap shakes it and plays its music. The island waits in it with all the things that the child built.
- In its season, the mai tree of the child stands at the house in the village, as it is on that day. When it waits for
  the child, golden petals come out of the house on the map.
- The kitchen gods wait at the bridge in the village. Before the first flight of the year, golden stars come out of the river on the map.
- The flower street is beside the communal house (đình). When a boat waits at the landing, flowers come out of that place on the map.
- With the calendar of the house, the child can play the games of a season on each day of the year.

#### The calendar (Tờ lịch)

A Vietnamese tear-off calendar (lịch bloc) hangs on a post in the room of the child. No text and no bubble tells what it does. A child
who touches it finds out that it is a time machine.

- **One page is one day.** The child pulls the page away, or taps it. A tap on the left side brings the last page back. The page has the
  day, the month, the weekday, the lunar day, and the name of the lunar year.
- **The mai tree beside the calendar lives with the days.** It has green leaves in the year, then small buds, gold buds, and at Tết its
  flowers. In the winter, the snow globe is there too.
- **The two round pictures** are the nearest special days: the snow island opens (1 December), the leaves go off the mai tree (the full
  moon before Tết), the first flower boat comes (one day later), the kitchen gods fly to the sky (the 23rd day of the last lunar month), the first day of Tết, and Trung Thu. A touch turns all the pages until that day.
- **On each day, its games are open.** The child taps the tree or the globe to play, or goes to the village. There, a small calendar
  shows the day, and a tap on it opens the calendar again.
- **Nothing of the real year changes.** The trip has its own mai tree. The presents of the snow island come with the real days. The trip
  ends with the button for today, on the next real day, or when the app closes.

`js/logic/lunar.js` finds the lunar day (for the time of Vietnam), and `js/logic/season.js` has the special days and the pages.
`js/core/clock.js` has the day of the app: each part of the app that uses a season asks it for the day. The screen is in
`js/core/calendar.js` and `css/calendar.css`.

How the camera works:

- The body tracker is MediaPipe Pose Landmarker (the "lite" model), in `vendor/mediapipe/`. It runs on
  the device, up to 30 times each second. It finds 33 points on each body: the nose, the ears,
  the shoulders, the hands, the hips, the knees, and the feet.
- The marks must follow the hands with no lag. The tracker runs in a worker, thus the page can draw at the
  same time, and it gets each new camera picture at once. It follows the children that it knows, and it
  searches for a new child one time each second, because a search takes more time. A filter makes a mark
  calm when the hand is still, and quick when the hand moves. Between two looks, the mark goes on with the
  speed of the hand. In a browser that cannot run the tracker in a worker, the page does the work, and the
  marks are slower. After a move game, the parent settings show how quick the tracker is on this device.
- The service worker does not keep `vendor/` at install, because it is large. It keeps each file of
  `vendor/` after the first use, in a separate cache. So the first game with the camera needs the network.
- The browser asks for the camera when a move game starts. It keeps one answer for the full address of
  the site, thus Coi Nè and Flock Ahead use the same answer. The installed app also uses the permissions
  of the browser. After "never allow", a page cannot ask again. Then the game shows the camera button of
  the browser (the `<camera>` element, Chrome 153 and later): a tap on it makes the browser ask again,
  also in the installed app. It asks for the camera only, not for the microphone. In a browser with no
  such button, the game shows the parent the steps to allow the camera. The game starts by itself when
  the permission changes. The parent settings show the state of the camera and have a test button. See
  `js/logic/camera.js`, `js/core/camera-button.js`, and
  [the document about these elements](https://developer.chrome.com/blog/usermedia-html-element).
- The rules are in `js/logic/body.js` (where each part of the body is, a touch, the place of the child,
  one leg up, how much the child moves, a jump, a squat, a step of a run, and the players),
  `js/logic/bodyparts.js`, `js/logic/bubbles.js`, `js/logic/freeze.js`, `js/logic/stork.js`,
  `js/logic/rope.js`, `js/logic/train.js`, `js/logic/drum.js`, `js/logic/fruit.js`, `js/logic/kite.js`,
  `js/logic/cau.js`, `js/logic/band.js`, `js/logic/snow.js`, `js/logic/tet.js`, `js/logic/tao.js`, `js/logic/hoa.js`, `js/logic/giaothua.js`, and `js/logic/lan.js`. The camera is in `js/core/body.js`, the tracker is in `js/core/tracker.js` and
  `js/core/tracker-worker.js`, and the guide and the hand marks are in `js/core/bodystage.js`. The child that shows a shape is in `js/core/puppet.js`, and
  the dance music of the statue game is in `js/core/dance.js`.
- With no camera, each move game works with touch. Head, shoulders, knees: tap the part on the picture.
  Catch the bubbles: tap the bubbles. Freeze like a statue: the pictures dance, and when the music stops,
  tap the picture with the shape. Fly like a stork: tap the stork for each flap. Jump the rope: tap
  the Jump button (and the Sit button for a high rope). The train: tap the left foot and the right foot.
  The lion drums: tap the drums (and the gong). Catch the fruit: tap the arrows to move the basket.
  Fly the kite: tap a star, and the kite flies to it. Keep the shuttlecock up: tap the button of the
  part at the correct time. The little band: a paper child plays, and a finger moves its hands. A button
  changes the instrument. The snow island and the Tết mai tree: tap and drag (see the tables above).
- The tests use the points that the tracker found on two photos of real people (`tests/data/poses.json`).

### Before the times table

Children of 3 to 5 do not learn the times table (bảng cửu chương). But some games teach the ideas
that come before it:

- **Quick look** (Numbers, level 2): see a small number without counting.
- **Fair share** (Chia đều, level 1): share fairly. This is the start of division.
- **Equal groups** (Chia đều, level 2, and the bags in the Floating market): count by groups: 2, 4, 6.
  This is the start of multiplication.
- **Rows** (Chia đều, level 3): 2 rows of 3 is the same number as 3 rows of 2.
- **Add to 10** (Numbers, level 5) and the patterns (Patterns) also help.

### Folk games (Trò chơi dân gian)

Each folk game starts with a short picture story about children in a Vietnamese village.

| Game | Levels |
| --- | --- |
| Ô ăn quan | 1: practice sowing. 2: small game with 2 pebbles in each square. 3: full game. |
| Tập tầm vông | Na hides a candy. 1: 2 hands. 2: Na moves the hands. 3: 3 cups. |
| Oẳn tù tì | Rock (búa), paper (bao), scissors (kéo) against Tí. |
| Chơi chuyền | 1: 1 stick for each throw. 2: 2 sticks. 3: 3 sticks. The ball waits for the child. |
| Chi chi chành chành | Hold a finger on the open hand while the đồng dao plays. On the last word, the hand closes. Pull the finger out fast. A finger that leaves too early only stops the song. 1: the hand closes slowly. 2: the hand closes fast, and one time it moves as a trick. |
| Nu na nu nống | Each tap on the next leg sings one word, from left to right. The leg at the last word (rụt) folds in. This is counting one to one: one word, one leg. 1: 2 friends, one song, and the next leg shines. 2: 3 friends and two songs. The next leg shines only after a mistake. |
| Nhảy lò cò | Tap the pebble to throw it onto a square. Then tap the squares 1 to 8 in order, and jump over the square with the pebble. 1: hop up. 2: hop up, then back down to 1. |
| Bịt mắt bắt dê | At the start, the goat stands in the yard. Then a scarf covers the screen, and the goat hides under it. Move a finger slowly. Near the goat, the goat calls louder and more often, and the light under the finger changes from blue to orange. Keep the finger still on the goat until the white ring is full. The goat pictures at the top show the goats to catch. 1: one large goat. 2: two small goats. |
| Rồng rắn lên mây | Sỏi is the head of the dragon. Tap the friends to make the line while the song plays. Then answer the doctor: "Con lên mấy?" 1, 2, 3, … 10. At the end, drag the head to keep the tail away from the doctor. 1: the next number shines. 2: choose from three numbers, and the doctor is faster. |

The sound of the goat in Bịt mắt bắt dê also goes to the left or the right. With headphones, the child can
also hear where the goat is. The sound comes from the device, not from a file. On a device with no sound,
the goat shows a little after 3 seconds. In the real game of Nu na nu nống, the children sing until only
one leg is out. In Coi Nè, a game has one or two songs, because each word is one tap.

### Thinking games (Trò chơi trí tuệ)

These games are small puzzles and card games. The child thinks before a move. In Cờ vây and Cờ vua,
each level has steps from easy to hard. The level and the step stay on the device, so the next time the
child plays, the puzzles start at the same place, not at the start. One round is one puzzle: a wrong
move only gets a kind "Thử lại nha", and a puzzle with not more than 1 wrong move is a good round.
After 3 good rounds the step goes up, and after 2 hard rounds it goes down. Most boards have 5 x 5 places,
so each place is large enough for a small finger. The last two levels of Cờ vây have 7 x 7 places,
for older children. In the card games, Sỏi is the other player. Sỏi does not always play the best
card, so a young child can win too.

| Game | Levels |
| --- | --- |
| Cờ vây (Go with castles) | A stone is a castle tower. Towers that touch (up, down, left, or right) make a fort. The empty places next to a fort are its roads, and a fort with no road falls. Dashed rings show the roads, and a fort with one road shakes. The 83 puzzles have levels and steps by their idea. 1: one red tower stands alone; build on all its roads. Steps: a corner (2 roads), an edge (3), the middle (4). 2: catch a red tower in 1 move. Steps: few towers, more towers. 3: save the blue fort in 1 move. Steps: get more roads, join another blue tower, catch a red tower. 4: 2 or 3 moves; Red answers each move. Steps: chase on the edge, other 2-move puzzles, 3 moves. 5: a board of 7 x 7. Steps: save in 1 move by running or joining, save by a catch or catch in 2 moves, save in 2 moves. 6: a board of 7 x 7, 3 moves. Steps: chases and ladders, then nets; some nets show no rings, and the child counts the roads. A puzzle that the child solves with not more than 1 wrong move is kept on the device, and the puzzles that the child has not solved come first. Each puzzle is turned or mirrored at random, so an old idea looks new. After a wrong move, Red plays to show why, and then the board goes back. After 2 wrong moves, the answer place glows. |
| Cờ vua (Chess) | The child learns chess one idea at a time. At the first round of a level, Sỏi tells the idea, and in levels 1 to 3 the piece shows two of its moves. Dots show the squares that a piece can go to. Each level has 3 steps. 1: the rook, the bishop, the king, or the queen picks up stars; each star is one move away (1, 2, then 3 stars). 2: the knight (2 stars, any piece with 3 stars, then the knight with 4 stars). 3: rocks block the way, and the child picks up the stars in the fewest moves; the green dots show the moves that are left (3 moves, 3 or 4, then 3 stars in 4 or 5). 4: only one white piece can take the black pawn (2, 3, then 4 white pieces). Tap a piece to see its moves, then tap the pawn. 5: one piece takes all the black pawns in the fewest moves; a pawn stops a rook, a bishop, or a queen (2 pawns, 3 pawns, then 3 pawns and rocks). 6: the white king walks to the star, and it must not go to a square that a black piece can take (1, 2, then 3 black pieces). In step 1, the squares in danger show red from the start. In steps 2 and 3, a square in danger shows red only after the king tries it, and after 2 wrong moves all of them show. 7: check: move one white piece so that it can take the black king on the next move (1, 2, then 3 white pieces with rocks). 8: checkmate in one move: the black king is in check and has no safe square (king and queen, king and rook, then king and two pieces with only one good move). After a wrong move, the black king runs away, and the board goes back. After 2 wrong moves, the piece of the answer shines. The puzzles are made new each time by the rules, and each one is checked to have an answer. |
| Bài trái cây (Fruit cards) | A card has 1 to 5 pictures of one fruit. Put a card on the middle card when it has the same fruit, or (from level 2) the same number. A Sỏi card goes on any card, and then the player chooses the next fruit. With no card that matches, take a card from the pile. When the two players take a card, one after the other, a new middle card with another fruit comes (or, when all those cards are in the hands, only the fruit changes), so that a game cannot go on forever. Sỏi sometimes does not see a card that matches, but not when its hand is much larger than the hand of the child. The first player with no cards wins. 1: 2 fruits, numbers to 3, the same fruit. 2: 3 fruits, the same fruit or the same number. 3: 4 fruits, numbers to 5. The rules come from the old card games of the Crazy Eights family. |
| Câu cá (Go fish) | Each animal of the pond has two cards, and two cards that are the same make a pair. Tap a card to ask Sỏi for that animal. If Sỏi does not have it: "Đi câu!" Tap the pond to take a card. When Sỏi asks, give the card, or tap "Không có" (I do not have it). If the child has the card, Sỏi asks the child kindly to look again. At the end, Sỏi and the child count their pairs. 1: 4 animals. 2: 6 animals. 3: 8 animals, and Sỏi remembers what the child asked for. |

The Go puzzles, the rules, and the solver come from
[Tower Go](https://github.com/sntran/Go), a Go teacher for children with the same castles. The file
`data/go-puzzles.json` has the 5 x 5 and 7 x 7 puzzles of its puzzle bank (the 9 x 9 places are too small on a phone). To make the file again from a new bank, run:

```sh
node tools/go-bank.mjs ../Go/priv/puzzles/bank.etf
```

The solver in `js/logic/go.js` reads each fight to the end, and the tests check each puzzle: the answer is a
good move, and in a puzzle of one move, it is the only good move.

Chess openings (for example, as [Rank and File](https://rankandfile.app/) teaches them) are for older
children. Coi Nè starts before that: how the pieces move.

### Explore games (Khám phá)

| Game | Levels |
| --- | --- |
| Chợ nổi (Floating market) | Mom asks for fruit. Find the boat with the fruit on its pole, and tap the fruit. 1: 1 to 3 of one fruit. 2: 1 to 5. 3: two kinds of fruit. 4: equal bags, for example 3 bags with 2 mangoes in each bag. Sỏi counts by bags. |
| Nhạc cụ (Musical instruments) | Free play with ten instruments. Six are Vietnamese: the t'rưng, the drum, the bamboo flute (sáo trúc), the đàn bầu, the đàn cò (a fiddle with two strings), and the đàn tranh (16 strings; slide a finger across the strings). Four are for a band: the keyboard, the drum set, the guitar (tap a chord to strum it, or slide across the strings), and the violin. The violin and the đàn cò have a bow: slide a finger to the left and to the right, and the bow goes with it. A fast bow is loud, and a slow bow is soft. The colored notes (eight for the violin, the five-note scale for the đàn cò) put a finger on the correct string. When the bow does not move, a note also plucks the string. One finger is sufficient, and two hands can play together, as on a real violin. The t'rưng, the flute, and the đàn tranh use the Vietnamese five-note scale, so all notes sound good together. The keyboard has all 88 keys of a piano, with black keys. The view shows one octave or more; the arrows and the map of the keys move it, and more than one finger can play at the same time. It has 4 sounds (piano, organ, music box, violin), the names of the notes (Đô Rê Mi or C D E, or no names), and a color for each note name, the same in each octave. Each instrument has a small studio, like GarageBand for small children: the red button records a track (up to 20 seconds), and while the child records, the tracks from before play, so the child can make a song part by part. The studio screen keeps up to 4 tracks: play them together, make one quiet, or hold to delete one. The beat maker has 4 drums and 8 steps, and 3 speeds (a turtle, a duck, a rabbit). The drum button of each instrument plays this beat. The tracks and the beat stay in the browser. The first picture of the menu opens Ban nhạc tí hon, the move game where the child plays the instruments in the air. |
| Lễ hội (Festivals) | Tết: a short story, the five-fruit tray (cầu sung vừa đủ xài), lucky money, and coloring. Trung Thu: a short story, the lantern parade with the đồng dao "Ông giẳng ông giăng", and coloring. |

| Đàn chim đoán đường (Flock Ahead) | A game for the back seat of the car. The child swipes, or waves a hand, the way the road will bend. When the car turns that way, a new bird comes to the flock. At a red light the birds land on the road. It is a separate app in the folder `flock-ahead/`; see below. |
| Tạc tượng đá (Smashterpiece) | A 3D game. The child hits a block of stone with a hammer and chisels, and carves a statue, a shape, or a letter. Hidden treasures come out of the stone. The statues go to a Museum. It is a separate app in the folder `smashterpiece/`; see below. |

### Flock Ahead, in its own folder

Flock Ahead is not a game inside Coi Nè. It is a 3D app (three.js) with its own page, its own
service worker, and its own caches, in the folder `flock-ahead/`. The car of the village and the list open it with
`flock-ahead/?home=../`, and its round Home button comes back to Coi Nè.

- The source is in mkfifo/games, in the folder `workers/flock-ahead/public`. I change the game
  there, and then copy that folder here again (without the file `_headers`). The game also runs
  alone at its own address on Cloudflare.
- `APPS` in `tools/site.js` lists the folder. The deploy copies it, but the service worker of
  Coi Nè does not keep its files and does not answer for them, so the 22 MB hand tracker is not
  in the cache of Coi Nè. Open Flock Ahead one time with the network before the trip. Then it
  works offline.
- The game asks for the motion sensors, the location (only for the speed of the car), and the
  camera (for the hand waves). All of it stays in the tablet.
- To test it at home, hold three fingers on the screen for a second and a half, and turn on
  **Pretend drive**.

### Smashterpiece, in its own folder

Smashterpiece is not a game inside Coi Nè. It is a 3D app (three.js) with its own page, its own
service worker, and its own caches, in the folder `smashterpiece/`. The workshop of the village and the list open it with
`smashterpiece/?home=..%2F&lang=vi` (or `lang=en`). Its start screen then shows a round Home
button at the top left, and the game starts in the language of Coi Nè. A language that the child
chose in the settings of Smashterpiece comes first.

- The source is sntran/Smashterpiece. I change the game there. Then I copy the same files as its
  deploy (`index.html`, `style.css`, `manifest.webmanifest`, `sw.js`, `src/`, `icons/`) to this
  folder, and write the first 12 characters of the commit into `const VERSION = 'dev';` in
  `smashterpiece/sw.js`. The game also runs alone at sntran.github.io/Smashterpiece.
- The game alone and this copy are on the same site. Thus they show the same Museum, treasures,
  and settings. Each copy keeps its files in caches with the name of its folder, so one copy does
  not delete the files of the other.
- The game gets three.js from cdn.jsdelivr.net. Open it one time with the network. Then it
  works offline.
- A new version comes in the background. The game shows it when the child is on its start screen.

### The sticker book (Sổ nhãn dán)

The child starts with 3 stickers. Each star gives one more sticker, up to 36.
The child drags the stickers onto 3 pictures: the village, the moon night, and the river.
Drag a sticker out of the picture to remove it. The book stays in the `localStorage` of the browser.

### The rules of Ô ăn quan

The board has two rows of 5 squares and a large half-circle, the **quan**, at each end.
Each square starts with small pebbles (5 in the full game, 2 in the small game).
Each quan starts with one big stone. The big stone counts as 10 pebbles.
The child has the bottom row. Sỏi has the top row.

1. The player picks up all the pebbles from one square on the player's side and chooses a direction.
2. The player drops the pebbles one by one into the next squares, and into a quan when the pebbles go past it.
   The voice counts each pebble.
3. After the last pebble, look at the next square:
   - If it has pebbles, the player picks them up and continues (step 2).
   - If it is empty, and the square after it has pebbles (or a big stone), the player takes them.
     In the full game, the player takes again while an empty square comes before a full square.
   - If the next two squares are empty, or the next square is a quan, the turn ends.
4. At the start of a turn, if all 5 squares of a player are empty, the player puts one of the taken pebbles
   into each square. A player with too few pebbles borrows from the other player,
   and gives the pebbles back at the end.
5. The game ends when both quans are empty. Each player takes the pebbles that are still on the player's side.
   The voice counts the pebbles of each player. The result is kind to both players.

In practice mode (level 1), the child only sows. Nothing is taken, and Sỏi does not play.
Sỏi plays slowly and does not always choose the best move.

### The đồng dao texts

The đồng dao texts are in `lang/vi.json`:

- `dongdao.taptamvong`: Tập tầm vông.
- `dongdao.oantuti`: Oẳn tù tì.
- `dongdao.choichuyen.01` to `dongdao.choichuyen.28`: Chơi chuyền, one key for each line.
  Each throw of the ball sings the next line.
- `dongdao.onggiang`: Ông giẳng ông giăng, in the Trung Thu festival.
- `dongdao.chichi.1` to `dongdao.chichi.6`: Chi chi chành chành.
- `dongdao.nuna.1` to `dongdao.nuna.10`: Nu na nu nống. The game sings one word for each tap.
- `dongdao.rongran.1` to `dongdao.rongran.4`: the song of Rồng rắn lên mây, and the other
  `dongdao.rongran.*` keys: the talk between the dragon and the doctor.

Nhảy lò cò and Bịt mắt bắt dê have no đồng dao.

Ô ăn quan has no well-known đồng dao, so the game has none. The folk games always sing the đồng dao in
Vietnamese, also in English mode. `lang/en.json` has a simple English meaning of each line.

The texts come from common sources, for example the Chơi chuyền text from
[Trường mầm non Hoa Thủy Tiên](https://mnhoathuytien.hanoi.edu.vn/dong-dao-ve-cho-be/dong-dao-choi-chuyen/ctmb/6072/52370)
and the Tập tầm vông text from
[thivien.net](https://www.thivien.net/Khuy%E1%BA%BFt-danh-Vi%E1%BB%87t-Nam/T%E1%BA%ADp-t%E1%BA%A7m-v%C3%B4ng-tay-kh%C3%B4ng-tay-c%C3%B3/poem-37I5cYt0RfU-lRheaosBDg).
The Ông giẳng ông giăng text is from
[thivien.net](https://www.thivien.net/Khuy%E1%BA%BFt-danh-Vi%E1%BB%87t-Nam/%C3%94ng-gi%E1%BA%B3ng-%C3%B4ng-gi%C4%83ng-xu%E1%BB%91ng-ch%C6%A1i-v%E1%BB%9Bi-t%C3%B4i/poem-_bk_ZgUUyidf5axGSiPloA) and
[Trường mầm non Hoa Sen](https://mnhoasen.longbien.edu.vn/tho-ve-ca-dao-dong-dao/dong-dao-ong-giang-ong-giang/ctmb/6816/688657).
The Chi chi chành chành text is the common text on
[Wikipedia](https://vi.wikipedia.org/wiki/Chi_chi_ch%C3%A0nh_ch%C3%A0nh). The old text and other
versions are on [thivien.net](https://www.thivien.net/Khuy%E1%BA%BFt-danh-Vi%E1%BB%87t-Nam/Chi-chi-ch%C3%A0nh-ch%C3%A0nh/poem-Rfn0ZJWnou8MELmfYRzq5w).
The Nu na nu nống text is from
[Trường mầm non Việt Hưng](https://mnviethung.hanoi.edu.vn/dong-dao-cua-be/dong-dao-nu-na-nu-nong/ctmb/12479/823329).
[thivien.net](https://www.thivien.net/Khuy%E1%BA%BFt-danh-Vi%E1%BB%87t-Nam/Nu-na-nu-n%E1%BB%91ng-c%C3%A1i-c%E1%BB%91ng-n%E1%BA%B1m-trong/poem-kHboGjQD5XzLadDt7zy-aQ)
has other versions, for example "Phật ngồi Phật khóc" and "Con cóc nhảy ra".
The Rồng rắn lên mây song and talk are from
[Wikipedia](https://vi.wikipedia.org/wiki/R%E1%BB%93ng_r%E1%BA%AFn_l%C3%AAn_m%C3%A2y). The doctor says
"Thuốc hay vậy!" at the age of ten. Many villages have a different talk, for example on
[vanvn.net](https://vanvn.net/rong-ran-len-may/).
The parents must check the texts.

## Run the site on your computer

The site has no build step. Use a static server from the root of the repository:

```sh
python3 -m http.server 8000
# or
npx serve .
```

Then open <http://localhost:8000/>. The site uses only relative paths, so it works at the root of a server
and at `/Coi-Ne/` on GitHub Pages.

## Run the tests

The tests use the built-in Node test runner (Node 20 or later). There are no dependencies.

```sh
npm test
```

The tests check:

- The rules of Ô ăn quan: sowing, capture, the empty side rule, and the end of the game.
- The question rules of each game, the level progress, and save and load.
- That each key in `lang/vi.json` is also in `lang/en.json`, and the other way.
- That each picture has an entry in `credits.json`.
- That the service worker keeps all the files of the site.

## Check the games in a browser

Six more checks open the site in a real browser (Chromium) and play it like a child. They need
Playwright, which is not part of the site. Install it one time:

```sh
npm install --no-save playwright
npx playwright install chromium
```

| Command | What it does |
| --- | --- |
| `npm run audit` | Opens every screen at every level, at 11 screen sizes from 360x640 to 1180x820, in portrait and in landscape. It finds controls that are too small, outside the screen, or under other controls, and pictures under controls. |
| `npm run play` | Plays one round of each game at a phone, a phone in landscape, and an iPad size. It taps the place of each control, as a finger does, so a covered control does not work. A run passes when the game records a correct answer. |
| `npm run offline` | Opens the site one time, goes offline, and opens every screen again. All files must come from the cache. |
| `npm run voice` | Listens for each voice of the app: single clips, joined clips, offline, and the choice in the settings. |
| `npm run touch` | Touches the pictures of each game at each level, as a child does who does not know which pictures the game listens to. A touch with no answer is an error. The check also lists the touches with only a small answer (the picture moves), and the texts that Sỏi says at the start. Read these texts as a child: can the hand of the child do what the text says? With `early`, it touches while Sỏi still speaks. |
| `npm run body` | Plays the move games, and some pages of the books, with test bodies in place of the camera. The bodies are the points from `tests/data/poses.json`, and the test moves their hands. It checks the guide (step back, come closer, the game waits when nobody is there), one child and two children in Head, shoulders, knees at each level, the bubbles at levels 1 to 3, two children with one jar, the statues at each level (a child that moves stops the end of the round), two statues, the stork at each level (the flaps, one leg, and the other leg), two storks, the rope at each level (a child that does not jump gets no jump), two children on one rope, the train at each level (the red lights, a stop at a wrong station), two children on one train, the drums at each level (a wrong drum), two children with their drums, the fruit at each level (a wrong fruit), two children with their baskets, the kite at each level (a wrong star), two kites, the shuttlecock at each level (on the ground, a wrong part of the body), two children with one shuttlecock, the band at each level (each of the five instruments, a wrong sound, the ring over the head), two children in the band, the snow island (the present, a thing that moves and goes away, the blocks with a remote, the eraser, a throw with two hands and with one hand, the wish of Sỏi), two children on the island, the touch mode of each move game with no camera, the camera button of the browser and the steps for a parent when the browser blocks the camera, and the real camera code with the test camera of the browser. |
| `npm run world` | Plays the village at 5 screen sizes: the walk on the map, the three repairs with wrong and right pieces, the clouds that go away, the games at each place, the way back from a game, the snow globe (the way in, the way back, and the tap that makes it shorter), the seasons (the mai tree, and the globe that sleeps), the room, and the calendar (its pages, the special days, and the way back to today). |
| `npm run pad` | Plays with a test game controller. On each screen, the D-pad must reach each control, and each place that takes a touch. Then the controller starts the app, opens a game, holds the gear, plays Chess, Học đàn, Go, and the piano, drags in Sorting and Dot-to-dot, colors a picture, plays each instrument of Ban nhạc tí hon, decorates the snow island, takes care of the mai tree, puts flowers in the street, and chooses on the island with A while one hand is in the air. |

`node tools/browser/card.mjs` is not a check. It draws `card.jpg`, the picture that Facebook and chat apps show for a link to the
site. The title and the text of the card are in the `og:` tags in `index.html`, because these apps do not run the JavaScript.
Look at the new picture before you commit it: the fireworks are not always at the same moment.

You can give sizes and other limits, for example:

```sh
npm run audit -- 360x640,740x360 1,2 coloring   # sizes, levels, and only the Coloring screens
npm run play -- 412x750 share:2,market:4        # sizes, and only these games and levels
npm run touch -- 412x750 1,2 chess              # a size, levels, and only the Chess screens
npm run touch -- 412x750 1 "" 1/2 early         # the first half of the screens, while Sỏi speaks
npm run pad -- 412x750 reach                    # sizes, and only the reach check (or play)
npm run pad -- 412x750 reach,play snow          # only the screens and the plays with this name
npm run offline -- https://sntran.github.io/Coi-Ne/
```

Set `SHOTS=folder` to save a picture of each screen with a problem. The checks always start on 10 December 2026, so that
the season of the year does not change the result (`WINTER_DAY` in `tools/browser/common.mjs`). For a game of a different season, they
use the calendar of the app (`GAME_DAYS`). When the network cannot reach the
Tailwind CDN, set `TAILWIND_FILE` to a local copy of the Tailwind script. Each check ends with exit code 1
when it finds a problem. Run `npm run audit` and `npm run play` after you change the layout of a game.

## Deploy to GitHub Pages

The workflow `.github/workflows/pages.yml` runs on each push to `main`. It runs the tests first.
If a test fails, it does not deploy. Then it copies only the files of the site (not the tests, the tools,
or the workflow files) and deploys them with `actions/upload-pages-artifact` and `actions/deploy-pages`.

One time only: in the repository on GitHub, open **Settings → Pages**, and set **Source** to **GitHub Actions**.

## After you change a file

The service worker keeps all files in a cache, so that the site works offline after the first visit.
After you add, remove, or change a file of the site, run:

```sh
node tools/build-sw.js
```

This writes the list of files and a new version into `sw.js`, with the date of the day. The tests fail if you forget it.

How a new version gets to the tablet:

- The app opens with the saved copy and asks for a new version in the background, also each time it comes back on the screen.
- On the title screen, a card at the top shows what the app does: the first download for the play with no network, a new version, or the voice
  files. It has a picture of Sỏi, a bar, and the per cent. When a new version is ready, Sỏi jumps, and the app reloads. After that, a card
  tells that the app is new (`js/core/update.js`).
- While a child plays, the new version waits until a break of 15 minutes or more. The parent settings show the version, its date, and **Update now** when a new version waits.
- When Chrome can install the app, an **Install** button shows on the Play screen and in the parent settings. On an iPad, the settings show the steps (Share, then Add to Home Screen).

## Add pictures to the Coloring game

1. Use only flat SVG pictures with a clear license: Openclipart (CC0), Twemoji (CC BY 4.0), or Noto Emoji (Apache 2.0).
   You can also draw your own pictures.
2. Put the SVG file in `pictures/` (for example `pictures/twemoji/1f431.svg` or `pictures/vietnam/my-picture.svg`).
3. Add the picture to a group in `data/coloring.json`: `{ "id": "cat", "file": "pictures/twemoji/1f431.svg" }`.
4. Add an entry to `credits.json` with the title, the source URL, the author, the license, and the license URL.
   For your own picture, use `"source": "original"` and `"license": "original"`.
5. Add the name of the picture to both language files: `"pic.cat": "con mèo"` in `lang/vi.json` and
   `"pic.cat": "cat"` in `lang/en.json`.
6. Look at the picture: open <http://localhost:8000/tools/check-pictures.html>. Each picture must have
   12 tap areas or fewer, and no area that is too small for a finger. Remove bad pictures.
7. Run `node tools/build-sw.js` and `npm test`.

When the game loads a picture, it changes the picture to an outline. Each shape gets a white fill and a
thick dark stroke. The game removes gradients, filters, and shadows. Each large shape becomes one tap area.
A small shape (for example an eye) becomes a detail that the child cannot tap.

### Add a new group, for example Tết, Trung Thu, or an American holiday

1. Add a group to `data/coloring.json`: `{ "id": "tet", "cover": "<id of a picture>", "pictures": [...] }`.
2. Add the name of the group to both language files: `"coloring.group.tet": "Tết"`.
3. The group shows in the game. You do not have to change the code.

## Add a picture to a game

The games show the paper pictures in `pictures/cut/`. A tool makes them, so do not change these files by hand.

1. Add the drawing in one of these places:
   - `tools/pictures/things.js`: your own drawing with the paper tools;
   - `tools/pictures/sources.js`: a picture of Twemoji. Put its file in `tools/pictures/twemoji/`. The tool cuts the
     picture from paper again: uneven edges, a hard shadow, crayon lines, and only the colors of `PAPER`.
2. Add the picture to `data/images.json`: `"cat": "pictures/cut/cat.svg"`.
3. Add an entry to `credits.json` for the file.
4. Run `node tools/paper-pictures.mjs`, and look at the new file.
5. Run `node tools/build-sw.js` and `npm test`.

## How to add a book

A book is a list of pages, not code. The problems are **devices** that all the books can use:

| Device | The child | The idea | Skins now |
| --- | --- | --- | --- |
| `join` | puts pieces in a line until they fit | adding lengths | `stream`, `dike` |
| `stack` | makes a hill higher than the water | higher and lower | `hill` |
| `jar` | drops things into water | what floats, and why water rises | `sink`, `fill` |
| `pour` | shares scoops into cups with different shapes | the same amount | `birds` |
| `balance` | puts weights on two sides | equal | `ganh`, `bird` |
| `make` | gives each animal parts until there are nine | the parts of a number | `gifts` |
| `chain` | puts things in their order, and the world changes | cause and effect | `rain`, `tree` |
| `magic` | touches the pieces, or moves two hands in front of the camera: ten more, or ten fewer | tens | `nhap`, `xuat` |
| `lift` | takes weights away | too heavy | `bird` |
| `span` | puts one hand after the other | measuring | `bag` |
| `rows` | puts equal rows on a shelf | multiplication | `cake` |
| `share` | gives each place the same number, again and again | division, and the rest | `cake`, `paper` |
| `cut` | puts strings over a cake | equal parts of a whole | `cake` |
| `clock` | chooses an hour | adding hours, also after 12 | `pot` |
| `boat` | uses the water line as a mark | the same weight | `voi` |
| `coops` | says how many groups there are, and then the hens go in | division, and what the rest needs | `ga` |
| `jump` | chooses the length of a jump | multiples | `ao` |
| `legs` | changes hens and dogs | heads and legs | `ganso` |
| `shade` | moves the sun | shadows | `cay` |
| `spin` | turns the Earth | day and night | `dat` |
| `moon` | moves the moon around the Earth | the shapes of the moon | `trang` |

The devices from `rows` to `moon` are for older children. They are in `js/logic/devices-older.js`.

1. Find the problems in the story. A good problem has one idea, and the story needs it: without the idea, the person in the story
   cannot go on. Three or four problems are right for a book of 7 to 9 pages.
2. Write the pages in `BOOKS` in `js/logic/books.js`. The top of the file tells what a page has: the ground, the things at the back,
   the people, who speaks, and the device with its skin.
3. Is there no device for the idea? Write a new one in `js/logic/devices.js` (or in `js/logic/devices-older.js`). It has the same functions as the others (see the top
   of the file), so the reader, the help, the controller, the camera, and the tests work with it at once. For a new look of an old device,
   add only a skin.
4. Draw the pictures. `ls pictures/world/book-*` shows the pictures that you can use again: people, animals, houses, hills, trees, and
   grounds. A new model goes to `tools/world/books.js`, and `node tools/world/make.mjs book:<name>` draws it. The icon of the book goes to
   `BOOK_ICONS` in the same file (`node tools/world/make.mjs games:<id>`).
5. Make the file of the game, `js/games/<id>.js`, with one line: `export const mount = readBook('<id>');` and the import of `readBook`
   from `../core/book.js`. The map, the list, the levels, and the star use the ids in `BOOKS`.
6. Write the texts in both language files: `book.<id>.<page>.<line>` for the sentences, `game.<id>.name`, `settings.levels.<id>`, and, for a new
   skin, `book.<device>.<skin>.<note>`. Speak with the child in short sentences, and write numbers as words.
   Do not ask the child to say or to call a word, because the app cannot hear. When a device has `how: true`, its `tip` tells what the
   hands do, and the child hears it immediately after the story.
   A problem with numbers has the function `ask`: Sỏi says the numbers after the story, and the speaker button says them again.
   A device with `how: 'say'` has no things to take. Its places can be near each other (`near`), and a touch goes to the nearest one.
   A move can have `steps`: the states that show one after the other, for example each jump.
   For a book for older children, add its id to `OLDER_BOOKS`.
7. Run `npm test`. It plays each problem to its end at each step, and with many other moves. It also finds texts and pictures that
   are missing. Then run `npm run play -- 412x750 <id>`, and look at each page.
   This check also touches the pictures and the free paper of each problem: each touch must do something that the child can see.
8. Make the voice clips (see "Voices of the app"), and run `node tools/build-sw.js`.

## Add your recorded voice

The voice of the app or of the device can have an accent that is not yours. Your own recordings come first.
`speak(key)` looks for a sound in this order:

1. A recording that you made in the app.
2. A recorded file in `audio/vi/` or `audio/en/`.
3. For Vietnamese: the voice of the app that you chose, Mỹ Duyên or Thục Đoan.
4. The voice of the device.
5. If there is no voice, the text shows.

### Record in the app (easy)

1. Hold the gear button for 3 seconds to open the settings.
2. Tap **Ghi âm giọng của ba mẹ** (Record your own voice).
3. Choose the language. Open a group, for example **Câu hay dùng** (common phrases).
4. Tap the red button to record a text. Tap it again to stop. The app saves the recording at once and plays it.
   A green dot shows the texts that have a recording. The play button plays the text, and the trash button
   deletes the recording.

The recordings are in the IndexedDB storage of the browser on this device, because they are too large for
`localStorage`. They work offline. They do not go to other devices.
On an iPad or iPhone, add Coi Nè to the Home Screen (Share → Add to Home Screen), and use it from there.
If you do not, Safari can delete the data of a website that you do not open for 7 days.

### Add recorded files (for all devices)

1. Find the key of the text in `lang/vi.json` or `lang/en.json`, for example `praise.great` ("Giỏi quá!").
2. Record the text. Save it as `<key>.mp3`, for example `audio/vi/praise.great.mp3`.
   The files `.m4a`, `.ogg`, `.wav`, and `.webm` also work.
3. Run `node tools/audio-index.js`. This writes the list of files into `audio/vi/index.json` and `audio/en/index.json`.
4. Run `node tools/build-sw.js`, so that the recorded files also work offline.

Texts with a number or a name in them (for example `numbers.match`, "Tìm nhóm có {n} {t}.") always use the voice of
the app or of the device, because the sentence changes. The recorder does not show these texts.

## Voices of the app

`voices/my-duyen/` and `voices/thuc-doan/` have the sounds of the two voices. Nobody recorded them: the open voice model
[VieNeu-TTS v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS) made them.

- Each voice has about 4,200 clips. The clips of one kind of text are one MP3 file, for example `market.mp3`.
  `data/voices/my-duyen.json` tells where each clip is.
- The name of a clip is its text, not its key. So texts with the same words use the same clip. When you change a text,
  the old clip does not speak the new text. The voice of the device speaks it until you make the new clip.
- A text with a number or a name has no clip of its own. The app joins it from the longest clips that there are:
  "Má dặn con mua" + "ba trái dừa" + "nha". The rules are in `js/logic/voicepack.js`.
- `js/core/voicepack.js` downloads the files of the chosen voice and keeps them in a cache of its own. A new version of
  the app downloads only the files that changed.

To make the clips of new texts, you need Python 3.13, Node.js, and ffmpeg. The models are about 1 GB.

1. Install the programs: `pip install vieneu==3.8.7 tokenizers==0.23.3 sherpa-onnx==2.0.3 soundfile soxr`.
2. Download a Vietnamese speech recognition model for [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), for example
   [zipformer-vi](https://huggingface.co/csukuangfj/sherpa-onnx-zipformer-vi-2025-04-20). The tool listens to each clip
   with it, and tries again when the words are not clear. This model does not go into the app.
3. Write the list of the texts that have no clip: `node tools/voices/texts.mjs my-duyen > texts.json`.
4. Make the clips: `python tools/voices/make.py my-duyen texts.json out <model folder>`. The tool cuts silences and ticks
   at the ends. Then make the clips again that are not clear or have a long pause between two words, with more tries:
   `python tools/voices/make.py my-duyen texts.json out <model folder> 0/1 again`.
5. Put them into the app: `node tools/voices/pack.mjs my-duyen out`.
6. Do steps 3 to 5 again for `thuc-doan`. Then run `node tools/build-sw.js`, `npm test`, and `npm run voice`.

If you add a text with a new number or name, add its values to `VALUES` in `tools/voices/texts.mjs`. A test tells you.
For the books for older children this is not necessary: `tools/voices/books.mjs` plays the problems, and finds the numbers that come together.
If a voice does not say a word from another language as a Vietnamese person does, add the word to `SOUNDS_LIKE`.

## Southern Vietnamese

The Vietnamese texts use Southern words, for example "nha", "vô", "trái", "heo", "bắp", "thơm", "vớ",
"dù", "nón", "tô phở", "chén cơm", "lồng đèn", "trái banh", "lượm", and "ba mẹ".
The đồng dao texts are the traditional texts.

## The pictures of the village

The village, the room, and Sỏi are 3D models in code, in `tools/world/`. The tool opens them in Chromium with three.js
(the copy of Flock Ahead), draws them with soft shadows, and saves WebP pictures in `pictures/world/`. The app has only
these pictures, and `data/world.json` with the place of each thing in percent of its picture.

```sh
node tools/world/make.mjs                    # all the pictures (about 12 minutes on 4 processor cores)
node tools/world/make.mjs view:home:tall     # only one view
OUT=/tmp/try FAST=1 node tools/world/make.mjs map:tall   # a small quick picture in another folder
```

- `village.js` has the ground, the places, and the ways. `houses.js`, `nature.js`, `people.js`, `soi.js`, and `room.js` have
  the models. `scenes.js` has the cameras, and `draw.js` has the light.
- There is a tall picture and a wide picture of the map and of each place. A picture covers the screen, and a narrow
  phone shows its middle.
- The good picture is always at the back. Over it are small pictures with the difference: the broken roof, the weeds, the
  broken bridge, and the clouds.
- **Sỏi** is a tan Shiba Inu puppy with two leaves on the head. This dog looks like the yellow village dog of Vietnam
  (chó cỏ).
- **The room** has its own picture with a clear background. Behind it is a larger picture of the village from the same
  camera (the scene `outside`), so that the two pictures fit. When you change the camera of the room, draw all the `room`
  and `outside` scenes again.
- `snow.js` has the friends and the decorations of the snow island, and the snow globe of the game button. Each friend has
  three pictures: at rest, and two for its dance. `snow-land.js` has the ground, the blocks, the forest, the mittens, and the
  round stage of the presents. All the pictures of the island have about 2.1 MB. `node tools/world/make.mjs snow:elephant,cup`
  draws only these friends. The scene `snow:globe-frame` draws the snow globe with an empty glass, because the app puts the
  island or the picture of the camera into it. It also draws the snow in the air (`snow-flakes.webp`).
- `clay.js` makes smooth bodies: it joins round parts into one surface, and `fur()` puts hair on it. `glossy()` in `lib.js` gives
  a shape the gloss of silk, lacquer, or metal, and the paint `rich()` in `draw.js` shows it.
- `figures.js` has the people and the animals: children, grandparents, Ông Địa, Sỏi, the goat (dê), the rooster, the buffalo,
  and the lion. The table `SIZE` gives the height of each figure in centimeters. Always use `scaleOf(name)` to put a figure into
  a picture, so that all the figures have one scale.
- `tet.js` has the things for Tết: mai trees, hoa giấy, flowers, lanterns, the gate, the drum, the pot of bánh tét, and the
  fireworks. `tet-village.js` puts the things and the figures into the village. These pictures are a design, and the app does
  not have them yet, so a run without names does not draw them. Use `OUT` with the scenes `tet:map:tall`, `tet:street:wide`,
  and `tet:night:tall` (each of them can be `tall` or `wide`), or `tet:sizes` (all the figures side by side).
- `tet-game.js` has the pictures of the Tết mai tree game: the bare tree with a list of its twigs (`mai:tree`), the leaves, buds, and
  flowers (`mai:parts`), the decorations (`mai:things`), the hands, the animals, the jar, the calendar, and the yard.
  `mai:wall` draws the large calendar with an empty page, and `data/world.json` has the place of that page. The pictures have about 0.8 MB.
- `tet-tao.js` has the kitchen gods, the carps, the dragons, the gate, the hall, and Ngọc Hoàng (`tao:sky`, `tao:carp:0`, `tao:dragon:0`,
  `tao:gate`, `tao:king`, `tao:palace:tall`, `tao:start:tall`). A carp and the head of a dragon have pictures from the front to the right side; the app turns them over for the left side.
- `tet-street.js` has the flower street: the place of the street in the village (`hoa:street:tall`, `hoa:street:wide`), the 19 things (`hoa:things`, or
  `hoa:things:mai,tac`), the boat (`hoa:boat`), and the visitors (`hoa:people`). The things have one camera, so that the game can put each thing at each place.
- `tet-night.js` has the last evening of the year: the village at night (`dem:land:tall`, `dem:land:wide`), the pot, the flames, the wood, and the
  cakes (`dem:things`), and the family at the fire (`dem:people`). Each person has two pictures: one at the fire, and one that looks at the sky.
- `tet-lion.js` has the lion dance (`lan`): the lion, Ông Địa, the boy at the drum, the luck, and the red envelopes.
- `books.js` has the library: the house on the map, the open book, and the people, the animals, and the things of all the books
  (`book:khoai`, `book:mountain`). All these pictures have one camera, so the app can put each of them at each place of a page.
  They have about 2 MB.
- `icons.js` has the toys of the game buttons (the four books come from `books.js`), and four toys for the good things that the kitchen gods tell (`deeds`). The scene `icon` draws the icon of the app in `icons/`.
- After a change, run `node tools/build-sw.js`, `npm test`, and `npm run world`.

Why pictures, and not live 3D? The model of the village has about 1.2 million triangles and soft shadows. That is too
much for many phones, and it uses the battery. A picture of the map has about 0.4 MB, and it looks the same on each
device. All the pictures of the village have about 7 MB, without the season games. In a test with a processor that
is four times slower than a usual computer, the map moves with 59 frames each second, and the pictures of a screen use
about 9 MB of memory.

## Pictures and licenses

The About page in the app shows the source and the license of each picture. The full list is in `credits.json`.

- 15 original pictures in the Coloring game (Vietnam, Tết, and Trung Thu), drawn for Coi Nè.
- 138 cut paper pictures in `pictures/cut/`. 34 of them are original. The other 104 are Twemoji pictures that the tool
  cut from paper again.
- 104 pictures from [Twemoji](https://github.com/jdecked/twemoji) v15.1.0 (graphics © Twitter, Inc and other
  contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). 51 of them are in the Coloring game.
- The village, the room, Sỏi, and the game buttons in `pictures/world/`, and the icon of the app in `icons/`: original 3D
  models, drawn by `tools/world/`.
- The story pictures and the other icons are original SVG drawings in the code.
- The font [Baloo 2](https://github.com/EkType/Baloo2), © The Baloo 2 Project Authors, [SIL Open Font License 1.1](https://openfontlicense.org/).
  The files in `fonts/` have the Latin and the Vietnamese letters, and the license is in `fonts/OFL.txt`.
- The body tracker in `vendor/mediapipe/`: [MediaPipe](https://github.com/google-ai-edge/mediapipe)
  (the Tasks Vision files and the Pose Landmarker lite model), © Google LLC,
  [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). The license and the notice are in that folder.
- The voices Mỹ Duyên and Thục Đoan in `voices/`: made with
  [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo), © 2025-2026 Pham Nguyen Ngoc Bao,
  [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). They are preset voices of the model.

## Privacy

There are no ads, no analytics, no cookies, no accounts, and no data collection.
The site sends no requests to other sites, except the one request for the Tailwind CSS script.
Flock Ahead uses the camera, the location, and the motion sensors in the tablet. Nothing leaves the tablet.
The move games use the camera. The picture goes only to the body tracker on the device. The game does not
save it and does not send it. The camera turns off when the child leaves the game.
All saved data (settings, levels and steps, the village, the solved Go puzzles, and the Gallery) stays in the `localStorage` of the browser.

## Technology

- HTML, CSS, SVG, and JavaScript with native ES modules. No build tool, no framework.
- Tailwind CSS 4 from the Play CDN (`@tailwindcss/browser`, fixed version 4.3.3).
- Pointer Events for tap and drag.
- MP3 clips and the Web Speech API for the voice, and the Web Audio API for the sounds. All sounds are made in the browser,
  also the plucked strings of the đàn tranh and the guitar (the Karplus-Strong method), so they work offline.
  The violin and the đàn cò are computed too (see "The sound of the violin and the đàn cò").
- The game rules are in `js/logic/`. These modules do not use the DOM, so the tests can use them.

## The sound of the violin and the đàn cò

These two instruments have no recording. The app computes how their strings and their bodies move, 44,100 or 48,000
times each second. The method is from the article
[A Playable Violin Simulation](https://www.virtu.is/p/simulated-violin):

- The strings, the bridge, and the body are one thing that moves in many ways at the same time. Each way is a resonance
  with its own frequency. The violin has 150 resonances, and the đàn cò has 80. The app computes them one time, when the
  instrument opens, from the length and the weight of the strings and the tones of the body.
- At each sample, each resonance goes on by its exact formula. So the strings that nobody plays ring with the others.
- The bow holds the string and takes it along, until the string pulls too hard and jumps back. This occurs one time in
  each period of a clean note, for example 440 times each second for La.
- The finger is a soft spring that holds the string. It can slide to the next note, as on a real đàn cò, and a finger
  that stays on a note rolls a little (vibrato). An open string has no finger, so it has no vibrato.
- A real bow is difficult at the start: too much or too little force gives a scratch. Here a helper hand presses the
  bow, and the rosin goes with the speed of the bow. So a small child gets a clean note at each speed.

The article computes more: the heat of the rosin, two contact points for each finger, 96,000 steps each second, and a
player that learns the music. It can take a very long time to build and to render. Here the player is the child, so the
sound must be ready at once. On a slow device, the app leaves out the high resonances (above 5,500 Hz), and the sound is a little darker.

`js/logic/bow.js` has the rules and the numbers, with no DOM, and `tests/fiddle.test.js` measures the notes: one slip in
each period, and not more than 12 hundredths of a half tone from the correct pitch (25 on a slow device).
`js/core/fiddle-worklet.js` runs it in the sound part of the browser (an audio worklet), so that the sound does not stop
when the screen is busy. A browser with no audio worklet uses the simple violin sound of the keyboard.

The numbers for the body of the violin are near the known low tones of a violin, but they do not come from one real
violin. The tones of the skin of the đàn cò (820 to 2,220 Hz) were measured on its Chinese sister, the erhu
([W. Long and others, 2022](https://webbut.unitbv.ro/index.php/Series_II/article/view/2840)). The rules of the bow go
back to McIntyre, Schumacher, and Woodhouse,
[On the oscillations of musical instruments](https://doi.org/10.1121/1.390157) (1983).

## How the pictures are made

There are two styles. The village, the room, Sỏi, and the game buttons are **soft 3D toys** (see
[The pictures of the village](#the-pictures-of-the-village)). In the games, the pictures are SVG drawings in the style
**cut paper and crayon**. The things are cut from paper, and a child draws on them with crayon:

- The pieces are flat. They have uneven edges, light paper grain, and a small hard shadow. They have no dark line
  around them, no shine, and no soft light.
- The details are crayon lines: stripes, cheeks, waves, grass, and the rays of the sun.
- There are 21 colors (`PAPER` in `js/logic/paper-colors.js`). A test fails when a picture, a game, or a style has a
  different color.
- Only people, animals, and Sỏi have a face. The eyes are small dots. The sun, a drum, or a kite has no face.
- The backgrounds are quiet, so that the child looks at the thing that is important in the game.

- `js/logic/paper.js` makes the uneven edge of a path. The edge is always the same for the same path.
- `js/core/paper.js` has the colors and the tools: `cut`, `disc`, and `strip` for paper, `crayon` and `scribble` for
  crayon. `js/core/crayon.js` makes the grain of the crayons one time, when the app starts.
- `js/core/paper-art.js` has the pictures that more than one screen uses: fruit, animals, plants, boats, and the things
  of the move games. `js/core/band-art.js` has the instruments of Ban nhạc tí hon, and `js/core/music-art.js` has the
  instruments of Nhạc cụ.
- `js/core/shapes.js` and `js/core/where-scenes.js` have the shapes and the places of the learning games.
- `pictures/cut/` has the small pictures of the games, for example the fruit on the cards. `tools/paper-pictures.mjs`
  makes these files (see [Add a picture to a game](#add-a-picture-to-a-game)).
- `tools/world/icons.js` has the 3D models of the game buttons. `js/core/icons.js` has the pictures of the other buttons.
- `js/core/mascot.js` shows Sỏi. The faces are pictures from `tools/world/soi.js`.
- `js/core/scenery.js` has the landscape behind each screen. Each group of games has its own landscape. The clouds
  move only on the list of the games, so that a game gets all the speed. A game with a
  moon has a night landscape. `groundUnder` puts the ground under the rails, the rice field, or the drums.
- `js/core/story.js` has the picture stories of the folk games and the festivals, and the pictures of the sticker book.
- `js/core/puppet.js` draws the children: the puppet that moves, the head, the small child, and the hand.
- `css/paper.css` has the colors, the look of the paper cards and buttons, and the landscapes. `css/world.css` has the
  styles of the village. `css/app.css` has all the other styles. It uses only the color variables of `css/paper.css`.

The Coloring game shows the outline of a picture, and the child fills it with crayon.

### The pictures must make sense

A child learns from the picture as much as from the voice. Before you add a picture or a text, look at the full screen
and ask if it can be true:

- **Clothes go together.** A child with a T-shirt and shorts has no scarf. The checked scarf (khăn rằn) and the áo dài
  go with long trousers.
- **Things stand, hang, or fly.** A thing on the ground touches the ground. A thing in the air has a string, a rope, or
  wings.
- **Day and night do not mix.** The sun and the moon are not in the same picture. Stars in the day sky are paper stars.
- **Things are at their correct place.** A pond has no whale. A monkey in a tree of the South has no strawberry.
- **The picture shows what the text says.** When the text says that the children sit, they sit. When it says five kinds
  of fruit, there are five.
- **Sỏi is a dog.** Sỏi has paws, but no hands. A game with hands is with Tí or Na.

Some of these rules have tests: clothes, sun and moon, the animals of the pond, the fruit of the monkey, the shelves,
and the hands of Sỏi. You must look for the others.

### The paper children

The children in the move games and in the picture stories are paper puppets with joints (`js/core/puppet.js`). The rules are in
`js/logic/puppet.js`:

- A pose gives only the places of the hands, the feet, and the hips. The code finds the angles of the elbows and
  of the knees.
- Each joint has a spring. So a movement starts softly, goes a little too far, and comes back, and the lower arms, the
  head, and the loose hair follow the body a little later.
- A child that stands breathes, moves its weight, and blinks. Its feet stay on the ground.
- `LOOKS` has the hair and the clothes of each person: Tí, Na, Mi, and Su, the clothes for Tết, Grandmother, and the old
  doctor.
- When the device asks for less motion, the child goes to the pose at once and stands still.

To add a pose, add it to `POSES`. To add a movement, add its poses and their times to `MOVES`. The other characters
(the stork, the lion, and the monkey) have joints too. They are groups in the SVG that CSS animations turn.

## Files

| Path | Content |
| --- | --- |
| `index.html` | The page. It has no text. |
| `lang/vi.json`, `lang/en.json` | All the text of the app. |
| `js/app.js` | Start, the Play button, and the screens. |
| `js/core/` | Voice, sounds, Sỏi, the map and the places of the village, the room, the list of the games, the settings, and shared parts. |
| `js/games/` | One module for each game. |
| `js/logic/` | The rules of the games, without the DOM. |
| `data/` | The picture list, the Coloring groups, the letters, and the Go puzzles. |
| `pictures/` | The picture files. `pictures/cut/` has the paper pictures of the games, and `pictures/world/` has the pictures of the village. |
| `fonts/` | The font Baloo 2, and its license. |
| `vendor/mediapipe/` | The body tracker of the move games. The service worker keeps it after the first use. |
| `audio/` | Recorded voice files. |
| `voices/`, `data/voices/` | The two voices of the app, and the lists of their clips. |
| `sw.js`, `manifest.webmanifest`, `icons/` | The PWA files. |
| `card.jpg` | The picture for a link to the site. The app does not use it, and does not keep it. |
| `tests/` | The unit tests. |
| `tools/` | Tools for the parent. They are not part of the site. `tools/browser/` has the browser checks, `tools/voices/` makes the voices, and `tools/world/` draws the pictures of the village. |
