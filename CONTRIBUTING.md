# Contributing to Coi Nè

## Language

Write all text in ASD-STE100 Simplified Technical English: documents, code comments, names, log text,
and commit messages. Use short sentences, the active voice, and one instruction in each sentence.
The Vietnamese text in `lang/vi.json` is not in this rule.

## Text in the app

Put all text for the user in `lang/vi.json` and `lang/en.json`. Each text has a key.
Do not put text in the HTML or the JavaScript. Each key must be in both files.

## Before a commit

1. Run `node tools/build-sw.js` after you add, remove, or change a file of the site.
2. Run `npm test`. All tests must pass.
3. Make small commits, one for each step.

## Rules for the games

- The child must be able to play without reading. Speak each instruction.
- Make all touch targets at least 80 px. The numbers of a clock and the places on a round way are nearer to each other. There, a touch
  goes to the nearest place, and a wrong place costs nothing (`near` in `js/logic/devices-older.js`).
- Make each control work with a game controller. Use `onTap` and `draggable` from `js/core/`: they mark
  the control for the D-pad. A different element that takes a touch (a key, a string, a part of a picture)
  gets the attribute `data-pad`. Then run `npm run pad`.
- A move game (with the camera) must also work with touch, for a device with no camera. Use `bodyStage`
  from `js/core/bodystage.js`. Do not save or send the camera picture. Then run `npm run body`.
- Each touch gets an answer. A picture that does nothing looks broken. The app moves a picture that no part of the game takes, but a
  thing that the instruction names must do its work, at each place that a child touches and in each order. Use `alsoTap`
  for a picture that does the same as a control near it. A part of a game with its own `pointerdown` code gets `data-own`, and it
  calls `screen.miss(e)` for a touch that did nothing. Then run `npm run touch`.
- An instruction asks only for a thing that the app can take. The app does not listen, so do not ask the child to say words. In
  a move game, the text for touch tells what the finger does (a key that ends with `Touch`), and not what the body does.
- The child can start while Sỏi still speaks, when the game does not need the end of the words.
- Look at the full screen before you add a picture or a text, and make sure that things do not conflict: clothes, day
  and night, the ground, and what the text says (see "The pictures must make sense" in README.md).
- The village, the room, Sỏi, the game buttons, and the snow island are 3D toys. For a new one, make a model in `tools/world/` and draw it
  with `node tools/world/make.mjs` (see "The pictures of the village" in README.md). A new game needs a toy in
  `tools/world/icons.js`, a place in `PLACE_GAMES` in `js/logic/world.js`, and `npm run world`.
- Draw new pictures in a game in the style of cut paper and crayon (see "How the pictures are made" in README.md). Use the
  tools in `js/core/paper.js` and only the colors of `PAPER`. Use `puppet` for a child that moves, `childHead`
  for the head of a child, and `mascot` for Sỏi. A thing has no face. Do not put other
  colors in a style: use the `--p-` variables of `css/paper.css`.
- Do not use timers, lives, scores that go down, or a "game over" screen.
- A wrong answer gets a soft "Thử lại nha". Do not use a sound that means "wrong".
- Put the game rules in `js/logic/`. These modules must not use the DOM. Add tests for them.
